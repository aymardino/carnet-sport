"""Génère src/data/exercises.json depuis free-exercise-db (domaine public) + noms français."""
import json, sys, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
db = json.load(open(root / 'scripts/free-exercise-db.json'))
fr = {}
for line in open(root / 'scripts/noms-fr.txt', encoding='utf-8'):
    line = line.rstrip('\n')
    if not line.strip():
        continue
    en, _, f = line.partition(' => ')
    fr[en] = f
MUS = {'chest': 'pecs', 'shoulders': 'epaules', 'abdominals': 'abdos', 'quadriceps': 'quadriceps',
       'hamstrings': 'ischios', 'triceps': 'triceps', 'biceps': 'biceps', 'lats': 'dorsaux',
       'middle back': 'milieu_dos', 'lower back': 'lombaires', 'traps': 'trapezes', 'calves': 'mollets',
       'forearms': 'avantbras', 'glutes': 'fessiers', 'adductors': 'adducteurs', 'abductors': 'abducteurs', 'neck': 'cou'}
CAT = {'strength': 'muscu', 'stretching': 'etirement', 'plyometrics': 'plyo', 'powerlifting': 'force',
       'cardio': 'cardio', 'olympic weightlifting': 'halterophilie', 'strongman': 'strongman'}
EQ = {'body only': 'pdc', 'barbell': 'barre', 'other': 'autre', 'dumbbell': 'halteres', 'cable': 'poulie',
      'machine': 'machine', 'kettlebells': 'kettlebell', 'bands': 'elastique', 'medicine ball': 'medecine_ball',
      'exercise ball': 'swiss_ball', 'foam roll': 'rouleau', 'e-z curl bar': 'barre_ez', None: 'autre'}
LVL = {'beginner': 1, 'intermediate': 2, 'expert': 3}
TIMED = {'Plank', 'Side Bridge', 'Isometric Wipers', 'Stomach Vacuum', 'Balance Board', 'One Handed Hang',
         'Farmer\'s Walk', 'Yoke Walk', 'Rickshaw Carry', 'Battling Ropes', 'Shadow Boxing', 'Wall Sit'}
missing = [x['name'] for x in db if x['name'] not in fr]
if missing:
    sys.exit('Noms français manquants: ' + ' | '.join(missing))
out = []
for x in db:
    cat = CAT[x['category']]
    eq = EQ[x.get('equipment')]
    if cat == 'cardio':
        mode = 'cardio'
    elif cat == 'etirement' or x['name'] in TIMED or x['name'].endswith('-SMR'):
        mode = 'duree'
    elif eq == 'pdc':
        mode = 'pdc'
    else:
        mode = 'charge'
    out.append({
        'id': x['id'], 'fr': fr[x['name']], 'en': x['name'], 'cat': cat, 'eq': eq,
        'lvl': LVL.get(x.get('level'), 1), 'mode': mode,
        'p': [MUS[m] for m in x['primaryMuscles']], 's': [MUS[m] for m in x['secondaryMuscles']],
        'img': len(x['images']), 'ins': x['instructions'],
        'f': {'push': 'push', 'pull': 'pull', 'static': 'static'}.get(x.get('force')),
        'm': {'compound': 'c', 'isolation': 'i'}.get(x.get('mechanic')),
    })
out.sort(key=lambda e: e['fr'].lower())
(root / 'src/data/exercises.json').write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
print(len(out), 'exercices,', (root / 'src/data/exercises.json').stat().st_size // 1024, 'Ko')
