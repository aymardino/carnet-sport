import type { AiMeal, AiMealItem, BodyEntry, Food, FoodLog, Lang, Macros, MealKey, NutriProfile, PhaseKind } from '../types';
import { useStore } from './store';
import { getProgram } from './exercises';
import { phaseAt, trainingPlanned } from './training';
import { addDays, isoDate, mondayOf, parseIso } from './dates';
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

/** Pesées regroupées par semaine (lundi → dimanche), de la plus ancienne à la plus récente. */
export function bodyWeeks(body: BodyEntry[]) {
  const map = new Map<string, { kgs: number[]; waist?: number }>();
  for (const b of body) {
    const k = isoDate(mondayOf(parseIso(b.date)));
    const w = map.get(k) ?? { kgs: [] };
    if (b.kg) w.kgs.push(b.kg);
    if (b.waist) w.waist = b.waist;
    map.set(k, w);
  }
  return [...map.keys()].sort().map((k) => {
    const w = map.get(k)!;
    return { k, waist: w.waist, n: w.kgs.length, avg: w.kgs.length ? w.kgs.reduce((a, b) => a + b, 0) / w.kgs.length : null };
  });
}

/** Le poids affiché partout : la moyenne de la dernière semaine pesée. */
export const lastWeight = (body: BodyEntry[]) => bodyWeeks(body).filter((w) => w.avg != null).pop();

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
  const planned = scheduled && !!program && trainingPlanned(program, s.sessions, date);
  const phase = phaseAt(program, s.activeProgram, date, s.settings.lang)?.kind;
  return { training: didTrain || planned, phase, perWeek: program?.perWeek ?? 4, scheduled };
}

export interface Targets extends Macros { maint: number; kind: 'train' | 'rest' | 'pause' | 'normal' }

/** Protéines conseillées (g par kg de poids) selon l'objectif */
export const PROT_DEFAULT: Record<NutriProfile['goal'], number> = { seche: 2, maintien: 1.6, prise: 1.8 };
export const PCT_PRESETS: { id: string; fr: string; en: string; p: number; c: number; f: number }[] = [
  { id: 'equilibre', fr: 'Équilibré', en: 'Balanced', p: 30, c: 40, f: 30 },
  { id: 'proteine', fr: 'Riche en protéines', en: 'High protein', p: 35, c: 40, f: 25 },
  { id: 'lowcarb', fr: 'Pauvre en glucides', en: 'Low carb', p: 35, c: 25, f: 40 },
  { id: 'endurance', fr: 'Endurance', en: 'Endurance', p: 20, c: 55, f: 25 }
];

export function computeTargets(n: NutriProfile, kg: number, ctx?: DayCtx): Targets {
  const bmr = 10 * kg + 6.25 * n.taille - 5 * n.age + (n.sexe === 'homme' ? 5 : -161);
  const maint = bmr * ACT[n.activite - 1];
  let delta = ((n.rate / 100) * kg * 7700) / 7;
  delta = Math.max(-0.25 * maint, Math.min(0.15 * maint, delta));
  const pause = ctx?.phase === 'pause' && n.goal === 'seche';
  const auto = n.kcalManual && n.kcalManual > 800 ? n.kcalManual : maint + delta;
  const base = pause ? maint : auto + (n.adjust ?? 0);
  let p: number, f: number, c: number;
  if (n.macroMode === 'pct' && n.pct) {
    const tot = n.pct.p + n.pct.c + n.pct.f || 100;
    p = (base * (n.pct.p / tot)) / 4;
    f = (base * (n.pct.f / tot)) / 9;
    c = (base * (n.pct.c / tot)) / 4;
  } else {
    p = n.protKg * kg;
    f = Math.max(0.8 * kg, (0.22 * base) / 9);
    c = Math.max(50, (base - p * 4 - f * 9) / 4);
  }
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

/** Objectif d'eau du jour (ml) */
export const waterGoal = (n: NutriProfile | null, kg: number) => n?.waterMl && n.waterMl >= 500 ? n.waterMl : Math.round((kg * 35) / 250) * 250;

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
const SAL = 'https://search.openfoodfacts.org/search';
const SAL_FIELDS = 'code,product_name,product_name_fr,product_name_en,brands,nutriments,serving_quantity,image_front_small_url';

/** Les réponses du moteur Search-a-licious ont un format un peu différent de l'API produit. */
function salToOff(h: Record<string, unknown>): OffProduct {
  const name = (v: unknown) => (typeof v === 'string' ? v : v && typeof v === 'object' ? String((v as Record<string, string>).fr ?? (v as Record<string, string>).main ?? Object.values(v as Record<string, string>)[0] ?? '') : undefined);
  const brands = Array.isArray(h.brands) ? (h.brands as string[]).map((b) => b.replace(/^[a-z]{2}:/, '').replace(/-/g, ' ')).join(', ') : (h.brands as string | undefined);
  return {
    code: String(h.code ?? ''), product_name: name(h.product_name), product_name_fr: name(h.product_name_fr), product_name_en: name(h.product_name_en),
    brands: brands ? brands.replace(/\b\w/g, (m) => m.toUpperCase()) : undefined,
    serving_quantity: h.serving_quantity as number | undefined, image_front_small_url: h.image_front_small_url as string | undefined,
    nutriments: (h.nutriments ?? {}) as OffProduct['nutriments']
  };
}

/** Recherche de produits du commerce : moteur Search-a-licious, puis l'ancienne recherche si besoin.
 *  À lancer seulement quand l'utilisateur valide (Open Food Facts limite à 10 recherches par minute). */
export async function offSearch(q: string, signal?: AbortSignal): Promise<Food[]> {
  const key = q.trim().toLowerCase();
  const hit = offCache.get(key);
  if (hit) return hit;
  let res: Food[] | null = null;
  try {
    const r = await fetch(`${SAL}?q=${encodeURIComponent(q)}&langs=fr,en&page_size=30&fields=${SAL_FIELDS}`, { signal });
    if (r.ok) {
      const d = await r.json();
      res = ((d?.hits ?? []) as Record<string, unknown>[]).map(salToOff).map(offToFood).filter((x): x is Food => !!x);
    }
  } catch (e) {
    if (signal?.aborted) throw e;
  }
  if (!res || !res.length) {
    const url = `${OFF}/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1&page_size=24&sort_by=unique_scans_n&fields=${OFF_FIELDS}`;
    const r = await fetch(url, { signal });
    if (!r.ok) throw new Error(r.status === 429 || r.status === 503 ? 'busy' : 'off');
    const d = await r.json();
    res = ((d?.products ?? []) as OffProduct[]).map(offToFood).filter((x): x is Food => !!x);
  }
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
  ], 6000);
  const d = parseJson<{ items?: Partial<AiMealItem>[]; note?: string }>(text);
  return { items: (d.items ?? []).map(cleanItem).filter((i) => i.kcal > 0 || i.g > 0), note: String(d.note ?? '') };
}

/* ---------- IA : plan de repas ---------- */
export interface PlanDay { date: string; label: string; training: boolean; t: Targets }

const MAIN = ['poulet', 'poisson blanc', 'bœuf maigre', 'œufs et légumineuses', 'thon ou saumon', 'dinde', 'crevettes ou tofu'];

/** Un jour de menu. photos : identifiants de recettes illustrées, le modèle indique la plus ressemblante. */
async function generateDay(n: NutriProfile, day: PlanDay, i: number, total: number, photos: string[], avoid: string[], lang: Lang): Promise<{ meals: AiMeal[]; tips: string[] }> {
  const system = `Tu es diététicien du sport. Tu crées des menus simples, appétissants, réalistes et économiques, avec des aliments faciles à trouver en supermarché.
Respecte strictement les préférences et contraintes alimentaires indiquées. Vise les objectifs du jour à ±5 %.
Réponds UNIQUEMENT en JSON compact, sur une ligne :
{"meals":[{"meal":"petitdej"|"dejeuner"|"diner"|"collation","name":string,"photo":string|null,"items":[{"name":string,"g":number,"kcal":number,"p":number,"c":number,"f":number}]}],"tips":[string]}
Exactement 4 repas (un de chaque type), 2 à 6 aliments par repas. Quantités en grammes, aliments cuits si c'est ainsi qu'on les pèse d'habitude, et précise « cuit » dans le nom. "photo" : l'identifiant de la liste fournie si c'est quasiment le même plat, sinon null. Un seul conseil court dans "tips". Tout le texte en ${lang === 'en' ? 'anglais' : 'français'}.`;
  const prompt = `Profil : ${n.sexe}, ${n.age} ans, ${n.taille} cm, objectif ${n.goal}.
Préférences et contraintes : ${n.prefs.trim() || 'aucune'}.${avoid.length ? `\nÀ exclure totalement : ${avoid.join(', ')}.` : ''}
Jour : ${day.label}, ${day.training ? 'ENTRAÎNEMENT' : 'REPOS'}. Objectif : ${day.t.kcal} kcal, protéines ${day.t.p} g, glucides ${day.t.c} g, lipides ${day.t.f} g.
${total > 1 ? `C'est le jour ${i + 1} sur ${total}, préparé séparément des autres. Pour varier la semaine, base le déjeuner sur : ${MAIN[i % 7]}, et le dîner sur : ${MAIN[(i + 3) % 7]} (si les contraintes le permettent, sinon choisis une alternative).` : ''}
Identifiants de photos : ${photos.join(', ')}.`;
  const d = parseJson<{ meals?: { meal?: string; name?: string; photo?: string | null; items?: Partial<AiMealItem>[] }[]; tips?: string[] }>(await askClaude(system, prompt, 8000));
  const meals = (d.meals ?? []).map((m) => ({
    meal: (MEALS.includes(m.meal as MealKey) ? m.meal : 'collation') as MealKey,
    name: String(m.name ?? ''),
    items: (m.items ?? []).map(cleanItem),
    recipe: m.photo && photos.includes(m.photo) ? m.photo : undefined
  })).filter((m) => m.items.length);
  if (!meals.length) throw new AiError('format');
  return { meals, tips: (d.tips ?? []).map(String).slice(0, 1) };
}

/** Menus par IA : une petite demande par jour, trois à la fois, avec un nouvel essai si l'une échoue.
 *  onDay est appelé dès qu'un jour est prêt ; les jours réussis sont gardés même si un autre échoue. */
export async function generateMealPlan(n: NutriProfile, days: PlanDay[], lang: Lang, photos: string[], avoid: string[],
  onDay: (i: number, r: { meals: AiMeal[]; tips: string[] }) => void): Promise<{ failed: number[]; error?: unknown }> {
  const queue = days.map((_, i) => i);
  const failed: number[] = [];
  let error: unknown;
  let fatal = false;
  const worker = async () => {
    for (let i = queue.shift(); i !== undefined; i = queue.shift()) {
      if (fatal) { failed.push(i); continue; }
      for (let attempt = 0; ; attempt++) {
        try { onDay(i, await generateDay(n, days[i], i, days.length, photos, avoid, lang)); break; } catch (e) {
          error = e;
          const code = e instanceof AiError ? e.code : 'api';
          if (['nokey', 'auth', 'credit'].includes(code)) { fatal = true; failed.push(i); break; }
          if (attempt >= 1) { failed.push(i); break; }
          await new Promise((r) => setTimeout(r, code === 'quota' ? 6000 : 1000));
        }
      }
    }
  };
  await Promise.all([worker(), worker(), worker()]);
  return { failed: failed.sort((a, b) => a - b), error: failed.length ? error : undefined };
}

/** Transforme des éléments estimés (IA) en lignes du journal. */
export const aiItemsToLogs = (items: AiMealItem[], date: string, meal: MealKey, id: () => string): FoodLog[] =>
  items.map((i) => ({ id: id(), date, meal, name: i.name, g: i.g, m: { kcal: i.kcal, p: i.p, c: i.c, f: i.f }, source: (i.food ? 'base' : 'ia') as FoodLog['source'], foodId: i.food }));

export const fmtKcal = (n: number, lang: Lang) => Math.round(n).toLocaleString(lang === 'en' ? 'en-GB' : 'fr-FR');
export const dateFromIso = (s: string) => parseIso(s);
