import { useMemo } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import type { Place, Program, Template } from '../types';
import { useStore } from '../lib/store';
import { useL } from '../lib/i18n';
import { getEx, getTemplate, usePrograms, useTemplates } from '../lib/exercises';
import { GOALS, LEVELS, PLACES, TYPES } from '../lib/labels';
import { Icon, TopBar, toast } from '../components/ui';
import { Thumb } from '../components/Media';

/* Ce que la personne veut travailler : un but, une zone du corps ou un style */
type Obj = { id: string; fr: string; en: string; icon: string; group: 'but' | 'zone' | 'style' };
const OBJECTIVES: Obj[] = [
  { id: 'seche', fr: 'Perdre du gras (sèche)', en: 'Lose fat (cut)', icon: 'flame', group: 'but' },
  { id: 'masse', fr: 'Prendre du muscle', en: 'Build muscle', icon: 'dumbbell', group: 'but' },
  { id: 'force', fr: 'Gagner en force', en: 'Get stronger', icon: 'trophy', group: 'but' },
  { id: 'forme', fr: 'Être en forme', en: 'Get fit', icon: 'pulse', group: 'but' },
  { id: 'endurance', fr: 'Courir, endurance', en: 'Running, endurance', icon: 'timer', group: 'but' },
  { id: 'mobilite', fr: 'Mobilité, souplesse', en: 'Mobility', icon: 'sparkle', group: 'but' },
  { id: 'z_pecs', fr: 'Pectoraux', en: 'Chest', icon: 'dumbbell', group: 'zone' },
  { id: 'z_dos', fr: 'Dos', en: 'Back', icon: 'dumbbell', group: 'zone' },
  { id: 'z_epaules', fr: 'Épaules', en: 'Shoulders', icon: 'dumbbell', group: 'zone' },
  { id: 'z_bras', fr: 'Bras', en: 'Arms', icon: 'dumbbell', group: 'zone' },
  { id: 'z_jambes', fr: 'Jambes', en: 'Legs', icon: 'dumbbell', group: 'zone' },
  { id: 'z_fessiers', fr: 'Fessiers', en: 'Glutes', icon: 'dumbbell', group: 'zone' },
  { id: 'z_abdos', fr: 'Abdos, gainage', en: 'Abs, core', icon: 'dumbbell', group: 'zone' },
  { id: 's_hiit', fr: 'Cross-training, HIIT', en: 'Cross-training, HIIT', icon: 'bolt', group: 'style' },
  { id: 's_cali', fr: 'Poids du corps', en: 'Bodyweight', icon: 'pulse', group: 'style' },
  { id: 's_maison', fr: 'À la maison', en: 'At home', icon: 'home', group: 'style' }
];
const ZONES: Record<string, string[]> = {
  z_pecs: ['pecs'], z_dos: ['dorsaux', 'milieu_dos', 'lombaires', 'trapezes'], z_epaules: ['epaules'],
  z_bras: ['biceps', 'triceps', 'avantbras'], z_jambes: ['quadriceps', 'ischios', 'mollets', 'adducteurs', 'abducteurs', 'fessiers'],
  z_fessiers: ['fessiers', 'abducteurs'], z_abdos: ['abdos']
};
const ZONE_PROGRAMS: Record<string, string[]> = { z_bras: ['p_bras'], z_fessiers: ['p_fessiers'], z_jambes: ['p_fessiers'], z_abdos: ['p_abdos'], z_dos: ['p_tractions'] };

const zoneScore = (t: Template | undefined, zone: string) => {
  if (!t?.items.length) return 0;
  const set = ZONES[zone];
  return t.items.filter((i) => getEx(i.ex).p.some((m) => set.includes(m))).length / t.items.length;
};

function match(obj: string, programs: Program[], templates: Template[]) {
  if (obj.startsWith('z_')) {
    const tpl = templates.filter((t) => t.type !== 'mobilite' && zoneScore(t, obj) >= 0.5);
    const prog = programs.filter((p) => ZONE_PROGRAMS[obj]?.includes(p.id)
      || p.days.reduce((a, d) => a + zoneScore(getTemplate(d.templateId), obj), 0) / Math.max(1, p.days.length) >= 0.45);
    return { prog, tpl };
  }
  if (obj.startsWith('s_')) {
    if (obj === 's_maison') return { prog: programs.filter((p) => p.place === 'maison'), tpl: templates.filter((t) => t.place === 'maison' && t.type !== 'mobilite') };
    const type = obj === 's_hiit' ? 'hiit' : 'calisthenie';
    const tpl = templates.filter((t) => t.type === type || (obj === 's_hiit' && t.id.startsWith('kb_')));
    const ids = new Set(tpl.map((t) => t.id));
    return { prog: programs.filter((p) => p.days.some((d) => ids.has(d.templateId))), tpl };
  }
  const prog = programs.filter((p) => p.goal === obj);
  const fromProg = new Set(prog.flatMap((p) => p.days.map((d) => d.templateId)));
  const extra: Record<string, (t: Template) => boolean> = {
    seche: (t) => t.type === 'hiit' || t.id === 'cardio_seche', endurance: (t) => t.type === 'cardio',
    mobilite: (t) => t.type === 'mobilite', masse: (t) => t.id.startsWith('sp_'), force: () => false, forme: (t) => t.type === 'calisthenie'
  };
  return { prog, tpl: templates.filter((t) => fromProg.has(t.id) || extra[obj]?.(t)) };
}

export function SaveToggle({ id }: { id: string }) {
  const { L } = useL();
  const saved = useStore((s) => s.saved.includes(id));
  const toggle = useStore((s) => s.toggleSaved);
  return (
    <button className={`btn sm ${saved ? '' : 'primary'}`} style={{ flex: 'none' }} aria-pressed={saved}
      onClick={(e) => { e.preventDefault(); toggle(id); toast(saved ? L('Retiré de tes entraînements', 'Removed from your workouts') : L('Ajouté à tes entraînements', 'Added to your workouts')); }}>
      {saved ? <><Icon name="check" size={14} />{L('Ajouté', 'Added')}</> : <><Icon name="plus" size={14} />{L('Ajouter', 'Add')}</>}
    </button>
  );
}

export default function AddWorkout() {
  const { L, lang, tx } = useL();
  const nav = useNavigate();
  const [params, setParams] = useSearchParams();
  const obj = params.get('obj');
  const lvl = Number(params.get('niveau')) || 0;
  const place = (params.get('lieu') as Place | 'tout' | null) ?? 'tout';
  const programs = usePrograms();
  const templates = useTemplates();
  const o = OBJECTIVES.find((x) => x.id === obj);

  const res = useMemo(() => {
    if (!obj || !lvl) return null;
    const m = match(obj, programs.filter((p) => p.builtin), templates.filter((t) => t.builtin));
    const ok = <T extends { level: number; place: Place }>(x: T) => (place === 'tout' || x.place === place) && x.level <= lvl + 1;
    const rank = <T extends { level: number }>(a: T, b: T) => Math.abs(a.level - lvl) - Math.abs(b.level - lvl) || b.level - a.level;
    return { prog: m.prog.filter(ok).sort(rank), tpl: m.tpl.filter(ok).sort(rank) };
  }, [obj, lvl, place, programs, templates]);

  const back = () => (lvl ? setParams({ obj: obj ?? '' }) : obj ? setParams({}) : nav('/seances'));
  const title = !obj ? L('Ajouter un entraînement', 'Add a workout') : !lvl ? L('Ton niveau', 'Your level') : (lang === 'en' ? o?.en : o?.fr) ?? '';

  return (
    <div className="page no-nav">
      <TopBar title={title} onBack={back} />

      {!obj && (
        <>
          <div className="grid2">
            <Link to="/coach" className="card col tight" style={{ background: 'linear-gradient(135deg, color-mix(in srgb, var(--accent) 22%, var(--card)), var(--card))' }}>
              <Icon name="sparkle" className="accent" /><span className="h3">{L('Programme sur mesure', 'Tailor-made program')}</span>
              <span className="xs soft">{L('Le coach IA le crée selon ton profil, ton matériel et tes jours.', 'The AI coach builds it from your profile, gear and days.')}</span>
            </Link>
            <Link to="/creer" className="card col tight">
              <Icon name="edit" className="accent" /><span className="h3">{L('Créer ma séance', 'Build my session')}</span>
              <span className="xs muted">{L('Tes exercices, séries et charges.', 'Your exercises, sets and weights.')}</span>
            </Link>
          </div>
          <h2 className="h2" style={{ marginTop: 4 }}>{L('Qu\'est-ce que tu veux travailler ?', 'What do you want to work on?')}</h2>
          {(['but', 'zone', 'style'] as const).map((g) => (
            <section key={g} className="col" style={{ gap: 8 }}>
              <p className="tiny muted">{g === 'but' ? L('Ton objectif', 'Your goal') : g === 'zone' ? L('Une zone du corps', 'A body area') : L('Un style', 'A style')}</p>
              <div className="grid2">
                {OBJECTIVES.filter((x) => x.group === g).map((x) => (
                  <button key={x.id} className="card row" style={{ border: 0, textAlign: 'left', padding: 12, gap: 10 }} onClick={() => setParams({ obj: x.id })}>
                    <span className="icon-btn sm" style={{ background: 'var(--card2)', color: 'var(--accent)', flex: 'none' }}><Icon name={x.icon} size={18} /></span>
                    <span className="small" style={{ fontWeight: 600 }}>{lang === 'en' ? x.en : x.fr}</span>
                  </button>
                ))}
              </div>
            </section>
          ))}
          <Link to="/seances?vue=tout" className="btn ghost block">{L('Parcourir toute la bibliothèque', 'Browse the whole library')}</Link>
        </>
      )}

      {obj && !lvl && (
        <div className="list">
          <p className="small soft">{L('Pour te proposer des séances adaptées.', 'So we suggest the right workouts.')}</p>
          {([[1, L('Je débute ou je reprends', 'New or coming back'), L('Moins d\'un an de pratique régulière.', 'Less than a year of regular training.')],
            [2, L('J\'ai l\'habitude', 'I train regularly'), L('1 à 3 ans, je connais les mouvements de base.', '1–3 years, I know the basic lifts.')],
            [3, L('Confirmé', 'Advanced'), L('Plus de 3 ans, je gère mes charges et mon volume.', '3+ years, I manage my loads and volume.')]] as const).map(([n, a, b]) => (
            <button key={n} className="card link" style={{ border: 0, textAlign: 'left', padding: 14 }} onClick={() => setParams({ obj, niveau: String(n) })}>
              <div className="grow"><p className="h3">{tx(LEVELS[n])} · {a}</p><p className="xs muted">{b}</p></div>
              <Icon name="next" />
            </button>
          ))}
        </div>
      )}

      {res && (
        <>
          <div className="chips">
            {(['tout', 'salle', 'maison'] as const).map((p) => (
              <button key={p} className={`chip ${place === p ? 'on' : ''}`} onClick={() => setParams({ obj: obj ?? '', niveau: String(lvl), ...(p === 'tout' ? {} : { lieu: p }) }, { replace: true })}>
                {p === 'tout' ? L('Partout', 'Anywhere') : tx(PLACES[p])}
              </button>
            ))}
            <button className="chip" onClick={() => setParams({ obj: obj ?? '' })}>{tx(LEVELS[lvl])} ✎</button>
          </div>

          {res.prog.length > 0 && (
            <section className="col" style={{ gap: 8 }}>
              <h2 className="h2">{L('Programmes pour toi', 'Programs for you')}</h2>
              <p className="xs muted">{L('Un programme = plusieurs séances par semaine, avec progression.', 'A program = several sessions a week, with progression.')}</p>
              <div className="list">
                {res.prog.map((p) => {
                  const first = getTemplate(p.days[0]?.templateId)?.items[0];
                  return (
                    <Link key={p.id} to={`/programme/${p.id}`} className="card link" style={{ padding: 10 }}>
                      {first ? <Thumb ex={getEx(first.ex)} size={56} /> : <span className="thumb" style={{ width: 56, height: 56 }} />}
                      <div className="grow">
                        <p className="h3 clamp2">{tx(p.name)}</p>
                        <p className="xs muted">{p.perWeek} {L('séances / sem.', 'sessions / wk')} · {tx(LEVELS[p.level])} · {tx(GOALS[p.goal])}</p>
                      </div>
                      <SaveToggle id={p.id} />
                    </Link>
                  );
                })}
              </div>
            </section>
          )}

          {res.tpl.length > 0 && (
            <section className="col" style={{ gap: 8 }}>
              <h2 className="h2">{L('Séances', 'Sessions')}</h2>
              <div className="list">
                {res.tpl.map((t) => (
                  <Link key={t.id} to={`/seance/${t.id}`} className="card link" style={{ padding: 8 }}>
                    {t.items[0] ? <Thumb ex={getEx(t.items[0].ex)} size={52} /> : <span className="thumb" style={{ width: 52, height: 52 }} />}
                    <div className="grow">
                      <p className="h3 clamp2">{tx(t.name)}</p>
                      <p className="xs muted">{tx(TYPES[t.type])} · {tx(LEVELS[t.level])} · ~{t.duration} min</p>
                    </div>
                    <SaveToggle id={t.id} />
                  </Link>
                ))}
              </div>
            </section>
          )}

          {!res.prog.length && !res.tpl.length && <div className="empty small">{L('Rien de prêt pour ce choix. Essaie « Partout » ou un autre niveau, ou demande un programme sur mesure.', 'Nothing ready for this choice. Try “Anywhere” or another level, or ask for a tailor-made program.')}</div>}

          <Link to="/coach" className="banner info">
            <Icon name="sparkle" size={22} />
            <div className="grow"><p className="h3">{L('Pas exactement ça ?', 'Not quite right?')}</p><p className="xs soft">{L('Le coach IA crée un programme sur mesure pour cet objectif.', 'The AI coach builds a tailor-made program for this goal.')}</p></div>
            <Icon name="next" />
          </Link>
        </>
      )}
    </div>
  );
}
