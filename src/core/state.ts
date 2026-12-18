import type { Tab } from './types';
import { items, SKINS, type Skin } from './constants';

export interface SurprisePick { i: number; n: number }

export interface Snapshot {
  tab: Tab; row: number; sel: number; q: string; tq: string; sp: SurprisePick | null; scroll: number;
}

/** État de navigation de l'app. */
export const st = {
  row: 3,
  sel: 30,
  tab: 'moods' as Tab,
  /** Recherche globale. */
  q: '',
  /** Filtre de la playlist ouverte. */
  tq: '',
  sp: null as SurprisePick | null,
  hist: [] as Snapshot[],
};

export interface Prefs {
  skin: 'auto' | Skin;
  anim: boolean;
  recent: number[];
  last: { tab: Tab; row: number; sel: number } | null;
}

const PK = 'moodbox-mobile-prefs';
export const prefs: Prefs = { skin: 'auto', anim: true, recent: [], last: null };

export function loadPrefs(): void {
  try {
    const p = JSON.parse(localStorage.getItem(PK) || 'null');
    if (!p) return;
    if (p.skin === 'auto' || p.skin in SKINS) prefs.skin = p.skin;
    prefs.anim = p.anim !== false;
    if (Array.isArray(p.recent)) prefs.recent = p.recent.filter((i: number) => i >= 0 && i < items.length).slice(0, 8);
    if (p.last && p.last.sel >= 0 && p.last.sel < items.length) prefs.last = p.last;
  } catch { /* stockage indisponible */ }
}

export function savePrefs(): void {
  try { localStorage.setItem(PK, JSON.stringify(prefs)); } catch { /* stockage indisponible */ }
}
