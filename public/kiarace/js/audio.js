// Redline Heat — audio engine
// Granular engine playback driven by the RPM / grain tables stored in the supplied .gin recordings,
// plus synthesized sirens, impacts, skids, wind, nitrous, radio chatter and a procedural pursuit score.

const WORKLET_SRC = `
const BANKS = {};
function findGrain(b, pos){ // binary search grain containing sample pos
  const g=b.grains; let lo=0, hi=g.length-2;
  while(lo<hi){ const m=(lo+hi+1)>>1; if(g[m]<=pos) lo=m; else hi=m-1; }
  return lo;
}
function rpmToPos(b, rpm){
  const n=b.rpmPos.length-1; let f=(rpm-b.minRpm)/(b.maxRpm-b.minRpm)*n;
  if(f<0) f=0; if(f>n) f=n; const i=Math.min(n-1,Math.floor(f)), t=f-i;
  return b.rpmPos[i]*(1-t)+b.rpmPos[i+1]*t;
}
class Head{ constructor(){ this.b=null; this.g=0; this.p=0; this.end=0; this.fp=-1; this.fend=0; this.fn=0; } }
class EngineProc extends AudioWorkletProcessor{
  constructor(){ super(); this.rpm=1000; this.thr=0; this.vol=0; this.tvol=0; this.mix=0; this.a=null; this.d=null;
    this.ha=new Head(); this.hd=new Head(); this.lp=0; this.lpc=0.35; this.rate=1;
    this.port.onmessage=(e)=>{ const m=e.data;
      if(m.t==='bank'){ const b=m.b; b.gr=new Float32Array(b.grains.length-1);
        for(let j=0;j<b.grains.length-1;j++){ const c=(b.grains[j]+b.grains[j+1])*0.5; let best=0,bd=1e12;
          for(let i=0;i<b.rpmPos.length;i++){ const d=Math.abs(b.rpmPos[i]-c); if(d<bd){bd=d;best=i;} }
          b.gr[j]=b.minRpm+(b.maxRpm-b.minRpm)*best/(b.rpmPos.length-1); }
        BANKS[m.id]=b; }
      else if(m.t==='use'){ this.a=BANKS[m.a]||null; this.d=m.d?BANKS[m.d]||null:null; this.ha=new Head(); this.hd=new Head(); }
      else if(m.t==='p'){ this.rpm=m.rpm; this.thr=m.thr; this.tvol=m.vol; if(m.rate) this.rate=m.rate; }
    };
  }
  next(h,b,rpm){
    const r=Math.max(b.minRpm*0.6,Math.min(b.maxRpm*1.05,rpm));
    let g=findGrain(b,rpmToPos(b,Math.max(b.minRpm,Math.min(b.maxRpm,r))));
    const jit=(Math.random()*3|0)-1; g=Math.max(0,Math.min(b.grains.length-2,g+jit));
    if(h.b===b && h.p<h.end){ h.fp=h.p; h.fend=h.end; h.fn=64; } else if(h.b===b){ h.fp=h.p; h.fend=h.p+64; h.fn=64; }
    h.b=b; h.g=g; h.p=b.grains[g]; h.end=b.grains[g+1];
  }
  sample(h,b,rpm){
    if(h.b!==b || h.p>=h.end-1) this.next(h,b,rpm);
    const ratio=Math.max(0.45,Math.min(1.9,rpm/b.gr[h.g]))*(b.rate/sampleRate)*this.rate;
    const d=b.data; const i=h.p|0, t=h.p-i; let s=d[i]*(1-t)+d[i+1]*t;
    h.p+=ratio;
    if(h.fn>0){ const k=h.fn/64; const fi=h.fp|0; if(fi+1<d.length){ const ft=h.fp-fi; s=s*(1-k)+(d[fi]*(1-ft)+d[fi+1]*ft)*k; } h.fp+=ratio; h.fn--; }
    return s*b.gain;
  }
  process(inp,out){
    const o=out[0][0]; if(!o) return true;
    if(!this.a){ o.fill(0); return true; }
    const a=this.a, dd=this.d;
    for(let n=0;n<o.length;n++){
      this.vol+=(this.tvol-this.vol)*0.002; this.mix+=(this.thr-this.mix)*0.004;
      const sa=this.sample(this.ha,a,this.rpm);
      let sd;
      if(dd) sd=this.sample(this.hd,dd,this.rpm*1.0);
      else { this.lp+= (sa-this.lp)*this.lpc; sd=this.lp*0.8; }
      o[n]=(sa*(0.35+0.65*this.mix)+sd*(1-this.mix))*this.vol;
    }
    for(let c=1;c<out[0].length;c++) out[0][c].set(o);
    return true;
  }
}
registerProcessor('rh-engine', EngineProc);
`;

export class Audio {
  constructor() {
    this.ctx = null; this.ready = false; this.banks = {}; this.voices = []; this.vol = { master: 0.8, engine: 0.9, sfx: 0.8, siren: 0.7, music: 0.45 };
    this.radioVoice = true; this.meta = null; this.loadP = null;
  }
  async init(onProgress) {
    if (this.ctx) return this.loadP;
    const AC = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AC({ latencyHint: 'interactive' });
    const c = this.ctx;
    this.master = c.createGain(); this.master.gain.value = this.vol.master;
    this.comp = c.createDynamicsCompressor(); this.comp.threshold.value = -14; this.comp.ratio.value = 4;
    this.slowFilter = c.createBiquadFilter(); this.slowFilter.type = 'lowpass'; this.slowFilter.frequency.value = 20000;
    this.master.connect(this.slowFilter); this.slowFilter.connect(this.comp); this.comp.connect(c.destination);
    this.engineBus = c.createGain(); this.engineBus.gain.value = this.vol.engine; this.engineBus.connect(this.master);
    this.sfxBus = c.createGain(); this.sfxBus.gain.value = this.vol.sfx; this.sfxBus.connect(this.master);
    this.sirenBus = c.createGain(); this.sirenBus.gain.value = this.vol.siren; this.sirenBus.connect(this.master);
    this.musicBus = c.createGain(); this.musicBus.gain.value = this.vol.music; this.musicBus.connect(this.master);
    this.noiseBuf = this.makeNoise(2);
    this.loadP = this._load(onProgress);
    return this.loadP;
  }
  makeNoise(sec) {
    const c = this.ctx, b = c.createBuffer(1, c.sampleRate * sec, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b;
  }
  async _load(onProgress) {
    const c = this.ctx;
    let workletOK = false;
    try {
      const url = URL.createObjectURL(new Blob([WORKLET_SRC], { type: 'application/javascript' }));
      await c.audioWorklet.addModule(url); workletOK = true;
    } catch (e) { console.warn('AudioWorklet unavailable', e); }
    this.workletOK = workletOK;
    const meta = await (await fetch('audio/engines.json')).json(); this.meta = meta;
    const jobs = []; let done = 0, total = 0;
    const loadWav = async (file) => { const r = await fetch(file); const ab = await r.arrayBuffer(); return this.decodeWav(ab); };
    for (const k of Object.keys(meta)) {
      if (k.startsWith('_') || (this.only && !this.only.includes(k))) continue;
      for (const tag of ['acl', 'dcl']) {
        const m = meta[k][tag]; if (!m) continue; total++;
        jobs.push(loadWav(m.file).then(data => {
          let s = 0; for (let i = 0; i < data.length; i += 7) s += data[i] * data[i]; const rms = Math.sqrt(s / (data.length / 7));
          const b = { data, grains: m.grains, rpmPos: m.rpmPos, minRpm: m.minRpm, maxRpm: m.maxRpm, rate: m.rate, gain: 0.16 / Math.max(0.03, rms) };
          this.banks[k + '_' + tag] = b; done++; onProgress && onProgress(done / (total + 2));
        }));
      }
    }
    this.tranny = [];
    for (const f of meta._tranny) { total++; jobs.push(loadWav(f).then(d => { const ab = c.createBuffer(1, d.length, 44100); ab.getChannelData(0).set(d); this.tranny.push(ab); done++; onProgress && onProgress(done / (total + 2)); })); }
    await Promise.all(jobs);
    if (workletOK) {
      // upload banks once; worklet global scope shares them across processors
      const n = new AudioWorkletNode(c, 'rh-engine', { outputChannelCount: [1] });
      for (const id in this.banks) { const b = this.banks[id]; n.port.postMessage({ t: 'bank', id, b: { data: b.data, grains: b.grains, rpmPos: b.rpmPos, minRpm: b.minRpm, maxRpm: b.maxRpm, rate: b.rate, gain: b.gain } }); }
      this.uploader = n;
    }
    this.startLoops();
    this.ready = true;
  }
  decodeWav(ab) { // 16-bit mono PCM wav
    const dv = new DataView(ab); let o = 12, dataOff = 44, len = 0;
    while (o < dv.byteLength - 8) { const id = String.fromCharCode(dv.getUint8(o), dv.getUint8(o + 1), dv.getUint8(o + 2), dv.getUint8(o + 3)); const sz = dv.getUint32(o + 4, true); if (id === 'data') { dataOff = o + 8; len = sz; break; } o += 8 + sz; }
    const n = len >> 1, out = new Float32Array(n + 2); for (let i = 0; i < n; i++) out[i] = dv.getInt16(dataOff + i * 2, true) / 32768; return out;
  }
  // ---------- engine voices ----------
  createEngine(spatial) {
    const c = this.ctx; if (!c || !this.workletOK) return null;
    const node = new AudioWorkletNode(c, 'rh-engine', { outputChannelCount: [1] });
    const g = c.createGain(); g.gain.value = 1;
    let pan = null;
    if (spatial) { pan = c.createPanner(); pan.panningModel = 'equalpower'; pan.distanceModel = 'inverse'; pan.refDistance = 8; pan.rolloffFactor = 1.3; pan.maxDistance = 400; node.connect(g); g.connect(pan); pan.connect(this.engineBus); }
    else { node.connect(g); g.connect(this.engineBus); }
    const v = { node, g, pan, bank: null, set: (rpm, thr, vol, rate) => node.port.postMessage({ t: 'p', rpm, thr, vol, rate }),
      use: (id) => { if (v.bank === id) return; v.bank = id; const a = this.banks[id + '_acl'] ? id + '_acl' : 'traffic_acl'; const d = this.banks[id + '_dcl'] ? id + '_dcl' : null; node.port.postMessage({ t: 'use', a, d }); },
      pos: (x, y, z) => { if (pan) { const t = c.currentTime; pan.positionX.setTargetAtTime(x, t, 0.03); pan.positionY.setTargetAtTime(y, t, 0.03); pan.positionZ.setTargetAtTime(z, t, 0.03); } },
      kill: () => { node.disconnect(); g.disconnect(); pan && pan.disconnect(); } };
    return v;
  }
  bankRange(id) { const b = this.banks[id + '_acl'] || this.banks.traffic_acl; return b ? [b.minRpm, b.maxRpm] : [1000, 7000]; }
  listener(x, y, z, fx, fz) {
    const L = this.ctx && this.ctx.listener; if (!L) return; const t = this.ctx.currentTime;
    if (L.positionX) { L.positionX.setTargetAtTime(x, t, 0.02); L.positionY.setTargetAtTime(y, t, 0.02); L.positionZ.setTargetAtTime(z, t, 0.02); L.forwardX.setTargetAtTime(fx, t, 0.02); L.forwardY.setTargetAtTime(0, t, 0.02); L.forwardZ.setTargetAtTime(fz, t, 0.02); L.upX.value = 0; L.upY.value = 1; L.upZ.value = 0; }
    else { L.setPosition(x, y, z); L.setOrientation(fx, 0, fz, 0, 1, 0); }
  }
  // ---------- continuous loops: skid, wind, nitro, tranny, heli ----------
  loopNoise(filterType, freq, q, bus) {
    const c = this.ctx, s = c.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true;
    const f = c.createBiquadFilter(); f.type = filterType; f.frequency.value = freq; f.Q.value = q;
    const g = c.createGain(); g.gain.value = 0; s.connect(f); f.connect(g); g.connect(bus || this.sfxBus); s.start(); return { s, f, g };
  }
  startLoops() {
    const c = this.ctx;
    this.skid = this.loopNoise('bandpass', 900, 3.5);
    this.skid2 = this.loopNoise('bandpass', 1900, 6);
    this.wind = this.loopNoise('lowpass', 500, 0.7);
    this.nitro = this.loopNoise('highpass', 1800, 0.5);
    this.rumble = this.loopNoise('lowpass', 120, 1);
    this.heli = this.loopNoise('lowpass', 260, 2);
    this.heliLfo = c.createOscillator(); this.heliLfo.frequency.value = 17; const lg = c.createGain(); lg.gain.value = 0.5; this.heliLfo.connect(lg);
    this.heliAmp = c.createGain(); this.heliAmp.gain.value = 0.5; lg.connect(this.heliAmp.gain);
    this.heli.g.disconnect(); this.heli.g.connect(this.heliAmp); this.heliAmp.connect(this.sfxBus); this.heliLfo.start();
    if (this.tranny.length) {
      const s = c.createBufferSource(); s.buffer = this.tranny[0]; s.loop = true; const g = c.createGain(); g.gain.value = 0; s.connect(g); g.connect(this.engineBus); s.start(); this.trannyLoop = { s, g };
    }
    this.turbo = c.createOscillator(); this.turbo.type = 'sine'; this.turbo.frequency.value = 2000; this.turboG = c.createGain(); this.turboG.gain.value = 0; this.turbo.connect(this.turboG); this.turboG.connect(this.engineBus); this.turbo.start();
    // sirens pool
    this.sirens = [0, 1, 2].map(() => this.makeSiren());
    this.radioStatic = this.loopNoise('bandpass', 2500, 1.5);
  }
  makeSiren() {
    const c = this.ctx; const o1 = c.createOscillator(), o2 = c.createOscillator(); o1.type = 'sawtooth'; o2.type = 'square';
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1100; f.Q.value = 0.9;
    const g = c.createGain(); g.gain.value = 0; const pan = c.createPanner(); pan.panningModel = 'equalpower'; pan.refDistance = 12; pan.rolloffFactor = 1.1; pan.distanceModel = 'inverse';
    const g2 = c.createGain(); g2.gain.value = 0.35; o1.connect(f); o2.connect(g2); g2.connect(f); f.connect(g); g.connect(pan); pan.connect(this.sirenBus); o1.start(); o2.start();
    return { o1, o2, g, pan, phase: Math.random() * 10, mode: 0 };
  }
  updateSirens(list, dt, timeScale) { // list: [{x,y,z,vx,vz,mode}] sorted by distance, listener vel provided
    const t = this.ctx.currentTime;
    this.sirens.forEach((s, i) => {
      const e = list[i];
      if (!e) { s.g.gain.setTargetAtTime(0, t, 0.2); return; }
      s.phase += dt * timeScale;
      const wail = e.mode === 1 ? (0.5 + 0.5 * Math.sin(s.phase * 1.6)) : (0.5 + 0.5 * Math.sign(Math.sin(s.phase * 9)));
      const yelp = e.mode === 2 ? (s.phase * 3.2 % 1) : wail;
      const f = (650 + 700 * yelp) * (e.doppler || 1) * (0.6 + 0.4 * timeScale);
      s.o1.frequency.setTargetAtTime(f, t, 0.015); s.o2.frequency.setTargetAtTime(f * 1.005, t, 0.015);
      s.g.gain.setTargetAtTime(0.22, t, 0.1);
      s.pan.positionX.setTargetAtTime(e.x, t, 0.03); s.pan.positionY.setTargetAtTime(1, t, 0.03); s.pan.positionZ.setTargetAtTime(e.z, t, 0.03);
    });
  }
  setLoop(l, gain, freq, tc = 0.05) { if (!l) return; const t = this.ctx.currentTime; l.g.gain.setTargetAtTime(gain, t, tc); if (freq) l.f.frequency.setTargetAtTime(freq, t, tc); }
  setTranny(gain, rate) { if (!this.trannyLoop) return; const t = this.ctx.currentTime; this.trannyLoop.g.gain.setTargetAtTime(gain, t, 0.05); this.trannyLoop.s.playbackRate.setTargetAtTime(Math.max(0.2, rate), t, 0.05); }
  setTurbo(gain, f) { const t = this.ctx.currentTime; this.turboG.gain.setTargetAtTime(gain, t, 0.06); this.turbo.frequency.setTargetAtTime(f, t, 0.06); }
  setSlow(k) { if (!this.ctx) return; this.slowFilter.frequency.setTargetAtTime(k > 0.01 ? 20000 - 18500 * k : 20000, this.ctx.currentTime, 0.1); }
  setVolumes() { if (!this.ctx) return; this.master.gain.value = this.vol.master; this.engineBus.gain.value = this.vol.engine; this.sfxBus.gain.value = this.vol.sfx; this.sirenBus.gain.value = this.vol.siren; this.musicBus.gain.value = this.vol.music; }
  // ---------- one-shots ----------
  env(g, t, a, peak, d) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
  noiseHit(type, freq, q, peak, dur, bus, when = 0, pos) {
    const c = this.ctx; if (!c) return; const t = c.currentTime + when; const s = c.createBufferSource(); s.buffer = this.noiseBuf; s.playbackRate.value = 0.7 + Math.random() * 0.6;
    const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; const g = c.createGain(); this.env(g, t, 0.004, peak, dur);
    s.connect(f); f.connect(g); g.connect(this.spatial(pos, bus)); s.start(t, Math.random()); s.stop(t + dur + 0.1);
  }
  spatial(pos, bus) { if (!pos) return bus || this.sfxBus; const p = this.ctx.createPanner(); p.panningModel = 'equalpower'; p.refDistance = 10; p.rolloffFactor = 1.2; p.positionX.value = pos.x; p.positionY.value = pos.y || 0; p.positionZ.value = pos.z; p.connect(bus || this.sfxBus); return p; }
  tone(type, f0, f1, peak, dur, when = 0, bus, pos) {
    const c = this.ctx; if (!c) return; const t = c.currentTime + when; const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = c.createGain(); this.env(g, t, 0.005, peak, dur); o.connect(g); g.connect(this.spatial(pos, bus)); o.start(t); o.stop(t + dur + 0.05);
  }
  crash(intensity, pos) {
    if (!this.ctx) return; const k = Math.min(1, intensity);
    this.noiseHit('lowpass', 900 + 2000 * k, 0.8, 0.9 * k + 0.1, 0.25 + 0.5 * k, null, 0, pos);
    this.tone('sine', 120, 40, 0.8 * k, 0.3, 0, null, pos);
    for (let i = 0; i < 3; i++) this.tone('square', 300 + Math.random() * 900, 200 + Math.random() * 300, 0.06 * k, 0.15 + Math.random() * 0.4, Math.random() * 0.05, null, pos);
    if (k > 0.5) this.noiseHit('highpass', 5000, 1, 0.35 * k, 0.5, null, 0.03, pos); // glass
  }
  scrape(k) { this.noiseHit('bandpass', 3000 + Math.random() * 2000, 4, 0.25 * k, 0.12); }
  thud(pos) { this.tone('sine', 160, 50, 0.5, 0.18, 0, null, pos); this.noiseHit('lowpass', 700, 1, 0.3, 0.15, null, 0, pos); }
  shift(turbo) { this.noiseHit('lowpass', 400, 2, 0.35, 0.07); this.tone('triangle', 90, 60, 0.25, 0.08); if (turbo) this.noiseHit('highpass', 2500, 0.7, 0.28, 0.45, null, 0.02); }
  backfire() { this.noiseHit('lowpass', 600, 1, 0.6, 0.09); this.tone('sine', 80, 40, 0.4, 0.07); }
  pop() { this.noiseHit('lowpass', 1200, 0.7, 1, 0.12); this.noiseHit('highpass', 3000, 0.5, 0.4, 1.2, null, 0.05); }
  nitroStart() { this.noiseHit('bandpass', 1500, 0.6, 0.5, 0.6); }
  shutter() { this.tone('square', 2400, 2400, 0.12, 0.04); this.noiseHit('highpass', 6000, 1, 0.3, 0.08, null, 0.05); }
  horn() { this.tone('square', 392, 392, 0.12, 0.35); this.tone('square', 494, 494, 0.12, 0.35); }
  blip(f = 880, d = 0.06, v = 0.12) { this.tone('square', f, f, v, d, 0, this.sfxBus); }
  uiMove() { this.blip(660, 0.04, 0.06); }
  uiOk() { this.blip(880, 0.05, 0.08); this.blip(1320, 0.07, 0.08); }
  step(pos) { this.noiseHit('lowpass', 500 + Math.random() * 300, 1, 0.12, 0.05, null, 0, pos); }
  whoosh(up) { this.noiseHit('bandpass', up ? 400 : 2400, 0.8, 0.6, 0.7); const c = this.ctx; const t = c.currentTime; const o = c.createOscillator(); o.frequency.setValueAtTime(up ? 200 : 900, t); o.frequency.exponentialRampToValueAtTime(up ? 900 : 200, t + 0.6); const g = c.createGain(); this.env(g, t, 0.02, 0.15, 0.6); o.connect(g); g.connect(this.sfxBus); o.start(); o.stop(t + 0.7); }
  collapse(pos) { this.noiseHit('lowpass', 300, 1, 1, 2.5, null, 0, pos); for (let i = 0; i < 6; i++) { this.crash(0.6, pos); } this.tone('sine', 70, 25, 0.9, 1.8, 0.1, null, pos); }
  // ---------- combat ----------
  gun(type, pos) {
    if (!this.ctx) return; const near = !pos;
    if (type === 'shotgun') { this.noiseHit('lowpass', 1400, 0.7, 1, 0.32, null, 0, pos); this.tone('sine', 110, 38, 0.9, 0.22, 0, null, pos); this.noiseHit('highpass', 3500, 0.6, 0.45, 0.5, null, 0.02, pos); }
    else if (type === 'rifle') { this.noiseHit('bandpass', 2400, 0.7, 0.9, 0.13, null, 0, pos); this.tone('square', 160, 45, 0.55, 0.09, 0, null, pos); this.noiseHit('highpass', 5000, 0.5, 0.35, 0.35, null, 0.015, pos); }
    else if (type === 'smg') { this.noiseHit('bandpass', 2000, 0.9, 0.6, 0.07, null, 0, pos); this.tone('square', 190, 70, 0.32, 0.05, 0, null, pos); }
    else { this.noiseHit('bandpass', 1700, 0.8, 0.85, 0.11, null, 0, pos); this.tone('square', 150, 50, 0.45, 0.08, 0, null, pos); this.noiseHit('highpass', 4200, 0.6, 0.3, 0.28, null, 0.02, pos); }
    if (near) this.noiseHit('highpass', 7000, 0.7, 0.08, 0.04, null, 0.09); // casing tink
  }
  punch(pos) { this.noiseHit('lowpass', 900, 1.2, 0.55, 0.08, null, 0, pos); this.tone('sine', 140, 60, 0.45, 0.09, 0, null, pos); }
  whiff() { this.noiseHit('bandpass', 1200, 1.5, 0.12, 0.12); }
  reload() { this.tone('square', 1800, 1800, 0.05, 0.03); this.tone('square', 1200, 1200, 0.06, 0.04, 0.35); this.noiseHit('highpass', 3000, 2, 0.15, 0.05, null, 0.36); }
  dry() { this.tone('square', 2600, 2600, 0.06, 0.02); }
  ricochet(pos) { this.tone('sine', 3200 + Math.random() * 1500, 900, 0.06, 0.18, 0, null, pos); }
  bulletHit(pos) { this.noiseHit('highpass', 3000, 1, 0.18, 0.05, null, 0, pos); }
  boom(pos) { this.noiseHit('lowpass', 700, 0.7, 1, 1.4, null, 0, pos); this.tone('sine', 90, 25, 1, 1.1, 0, null, pos); this.noiseHit('lowpass', 2500, 0.5, 0.6, 0.4, null, 0, pos); this.noiseHit('highpass', 4000, 0.5, 0.3, 1.2, null, 0.1, pos); }
  radioBeep() { this.tone('sine', 1250, 1250, 0.09, 0.07); this.tone('sine', 1250, 1250, 0.09, 0.07, 0.11); }
  radioSay(text) {
    if (!this.ctx) return;
    this.radioBeep();
    const t = this.ctx.currentTime; this.radioStatic.g.gain.setValueAtTime(0.05 * this.vol.sfx, t); this.radioStatic.g.gain.setTargetAtTime(0, t + 2.4, 0.2);
    if (!this.radioVoice || !window.speechSynthesis) return;
    try { const u = new SpeechSynthesisUtterance(text); u.rate = 1.18; u.pitch = 0.75; u.volume = Math.min(1, 0.8 * this.vol.master); speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) { }
  }
  // ---------- procedural music + in-car radio ----------
  music(intensity) { // 0 off, 1 cruise, 2 pursuit
    if (!this.ctx) return; this.musicTarget = intensity; this._ensureSeq();
  }
  _ensureSeq() {
    if (this.musicTimer) return; this.mStep = 0; this.mNext = this.ctx.currentTime + 0.1; this.musicTimer = setInterval(() => this.musicTick(), 50);
    const c = this.ctx; // radio chain: slight car-speaker colour
    this.radioBus = c.createGain(); this.radioBus.gain.value = 0;
    const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 55; const sh = c.createBiquadFilter(); sh.type = 'peaking'; sh.frequency.value = 2600; sh.gain.value = 2.5; sh.Q.value = 0.8;
    this.radioBus.connect(hp); hp.connect(sh); sh.connect(this.musicBus);
    this.scoreBus = c.createGain(); this.scoreBus.gain.value = 1; this.scoreBus.connect(this.musicBus);
    this.crackle = this.loopNoise('highpass', 4200, 0.6, this.radioBus);
  }
  // station 0 = off. inCar: radio only audible in a vehicle
  radio(st, inCar, playing = true) {
    if (!this.ctx) return; this._ensureSeq();
    if (st !== this.radioSt) { this.radioSt = st; this.mStep = 0; this.mNext = this.ctx.currentTime + 0.12; if (st && inCar) this.tuneBlip(); this.seed = st * 977; }
    const SS = STATIONS[st - 1]; const pl = !!(SS && SS.playlist);
    const on = !!(st && inCar && !pl); const t = this.ctx.currentTime;
    if (on !== this.radioOn) { this.radioOn = on; this.mNext = t + 0.1; }
    this.mixSet(pl && playing, inCar);
    this.radioBus.gain.setTargetAtTime(on ? 0.9 : 0, t, 0.15); this.scoreBus.gain.setTargetAtTime(on || this.mixOn ? 0 : 1, t, 0.15);
    const S = STATIONS[st - 1]; this.crackle.g.gain.setTargetAtTime(on && S && S.vinyl ? 0.012 : 0, t, 0.2);
  }
  // ---------- your own music: a playlist that cycles and loops, in cars and on foot ----------
  unlockMix() { // call from a click so phones allow playback later
    if (this.mixEl) return; const el = this.mixEl = new window.Audio(); el.preload = 'auto'; el.muted = true; el.src = PLAYLIST[this.track || 0].f;
    el.addEventListener('ended', () => this.nextTrack(1)); el.addEventListener('error', () => { this.mixErr = (this.mixErr || 0) + 1; if (this.mixErr < PLAYLIST.length) setTimeout(() => this.nextTrack(1), 800); });
    el.addEventListener('playing', () => { this.mixErr = 0; });
    const p = el.play(); if (p && p.then) p.then(() => { if (!this.mixOn) el.pause(); }).catch(() => { });
  }
  mixSet(on, inCar) {
    if (!this.mixEl) this.unlockMix(); const el = this.mixEl;
    if (!this.mixNode && this.ctx) { try { this.mixNode = this.ctx.createMediaElementSource(el); this.mixGain = this.ctx.createGain(); this.mixGain.gain.value = 0; this.mixNode.connect(this.mixGain); this.mixGain.connect(this.musicBus); el.muted = false; } catch (e) { } }
    const want = on ? (inCar ? 1.7 : 1.15) : 0; const t = this.ctx.currentTime;
    if (this.mixGain && this.mixWant !== want) { this.mixWant = want; this.mixGain.gain.setTargetAtTime(want, t, on ? 0.35 : 0.12); }
    if (on && !this.mixOn) { this.mixOn = true; clearTimeout(this.mixTO); const p = el.play(); if (p && p.catch) p.catch(() => { }); if (this.onTrack) this.onTrack(this.track || 0, true); }
    else if (!on && this.mixOn) { this.mixOn = false; clearTimeout(this.mixTO); this.mixTO = setTimeout(() => { if (!this.mixOn) el.pause(); }, 400); }
  }
  nextTrack(d) {
    const n = PLAYLIST.length; this.track = ((this.track || 0) + d + n) % n; const el = this.mixEl; if (!el) return;
    el.src = PLAYLIST[this.track].f; if (this.mixOn) { const p = el.play(); if (p && p.catch) p.catch(() => { }); }
    if (this.onTrack) this.onTrack(this.track, false);
  }
  trackTitle() { return PLAYLIST[this.track || 0].t; }
  tuneBlip() { this.noiseHit('bandpass', 1800, 0.7, 0.18, 0.28, this.musicBus); this.tone('sine', 900, 1400, 0.05, 0.2, 0, this.musicBus); }
  musicTick() {
    const c = this.ctx; const S = this.radioOn ? STATIONS[this.radioSt - 1] : null; const lvl = this.musicTarget || 0;
    if (this.mixOn && !S) { this.mNext = c.currentTime + 0.05; return; }
    if (!S && !lvl) { this.mNext = c.currentTime + 0.05; return; }
    if (this.mNext < c.currentTime - 0.3) this.mNext = c.currentTime + 0.05; // tab was asleep: don't flood
    if (S) { const st = 60 / S.bpm / 4; while (this.mNext < c.currentTime + 0.2) { this.stationStep(S, this.mStep, this.mNext, st); this.mStep++; this.mNext += st; } return; }
    const bpm = lvl === 2 ? 138 : 104, st = 60 / bpm / 4; const bus = this.scoreBus;
    while (this.mNext < c.currentTime + 0.2) {
      const s = this.mStep % 64, t = this.mNext, bar = Math.floor(this.mStep / 16) % 4;
      const roots = lvl === 2 ? [41, 41, 44, 39] : [45, 41, 43, 40]; const root = roots[bar];
      if (s % 4 === 0) this._kick(t, 0.7, bus);
      if (s % 8 === 4) this._snare(t, 0.35, 1800, bus);
      if (s % 2 === 1 || lvl === 2) this._hat(t, s % 4 === 2 ? 0.12 : 0.06, false, bus);
      const pat = lvl === 2 ? [0, 0, 12, 0, 0, 10, 0, 7, 0, 0, 12, 0, 3, 0, 5, 7] : [0, -1, 0, 7, -1, 0, 10, -1, 0, -1, 0, 7, -1, 12, -1, 10];
      const nn = pat[s % 16]; if (nn >= 0) this._note(t, root - 12 + nn, st * 1.9, 'sawtooth', 0.16, lvl === 2 ? 1400 : 700, 6, bus, 150);
      if (s % 16 === 0) [0, 3, 7].forEach(iv => this._pad(t, root + 12 + iv, st * 16, 'triangle', 0.03, 4000, bus));
      this.mStep++; this.mNext += st;
    }
  }
  _rnd() { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; }
  stationStep(S, n, t0, st) {
    const bus = this.radioBus; const s = n % 16, bar = Math.floor(n / 16), sec = Math.floor(bar / 8) % 4;
    const t = t0 + (s % 2 ? S.swing * st : 0) + (S.humanize ? (Math.random() - 0.5) * 0.012 : 0);
    const [root, q] = S.prog[bar % S.prog.length]; const ch = CHORDS[q];
    const tones = []; for (let o = 0; o < 3; o++) for (const iv of ch) tones.push(root + iv + 12 * o);
    const intro = bar < 2, brk = bar % 16 >= 14; // intro bars & breakdown without drums
    const P = (str) => str[s] !== '.' ? str[s] : null;
    if (!intro && !brk) {
      const k = P(S.kick); if (k) this._kick(t, (k === 'X' ? 0.95 : 0.75) * S.kickV, bus, S.kickF);
      const sn = P(S.snare); if (sn) this._snare(t, (sn === 'X' ? 0.5 : 0.22) * S.snV, S.snF, bus, S.clap);
      const h = P(S.hat); if (h) this._hat(t, (h === 'o' ? 0.11 : 0.06) * S.hatV, h === 'o', bus);
    }
    if (!intro) { const b = S.bass[s]; if (b !== null && b !== undefined) this._note(t, root - 12 + b, st * S.bassLen, S.bassWave, 0.2 * S.bassV, S.bassCut, 4, bus, S.bassCut * 0.3); }
    if (s === 0 && S.padWave) tones.slice(0, ch.length).forEach((m, i) => this._pad(t, m + 12, st * 16, S.padWave, S.padV / ch.length, S.padCut, bus, i));
    if (S.stab && P(S.stab)) tones.slice(1, ch.length + 1).forEach(m => this._note(t, m + 12, st * 1.4, S.stabWave, 0.05, 2600, 1, bus, 900));
    if (S.arp && (sec % 2 === 1 || S.arpAlways)) { const a = S.arp[s]; if (a !== null) this._note(t, tones[a] + 12 + (S.arpOct || 0), st * 0.9, S.arpWave, 0.055, S.arpCut, 3, bus, S.arpCut * 0.4); }
    // lead: phrase generated per 2 bars from chord tones, seeded so it repeats like a hook
    if (S.lead && sec >= 1 && sec !== 3 && !brk) {
      if (s === 0 && bar % 2 === 0) { this.seed = S.leadSeed + (bar % 8) * 31; this.phrase = []; for (let i = 0; i < 32; i++) this.phrase.push(this._rnd() < S.leadDens ? Math.floor(this._rnd() * 5) : null); }
      const idx = (bar % 2) * 16 + s, a = this.phrase && this.phrase[idx];
      if (a !== null && a !== undefined) { const scale = S.scale; const m = root + 12 + scale[(a * 2 + (bar % 2)) % scale.length]; this._note(t, m + 12, st * (S.leadLen || 2), S.leadWave, 0.06, S.leadCut, 2, bus, S.leadCut * 0.5, 0.012, S.vib); }
    }
  }
  _out(bus) { return bus || this.musicBus; }
  _kick(t, v, bus, f0 = 150) { const c = this.ctx; const o = c.createOscillator(); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12); const g = c.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.28); o.connect(g); g.connect(this._out(bus)); o.start(t); o.stop(t + 0.3); }
  _snare(t, v, f, bus, clap) { const c = this.ctx; const reps = clap ? 3 : 1; for (let r = 0; r < reps; r++) { const tt = t + r * 0.011; const n = c.createBufferSource(); n.buffer = this.noiseBuf; const fl = c.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.value = f; fl.Q.value = 0.8; const g = c.createGain(); g.gain.setValueAtTime(v, tt); g.gain.exponentialRampToValueAtTime(0.001, tt + (clap ? 0.12 : 0.17)); n.connect(fl); fl.connect(g); g.connect(this._out(bus)); n.start(tt, Math.random()); n.stop(tt + 0.2); }
    if (!clap) { const o = c.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(140, t + 0.07); const g = c.createGain(); g.gain.setValueAtTime(v * 0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.09); o.connect(g); g.connect(this._out(bus)); o.start(t); o.stop(t + 0.1); } }
  _hat(t, v, open, bus) { const c = this.ctx; const n = c.createBufferSource(); n.buffer = this.noiseBuf; const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 7500; const g = c.createGain(); const d = open ? 0.22 : 0.045; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d); n.connect(f); f.connect(g); g.connect(this._out(bus)); n.start(t, Math.random()); n.stop(t + d + 0.02); }
  _note(t, midi, dur, wave, v, cut, q, bus, cutEnd, att = 0.004, vib) {
    const c = this.ctx; const o = c.createOscillator(); o.type = wave; o.frequency.value = 440 * Math.pow(2, (midi - 69) / 12);
    if (vib) { const l = c.createOscillator(); l.frequency.value = 5.5; const lg = c.createGain(); lg.gain.value = o.frequency.value * 0.006; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + dur + 0.05); }
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = q; f.frequency.setValueAtTime(cut, t); f.frequency.exponentialRampToValueAtTime(Math.max(80, cutEnd || cut * 0.3), t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + att); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(f); f.connect(g); g.connect(this._out(bus)); o.start(t); o.stop(t + dur + 0.05);
  }
  _pad(t, midi, dur, wave, v, cut, bus, det = 0) {
    const c = this.ctx; const o = c.createOscillator(); o.type = wave; o.frequency.value = 440 * Math.pow(2, (midi - 69) / 12); o.detune.value = (det % 2 ? 7 : -7);
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cut; const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + Math.min(0.6, dur * 0.2)); g.gain.linearRampToValueAtTime(0.0001, t + dur);
    o.connect(f); f.connect(g); g.connect(this._out(bus)); o.start(t); o.stop(t + dur + 0.05);
  }
}

const CHORDS = { m: [0, 3, 7], M: [0, 4, 7], m7: [0, 3, 7, 10], M7: [0, 4, 7, 11], d7: [0, 4, 7, 10], m9: [0, 3, 7, 10, 14], sus: [0, 5, 7] };
const _ = null;
// Original stations. Names, idents and music are made up for Port Calder.
export const PLAYLIST = [
  ['01-inspired-by-new-ep', 'Inspired by New EP'], ['02-dont-make-me-choose', "Don't Make Me Choose"], ['03-text-me-when-you-get-home', 'Text Me When You Get Home'], ['04-never-on-sundays', 'Never On Sundays'],
  ['05-only-after-midnight', 'Only After Midnight'], ['06-same-time-next-week', 'Same Time Next Week'], ['07-bad-idea-good-outfit', 'Bad Idea, Good Outfit'], ['08-door-unlocked', 'Door Unlocked'],
  ['09-don-t-post-that', "Don't Post That"], ['10-when-i-dont-have-to-try', "When I Don't Have to Try"], ['11-good-man-bad-habit', 'Good Man, Bad Habit'], ['12-i-m-fine-just-tired', "I'm Fine, Just Tired"],
  ['13-park-around-back', 'Park Around Back'], ['14-last-call-bad-judgement', 'Last Call, Bad Judgement'], ['15-go-dance-with-her', 'Go Dance with Her'], ['16-door-unlocked-house-remix', 'Door Unlocked (House Remix)'],
].map(([f, t]) => ({ f: 'music/' + f + '.mp3', t }));
export const STATIONS = [
  { name: 'REDLINE 99.9', tag: 'Your mix', playlist: true, idents: [] },
  { name: 'NEON DRIVE 88.1', tag: 'Synthwave after dark', bpm: 100, swing: 0,
    prog: [[45, 'm'], [41, 'M'], [43, 'M'], [40, 'm']],
    kick: 'X...x...X...x...', snare: '....X.......X...', hat: '..x...x...x...xo', kickV: 1, snV: 1, hatV: 1, snF: 1900,
    bass: [0, _, 12, 0, _, 0, 12, _, 0, _, 12, 0, _, 0, 12, 7], bassWave: 'sawtooth', bassLen: 1.6, bassCut: 900, bassV: 1,
    padWave: 'sawtooth', padV: 0.07, padCut: 1800,
    arp: [0, 1, 2, 3, 2, 1, 0, 1, 2, 3, 4, 3, 2, 1, 2, 3], arpWave: 'square', arpCut: 2400,
    lead: true, leadWave: 'sawtooth', leadCut: 2600, leadDens: 0.28, leadLen: 3, leadSeed: 811, vib: true, scale: [0, 2, 3, 5, 7, 8, 10, 12, 14, 15],
    idents: ['Neon Drive. Eighty-eight point one. Keep the lights low and the tank full.', 'You are cruising Neon Drive. Port Calder after midnight.'] },
  { name: 'PULSE 104.5', tag: 'Club cuts, no brakes', bpm: 128, swing: 0,
    prog: [[38, 'm7'], [38, 'm7'], [41, 'M7'], [36, 'd7']],
    kick: 'X...X...X...X...', snare: '....x.......x...', clap: true, hat: '..o...o...o...o.', kickV: 1.05, snV: 1.3, hatV: 1.2, snF: 1500, kickF: 130,
    bass: [_, _, 0, _, _, _, 0, _, _, _, 0, _, _, _, 12, _], bassWave: 'sawtooth', bassLen: 1.4, bassCut: 1300, bassV: 1.1,
    stab: '...x.....x....x.', stabWave: 'sawtooth',
    arp: [0, 2, 4, 2, 1, 3, 5, 3, 0, 2, 4, 2, 1, 3, 5, 6], arpWave: 'triangle', arpCut: 5000, arpOct: 12,
    lead: false, scale: [0, 2, 3, 5, 7, 9, 10],
    idents: ['Pulse one-oh-four five. Turn it up, Port Calder.', 'Non-stop on the Pulse. Hands up if you are not driving.'] },
  { name: 'CORNER STORE 96.3', tag: 'Boom bap from the block', bpm: 88, swing: 0.16, humanize: true, vinyl: true,
    prog: [[43, 'm7'], [43, 'm7'], [39, 'M7'], [38, 'd7']],
    kick: 'X......x..X.....', snare: '....X.......X..x', hat: 'x.x.x.x.x.x.x.xo', kickV: 1.1, snV: 1.1, hatV: 0.9, snF: 1300, kickF: 120,
    bass: [0, _, _, _, _, _, _, 0, _, _, 3, _, _, _, 5, _], bassWave: 'sine', bassLen: 3.5, bassCut: 600, bassV: 1.8,
    stab: 'x.....x...x.....', stabWave: 'triangle',
    lead: true, leadWave: 'triangle', leadCut: 1800, leadDens: 0.18, leadLen: 2, leadSeed: 3301, scale: [0, 3, 5, 7, 10, 12, 15],
    idents: ['Corner Store ninety-six three. Stay humble, stay rolling.', 'Corner Store radio. The block is listening.'] },
  { name: 'LATE HOURS 101.9', tag: 'Lo-fi jazz for empty streets', bpm: 74, swing: 0.2, humanize: true, vinyl: true,
    prog: [[50, 'm9'], [43, 'd7'], [48, 'M7'], [45, 'm7']],
    kick: 'x.........x.....', snare: '....x.......x...', hat: 'x..xx..xx..xx..x', kickV: 0.8, snV: 0.7, hatV: 0.6, snF: 2600,
    bass: [0, _, _, _, 7, _, _, _, 12, _, _, _, 7, _, 5, _], bassWave: 'triangle', bassLen: 3.6, bassCut: 500, bassV: 1.6,
    padWave: 'sine', padV: 0.13, padCut: 1200,
    lead: true, leadWave: 'sine', leadCut: 3000, leadDens: 0.2, leadLen: 3, leadSeed: 4242, vib: true, scale: [0, 2, 3, 5, 7, 9, 10, 12],
    idents: ['Late Hours, one-oh-one nine. It is quiet out there. Keep it that way.', 'This is Late Hours. Slow tunes for fast nights.'] },
];
