import { css } from './common.js';
import { esc, avatar, avatarColor, h } from '/js/ui.js';
import { THEMES, CHARACTERS } from '/shared/escape-content.js';
import { startAmbience, stopAmbience, setIntensity } from '/js/sfx.js';
import { createHorror3D } from './horror3d.js';

const IMG = (name) => `/assets/horror/${name}.webp`;
const ASPECT = 752 / 1344;

css('esc', `
.esc { position:absolute; inset:0; background:#000; overflow:hidden; user-select:none; -webkit-user-select:none; touch-action:none; cursor:none; }
.esc.crime { cursor:default; }
.esc.h3on { cursor:default; } .esc.h3on .esc-bg, .esc.h3on .esc-view, .esc.h3on .esc-exits { display:none; }
.esc.h3on .esc-hud, .esc.h3on .esc-log { pointer-events:none; }
.esc-bg { position:absolute; inset:-40px; background-size:cover; background-position:center; filter:blur(28px) brightness(.25) saturate(.6); transform:scale(1.1); transition:background-image .6s; }
.esc-view { position:absolute; overflow:hidden; box-shadow:0 0 120px rgba(0,0,0,.9); }
.esc-photo { position:absolute; inset:0; background-size:cover; background-position:center; animation:breathe 9s ease-in-out infinite; }
.esc.horror .esc-photo { filter:contrast(1.08) saturate(.85) brightness(1.05); }
.esc.crime .esc-photo { filter:grayscale(.45) contrast(1.1) brightness(1.9) sepia(.12); }
@keyframes breathe { 50% { transform:scale(1.025) } }
.esc-tint { position:absolute; inset:0; pointer-events:none; }
.esc.crime .esc-tint { background:linear-gradient(180deg, rgba(90,130,190,.22), rgba(30,50,90,.25)); mix-blend-mode:soft-light; }
.esc-police { position:absolute; inset:0; pointer-events:none; mix-blend-mode:screen; animation:police 1.1s steps(1) infinite; }
@keyframes police { 0% { background:radial-gradient(60% 50% at 0% 20%, rgba(255,30,40,.38), transparent 70%) } 25% { background:radial-gradient(60% 50% at 100% 15%, rgba(40,90,255,.42), transparent 70%) } 50% { background:radial-gradient(60% 50% at 0% 25%, rgba(255,30,40,.30), transparent 70%) } 75% { background:radial-gradient(60% 50% at 100% 20%, rgba(40,90,255,.36), transparent 70%) } }
.esc-dark { position:absolute; inset:0; pointer-events:none; }
.esc-beam { position:absolute; inset:0; pointer-events:none; mix-blend-mode:screen; display:none; }
.esc.horror .esc-beam { display:block; }
.esc-grain { position:absolute; inset:0; pointer-events:none; opacity:.22; mix-blend-mode:overlay; }
.esc-vig { position:absolute; inset:0; pointer-events:none; background:radial-gradient(ellipse at center, transparent 45%, rgba(0,0,0,.75) 100%); }
.esc-flicker { position:absolute; inset:0; pointer-events:none; background:#000; opacity:0; }
.esc.horror .esc-flicker { animation:flick 7s infinite; }
@keyframes flick { 0%,91%,100% { opacity:0 } 92% { opacity:.6 } 93% { opacity:.1 } 94% { opacity:.75 } 96% { opacity:0 } }
.blood-layer { position:absolute; inset:0; pointer-events:none; }
.blood { position:absolute; transform:translate(-50%,-50%) rotate(var(--r)); font-family:Creepster, 'Nosifer', serif; color:#8e0000; font-size:calc(var(--s) * var(--vw) * .085); line-height:1.02; text-align:center; width:calc(var(--vw) * .78); letter-spacing:1px;
  text-shadow:0 0 1px #3a0000, 0 2px 0 #5c0000, 0 0 12px rgba(120,0,0,.55); filter:drop-shadow(0 2px 1px rgba(0,0,0,.6)); }
.blood::after { content:''; position:absolute; left:8%; right:8%; top:78%; height:calc(var(--vw) * .05); pointer-events:none;
  background:radial-gradient(3px 18px at 10% 0, #7a0000 60%, transparent 62%), radial-gradient(2px 26px at 31% 0, #7a0000 60%, transparent 62%), radial-gradient(3px 14px at 55% 0, #7a0000 60%, transparent 62%), radial-gradient(2px 30px at 77% 0, #7a0000 60%, transparent 62%), radial-gradient(3px 20px at 92% 0, #7a0000 60%, transparent 62%); }
.blood.digit { width:auto; font-family:Nosifer, Creepster, serif; font-size:calc(var(--vw) * .16); color:#a00000; }
.tape { position:absolute; height:calc(var(--vw) * .055); left:-15%; right:-15%; background:repeating-linear-gradient(90deg, #f7d417 0 46%, #111 46% 50%); display:flex; align-items:center; overflow:hidden; box-shadow:0 4px 10px rgba(0,0,0,.6); pointer-events:none; }
.tape span { font:900 calc(var(--vw) * .03) Inter; letter-spacing:2px; color:#111; white-space:nowrap; background:#f7d417; padding:0 1em; }
.marker { position:absolute; transform:translate(-50%,-100%); width:calc(var(--vw) * .085); min-width:34px; aspect-ratio:1/1.05; cursor:pointer; filter:drop-shadow(0 6px 6px rgba(0,0,0,.7)); transition:transform .15s; pointer-events:auto; }
.marker:hover { transform:translate(-50%,-104%) scale(1.06); }
.marker svg { width:100%; height:100%; display:block; }
.marker.seen { filter:drop-shadow(0 6px 6px rgba(0,0,0,.7)) brightness(.75); }
.marker::after { content:''; position:absolute; left:50%; top:50%; width:180%; height:180%; transform:translate(-50%,-50%); border-radius:50%; border:2px solid rgba(255,220,0,.6); animation:ping 1.8s infinite; pointer-events:none; }
.marker.seen::after { display:none; }
@keyframes ping { 0% { opacity:.9; transform:translate(-50%,-50%) scale(.4) } 100% { opacity:0; transform:translate(-50%,-50%) scale(1.1) } }
.esc-hud { position:absolute; top:56px; left:0; right:0; z-index:6; display:flex; justify-content:center; gap:10px; pointer-events:none; padding:0 10px; }
.esc-box { background:rgba(0,0,0,.6); border:1px solid rgba(255,255,255,.12); border-radius:14px; padding:6px 14px; backdrop-filter:blur(6px); display:flex; align-items:center; gap:10px; }
.esc-timer { font:400 30px 'Special Elite', monospace; color:#e8e2d0; min-width:96px; text-align:center; }
.esc-timer.low { color:#ff2a2a; text-shadow:0 0 14px rgba(255,0,0,.8); animation:pulse 1s infinite; }
.esc-title { font:400 15px 'Special Elite', monospace; color:#cfc6b0; }
.esc-lives { display:flex; gap:4px; font-size:18px; }
.esc-lives .dead { filter:grayscale(1); opacity:.3; }
.esc-code { font:400 18px 'Special Elite', monospace; color:#ff4a4a; letter-spacing:4px; }
.esc-exits { position:absolute; left:50%; transform:translateX(-50%); bottom:16px; z-index:7; display:flex; gap:10px; flex-wrap:wrap; justify-content:center; width:min(760px, calc(100% - 20px)); cursor:default; }
.door { flex:1; min-width:150px; max-width:240px; padding:14px 14px 12px; border-radius:10px; text-align:center; font:400 15px 'Special Elite', monospace; color:#f0e6d0; cursor:pointer;
  background:linear-gradient(180deg, #3a2414, #1f130a); border:1px solid #6b4a2a; box-shadow:inset 0 0 0 4px rgba(0,0,0,.25), 0 10px 24px rgba(0,0,0,.6); transition:transform .12s, box-shadow .2s; position:relative; }
.door:hover { transform:translateY(-3px); box-shadow:inset 0 0 0 4px rgba(0,0,0,.25), 0 14px 30px rgba(0,0,0,.7), 0 0 20px rgba(255,120,60,.15); }
.door small { display:block; opacity:.55; font-size:11px; margin-bottom:3px; letter-spacing:2px; }
.door.x { opacity:.45; text-decoration:line-through; }
.door.x::after { content:'✕'; position:absolute; right:10px; top:6px; color:#b00; font-size:22px; }
.esc.crime .door { background:linear-gradient(180deg,#1d2433,#0f141f); border-color:#3a4a66; }
.esc-tool { position:absolute; z-index:7; right:14px; bottom:16px; display:flex; flex-direction:column; gap:8px; cursor:default; }
.esc-log { position:absolute; left:12px; bottom:16px; z-index:6; display:grid; gap:4px; max-width:min(300px, 40vw); pointer-events:none; }
.esc-log div { font:400 12px 'Special Elite', monospace; color:#d8cfbd; background:rgba(0,0,0,.55); padding:5px 9px; border-radius:8px; animation:pop .3s; }
.beam-tag { position:absolute; transform:translate(-50%, 30px); font:800 11px Inter; padding:2px 7px; border-radius:99px; color:#fff; pointer-events:none; opacity:.8; white-space:nowrap; }
/* overlays */
.esc-ov { position:absolute; inset:0; z-index:20; display:grid; place-items:center; padding:16px; cursor:default; }
.esc-ov { overflow:auto; }
@media (max-height:520px) { .intro h1 { font-size:32px !important; margin-bottom:6px; } .intro p { font-size:13px !important; margin-bottom:12px; } }
.esc-ov.dim { background:rgba(0,0,0,.78); backdrop-filter:blur(3px); }
.paper { width:min(440px, 100%); max-height:80vh; overflow:auto; padding:26px 26px 22px; color:#222; font:400 17px/1.5 'Special Elite', monospace; white-space:pre-wrap; position:relative; box-shadow:0 30px 60px rgba(0,0,0,.7); transform:rotate(-1.2deg); }
.paper.note { background:repeating-linear-gradient(180deg, #f8f4e6 0 27px, #c9d6e8 27px 28px); border-left:3px solid #e8a0a0; }
.paper.receipt { background:#f4f2ec; font-family:'Courier New', monospace; font-size:14px; width:min(330px,100%); transform:rotate(1deg); clip-path:polygon(0 0,100% 0,100% calc(100% - 10px),95% 100%,90% calc(100% - 10px),85% 100%,80% calc(100% - 10px),75% 100%,70% calc(100% - 10px),65% 100%,60% calc(100% - 10px),55% 100%,50% calc(100% - 10px),45% 100%,40% calc(100% - 10px),35% 100%,30% calc(100% - 10px),25% 100%,20% calc(100% - 10px),15% 100%,10% calc(100% - 10px),5% 100%,0 calc(100% - 10px)); }
.paper.tag { background:#d9b77a; border-radius:6px 30px 30px 6px; }
.paper.tag::before { content:''; position:absolute; right:22px; top:50%; width:16px; height:16px; border-radius:50%; background:#111; transform:translateY(-50%); box-shadow:0 0 0 4px #c9a25e; }
.paper.photo { background:#fbfbf8; padding:18px 18px 26px; }
.paper h3 { margin:0 0 10px; font:400 20px 'Special Elite', monospace; color:#7a1010; text-transform:uppercase; }
.paper .by { font-size:12px; color:#666; margin-top:12px; }
.paper .close { position:absolute; right:10px; top:8px; font:700 22px Inter; color:#555; cursor:pointer; }
.lock { width:min(420px,100%); background:linear-gradient(180deg,#2a2a2e,#121214); border:2px solid #4a4a52; border-radius:22px; padding:22px; text-align:center; box-shadow:0 30px 80px rgba(0,0,0,.8), inset 0 1px 0 rgba(255,255,255,.1); }
.lock h3 { margin:0 0 4px; font:400 22px 'Special Elite', monospace; color:#e6dcc4; }
.lock p { margin:0 0 16px; color:#a39a86; font:400 14px 'Special Elite', monospace; }
.wheels { display:flex; gap:8px; justify-content:center; margin:6px 0 18px; }
.wheel { display:flex; flex-direction:column; align-items:center; gap:4px; }
.wheel button { width:46px; height:30px; border-radius:8px; background:#3a3a40; color:#ddd; font-weight:900; }
.wheel .val { width:52px; height:66px; border-radius:10px; display:grid; place-items:center; font:900 34px 'Courier New', monospace; color:#1a1208; background:linear-gradient(180deg,#8a6a2a,#e8c873 30%,#f8e3a0 50%,#e8c873 70%,#8a6a2a); box-shadow:inset 0 3px 6px rgba(0,0,0,.5); }
.keypad { display:grid; grid-template-columns:repeat(3,64px); gap:10px; justify-content:center; margin:10px 0 16px; }
.keypad button { height:56px; border-radius:12px; font:900 22px Inter; color:#eee; background:linear-gradient(180deg,#4a4a52,#2a2a30); box-shadow:inset 0 -3px 0 rgba(0,0,0,.4), 0 4px 10px rgba(0,0,0,.4); }
.keypad button:active { transform:translateY(2px); }
.kp-screen { font:900 34px 'Courier New', monospace; letter-spacing:10px; background:#0a1a0a; color:#43ff6a; text-shadow:0 0 10px #2bff55; border-radius:10px; padding:8px; margin-bottom:6px; min-height:56px; }
.suspects { display:grid; grid-template-columns:repeat(3,1fr); gap:10px; margin:12px 0; }
.suspect { background:#e9e4d6; color:#222; border-radius:8px; padding:10px 8px; cursor:pointer; font:400 13px 'Special Elite', monospace; transition:transform .15s; }
.suspect:hover { transform:translateY(-4px) rotate(-1deg); }
.suspect .sil { height:90px; border-radius:6px; margin-bottom:8px; background:linear-gradient(180deg,#9aa3ad 0 20%, #c5ccd3 20% 40%, #9aa3ad 40% 60%, #c5ccd3 60% 80%, #9aa3ad 80%); position:relative; overflow:hidden; }
.suspect .sil::after { content:''; position:absolute; left:50%; bottom:-14px; width:70%; height:110%; transform:translateX(-50%); background:radial-gradient(circle at 50% 28%, #1b1b1b 22%, transparent 23%), radial-gradient(ellipse at 50% 100%, #1b1b1b 48%, transparent 49%); }
.suspect b { display:block; font-size:14px; margin-bottom:4px; }
.case-file { width:min(520px,100%); max-height:80vh; overflow:auto; background:#c9a86a; border-radius:8px 8px 14px 14px; padding:20px; color:#2a1d0b; font:400 15px 'Special Elite', monospace; box-shadow:0 30px 80px rgba(0,0,0,.8); }
.case-file h2 { margin:0 0 12px; font:400 24px 'Special Elite', monospace; }
.case-file .item { background:#f4eedf; padding:10px 12px; border-radius:6px; margin-bottom:8px; white-space:pre-wrap; font-size:13px; }
.case-file .item b { color:#7a1010; }
/* jump scare */
.scare { position:absolute; inset:0; z-index:50; background:#000; overflow:hidden; cursor:default; }
.scare .body { position:absolute; left:50%; top:52%; height:58%; transform:translate(-50%,-50%); opacity:0; filter:brightness(.35) contrast(1.4) grayscale(.3); mask-image:radial-gradient(ellipse 50% 50% at 50% 50%, #000 55%, transparent 75%); -webkit-mask-image:radial-gradient(ellipse 50% 50% at 50% 50%, #000 55%, transparent 75%); }
.scare .face { position:absolute; left:50%; top:50%; height:100%; transform:translate(-50%,-50%) scale(.2); opacity:0; mask-image:radial-gradient(ellipse 48% 52% at 50% 46%, #000 60%, transparent 82%); -webkit-mask-image:radial-gradient(ellipse 48% 52% at 50% 46%, #000 60%, transparent 82%); }
.scare .face.r { mix-blend-mode:screen; filter:sepia(1) saturate(8) hue-rotate(-50deg); opacity:0; }
.scare .peek { position:absolute; inset:0; background-size:cover; background-position:center; opacity:0; filter:contrast(1.3) brightness(.9); }
.scare .static { position:absolute; inset:0; opacity:0; mix-blend-mode:screen; }
.scare .red { position:absolute; inset:0; background:radial-gradient(circle, transparent 30%, rgba(160,0,0,.85)); opacity:0; mix-blend-mode:multiply; }
.scare.go .peek { animation:peek .5s steps(2) forwards; }
.scare.go .body { animation:bodyin .55s steps(3) .4s forwards; }
.scare.go .face { animation:lunge 1.6s cubic-bezier(.2,.9,.2,1) .95s forwards; }
.scare.go .face.r { animation:lungeR 1.6s cubic-bezier(.2,.9,.2,1) .95s forwards; }
.scare.go .static { animation:stat 2.6s steps(12) .9s forwards; }
.scare.go .red { animation:redin 2.4s ease .95s forwards; }
@keyframes peek { 0% { opacity:0 } 20% { opacity:1 } 80% { opacity:1 } 100% { opacity:0 } }
@keyframes bodyin { 0% { opacity:0 } 33% { opacity:.9 } 50% { opacity:.1 } 100% { opacity:.95 } }
@keyframes lunge { 0% { opacity:0; transform:translate(-50%,-50%) scale(.25) } 8% { opacity:1 } 18% { transform:translate(-50%,-50%) scale(1.25) } 22% { transform:translate(-48%,-52%) scale(1.32) rotate(2deg) } 26% { transform:translate(-52%,-49%) scale(1.3) rotate(-2deg) } 30% { transform:translate(-49%,-51%) scale(1.34) } 40% { transform:translate(-51%,-50%) scale(1.33) rotate(1deg) } 55% { transform:translate(-50%,-49%) scale(1.35) } 80% { opacity:1; transform:translate(-50%,-50%) scale(1.36) } 100% { opacity:0; transform:translate(-50%,-50%) scale(1.6) } }
@keyframes lungeR { 0% { opacity:0; transform:translate(-50%,-50%) scale(.25) } 18% { opacity:.6; transform:translate(-47%,-50%) scale(1.28) } 30% { opacity:.4; transform:translate(-53%,-51%) scale(1.34) } 55% { opacity:.5; transform:translate(-48%,-49%) scale(1.36) } 100% { opacity:0; transform:translate(-50%,-50%) scale(1.6) } }
@keyframes stat { 0% { opacity:.9 } 10% { opacity:.1 } 30% { opacity:.4 } 60% { opacity:.15 } 90% { opacity:.6 } 100% { opacity:.3 } }
@keyframes redin { 0% { opacity:0 } 15% { opacity:.9 } 100% { opacity:1 } }
.scare .after { position:absolute; inset:0; display:grid; place-items:center; text-align:center; padding:20px; opacity:0; animation:fade .8s 2.6s forwards; }
.scare .after h1 { font:400 clamp(40px,11vw,96px) Nosifer, Creepster, serif; color:#b30000; margin:0; text-shadow:0 0 30px #600; line-height:1.05; }
.scare .after p { font:400 18px 'Special Elite', monospace; color:#ddd; margin:10px 0 22px; max-width:520px; }
.scare .after .btn { animation:none; }
@keyframes fade { to { opacity:1 } }
.intro { text-align:center; max-width:640px; }
.intro h1 { margin:0 0 14px; font:400 clamp(34px,8vw,64px) Creepster, serif; color:#b30000; text-shadow:0 0 24px rgba(160,0,0,.6); letter-spacing:2px; }
.esc.crime .intro h1 { font-family:'Special Elite', monospace; color:#f2e2b8; text-shadow:none; letter-spacing:0; }
.intro p { font:400 17px/1.6 'Special Elite', monospace; color:#ddd; margin:0 0 24px; }
.ending { position:absolute; inset:0; z-index:30; display:grid; place-items:center; text-align:center; padding:20px; background-size:cover; background-position:center; cursor:default; }
.ending::before { content:''; position:absolute; inset:0; background:radial-gradient(circle, rgba(0,0,0,.35), rgba(0,0,0,.9)); }
.ending > div { position:relative; }
.ending h1 { font:400 clamp(40px,10vw,90px) Creepster, serif; margin:0; color:#f4e6c0; text-shadow:0 0 30px rgba(0,0,0,.9); }
.ending.dead h1 { font-family:Nosifer, Creepster, serif; color:#b30000; }
.ending p { font:400 18px 'Special Elite', monospace; color:#e7dcc6; }
.theme-cards { display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-bottom:14px; }
.theme-card { position:relative; height:150px; border-radius:16px; overflow:hidden; border:2px solid transparent; cursor:pointer; text-align:left; }
.theme-card.on { border-color:#ff3b3b; box-shadow:0 0 0 4px rgba(255,59,59,.2); }
.theme-card .ph { position:absolute; inset:0; background-size:cover; background-position:center 35%; }
.theme-card .ph::after { content:''; position:absolute; inset:0; background:linear-gradient(180deg, transparent 30%, rgba(0,0,0,.85)); }
.theme-card .tx { position:absolute; left:12px; bottom:10px; right:10px; }
.theme-card .tx b { display:block; font:400 22px Creepster, serif; color:#e01818; letter-spacing:1px; }
.theme-card.crime .tx b { font-family:'Special Elite', monospace; color:#f2d95c; font-size:19px; }
.theme-card .tx span { font-size:12px; color:#ccc; }
.warn { font-size:12px; color:#ffb4b4; background:rgba(255,0,0,.08); border:1px solid rgba(255,60,60,.25); border-radius:12px; padding:8px 12px; margin-bottom:12px; }
`);

const MARKER = (n) => `<svg viewBox="0 0 60 62"><path d="M6 58 L30 4 L54 58 Z" fill="#f6c915" stroke="#3a2c00" stroke-width="2"/><path d="M6 58 L30 4 L30 58 Z" fill="#e0b40d"/><text x="30" y="49" text-anchor="middle" font-family="Inter" font-weight="900" font-size="${n.length > 1 ? 16 : 20}" fill="#111">${n}</text></svg>`;

let root, ctx, S = null, T = null, els = {}, light = { x: 0.5, y: 0.45 }, others = {}, lastMove = 0;
let viewRect = { x: 0, y: 0, w: 1, h: 1 }, lastScareN = 0, curRoom = -1, introShown = -1, grainCv, darkCv, darkG;
let h3 = null;
const use3D = () => S && S.theme === 'horror' && S.phase !== 'lobby';
let alarmSeen = 0, glimpseT = 0, ambKind = null, endShown = null, answer = [], lastRelay = 0;

function seeded(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function shuffled(arr, seed) { const r = seeded(seed); const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

function layout() {
  const W = root.clientWidth, H = root.clientHeight;
  let h2 = H, w2 = H * ASPECT;
  if (w2 > W) { w2 = W; h2 = W / ASPECT; }
  viewRect = { x: (W - w2) / 2, y: (H - h2) / 2, w: w2, h: h2 };
  Object.assign(els.view.style, { left: viewRect.x + 'px', top: viewRect.y + 'px', width: w2 + 'px', height: h2 + 'px' });
  els.view.style.setProperty('--vw', w2 + 'px');
  darkCv.width = Math.round(w2 / 2); darkCv.height = Math.round(h2 / 2);
}

const safeY = (y) => 17 + y * 0.66;
function renderRoom() {
  const r = T.rooms[S.room];
  if (!r) return;
  els.bg.style.backgroundImage = `url(${IMG(r.img)})`;
  els.photo.style.backgroundImage = `url(${IMG(r.img)})`;
  let blood = '';
  for (const b of r.blood || []) blood += `<div class="blood" style="left:${b.x}%;top:${safeY(b.y)}%;--r:${b.rot}deg;--s:${b.size}">${esc(b.text)}</div>`;
  if (r.digitPos && S.code[S.room] !== null && S.code[S.room] !== undefined) blood += `<div class="blood digit" style="left:${r.digitPos.x}%;top:${safeY(r.digitPos.y)}%;--r:${r.digitPos.rot}deg;--s:1">${S.code[S.room]}</div>`;
  els.blood.innerHTML = blood;
  let props = '';
  if (r.tape) props += '<div class="tape" style="top:6%;transform:rotate(-8deg)"><span>POLICE LINE — DO NOT CROSS — POLICE LINE — DO NOT CROSS — POLICE LINE</span></div><div class="tape" style="bottom:22%;transform:rotate(6deg)"><span>CRIME SCENE — DO NOT ENTER — CRIME SCENE — DO NOT ENTER — CRIME SCENE</span></div>';
  for (const e of r.evidence || []) props += `<div class="marker ${S.found[e.id] ? 'seen' : ''}" data-ev="${e.id}" style="left:${e.x}%;top:${e.y}%">${MARKER(e.label)}</div>`;
  els.props.innerHTML = props;
  els.props.querySelectorAll('[data-ev]').forEach((m) => m.onclick = (e) => { e.stopPropagation(); openEvidence(r.evidence.find((x) => x.id === m.dataset.ev)); });
  renderExits();
}
function renderExits() {
  const r = T.rooms[S.room];
  let html = '';
  if (S.phase === 'play') {
    if (r.exits?.length) {
      const exits = shuffled(r.exits, S.seed + S.room * 7919);
      html = exits.map((x) => `<button class="door ${S.wrong[r.id + ':' + x.id] ? 'x' : ''}" data-exit="${x.id}"><small>${S.theme === 'horror' ? 'DOOR' : 'CHOOSE'}</small>${esc(x.label)}</button>`).join('');
    } else if (r.puzzle) {
      const lbl = r.puzzle.kind === 'accuse' ? '⚖️ Name the killer' : r.puzzle.kind === 'word' ? '🔤 Try the letter lock' : S.theme === 'horror' ? '🔒 Try the padlock' : '🔢 Use the keypad';
      html = `<button class="door" data-lock>${lbl}</button>`;
    }
  }
  els.exits.innerHTML = html;
  els.exits.querySelectorAll('[data-exit]').forEach((b) => b.onclick = (e) => {
    e.stopPropagation();
    ctx.sfx.creak();
    ctx.send({ type: 'exit', room: r.id, exit: b.dataset.exit });
  });
  els.exits.querySelector('[data-lock]')?.addEventListener('click', (e) => { e.stopPropagation(); openLock(r); });
}
function renderHud() {
  if (!S || S.phase === 'lobby') { els.hud.innerHTML = ''; return; }
  const r = T.rooms[Math.min(S.room, T.rooms.length - 1)];
  const lives = S.theme === 'horror' ? `<div class="esc-lives">${Array.from({ length: T.lives[S.diff] }, (_, i) => `<span class="${i < S.lives ? '' : 'dead'}">🕯️</span>`).join('')}</div>` : '';
  const code = S.theme === 'horror' ? `<div class="esc-code">${S.code.map((d) => (d === null ? '_' : d)).join(' ')}</div>` : '';
  els.hud.innerHTML = `<div class="esc-box"><div class="esc-timer" data-t>--:--</div></div>
    <div class="esc-box"><div class="esc-title">${esc(r.title)} · ${Math.min(S.room + 1, T.rooms.length)}/${T.rooms.length}</div>${lives}${code}</div>`;
  if (S.theme === 'crime') {
    els.tool.innerHTML = `<button class="btn small ghost" data-case>📁 Case file (${Object.keys(S.found).length})</button>`;
    els.tool.querySelector('[data-case]').onclick = (e) => { e.stopPropagation(); openCaseFile(); };
  } else els.tool.innerHTML = '';
  els.log.innerHTML = (S.log || []).slice(-4).map((l) => `<div>${esc(l.t)}</div>`).join('');
}

// ---------- overlays ----------
function overlay(html, dim = true) {
  closeOverlay();
  const o = h(`<div class="esc-ov ${dim ? 'dim' : ''}">${html}</div>`);
  o.addEventListener('pointerdown', (e) => e.stopPropagation());
  o.addEventListener('click', (e) => { if (e.target === o) closeOverlay(); });
  root.append(o); els.ov = o; return o;
}
function closeOverlay() { const had = !!els.ov; els.ov?.remove(); els.ov = null; if (had && h3 && S?.phase === 'play') h3.resumeLock(); }
function openEvidence(ev) {
  ctx.sfx.click();
  if (!S.found[ev.id]) ctx.send({ type: 'inspect', id: ev.id });
  const o = overlay(`<div class="paper ${ev.kind}"><span class="close">×</span><h3>${esc(ev.title)}</h3>${esc(ev.body)}<div class="by">Evidence #${esc(ev.label)}${S.found[ev.id] ? ` · first found by ${esc(S.found[ev.id])}` : ''}</div></div>`);
  o.querySelector('.close').onclick = closeOverlay;
}
function openCaseFile() {
  const all = T.rooms.slice(0, S.room + 1).flatMap((r) => r.evidence || []).filter((e) => S.found[e.id]);
  const o = overlay(`<div class="case-file"><h2>📁 Case file — ${esc(T.title)}</h2>${all.length ? all.map((e) => `<div class="item"><b>#${esc(e.label)} ${esc(e.title)}</b>\n${esc(e.body)}</div>`).join('') : '<div class="item">Nothing logged yet. Tap the yellow evidence markers.</div>'}<button class="btn small" data-x style="margin-top:6px">Close</button></div>`);
  o.querySelector('[data-x]').onclick = closeOverlay;
}
function openLock(r) {
  const p = r.puzzle;
  ctx.sfx.click();
  if (p.kind === 'accuse') {
    const o = overlay(`<div class="lock"><h3>${esc(p.prompt)}</h3><p>A wrong accusation costs you time.</p>
      <div class="suspects">${p.options.map((x) => `<div class="suspect" data-s="${x.id}"><div class="sil"></div><b>${esc(x.name)}</b>${esc(x.desc)}</div>`).join('')}</div>
      <button class="btn small ghost" data-x>Not yet</button></div>`);
    o.querySelectorAll('[data-s]').forEach((d) => d.onclick = () => { ctx.send({ type: 'answer', room: r.id, answer: d.dataset.s }); closeOverlay(); });
    o.querySelector('[data-x]').onclick = closeOverlay;
    return;
  }
  if (p.kind === 'digits' && S.theme === 'crime') {
    let code = '';
    const o = overlay(`<div class="lock"><h3>${esc(p.prompt)}</h3><p>Enter the 4-digit code.</p><div class="kp-screen" data-scr></div>
      <div class="keypad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 'C', 0, '⏎'].map((k) => `<button data-k="${k}">${k}</button>`).join('')}</div><button class="btn small ghost" data-x>Back away</button></div>`);
    const scr = o.querySelector('[data-scr]');
    o.querySelectorAll('[data-k]').forEach((b) => b.onclick = () => {
      const k = b.dataset.k; ctx.sfx.tick();
      if (k === 'C') code = ''; else if (k === '⏎') { if (code.length === p.len) { ctx.send({ type: 'answer', room: r.id, answer: code }); closeOverlay(); } }
      else if (code.length < p.len) code += k;
      scr.textContent = code.padEnd(p.len, '•');
    });
    scr.textContent = '••••';
    o.querySelector('[data-x]').onclick = closeOverlay;
    return;
  }
  // rotating wheels (padlock digits or letter lock)
  const alpha = p.kind === 'word' ? 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('') : '0123456789'.split('');
  answer = Array(p.len).fill(0);
  const o = overlay(`<div class="lock"><h3>${esc(p.prompt)}</h3><p>${p.kind === 'word' ? 'Spin the letters.' : 'Spin the dials.'}</p>
    <div class="wheels">${answer.map((_, i) => `<div class="wheel"><button data-up="${i}">▲</button><div class="val" data-v="${i}">${alpha[0]}</div><button data-dn="${i}">▼</button></div>`).join('')}</div>
    <div style="display:flex;gap:10px;justify-content:center"><button class="btn small ghost" data-x>Back</button><button class="btn small red" data-try>Pull the shackle</button></div></div>`);
  const paint = () => answer.forEach((v, i) => { o.querySelector(`[data-v="${i}"]`).textContent = alpha[v]; });
  o.querySelectorAll('[data-up]').forEach((b) => b.onclick = () => { const i = +b.dataset.up; answer[i] = (answer[i] + 1) % alpha.length; ctx.sfx.tick(); paint(); });
  o.querySelectorAll('[data-dn]').forEach((b) => b.onclick = () => { const i = +b.dataset.dn; answer[i] = (answer[i] - 1 + alpha.length) % alpha.length; ctx.sfx.tick(); paint(); });
  o.querySelector('[data-try]').onclick = () => { ctx.send({ type: 'answer', room: r.id, answer: answer.map((v) => alpha[v]).join('') }); closeOverlay(); };
  o.querySelector('[data-x]').onclick = closeOverlay;
}

// ---------- jump scare ----------
function jumpScare(charId, peek, final) {
  closeOverlay();
  const ch = CHARACTERS[charId] || CHARACTERS[19];
  const el = h(`<div class="scare">
    ${peek ? `<div class="peek" style="background-image:url(${IMG(peek)})"></div>` : ''}
    <img class="body" src="${IMG('body_' + charId)}" alt="">
    <img class="face" src="${IMG('face_' + charId)}" alt="">
    <img class="face r" src="${IMG('face_' + charId)}" alt="">
    <canvas class="static"></canvas><div class="red"></div>
    <div class="after"><div><h1>${final ? 'THEY FOUND YOU' : esc(ch.name.toUpperCase())}</h1><p>${esc(ch.line)}${final ? '' : `<br><br>${S.lives} ${S.lives === 1 ? 'life' : 'lives'} left. ${S.theme === 'horror' ? '−20 seconds.' : ''}`}</p>
      ${final ? '' : '<button class="btn red" data-go>Keep running</button>'}</div></div></div>`);
  root.append(el);
  const sc = el.querySelector('.static');
  sc.width = 160; sc.height = 90;
  const sg = sc.getContext('2d');
  let alive = true;
  const noise = () => { if (!alive) return; const im = sg.createImageData(160, 90); for (let i = 0; i < im.data.length; i += 4) { const v = Math.random() * 255; im.data[i] = v; im.data[i + 1] = v; im.data[i + 2] = v; im.data[i + 3] = 255; } sg.putImageData(im, 0, 0); requestAnimationFrame(noise); };
  noise();
  // preload then go
  const imgs = [...el.querySelectorAll('img')];
  Promise.all(imgs.map((i) => (i.complete ? 1 : new Promise((r) => { i.onload = r; i.onerror = r; })))).then(() => {
    el.classList.add('go');
    setTimeout(() => ctx.sfx.whisper(), 300);
    setTimeout(() => { ctx.sfx.scream(); if (navigator.vibrate) navigator.vibrate([200, 60, 300]); }, 950);
  });
  setTimeout(() => { alive = false; }, 4000);
  el.querySelector('[data-go]')?.addEventListener('click', () => el.remove());
  if (final) setTimeout(() => el.remove(), 4300);
  else setTimeout(() => el.isConnected && el.querySelector('.after') && 0, 0);
}

// ---------- flashlight / darkness ----------
function drawDark() {
  const w = darkCv.width, hgt = darkCv.height;
  darkG.globalCompositeOperation = 'source-over';
  darkG.clearRect(0, 0, w, hgt);
  if (!S || S.theme !== 'horror' || S.phase !== 'play') return;
  const left = (S.endsAt - ctx.now()) / (T.minutes[S.diff] * 60000);
  darkG.fillStyle = `rgba(0,0,0,${0.86 + (1 - left) * 0.07})`;
  darkG.fillRect(0, 0, w, hgt);
  darkG.globalCompositeOperation = 'destination-out';
  const beam = (x, y, r, a) => {
    const gr = darkG.createRadialGradient(x * w, y * hgt, 0, x * w, y * hgt, r * w);
    gr.addColorStop(0, `rgba(0,0,0,${a})`); gr.addColorStop(0.55, `rgba(0,0,0,${a * 0.85})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
    darkG.fillStyle = gr; darkG.beginPath(); darkG.arc(x * w, y * hgt, r * w, 0, 7); darkG.fill();
  };
  const jitter = Math.random() < 0.03 ? 0.6 : 1;
  beam(light.x, light.y, 0.34, 1 * jitter);
  for (const o of Object.values(others)) if (performance.now() - o.t < 3000) beam(o.x, o.y, 0.24, 0.8);
  // ambient glow so the room isn't pitch black
  darkG.globalCompositeOperation = 'destination-out';
  darkG.fillStyle = 'rgba(0,0,0,.2)'; darkG.fillRect(0, 0, w, hgt);
}
function updateMask() {
  if (!S || S.theme !== 'horror') { els.blood.style.maskImage = ''; els.blood.style.webkitMaskImage = ''; return; }
  const parts = [`radial-gradient(circle at ${light.x * 100}% ${light.y * 100}%, #000 0, #000 ${viewRect.w * 0.17}px, transparent ${viewRect.w * 0.3}px)`];
  for (const o of Object.values(others)) if (performance.now() - o.t < 3000) parts.push(`radial-gradient(circle at ${o.x * 100}% ${o.y * 100}%, rgba(0,0,0,.8) 0, rgba(0,0,0,.8) ${viewRect.w * 0.1}px, transparent ${viewRect.w * 0.22}px)`);
  const m = parts.join(',');
  els.blood.style.maskImage = m; els.blood.style.webkitMaskImage = m;
}
function grain() {
  const g2 = grainCv.getContext('2d');
  const im = g2.createImageData(grainCv.width, grainCv.height);
  for (let i = 0; i < im.data.length; i += 4) { const v = Math.random() * 255; im.data[i] = v; im.data[i + 1] = v; im.data[i + 2] = v; im.data[i + 3] = 255; }
  g2.putImageData(im, 0, 0);
}
let frameN = 0;
function frame() {
  frameN++;
  if (frameN % 3 === 0) grain();
  // idle sway of the flashlight like a nervous hand
  if (performance.now() - lastMove > 2500 && S?.phase === 'play') {
    const t = performance.now() / 1000;
    light.x += (0.5 + Math.sin(t * 0.7) * 0.28 - light.x) * 0.02;
    light.y += (0.45 + Math.sin(t * 0.43) * 0.25 - light.y) * 0.02;
  }
  if (!root.classList.contains('h3on')) { drawDark(); updateMask(); }
  if (els.beam) els.beam.style.background = `radial-gradient(circle at ${light.x * 100}% ${light.y * 100}%, rgba(255,240,210,.32) 0, rgba(255,235,200,.16) ${viewRect.w * 0.14}px, transparent ${viewRect.w * 0.3}px)`;
  for (const [id, o] of Object.entries(others)) {
    let tag = els.view.querySelector(`[data-beam="${id}"]`);
    const live = performance.now() - o.t < 3000 && S?.theme === 'horror';
    if (!tag && live) { tag = h(`<div class="beam-tag" data-beam="${id}" style="background:${avatarColor(id)}">${esc(ctx.name(id))}</div>`); els.view.append(tag); }
    if (tag) { tag.style.display = live ? '' : 'none'; tag.style.left = o.x * 100 + '%'; tag.style.top = o.y * 100 + '%'; }
  }
  // timer + tension
  if (S?.phase === 'play') {
    const left = S.endsAt - ctx.now();
    const t = els.hud.querySelector('[data-t]');
    if (t) {
      const s2 = Math.max(0, Math.ceil(left / 1000));
      t.textContent = `${String(Math.floor(s2 / 60)).padStart(2, '0')}:${String(s2 % 60).padStart(2, '0')}`;
      t.classList.toggle('low', left < 60000);
    }
    const total = T.minutes[S.diff] * 60000;
    setIntensity(1 - Math.max(0, left) / total + (left < 60000 ? 0.25 : 0));
    if (S.theme === 'horror' && !h3 && performance.now() > glimpseT) { glimpseT = performance.now() + 22000 + Math.random() * 25000; glimpse(); }
    if (left <= 0 && frameN % 60 === 0) ctx.send({ type: 'timeout' });
  }
  requestAnimationFrame(frame);
}
function glimpse() {
  // a figure flickers at the edge of the light for a split second
  const ids = Object.keys(CHARACTERS);
  const id = ids[Math.floor(Math.random() * ids.length)];
  const side = Math.random() < 0.5 ? 18 : 82;
  const g2 = h(`<img src="${IMG('body_' + id)}" style="position:absolute;left:${side}%;top:56%;height:52%;transform:translate(-50%,-50%);opacity:0;filter:brightness(.25) contrast(1.6) grayscale(.4);mix-blend-mode:luminosity;pointer-events:none;mask-image:radial-gradient(ellipse 50% 50%, #000 50%, transparent 72%);-webkit-mask-image:radial-gradient(ellipse 50% 50%, #000 50%, transparent 72%);transition:opacity .08s">`);
  els.view.insertBefore(g2, els.dark);
  g2.onload = () => {
    ctx.sfx.whisper();
    setTimeout(() => { g2.style.opacity = 0.55; }, 30);
    setTimeout(() => { g2.style.opacity = 0; }, 230);
    setTimeout(() => { g2.style.opacity = 0.4; }, 330);
    setTimeout(() => { g2.remove(); }, 500);
  };
}

function onPointer(e) {
  const x = (e.clientX - root.getBoundingClientRect().left - viewRect.x) / viewRect.w;
  const y = (e.clientY - root.getBoundingClientRect().top - viewRect.y) / viewRect.h;
  light.x = Math.max(-0.1, Math.min(1.1, x)); light.y = Math.max(-0.1, Math.min(1.1, y));
  lastMove = performance.now();
  if (performance.now() - lastRelay > 90 && S?.phase === 'play') { lastRelay = performance.now(); ctx.relay('light', light); }
}

function showIntro() {
  const o = overlay(`<div class="intro"><h1>${esc(T.title)}</h1><p>${esc(T.intro)}</p><button class="btn ${S.theme === 'horror' ? 'red' : ''}" data-go>${S.theme === 'horror' ? 'I\'m ready' : 'Start the investigation'}</button>
    ${S.theme === 'horror' ? `<p style="font-size:13px;opacity:.7;margin-top:16px">🎧 Headphones on.<br>${matchMedia('(pointer: coarse)').matches ? 'Left thumb: walk · Right thumb: look · OPEN: doors' : 'WASD: walk · Mouse: look · Shift: run · E or click: open doors'}<br>Read the writing in your flashlight. Remember the numbers.</p>` : '<p style="font-size:13px;opacity:.6;margin-top:16px">Tap the yellow evidence markers · open the 📁 case file anytime</p>'}</div>`);
  o.querySelector('[data-go]').onclick = closeOverlay;
}
function showEnding(kind) {
  root.querySelector('.ending')?.remove();
  const timeStr = S.finishMs ? `${Math.floor(S.finishMs / 60000)}:${String(Math.floor(S.finishMs / 1000) % 60).padStart(2, '0')}` : '';
  const host = ctx.isHost();
  const el = h(`<div class="ending ${kind}" style="background-image:url(${IMG(kind === 'dead' ? T.rooms[Math.min(S.room, T.rooms.length - 1)].img : T.escapeImg)})"><div>
    <h1>${kind === 'dead' ? (S.theme === 'horror' ? 'YOU DIED' : 'TIME\'S UP') : (S.theme === 'horror' ? 'YOU ESCAPED' : 'CASE CLOSED')}</h1>
    <p>${kind === 'dead' ? (S.theme === 'horror' ? (S.deadReason === 'time' ? 'The clock ran out. They were already in the room.' : 'You ran into them one too many times.') : 'The timer hit midnight. The killer walks free.') : (S.theme === 'horror' ? `You made it out of the house in ${timeStr}. Don't look back.` : `Dale Pruitt is in custody. Solved in ${timeStr}.`)}</p>
    ${host ? '<button class="btn red" data-again>Play again</button>' : '<p style="font-size:14px;opacity:.7">Waiting for the host…</p>'}
  </div></div>`);
  root.append(el);
  el.querySelector('[data-again]')?.addEventListener('click', () => ctx.send({ type: 'lobby' }));
  stopAmbience(); ambKind = null;
  if (kind === 'escaped') { ctx.sfx.win(); if (S.theme === 'crime') ctx.sfx.siren(); }
}

export default {
  startLabel: 'Enter the house',
  mount(stage, c) {
    ctx = c;
    root = document.createElement('div'); root.className = 'esc horror';
    root.innerHTML = `<div class="esc-bg"></div>
      <div class="esc-view">
        <div class="esc-photo"></div><div class="esc-tint"></div><div class="esc-police"></div>
        <div class="esc-beam"></div><canvas class="esc-dark" style="width:100%;height:100%"></canvas>
        <div class="blood-layer"></div><div class="esc-props" style="position:absolute;inset:0"></div>
        <canvas class="esc-grain" width="200" height="356" style="width:100%;height:100%"></canvas><div class="esc-vig"></div><div class="esc-flicker"></div>
      </div>
      <div class="esc-hud"></div><div class="esc-exits"></div><div class="esc-tool"></div><div class="esc-log"></div>`;
    stage.append(root);
    els = { bg: root.querySelector('.esc-bg'), view: root.querySelector('.esc-view'), photo: root.querySelector('.esc-photo'), blood: root.querySelector('.blood-layer'), props: root.querySelector('.esc-props'),
      hud: root.querySelector('.esc-hud'), exits: root.querySelector('.esc-exits'), tool: root.querySelector('.esc-tool'), log: root.querySelector('.esc-log'), dark: root.querySelector('.esc-dark'), beam: root.querySelector('.esc-beam'), police: root.querySelector('.esc-police') };
    darkCv = els.dark; darkG = darkCv.getContext('2d'); grainCv = root.querySelector('.esc-grain');
    layout(); new ResizeObserver(layout).observe(root);
    root.addEventListener('pointermove', onPointer);
    root.addEventListener('pointerdown', onPointer);
    ctx.onRelay(({ from, ev, data }) => { if (ev === 'light') others[from] = { ...data, t: performance.now() }; });
    // preload all room images so transitions are instant
    for (const th of Object.values(THEMES)) for (const r of th.rooms) { const i = new Image(); i.src = IMG(r.img); }
    for (const id of Object.keys(CHARACTERS).filter((k) => k !== 'milk')) { const a = new Image(); a.src = IMG('face_' + id); const b = new Image(); b.src = IMG('body_' + id); }
    requestAnimationFrame(frame);
  },
  lobby(el, s, c) {
    const host = c.isHost();
    el.innerHTML = `<div class="theme-cards">
      <button class="theme-card horror ${s.theme === 'horror' ? 'on' : ''}" data-th="horror" ${host ? '' : 'disabled'}><div class="ph" style="background-image:url(${IMG('scene_74')})"></div><div class="tx"><b>Horror</b><span>Escape the haunted house before they find you</span></div></button>
      <button class="theme-card crime ${s.theme === 'crime' ? 'on' : ''}" data-th="crime" ${host ? '' : 'disabled'}><div class="ph" style="background-image:url(${IMG('scene_70')});filter:grayscale(.6) contrast(1.2)"></div><div class="tx"><b>CRIME SCENE</b><span>Solve the clues, name the killer, get out</span></div></button>
    </div>
    <div class="field"><label>Difficulty</label><div class="seg">
      <button data-d="survivor" class="${s.diff === 'survivor' ? 'on' : ''}" ${host ? '' : 'disabled'}>Survivor · ${THEMES[s.theme].minutes.survivor} min${s.theme === 'horror' ? ' · 3 lives' : ''}</button>
      <button data-d="nightmare" class="${s.diff === 'nightmare' ? 'on' : ''}" ${host ? '' : 'disabled'}>Nightmare · ${THEMES[s.theme].minutes.nightmare} min${s.theme === 'horror' ? ' · 1 life' : ''}</button></div></div>
    ${s.theme === 'horror' ? '<div class="warn">⚠️ Contains jump scares, screaming and flashing images. Headphones recommended.</div>' : ''}`;
    if (!host) return;
    el.querySelectorAll('[data-th]').forEach((b) => b.onclick = () => c.send({ type: 'theme', theme: b.dataset.th }));
    el.querySelectorAll('[data-d]').forEach((b) => b.onclick = () => c.send({ type: 'theme', diff: b.dataset.d }));
  },
  update({ s }) {
    const prev = S;
    S = s; T = THEMES[s.theme];
    root.classList.toggle('horror', s.theme === 'horror');
    root.classList.toggle('crime', s.theme === 'crime');
    els.police.style.display = s.theme === 'crime' ? '' : 'none';
    if (use3D() && !h3) {
      h3 = createHorror3D(root, ctx, {
        exit: (id) => ctx.send({ type: 'exit', room: T.rooms[S.room].id, exit: id }),
        caught: (ch) => ctx.send({ type: 'caught', room: T.rooms[S.room].id, char: ch }),
        timeout: () => ctx.send({ type: 'timeout' }),
        openLock: () => openLock(T.rooms[S.room]),
      });
      root.prepend(h3.root);
    }
    if (!use3D() && h3) { h3.destroy(); h3 = null; }
    root.classList.toggle('h3on', !!h3);
    if (h3) h3.update(s);
    if (s.phase === 'lobby') {
      root.querySelector('.ending')?.remove(); root.querySelector('.scare')?.remove(); closeOverlay();
      els.bg.style.backgroundImage = `url(${IMG(T.rooms[0].img)})`; els.photo.style.backgroundImage = `url(${IMG(T.rooms[0].img)})`;
      els.blood.innerHTML = ''; els.props.innerHTML = ''; els.exits.innerHTML = ''; els.hud.innerHTML = ''; els.log.innerHTML = ''; els.tool.innerHTML = '';
      stopAmbience(); ambKind = null; curRoom = -1; endShown = null; lastScareN = s.scare?.n || 0;
      return;
    }
    if (s.phase === 'play' && ambKind !== s.theme) { startAmbience(s.theme); ambKind = s.theme; }
    if (s.phase === 'play' && introShown !== s.startedAt) { introShown = s.startedAt; endShown = null; root.querySelector('.ending')?.remove(); showIntro(); glimpseT = performance.now() + 15000; lastScareN = s.scare?.n || 0; alarmSeen = s.alarm || 0; }
    if (s.room !== curRoom || !prev || prev.phase !== s.phase || JSON.stringify(prev.found) !== JSON.stringify(s.found) || JSON.stringify(prev.wrong) !== JSON.stringify(s.wrong)) {
      if (s.room !== curRoom && curRoom >= 0 && s.phase === 'play') {
        els.view.animate([{ filter: 'brightness(1)' }, { filter: 'brightness(0)' }, { filter: 'brightness(1)' }], { duration: 900 });
        ctx.sfx.creak();
        if (els.ov && !els.ov.querySelector('.intro')) closeOverlay();
      }
      curRoom = s.room;
      renderRoom();
    }
    renderHud();
    // jump scares
    if (s.scare && s.scare.n !== lastScareN) {
      lastScareN = s.scare.n;
      const r = T.rooms[Math.min(s.room, T.rooms.length - 1)];
      const ex = Object.keys(s.wrong).length ? r.exits?.find((x) => x.scare === s.scare.char) : null;
      if (h3) h3.scare(s.scare.char, s.phase === 'dead', s.lives);
      else jumpScare(s.scare.char, s.scare.reason === 'wrong' ? ex?.peek : null, s.phase === 'dead');
    }
    // crime wrong answer
    if ((s.alarm || 0) > alarmSeen) {
      alarmSeen = s.alarm;
      ctx.sfx.alarm();
      els.view.animate([{ boxShadow: 'inset 0 0 0 0 red' }, { boxShadow: 'inset 0 0 120px 30px rgba(255,0,0,.8)' }, { boxShadow: 'inset 0 0 0 0 red' }], { duration: 900 });
      ctx.toast(`Wrong — −${T.penalty?.[s.diff] || 45} seconds`);
    }
    if ((s.phase === 'dead' || s.phase === 'escaped') && endShown !== s.phase) {
      endShown = s.phase;
      setTimeout(() => showEnding(s.phase), s.phase === 'dead' && s.theme === 'horror' ? 4300 : 400);
    }
  },
};
