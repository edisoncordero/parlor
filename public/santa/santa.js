// Talk to Santa: a live "video call" with Santa in his workshop.
// Ears + brain + voice: an ElevenLabs Conversational AI agent (speech-to-text, LLM, Santa's voice).
// Face: a pool of Higgsfield clips of the same shot (listening / talking / laughing), sequenced at
// random and crossfaded in real time from what the agent is doing and how loud Santa's voice is.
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
$('f-behavior').value = saved.behavior || '';
const radio = (name, v) => { const el = document.querySelector(`input[name=${name}][value=${v}]`); if (el) el.checked = true; };
const radioVal = (name) => document.querySelector(`input[name=${name}]:checked`)?.value;
radio('mode', saved.mode === 'behavior' ? 'behavior' : 'nice');
radio('talkto', saved.talkTo === 'parent' ? 'parent' : 'child');
function syncMode() { $('behavior-fields').classList.toggle('hidden', radioVal('mode') !== 'behavior'); }
document.querySelectorAll('input[name=mode]').forEach((r) => r.addEventListener('change', syncMode));
syncMode();
$('f-cam').checked = !!saved.cam;
$('f-captions').checked = !!saved.captions;
$('f-ptt').checked = saved.hold === true;

const clean = (s, n) => String(s || '').replace(/[{}<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);

function readSettings() {
  return {
    name: clean($('f-name').value, 40),
    age: clean($('f-age').value, 3),
    knows: String($('f-knows').value || '').replace(/[{}<>]/g, '').trim().slice(0, 1200),
    mode: radioVal('mode') === 'behavior' ? 'behavior' : 'nice',
    behavior: String($('f-behavior').value || '').replace(/[{}<>]/g, '').trim().slice(0, 800),
    talkTo: radioVal('talkto') === 'parent' ? 'parent' : 'child',
    cam: $('f-cam').checked,
    captions: $('f-captions').checked,
    ptt: $('f-ptt').checked,
    hold: $('f-ptt').checked,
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
// Every clip starts and ends on the same frame, so any clip can follow any other. Each state has a
// pool; when a clip ends the next one is picked at random (never the same twice in a row when the
// pool has more than one) at a slightly different speed, so the scene never feels like a loop.
// Repeated names are weights. Clips with a big gesture never play twice in a row.
const POOLS = {
  idle: ['idle', 'idle', 'idle2'],
  talk: ['talk', 'talk2'],
  laugh: ['laugh'],
};
const NO_REPEAT = new Set(['idle2', 'talk2']);
const frame = $('frame');
const vids = {};
for (const name of new Set(Object.values(POOLS).flat())) {
  const v = document.createElement('video');
  v.className = 'clip'; v.src = `/santa/media/${name}.mp4`;
  v.muted = true; v.playsInline = true; v.preload = 'auto';
  v.setAttribute('playsinline', ''); v.setAttribute('muted', '');
  v.dataset.name = name;
  v.addEventListener('error', () => { v.dataset.broken = '1'; });
  v.addEventListener('ended', () => onClipEnded(v));
  frame.prepend(v);
  vids[name] = v;
}
const LAUGH_MAX = 3.3;
const poolOf = (v) => Object.keys(POOLS).find((k) => k !== 'laugh' && POOLS[k].includes(v.dataset.name)) || 'laugh';
let cur = null;           // the visible <video>
let face = 'idle';        // state we want to show
let laughing = false;
let lastLaugh = -1e9;
const lastInPool = {};    // pool -> element last shown (to resume it, and to avoid repeats)

function usable(name) { const v = vids[name]; return v && !v.dataset.broken ? v : null; }
function pick(pool, avoid) {
  const all = POOLS[pool].map(usable).filter(Boolean);
  const varied = all.filter((v) => v !== avoid || !NO_REPEAT.has(v.dataset.name));
  const choices = varied.length ? varied : all;
  return choices[Math.floor(Math.random() * choices.length)] || null;
}
function showClip(v, { restart = false } = {}) {
  if (!v) return;
  if (restart) { try { v.currentTime = 0; } catch {} }
  v.playbackRate = v === vids.laugh ? 1 : 0.92 + Math.random() * 0.12;
  const p = v.play(); if (p) p.catch(() => {});
  if (v !== cur) {
    v.classList.add('on');
    const old = cur; cur = v;
    if (old) { old.classList.remove('on'); setTimeout(() => { if (old !== cur) old.pause(); }, 350); }
  }
  lastInPool[poolOf(v)] = v;
}
function setFace(next) {
  if (laughing && next !== 'laugh') { face = next; return; }
  if (cur && next === face && poolOf(cur) === next) return;
  face = next;
  // Resume the clip this state showed last (keeps motion continuous when Santa pauses mid-sentence).
  const v = lastInPool[next] && !lastInPool[next].ended ? lastInPool[next] : pick(next, lastInPool[next]);
  showClip(v);
}
function onClipEnded(v) {
  if (v !== cur) return;
  if (v === vids.laugh) return endLaugh();
  showClip(pick(face === 'laugh' ? 'idle' : face, v), { restart: true });
}
function laugh() {
  const now = performance.now();
  if (laughing || !usable('laugh') || now - lastLaugh < 30000) return;
  lastLaugh = now; laughing = true;
  const before = face;
  showClip(vids.laugh, { restart: true });
  face = before === 'laugh' ? 'talk' : before;
  clearTimeout(laugh.t);
  laugh.t = setTimeout(endLaugh, LAUGH_MAX * 1000);
}
function endLaugh() {
  if (!laughing) return;
  laughing = false; clearTimeout(laugh.t);
  const target = mode === 'speaking' ? 'talk' : 'idle';
  face = target;
  showClip(pick(target, null));
}
function unlockVideos() {
  for (const v of Object.values(vids)) {
    const p = v.play();
    if (p) p.then(() => { if (v !== cur) v.pause(); }).catch(() => {});
  }
  showClip(pick('idle'), { restart: true });
}
function waitForVideos(timeout = 8000) {
  return Promise.race([
    Promise.all(Object.values(vids).map((v) => v.readyState >= 3 ? 0 : new Promise((r) => {
      v.addEventListener('canplaythrough', r, { once: true }); v.addEventListener('error', r, { once: true });
    }))),
    new Promise((r) => setTimeout(r, timeout)),
  ]);
}

// Fit: cover on wide screens (tiny crop), but on tall screens show the whole 16:9 workshop so the
// elves stay in view, with a live blurred copy of the video filling the rest.
function layout() {
  const w = innerWidth, h = innerHeight, ar = 16 / 9;
  const wide = w / h >= 1.35;
  let fw, fh;
  if (wide) { fw = Math.max(w, h * ar); fh = fw / ar; }
  else { fw = Math.min(w - 16, (h * 0.62) * ar); fw = Math.max(fw, Math.min(w, 320)); fh = fw / ar; }
  frame.style.width = `${fw}px`; frame.style.height = `${fh}px`;
  frame.style.top = wide ? '50%' : `${Math.max(fh / 2 + 70, h * 0.42)}px`;
  frame.classList.toggle('fit', !wide);
  document.body.classList.toggle('portrait', !wide && h > w);
  const r = $('rotate'); if (r) r.style.top = `${Math.max(fh / 2 + 70, h * 0.42) + fh / 2 + 12}px`;
}
addEventListener('resize', layout); layout();
showClip(pick('idle'), { restart: true }); // muted autoplay behind the setup card

const bctx = $('backdrop').getContext('2d');
setInterval(() => {
  if (frame.classList.contains('fit') && cur && cur.readyState >= 2) {
    try { bctx.drawImage(cur, 0, 0, 64, 36); } catch {}
  }
}, 120);
const posterImg = new Image();
posterImg.onload = () => bctx.drawImage(posterImg, 0, 0, 64, 36);
posterImg.src = '/santa/media/poster.jpg';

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
  const was = mode;
  mode = m;
  statusEl.className = `status ${m}`;
  statusText.textContent = m === 'speaking' ? 'Santa is talking…' : `Santa is listening to ${settings?.name || 'you'}…`;
  if (settings?.ptt) pttMode(m, was); else if (conv) handsFreeMode(m);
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
    call_mode: s.mode === 'behavior' ? 'SERIOUS BEHAVIOR TALK' : 'MAGICAL VISIT',
    behavior_notes: s.mode === 'behavior' ? (s.behavior || 'not specified: ask the grown-up or the child what has been happening') : 'none',
    talk_to: s.mode === 'behavior' && s.talkTo === 'parent' ? 'THE GROWN-UP FIRST' : 'THE CHILD',
    opening: opening(s),
  };
}

// Santa's first words, spoken the instant he picks up.
function opening(s) {
  // "Avarie (Avery) Rose": the bracketed part is how the name is said out loud.
  const first = (s.name.match(/\(([^)]+)\)/)?.[1] || s.name.split(/[\s(]/)[0] || s.name).trim();
  if (s.mode !== 'behavior') {
    return `Ho ho ho! Well, hello there, ${s.name}! Merry Christmas! Come in, come in, it's Santa, right here in my workshop at the North Pole. Can you hear the elves hammering away behind me? Tell me, ${first}, how are you doing today?`;
  }
  if (s.talkTo === 'parent') {
    return `Hello there. This is Santa Claus, calling from the North Pole. I understand you wanted to speak with me about ${first}. Before I talk with ${first}, tell me, what has been going on?`;
  }
  return `${first}. This is Santa Claus, calling from the North Pole. I need you to come close to the screen and listen carefully, because Santa has something very important to talk to you about.`;
}

async function getSession() {
  try {
    const r = await fetch('/api/santa/session', { cache: 'no-store' });
    if (r.ok) return await r.json();
  } catch {}
  return {};
}

// ---------------------------------------------------------------- hands-free turn ending
// For little ones who can't work a button. The agent only answers once it hears the child stop,
// and a TV, siblings or a long song never "stop", so the turn could stay open for minutes. The page
// listens too: it learns how loud the room is, notices when the child's voice rises above it and
// then drops back, and closes the mic for a moment (it sends silence) so Santa answers. A turn is
// also never allowed to run past MAX_TURN. While Santa talks the mic is closed so the TV and echo
// can't pile up into the next turn.
const QUIET_END = 1200, MAX_TURN = 14000, CLOSE_FOR = 2200;
let floor = .02, loudSince = 0, voiceOn = false, voiceStart = 0, quietAt = 0, hfClosedUntil = 0, hfMuted = false, hfOpenTimer = null;
function hfMute(m) { hfMuted = m; try { conv?.setMicMuted(m); } catch {} }
function handsFreeMode(m) {
  clearTimeout(hfOpenTimer);
  voiceOn = false; loudSince = 0;
  if (m === 'speaking') { hfMute(true); setTalkLabel(); }
  else hfOpenTimer = setTimeout(() => { if (mode !== 'speaking' && !userMuted()) hfMute(false); setTalkLabel(); }, 350);
}
const userMuted = () => $('btn-mute').classList.contains('muted');
function endTurnNow() {
  if (!conv || mode === 'speaking' || userMuted()) return;
  voiceOn = false; loudSince = 0;
  hfMute(true);
  hfClosedUntil = performance.now() + CLOSE_FOR;
  statusText.textContent = 'Santa is thinking…';
  clearTimeout(hfOpenTimer);
  hfOpenTimer = setTimeout(() => { if (mode !== 'speaking' && !userMuted()) { hfMute(false); statusText.textContent = `Santa is listening to ${settings?.name || 'you'}…`; } }, CLOSE_FOR);
}
function hfTick(inp, now) {
  if (settings?.ptt || mode === 'speaking' || hfMuted || userMuted()) return;
  // Room level: falls quickly to quiet moments, creeps up slowly so a steady TV becomes "the room".
  floor = inp < floor ? floor * .9 + inp * .1 : floor + (inp - floor) * .0015;
  floor = Math.min(Math.max(floor, .005), .25);
  const thr = Math.max(floor * 2.2, floor + .025, .035);
  if (inp > thr) {
    quietAt = 0;
    if (!loudSince) loudSince = now;
    if (!voiceOn && now - loudSince > 180) { voiceOn = true; voiceStart = loudSince; }
  } else {
    loudSince = 0;
    if (voiceOn && !quietAt) quietAt = now;
  }
  if (voiceOn && quietAt && now - quietAt > QUIET_END) endTurnNow();
  else if (voiceOn && now - voiceStart > MAX_TURN) endTurnNow();
}
function setTalkLabel() {
  if (settings?.ptt) return;
  talkBtn.classList.toggle('wait', mode === 'speaking');
  talkBtn.classList.remove('on');
  talkLabel.textContent = mode === 'speaking' ? 'Santa is talking…' : "Santa's turn ✨";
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
  hfTick(inp, now);
  const level = mode === 'speaking' ? smooth / peak : Math.min(1, inp * 3.2);
  bars.forEach((b, i) => {
    const k = [.55, .85, 1, .8, .5][i];
    b.style.height = `${6 + Math.min(1, level * k * (0.75 + Math.random() * .5)) * 16}px`;
  });
  requestAnimationFrame(loop);
}

// ---------------------------------------------------------------- hold-to-talk
// In a real living room an always-open mic hears the TV, siblings and singing, so the agent can't
// tell when the child has finished. With hold-to-talk the mic is muted (it sends silence) except
// while the big button is held, so releasing it ends the turn and Santa answers right away.
// A quick tap latches the mic on (tap again to finish) for little hands that can't hold.
const talkBtn = $('btn-talk');
const talkLabel = $('talk-label');
let micOpen = false, pressAt = 0, latched = false, thinking = false, micTimer = null, thinkTimer = null;

function setMic(open) {
  micOpen = open;
  try { conv?.setMicMuted(!open); } catch {}
  talkBtn.classList.toggle('on', open);
  clearTimeout(micTimer);
  if (open) micTimer = setTimeout(() => closeMic(), 30000); // safety: never leave the mic stuck open
}
function talkIdle() {
  thinking = false; clearTimeout(thinkTimer);
  talkBtn.classList.remove('wait', 'on');
  talkLabel.textContent = latched ? 'Tap when done' : 'Hold to talk';
  statusText.textContent = `Press the button and talk to Santa, ${settings?.name || 'friend'}!`;
}
function openMic() {
  if (!conv || mode === 'speaking') return;
  thinking = false; clearTimeout(thinkTimer);
  talkBtn.classList.remove('wait');
  setMic(true);
  talkLabel.textContent = latched ? 'Tap when done' : 'Talking… let go when done';
  statusText.textContent = `Santa is listening to ${settings?.name || 'you'}…`;
}
function closeMic() {
  if (!micOpen) return;
  latched = false;
  setMic(false);
  thinking = true;
  talkBtn.classList.add('wait');
  talkLabel.textContent = 'Santa is thinking…';
  statusText.textContent = 'Santa is thinking…';
  // If Santa doesn't answer (nothing was heard), give the button back quickly.
  clearTimeout(thinkTimer);
  thinkTimer = setTimeout(() => { if (mode !== 'speaking') talkIdle(); }, 6000);
}
function pttMode(m, was) {
  if (m === 'speaking') {
    latched = false; setMic(false); thinking = false; clearTimeout(thinkTimer);
    talkBtn.classList.add('wait'); talkBtn.classList.remove('on');
    talkLabel.textContent = 'Santa is talking…';
  } else if (was === 'speaking' || !thinking) {
    if (!micOpen) talkIdle();
  }
}
talkBtn.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  if (!conv || mode === 'speaking') return;
  if (!settings?.ptt) { endTurnNow(); return; } // hands-free: a grown-up can nudge Santa to answer
  try { talkBtn.setPointerCapture(e.pointerId); } catch {}
  if (latched) { closeMic(); pressAt = 0; return; } // second tap finishes
  pressAt = performance.now();
  openMic();
});
const release = () => {
  if (!pressAt) return;
  const held = performance.now() - pressAt;
  pressAt = 0;
  if (!micOpen) return;
  if (held < 400) { latched = true; talkLabel.textContent = 'Tap when done'; } // quick tap: stay on
  else closeMic();
};
talkBtn.addEventListener('pointerup', release);
talkBtn.addEventListener('pointercancel', release);
talkBtn.addEventListener('contextmenu', (e) => e.preventDefault());
// Grown-ups on a laptop can hold the space bar instead.
addEventListener('keydown', (e) => {
  if (e.code !== 'Space' || e.repeat || !settings?.ptt || !conv || e.target.closest?.('input,textarea,button')) return;
  e.preventDefault(); if (latched) { closeMic(); return; } pressAt = performance.now() - 1000; openMic();
});
addEventListener('keyup', (e) => { if (e.code === 'Space' && settings?.ptt && conv) { e.preventDefault(); release(); } });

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
          if (settings.mode !== 'behavior' && /\bho[\s,.!-]*ho[\s,.!-]*ho\b/i.test(message)) laugh();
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
    talkBtn.classList.remove('hidden');
    talkBtn.classList.toggle('small', !s.ptt);
    $('btn-mute').classList.toggle('hidden', !!s.ptt);
    floor = .02; voiceOn = false; loudSince = 0; hfMuted = false;
    latched = false; pressAt = 0; micOpen = false;
    if (s.ptt) { setMic(false); talkBtn.classList.add('wait'); talkLabel.textContent = 'Santa is talking…'; }
    setMode(mode === 'speaking' ? 'speaking' : 'listening');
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
  laughing = false; clearTimeout(laugh.t); setFace('idle');
  clearTimeout(micTimer); clearTimeout(thinkTimer); clearTimeout(hfOpenTimer); micOpen = false; latched = false;
  caption.classList.add('hidden');
  snow.density = 1;
  $('cert-name').textContent = settings?.name || 'A Very Good Child';
  const serious = settings?.mode === 'behavior';
  $('cert-title').textContent = serious ? "Santa's Promise" : 'Nice List';
  $('cert-body').innerHTML = serious
    ? 'had a talk with Santa Claus on <b id="cert-date"></b><br>and promised to make good choices, so Santa and the elves will be <b>watching for kindness</b> every day until Christmas.'
    : 'talked with Santa Claus himself on <b id="cert-date"></b><br>and is officially on Santa\'s <b>Nice List</b> this Christmas.';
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
  hfMuted = false;
  try { conv?.setMicMuted(muted || (!settings?.ptt && mode === 'speaking')); } catch {}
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
