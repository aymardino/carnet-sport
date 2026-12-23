import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import type { Goal, Program, SessionType, Template } from '../types';
import { useStore } from '../lib/store';
import { useL } from '../lib/i18n';
import { getEx, getTemplate, norm, usePrograms, useTemplates } from '../lib/exercises';
import { GOALS, LEVELS, PLACES, TYPES } from '../lib/labels';
import { Icon } from '../components/ui';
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

export default function Library() {
  const { L, tx } = useL();
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') ?? 'programmes';
  const setTab = (t: string) => setParams({ tab: t }, { replace: true });
  const programs = usePrograms();
  const templates = useTemplates();
  const mine = useStore((s) => s.templates);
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
        <h1 className="h1">{L('Séances', 'Workouts')}</h1>
        <div className="row" style={{ gap: 8 }}>
          <Link to="/exercices" className="btn"><Icon name="dumbbell" size={16} />{L('Exercices', 'Exercises')}</Link>
          <Link to="/creer" className="btn primary">+ {L('Créer', 'Create')}</Link>
        </div>
      </div>
      <div className="seg" role="tablist">
        {[['programmes', L('Programmes', 'Programs')], ['seances', L('Séances', 'Sessions')], ['mes', L('Mes séances', 'Mine')]].map(([id, l]) => (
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

      {tab === 'mes' && (
        <>
          <Link to="/creer" className="card link" style={{ border: '1.5px dashed var(--line2)', background: 'transparent' }}>
            <span className="icon-btn" style={{ background: 'var(--accent)', color: 'var(--on-accent)' }}><Icon name="plus" stroke={2.6} /></span>
            <div className="grow"><p className="h3">{L('Créer une séance', 'Create a session')}</p><p className="xs muted">{L('Tes exercices, séries, charges et repos.', 'Your exercises, sets, weights and rest.')}</p></div>
          </Link>
          {mine.length === 0 && <div className="empty small">{L('Aucune séance perso pour l\'instant. Tu peux aussi copier une séance de la bibliothèque et la modifier.', 'No custom sessions yet. You can also copy a library session and edit it.')}</div>}
          <div className="list">
            {mine.map((t) => (
              <TemplateCard key={t.id} t={t} right={<Link to={`/creer/${t.id}`} className="icon-btn" aria-label={L('Modifier', 'Edit')}><Icon name="edit" size={18} /></Link>} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
