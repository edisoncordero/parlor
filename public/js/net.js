// Connection layer. Remote rooms talk to the server over Socket.IO; solo games run the same shared rules locally.
import { GAMES } from '/shared/registry.js';

class Emitter {
  constructor() { this.l = {}; }
  on(ev, fn) { (this.l[ev] ||= []).push(fn); return () => { this.l[ev] = this.l[ev].filter((f) => f !== fn); }; }
  emit(ev, ...a) { (this.l[ev] || []).forEach((f) => f(...a)); }
}

export function connectRemote(code, pid, name) {
  const em = new Emitter();
  // eslint-disable-next-line no-undef
  const socket = io({ transports: ['websocket', 'polling'] });
  let offset = 0;
  const conn = {
    solo: false,
    on: em.on.bind(em),
    now: () => Date.now() + offset,
    send: (action) => new Promise((resolve) => socket.emit('action', action, (r) => resolve(r || {}))),
    relay: (ev, data) => socket.volatile.emit('relay', { ev, data }),
  };
  const join = () => socket.emit('join', { code, pid, name }, (r) => {
    if (r?.error) em.emit('fatal', r.error);
    else em.emit('joined', r);
  });
  socket.on('connect', () => { em.emit('online', true); join(); });
  socket.on('disconnect', () => em.emit('online', false));
  socket.on('state', (msg) => {
    const o = msg.now - Date.now();
    offset = offset === 0 ? o : offset * 0.8 + o * 0.2;
    em.emit('state', msg);
  });
  socket.on('relay', (msg) => em.emit('relay', msg));
  return conn;
}

export function connectLocal(game, pid, name, { bots = [], settings = {} } = {}) {
  const em = new Emitter();
  const mod = GAMES[game];
  const room = {
    code: 'SOLO', game, hostId: pid,
    players: [{ id: pid, name, connected: true }, ...bots.map((b) => ({ ...b, connected: true }))],
    s: mod.create(settings), seq: 0,
  };
  const push = () => {
    room.seq++;
    const s = mod.view ? mod.view(room, pid) : room.s;
    const msg = { room: { code: room.code, game, hostId: pid, players: room.players.map((p) => ({ ...p })) }, s: JSON.parse(JSON.stringify(s)), seq: room.seq, now: Date.now() };
    queueMicrotask(() => em.emit('state', msg));
  };
  const act = (who, action) => {
    const err = mod.action(room, who, action, Date.now());
    if (err) return { error: err };
    push();
    return { ok: true };
  };
  if (mod.tick) setInterval(() => { if (mod.tick(room, Date.now())) push(); }, 250);
  setTimeout(push, 0);
  return {
    solo: true,
    on: em.on.bind(em),
    now: () => Date.now(),
    send: async (action) => act(pid, action),
    sendAs: async (who, action) => act(who, action),
    relay: () => {},
    room,
  };
}
