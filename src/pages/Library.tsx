import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import type { Goal, Program, SessionType, Template } from '../types';
import { useStore } from '../lib/store';
import { useL } from '../lib/i18n';
import { getTemplate, norm, programCover, usePrograms, useTemplates } from '../lib/exercises';
import { GOALS, LEVELS, PLACES, TYPES, WEEKDAYS } from '../lib/labels';
import { Icon } from '../components/ui';
import { dayPlan } from '../lib/training';
import { SessionMap, Thumb } from '../components/Media';

function ProgramCard({ p, active }: { p: Program; active: boolean }) {
  const { L, tx } = useL();
  const cover = programCover(p);
  return (
    <Link to={`/programme/${p.id}`} className="card link" style={{ padding: 10 }}>
      {cover ? <Thumb ex={cover} size={64} /> : <span className="thumb" style={{ width: 64, height: 64 }} />}
      <div className="grow">
        <p className="h3 clamp2">{tx(p.name)}</p>
        <p className="small muted" style={{ marginTop: 2 }}>{active && <b className="soft">{L('En cours. ', 'Current. ')}</b>}{p.ai ? L('Coach IA. ', 'AI coach. ') : ''}{tx(GOALS[p.goal])}, {tx(LEVELS[p.level]).toLowerCase()}, {p.perWeek} {L('séances par semaine', 'sessions a week')}{p.place !== 'salle' ? `, ${tx(PLACES[p.place]).toLowerCase()}` : ''}</p>
      </div>
      <Icon name="next" size={18} className="muted" />
    </Link>
  );
}

export function TemplateCard({ t, right }: { t: Template; right?: React.ReactNode }) {
  const { L, tx } = useL();
  return (
    <div className="card link" style={{ padding: 8 }}>
      <Link to={`/seance/${t.id}`} className="row grow" style={{ gap: 12 }}>
        <SessionMap ids={t.items.map((i) => i.ex)} size={56} />
        <div className="grow">
          <p className="h3 clamp2">{tx(t.name)}</p>
          <p className="xs muted" style={{ marginTop: 3 }}>{tx(TYPES[t.type])} · {t.items.length} {L('exercices', 'exercises')} · ~{t.duration} min</p>
        </div>
      </Link>
      {right}
    </div>
  );
}

function Mine() {
  const { L, tx } = useL();
  const programs = usePrograms();
  const templates = useTemplates();
  const saved = useStore((s) => s.saved);
  const customProgs = useStore((s) => s.programs);
  const customTpls = useStore((s) => s.templates);
  const activeId = useStore((s) => s.activeProgram?.id);
  const toggleSaved = useStore((s) => s.toggleSaved);
  const active = programs.find((p) => p.id === activeId);
  const sessions = useStore((s) => s.sessions);
  const catchUp = useStore((s) => s.settings.catchUp !== false);
  const week = active ? dayPlan(active, sessions, new Date(), catchUp) : null;
  const myProgs = [...customProgs, ...programs.filter((p) => p.builtin && saved.includes(p.id))].filter((p, i, a) => p.id !== activeId && a.findIndex((x) => x.id === p.id) === i);
  const myTpls = [...customTpls, ...templates.filter((t) => t.builtin && saved.includes(t.id))].filter((t, i, a) => a.findIndex((x) => x.id === t.id) === i);
  const empty = !active && !myProgs.length && !myTpls.length;
  return (
    <>

      {active && (
        <section className="col" style={{ gap: 8 }}>
          <h2 className="h2">{L('Mon programme', 'My program')}</h2>
          <div className="list">
            <ProgramCard p={active} active />
            {active.days.map((d, i) => {
              const t = getTemplate(d.templateId);
              const slot = week?.slots.find((x) => x.templateId === d.templateId && x.planned === d.weekday);
              const st = slot?.status;
              return t ? (
                <Link key={i} to={`/seance/${t.id}?p=${active.id}`} className="line">
                  <span className={`grow ${st === 'done' ? 'muted' : ''}`}>{tx(t.name)}</span>
                  <span className="small muted row" style={{ gap: 6, ...(st === 'late' ? { color: 'var(--orange)' } : {}) }}>
                    {st === 'done' && <Icon name="check" size={16} stroke={3} className="accent" />}
                    {st === 'done' ? L('Faite', 'Done') : st === 'late' ? L('À rattraper', 'To catch up') : st === 'today' ? L('Aujourd\'hui', 'Today') : d.weekday ? tx(WEEKDAYS[(slot?.weekday ?? d.weekday) - 1]) : ''}
                  </span>
                </Link>
              ) : null;
            })}
          </div>
        </section>
      )}

      {myProgs.length > 0 && (
        <section className="col" style={{ gap: 8 }}>
          <h2 className="h2">{L('Mes programmes', 'My programs')}</h2>
          <div className="list">{myProgs.map((p) => <ProgramCard key={p.id} p={p} active={false} />)}</div>
        </section>
      )}

      <section className="col" style={{ gap: 8 }}>
        <div className="row between"><h2 className="h2">{L('Mes séances', 'My sessions')}</h2><Link to="/creer" className="btn text tap">{L('Créer', 'Create')}</Link></div>
        {myTpls.length === 0 && !empty && <p className="xs muted">{L('Ajoute des séances isolées (bras, abdos, HIIT…) avec « Ajouter », ou crée la tienne.', 'Add single sessions (arms, abs, HIIT…) with “Add”, or build your own.')}</p>}
        <div className="list">
          {myTpls.map((t) => (
            <TemplateCard key={t.id} t={t} right={t.builtin
              ? <button className="icon-btn sm" style={{ background: 'none' }} aria-label={L('Retirer', 'Remove')} onClick={() => toggleSaved(t.id)}><Icon name="close" size={16} /></button>
              : <Link to={`/creer/${t.id}`} className="icon-btn" aria-label={L('Modifier', 'Edit')}><Icon name="edit" size={18} /></Link>} />
          ))}
        </div>
      </section>

      {empty && <div className="empty">{L('Tes programmes et tes séances seront rangés ici. Commence par « Ajouter ».', 'Your programs and sessions will be kept here. Start with “Add”.')}</div>}
      <div className="list"><Link to="/seances?vue=tout" className="line">
        <span className="grow"><span className="h3">{L('Toute la bibliothèque', 'The whole library')}</span><br /><span className="small muted">{L(`${programs.filter((p) => p.builtin).length} programmes, ${templates.filter((t) => t.builtin).length} séances`, `${programs.filter((p) => p.builtin).length} programs, ${templates.filter((t) => t.builtin).length} sessions`)}</span></span>
        <Icon name="next" size={18} />
      </Link></div>
    </>
  );
}

export default function Library() {
  const { L, tx } = useL();
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') ?? 'programmes';
  const all = params.get('vue') === 'tout';
  const setTab = (t: string) => setParams({ vue: 'tout', tab: t }, { replace: true });
  const programs = usePrograms();
  const templates = useTemplates();
  const activeId = useStore((s) => s.activeProgram?.id);
  const [goal, setGoal] = useState<Goal | 'tout'>('tout');
  const [type, setType] = useState<SessionType | 'tout'>('tout');
  const [q, setQ] = useState('');

  const progList = useMemo(() => programs.filter((p) => goal === 'tout' || p.goal === goal), [programs, goal]);
  const tplList = useMemo(() => {
    const w = norm(q);
    return templates.filter((t) => (type === 'tout' || t.type === type) && (!w || norm(tx(t.name) + ' ' + tx(t.desc)).includes(w)));
  }, [templates, type, q, tx]);

  return (
    <div className="page">
      <div className="row between">
        {all
          ? <div className="row" style={{ gap: 8 }}><Link to="/seances" className="icon-btn" aria-label={L('Retour', 'Back')}><Icon name="back" /></Link><h1 className="h1">{L('Bibliothèque', 'Library')}</h1></div>
          : <h1 className="h1">{L('Séances', 'Workouts')}</h1>}
        <div className="row" style={{ gap: 8 }}>
          <Link to="/exercices" className="btn">{L('Exercices', 'Exercises')}</Link>
          {!all && <Link to="/ajouter" className="btn primary">{L('Ajouter', 'Add')}</Link>}
        </div>
      </div>
      {!all ? <Mine /> : <>
      <div className="seg" role="tablist">
        {[['programmes', L('Programmes', 'Programs')], ['seances', L('Séances', 'Sessions')]].map(([id, l]) => (
          <button key={id} role="tab" aria-selected={tab === id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>{l}</button>
        ))}
      </div>

      {tab === 'programmes' && (
        <>
          <Link to="/coach" className="banner info">
            <div className="grow"><p className="h3">{L('Programme sur mesure', 'Tailor-made program')}</p><p className="xs soft">{L('Le coach IA le compose selon ton profil et ton matériel.', 'The AI coach builds a plan for your profile and equipment.')}</p></div>
            <Icon name="next" />
          </Link>
          <div className="chips">
            {(['tout', ...Object.keys(GOALS)] as (Goal | 'tout')[]).map((g) => (
              <button key={g} className={`chip ${goal === g ? 'on' : ''}`} aria-pressed={goal === g} onClick={() => setGoal(g)}>{g === 'tout' ? L('Tout', 'All') : tx(GOALS[g])}</button>
            ))}
          </div>
          <div className="list">
            {progList.map((p) => <ProgramCard key={p.id} p={p} active={p.id === activeId} />)}
          </div>
          <Link to="/nouveau-programme" className="btn ghost block">{L('Composer mon programme', 'Build my own program')}</Link>
        </>
      )}

      {tab === 'seances' && (
        <>
          <div className="search">
            <Icon name="search" size={18} />
            <input className="input" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={L('Rechercher une séance…', 'Search sessions…')} aria-label={L('Rechercher', 'Search')} />
          </div>
          <div className="chips">
            {(['tout', ...Object.keys(TYPES)] as (SessionType | 'tout')[]).map((t) => (
              <button key={t} className={`chip ${type === t ? 'on' : ''}`} aria-pressed={type === t} onClick={() => setType(t)}>{t === 'tout' ? L('Tout', 'All') : tx(TYPES[t])}</button>
            ))}
          </div>
          <p className="xs muted">{tplList.length} {L('séances', 'sessions')}</p>
          <div className="list">{tplList.map((t) => <TemplateCard key={t.id} t={t} />)}</div>
        </>
      )}

      </>}
    </div>
  );
}
