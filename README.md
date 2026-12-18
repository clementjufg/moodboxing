# Mood Box

Le jukebox à humeurs : on choisit un univers, puis un mood, et on écoute une playlist de 100 titres triés à la main.

- 100 moods répartis dans 10 univers (A → J), 10 000 titres
- 10 interfaces (skins), une par univers, qui changent avec le mood
- Oscilloscope animé et pochettes génératives propres à chaque mood
- MoodMix : 100 titres composés pour un évènement en 3 questions
- Recherche, Surprise (un titre au hasard), réglages d'interface
- Chaque titre s'ouvre dans Apple Music (recherche ou lien direct)

## Démarrer

```bash
npm install
npm run dev        # serveur local (accessible depuis le téléphone sur le même Wi-Fi)
npm run build      # vérification TypeScript + build dans dist/
npm run preview    # sert le build
npm run check:data # vérifie les règles des playlists
```

Node 20 ou plus.

## Structure

```
index.html                 coque de l'app (LCD, écran, barre d'onglets)
public/                    manifest PWA et icône
src/
  main.ts                  point d'entrée (styles + démarrage)
  app.ts                   rendu, navigation, historique, évènements
  core/
    types.ts               Mood, Track, Tab
    constants.ts           univers, interfaces, palettes, données
    state.ts               état de navigation et préférences (localStorage)
    utils.ts               échappement, liens Apple Music, ondes, aléatoire
  ui/
    screens.ts             écrans Moods, Playlist, Recherche, Surprise, Style
    scope.ts               oscilloscope du LCD
    covers.ts              pochettes génératives
    intro.ts               page d'accueil animée
  moodmix/
    engine.ts              évènements, questions, composition des 100 titres
    ui.ts                  écrans et état du MoodMix, mix gardés
  styles/
    skins.css              variables des 10 interfaces
    shell.css, screens.css, intro.css, moodmix.css, navigation.css
  data/moods.json          les 100 moods et leurs titres
tools/
  check-playlists.mjs      contrôle des règles des playlists
  artist-aliases.json      regroupe les variantes d'un même artiste
legacy/                    les deux prototypes HTML d'origine (web et mobile)
```

## Données

Chaque mood de `src/data/moods.json` :

| Champ | Rôle |
|---|---|
| `id` | identifiant stable (utilisé par le MoodMix) |
| `name`, `desc`, `tags` | affichage et recherche |
| `energy` | 1 (très calme) à 5 (intense) |
| `bpm` | fourchette de tempo, ex. `"70–140"` |
| `wave` | forme de l'oscilloscope : `sine`, `tri`, `square`, `saw`, `acid`, `clip`, `jazz`, `lissajous` |
| `pal` | palette de la pochette |
| `url` | lien de la playlist Apple Music (vide pour l'instant) |
| `tracks` | `{ title, artist, url }` ; `url` vide = recherche Apple Music |

L'ordre du tableau fixe l'univers : moods 0–9 = A, 10–19 = B, etc.

### Règles des playlists

- 100 titres par mood
- 4 titres maximum par artiste ; 8 par compositeur pour les moods BO (univers F) et classique (G1–G6)
- jamais deux titres du même artiste à la suite
- pas deux fois le même morceau

`npm run check:data` vérifie tout ça avant un commit.

## Pistes pour la suite

- **Lecture dans l'app** : Apple MusicKit JS (compte Apple Developer, jeton développeur signé côté serveur, abonnement Apple Music côté utilisateur), puis remplir les `url` avec les identifiants catalogue.
- **Mise en page ordinateur** : le prototype web (`legacy/moodbox-web.html`) a une interface « platine » propre au grand écran, à porter sur cette base.
- **Hors ligne** : service worker pour une vraie PWA installable.
- **Hébergement** : site statique (`dist/`), par exemple Vercel, Netlify, Cloudflare Pages ou GitHub Pages.
