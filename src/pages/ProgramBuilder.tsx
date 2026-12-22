import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import type { CycleBlock, Goal, Place, Program, ProgramDay } from '../types';
import { uid, useStore } from '../lib/store';
import { useL } from '../lib/i18n';
import { getEx, getProgram, getTemplate, norm, useTemplates } from '../lib/exercises';
import { GOALS, LEVELS, PLACES, WEEKDAYS } from '../lib/labels';
import { Icon, Sheet, TopBar, toast } from '../components/ui';
import { Thumb } from '../components/Media';

export default function ProgramBuilder() {
  const { id } = useParams();
  const { L, tx } = useL();
  const nav = useNavigate();
  const save = useStore((s) => s.saveProgram);
  const templates = useTemplates();
  const existing = getProgram(id);
  const p = existing && !existing.builtin ? existing : undefined;
  const [name, setName] = useState(p ? tx(p.name) : '');
  const [desc, setDesc] = useState(p ? tx(p.desc) : '');
  const [goal, setGoal] = useState<Goal>(p?.goal ?? 'masse');
  const [place, setPlace] = useState<Place>(p?.place ?? 'salle');
  const [level, setLevel] = useState(p?.level ?? 2);
  const [days, setDays] = useState<ProgramDay[]>(p?.days ?? []);
  const [cycle, setCycle] = useState<CycleBlock[]>(p?.cycle ?? []);
  const [adding, setAdding] = useState(false);
  const [q, setQ] = useState('');
  const list = useMemo(() => templates.filter((t) => !q || norm(tx(t.name)).includes(norm(q))), [templates, q, tx]);

  const submit = () => {
    if (!name.trim()) { toast(L('Donne un nom au programme', 'Name your program')); return; }
    if (!days.length) { toast(L('Ajoute au moins une séance', 'Add at least one session')); return; }
    const prog: Program = {
      id: p?.id ?? uid('p_'), name: name.trim(), desc: desc.trim(), goal, place, level,
      perWeek: days.length, days, cycle: cycle.length ? cycle.map((c) => ({ ...c, label: typeof c.label === 'string' ? c.label : tx(c.label) })) : undefined,
      tips: p?.tips, ai: p?.ai, createdAt: p?.createdAt ?? Date.now()
    };
    save(prog);
    toast(L('Programme enregistré', 'Program saved'));
    nav(`/programme/${prog.id}`, { replace: true });
  };

  return (
    <div className="page no-nav" style={{ paddingBottom: 110 }}>
      <TopBar title={p ? L('Modifier le programme', 'Edit program') : L('Nouveau programme', 'New program')}
        right={<button className="btn sm primary" onClick={submit}>{L('Enregistrer', 'Save')}</button>} />
      <label className="field"><span>{L('NOM', 'NAME')}</span><input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder={L('Ex. : Mon PPL d\'hiver', 'E.g. My winter PPL')} /></label>
      <label className="field"><span>DESCRIPTION</span><input className="input" value={desc} onChange={(e) => setDesc(e.target.value)} /></label>
      <div className="field"><span>{L('OBJECTIF', 'GOAL')}</span>
        <div className="chips wrap">{(Object.keys(GOALS) as Goal[]).map((g) => <button key={g} className={`chip ${goal === g ? 'on' : ''}`} onClick={() => setGoal(g)}>{tx(GOALS[g])}</button>)}</div></div>
      <div className="grid2">
        <label className="field"><span>{L('LIEU', 'PLACE')}</span>
          <select className="input" value={place} onChange={(e) => setPlace(e.target.value as Place)}>{(Object.keys(PLACES) as Place[]).map((k) => <option key={k} value={k}>{tx(PLACES[k])}</option>)}</select></label>
        <label className="field"><span>{L('NIVEAU', 'LEVEL')}</span>
          <select className="input" value={level} onChange={(e) => setLevel(Number(e.target.value))}>{[1, 2, 3].map((k) => <option key={k} value={k}>{tx(LEVELS[k])}</option>)}</select></label>
      </div>

      <section className="col">
        <h2 className="h2">{L('Séances', 'Sessions')} ({days.length})</h2>
        <p className="xs muted">{L('Associe un jour de la semaine pour que l\'appli te propose la bonne séance chaque jour. Sans jour, les séances s\'enchaînent dans l\'ordre.', 'Set a weekday so the app suggests the right session each day. Without weekdays, sessions rotate in order.')}</p>
        {days.map((d, i) => {
          const t = getTemplate(d.templateId);
          return (
            <div key={i} className="card row" style={{ padding: 8 }}>
              {t?.items[0] ? <Thumb ex={getEx(t.items[0].ex)} size={48} /> : <span className="thumb" style={{ width: 48, height: 48 }} />}
              <div className="grow col tight">
                <p className="small clamp2" style={{ fontWeight: 600 }}>{t ? tx(t.name) : '?'}</p>
                <select className="input" style={{ height: 36 }} value={d.weekday ?? 0} aria-label={L('Jour', 'Day')}
                  onChange={(e) => setDays((ds) => ds.map((x, k) => (k === i ? { ...x, weekday: Number(e.target.value) || undefined } : x)))}>
                  <option value={0}>{L('Sans jour fixe', 'No fixed day')}</option>
                  {WEEKDAYS.map((w, k) => <option key={k} value={k + 1}>{tx(w)}</option>)}
                </select>
              </div>
              <button className="icon-btn sm" aria-label={L('Retirer', 'Remove')} onClick={() => setDays((ds) => ds.filter((_, k) => k !== i))}><Icon name="close" size={16} /></button>
            </div>
          );
        })}
        <button className="btn dashed lg block" onClick={() => setAdding(true)}><Icon name="plus" size={18} />{L('Ajouter une séance', 'Add a session')}</button>
      </section>

      <section className="col">
        <div className="row between"><h2 className="h2">{L('Phases (facultatif)', 'Phases (optional)')}</h2>
          <button className="btn sm" onClick={() => setCycle((c) => [...c, { label: `${L('Bloc', 'Block')} ${c.length + 1}`, kind: 'normal', weeks: 4 }])}>+ {L('Bloc', 'Block')}</button></div>
        <p className="xs muted">{L('Ex. : 4 semaines normales puis 1 semaine de décharge.', 'E.g. 4 normal weeks then a 1-week deload.')}</p>
        {cycle.map((c, i) => (
          <div key={i} className="card" style={{ display: 'grid', gridTemplateColumns: '1.4fr 1.2fr 70px 36px', gap: 8, alignItems: 'end', padding: 10 }}>
            <label className="field"><span>{L('NOM', 'NAME')}</span><input className="input" value={tx(c.label)} onChange={(e) => setCycle((cs) => cs.map((x, k) => (k === i ? { ...x, label: e.target.value } : x)))} /></label>
            <label className="field"><span>TYPE</span>
              <select className="input" value={c.kind} onChange={(e) => setCycle((cs) => cs.map((x, k) => (k === i ? { ...x, kind: e.target.value as CycleBlock['kind'] } : x)))}>
                <option value="normal">{L('Normal', 'Normal')}</option><option value="decharge">{L('Décharge', 'Deload')}</option><option value="pause">{L('Pause', 'Break')}</option>
              </select></label>
            <label className="field"><span>{L('SEM.', 'WKS')}</span><input className="input" inputMode="numeric" value={c.weeks} onChange={(e) => setCycle((cs) => cs.map((x, k) => (k === i ? { ...x, weeks: Math.max(1, Number(e.target.value) || 1) } : x)))} /></label>
            <button className="icon-btn sm" aria-label={L('Retirer', 'Remove')} onClick={() => setCycle((cs) => cs.filter((_, k) => k !== i))}><Icon name="close" size={16} /></button>
          </div>
        ))}
      </section>

      <div className="sticky-bottom"><div><button className="btn primary lg block" onClick={submit}>{L('Enregistrer le programme', 'Save program')}</button></div></div>

      {adding && (
        <Sheet onClose={() => setAdding(false)}>
          <div className="row between"><h2 className="h2">{L('Choisir une séance', 'Pick a session')}</h2><button className="btn sm" onClick={() => nav('/creer')}>+ {L('Nouvelle', 'New')}</button></div>
          <div className="search"><Icon name="search" size={18} /><input className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder={L('Rechercher…', 'Search…')} /></div>
          <div className="list">
            {list.map((t) => (
              <button key={t.id} className="card link" style={{ border: 0, textAlign: 'left', padding: 8 }} onClick={() => { setDays((ds) => [...ds, { templateId: t.id }]); setAdding(false); }}>
                {t.items[0] ? <Thumb ex={getEx(t.items[0].ex)} size={48} /> : <span className="thumb" style={{ width: 48, height: 48 }} />}
                <div className="grow"><p className="h3 clamp2">{tx(t.name)}</p><p className="xs muted">{t.items.length} {L('exercices', 'exercises')}{t.builtin ? '' : L(' · perso', ' · mine')}</p></div>
              </button>
            ))}
          </div>
        </Sheet>
      )}
    </div>
  );
}
