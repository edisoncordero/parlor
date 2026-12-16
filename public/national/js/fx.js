// National Level 2.0 — feedback engine for right / wrong answers.
// Particles (3D-flipping confetti + sparks + fireworks), shockwaves, edge glows,
// XP that flies to the header, combo slams, shattering streaks, synthesized sound
// and haptics. Everything degrades to color + icon + text under reduced motion.
export const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;

const COLORS = ['#f3c46b', '#ffdf9e', '#ffffff', '#7b5cff', '#2ee68c', '#5fe3ff'];
let cv, cx, parts = [], raf = 0;

function canvas() {
  if (cv) return;
  cv = document.createElement('canvas'); cv.className = 'fxc'; document.body.append(cv);
  cx = cv.getContext('2d');
  const fit = () => { const d = Math.min(devicePixelRatio, 2); cv.width = innerWidth * d; cv.height = innerHeight * d; cx.setTransform(d, 0, 0, d, 0, 0); };
  fit(); addEventListener('resize', fit);
}
function run() {
  if (raf) return;
  let last = performance.now();
  const step = (now) => {
    const dt = Math.min(0.033, (now - last) / 1000); last = now;
    cx.clearRect(0, 0, innerWidth, innerHeight);
    parts = parts.filter((p) => (p.life -= dt) > 0);
    for (const p of parts) {
      p.vx *= p.drag; p.vy = p.vy * p.drag + p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; p.flip += p.vf * dt;
      const a = Math.min(1, p.life / p.fade);
      cx.save(); cx.globalAlpha = a; cx.translate(p.x, p.y); cx.rotate(p.rot);
      if (p.kind === 'spark') {
        cx.globalCompositeOperation = 'lighter';
        cx.strokeStyle = p.c; cx.lineWidth = p.s; cx.lineCap = 'round';
        cx.beginPath(); cx.moveTo(0, 0); cx.lineTo(-p.vx * 0.04, -p.vy * 0.04); cx.stroke();
      } else if (p.kind === 'ring') {
        cx.strokeStyle = p.c; cx.lineWidth = 2; cx.beginPath(); cx.arc(0, 0, p.s * (1 - p.life / p.max) * 60 + 2, 0, 7); cx.stroke();
      } else {
        // 3D flip: scale one axis by cos(flip) and shade the back face
        const k = Math.cos(p.flip);
        cx.scale(1, k);
        cx.fillStyle = k > 0 ? p.c : shade(p.c);
        if (p.kind === 'ribbon') cx.fillRect(-p.s * 0.25, -p.s, p.s * 0.5, p.s * 2);
        else if (p.kind === 'circle') { cx.beginPath(); cx.arc(0, 0, p.s * 0.55, 0, 7); cx.fill(); }
        else cx.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * 0.66);
      }
      cx.restore();
    }
    raf = parts.length ? requestAnimationFrame(step) : 0;
    if (!raf) cx.clearRect(0, 0, innerWidth, innerHeight);
  };
  raf = requestAnimationFrame(step);
}
function shade(hex) { const n = parseInt(hex.slice(1), 16); const f = 0.55; return `rgb(${((n >> 16) & 255) * f | 0},${((n >> 8) & 255) * f | 0},${(n & 255) * f | 0})`; }

/** Confetti + sparks from a point. power scales with the combo. */
export function burst(x, y, { count = 70, power = 1, colors = COLORS, spread = Math.PI * 2, dir = -Math.PI / 2 } = {}) {
  if (REDUCED) return;
  canvas();
  const kinds = ['rect', 'rect', 'ribbon', 'circle'];
  for (let i = 0; i < count * power; i++) {
    const a = dir + (Math.random() - 0.5) * spread, sp = (260 + Math.random() * 520) * (0.7 + power * 0.3);
    const life = 1.4 + Math.random() * 1.2;
    parts.push({ kind: kinds[i % 4], x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 900, drag: 0.985, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 14, flip: Math.random() * 6, vf: 6 + Math.random() * 10, s: 6 + Math.random() * 7, c: colors[(Math.random() * colors.length) | 0], life, fade: 0.5 });
  }
  for (let i = 0; i < 26 * power; i++) {
    const a = Math.random() * Math.PI * 2, sp = 300 + Math.random() * 700;
    parts.push({ kind: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 300, drag: 0.93, rot: 0, vr: 0, flip: 0, vf: 0, s: 2 + Math.random() * 2, c: '#ffe8b0', life: 0.5 + Math.random() * 0.3, fade: 0.3 });
  }
  run();
}

/** Multi-shell fireworks for a passed knowledge check. */
export function fireworks(shells = 6) {
  if (REDUCED) return;
  canvas();
  for (let s = 0; s < shells; s++) {
    setTimeout(() => {
      const x = innerWidth * (0.15 + Math.random() * 0.7), y = innerHeight * (0.15 + Math.random() * 0.35);
      const col = COLORS[s % COLORS.length];
      for (let i = 0; i < 90; i++) {
        const a = (i / 90) * Math.PI * 2, sp = 220 + Math.random() * 120;
        parts.push({ kind: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 160, drag: 0.975, rot: 0, vr: 0, flip: 0, vf: 0, s: 2.2, c: col, life: 1.2 + Math.random() * 0.5, fade: 0.6 });
      }
      sound.pop();
      run();
    }, s * 280);
  }
}

/** Gold rain from the top of the screen (results screen). */
export function rain(n = 120) {
  if (REDUCED) return;
  canvas();
  for (let i = 0; i < n; i++) parts.push({ kind: i % 3 ? 'rect' : 'ribbon', x: Math.random() * innerWidth, y: -20 - Math.random() * 300, vx: (Math.random() - 0.5) * 60, vy: 120 + Math.random() * 200, g: 60, drag: 0.995, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 6, flip: Math.random() * 6, vf: 4 + Math.random() * 6, s: 6 + Math.random() * 6, c: COLORS[i % 3], life: 4, fade: 1 });
  run();
}

export function shockwave(el, color = 'var(--good)') {
  if (REDUCED || !el) return;
  const r = el.getBoundingClientRect();
  for (let i = 0; i < 2; i++) {
    const s = document.createElement('div'); s.className = 'shock';
    const d = Math.max(r.width, r.height) * (1.5 + i * 0.6);
    Object.assign(s.style, { left: r.left + r.width / 2 + 'px', top: r.top + r.height / 2 + 'px', width: d + 'px', height: d + 'px', animationDelay: i * 0.12 + 's' });
    s.style.setProperty('--c', color);
    document.body.append(s); setTimeout(() => s.remove(), 1200);
  }
}

export function edge(kind) {
  const e = document.createElement('div'); e.className = `edge ${kind}`; document.body.append(e); setTimeout(() => e.remove(), 900);
}

export function slam(text, kind = 'good') {
  if (REDUCED) return;
  const s = document.createElement('div'); s.className = `slam ${kind}`; s.textContent = text; document.body.append(s); setTimeout(() => s.remove(), 1150);
}

/** "+15 XP" flies along a curve into the header XP pill, which pulses and counts up. */
export function flyXP(fromEl, amount, onLand) {
  const target = document.querySelector('[data-xp]');
  const f = fromEl.getBoundingClientRect();
  if (REDUCED || !target) { onLand?.(); return; }
  const t = target.getBoundingClientRect();
  const chip = document.createElement('div'); chip.className = 'xpfly'; chip.textContent = `+${amount} XP`;
  document.body.append(chip);
  const x0 = f.left + f.width * 0.7, y0 = f.top + f.height / 2, x1 = t.left + t.width / 2 - 30, y1 = t.top + t.height / 2 - 14;
  const cxp = (x0 + x1) / 2 + 120, cyp = Math.min(y0, y1) - 160;
  chip.animate([...Array(21)].map((_, i) => {
    const k = i / 20, u = 1 - k;
    const x = u * u * x0 + 2 * u * k * cxp + k * k * x1, y = u * u * y0 + 2 * u * k * cyp + k * k * y1;
    return { transform: `translate(${x}px,${y}px) scale(${1 + Math.sin(k * Math.PI) * 0.35 - k * 0.3})`, opacity: k > 0.92 ? 0 : 1 };
  }), { duration: 900, easing: 'cubic-bezier(.5,0,.3,1)' }).onfinish = () => {
    chip.remove(); target.classList.remove('bump'); void target.offsetWidth; target.classList.add('bump'); onLand?.();
  };
}

/** Streak breaks into shards that fall with gravity. */
export function shatter(el) {
  if (REDUCED || !el) return;
  const r = el.getBoundingClientRect();
  for (let i = 0; i < 18; i++) {
    const s = document.createElement('div'); s.className = 'shard';
    const x = r.left + Math.random() * r.width, y = r.top + Math.random() * r.height;
    s.style.left = x + 'px'; s.style.top = y + 'px';
    document.body.append(s);
    const dx = (Math.random() - 0.5) * 220, rot = (Math.random() - 0.5) * 720;
    s.animate([{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: `translate(${dx}px,${-60 - Math.random() * 60}px) rotate(${rot / 3}deg)`, opacity: 1, offset: 0.3 }, { transform: `translate(${dx * 1.4}px,${260 + Math.random() * 160}px) rotate(${rot}deg)`, opacity: 0 }], { duration: 1100 + Math.random() * 400, easing: 'cubic-bezier(.3,.1,.6,1)' }).onfinish = () => s.remove();
  }
}

export function countUp(el, to, ms = 900) {
  const from = Number(el.dataset.v || 0); el.dataset.v = to;
  if (REDUCED) { el.textContent = to.toLocaleString(); return; }
  const t0 = performance.now();
  const step = (now) => { const k = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - k, 3); el.textContent = Math.round(from + (to - from) * e).toLocaleString(); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}

export function haptic(p) { try { navigator.vibrate?.(p); } catch {} }

// ---------------------------------------------------------------- sound
let ac = null, muted = false;
try { muted = localStorage.getItem('nl.mute') === '1'; } catch {}
const ctx = () => { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } } if (ac.state === 'suspended') ac.resume(); return ac; };
function tone(f, t0, dur, { type = 'sine', vol = 0.18, slide = 0, attack = 0.005 } = {}) {
  const a = ctx(); if (!a || muted) return;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(f, a.currentTime + t0);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), a.currentTime + t0 + dur);
  g.gain.setValueAtTime(0, a.currentTime + t0); g.gain.linearRampToValueAtTime(vol, a.currentTime + t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + t0 + dur);
  o.connect(g).connect(a.destination); o.start(a.currentTime + t0); o.stop(a.currentTime + t0 + dur + 0.05);
}
function noise(t0, dur, vol = 0.2, freq = 600) {
  const a = ctx(); if (!a || muted) return;
  const b = a.createBuffer(1, a.sampleRate * dur, a.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  f.type = 'lowpass'; f.frequency.value = freq; g.gain.value = vol;
  s.buffer = b; s.connect(f).connect(g).connect(a.destination); s.start(a.currentTime + t0);
}
export const sound = {
  get muted() { return muted; },
  toggle() { muted = !muted; try { localStorage.setItem('nl.mute', muted ? '1' : '0'); } catch {} return muted; },
  correct(combo = 1) {
    const up = Math.min(combo - 1, 6) * 2; // each combo step lifts the chord a whole tone
    const r = (n) => 440 * Math.pow(2, (n + up) / 12);
    [0, 4, 7, 12].forEach((n, i) => tone(r(n + 3), i * 0.06, 0.32, { type: 'triangle', vol: 0.16 }));
    tone(r(27), 0.22, 0.5, { type: 'sine', vol: 0.06 }); // shimmer
    noise(0, 0.08, 0.06, 4000);
  },
  wrong() { tone(196, 0, 0.32, { type: 'sawtooth', vol: 0.09, slide: -90 }); tone(185, 0.02, 0.34, { type: 'square', vol: 0.05, slide: -80 }); noise(0, 0.18, 0.22, 380); },
  streak() { [0, 5, 9, 12, 16].forEach((n, i) => tone(523 * Math.pow(2, n / 12), i * 0.045, 0.2, { type: 'square', vol: 0.05 })); },
  shatter() { noise(0, 0.35, 0.18, 2500); tone(880, 0, 0.25, { type: 'triangle', vol: 0.05, slide: -600 }); },
  pop() { noise(0, 0.25, 0.12, 1800); tone(1200 + Math.random() * 600, 0, 0.3, { vol: 0.03, slide: -500 }); },
  tick() { tone(1400, 0, 0.04, { type: 'square', vol: 0.025 }); },
  pass() { [0, 4, 7, 12, 16, 19, 24].forEach((n, i) => tone(392 * Math.pow(2, n / 12), i * 0.09, 0.6, { type: 'triangle', vol: 0.12 })); },
  fail() { [7, 4, 0].forEach((n, i) => tone(330 * Math.pow(2, n / 12), i * 0.16, 0.4, { type: 'sine', vol: 0.1 })); },
};

// ---------------------------------------------------------------- trainer reaction
const WIN = ["That's it — championship rep.", 'Clean answer. Run it on the floor.', 'Boom. Locked in.', "That's the standard."];
const MISS = ['Hmm… not quite. Rewatch that part.', 'Close, but that one slipped.', "Hold up — that's off.", 'Missed it. Study that step.'];
const HOT = ['Now you\'re selling.', 'On fire. Keep stacking.', 'That\'s National Level.'];
let rEl, rTimer;
export function react(correct, combo = 0) {
  if (!rEl) {
    rEl = document.createElement('div'); rEl.className = 'react'; rEl.setAttribute('aria-live', 'polite');
    rEl.innerHTML = '<div class="bub"><small>Edison</small><span></span></div><div class="face"><img src="media/edison.jpg" alt=""><div class="badge2"></div></div>';
    document.body.append(rEl);
  }
  const pool = correct ? (combo >= 3 ? HOT : WIN) : MISS;
  rEl.querySelector('span').textContent = pool[(Math.random() * pool.length) | 0];
  rEl.querySelector('.badge2').innerHTML = correct
    ? '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5 10 17 19 7"/></svg>'
    : '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>';
  rEl.classList.toggle('bad', !correct);
  rEl.classList.remove('show'); void rEl.offsetWidth; rEl.classList.add('show');
  clearTimeout(rTimer); rTimer = setTimeout(() => rEl.classList.remove('show'), 2300);
}
export function hideReact() { rEl?.classList.remove('show'); }
