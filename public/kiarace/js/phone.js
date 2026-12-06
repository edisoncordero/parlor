// Kia Quiz Race — phone client: join, drive with Redline Heat's engine, answer at every checkpoint.
import * as THREE from 'three';
import { World } from './world.js?v=22';
import { CARS, Vehicle, collideStatic, setEnv } from './cars.js?v=22';
import { buildCarMesh as buildModel, liteCarGeos } from './carmodels.js?v=22';
import { TIMES, makeSky, Post, Particles, Skids, ReflectionProbe } from './fx.js?v=22';
import { Audio } from './audio.js?v=22';
import { Music } from './music.js';
import { loadAssets, ASSETS, CITY_ASSETS } from './assets.js?v=22';
import { progressAt, GATE_R } from './route.js';
import { ROSTER, EMOJIS, PAINTS, hex, fmtT, ordinal, esc } from './common.js';

const $ = (s) => document.querySelector(s);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wrap = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
const isTouch = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;
// Every car gets the same engine and grip so the quiz, not the garage, decides the race.
const EQUAL = { top: 255, t100: 5.0, hand: 0.86, mass: 1450 };

// ---------- identity & join form ----------
const qs = new URLSearchParams(location.search);
const saved = (() => { try { return JSON.parse(localStorage.getItem('kiarace') || '{}'); } catch { return {}; } })();
const me = {
  pid: saved.pid || (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2)).replace(/-/g, '').slice(0, 20),
  name: saved.name || '', emoji: saved.emoji || EMOJIS[Math.floor(Math.random() * EMOJIS.length)],
  car: saved.car || ROSTER[Math.floor(Math.random() * ROSTER.length)].id, color: saved.color ?? PAINTS[Math.floor(Math.random() * 4)],
  code: (qs.get('c') || saved.code || '').toUpperCase(),
};
const persist = () => localStorage.setItem('kiarace', JSON.stringify(me));
persist();

$('#jCode').value = me.code; $('#jName').value = me.name;
function buildForm() {
  $('#jEmoji').innerHTML = EMOJIS.map(e => `<button type="button" data-e="${e}" class="${e === me.emoji ? 'on' : ''}">${e}</button>`).join('');
  $('#jCar').innerHTML = ROSTER.map(c => `<button type="button" data-c="${c.id}" class="${c.id === me.car ? 'on' : ''}"><b>${esc(c.short)}</b><span>${esc(c.cls)}</span></button>`).join('');
  $('#jPaint').innerHTML = PAINTS.map(p => `<button type="button" data-p="${p}" style="background:${hex(p)}" class="${p === me.color ? 'on' : ''}" aria-label="paint ${hex(p)}"></button>`).join('');
  $('#jEmoji').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; me.emoji = b.dataset.e; buildForm(); };
  $('#jCar').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; me.car = b.dataset.c; buildForm(); };
  $('#jPaint').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; me.color = +b.dataset.p; buildForm(); };
}
buildForm();
$('#jGo').onclick = () => {
  me.code = $('#jCode').value.trim().toUpperCase(); me.name = $('#jName').value.trim();
  if (!me.code) return ($('#joinErr').textContent = 'Enter the race code shown on the TV.');
  if (!me.name) return ($('#joinErr').textContent = 'Enter your name.');
  game.music.setMode('lobby'); // start the music inside the tap, or the browser blocks it
  persist(); $('#joinErr').textContent = ''; $('#jGo').disabled = true; $('#jGo').textContent = 'Joining…';
  game.join().finally(() => { $('#jGo').disabled = false; $('#jGo').textContent = 'Join race'; });
};

// ---------- game ----------
class Game {
  constructor() {
    this.canvas = $('#gl');
    this.r = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: false, powerPreference: 'high-performance' });
    this.r.setPixelRatio(Math.min(devicePixelRatio, isTouch ? 1.5 : 2));
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(62, 1, 0.4, 2600);
    this.post = new Post(this.r); this.post.setMSAA(isTouch ? 0 : 4);
    this.audio = new Audio(); this.keys = new Set(); this.stick = null;
    this.music = new Music({ volume: 0.7 });
    const mUI = () => { const on = this.music.on; $('#wMusic').hidden = !this.music.list('lobby').length && !this.music.list('race').length; $('#wMusic').textContent = on ? '♪ Music on' : '♪ Music off'; $('#hMusic').classList.toggle('off', !on); const t = this.music.playing && this.music.title; $('#wSong').textContent = t ? '♪ ' + t : ''; };
    this.music.onChange(mUI); this.music.el.addEventListener('playing', mUI); this.music.el.addEventListener('pause', mUI);
    $('#wMusic').onclick = () => this.music.toggle(); $('#hMusic').onclick = (e) => { e.stopPropagation(); this.music.toggle(); };
    // phones often create the audio context outside a tap; wake it on the next touch
    addEventListener('pointerdown', () => { const c = this.audio.ctx; if (c && c.state === 'suspended' && !document.hidden) c.resume(); }, true);
    this.ghosts = new Map(); this.players = new Map(); this.snaps = [];
    this.state = 'form'; this.race = null; this.offset = 0; this.cp = 0; this.atGate = false; this.finished = false; this.question = null;
    this.camYaw = 0; this.t = 0; this.posT = 0; this.dyn = 1; this.ftAvg = 1 / 60; this.dynT = 2; this.prog = 0; this.lastPlace = 0;
    addEventListener('resize', () => this.resize()); this.resize();
    this.bindInput();
    this.socket = io('/kiarace', { transports: ['websocket', 'polling'] });
    this.socket.on('connect', () => { if (this.joined) this.join(true); });
    this.socket.on('lobby', (m) => this.onLobby(m));
    this.socket.on('start', (m) => this.onStart(m));
    this.socket.on('snap', (m) => this.onSnap(m));
    this.socket.on('question', (q) => this.showQuestion(q));
    this.socket.on('results', (m) => this.onResults(m));
    this.socket.on('music', (t) => this.music.setTracks(t));
    this.socket.on('rematch', (m) => this.onRematch(m));
    this.socket.on('kicked', () => { this.joined = false; this.toScreen('form'); $('#joinErr').textContent = 'The host removed you from this race.'; });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) this.wake(); if (this.audio.ctx) document.hidden ? this.audio.ctx.suspend() : this.audio.ctx.resume(); document.hidden ? this.music.el.pause() : this.music.play(); });
    if (me.code && saved.joined === me.code && me.name) this.join(); // came back after a reload: rejoin straight away
  }
  resize() { const w = innerWidth, h = innerHeight; this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); const pr = this.r.getPixelRatio(); this.post.scale = this.dyn; this.post.setSize(w * pr, h * pr); }
  serverNow() { return Date.now() + this.offset; }
  async wake() { try { if ('wakeLock' in navigator && !document.hidden) { this.lock = await navigator.wakeLock.request('screen'); } } catch { } }

  // ----- networking -----
  join(re = false) {
    return new Promise((res) => {
      const t0 = Date.now();
      this.socket.emit('p:join', { code: me.code, pid: me.pid, name: me.name, car: me.car, emoji: me.emoji, color: me.color }, (a) => {
        if (!a || a.error) { if (!re) { this.toScreen('form'); $('#joinErr').textContent = a ? a.error : 'Could not reach the race server.'; saved.joined = null; localStorage.setItem('kiarace', JSON.stringify({ ...me, joined: null })); } return res(); }
        const rtt = Date.now() - t0; this.offset = a.now + rtt / 2 - Date.now();
        localStorage.setItem('kiarace', JSON.stringify({ ...me, joined: me.code }));
        this.joined = true; this.race = a.race; this.mine = a.me; this.cp = a.me.cp;
        if (a.me.grid) this.myGrid = a.me.grid;
        if (a.race.state === 'racing' && (a.me.x || a.me.z)) this.resume = { x: a.me.x, z: a.me.z, yaw: a.me.yaw, prog: a.me.prog }; // rejoining mid-race
        if (a.me.finishedAt) this.finished = true;
        this.onLobby({ race: a.race, players: a.players });
        if (!re) this.enter(); else if (this.car && (a.race.state === 'racing') && Math.hypot(this.car.x - a.me.x, this.car.z - a.me.z) > 400) this.car.reset(a.me.x, a.me.z, a.me.yaw);
        res();
      });
    });
  }
  async enter() {
    this.toScreen('wait'); this.wake();
    $('#wTitle').textContent = 'Loading the city'; $('#wSub').textContent = 'First load takes a few seconds.';
    // audio must start from the tap that joined
    this.audio.only = [CARS[me.car].snd];
    const audioP = this.audio.init((p) => { }).catch(e => console.warn('audio', e));
    if (!this.world) await this.boot();
    await this.ensureCar();
    await audioP; if (this.audio.ctx) { this.audio.musicBus.gain.value = 0.6; this.music.attach(this.audio.ctx, this.audio.musicBus); }
    if (this.audio.ready && !this.pVoice) { this.pVoice = this.audio.createEngine(false); this.pVoice && this.pVoice.use(CARS[me.car].snd); }
    this.placeForState();
    if (this.race) this.onLobby({ race: this.race, players: [...this.players.values()] }); // refresh the waiting text now that loading is done
  }
  onLobby({ race, players }) {
    const prevState = this.race && this.race.state; if (!race.route && this.race) race.route = this.race.route; this.race = race;
    this.players = new Map(players.map(p => [p.id, p]));
    const p = this.players.get(me.pid); if (p) this.cp = Math.max(this.cp, p.cp);
    if (this.state === 'wait' && race.state === 'lobby') {
      $('#wTitle').textContent = `You're in, ${me.emoji} ${me.name}!`;
      $('#wSub').textContent = `${players.length} driver${players.length === 1 ? '' : 's'} on the grid. Watch the TV, the race starts soon.`;
      $('#wEdit').hidden = false;
    }
    if (race.state === 'racing' && prevState !== 'racing' && this.state === 'wait') this.placeForState();
    if (race.route && (!this.route || this.route.seed !== race.route.seed)) this.buildRoute(race.route);
  }
  onStart({ startAt, now, grids }) {
    this.offset = now - Date.now(); this.race.startAt = startAt; this.race.state = 'countdown';
    const g = grids[me.pid]; this.myGrid = g; this.resume = null; if (g && this.car) this.car.reset(g.x, g.z, g.yaw);
    this.clearGhosts();
    this.cp = 0; this.finished = false; this.atGate = false; this.prog = 0; this.toScreen('drive');
  }
  onSnap({ t, s }) {
    this.snaps.push({ t, s }); if (this.snaps.length > 30) this.snaps.shift();
    const mine = s.find(r => r[0] === me.pid); if (mine) { this.place = mine[7]; this.total = s.length; }
  }
  onRematch({ race }) { this.race = race; this.buildRoute(race.route); this.cp = 0; this.finished = false; this.atGate = false; this.closeQuiz(); this.toScreen('wait'); this.placeForState(); this.onLobby({ race, players: [...this.players.values()] }); }

  // ----- screens -----
  toScreen(s) {
    this.state = s;
    $('#join').hidden = s !== 'form'; $('#wait').hidden = s !== 'wait'; $('#results').hidden = s !== 'results';
    $('#hud').hidden = s !== 'drive'; $('#touch').hidden = s !== 'drive' || !isTouch || !$('#quiz').hidden;
    this.music.setMode(s === 'drive' ? 'race' : s === 'form' ? (this.music.mode || null) : 'lobby'); // waiting and results: lobby songs; racing: race songs
    if (s !== 'drive') this.closeQuiz();
  }
  placeForState() {
    if (!this.car || !this.race) return;
    const st = this.race.state;
    if (st === 'lobby') { const [x, z] = this.route ? this.route.pts[0] : [0, 0]; const [bx, bz] = this.route ? this.route.pts[1] : [0, 10]; this.car.reset(x, z, Math.atan2(bx - x, bz - z)); this.toScreen('wait'); }
    else if (st === 'countdown' || st === 'racing') {
      const p = this.resume || this.myGrid; if (p) this.car.reset(p.x, p.z, p.yaw);
      this.prog = this.resume ? this.resume.prog || 0 : 0; this.toScreen('drive');
    } else if (st === 'done') this.toScreen('results');
  }

  // ----- world -----
  async boot() {
    const S = this.scene;
    this.sky = makeSky(S); this.probe = new ReflectionProbe(this.r, S, isTouch ? 64 : 128); this.probe.every = 3;
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1); S.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xffffff, 1); S.add(this.sun); S.add(this.sun.target);
    S.fog = new THREE.FogExp2(0x141824, 0.0016);
    this.headL = new THREE.SpotLight(0xfff0d8, 0, 90, 0.5, 0.5, 1.3); S.add(this.headL); S.add(this.headL.target);
    await loadAssets((p) => { $('#bar i').style.width = (p * 90) + '%'; }, [...CITY_ASSETS, me.car]);
    this.world = new World(S, isTouch ? 'med' : 'high');
    this.sparks = new Particles(S, 300, { additive: true }); this.smoke = new Particles(S, 300, { additive: false }); this.skids = new Skids(S, 1500);
    this.applyNight();
    this.gates = []; this.routeObj = new THREE.Group(); S.add(this.routeObj);
    this.arrow = this.makeArrow(); S.add(this.arrow);
    if (this.race) this.buildRoute(this.race.route);
    $('#bar i').style.width = '100%';
    this.last = performance.now(); requestAnimationFrame((t) => this.frame(t));
  }
  applyNight() {
    const T = TIMES.night; const sd = new THREE.Vector3(...T.sun).normalize(); this.sunDir = sd;
    const U = this.sky.material.uniforms; U.top.value.set(...T.skyTop); U.hor.value.set(...T.skyHor); U.sunDir.value.copy(sd); U.sunCol.value.setHex(T.sunCol); U.night.value = 1;
    this.sun.color.setHex(T.sunCol); this.sun.intensity = T.sunI; this.hemi.color.setHex(T.hemiTop); this.hemi.groundColor.setHex(T.hemiBot); this.hemi.intensity = T.hemiI * 1.2;
    this.scene.fog.color.setHex(T.fog); this.scene.fog.density = T.fogD * 0.75;
    this.post.mat.uniforms.uGrade.value = T.grade; this.post.mat.uniforms.uExpo.value = T.exposure; this.post.mat.uniforms.uBloom.value = 0.9;
    this.world.setNight(1);
    const pm = new THREE.PMREMGenerator(this.r); const es = new THREE.Scene(); const sk = this.sky.clone(); sk.material = this.sky.material; es.add(sk);
    const env = pm.fromScene(es, 0.02).texture; this.scene.environment = this.probe.texture; setEnv(this.probe.texture); pm.dispose();
    if (this.world.bldMat) { this.world.bldMat.envMap = env; this.world.bldMat.envMapIntensity = 0.9; this.world.bldMat.needsUpdate = true; }
  }
  async ensureCar() {
    if (!ASSETS.cars[me.car]) { $('#wTitle').textContent = 'Loading your car'; await loadAssets(null, [me.car]); }
    if (this.car && this.car.def.body === me.car && this.car.color === me.color) return;
    const keep = this.car ? { x: this.car.x, z: this.car.z, yaw: this.car.yaw } : null;
    if (this.car) this.scene.remove(this.car.mesh.group);
    const def = { ...CARS[me.car], ...EQUAL };
    this.car = new Vehicle(def, { color: me.color, fancy: !isTouch, kind: 'player', underglow: me.color });
    this.car.color = me.color; this.scene.add(this.car.mesh.group);
    this.car.onShift = () => { if (this.audio.ready) this.audio.shift(def.turbo); };
    if (keep) this.car.reset(keep.x, keep.z, keep.yaw);
    if (this.pVoice) this.pVoice.use(def.snd);
  }
  // route ribbon, gates and finish
  buildRoute(route) {
    if (!this.world || !route) { this.route = route; return; }
    this.route = route; const G = this.routeObj; while (G.children.length) G.remove(G.children[0]); this.gates = [];
    // glowing chevrons painted down the middle of the route
    const chevTex = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 64; const x = c.getContext('2d'); x.strokeStyle = '#fff'; x.lineWidth = 12; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); x.moveTo(8, 50); x.lineTo(32, 18); x.lineTo(56, 50); x.stroke(); const t = new THREE.CanvasTexture(c); return t; })();
    const chevMat = new THREE.MeshBasicMaterial({ map: chevTex, color: 0x5ff3ff, transparent: true, opacity: 0.85, toneMapped: false, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    const pts = route.pts; let n = 0; const spots = [];
    for (let k = 0; k < pts.length - 1; k++) { const [ax, az] = pts[k], [bx, bz] = pts[k + 1]; const L = Math.hypot(bx - ax, bz - az); for (let d = 14; d < L - 10; d += 10) spots.push([ax + (bx - ax) * d / L, az + (bz - az) * d / L, Math.atan2(bx - ax, bz - az), k]); }
    const chev = new THREE.InstancedMesh(new THREE.PlaneGeometry(4.4, 4.4), chevMat, spots.length); const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    for (const [x, z, yaw] of spots) { e.set(-Math.PI / 2, 0, yaw + Math.PI, 'YXZ'); q.setFromEuler(e); m4.compose(new THREE.Vector3(x, 0.08, z), q, new THREE.Vector3(1, 1, 1)); chev.setMatrixAt(n++, m4); }
    chev.renderOrder = 2; G.add(chev); this.chevSpots = spots; this.chev = chev;
    // big glowing turn signs on the far side of every corner, facing the driver coming in
    const signTex = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'); x.fillStyle = 'rgba(5,6,10,.75)'; x.fillRect(0, 0, 256, 128); x.strokeStyle = '#19e6ff'; x.lineWidth = 6; x.strokeRect(3, 3, 250, 122); x.fillStyle = '#fff'; x.shadowColor = '#19e6ff'; x.shadowBlur = 18; for (const o of [0, 70, 140]) { x.beginPath(); x.moveTo(40 + o, 24); x.lineTo(86 + o, 64); x.lineTo(40 + o, 104); x.lineTo(62 + o, 104); x.lineTo(108 + o, 64); x.lineTo(62 + o, 24); x.closePath(); x.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
    const signMat = new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide, fog: false, toneMapped: false, transparent: true });
    for (let j = 1; j < pts.length - 1; j++) {
      const [ax, az] = pts[j - 1], [bx, bz] = pts[j], [cx, cz] = pts[j + 1];
      const d1x = Math.sign(bx - ax), d1z = Math.sign(bz - az), d2x = Math.sign(cx - bx), d2z = Math.sign(cz - bz);
      const cross = d1x * d2z - d1z * d2x; if (!cross) continue; // straight on
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(9, 4.5), signMat);
      sign.position.set(bx + d1x * 13, 5.5, bz + d1z * 13); sign.rotation.y = Math.atan2(-d1x, -d1z);
      if (cross < 0) sign.scale.x = -1; // texture points right; mirror it for a left turn
      G.add(sign);
    }
    // gates: checkpoints are arches across the intersection, the finish is a gold arch
    route.cps.forEach((ni, i) => {
      const [x, z] = pts[ni]; const [px, pz] = pts[ni - 1]; const yaw = Math.atan2(x - px, z - pz); const fin = i === route.cps.length - 1;
      const g = this.makeGate(fin ? 'FINISH' : 'CP ' + (i + 1), fin); g.position.set(x, 0, z); g.rotation.y = yaw; G.add(g); this.gates.push(g);
    });
    this.updateGates();
  }
  makeGate(label, fin) {
    const g = new THREE.Group(); const W = 24, H = 8.5;
    const mat = new THREE.MeshBasicMaterial({ color: fin ? 0xffc23a : 0xff2bd6, fog: false, toneMapped: false });
    const box = (w, h, d, x, y) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, 0); g.add(m); };
    box(0.7, H, 0.7, -W / 2, H / 2); box(0.7, H, 0.7, W / 2, H / 2); box(W + 0.7, 0.7, 0.7, 0, H);
    const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d');
    x.fillStyle = fin ? '#140c00' : '#12001a'; x.fillRect(0, 0, 512, 128); x.font = '900 italic 78px Orbitron, Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.shadowColor = fin ? '#ffc23a' : '#ff2bd6'; x.shadowBlur = 24; x.fillText(label, 256, 68);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(9, 2.25), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), side: THREE.DoubleSide, fog: false })); sign.position.set(0, H + 1.6, 0); g.add(sign);
    // light curtain you drive into, and a tall beam you can see from blocks away
    const curtain = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ color: fin ? 0xffc23a : 0xff2bd6, transparent: true, opacity: 0.16, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); curtain.position.y = H / 2; g.add(curtain);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 260, 16, 1, true), new THREE.MeshBasicMaterial({ color: fin ? 0xffc23a : 0xff2bd6, transparent: true, opacity: 0.12, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); beam.position.y = 130; g.add(beam);
    g.userData = { mat, curtain, beam, fin };
    return g;
  }
  updateGates() {
    const n = this.race ? this.race.cpCount : 0;
    this.gates.forEach((g, i) => {
      const { mat, curtain, beam, fin } = g.userData;
      const done = i < this.cp, next = i === this.cp || (fin && this.cp >= n);
      const col = fin ? 0xffc23a : done ? 0x5cff6a : next ? 0xff2bd6 : 0x7a2a8a;
      mat.color.setHex(col); curtain.material.color.setHex(col); beam.material.color.setHex(col);
      curtain.visible = !done; beam.visible = next; g.visible = done ? i >= this.cp - 1 : true;
    });
  }
  makeArrow() {
    const s = new THREE.Shape(); s.moveTo(0, 1.4); s.lineTo(1, 0); s.lineTo(0.38, 0); s.lineTo(0.38, -1); s.lineTo(-0.38, -1); s.lineTo(-0.38, 0); s.lineTo(-1, 0); s.closePath();
    const m = new THREE.Mesh(new THREE.ShapeGeometry(s), new THREE.MeshBasicMaterial({ color: 0x19e6ff, transparent: true, opacity: 0.9, depthTest: false, fog: false, side: THREE.DoubleSide }));
    m.geometry.rotateX(Math.PI / 2); m.geometry.scale(1.4, 1, 1.4); m.renderOrder = 10; return m; // shape tip (+y) -> +z, which rotation.y aims at the target
  }

  // ----- ghosts -----
  // Up to 29 other cars. Only the nearest few get the full model (about 25 draw calls each); the rest share
  // one instanced body, cabin and underglow (3 draw calls in all), and cars far away show only on the minimap.
  // No ghost casts a shadow. This keeps a full 30-car grid cheap enough for phones.
  ghostFor(id) {
    let gh = this.ghosts.get(id); if (gh) return gh;
    const p = this.players.get(id); if (!p) return null;
    const tag = this.tagSprite(p); tag.visible = false; this.scene.add(tag);
    gh = { id, p, full: null, tag, wheel: 0, isFull: false }; this.ghosts.set(id, gh); return gh;
  }
  fullModel(gh) {
    if (gh.full) return gh.full;
    const mesh = buildModel(gh.p.car, { color: gh.p.color, underglow: gh.p.color });
    mesh.group.traverse(o => { o.castShadow = false; o.receiveShadow = false; });
    mesh.headMat.emissiveIntensity = 3; mesh.tailMat.emissiveIntensity = 1.4;
    mesh.group.visible = false; this.scene.add(mesh.group); return (gh.full = mesh);
  }
  clearGhosts() {
    for (const gh of this.ghosts.values()) { this.scene.remove(gh.tag); gh.tag.material.map.dispose(); gh.tag.material.dispose(); if (gh.full) this.scene.remove(gh.full.group); }
    this.ghosts.clear(); if (this.lite) for (const k of ['body', 'cab', 'glow', 'tail']) this.lite[k].count = 0;
  }
  buildLite() {
    const N = 32, { body, cab, m } = liteCarGeos('sti');
    const mk = (geo, mat) => { const im = new THREE.InstancedMesh(geo, mat, N); im.count = 0; im.frustumCulled = false; im.castShadow = false; this.scene.add(im); return im; };
    const glowGeo = new THREE.PlaneGeometry(m.W + 1.2, m.L + 1); glowGeo.rotateX(-Math.PI / 2); glowGeo.translate(0, 0.05, 0);
    const tailGeo = new THREE.BoxGeometry(m.W * 0.8, 0.12, 0.08); tailGeo.translate(0, m.tailH, -m.L / 2 + 0.02);
    this.lite = {
      body: mk(body, new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.55, roughness: 0.3 })),
      cab: mk(cab, new THREE.MeshStandardMaterial({ color: 0x07090d, metalness: 0.7, roughness: 0.15 })),
      glow: mk(glowGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false })),
      tail: mk(tailGeo, new THREE.MeshBasicMaterial({ color: 0xff2a1a })),
      mat: new THREE.Matrix4(), q: new THREE.Quaternion(), v: new THREE.Vector3(), one: new THREE.Vector3(1, 1, 1), up: new THREE.Vector3(0, 1, 0), col: new THREE.Color(),
    };
    for (const k of ['body', 'glow']) { this.lite[k].setColorAt(0, this.lite.col); }
  }
  tagSprite(p) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d');
    x.fillStyle = 'rgba(5,6,10,.7)'; x.beginPath(); if (x.roundRect) x.roundRect(4, 8, 248, 48, 24); else x.rect(4, 8, 248, 48); x.fill(); x.strokeStyle = hex(p.color); x.lineWidth = 3; x.stroke();
    x.font = '32px system-ui'; x.textBaseline = 'middle'; x.fillText(p.emoji, 14, 33); x.font = '700 26px Rajdhani, Arial'; x.fillStyle = '#fff'; x.fillText(p.name.slice(0, 12), 58, 34);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: true, fog: false, transparent: true })); s.scale.set(3, 0.75, 1); return s;
  }
  updateGhosts(dt) {
    const S = this.snaps; if (S.length < 1 || !this.world) return;
    if (!this.lite) this.buildLite();
    const rt = this.serverNow() - 160; let a = S[0], b = S[S.length - 1];
    for (let i = S.length - 1; i > 0; i--) if (S[i - 1].t <= rt) { a = S[i - 1]; b = S[i]; break; }
    const f = b.t > a.t ? clamp((rt - a.t) / (b.t - a.t), 0, 1.2) : 1;
    const A = new Map(a.s.map(r => [r[0], r])); const list = [];
    const cx = this.car ? this.car.x : 0, cz = this.car ? this.car.z : 0;
    for (const r of b.s) {
      const id = r[0]; if (id === me.pid) continue; const ra = A.get(id) || r;
      const gh = this.ghostFor(id); if (!gh) continue;
      gh.x = ra[1] + (r[1] - ra[1]) * f; gh.z = ra[2] + (r[2] - ra[2]) * f; gh.yaw = ra[3] + wrap(r[3] - ra[3]) * f; gh.sp = r[4];
      gh.d = Math.hypot(gh.x - cx, gh.z - cz); gh.seen = true; list.push(gh);
    }
    // nearest first; a car that is already full detail gets a little slack so it doesn't flicker between the two
    list.sort((p, q) => (p.d - (p.isFull ? 20 : 0)) - (q.d - (q.isFull ? 20 : 0)));
    const L = this.lite, FULL_N = isTouch ? 5 : 8, FULL_R = 120, LITE_R = 420, TAG_R = 260;
    let nFull = 0, nLite = 0, built = 0, nTag = 0; // name tags only on the 8 nearest, so a packed grid stays readable
    for (const gh of list) {
      let full = nFull < FULL_N && gh.d < FULL_R + (gh.isFull ? 20 : 0);
      if (full && !gh.full) { if (built++ > 0) full = false; else this.fullModel(gh); } // build at most one new model per frame
      gh.isFull = full;
      if (full) {
        nFull++; const g = gh.full.group; g.visible = true; g.position.set(gh.x, 0, gh.z); g.rotation.y = gh.yaw;
        gh.wheel += gh.sp * dt / 0.33; for (const w of gh.full.wheels) w.spin.rotation.x = gh.wheel;
      } else {
        if (gh.full) gh.full.group.visible = false;
        if (gh.d < LITE_R) {
          L.v.set(gh.x, 0, gh.z); L.q.setFromAxisAngle(L.up, gh.yaw); L.mat.compose(L.v, L.q, L.one);
          for (const k of ['body', 'cab', 'glow', 'tail']) L[k].setMatrixAt(nLite, L.mat);
          L.col.setHex(gh.p.color); L.body.setColorAt(nLite, L.col); L.glow.setColorAt(nLite, L.col); nLite++;
        }
      }
      gh.tag.visible = gh.d < TAG_R && nTag++ < 8; if (gh.tag.visible) gh.tag.position.set(gh.x, 2.6, gh.z);
    }
    for (const gh of this.ghosts.values()) { if (!gh.seen) { gh.tag.visible = false; if (gh.full) gh.full.group.visible = false; gh.isFull = false; } gh.seen = false; }
    for (const k of ['body', 'cab', 'glow', 'tail']) { L[k].count = nLite; L[k].instanceMatrix.needsUpdate = true; }
    L.body.instanceColor.needsUpdate = true; L.glow.instanceColor.needsUpdate = true;
    this.ghostStats = { full: nFull, lite: nLite };
  }

  // ----- input -----
  bindInput() {
    addEventListener('keydown', (e) => { this.keys.add(e.code); if (e.code === 'KeyR') this.resetToRoute(); });
    addEventListener('keyup', (e) => this.keys.delete(e.code)); addEventListener('blur', () => this.keys.clear());
    for (const b of document.querySelectorAll('#touch .tb')) {
      const k = b.dataset.k; const down = (e) => { e.preventDefault(); b.classList.add('down'); try { b.setPointerCapture(e.pointerId); } catch { } this.keys.add('t-' + k); if (k === 'rst') this.resetToRoute(); };
      const up = () => { b.classList.remove('down'); this.keys.delete('t-' + k); };
      b.addEventListener('pointerdown', down); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up);
    }
    const stick = $('#stick'), knob = $('#knob'); let sid = null, cx = 0;
    const mv = (e) => { if (e.pointerId !== sid) return; const dx = clamp((e.clientX - cx) / 55, -1, 1); this.stick = dx; knob.style.transform = `translateX(${dx * 50}px)`; };
    const end = (e) => { if (e.pointerId !== sid) return; sid = null; this.stick = null; knob.style.transform = ''; };
    stick.addEventListener('pointerdown', (e) => { e.preventDefault(); sid = e.pointerId; try { stick.setPointerCapture(sid); } catch { } const r = stick.getBoundingClientRect(); cx = r.left + r.width / 2; mv(e); });
    stick.addEventListener('pointermove', mv); stick.addEventListener('pointerup', end); stick.addEventListener('pointercancel', end);
    document.addEventListener('touchmove', (e) => { if (this.state === 'drive' && !(e.target.closest && e.target.closest('#quiz'))) e.preventDefault(); }, { passive: false });
    document.addEventListener('gesturestart', (e) => e.preventDefault());
    $('#wEdit').onclick = () => { this.toScreen('form'); $('#jGo').textContent = 'Save'; $('#jGo').onclick = async () => { me.name = $('#jName').value.trim() || me.name; persist(); this.socket.emit('p:update', { name: me.name, car: me.car, emoji: me.emoji, color: me.color }); this.toScreen('wait'); this.audio.only = [CARS[me.car].snd]; await this.ensureCar(); this.clearGhosts(); }; };
  }
  readInput() {
    const K = this.keys, has = (...c) => c.some(k => K.has(k));
    let st = (has('KeyD', 'ArrowRight') ? 1 : 0) - (has('KeyA', 'ArrowLeft') ? 1 : 0);
    if (this.stick != null) { const x = this.stick; st = Math.abs(x) < 0.06 ? 0 : Math.sign(x) * Math.pow(Math.abs(x), 1.4); }
    return { thr: has('KeyW', 'ArrowUp', 't-gas') ? 1 : 0, brk: has('KeyS', 'ArrowDown', 't-brk') ? 1 : 0, steer: st, hb: has('Space') ? 1 : 0, nos: has('ShiftLeft', 'ShiftRight', 'KeyN', 't-nos') ? 1 : 0 };
  }
  resetToRoute() {
    if (this.state !== 'drive' || this.atGate || !this.route || !this.car) return;
    const P = this.route.pts; const k = Math.min(Math.floor(this.prog), P.length - 2); const [ax, az] = P[k], [bx, bz] = P[k + 1];
    const t = this.prog - k, x = ax + (bx - ax) * t, z = az + (bz - az) * t; this.car.reset(x, z, Math.atan2(bx - ax, bz - az)); this.toast('Back on the route', '#19e6ff');
  }

  // ----- quiz -----
  showQuestion(q) {
    this.question = q; this.atGate = true; const box = $('#qChoices');
    $('#qCp').textContent = `CHECKPOINT ${q.cp + 1} / ${q.of}`; $('#qCat').textContent = q.cat || ''; $('#qText').textContent = q.text;
    box.innerHTML = q.choices.map((c, i) => `<button type="button" data-i="${i}"><i>${'ABCDEF'[i]}</i><span>${esc(c)}</span></button>`).join('');
    $('#qMsg').textContent = q.attempts ? `Try #${q.attempts + 1}. Same question, the choices moved.` : '';
    this.answering = false;
    box.onclick = (e) => { const b = e.target.closest('button'); if (!b || b.disabled) return; this.answer(+b.dataset.i, b); };
    $('#quiz').hidden = false; this.quizControls(true); this.lockBar(q.lockUntil);
  }
  /** While a question is open the driving buttons are hidden and let go, so no tap can land on them. */
  quizControls(open) {
    if (open) { for (const k of [...this.keys]) if (k.startsWith('t-')) this.keys.delete(k); this.stick = null; document.querySelectorAll('#touch .down').forEach(b => b.classList.remove('down')); $('#knob').style.transform = ''; }
    $('#touch').hidden = open || this.state !== 'drive' || !isTouch;
  }
  setChoices(on) { document.querySelectorAll('#qChoices button').forEach(b => b.disabled = !on); }
  lockBar(until) {
    const btns = [...document.querySelectorAll('#qChoices button')]; const total = 3000; const tok = this.lockTok = (this.lockTok || 0) + 1;
    until = Math.min(until || 0, this.serverNow() + total); // a bad clock estimate can never lock the buttons for longer than that
    const tick = () => { if (tok !== this.lockTok) return; const left = until - this.serverNow(); const on = left > 0; btns.forEach(b => b.disabled = on); $('#qLock i').style.width = on ? (left / total * 100) + '%' : '0%'; if (on) requestAnimationFrame(tick); };
    tick();
  }
  answer(i, btn) {
    const q = this.question; if (!q || this.answering) return; this.answering = true; this.lockTok = (this.lockTok || 0) + 1; this.setChoices(false);
    // a reply can get lost when the phone's connection blips: never leave the buttons dead, give them back after a few seconds
    this.socket.timeout(5000).emit('p:answer', { cp: q.cp, choice: i }, (err, a) => {
      if (q !== this.question) return; this.answering = false;
      if (err || !a) { this.setChoices(true); $('#qMsg').innerHTML = '<span style="color:var(--amber,#ffb020)">Connection hiccup.</span> Tap your answer again.'; return; }
      if (a.error) {
        if (a.lockUntil) return this.lockBar(a.lockUntil);
        // the server has no open question for us (e.g. after a reconnect): ask for it again instead of leaving the buttons dead
        $('#qMsg').textContent = 'Reloading the question...'; return this.reAsk();
      }
      this.answering = true;
      if (!a.correct) {
        btn.classList.add('bad'); this.buzz([60, 40, 60, 40, 120]); if (this.audio.ready) this.audio.tone('square', 220, 140, 0.15, 0.25);
        const where = a.back ? 'checkpoint ' + a.back : 'the start';
        $('#qMsg').innerHTML = `<span style="color:var(--red)">Wrong.</span> Back to ${where}. Drive back in for another try.`;
        setTimeout(() => this.respawn(a.respawn, where), 1500); return;
      }
      btn.classList.add('good'); this.buzz(40); if (this.audio.ready) this.audio.uiOk();
      $('#qMsg').innerHTML = a.explain ? `<span style="color:var(--lime)">Correct.</span> ${esc(a.explain)}` : '<span style="color:var(--lime)">Correct!</span>';
      this.cp = a.cp; this.updateGates();
      setTimeout(() => {
        this.closeQuiz(); this.atGate = false;
        this.car.nitro = Math.min(1, this.car.nitro + a.boost);
        this.toast(a.tier === 'PERFECT' ? 'PERFECT · FULL NITRO' : a.tier === 'CORRECT' ? 'CORRECT · +NITRO' : 'GATE OPEN', a.tier === 'PERFECT' ? '#19e6ff' : '#b6ff2e');
        if (this.audio.ready && a.boost >= 0.6) this.audio.nitroStart();
      }, a.explain ? 1600 : 700);
    });
  }
  closeQuiz() { $('#quiz').hidden = true; this.question = null; this.answering = false; this.lockTok = (this.lockTok || 0) + 1; this.quizControls(false); }
  reAsk() {
    const q = this.question; this.sendPos(true);
    this.socket.timeout(5000).emit('p:gate', { cp: this.cp }, (err, a) => {
      if (q !== this.question) return; // a fresh question already arrived
      if (err || !a || a.error) { this.closeQuiz(); this.atGate = false; this.toast(err ? 'Connection hiccup, drive through the checkpoint again' : a.error, '#ff3b4e'); }
    });
  }
  respawn(r, where) {
    this.closeQuiz(); this.atGate = false; if (!r || !this.car) return;
    this.car.reset(r.x, r.z, r.yaw); this.car.vF = 0; this.prog = r.prog; this.camSnap = true; this.sendPos(true);
    const f = $('#flash'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on');
    this.toast('BACK TO ' + where.toUpperCase(), '#ff3b4e');
  }
  buzz(p) { try { navigator.vibrate && navigator.vibrate(p); } catch { } }
  toast(text, col = '#fff') { const t = $('#toast'); t.textContent = text; t.style.color = '#fff'; t.style.textShadow = `0 0 8px ${col},0 0 22px ${col}`; t.classList.add('on'); clearTimeout(this.toastT); this.toastT = setTimeout(() => t.classList.remove('on'), 1600); }

  // ----- results -----
  onResults({ race, results }) {
    this.race = race; if (!results) return; this.closeQuiz(); this.atGate = false;
    const mine = results.players.find(p => p.id === me.pid) || null;
    $('#rTitle').textContent = mine ? (mine.finished ? `${ordinal(mine.place)} place` : 'Race over') : 'Race over';
    $('#rMine').innerHTML = mine ? `<div style="font-size:22px;font-weight:700">${esc(me.emoji)} ${esc(me.name)}</div><div>${mine.finished ? 'Time ' + fmtT(mine.timeMs) : `Cleared ${mine.cleared} of ${results.cpCount} checkpoints`} · ${mine.results.filter(r => r.attempts === 1).length} of ${mine.results.length} right first try</div>` : '';
    const Q = new Map(results.questions.map(q => [q.qid, q]));
    $('#rCard').innerHTML = mine && mine.results.length ? mine.results.map(r => { const q = Q.get(r.qid) || {}; const tag = r.attempts === 1 ? '<span class="tag ok">First try</span>' : r.attempts === 2 ? '<span class="tag meh">2 tries</span>' : `<span class="tag no">${r.attempts} tries</span>`; return `<tr><td>${r.cp + 1}</td><td>${esc(q.q)}<div style="color:var(--lime);font-size:14px">Answer: ${esc(q.answer)}</div></td><td style="text-align:right">${tag}</td></tr>`; }).join('') : '<tr><td>No checkpoints answered.</td></tr>';
    $('#rStand').innerHTML = results.players.map(p => `<tr class="${p.id === me.pid ? 'me' : ''}"><td>${p.place}</td><td>${esc(p.emoji)} ${esc(p.name)}</td><td style="text-align:right">${p.finished ? fmtT(p.timeMs) : `${p.cleared}/${results.cpCount} CP`}</td></tr>`).join('');
    this.toScreen('results');
  }

  // ----- frame -----
  frame(now) {
    requestAnimationFrame((t) => this.frame(t));
    const dtR = Math.min(0.05, (now - this.last) / 1000); this.last = now; this.t += dtR;
    if (!this.car) { this.r.render(this.scene, this.cam); return; }
    const c = this.car, st = this.race ? this.race.state : 'lobby'; const sNow = this.serverNow();
    const canDrive = this.state === 'drive' && st === 'racing' && !this.atGate && !this.finished;
    // Holding the car (waiting, countdown, at a gate, finished) used to press the brake, and the brake at a
    // standstill is reverse, so the car crept backwards. Now it only brakes while still rolling forward, then parks.
    if (canDrive) {
      const inp = this.readInput();
      // braking to a stop, then reversing only if the brake is still held half a second later
      if (inp.brk && inp.thr <= 0 && c.vF <= 0.6) { this.revT = (this.revT || 0) + dtR; if (this.revT < 0.5) inp.brk = 0; } else this.revT = 0;
      c.input = inp;
    } else {
      c.input = { thr: 0, brk: c.vF > 0.6 ? 1 : 0, steer: 0, hb: 0, nos: 0 };
      const k = Math.exp(-dtR * (this.atGate || this.finished ? 5 : 8)); c.vx *= k; c.vz *= k; c.w *= k;
      if (c.speed < 1) { c.vx = c.vz = c.w = 0; }
    }
    const h = 1 / 120; let acc = dtR; while (acc > 1e-6) { const d = Math.min(h, acc); c.update(d, this.world); collideStatic(c, this.world, (v, imp) => this.onHit(imp)); acc -= d; }
    c.sync(dtR, 1);
    this.world.updateLOD(dtR, c.x, c.z, isTouch ? 'med' : 'high');
    if (this.state === 'drive') this.race_(dtR, sNow, st);
    this.updateGhosts(dtR);
    this.fx(dtR);
    this.camera(dtR, st);
    this.audioUpdate();
    this.dynRes(dtR);
    const U = this.post.mat.uniforms; U.uTime.value = this.t; const blurT = this.state === 'drive' ? clamp((c.speed - 40) / 60, 0, 1) * 0.06 + (c.nitroOn ? 0.035 : 0) : 0; U.uBlur.value += (blurT - U.uBlur.value) * Math.min(1, dtR * 4);
    this.sky.position.copy(this.cam.position); this.sky.material.uniforms.time.value = this.t;
    this.probe.update(c, c.mesh.group);
    this.post.render(this.scene, this.cam);
  }
  race_(dt, sNow, st) {
    const c = this.car, R = this.route, n = this.race.cpCount;
    // countdown
    const big = $('#big');
    if (st === 'countdown' || (st === 'racing' && sNow - this.race.startAt < 900)) {
      const left = (this.race.startAt - sNow) / 1000; const txt = left > 0 ? String(Math.ceil(left)) : 'GO!';
      if (big.textContent !== txt) { big.textContent = txt; if (this.audio.ready) this.audio.blip(left > 0 ? 660 : 1320, 0.15, 0.2); this.buzz(left > 0 ? 30 : 120); }
      big.style.opacity = 1; big.className = left > 0 ? 'neon' : 'neon-c';
    } else big.style.opacity = 0;
    if (st !== 'racing' || !R) return;
    // progress, gates, finish
    const maxPt = R.cps[Math.min(this.cp, R.cps.length - 1)];
    this.prog = progressAt(R, c.x, c.z, this.prog, maxPt);
    if (!this.finished && !this.atGate) {
      const [gx, gz] = R.pts[maxPt]; const d = Math.hypot(c.x - gx, c.z - gz);
      if (d < GATE_R) {
        if (this.cp < n) { this.atGate = true; this.buzz(80); this.sendPos(true); this.socket.timeout(5000).emit('p:gate', { cp: this.cp }, (err, a) => { if (this.question) return; if (err || (a && a.error)) { this.atGate = false; this.toast(err ? 'Connection hiccup, drive through again' : a.error, '#ff3b4e'); } }); }
        else { this.finished = true; this.sendPos(true); this.socket.emit('p:finish', {}, (a) => { if (!a || a.error) { this.finished = false; return; } $('#big').textContent = ordinal(a.place); $('#big').style.opacity = 1; this.toast('FINISHED · ' + fmtT(a.timeMs), '#ffc23a'); if (this.audio.ready) this.audio.uiOk(); }); }
      }
    }
    this.posT -= dt; if (this.posT <= 0) this.sendPos();
    // HUD
    const place = this.place || 1, tot = this.total || this.players.size || 1;
    $('#pos').innerHTML = `${place}<small>/${tot}</small>`;
    $('#cpTxt').textContent = this.finished ? 'FINISHED' : this.cp >= n ? 'FINAL SPRINT · FINISH' : `CHECKPOINT ${this.cp + 1} / ${n}`;
    $('#timer').textContent = fmtT(Math.max(0, sNow - this.race.startAt));
    $('#spd').textContent = Math.round(c.speed * 3.6); $('#nos i').style.width = (c.nitro * 100) + '%';
    const [gx, gz] = R.pts[maxPt]; const gd = Math.hypot(c.x - gx, c.z - gz);
    $('#hint').textContent = this.atGate ? '' : gd < 120 ? (this.cp >= n ? 'Finish line ahead!' : 'Checkpoint ahead: get ready to answer') : '';
    this.minimap();
    // guide arrow: points at the next corner, and swings to the road after it as you reach the corner
    let tgt = Math.min(Math.floor(this.prog) + 1, maxPt);
    if (tgt < maxPt && Math.hypot(c.x - R.pts[tgt][0], c.z - R.pts[tgt][1]) < 28) tgt++;
    const [tx, tz] = R.pts[tgt];
    this.turnHud(maxPt, n);
    const a = this.arrow; a.visible = !this.atGate && !this.finished; a.position.set(c.x, 3.4 + Math.sin(this.t * 4) * 0.12, c.z); a.rotation.y = Math.atan2(tx - c.x, tz - c.z);
    a.material.color.setHex(this.cp >= n ? 0xffc23a : 0x19e6ff);
    if (this.chev) this.chev.material.opacity = 0.4 + 0.25 * Math.sin(this.t * 3);
  }
  // NFS-style call-out under the checkpoint counter: next turn and distance, or the gate straight ahead, or wrong way
  turnHud(maxPt, n) {
    const el = $('#turn'), R = this.route, P = R.pts, c = this.car;
    if (this.atGate || this.finished) { el.hidden = true; return; }
    const k = Math.min(Math.floor(this.prog), P.length - 2);
    const dir = (i) => [Math.sign(P[i + 1][0] - P[i][0]), Math.sign(P[i + 1][1] - P[i][1])];
    // wrong way: moving against the route
    const [rx, rz] = dir(k); const along = c.vx * rx + c.vz * rz;
    let cls = '', rot = 0, txt;
    let dist = Math.hypot(P[k + 1][0] - c.x, P[k + 1][1] - c.z), j = k + 1;
    for (; j < maxPt; j++) { const [ax, az] = dir(j - 1), [bx, bz] = dir(j); const cross = ax * bz - az * bx; if (cross) { rot = cross > 0 ? 90 : -90; break; } dist += Math.hypot(P[j + 1][0] - P[j][0], P[j + 1][1] - P[j][1]); }
    if (along < -3 && c.speed > 3) { cls = 'bad'; rot = 180; txt = 'WRONG WAY'; }
    else if (rot) txt = `TURN ${rot > 0 ? 'RIGHT' : 'LEFT'} · ${Math.round(dist)} m`;
    else txt = `${this.cp >= n ? 'FINISH' : 'CHECKPOINT ' + (this.cp + 1)} · ${Math.round(dist)} m`;
    if (!cls && rot && dist < 45) cls = 'now';
    el.hidden = false; el.className = cls;
    if (el.dataset.t !== txt) { el.dataset.t = txt; $('#turnTxt').textContent = txt; }
    $('#turnArrow').style.transform = `rotate(${rot}deg)`;
  }
  sendPos(force) { const c = this.car; this.posT = 0.1; this.socket.volatile.emit('p:pos', [Math.round(c.x * 10) / 10, Math.round(c.z * 10) / 10, Math.round(c.yaw * 100) / 100, Math.round(c.speed)]); if (force) this.socket.emit('p:pos', [c.x, c.z, c.yaw, c.speed]); }
  onHit(imp) { if (imp > 4) { this.buzz(Math.min(80, imp * 4)); if (this.audio.ready) this.audio.crash(Math.min(1, imp / 25)); const c = this.car; for (let i = 0; i < Math.min(30, imp * 2); i++) this.sparks.emit(c.x, 0.6, c.z, (Math.random() - 0.5) * 12, Math.random() * 6, (Math.random() - 0.5) * 12, 0.3 + Math.random() * 0.4, 0.16, 0.04, 1, 1, 0.75, 0.3, 1.2, 16); } }
  fx(dt) {
    const c = this.car; const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), rx = -fz, rz = fx;
    if (c.slip > 4 && c.speed > 4) { for (const s of [-1, 1]) { const ox = c.x - fx * 1.3 + rx * s * 0.8, oz = c.z - fz * 1.3 + rz * s * 0.8; this.skids.add('p' + s, ox, oz, rx, rz); if (Math.random() < 0.3) this.smoke.emit(ox, 0.3, oz, c.vx * 0.2, 0.8, c.vz * 0.2, 1.4, 0.8, 4, 0.3, 0.8, 0.8, 0.85, 1.1); } }
    else { this.skids.lift('p-1'); this.skids.lift('p1'); }
    if (c.nitroOn && Math.random() < 0.7) this.sparks.emit(c.x - fx * 2.6, 0.45, c.z - fz * 2.6, c.vx * 0.8 - fx * 5, 0.3, c.vz * 0.8 - fz * 5, 0.12, 0.6, 0.2, 0.3, 0.6, 1, 1, 3);
    this.sparks.update(dt); this.smoke.update(dt);
  }
  camera(dt, st) {
    const c = this.car, cam = this.cam;
    if (this.state !== 'drive') { // showroom orbit around your car while you wait
      const a = this.t * 0.25; cam.position.set(c.x + Math.sin(a) * 7.5, 2.4, c.z + Math.cos(a) * 7.5); cam.lookAt(c.x, 0.8, c.z); cam.fov = 50; cam.updateProjectionMatrix(); return;
    }
    const vyaw = c.speed > 6 ? Math.atan2(c.vx, c.vz) : c.yaw; const blend = c.vF < -2 ? c.yaw : (Math.abs(wrap(vyaw - c.yaw)) < 1.3 ? c.yaw + wrap(vyaw - c.yaw) * 0.45 : c.yaw);
    this.camYaw += wrap(blend - this.camYaw) * Math.min(1, dt * 4.5);
    const fx = Math.sin(this.camYaw), fz = Math.cos(this.camYaw), sp = c.speed;
    const tgt = new THREE.Vector3(c.x - fx * (7.2 + sp * 0.02), 2.5, c.z - fz * (7.2 + sp * 0.02)); const look = new THREE.Vector3(c.x + fx * 4, 1.4, c.z + fz * 4);
    for (let k = 1; k <= 6; k++) { const t = k / 6; const x = look.x + (tgt.x - look.x) * t, z = look.z + (tgt.z - look.z) * t; if (this.world.solidAt(x, z, 0.3)) { const tb = (k - 1) / 6; tgt.x = look.x + (tgt.x - look.x) * tb; tgt.z = look.z + (tgt.z - look.z) * tb; break; } }
    if (this.camSnap) { this.camSnap = false; this.camYaw = c.yaw; cam.position.copy(tgt); } else cam.position.lerp(tgt, 1 - Math.exp(-dt * 14));
    let fov = 60 + Math.min(26, sp * 0.24) + (c.nitroOn ? 7 : 0);
    if (cam.aspect < 1.45) { const hf = 2 * Math.atan(Math.tan(fov * Math.PI / 360) * 1.45); fov = Math.min(96, 2 * Math.atan(Math.tan(hf / 2) / cam.aspect) * 180 / Math.PI); }
    cam.lookAt(look); cam.fov += (fov - cam.fov) * Math.min(1, dt * 4); cam.updateProjectionMatrix();
    this.headL.intensity = 260; this.headL.position.set(c.x + Math.sin(c.yaw) * 2, 0.9, c.z + Math.cos(c.yaw) * 2); this.headL.target.position.set(c.x + Math.sin(c.yaw) * 30, 0, c.z + Math.cos(c.yaw) * 30);
    if (this.audio.ctx) this.audio.listener(cam.position.x, cam.position.y, cam.position.z, fx, fz);
  }
  audioUpdate() {
    const A = this.audio; if (!A.ready || !this.pVoice) return; const c = this.car;
    const driving = this.state === 'drive';
    const [lo, hi] = A.bankRange(c.def.snd); this.pVoice.set(lo + (hi - lo) * c.rpm * 0.98, c.shiftT > 0 ? 0 : c.input.thr, driving ? 0.85 : 0.25, 1);
    A.setLoop(A.skid, driving && c.slip > 3.5 && c.speed > 4 ? Math.min(0.5, (c.slip - 3.5) / 7) : 0, 700 + c.speed * 6);
    A.setLoop(A.wind, driving ? Math.min(0.4, c.speed * c.speed / 9000) : 0, 300 + c.speed * 12);
    A.setLoop(A.nitro, c.nitroOn ? 0.3 : 0, 1600);
  }
  dynRes(dt) {
    if (this.state !== 'drive') return; this.ftAvg += (dt - this.ftAvg) * 0.05; this.dynT -= dt; if (this.dynT > 0) return;
    const target = isTouch ? 1 / 40 : 1 / 50; let d = this.dyn;
    if (this.ftAvg > target * 1.12 && d > 0.55) d = Math.max(0.55, d - 0.1); else if (this.ftAvg < target * 0.8 && d < 1) d = Math.min(1, d + 0.05);
    if (d !== this.dyn) { this.dyn = d; this.resize(); this.dynT = 2.5; } else this.dynT = 0.5;
  }
  minimap() {
    const cv = $('#mini'), x = cv.getContext('2d'), W = cv.width, c = this.car, S = 0.13, R = this.route;
    x.clearRect(0, 0, W, W); x.save(); x.beginPath(); x.arc(W / 2, W / 2, W / 2 - 2, 0, Math.PI * 2); x.clip();
    // heading up: screen x = distance to the car's right, screen y = distance behind
    const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), rx = -fz, rz = fx;
    const P = (px, pz) => { const dx = px - c.x, dz = pz - c.z; return [W / 2 + (dx * rx + dz * rz) * S, W / 2 - (dx * fx + dz * fz) * S]; };
    // streets
    x.strokeStyle = 'rgba(140,150,180,.35)'; x.lineWidth = 3;
    for (let i = 0; i <= 12; i++) { const v = (i - 6) * 150; x.beginPath(); let [a, b] = P(v, -950), [d, e] = P(v, 950); x.moveTo(a, b); x.lineTo(d, e); x.stroke(); x.beginPath(); [a, b] = P(-950, v); [d, e] = P(950, v); x.moveTo(a, b); x.lineTo(d, e); x.stroke(); }
    // route
    x.lineWidth = 5; x.lineCap = 'round'; x.lineJoin = 'round';
    x.strokeStyle = '#ff2bd6'; x.shadowColor = '#ff2bd6'; x.shadowBlur = 8; x.beginPath(); R.pts.forEach((p, i) => { const [a, b] = P(p[0], p[1]); i ? x.lineTo(a, b) : x.moveTo(a, b); }); x.stroke(); x.shadowBlur = 0;
    R.cps.forEach((ni, i) => { const [a, b] = P(...R.pts[ni]); x.fillStyle = i === R.cps.length - 1 ? '#ffc23a' : i < this.cp ? '#5cff6a' : i === this.cp ? '#fff' : '#9a3aa8'; x.beginPath(); x.arc(a, b, i === this.cp ? 8 : 6, 0, Math.PI * 2); x.fill(); });
    // ghosts
    const last = this.snaps[this.snaps.length - 1];
    if (last) for (const r of last.s) { if (r[0] === me.pid) continue; const p = this.players.get(r[0]); const [a, b] = P(r[1], r[2]); x.fillStyle = p ? hex(p.color) : '#ccc'; x.beginPath(); x.arc(a, b, 5, 0, Math.PI * 2); x.fill(); }
    x.restore();
    // me
    x.fillStyle = '#19e6ff'; x.beginPath(); x.moveTo(W / 2, W / 2 - 12); x.lineTo(W / 2 + 8, W / 2 + 9); x.lineTo(W / 2, W / 2 + 4); x.lineTo(W / 2 - 8, W / 2 + 9); x.closePath(); x.fill();
  }
}

const game = new Game();
window.__kiaGame = game; // handy for debugging from the console
