import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useStore } from '../lib/store';
import { useL, fmtNum } from '../lib/i18n';
import { exName, getEx, getProgram, getTemplate } from '../lib/exercises';
import { WEEKDAYS } from '../lib/labels';
import { fmtLong, fmtMinutes } from '../lib/dates';
import { compareEntry, dayPlan, doneSets, fmtSet, lastEntry, prsOf, sessionKm, sessionName, sessionSets, sessionVolume } from '../lib/training';
import { useStartWorkout } from '../lib/useStart';
import { Icon, TopBar, toast } from '../components/ui';
import { SessionMap, Thumb } from '../components/Media';

export default function Summary() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const { L, lang, tx } = useL();
  const nav = useNavigate();
  const start = useStartWorkout();
  const sessions = useStore((s) => s.sessions);
  const del = useStore((s) => s.deleteSession);
  const activeProgram = useStore((s) => s.activeProgram);
  const catchUp = useStore((s) => s.settings.catchUp !== false);
  const s = sessions.find((x) => x.id === id);
  if (!s) return <div className="page"><TopBar title="?" /><div className="empty">{L('Séance introuvable.', 'Workout not found.')}</div></div>;
  const isNew = params.get('new') === '1';
  const vol = sessionVolume(s);
  const prs = prsOf(s, sessions);
  const before = sessions.filter((x) => x.start < s.start);
  const rows = s.entries.map((e) => {
    const ex = getEx(e.ex);
    const prev = s.deload ? undefined : lastEntry(before, e.ex, e.variant)?.entry;
    return { e, ex, cmp: prev && doneSets(e).length ? compareEntry(e, prev, ex, lang) : undefined, pr: prs.some((p) => p.ex === e.ex) };
  });
  const up = rows.filter((r) => r.cmp?.dir === 1).length;
  const compared = rows.filter((r) => r.cmp).length;
  // la suite du programme, après une séance qu'on vient de finir
  const program = isNew ? getProgram(activeProgram?.id) : undefined;
  const next = program ? dayPlan(program, sessions, new Date(), catchUp) : undefined;
  const nextDay = next?.nextWeekday ? tx(WEEKDAYS[(next.nextWeekday - 1) % 7]) : '';
  const km = sessionKm(s);

  const shareText = () => [
    `${sessionName(s)}, ${fmtLong(s.start, lang)}`,
    s.end ? `${L('Durée', 'Time')} : ${fmtMinutes(s.end - s.start, lang)}` : '',
    vol ? `${L('Volume', 'Volume')} : ${fmtNum(vol / 1000, lang)} t` : '',
    ...s.entries.map((e) => `${e.label ?? exName(getEx(e.ex), lang)} : ${doneSets(e).map((st) => fmtSet(st, getEx(e.ex), lang, e.target?.time)).join(', ')}`),
    '', L('Noté avec Forge', 'Logged with Forge')
  ].filter((x) => x !== '').join('\n');

  return (
    <div className="page">
      <TopBar title={isNew ? L('Bilan', 'Summary') : L('Séance', 'Workout')} onBack={() => (isNew ? nav('/') : nav(-1))} />
      <div>
        <h1 className="title-xl">{sessionName(s)}</h1>
        <p className="small muted" style={{ marginTop: 4 }}>{isNew ? L('Enregistrée. ', 'Saved. ') : ''}{fmtLong(s.start, lang)}{s.phase ? ` · ${s.phase}` : ''}{s.imported ? L(' · importée', ' · imported') : ''}</p>
      </div>
      <div className="stats">
        <div className="stat"><div className="v">{s.end ? fmtMinutes(s.end - s.start, lang) : '—'}</div><div className="l">{L('durée', 'time')}</div></div>
        <div className="stat"><div className="v">{km ? `${fmtNum(km, lang)} km` : `${fmtNum(vol / 1000, lang)} t`}</div><div className="l">{km ? L('distance', 'distance') : L('soulevées', 'lifted')}</div></div>
        <div className="stat"><div className="v">{sessionSets(s)}</div><div className="l">{L('séries', 'sets')}</div></div>
      </div>
      <section className="col">
        <div>
          <h2 className="h2">{up ? L(`${up} exercice${up > 1 ? 's' : ''} en progrès`, `${up} exercise${up > 1 ? 's' : ''} improved`) : L('Tes exercices', 'Your exercises')}</h2>
          <p className="small muted" style={{ marginTop: 2 }}>{s.deload ? L('Semaine de décharge : charges allégées exprès, donc pas de comparaison.', 'Deload week: lighter on purpose, so no comparison.')
            : compared ? L('Comparé à la dernière fois que tu les as faits.', 'Compared with the last time you did them.')
              : L('La prochaine fois, tu verras ici ta progression.', 'Next time, you will see your progress here.')}</p>
        </div>
        <div className="list">
          {rows.map(({ e, ex, cmp, pr }, i) => (
            <Link key={i} to={`/exercice/${ex.id}`} className="card link" style={{ padding: 8 }}>
              <Thumb ex={ex} size={52} />
              <div className="grow">
                <p className="h3 clamp2">{e.label ?? exName(ex, lang)}</p>
                <p className="small muted num" style={{ marginTop: 2 }}>{doneSets(e).map((st) => fmtSet(st, ex, lang, e.target?.time)).join(', ') || '—'}</p>
                {e.note && <p className="small soft" style={{ marginTop: 2 }}>{e.note}</p>}
              </div>
              {(cmp || pr) && (
                <div style={{ textAlign: 'right', flex: 'none' }}>
                  {cmp && !(pr && cmp.dir <= 0) && <p className={`num ${cmp.dir > 0 ? '' : 'muted'}`} style={{ fontWeight: cmp.dir > 0 ? 700 : 500 }}>{cmp.text}</p>}
                  {pr && <p className="small soft">{L('record', 'record')}</p>}
                </div>
              )}
            </Link>
          ))}
        </div>
      </section>
      {(s.cardioMin || s.rpe || s.notes) && (
        <section className="col small">
          {s.cardioMin ? <p>{L('Cardio après la séance', 'Post-workout cardio')} : <b>{s.cardioMin} min</b></p> : null}
          {s.rpe ? <p>{L('Difficulté', 'Effort')} : <b>{s.rpe}/10</b></p> : null}
          {s.notes && <p className="soft">{s.notes}</p>}
        </section>
      )}
      {next?.template && program && (
        <section className="col">
          <h2 className="h2">{L('Prochaine séance', 'Next workout')}</h2>
          <div className="list">
            <Link to={`/seance/${next.template.id}?p=${program.id}`} className="card link">
              <SessionMap ids={next.template.items.map((x) => x.ex)} size={52} />
              <div className="grow">
                <p className="h3 clamp2">{tx(next.template.name)}</p>
                <p className="small muted" style={{ marginTop: 2 }}>{nextDay ? `${nextDay}, ` : ''}{next.template.items.length} {L('exercices', 'exercises')}, {L('environ', 'about')} {next.template.duration} min</p>
              </div>
              <Icon name="next" size={18} className="muted" />
            </Link>
          </div>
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
        {isNew && <button className="btn primary" style={{ flex: 1 }} onClick={() => nav('/')}>{L('Retour à l\'accueil', 'Back home')}</button>}
        {!isNew && getTemplate(s.templateId) && <button className="btn" style={{ flex: 1 }} onClick={() => start(getTemplate(s.templateId), s.programId)}><Icon name="play" size={16} />{L('Refaire', 'Repeat')}</button>}
      </div>
      <button className="linkish muted" style={{ alignSelf: 'center' }} onClick={() => { if (window.confirm(L('Supprimer cette séance de l\'historique ?', 'Delete this workout from history?'))) { del(s.id); nav('/progres?tab=historique', { replace: true }); } }}>
        {L('Supprimer cette séance', 'Delete this workout')}
      </button>
    </div>
  );
}
