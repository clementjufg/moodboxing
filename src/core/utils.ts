import type { Mood, Track, Wave } from './types';
import { LETTERS, RS } from './constants';

export const TAU = Math.PI * 2;

export const $ = <T extends HTMLElement = HTMLElement>(id: string): T => document.getElementById(id) as T;

const ESC: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (s: unknown): string => String(s ?? '').replace(/[&<>"']/g, (c) => ESC[c]);

/** Code d'un mood : lettre d'univers + rang (A1 … J10). */
export const code = (i: number): string => LETTERS[Math.floor(i / RS)] + (i % RS + 1);

/** Lien d'écoute : URL directe si connue, sinon recherche Apple Music. */
export const link = (t: Track): string =>
  t.url || 'https://music.apple.com/fr/search?term=' + encodeURIComponent(t.artist + ' ' + t.title);

export const meter = (e: number): string => {
  let h = '<span class="meter">';
  for (let i = 1; i <= 5; i++) h += '<i class="' + (i <= e ? 'on' : '') + '"></i>';
  return h + '</span>';
};

const DEFAULT_WAVES: Wave[] = ['sine', 'sine', 'tri', 'square', 'saw', 'clip'];
export const waveOf = (m: Mood): Wave => (m.wave || DEFAULT_WAVES[m.energy]) as Wave;

export const trackCount = (m: Mood): number => (m.tracks || []).length;
export const totalTracks = (list: Mood[]): number => list.reduce((a, m) => a + trackCount(m), 0);

/** Hash FNV-1a, pour des pochettes stables par mood. */
export function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Générateur pseudo-aléatoire déterministe (mulberry32). */
export function rng(a: number): () => number {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Valeur d'une forme d'onde (−1…1) à la phase p, au temps t. */
export function waveY(w: Wave, p: number, t: number): number {
  const f = p - Math.floor(p);
  switch (w) {
    case 'tri': return 4 * Math.abs(f - 0.5) - 1;
    case 'square': return f < 0.5 ? 0.85 : -0.85;
    case 'saw': return 1 - 2 * f;
    case 'acid': {
      const k = 7 + 5 * Math.sin(t * 0.7);
      return (1 - 2 * f) * 0.65 + 0.55 * Math.sin(TAU * f * k) * Math.exp(-f * 4);
    }
    case 'clip': {
      const v = ((1 - 2 * f) * 0.7 + Math.sin(TAU * p * 3.01) * 0.5 + Math.sin(p * 91.7 + t * 23) * 0.22) * 1.9;
      return Math.max(-0.9, Math.min(0.9, v));
    }
    case 'jazz':
      return (Math.sin(TAU * p) + 0.45 * Math.sin(TAU * 2.01 * p + Math.sin(t * 1.3)) + 0.25 * Math.sin(TAU * 3 * p + t)) / 1.45;
    default: return Math.sin(TAU * p);
  }
}

/** Trace une courbe de Lissajous. */
export function liss(g: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, a: number, b: number, d: number): void {
  g.beginPath();
  for (let i = 0; i <= 360; i++) {
    const s = (i / 360) * TAU;
    const x = cx + Math.sin(a * s + d) * rx;
    const y = cy + Math.sin(b * s) * ry;
    if (i) g.lineTo(x, y); else g.moveTo(x, y);
  }
  g.stroke();
}

export function shuffle<T>(a: T[]): T[] {
  for (let s = a.length - 1; s > 0; s--) {
    const r = Math.floor(Math.random() * (s + 1));
    [a[s], a[r]] = [a[r], a[s]];
  }
  return a;
}
