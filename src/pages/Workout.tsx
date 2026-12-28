import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { EntryLog, PlannedEntry, Session, SetLog } from '../types';
import { useStore } from '../lib/store';
import { useL, fmtNum } from '../lib/i18n';
import { exName, exSteps, frameCount, getEx, isDrawn, youtubeUrl } from '../lib/exercises';
import { fmtDay, fmtDuration, fmtSec } from '../lib/dates';
import { fmtSet, freeEntry, doneSets, plannedKg, sessionName, sessionSets } from '../lib/training';
import { driveAuto } from '../lib/drive';
import { askNotif, notifSupported, unlockAudio } from '../lib/restAlarm';
import { Icon, NumInput, Sheet, toast } from '../components/ui';
import { Demo, MuscleMap, Thumb } from '../components/Media';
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

/** Repère rond : un chiffre, et la part déjà faite tout autour. */
function Ring({ size, part = 0, label, big, on, children }: { size: number; part?: number; label: string; big?: boolean; on?: boolean; children: ReactNode }) {
  const w = big ? 7 : 6;
  const r = (size - w) / 2;
  const c = 2 * Math.PI * r;
  return (
    <span className={`ring ${big ? 'big' : ''} ${on ? 'on' : ''}`}>
      <span className="ring-in" style={{ width: size, height: size }}>
        <svg width={size} height={size} aria-hidden="true">
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--track)" strokeWidth={w} />
          {part > 0 && <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--accent)" strokeWidth={w} strokeLinecap="round" strokeDasharray={`${c * Math.min(1, part)} ${c}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />}
        </svg>
        <b className="num">{children}</b>
      </span>
      <span className="lbl">{label}</span>
    </span>
  );
}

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
  const [edit, setEdit] = useState<number | null>(null);
  const [noteOpen, setNoteOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const [alts, setAlts] = useState(false);
  const [howto, setHowto] = useState(false);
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

  const setCur = (i: number) => { setEdit(null); setNoteOpen(false); update((s) => ({ ...s, cur: i })); window.scrollTo(0, 0); };
  const finishIdx = active.entries.length;
  const entry: EntryLog | undefined = cur >= 0 && cur < finishIdx ? active.entries[cur] : undefined;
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

  /** Temps de repos de l'exercice en cours, et du repos déjà lancé. */
  const changeRest = (d: number) => {
    if (!entry) return;
    const rest = Math.min(600, Math.max(15, (entry.target?.rest ?? settings.rest) + d));
    patchEntry(cur, (e) => ({ ...e, target: e.target ? { ...e.target, rest } : { sets: e.sets.length, min: 8, max: 12, rest } }));
    update((s) => (s.restEnd ? { ...s, restEnd: Math.max(Date.now() + 1000, s.restEnd + d * 1000), restTotal: Math.max(1, (s.restTotal ?? rest) + d) } : s));
  };

  const toggleDone = (i: number, j: number) => {
    unlockAudio();
    const e = active.entries[i];
    const st = e.sets[j];
    const ex = getEx(e.ex);
    if (st.done) {
      // série annulée : le repos qu'elle avait lancé s'arrête aussi
      patchSet(i, j, { done: false });
      update((s) => ({ ...s, restEnd: undefined, restTotal: undefined }));
      return;
    }
    const time = e.target?.time || ex.mode === 'duree';
    const fill: Partial<SetLog> = { done: true };
    if (ex.mode === 'cardio') {
      if (st.sec == null) fill.sec = (e.hint?.reps?.[j] ?? e.target?.max ?? 20) * 60;
    } else if (time) {
      if (st.sec == null) fill.sec = e.hint?.reps?.[j] ?? e.target?.max ?? 30;
    } else {
      if (st.reps == null) fill.reps = e.hint?.reps?.[j] ?? e.target?.max ?? 10;
      const kg = plannedKg(e, j);
      if (st.kg == null && kg) fill.kg = kg;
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

  const restLeft = active.restEnd ? Math.max(0, Math.ceil((active.restEnd - Date.now()) / 1000)) : 0;

  return (
    <div className="page no-nav" style={{ paddingBottom: 40 }} onPointerDown={unlockAudio}>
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

      <nav className="steps-nav" ref={chipsRef} aria-label={L('Exercices de la séance', 'Workout exercises')}>
        {hasWarmup && <button data-on={cur === -1 ? 1 : 0} aria-current={cur === -1} className={`step ${cur === -1 ? 'on' : ''} ${active.warmupDone.length >= active.warmup.length ? 'done' : ''}`} aria-label={L('Échauffement', 'Warm-up')} onClick={() => setCur(-1)}><Icon name="flame" size={18} /></button>}
        {active.entries.map((e, i) => {
          const done = e.sets.length > 0 && e.sets.every((x) => x.done);
          return (
            <button key={i} data-on={cur === i ? 1 : 0} aria-current={cur === i} className={`step ${cur === i ? 'on' : ''} ${done ? 'done' : ''}`}
              aria-label={`${i + 1}. ${e.label ?? exName(getEx(e.ex), lang)}${done ? L(', terminé', ', done') : ''}`} onClick={() => setCur(i)}>
              {done ? <Icon name="check" size={18} stroke={3} /> : i + 1}
            </button>
          );
        })}
        <button className="step add" aria-label={L('Ajouter un exercice', 'Add an exercise')} onClick={() => setPicker('add')}><Icon name="plus" size={18} /></button>
      </nav>

      {/* ---------- Échauffement ---------- */}
      {cur === -1 && (
        <section className="col">
          <h1 className="h1">{L('Échauffement', 'Warm-up')}</h1>
          <div className="list">
            {active.warmup.map((w, i) => {
              const ex = getEx(w.ex);
              const key = `${i}`;
              const on = active.warmupDone.includes(key);
              return (
                <div key={i} className={`card link ${on ? 'is-ok' : ''}`} style={{ padding: 8 }}>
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
        const open = entry.sets.findIndex((x) => !x.done);
        // la ligne de saisie : la série qu'on corrige, sinon la prochaine à faire
        const j = edit != null && entry.sets[edit]?.done ? edit : open;
        const st = entry.sets[j];
        const phReps = String(entry.hint?.reps?.[j] ?? entry.target?.max ?? '');
        const kg = plannedKg(entry, j);
        const labels = [...(cardio ? ['min', 'km'] : time ? ['+ kg', L('secondes', 'seconds')] : [pdc ? '+ kg' : 'kg', L('reps', 'reps')]), L('effort', 'effort')];
        const n = entry.sets.filter((x) => x.done).length;
        const t = entry.target;
        const goal = t ? (t.min === t.max ? `${t.max}` : `${t.min}-${t.max}`) : phReps || '–';
        const rest = t?.rest ?? settings.rest;
        const past = sessions.filter((x) => x.entries.some((e) => e.ex === entry.ex && doneSets(e).length)).slice(-3).reverse();
        return (
          <section className="col" style={{ gap: 14 }}>
            <div className={`stage ${isDrawn(ex) ? '' : 'photo'}`}>
              <Demo key={ex.id} ex={ex} label={exName(ex, lang)} />
              {frameCount(ex) > 0 && <span className="stage-map"><MuscleMap p={ex.p} s={ex.s} size={46} bg="transparent" cardio={cardio} /></span>}
              <div className="stage-side">
                <button className="icon-btn" aria-label={L('Machine prise : changer d\'exercice', 'Machine taken: swap exercise')} onClick={() => setAlts(true)}><Icon name="swap" size={20} /></button>
                <button className="icon-btn" aria-label={L('Comment faire', 'How to do it')} onClick={() => setHowto(true)}><Icon name="info" size={20} /></button>
                <button className="icon-btn" aria-label={L('Options de l\'exercice', 'Exercise options')} onClick={() => setMenu(true)}><Icon name="more" size={20} /></button>
              </div>
            </div>

            <div>
              <h1 className="title-xl">{entry.label ?? exName(ex, lang)}</h1>
              <p className="muted" style={{ marginTop: 4 }}>
                {kg ? <>{L('Conseillé', 'Suggested')} : <b style={{ color: 'var(--text)' }}>{fmtNum(kg, lang, 2)} kg</b></> : cardio || time || pdc ? L('Fais au mieux', 'Do your best') : L('Première fois : commence léger', 'First time: start light')}
              </p>
              {(entry.ss || prevSs) && <p className="small soft" style={{ marginTop: 4 }}>{entry.ss ? L('Superset avec le suivant', 'Superset with the next one') : L('Superset avec le précédent', 'Superset with the previous one')}</p>}
              {entry.swappedFrom && <button className="linkish" onClick={() => { setEdit(null); swapTo(entry.swappedFrom!.ex); }}>{L('Revenir à', 'Back to')} {entry.swappedFrom.label ?? exName(getEx(entry.swappedFrom.ex), lang)}</button>}
            </div>

            <div className="rings">
              <Ring size={76} label={time ? L('secondes', 'seconds') : cardio ? 'min' : L('reps', 'reps')}>{goal}</Ring>
              <button className="ring-btn" aria-label={active.restEnd ? L('Passer le repos', 'Skip rest') : L('Lancer le repos', 'Start rest')}
                onClick={() => (active.restEnd ? update((x) => ({ ...x, restEnd: undefined, restTotal: undefined })) : startRest(rest))}>
                <Ring size={112} big on={!!active.restEnd} part={active.restEnd && active.restTotal ? restLeft / active.restTotal : 0} label={active.restEnd ? L('Passer', 'Skip') : L('Repos', 'Rest')}>{active.restEnd ? fmtSec(restLeft) : fmtSec(rest)}</Ring>
              </button>
              <Ring size={76} part={n / Math.max(1, entry.sets.length)} label={L('séries', 'sets')}>{n}/{entry.sets.length}</Ring>
            </div>

            {st ? (
              <div className="logbox">
                {st.done && <p className="h3">{L(`Corriger la série ${j + 1}`, `Edit set ${j + 1}`)}</p>}
                <div className="logrow" key={`${entry.ex}-${j}`}>
                  {cardio ? (
                    <>
                      <NumInput className="cell" inputMode="decimal" aria-label="Minutes" placeholder={phReps} value={st.sec != null ? Math.round(st.sec / 60) : undefined} onValue={(v) => patchSet(cur, j, { sec: v != null ? v * 60 : undefined })} />
                      <NumInput className="cell" inputMode="decimal" aria-label="Km" placeholder="—" value={st.km} onValue={(v) => patchSet(cur, j, { km: v })} />
                    </>
                  ) : (
                    <>
                      <NumInput className="cell" inputMode="decimal" aria-label="Kg" placeholder={kg ? fmtNum(kg, lang, 2) : '—'} value={st.kg} onValue={(v) => patchSet(cur, j, { kg: v })} />
                      {time
                        ? <NumInput className="cell" inputMode="numeric" aria-label={L('Secondes', 'Seconds')} placeholder={phReps} value={st.sec} onValue={(v) => patchSet(cur, j, { sec: v })} />
                        : <NumInput className="cell" inputMode="numeric" aria-label={L('Répétitions', 'Reps')} placeholder={phReps} value={st.reps} onValue={(v) => patchSet(cur, j, { reps: v })} />}
                    </>
                  )}
                  <select className="cell" aria-label={L('Effort ressenti sur 10', 'Effort out of 10')} value={st.rpe ?? ''} onChange={(e) => patchSet(cur, j, { rpe: num(e.target.value) })} style={{ padding: 0, appearance: 'none', textAlignLast: 'center' }}>
                    <option value="">—</option>
                    {[6, 7, 7.5, 8, 8.5, 9, 9.5, 10].map((r) => <option key={r} value={r}>{fmtNum(r, lang)}</option>)}
                  </select>
                  <button className="btn primary" aria-label={st.done ? L('Garder la correction', 'Keep the change') : L('Valider la série', 'Log this set')} onClick={() => (st.done ? setEdit(null) : toggleDone(cur, j))}>
                    <Icon name={st.done ? 'check' : 'plus'} size={24} stroke={2.6} />
                  </button>
                  {labels.map((x) => <span key={x} className="xs muted">{x}</span>)}
                </div>
                {st.done && <button className="linkish muted" style={{ alignSelf: 'flex-start' }} onClick={() => { setEdit(null); toggleDone(cur, j); }}>{L('Annuler cette série', 'Undo this set')}</button>}
              </div>
            ) : (
              <button className="btn primary lg block" onClick={() => setCur(cur + 1)}>{cur + 1 < finishIdx ? L('Exercice suivant', 'Next exercise') : L('Finir la séance', 'Finish workout')}<Icon name="next" size={18} /></button>
            )}

            {(entry.sets.some((x) => x.done) || past.length > 0) && (
              <div className="loghist">
                {entry.sets.some((x) => x.done) && <p className="small muted">{L('Aujourd\'hui', 'Today')}</p>}
                {entry.sets.map((x, k) => x.done && (
                  <button key={k} className={`logline ok ${edit === k ? 'on' : ''}`} aria-label={L(`Corriger la série ${k + 1}`, `Edit set ${k + 1}`)} onClick={() => setEdit(edit === k ? null : k)}>
                    <span className="no">{k + 1}</span>
                    <b className="num grow">{fmtSet(x, ex, lang, time).replace(' × ', ' kg × ')}</b>
                    {x.rpe != null && <span className="small muted">{L('effort', 'effort')} {fmtNum(x.rpe, lang)}</span>}
                    <Icon name="edit" size={16} className="muted" />
                  </button>
                ))}
                {past.length > 0 && (
                  <div className="row between" style={{ marginTop: 8 }}>
                    <p className="small muted">{L('Historique', 'History')}</p>
                    <Link className="small" to={`/exercice/${ex.id}`}>{L('Tout voir', 'See all')}</Link>
                  </div>
                )}
                {past.map((x) => (
                  <div key={x.id} className="logline past">
                    <span className="small muted" style={{ flex: 'none' }}>{fmtDay(x.start, lang)}</span>
                    <span className="num grow" style={{ textAlign: 'right' }}>{x.entries.filter((e) => e.ex === entry.ex).flatMap(doneSets).map((y) => fmtSet(y, ex, lang, time)).join(', ')}</span>
                  </div>
                ))}
              </div>
            )}

            {noteOpen || entry.note ? (
              <input className="input" autoFocus={noteOpen} value={entry.note ?? ''} placeholder={L('Sensation, douleur, réglage de la machine', 'Feeling, pain, machine setting')}
                onChange={(e) => patchEntry(cur, (x) => ({ ...x, note: e.target.value }))} aria-label={L('Note de l\'exercice', 'Exercise note')} />
            ) : null}

            {allDone
              ? <button className="btn block" onClick={() => patchEntry(cur, (e) => ({ ...e, sets: [...e.sets, { done: false }] }))}>{L('Ajouter une série', 'Add a set')}</button>
              : <button className="btn block" onClick={() => setCur(cur + 1)}>{cur + 1 < finishIdx ? L('Exercice suivant', 'Next exercise') : L('Finir la séance', 'Finish workout')}<Icon name="next" size={18} /></button>}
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

      {howto && entry && (() => {
        const ex = getEx(entry.ex);
        const { steps, english } = exSteps(ex, lang);
        return (
          <Sheet onClose={() => setHowto(false)}>
            <h2 className="h2">{exName(ex, lang)}</h2>
            <Demo ex={ex} label={exName(ex, lang)} />
            {entry.tip && <p className="soft">{entry.tip}</p>}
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
          <div className="row between card">
            <span>{L('Repos', 'Rest')}</span>
            <div className="row" style={{ gap: 10 }}>
              <button className="icon-btn" aria-label={L('15 secondes de moins', '15 seconds less')} onClick={() => changeRest(-15)}>−</button>
              <b className="num" style={{ minWidth: 44, textAlign: 'center' }}>{fmtSec(entry.target?.rest ?? settings.rest)}</b>
              <button className="icon-btn" aria-label={L('15 secondes de plus', '15 seconds more')} onClick={() => changeRest(15)}>+</button>
            </div>
          </div>
          <button className="btn lg block" onClick={() => { setMenu(false); setNoteOpen(true); }}><Icon name="edit" size={18} />{L('Écrire une note', 'Write a note')}</button>
          {entry.sets.length > 1 && entry.sets.some((x) => !x.done) && <button className="btn lg block" onClick={() => { setMenu(false); patchEntry(cur, (e) => { const k = e.sets.map((x) => x.done).lastIndexOf(false); return { ...e, sets: e.sets.filter((_, n) => n !== k) }; }); }}><Icon name="close" size={18} />{L('Faire une série de moins', 'Do one set less')}</button>}
          <Link className="btn lg block" to={`/exercice/${entry.ex}`}><Icon name="list" size={18} />{L('Fiche et historique', 'Details and history')}</Link>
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
