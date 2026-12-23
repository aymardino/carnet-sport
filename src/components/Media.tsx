import { useEffect, useState } from 'react';
import type { Exercise, MuscleCode } from '../types';
import { photoUrls } from '../lib/exercises';

const BACK: MuscleCode[] = ['dorsaux', 'milieu_dos', 'trapezes', 'lombaires', 'triceps', 'fessiers', 'ischios'];
const FRONT: MuscleCode[] = ['pecs', 'abdos', 'biceps', 'quadriceps'];

/** Silhouette avec muscles principaux (plein) et secondaires (atténués). */
export function MuscleMap({ p, s, size = 56, view = 'auto', cardio = false, bg = 'var(--card2)' }:
  { p: MuscleCode[]; s: MuscleCode[]; size?: number; view?: 'auto' | 'avant' | 'dos'; cardio?: boolean; bg?: string }) {
  let v = view;
  if (v === 'auto') v = p.some((m) => BACK.includes(m)) && !p.some((m) => FRONT.includes(m)) ? 'dos' : 'avant';
  const front = v === 'avant';
  const A = 'var(--accent)';
  const SOFT = 'color-mix(in srgb, var(--accent) 45%, transparent)';
  const base = 'var(--mm-base, #3d424c)';
  const tone = (...keys: MuscleCode[]) => (keys.some((k) => p.includes(k)) ? A : cardio || keys.some((k) => s.includes(k)) ? SOFT : base);
  const c = {
    ep: tone('epaules'),
    bras: front ? tone('biceps') : tone('triceps'),
    ab: tone('avantbras'),
    cuisses: cardio ? A : front ? tone('quadriceps', 'adducteurs') : tone('ischios', 'adducteurs'),
    mol: cardio ? A : tone('mollets'),
    pecs: tone('pecs'),
    abdos: tone('abdos'),
    dos: tone('dorsaux', 'milieu_dos'),
    traps: tone('trapezes', 'dorsaux', 'milieu_dos'),
    lomb: tone('lombaires'),
    fess: tone('fessiers', 'abducteurs')
  };
  const h = Math.round(size * 0.86);
  return (
    <div style={{ width: size, height: size, borderRadius: Math.round(size * 0.24), background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}
      role="img" aria-label={[...p, ...s].join(', ')}>
      <svg width={Math.round((h * 100) / 124)} height={h} viewBox="0 0 100 124" aria-hidden="true">
        <circle cx="50" cy="12" r="8" fill="var(--mm-head, #4a505b)" />
        <rect x="46" y="18" width="8" height="7" fill="var(--mm-head, #4a505b)" />
        <path d="M31 26 Q50 21 69 26 L66 68 L34 68 Z" fill="var(--mm-base, #3d424c)" />
        <circle cx="23" cy="76" r="3.5" fill="var(--mm-head, #4a505b)" /><circle cx="77" cy="76" r="3.5" fill="var(--mm-head, #4a505b)" />
        <path d="M34 67 L66 67 L65 81 L35 81 Z" fill="var(--mm-hip, #30343c)" />
        <ellipse cx="30" cy="31" rx="7" ry="6" fill={c.ep} /><ellipse cx="70" cy="31" rx="7" ry="6" fill={c.ep} />
        <rect x="21.5" y="36" width="8.5" height="18" rx="4.25" fill={c.bras} /><rect x="70" y="36" width="8.5" height="18" rx="4.25" fill={c.bras} />
        <rect x="19.5" y="56" width="7.5" height="17" rx="3.75" fill={c.ab} /><rect x="73" y="56" width="7.5" height="17" rx="3.75" fill={c.ab} />
        <rect x="35.5" y="80" width="13" height="25" rx="6.5" fill={c.cuisses} /><rect x="51.5" y="80" width="13" height="25" rx="6.5" fill={c.cuisses} />
        <rect x="37" y="107" width="10" height="15" rx="5" fill={c.mol} /><rect x="53" y="107" width="10" height="15" rx="5" fill={c.mol} />
        {front ? (
          <>
            <path d="M36 28 Q43 25.5 49 27.5 L49 40 Q42 43 35.5 38.5 Z" fill={c.pecs} />
            <path d="M51 27.5 Q57 25.5 64 28 L64.5 38.5 Q58 43 51 40 Z" fill={c.pecs} />
            <rect x="42.5" y="43" width="15" height="23" rx="4" fill={c.abdos} />
          </>
        ) : (
          <>
            <path d="M40 24 Q50 19.5 60 24 L57 33 Q50 35.5 43 33 Z" fill={c.traps} />
            <path d="M34 33 L46 37 L45 60 L37 56 Z" fill={c.dos} /><path d="M66 33 L54 37 L55 60 L63 56 Z" fill={c.dos} />
            <rect x="45" y="57" width="10" height="10" rx="3" fill={c.lomb} />
            <ellipse cx="43" cy="77" rx="8.5" ry="6.5" fill={c.fess} /><ellipse cx="57" cy="77" rx="8.5" ry="6.5" fill={c.fess} />
          </>
        )}
      </svg>
    </div>
  );
}

/** Image d'une source qui bascule sur la suivante en cas d'erreur. */
function Img({ srcs, alt, onFail }: { srcs: string[]; alt: string; onFail: () => void }) {
  const [i, setI] = useState(0);
  useEffect(() => setI(0), [srcs.join('|')]);
  if (i >= srcs.length) return null;
  return <img src={srcs[i]} alt={alt} loading="lazy" decoding="async" onError={() => (i + 1 < srcs.length ? setI(i + 1) : onFail())} />;
}

/** Photo de fond (couverture), avec repli sur la source suivante ; rien si aucune ne charge. */
export function Cover({ ex }: { ex: Exercise }) {
  const [failed, setFailed] = useState(false);
  const srcs = photoUrls(ex, 0);
  if (!srcs.length || failed) return null;
  return (
    <div style={{ position: 'absolute', inset: 0 }} aria-hidden="true">
      <div style={{ position: 'absolute', inset: 0 }} className="cover-img"><Img srcs={srcs} alt="" onFail={() => setFailed(true)} /></div>
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(0,0,0,.5) 0%, rgba(0,0,0,.2) 35%, rgba(0,0,0,.88) 78%, var(--hero-end, #1a1c21) 100%)' }} />
    </div>
  );
}

/** Vignette carrée : photo de l'exercice, sinon carte des muscles. */
export function Thumb({ ex, size = 56 }: { ex: Exercise; size?: number }) {
  const [failed, setFailed] = useState(false);
  const srcs = photoUrls(ex, 0);
  if (!srcs.length || failed) return <MuscleMap p={ex.p} s={ex.s} size={size} cardio={ex.mode === 'cardio'} />;
  return (
    <div className="thumb" style={{ width: size, height: size }}>
      <Img srcs={srcs} alt="" onFail={() => setFailed(true)} />
    </div>
  );
}

/** Démo animée : alterne les deux positions de l'exercice, comme un GIF. */
export function Demo({ ex, label }: { ex: Exercise; label?: string }) {
  const [frame, setFrame] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [failed, setFailed] = useState(false);
  const two = ex.img > 1 && !ex.photo;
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
        <MuscleMap p={ex.p} s={ex.s} size={120} view="avant" cardio={ex.mode === 'cardio'} bg="transparent" />
        <MuscleMap p={ex.p} s={ex.s} size={120} view="dos" cardio={ex.mode === 'cardio'} bg="transparent" />
      </div>
    );
  }
  return (
    <button className="media" style={{ border: 0, padding: 0, width: '100%', display: 'block' }} onClick={() => setPlaying((p) => !p)}
      aria-label={playing ? 'Pause' : 'Lecture'}>
      <div style={{ position: 'absolute', inset: 0, opacity: frame === 0 ? 1 : 0, transition: 'opacity .25s' }}>
        <Img srcs={srcs0} alt={label ?? ex.fr} onFail={() => setFailed(true)} />
      </div>
      {two && (
        <div style={{ position: 'absolute', inset: 0, opacity: frame === 1 ? 1 : 0, transition: 'opacity .25s' }}>
          <Img srcs={photoUrls(ex, 1)} alt="" onFail={() => undefined} />
        </div>
      )}
      {two && <span className="badge">{playing ? '▶︎ 1 ⇄ 2' : '❚❚'}</span>}
    </button>
  );
}
