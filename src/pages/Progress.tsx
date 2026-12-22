import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { uid, useStore } from '../lib/store';
import { useL, fmtNum } from '../lib/i18n';
import { exName, getEx } from '../lib/exercises';
import { addDays, fmtDay, fmtShort, isoDate, mondayOf, parseIso, today } from '../lib/dates';
import { bestOf, doneSets, sessionKm, sessionVolume } from '../lib/training';
import { Icon, LineChart, Sheet, toast } from '../components/ui';
import { Thumb } from '../components/Media';

function Body() {
  const { L, lang } = useL();
  const [params, setParams] = useSearchParams();
  const body = useStore((s) => s.body);
  const sessions = useStore((s) => s.sessions);
  const saveBody = useStore((s) => s.saveBody);
  const deleteBody = useStore((s) => s.deleteBody);
  const settings = useStore((s) => s.settings);
  const setSettings = useStore((s) => s.setSettings);
  const [date, setDate] = useState(today());
  const [kg, setKg] = useState('');
  const [waist, setWaist] = useState('');
  const open = params.get('pesee') === '1';
  const close = () => setParams({ tab: 'corps' }, { replace: true });

  const weeks = useMemo(() => {
    const map = new Map<string, { kgs: number[]; waist?: number }>();
    for (const b of body) {
      const k = isoDate(mondayOf(parseIso(b.date)));
      const w = map.get(k) ?? { kgs: [] };
      if (b.kg) w.kgs.push(b.kg);
      if (b.waist) w.waist = b.waist;
      map.set(k, w);
    }
    const keys = [...map.keys()].sort();
    let prev: number | null = null;
    return keys.map((k) => {
      const w = map.get(k)!;
      const avg = w.kgs.length ? w.kgs.reduce((a, b) => a + b, 0) / w.kgs.length : null;
      const delta = avg != null && prev != null ? avg - prev : null;
      if (avg != null) prev = avg;
      const start = parseIso(k).getTime();
      const end = addDays(parseIso(k), 7).getTime();
      const ws = sessions.filter((s) => s.start >= start && s.start < end);
      return { k, avg, delta, waist: w.waist, n: w.kgs.length, sessions: ws.length, cardio: ws.filter((s) => s.cardioMin || sessionKm(s) || s.entries.some((e) => getEx(e.ex).mode === 'cardio')).length };
    }).reverse();
  }, [body, sessions]);

  const withAvg = weeks.filter((w) => w.avg != null).slice().reverse();
  const current = withAvg[withAvg.length - 1]?.avg ?? null;
  const first = withAvg[0]?.avg ?? null;
  const rate = withAvg.length >= 2 && first != null && current != null ? (current - first) / (withAvg.length - 1) : null;
  const target = settings.targetKg;

  const submit = () => {
    const k = Number(kg.replace(',', '.'));
    const w = Number(waist.replace(',', '.'));
    if (!k && !w) { toast(L('Entre un poids ou un tour de taille', 'Enter a weight or a waist size')); return; }
    saveBody({ id: uid('b_'), date, kg: k || undefined, waist: w || undefined });
    setKg(''); setWaist('');
    toast(L('Mesure enregistrée', 'Entry saved'));
    close();
  };

  return (
    <>
      <div className="grid3">
        <div className="card stat"><div className="v">{current != null ? fmtNum(current, lang) : '—'}</div><div className="l">{L('kg (moy. semaine)', 'kg (weekly avg)')}</div></div>
        <div className="card stat"><div className="v" style={{ color: rate != null && rate < 0 ? 'var(--accent)' : undefined }}>{rate != null ? `${rate > 0 ? '+' : ''}${fmtNum(rate, lang, 2)}` : '—'}</div><div className="l">{L('kg / semaine', 'kg / week')}</div></div>
        <div className="card stat"><div className="v">{target && current != null ? fmtNum(current - target, lang) : '—'}</div><div className="l">{target ? L(`kg avant ${fmtNum(target, lang)}`, `kg to ${fmtNum(target, 'en')}`) : L('objectif ?', 'goal?')}</div></div>
      </div>
      <div className="row">
        <button className="btn primary lg" style={{ flex: 1 }} onClick={() => setParams({ tab: 'corps', pesee: '1' })}><Icon name="scale" size={18} />{L('Ajouter une pesée', 'Add a weigh-in')}</button>
        <button className="btn lg" onClick={() => {
          const v = window.prompt(L('Poids visé (kg)', 'Target weight (kg)'), target ? String(target) : '');
          if (v != null) setSettings({ targetKg: Number(v.replace(',', '.')) || undefined });
        }}>{L('Objectif', 'Goal')}</button>
      </div>
      <p className="xs muted">{L('Conseil : pèse-toi 3 matins par semaine, à jeun, sur la même balance. La moyenne de la semaine compte, pas le chiffre du jour.', 'Tip: weigh yourself 3 mornings a week, fasted, on the same scale. The weekly average matters, not the daily number.')}</p>

      {withAvg.length >= 2 && (
        <div className="card">
          <p className="xs muted" style={{ marginBottom: 6 }}>{L('Moyenne hebdomadaire (kg)', 'Weekly average (kg)')}</p>
          <LineChart points={withAvg.map((w) => ({ x: parseIso(w.k).getTime(), y: w.avg!, label: fmtShort(parseIso(w.k), lang) }))} fmt={(v) => fmtNum(v, lang)} />
        </div>
      )}

      <section className="col">
        <h2 className="h2">{L('Semaine par semaine', 'Week by week')}</h2>
        {weeks.length === 0 && <div className="empty small">{L('Aucune pesée pour l\'instant.', 'No weigh-ins yet.')}</div>}
        {weeks.length > 0 && (
          <div className="card" style={{ padding: 0, overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead><tr className="xs muted" style={{ textAlign: 'right' }}>
                <th style={{ textAlign: 'left', padding: '10px 12px' }}>{L('Semaine', 'Week')}</th><th style={{ padding: 10 }}>{L('Moy.', 'Avg')}</th><th style={{ padding: 10 }}>{L('Écart', 'Δ')}</th><th style={{ padding: 10 }}>{L('Taille', 'Waist')}</th><th style={{ padding: '10px 12px' }}>{L('Séances', 'Sessions')}</th>
              </tr></thead>
              <tbody>
                {weeks.map((w) => (
                  <tr key={w.k} style={{ borderTop: '1px solid var(--line)', textAlign: 'right' }} className="num">
                    <td style={{ textAlign: 'left', padding: '10px 12px' }}>{fmtShort(parseIso(w.k), lang)}</td>
                    <td style={{ padding: 10, fontWeight: 600 }}>{w.avg != null ? fmtNum(w.avg, lang) : '—'}<span className="xs muted"> ({w.n})</span></td>
                    <td style={{ padding: 10, color: w.delta != null && w.delta < 0 ? 'var(--accent)' : w.delta ? 'var(--orange)' : undefined }}>{w.delta != null ? `${w.delta > 0 ? '+' : ''}${fmtNum(w.delta, lang)}` : '—'}</td>
                    <td style={{ padding: 10 }}>{w.waist ? `${fmtNum(w.waist, lang)}` : '—'}</td>
                    <td style={{ padding: '10px 12px' }}>{w.sessions}{w.cardio ? ` + ${w.cardio}♥` : ''}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {body.length > 0 && (
        <details className="card">
          <summary className="row between"><span className="h3">{L('Toutes les mesures', 'All entries')} ({body.length})</span><Icon name="down" size={18} /></summary>
          <div className="col" style={{ marginTop: 10 }}>
            {body.slice().reverse().map((b) => (
              <div key={b.id} className="row between small">
                <span className="muted">{fmtDay(parseIso(b.date), lang)}</span>
                <span>{b.kg ? `${fmtNum(b.kg, lang)} kg` : ''}{b.kg && b.waist ? ' · ' : ''}{b.waist ? `${fmtNum(b.waist, lang)} cm` : ''}</span>
                <button className="icon-btn sm" style={{ background: 'none' }} aria-label={L('Supprimer', 'Delete')} onClick={() => deleteBody(b.id)}><Icon name="close" size={14} /></button>
              </div>
            ))}
          </div>
        </details>
      )}

      {open && (
        <Sheet onClose={close}>
          <h2 className="h2">{L('Nouvelle mesure', 'New entry')}</h2>
          <label className="field"><span>DATE</span><input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value || today())} /></label>
          <div className="grid2">
            <label className="field"><span>{L('POIDS (KG)', 'WEIGHT (KG)')}</span><input className="input" inputMode="decimal" autoFocus value={kg} onChange={(e) => setKg(e.target.value)} placeholder="82,4" /></label>
            <label className="field"><span>{L('TOUR DE TAILLE (CM)', 'WAIST (CM)')}</span><input className="input" inputMode="decimal" value={waist} onChange={(e) => setWaist(e.target.value)} placeholder={L('facultatif', 'optional')} /></label>
          </div>
          <button className="btn primary lg block" onClick={submit}>{L('Enregistrer', 'Save')}</button>
        </Sheet>
      )}
    </>
  );
}

function Perfs() {
  const { L, lang } = useL();
  const sessions = useStore((s) => s.sessions);
  const rows = useMemo(() => {
    const last = new Map<string, number>();
    const count = new Map<string, number>();
    for (const s of sessions) for (const e of s.entries) {
      if (!doneSets(e).length) continue;
      last.set(e.ex, s.start);
      count.set(e.ex, (count.get(e.ex) ?? 0) + 1);
    }
    return [...last.entries()].sort((a, b) => b[1] - a[1]).map(([ex, t]) => ({ ex, t, n: count.get(ex)!, best: bestOf(sessions, ex) }));
  }, [sessions]);
  if (!rows.length) return <div className="empty small">{L('Tes records apparaîtront après ta première séance.', 'Your records will show up after your first workout.')}</div>;
  return (
    <div className="list">
      {rows.map((r) => {
        const ex = getEx(r.ex);
        return (
          <Link key={r.ex} to={`/exercice/${r.ex}`} className="card link" style={{ padding: 8 }}>
            <Thumb ex={ex} size={52} />
            <div className="grow">
              <p className="h3 clamp2">{exName(ex, lang)}</p>
              <p className="xs muted">{r.n} {L('séances', 'sessions')} · {L('dernière', 'last')} {fmtShort(r.t, lang)}</p>
            </div>
            {r.best.set && <div style={{ textAlign: 'right' }}><p className="small" style={{ fontWeight: 700 }}>{fmtNum(r.best.set.kg!, lang)} × {r.best.set.reps}</p><p className="xs muted">1RM {fmtNum(r.best.e1rm, lang, 0)}</p></div>}
          </Link>
        );
      })}
    </div>
  );
}

function History() {
  const { L, lang } = useL();
  const sessions = useStore((s) => s.sessions);
  const groups = useMemo(() => {
    const g = new Map<string, typeof sessions>();
    for (const s of sessions.slice().reverse()) {
      const d = new Date(s.start);
      const k = d.toLocaleDateString(lang === 'en' ? 'en-GB' : 'fr-FR', { month: 'long', year: 'numeric' });
      g.set(k, [...(g.get(k) ?? []), s]);
    }
    return [...g.entries()];
  }, [sessions, lang]);
  if (!sessions.length) return <div className="empty small">{L('Aucune séance enregistrée.', 'No workouts yet.')}</div>;
  return (
    <>
      {groups.map(([month, list]) => (
        <section key={month} className="col">
          <h2 className="h3" style={{ textTransform: 'capitalize' }}>{month} <span className="muted small">· {list.length}</span></h2>
          <div className="list">
            {list.map((s) => (
              <Link key={s.id} to={`/bilan/${s.id}`} className="card link" style={{ padding: 8 }}>
                {s.entries[0] ? <Thumb ex={getEx(s.entries[0].ex)} size={48} /> : <span className="thumb" style={{ width: 48, height: 48 }} />}
                <div className="grow"><p className="h3 ellipsis">{s.name}</p><p className="xs muted">{fmtDay(s.start, lang)} · {s.entries.length} {L('exercices', 'exercises')}</p></div>
                <span className="small" style={{ fontWeight: 600 }}>{sessionVolume(s) ? `${fmtNum(sessionVolume(s) / 1000, lang)} t` : ''}</span>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </>
  );
}

export default function Progress() {
  const { L } = useL();
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') ?? (params.get('pesee') ? 'corps' : 'corps');
  return (
    <div className="page">
      <h1 className="h1">{L('Progrès', 'Progress')}</h1>
      <div className="seg" role="tablist">
        {[['corps', L('Corps', 'Body')], ['perfs', L('Records', 'Records')], ['historique', L('Historique', 'History')]].map(([id, l]) => (
          <button key={id} role="tab" aria-selected={tab === id} className={tab === id ? 'on' : ''} onClick={() => setParams({ tab: id }, { replace: true })}>{l}</button>
        ))}
      </div>
      {tab === 'corps' && <Body />}
      {tab === 'perfs' && <Perfs />}
      {tab === 'historique' && <History />}
    </div>
  );
}
