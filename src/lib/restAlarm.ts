import { useStore } from './store';

/*
 * Alarme de fin de repos.
 * - Appli ouverte : sonnerie (Web Audio) + vibration.
 * - Téléphone verrouillé ou autre appli au premier plan : notification système
 *   (avec le son et la vibration des notifications du téléphone).
 */

let audio: AudioContext | null = null;

/** À appeler lors d'un appui : les navigateurs n'autorisent le son qu'après un geste. */
export function unlockAudio() {
  try {
    audio ??= new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    if (audio.state === 'suspended') void audio.resume();
  } catch { /* pas de son disponible */ }
}

export function beep() {
  if (!audio) unlockAudio();
  if (!audio) return;
  if (audio.state === 'suspended') void audio.resume();
  const t = audio.currentTime + 0.05;
  // trois bips puis un bip long, assez fort pour une salle de sport
  [[0, 880, 0.22], [0.35, 880, 0.22], [0.7, 880, 0.22], [1.05, 1320, 0.6]].forEach(([d, f, len]) => {
    const o = audio!.createOscillator();
    const g = audio!.createGain();
    o.type = 'square';
    o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t + d);
    g.gain.exponentialRampToValueAtTime(0.5, t + d + 0.02);
    g.gain.setValueAtTime(0.5, t + d + len - 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d + len);
    o.connect(g).connect(audio!.destination);
    o.start(t + d);
    o.stop(t + d + len + 0.02);
  });
}

export const notifSupported = () => typeof window !== 'undefined' && 'Notification' in window && 'serviceWorker' in navigator;
export const notifGranted = () => notifSupported() && Notification.permission === 'granted';

/** Demande l'autorisation des notifications (doit suivre un appui). */
export async function askNotif(): Promise<boolean> {
  if (!notifSupported()) return false;
  if (Notification.permission === 'granted') return true;
  if (Notification.permission === 'denied') return false;
  return (await Notification.requestPermission()) === 'granted';
}

async function notify(title: string, body: string) {
  try {
    const reg = await navigator.serviceWorker.ready;
    await reg.showNotification(title, {
      body,
      tag: 'forge-repos',
      icon: './icon-192.png',
      badge: './icon-192.png',
      requireInteraction: false,
      silent: false,
      // champs reconnus par Android Chrome
      ...({ renotify: true, vibrate: [300, 150, 300, 150, 600] } as object)
    });
  } catch { /* pas de notification */ }
}

/** Déclenche l'alarme : son + vibration, et notification si l'appli n'est pas à l'écran. */
export function ringRest(next?: string) {
  const s = useStore.getState().settings;
  const L = (fr: string, en: string) => (s.lang === 'en' ? en : fr);
  if (s.sound) beep();
  try { navigator.vibrate?.([300, 150, 300, 150, 600]); } catch { /* non supporté */ }
  if (document.visibilityState !== 'visible' && notifGranted()) {
    void notify(L('Repos terminé', 'Rest is over'), next ? L(`C'est reparti : ${next}`, `Back to it: ${next}`) : L('C\'est reparti pour la série suivante.', 'Time for your next set.'));
  }
}

/** Ferme la notification de repos quand on revient dans l'appli. */
export async function clearRestNotif() {
  try {
    const reg = await navigator.serviceWorker.ready;
    (await reg.getNotifications({ tag: 'forge-repos' })).forEach((n) => n.close());
  } catch { /* rien */ }
}
