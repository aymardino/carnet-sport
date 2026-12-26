import { lazy, Suspense, useEffect } from 'react';
import { HashRouter, Link, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { useStore } from './lib/store';
import { useL } from './lib/i18n';
import { Icon, ToastHost } from './components/ui';
import Home from './pages/Home';
import Onboarding from './pages/Onboarding';
import { preloadDrive } from './lib/drive';
import { clearRestNotif, ringRest } from './lib/restAlarm';
import { exName, getEx, useLibraryReady } from './lib/exercises';
import { toast } from './components/ui';

/* Chaque écran est un fichier à part ; ils sont tous préchargés dès que l'accueil est affiché. */
const load = {
  Library: () => import('./pages/Library'),
  ProgramDetail: () => import('./pages/ProgramDetail'),
  TemplateDetail: () => import('./pages/TemplateDetail'),
  Builder: () => import('./pages/Builder'),
  ProgramBuilder: () => import('./pages/ProgramBuilder'),
  Exercises: () => import('./pages/Exercises'),
  ExerciseDetail: () => import('./pages/ExerciseDetail'),
  Workout: () => import('./pages/Workout'),
  Summary: () => import('./pages/Summary'),
  Progress: () => import('./pages/Progress'),
  Settings: () => import('./pages/Settings'),
  Coach: () => import('./pages/Coach'),
  Nutrition: () => import('./pages/Nutrition'),
  AddFood: () => import('./pages/AddFood'),
  NutritionGoals: () => import('./pages/NutritionGoals'),
  MealPlan: () => import('./pages/MealPlan'),
  Recipes: () => import('./pages/Recipes'),
  RecipeDetail: () => import('./pages/Recipes').then((m) => ({ default: m.RecipeDetail })),
  AddWorkout: () => import('./pages/AddWorkout'),
};
const Library = lazy(load.Library);
const ProgramDetail = lazy(load.ProgramDetail);
const TemplateDetail = lazy(load.TemplateDetail);
const Builder = lazy(load.Builder);
const ProgramBuilder = lazy(load.ProgramBuilder);
const Exercises = lazy(load.Exercises);
const ExerciseDetail = lazy(load.ExerciseDetail);
const Workout = lazy(load.Workout);
const Summary = lazy(load.Summary);
const Progress = lazy(load.Progress);
const Settings = lazy(load.Settings);
const Coach = lazy(load.Coach);
const Nutrition = lazy(load.Nutrition);
const AddFood = lazy(load.AddFood);
const NutritionGoals = lazy(load.NutritionGoals);
const MealPlan = lazy(load.MealPlan);
const Recipes = lazy(load.Recipes);
const RecipeDetail = lazy(load.RecipeDetail);
const AddWorkout = lazy(load.AddWorkout);

function Nav() {
  const { L } = useL();
  const loc = useLocation();
  const active = useStore((s) => s.active);
  const hide = ['/entrainement', '/creer', '/nouveau-programme', '/coach', '/nutrition/', '/ajouter'].some((p) => loc.pathname.startsWith(p));
  if (hide) return null;
  const inWorkouts = ['/seances', '/seance/', '/programme/', '/exercice'].some((p) => loc.pathname.startsWith(p));
  return (
    <nav className="nav" aria-label={L('Navigation principale', 'Main navigation')}>
      <div>
        <NavLink to="/" end><Icon name="home" size={22} />{L('Accueil', 'Home')}</NavLink>
        <NavLink to="/seances" className={() => (inWorkouts ? 'active' : '')}><Icon name="dumbbell" size={22} />{L('Séances', 'Workouts')}</NavLink>
        <Link to={active ? '/entrainement' : '/?go=1'} className="fab" aria-label={active ? L('Reprendre la séance', 'Resume workout') : L('Ajouter : séance, repas, pesée', 'Add: workout, meal, weigh-in')}>
          <Icon name={active ? 'timer' : 'plus'} size={26} stroke={2.6} />
        </Link>
        <NavLink to="/nutrition"><Icon name="apple" size={22} />{L('Nutrition', 'Nutrition')}</NavLink>
        <NavLink to="/progres"><Icon name="chart" size={22} />{L('Progrès', 'Progress')}</NavLink>
      </div>
    </nav>
  );
}

/** Surveille le chrono de repos où que l'on soit dans l'appli (et en arrière-plan). */
function RestWatcher() {
  const restEnd = useStore((s) => s.active?.restEnd);
  const update = useStore((s) => s.updateActive);
  useEffect(() => {
    if (!restEnd) return;
    let done = false;
    const fire = () => {
      const st = useStore.getState();
      const a = st.active;
      if (done || !a || a.restEnd !== restEnd) return;
      done = true;
      const e = a.entries[a.cur ?? 0] ?? a.entries.find((x) => x.sets.some((s) => !s.done));
      const next = e ? (e.label ?? exName(getEx(e.ex), st.settings.lang)) : undefined;
      ringRest(next);
      update((s) => ({ ...s, restEnd: undefined, restTotal: undefined }));
      if (document.visibilityState === 'visible') toast(st.settings.lang === 'en' ? 'Rest is over: next set!' : 'Repos terminé : série suivante !');
    };
    const t = setTimeout(fire, Math.max(0, restEnd - Date.now()));
    const onVis = () => {
      if (document.visibilityState !== 'visible') return;
      void clearRestNotif();
      if (Date.now() >= restEnd) fire();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => { clearTimeout(t); document.removeEventListener('visibilitychange', onVis); };
  }, [restEnd, update]);
  return null;
}

function ScrollTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

export default function App() {
  const accent = useStore((s) => s.settings.accent);
  const lang = useStore((s) => s.settings.lang);
  // apparence : ?look=… (aperçu) ou réglage enregistré
  const look = useStore((s) => s.settings.look);
  useEffect(() => {
    const q = new URLSearchParams(location.search).get('look');
    const l = q ?? look ?? 'clair';
    const el = document.documentElement;
    el.dataset.look = l;
    if (l === 'classique') el.style.setProperty('--accent', accent); else el.style.removeProperty('--accent');
    if (l === 'carnet') void import('./fonts-carnet');
    // barre d'état du téléphone de la couleur du fond
    const bg = getComputedStyle(el).getPropertyValue('--bg').trim();
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bg || '#0A0A0B');
  }, [accent, look]);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  useEffect(() => {
    preloadDrive();
    const t = setTimeout(() => Object.values(load).forEach((f) => void f().catch(() => undefined)), 1500);
    return () => clearTimeout(t);
  }, []);
  const ready = useLibraryReady();
  const prenom = useStore((s) => s.settings.profile.prenom);
  if (prenom == null) return <><Onboarding /><ToastHost /></>;
  return (
    <HashRouter>
      <ScrollTop />
      <RestWatcher />
      <div className="app">
        <Suspense fallback={<div className="boot" />}>
        <Routes>
          <Route path="/" element={<Home key={String(ready)} />} />
          {!ready && <Route path="*" element={<div className="boot">{lang === 'en' ? 'Loading exercises…' : 'Chargement des exercices…'}</div>} />}
          {ready && <>
          <Route path="/seances" element={<Library />} />
          <Route path="/programme/:id" element={<ProgramDetail />} />
          <Route path="/seance/:id" element={<TemplateDetail />} />
          <Route path="/creer" element={<Builder />} />
          <Route path="/creer/:id" element={<Builder />} />
          <Route path="/nouveau-programme" element={<ProgramBuilder />} />
          <Route path="/nouveau-programme/:id" element={<ProgramBuilder />} />
          <Route path="/exercices" element={<Exercises />} />
          <Route path="/exercice/:id" element={<ExerciseDetail />} />
          <Route path="/entrainement" element={<Workout />} />
          <Route path="/bilan/:id" element={<Summary />} />
          <Route path="/progres" element={<Progress />} />
          <Route path="/reglages" element={<Settings />} />
          <Route path="/reglages/:rubrique" element={<Settings />} />
          <Route path="/coach" element={<Coach />} />
          <Route path="/ajouter" element={<AddWorkout />} />
          <Route path="/nutrition" element={<Nutrition />} />
          <Route path="/nutrition/ajouter" element={<AddFood />} />
          <Route path="/nutrition/objectifs" element={<NutritionGoals />} />
          <Route path="/nutrition/plan" element={<MealPlan />} />
          <Route path="/nutrition/recettes" element={<Recipes />} />
          <Route path="/nutrition/recette/:id" element={<RecipeDetail />} />
          <Route path="*" element={<Home />} />
          </>}
        </Routes>
        </Suspense>
      </div>
      <Nav />
      <ToastHost />
    </HashRouter>
  );
}
