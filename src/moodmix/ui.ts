import type { Mood } from '../core/types';
import { ROW_NAMES, reduceMotion } from '../core/constants';
import { code, esc as E, link } from '../core/utils';
import { MX_Q, mxBuild, mxEvent, type MixAnswers, type MixResult } from './engine';

/** Catégories d'évènements affichées à l'étape 1. */
const MX_CATS: [string, string, string[]][] = [
  ['fete', 'Faire la fête', ['anniversaire', 'dansante', 'mariage', 'reveillon', 'warmup', 'rock']],
  ['amis', 'Entre amis', ['apero', 'barbecue', 'jeux', 'afterwork', 'diner']],
  ['evasion', 'Évasion', ['roadtrip', 'plage', 'voyage']],
  ['quotidien', 'Au quotidien', ['sport', 'menage', 'focus', 'creation']],
  ['detente', 'Se poser', ['cocooning', 'after']],
];

/** Couleur de chaque univers (A → J). */
export const MX_UCOL = ['#8fa0ff', '#e39b2e', '#e8571e', '#ffcf33', '#c1121f', '#f5c518', '#8c1c24', '#2a9d8f', '#ff4f9a', '#9acd32'];

export type MixStep = 'event' | 'quiz' | 'gen' | 'result';

export interface MixState {
  step: MixStep;
  ev: string | null;
  qi: number;
  ans: MixAnswers;
  res: MixResult | null;
}

export const mxs: MixState = { step: 'event', ev: null, qi: 0, ans: { int: '0', univ: [], disc: 'mix' }, res: null };

/* ---------- Mix gardés sur l'appareil ---------- */

const MXK = 'moodbox-mobile-mixes';

export interface SavedMix {
  label: string; ev: string; ans: MixAnswers; target: number; dom: number;
  comp: { i: number; n: number }[];
  tracks: { i: number; e: number; title: string; artist: string }[];
}

export function mxRecent(): SavedMix[] {
  try { return JSON.parse(localStorage.getItem(MXK) || '[]') || []; } catch { return []; }
}

/** Garde le mix courant (6 derniers). Renvoie false si le stockage est indisponible. */
export function mxSave(st: MixState): boolean {
  if (!st.res) return false;
  const r = st.res;
  const L = mxRecent();
  L.unshift({
    label: r.label, ev: r.ev.id, ans: JSON.parse(JSON.stringify(st.ans)), target: r.target, dom: r.dom, comp: r.comp,
    tracks: r.tracks.map((x) => ({ i: x.i, e: x.e, title: x.t.title, artist: x.t.artist })),
  });
  try { localStorage.setItem(MXK, JSON.stringify(L.slice(0, 6))); return true; } catch { return false; }
}

/** Recharge un mix gardé comme résultat courant. */
export function mxRestore(st: MixState, n: number): boolean {
  const R = mxRecent()[n];
  if (!R) return false;
  st.ev = R.ev;
  st.ans = R.ans;
  st.res = {
    ev: mxEvent(R.ev), target: R.target, dom: R.dom, comp: R.comp, label: R.label,
    tracks: R.tracks.map((x) => ({ i: x.i, e: x.e || 3, t: { title: x.title, artist: x.artist } })),
  };
  st.step = 'result';
  return true;
}

/* ---------- Rendu ---------- */

function mxSteps(st: MixState): string {
  const n = st.step === 'event' ? 0 : st.step === 'quiz' ? 1 : 2;
  return '<div class="mx-steps" aria-label="Étape ' + (n + 1) + ' sur 3">' +
    ['Occasion', 'Toi', 'Ton mix'].map((l, i) => '<span class="' + (i < n ? 'done' : i === n ? 'on' : '') + '"><i>' + (i + 1) + '</i>' + l + '</span>').join('<b></b>') +
    '</div>';
}

function mxNav(label: string, title: string): string {
  return '<div class="navbar"><button type="button" class="nav-back" data-mx-prev><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M15 5l-7 7 7 7"/></svg>' +
    label + '</button><span class="nav-title">' + title + '</span></div>';
}

export interface MixRenderOpts { items: Mood[]; RS: number; saveLabel: string; recent: SavedMix[] | null }

export function mxHtml(st: MixState, o: MixRenderOpts): string {
  const RSZ = o.RS || 10;
  let h = mxSteps(st);
  if (st.step === 'event') {
    h += '<h2 class="mx-title">Pour quelle occasion ?</h2><p class="mx-sub">Choisis un moment : la Mood Box te compose un mix de 100 titres à partir de ses playlists.</p>';
    if (o.recent && o.recent.length) {
      h += '<div class="mx-cat">Tes derniers mix</div><div class="mx-recent">' +
        o.recent.map((r, n) => '<button type="button" class="chip" data-mx-recent="' + n + '">' + E(r.label) + '</button>').join('') + '</div>';
    }
    MX_CATS.forEach((c) => {
      h += '<div class="mx-cat">' + E(c[1]) + '</div><div class="mx-grid">' + c[2].map((id) => {
        const ev = mxEvent(id);
        let best: string | null = null, bw = 0;
        Object.keys(ev.w).forEach((k) => { if (ev.w[k] > bw) { bw = ev.w[k]; best = k; } });
        let ui = 0;
        for (let i = 0; i < o.items.length; i++) { if (o.items[i].id === best) { ui = Math.floor(i / RSZ); break; } }
        let bars = '';
        for (let k = 1; k <= 5; k++) bars += '<i class="' + (k <= ev.e ? 'on' : '') + '"></i>';
        return '<button type="button" class="mx-ev" data-mx-ev="' + ev.id + '" style="--ec:' + MX_UCOL[ui] + '"><b>' + E(ev.name) + '</b><span>' + E(ev.desc) +
          '</span><em class="mx-en" aria-label="Énergie ' + ev.e + ' sur 5">' + bars + '</em></button>';
      }).join('') + '</div>';
    });
  } else if (st.step === 'quiz') {
    const ev = mxEvent(st.ev), qi = st.qi || 0, q = MX_Q[qi];
    h = mxNav(qi === 0 ? 'Occasions' : 'Question ' + qi, 'MoodMix · ' + ev.name) + h;
    h += '<div class="mx-evline"><span>' + E(ev.name) + '</span><button type="button" class="mx-link" data-mx-back>Changer</button></div>';
    h += '<div class="mx-qcount">Question ' + (qi + 1) + ' / 3</div><h2 class="mx-title">' + E(q.q) + '</h2><p class="mx-sub">' +
      (q.multi ? 'Choisis jusqu’à 2 univers, ou aucun pour laisser faire la Mood Box.' : qi === 0 ? 'Pour régler l’énergie du mix.' : 'Pour doser tubes et pépites.') + '</p>';
    h += '<div class="mx-tiles' + (q.multi ? ' multi' : '') + '" role="group" aria-label="' + E(q.q) + '">' + q.opts.map((op, j) => {
      const on = q.multi ? (st.ans.univ || []).indexOf(op[0]) >= 0 : String(st.ans[q.id]) === op[0];
      const extra = q.multi ? ' style="--ec:' + MX_UCOL[+op[0]] + '"' : '';
      const hint = q.id === 'int' ? ['Ça reste posé', 'Ni trop, ni trop peu', 'Ça monte fort'][j]
        : q.id === 'disc' ? ['Des titres que tout le monde connaît', 'Classiques et découvertes', 'Des pépites à découvrir'][j] : '';
      return '<button type="button" class="mx-tile" data-mx-ans="' + q.id + ':' + op[0] + '" aria-pressed="' + on + '"' + extra + '><b>' + E(op[1]) + '</b>' + (hint ? '<span>' + hint + '</span>' : '') + '</button>';
    }).join('') + '</div>';
    if (q.multi) h += '<div class="mx-skip"><button type="button" class="mx-link" data-mx-next>Question suivante ›</button></div>';
    h += '<div class="mx-actions mx-gobar"><button type="button" class="btn play" data-mx-go>Générer le MoodMix</button></div>';
  } else if (st.step === 'gen') {
    h += '<div class="mx-gen"><canvas id="mx-gencv" aria-hidden="true"></canvas><b>Mixage en cours…</b><span>Sélection de 100 titres pour « ' + E(mxEvent(st.ev).name) + ' »</span></div>';
  } else if (st.res) {
    h = mxNav('Réponses', 'MoodMix · résultat') + h;
    const r = st.res, its = o.items, tot: Record<number, number> = {};
    const uOf = (i: number) => Math.min(MX_UCOL.length - 1, Math.floor(i / RSZ));
    r.tracks.forEach((x) => { const u = uOf(x.i); tot[u] = (tot[u] || 0) + 1; });
    const mins = r.tracks.length * 4, hh = Math.floor(mins / 60), mm = mins % 60;
    const us = Object.keys(tot).map(Number);
    h += '<div class="mx-res"><div class="mx-rhead"><div><div class="mx-qcount">Ton MoodMix</div><h2 class="mx-title">' + E(r.label) + '</h2></div>' +
      '<div class="mx-stats"><span><b>100</b>titres</span><span><b>≈ ' + hh + ' h ' + (mm < 10 ? '0' : '') + mm + '</b>de musique</span><span><b>' + r.comp.length + '</b>moods</span></div></div>' +
      '<div class="mx-curve"><canvas id="mx-curve" aria-label="Courbe d’énergie du mix" role="img"></canvas><span class="mx-cl">Énergie au fil du mix</span></div>' +
      '<div class="mx-bar" aria-hidden="true">' + us.map((u) => '<i style="flex:' + tot[u] + ';background:' + MX_UCOL[u] + '"></i>').join('') + '</div>' +
      '<div class="mx-legend">' + us.map((u) => '<span><i style="background:' + MX_UCOL[u] + '"></i>' + ROW_NAMES[u] + ' ' + tot[u] + '</span>').join('') + '</div>' +
      '<div class="mx-comp">' + r.comp.slice(0, 6).map((c) => '<button type="button" class="mx-pill" data-open="' + c.i + '"><b>' + code(c.i) + '</b> ' + E(its[c.i].name) + ' <i>' + c.n + '</i></button>').join('') +
      (r.comp.length > 6 ? '<span class="mx-pill">+' + (r.comp.length - 6) + ' moods</span>' : '') + '</div>' +
      '<div class="mx-actions top"><button type="button" class="btn play" data-mx-save>' + E(o.saveLabel) + '</button><button type="button" class="btn" data-mx-regen>⟳ Autre tirage</button><button type="button" class="btn ghost" data-mx-edit>Modifier</button><button type="button" class="btn ghost" data-mx-copy>Copier</button></div>' +
      '<p class="mx-note" id="mx-note" role="status"></p>' +
      '<ol class="mx-list">' + r.tracks.map((x, n) => '<li><span class="mx-num">' + (n + 1) + '</span><span class="mx-dot" style="background:' + MX_UCOL[uOf(x.i)] + '"></span><span class="mx-x"><b>' + E(x.t.title) +
        '</b><span>' + E(x.t.artist) + ' · ' + code(x.i) + ' ' + E(its[x.i].name) + '</span></span><a href="' + E(link({ url: '', ...x.t })) + '" target="_blank" rel="noopener" aria-label="Écouter ' + E(x.t.title) +
        ' dans Apple Music"><svg viewBox="0 0 24 24" fill="currentColor" width="13" height="13"><path d="M7 4l13 8-13 8z"/></svg></a></li>').join('') + '</ol></div>';
  }
  return h;
}

export type MixAction = '' | 'render' | 'gen' | 'copy' | 'save' | 'recent';

/** Interprète un clic dans le MoodMix et met l'état à jour. */
export function mxClick(st: MixState, t: Element): MixAction {
  if (t.hasAttribute('data-mx-go')) { st.step = 'gen'; return 'gen'; }
  if (t.hasAttribute('data-mx-prev') && st.step === 'result') { st.step = 'quiz'; st.qi = 2; return 'render'; }
  if (t.hasAttribute('data-mx-ev')) { st.ev = t.getAttribute('data-mx-ev'); st.step = 'quiz'; st.qi = 0; return 'render'; }
  if (t.hasAttribute('data-mx-ans')) {
    const [q, v] = (t.getAttribute('data-mx-ans') || '').split(':') as [keyof MixAnswers, string];
    if (q === 'univ') {
      const u = st.ans.univ || [], k = u.indexOf(v);
      if (k >= 0) u.splice(k, 1); else { u.push(v); if (u.length > 2) u.shift(); }
      st.ans.univ = u;
      return 'render';
    }
    (st.ans as unknown as Record<string, string>)[q] = v;
    if ((st.qi || 0) < 2) { st.qi = (st.qi || 0) + 1; return 'render'; }
    st.step = 'gen';
    return 'gen';
  }
  if (t.hasAttribute('data-mx-next')) { if ((st.qi || 0) < 2) { st.qi++; return 'render'; } st.step = 'gen'; return 'gen'; }
  if (t.hasAttribute('data-mx-prev')) { if (st.qi > 0) { st.qi--; return 'render'; } st.step = 'event'; return 'render'; }
  if (t.hasAttribute('data-mx-back')) { st.step = 'event'; return 'render'; }
  if (t.hasAttribute('data-mx-edit')) { st.step = 'quiz'; st.qi = 0; return 'render'; }
  if (t.hasAttribute('data-mx-regen')) { st.step = 'gen'; return 'gen'; }
  if (t.hasAttribute('data-mx-copy')) return 'copy';
  if (t.hasAttribute('data-mx-save')) return 'save';
  if (t.hasAttribute('data-mx-recent')) return 'recent';
  return '';
}

export function mxGenerate(st: MixState, items: Mood[], RSZ: number): void {
  st.res = mxBuild(items, RSZ, st.ev, st.ans);
  st.step = 'result';
}

/** Dessine la courbe d'énergie du résultat et l'animation « mixage en cours ». */
export function mxAfter(root: HTMLElement, st: MixState, inkVar = '--accent'): void {
  const ink = getComputedStyle(document.documentElement).getPropertyValue(inkVar).trim() || '#f28c28';
  const red = reduceMotion();
  const cv = root.querySelector<HTMLCanvasElement>('#mx-curve');
  if (cv && st.res) {
    const d = devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight;
    cv.width = W * d;
    cv.height = H * d;
    const g = cv.getContext('2d') as CanvasRenderingContext2D;
    g.setTransform(d, 0, 0, d, 0, 0);
    const pts = st.res.tracks.map((x) => x.e);
    const sm = pts.map((_, i) => {
      let s = 0, n = 0;
      for (let j = Math.max(0, i - 4); j <= Math.min(pts.length - 1, i + 4); j++) { s += pts[j]; n++; }
      return s / n;
    });
    const Y = (v: number) => H - 6 - ((v - 1) / 4) * (H - 14);
    g.strokeStyle = 'rgba(127,127,127,.25)';
    g.lineWidth = 1;
    for (let y = 1; y <= 5; y++) { g.beginPath(); g.moveTo(0, Y(y)); g.lineTo(W, Y(y)); g.stroke(); }
    const path = () => { g.beginPath(); sm.forEach((v, i) => { const x = (i / (sm.length - 1)) * W; if (i) g.lineTo(x, Y(v)); else g.moveTo(x, Y(v)); }); };
    path();
    g.lineTo(W, H); g.lineTo(0, H); g.closePath();
    g.globalAlpha = 0.18; g.fillStyle = ink; g.fill(); g.globalAlpha = 1;
    path();
    g.strokeStyle = ink; g.lineWidth = 2.2; g.stroke();
  }
  const gc = root.querySelector<HTMLCanvasElement>('#mx-gencv');
  if (gc) {
    const d = devicePixelRatio || 1, W = gc.clientWidth, H = gc.clientHeight;
    gc.width = W * d;
    gc.height = H * d;
    const g = gc.getContext('2d') as CanvasRenderingContext2D;
    g.setTransform(d, 0, 0, d, 0, 0);
    const t0 = performance.now();
    const f = (ts: number) => {
      if (!gc.isConnected) return;
      const t = (ts - t0) / 1000;
      g.clearRect(0, 0, W, H);
      for (let L = 0; L < 3; L++) {
        g.beginPath();
        for (let x = 0; x <= W; x += 3) {
          const yy = H / 2 + Math.sin((x / W) * Math.PI * (4 + L * 2) + t * (3 + L)) * H * (0.32 - L * 0.08) * Math.sin((x / W) * Math.PI);
          if (x) g.lineTo(x, yy); else g.moveTo(x, yy);
        }
        g.strokeStyle = MX_UCOL[(L + Math.floor(t * 2)) % 5];
        g.lineWidth = 2.5;
        g.globalAlpha = 1 - L * 0.25;
        g.stroke();
      }
      g.globalAlpha = 1;
      if (!red) requestAnimationFrame(f);
    };
    f(t0);
  }
}

/** Version texte du mix, pour le presse-papiers. */
export function mxText(st: MixState): string {
  if (!st.res) return '';
  return 'MoodMix · ' + st.res.label + '\n' + st.res.tracks.map((x, n) => n + 1 + '. ' + x.t.artist + ' – ' + x.t.title).join('\n');
}
