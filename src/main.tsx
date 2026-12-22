import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import '@fontsource-variable/inter';
import '@fontsource/space-grotesk/600.css';
import '@fontsource/space-grotesk/700.css';
import './styles.css';
import type { Exercise } from './types';
import { setLibrary } from './lib/exercises';
import { useStore } from './lib/store';
import { askPersist } from './lib/backup';
import App from './App';

registerSW({ immediate: true });

async function boot() {
  const root = createRoot(document.getElementById('root')!);
  const hydrated = new Promise<void>((resolve) => {
    if (useStore.persist.hasHydrated()) resolve();
    else useStore.persist.onFinishHydration(() => resolve());
  });
  const [lib] = await Promise.all([import('./data/exercises.json'), hydrated]);
  setLibrary(lib.default as unknown as Exercise[]);
  document.documentElement.lang = useStore.getState().settings.lang;
  void askPersist();
  root.render(<StrictMode><App /></StrictMode>);
}
void boot();
