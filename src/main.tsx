import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import '@fontsource/barlow/latin-400.css';
import '@fontsource/barlow/latin-500.css';
import '@fontsource/barlow/latin-600.css';
import '@fontsource/barlow/latin-700.css';
import '@fontsource/barlow-condensed/latin-700.css';
import './styles.css';
import type { Exercise } from './types';
import { setLibrary } from './lib/exercises';
import { useStore } from './lib/store';
import { askPersist } from './lib/backup';
import App from './App';

registerSW({ immediate: true });
// un écran d'une ancienne version n'existe plus après une mise à jour : on recharge
window.addEventListener('vite:preloadError', () => location.reload());

async function boot() {
  const root = createRoot(document.getElementById('root')!);
  const hydrated = new Promise<void>((resolve) => {
    if (useStore.persist.hasHydrated()) resolve();
    else useStore.persist.onFinishHydration(() => resolve());
  });
  const lib = import('./data/exercises.json');
  await hydrated;
  document.documentElement.lang = useStore.getState().settings.lang;
  void askPersist();
  root.render(<StrictMode><App /></StrictMode>);
  setLibrary((await lib).default as unknown as Exercise[]);
}
void boot();
