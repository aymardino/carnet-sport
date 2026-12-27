/** Texte bilingue (contenu prédéfini) ou simple chaîne (contenu créé par l'utilisateur). */
export type Txt = string | { fr: string; en: string };
export type Lang = 'fr' | 'en';

export type MuscleCode =
  | 'pecs' | 'epaules' | 'abdos' | 'quadriceps' | 'ischios' | 'triceps' | 'biceps' | 'dorsaux'
  | 'milieu_dos' | 'lombaires' | 'trapezes' | 'mollets' | 'avantbras' | 'fessiers'
  | 'adducteurs' | 'abducteurs' | 'cou';

/** charge = poids × reps · pdc = reps (lest optionnel) · duree = secondes · cardio = minutes (+ km) */
export type Mode = 'charge' | 'pdc' | 'duree' | 'cardio';

export interface Exercise {
  id: string;
  fr: string;
  en: string;
  cat: string;
  eq: string;
  lvl: number;
  mode: Mode;
  p: MuscleCode[];
  s: MuscleCode[];
  /** nombre de photos dans la base libre (0 ou 2) */
  img: number;
  /** consignes (anglais, base libre) */
  ins: string[];
  /** consignes en français (exercices ajoutés à la main) */
  insFr?: string[];
  /** recherche YouTube conseillée */
  yt?: string;
  /** lien vidéo choisi par l'utilisateur */
  video?: string;
  /** photo ajoutée par l'utilisateur (data URL compressée) */
  photo?: string;
  custom?: boolean;
  /** poussée / tirage / statique */
  f?: string;
  /** c = polyarticulaire, i = isolation */
  m?: string;
}

export type SessionType = 'muscu' | 'calisthenie' | 'hiit' | 'cardio' | 'mobilite';
export type Place = 'salle' | 'maison' | 'exterieur';

export interface TemplateItem {
  ex: string;
  sets: number;
  /** reps mini (ou secondes si time, minutes si cardio) */
  min: number;
  max: number;
  /** repos en secondes */
  rest: number;
  kg?: number;
  note?: Txt;
  /** nom affiché à la place du nom de l'exercice (ex. « Développé couché pause 1 s ») */
  label?: Txt;
  /** enchaîné avec l'exercice suivant (superset) */
  ss?: boolean;
  /** objectif en secondes plutôt qu'en répétitions */
  time?: boolean;
}

export interface WarmupItem {
  ex: string;
  dose: Txt;
}

export interface Template {
  id: string;
  name: Txt;
  type: SessionType;
  place: Place;
  level: number;
  /** durée estimée (min) */
  duration: number;
  desc?: Txt;
  warmup: WarmupItem[];
  items: TemplateItem[];
  cardioAfter?: boolean;
  builtin?: boolean;
  createdAt?: number;
}

export type PhaseKind = 'normal' | 'decharge' | 'pause';

export interface CycleBlock {
  label: Txt;
  kind: PhaseKind;
  weeks: number;
}

export type Goal = 'seche' | 'masse' | 'force' | 'forme' | 'endurance' | 'mobilite';

export interface ProgramDay {
  templateId: string;
  /** 1 = lundi … 7 = dimanche (facultatif) */
  weekday?: number;
}

export interface Program {
  id: string;
  name: Txt;
  desc: Txt;
  goal: Goal;
  level: number;
  place: Place;
  perWeek: number;
  days: ProgramDay[];
  /** enchaînement des phases (décharge, pause…) */
  cycle?: CycleBlock[];
  tips?: Txt[];
  builtin?: boolean;
  ai?: boolean;
  createdAt?: number;
}

export interface ActiveProgram {
  id: string;
  /** lundi de la 1re semaine, AAAA-MM-JJ */
  start: string;
  /** libellés de phases personnalisés (remplacent ceux du cycle, semaine par semaine) */
  labels?: string[];
}

export interface SetLog {
  kg?: number;
  reps?: number;
  sec?: number;
  km?: number;
  rpe?: number;
  done: boolean;
}

export interface EntryLog {
  ex: string;
  label?: string;
  target?: { sets: number; min: number; max: number; kg?: number; time?: boolean; rest: number };
  suggestion?: string;
  /** valeurs proposées (affichées en gris, validées d'un appui sur ✓) */
  hint?: { kg?: number; reps?: number[]; prev?: string[] };
  sets: SetLog[];
  /** variante (libellé FR du modèle) : distingue « développé couché » et « développé couché pause » */
  variant?: string;
  /** consigne du modèle de séance */
  tip?: string;
  /** note de l'utilisateur */
  note?: string;
  ss?: boolean;
  /** exercice prévu à l'origine, quand on l'a remplacé (machine prise…) : pour y revenir d'un appui */
  swappedFrom?: PlannedEntry;
}

/** Ce qu'il faut pour remettre un exercice prévu tel qu'il était (sans ses séries) */
export type PlannedEntry = Omit<EntryLog, 'sets' | 'swappedFrom' | 'note'>;

export interface Session {
  id: string;
  name: string;
  templateId?: string;
  programId?: string;
  start: number;
  end?: number;
  warmup: WarmupItem[];
  warmupDone: string[];
  entries: EntryLog[];
  cardioAfter?: boolean;
  cardioMin?: number;
  notes?: string;
  rpe?: number;
  deload?: boolean;
  phase?: string;
  /** importée depuis un carnet (historique) */
  imported?: boolean;
  /** semaine du programme à laquelle la séance compte (son lundi), quand ce n'est pas celle où elle est faite */
  week?: string;
  /** étape affichée pendant la séance (-1 = échauffement) */
  cur?: number;
  restEnd?: number;
  restTotal?: number;
}

export interface BodyEntry {
  id: string;
  date: string;
  kg?: number;
  waist?: number;
}

export interface Profile {
  prenom?: string;
  sexe?: 'homme' | 'femme';
  age?: number;
  taille?: number;
  poids?: number;
}

export interface Settings {
  lang: Lang;
  accent: string;
  rest: number;
  incBarre: number;
  incHalteres: number;
  targetKg?: number;
  apiKey?: string;
  model: string;
  lastBackup?: number;
  /** sauvegarde Google Drive */
  drive?: { enabled: boolean; fileId?: string; lastSync?: number };
  sound: boolean;
  /** séance ratée : la proposer les jours suivants (la semaine se décale) */
  catchUp?: boolean;
  /** apparence de l'appli */
  look?: string;
  /** version de l'apparence par défaut déjà appliquée */
  lookV?: number;
  /** la question des notifications a déjà été posée */
  notifAsked?: boolean;
  profile: Profile;
}

/* ---------------- Nutrition ---------------- */

export type MealKey = 'petitdej' | 'dejeuner' | 'diner' | 'collation';

export interface Macros {
  kcal: number;
  p: number;
  c: number;
  f: number;
  fib?: number;
}

export type FoodSource = 'base' | 'off' | 'perso' | 'ia';

export interface Food {
  id: string;
  fr: string;
  en?: string;
  brand?: string;
  /** valeurs pour 100 g (ou 100 ml) */
  per100: Macros;
  portion?: { label: Txt; g: number };
  source: FoodSource;
  barcode?: string;
  img?: string;
}

export interface FoodLog {
  id: string;
  date: string;
  meal: MealKey;
  foodId?: string;
  name: string;
  brand?: string;
  g: number;
  m: Macros;
  source: FoodSource;
}

export interface SavedMeal {
  id: string;
  name: string;
  items: Omit<FoodLog, 'id' | 'date' | 'meal'>[];
}

export interface NutriProfile {
  sexe: 'homme' | 'femme';
  age: number;
  taille: number;
  /** poids de départ (la moyenne des pesées prend le relais) */
  poids: number;
  /** 1 sédentaire … 5 très actif */
  activite: 1 | 2 | 3 | 4 | 5;
  goal: 'seche' | 'maintien' | 'prise';
  /** rythme visé en % du poids par semaine (négatif = perte) */
  rate: number;
  protKg: number;
  carbCycling: boolean;
  /** ajustement cumulé du coach (kcal) */
  adjust: number;
  prefs: string;
  /** familles d'aliments à éviter dans les menus */
  exclude?: string[];
  /** lundi de la dernière revue hebdo (AAAA-MM-JJ) */
  lastReview?: string;
  /** répartition des macros : automatique (g/kg) ou en pourcentages des calories */
  macroMode?: 'auto' | 'pct';
  pct?: { p: number; c: number; f: number };
  /** objectif calorique fixé à la main (remplace le calcul) */
  kcalManual?: number;
  /** objectif d'eau en ml (sinon 35 ml/kg) */
  waterMl?: number;
  /** bilan hebdo du coach (par défaut activé) */
  autoAdjust?: boolean;
}

/** food : identifiant d'un aliment de base quand le plat vient des recettes */
export interface AiMealItem { food?: string; name: string; g: number; kcal: number; p: number; c: number; f: number }
export interface AiMeal { meal: MealKey; name: string; items: AiMealItem[]; recipe?: string }
export interface MealPlan {
  createdAt: number;
  days: { label: string; meals: AiMeal[]; date?: string; training?: boolean }[];
  shopping: string[];
  tips: string[];
  source?: 'recettes' | 'ia';
}
