import { seatsOf } from '../util.js';
import { rack, isSolid, isStripe, FOOT_X, H, R } from '../pool-physics.js';

const groupOf = (n) => (isSolid(n) ? 'solids' : isStripe(n) ? 'stripes' : null);
const remaining = (balls, g) => balls.filter((b) => b.on && groupOf(b.n) === g).length;

/** Apply 8-ball rules to a finished shot. Pure: mutates and returns the state. */
export function applyShot(s, balls, ev, names = ['Player 1', 'Player 2']) {
  const me = s.turn, opp = 1 - s.turn;
  const myGroup = s.groups[me];
  const pocketed = ev.pocketed || [];
  const cueIn = pocketed.includes(0);
  const eightIn = pocketed.includes(8);
  const objIn = pocketed.filter((n) => n !== 0 && n !== 8);
  const wasBreak = s.breakShot;
  const clearedBefore = myGroup && remaining(s.balls, myGroup) === 0;

  let foul = null;
  if (cueIn) foul = 'Scratch! Cue ball potted';
  else if (ev.firstHit === null) foul = 'Foul: no ball was hit';
  else if (myGroup && !clearedBefore && groupOf(ev.firstHit) !== myGroup) foul = `Foul: hit the wrong group first`;
  else if (myGroup && clearedBefore && ev.firstHit !== 8) foul = 'Foul: you must hit the 8-ball';
  else if (!myGroup && ev.firstHit === 8 && !wasBreak) foul = 'Foul: cannot hit the 8 first on an open table';
  else if (!ev.railAfter && pocketed.length === 0) foul = 'Foul: no cushion after contact';

  s.balls = balls;
  s.breakShot = false;
  s.lastEvents = ev;

  if (eightIn) {
    if (wasBreak) {
      // 8 on the break is re-spotted; play continues normally
      const eight = s.balls.find((b) => b.n === 8);
      eight.on = true; eight.x = FOOT_X; eight.y = H / 2;
      while (s.balls.some((b) => b.n !== 8 && b.on && (b.x - eight.x) ** 2 + (b.y - eight.y) ** 2 < 4 * R * R)) eight.x += 2;
    } else {
      const win = clearedBefore && !foul;
      s.winner = win ? me : opp;
      s.phase = 'over';
      s.scores[s.winner]++;
      s.msg = win ? `${names[me]} sinks the 8-ball and wins!` : `${names[me]} ${clearedBefore ? 'fouled on' : 'sank'} the 8-ball early — ${names[opp]} wins!`;
      return s;
    }
  }
  if (cueIn) {
    const cue = s.balls.find((b) => b.n === 0);
    cue.on = true; cue.x = -1000; cue.y = -1000;
  }
  // claim groups on an open table
  if (!myGroup && !foul && objIn.length && !wasBreak) {
    const g = groupOf(objIn[0]);
    s.groups[me] = g;
    s.groups[opp] = g === 'solids' ? 'stripes' : 'solids';
  }
  const g = s.groups[me];
  const keepTurn = !foul && (g ? objIn.some((n) => groupOf(n) === g) : objIn.length > 0);
  s.ballInHand = !!foul;
  s.kitchen = false;
  if (!keepTurn) s.turn = opp;
  s.msg = foul ? `${foul} — ${names[opp]} has ball in hand` : keepTurn ? `${names[me]} continues` : `${names[s.turn]}'s turn`;
  s.phase = 'aim';
  return s;
}

export default {
  id: 'pool', minPlayers: 2, maxPlayers: 12, allowSpectators: true,
  create: () => ({ phase: 'lobby', seats: [], turn: 0, starter: 0, balls: rack(), groups: [null, null], ballInHand: true, kitchen: true, breakShot: true, shotNo: 0, lastShot: null, msg: '', winner: null, scores: [0, 0] }),
  action(room, pid, a) {
    const s = room.s;
    const names = s.seats.map((id) => room.players.find((p) => p.id === id)?.name || 'Player');
    if (a.type === 'start' || a.type === 'rematch') {
      if (room.players.length < 2 && !a.solo) return 'Waiting for an opponent';
      if (a.type === 'start' && pid !== room.hostId) return 'Only the host can start';
      s.seats = seatsOf(room, 2);
      names.splice(0, 2, ...s.seats.map((id) => room.players.find((p) => p.id === id)?.name || 'Player'));
      if (a.type === 'rematch') s.starter = 1 - s.starter;
      Object.assign(s, { phase: 'aim', turn: s.starter, balls: rack(), groups: [null, null], ballInHand: true, kitchen: true, breakShot: true, lastShot: null, winner: null });
      s.msg = `${names[s.turn] || 'Player'} to break`;
      return;
    }
    if (a.type === 'shoot') {
      if (s.phase !== 'aim' || s.seats[s.turn] !== pid) return 'Not your shot';
      const p = a.shot || {};
      const sp = Math.hypot(p.vx, p.vy);
      if (!(sp > 0 && sp <= 4200)) return 'Bad shot';
      const cueBall = s.balls.find((b) => b.n === 0);
      if (!p.cue && (cueBall.x < 0 || !cueBall.on)) return 'Place the cue ball first';
      s.shotNo++;
      s.lastShot = { no: s.shotNo, by: pid, vx: +p.vx, vy: +p.vy, spinX: +p.spinX || 0, spinY: +p.spinY || 0, cue: s.ballInHand && p.cue ? { x: +p.cue.x, y: +p.cue.y } : null, before: s.balls };
      s.phase = 'rolling';
      return;
    }
    if (a.type === 'result') {
      if (s.phase !== 'rolling' || s.lastShot?.by !== pid || a.no !== s.shotNo) return 'Stale result';
      if (!Array.isArray(a.balls) || a.balls.length !== 16) return 'Bad result';
      applyShot(s, a.balls.map((b) => ({ n: b.n | 0, x: +b.x, y: +b.y, on: !!b.on })), a.events || {}, names);
      return;
    }
    return 'Unknown action';
  },
};
