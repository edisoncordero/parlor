// National Level highlight reels: deterministic canvas animations.
// render(id, t) draws frame t (seconds) of a reel onto #c (1280x720).
// Loaded by render.mjs inside headless Chromium; every frame is pure f(t),
// so the encoded MP4 is identical on every run.
(() => {
  const W = 1280, H = 720;
  const c = document.getElementById('c');
  const g = c.getContext('2d');
  const GOLD = '#f3c46b', GOLD2 = '#ffdf9e', VIO = '#7b5cff', CYAN = '#5fe3ff', INK = '#07061a';
  const F = (w, size, stretch = 125) => `${w} ${size}px "NL"`; // stretch applied via fontStretch
  const imgs = {};

  // seeded PRNG so particles are the same every frame
  const rng = (seed) => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const ease = (x) => 1 - Math.pow(1 - clamp(x), 3);
  const easeIO = (x) => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  const back = (x) => { x = clamp(x); const s = 1.7; return 1 + (s + 1) * Math.pow(x - 1, 3) + s * Math.pow(x - 1, 2); };
  const seg = (t, a, b) => clamp((t - a) / (b - a));

  function text(str, x, y, { size = 60, weight = 900, stretch = '125%', color = '#fff', align = 'left', alpha = 1, glow = 0, glowColor = GOLD, spacing = 0 } = {}) {
    g.save();
    g.globalAlpha *= alpha;
    g.font = `${weight} ${size}px "NL"`;
    g.fontStretch = stretch === '125%' ? 'ultra-expanded' : stretch;
    g.letterSpacing = spacing + 'px';
    g.textAlign = align; g.textBaseline = 'alphabetic';
    if (glow) { g.shadowColor = glowColor; g.shadowBlur = glow; }
    g.fillStyle = color;
    g.fillText(str, x, y);
    g.restore();
  }

  function chrome(y0, y1) {
    const gr = g.createLinearGradient(0, y0, 0, y1);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.45, '#d9dbe8'); gr.addColorStop(0.55, '#9aa0b8'); gr.addColorStop(1, '#f4f4ff');
    return gr;
  }
  function goldGrad(y0, y1) {
    const gr = g.createLinearGradient(0, y0, 0, y1);
    gr.addColorStop(0, GOLD2); gr.addColorStop(0.5, GOLD); gr.addColorStop(1, '#b8842f');
    return gr;
  }

  function vignette(strength = 0.75) {
    const gr = g.createRadialGradient(W * 0.6, H * 0.5, H * 0.2, W * 0.5, H * 0.5, W * 0.75);
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, `rgba(3,2,14,${strength})`);
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
  }
  // keep the left side calm and dark: the site's headline sits there
  function leftShade(a = 0.55) {
    const gr = g.createLinearGradient(0, 0, W * 0.55, 0);
    gr.addColorStop(0, `rgba(7,6,26,${a})`); gr.addColorStop(1, 'rgba(7,6,26,0)');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
  }
  function grain(t, amt = 0.05) {
    const r = rng(Math.floor(t * 30) + 7);
    g.save(); g.globalAlpha = amt;
    for (let i = 0; i < 900; i++) { g.fillStyle = r() > 0.5 ? '#fff' : '#000'; g.fillRect(r() * W, r() * H, 1.5, 1.5); }
    g.restore();
  }
  function bg(top = '#120c3a', bottom = INK) {
    const gr = g.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, top); gr.addColorStop(1, bottom);
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
  }
  function aurora(t, hueA = VIO, hueB = '#ff4fb8') {
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 3; i++) {
      const x = W * (0.55 + 0.25 * Math.sin(t * 0.35 + i * 2.1));
      const y = H * (0.3 + 0.15 * Math.cos(t * 0.27 + i));
      const r = 420 + 80 * Math.sin(t * 0.5 + i);
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, (i % 2 ? hueB : hueA) + '55'); gr.addColorStop(1, '#00000000');
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
    }
    g.restore();
  }
  // perspective grid floor (the "high tech" stage)
  function gridFloor(t, color = 'rgba(123,92,255,', horizon = 470, speed = 120) {
    g.save();
    g.beginPath(); g.rect(0, horizon, W, H - horizon); g.clip();
    const vx = W * 0.62;
    for (let i = -14; i <= 14; i++) {
      g.strokeStyle = color + '0.35)'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(vx, horizon); g.lineTo(vx + i * 160, H + 40); g.stroke();
    }
    const off = (t * speed) % 60;
    for (let k = 0; k < 14; k++) {
      const z = (k * 60 + off) / 840;
      const y = horizon + (H - horizon) * z * z;
      g.strokeStyle = color + (0.15 + 0.5 * z) + ')';
      g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke();
    }
    const fade = g.createLinearGradient(0, horizon, 0, horizon + 90);
    fade.addColorStop(0, 'rgba(7,6,26,1)'); fade.addColorStop(1, 'rgba(7,6,26,0)');
    g.fillStyle = fade; g.fillRect(0, horizon, W, 90);
    g.restore();
  }
  // light trails (long-exposure car lights, like the cover)
  function trails(t, y = 640, n = 7, colors = [GOLD, '#ff5a6e', CYAN]) {
    g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const col = colors[i % colors.length];
      const yy = y + i * 9 - n * 4;
      const head = ((t * (380 + i * 40) + i * 260) % (W + 900)) - 450;
      const gr = g.createLinearGradient(head - 420, 0, head, 0);
      gr.addColorStop(0, col + '00'); gr.addColorStop(1, col);
      g.strokeStyle = gr; g.lineWidth = 2.5 + (i % 3);
      g.shadowColor = col; g.shadowBlur = 14;
      g.beginPath();
      g.moveTo(head - 420, yy + Math.sin(i) * 6);
      g.quadraticCurveTo(head - 200, yy - 10 + i * 2, head, yy);
      g.stroke();
    }
    g.restore();
  }
  function confetti(t, seed = 3, n = 70, from = 0) {
    const r = rng(seed);
    g.save();
    for (let i = 0; i < n; i++) {
      const x0 = r() * W, spd = 60 + r() * 120, sway = r() * 40, rot0 = r() * 6, w = 6 + r() * 8, delay = r() * 3;
      const tt = t - from - delay; if (tt < 0) continue;
      const y = -20 + ((tt * spd) % (H + 60));
      const x = x0 + Math.sin(tt * 2 + i) * sway;
      const rot = rot0 + tt * (2 + r() * 3);
      g.translate(x, y); g.rotate(rot);
      g.fillStyle = r() > 0.3 ? GOLD : '#fff3d1';
      g.globalAlpha = 0.85;
      g.fillRect(-w / 2, -w / 5, w, (w / 2.5) * Math.abs(Math.cos(tt * 5 + i)));
      g.setTransform(1, 0, 0, 1, 0, 0);
    }
    g.restore();
  }
  function flare(x, y, s = 1, a = 1) {
    g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = a;
    const gr = g.createRadialGradient(x, y, 0, x, y, 260 * s);
    gr.addColorStop(0, 'rgba(255,236,190,0.9)'); gr.addColorStop(0.15, 'rgba(243,196,107,0.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(x - 300 * s, y - 300 * s, 600 * s, 600 * s);
    g.fillStyle = 'rgba(255,240,210,0.6)'; g.fillRect(x - 520 * s, y - 1, 1040 * s, 2);
    g.restore();
  }
  // lower-third chapter badge
  function badge(t, kicker, title, at = 0.6) {
    const p = ease(seg(t, at, at + 0.6));
    if (p <= 0) return;
    const x = W - 64, y = H - 70;
    g.save(); g.globalAlpha = p;
    g.font = `800 18px "NL"`; g.fontStretch = 'expanded';
    const kw = g.measureText(kicker).width + kicker.length * 3.4;
    g.font = `900 34px "NL"`; g.fontStretch = 'ultra-expanded';
    const tw = g.measureText(title).width;
    const bw = Math.max(kw, tw) + 56;
    const bx = x - bw + (1 - p) * 60;
    g.fillStyle = 'rgba(8,6,28,0.72)';
    roundRect(bx, y - 82, bw, 104, 14); g.fill();
    g.strokeStyle = 'rgba(243,196,107,0.55)'; g.lineWidth = 1.5; g.stroke();
    g.fillStyle = GOLD; g.fillRect(bx, y - 82, 5, 104);
    g.restore();
    text(kicker, bx + 28, y - 46, { size: 18, weight: 800, stretch: 'expanded', color: GOLD, alpha: p, spacing: 3 });
    text(title, bx + 28, y - 6, { size: 34, weight: 900, color: '#fff', alpha: p });
  }
  function roundRect(x, y, w, h, r) {
    g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }
  function fadeInOut(t, dur) {
    const a = Math.min(seg(t, 0, 0.35), 1 - seg(t, dur - 0.35, dur));
    if (a < 1) { g.fillStyle = `rgba(4,3,16,${1 - a})`; g.fillRect(0, 0, W, H); }
  }

  // ---------- Reel 1: champion ----------
  function champion(t, D) {
    const im = imgs.cover; // 1920x620
    const z = 1.0 + 0.09 * (t / D);
    const sh = im.height / z, sw = sh * W / H;
    const cx = im.width * (0.6 + 0.08 * t / D);
    const sx = Math.max(0, Math.min(im.width - sw, cx - sw / 2));
    g.drawImage(im, sx, (im.height - sh) / 2, sw, sh, 0, 0, W, H);
    g.fillStyle = 'rgba(10,6,40,0.25)'; g.fillRect(0, 0, W, H);
    leftShade(0.85);
    // spotlight beams
    g.save(); g.globalCompositeOperation = 'lighter';
    for (const [x, dir] of [[W * 0.98, -1], [W * 0.5, 1]]) {
      const a = 0.18 + 0.08 * Math.sin(t * 1.3 + x);
      const gr = g.createLinearGradient(x, 0, x + dir * 300, H);
      gr.addColorStop(0, `rgba(255,232,180,${a})`); gr.addColorStop(1, 'rgba(255,232,180,0)');
      g.fillStyle = gr;
      g.beginPath(); g.moveTo(x - 30, -10); g.lineTo(x + 30, -10);
      g.lineTo(x + dir * 300 + 220 + Math.sin(t) * 40, H); g.lineTo(x + dir * 300 - 220 + Math.sin(t) * 40, H); g.closePath(); g.fill();
    }
    g.restore();
    trails(t, 650);
    confetti(t, 11, 80);
    // light sweep across
    const sweepX = -400 + seg(t, 1.2, 3.2) * (W + 800);
    flare(sweepX, 220, 1.1, Math.sin(seg(t, 1.2, 3.2) * Math.PI));
    // trophy plate
    const p = back(seg(t, 2.6, 3.4));
    if (p > 0) {
      g.save(); g.translate(W - 150, 110); g.scale(p * 0.8, p * 0.8);
      text('1ST', 0, 18, { size: 92, color: goldGrad(-60, 20), align: 'center', glow: 30 });
      text('PLACE · 2026', 0, 58, { size: 22, weight: 800, stretch: 'expanded', color: '#fff', align: 'center', spacing: 4 });
      g.restore();
    }
    badge(t, 'KIA NATIONAL SKILLS THAT INSPIRE', 'Back-to-back podium', 4.0);
    vignette(0.5); grain(t, 0.035); fadeInOut(t, D);
  }

  // ---------- Reel 2: psychology ("No is the new yes") ----------
  function psychology(t, D) {
    bg('#1a0b3e', '#05040f'); aurora(t, '#6a3cff', '#ff3d8b'); gridFloor(t, 'rgba(255,79,184,', 500, 90);
    leftShade(0.7);
    const X = 820;
    const slam = (str, y, t0, opts) => {
      const p = seg(t, t0, t0 + 0.28);
      if (p <= 0) return;
      const s = 1 + (1 - back(p)) * 1.6;
      const shake = p < 1 ? 0 : Math.max(0, 1 - (t - t0 - 0.28) * 6) * Math.sin(t * 90) * 8;
      g.save(); g.translate(X + shake, y); g.scale(s, s);
      text(str, 0, 0, { ...opts, align: 'center', alpha: clamp(p * 2) });
      g.restore();
      // impact ring
      const rp = seg(t, t0 + 0.2, t0 + 0.9);
      if (rp > 0 && rp < 1) {
        g.save(); g.strokeStyle = `rgba(243,196,107,${1 - rp})`; g.lineWidth = 3 * (1 - rp) + 1;
        g.beginPath(); g.ellipse(X, y - opts.size * 0.35, 120 + rp * 420, 40 + rp * 140, 0, 0, Math.PI * 2); g.stroke(); g.restore();
      }
    };
    const phase2 = t > 3.6;
    if (!phase2) {
      slam('NO', 300, 0.4, { size: 210, color: chrome(-160, 0), glow: 20, glowColor: '#b49cff' });
      slam('IS THE NEW', 380, 1.0, { size: 46, weight: 800, color: '#fff' });
      slam('YES', 540, 1.5, { size: 180, color: goldGrad(-140, 0), glow: 40 });
    } else {
      const q = ease(seg(t, 3.6, 4.0));
      g.save(); g.globalAlpha = q;
      text('KILL THE', X, 290, { size: 64, weight: 800, color: '#fff', align: 'center' });
      text('“WHY”', X, 450, { size: 190, color: chrome(300, 450), align: 'center', glow: 18, glowColor: '#ff5a6e' });
      // strike through
      const sp = easeIO(seg(t, 4.4, 4.9));
      g.strokeStyle = '#ff4766'; g.lineWidth = 16; g.lineCap = 'round'; g.shadowColor = '#ff4766'; g.shadowBlur = 24;
      g.beginPath(); g.moveTo(X - 300, 400); g.lineTo(X - 300 + 600 * sp, 380); g.stroke();
      g.restore();
      const wp = ease(seg(t, 5.0, 5.5));
      text('ask “what” and “how”', X, 540, { size: 34, weight: 700, stretch: 'normal', color: GOLD, align: 'center', alpha: wp });
    }
    badge(t, 'COURSE · THE PSYCHOLOGY OF THE SALE', '7 lessons', 2.2);
    vignette(0.6); grain(t, 0.04); fadeInOut(t, D);
  }

  // ---------- Reel 3: Drive Wise (top-down car + sensors) ----------
  function carTop(x, y, s, t) {
    g.save(); g.translate(x, y); g.scale(s, s);
    // body glow
    g.shadowColor = CYAN; g.shadowBlur = 30;
    g.fillStyle = '#121433'; g.strokeStyle = '#8fefff'; g.lineWidth = 2.5;
    roundRect(-70, -150, 140, 300, 48); g.fill(); g.stroke();
    g.shadowBlur = 0;
    g.fillStyle = 'rgba(95,227,255,0.18)';
    roundRect(-55, -90, 110, 60, 16); g.fill(); // windshield
    roundRect(-55, 60, 110, 45, 14); g.fill(); // rear glass
    g.strokeStyle = 'rgba(143,239,255,0.5)'; g.lineWidth = 1.5;
    roundRect(-52, -25, 104, 80, 10); g.stroke(); // roof
    g.fillStyle = '#8fefff'; g.fillRect(-84, -62, 16, 10); g.fillRect(68, -62, 16, 10); // mirrors
    g.fillStyle = '#fff6c9'; g.fillRect(-58, -152, 30, 6); g.fillRect(28, -152, 30, 6); // headlights
    g.fillStyle = '#ff4766'; g.fillRect(-58, 146, 30, 6); g.fillRect(28, 146, 30, 6);
    g.restore();
  }
  function drivewise(t, D) {
    bg('#06132e', '#03040d'); aurora(t, '#1d6bff', '#22e0c0');
    leftShade(0.75);
    const cx = 860, cy = 360;
    // road
    g.save(); g.strokeStyle = 'rgba(255,255,255,0.25)'; g.setLineDash([40, 40]); g.lineDashOffset = -t * 260; g.lineWidth = 4;
    for (const dx of [-150, 150]) { g.beginPath(); g.moveTo(cx + dx, 0); g.lineTo(cx + dx, H); g.stroke(); }
    g.restore();
    g.save(); g.globalCompositeOperation = 'lighter';
    // The Bat: front radar cone
    const bp = seg(t, 0.5, 1.2);
    if (bp > 0) {
      const gr = g.createRadialGradient(cx, cy - 150, 0, cx, cy - 150, 330);
      gr.addColorStop(0, 'rgba(46,230,140,0.55)'); gr.addColorStop(1, 'rgba(46,230,140,0)');
      g.fillStyle = gr; g.globalAlpha = bp;
      g.beginPath(); g.moveTo(cx, cy - 150); g.arc(cx, cy - 150, 330, -Math.PI / 2 - 0.35, -Math.PI / 2 + 0.35); g.closePath(); g.fill();
      // sweep
      const a = -Math.PI / 2 + 0.33 * Math.sin(t * 3);
      g.strokeStyle = 'rgba(160,255,200,0.9)'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(cx, cy - 150); g.lineTo(cx + Math.cos(a) * 330, cy - 150 + Math.sin(a) * 330); g.stroke();
    }
    // The Ears: rear corner radars (blue)
    const ep = seg(t, 1.6, 2.3);
    if (ep > 0) {
      for (const sx of [-1, 1]) {
        for (let k = 0; k < 3; k++) {
          const r = ((t * 120 + k * 60) % 180) + 20;
          g.strokeStyle = `rgba(80,150,255,${ep * (1 - r / 200)})`; g.lineWidth = 3;
          g.beginPath(); g.arc(cx + sx * 70, cy + 130, r, sx > 0 ? -0.2 : Math.PI - 0.9, sx > 0 ? 0.9 : Math.PI + 0.2); g.stroke();
        }
      }
    }
    // The Whiskers: ultrasonic pulses (gold)
    const wp = seg(t, 2.8, 3.4);
    if (wp > 0) {
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2 + 0.5;
        const pulse = (t * 2 + i * 0.3) % 1;
        g.fillStyle = `rgba(243,196,107,${wp * (1 - pulse)})`;
        g.beginPath(); g.arc(cx + Math.cos(ang) * (110 + pulse * 70), cy + Math.sin(ang) * (175 + pulse * 70), 6, 0, Math.PI * 2); g.fill();
      }
    }
    // The Drone: surround view ring
    const dp = seg(t, 3.8, 4.4);
    if (dp > 0) {
      g.strokeStyle = `rgba(200,170,255,${dp * 0.8})`; g.lineWidth = 2; g.setLineDash([6, 10]); g.lineDashOffset = t * 40;
      g.beginPath(); g.ellipse(cx, cy, 200 + 6 * Math.sin(t * 4), 250, 0, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
    }
    g.restore();
    carTop(cx, cy, 1, t);
    // tier staircase
    const tiers = [['GREEN', '#2ee68c', 'standard on every Kia', 0.8], ['BLUE', '#4f8dff', 'most trims', 2.0], ['GOLD', GOLD, 'the highway suite', 3.2]];
    tiers.forEach(([name, col, sub, at], i) => {
      const p = back(seg(t, at, at + 0.5));
      if (p <= 0) return;
      const x = 1085, y = 470 - i * 92;
      g.save(); g.translate(x + (1 - p) * 80, y); g.globalAlpha = clamp(p);
      g.fillStyle = 'rgba(6,8,24,0.75)'; roundRect(-10, -48, 175, 70, 12); g.fill();
      g.strokeStyle = col; g.lineWidth = 2; g.stroke();
      g.fillStyle = col; g.beginPath(); g.arc(12, -14, 7, 0, Math.PI * 2); g.fill();
      g.restore();
      text(name, x + 28 + (1 - p) * 80, y - 6, { size: 24, color: col, alpha: clamp(p) });
      text(sub, x + 4 + (1 - p) * 80, y + 14, { size: 13, weight: 600, stretch: 'normal', color: '#cfd6ff', alpha: clamp(p) });
    });
    badge(t, 'CERTIFICATION · DRIVE WISE DECODED', '23 features. 3 tiers.', 4.6);
    vignette(0.6); grain(t, 0.035); fadeInOut(t, D);
  }

  // ---------- Reel 4: Feature. Function. Benefit. ----------
  function ffb(t, D) {
    bg('#170a33', '#05040f'); aurora(t, '#7b5cff', '#f3c46b');
    gridFloor(t, 'rgba(123,92,255,', 470, 200);
    leftShade(0.7);
    const nodes = [['FEATURE', 'Lane Following Assist', 640, 0.4], ['FUNCTION', 'keeps you centered', 880, 1.4], ['BENEFIT', '“a second set of eyes on I-95”', 1120, 2.4]];
    // energy line
    const lp = seg(t, 0.6, 2.6);
    g.save(); g.globalCompositeOperation = 'lighter';
    g.strokeStyle = 'rgba(243,196,107,0.25)'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(640, 300); g.lineTo(1120, 300); g.stroke();
    const head = 640 + 480 * easeIO(lp);
    const gr = g.createLinearGradient(head - 200, 0, head, 0); gr.addColorStop(0, 'rgba(243,196,107,0)'); gr.addColorStop(1, GOLD2);
    g.strokeStyle = gr; g.lineWidth = 6; g.shadowColor = GOLD; g.shadowBlur = 20;
    g.beginPath(); g.moveTo(Math.max(640, head - 200), 300); g.lineTo(head, 300); g.stroke();
    g.restore();
    nodes.forEach(([k, sub, x, at], i) => {
      const p = back(seg(t, at, at + 0.45));
      const lit = t > at + 0.1;
      g.save(); g.translate(x, 300); g.scale(Math.max(0.001, p), Math.max(0.001, p));
      g.fillStyle = lit ? (i === 2 ? GOLD : '#2a1d6b') : '#151032';
      g.shadowColor = i === 2 ? GOLD : VIO; g.shadowBlur = lit ? 40 : 0;
      g.beginPath(); g.arc(0, 0, 44, 0, Math.PI * 2); g.fill();
      g.shadowBlur = 0; g.strokeStyle = i === 2 ? '#fff3d1' : '#a894ff'; g.lineWidth = 3; g.stroke();
      text(String(i + 1), 0, 14, { size: 38, color: i === 2 ? INK : '#fff', align: 'center' });
      g.restore();
      text(k, x, 390, { size: 30, color: i === 2 ? GOLD : '#fff', align: 'center', alpha: clamp(p) });
      text(sub, x, 424, { size: 17, weight: 600, stretch: 'normal', color: '#d4cfff', align: 'center', alpha: clamp(p) });
    });
    const sp = ease(seg(t, 3.6, 4.2));
    if (sp > 0) {
      text('PRICE SHOWS UP', 880, 170, { size: 54, color: chrome(120, 175), align: 'center', alpha: sp });
      text('WHEN VALUE DOESN’T', 880, 225, { size: 42, color: goldGrad(185, 225), align: 'center', alpha: sp, glow: 20 });
    }
    badge(t, 'COURSE · FEATURE. FUNCTION. BENEFIT.', 'Make it land in their life', 4.6);
    vignette(0.55); grain(t, 0.04); fadeInOut(t, D);
  }

  // ---------- Reel 5: walkaround (SUV outline + 6 stops) ----------
  function suvPath() {
    g.beginPath();
    g.moveTo(-300, 40); g.lineTo(-300, -10); g.quadraticCurveTo(-296, -40, -260, -48);
    g.lineTo(-170, -60); g.lineTo(-110, -118); g.quadraticCurveTo(-96, -128, -70, -128);
    g.lineTo(170, -128); g.quadraticCurveTo(196, -128, 214, -110); g.lineTo(272, -56);
    g.quadraticCurveTo(300, -50, 304, -20); g.lineTo(306, 40); g.lineTo(240, 40);
    g.arc(190, 40, 50, 0, Math.PI, true); g.lineTo(-140, 40); g.arc(-190, 40, 50, 0, Math.PI, true); g.closePath();
  }
  function walkaround(t, D) {
    const im = imgs.skyline;
    const z = 1.05 + 0.05 * t / D;
    g.drawImage(im, (im.width - im.width / z) / 2, (im.height - im.height / z) / 2, im.width / z, im.height / z, 0, 0, W, H);
    g.fillStyle = 'rgba(8,5,30,0.62)'; g.fillRect(0, 0, W, H);
    leftShade(0.85);
    trails(t, 660, 8);
    const cx = 860, cy = 350;
    // draw outline progressively
    g.save(); g.translate(cx, cy);
    const dp = easeIO(seg(t, 0.3, 2.0));
    g.setLineDash([2200 * dp, 2200]);
    g.strokeStyle = '#fff'; g.lineWidth = 4; g.shadowColor = GOLD; g.shadowBlur = 18;
    suvPath(); g.stroke();
    g.setLineDash([]);
    if (dp >= 1) { g.globalAlpha = ease(seg(t, 2.0, 2.6)) * 0.25; g.fillStyle = GOLD; suvPath(); g.fill(); }
    g.restore();
    // wheels
    for (const wx of [-190, 190]) {
      const wp = ease(seg(t, 1.6, 2.1));
      g.save(); g.translate(cx + wx, cy + 40); g.rotate(t * 3);
      g.strokeStyle = `rgba(243,196,107,${wp})`; g.lineWidth = 3;
      g.beginPath(); g.arc(0, 0, 38, 0, Math.PI * 2); g.stroke();
      for (let k = 0; k < 5; k++) { g.rotate(Math.PI * 2 / 5); g.beginPath(); g.moveTo(8, 0); g.lineTo(34, 0); g.stroke(); }
      g.restore();
    }
    const stops = [[-300, -10, 'Front'], [-150, -90, 'Driver side'], [60, -150, 'Tech'], [300, -20, 'Rear'], [190, 110, 'Passenger'], [-60, 110, 'Engine & safety']];
    stops.forEach(([x, y, label], i) => {
      const at = 2.4 + i * 0.42;
      const p = back(seg(t, at, at + 0.35));
      if (p <= 0) return;
      const px = cx + x, py = cy + y;
      const pulse = (t - at) % 1.2 / 1.2;
      g.save(); g.globalCompositeOperation = 'lighter';
      g.strokeStyle = `rgba(243,196,107,${1 - pulse})`; g.lineWidth = 2;
      g.beginPath(); g.arc(px, py, 18 + pulse * 26, 0, Math.PI * 2); g.stroke(); g.restore();
      g.save(); g.translate(px, py); g.scale(p, p);
      g.fillStyle = GOLD; g.shadowColor = GOLD; g.shadowBlur = 20; g.beginPath(); g.arc(0, 0, 17, 0, Math.PI * 2); g.fill();
      g.restore();
      text(String(i + 1), px, py + 7, { size: 18, color: INK, align: 'center', alpha: clamp(p) });
      text(label, px, py + (y > 0 ? 48 : -28), { size: 15, weight: 700, stretch: 'normal', color: '#fff', align: 'center', alpha: clamp(p) });
    });
    badge(t, 'COURSE · WALKAROUNDS', 'The tailored presentation', 1.0);
    vignette(0.55); grain(t, 0.035); fadeInOut(t, D);
  }

  const REELS = { champion, psychology, drivewise, ffb, walkaround };
  window.render = (id, t, D) => { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); REELS[id](t, D); };
  window.setup = async (fontUrl, images) => {
    const ff = new FontFace('NL', `url(${fontUrl})`, { weight: '100 900', stretch: '62% 125%' });
    await ff.load(); document.fonts.add(ff);
    for (const [k, src] of Object.entries(images)) {
      const im = new Image(); im.src = src; await im.decode(); imgs[k] = im;
    }
    return true;
  };
})();
