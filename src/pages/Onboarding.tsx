import { useRef, useState } from 'react';
import { useStore } from '../lib/store';
import { useL } from '../lib/i18n';
import { importBackup } from '../lib/backup';
import { driveConfigured, driveRestore } from '../lib/drive';
import { Icon, Logo, toast } from '../components/ui';

/** Premier lancement : prénom (propre à chaque téléphone), langue, ou restauration d'une sauvegarde. */
export default function Onboarding() {
  const { L, lang } = useL();
  const settings = useStore((s) => s.settings);
  const set = useStore((s) => s.setSettings);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const save = () => {
    const prenom = name.trim();
    if (!prenom) { toast(L('Entre ton prénom', 'Enter your first name')); return; }
    set({ profile: { ...useStore.getState().settings.profile, prenom } });
  };
  const restored = (n: number) => toast(L(`Sauvegarde restaurée : ${n} séance${n > 1 ? 's' : ''}`, `Backup restored: ${n} workout${n > 1 ? 's' : ''}`));
  return (
    <main className="onb">
      <div className="col" style={{ alignItems: 'center', gap: 14, textAlign: 'center' }}>
        <Logo size={88} />
        <h1 className="display" style={{ fontSize: 44, letterSpacing: '.06em', lineHeight: 1 }}>FORGE</h1>
        <p className="soft">{L('Tes séances, tes charges et tes repas, sur ton téléphone.', 'Your workouts, weights and meals, on your phone.')}</p>
      </div>
      <div className="seg" aria-label={L('Langue', 'Language')}>
        <button className={lang === 'fr' ? 'on' : ''} onClick={() => set({ lang: 'fr' })}>Français</button>
        <button className={lang === 'en' ? 'on' : ''} onClick={() => set({ lang: 'en' })}>English</button>
      </div>
      <label className="field"><span>{L('Ton prénom', 'Your first name')}</span>
        <input className="input" style={{ minHeight: 54, fontSize: 18 }} value={name} onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && save()} autoComplete="given-name" placeholder={L('Ex. : Aymard', 'E.g. Alex')} /></label>
      <button className="btn primary lg block" onClick={save}>{L('Commencer', 'Start')}</button>
      <p className="xs muted" style={{ textAlign: 'center' }}>{L('Pas de compte à créer : ton prénom et tes données restent sur ce téléphone.', 'No account needed: your name and data stay on this phone.')}</p>

      <div className="col" style={{ borderTop: '1px solid var(--line)', paddingTop: 20 }}>
        <p className="small" style={{ fontWeight: 600 }}>{L('Tu as déjà utilisé Forge sur un autre téléphone ?', 'Used Forge on another phone?')}</p>
        {driveConfigured() && (
          <button className="btn" disabled={busy} onClick={async () => {
            setBusy(true);
            try { restored((await driveRestore('replace')).sessions); }
            catch (e) { toast(e instanceof Error && e.message === 'nofile' ? L('Aucune sauvegarde Forge sur ce Google Drive', 'No Forge backup on this Google Drive') : L('Connexion à Google Drive impossible', 'Could not reach Google Drive')); }
            finally { setBusy(false); }
          }}><Icon name="download" size={18} />{L('Restaurer depuis Google Drive', 'Restore from Google Drive')}</button>
        )}
        <button className="btn ghost" onClick={() => file.current?.click()}><Icon name="upload" size={18} />{L('Importer un fichier de sauvegarde', 'Import a backup file')}</button>
        <input ref={file} type="file" accept="application/json,.json" hidden onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (!f) return;
          try { restored((await importBackup(f, 'merge')).sessions); } catch { toast(L('Fichier non reconnu', 'File not recognised')); }
        }} />
        {settings.profile.prenom ? null : <p className="xs muted">{L('Après la restauration, entre ton prénom si on te le demande.', 'After restoring, enter your name if asked.')}</p>}
      </div>
    </main>
  );
}
