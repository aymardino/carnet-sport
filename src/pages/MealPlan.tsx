import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { uid, useStore } from '../lib/store';
import { useL } from '../lib/i18n';
import { addDays, fmtDay, fmtLong, isoDate, parseIso, today } from '../lib/dates';
import { getProgram } from '../lib/exercises';
import { AiError } from '../lib/ai';
import { aiItemsToLogs, computeTargets, dayContext, fmtKcal, generateMealPlan, mealLabel, refWeight, type PlanDay } from '../lib/nutrition';
import { Icon, TopBar, toast } from '../components/ui';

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
  const [days, setDays] = useState(1);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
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
        <TopBar title={L('Plan de repas IA', 'AI meal plan')} />
        <div className="empty">
          <p className="small">{L('Calcule d\'abord tes objectifs : le plan s\'appuie dessus.', 'Set your targets first: the plan is built on them.')}</p>
          <Link className="btn primary" to="/nutrition/objectifs">{L('Calculer mes objectifs', 'Set my targets')}</Link>
        </div>
      </div>
    );
  }

  const kg = refWeight(nutri, body);
  const perWeek = program?.perWeek ?? 4;
  const train = computeTargets(nutri, kg, { training: true, perWeek, scheduled: true });
  const rest = computeTargets(nutri, kg, { training: false, perWeek, scheduled: true });
  // les vrais jours à venir, avec entraînement ou repos selon ton programme (modifiable)
  const planDays: PlanDay[] = Array.from({ length: days }, (_, i) => {
    const d = addDays(new Date(), i);
    const iso = isoDate(d);
    const ctx = dayContext(d);
    const training = override[iso] ?? ctx.training;
    return { date: iso, label: fmtLong(d, lang), training, t: computeTargets(nutri, kg, { ...ctx, training, perWeek }) };
  });

  const generate = async () => {
    if (!apiKey) { setErr(L('Ajoute ta clé API Anthropic dans les Réglages pour utiliser l\'IA.', 'Add your Anthropic API key in Settings to use AI.')); return; }
    setErr(''); setBusy(true);
    const n = { ...nutri, prefs };
    if (prefs !== nutri.prefs) setNutri(n);
    try {
      const p = await generateMealPlan(n, planDays, lang);
      setPlan(p); setDay(0);
    } catch (e) {
      const c = e instanceof AiError ? e.code : 'api';
      setErr(c === 'network' ? L('Pas de connexion.', 'No connection.') : c === 'auth' ? L('Clé API refusée : vérifie-la dans les Réglages.', 'API key rejected: check it in Settings.') : L('La génération a échoué, réessaie.', 'Generation failed, try again.'));
    } finally { setBusy(false); }
  };

  const cur = plan?.days[day];
  const logDate = cur?.date && cur.date >= today() ? cur.date : today();
  const dayKcal = cur ? cur.meals.reduce((a, m) => a + m.items.reduce((b, i) => b + i.kcal, 0), 0) : 0;
  const dayP = cur ? cur.meals.reduce((a, m) => a + m.items.reduce((b, i) => b + i.p, 0), 0) : 0;

  return (
    <div className="page no-nav">
      <TopBar title={L('Plan de repas IA', 'AI meal plan')} />
      <section className="card col">
        <p className="small soft">{L(`Objectifs : ${fmtKcal(train.kcal, lang)} kcal les jours d'entraînement, ${fmtKcal(rest.kcal, lang)} kcal les jours de repos · ${train.p} g de protéines.`,
          `Targets: ${fmtKcal(train.kcal, 'en')} kcal on training days, ${fmtKcal(rest.kcal, 'en')} kcal on rest days · ${train.p} g protein.`)}</p>
        <label className="field"><span>{L('TES PRÉFÉRENCES', 'YOUR PREFERENCES')}</span>
          <textarea className="input" value={prefs} onChange={(e) => setPrefs(e.target.value)} placeholder={L('Ex. : halal, pas de poisson, cuisine ivoirienne, budget serré, je cuisine le dimanche…', 'E.g. halal, no fish, West African food, tight budget, I batch-cook on Sundays…')} /></label>
        <div className="seg">
          {[1, 3, 7].map((n) => <button key={n} className={days === n ? 'on' : ''} onClick={() => setDays(n)}>{n === 1 ? L('1 jour', '1 day') : L(`${n} jours`, `${n} days`)}</button>)}
        </div>
        <div className="col" style={{ gap: 6 }}>
          <p className="xs muted">{scheduled ? L(`D'après ton programme « ${program ? tx(program.name) : ''} ». Touche un jour pour le changer.`, `From your program “${program ? tx(program.name) : ''}”. Tap a day to change it.`) : L('Touche un jour pour indiquer si tu t\'entraînes.', 'Tap a day to mark it as a training day.')}</p>
          {planDays.map((d) => (
            <button key={d.date} className="row between card tight" style={{ border: 0, width: '100%', padding: '8px 12px' }} aria-pressed={d.training}
              onClick={() => setOverride((o) => ({ ...o, [d.date]: !d.training }))}>
              <span className="small" style={{ fontWeight: 600, textAlign: 'left' }}>{(() => { const x = fmtDay(parseIso(d.date), lang); return x.charAt(0).toUpperCase() + x.slice(1); })()}</span>
              <span className="row" style={{ gap: 8 }}>
                <span className="xs muted num" style={{ whiteSpace: 'nowrap' }}>{fmtKcal(d.t.kcal, lang)} kcal</span>
                <span className={`tag ${d.training ? 'accent' : ''}`}>{d.training ? L('Entraînement', 'Training') : L('Repos', 'Rest')}</span>
              </span>
            </button>
          ))}
        </div>
        <button className="btn primary lg block" disabled={busy} onClick={() => void generate()}>
          <Icon name="sparkle" size={18} />{busy ? L('Claude prépare tes menus…', 'Claude is planning your meals…') : plan ? L('Générer un nouveau plan', 'Generate a new plan') : L('Générer mon plan', 'Generate my plan')}
        </button>
        {busy && <p className="xs muted">{days > 1 ? L('Compte 30 à 60 secondes pour plusieurs jours.', 'Allow 30–60 seconds for several days.') : L('Environ 15 secondes.', 'About 15 seconds.')}</p>}
        {err && <p className="small" style={{ color: 'var(--red)' }}>{err}</p>}
      </section>

      {plan && cur && (
        <>
          {plan.days.length > 1 && (
            <div className="chips">{plan.days.map((d, i) => <button key={i} className={`chip ${day === i ? 'on' : ''}`} onClick={() => setDay(i)}>{d.label || L(`Jour ${i + 1}`, `Day ${i + 1}`)}</button>)}</div>
          )}
          <div className="row between"><h2 className="h2">{cur.label || L('Ton menu', 'Your menu')}{cur.training != null && <span className={`tag ${cur.training ? 'accent' : ''}`} style={{ marginLeft: 8, verticalAlign: 'middle' }}>{cur.training ? L('Entraînement', 'Training') : L('Repos', 'Rest')}</span>}</h2><span className="small muted num">{fmtKcal(dayKcal, lang)} kcal · P {Math.round(dayP)} g</span></div>
          <div className="list">
            {cur.meals.map((m, k) => {
              const kcal = m.items.reduce((a, i) => a + i.kcal, 0);
              return (
                <div key={k} className="card col" style={{ gap: 8 }}>
                  <div className="row between">
                    <div><p className="tiny muted">{mealLabel(m.meal, lang)}</p><p className="h3">{m.name}</p></div>
                    <span className="small num" style={{ fontWeight: 700 }}>{fmtKcal(kcal, lang)}</span>
                  </div>
                  {m.items.map((i, j) => <p key={j} className="xs soft">• {i.name} — {Math.round(i.g)} g <span className="muted">({fmtKcal(i.kcal, lang)} kcal)</span></p>)}
                  <button className="btn sm" onClick={() => {
                    addLogs(aiItemsToLogs(m.items, logDate, m.meal, () => uid('f_')));
                    toast(logDate === today() ? L(`Ajouté au journal du jour (${mealLabel(m.meal, lang).toLowerCase()})`, `Added to today's diary (${mealLabel(m.meal, 'en').toLowerCase()})`)
                      : L(`Ajouté au journal du ${fmtLong(parseIso(logDate), lang).toLowerCase()}`, `Added to the diary for ${fmtLong(parseIso(logDate), 'en')}`));
                  }}><Icon name="plus" size={16} />{logDate === today() ? L('Je mange ça aujourd\'hui', 'I\'m eating this today') : L('Ajouter au journal de ce jour', 'Add to that day\'s diary')}</button>
                </div>
              );
            })}
          </div>
          {plan.tips.length > 0 && (
            <section className="card col">
              <div className="row"><Icon name="sparkle" size={18} className="accent" /><span className="tiny muted">{L('Conseils', 'Tips')}</span></div>
              {plan.tips.map((t, i) => <p key={i} className="small soft">• {t}</p>)}
            </section>
          )}
          {plan.shopping.length > 0 && (
            <section className="card col">
              <button className="row between" style={{ background: 'none', border: 0, padding: 0, width: '100%' }} onClick={() => setShowShop((x) => !x)}>
                <span className="row"><Icon name="cart" size={18} className="accent" /><span className="h3">{L('Liste de courses', 'Shopping list')}</span></span>
                <Icon name={showShop ? 'up' : 'down'} size={18} />
              </button>
              {showShop && (
                <>
                  {plan.shopping.map((s, i) => <label key={i} className="row small" style={{ gap: 10 }}><input type="checkbox" /> <span>{s}</span></label>)}
                  <button className="btn sm" onClick={() => {
                    const text = plan.shopping.map((s) => `• ${s}`).join('\n');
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
