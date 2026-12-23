import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { NutriProfile } from '../types';
import { useStore } from '../lib/store';
import { useL, fmtNum } from '../lib/i18n';
import { PCT_PRESETS, PROT_DEFAULT, computeTargets, fmtKcal, refWeight, waterGoal } from '../lib/nutrition';
import { Icon, NumInput, TopBar, toast } from '../components/ui';

const RATES: Record<NutriProfile['goal'], { v: number; fr: string; en: string }[]> = {
  seche: [{ v: -0.5, fr: 'Douce (−0,5 %/sem)', en: 'Gentle (−0.5%/wk)' }, { v: -0.75, fr: 'Normale (−0,75 %/sem)', en: 'Normal (−0.75%/wk)' }, { v: -1, fr: 'Rapide (−1 %/sem)', en: 'Fast (−1%/wk)' }],
  maintien: [{ v: 0, fr: 'Maintien', en: 'Maintain' }],
  prise: [{ v: 0.25, fr: 'Propre (+0,25 %/sem)', en: 'Lean (+0.25%/wk)' }, { v: 0.5, fr: 'Rapide (+0,5 %/sem)', en: 'Fast (+0.5%/wk)' }]
};

export default function NutritionGoals() {
  const { L, lang } = useL();
  const nav = useNavigate();
  const saved = useStore((s) => s.nutri);
  const setNutri = useStore((s) => s.setNutri);
  const body = useStore((s) => s.body);
  const profile = useStore((s) => s.settings.profile);
  const target = useStore((s) => s.settings.targetKg);
  const lastKg = [...body].reverse().find((b) => b.kg)?.kg;
  const [n, setN] = useState<NutriProfile>(saved ?? {
    sexe: profile.sexe ?? 'homme', age: profile.age ?? 30, taille: profile.taille ?? 175, poids: lastKg ?? profile.poids ?? 80,
    activite: 3, goal: target && lastKg && target < lastKg ? 'seche' : 'maintien', rate: target && lastKg && target < lastKg ? -0.75 : 0,
    protKg: target && lastKg && target < lastKg ? PROT_DEFAULT.seche : PROT_DEFAULT.maintien, carbCycling: true, adjust: 0, prefs: '', macroMode: 'auto', autoAdjust: true
  });
  const up = (p: Partial<NutriProfile>) => setN((x) => ({ ...x, ...p }));
  const kg = saved ? refWeight(n, body) : n.poids;
  const t = computeTargets(n, kg);
  const tTrain = computeTargets(n, kg, { training: true, perWeek: 5, scheduled: true });
  const tRest = computeTargets(n, kg, { training: false, perWeek: 5, scheduled: true });
  const pctSum = (n.pct?.p ?? 0) + (n.pct?.c ?? 0) + (n.pct?.f ?? 0);
  const ACTS = [
    [L('Sédentaire', 'Sedentary'), L('bureau, peu de marche', 'desk job, little walking')],
    [L('Légèrement actif', 'Lightly active'), L('1 à 3 séances / sem.', '1–3 workouts / wk')],
    [L('Actif', 'Active'), L('3 à 5 séances / sem.', '3–5 workouts / wk')],
    [L('Très actif', 'Very active'), L('6-7 séances ou métier physique', '6–7 workouts or physical job')],
    [L('Extrêmement actif', 'Extremely active'), L('athlète, 2 séances / jour', 'athlete, twice a day')]
  ];
  const save = () => {
    setNutri({ ...n, adjust: saved && saved.goal === n.goal && saved.rate === n.rate && saved.kcalManual === n.kcalManual ? n.adjust : 0 });
    toast(L('Objectifs enregistrés', 'Targets saved'));
    nav('/nutrition', { replace: true });
  };
  return (
    <div className="page no-nav" style={{ paddingBottom: 110 }}>
      <TopBar title={L('Objectifs nutrition', 'Nutrition targets')} />
      <section className="card col" style={{ alignItems: 'center', textAlign: 'center' }}>
        <p className="tiny muted">{L('Ton objectif quotidien', 'Your daily target')}</p>
        <p className="display num" style={{ fontSize: 40 }}>{fmtKcal(t.kcal, lang)} <span className="h2 muted">kcal</span></p>
        <p className="small soft">{L('Protéines', 'Protein')} {t.p} g · {L('Glucides', 'Carbs')} {t.c} g · {L('Lipides', 'Fat')} {t.f} g</p>
        <p className="xs muted">{L(`Maintien estimé : ${fmtKcal(t.maint, lang)} kcal`, `Estimated maintenance: ${fmtKcal(t.maint, 'en')} kcal`)}{n.adjust ? L(` · ajustement du coach : ${n.adjust > 0 ? '+' : ''}${n.adjust} kcal`, ` · coach adjustment: ${n.adjust > 0 ? '+' : ''}${n.adjust} kcal`) : ''}</p>
        {n.carbCycling && (
          <p className="xs soft">{L(`Jour d'entraînement : ${fmtKcal(tTrain.kcal, lang)} kcal (${tTrain.c} g de glucides) · jour de repos : ${fmtKcal(tRest.kcal, lang)} kcal (${tRest.c} g)`,
            `Training day: ${fmtKcal(tTrain.kcal, 'en')} kcal (${tTrain.c} g carbs) · rest day: ${fmtKcal(tRest.kcal, 'en')} kcal (${tRest.c} g)`)}</p>
        )}
      </section>

      <div className="field"><span>{L('OBJECTIF', 'GOAL')}</span>
        <div className="seg">
          {([['seche', L('Sèche', 'Cut')], ['maintien', L('Maintien', 'Maintain')], ['prise', L('Prise de muscle', 'Bulk')]] as const).map(([k, l]) => (
            <button key={k} className={n.goal === k ? 'on' : ''} onClick={() => up({ goal: k, rate: RATES[k][Math.min(1, RATES[k].length - 1)].v, protKg: PROT_DEFAULT[k], adjust: 0 })}>{l}</button>
          ))}
        </div></div>
      {n.goal !== 'maintien' && (
        <div className="field"><span>{L('RYTHME', 'PACE')}</span>
          <div className="chips wrap">{RATES[n.goal].map((r) => <button key={r.v} className={`chip ${n.rate === r.v ? 'on' : ''}`} onClick={() => up({ rate: r.v })}>{lang === 'en' ? r.en : r.fr}</button>)}</div>
          <p className="xs muted">{L(`Soit environ ${fmtNum(Math.abs((n.rate / 100) * kg), lang, 2)} kg par semaine.`, `About ${fmtNum(Math.abs((n.rate / 100) * kg), 'en', 2)} kg per week.`)}</p>
        </div>
      )}
      <div className="grid2">
        <div className="field"><span>{L('SEXE', 'SEX')}</span>
          <div className="seg"><button className={n.sexe === 'homme' ? 'on' : ''} onClick={() => up({ sexe: 'homme' })}>{L('Homme', 'Male')}</button><button className={n.sexe === 'femme' ? 'on' : ''} onClick={() => up({ sexe: 'femme' })}>{L('Femme', 'Female')}</button></div></div>
        <label className="field"><span>{L('ÂGE', 'AGE')}</span><NumInput className="input" inputMode="numeric" value={n.age} onValue={(v) => up({ age: v ?? 0 })} /></label>
        <label className="field"><span>{L('TAILLE (CM)', 'HEIGHT (CM)')}</span><NumInput className="input" inputMode="numeric" value={n.taille} onValue={(v) => up({ taille: v ?? 0 })} /></label>
        <label className="field"><span>{L('POIDS (KG)', 'WEIGHT (KG)')}</span><NumInput className="input" inputMode="decimal" value={n.poids} onValue={(v) => up({ poids: v ?? 0 })} /></label>
      </div>
      {saved && <p className="xs muted" style={{ marginTop: -8 }}>{L(`Le calcul utilise ta moyenne de pesées (${fmtNum(kg, lang)} kg) dès que tu te pèses.`, `Calculations use your weigh-in average (${fmtNum(kg, 'en')} kg) once you weigh in.`)}</p>}
      <div className="field"><span>{L('ACTIVITÉ (SPORT COMPRIS)', 'ACTIVITY (INCLUDING TRAINING)')}</span>
        <div className="list">
          {ACTS.map(([a, b], i) => (
            <button key={i} className={`card link ${n.activite === i + 1 ? 'outline-accent' : ''}`} style={{ border: 0, textAlign: 'left', padding: 12 }} onClick={() => up({ activite: (i + 1) as NutriProfile['activite'] })}>
              <div className="grow"><p className="small" style={{ fontWeight: 600 }}>{a}</p><p className="xs muted">{b}</p></div>
              {n.activite === i + 1 && <Icon name="check" className="accent" />}
            </button>
          ))}
        </div></div>
      <div className="field"><span>{L('RÉPARTITION DES MACROS', 'MACRO SPLIT')}</span>
        <div className="seg">
          <button className={n.macroMode !== 'pct' ? 'on' : ''} onClick={() => up({ macroMode: 'auto' })}>{L('Auto (g/kg)', 'Auto (g/kg)')}</button>
          <button className={n.macroMode === 'pct' ? 'on' : ''} onClick={() => up({ macroMode: 'pct', pct: n.pct ?? { p: 30, c: 40, f: 30 } })}>{L('Pourcentages', 'Percentages')}</button>
        </div></div>
      {n.macroMode !== 'pct' ? (
        <div className="field"><span>{L('PROTÉINES PAR KG DE POIDS', 'PROTEIN PER KG OF BODYWEIGHT')}</span>
          <div className="chips wrap">{[1.4, 1.6, 1.8, 2, 2.2].map((v) => <button key={v} className={`chip ${n.protKg === v ? 'on' : ''}`} onClick={() => up({ protKg: v })}>{fmtNum(v, lang)} g</button>)}</div>
          <p className="xs muted">{n.goal === 'seche' ? L('En sèche, 2 à 2,2 g/kg aident à garder tes muscles malgré le déficit.', 'When cutting, 2–2.2 g/kg helps keep muscle despite the deficit.')
            : n.goal === 'prise' ? L('En prise de muscle, 1,6 à 2 g/kg suffisent : le surplus de calories fait le reste.', 'When bulking, 1.6–2 g/kg is enough: the calorie surplus does the rest.')
              : L('Pour te maintenir en t\'entraînant, 1,4 à 1,8 g/kg suffisent.', 'To maintain while training, 1.4–1.8 g/kg is enough.')}
            {' '}{L('Lipides : au moins 0,8 g/kg ; glucides : le reste.', 'Fat: at least 0.8 g/kg; carbs: the rest.')}</p>
        </div>
      ) : (
        <div className="field"><span>{L('% DES CALORIES', '% OF CALORIES')}</span>
          <div className="chips wrap">{PCT_PRESETS.map((pr) => (
            <button key={pr.id} className={`chip ${n.pct?.p === pr.p && n.pct?.c === pr.c && n.pct?.f === pr.f ? 'on' : ''}`} onClick={() => up({ pct: { p: pr.p, c: pr.c, f: pr.f } })}>{lang === 'en' ? pr.en : pr.fr} {pr.p}/{pr.c}/{pr.f}</button>
          ))}</div>
          <div className="grid3" style={{ gap: 8 }}>
            {([['p', L('Protéines', 'Protein'), 4], ['c', L('Glucides', 'Carbs'), 4], ['f', L('Lipides', 'Fat'), 9]] as const).map(([k, lab, per]) => (
              <label key={k} className="col tight">
                <span className="xs muted" style={{ fontWeight: 600 }}>{lab}</span>
                <div className="row" style={{ gap: 4 }}><NumInput className="input" inputMode="numeric" value={n.pct?.[k]} onValue={(v) => up({ pct: { ...(n.pct ?? { p: 30, c: 40, f: 30 }), [k]: v ?? 0 } })} aria-label={`${lab} %`} /><span className="small muted">%</span></div>
                <span className="xs muted num">≈ {Math.round(((t.kcal * (n.pct?.[k] ?? 0)) / 100) / per)} g</span>
              </label>
            ))}
          </div>
          {pctSum !== 100 && <p className="xs" style={{ color: 'var(--orange)' }}>{L(`Total : ${pctSum} %. Ajuste pour arriver à 100 % (le calcul se recale en attendant).`, `Total: ${pctSum}%. Adjust to reach 100% (the maths rescales meanwhile).`)}</p>}
          {t.p < 1.4 * kg && <p className="xs muted">{L(`Ça fait ${fmtNum(t.p / kg, lang)} g de protéines par kg : un peu bas si tu fais de la musculation (vise 1,6 g/kg ou plus).`, `That's ${fmtNum(t.p / kg, 'en')} g protein per kg: a bit low for lifting (aim for 1.6 g/kg or more).`)}</p>}
        </div>
      )}
      <label className="card switch"><span className="small"><b>{L('Glucides selon les séances', 'Carbs by training day')}</b><br /><span className="muted xs">{L('Plus les jours d\'entraînement, moins les jours de repos (même total sur la semaine).', 'More on training days, less on rest days (same weekly total).')}</span></span>
        <input type="checkbox" checked={n.carbCycling} onChange={(e) => up({ carbCycling: e.target.checked })} /></label>
      <label className="card switch"><span className="small"><b>{L('Ajustement automatique chaque lundi', 'Automatic adjustment every Monday')}</b><br /><span className="muted xs">{L('Le coach compare ta moyenne de pesées à ton rythme visé et propose ±120 kcal.', 'The coach compares your weigh-in average with your target pace and suggests ±120 kcal.')}</span></span>
        <input type="checkbox" checked={n.autoAdjust !== false} onChange={(e) => up({ autoAdjust: e.target.checked })} /></label>
      <div className="grid2">
        <label className="field"><span>{L('CALORIES FIXES (FACULTATIF)', 'FIXED CALORIES (OPTIONAL)')}</span><NumInput className="input" inputMode="numeric" value={n.kcalManual} onValue={(v) => up({ kcalManual: v || undefined })} placeholder={L('calcul auto', 'auto')} /></label>
        <label className="field"><span>{L('EAU PAR JOUR (L)', 'WATER PER DAY (L)')}</span><NumInput className="input" inputMode="decimal" value={n.waterMl ? n.waterMl / 1000 : undefined} onValue={(v) => up({ waterMl: v ? Math.round(v * 1000) : undefined })} placeholder={fmtNum(waterGoal(null, kg) / 1000, lang)} /></label>
      </div>
      {n.kcalManual ? <p className="xs muted" style={{ marginTop: -8 }}>{L('Tu as fixé tes calories (par exemple celles de ton coach) : elles remplacent le calcul. Les macros, les jours d\'entraînement et le coach hebdo s\'appliquent toujours.', 'You set your own calories (e.g. from your coach): they replace the calculation. Macros, training days and the weekly coach still apply.')}</p> : null}
      <label className="field"><span>{L('PRÉFÉRENCES ET CONTRAINTES (POUR LES MENUS IA)', 'PREFERENCES & RESTRICTIONS (FOR AI MENUS)')}</span>
        <textarea className="input" value={n.prefs} onChange={(e) => up({ prefs: e.target.value })} placeholder={L('Ex. : halal, pas de lactose, cuisine africaine, budget serré, 20 min max…', 'E.g. halal, lactose-free, African cuisine, tight budget, 20 min max…')} /></label>
      <p className="xs muted">{L('Estimation basée sur la formule de Mifflin-St Jeor. Ce n\'est pas un avis médical.', 'Estimate based on the Mifflin-St Jeor formula. This is not medical advice.')}</p>
      <div className="sticky-bottom"><div><button className="btn primary lg block" onClick={save}>{L('Enregistrer mes objectifs', 'Save my targets')}</button></div></div>
    </div>
  );
}
