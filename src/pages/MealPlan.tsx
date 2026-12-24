import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { AiMeal } from '../types';
import { PHOTO_IDS } from '../data/recipe-photos';
import { uid, useStore } from '../lib/store';
import { useL } from '../lib/i18n';
import { addDays, fmtDay, fmtLong, isoDate, parseIso, today } from '../lib/dates';
import { getProgram } from '../lib/exercises';
import { aiErrorText } from '../lib/ai';
import { aiItemsToLogs, computeTargets, dayContext, fmtKcal, generateMealPlan, mealLabel, refWeight, type PlanDay } from '../lib/nutrition';
import { EXCLUDES, planFromRecipes, recipeById, shoppingList, swapMeal } from '../lib/recipes';
import { Icon, TopBar, toast } from '../components/ui';
import { RecipeImg } from '../components/Nutri';

const total = (ms: AiMeal[], k: 'kcal' | 'p') => ms.reduce((a, m) => a + m.items.reduce((b, i) => b + i[k], 0), 0);

export default function MealPlan() {
  const { L, lang, tx } = useL();
  const nav = useNavigate();
  const nutri = useStore((s) => s.nutri);
  const setNutri = useStore((s) => s.setNutri);
  const body = useStore((s) => s.body);
  const apiKey = useStore((s) => s.settings.apiKey);
  const plan = useStore((s) => s.mealPlan);
  const setPlan = useStore((s) => s.setMealPlan);
  const addLogs = useStore((s) => s.addLogs);
  const [mode, setMode] = useState<'recettes' | 'ia'>('recettes');
  const [days, setDays] = useState(3);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [err, setErr] = useState('');
  const [retry, setRetry] = useState<PlanDay[]>([]);
  const [day, setDay] = useState(0);
  const [showShop, setShowShop] = useState(false);
  const [prefs, setPrefs] = useState(nutri?.prefs ?? '');
  const [override, setOverride] = useState<Record<string, boolean>>({});
  const activeProgram = useStore((s) => s.activeProgram);
  useStore((s) => s.sessions);
  const program = getProgram(activeProgram?.id);
  const scheduled = !!program?.days.some((d) => d.weekday);

  if (!nutri) {
    return (
      <div className="page no-nav">
        <TopBar title={L('Plan de repas', 'Meal plan')} />
        <p className="soft">{L('Calcule d\'abord tes objectifs : le plan s\'appuie dessus.', 'Set your targets first: the plan is built on them.')}</p>
        <Link className="btn primary" to="/nutrition/objectifs">{L('Calculer mes objectifs', 'Set my targets')}</Link>
      </div>
    );
  }

  const kg = refWeight(nutri, body);
  const perWeek = program?.perWeek ?? 4;
  const exclude = nutri.exclude ?? [];
  const busy = !!progress;
  // les vrais jours à venir, avec entraînement ou repos selon ton programme (modifiable)
  const planDays: PlanDay[] = Array.from({ length: days }, (_, i) => {
    const d = addDays(new Date(), i);
    const iso = isoDate(d);
    const ctx = dayContext(d);
    const training = override[iso] ?? ctx.training;
    return { date: iso, label: fmtLong(d, lang), training, t: computeTargets(nutri, kg, { ...ctx, training, perWeek }) };
  });

  const fromRecipes = () => {
    setErr(''); setRetry([]);
    const p = planFromRecipes(planDays, exclude, lang);
    if (!p) { setErr(L('Trop d\'aliments exclus : il ne reste pas assez de recettes. Retire une exclusion.', 'Too many foods excluded: not enough recipes left. Remove an exclusion.')); return; }
    setPlan(p); setDay(0);
  };

  /** keep : jours déjà réussis à conserver (nouvel essai sur les seuls jours manquants). */
  const fromAi = async (list: PlanDay[], keep: boolean) => {
    if (!apiKey) { setErr(L('Ajoute ta clé API Anthropic dans les Réglages, ou utilise les recettes de l\'appli.', 'Add your Anthropic API key in Settings, or use the app\'s recipes.')); return; }
    setErr(''); setRetry([]); setProgress({ done: 0, total: list.length });
    const n = { ...nutri, prefs };
    if (prefs !== nutri.prefs) setNutri(n);
    let first = !keep;
    const avoid = EXCLUDES.filter((e) => exclude.includes(e.id)).map((e) => e.fr.toLowerCase());
    const res = await generateMealPlan(n, list, lang, PHOTO_IDS, avoid, (i, r) => {
      // chaque jour est enregistré dès qu'il arrive
      const cur = first ? null : useStore.getState().mealPlan;
      first = false;
      const all = [...(cur?.days ?? []).filter((d) => d.date !== list[i].date), { label: list[i].label, date: list[i].date, training: list[i].training, meals: r.meals }]
        .sort((a, b) => (a.date ?? '').localeCompare(b.date ?? ''));
      setPlan({ createdAt: Date.now(), days: all, source: 'ia', tips: [...new Set([...(cur?.tips ?? []), ...r.tips])].slice(0, 4), shopping: shoppingList(all.flatMap((d) => d.meals), lang) });
      setProgress((p) => p && { ...p, done: p.done + 1 });
    });
    setProgress(null);
    if (!keep) setDay(0);
    if (res.failed.length) {
      setRetry(res.failed.map((i) => list[i]));
      setErr(aiErrorText(res.error, L));
    }
  };

  const cur = plan?.days[Math.min(day, plan.days.length - 1)];
  const curI = plan ? Math.min(day, plan.days.length - 1) : 0;
  const logDate = cur?.date && cur.date >= today() ? cur.date : today();
  const replaceMeal = (k: number) => {
    if (!plan || !cur) return;
    const next = swapMeal(cur.meals[k], plan.days.flatMap((d) => d.meals.map((m) => m.recipe ?? '')), exclude, lang);
    if (!next) { toast(L('Pas d\'autre recette pour ce repas', 'No other recipe for this meal')); return; }
    const ds = plan.days.map((d, i) => (i === curI ? { ...d, meals: d.meals.map((m, j) => (j === k ? next : m)) } : d));
    setPlan({ ...plan, days: ds, shopping: shoppingList(ds.flatMap((d) => d.meals), lang) });
  };

  return (
    <div className="page no-nav">
      <TopBar title={L('Plan de repas', 'Meal plan')} />
      <section className="col" style={{ gap: 14 }}>
        <div className="seg">
          <button className={mode === 'recettes' ? 'on' : ''} aria-pressed={mode === 'recettes'} onClick={() => setMode('recettes')}>{L('Recettes de l\'appli', 'App recipes')}</button>
          <button className={mode === 'ia' ? 'on' : ''} aria-pressed={mode === 'ia'} onClick={() => setMode('ia')}>{L('Coach IA', 'AI coach')}</button>
        </div>
        <p className="small soft">{mode === 'recettes'
          ? L('L\'appli choisit des recettes et règle les quantités sur tes objectifs. C\'est immédiat, gratuit et sans connexion.', 'The app picks recipes and sets the quantities to your targets. Instant, free and offline.')
          : L('Le coach invente des menus selon tes envies. Il prépare chaque jour séparément et consomme ta clé API.', 'The coach makes up menus from your wishes. It prepares each day separately and uses your API key.')}</p>
        <div className="field"><span>{L('À éviter', 'Avoid')}</span>
          <div className="chips wrap">{EXCLUDES.map((e) => {
            const on = exclude.includes(e.id);
            return <button key={e.id} className={`chip ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => setNutri({ ...nutri, exclude: on ? exclude.filter((x) => x !== e.id) : [...exclude, e.id] })}>{lang === 'en' ? e.en : e.fr}</button>;
          })}</div></div>
        {mode === 'ia' && (
          <label className="field"><span>{L('Tes envies et contraintes', 'Your wishes and constraints')}</span>
            <textarea className="input" value={prefs} onChange={(e) => setPrefs(e.target.value)} placeholder={L('Ex. : halal, cuisine ivoirienne, budget serré, je cuisine le dimanche…', 'E.g. halal, West African food, tight budget, I batch-cook on Sundays…')} /></label>
        )}
        <div className="seg">
          {[1, 3, 7].map((n) => <button key={n} className={days === n ? 'on' : ''} aria-pressed={days === n} onClick={() => setDays(n)}>{n === 1 ? L('1 jour', '1 day') : L(`${n} jours`, `${n} days`)}</button>)}
        </div>
        <details>
          <summary className="row between" style={{ minHeight: 44 }}><span className="small">{L('Entraînement ou repos', 'Training or rest')} : <span className="muted">{L(`${planDays.filter((d) => d.training).length} sur ${days}`, `${planDays.filter((d) => d.training).length} of ${days}`)} {L('jours d\'entraînement', 'training days')}</span></span><Icon name="down" size={18} /></summary>
          <p className="xs muted">{scheduled ? L(`D'après ton programme « ${program ? tx(program.name) : ''} ». Touche un jour pour le changer.`, `From your program “${program ? tx(program.name) : ''}”. Tap a day to change it.`) : L('Touche un jour pour indiquer si tu t\'entraînes.', 'Tap a day to set whether you train.')}</p>
          <div className="list" style={{ marginTop: 8 }}>
            {planDays.map((d) => (
              <button key={d.date} className="line" aria-pressed={d.training} onClick={() => setOverride((o) => ({ ...o, [d.date]: !d.training }))}>
                <span className="small grow" style={{ fontWeight: 600 }}>{(() => { const x = fmtDay(parseIso(d.date), lang); return x.charAt(0).toUpperCase() + x.slice(1); })()}</span>
                <span className="xs muted num">{fmtKcal(d.t.kcal, lang)} kcal</span>
                <span className={`tag ${d.training ? 'accent' : 'plain'}`}>{d.training ? L('Entraînement', 'Training') : L('Repos', 'Rest')}</span>
              </button>
            ))}
          </div>
        </details>
        <button className="btn primary lg block" disabled={busy} onClick={() => (mode === 'recettes' ? fromRecipes() : void fromAi(planDays, false))}>
          {progress ? L(`Préparation : ${progress.done} jour${progress.done > 1 ? 's' : ''} sur ${progress.total}`, `Preparing: ${progress.done} of ${progress.total} days`)
            : plan ? L('Composer un nouveau plan', 'Make a new plan') : L('Composer mes menus', 'Make my menus')}
        </button>
        {progress && <div className="progress"><div style={{ width: `${Math.max(4, (100 * progress.done) / progress.total)}%` }} /></div>}
        {progress && <p className="xs muted">{L('Garde l\'appli ouverte. Les jours s\'affichent dès qu\'ils sont prêts.', 'Keep the app open. Days show up as soon as they are ready.')}</p>}
        {err && <p className="small" role="alert" style={{ color: 'var(--red)' }}>{err}</p>}
        {retry.length > 0 && !busy && <button className="btn block" onClick={() => void fromAi(retry, retry.length < days)}>{L(retry.length > 1 ? `Réessayer les ${retry.length} jours manquants` : 'Réessayer le jour manquant', retry.length > 1 ? `Retry the ${retry.length} missing days` : 'Retry the missing day')}</button>}
      </section>

      {plan && cur && (
        <>
          {plan.days.length > 1 && (
            <div className="chips">{plan.days.map((d, i) => <button key={d.date ?? i} className={`chip ${curI === i ? 'on' : ''}`} aria-pressed={curI === i} onClick={() => setDay(i)}>{d.date ? fmtDay(parseIso(d.date), lang) : d.label}</button>)}</div>
          )}
          <div>
            <h2 className="h2">{cur.label || L('Ton menu', 'Your menu')}</h2>
            <p className="small muted num" style={{ marginTop: 4 }}>{cur.training != null && `${cur.training ? L('Entraînement', 'Training') : L('Repos', 'Rest')}, `}{fmtKcal(total(cur.meals, 'kcal'), lang)} kcal, {Math.round(total(cur.meals, 'p'))} g {L('de protéines', 'protein')}</p>
          </div>
          <div className="list">
            {cur.meals.map((m, k) => {
              const known = !!m.items[0]?.food && !!recipeById(m.recipe);
              return (
                <div key={k} className="card col">
                  <div className="row top" style={{ gap: 12 }}>
                    <RecipeImg key={m.recipe} id={m.recipe} size={92} />
                    <div className="grow">
                      <p className="h3">{m.name}</p>
                      <p className="small muted num">{mealLabel(m.meal, lang)}, {fmtKcal(m.items.reduce((a, i) => a + i.kcal, 0), lang)} kcal</p>
                      {known && <Link to={`/nutrition/recette/${m.recipe}?repas=${m.meal}`} className="btn text tap">{L('Voir la recette', 'See the recipe')}</Link>}
                    </div>
                  </div>
                  <p className="small soft">{m.items.map((i) => (i.food === 'b_oeuf' ? `${Math.round(i.g / 55)} ${L(i.g > 55 ? 'œufs' : 'œuf', i.g > 55 ? 'eggs' : 'egg')}` : `${i.name.toLowerCase()} ${Math.round(i.g)} g`)).join(', ')}</p>
                  <div className="row">
                    <button className="btn sm" style={{ flex: 1.4 }} onClick={() => {
                      addLogs(aiItemsToLogs(m.items, logDate, m.meal, () => uid('f_')));
                      toast(logDate === today() ? L('Ajouté au journal du jour', 'Added to today\'s diary') : L(`Ajouté au journal du ${fmtLong(parseIso(logDate), lang).toLowerCase()}`, `Added to the diary for ${fmtLong(parseIso(logDate), 'en')}`));
                    }}>{logDate === today() ? L('Je mange ça aujourd\'hui', 'I\'m eating this today') : L('Ajouter à ce jour', 'Add to that day')}</button>
                    <button className="btn sm" style={{ flex: 1 }} disabled={busy} onClick={() => replaceMeal(k)}>{L('Autre plat', 'Other dish')}</button>
                  </div>
                </div>
              );
            })}
          </div>
          {plan.tips.length > 0 && (
            <section className="col">
              <h2 className="h2">{L('Conseils', 'Tips')}</h2>
              {plan.tips.map((t, i) => <p key={i} className="small soft">{t}</p>)}
            </section>
          )}
          {plan.shopping.length > 0 && (
            <section className="col">
              <button className="row between" style={{ background: 'none', border: 0, padding: 0, width: '100%' }} aria-expanded={showShop} onClick={() => setShowShop((x) => !x)}>
                <span className="h2">{L('Liste de courses', 'Shopping list')}</span>
                <Icon name={showShop ? 'up' : 'down'} size={18} />
              </button>
              {showShop && (
                <>
                  <p className="xs muted">{L(`Pour ${plan.days.length} jour${plan.days.length > 1 ? 's' : ''}. Épices, sel et condiments en plus.`, `For ${plan.days.length} day${plan.days.length > 1 ? 's' : ''}. Spices, salt and condiments not included.`)}</p>
                  <div className="list">{plan.shopping.map((s) => <label key={s} className="line" style={{ minHeight: 44 }}><input type="checkbox" style={{ width: 20, height: 20, accentColor: 'var(--accent)' }} /> <span>{s}</span></label>)}</div>
                  <button className="btn" onClick={() => {
                    const text = plan.shopping.map((s) => `- ${s}`).join('\n');
                    if (navigator.share) void navigator.share({ title: L('Liste de courses', 'Shopping list'), text }).catch(() => undefined);
                    else void navigator.clipboard?.writeText(text).then(() => toast(L('Liste copiée', 'List copied')));
                  }}><Icon name="share" size={16} />{L('Partager la liste', 'Share the list')}</button>
                </>
              )}
            </section>
          )}
          <button className="btn ghost block" onClick={() => nav('/nutrition')}>{L('Retour au journal', 'Back to the diary')}</button>
        </>
      )}
    </div>
  );
}
