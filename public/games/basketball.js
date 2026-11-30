import { css, resultCard } from './common.js';
import { esc, avatar } from '/js/ui.js';
import { ROUND_MS } from '/shared/games/basketball.js';

css('bb', `
.bb { position:absolute; inset:0; touch-action:none; user-select:none; -webkit-user-select:none; background:#3a1608; overflow:hidden; }
.bb canvas { position:absolute; inset:0; width:100%; height:100%; }
.bb-score { position:absolute; top:58px; left:50%; transform:translateX(-50%); z-index:5; display:flex; align-items:center; gap:10px; }
.bb-board { display:flex; gap:10px; align-items:flex-end; padding:8px 12px 10px; background:linear-gradient(180deg,#1b1b1f,#050506); border-radius:8px; border:3px solid #2c2c33; box-shadow:0 8px 24px rgba(0,0,0,.55), inset 0 0 0 1px #000; }
.bb-cell { display:flex; flex-direction:column; align-items:center; gap:3px; }
.bb-cell label { font:800 10px Inter; color:#e8e8e8; letter-spacing:1px; text-transform:uppercase; max-width:76px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.led { font-family:'Courier New', monospace; font-weight:900; font-size:26px; line-height:1; padding:4px 7px; background:#120404; border-radius:4px; border:1px solid #333; letter-spacing:2px; min-width:54px; text-align:center; }
.led.red { color:#ff2a2a; text-shadow:0 0 6px #ff1a1a, 0 0 14px rgba(255,30,30,.6); }
.led.amber { color:#ffd21a; text-shadow:0 0 6px #ffc400, 0 0 14px rgba(255,200,0,.6); background:#140f02; }
.bb-av { display:flex; flex-direction:column; align-items:center; gap:2px; font:800 10px Inter; color:#fff; text-shadow:0 1px 3px #000; }
.bb-pop { position:absolute; z-index:6; font:900 34px Inter; color:#fff; text-shadow:0 3px 0 #b23a00, 0 0 20px rgba(255,140,0,.8); pointer-events:none; animation:bbpop 1s ease-out forwards; white-space:nowrap; transform:translateX(-50%); }
.bb-pop.fire { color:#ffe14d; }
@keyframes bbpop { 0% { opacity:0; transform:translate(-50%,10px) scale(.6) } 20% { opacity:1; transform:translate(-50%,0) scale(1.1) } 100% { opacity:0; transform:translate(-50%,-60px) scale(1) } }
.bb-count { position:absolute; inset:0; display:grid; place-items:center; z-index:7; font:900 120px Inter; color:#fff; text-shadow:0 8px 0 #b23a00, 0 0 40px rgba(0,0,0,.6); pointer-events:none; }
.bb-hint { position:absolute; left:50%; bottom:22px; transform:translateX(-50%); z-index:5; font-weight:800; color:#fff; background:rgba(0,0,0,.45); padding:8px 14px; border-radius:99px; pointer-events:none; transition:opacity .5s; }
.bb-others { position:absolute; right:10px; top:150px; z-index:5; display:grid; gap:6px; }
.bb-others div { display:flex; align-items:center; gap:6px; background:rgba(0,0,0,.45); padding:4px 10px 4px 4px; border-radius:99px; font-weight:800; font-size:12px; }
`);

const G = 9.81, BR = 0.12, RIM_R = 0.23, RIM_Y = 3.05;
const BOARD_Z = 6.45, RIM_Z = BOARD_Z - 0.15 - RIM_R, WALL_Z = 7.4;
const CAM = { y: 1.15 };
const SPOTS = [[0, 1.6], [-0.75, 1.95], [0.75, 1.95], [-0.4, 1.7], [0.4, 1.7], [0, 2.1]];

let root, cv, g, ctx, S = null, dpr = 1, Wd = 0, Hd = 0, f = 600, hz = 400, cx = 0;
let shots = [], ready = null, drag = null, lastT = 0, hoopX = 0, netSway = 0;
let mine = { pts: 0, made: 0, shots: 0, streak: 0 }, round = -1, wallCache = null, popsEl, countEl, hintEl, scoreEl, othersEl;
let overShown = false, lastCountShown = null, buzzed = false;

const proj = (x, y, z) => [cx + (f * x) / z, hz - (f * (y - CAM.y)) / z, f / z];

function layout() {
  Wd = root.clientWidth; Hd = root.clientHeight;
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  cv.width = Wd * dpr; cv.height = Hd * dpr;
  f = Math.min(Hd * 0.78, Wd * 1.25);
  cx = Wd / 2;
  // place hoop ~26% from top, ball near bottom
  const hoopRel = (f * (RIM_Y - CAM.y)) / RIM_Z;
  hz = Math.max(Hd * 0.33 + hoopRel, 260 + hoopRel);
  wallCache = null;
}

function buildWall() {
  const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height;
  const t = c.getContext('2d'); t.scale(dpr, dpr);
  const floorY = proj(0, 0, WALL_Z)[1];
  // brick wall
  const bh = Math.max(12, (f * 0.075) / WALL_Z * 2.2), bw = bh * 2.6;
  t.fillStyle = '#6b2a1a'; t.fillRect(0, 0, Wd, floorY);
  for (let row = 0, y = floorY; y > -bh; row++, y -= bh) {
    const off = row % 2 ? bw / 2 : 0;
    for (let x = -off; x < Wd; x += bw) {
      const r = 150 + Math.random() * 40, gg = 52 + Math.random() * 22, b = 34 + Math.random() * 16;
      t.fillStyle = `rgb(${r},${gg},${b})`;
      t.fillRect(x + 1.5, y - bh + 1.5, bw - 3, bh - 3);
      // texture speckle
      for (let k = 0; k < 6; k++) { t.fillStyle = `rgba(${Math.random() < 0.5 ? '40,10,5' : '230,140,110'},${Math.random() * 0.18})`; t.fillRect(x + Math.random() * bw, y - bh + Math.random() * bh, 2 + Math.random() * 6, 1 + Math.random() * 3); }
      const hl = t.createLinearGradient(0, y - bh, 0, y); hl.addColorStop(0, 'rgba(255,200,170,.12)'); hl.addColorStop(1, 'rgba(0,0,0,.18)');
      t.fillStyle = hl; t.fillRect(x + 1.5, y - bh + 1.5, bw - 3, bh - 3);
    }
  }
  // wall lighting
  const wl = t.createRadialGradient(Wd / 2, floorY * 0.35, 20, Wd / 2, floorY * 0.4, Math.max(Wd, floorY) * 0.9);
  wl.addColorStop(0, 'rgba(255,220,180,.18)'); wl.addColorStop(1, 'rgba(20,0,0,.55)');
  t.fillStyle = wl; t.fillRect(0, 0, Wd, floorY);
  // floor: hardwood with red painted court
  const fl = t.createLinearGradient(0, floorY, 0, Hd);
  fl.addColorStop(0, '#b4552e'); fl.addColorStop(1, '#d9643a');
  t.fillStyle = fl; t.fillRect(0, floorY, Wd, Hd - floorY);
  // planks converge to the vanishing point
  t.strokeStyle = 'rgba(90,30,10,.22)'; t.lineWidth = 1;
  for (let x = -12; x <= 12; x += 0.35) {
    const [x1, y1] = proj(x, 0, WALL_Z), [x2, y2] = proj(x, 0, 1.05);
    t.beginPath(); t.moveTo(x1, y1); t.lineTo(x2, y2); t.stroke();
  }
  // wood colour band behind the court
  const strip = (z1, z2, col) => {
    const a = proj(-12, 0, z1), b = proj(12, 0, z1), c2 = proj(12, 0, z2), d = proj(-12, 0, z2);
    t.fillStyle = col; t.beginPath(); t.moveTo(a[0], a[1]); t.lineTo(b[0], b[1]); t.lineTo(c2[0], c2[1]); t.lineTo(d[0], d[1]); t.fill();
  };
  strip(WALL_Z, 5.0, 'rgba(230,170,120,.35)');
  // court lines: key lane & free throw circle & three point arc
  t.strokeStyle = 'rgba(255,255,255,.85)'; t.lineWidth = 3;
  const line3 = (pts) => { t.beginPath(); pts.forEach(([x, z], i) => { const [sx, sy] = proj(x, 0, z); i ? t.lineTo(sx, sy) : t.moveTo(sx, sy); }); t.stroke(); };
  line3([[-12, 5.0], [12, 5.0]]);
  line3([[-0.9, 5.0], [-0.9, 3.2], [0.9, 3.2], [0.9, 5.0]]);
  const arc = []; for (let a = 0; a <= Math.PI; a += 0.08) arc.push([Math.cos(a) * 0.9, 3.2 - Math.sin(a) * 0.9]); line3(arc);
  const arc3 = []; for (let a = 0.15; a <= Math.PI - 0.15; a += 0.05) arc3.push([Math.cos(a) * 3.4, 5.6 - Math.sin(a) * 3.4]); line3(arc3);
  // floor sheen & vignette
  const sh = t.createRadialGradient(Wd / 2, floorY + 40, 10, Wd / 2, floorY + 60, Wd * 0.7);
  sh.addColorStop(0, 'rgba(255,230,200,.25)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
  t.fillStyle = sh; t.fillRect(0, floorY, Wd, Hd - floorY);
  const vg = t.createLinearGradient(0, floorY, 0, floorY + 30); vg.addColorStop(0, 'rgba(0,0,0,.45)'); vg.addColorStop(1, 'rgba(0,0,0,0)');
  t.fillStyle = vg; t.fillRect(0, floorY, Wd, 30);
  wallCache = c;
}

function drawHoopBack() {
  const hx = hoopX;
  // pole + arm
  const [px1, py1, s1] = proj(hx, 0, WALL_Z - 0.2), [, py2] = proj(hx, 3.3, WALL_Z - 0.2);
  const pw = 0.09 * s1;
  const pg = g.createLinearGradient(px1 - pw, 0, px1 + pw, 0); pg.addColorStop(0, '#9aa0a8'); pg.addColorStop(0.4, '#fff'); pg.addColorStop(1, '#b8bdc4');
  g.fillStyle = pg; g.fillRect(px1 - pw, py2, pw * 2, py1 - py2);
  // backboard
  const [bl, bt, sb] = proj(hx - 0.9, 3.95, BOARD_Z), [br2, bb] = proj(hx + 0.9, 2.9, BOARD_Z);
  const bw = br2 - bl, bh = bb - bt, r = 0.12 * sb;
  g.save(); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 18; g.shadowOffsetY = 8;
  g.fillStyle = '#f7f7f5';
  g.beginPath(); g.moveTo(bl, bb); g.lineTo(bl, bt + r * 2.2); g.quadraticCurveTo(bl, bt, bl + r * 2.2, bt); g.lineTo(br2 - r * 2.2, bt); g.quadraticCurveTo(br2, bt, br2, bt + r * 2.2); g.lineTo(br2, bb);
  g.quadraticCurveTo(br2 - bw * 0.06, bb + bh * 0.08, br2 - bw * 0.2, bb + bh * 0.06); g.lineTo(bl + bw * 0.2, bb + bh * 0.06); g.quadraticCurveTo(bl + bw * 0.06, bb + bh * 0.08, bl, bb); g.fill(); g.restore();
  g.strokeStyle = '#d2d2cf'; g.lineWidth = Math.max(2, 0.035 * sb); g.strokeRect(bl + bw * 0.04, bt + bh * 0.06, bw * 0.92, bh * 0.86);
  // shooter square
  const [ql, qt] = proj(hx - 0.3, 3.5, BOARD_Z), [qr, qb] = proj(hx + 0.3, 3.05, BOARD_Z);
  g.strokeStyle = '#d6201b'; g.lineWidth = Math.max(3, 0.05 * sb); g.strokeRect(ql, qt, qr - ql, qb - qt);
  // bracket
  const [mx, my] = proj(hx, RIM_Y, BOARD_Z), [mx2, my2] = proj(hx, RIM_Y, RIM_Z + RIM_R);
  g.strokeStyle = '#b9351f'; g.lineWidth = 0.05 * sb; g.beginPath(); g.moveTo(mx, my + 2); g.lineTo(mx2, my2); g.stroke();
  rimArc(true);
}
function rimPts(n = 48) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    const x = hoopX + Math.cos(a) * RIM_R, z = RIM_Z + Math.sin(a) * RIM_R;
    pts.push({ a, x, z, s: proj(x, RIM_Y, z) });
  }
  return pts;
}
function rimArc(back) {
  const pts = rimPts();
  g.lineCap = 'round';
  for (let i = 0; i < pts.length - 1; i++) {
    const p = pts[i], q = pts[i + 1];
    const isBack = Math.sin(p.a) > 0;
    if (isBack !== back) continue;
    g.strokeStyle = back ? '#c2410c' : '#ff5a1f';
    g.lineWidth = Math.max(3, 0.035 * p.s[2]);
    g.beginPath(); g.moveTo(p.s[0], p.s[1]); g.lineTo(q.s[0], q.s[1]); g.stroke();
  }
  if (!back) {
    g.strokeStyle = 'rgba(255,220,180,.5)'; g.lineWidth = 1.2;
    g.beginPath(); pts.forEach((p, i) => { if (Math.sin(p.a) < 0) { i ? g.lineTo(p.s[0], p.s[1] - 1.5) : g.moveTo(p.s[0], p.s[1] - 1.5); } }); g.stroke();
  }
}
function drawNet() {
  const N = 14, depth = 0.42;
  const top = [], mid = [], bot = [];
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    const sway = Math.sin(performance.now() / 90 + i) * netSway * 0.04;
    top.push(proj(hoopX + Math.cos(a) * RIM_R, RIM_Y, RIM_Z + Math.sin(a) * RIM_R));
    mid.push(proj(hoopX + Math.cos(a + 0.22) * RIM_R * 0.82 + sway, RIM_Y - depth * 0.5 - netSway * 0.05, RIM_Z + Math.sin(a + 0.22) * RIM_R * 0.82));
    bot.push(proj(hoopX + Math.cos(a) * RIM_R * 0.6 + sway * 1.5, RIM_Y - depth - netSway * 0.12, RIM_Z + Math.sin(a) * RIM_R * 0.6));
  }
  g.strokeStyle = 'rgba(255,255,255,.92)'; g.lineWidth = 1.3;
  g.beginPath();
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N;
    g.moveTo(top[i][0], top[i][1]); g.lineTo(mid[j][0], mid[j][1]); g.lineTo(bot[i][0], bot[i][1]);
    g.moveTo(top[j][0], top[j][1]); g.lineTo(mid[j][0], mid[j][1]); g.lineTo(bot[j][0], bot[j][1]);
  }
  g.stroke();
  g.beginPath(); bot.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.stroke();
}
function drawBall(b) {
  const [sx, sy, sc] = proj(b.x, b.y, b.z);
  const r = BR * sc;
  // floor shadow
  const [shx, shy, shs] = proj(b.x, 0, b.z);
  const k = Math.max(0.2, 1 - b.y / 4);
  g.fillStyle = `rgba(0,0,0,${0.35 * k})`;
  g.beginPath(); g.ellipse(shx, shy, BR * shs * 1.1 * k, BR * shs * 0.32 * k, 0, 0, 7); g.fill();
  if (b.fire) { g.save(); g.shadowColor = '#ff7a00'; g.shadowBlur = r * 1.4; }
  const gr = g.createRadialGradient(sx - r * 0.35, sy - r * 0.4, r * 0.1, sx, sy, r);
  gr.addColorStop(0, b.fire ? '#ffd27a' : '#f8a25a'); gr.addColorStop(0.55, b.fire ? '#ff7a12' : '#e46a1d'); gr.addColorStop(1, '#8a3208');
  g.fillStyle = gr; g.beginPath(); g.arc(sx, sy, r, 0, 7); g.fill();
  if (b.fire) g.restore();
  // pebble texture hint
  g.save(); g.beginPath(); g.arc(sx, sy, r, 0, 7); g.clip();
  // seams: great circles rotated by spin
  g.strokeStyle = 'rgba(40,14,4,.9)'; g.lineWidth = Math.max(1, r * 0.06);
  const rot = b.rot;
  const c = Math.cos(rot), s = Math.sin(rot);
  const seam = (fn) => {
    g.beginPath(); let pen = false;
    for (let i = 0; i <= 64; i++) {
      const t = (i / 64) * Math.PI * 2;
      let [x, y, z] = fn(t);
      const y2 = y * c - z * s, z2 = y * s + z * c; // rotate about x (backspin)
      if (z2 < -0.05) { pen = false; continue; }
      const px = sx + x * r, py = sy + y2 * r;
      pen ? g.lineTo(px, py) : g.moveTo(px, py); pen = true;
    }
    g.stroke();
  };
  seam((t) => [0, Math.cos(t), Math.sin(t)]);
  seam((t) => [Math.cos(t), 0, Math.sin(t)]);
  seam((t) => [0.62 + 0.25 * Math.cos(t) * 0, Math.cos(t) * 0.78, Math.sin(t) * 0.78].map((v, i) => (i === 0 ? 0.62 : v)));
  seam((t) => [-0.62, Math.cos(t) * 0.78, Math.sin(t) * 0.78]);
  const hl = g.createRadialGradient(sx - r * 0.4, sy - r * 0.45, 0, sx - r * 0.4, sy - r * 0.45, r * 0.7);
  hl.addColorStop(0, 'rgba(255,255,255,.35)'); hl.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = hl; g.fillRect(sx - r, sy - r, 2 * r, 2 * r);
  g.restore();
}

// ---------- physics ----------
function stepBall(b, dt) {
  b.vy -= G * dt;
  b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
  b.rot += b.spin * dt;
  b.t += dt;
  // backboard
  if (b.z + BR > BOARD_Z && b.z < BOARD_Z + 0.2 && b.vz > 0 && Math.abs(b.x - hoopX) < 0.9 && b.y > 2.9 && b.y < 3.95) {
    b.z = BOARD_Z - BR; b.vz *= -0.55; b.vy *= 0.9; b.touched = true;
    ctx.sfx.board(Math.min(1, Math.abs(b.vz) / 3));
  }
  // rim (torus of tube radius ~1cm)
  const dx = b.x - hoopX, dz = b.z - RIM_Z;
  const dh = Math.hypot(dx, dz) || 1e-6;
  const nx = hoopX + (dx / dh) * RIM_R, nz = RIM_Z + (dz / dh) * RIM_R;
  const ex = b.x - nx, ey = b.y - RIM_Y, ez = b.z - nz;
  const d = Math.hypot(ex, ey, ez);
  const minD = BR + 0.01;
  if (d < minD) {
    const ux = ex / d, uy = ey / d, uz = ez / d;
    b.x = nx + ux * minD; b.y = RIM_Y + uy * minD; b.z = nz + uz * minD;
    const vn = b.vx * ux + b.vy * uy + b.vz * uz;
    if (vn < 0) {
      b.vx -= 1.55 * vn * ux; b.vy -= 1.55 * vn * uy; b.vz -= 1.55 * vn * uz;
      b.vx *= 0.9; b.vz *= 0.9;
      if (!b.clangT || b.t - b.clangT > 0.08) { ctx.sfx.rim(Math.min(1, -vn / 4)); b.clangT = b.t; }
      b.touched = true;
    }
  }
  // scoring: crossing the rim plane downward inside the ring
  if (!b.scored && b.prevY >= RIM_Y && b.y < RIM_Y && b.vy < 0 && Math.hypot(b.x - hoopX, b.z - RIM_Z) < RIM_R - BR * 0.25) {
    b.scored = true; made(b);
  }
  b.prevY = b.y;
  // floor
  if (b.y < BR) {
    b.y = BR;
    if (b.vy < -0.6) ctx.sfx.bounce(Math.min(1, -b.vy / 6));
    b.vy *= -0.62; b.vx *= 0.85; b.vz *= 0.85;
  }
  if (b.z > WALL_Z - BR) { b.z = WALL_Z - BR; b.vz *= -0.5; }
}
function made(b) {
  mine.made++; mine.streak++;
  const fire = mine.streak >= 4;
  const pts = fire ? 3 : 2;
  mine.pts += pts;
  netSway = 1;
  if (!b.touched) ctx.sfx.swish(); else setTimeout(() => ctx.sfx.swish(), 40);
  const [sx, sy] = proj(hoopX, RIM_Y, RIM_Z);
  pop(b.touched ? `+${pts}` : `SWISH +${pts}`, sx, sy - 60, fire);
  if (mine.streak === 4) { pop('🔥 ON FIRE!', Wd / 2, Hd * 0.45, true); ctx.sfx.cheer(); }
  ctx.send({ type: 'score', ...mine });
  renderScore();
}
function pop(text, x, y, fire) {
  const el = document.createElement('div'); el.className = 'bb-pop' + (fire ? ' fire' : ''); el.textContent = text;
  el.style.left = x + 'px'; el.style.top = y + 'px'; popsEl.append(el); setTimeout(() => el.remove(), 1000);
}

function newReady() {
  const [x, z] = SPOTS[Math.floor(Math.random() * SPOTS.length)];
  ready = { x, y: BR, z, appear: 0 };
}
function launch(dxPx, dyPx, dtMs) {
  if (!ready) return;
  const len = Math.hypot(dxPx, dyPx);
  if (dyPx > -30 || len < 40) return;
  const ideal = Hd * 0.34;
  const q = 1 + (len / ideal - 1) * 0.34;
  const [bsx, bsy] = proj(ready.x, ready.y, ready.z);
  const [hsx, hsy] = proj(hoopX, RIM_Y, RIM_Z);
  const idealTilt = Math.atan2(hsx - bsx, bsy - hsy);
  const tilt = Math.atan2(dxPx, -dyPx);
  const lateral = (tilt - idealTilt) * 2.6 * 0.42;
  const Tf = 1.0 + (ready.z - 1.6) * 0.12;
  const tx = hoopX + lateral + (moving() ? hoopV() * Tf * 0.0 : 0), ty = RIM_Y + 0.02, tz = RIM_Z;
  const b = {
    x: ready.x, y: ready.y + 0.25, z: ready.z,
    vx: ((tx - ready.x) / Tf) * q, vz: ((tz - ready.z) / Tf) * q, vy: ((ty - ready.y - 0.25 + 0.5 * G * Tf * Tf) / Tf) * q,
    rot: 0, spin: -9, t: 0, prevY: 0, fire: mine.streak >= 3,
  };
  shots.push(b);
  mine.shots++;
  ready = null;
  hintEl.style.opacity = 0;
  setTimeout(newReady, 420);
  void dtMs;
}
const moving = () => S && S.phase === 'play' && S.endsAt - ctx.now() < ROUND_MS / 2;
const hoopV = () => 0;

function frame(t) {
  const dt = Math.min(0.05, lastT ? (t - lastT) / 1000 : 0); lastT = t;
  if (moving()) hoopX = Math.sin((ctx.now() - (S.endsAt - ROUND_MS / 2)) / 1000 * 1.25) * 0.85;
  else hoopX += (0 - hoopX) * Math.min(1, dt * 4);
  netSway = Math.max(0, netSway - dt * 1.6);
  for (const b of shots) { const n = 8; for (let i = 0; i < n; i++) stepBall(b, dt / n); }
  for (const b of shots) if (!b.scored && !b.missed && (b.t > 2.6 || (b.vy < 0 && b.y < 1.2 && b.z > 4))) {
    b.missed = true;
    if (!b.scored) { mine.streak = 0; renderScore(); }
  }
  shots = shots.filter((b) => b.t < 4);
  if (ready) ready.appear = Math.min(1, ready.appear + dt * 5);
  draw();
  tickClock();
  requestAnimationFrame(frame);
}
function draw() {
  if (!wallCache) buildWall();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.drawImage(wallCache, 0, 0);
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  // decorative rack balls on the floor
  for (const [x, z] of [[-0.95, 4.3], [0.95, 4.1], [-1.6, 5.2]]) drawBall({ x, y: BR, z, rot: x, fire: false });
  drawHoopBack();
  const behind = shots.filter((b) => b.z > RIM_Z), front = shots.filter((b) => b.z <= RIM_Z);
  behind.sort((a, b) => b.z - a.z).forEach(drawBall);
  drawNet();
  rimArc(false);
  front.sort((a, b) => b.z - a.z).forEach(drawBall);
  if (ready && S?.phase === 'play') {
    const b = { ...ready, rot: 0, fire: mine.streak >= 3 };
    b.y = BR + (1 - ready.appear) * -0.3;
    drawBall(b);
  }
  if (drag) {
    g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 4; g.lineCap = 'round';
    g.beginPath(); g.moveTo(drag.x0, drag.y0); g.lineTo(drag.x, drag.y); g.stroke();
  }
}

// ---------- HUD ----------
function fmt(ms) { const s = Math.max(0, Math.ceil(ms / 1000)); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; }
function tickClock() {
  if (!S) return;
  const clock = scoreEl.querySelector('[data-clock]');
  if (!clock) return;
  let left = ROUND_MS;
  if (S.phase === 'play') left = S.endsAt - ctx.now();
  if (S.phase === 'over') left = 0;
  clock.textContent = fmt(left);
  if (S.phase === 'countdown') {
    const n = Math.ceil((S.startsAt - ctx.now()) / 1000);
    const txt = n > 0 ? String(n) : 'GO!';
    if (txt !== lastCountShown) { lastCountShown = txt; countEl.textContent = txt; countEl.style.display = 'grid'; n > 0 ? ctx.sfx.tick() : ctx.sfx.buzzer(); }
  } else if (S.phase === 'play' && lastCountShown && lastCountShown !== 'GO!') { lastCountShown = 'GO!'; countEl.textContent = 'GO!'; ctx.sfx.buzzer(); setTimeout(() => { countEl.style.display = 'none'; }, 600); }
  else if (S.phase === 'play' && countEl.style.display !== 'none') setTimeout(() => { countEl.style.display = 'none'; }, 500);
  if (S.phase === 'play' && left < 0 && !buzzed) { buzzed = true; ctx.sfx.buzzer(); }
}
function opponentScore() {
  const others = Object.entries(S.scores || {}).filter(([id]) => id !== ctx.me);
  if (!others.length) return null;
  others.sort((a, b) => b[1].pts - a[1].pts);
  return { id: others[0][0], pts: others[0][1].pts };
}
function renderScore() {
  if (!S || S.phase === 'lobby') { scoreEl.innerHTML = ''; othersEl.innerHTML = ''; return; }
  const opp = opponentScore();
  const meP = { id: ctx.me, name: ctx.name(ctx.me) };
  scoreEl.innerHTML = `<div class="bb-av">${avatar(meP, 40)}You</div>
    <div class="bb-board">
      <div class="bb-cell"><label>You</label><div class="led red">${String(mine.pts).padStart(2, '0')}</div></div>
      <div class="bb-cell"><label>&nbsp;</label><div class="led amber" data-clock>01:00</div></div>
      ${opp ? `<div class="bb-cell"><label>${esc(ctx.name(opp.id))}</label><div class="led red">${String(opp.pts).padStart(2, '0')}</div></div>` : `<div class="bb-cell"><label>Best</label><div class="led red">${String(S.best?.[ctx.me] || 0).padStart(2, '0')}</div></div>`}
    </div>
    ${opp ? `<div class="bb-av">${avatar({ id: opp.id, name: ctx.name(opp.id) }, 40)}Opp</div>` : '<div style="width:40px"></div>'}`;
  const others = Object.entries(S.scores || {}).filter(([id]) => id !== ctx.me).sort((a, b) => b[1].pts - a[1].pts);
  othersEl.innerHTML = others.length > 1 ? others.map(([id, v]) => `<div>${avatar({ id, name: ctx.name(id) }, 22)}${esc(ctx.name(id))} · ${v.pts}</div>`).join('') : '';
  tickClock();
}

export default {
  startLabel: 'Start shoot-out',
  mount(stage, c) {
    ctx = c;
    root = document.createElement('div'); root.className = 'bb';
    root.innerHTML = '<canvas></canvas><div class="bb-score"></div><div class="bb-others"></div><div class="bb-pops"></div><div class="bb-count" style="display:none"></div><div class="bb-hint">Swipe up on the ball to shoot</div>';
    stage.append(root);
    cv = root.querySelector('canvas'); g = cv.getContext('2d');
    scoreEl = root.querySelector('.bb-score'); popsEl = root.querySelector('.bb-pops'); countEl = root.querySelector('.bb-count'); hintEl = root.querySelector('.bb-hint'); othersEl = root.querySelector('.bb-others');
    layout(); new ResizeObserver(layout).observe(root);
    newReady();
    cv.addEventListener('pointerdown', (e) => {
      if (!ready || S?.phase !== 'play') return;
      const r = cv.getBoundingClientRect();
      const x = e.clientX - r.left, y = e.clientY - r.top;
      const [bx, by, bs] = proj(ready.x, ready.y, ready.z);
      if (Math.hypot(x - bx, y - by) > BR * bs * 2.4 && y < Hd * 0.55) return;
      drag = { x0: x, y0: y, x, y, t0: performance.now() };
      cv.setPointerCapture(e.pointerId);
    });
    cv.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const r = cv.getBoundingClientRect();
      drag.x = e.clientX - r.left; drag.y = e.clientY - r.top;
    });
    const end = () => {
      if (!drag) return;
      const d = drag; drag = null;
      launch(d.x - d.x0, d.y - d.y0, performance.now() - d.t0);
    };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    requestAnimationFrame(frame);
  },
  update({ s }) {
    S = s;
    if (s.round !== round && (s.phase === 'countdown' || s.phase === 'play')) {
      round = s.round; mine = { pts: 0, made: 0, shots: 0, streak: 0 }; shots = []; newReady(); overShown = false; buzzed = false; lastCountShown = null;
      root.querySelector('.result-card')?.remove();
      hintEl.style.opacity = 1;
    }
    renderScore();
    if (s.phase === 'over' && !overShown) {
      overShown = true;
      setTimeout(() => {
        const ranked = Object.entries(s.scores).sort((a, b) => b[1].pts - a[1].pts);
        const iWon = s.winners.includes(ctx.me);
        const solo = ranked.length === 1;
        iWon && !solo ? ctx.sfx.win() : solo ? ctx.sfx.cheer() : ctx.sfx.lose();
        resultCard(root, {
          title: solo ? `${mine.pts} points!` : s.winners.length > 1 ? "It's a tie!" : iWon ? 'You win! 🏀' : `${ctx.name(s.winners[0])} wins`,
          sub: ranked.map(([id, v]) => `${ctx.name(id)}: ${v.pts} (${v.made}/${v.shots})`).join(' · ') + (solo ? ` · Best ${s.best[ctx.me] || 0}` : ''),
          buttons: [{ label: 'Play again', cls: 'green', onClick: () => ctx.send({ type: 'rematch' }) }],
        });
      }, 800);
    }
  },
};
