import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import type { AiMealItem, Food, MealKey } from '../types';
import { uid, useStore } from '../lib/store';
import { useL, fmtNum } from '../lib/i18n';
import { today } from '../lib/dates';
import { norm } from '../lib/exercises';
import { BASE_FOODS } from '../data/foods';
import { MEALS, aiItemsToLogs, analyzePhoto, fmtKcal, foodName, mealLabel, mealNow, offByBarcode, offSearch, r1 } from '../lib/nutrition';
import { AiError } from '../lib/ai';
import { Icon, NumInput, Sheet, TopBar, toast } from '../components/ui';
import { BarcodeScanner, QuantitySheet } from '../components/Nutri';
import { compressImage } from '../components/Exercises';

const POPULAR = ['b_poulet_blanc', 'b_riz_blanc', 'b_oeuf', 'b_banane', 'b_skyr', 'b_avoine', 'b_pates', 'b_thon', 'b_pdt', 'b_brocoli', 'b_whey', 'b_amandes'];

function FoodRow({ f, onClick }: { f: Food; onClick: () => void }) {
  const { L, lang, tx } = useL();
  return (
    <button className="card link" style={{ border: 0, textAlign: 'left', width: '100%', padding: 10 }} onClick={onClick}>
      {f.img ? <img src={f.img} alt="" loading="lazy" style={{ width: 44, height: 44, objectFit: 'contain', borderRadius: 10, background: '#fff', flex: 'none' }} />
        : <span className="icon-btn sm" style={{ background: 'var(--card2)', color: f.source === 'perso' ? 'var(--cyan)' : 'var(--accent)' }}><Icon name={f.source === 'off' ? 'barcode' : 'apple'} size={18} /></span>}
      <div className="grow">
        <p className="small clamp2" style={{ fontWeight: 600 }}>{foodName(f, lang)}</p>
        <p className="xs muted ellipsis">{[f.brand, f.portion ? `${tx(f.portion.label)} = ${f.portion.g} g` : null, f.source === 'base' && !f.barcode ? L('valeur moyenne', 'average value') : null].filter(Boolean).join(' · ')}</p>
      </div>
      <div style={{ textAlign: 'right', flex: 'none' }}><p className="small num" style={{ fontWeight: 700 }}>{fmtKcal(f.per100.kcal, lang)}</p><p className="xs muted">kcal/100 g</p></div>
    </button>
  );
}

export default function AddFood() {
  const { L, lang } = useL();
  const nav = useNavigate();
  const [params, setParams] = useSearchParams();
  const date = params.get('d') ?? today();
  const meal = (params.get('repas') as MealKey) || mealNow();
  const mode = params.get('mode');
  const setMeal = (m: MealKey) => setParams({ d: date, repas: m }, { replace: true });
  const foods = useStore((s) => s.foods);
  const favorites = useStore((s) => s.favorites);
  const savedMeals = useStore((s) => s.savedMeals);
  const deleteMeal = useStore((s) => s.deleteMeal);
  const addLogs = useStore((s) => s.addLogs);
  const remember = useStore((s) => s.rememberFood);
  const apiKey = useStore((s) => s.settings.apiKey);
  const [q, setQ] = useState('');
  const [tab, setTab] = useState<'recents' | 'favoris' | 'repas'>('recents');
  const [online, setOnline] = useState<Food[]>([]);
  const [searching, setSearching] = useState(false);
  const [offErr, setOffErr] = useState<'' | 'busy' | 'off'>('');
  const [searched, setSearched] = useState('');
  const [create, setCreate] = useState<{ name?: string; barcode?: string } | null>(null);
  const offCtrl = useRef<AbortController | null>(null);
  const [picked, setPicked] = useState<Food | null>(null);
  const [scan, setScan] = useState(mode === 'scan');
  const [quick, setQuick] = useState(mode === 'quick');
  const [photo, setPhoto] = useState<{ items: AiMealItem[]; note: string } | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // ouvert depuis l'accueil ou le bouton + : scanner, photo ou saisie rapide directement
  useEffect(() => {
    if (mode === 'scan') setScan(true);
    else if (mode === 'quick') setQuick(true);
    else if (mode === 'photo') { const t = setTimeout(() => fileRef.current?.click(), 300); return () => clearTimeout(t); }
  }, [mode]);

  const known = useMemo(() => {
    const m = new Map<string, Food>();
    for (const f of [...foods, ...BASE_FOODS]) if (!m.has(f.id)) m.set(f.id, f);
    return [...m.values()];
  }, [foods]);
  const local = useMemo(() => {
    const words = norm(q).split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    return known.filter((f) => { const h = norm(`${f.fr} ${f.en ?? ''} ${f.brand ?? ''}`); return words.every((w) => h.includes(w)); }).slice(0, 30);
  }, [known, q]);

  // recherche en ligne (Open Food Facts) seulement quand on valide : leur service limite à 10 recherches par minute
  useEffect(() => { setOffErr(''); if (q.trim() !== searched) setOnline([]); }, [q]); // eslint-disable-line react-hooks/exhaustive-deps
  const searchOnline = async () => {
    const term = q.trim();
    if (term.length < 2 || searching) return;
    offCtrl.current?.abort();
    const ctrl = new AbortController();
    offCtrl.current = ctrl;
    setSearching(true); setOffErr(''); setSearched(term);
    try { setOnline(await offSearch(term, ctrl.signal)); }
    catch (e) { if (!ctrl.signal.aborted) { setOnline([]); setOffErr(e instanceof Error && e.message === 'busy' ? 'busy' : 'off'); } }
    finally { if (!ctrl.signal.aborted) setSearching(false); }
  };

  const onCode = async (code: string) => {
    setScan(false);
    const existing = known.find((f) => f.barcode === code);
    if (existing) { setPicked(existing); return; }
    toast(L('Recherche du produit…', 'Looking up the product…'));
    try {
      const f = await offByBarcode(code);
      if (f) setPicked(f);
      else { toast(L('Produit inconnu : crée-le une fois, il sera reconnu au prochain scan', 'Unknown product: create it once, it will be recognised next time')); setCreate({ barcode: code }); }
    } catch {
      toast(L('Pas de connexion : crée le produit avec son étiquette', 'No connection: create the product from its label'));
      setCreate({ barcode: code });
    }
  };

  const onPhoto = async (file: File) => {
    if (!apiKey) { toast(L('Ajoute ta clé API dans les Réglages pour l\'analyse photo', 'Add your API key in Settings for photo analysis')); return; }
    setAnalyzing(true);
    try {
      const data = await compressImage(file, 1024);
      const res = await analyzePhoto(data, lang);
      if (!res.items.length) toast(L('Aucun aliment reconnu sur la photo', 'No food recognised in the photo'));
      else setPhoto(res);
    } catch (e) {
      const code = e instanceof AiError ? e.code : 'api';
      toast(code === 'network' ? L('Pas de connexion', 'No connection') : code === 'auth' ? L('Clé API refusée', 'API key rejected') : L('Analyse impossible, réessaie', 'Analysis failed, try again'));
    } finally {
      setAnalyzing(false);
    }
  };

  const recents = foods.filter((f) => f.source !== 'ia').slice(0, 40);
  const favs = favorites.map((id) => known.find((f) => f.id === id)).filter((x): x is Food => !!x);

  return (
    <div className="page no-nav">
      <TopBar title={L('Ajouter un aliment', 'Add food')} onBack={() => nav(`/nutrition?d=${date}`)} />
      <div className="chips">{MEALS.map((m) => <button key={m} className={`chip ${meal === m ? 'on' : ''}`} onClick={() => setMeal(m)}>{mealLabel(m, lang)}</button>)}</div>
      <div className="grid3">
        <button className="card col tight" style={{ border: 0, alignItems: 'center' }} onClick={() => setScan(true)}><Icon name="barcode" className="accent" /><span className="small" style={{ fontWeight: 600 }}>{L('Scanner', 'Scan')}</span></button>
        <button className="card col tight" style={{ border: 0, alignItems: 'center' }} disabled={analyzing} onClick={() => fileRef.current?.click()}><Icon name="camera" className="accent" /><span className="small" style={{ fontWeight: 600 }}>{analyzing ? L('Analyse…', 'Analysing…') : L('Photo IA', 'AI photo')}</span></button>
        <button className="card col tight" style={{ border: 0, alignItems: 'center' }} onClick={() => setQuick(true)}><Icon name="bolt" className="accent" /><span className="small" style={{ fontWeight: 600 }}>{L('Saisie rapide', 'Quick add')}</span></button>
      </div>
      <input ref={fileRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void onPhoto(f); }} />
      {analyzing && <div className="banner info small"><Icon name="sparkle" />{L('Claude analyse ton assiette… (10 à 20 s)', 'Claude is analysing your plate… (10–20 s)')}</div>}

      <div className="search">
        <Icon name="search" size={18} />
        <input className="input" type="search" enterKeyHint="search" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { (e.target as HTMLInputElement).blur(); void searchOnline(); } }} placeholder={L('Aliment, marque, plat…', 'Food, brand, dish…')} aria-label={L('Rechercher un aliment', 'Search food')} />
      </div>

      {q.trim() ? (
        <div className="list">
          {local.map((f) => <FoodRow key={f.id} f={f} onClick={() => setPicked(f)} />)}
          {searched !== q.trim() && q.trim().length >= 2 && !searching && (
            <button className="card link" style={{ border: '1.5px dashed var(--line2)', background: 'transparent', padding: 12, width: '100%', textAlign: 'left' }} onClick={() => void searchOnline()}>
              <span className="icon-btn sm" style={{ background: 'var(--card2)', color: 'var(--accent)' }}><Icon name="search" size={16} /></span>
              <span className="grow small"><b>{L(`Chercher « ${q.trim()} » dans les produits du commerce`, `Search “${q.trim()}” in packaged products`)}</b><br /><span className="xs muted">{L('Marques et supermarchés, via Open Food Facts', 'Brands and supermarkets, via Open Food Facts')}</span></span>
            </button>
          )}
          {(searching || online.length > 0 || offErr) && <p className="tiny muted" style={{ marginTop: 6 }}>{L('Produits du commerce (Open Food Facts)', 'Packaged products (Open Food Facts)')}{searching ? ' …' : ''}</p>}
          {online.filter((f) => !local.some((x) => x.id === f.id)).map((f) => <FoodRow key={f.id} f={f} onClick={() => setPicked(f)} />)}
          {offErr === 'busy' && <p className="xs muted">{L('Open Food Facts est saturé ou limite les recherches : réessaie dans une minute, ou scanne le code-barres (toujours disponible).', 'Open Food Facts is busy or rate-limiting searches: try again in a minute, or scan the barcode (always available).')}</p>}
          {offErr === 'off' && <p className="xs muted">{L('Recherche en ligne indisponible pour le moment. Le scan du code-barres et les aliments de base restent disponibles.', 'Online search is unavailable right now. Barcode scanning and basic foods still work.')}</p>}
          {searched === q.trim() && !searching && !online.length && !offErr && <p className="xs muted">{L('Aucun produit trouvé en ligne.', 'No product found online.')}</p>}
          <button className="btn ghost block" onClick={() => setCreate({ name: q.trim() })}><Icon name="plus" size={16} />{L(`Créer l'aliment « ${q.trim()} »`, `Create the food “${q.trim()}”`)}</button>

        </div>
      ) : (
        <>
          <div className="seg">
            {([['recents', L('Récents', 'Recent')], ['favoris', L('Favoris', 'Favourites')], ['repas', L('Mes repas', 'My meals')]] as const).map(([k, l]) => (
              <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>
            ))}
          </div>
          {tab === 'recents' && (
            <div className="list">
              {recents.map((f) => <FoodRow key={f.id} f={f} onClick={() => setPicked(f)} />)}
              {!recents.length && (
                <>
                  <p className="xs muted">{L('Tes aliments récents apparaîtront ici. Pour commencer, les plus courants :', 'Your recent foods will show here. To start, the most common:')}</p>
                  {POPULAR.map((id) => BASE_FOODS.find((f) => f.id === id)).filter((f): f is Food => !!f).map((f) => <FoodRow key={f.id} f={f} onClick={() => setPicked(f)} />)}
                </>
              )}
            </div>
          )}
          {tab === 'favoris' && (
            <div className="list">
              {favs.map((f) => <FoodRow key={f.id} f={f} onClick={() => setPicked(f)} />)}
              {!favs.length && <div className="empty small">{L('Touche l\'étoile d\'un aliment pour le garder ici.', 'Tap a food\'s star to keep it here.')}</div>}
            </div>
          )}
          {tab === 'repas' && (
            <div className="list">
              {savedMeals.map((m) => {
                const k = m.items.reduce((a, i) => a + i.m.kcal, 0);
                return (
                  <div key={m.id} className="card link" style={{ padding: 10 }}>
                    <button className="grow" style={{ background: 'none', border: 0, padding: 0, textAlign: 'left' }} onClick={() => {
                      addLogs(m.items.map((i) => ({ ...i, id: uid('f_'), date, meal })));
                      toast(L(`« ${m.name} » ajouté`, `“${m.name}” added`));
                      nav(`/nutrition?d=${date}`);
                    }}>
                      <p className="small" style={{ fontWeight: 600 }}>{m.name}</p>
                      <p className="xs muted ellipsis">{m.items.map((i) => i.name).join(', ')}</p>
                    </button>
                    <span className="small num" style={{ fontWeight: 700 }}>{fmtKcal(k, lang)}</span>
                    <button className="icon-btn sm" style={{ background: 'none' }} aria-label={L('Supprimer', 'Delete')} onClick={() => deleteMeal(m.id)}><Icon name="close" size={14} /></button>
                  </div>
                );
              })}
              {!savedMeals.length && <div className="empty small">{L('Dans le journal, touche le nom d\'un repas puis « Enregistrer ce repas » pour le réutiliser en un appui.', 'In the diary, tap a meal\'s name then “Save this meal” to reuse it in one tap.')}</div>}
            </div>
          )}
          <button className="btn ghost block" onClick={() => setCreate({})}><Icon name="plus" size={16} />{L('Créer un aliment (depuis son étiquette)', 'Create a food (from its label)')}</button>
        </>
      )}

      {picked && <QuantitySheet food={picked} meal={meal} date={date} onClose={() => setPicked(null)} />}
      {scan && <BarcodeScanner onCode={(c) => void onCode(c)} onClose={() => setScan(false)} />}
      {create && <CreateFood init={create} onClose={() => setCreate(null)} onCreated={(f) => { remember(f); setCreate(null); setPicked(f); }} />}
      {quick && <QuickAdd date={date} meal={meal} onClose={() => setQuick(false)} onSaved={(f) => remember(f)} />}
      {photo && (
        <PhotoReview items={photo.items} note={photo.note} onClose={() => setPhoto(null)} onAdd={(items) => {
          addLogs(aiItemsToLogs(items, date, meal, () => uid('f_')));
          toast(L('Repas ajouté', 'Meal added'));
          setPhoto(null);
          nav(`/nutrition?d=${date}`);
        }} />
      )}
    </div>
  );
}

function CreateFood({ init, onClose, onCreated }: { init: { name?: string; barcode?: string }; onClose: () => void; onCreated: (f: Food) => void }) {
  const { L } = useL();
  const [name, setName] = useState(init.name ?? '');
  const [brand, setBrand] = useState('');
  const [kcal, setKcal] = useState<number | undefined>();
  const [p, setP] = useState<number | undefined>();
  const [c, setC] = useState<number | undefined>();
  const [f, setF] = useState<number | undefined>();
  const [portion, setPortion] = useState<number | undefined>();
  const [barcode, setBarcode] = useState(init.barcode ?? '');
  const est = Math.round((p ?? 0) * 4 + (c ?? 0) * 4 + (f ?? 0) * 9);
  const save = () => {
    if (!name.trim()) { toast(L('Donne un nom à l\'aliment', 'Give the food a name')); return; }
    const k = kcal ?? est;
    if (!k) { toast(L('Indique les calories pour 100 g', 'Enter the calories per 100 g')); return; }
    onCreated({
      id: uid('u_'), fr: name.trim(), en: name.trim(), brand: brand.trim() || undefined, source: 'perso', barcode: barcode || undefined,
      per100: { kcal: k, p: p ?? 0, c: c ?? 0, f: f ?? 0 },
      portion: portion ? { label: { fr: '1 portion', en: '1 serving' }, g: portion } : undefined
    });
    toast(L('Aliment créé : il reste dans tes récents', 'Food created: it stays in your recents'));
  };
  return (
    <Sheet onClose={onClose}>
      <h2 className="h2">{L('Créer un aliment', 'Create a food')}</h2>
      <p className="xs muted">{L('Recopie l\'étiquette (valeurs pour 100 g). Il sera gardé sur ton téléphone' + (init.barcode ? ' et reconnu au prochain scan.' : '.'), 'Copy the label (values per 100 g). It stays on your phone' + (init.barcode ? ' and is recognised next time you scan it.' : '.'))}</p>
      <label className="field"><span>{L('NOM', 'NAME')}</span><input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder={L('Ex. : Fromage blanc vanille', 'E.g. Vanilla quark')} /></label>
      <label className="field"><span>{L('MARQUE (FACULTATIF)', 'BRAND (OPTIONAL)')}</span><input className="input" value={brand} onChange={(e) => setBrand(e.target.value)} placeholder={L('Ex. : Milbona (Lidl)', 'E.g. Milbona (Lidl)')} /></label>
      <div className="grid2">
        <label className="field"><span>{L('KCAL / 100 G', 'KCAL / 100 G')}</span><NumInput className="input" inputMode="decimal" value={kcal} onValue={setKcal} placeholder={est ? String(est) : ''} /></label>
        <label className="field"><span>{L('PROTÉINES (G)', 'PROTEIN (G)')}</span><NumInput className="input" inputMode="decimal" value={p} onValue={setP} /></label>
        <label className="field"><span>{L('GLUCIDES (G)', 'CARBS (G)')}</span><NumInput className="input" inputMode="decimal" value={c} onValue={setC} /></label>
        <label className="field"><span>{L('LIPIDES (G)', 'FAT (G)')}</span><NumInput className="input" inputMode="decimal" value={f} onValue={setF} /></label>
        <label className="field"><span>{L('1 PORTION (G)', '1 SERVING (G)')}</span><NumInput className="input" inputMode="decimal" value={portion} onValue={setPortion} placeholder={L('facultatif', 'optional')} /></label>
        <label className="field"><span>{L('CODE-BARRES', 'BARCODE')}</span><input className="input" inputMode="numeric" value={barcode} onChange={(e) => setBarcode(e.target.value.replace(/\D/g, ''))} placeholder={L('facultatif', 'optional')} /></label>
      </div>
      <button className="btn primary lg block" onClick={save}>{L('Créer et ajouter', 'Create and add')}</button>
    </Sheet>
  );
}

function QuickAdd({ date, meal, onClose, onSaved }: { date: string; meal: MealKey; onClose: () => void; onSaved: (f: Food) => void }) {
  const { L } = useL();
  const addLogs = useStore((s) => s.addLogs);
  const [name, setName] = useState('');
  const [kcal, setKcal] = useState<number | undefined>();
  const [p, setP] = useState<number | undefined>();
  const [c, setC] = useState<number | undefined>();
  const [f, setF] = useState<number | undefined>();
  const save = () => {
    const k = kcal ?? Math.round((p ?? 0) * 4 + (c ?? 0) * 4 + (f ?? 0) * 9);
    if (!k) { toast(L('Indique au moins les calories', 'Enter at least the calories')); return; }
    const label = name.trim() || L('Saisie rapide', 'Quick add');
    addLogs([{ id: uid('f_'), date, meal, name: label, g: 100, m: { kcal: k, p: p ?? 0, c: c ?? 0, f: f ?? 0 }, source: 'perso' }]);
    if (name.trim()) onSaved({ id: uid('u_'), fr: label, en: label, source: 'perso', per100: { kcal: k, p: p ?? 0, c: c ?? 0, f: f ?? 0 }, portion: { label: { fr: '1 portion', en: '1 serving' }, g: 100 } });
    toast(L('Ajouté', 'Added'));
    onClose();
  };
  return (
    <Sheet onClose={onClose}>
      <h2 className="h2">{L('Saisie rapide', 'Quick add')}</h2>
      <label className="field"><span>{L('NOM (FACULTATIF)', 'NAME (OPTIONAL)')}</span><input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder={L('Ex. : Mafé de maman', 'E.g. Mum\'s stew')} /></label>
      <div className="grid2">
        <label className="field"><span>KCAL</span><NumInput className="input" inputMode="numeric" value={kcal} onValue={setKcal} placeholder={p || c || f ? String(Math.round((p ?? 0) * 4 + (c ?? 0) * 4 + (f ?? 0) * 9)) : ''} /></label>
        <label className="field"><span>{L('PROTÉINES (G)', 'PROTEIN (G)')}</span><NumInput className="input" inputMode="decimal" value={p} onValue={setP} /></label>
        <label className="field"><span>{L('GLUCIDES (G)', 'CARBS (G)')}</span><NumInput className="input" inputMode="decimal" value={c} onValue={setC} /></label>
        <label className="field"><span>{L('LIPIDES (G)', 'FAT (G)')}</span><NumInput className="input" inputMode="decimal" value={f} onValue={setF} /></label>
      </div>
      <p className="xs muted">{L('Avec un nom, l\'aliment est gardé dans tes récents (pour 1 portion).', 'With a name, it\'s kept in your recents (as 1 serving).')}</p>
      <button className="btn primary lg block" onClick={save}>{L('Ajouter', 'Add')}</button>
    </Sheet>
  );
}

function PhotoReview({ items: init, note, onClose, onAdd }: { items: AiMealItem[]; note: string; onClose: () => void; onAdd: (i: AiMealItem[]) => void }) {
  const { L, lang } = useL();
  const [items, setItems] = useState(init);
  const setG = (k: number, g?: number) => setItems((xs) => xs.map((x, i) => {
    if (i !== k || !g) return x;
    const base = init[k];
    const f = g / (base.g || 1);
    return { ...x, g, kcal: Math.round(base.kcal * f), p: r1(base.p * f), c: r1(base.c * f), f: r1(base.f * f) };
  }));
  const total = items.reduce((a, i) => ({ kcal: a.kcal + i.kcal, p: a.p + i.p, c: a.c + i.c, f: a.f + i.f }), { kcal: 0, p: 0, c: 0, f: 0 });
  return (
    <Sheet onClose={onClose}>
      <div className="row between"><h2 className="h2">{L('Ton assiette', 'Your plate')}</h2><span className="tag cyan">{L('IA', 'AI')}</span></div>
      {note && <p className="xs muted">{note}</p>}
      <p className="xs muted">{L('Corrige les grammes si besoin : les calories suivent.', 'Adjust the grams if needed: calories follow.')}</p>
      {items.map((it, k) => (
        <div key={k} className="row">
          <div className="grow"><p className="small" style={{ fontWeight: 600 }}>{it.name}</p><p className="xs muted num">{fmtKcal(it.kcal, lang)} kcal · P {fmtNum(it.p, lang)} · {L('G', 'C')} {fmtNum(it.c, lang)} · {L('L', 'F')} {fmtNum(it.f, lang)}</p></div>
          <NumInput className="cell" style={{ width: 76 }} inputMode="numeric" value={it.g} onValue={(g) => setG(k, g)} aria-label={L('Grammes', 'Grams')} />
          <span className="xs muted">g</span>
          <button className="icon-btn sm" style={{ background: 'none' }} aria-label={L('Retirer', 'Remove')} onClick={() => setItems((xs) => xs.filter((_, i) => i !== k))}><Icon name="close" size={14} /></button>
        </div>
      ))}
      <div className="card row between"><span className="h3">Total</span><span className="small num" style={{ fontWeight: 700 }}>{fmtKcal(total.kcal, lang)} kcal · P {Math.round(total.p)} · {L('G', 'C')} {Math.round(total.c)} · {L('L', 'F')} {Math.round(total.f)}</span></div>
      <button className="btn primary lg block" disabled={!items.length} onClick={() => onAdd(items)}>{L(`Ajouter ${items.length} aliment${items.length > 1 ? 's' : ''}`, `Add ${items.length} item${items.length > 1 ? 's' : ''}`)}</button>
    </Sheet>
  );
}
