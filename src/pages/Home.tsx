import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useStore } from '../lib/store';
import { useL, fmtNum } from '../lib/i18n';
import { getEx, getProgram } from '../lib/exercises';
import { addDays, fmtDay, fmtDuration, fmtLong, fmtMinutes, isoDate, mondayOf, today } from '../lib/dates';
import { coachTip, dayPlan, phaseAt, sessionKm, sessionVolume, weekStreak } from '../lib/training';
import { getTemplate } from '../lib/exercises';
import { exportBackup } from '../lib/backup';
import { driveBackup, driveConfigured, driveStale } from '../lib/drive';
import { useStartWorkout } from '../lib/useStart';
import { WEEKDAYS } from '../lib/labels';
import { Icon, Logo, Sheet, toast } from '../components/ui';
import { Cover, Thumb } from '../components/Media';
import { KcalRing } from '../components/Nutri';
import { fmtKcal, mealNow, sum, targetsFor } from '../lib/nutrition';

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
  const nutri = useStore((s) => s.nutri);
  const foodLog = useStore((s) => s.foodLog);
  const [, tick] = useState(0);
  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => tick((x) => x + 1), 1000);
    return () => clearInterval(t);
  }, [active]);

  const program = getProgram(activeProgram?.id);
  const now = new Date();
  const phase = phaseAt(program, activeProgram, now, lang);
  const plan = program ? dayPlan(program, sessions, now, settings.catchUp !== false) : null;
  const [weekOpen, setWeekOpen] = useState(false);
  const wdName = (w?: number) => (w ? tx(WEEKDAYS[((w - 1) % 7)]).toLowerCase() : '');

  const week = useMemo(() => {
    const mon = mondayOf(now);
    return Array.from({ length: 7 }, (_, i) => {
      const d = addDays(mon, i);
      const iso = isoDate(d);
      return { iso, label: tx(WEEKDAYS[i]).slice(0, 1), done: sessions.some((s) => isoDate(new Date(s.start)) === iso), today: iso === today(), late: !!plan?.slots.some((x) => x.weekday === i + 1 && x.status === 'late') };
    });
  }, [sessions, lang, plan?.slots]); // eslint-disable-line react-hooks/exhaustive-deps

  const monthCount = sessions.filter((s) => { const d = new Date(s.start); return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear(); }).length;
  const monday = mondayOf(now).getTime();
  const weekSessions = sessions.filter((s) => s.start >= monday);
  const weekVol = weekSessions.reduce((v, s) => v + sessionVolume(s), 0);
  const monthKm = sessions.filter((s) => new Date(s.start).getMonth() === now.getMonth()).reduce((k, s) => k + sessionKm(s), 0);
  const recentBody = body.filter((b) => b.kg && b.date >= isoDate(addDays(now, -7)));
  const avgKg = recentBody.length ? recentBody.reduce((a, b) => a + (b.kg ?? 0), 0) / recentBody.length : null;

  const driveOn = driveConfigured() && !!settings.drive?.enabled;
  const needBackup = !driveOn && sessions.length > 0 && (!settings.lastBackup || Date.now() - settings.lastBackup > 7 * 86400000);
  const needSync = driveOn && driveStale();
  const [syncing, setSyncing] = useState(false);
  const streak = weekStreak(sessions, now);
  const tip = coachTip(plan?.template, sessions, settings, lang, phase?.kind === 'decharge', !!plan?.rest);
  const heroEx = plan?.template?.items[0] ? getEx(plan.template.items[0].ex) : getEx('Barbell_Bench_Press_-_Medium_Grip');
  const showGo = params.get('go') === '1';
  const todayIso = today();
  const eaten = sum(foodLog.filter((l) => l.date === todayIso));
  const nt = nutri ? targetsFor(now) : null;
  const go = (to: string) => { setParams({}); nav(to); };

  return (
    <div className="page">
      <div className="row between">
        <div className="brand"><Logo size={36} /><b>FORGE</b></div>
        <Link to="/reglages" className="icon-btn" aria-label={L('Réglages', 'Settings')}><Icon name="gear" /></Link>
      </div>
      <div className="row between" style={{ alignItems: 'flex-end' }}>
        <div className="grow">
          <p className="small muted">{fmtLong(now, lang)}</p>
          <h1 className="h1" style={{ marginTop: 4 }}>{L(`Salut ${settings.profile.prenom ?? ''}`, `Hi ${settings.profile.prenom ?? ''}`)}</h1>
        </div>
        {streak > 0 && (
          <span className="tag orange" style={{ fontSize: 12, padding: '6px 10px' }} title={L('Semaines d\'affilée avec au moins une séance', 'Weeks in a row with at least one workout')}>
            <Icon name="flame" size={14} />{streak} {L(streak > 1 ? 'semaines' : 'semaine', streak > 1 ? 'weeks' : 'week')}
          </span>
        )}
      </div>

      {active && (
        <Link to="/entrainement" className="banner accent">
          <Icon name="timer" size={22} />
          <div className="grow"><p className="h3">{L('Séance en cours', 'Workout in progress')}</p><p className="small">{active.name} · {fmtDuration(Date.now() - active.start)}</p></div>
          <Icon name="next" />
        </Link>
      )}

      {needSync && (
        <div className="banner info">
          <Icon name="upload" size={22} />
          <div className="grow small">{L('Sauvegarde Google Drive à mettre à jour.', 'Google Drive backup needs updating.')}</div>
          <button className="btn sm" disabled={syncing} onClick={async () => {
            setSyncing(true);
            try { await driveBackup(false); toast(L('Sauvegardé sur Google Drive', 'Saved to Google Drive')); }
            catch { toast(L('Échec de la sauvegarde Drive', 'Drive backup failed')); }
            finally { setSyncing(false); }
          }}>{syncing ? '…' : L('Synchroniser', 'Sync')}</button>
        </div>
      )}

      {needBackup && (
        <div className="banner warn">
          <Icon name="download" size={22} />
          <div className="grow small">{settings.lastBackup ? L('Dernière sauvegarde il y a plus d\'une semaine.', 'Last backup was more than a week ago.') : L('Tes données sont sur ce téléphone : fais une sauvegarde.', 'Your data lives on this phone: make a backup.')}</div>
          <button className="btn sm" onClick={async () => { try { await exportBackup(true); toast(L('Sauvegarde prête', 'Backup ready')); } catch { /* annulé */ } }}>{L('Sauver', 'Save')}</button>
        </div>
      )}

      {program && plan?.template ? (
        <section className="hero" aria-label={L('Séance du jour', 'Today\'s workout')}>
          <Cover ex={heroEx} />
          <div className="content row between" style={{ flexDirection: 'row' }}>
            <Link to={`/programme/${program.id}`} className="tag glass ellipsis" style={{ maxWidth: '55%', color: 'var(--text)' }}>{tx(program.name)}</Link>
            {phase && <span className={`tag glass ${phase.kind === 'decharge' ? 'cyan' : phase.kind === 'pause' ? 'orange' : ''}`} style={{ color: phase.kind === 'normal' ? 'var(--text)' : undefined }}>{phase.label} · {L('sem.', 'wk')} {Math.min(phase.week, phase.total)}/{phase.total}</span>}
          </div>
          <div className="content">
            <div>
              <p className="tiny accent">{plan.lateFrom ? L(`À rattraper · prévue ${wdName(plan.lateFrom)}`, `Catch-up · planned for ${wdName(plan.lateFrom)}`)
                : plan.doneToday ? L(`Séance faite aujourd'hui ✓ · prochaine : ${wdName(plan.nextWeekday)}`, `Done today ✓ · next: ${wdName(plan.nextWeekday)}`)
                  : plan.rest ? L(`Repos aujourd'hui · prochaine : ${wdName(plan.nextWeekday)}`, `Rest day · next: ${wdName(plan.nextWeekday)}`) : L('Séance du jour', 'Today\'s workout')}</p>
              <h2 className="display" style={{ fontSize: 28, lineHeight: 1.1, marginTop: 4 }}>{tx(plan.template.name)}</h2>
              <p className="small soft" style={{ marginTop: 4 }}>{plan.template.items.length} {L('exercices', 'exercises')} · ~{plan.template.duration} min{phase?.kind === 'decharge' ? L(' · semaine de décharge', ' · deload week') : ''}</p>
              {plan.lateFrom && plan.endWeekday && (
                <p className="xs soft" style={{ marginTop: 4 }}>{plan.endWeekday <= 7
                  ? L(`Ta semaine se décale : dernière séance ${wdName(plan.endWeekday)}.`, `Your week shifts: last workout on ${wdName(plan.endWeekday)}.`)
                  : L(`Il reste plus de séances que de jours : saute la moins importante ou reporte-la à lundi.`, `More workouts left than days: skip the least important one or move it to Monday.`)}</p>
              )}
            </div>
            <div className="row" style={{ gap: 6 }}>
              {plan.template.items.slice(1, 6).map((it, i) => <Thumb key={i} ex={getEx(it.ex)} size={40} />)}
            </div>
            <div className="row">
              <button className={`btn lg ${plan.rest ? '' : 'primary'}`} style={{ flex: 1.4 }} onClick={() => start(plan.template, program.id)}>
                <Icon name="play" size={16} />{plan.rest ? L('Faire quand même', 'Train anyway') : L('Démarrer', 'Start')}
              </button>
              <Link className="btn lg glass" style={{ flex: 1 }} to={`/seance/${plan.template.id}?p=${program.id}`}>{L('Aperçu', 'Preview')}</Link>
              {plan.slots.length > 0 && <button className="btn lg glass" style={{ flex: 'none', width: 52, padding: 0 }} aria-label={L('Ma semaine : changer de séance', 'My week: switch workout')} onClick={() => setWeekOpen(true)}><Icon name="calendar" size={20} /></button>}
            </div>
            {plan.lateFrom && plan.todayTemplate && (
              <button className="xs soft" style={{ background: 'none', border: 0, padding: 0, textAlign: 'left', textDecoration: 'underline' }} onClick={() => start(plan.todayTemplate, program.id)}>
                {L(`Ou faire ${tx(plan.todayTemplate.name)} (prévue aujourd'hui)`, `Or do ${tx(plan.todayTemplate.name)} (planned for today)`)}
              </button>
            )}
          </div>
        </section>
      ) : (
        <section className="hero">
          <Cover ex={heroEx} />
          <div className="content" />
          <div className="content">
            <p className="tiny accent">{L('Pour commencer', 'Get started')}</p>
            <h2 className="display" style={{ fontSize: 28, lineHeight: 1.1 }}>{L('Choisis ton programme', 'Pick your program')}</h2>
            <p className="small soft">{L('16 programmes prêts à l\'emploi, ou un programme sur mesure généré par le coach IA.', '16 ready-made programs, or a tailor-made plan from the AI coach.')}</p>
            <div className="row">
              <Link to="/ajouter" className="btn primary lg" style={{ flex: 1.3 }}>{L('Trouver mon programme', 'Find my program')}</Link>
              <Link to="/coach" className="btn lg glass" style={{ flex: 1 }}><Icon name="sparkle" size={18} />{L('Coach IA', 'AI coach')}</Link>
            </div>
          </div>
        </section>
      )}

      <section className="card row top" aria-label={L('Conseil du coach', 'Coach tip')}>
        <span className="icon-btn sm" style={{ background: tip.kind === 'up' ? 'var(--accent)' : 'var(--card2)', color: tip.kind === 'up' ? 'var(--on-accent)' : 'var(--accent)' }}>
          <Icon name={tip.kind === 'up' ? 'trophy' : tip.kind === 'rest' ? 'timer' : 'sparkle'} size={18} />
        </span>
        <div className="grow">
          <p className="tiny muted">{L('Conseil du coach', 'Coach tip')}</p>
          <p className="small" style={{ marginTop: 3 }}>{tip.text}</p>
        </div>
        {tip.ex && <Link to={`/exercice/${tip.ex}`} className="icon-btn sm" style={{ background: 'none' }} aria-label={L('Voir l\'exercice', 'See exercise')}><Icon name="next" size={18} /></Link>}
      </section>

      <section className="card col" style={{ gap: 12 }} aria-label={L('Nutrition du jour', 'Today\'s nutrition')}>
        <Link to="/nutrition" className="row between" style={{ color: 'inherit' }}>
          <h2 className="h3">{L('Nutrition du jour', 'Today\'s nutrition')}</h2>
          <span className="row small muted" style={{ gap: 2 }}>{L('Journal', 'Diary')}<Icon name="next" size={16} /></span>
        </Link>
        {nt ? (
          <div className="row" style={{ gap: 14 }}>
            <Link to="/nutrition" aria-label={L('Ouvrir le journal', 'Open the diary')}><KcalRing eaten={eaten.kcal} target={nt.kcal} size={112} /></Link>
            <div className="col grow" style={{ gap: 7 }}>
              {([[L('Protéines', 'Protein'), eaten.p, nt.p, 'var(--accent)'], [L('Glucides', 'Carbs'), eaten.c, nt.c, 'var(--cyan)'], [L('Lipides', 'Fat'), eaten.f, nt.f, 'var(--orange)']] as const).map(([lab, e, t, col]) => (
                <div key={lab} className="col" style={{ gap: 3 }}>
                  <div className="row between xs"><span className="muted" style={{ fontWeight: 600 }}>{lab}</span><span className="num"><b>{Math.round(e)}</b><span className="muted"> / {t} g</span></span></div>
                  <div className="progress" style={{ height: 6 }}><div style={{ width: `${t ? Math.min(100, (100 * e) / t) : 0}%`, background: col }} /></div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <p className="small soft">{L('Calories, macros, scan des produits et menus IA, au même endroit que tes séances.', 'Calories, macros, barcode scan and AI menus, right next to your workouts.')}</p>
        )}
        <div className="row">
          {nt ? (
            <Link to={`/nutrition/ajouter?repas=${mealNow()}`} className="btn primary" style={{ flex: 1 }}><Icon name="plus" size={16} stroke={2.6} />{L('Ajouter un repas', 'Log a meal')}</Link>
          ) : (
            <Link to="/nutrition/objectifs" className="btn primary" style={{ flex: 1 }}><Icon name="bolt" size={16} />{L('Calculer mes objectifs', 'Set my targets')}</Link>
          )}
          {nt && <Link to="/nutrition/ajouter?mode=photo" className="btn" style={{ flex: 'none', background: 'var(--card2)' }} aria-label={L('Photo du repas (IA)', 'Meal photo (AI)')}><Icon name="camera" size={18} /></Link>}
        </div>
        {nt && <p className="xs muted" style={{ marginTop: -4 }}>{fmtKcal(eaten.kcal, lang)} / {fmtKcal(nt.kcal, lang)} kcal{nt.kind === 'train' ? L(' · jour d\'entraînement', ' · training day') : nt.kind === 'rest' ? L(' · jour de repos', ' · rest day') : nt.kind === 'pause' ? L(' · pause régime', ' · diet break') : ''}</p>}
      </section>

      <section className="card" aria-label={L('Cette semaine', 'This week')}>
        <div className="row between" style={{ marginBottom: 12 }}>
          <h2 className="h3">{L('Cette semaine', 'This week')}</h2>
          <span className="small muted">{weekSessions.length}{program ? ` / ${program.perWeek}` : ''} {L(weekSessions.length > 1 || program ? 'séances' : 'séance', weekSessions.length === 1 && !program ? 'workout' : 'workouts')}</span>
        </div>
        <div className="wk">
          {week.map((d) => (
            <div key={d.iso}>
              <span className="xs muted" style={{ fontWeight: 700 }}>{d.label}</span>
              <span className={`dot ${d.done ? 'done' : ''} ${d.today ? 'today' : ''} ${!d.done && d.late ? 'late' : ''}`}>{d.done && <Icon name="check" size={14} stroke={3} />}</span>
            </div>
          ))}
        </div>
        <div className="wkstats">
          <div><b className="num">{monthCount}</b><span>{L('séances ce mois', 'workouts this month')}</span></div>
          <div><b className="num">{fmtNum(weekVol / 1000, lang)} t</b><span>{L('cette semaine', 'this week')}</span></div>
          {avgKg ? (
            <Link to="/progres"><b className="num">{fmtNum(avgKg, lang)} kg</b><span>{L('moy. 7 jours', '7-day avg')}</span></Link>
          ) : (
            <div><b className="num">{fmtNum(monthKm, lang)} km</b><span>{L('ce mois', 'this month')}</span></div>
          )}
        </div>
      </section>

      <div className="grid3">
        <button className="card col tight" style={{ border: 0, alignItems: 'flex-start' }} onClick={() => start(undefined)}>
          <Icon name="plus" /><span className="small" style={{ fontWeight: 600 }}>{L('Séance libre', 'Free workout')}</span>
        </button>
        <Link to="/nutrition/ajouter?mode=scan" className="card col tight"><Icon name="barcode" /><span className="small" style={{ fontWeight: 600 }}>{L('Scanner', 'Scan food')}</span></Link>
        <Link to="/progres?pesee=1" className="card col tight"><Icon name="scale" /><span className="small" style={{ fontWeight: 600 }}>{L('Me peser', 'Weigh in')}</span></Link>
      </div>

      <section className="col">
        <div className="row between">
          <h2 className="h2">{L('Dernières séances', 'Recent workouts')}</h2>
          {sessions.length > 0 && <Link to="/progres?tab=historique" className="small accent" style={{ fontWeight: 600 }}>{L('Tout voir', 'See all')}</Link>}
        </div>
        {sessions.length === 0 && <div className="empty small">{L('Tes séances apparaîtront ici.', 'Your workouts will show up here.')}</div>}
        <div className="list">
          {sessions.slice(-3).reverse().map((s) => {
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

      {weekOpen && program && plan && (
        <Sheet onClose={() => setWeekOpen(false)}>
          <h2 className="h2">{L('Ma semaine', 'My week')}</h2>
          <p className="xs muted">{tx(program.name)} · {L('touche une séance pour la faire maintenant', 'tap a workout to do it now')}</p>
          <div className="list">
            {plan.slots.map((x, i) => {
              const t = getTemplate(x.templateId);
              const tag = x.status === 'done' ? [L('Faite', 'Done'), 'accent'] : x.status === 'late' ? [L('En retard', 'Late'), 'orange'] : x.status === 'today' ? [L('Aujourd\'hui', 'Today'), 'cyan'] : [L('À venir', 'Upcoming'), ''];
              return (
                <button key={i} className="card link" style={{ border: 0, width: '100%', textAlign: 'left', padding: 10, opacity: x.status === 'done' ? 0.6 : 1 }} disabled={x.status === 'done' || !t}
                  onClick={() => { setWeekOpen(false); start(t, program.id); }}>
                  {t?.items[0] ? <Thumb ex={getEx(t.items[0].ex)} size={44} /> : <span className="thumb" style={{ width: 44, height: 44 }} />}
                  <div className="grow"><p className="small" style={{ fontWeight: 600 }}>{t ? tx(t.name) : '?'}</p><p className="xs muted">{L('Prévue', 'Planned')} {wdName(x.weekday)}</p></div>
                  <span className={`tag ${tag[1]}`}>{tag[0]}</span>
                </button>
              );
            })}
          </div>
          <p className="xs muted">{settings.catchUp !== false
            ? L('Rattrapage activé : une séance ratée t\'est proposée le lendemain (Réglages).', 'Catch-up on: a missed workout is offered the next day (Settings).')
            : L('Rattrapage désactivé : l\'appli suit les jours prévus (Réglages).', 'Catch-up off: the app follows the planned days (Settings).')}</p>
        </Sheet>
      )}

      {showGo && (
        <Sheet onClose={() => setParams({})}>
          <h2 className="h2">{L('Que fait-on ?', 'What\'s next?')}</h2>
          <p className="tiny muted">{L('Entraînement', 'Training')}</p>
          {program && plan?.template && (
            <button className="btn primary lg block" onClick={() => { setParams({}); start(plan.template, program.id); }}>
              <Icon name="play" size={16} />{tx(plan.template.name)}
            </button>
          )}
          <div className="row">
            <button className="btn lg" style={{ flex: 1 }} onClick={() => { setParams({}); start(undefined); }}>{L('Séance libre', 'Free workout')}</button>
            <button className="btn lg" style={{ flex: 1 }} onClick={() => go('/ajouter')}>{L('Autre séance', 'Other workout')}</button>
          </div>
          <p className="tiny muted" style={{ marginTop: 6 }}>{L('Nutrition et corps', 'Nutrition & body')}</p>
          <div className="grid2">
            <button className="btn lg" onClick={() => go(`/nutrition/ajouter?repas=${mealNow()}`)}><Icon name="plate" size={18} />{L('Repas', 'Meal')}</button>
            <button className="btn lg" onClick={() => go('/nutrition/ajouter?mode=scan')}><Icon name="barcode" size={18} />{L('Scanner', 'Scan')}</button>
            <button className="btn lg" onClick={() => go('/nutrition/ajouter?mode=photo')}><Icon name="camera" size={18} />{L('Photo IA', 'AI photo')}</button>
            <button className="btn lg" onClick={() => go('/progres?pesee=1')}><Icon name="scale" size={18} />{L('Me peser', 'Weigh in')}</button>
          </div>
        </Sheet>
      )}
    </div>
  );
}
