import { useEffect, useRef, useState } from 'react';
import type { Food, FoodLog, Macros, MealKey } from '../types';
import { uid, useStore } from '../lib/store';
import { useL, fmtNum } from '../lib/i18n';
import { tx } from '../lib/i18n';
import { MEALS, foodName, fmtKcal, mealLabel, scale } from '../lib/nutrition';
import { recipePhoto } from '../data/recipe-photos';
import { recipeById } from '../lib/recipes';
import { Icon, NumInput, Sheet, toast, useDialog } from './ui';

/** Anneau des calories : mangées · restantes · objectif */
export function KcalRing({ eaten, target, size = 168 }: { eaten: number; target: number; size?: number }) {
  const { L, lang } = useL();
  const left = target - eaten;
  const over = left < 0;
  const r = size / 2 - 10;
  const c = 2 * Math.PI * r;
  const arc = 0.75; // anneau ouvert en bas
  const pct = target ? Math.min(1, eaten / target) : 0;
  return (
    <div style={{ position: 'relative', width: size, height: size * 0.86, flex: 'none' }}>
      <svg width={size} height={size} aria-hidden="true" style={{ transform: 'rotate(135deg)' }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--line)" strokeWidth={11} strokeLinecap="round" strokeDasharray={`${c * arc} ${c}`} />
        {pct > 0 && <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={over ? 'var(--orange)' : 'var(--accent)'} strokeWidth={11} strokeLinecap="round" strokeDasharray={`${c * arc * pct} ${c}`} />}
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', paddingBottom: size * 0.1 }}>
        <span className="display num" style={{ fontSize: size * 0.2, lineHeight: 1, color: over ? 'var(--orange)' : undefined }}>{fmtKcal(Math.abs(left), lang)}</span>
        <span className="small muted">{over ? L('kcal en trop', 'kcal over') : L('restantes', 'left')}</span>
      </div>
    </div>
  );
}

export function MacroBars({ eaten, target }: { eaten: Macros; target: Macros }) {
  const { L } = useL();
  const rows: [string, number, number, string][] = [
    [L('Glucides', 'Carbs'), eaten.c, target.c, 'var(--cyan)'],
    [L('Protéines', 'Protein'), eaten.p, target.p, 'var(--accent)'],
    [L('Lipides', 'Fat'), eaten.f, target.f, 'var(--orange)']
  ];
  return (
    <div className="grid3" style={{ gap: 12 }}>
      {rows.map(([label, e, t, color]) => (
        <div key={label} className="col tight" style={{ alignItems: 'center' }}>
          <span className="xs muted" style={{ fontWeight: 600 }}>{label}</span>
          <div className="progress" style={{ width: '100%', height: 7 }}><div style={{ width: `${t ? Math.min(100, (100 * e) / t) : 0}%`, background: e > t * 1.05 ? 'var(--orange)' : color }} /></div>
          <span className="small num" style={{ fontWeight: 700 }}>{Math.round(e)}<span className="muted" style={{ fontWeight: 500 }}> / {t} g</span></span>
        </div>
      ))}
    </div>
  );
}

/** Choisir la quantité d'un aliment puis l'ajouter au journal (ou modifier une ligne existante). */
export function QuantitySheet({ food, meal: meal0, date, edit, onClose, onDone }:
  { food: Food; meal: MealKey; date: string; edit?: FoodLog; onClose: () => void; onDone?: () => void }) {
  const { L, lang } = useL();
  const addLogs = useStore((s) => s.addLogs);
  const updateLog = useStore((s) => s.updateLog);
  const deleteLog = useStore((s) => s.deleteLog);
  const remember = useStore((s) => s.rememberFood);
  const toggleFav = useStore((s) => s.toggleFavorite);
  const fav = useStore((s) => s.favorites.includes(food.id));
  const [g, setG] = useState<number | undefined>(edit?.g ?? food.portion?.g ?? 100);
  const [meal, setMeal] = useState<MealKey>(edit?.meal ?? meal0);
  const m = scale(food.per100, g ?? 0);
  const presets = [...(food.portion ? [{ label: `${tx(food.portion.label, lang)} (${food.portion.g} g)`, g: food.portion.g }] : []),
    ...[50, 100, 150, 200].filter((x) => x !== food.portion?.g).map((x) => ({ label: `${x} g`, g: x }))];
  const save = () => {
    if (!g || g <= 0) { toast(L('Indique une quantité', 'Enter an amount')); return; }
    const log: FoodLog = { id: edit?.id ?? uid('f_'), date, meal, foodId: food.id, name: foodName(food, lang), brand: food.brand, g, m, source: food.source };
    if (edit) updateLog(log); else addLogs([log]);
    if (!edit && food.source !== 'ia') remember(food);
    toast(edit ? L('Modifié', 'Updated') : L(`Ajouté : ${fmtKcal(m.kcal, lang)} kcal`, `Added: ${fmtKcal(m.kcal, lang)} kcal`));
    onDone?.();
    onClose();
  };
  return (
    <Sheet onClose={onClose}>
      <div className="row top">
        {food.img && <img src={food.img} alt="" style={{ width: 56, height: 56, objectFit: 'contain', borderRadius: 'var(--r-thumb)', background: '#fff' }} />}
        <div className="grow">
          <h2 className="h2 clamp2">{foodName(food, lang)}</h2>
          <p className="xs muted">{food.brand ? `${food.brand} · ` : ''}{fmtKcal(food.per100.kcal, lang)} kcal / 100 g{food.source === 'base' && !food.barcode ? L(' · valeur moyenne', ' · average value') : ''}</p>
        </div>
        {!food.id.startsWith('log_') && <button className="icon-btn sm" aria-label={fav ? L('Retirer des favoris', 'Remove from favourites') : L('Ajouter aux favoris', 'Add to favourites')} aria-pressed={fav}
          style={{ color: fav ? 'var(--accent)' : undefined }} onClick={() => toggleFav(food.id)}>
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z" fill={fav ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /></svg>
        </button>}
      </div>
      <div className="row">
        <NumInput className="input big" style={{ flex: 1 }} inputMode="decimal" value={g} onValue={setG} aria-label={L('Quantité en grammes', 'Amount in grams')} autoFocus />
        <span className="h2 muted">g</span>
      </div>
      <div className="chips wrap">{presets.map((p) => <button key={p.label} className={`chip ${g === p.g ? 'on' : ''}`} onClick={() => setG(p.g)}>{p.label}</button>)}</div>
      <div className="stats">
        {[['kcal', fmtKcal(m.kcal, lang)], [L('Prot.', 'Prot.'), `${fmtNum(m.p, lang)} g`], [L('Gluc.', 'Carbs'), `${fmtNum(m.c, lang)} g`], [L('Lip.', 'Fat'), `${fmtNum(m.f, lang)} g`]].map(([l, v]) => (
          <div key={l} className="stat"><div className="h3 num">{v}</div><div className="l">{l}</div></div>
        ))}
      </div>
      <div className="chips wrap">{MEALS.map((k) => <button key={k} className={`chip ${meal === k ? 'on' : ''}`} onClick={() => setMeal(k)}>{mealLabel(k, lang)}</button>)}</div>
      <button className="btn primary lg block" onClick={save}>{edit ? L('Enregistrer', 'Save') : L('Ajouter au journal', 'Add to diary')}</button>
      {edit && <button className="btn danger block" onClick={() => { deleteLog(edit.id); toast(L('Supprimé', 'Deleted')); onClose(); }}><Icon name="trash" size={18} />{L('Supprimer', 'Delete')}</button>}
    </Sheet>
  );
}

interface BD { detect: (src: CanvasImageSource) => Promise<{ rawValue: string }[]> }
declare global { interface Window { BarcodeDetector?: new (o?: { formats: string[] }) => BD } }

/** Scanner de code-barres (caméra), avec saisie manuelle en secours. */
export function BarcodeScanner({ onCode, onClose }: { onCode: (code: string) => void; onClose: () => void }) {
  const { L } = useL();
  const dialog = useDialog<HTMLDivElement>(onClose);
  const video = useRef<HTMLVideoElement>(null);
  const [manual, setManual] = useState('');
  const [err, setErr] = useState('');
  const supported = typeof window !== 'undefined' && !!window.BarcodeDetector;
  useEffect(() => {
    if (!supported) { setErr(L('Ce navigateur ne lit pas les codes-barres : tape le numéro sous le code.', 'This browser can\'t read barcodes: type the number under the code.')); return; }
    let stream: MediaStream | null = null;
    let stop = false;
    const det = new window.BarcodeDetector!({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e'] });
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
        if (!video.current) return;
        video.current.srcObject = stream;
        await video.current.play();
        const loop = async () => {
          if (stop || !video.current) return;
          try {
            const found = await det.detect(video.current);
            if (found[0]?.rawValue) { stop = true; navigator.vibrate?.(80); onCode(found[0].rawValue); return; }
          } catch { /* image pas prête */ }
          setTimeout(loop, 250);
        };
        void loop();
      } catch {
        setErr(L('Caméra indisponible ou refusée : tape le numéro sous le code.', 'Camera unavailable or denied: type the number under the code.'));
      }
    })();
    return () => { stop = true; stream?.getTracks().forEach((t) => t.stop()); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="fullscreen" {...dialog}>
      <div className="inner">
        <div className="topbar">
          <button className="icon-btn" aria-label={L('Fermer', 'Close')} onClick={onClose}><Icon name="close" /></button>
          <div className="title">{L('Scanner un produit', 'Scan a product')}</div>
          <span style={{ width: 44 }} />
        </div>
        {supported && !err && (
          <div style={{ position: 'relative', borderRadius: 20, overflow: 'hidden', background: '#000', aspectRatio: '3 / 4' }}>
            <video ref={video} playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            <div style={{ position: 'absolute', left: '12%', right: '12%', top: '38%', height: '24%', border: '3px solid var(--accent)', borderRadius: 16 }} />
            <p className="small" style={{ position: 'absolute', bottom: 12, left: 0, right: 0, textAlign: 'center' }}>{L('Place le code-barres dans le cadre', 'Fit the barcode in the frame')}</p>
          </div>
        )}
        {err && <div className="banner info small">{err}</div>}
        <label className="field"><span>{L('Ou tape le code', 'Or type the code')}</span>
          <div className="row">
            <input className="input" inputMode="numeric" value={manual} onChange={(e) => setManual(e.target.value.replace(/\D/g, ''))} placeholder="3017620422003" />
            <button className="btn primary"  disabled={manual.length < 8} onClick={() => onCode(manual)}>OK</button>
          </div></label>
        <p className="xs muted">{L('Données produits : Open Food Facts (base libre et collaborative).', 'Product data: Open Food Facts (free, collaborative database).')}</p>
      </div>
    </div>
  );
}

/** Photo d'une recette (Wikimedia Commons) ; rien ne s'affiche si elle ne charge pas. */
export function RecipeImg({ id, size, height }: { id?: string; size?: number; height?: number }) {
  const [bad, setBad] = useState(false);
  const photo = recipePhoto(recipeById(id)?.photo ?? id);
  const box = size ? { width: size, height: size } : { width: '100%', height };
  if (!photo || bad) return <span className="thumb" style={{ ...box, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--muted)' }}><Icon name="plate" size={size ? 20 : 32} /></span>;
  return <span className="thumb" style={{ ...box, display: 'block' }}><img src={photo.url} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setBad(true)} /></span>;
}
