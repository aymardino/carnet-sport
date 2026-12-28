import { frameCount, isDrawn } from './exercises';
import type { Exercise } from '../types';
import { BUILTIN_TEMPLATES } from '../data/library';

/* Alternatives quand une machine est prise : même muscle, même mouvement, matériel varié. */

const PATTERNS: [string, RegExp][] = [
  ['pullover', /pullover/],
  ['fly', /fly|flye|crossover|butterfly|pec deck|iron cross|cross over/],
  ['reardelt', /rear delt|reverse fly|face pull|pull apart|back flyes/],
  ['lateral', /lateral|deltoid raise|scaption|upright/],
  ['frontraise', /front .*raise|front raise|plate raise/],
  ['legcurl', /leg curl|hamstring curl|glute.ham|nordic/],
  ['curl', /curl/],
  ['triceps', /tricep|skull|pushdown|kickback|jm press|tate press/],
  ['shrug', /shrug/],
  ['calf', /calf|calves/],
  ['legext', /leg extension/],
  ['legpress', /leg press|hack squat/],
  ['hipthrust', /hip thrust|glute bridge|bridge|hip raise|butt lift|kickback/],
  ['hinge', /deadlift|good morning|pull through|hyperextension|back extension|swing|hip hinge/],
  ['lunge', /lunge|split squat|step.?up|bulgarian/],
  ['squat', /squat/],
  ['vpull', /pull-?up|pullup|chin|pulldown|lat pull|dead hang/],
  ['hpull', /row/],
  ['vpress', /shoulder press|military|overhead press|arnold|push press|handstand|pike|landmine|bradford/],
  ['hpress', /bench press|chest press|floor press|push-?up|pushup|dip|svend|board press|pin press/],
  ['abs', /crunch|sit-?up|leg raise|knee raise|ab roll|rollout|plank|hollow|dead bug|twist|wood ?chop|pallof|jackknife|flutter|toe touch|l-sit/],
  ['cardio', /run|jog|bike|bicycl|rowing, stationary|elliptical|stair|swim|walk|rope jump|jumping/]
];

export function pattern(e: Exercise): string | undefined {
  const n = e.en.toLowerCase();
  return PATTERNS.find(([, re]) => re.test(n))?.[0];
}

const angle = (e: Exercise) => (/incline/i.test(e.en) ? 'incline' : /decline/i.test(e.en) ? 'decline' : 'flat');
const EXOTIC = new Set(['strongman', 'halterophilie', 'plyo']);
const MODS = /band|chain|bosu|exercise ball|suspended|sled/i;
const ODD = /jump|isometric|balance|throw|plyo/i;

let popular: Set<string> | null = null;
const isPopular = (id: string) => {
  popular ??= new Set(BUILTIN_TEMPLATES.flatMap((t) => t.items.map((i) => i.ex)));
  return popular.has(id);
};

const compatible = (a: Exercise, b: Exercise) => {
  if (a.mode === 'cardio' || b.mode === 'cardio') return a.mode === b.mode;
  if (a.cat === 'etirement' || b.cat === 'etirement') return a.cat === b.cat;
  return true;
};

export function alternatives(ex: Exercise, all: Exercise[], n = 8): Exercise[] {
  const pat = pattern(ex);
  const ang = angle(ex);
  const scored: { e: Exercise; s: number }[] = [];
  for (const e of all) {
    if (e.id === ex.id || !compatible(ex, e)) continue;
    if (EXOTIC.has(e.cat) && e.cat !== ex.cat) continue;
    if (e.en.toLowerCase().endsWith('-smr')) continue;
    const shared = e.p.filter((m) => ex.p.includes(m)).length;
    if (!shared) continue;
    let s = shared * 10;
    s += [...e.p, ...e.s].filter((m) => [...ex.p, ...ex.s].includes(m)).length;
    const pe = pattern(e);
    if (pat && pe) s += pe === pat ? 9 : -7;
    else if (pat && !pe) s -= 4;
    if (angle(e) === ang) s += 2;
    if (e.m && e.m === ex.m) s += 2;
    if (e.f && e.f === ex.f) s += 2;
    if (isPopular(e.id)) s += 4;
    if (frameCount(e) > 0) s += isDrawn(e) ? 1.5 : 1;
    if (e.lvl > ex.lvl + 1) s -= 4;
    if (MODS.test(e.en) && !MODS.test(ex.en)) s -= 6;
    if (ODD.test(e.en) && !ODD.test(ex.en)) s -= 6;
    if (e.eq !== ex.eq) s += 1;
    scored.push({ e, s });
  }
  scored.sort((a, b) => b.s - a.s);
  // de la variété : 3 propositions au plus par type de matériel
  const perEq = new Map<string, number>();
  const out: Exercise[] = [];
  for (const { e } of scored) {
    const k = perEq.get(e.eq) ?? 0;
    if (k >= 3) continue;
    perEq.set(e.eq, k + 1);
    out.push(e);
    if (out.length >= n) break;
  }
  return out;
}
