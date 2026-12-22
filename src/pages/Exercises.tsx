import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useL } from '../lib/i18n';
import { useAllExercises } from '../lib/exercises';
import { CustomExerciseForm, ExerciseFilters, ExerciseRow, useExerciseFilter } from '../components/Exercises';

export default function Exercises() {
  const { L } = useL();
  const nav = useNavigate();
  const all = useAllExercises();
  const f = useExerciseFilter(all);
  const [limit, setLimit] = useState(50);
  const [creating, setCreating] = useState(false);
  return (
    <div className="page">
      <div className="row between">
        <h1 className="h1">{L('Exercices', 'Exercises')}</h1>
        <button className="btn" onClick={() => setCreating(true)}>+ {L('Perso', 'Custom')}</button>
      </div>
      <p className="small muted" style={{ marginTop: -8 }}>{all.length} {L('exercices avec photos, muscles et vidéos', 'exercises with photos, muscles and videos')}</p>
      <ExerciseFilters f={f} />
      <p className="xs muted">{f.filtered.length} {L('résultats', 'results')}</p>
      <div className="list">
        {f.filtered.slice(0, limit).map((ex) => <ExerciseRow key={ex.id} ex={ex} onClick={() => nav(`/exercice/${ex.id}`)} />)}
      </div>
      {f.filtered.length > limit && <button className="btn ghost block" onClick={() => setLimit((l) => l + 80)}>{L('Voir plus', 'Show more')}</button>}
      {creating && <CustomExerciseForm onClose={() => setCreating(false)} onSaved={(id) => { setCreating(false); nav(`/exercice/${id}`); }} />}
    </div>
  );
}
