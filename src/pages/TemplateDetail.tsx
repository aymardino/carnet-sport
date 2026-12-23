import { SaveToggle } from './AddWorkout';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import type { Template, TemplateItem } from '../types';
import { uid, useStore } from '../lib/store';
import { useL, tx as txl } from '../lib/i18n';
import { exName, getEx, getProgram, getTemplate, youtubeUrl } from '../lib/exercises';
import { LEVELS, PLACES, TYPES } from '../lib/labels';
import { fmtSec } from '../lib/dates';
import { doneSets, fmtSet, lastEntry, phaseAt, suggest } from '../lib/training';
import { useStartWorkout } from '../lib/useStart';
import { Icon, TopBar, toast } from '../components/ui';
import { MuscleMap, Thumb } from '../components/Media';

export function itemTarget(it: TemplateItem, L: (a: string, b: string) => string) {
  const ex = getEx(it.ex);
  const range = it.min === it.max ? `${it.max}` : `${it.min}-${it.max}`;
  const unit = it.time || ex.mode === 'duree' ? ' s' : ex.mode === 'cardio' ? ' min' : '';
  return `${it.sets} × ${range}${unit}${it.kg ? ` · ${it.kg} kg` : ''}${it.rest ? ` · ${L('repos', 'rest')} ${fmtSec(it.rest)}` : ''}`;
}

export function copyTemplate(t: Template, lang: 'fr' | 'en') {
  const nt: Template = { ...structuredClone(t), id: uid('t_'), builtin: false, createdAt: Date.now(), name: (typeof t.name === 'string' ? t.name : t.name[lang]) };
  useStore.getState().saveTemplate(nt);
  return nt.id;
}

export default function TemplateDetail() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const { L, tx, lang } = useL();
  const nav = useNavigate();
  const start = useStartWorkout();
  const sessions = useStore((s) => s.sessions);
  const settings = useStore((s) => s.settings);
  const activeProgram = useStore((s) => s.activeProgram);
  const del = useStore((s) => s.deleteTemplate);
  useStore((s) => s.templates);
  const t = getTemplate(id);
  if (!t) return <div className="page"><TopBar title="?" /><div className="empty">{L('Séance introuvable.', 'Session not found.')}</div></div>;
  const programId = params.get('p') ?? undefined;
  const phase = phaseAt(getProgram(programId ?? activeProgram?.id), activeProgram, new Date(), lang);
  const deload = phase?.kind === 'decharge';
  const muscles = new Set(t.items.flatMap((i) => getEx(i.ex).p));
  const second = new Set(t.items.flatMap((i) => getEx(i.ex).s));

  return (
    <div className="page" style={{ paddingBottom: 190 }}>
      <TopBar title={L('Aperçu de la séance', 'Session preview')} right={
        t.builtin
          ? <button className="btn sm" onClick={() => { const nid = copyTemplate(t, lang); toast(L('Copiée dans « Mes séances »', 'Copied to “Mine”')); nav(`/creer/${nid}`); }}><Icon name="copy" size={16} />{L('Copier', 'Copy')}</button>
          : <Link to={`/creer/${t.id}`} className="btn sm"><Icon name="edit" size={16} />{L('Modifier', 'Edit')}</Link>
      } />

      <section className="card row" style={{ padding: 14 }}>
        <MuscleMap p={[...muscles]} s={[...second]} size={84} />
        <div className="grow">
          <p className="xs muted" style={{ fontWeight: 600 }}>{tx(TYPES[t.type])} · {tx(PLACES[t.place])} · {tx(LEVELS[t.level])}</p>
          <h1 className="display" style={{ fontSize: 22, marginTop: 2 }}>{tx(t.name)}</h1>
          <p className="small soft" style={{ marginTop: 4 }}>{t.items.length} {L('exercices', 'exercises')} · {t.items.reduce((n, i) => n + i.sets, 0)} {L('séries', 'sets')} · ~{t.duration} min</p>
        </div>
      </section>
      {t.desc && <p className="soft small">{tx(t.desc)}</p>}
      {t.builtin && <div className="row between"><span className="xs muted">{L('Garde-la dans « Mes séances » pour la retrouver vite.', 'Keep it in “My sessions” to find it fast.')}</span><SaveToggle id={t.id} /></div>}
      {deload && <div className="banner info small"><Icon name="pulse" />{L('Semaine de décharge : séries divisées par deux, charges −10 %.', 'Deload week: half the sets, weights −10%.')}</div>}

      {t.warmup.length > 0 && (
        <section className="col">
          <h2 className="h2">{L('Échauffement', 'Warm-up')}</h2>
          <div className="list">
            {t.warmup.map((w, i) => {
              const ex = getEx(w.ex);
              return (
                <div key={i} className="card link" style={{ padding: 8 }}>
                  <Link to={`/exercice/${ex.id}`} className="row grow" style={{ gap: 12 }}>
                    <Thumb ex={ex} size={48} />
                    <div className="grow"><p className="h3 clamp2">{exName(ex, lang)}</p><p className="xs muted">{tx(w.dose)}</p></div>
                  </Link>
                  <a className="icon-btn sm" href={youtubeUrl(ex, lang)} target="_blank" rel="noreferrer" aria-label={L('Vidéo', 'Video')}><Icon name="video" size={18} /></a>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <section className="col">
        <h2 className="h2">{L('Exercices', 'Exercises')}</h2>
        <div className="list">
          {t.items.map((it, i) => {
            const ex = getEx(it.ex);
            const last = lastEntry(sessions, it.ex, it.label ? txl(it.label, 'fr') : undefined)?.entry;
            const sug = suggest(it, ex, last, deload, settings, lang);
            const prevSs = i > 0 && t.items[i - 1].ss;
            return (
              <Link key={i} to={`/exercice/${ex.id}`} className="card" style={{ padding: 10, display: 'flex', flexDirection: 'column', gap: 8, marginTop: prevSs ? -4 : 0, borderTopLeftRadius: prevSs ? 4 : undefined, borderTopRightRadius: prevSs ? 4 : undefined }}>
                <div className="row" style={{ gap: 12 }}>
                  <Thumb ex={ex} size={60} />
                  <div className="grow">
                    {(it.ss || prevSs) && <span className="tiny accent">Superset</span>}
                    <p className="h3 clamp2">{it.label ? tx(it.label) : exName(ex, lang)}</p>
                    <p className="xs muted" style={{ marginTop: 2 }}>{itemTarget(it, L)}</p>
                  </div>
                </div>
                {last && <p className="xs soft">{L('Dernière fois', 'Last time')} : {doneSets(last).map((s) => fmtSet(s, ex, lang, it.time)).join(' · ')}</p>}
                <p className="xs" style={{ color: sug.kind === 'up' ? 'var(--accent)' : 'var(--muted)' }}>{sug.kind === 'up' ? '↑ ' : ''}{sug.text}</p>
                {it.note && <p className="xs muted">{L('Note', 'Note')} : {tx(it.note)}</p>}
              </Link>
            );
          })}
        </div>
        {t.cardioAfter && <div className="card small soft row"><Icon name="pulse" />{L('Cardio après la séance (marche inclinée, vélo…)', 'Cardio after the session (incline walk, bike…)')}</div>}
      </section>

      {!t.builtin && (
        <button className="btn danger block" onClick={() => { if (window.confirm(L('Supprimer cette séance ?', 'Delete this session?'))) { del(t.id); nav('/seances?tab=mes'); } }}>
          <Icon name="trash" size={18} />{L('Supprimer la séance', 'Delete session')}
        </button>
      )}

      <div className="sticky-bottom above-nav"><div>
        <button className="btn primary lg block" onClick={() => start(t, programId)}><Icon name="play" size={16} />{L('Commencer la séance', 'Start session')}</button>
      </div></div>
    </div>
  );
}
