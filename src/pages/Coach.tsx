import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { Goal, Program, Template } from '../types';
import { useStore } from '../lib/store';
import { useL, fmtNum } from '../lib/i18n';
import { lastWeight } from '../lib/nutrition';
import { exName, getEx, useAllExercises } from '../lib/exercises';
import { aiErrorText, generateProgram, type CoachForm } from '../lib/ai';
import { EQUIPMENT, GOALS, LEVELS, PLACES, WEEKDAYS } from '../lib/labels';
import { isoDate, mondayOf } from '../lib/dates';
import { itemTarget } from './TemplateDetail';
import { Icon, NumInput, TopBar, toast } from '../components/ui';
import { Thumb } from '../components/Media';

const EQ_BY_PLACE: Record<CoachForm['place'], string[]> = {
  salle: ['barre', 'halteres', 'poulie', 'machine', 'barre_ez', 'kettlebell'],
  maison: ['halteres', 'elastique'],
  exterieur: ['pdc']
};

export default function Coach() {
  const { L, tx, lang } = useL();
  const nav = useNavigate();
  const all = useAllExercises();
  const settings = useStore((s) => s.settings);
  const setSettings = useStore((s) => s.setSettings);
  const saveTemplate = useStore((s) => s.saveTemplate);
  const saveProgram = useStore((s) => s.saveProgram);
  const setActive = useStore((s) => s.setActiveProgram);
  const pr = settings.profile;
  // déjà donné dans Nutrition ou en se pesant : on ne le redemande pas
  const nutri = useStore((s) => s.nutri);
  const body = useStore((s) => s.body);
  const weighed = Math.round((lastWeight(body)?.avg ?? 0) * 10) / 10;
  const [f, setF] = useState<CoachForm>({
    sexe: pr.sexe || nutri?.sexe || '', age: nutri?.age || pr.age || 0, taille: nutri?.taille || pr.taille || 0, poids: weighed || nutri?.poids || pr.poids || 0, cible: settings.targetKg,
    goal: nutri?.goal === 'seche' ? 'seche' : 'masse', level: 2, perWeek: 4, duration: 60, place: 'salle', equipment: EQ_BY_PLACE.salle, focus: '', limits: '', cardio: false
  });
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ program: Program; templates: Template[] } | null>(null);
  const [err, setErr] = useState('');
  const [editMe, setEditMe] = useState(!(f.sexe && f.age && f.taille && f.poids));
  const up = (p: Partial<CoachForm>) => setF((x) => ({ ...x, ...p }));

  const run = async () => {
    setErr('');
    setBusy(true);
    setSettings({ profile: { ...useStore.getState().settings.profile, sexe: f.sexe || undefined, age: f.age || undefined, taille: f.taille || undefined, poids: f.poids || undefined } });
    try {
      setResult(await generateProgram(f, all, lang));
    } catch (e) {
      setErr(aiErrorText(e, L));
    } finally {
      setBusy(false);
    }
  };

  const keep = (activate: boolean) => {
    if (!result) return;
    result.templates.forEach(saveTemplate);
    saveProgram(result.program);
    if (activate) setActive({ id: result.program.id, start: isoDate(mondayOf(new Date())) });
    toast(L('Programme enregistré', 'Program saved'));
    nav(`/programme/${result.program.id}`, { replace: true });
  };

  if (result) {
    const p = result.program;
    return (
      <div className="page no-nav" style={{ paddingBottom: 150 }}>
        <TopBar title={L('Ton programme', 'Your program')} onBack={() => setResult(null)} />
        <section className="card col">
                    <h1 className="display" style={{ fontSize: 24 }}>{tx(p.name)}</h1>
          <p className="small soft">{tx(p.desc)}</p>
          <p className="xs muted">{L('Composé par le coach IA', 'Built by the AI coach')}, {p.perWeek} {L('séances / semaine', 'sessions / week')}{p.cycle ? ` · ${p.cycle.reduce((n, c) => n + c.weeks, 0)} ${L('semaines', 'weeks')}` : ''}</p>
        </section>
        {result.templates.map((t, i) => (
          <section key={t.id} className="card col">
            <div className="row between"><h2 className="h3">{tx(t.name)}</h2><span className="xs muted">{p.days[i]?.weekday ? tx(WEEKDAYS[p.days[i].weekday! - 1]) : ''} · ~{t.duration} min</span></div>
            {t.items.map((it, k) => {
              const ex = getEx(it.ex);
              return (
                <div key={k} className="row" style={{ gap: 10 }}>
                  <Thumb ex={ex} size={44} />
                  <div className="grow"><p className="small clamp2" style={{ fontWeight: 600 }}>{exName(ex, lang)}</p><p className="xs muted">{itemTarget(it, L)}</p></div>
                </div>
              );
            })}
          </section>
        ))}
        {p.tips && p.tips.length > 0 && (
          <section className="card col"><h2 className="h3">{L('Conseils du coach', 'Coach tips')}</h2>
            <ul className="small soft" style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 6 }}>{p.tips.map((x, i) => <li key={i}>{tx(x)}</li>)}</ul></section>
        )}
        <div className="sticky-bottom"><div className="col" style={{ gap: 8 }}>
          <button className="btn primary lg block" onClick={() => keep(true)}>{L('Enregistrer et commencer cette semaine', 'Save and start this week')}</button>
          <div className="row">
            <button className="btn" style={{ flex: 1 }} onClick={() => keep(false)}>{L('Enregistrer', 'Save')}</button>
            <button className="btn" style={{ flex: 1 }} onClick={run} disabled={busy}>{busy ? '…' : L('Refaire', 'Try again')}</button>
          </div>
        </div></div>
      </div>
    );
  }

  return (
    <div className="page no-nav" style={{ paddingBottom: 110 }}>
      <TopBar title={L('Coach IA', 'AI coach')} />
      <p className="soft">{L('Le coach compose un programme complet avec les exercices de l\'appli : phases, échauffements et progression. Réponds à ce qui te concerne, le reste est facultatif.', 'The coach builds a complete program from the app\'s exercises: phases, warm-ups and progression. Answer what applies to you, the rest is optional.')}</p>
      {!settings.apiKey && (
        <div className="banner warn small"><Icon name="gear" size={20} /><span className="grow">{L('Il faut une clé API Anthropic.', 'An Anthropic API key is required.')}</span><Link to="/reglages/coach" className="btn sm">{L('Réglages', 'Settings')}</Link></div>
      )}

      <div className="field"><span>{L('Objectif', 'Goal')}</span>
        <div className="chips wrap">{(Object.keys(GOALS) as Goal[]).map((g) => <button key={g} className={`chip ${f.goal === g ? 'on' : ''}`} onClick={() => up({ goal: g })}>{tx(GOALS[g])}</button>)}</div></div>
      {!editMe ? (
        <div className="row between">
          <p>{f.sexe === 'homme' ? L('Homme', 'Male') : L('Femme', 'Female')}, {f.age} {L('ans', 'years old')}, {f.taille} cm, {fmtNum(f.poids, lang)} kg</p>
          <button className="btn text tap" onClick={() => setEditMe(true)}>{L('Modifier', 'Edit')}</button>
        </div>
      ) : (
        <div className="grid2">
          <div className="field"><span>{L('Sexe', 'Sex')}</span>
            <select className="input" value={f.sexe} onChange={(e) => up({ sexe: e.target.value as CoachForm['sexe'] })}>
              <option value="">—</option><option value="homme">{L('Homme', 'Male')}</option><option value="femme">{L('Femme', 'Female')}</option>
            </select></div>
          <label className="field"><span>{L('Âge', 'Age')}</span><input className="input" inputMode="numeric" value={f.age || ''} onChange={(e) => up({ age: Number(e.target.value) || 0 })} /></label>
          <label className="field"><span>{L('Taille (cm)', 'Height (cm)')}</span><input className="input" inputMode="numeric" value={f.taille || ''} onChange={(e) => up({ taille: Number(e.target.value) || 0 })} /></label>
          <label className="field"><span>{L('Poids (kg)', 'Weight (kg)')}</span><NumInput className="input" inputMode="decimal" value={f.poids || undefined} onValue={(v) => up({ poids: v ?? 0 })} /></label>
        </div>
      )}
      {(f.goal === 'seche' || f.goal === 'masse') && (
        <label className="field"><span>{L('Poids visé (kg, facultatif)', 'Target weight (kg, optional)')}</span><NumInput className="input" inputMode="decimal" value={f.cible} onValue={(v) => up({ cible: v })} /></label>
      )}
      <div className="field"><span>{L('Niveau', 'Level')}</span>
        <div className="seg">{([1, 2, 3] as const).map((n) => <button key={n} className={f.level === n ? 'on' : ''} onClick={() => up({ level: n })}>{tx(LEVELS[n])}</button>)}</div></div>
      <div className="grid2">
        <label className="field"><span>{L('Séances / semaine', 'Sessions / week')}</span>
          <select className="input" value={f.perWeek} onChange={(e) => up({ perWeek: Number(e.target.value) })}>{[2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{n}</option>)}</select></label>
        <label className="field"><span>{L('Durée max', 'Max duration')}</span>
          <select className="input" value={f.duration} onChange={(e) => up({ duration: Number(e.target.value) })}>{[30, 45, 60, 75, 90].map((n) => <option key={n} value={n}>{n} min</option>)}</select></label>
      </div>
      <div className="field"><span>{L('Lieu', 'Where')}</span>
        <div className="seg">{(Object.keys(PLACES) as CoachForm['place'][]).map((k) => <button key={k} className={f.place === k ? 'on' : ''} onClick={() => up({ place: k, equipment: EQ_BY_PLACE[k] })}>{tx(PLACES[k])}</button>)}</div></div>
      <div className="field"><span>{L('Matériel disponible', 'Available equipment')}</span>
        <div className="chips wrap">
          {['barre', 'halteres', 'poulie', 'machine', 'barre_ez', 'kettlebell', 'elastique', 'swiss_ball', 'medecine_ball'].map((k) => {
            const on = f.equipment.includes(k);
            return <button key={k} className={`chip ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => up({ equipment: on ? f.equipment.filter((x) => x !== k) : [...f.equipment, k] })}>{tx(EQUIPMENT[k])}</button>;
          })}
        </div></div>
      <label className="field"><span>{L('Points à prioriser', 'Priorities')}</span><input className="input" value={f.focus} onChange={(e) => up({ focus: e.target.value })} placeholder={L('Ex. : bras, haut des pecs, fessiers…', 'E.g. arms, upper chest, glutes…')} /></label>
      <label className="field"><span>{L('Douleurs ou blessures', 'Pain or injuries')}</span><input className="input" value={f.limits} onChange={(e) => up({ limits: e.target.value })} placeholder={L('Ex. : épaule droite sensible', 'E.g. sore right shoulder')} /></label>
      <label className="card switch"><span className="small" style={{ fontWeight: 600 }}>{L('Inclure du cardio', 'Include cardio')}</span><input type="checkbox" checked={f.cardio} onChange={(e) => up({ cardio: e.target.checked })} /></label>
      {err && <div className="banner warn small">{err}</div>}
      <p className="xs muted">{L('Ton profil est envoyé à Anthropic, uniquement pour composer ce programme.', 'Your profile is sent to Anthropic only to generate the program.')}</p>
      <div className="sticky-bottom"><div>
        <button className="btn primary lg block" onClick={run} disabled={busy || !settings.apiKey}>
          {busy ? L('Préparation, 30 à 60 secondes', 'Working on it, 30 to 60 seconds') : <>{L('Composer mon programme', 'Build my program')}</>}
        </button>
      </div></div>
    </div>
  );
}
