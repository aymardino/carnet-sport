import type {
  ActiveProgram, EntryLog, Exercise, Lang, PhaseKind, Program, Session, SetLog, Settings, Template, TemplateItem, Txt
} from '../types';
import { getEx, getTemplate } from './exercises';
import { nb, tx } from './i18n';
import { addDays, daysBetween, mondayOf, parseIso, weekday } from './dates';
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

/** Prochaine série à faire (exercice en cours, puis les suivants, puis ce qui reste), avec les valeurs proposées. */
export function nextSet(s: Session, cur: number): { i: number; j: number; set: SetLog } | undefined {
  const n = s.entries.length;
  const from = Math.min(Math.max(0, cur), Math.max(0, n - 1));
  for (let k = 0; k < n; k++) {
    const i = (from + k) % n;
    const e = s.entries[i];
    const j = e.sets.findIndex((x) => !x.done);
    if (j < 0) continue;
    const st = e.sets[j];
    const mode = getEx(e.ex).mode;
    const plan = e.hint?.reps?.[j] ?? e.target?.max;
    const set: SetLog = { ...st, kg: st.kg ?? e.hint?.kg };
    if (mode === 'cardio') set.sec = st.sec ?? (plan ? plan * 60 : undefined);
    else if (e.target?.time || mode === 'duree') set.sec = st.sec ?? plan;
    else set.reps = st.reps ?? plan;
    return { i, j, set };
  }
  return undefined;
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
export interface WeekSlot { templateId: string; weekday: number; status: SlotStatus; sessionId?: string }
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
}

/** Séance du jour, avec rattrapage : une séance ratée est proposée le jour suivant et la semaine se décale. */
export function dayPlan(program: Program, sessions: Session[], date: Date, catchUp = true): DayPlan {
  const scheduled = program.days.some((d) => d.weekday);
  if (!scheduled) {
    const p = planFor(program, sessions, date);
    return { template: p.template, rest: false, doneToday: false, slots: [] };
  }
  const mon = mondayOf(date).getTime();
  const end = mon + 7 * 86400000;
  const dayStart = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const wk = sessions.filter((s) => s.programId === program.id && s.start >= mon && s.start < end).sort((a, b) => a.start - b.start);
  const wd = weekday(date);
  const used = new Set<string>();
  const slots: WeekSlot[] = [...program.days].sort((a, b) => (a.weekday ?? 0) - (b.weekday ?? 0)).map((d) => {
    const s = wk.find((x) => !used.has(x.id) && x.templateId === d.templateId);
    if (s) used.add(s.id);
    const w = d.weekday ?? 0;
    return { templateId: d.templateId, weekday: w, sessionId: s?.id, status: s ? 'done' : w < wd ? 'late' : w === wd ? 'today' : 'upcoming' };
  });
  const doneToday = wk.some((s) => s.start >= dayStart && s.start < dayStart + 86400000);
  const pending = slots.filter((x) => x.status !== 'done');
  const late = slots.filter((x) => x.status === 'late');
  const todaySlot = slots.find((x) => x.weekday === wd && x.status === 'today');
  const startWd = doneToday ? wd + 1 : wd;
  const endWeekday = pending.length ? startWd + pending.length - 1 : undefined;
  const nextAfter = slots.find((x) => x.status === 'upcoming') ?? slots[0];
  if (doneToday) {
    const nxt = catchUp ? pending[0] : slots.find((x) => x.status === 'upcoming');
    return { template: getTemplate((nxt ?? nextAfter).templateId), rest: true, nextWeekday: nxt ? Math.max(wd + 1, nxt.weekday) : nextAfter.weekday, doneToday, endWeekday, slots };
  }
  if (catchUp && late.length) {
    return {
      template: getTemplate(late[0].templateId), rest: false, lateFrom: late[0].weekday,
      todayTemplate: todaySlot ? getTemplate(todaySlot.templateId) : undefined, doneToday, endWeekday, slots
    };
  }
  if (todaySlot) return { template: getTemplate(todaySlot.templateId), rest: false, doneToday, endWeekday, slots };
  return { template: getTemplate(nextAfter.templateId), rest: true, nextWeekday: nextAfter.weekday, doneToday, endWeekday, slots };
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
  t: Template | undefined, opts: { programId?: string; deload?: boolean; phase?: string; sessions: Session[]; settings: Settings; lang: Lang }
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
    phase: opts.phase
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
