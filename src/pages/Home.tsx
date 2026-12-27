import { Fragment, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useStore } from '../lib/store';
import { useL, fmtNum } from '../lib/i18n';
import { getEx, getProgram } from '../lib/exercises';
import { addDays, fmtDay, fmtDuration, fmtLong, fmtMinutes, isoDate, mondayOf, today, weekday } from '../lib/dates';
import { coachTip, dayPlan, phaseAt, sessionKm, sessionName, sessionVolume, weekStreak } from '../lib/training';
import { getTemplate } from '../lib/exercises';
import { exportBackup } from '../lib/backup';
import { driveBackup, driveConfigured, driveStale } from '../lib/drive';
import { useStartWorkout } from '../lib/useStart';
import { WEEKDAYS } from '../lib/labels';
import { Icon, Logo, Sheet, toast } from '../components/ui';
import { Cover, SessionMap } from '../components/Media';
import { fmtKcal, lastWeight, mealNow, sum, targetsFor } from '../lib/nutrition';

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
  // la semaine est finie : première séance de la suivante, pour prendre de l'avance
  const earlySlot = plan?.ahead?.slots.find((x) => x.status !== 'done');
  const earlyT = earlySlot && getTemplate(earlySlot.templateId);
  const early = earlyT && plan?.ahead ? { t: earlyT, week: plan.ahead.week } : undefined;
  // séances du programme faites pour cette semaine, même celles prises en avance
  const slotsDone = plan?.slots.length ? plan.slots.filter((x) => x.status === 'done').length : undefined;
  const wdName = (w?: number) => { const d = w ? tx(WEEKDAYS[(w - 1) % 7]) : ''; return lang === 'en' ? d : d.toLowerCase(); };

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
  // même chiffre que dans Progrès : la moyenne de la dernière semaine pesée (si elle date de moins de 15 jours)
  const lastWeek = lastWeight(body);
  const avgKg = lastWeek && lastWeek.k >= isoDate(addDays(now, -15)) ? lastWeek.avg : null;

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
          <h1 className="h1">{L(`Salut ${settings.profile.prenom ?? ''}`, `Hi ${settings.profile.prenom ?? ''}`)}</h1>
          <p className="small muted" style={{ marginTop: 4 }}>{fmtLong(now, lang)}{streak > 1 ? L(`, ${streak} semaines d'affilée`, `, ${streak} weeks in a row`) : ''}</p>
        </div>
      </div>

      {active && (
        <Link to="/entrainement" className="banner accent">
          <Icon name="timer" size={22} />
          <div className="grow"><p className="h3">{L('Séance en cours', 'Workout in progress')}</p><p className="small">{sessionName(active)}, {fmtDuration(Date.now() - active.start)}</p></div>
          <Icon name="next" />
        </Link>
      )}

      {program && plan?.template ? (
        <section className="hero" aria-label={L('Séance du jour', 'Today\'s workout')}>
          <Cover ex={heroEx} />
          <div className="content">
            <div>
              <h2 className="title-xl">{tx(plan.template.name)}</h2>
              <p className="soft" style={{ marginTop: 4 }}>{plan.lateFrom ? L(`À rattraper, prévue ${wdName(plan.lateFrom)}`, `Catch-up, planned for ${wdName(plan.lateFrom)}`)
                : plan.doneToday ? L(`Séance du jour faite. Prochaine : ${wdName(plan.nextWeekday)}`, `Done for today. Next: ${wdName(plan.nextWeekday)}`)
                  : plan.rest ? L(`Repos aujourd'hui. Prochaine : ${wdName(plan.nextWeekday)}`, `Rest day. Next: ${wdName(plan.nextWeekday)}`)
                    : L(`${plan.template.items.length} exercices, environ ${plan.template.duration} min`, `${plan.template.items.length} exercises, about ${plan.template.duration} min`)}</p>
            </div>
            <div className="row wrap">
              <button className={`btn lg ${plan.rest ? '' : 'primary'}`} style={{ flex: 1.4 }} onClick={() => start(plan.template, program.id, plan.week)}>
                <Icon name="play" size={16} />{plan.week ? L('Commencer', 'Start') : plan.rest ? L('Faire quand même', 'Train anyway') : L('Démarrer', 'Start')}
              </button>
              <Link className="btn lg" style={{ flex: 1 }} to={`/seance/${plan.template.id}?p=${program.id}`}>{L('Aperçu', 'Preview')}</Link>
              {plan.slots.length > 0 && <button className="btn lg" style={{ flex: 'none', width: 52, padding: 0 }} aria-label={L('Ma semaine : changer de séance', 'My week: switch workout')} onClick={() => setWeekOpen(true)}><Icon name="calendar" size={20} /></button>}
            </div>
            {plan.lateFrom && plan.todayTemplate && (
              <button className="linkish" onClick={() => start(plan.todayTemplate, program.id)}>
                {L(`Ou faire ${tx(plan.todayTemplate.name)} à la place`, `Or do ${tx(plan.todayTemplate.name)} instead`)}
              </button>
            )}
            {plan.lateFrom && !plan.todayTemplate && early && (
              <button className="linkish" onClick={() => start(early.t, program.id, early.week)}>
                {L('Ou commencer déjà la semaine prochaine', 'Or start next week now')}
              </button>
            )}
          </div>
        </section>
      ) : (
        <section className="hero">
          <Cover ex={heroEx} />
                    <div className="content">
            <h2 className="title-xl">{L('Choisis ton programme', 'Pick your program')}</h2>
            <p className="soft">{L('16 programmes prêts à suivre, ou un programme sur mesure avec le coach IA.', '16 ready-made programs, or a tailor-made one with the AI coach.')}</p>
            <div className="row">
              <Link to="/ajouter" className="btn primary lg" style={{ flex: 1.3 }}>{L('Trouver mon programme', 'Find my program')}</Link>
              <Link to="/coach" className="btn lg" style={{ flex: 1 }}>{L('Coach IA', 'AI coach')}</Link>
            </div>
          </div>
        </section>
      )}

      {program && (
        <Link to={`/programme/${program.id}`} className="line" style={{ marginTop: -12 }}>
          <span className="grow small"><b>{tx(program.name)}</b>{phase ? <span className="muted">, {phase.kind === 'decharge' ? L('semaine de décharge', 'deload week') : phase.label.toLowerCase()}, {L('semaine', 'week')} {Math.min(phase.week, phase.total)} {L('sur', 'of')} {phase.total}</span> : null}</span>
          <Icon name="next" size={18} />
        </Link>
      )}

      <section aria-label={L('Conseil du coach', 'Coach tip')}>
        <h2 className="h2">{L('Conseil du coach', 'Coach tip')}</h2>
        <p className="soft" style={{ marginTop: 6 }}>{tip.text}{tip.ex && <> <Link to={`/exercice/${tip.ex}`} className="btn text">{L('Voir l\'historique', 'See history')}</Link></>}</p>
      </section>

      <section className="col" style={{ gap: 12 }} aria-label={L('Nutrition du jour', 'Today\'s nutrition')}>
        <Link to="/nutrition" className="row between" style={{ color: 'inherit' }}>
          <h2 className="h2">{L('Nutrition du jour', 'Today\'s nutrition')}</h2>
          <Icon name="next" size={18} className="muted" />
        </Link>
        {nt ? (
          <>
            <div>
              <p className="row between" style={{ alignItems: 'baseline' }}>
                <span><b className="title-xl num">{fmtKcal(Math.abs(nt.kcal - eaten.kcal), lang)}</b> <span className="muted">{nt.kcal >= eaten.kcal ? L('kcal restantes', 'kcal left') : L('kcal en trop', 'kcal over')}</span></span>
                <span className="small muted num">{fmtKcal(eaten.kcal, lang)} / {fmtKcal(nt.kcal, lang)}</span>
              </p>
              <div className="progress" style={{ marginTop: 8 }}><div style={{ width: `${Math.min(100, (100 * eaten.kcal) / nt.kcal)}%`, background: eaten.kcal > nt.kcal ? 'var(--orange)' : undefined }} /></div>
            </div>
            <p className="small soft num">{L('Protéines', 'Protein')} {Math.round(eaten.p)} / {nt.p} g, {L('glucides', 'carbs')} {Math.round(eaten.c)} / {nt.c} g, {L('lipides', 'fat')} {Math.round(eaten.f)} / {nt.f} g{nt.kind === 'train' ? L('. Jour d\'entraînement.', '. Training day.') : nt.kind === 'rest' ? L('. Jour de repos.', '. Rest day.') : nt.kind === 'pause' ? L('. Pause régime.', '. Diet break.') : ''}</p>
            <div className="row">
              <Link to={`/nutrition/ajouter?repas=${mealNow()}`} className="btn" style={{ flex: 1 }}>{L('Ajouter un repas', 'Log a meal')}</Link>
              <Link to="/nutrition/ajouter?mode=photo" className="icon-btn" aria-label={L('Photo du repas (IA)', 'Meal photo (AI)')}><Icon name="camera" /></Link>
              <Link to="/nutrition/ajouter?mode=scan" className="icon-btn" aria-label={L('Scanner un produit', 'Scan a product')}><Icon name="barcode" /></Link>
            </div>
          </>
        ) : (
          <>
            <p className="soft">{L('Calories, macros et scan des produits, réglés sur tes séances.', 'Calories, macros and barcode scan, matched to your workouts.')}</p>
            <Link to="/nutrition/objectifs" className="btn">{L('Calculer mes objectifs', 'Set my targets')}</Link>
          </>
        )}
      </section>

      <section aria-label={L('Cette semaine', 'This week')}>
        <div className="row between" style={{ marginBottom: 12 }}>
          <h2 className="h2">{L('Cette semaine', 'This week')}</h2>
          <span className="small muted">{slotsDone ?? weekSessions.length}{program ? ` / ${program.perWeek}` : ''} {L(weekSessions.length > 1 || program ? 'séances' : 'séance', weekSessions.length === 1 && !program ? 'workout' : 'workouts')}</span>
        </div>
        <div className="wk">
          {week.map((d) => (
            <div key={d.iso}>
              <span className="xs muted" style={{ fontWeight: 700 }}>{d.label}</span>
              <span className={`dot ${d.done ? 'done' : ''} ${d.today ? 'today' : ''} ${!d.done && d.late ? 'late' : ''}`}>{d.done && <Icon name="check" size={14} stroke={3} />}</span>
            </div>
          ))}
        </div>
        <div className="stats" style={{ marginTop: 16 }}>
          <div className="stat"><div className="v">{monthCount}</div><div className="l">{L('séances ce mois', 'workouts this month')}</div></div>
          <div className="stat"><div className="v">{fmtNum(weekVol / 1000, lang)} t</div><div className="l">{L('soulevées cette semaine', 'lifted this week')}</div></div>
          {avgKg ? (
            <Link className="stat" to="/progres"><div className="v">{fmtNum(avgKg, lang)} kg</div><div className="l">{L('poids moyen de la semaine', 'average weight this week')}</div></Link>
          ) : (
            <div className="stat"><div className="v">{fmtNum(monthKm, lang)} km</div><div className="l">{L('ce mois', 'this month')}</div></div>
          )}
        </div>
      </section>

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
          <div className="grow small">{settings.lastBackup ? L('Dernière sauvegarde il y a plus d\'une semaine.', 'Last backup was more than a week ago.') : L('Tes données ne sont que sur ce téléphone.', 'Your data is only on this phone.')}</div>
          <button className="btn sm" onClick={async () => { try { await exportBackup(true); toast(L('Sauvegarde prête', 'Backup ready')); } catch { /* annulé */ } }}>{L('Sauvegarder', 'Back up')}</button>
        </div>
      )}

      <section className="col">
        <div className="row between">
          <h2 className="h2">{L('Dernières séances', 'Recent workouts')}</h2>
          {sessions.length > 0 && <Link to="/progres?tab=historique" className="btn text tap">{L('Tout voir', 'See all')}</Link>}
        </div>
        {sessions.length === 0 && <div className="empty small">{L('Tes séances apparaîtront ici.', 'Your workouts will show up here.')}</div>}
        <div className="list">
          {sessions.slice(-3).reverse().map((s) => {
            return (
              <Link key={s.id} to={`/bilan/${s.id}`} className="card link" style={{ padding: 8 }}>
                <SessionMap ids={s.entries.map((e) => e.ex)} size={48} />
                <div className="grow">
                  <p className="h3 ellipsis">{sessionName(s)}</p>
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
          <p className="small muted">{L('Touche une séance pour la faire maintenant.', 'Tap a workout to do it now.')}</p>
          {plan.lateFrom && plan.endWeekday && (
            <p className="small soft">{plan.endWeekday <= 7
              ? L(`Ta semaine se décale : dernière séance ${wdName(plan.endWeekday)}.`, `Your week shifts: last workout on ${wdName(plan.endWeekday)}.`)
              : L('Il reste plus de séances que de jours : saute la moins importante ou reporte-la à lundi.', 'More workouts left than days: skip the least important one or move it to Monday.')}</p>
          )}
          {[{ slots: plan.slots, week: undefined as string | undefined }, ...(plan.ahead ? [plan.ahead] : [])]
            .filter((wk) => wk.week || !plan.ahead || wk.slots.some((x) => x.status !== 'done')).map((wk) => (
            <Fragment key={wk.week ?? 'now'}>
              {wk.week && <h2 className="h2">{L('Semaine prochaine', 'Next week')}</h2>}
              <div className="list">
                {wk.slots.map((x, i) => {
                  const t = getTemplate(x.templateId);
                  const tag = x.status === 'done' ? [L('Faite', 'Done'), 'accent'] : x.status === 'late' ? [L('En retard', 'Late'), 'orange'] : x.status === 'today' ? [L('Aujourd\'hui', 'Today'), 'cyan'] : [L('À venir', 'Upcoming'), 'plain'];
                  const s = x.sessionId ? sessions.find((y) => y.id === x.sessionId) : undefined;
                  return (
                    <button key={i} className="card link" style={{ border: 0, width: '100%', textAlign: 'left', padding: 10, opacity: x.status === 'done' ? 0.6 : 1 }} disabled={x.status === 'done' || !t}
                      onClick={() => { setWeekOpen(false); start(t, program.id, wk.week); }}>
                      <SessionMap ids={t?.items.map((it) => it.ex) ?? []} size={44} />
                      <div className="grow"><p className="small" style={{ fontWeight: 600 }}>{t ? tx(t.name) : '?'}</p><p className="xs muted">{s ? `${L('Faite', 'Done')} ${wdName(weekday(new Date(s.start)))}` : `${L('Prévue', 'Planned')} ${wdName(x.weekday)}`}</p></div>
                      <span className={`tag ${tag[1]}`}>{tag[0]}</span>
                    </button>
                  );
                })}
              </div>
            </Fragment>
          ))}
          <p className="xs muted">{settings.catchUp !== false
            ? L('Rattrapage activé : une séance ratée t\'est proposée le lendemain (Réglages).', 'Catch-up on: a missed workout is offered the next day (Settings).')
            : L('Rattrapage désactivé : l\'appli suit les jours prévus (Réglages).', 'Catch-up off: the app follows the planned days (Settings).')}</p>
        </Sheet>
      )}

      {showGo && (
        <Sheet onClose={() => setParams({})}>
          <h2 className="h2">{L('Ajouter', 'Add')}</h2>
          {program && plan?.template && (
            <button className="btn primary lg block" onClick={() => { setParams({}); start(plan.template, program.id, plan.week); }}>
              {L('Démarrer', 'Start')} {tx(plan.template.name)}
            </button>
          )}
          <div className="list">
            {([['dumbbell', L('Séance libre', 'Free workout'), () => { setParams({}); start(undefined); }],
              ['list', L('Autre séance', 'Other workout'), () => go('/ajouter')],
              ['plate', L('Repas', 'Meal'), () => go(`/nutrition/ajouter?repas=${mealNow()}`)],
              ['barcode', L('Scanner un produit', 'Scan a product'), () => go('/nutrition/ajouter?mode=scan')],
              ['camera', L('Photo du repas (IA)', 'Meal photo (AI)'), () => go('/nutrition/ajouter?mode=photo')],
              ['scale', L('Me peser', 'Weigh in'), () => go('/progres?pesee=1')]] as const).map(([icon, label, act]) => (
              <button key={icon} className="line h3" onClick={act}><Icon name={icon} className="muted" /><span className="grow">{label}</span></button>
            ))}
          </div>
        </Sheet>
      )}
    </div>
  );
}
