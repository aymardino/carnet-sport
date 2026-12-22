import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useStore } from '../lib/store';
import { useL, fmtNum } from '../lib/i18n';
import { exName, getEx, youtubeUrl } from '../lib/exercises';
import { CATEGORIES, EQUIPMENT, LEVELS, MUSCLES } from '../lib/labels';
import { fmtDay, fmtShort } from '../lib/dates';
import { bestOf, doneSets, e1rm, fmtSet } from '../lib/training';
import { Icon, LineChart, TopBar } from '../components/ui';
import { Demo, MuscleMap } from '../components/Media';
import { CustomExerciseForm, ExerciseRow } from '../components/Exercises';
import { alternatives } from '../lib/alternatives';
import { useAllExercises } from '../lib/exercises';

export default function ExerciseDetail() {
  const { id = '' } = useParams();
  const { L, tx, lang } = useL();
  const nav = useNavigate();
  const sessions = useStore((s) => s.sessions);
  const delCustom = useStore((s) => s.deleteCustomExercise);
  useStore((s) => s.customExercises);
  const [editing, setEditing] = useState(false);
  const all = useAllExercises();
  const ex = getEx(id);
  const alts = useMemo(() => alternatives(ex, all, 6), [ex, all]);
  const isMine = ex.custom && id.startsWith('u_');

  const history = sessions
    .map((s) => ({ s, e: s.entries.find((x) => x.ex === id) }))
    .filter((h) => h.e && doneSets(h.e).length)
    .reverse();
  const best = bestOf(sessions, id);
  const series = history.slice().reverse().map((h) => {
    const sets = doneSets(h.e!);
    const top = Math.max(0, ...sets.map((st) => (st.kg && st.reps ? e1rm(st.kg, st.reps) : 0)));
    const reps = Math.max(0, ...sets.map((st) => st.reps ?? st.sec ?? 0));
    return { x: h.s.start, y: top || reps, label: fmtShort(h.s.start, lang) };
  }).filter((p) => p.y > 0);
  const maxKg = Math.max(0, ...history.flatMap((h) => doneSets(h.e!).map((st) => st.kg ?? 0)));
  const steps = lang === 'fr' && ex.insFr?.length ? ex.insFr : ex.ins;
  const stepsAreEn = !(lang === 'fr' && ex.insFr?.length) && lang === 'fr';

  return (
    <div className="page">
      <TopBar title={L('Fiche exercice', 'Exercise')} right={isMine ? <button className="icon-btn" aria-label={L('Modifier', 'Edit')} onClick={() => setEditing(true)}><Icon name="edit" size={18} /></button> : undefined} />
      <Demo ex={ex} label={exName(ex, lang)} />
      <div>
        <h1 className="display" style={{ fontSize: 26, lineHeight: 1.15 }}>{exName(ex, lang)}</h1>
        {!ex.custom && <p className="small muted" style={{ marginTop: 4 }}>{lang === 'en' ? ex.fr : ex.en}</p>}
        <div className="row wrap" style={{ gap: 6, marginTop: 10 }}>
          {ex.p.map((m) => <span key={m} className="tag accent">{tx(MUSCLES[m])}</span>)}
          {ex.s.map((m) => <span key={m} className="tag">{tx(MUSCLES[m])}</span>)}
          <span className="tag">{tx(EQUIPMENT[ex.eq] ?? ex.eq)}</span>
          <span className="tag">{tx(LEVELS[ex.lvl] ?? LEVELS[1])}</span>
          <span className="tag">{tx(CATEGORIES[ex.cat] ?? ex.cat)}</span>
        </div>
      </div>

      <section className="card row" aria-label={L('Muscles travaillés', 'Muscles worked')}>
        <MuscleMap p={ex.p} s={ex.s} size={92} view="avant" cardio={ex.mode === 'cardio'} />
        <MuscleMap p={ex.p} s={ex.s} size={92} view="dos" cardio={ex.mode === 'cardio'} />
        <div className="col" style={{ gap: 8 }}>
          <span className="small" style={{ fontWeight: 600 }}>{L('Muscles travaillés', 'Muscles worked')}</span>
          <span className="row xs soft" style={{ gap: 6 }}><span style={{ width: 10, height: 10, borderRadius: 3, background: 'var(--accent)' }} />{L('Principal', 'Primary')}</span>
          <span className="row xs soft" style={{ gap: 6 }}><span style={{ width: 10, height: 10, borderRadius: 3, background: 'var(--accent)', opacity: 0.45 }} />{L('Secondaire', 'Secondary')}</span>
        </div>
      </section>

      <div className="row">
        <a className="btn" style={{ flex: 1 }} href={youtubeUrl(ex, lang)} target="_blank" rel="noreferrer"><Icon name="video" size={18} />{ex.video ? L('Voir la vidéo', 'Watch video') : L('Vidéos YouTube', 'YouTube videos')}</a>
        {!ex.video && <a className="btn" style={{ flex: 1 }} href={youtubeUrl(ex, lang === 'en' ? 'fr' : 'en')} target="_blank" rel="noreferrer"><Icon name="globe" size={18} />{lang === 'en' ? 'En français' : 'In English'}</a>}
      </div>

      {(best.set || history.length > 0) && (
        <section className="col">
          <h2 className="h2">{L('Mes performances', 'My performance')}</h2>
          <div className="grid3">
            <div className="card stat"><div className="v">{best.e1rm ? fmtNum(best.e1rm, lang, 0) : '—'}</div><div className="l">{L('1RM estimé (kg)', 'Est. 1RM (kg)')}</div></div>
            <div className="card stat"><div className="v">{best.set ? `${fmtNum(best.set.kg!, lang)}×${best.set.reps}` : '—'}</div><div className="l">{L('meilleure série', 'best set')}</div></div>
            <div className="card stat"><div className="v">{maxKg ? fmtNum(maxKg, lang) : history.length}</div><div className="l">{maxKg ? L('kg max', 'max kg') : L('séances', 'sessions')}</div></div>
          </div>
          {series.length >= 2 && (
            <div className="card">
              <p className="xs muted" style={{ marginBottom: 6 }}>{maxKg ? L('1RM estimé par séance', 'Estimated 1RM per session') : L('Meilleure série par séance', 'Best set per session')}</p>
              <LineChart points={series} fmt={(v) => fmtNum(v, lang, 0)} />
            </div>
          )}
          <div className="list">
            {history.slice(0, 12).map(({ s, e }) => (
              <div key={s.id} className="card tight row between small">
                <span className="muted" style={{ flex: 'none' }}>{fmtDay(s.start, lang)}</span>
                <span className="ellipsis" style={{ textAlign: 'right' }}>{doneSets(e!).map((st) => fmtSet(st, ex, lang, e!.target?.time)).join(' · ')}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {steps.length > 0 && (
        <section className="card col">
          <div className="row between">
            <h2 className="h3">{L('Exécution', 'How to')}</h2>
            {stepsAreEn && <a className="xs accent" style={{ fontWeight: 600 }} target="_blank" rel="noreferrer"
              href={`https://translate.google.com/?sl=en&tl=fr&op=translate&text=${encodeURIComponent(steps.join('\n'))}`}>{L('Traduire', 'Translate')}</a>}
          </div>
          {stepsAreEn && <p className="xs muted">{L('Consignes de la base libre, en anglais.', 'Instructions from the open database.')}</p>}
          <ol className="steps small">{steps.map((s, i) => <li key={i}>{s}</li>)}</ol>
        </section>
      )}

      {alts.length > 0 && (
        <section className="col">
          <h2 className="h2">{L('Alternatives', 'Alternatives')}</h2>
          <p className="xs muted" style={{ marginTop: -6 }}>{L('Si la machine est prise : même muscle, même mouvement.', 'If the machine is taken: same muscle, same movement.')}</p>
          <div className="list">{alts.map((a) => <ExerciseRow key={a.id} ex={a} onClick={() => nav(`/exercice/${a.id}`)} right={<span className="tag">{tx(EQUIPMENT[a.eq] ?? a.eq)}</span>} />)}</div>
        </section>
      )}

      {isMine && (
        <button className="btn danger block" onClick={() => { if (window.confirm(L('Supprimer cet exercice perso ?', 'Delete this custom exercise?'))) { delCustom(ex.id); nav(-1); } }}>
          <Icon name="trash" size={18} />{L('Supprimer', 'Delete')}
        </button>
      )}
      {editing && <CustomExerciseForm initial={ex} onClose={() => setEditing(false)} onSaved={() => setEditing(false)} />}
      <p className="xs muted" style={{ textAlign: 'center' }}>{L('Photos : free-exercise-db (domaine public).', 'Photos: free-exercise-db (public domain).')}</p>
    </div>
  );
}
