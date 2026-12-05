// Kia Quiz Race — realtime race server (Socket.IO namespace /kiarace) and admin API (/api/kiarace/*).
// Phones drive with local physics and report their position ~10x a second; the server owns the quiz:
// it validates every checkpoint, hands out questions without answers, checks answers and keeps the results.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import express from 'express';
import { makeRoute, progressAt, gridSlot, GATE_R } from '../public/kiarace/js/route.js';
import { BUILTIN_SETS } from './kiarace-sets.js';

const MAX_PLAYERS = 30;
const COUNTDOWN_MS = 5000;
const RACE_TTL_MS = 1000 * 60 * 60 * 10;
const CARS = ['golf', 'eclipse', 'rx7', 's2000', 'sti', 'elise', 'sl65', 'z06', 'db9', 'viper'];
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

const rid = (n = 8) => Array.from(crypto.randomBytes(n), b => ALPHABET[b % ALPHABET.length]).join('');
const clean = (s, n) => String(s ?? '').replace(/[<>]/g, '').trim().slice(0, n);
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = crypto.randomInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };

export function attachKiaRace(app, io, root) {
  // ---------- storage ----------
  // Where questions, results and uploaded songs live. On Render, a persistent disk mounted at /var/data is
  // picked up on its own; without one the app's own folder is used, which the host wipes on every deploy.
  const RENDER_DISK = '/var/data';
  const isMount = (p) => { try { return fs.statSync(p).dev !== fs.statSync(path.dirname(p)).dev; } catch { return false; } };
  const dir = process.env.KIA_DATA_DIR || (isMount(RENDER_DISK) ? path.join(RENDER_DISK, 'kiarace') : path.join(root, 'data'));
  const persistent = !!process.env.KIA_DATA_DIR || dir.startsWith(RENDER_DISK + '/') || !process.env.RENDER;
  console.log(`[kiarace] data in ${dir}${persistent ? '' : ' (TEMPORARY: add a Render disk at /var/data to keep songs, questions and results)'}`);
  const file = path.join(dir, 'kiarace.json');
  let db = { sets: [], history: [] };
  try { db = { ...db, ...JSON.parse(fs.readFileSync(file, 'utf8')) }; } catch { /* first run */ }
  db.seeded = Array.isArray(db.seeded) ? db.seeded : [];
  for (const b of BUILTIN_SETS.slice().reverse()) {
    if (db.seeded.includes(b.id)) continue;
    db.seeded.push(b.id);
    if (!db.sets.some(s => s.id === b.id)) db.sets.unshift({ ...b, updated: Date.now() });
  }
  if (!db.sets.length) db.sets.push(sampleSet());
  let saveT = null;
  const save = () => { clearTimeout(saveT); saveT = setTimeout(() => { try { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(file + '.tmp', JSON.stringify(db, null, 1)); fs.renameSync(file + '.tmp', file); } catch (e) { console.warn('[kiarace] could not save', e.message); } }, 300); };
  save();

  // ---------- admin auth ----------
  let PASS = process.env.KIA_ADMIN_PASSCODE;
  if (!PASS) { PASS = rid(6); console.log(`[kiarace] KIA_ADMIN_PASSCODE is not set. Admin passcode for this run: ${PASS}`); }
  const tokens = new Map(); // token -> expiry
  const isAdmin = (t) => { const e = tokens.get(String(t || '')); return !!e && e > Date.now(); };
  const needAdmin = (req, res, next) => isAdmin(req.get('x-kia-token')) ? next() : res.status(401).json({ error: 'Sign in again' });
  const fails = new Map(); // ip -> {n, until}

  const api = express.Router();
  api.use(express.json({ limit: '5mb' }));
  api.post('/login', (req, res) => {
    const ip = req.ip; const f = fails.get(ip) || { n: 0, until: 0 };
    if (f.until > Date.now()) return res.status(429).json({ error: 'Too many attempts. Wait a minute.' });
    const given = Buffer.from(String(req.body?.pass || '')), want = Buffer.from(PASS);
    if (given.length !== want.length || !crypto.timingSafeEqual(given, want)) {
      f.n++; if (f.n >= 5) { f.n = 0; f.until = Date.now() + 60000; } fails.set(ip, f);
      return res.status(401).json({ error: 'Wrong passcode' });
    }
    fails.delete(ip); const t = crypto.randomBytes(24).toString('hex'); tokens.set(t, Date.now() + 1000 * 60 * 60 * 12);
    res.json({ token: t });
  });
  api.get('/me', needAdmin, (_req, res) => res.json({ ok: true }));
  api.get('/storage', needAdmin, (_req, res) => res.json({ persistent, onRender: !!process.env.RENDER }));

  // question sets
  api.get('/sets', needAdmin, (_req, res) => res.json(db.sets));
  api.put('/sets/:id', needAdmin, (req, res) => {
    const set = cleanSet({ ...req.body, id: req.params.id });
    if (!set.questions.length) return res.status(400).json({ error: 'A set needs at least one valid question' });
    const i = db.sets.findIndex(s => s.id === set.id); if (i >= 0) db.sets[i] = set; else db.sets.push(set);
    save(); res.json(set);
  });
  api.delete('/sets/:id', needAdmin, (req, res) => { db.sets = db.sets.filter(s => s.id !== req.params.id); save(); res.json({ ok: true }); });
  api.get('/export', needAdmin, (_req, res) => { res.setHeader('Content-Disposition', 'attachment; filename="kia-quiz-race.json"'); res.json({ sets: db.sets, history: db.history }); });
  api.post('/import', needAdmin, (req, res) => {
    const b = req.body || {}; let n = 0;
    for (const s of Array.isArray(b.sets) ? b.sets : []) { const c = cleanSet(s); if (!c.questions.length) continue; const i = db.sets.findIndex(x => x.id === c.id); if (i >= 0) db.sets[i] = c; else db.sets.push(c); n++; }
    if (Array.isArray(b.history)) { const have = new Set(db.history.map(h => h.id)); for (const h of b.history) if (h && h.id && !have.has(h.id)) db.history.push(h); }
    save(); res.json({ ok: true, sets: n });
  });

  // races
  api.get('/races', needAdmin, (_req, res) => res.json([...races.values()].map(r => ({ code: r.code, setName: r.setName, state: r.state, players: r.players.size, connected: [...r.players.values()].filter(p => p.connected).length, checkpoints: r.cpCount, created: r.created }))));
  api.post('/races', needAdmin, (req, res) => {
    const set = db.sets.find(s => s.id === req.body?.setId); if (!set) return res.status(400).json({ error: 'Pick a question set' });
    const want = Math.max(1, Math.min(15, parseInt(req.body?.checkpoints, 10) || 6));
    const cpCount = Math.min(want, set.questions.length);
    const r = newRace(set, cpCount, req.body?.title); res.json({ code: r.code });
  });
  api.post('/races/:code/start', needAdmin, (req, res) => { const r = races.get(String(req.params.code).toUpperCase()); if (!r) return res.status(404).json({ error: 'No such race' }); const err = startRace(r); err ? res.status(400).json({ error: err }) : res.json({ ok: true }); });
  api.post('/races/:code/end', needAdmin, (req, res) => { const r = races.get(String(req.params.code).toUpperCase()); if (!r) return res.status(404).json({ error: 'No such race' }); finish(r, 'Ended by host'); res.json({ ok: true }); });
  api.get('/history', needAdmin, (_req, res) => res.json(db.history.slice().reverse()));
  api.delete('/history/:id', needAdmin, (req, res) => { db.history = db.history.filter(h => h.id !== req.params.id); save(); res.json({ ok: true }); });
  // public: is this code a live race? (join page)
  api.get('/race/:code', (req, res) => { const r = races.get(String(req.params.code).toUpperCase()); if (!r) return res.status(404).json({ error: 'Race not found' }); res.json({ code: r.code, state: r.state, title: r.title, players: r.players.size, max: MAX_PLAYERS }); });
  // ---------- music: uploaded by the admin, kept on this server (never in git) ----------
  // db.music = [{ id, name, slot: 'lobby' | 'race' | 'both', file, type, size }] — order is play order.
  const musicDir = path.join(dir, 'music');
  db.music = (Array.isArray(db.music) ? db.music : []).filter(t => fs.existsSync(path.join(musicDir, t.file)));
  const AUDIO_EXT = { 'audio/mp4': 'm4a', 'audio/x-m4a': 'm4a', 'audio/m4a': 'm4a', 'audio/aac': 'aac', 'audio/mpeg': 'mp3', 'audio/mp3': 'mp3', 'audio/ogg': 'ogg', 'audio/wav': 'wav', 'audio/x-wav': 'wav', 'audio/webm': 'webm', 'video/mp4': 'm4a' };
  const SLOTS = ['lobby', 'race', 'both'];
  const pubTrack = (t) => ({ id: t.id, name: t.name, slot: t.slot, size: t.size, url: `/api/kiarace/music/${t.id}` });
  api.get('/music', (_req, res) => { res.setHeader('Cache-Control', 'no-cache'); res.json(db.music.map(pubTrack)); });
  api.get('/music/:id', (req, res) => {
    const t = db.music.find(x => x.id === req.params.id); if (!t) return res.status(404).end();
    res.sendFile(path.join(musicDir, t.file), { headers: { 'Content-Type': t.type, 'Cache-Control': 'public, max-age=604800, immutable' } });
  });
  api.post('/music', needAdmin, express.raw({ type: () => true, limit: '40mb' }), (req, res) => {
    const type = String(req.get('content-type') || '').split(';')[0].trim().toLowerCase(); const ext = AUDIO_EXT[type];
    if (!ext) return res.status(400).json({ error: 'Upload an audio file (m4a, mp3, aac, ogg, wav).' });
    if (!req.body?.length) return res.status(400).json({ error: 'The file is empty' });
    const id = 'm' + rid(8); const file = id + '.' + ext;
    const slot = SLOTS.includes(req.get('x-slot')) ? req.get('x-slot') : 'both';
    const name = clean((() => { try { return decodeURIComponent(req.get('x-name') || ''); } catch { return ''; } })(), 80).replace(/\.[a-z0-9]{2,4}$/i, '') || 'Track';
    try { fs.mkdirSync(musicDir, { recursive: true }); fs.writeFileSync(path.join(musicDir, file), req.body); } catch (e) { return res.status(500).json({ error: 'Could not save the file: ' + e.message }); }
    db.music.push({ id, name, slot, file, type: type === 'video/mp4' ? 'audio/mp4' : type, size: req.body.length }); save(); musicChanged(); res.json(pubTrack(db.music.at(-1)));
  });
  api.put('/music/:id', needAdmin, (req, res) => {
    const t = db.music.find(x => x.id === req.params.id); if (!t) return res.status(404).json({ error: 'No such track' });
    if (SLOTS.includes(req.body?.slot)) t.slot = req.body.slot; if (req.body?.name != null) t.name = clean(req.body.name, 80) || t.name;
    const mv = parseInt(req.body?.move, 10); if (mv === -1 || mv === 1) { const i = db.music.indexOf(t), j = i + mv; if (j >= 0 && j < db.music.length) [db.music[i], db.music[j]] = [db.music[j], db.music[i]]; }
    save(); musicChanged(); res.json(pubTrack(t));
  });
  api.delete('/music/:id', needAdmin, (req, res) => {
    const t = db.music.find(x => x.id === req.params.id); if (!t) return res.status(404).json({ error: 'No such track' });
    db.music = db.music.filter(x => x !== t); try { fs.unlinkSync(path.join(musicDir, t.file)); } catch { }
    save(); musicChanged(); res.json({ ok: true });
  });
  function musicChanged() { nsp.emit('music', db.music.map(pubTrack)); }

  app.use('/api/kiarace', api);

  // ---------- races ----------
  /** @type {Map<string, any>} */
  const races = new Map();
  function newRace(set, cpCount, title) {
    let code; do code = rid(5); while (races.has(code));
    const r = {
      code, title: clean(title, 60) || set.name, setId: set.id, setName: set.name,
      pool: set.questions.map(q => ({ ...q })), cpCount,
      route: makeRoute(crypto.randomInt(1e9), cpCount), state: 'lobby', startAt: 0, endAt: 0,
      players: new Map(), created: Date.now(), touched: Date.now(), events: [], note: '',
    };
    races.set(code, r); return r;
  }
  const nsp = io.of('/kiarace');
  const roomTV = (r) => 'tv:' + r.code, roomAll = (r) => 'all:' + r.code;

  const pubPlayer = (p) => ({ id: p.id, name: p.name, car: p.car, emoji: p.emoji, color: p.color, cp: p.cp, connected: p.connected, finishedAt: p.finishedAt, lockUntil: p.lockUntil, atGate: !!p.atGate, attempts: p.q ? p.q.attempts : 0 });
  const raceInfo = (r) => ({ code: r.code, title: r.title, setName: r.setName, state: r.state, startAt: r.startAt, endAt: r.endAt, cpCount: r.cpCount, route: r.route, note: r.note, max: MAX_PLAYERS });
  // The route only changes in the lobby (new race or rematch), so once the race is on, lobby updates leave
  // it out: with 30 drivers these go out on every answer and the route is most of their size.
  // During a race, bursts (30 drivers answering at once) are folded into at most one update every 250 ms.
  function lobby(r) {
    if (r.state === 'racing') { if (!r.lobbyT) r.lobbyT = setTimeout(() => { r.lobbyT = null; sendLobby(r); }, 250); return; }
    clearTimeout(r.lobbyT); r.lobbyT = null; sendLobby(r);
  }
  function sendLobby(r) { const race = raceInfo(r); if (r.state !== 'lobby') delete race.route; nsp.to(roomAll(r)).emit('lobby', { race, players: [...r.players.values()].map(pubPlayer) }); }
  function event(r, text, kind = 'info') { const e = { t: Date.now(), text, kind }; r.events.push(e); if (r.events.length > 40) r.events.shift(); nsp.to(roomTV(r)).emit('event', e); }

  function startRace(r) {
    if (r.state !== 'lobby') return 'Race already started';
    if (!r.players.size) return 'Nobody has joined yet';
    r.state = 'countdown'; r.startAt = Date.now() + COUNTDOWN_MS; let n = 0;
    for (const p of r.players.values()) { const g = gridSlot(r.route, n++); Object.assign(p, { x: g.x, z: g.z, yaw: g.yaw, grid: g, prog: 0, cp: 0, q: null, atGate: false, lockUntil: 0, results: [], finishedAt: 0 }); }
    lobby(r); nsp.to(roomAll(r)).emit('start', { startAt: r.startAt, now: Date.now(), grids: Object.fromEntries([...r.players.values()].map(p => [p.id, p.grid])) });
    event(r, 'Race started. Good luck!', 'go'); return null;
  }
  // Where a driver restarts after a wrong answer: on the last gate they cleared, facing on along the route,
  // or back on their start grid slot before the first checkpoint.
  function respawnPoint(r, p) {
    if (!p.cp) { const g = p.grid || gridSlot(r.route, 0); return { x: g.x, z: g.z, yaw: g.yaw, prog: 0 }; }
    const k = r.route.cps[p.cp - 1], P = r.route.pts; const [x, z] = P[k], [nx, nz] = P[k + 1];
    return { x, z, yaw: Math.atan2(nx - x, nz - z), prog: k };
  }
  function standings(r) {
    const list = [...r.players.values()];
    list.sort((a, b) => (a.finishedAt && b.finishedAt) ? a.finishedAt - b.finishedAt : a.finishedAt ? -1 : b.finishedAt ? 1 : b.prog - a.prog);
    return list;
  }

  function finish(r, note) {
    if (r.state === 'done') return;
    r.state = 'done'; r.endAt = Date.now(); r.note = note || '';
    const st = standings(r);
    const rec = {
      id: r.code + '-' + r.startAt, code: r.code, title: r.title, setName: r.setName, at: r.startAt || r.created, cpCount: r.cpCount,
      players: st.map((p, i) => ({ place: i + 1, id: p.id, name: p.name, emoji: p.emoji, car: p.car, finished: !!p.finishedAt, timeMs: p.finishedAt ? p.finishedAt - r.startAt : null, cleared: p.cp, results: p.results })),
    };
    rec.questions = questionReport(r, st);
    if (r.startAt) { db.history.push(rec); if (db.history.length > 200) db.history.shift(); save(); }
    nsp.to(roomAll(r)).emit('results', { race: raceInfo(r), results: rec });
    lobby(r);
  }
  function questionReport(r, st) {
    const by = new Map();
    for (const p of st) for (const res of p.results) {
      let q = by.get(res.qid); if (!q) { const src = r.pool.find(x => x.id === res.qid); by.set(res.qid, q = { qid: res.qid, q: src?.q || '', answer: src ? src.choices[src.answer] : '', cat: src?.cat || '', asked: 0, firstTry: 0, attempts: 0, wrong: {} }); }
      q.asked++; q.attempts += res.attempts; if (res.attempts === 1) q.firstTry++;
      for (const w of res.wrong) q.wrong[w] = (q.wrong[w] || 0) + 1;
    }
    return [...by.values()].sort((a, b) => a.firstTry / a.asked - b.firstTry / b.asked);
  }

  function askQuestion(r, p, socket) {
    const qid = p.order[p.cp]; const src = r.pool.find(q => q.id === qid);
    if (!p.q || p.q.qid !== qid) p.q = { qid, attempts: 0, wrong: [], since: Date.now() };
    const perm = shuffle(src.choices.map((_, i) => i)); p.q.perm = perm;
    socket.emit('question', { cp: p.cp, of: r.cpCount, qid, text: src.q, cat: src.cat || '', choices: perm.map(i => src.choices[i]), lockUntil: p.lockUntil || 0, attempts: p.q.attempts });
  }

  nsp.on('connection', (socket) => {
    let race = null, me = null;
    const ok = (ack, v) => typeof ack === 'function' && ack(v);

    // the TV (and the admin, when it brings a token)
    socket.on('tv:watch', ({ code, token } = {}, ack) => {
      const r = races.get(String(code || '').toUpperCase()); if (!r) return ok(ack, { error: 'Race not found. Create one from the admin page.' });
      race = r; socket.data.admin = isAdmin(token); socket.join(roomTV(r)); socket.join(roomAll(r));
      ok(ack, { race: raceInfo(r), players: [...r.players.values()].map(pubPlayer), admin: socket.data.admin, now: Date.now(), events: r.events });
      if (r.state === 'done') socket.emit('results', { race: raceInfo(r), results: db.history.find(h => h.code === r.code) || null });
    });
    socket.on('tv:start', (_m, ack) => {
      const r = race; if (!r || !socket.data.admin) return ok(ack, { error: 'Admin only' });
      const err = startRace(r); ok(ack, err ? { error: err } : { ok: true });
    });
    socket.on('tv:kick', ({ id } = {}, ack) => {
      const r = race; if (!r || !socket.data.admin) return ok(ack, { error: 'Admin only' });
      const p = r.players.get(id); if (!p) return ok(ack, { error: 'No such player' });
      r.players.delete(id); nsp.to('p:' + r.code + ':' + id).emit('kicked'); lobby(r); ok(ack, { ok: true });
    });
    socket.on('tv:end', (_m, ack) => { if (!race || !socket.data.admin) return ok(ack, { error: 'Admin only' }); finish(race, 'Ended by host'); ok(ack, { ok: true }); });
    socket.on('tv:rematch', (_m, ack) => {
      const r = race; if (!r || !socket.data.admin) return ok(ack, { error: 'Admin only' });
      r.state = 'lobby'; r.startAt = r.endAt = 0; r.note = ''; r.events = []; r.route = makeRoute(crypto.randomInt(1e9), r.cpCount);
      for (const p of r.players.values()) { Object.assign(p, { cp: 0, prog: 0, q: null, atGate: false, lockUntil: 0, results: [], finishedAt: 0, order: shuffle(r.pool.map(q => q.id)).slice(0, r.cpCount) }); }
      for (const [id, p] of r.players) if (!p.connected) r.players.delete(id);
      nsp.to(roomAll(r)).emit('rematch', { race: raceInfo(r) }); lobby(r); ok(ack, { ok: true });
    });

    // phones
    socket.on('p:join', ({ code, pid, name, car, emoji, color } = {}, ack) => {
      const r = races.get(String(code || '').toUpperCase()); if (!r) return ok(ack, { error: 'Race not found. Check the code on the TV.' });
      pid = String(pid || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40); if (!pid) return ok(ack, { error: 'Bad player id' });
      let p = r.players.get(pid);
      if (!p) {
        if (r.state !== 'lobby') return ok(ack, { error: 'This race already started. Wait for the next one.' });
        if (r.players.size >= MAX_PLAYERS) return ok(ack, { error: `This race is full (${MAX_PLAYERS} drivers).` });
        p = { id: pid, cp: 0, prog: 0, x: 0, z: 0, yaw: 0, sp: 0, q: null, lockUntil: 0, results: [], finishedAt: 0, order: shuffle(r.pool.map(q => q.id)).slice(0, r.cpCount) };
        r.players.set(pid, p); event(r, `${clean(emoji, 8) || '🏁'} ${clean(name, 16) || 'Driver'} joined`);
      }
      if (r.state === 'lobby' || !p.name) {
        p.name = clean(name, 16) || 'Driver'; p.emoji = clean(emoji, 8) || '🏁';
        p.car = CARS.includes(car) ? car : CARS[0]; p.color = Number.isInteger(color) ? color & 0xffffff : 0xc8202a;
      }
      p.connected = true; p.sock = socket.id; race = r; me = p; r.touched = Date.now();
      socket.join(roomAll(r)); socket.join('p:' + r.code + ':' + pid);
      ok(ack, { race: raceInfo(r), me: { ...pubPlayer(p), x: p.x, z: p.z, yaw: p.yaw, grid: p.grid, prog: p.prog }, players: [...r.players.values()].map(pubPlayer), now: Date.now() });
      lobby(r);
      if (p.atGate && r.state === 'racing') askQuestion(r, p, socket);
    });
    socket.on('p:update', ({ name, car, emoji, color } = {}) => {
      if (!race || !me || race.state !== 'lobby') return;
      if (name != null) me.name = clean(name, 16) || me.name; if (emoji != null) me.emoji = clean(emoji, 8) || me.emoji;
      if (CARS.includes(car)) me.car = car; if (Number.isInteger(color)) me.color = color & 0xffffff; lobby(race);
    });
    socket.on('p:leave', () => { if (!race || !me) return; if (race.state === 'lobby') { race.players.delete(me.id); lobby(race); } me = null; });
    socket.on('p:pos', (a) => {
      const r = race, p = me; if (!r || !p || !Array.isArray(a) || r.state !== 'racing' || p.finishedAt) return;
      const [x, z, yaw, sp] = a.map(Number); if (![x, z, yaw, sp].every(Number.isFinite)) return;
      p.x = x; p.z = z; p.yaw = yaw; p.sp = sp;
      const maxPt = r.route.cps[p.cp]; p.prog = progressAt(r.route, x, z, p.prog, maxPt);
    });
    socket.on('p:gate', ({ cp } = {}, ack) => {
      const r = race, p = me; if (!r || !p || r.state !== 'racing') return ok(ack, { error: 'Not racing' });
      if (cp !== p.cp || p.cp >= r.cpCount) return ok(ack, { error: 'Wrong checkpoint' });
      const [gx, gz] = r.route.pts[r.route.cps[p.cp]];
      if (Math.hypot(p.x - gx, p.z - gz) > GATE_R + 25) return ok(ack, { error: 'Not at the checkpoint yet' });
      p.prog = r.route.cps[p.cp];
      event(r, p.q ? `${p.emoji} ${p.name} is back at checkpoint ${p.cp + 1} for another try` : `${p.emoji} ${p.name} reached checkpoint ${p.cp + 1}`);
      p.atGate = true; askQuestion(r, p, socket); ok(ack, { ok: true }); lobby(r);
    });
    socket.on('p:answer', ({ cp, choice } = {}, ack) => {
      const r = race, p = me; if (!r || !p || !p.q || !p.atGate || cp !== p.cp) return ok(ack, { error: 'No open question' });
      const now = Date.now(); if (now < p.lockUntil - 150) return ok(ack, { error: 'Locked', lockUntil: p.lockUntil });
      const src = r.pool.find(q => q.id === p.q.qid); const picked = p.q.perm[choice | 0];
      if (picked == null) return ok(ack, { error: 'Bad choice' });
      p.q.attempts++;
      if (picked !== src.answer) {
        // wrong: back to the last checkpoint cleared (or the start) to drive in again; same question, reshuffled
        p.q.wrong.push(src.choices[picked]); p.atGate = false; p.lockUntil = 0;
        const respawn = respawnPoint(r, p); Object.assign(p, { x: respawn.x, z: respawn.z, yaw: respawn.yaw, sp: 0, prog: respawn.prog });
        ok(ack, { correct: false, respawn, back: p.cp });
        event(r, `${p.emoji} ${p.name} missed checkpoint ${p.cp + 1}, back to ${p.cp ? 'checkpoint ' + p.cp : 'the start'}`, 'stuck');
        lobby(r); return;
      }
      const ms = now - p.q.since; const first = p.q.attempts === 1;
      const boost = first && ms <= 8000 ? 1 : first ? 0.6 : 0.25; const tier = first && ms <= 8000 ? 'PERFECT' : first ? 'CORRECT' : 'CLEARED';
      p.results.push({ cp: p.cp, qid: p.q.qid, attempts: p.q.attempts, wrong: p.q.wrong, ms });
      p.q = null; p.atGate = false; p.lockUntil = 0; p.cp++;
      ok(ack, { correct: true, boost, tier, answer: src.choices[src.answer], explain: src.explain || '', cp: p.cp });
      if (p.cp >= r.cpCount) event(r, `${p.emoji} ${p.name} cleared the last checkpoint. Final sprint!`, 'go');
      else if (tier === 'PERFECT') event(r, `${p.emoji} ${p.name} nailed checkpoint ${p.cp}. Nitro!`, 'good');
      lobby(r);
    });
    socket.on('p:finish', (_m, ack) => {
      const r = race, p = me; if (!r || !p || r.state !== 'racing' || p.finishedAt) return ok(ack, { error: 'Not racing' });
      if (p.cp < r.cpCount) return ok(ack, { error: 'Answer every checkpoint first' });
      const [fx, fz] = r.route.pts[r.route.pts.length - 1];
      if (Math.hypot(p.x - fx, p.z - fz) > GATE_R + 25) return ok(ack, { error: 'Not at the finish yet' });
      p.finishedAt = Date.now(); p.prog = r.route.pts.length - 1;
      const place = [...r.players.values()].filter(q => q.finishedAt).length;
      event(r, `${p.emoji} ${p.name} finished ${ordinal(place)}!`, 'finish');
      ok(ack, { place, timeMs: p.finishedAt - r.startAt }); lobby(r);
      const live = [...r.players.values()].filter(q => q.connected || q.finishedAt);
      if (live.every(q => q.finishedAt)) setTimeout(() => finish(r, 'Everyone finished'), 1500);
    });
    socket.on('disconnect', () => {
      if (me && race && me.sock === socket.id) { me.connected = false; if (race.state === 'lobby') { const r = race, id = me.id; setTimeout(() => { const p = r.players.get(id); if (p && !p.connected && r.state === 'lobby') { r.players.delete(id); lobby(r); } }, 30000); } lobby(race); }
    });
  });

  // ---------- race clock: countdown, 10 Hz snapshots, sweeping ----------
  setInterval(() => {
    const now = Date.now();
    for (const r of races.values()) {
      if (r.state === 'countdown' && now >= r.startAt) { r.state = 'racing'; lobby(r); }
      if (r.state !== 'racing') continue;
      r.touched = now;
      const st = standings(r);
      const snap = st.map((p, i) => [p.id, Math.round(p.x * 10) / 10, Math.round(p.z * 10) / 10, Math.round(p.yaw * 100) / 100, Math.round(p.sp), p.cp, Math.round(p.prog * 100) / 100, i + 1, p.finishedAt ? 1 : p.atGate ? 2 : 0]);
      nsp.to(roomAll(r)).volatile.emit('snap', { t: now, s: snap });
      if (now - r.startAt > 1000 * 60 * 30) finish(r, 'Time limit reached');
    }
  }, 100);
  setInterval(() => { const now = Date.now(); for (const [c, r] of races) if (now - r.touched > RACE_TTL_MS) races.delete(c); for (const [t, e] of tokens) if (e < now) tokens.delete(t); }, 60000);

  return { races };
}

const ordinal = (n) => n + (['th', 'st', 'nd', 'rd'][(n % 100 - 20) % 10] || ['th', 'st', 'nd', 'rd'][n % 100] || 'th');

function cleanSet(s) {
  const id = String(s?.id || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40) || 'set-' + rid(6);
  const questions = [];
  for (const q of Array.isArray(s?.questions) ? s.questions : []) {
    const choices = (Array.isArray(q?.choices) ? q.choices : []).map(c => clean(c, 160)).filter(Boolean).slice(0, 6);
    const answer = parseInt(q?.answer, 10);
    const text = clean(q?.q, 400);
    if (!text || choices.length < 2 || !(answer >= 0 && answer < choices.length)) continue;
    questions.push({ id: String(q.id || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40) || 'q-' + rid(6), q: text, choices, answer, explain: clean(q?.explain, 500), cat: clean(q?.cat, 40) });
  }
  return { id, name: clean(s?.name, 60) || 'Untitled set', questions, updated: Date.now() };
}

function sampleSet() {
  const Q = (q, choices, answer, explain, cat) => ({ id: 'q-' + rid(6), q, choices, answer, explain, cat });
  return {
    id: 'sample', name: 'Sample set (replace with your questions)', updated: Date.now(), questions: [
      Q('SAMPLE: What does a green checkpoint arch mean?', ['The gate is open, keep driving', 'Stop for a question', 'You are going the wrong way', 'Pit stop'], 0, 'Green means you answered correctly and the gate is open.', 'How to play'),
      Q('SAMPLE: What do you earn for a fast, first-try correct answer?', ['A full nitro tank', 'Nothing', 'A time penalty', 'A new car'], 0, 'Answer right on the first try within 8 seconds for a full nitro tank.', 'How to play'),
      Q('SAMPLE: What happens after a wrong answer?', ['You go back to your last checkpoint and drive in again', 'You are out of the race', 'You lose your nitro', 'Nothing'], 0, 'Drive back to the gate for another try at the same question. The choices move around, so read them again.', 'How to play'),
      Q('SAMPLE: Which button fires your nitro?', ['NOS', 'BRAKE', 'RESET', 'There is no nitro'], 0, '', 'How to play'),
      Q('SAMPLE: Where do you see your position in the race?', ['Top of your phone screen and on the TV map', 'Only at the end', 'Nowhere', 'In an email'], 0, '', 'How to play'),
      Q('SAMPLE: Lost your way? What helps?', ['The arrow above your car and the minimap', 'Honking', 'Driving backwards', 'Closing the app'], 0, 'Follow the arrow, or press RESET to go back to the route.', 'How to play'),
    ],
  };
}
