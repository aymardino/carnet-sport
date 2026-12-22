import type { Program, Template, TemplateItem, Txt, WarmupItem } from '../types';

/* Bibliothèque prédéfinie : séances et programmes (bilingue). */

const T = (fr: string, en: string): Txt => ({ fr, en });

function it(ex: string, sets: number, reps: string | number, rest = 90, o: Partial<TemplateItem> = {}): TemplateItem {
  const [a, b] = typeof reps === 'number' ? [reps, reps] : reps.split('-').map(Number);
  return { ex, sets, min: a, max: b ?? a, rest, ...o };
}
/** élément chronométré (secondes) */
const sec = (ex: string, sets: number, reps: string | number, rest = 45, o: Partial<TemplateItem> = {}) =>
  it(ex, sets, reps, rest, { time: true, ...o });
const w = (ex: string, dose: Txt): WarmupItem => ({ ex, dose });
const side = (n: number) => T(`${n} / côté`, `${n} / side`);

function tpl(
  id: string, name: Txt, type: Template['type'], place: Template['place'], level: number, duration: number,
  desc: Txt, items: TemplateItem[], warmup: WarmupItem[] = [], o: Partial<Template> = {}
): Template {
  return { id, name, type, place, level, duration, desc, items, warmup, builtin: true, ...o };
}

const WU_HAUT = [w('x_rotation_thoracique', side(8)), w('x_wall_slides', '10'), w('Band_Pull_Apart', '15')];
const WU_BAS = [w('x_genou_mur', side(10)), w('x_hanche_9090', side(5)), w('Bodyweight_Squat', '10')];
const WU_FULL = [w('Jumping_Jacks', '30 s'), w('Worlds_Greatest_Stretch', side(3)), w('Bodyweight_Squat', '10')];
const WU_CARDIO = [w('High_Knees', '30 s'), w('Butt_Kicks', '30 s'), w('Worlds_Greatest_Stretch', side(3))];

export const BUILTIN_TEMPLATES: Template[] = [
  /* ---------- Sèche 5 jours ---------- */
  tpl('s5_j1', T('J1 — Poussée lourde', 'D1 — Heavy push'), 'muscu', 'salle', 2, 65,
    T('Développé couché lourd puis volume pecs, épaules et triceps.', 'Heavy bench press, then chest, shoulder and triceps volume.'), [
      it('Barbell_Bench_Press_-_Medium_Grip', 4, '4-6', 180),
      it('Close-Grip_Barbell_Bench_Press', 3, '6-8', 150),
      it('Incline_Dumbbell_Press', 3, '8-10', 120),
      it('Side_Lateral_Raise', 3, '12-15', 60),
      it('Triceps_Pushdown', 3, '10-12', 60, { label: T('Extensions triceps poulie', 'Cable triceps pushdown') })
    ], [w('x_rotation_thoracique', side(8)), w('x_wall_slides', '10'), w('x_pompes_omoplates', '10')], { cardioAfter: true }),
  tpl('s5_j2', T('J2 — Tirage', 'D2 — Pull'), 'muscu', 'salle', 2, 60,
    T('Dos en largeur et en épaisseur, arrière d\'épaules et biceps.', 'Back width and thickness, rear delts and biceps.'), [
      it('Wide-Grip_Lat_Pulldown', 4, '6-10', 150, { label: T('Tractions ou tirage prise large', 'Pull-ups or wide-grip pulldown') }),
      it('Dumbbell_Incline_Row', 3, '8-10', 120, { label: T('Rowing avec appui poitrine', 'Chest-supported row') }),
      it('One-Arm_Dumbbell_Row', 3, '10-12', 90),
      it('Face_Pull', 3, '12-15', 60),
      it('Barbell_Curl', 3, '8-10', 75)
    ], [w('Cat_Stretch', '10'), w('x_dead_hang', '20-30 s'), w('Face_Pull', T('15 très léger', '15 very light'))], { cardioAfter: true }),
  tpl('s5_j3', T('J3 — Jambes + abdos', 'D3 — Legs + abs'), 'muscu', 'salle', 2, 60,
    T('Squat lourd, presse, ischios, mollets et gainage suspendu.', 'Heavy squat, leg press, hamstrings, calves and hanging core.'), [
      it('Barbell_Squat', 3, '5-6', 180),
      it('Leg_Press', 3, '10-12', 120),
      it('Lying_Leg_Curls', 3, '10-12', 90),
      it('Standing_Calf_Raises', 3, '12-15', 60),
      it('Hanging_Leg_Raise', 3, '10-15', 60)
    ], [w('x_genou_mur', side(10)), w('x_hanche_9090', side(5)), w('Goblet_Squat', T('2 × 5, pause 3 s en bas', '2 × 5, 3 s pause at the bottom'))]),
  tpl('s5_j4', T('J4 — Épaules + bench volume', 'D4 — Shoulders + bench volume'), 'muscu', 'salle', 2, 60,
    T('Développé militaire, développé couché marqué et isolation.', 'Overhead press, paused bench and isolation work.'), [
      it('Seated_Barbell_Military_Press', 3, '6-8', 150, { label: T('Développé militaire assis (dossier)', 'Seated overhead press (back support)') }),
      it('Barbell_Bench_Press_-_Medium_Grip', 3, '5-6', 150, { label: T('Développé couché pause (1 s)', 'Paused bench press (1 s)'), note: T('Marque 1 s d\'arrêt sur la poitrine.', 'Hold 1 s on the chest.') }),
      it('Cable_Crossover', 3, '12-15', 60),
      it('Standing_Low-Pulley_Deltoid_Raise', 3, '12-15', 60, { label: T('Élévations latérales poulie', 'Cable lateral raise') }),
      it('Cable_Rope_Overhead_Triceps_Extension', 3, '10-12', 60)
    ], [w('x_rotation_thoracique', side(8)), w('x_wall_slides', '10'), w('External_Rotation_with_Cable', side(12))], { cardioAfter: true }),
  tpl('s5_j5', T('J5 — Dos + soulevé de terre', 'D5 — Back + deadlift'), 'muscu', 'salle', 2, 60,
    T('Soulevé de terre, tirages, biceps et abdos à la poulie.', 'Deadlift, rows, biceps and cable abs.'), [
      it('Barbell_Deadlift', 3, '4-5', 180),
      it('V-Bar_Pulldown', 3, '8-10', 120, { label: T('Tirage poitrine prise neutre', 'Neutral-grip pulldown') }),
      it('Seated_Cable_Rows', 3, '10-12', 90),
      it('Hammer_Curls', 3, '10-12', 60),
      it('Cable_Crunch', 3, '10-15', 60)
    ], [w('Cat_Stretch', '10'), w('x_bird_dog', side(6)), w('Butt_Lift_Bridge', '12'), w('x_charniere_baton', '8')]),

  /* ---------- Push Pull Legs ---------- */
  tpl('ppl_push_a', T('Push A — Pecs dominante', 'Push A — Chest focus'), 'muscu', 'salle', 2, 60,
    T('Développé couché lourd, épaules et triceps.', 'Heavy bench, shoulders and triceps.'), [
      it('Barbell_Bench_Press_-_Medium_Grip', 4, '6-8', 150),
      it('Seated_Dumbbell_Press', 3, '8-10', 120),
      it('Incline_Dumbbell_Press', 3, '8-12', 90),
      it('Side_Lateral_Raise', 4, '12-15', 60),
      it('Triceps_Pushdown_-_Rope_Attachment', 3, '10-12', 60, { ss: true }),
      it('Cable_Rope_Overhead_Triceps_Extension', 2, '12-15', 60)
    ], WU_HAUT),
  tpl('ppl_pull_a', T('Pull A — Largeur du dos', 'Pull A — Back width'), 'muscu', 'salle', 2, 60,
    T('Tractions, rowing barre, arrière d\'épaules, biceps.', 'Pull-ups, barbell rows, rear delts, biceps.'), [
      it('Pullups', 4, '6-10', 150),
      it('Bent_Over_Barbell_Row', 3, '8-10', 120),
      it('Seated_Cable_Rows', 3, '10-12', 90),
      it('Face_Pull', 3, '15', 60),
      it('Barbell_Curl', 3, '8-12', 60),
      it('Hammer_Curls', 2, '10-12', 60)
    ], [w('Cat_Stretch', '10'), w('x_dead_hang', '30 s'), w('Band_Pull_Apart', '15')]),
  tpl('ppl_legs_a', T('Legs A — Squat', 'Legs A — Squat'), 'muscu', 'salle', 2, 65,
    T('Squat lourd, chaîne postérieure, mollets, abdos.', 'Heavy squat, posterior chain, calves, abs.'), [
      it('Barbell_Squat', 4, '6-8', 180),
      it('Romanian_Deadlift', 3, '8-10', 150),
      it('Leg_Press', 3, '10-12', 120),
      it('Lying_Leg_Curls', 3, '10-12', 75),
      it('Standing_Calf_Raises', 4, '12-15', 60),
      it('Hanging_Leg_Raise', 3, '10-15', 60)
    ], WU_BAS),
  tpl('ppl_push_b', T('Push B — Épaules dominante', 'Push B — Shoulder focus'), 'muscu', 'salle', 2, 60,
    T('Développé militaire, incliné, dips et isolation.', 'Overhead press, incline, dips and isolation.'), [
      it('Standing_Military_Press', 4, '5-8', 150),
      it('Barbell_Incline_Bench_Press_-_Medium_Grip', 3, '8-10', 120),
      it('Dips_-_Chest_Version', 3, '8-12', 90),
      it('Cable_Crossover', 3, '12-15', 60),
      it('Cable_Seated_Lateral_Raise', 3, '12-15', 60),
      it('EZ-Bar_Skullcrusher', 3, '10-12', 60)
    ], WU_HAUT),
  tpl('ppl_pull_b', T('Pull B — Épaisseur du dos', 'Pull B — Back thickness'), 'muscu', 'salle', 2, 60,
    T('Soulevé de terre, tirage, rowing unilatéral, trapèzes.', 'Deadlift, pulldown, one-arm row, traps.'), [
      it('Barbell_Deadlift', 3, '4-6', 180),
      it('Wide-Grip_Lat_Pulldown', 3, '8-12', 120),
      it('One-Arm_Dumbbell_Row', 3, '10-12', 90),
      it('Reverse_Flyes', 3, '12-15', 60),
      it('Incline_Dumbbell_Curl', 3, '10-12', 60),
      it('Barbell_Shrug', 3, '10-12', 60)
    ], [w('Cat_Stretch', '10'), w('x_charniere_baton', '8'), w('Butt_Lift_Bridge', '12')]),
  tpl('ppl_legs_b', T('Legs B — Fessiers & quadris', 'Legs B — Glutes & quads'), 'muscu', 'salle', 2, 65,
    T('Squat avant, bulgare, hip thrust et isolation.', 'Front squat, Bulgarian split squat, hip thrust and isolation.'), [
      it('Front_Barbell_Squat', 3, '6-8', 180),
      it('x_squat_bulgare', 3, '8-10', 120),
      it('Barbell_Hip_Thrust', 3, '8-12', 120),
      it('Leg_Extensions', 3, '12-15', 60),
      it('Seated_Leg_Curl', 3, '10-12', 60),
      it('Seated_Calf_Raise', 4, '12-15', 60),
      it('Cable_Crunch', 3, '12-15', 60)
    ], WU_BAS),

  /* ---------- Haut / Bas ---------- */
  tpl('hb_haut_a', T('Haut A — Force', 'Upper A — Strength'), 'muscu', 'salle', 2, 60,
    T('Gros mouvements lourds pour le haut du corps.', 'Heavy compound lifts for the upper body.'), [
      it('Barbell_Bench_Press_-_Medium_Grip', 4, '5-6', 180),
      it('Bent_Over_Barbell_Row', 4, '6-8', 150),
      it('Seated_Dumbbell_Press', 3, '8-10', 120),
      it('Wide-Grip_Lat_Pulldown', 3, '8-10', 90),
      it('Barbell_Curl', 2, '10-12', 60, { ss: true }),
      it('Triceps_Pushdown', 2, '10-12', 60)
    ], WU_HAUT),
  tpl('hb_bas_a', T('Bas A — Force', 'Lower A — Strength'), 'muscu', 'salle', 2, 60,
    T('Squat lourd et chaîne postérieure.', 'Heavy squat and posterior chain.'), [
      it('Barbell_Squat', 4, '5-6', 180),
      it('Romanian_Deadlift', 3, '8-10', 150),
      it('Leg_Press', 3, '10-12', 120),
      it('Lying_Leg_Curls', 3, '10-12', 75),
      it('Standing_Calf_Raises', 3, '12-15', 60),
      sec('Plank', 3, '45-60', 45)
    ], WU_BAS),
  tpl('hb_haut_b', T('Haut B — Volume', 'Upper B — Volume'), 'muscu', 'salle', 2, 60,
    T('Plus de répétitions, haltères et poulies.', 'Higher reps with dumbbells and cables.'), [
      it('Incline_Dumbbell_Press', 4, '8-10', 120),
      it('Seated_Cable_Rows', 4, '10-12', 90),
      it('Arnold_Dumbbell_Press', 3, '10-12', 90),
      it('Chin-Up', 3, '6-10', 120),
      it('Side_Lateral_Raise', 3, '12-15', 60),
      it('Hammer_Curls', 2, '12', 60, { ss: true }),
      it('Cable_Rope_Overhead_Triceps_Extension', 2, '12', 60)
    ], WU_HAUT),
  tpl('hb_bas_b', T('Bas B — Volume', 'Lower B — Volume'), 'muscu', 'salle', 2, 60,
    T('Soulevé de terre, hack squat, fentes et gainage.', 'Deadlift, hack squat, lunges and core.'), [
      it('Barbell_Deadlift', 3, '4-6', 180),
      it('Hack_Squat', 3, '8-10', 120),
      it('Dumbbell_Lunges', 3, '10-12', 90),
      it('Seated_Leg_Curl', 3, '12', 75),
      it('Seated_Calf_Raise', 3, '15', 60),
      it('Hanging_Leg_Raise', 3, '10-15', 60)
    ], WU_BAS),

  /* ---------- Full body débutant ---------- */
  tpl('fb_a', T('Full body A', 'Full body A'), 'muscu', 'salle', 1, 50,
    T('Tout le corps, mouvements simples et sûrs.', 'Whole body, simple and safe movements.'), [
      it('Goblet_Squat', 3, '10-12', 90),
      it('Dumbbell_Bench_Press', 3, '8-12', 90),
      it('Wide-Grip_Lat_Pulldown', 3, '10-12', 90),
      it('Dumbbell_Shoulder_Press', 2, '10-12', 75),
      it('Lying_Leg_Curls', 2, '12', 60),
      sec('Plank', 3, '30-45', 45)
    ], WU_FULL),
  tpl('fb_b', T('Full body B', 'Full body B'), 'muscu', 'salle', 1, 50,
    T('Tout le corps, machines et haltères.', 'Whole body, machines and dumbbells.'), [
      it('Leg_Press', 3, '10-12', 90),
      it('Seated_Cable_Rows', 3, '10-12', 90),
      it('Machine_Bench_Press', 3, '10-12', 90),
      it('Stiff-Legged_Dumbbell_Deadlift', 3, '10-12', 90),
      it('Side_Lateral_Raise', 2, '12-15', 60),
      it('Dumbbell_Bicep_Curl', 2, '12', 60, { ss: true }),
      it('Triceps_Pushdown', 2, '12', 60),
      it('Dead_Bug', 2, '10', 45)
    ], WU_FULL),

  /* ---------- Force 5×5 ---------- */
  tpl('f5_a', T('5×5 — Séance A', '5×5 — Workout A'), 'muscu', 'salle', 2, 60,
    T('Squat, développé couché, rowing. Ajoute 2,5 kg dès que les 5×5 passent.', 'Squat, bench, row. Add 2.5 kg as soon as all 5×5 are done.'), [
      it('Barbell_Squat', 5, '5', 180),
      it('Barbell_Bench_Press_-_Medium_Grip', 5, '5', 180),
      it('Bent_Over_Barbell_Row', 5, '5', 150)
    ], WU_BAS),
  tpl('f5_b', T('5×5 — Séance B', '5×5 — Workout B'), 'muscu', 'salle', 2, 60,
    T('Squat, développé militaire, soulevé de terre.', 'Squat, overhead press, deadlift.'), [
      it('Barbell_Squat', 5, '5', 180),
      it('Standing_Military_Press', 5, '5', 180),
      it('Barbell_Deadlift', 1, '5', 240),
      it('Chin-Up', 3, '5-8', 120)
    ], WU_BAS),

  /* ---------- Split 5 jours ---------- */
  tpl('sp_pecs', T('Pecs', 'Chest'), 'muscu', 'salle', 2, 55, T('Une séance complète pour les pectoraux.', 'A complete chest workout.'), [
    it('Barbell_Bench_Press_-_Medium_Grip', 4, '6-8', 150),
    it('Incline_Dumbbell_Press', 3, '8-10', 120),
    it('Dips_-_Chest_Version', 3, '8-12', 90),
    it('Cable_Crossover', 3, '12-15', 60),
    it('Butterfly', 2, '15', 60)
  ], WU_HAUT),
  tpl('sp_dos', T('Dos', 'Back'), 'muscu', 'salle', 2, 60, T('Largeur, épaisseur et lombaires.', 'Width, thickness and lower back.'), [
    it('Pullups', 4, '6-10', 150),
    it('Bent_Over_Barbell_Row', 4, '8-10', 120),
    it('V-Bar_Pulldown', 3, '10-12', 90),
    it('One-Arm_Dumbbell_Row', 3, '10-12', 90),
    it('Straight-Arm_Pulldown', 2, '12-15', 60),
    it('Hyperextensions_Back_Extensions', 3, '12-15', 60)
  ], [w('Cat_Stretch', '10'), w('x_dead_hang', '30 s'), w('Band_Pull_Apart', '15')]),
  tpl('sp_epaules', T('Épaules', 'Shoulders'), 'muscu', 'salle', 2, 55, T('Les trois faisceaux + trapèzes.', 'All three heads + traps.'), [
    it('Standing_Military_Press', 4, '6-8', 150),
    it('Arnold_Dumbbell_Press', 3, '8-10', 120),
    it('Side_Lateral_Raise', 4, '12-15', 60),
    it('Reverse_Flyes', 3, '12-15', 60),
    it('Front_Dumbbell_Raise', 2, '12', 60),
    it('Barbell_Shrug', 3, '10-12', 60)
  ], WU_HAUT),
  tpl('sp_jambes', T('Jambes', 'Legs'), 'muscu', 'salle', 2, 65, T('Quadriceps, ischios, mollets.', 'Quads, hamstrings, calves.'), [
    it('Barbell_Squat', 4, '6-8', 180),
    it('Leg_Press', 3, '10-12', 120),
    it('Romanian_Deadlift', 3, '8-10', 150),
    it('Leg_Extensions', 3, '12-15', 60),
    it('Lying_Leg_Curls', 3, '10-12', 60),
    it('Standing_Calf_Raises', 4, '12-15', 60)
  ], WU_BAS),
  tpl('sp_bras', T('Bras', 'Arms'), 'muscu', 'salle', 2, 50, T('Biceps, triceps et avant-bras.', 'Biceps, triceps and forearms.'), [
    it('Close-Grip_Barbell_Bench_Press', 3, '6-8', 120),
    it('Barbell_Curl', 3, '8-10', 90),
    it('EZ-Bar_Skullcrusher', 3, '10-12', 60, { ss: true }),
    it('Incline_Dumbbell_Curl', 3, '10-12', 60),
    it('Triceps_Pushdown_-_Rope_Attachment', 3, '12-15', 60, { ss: true }),
    it('Hammer_Curls', 3, '10-12', 60),
    it('Palms-Up_Barbell_Wrist_Curl_Over_A_Bench', 2, '15', 45)
  ], WU_HAUT),

  /* ---------- Spécial bras ---------- */
  tpl('br_a', T('Bras A — Lourd', 'Arms A — Heavy'), 'muscu', 'salle', 3, 50, T('Charges lourdes et supersets.', 'Heavy loads and supersets.'), [
    it('Barbell_Curl', 4, '8-10', 90),
    it('Close-Grip_Barbell_Bench_Press', 4, '6-8', 120),
    it('Preacher_Curl', 3, '10-12', 60, { ss: true }),
    it('Lying_Triceps_Press', 3, '10-12', 60),
    it('Hammer_Curls', 3, '12', 60, { ss: true }),
    it('Triceps_Pushdown_-_Rope_Attachment', 3, '12-15', 60)
  ], WU_HAUT),
  tpl('br_b', T('Bras B — Congestion', 'Arms B — Pump'), 'muscu', 'salle', 3, 50, T('Volume, poulies et tension continue.', 'Volume, cables and constant tension.'), [
    it('Incline_Dumbbell_Curl', 4, '10-12', 75),
    it('Dips_-_Triceps_Version', 4, '8-12', 90),
    it('Concentration_Curls', 3, '12', 60, { ss: true }),
    it('Tricep_Dumbbell_Kickback', 3, '12-15', 60),
    it('Cable_Hammer_Curls_-_Rope_Attachment', 3, '12-15', 60, { ss: true }),
    it('Cable_Rope_Overhead_Triceps_Extension', 3, '12-15', 60),
    it('Reverse_Barbell_Curl', 2, '12-15', 45)
  ], WU_HAUT),

  /* ---------- Fessiers & jambes ---------- */
  tpl('gl_a', T('Fessiers A — Hip thrust', 'Glutes A — Hip thrust'), 'muscu', 'salle', 2, 55, T('Fessiers en force et en volume.', 'Glute strength and volume.'), [
    it('Barbell_Hip_Thrust', 4, '8-12', 120),
    it('x_squat_bulgare', 3, '10', 90),
    it('Romanian_Deadlift', 3, '10', 120),
    it('One-Legged_Cable_Kickback', 3, '12-15', 60),
    it('Thigh_Abductor', 3, '15-20', 60)
  ], [w('Butt_Lift_Bridge', '15'), w('Monster_Walk', T('10 pas / côté', '10 steps / side')), w('x_hanche_9090', side(5))]),
  tpl('gl_b', T('Fessiers B — Unilatéral', 'Glutes B — Single leg'), 'muscu', 'salle', 2, 50, T('Travail unilatéral et finition.', 'Single-leg work and finishers.'), [
    it('Goblet_Squat', 4, '10-12', 90),
    it('Dumbbell_Step_Ups', 3, '10-12', 75),
    it('Single_Leg_Glute_Bridge', 3, '12-15', 60),
    it('Seated_Leg_Curl', 3, '12', 60),
    it('Glute_Kickback', 3, '15', 45),
    it('Standing_Calf_Raises', 3, '15', 45)
  ], [w('Butt_Lift_Bridge', '15'), w('Monster_Walk', T('10 pas / côté', '10 steps / side')), w('x_genou_mur', side(10))]),

  /* ---------- Maison haltères ---------- */
  tpl('mh_a', T('Maison A — Haltères', 'Home A — Dumbbells'), 'muscu', 'maison', 1, 45, T('Une paire d\'haltères suffit.', 'One pair of dumbbells is enough.'), [
    it('Goblet_Squat', 4, '10-15', 75),
    it('Dumbbell_Floor_Press', 4, '8-12', 90),
    it('One-Arm_Dumbbell_Row', 4, '10-12', 75),
    it('Dumbbell_Shoulder_Press', 3, '10-12', 75),
    it('Dumbbell_Bicep_Curl', 2, '12', 45, { ss: true }),
    it('Standing_Dumbbell_Triceps_Extension', 2, '12', 45)
  ], WU_FULL),
  tpl('mh_b', T('Maison B — Haltères', 'Home B — Dumbbells'), 'muscu', 'maison', 1, 45, T('Chaîne postérieure, pompes et gainage.', 'Posterior chain, push-ups and core.'), [
    it('Stiff-Legged_Dumbbell_Deadlift', 4, '10-12', 90),
    it('Pushups', 4, '8-20', 75),
    it('Bent_Over_Two-Dumbbell_Row', 4, '10-12', 75),
    it('Dumbbell_Lunges', 3, '10-12', 75),
    it('Side_Lateral_Raise', 3, '12-15', 45),
    sec('Plank', 3, '45', 45)
  ], WU_FULL),
  tpl('mh_c', T('Maison C — Haltères', 'Home C — Dumbbells'), 'muscu', 'maison', 2, 45, T('Unilatéral, épaules et abdos.', 'Single-leg, shoulders and abs.'), [
    it('x_squat_bulgare', 3, '10', 75),
    it('Dumbbell_Floor_Press', 3, '10-12', 75),
    it('Alternating_Renegade_Row', 3, '8-10', 75),
    it('Arnold_Dumbbell_Press', 3, '10', 75),
    it('Hammer_Curls', 3, '12', 45),
    it('Russian_Twist', 3, '20', 45)
  ], WU_FULL),

  /* ---------- Calisthénie ---------- */
  tpl('ca_a', T('Calisthénie A — Bases', 'Calisthenics A — Basics'), 'calisthenie', 'maison', 1, 40, T('Pompes, rowing inversé, squats, dips.', 'Push-ups, inverted rows, squats, dips.'), [
    it('Pushups', 4, '5-12', 90),
    it('Inverted_Row', 4, '6-12', 90),
    it('Bodyweight_Squat', 3, '15-20', 60),
    it('Bench_Dips', 3, '8-12', 60),
    sec('x_hollow', 3, '20-30', 45)
  ], WU_FULL),
  tpl('ca_b', T('Calisthénie B — Progression', 'Calisthenics B — Progression'), 'calisthenie', 'maison', 1, 40, T('Vers la première traction et le handstand.', 'Toward your first pull-up and handstand.'), [
    it('x_traction_negative', 4, '3-5', 120),
    it('x_pike_pushup', 3, '6-10', 90),
    it('Bodyweight_Walking_Lunge', 3, '10-12', 60),
    it('Incline_Push-Up', 3, '10-15', 60),
    it('Superman', 3, '12', 45),
    sec('Side_Bridge', 2, '20-30', 30)
  ], WU_FULL),
  tpl('td_a', T('Tractions & dips A', 'Pull-ups & dips A'), 'calisthenie', 'exterieur', 2, 45, T('Force sur barre fixe et barres parallèles.', 'Strength on the bar and parallel bars.'), [
    it('Scapular_Pull-Up', 3, '8-10', 60),
    it('Pullups', 5, '3-8', 150),
    it('Parallel_Bar_Dip', 4, '5-10', 120),
    it('Chin-Up', 3, '4-8', 120),
    sec('x_l_sit', 4, '10-20', 60)
  ], [w('x_dead_hang', '30 s'), w('Arm_Circles', '20'), w('x_pompes_omoplates', '10')]),
  tpl('td_b', T('Tractions & dips B', 'Pull-ups & dips B'), 'calisthenie', 'exterieur', 2, 45, T('Volume et variantes avancées.', 'Volume and advanced variations.'), [
    it('x_traction_negative', 4, '3-5', 120),
    it('Band_Assisted_Pull-Up', 3, '6-10', 90),
    it('Push-Ups_With_Feet_Elevated', 4, '8-15', 90),
    it('x_pompe_archer', 3, '4-6', 90),
    it('Hanging_Leg_Raise', 3, '8-12', 60),
    sec('x_hollow', 3, '30', 45)
  ], [w('x_dead_hang', '30 s'), w('Arm_Circles', '20'), w('x_pompes_omoplates', '10')]),

  /* ---------- Kettlebell ---------- */
  tpl('kb_a', T('Kettlebell A', 'Kettlebell A'), 'muscu', 'maison', 2, 40, T('Swing, goblet squat, développé, get-up.', 'Swing, goblet squat, press, get-up.'), [
    it('x_kb_swing', 5, '15-20', 60),
    it('Goblet_Squat', 4, '10-12', 75),
    it('Alternating_Kettlebell_Press', 3, '8-10', 75),
    it('Alternating_Kettlebell_Row', 3, '10', 60),
    it('Kettlebell_Turkish_Get-Up_Lunge_style', 3, '2-3', 60)
  ], WU_FULL),
  tpl('kb_b', T('Kettlebell B', 'Kettlebell B'), 'muscu', 'maison', 2, 40, T('Thruster, swing unilatéral, windmill.', 'Thruster, one-arm swing, windmill.'), [
    it('Kettlebell_Thruster', 4, '8-12', 75),
    it('One-Arm_Kettlebell_Swings', 3, '10-12', 60),
    it('Kettlebell_One-Legged_Deadlift', 3, '8-10', 60),
    it('Kettlebell_Windmill', 3, '5', 60),
    it('Kettlebell_Sumo_High_Pull', 3, '12', 60),
    it('Kettlebell_Halo', 2, '8', 45)
  ], WU_FULL),

  /* ---------- HIIT ---------- */
  tpl('hi_tabata', T('Tabata brûle-graisse', 'Fat-burn Tabata'), 'hiit', 'maison', 2, 20,
    T('20 s d\'effort, 10 s de repos, 8 tours par exercice. 1 min de pause entre les blocs.', '20 s work, 10 s rest, 8 rounds per exercise. 1 min break between blocks.'), [
      sec('Burpees', 8, '20', 10),
      sec('Mountain_Climbers', 8, '20', 10),
      sec('Freehand_Jump_Squat', 8, '20', 10),
      sec('High_Knees', 8, '20', 10)
    ], WU_CARDIO),
  tpl('hi_emom', T('EMOM 20 minutes', 'EMOM 20 minutes'), 'hiit', 'maison', 2, 20,
    T('Chaque minute pile, fais le nombre de reps puis repose-toi jusqu\'à la minute suivante. 5 tours.', 'At the top of every minute, do the reps then rest until the next minute. 5 rounds.'), [
      it('Pushups', 5, '10-15', 30),
      it('Bodyweight_Squat', 5, '15-20', 30),
      it('x_kb_swing', 5, '15', 30),
      it('Burpees', 5, '8-10', 30)
    ], WU_CARDIO),
  tpl('hi_circuit', T('Circuit 30 minutes', '30-minute circuit'), 'hiit', 'maison', 1, 30,
    T('40 s d\'effort, 20 s de transition, 4 tours.', '40 s work, 20 s transition, 4 rounds.'), [
      sec('Jumping_Jacks', 4, '40', 20),
      sec('Pushups', 4, '40', 20),
      sec('Bodyweight_Walking_Lunge', 4, '40', 20),
      sec('Mountain_Climbers', 4, '40', 20),
      sec('Plank', 4, '40', 20),
      sec('High_Knees', 4, '40', 60)
    ], WU_CARDIO),

  /* ---------- Course ---------- */
  tpl('run_frac', T('Fractionné 6 × 400 m', 'Intervals 6 × 400 m'), 'cardio', 'exterieur', 2, 40,
    T('Développe ta vitesse. Récupère 1 min 30 en trottinant entre chaque 400 m.', 'Build speed. Jog 1:30 between each 400 m.'), [
      it('Running_Outdoor', 1, '10', 0, { label: T('Échauffement footing', 'Warm-up jog') }),
      it('x_course_fractionne', 6, '1-2', 90, { label: T('400 m rapide', 'Fast 400 m'), note: T('Allure 5 km ou un peu plus vite.', '5 km pace or slightly faster.') }),
      it('Running_Outdoor', 1, '5-10', 0, { label: T('Retour au calme', 'Cool-down') })
    ], WU_CARDIO),
  tpl('run_endu', T('Footing endurance', 'Easy run'), 'cardio', 'exterieur', 1, 40,
    T('Allure facile, tu dois pouvoir parler. La base de ta progression.', 'Easy pace, you should be able to talk. The base of your progress.'), [
      it('x_course_endurance', 1, '30-40', 0)
    ], WU_CARDIO),
  tpl('run_long', T('Sortie longue', 'Long run'), 'cardio', 'exterieur', 2, 60,
    T('Plus long, toujours facile. Augmente de 5 min par semaine.', 'Longer, still easy. Add 5 min per week.'), [
      it('x_course_endurance', 1, '45-60', 0, { label: T('Sortie longue', 'Long run') })
    ], WU_CARDIO),
  tpl('cardio_seche', T('Cardio sèche — marche inclinée', 'Cutting cardio — incline walk'), 'cardio', 'salle', 1, 30,
    T('30 min de marche inclinée : brûle des calories sans gêner la récupération.', '30 min incline walk: burns calories without hurting recovery.'), [
      it('x_marche_inclinee', 1, '25-35', 0)
    ]),

  /* ---------- Abdos ---------- */
  tpl('ab_a', T('Abdos & gainage A', 'Abs & core A'), 'muscu', 'maison', 1, 25, T('Gainage, relevés, rotations.', 'Planks, leg raises, rotations.'), [
    sec('Plank', 3, '45-60', 45),
    sec('Side_Bridge', 3, '30-45', 30),
    it('Hanging_Leg_Raise', 3, '10-15', 60),
    it('Cable_Crunch', 3, '12-15', 60),
    it('Russian_Twist', 3, '20', 45),
    it('Dead_Bug', 3, '10', 45)
  ]),
  tpl('ab_b', T('Abdos & gainage B', 'Abs & core B'), 'muscu', 'maison', 2, 25, T('Roue, anti-rotation et coque.', 'Ab wheel, anti-rotation and hollow body.'), [
    sec('x_hollow', 3, '30', 45),
    it('Ab_Roller', 3, '8-12', 60),
    it('Reverse_Crunch', 3, '12-15', 45),
    it('Pallof_Press', 3, '10-12', 45),
    it('Air_Bike', 3, '20', 45),
    it('Superman', 3, '12', 45)
  ]),

  /* ---------- Mobilité ---------- */
  tpl('mo_reveil', T('Réveil musculaire 10 min', '10-min wake-up mobility'), 'mobilite', 'maison', 1, 10,
    T('Tous les matins : colonne, hanches, chevilles.', 'Every morning: spine, hips, ankles.'), [
      it('Cat_Stretch', 1, '10', 0),
      it('Worlds_Greatest_Stretch', 1, '5', 0, { note: T('5 par côté', '5 per side') }),
      it('x_ouverture_thoracique', 1, '8', 0, { note: T('8 par côté', '8 per side') }),
      it('x_hanche_9090', 1, '6', 0),
      it('x_genou_mur', 1, '10', 0, { note: T('10 par côté', '10 per side') }),
      sec('Childs_Pose', 1, '45-60', 0)
    ]),
  tpl('mo_hanches', T('Hanches & bas du dos', 'Hips & lower back'), 'mobilite', 'maison', 1, 20,
    T('Pour les journées assises et les jambes raides.', 'For long sitting days and tight legs.'), [
      sec('x_couch_stretch', 2, '45-60', 15),
      sec('x_pigeon', 2, '45-60', 15),
      sec('Kneeling_Hip_Flexor', 2, '30-45', 15),
      sec('Hamstring_Stretch', 2, '30-45', 15),
      sec('x_cobra', 2, '30', 15),
      sec('Lying_Glute', 2, '30-45', 15)
    ]),
  tpl('mo_epaules', T('Épaules & haut du dos', 'Shoulders & upper back'), 'mobilite', 'maison', 1, 20,
    T('Posture, épaules saines, meilleur développé.', 'Posture, healthy shoulders, better pressing.'), [
      it('x_wall_slides', 2, '10', 30),
      it('Band_Pull_Apart', 2, '15', 30),
      sec('x_dead_hang', 3, '20-30', 30),
      sec('Chest_And_Front_Of_Shoulder_Stretch', 2, '30', 15),
      sec('Upper_Back_Stretch', 2, '30', 15),
      it('External_Rotation_with_Band', 2, '12-15', 30)
    ])
];

const SECHE_CYCLE = [
  { label: T('Mise en route', 'Ramp-up'), kind: 'normal' as const, weeks: 2 },
  { label: 'Phase 1', kind: 'normal' as const, weeks: 4 },
  { label: T('Décharge', 'Deload'), kind: 'decharge' as const, weeks: 1 },
  { label: 'Phase 1', kind: 'normal' as const, weeks: 3 },
  { label: T('Pause régime', 'Diet break'), kind: 'pause' as const, weeks: 1 },
  { label: 'Phase 2', kind: 'normal' as const, weeks: 4 },
  { label: T('Décharge', 'Deload'), kind: 'decharge' as const, weeks: 1 },
  { label: 'Phase 2', kind: 'normal' as const, weeks: 2 }
];
const BLOCS_4 = [
  { label: T('Bloc 1', 'Block 1'), kind: 'normal' as const, weeks: 4 },
  { label: T('Décharge', 'Deload'), kind: 'decharge' as const, weeks: 1 },
  { label: T('Bloc 2', 'Block 2'), kind: 'normal' as const, weeks: 4 },
  { label: T('Décharge', 'Deload'), kind: 'decharge' as const, weeks: 1 }
];

const P = (p: Omit<Program, 'builtin'>): Program => ({ ...p, builtin: true });
const days = (ids: string[], weekdays?: number[]) => ids.map((templateId, i) => ({ templateId, weekday: weekdays?.[i] }));

export const BUILTIN_PROGRAMS: Program[] = [
  P({ id: 'p_seche5', name: T('Sèche 5 jours', '5-day cut'), goal: 'seche', level: 2, place: 'salle', perWeek: 5,
    desc: T('18 semaines pour perdre du gras en gardant la force : 5 séances lourdes, cardio après la séance, décharges et pause régime planifiées.',
      '18 weeks to lose fat while keeping strength: 5 heavy sessions, post-workout cardio, planned deloads and a diet break.'),
    days: days(['s5_j1', 's5_j2', 's5_j3', 's5_j4', 's5_j5'], [1, 2, 3, 4, 5]), cycle: SECHE_CYCLE,
    tips: [
      T('Pèse-toi 3 matins par semaine, à jeun, toujours avec la même balance.', 'Weigh yourself 3 mornings a week, fasted, always on the same scale.'),
      T('Tour de taille au nombril toutes les 2 semaines.', 'Waist at the navel every 2 weeks.'),
      T('Cardio après la séance : 20 à 30 min de marche inclinée.', 'Post-workout cardio: 20 to 30 min incline walk.'),
      T('Saisie rapide : tape « 80 x 6 » pour noter une série.', 'Quick entry: type “80 x 6” to log a set.')
    ] }),
  P({ id: 'p_ppl', name: T('Push Pull Legs — 6 jours', 'Push Pull Legs — 6 days'), goal: 'masse', level: 2, place: 'salle', perWeek: 6,
    desc: T('Le classique de la prise de muscle : chaque muscle deux fois par semaine.', 'The classic for muscle gain: each muscle twice a week.'),
    days: days(['ppl_push_a', 'ppl_pull_a', 'ppl_legs_a', 'ppl_push_b', 'ppl_pull_b', 'ppl_legs_b'], [1, 2, 3, 4, 5, 6]), cycle: BLOCS_4,
    tips: [T('Si 6 jours c\'est trop, fais-le en rotation sur 3 ou 4 jours.', 'If 6 days is too much, rotate it over 3 or 4 days.')] }),
  P({ id: 'p_hautbas', name: T('Haut / Bas — 4 jours', 'Upper / Lower — 4 days'), goal: 'masse', level: 2, place: 'salle', perWeek: 4,
    desc: T('Force et volume, idéal avec un emploi du temps chargé.', 'Strength and volume, ideal with a busy schedule.'),
    days: days(['hb_haut_a', 'hb_bas_a', 'hb_haut_b', 'hb_bas_b'], [1, 2, 4, 5]), cycle: BLOCS_4 }),
  P({ id: 'p_fullbody', name: T('Full body débutant — 3 jours', 'Beginner full body — 3 days'), goal: 'forme', level: 1, place: 'salle', perWeek: 3,
    desc: T('Pour démarrer la muscu : tout le corps, 3 fois par semaine, en alternant A et B.', 'To start lifting: whole body, 3 times a week, alternating A and B.'),
    days: days(['fb_a', 'fb_b']) }),
  P({ id: 'p_5x5', name: T('Force 5×5', 'Strength 5×5'), goal: 'force', level: 2, place: 'salle', perWeek: 3,
    desc: T('Trois gros mouvements par séance, 5 séries de 5. Simple et redoutable.', 'Three big lifts per session, 5 sets of 5. Simple and brutal.'),
    days: days(['f5_a', 'f5_b']) }),
  P({ id: 'p_split', name: T('Split 5 jours — Hypertrophie', '5-day split — Hypertrophy'), goal: 'masse', level: 2, place: 'salle', perWeek: 5,
    desc: T('Un groupe musculaire par jour, beaucoup de volume.', 'One muscle group per day, lots of volume.'),
    days: days(['sp_pecs', 'sp_dos', 'sp_epaules', 'sp_jambes', 'sp_bras'], [1, 2, 3, 4, 5]), cycle: BLOCS_4 }),
  P({ id: 'p_bras', name: T('Spécial bras', 'Arm specialisation'), goal: 'masse', level: 3, place: 'salle', perWeek: 2,
    desc: T('Deux séances pour faire grossir biceps et triceps, à ajouter à ton programme.', 'Two sessions to grow biceps and triceps, to add to your program.'),
    days: days(['br_a', 'br_b']) }),
  P({ id: 'p_fessiers', name: T('Fessiers & jambes', 'Glutes & legs'), goal: 'forme', level: 2, place: 'salle', perWeek: 2,
    desc: T('Hip thrust, bulgares et isolation pour des fessiers forts.', 'Hip thrusts, split squats and isolation for strong glutes.'),
    days: days(['gl_a', 'gl_b']) }),
  P({ id: 'p_maison', name: T('Maison avec haltères — 3 jours', 'Home dumbbells — 3 days'), goal: 'forme', level: 1, place: 'maison', perWeek: 3,
    desc: T('Une paire d\'haltères, 45 minutes, tout le corps.', 'One pair of dumbbells, 45 minutes, whole body.'),
    days: days(['mh_a', 'mh_b', 'mh_c'], [1, 3, 5]) }),
  P({ id: 'p_cali', name: T('Calisthénie débutant', 'Beginner calisthenics'), goal: 'forme', level: 1, place: 'maison', perWeek: 3,
    desc: T('Sans matériel ou presque : les bases du poids du corps.', 'Little to no equipment: bodyweight fundamentals.'),
    days: days(['ca_a', 'ca_b']) }),
  P({ id: 'p_tractions', name: T('Objectif tractions & dips', 'Pull-up & dip goal'), goal: 'force', level: 2, place: 'exterieur', perWeek: 3,
    desc: T('Pour enchaîner les tractions et les dips au street workout.', 'To string together pull-ups and dips at the street workout park.'),
    days: days(['td_a', 'td_b']) }),
  P({ id: 'p_kb', name: T('Kettlebell express', 'Kettlebell express'), goal: 'forme', level: 2, place: 'maison', perWeek: 2,
    desc: T('Force et cardio avec une seule kettlebell.', 'Strength and conditioning with a single kettlebell.'),
    days: days(['kb_a', 'kb_b']) }),
  P({ id: 'p_hiit', name: T('HIIT & conditionnement', 'HIIT & conditioning'), goal: 'seche', level: 2, place: 'maison', perWeek: 3,
    desc: T('Séances courtes et intenses pour brûler des calories.', 'Short, intense sessions to burn calories.'),
    days: days(['hi_tabata', 'hi_emom', 'hi_circuit'], [2, 4, 6]) }),
  P({ id: 'p_5km', name: T('Course : objectif 5 km', 'Running: 5 km goal'), goal: 'endurance', level: 1, place: 'exterieur', perWeek: 3,
    desc: T('Fractionné, endurance et sortie longue pour progresser sur 5 km.', 'Intervals, easy runs and a long run to improve your 5 km.'),
    days: days(['run_frac', 'run_endu', 'run_long'], [2, 4, 7]) }),
  P({ id: 'p_abdos', name: T('Abdos & gainage', 'Abs & core'), goal: 'forme', level: 1, place: 'maison', perWeek: 2,
    desc: T('Une sangle abdominale solide en 25 minutes.', 'A strong core in 25 minutes.'),
    days: days(['ab_a', 'ab_b']) }),
  P({ id: 'p_mobilite', name: T('Mobilité & souplesse', 'Mobility & flexibility'), goal: 'mobilite', level: 1, place: 'maison', perWeek: 3,
    desc: T('Moins de raideurs, de meilleures positions, moins de douleurs.', 'Less stiffness, better positions, fewer aches.'),
    days: days(['mo_reveil', 'mo_hanches', 'mo_epaules']) })
];
