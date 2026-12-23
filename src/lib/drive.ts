import { useStore } from './store';
import { applyBackup, makeBackup, type BackupFile } from './backup';

/*
 * Sauvegarde automatique dans le Google Drive de l'utilisateur.
 * Aucun serveur : le navigateur parle directement à Google avec un jeton à durée limitée.
 * Portée « drive.file » : l'appli ne voit QUE les fichiers qu'elle a créés elle-même.
 * L'identifiant client OAuth n'est pas un secret : il est public par nature.
 */
export const GOOGLE_CLIENT_ID: string = import.meta.env.VITE_GOOGLE_CLIENT_ID ?? '';
const SCOPE = 'https://www.googleapis.com/auth/drive.file';
const FILE_NAME = 'Forge — sauvegarde.json';

export const driveConfigured = () => GOOGLE_CLIENT_ID.length > 10;

interface TokenResponse { access_token?: string; expires_in?: number; error?: string }
interface TokenClient { requestAccessToken: (o?: { prompt?: string }) => void; callback: (r: TokenResponse) => void }
interface Gis {
  accounts: { oauth2: { initTokenClient: (c: { client_id: string; scope: string; callback: (r: TokenResponse) => void; error_callback?: (e: unknown) => void }) => TokenClient; revoke: (t: string, cb?: () => void) => void } };
}
declare global { interface Window { google?: Gis } }

let token: { value: string; exp: number } | null = null;
let gisLoading: Promise<void> | null = null;

function loadGis(): Promise<void> {
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  gisLoading ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => { gisLoading = null; reject(new Error('gis')); };
    document.head.appendChild(s);
  });
  return gisLoading;
}

/** Précharge le script Google pour que la fenêtre de connexion s'ouvre directement au clic. */
export function preloadDrive() {
  if (driveConfigured() && useStore.getState().settings.drive?.enabled) void loadGis().catch(() => undefined);
}

async function getToken(interactive: boolean): Promise<string> {
  if (token && Date.now() < token.exp - 60_000) return token.value;
  if (!driveConfigured()) throw new Error('config');
  await loadGis();
  return new Promise<string>((resolve, reject) => {
    const client = window.google!.accounts.oauth2.initTokenClient({
      client_id: GOOGLE_CLIENT_ID,
      scope: SCOPE,
      callback: (r) => {
        if (!r.access_token) { reject(new Error(r.error ?? 'denied')); return; }
        token = { value: r.access_token, exp: Date.now() + (r.expires_in ?? 3600) * 1000 };
        resolve(r.access_token);
      },
      error_callback: () => reject(new Error('popup'))
    });
    client.requestAccessToken({ prompt: interactive ? 'consent' : '' });
  });
}

async function api(path: string, init: RequestInit & { tok: string }) {
  const { tok, ...rest } = init;
  return fetch(path, { ...rest, headers: { ...(rest.headers ?? {}), Authorization: `Bearer ${tok}` } });
}

async function findFile(tok: string): Promise<string | undefined> {
  const q = encodeURIComponent(`name='${FILE_NAME}' and trashed=false`);
  const r = await api(`https://www.googleapis.com/drive/v3/files?q=${q}&orderBy=modifiedTime desc&fields=files(id,modifiedTime)&spaces=drive`, { tok });
  if (!r.ok) throw new Error(`list ${r.status}`);
  const d = await r.json();
  return d.files?.[0]?.id;
}

/** Envoie la sauvegarde sur Drive (crée le fichier la première fois, le remplace ensuite). */
export async function driveBackup(interactive = false): Promise<void> {
  const tok = await getToken(interactive);
  const st = useStore.getState();
  const body = JSON.stringify(makeBackup());
  let id = st.settings.drive?.fileId ?? (await findFile(tok));
  if (id) {
    const r = await api(`https://www.googleapis.com/upload/drive/v3/files/${id}?uploadType=media`, {
      tok, method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body
    });
    if (r.status === 404) id = undefined;
    else if (!r.ok) throw new Error(`upload ${r.status}`);
  }
  if (!id) {
    const boundary = 'forge' + Math.random().toString(36).slice(2);
    const multipart = `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({ name: FILE_NAME, mimeType: 'application/json' })}\r\n--${boundary}\r\nContent-Type: application/json\r\n\r\n${body}\r\n--${boundary}--`;
    const r = await api('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id', {
      tok, method: 'POST', headers: { 'Content-Type': `multipart/related; boundary=${boundary}` }, body: multipart
    });
    if (!r.ok) throw new Error(`create ${r.status}`);
    id = (await r.json()).id;
  }
  useStore.getState().setSettings({ drive: { enabled: true, fileId: id, lastSync: Date.now() }, lastBackup: Date.now() });
}

/** Récupère la sauvegarde Drive (nouveau téléphone). */
export async function driveRestore(mode: 'merge' | 'replace') {
  const tok = await getToken(true);
  const id = await findFile(tok);
  if (!id) throw new Error('nofile');
  const r = await api(`https://www.googleapis.com/drive/v3/files/${id}?alt=media`, { tok });
  if (!r.ok) throw new Error(`download ${r.status}`);
  const res = applyBackup((await r.json()) as BackupFile, mode);
  useStore.getState().setSettings({ drive: { enabled: true, fileId: id, lastSync: Date.now() } });
  return res;
}

export function driveDisconnect() {
  if (token && window.google) window.google.accounts.oauth2.revoke(token.value);
  token = null;
  useStore.getState().setSettings({ drive: { enabled: false } });
}

/** Sauvegarde auto discrète (après une séance) : n'affiche rien si elle échoue. */
export async function driveAuto(): Promise<boolean> {
  const d = useStore.getState().settings.drive;
  if (!driveConfigured() || !d?.enabled) return false;
  try {
    await driveBackup(false);
    return true;
  } catch {
    return false;
  }
}

/** La sauvegarde Drive est-elle en retard sur les données ? */
export function driveStale(): boolean {
  const s = useStore.getState();
  const d = s.settings.drive;
  if (!driveConfigured() || !d?.enabled) return false;
  // journal alimentaire : on ne relance la sauvegarde que pour les jours terminés (sinon un rappel à chaque repas)
  const todayStart = new Date(new Date().toDateString()).getTime();
  const lastFood = s.foodLog.reduce((m, l) => Math.max(m, new Date(l.date + 'T23:59').getTime()), 0);
  const lastData = Math.max(0, ...s.sessions.map((x) => x.end ?? x.start), ...s.body.map((b) => new Date(b.date + 'T00:00').getTime()),
    lastFood && lastFood < todayStart ? lastFood : 0);
  return !d.lastSync || d.lastSync < lastData;
}
