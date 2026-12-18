// Vérifie les règles des playlists de src/data/moods.json :
//  - 100 titres par mood (ou 0 pour un mood « à venir ») ;
//  - 4 titres max par artiste (8 pour les moods BO et classique) ;
//  - jamais deux titres du même artiste à la suite ;
//  - pas deux fois le même morceau (même artiste, même titre) dans un mood.
// Usage : npm run check:data
import { readFileSync } from 'node:fs';

const moods = JSON.parse(readFileSync(new URL('../src/data/moods.json', import.meta.url)));
const alias = JSON.parse(readFileSync(new URL('./artist-aliases.json', import.meta.url)));
const key = (a) => { const k = a.trim().toLowerCase(); return alias[k] ?? k; };

// Univers F (BO) et G1–G6 (classique) : on ne peut pas faire 100 titres à 4 par compositeur.
const CAP8 = new Set(['cine-grand-ecran', 'western', 'espionnage', 'thriller', 'space-opera', 'ghibli', 'series-cultes', 'jeux-video',
  'comedies-musicales', 'horreur', 'baroque', 'romantiques', 'opera', 'piano-solo', 'minimalistes', 'musique-chambre']);

let errors = 0;
const fail = (m, msg) => { errors++; console.error(`✗ ${m.id} : ${msg}`); };

moods.forEach((m) => {
  const t = m.tracks ?? [];
  if (t.length !== 100 && t.length !== 0) fail(m, `${t.length} titres au lieu de 100`);
  const cap = CAP8.has(m.id) ? 8 : 4;
  const count = {};
  const titles = new Set();
  t.forEach((x, i) => {
    const k = key(x.artist);
    count[k] = (count[k] ?? 0) + 1;
    if (i && key(t[i - 1].artist) === k) fail(m, `même artiste à la suite (n° ${i} et ${i + 1} : ${x.artist})`);
    const tk = k + '|' + x.title.toLowerCase();
    if (titles.has(tk)) fail(m, `morceau en double : ${x.artist} – ${x.title}`);
    titles.add(tk);
  });
  Object.entries(count).forEach(([a, n]) => { if (n > cap) fail(m, `${n} titres de ${a} (max ${cap})`); });
});

const total = moods.reduce((a, m) => a + (m.tracks ?? []).length, 0);
console.log(`${moods.length} moods, ${total} titres, ${errors} erreur(s).`);
process.exit(errors ? 1 : 0);
