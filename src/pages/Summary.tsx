import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useStore } from '../lib/store';
import { useL, fmtNum } from '../lib/i18n';
import { exName, getEx, getTemplate } from '../lib/exercises';
import { fmtLong, fmtMinutes } from '../lib/dates';
import { doneSets, fmtSet, prsOf, sessionKm, sessionSets, sessionVolume } from '../lib/training';
import { useStartWorkout } from '../lib/useStart';
import { Icon, TopBar, toast } from '../components/ui';
import { Thumb } from '../components/Media';

export default function Summary() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const { L, lang } = useL();
  const nav = useNavigate();
  const start = useStartWorkout();
  const sessions = useStore((s) => s.sessions);
  const del = useStore((s) => s.deleteSession);
  const s = sessions.find((x) => x.id === id);
  if (!s) return <div className="page"><TopBar title="?" /><div className="empty">{L('Séance introuvable.', 'Workout not found.')}</div></div>;
  const isNew = params.get('new') === '1';
  const vol = sessionVolume(s);
  const prs = prsOf(s, sessions);
  const prevSame = [...sessions].filter((x) => x.templateId && x.templateId === s.templateId && x.start < s.start).pop();
  const prevVol = prevSame ? sessionVolume(prevSame) : 0;
  const km = sessionKm(s);

  const shareText = () => [
    `${s.name} — ${fmtLong(s.start, lang)}`,
    s.end ? `${L('Durée', 'Time')} : ${fmtMinutes(s.end - s.start, lang)}` : '',
    vol ? `${L('Volume', 'Volume')} : ${fmtNum(vol / 1000, lang)} t` : '',
    ...s.entries.map((e) => `• ${e.label ?? exName(getEx(e.ex), lang)} : ${doneSets(e).map((st) => fmtSet(st, getEx(e.ex), lang, e.target?.time)).join(', ')}`),
    '', L('Noté avec Carnet Sport', 'Logged with Carnet Sport')
  ].filter((x) => x !== '').join('\n');

  return (
    <div className="page">
      <TopBar title={isNew ? L('Bilan', 'Summary') : L('Séance', 'Workout')} onBack={() => (isNew ? nav('/') : nav(-1))} />
      {isNew && (
        <section className="banner accent" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 4, padding: 18 }}>
          <p className="tiny">{L('Séance enregistrée', 'Workout saved')}</p>
          <h1 className="display" style={{ fontSize: 26 }}>{prs.length ? L('Nouveau record !', 'New personal best!') : L('Bien joué !', 'Well done!')}</h1>
          <p className="small">{prs.length ? L(`${prs.length} record${prs.length > 1 ? 's' : ''} battu${prs.length > 1 ? 's' : ''} aujourd'hui.`, `${prs.length} record${prs.length > 1 ? 's' : ''} beaten today.`) : L('Chaque séance compte. Récupère bien.', 'Every session counts. Recover well.')}</p>
        </section>
      )}
      <div>
        <h1 className="h1" style={{ fontSize: 24 }}>{s.name}</h1>
        <p className="small muted" style={{ marginTop: 4 }}>{fmtLong(s.start, lang)}{s.phase ? ` · ${s.phase}` : ''}{s.imported ? L(' · importée', ' · imported') : ''}</p>
      </div>
      <div className="grid3">
        <div className="card stat"><div className="v">{s.end ? fmtMinutes(s.end - s.start, lang) : '—'}</div><div className="l">{L('durée', 'time')}</div></div>
        <div className="card stat"><div className="v">{km ? `${fmtNum(km, lang)} km` : `${fmtNum(vol / 1000, lang)} t`}</div><div className="l">{km ? L('distance', 'distance') : L('volume', 'volume')}</div></div>
        <div className="card stat"><div className="v">{sessionSets(s)}</div><div className="l">{L('séries', 'sets')}</div></div>
      </div>
      {prevSame && prevVol > 0 && vol > 0 && (
        <p className="small" style={{ color: vol >= prevVol ? 'var(--accent)' : 'var(--muted)' }}>
          {vol >= prevVol ? '↑' : '↓'} {fmtNum(Math.abs(((vol - prevVol) / prevVol) * 100), lang, 0)} % {L('de volume par rapport à la dernière fois', 'volume vs. last time')}
        </p>
      )}
      {prs.length > 0 && (
        <section className="card col">
          <h2 className="h3 row"><Icon name="trophy" size={18} className="accent" />{L('Records', 'Personal bests')}</h2>
          {prs.map((p) => (
            <div key={p.ex} className="row between small"><span className="ellipsis">{exName(getEx(p.ex), lang)}</span><span className="accent" style={{ fontWeight: 700, flex: 'none' }}>{fmtNum(p.kg, lang)} × {p.reps} · 1RM {fmtNum(p.now, lang, 0)} kg</span></div>
          ))}
        </section>
      )}
      <section className="list">
        {s.entries.map((e, i) => {
          const ex = getEx(e.ex);
          return (
            <Link key={i} to={`/exercice/${ex.id}`} className="card link" style={{ padding: 8, alignItems: 'flex-start' }}>
              <Thumb ex={ex} size={52} />
              <div className="grow">
                <p className="h3 clamp2">{e.label ?? exName(ex, lang)}</p>
                <p className="xs soft" style={{ marginTop: 3 }}>{doneSets(e).map((st) => fmtSet(st, ex, lang, e.target?.time) + (st.rpe ? ` @${st.rpe}` : '')).join(' · ') || '—'}</p>
                {e.note && <p className="xs muted" style={{ marginTop: 3 }}>{e.note}</p>}
              </div>
            </Link>
          );
        })}
      </section>
      {(s.cardioMin || s.rpe || s.notes) && (
        <section className="card col small">
          {s.cardioMin ? <p>{L('Cardio après la séance', 'Post-workout cardio')} : <b>{s.cardioMin} min</b></p> : null}
          {s.rpe ? <p>{L('Difficulté ressentie', 'Perceived effort')} : <b>{s.rpe}/10</b></p> : null}
          {s.notes && <p className="soft">{s.notes}</p>}
        </section>
      )}
      <div className="row">
        <button className="btn" style={{ flex: 1 }} onClick={async () => {
          const text = shareText();
          try {
            if (navigator.share) await navigator.share({ text });
            else { await navigator.clipboard.writeText(text); toast(L('Copié', 'Copied')); }
          } catch { /* annulé */ }
        }}><Icon name="share" size={18} />{L('Partager', 'Share')}</button>
        {getTemplate(s.templateId) && <button className="btn" style={{ flex: 1 }} onClick={() => start(getTemplate(s.templateId), s.programId)}><Icon name="play" size={16} />{L('Refaire', 'Repeat')}</button>}
      </div>
      <button className="btn danger block" onClick={() => { if (window.confirm(L('Supprimer cette séance de l\'historique ?', 'Delete this workout from history?'))) { del(s.id); nav('/progres?tab=historique', { replace: true }); } }}>
        <Icon name="trash" size={18} />{L('Supprimer', 'Delete')}
      </button>
    </div>
  );
}
