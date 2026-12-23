import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import type { Goal, Program, SessionType, Template } from '../types';
import { useStore } from '../lib/store';
import { useL } from '../lib/i18n';
import { getEx, getTemplate, norm, usePrograms, useTemplates } from '../lib/exercises';
import { GOALS, LEVELS, PLACES, TYPES } from '../lib/labels';
import { Icon } from '../components/ui';
import { dayPlan } from '../lib/training';
import { Thumb } from '../components/Media';

function ProgramCard({ p, active }: { p: Program; active: boolean }) {
  const { L, tx } = useL();
  const first = getTemplate(p.days[0]?.templateId)?.items[0];
  return (
    <Link to={`/programme/${p.id}`} className={`card link ${active ? 'outline-accent' : ''}`} style={{ padding: 10 }}>
      {first ? <Thumb ex={getEx(first.ex)} size={64} /> : <span className="thumb" style={{ width: 64, height: 64 }} />}
      <div className="grow">
        <div className="row" style={{ gap: 6, marginBottom: 3 }}>
          {active && <span className="tag accent">{L('ACTIF', 'ACTIVE')}</span>}
          {p.ai && <span className="tag cyan">{L('IA', 'AI')}</span>}
          {!p.builtin && !p.ai && <span className="tag">{L('PERSO', 'MINE')}</span>}
          <span className="tag">{tx(GOALS[p.goal])}</span>
        </div>
        <p className="h3 clamp2">{tx(p.name)}</p>
        <p className="xs muted" style={{ marginTop: 2 }}>{p.perWeek} {L('séances / sem.', 'sessions / wk')} · {tx(LEVELS[p.level])} · {tx(PLACES[p.place])}</p>
      </div>
      <Icon name="next" size={18} className="muted" />
    </Link>
  );
}

export function TemplateCard({ t, right }: { t: Template; right?: React.ReactNode }) {
  const { L, tx } = useL();
  const first = t.items[0];
  return (
    <div className="card link" style={{ padding: 8 }}>
      <Link to={`/seance/${t.id}`} className="row grow" style={{ gap: 12 }}>
        {first ? <Thumb ex={getEx(first.ex)} size={60} /> : <span className="thumb" style={{ width: 60, height: 60 }} />}
        <div className="grow">
          <p className="h3 clamp2">{tx(t.name)}</p>
          <p className="xs muted" style={{ marginTop: 3 }}>{tx(TYPES[t.type])} · {t.items.length} {L('exos', 'exercises')} · ~{t.duration} min</p>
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
      <Link to="/ajouter" className="card link" style={{ border: '1.5px dashed var(--accent)', background: 'color-mix(in srgb, var(--accent) 8%, transparent)', padding: 14 }}>
        <span className="icon-btn" style={{ background: 'var(--accent)', color: 'var(--on-accent)' }}><Icon name="plus" stroke={2.6} /></span>
        <div className="grow"><p className="h3">{L('Ajouter un entraînement', 'Add a workout')}</p><p className="xs muted">{L('Selon ton objectif et ton niveau, sur mesure avec le coach IA, ou créé par toi.', 'By goal and level, tailor-made by the AI coach, or built by you.')}</p></div>
        <Icon name="next" />
      </Link>

      {active && (
        <section className="col" style={{ gap: 8 }}>
          <h2 className="h2">{L('Mon programme', 'My program')}</h2>
          <ProgramCard p={active} active />
          <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
            {active.days.map((d, i) => {
              const t = getTemplate(d.templateId);
              const st = week?.slots.find((x) => x.templateId === d.templateId && x.weekday === d.weekday)?.status;
              return t ? (
                <Link key={i} to={`/seance/${t.id}?p=${active.id}`} className={`tag ${st === 'done' ? 'accent' : st === 'late' ? 'orange' : st === 'today' ? 'cyan' : ''}`} style={{ padding: '6px 10px' }}>
                  {tx(t.name).split(' — ')[0]}{st === 'done' ? ' ✓' : ''}
                </Link>
              ) : null;
            })}
          </div>
          {week?.slots.some((x) => x.status === 'late') && <p className="xs muted">{L('En orange : séances de la semaine pas encore faites, proposées en rattrapage sur l\'accueil.', 'Orange: this week\'s workouts not done yet, offered as catch-up on Home.')}</p>}
        </section>
      )}

      {myProgs.length > 0 && (
        <section className="col" style={{ gap: 8 }}>
          <h2 className="h2">{L('Mes programmes', 'My programs')}</h2>
          <div className="list">{myProgs.map((p) => <ProgramCard key={p.id} p={p} active={false} />)}</div>
        </section>
      )}

      <section className="col" style={{ gap: 8 }}>
        <div className="row between"><h2 className="h2">{L('Mes séances', 'My sessions')}</h2><Link to="/creer" className="small accent" style={{ fontWeight: 600 }}>+ {L('Créer', 'Create')}</Link></div>
        {myTpls.length === 0 && !empty && <p className="xs muted">{L('Ajoute des séances isolées (bras, abdos, HIIT…) depuis « Ajouter un entraînement », ou crée la tienne.', 'Add single sessions (arms, abs, HIIT…) from “Add a workout”, or build your own.')}</p>}
        <div className="list">
          {myTpls.map((t) => (
            <TemplateCard key={t.id} t={t} right={t.builtin
              ? <button className="icon-btn sm" style={{ background: 'none' }} aria-label={L('Retirer', 'Remove')} onClick={() => toggleSaved(t.id)}><Icon name="close" size={16} /></button>
              : <Link to={`/creer/${t.id}`} className="icon-btn" aria-label={L('Modifier', 'Edit')}><Icon name="edit" size={18} /></Link>} />
          ))}
        </div>
      </section>

      {empty && <div className="empty small">{L('Rien ici pour l\'instant : commence par « Ajouter un entraînement ».', 'Nothing here yet: start with “Add a workout”.')}</div>}
      <Link to="/seances?vue=tout" className="card link" style={{ padding: 12 }}>
        <span className="icon-btn sm" style={{ background: 'var(--card2)', color: 'var(--accent)' }}><Icon name="list" size={18} /></span>
        <div className="grow"><p className="small" style={{ fontWeight: 600 }}>{L('Toute la bibliothèque', 'The whole library')}</p><p className="xs muted">{L(`${programs.filter((p) => p.builtin).length} programmes, ${templates.filter((t) => t.builtin).length} séances`, `${programs.filter((p) => p.builtin).length} programs, ${templates.filter((t) => t.builtin).length} sessions`)}</p></div>
        <Icon name="next" size={18} />
      </Link>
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
          <Link to="/exercices" className="btn"><Icon name="dumbbell" size={16} />{L('Exercices', 'Exercises')}</Link>
          {!all && <Link to="/ajouter" className="btn primary">+ {L('Ajouter', 'Add')}</Link>}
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
            <Icon name="sparkle" size={22} />
            <div className="grow"><p className="h3">{L('Programme sur mesure', 'Tailor-made program')}</p><p className="xs soft">{L('Le coach IA crée un programme selon ton profil et ton matériel.', 'The AI coach builds a plan for your profile and equipment.')}</p></div>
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
          <Link to="/nouveau-programme" className="btn dashed lg block">+ {L('Composer mon programme', 'Build my own program')}</Link>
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
