import type { AiMealItem, BodyEntry, Food, FoodLog, Lang, Macros, MealKey, MealPlan, NutriProfile, PhaseKind } from '../types';
import { useStore } from './store';
import { getProgram } from './exercises';
import { phaseAt } from './training';
import { addDays, isoDate, mondayOf, parseIso, weekday } from './dates';
import { AiError, askClaude } from './ai';

/* ---------- Repas ---------- */
export const MEALS: MealKey[] = ['petitdej', 'dejeuner', 'diner', 'collation'];
export const MEAL_SPLIT: Record<MealKey, number> = { petitdej: 0.25, dejeuner: 0.35, diner: 0.3, collation: 0.1 };
export const mealLabel = (m: MealKey, lang: Lang) =>
  ({ petitdej: ['Petit-déjeuner', 'Breakfast'], dejeuner: ['Déjeuner', 'Lunch'], diner: ['Dîner', 'Dinner'], collation: ['Collations', 'Snacks'] }[m][lang === 'en' ? 1 : 0]);
export const MEAL_ICON: Record<MealKey, string> = { petitdej: 'coffee', dejeuner: 'plate', diner: 'moon', collation: 'apple' };

/** Repas par défaut selon l'heure */
export function mealNow(): MealKey {
  const h = new Date().getHours();
  return h < 11 ? 'petitdej' : h < 15 ? 'dejeuner' : h < 18 ? 'collation' : 'diner';
}

/* ---------- Calculs ---------- */
export const r1 = (x: number) => Math.round(x * 10) / 10;
export const scale = (per100: Macros, g: number): Macros => ({
  kcal: Math.round((per100.kcal * g) / 100), p: r1((per100.p * g) / 100), c: r1((per100.c * g) / 100), f: r1((per100.f * g) / 100),
  fib: per100.fib != null ? r1((per100.fib * g) / 100) : undefined
});
export function sum(logs: { m: Macros }[]): Macros {
  return logs.reduce((a, l) => ({ kcal: a.kcal + l.m.kcal, p: r1(a.p + l.m.p), c: r1(a.c + l.m.c), f: r1(a.f + l.m.f) }), { kcal: 0, p: 0, c: 0, f: 0 });
}
export const foodName = (f: { fr: string; en?: string }, lang: Lang) => (lang === 'en' ? f.en ?? f.fr : f.fr);

/** Poids de référence : moyenne des pesées des 7 derniers jours, sinon la dernière, sinon celle du profil. */
export function refWeight(n: NutriProfile, body: BodyEntry[], date = new Date()): number {
  const since = isoDate(addDays(date, -7));
  const recent = body.filter((b) => b.kg && b.date >= since && b.date <= isoDate(date));
  if (recent.length) return recent.reduce((a, b) => a + (b.kg ?? 0), 0) / recent.length;
  const last = [...body].reverse().find((b) => b.kg);
  return last?.kg ?? n.poids;
}

const ACT = [1.2, 1.375, 1.55, 1.725, 1.9];

export interface DayCtx { training: boolean; phase?: PhaseKind; perWeek: number; scheduled: boolean }

/** Le jour est-il un jour d'entraînement ? Phase du programme ? */
export function dayContext(date: Date): DayCtx {
  const s = useStore.getState();
  const program = getProgram(s.activeProgram?.id);
  const iso = isoDate(date);
  const didTrain = s.sessions.some((x) => isoDate(new Date(x.start)) === iso) || (s.active ? isoDate(new Date(s.active.start)) === iso : false);
  const scheduled = !!program?.days.some((d) => d.weekday);
  const planned = scheduled && !!program?.days.some((d) => d.weekday === weekday(date));
  const phase = phaseAt(program, s.activeProgram, date, s.settings.lang)?.kind;
  return { training: didTrain || planned, phase, perWeek: program?.perWeek ?? 4, scheduled };
}

export interface Targets extends Macros { maint: number; kind: 'train' | 'rest' | 'pause' | 'normal' }

export function computeTargets(n: NutriProfile, kg: number, ctx?: DayCtx): Targets {
  const bmr = 10 * kg + 6.25 * n.taille - 5 * n.age + (n.sexe === 'homme' ? 5 : -161);
  const maint = bmr * ACT[n.activite - 1];
  let delta = ((n.rate / 100) * kg * 7700) / 7;
  delta = Math.max(-0.25 * maint, Math.min(0.15 * maint, delta));
  const pause = ctx?.phase === 'pause' && n.goal === 'seche';
  const base = pause ? maint : maint + delta + n.adjust;
  const p = n.protKg * kg;
  const f = Math.max(0.8 * kg, (0.22 * base) / 9);
  let c = Math.max(50, (base - p * 4 - f * 9) / 4);
  let kind: Targets['kind'] = pause ? 'pause' : 'normal';
  if (n.carbCycling && ctx && !pause && ctx.phase !== 'decharge') {
    // même total sur la semaine : ce qu'on ajoute les jours d'entraînement est retiré les jours de repos (au plus −30 %)
    const T = Math.min(6, Math.max(1, ctx.perWeek));
    const down = Math.min(0.3, (0.2 * T) / (7 - T));
    const up = (down * (7 - T)) / T;
    if (ctx.training) { c *= 1 + up; kind = 'train'; }
    else { c = Math.max(50, c * (1 - down)); kind = 'rest'; }
  }
  const kcal = p * 4 + c * 4 + f * 9;
  return { kcal: Math.round(kcal / 10) * 10, p: Math.round(p), c: Math.round(c), f: Math.round(f), maint: Math.round(maint / 10) * 10, kind };
}

/** Objectifs du jour pour l'utilisateur (null si le suivi nutrition n'est pas configuré) */
export function targetsFor(date: Date): Targets | null {
  const s = useStore.getState();
  if (!s.nutri) return null;
  return computeTargets(s.nutri, refWeight(s.nutri, s.body, date), dayContext(date));
}

/* ---------- Coach hebdomadaire (selon la moyenne des pesées) ---------- */
export interface Review { status: 'wait' | 'ok' | 'down' | 'up' | 'done'; actual?: number; target: number; week: string }

export function weeklyReview(n: NutriProfile, body: BodyEntry[], today = new Date()): Review {
  const cur = mondayOf(today);
  const week = isoDate(cur);
  if (n.lastReview === week) return { status: 'done', target: n.rate, week };
  const avg = (start: Date) => {
    const a = isoDate(start);
    const b = isoDate(addDays(start, 7));
    const kgs = body.filter((x) => x.kg && x.date >= a && x.date < b).map((x) => x.kg!);
    return kgs.length >= 2 ? kgs.reduce((s, x) => s + x, 0) / kgs.length : null;
  };
  const w1 = avg(addDays(cur, -7));
  const w0 = avg(addDays(cur, -14));
  if (w1 == null || w0 == null) return { status: 'wait', target: n.rate, week };
  const actual = ((w1 - w0) / w0) * 100;
  let status: Review['status'] = 'ok';
  if (n.goal === 'seche') {
    if (actual > n.rate * 0.5) status = 'down';
    else if (actual < n.rate * 1.6 || actual < -1.2) status = 'up';
  } else if (n.goal === 'prise') {
    if (actual < 0.1) status = 'up';
    else if (actual > 0.5) status = 'down';
  } else if (actual < -0.3) status = 'up';
  else if (actual > 0.3) status = 'down';
  return { status, actual, target: n.rate, week };
}
export const REVIEW_STEP = 120;

/* ---------- Open Food Facts (base libre de produits avec code-barres) ---------- */
const OFF = 'https://world.openfoodfacts.org';
const OFF_FIELDS = 'code,product_name,product_name_fr,product_name_en,brands,nutriments,serving_quantity,image_front_small_url';

interface OffProduct {
  code?: string; product_name?: string; product_name_fr?: string; product_name_en?: string; brands?: string;
  serving_quantity?: number | string; image_front_small_url?: string; nutriments?: Record<string, number | string | undefined>;
}

function offToFood(p: OffProduct): Food | null {
  const n = p.nutriments ?? {};
  const num = (k: string) => { const v = Number(n[k]); return Number.isFinite(v) ? v : undefined; };
  let kcal = num('energy-kcal_100g');
  if (kcal == null && num('energy_100g') != null) kcal = num('energy_100g')! / 4.184;
  const name = p.product_name_fr || p.product_name || p.product_name_en;
  if (kcal == null || !name || !p.code) return null;
  const serving = Number(p.serving_quantity);
  return {
    id: 'off_' + p.code, fr: name, en: p.product_name_en || name, brand: p.brands?.split(',')[0]?.trim(), source: 'off', barcode: p.code,
    img: p.image_front_small_url,
    per100: { kcal: Math.round(kcal), p: r1(num('proteins_100g') ?? 0), c: r1(num('carbohydrates_100g') ?? 0), f: r1(num('fat_100g') ?? 0), fib: num('fiber_100g') },
    portion: Number.isFinite(serving) && serving > 0 ? { label: { fr: '1 portion', en: '1 serving' }, g: serving } : undefined
  };
}

export async function offByBarcode(code: string): Promise<Food | null> {
  const r = await fetch(`${OFF}/api/v2/product/${encodeURIComponent(code)}.json?fields=${OFF_FIELDS}`);
  if (!r.ok) return null;
  const d = await r.json();
  return d?.status === 1 && d.product ? offToFood({ code, ...d.product }) : null;
}

const offCache = new Map<string, Food[]>();
export async function offSearch(q: string, signal?: AbortSignal): Promise<Food[]> {
  const key = q.trim().toLowerCase();
  const hit = offCache.get(key);
  if (hit) return hit;
  const url = `${OFF}/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1&page_size=24&sort_by=unique_scans_n&fields=${OFF_FIELDS}`;
  const r = await fetch(url, { signal });
  if (!r.ok) throw new Error('off');
  const d = await r.json();
  const res = ((d?.products ?? []) as OffProduct[]).map(offToFood).filter((x): x is Food => !!x);
  offCache.set(key, res);
  return res;
}

/* ---------- IA : photo du repas ---------- */
function parseJson<T>(text: string): T {
  const a = text.indexOf('{');
  const b = text.lastIndexOf('}');
  if (a < 0 || b < a) throw new AiError('format');
  try { return JSON.parse(text.slice(a, b + 1)) as T; } catch { throw new AiError('format'); }
}
const clampN = (x: unknown, hi: number) => { const v = Number(x); return Number.isFinite(v) ? Math.min(hi, Math.max(0, v)) : 0; };
const cleanItem = (i: Partial<AiMealItem>): AiMealItem => ({
  name: String(i.name ?? '?').slice(0, 80), g: Math.round(clampN(i.g, 3000)), kcal: Math.round(clampN(i.kcal, 5000)),
  p: r1(clampN(i.p, 500)), c: r1(clampN(i.c, 800)), f: r1(clampN(i.f, 400))
});

export async function analyzePhoto(dataUrl: string, lang: Lang): Promise<{ items: AiMealItem[]; note: string }> {
  const [meta, data] = dataUrl.split(',');
  const media = meta.match(/data:(.*?);/)?.[1] ?? 'image/jpeg';
  const system = `Tu es diététicien. Tu estimes le contenu d'un repas à partir d'une photo, de façon réaliste (portions habituelles, huile de cuisson comprise).
Réponds UNIQUEMENT en JSON : {"items":[{"name":string,"g":number,"kcal":number,"p":number,"c":number,"f":number}],"note":string}
"g" = grammes estimés de l'aliment dans l'assiette ; kcal et macros (p = protéines, c = glucides, f = lipides, en grammes) pour CETTE quantité.
Noms et note en ${lang === 'en' ? 'anglais' : 'français'}. La note (1 phrase) signale les incertitudes. S'il n'y a pas de nourriture sur la photo, renvoie "items": [].`;
  const text = await askClaude(system, [
    { type: 'image', source: { type: 'base64', media_type: media, data } },
    { type: 'text', text: lang === 'en' ? 'Estimate this meal.' : 'Estime ce repas.' }
  ], 1500);
  const d = parseJson<{ items?: Partial<AiMealItem>[]; note?: string }>(text);
  return { items: (d.items ?? []).map(cleanItem).filter((i) => i.kcal > 0 || i.g > 0), note: String(d.note ?? '') };
}

/* ---------- IA : plan de repas ---------- */
export async function generateMealPlan(n: NutriProfile, train: Targets, rest: Targets, days: number, lang: Lang): Promise<MealPlan> {
  const system = `Tu es diététicien du sport. Tu crées des menus simples, appétissants, réalistes et économiques, avec des aliments faciles à trouver en supermarché.
Respecte strictement les préférences et contraintes alimentaires indiquées. Vise les objectifs à ±5 %.
Réponds UNIQUEMENT en JSON :
{"days":[{"label":string,"meals":[{"meal":"petitdej"|"dejeuner"|"diner"|"collation","name":string,"items":[{"name":string,"g":number,"kcal":number,"p":number,"c":number,"f":number}]}]}],
 "shopping":[string],"tips":[string]}
Quantités en grammes (aliments cuits si c'est ainsi qu'on les pèse d'habitude, et précise « cuit » dans le nom). 3 à 4 repas par jour. Liste de courses regroupée avec quantités totales. 2 à 4 conseils courts. Tout le texte en ${lang === 'en' ? 'anglais' : 'français'}.`;
  const prompt = `Profil : ${n.sexe}, ${n.age} ans, ${n.taille} cm, objectif ${n.goal}.
Jour d'entraînement : ${train.kcal} kcal, protéines ${train.p} g, glucides ${train.c} g, lipides ${train.f} g.
Jour de repos : ${rest.kcal} kcal, protéines ${rest.p} g, glucides ${rest.c} g, lipides ${rest.f} g.
Préférences et contraintes : ${n.prefs.trim() || 'aucune'}.
Nombre de jours : ${days}${days > 1 ? ` (alterne jours d'entraînement et de repos de façon réaliste, et indique-le dans "label", ex. « Lundi — entraînement »)` : ' (jour d\'entraînement)'}.`;
  const text = await askClaude(system, prompt, days > 1 ? 12000 : 4000);
  const d = parseJson<{ days?: { label?: string; meals?: { meal?: string; name?: string; items?: Partial<AiMealItem>[] }[] }[]; shopping?: string[]; tips?: string[] }>(text);
  const plan: MealPlan = {
    createdAt: Date.now(),
    days: (d.days ?? []).map((day) => ({
      label: String(day.label ?? ''),
      meals: (day.meals ?? []).map((m) => ({
        meal: (MEALS.includes(m.meal as MealKey) ? m.meal : 'collation') as MealKey,
        name: String(m.name ?? ''),
        items: (m.items ?? []).map(cleanItem)
      }))
    })).filter((x) => x.meals.length),
    shopping: (d.shopping ?? []).map(String).slice(0, 60),
    tips: (d.tips ?? []).map(String).slice(0, 6)
  };
  if (!plan.days.length) throw new AiError('format');
  return plan;
}

/** Transforme des éléments estimés (IA) en lignes du journal. */
export const aiItemsToLogs = (items: AiMealItem[], date: string, meal: MealKey, id: () => string): FoodLog[] =>
  items.map((i) => ({ id: id(), date, meal, name: i.name, g: i.g, m: { kcal: i.kcal, p: i.p, c: i.c, f: i.f }, source: 'ia' as const }));

export const fmtKcal = (n: number, lang: Lang) => Math.round(n).toLocaleString(lang === 'en' ? 'en-GB' : 'fr-FR');
export const dateFromIso = (s: string) => parseIso(s);
