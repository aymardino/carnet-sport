import { create } from 'zustand';
import { persist, createJSONStorage, type StateStorage } from 'zustand/middleware';
import { get as idbGet, set as idbSet, del as idbDel } from 'idb-keyval';
import type {
  ActiveProgram, BodyEntry, Exercise, Food, FoodLog, Lang, MealPlan, NutriProfile, Program, SavedMeal, Session, Settings, Template
} from '../types';

/* Stockage IndexedDB : plus robuste et plus spacieux que localStorage. */
const idbStorage: StateStorage = {
  getItem: async (name) => (await idbGet<string>(name)) ?? null,
  setItem: async (name, value) => { await idbSet(name, value); },
  removeItem: async (name) => { await idbDel(name); }
};

export const detectLang = (): Lang =>
  typeof navigator !== 'undefined' && !navigator.language?.toLowerCase().startsWith('fr') ? 'en' : 'fr';

export const DEFAULT_SETTINGS: Settings = {
  look: 'clair',
  lookV: 2,
  lang: detectLang(),
  accent: '#C6F432',
  rest: 120,
  incBarre: 2.5,
  incHalteres: 2,
  model: 'claude-sonnet-5-5',
  sound: true,
  profile: {}
};

export interface Data {
  templates: Template[];
  programs: Program[];
  sessions: Session[];
  body: BodyEntry[];
  customExercises: Exercise[];
  active: Session | null;
  activeProgram: ActiveProgram | null;
  settings: Settings;
  /* nutrition */
  nutri: NutriProfile | null;
  foodLog: FoodLog[];
  foods: Food[];
  favorites: string[];
  savedMeals: SavedMeal[];
  water: Record<string, number>;
  mealPlan: MealPlan | null;
  /** programmes et séances de la bibliothèque ajoutés à « mes entraînements » */
  saved: string[];
}

interface Actions {
  setSettings: (s: Partial<Settings>) => void;
  saveTemplate: (t: Template) => void;
  deleteTemplate: (id: string) => void;
  saveProgram: (p: Program) => void;
  deleteProgram: (id: string) => void;
  setActiveProgram: (a: ActiveProgram | null) => void;
  startSession: (s: Session) => void;
  updateActive: (fn: (s: Session) => Session) => void;
  finishActive: () => Session | null;
  cancelActive: () => void;
  deleteSession: (id: string) => void;
  saveBody: (b: BodyEntry) => void;
  deleteBody: (id: string) => void;
  saveCustomExercise: (e: Exercise) => void;
  deleteCustomExercise: (id: string) => void;
  replaceAll: (d: Partial<Data>) => void;
  setNutri: (n: NutriProfile | null) => void;
  addLogs: (l: FoodLog[]) => void;
  updateLog: (l: FoodLog) => void;
  deleteLog: (id: string) => void;
  rememberFood: (f: Food) => void;
  toggleSaved: (id: string) => void;
  toggleFavorite: (id: string) => void;
  saveMeal: (m: SavedMeal) => void;
  deleteMeal: (id: string) => void;
  setWater: (date: string, ml: number) => void;
  setMealPlan: (p: MealPlan | null) => void;
}

export const EMPTY: Data = {
  templates: [], programs: [], sessions: [], body: [], customExercises: [],
  active: null, activeProgram: null, settings: DEFAULT_SETTINGS,
  nutri: null, foodLog: [], foods: [], favorites: [], savedMeals: [], water: {}, mealPlan: null, saved: []
};

const upsert = <T extends { id: string }>(list: T[], item: T) => {
  const i = list.findIndex((x) => x.id === item.id);
  if (i < 0) return [...list, item];
  const copy = list.slice();
  copy[i] = item;
  return copy;
};

export const useStore = create<Data & Actions>()(
  persist(
    (set, get) => ({
      ...EMPTY,
      setSettings: (s) => set({ settings: { ...get().settings, ...s } }),
      saveTemplate: (t) => set({ templates: upsert(get().templates, t) }),
      deleteTemplate: (id) => set({ templates: get().templates.filter((t) => t.id !== id) }),
      saveProgram: (p) => set({ programs: upsert(get().programs, p) }),
      deleteProgram: (id) => set({
        programs: get().programs.filter((p) => p.id !== id),
        activeProgram: get().activeProgram?.id === id ? null : get().activeProgram
      }),
      setActiveProgram: (a) => set({ activeProgram: a, saved: a && !get().saved.includes(a.id) ? [a.id, ...get().saved] : get().saved }),
      startSession: (s) => set({ active: s }),
      updateActive: (fn) => {
        const a = get().active;
        if (a) set({ active: fn(a) });
      },
      finishActive: () => {
        const a = get().active;
        if (!a) return null;
        const done: Session = { ...a, end: Date.now() };
        set({ sessions: [...get().sessions, done], active: null });
        return done;
      },
      cancelActive: () => set({ active: null }),
      deleteSession: (id) => set({ sessions: get().sessions.filter((s) => s.id !== id) }),
      saveBody: (b) => set({ body: upsert(get().body, b).sort((x, y) => x.date.localeCompare(y.date)) }),
      deleteBody: (id) => set({ body: get().body.filter((b) => b.id !== id) }),
      saveCustomExercise: (e) => set({ customExercises: upsert(get().customExercises, e) }),
      deleteCustomExercise: (id) => set({ customExercises: get().customExercises.filter((e) => e.id !== id) }),
      replaceAll: (d) => set({ ...d, settings: { ...DEFAULT_SETTINGS, ...(d.settings ?? get().settings) } }),
      setNutri: (n) => set({ nutri: n }),
      addLogs: (l) => set({ foodLog: [...get().foodLog, ...l] }),
      updateLog: (l) => set({ foodLog: upsert(get().foodLog, l) }),
      deleteLog: (id) => set({ foodLog: get().foodLog.filter((x) => x.id !== id) }),
      // aliments récents / scannés / perso, gardés pour les retrouver vite (250 max)
      // les aliments créés par l'utilisateur ne sont jamais oubliés ; les autres : 250 récents max
      rememberFood: (f) => {
        const rest = get().foods.filter((x) => x.id !== f.id);
        const perso = rest.filter((x) => x.source === 'perso');
        const others = rest.filter((x) => x.source !== 'perso').slice(0, f.source === 'perso' ? 250 : 249);
        const keep = new Set([...perso, ...others].map((x) => x.id));
        set({ foods: [f, ...rest.filter((x) => keep.has(x.id))] });
      },
      toggleSaved: (id) => set({ saved: get().saved.includes(id) ? get().saved.filter((x) => x !== id) : [id, ...get().saved] }),
      toggleFavorite: (id) => set({ favorites: get().favorites.includes(id) ? get().favorites.filter((x) => x !== id) : [id, ...get().favorites] }),
      saveMeal: (m) => set({ savedMeals: upsert(get().savedMeals, m) }),
      deleteMeal: (id) => set({ savedMeals: get().savedMeals.filter((x) => x.id !== id) }),
      setWater: (date, ml) => set({ water: { ...get().water, [date]: Math.max(0, ml) } }),
      setMealPlan: (p) => set({ mealPlan: p })
    }),
    {
      name: 'carnet-sport',
      version: 1,
      storage: createJSONStorage(() => idbStorage),
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<Data>;
        const settings = { ...DEFAULT_SETTINGS, ...(p.settings ?? {}) };
        // nouvelle apparence claire : appliquée une fois, on peut ensuite en changer dans les réglages
        if (p.settings && p.settings.lookV !== 2) { settings.look = 'clair'; settings.lookV = 2; }
        return { ...current, ...p, settings };
      }
    }
  )
);

export const uid = (prefix = '') =>
  prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
