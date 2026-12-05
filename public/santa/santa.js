// Talk to Santa: a live "video call" with Santa in his workshop.
// Ears + brain + voice: an ElevenLabs Conversational AI agent (speech-to-text, LLM, Santa's voice).
// Face: three looping Higgsfield clips of the same shot (listening / talking / laughing) crossfaded
// in real time from what the agent is doing and how loud Santa's voice is at that instant.
import { Conversation } from './vendor/elevenlabs-client.js';

const $ = (id) => document.getElementById(id);
const STORE = 'santa-call-v1';

// ---------------------------------------------------------------- grown-up settings
const form = $('setup-form');
function loadSettings() {
  try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch { return {}; }
}
function saveSettings(s) { try { localStorage.setItem(STORE, JSON.stringify(s)); } catch {} }
const saved = loadSettings();
$('f-name').value = saved.name || '';
$('f-age').value = saved.age || '';
$('f-knows').value = saved.knows || '';
$('f-cam').checked = !!saved.cam;
$('f-captions').checked = !!saved.captions;

const clean = (s, n) => String(s || '').replace(/[{}<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);

function readSettings() {
  return {
    name: clean($('f-name').value, 40),
    age: clean($('f-age').value, 3),
    knows: String($('f-knows').value || '').replace(/[{}<>]/g, '').trim().slice(0, 1200),
    cam: $('f-cam').checked,
    captions: $('f-captions').checked,
  };
}

// ---------------------------------------------------------------- screens
const screens = ['setup', 'connecting', 'call', 'bye'];
function show(id) {
  for (const s of screens) $(s).classList.toggle('show', s === id);
  document.body.classList.toggle('pre', id === 'setup' || id === 'connecting');
}
document.body.classList.add('pre');

let toastTimer;
function toast(msg, ms = 6000) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.add('hidden'), ms);
}

// ---------------------------------------------------------------- snow
const snow = (() => {
  const c = $('snow'); const ctx = c.getContext('2d');
  let w, h, flakes = [];
  const resize = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    w = c.width = innerWidth * dpr; h = c.height = innerHeight * dpr;
    const n = Math.round(Math.min(140, (innerWidth * innerHeight) / 12000));
    flakes = Array.from({ length: n }, () => ({
      x: Math.random() * w, y: Math.random() * h, r: (Math.random() * 2.2 + .6) * dpr,
      s: (Math.random() * .6 + .25) * dpr, d: Math.random() * Math.PI * 2, o: Math.random() * .5 + .25,
    }));
  };
  addEventListener('resize', resize); resize();
  let density = 1;
  (function frame(t) {
    ctx.clearRect(0, 0, w, h);
    const shown = Math.floor(flakes.length * density);
    for (let i = 0; i < shown; i++) {
      const f = flakes[i];
      f.y += f.s; f.x += Math.sin(t / 1800 + f.d) * .35;
      if (f.y > h + 5) { f.y = -5; f.x = Math.random() * w; }
      ctx.globalAlpha = f.o; ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 7); ctx.fillStyle = '#fff'; ctx.fill();
    }
    requestAnimationFrame(frame);
  })(0);
  return { set density(v) { density = v; } };
})();

// ---------------------------------------------------------------- sleigh bells (synthesized)
let actx;
function bells(duration = 2.4) {
  try {
    actx ||= new (window.AudioContext || window.webkitAudioContext)();
    const now = actx.currentTime;
    const out = actx.createGain(); out.gain.value = .16; out.connect(actx.destination);
    for (let i = 0; i < duration * 14; i++) {
      const t = now + i / 14 + Math.random() * .03;
      const base = 2400 + Math.random() * 900;
      for (const mult of [1, 2.76, 5.4]) {
        const o = actx.createOscillator(); const g = actx.createGain();
        o.type = 'sine'; o.frequency.value = base * mult;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.5 / mult, t + .004);
        g.gain.exponentialRampToValueAtTime(.0001, t + .25 + Math.random() * .2);
        o.connect(g).connect(out); o.start(t); o.stop(t + .5);
      }
    }
  } catch {}
}

// ---------------------------------------------------------------- Santa's face
const clips = { idle: $('v-idle'), talk: $('v-talk'), laugh: $('v-laugh') };
let face = 'idle';
let laughing = false;
let lastLaugh = -1e9;
function setFace(next) {
  if (laughing && next !== 'laugh') return;
  if (next === face) return;
  face = next;
  for (const [k, v] of Object.entries(clips)) v.classList.toggle('on', k === next);
}
function unlockVideos() {
  for (const v of Object.values(clips)) {
    const p = v.play(); if (p) p.catch(() => {});
    if (v === clips.laugh) p?.then(() => { v.pause(); v.currentTime = 0; }).catch(() => {});
  }
}
function laugh() {
  const now = performance.now();
  if (laughing || now - lastLaugh < 9000) return;
  lastLaugh = now; laughing = true;
  const v = clips.laugh;
  v.currentTime = 0; v.play().catch(() => {});
  face = 'laugh';
  for (const [k, el] of Object.entries(clips)) el.classList.toggle('on', k === 'laugh');
  const stop = () => { laughing = false; v.removeEventListener('ended', stop); clearTimeout(timer); setFace(mode === 'speaking' ? 'talk' : 'idle'); };
  const timer = setTimeout(stop, (Number(v.dataset.max) || 4.2) * 1000);
  v.addEventListener('ended', stop);
}
function waitForVideos(timeout = 8000) {
  return Promise.race([
    Promise.all(Object.values(clips).map((v) => v.readyState >= 3 ? 0 : new Promise((r) => {
      v.addEventListener('canplaythrough', r, { once: true }); v.addEventListener('error', r, { once: true });
    }))),
    new Promise((r) => setTimeout(r, timeout)),
  ]);
}

// ---------------------------------------------------------------- the call
let conv = null;
let mode = 'listening';
let settings = null;
let callStart = 0;
let timerInt = null;
let wakeLock = null;
let selfStream = null;
let ending = false;

const statusEl = $('status');
const statusText = $('status-text');
const bars = [...document.querySelectorAll('.meter b')];
const caption = $('caption');
let captionTimer;

function setMode(m) {
  mode = m;
  statusEl.className = `status ${m}`;
  statusText.textContent = m === 'speaking' ? 'Santa is talking…' : `Santa is listening to ${settings?.name || 'you'}…`;
  if (m !== 'speaking') {
    setFace('idle');
    clearTimeout(captionTimer);
    captionTimer = setTimeout(() => caption.classList.add('hidden'), 3500);
  }
}

function dynamicVars(s) {
  const today = new Date();
  let xmas = new Date(today.getFullYear(), 11, 25);
  const ms = 86400000;
  let days = Math.ceil((xmas - new Date(today.getFullYear(), today.getMonth(), today.getDate())) / ms);
  let daysText = String(days);
  if (days === 0) daysText = '0 (it is Christmas Day today!)';
  else if (days < 0) daysText = `${days + 365} (Christmas just happened a few days ago)`;
  return {
    child_name: s.name,
    child_age: s.age ? `${s.age} years old` : 'not given (assume a young child)',
    santa_knows: s.knows || 'nothing extra',
    today: today.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }),
    days_until_christmas: daysText,
  };
}

async function getSession() {
  try {
    const r = await fetch('/api/santa/session', { cache: 'no-store' });
    if (r.ok) return await r.json();
  } catch {}
  return {};
}

// Volume-driven lip activity: show the talking clip only while Santa's voice is actually sounding.
let smooth = 0, peak = .08, quietSince = 0;
function loop() {
  if (!conv) return;
  let out = 0, inp = 0;
  try { out = conv.getOutputVolume(); inp = conv.getInputVolume(); } catch {}
  const now = performance.now();
  smooth = smooth * .7 + out * .3;
  peak = Math.max(peak * .995, smooth, .04);
  const loud = smooth > Math.max(.012, peak * .12);
  if (mode === 'speaking' && loud) { quietSince = 0; setFace('talk'); }
  else if (!quietSince) quietSince = now;
  else if (now - quietSince > (mode === 'speaking' ? 420 : 120)) setFace('idle');
  const level = mode === 'speaking' ? smooth / peak : Math.min(1, inp * 3.2);
  bars.forEach((b, i) => {
    const k = [.55, .85, 1, .8, .5][i];
    b.style.height = `${6 + Math.min(1, level * k * (0.75 + Math.random() * .5)) * 16}px`;
  });
  requestAnimationFrame(loop);
}

async function startCall(s) {
  settings = s; ending = false;
  show('connecting');
  $('connect-title').textContent = 'Calling the North Pole…';
  $('connect-sub').textContent = 'The elves are fetching Santa from the workshop';
  unlockVideos();
  bells(2.6);

  // Microphone first, with a clear message if it is blocked.
  try {
    const mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    mic.getTracks().forEach((t) => t.stop());
  } catch {
    show('setup');
    toast('Santa needs to hear you! Please allow the microphone (tap the 🔒 or 🎤 icon in the address bar) and try again.', 9000);
    return;
  }

  if (s.cam) {
    try {
      selfStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: 480, height: 640 } });
      $('selfie').srcObject = selfStream;
      $('pip-name').textContent = s.name;
      $('pip').classList.remove('hidden');
    } catch { $('pip').classList.add('hidden'); }
  } else $('pip').classList.add('hidden');

  setTimeout(() => { $('connect-sub').textContent = 'Santa is putting on his glasses…'; }, 2200);
  const [session] = await Promise.all([getSession(), waitForVideos(), new Promise((r) => setTimeout(r, 2600))]);

  const auth = session.conversationToken ? { conversationToken: session.conversationToken, connectionType: 'webrtc' }
    : session.signedUrl ? { signedUrl: session.signedUrl, connectionType: 'websocket' }
    : { agentId: session.agentId || 'agent_0701m923chw8fk7rh6d9nj6qfy25', connectionType: 'webrtc' };

  try {
    conv = await Conversation.startSession({
      ...auth,
      dynamicVariables: dynamicVars(s),
      onConnect: () => {
        show('call');
        callStart = Date.now();
        clearInterval(timerInt);
        timerInt = setInterval(() => {
          const sec = Math.floor((Date.now() - callStart) / 1000);
          $('timer').textContent = `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
        }, 500);
        snow.density = .45;
        navigator.wakeLock?.request('screen').then((l) => { wakeLock = l; }).catch(() => {});
      },
      onModeChange: ({ mode: m }) => setMode(m),
      onMessage: ({ message, source, role }) => {
        const who = source || role;
        if (who === 'ai' || who === 'agent') {
          if (/\bho[\s,.!-]*ho\b/i.test(message)) laugh();
          if (settings.captions) {
            clearTimeout(captionTimer);
            caption.textContent = message;
            caption.classList.remove('hidden');
          }
        }
      },
      onError: (msg) => { console.warn('Santa error', msg); },
      onDisconnect: () => finishCall(),
    });
    setMode('listening');
    requestAnimationFrame(loop);
  } catch (e) {
    console.error(e);
    conv = null;
    show('setup');
    toast('The North Pole line is busy right now (could not connect). Check the internet connection and try again in a moment.', 9000);
  }
}

function finishCall() {
  if (ending) return;
  ending = true;
  const c = conv; conv = null;
  c?.endSession?.().catch?.(() => {});
  clearInterval(timerInt);
  wakeLock?.release?.().catch(() => {}); wakeLock = null;
  selfStream?.getTracks().forEach((t) => t.stop()); selfStream = null;
  laughing = false; setFace('idle');
  caption.classList.add('hidden');
  snow.density = 1;
  $('cert-name').textContent = settings?.name || 'A Very Good Child';
  $('cert-date').textContent = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  // Only show the certificate if they actually talked a little.
  show(Date.now() - callStart > 15000 ? 'bye' : 'setup');
  if (Date.now() - callStart > 15000) bells(1.8);
}

// ---------------------------------------------------------------- wiring
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const s = readSettings();
  if (!s.name) { $('f-name').focus(); return; }
  saveSettings(s);
  startCall(s);
});
$('btn-end').addEventListener('click', () => finishCall());
$('btn-mute').addEventListener('click', () => {
  const b = $('btn-mute');
  const muted = !b.classList.contains('muted');
  b.classList.toggle('muted', muted);
  try { conv?.setMicMuted(muted); } catch {}
  statusText.textContent = muted ? 'Microphone is off' : (mode === 'speaking' ? 'Santa is talking…' : `Santa is listening to ${settings?.name || 'you'}…`);
});
$('btn-again').addEventListener('click', () => startCall(readSettings()));
$('btn-print').addEventListener('click', () => print());
$('btn-edit').addEventListener('click', () => show('setup'));
addEventListener('pagehide', () => conv?.endSession?.());

// Deep link for grown-ups: /santa#go skips straight to the call once settings are saved.
if (location.hash === '#go' && saved.name) {
  $('setup').querySelector('.btn.gold').textContent = `Tap to ring Santa for ${saved.name} 🔔`;
}
