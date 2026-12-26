import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { EntryLog, PlannedEntry, Session, SetLog } from '../types';
import { useStore } from '../lib/store';
import { useL, fmtNum } from '../lib/i18n';
import { exName, exSteps, getEx, youtubeUrl } from '../lib/exercises';
import { fmtDuration, fmtSec } from '../lib/dates';
import { fmtSet, freeEntry, nextSet, parseQuick, sessionName, sessionSets } from '../lib/training';
import { driveAuto } from '../lib/drive';
import { askNotif, notifSupported, unlockAudio } from '../lib/restAlarm';
import { Icon, NumInput, Sheet, toast } from '../components/ui';
import { Demo, Thumb } from '../components/Media';
import { AlternativesSheet, ExercisePicker } from '../components/Exercises';

/** Garde l'écran allumé pendant la séance. */
function useWakeLock() {
  useEffect(() => {
    let lock: { release: () => Promise<void> } | null = null;
    const req = async () => {
      try { lock = await (navigator as unknown as { wakeLock?: { request: (t: string) => Promise<{ release: () => Promise<void> }> } }).wakeLock?.request('screen') ?? null; } catch { /* non supporté */ }
    };
    void req();
    const onVis = () => { if (document.visibilityState === 'visible') void req(); };
    document.addEventListener('visibilitychange', onVis);
    return () => { document.removeEventListener('visibilitychange', onVis); void lock?.release().catch(() => undefined); };
  }, []);
}

const num = (v: string) => {
  const x = Number(v.replace(',', '.'));
  return v.trim() === '' || !Number.isFinite(x) ? undefined : x;
};

/** Nom raccourci pour les onglets : coupé entre deux mots, jamais au milieu. */
const shortName = (name: string) => (name.length <= 24 ? name : `${name.slice(0, 24).replace(/\s+\S*$/, '')}…`);

export default function Workout() {
  const { L, tx, lang } = useL();
  const nav = useNavigate();
  const active = useStore((s) => s.active);
  const sessions = useStore((s) => s.sessions);
  const settings = useStore((s) => s.settings);
  const update = useStore((s) => s.updateActive);
  const finish = useStore((s) => s.finishActive);
  const cancel = useStore((s) => s.cancelActive);
  const setSettings = useStore((s) => s.setSettings);
  const [, tick] = useState(0);
  const [picker, setPicker] = useState<null | 'add' | 'replace'>(null);
  const [quick, setQuick] = useState('');
  const [menu, setMenu] = useState(false);
  const [alts, setAlts] = useState(false);
  const [howto, setHowto] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  const chipsRef = useRef<HTMLDivElement>(null);
  useWakeLock();
  useEffect(() => {
    const t = setInterval(() => tick((x) => x + 1), 1000);
    return () => clearInterval(t);
  }, []);

  const hasWarmup = !!active?.warmup.length;
  const cur = active?.cur ?? (hasWarmup ? -1 : 0);
  useEffect(() => {
    chipsRef.current?.querySelector('[data-on="1"]')?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }, [cur]);

  // au début du repos, la prochaine série reste visible au-dessus de la barre
  const resting = !!active?.restEnd;
  const doneHere = active?.entries[cur]?.sets.filter((x) => x.done).length ?? 0;
  useEffect(() => {
    if (resting) document.querySelector('.setrow.is-next')?.scrollIntoView({ block: 'nearest' });
  }, [resting, cur, doneHere]);

  if (!active) {
    return (
      <div className="page no-nav">
        <div className="empty col" style={{ alignItems: 'center' }}>
          <p>{L('Aucune séance en cours.', 'No workout in progress.')}</p>
          <Link to="/" className="btn primary">{L('Retour à l\'accueil', 'Back home')}</Link>
        </div>
      </div>
    );
  }

  const setCur = (i: number) => { setQuick(''); setQuickOpen(false); update((s) => ({ ...s, cur: i })); };
  const finishIdx = active.entries.length;
  const entry: EntryLog | undefined = cur >= 0 && cur < finishIdx ? active.entries[cur] : undefined;
  const totalSets = active.entries.reduce((n, e) => n + e.sets.length, 0);
  const doneCount = sessionSets(active);

  const patchEntry = (i: number, fn: (e: EntryLog) => EntryLog) =>
    update((s) => ({ ...s, entries: s.entries.map((e, k) => (k === i ? fn(e) : e)) }));

  /** Remplace l'exercice en cours (machine prise…). Les séries faites restent sur l'exercice d'origine ;
   *  l'exercice prévu est mémorisé pour y revenir d'un appui, avec ses consignes et ses séries d'avant. */
  const swapTo = (id: string) => {
    if (!active) return;
    const old = active.entries[cur];
    if (!old || id === old.ex) return;
    const planned: PlannedEntry = old.swappedFrom ?? (({ sets: _s, swappedFrom: _w, note: _n, ...rest }) => { void _s; void _w; void _n; return rest; })(old);
    const doneSets = old.sets.filter((st) => st.done);
    const left = Math.max(1, old.sets.length - doneSets.length);
    const pending = () => Array.from({ length: left }, () => ({ done: false }));
    const back = planned.ex === id;
    const repl: EntryLog = back
      ? { ...planned, sets: pending() }
      : { ...freeEntry(id, sessions, lang), target: old.target, sets: pending(), ss: old.ss, swappedFrom: planned };
    const prev = active.entries[cur - 1];
    if (back && !doneSets.length && prev && prev.ex === id && !prev.sets.some((st) => !st.done)) {
      // retour sur l'exercice prévu : on recolle la suite à ses séries déjà faites
      update((s) => ({ ...s, entries: [...s.entries.slice(0, cur - 1), { ...prev, ...planned, sets: [...prev.sets, ...pending()], ss: old.ss }, ...s.entries.slice(cur + 1)], cur: cur - 1 }));
    } else if (doneSets.length) {
      update((s) => ({ ...s, entries: [...s.entries.slice(0, cur), { ...old, sets: doneSets, ss: false }, repl, ...s.entries.slice(cur + 1)], cur: cur + 1 }));
    } else {
      patchEntry(cur, () => repl);
    }
    toast(back ? L(`Retour à : ${planned.label ?? exName(getEx(id), lang)}`, `Back to: ${planned.label ?? exName(getEx(id), 'en')}`)
      : L(`Remplacé par : ${exName(getEx(id), lang)}`, `Swapped for: ${exName(getEx(id), 'en')}`));
  };
  const patchSet = (i: number, j: number, p: Partial<SetLog>) =>
    patchEntry(i, (e) => ({ ...e, sets: e.sets.map((st, k) => (k === j ? { ...st, ...p } : st)) }));

  const startRest = (sec: number) => {
    unlockAudio();
    if (sec <= 0) return;
    update((s) => ({ ...s, restEnd: Date.now() + sec * 1000, restTotal: sec }));
  };

  const toggleDone = (i: number, j: number) => {
    unlockAudio();
    const e = active.entries[i];
    const st = e.sets[j];
    const ex = getEx(e.ex);
    if (st.done) { patchSet(i, j, { done: false }); return; }
    const time = e.target?.time || ex.mode === 'duree';
    const fill: Partial<SetLog> = { done: true };
    if (ex.mode === 'cardio') {
      if (st.sec == null) fill.sec = (e.hint?.reps?.[j] ?? e.target?.max ?? 20) * 60;
    } else if (time) {
      if (st.sec == null) fill.sec = e.hint?.reps?.[j] ?? e.target?.max ?? 30;
    } else {
      if (st.reps == null) fill.reps = e.hint?.reps?.[j] ?? e.target?.max ?? 10;
      if (st.kg == null && e.hint?.kg) fill.kg = e.hint.kg;
    }
    patchSet(i, j, fill);
    const remaining = e.sets.filter((x, k) => !x.done && k !== j).length;
    const prevSs = i > 0 && active.entries[i - 1].ss;
    if (e.ss && i + 1 < finishIdx) {
      toast(L(`Enchaîne : ${exName(getEx(active.entries[i + 1].ex), lang)}`, `Next up: ${exName(getEx(active.entries[i + 1].ex), lang)}`));
      setCur(i + 1);
      return;
    }
    startRest(e.target?.rest ?? settings.rest);
    if (prevSs && active.entries[i - 1].sets.some((x) => !x.done)) setCur(i - 1);
    else if (!remaining) toast(L('Exercice terminé', 'Exercise done'));
  };

  const applyQuick = () => {
    if (!entry) return;
    const parsed = parseQuick(quick);
    if (!parsed.length) { toast(L('Format : 80 x 6, 80 x 5…', 'Format: 80 x 6, 80 x 5…')); return; }
    patchEntry(cur, (e) => {
      const sets = e.sets.slice();
      let k = sets.findIndex((s) => !s.done);
      if (k < 0) k = sets.length;
      for (const p of parsed) {
        sets[k] = { ...(sets[k] ?? {}), ...p, done: true };
        k++;
      }
      return { ...e, sets };
    });
    setQuick('');
    setQuickOpen(false);
    startRest(entry.target?.rest ?? settings.rest);
  };

  const finishWorkout = () => {
    const unfinished = active.entries.some((e) => e.sets.some((s) => !s.done));
    if (!doneCount && !window.confirm(L('Aucune série validée. Enregistrer quand même ?', 'No sets logged. Save anyway?'))) return;
    const clean: Session = { ...active, entries: active.entries.map((e) => ({ ...e, sets: unfinished ? e.sets.filter((s) => s.done) : e.sets })).filter((e) => e.sets.length), restEnd: undefined, restTotal: undefined, cur: undefined };
    update(() => clean);
    const s = finish();
    if (s) {
      nav(`/bilan/${s.id}?new=1`, { replace: true });
      void driveAuto().then((ok) => ok && toast(L('Sauvegardé sur Google Drive', 'Saved to Google Drive')));
    }
  };

  // prochaine série à faire : ce qu'on prépare pendant le repos
  const upcoming = nextSet(active, cur);
  const restLeft = active.restEnd ? Math.max(0, Math.ceil((active.restEnd - Date.now()) / 1000)) : 0;

  return (
    <div className="page no-nav" style={{ paddingBottom: active.restEnd ? 220 : 40 }} onPointerDown={unlockAudio}>
      <div className="topbar">
        <button className="icon-btn" aria-label={L('Accueil (la séance continue)', 'Home (workout keeps running)')} onClick={() => nav('/')}><Icon name="back" /></button>
        <div className="title">
          <p className="xs muted ellipsis" style={{ fontWeight: 500 }}>{sessionName(active)}{active.deload ? L(' · décharge', ' · deload') : ''}</p>
          <p className="display num" style={{ fontSize: 20 }}>{fmtDuration(Date.now() - active.start)}</p>
        </div>
        <button className="btn sm" style={{ color: 'var(--accent-text)' }} onClick={() => setCur(finishIdx)}>{L('Terminer', 'Finish')}</button>
      </div>

      {notifSupported() && !settings.notifAsked && typeof Notification !== 'undefined' && Notification.permission === 'default' && (
        <div className="banner info small">
          <Icon name="timer" size={20} />
          <span className="grow">{L('Sois prévenu de la fin du repos même téléphone verrouillé.', 'Get the end-of-rest alert even when your phone is locked.')}</span>
          <button className="btn sm primary" onClick={async () => { const ok = await askNotif(); setSettings({ notifAsked: true }); toast(ok ? L('Notifications activées', 'Notifications on') : L('Notifications refusées', 'Notifications declined')); }}>{L('Activer', 'Turn on')}</button>
          <button className="btn sm" onClick={() => setSettings({ notifAsked: true })} aria-label={L('Plus tard', 'Later')}><Icon name="close" size={14} /></button>
        </div>
      )}

      <div className="col tight">
        <div className="row between xs muted"><span>{cur < 0 ? L('Échauffement', 'Warm-up') : cur < finishIdx ? `${L('Exercice', 'Exercise')} ${cur + 1} / ${finishIdx}` : L('Fin de séance', 'Wrap-up')}</span><span>{doneCount} / {totalSets} {L('séries', 'sets')}</span></div>
        <div className="progress"><div style={{ width: `${totalSets ? (100 * doneCount) / totalSets : 0}%` }} /></div>
      </div>

      <div className="chips" ref={chipsRef}>
        {hasWarmup && <button data-on={cur === -1 ? 1 : 0} className={`chip ${cur === -1 ? 'on' : ''}`} onClick={() => setCur(-1)}>{L('Échauffement', 'Warm-up')}</button>}
        {active.entries.map((e, i) => {
          const done = e.sets.length > 0 && e.sets.every((s) => s.done);
          return (
            <button key={i} data-on={cur === i ? 1 : 0} className={`chip ${cur === i ? 'on' : ''} ${done ? 'done' : ''}`} onClick={() => setCur(i)}>
              {done && <Icon name="check" size={14} stroke={3} />}{i + 1}. {shortName(e.label ?? exName(getEx(e.ex), lang))}
            </button>
          );
        })}
        <button className="chip" onClick={() => setPicker('add')}>+ {L('Exercice', 'Exercise')}</button>
        <button data-on={cur === finishIdx ? 1 : 0} className={`chip ${cur === finishIdx ? 'on' : ''}`} onClick={() => setCur(finishIdx)}>{L('Fin', 'Finish')}</button>
      </div>

      {/* ---------- Échauffement ---------- */}
      {cur === -1 && (
        <section className="col">
          <h1 className="h1">{L('Échauffement', 'Warm-up')}</h1>
          <p className="small muted">{L('5 minutes pour préparer les articulations. Coche au fur et à mesure.', '5 minutes to prepare your joints. Tick as you go.')}</p>
          <div className="list">
            {active.warmup.map((w, i) => {
              const ex = getEx(w.ex);
              const key = `${i}`;
              const on = active.warmupDone.includes(key);
              return (
                <div key={i} className="card link" style={{ padding: 8 }}>
                  <button className="row grow" style={{ background: 'none', border: 0, padding: 0, textAlign: 'left', gap: 12 }}
                    onClick={() => update((s) => ({ ...s, warmupDone: on ? s.warmupDone.filter((x) => x !== key) : [...s.warmupDone, key] }))}>
                    <Thumb ex={ex} size={52} />
                    <div className="grow"><p className="h3 clamp2">{exName(ex, lang)}</p><p className="xs muted">{tx(w.dose)}</p></div>
                    <span className={`check ${on ? 'on' : ''}`} ><Icon name="check" size={16} stroke={3} /></span>
                  </button>
                  <a className="icon-btn sm" href={youtubeUrl(ex, lang)} target="_blank" rel="noreferrer" aria-label={L('Vidéo', 'Video')}><Icon name="video" size={18} /></a>
                </div>
              );
            })}
          </div>
          <button className="btn primary lg block" onClick={() => setCur(0)}>{L('Passer aux exercices', 'Go to the exercises')}</button>
        </section>
      )}

      {/* ---------- Exercice ---------- */}
      {entry && (() => {
        const ex = getEx(entry.ex);
        const time = entry.target?.time || ex.mode === 'duree';
        const cardio = ex.mode === 'cardio';
        const pdc = ex.mode === 'pdc';
        const prevSs = cur > 0 && active.entries[cur - 1].ss;
        const allDone = entry.sets.length > 0 && entry.sets.every((s) => s.done);
        const nextIdx = entry.sets.findIndex((x) => !x.done);
        const cols = [...(cardio ? ['min', 'km'] : time ? ['+ kg', 's'] : [pdc ? '+ kg' : 'kg', L('reps', 'reps')]), L('Effort', 'Effort')];
        return (
          <section className="col" style={{ gap: 14 }}>
            <Demo key={ex.id} ex={ex} label={exName(ex, lang)} />
            <div className="row" style={{ gap: 12, alignItems: 'flex-start' }}>
              <div className="grow">
                <h1 className="title-xl">{entry.label ?? exName(ex, lang)}</h1>
                <p className="small muted" style={{ marginTop: 2 }}>
                  {entry.target ? `${entry.target.sets} × ${entry.target.min === entry.target.max ? entry.target.max : `${entry.target.min}-${entry.target.max}`}${time ? ' s' : cardio ? ' min' : ''}, ${L('repos', 'rest')} ${fmtSec(entry.target.rest)}` : L('Exercice ajouté', 'Added exercise')}
                </p>
              </div>
              <button className="icon-btn" aria-label={L('Options de l\'exercice', 'Exercise options')} onClick={() => setMenu(true)}><Icon name="list" size={18} /></button>
            </div>
            {(entry.ss || prevSs) && <p className="small soft" style={{ fontWeight: 600 }}>{entry.ss ? L('Superset : enchaîne avec le suivant', 'Superset: go straight to the next one') : L('Superset avec le précédent', 'Superset with the previous one')}</p>}
            {entry.swappedFrom && (
              <div className="row small" style={{ marginTop: -6, gap: 8, flexWrap: 'wrap' }}>
                <span className="muted">{L('Remplace', 'Replaces')} : <b className="soft">{entry.swappedFrom.label ?? exName(getEx(entry.swappedFrom.ex), lang)}</b></span>
                <button className="btn sm" onClick={() => swapTo(entry.swappedFrom!.ex)}><Icon name="back" size={14} />{L('Revenir', 'Go back')}</button>
              </div>
            )}
            {entry.suggestion && <p className="soft">{entry.suggestion}</p>}

            <div className="col" style={{ gap: 6 }}>
              <div className="setrow head"><span aria-hidden="true" /><span>{L('Avant', 'Last')}</span>{cols.map((c) => <span key={c} style={{ textAlign: 'center' }}>{c}</span>)}<span /></div>
              {entry.sets.map((st, j) => {
                const ph = entry.hint;
                const phReps = ph?.reps?.[j];
                return (
                  <div key={j} className={`setrow ${st.done ? 'is-done' : j === nextIdx ? 'is-next' : ''}`}>
                    <span className="n">{j + 1}</span>
                    <span className="prev ellipsis">{ph?.prev?.[j] ?? '—'}</span>
                    {cardio ? (
                      <>
                        <NumInput className="cell" inputMode="decimal" aria-label="Minutes" placeholder={String(phReps ?? entry.target?.max ?? '')} value={st.sec != null ? Math.round(st.sec / 60) : undefined} onValue={(v) => patchSet(cur, j, { sec: v != null ? v * 60 : undefined })} />
                        <NumInput className="cell" inputMode="decimal" aria-label="Km" placeholder="—" value={st.km} onValue={(v) => patchSet(cur, j, { km: v })} />
                      </>
                    ) : time ? (
                      <>
                        <NumInput className="cell" inputMode="decimal" aria-label="Kg" placeholder="—" value={st.kg} onValue={(v) => patchSet(cur, j, { kg: v })} />
                        <NumInput className="cell" inputMode="numeric" aria-label={L('Secondes', 'Seconds')} placeholder={String(phReps ?? entry.target?.max ?? '')} value={st.sec} onValue={(v) => patchSet(cur, j, { sec: v })} />
                      </>
                    ) : (
                      <>
                        <NumInput className="cell" inputMode="decimal" aria-label="Kg" placeholder={ph?.kg != null ? fmtNum(ph.kg, lang, 2) : '—'} value={st.kg} onValue={(v) => patchSet(cur, j, { kg: v })} />
                        <NumInput className="cell" inputMode="numeric" aria-label={L('Répétitions', 'Reps')} placeholder={String(phReps ?? entry.target?.max ?? '')} value={st.reps} onValue={(v) => patchSet(cur, j, { reps: v })} />
                      </>
                    )}
                    <select className="cell" aria-label={L('Effort ressenti sur 10', 'Effort out of 10')} value={st.rpe ?? ''} onChange={(e) => patchSet(cur, j, { rpe: num(e.target.value) })} style={{ padding: 0, appearance: 'none', textAlignLast: 'center' }}>
                      <option value="">—</option>
                      {[6, 7, 7.5, 8, 8.5, 9, 9.5, 10].map((r) => <option key={r} value={r}>{r}</option>)}
                    </select>
                    <button className={`check ${st.done ? 'on' : ''}`} aria-label={st.done ? L('Annuler la série', 'Undo set') : L('Valider la série', 'Complete set')} aria-pressed={st.done} onClick={() => toggleDone(cur, j)}>
                      <Icon name="check" size={18} stroke={3} />
                    </button>
                  </div>
                );
              })}
              <div className="row" style={{ marginTop: 4 }}>
                <button className="btn sm ghost" style={{ flex: 1 }} onClick={() => patchEntry(cur, (e) => ({ ...e, sets: [...e.sets, { done: false }] }))}>+ {L('Série', 'Set')}</button>
                <button className="btn sm ghost" style={{ flex: 1 }} disabled={entry.sets.length <= 1} onClick={() => patchEntry(cur, (e) => {
                  const k = e.sets.map((s) => s.done).lastIndexOf(false);
                  return { ...e, sets: e.sets.filter((_, idx) => idx !== (k >= 0 ? k : e.sets.length - 1)) };
                })}>− {L('Série', 'Set')}</button>
              </div>
            </div>
            <p className="xs muted">{L('En gris, ce que je te propose : coche la série pour le garder. L\'effort va de 6 (facile) à 10 (tu ne pouvais plus en faire une).', 'In grey, what I suggest: tick the set to keep it. Effort goes from 6 (easy) to 10 (nothing left).')}</p>

            {entry.tip && <p className="small soft">{L('Consigne', 'Cue')} : {entry.tip}</p>}

            <div className="row wrap" style={{ gap: 8 }}>
              <button className="btn sm" style={{ flex: '1 1 40%' }} onClick={() => setHowto(true)}>{L('Comment faire', 'How to do it')}</button>
              {!cardio && <button className="btn sm" style={{ flex: '1 1 40%' }} onClick={() => setAlts(true)}>{L('Machine prise ?', 'Machine taken?')}</button>}
              {!cardio && !time && !quickOpen && <button className="btn sm" style={{ flex: '1 1 40%' }} onClick={() => setQuickOpen(true)}>{L('Tout noter d\'un coup', 'Log all sets at once')}</button>}
            </div>
            {quickOpen && (
              <div className="row">
                <input className="input" autoFocus value={quick} onChange={(e) => setQuick(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && applyQuick()} placeholder="80 x 6, 80 x 5, 77,5 x 5" aria-label={L('Saisie rapide', 'Quick entry')} />
                <button className="btn" onClick={applyQuick} disabled={!quick.trim()}>{L('Valider', 'Save')}</button>
              </div>
            )}

            <input className="input" value={entry.note ?? ''} placeholder={L('Note : sensation, douleur, réglage…', 'Note: feeling, pain, machine setting…')}
              onChange={(e) => patchEntry(cur, (x) => ({ ...x, note: e.target.value }))} aria-label={L('Note de l\'exercice', 'Exercise note')} />

            <div className="row">
              <button className="btn lg" style={{ flex: 1 }} disabled={cur <= (hasWarmup ? -1 : 0)} onClick={() => setCur(cur - 1)}><Icon name="back" size={18} />{L('Précédent', 'Previous')}</button>
              <button className={`btn lg ${allDone ? 'primary' : ''}`} style={{ flex: 1.3 }} onClick={() => setCur(cur + 1)}>{cur + 1 < finishIdx ? L('Suivant', 'Next') : L('Terminer', 'Finish')}<Icon name="next" size={18} /></button>
            </div>
          </section>
        );
      })()}

      {/* ---------- Fin ---------- */}
      {cur >= finishIdx && (
        <section className="col">
          <h1 className="h1">{L('Fin de séance', 'Wrap-up')}</h1>
          <div className="stats">
            <div className="stat"><div className="v">{doneCount}</div><div className="l">{L('séries', 'sets')}</div></div>
            <div className="stat"><div className="v">{active.entries.filter((e) => e.sets.some((x) => x.done)).length}</div><div className="l">{L('exercices', 'exercises')}</div></div>
            <div className="stat"><div className="v num">{fmtDuration(Date.now() - active.start)}</div><div className="l">{L('durée', 'time')}</div></div>
          </div>
          {active.entries.some((e) => e.sets.some((s) => !s.done)) && <p className="small muted">{L('Les séries non validées ne seront pas enregistrées.', 'Unchecked sets won\'t be saved.')}</p>}
          {active.cardioAfter !== undefined && (
            <label className="field"><span>{L('Cardio après la séance (min)', 'Cardio after the session (min)')}</span>
              <NumInput className="input" inputMode="numeric" value={active.cardioMin} placeholder={active.cardioAfter ? '20-30' : '0'} onValue={(v) => update((s) => ({ ...s, cardioMin: v }))} /></label>
          )}
          <div className="field"><span>{L('Difficulté de la séance (10 = à fond)', 'How hard was it (10 = all out)')}</span>
            <div className="chips wrap">
              {[5, 6, 7, 8, 9, 10].map((r) => <button key={r} className={`chip ${active.rpe === r ? 'on' : ''}`} style={{ minWidth: 44 }} onClick={() => update((s) => ({ ...s, rpe: r }))}>{r}</button>)}
            </div></div>
          <label className="field"><span>Notes</span>
            <textarea className="input" value={active.notes ?? ''} onChange={(e) => update((s) => ({ ...s, notes: e.target.value }))} placeholder={L('Série en plus, douleur, sensations…', 'Extra set, pain, how you felt…')} /></label>
          <button className="btn primary lg block" onClick={finishWorkout}><Icon name="check" size={18} stroke={3} />{L('Terminer et enregistrer', 'Finish and save')}</button>
          <button className="btn danger block" onClick={() => { if (window.confirm(L('Abandonner cette séance ? Rien ne sera enregistré.', 'Discard this workout? Nothing will be saved.'))) { cancel(); nav('/'); } }}>{L('Abandonner la séance', 'Discard workout')}</button>
        </section>
      )}

      {/* ---------- Repos ---------- */}
      {active.restEnd && (
        <div className="timer-bar" role="timer" aria-live="off">
          <div className="row between" style={{ alignItems: 'flex-end', gap: 14 }}>
            <div style={{ flex: 'none' }}>
              <p className="small muted">{L('Repos', 'Rest')}</p>
              <p className="big num" aria-label={L('Repos restant', 'Rest left')}>{restLeft < 60 ? `${restLeft} s` : fmtSec(restLeft)}</p>
            </div>
            <button className="next" onClick={() => upcoming && setCur(upcoming.i)}>
              {upcoming ? (
                <>
                  <span className="small muted ellipsis">{upcoming.i !== cur ? (active.entries[upcoming.i].label ?? exName(getEx(active.entries[upcoming.i].ex), lang)) : L(`Série ${upcoming.j + 1} sur ${active.entries[upcoming.i].sets.length}`, `Set ${upcoming.j + 1} of ${active.entries[upcoming.i].sets.length}`)}</span>
                  <span className="big num">{fmtSet(upcoming.set, getEx(active.entries[upcoming.i].ex), lang, active.entries[upcoming.i].target?.time).replace(' × ', ' kg × ')}</span>
                </>
              ) : <span className="small muted">{L('Toutes les séries sont faites.', 'All sets are done.')}</span>}
            </button>
          </div>
          <div className="progress"><div style={{ width: `${active.restTotal ? (100 * restLeft) / active.restTotal : 0}%` }} /></div>
          <div className="row" style={{ gap: 8 }}>
            <button className="btn sm" style={{ flex: 1 }} onClick={() => update((s) => ({ ...s, restEnd: Math.max(Date.now() + 1000, (s.restEnd ?? 0) - 15000) }))}>−15 s</button>
            <button className="btn sm" style={{ flex: 1 }} onClick={() => update((s) => ({ ...s, restEnd: (s.restEnd ?? Date.now()) + 15000, restTotal: (s.restTotal ?? 0) + 15 }))}>+15 s</button>
            <button className="btn sm" style={{ flex: 1.2 }} onClick={() => update((s) => ({ ...s, restEnd: undefined, restTotal: undefined }))}>{L('Passer le repos', 'Skip rest')}</button>
          </div>
        </div>
      )}

      {howto && entry && (() => {
        const ex = getEx(entry.ex);
        const { steps, english } = exSteps(ex, lang);
        return (
          <Sheet onClose={() => setHowto(false)}>
            <h2 className="h2">{exName(ex, lang)}</h2>
            <Demo ex={ex} label={exName(ex, lang)} />
            {steps.length > 0 && !english && <ol className="steps">{steps.map((x, i) => <li key={i}>{x}</li>)}</ol>}
            <div className="row">
              <a className="btn" style={{ flex: 1 }} href={youtubeUrl(ex, lang)} target="_blank" rel="noreferrer"><Icon name="video" size={18} />{L('Vidéos', 'Videos')}</a>
              <Link className="btn" style={{ flex: 1 }} to={`/exercice/${ex.id}`}>{L('Fiche et historique', 'Details and history')}</Link>
            </div>
            <button className="btn primary lg block" onClick={() => setHowto(false)}>{L('Retour à mes séries', 'Back to my sets')}</button>
          </Sheet>
        );
      })()}

      {menu && entry && (
        <Sheet onClose={() => setMenu(false)}>
          <h2 className="h2">{entry.label ?? exName(getEx(entry.ex), lang)}</h2>
          <Link className="btn lg block" to={`/exercice/${entry.ex}`}><Icon name="list" size={18} />{L('Fiche et historique', 'Details and history')}</Link>
          <a className="btn lg block" href={youtubeUrl(getEx(entry.ex), lang)} target="_blank" rel="noreferrer"><Icon name="video" size={18} />{L('Vidéos de l\'exercice', 'Exercise videos')}</a>
          <button className="btn lg block" onClick={() => { setMenu(false); setAlts(true); }}><Icon name="copy" size={18} />{L('Alternatives (machine prise…)', 'Alternatives (machine taken…)')}</button>
          <button className="btn lg block" onClick={() => { setMenu(false); setPicker('replace'); }}><Icon name="search" size={18} />{L('Remplacer par un autre exercice', 'Swap for another exercise')}</button>
          <button className="btn danger lg block" onClick={() => {
            setMenu(false);
            update((s) => ({ ...s, entries: s.entries.filter((_, k) => k !== cur), cur: Math.min(cur, s.entries.length - 1) }));
          }}><Icon name="trash" size={18} />{L('Retirer de la séance', 'Remove from workout')}</button>
        </Sheet>
      )}

      {alts && entry && (
        <AlternativesSheet ex={getEx(entry.ex)} onClose={() => setAlts(false)} onMore={() => { setAlts(false); setPicker('replace'); }}
          planned={entry.swappedFrom ? { ex: getEx(entry.swappedFrom.ex), label: entry.swappedFrom.label, last: entry.swappedFrom.hint?.prev?.join(' · ') } : undefined}
          onPick={(id) => { swapTo(id); setAlts(false); }} />
      )}

      {picker && (
        <ExercisePicker single={picker === 'replace'} onClose={() => setPicker(null)} onPick={(ids) => {
          if (picker === 'replace' && entry) {
            swapTo(ids[0]);
          } else {
            update((s) => ({ ...s, entries: [...s.entries, ...ids.map((id) => freeEntry(id, sessions, lang))], cur: s.entries.length }));
          }
          setPicker(null);
        }} />
      )}
    </div>
  );
}
