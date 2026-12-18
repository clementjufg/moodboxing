import type { Mood } from './types';
import moodsJson from '../data/moods.json';

export const items = moodsJson as Mood[];

/** Nombre de moods par univers. */
export const RS = 10;
export const LETTERS = 'ABCDEFGHIJ';

/** Interface (skin) associée à chaque univers, dans l'ordre A → J. */
export const ROW_SKINS = ['veille', 'lounge', 'studio', 'club', 'overdrive', 'projection', 'concert', 'calendrier', 'chrome', 'block'] as const;
export type Skin = (typeof ROW_SKINS)[number];

export const ROW_NAMES = [
  'Calme & acoustique',
  'Soul, jazz & racines',
  'Pop & variété',
  'Électronique',
  'Rock',
  'Cinéma, séries & jeux vidéo',
  'Concert classique & grand jazz',
  'Fêtes & saisons',
  'Machine à remonter le temps',
  'Urbain',
];

export const SKINS: Record<Skin, string> = {
  veille: 'Veille', lounge: 'Lounge', studio: 'Studio', club: 'Club', overdrive: 'Overdrive',
  projection: 'Projection', concert: 'Concert', calendrier: 'Calendrier', chrome: 'Chrome', block: 'Block',
};

export const ENERGY = ['', 'Très calme', 'Calme', 'Modéré', 'Énergique', 'Intense'];

/** Pastilles de couleur des interfaces (fond, encre, accent) pour l'écran Style. */
export const SW: Record<Skin, [string, string, string]> = {
  projection: ['#0e0d10', '#f1ece0', '#f5c518'],
  concert: ['#fbf6e8', '#8c1c24', '#b8892e'],
  calendrier: ['#ffffff', '#2a9d8f', '#e63946'],
  chrome: ['#fdf6e7', '#57fff0', '#ff4f9a'],
  block: ['#c4c4be', '#141414', '#d7ff1f'],
  veille: ['#131a33', '#a9b8ff', '#b9c6ff'],
  lounge: ['#e7d6b3', '#6b3f22', '#e39b2e'],
  studio: ['#f8f7f3', '#1f1f1f', '#e8571e'],
  club: ['#cdd0d2', '#1b1d1f', '#f28c28'],
  overdrive: ['#1d1a19', '#c9a24a', '#b3121c'],
};

/** Palettes (fond, trait) des pochettes génératives. */
export const PALS: [string, string][] = [
  ['#f28c28', '#1b1d1f'], ['#1b1d1f', '#f28c28'], ['#d6d9db', '#1b1d1f'], ['#ffd23f', '#1b1d1f'], ['#ff3d1a', '#f4f1ea'],
  ['#2a2c2e', '#ff6a33'], ['#1f2b48', '#9cc2ff'], ['#35264a', '#f0a6ff'], ['#e8d6b4', '#3d2f1f'], ['#6b3f22', '#f6dfae'],
  ['#0b0b12', '#ff2bd6'], ['#0b0b12', '#e8ff3b'], ['#efe4cf', '#b5462a'], ['#0f3b3a', '#8ef0d0'], ['#bcd7f0', '#1d2a44'],
];

export const reduceMotion = (): boolean =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
