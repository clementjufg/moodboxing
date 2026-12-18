import type { Track } from '../core/types';
import { ENERGY, items, LETTERS, ROW_NAMES, ROW_SKINS, RS, SKINS, SW, type Skin } from '../core/constants';
import { prefs, st } from '../core/state';
import { code, esc, link, meter, totalTracks, trackCount } from '../core/utils';
import { mxHtml, mxRecent, mxs } from '../moodmix/ui';

const PLAY_ICON = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4l13 8-13 8z"/></svg>';
const BACK_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M15 5l-7 7 7 7"/></svg>';

/* ---------- Moods ---------- */

function recentHtml(): string {
  const r = (prefs.recent || []).filter((i) => items[i]);
  if (!r.length) return '';
  return '<div class="recent"><div class="recent-h">Récemment ouverts</div><div class="recent-row">' +
    r.map((i) => '<button type="button" data-open="' + i + '"><b>' + code(i) + '</b>' + esc(items[i].name) + '</button>').join('') + '</div></div>';
}

export function screenMoods(): string {
  let h = '<button type="button" class="mx-cta" data-tab="mix"><span><b>Créer un MoodMix</b><span>100 titres pour ton évènement, en 3 questions</span></span><em>Go</em></button>' +
    recentHtml() + '<div class="rows" role="group" aria-label="Univers">';
  for (let r = 0; r < ROW_NAMES.length; r++) {
    h += '<button type="button" class="rowtab" data-row="' + r + '" aria-pressed="' + (st.row === r) + '">' + LETTERS[r] + ' · ' + ROW_NAMES[r] + '</button>';
  }
  h += '</div><h2 class="rowtitle">' + ROW_NAMES[st.row] + '</h2><p class="rowsub">Univers ' + LETTERS[st.row] + ' · interface ' + SKINS[ROW_SKINS[st.row]] + '</p><div class="grid">';
  for (let i = st.row * RS; i < Math.min(items.length, st.row * RS + RS); i++) {
    const m = items[i], n = trackCount(m);
    h += '<button type="button" class="card" data-open="' + i + '"><div class="cv"><canvas data-cover="' + i + '"></canvas><span class="code">' + code(i) +
      '</span></div><div class="t"><b>' + esc(m.name) + '</b><span>' + meter(m.energy) + (n ? n + ' titres' : 'à venir') + '</span></div></button>';
  }
  return h + '</div>';
}

/* ---------- Playlist ---------- */

export function backLabel(): string {
  const p = st.hist[st.hist.length - 1];
  if (!p) return 'Univers ' + LETTERS[Math.floor(st.sel / RS)];
  return p.tab === 'moods' ? 'Univers ' + LETTERS[p.row] : p.tab === 'search' ? 'Recherche' : p.tab === 'surprise' ? 'Surprise'
    : p.tab === 'mix' ? 'MoodMix' : p.tab === 'playlist' ? code(p.sel) : 'Retour';
}

interface Row { t: Track; n: number }

/** Titres du mood ouvert, filtrés par le champ de la playlist. */
export function filteredTracks(): Row[] {
  const q = st.tq.trim().toLowerCase();
  const list = (items[st.sel].tracks || []).map((t, n) => ({ t, n }));
  return q ? list.filter((o) => (o.t.title + ' ' + o.t.artist).toLowerCase().indexOf(q) >= 0) : list;
}

export function tracksHtml(list: Row[]): string {
  if (!list.length) {
    return '<li class="empty">' + (trackCount(items[st.sel]) ? 'Aucun titre ne correspond.' : 'Playlist à venir : les morceaux de ce mood restent à choisir.') + '</li>';
  }
  return list.map((o) => '<li><span class="n">' + (o.n + 1) + '</span><span class="x"><b>' + esc(o.t.title) + '</b><span>' + esc(o.t.artist) +
    '</span></span><a href="' + esc(link(o.t)) + '" target="_blank" rel="noopener" aria-label="Écouter ' + esc(o.t.title) + ' dans Apple Music">' + PLAY_ICON + '</a></li>').join('');
}

export function screenPlaylist(): string {
  const m = items[st.sel];
  const rnd = m.tracks && m.tracks.length ? m.tracks[Math.floor(Math.random() * m.tracks.length)] : null;
  return '<div class="navbar"><button type="button" class="nav-back" data-back>' + BACK_ICON + esc(backLabel()) + '</button><span class="nav-title">' + code(st.sel) + ' · ' + esc(m.name) + '</span></div>' +
    '<div class="hero"><canvas data-cover="' + st.sel + '"></canvas><span class="code">' + code(st.sel) + '</span></div>' +
    '<h2 class="pname">' + esc(m.name) + '</h2><p class="pdesc">' + esc(m.desc) + '</p>' +
    '<div class="pmeta">' + meter(m.energy) + ENERGY[m.energy] + (m.bpm ? ' · ' + esc(m.bpm) + ' bpm' : '') + ' · ' + trackCount(m) + ' titres</div>' +
    '<div class="pact">' +
    (m.url ? '<a class="btn play" href="' + esc(m.url) + '" target="_blank" rel="noopener">▶ Playlist</a>' : '<span class="btn play" aria-disabled="true">Playlist non reliée</span>') +
    (rnd ? '<a class="btn" href="' + esc(link(rnd)) + '" target="_blank" rel="noopener">⤮ Titre au hasard</a>' : '<span class="btn" aria-disabled="true">⤮ Titre au hasard</span>') +
    '</div>' +
    '<input class="field" id="tq" type="search" placeholder="Filtrer : titre ou artiste" value="' + esc(st.tq) + '" aria-label="Filtrer la playlist">' +
    '<ol class="tl" id="tl">' + tracksHtml(filteredTracks()) + '</ol>';
}

/* ---------- Recherche ---------- */

export function screenSearch(): string {
  return '<input class="field" id="sq" type="search" placeholder="Mood, artiste ou titre" value="' + esc(st.q) + '" aria-label="Rechercher"><div id="sres">' + searchHtml() + '</div>';
}

export function searchHtml(): string {
  const q = st.q.trim().toLowerCase();
  if (q.length < 2) return '<p class="empty">Tape au moins deux lettres : un mood, un artiste ou un titre.</p>';
  const ms: number[] = [], ts: { t: Track; i: number }[] = [];
  items.forEach((m, i) => {
    if ((m.name + ' ' + m.desc + ' ' + (m.tags || []).join(' ')).toLowerCase().indexOf(q) >= 0) ms.push(i);
    (m.tracks || []).forEach((t) => { if (ts.length < 40 && (t.title + ' ' + t.artist).toLowerCase().indexOf(q) >= 0) ts.push({ t, i }); });
  });
  let h = '';
  if (ms.length) {
    h += '<div class="res-h">Moods</div>' + ms.map((i) => '<button type="button" class="mrow" data-open="' + i + '"><canvas data-cover="' + i + '"></canvas><span><b>' + code(i) + ' · ' +
      esc(items[i].name) + '</b><span>' + ROW_NAMES[Math.floor(i / RS)] + '</span></span></button>').join('');
  }
  if (ts.length) {
    h += '<div class="res-h">Titres</div><ol class="tl">' + ts.map((o) => '<li><span class="n">' + code(o.i) + '</span><span class="x"><b>' + esc(o.t.title) + '</b><span>' + esc(o.t.artist) +
      ' · ' + esc(items[o.i].name) + '</span></span><a href="' + esc(link(o.t)) + '" target="_blank" rel="noopener" aria-label="Écouter ' + esc(o.t.title) + '">' + PLAY_ICON + '</a></li>').join('') + '</ol>';
  }
  return h || '<p class="empty">Rien trouvé pour « ' + esc(st.q) + ' ».</p>';
}

/* ---------- Surprise ---------- */

/** Tire un titre au hasard parmi tous les moods. */
export function pickSurprise(): void {
  let k = Math.floor(Math.random() * totalTracks(items));
  for (let i = 0; i < items.length; i++) {
    const n = trackCount(items[i]);
    if (k < n) { st.sp = { i, n: k }; st.sel = i; st.row = Math.floor(i / RS); return; }
    k -= n;
  }
}

export function screenSurprise(): string {
  if (!st.sp) pickSurprise();
  const sp = st.sp!, m = items[sp.i], t = m.tracks[sp.n];
  return '<div class="sp"><div class="sp-card"><div class="hero"><canvas data-cover="' + sp.i + '"></canvas><span class="code">' + code(sp.i) + '</span></div>' +
    '<div class="sp-body"><div class="sp-from">Tiré de ' + code(sp.i) + ' · ' + esc(m.name) + '</div><div class="sp-title">' + esc(t.title) + '</div><div class="sp-artist">' + esc(t.artist) + '</div></div></div>' +
    '<div class="sp-actions"><a class="btn play wide" href="' + esc(link(t)) + '" target="_blank" rel="noopener">▶ Écouter dans Apple Music</a>' +
    '<button type="button" class="btn" data-again="1">⤮ Un autre</button><button type="button" class="btn" data-open="' + sp.i + '">Voir le mood</button></div>' +
    '<p class="sp-hint">Un morceau tiré au hasard parmi les ' + totalTracks(items) + '. L’interface prend le style de son mood' +
    (prefs.skin !== 'auto' ? ' (désactivé : interface fixée dans Style)' : '') + '.</p></div>';
}

/* ---------- Style ---------- */

export function screenStyle(): string {
  let h = '<div class="st-h">Interface</div><div class="skins" role="group" aria-label="Interface">';
  h += '<button type="button" class="skin" data-skin="auto" aria-pressed="' + (prefs.skin === 'auto') + '"><span class="sw"><i style="background:' + SW.veille[0] + '"></i><i style="background:' +
    SW.lounge[0] + '"></i><i style="background:' + SW.studio[2] + '"></i><i style="background:' + SW.club[2] + '"></i><i style="background:' + SW.overdrive[2] + '"></i></span><span class="nm">Auto · suit le mood</span></button>';
  (Object.keys(SKINS) as Skin[]).forEach((k) => {
    h += '<button type="button" class="skin" data-skin="' + k + '" aria-pressed="' + (prefs.skin === k) + '"><span class="sw"><i style="background:' + SW[k][0] + '"></i><i style="background:' + SW[k][1] +
      ';flex:.5"></i><i style="background:' + SW[k][2] + ';flex:.5"></i></span><span class="nm">' + SKINS[k] + '</span></button>';
  });
  h += '</div><div class="st-h">Affichage</div><div class="toggle"><span id="anim-l">Oscilloscope animé</span><button type="button" class="sw-btn" role="switch" aria-labelledby="anim-l" aria-checked="' +
    prefs.anim + '" data-anim="1"></button></div><p class="st-note">Tes choix restent enregistrés sur cet appareil.</p>';
  return h;
}

/* ---------- MoodMix ---------- */

export function screenMix(): string {
  return '<div class="mx-wrap">' + mxHtml(mxs, { items, RS, saveLabel: 'Garder ce mix', recent: mxs.step === 'event' ? mxRecent() : null }) + '</div>';
}
