import { useEffect, useState } from 'react';
import type { Exercise, MuscleCode } from '../types';
import { frameCount, getEx, isDrawn, photoUrls } from '../lib/exercises';
import { BODY_BACK, BODY_FRONT } from '../data/body';
import { Icon } from './ui';

const BACK: MuscleCode[] = ['dorsaux', 'milieu_dos', 'trapezes', 'lombaires', 'triceps', 'fessiers', 'ischios'];
const FRONT: MuscleCode[] = ['pecs', 'abdos', 'biceps', 'quadriceps'];
const UPPER: MuscleCode[] = ['pecs', 'abdos', 'biceps', 'triceps', 'avantbras', 'epaules', 'dorsaux', 'milieu_dos', 'trapezes', 'lombaires'];
/* région du dessin -> muscles de l'appli */
const REGION: Record<string, MuscleCode[]> = { dos: ['dorsaux', 'milieu_dos'], fessiers: ['fessiers', 'abducteurs'] };

/** Planche anatomique : muscles principaux pleins, secondaires atténués.
 *  En petit, on cadre sur le haut ou le bas du corps pour que le muscle se voie. */
export function MuscleMap({ p, s, size = 56, view = 'auto', cardio = false, bg = 'var(--card2)', full = false }:
  { p: MuscleCode[]; s: MuscleCode[]; size?: number; view?: 'auto' | 'avant' | 'dos'; cardio?: boolean; bg?: string; full?: boolean }) {
  let v = view;
  if (v === 'auto') v = p.some((m) => BACK.includes(m)) && !p.some((m) => FRONT.includes(m)) ? 'dos' : 'avant';
  const paths = v === 'avant' ? BODY_FRONT : BODY_BACK;
  const x = v === 'avant' ? 0 : 724;
  const whole = full || cardio || !p.length || (p.some((m) => UPPER.includes(m)) && p.some((m) => !UPPER.includes(m)));
  const box = whole ? [x - 362, 0, 1448, 1448] : UPPER.includes(p[0]) ? [x + 42, 110, 640, 640] : [x + 12, 640, 700, 700];
  const fill = (region: string) => {
    const codes = REGION[region] ?? [region as MuscleCode];
    if (cardio && ['quadriceps', 'ischios', 'mollets', 'fessiers'].includes(region)) return 'var(--accent)';
    if (codes.some((c) => p.includes(c))) return 'var(--accent)';
    if (codes.some((c) => s.includes(c))) return 'color-mix(in srgb, var(--accent) 50%, var(--mm-base))';
    return 'var(--mm-base)';
  };
  return (
    <span className="thumb" style={{ width: size, height: size, background: bg, display: 'block' }}>
      <svg width={size} height={size} viewBox={box.join(' ')} aria-hidden="true" style={{ display: 'block' }}>
        {Object.entries(paths).map(([region, d]) => <path key={region} d={d} fill={fill(region)} opacity={region === 'corps' ? 0.6 : 1} />)}
      </svg>
    </span>
  );
}

/** Vignette d'une séance : les muscles de ses exercices, vus du côté où l'on travaille le plus. */
export function SessionMap({ ids, size = 52 }: { ids: string[]; size?: number }) {
  const list = ids.map(getEx);
  const cardio = list.length > 0 && list.every((e) => e.mode === 'cardio');
  const n = (m: MuscleCode) => list.filter((e) => e.p.includes(m)).length;
  const all = [...new Set(list.flatMap((e) => e.p))].sort((a, b) => n(b) - n(a));
  let back = 0;
  for (const m of all) back += (BACK.includes(m) ? 1 : FRONT.includes(m) ? -1 : 0) * n(m);
  // les muscles du jour en plein, ceux travaillés au passage en atténué
  const main = all.filter((m) => n(m) * 2 > n(all[0]));
  return <MuscleMap p={main} s={all.filter((m) => !main.includes(m))} size={size} view={back > 0 ? 'dos' : 'avant'} cardio={cardio} />;
}

/** Image d'une source qui bascule sur la suivante en cas d'erreur. */
function Img({ srcs, alt, onFail }: { srcs: string[]; alt: string; onFail: () => void }) {
  const [i, setI] = useState(0);
  useEffect(() => setI(0), [srcs.join('|')]);
  if (i >= srcs.length) return null;
  return <img src={srcs[i]} alt={alt} loading="lazy" decoding="async" onError={() => (i + 1 < srcs.length ? setI(i + 1) : onFail())} />;
}

/** Photo d'en-tête de la séance du jour ; rien si aucune source ne charge. */
export function Cover({ ex }: { ex: Exercise }) {
  const [failed, setFailed] = useState(false);
  const srcs = photoUrls(ex, 0);
  if (!srcs.length || failed) return null;
  return <div className={`cover-img ${isDrawn(ex) ? 'drawn' : 'photo'}`} aria-hidden="true"><Img srcs={srcs} alt="" onFail={() => setFailed(true)} /></div>;
}

/** Vignette carrée : photo de l'exercice, sinon carte des muscles. */
export function Thumb({ ex, size = 56 }: { ex: Exercise; size?: number }) {
  const [failed, setFailed] = useState(false);
  const srcs = photoUrls(ex, 0);
  if (!srcs.length || failed) return <MuscleMap p={ex.p} s={ex.s} size={size} cardio={ex.mode === 'cardio'} />;
  return (
    <div className={`thumb ${isDrawn(ex) ? 'drawn' : 'photo'}`} style={{ width: size, height: size }}>
      <Img srcs={srcs} alt="" onFail={() => setFailed(true)} />
    </div>
  );
}

/** Démo animée : alterne les deux positions de l'exercice, comme un GIF. */
export function Demo({ ex, label }: { ex: Exercise; label?: string }) {
  const [frame, setFrame] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [failed, setFailed] = useState(false);
  const two = frameCount(ex) > 1;
  useEffect(() => {
    if (!two || !playing) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const t = setInterval(() => setFrame((f) => 1 - f), 1100);
    return () => clearInterval(t);
  }, [two, playing]);
  const srcs0 = photoUrls(ex, 0);
  if (!srcs0.length || failed) {
    return (
      <div className="media" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, aspectRatio: '16 / 9' }}>
        <MuscleMap p={ex.p} s={ex.s} size={150} full view="avant" cardio={ex.mode === 'cardio'} bg="transparent" />
        <MuscleMap p={ex.p} s={ex.s} size={150} full view="dos" cardio={ex.mode === 'cardio'} bg="transparent" />
      </div>
    );
  }
  return (
    <button className={`media ${isDrawn(ex) ? 'drawn' : 'photo'}`} style={{ border: 0, padding: 0, width: '100%', display: 'block' }} onClick={() => setPlaying((p) => !p)}
      aria-label={playing ? 'Pause' : 'Lecture'}>
      <div style={{ position: 'absolute', inset: 0, opacity: frame === 0 ? 1 : 0, transition: 'opacity .25s' }}>
        <Img srcs={srcs0} alt={label ?? ex.fr} onFail={() => setFailed(true)} />
      </div>
      {two && (
        <div style={{ position: 'absolute', inset: 0, opacity: frame === 1 ? 1 : 0, transition: 'opacity .25s' }}>
          <Img srcs={photoUrls(ex, 1)} alt="" onFail={() => undefined} />
        </div>
      )}
      {two && !playing && <span className="badge"><Icon name={playing ? 'pause' : 'play'} size={16} /></span>}
    </button>
  );
}
