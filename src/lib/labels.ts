import type { Goal, MuscleCode, Place, SessionType, Txt } from '../types';

const T = (fr: string, en: string): Txt => ({ fr, en });

export const MUSCLES: Record<MuscleCode, Txt> = {
  pecs: T('Pectoraux', 'Chest'), epaules: T('Épaules', 'Shoulders'), abdos: T('Abdos', 'Abs'),
  quadriceps: T('Quadriceps', 'Quads'), ischios: T('Ischios', 'Hamstrings'), triceps: T('Triceps', 'Triceps'),
  biceps: T('Biceps', 'Biceps'), dorsaux: T('Dorsaux', 'Lats'), milieu_dos: T('Milieu du dos', 'Mid back'),
  lombaires: T('Lombaires', 'Lower back'), trapezes: T('Trapèzes', 'Traps'), mollets: T('Mollets', 'Calves'),
  avantbras: T('Avant-bras', 'Forearms'), fessiers: T('Fessiers', 'Glutes'), adducteurs: T('Adducteurs', 'Adductors'),
  abducteurs: T('Abducteurs', 'Abductors'), cou: T('Cou', 'Neck')
};

/** Groupes pour les filtres */
export const MUSCLE_GROUPS: { id: string; label: Txt; codes: MuscleCode[] }[] = [
  { id: 'pecs', label: T('Pecs', 'Chest'), codes: ['pecs'] },
  { id: 'dos', label: T('Dos', 'Back'), codes: ['dorsaux', 'milieu_dos', 'trapezes', 'lombaires'] },
  { id: 'epaules', label: T('Épaules', 'Shoulders'), codes: ['epaules'] },
  { id: 'bras', label: T('Bras', 'Arms'), codes: ['biceps', 'triceps', 'avantbras'] },
  { id: 'jambes', label: T('Jambes', 'Legs'), codes: ['quadriceps', 'ischios', 'mollets', 'adducteurs', 'abducteurs'] },
  { id: 'fessiers', label: T('Fessiers', 'Glutes'), codes: ['fessiers'] },
  { id: 'abdos', label: T('Abdos', 'Abs'), codes: ['abdos'] }
];

export const EQUIPMENT: Record<string, Txt> = {
  pdc: T('Poids du corps', 'Bodyweight'), barre: T('Barre', 'Barbell'), autre: T('Autre', 'Other'),
  halteres: T('Haltères', 'Dumbbells'), poulie: T('Poulie', 'Cable'), machine: T('Machine', 'Machine'),
  kettlebell: T('Kettlebell', 'Kettlebell'), elastique: T('Élastique', 'Band'), medecine_ball: T('Médecine-ball', 'Medicine ball'),
  swiss_ball: T('Swiss ball', 'Exercise ball'), rouleau: T('Rouleau', 'Foam roller'), barre_ez: T('Barre EZ', 'EZ bar')
};

export const CATEGORIES: Record<string, Txt> = {
  muscu: T('Musculation', 'Strength'), etirement: T('Étirement', 'Stretching'), plyo: T('Pliométrie', 'Plyometrics'),
  force: T('Force', 'Powerlifting'), cardio: T('Cardio', 'Cardio'), halterophilie: T('Haltérophilie', 'Olympic lifting'),
  strongman: T('Strongman', 'Strongman')
};

export const LEVELS: Record<number, Txt> = { 1: T('Débutant', 'Beginner'), 2: T('Intermédiaire', 'Intermediate'), 3: T('Avancé', 'Advanced') };

export const GOALS: Record<Goal, Txt> = {
  seche: T('Sèche', 'Fat loss'), masse: T('Prise de muscle', 'Muscle gain'), force: T('Force', 'Strength'),
  forme: T('Forme', 'Fitness'), endurance: T('Endurance', 'Endurance'), mobilite: T('Mobilité', 'Mobility')
};

export const TYPES: Record<SessionType, Txt> = {
  muscu: T('Musculation', 'Strength'), calisthenie: T('Calisthénie', 'Calisthenics'), hiit: T('HIIT', 'HIIT'),
  cardio: T('Cardio', 'Cardio'), mobilite: T('Mobilité', 'Mobility')
};

export const PLACES: Record<Place, Txt> = { salle: T('Salle', 'Gym'), maison: T('Maison', 'Home'), exterieur: T('Extérieur', 'Outdoors') };

export const WEEKDAYS: Txt[] = [
  T('Lundi', 'Monday'), T('Mardi', 'Tuesday'), T('Mercredi', 'Wednesday'), T('Jeudi', 'Thursday'),
  T('Vendredi', 'Friday'), T('Samedi', 'Saturday'), T('Dimanche', 'Sunday')
];
