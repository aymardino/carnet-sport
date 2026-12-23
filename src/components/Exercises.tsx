import { useMemo, useState } from 'react';
import type { Exercise, Mode, MuscleCode } from '../types';
import { exName, norm, useAllExercises } from '../lib/exercises';
import { useL } from '../lib/i18n';
import { EQUIPMENT, MUSCLE_GROUPS, MUSCLES } from '../lib/labels';
import { uid, useStore } from '../lib/store';
import { Icon, Sheet, toast } from './ui';
import { Thumb } from './Media';
import { alternatives } from '../lib/alternatives';

export function useExerciseFilter(list: Exercise[]) {
  const [q, setQ] = useState('');
  const [group, setGroup] = useState('tout');
  const [eq, setEq] = useState('tout');
  const filtered = useMemo(() => {
    const words = norm(q).split(/\s+/).filter(Boolean);
    const g = MUSCLE_GROUPS.find((x) => x.id === group);
    return list.filter((e) => {
      if (g && !e.p.some((m) => g.codes.includes(m))) return false;
      if (group === 'cardio' && e.mode !== 'cardio') return false;
      if (group === 'mobilite' && e.cat !== 'etirement') return false;
      if (eq !== 'tout' && e.eq !== eq) return false;
      if (!words.length) return true;
      const hay = norm(`${e.fr} ${e.en}`);
      return words.every((w) => hay.includes(w));
    });
  }, [list, q, group, eq]);
  return { q, setQ, group, setGroup, eq, setEq, filtered };
}

export function ExerciseFilters({ f }: { f: ReturnType<typeof useExerciseFilter> }) {
  const { L, tx } = useL();
  return (
    <>
      <div className="search">
        <Icon name="search" size={18} />
        <input className="input" type="search" value={f.q} onChange={(e) => f.setQ(e.target.value)}
          placeholder={L('Rechercher (français ou anglais)…', 'Search (English or French)…')} aria-label={L('Rechercher un exercice', 'Search exercises')} />
      </div>
      <div className="chips" role="group" aria-label={L('Muscles', 'Muscles')}>
        {[{ id: 'tout', label: L('Tout', 'All') }, ...MUSCLE_GROUPS.map((g) => ({ id: g.id, label: tx(g.label) })),
          { id: 'cardio', label: 'Cardio' }, { id: 'mobilite', label: L('Mobilité', 'Mobility') }].map((c) => (
          <button key={c.id} className={`chip ${f.group === c.id ? 'on' : ''}`} aria-pressed={f.group === c.id} onClick={() => f.setGroup(c.id)}>{c.label}</button>
        ))}
      </div>
      <select className="input" value={f.eq} onChange={(e) => f.setEq(e.target.value)} aria-label={L('Matériel', 'Equipment')}>
        <option value="tout">{L('Tout le matériel', 'All equipment')}</option>
        {Object.entries(EQUIPMENT).map(([k, v]) => <option key={k} value={k}>{tx(v)}</option>)}
      </select>
    </>
  );
}

export function ExerciseRow({ ex, right, onClick, selected }: { ex: Exercise; right?: React.ReactNode; onClick?: () => void; selected?: boolean }) {
  const { lang, tx } = useL();
  return (
    <button className={`card link ${selected ? 'outline-accent' : ''}`} style={{ border: 0, textAlign: 'left', width: '100%', padding: 8 }} onClick={onClick}>
      <Thumb ex={ex} size={60} />
      <div className="grow">
        <p className="h3 clamp2">{exName(ex, lang)}</p>
        <p className="xs muted ellipsis" style={{ marginTop: 3 }}>
          {ex.p.map((m) => tx(MUSCLES[m])).join(' · ')}{ex.eq ? ` — ${tx(EQUIPMENT[ex.eq] ?? ex.eq)}` : ''}
        </p>
      </div>
      {right}
    </button>
  );
}

/** Sélecteur d'exercices plein écran, multi-sélection. */
export function ExercisePicker({ onClose, onPick, single }: { onClose: () => void; onPick: (ids: string[]) => void; single?: boolean }) {
  const { L } = useL();
  const all = useAllExercises();
  const f = useExerciseFilter(all);
  const [picked, setPicked] = useState<string[]>([]);
  const [limit, setLimit] = useState(60);
  const [creating, setCreating] = useState(false);
  const toggle = (id: string) => {
    if (single) { onPick([id]); return; }
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  };
  return (
    <div className="fullscreen">
      <div className="inner">
        <div className="topbar">
          <button className="icon-btn" aria-label={L('Fermer', 'Close')} onClick={onClose}><Icon name="close" /></button>
          <div className="title">{L('Ajouter des exercices', 'Add exercises')}</div>
          <button className="btn sm" onClick={() => setCreating(true)}>+ {L('Perso', 'Custom')}</button>
        </div>
        <ExerciseFilters f={f} />
        <p className="xs muted">{f.filtered.length} {L('exercices', 'exercises')}</p>
        <div className="list">
          {f.filtered.slice(0, limit).map((ex) => {
            const on = picked.includes(ex.id);
            return (
              <ExerciseRow key={ex.id} ex={ex} selected={on} onClick={() => toggle(ex.id)}
                right={!single && <span className={`check ${on ? 'on' : ''}`} style={{ width: 32, height: 32, borderRadius: 16 }}><Icon name="check" size={16} stroke={3} /></span>} />
            );
          })}
          {f.filtered.length > limit && <button className="btn ghost" onClick={() => setLimit((l) => l + 80)}>{L('Voir plus', 'Show more')}</button>}
          {!f.filtered.length && <div className="empty">{L('Aucun exercice trouvé. Crée le tien avec « + Perso ».', 'No exercise found. Create yours with “+ Custom”.')}</div>}
        </div>
      </div>
      {!single && (
        <div className="sticky-bottom"><div>
          <button className="btn primary lg block" disabled={!picked.length} onClick={() => onPick(picked)}>
            {picked.length ? L(`Ajouter ${picked.length} exercice${picked.length > 1 ? 's' : ''}`, `Add ${picked.length} exercise${picked.length > 1 ? 's' : ''}`) : L('Sélectionne des exercices', 'Select exercises')}
          </button>
        </div></div>
      )}
      {creating && <CustomExerciseForm onClose={() => setCreating(false)} onSaved={(id) => { setCreating(false); toggle(id); }} />}
    </div>
  );
}

export async function compressImage(file: File, max = 640): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = rej;
      i.src = url;
    });
    const k = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * k);
    c.height = Math.round(img.height * k);
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.78);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function CustomExerciseForm({ onClose, onSaved, initial }: { onClose: () => void; onSaved: (id: string) => void; initial?: Exercise }) {
  const { L, tx } = useL();
  const save = useStore((s) => s.saveCustomExercise);
  const [name, setName] = useState(initial?.fr ?? '');
  const [main, setMain] = useState<MuscleCode>(initial?.p[0] ?? 'pecs');
  const [second, setSecond] = useState<MuscleCode[]>(initial?.s ?? []);
  const [eq, setEq] = useState(initial?.eq ?? 'halteres');
  const [mode, setMode] = useState<Mode>(initial?.mode ?? 'charge');
  const [video, setVideo] = useState(initial?.video ?? '');
  const [photo, setPhoto] = useState(initial?.photo);
  const [ins, setIns] = useState((initial?.insFr ?? []).join('\n'));
  const submit = () => {
    if (!name.trim()) { toast(L('Donne un nom à l\'exercice', 'Give the exercise a name')); return; }
    const id = initial?.id ?? uid('u_');
    const steps = ins.split('\n').map((x) => x.trim()).filter(Boolean);
    save({
      id, fr: name.trim(), en: name.trim(), cat: mode === 'cardio' ? 'cardio' : 'muscu', eq, lvl: 1, mode, p: [main], s: second.filter((m) => m !== main),
      img: 0, ins: steps, insFr: steps, video: video.trim() || undefined, photo, custom: true, yt: name.trim()
    });
    toast(L('Exercice enregistré', 'Exercise saved'));
    onSaved(id);
  };
  return (
    <Sheet onClose={onClose}>
      <div className="row between"><h2 className="h2">{initial ? L('Modifier l\'exercice', 'Edit exercise') : L('Nouvel exercice', 'New exercise')}</h2>
        <button className="icon-btn sm" aria-label={L('Fermer', 'Close')} onClick={onClose}><Icon name="close" size={16} /></button></div>
      <label className="field"><span>{L('NOM', 'NAME')}</span><input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder={L('Ex. : Développé à la machine Hammer', 'E.g. Hammer Strength press')} /></label>
      <div className="grid2">
        <label className="field"><span>{L('MUSCLE PRINCIPAL', 'MAIN MUSCLE')}</span>
          <select className="input" value={main} onChange={(e) => setMain(e.target.value as MuscleCode)}>
            {Object.entries(MUSCLES).map(([k, v]) => <option key={k} value={k}>{tx(v)}</option>)}
          </select></label>
        <label className="field"><span>{L('MATÉRIEL', 'EQUIPMENT')}</span>
          <select className="input" value={eq} onChange={(e) => setEq(e.target.value)}>
            {Object.entries(EQUIPMENT).map(([k, v]) => <option key={k} value={k}>{tx(v)}</option>)}
          </select></label>
      </div>
      <div className="field"><span>{L('MUSCLES SECONDAIRES', 'SECONDARY MUSCLES')}</span>
        <div className="chips wrap">
          {(Object.keys(MUSCLES) as MuscleCode[]).filter((m) => m !== main).map((m) => (
            <button key={m} className={`chip ${second.includes(m) ? 'on' : ''}`} aria-pressed={second.includes(m)}
              onClick={() => setSecond((s) => (s.includes(m) ? s.filter((x) => x !== m) : [...s, m]))}>{tx(MUSCLES[m])}</button>
          ))}
        </div></div>
      <div className="field"><span>{L('ON NOTE', 'TRACK')}</span>
        <div className="seg">
          {([['charge', L('Poids × reps', 'Weight × reps')], ['pdc', L('Reps', 'Reps')], ['duree', L('Durée', 'Time')], ['cardio', 'Cardio']] as [Mode, string][]).map(([k, l]) => (
            <button key={k} className={mode === k ? 'on' : ''} onClick={() => setMode(k)}>{l}</button>
          ))}
        </div></div>
      <label className="field"><span>{L('LIEN VIDÉO (YOUTUBE, INSTAGRAM…)', 'VIDEO LINK (YOUTUBE, INSTAGRAM…)')}</span><input className="input" type="url" value={video} onChange={(e) => setVideo(e.target.value)} placeholder="https://" /></label>
      <div className="field"><span>{L('PHOTO', 'PHOTO')}</span>
        <div className="row">
          {photo && <img src={photo} alt="" style={{ width: 64, height: 64, borderRadius: 12, objectFit: 'cover' }} />}
          <label className="btn ghost" style={{ flex: 1 }}>
            <Icon name="upload" size={18} />{photo ? L('Changer la photo', 'Change photo') : L('Ajouter une photo', 'Add a photo')}
            <input type="file" accept="image/*" hidden onChange={async (e) => { const f = e.target.files?.[0]; if (f) setPhoto(await compressImage(f)); }} />
          </label>
        </div></div>
      <label className="field"><span>{L('CONSIGNES (UNE PAR LIGNE)', 'CUES (ONE PER LINE)')}</span><textarea className="input" value={ins} onChange={(e) => setIns(e.target.value)} /></label>
      <button className="btn primary lg block" onClick={submit}>{L('Enregistrer', 'Save')}</button>
    </Sheet>
  );
}

/** Feuille « Alternatives » : exercices équivalents quand le matériel est pris. */
export function AlternativesSheet({ ex, onClose, onPick, onMore, planned }: { ex: Exercise; onClose: () => void; onPick: (id: string) => void; onMore?: () => void; planned?: { ex: Exercise; label?: string; last?: string } }) {
  const { L, lang, tx } = useL();
  const all = useAllExercises();
  const list = useMemo(() => alternatives(ex, all, 8).filter((e) => e.id !== planned?.ex.id), [ex, all, planned?.ex.id]);
  return (
    <Sheet onClose={onClose}>
      <div className="row between top">
        <div className="grow">
          <h2 className="h2">{L('Alternatives', 'Alternatives')}</h2>
          <p className="small muted" style={{ marginTop: 2 }}>{L('Même muscle, même mouvement, autre matériel si possible.', 'Same muscle, same movement, other equipment when possible.')}</p>
        </div>
        <button className="icon-btn sm" aria-label={L('Fermer', 'Close')} onClick={onClose}><Icon name="close" size={16} /></button>
      </div>
      {planned && (
        <>
          <p className="tiny muted">{L('Exercice prévu', 'Planned exercise')}</p>
          <div className="list" style={{ boxShadow: 'inset 0 0 0 2px var(--accent)' }}>
            <ExerciseRow ex={planned.ex} onClick={() => onPick(planned.ex.id)}
              right={<span className="tag accent">{L('Revenir', 'Go back')}</span>} />
          </div>
          {planned.last && <p className="xs muted" style={{ marginTop: -6 }}>{L('Dernière fois', 'Last time')} : {planned.last}{planned.label ? ` · ${planned.label}` : ''}</p>}
        </>
      )}
      <p className="xs muted">{L('À la place de', 'Instead of')} : <b className="soft">{exName(ex, lang)}</b> ({tx(EQUIPMENT[ex.eq] ?? ex.eq)})</p>
      <div className="list">
        {list.map((e) => (
          <ExerciseRow key={e.id} ex={e} onClick={() => onPick(e.id)} right={<span className="tag">{tx(EQUIPMENT[e.eq] ?? e.eq)}</span>} />
        ))}
        {!list.length && <div className="empty small">{L('Pas d\'alternative évidente.', 'No obvious alternative.')}</div>}
      </div>
      {onMore && <button className="btn ghost block" onClick={onMore}><Icon name="search" size={18} />{L('Chercher un autre exercice', 'Search another exercise')}</button>}
    </Sheet>
  );
}
