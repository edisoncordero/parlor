// All game audio is synthesized live with the Web Audio API — no audio files to load.
let ctx, master, muted = false, noiseBuf;
try { muted = localStorage.getItem('parlor.muted') === '1'; } catch { /* ignore */ }

function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.9;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4;
    master.connect(comp).connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
['pointerdown', 'keydown', 'touchstart'].forEach((ev) => window.addEventListener(ev, () => ac(), { passive: true }));

export const isMuted = () => muted;
export function setMuted(m) {
  muted = m;
  try { localStorage.setItem('parlor.muted', m ? '1' : '0'); } catch { /* ignore */ }
  if (master) master.gain.setTargetAtTime(m ? 0 : 0.9, ctx.currentTime, 0.05);
}

function env(g, t, a, peak, d) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
}
function osc(type, freq, t, dur, peak, dest = master, a = 0.004) {
  const c = ac(); if (!c) return null;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  env(g, t, a, peak, dur);
  o.connect(g).connect(dest);
  o.start(t); o.stop(t + a + dur + 0.05);
  return o;
}
function noise(t, dur, peak, { type = 'bandpass', f = 1000, q = 1, a = 0.002, dest = master, f2 } = {}) {
  const c = ac(); if (!c) return null;
  const s = c.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
  const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, t); fl.Q.value = q;
  if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur);
  const g = c.createGain(); env(g, t, a, peak, dur);
  s.connect(fl).connect(g).connect(dest);
  s.start(t, Math.random()); s.stop(t + a + dur + 0.05);
  return { s, fl, g };
}
const now = () => (ac() ? ctx.currentTime : 0);
const clampV = (v, lo = 0.05, hi = 1) => Math.max(lo, Math.min(hi, v));

export const sfx = {
  click() { const t = now(); osc('triangle', 900, t, 0.05, 0.15); },
  pop() { const t = now(); const o = osc('sine', 500, t, 0.12, 0.3); o?.frequency.exponentialRampToValueAtTime(1100, t + 0.08); },
  tick() { const t = now(); osc('square', 1800, t, 0.02, 0.06); },
  // pool
  clack(v = 1) {
    const t = now(), k = clampV(v / 900);
    osc('sine', 2600 + Math.random() * 400, t, 0.035, 0.45 * k);
    osc('triangle', 1350, t, 0.05, 0.25 * k);
    noise(t, 0.02, 0.5 * k, { f: 4000, q: 0.7 });
  },
  cue(v = 1) {
    const t = now(), k = clampV(v);
    noise(t, 0.03, 0.6 * k, { f: 2400, q: 0.8 });
    osc('sine', 700, t, 0.05, 0.3 * k);
  },
  rail(v = 1) {
    const t = now(), k = clampV(v / 900);
    const o = osc('sine', 140, t, 0.12, 0.6 * k); o?.frequency.exponentialRampToValueAtTime(70, t + 0.1);
    noise(t, 0.05, 0.3 * k, { type: 'lowpass', f: 600 });
  },
  pocket() {
    const t = now();
    const o = osc('sine', 180, t, 0.18, 0.6); o?.frequency.exponentialRampToValueAtTime(60, t + 0.16);
    for (let i = 0; i < 4; i++) osc('sine', 1800 + Math.random() * 900, t + 0.12 + i * 0.06, 0.03, 0.12 / (i + 1));
    noise(t + 0.02, 0.2, 0.3, { type: 'lowpass', f: 500 });
  },
  // basketball
  swish() { const t = now(); noise(t, 0.35, 0.5, { f: 3000, q: 0.6, f2: 900, a: 0.03 }); },
  rim(v = 1) {
    const t = now(), k = clampV(v);
    [523, 1187, 1795, 2511].forEach((f, i) => osc('sine', f, t, 0.6 / (i + 1), 0.25 * k / (i + 1)));
    noise(t, 0.03, 0.3 * k, { f: 3000 });
  },
  board(v = 1) { const t = now(), k = clampV(v); osc('sine', 110, t, 0.15, 0.6 * k); noise(t, 0.08, 0.4 * k, { type: 'lowpass', f: 900 }); },
  bounce(v = 1) { const t = now(), k = clampV(v); const o = osc('sine', 120, t, 0.16, 0.7 * k); o?.frequency.exponentialRampToValueAtTime(55, t + 0.14); noise(t, 0.04, 0.25 * k, { type: 'lowpass', f: 400 }); },
  buzzer() { const t = now(); osc('sawtooth', 190, t, 0.9, 0.25, master, 0.01); osc('square', 95, t, 0.9, 0.15, master, 0.01); },
  cheer() {
    const t = now();
    noise(t, 1.6, 0.35, { f: 1400, q: 0.5, a: 0.25 });
    noise(t + 0.1, 1.4, 0.2, { f: 2600, q: 0.8, a: 0.3 });
  },
  // bowling
  roll(dur = 2.5, k = 1) { const t = now(); noise(t, dur, 0.28 * k, { type: 'lowpass', f: 220, a: 0.15 }); osc('sine', 48, t, dur, 0.18 * k, master, 0.15); },
  pins(n = 10) {
    const t = now();
    const k = clampV(n / 10, 0.2);
    for (let i = 0; i < 6 + n * 2; i++) {
      const tt = t + Math.random() * 0.45 * k;
      osc('triangle', 600 + Math.random() * 900, tt, 0.06, 0.25 * k);
      noise(tt, 0.05, 0.35 * k, { f: 1200 + Math.random() * 2000, q: 2 });
    }
    noise(t, 0.6, 0.4 * k, { type: 'lowpass', f: 800 });
  },
  // generic
  drop() { const t = now(); osc('sine', 300, t, 0.08, 0.4); noise(t, 0.05, 0.3, { f: 2500, q: 1 }); },
  win() { const t = now(); [523, 659, 784, 1047].forEach((f, i) => { osc('triangle', f, t + i * 0.11, 0.35, 0.25); osc('sine', f * 2, t + i * 0.11, 0.2, 0.06); }); },
  lose() { const t = now(); [392, 330, 262].forEach((f, i) => osc('triangle', f, t + i * 0.18, 0.4, 0.22)); },
  wrong() { const t = now(); osc('square', 160, t, 0.25, 0.15); osc('square', 120, t + 0.12, 0.3, 0.15); },
  reveal() { const t = now(); osc('sine', 220, t, 1.2, 0.2, master, 0.2); osc('sine', 330, t + 0.1, 1.1, 0.12, master, 0.2); noise(t, 0.8, 0.15, { f: 3000, f2: 600, a: 0.1 }); },

  // ---------- horror ----------
  scream() {
    const c = ac(); if (!c) return;
    const t = c.currentTime;
    const shaper = c.createWaveShaper();
    const curve = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; curve[i] = Math.tanh(x * 6); }
    shaper.curve = curve;
    const out = c.createGain(); out.gain.value = 0.9;
    shaper.connect(out).connect(master);
    // impact boom
    const b = osc('sine', 90, t, 1.2, 1.0); b?.frequency.exponentialRampToValueAtTime(30, t + 1);
    noise(t, 0.5, 0.9, { type: 'lowpass', f: 300 });
    // shrieking voices
    [620, 735, 910, 1240].forEach((f, i) => {
      const o = c.createOscillator(), g = c.createGain(), lfo = c.createOscillator(), lg = c.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.6, t + 0.25); o.frequency.exponentialRampToValueAtTime(f * 1.1, t + 1.6);
      lfo.frequency.value = 7 + i * 1.7; lg.gain.value = f * 0.06; lfo.connect(lg).connect(o.frequency);
      env(g, t + 0.02, 0.05, 0.22, 1.6);
      o.connect(g).connect(shaper); o.start(t); o.stop(t + 1.8); lfo.start(t); lfo.stop(t + 1.8);
    });
    noise(t, 1.5, 0.7, { f: 1800, q: 1.4, f2: 3200, dest: shaper, a: 0.02 });
  },
  stinger() {
    const t = now();
    [55, 58.3, 82.4, 87.3, 116.5].forEach((f) => osc('sawtooth', f, t, 2.2, 0.08, master, 0.6));
    noise(t, 2, 0.2, { f: 400, f2: 2400, a: 1.2 });
  },
  whisper() {
    const t = now();
    for (let i = 0; i < 5; i++) noise(t + i * 0.18 + Math.random() * 0.1, 0.25, 0.08, { f: 2500 + Math.random() * 3000, q: 6, a: 0.06 });
  },
  creak() {
    const t = now();
    const o = osc('sawtooth', 70 + Math.random() * 40, t, 1.1, 0.05, master, 0.3);
    o?.frequency.linearRampToValueAtTime(140 + Math.random() * 60, t + 1);
  },
  heartbeat(k = 1) {
    const t = now();
    [0, 0.22].forEach((d, i) => {
      const o = osc('sine', i ? 55 : 62, t + d, 0.16, (i ? 0.55 : 0.8) * k);
      o?.frequency.exponentialRampToValueAtTime(38, t + d + 0.14);
    });
  },
  alarm() { const t = now(); for (let i = 0; i < 3; i++) { const o = osc('square', 700, t + i * 0.36, 0.3, 0.12, master, 0.01); o?.frequency.linearRampToValueAtTime(1100, t + i * 0.36 + 0.3); } },
  siren() {
    const t = now();
    for (let i = 0; i < 4; i++) { const o = osc('sawtooth', 600, t + i * 0.7, 0.68, 0.06, master, 0.05); o?.frequency.linearRampToValueAtTime(950, t + i * 0.7 + 0.35); o?.frequency.linearRampToValueAtTime(600, t + i * 0.7 + 0.68); }
  },
};

// ---------- ambience loops ----------
let amb = null;
export function startAmbience(kind) {
  stopAmbience();
  const c = ac(); if (!c) return;
  const out = c.createGain(); out.gain.value = 0; out.connect(master);
  out.gain.setTargetAtTime(1, c.currentTime, 1.5);
  const nodes = [];
  const state = { kind, out, nodes, bpm: 60, intensity: 0, timer: null, next: c.currentTime + 0.5, step: 0 };
  if (kind === 'horror') {
    // low detuned drone
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 260; lp.connect(out);
    [43.65, 44.1, 65.4].forEach((f) => { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; const g = c.createGain(); g.gain.value = 0.07; o.connect(g).connect(lp); o.start(); nodes.push(o); });
    const lfo = c.createOscillator(); lfo.frequency.value = 0.07; const lg = c.createGain(); lg.gain.value = 140; lfo.connect(lg).connect(lp.frequency); lfo.start(); nodes.push(lfo);
    // wind
    const s = c.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 500; bp.Q.value = 0.8;
    const wg = c.createGain(); wg.gain.value = 0.05;
    const wl = c.createOscillator(); wl.frequency.value = 0.11; const wlg = c.createGain(); wlg.gain.value = 300; wl.connect(wlg).connect(bp.frequency);
    s.connect(bp).connect(wg).connect(out); s.start(); wl.start(); nodes.push(s, wl);
  }
  if (kind === 'crime') {
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; lp.connect(out);
    state.lp = lp;
    const pad = c.createGain(); pad.gain.value = 0.035; pad.connect(lp);
    [73.4, 110, 146.8, 174.6].forEach((f) => { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = Math.random() * 12 - 6; o.connect(pad); o.start(); nodes.push(o); });
  }
  // scheduler for pulses (heartbeat / ostinato / clock)
  state.timer = setInterval(() => {
    const t = c.currentTime;
    while (state.next < t + 0.2) {
      const at = state.next;
      if (kind === 'horror') {
        const k = 0.35 + state.intensity * 0.65;
        [0, 0.2].forEach((d, i) => {
          const o = c.createOscillator(), g = c.createGain();
          o.frequency.setValueAtTime(i ? 52 : 60, at + d); o.frequency.exponentialRampToValueAtTime(36, at + d + 0.14);
          env(g, at + d, 0.006, (i ? 0.4 : 0.6) * k, 0.16);
          o.connect(g).connect(out); o.start(at + d); o.stop(at + d + 0.3);
        });
        state.next += 60 / state.bpm;
        if (Math.random() < 0.06) setTimeout(() => sfx.creak(), 300);
        if (Math.random() < 0.05) setTimeout(() => sfx.whisper(), 600);
      } else {
        // driving minor ostinato in 8ths + clock tick
        const seq = [36.7, 36.7, 43.65, 36.7, 41.2, 36.7, 49, 46.25];
        const f = seq[state.step % 8] * 2;
        const o = c.createOscillator(), g = c.createGain(), fl = c.createBiquadFilter();
        o.type = 'sawtooth'; o.frequency.value = f; fl.type = 'lowpass'; fl.frequency.value = 500 + state.intensity * 900;
        env(g, at, 0.005, 0.14 + state.intensity * 0.06, 0.18);
        o.connect(fl).connect(g).connect(out); o.start(at); o.stop(at + 0.3);
        if (state.step % 2 === 0) {
          const n = c.createBufferSource(); n.buffer = noiseBuf; const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 7000;
          const ng = c.createGain(); env(ng, at, 0.001, 0.05 + state.intensity * 0.04, 0.03);
          n.connect(hp).connect(ng).connect(out); n.start(at, Math.random()); n.stop(at + 0.06);
        }
        if (state.step % 16 === 0) {
          const k = c.createOscillator(), kg = c.createGain(); k.frequency.setValueAtTime(110, at); k.frequency.exponentialRampToValueAtTime(40, at + 0.2);
          env(kg, at, 0.003, 0.5, 0.25); k.connect(kg).connect(out); k.start(at); k.stop(at + 0.3);
        }
        state.step++;
        state.next += 60 / state.bpm / 2;
      }
    }
  }, 60);
  amb = state;
}
export function setIntensity(x) {
  if (!amb) return;
  amb.intensity = Math.max(0, Math.min(1, x));
  amb.bpm = amb.kind === 'horror' ? 58 + amb.intensity * 80 : 104 + amb.intensity * 44;
}
export function stopAmbience() {
  if (!amb) return;
  const a = amb; amb = null;
  clearInterval(a.timer);
  a.out.gain.setTargetAtTime(0, ctx.currentTime, 0.3);
  setTimeout(() => { a.nodes.forEach((n) => { try { n.stop(); } catch { /* ignore */ } }); a.out.disconnect(); }, 1500);
}

// ---------- streamed music (e.g. "The Milk Man Is Coming") with a muffle filter ----------
export function musicTrack(url) {
  const el = new Audio(url);
  el.loop = true; el.preload = 'auto'; el.crossOrigin = 'anonymous';
  let src, lp, gain, started = false;
  const wire = () => {
    const c = ac(); if (!c || src) return;
    src = c.createMediaElementSource(el);
    lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; lp.Q.value = 0.7;
    gain = c.createGain(); gain.gain.value = 0;
    src.connect(lp).connect(gain).connect(master);
  };
  return {
    play() { wire(); if (!started) { started = true; el.currentTime = 0; } el.play().catch(() => {}); },
    pause() { el.pause(); },
    stop() { el.pause(); started = false; if (gain) gain.gain.setTargetAtTime(0, ctx.currentTime, 0.05); },
    /** muffle 0 = clear, 1 = through-the-walls */
    set(volume, muffle = 0.5, ramp = 0.6) {
      wire(); if (!gain) return;
      const t = ctx.currentTime;
      gain.gain.setTargetAtTime(volume, t, ramp / 3);
      lp.frequency.setTargetAtTime(400 + Math.pow(1 - muffle, 2) * 17000, t, ramp / 3);
    },
    el,
  };
}
export const audioNow = () => (ctx ? ctx.currentTime : 0);
