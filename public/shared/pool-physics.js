// Deterministic 8-ball physics. Only + - * / and sqrt are used inside the simulation so that every
// browser replays an identical shot from the same inputs (the shooter's result is still authoritative).
export const W = 1000, H = 500, R = 12.5;
export const STEP = 1 / 240;
const C = 36;   // corner pocket mouth (distance from corner along rail)
const S = 25;   // side pocket half-mouth
export const POCKETS = [
  { x: -10, y: -10, r: 30 }, { x: W / 2, y: -20, r: 25 }, { x: W + 10, y: -10, r: 30 },
  { x: -10, y: H + 10, r: 30 }, { x: W / 2, y: H + 20, r: 25 }, { x: W + 10, y: H + 10, r: 30 },
];
// Cushion segments (cushion nose lines + angled pocket jaws).
export const RAILS = [
  // top
  [C, 0, W / 2 - S, 0], [W / 2 + S, 0, W - C, 0],
  // bottom
  [C, H, W / 2 - S, H], [W / 2 + S, H, W - C, H],
  // left / right
  [0, C, 0, H - C], [W, C, W, H - C],
  // corner jaws
  [C, 0, C - 22, -22], [0, C, -22, C - 22],
  [W - C, 0, W - C + 22, -22], [W, C, W + 22, C - 22],
  [C, H, C - 22, H + 22], [0, H - C, -22, H - C + 22],
  [W - C, H, W - C + 22, H + 22], [W, H - C, W + 22, H - C + 22],
  // side jaws
  [W / 2 - S, 0, W / 2 - S + 6, -26], [W / 2 + S, 0, W / 2 + S - 6, -26],
  [W / 2 - S, H, W / 2 - S + 6, H + 26], [W / 2 + S, H, W / 2 + S - 6, H + 26],
];

export const HEAD_X = W * 0.25, FOOT_X = W * 0.73;

export function rack() {
  // Standard 8-ball rack: 8 in the middle, a solid and a stripe in the back corners, rest mixed.
  const order = [1, 9, 2, 10, 8, 3, 11, 4, 12, 5, 6, 14, 13, 7, 15];
  const balls = [{ n: 0, x: HEAD_X, y: H / 2, on: true }];
  let k = 0;
  const dx = R * 2 * 0.8661 + 0.05;
  for (let row = 0; row < 5; row++) {
    for (let i = 0; i <= row; i++) {
      balls.push({ n: order[k++], x: FOOT_X + row * dx, y: H / 2 + (i - row / 2) * (R * 2 + 0.1), on: true });
    }
  }
  return balls;
}

export const isSolid = (n) => n >= 1 && n <= 7;
export const isStripe = (n) => n >= 9 && n <= 15;

/** Simulation of one shot. Feed it the current balls and the cue ball velocity. */
export class PoolSim {
  constructor(balls, shot) {
    this.b = balls.map((b) => ({ n: b.n, x: b.x, y: b.y, vx: 0, vy: 0, on: b.on, sink: 0, roll: 0 }));
    const cue = this.b.find((b) => b.n === 0);
    if (shot.cue) { cue.x = shot.cue.x; cue.y = shot.cue.y; cue.on = true; }
    cue.vx = shot.vx; cue.vy = shot.vy;
    this.spinY = shot.spinY || 0; // + follow, - draw
    this.spinX = shot.spinX || 0; // english
    this.firstHit = null;
    this.railAfter = false;
    this.pocketed = [];
    this.collisions = [];  // sound hooks: {type:'ball'|'rail'|'pocket', v}
    this.t = 0;
    this.done = false;
    this.cueContacted = false;
  }
  step() {
    const dt = STEP;
    const b = this.b;
    this.t += dt;
    for (const p of b) {
      if (!p.on) continue;
      const sp = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
      if (sp > 0) {
        // rolling resistance + slight speed-proportional drag
        const dec = (55 + 0.42 * sp) * dt;
        const ns = sp > dec ? sp - dec : 0;
        const k = ns / sp;
        p.vx *= k; p.vy *= k;
        if (ns < 2.2) { p.vx = 0; p.vy = 0; }
      }
      // english curls cue ball slightly after cushion hits
      p.x += p.vx * dt; p.y += p.vy * dt;
    }
    // ball-ball
    for (let i = 0; i < b.length; i++) {
      const p = b[i]; if (!p.on) continue;
      for (let j = i + 1; j < b.length; j++) {
        const q = b[j]; if (!q.on) continue;
        const dx = q.x - p.x, dy = q.y - p.y;
        const d2 = dx * dx + dy * dy;
        if (d2 >= 4 * R * R || d2 === 0) continue;
        const d = Math.sqrt(d2);
        const nx = dx / d, ny = dy / d;
        const overlap = 2 * R - d;
        p.x -= nx * overlap / 2; p.y -= ny * overlap / 2;
        q.x += nx * overlap / 2; q.y += ny * overlap / 2;
        const rv = (p.vx - q.vx) * nx + (p.vy - q.vy) * ny;
        if (rv <= 0) continue;
        const imp = rv * 0.96;
        p.vx -= imp * nx; p.vy -= imp * ny;
        q.vx += imp * nx; q.vy += imp * ny;
        this.collisions.push({ type: 'ball', v: rv });
        const cueBall = p.n === 0 ? p : q.n === 0 ? q : null;
        if (cueBall) {
          const other = cueBall === p ? q : p;
          if (this.firstHit === null) {
            this.firstHit = other.n;
            // follow / draw: push the cue ball along (or back against) its original line after contact
            const f = this.spinY * rv * 0.62;
            cueBall.vx += nx * (cueBall === p ? f : -f);
            cueBall.vy += ny * (cueBall === p ? f : -f);
          }
          this.cueContacted = true;
        }
      }
    }
    // rails
    for (const p of b) {
      if (!p.on) continue;
      for (const s of RAILS) {
        const ex = s[2] - s[0], ey = s[3] - s[1];
        const len2 = ex * ex + ey * ey;
        let t = ((p.x - s[0]) * ex + (p.y - s[1]) * ey) / len2;
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        const cx = s[0] + ex * t, cy = s[1] + ey * t;
        const dx = p.x - cx, dy = p.y - cy;
        const d2 = dx * dx + dy * dy;
        if (d2 >= R * R || d2 === 0) continue;
        const d = Math.sqrt(d2);
        const nx = dx / d, ny = dy / d;
        p.x += nx * (R - d); p.y += ny * (R - d);
        const vn = p.vx * nx + p.vy * ny;
        if (vn >= 0) continue;
        p.vx -= 1.78 * vn * nx; p.vy -= 1.78 * vn * ny; // restitution ~0.78
        if (p.n === 0 && this.spinX !== 0) {
          // side spin throws the cue ball along the cushion
          const tx = -ny, ty = nx;
          const kick = this.spinX * -vn * 0.35;
          p.vx += tx * kick; p.vy += ty * kick;
          this.spinX *= 0.5;
        }
        if (this.firstHit !== null) this.railAfter = true;
        this.collisions.push({ type: 'rail', v: -vn });
      }
    }
    // pockets
    for (const p of b) {
      if (!p.on) continue;
      for (const k of POCKETS) {
        const dx = p.x - k.x, dy = p.y - k.y;
        if (dx * dx + dy * dy < k.r * k.r) {
          p.on = false; p.vx = 0; p.vy = 0; p.x = k.x; p.y = k.y;
          this.pocketed.push(p.n);
          this.collisions.push({ type: 'pocket', v: 1 });
          break;
        }
      }
      // safety net: anything that escapes the table is pocketed
      if (p.on && (p.x < -40 || p.x > W + 40 || p.y < -40 || p.y > H + 40)) {
        p.on = false; this.pocketed.push(p.n);
      }
    }
    if (b.every((p) => !p.on || (p.vx === 0 && p.vy === 0))) this.done = true;
    if (this.t > 30) this.done = true;
  }
  run() { while (!this.done) this.step(); return this; }
  result() {
    return {
      balls: this.b.map(({ n, x, y, on }) => ({ n, x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100, on })),
      events: { firstHit: this.firstHit, pocketed: this.pocketed.slice(), railAfter: this.railAfter },
    };
  }
}

/** Find where the aim line first touches a ball or cushion — used for the aiming guide. */
export function traceAim(balls, cue, dx, dy) {
  let best = Infinity, hit = null;
  for (const b of balls) {
    if (!b.on || b.n === 0) continue;
    const fx = b.x - cue.x, fy = b.y - cue.y;
    const t = fx * dx + fy * dy;
    if (t <= 0) continue;
    const perp2 = fx * fx + fy * fy - t * t;
    const rr = 4 * R * R;
    if (perp2 > rr) continue;
    const d = t - Math.sqrt(rr - perp2);
    if (d < best) { best = d; hit = b; }
  }
  // cushion
  let railT = Infinity;
  const lo = R, hiX = W - R, hiY = H - R;
  if (dx > 0) railT = Math.min(railT, (hiX - cue.x) / dx);
  if (dx < 0) railT = Math.min(railT, (lo - cue.x) / dx);
  if (dy > 0) railT = Math.min(railT, (hiY - cue.y) / dy);
  if (dy < 0) railT = Math.min(railT, (lo - cue.y) / dy);
  if (best < railT) {
    const gx = cue.x + dx * best, gy = cue.y + dy * best;
    let nx = hit.x - gx, ny = hit.y - gy;
    const nl = Math.sqrt(nx * nx + ny * ny); nx /= nl; ny /= nl;
    // cue ball deflects along the tangent line
    const dot = dx * nx + dy * ny;
    let tx = dx - dot * nx, ty = dy - dot * ny;
    const tl = Math.sqrt(tx * tx + ty * ty) || 1; tx /= tl; ty /= tl;
    return { ghost: { x: gx, y: gy }, ball: hit, objDir: { x: nx, y: ny }, cueDir: { x: tx, y: ty }, cut: dot };
  }
  return { ghost: { x: cue.x + dx * railT, y: cue.y + dy * railT }, ball: null };
}

export function validCuePlacement(balls, x, y, kitchen) {
  if (x < R || x > W - R || y < R || y > H - R) return false;
  if (kitchen && x > HEAD_X) return false;
  return balls.every((b) => !b.on || b.n === 0 || (b.x - x) ** 2 + (b.y - y) ** 2 >= (2 * R + 1) ** 2);
}
