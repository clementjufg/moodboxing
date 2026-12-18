import { items, LETTERS, ROW_SKINS, RS, reduceMotion } from '../core/constants';
import { esc, totalTracks, waveOf, waveY } from '../core/utils';

export type IntroExit = false | true | 'mix';

/**
 * Page d'accueil animée : les interfaces défilent, l'oscilloscope joue un mood
 * au hasard et les compteurs montent. Se ferme sur « Entrer », « MoodMix » ou « Surprise ».
 */
export function openIntro(host: HTMLElement, onClose: (exit: IntroExit) => void, opts: { surprise?: boolean; mix?: boolean } = {}): void {
  const red = reduceMotion();
  const tot = totalTracks(items);
  const tick = items.map((m) => esc(m.name)).join('<i>✦</i>');
  const ov = document.createElement('div');
  ov.className = 'intro-ov';
  ov.setAttribute('role', 'dialog');
  ov.setAttribute('aria-modal', 'true');
  ov.setAttribute('aria-labelledby', 'i-title');
  ov.innerHTML = '<div class="intro-card">' +
    '<button type="button" class="i-x" data-i-close aria-label="Fermer la présentation">×</button>' +
    '<div class="i-kicker">Mood Box · le jukebox à humeurs</div>' +
    '<h2 class="i-title" id="i-title">Une humeur, une playlist.</h2>' +
    '<p class="i-sub"><b id="i-n1">0</b> moods · <b id="i-n2">0</b> titres · <b>' + ROW_SKINS.length + '</b> ambiances</p>' +
    '<div class="i-scope" aria-hidden="true"><div class="i-lab"><span id="i-code">A1</span><span id="i-mood"></span></div><canvas id="i-cv"></canvas></div>' +
    '<div class="i-rows" aria-hidden="true">' + ROW_SKINS.map((_, r) => '<span data-r="' + r + '">' + LETTERS[r] + '</span>').join('') + '</div>' +
    '<ol class="i-steps">' +
    '<li data-s="0"><span class="num">1</span><span><b>Choisis un univers</b><small>10 univers, chacun avec son look.</small></span></li>' +
    '<li data-s="1"><span class="num">2</span><span><b>Choisis ton mood</b><small>Des moods de 100 titres triés à la main.</small></span></li>' +
    '<li data-s="3"><span class="num">3</span><span><b>Lance la musique</b><small>Chaque titre s’ouvre dans Apple Music.</small></span></li>' +
    '</ol>' +
    '<div class="i-ticker" aria-hidden="true"><div>' + tick + '<i>✦</i>' + tick + '<i>✦</i></div></div>' +
    '<div class="i-cta"><button type="button" class="btn play" data-i-close>Entrer dans la Mood Box</button>' +
    (opts.mix ? '<button type="button" class="btn" data-i-mix>Créer un MoodMix</button>' : '') +
    (opts.surprise ? '<button type="button" class="btn ghost" data-i-surprise>⤮ Surprise</button>' : '') + '</div>' +
    '</div>';
  host.appendChild(ov);

  const cv = ov.querySelector('#i-cv') as HTMLCanvasElement;
  const g = cv.getContext('2d') as CanvasRenderingContext2D;
  let k = 0, step = 0, timer = 0, raf = 0, ink = '#ff6a33', mood = items[0];
  const t0 = performance.now();

  const size = () => { const d = devicePixelRatio || 1; cv.width = cv.clientWidth * d; cv.height = cv.clientHeight * d; g.setTransform(d, 0, 0, d, 0, 0); };
  const setSkin = () => {
    document.documentElement.setAttribute('data-skin', ROW_SKINS[k]);
    const idx = k * RS + Math.floor(Math.random() * RS);
    mood = items[idx] || items[0];
    (ov.querySelector('#i-code') as HTMLElement).textContent = LETTERS[k] + (idx % RS + 1);
    (ov.querySelector('#i-mood') as HTMLElement).textContent = mood.name;
    ov.querySelectorAll('.i-rows span').forEach((s) => s.classList.toggle('on', +(s.getAttribute('data-r') ?? -1) === k));
    ov.querySelectorAll('.i-steps li').forEach((li, i) => li.classList.toggle('on', i === step));
    requestAnimationFrame(() => { ink = getComputedStyle(document.documentElement).getPropertyValue('--lcd-ink').trim() || ink; });
  };
  const draw = (ts: number) => {
    const W = cv.clientWidth, H = cv.clientHeight, t = (ts - t0) / 1000;
    if (!W) return;
    g.globalCompositeOperation = 'destination-out';
    g.fillStyle = 'rgba(0,0,0,' + (red ? 1 : 0.3) + ')';
    g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'source-over';
    const w = waveOf(mood), e = mood.energy || 3, amp = H * 0.3 * (0.7 + e * 0.06), cyc = 2 + e, spd = 0.08 + e * e * 0.06;
    g.strokeStyle = ink; g.lineWidth = 2; g.shadowColor = ink; g.shadowBlur = 8;
    g.beginPath();
    if (w === 'lissajous') {
      for (let i = 0; i <= 360; i++) {
        const s = (i / 360) * Math.PI * 2, x = W / 2 + Math.sin(3 * s + t * 0.8) * W * 0.32, y = H * 0.58 + Math.sin(2 * s) * H * 0.3;
        if (i) g.lineTo(x, y); else g.moveTo(x, y);
      }
    } else {
      for (let x = 0; x <= W; x += 2) {
        const y = H * 0.58 - waveY(w, (x / W) * cyc - t * spd, t) * amp;
        if (x) g.lineTo(x, y); else g.moveTo(x, y);
      }
    }
    g.stroke();
    g.shadowBlur = 0;
    if (!red) raf = requestAnimationFrame(draw);
  };
  const count = (sel: string, to: number, ms: number) => {
    const el = ov.querySelector(sel) as HTMLElement, s0 = performance.now();
    const f = (n: number) => {
      const p = Math.min(1, (n - s0) / ms);
      el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))).toLocaleString('fr-FR');
      if (p < 1 && !red) requestAnimationFrame(f); else el.textContent = to.toLocaleString('fr-FR');
    };
    f(s0);
  };

  size();
  setSkin();
  count('#i-n1', items.length, 900);
  count('#i-n2', tot, 1600);
  if (red) draw(performance.now());
  else {
    raf = requestAnimationFrame(draw);
    timer = window.setInterval(() => { k = (k + 1) % ROW_SKINS.length; step = (step + 1) % 3; setSkin(); }, 2600);
  }

  const kd = (e: KeyboardEvent) => { if (e.key === 'Escape') close(false); };
  function close(exit: IntroExit) {
    clearInterval(timer);
    cancelAnimationFrame(raf);
    ov.remove();
    document.removeEventListener('keydown', kd);
    onClose(exit);
  }
  document.addEventListener('keydown', kd);
  ov.addEventListener('click', (e) => {
    const t = e.target as Element;
    if (t.closest('[data-i-close]')) close(false);
    else if (t.closest('[data-i-surprise]')) close(true);
    else if (t.closest('[data-i-mix]')) close('mix');
    else if (t === ov) close(false);
  });
  setTimeout(() => (ov.querySelector('.btn.play') as HTMLElement | null)?.focus(), 60);
}
