/* Génère src/data/body.ts depuis react-native-body-highlighter (MIT).
   Usage : npm pack react-native-body-highlighter, décompresser, puis node scripts/body-map.cjs <dossier package> */
const fs = require('fs');
const path = require('path');
const dir = path.resolve(process.argv[2]);
const read = (f) => Object.values(require(path.join(dir, 'dist/assets', f))).find(Array.isArray);
const FRONT = { chest: 'pecs', obliques: 'abdos', abs: 'abdos', biceps: 'biceps', triceps: 'triceps', trapezius: 'trapezes', deltoids: 'epaules', adductors: 'adducteurs', quadriceps: 'quadriceps', tibialis: 'mollets', calves: 'mollets', forearm: 'avantbras' };
const BACK = { trapezius: 'trapezes', deltoids: 'epaules', 'upper-back': 'dos', triceps: 'triceps', 'lower-back': 'lombaires', forearm: 'avantbras', gluteal: 'fessiers', adductors: 'adducteurs', hamstring: 'ischios', calves: 'mollets' };
// un arc (a) peut coller ses drapeaux 0/1 : on ne réécrit pas les tracés qui en contiennent
const tidy = (d) => (/a/i.test(d) ? d.trim() : d.replace(/([a-z])|(-?(?:\d+\.\d+|\.\d+|\d+)(?:e-?\d+)?)|[\s,]+/gi, (_, c, n) => (c ? c : n ? ` ${+(+n).toFixed(1)}` : '')).trim());
const build = (file, map) => {
  const out = {};
  for (const part of read(file)) {
    const key = map[part.slug] ?? 'corps';
    for (const list of Object.values(part.path)) for (const d of list) out[key] = (out[key] ?? '') + tidy(d);
  }
  return out;
};
const lic = fs.readFileSync(path.join(dir, 'LICENSE'), 'utf8').trim();
fs.writeFileSync(path.join(__dirname, '../src/data/body.ts'), `/* Tracés anatomiques : react-native-body-highlighter\n${lic}\n*/\nexport const BODY_FRONT: Record<string, string> = ${JSON.stringify(build('bodyFront.js', FRONT))};\nexport const BODY_BACK: Record<string, string> = ${JSON.stringify(build('bodyBack.js', BACK))};\n`);
