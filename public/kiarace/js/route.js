// Kia Quiz Race — race route on Redline Heat's street grid. Pure math, shared by the server and the browser.
// The city is a 13 x 13 grid of intersections ("nodes") 150 m apart; node (i, j) sits at (L(i), L(j)).
export const GRID_B = 150, GRID_N = 12;
export const nodeXZ = (i, j) => [(i - GRID_N / 2) * GRID_B, (j - GRID_N / 2) * GRID_B];
export const GATE_R = 16; // metres from a checkpoint's centre that count as "at the gate"

function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/**
 * A self-avoiding walk through the grid, with a checkpoint every `gap` nodes and the finish on the last node.
 * Returns { seed, nodes: [[i,j],...], pts: [[x,z],...], cps: [nodeIndex,...] } — the last entry of cps is the finish.
 */
export function makeRoute(seed, checkpoints, gap = 3) {
  const R = rng(seed);
  const steps = (checkpoints + 1) * gap; // checkpoints, then one more stretch to the finish
  const inGrid = (i, j) => i >= 0 && i <= GRID_N && j >= 0 && j <= GRID_N;
  const D = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (let tries = 0; tries < 4000; tries++) {
    const start = [1 + Math.floor(R() * (GRID_N - 1)), 1 + Math.floor(R() * (GRID_N - 1))];
    const d0 = D[Math.floor(R() * 4)];
    // the grid behind the start must exist so the grid of cars has a road to sit on
    if (!inGrid(start[0] - d0[0], start[1] - d0[1])) continue;
    const nodes = [start], seen = new Set([start.join(',')]); let dir = d0, ok = true, run = 0;
    for (let s = 0; s < steps; s++) {
      const cur = nodes[nodes.length - 1];
      const opts = D.filter(d => !(d[0] === -dir[0] && d[1] === -dir[1]))
        .map(d => [d, [cur[0] + d[0], cur[1] + d[1]]])
        .filter(([, n]) => inGrid(n[0], n[1]) && !seen.has(n.join(',')));
      if (s === 0) { const f = opts.find(([d]) => d === d0); if (!f) { ok = false; break; } nodes.push(f[1]); seen.add(f[1].join(',')); run = 1; continue; }
      if (!opts.length) { ok = false; break; }
      // prefer straights for a few blocks, then turn: makes for flowing street racing
      const straight = opts.find(([d]) => d[0] === dir[0] && d[1] === dir[1]);
      let pick;
      if (straight && (run < 2 || R() < 0.45)) pick = straight; else pick = opts[Math.floor(R() * opts.length)];
      run = pick[0][0] === dir[0] && pick[0][1] === dir[1] ? run + 1 : 1;
      dir = pick[0]; nodes.push(pick[1]); seen.add(pick[1].join(','));
    }
    if (!ok) continue;
    const cps = []; for (let k = 1; k <= checkpoints + 1; k++) cps.push(k * gap);
    return { seed, nodes, pts: nodes.map(([i, j]) => nodeXZ(i, j)), cps };
  }
  throw new Error('could not build a route');
}

/** Cumulative distance (metres) at each route point. */
export function routeDist(route) {
  const d = [0]; for (let k = 1; k < route.pts.length; k++) { const a = route.pts[k - 1], b = route.pts[k]; d.push(d[k - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  return d;
}

/**
 * Progress along the route in segment units (2.5 = halfway between point 2 and 3).
 * Searches only near `hint` and never past `maxPt` (the next uncleared checkpoint), so nobody can skip a gate.
 */
export function progressAt(route, x, z, hint = 0, maxPt = Infinity) {
  const P = route.pts; const last = Math.min(P.length - 1, maxPt);
  let best = hint, bd = Infinity;
  const lo = Math.max(0, Math.floor(hint) - 2), hi = Math.min(last - 1, Math.floor(hint) + 3);
  for (let k = lo; k <= hi; k++) {
    const a = P[k], b = P[k + 1]; const vx = b[0] - a[0], vz = b[1] - a[1]; const l2 = vx * vx + vz * vz || 1;
    const t = Math.max(0, Math.min(1, ((x - a[0]) * vx + (z - a[1]) * vz) / l2));
    const px = a[0] + vx * t, pz = a[1] + vz * t; const d = Math.hypot(x - px, z - pz);
    if (d < bd) { bd = d; best = k + t; }
  }
  return Math.min(best, last);
}

/** Start grid slot for car number n: three abreast, rows behind the start node, facing the first leg. */
export function gridSlot(route, n) {
  const [ax, az] = route.pts[0], [bx, bz] = route.pts[1];
  const L = Math.hypot(bx - ax, bz - az); const fx = (bx - ax) / L, fz = (bz - az) / L; const rx = fz, rz = -fx;
  const lane = (n % 3) - 1, row = Math.floor(n / 3) % 10;
  const back = 14 + row * 8, side = lane * 4;
  return { x: ax - fx * back + rx * side, z: az - fz * back + rz * side, yaw: Math.atan2(fx, fz) };
}
