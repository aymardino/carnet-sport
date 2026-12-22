import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import type { Place, SessionType, Template, TemplateItem, WarmupItem } from '../types';
import { uid, useStore } from '../lib/store';
import { useL } from '../lib/i18n';
import { exName, getEx, getTemplate } from '../lib/exercises';
import { PLACES, TYPES } from '../lib/labels';
import { fmtSec } from '../lib/dates';
import { Icon, TopBar, toast } from '../components/ui';
import { Thumb } from '../components/Media';
import { ExercisePicker } from '../components/Exercises';

const RESTS = [0, 30, 45, 60, 75, 90, 120, 150, 180, 240];

function defaultItem(exId: string): TemplateItem {
  const ex = getEx(exId);
  if (ex.mode === 'cardio') return { ex: exId, sets: 1, min: 20, max: 30, rest: 0 };
  if (ex.mode === 'duree') return { ex: exId, sets: 3, min: 30, max: 45, rest: 45, time: true };
  return { ex: exId, sets: 3, min: 8, max: 12, rest: ex.eq === 'barre' ? 120 : 90 };
}

export default function Builder() {
  const { id } = useParams();
  const { L, tx, lang } = useL();
  const nav = useNavigate();
  const save = useStore((s) => s.saveTemplate);
  const existing = getTemplate(id);
  const editable = existing && !existing.builtin ? existing : undefined;
  const [name, setName] = useState(editable ? tx(editable.name) : '');
  const [type, setType] = useState<SessionType>(editable?.type ?? 'muscu');
  const [place, setPlace] = useState<Place>(editable?.place ?? 'salle');
  const [duration, setDuration] = useState(editable?.duration ?? 60);
  const [desc, setDesc] = useState(editable ? tx(editable.desc) : '');
  const [items, setItems] = useState<TemplateItem[]>(editable?.items ?? []);
  const [warmup, setWarmup] = useState<WarmupItem[]>(editable?.warmup ?? []);
  const [cardioAfter, setCardioAfter] = useState(!!editable?.cardioAfter);
  const [picker, setPicker] = useState<null | 'items' | 'warmup'>(null);

  const upd = (i: number, patch: Partial<TemplateItem>) => setItems((xs) => xs.map((x, k) => (k === i ? { ...x, ...patch } : x)));
  const move = (i: number, d: number) => setItems((xs) => {
    const j = i + d;
    if (j < 0 || j >= xs.length) return xs;
    const c = xs.slice();
    [c[i], c[j]] = [c[j], c[i]];
    return c;
  });

  const submit = () => {
    if (!name.trim()) { toast(L('Donne un nom à ta séance', 'Name your session')); return; }
    if (!items.length) { toast(L('Ajoute au moins un exercice', 'Add at least one exercise')); return; }
    const t: Template = {
      id: editable?.id ?? uid('t_'), name: name.trim(), type, place, level: editable?.level ?? 2, duration,
      desc: desc.trim() || undefined, items: items.map((it, i) => ({ ...it, ss: i < items.length - 1 ? it.ss : false })), warmup, cardioAfter,
      createdAt: editable?.createdAt ?? Date.now()
    };
    save(t);
    toast(L('Séance enregistrée', 'Session saved'));
    nav(`/seance/${t.id}`, { replace: true });
  };

  return (
    <div className="page no-nav" style={{ paddingBottom: 110 }}>
      <TopBar title={editable ? L('Modifier la séance', 'Edit session') : L('Nouvelle séance', 'New session')}
        right={<button className="btn sm primary" onClick={submit}>{L('Enregistrer', 'Save')}</button>} />

      <label className="field"><span>{L('NOM DE LA SÉANCE', 'SESSION NAME')}</span>
        <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder={L('Ex. : Haut du corps — mardi', 'E.g. Upper body — Tuesday')} /></label>
      <div className="field"><span>{L('TYPE', 'TYPE')}</span>
        <div className="chips wrap">
          {(Object.keys(TYPES) as SessionType[]).map((k) => <button key={k} className={`chip ${type === k ? 'on' : ''}`} aria-pressed={type === k} onClick={() => setType(k)}>{tx(TYPES[k])}</button>)}
        </div></div>
      <div className="grid2">
        <div className="field"><span>{L('LIEU', 'PLACE')}</span>
          <select className="input" value={place} onChange={(e) => setPlace(e.target.value as Place)}>
            {(Object.keys(PLACES) as Place[]).map((k) => <option key={k} value={k}>{tx(PLACES[k])}</option>)}
          </select></div>
        <label className="field"><span>{L('DURÉE (MIN)', 'DURATION (MIN)')}</span>
          <input className="input" type="number" inputMode="numeric" value={duration} onChange={(e) => setDuration(Number(e.target.value) || 0)} /></label>
      </div>
      <label className="field"><span>{L('DESCRIPTION (FACULTATIF)', 'DESCRIPTION (OPTIONAL)')}</span>
        <input className="input" value={desc} onChange={(e) => setDesc(e.target.value)} /></label>

      <section className="col">
        <div className="row between"><h2 className="h2">{L('Échauffement', 'Warm-up')}</h2><button className="btn sm" onClick={() => setPicker('warmup')}>+ {L('Ajouter', 'Add')}</button></div>
        {warmup.map((w, i) => {
          const ex = getEx(w.ex);
          return (
            <div key={i} className="card row" style={{ padding: 8 }}>
              <Thumb ex={ex} size={44} />
              <div className="grow col tight">
                <p className="small ellipsis" style={{ fontWeight: 600 }}>{exName(ex, lang)}</p>
                <input className="input" style={{ height: 36 }} value={tx(w.dose)} aria-label={L('Dose', 'Dose')} placeholder={L('Ex. : 10 / côté', 'E.g. 10 / side')}
                  onChange={(e) => setWarmup((ws) => ws.map((x, k) => (k === i ? { ...x, dose: e.target.value } : x)))} />
              </div>
              <button className="icon-btn sm" aria-label={L('Retirer', 'Remove')} onClick={() => setWarmup((ws) => ws.filter((_, k) => k !== i))}><Icon name="close" size={16} /></button>
            </div>
          );
        })}
      </section>

      <section className="col">
        <h2 className="h2">{L('Exercices', 'Exercises')} ({items.length})</h2>
        {items.map((it, i) => {
          const ex = getEx(it.ex);
          const time = it.time || ex.mode === 'duree';
          const cardio = ex.mode === 'cardio';
          const unit = cardio ? 'MIN' : time ? L('SEC', 'SEC') : L('RÉPS', 'REPS');
          return (
            <div key={i} className="card col" style={{ gap: 12, padding: 12 }}>
              <div className="row">
                <div className="col" style={{ gap: 2 }}>
                  <button className="icon-btn sm" style={{ height: 28, background: 'none' }} aria-label={L('Monter', 'Move up')} disabled={i === 0} onClick={() => move(i, -1)}><Icon name="up" size={16} /></button>
                  <button className="icon-btn sm" style={{ height: 28, background: 'none' }} aria-label={L('Descendre', 'Move down')} disabled={i === items.length - 1} onClick={() => move(i, 1)}><Icon name="down" size={16} /></button>
                </div>
                <Thumb ex={ex} size={52} />
                <div className="grow"><p className="h3 clamp2">{exName(ex, lang)}</p></div>
                <button className="icon-btn sm" aria-label={L('Retirer', 'Remove')} onClick={() => setItems((xs) => xs.filter((_, k) => k !== i))}><Icon name="close" size={16} /></button>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1.5fr repeat(3, minmax(0, 1fr))', gap: 8 }}>
                <div className="field"><span>{L('SÉRIES', 'SETS')}</span>
                  <div className="stepper">
                    <button aria-label="-" onClick={() => upd(i, { sets: Math.max(1, it.sets - 1) })}>−</button>
                    <span>{it.sets}</span>
                    <button aria-label="+" onClick={() => upd(i, { sets: Math.min(12, it.sets + 1) })}>+</button>
                  </div></div>
                <label className="field"><span>{unit} MIN</span><input className="cell" inputMode="numeric" value={it.min} onChange={(e) => upd(i, { min: Number(e.target.value) || 0 })} /></label>
                <label className="field"><span>{unit} MAX</span><input className="cell" inputMode="numeric" value={it.max} onChange={(e) => upd(i, { max: Number(e.target.value) || 0 })} /></label>
                <label className="field"><span>KG</span><input className="cell" inputMode="decimal" placeholder="—" value={it.kg ?? ''} onChange={(e) => upd(i, { kg: e.target.value ? Number(e.target.value.replace(',', '.')) : undefined })} /></label>
              </div>
              <div className="grid2">
                <label className="field"><span>{L('REPOS', 'REST')}</span>
                  <select className="input" value={it.rest} onChange={(e) => upd(i, { rest: Number(e.target.value) })}>
                    {RESTS.map((r) => <option key={r} value={r}>{r ? fmtSec(r) : L('Aucun', 'None')}</option>)}
                  </select></label>
                <label className="field"><span>NOTE</span><input className="input" value={tx(it.note)} onChange={(e) => upd(i, { note: e.target.value || undefined })} placeholder={L('Ex. : pause 1 s', 'E.g. 1 s pause')} /></label>
              </div>
              {!cardio && ex.mode !== 'duree' && (
                <label className="switch small"><span>{L('Objectif en secondes (chrono)', 'Timed target (seconds)')}</span><input type="checkbox" checked={!!it.time} onChange={(e) => upd(i, { time: e.target.checked })} /></label>
              )}
              {i < items.length - 1 && (
                <label className="switch small"><span>{L('Enchaîner avec le suivant (superset)', 'Superset with the next one')}</span><input type="checkbox" checked={!!it.ss} onChange={(e) => upd(i, { ss: e.target.checked })} /></label>
              )}
            </div>
          );
        })}
        <button className="btn dashed lg block" onClick={() => setPicker('items')}><Icon name="plus" size={18} />{L('Ajouter des exercices', 'Add exercises')}</button>
      </section>

      <label className="card switch"><span className="small" style={{ fontWeight: 600 }}>{L('Cardio après la séance', 'Cardio after the session')}</span><input type="checkbox" checked={cardioAfter} onChange={(e) => setCardioAfter(e.target.checked)} /></label>

      <div className="sticky-bottom"><div><button className="btn primary lg block" onClick={submit}>{L('Enregistrer la séance', 'Save session')}</button></div></div>

      {picker && (
        <ExercisePicker onClose={() => setPicker(null)} onPick={(ids) => {
          if (picker === 'items') setItems((xs) => [...xs, ...ids.map(defaultItem)]);
          else setWarmup((ws) => [...ws, ...ids.map((ex) => ({ ex, dose: '10' }))]);
          setPicker(null);
        }} />
      )}
    </div>
  );
}
