import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useStore } from '../lib/store';
import { useL, fmtNum } from '../lib/i18n';
import { getEx, getProgram } from '../lib/exercises';
import { addDays, fmtDay, fmtDuration, fmtLong, fmtMinutes, isoDate, mondayOf, today } from '../lib/dates';
import { phaseAt, planFor, sessionKm, sessionVolume } from '../lib/training';
import { exportBackup } from '../lib/backup';
import { useStartWorkout } from '../lib/useStart';
import { WEEKDAYS } from '../lib/labels';
import { Icon, Sheet, toast } from '../components/ui';
import { Thumb } from '../components/Media';

export default function Home() {
  const { L, tx, lang } = useL();
  const nav = useNavigate();
  const [params, setParams] = useSearchParams();
  const start = useStartWorkout();
  const sessions = useStore((s) => s.sessions);
  const active = useStore((s) => s.active);
  const activeProgram = useStore((s) => s.activeProgram);
  const body = useStore((s) => s.body);
  const settings = useStore((s) => s.settings);
  const [, tick] = useState(0);
  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => tick((x) => x + 1), 1000);
    return () => clearInterval(t);
  }, [active]);

  const program = getProgram(activeProgram?.id);
  const now = new Date();
  const phase = phaseAt(program, activeProgram, now, lang);
  const plan = program ? planFor(program, sessions, now) : null;

  const week = useMemo(() => {
    const mon = mondayOf(now);
    return Array.from({ length: 7 }, (_, i) => {
      const d = addDays(mon, i);
      const iso = isoDate(d);
      return { iso, label: tx(WEEKDAYS[i]).slice(0, 1), done: sessions.some((s) => isoDate(new Date(s.start)) === iso), today: iso === today() };
    });
  }, [sessions, lang]); // eslint-disable-line react-hooks/exhaustive-deps

  const monthCount = sessions.filter((s) => { const d = new Date(s.start); return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear(); }).length;
  const monday = mondayOf(now).getTime();
  const weekSessions = sessions.filter((s) => s.start >= monday);
  const weekVol = weekSessions.reduce((v, s) => v + sessionVolume(s), 0);
  const monthKm = sessions.filter((s) => new Date(s.start).getMonth() === now.getMonth()).reduce((k, s) => k + sessionKm(s), 0);
  const recentBody = body.filter((b) => b.kg && b.date >= isoDate(addDays(now, -7)));
  const avgKg = recentBody.length ? recentBody.reduce((a, b) => a + (b.kg ?? 0), 0) / recentBody.length : null;

  const needBackup = sessions.length > 0 && (!settings.lastBackup || Date.now() - settings.lastBackup > 7 * 86400000);
  const showGo = params.get('go') === '1';

  return (
    <div className="page">
      <div className="row between top">
        <div>
          <p className="small muted">{fmtLong(now, lang)}</p>
          <h1 className="h1" style={{ marginTop: 4 }}>{L('Prêt pour ta séance ?', 'Ready to train?')}</h1>
        </div>
        <Link to="/reglages" className="icon-btn" aria-label={L('Réglages', 'Settings')}><Icon name="gear" /></Link>
      </div>

      {active && (
        <Link to="/entrainement" className="banner accent">
          <Icon name="timer" size={22} />
          <div className="grow"><p className="h3">{L('Séance en cours', 'Workout in progress')}</p><p className="small">{active.name} · {fmtDuration(Date.now() - active.start)}</p></div>
          <Icon name="next" />
        </Link>
      )}

      {needBackup && (
        <div className="banner warn">
          <Icon name="download" size={22} />
          <div className="grow small">{settings.lastBackup ? L('Dernière sauvegarde il y a plus d\'une semaine.', 'Last backup was more than a week ago.') : L('Tes données sont sur ce téléphone : fais une sauvegarde.', 'Your data lives on this phone: make a backup.')}</div>
          <button className="btn sm" onClick={async () => { try { await exportBackup(true); toast(L('Sauvegarde prête', 'Backup ready')); } catch { /* annulé */ } }}>{L('Sauver', 'Save')}</button>
        </div>
      )}

      {program && plan?.template ? (
        <section className="card" style={{ padding: 0, overflow: 'hidden' }} aria-label={L('Séance du jour', 'Today\'s workout')}>
          <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="row between">
              <Link to={`/programme/${program.id}`} className="xs muted ellipsis" style={{ fontWeight: 600 }}>{tx(program.name)}</Link>
              {phase && <span className={`tag ${phase.kind === 'decharge' ? 'cyan' : phase.kind === 'pause' ? 'orange' : ''}`}>{phase.label} · {L('sem.', 'wk')} {Math.min(phase.week, phase.total)}/{phase.total}</span>}
            </div>
            <div>
              <p className="tiny accent">{plan.rest ? L(`Repos aujourd'hui · prochaine : ${plan.nextWeekday ? tx(WEEKDAYS[plan.nextWeekday - 1]) : ''}`, `Rest day · next: ${plan.nextWeekday ? tx(WEEKDAYS[plan.nextWeekday - 1]) : ''}`) : L('Séance du jour', 'Today\'s workout')}</p>
              <h2 className="display" style={{ fontSize: 22, marginTop: 4 }}>{tx(plan.template.name)}</h2>
              <p className="small muted" style={{ marginTop: 4 }}>{plan.template.items.length} {L('exercices', 'exercises')} · ~{plan.template.duration} min{phase?.kind === 'decharge' ? L(' · semaine de décharge', ' · deload week') : ''}</p>
            </div>
            <div className="row" style={{ gap: 8 }}>
              {plan.template.items.slice(0, 5).map((it, i) => <Thumb key={i} ex={getEx(it.ex)} size={52} />)}
            </div>
            <div className="row">
              <button className={`btn lg ${plan.rest ? '' : 'primary'}`} style={{ flex: 1.4 }} onClick={() => start(plan.template, program.id)}>
                <Icon name="play" size={16} />{plan.rest ? L('Faire quand même', 'Train anyway') : L('Démarrer', 'Start')}
              </button>
              <Link className="btn lg" style={{ flex: 1 }} to={`/seance/${plan.template.id}?p=${program.id}`}>{L('Aperçu', 'Preview')}</Link>
            </div>
          </div>
        </section>
      ) : (
        <section className="card col">
          <p className="tiny accent">{L('Pour commencer', 'Get started')}</p>
          <h2 className="display" style={{ fontSize: 22 }}>{L('Choisis ton programme', 'Pick your program')}</h2>
          <p className="small muted">{L('16 programmes prêts à l\'emploi, ou un programme sur mesure généré par le coach IA.', '16 ready-made programs, or a tailor-made plan from the AI coach.')}</p>
          <div className="row">
            <Link to="/seances" className="btn primary" style={{ flex: 1 }}>{L('Voir les programmes', 'Browse programs')}</Link>
            <Link to="/coach" className="btn" style={{ flex: 1 }}><Icon name="sparkle" size={18} />{L('Coach IA', 'AI coach')}</Link>
          </div>
        </section>
      )}

      <section className="card" aria-label={L('Cette semaine', 'This week')}>
        <div className="row between" style={{ marginBottom: 12 }}>
          <h2 className="h3">{L('Cette semaine', 'This week')}</h2>
          <span className="small muted">{weekSessions.length}{program ? ` / ${program.perWeek}` : ''} {L('séances', 'workouts')}</span>
        </div>
        <div className="wk">
          {week.map((d) => (
            <div key={d.iso}>
              <span className="xs muted" style={{ fontWeight: 700 }}>{d.label}</span>
              <span className={`dot ${d.done ? 'done' : ''} ${d.today ? 'today' : ''}`}>{d.done && <Icon name="check" size={14} stroke={3} />}</span>
            </div>
          ))}
        </div>
      </section>

      <div className="grid3">
        <div className="card stat"><div className="v">{monthCount}</div><div className="l">{L('séances ce mois', 'workouts this month')}</div></div>
        <div className="card stat"><div className="v">{fmtNum(weekVol / 1000, lang)} t</div><div className="l">{L('soulevées cette semaine', 'lifted this week')}</div></div>
        {avgKg ? (
          <Link to="/progres" className="card stat"><div className="v">{fmtNum(avgKg, lang)}</div><div className="l">{L('kg (moy. 7 j)', 'kg (7-day avg)')}</div></Link>
        ) : (
          <div className="card stat"><div className="v">{fmtNum(monthKm, lang)}</div><div className="l">{L('km ce mois', 'km this month')}</div></div>
        )}
      </div>

      <div className="grid3">
        <button className="card col tight" style={{ border: 0, alignItems: 'flex-start' }} onClick={() => start(undefined)}>
          <Icon name="plus" /><span className="small" style={{ fontWeight: 600 }}>{L('Séance libre', 'Free workout')}</span>
        </button>
        <Link to="/coach" className="card col tight"><Icon name="sparkle" /><span className="small" style={{ fontWeight: 600 }}>{L('Coach IA', 'AI coach')}</span></Link>
        <Link to="/progres?pesee=1" className="card col tight"><Icon name="scale" /><span className="small" style={{ fontWeight: 600 }}>{L('Me peser', 'Weigh in')}</span></Link>
      </div>

      <section className="col">
        <div className="row between">
          <h2 className="h2">{L('Dernières séances', 'Recent workouts')}</h2>
          {sessions.length > 0 && <Link to="/progres?tab=historique" className="small accent" style={{ fontWeight: 600 }}>{L('Tout voir', 'See all')}</Link>}
        </div>
        {sessions.length === 0 && <div className="empty small">{L('Tes séances apparaîtront ici.', 'Your workouts will show up here.')}</div>}
        <div className="list">
          {sessions.slice(-4).reverse().map((s) => {
            const first = s.entries[0];
            return (
              <Link key={s.id} to={`/bilan/${s.id}`} className="card link" style={{ padding: 8 }}>
                {first ? <Thumb ex={getEx(first.ex)} size={48} /> : <span className="thumb" style={{ width: 48, height: 48 }} />}
                <div className="grow">
                  <p className="h3 ellipsis">{s.name}</p>
                  <p className="xs muted">{fmtDay(s.start, lang)}{s.end ? ` · ${fmtMinutes(s.end - s.start, lang)}` : ''} · {s.entries.length} {L('exercices', 'exercises')}</p>
                </div>
                <span className="small" style={{ fontWeight: 600 }}>{sessionVolume(s) ? `${fmtNum(sessionVolume(s) / 1000, lang)} t` : sessionKm(s) ? `${fmtNum(sessionKm(s), lang)} km` : ''}</span>
              </Link>
            );
          })}
        </div>
      </section>

      {showGo && (
        <Sheet onClose={() => setParams({})}>
          <h2 className="h2">{L('Démarrer', 'Start')}</h2>
          {program && plan?.template && (
            <button className="btn primary lg block" onClick={() => { setParams({}); start(plan.template, program.id); }}>
              <Icon name="play" size={16} />{tx(plan.template.name)}
            </button>
          )}
          <button className="btn lg block" onClick={() => { setParams({}); start(undefined); }}>{L('Séance libre', 'Free workout')}</button>
          <button className="btn lg block ghost" onClick={() => { setParams({}); nav('/seances?tab=seances'); }}>{L('Choisir dans la bibliothèque', 'Pick from the library')}</button>
        </Sheet>
      )}
    </div>
  );
}
