import type { Lang } from '../types';

export const pad = (n: number) => String(n).padStart(2, '0');
export const isoDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => isoDate(new Date());
export const parseIso = (s: string) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};
/** lundi de la semaine de d */
export function mondayOf(d: Date) {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const wd = (x.getDay() + 6) % 7;
  x.setDate(x.getDate() - wd);
  return x;
}
export const addDays = (d: Date, n: number) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};
/** 1 = lundi … 7 = dimanche */
export const weekday = (d: Date) => ((d.getDay() + 6) % 7) + 1;
export const daysBetween = (a: Date, b: Date) => Math.round((b.getTime() - a.getTime()) / 86400000);

const loc = (lang: Lang) => (lang === 'en' ? 'en-GB' : 'fr-FR');
export const fmtDay = (d: Date | number, lang: Lang) =>
  new Date(d).toLocaleDateString(loc(lang), { weekday: 'short', day: 'numeric', month: 'short' });
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const fmtLong = (d: Date | number, lang: Lang) =>
  cap(new Date(d).toLocaleDateString(loc(lang), { weekday: 'long', day: 'numeric', month: 'long' }));
export const fmtShort = (d: Date | number, lang: Lang) =>
  new Date(d).toLocaleDateString(loc(lang), { day: '2-digit', month: '2-digit' });

export function fmtDuration(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = s % 60;
  return h ? `${h}:${pad(m)}:${pad(ss)}` : `${m}:${pad(ss)}`;
}
export const fmtMinutes = (ms: number, lang: Lang) => {
  const m = Math.round(ms / 60000);
  if (m < 60) return `${m} min`;
  return `${Math.floor(m / 60)} h ${pad(m % 60)}`.replace(' h ', lang === 'en' ? 'h ' : ' h ');
};
export const fmtSec = (s: number) => (s >= 60 ? `${Math.floor(s / 60)}:${pad(s % 60)}` : `${s} s`);
