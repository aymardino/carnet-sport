import { useEffect, useId, useRef, useState, type InputHTMLAttributes, type KeyboardEvent, type ReactNode } from 'react';
import { useStore } from '../lib/store';
import { useNavigate } from 'react-router-dom';

const P: Record<string, ReactNode> = {
  home: <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  grid: <><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>,
  dumbbell: <path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11" />,
  chart: <path d="M4 20V11M10 20V5M16 20v-7M21 20H3" />,
  plus: <path d="M12 5v14M5 12h14" />,
  info: <><path d="M12 11v6" /><path d="M12 7v.01" strokeWidth="3" /></>,
  swap: <path d="M4 8h14M14 4l4 4-4 4M20 16H6M10 12l-4 4 4 4" />,
  more: <path d="M5 12h.01M12 12h.01M19 12h.01" strokeWidth="3.5" />,
  back: <path d="M15 18l-6-6 6-6" />,
  next: <path d="M9 6l6 6-6 6" />,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  search: <><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></>,
  play: <path d="M7 4.5v15l12.5-7.5z" fill="currentColor" stroke="none" />,
  pause: <path d="M8 5v14M16 5v14" />,
  edit: <><path d="M4 20h4L19 9l-4-4L4 16z" /><path d="M13.5 6.5l4 4" /></>,
  trash: <><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" /></>,
  gear: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></>,
  video: <><rect x="3" y="6" width="13" height="12" rx="2" /><path d="M16 10l5-3v10l-5-3z" /></>,
  scale: <><rect x="3" y="4" width="18" height="17" rx="3" /><path d="M8.5 10a3.5 3.5 0 0 1 7 0M12 10l1.5-2" /></>,
  timer: <><circle cx="12" cy="13" r="8" /><path d="M12 9v4l2.5 2.5M9.5 2h5" /></>,
  pulse: <path d="M3 12h4l3-7 4 14 3-7h4" />,
  flame: <path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-4 2.5-5 .3 2 1.3 3 2.5 3-1-2.5-.5-5.5 0-8z" />,
  download: <path d="M12 4v11M7 10l5 5 5-5M4 20h16" />,
  upload: <path d="M12 20V9M7 14l5-5 5 5M4 4h16" />,
  share: <><circle cx="18" cy="5" r="2.5" /><circle cx="6" cy="12" r="2.5" /><circle cx="18" cy="19" r="2.5" /><path d="M8.2 10.8l7.6-4.5M8.2 13.2l7.6 4.5" /></>,
  up: <path d="M6 15l6-6 6 6" />,
  down: <path d="M6 9l6 6 6-6" />,
  link: <><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" /><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" /></>,
  trophy: <><path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H4v1a3 3 0 0 0 4 3M16 6h4v1a3 3 0 0 1-4 3M10 15h4M9 20h6M12 13v7" /></>,
  list: <path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01" />,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></>,
  globe: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" /></>,
  copy: <><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3" /></>,
  coffee: <><path d="M4 9h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z" /><path d="M17 11h1.5a2.5 2.5 0 0 1 0 5H17M8 3v3M12 3v3" /></>,
  plate: <><circle cx="12" cy="13" r="7" /><circle cx="12" cy="13" r="3.5" /><path d="M3 3v6M5 3v6M3 6h2M4 9v11M21 3c-1.5 1-2 3-2 6h2v11" /></>,
  moon: <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" />,
  apple: <><path d="M12 7c-1-2-4-2.5-6-1-2.5 2-2 7 0 10s3.5 4 6 3c2.5 1 4-0.5 6-3s2.5-8 0-10c-2-1.5-5-1-6 1z" /><path d="M12 7c0-2 1-3.5 3-4" /></>,
  barcode: <><path d="M4 5v14M7 5v14M10 5v14M14 5v14M17 5v14M20 5v14" /></>,
  camera: <><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></>,
  star: <path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z" />,
  drop: <path d="M12 3c3.5 4.5 6 7.6 6 10.8A6 6 0 0 1 6 13.8C6 10.6 8.5 7.5 12 3z" />,
  cart: <><circle cx="9" cy="20" r="1.5" /><circle cx="18" cy="20" r="1.5" /><path d="M2 3h3l2.5 12h12L22 7H6.2" /></>,
  bolt: <path d="M13 2 4 14h7l-1 8 9-12h-7z" />
};

export function Icon({ name, size = 20, stroke = 2, className }: { name: string; size?: number; stroke?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className} style={{ flex: 'none' }}>
      {P[name]}
    </svg>
  );
}

const parseNum = (t: string) => {
  const x = Number(t.trim().replace(',', '.'));
  return t.trim() === '' || !Number.isFinite(x) ? undefined : x;
};

/** Champ numérique qui accepte la virgule et garde la saisie en cours (« 42, » puis « 42,5 »). */
export function NumInput({ value, onValue, ...rest }: { value?: number; onValue: (v?: number) => void } & Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'>) {
  const lang = useStore((s) => s.settings.lang);
  const fmt = (v?: number) => (v == null ? '' : lang === 'fr' ? String(v).replace('.', ',') : String(v));
  const [text, setText] = useState(fmt(value));
  useEffect(() => {
    if (parseNum(text) !== value) setText(fmt(value));
  }, [value]); // eslint-disable-line react-hooks/exhaustive-deps
  return <input {...rest} value={text} onChange={(e) => { setText(e.target.value); onValue(parseNum(e.target.value)); }} />;
}

/** Logo Forge : une enclume et une étincelle. */
export function Logo({ size = 32, bg = true }: { size?: number; bg?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" style={{ flex: 'none' }}>
      {bg && <rect width="64" height="64" rx="14" fill="var(--logo-bg)" />}
      <path d="M8 24C14 23 18 23 22 23H55V31H47L43 39H49V48H21V39H27L23 31C16 31 12 28 8 24Z" fill="var(--accent)" />
      <path d="M41 18l-2-6M47 17l2-7M52 19l6-4" fill="none" stroke="#f4f4f1" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function TopBar({ title, back = true, right, onBack }: { title?: ReactNode; back?: boolean; right?: ReactNode; onBack?: () => void }) {
  const nav = useNavigate();
  const lang = useStore((s) => s.settings.lang);
  return (
    <div className="topbar">
      {back ? (
        <button className="icon-btn" aria-label={lang === 'en' ? 'Back' : 'Retour'} onClick={() => (onBack ? onBack() : window.history.length > 1 ? nav(-1) : nav('/'))}>
          <Icon name="back" />
        </button>
      ) : <span style={{ width: 46 }} />}
      <div className="title ellipsis">{title}</div>
      {right ?? <span style={{ width: 46 }} />}
    </div>
  );
}

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([hidden]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex="0"]';

/** Comportement commun des panneaux : Échap ferme, Tab reste dedans, le focus revient d'où il vient,
 *  et le titre du panneau sert de nom pour les lecteurs d'écran. */
export function useDialog<T extends HTMLElement>(onClose: () => void) {
  const ref = useRef<T>(null);
  const id = useId();
  useEffect(() => {
    const el = ref.current;
    const from = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const title = el?.querySelector<HTMLElement>('h1, h2, .title');
    if (el && title) { title.id ||= id; el.setAttribute('aria-labelledby', title.id); }
    if (el && !el.contains(document.activeElement)) el.focus({ preventScroll: true });
    return () => {
      document.body.style.overflow = overflow;
      if (from?.isConnected) from.focus({ preventScroll: true });
    };
  }, [id]);
  const onKeyDown = (e: KeyboardEvent) => {
    const el = ref.current;
    if (!el) return;
    if (e.key === 'Escape') { e.stopPropagation(); onClose(); return; }
    if (e.key !== 'Tab') return;
    e.stopPropagation();
    const items = [...el.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((x) => x.offsetParent !== null);
    if (!items.length) { e.preventDefault(); return; }
    const first = items[0];
    const last = items[items.length - 1];
    const cur = document.activeElement;
    if (e.shiftKey && (cur === first || cur === el)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && cur === last) { e.preventDefault(); first.focus(); }
  };
  return { ref, role: 'dialog' as const, 'aria-modal': true, tabIndex: -1, onKeyDown };
}

export function Sheet({ children, onClose }: { children: ReactNode; onClose: () => void }) {
  const dialog = useDialog<HTMLDivElement>(onClose);
  return (
    <div className="sheet-bg" onClick={onClose}>
      <div className="sheet" {...dialog} onClick={(e) => e.stopPropagation()}>{children}</div>
    </div>
  );
}

let toastSetter: ((m: string | null) => void) | null = null;
export const toast = (m: string) => toastSetter?.(m);
export function ToastHost() {
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => { toastSetter = setMsg; return () => { toastSetter = null; }; }, []);
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(null), 2600);
    return () => clearTimeout(t);
  }, [msg]);
  return msg ? <div className="toast" role="status">{msg}</div> : null;
}

/** Courbe simple en SVG */
export function LineChart({ points, height = 120, color = 'var(--accent)', fmt = (v: number) => String(Math.round(v)) }:
  { points: { x: number; y: number; label?: string }[]; height?: number; color?: string; fmt?: (v: number) => string }) {
  if (points.length < 2) return null;
  const W = 320;
  const H = height;
  const ys = points.map((p) => p.y);
  let lo = Math.min(...ys);
  let hi = Math.max(...ys);
  if (hi - lo < 1e-6) { hi += 1; lo -= 1; }
  const pad = (hi - lo) * 0.15;
  lo -= pad; hi += pad;
  const xs = points.map((p) => p.x);
  const x0 = Math.min(...xs);
  const x1 = Math.max(...xs) || x0 + 1;
  const px = (x: number) => 8 + ((x - x0) / (x1 - x0 || 1)) * (W - 16);
  const py = (y: number) => H - 18 - ((y - lo) / (hi - lo)) * (H - 30);
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${px(p.x).toFixed(1)} ${py(p.y).toFixed(1)}`).join(' ');
  const last = points[points.length - 1];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={`${fmt(points[0].y)}, ${fmt(last.y)}`}>
      {[0.25, 0.5, 0.75].map((f) => <line key={f} x1="0" x2={W} y1={(H - 18) * f + 6} y2={(H - 18) * f + 6} stroke="var(--line)" strokeWidth="1" />)}
      <path d={d} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      {points.map((p, i) => <circle key={i} cx={px(p.x)} cy={py(p.y)} r={i === points.length - 1 ? 4.5 : 2.5} fill={color} />)}
      <text x="4" y={H - 3} fontSize="12" fill="var(--muted)">{points[0].label}</text>
      <text x={W - 4} y={H - 3} fontSize="12" fill="var(--muted)" textAnchor="end">{last.label}</text>
      <text x={Math.min(W - 4, px(last.x))} y={Math.max(12, py(last.y) - 9)} fontSize="13" fontWeight="700" fill="var(--text)" textAnchor="end">{fmt(last.y)}</text>
    </svg>
  );
}
