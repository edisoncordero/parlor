import { css, resultCard, aiLevel, difficultyLobby, difficultyButtons } from './common.js';
import { esc, avatar } from '/js/ui.js';
import { W, H, R, POCKETS, HEAD_X, PoolSim, traceAim, validCuePlacement, isSolid, isStripe, STEP } from '/shared/pool-physics.js';

css('pool', `
.pool { position:absolute; inset:0; touch-action:none; user-select:none; -webkit-user-select:none; background:radial-gradient(ellipse at 50% 40%, #1c2a3a 0%, #0a0e16 70%); }
.pool canvas { position:absolute; inset:0; width:100%; height:100%; }
.pool-hud { position:absolute; left:0; right:0; top:52px; display:flex; justify-content:center; align-items:flex-start; gap:8px; padding:0 8px; pointer-events:none; z-index:5; }
.ph { flex:1; max-width:330px; min-width:0; display:flex; flex-direction:column; gap:6px; padding-top:4px; }
.ph .bar { height:24px; border-radius:6px; background:linear-gradient(180deg,#1a2a44,#0f1a2e); border:1px solid rgba(255,255,255,.1); display:flex; align-items:center; padding:0 10px; font-weight:800; font-size:13px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; position:relative; }
.ph.right .bar { justify-content:flex-start; }
.ph.left .bar { justify-content:flex-end; }
.ph .bar .timer { position:absolute; left:0; top:0; bottom:0; background:linear-gradient(90deg,rgba(43,213,118,.35),rgba(43,213,118,.12)); transition:width .3s linear; }
.ph.right .bar .timer { left:auto; right:0; }
.ph .bar span { position:relative; overflow:hidden; text-overflow:ellipsis; }
.ph .slots { display:flex; gap:4px; }
.ph.left .slots { justify-content:flex-end; }
.ph .slots i { width:22px; height:22px; border-radius:50%; display:block; background:radial-gradient(circle at 50% 40%, #0b1220, #1d2a3d); box-shadow:inset 0 2px 4px rgba(0,0,0,.7), 0 0 0 1px rgba(255,255,255,.06); position:relative; overflow:hidden; flex:none; }
.ph .slots i.b { box-shadow:inset -3px -3px 5px rgba(0,0,0,.45), inset 2px 2px 3px rgba(255,255,255,.35); }
.ph .slots i.st { background:var(--c) !important; }
.ph .slots i.st::after { content:''; position:absolute; inset:0; background:linear-gradient(180deg,#f3efe4 0 24%, transparent 24% 76%, #f3efe4 76%); }
.ph .slots i.gone { opacity:.2; }
.pav { width:62px; height:62px; border-radius:14px; border:3px solid #2a3550; background:#111a2b; display:grid; place-items:center; flex:none; transition:.25s; overflow:hidden; }
.pav .avatar { width:100% !important; height:100% !important; border-radius:10px; font-size:26px; }
.pav.on { border-color:#35e06f; box-shadow:0 0 18px rgba(53,224,111,.55); }
.pmid { width:62px; height:62px; border-radius:14px; background:linear-gradient(180deg,#1d2b47,#101a2e); border:1px solid rgba(255,255,255,.1); display:grid; place-items:center; flex:none; font-weight:900; color:#ffd34d; font-size:13px; text-align:center; line-height:1.1; }
.pmid b { font-size:22px; display:block; color:#fff; }
@media (max-width:640px) { .ph .slots i { width:15px; height:15px; } .pav,.pmid { width:48px; height:48px; } .ph .bar { font-size:12px; height:22px; } }
.pool-msg { position:absolute; left:50%; transform:translateX(-50%); top:118px; z-index:5; padding:7px 16px; border-radius:99px; background:rgba(0,0,0,.55); font-weight:700; font-size:13px; white-space:nowrap; pointer-events:none; transition:opacity .4s; max-width:92vw; overflow:hidden; text-overflow:ellipsis; }
.spin-btn { position:absolute; z-index:6; width:54px; height:54px; border-radius:50%; background:radial-gradient(circle at 38% 32%, #fff, #e6e2d6 60%, #b9b4a6); box-shadow:0 6px 16px rgba(0,0,0,.5), 0 0 0 3px rgba(255,255,255,.15); }
.spin-btn i { position:absolute; width:10px; height:10px; border-radius:50%; background:#e11; left:50%; top:50%; transform:translate(-50%,-50%); box-shadow:0 0 0 2px rgba(255,255,255,.7); }
.spin-pad { position:absolute; inset:0; z-index:30; display:grid; place-items:center; background:rgba(0,0,0,.55); backdrop-filter:blur(4px); }
.spin-pad .big { width:min(260px,64vw); aspect-ratio:1; border-radius:50%; position:relative; background:radial-gradient(circle at 38% 32%, #fff, #ece8dc 55%, #a8a293); box-shadow:0 20px 50px rgba(0,0,0,.6); touch-action:none; cursor:crosshair; }
.spin-pad .big::before, .spin-pad .big::after { content:''; position:absolute; background:rgba(0,0,0,.12); }
.spin-pad .big::before { left:50%; top:8%; bottom:8%; width:1px; } .spin-pad .big::after { top:50%; left:8%; right:8%; height:1px; }
.spin-pad .big i { position:absolute; width:26px; height:26px; border-radius:50%; background:#e11; transform:translate(-50%,-50%); box-shadow:0 0 0 3px #fff, 0 4px 10px rgba(0,0,0,.4); }
.spin-pad .lbl { text-align:center; margin-top:16px; font-weight:700; color:#ddd; }
`);

const COLORS = { 1: '#f4c20d', 2: '#1747c9', 3: '#d42121', 4: '#5b2397', 5: '#f2661b', 6: '#127a3a', 7: '#7d1f1a', 8: '#0d0d0d' };
const colorOf = (n) => (n === 0 ? '#f6f3ea' : COLORS[n > 8 ? n - 8 : n]);
const VMAX = 3700;

// ---------- glyph textures for numbers ----------
const glyphs = {};
function glyph(n) {
  if (glyphs[n]) return glyphs[n];
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#000'; g.font = `900 ${n > 9 ? 34 : 40}px Inter, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(String(n), 32, 35);
  const d = g.getImageData(0, 0, 64, 64).data;
  const a = new Uint8Array(64 * 64);
  for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3];
  return (glyphs[n] = a);
}
const hex = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];

/** Software-render a lit, textured, oriented sphere into a small canvas. */
function renderBall(n, M, rpx, portrait) {
  const size = Math.ceil(rpx * 2) + 2;
  const cv = document.createElement('canvas'); cv.width = cv.height = size;
  const g = cv.getContext('2d');
  const img = g.createImageData(size, size);
  const d = img.data;
  const base = hex(colorOf(n));
  const white = [246, 243, 234];
  const stripe = isStripe(n);
  const gl = n > 0 ? glyph(n) : null;
  const L = [-0.42, -0.55, 0.72];
  const c0 = size / 2;
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      const sx = (px + 0.5 - c0) / rpx, sy = (py + 0.5 - c0) / rpx;
      const r2 = sx * sx + sy * sy;
      if (r2 > 1) continue;
      const sz = Math.sqrt(1 - r2);
      // screen normal -> table frame
      let tx = sx, ty = sy;
      if (portrait) { tx = sy; ty = -sx; }
      // table -> ball local (M is column-major 3x3, local = M^T * world)
      const lx = M[0] * tx + M[1] * ty + M[2] * sz;
      const ly = M[3] * tx + M[4] * ty + M[5] * sz;
      const lz = M[6] * tx + M[7] * ty + M[8] * sz;
      let col = base;
      if (stripe) col = Math.abs(ly) < 0.56 ? base : white;
      if (n > 0 && Math.abs(lz) > 0.86) {
        col = white;
        const u = (lx / 0.5) * (lz > 0 ? 1 : -1), v = ly / 0.5;
        const gx = Math.floor((u * 0.5 + 0.5) * 64), gy = Math.floor((v * 0.5 + 0.5) * 64);
        if (gx >= 0 && gx < 64 && gy >= 0 && gy < 64 && gl[gy * 64 + gx] > 110) col = [12, 12, 12];
      }
      const diff = Math.max(0, sx * L[0] + sy * L[1] + sz * L[2]);
      // specular (Blinn)
      const hx = L[0], hy = L[1], hz = L[2] + 1, hl = Math.sqrt(hx * hx + hy * hy + hz * hz);
      const spec = Math.pow(Math.max(0, (sx * hx + sy * hy + sz * hz) / hl), 60) * 0.95;
      const amb = 0.32 + 0.12 * sz;
      const k = amb + diff * 0.78;
      const rim = Math.pow(1 - sz, 3) * 0.25;
      const i4 = (py * size + px) * 4;
      d[i4] = Math.min(255, col[0] * k + 255 * spec + 60 * rim);
      d[i4 + 1] = Math.min(255, col[1] * k + 255 * spec + 80 * rim);
      d[i4 + 2] = Math.min(255, col[2] * k + 255 * spec + 60 * rim);
      // anti-aliased edge
      const edge = (1 - Math.sqrt(r2)) * rpx;
      d[i4 + 3] = edge < 1 ? Math.max(0, edge) * 255 : 255;
    }
  }
  g.putImageData(img, 0, 0);
  return cv;
}
function rotM(M, ax, ay, ang) {
  // rotate orientation matrix M (column-major) about world axis (ax, ay, 0)
  const c = Math.cos(ang), s = Math.sin(ang), t = 1 - c;
  const R3 = [t * ax * ax + c, t * ax * ay, -s * ay, t * ax * ay, t * ay * ay + c, s * ax, s * ay, -s * ax, c];
  // R3 is column-major; compute R3 * M
  const out = new Array(9);
  for (let col = 0; col < 3; col++) for (let row = 0; row < 3; row++) {
    out[col * 3 + row] = R3[row] * M[col * 3] + R3[3 + row] * M[col * 3 + 1] + R3[6 + row] * M[col * 3 + 2];
  }
  // M stores rows of the world->local transform in our renderer; keep it orthonormal
  return out;
}

let root, cv, g, ctx, S = null, view = null, dpr = 1;
let balls = [], orient = {}, sprites = {}, sinking = {};
let aim = { ang: Math.PI, power: 0, spinX: 0, spinY: 0, cue: null }, dragging = null;
let sim = null, simNo = 0, pendingState = null, simAcc = 0, lastT = 0;
let remoteAim = null, msgEl, hudEl, spinBtn, lastShotSeen = 0, aiBusy = false, overShown = false;
let lastRelay = 0, feltPattern = null, tableCache = null;

const mySeat = () => (S ? S.seats.indexOf(ctx.me) : -1);
const myTurn = () => S && S.phase === 'aim' && S.seats[S.turn] === ctx.me && !sim;
const cueBall = () => balls.find((b) => b.n === 0);

function layout() {
  const w = root.clientWidth, h = root.clientHeight;
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  cv.width = w * dpr; cv.height = h * dpr;
  const portrait = h > w * 1.05;
  const top = 150, bottom = portrait ? 80 : 24, side = portrait ? 74 : 96;
  const fw = W + 150, fh = H + 150; // table incl. frame, in table units
  let k;
  if (!portrait) k = Math.min((w - side * 2) / fw, (h - top - bottom) / fh);
  else k = Math.min((w - side - 20) / fh, (h - top - bottom) / fw);
  let ox, oy;
  if (!portrait) { ox = (w - W * k) / 2; oy = top + ((h - top - bottom) - H * k) / 2; }
  else { ox = 20 + ((w - side - 20) - H * k) / 2; oy = top + ((h - top - bottom) - W * k) / 2; }
  view = { w, h, k, ox, oy, portrait };
  // controls
  if (!portrait) {
    view.meter = { x: Math.max(10, Math.min(ox - 75 * k - 52, 24)), y: oy - 40 * k, w: 38, h: H * k + 80 * k };
    view.fine = { x: Math.min(w - 92, ox + W * k + 75 * k + 14), y: oy + H * k * 0.12, w: 30, h: H * k * 0.76, vertical: true };
    view.tray = { x: Math.min(w - 50, ox + W * k + 75 * k + 56), y: oy - 20 * k, w: 30, h: H * k + 40 * k, vertical: true };
    view.spin = { x: Math.min(w - 66, ox + W * k + 75 * k + 8), y: oy - 75 * k - 62 };
  } else {
    view.meter = { x: w - side + 18, y: oy + W * k * 0.06, w: 38, h: W * k * 0.88 };
    view.fine = { x: ox, y: Math.min(h - 58, oy + W * k + 75 * k + 12), w: H * k, h: 30, vertical: false };
    view.tray = null;
    view.spin = { x: w - side + 10, y: oy - 75 * k - 50 };
  }
  spinBtn.style.left = view.spin.x + 'px'; spinBtn.style.top = Math.max(118, view.spin.y) + 'px';
  sprites = {}; tableCache = null;
}
const toScreen = (x, y) => (view.portrait ? [view.ox + (H - y) * view.k, view.oy + x * view.k] : [view.ox + x * view.k, view.oy + y * view.k]);
const toTable = (sx, sy) => (view.portrait ? [(sy - view.oy) / view.k, H - (sx - view.ox) / view.k] : [(sx - view.ox) / view.k, (sy - view.oy) / view.k]);
function tableTransform(c2 = g, scale = dpr, offX = 0, offY = 0) {
  const { k, ox, oy } = view;
  if (view.portrait) c2.setTransform(0, k * scale, -k * scale, 0, (ox + H * k - offX) * scale, (oy - offY) * scale);
  else c2.setTransform(k * scale, 0, 0, k * scale, (ox - offX) * scale, (oy - offY) * scale);
}

function buildTable() {
  const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height;
  const t = c.getContext('2d');
  tableTransform(t);
  const F = 78;
  // drop shadow
  t.save(); t.shadowColor = 'rgba(0,0,0,.75)'; t.shadowBlur = 70 * view.k * dpr; t.shadowOffsetY = 20 * view.k * dpr;
  roundRect(t, -F, -F, W + 2 * F, H + 2 * F, 40); t.fillStyle = '#0d2a33'; t.fill(); t.restore();
  // ornate rail: cream base with teal panels and filigree
  const rail = t.createLinearGradient(0, -F, 0, H + F);
  rail.addColorStop(0, '#f3e6c8'); rail.addColorStop(0.5, '#e6d3a8'); rail.addColorStop(1, '#cdb582');
  roundRect(t, -F, -F, W + 2 * F, H + 2 * F, 40); t.fillStyle = rail; t.fill();
  t.save(); roundRect(t, -F, -F, W + 2 * F, H + 2 * F, 40); t.clip();
  // teal inset bands along each rail
  t.fillStyle = '#2c8c99';
  t.fillRect(-F + 14, -F + 14, W + 2 * F - 28, 16); t.fillRect(-F + 14, H + F - 30, W + 2 * F - 28, 16);
  t.fillRect(-F + 14, -F + 14, 16, H + 2 * F - 28); t.fillRect(W + F - 30, -F + 14, 16, H + 2 * F - 28);
  // filigree scrolls
  const scroll = (x, y, rot, s2) => {
    t.save(); t.translate(x, y); t.rotate(rot); t.scale(s2, s2);
    t.strokeStyle = 'rgba(120,80,30,.55)'; t.lineWidth = 2.2; t.lineCap = 'round';
    t.beginPath(); t.moveTo(-26, 0); t.bezierCurveTo(-18, -14, -4, -14, 0, -4); t.bezierCurveTo(4, 6, 16, 6, 22, -2); t.stroke();
    t.beginPath(); t.arc(-26, 4, 5, Math.PI, Math.PI * 2.6); t.stroke();
    t.beginPath(); t.arc(24, -6, 4, 0, Math.PI * 1.6); t.stroke();
    t.fillStyle = 'rgba(44,140,153,.75)'; t.beginPath(); t.ellipse(0, 6, 5, 3, 0, 0, 7); t.fill();
    t.restore();
  };
  for (let x = 70; x < W; x += 125) { if (Math.abs(x - W / 2) < 60) continue; scroll(x, -F + 44, 0, 1); scroll(x, H + F - 44, Math.PI, 1); }
  for (let y = 80; y < H; y += 120) { scroll(-F + 44, y, -Math.PI / 2, 1); scroll(W + F - 44, y, Math.PI / 2, 1); }
  t.restore();
  roundRect(t, -F + 2, -F + 2, W + 2 * F - 4, H + 2 * F - 4, 38); t.strokeStyle = 'rgba(255,255,255,.55)'; t.lineWidth = 2; t.stroke();
  roundRect(t, -F, -F, W + 2 * F, H + 2 * F, 40); t.strokeStyle = 'rgba(70,45,10,.6)'; t.lineWidth = 2; t.stroke();
  // sights (brass studs)
  const stud = (x, y) => { const gr = t.createRadialGradient(x - 1.5, y - 1.5, 0.5, x, y, 5); gr.addColorStop(0, '#fff'); gr.addColorStop(1, '#2a6f78'); t.fillStyle = gr; t.beginPath(); t.arc(x, y, 4.5, 0, 7); t.fill(); };
  for (let i = 1; i < 8; i++) if (i !== 4) { stud((W / 8) * i, -58); stud((W / 8) * i, H + 58); }
  for (let i = 1; i < 4; i++) { stud(-58, (H / 4) * i); stud(W + 58, (H / 4) * i); }
  // felt (teal) with damask pattern
  const felt = t.createRadialGradient(W / 2, H / 2, 30, W / 2, H / 2, W * 0.6);
  felt.addColorStop(0, '#3f8f92'); felt.addColorStop(0.65, '#2d7479'); felt.addColorStop(1, '#1d5560');
  t.fillStyle = felt; t.fillRect(-28, -28, W + 56, H + 56);
  if (feltPattern) { t.fillStyle = t.createPattern(feltPattern, 'repeat'); t.fillRect(-28, -28, W + 56, H + 56); }
  // vignette
  const vg = t.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, W * 0.62);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,20,25,.38)');
  t.fillStyle = vg; t.fillRect(-28, -28, W + 56, H + 56);
  // head string
  t.strokeStyle = 'rgba(255,255,255,.22)'; t.lineWidth = 1.4; t.beginPath(); t.moveTo(HEAD_X, 0); t.lineTo(HEAD_X, H); t.stroke();
  // cushions
  const C = 36, Sd = 25;
  const top = [[C - 22, -22], [C, 0], [W / 2 - Sd, 0], [W / 2 - Sd + 5, -20], [W / 2 - Sd + 5, -28], [C - 28, -28]];
  const mirX = (pts) => pts.map(([x, y]) => [W - x, y]);
  const mirY = (pts) => pts.map(([x, y]) => [x, H - y]);
  const left = [[-22, C - 22], [0, C], [0, H - C], [-22, H - C + 22], [-28, H - C + 28], [-28, C - 28]];
  for (const poly of [top, mirX(top), mirY(top), mirY(mirX(top)), left, mirX(left)]) {
    t.beginPath(); poly.forEach(([x, y], i) => (i ? t.lineTo(x, y) : t.moveTo(x, y))); t.closePath();
    const cg = t.createLinearGradient(0, -40, 0, H + 40);
    cg.addColorStop(0, '#3a979f'); cg.addColorStop(1, '#2a7e87');
    t.fillStyle = cg; t.fill();
    t.strokeStyle = 'rgba(0,30,35,.45)'; t.lineWidth = 2; t.stroke();
  }
  t.strokeStyle = 'rgba(200,255,255,.28)'; t.lineWidth = 3;
  for (const [x1, y1, x2, y2] of [[C, 0, W / 2 - Sd, 0], [W / 2 + Sd, 0, W - C, 0], [C, H, W / 2 - Sd, H], [W / 2 + Sd, H, W - C, H], [0, C, 0, H - C], [W, C, W, H - C]]) {
    t.beginPath(); t.moveTo(x1, y1); t.lineTo(x2, y2); t.stroke();
  }
  // pockets: dark red leather rims around black holes
  for (const p of POCKETS) {
    const rr = p.r + 2;
    const rim = t.createRadialGradient(p.x, p.y, rr * 0.55, p.x, p.y, rr + 8);
    rim.addColorStop(0, '#000'); rim.addColorStop(0.62, '#120202'); rim.addColorStop(0.75, '#7a1010'); rim.addColorStop(0.92, '#4a0606'); rim.addColorStop(1, 'rgba(40,0,0,0)');
    t.fillStyle = rim; t.beginPath(); t.arc(p.x, p.y, rr + 8, 0, 7); t.fill();
  }
  // cushion shadow onto felt
  t.save(); t.beginPath(); t.rect(0, 0, W, H); t.clip();
  t.shadowColor = 'rgba(0,0,0,.55)'; t.shadowBlur = 16 * view.k * dpr;
  t.strokeStyle = 'rgba(0,0,0,.5)'; t.lineWidth = 10; t.strokeRect(-5, -5, W + 10, H + 10); t.restore();
  tableCache = c;
}
function roundRect(t, x, y, w, h, r) {
  t.beginPath(); t.moveTo(x + r, y); t.arcTo(x + w, y, x + w, y + h, r); t.arcTo(x + w, y + h, x, y + h, r); t.arcTo(x, y + h, x, y, r); t.arcTo(x, y, x + w, y, r); t.closePath();
}
function makeFelt() {
  const N = 160;
  const c = document.createElement('canvas'); c.width = c.height = N;
  const t = c.getContext('2d');
  const im = t.createImageData(N, N);
  for (let i = 0; i < im.data.length; i += 4) { const v = Math.random() * 30; im.data[i] = v; im.data[i + 1] = v * 1.2; im.data[i + 2] = v * 1.2; im.data[i + 3] = 18; }
  t.putImageData(im, 0, 0);
  // subtle damask flourish, tiled
  t.strokeStyle = 'rgba(160,230,230,.075)'; t.fillStyle = 'rgba(160,230,230,.05)'; t.lineWidth = 2;
  const motif = (cx, cy, s2) => {
    t.save(); t.translate(cx, cy); t.scale(s2, s2);
    for (const m of [1, -1]) {
      t.beginPath(); t.moveTo(0, -34); t.bezierCurveTo(m * 26, -30, m * 30, -6, m * 10, 0); t.bezierCurveTo(m * 30, 6, m * 26, 30, 0, 34); t.stroke();
      t.beginPath(); t.moveTo(0, -18); t.bezierCurveTo(m * 12, -12, m * 12, 12, 0, 18); t.stroke();
      t.beginPath(); t.arc(m * 18, -20, 4, 0, 7); t.stroke(); t.beginPath(); t.arc(m * 18, 20, 4, 0, 7); t.stroke();
    }
    t.beginPath(); t.ellipse(0, 0, 4, 9, 0, 0, 7); t.fill();
    t.restore();
  };
  motif(N / 2, N / 2, 1.1); motif(0, 0, 0.8); motif(N, 0, 0.8); motif(0, N, 0.8); motif(N, N, 0.8);
  feltPattern = c;
}

// ---------- drawing ----------
function draw() {
  if (!view) return;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, cv.width, cv.height);
  if (!tableCache) buildTable();
  g.drawImage(tableCache, 0, 0);
  const rpx = R * view.k * dpr;
  // shadows
  tableTransform();
  for (const b of balls) {
    if (!b.on && !sinking[b.n]) continue;
    if (b.x < -500) continue;
    const s = sinking[b.n] ? Math.max(0, 1 - sinking[b.n].t) : 1;
    g.fillStyle = 'rgba(0,0,0,.35)';
    g.beginPath(); g.ellipse(b.x + 3, b.y + 4, R * 1.05 * s, R * 0.95 * s, 0, 0, 7); g.fill();
  }
  const showAim = S && S.phase === 'aim' && !sim && (myTurn() || remoteAim);
  const A = myTurn() ? aim : remoteAim || aim;
  const cue = cueBall();
  if (showAim && cue) {
    const cpos = A.cue && S.ballInHand ? A.cue : cue;
    if (cpos.x > -500) drawGuide(cpos, A.ang, A.power);
  }
  // balls
  g.setTransform(1, 0, 0, 1, 0, 0);
  for (const b of balls) {
    let { x, y } = b;
    const sk = sinking[b.n];
    if (!b.on && !sk) continue;
    if (b.n === 0 && showAim && A.cue && S.ballInHand) ({ x, y } = A.cue);
    if (x < -500) continue;
    const key = b.n;
    let spr = sprites[key];
    if (!spr || spr.dirty) { spr = sprites[key] = { cv: renderBall(b.n, orient[b.n], rpx, view.portrait), dirty: false }; }
    const [sx, sy] = toScreen(x, y);
    const sc = sk ? Math.max(0.05, 1 - sk.t * 0.9) : 1;
    const sz = spr.cv.width * sc;
    g.globalAlpha = sk ? Math.max(0, 1 - sk.t) : 1;
    g.drawImage(spr.cv, sx * dpr - sz / 2, sy * dpr - sz / 2, sz, sz);
    g.globalAlpha = 1;
  }
  // ball-in-hand marker
  if (S && S.phase === 'aim' && S.ballInHand && myTurn()) {
    const p = aim.cue || cue;
    const [sx, sy] = toScreen(p.x, p.y);
    g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 2 * dpr; g.setLineDash([5 * dpr, 4 * dpr]);
    g.beginPath(); g.arc(sx * dpr, sy * dpr, rpx * 2, 0, 7); g.stroke(); g.setLineDash([]);
    g.fillStyle = '#fff'; g.font = `700 ${11 * dpr}px Inter`; g.textAlign = 'center';
    g.fillText('✋ drag to place', sx * dpr, sy * dpr - rpx * 2.6);
  }
  if (showAim && cue && (cue.x > -500 || A.cue)) drawCue(A.cue && S.ballInHand ? A.cue : cue, A.ang, A.power);
  drawControls();
}
function drawGuide(cpos, ang, power) {
  const dx = Math.cos(ang), dy = Math.sin(ang);
  const tr = traceAim(balls.filter((b) => b.n !== 0), cpos, dx, dy);
  tableTransform();
  g.lineWidth = 1.6; g.strokeStyle = 'rgba(255,255,255,.85)';
  g.beginPath(); g.moveTo(cpos.x + dx * R, cpos.y + dy * R); g.lineTo(tr.ghost.x, tr.ghost.y); g.stroke();
  g.beginPath(); g.arc(tr.ghost.x, tr.ghost.y, R, 0, 7); g.lineWidth = 1.6; g.stroke();
  if (tr.ball) {
    const legal = isLegalTarget(tr.ball.n);
    if (!legal) {
      g.strokeStyle = '#ff4d6a'; g.lineWidth = 2.5;
      g.beginPath(); g.moveTo(tr.ghost.x - 7, tr.ghost.y - 7); g.lineTo(tr.ghost.x + 7, tr.ghost.y + 7); g.moveTo(tr.ghost.x + 7, tr.ghost.y - 7); g.lineTo(tr.ghost.x - 7, tr.ghost.y + 7); g.stroke();
    } else {
      const L1 = 40 + 160 * tr.cut * tr.cut;
      g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 1.6;
      g.beginPath(); g.moveTo(tr.ball.x + tr.objDir.x * R, tr.ball.y + tr.objDir.y * R); g.lineTo(tr.ball.x + tr.objDir.x * (R + L1), tr.ball.y + tr.objDir.y * (R + L1)); g.stroke();
      const L2 = 20 + 70 * (1 - tr.cut);
      g.strokeStyle = 'rgba(255,255,255,.45)';
      g.beginPath(); g.moveTo(tr.ghost.x, tr.ghost.y); g.lineTo(tr.ghost.x + tr.cueDir.x * L2, tr.ghost.y + tr.cueDir.y * L2); g.stroke();
    }
  }
}
function drawCue(cpos, ang, power) {
  tableTransform();
  const pull = 10 + power * 150;
  const len = 620;
  g.save();
  g.translate(cpos.x, cpos.y); g.rotate(ang + Math.PI);
  // shadow
  g.save(); g.translate(6, 10); g.globalAlpha = 0.3; g.fillStyle = '#000';
  g.beginPath(); g.moveTo(R + pull, -3); g.lineTo(R + pull + len, -8); g.lineTo(R + pull + len, 8); g.lineTo(R + pull, 3); g.fill(); g.restore();
  const x0 = R + pull;
  const shaft = (x1, x2, w1, w2, fill) => { g.fillStyle = fill; g.beginPath(); g.moveTo(x1, -w1); g.lineTo(x2, -w2); g.lineTo(x2, w2); g.lineTo(x1, w1); g.closePath(); g.fill(); };
  const lg = (stops) => { const gr = g.createLinearGradient(0, -8, 0, 8); stops.forEach(([o, c]) => gr.addColorStop(o, c)); return gr; };
  shaft(x0, x0 + 5, 2.8, 2.9, '#3a7bd5');                                  // tip
  shaft(x0 + 5, x0 + 16, 2.9, 3.1, lg([[0, '#fff'], [0.5, '#e8e8e8'], [1, '#9c9c9c']])); // ferrule
  shaft(x0 + 16, x0 + 330, 3.1, 5.2, lg([[0, '#f8e7c4'], [0.45, '#e0bd84'], [1, '#8c6a3a']])); // maple shaft
  shaft(x0 + 330, x0 + 336, 5.2, 5.3, '#d9c08a');
  shaft(x0 + 336, x0 + 470, 5.3, 6.6, lg([[0, '#5a2b14'], [0.45, '#2a120a'], [1, '#100502']]));
  // inlay points
  g.fillStyle = '#e9d8ae';
  for (let i = 0; i < 4; i++) { const xi = x0 + 345 + i * 30; g.beginPath(); g.moveTo(xi, 0); g.lineTo(xi + 14, -4); g.lineTo(xi + 28, 0); g.lineTo(xi + 14, 4); g.fill(); }
  shaft(x0 + 470, x0 + 540, 6.6, 7.2, lg([[0, '#3d3d3d'], [0.45, '#151515'], [1, '#050505']])); // wrap
  shaft(x0 + 540, x0 + len, 7.2, 7.6, lg([[0, '#6a2f16'], [0.45, '#381709'], [1, '#160803']]));
  shaft(x0 + len - 4, x0 + len, 7.6, 7.6, '#111');
  g.restore();
}
function drawControls() {
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const m = view.meter;
  const mine = myTurn();
  const p = mine ? aim.power : (remoteAim?.power || 0);
  // power bar: metal frame, dark slot, colour fills down to where the cue is pulled
  g.globalAlpha = mine ? 1 : 0.45;
  roundRect(g, m.x, m.y, m.w, m.h, 10);
  const fr = g.createLinearGradient(m.x, 0, m.x + m.w, 0); fr.addColorStop(0, '#5d6b80'); fr.addColorStop(0.5, '#c9d3e0'); fr.addColorStop(1, '#4d596b');
  g.fillStyle = fr; g.fill();
  const inn = { x: m.x + 6, y: m.y + 6, w: m.w - 12, h: m.h - 12 };
  roundRect(g, inn.x, inn.y, inn.w, inn.h, 6); g.fillStyle = '#0a0f1a'; g.fill();
  const fillH = inn.h * p;
  if (fillH > 1) {
    const grd = g.createLinearGradient(0, inn.y, 0, inn.y + inn.h);
    grd.addColorStop(0, '#ffe74a'); grd.addColorStop(0.45, '#ffb020'); grd.addColorStop(0.8, '#ff6a10'); grd.addColorStop(1, '#e8261a');
    g.save(); roundRect(g, inn.x, inn.y, inn.w, fillH, 6); g.clip(); g.fillStyle = grd; g.fillRect(inn.x, inn.y, inn.w, inn.h);
    const sh = g.createLinearGradient(inn.x, 0, inn.x + inn.w, 0); sh.addColorStop(0, 'rgba(255,255,255,.35)'); sh.addColorStop(0.5, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(0,0,0,.2)');
    g.fillStyle = sh; g.fillRect(inn.x, inn.y, inn.w, inn.h); g.restore();
  }
  // the cue inside the slot (tip pointing up), slides down as you pull
  g.save(); roundRect(g, inn.x, inn.y, inn.w, inn.h, 6); g.clip();
  const cx = inn.x + inn.w / 2, cy = inn.y + fillH + 4;
  const cw = Math.max(4, inn.w * 0.32);
  const sg = g.createLinearGradient(cx - cw, 0, cx + cw, 0); sg.addColorStop(0, '#9c7240'); sg.addColorStop(0.5, '#f3dcae'); sg.addColorStop(1, '#8a6232');
  g.fillStyle = '#3a7bd5'; g.fillRect(cx - cw / 2, cy, cw, 4);
  g.fillStyle = '#f2f2f2'; g.fillRect(cx - cw / 2, cy + 4, cw, 7);
  g.fillStyle = sg; g.fillRect(cx - cw / 2 - 0.5, cy + 11, cw + 1, inn.h);
  g.fillStyle = '#2a1208'; g.fillRect(cx - cw / 2 - 1, cy + inn.h * 0.55, cw + 2, inn.h);
  g.restore();
  g.fillStyle = '#fff'; g.font = '800 10px Inter'; g.textAlign = 'center';
  if (mine && aim.power > 0.02) g.fillText(Math.round(aim.power * 100) + '%', m.x + m.w / 2, m.y - 6);
  g.globalAlpha = mine ? 1 : 0.4;
  // fine tune wheel
  const f = view.fine;
  roundRect(g, f.x, f.y, f.w, f.h, 10); g.fillStyle = '#0d1524'; g.fill(); g.strokeStyle = 'rgba(255,255,255,.14)'; g.lineWidth = 1.5; g.stroke();
  g.save(); roundRect(g, f.x + 3, f.y + 3, f.w - 6, f.h - 6, 8); g.clip();
  const wg = f.vertical ? g.createLinearGradient(f.x, 0, f.x + f.w, 0) : g.createLinearGradient(0, f.y, 0, f.y + f.h);
  wg.addColorStop(0, '#26344d'); wg.addColorStop(0.5, '#6f86a8'); wg.addColorStop(1, '#26344d');
  g.fillStyle = wg; g.fillRect(f.x, f.y, f.w, f.h);
  const off = ((aim.ang * 900) % 12 + 12) % 12;
  for (let i = -2; i < (f.vertical ? f.h : f.w) / 12 + 2; i++) {
    const pos = i * 12 + off;
    g.fillStyle = 'rgba(10,16,30,.7)';
    if (f.vertical) g.fillRect(f.x, f.y + pos, f.w, 3); else g.fillRect(f.x + pos, f.y, 3, f.h);
  }
  const sh = f.vertical ? g.createLinearGradient(0, f.y, 0, f.y + f.h) : g.createLinearGradient(f.x, 0, f.x + f.w, 0);
  sh.addColorStop(0, 'rgba(8,12,22,.95)'); sh.addColorStop(0.28, 'rgba(8,12,22,0)'); sh.addColorStop(0.72, 'rgba(8,12,22,0)'); sh.addColorStop(1, 'rgba(8,12,22,.95)');
  g.fillStyle = sh; g.fillRect(f.x, f.y, f.w, f.h);
  g.restore();
  g.globalAlpha = 1;
  // ball return tray: pocketed balls collect here
  const t = view.tray;
  if (t) {
    roundRect(g, t.x, t.y, t.w, t.h, t.w / 2);
    const tg = g.createLinearGradient(t.x, 0, t.x + t.w, 0); tg.addColorStop(0, '#2a3550'); tg.addColorStop(0.5, '#556784'); tg.addColorStop(1, '#2a3550');
    g.fillStyle = tg; g.fill();
    roundRect(g, t.x + 4, t.y + 4, t.w - 8, t.h - 8, t.w / 2 - 4); g.fillStyle = '#070b14'; g.fill();
    const potted = balls.filter((b) => !b.on && b.n !== 0 && !sinking[b.n]);
    const br = (t.w - 10) / 2;
    potted.forEach((b, i) => {
      const spr = sprites['t' + b.n] || (sprites['t' + b.n] = { cv: renderBall(b.n, initialOrient(b.n), br * dpr, false) });
      const y = t.y + t.h - 6 - br - i * (br * 2 + 1);
      if (y > t.y) g.drawImage(spr.cv, t.x + t.w / 2 - spr.cv.width / dpr / 2, y - spr.cv.height / dpr / 2, spr.cv.width / dpr, spr.cv.height / dpr);
    });
  }
}

// ---------- HUD ----------
function isLegalTarget(n) {
  if (!S) return true;
  const grp = S.groups[S.turn];
  if (S.breakShot) return true;
  if (!grp) return n !== 8;
  const left = balls.filter((b) => b.on && (grp === 'solids' ? isSolid(b.n) : isStripe(b.n))).length;
  if (left === 0) return n === 8;
  return grp === 'solids' ? isSolid(n) : isStripe(n);
}
function renderHud() {
  if (!S || S.phase === 'lobby') { hudEl.innerHTML = ''; return; }
  const side = (i) => {
    const id = S.seats[i];
    const grp = S.groups[i];
    const nums = grp === 'solids' ? [1, 2, 3, 4, 5, 6, 7] : grp === 'stripes' ? [9, 10, 11, 12, 13, 14, 15] : [];
    const eightLeft = grp && nums.every((n) => !balls.find((b) => b.n === n)?.on);
    const slots = (nums.length ? (eightLeft ? [8] : nums) : Array(7).fill(0)).map((n) => n
      ? `<i class="b ${isStripe(n) ? 'st' : ''} ${balls.find((b) => b.n === n)?.on ? '' : 'gone'}" style="--c:${colorOf(n)};background:radial-gradient(circle at 35% 30%, ${colorOf(n)}, ${colorOf(n)})"></i>`
      : '<i></i>').join('');
    const on = S.turn === i && S.phase !== 'over';
    return { bar: `<div class="ph ${i ? 'right' : 'left'}"><div class="bar">${on ? '<div class="timer" style="width:100%"></div>' : ''}<span>${esc(ctx.name(id))}${id === ctx.me ? ' (you)' : ''}</span></div><div class="slots">${i ? slots : slots}</div></div>`,
      av: `<div class="pav ${on ? 'on' : ''}">${avatar({ id, name: ctx.name(id) }, 56)}</div>` };
  };
  const a = side(0), b2 = side(1);
  hudEl.innerHTML = `${a.bar}${a.av}<div class="pmid"><div><b>${S.scores[0]}–${S.scores[1]}</b>WINS</div></div>${b2.av}${b2.bar}`;
}
let msgTimer;
function showMsg(t) {
  msgEl.textContent = t; msgEl.style.opacity = t ? 1 : 0;
  clearTimeout(msgTimer); msgTimer = setTimeout(() => { msgEl.style.opacity = 0; }, 4200);
}

// ---------- simulation playback ----------
function startSim(shot) {
  const before = shot.before.map((b) => ({ ...b }));
  sim = new PoolSim(before, shot);
  simNo = shot.no;
  balls = sim.b;
  simAcc = 0;
  aim.power = 0;
  ctx.sfx.cue(Math.min(1, Math.hypot(shot.vx, shot.vy) / 2600));
}
function stepSim(dt) {
  simAcc += Math.min(dt, 0.05);
  let n = 0;
  while (simAcc >= STEP && !sim.done && n < 40) { sim.step(); simAcc -= STEP; n++; }
  for (const c of sim.collisions) {
    if (c.type === 'ball') ctx.sfx.clack(c.v); else if (c.type === 'rail' && c.v > 60) ctx.sfx.rail(c.v); else if (c.type === 'pocket') ctx.sfx.pocket();
  }
  sim.collisions.length = 0;
  for (const b of sim.b) if (!b.on && !sinking[b.n] && b.prevOn !== false) { sinking[b.n] = { t: 0 }; }
  for (const b of sim.b) b.prevOn = b.on;
  if (sim.done) {
    const res = sim.result();
    const mine = S.lastShot?.by === ctx.me || (ctx.solo && S.lastShot?.by === 'cpu');
    const no = simNo;
    sim = null;
    if (mine) {
      const send = S.lastShot.by === 'cpu' ? (a) => ctx.sendAs('cpu', a) : (a) => ctx.send(a);
      send({ type: 'result', no, balls: res.balls, events: res.events });
    }
    if (pendingState) { const p = pendingState; pendingState = null; applyState(p); }
  }
}
function trackRotation(prev) {
  for (const b of balls) {
    const p = prev[b.n];
    if (!p) continue;
    const dx = b.x - p.x, dy = b.y - p.y;
    const d = Math.hypot(dx, dy);
    if (d > 0.01 && d < 200) {
      orient[b.n] = rotM(orient[b.n], -dy / d, dx / d, d / R);
      if (sprites[b.n]) sprites[b.n].dirty = true;
    }
  }
}

function frame(t) {
  const dt = lastT ? (t - lastT) / 1000 : 0;
  lastT = t;
  const prev = {};
  for (const b of balls) prev[b.n] = { x: b.x, y: b.y };
  if (sim) stepSim(dt);
  trackRotation(prev);
  for (const k of Object.keys(sinking)) { sinking[k].t += dt * 3.5; if (sinking[k].t > 1.2 && !sim) delete sinking[k]; }
  draw();
  requestAnimationFrame(frame);
}

// ---------- state ----------
function applyState(s) {
  const prevPhase = S?.phase;
  S = s;
  if (s.phase === 'lobby') { balls = s.balls.map((b) => ({ ...b })); return; }
  if (s.phase === 'rolling' && s.lastShot && s.lastShot.no !== simNo && !sim) { startSim(s.lastShot); renderHud(); return; }
  if (sim) { pendingState = s; return; }
  balls = s.balls.map((b) => ({ ...b }));
  for (const b of balls) if (!orient[b.n]) orient[b.n] = initialOrient(b.n);
  if (s.phase === 'aim') {
    remoteAim = null;
    const cue = cueBall();
    if (s.ballInHand) {
      if (!aim.cue || !validCuePlacement(balls, aim.cue.x, aim.cue.y, s.kitchen)) aim.cue = findSpot(s.kitchen, cue);
    } else aim.cue = null;
    if (myTurn()) {
      if (prevPhase !== 'aim' || s.turn !== lastTurnSeen) {
        const target = balls.filter((b) => b.on && b.n !== 0 && isLegalTarget(b.n)).sort((a, b2) => dist(a, cue) - dist(b2, cue))[0];
        const from = aim.cue || cue;
        if (target && from.x > -500) aim.ang = Math.atan2(target.y - from.y, target.x - from.x);
        ctx.sfx.pop();
      }
    }
    lastTurnSeen = s.turn;
    if (s.msg) showMsg(s.msg);
    maybeAI();
  }
  if (s.phase === 'over' && !overShown) {
    overShown = true;
    showMsg(s.msg);
    const won = s.winner === mySeat();
    setTimeout(() => {
      won ? ctx.sfx.win() : ctx.sfx.lose();
      resultCard(root, {
        title: won ? 'You win! 🎱' : mySeat() < 0 ? `${ctx.name(s.seats[s.winner])} wins` : 'You lose',
        sub: s.msg,
        buttons: mySeat() >= 0 ? [{ label: ctx.solo ? `Rematch (${{ easy: 'Easy', medium: 'Medium', hard: 'Hard' }[aiLevel('pool')]})` : 'Rematch', cls: 'green', onClick: () => ctx.send({ type: 'rematch' }) }, ...(ctx.solo ? difficultyButtons('pool', () => ctx.send({ type: 'rematch' })) : [])] : [],
      });
    }, 900);
  }
  if (s.phase !== 'over') { overShown = false; root.querySelector('.result-card')?.remove(); }
  renderHud();
}
let lastTurnSeen = -1;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function initialOrient(n) {
  // random-ish starting orientation so numbers face different ways like a real rack
  let M = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  M = rotM(M, 1, 0, (n * 0.37) % 0.5 - 0.25);
  M = rotM(M, 0, 1, (n * 0.53) % 0.5 - 0.25);
  return M;
}
function findSpot(kitchen, cue) {
  const tries = [[cue.x, cue.y], [HEAD_X * 0.6, H / 2], [HEAD_X * 0.5, H * 0.3], [HEAD_X * 0.5, H * 0.7], [W * 0.5, H / 2]];
  for (const [x, y] of tries) if (x > -500 && validCuePlacement(balls, x, y, kitchen)) return { x, y };
  for (let i = 0; i < 400; i++) {
    const x = R + Math.random() * ((kitchen ? HEAD_X : W) - 2 * R), y = R + Math.random() * (H - 2 * R);
    if (validCuePlacement(balls, x, y, kitchen)) return { x, y };
  }
  return { x: HEAD_X / 2, y: H / 2 };
}

// ---------- input ----------
function inRect(x, y, r, pad = 10) { return x >= r.x - pad && x <= r.x + r.w + pad && y >= r.y - pad && y <= r.y + r.h + pad; }
function onDown(e) {
  if (!myTurn()) return;
  const rect = cv.getBoundingClientRect();
  const x = e.clientX - rect.left, y = e.clientY - rect.top;
  cv.setPointerCapture(e.pointerId);
  if (inRect(x, y, view.meter, 16)) { dragging = { kind: 'power', y0: y }; return; }
  if (inRect(x, y, view.fine, 10)) { dragging = { kind: 'fine', x0: x, y0: y, a0: aim.ang }; return; }
  const [tx, ty] = toTable(x, y);
  const cue = S.ballInHand ? aim.cue : cueBall();
  if (S.ballInHand && dist({ x: tx, y: ty }, cue) < R * 3) { dragging = { kind: 'place' }; return; }
  dragging = { kind: 'aim' };
  aim.ang = Math.atan2(ty - cue.y, tx - cue.x);
}
function onMove(e) {
  if (!dragging || !myTurn()) return;
  const rect = cv.getBoundingClientRect();
  const x = e.clientX - rect.left, y = e.clientY - rect.top;
  if (dragging.kind === 'power') {
    aim.power = Math.max(0, Math.min(1, (y - view.meter.y - 10) / (view.meter.h - 20)));
  } else if (dragging.kind === 'fine') {
    const d = view.fine.vertical ? y - dragging.y0 : x - dragging.x0;
    aim.ang = dragging.a0 + d * 0.0016;
  } else if (dragging.kind === 'place') {
    const [tx, ty] = toTable(x, y);
    if (validCuePlacement(balls, tx, ty, S.kitchen)) aim.cue = { x: tx, y: ty };
  } else {
    const [tx, ty] = toTable(x, y);
    const cue = S.ballInHand ? aim.cue : cueBall();
    aim.ang = Math.atan2(ty - cue.y, tx - cue.x);
  }
  relayAim();
}
function onUp() {
  if (!dragging) return;
  const kind = dragging.kind;
  dragging = null;
  if (kind === 'power' && myTurn()) {
    if (aim.power > 0.03) shoot(aim.power);
    else aim.power = 0;
  }
  relayAim(true);
}
function shoot(power) {
  const v = VMAX * Math.pow(power, 1.25);
  const shot = { vx: Math.cos(aim.ang) * v, vy: Math.sin(aim.ang) * v, spinX: aim.spinX, spinY: aim.spinY, cue: S.ballInHand ? aim.cue : null };
  aim.spinX = 0; aim.spinY = 0; paintSpin();
  ctx.send({ type: 'shoot', shot });
}
function relayAim(force) {
  const t = performance.now();
  if (!force && t - lastRelay < 60) return;
  lastRelay = t;
  ctx.relay('aim', { ang: aim.ang, power: aim.power, cue: S.ballInHand ? aim.cue : null });
}
function paintSpin() {
  const i = spinBtn.querySelector('i');
  i.style.left = 50 + aim.spinX * 34 + '%'; i.style.top = 50 - aim.spinY * 34 + '%';
}
function openSpin() {
  if (!myTurn()) return;
  const pad = document.createElement('div'); pad.className = 'spin-pad';
  pad.innerHTML = '<div><div class="big"><i></i></div><div class="lbl">Tap to set spin · top = follow · bottom = draw</div></div>';
  root.append(pad);
  const big = pad.querySelector('.big'), dot = pad.querySelector('.big i');
  const paint = () => { dot.style.left = 50 + aim.spinX * 40 + '%'; dot.style.top = 50 - aim.spinY * 40 + '%'; };
  paint();
  const set = (e) => {
    const r = big.getBoundingClientRect();
    let x = ((e.clientX - r.left) / r.width - 0.5) * 2, y = -((e.clientY - r.top) / r.height - 0.5) * 2;
    const l = Math.hypot(x, y); if (l > 0.8) { x *= 0.8 / l; y *= 0.8 / l; }
    aim.spinX = x / 0.8; aim.spinY = y / 0.8; paint(); paintSpin();
  };
  let down = false;
  big.onpointerdown = (e) => { down = true; set(e); };
  big.onpointermove = (e) => { if (down) set(e); };
  big.onpointerup = () => { down = false; setTimeout(() => pad.remove(), 150); };
  pad.onclick = (e) => { if (e.target === pad) pad.remove(); };
}

// ---------- computer opponent (solo) ----------
function maybeAI() {
  if (!ctx.solo || aiBusy || !S || S.phase !== 'aim' || S.seats[S.turn] !== 'cpu') return;
  aiBusy = true;
  const plan = planShot();
  const start = aim.ang, t0 = performance.now();
  remoteAim = { ang: start, power: 0, cue: plan.cue };
  const animate = () => {
    const k = Math.min(1, (performance.now() - t0) / 900);
    const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    let d = plan.ang - start; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
    remoteAim.ang = start + d * e;
    if (k < 1) return requestAnimationFrame(animate);
    let p = 0;
    const pull = () => {
      p += 0.04; remoteAim.power = Math.min(plan.power, p);
      if (p < plan.power) return requestAnimationFrame(pull);
      setTimeout(() => {
        const v = VMAX * Math.pow(plan.power, 1.25);
        ctx.sendAs('cpu', { type: 'shoot', shot: { vx: Math.cos(plan.ang) * v, vy: Math.sin(plan.ang) * v, spinX: 0, spinY: plan.spinY, cue: S.ballInHand ? plan.cue : null } });
        aiBusy = false;
      }, 220);
    };
    setTimeout(pull, 250);
  };
  setTimeout(animate, 700);
}
function planShot() {
  const legal = balls.filter((b) => b.on && b.n !== 0 && isLegalTarget(b.n));
  const others = (ex) => balls.filter((b) => b.on && b.n !== 0 && b !== ex);
  const clear = (a, b, ex) => others(ex).every((o) => segDist(o, a, b) > 2 * R + 1);
  const evalFrom = (cue) => {
    let best = null;
    if (S.breakShot) {
      const apex = balls.find((b) => b.n === 1) || legal[0];
      return { ang: Math.atan2(apex.y - cue.y + (Math.random() - 0.5) * 6, apex.x - cue.x), power: 1, score: 1, spinY: 0 };
    }
    for (const b of legal) for (const p of POCKETS) {
      const px = p.x + (W / 2 - p.x) * 0.04, py = p.y + (H / 2 - p.y) * 0.08;
      let dx = px - b.x, dy = py - b.y; const dl = Math.hypot(dx, dy); dx /= dl; dy /= dl;
      const gx = b.x - dx * 2 * R, gy = b.y - dy * 2 * R;
      let cx = gx - cue.x, cy = gy - cue.y; const cl = Math.hypot(cx, cy); cx /= cl; cy /= cl;
      const cut = cx * dx + cy * dy;
      if (cut < 0.3) continue;
      if (!clear(cue, { x: gx, y: gy }, b) || !clear(b, { x: px, y: py }, b)) continue;
      const score = cut * 2 - (cl + dl) / 1400;
      if (!best || score > best.score) {
        const power = Math.min(1, 0.32 + ((cl + dl * 1.6) / 2600) / Math.max(0.4, cut));
        best = { ang: Math.atan2(cy, cx), power, score, spinY: dl < 200 ? -0.3 : 0.2 };
      }
    }
    return best;
  };
  let cue = cueBall(), plan;
  if (S.ballInHand) {
    let bestCue = null;
    for (let i = 0; i < 60; i++) {
      const spot = findSpot(S.kitchen, { x: -1000, y: 0 });
      const p2 = evalFrom(spot);
      if (p2 && (!plan || p2.score > plan.score)) { plan = p2; bestCue = spot; }
      if (aiLevel('pool') === 'easy' && plan) break;
    }
    cue = bestCue || findSpot(S.kitchen, { x: -1000, y: 0 });
    plan = plan || null;
    if (plan) plan.cue = cue;
  } else plan = evalFrom(cue);
  if (!plan) {
    const t = legal.sort((a, b) => dist(a, cue) - dist(b, cue))[0] || balls.find((b) => b.n === 8);
    plan = { ang: Math.atan2(t.y - cue.y, t.x - cue.x), power: 0.55, spinY: 0, cue };
  }
  const lvl = aiLevel('pool');
  const aimErr = { easy: 0.075, medium: 0.026, hard: 0.006 }[lvl] ?? 0.026;
  plan.ang += (Math.random() - 0.5) * aimErr;
  if (lvl === 'easy') plan.power = Math.min(1, Math.max(0.25, plan.power * (0.75 + Math.random() * 0.6)));
  if (lvl === 'medium') plan.power = Math.min(1, plan.power * (0.9 + Math.random() * 0.2));
  plan.cue = plan.cue || (S.ballInHand ? cue : null);
  return plan;
}
function segDist(o, a, b) {
  const ex = b.x - a.x, ey = b.y - a.y, l2 = ex * ex + ey * ey;
  let t = ((o.x - a.x) * ex + (o.y - a.y) * ey) / l2; t = Math.max(0, Math.min(1, t));
  return Math.hypot(o.x - (a.x + ex * t), o.y - (a.y + ey * t));
}

export default {
  bots: [{ id: 'cpu', name: 'Computer' }],
  lobby(el, s, c) { if (c.solo) difficultyLobby(el, 'pool'); else el.innerHTML = ''; },
  mount(stage, c) {
    ctx = c;
    root = document.createElement('div'); root.className = 'pool';
    root.innerHTML = '<canvas></canvas><div class="pool-hud"></div><div class="pool-msg" style="opacity:0"></div><button class="spin-btn" aria-label="Cue ball spin"><i></i></button>';
    stage.append(root);
    cv = root.querySelector('canvas'); g = cv.getContext('2d');
    hudEl = root.querySelector('.pool-hud'); msgEl = root.querySelector('.pool-msg'); spinBtn = root.querySelector('.spin-btn');
    spinBtn.onclick = openSpin;
    makeFelt();
    for (let n = 0; n < 16; n++) orient[n] = initialOrient(n);
    layout();
    new ResizeObserver(layout).observe(root);
    cv.addEventListener('pointerdown', onDown);
    cv.addEventListener('pointermove', onMove);
    cv.addEventListener('pointerup', onUp);
    cv.addEventListener('pointercancel', onUp);
    ctx.onRelay(({ ev, data }) => { if (ev === 'aim' && S?.phase === 'aim' && !myTurn()) remoteAim = data; });
    requestAnimationFrame(frame);
  },
  update({ s }) { applyState(s); },
};
