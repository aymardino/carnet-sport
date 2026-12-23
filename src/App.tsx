import { useEffect } from 'react';
import { HashRouter, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { useStore } from './lib/store';
import { useL } from './lib/i18n';
import { Icon, ToastHost } from './components/ui';
import Home from './pages/Home';
import Library from './pages/Library';
import ProgramDetail from './pages/ProgramDetail';
import TemplateDetail from './pages/TemplateDetail';
import Builder from './pages/Builder';
import ProgramBuilder from './pages/ProgramBuilder';
import Exercises from './pages/Exercises';
import ExerciseDetail from './pages/ExerciseDetail';
import Workout from './pages/Workout';
import Summary from './pages/Summary';
import Progress from './pages/Progress';
import Settings from './pages/Settings';
import Coach from './pages/Coach';
import Onboarding from './pages/Onboarding';
import Nutrition from './pages/Nutrition';
import AddFood from './pages/AddFood';
import NutritionGoals from './pages/NutritionGoals';
import MealPlan from './pages/MealPlan';
import AddWorkout from './pages/AddWorkout';
import { preloadDrive } from './lib/drive';
import { clearRestNotif, ringRest } from './lib/restAlarm';
import { exName, getEx } from './lib/exercises';
import { toast } from './components/ui';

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
        <NavLink to="/seances" className={() => (inWorkouts ? 'active' : '')}><Icon name="grid" size={22} />{L('Séances', 'Workouts')}</NavLink>
        <NavLink to={active ? '/entrainement' : '/?go=1'} className="fab" aria-label={active ? L('Reprendre la séance', 'Resume workout') : L('Ajouter : séance, repas, pesée', 'Add: workout, meal, weigh-in')}>
          <Icon name={active ? 'timer' : 'plus'} size={26} stroke={2.6} />
        </NavLink>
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
    const l = q ?? look ?? 'sport';
    const el = document.documentElement;
    if (l && l !== 'classique') { el.dataset.look = l; el.style.removeProperty('--accent'); }
    else { delete el.dataset.look; el.style.setProperty('--accent', accent); }
    // barre d'état du téléphone de la couleur du fond
    const bg = getComputedStyle(el).getPropertyValue('--bg').trim();
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bg || '#0A0A0B');
  }, [accent, look]);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  useEffect(() => { preloadDrive(); }, []);
  const prenom = useStore((s) => s.settings.profile.prenom);
  if (!prenom) return <><Onboarding /><ToastHost /></>;
  return (
    <HashRouter>
      <ScrollTop />
      <RestWatcher />
      <div className="app">
        <Routes>
          <Route path="/" element={<Home />} />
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
          <Route path="/coach" element={<Coach />} />
          <Route path="/ajouter" element={<AddWorkout />} />
          <Route path="/nutrition" element={<Nutrition />} />
          <Route path="/nutrition/ajouter" element={<AddFood />} />
          <Route path="/nutrition/objectifs" element={<NutritionGoals />} />
          <Route path="/nutrition/plan" element={<MealPlan />} />
          <Route path="*" element={<Home />} />
        </Routes>
      </div>
      <Nav />
      <ToastHost />
    </HashRouter>
  );
}
