import type { CycleBlock, Goal, Lang, Program, SessionType, Template, TemplateItem } from '../types';
import { BUILTIN_TEMPLATES } from '../data/library';
import { getEx, useAllExercises } from './exercises';
import { uid, useStore } from './store';

export interface CoachForm {
  sexe: 'homme' | 'femme' | '';
  age: number;
  taille: number;
  poids: number;
  cible?: number;
  goal: Goal;
  level: 1 | 2 | 3;
  perWeek: number;
  duration: number;
  place: 'salle' | 'maison' | 'exterieur';
  equipment: string[];
  focus: string;
  limits: string;
  cardio: boolean;
}

type Ex = ReturnType<typeof useAllExercises>[number];

/** Catalogue envoyé au modèle : exercices utiles, filtrés selon le matériel disponible. */
export function catalogFor(form: CoachForm, all: Ex[]): Ex[] {
  const used = new Set(BUILTIN_TEMPLATES.flatMap((t) => [...t.items.map((i) => i.ex), ...t.warmup.map((w) => w.ex)]));
  const eq = new Set(form.equipment.length ? form.equipment : ['pdc']);
  eq.add('pdc');
  const ok = (e: Ex) => eq.has(e.eq) || e.eq === 'autre' && e.cat === 'etirement';
  const pick = all.filter((e) => used.has(e.id) && ok(e));
  const extra = all.filter((e) => !used.has(e.id) && ok(e) && ['muscu', 'force', 'cardio', 'plyo'].includes(e.cat) && e.lvl <= form.level + 1 && (e.img > 0 || e.insFr));
  return [...pick, ...extra].slice(0, 260);
}

const SYSTEM = (lang: Lang) => `Tu es un préparateur physique diplômé et un coach de musculation exigeant mais bienveillant.
Tu conçois des programmes sûrs, réalistes et efficaces, basés sur les principes reconnus : surcharge progressive (double progression sur des fourchettes de répétitions), volume adapté au niveau, fréquence de 2 fois par muscle et par semaine quand c'est possible, semaines de décharge, échauffement spécifique.
Tu n'utilises QUE des identifiants d'exercices présents dans le catalogue fourni.
Tu réponds UNIQUEMENT avec un objet JSON valide, sans texte autour, sans bloc de code.
Tous les textes (noms, descriptions, notes, conseils, doses) sont rédigés en ${lang === 'en' ? 'anglais' : 'français'}.
Schéma :
{"name": string, "desc": string, "goal": "seche"|"masse"|"force"|"forme"|"endurance"|"mobilite", "perWeek": number,
 "cycle": [{"label": string, "kind": "normal"|"decharge"|"pause", "weeks": number}],
 "sessions": [{"name": string, "type": "muscu"|"calisthenie"|"hiit"|"cardio"|"mobilite", "duration": number, "weekday": number|null, "desc": string,
   "warmup": [{"ex": string, "dose": string}],
   "items": [{"ex": string, "sets": number, "min": number, "max": number, "rest": number, "time": boolean, "note": string}],
   "cardioAfter": boolean}],
 "tips": [string]}
Règles : "min"/"max" = fourchette de répétitions (ou de secondes si "time" vaut true, ou de minutes pour un exercice de cardio). "rest" en secondes. "weekday" : 1 = lundi … 7 = dimanche. 4 à 7 exercices par séance (hors échauffement), 2 à 4 exercices d'échauffement. 3 à 6 conseils courts et concrets (nutrition incluse si l'objectif est la sèche ou la prise de muscle).`;

function userPrompt(f: CoachForm, catalog: Ex[], lang: Lang) {
  const lines = catalog.map((e) => `${e.id} | ${lang === 'en' ? e.en : e.fr} | ${[...e.p, ...e.s.map((m) => '(' + m + ')')].join(',')} | ${e.eq}`).join('\n');
  return `Profil :
- Sexe : ${f.sexe || 'non précisé'} · Âge : ${f.age || '?'} ans · Taille : ${f.taille || '?'} cm · Poids : ${f.poids || '?'} kg${f.cible ? ` · Poids visé : ${f.cible} kg` : ''}
- Objectif : ${f.goal} · Niveau : ${['', 'débutant', 'intermédiaire', 'avancé'][f.level]}
- Disponibilité : ${f.perWeek} séances par semaine, ${f.duration} minutes maximum par séance
- Lieu : ${f.place} · Matériel : ${f.equipment.join(', ') || 'aucun'}
- Muscles ou points à prioriser : ${f.focus || 'aucun en particulier'}
- Contraintes, douleurs ou blessures : ${f.limits || 'aucune'}
- Cardio souhaité : ${f.cardio ? 'oui' : 'non'}

Crée un programme de ${f.perWeek} séances différentes (ou en rotation si c'est plus pertinent) avec un cycle de 8 à 12 semaines incluant au moins une décharge.

Catalogue (id | nom | muscles principaux,(secondaires) | matériel) :
${lines}`;
}

interface AiPlan {
  name: string; desc: string; goal: Goal; perWeek: number; cycle?: CycleBlock[]; tips?: string[];
  sessions: { name: string; type: SessionType; duration: number; weekday: number | null; desc: string; cardioAfter?: boolean;
    warmup: { ex: string; dose: string }[]; items: (TemplateItem & { note?: string })[] }[];
}

export class AiError extends Error {
  constructor(public code: 'nokey' | 'auth' | 'credit' | 'quota' | 'network' | 'long' | 'format' | 'api', msg?: string) { super(msg ?? code); }
}

/** Demande au modèle, en flux : la connexion reste vivante pendant toute la réponse.
 *  Le modèle réfléchit avant de répondre et cette réflexion compte dans maxTokens : on règle l'effort,
 *  et on signale clairement une réponse coupée au lieu d'essayer de la lire. */
export async function askClaude(system: string, prompt: string | unknown[], maxTokens = 8000, effort: 'low' | 'medium' = 'low'): Promise<string> {
  const st = useStore.getState().settings;
  if (!st.apiKey) throw new AiError('nokey');
  let res: Response;
  try {
    res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': st.apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true'
      },
      body: JSON.stringify({ model: st.model, max_tokens: maxTokens, stream: true, output_config: { effort }, system, messages: [{ role: 'user', content: prompt }] })
    });
  } catch {
    throw new AiError('network');
  }
  if (!res.ok) {
    const msg = String((await res.json().catch(() => null))?.error?.message ?? res.status);
    if (/credit balance/i.test(msg)) throw new AiError('credit', msg);
    if (res.status === 401 || res.status === 403) throw new AiError('auth', msg);
    if (res.status === 429 || res.status === 529) throw new AiError('quota', msg);
    throw new AiError('api', msg);
  }
  let text = '';
  let stop = '';
  const onEvent = (line: string) => {
    if (!line.startsWith('data:')) return;
    let e: { type?: string; delta?: { type?: string; text?: string; stop_reason?: string }; error?: { type?: string; message?: string } };
    try { e = JSON.parse(line.slice(5)); } catch { return; }
    if (e.type === 'content_block_delta' && e.delta?.type === 'text_delta') text += e.delta.text ?? '';
    else if (e.type === 'message_delta' && e.delta?.stop_reason) stop = e.delta.stop_reason;
    else if (e.type === 'error') throw new AiError(e.error?.type === 'overloaded_error' ? 'quota' : 'api', e.error?.message);
  };
  const reader = res.body!.getReader();
  const dec = new TextDecoder();
  let buf = '';
  for (;;) {
    let r: ReadableStreamReadResult<Uint8Array>;
    try { r = await reader.read(); } catch { throw new AiError('network'); }
    buf += dec.decode(r.value, { stream: !r.done });
    const lines = buf.split('\n');
    buf = r.done ? '' : lines.pop()!;
    lines.forEach(onEvent);
    if (r.done) break;
  }
  if (stop === 'max_tokens') throw new AiError('long');
  if (!stop) throw new AiError('network');
  return text;
}

/** Message clair pour chaque cause d'échec. */
export function aiErrorText(e: unknown, L: (fr: string, en: string) => string): string {
  const x = e instanceof AiError ? e : new AiError('api');
  return {
    nokey: L('Ajoute d\'abord ta clé API dans les Réglages.', 'Add your API key in Settings first.'),
    auth: L('Clé API refusée. Vérifie-la dans les Réglages.', 'API key rejected. Check it in Settings.'),
    credit: L('Ton compte Anthropic n\'a plus de crédit. Recharge-le sur console.anthropic.com.', 'Your Anthropic account is out of credit. Top it up at console.anthropic.com.'),
    quota: L('Le service est saturé ou tu as fait trop de demandes. Réessaie dans une minute.', 'The service is busy or you made too many requests. Try again in a minute.'),
    network: L('La connexion a été coupée. Garde l\'appli ouverte à l\'écran et réessaie.', 'The connection dropped. Keep the app open on screen and try again.'),
    long: L('La réponse était trop longue et a été coupée. Réessaie.', 'The answer was too long and got cut off. Try again.'),
    format: L('La réponse reçue est illisible. Réessaie.', 'The answer could not be read. Try again.'),
    api: L('Erreur du service', 'Service error') + (x.message && x.message !== 'api' ? ` : ${x.message.slice(0, 140)}` : '.')
  }[x.code];
}

function parsePlan(text: string): AiPlan {
  const a = text.indexOf('{');
  const b = text.lastIndexOf('}');
  if (a < 0 || b < a) throw new AiError('format');
  try {
    return JSON.parse(text.slice(a, b + 1)) as AiPlan;
  } catch {
    throw new AiError('format');
  }
}

const clamp = (n: unknown, lo: number, hi: number, d: number) => {
  const x = Number(n);
  return Number.isFinite(x) ? Math.min(hi, Math.max(lo, Math.round(x))) : d;
};

/** Génère puis valide un programme ; renvoie le programme et ses séances (non enregistrés). */
export async function generateProgram(form: CoachForm, all: Ex[], lang: Lang): Promise<{ program: Program; templates: Template[] }> {
  const catalog = catalogFor(form, all);
  const known = new Set(all.map((e) => e.id));
  const text = await askClaude(SYSTEM(lang), userPrompt(form, catalog, lang), 32000, 'medium');
  const plan = parsePlan(text);
  if (!Array.isArray(plan.sessions) || !plan.sessions.length) throw new AiError('format');
  const now = Date.now();
  const templates: Template[] = plan.sessions.map((s) => ({
    id: uid('t_'),
    name: String(s.name || 'Séance'),
    type: (['muscu', 'calisthenie', 'hiit', 'cardio', 'mobilite'].includes(s.type) ? s.type : 'muscu') as SessionType,
    place: form.place,
    level: form.level,
    duration: clamp(s.duration, 10, 180, form.duration),
    desc: s.desc ? String(s.desc) : undefined,
    cardioAfter: !!s.cardioAfter,
    warmup: (s.warmup ?? []).filter((w) => known.has(w.ex)).map((w) => ({ ex: w.ex, dose: String(w.dose ?? '') })),
    items: (s.items ?? []).filter((i) => known.has(i.ex)).map((i) => {
      const min = clamp(i.min, 1, 600, 8);
      return {
        ex: i.ex, sets: clamp(i.sets, 1, 10, 3), min, max: Math.max(min, clamp(i.max, 1, 600, min)),
        rest: clamp(i.rest, 0, 600, 90), time: !!i.time || getEx(i.ex).mode === 'duree', note: i.note ? String(i.note) : undefined
      };
    }),
    createdAt: now
  })).filter((t) => t.items.length);
  if (!templates.length) throw new AiError('format');
  const cycle = (plan.cycle ?? []).filter((c) => c && c.weeks > 0).map((c) => ({
    label: String(c.label), kind: (['normal', 'decharge', 'pause'].includes(c.kind) ? c.kind : 'normal') as CycleBlock['kind'], weeks: clamp(c.weeks, 1, 12, 1)
  }));
  const program: Program = {
    id: uid('p_'),
    name: String(plan.name || 'Programme IA'),
    desc: String(plan.desc || ''),
    goal: (['seche', 'masse', 'force', 'forme', 'endurance', 'mobilite'].includes(plan.goal) ? plan.goal : form.goal) as Goal,
    level: form.level,
    place: form.place,
    perWeek: clamp(plan.perWeek, 1, 7, form.perWeek),
    days: templates.map((t, i) => {
      const wd = plan.sessions[i]?.weekday;
      return { templateId: t.id, weekday: wd && wd >= 1 && wd <= 7 ? wd : undefined };
    }),
    cycle: cycle.length ? cycle : undefined,
    tips: (plan.tips ?? []).map(String).slice(0, 8),
    ai: true,
    createdAt: now
  };
  return { program, templates };
}
