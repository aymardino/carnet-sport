import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import type { Food, FoodLog, MealKey } from '../types';
import { uid, useStore } from '../lib/store';
import { useL, fmtNum } from '../lib/i18n';
import { addDays, fmtLong, isoDate, parseIso, today } from '../lib/dates';
import { MEALS, MEAL_ICON, MEAL_SPLIT, REVIEW_STEP, waterGoal, fmtKcal, mealLabel, refWeight, sum, targetsFor, weeklyReview } from '../lib/nutrition';
import { Icon, Sheet, toast } from '../components/ui';
import { KcalRing, MacroBars, QuantitySheet } from '../components/Nutri';
import { BASE_FOODS } from '../data/foods';

/** Reconstitue un « aliment » à partir d'une ligne du journal, pour la modifier. */
export const logToFood = (l: FoodLog): Food => ({
  id: l.foodId ?? 'log_' + l.id, fr: l.name, en: l.name, brand: l.brand, source: l.source,
  per100: { kcal: (l.m.kcal * 100) / (l.g || 1), p: (l.m.p * 100) / (l.g || 1), c: (l.m.c * 100) / (l.g || 1), f: (l.m.f * 100) / (l.g || 1) }
});

export function DayBadge({ kind }: { kind: string }) {
  const { L } = useL();
  if (kind === 'train') return <span className="tag accent"><Icon name="dumbbell" size={12} />{L('Jour d\'entraînement · + glucides', 'Training day · + carbs')}</span>;
  if (kind === 'rest') return <span className="tag">{L('Jour de repos · − glucides', 'Rest day · − carbs')}</span>;
  if (kind === 'pause') return <span className="tag orange">{L('Pause régime · calories de maintien', 'Diet break · maintenance calories')}</span>;
  return null;
}

export default function Nutrition() {
  const { L, lang } = useL();
  const [params, setParams] = useSearchParams();
  const date = params.get('d') ?? today();
  const d = parseIso(date);
  const nutri = useStore((s) => s.nutri);
  const setNutri = useStore((s) => s.setNutri);
  const body = useStore((s) => s.body);
  const logAll = useStore((s) => s.foodLog);
  const water = useStore((s) => s.water[date] ?? 0);
  const setWater = useStore((s) => s.setWater);
  const saveMeal = useStore((s) => s.saveMeal);
  useStore((s) => s.sessions);
  useStore((s) => s.activeProgram);
  const [editing, setEditing] = useState<FoodLog | null>(null);
  const [mealMenu, setMealMenu] = useState<MealKey | null>(null);

  const logs = useMemo(() => logAll.filter((l) => l.date === date), [logAll, date]);
  const eaten = sum(logs);
  const t = targetsFor(d);
  const isToday = date === today();
  const review = nutri && isToday && nutri.autoAdjust !== false ? weeklyReview(nutri, body) : null;
  const wGoal = waterGoal(nutri, nutri ? refWeight(nutri, body) : 70);
  const go = (n: number) => setParams({ d: isoDate(addDays(d, n)) }, { replace: true });

  return (
    <div className="page">
      <div className="row between">
        <h1 className="h1">{L('Nutrition', 'Nutrition')}</h1>
        <Link to="/nutrition/objectifs" className="icon-btn" aria-label={L('Objectifs', 'Goals')}><Icon name="gear" /></Link>
      </div>
      <div className="row between card tight">
        <button className="icon-btn sm" style={{ background: 'none' }} aria-label={L('Jour précédent', 'Previous day')} onClick={() => go(-1)}><Icon name="back" /></button>
        <button className="small" style={{ background: 'none', border: 0, fontWeight: 700 }} onClick={() => setParams({}, { replace: true })}>{isToday ? L('Aujourd\'hui', 'Today') : fmtLong(d, lang)}</button>
        <button className="icon-btn sm" style={{ background: 'none' }} aria-label={L('Jour suivant', 'Next day')} onClick={() => go(1)}><Icon name="next" /></button>
      </div>

      {!nutri && (
        <Link to="/nutrition/objectifs" className="banner accent">
          <Icon name="bolt" size={22} />
          <div className="grow"><p className="h3">{L('Calcule tes objectifs', 'Set your targets')}</p><p className="small">{L('Calories et macros adaptées à ton corps et à ta sèche, en 1 minute.', 'Calories and macros tailored to you, in 1 minute.')}</p></div>
          <Icon name="next" />
        </Link>
      )}

      <section className="card col" style={{ gap: 14 }}>
        <div className="row between" style={{ alignItems: 'center' }}>
          <div className="col tight" style={{ alignItems: 'center', width: 70 }}><span className="h2 num">{fmtKcal(eaten.kcal, lang)}</span><span className="xs muted">{L('mangées', 'eaten')}</span></div>
          {t ? <KcalRing eaten={eaten.kcal} target={t.kcal} /> : <div className="col tight" style={{ alignItems: 'center' }}><span className="display" style={{ fontSize: 34 }}>{fmtKcal(eaten.kcal, lang)}</span><span className="small muted">kcal</span></div>}
          <div className="col tight" style={{ alignItems: 'center', width: 70 }}><span className="h2 num">{t ? fmtKcal(t.kcal, lang) : '—'}</span><span className="xs muted">{L('objectif', 'target')}</span></div>
        </div>
        {t && <div className="row" style={{ justifyContent: 'center', marginTop: -6 }}><DayBadge kind={t.kind} /></div>}
        {t ? <MacroBars eaten={eaten} target={t} /> : (
          <p className="small muted" style={{ textAlign: 'center' }}>{L(`Protéines ${eaten.p} g · Glucides ${eaten.c} g · Lipides ${eaten.f} g`, `Protein ${eaten.p} g · Carbs ${eaten.c} g · Fat ${eaten.f} g`)}</p>
        )}
      </section>

      {review && nutri && (review.status === 'down' || review.status === 'up' || review.status === 'ok') && (
        <section className="card col" aria-label={L('Coach nutrition', 'Nutrition coach')}>
          <div className="row"><Icon name="sparkle" size={18} className="accent" /><p className="tiny muted">{L('Coach nutrition · bilan de la semaine', 'Nutrition coach · weekly check-in')}</p></div>
          <p className="small">
            {L(`Ta moyenne a bougé de ${fmtNum(review.actual ?? 0, lang, 2)} % la semaine dernière (objectif ${fmtNum(review.target, lang, 2)} %/sem). `,
              `Your average moved ${fmtNum(review.actual ?? 0, 'en', 2)}% last week (target ${fmtNum(review.target, 'en', 2)}%/wk). `)}
            {review.status === 'ok' ? L('Rythme parfait : on garde tes calories.', 'Perfect pace: keep your calories.')
              : review.status === 'down' ? L(`Je te propose −${REVIEW_STEP} kcal par jour.`, `I suggest −${REVIEW_STEP} kcal per day.`)
                : L(`Ça descend vite : je te propose +${REVIEW_STEP} kcal par jour pour protéger tes muscles.`, `That's fast: I suggest +${REVIEW_STEP} kcal per day to protect your muscle.`)}
          </p>
          <div className="row">
            {review.status !== 'ok' && <button className="btn sm primary" style={{ flex: 1 }} onClick={() => {
              setNutri({ ...nutri, adjust: nutri.adjust + (review.status === 'down' ? -REVIEW_STEP : REVIEW_STEP), lastReview: review.week });
              toast(L('Objectif ajusté', 'Target adjusted'));
            }}>{L('Appliquer', 'Apply')}</button>}
            <button className="btn sm" style={{ flex: 1 }} onClick={() => setNutri({ ...nutri, lastReview: review.week })}>{review.status === 'ok' ? L('Compris', 'Got it') : L('Pas cette semaine', 'Not this week')}</button>
          </div>
        </section>
      )}
      {review?.status === 'wait' && <p className="xs muted">{L('Pèse-toi au moins 2 fois par semaine : le coach ajustera tes calories chaque lundi selon ta moyenne.', 'Weigh in at least twice a week: the coach adjusts your calories every Monday from your average.')}</p>}

      <section className="list">
        {MEALS.map((meal) => {
          const items = logs.filter((l) => l.meal === meal);
          const k = sum(items).kcal;
          const goal = t ? Math.round((t.kcal * MEAL_SPLIT[meal]) / 10) * 10 : null;
          return (
            <div key={meal} className="card col" style={{ gap: 10 }}>
              <div className="row">
                <span className="icon-btn" style={{ background: 'var(--card2)', color: 'var(--accent)' }}><Icon name={MEAL_ICON[meal]} size={20} /></span>
                <button className="grow" style={{ background: 'none', border: 0, padding: 0, textAlign: 'left' }} onClick={() => setMealMenu(meal)}>
                  <p className="h3">{mealLabel(meal, lang)}</p>
                  <p className="xs muted num">{fmtKcal(k, lang)}{goal ? ` / ${fmtKcal(goal, lang)}` : ''} kcal</p>
                </button>
                <Link to={`/nutrition/ajouter?repas=${meal}&d=${date}`} className="icon-btn" style={{ background: 'var(--accent)', color: 'var(--on-accent)' }} aria-label={L(`Ajouter un aliment : ${mealLabel(meal, lang)}`, `Add food: ${mealLabel(meal, lang)}`)}><Icon name="plus" stroke={2.6} /></Link>
              </div>
              {items.map((l) => (
                <button key={l.id} className="row between small" style={{ background: 'none', border: 0, padding: '2px 0', textAlign: 'left' }} onClick={() => setEditing(l)}>
                  <span className="grow ellipsis">{l.name}{l.brand ? <span className="muted"> · {l.brand}</span> : null}<span className="muted"> · {Math.round(l.g)} g</span>{l.source === 'ia' && <span className="tag cyan" style={{ marginLeft: 6 }}>{L('IA', 'AI')}</span>}</span>
                  <span className="num muted" style={{ flex: 'none' }}>{fmtKcal(l.m.kcal, lang)}</span>
                </button>
              ))}
            </div>
          );
        })}
      </section>

      <section className="card col">
        <div className="row between">
          <div className="row"><Icon name="drop" size={20} className="accent" /><span className="h3">{L('Eau', 'Water')}</span></div>
          <span className="small muted num">{fmtNum(water / 1000, lang, 2)} / {fmtNum(wGoal / 1000, lang, 1)} L</span>
        </div>
        <div className="progress"><div style={{ width: `${Math.min(100, (100 * water) / wGoal)}%`, background: 'var(--cyan)' }} /></div>
        <div className="row">
          <button className="btn sm" style={{ flex: 1 }} onClick={() => setWater(date, water - 250)} disabled={!water}>− 250 ml</button>
          <button className="btn sm primary" style={{ flex: 1 }} onClick={() => setWater(date, water + 250)}>+ {L('1 verre (250 ml)', '1 glass (250 ml)')}</button>
        </div>
      </section>

      <div className="grid2">
        <Link to="/nutrition/plan" className="card col tight"><Icon name="sparkle" className="accent" /><span className="small" style={{ fontWeight: 600 }}>{L('Plan de repas IA', 'AI meal plan')}</span><span className="xs muted">{L('Menus + liste de courses', 'Menus + shopping list')}</span></Link>
        <Link to="/nutrition/objectifs" className="card col tight"><Icon name="bolt" className="accent" /><span className="small" style={{ fontWeight: 600 }}>{L('Mes objectifs', 'My targets')}</span><span className="xs muted">{t ? `${fmtKcal(t.kcal, lang)} kcal · P ${t.p} g` : L('À configurer', 'Not set')}</span></Link>
      </div>

      {editing && <QuantitySheet food={(editing.foodId && (useStore.getState().foods.find((f) => f.id === editing.foodId) ?? BASE_FOODS.find((f) => f.id === editing.foodId))) || logToFood(editing)} meal={editing.meal} date={date} edit={editing} onClose={() => setEditing(null)} />}
      {mealMenu && (
        <Sheet onClose={() => setMealMenu(null)}>
          <h2 className="h2">{mealLabel(mealMenu, lang)}</h2>
          <button className="btn lg block" disabled={!logs.some((l) => l.meal === mealMenu)} onClick={() => {
            const name = window.prompt(L('Nom du repas (ex. : Mon petit-déj habituel)', 'Meal name (e.g. My usual breakfast)'), mealLabel(mealMenu, lang));
            if (!name) return;
            saveMeal({ id: uid('m_'), name, items: logs.filter((l) => l.meal === mealMenu).map(({ id: _i, date: _d, meal: _m, ...rest }) => { void _i; void _d; void _m; return rest; }) });
            toast(L('Repas enregistré : retrouve-le dans « Mes repas »', 'Meal saved: find it under “My meals”'));
            setMealMenu(null);
          }}><Icon name="star" size={18} />{L('Enregistrer ce repas', 'Save this meal')}</button>
          <button className="btn lg block" onClick={() => {
            const y = isoDate(addDays(d, -1));
            const prev = logAll.filter((l) => l.date === y && l.meal === mealMenu);
            if (!prev.length) { toast(L('Rien la veille pour ce repas', 'Nothing logged yesterday for this meal')); return; }
            useStore.getState().addLogs(prev.map((l) => ({ ...l, id: uid('f_'), date })));
            toast(L('Copié depuis la veille', 'Copied from the day before'));
            setMealMenu(null);
          }}><Icon name="copy" size={18} />{L('Copier le repas de la veille', 'Copy yesterday\'s meal')}</button>
        </Sheet>
      )}
    </div>
  );
}
