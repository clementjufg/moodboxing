import type { Tab } from './core/types';
import { items, ROW_SKINS, RS, reduceMotion, type Skin } from './core/constants';
import { loadPrefs, prefs, savePrefs, st, type Snapshot } from './core/state';
import { $, code } from './core/utils';
import { drawCovers } from './ui/covers';
import { openIntro, type IntroExit } from './ui/intro';
import { frame, initScope, readScope, resizeScope, scopeTarget } from './ui/scope';
import {
  filteredTracks, pickSurprise, screenMix, screenMoods, screenPlaylist, screenSearch, screenStyle, screenSurprise, searchHtml, tracksHtml,
} from './ui/screens';
import { mxAfter, mxClick, mxGenerate, mxRestore, mxs, mxSave, mxText } from './moodmix/ui';

/* ---------- Interface ---------- */

/** Interface active : choisie dans Style, sinon celle de l'univers affiché. */
function skinFor(): Skin {
  if (prefs.skin !== 'auto') return prefs.skin;
  if (st.tab === 'mix' && mxs.step === 'result' && mxs.res) return ROW_SKINS[Math.floor(mxs.res.dom / RS)];
  return ROW_SKINS[st.tab === 'moods' ? st.row : Math.floor(st.sel / RS)];
}

function applySkin(): void {
  const s = skinFor();
  if (document.documentElement.getAttribute('data-skin') !== s) {
    document.documentElement.setAttribute('data-skin', s);
    requestAnimationFrame(() => { readScope(); drawCovers(); });
  }
}

/** Écran LCD du haut : code, nom et tempo du mood (ou du MoodMix). */
function renderTop(): void {
  $('cnt').textContent = items.length + ' moods';
  if (st.tab === 'mix') {
    const done = mxs.step === 'result' && mxs.res;
    $('lcode').textContent = 'MIX';
    $('lname').textContent = done ? mxs.res!.label : 'MoodMix';
    $('lbpm').textContent = mxs.step === 'result' ? '100 titres' : '';
    scopeTarget(items[done ? mxs.res!.dom : st.sel], false);
    return;
  }
  const m = items[st.sel], sp = st.tab === 'surprise' ? st.sp : null;
  $('lcode').textContent = code(st.sel);
  $('lname').textContent = sp ? m.tracks[sp.n].title : m.name;
  $('lbpm').textContent = sp ? m.tracks[sp.n].artist : m.bpm ? m.bpm + ' BPM' : '';
  scopeTarget(m);
}

function renderTabs(): void {
  document.querySelectorAll('[data-tab]').forEach((b) => {
    if (b.getAttribute('data-tab') === st.tab) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  });
}

const SCREENS: Record<Tab, () => string> = {
  moods: screenMoods, playlist: screenPlaylist, mix: screenMix, search: screenSearch, surprise: screenSurprise, style: screenStyle,
};

export function render(scrollTo = 0, anim?: 'in' | 'back'): void {
  if (st.tab === 'surprise' && !st.sp) pickSurprise();
  applySkin();
  renderTop();
  renderTabs();
  const sc = $('screen');
  sc.innerHTML = SCREENS[st.tab]();
  sc.scrollTop = scrollTo;
  sc.classList.remove('slide-in', 'slide-back');
  if (anim) { void sc.offsetWidth; sc.classList.add(anim === 'in' ? 'slide-in' : 'slide-back'); }

  // Garde l'univers actif visible dans la barre d'univers.
  const rw = sc.querySelector<HTMLElement>('.rows'), on = rw?.querySelector<HTMLElement>('[aria-pressed="true"]');
  if (rw && on) rw.scrollLeft = Math.max(0, on.offsetLeft - rw.offsetLeft - 14);

  $('tq')?.addEventListener('input', (e) => { st.tq = (e.target as HTMLInputElement).value; $('tl').innerHTML = tracksHtml(filteredTracks()); });
  $('sq')?.addEventListener('input', (e) => { st.q = (e.target as HTMLInputElement).value; $('sres').innerHTML = searchHtml(); requestAnimationFrame(drawCovers); });
  requestAnimationFrame(drawCovers);
  if (st.tab === 'mix') requestAnimationFrame(() => mxAfter(sc, mxs, '--accent'));
}

/* ---------- Navigation ---------- */

function snap(): Snapshot {
  return { tab: st.tab, row: st.row, sel: st.sel, q: st.q, tq: st.tq, sp: st.sp, scroll: $('screen').scrollTop };
}

/** Mémorise le dernier écran pour le retrouver à la prochaine ouverture. */
function remember(): void {
  prefs.last = { tab: st.tab === 'mix' || st.tab === 'surprise' ? 'moods' : st.tab, row: st.row, sel: st.sel };
  savePrefs();
}

function openMood(i: number): void {
  st.hist.push(snap());
  if (st.hist.length > 20) st.hist.shift();
  st.sel = i;
  st.row = Math.floor(i / RS);
  st.tq = '';
  st.tab = 'playlist';
  prefs.recent = [i].concat((prefs.recent || []).filter((x) => x !== i)).slice(0, 8);
  remember();
  render(0, 'in');
}

function goBack(): void {
  const p = st.hist.pop();
  if (!p) { st.tab = 'moods'; st.row = Math.floor(st.sel / RS); render(0, 'back'); return; }
  Object.assign(st, { tab: p.tab, row: p.row, sel: p.sel, q: p.q, tq: p.tq, sp: p.sp });
  render(p.scroll, 'back');
}

function introClose(exit: IntroExit): void {
  document.documentElement.removeAttribute('data-skin');
  if (exit === 'mix') st.tab = 'mix';
  else if (exit) { st.sp = null; st.tab = 'surprise'; }
  render();
  readScope();
}

function startMixGeneration(): void {
  render();
  setTimeout(() => {
    if (st.tab !== 'mix') return;
    mxGenerate(mxs, items, RS);
    render();
  }, reduceMotion() ? 150 : 1200);
}

const MX_SEL = '[data-mx-ev],[data-mx-ans],[data-mx-back],[data-mx-edit],[data-mx-next],[data-mx-prev],[data-mx-go],[data-mx-regen],[data-mx-copy],[data-mx-save],[data-mx-recent]';

function onMixClick(mb: Element): void {
  const a = mxClick(mxs, mb), note = document.getElementById('mx-note');
  const say = (s: string) => { if (note) note.textContent = s; };
  if (a === 'render') render();
  else if (a === 'gen') startMixGeneration();
  else if (a === 'copy') {
    navigator.clipboard?.writeText(mxText(mxs)).then(() => say('Liste copiée.'), () => say('Copie impossible ici.')) ?? say('Copie impossible ici.');
  } else if (a === 'save') say(mxSave(mxs) ? 'Mix gardé sur ce téléphone.' : 'Impossible d’enregistrer sur cet appareil.');
  else if (a === 'recent' && mxRestore(mxs, +(mb.getAttribute('data-mx-recent') ?? -1))) render();
}

function onClick(e: MouseEvent): void {
  const target = e.target as Element;
  if (target.closest('[data-intro]')) { openIntro($('app'), introClose, { surprise: true, mix: true }); return; }
  if (st.tab === 'mix') {
    const mb = target.closest(MX_SEL);
    if (mb) { onMixClick(mb); return; }
  }
  const t = target.closest('[data-back],[data-tab],[data-row],[data-open],[data-again],[data-skin],[data-anim]');
  if (!t) return;
  if (t.hasAttribute('data-back')) { goBack(); return; }
  if (t.hasAttribute('data-again')) { st.sp = null; render(); return; }
  if (t.hasAttribute('data-skin')) { prefs.skin = t.getAttribute('data-skin') as Skin | 'auto'; savePrefs(); render(); return; }
  if (t.hasAttribute('data-anim')) { prefs.anim = !prefs.anim; savePrefs(); if (!prefs.anim) frame(1.5, true); render(); return; }
  if (t.hasAttribute('data-row')) {
    st.row = +(t.getAttribute('data-row') ?? 0);
    st.sel = st.row * RS;
    remember();
    render($('screen').scrollTop);
    return;
  }
  if (t.hasAttribute('data-open')) { openMood(+(t.getAttribute('data-open') ?? 0)); return; }

  const tab = t.getAttribute('data-tab') as Tab, inTabBar = !!t.closest('.tabbar');
  if (inTabBar && tab === st.tab && tab !== 'surprise') {
    // Retouche l'onglet actif : retour en arrière ou remontée en haut.
    if (st.hist.length && tab === 'playlist') { goBack(); return; }
    $('screen').scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }
  st.hist = [];
  if (tab === 'surprise') { st.sp = null; st.tab = 'surprise'; render(); return; }
  st.tab = tab;
  remember();
  render();
}

/** Balayage depuis le bord gauche = retour (comme sur iOS). */
function bindSwipeBack(app: HTMLElement): void {
  let sx: number | null = null, sy = 0;
  app.addEventListener('touchstart', (e) => {
    const r = app.getBoundingClientRect(), t = e.touches[0];
    sx = t.clientX - r.left < 28 && st.tab === 'playlist' ? t.clientX : null;
    sy = t.clientY;
  }, { passive: true });
  app.addEventListener('touchend', (e) => {
    if (sx === null) return;
    const t = e.changedTouches[0];
    if (t.clientX - sx > 70 && Math.abs(t.clientY - sy) < 60) goBack();
    sx = null;
  }, { passive: true });
}

function clock(): void {
  const d = new Date();
  $('clock').textContent = d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0');
}

/* ---------- Démarrage ---------- */

export function start(): void {
  loadPrefs();
  clock();
  setInterval(clock, 30000);
  if (prefs.last) {
    st.row = prefs.last.row;
    st.sel = prefs.last.sel;
    st.tab = prefs.last.tab === 'playlist' ? 'moods' : prefs.last.tab;
  }
  document.addEventListener('click', onClick);
  bindSwipeBack($('app'));
  initScope(items[st.sel]);
  render();
  readScope();
  openIntro($('app'), introClose, { surprise: true, mix: true });
  addEventListener('resize', () => { resizeScope(); drawCovers(); });
  document.fonts?.ready.then(drawCovers);
}
