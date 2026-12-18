import type { Mood, Wave } from '../core/types';
import { reduceMotion } from '../core/constants';
import { prefs } from '../core/state';
import { $, liss, waveOf, waveY } from '../core/utils';

/** Oscilloscope du LCD : l'onde suit le mood sélectionné (forme, énergie, tempo). */
let sc: HTMLCanvasElement;
let sg: CanvasRenderingContext2D;
let ink = '#ff6a33';
const sst = { w: 'sine' as Wave, p: null as Wave | null, mix: 1, e: 3, eT: 3, bpm: 120 };

export function initScope(m: Mood): void {
  sc = $<HTMLCanvasElement>('scope');
  sg = sc.getContext('2d') as CanvasRenderingContext2D;
  resizeScope();
  readScope();
  sst.w = waveOf(m);
  sst.e = m.energy;
  if (reduceMotion()) frame(1.5, true);
  else requestAnimationFrame(loop);
}

/** Relit la couleur d'encre de l'interface active. */
export function readScope(): void {
  ink = getComputedStyle(document.documentElement).getPropertyValue('--lcd-ink').trim() || ink;
}

export function resizeScope(): void {
  const d = devicePixelRatio || 1;
  sc.width = sc.clientWidth * d;
  sc.height = sc.clientHeight * d;
  sg.setTransform(d, 0, 0, d, 0, 0);
}

/** Fait glisser l'oscilloscope vers un nouveau mood (fondu entre les deux ondes). */
export function scopeTarget(m: Mood, bpm = true): void {
  const w = waveOf(m);
  if (w !== sst.w) { sst.p = sst.w; sst.w = w; sst.mix = 0; }
  sst.eT = m.energy;
  if (bpm) sst.bpm = parseInt(m.bpm) || 100;
  if (reduceMotion() || !prefs.anim) frame(1.5, true);
}

function trace(w: Wave, t: number, W: number, H: number, amp: number, cyc: number, spd: number, a: number): void {
  sg.globalAlpha = a;
  if (w === 'lissajous') { liss(sg, W / 2, H / 2, W * 0.3, H * 0.4, 3, 2, t * 0.35 * sst.e); return; }
  sg.beginPath();
  for (let x = 0; x <= W; x += 2) {
    const y = H / 2 - waveY(w, (x / W) * cyc - t * spd, t) * amp;
    if (x) sg.lineTo(x, y); else sg.moveTo(x, y);
  }
  sg.stroke();
}

export function frame(t: number, still: boolean): void {
  const W = sc.clientWidth, H = sc.clientHeight;
  if (!W) return;
  sst.e += (sst.eT - sst.e) * (still ? 1 : 0.05);
  if (sst.mix < 1) sst.mix = still ? 1 : Math.min(1, sst.mix + 0.03);
  const e = sst.e;
  sg.globalCompositeOperation = 'destination-out';
  sg.globalAlpha = 1;
  sg.fillStyle = 'rgba(0,0,0,' + (still ? 1 : 0.14 + e * 0.07) + ')';
  sg.fillRect(0, 0, W, H);
  sg.globalCompositeOperation = 'source-over';
  const env = Math.exp(-((t * sst.bpm / 60) % 1) * 5) * (e / 5) * 0.35;
  const amp = H * 0.36 * (0.55 + e * 0.07 + env), cyc = 2 + e * 1.4, spd = 0.05 + e * e * 0.07;
  sg.strokeStyle = ink;
  sg.lineWidth = 1.4 + e * 0.2;
  sg.shadowColor = ink;
  sg.shadowBlur = 5 + e * 2;
  if (sst.p && sst.mix < 1) trace(sst.p, t, W, H, amp, cyc, spd, 1 - sst.mix);
  trace(sst.w, t, W, H, amp, cyc, spd, sst.mix);
  sg.globalAlpha = 1;
  sg.shadowBlur = 0;
}

function loop(ts: number): void {
  if (!document.hidden && prefs.anim) frame(ts / 1000, false);
  requestAnimationFrame(loop);
}
