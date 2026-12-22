import { create } from 'zustand';
import { persist, createJSONStorage, type StateStorage } from 'zustand/middleware';
import { get as idbGet, set as idbSet, del as idbDel } from 'idb-keyval';
import type {
  ActiveProgram, BodyEntry, Exercise, Lang, Program, Session, Settings, Template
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
}

export const EMPTY: Data = {
  templates: [], programs: [], sessions: [], body: [], customExercises: [],
  active: null, activeProgram: null, settings: DEFAULT_SETTINGS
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
      setActiveProgram: (a) => set({ activeProgram: a }),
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
      replaceAll: (d) => set({ ...d, settings: { ...DEFAULT_SETTINGS, ...(d.settings ?? get().settings) } })
    }),
    {
      name: 'carnet-sport',
      version: 1,
      storage: createJSONStorage(() => idbStorage),
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<Data>;
        return { ...current, ...p, settings: { ...DEFAULT_SETTINGS, ...(p.settings ?? {}) } };
      }
    }
  )
);

export const uid = (prefix = '') =>
  prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
