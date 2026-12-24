/* Consignes d'exécution en français, trois ou quatre gestes par exercice.
   Rédigées pour Forge : tous les exercices des séances prédéfinies, plus les remplaçants courants.
   Les autres exercices gardent les consignes en anglais de la base libre. */
export const INSTRUCTIONS_FR: Record<string, string[]> = {
  /* ---------- Pectoraux ---------- */
  'Barbell_Bench_Press_-_Medium_Grip': [
    'Allonge-toi, yeux sous la barre, pieds à plat au sol. Serre les omoplates et garde-les serrées.',
    'Prends la barre un peu plus large que les épaules et sors-la au-dessus de la poitrine.',
    'Descends-la au milieu des pecs, coudes à environ 45° du corps, sans rebondir.',
    'Pousse en gardant les fesses sur le banc et les poignets droits.'],
  'Close-Grip_Barbell_Bench_Press': [
    'Prends la barre à largeur d\'épaules, pas plus serré : les poignets restent droits.',
    'Descends-la vers le bas des pecs, coudes près du corps.',
    'Pousse jusqu\'à tendre les bras : ce sont les triceps qui finissent le mouvement.'],
  'Barbell_Incline_Bench_Press_-_Medium_Grip': [
    'Règle le banc à 30°, omoplates serrées, pieds au sol.',
    'Descends la barre vers le haut des pecs, juste sous les clavicules.',
    'Pousse à la verticale, sans décoller les omoplates du banc.'],
  Incline_Dumbbell_Press: [
    'Règle le banc entre 30 et 45°. Monte les haltères en t\'aidant des genoux.',
    'Descends-les de chaque côté du haut des pecs, coudes légèrement rentrés.',
    'Pousse en rapprochant les haltères, sans les cogner.',
    'Garde les omoplates serrées pendant toute la série.'],
  Hammer_Grip_Incline_DB_Bench_Press: [
    'Banc à 30°, paumes face à face.',
    'Descends les haltères le long du corps, coudes proches des côtes.',
    'Pousse sans tourner les poignets. La prise neutre ménage les épaules.'],
  Dumbbell_Bench_Press: [
    'Allonge-toi avec les haltères sur les cuisses, puis bascule en les amenant au-dessus des épaules.',
    'Descends-les de chaque côté de la poitrine, coudes à environ 45° du corps.',
    'Pousse en les rapprochant en haut, omoplates serrées.'],
  Dumbbell_Floor_Press: [
    'Allonge-toi au sol, genoux pliés, un haltère dans chaque main.',
    'Descends jusqu\'à ce que l\'arrière des bras touche le sol. Marque un court arrêt.',
    'Pousse jusqu\'à tendre les bras.'],
  Machine_Bench_Press: [
    'Règle le siège pour que les poignées arrivent au milieu de la poitrine.',
    'Colle le dos au dossier et serre les omoplates.',
    'Pousse sans verrouiller brutalement les coudes.',
    'Reviens lentement, sans laisser les poids se poser.'],
  Butterfly: [
    'Règle le siège pour avoir les bras à hauteur de poitrine, dos collé au dossier.',
    'Rapproche les bras devant toi en serrant les pecs, coudes légèrement pliés.',
    'Tiens une seconde, puis ouvre lentement jusqu\'à sentir l\'étirement.'],
  Cable_Crossover: [
    'Poulies en haut, un pied devant l\'autre, buste un peu penché.',
    'Garde les coudes légèrement pliés et ramène les mains devant toi, comme pour entourer un arbre.',
    'Serre les pecs une seconde, puis reviens lentement.'],
  Dumbbell_Flyes: [
    'Allongé sur un banc plat, haltères au-dessus de la poitrine, paumes face à face.',
    'Ouvre les bras en arc de cercle, coudes un peu pliés, jusqu\'à sentir l\'étirement.',
    'Referme sur le même arc en serrant les pecs. Reste léger.'],
  Incline_Dumbbell_Flyes: [
    'Banc à 30°, haltères au-dessus du haut des pecs, paumes face à face.',
    'Ouvre les bras en arc de cercle, coudes un peu pliés.',
    'Referme en serrant les pecs, sans cogner les haltères.'],
  'Dips_-_Chest_Version': [
    'En appui bras tendus, penche le buste vers l\'avant, jambes derrière toi.',
    'Descends jusqu\'à ce que les bras soient à peu près parallèles au sol, coudes un peu ouverts.',
    'Pousse en restant penché. Arrête si l\'avant de l\'épaule fait mal.'],
  Pushups: [
    'Mains un peu plus larges que les épaules, corps droit de la tête aux talons.',
    'Serre les abdos et les fessiers : le bassin ne tombe pas.',
    'Descends la poitrine près du sol, coudes à environ 45° du corps.',
    'Pousse jusqu\'à tendre les bras.'],
  'Incline_Push-Up': [
    'Mains sur un banc ou une table solide, corps bien droit.',
    'Descends la poitrine jusqu\'au bord, coudes à environ 45°.',
    'Pousse. Plus l\'appui est haut, plus c\'est facile.'],
  'Push-Ups_With_Feet_Elevated': [
    'Pieds sur un banc, mains au sol un peu plus larges que les épaules.',
    'Serre les abdos pour que le bas du dos ne creuse pas.',
    'Descends la poitrine près du sol, puis pousse.'],
  Decline_Barbell_Bench_Press: [
    'Cale bien les jambes, puis allonge-toi, omoplates serrées.',
    'Descends la barre vers le bas des pecs.',
    'Pousse à la verticale. Demande une parade si c\'est lourd.'],

  /* ---------- Épaules ---------- */
  Standing_Military_Press: [
    'Barre posée en haut des pecs, mains juste plus larges que les épaules.',
    'Serre les fessiers et les abdos pour ne pas cambrer.',
    'Pousse droit au-dessus de la tête en reculant un peu le menton au passage.',
    'Redescends la barre en contrôlant.'],
  Seated_Barbell_Military_Press: [
    'Assis, dos calé contre le dossier, pieds au sol.',
    'Descends la barre au niveau du menton ou des clavicules.',
    'Pousse au-dessus de la tête sans décoller le bas du dos.'],
  Dumbbell_Shoulder_Press: [
    'Haltères à hauteur d\'oreilles, avant-bras à la verticale.',
    'Serre les abdos et garde les côtes basses.',
    'Pousse au-dessus de la tête, puis redescends lentement jusqu\'aux oreilles.'],
  Seated_Dumbbell_Press: [
    'Assis, dossier presque droit, haltères à hauteur d\'oreilles.',
    'Pousse au-dessus de la tête sans cambrer.',
    'Redescends lentement, avant-bras toujours à la verticale.'],
  Arnold_Dumbbell_Press: [
    'Assis, haltères devant les épaules, paumes vers toi.',
    'Pousse en tournant les paumes vers l\'avant.',
    'Redescends en faisant la rotation inverse, sans te presser.'],
  Alternating_Kettlebell_Press: [
    'Amène les deux kettlebells aux épaules, poignets droits.',
    'Pousse un bras au-dessus de la tête, l\'autre reste à l\'épaule.',
    'Redescends, puis change de bras. Le buste ne penche pas.'],
  Side_Lateral_Raise: [
    'Debout, haltères le long du corps, coudes légèrement pliés.',
    'Monte les bras sur les côtés jusqu\'à hauteur d\'épaules, en menant avec les coudes.',
    'Redescends lentement. Si tu dois balancer le buste, prends plus léger.'],
  Cable_Seated_Lateral_Raise: [
    'Assis entre deux poulies basses, buste penché sur les cuisses, dos plat.',
    'Prends la poignée opposée dans chaque main, bras croisés devant toi.',
    'Ouvre les bras sur les côtés jusqu\'à hauteur d\'épaules, puis reviens lentement.'],
  'Standing_Low-Pulley_Deltoid_Raise': [
    'De profil à la poulie basse, prends la poignée avec la main la plus éloignée.',
    'Monte le bras sur le côté jusqu\'à hauteur d\'épaule, coude légèrement plié.',
    'Redescends en résistant au câble. Fais les deux côtés.'],
  Front_Dumbbell_Raise: [
    'Debout, haltères devant les cuisses.',
    'Monte un bras devant toi jusqu\'à hauteur d\'épaule, coude presque tendu.',
    'Redescends lentement, sans élan du buste.'],
  Reverse_Flyes: [
    'Allonge-toi à plat ventre sur un banc incliné, haltères sous les épaules.',
    'Ouvre les bras sur les côtés, coudes légèrement pliés.',
    'Serre l\'arrière des épaules une seconde, puis redescends lentement. Reste léger.'],
  'Seated_Bent-Over_Rear_Delt_Raise': [
    'Assis au bord du banc, buste penché sur les cuisses, dos plat.',
    'Ouvre les bras sur les côtés, coudes un peu pliés.',
    'Redescends lentement, sans relever le buste.'],
  Face_Pull: [
    'Corde à hauteur du visage, bras tendus, un pas en arrière.',
    'Tire vers ton front en écartant les mains, coudes hauts.',
    'Serre l\'arrière des épaules une seconde, puis reviens lentement.'],
  Band_Pull_Apart: [
    'Bras tendus devant toi à hauteur d\'épaules, élastique un peu tendu.',
    'Écarte les mains jusqu\'à ce que l\'élastique touche la poitrine.',
    'Serre les omoplates, puis reviens en résistant.'],
  External_Rotation_with_Band: [
    'Élastique fixé à hauteur du coude, coude plié à 90° et collé aux côtes.',
    'Tourne l\'avant-bras vers l\'extérieur sans décoller le coude.',
    'Reviens lentement devant toi. Léger et sans douleur.'],
  External_Rotation_with_Cable: [
    'Poulie à hauteur du coude, coude plié à 90° et collé aux côtes.',
    'Tourne l\'avant-bras vers l\'extérieur sans décoller le coude.',
    'Reviens lentement. Prends très léger.'],
  Kettlebell_Halo: [
    'Tiens la kettlebell à l\'envers par les côtés de l\'anse, devant la poitrine.',
    'Fais-la tourner autour de la tête, coudes près du visage.',
    'Garde les abdos serrés et les côtes basses. Change de sens à chaque tour.'],
  Arm_Circles: [
    'Bras tendus sur les côtés, à hauteur d\'épaules.',
    'Fais de petits cercles, puis agrandis-les peu à peu.',
    'Change de sens à la moitié.'],
  Upright_Barbell_Row: [
    'Barre devant les cuisses, mains à largeur d\'épaules.',
    'Tire-la le long du corps, coudes plus hauts que les mains, jusqu\'au bas des pecs.',
    'Redescends lentement. Monte moins haut si l\'épaule pince.'],
  Barbell_Shrug: [
    'Debout, barre à bout de bras devant les cuisses.',
    'Monte les épaules vers les oreilles, bras tendus.',
    'Tiens une seconde, puis redescends sans rouler les épaules.'],
  Dumbbell_Shrug: [
    'Debout, un haltère dans chaque main le long du corps.',
    'Monte les épaules vers les oreilles, bras tendus.',
    'Tiens une seconde, puis redescends lentement.'],

  /* ---------- Dos ---------- */
  'Wide-Grip_Lat_Pulldown': [
    'Cale les cuisses sous le boudin, prends la barre plus large que les épaules.',
    'Penche à peine le buste et sors la poitrine.',
    'Tire la barre vers le haut des pecs en amenant les coudes vers les côtes.',
    'Remonte lentement jusqu\'à avoir les bras tendus.'],
  'V-Bar_Pulldown': [
    'Cale les cuisses, prends la poignée en V, bras tendus.',
    'Tire vers le haut des pecs, coudes le long du corps.',
    'Serre les omoplates, puis remonte lentement.'],
  'Close-Grip_Front_Lat_Pulldown': [
    'Cale les cuisses, mains à largeur d\'épaules ou un peu moins.',
    'Tire la barre vers le haut des pecs, poitrine sortie.',
    'Remonte lentement, bras tendus en haut.'],
  'Straight-Arm_Pulldown': [
    'Face à la poulie haute, bras presque tendus, buste un peu penché.',
    'Amène la barre jusqu\'aux cuisses en gardant les bras tendus.',
    'Remonte lentement jusqu\'à hauteur d\'épaules.'],
  Pullups: [
    'Suspends-toi, mains un peu plus larges que les épaules, paumes vers l\'avant.',
    'Baisse d\'abord les épaules, puis tire les coudes vers les côtes.',
    'Passe le menton au-dessus de la barre, sans élan.',
    'Redescends lentement jusqu\'à tendre les bras.'],
  'Chin-Up': [
    'Suspends-toi, mains à largeur d\'épaules, paumes vers toi.',
    'Baisse les épaules, puis tire jusqu\'à passer le menton au-dessus de la barre.',
    'Redescends lentement, bras tendus en bas.'],
  'V-Bar_Pullup': [
    'Passe la poignée en V sur la barre et suspends-toi, paumes face à face.',
    'Tire la poitrine vers les mains, la tête passe sur le côté de la barre.',
    'Redescends lentement. Change de côté à chaque répétition.'],
  'Band_Assisted_Pull-Up': [
    'Fais une boucle avec l\'élastique autour de la barre et cale un genou ou un pied dedans.',
    'Tire les coudes vers les côtes jusqu\'à passer le menton.',
    'Redescends lentement. Passe à un élastique plus fin quand tu tiens le haut de la fourchette.'],
  'Scapular_Pull-Up': [
    'Suspends-toi à la barre, bras tendus.',
    'Baisse les épaules loin des oreilles : le corps monte de quelques centimètres.',
    'Tiens une seconde, puis relâche. Les coudes ne plient pas.'],
  Inverted_Row: [
    'Barre à hauteur de taille, corps droit dessous, talons au sol.',
    'Tire la poitrine vers la barre en serrant les omoplates.',
    'Redescends lentement. Plus le corps est couché, plus c\'est dur.'],
  Bent_Over_Barbell_Row: [
    'Penche le buste à environ 45°, dos plat, genoux un peu pliés.',
    'Tire la barre vers le nombril, coudes près du corps.',
    'Serre les omoplates, puis redescends lentement.',
    'Le buste ne remonte pas pour aider : si c\'est le cas, allège.'],
  'Reverse_Grip_Bent-Over_Rows': [
    'Paumes vers l\'avant, buste penché, dos plat.',
    'Tire la barre vers le nombril, coudes collés au corps.',
    'Redescends lentement, bras tendus.'],
  'Bent_Over_Two-Dumbbell_Row': [
    'Buste penché, dos plat, un haltère dans chaque main.',
    'Tire les coudes vers les hanches.',
    'Serre les omoplates une seconde, puis redescends lentement.'],
  Dumbbell_Incline_Row: [
    'Allonge-toi à plat ventre sur un banc incliné à 30 ou 45°, haltères à bout de bras.',
    'Tire les coudes vers les hanches, poitrine collée au banc.',
    'Serre les omoplates une seconde, puis redescends lentement.'],
  'One-Arm_Dumbbell_Row': [
    'Un genou et une main sur le banc, dos plat, haltère à bout de bras.',
    'Tire le coude vers la hanche, sans tourner le buste.',
    'Descends lentement jusqu\'à sentir le dos s\'étirer.'],
  Seated_Cable_Rows: [
    'Assis, genoux un peu pliés, dos droit, bras tendus.',
    'Tire la poignée vers le nombril en sortant la poitrine.',
    'Reviens lentement : les épaules avancent, mais le bas du dos ne bouge pas.'],
  Alternating_Kettlebell_Row: [
    'Penche le buste, dos plat, une kettlebell dans chaque main.',
    'Tire un coude vers la hanche, l\'autre bras reste tendu.',
    'Redescends et change de bras, sans tourner le buste.'],
  Alternating_Renegade_Row: [
    'Position de pompe, mains sur les kettlebells, pieds écartés.',
    'Appuie sur un bras et tire l\'autre coude vers la hanche.',
    'Repose sans bruit et change de côté. Le bassin ne tourne pas.'],
  'T-Bar_Row_with_Handle': [
    'Debout au-dessus de la barre, buste penché, dos plat.',
    'Tire la poignée vers le ventre, coudes près du corps.',
    'Redescends lentement, sans arrondir le dos.'],
  Hyperextensions_Back_Extensions: [
    'Règle l\'appui juste sous les hanches, chevilles calées.',
    'Penche-toi vers l\'avant en gardant le dos plat.',
    'Remonte jusqu\'à ce que le corps soit aligné, sans cambrer plus loin.'],
  Superman: [
    'Allongé sur le ventre, bras devant toi, front vers le sol.',
    'Décolle en même temps les bras, la poitrine et les jambes.',
    'Tiens en respirant, regard vers le sol, puis redescends doucement.'],

  /* ---------- Biceps et avant-bras ---------- */
  Barbell_Curl: [
    'Debout, mains à largeur d\'épaules, coudes collés aux côtes.',
    'Monte la barre sans avancer les coudes ni balancer le buste.',
    'Redescends en deux à trois secondes, jusqu\'à tendre les bras.'],
  Dumbbell_Bicep_Curl: [
    'Debout, haltères le long du corps, paumes vers l\'avant.',
    'Monte les haltères en gardant les coudes fixes.',
    'Redescends lentement, bras tendus en bas.'],
  Incline_Dumbbell_Curl: [
    'Banc à 45°, dos collé, bras qui pendent derrière le buste.',
    'Monte les haltères sans avancer les coudes.',
    'Redescends lentement : c\'est l\'étirement en bas qui compte.'],
  Hammer_Curls: [
    'Debout, haltères le long du corps, paumes face à face.',
    'Monte sans tourner les poignets, coudes fixes.',
    'Redescends lentement.'],
  Alternate_Hammer_Curl: [
    'Debout, paumes face à face.',
    'Monte un haltère sans tourner le poignet, coude fixe.',
    'Redescends, puis change de bras.'],
  'Cable_Hammer_Curls_-_Rope_Attachment': [
    'Corde à la poulie basse, paumes face à face, coudes aux côtes.',
    'Monte la corde vers les épaules sans avancer les coudes.',
    'Serre une seconde, puis redescends lentement.'],
  Standing_Biceps_Cable_Curl: [
    'Barre à la poulie basse, coudes aux côtes.',
    'Monte la barre vers les épaules, buste immobile.',
    'Redescends lentement en résistant au câble.'],
  Concentration_Curls: [
    'Assis, coude calé contre l\'intérieur de la cuisse.',
    'Monte l\'haltère vers l\'épaule, sans bouger le bras.',
    'Serre en haut, puis redescends lentement.'],
  Preacher_Curl: [
    'Bras posés sur le pupitre, aisselles au bord.',
    'Monte la barre sans décoller les bras.',
    'Redescends lentement, en gardant les coudes à peine pliés en bas.'],
  'EZ-Bar_Curl': [
    'Mains sur les parties inclinées de la barre, coudes aux côtes.',
    'Monte la barre sans balancer le buste.',
    'Redescends en deux à trois secondes.'],
  Reverse_Barbell_Curl: [
    'Prends la barre paumes vers le bas, mains à largeur d\'épaules.',
    'Monte en gardant les poignets droits et les coudes fixes.',
    'Redescends lentement. Prends plus léger que pour un curl classique.'],
  'Palms-Up_Barbell_Wrist_Curl_Over_A_Bench': [
    'Avant-bras posés sur le banc, poignets dans le vide, paumes vers le haut.',
    'Laisse la barre rouler vers les doigts, puis enroule les poignets.',
    'Tiens une seconde en haut. Mouvement court et lent.'],

  /* ---------- Triceps ---------- */
  Triceps_Pushdown: [
    'Face à la poulie haute, coudes collés aux côtes.',
    'Pousse la barre vers le bas jusqu\'à tendre les bras.',
    'Remonte jusqu\'à hauteur de poitrine, sans décoller les coudes.'],
  'Triceps_Pushdown_-_Rope_Attachment': [
    'Prends la corde à la poulie haute, coudes collés aux côtes.',
    'Tends les bras et écarte les mains en bas.',
    'Remonte lentement, coudes toujours fixes.'],
  Cable_Rope_Overhead_Triceps_Extension: [
    'Dos à la poulie, corde derrière la tête, un pied devant.',
    'Tends les bras vers l\'avant et le haut, coudes près de la tête.',
    'Reviens lentement jusqu\'à sentir les triceps s\'étirer.'],
  'EZ-Bar_Skullcrusher': [
    'Allongé, barre au-dessus des épaules, bras tendus.',
    'Plie les coudes pour descendre la barre vers le front ou juste derrière la tête.',
    'Tends les bras sans écarter les coudes.'],
  Lying_Triceps_Press: [
    'Allongé, barre au-dessus des épaules, mains serrées.',
    'Descends vers le front en ne pliant que les coudes.',
    'Remonte jusqu\'à tendre les bras. Coudes fixes et rentrés.'],
  Standing_Dumbbell_Triceps_Extension: [
    'Tiens un haltère à deux mains au-dessus de la tête, abdos serrés.',
    'Descends-le derrière la nuque, coudes près de la tête.',
    'Tends les bras sans cambrer.'],
  Seated_Triceps_Press: [
    'Assis, dos droit, un haltère tenu à deux mains au-dessus de la tête.',
    'Descends-le derrière la nuque, coudes près de la tête.',
    'Tends les bras sans cambrer.'],
  Tricep_Dumbbell_Kickback: [
    'Buste penché, coude plié et collé au corps.',
    'Tends le bras vers l\'arrière sans bouger le coude.',
    'Tiens une seconde, puis reviens lentement.'],
  'Dips_-_Triceps_Version': [
    'En appui bras tendus, buste droit, coudes près du corps.',
    'Descends jusqu\'à avoir les coudes à environ 90°.',
    'Pousse jusqu\'à tendre les bras.'],
  Parallel_Bar_Dip: [
    'En appui bras tendus, épaules basses, abdos serrés.',
    'Descends lentement jusqu\'à avoir les coudes à environ 90°.',
    'Pousse jusqu\'à tendre les bras, sans balancer les jambes.'],
  Bench_Dips: [
    'Mains au bord du banc derrière toi, jambes devant.',
    'Descends en pliant les coudes vers l\'arrière, dos près du banc. Arrête à 90° : plus bas, l\'épaule force.',
    'Pousse jusqu\'à tendre les bras.'],
  'Push-Ups_-_Close_Triceps_Position': [
    'Mains sous les épaules, corps droit.',
    'Descends coudes collés au corps.',
    'Pousse jusqu\'à tendre les bras.'],

  /* ---------- Quadriceps et jambes ---------- */
  Barbell_Squat: [
    'Barre sur le haut du dos, pieds à largeur d\'épaules, pointes un peu ouvertes.',
    'Inspire, bloque le ventre, puis descends en poussant les genoux dans l\'axe des pieds.',
    'Va au moins jusqu\'à avoir les cuisses parallèles au sol, dos droit.',
    'Pousse dans tout le pied pour remonter, sans que les genoux rentrent.'],
  Front_Barbell_Squat: [
    'Barre posée sur l\'avant des épaules, coudes hauts devant toi.',
    'Descends buste droit, genoux dans l\'axe des pieds.',
    'Remonte en gardant les coudes hauts : s\'ils tombent, la barre part devant.'],
  Bodyweight_Squat: [
    'Pieds à largeur d\'épaules, bras devant toi pour l\'équilibre.',
    'Descends comme pour t\'asseoir, talons au sol, genoux dans l\'axe des pieds.',
    'Pousse dans tout le pied pour remonter.'],
  Goblet_Squat: [
    'Tiens la kettlebell ou l\'haltère contre la poitrine, coudes vers le bas.',
    'Descends entre tes jambes, buste droit, talons au sol.',
    'En bas, écarte un peu les genoux avec les coudes, puis remonte.'],
  Dumbbell_Squat: [
    'Un haltère dans chaque main, le long du corps.',
    'Descends buste droit, talons au sol, genoux dans l\'axe des pieds.',
    'Pousse dans tout le pied pour remonter.'],
  Smith_Machine_Squat: [
    'Barre sur le haut du dos, pieds légèrement en avant du corps.',
    'Tourne la barre pour la débloquer, puis descends en gardant le dos droit.',
    'Remonte sans verrouiller brutalement les genoux.'],
  Freehand_Jump_Squat: [
    'Descends en demi-squat, bras devant toi.',
    'Saute en poussant dans tout le pied.',
    'Atterris genoux pliés, sans bruit, et enchaîne.'],
  Hack_Squat: [
    'Dos et épaules calés contre la machine, pieds au milieu du plateau.',
    'Débloque, puis descends jusqu\'à avoir les genoux à 90° ou un peu plus bas.',
    'Pousse sans décoller les fesses ni verrouiller brutalement les genoux.'],
  Leg_Press: [
    'Dos et fesses collés au siège, pieds à largeur d\'épaules au milieu du plateau.',
    'Descends jusqu\'à avoir les genoux à environ 90°, sans que le bassin décolle.',
    'Pousse dans tout le pied, sans verrouiller les genoux en haut.'],
  Leg_Extensions: [
    'Règle le dossier pour que le genou soit en face de l\'axe de la machine.',
    'Tends les jambes et serre les quadriceps une seconde.',
    'Redescends lentement, fesses collées au siège.'],
  Dumbbell_Lunges: [
    'Un haltère dans chaque main, buste droit.',
    'Fais un grand pas et descends jusqu\'à ce que le genou arrière frôle le sol.',
    'Pousse dans le pied avant pour revenir. Alterne ou finis un côté avant l\'autre.'],
  Dumbbell_Rear_Lunge: [
    'Un haltère dans chaque main, pieds joints.',
    'Recule un pied et descends jusqu\'à ce que le genou frôle le sol.',
    'Pousse dans le pied avant pour revenir.'],
  Barbell_Lunge: [
    'Barre sur le haut du dos, buste droit.',
    'Fais un grand pas devant et descends jusqu\'à ce que le genou arrière frôle le sol.',
    'Pousse dans le pied avant pour revenir.'],
  Bodyweight_Walking_Lunge: [
    'Mains sur les hanches, buste droit.',
    'Fais un grand pas et descends jusqu\'à ce que le genou arrière frôle le sol.',
    'Pousse dans le pied avant et enchaîne avec l\'autre jambe, en avançant.'],
  Split_Squat_with_Dumbbells: [
    'Un pied devant, l\'autre loin derrière, un haltère dans chaque main.',
    'Descends à la verticale jusqu\'à ce que le genou arrière frôle le sol.',
    'Remonte en poussant dans le pied avant. Finis un côté avant l\'autre.'],
  Dumbbell_Step_Ups: [
    'Pose tout le pied sur un banc ou une caisse, haltères le long du corps.',
    'Monte en poussant dans ce pied, sans élan de la jambe du bas.',
    'Redescends en contrôlant. Finis un côté avant l\'autre.'],
  Thigh_Abductor: [
    'Assis, dos collé, coussins à l\'extérieur des genoux.',
    'Écarte les jambes sans élan.',
    'Tiens une seconde, puis reviens lentement.'],
  Thigh_Adductor: [
    'Assis, dos collé, coussins à l\'intérieur des genoux.',
    'Rapproche les jambes sans élan.',
    'Tiens une seconde, puis ouvre lentement.'],
  Standing_Calf_Raises: [
    'Avant des pieds sur la plateforme, talons dans le vide, jambes tendues.',
    'Descends les talons jusqu\'à sentir l\'étirement.',
    'Monte le plus haut possible et tiens une seconde.'],
  Seated_Calf_Raise: [
    'Assis, coussin sur les cuisses, avant des pieds sur la plateforme.',
    'Descends les talons lentement.',
    'Monte le plus haut possible et tiens une seconde.'],
  Standing_Dumbbell_Calf_Raise: [
    'Avant des pieds sur une marche, un haltère à la main, l\'autre main en appui.',
    'Descends les talons jusqu\'à sentir l\'étirement.',
    'Monte haut et tiens une seconde.'],

  /* ---------- Ischios et fessiers ---------- */
  Barbell_Deadlift: [
    'Pieds sous la barre, à largeur de hanches. Prends-la juste à l\'extérieur des jambes.',
    'Poitrine sortie, dos plat, bras tendus : mets la barre en tension avant de tirer.',
    'Pousse le sol avec les jambes, barre collée au corps, jusqu\'à être debout.',
    'Redescends en reculant les hanches, dos toujours plat.'],
  Sumo_Deadlift: [
    'Pieds très écartés, pointes ouvertes, mains entre les jambes.',
    'Poitrine sortie, dos plat, genoux dans l\'axe des pieds.',
    'Pousse le sol, barre collée au corps, jusqu\'à être debout.'],
  Romanian_Deadlift: [
    'Debout, barre contre les cuisses, genoux à peine pliés.',
    'Recule les hanches et laisse descendre la barre le long des jambes, dos plat.',
    'Arrête quand les ischios tirent, souvent sous les genoux.',
    'Remonte en avançant les hanches et serre les fessiers.'],
  'Stiff-Legged_Dumbbell_Deadlift': [
    'Debout, haltères devant les cuisses, genoux à peine pliés.',
    'Recule les hanches et descends les haltères le long des jambes, dos plat.',
    'Remonte en avançant les hanches, sans tirer avec le dos.'],
  'Stiff-Legged_Barbell_Deadlift': [
    'Debout, barre contre les cuisses, genoux presque tendus.',
    'Recule les hanches et descends la barre près des jambes, dos plat.',
    'Remonte en serrant les fessiers.'],
  'Kettlebell_One-Legged_Deadlift': [
    'Debout sur une jambe, genou à peine plié, kettlebell à la main.',
    'Penche le buste pendant que l\'autre jambe part derrière, dos plat.',
    'Reviens debout en serrant le fessier. Garde le bassin de face.'],
  Barbell_Hip_Thrust: [
    'Omoplates sur le bord du banc, barre sur les hanches avec une protection.',
    'Pieds à plat, tibias à la verticale en haut du mouvement.',
    'Monte les hanches et serre les fessiers une seconde, menton rentré.',
    'Redescends lentement, sans cambrer le bas du dos.'],
  Barbell_Glute_Bridge: [
    'Allongé, pieds à plat, barre sur les hanches avec une protection.',
    'Monte les hanches en serrant les fessiers.',
    'Tiens une seconde, puis redescends lentement.'],
  Butt_Lift_Bridge: [
    'Allongé, genoux pliés, pieds à plat près des fesses.',
    'Monte les hanches jusqu\'à aligner genoux, hanches et épaules.',
    'Serre les fessiers une seconde, puis redescends lentement.'],
  Single_Leg_Glute_Bridge: [
    'Allongé, un pied au sol, l\'autre jambe levée.',
    'Monte les hanches en poussant dans le talon.',
    'Tiens une seconde. Le bassin reste horizontal.'],
  Glute_Kickback: [
    'À quatre pattes, mains sous les épaules, abdos serrés.',
    'Lève une jambe pliée vers l\'arrière, jusqu\'à l\'alignement avec le dos.',
    'Serre le fessier une seconde, sans cambrer.'],
  'One-Legged_Cable_Kickback': [
    'Sangle à la cheville, face à la poulie basse, mains en appui.',
    'Pousse la jambe vers l\'arrière, buste immobile.',
    'Serre le fessier une seconde, puis reviens lentement.'],
  Pull_Through: [
    'Dos à la poulie basse, corde entre les jambes, un pas en avant.',
    'Recule les hanches, dos plat, jusqu\'à sentir les ischios.',
    'Avance les hanches et serre les fessiers. Les bras ne tirent pas.'],
  Lying_Leg_Curls: [
    'À plat ventre, boudin juste au-dessus des talons, genoux au bord du banc.',
    'Plie les jambes vers les fesses sans décoller les hanches.',
    'Redescends en deux à trois secondes.'],
  Seated_Leg_Curl: [
    'Assis, genou en face de l\'axe de la machine, cuisses bien calées.',
    'Plie les jambes sous le siège.',
    'Tiens une seconde, puis remonte lentement.'],
  Ball_Leg_Curl: [
    'Allongé, talons sur le ballon, hanches décollées.',
    'Ramène le ballon vers les fesses en gardant les hanches hautes.',
    'Repousse lentement.'],
  Monster_Walk: [
    'Élastique autour des genoux ou des chevilles, genoux un peu pliés.',
    'Avance à petits pas en gardant l\'élastique tendu.',
    'Reviens en marche arrière. Les genoux ne rentrent pas.'],

  /* ---------- Abdos ---------- */
  Plank: [
    'En appui sur les avant-bras, coudes sous les épaules.',
    'Serre les abdos et les fessiers : le corps forme une ligne droite.',
    'Respire normalement. Arrête quand le bassin tombe.'],
  Side_Bridge: [
    'Sur le côté, coude sous l\'épaule, pieds l\'un sur l\'autre.',
    'Monte les hanches pour aligner tout le corps.',
    'Tiens sans laisser tomber le bassin, puis change de côté.'],
  Dead_Bug: [
    'Sur le dos, bras vers le plafond, genoux pliés à 90°.',
    'Plaque le bas du dos au sol et garde-le collé.',
    'Tends un bras et la jambe opposée en soufflant, puis reviens et alterne.'],
  Cable_Crunch: [
    'À genoux face à la poulie haute, corde de chaque côté de la tête.',
    'Enroule le buste vers les genoux : ce sont les côtes qui se rapprochent du bassin.',
    'Remonte lentement. Les hanches ne bougent pas.'],
  Crunches: [
    'Sur le dos, genoux pliés, mains près des tempes.',
    'Décolle les épaules en enroulant le haut du dos.',
    'Redescends lentement, sans tirer sur la nuque.'],
  Weighted_Crunches: [
    'Sur le dos, genoux pliés, un disque sur la poitrine.',
    'Décolle les épaules en enroulant le haut du dos.',
    'Redescends lentement.'],
  Reverse_Crunch: [
    'Sur le dos, cuisses à la verticale, mains au sol.',
    'Enroule le bassin pour amener les genoux vers la poitrine.',
    'Redescends lentement, sans élan ni cambrure.'],
  Air_Bike: [
    'Sur le dos, épaules décollées, mains près des tempes.',
    'Amène un coude vers le genou opposé pendant que l\'autre jambe se tend.',
    'Alterne sans te presser et sans tirer sur la nuque.'],
  Russian_Twist: [
    'Assis, buste penché en arrière, dos droit, pieds au sol ou décollés.',
    'Tourne les épaules d\'un côté puis de l\'autre.',
    'Ce sont les épaules qui tournent, pas seulement les bras.'],
  Hanging_Leg_Raise: [
    'Suspends-toi à la barre, épaules basses.',
    'Monte les jambes en enroulant le bassin, genoux pliés si besoin.',
    'Redescends lentement, sans te balancer.'],
  Knee_Hip_Raise_On_Parallel_Bars: [
    'Avant-bras sur les appuis, dos collé au dossier.',
    'Monte les genoux vers la poitrine en enroulant le bassin.',
    'Redescends lentement, sans élan.'],
  Ab_Roller: [
    'À genoux, mains sur la roue, abdos et fessiers serrés.',
    'Avance la roue jusqu\'où tu tiens sans creuser le dos.',
    'Reviens en tirant avec les abdos. Commence par une petite amplitude.'],
  Pallof_Press: [
    'De profil à la poulie, poignée contre la poitrine à deux mains.',
    'Tends les bras devant toi : le câble veut te faire tourner, résiste.',
    'Reviens à la poitrine. Fais les deux côtés.'],
  Standing_Cable_Wood_Chop: [
    'De profil à la poulie haute, bras presque tendus.',
    'Amène la poignée vers la hanche opposée en tournant le buste.',
    'Reviens lentement. Le pied arrière peut pivoter.'],
  Mountain_Climbers: [
    'Position de pompe, mains sous les épaules.',
    'Amène un genou vers la poitrine, puis change de jambe rapidement.',
    'Garde le bassin bas et le dos droit.'],

  /* ---------- Kettlebell ---------- */
  'One-Arm_Kettlebell_Swings': [
    'Kettlebell devant toi, prends-la d\'une main, dos plat.',
    'Lance-la entre tes jambes, puis avance les hanches d\'un coup sec.',
    'Laisse-la monter à hauteur de poitrine : c\'est la hanche qui pousse, pas le bras.',
    'Retiens-la au retour, dos toujours plat.'],
  Kettlebell_Sumo_High_Pull: [
    'Pieds larges, kettlebell entre les pieds, dos plat.',
    'Tends les hanches et les genoux, et tire la kettlebell jusqu\'aux clavicules, coudes hauts.',
    'Redescends en contrôlant, dos plat.'],
  Kettlebell_Thruster: [
    'Kettlebells aux épaules, pieds à largeur d\'épaules.',
    'Descends en squat, buste droit.',
    'Remonte et profite de l\'élan pour pousser au-dessus de la tête.'],
  'Kettlebell_Turkish_Get-Up_Lunge_style': [
    'Allongé, kettlebell à bout de bras, genou du même côté plié. Ne la quitte pas des yeux.',
    'Passe sur le coude, puis sur la main, puis en position assise.',
    'Glisse la jambe tendue sous toi pour te retrouver en fente, puis lève-toi.',
    'Redescends en refaisant les étapes à l\'envers. Commence très léger.'],
  Kettlebell_Windmill: [
    'Kettlebell à bout de bras au-dessus de la tête, pieds tournés à 45° du côté opposé.',
    'Pousse la hanche du côté chargé et descends l\'autre main vers le pied.',
    'Garde le bras chargé à la verticale et regarde la kettlebell.',
    'Remonte en serrant les fessiers.'],

  /* ---------- Cardio et échauffement ---------- */
  Burpees: [
    'Descends, pose les mains au sol et envoie les pieds en arrière.',
    'Fais une pompe ou reste en planche, corps droit.',
    'Ramène les pieds, puis saute bras en l\'air.'],
  Jumping_Jacks: [
    'Saute en écartant les pieds et en levant les bras.',
    'Reviens pieds joints, bras le long du corps.',
    'Garde un rythme régulier et atterris en souplesse.'],
  High_Knees: [
    'Cours sur place en montant les genoux à hauteur de hanches.',
    'Reste sur l\'avant des pieds, buste droit.',
    'Balance les bras au même rythme.'],
  Butt_Kicks: [
    'Cours sur place en amenant les talons vers les fesses.',
    'Garde les genoux vers le bas et le buste droit.',
    'Reste léger sur l\'avant des pieds.'],
  Running_Outdoor: [
    'Commence cinq minutes très tranquillement.',
    'Fais des pas courts et rapides, le pied se pose sous le corps.',
    'Garde une allure où tu peux parler, sauf séance rapide.'],
  Running_Treadmill: [
    'Commence en marchant, puis accélère petit à petit.',
    'Cours au milieu du tapis, sans tenir les barres.',
    'Une pente de 1 % se rapproche de l\'effort en extérieur.'],
  Walking_Treadmill: [
    'Règle une vitesse où tu marches vite sans courir.',
    'Ajoute de la pente pour monter le cœur sans choc.',
    'Évite de t\'accrocher aux barres.'],
  Bicycling: [
    'Règle la selle : en bas du pédalage, le genou reste légèrement plié.',
    'Garde une cadence fluide, entre 80 et 90 tours par minute.',
    'Augmente la résistance plutôt que de forcer d\'un coup.'],
  Bicycling_Stationary: [
    'Règle la selle : en bas du pédalage, le genou reste légèrement plié.',
    'Garde une cadence fluide, entre 80 et 90 tours par minute.',
    'Ajuste la résistance selon la séance.'],
  Rowing_Stationary: [
    'Pousse d\'abord avec les jambes, puis penche le buste, puis tire les bras.',
    'Reviens dans l\'ordre inverse : bras, buste, jambes.',
    'Garde le dos droit et prends deux fois plus de temps au retour.'],
  Elliptical_Trainer: [
    'Tiens-toi droit, pieds à plat sur les pédales.',
    'Pousse et tire avec les bras en même temps que les jambes.',
    'Ajuste la résistance pour garder un rythme régulier.'],
  Rope_Jumping: [
    'Coudes près du corps, la corde tourne avec les poignets.',
    'Saute bas, sur l\'avant des pieds.',
    'Garde les genoux souples.'],

  /* ---------- Mobilité ---------- */
  Worlds_Greatest_Stretch: [
    'Fais une grande fente, les deux mains au sol à l\'intérieur du pied avant.',
    'Descends le coude vers le sol, près du pied.',
    'Tourne le buste et lève ce bras vers le plafond.',
    'Reviens et change de côté.'],
  Cat_Stretch: [
    'À quatre pattes, mains sous les épaules, genoux sous les hanches.',
    'Arrondis le dos en soufflant, tête relâchée.',
    'Creuse doucement en inspirant, regard devant. Enchaîne lentement.'],
  Childs_Pose: [
    'À genoux, assieds-toi sur les talons.',
    'Tends les bras devant toi et pose le front au sol.',
    'Respire dans le dos et relâche les épaules. Évite si tes genoux font mal.'],
  Kneeling_Hip_Flexor: [
    'Un genou au sol, l\'autre pied devant.',
    'Serre le fessier de la jambe arrière et avance doucement le bassin.',
    'Tiens sans cambrer, puis change de côté.'],
  Hamstring_Stretch: [
    'Allongé, passe une sangle ou une serviette sous un pied.',
    'Lève la jambe tendue jusqu\'à sentir l\'étirement, l\'autre reste au sol.',
    'Tiens en respirant, puis change de jambe.'],
  Lying_Glute: [
    'Allongé, croise une cheville sur le genou opposé.',
    'Attrape l\'arrière de la cuisse et ramène-la vers toi.',
    'Tiens en respirant, puis change de côté.'],
  Chest_And_Front_Of_Shoulder_Stretch: [
    'Tiens un bâton devant toi, mains bien plus larges que les épaules.',
    'Monte-le au-dessus de la tête, puis derrière toi, bras tendus.',
    'Va jusqu\'à l\'étirement, sans douleur. Élargis la prise si ça bloque.'],
  Upper_Back_Stretch: [
    'Croise les doigts devant toi, bras tendus.',
    'Arrondis le haut du dos et pousse les mains loin devant.',
    'Tiens en respirant, tête relâchée.']
};
