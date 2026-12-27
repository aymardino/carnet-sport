import type {
  ActiveProgram, EntryLog, Exercise, Lang, PhaseKind, Program, Session, SetLog, Settings, Template, TemplateItem, Txt
} from '../types';
import { getEx, getTemplate } from './exercises';
import { nb, tx } from './i18n';
import { addDays, daysBetween, isoDate, mondayOf, parseIso, weekday } from './dates';
import { uid } from './store';

const L = (lang: Lang, fr: string, en: string) => (lang === 'en' ? en : nb(fr));
const kgStr = (n: number, lang: Lang) => n.toLocaleString(lang === 'en' ? 'en-GB' : 'fr-FR', { maximumFractionDigits: 2 });

/* ---------- Saisie rapide « 80 x 6, 77,5x5 » ---------- */
export function parseQuick(text: string): SetLog[] {
  const out: SetLog[] = [];
  const re = /(\d+(?:[.,]\d+)?)\s*(?:kg)?\s*[x×*]\s*(\d+)/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) out.push({ kg: Number(m[1].replace(',', '.')), reps: Number(m[2]), done: true });
  if (out.length) return out;
  // seulement des répétitions : « 12 10 8 »
  for (const n of text.match(/\d+/g) ?? []) out.push({ reps: Number(n), done: true });
  return out;
}

/* ---------- Calculs ---------- */
export const e1rm = (kg: number, reps: number) => (reps <= 1 ? kg : kg * (1 + reps / 30));
export const doneSets = (e: EntryLog) => e.sets.filter((s) => s.done);

export function sessionVolume(s: Session) {
  let v = 0;
  for (const e of s.entries) for (const st of doneSets(e)) v += (st.kg ?? 0) * (st.reps ?? 0);
  return v;
}
export const sessionSets = (s: Session) => s.entries.reduce((n, e) => n + doneSets(e).length, 0);
export const sessionKm = (s: Session) =>
  s.entries.reduce((n, e) => n + doneSets(e).reduce((k, st) => k + (st.km ?? 0), 0), 0);

/** Dernière fois qu'un exercice a été fait (même variante si précisée). */
export function lastEntry(sessions: Session[], exId: string, variant?: string): { entry: EntryLog; session: Session } | undefined {
  for (let i = sessions.length - 1; i >= 0; i--) {
    const s = sessions[i];
    const entry = s.entries.find((e) => e.ex === exId && (e.variant ?? '') === (variant ?? '') && doneSets(e).length);
    if (entry) return { entry, session: s };
  }
  if (variant) return undefined;
  for (let i = sessions.length - 1; i >= 0; i--) {
    const entry = sessions[i].entries.find((e) => e.ex === exId && doneSets(e).length);
    if (entry) return { entry, session: sessions[i] };
  }
  return undefined;
}

export function bestOf(sessions: Session[], exId: string) {
  let best = 0;
  let bestSet: SetLog | undefined;
  for (const s of sessions) for (const e of s.entries) {
    if (e.ex !== exId) continue;
    for (const st of doneSets(e)) {
      if (!st.kg || !st.reps) continue;
      const v = e1rm(st.kg, st.reps);
      if (v > best) { best = v; bestSet = st; }
    }
  }
  return { e1rm: best, set: bestSet };
}

/** Un exercice comparé à la fois d'avant : la charge d'abord, puis les répétitions, puis le nombre de séries. */
export function compareEntry(cur: EntryLog, prev: EntryLog, ex: Exercise, lang: Lang): { dir: 1 | 0 | -1; text: string } {
  const a = doneSets(cur);
  const b = doneSets(prev);
  const out = (d: number, unit: string) => ({ dir: (d > 0 ? 1 : d < 0 ? -1 : 0) as 1 | 0 | -1, text: `${d > 0 ? '+' : '−'}${kgStr(Math.abs(d), lang)}\u00a0${unit}` });
  const same = { dir: 0 as const, text: L(lang, 'pareil', 'same') };
  const total = (x: SetLog[], k: 'reps' | 'sec' | 'km') => x.reduce((n, st) => n + (st[k] ?? 0), 0);
  if (ex.mode === 'cardio') {
    const km = Math.round((total(a, 'km') - total(b, 'km')) * 10) / 10;
    const min = Math.round((total(a, 'sec') - total(b, 'sec')) / 60);
    return km && total(b, 'km') ? out(km, 'km') : min ? out(min, 'min') : same;
  }
  const key = cur.target?.time || ex.mode === 'duree' ? 'sec' : 'reps';
  const top = (x: SetLog[]) => Math.max(0, ...x.map((st) => st.kg ?? 0));
  if (top(a) !== top(b)) return out(top(a) - top(b), 'kg');
  // mêmes charges : on compare les séries une à une, à cette charge
  const at = (x: SetLog[]) => x.filter((st) => (st.kg ?? 0) === top(a));
  const n = Math.min(at(a).length, at(b).length);
  const d = total(at(a).slice(0, n), key) - total(at(b).slice(0, n), key);
  if (d) return out(d, key === 'sec' ? 's' : L(lang, 'rép.', Math.abs(d) > 1 ? 'reps' : 'rep'));
  const more = at(a).length - at(b).length;
  return more ? out(more, L(lang, Math.abs(more) > 1 ? 'séries' : 'série', Math.abs(more) > 1 ? 'sets' : 'set')) : same;
}

export function fmtSet(st: SetLog, ex: Exercise, lang: Lang, time?: boolean): string {
  if (ex.mode === 'cardio') return [st.sec ? `${Math.round(st.sec / 60)} min` : '', st.km ? `${kgStr(st.km, lang)} km` : ''].filter(Boolean).join(' · ') || '—';
  if (time || ex.mode === 'duree') return st.sec != null ? `${st.sec} s` : '—';
  if (st.kg) return `${kgStr(st.kg, lang)} × ${st.reps ?? '?'}`;
  return st.reps != null ? `${st.reps} ${L(lang, 'reps', 'reps')}` : '—';
}

/** Charge proposée pour la série j : celle de la série d'avant aujourd'hui, sinon celle de la progression. */
export function plannedKg(e: EntryLog, j: number): number | undefined {
  const before = e.sets.slice(0, Math.max(0, j)).filter((x) => x.done && x.kg != null).pop();
  return before?.kg ?? e.hint?.kg;
}

/* ---------- Phases ---------- */
export interface PhaseInfo { week: number; total: number; label: string; kind: PhaseKind }

export function phaseAt(program: Program | undefined, active: ActiveProgram | null, date: Date, lang: Lang): PhaseInfo | null {
  if (!program?.cycle?.length || !active || active.id !== program.id) return null;
  const week = Math.floor(daysBetween(parseIso(active.start), mondayOf(date)) / 7);
  const flat: { label: Txt; kind: PhaseKind }[] = [];
  for (const b of program.cycle) for (let i = 0; i < b.weeks; i++) flat.push({ label: b.label, kind: b.kind });
  if (week < 0) return { week: 0, total: flat.length, label: L(lang, 'Pas encore commencé', 'Not started yet'), kind: 'normal' };
  if (week >= flat.length) return { week: flat.length + 1, total: flat.length, label: L(lang, 'Programme terminé', 'Program complete'), kind: 'normal' };
  const custom = active.labels?.[week];
  return { week: week + 1, total: flat.length, label: custom || tx(flat[week].label, lang), kind: flat[week].kind };
}

export function phaseWeeks(program: Program, active: ActiveProgram | null, lang: Lang) {
  const start = active?.id === program.id ? parseIso(active.start) : mondayOf(new Date());
  const out: { start: Date; label: string; kind: PhaseKind }[] = [];
  let i = 0;
  for (const b of program.cycle ?? []) for (let k = 0; k < b.weeks; k++) {
    out.push({ start: addDays(start, 7 * i), label: (active?.id === program.id && active.labels?.[i]) || tx(b.label, lang), kind: b.kind });
    i++;
  }
  return out;
}

/* ---------- Séance du jour ---------- */
export function planFor(program: Program, sessions: Session[], date: Date) {
  const mine = sessions.filter((s) => s.programId === program.id);
  const scheduled = program.days.some((d) => d.weekday);
  if (scheduled) {
    const wd = weekday(date);
    const todayDay = program.days.find((d) => d.weekday === wd);
    if (todayDay) return { template: getTemplate(todayDay.templateId), rest: false };
    const next = program.days.find((d) => (d.weekday ?? 0) > wd) ?? program.days[0];
    return { template: getTemplate(next.templateId), rest: true, nextWeekday: next.weekday };
  }
  const last = mine[mine.length - 1];
  const idx = last ? program.days.findIndex((d) => d.templateId === last.templateId) : -1;
  const next = program.days[(idx + 1) % program.days.length];
  return { template: getTemplate(next.templateId), rest: false };
}

/* ---------- Semaine du programme : séances faites, en retard, à venir ---------- */
export type SlotStatus = 'done' | 'late' | 'today' | 'upcoming';
export interface WeekSlot {
  templateId: string;
  /** jour proposé cette semaine : avancé si la semaine a été commencée plus tôt */
  weekday: number;
  /** jour prévu par le programme */
  planned: number;
  /** faite avant le début de la semaine */
  early?: boolean;
  status: SlotStatus;
  sessionId?: string;
}
export interface DayPlan {
  template?: Template;
  /** pas de séance proposée aujourd'hui */
  rest: boolean;
  nextWeekday?: number;
  /** séance en retard proposée en rattrapage : jour où elle était prévue */
  lateFrom?: number;
  /** séance prévue aujourd'hui, si on rattrape une autre à la place */
  todayTemplate?: Template;
  doneToday: boolean;
  /** jour où la semaine se termine si on fait une séance par jour (8 = déborde sur la semaine suivante) */
  endWeekday?: number;
  slots: WeekSlot[];
  /** semaine (son lundi) à laquelle compte la séance proposée, si c'est la suivante */
  week?: string;
  /** la semaine est finie : séances de la suivante, qu'on peut commencer en avance */
  ahead?: { week: string; slots: WeekSlot[] };
}

/** Séances du programme rangées semaine par semaine. Une séance refaite une fois la semaine finie compte pour la suivante. */
function weekDone(program: Program, sessions: Session[], monday: Date): (Session | undefined)[] {
  const days = [...program.days].sort((a, b) => (a.weekday ?? 0) - (b.weekday ?? 0));
  const lastWd = Math.max(...days.map((d) => d.weekday ?? 0));
  const mine = sessions.filter((s) => s.programId === program.id).sort((a, b) => a.start - b.start);
  const target = isoDate(monday);
  let early: Session[] = [];
  let mon = mine.length ? mondayOf(new Date(mine[0].start)) : monday;
  for (;;) {
    const iso = isoDate(mon);
    const next = addDays(mon, 7);
    const done: (Session | undefined)[] = days.map(() => undefined);
    const put = (s: Session) => {
      const i = days.findIndex((d, k) => !done[k] && d.templateId === s.templateId);
      if (i >= 0) done[i] = s;
      return i >= 0;
    };
    early.forEach(put);
    early = [];
    for (const s of mine) {
      if (s.start < mon.getTime() || s.start >= next.getTime()) continue;
      if (s.week && s.week > iso) { early.push(s); continue; }
      const over = done.every(Boolean) || weekday(new Date(s.start)) > lastWd;
      if (!put(s) && over) early.push(s);
    }
    if (iso >= target) return iso === target ? done : days.map(() => undefined);
    mon = next;
  }
}

/** Les séances d'une semaine, avec leur état un jour donné (wd : 1 = lundi, 0 = la semaine n'a pas commencé). */
function weekSlots(program: Program, sessions: Session[], monday: Date, wd: number): WeekSlot[] {
  const days = [...program.days].sort((a, b) => (a.weekday ?? 0) - (b.weekday ?? 0));
  const done = weekDone(program, sessions, monday);
  // premières séances faites avant lundi : les suivantes avancent d'autant de jours
  let shift = 0;
  for (let i = 0; i < days.length; i++) {
    const s = done[i];
    if (!s || s.start >= monday.getTime()) break;
    shift = Math.max(0, (days[i].weekday ?? 0) - (weekday(new Date(s.start)) - 7));
  }
  let prev = { eff: 0, planned: 0 };
  return days.map((d, i) => {
    const s = done[i];
    const planned = d.weekday ?? 0;
    const eff = s ? planned : Math.max(planned - shift, 1, prev.eff + (planned > prev.planned ? 1 : 0));
    if (!s) prev = { eff, planned };
    return { templateId: d.templateId, planned, weekday: eff, sessionId: s?.id, early: !!s && s.start < monday.getTime(), status: s ? 'done' : eff < wd ? 'late' : eff === wd ? 'today' : 'upcoming' };
  });
}

/** Jour d'entraînement prévu à cette date, semaine avancée comprise. */
export function trainingPlanned(program: Program, sessions: Session[], date: Date) {
  const wd = weekday(date);
  return weekSlots(program, sessions, mondayOf(date), wd).some((x) => !x.early && x.weekday === wd);
}

/** Semaine à laquelle compte une séance commencée maintenant : la suivante si celle-ci est finie et que la séance y est déjà faite. */
export function weekFor(program: Program, sessions: Session[], templateId: string | undefined, date: Date): string | undefined {
  if (!program.days.some((d) => d.weekday)) return undefined;
  const slots = weekSlots(program, sessions, mondayOf(date), weekday(date));
  if (slots.some((x) => x.templateId === templateId && x.status !== 'done')) return undefined;
  const over = slots.every((x) => x.status === 'done') || weekday(date) > Math.max(...slots.map((x) => x.planned));
  return over && slots.some((x) => x.templateId === templateId) ? isoDate(addDays(mondayOf(date), 7)) : undefined;
}

/** Séance du jour, avec rattrapage : une séance ratée est proposée le jour suivant et la semaine se décale. */
export function dayPlan(program: Program, sessions: Session[], date: Date, catchUp = true): DayPlan {
  const scheduled = program.days.some((d) => d.weekday);
  if (!scheduled) {
    const p = planFor(program, sessions, date);
    return { template: p.template, rest: false, doneToday: false, slots: [] };
  }
  const monday = mondayOf(date);
  const dayStart = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const wd = weekday(date);
  const slots = weekSlots(program, sessions, monday, wd);
  const doneToday = sessions.some((s) => s.programId === program.id && s.start >= dayStart && s.start < dayStart + 86400000);
  const pending = slots.filter((x) => x.status !== 'done');
  const late = slots.filter((x) => x.status === 'late');
  const todaySlot = slots.find((x) => x.weekday === wd && x.status === 'today');
  const startWd = doneToday ? wd + 1 : wd;
  const endWeekday = pending.length ? startWd + pending.length - 1 : undefined;
  // semaine terminée : on peut commencer la suivante
  const over = !pending.length || wd > Math.max(...slots.map((x) => x.planned));
  const nextMonday = addDays(monday, 7);
  const nextSlots = weekSlots(program, sessions, nextMonday, 0);
  const ahead = over && nextSlots.some((x) => x.status !== 'done') ? { week: isoDate(nextMonday), slots: nextSlots } : undefined;
  const base = { doneToday, endWeekday, slots, ahead };
  const following = (): DayPlan => {
    const x = nextSlots.find((y) => y.status !== 'done') ?? nextSlots[0];
    return { ...base, template: getTemplate(x.templateId), rest: true, nextWeekday: x.weekday, week: isoDate(nextMonday) };
  };
  const upcoming = slots.find((x) => x.status === 'upcoming');
  if (doneToday) {
    const nxt = catchUp ? pending[0] : upcoming;
    const day = nxt ? Math.max(wd + 1, nxt.weekday) : 8;
    return nxt && day <= 7 ? { ...base, template: getTemplate(nxt.templateId), rest: true, nextWeekday: day } : following();
  }
  if (catchUp && late.length) {
    return { ...base, template: getTemplate(late[0].templateId), rest: false, lateFrom: late[0].weekday, todayTemplate: todaySlot ? getTemplate(todaySlot.templateId) : undefined };
  }
  if (todaySlot) return { ...base, template: getTemplate(todaySlot.templateId), rest: false };
  return upcoming ? { ...base, template: getTemplate(upcoming.templateId), rest: true, nextWeekday: upcoming.weekday } : following();
}

/* ---------- Coach de progression (double progression) ---------- */
export interface Suggestion { kg?: number; reps: number[]; sets: number; text: string; kind: 'new' | 'up' | 'same' | 'more' | 'deload' }

const roundTo = (x: number, step: number) => Math.round(x / step) * step;

export function suggest(item: TemplateItem, ex: Exercise, last: EntryLog | undefined, deload: boolean, st: Settings, lang: Lang): Suggestion {
  const time = item.time || ex.mode === 'duree';
  const sets = deload ? Math.max(1, Math.ceil(item.sets / 2)) : item.sets;
  const unit = time ? 's' : ex.mode === 'cardio' ? 'min' : L(lang, 'reps', 'reps');
  const range = item.min === item.max ? `${item.max}` : `${item.min}-${item.max}`;
  const done = last ? doneSets(last) : [];
  if (ex.mode === 'cardio') {
    return { sets, reps: Array(sets).fill(item.max), kind: 'new', text: L(lang, `Objectif : ${range} min`, `Target: ${range} min`) };
  }
  if (!done.length) {
    return {
      sets, reps: Array(sets).fill(item.max), kind: 'new', kg: item.kg,
      text: time ? L(lang, `Objectif : ${range} s par série`, `Target: ${range} s per set`)
        : ex.mode === 'pdc' ? L(lang, `Objectif : ${range} reps par série`, `Target: ${range} reps per set`)
          : L(lang, `Première fois : choisis une charge pour faire ${range} reps proprement.`, `First time: pick a weight you can lift for ${range} clean reps.`)
    };
  }
  const values = done.map((s) => (time ? s.sec ?? 0 : s.reps ?? 0));
  const prevReps = Array.from({ length: sets }, (_, i) => values[i] ?? values[values.length - 1]);
  const top = Math.max(...done.map((s) => s.kg ?? 0));
  const topSets = done.filter((s) => (s.kg ?? 0) === top);
  const allTop = done.length >= item.sets && topSets.length >= item.sets && topSets.every((s) => (time ? s.sec ?? 0 : s.reps ?? 0) >= item.max);
  const isDb = ['halteres', 'kettlebell'].includes(ex.eq);
  const inc = isDb ? st.incHalteres : st.incBarre;

  if (deload) {
    const kg = top ? roundTo(top * 0.9, inc / 2 || 0.5) : undefined;
    return {
      sets, kg, reps: Array(sets).fill(item.min), kind: 'deload',
      text: L(lang, `Décharge : ${sets} séries${kg ? ` à ${kgStr(kg, lang)} kg (−10 %)` : ''}, sans aller à l'échec.`,
        `Deload: ${sets} sets${kg ? ` at ${kgStr(kg, 'en')} kg (−10%)` : ''}, stay far from failure.`)
    };
  }
  if (time) {
    return allTop
      ? { sets, reps: Array(sets).fill(item.max + 5), kind: 'up', kg: top || undefined, text: L(lang, `Objectif atteint : tiens 5 s de plus par série.`, `Target hit: hold 5 s longer per set.`) }
      : { sets, reps: prevReps.map((v) => Math.min(item.max, v + 5)), kind: 'more', kg: top || undefined, text: L(lang, `Vise ${range} s sur chaque série.`, `Aim for ${range} s on every set.`) };
  }
  if (!top) {
    // poids du corps
    return allTop
      ? { sets, reps: Array(sets).fill(item.max), kind: 'up', text: L(lang, `Toutes tes séries à ${item.max} reps : ajoute 2,5 kg de lest ou passe à une variante plus dure.`, `All sets at ${item.max} reps: add 2.5 kg or move to a harder variation.`) }
      : { sets, reps: prevReps.map((v) => Math.min(item.max, v + 1)), kind: 'more', text: L(lang, `Ajoute 1 rep sur chaque série (objectif ${range}).`, `Add 1 rep to each set (target ${range}).`) };
  }
  if (allTop) {
    const kg = top + inc;
    return {
      sets, kg, reps: Array(sets).fill(item.min), kind: 'up',
      text: L(lang, `${item.max} reps sur toutes les séries : passe à ${kgStr(kg, lang)} kg (+${kgStr(inc, lang)}) et vise au moins ${item.min} reps.`,
        `${item.max} reps on every set: go to ${kgStr(kg, 'en')} kg (+${kgStr(inc, 'en')}) and aim for at least ${item.min} reps.`)
    };
  }
  const below = topSets.some((s) => (s.reps ?? 0) < item.min);
  return {
    sets, kg: top, reps: prevReps.map((v) => Math.min(item.max, Math.max(item.min, v + 1))), kind: below ? 'same' : 'more',
    text: below
      ? L(lang, `Garde ${kgStr(top, lang)} kg et vise au moins ${item.min} ${unit} sur chaque série.`, `Stay at ${kgStr(top, 'en')} kg and get at least ${item.min} ${unit} on every set.`)
      : L(lang, `Garde ${kgStr(top, lang)} kg et ajoute 1 rep là où tu peux (objectif ${item.max}).`, `Stay at ${kgStr(top, 'en')} kg and add 1 rep where you can (target ${item.max}).`)
  };
}

/* ---------- Conseil du coach du jour ---------- */
/** Nom d'une séance enregistrée (les anciennes ont un tiret long). */
export const sessionName = (s: { name: string }) => s.name.replace(' — ', ' · ');

export interface Tip { kind: 'up' | 'more' | 'deload' | 'first' | 'rest'; text: string; ex?: string }

export function coachTip(t: Template | undefined, sessions: Session[], st: Settings, lang: Lang, deload: boolean, rest: boolean): Tip {
  if (rest) return { kind: 'rest', text: L(lang, 'Jour de repos. 30 minutes de marche suffisent : le muscle se construit au repos.', 'Rest day. A 30-minute walk is enough: muscle is built at rest.') };
  if (!t) return { kind: 'first', text: L(lang, 'Choisis un programme : je te dirai quoi soulever à chaque séance.', 'Pick a program: I\'ll tell you what to lift every session.') };
  if (deload) return { kind: 'deload', text: L(lang, 'Semaine de décharge : moitié moins de séries, charges −10 %.', 'Deload week: half the sets, weights −10%.') };
  let more: Tip | null = null;
  let any = false;
  for (const item of t.items) {
    const ex = getEx(item.ex);
    const variant = item.label ? tx(item.label, 'fr') : undefined;
    const last = lastEntry(sessions, item.ex, variant)?.entry;
    if (!last) continue;
    any = true;
    const sug = suggest(item, ex, last, false, st, lang);
    const name = item.label ? tx(item.label, lang) : (lang === 'en' ? ex.en : ex.fr);
    const top = Math.max(0, ...doneSets(last).map((s) => s.kg ?? 0));
    if (sug.kind === 'up' && sug.kg && top) {
      return { kind: 'up', ex: item.ex, text: L(lang, `${name} : passe à ${kgStr(sug.kg, lang)} kg aujourd'hui (+${kgStr(sug.kg - top, lang)} kg).`, `${name}: go up to ${kgStr(sug.kg, 'en')} kg today (+${kgStr(sug.kg - top, 'en')} kg).`) };
    }
    if (!more && sug.kind === 'more' && top) {
      more = { kind: 'more', ex: item.ex, text: L(lang, `${name} : vise 1 rep de plus à ${kgStr(top, lang)} kg aujourd'hui.`, `${name}: aim for 1 more rep at ${kgStr(top, 'en')} kg today.`) };
    }
  }
  if (more) return more;
  if (!any) return { kind: 'first', text: L(lang, 'Première fois sur cette séance : note bien tes charges, je te dirai quoi faire la prochaine fois.', 'First time on this session: log your weights and I\'ll tell you what to do next time.') };
  return { kind: 'more', text: L(lang, 'Mêmes charges que la dernière fois : soigne l\'exécution.', 'Same weights as last time: focus on form.') };
}

/** Semaines d'affilée avec au moins une séance (la semaine en cours ne casse pas la série). */
export function weekStreak(sessions: Session[], now = new Date()) {
  const weeks = new Set(sessions.map((s) => mondayOf(new Date(s.start)).getTime()));
  let d = mondayOf(now);
  if (!weeks.has(d.getTime())) d = addDays(d, -7);
  let n = 0;
  while (weeks.has(d.getTime())) { n++; d = addDays(d, -7); }
  return n;
}

/* ---------- Construire une séance ---------- */
export function buildSession(
  t: Template | undefined, opts: { programId?: string; deload?: boolean; phase?: string; week?: string; sessions: Session[]; settings: Settings; lang: Lang }
): Session {
  const { lang } = opts;
  const entries: EntryLog[] = (t?.items ?? []).map((item) => {
    const ex = getEx(item.ex);
    const variant = item.label ? tx(item.label, 'fr') : undefined;
    const last = lastEntry(opts.sessions, item.ex, variant)?.entry;
    const sug = suggest(item, ex, last, !!opts.deload, opts.settings, lang);
    return {
      ex: item.ex,
      variant,
      label: item.label ? tx(item.label, lang) : undefined,
      target: { sets: item.sets, min: item.min, max: item.max, kg: item.kg, time: item.time, rest: item.rest },
      suggestion: sug.text,
      hint: { kg: sug.kg, reps: sug.reps, prev: last ? doneSets(last).map((s) => fmtSet(s, ex, lang, item.time)) : [] },
      sets: Array.from({ length: sug.sets }, () => ({ done: false })),
      tip: item.note ? tx(item.note, lang) : undefined,
      ss: item.ss
    };
  });
  return {
    id: uid('s_'),
    name: t ? tx(t.name, lang) : L(lang, 'Séance libre', 'Free workout'),
    templateId: t?.id,
    programId: opts.programId,
    start: Date.now(),
    warmup: t?.warmup ?? [],
    warmupDone: [],
    entries,
    cardioAfter: t?.cardioAfter,
    deload: opts.deload,
    phase: opts.phase,
    week: opts.week
  };
}

/** nouvelle entrée pour un exercice ajouté pendant la séance */
export function freeEntry(exId: string, sessions: Session[], lang: Lang): EntryLog {
  const ex = getEx(exId);
  const last = lastEntry(sessions, exId)?.entry;
  const prev = last ? doneSets(last) : [];
  const n = Math.max(3, prev.length);
  return {
    ex: exId,
    hint: { kg: prev.length ? Math.max(...prev.map((s) => s.kg ?? 0)) || undefined : undefined, reps: prev.map((s) => s.reps ?? s.sec ?? 0), prev: prev.map((s) => fmtSet(s, ex, lang)) },
    sets: Array.from({ length: n }, () => ({ done: false }))
  };
}

export function prsOf(s: Session, all: Session[]) {
  const before = all.filter((x) => x.start < s.start);
  const out: { ex: string; kg: number; reps: number; old: number; now: number }[] = [];
  for (const e of s.entries) {
    const b = bestOf(before, e.ex).e1rm;
    const cur = bestOf([s], e.ex);
    if (cur.set && cur.e1rm > b + 0.01 && b > 0) out.push({ ex: e.ex, kg: cur.set.kg!, reps: cur.set.reps!, old: b, now: cur.e1rm });
  }
  return out;
}
