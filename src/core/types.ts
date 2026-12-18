export interface Track {
  title: string;
  artist: string;
  /** Lien Apple Music direct ; vide = recherche Apple Music. */
  url: string;
}

export type Wave = 'sine' | 'tri' | 'square' | 'saw' | 'acid' | 'clip' | 'jazz' | 'lissajous';

export interface Mood {
  id: string;
  name: string;
  desc: string;
  /** Énergie de 1 (très calme) à 5 (intense). */
  energy: number;
  bpm: string;
  tags: string[];
  /** Index de palette pour la pochette générée. */
  pal: number;
  /** Lien vers la playlist Apple Music, si elle existe. */
  url: string;
  tracks: Track[];
  wave: Wave | '';
  skin: string;
}

export type Tab = 'moods' | 'playlist' | 'mix' | 'search' | 'surprise' | 'style';
