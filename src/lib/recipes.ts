import type { AiMeal, AiMealItem, Food, Lang, Macros, MealKey, MealPlan } from '../types';
import { BASE_FOODS } from '../data/foods';
import { RECIPES, type Recipe } from '../data/recipes';
import { MEALS, MEAL_SPLIT, foodName, r1, type PlanDay } from './nutrition';

const FOOD = new Map<string, Food>(BASE_FOODS.map((f) => [f.id, f]));
export const foodOf = (id: string) => FOOD.get(id)!;
export const recipeById = (id: string | undefined) => RECIPES.find((r) => r.id === id);

const ids = (s: string) => new Set(s.split(' ').map((x) => 'b_' + x));
const MEAT = ids('poulet_blanc poulet_cuisse dinde boeuf_5 boeuf_15 steak porc jambon agneau');
const FISH = ids('saumon thon cabillaud crevettes sardines maquereau tilapia');
const DAIRY = ids('lait_demi lait_ecreme lait_entier skyr fromage_blanc_0 fromage_blanc_3 yaourt yaourt_grec cottage emmental mozzarella feta beurre whey parmesan puree');
const PROTEIN = new Set([...MEAT, ...FISH, ...ids('oeuf blanc_oeuf tofu whey skyr fromage_blanc_0 cottage')]);
const STARCH = ids('riz_blanc riz_basmati pates semoule quinoa boulgour avoine pain_complet pdt patate_douce puree lentilles pois_chiches haricots_rouges galette_riz tortilla granola attieke alloco manioc banane compote miel raisins_secs');
const FAT = ids('huile_olive huile_tournesol beurre beurre_cacahuete amandes noix cajou avocat emmental parmesan mozzarella feta lait_coco chocolat_noir yaourt_grec');

/* ---------- Ce qu'on ne mange pas ---------- */
export type Exclude = 'viande' | 'poisson' | 'oeuf' | 'lait' | 'gluten' | 'noix';
export const EXCLUDES: { id: Exclude; fr: string; en: string; foods: Set<string> }[] = [
  { id: 'viande', fr: 'Viande', en: 'Meat', foods: MEAT },
  { id: 'poisson', fr: 'Poisson et crevettes', en: 'Fish and shrimp', foods: FISH },
  { id: 'oeuf', fr: 'Œufs', en: 'Eggs', foods: ids('oeuf blanc_oeuf') },
  { id: 'lait', fr: 'Produits laitiers', en: 'Dairy', foods: DAIRY },
  { id: 'gluten', fr: 'Gluten', en: 'Gluten', foods: ids('pates semoule boulgour avoine pain_complet tortilla granola sauce_soja') },
  { id: 'noix', fr: 'Arachides et noix', en: 'Peanuts and nuts', foods: ids('beurre_cacahuete amandes noix cajou granola') }
];
export const allowed = (r: Recipe, ex: string[]) => !EXCLUDES.some((e) => ex.includes(e.id) && r.ing.some(([f]) => e.foods.has(f)));
export const isVeggie = (r: Recipe) => allowed(r, ['viande', 'poisson']);

/* ---------- Calories et quantités ---------- */
const ZERO: Macros = { kcal: 0, p: 0, c: 0, f: 0 };
const add = (a: Macros, b: Macros, k = 1): Macros => ({ kcal: a.kcal + b.kcal * k, p: a.p + b.p * k, c: a.c + b.c * k, f: a.f + b.f * k });
export const macrosOf = (ing: [string, number][]) => ing.reduce((m, [f, g]) => add(m, foodOf(f).per100, g / 100), ZERO);

/** Quantité pratique à peser : œufs entiers, 5 g près au-delà de 20 g. */
const EGG = 55;
export function tidyG(food: string, g: number) {
  if (food === 'b_oeuf') return Math.max(1, Math.round(g / EGG)) * EGG;
  return g < 20 ? Math.max(1, Math.round(g)) : Math.round(g / 5) * 5;
}
export const toItems = (ing: [string, number][], lang: Lang): AiMealItem[] => ing.map(([f, g]) => {
  const food = foodOf(f);
  const m = add(ZERO, food.per100, g / 100);
  return { food: f, name: foodName(food, lang), g, kcal: Math.round(m.kcal), p: r1(m.p), c: r1(m.c), f: r1(m.f) };
});
export const scaled = (r: Recipe, k: number): [string, number][] => r.ing.map(([f, g]) => [f, tidyG(f, g * k)]);

type Group = 'prot' | 'starch' | 'fat' | 'rest';
const groupOf = (f: string): Group => (PROTEIN.has(f) ? 'prot' : STARCH.has(f) ? 'starch' : FAT.has(f) ? 'fat' : 'rest');
const cost = (m: Macros, t: Macros) =>
  3 * Math.abs(m.kcal - t.kcal) / t.kcal + 2 * Math.max(0, t.p - m.p) / t.p + Math.max(0, m.p - t.p) / t.p + 0.5 * Math.abs(m.c - t.c) / t.c + 0.6 * Math.abs(m.f - t.f) / t.f;

const A = [0.7, 0.85, 1, 1.15, 1.3, 1.5];
const B = [0.4, 0.55, 0.7, 0.85, 1, 1.15, 1.3, 1.5, 1.7];
const C = [0.3, 0.6, 1, 1.4];
/** Ajuste protéines, féculents et gras de plats déjà choisis pour coller à l'objectif. */
function fit(parts: { r: Recipe; k: number }[], t: Macros) {
  const g: Record<Group, Macros> = { prot: ZERO, starch: ZERO, fat: ZERO, rest: ZERO };
  for (const { r, k } of parts) for (const [f, q] of r.ing) { const x = groupOf(f); g[x] = add(g[x], foodOf(f).per100, (q * k) / 100); }
  let best = { a: 1, b: 1, c: 1, cost: Infinity };
  for (const a of A) for (const b of B) for (const c of C) {
    const v = cost(add(add(add(g.rest, g.prot, a), g.starch, b), g.fat, c), t) + 0.05 * (Math.abs(a - 1) + Math.abs(b - 1) + Math.abs(c - 1));
    if (v < best.cost) best = { a, b, c, cost: v };
  }
  return best;
}
const applyFit = (r: Recipe, k: number, s: { a: number; b: number; c: number }): [string, number][] =>
  r.ing.map(([f, g]) => { const x = groupOf(f); return [f, tidyG(f, g * k * (x === 'prot' ? s.a : x === 'starch' ? s.b : x === 'fat' ? s.c : 1))]; });

const KCAL = new Map(RECIPES.map((r) => [r.id, macrosOf(r.ing).kcal]));
const baseK = (r: Recipe, kcal: number) => Math.min(1.8, Math.max(0.6, kcal / KCAL.get(r.id)!));
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
export const mealFrom = (meal: MealKey, r: Recipe, ing: [string, number][], lang: Lang): AiMeal => ({ meal, name: lang === 'en' ? (r.name as { en: string }).en : (r.name as { fr: string }).fr, items: toItems(ing, lang), recipe: r.id });

/** Compose des menus à partir des recettes, sans réseau. Renvoie null si les exclusions ne laissent pas assez de choix. */
export function planFromRecipes(days: PlanDay[], exclude: string[], lang: Lang): MealPlan | null {
  const pool = Object.fromEntries(MEALS.map((m) => [m, RECIPES.filter((r) => r.meals.includes(m) && allowed(r, exclude))])) as Record<MealKey, Recipe[]>;
  if (!pool.petitdej.length || pool.dejeuner.length < 2) return null;
  const slots = MEALS.filter((m) => pool[m].length);
  const used = new Map<string, number>();
  const out = days.map((d) => {
    let best: { parts: { meal: MealKey; r: Recipe; k: number }[]; s: ReturnType<typeof fit>; v: number } | null = null;
    for (let n = 0; n < 160; n++) {
      const parts = slots.map((meal) => { const r = pick(pool[meal]); return { meal, r, k: baseK(r, d.t.kcal * MEAL_SPLIT[meal]) }; });
      if (new Set(parts.map((x) => x.r.id)).size < parts.length) continue;
      const s = fit(parts, d.t);
      const v = s.cost + parts.reduce((a, x) => a + 0.25 * (used.get(x.r.id) ?? 0), 0);
      if (!best || v < best.v) best = { parts, s, v };
    }
    const b = best!;
    b.parts.forEach((x) => used.set(x.r.id, (used.get(x.r.id) ?? 0) + 1));
    return { label: d.label, date: d.date, training: d.training, meals: b.parts.map((x) => mealFrom(x.meal, x.r, applyFit(x.r, x.k, b.s), lang)) };
  });
  return { createdAt: Date.now(), days: out, shopping: shoppingList(out.flatMap((d) => d.meals), lang), tips: [], source: 'recettes' };
}

/** Propose un autre plat pour ce repas, avec à peu près les mêmes calories et macros. */
export function swapMeal(old: AiMeal, avoid: string[], exclude: string[], lang: Lang): AiMeal | null {
  const t = old.items.reduce((m, i) => add(m, i), ZERO);
  const all = RECIPES.filter((r) => r.meals.includes(old.meal) && r.id !== old.recipe && allowed(r, exclude));
  const fresh = all.filter((r) => !avoid.includes(r.id));
  const ranked = (fresh.length ? fresh : all).map((r) => { const k = baseK(r, t.kcal); return { r, k, s: fit([{ r, k }], t) }; }).sort((a, b) => a.s.cost - b.s.cost).slice(0, 6);
  const x = ranked.length ? pick(ranked) : null;
  return x && mealFrom(old.meal, x.r, applyFit(x.r, x.k, x.s), lang);
}

/* ---------- Liste de courses ---------- */
/* On pèse cuit mais on achète cru : [facteur, nom FR, nom EN] */
const RAW: Record<string, [number, string, string]> = {
  riz_blanc: [0.37, 'Riz (cru)', 'Rice (dry)'], riz_basmati: [0.37, 'Riz basmati (cru)', 'Basmati rice (dry)'], pates: [0.43, 'Pâtes (crues)', 'Pasta (dry)'],
  semoule: [0.4, 'Semoule (crue)', 'Couscous (dry)'], quinoa: [0.36, 'Quinoa (cru)', 'Quinoa (dry)'], boulgour: [0.36, 'Boulgour (cru)', 'Bulgur (dry)'],
  lentilles: [0.4, 'Lentilles (sèches)', 'Lentils (dry)'], poulet_blanc: [1.35, 'Blanc de poulet (cru)', 'Chicken breast (raw)'], poulet_cuisse: [1.35, 'Cuisse de poulet sans peau (crue)', 'Skinless chicken thigh (raw)'],
  dinde: [1.35, 'Escalope de dinde (crue)', 'Turkey breast (raw)'], boeuf_5: [1.35, 'Bœuf haché 5 % (cru)', 'Lean beef mince 5% (raw)'], steak: [1.35, 'Steak de bœuf (cru)', 'Beef steak (raw)'],
  saumon: [1.2, 'Saumon (cru)', 'Salmon (raw)'], cabillaud: [1.25, 'Cabillaud (cru)', 'Cod (raw)'], maquereau: [1.2, 'Maquereau (cru)', 'Mackerel (raw)'], crevettes: [1.1, 'Crevettes', 'Shrimp'],
  pdt: [1.1, 'Pommes de terre', 'Potatoes'], patate_douce: [1.1, 'Patate douce', 'Sweet potato'], puree: [0.9, 'Pommes de terre (pour la purée)', 'Potatoes (for mash)'],
  brocoli: [1.1, 'Brocoli', 'Broccoli'], haricots_verts: [1.05, 'Haricots verts', 'Green beans'], epinards: [1.2, 'Épinards', 'Spinach'], courgette: [1.1, 'Courgette', 'Courgette'], aubergine: [1.2, 'Aubergine', 'Aubergine'],
  petits_pois: [1, 'Petits pois', 'Peas'], alloco: [1.4, 'Banane plantain', 'Plantain'], manioc: [1.1, 'Manioc', 'Cassava']
};
export function shoppingList(meals: AiMeal[], lang: Lang): string[] {
  const tot = new Map<string, { name: string; g: number }>();
  for (const i of meals.flatMap((m) => m.items)) {
    const raw = i.food ? RAW[i.food.slice(2)] : undefined;
    const key = i.food ?? i.name.trim().toLowerCase();
    const cur = tot.get(key) ?? { name: raw ? raw[lang === 'en' ? 2 : 1] : i.name.trim(), g: 0 };
    cur.g += i.g * (raw?.[0] ?? 1);
    tot.set(key, cur);
  }
  const n = (x: number) => (x >= 1000 ? `${(x / 1000).toLocaleString(lang === 'en' ? 'en-GB' : 'fr-FR', { maximumFractionDigits: 1 })} kg` : `${x < 20 ? Math.round(x) : Math.ceil(x / 10) * 10} g`);
  return [...tot].map(([k, v]) => (k === 'b_oeuf' ? `${v.name} : ${Math.round(v.g / EGG)}` : `${v.name} : ${n(v.g)}`)).sort((a, b) => a.localeCompare(b, lang));
}
