import { useEffect, useRef, useState } from 'react';
import { EMPTY, useStore } from '../lib/store';
import { useL } from '../lib/i18n';
import { askPersist, exportBackup, importBackup } from '../lib/backup';
import { driveBackup, driveConfigured, driveDisconnect, driveRestore } from '../lib/drive';
import { askNotif, beep, notifGranted, notifSupported, ringRest, unlockAudio } from '../lib/restAlarm';
import { fmtDay, fmtSec } from '../lib/dates';
import { libraryCount } from '../lib/exercises';
import { Link } from 'react-router-dom';
import { Icon, TopBar, toast } from '../components/ui';

const ACCENTS = ['#C6F432', '#5CC8FF', '#FF8A5C', '#B69CFF', '#FFD84D'];

export default function Settings() {
  const { L, lang } = useL();
  const st = useStore((s) => s.settings);
  const set = useStore((s) => s.setSettings);
  const counts = {
    s: useStore((x) => x.sessions.length), t: useStore((x) => x.templates.length),
    p: useStore((x) => x.programs.length), b: useStore((x) => x.body.length)
  };
  const [persisted, setPersisted] = useState<boolean | null>(null);
  const [showKey, setShowKey] = useState(false);
  const [mode, setMode] = useState<'merge' | 'replace'>('merge');
  const [driveBusy, setDriveBusy] = useState(false);
  const [notif, setNotif] = useState(notifGranted());
  const driveOn = !!st.drive?.enabled;
  const driveErr = (e: unknown) => toast(e instanceof Error && e.message === 'nofile' ? L('Aucune sauvegarde Forge sur ce Google Drive', 'No Forge backup on this Google Drive') : L('Connexion à Google Drive impossible', 'Could not reach Google Drive'));
  const file = useRef<HTMLInputElement>(null);
  useEffect(() => { void navigator.storage?.persisted?.().then(setPersisted).catch(() => setPersisted(null)); }, []);

  return (
    <div className="page">
      <TopBar title={L('Réglages', 'Settings')} />

      <section className="card col">
        <label className="field"><span>{L('PRÉNOM', 'FIRST NAME')}</span>
          <input className="input" value={st.profile.prenom ?? ''} onChange={(e) => set({ profile: { ...st.profile, prenom: e.target.value } })} onBlur={(e) => { if (!e.target.value.trim()) set({ profile: { ...st.profile, prenom: st.profile.prenom?.trim() || 'Athlète' } }); }} /></label>
        <h2 className="h3">{L('Langue', 'Language')}</h2>
        <div className="seg">
          <button className={lang === 'fr' ? 'on' : ''} onClick={() => set({ lang: 'fr' })}>Français</button>
          <button className={lang === 'en' ? 'on' : ''} onClick={() => set({ lang: 'en' })}>English</button>
        </div>
        <h2 className="h3" style={{ marginTop: 6 }}>{L('Apparence', 'Look')}</h2>
        <div className="grid2">
          {([['classique', L('Classique', 'Classic'), L('noir et vert', 'black and green'), '#0e0f12', '#c6f432'],
            ['sport', L('Sport', 'Sport'), L('noir et orange', 'black and orange'), '#0a0a0b', '#ff5b2e'],
            ['clair', L('Clair', 'Light'), L('blanc et bleu', 'white and blue'), '#f3f3f1', '#2350e0'],
            ['carnet', L('Carnet', 'Notebook'), L('papier et rouge', 'paper and red'), '#f1ede4', '#c43d27']] as const).map(([id, name, sub, bg, ac]) => {
            const on = (st.look ?? 'classique') === id;
            return (
              <button key={id} className="card row" aria-pressed={on} onClick={() => set({ look: id })}
                style={{ border: 0, textAlign: 'left', padding: 10, gap: 10, boxShadow: on ? 'inset 0 0 0 2px var(--accent)' : undefined }}>
                <span aria-hidden="true" style={{ width: 34, height: 34, borderRadius: 8, background: bg, border: '1px solid var(--line2)', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
                  <span style={{ width: 14, height: 14, borderRadius: 4, background: ac }} />
                </span>
                <span className="grow"><span className="small" style={{ fontWeight: 700, display: 'block' }}>{name}</span><span className="xs muted">{sub}</span></span>
              </button>
            );
          })}
        </div>
        {(st.look ?? 'classique') === 'classique' && <>
        <h2 className="h3" style={{ marginTop: 6 }}>{L('Couleur', 'Colour')}</h2>
        <div className="row">
          {ACCENTS.map((c) => (
            <button key={c} aria-label={c} aria-pressed={st.accent === c} onClick={() => set({ accent: c })}
              style={{ width: 44, height: 44, borderRadius: 22, background: c, border: st.accent === c ? '3px solid var(--text)' : '3px solid transparent' }} />
          ))}
        </div>
        </>}
      </section>

      <section className="card col">
        <h2 className="h3">{L('Séances', 'Workouts')}</h2>
        <label className="switch small">
          <span><b>{L('Rattraper une séance ratée', 'Catch up a missed workout')}</b><br /><span className="xs muted">{L('Si tu rates une séance, elle t\'est proposée le jour suivant et ta semaine se décale (sinon, l\'appli s\'en tient au jour prévu).', 'If you miss a workout, it is offered the next day and your week shifts (otherwise the app sticks to the planned day).')}</span></span>
          <input type="checkbox" checked={st.catchUp !== false} onChange={(e) => set({ catchUp: e.target.checked })} />
        </label>
        <div className="grid3">
          <label className="field"><span>{L('REPOS', 'REST')}</span>
            <select className="input" value={st.rest} onChange={(e) => set({ rest: Number(e.target.value) })}>
              {[45, 60, 90, 120, 150, 180, 240].map((r) => <option key={r} value={r}>{fmtSec(r)}</option>)}
            </select></label>
          <label className="field"><span>{L('+ BARRE', '+ BARBELL')}</span>
            <select className="input" value={st.incBarre} onChange={(e) => set({ incBarre: Number(e.target.value) })}>
              {[1, 1.25, 2, 2.5, 5].map((r) => <option key={r} value={r}>{r} kg</option>)}
            </select></label>
          <label className="field"><span>{L('+ HALTÈRES', '+ DUMBBELL')}</span>
            <select className="input" value={st.incHalteres} onChange={(e) => set({ incHalteres: Number(e.target.value) })}>
              {[1, 1.5, 2, 2.5].map((r) => <option key={r} value={r}>{r} kg</option>)}
            </select></label>
        </div>
        <label className="switch small"><span>{L('Sonnerie à la fin du repos', 'Sound when rest ends')}</span><input type="checkbox" checked={st.sound} onChange={(e) => set({ sound: e.target.checked })} /></label>
        <label className="switch small"><span>{L('Notification si le téléphone est verrouillé', 'Notification when the phone is locked')}</span>
          <input type="checkbox" checked={notif} disabled={!notifSupported()} onChange={async (e) => {
            if (!e.target.checked) { toast(L('Pour couper les notifications : réglages du téléphone → Applications → Chrome (ou Forge) → Notifications.', 'To turn notifications off: phone settings → Apps → Chrome (or Forge) → Notifications.')); return; }
            const ok = await askNotif();
            setNotif(ok);
            set({ notifAsked: true });
            if (!ok) toast(L('Refusé : autorise les notifications de Chrome dans les réglages du téléphone.', 'Denied: allow Chrome notifications in your phone settings.'));
          }} /></label>
        <div className="row">
          <button className="btn sm" style={{ flex: 1 }} onClick={() => { unlockAudio(); beep(); navigator.vibrate?.([300, 150, 300]); }}><Icon name="timer" size={16} />{L('Tester la sonnerie', 'Test the sound')}</button>
          <button className="btn sm" style={{ flex: 1 }} disabled={!notif} onClick={() => { unlockAudio(); toast(L('Verrouille ton téléphone : notification dans 8 s', 'Lock your phone: notification in 8 s')); setTimeout(() => ringRest(L('test', 'test')), 8000); }}>{L('Tester verrouillé', 'Test locked')}</button>
        </div>
        <p className="xs muted">{L('Pas de son ? Monte le volume multimédia. Sur certains téléphones (Xiaomi, Samsung…), désactive l\'optimisation de batterie pour Chrome, sinon Android peut retarder l\'alarme quand l\'écran est éteint.', 'No sound? Turn up the media volume. On some phones (Xiaomi, Samsung…), turn off battery optimisation for Chrome, otherwise Android may delay the alarm when the screen is off.')}</p>
        <p className="xs muted">{L('Les incréments servent au coach de progression : quand toutes tes séries atteignent le haut de la fourchette, il ajoute cette charge.', 'Increments feed the progression coach: when every set hits the top of the rep range, it adds this weight.')}</p>
      </section>

      <Link to="/nutrition/objectifs" className="card link">
        <span className="icon-btn sm" style={{ background: 'var(--card2)', color: 'var(--accent)' }}><Icon name="apple" size={18} /></span>
        <div className="grow"><p className="h3">{L('Nutrition', 'Nutrition')}</p><p className="xs muted">{L('Objectifs caloriques, macros, préférences alimentaires', 'Calorie targets, macros, food preferences')}</p></div>
        <Icon name="next" />
      </Link>

      <section className="card col">
        <h2 className="h3 row"><Icon name="upload" size={18} className="accent" />{L('Sauvegarde automatique Google Drive', 'Automatic Google Drive backup')}</h2>
        {!driveConfigured() ? (
          <p className="small muted">{L('Bientôt disponible sur cette version : la connexion Google n\'est pas encore configurée.', 'Coming soon on this version: Google sign-in is not configured yet.')}</p>
        ) : (
          <>
            <p className="small soft">{L('Forge range une sauvegarde dans TON Google Drive après chaque séance (fichier « Forge — sauvegarde.json »). L\'appli ne voit que ce fichier, rien d\'autre dans ton Drive.',
              'Forge keeps a backup in YOUR Google Drive after every workout (file “Forge — sauvegarde.json”). The app only sees that file, nothing else in your Drive.')}</p>
            <p className="xs muted">{driveOn ? `${L('Activée', 'On')} · ${L('dernière synchro', 'last sync')} : ${st.drive?.lastSync ? fmtDay(st.drive.lastSync, lang) + ' ' + new Date(st.drive.lastSync).toLocaleTimeString(lang === 'en' ? 'en-GB' : 'fr-FR', { hour: '2-digit', minute: '2-digit' }) : L('jamais', 'never')}` : L('Désactivée', 'Off')}</p>
            <button className="btn primary" disabled={driveBusy} onClick={async () => {
              setDriveBusy(true);
              try { await driveBackup(!driveOn); toast(L('Sauvegardé sur Google Drive', 'Saved to Google Drive')); } catch (e) { driveErr(e); } finally { setDriveBusy(false); }
            }}><Icon name="upload" size={18} />{driveOn ? L('Sauvegarder maintenant', 'Back up now') : L('Connecter Google Drive', 'Connect Google Drive')}</button>
            <div className="row">
              <button className="btn" style={{ flex: 1 }} disabled={driveBusy} onClick={async () => {
                if (!window.confirm(L('Remplacer les données de ce téléphone par la sauvegarde Google Drive ?', 'Replace this phone\'s data with the Google Drive backup?'))) return;
                setDriveBusy(true);
                try { const r = await driveRestore('replace'); toast(L(`Restauré : ${r.sessions} séances`, `Restored: ${r.sessions} workouts`)); } catch (e) { driveErr(e); } finally { setDriveBusy(false); }
              }}><Icon name="download" size={18} />{L('Restaurer', 'Restore')}</button>
              {driveOn && <button className="btn ghost" style={{ flex: 1 }} onClick={() => { driveDisconnect(); toast(L('Google Drive déconnecté', 'Google Drive disconnected')); }}>{L('Déconnecter', 'Disconnect')}</button>}
            </div>
          </>
        )}
      </section>

      <section className="card col">
        <h2 className="h3">{L('Sauvegarde manuelle (fichier)', 'Manual backup (file)')}</h2>
        <p className="small soft">{L('Tout est enregistré sur ce téléphone, rien sur un serveur. Exporte une sauvegarde de temps en temps (Drive, mail, fichiers…) pour ne rien perdre si tu changes de téléphone.',
          'Everything is stored on this phone, nothing on a server. Export a backup from time to time (Drive, email, files…) so you never lose anything when changing phones.')}</p>
        <p className="xs muted">{counts.s} {L('séances', 'workouts')} · {counts.t} {L('séances perso', 'custom sessions')} · {counts.p} {L('programmes perso', 'custom programs')} · {counts.b} {L('mesures', 'entries')}</p>
        <p className="xs muted">{L('Dernière sauvegarde', 'Last backup')} : {st.lastBackup ? fmtDay(st.lastBackup, lang) : L('jamais', 'never')}</p>
        <div className="row">
          <button className="btn primary" style={{ flex: 1 }} onClick={async () => { try { const r = await exportBackup(true); toast(r === 'shared' ? L('Sauvegarde partagée', 'Backup shared') : L('Sauvegarde téléchargée', 'Backup downloaded')); } catch { /* annulé */ } }}><Icon name="share" size={18} />{L('Exporter', 'Export')}</button>
          <button className="btn" style={{ flex: 1 }} onClick={async () => { await exportBackup(false); toast(L('Sauvegarde téléchargée', 'Backup downloaded')); }}><Icon name="download" size={18} />{L('Télécharger', 'Download')}</button>
        </div>
        <div className="seg">
          <button className={mode === 'merge' ? 'on' : ''} onClick={() => setMode('merge')}>{L('Fusionner', 'Merge')}</button>
          <button className={mode === 'replace' ? 'on' : ''} onClick={() => setMode('replace')}>{L('Remplacer tout', 'Replace all')}</button>
        </div>
        <button className="btn ghost" onClick={() => file.current?.click()}><Icon name="upload" size={18} />{L('Importer un fichier', 'Import a file')}</button>
        <input ref={file} type="file" accept="application/json,.json" hidden onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (!f) return;
          if (mode === 'replace' && !window.confirm(L('Remplacer toutes tes données par ce fichier ?', 'Replace all your data with this file?'))) return;
          try {
            const r = await importBackup(f, mode);
            toast(L(`Importé : ${r.sessions} séances, ${r.programs} programmes, ${r.body} mesures, ${r.meals} aliments`, `Imported: ${r.sessions} workouts, ${r.programs} programs, ${r.body} entries, ${r.meals} foods`));
          } catch {
            toast(L('Fichier non reconnu', 'File not recognised'));
          }
        }} />
        <p className="xs muted">
          {persisted ? L('✓ Stockage protégé : le navigateur ne l\'effacera pas pour faire de la place.', '✓ Protected storage: the browser won\'t clear it to free space.')
            : <>{L('Stockage non protégé. ', 'Storage not protected. ')}<button className="btn text xs" style={{ height: 'auto' }} onClick={async () => setPersisted(await askPersist())}>{L('Protéger', 'Protect')}</button>{L(' (installe l\'appli sur l\'écran d\'accueil pour que ça marche à coup sûr).', ' (install the app on your home screen for best results).')}</>}
        </p>
      </section>

      <section className="card col">
        <h2 className="h3 row"><Icon name="sparkle" size={18} className="accent" />{L('Coach IA (Claude)', 'AI coach (Claude)')}</h2>
        <p className="small soft">{L('Colle ta clé API Anthropic pour les programmes sur mesure, l\'analyse de photos de repas et les plans de repas. Elle reste sur ce téléphone et n\'est jamais exportée. Chaque génération est facturée sur ton compte Anthropic.',
          'Paste your Anthropic API key for tailor-made programs, meal-photo analysis and meal plans. It stays on this phone and is never exported. Each generation is billed to your Anthropic account.')}</p>
        <div className="row">
          <input className="input" type={showKey ? 'text' : 'password'} value={st.apiKey ?? ''} onChange={(e) => set({ apiKey: e.target.value.trim() || undefined })} placeholder="sk-ant-…" autoComplete="off" aria-label={L('Clé API', 'API key')} />
          <button className="btn sm" style={{ height: 46 }} onClick={() => setShowKey((v) => !v)}>{showKey ? L('Masquer', 'Hide') : L('Voir', 'Show')}</button>
        </div>
        <label className="field"><span>{L('MODÈLE', 'MODEL')}</span>
          <select className="input" value={st.model} onChange={(e) => set({ model: e.target.value })}>
            <option value="claude-sonnet-5-5">Claude Sonnet 5.5 — {L('recommandé', 'recommended')}</option>
            <option value="claude-haiku-5-5">Claude Haiku 5.5 — {L('plus rapide, moins cher', 'faster, cheaper')}</option>
            <option value="claude-opus-5-5">Claude Opus 5.5 — {L('le plus poussé', 'most capable')}</option>
          </select></label>
        <p className="xs muted">{L('Ne partage jamais ta clé et ne la mets jamais dans le code de l\'appli. Tu peux la révoquer à tout moment sur console.anthropic.com.', 'Never share your key or put it in the app\'s code. You can revoke it anytime at console.anthropic.com.')}</p>
      </section>

      <section className="card col small soft">
        <h2 className="h3" style={{ color: 'var(--text)' }}>{L('À propos', 'About')}</h2>
        <p>Forge · v1.2 · {libraryCount()} {L('exercices', 'exercises')}</p>
        <p>{L('Gratuit, sans compte, sans publicité. Tes données ne quittent jamais ton téléphone (sauf les appels au coach IA, envoyés à Anthropic avec ta clé, et les recherches de produits envoyées à Open Food Facts).', 'Free, no account, no ads. Your data never leaves your phone (except AI coach requests, sent to Anthropic with your key, and product lookups sent to Open Food Facts).')}</p>
        <p className="xs muted">{L('Produits du commerce : Open Food Facts (ODbL). Aliments de base : valeurs moyennes indicatives.', 'Packaged products: Open Food Facts (ODbL). Basic foods: indicative average values.')}</p>
        <p className="xs muted">{L('Photos et consignes d\'exercices : free-exercise-db (domaine public). Les conseils de l\'appli ne remplacent pas l\'avis d\'un médecin ou d\'un coach.', 'Exercise photos and instructions: free-exercise-db (public domain). The app\'s advice doesn\'t replace a doctor\'s or coach\'s opinion.')}</p>
      </section>

      <button className="btn danger block" onClick={() => {
        if (window.confirm(L('Effacer TOUTES tes données de ce téléphone ? Exporte une sauvegarde avant.', 'Erase ALL your data from this phone? Export a backup first.'))
          && window.confirm(L('Vraiment ? C\'est définitif.', 'Really? This cannot be undone.'))) {
          useStore.getState().replaceAll({ ...EMPTY, settings: { ...st, lastBackup: undefined } });
          toast(L('Données effacées', 'Data erased'));
        }
      }}><Icon name="trash" size={18} />{L('Tout effacer', 'Erase everything')}</button>
    </div>
  );
}
