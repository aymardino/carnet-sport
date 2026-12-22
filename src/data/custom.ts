import type { Exercise } from '../types';

const EN: Record<string, string[]> = {
 "x_rotation_thoracique": [
  "On all fours, one hand behind your head.",
  "Rotate the elbow toward the floor, then up toward the ceiling, following it with your eyes.",
  "Keep the hips still: only the upper back rotates."
 ],
 "x_wall_slides": [
  "Back, head and forearms against the wall, arms in a W.",
  "Slide the arms up without lifting the elbows or arching your back.",
  "Come back down squeezing the shoulder blades."
 ],
 "x_pompes_omoplates": [
  "Push-up position, arms straight.",
  "Let the chest sink by pinching the shoulder blades, elbows stay locked.",
  "Push the floor away to spread the shoulder blades."
 ],
 "x_dead_hang": [
  "Hang from the bar, hands slightly wider than shoulders.",
  "Let the shoulders relax toward the ears and breathe calmly.",
  "Hold for the given time."
 ],
 "x_genou_mur": [
  "Foot a few centimetres from the wall, in a split stance.",
  "Drive the knee forward to touch the wall without lifting the heel.",
  "Move the foot back little by little to gain range."
 ],
 "x_hanche_9090": [
  "Sit with both legs bent at 90°, one in front, one to the side.",
  "Switch the knees to the other side, without using your hands if possible.",
  "Keep your chest tall."
 ],
 "x_bird_dog": [
  "On all fours, neutral spine.",
  "Extend the opposite arm and leg without moving the hips.",
  "Hold 2 s, then switch sides."
 ],
 "x_charniere_baton": [
  "Dowel along your back: touching head, upper back and pelvis.",
  "Hinge by pushing the hips back, knees slightly bent.",
  "The dowel must stay in contact: this is the deadlift pattern."
 ],
 "x_pigeon": [
  "Front leg bent in front of you, back leg straight.",
  "Keep the hips square and lower the chest slowly.",
  "Breathe and relax a little more on each exhale."
 ],
 "x_couch_stretch": [
  "Back knee against the wall or couch, foot up.",
  "Bring your chest upright and squeeze the glute.",
  "Hold without arching your lower back."
 ],
 "x_hollow": [
  "Lie on your back, lower back pressed into the floor.",
  "Lift shoulders and straight legs, arms overhead.",
  "The lower the legs, the harder it gets."
 ],
 "x_l_sit": [
  "Hands on the floor or parallettes, arms locked.",
  "Push hard and lift your hips, legs straight in front.",
  "Start with bent knees if needed."
 ],
 "x_pike_pushup": [
  "Hips high, body in an inverted V.",
  "Lower your head between your hands by bending the elbows.",
  "Push back up. Feet elevated = harder."
 ],
 "x_traction_negative": [
  "Jump up so your chin is over the bar.",
  "Lower yourself as slowly as possible (3 to 5 s).",
  "The best drill to get your first pull-up."
 ],
 "x_pompe_archer": [
  "Hands very wide.",
  "Lower toward one hand while keeping the other arm straight.",
  "Alternate sides."
 ],
 "x_pompe_genoux": [
  "Knees on the floor, body straight from knees to head.",
  "Lower your chest between your hands.",
  "Push the floor away to come back up."
 ],
 "x_squat_bulgare": [
  "Rear foot resting on a bench.",
  "Lower the back knee toward the floor, torso slightly forward.",
  "Drive through the front heel to stand up."
 ],
 "x_kb_swing": [
  "Feet shoulder-width apart, kettlebell in front of you.",
  "Hike it between your legs, then snap the hips forward hard.",
  "The arms don't lift: the hips do."
 ],
 "x_wall_sit": [
  "Back against the wall, thighs parallel to the floor.",
  "Knees stacked over the ankles.",
  "Hold for the given time."
 ],
 "x_fentes_sautees": [
  "Jump feet apart while dropping into a squat.",
  "Jump feet together as you come up.",
  "Keep a steady rhythm."
 ],
 "x_cobra": [
  "Lie face down, hands under the shoulders.",
  "Gently press up to lift the chest, hips stay down.",
  "Relax the glutes and breathe."
 ],
 "x_ouverture_thoracique": [
  "Lie on your side, knees bent, arms straight in front.",
  "Open the top arm backward like a book.",
  "Follow the hand with your eyes, knees together."
 ],
 "x_course_fractionne": [
  "Warm up with 10 min of easy jogging.",
  "Alternate fast efforts with jogging recoveries.",
  "Finish with 5 to 10 min of cool-down."
 ],
 "x_course_endurance": [
  "Easy pace: you should be able to talk.",
  "Steady breathing, short stride.",
  "The foundation of any running progress."
 ],
 "x_marche_inclinee": [
  "Incline 8 to 12 %, speed 4.5 to 6 km/h.",
  "Don't hold the handrails.",
  "Great when cutting: low fatigue, lots of calories."
 ]
};

/** Exercices absents de la base libre (échauffement, mobilité, calisthénie, conditionnement). */
const x = (
  id: string, fr: string, en: string, cat: string, eq: string, mode: Exercise['mode'],
  p: Exercise['p'], s: Exercise['s'], yt: string, insFr: string[], lvl = 1
): Exercise => ({ id, fr, en, cat, eq, lvl, mode, p, s, img: 0, ins: EN[id] ?? [], insFr, yt, custom: false });

export const CUSTOM_EXERCISES: Exercise[] = [
  x('x_rotation_thoracique', 'Rotations du haut du dos à 4 pattes', 'Quadruped thoracic rotation', 'etirement', 'pdc', 'pdc',
    ['milieu_dos'], ['epaules'], 'quadruped thoracic rotation',
    ['À quatre pattes, une main derrière la tête.', 'Tourne le coude vers le sol puis vers le plafond en suivant du regard.', 'Le bassin reste fixe : seul le haut du dos tourne.']),
  x('x_wall_slides', 'Ouvertures en W contre le mur', 'Wall slides', 'etirement', 'pdc', 'pdc',
    ['epaules'], ['trapezes', 'milieu_dos'], 'wall slides shoulder',
    ['Dos, tête et avant-bras contre le mur, bras en W.', 'Glisse les bras vers le haut sans décoller les coudes ni cambrer.', 'Redescends en serrant les omoplates.']),
  x('x_pompes_omoplates', 'Pompes omoplates', 'Scapular push-ups', 'muscu', 'pdc', 'pdc',
    ['epaules'], ['pecs', 'milieu_dos'], 'scapular push ups',
    ['En position de pompe, bras tendus.', 'Laisse la poitrine descendre en rapprochant les omoplates, sans plier les coudes.', 'Pousse le sol pour écarter les omoplates.']),
  x('x_dead_hang', 'Suspension à la barre', 'Dead hang', 'etirement', 'pdc', 'duree',
    ['avantbras'], ['dorsaux', 'epaules'], 'dead hang',
    ['Suspends-toi à la barre, prise un peu plus large que les épaules.', 'Relâche les épaules vers les oreilles, respire calmement.', 'Tiens le temps indiqué.']),
  x('x_genou_mur', 'Genou vers le mur', 'Knee to wall ankle mobility', 'etirement', 'pdc', 'pdc',
    ['mollets'], [], 'knee to wall ankle mobility',
    ['Pied à quelques centimètres du mur, en fente.', 'Avance le genou pour toucher le mur sans décoller le talon.', 'Recule le pied petit à petit pour gagner en amplitude.']),
  x('x_hanche_9090', 'Hanche 90/90', '90/90 hip switch', 'etirement', 'pdc', 'pdc',
    ['fessiers'], ['adducteurs'], '90 90 hip switch',
    ['Assis, les deux jambes pliées à 90°, l\'une devant, l\'autre sur le côté.', 'Bascule les genoux de l\'autre côté sans t\'aider des mains si possible.', 'Garde le buste droit.']),
  x('x_bird_dog', 'Bird dog', 'Bird dog', 'muscu', 'pdc', 'pdc',
    ['lombaires'], ['abdos', 'fessiers'], 'bird dog exercise',
    ['À quatre pattes, dos neutre.', 'Tends le bras et la jambe opposés sans bouger le bassin.', 'Tiens 2 s puis change de côté.']),
  x('x_charniere_baton', 'Charnière de hanche au bâton', 'Hip hinge with dowel', 'etirement', 'autre', 'pdc',
    ['ischios'], ['fessiers', 'lombaires'], 'hip hinge dowel',
    ['Bâton dans le dos : contact tête, haut du dos et bassin.', 'Penche-toi en poussant les fesses vers l\'arrière, genoux légèrement fléchis.', 'Le bâton ne doit pas décoller : c\'est le mouvement du soulevé de terre.']),
  x('x_pigeon', 'Posture du pigeon', 'Pigeon pose', 'etirement', 'pdc', 'duree',
    ['fessiers'], ['lombaires'], 'pigeon stretch',
    ['Jambe avant pliée devant toi, jambe arrière tendue.', 'Garde le bassin de face et descends le buste doucement.', 'Respire et relâche à chaque expiration.']),
  x('x_couch_stretch', 'Étirement du canapé', 'Couch stretch', 'etirement', 'pdc', 'duree',
    ['quadriceps'], ['abdos'], 'couch stretch',
    ['Genou arrière contre le mur ou le canapé, pied vers le haut.', 'Redresse le buste et serre le fessier.', 'Tiens sans cambrer.']),
  x('x_hollow', 'Hollow hold (coque)', 'Hollow body hold', 'muscu', 'pdc', 'duree',
    ['abdos'], [], 'hollow body hold',
    ['Allongé, bas du dos plaqué au sol.', 'Décolle épaules et jambes tendues, bras au-dessus de la tête.', 'Plus les jambes sont basses, plus c\'est dur.'], 2),
  x('x_l_sit', 'L-sit', 'L-sit', 'muscu', 'pdc', 'duree',
    ['abdos'], ['triceps', 'quadriceps'], 'l sit tutorial',
    ['Mains au sol ou sur des parallettes, bras tendus.', 'Pousse fort et décolle les fesses, jambes tendues devant.', 'Commence genoux pliés si besoin.'], 2),
  x('x_pike_pushup', 'Pompes piquées (pike push-up)', 'Pike push-up', 'muscu', 'pdc', 'pdc',
    ['epaules'], ['triceps'], 'pike push up',
    ['Fesses en l\'air, corps en V inversé.', 'Descends la tête entre les mains en pliant les coudes.', 'Pousse pour remonter. Pieds surélevés = plus dur.'], 2),
  x('x_traction_negative', 'Tractions négatives', 'Negative pull-ups', 'muscu', 'pdc', 'pdc',
    ['dorsaux'], ['biceps'], 'negative pull ups',
    ['Monte menton au-dessus de la barre en sautant.', 'Redescends le plus lentement possible (3 à 5 s).', 'Le meilleur exercice pour réussir ta première traction.']),
  x('x_pompe_archer', 'Pompes archer', 'Archer push-up', 'muscu', 'pdc', 'pdc',
    ['pecs'], ['triceps', 'epaules'], 'archer push up',
    ['Mains très écartées.', 'Descends vers une main en gardant l\'autre bras tendu.', 'Alterne les côtés.'], 3),
  x('x_pompe_genoux', 'Pompes sur les genoux', 'Knee push-up', 'muscu', 'pdc', 'pdc',
    ['pecs'], ['triceps', 'epaules'], 'knee push ups',
    ['Genoux au sol, corps aligné des genoux à la tête.', 'Descends la poitrine entre les mains.', 'Remonte en poussant le sol.']),
  x('x_squat_bulgare', 'Squat bulgare', 'Bulgarian split squat', 'muscu', 'halteres', 'charge',
    ['quadriceps'], ['fessiers', 'ischios'], 'bulgarian split squat',
    ['Pied arrière posé sur un banc.', 'Descends le genou arrière vers le sol, buste légèrement penché.', 'Pousse dans le talon avant pour remonter.'], 2),
  x('x_kb_swing', 'Swing kettlebell deux mains', 'Kettlebell swing', 'muscu', 'kettlebell', 'charge',
    ['fessiers'], ['ischios', 'lombaires'], 'kettlebell swing',
    ['Pieds largeur d\'épaules, kettlebell devant toi.', 'Lance-la entre les jambes puis pousse fort des hanches.', 'Les bras ne soulèvent pas : ce sont les hanches.']),
  x('x_wall_sit', 'Chaise contre le mur', 'Wall sit', 'muscu', 'pdc', 'duree',
    ['quadriceps'], ['fessiers'], 'wall sit',
    ['Dos au mur, cuisses parallèles au sol.', 'Genoux au-dessus des chevilles.', 'Tiens le temps indiqué.']),
  x('x_fentes_sautees', 'Squat jacks', 'Squat jacks', 'plyo', 'pdc', 'pdc',
    ['quadriceps'], ['mollets', 'fessiers'], 'squat jacks',
    ['Saute pieds écartés en descendant en squat.', 'Saute pieds joints en remontant.', 'Garde un rythme régulier.']),
  x('x_cobra', 'Cobra (extension du dos)', 'Cobra stretch', 'etirement', 'pdc', 'duree',
    ['abdos'], ['lombaires'], 'cobra stretch',
    ['À plat ventre, mains sous les épaules.', 'Pousse doucement pour redresser le buste, bassin au sol.', 'Relâche les fesses et respire.']),
  x('x_ouverture_thoracique', 'Ouverture thoracique allongé (livre)', 'Open book stretch', 'etirement', 'pdc', 'pdc',
    ['milieu_dos'], ['pecs'], 'open book stretch',
    ['Allongé sur le côté, genoux pliés, bras tendus devant.', 'Ouvre le bras du dessus vers l\'arrière comme un livre.', 'Suis la main du regard, genoux collés.']),
  x('x_course_fractionne', 'Fractionné course', 'Interval running', 'cardio', 'pdc', 'cardio',
    ['quadriceps'], ['mollets', 'ischios'], 'fractionné course à pied',
    ['Échauffe-toi 10 min en footing lent.', 'Alterne efforts rapides et récupérations trottinées.', 'Finis par 5 à 10 min de retour au calme.']),
  x('x_course_endurance', 'Footing en endurance', 'Easy run', 'cardio', 'pdc', 'cardio',
    ['quadriceps'], ['mollets', 'ischios'], 'footing endurance fondamentale',
    ['Allure facile : tu dois pouvoir parler.', 'Respiration régulière, foulée courte.', 'La base de toute progression en course.']),
  x('x_marche_inclinee', 'Marche inclinée sur tapis', 'Incline treadmill walk', 'cardio', 'machine', 'cardio',
    ['mollets'], ['fessiers', 'ischios'], 'incline treadmill walk',
    ['Inclinaison 8 à 12 %, vitesse 4,5 à 6 km/h.', 'Ne te tiens pas aux poignées.', 'Idéal en sèche : peu de fatigue, beaucoup de calories.'])
];
