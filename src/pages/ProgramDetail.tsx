import { SaveToggle } from './AddWorkout';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import type { Program, Template } from '../types';
import { uid, useStore } from '../lib/store';
import { useL } from '../lib/i18n';
import { getEx, getProgram, getTemplate } from '../lib/exercises';
import { GOALS, LEVELS, PLACES, WEEKDAYS } from '../lib/labels';
import { addDays, fmtDay, fmtShort, isoDate, mondayOf } from '../lib/dates';
import { phaseAt, phaseWeeks, planFor } from '../lib/training';
import { useStartWorkout } from '../lib/useStart';
import { Icon, Ring, Sheet, TopBar, toast } from '../components/ui';
import { MuscleMap, Thumb } from '../components/Media';

/** Copie un programme prédéfini (et ses séances) dans « mes programmes » pour le personnaliser. */
export function copyProgram(p: Program, lang: 'fr' | 'en'): string {
  const s = useStore.getState();
  const map = new Map<string, string>();
  for (const d of p.days) {
    if (map.has(d.templateId)) continue;
    const t = getTemplate(d.templateId);
    if (!t) continue;
    const nt: Template = { ...structuredClone(t), id: uid('t_'), builtin: false, createdAt: Date.now(), name: typeof t.name === 'string' ? t.name : t.name[lang] };
    s.saveTemplate(nt);
    map.set(d.templateId, nt.id);
  }
  const np: Program = {
    ...structuredClone(p), id: uid('p_'), builtin: false, createdAt: Date.now(),
    name: (typeof p.name === 'string' ? p.name : p.name[lang]) + (lang === 'en' ? ' (my version)' : ' (ma version)'),
    days: p.days.map((d) => ({ ...d, templateId: map.get(d.templateId) ?? d.templateId }))
  };
  s.saveProgram(np);
  return np.id;
}

export default function ProgramDetail() {
  const { id } = useParams();
  const { L, tx, lang } = useL();
  const nav = useNavigate();
  const start = useStartWorkout();
  const sessions = useStore((s) => s.sessions);
  const activeProgram = useStore((s) => s.activeProgram);
  const setActive = useStore((s) => s.setActiveProgram);
  const deleteProgram = useStore((s) => s.deleteProgram);
  useStore((s) => s.programs);
  const p = getProgram(id);
  const [askStart, setAskStart] = useState(false);
  const [startDate, setStartDate] = useState(isoDate(mondayOf(addDays(new Date(), new Date().getDay() === 1 ? 0 : 7))));
  if (!p) return <div className="page"><TopBar title="?" /><div className="empty">{L('Programme introuvable.', 'Program not found.')}</div></div>;

  const isActive = activeProgram?.id === p.id;
  const phase = phaseAt(p, activeProgram, new Date(), lang);
  const weeks = p.cycle ? phaseWeeks(p, activeProgram, lang) : [];
  const nowMonday = mondayOf(new Date()).getTime();
  const plan = planFor(p, sessions, new Date());
  const mine = sessions.filter((s) => s.programId === p.id);
  const allMuscles = new Set(p.days.flatMap((d) => getTemplate(d.templateId)?.items.flatMap((i) => getEx(i.ex).p) ?? []));

  const activate = () => {
    setActive({ id: p.id, start: startDate });
    setAskStart(false);
    toast(L('Programme activé', 'Program activated'));
  };

  return (
    <div className="page">
      <TopBar title={L('Programme', 'Program')} right={
        !p.builtin ? <button className="icon-btn" aria-label={L('Supprimer', 'Delete')} onClick={() => {
          if (window.confirm(L('Supprimer ce programme ? Ses séances restent dans « Mes séances ».', 'Delete this program? Its sessions stay in “Mine”.'))) { deleteProgram(p.id); nav('/seances'); }
        }}><Icon name="trash" size={18} /></button> : undefined
      } />

      <section className="card row" style={{ padding: 16, alignItems: 'center' }}>
        <div className="grow col" style={{ gap: 6 }}>
          <div className="row" style={{ gap: 6 }}>
            {isActive && <span className="tag accent">{L('ACTIF', 'ACTIVE')}</span>}
            {p.ai && <span className="tag cyan">{L('IA', 'AI')}</span>}
            <span className="tag">{tx(GOALS[p.goal])}</span>
          </div>
          <h1 className="display" style={{ fontSize: 24, lineHeight: 1.12 }}>{tx(p.name)}</h1>
          <p className="small muted">{tx(PLACES[p.place])} · {tx(LEVELS[p.level])} · {p.perWeek} {L('séances / semaine', 'sessions / week')}{weeks.length ? ` · ${weeks.length} ${L('semaines', 'weeks')}` : ''}</p>
        </div>
        <MuscleMap p={[...allMuscles]} s={[]} size={96} />
      </section>

      <p className="soft">{tx(p.desc)}</p>

      <div className="grid3">
        <div className="card stat"><div className="v">{phase ? `${Math.min(phase.week, phase.total)}/${phase.total}` : '—'}</div><div className="l">{L('semaine', 'week')}</div></div>
        <div className="card stat"><div className="v">{mine.length}</div><div className="l">{L('séances faites', 'sessions done')}</div></div>
        <div className="card stat"><div className="v">{p.days.length}</div><div className="l">{L('séances différentes', 'different sessions')}</div></div>
      </div>

      {isActive ? (
        <div className="row">
          {plan.template && <button className="btn primary lg" style={{ flex: 1.4 }} onClick={() => start(plan.template, p.id)}><Icon name="play" size={16} />{plan.rest ? L('Séance suivante', 'Next session') : L('Séance du jour', 'Today\'s session')}</button>}
          <button className="btn lg" style={{ flex: 1 }} onClick={() => { if (window.confirm(L('Arrêter de suivre ce programme ?', 'Stop following this program?'))) setActive(null); }}>{L('Arrêter', 'Stop')}</button>
        </div>
      ) : (
        <div className="row">
          <button className="btn primary lg" style={{ flex: 1 }} onClick={() => setAskStart(true)}>{L('Suivre ce programme', 'Follow this program')}</button>
          {p.builtin && <SaveToggle id={p.id} />}
        </div>
      )}
      <button className="btn ghost block" onClick={() => { const nid = copyProgram(p, lang); toast(L('Copie créée : modifie-la librement', 'Copy created: edit it freely')); nav(`/nouveau-programme/${nid}`); }}>
        <Icon name="copy" size={18} />{p.builtin ? L('Dupliquer et personnaliser', 'Duplicate & customise') : L('Dupliquer', 'Duplicate')}
      </button>
      {!p.builtin && <Link to={`/nouveau-programme/${p.id}`} className="btn ghost block"><Icon name="edit" size={18} />{L('Modifier le programme', 'Edit program')}</Link>}

      {weeks.length > 0 && (
        <section className="col">
          <h2 className="h2">{L('Calendrier des phases', 'Phase calendar')}</h2>
          <div className="phase-grid">
            {weeks.map((w, i) => {
              const t = w.start.getTime();
              const now = isActive && t === nowMonday;
              return (
                <div key={i} className={`phase-cell ${w.kind} ${now ? 'now' : ''} ${isActive && t < nowMonday ? 'past' : ''}`} title={w.label}>
                  <div>{fmtShort(w.start, lang)}</div>
                  <div className="ellipsis" style={{ fontWeight: 600, marginTop: 2 }}>{w.kind === 'decharge' ? L('Décharge', 'Deload') : w.kind === 'pause' ? L('Pause', 'Break') : w.label}</div>
                </div>
              );
            })}
          </div>
          <p className="xs muted">{L('En semaine de décharge, l\'appli divise les séries par deux et baisse les charges de 10 %.', 'During deload weeks the app halves the sets and lowers weights by 10%.')}</p>
        </section>
      )}

      <section className="col">
        <h2 className="h2">{L('Séances du programme', 'Program sessions')}</h2>
        <div className="list">
          {p.days.map((d, i) => {
            const t = getTemplate(d.templateId);
            if (!t) return null;
            const last = [...mine].reverse().find((s) => s.templateId === t.id);
            const pct = last ? Math.round(100 * last.entries.reduce((n, e) => n + e.sets.filter((x) => x.done).length, 0) / Math.max(1, last.entries.reduce((n, e) => n + e.sets.length, 0))) : null;
            const next = isActive && plan.template?.id === t.id;
            return (
              <Link key={i} to={`/seance/${t.id}?p=${p.id}`} className={`card link ${next ? 'outline-accent' : ''}`} style={{ padding: 12 }}>
                <Ring pct={pct ?? 0} label={pct == null ? '—' : `${pct}%`} />
                <div className="grow">
                  <p className="xs muted" style={{ fontWeight: 600 }}>{d.weekday ? tx(WEEKDAYS[d.weekday - 1]) : `${L('Jour', 'Day')} ${i + 1}`}{next ? L(' · prochaine', ' · next') : ''}</p>
                  <p className="h3 clamp2" style={{ marginTop: 2 }}>{tx(t.name)}</p>
                  <p className="xs muted" style={{ marginTop: 2 }}>{last ? `${L('Faite le', 'Done on')} ${fmtDay(last.start, lang)}` : `${t.items.length} ${L('exercices', 'exercises')} · ~${t.duration} min`}</p>
                </div>
                {t.items[0] && <Thumb ex={getEx(t.items[0].ex)} size={52} />}
              </Link>
            );
          })}
        </div>
      </section>

      {p.tips && p.tips.length > 0 && (
        <section className="card col">
          <h2 className="h3">{L('Conseils', 'Tips')}</h2>
          <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 6 }} className="small soft">
            {p.tips.map((tip, i) => <li key={i}>{tx(tip)}</li>)}
          </ul>
        </section>
      )}

      {askStart && (
        <Sheet onClose={() => setAskStart(false)}>
          <h2 className="h2">{L('Quand commences-tu ?', 'When do you start?')}</h2>
          <p className="small muted">{L('Choisis le lundi de ta première semaine : l\'appli calcule les phases et les décharges.', 'Pick the Monday of your first week: the app works out phases and deloads.')}</p>
          <label className="field"><span>{L('DÉBUT', 'START')}</span>
            <input className="input" type="date" value={startDate} onChange={(e) => e.target.value && setStartDate(isoDate(mondayOf(new Date(e.target.value + 'T12:00'))))} /></label>
          <div className="row">
            <button className="btn" style={{ flex: 1 }} onClick={() => setStartDate(isoDate(mondayOf(new Date())))}>{L('Cette semaine', 'This week')}</button>
            <button className="btn primary" style={{ flex: 1 }} onClick={activate}>{L('C\'est parti', 'Let\'s go')}</button>
          </div>
        </Sheet>
      )}
    </div>
  );
}
