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
import { preloadDrive } from './lib/drive';

function Nav() {
  const { L } = useL();
  const loc = useLocation();
  const active = useStore((s) => s.active);
  const hide = ['/entrainement', '/creer', '/nouveau-programme', '/coach'].some((p) => loc.pathname.startsWith(p));
  if (hide) return null;
  return (
    <nav className="nav" aria-label={L('Navigation principale', 'Main navigation')}>
      <div>
        <NavLink to="/" end><Icon name="home" size={22} />{L('Accueil', 'Home')}</NavLink>
        <NavLink to="/seances"><Icon name="grid" size={22} />{L('Séances', 'Workouts')}</NavLink>
        <NavLink to={active ? '/entrainement' : '/?go=1'} className="fab" aria-label={active ? L('Reprendre la séance', 'Resume workout') : L('Démarrer', 'Start')}>
          <Icon name={active ? 'timer' : 'plus'} size={26} stroke={2.6} />
        </NavLink>
        <NavLink to="/exercices"><Icon name="dumbbell" size={22} />{L('Exercices', 'Exercises')}</NavLink>
        <NavLink to="/progres"><Icon name="chart" size={22} />{L('Progrès', 'Progress')}</NavLink>
      </div>
    </nav>
  );
}

function ScrollTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

export default function App() {
  const accent = useStore((s) => s.settings.accent);
  const lang = useStore((s) => s.settings.lang);
  useEffect(() => { document.documentElement.style.setProperty('--accent', accent); }, [accent]);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  useEffect(() => { preloadDrive(); }, []);
  const prenom = useStore((s) => s.settings.profile.prenom);
  if (!prenom) return <><Onboarding /><ToastHost /></>;
  return (
    <HashRouter>
      <ScrollTop />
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
          <Route path="*" element={<Home />} />
        </Routes>
      </div>
      <Nav />
      <ToastHost />
    </HashRouter>
  );
}
