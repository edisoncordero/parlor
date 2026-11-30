// First-person 3D horror for the Escape Room "Horror" theme.
// Walk the house with a flashlight, read the bloody writing, open doors — and survive what's behind them.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { css } from './common.js';
import { h, esc } from '/js/ui.js';
import { HORROR, CHARACTERS } from '/shared/escape-content.js';
import { musicTrack, setIntensity } from '/js/sfx.js';

const A = (n) => `/assets/horror/${n}.webp`;
const EYE = 1.62;

css('h3d', `
.h3d { position:absolute; inset:0; background:#000; overflow:hidden; touch-action:none; user-select:none; -webkit-user-select:none; }
.h3d canvas { position:absolute; inset:0; width:100% !important; height:100% !important; display:block; }
.h3d-cross { position:absolute; left:50%; top:50%; width:4px; height:4px; margin:-2px 0 0 -2px; border-radius:50%; background:rgba(255,255,255,.55); pointer-events:none; z-index:3; transition:transform .15s; }
.h3d-cross.on { transform:scale(2.2); background:#fff; }
.h3d-prompt { position:absolute; left:50%; top:calc(50% + 28px); transform:translateX(-50%); z-index:3; font:400 16px 'Special Elite', monospace; color:#e8e0cc; text-shadow:0 2px 6px #000; pointer-events:none; white-space:nowrap; opacity:0; transition:opacity .15s; }
.h3d-prompt b { display:inline-block; border:1px solid rgba(255,255,255,.5); border-radius:5px; padding:0 6px; margin-right:6px; font-family:Inter; font-size:12px; }
.h3d-title { position:absolute; left:50%; top:22%; transform:translateX(-50%); z-index:4; font:400 clamp(26px,5vw,44px) 'Special Elite', monospace; color:#d9d0bb; letter-spacing:3px; text-shadow:0 0 20px #000; pointer-events:none; opacity:0; transition:opacity 1.2s; text-align:center; }
.h3d-fade { position:absolute; inset:0; background:#000; z-index:5; pointer-events:none; opacity:1; transition:opacity .7s; }
.h3d-lock { position:absolute; inset:0; z-index:6; display:grid; place-items:center; background:rgba(0,0,0,.55); cursor:pointer; }
.h3d-lock div { font:400 20px 'Special Elite', monospace; color:#eee; text-align:center; line-height:1.6; }
.h3d-joy { position:absolute; left:22px; bottom:26px; width:130px; height:130px; border-radius:50%; border:2px solid rgba(255,255,255,.18); background:rgba(255,255,255,.04); z-index:4; display:none; }
.h3d-joy i { position:absolute; left:50%; top:50%; width:56px; height:56px; margin:-28px 0 0 -28px; border-radius:50%; background:rgba(255,255,255,.22); }
.h3d-btns { position:absolute; right:18px; bottom:30px; z-index:4; display:none; flex-direction:column; gap:12px; align-items:flex-end; }
.h3d-btns button { width:74px; height:74px; border-radius:50%; background:rgba(255,255,255,.12); border:2px solid rgba(255,255,255,.25); color:#fff; font:800 12px Inter; }
.h3d-btns button.go { background:rgba(180,20,20,.55); border-color:rgba(255,90,90,.7); }
.h3d.touch .h3d-joy, .h3d.touch .h3d-btns { display:flex; }
.h3d.touch .h3d-joy { display:block; }
/* glitch jump scare (Unmourned-style) */
.gs { position:absolute; inset:0; z-index:40; background:#000; overflow:hidden; pointer-events:none; }
.gs.hold { pointer-events:auto; }
.gs img { position:absolute; left:50%; top:54%; height:118%; transform:translate(-50%,-50%) scale(.55); opacity:0; }
.gs .m { mix-blend-mode:screen; filter:brightness(1.2) sepia(1) saturate(9) hue-rotate(250deg); }
.gs .g { mix-blend-mode:screen; filter:brightness(1.1) sepia(1) saturate(9) hue-rotate(60deg); }
.gs.go img.b { animation:gsB 1.25s steps(1) forwards; }
.gs.go img.m { animation:gsM 1.25s steps(1) forwards; }
.gs.go img.g { animation:gsG 1.25s steps(1) forwards; }
.gs .slice { position:absolute; left:0; right:0; height:9%; background:inherit; }
.gs .scan { position:absolute; inset:0; background:repeating-linear-gradient(0deg, rgba(0,0,0,.35) 0 2px, transparent 2px 4px); mix-blend-mode:multiply; }
.gs .flash { position:absolute; inset:0; background:#fff; opacity:0; }
.gs.go .flash { animation:gsF .25s steps(2) forwards; }
@keyframes gsF { 0% { opacity:.85 } 50% { opacity:.1 } 100% { opacity:0 } }
@keyframes gsB { 0% { opacity:1; transform:translate(-50%,-50%) scale(.6) } 6% { transform:translate(-50%,-50%) scale(1.02) } 12% { transform:translate(-47%,-52%) scale(1.06) } 18% { transform:translate(-53%,-49%) scale(1.05) } 26% { transform:translate(-49%,-51%) scale(1.09) } 34% { transform:translate(-51%,-48%) scale(1.07) } 46% { transform:translate(-50%,-50%) scale(1.1) } 60% { transform:translate(-52%,-51%) scale(1.12); opacity:.9 } 78% { opacity:.25 } 84% { opacity:.7 } 100% { opacity:0 } }
@keyframes gsM { 0% { opacity:0 } 6% { opacity:.7; transform:translate(-45%,-50%) scale(1.03) } 18% { transform:translate(-56%,-51%) scale(1.06) } 34% { opacity:.5; transform:translate(-46%,-49%) scale(1.08) } 60% { transform:translate(-54%,-50%) scale(1.12) } 100% { opacity:0 } }
@keyframes gsG { 0% { opacity:0 } 6% { opacity:.6; transform:translate(-55%,-49%) scale(1.03) } 18% { transform:translate(-44%,-52%) scale(1.06) } 34% { opacity:.45; transform:translate(-54%,-50%) scale(1.08) } 60% { transform:translate(-47%,-50%) scale(1.12) } 100% { opacity:0 } }
.gs .card { position:absolute; inset:0; display:grid; place-items:center; text-align:center; padding:20px; opacity:0; transition:opacity .8s; }
.gs .card.on { opacity:1; }
.gs .card h1 { font:400 clamp(38px,10vw,88px) Nosifer, Creepster, serif; color:#b30000; margin:0; text-shadow:0 0 30px #600; line-height:1.05; }
.gs .card p { font:400 18px 'Special Elite', monospace; color:#ddd; margin:10px auto 22px; max-width:540px; }
`);

// ---------- procedural textures ----------
const texCache = {};
function canvasTex(key, w, hgt, draw, repeat = [1, 1], srgb = true) {
  if (!texCache[key]) {
    const c = document.createElement('canvas'); c.width = w; c.height = hgt;
    draw(c.getContext('2d'), w, hgt);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    texCache[key] = t;
  }
  const t = texCache[key].clone(); t.needsUpdate = true; t.repeat.set(repeat[0], repeat[1]);
  return t;
}
const rnd = (a, b) => a + Math.random() * (b - a);
function stains(g, w, hgt, n = 30, col = '60,45,20') {
  for (let i = 0; i < n; i++) {
    const x = Math.random() * w, y = Math.random() * hgt, r = rnd(20, 140);
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(${col},${rnd(0.08, 0.25)})`); gr.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < 8; i++) { // drip streaks
    const x = Math.random() * w; g.fillStyle = `rgba(${col},${rnd(0.06, 0.16)})`; g.fillRect(x, Math.random() * hgt * 0.4, rnd(2, 6), rnd(80, hgt));
  }
}
function noise(g, w, hgt, a = 30) {
  const im = g.getImageData(0, 0, w, hgt);
  for (let i = 0; i < im.data.length; i += 4) { const v = (Math.random() - 0.5) * a; im.data[i] += v; im.data[i + 1] += v; im.data[i + 2] += v; }
  g.putImageData(im, 0, 0);
}
const TEX = {
  wallpaper: (base, ink, rep) => canvasTex('wp' + base + ink, 512, 512, (g, w, hgt) => {
    g.fillStyle = base; g.fillRect(0, 0, w, hgt);
    g.strokeStyle = ink; g.fillStyle = ink; g.lineWidth = 3;
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      const cx = x * 128 + (y % 2) * 64, cy = y * 128 + 64;
      g.save(); g.translate(cx, cy); g.globalAlpha = 0.28;
      for (const m of [1, -1]) {
        g.beginPath(); g.moveTo(0, -40); g.bezierCurveTo(m * 30, -34, m * 34, -6, m * 10, 0); g.bezierCurveTo(m * 34, 6, m * 30, 34, 0, 40); g.stroke();
        g.beginPath(); g.ellipse(m * 20, -22, 5, 9, m * 0.6, 0, 7); g.fill(); g.beginPath(); g.ellipse(m * 20, 22, 5, 9, -m * 0.6, 0, 7); g.fill();
      }
      g.beginPath(); g.ellipse(0, 0, 5, 12, 0, 0, 7); g.fill();
      g.restore();
    }
    for (let x = 0; x < w; x += 64) { g.fillStyle = 'rgba(0,0,0,.05)'; g.fillRect(x, 0, 2, hgt); }
    stains(g, w, hgt, 24); noise(g, w, hgt, 26);
  }, rep),
  wood: (rep) => canvasTex('wood', 512, 512, (g, w, hgt) => {
    const pw = w / 6;
    for (let i = 0; i < 6; i++) {
      const l = rnd(0.75, 1);
      g.fillStyle = `rgb(${Math.round(92 * l)},${Math.round(58 * l)},${Math.round(34 * l)})`; g.fillRect(i * pw, 0, pw, hgt);
      for (let k = 0; k < 30; k++) { g.strokeStyle = `rgba(30,15,5,${rnd(0.05, 0.2)})`; g.lineWidth = rnd(0.5, 2); g.beginPath(); const x = i * pw + Math.random() * pw; g.moveTo(x, 0); g.bezierCurveTo(x + rnd(-6, 6), hgt / 3, x + rnd(-6, 6), hgt * 0.66, x, hgt); g.stroke(); }
      g.fillStyle = 'rgba(10,5,0,.7)'; g.fillRect(i * pw, 0, 2, hgt);
      g.fillRect(i * pw, (i * 97) % hgt, pw, 2);
    }
    stains(g, w, hgt, 14, '20,10,0'); noise(g, w, hgt, 20);
  }, rep),
  carpet: (rep) => canvasTex('carpet', 256, 256, (g, w, hgt) => {
    g.fillStyle = '#5a2a1c'; g.fillRect(0, 0, w, hgt);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      g.save(); g.translate(x * 64 + 32, y * 64 + 32); g.strokeStyle = '#a0622a'; g.lineWidth = 4;
      g.beginPath(); g.arc(0, 0, 18, 0, 7); g.stroke(); g.strokeStyle = '#2d4a2a'; g.beginPath(); g.arc(0, 0, 9, 0, 7); g.stroke(); g.restore();
    }
    stains(g, w, hgt, 12, '10,5,0'); noise(g, w, hgt, 34);
  }, rep),
  concrete: (rep) => canvasTex('concrete', 512, 512, (g, w, hgt) => {
    g.fillStyle = '#6f6c66'; g.fillRect(0, 0, w, hgt);
    for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '30,30,30' : '200,200,190'},${rnd(0.02, 0.1)})`; const r = rnd(1, 8); g.fillRect(Math.random() * w, Math.random() * hgt, r, r); }
    stains(g, w, hgt, 30, '25,22,18'); noise(g, w, hgt, 40);
  }, rep),
  plaster: (rep) => canvasTex('plaster', 256, 256, (g, w, hgt) => { g.fillStyle = '#8b857a'; g.fillRect(0, 0, w, hgt); stains(g, w, hgt, 14, '50,40,20'); noise(g, w, hgt, 22); }, rep),
  tiles: (rep) => canvasTex('tiles', 256, 256, (g, w, hgt) => {
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? '#c9c0a8' : '#3b3a36'; g.fillRect(x * 64, y * 64, 64, 64); }
    g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 2; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, hgt); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); }
    stains(g, w, hgt, 10, '40,25,10'); noise(g, w, hgt, 24);
  }, rep),
  door: () => canvasTex('door', 256, 512, (g, w, hgt) => {
    g.fillStyle = '#4a2e1a'; g.fillRect(0, 0, w, hgt);
    for (let k = 0; k < 60; k++) { g.strokeStyle = `rgba(20,10,4,${rnd(0.05, 0.2)})`; g.beginPath(); const x = Math.random() * w; g.moveTo(x, 0); g.lineTo(x + rnd(-4, 4), hgt); g.stroke(); }
    g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 6;
    g.strokeRect(30, 30, w - 60, hgt * 0.42); g.strokeRect(30, hgt * 0.5, w - 60, hgt * 0.44);
    g.strokeStyle = 'rgba(255,220,180,.1)'; g.lineWidth = 2; g.strokeRect(34, 34, w - 68, hgt * 0.42 - 8);
    stains(g, w, hgt, 10, '15,8,2'); noise(g, w, hgt, 20);
  }),
  blinds: () => canvasTex('blinds', 256, 256, (g, w, hgt) => {
    for (let y = 0; y < hgt; y += 12) { const gr = g.createLinearGradient(0, y, 0, y + 12); gr.addColorStop(0, '#d8d2c2'); gr.addColorStop(1, '#8a8474'); g.fillStyle = gr; g.fillRect(0, y, w, 11); g.fillStyle = '#111'; g.fillRect(0, y + 11, w, 1); }
    noise(g, w, hgt, 18);
  }),
  clock: () => canvasTex('clock', 256, 96, (g, w, hgt) => { g.fillStyle = '#0b0302'; g.fillRect(0, 0, w, hgt); g.fillStyle = '#ff2a10'; g.font = 'bold 70px "Courier New", monospace'; g.textAlign = 'center'; g.fillText('11:48', w / 2, 72); }),
};
function bloodTexture(text, digit) {
  const c = document.createElement('canvas');
  const fs = digit ? 300 : 120;
  const g0 = c.getContext('2d'); g0.font = `${fs}px Creepster, Nosifer, serif`;
  const tw = Math.min(1900, g0.measureText(text).width + 80);
  c.width = Math.max(256, tw); c.height = digit ? 420 : 260;
  const g = c.getContext('2d');
  g.font = `${fs}px ${digit ? 'Nosifer, Creepster' : 'Creepster, Nosifer'}, serif`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  if (g.measureText(text).width > c.width - 40) { const k = (c.width - 40) / g.measureText(text).width; g.font = `${fs * k}px Creepster, serif`; }
  g.fillStyle = '#7a0000'; g.shadowColor = 'rgba(60,0,0,.9)'; g.shadowBlur = 8;
  g.fillText(text, c.width / 2, c.height * 0.42);
  g.shadowBlur = 0;
  for (let i = 0; i < (digit ? 8 : 22); i++) { // drips
    const x = rnd(40, c.width - 40), y = c.height * 0.5, l = rnd(20, c.height * 0.45), wdt = rnd(2, 6);
    g.fillStyle = `rgba(110,0,0,${rnd(0.6, 0.95)})`; g.fillRect(x, y, wdt, l); g.beginPath(); g.arc(x + wdt / 2, y + l, wdt * 0.9, 0, 7); g.fill();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return { tex: t, aspect: c.width / c.height };
}

// ---------- 3D layouts for each room of the house ----------
const LAYOUT = {
  bedroom: { W: 5, D: 6, H: 2.7, wall: ['#7b7356', '#4e3c2a'], floor: 'carpet', bulbs: [[0, -3, 0.9]], spawn: [0, -1.1, 0],
    doors: { window: { wall: 'left', u: 0.5, type: 'window' }, closet: { wall: 'right', u: 0.72, type: 'closet' }, door: { wall: 'front', u: 0.72, type: 'door' } },
    blood: [{ wall: 'back', u: 0.5, v: 0.7 }, { wall: 'right', u: 0.3, v: 0.62 }], digit: { wall: 'left', u: 0.85, v: 0.45 },
    props: ['bed:-1.1:-4.9', 'dresser:1.95:-2.2', 'photo:back:0.15:scene_36', 'photo:right:0.08:scene_33'],
    events: ['hatman'] },
  hall: { W: 2.3, D: 13, H: 2.6, wall: ['#5a6247', '#2f3424'], floor: 'carpet', bulbs: [[0, -2.5, 0.7], [0, -7, 0.5], [0, -11.6, 1.2]], spawn: [0, -0.8, 0],
    doors: { left: { wall: 'left', u: 0.48, type: 'door' }, bath: { wall: 'right', u: 0.72, type: 'door' }, stairs: { wall: 'back', u: 0.5, type: 'stairsdown' } },
    blood: [{ wall: 'left', u: 0.22, v: 0.62 }, { wall: 'right', u: 0.45, v: 0.6 }], digit: { wall: 'right', u: 0.18, v: 0.5 },
    props: ['photo:left:0.7:scene_83', 'photo:right:0.3:scene_72', 'photo:left:0.88:scene_25', 'table:0.85:-4.2'],
    events: ['widow'] },
  stairs: { W: 3.6, D: 7, H: 3.2, wall: ['#6a6458', '#3a352c'], floor: 'wood', bulbs: [[0, -3.8, 0.6]], spawn: [0, -1, 0],
    doors: { up: { wall: 'left', u: 0.55, type: 'stairsup' }, attic: { wall: 'ceiling', u: 0.5, v: 0.6, type: 'hatch' }, down: { wall: 'back', u: 0.5, type: 'stairsdown' } },
    blood: [{ wall: 'right', u: 0.4, v: 0.6 }, { wall: 'back', u: 0.5, v: 0.8 }], digit: { wall: 'right', u: 0.78, v: 0.5 },
    props: ['photo:right:0.15:scene_57', 'photo:left:0.15:scene_44'],
    events: ['crawler'] },
  front: { W: 6, D: 7, H: 2.8, wall: ['#6d5a3f', '#3d2b1a'], floor: 'wood', bulbs: [[0, -2.2, 0.8], [-1.4, -6.4, 0.25]], spawn: [0.4, -1, 0],
    doors: { frontdoor: { wall: 'left', u: 0.45, type: 'frontdoor' }, living: { wall: 'back', u: 0.3, type: 'arch' }, kitchen: { wall: 'right', u: 0.55, type: 'door' } },
    blood: [{ wall: 'back', u: 0.75, v: 0.72 }, { wall: 'left', u: 0.82, v: 0.6 }, { wall: 'right', u: 0.25, v: 0.6 }], digit: { wall: 'front', u: 0.25, v: 0.55 },
    props: ['photo:right:0.85:scene_79', 'coat:2.6:-1.2'],
    events: ['brothers'] },
  kitchen: { W: 5, D: 5.5, H: 2.6, wall: ['#a39a72', '#5d6a4a'], floor: 'tiles', bulbs: [[0, -2.8, 0.9]], spawn: [0, -0.9, 0],
    doors: { basement: { wall: 'left', u: 0.45, type: 'door' }, pantry: { wall: 'back', u: 0.25, type: 'door' }, guest: { wall: 'right', u: 0.6, type: 'door' } },
    blood: [{ wall: 'back', u: 0.68, v: 0.72 }, { wall: 'left', u: 0.82, v: 0.6 }, { wall: 'front', u: 0.5, v: 0.7 }],
    props: ['counter:-2.15:-2.9', 'table:0.4:-3', 'fridge:1.9:-4.8', 'photo:right:0.2:scene_90'],
    events: ['runner'] },
  guest: { W: 4.6, D: 5.2, H: 2.6, wall: ['#7a5f5f', '#3e2a2a'], floor: 'carpet', bulbs: [[0, -2.6, 0.5]], spawn: [-0.4, -1.6, 0],
    doors: { bed: { wall: 'floor', x: 1.2, z: -3.6, type: 'underbed' }, wardrobe: { wall: 'right', u: 0.35, type: 'closet' }, backwards: { wall: 'front', u: 0.3, type: 'door' } },
    blood: [{ wall: 'left', u: 0.5, v: 0.62 }, { wall: 'back', u: 0.35, v: 0.75 }, { wall: 'front', u: 0.72, v: 0.65 }],
    props: ['bed:1.2:-3.9', 'dresser:-1.0:-4.85:back', 'photo:left:0.15:scene_104'],
    events: ['elf'] },
  backdoor: { W: 2.4, D: 12, H: 2.6, wall: null, floor: 'concrete', bulbs: [[0, -2, 0.9], [0, -6.5, 0.4], [0, -10.8, 1.1]], spawn: [0, -0.8, 0],
    doors: { lock: { wall: 'back', u: 0.5, type: 'lockdoor' } },
    blood: [{ wall: 'left', u: 0.75, v: 0.62 }, { wall: 'right', u: 0.75, v: 0.62 }],
    props: ['photo:left:0.3:scene_95', 'photo:right:0.5:scene_93'],
    events: ['milkman'] },
};

// ---------- engine ----------
export function createHorror3D(container, ctx, hooks) {
  const root = h(`<div class="h3d">
    <div class="h3d-cross"></div><div class="h3d-prompt"></div><div class="h3d-title"></div><div class="h3d-fade"></div>
    <div class="h3d-joy"><i></i></div><div class="h3d-btns"><button data-run>RUN</button><button class="go" data-use>OPEN</button></div>
  </div>`);
  container.append(root);
  const touch = matchMedia('(pointer: coarse)').matches;
  if (touch) root.classList.add('touch');
  const els = { cross: root.querySelector('.h3d-cross'), prompt: root.querySelector('.h3d-prompt'), title: root.querySelector('.h3d-title'), fade: root.querySelector('.h3d-fade'), joy: root.querySelector('.h3d-joy'), knob: root.querySelector('.h3d-joy i') };

  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, touch ? 1.25 : 1.5));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  root.prepend(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#000');
  scene.fog = new THREE.FogExp2('#000000', 0.11);
  const camera = new THREE.PerspectiveCamera(72, 1, 0.05, 60);
  camera.rotation.order = 'YXZ';
  scene.add(camera);
  scene.add(new THREE.HemisphereLight('#2a2a2a', '#080604', 0.05));

  // flashlight
  const flash = new THREE.SpotLight('#fff1d6', 22, 14, 0.56, 0.85, 1.7);
  flash.castShadow = true; flash.shadow.mapSize.set(1024, 1024); flash.shadow.bias = -0.0008; flash.shadow.camera.near = 0.2;
  const flashTarget = new THREE.Object3D();
  scene.add(flash, flashTarget); flash.target = flashTarget;
  const fill = new THREE.PointLight('#ffe4c0', 0.5, 3.2, 2); camera.add(fill); fill.position.set(0, 0, 0.2);

  // post: grain, vignette, chromatic split + glitch
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const post = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uGlitch: { value: 0 }, uHurt: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime, uGlitch, uHurt; uniform vec2 uRes; varying vec2 vUv;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
      void main(){
        vec2 uv = vUv;
        float slice = step(0.75, hash(vec2(floor(uv.y * 24.0), floor(uTime * 18.0))));
        uv.x += (hash(vec2(floor(uv.y * 24.0), floor(uTime * 30.0))) - 0.5) * 0.12 * uGlitch * slice;
        float ca = 0.0018 + uGlitch * 0.02;
        vec2 d = (uv - 0.5) * ca;
        vec3 col = vec3(texture2D(tDiffuse, uv + d).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv - d).b);
        if (uGlitch > 0.01) { col.r += uGlitch * 0.25 * slice; col.b += uGlitch * 0.3 * (1.0 - slice) * step(0.5, hash(uv * uTime)); }
        float l = dot(col, vec3(0.299, 0.587, 0.114));
        col = mix(vec3(l), col, 0.62);              // drained colour
        col *= vec3(0.98, 1.0, 0.94);
        col = (col - 0.5) * 1.12 + 0.5;
        float g = hash(uv * uRes + fract(uTime * 7.0)) - 0.5;
        col += g * 0.045;                              // film grain
        float v = smoothstep(0.95, 0.25, length(vUv - 0.5));
        col *= mix(0.35, 1.0, v);
        col = mix(col, vec3(col.r * 1.3, col.g * 0.4, col.b * 0.4), uHurt);
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  composer.addPass(new OutputPass());
  composer.addPass(post);

  const loader = new THREE.TextureLoader();
  const imgTex = {};
  const loadTex = (name) => { if (!imgTex[name]) { const t = loader.load(A(name)); t.colorSpace = THREE.SRGBColorSpace; imgTex[name] = t; } return imgTex[name]; };

  // ---------- state ----------
  let S = null, room = null, roomIdx = -1, building = false, alive = true, raf = 0;
  const player = { x: 0, z: -1, yaw: 0, pitch: 0, bob: 0, stepAcc: 0, moving: false, run: false };
  const keys = {};
  let locked = false, interactTarget = null, creatures = [], events = [], others = {}, lastRelay = 0, busy = false, scareActive = false;
  let joy = null, lookTouch = null, clock = new THREE.Clock(), glitch = 0, hurt = 0, flickerT = 0;
  const music = musicTrack('/assets/audio/milkman.mp3');
  let musicTarget = { v: 0.28, m: 0.75 }, chase = null, lastCaught = 0;

  // ---------- room construction ----------
  function mat(opts) { return new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, ...opts }); }
  function buildRoom(def, rd) {
    const L = LAYOUT[rd.id];
    const g = new THREE.Group();
    const colliders = [], interact = [], lights = [], bulbs = [];
    const { W, D, H } = L;
    const wallMat = L.wall ? mat({ map: TEX.wallpaper(L.wall[0], L.wall[1], [W / 0.9, H / 0.9]) }) : mat({ map: TEX.concrete([W / 2.5, H / 2.5]) });
    const wallMatZ = L.wall ? mat({ map: TEX.wallpaper(L.wall[0], L.wall[1], [D / 0.9, H / 0.9]) }) : mat({ map: TEX.concrete([D / 2.5, H / 2.5]) });
    const floorMap = { carpet: () => TEX.carpet([W / 1.2, D / 1.2]), wood: () => TEX.wood([W / 2, D / 2]), tiles: () => TEX.tiles([W / 1.2, D / 1.2]), concrete: () => TEX.concrete([W / 2, D / 2]) }[L.floor]();
    const plane = (w, hh, m, pos, rot) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, hh), m); p.position.set(...pos); p.rotation.set(...rot); p.receiveShadow = true; g.add(p); return p; };
    plane(W, D, mat({ map: floorMap, roughness: L.floor === 'tiles' ? 0.5 : 0.95 }), [0, 0, -D / 2], [-Math.PI / 2, 0, 0]);
    plane(W, D, mat({ map: TEX.plaster([W / 2, D / 2]) }), [0, H, -D / 2], [Math.PI / 2, 0, 0]);
    plane(W, H, wallMat, [0, H / 2, -D], [0, 0, 0]);
    plane(W, H, wallMat, [0, H / 2, 0], [0, Math.PI, 0]);
    plane(D, H, wallMatZ, [-W / 2, H / 2, -D / 2], [0, Math.PI / 2, 0]);
    plane(D, H, wallMatZ, [W / 2, H / 2, -D / 2], [0, -Math.PI / 2, 0]);
    // baseboards
    const bbM = mat({ color: '#2a1a10' });
    for (const [w, x, z, ry] of [[W, 0, -D + 0.01, 0], [W, 0, -0.01, Math.PI], [D, -W / 2 + 0.01, -D / 2, Math.PI / 2], [D, W / 2 - 0.01, -D / 2, -Math.PI / 2]]) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, 0.02), bbM); b.position.set(x, 0.06, z); b.rotation.y = ry; g.add(b);
    }
    // wall placement helper: (wall, u, v) -> position + rotation (facing into room)
    const onWall = (wall, u, y, off = 0.012) => {
      if (wall === 'back') return { p: new THREE.Vector3(-W / 2 + u * W, y, -D + off), ry: 0 };
      if (wall === 'front') return { p: new THREE.Vector3(W / 2 - u * W, y, -off), ry: Math.PI };
      if (wall === 'left') return { p: new THREE.Vector3(-W / 2 + off, y, -u * D), ry: Math.PI / 2 };
      return { p: new THREE.Vector3(W / 2 - off, y, -u * D), ry: -Math.PI / 2 };
    };
    // hanging bulbs (Unmourned-style)
    for (const [x, z, k] of L.bulbs) {
      const light = new THREE.PointLight('#ffcf8a', 2.6 * k + 0.4, 7, 1.8);
      light.position.set(x, H - 0.55, z); g.add(light);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), new THREE.MeshBasicMaterial({ color: '#ffe8b0' })); bulb.position.copy(light.position); g.add(bulb);
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.5), mat({ color: '#111' })); cord.position.set(x, H - 0.27, z); g.add(cord);
      bulbs.push({ light, bulb, base: light.intensity, k });
    }
    // doors / exits
    for (const ex of rd.exits.length ? rd.exits : [{ id: 'lock', label: 'The back door — padlocked', lock: true }]) {
      const d = L.doors[ex.id];
      if (!d) continue;
      const obj = makeExit(d, ex, onWall, W, D, H);
      g.add(obj.group);
      interact.push({ mesh: obj.hit, exit: ex, obj });
      if (obj.collider) colliders.push(obj.collider);
    }
    // writing on the walls — only readable in your light
    (rd.blood || []).forEach((b, i) => {
      const slot = L.blood[i] || L.blood[L.blood.length - 1];
      const { tex, aspect } = bloodTexture(b.text, false);
      const wdt = Math.min(slot.wall === 'back' || slot.wall === 'front' ? W * 0.8 : D * 0.42, 2.4);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(wdt, wdt / aspect), mat({ map: tex, transparent: true, roughness: 0.4, polygonOffset: true, polygonOffsetFactor: -2 }));
      const pl = onWall(slot.wall, slot.u + i * 0.0, H * slot.v, 0.02 + i * 0.002);
      m.position.copy(pl.p); m.rotation.y = pl.ry; g.add(m);
    });
    if (L.digit && S.code[roomIdx] !== null && S.code[roomIdx] !== undefined) {
      const { tex, aspect } = bloodTexture(String(S.code[roomIdx]), true);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.7 * aspect, 0.7), mat({ map: tex, transparent: true, roughness: 0.4 }));
      const pl = onWall(L.digit.wall, L.digit.u, H * L.digit.v, 0.03); m.position.copy(pl.p); m.rotation.y = pl.ry; g.add(m);
    }
    // props
    for (const spec of L.props) {
      const [kind, a, b, c] = spec.split(':');
      if (kind === 'photo') {
        const pl = onWall(a, +b, 1.55, 0.03);
        const fr = new THREE.Group();
        const frame = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.62, 0.03), mat({ color: '#2b1a0e', roughness: 0.6 }));
        const pic = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.54), mat({ map: loadTex(c), roughness: 0.35 })); pic.position.z = 0.017;
        fr.add(frame, pic); fr.position.copy(pl.p); fr.rotation.y = pl.ry; fr.rotation.z = rnd(-0.05, 0.05); g.add(fr);
      } else {
        const p = makeProp(kind, +a, +b, c);
        if (p) { g.add(p.group); if (p.box) colliders.push(p.box); }
      }
    }
    return { group: g, colliders, interact, bulbs, L, W, D, H };
  }
  function makeExit(d, ex, onWall, W, D, H) {
    const group = new THREE.Group();
    const frameM = mat({ color: '#2a190d', roughness: 0.7 });
    let hit, leaf = null, pivot = null, voidPos = new THREE.Vector3(), collider = null, openAnim = null;
    if (d.wall === 'ceiling') { // attic hatch with pull cord
      const x = -W / 2 + d.u * W, z = -d.v * D;
      const hatch = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.04, 0.9), mat({ map: TEX.door() })); hatch.position.set(x, H - 0.02, z); group.add(hatch);
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.9), mat({ color: '#ccc' })); cord.position.set(x, H - 0.47, z + 0.3); group.add(cord);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.025), mat({ color: '#d8c38a', metalness: 0.6, roughness: 0.3 })); knob.position.set(x, H - 0.93, z + 0.3); group.add(knob);
      hit = new THREE.Mesh(new THREE.BoxGeometry(1, 1.2, 1), new THREE.MeshBasicMaterial({ visible: false })); hit.position.set(x, H - 0.6, z); group.add(hit);
      voidPos.set(x, H + 0.3, z);
      openAnim = (t) => { hatch.rotation.x = -t * 1.4; hatch.position.z = z - t * 0.3; hatch.position.y = H - 0.02 - t * 0.35; };
      return { group, hit, voidPos, openAnim, kind: 'hatch', ex };
    }
    if (d.wall === 'floor') { // under the bed
      hit = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.7, 2.2), new THREE.MeshBasicMaterial({ visible: false })); hit.position.set(d.x, 0.35, d.z); group.add(hit);
      voidPos.set(d.x - 0.2, 0.15, d.z);
      return { group, hit, voidPos, openAnim: null, kind: 'underbed', ex };
    }
    const pl = onWall(d.wall, d.u, 0, 0);
    group.position.copy(pl.p); group.rotation.y = pl.ry;
    const dw = d.type === 'closet' ? 1.3 : d.type === 'frontdoor' ? 1.0 : d.type === 'window' ? 1.3 : 0.92;
    const dh = d.type === 'window' ? 1.2 : 2.08;
    const y0 = d.type === 'window' ? 0.9 : 0;
    // black void behind the opening so it reads as a dark space
    const voidBox = new THREE.Mesh(new THREE.BoxGeometry(dw + 0.3, dh + 0.2, 3), new THREE.MeshBasicMaterial({ color: '#000', side: THREE.BackSide }));
    voidBox.position.set(0, y0 + dh / 2, -1.5); group.add(voidBox);
    voidPos.set(0, 0, -1.6);
    // frame
    const fr = (w2, h2, x, y) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w2, h2, 0.12), frameM); m.position.set(x, y, 0.02); m.castShadow = true; group.add(m); };
    fr(0.09, dh + 0.09, -dw / 2 - 0.045, y0 + dh / 2); fr(0.09, dh + 0.09, dw / 2 + 0.045, y0 + dh / 2); fr(dw + 0.18, 0.09, 0, y0 + dh + 0.045);
    if (d.type === 'window') {
      fr(dw + 0.18, 0.08, 0, y0 - 0.04);
      const glow = new THREE.Mesh(new THREE.PlaneGeometry(dw, dh), new THREE.MeshBasicMaterial({ color: '#0d1a2e' })); glow.position.set(0, y0 + dh / 2, -0.06); group.add(glow);
      const blinds = new THREE.Mesh(new THREE.PlaneGeometry(dw, dh), mat({ map: TEX.blinds(), roughness: 0.6 })); blinds.position.set(0, y0 + dh / 2, -0.02); group.add(blinds);
      openAnim = (t) => { blinds.scale.y = 1 - t * 0.85; blinds.position.y = y0 + dh - (dh * (1 - t * 0.85)) / 2; };
    } else if (d.type === 'arch' || d.type === 'stairsdown' || d.type === 'stairsup') {
      if (d.type !== 'arch') { // steps into the dark
        const stepM = mat({ map: TEX.wood([1, 0.2]) });
        for (let i = 0; i < 8; i++) {
          const st = new THREE.Mesh(new THREE.BoxGeometry(dw, 0.18, 0.28), stepM);
          st.position.set(0, d.type === 'stairsup' ? 0.09 + i * 0.19 : -0.09 - i * 0.19, -0.2 - i * 0.28); st.receiveShadow = true; group.add(st);
        }
      }
      openAnim = null;
    } else {
      pivot = new THREE.Group(); pivot.position.set(-dw / 2, y0, 0.0); group.add(pivot);
      const leafs = d.type === 'closet' ? 2 : 1;
      for (let k = 0; k < leafs; k++) {
        const lw = dw / leafs;
        const lf = new THREE.Mesh(new THREE.BoxGeometry(lw - 0.01, dh - 0.01, 0.045), mat({ map: TEX.door(), roughness: 0.75 }));
        lf.castShadow = true; lf.receiveShadow = true;
        if (k === 0) { lf.position.set(lw / 2, dh / 2, 0); pivot.add(lf); } else { const p2 = new THREE.Group(); p2.position.set(dw / 2, y0, 0); group.add(p2); lf.position.set(-lw / 2, dh / 2, 0); p2.add(lf); leaf = p2; }
        const knob = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), mat({ color: '#c9a65a', metalness: 0.8, roughness: 0.3 }));
        knob.position.set(k === 0 ? lw - 0.08 : -lw + 0.08, dh * 0.47, 0.04); (k === 0 ? pivot : leaf).add(knob);
      }
      if (d.type === 'frontdoor') {
        const win = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.4), new THREE.MeshBasicMaterial({ color: '#1a2a40' })); win.position.set(dw / 2, dh * 0.78, 0.025); pivot.add(win);
      }
      if (d.type === 'lockdoor') {
        const chain = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 6, 14), mat({ color: '#777', metalness: 0.9, roughness: 0.4 })); chain.position.set(dw - 0.1, dh * 0.47, 0.06); pivot.add(chain);
        const lockB = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 0.04), mat({ color: '#6a5a30', metalness: 0.8, roughness: 0.35 })); lockB.position.set(dw - 0.1, dh * 0.41, 0.07); pivot.add(lockB);
      }
      const l2 = leaf;
      openAnim = (t) => { pivot.rotation.y = -t * 1.45; if (l2) l2.rotation.y = t * 1.45; };
    }
    hit = new THREE.Mesh(new THREE.BoxGeometry(dw + 0.1, dh + 0.1, 0.5), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.set(0, y0 + dh / 2, 0.15); group.add(hit);
    const wp = group.localToWorld(voidPos.clone()); voidPos.copy(wp);
    return { group, hit, voidPos, openAnim, kind: d.type, ex, collider };
  }
  function makeProp(kind, x, z, extra) {
    const g = new THREE.Group(); g.position.set(x, 0, z);
    const wood = mat({ map: TEX.wood([1, 1]), roughness: 0.7 });
    let box = null;
    const add = (geo, m, px, py, pz) => { const o = new THREE.Mesh(geo, m); o.position.set(px, py, pz); o.castShadow = true; o.receiveShadow = true; g.add(o); return o; };
    if (kind === 'bed') {
      add(new THREE.BoxGeometry(1.5, 0.35, 2.05), wood, 0, 0.22, 0);
      add(new THREE.BoxGeometry(1.42, 0.2, 1.95), mat({ color: '#b8ad94' }), 0, 0.5, 0);
      add(new THREE.BoxGeometry(1.48, 0.08, 1.4), mat({ map: TEX.wallpaper('#8a6a4a', '#5c2a20', [2, 2]) }), 0, 0.63, 0.25);
      add(new THREE.BoxGeometry(0.6, 0.12, 0.35), mat({ color: '#d8d0bc' }), -0.35, 0.66, -0.75);
      add(new THREE.BoxGeometry(1.55, 1.0, 0.08), wood, 0, 0.6, -1.03);
      box = { x0: x - 0.78, x1: x + 0.78, z0: z - 1.05, z1: z + 1.05 };
    } else if (kind === 'dresser') {
      if (extra === 'back') g.rotation.y = 0; else g.rotation.y = -Math.PI / 2;
      add(new THREE.BoxGeometry(1.2, 0.9, 0.5), wood, 0, 0.45, 0);
      for (let i = 0; i < 3; i++) add(new THREE.BoxGeometry(1.1, 0.02, 0.02), mat({ color: '#111' }), 0, 0.2 + i * 0.25, 0.26);
      const clk = add(new THREE.BoxGeometry(0.22, 0.09, 0.08), mat({ color: '#1a120a' }), -0.3, 0.95, 0.05);
      const face = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.075), new THREE.MeshBasicMaterial({ map: TEX.clock() })); face.position.set(-0.3, 0.95, 0.091); g.add(face);
      void clk;
      box = extra === 'back' ? { x0: x - 0.62, x1: x + 0.62, z0: z - 0.27, z1: z + 0.27 } : { x0: x - 0.27, x1: x + 0.27, z0: z - 0.62, z1: z + 0.62 };
    } else if (kind === 'table') {
      add(new THREE.BoxGeometry(1.0, 0.05, 0.7), wood, 0, 0.76, 0);
      for (const [a, b] of [[-0.45, -0.3], [0.45, -0.3], [-0.45, 0.3], [0.45, 0.3]]) add(new THREE.BoxGeometry(0.05, 0.76, 0.05), wood, a, 0.38, b);
      box = { x0: x - 0.52, x1: x + 0.52, z0: z - 0.37, z1: z + 0.37 };
    } else if (kind === 'counter') {
      add(new THREE.BoxGeometry(0.65, 0.9, 2.4), wood, 0, 0.45, 0);
      add(new THREE.BoxGeometry(0.7, 0.04, 2.45), mat({ color: '#c9c3b0', roughness: 0.4 }), 0, 0.92, 0);
      box = { x0: x - 0.35, x1: x + 0.35, z0: z - 1.22, z1: z + 1.22 };
    } else if (kind === 'fridge') {
      add(new THREE.BoxGeometry(0.8, 1.75, 0.7), mat({ color: '#d9d2bc', roughness: 0.45 }), 0, 0.875, 0);
      add(new THREE.BoxGeometry(0.03, 0.4, 0.03), mat({ color: '#888', metalness: 0.8 }), -0.3, 1.2, 0.37);
      box = { x0: x - 0.42, x1: x + 0.42, z0: z - 0.37, z1: z + 0.37 };
    } else if (kind === 'coat') {
      add(new THREE.CylinderGeometry(0.025, 0.03, 1.8), wood, 0, 0.9, 0);
      add(new THREE.BoxGeometry(0.45, 0.9, 0.25), mat({ color: '#3b3a2c' }), 0.05, 1.2, 0);
      box = { x0: x - 0.25, x1: x + 0.25, z0: z - 0.2, z1: z + 0.2 };
    }
    return { group: g, box };
  }

  // ---------- creatures ----------
  class Creature {
    constructor(id, { height = 1.85, x = 0, z = -5, crawl = false } = {}) {
      this.id = id; this.h = height;
      const tex = loadTex(id === 97 ? 'fig_97' : `fig_${id}`);
      const m = new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.45, roughness: 0.85, side: THREE.DoubleSide, emissive: new THREE.Color('#1a1414'), emissiveIntensity: 0.25 });
      const geo = new THREE.PlaneGeometry(1, 1); geo.translate(0, 0.5, 0);
      this.mesh = new THREE.Mesh(geo, m);
      this.mesh.castShadow = true;
      this.mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.45 });
      this.tex = tex; this.sized = false;
      this.mesh.scale.set(height * 0.45, height, 1);
      this.x = x; this.z = z; this.dx = x; this.dz = z; this.state = 'idle'; this.speed = 0; this.t = Math.random() * 10; this.stepT = 0; this.crawl = crawl;
      this.mesh.position.set(x, 0, z);
      room.group.add(this.mesh);
    }
    update(dt) {
      this.t += dt;
      if (!this.sized && this.tex.image && this.tex.image.width) { this.sized = true; this.mesh.scale.set(this.h * (this.tex.image.width / this.tex.image.height), this.h, 1); }
      if (this.state === 'run' || this.state === 'walk') {
        const vx = player.x - this.x, vz = player.z - this.z, d = Math.hypot(vx, vz);
        if (d > 0.01) { this.x += (vx / d) * this.speed * dt; this.z += (vz / d) * this.speed * dt; }
      }
      // stop-motion: running figures update their drawn pose in jerky steps, like a broken film
      this.stepT -= dt;
      if (this.state !== 'run' || this.stepT <= 0) {
        this.stepT = this.state === 'run' ? 1 / rnd(9, 15) : 0;
        this.dx = this.x; this.dz = this.z;
        const run = this.state === 'run';
        this.mesh.position.set(this.dx + (run ? rnd(-0.05, 0.05) : 0), run ? Math.abs(Math.sin(this.t * 14)) * 0.07 : 0, this.dz);
        this.mesh.rotation.z = run ? rnd(-0.09, 0.09) : Math.sin(this.t * 0.8) * 0.015 + (Math.random() < 0.006 ? rnd(-0.12, 0.12) : 0);
      }
      // always face the camera (yaw only)
      this.mesh.rotation.y = Math.atan2(player.x - this.dx, player.z - this.dz);
      this.mesh.rotation.x = this.state === 'run' ? -0.08 : 0;
      return Math.hypot(player.x - this.x, player.z - this.z);
    }
    seen() {
      const v = new THREE.Vector3(this.x, this.h * 0.6, this.z).project(camera);
      if (v.z > 1 || Math.abs(v.x) > 0.95 || Math.abs(v.y) > 0.95) return false;
      return Math.hypot(v.x, v.y) < 0.75;
    }
    remove() { room?.group.remove(this.mesh); this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
  }

  // ---------- scripted scares per room ----------
  function setupEvents(id) {
    events = [];
    const L = room.L, D = room.D, W = room.W;
    const ev = (o) => { events.push({ done: false, t: 0, ...o }); };
    if (id === 'bedroom') {
      ev({ name: 'hatman', tick(e, dt) { // a man in a hat in the corner who vanishes when your light finds him
        e.t += dt;
        if (!e.c && e.t > 7) { e.c = new Creature(13, { x: -W / 2 + 0.5, z: -0.5 }); e.c.mesh.material.emissiveIntensity = 0.05; }
        if (e.c && !e.gone) { e.c.update(dt); if (e.c.seen() && Math.hypot(player.x - e.c.x, player.z - e.c.z) < 5) { e.seenT = (e.seenT || 0) + dt; if (e.seenT > 0.35) { stinger(); e.c.remove(); e.gone = true; flickerT = 0.5; } } }
      } });
    }
    if (id === 'hall') {
      ev({ name: 'widow', tick(e, dt) { // she comes closer every time the light flickers... then runs
        e.t += dt;
        if (!e.c) { e.c = new Creature(14, { x: 0.1, z: -12.3 }); e.next = 4; }
        if (e.gone) return;
        const d = e.c.update(dt);
        if (e.c.state !== 'run' && e.t > e.next) {
          e.next = e.t + rnd(2.2, 3.6); flickerT = 0.35;
          setTimeout(() => { if (!e.gone && e.c.state !== 'run') { e.c.z = Math.min(e.c.z + rnd(1.6, 2.4), player.z - 2.2); e.c.dz = e.c.z; } }, 180);
          ctx.sfx.creak();
        }
        if (e.c.state !== 'run' && d < 4.2) { e.c.state = 'run'; e.c.speed = 7.5; ctx.sfx.whisper(); }
        if (e.c.state === 'run' && d < 0.9) { e.gone = true; e.c.remove(); fakeScare(14); }
      } });
    }
    if (id === 'stairs') {
      ev({ name: 'crawler', tick(e, dt) { // something scuttles across the floor in front of you
        if (e.gone) return;
        if (!e.c && player.z < -2.2) { e.c = new Creature(19, { x: -W / 2 - 0.2, z: player.z - 2.4, height: 1.15 }); e.c.state = 'scuttle'; ctx.sfx.whisper(); flickerT = 0.25; }
        if (e.c) { e.c.x += dt * 4.2; e.c.update(dt); e.c.mesh.position.y = Math.abs(Math.sin(e.c.t * 22)) * 0.04; if (e.c.x > W / 2 + 0.5) { e.c.remove(); e.gone = true; } }
      } });
    }
    if (id === 'front') {
      ev({ name: 'brothers', tick(e, dt) { // DON'T LOOK AT THEM: staring makes them come for you
        if (!e.a) { const ap = room.interact.find((i) => i.exit.id === 'living'); const p = ap ? ap.obj.voidPos : new THREE.Vector3(-1.2, 0, -7.6); e.a = new Creature(62, { x: p.x - 0.35, z: -D + 0.4 }); e.b = new Creature(63, { x: p.x + 0.35, z: -D + 0.3 }); e.stare = 0; }
        if (e.gone) return;
        const da = e.a.update(dt); e.b.update(dt);
        const looking = (e.a.seen() || e.b.seen()) && da < 9;
        e.stare = looking ? e.stare + dt : Math.max(0, e.stare - dt * 0.5);
        hurt = Math.max(hurt, Math.min(0.6, e.stare / 4));
        if (e.stare > 2.6 && e.a.state !== 'run') { e.a.state = e.b.state = 'run'; e.a.speed = 6.5; e.b.speed = 5.8; ctx.sfx.scream(); }
        if (e.a.state === 'run' && Math.min(da, Math.hypot(player.x - e.b.x, player.z - e.b.z)) < 0.9) { e.gone = true; e.a.remove(); e.b.remove(); caught(63); setTimeout(() => { e.gone = false; e.a = null; e.stare = 0; }, 7000); }
      } });
    }
    if (id === 'kitchen') {
      ev({ name: 'runner', tick(e, dt) { // footsteps behind you — something runs past
        e.t += dt;
        if (e.gone) return;
        if (!e.c && e.t > 9) {
          const back = { x: player.x - Math.sin(player.yaw) * -1.6, z: player.z + Math.cos(player.yaw) * 1.6 };
          e.c = new Creature(20, { x: -W / 2 - 0.3, z: Math.max(-D + 0.6, Math.min(-0.6, back.z)) }); e.c.state = 'run'; e.c.speed = 0;
          ctx.sfx.whisper();
        }
        if (e.c) { e.c.x += dt * 6.5; e.c.t += dt; e.c.update(dt); e.c.mesh.position.x = e.c.x; if (Math.floor(e.c.t * 6) % 2 === 0) footstep(0.6); if (e.c.x > W / 2 + 0.6) { e.c.remove(); e.gone = true; } }
      } });
    }
    if (id === 'guest') {
      ev({ name: 'elf', tick(e, dt) { // he only moves when you aren't looking at him
        e.t += dt;
        if (!e.c) { e.c = new Creature(97, { x: -1.0, z: -4.75, height: 0.75 }); e.c.mesh.position.y = 0.9; e.y = 0.9; e.hop = 0; }
        if (e.gone) return;
        e.c.update(dt); e.c.mesh.position.y = e.y; e.c.mesh.rotation.z = 0;
        if (e.t < 4) return;
        if (!e.c.seen() || Math.hypot(player.x - e.c.x, player.z - e.c.z) > 7) {
          e.hop -= dt;
          if (e.hop <= 0) {
            e.hop = 0.55; const vx = player.x - e.c.x, vz = player.z - e.c.z, d = Math.hypot(vx, vz);
            e.c.x += (vx / d) * Math.min(0.7, d); e.c.z += (vz / d) * Math.min(0.7, d); e.y = 0; e.c.dx = e.c.x; e.c.dz = e.c.z;
            footstep(0.35);
            if (d < 1.0) { e.gone = true; e.c.remove(); caught(97); setTimeout(() => { e.gone = false; e.c = null; e.t = 0; }, 7000); }
          }
        }
      } });
    }
    if (id === 'backdoor') {
      ev({ name: 'milkman', tick(e, dt) { // the Milk Man is coming
        e.t += dt;
        if (!e.c && (player.z < -5 || e.t > 14)) { e.c = new Creature('milk', { x: 0, z: -0.4, height: 1.95 }); e.c.state = 'walk'; e.c.speed = 0.75; musicTarget = { v: 0.5, m: 0.35 }; ctx.sfx.whisper(); }
        if (!e.c || e.gone) return;
        const d = e.c.update(dt);
        e.c.speed = d < 5 ? 1.6 : 0.85;
        if (d < 3 && e.c.state !== 'run') { e.c.state = 'run'; e.c.speed = 6; }
        musicTarget = { v: Math.min(1, 0.4 + 3 / Math.max(1, d)), m: Math.max(0, Math.min(0.8, (d - 1.5) / 8)) };
        setIntensity(Math.min(1, 1.3 - d / 10));
        if (Math.floor(e.t * (d < 5 ? 3 : 1.6)) !== Math.floor((e.t - dt) * (d < 5 ? 3 : 1.6))) footstep(Math.min(1, 2.5 / d), true);
        if (d < 0.9) { e.gone = true; e.c.remove(); caught('milk'); setTimeout(() => { e.gone = false; e.c = null; e.t = 0; musicTarget = { v: 0.3, m: 0.7 }; }, 8000); }
      } });
    }
  }
  const creatureOf = (id) => (id === 'milk' ? 'milk' : Number(id));

  // ---------- audio bits ----------
  let stepSide = 0;
  function footstep(k = 1, heavy = false) { stepSide ^= 1; ctx.sfx.bounce?.(0.15 * k * (heavy ? 1.6 : 1)); }
  function stinger() { ctx.sfx.stinger(); glitch = Math.max(glitch, 0.5); }

  // ---------- scares ----------
  function glitchScare(charId, { hold = false, title = '', line = '', button = '', onDone } = {}) {
    scareActive = true;
    const src = charId === 'milk' ? 'facecut_milk' : `facecut_${charId}`;
    const el = h(`<div class="gs ${hold ? 'hold' : ''}"><img class="b" src="${A(src)}"><img class="m" src="${A(src)}"><img class="g" src="${A(src)}"><div class="scan"></div><div class="flash"></div>
      ${hold ? `<div class="card"><div><h1>${esc(title)}</h1><p>${esc(line)}</p>${button ? `<button class="btn red">${esc(button)}</button>` : ''}</div></div>` : ''}</div>`);
    root.append(el);
    const imgs = [...el.querySelectorAll('img')];
    Promise.all(imgs.map((i) => (i.complete ? 1 : new Promise((r) => { i.onload = r; i.onerror = r; })))).then(() => {
      el.classList.add('go'); glitch = 1; hurt = 0.9;
      music.set(0, 0, 0.05);
      ctx.sfx.scream(); if (navigator.vibrate) navigator.vibrate([250, 60, 300]);
    });
    const finish = () => { el.remove(); scareActive = false; onDone?.(); music.set(musicTarget.v, musicTarget.m, 2); };
    if (hold) {
      setTimeout(() => el.querySelector('.card')?.classList.add('on'), 1300);
      el.querySelector('button')?.addEventListener('click', finish);
      if (!button) setTimeout(finish, 4200);
    } else setTimeout(finish, 1250);
  }
  function fakeScare(charId) { glitchScare(charId); }
  function caught(charId) {
    const t = performance.now();
    if (t - lastCaught < 6000) return;
    lastCaught = t;
    hooks.caught(charId);
  }

  // ---------- interaction ----------
  const ray = new THREE.Raycaster(); ray.far = 2.6;
  function findTarget() {
    if (!room) return null;
    ray.setFromCamera({ x: 0, y: 0 }, camera);
    const hits = ray.intersectObjects(room.interact.map((i) => i.mesh), false);
    if (!hits.length) return null;
    return room.interact.find((i) => i.mesh === hits[0].object);
  }
  function use() {
    if (busy || scareActive || !interactTarget || S?.phase !== 'play') return;
    const it = interactTarget;
    if (it.exit.lock || it.exit.id === 'lock') { releaseLock(); hooks.openLock(); return; }
    busy = true;
    const o = it.obj;
    ctx.sfx.creak();
    const t0 = performance.now();
    const anim = () => { const k = Math.min(1, (performance.now() - t0) / 650); o.openAnim?.(k * k * (3 - 2 * k)); if (k < 1) requestAnimationFrame(anim); };
    anim();
    if (it.exit.ok) {
      setTimeout(() => { els.fade.style.opacity = 1; footstep(1); }, 500);
      setTimeout(() => { hooks.exit(it.exit.id); busy = false; }, 1200);
    } else {
      // something is waiting behind the wrong door
      const vp = o.voidPos;
      const c = new Creature(creatureOf(it.exit.scare || 19), { x: vp.x, z: vp.z, height: o.kind === 'underbed' ? 1.2 : 1.9 });
      c.y0 = vp.y;
      const ext = { c, t: 0 };
      flickerT = 0.6;
      setTimeout(() => { c.state = 'run'; c.speed = 9; }, 380);
      const chaseTick = (dt) => {
        ext.t += dt;
        if (o.kind === 'hatch') { c.mesh.position.y = Math.max(0, 1.6 - ext.t * 4); }
        const d = c.update(dt);
        if (d < 1.0 || ext.t > 1.4) {
          c.remove(); chase = null;
          hooks.exit(it.exit.id);
          setTimeout(() => { o.openAnim?.(0); busy = false; }, 800);
        }
      };
      chase = chaseTick;
    }
  }

  // ---------- input ----------
  const canvas = renderer.domElement;
  function requestLock() { if (!touch && !locked && S?.phase === 'play' && !scareActive) canvas.requestPointerLock?.(); }
  function releaseLock() { if (document.pointerLockElement) document.exitPointerLock(); }
  canvas.addEventListener('click', () => { if (!locked) requestLock(); else use(); });
  document.addEventListener('pointerlockchange', () => { locked = document.pointerLockElement === canvas; });
  const onMouse = (e) => { if (!locked) return; player.yaw -= e.movementX * 0.0022; player.pitch = Math.max(-1.3, Math.min(1.3, player.pitch - e.movementY * 0.0022)); };
  document.addEventListener('mousemove', onMouse);
  const onKey = (e, down) => { keys[e.code] = down; if (down && e.code === 'KeyE') use(); };
  const kd = (e) => onKey(e, true), ku = (e) => onKey(e, false);
  window.addEventListener('keydown', kd); window.addEventListener('keyup', ku);
  // touch: left joystick + drag-to-look
  root.addEventListener('pointerdown', (e) => {
    if (!touch || e.target.closest('button')) return;
    if (e.clientX < root.clientWidth * 0.45 && !joy) { joy = { id: e.pointerId, x0: e.clientX, y0: e.clientY, dx: 0, dy: 0 }; const r = root.getBoundingClientRect(); Object.assign(els.joy.style, { left: e.clientX - r.left - 65 + 'px', top: e.clientY - r.top - 65 + 'px', bottom: 'auto' }); }
    else if (!lookTouch) lookTouch = { id: e.pointerId, x: e.clientX, y: e.clientY };
  });
  root.addEventListener('pointermove', (e) => {
    if (joy && e.pointerId === joy.id) { joy.dx = Math.max(-1, Math.min(1, (e.clientX - joy.x0) / 55)); joy.dy = Math.max(-1, Math.min(1, (e.clientY - joy.y0) / 55)); els.knob.style.transform = `translate(${joy.dx * 36}px,${joy.dy * 36}px)`; }
    if (lookTouch && e.pointerId === lookTouch.id) { player.yaw -= (e.clientX - lookTouch.x) * 0.0055; player.pitch = Math.max(-1.3, Math.min(1.3, player.pitch - (e.clientY - lookTouch.y) * 0.0055)); lookTouch.x = e.clientX; lookTouch.y = e.clientY; }
  });
  const endTouch = (e) => { if (joy && e.pointerId === joy.id) { joy = null; els.knob.style.transform = ''; Object.assign(els.joy.style, { left: '22px', top: 'auto', bottom: '26px' }); } if (lookTouch && e.pointerId === lookTouch.id) lookTouch = null; };
  root.addEventListener('pointerup', endTouch); root.addEventListener('pointercancel', endTouch);
  root.querySelector('[data-use]').addEventListener('click', use);
  const runBtn = root.querySelector('[data-run]');
  runBtn.addEventListener('pointerdown', () => { player.run = true; }); runBtn.addEventListener('pointerup', () => { player.run = false; });

  // ---------- movement ----------
  function move(dt) {
    let fx = 0, fz = 0;
    if (keys.KeyW || keys.ArrowUp) fz -= 1; if (keys.KeyS || keys.ArrowDown) fz += 1;
    if (keys.KeyA) fx -= 1; if (keys.KeyD) fx += 1;
    if (keys.ArrowLeft) player.yaw += dt * 2.2; if (keys.ArrowRight) player.yaw -= dt * 2.2;
    if (joy) { fx += joy.dx; fz += joy.dy; }
    const len = Math.hypot(fx, fz);
    player.moving = len > 0.1;
    if (!player.moving || scareActive || busy) return;
    fx /= Math.max(1, len); fz /= Math.max(1, len);
    const running = keys.ShiftLeft || keys.ShiftRight || player.run;
    const sp = (running ? 3.4 : 1.7) * dt;
    const s = Math.sin(player.yaw), c = Math.cos(player.yaw);
    const mx = (fx * c + fz * s) * sp, mz = (-fx * s + fz * c) * sp;
    const r = 0.3, { W, D } = room;
    let nx = Math.max(-W / 2 + r, Math.min(W / 2 - r, player.x + mx));
    let nz = Math.max(-D + r, Math.min(-r, player.z + mz));
    for (const b of room.colliders) {
      if (nx > b.x0 - r && nx < b.x1 + r && nz > b.z0 - r && nz < b.z1 + r) {
        const pen = [nx - (b.x0 - r), (b.x1 + r) - nx, nz - (b.z0 - r), (b.z1 + r) - nz];
        const m = Math.min(...pen);
        if (m === pen[0]) nx = b.x0 - r; else if (m === pen[1]) nx = b.x1 + r; else if (m === pen[2]) nz = b.z0 - r; else nz = b.z1 + r;
      }
    }
    const dist = Math.hypot(nx - player.x, nz - player.z);
    player.x = nx; player.z = nz;
    player.bob += dist * (running ? 3.2 : 4.2);
    player.stepAcc += dist;
    if (player.stepAcc > (running ? 0.75 : 0.62)) { player.stepAcc = 0; footstep(running ? 0.8 : 0.45); }
  }

  // ---------- frame loop ----------
  const fwd = new THREE.Vector3();
  function frame() {
    if (!alive) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, clock.getDelta());
    const t = clock.elapsedTime;
    if (room && S?.phase === 'play') {
      move(dt);
      camera.position.set(player.x, EYE + Math.sin(player.bob) * 0.035, player.z);
      camera.rotation.set(player.pitch + Math.sin(player.bob * 0.5) * 0.004, player.yaw + Math.sin(t * 0.7) * 0.002, Math.sin(player.bob * 0.5) * 0.006);
      // flashlight lags slightly behind the view like a real hand
      camera.getWorldDirection(fwd);
      flash.position.set(player.x + Math.cos(player.yaw) * 0.18, camera.position.y - 0.22, player.z - Math.sin(player.yaw) * 0.18);
      const tgt = camera.position.clone().addScaledVector(fwd, 6);
      flashTarget.position.lerp(tgt, 1 - Math.exp(-dt * 14));
      // flicker: bulbs and (rarely) the flashlight
      flickerT = Math.max(0, flickerT - dt);
      for (const b of room.bulbs) {
        const fl = flickerT > 0 ? (Math.random() < 0.6 ? 0.02 : 1) : (Math.random() < 0.012 ? 0.2 : 1);
        b.light.intensity = b.base * fl; b.bulb.material.color.setScalar(fl > 0.5 ? 1 : 0.15);
      }
      flash.intensity = flickerT > 0 ? (Math.random() < 0.5 ? 1 : 22) : 22 + Math.sin(t * 30) * 0.3;
      // events and chases
      for (const e of events) e.tick(e, dt);
      chase?.(dt);
      if (S.phase === 'play' && S.endsAt - ctx.now() < 0 && !timeoutChase) startTimeoutChase();
      timeoutChase?.(dt);
      // interaction prompt
      interactTarget = busy ? null : findTarget();
      els.cross.classList.toggle('on', !!interactTarget);
      if (interactTarget) {
        els.prompt.innerHTML = `<b>${touch ? 'OPEN' : 'E'}</b>${esc(interactTarget.exit.label || 'The back door — padlocked')}`;
        els.prompt.style.opacity = 1;
      } else els.prompt.style.opacity = 0;
      // others' positions
      if (performance.now() - lastRelay > 100) { lastRelay = performance.now(); ctx.relay('p3', { x: player.x, z: player.z, yaw: player.yaw, room: roomIdx }); }
      for (const o of Object.values(others)) {
        if (!o.mesh) continue;
        o.mesh.visible = o.room === roomIdx && performance.now() - o.t < 3000;
        o.mesh.position.set(o.x, 1.35, o.z); o.mesh.rotation.y = o.yaw;
      }
      // music: through the walls, swelling with danger
      musicSmooth.v += (musicTarget.v - musicSmooth.v) * Math.min(1, dt * 1.5);
      musicSmooth.m += (musicTarget.m - musicSmooth.m) * Math.min(1, dt * 1.5);
      if (!scareActive && performance.now() - musicSet > 250) { musicSet = performance.now(); music.set(musicSmooth.v, musicSmooth.m, 0.3); }
    }
    glitch = Math.max(0, glitch - dt * 1.6);
    hurt = Math.max(0, hurt - dt * 0.8);
    post.uniforms.uTime.value = t; post.uniforms.uGlitch.value = glitch; post.uniforms.uHurt.value = hurt;
    composer.render();
  }
  const musicSmooth = { v: 0, m: 0.8 };
  let musicSet = 0, timeoutChase = null;
  function startTimeoutChase() {
    const c = new Creature('milk', { x: player.x - Math.sin(player.yaw) * -6, z: Math.max(-room.D + 0.4, Math.min(-0.4, player.z + Math.cos(player.yaw) * 6)), height: 1.95 });
    c.state = 'run'; c.speed = 5.5; musicTarget = { v: 1, m: 0 };
    timeoutChase = (dt) => { const d = c.update(dt); if (d < 0.9 || c.t > 4) { c.remove(); timeoutChase = () => {}; hooks.timeout(); } };
  }

  function resize() {
    const w = root.clientWidth, hh = root.clientHeight;
    renderer.setSize(w, hh, false); composer.setSize(w, hh);
    camera.aspect = w / hh; camera.fov = w / hh < 0.8 ? 82 : 72; camera.updateProjectionMatrix();
    post.uniforms.uRes.value.set(w, hh);
  }
  const ro = new ResizeObserver(resize); ro.observe(root); resize();

  function enterRoom(idx) {
    const rd = HORROR.rooms[idx];
    if (!rd || !LAYOUT[rd.id]) return;
    roomIdx = idx;
    events.forEach((e) => { e.c?.remove?.(); e.a?.remove?.(); e.b?.remove?.(); });
    if (room) { scene.remove(room.group); room.group.traverse((o) => { o.geometry?.dispose(); }); }
    chase = null; busy = false; timeoutChase = null;
    room = buildRoom(LAYOUT[rd.id], rd);
    scene.add(room.group);
    const sp = room.L.spawn;
    player.x = sp[0]; player.z = sp[1]; player.yaw = sp[2] || 0; player.pitch = 0;
    flashTarget.position.set(player.x, EYE, player.z - 4);
    for (const o of Object.values(others)) { if (o.mesh) { scene.remove(o.mesh); o.mesh = null; } }
    for (const [id, o] of Object.entries(others)) o.mesh = makeOther(id);
    setupEvents(rd.id);
    musicTarget = rd.id === 'backdoor' ? { v: 0.3, m: 0.6 } : { v: 0.26, m: 0.78 };
    setTimeout(() => { els.fade.style.opacity = 0; }, 150);
    els.title.textContent = rd.title.toUpperCase();
    els.title.style.opacity = 1; setTimeout(() => { els.title.style.opacity = 0; }, 2600);
  }
  function makeOther(id) {
    const g = new THREE.Group();
    const l = new THREE.SpotLight('#cfe0ff', 10, 9, 0.45, 0.6, 1.6);
    l.position.set(0, 0, 0); const tg = new THREE.Object3D(); tg.position.set(0, -0.3, -4); g.add(l, tg); l.target = tg;
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.06), new THREE.MeshBasicMaterial({ color: '#dfe8ff' })); g.add(orb);
    scene.add(g); void id; return g;
  }
  ctx.onRelay(({ from, ev, data }) => {
    if (ev !== 'p3' || !alive) return;
    const o = others[from] || (others[from] = {});
    Object.assign(o, data, { t: performance.now() });
    if (!o.mesh && room) o.mesh = makeOther(from);
  });

  raf = requestAnimationFrame(frame);
  // test hook (used by automated checks)
  window.__h3 = { player, use, hooks, get room() { return room; } };

  return {
    root,
    update(s) {
      const prev = S; S = s;
      if (s.phase === 'play') {
        if (roomIdx !== s.room || !prev || prev.startedAt !== s.startedAt) {
          els.fade.style.opacity = 1;
          setTimeout(() => enterRoom(s.room), prev && prev.startedAt === s.startedAt ? 350 : 50);
        }
        music.play();
      }
      if (s.phase !== 'play') { releaseLock(); if (s.phase === 'escaped') music.set(0.6, 0, 2); }
    },
    scare(charId, final, lives) {
      releaseLock();
      const ch = CHARACTERS[charId] || CHARACTERS[19];
      glitchScare(charId, final
        ? { hold: true, title: 'THEY FOUND YOU', line: ch.line }
        : { hold: true, title: ch.name.toUpperCase(), line: `${ch.line}  ${lives} ${lives === 1 ? 'life' : 'lives'} left.`, button: 'Keep running', onDone: requestLock });
    },
    lockHint() { releaseLock(); },
    resumeLock: requestLock,
    destroy() {
      alive = false; cancelAnimationFrame(raf); ro.disconnect(); music.stop(); releaseLock();
      window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); document.removeEventListener('mousemove', onMouse);
      renderer.dispose(); root.remove();
    },
  };
}
