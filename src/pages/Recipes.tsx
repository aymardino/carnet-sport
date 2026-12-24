import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import type { MealKey } from '../types';
import { RECIPES } from '../data/recipes';
import { recipePhoto } from '../data/recipe-photos';
import { uid, useStore } from '../lib/store';
import { useL, fmtNum } from '../lib/i18n';
import { norm } from '../lib/exercises';
import { today } from '../lib/dates';
import { MEALS, MEAL_SPLIT, aiItemsToLogs, fmtKcal, foodName, mealLabel, mealNow, targetsFor } from '../lib/nutrition';
import { allowed, foodOf, isVeggie, macrosOf, recipeById, scaled, toItems } from '../lib/recipes';
import { Icon, TopBar, toast } from '../components/ui';
import { RecipeImg } from '../components/Nutri';

type Filter = 'tout' | 'petitdej' | 'plat' | 'collation' | 'afrique' | 'vege' | 'rapide';

export default function Recipes() {
  const { L, tx, lang } = useL();
  const nav = useNavigate();
  const [params, setParams] = useSearchParams();
  const f = (params.get('f') as Filter | null) ?? 'tout';
  const [q, setQ] = useState('');
  const exclude = useStore((s) => s.nutri?.exclude);
  const [showAll, setShowAll] = useState(false);
  const all = useMemo(() => RECIPES.map((r) => ({
    r, m: macrosOf(r.ing), hay: norm(`${tx(r.name)} ${r.ing.map(([x]) => foodName(foodOf(x), lang)).join(' ')}`)
  })), [lang]); // eslint-disable-line react-hooks/exhaustive-deps
  const words = norm(q).split(/\s+/).filter(Boolean);
  const match = all.filter(({ r, hay }) => words.every((w) => hay.includes(w)) && (
    f === 'tout' || (f === 'petitdej' && r.meals.includes('petitdej')) || (f === 'plat' && r.meals.includes('dejeuner')) || (f === 'collation' && r.meals.includes('collation'))
    || (f === 'afrique' && r.africa) || (f === 'vege' && isVeggie(r)) || (f === 'rapide' && r.min <= 15)));
  const list = showAll || !exclude?.length ? match : match.filter(({ r }) => allowed(r, exclude));
  const hidden = match.length - list.length;
  return (
    <div className="page no-nav">
      <TopBar title={L('Recettes', 'Recipes')} onBack={() => nav('/nutrition')} />
      <div className="search">
        <Icon name="search" size={18} />
        <input className="input" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={L('Un plat ou un ingrédient…', 'A dish or an ingredient…')} aria-label={L('Rechercher une recette', 'Search recipes')} />
      </div>
      <div className="chips">
        {([['tout', L('Tout', 'All')], ['petitdej', L('Petit-déjeuner', 'Breakfast')], ['plat', L('Plats', 'Mains')], ['collation', L('Collations', 'Snacks')], ['afrique', L('Afrique de l\'Ouest', 'West Africa')],
          ['rapide', L('15 min ou moins', '15 min or less')], ['vege', L('Sans viande ni poisson', 'No meat or fish')]] as [Filter, string][]).map(([k, l]) => (
          <button key={k} className={`chip ${f === k ? 'on' : ''}`} aria-pressed={f === k} onClick={() => setParams(k === 'tout' ? {} : { f: k }, { replace: true })}>{l}</button>
        ))}
      </div>
      <div className="recipes">
        {list.map(({ r, m }) => (
          <Link key={r.id} to={`/nutrition/recette/${r.id}`}>
            <RecipeImg id={r.id} height={118} />
            <p className="small" style={{ fontWeight: 600, marginTop: 8, lineHeight: 1.25 }}>{tx(r.name)}</p>
            <p className="xs muted num" style={{ marginTop: 2 }}>{fmtKcal(m.kcal, lang)} kcal, {Math.round(m.p)} g {L('de protéines', 'protein')}, {r.min} min</p>
          </Link>
        ))}
      </div>
      {!list.length && <p className="empty">{L('Aucune recette ne correspond.', 'No recipe matches.')}</p>}
      {hidden > 0 && <button className="btn ghost block" onClick={() => setShowAll(true)}>{L(`Voir aussi ${hidden} recette${hidden > 1 ? 's' : ''} avec des aliments que tu évites`, `Also show ${hidden} with foods you avoid`)}</button>}
      <p className="xs muted">{L('Photos d\'illustration de Wikimedia Commons, auteur et licence sur chaque fiche.', 'Illustrative photos from Wikimedia Commons, author and licence on each recipe.')}</p>
    </div>
  );
}

export function RecipeDetail() {
  const { id } = useParams();
  const { L, tx, lang } = useL();
  const nav = useNavigate();
  const [params] = useSearchParams();
  const addLogs = useStore((s) => s.addLogs);
  const r = recipeById(id);
  const now = mealNow();
  const [meal, setMeal] = useState<MealKey>((params.get('repas') as MealKey | null) ?? (r?.meals.includes(now) ? now : r?.meals[0] ?? now));
  const [k, setK] = useState(1);
  if (!r) return <div className="page no-nav"><TopBar title="?" /><p className="empty">{L('Recette introuvable.', 'Recipe not found.')}</p></div>;
  const items = toItems(scaled(r, k), lang);
  const m = items.reduce((a, i) => ({ kcal: a.kcal + i.kcal, p: a.p + i.p, c: a.c + i.c, f: a.f + i.f }), { kcal: 0, p: 0, c: 0, f: 0 });
  const t = targetsFor(new Date());
  const goal = t ? Math.round((t.kcal * MEAL_SPLIT[meal]) / 10) * 10 : null;
  const fitK = goal ? Math.min(2.5, Math.max(0.5, Math.round((goal / macrosOf(r.ing).kcal) * 20) / 20)) : null;
  const photo = recipePhoto(r.photo ?? r.id);
  const step = (d: number) => setK((x) => Math.min(4, Math.max(0.5, Math.round((x + d) * 4) / 4)));
  return (
    <div className="page no-nav" style={{ paddingBottom: 110 }}>
      <TopBar title={L('Recette', 'Recipe')} />
      <RecipeImg id={r.id} height={220} />
      {photo && <p className="xs muted" style={{ marginTop: -12 }}>{L('Photo d\'illustration', 'Illustrative photo')} : <a href={photo.page} target="_blank" rel="noreferrer" style={{ textDecoration: 'underline' }}>{photo.author}, {photo.license}, Wikimedia Commons</a></p>}
      <div>
        <h1 className="title-xl">{tx(r.name)}</h1>
        <p className="small muted" style={{ marginTop: 6 }}>{r.min} min, {r.meals.map((x) => mealLabel(x, lang).toLowerCase()).join(', ')}</p>
      </div>
      <div className="stats">
        {[['kcal', fmtKcal(m.kcal, lang)], [L('protéines', 'protein'), `${Math.round(m.p)} g`], [L('glucides', 'carbs'), `${Math.round(m.c)} g`], [L('lipides', 'fat'), `${Math.round(m.f)} g`]].map(([l, v]) => (
          <div key={l} className="stat"><div className="v" style={{ fontSize: 22 }}>{v}</div><div className="l">{l}</div></div>
        ))}
      </div>
      <section className="col">
        <div className="row between">
          <h2 className="h2">{L('Ingrédients', 'Ingredients')}</h2>
          <div className="stepper" style={{ minWidth: 150 }}>
            <button aria-label={L('Moins', 'Less')} onClick={() => step(-0.25)}>−</button>
            <span className="small num">{fmtNum(k, lang, 2)} {L(k >= 2 ? 'portions' : 'portion', k === 1 ? 'serving' : 'servings')}</span>
            <button aria-label={L('Plus', 'More')} onClick={() => step(0.25)}>+</button>
          </div>
        </div>
        {fitK && fitK !== k && <button className="linkish" onClick={() => setK(fitK)}>{L(`Ajuster à mon ${mealLabel(meal, lang).toLowerCase()} (${fmtKcal(goal!, lang)} kcal)`, `Fit to my ${mealLabel(meal, 'en').toLowerCase()} (${fmtKcal(goal!, 'en')} kcal)`)}</button>}
        <div className="list">
          {items.map((i) => <div key={i.food} className="line" style={{ minHeight: 44 }}><span className="grow">{i.name}</span><span className="num" style={{ fontWeight: 600 }}>{i.food === 'b_oeuf' ? `${Math.round(i.g / 55)}` : `${i.g} g`}</span></div>)}
        </div>
      </section>
      <section className="col">
        <h2 className="h2">{L('Préparation', 'Method')}</h2>
        <ol className="steps">{r.steps[lang === 'en' ? 'en' : 'fr'].map((s, i) => <li key={i}>{s}</li>)}</ol>
      </section>
      <section className="col">
        <h2 className="h3">{L('Ajouter à quel repas ?', 'Add to which meal?')}</h2>
        <div className="chips wrap">{MEALS.map((x) => <button key={x} className={`chip ${meal === x ? 'on' : ''}`} aria-pressed={meal === x} onClick={() => setMeal(x)}>{mealLabel(x, lang)}</button>)}</div>
      </section>
      <div className="sticky-bottom"><div>
        <button className="btn primary lg block" onClick={() => {
          addLogs(aiItemsToLogs(items, today(), meal, () => uid('f_')));
          toast(L(`Ajouté au journal : ${fmtKcal(m.kcal, lang)} kcal`, `Added to the diary: ${fmtKcal(m.kcal, 'en')} kcal`));
          nav('/nutrition');
        }}>{L('Ajouter au journal', 'Add to diary')}</button>
      </div></div>
    </div>
  );
}
