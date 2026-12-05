// Parlor game server: static site + realtime rooms over Socket.IO.
// Every game's rules live in public/shared/games/*.js and run here (authoritative)
// and in the browser (solo mode) from the exact same source.
import express from 'express';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Server } from 'socket.io';
import QRCode from 'qrcode';
import { GAMES } from '../public/shared/registry.js';
import { attachKiaRace } from './kiarace.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');
const PORT = process.env.PORT || 3000;
const ROOM_TTL_MS = 1000 * 60 * 60 * 8; // idle rooms are swept after 8h

const app = express();
app.disable('x-powered-by');
const json32 = express.json({ limit: '32kb' });
app.use((req, res, next) => req.path.startsWith('/api/kiarace') ? next() : json32(req, res, next)); // the race admin API parses its own (bigger) bodies
app.use('/vendor/three', express.static(path.join(ROOT, 'node_modules/three'), { maxAge: '7d' }));
app.use('/vendor/cannon-es', express.static(path.join(ROOT, 'node_modules/cannon-es/dist'), { maxAge: '7d' }));
// Code and pages are always revalidated so players get updates immediately; media can be cached.
app.use(express.static(path.join(ROOT, 'public'), {
  extensions: ['html'],
  setHeaders(res, file) {
    if (/\.(html|js|css|json)$/.test(file)) res.setHeader('Cache-Control', 'no-cache');
    else res.setHeader('Cache-Control', 'public, max-age=86400');
  },
}));

/** @type {Map<string, any>} */
const rooms = new Map();
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function newCode() {
  let code;
  do {
    code = Array.from({ length: 6 }, () => ALPHABET[Math.floor(Math.random() * ALPHABET.length)]).join('');
  } while (rooms.has(code));
  return code;
}
const cleanName = (n) => String(n || '').replace(/[<>]/g, '').trim().slice(0, 18) || 'Player';
const cleanId = (s) => String(s || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40);

app.post('/api/rooms', (req, res) => {
  const game = String(req.body?.game || '');
  const hostId = cleanId(req.body?.pid);
  const mod = GAMES[game];
  if (!mod || !hostId) return res.status(400).json({ error: 'Unknown game' });
  const code = newCode();
  const room = {
    code, game, hostId,
    players: [],
    s: mod.create({ ...(req.body?.settings || {}) }),
    touched: Date.now(),
    seq: 0,
  };
  rooms.set(code, room);
  res.json({ code, url: `/r/${code}` });
});

app.get('/api/rooms/:code', (req, res) => {
  const room = rooms.get(String(req.params.code).toUpperCase());
  if (!room) return res.status(404).json({ error: 'Room not found' });
  res.json({ code: room.code, game: room.game, players: room.players.length });
});

app.get('/api/qr', async (req, res) => {
  try {
    const svg = await QRCode.toString(String(req.query.text || '').slice(0, 300), {
      type: 'svg', margin: 1, color: { dark: '#0b0b14', light: '#ffffff' },
    });
    res.type('image/svg+xml').send(svg);
  } catch {
    res.status(400).end();
  }
});

const sendPlay = (_req, res) => res.sendFile(path.join(ROOT, 'public/play.html'));
app.get('/r/:code', sendPlay);
app.get('/solo/:game', sendPlay);
// ---- Talk to Santa (/santa) ----------------------------------------------------------------
// Santa's voice, ears and brain are an ElevenLabs Conversational AI agent. If the agent is locked
// (auth on in ElevenLabs) the server hands the browser a short-lived signed URL using
// ELEVENLABS_API_KEY, so the key never reaches the browser. Otherwise the browser connects with the
// public agent id.
const SANTA_AGENT_ID = process.env.SANTA_AGENT_ID || 'agent_0701m923chw8fk7rh6d9nj6qfy25';
app.get('/api/santa/session', async (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) return res.json({ agentId: SANTA_AGENT_ID });
  const q = `agent_id=${encodeURIComponent(SANTA_AGENT_ID)}`;
  try {
    // WebRTC token first (best echo cancellation), then a WebSocket signed URL.
    const t = await fetch(`https://api.elevenlabs.io/v1/convai/conversation/token?${q}`, { headers: { 'xi-api-key': key } });
    if (t.ok) {
      const { token } = await t.json();
      if (token) return res.json({ conversationToken: token });
    }
    const r = await fetch(`https://api.elevenlabs.io/v1/convai/conversation/get-signed-url?${q}`, { headers: { 'xi-api-key': key } });
    if (!r.ok) throw new Error(`ElevenLabs ${r.status}`);
    const { signed_url: signedUrl } = await r.json();
    res.json({ signedUrl });
  } catch (e) {
    console.error('santa session failed', e.message);
    res.json({ agentId: SANTA_AGENT_ID });
  }
});

app.get('/healthz',(_req, res) => res.json({ ok: true, rooms: rooms.size }));

const server = http.createServer(app);
const io = new Server(server, { cors: { origin: false }, pingInterval: 10000, pingTimeout: 20000 });
attachKiaRace(app, io, ROOT);

function publicRoom(room) {
  return {
    code: room.code, game: room.game, hostId: room.hostId,
    players: room.players.map(({ id, name, connected }) => ({ id, name, connected })),
  };
}

/** Push each connected player their own view of the room (games like Imposter hide info per player). */
async function broadcast(room) {
  room.seq++;
  const mod = GAMES[room.game];
  const sockets = await io.in(room.code).fetchSockets();
  for (const sock of sockets) {
    const pid = sock.data.pid;
    const view = mod.view ? mod.view(room, pid) : room.s;
    sock.emit('state', { room: publicRoom(room), s: view, seq: room.seq, now: Date.now() });
  }
}

io.on('connection', (socket) => {
  socket.on('join', async ({ code, pid, name } = {}, ack) => {
    code = String(code || '').toUpperCase();
    pid = cleanId(pid);
    const room = rooms.get(code);
    if (!room || !pid) return ack?.({ error: 'This game link has expired or does not exist.' });
    const mod = GAMES[room.game];
    let p = room.players.find((x) => x.id === pid);
    if (!p) {
      if (mod.maxPlayers && room.players.length >= mod.maxPlayers && !(mod.allowSpectators)) {
        return ack?.({ error: 'This room is full.' });
      }
      p = { id: pid, name: cleanName(name), connected: true };
      room.players.push(p);
      mod.onJoin?.(room, pid);
    } else {
      p.connected = true;
      if (name) p.name = cleanName(name);
    }
    socket.data.pid = pid;
    socket.data.code = code;
    socket.join(code);
    room.touched = Date.now();
    ack?.({ ok: true, game: room.game });
    broadcast(room);
  });

  socket.on('action', (action = {}, ack) => {
    const room = rooms.get(socket.data.code);
    if (!room) return ack?.({ error: 'Room closed' });
    const mod = GAMES[room.game];
    room.touched = Date.now();
    try {
      const err = mod.action(room, socket.data.pid, action, Date.now());
      if (err) return ack?.({ error: err });
      ack?.({ ok: true });
      broadcast(room);
    } catch (e) {
      console.error('action failed', room.game, action?.type, e);
      ack?.({ error: 'Something went wrong' });
    }
  });

  // Lightweight live events (aim lines, flashlight beams, shot replays) forwarded to everyone else.
  socket.on('relay', (msg = {}) => {
    const code = socket.data.code;
    if (!code) return;
    socket.to(code).emit('relay', { from: socket.data.pid, ev: String(msg.ev || '').slice(0, 24), data: msg.data });
  });

  socket.on('disconnect', () => {
    const room = rooms.get(socket.data.code);
    if (!room) return;
    const p = room.players.find((x) => x.id === socket.data.pid);
    if (p) p.connected = false;
    GAMES[room.game].onLeave?.(room, socket.data.pid);
    broadcast(room);
  });
});

// Games with clocks (escape room timers, imposter discussion timers) get a server tick.
setInterval(() => {
  const now = Date.now();
  for (const [code, room] of rooms) {
    if (now - room.touched > ROOM_TTL_MS) { rooms.delete(code); continue; }
    const mod = GAMES[room.game];
    if (mod.tick && mod.tick(room, now)) broadcast(room);
  }
}, 500);

server.listen(PORT, () => console.log(`Parlor running on http://localhost:${PORT}`));
