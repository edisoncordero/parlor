import { seatsOf } from '../util.js';

const ALL = () => Array(10).fill(true);

/** Cumulative frame totals (null where not yet determinable). frames = [[r1,r2],[...],...,[r1,r2,r3]] */
export function bowlingScore(frames) {
  const rolls = frames.flat();
  const out = [];
  let idx = 0, total = 0;
  for (let f = 0; f < 10; f++) {
    const fr = frames[f];
    if (!fr || fr.length === 0) { out.push(null); continue; }
    let val = null;
    if (f < 9) {
      if (fr[0] === 10) {
        if (rolls[idx + 1] !== undefined && rolls[idx + 2] !== undefined) val = 10 + rolls[idx + 1] + rolls[idx + 2];
        idx += 1;
      } else if (fr.length === 2) {
        if (fr[0] + fr[1] === 10) { if (rolls[idx + 2] !== undefined) val = 10 + rolls[idx + 2]; }
        else val = fr[0] + fr[1];
        idx += 2;
      } else { idx += fr.length; }
    } else {
      const done = fr.length === 3 || (fr.length === 2 && fr[0] + fr[1] < 10);
      if (done) val = fr.reduce((a, b) => a + b, 0);
    }
    if (val === null) { out.push(null); for (let k = f + 1; k < 10; k++) out.push(null); return out; }
    total += val; out.push(total);
  }
  return out;
}
/** Marks for the score sheet: X, /, –, digits. */
export function frameMarks(fr) {
  if (!fr) return [];
  const m = [];
  let up = 10, fresh = true;
  for (const v of fr) {
    if (fresh && v === 10) { m.push('X'); continue; }
    if (!fresh && v === up) { m.push('/'); up = 10; fresh = true; continue; }
    m.push(v === 0 ? '–' : String(v));
    up -= v; fresh = false;
  }
  return m;
}

export default {
  id: 'bowling', minPlayers: 1, maxPlayers: 4, allowSpectators: true,
  create: () => ({ phase: 'lobby', seats: [], cur: 0, frame: 0, frames: {}, standing: ALL(), throwNo: 0, lastThrow: null, lastKnock: null, winner: null }),
  action(room, pid, a) {
    const s = room.s;
    if (a.type === 'start' || a.type === 'rematch') {
      if (a.type === 'start' && pid !== room.hostId) return 'Only the host can start';
      s.seats = seatsOf(room, 4);
      s.frames = Object.fromEntries(s.seats.map((id) => [id, []]));
      Object.assign(s, { phase: 'aim', cur: 0, frame: 0, standing: ALL(), lastThrow: null, lastKnock: null, winner: null });
      return;
    }
    if (a.type === 'throw') {
      if (s.phase !== 'aim' || s.seats[s.cur] !== pid) return 'Not your turn';
      s.throwNo++;
      s.lastThrow = { no: s.throwNo, by: pid, p: a.p };
      s.phase = 'rolling';
      return;
    }
    if (a.type === 'result') {
      if (s.phase !== 'rolling' || s.lastThrow?.by !== pid || a.no !== s.throwNo) return 'Stale';
      const knocked = (a.knocked || []).filter((i) => i >= 0 && i < 10 && s.standing[i]);
      knocked.forEach((i) => { s.standing[i] = false; });
      const n = knocked.length;
      const fr = s.frames[pid][s.frame] || (s.frames[pid][s.frame] = []);
      fr.push(n);
      s.lastKnock = { by: pid, n, roll: fr.length, frame: s.frame, strike: fr.length === 1 && n === 10, spare: fr.length === 2 && fr[0] !== 10 && fr[0] + fr[1] === 10 };
      let turnOver = false;
      if (s.frame < 9) {
        turnOver = n === 10 && fr.length === 1 ? true : fr.length === 2;
      } else {
        const sum2 = fr.length >= 2 ? fr[0] + fr[1] : 0;
        if (fr.length === 1 && fr[0] === 10) s.standing = ALL();
        if (fr.length === 2 && (fr[0] === 10 ? fr[1] === 10 : sum2 === 10)) s.standing = ALL();
        if (fr.length === 2 && sum2 < 10 && fr[0] !== 10) turnOver = true;
        if (fr.length === 3) turnOver = true;
      }
      if (turnOver) {
        s.standing = ALL();
        s.cur++;
        if (s.cur >= s.seats.length) { s.cur = 0; s.frame++; }
        if (s.frame >= 10) {
          s.phase = 'over';
          let best = -1;
          for (const id of s.seats) {
            const t = bowlingScore(s.frames[id])[9] || 0;
            if (t > best) { best = t; s.winner = id; }
          }
          return;
        }
      }
      s.phase = 'aim';
      return;
    }
    return 'Unknown action';
  },
};
