// First-person 3D engine for every escape room — horror houses and crime scenes alike.
// Rooms, props, puzzles and scripted scares all come from /shared/escape-scenarios.js.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { css } from './common.js';
import { h, esc } from '/js/ui.js';
import { SCENARIOS, CHARACTERS, txt, roomWriting, exitIsCorrect } from '/shared/escape-scenarios.js';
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
.h3d-inv { position:absolute; left:50%; bottom:18px; transform:translateX(-50%); z-index:4; display:flex; gap:8px; pointer-events:none; }
.h3d-inv span { font:700 12px Inter; color:#eee; background:rgba(0,0,0,.55); border:1px solid rgba(255,255,255,.2); border-radius:99px; padding:5px 10px; }
.h3d-uv { position:absolute; inset:0; pointer-events:none; z-index:2; background:radial-gradient(circle, rgba(90,0,180,.0) 30%, rgba(40,0,90,.35)); opacity:0; transition:opacity .3s; }
.h3d-uv.on { opacity:1; }
.h3d-hide { position:absolute; inset:0; z-index:3; pointer-events:none; opacity:0; transition:opacity .4s; background:repeating-linear-gradient(0deg, #000 0 26px, rgba(0,0,0,.2) 26px 34px); }
.h3d-hide.on { opacity:1; }
.h3d-hide div { position:absolute; left:50%; bottom:24%; transform:translateX(-50%); font:400 16px 'Special Elite', monospace; color:#ddd; background:rgba(0,0,0,.6); padding:6px 12px; border-radius:8px; }
.h3d-btns button.uv { background:rgba(110,40,200,.45); border-color:rgba(190,140,255,.7); }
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
  tile: (rep) => canvasTex('wtile', 256, 256, (g, w, hgt) => {
    g.fillStyle = '#b9c2b8'; g.fillRect(0, 0, w, hgt);
    g.strokeStyle = 'rgba(40,50,40,.5)'; g.lineWidth = 2; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, hgt); g.moveTo(0, i * 32); g.lineTo(w, i * 32); g.stroke(); }
    stains(g, w, hgt, 20, '60,50,20'); noise(g, w, hgt, 22);
  }, rep),
  brick: (rep) => canvasTex('brick', 512, 512, (g, w, hgt) => {
    g.fillStyle = '#3a2a22'; g.fillRect(0, 0, w, hgt);
    for (let y = 0, row = 0; y < hgt; y += 32, row++) for (let x = (row % 2) * -32; x < w; x += 64) { const l = rnd(0.7, 1); g.fillStyle = `rgb(${Math.round(120 * l)},${Math.round(62 * l)},${Math.round(45 * l)})`; g.fillRect(x + 2, y + 2, 60, 28); }
    stains(g, w, hgt, 26, '20,15,10'); noise(g, w, hgt, 26);
  }, rep),
  marble: (rep) => canvasTex('marble', 512, 512, (g, w, hgt) => {
    g.fillStyle = '#e4e0d6'; g.fillRect(0, 0, w, hgt);
    for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(120,115,105,${rnd(0.05, 0.25)})`; g.lineWidth = rnd(0.5, 2.5); g.beginPath(); let x = Math.random() * w, y = Math.random() * hgt; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += rnd(-60, 60); y += rnd(-60, 60); g.lineTo(x, y); } g.stroke(); }
    g.strokeStyle = 'rgba(60,55,50,.35)'; g.lineWidth = 2; g.strokeRect(0, 0, w, hgt); noise(g, w, hgt, 10);
  }, rep),
  paint: (base, rep) => canvasTex('paint' + base, 256, 256, (g, w, hgt) => { g.fillStyle = base; g.fillRect(0, 0, w, hgt); noise(g, w, hgt, 10); }, rep),
  tape: (text) => canvasTex('tape' + text, 1024, 64, (g, w, hgt) => {
    g.fillStyle = '#f2cf14'; g.fillRect(0, 0, w, hgt); g.fillStyle = '#111'; g.font = '900 34px Inter, Arial'; g.textBaseline = 'middle';
    let x = 10; while (x < w) { g.fillText(text, x, hgt / 2 + 2); x += g.measureText(text).width + 40; }
  }),
  label: (text, bg = '#f4efe2', fg = '#222') => canvasTex('lbl' + text + bg, 512, 128, (g, w, hgt) => { g.fillStyle = bg; g.fillRect(0, 0, w, hgt); g.fillStyle = fg; g.font = '700 52px "Special Elite", "Courier New", monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, hgt / 2 + 3); }),
  blinds: () => canvasTex('blinds', 256, 256, (g, w, hgt) => {
    for (let y = 0; y < hgt; y += 12) { const gr = g.createLinearGradient(0, y, 0, y + 12); gr.addColorStop(0, '#d8d2c2'); gr.addColorStop(1, '#8a8474'); g.fillStyle = gr; g.fillRect(0, y, w, 11); g.fillStyle = '#111'; g.fillRect(0, y + 11, w, 1); }
    noise(g, w, hgt, 18);
  }),
  clock: (txt2 = '11:48') => canvasTex('clock' + txt2, 256, 96, (g, w, hgt) => { g.fillStyle = '#0b0302'; g.fillRect(0, 0, w, hgt); g.fillStyle = '#ff2a10'; g.font = 'bold 70px "Courier New", monospace'; g.textAlign = 'center'; g.fillText(txt2, w / 2, 72); }),
};
function bloodTexture(text, digit, style = 'blood') {
  const c = document.createElement('canvas');
  const fs = digit ? 300 : 120;
  const g0 = c.getContext('2d'); g0.font = `${fs}px Creepster, Nosifer, serif`;
  const tw = Math.min(1900, g0.measureText(text).width + 80);
  c.width = Math.max(256, tw); c.height = digit ? 420 : 260;
  const g = c.getContext('2d');
  g.font = `${fs}px ${digit ? 'Nosifer, Creepster' : 'Creepster, Nosifer'}, serif`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  if (g.measureText(text).width > c.width - 40) { const k = (c.width - 40) / g.measureText(text).width; g.font = `${fs * k}px Creepster, serif`; }
  if (style === 'uv') { g.fillStyle = '#d7a8ff'; g.shadowColor = '#b060ff'; g.shadowBlur = 24; g.font = g.font.replace(/Creepster|Nosifer/g, 'Special Elite'); g.fillText(text, c.width / 2, c.height * 0.42); const t2 = new THREE.CanvasTexture(c); t2.colorSpace = THREE.SRGBColorSpace; return { tex: t2, aspect: c.width / c.height }; }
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

// ---------- engine ----------
export function createEscape3D(container, ctx, hooks) {
  const root = h(`<div class="h3d">
    <div class="h3d-uv"></div><div class="h3d-hide"><div>Hiding… press E to come out</div></div>
    <div class="h3d-cross"></div><div class="h3d-prompt"></div><div class="h3d-title"></div><div class="h3d-fade"></div><div class="h3d-inv"></div>
    <div class="h3d-joy"><i></i></div><div class="h3d-btns"><button class="uv" data-uv style="display:none">UV</button><button data-run>RUN</button><button class="go" data-use>USE</button></div>
  </div>`);
  container.append(root);
  const touch = matchMedia('(pointer: coarse)').matches;
  if (touch) root.classList.add('touch');
  const els = { cross: root.querySelector('.h3d-cross'), prompt: root.querySelector('.h3d-prompt'), title: root.querySelector('.h3d-title'), fade: root.querySelector('.h3d-fade'), joy: root.querySelector('.h3d-joy'), knob: root.querySelector('.h3d-joy i'),
    inv: root.querySelector('.h3d-inv'), uv: root.querySelector('.h3d-uv'), hide: root.querySelector('.h3d-hide'), uvBtn: root.querySelector('[data-uv]') };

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
  const hemi = new THREE.HemisphereLight('#2a2a2a', '#080604', 0.05);
  scene.add(hemi);

  const flash = new THREE.SpotLight('#fff1d6', 22, 14, 0.56, 0.85, 1.7);
  flash.castShadow = true; flash.shadow.mapSize.set(1024, 1024); flash.shadow.bias = -0.0008; flash.shadow.camera.near = 0.2;
  const flashTarget = new THREE.Object3D();
  scene.add(flash, flashTarget); flash.target = flashTarget;
  const fill = new THREE.PointLight('#ffe4c0', 0.5, 3.2, 2); camera.add(fill); fill.position.set(0, 0, 0.2);

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const post = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uGlitch: { value: 0 }, uHurt: { value: 0 }, uSat: { value: 0.62 }, uRes: { value: new THREE.Vector2(1, 1) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime, uGlitch, uHurt, uSat; uniform vec2 uRes; varying vec2 vUv;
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
        col = mix(vec3(l), col, uSat);
        col *= vec3(0.98, 1.0, 0.94);
        col = (col - 0.5) * 1.12 + 0.5;
        float g = hash(uv * uRes + fract(uTime * 7.0)) - 0.5;
        col += g * 0.045;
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
  const loadTex = (name) => {
    if (!imgTex[name]) {
      const url = name.startsWith('/') ? name : name.match(/^(peristyle|curia|colonnade|triclinium|tablinum|tabularium|night_street|statue_|bust_)/) ? `/assets/gallery/${name}.webp` : A(name);
      const t = loader.load(url); t.colorSpace = THREE.SRGBColorSpace; imgTex[name] = t;
    }
    return imgTex[name];
  };

  // ---------- state ----------
  let S = null, SC = null, room = null, roomIdx = -1, alive = true, raf = 0, v = {};
  const player = { x: 0, z: -1, yaw: 0, pitch: 0, bob: 0, stepAcc: 0, moving: false, run: false, hidden: null };
  const keys = {};
  let locked = false, interactTarget = null, events = [], others = {}, lastRelay = 0, busy = false, scareActive = false;
  let joy = null, lookTouch = null, clock = new THREE.Clock(), glitch = 0, hurt = 0, flickerT = 0, uvOn = false;
  const music = musicTrack('/assets/audio/milkman.mp3');
  let musicTarget = { v: 0.28, m: 0.75 }, chase = null, lastCaught = 0;
  const isHorror = () => SC?.theme === 'horror';
  const hasReq = (q) => (q.startsWith('item:') ? S.inv.includes(q.slice(5)) : !!S.flags[q]);

  // ---------- room construction ----------
  function mat(opts) { return new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, ...opts }); }
  function wallMaterial(L, len) {
    const rep = [len / 0.9, L.H / 0.9];
    if (L.wall === 'concrete') return mat({ map: TEX.concrete([len / 2.5, L.H / 2.5]) });
    if (L.wall === 'tile') return mat({ map: TEX.tile([len / 1.2, L.H / 1.2]), roughness: 0.5 });
    if (L.wall === 'brick') return mat({ map: TEX.brick([len / 2, L.H / 2]) });
    if (L.gallery) return mat({ map: TEX.paint(L.wall[0], [1, 1]), roughness: 0.8 });
    return mat({ map: TEX.wallpaper(L.wall[0], L.wall[1], rep) });
  }
  function buildRoom(rd) {
    const L = rd.layout;
    const g = new THREE.Group();
    const colliders = [], interact = [], bulbs = [], uvMeshes = [], police = [], xmasLights = [], hides = [];
    const { W, D, H } = L;
    const floorMap = { carpet: () => TEX.carpet([W / 1.2, D / 1.2]), wood: () => TEX.wood([W / 2, D / 2]), tiles: () => TEX.tiles([W / 1.2, D / 1.2]), concrete: () => TEX.concrete([W / 2, D / 2]), marble: () => TEX.marble([W / 2, D / 2]) }[L.floor]();
    const plane = (w, hh, m, pos, rot) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, hh), m); p.position.set(...pos); p.rotation.set(...rot); p.receiveShadow = true; g.add(p); return p; };
    plane(W, D, mat({ map: floorMap, roughness: L.floor === 'tiles' || L.floor === 'marble' ? 0.35 : 0.95 }), [0, 0, -D / 2], [-Math.PI / 2, 0, 0]);
    plane(W, D, mat({ map: TEX.plaster([W / 2, D / 2]), color: L.gallery ? '#f4f0e8' : '#ffffff' }), [0, H, -D / 2], [Math.PI / 2, 0, 0]);
    const wX = wallMaterial(L, W), wZ = wallMaterial(L, D);
    plane(W, H, wX, [0, H / 2, -D], [0, 0, 0]);
    plane(W, H, wX, [0, H / 2, 0], [0, Math.PI, 0]);
    plane(D, H, wZ, [-W / 2, H / 2, -D / 2], [0, Math.PI / 2, 0]);
    plane(D, H, wZ, [W / 2, H / 2, -D / 2], [0, -Math.PI / 2, 0]);
    const bbM = mat({ color: L.gallery ? '#e8e2d4' : '#2a1a10' });
    for (const [w, x, z, ry] of [[W, 0, -D + 0.01, 0], [W, 0, -0.01, Math.PI], [D, -W / 2 + 0.01, -D / 2, Math.PI / 2], [D, W / 2 - 0.01, -D / 2, -Math.PI / 2]]) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, L.gallery ? 0.9 : 0.12, 0.02), bbM); b.position.set(x, L.gallery ? 0.45 : 0.06, z); b.rotation.y = ry; g.add(b);
    }
    const onWall = (wall, u, y, off = 0.012) => {
      if (wall === 'back') return { p: new THREE.Vector3(-W / 2 + u * W, y, -D + off), ry: 0 };
      if (wall === 'front') return { p: new THREE.Vector3(W / 2 - u * W, y, -off), ry: Math.PI };
      if (wall === 'left') return { p: new THREE.Vector3(-W / 2 + off, y, -u * D), ry: Math.PI / 2 };
      return { p: new THREE.Vector3(W / 2 - off, y, -u * D), ry: -Math.PI / 2 };
    };
    for (const [x, z, k] of L.bulbs) {
      const light = new THREE.PointLight(L.gallery ? '#fff6e8' : '#ffcf8a', 2.6 * k + 0.4, L.gallery ? 10 : 7, 1.8);
      light.position.set(x, H - 0.55, z); g.add(light);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), new THREE.MeshBasicMaterial({ color: '#ffe8b0' })); bulb.position.copy(light.position); g.add(bulb);
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.5), mat({ color: '#111' })); cord.position.set(x, H - 0.27, z); g.add(cord);
      bulbs.push({ light, bulb, base: light.intensity, k });
    }
    if (L.police) { // red/blue squad car lights flashing through a window
      const pl = onWall(L.police, 0.5, 1.6, 0.05);
      const win = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.0), new THREE.MeshBasicMaterial({ color: '#0a1424' })); win.position.copy(pl.p); win.rotation.y = pl.ry; g.add(win);
      const blinds = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.0), mat({ map: TEX.blinds(), transparent: true, opacity: 0.85 })); blinds.position.copy(pl.p); blinds.position.add(new THREE.Vector3(0, 0, 0).set(Math.sin(pl.ry) * 0.01, 0, Math.cos(pl.ry) * 0.01)); blinds.rotation.y = pl.ry; g.add(blinds);
      const inward = new THREE.Vector3(Math.sin(pl.ry), 0, Math.cos(pl.ry));
      for (const [col, ph] of [['#ff2030', 0], ['#2050ff', Math.PI]]) {
        const l = new THREE.PointLight(col, 0, 7, 1.5); l.position.copy(pl.p).addScaledVector(inward, 0.4); g.add(l); police.push({ l, ph });
      }
    }
    if (L.tape) { // police tape across a corner
      const t = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(W, D) * 0.9, 0.09), new THREE.MeshBasicMaterial({ map: TEX.tape('POLICE LINE  DO NOT CROSS'), side: THREE.DoubleSide }));
      t.position.set(W / 2 - 0.9, 1.0, -D + 0.9); t.rotation.set(0, Math.PI / 4, 0.06); g.add(t);
    }
    // exits
    for (const ex of rd.exits) {
      const obj = makeExit(ex, onWall, W, D, H);
      g.add(obj.group);
      interact.push({ mesh: obj.hit, exit: ex, obj });
    }
    // writing on the walls
    roomWriting(rd, v).forEach((w, i) => {
      const style = w.kind === 'uv' ? 'uv' : 'blood';
      const { tex, aspect } = bloodTexture(w.text, false, style);
      const wdt = Math.min(w.wall === 'back' || w.wall === 'front' ? W * 0.8 : D * 0.42, 2.4);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(wdt, wdt / aspect), style === 'uv'
        ? new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })
        : mat({ map: tex, transparent: true, roughness: 0.4, polygonOffset: true, polygonOffsetFactor: -2 }));
      const pl = onWall(w.wall, w.u, H * w.v, 0.02 + i * 0.002);
      m.position.copy(pl.p); m.rotation.y = pl.ry; g.add(m);
      if (style === 'uv') { m.visible = false; uvMeshes.push(m); }
    });
    if (rd.digit && v.code) {
      const { tex, aspect } = bloodTexture(String(v.code[rd.digit.i]), true);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.7 * aspect, 0.7), mat({ map: tex, transparent: true, roughness: 0.4 }));
      const pl = onWall(rd.digit.wall, rd.digit.u, H * rd.digit.v, 0.03); m.position.copy(pl.p); m.rotation.y = pl.ry; g.add(m);
    }
    // decorative props
    for (const spec of L.props || []) {
      const [kind, a, b, c] = spec.split(':');
      if (kind === 'photo') {
        const pl = onWall(a, +b, 1.55, 0.03);
        const fr = new THREE.Group();
        const frame = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.62, 0.03), mat({ color: '#2b1a0e', roughness: 0.6 }));
        const pic = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.54), mat({ map: loadTex(c), roughness: 0.35 })); pic.position.z = 0.017;
        fr.add(frame, pic); fr.position.copy(pl.p); fr.rotation.y = pl.ry; fr.rotation.z = rnd(-0.05, 0.05); g.add(fr);
      } else if (kind === 'pipes') {
        const x = a === 'left' ? -W / 2 + 0.12 : W / 2 - 0.12;
        for (const y of [H - 0.25, H - 0.45]) { const pp = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, D, 10), mat({ color: '#4a3a2a', metalness: 0.6, roughness: 0.5 })); pp.rotation.x = Math.PI / 2; pp.position.set(x, y, -D / 2); pp.castShadow = true; g.add(pp); }
      } else if (kind === 'fireplace') {
        const pl = onWall(a, +b, 0, 0.3);
        const fp = new THREE.Group(); fp.position.copy(pl.p); fp.rotation.y = pl.ry;
        const brick = mat({ map: TEX.brick([1, 1]) });
        const box = (w2, h2, d2, x2, y2, z2, m2) => { const mm = new THREE.Mesh(new THREE.BoxGeometry(w2, h2, d2), m2); mm.position.set(x2, y2, z2); mm.castShadow = true; mm.receiveShadow = true; fp.add(mm); };
        box(1.6, 1.1, 0.5, 0, 0.55, 0, brick); box(1.8, 0.08, 0.6, 0, 1.12, 0.03, mat({ color: '#3a2414' }));
        const hole = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.7), new THREE.MeshBasicMaterial({ color: '#050302' })); hole.position.set(0, 0.4, 0.26); fp.add(hole);
        const ember = new THREE.PointLight('#ff6a20', 1.2, 3, 2); ember.position.set(0, 0.3, 0.5); fp.add(ember); bulbs.push({ light: ember, bulb: hole, base: 1.2, k: 1, ember: true });
        for (let i = 0; i < 3; i++) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.32, 0.05), mat({ color: ['#a01818', '#1f6b2b', '#e8e0d0'][i] })); st.position.set(-0.5 + i * 0.5, 0.92, 0.3); fp.add(st); }
        g.add(fp);
        colliders.push(boxAround(pl.p, pl.ry, 1.7, 0.7));
      } else {
        const p = makeProp(kind, +a, +b, c);
        if (p) { g.add(p.group); if (p.box) colliders.push(p.box); if (p.lights) xmasLights.push(...p.lights); }
      }
    }
    // interactive objects
    for (const o of rd.objects || []) {
      const made = makeObject(o, onWall, rd, W, D, H, interact);
      if (!made) continue;
      g.add(made.group);
      if (made.box) colliders.push(made.box);
      if (made.lights) xmasLights.push(...made.lights);
      interact.push({ mesh: made.hit, objDef: o, made });
      if (o.act === 'hide') hides.push({ o, made });
    }
    hemi.intensity = isHorror() ? 0.05 : 0.5;
    renderer.toneMappingExposure = isHorror() ? 1.0 : 1.25;
    hemi.color.set(isHorror() ? '#2a2a2a' : '#8a8f9a');
    post.uniforms.uSat.value = isHorror() ? 0.62 : 0.8;
    scene.fog.density = isHorror() ? 0.11 : 0.05;
    return { group: g, colliders, interact, bulbs, uvMeshes, police, xmasLights, hides, L, W, D, H, rd };
  }
  function boxAround(p, ry, w, d) {
    const sw = Math.abs(Math.cos(ry)) > 0.5;
    const hw = (sw ? w : d) / 2, hd = (sw ? d : w) / 2;
    return { x0: p.x - hw, x1: p.x + hw, z0: p.z - hd, z1: p.z + hd };
  }
  function makeExit(ex, onWall, W, D, H) {
    const group = new THREE.Group();
    const frameM = mat({ color: '#2a190d', roughness: 0.7 });
    let hit, pivot = null, leaf = null, voidPos = new THREE.Vector3(), openAnim = null;
    const d = ex;
    if (d.wall === 'ceiling') {
      const x = -W / 2 + d.u * W, z = -d.v * D;
      const hatch = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.04, 0.9), mat({ map: TEX.door() })); hatch.position.set(x, H - 0.02, z); group.add(hatch);
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.9), mat({ color: '#ccc' })); cord.position.set(x, H - 0.47, z + 0.3); group.add(cord);
      hit = new THREE.Mesh(new THREE.BoxGeometry(1, 1.2, 1), new THREE.MeshBasicMaterial({ visible: false })); hit.position.set(x, H - 0.6, z); group.add(hit);
      voidPos.set(x, H + 0.3, z);
      openAnim = (t) => { hatch.rotation.x = -t * 1.4; hatch.position.y = H - 0.02 - t * 0.35; };
      return { group, hit, voidPos, openAnim, kind: 'hatch' };
    }
    if (d.wall === 'floor') {
      hit = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.7, 2.2), new THREE.MeshBasicMaterial({ visible: false })); hit.position.set(d.x, 0.35, d.z); group.add(hit);
      voidPos.set(d.x - 0.2, 0.15, d.z);
      return { group, hit, voidPos, openAnim: null, kind: 'underbed' };
    }
    const pl = onWall(d.wall, d.u, 0, 0);
    group.position.copy(pl.p); group.rotation.y = pl.ry;
    const dw = d.type === 'closet' ? 1.3 : d.type === 'frontdoor' ? 1.0 : d.type === 'window' ? 1.3 : d.type === 'arch' ? 1.4 : 0.92;
    const dh = d.type === 'window' ? 1.2 : d.type === 'arch' ? 2.3 : 2.08;
    const y0 = d.type === 'window' ? 0.9 : 0;
    const voidBox = new THREE.Mesh(new THREE.BoxGeometry(dw + 0.3, dh + 0.2, 3), new THREE.MeshBasicMaterial({ color: '#000', side: THREE.BackSide }));
    voidBox.position.set(0, y0 + dh / 2, -1.5); group.add(voidBox);
    voidPos.set(0, 0, -1.6);
    const fr = (w2, h2, x, y) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w2, h2, 0.12), frameM); m.position.set(x, y, 0.02); m.castShadow = true; group.add(m); };
    fr(0.09, dh + 0.09, -dw / 2 - 0.045, y0 + dh / 2); fr(0.09, dh + 0.09, dw / 2 + 0.045, y0 + dh / 2); fr(dw + 0.18, 0.09, 0, y0 + dh + 0.045);
    if (!isHorror() && ex.label) { // crime: little name plates above doors
      const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.155), new THREE.MeshBasicMaterial({ map: TEX.label(ex.label.replace(/^The /, '').slice(0, 22)) }));
      plate.position.set(0, y0 + dh + 0.2, 0.09); group.add(plate);
    }
    if (d.type === 'window') {
      fr(dw + 0.18, 0.08, 0, y0 - 0.04);
      const glow = new THREE.Mesh(new THREE.PlaneGeometry(dw, dh), new THREE.MeshBasicMaterial({ color: '#0d1a2e' })); glow.position.set(0, y0 + dh / 2, -0.06); group.add(glow);
      const blinds = new THREE.Mesh(new THREE.PlaneGeometry(dw, dh), mat({ map: TEX.blinds(), roughness: 0.6 })); blinds.position.set(0, y0 + dh / 2, -0.02); group.add(blinds);
      openAnim = (t) => { blinds.scale.y = 1 - t * 0.85; blinds.position.y = y0 + dh - (dh * (1 - t * 0.85)) / 2; };
    } else if (d.type === 'arch' || d.type === 'stairsdown' || d.type === 'stairsup') {
      if (d.type !== 'arch') {
        const stepM = mat({ map: TEX.wood([1, 0.2]) });
        for (let i = 0; i < 8; i++) { const st = new THREE.Mesh(new THREE.BoxGeometry(dw, 0.18, 0.28), stepM); st.position.set(0, d.type === 'stairsup' ? 0.09 + i * 0.19 : -0.09 - i * 0.19, -0.2 - i * 0.28); st.receiveShadow = true; group.add(st); }
      }
      if (d.requires) { // a locked gate across the arch
        const gate = new THREE.Group(); gate.position.set(0, 0, 0.02);
        for (let i = 0; i < 8; i++) { const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, dh), mat({ color: '#8a6a2a', metalness: 0.8, roughness: 0.35 })); bar.position.set(-dw / 2 + 0.09 + i * (dw - 0.18) / 7, dh / 2, 0); gate.add(bar); }
        group.add(gate); openAnim = (t) => { gate.position.y = t * dh * 0.95; };
      }
    } else {
      pivot = new THREE.Group(); pivot.position.set(-dw / 2, y0, 0); group.add(pivot);
      const leafs = d.type === 'closet' ? 2 : 1;
      for (let k = 0; k < leafs; k++) {
        const lw = dw / leafs;
        const metal = d.type === 'lockdoor' && (S?.theme === 'horror' ? roomIsConcrete() : true);
        const lf = new THREE.Mesh(new THREE.BoxGeometry(lw - 0.01, dh - 0.01, 0.045), metal ? mat({ map: TEX.concrete([0.5, 1]), color: '#9aa0a6', metalness: 0.6, roughness: 0.5 }) : mat({ map: TEX.door(), roughness: 0.75 }));
        lf.castShadow = true; lf.receiveShadow = true;
        if (k === 0) { lf.position.set(lw / 2, dh / 2, 0); pivot.add(lf); } else { const p2 = new THREE.Group(); p2.position.set(dw / 2, y0, 0); group.add(p2); lf.position.set(-lw / 2, dh / 2, 0); p2.add(lf); leaf = p2; }
        const knob = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), mat({ color: '#c9a65a', metalness: 0.8, roughness: 0.3 }));
        knob.position.set(k === 0 ? lw - 0.08 : -lw + 0.08, dh * 0.47, 0.04); (k === 0 ? pivot : leaf).add(knob);
      }
      if (d.type === 'frontdoor') { const win = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.4), new THREE.MeshBasicMaterial({ color: '#1a2a40' })); win.position.set(dw / 2, dh * 0.78, 0.025); pivot.add(win); }
      if (d.type === 'lockdoor') {
        const chain = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 6, 14), mat({ color: '#777', metalness: 0.9, roughness: 0.4 })); chain.position.set(dw - 0.1, dh * 0.47, 0.06); pivot.add(chain);
        const lockB = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 0.04), mat({ color: '#6a5a30', metalness: 0.8, roughness: 0.35 })); lockB.position.set(dw - 0.1, dh * 0.41, 0.07); pivot.add(lockB);
      }
      const l2 = leaf;
      openAnim = (t) => { pivot.rotation.y = -t * 1.45; if (l2) l2.rotation.y = t * 1.45; };
    }
    hit = new THREE.Mesh(new THREE.BoxGeometry(dw + 0.1, dh + 0.1, 0.5), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.set(0, y0 + dh / 2, 0.15); group.add(hit);
    group.updateMatrixWorld(true);
    voidPos.copy(group.localToWorld(voidPos.clone()));
    const anchor = { wall: d.wall, u: d.u, dw, dh };
    return { group, hit, voidPos, openAnim, kind: d.type, anchor };
  }
  const roomIsConcrete = () => true;

  function makeProp(kind, x, z, extra) {
    const g = new THREE.Group(); g.position.set(x, 0, z);
    const wood = mat({ map: TEX.wood([1, 1]), roughness: 0.7 });
    let box = null, lights = null;
    const add = (geo, m, px, py, pz) => { const o = new THREE.Mesh(geo, m); o.position.set(px, py, pz); o.castShadow = true; o.receiveShadow = true; g.add(o); return o; };
    const bx = (w, d) => ({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 });
    switch (kind) {
      case 'bed':
        add(new THREE.BoxGeometry(1.5, 0.35, 2.05), wood, 0, 0.22, 0);
        add(new THREE.BoxGeometry(1.42, 0.2, 1.95), mat({ color: '#b8ad94' }), 0, 0.5, 0);
        add(new THREE.BoxGeometry(1.48, 0.08, 1.4), mat({ map: TEX.wallpaper('#8a6a4a', '#5c2a20', [2, 2]) }), 0, 0.63, 0.25);
        add(new THREE.BoxGeometry(0.6, 0.12, 0.35), mat({ color: '#d8d0bc' }), -0.35, 0.66, -0.75);
        add(new THREE.BoxGeometry(1.55, 1.0, 0.08), wood, 0, 0.6, -1.03);
        box = bx(1.56, 2.1); break;
      case 'dresser': {
        if (extra !== 'back') g.rotation.y = -Math.PI / 2;
        add(new THREE.BoxGeometry(1.2, 0.9, 0.5), wood, 0, 0.45, 0);
        for (let i = 0; i < 3; i++) add(new THREE.BoxGeometry(1.1, 0.02, 0.02), mat({ color: '#111' }), 0, 0.2 + i * 0.25, 0.26);
        if (isHorror()) { add(new THREE.BoxGeometry(0.22, 0.09, 0.08), mat({ color: '#1a120a' }), -0.3, 0.95, 0.05); const face = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.075), new THREE.MeshBasicMaterial({ map: TEX.clock() })); face.position.set(-0.3, 0.95, 0.091); g.add(face); }
        box = extra === 'back' ? bx(1.24, 0.54) : bx(0.54, 1.24); break;
      }
      case 'table':
        add(new THREE.BoxGeometry(1.0, 0.05, 0.7), wood, 0, 0.76, 0);
        for (const [a, b] of [[-0.45, -0.3], [0.45, -0.3], [-0.45, 0.3], [0.45, 0.3]]) add(new THREE.BoxGeometry(0.05, 0.76, 0.05), wood, a, 0.38, b);
        box = bx(1.04, 0.74); break;
      case 'desk':
        add(new THREE.BoxGeometry(1.6, 0.05, 0.75), wood, 0, 0.76, 0);
        add(new THREE.BoxGeometry(0.45, 0.74, 0.7), wood, -0.55, 0.37, 0); add(new THREE.BoxGeometry(0.05, 0.74, 0.7), wood, 0.77, 0.37, 0);
        add(new THREE.BoxGeometry(0.42, 0.08, 0.3), mat({ color: '#2a2a2a' }), 0.4, 0.82, -0.1);
        box = bx(1.64, 0.8); break;
      case 'counter':
        if (extra === 'x') { add(new THREE.BoxGeometry(2.6, 0.9, 0.6), wood, 0, 0.45, 0); add(new THREE.BoxGeometry(2.65, 0.04, 0.65), mat({ color: '#c9c3b0', roughness: 0.4 }), 0, 0.92, 0); box = bx(2.7, 0.7); }
        else { add(new THREE.BoxGeometry(0.65, 0.9, 2.4), wood, 0, 0.45, 0); add(new THREE.BoxGeometry(0.7, 0.04, 2.45), mat({ color: '#c9c3b0', roughness: 0.4 }), 0, 0.92, 0); box = bx(0.7, 2.5); }
        break;
      case 'fridge':
        add(new THREE.BoxGeometry(0.8, 1.75, 0.7), mat({ color: '#d9d2bc', roughness: 0.45 }), 0, 0.875, 0);
        add(new THREE.BoxGeometry(0.03, 0.4, 0.03), mat({ color: '#888', metalness: 0.8 }), -0.3, 1.2, 0.37);
        box = bx(0.84, 0.74); break;
      case 'coat':
        add(new THREE.CylinderGeometry(0.025, 0.03, 1.8), wood, 0, 0.9, 0); add(new THREE.BoxGeometry(0.45, 0.9, 0.25), mat({ color: '#3b3a2c' }), 0.05, 1.2, 0);
        box = bx(0.5, 0.4); break;
      case 'sofa':
        add(new THREE.BoxGeometry(0.9, 0.45, 2.0), mat({ color: '#5a3a2a' }), 0, 0.23, 0); add(new THREE.BoxGeometry(0.25, 0.5, 2.0), mat({ color: '#4a2e20' }), 0.35, 0.65, 0);
        box = bx(0.95, 2.05); break;
      case 'crib':
        add(new THREE.BoxGeometry(0.7, 0.05, 1.2), wood, 0, 0.5, 0);
        for (let i = 0; i < 9; i++) for (const s2 of [-1, 1]) add(new THREE.CylinderGeometry(0.012, 0.012, 0.5), wood, -0.32 + i * 0.08, 0.75, s2 * 0.58);
        box = bx(0.75, 1.25); break;
      case 'tree': case 'smalltree': {
        const sc = kind === 'tree' ? 1 : 0.6;
        for (let i = 0; i < 4; i++) add(new THREE.ConeGeometry((0.9 - i * 0.18) * sc, 0.8 * sc, 12), mat({ color: '#1d3a22', roughness: 1 }), 0, (0.6 + i * 0.45) * sc, 0);
        add(new THREE.CylinderGeometry(0.06, 0.08, 0.4 * sc), wood, 0, 0.2 * sc, 0);
        lights = [];
        for (let i = 0; i < 24; i++) {
          const a = i * 2.4, hh = (0.4 + (i / 24) * 1.7) * sc, r = (0.9 - (hh / sc - 0.4) * 0.45) * sc;
          const col = ['#ff3030', '#30ff60', '#3070ff', '#ffd030'][i % 4];
          const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.03 * sc + 0.01, 6, 5), new THREE.MeshBasicMaterial({ color: col }));
          b2.position.set(Math.cos(a) * r, hh, Math.sin(a) * r); g.add(b2); lights.push({ m: b2, col: new THREE.Color(col), ph: Math.random() * 6 });
        }
        const glow = new THREE.PointLight('#ffb080', 1.4 * sc, 4, 2); glow.position.set(0, 1 * sc, 0.6); g.add(glow);
        box = bx(1.6 * sc, 1.6 * sc); break;
      }
      case 'boiler':
        add(new THREE.CylinderGeometry(0.6, 0.6, 2.0, 18), mat({ color: '#5a4a3a', metalness: 0.6, roughness: 0.6 }), 0, 1.0, 0);
        add(new THREE.CylinderGeometry(0.1, 0.1, 0.6), mat({ color: '#3a2a1a', metalness: 0.6 }), 0, 2.2, 0);
        { const glowB = new THREE.PointLight('#ff5a10', 0.6, 2.5, 2); glowB.position.set(0, 0.4, 0.7); g.add(glowB); }
        box = bx(1.3, 1.3); break;
      case 'crate':
        add(new THREE.BoxGeometry(0.7, 0.7, 0.7), mat({ map: TEX.wood([1, 1]), color: '#a88a5a' }), 0, 0.35, 0); box = bx(0.72, 0.72); break;
      case 'shelf':
        add(new THREE.BoxGeometry(0.4, 2.0, 1.4), wood, 0, 1.0, 0);
        for (let i = 0; i < 5; i++) for (let k = 0; k < 6; k++) add(new THREE.BoxGeometry(0.28, 0.28, 0.05), mat({ color: ['#5a1a1a', '#1a3a5a', '#3a3a1a', '#4a2a4a'][(i + k) % 4] }), 0.03, 0.25 + i * 0.38, -0.55 + k * 0.2);
        box = bx(0.45, 1.45); break;
      case 'tv':
        add(new THREE.BoxGeometry(0.6, 0.5, 0.5), mat({ color: '#3a2a1a' }), 0, 0.85, 0); add(new THREE.BoxGeometry(0.5, 0.6, 0.45), wood, 0, 0.3, 0);
        { const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.34), new THREE.MeshBasicMaterial({ color: '#6a7a8a' })); scr.position.set(0, 0.86, 0.26); g.add(scr); const tl = new THREE.PointLight('#9ab0ff', 0.5, 3, 2); tl.position.set(0, 0.9, 0.6); g.add(tl); }
        box = bx(0.62, 0.54); break;
      case 'bench':
        add(new THREE.BoxGeometry(2.0, 0.08, 0.5), mat({ color: '#3a2a1a' }), 0, 0.45, 0); add(new THREE.BoxGeometry(0.1, 0.45, 0.45), mat({ color: '#222' }), -0.9, 0.22, 0); add(new THREE.BoxGeometry(0.1, 0.45, 0.45), mat({ color: '#222' }), 0.9, 0.22, 0);
        box = bx(2.05, 0.55); break;
      case 'cabinetfile':
        add(new THREE.BoxGeometry(0.5, 1.3, 0.6), mat({ color: '#6a7068', metalness: 0.5, roughness: 0.5 }), 0, 0.65, 0); box = bx(0.55, 0.65); break;
      case 'monitor':
        for (let i = 0; i < 3; i++) { add(new THREE.BoxGeometry(0.4, 0.32, 0.25), mat({ color: '#1a1a1a' }), -0.45 + i * 0.45, 1.0, 0); const sc2 = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.26), new THREE.MeshBasicMaterial({ color: i === 1 ? '#203020' : '#304050' })); sc2.position.set(-0.45 + i * 0.45, 1.0, 0.13); g.add(sc2); }
        { const ml = new THREE.PointLight('#8ab0ff', 0.6, 3, 2); ml.position.set(0, 1, 0.6); g.add(ml); }
        break;
      default: return null;
    }
    return { group: g, box, lights };
  }

  // interactive objects (evidence, gifts, lockers, panels…)
  function makeObject(o, onWall, rd, W, D, H, interact) {
    const g = new THREE.Group();
    let hit, box = null, lights = null, openAnim = null, burstPos = null;
    const hitBox = (w, h2, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h2, d), new THREE.MeshBasicMaterial({ visible: false })); m.position.set(x, y, z); g.add(m); return m; };
    const add = (geo, m, px, py, pz) => { const ob = new THREE.Mesh(geo, m); ob.position.set(px, py, pz); ob.castShadow = true; ob.receiveShadow = true; g.add(ob); return ob; };
    if (o.exit) { // keypad / padlock attached to an exit
      const ex = interact.find((i) => i.exit?.id === o.exit);
      if (!ex) return null;
      const an = ex.obj.anchor;
      const pl = onWall(an.wall, an.u, 0, 0.02);
      g.position.copy(pl.p); g.rotation.y = pl.ry;
      if (o.prop === 'padlock') { add(new THREE.BoxGeometry(0.1, 0.12, 0.05), mat({ color: '#8a7a40', metalness: 0.8, roughness: 0.35 }), an.dw / 2 - 0.1, 0.95, 0.1); hit = hitBox(0.5, 0.5, 0.3, an.dw / 2 - 0.1, 0.95, 0.15); }
      else { add(new THREE.BoxGeometry(0.14, 0.2, 0.03), mat({ color: '#2a2a2a', metalness: 0.6 }), an.dw / 2 + 0.25, 1.3, 0.02); const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.04), new THREE.MeshBasicMaterial({ color: '#30ff60' })); sc.position.set(an.dw / 2 + 0.25, 1.36, 0.036); g.add(sc); hit = hitBox(0.35, 0.4, 0.3, an.dw / 2 + 0.25, 1.3, 0.12); }
      return { group: g, hit, box, lights };
    }
    let placed = false;
    if (o.wall) {
      const pl = onWall(o.wall, o.u, H * (o.v ?? 0.5), 0.02);
      g.position.copy(pl.p); g.rotation.y = pl.ry; placed = true;
    } else g.position.set(o.x, o.y || 0, o.z);
    const p = o.prop;
    if (p === 'note') {
      const paper = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.3), mat({ color: '#efe8d4', roughness: 1 }));
      if (placed) paper.position.z = 0.01; else { paper.rotation.x = -Math.PI / 2; paper.rotation.z = rnd(-0.3, 0.3); paper.position.y = 0.005; }
      g.add(paper);
      const ink = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.2), mat({ map: TEX.label('▬ ▬▬ ▬▬▬', '#efe8d4', '#555') }));
      ink.position.copy(paper.position); ink.rotation.copy(paper.rotation); if (placed) ink.position.z = 0.012; else ink.position.y = 0.007; g.add(ink);
      hit = placed ? hitBox(0.5, 0.5, 0.3, 0, 0, 0.1) : hitBox(0.5, 0.3, 0.5, 0, 0.1, 0);
    } else if (p === 'marker') {
      const tent = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.16, 3), mat({ color: '#f2c514', roughness: 0.5 })); tent.position.y = 0.08; g.add(tent);
      hit = hitBox(0.7, 0.8, 0.7, 0, 0.4, 0);
      if (o.act === 'take') { const uvl = add(new THREE.CylinderGeometry(0.03, 0.035, 0.22, 10), mat({ color: '#2a1a4a', emissive: '#6a2ab0', emissiveIntensity: 0.6 }), 0.2, 0.03, 0); uvl.rotation.z = Math.PI / 2; }
    } else if (p === 'gift') {
      const boxM = add(new THREE.BoxGeometry(0.5, 0.4, 0.5), mat({ color: o.color, roughness: 0.6 }), 0, 0.2, 0);
      const lid = add(new THREE.BoxGeometry(0.54, 0.08, 0.54), mat({ color: o.color, roughness: 0.6 }), 0, 0.44, 0);
      add(new THREE.BoxGeometry(0.52, 0.41, 0.06), mat({ color: '#f0e6d0' }), 0, 0.2, 0);
      const bow = add(new THREE.TorusKnotGeometry(0.06, 0.02, 32, 6), mat({ color: o.id === 'gGOLD' ? '#e8c040' : o.id === 'gGREEN' ? '#40c060' : '#e03030' }), 0, 0.52, 0);
      openAnim = (t) => { lid.position.y = 0.44 + t * 0.6; lid.rotation.x = t * 1.2; bow.position.y = 0.52 + t * 0.6; };
      void boxM;
      hit = hitBox(0.7, 0.8, 0.7, 0, 0.3, 0); box = { x0: o.x - 0.27, x1: o.x + 0.27, z0: o.z - 0.27, z1: o.z + 0.27 };
      burstPos = new THREE.Vector3(o.x, 0, o.z);
    } else if (p === 'locker') {
      add(new THREE.BoxGeometry(0.8, 2.0, 0.55), mat({ color: '#6a726a', metalness: 0.6, roughness: 0.5 }), 0, 1.0, 0);
      const piv = new THREE.Group(); piv.position.set(-0.38, 0, 0.28); g.add(piv);
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.74, 1.9, 0.03), mat({ color: '#7a827a', metalness: 0.6, roughness: 0.45 })); door.position.set(0.37, 1.0, 0); door.castShadow = true; piv.add(door);
      const num = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.1), new THREE.MeshBasicMaterial({ map: TEX.label(String(o.num)) })); num.position.set(0.37, 1.65, 0.02); piv.add(num);
      openAnim = (t) => { piv.rotation.y = -t * 1.6; };
      hit = hitBox(0.85, 2.0, 0.7, 0, 1.0, 0.2); box = { x0: o.x - 0.42, x1: o.x + 0.42, z0: o.z - 0.3, z1: o.z + 0.3 };
      burstPos = new THREE.Vector3(o.x, 0, o.z + 0.4);
    } else if (p === 'fridge' || p === 'cabinet') {
      const w = p === 'fridge' ? 0.8 : 0.9, hh = p === 'fridge' ? 1.75 : 0.9;
      add(new THREE.BoxGeometry(w, hh, 0.65), mat({ color: p === 'fridge' ? '#d9d2bc' : '#6a4a2a', map: p === 'fridge' ? null : TEX.wood([1, 1]), roughness: 0.5 }), 0, hh / 2, 0);
      const piv = new THREE.Group(); piv.position.set(-w / 2, 0, 0.33); g.add(piv);
      const door = new THREE.Mesh(new THREE.BoxGeometry(w - 0.02, hh - 0.04, 0.04), mat({ color: p === 'fridge' ? '#e6dfca' : '#7a5a3a', roughness: 0.5 })); door.position.set(w / 2, hh / 2, 0); piv.add(door);
      if (p === 'fridge') { const bottle = add(new THREE.CylinderGeometry(0.05, 0.05, 0.25, 10), mat({ color: '#f4f4f0', roughness: 0.3 }), 0.1, 1.1, 0.05); void bottle; const fl = new THREE.PointLight('#e8f0ff', 0, 2, 2); fl.position.set(0, 1.2, 0.4); g.add(fl); openAnim = (t) => { piv.rotation.y = -t * 1.7; fl.intensity = t * 1.2; }; }
      else openAnim = (t) => { piv.rotation.y = -t * 1.6; };
      hit = hitBox(w + 0.1, hh, 0.8, 0, hh / 2, 0.2); box = { x0: o.x - w / 2 - 0.02, x1: o.x + w / 2 + 0.02, z0: o.z - 0.35, z1: o.z + 0.35 };
      burstPos = new THREE.Vector3(o.x, 0, o.z + 0.5);
    } else if (p === 'plate') {
      add(new THREE.BoxGeometry(1.0, 0.05, 0.7), mat({ map: TEX.wood([1, 1]) }), 0, 0.76, 0);
      for (const [a, b] of [[-0.45, -0.3], [0.45, -0.3], [-0.45, 0.3], [0.45, 0.3]]) add(new THREE.BoxGeometry(0.05, 0.76, 0.05), mat({ map: TEX.wood([1, 1]) }), a, 0.38, b);
      add(new THREE.CylinderGeometry(0.13, 0.13, 0.015, 20), mat({ color: '#efefe8', roughness: 0.3 }), 0, 0.79, 0);
      for (let i = 0; i < 3; i++) add(new THREE.CylinderGeometry(0.035, 0.035, 0.012, 12), mat({ color: '#8a5a2a' }), -0.04 + i * 0.04, 0.805, 0.02);
      const glass = add(new THREE.CylinderGeometry(0.035, 0.03, 0.12, 12), mat({ color: '#ddeeff', transparent: true, opacity: 0.35, roughness: 0.1 }), 0.2, 0.84, 0);
      const milk = add(new THREE.CylinderGeometry(0.032, 0.028, 0.1, 12), mat({ color: '#fbfbf6' }), 0.2, 0.83, 0); milk.visible = false;
      openAnim = () => { milk.visible = true; }; void glass;
      hit = hitBox(1.0, 1.0, 0.8, 0, 0.6, 0); box = { x0: o.x - 0.52, x1: o.x + 0.52, z0: o.z - 0.37, z1: o.z + 0.37 };
    } else if (p === 'ornament') {
      const orb = add(new THREE.SphereGeometry(0.075, 18, 14), new THREE.MeshStandardMaterial({ color: o.color, metalness: 0.7, roughness: 0.2, emissive: o.color, emissiveIntensity: 0.25 }), 0, 0, 0);
      openAnim = (t) => { orb.material.emissiveIntensity = 0.25 + t * 1.5; orb.scale.setScalar(1 + t * 0.3); };
      hit = hitBox(0.25, 0.25, 0.25, 0, 0, 0);
    } else if (p === 'safe') {
      add(new THREE.BoxGeometry(0.6, 0.6, 0.5), mat({ color: '#3a3e44', metalness: 0.7, roughness: 0.4 }), 0, 0.3, 0);
      add(new THREE.CylinderGeometry(0.07, 0.07, 0.04, 16), mat({ color: '#b0a070', metalness: 0.9, roughness: 0.3 }), 0.1, 0.32, 0.26).rotation.x = Math.PI / 2;
      hit = hitBox(0.7, 0.8, 0.7, 0, 0.35, 0.1); box = { x0: o.x - 0.32, x1: o.x + 0.32, z0: o.z - 0.27, z1: o.z + 0.27 };
    } else if (p === 'fusebox' || p === 'keybox' || p === 'vent') {
      const w = p === 'vent' ? 0.45 : 0.45, hh = p === 'vent' ? 0.3 : 0.6;
      add(new THREE.BoxGeometry(w, hh, 0.12), mat({ color: p === 'keybox' ? '#5a3a1a' : '#5a5f58', metalness: 0.6, roughness: 0.5 }), 0, 0, 0.06);
      if (p === 'vent') for (let i = 0; i < 5; i++) add(new THREE.BoxGeometry(w - 0.05, 0.02, 0.02), mat({ color: '#2a2a2a' }), 0, -0.1 + i * 0.05, 0.13);
      else { const lbl = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.075), new THREE.MeshBasicMaterial({ map: TEX.label(p === 'fusebox' ? 'DANGER' : 'KEYS', p === 'fusebox' ? '#e8c020' : '#e8e0c8') })); lbl.position.set(0, hh / 2 - 0.08, 0.125); g.add(lbl); }
      hit = hitBox(w + 0.3, hh + 0.3, 0.5, 0, 0, 0.2);
    } else if (p === 'board') {
      add(new THREE.BoxGeometry(1.2, 0.8, 0.03), mat({ color: '#8a6a3a', roughness: 1 }), 0, 0, 0.015);
      for (let i = 0; i < 3; i++) { const ph = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.3), mat({ color: '#e8e2d4' })); ph.position.set(-0.35 + i * 0.35, 0.05, 0.035); ph.rotation.z = rnd(-0.08, 0.08); g.add(ph); const sil = new THREE.Mesh(new THREE.CircleGeometry(0.06, 16), mat({ color: '#222' })); sil.position.set(-0.35 + i * 0.35, 0.08, 0.037); g.add(sil); }
      const str = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.01), new THREE.MeshBasicMaterial({ color: '#c01010' })); str.position.set(0, -0.15, 0.04); str.rotation.z = 0.15; g.add(str);
      hit = hitBox(1.3, 0.9, 0.5, 0, 0, 0.2);
    } else if (p === 'painting') {
      const tex = loadTex(o.img);
      const fr = add(new THREE.BoxGeometry(1.25, 0.95, 0.06), mat({ color: '#8a6a2a', metalness: 0.6, roughness: 0.4 }), 0, 0, 0.03);
      const pic = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.8), mat({ map: tex, roughness: 0.5 })); pic.position.set(0, 0, 0.065); g.add(pic);
      const lamp = new THREE.SpotLight('#fff2dc', 6, 3, 0.6, 0.6, 2); lamp.position.set(0, 0.9, 0.6); const tg = new THREE.Object3D(); tg.position.set(0, 0, 0); g.add(lamp, tg); lamp.target = tg;
      void fr;
      const pl2 = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.1), new THREE.MeshBasicMaterial({ map: TEX.label(txt(o.label, v).replace('Study "', '').replace('"', '').slice(0, 24)) })); pl2.position.set(0, -0.6, 0.02); g.add(pl2);
      hit = hitBox(1.3, 1.0, 0.5, 0, 0, 0.2);
    } else if (p === 'pedestal') {
      add(new THREE.BoxGeometry(0.6, 1.0, 0.6), mat({ map: TEX.marble([1, 1]), roughness: 0.3 }), 0, 0.5, 0);
      const plaque = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.1), new THREE.MeshBasicMaterial({ map: TEX.label(String(txt(o.label, v)).split('— ')[1] || '', '#c9a74a', '#2a1a00') })); plaque.position.set(0, 0.8, 0.305); g.add(plaque);
      if (!o.empty) {
        const tex = loadTex(o.img);
        const geo = new THREE.PlaneGeometry(1, 1); geo.translate(0, 0.5, 0);
        const st = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.4, roughness: 0.5, side: THREE.DoubleSide }));
        st.position.y = 1.0; st.castShadow = true; g.add(st);
        const fit = () => { if (tex.image?.width) { const hh = o.img.startsWith('bust') ? 0.75 : 1.7; st.scale.set(hh * tex.image.width / tex.image.height, hh, 1); } else setTimeout(fit, 200); }; fit();
        g.userData.billboard = st;
      } else { const dust = new THREE.Mesh(new THREE.CircleGeometry(0.2, 20), mat({ color: '#ddd', roughness: 1 })); dust.rotation.x = -Math.PI / 2; dust.position.y = 1.005; g.add(dust); }
      const lamp = new THREE.SpotLight('#fff2dc', 8, 4, 0.5, 0.6, 2); lamp.position.set(0, 3, 0.4); const tg = new THREE.Object3D(); tg.position.set(0, 1.2, 0); g.add(lamp, tg); lamp.target = tg;
      openAnim = (t) => { plaque.material.color.setRGB(1, 1 - t * 0.5, 1 - t); };
      hit = hitBox(0.8, 2.6, 0.8, 0, 1.3, 0); box = { x0: o.x - 0.32, x1: o.x + 0.32, z0: o.z - 0.32, z1: o.z + 0.32 };
    } else if (p === 'hidecloset') {
      const pl = onWall(o.wall, o.u, 0, 0); g.position.copy(pl.p); g.rotation.y = pl.ry;
      const fr = (w2, h2, x, y) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w2, h2, 0.12), mat({ color: '#2a190d' })); m.position.set(x, y, 0.02); g.add(m); };
      fr(0.08, 2.1, -0.5, 1.05); fr(0.08, 2.1, 0.5, 1.05); fr(1.08, 0.08, 0, 2.12);
      const piv = new THREE.Group(); piv.position.set(-0.45, 0, 0); g.add(piv);
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.05, 0.04), mat({ map: TEX.door() })); door.position.set(0.45, 1.03, 0); piv.add(door);
      const slats = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.5), mat({ map: TEX.blinds(), color: '#6a4a2a' })); slats.position.set(0.45, 1.5, 0.025); piv.add(slats);
      openAnim = (t) => { piv.rotation.y = -t * 1.2; };
      hit = hitBox(1.0, 2.1, 0.6, 0, 1.05, 0.25);
      const inward = new THREE.Vector3(Math.sin(pl.ry), 0, Math.cos(pl.ry));
      g.userData.hidePos = pl.p.clone().addScaledVector(inward, 0.35); g.userData.hideYaw = pl.ry + Math.PI;
    } else if (p === 'none') {
      hit = hitBox(1.2, 0.5, 0.5, 0, 0, 0.2);
    } else if (p === 'clock') {
      add(new THREE.BoxGeometry(0.22, 0.09, 0.08), mat({ color: '#1a120a' }), 0, 0, 0);
      hit = hitBox(0.5, 0.4, 0.5, 0, 0, 0);
    } else {
      hit = hitBox(0.7, 0.8, 0.7, 0, 0.4, 0);
    }
    if (o.clock) { const face = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.075), new THREE.MeshBasicMaterial({ map: TEX.clock(txt(o.clock, v)) })); face.position.set(0, 0, 0.041); g.add(face); }
    // a small yellow evidence tent next to crime evidence so it's findable
    if (!isHorror() && (o.act === 'examine' || o.act === 'search') && p !== 'marker' && p !== 'painting' && p !== 'none' && !placed) {
      const tent = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.11, 3), mat({ color: '#f2c514', roughness: 0.5 })); tent.position.set(0.18, (o.y || 0) > 0 ? 0.06 : 0.055, 0.1); g.add(tent);
    }
    return { group: g, hit, box, lights, openAnim, burstPos };
  }

  // ---------- creatures ----------
  class Creature {
    constructor(id, { height = 1.85, x = 0, z = -5 } = {}) {
      this.id = id; this.h = height;
      const tex = loadTex(`fig_${id}`);
      const m = new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.45, roughness: 0.85, side: THREE.DoubleSide, emissive: new THREE.Color('#1a1414'), emissiveIntensity: 0.25 });
      const geo = new THREE.PlaneGeometry(1, 1); geo.translate(0, 0.5, 0);
      this.mesh = new THREE.Mesh(geo, m);
      this.mesh.castShadow = true;
      this.mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.45 });
      this.tex = tex; this.sized = false;
      this.mesh.scale.set(height * 0.45, height, 1);
      this.x = x; this.z = z; this.dx = x; this.dz = z; this.state = 'idle'; this.speed = 0; this.t = Math.random() * 10; this.stepT = 0; this.y = 0;
      this.mesh.position.set(x, 0, z);
      room.group.add(this.mesh);
    }
    update(dt, target = player) {
      this.t += dt;
      if (!this.sized && this.tex.image && this.tex.image.width) { this.sized = true; this.mesh.scale.set(this.h * (this.tex.image.width / this.tex.image.height), this.h, 1); }
      if (this.state === 'run' || this.state === 'walk') {
        const vx = target.x - this.x, vz = target.z - this.z, d = Math.hypot(vx, vz);
        if (d > 0.01) { this.x += (vx / d) * this.speed * dt; this.z += (vz / d) * this.speed * dt; }
      }
      this.stepT -= dt;
      if (this.state !== 'run' || this.stepT <= 0) {
        this.stepT = this.state === 'run' ? 1 / rnd(9, 15) : 0;
        this.dx = this.x; this.dz = this.z;
        const run = this.state === 'run';
        this.mesh.position.set(this.dx + (run ? rnd(-0.05, 0.05) : 0), this.y + (run ? Math.abs(Math.sin(this.t * 14)) * 0.07 : 0), this.dz);
        this.mesh.rotation.z = run ? rnd(-0.09, 0.09) : Math.sin(this.t * 0.8) * 0.015 + (Math.random() < 0.006 ? rnd(-0.12, 0.12) : 0);
      }
      this.mesh.rotation.y = Math.atan2(player.x - this.dx, player.z - this.dz);
      this.mesh.rotation.x = this.state === 'run' ? -0.08 : 0;
      return Math.hypot(player.x - this.x, player.z - this.z);
    }
    seen() {
      const p = new THREE.Vector3(this.x, this.y + this.h * 0.6, this.z).project(camera);
      if (p.z > 1 || Math.abs(p.x) > 0.95 || Math.abs(p.y) > 0.95) return false;
      return Math.hypot(p.x, p.y) < 0.75;
    }
    remove() { room?.group.remove(this.mesh); this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
  }

  // ---------- scripted events ----------
  function setupEvents(rd) {
    events = [];
    const { W, D } = room;
    const ev = (o) => events.push({ done: false, t: 0, ...o });
    for (const e of rd.events || []) {
      if (e.type === 'cornerVanish') ev({ tick(s2, dt) {
        s2.t += dt;
        if (!s2.c && s2.t > (e.delay || 7)) { s2.c = new Creature(e.char, { x: e.at[0], z: e.at[1] }); s2.c.mesh.material.emissiveIntensity = 0.05; }
        if (s2.c && !s2.gone) { s2.c.update(dt); if (s2.c.seen() && Math.hypot(player.x - s2.c.x, player.z - s2.c.z) < 6) { s2.seenT = (s2.seenT || 0) + dt; if (s2.seenT > 0.35) { stinger(); s2.c.remove(); s2.gone = true; flickerT = 0.5; } } }
      } });
      if (e.type === 'flickerApproach') ev({ tick(s2, dt) {
        s2.t += dt;
        if (!s2.c) { s2.c = new Creature(e.char, { x: e.at[0], z: e.at[1] }); s2.next = 4; }
        if (s2.gone) return;
        const d = s2.c.update(dt);
        if (s2.c.state !== 'run' && s2.t > s2.next) {
          s2.next = s2.t + rnd(2.2, 3.6); flickerT = 0.35;
          setTimeout(() => { if (!s2.gone && s2.c.state !== 'run') { const vx = player.x - s2.c.x, vz = player.z - s2.c.z, dd = Math.hypot(vx, vz); const step = Math.min(rnd(1.4, 2.2), dd - 2.2); if (step > 0) { s2.c.x += vx / dd * step; s2.c.z += vz / dd * step; } } }, 180);
          ctx.sfx.creak();
        }
        if (s2.c.state !== 'run' && d < 4.2) { s2.c.state = 'run'; s2.c.speed = 7.5; ctx.sfx.whisper(); }
        if (s2.c.state === 'run' && d < 0.9) { s2.gone = true; s2.c.remove(); glitchScare(e.char); }
      } });
      if (e.type === 'crawlAcross') ev({ tick(s2, dt) {
        if (s2.gone) return;
        if (!s2.c && player.z < -2.2) { s2.c = new Creature(e.char, { x: -W / 2 - 0.2, z: player.z - 2.4, height: 1.15 }); ctx.sfx.whisper(); flickerT = 0.25; }
        if (s2.c) { s2.c.x += dt * 4.2; s2.c.update(dt); s2.c.mesh.position.y = Math.abs(Math.sin(s2.c.t * 22)) * 0.04; if (s2.c.x > W / 2 + 0.5) { s2.c.remove(); s2.gone = true; } }
      } });
      if (e.type === 'stare') ev({ tick(s2, dt) {
        if (!s2.a) { const ap = room.interact.find((i) => i.exit?.id === e.exit); const p = ap ? ap.obj.voidPos : new THREE.Vector3(-1.2, 0, -D); s2.a = new Creature(e.chars[0], { x: p.x - 0.35, z: -D + 0.4 }); s2.b = new Creature(e.chars[1], { x: p.x + 0.35, z: -D + 0.3 }); s2.stare = 0; }
        if (s2.gone) return;
        const da = s2.a.update(dt); s2.b.update(dt);
        const looking = (s2.a.seen() || s2.b.seen()) && da < 9;
        s2.stare = looking ? s2.stare + dt : Math.max(0, s2.stare - dt * 0.5);
        hurt = Math.max(hurt, Math.min(0.6, s2.stare / 4));
        if (s2.stare > 2.6 && s2.a.state !== 'run') { s2.a.state = s2.b.state = 'run'; s2.a.speed = 6.5; s2.b.speed = 5.8; ctx.sfx.scream(); }
        if (s2.a.state === 'run' && Math.min(da, Math.hypot(player.x - s2.b.x, player.z - s2.b.z)) < 0.9) { s2.gone = true; s2.a.remove(); s2.b.remove(); caught(e.chars[1]); setTimeout(() => { s2.gone = false; s2.a = null; s2.stare = 0; }, 7000); }
      } });
      if (e.type === 'runPast') ev({ tick(s2, dt) {
        s2.t += dt;
        if (s2.gone) return;
        if (!s2.c && s2.t > (e.delay || 9)) { s2.c = new Creature(e.char, { x: -W / 2 - 0.3, z: Math.max(-D + 0.6, Math.min(-0.6, player.z + 1.2)) }); ctx.sfx.whisper(); }
        if (s2.c) { s2.c.x += dt * 6.5; s2.c.dx = s2.c.x; s2.c.update(dt); s2.c.mesh.position.x = s2.c.x; if (Math.floor(s2.c.t * 6) % 2 === 0) footstep(0.6); if (s2.c.x > W / 2 + 0.6) { s2.c.remove(); s2.gone = true; } }
      } });
      if (e.type === 'weepingAngel') ev({ tick(s2, dt) {
        s2.t += dt;
        if (!s2.c) { s2.c = new Creature(e.char, { x: e.at[0], z: e.at[1], height: 0.75 }); s2.c.y = e.at[2] || 0; s2.hop = 0; }
        if (s2.gone) return;
        s2.c.update(dt); s2.c.mesh.rotation.z = 0;
        if (s2.t < 4) return;
        if (!s2.c.seen() || Math.hypot(player.x - s2.c.x, player.z - s2.c.z) > 7) {
          s2.hop -= dt;
          if (s2.hop <= 0) {
            s2.hop = 0.55; const vx = player.x - s2.c.x, vz = player.z - s2.c.z, d = Math.hypot(vx, vz);
            s2.c.x += (vx / d) * Math.min(0.7, d); s2.c.z += (vz / d) * Math.min(0.7, d); s2.c.y = 0; s2.c.dx = s2.c.x; s2.c.dz = s2.c.z;
            footstep(0.35);
            if (d < 1.0) { s2.gone = true; s2.c.remove(); caught(e.char); setTimeout(() => { s2.gone = false; s2.c = null; s2.t = 0; }, 7000); }
          }
        }
      } });
      if (e.type === 'stalker') ev({ tick(s2, dt) {
        s2.t += dt;
        if (!s2.c && (player.z < (e.trigger || -5) || s2.t > 14)) { s2.c = new Creature(e.char, { x: e.from[0], z: e.from[1], height: 1.95 }); s2.c.state = 'walk'; s2.c.speed = 0.75; musicTarget = { v: 0.5, m: 0.35 }; ctx.sfx.whisper(); }
        if (!s2.c || s2.gone) return;
        const d = s2.c.update(dt);
        s2.c.speed = d < 5 ? 1.6 : 0.85;
        if (d < 3 && s2.c.state !== 'run') { s2.c.state = 'run'; s2.c.speed = 6; }
        musicTarget = { v: Math.min(1, 0.4 + 3 / Math.max(1, d)), m: Math.max(0, Math.min(0.8, (d - 1.5) / 8)) };
        setIntensity(Math.min(1, 1.3 - d / 10));
        if (Math.floor(s2.t * (d < 5 ? 3 : 1.6)) !== Math.floor((s2.t - dt) * (d < 5 ? 3 : 1.6))) footstep(Math.min(1, 2.5 / d), true);
        if (d < 0.9) { s2.gone = true; s2.c.remove(); caught(e.char); setTimeout(() => { s2.gone = false; s2.c = null; s2.t = 0; musicTarget = { v: 0.3, m: 0.7 }; }, 8000); }
      } });
      if (e.type === 'patrol') ev({ tick(s2, dt) { // he walks the hall; when the sleigh bells ring he turns toward you — hide
        s2.t += dt;
        if (!s2.c) { s2.c = new Creature(e.char, { x: 0, z: -D + 1.2, height: 1.95 }); s2.dir = 1; s2.phaseT = 6; s2.mode = 'away'; s2.c.state = 'idle'; }
        const c = s2.c;
        s2.phaseT -= dt;
        if (s2.mode === 'away' && s2.phaseT < 2.2 && !s2.rang) { s2.rang = true; bells(); }
        if (s2.phaseT <= 0) { s2.mode = s2.mode === 'away' ? 'toward' : 'away'; s2.phaseT = s2.mode === 'toward' ? rnd(4.5, 6) : rnd(6, 9); s2.rang = false; }
        const targetZ = s2.mode === 'toward' ? Math.min(-1.5, player.z - 1.0) : -D + 1.2;
        const dz = targetZ - c.z;
        c.z += Math.sign(dz) * Math.min(Math.abs(dz), dt * (s2.mode === 'toward' ? 1.5 : 1.1)); c.dz = c.z;
        c.update(dt, { x: 0, z: c.z });
        c.mesh.visible = s2.mode === 'toward' || Math.random() > 0.002;
        const d = Math.hypot(player.x - c.x, player.z - c.z);
        hurt = Math.max(hurt, s2.mode === 'toward' && !player.hidden ? Math.max(0, 0.5 - d / 16) : 0);
        if (s2.mode === 'toward' && !player.hidden && d < 6.5 && !scareActive) {
          s2.spot = (s2.spot || 0) + dt;
          if (s2.spot > 0.6) { s2.spot = 0; caught(e.char); s2.mode = 'away'; s2.phaseT = 8; player.x = 0; player.z = -0.8; }
        } else s2.spot = 0;
      } });
      if (e.type === 'chase') ev({ tick(s2, dt) {
        s2.t += dt;
        if (!s2.c && s2.t > (e.delay || 3)) { s2.c = new Creature(e.char, { x: 0, z: -0.3, height: 2.0 }); s2.c.state = 'run'; s2.c.speed = e.speed || 3; ctx.sfx.scream(); musicTarget = { v: 1, m: 0 }; flickerT = 0.4; }
        if (!s2.c || s2.gone) return;
        const d = s2.c.update(dt);
        setIntensity(Math.min(1, 1.4 - d / 8));
        if (Math.floor(s2.t * 3) !== Math.floor((s2.t - dt) * 3)) footstep(1.2, true);
        if (d < 0.9) { s2.gone = true; s2.c.remove(); caught(e.char); setTimeout(() => { player.x = 0; player.z = -0.8; player.yaw = 0; s2.gone = false; s2.c = null; s2.t = 0; }, 1500); }
      } });
    }
  }

  // ---------- audio bits ----------
  function footstep(k = 1, heavy = false) { ctx.sfx.bounce?.(0.15 * k * (heavy ? 1.6 : 1)); }
  function stinger() { ctx.sfx.stinger(); glitch = Math.max(glitch, 0.5); }
  function bells() { for (let i = 0; i < 6; i++) setTimeout(() => ctx.sfx.rim?.(0.25), i * 140); }

  // ---------- scares ----------
  function glitchScare(charId, { hold = false, title = '', line = '', button = '', onDone } = {}) {
    scareActive = true;
    const src = `facecut_${charId}`;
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
    if (player.hidden) return { hideExit: true };
    ray.setFromCamera({ x: 0, y: 0 }, camera);
    const hits = ray.intersectObjects(room.interact.map((i) => i.mesh), false);
    if (!hits.length) return null;
    return room.interact.find((i) => i.mesh === hits[0].object);
  }
  function animate(fn, ms = 650) { const t0 = performance.now(); const go = () => { const k = Math.min(1, (performance.now() - t0) / ms); fn?.(k * k * (3 - 2 * k)); if (k < 1) requestAnimationFrame(go); }; go(); }
  function burst(charId, pos, kind, then) {
    const c = new Creature(charId, { x: pos.x, z: pos.z, height: kind === 'underbed' || kind === 'gift' ? 1.2 : 1.9 });
    if (kind === 'gift') c.h = 1.0;
    const ext = { t: 0 };
    flickerT = 0.6;
    setTimeout(() => { c.state = 'run'; c.speed = 9; }, 380);
    chase = (dt) => {
      ext.t += dt;
      if (kind === 'hatch') c.mesh.position.y = Math.max(0, 1.6 - ext.t * 4);
      const d = c.update(dt);
      if (d < 1.0 || ext.t > 1.4) { c.remove(); chase = null; then(); }
    };
  }
  function use() {
    if (scareActive || S?.phase !== 'play') return;
    if (player.hidden) { // step out of the closet
      const hd = player.hidden; player.hidden = null; els.hide.classList.remove('on'); hd.made.openAnim?.(0.0);
      animate(hd.made.openAnim, 300); setTimeout(() => hd.made.openAnim?.(0), 320);
      player.x = hd.out.x; player.z = hd.out.z; return;
    }
    if (busy || !interactTarget) return;
    const it = interactTarget;
    if (it.exit) return useExit(it);
    const o = it.objDef, made = it.made;
    const R = room.rd;
    switch (o.act) {
      case 'examine':
        ctx.sfx.click(); hooks.act(o.id); if (o.card) { releaseLock(); hooks.card(o.card); }
        return;
      case 'take':
        ctx.sfx.pop(); hooks.act(o.id); if (o.card) { releaseLock(); hooks.card(o.card); }
        return;
      case 'use':
        if (o.needs && !S.inv.includes(o.needs) && !S.flags[o.sets]) { ctx.toast(o.lacking || `You need the ${o.needs}.`); return; }
        ctx.sfx.pop(); made.openAnim?.(1); hooks.act(o.id);
        if (o.id === 'plate' && SC.id === 'xmas') setTimeout(() => { bells(); flickerT = 0.8; ctx.sfx.stinger(); }, 600);
        return;
      case 'press':
        ctx.sfx.rim?.(0.5); animate((k) => made.openAnim?.(1 - Math.abs(1 - 2 * k)), 500); hooks.act(o.id);
        return;
      case 'panel':
        releaseLock(); hooks.puzzle((R.puzzles || []).find((p) => p.id === o.puzzle));
        return;
      case 'hide': {
        const hp = made.group.userData.hidePos, inward = new THREE.Vector3(Math.sin(made.group.rotation.y), 0, Math.cos(made.group.rotation.y));
        animate(made.openAnim, 300); setTimeout(() => made.openAnim?.(0), 500);
        player.hidden = { made, out: { x: hp.x + inward.x * 0.5, z: hp.z + inward.z * 0.5 } };
        player.x = hp.x - inward.x * 0.6; player.z = hp.z - inward.z * 0.6; player.yaw = made.group.rotation.y + Math.PI; player.pitch = 0;
        els.hide.classList.add('on'); ctx.sfx.creak();
        return;
      }
      case 'search': {
        if (S.searched[o.id]) { ctx.toast(S.searched[o.id] === 'found' ? 'Already searched.' : 'Nothing else here.'); return; }
        busy = true; ctx.sfx.creak(); animate(made.openAnim);
        const found = o.has?.(v);
        if (!found && o.scare && isHorror()) {
          burst(o.scare, made.burstPos || new THREE.Vector3(player.x - Math.sin(player.yaw) * 2, 0, player.z - Math.cos(player.yaw) * 2), o.prop, () => { hooks.act(o.id); setTimeout(() => { made.openAnim?.(0); busy = false; }, 800); });
        } else {
          setTimeout(() => { hooks.act(o.id); if (found) { ctx.sfx.reveal(); ctx.toast(`Found ${o.gives === 'key' ? 'a key' : o.gives === 'milk' ? 'a bottle of milk' : 'something'}!`); } busy = false; }, 600);
        }
        return;
      }
      default:
    }
  }
  function useExit(it) {
    const ex = it.exit, o = it.obj;
    if (ex.requires && !ex.requires.every(hasReq)) {
      ctx.sfx.wrong(); ctx.toast(ex.locked || "It won't open.");
      const g = o.group, x0 = g.position.x; animate((k) => { g.position.x = x0 + Math.sin(k * 30) * 0.01 * (1 - k); }, 400);
      return;
    }
    busy = true;
    ctx.sfx.creak();
    animate(o.openAnim);
    if (exitIsCorrect(room.rd, ex, v) || !isHorror()) {
      setTimeout(() => { els.fade.style.opacity = 1; footstep(1); }, 500);
      setTimeout(() => { hooks.exit(ex.id); busy = false; if (!exitIsCorrect(room.rd, ex, v)) { els.fade.style.opacity = 0; o.openAnim?.(0); } }, 1200);
    } else {
      burst(ex.scare || 19, o.voidPos, o.kind, () => { hooks.exit(ex.id); setTimeout(() => { o.openAnim?.(0); busy = false; }, 800); });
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
  const toggleUV = () => { if (!S?.inv.includes('uv') || !room?.L.uv) { if (S?.inv.includes('uv')) ctx.toast('Nothing to see under UV here.'); return; } uvOn = !uvOn; ctx.sfx.click(); };
  const onKey = (e, down) => {
    if (e.target?.tagName === 'INPUT') return;
    keys[e.code] = down;
    if (down && e.code === 'KeyE') use();
    if (down && e.code === 'KeyF') toggleUV();
  };
  const kd = (e) => onKey(e, true), ku = (e) => onKey(e, false);
  window.addEventListener('keydown', kd); window.addEventListener('keyup', ku);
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
  els.uvBtn.addEventListener('click', toggleUV);
  const runBtn = root.querySelector('[data-run]');
  runBtn.addEventListener('pointerdown', () => { player.run = true; }); runBtn.addEventListener('pointerup', () => { player.run = false; });

  // ---------- movement ----------
  function move(dt) {
    if (player.hidden) return;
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
  const musicSmooth = { v: 0, m: 0.8 };
  let musicSet = 0, timeoutChase = null, invKey = '';
  function frame() {
    if (!alive) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, clock.getDelta());
    const t = clock.elapsedTime;
    if (room && S?.phase === 'play') {
      move(dt);
      camera.position.set(player.x, EYE + Math.sin(player.bob) * 0.035, player.z);
      camera.rotation.set(player.pitch + Math.sin(player.bob * 0.5) * 0.004, player.yaw + Math.sin(t * 0.7) * 0.002, Math.sin(player.bob * 0.5) * 0.006);
      camera.getWorldDirection(fwd);
      flash.position.set(player.x + Math.cos(player.yaw) * 0.18, camera.position.y - 0.22, player.z - Math.sin(player.yaw) * 0.18);
      flashTarget.position.lerp(camera.position.clone().addScaledVector(fwd, 6), 1 - Math.exp(-dt * 14));
      flickerT = Math.max(0, flickerT - dt);
      for (const b of room.bulbs) {
        if (b.ember) { b.light.intensity = b.base * (0.8 + Math.random() * 0.4); continue; }
        const fl = flickerT > 0 ? (Math.random() < 0.6 ? 0.02 : 1) : (isHorror() && Math.random() < 0.012 ? 0.2 : 1);
        b.light.intensity = b.base * fl; b.bulb.material.color.setScalar(fl > 0.5 ? 1 : 0.15);
      }
      const uvActive = uvOn && S.inv.includes('uv') && room.L.uv;
      flash.color.set(uvActive ? '#7a3cff' : '#fff1d6');
      const baseI = uvActive ? 9 : 22;
      flash.intensity = flickerT > 0 ? (Math.random() < 0.5 ? 1 : baseI) : baseI + Math.sin(t * 30) * 0.3;
      for (const m of room.uvMeshes) m.visible = !!uvActive;
      els.uv.classList.toggle('on', !!uvActive);
      els.uvBtn.style.display = S.inv.includes('uv') ? '' : 'none';
      for (const p of room.police) p.l.intensity = Math.max(0, Math.sin(t * 7 + p.ph)) * 3.2;
      for (const l of room.xmasLights) { const on = Math.sin(t * 2.4 + l.ph) > -0.2; l.m.material.color.copy(l.col).multiplyScalar(on ? 1 : 0.15); }
      for (const it of room.interact) { const bb = it.made?.group.userData.billboard; if (bb) bb.rotation.y = Math.atan2(player.x - it.made.group.position.x, player.z - it.made.group.position.z); }
      for (const e of events) e.tick(e, dt);
      chase?.(dt);
      if (S.endsAt - ctx.now() < 0 && !timeoutChase && isHorror()) startTimeoutChase();
      timeoutChase?.(dt);
      interactTarget = busy ? null : findTarget();
      els.cross.classList.toggle('on', !!interactTarget);
      if (interactTarget) {
        const lbl = interactTarget.hideExit ? 'Come out' : interactTarget.exit ? interactTarget.exit.label : txt(interactTarget.objDef.label, v);
        const locked2 = interactTarget.exit?.requires && !interactTarget.exit.requires.every(hasReq);
        els.prompt.innerHTML = `<b>${touch ? 'USE' : 'E'}</b>${esc(lbl)}${locked2 ? ' 🔒' : ''}`;
        els.prompt.style.opacity = 1;
      } else els.prompt.style.opacity = 0;
      const key = S.inv.join(',');
      if (key !== invKey) { invKey = key; els.inv.innerHTML = S.inv.map((i) => `<span>${{ key: '🗝️ Key', milk: '🥛 Milk', uv: '🔦 UV light (F)' }[i] || i}</span>`).join(''); }
      if (performance.now() - lastRelay > 100) { lastRelay = performance.now(); ctx.relay('p3', { x: player.x, z: player.z, yaw: player.yaw, room: roomIdx }); }
      for (const o of Object.values(others)) {
        if (!o.mesh) continue;
        o.mesh.visible = o.room === roomIdx && performance.now() - o.t < 3000;
        o.mesh.position.set(o.x, 1.35, o.z); o.mesh.rotation.y = o.yaw;
      }
      if (isHorror()) {
        musicSmooth.v += (musicTarget.v - musicSmooth.v) * Math.min(1, dt * 1.5);
        musicSmooth.m += (musicTarget.m - musicSmooth.m) * Math.min(1, dt * 1.5);
        if (!scareActive && performance.now() - musicSet > 250) { musicSet = performance.now(); music.set(musicSmooth.v, musicSmooth.m, 0.3); }
      }
    }
    glitch = Math.max(0, glitch - dt * 1.6);
    hurt = Math.max(0, hurt - dt * 0.8);
    post.uniforms.uTime.value = t; post.uniforms.uGlitch.value = glitch; post.uniforms.uHurt.value = hurt;
    composer.render();
  }
  function startTimeoutChase() {
    const who = SC.id === 'xmas' ? 'santa' : 'milk';
    const c = new Creature(who, { x: player.x + Math.sin(player.yaw) * 6, z: Math.max(-room.D + 0.4, Math.min(-0.4, player.z + Math.cos(player.yaw) * 6)), height: 1.95 });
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
    const rd = SC.rooms[idx];
    if (!rd) return;
    roomIdx = idx;
    if (room) { scene.remove(room.group); room.group.traverse((o) => { o.geometry?.dispose(); }); }
    chase = null; busy = false; timeoutChase = null; player.hidden = null; els.hide.classList.remove('on'); uvOn = false;
    room = buildRoom(rd);
    scene.add(room.group);
    const sp = rd.layout.spawn;
    player.x = sp[0]; player.z = sp[1]; player.yaw = sp[2] || 0; player.pitch = 0;
    flashTarget.position.set(player.x, EYE, player.z - 4);
    for (const o of Object.values(others)) { if (o.mesh) { scene.remove(o.mesh); o.mesh = null; } }
    for (const [id, o] of Object.entries(others)) o.mesh = makeOther(id);
    setupEvents(rd);
    musicTarget = isHorror() ? { v: 0.26, m: 0.78 } : { v: 0, m: 1 };
    setTimeout(() => { els.fade.style.opacity = 0; }, 150);
    els.title.textContent = rd.title.toUpperCase();
    els.title.style.opacity = 1; setTimeout(() => { els.title.style.opacity = 0; }, 2600);
  }
  function makeOther() {
    const g = new THREE.Group();
    const l = new THREE.SpotLight('#cfe0ff', 10, 9, 0.45, 0.6, 1.6);
    const tg = new THREE.Object3D(); tg.position.set(0, -0.3, -4); g.add(l, tg); l.target = tg;
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.06), new THREE.MeshBasicMaterial({ color: '#dfe8ff' })); g.add(orb);
    scene.add(g); return g;
  }
  ctx.onRelay(({ from, ev, data }) => {
    if (ev !== 'p3' || !alive) return;
    const o = others[from] || (others[from] = {});
    Object.assign(o, data, { t: performance.now() });
    if (!o.mesh && room) o.mesh = makeOther(from);
  });

  raf = requestAnimationFrame(frame);
  window.__h3 = { player, use, hooks, get room() { return room; }, get target() { return interactTarget; } };

  return {
    root,
    update(s) {
      const prev = S; S = s; SC = SCENARIOS[s.sc]; v = s.v;
      if (s.phase === 'play') {
        if (roomIdx !== s.room || !prev || prev.startedAt !== s.startedAt) {
          els.fade.style.opacity = 1;
          const same = prev && prev.startedAt === s.startedAt;
          setTimeout(() => enterRoom(s.room), same ? 350 : 50);
        } else if (room && prev) {
          // reflect shared progress made by teammates (opened lockers, solved panels)
          for (const it of room.interact) {
            const o = it.objDef;
            if (o?.act === 'search' && s.searched[o.id] && !prev.searched[o.id]) it.made.openAnim?.(1);
            if (o?.act === 'use' && s.flags[o.sets]) it.made.openAnim?.(1);
          }
        }
        if (isHorror()) music.play(); else music.stop();
      }
      if (s.phase !== 'play') { releaseLock(); if (s.phase === 'escaped' && isHorror()) music.set(0.6, 0, 2); }
    },
    scare(charId, final, lives) {
      releaseLock();
      const ch = CHARACTERS[charId] || CHARACTERS[19];
      glitchScare(charId, final
        ? { hold: true, title: 'THEY FOUND YOU', line: ch.line }
        : { hold: true, title: ch.name.toUpperCase(), line: `${ch.line}  ${lives} ${lives === 1 ? 'life' : 'lives'} left.`, button: 'Keep running', onDone: requestLock });
    },
    resumeLock: requestLock,
    destroy() {
      alive = false; cancelAnimationFrame(raf); ro.disconnect(); music.stop(); releaseLock();
      window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); document.removeEventListener('mousemove', onMouse);
      renderer.dispose(); root.remove();
    },
  };
}
