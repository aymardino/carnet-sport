import { useMemo, useSyncExternalStore } from 'react';
import type { Exercise, Lang, Program, Template } from '../types';
import { CUSTOM_EXERCISES } from '../data/custom';
import { BUILTIN_PROGRAMS, BUILTIN_TEMPLATES } from '../data/library';
import { useStore } from './store';

let LIB: Exercise[] = [];
let BY_ID = new Map<string, Exercise>();

/* La base (145 Ko compressés) arrive après le premier affichage : l'accueil ne l'attend pas. */
let ready = false;
const waiting = new Set<() => void>();
export const libraryReady = () => ready;
export const useLibraryReady = () => useSyncExternalStore((cb) => { waiting.add(cb); return () => waiting.delete(cb); }, libraryReady);
export const whenLibrary = () => (ready ? Promise.resolve() : new Promise<void>((ok) => { const cb = () => { waiting.delete(cb); ok(); }; waiting.add(cb); }));

export function setLibrary(list: Exercise[]) {
  LIB = [...list, ...CUSTOM_EXERCISES];
  BY_ID = new Map(LIB.map((e) => [e.id, e]));
  ready = true;
  [...waiting].forEach((f) => f());
}

const UNKNOWN = (id: string): Exercise => ({
  id, fr: id, en: id, cat: 'muscu', eq: 'autre', lvl: 1, mode: 'charge', p: [], s: [], img: 0, ins: []
});

export function getEx(id: string): Exercise {
  const custom = useStore.getState().customExercises.find((e) => e.id === id);
  return custom ?? BY_ID.get(id) ?? UNKNOWN(id);
}

export const exName = (e: Exercise, lang: Lang) => (lang === 'en' ? e.en : e.fr);

/** Consignes d'exécution : en français quand elles existent, sinon celles de la base libre (en anglais). */
export function exSteps(e: Exercise, lang: Lang): { steps: string[]; english: boolean } {
  const fr = lang === 'fr' && e.insFr?.length ? e.insFr : undefined;
  return fr ? { steps: fr, english: false } : { steps: e.ins, english: lang === 'fr' };
}

export function useAllExercises(): Exercise[] {
  const custom = useStore((s) => s.customExercises);
  return useMemo(() => [...custom, ...LIB], [custom]);
}

const CDN = 'https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/exercises/';
const RAW = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/';
let drawings: Record<string, string[]> = {};
export const setDrawings = (d: Record<string, string[]>) => { drawings = d; };
/** L'exercice a-t-il un dessin (carré, sur fond blanc) ? Sinon c'est une photo. */
export const isDrawn = (e: Exercise) => !e.photo && !!drawings[e.id];
/** Nombre d'images du mouvement : 2 quand on voit le départ et l'arrivée. */
export const frameCount = (e: Exercise) => (e.photo ? 1 : drawings[e.id]?.length ?? e.img);
export const photoUrls = (e: Exercise, n = 0): string[] => {
  if (e.photo) return [e.photo];
  const photo = e.img > n ? [`${CDN}${e.id}/${n}.jpg`, `${RAW}${e.id}/${n}.jpg`] : [];
  const d = drawings[e.id];
  // un dessin et une photo ne se mélangent pas dans la même animation
  return d ? (d[n] ? [`./ex/${d[n]}.webp`] : []) : photo;
};

export const youtubeUrl = (e: Exercise, lang: Lang) => {
  if (e.video) return e.video;
  const q = lang === 'en' ? `${e.yt ?? e.en} exercise form` : `${e.fr} exécution technique`;
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;
};

/** recherche insensible aux accents et à la casse */
export const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export function useTemplates(): Template[] {
  const mine = useStore((s) => s.templates);
  return useMemo(() => [...BUILTIN_TEMPLATES, ...mine], [mine]);
}
export function usePrograms(): Program[] {
  const mine = useStore((s) => s.programs);
  return useMemo(() => [...mine, ...BUILTIN_PROGRAMS], [mine]);
}
/** Photo d'un programme : une image différente pour chacun, prise parmi ses exercices. */
const COVERS = new Map<string, string>();
export function programCover(p: Program): Exercise | undefined {
  const items = (x: Program) => x.days.flatMap((d) => getTemplate(d.templateId)?.items.map((i) => getEx(i.ex)) ?? []).filter((e) => e.img > 0 || e.photo);
  if (!COVERS.size && LIB.length) {
    const used = new Set<string>();
    for (const b of BUILTIN_PROGRAMS) {
      const list = items(b);
      const e = list.find((x) => !used.has(x.id)) ?? list[0];
      if (e) { used.add(e.id); COVERS.set(b.id, e.id); }
    }
  }
  const id = COVERS.get(p.id);
  return id ? getEx(id) : items(p)[0];
}
export function getTemplate(id: string | undefined): Template | undefined {
  if (!id) return undefined;
  return useStore.getState().templates.find((t) => t.id === id) ?? BUILTIN_TEMPLATES.find((t) => t.id === id);
}
export function getProgram(id: string | undefined): Program | undefined {
  if (!id) return undefined;
  return useStore.getState().programs.find((p) => p.id === id) ?? BUILTIN_PROGRAMS.find((p) => p.id === id);
}
export const libraryCount = () => LIB.length;
