// Redline Heat — parametric car modeller.
// Each model is described by its real-world dimensions (length, width, height, wheelbase, overhang, tyre size)
// plus a side profile (nose / hood / cowl / roof / deck / tail heights and positions) and styling tags.
// The body is a lofted superellipse shell; the greenhouse is a second loft split into paint, glass and trim groups.
import * as THREE from 'three';

// z = 0 at the car's centre, +z = front. Heights in metres from the ground.
// fo = front overhang, cowl = windshield base z, roofF/roofR = roof start/end z, deck = rear-glass base z.
export const MODELS = {
  rx7:       { L: 4.295, W: 1.76, wb: 2.425, fo: 0.82, wr: 0.315, tw: 0.235, sill: 0.15, nose: 0.48, hoodF: 0.6, belt: 0.84, beltR: 0.88, deckH: 0.9, tailH: 0.86, roof: 1.23, cowl: 0.38, roofF: -0.18, roofR: -0.7, deck: -1.62, ns: 2.8, tumble: 0.1, bulge: 0.04, fender: 0.05, cab: 0.74, head: 'popup', tail: 'roundBar', grille: 'mouth', wing: 'hoop', exhaust: 'dual', rim: '5', caliper: 0xb02020 },
  s2000:     { L: 4.135, W: 1.75, wb: 2.4, fo: 0.8, wr: 0.32, tw: 0.225, sill: 0.15, nose: 0.55, hoodF: 0.7, belt: 0.86, beltR: 0.9, deckH: 0.92, tailH: 0.9, roof: 1.25, cowl: 0.22, roofF: -0.28, roofR: -0.72, deck: -1.08, ns: 3.4, tumble: 0.12, bulge: 0.03, fender: 0.02, cab: 0.72, softTop: true, head: 'slimAngular', tail: 'wedge', grille: 'mouth', exhaust: 'dual', rim: '5', blackPillars: true },
  mustang:   { L: 4.765, W: 1.88, wb: 2.72, fo: 0.93, wr: 0.34, tw: 0.245, sill: 0.18, nose: 0.78, hoodF: 0.92, belt: 0.99, beltR: 1.03, deckH: 1.04, tailH: 1.0, roof: 1.38, cowl: 0.32, roofF: -0.26, roofR: -0.95, deck: -1.55, ns: 4.6, tumble: 0.1, bulge: 0.02, fender: 0.0, cab: 0.75, head: 'round', tail: 'tri', grille: 'wideRound', exhaust: 'dual', rim: '5', blackPillars: true },
  golf:      { L: 4.216, W: 1.759, wb: 2.578, fo: 0.88, wr: 0.32, tw: 0.225, sill: 0.17, nose: 0.68, hoodF: 0.84, belt: 0.98, beltR: 1.0, deckH: 1.0, tailH: 0.98, roof: 1.466, cowl: 0.74, roofF: 0.05, roofR: -1.62, deck: -1.95, ns: 4.2, tumble: 0.12, bulge: 0.02, fender: 0.0, cab: 0.8, head: 'slim', tail: 'wedge', grille: 'honeycomb', exhaust: 'dual', rim: '10', blackPillars: true, bPillar: -0.42, caliper: 0xc01818 },
  eclipse:   { L: 4.565, W: 1.835, wb: 2.575, fo: 0.95, wr: 0.33, tw: 0.235, sill: 0.17, nose: 0.6, hoodF: 0.78, belt: 0.95, beltR: 1.0, deckH: 1.02, tailH: 0.98, roof: 1.36, cowl: 0.58, roofF: -0.06, roofR: -0.62, deck: -1.75, ns: 3.0, tumble: 0.12, bulge: 0.05, fender: 0.03, cab: 0.74, head: 'teardrop', tail: 'bar', grille: 'mouth', exhaust: 'dual', rim: '7' },
  sti:       { L: 4.465, W: 1.74, wb: 2.525, fo: 0.92, wr: 0.32, tw: 0.225, sill: 0.17, nose: 0.66, hoodF: 0.82, belt: 0.98, beltR: 1.0, deckH: 1.02, tailH: 1.0, roof: 1.425, cowl: 0.45, roofF: -0.15, roofR: -1.0, deck: -1.45, ns: 4.2, tumble: 0.12, bulge: 0.03, fender: 0.0, cab: 0.78, head: 'teardrop', tail: 'wedge', grille: 'wideBar', scoop: true, wing: 'tallSedan', exhaust: 'single', rim: 'mesh', rimColor: 0xc8a24a, blackPillars: true, bPillar: -0.5, caliper: 0xd0b020 },
  skyline:   { L: 4.6, W: 1.785, wb: 2.665, fo: 0.9, wr: 0.33, tw: 0.245, sill: 0.15, nose: 0.62, hoodF: 0.8, belt: 0.95, beltR: 0.99, deckH: 1.0, tailH: 0.98, roof: 1.36, cowl: 0.55, roofF: -0.06, roofR: -0.95, deck: -1.5, ns: 4.8, tumble: 0.1, bulge: 0.04, fender: 0.0, cab: 0.76, head: 'slimAngular', tail: 'quadRound', grille: 'wideBar', wing: 'gt', exhaust: 'single', rim: '6', blackPillars: true, caliper: 0xd0b020 },
  elise:     { L: 3.785, W: 1.72, wb: 2.3, fo: 0.75, wr: 0.3, tw: 0.215, sill: 0.13, nose: 0.42, hoodF: 0.6, belt: 0.79, beltR: 0.85, deckH: 0.9, tailH: 0.92, roof: 1.117, cowl: 0.55, roofF: 0.08, roofR: -0.35, deck: -0.85, ns: 2.7, tumble: 0.12, bulge: 0.07, fender: 0.07, cab: 0.7, head: 'teardrop', tail: 'quadRound', grille: 'mouth', sideIntake: true, wing: 'ducktail', exhaust: 'center', rim: '6', softTop: true, blackPillars: true },
  m3gtr:     { L: 4.49, W: 1.88, wb: 2.73, fo: 0.82, wr: 0.33, tw: 0.275, sill: 0.1, nose: 0.52, hoodF: 0.77, belt: 0.92, beltR: 0.97, deckH: 0.98, tailH: 0.94, roof: 1.29, cowl: 0.55, roofF: -0.05, roofR: -0.95, deck: -1.45, ns: 4.3, tumble: 0.1, bulge: 0.08, fender: 0.02, cab: 0.74, head: 'twinRound', tail: 'wedge', grille: 'kidney', wing: 'gt', splitter: true, exhaust: 'side', rim: 'mesh', blackPillars: true, caliper: 0xc01818 },
  sl65:      { L: 4.535, W: 1.83, wb: 2.56, fo: 0.95, wr: 0.34, tw: 0.255, sill: 0.16, nose: 0.6, hoodF: 0.75, belt: 0.92, beltR: 0.98, deckH: 1.0, tailH: 0.98, roof: 1.3, cowl: 0.15, roofF: -0.35, roofR: -0.82, deck: -1.3, ns: 3.6, tumble: 0.1, bulge: 0.03, fender: 0.01, cab: 0.72, head: 'twinOval', tail: 'wedge', grille: 'bigHorizontal', exhaust: 'quad', rim: '5', caliper: 0x888888 },
  z06:       { L: 4.46, W: 1.93, wb: 2.685, fo: 0.95, wr: 0.34, tw: 0.285, sill: 0.13, nose: 0.47, hoodF: 0.62, belt: 0.86, beltR: 0.95, deckH: 0.98, tailH: 0.95, roof: 1.25, cowl: 0.12, roofF: -0.45, roofR: -1.0, deck: -1.6, ns: 3.4, tumble: 0.12, bulge: 0.05, fender: 0.06, cab: 0.7, head: 'slim', tail: 'quadRound', grille: 'mouth', exhaust: 'quad', rim: '5', wing: 'lip', caliper: 0xc01818 },
  db9:       { L: 4.71, W: 1.875, wb: 2.745, fo: 0.92, wr: 0.35, tw: 0.255, sill: 0.15, nose: 0.6, hoodF: 0.72, belt: 0.9, beltR: 0.98, deckH: 1.0, tailH: 0.98, roof: 1.27, cowl: 0.25, roofF: -0.3, roofR: -0.85, deck: -1.55, ns: 3.2, tumble: 0.12, bulge: 0.05, fender: 0.04, cab: 0.72, head: 'teardrop', tail: 'slim', grille: 'aston', wing: 'ducktail', exhaust: 'dual', rim: '10', caliper: 0x222222 },
  gt2:       { L: 4.47, W: 1.85, wb: 2.35, fo: 0.95, wr: 0.33, tw: 0.27, sill: 0.13, nose: 0.53, hoodF: 0.64, belt: 0.88, beltR: 0.95, deckH: 1.0, tailH: 0.95, roof: 1.28, cowl: 0.45, roofF: -0.25, roofR: -0.62, deck: -1.65, ns: 2.8, tumble: 0.14, bulge: 0.09, fender: 0.1, cab: 0.7, head: 'round', headRake: 0.9, tail: 'wedge', grille: 'triIntake', wing: 'twoTier', exhaust: 'center', rim: '5', caliper: 0xd0b020 },
  viper:     { L: 4.46, W: 1.91, wb: 2.51, fo: 0.9, wr: 0.34, tw: 0.3, sill: 0.13, nose: 0.53, hoodF: 0.68, belt: 0.87, beltR: 0.95, deckH: 0.97, tailH: 0.95, roof: 1.21, cowl: -0.18, roofF: -0.62, roofR: -0.95, deck: -1.35, ns: 3.4, tumble: 0.12, bulge: 0.05, fender: 0.08, cab: 0.7, head: 'cat', headRake: 0.7, tail: 'wedge', grille: 'mouth', vents: true, exhaust: 'side', rim: '10', wing: 'lip', caliper: 0xc01818 },
  r8:        { L: 4.435, W: 1.904, wb: 2.65, fo: 0.95, wr: 0.345, tw: 0.27, sill: 0.13, nose: 0.5, hoodF: 0.64, belt: 0.84, beltR: 0.98, deckH: 1.0, tailH: 0.98, roof: 1.252, cowl: 0.62, roofF: -0.12, roofR: -0.6, deck: -1.25, ns: 3.8, tumble: 0.14, bulge: 0.05, fender: 0.03, cab: 0.72, head: 'slim', headRake: 0.6, tail: 'slim', grille: 'single', sideblade: true, exhaust: 'dualOval', rim: '10', caliper: 0xc01818 },
  c8:        { L: 4.685, W: 2.025, wb: 2.725, fo: 1.0, wr: 0.35, tw: 0.3, sill: 0.12, nose: 0.47, hoodF: 0.6, belt: 0.82, beltR: 0.96, deckH: 1.0, tailH: 0.98, roof: 1.22, cowl: 0.75, roofF: -0.05, roofR: -0.6, deck: -1.3, ns: 4.5, tumble: 0.14, bulge: 0.05, fender: 0.05, cab: 0.7, head: 'slim', headRake: 0.8, tail: 'slim', grille: 'triIntake', sideIntake: true, wing: 'gt', exhaust: 'quad', rim: '10', rimColor: 0x111111, caliper: 0xc01818 },
  murcielago:{ L: 4.61, W: 2.058, wb: 2.665, fo: 1.05, wr: 0.345, tw: 0.33, sill: 0.12, nose: 0.42, hoodF: 0.58, belt: 0.8, beltR: 0.95, deckH: 1.0, tailH: 0.98, roof: 1.135, cowl: 0.95, roofF: 0.08, roofR: -0.55, deck: -1.2, ns: 6, tumble: 0.16, bulge: 0.04, fender: 0.06, cab: 0.7, head: 'wedge', headRake: 1.0, tail: 'cShape', grille: 'triIntake', sideIntake: true, wing: 'active', exhaust: 'centerHex', rim: '5', caliper: 0xd0b020 },
  f8:        { L: 4.611, W: 1.979, wb: 2.65, fo: 1.0, wr: 0.34, tw: 0.33, sill: 0.12, nose: 0.42, hoodF: 0.58, belt: 0.8, beltR: 0.95, deckH: 1.0, tailH: 0.98, roof: 1.12, cowl: 0.95, roofF: 0.08, roofR: -0.55, deck: -1.2, ns: 6, tumble: 0.16, bulge: 0.04, fender: 0.06, cab: 0.7, head: 'wedge', headRake: 1.0, tail: 'cShape', grille: 'triIntake', sideIntake: true, wing: '', exhaust: 'dual', rim: '5', caliper: 0xf2c418 },
  gallardo:  { L: 4.30, W: 1.90, wb: 2.56, fo: 0.92, wr: 0.335, tw: 0.33, sill: 0.12, nose: 0.42, hoodF: 0.58, belt: 0.8, beltR: 0.95, deckH: 1.0, tailH: 0.98, roof: 1.165, cowl: 0.95, roofF: 0.08, roofR: -0.55, deck: -1.2, ns: 6, tumble: 0.16, bulge: 0.04, fender: 0.06, cab: 0.7, head: 'wedge', headRake: 1.0, tail: 'cShape', grille: 'triIntake', sideIntake: true, wing: 'active', exhaust: 'centerHex', rim: '5', caliper: 0xd0b020 },
  // police & civilian
  crownvic:  { pf: 11, pr: 12, L: 5.38, W: 1.99, wb: 2.91, fo: 1.0, wr: 0.36, tw: 0.235, sill: 0.2, nose: 0.78, hoodF: 0.9, belt: 1.0, beltR: 1.03, deckH: 1.04, tailH: 1.0, roof: 1.47, cowl: 0.8, roofF: 0.18, roofR: -0.85, deck: -1.35, ns: 5.5, tumble: 0.08, bulge: 0.0, fender: 0.0, cab: 0.8, head: 'box', tail: 'box', grille: 'bigHorizontal', exhaust: 'dual', rim: 'steel', bPillar: -0.3, blackPillars: true },
  charger:   { pf: 11, pr: 12, L: 5.08, W: 1.89, wb: 3.05, fo: 0.95, wr: 0.37, tw: 0.245, sill: 0.2, nose: 0.82, hoodF: 0.98, belt: 1.08, beltR: 1.12, deckH: 1.12, tailH: 1.08, roof: 1.48, cowl: 0.55, roofF: -0.08, roofR: -1.05, deck: -1.6, ns: 5, tumble: 0.1, bulge: 0.02, fender: 0.0, cab: 0.76, head: 'box', tail: 'wedge', grille: 'bigHorizontal', exhaust: 'dual', rim: '5', bPillar: -0.6, blackPillars: true },
  tahoe:     { pf: 11, pr: 12, L: 5.13, W: 2.0, wb: 2.95, fo: 0.92, wr: 0.4, tw: 0.265, sill: 0.36, nose: 1.02, hoodF: 1.18, belt: 1.32, beltR: 1.35, deckH: 1.36, tailH: 1.34, roof: 1.95, cowl: 1.0, roofF: 0.48, roofR: -2.25, deck: -2.38, ns: 6, tumble: 0.07, bulge: 0.02, fender: 0.0, cab: 0.86, head: 'box', tail: 'box', grille: 'bigHorizontal', exhaust: 'single', rim: '6', bPillar: -0.1, cPillar: -1.4, blackPillars: true },
  camry:     { pf: 11, pr: 12, L: 4.805, W: 1.795, wb: 2.72, fo: 0.95, wr: 0.32, tw: 0.215, sill: 0.18, nose: 0.7, hoodF: 0.82, belt: 0.98, beltR: 1.02, deckH: 1.04, tailH: 1.0, roof: 1.47, cowl: 0.62, roofF: 0.0, roofR: -0.95, deck: -1.5, ns: 4.2, tumble: 0.1, bulge: 0.0, fender: 0.0, cab: 0.78, head: 'teardrop', tail: 'wedge', grille: 'wideBar', exhaust: 'single', rim: 'cap', bPillar: -0.42, blackPillars: true },
  civic:     { L: 4.5, W: 1.75, wb: 2.7, fo: 0.9, wr: 0.31, tw: 0.205, sill: 0.17, nose: 0.66, hoodF: 0.78, belt: 0.95, beltR: 0.99, deckH: 1.0, tailH: 0.97, roof: 1.43, cowl: 0.92, roofF: 0.06, roofR: -0.9, deck: -1.45, ns: 3.6, tumble: 0.12, bulge: 0.0, fender: 0.0, cab: 0.77, head: 'slim', tail: 'wedge', grille: 'wideBar', exhaust: 'single', rim: 'cap', bPillar: -0.38, blackPillars: true },
  f150:      { pf: 11, pr: 12, L: 5.6, W: 2.0, wb: 3.4, fo: 0.95, wr: 0.42, tw: 0.265, sill: 0.4, nose: 1.05, hoodF: 1.24, belt: 1.32, beltR: 1.32, deckH: 1.26, tailH: 1.24, roof: 1.92, cowl: 1.05, roofF: 0.55, roofR: -0.62, deck: -0.68, ns: 7, tumble: 0.06, bulge: 0.02, fender: 0.0, cab: 0.86, head: 'box', tail: 'box', grille: 'bigHorizontal', bed: true, exhaust: 'single', rim: '6', bPillar: 0.0, blackPillars: true },
  transit:   { pf: 11, pr: 12, L: 5.3, W: 2.0, wb: 3.3, fo: 0.95, wr: 0.38, tw: 0.235, sill: 0.3, nose: 0.95, hoodF: 1.15, belt: 1.25, beltR: 1.25, deckH: 2.26, tailH: 2.24, roof: 2.3, cowl: 1.45, roofF: 0.88, roofR: 0.62, deck: 0.56, ns: 7, tumble: 0.05, bulge: 0.0, fender: 0.0, cab: 0.92, head: 'box', tail: 'box', grille: 'wideBar', exhaust: 'single', rim: 'steel' },
};

// ---------- math helpers ----------
function curve(pts) { // monotone cubic Hermite through [z,y] points
  pts = pts.map(p => [...p]).sort((a, b) => a[0] - b[0]);
  for (let i = 1; i < pts.length; i++) if (pts[i][0] - pts[i - 1][0] < 1e-3) pts[i][0] = pts[i - 1][0] + 1e-3;
  const n = pts.length, xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), d = [], m = new Array(n);
  for (let i = 0; i < n - 1; i++) d[i] = (ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]);
  m[0] = d[0]; m[n - 1] = d[n - 2]; for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  for (let i = 0; i < n - 1; i++) { if (d[i] === 0) { m[i] = m[i + 1] = 0; continue; } const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b; if (s > 9) { const t = 3 / Math.sqrt(s); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; } }
  return (z) => { if (z <= xs[0]) return ys[0]; if (z >= xs[n - 1]) return ys[n - 1]; let i = 0; while (z > xs[i + 1]) i++; const h = xs[i + 1] - xs[i], t = (z - xs[i]) / h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1]; };
}
const sgnPow = (v, p) => Math.sign(v) * Math.pow(Math.abs(v), p);

function makeFns(m0) { let m = m0;
  const h = m.L / 2, fa = h - m.fo, ra = fa - m.wb;
  const T = curve([[h, m.nose], [h - 0.1, m.nose + (m.hoodF - m.nose) * 0.55], [h - 0.32, m.hoodF], [(h - 0.32 + m.cowl) / 2, (m.hoodF + m.belt) / 2 + 0.01], [m.cowl, m.belt], [m.deck, m.beltR], [m.deck - 0.06, m.deckH], [(m.deck - h) / 2, (m.deckH + m.tailH) / 2 + 0.01], [-h + 0.12, m.tailH], [-h, m.tailH - 0.1]]);
  const Bb = curve([[h, m.sill + 0.13], [h - 0.25, m.sill + 0.05], [fa, m.sill], [ra, m.sill], [-h + 0.3, m.sill + 0.06], [-h, m.sill + 0.16]]);
  const R = m.wr + 0.065;
  const arch = (z) => { let a = 0; for (const zc of [fa, ra]) { const d = z - zc; if (Math.abs(d) < R) a = Math.max(a, m.wr * 0.98 + Math.sqrt(R * R - d * d)); } return a; };
  const fender = (z) => m.fender * (Math.exp(-((((z - fa) / 0.55)) ** 2)) + 1.15 * Math.exp(-((((z - ra) / 0.6)) ** 2)));
  const B = (z) => Math.min(T(z) + fender(z) * 0.8 - 0.12, Math.max(Bb(z), arch(z)));
  const pf = m.pf || 7, pr = m.pr || 8;
  const HW = (z) => { const zn = Math.min(1, Math.abs(z) / h), p = z > 0 ? pf : pr; const base = Math.pow(Math.max(0, 1 - Math.pow(zn, p)), 1 / p); return m.W / 2 * (base * (1 - m.bulge) + m.bulge * base * (Math.exp(-((((z - fa) / 0.65)) ** 2)) + Math.exp(-((((z - ra) / 0.7)) ** 2)))) + 0; };
  const ns = Math.min(8, (m.ns || 4) + 1.6); m = { ...m, tumble: m.tumble * 0.6 };
  const ring = (z, t) => { // t in [-pi/2, 3pi/2)
    const top = T(z), bot = B(z), fr = fender(z), hw = HW(z); const mid = (top + bot) / 2, hh = Math.max(0.01, (top - bot) / 2);
    const c = Math.cos(t), s = Math.sin(t);
    let x = hw * sgnPow(c, 2 / ns), y = mid + hh * sgnPow(s, 2 / ns);
    if (s > 0) { x *= 1 - m.tumble * s * s; y += fr * Math.pow(Math.abs(c), 0.9) * Math.sqrt(s); } else x *= 1 - 0.08 * s * s;
    return [x, y];
  };
  // body surface x at height y (right side)
  const sideX = (z, y) => { const top = T(z), bot = B(z), hw = HW(z); const mid = (top + bot) / 2, hh = Math.max(0.01, (top - bot) / 2); const v = Math.max(-1, Math.min(1, (y - mid) / hh)); const s = sgnPow(v, ns / 2); const c = Math.sqrt(Math.max(0, 1 - s * s)); let x = hw * Math.pow(c, 2 / ns); if (s > 0) x *= 1 - m.tumble * s * s; else x *= 1 - 0.08 * s * s; return x; };
  const frontZ = (x, y) => { for (let z = h; z > 0; z -= 0.004) { if (y < B(z) || y > T(z) + fender(z) * 0.6) continue; if (sideX(z, y) >= x) return z; } return h - 0.3; };
  const rearZ = (x, y) => { for (let z = -h; z < 0; z += 0.004) { if (y < B(z) || y > T(z) + fender(z) * 0.6) continue; if (sideX(z, y) >= x) return z; } return -h + 0.3; };
  // greenhouse top
  const GT = curve([[m.cowl, m.belt - 0.02], [m.cowl + (m.roofF - m.cowl) * 0.45, m.belt + (m.roof - m.belt) * 0.6], [m.roofF, m.roof - 0.02], [(m.roofF + m.roofR) / 2, m.roof], [m.roofR, m.roof - 0.02], [m.roofR + (m.deck - m.roofR) * 0.5, m.roof - (m.roof - m.deckH) * 0.56], [m.deck, Math.min(m.deckH, m.roof) - 0.02]]);
  return { h, fa, ra, T, B, HW, ring, sideX, frontZ, rearZ, GT, fender, ns };
}

// ---------- geometry builders ----------
function bodyGeo(m, F) {
  const NS = 84, NR = 36; const pos = [], uvs = [], dark = [];
  for (let i = 0; i <= NS; i++) {
    const u = i / NS; const z = F.h * Math.sin((u * 2 - 1) * Math.PI / 2) * 0.9995;
    for (let j = 0; j <= NR; j++) { const t = -Math.PI / 2 + Math.PI * 2 * j / NR; const [x, y] = F.ring(z, t); pos.push(x, y, z); uvs.push(u, j / NR); dark.push(Math.sin(t) < -0.5 ? 1 : 0); }
  }
  const a = [], b = []; const row = NR + 1;
  for (let i = 0; i < NS; i++) for (let j = 0; j < NR; j++) { const p0 = i * row + j, p1 = p0 + 1, p2 = p0 + row, p3 = p2 + 1; const tri = [[p0, p1, p2], [p1, p3, p2]]; for (const t of tri) (t.every(k => dark[k]) ? b : a).push(...t); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex([...a, ...b]); g.addGroup(0, a.length, 0); g.addGroup(a.length, b.length, 1); g.computeVertexNormals(); return g;
}
function cabinGeo(m, F) {
  const NS = 44; const side = 6, arc = 14; const NR = side * 2 + arc; const pos = [], cls = [];
  const z0 = m.cowl, z1 = m.deck;
  for (let i = 0; i <= NS; i++) {
    const z = z0 + (z1 - z0) * i / NS; const yb = F.T(z) - 0.05; const yt = Math.max(yb + 0.005, F.GT(z));
    const wb = F.sideX(z, yb) * 0.995, wt = Math.max(0.05, F.HW(z) * m.cab); const rr = Math.min(0.11, (yt - yb) * 0.35);
    const pts = [];
    for (let k = 0; k < side; k++) { const f = k / side; pts.push([-(wb + (wt - wb) * f), yb + (yt - rr - yb) * f, 'side']); }
    for (let k = 0; k <= arc; k++) { const th = Math.PI - Math.PI * k / arc; const c = Math.cos(th), s = Math.sin(th); pts.push([wt * sgnPow(c, 0.45), yt - rr + rr * Math.pow(s, 0.6), k === 0 || k === arc ? 'edge' : 'top']); }
    for (let k = side - 1; k >= 0; k--) { const f = k / side; pts.push([(wb + (wt - wb) * f), yb + (yt - rr - yb) * f, 'side']); }
    const wsEnd = m.roofF, rgStart = m.roofR;
    pts.forEach(([x, y, kind], j) => {
      pos.push(x, y, z);
      let c = 0; // 0 paint, 1 glass, 2 trim
      const jj = j < side ? j : j > side + arc ? NR - j : -1;
      if (kind === 'top' && (z > wsEnd + 0.03 || z < rgStart - 0.03)) c = 1; // windshield / rear glass
      else if (kind === 'side' && jj >= 1 && z < z0 - 0.1 && z > z1 + 0.12 && y < F.GT(z) - rr - 0.02) { c = 1; if ((m.bPillar != null && Math.abs(z - m.bPillar) < 0.045) || (m.cPillar != null && Math.abs(z - m.cPillar) < 0.06)) c = 2; }
      else if (kind !== 'top' && m.blackPillars) c = 2;
      if (m.softTop && kind !== 'side' && !(c === 1)) c = 2;
      cls.push(c);
    });
  }
  const row = NR + 1, groups = [[], [], []];
  for (let i = 0; i < NS; i++) for (let j = 0; j < NR; j++) { const p0 = i * row + j, p1 = p0 + 1, p2 = p0 + row, p3 = p2 + 1; for (const t of [[p0, p1, p2], [p1, p3, p2]]) { const c = t.every(k => cls[k] === 1) ? 1 : t.some(k => cls[k] === 2) ? 2 : (t.every(k => cls[k] === 0) ? 0 : (t.some(k => cls[k] === 0) ? 0 : 2)); groups[c].push(...t); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(pos.length / 3 * 2).fill(0), 2));
  g.setIndex([...groups[0], ...groups[1], ...groups[2]]); g.addGroup(0, groups[0].length, 0); g.addGroup(groups[0].length, groups[1].length, 1); g.addGroup(groups[0].length + groups[1].length, groups[2].length, 2);
  g.computeVertexNormals(); return g;
}

// shapes
function roundRect(w, h, r) { const s = new THREE.Shape(); const x = -w / 2, y = -h / 2; r = Math.min(r, w / 2, h / 2); s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; }
function ellipse(w, h, cx = 0, cy = 0) { const s = new THREE.Shape(); s.absellipse(cx, cy, w / 2, h / 2, 0, Math.PI * 2, false, 0); return s; }
function poly(pts) { const s = new THREE.Shape(); s.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]); s.closePath(); return s; }
function ex(shape, depth, bevel = 0.006) { const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1, curveSegments: 10 }); g.translate(0, 0, -depth); return g; }

// light designs: returns { housing: [shape], lamps: [shape], w, h } in local x (outward = +x) / y
function headDesign(style) {
  switch (style) {
    case 'twinRound': return { w: 0.46, h: 0.16, housing: [roundRect(0.46, 0.16, 0.05)], lamps: [ellipse(0.1, 0.1, -0.1, 0), ellipse(0.11, 0.11, 0.12, 0)], ring: true };
    case 'round': return { w: 0.24, h: 0.2, housing: [ellipse(0.24, 0.2)], lamps: [ellipse(0.12, 0.12, 0, 0.01), ellipse(0.05, 0.05, 0.07, -0.05)] };
    case 'popup': return { w: 0.3, h: 0.05, housing: [roundRect(0.3, 0.05, 0.02)], lamps: [roundRect(0.26, 0.03, 0.01)] };
    case 'slim': return { w: 0.5, h: 0.09, housing: [poly([[-0.25, -0.03], [0.22, -0.045], [0.25, 0.04], [-0.24, 0.045]])], lamps: [ellipse(0.07, 0.06, -0.08, 0), ellipse(0.07, 0.06, 0.06, 0), roundRect(0.4, 0.012, 0.005)] };
    case 'teardrop': return { w: 0.42, h: 0.17, housing: [poly([[-0.21, -0.03], [-0.15, -0.08], [0.2, -0.06], [0.21, 0.05], [0.05, 0.085], [-0.2, 0.04]])], lamps: [ellipse(0.11, 0.1, -0.06, 0), ellipse(0.08, 0.08, 0.1, 0)] };
    case 'cat': return { w: 0.42, h: 0.14, housing: [poly([[-0.21, -0.06], [0.21, -0.03], [0.18, 0.06], [-0.19, 0.03]])], lamps: [ellipse(0.1, 0.07, -0.06, 0), ellipse(0.08, 0.06, 0.09, 0.01)] };
    case 'wedge': return { w: 0.44, h: 0.1, housing: [poly([[-0.22, -0.02], [0.2, -0.05], [0.22, 0.03], [-0.2, 0.05]])], lamps: [ellipse(0.08, 0.06, -0.07, 0), ellipse(0.08, 0.06, 0.07, -0.005)] };
    case 'slimAngular': return { w: 0.42, h: 0.13, housing: [poly([[-0.21, -0.05], [0.18, -0.065], [0.21, 0.04], [-0.17, 0.065]])], lamps: [ellipse(0.1, 0.09, -0.07, 0), ellipse(0.09, 0.08, 0.08, -0.005)] };
    case 'twinOval': return { w: 0.4, h: 0.17, housing: [ellipse(0.2, 0.16, -0.09, 0), ellipse(0.2, 0.15, 0.1, -0.005)], lamps: [ellipse(0.12, 0.1, -0.09, 0), ellipse(0.12, 0.1, 0.1, -0.005)] };
    default: return { w: 0.46, h: 0.2, housing: [roundRect(0.46, 0.2, 0.02)], lamps: [roundRect(0.18, 0.14, 0.02), roundRect(0.18, 0.14, 0.02)].map((s, i) => { s = roundRect(0.18, 0.14, 0.02); s.getPoints().forEach(() => 0); return s; }), split: true };
  }
}
function tailDesign(style) {
  switch (style) {
    case 'quadRound': return { w: 0.4, h: 0.15, housing: [ellipse(0.17, 0.15, -0.1, 0), ellipse(0.17, 0.15, 0.1, 0)], lamps: [ellipse(0.14, 0.12, -0.1, 0), ellipse(0.14, 0.12, 0.1, 0)] };
    case 'roundBar': return { w: 0.3, h: 0.14, housing: [roundRect(0.3, 0.14, 0.05)], lamps: [ellipse(0.12, 0.11, 0.05, 0), ellipse(0.07, 0.07, -0.09, 0)] };
    case 'tri': return { w: 0.3, h: 0.17, housing: [roundRect(0.3, 0.17, 0.02)], lamps: [-0.09, 0, 0.09].map(x => { const s = roundRect(0.07, 0.14, 0.01); return s; }), offs: [-0.09, 0, 0.09] };
    case 'slim': return { w: 0.48, h: 0.07, housing: [poly([[-0.24, -0.03], [0.24, -0.035], [0.22, 0.035], [-0.23, 0.03]])], lamps: [roundRect(0.44, 0.035, 0.01)] };
    case 'bar': return { w: 0.5, h: 0.1, housing: [roundRect(0.5, 0.1, 0.03)], lamps: [roundRect(0.46, 0.07, 0.02)] };
    case 'cShape': return { w: 0.44, h: 0.13, housing: [poly([[-0.22, -0.05], [0.2, -0.06], [0.22, 0.06], [-0.2, 0.05]])], lamps: [poly([[-0.18, -0.03], [0.17, -0.045], [0.18, -0.02], [-0.17, -0.005]]), poly([[-0.18, 0.005], [0.17, 0.02], [0.18, 0.045], [-0.17, 0.03]])] };
    case 'box': return { w: 0.3, h: 0.2, housing: [roundRect(0.3, 0.2, 0.02)], lamps: [roundRect(0.26, 0.17, 0.015)] };
    default: return { w: 0.44, h: 0.13, housing: [poly([[-0.22, -0.05], [0.21, -0.065], [0.22, 0.05], [-0.2, 0.06]])], lamps: [poly([[-0.2, -0.035], [0.19, -0.05], [0.2, 0.04], [-0.18, 0.045]])] };
  }
}

const geoCache = new Map();
function addG(buckets, name, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  const o = new THREE.Object3D(); o.position.set(x, y, z); o.rotation.set(rx, ry, rz, 'YXZ'); o.scale.set(sx, sy, sz); o.updateMatrix();
  const g = (geo.index ? geo.toNonIndexed() : geo.clone()); g.applyMatrix4(o.matrix);
  if (o.matrix.determinant() < 0) { for (const an of ['position', 'normal', 'uv']) { const at = g.attributes[an]; if (!at) continue; const a = at.array, sz = at.itemSize; for (let t = 0; t < at.count; t += 3) for (let c = 0; c < sz; c++) { const i1 = (t + 1) * sz + c, i2 = (t + 2) * sz + c; const tmp = a[i1]; a[i1] = a[i2]; a[i2] = tmp; } } } if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); if (!g.attributes.normal) g.computeVertexNormals();
  (buckets[name] || (buckets[name] = [])).push(g);
}
function mergeList(list) {
  let n = 0; for (const g of list) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2); let o = 0;
  for (const g of list) { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); uv.set(g.attributes.uv.array, o * 2); o += g.attributes.position.count; }
  const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.BufferAttribute(pos, 3)); m.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); m.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return m;
}
function bar2(y1, z1, y2, z2, w, d) { const len = Math.hypot(y2 - y1, z2 - z1); const g = new THREE.BoxGeometry(d, len, w); g.rotateX(-Math.atan2(z2 - z1, y2 - y1)); g.translate(0, (y1 + y2) / 2, (z1 + z2) / 2); return g; }

function wheelGeos(m, style) {
  const key = 'w' + m.wr + '|' + m.tw + '|' + style; if (geoCache.has(key)) return geoCache.get(key);
  const wr = m.wr, tw = m.tw, rr = wr * 0.7;
  const prof = [[rr - 0.01, -tw / 2 + 0.01], [wr - 0.05, -tw / 2], [wr - 0.012, -tw / 2 + 0.02], [wr, -tw / 2 + 0.05], [wr, tw / 2 - 0.05], [wr - 0.012, tw / 2 - 0.02], [wr - 0.05, tw / 2], [rr - 0.01, tw / 2 - 0.01]].map(p => new THREE.Vector2(p[0], p[1]));
  const tire = new THREE.LatheGeometry(prof, 30); tire.rotateZ(-Math.PI / 2);
  const tb = { tire: [], rim: [] };
  addG(tb, 'tire', tire);
  const disc = new THREE.CylinderGeometry(rr - 0.03, rr - 0.03, 0.03, 24); disc.rotateZ(Math.PI / 2); addG(tb, 'tire', disc, tw / 2 - 0.13);
  // rim barrel + lip
  const barrel = new THREE.CylinderGeometry(rr, rr, tw - 0.03, 28, 1, true); barrel.rotateZ(Math.PI / 2); barrel.scale(1, 1, 1);
  const bi = barrel.index; if (bi) { const a = bi.array; for (let i = 0; i < a.length; i += 3) { const t = a[i]; a[i] = a[i + 2]; a[i + 2] = t; } } // face inward
  addG(tb, 'rim', barrel);
  const lip = new THREE.TorusGeometry(rr, 0.013, 6, 32); lip.rotateY(Math.PI / 2); addG(tb, 'rim', lip, tw / 2 - 0.012);
  const face = tw / 2 - 0.04, hub = 0.055;
  const spokes = (n, w, twist = 0, off = 0) => { for (let k = 0; k < n; k++) { const a = off + k * Math.PI * 2 / n; addG(tb, 'rim', bar2(Math.cos(a) * hub, Math.sin(a) * hub, Math.cos(a + twist) * (rr - 0.01), Math.sin(a + twist) * (rr - 0.01), w, 0.03), face - 0.015); } };
  if (style === '5') spokes(5, 0.065);
  else if (style === '6') spokes(6, 0.05);
  else if (style === '7') spokes(7, 0.045);
  else if (style === '10') { spokes(5, 0.03, 0.09, 0); spokes(5, 0.03, -0.09, 0); }
  else if (style === 'mesh') { spokes(10, 0.018, 0.35); spokes(10, 0.018, -0.35); const r2 = new THREE.TorusGeometry(rr * 0.55, 0.01, 4, 24); r2.rotateY(Math.PI / 2); addG(tb, 'rim', r2, face); }
  else if (style === 'cap') { const c = new THREE.CylinderGeometry(rr * 0.95, rr * 0.95, 0.02, 24); c.rotateZ(Math.PI / 2); addG(tb, 'rim', c, face); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; const s = new THREE.BoxGeometry(0.03, 0.06, 0.02); addG(tb, 'tire', s, face + 0.012, Math.cos(a) * rr * 0.62, Math.sin(a) * rr * 0.62, a, 0, 0); } }
  else { const c = new THREE.CylinderGeometry(rr * 0.92, rr * 0.92, 0.015, 24); c.rotateZ(Math.PI / 2); addG(tb, 'rim', c, face - 0.01); }
  const cap = new THREE.CylinderGeometry(hub, hub * 1.1, 0.04, 16); cap.rotateZ(Math.PI / 2); addG(tb, 'rim', cap, face + 0.005);
  const r = { tire: mergeList(tb.tire), rim: mergeList(tb.rim), rr };
  geoCache.set(key, r); return r;
}

let plateTex = null;
function plateTexture() { if (plateTex) return plateTex; const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#f4f1e6'; x.fillRect(0, 0, 256, 64); x.strokeStyle = '#2a2a2a'; x.lineWidth = 4; x.strokeRect(3, 3, 250, 58); x.fillStyle = '#1a3a7a'; x.font = 'bold 11px Arial'; x.fillText('PORT CALDER', 90, 15); x.fillStyle = '#151515'; x.font = 'bold 36px Arial'; x.fillText('RH 2005', 50, 52); plateTex = new THREE.CanvasTexture(c); plateTex.colorSpace = THREE.SRGBColorSpace; return plateTex; }
let shadowTex = null;
function shadowTexture() { if (shadowTex) return shadowTex; const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 64, 4, 32, 64, 60); g.addColorStop(0, 'rgba(0,0,0,0.85)'); g.addColorStop(0.55, 'rgba(0,0,0,0.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.save(); x.scale(1, 1); x.fillRect(0, 0, 64, 128); x.restore(); shadowTex = new THREE.CanvasTexture(c); return shadowTex; }

function buildParts(key, m, F, opt) {
  const ck = key + '|' + (opt.kit | 0) + '|' + (opt.spoiler ?? 'd') + '|' + (opt.police ? (opt.unmarked ? 'u' : 'p') : '') + (opt.taxi ? 't' : '');
  if (geoCache.has(ck)) return geoCache.get(ck);
  const bk = {}; const h = F.h;
  // headlights
  const hd = headDesign(m.head); const HS = m.head === 'popup' ? 1 : 1.3; const hy = m.headY ?? (m.nose + (m.hoodF - m.nose) * 0.6 - (m.head === 'popup' ? 0.12 : 0)); const hx = m.headX ?? (m.W / 2 * 0.64 - hd.w * 0.2);
  const rake = m.headRake ?? 0.35;
  for (const sd of [-1, 1]) {
    const zf = F.frontZ(hx + hd.w * 0.35, hy); const k = (F.sideX(zf - 0.08, hy) - F.sideX(zf, hy)) / 0.08; const ry = sd * Math.atan2(1, Math.max(0.01, k)) * 0.75;
    for (const s of hd.housing) addG(bk, 'lamp', ex(s, 0.05, 0.004), sd * hx, hy, zf + 0.01, -rake * 0.5, ry, 0, sd * HS, HS, 1);
    hd.lamps.forEach((s, i) => { const off = hd.split ? (i ? 0.11 : -0.11) : 0; addG(bk, 'head', ex(s, 0.02, 0.003), sd * (hx + off * HS), hy, zf + 0.03, -rake * 0.5, ry, 0, sd * HS, HS, 1); });
    if (hd.ring) for (const cx of [-0.1, 0.12]) { const r = new THREE.TorusGeometry(0.06, 0.008, 6, 20); addG(bk, 'head', r, sd * (hx + cx), hy, zf + 0.035, -rake * 0.5, ry, 0); }
  }
  // tail lights
  const td = tailDesign(m.tail); const ty = m.tailY ?? (m.tailH - 0.12); const tx = m.tailX ?? (m.W / 2 * 0.68 - td.w * 0.25);
  for (const sd of [-1, 1]) {
    const zr = F.rearZ(tx + td.w * 0.3, ty); const k = (F.sideX(zr + 0.08, ty) - F.sideX(zr, ty)) / 0.08; const ry = Math.PI - sd * Math.atan2(1, Math.max(0.01, k)) * 0.7;
    for (const s of td.housing) addG(bk, 'lampR', ex(s, 0.04, 0.004), sd * tx, ty, zr - 0.01, -0.15, ry, 0, -sd, 1, 1);
    td.lamps.forEach((s, i) => { const off = td.offs ? td.offs[i] : 0; addG(bk, 'tail', ex(s, 0.02, 0.003), sd * (tx + off), ty, zr - 0.035, -0.15, ry, 0, -sd, 1, 1); });
  }
  if (m.tail === 'roundBar' || m.tail === 'bar') { const zr = F.rearZ(0.1, ty); addG(bk, m.tail === 'bar' ? 'tail' : 'gloss', new THREE.BoxGeometry(m.W * 0.5, 0.05, 0.03), 0, ty + 0.01, zr - 0.01); }
  // grille / intakes
  const gy = m.grilleY ?? (F.B(h - 0.05) + (m.nose - F.B(h - 0.05)) * 0.45); const gz = F.frontZ(0.12, gy) + 0.012;
  const G = (s, y, x = 0, mat = 'mesh', d = 0.05) => addG(bk, mat, ex(s, d, 0.006), x, y, F.frontZ(Math.abs(x) + 0.05, y) + 0.015, -0.12, 0, 0);
  switch (m.grille) {
    case 'kidney': for (const sd of [-1, 1]) { G(roundRect(0.17, 0.13, 0.05), m.nose - 0.06, sd * 0.11, 'chrome', 0.04); G(roundRect(0.14, 0.1, 0.04), m.nose - 0.06, sd * 0.11, 'mesh', 0.035); } G(roundRect(0.75, 0.13, 0.04), F.B(h - 0.1) + 0.12); for (const sd of [-1, 1]) G(roundRect(0.18, 0.1, 0.04), F.B(h - 0.1) + 0.13, sd * 0.56); break;
    case 'single': G(poly([[-0.28, -0.2], [0.28, -0.2], [0.3, 0.08], [0.22, 0.14], [-0.22, 0.14], [-0.3, 0.08]]), gy - 0.02); for (const sd of [-1, 1]) G(roundRect(0.26, 0.16, 0.04), gy - 0.06, sd * 0.6); break;
    case 'wideBar': G(roundRect(0.62, 0.09, 0.03), m.nose - 0.08); G(roundRect(0.72, 0.13, 0.04), F.B(h - 0.1) + 0.12); break;
    case 'mouth': G(roundRect(0.68, 0.17, 0.07), gy - 0.03); break;
    case 'wideRound': G(roundRect(0.8, 0.2, 0.03), m.nose - 0.13); for (const sd of [-1, 1]) addG(bk, 'head', ex(ellipse(0.1, 0.1), 0.02), sd * 0.3, m.nose - 0.13, F.frontZ(0.35, m.nose - 0.13) + 0.04); G(roundRect(0.7, 0.1, 0.03), F.B(h - 0.1) + 0.1); break;
    case 'bigHorizontal': G(roundRect(0.82, 0.24, 0.03), m.nose - 0.13, 0, 'chrome', 0.03); G(roundRect(0.78, 0.2, 0.02), m.nose - 0.13, 0, 'mesh', 0.035); for (let k = -1; k <= 1; k++) addG(bk, 'chrome', new THREE.BoxGeometry(0.78, 0.015, 0.02), 0, m.nose - 0.13 + k * 0.06, F.frontZ(0.3, m.nose - 0.13) + 0.04); G(roundRect(0.7, 0.09, 0.03), F.B(h - 0.1) + 0.1); break;
    case 'aston': G(poly([[-0.3, -0.06], [-0.25, -0.12], [0.25, -0.12], [0.3, -0.06], [0.26, 0.08], [-0.26, 0.08]]), gy, 0, 'chrome', 0.03); G(poly([[-0.27, -0.05], [-0.23, -0.1], [0.23, -0.1], [0.27, -0.05], [0.24, 0.06], [-0.24, 0.06]]), gy, 0, 'mesh', 0.035); for (let k = -2; k <= 2; k++) addG(bk, 'chrome', new THREE.BoxGeometry(0.5, 0.01, 0.02), 0, gy - 0.02 + k * 0.03, F.frontZ(0.25, gy) + 0.045); break;
    case 'honeycomb': G(poly([[-0.33, -0.12], [0.33, -0.12], [0.3, 0.13], [-0.3, 0.13]]), gy - 0.05); addG(bk, 'tail', new THREE.BoxGeometry(0.62, 0.012, 0.02), 0, gy + 0.06, F.frontZ(0.3, gy + 0.06) + 0.05); break;
    case 'triIntake': G(roundRect(0.46, 0.12, 0.04), gy - 0.03); for (const sd of [-1, 1]) G(poly([[-0.14, -0.08], [0.14, -0.1], [0.12, 0.07], [-0.12, 0.06]]), gy - 0.01, sd * 0.56); break;
  }
  // plates
  const pm = 'plate';
  if (!['gt2', 'murcielago', 'm3gtr', 'elise', 'r8'].includes(key)) { const py = F.B(h - 0.08) + 0.08 + (m.grille === 'kidney' ? 0.08 : 0.02); addG(bk, pm, new THREE.PlaneGeometry(0.5, 0.11), 0, py + 0.05, F.frontZ(0.27, py + 0.05) + 0.02, -0.1, 0, 0); }
  { const py = m.plateRY ?? (m.tailH - 0.33); const pz = F.rearZ(0.27, py) - 0.02; addG(bk, pm, new THREE.PlaneGeometry(0.5, 0.11), 0, py, pz, 0.1, Math.PI, 0);  }
  // mirrors
  for (const sd of [-1, 1]) { const z = m.cowl - 0.18, y = m.belt + 0.08; const x = F.sideX(z, m.belt - 0.02) + 0.06; const mg = new THREE.SphereGeometry(1, 12, 8); addG(bk, 'paint', mg, sd * (x + 0.04), y, z, 0, 0, 0, 0.05, 0.042, 0.085); addG(bk, 'gloss', new THREE.BoxGeometry(0.08, 0.02, 0.04), sd * (x - 0.02), y - 0.03, z + 0.01); }
  // door shut lines + handles
  const doorZ = [m.cowl - 0.05]; if (m.bPillar != null) doorZ.push(m.bPillar - 0.03); doorZ.push(m.bPillar != null ? Math.max(m.deck + 0.25, m.roofR + 0.1) : m.roofR + 0.12);
  if (!['transit'].includes(key)) for (const sd of [-1, 1]) for (const dz of doorZ) { for (let k = 0; k < 7; k++) { const y0 = m.sill + 0.12 + (m.belt - 0.1 - m.sill - 0.12) * k / 7, y1 = m.sill + 0.12 + (m.belt - 0.1 - m.sill - 0.12) * (k + 1) / 7; const ym = (y0 + y1) / 2; if (ym < F.B(dz) + 0.04) continue; addG(bk, 'gloss', new THREE.BoxGeometry(0.006, y1 - y0, 0.006), sd * (F.sideX(dz, ym) + 0.001), ym, dz); } }
  for (const sd of [-1, 1]) { const z = (doorZ[0] + doorZ[1]) / 2 - 0.1, y = m.belt - 0.09; addG(bk, 'gloss', new THREE.BoxGeometry(0.02, 0.025, 0.13), sd * (F.sideX(z, y) + 0.006), y, z); }
  // wheel-well liners (stop see-through)
  for (const zc of [F.fa, F.ra]) { const R = m.wr + 0.06; const lim = Math.max(0.2, Math.min(1, (F.T(zc) - 0.06 - m.wr) / R)); addG(bk, 'liner', new THREE.CylinderGeometry(R, R, m.W - m.tw * 2 - 0.12, 18, 1, true, 0, Math.PI), 0, m.wr, zc, 0, 0, Math.PI / 2, lim, 1, 1); }
  // underbody
  addG(bk, 'liner', new THREE.BoxGeometry(m.W * 0.8, 0.02, m.L * 0.8), 0, m.sill + 0.02, 0);
  // interior
  { const zc = (m.cowl + Math.max(m.deck, m.roofR - 0.6)) / 2; const iw = F.HW(zc) * 1.6; addG(bk, 'interior', new THREE.BoxGeometry(iw, 0.06, Math.max(0.6, m.cowl - m.deck - 0.4)), 0, m.belt - 0.05, zc);
    for (const sd of [-1, 1]) { const sz = m.roofF - 0.05; addG(bk, 'interior', new THREE.BoxGeometry(0.46, 0.62, 0.12), sd * 0.38, m.belt + 0.08, Math.min(sz, m.cowl - 0.6) - 0.15, -0.25, 0, 0); }
    addG(bk, 'interior', new THREE.TorusGeometry(0.17, 0.02, 6, 18), 0.38, m.belt + 0.12, m.cowl - 0.35, 0.35, 0, 0); addG(bk, 'interior', new THREE.BoxGeometry(iw * 0.95, 0.18, 0.3), 0, m.belt - 0.02, m.cowl - 0.2); }
  // exhausts
  const exY = F.B(-h + 0.15) + 0.04, exs = { dual: [-0.55, 0.55], quad: [-0.62, -0.48, 0.48, 0.62], center: [-0.07, 0.07], single: [0.55], dualOval: [-0.6, 0.6], centerHex: [0], side: [] }[m.exhaust] || [0.5];
  for (const x of exs) { const r = m.exhaust === 'centerHex' ? 0.09 : m.exhaust === 'dualOval' ? 0.06 : 0.045; const cg = new THREE.CylinderGeometry(r, r, 0.16, m.exhaust === 'centerHex' ? 6 : 14, 1, true); const zz = F.rearZ(Math.abs(x) + 0.05, exY + 0.05); addG(bk, 'chrome', cg, x, exY, zz, Math.PI / 2, 0, 0, m.exhaust === 'dualOval' ? 1.6 : 1, 1, 1); addG(bk, 'liner', new THREE.CircleGeometry(r * 0.85, 12), x, exY, zz - 0.07, 0, Math.PI, 0, m.exhaust === 'dualOval' ? 1.6 : 1, 1, 1); }
  if (m.exhaust === 'side') for (const sd of [-1, 1]) addG(bk, 'chrome', new THREE.CylinderGeometry(0.05, 0.05, 0.6, 12), sd * (m.W / 2 - 0.05), m.sill + 0.08, F.ra + m.wr + 0.45, Math.PI / 2, 0, 0);
  // rear diffuser
  addG(bk, 'gloss', new THREE.BoxGeometry(m.W * 0.6, 0.03, 0.3), 0, F.B(-h + 0.15) - 0.01, -h + 0.25);
  // aero: splitter / skirts / kit
  const kit = opt.kit ?? (m.splitter ? 1 : 0);
  if (kit > 0 || m.splitter) { addG(bk, 'gloss', new THREE.BoxGeometry(m.W * 0.86, 0.025, 0.14), 0, F.B(h - 0.15) - 0.02, F.frontZ(0.3, F.B(h - 0.15) + 0.05) - 0.02); for (const sd of [-1, 1]) addG(bk, kit > 1 ? 'paint' : 'gloss', new THREE.BoxGeometry(0.05, 0.08, m.wb - m.wr * 2 - 0.2), sd * (F.sideX((F.fa + F.ra) / 2, m.sill + 0.06) + 0.01), m.sill + 0.04, (F.fa + F.ra) / 2); }
  // hood scoop / vents / side intakes / sideblade / bed
  if (m.scoop) { const z = F.fa - 0.3, y = F.T(z); addG(bk, 'paint', new THREE.BoxGeometry(0.55, 0.08, 0.42), 0, y + 0.03, z, 0.08, 0, 0); addG(bk, 'mesh', new THREE.BoxGeometry(0.46, 0.05, 0.02), 0, y + 0.05, z + 0.21); }
  if (m.vents) for (const sd of [-1, 1]) { const z = F.fa - 0.1, y = F.T(z) + 0.005; addG(bk, 'mesh', new THREE.BoxGeometry(0.22, 0.012, 0.3), sd * 0.3, y, z, -0.12, 0, 0); }
  if (m.sideIntake) for (const sd of [-1, 1]) { const z = (m.deck + m.roofR) / 2 + 0.25, y = m.belt - 0.08; addG(bk, 'mesh', ex(poly([[-0.25, -0.1], [0.25, -0.04], [0.25, 0.07], [-0.2, 0.06]]), 0.04), sd * (F.sideX(z, y) + 0.005), y, z, 0, sd * Math.PI / 2, 0); }
  if (m.sideblade) for (const sd of [-1, 1]) { const z = m.roofR - 0.25, y = m.belt - 0.2; addG(bk, 'blade', ex(poly([[-0.05, -0.28], [0.35, -0.26], [0.32, 0.25], [-0.02, 0.27]]), 0.02), sd * (F.sideX(z, y) + 0.008), y, z, 0, sd * Math.PI / 2, 0); }
  if (m.bed) { const z0 = m.deck - 0.05, z1 = -h + 0.12; addG(bk, 'gloss', new THREE.BoxGeometry(m.W * 0.82, 0.04, z0 - z1), 0, m.deckH - 0.02, (z0 + z1) / 2); }
  // wings
  const sp = opt.spoiler ?? (m.wing === 'gt' || m.wing === 'tallSedan' || m.wing === 'twoTier' ? 3 : m.wing === 'hoop' || m.wing === 'active' ? 2 : m.wing ? 1 : 0);
  const wz = -h + (m.wingZ ?? 0.3), wy = F.T(wz) + F.fender(wz) * 0.3;
  if (sp === 1) { if (m.wing === 'ducktail') addG(bk, 'paint', new THREE.BoxGeometry(m.W * 0.7, 0.05, 0.3), 0, wy + 0.01, wz - 0.05, 0.3, 0, 0); else addG(bk, 'gloss', new THREE.BoxGeometry(m.W * 0.7, 0.035, 0.12), 0, wy + 0.01, -h + 0.12, 0.35, 0, 0); }
  if (sp === 2) { addG(bk, 'paint', new THREE.BoxGeometry(m.W * 0.78, 0.04, 0.24), 0, wy + 0.13, wz, -0.06, 0, 0); for (const sd of [-1, 1]) addG(bk, 'paint', new THREE.BoxGeometry(0.06, 0.14, 0.18), sd * m.W * 0.36, wy + 0.06, wz); }
  if (sp === 3) { const hgt = m.wing === 'tallSedan' ? 0.24 : m.wing === 'twoTier' ? 0.16 : 0.3; addG(bk, m.wing === 'gt' && key === 'm3gtr' ? 'gloss' : 'paint', new THREE.BoxGeometry(m.W * 0.92, 0.035, 0.3), 0, wy + hgt, wz, -0.1, 0, 0); for (const sd of [-1, 1]) { addG(bk, 'gloss', new THREE.BoxGeometry(0.035, hgt, 0.1), sd * m.W * 0.3, wy + hgt / 2, wz); addG(bk, 'gloss', new THREE.BoxGeometry(0.02, 0.16, 0.38), sd * m.W * 0.46, wy + hgt + 0.02, wz); } if (m.wing === 'twoTier') addG(bk, 'paint', new THREE.BoxGeometry(m.W * 0.7, 0.04, 0.3), 0, wy + 0.04, wz + 0.05, 0.1, 0, 0); }
  // calipers
  for (const zc of [F.fa, F.ra]) for (const sd of [-1, 1]) { const tr = F.HW(zc) - m.tw / 2 - 0.005; const rr = m.wr * 0.7; addG(bk, 'caliper', new THREE.BoxGeometry(0.06, rr * 0.55, 0.12), sd * (tr + m.tw / 2 - 0.13), m.wr + rr * 0.45, zc - rr * 0.3, -0.5, 0, 0); }
  const out = {}; for (const k in bk) out[k] = mergeList(bk[k]);
  geoCache.set(ck, out); return out;
}

// ---------- materials ----------
const mats = {}; let ENV = null;
export function setModelEnv(e) { ENV = e; for (const k in mats) { const m = mats[k]; if (m.envMap !== undefined && m.metalness > 0.2) { m.envMap = e; m.needsUpdate = true; } } for (const m of paintCache.values()) { m.envMap = e; m.needsUpdate = true; } }
const M = (k, f) => mats[k] || (mats[k] = f());
const paintCache = new Map();
export function paintMat(hex, fancy) {
  const k = hex + (fancy ? 'f' : 'n'); if (paintCache.has(k)) return paintCache.get(k);
  const hsl = {}; new THREE.Color(hex).getHSL(hsl); const metallic = hsl.s > 0.12 || hsl.l > 0.3;
  const m = fancy ? new THREE.MeshPhysicalMaterial({ color: hex, metalness: metallic ? 0.45 : 0.1, roughness: metallic ? 0.38 : 0.28, clearcoat: 1, clearcoatRoughness: 0.035, envMap: ENV, envMapIntensity: 1.25 })
    : new THREE.MeshStandardMaterial({ color: hex, metalness: metallic ? 0.4 : 0.1, roughness: 0.3, envMap: ENV, envMapIntensity: 1.0 });
  paintCache.set(k, m); return m;
}
function stdMats() {
  return {
    dark: M('dark', () => new THREE.MeshStandardMaterial({ color: 0x0b0c0e, roughness: 0.85, metalness: 0 })),
    gloss: M('gloss', () => new THREE.MeshStandardMaterial({ color: 0x08090a, roughness: 0.22, metalness: 0.3, envMap: ENV })),
    mesh: M('mesh', () => new THREE.MeshStandardMaterial({ color: 0x050506, roughness: 0.7 })),
    chrome: M('chrome', () => new THREE.MeshStandardMaterial({ color: 0xe8ecf0, metalness: 1, roughness: 0.12, envMap: ENV })),
    glass: M('glass', () => new THREE.MeshPhysicalMaterial({ color: 0x101820, metalness: 0.2, roughness: 0.04, transparent: true, opacity: 0.72, envMap: ENV, envMapIntensity: 1.6, clearcoat: 1 })),
    plate: M('plate', () => new THREE.MeshStandardMaterial({ map: plateTexture(), roughness: 0.4 })),
    liner: M('liner', () => new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 1, side: THREE.DoubleSide })),
    interior: M('interior', () => new THREE.MeshStandardMaterial({ color: 0x141416, roughness: 0.9 })),
    tire: M('tire', () => new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.92 })),
    lamp: M('lamp', () => new THREE.MeshStandardMaterial({ color: 0xdfe4ea, metalness: 0.95, roughness: 0.08, envMap: ENV })),
    lampR: M('lampR', () => new THREE.MeshStandardMaterial({ color: 0x2a0404, metalness: 0.6, roughness: 0.1, envMap: ENV })),
    blade: M('blade', () => new THREE.MeshStandardMaterial({ color: 0x3a3c40, metalness: 0.6, roughness: 0.35, envMap: ENV })),
    softtop: M('softtop', () => new THREE.MeshStandardMaterial({ color: 0x101112, roughness: 0.95 })),
  };
}
const rimMats = new Map();
function rimMat(hex) { const k = hex ?? 'def'; if (rimMats.has(k)) return rimMats.get(k); const m = hex == null ? new THREE.MeshStandardMaterial({ color: 0xc9ced4, metalness: 0.9, roughness: 0.22, envMap: ENV }) : new THREE.MeshStandardMaterial({ color: hex, metalness: 0.7, roughness: 0.3, envMap: ENV }); rimMats.set(k, m); return m; }
const calMats = new Map();
function calMat(hex) { if (calMats.has(hex)) return calMats.get(hex); const m = new THREE.MeshStandardMaterial({ color: hex, roughness: 0.4, metalness: 0.2 }); calMats.set(hex, m); return m; }

const fnCache = new Map();
export function modelInfo(key) {
  const m = MODELS[key]; let F = fnCache.get(key); if (!F) { F = makeFns(m); fnCache.set(key, F); }
  return { m, F, b: { L: m.L, W: m.W, wb: m.wb, wr: m.wr, cl: m.sill, belt: m.belt, roof: m.roof, nose: m.nose, tail: m.tailH, cab: [m.deck, m.roofR, m.roofF, m.cowl], fa: F.fa, ra: F.ra } };
}

// Body and cabin shells only, for far-away cars drawn many at once (instanced).
export function liteCarGeos(key) {
  const { m, F } = modelInfo(key);
  let base = geoCache.get('body|' + key); if (!base) { base = { body: bodyGeo(m, F), cab: cabinGeo(m, F) }; geoCache.set('body|' + key, base); }
  return { body: base.body, cab: base.cab, m };
}

export function buildCarMesh(key, opt = {}) {
  const { m, F, b } = modelInfo(key);
  const g = new THREE.Group(); const root = new THREE.Group(); g.add(root);
  const S = stdMats(); const paint = paintMat(opt.color ?? 0xcccccc, !!opt.fancy);
  let base = geoCache.get('body|' + key); if (!base) { base = { body: bodyGeo(m, F), cab: cabinGeo(m, F) }; geoCache.set('body|' + key, base); }
  const body = new THREE.Mesh(base.body, [paint, S.dark]); body.castShadow = true; root.add(body);
  const roofM = opt.roofColor != null ? paintMat(opt.roofColor, !!opt.fancy) : (m.softTop ? S.softtop : paint);
  const cab = new THREE.Mesh(base.cab, [roofM, S.glass, m.softTop ? S.softtop : S.gloss]); cab.castShadow = true; root.add(cab);
  const parts = buildParts(key, m, F, opt);
  const headMat = new THREE.MeshStandardMaterial({ color: 0xf4f6f8, emissive: 0xfff4dd, emissiveIntensity: 0.5, metalness: 0.5, roughness: 0.1 });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0x5a0000, emissive: 0xff1a10, emissiveIntensity: 0.5, roughness: 0.2 });
  const matFor = { paint, head: headMat, tail: tailMat, caliper: calMat(m.caliper ?? 0x333333), ...S };
  for (const k in parts) { const mesh = new THREE.Mesh(parts[k], matFor[k] || S.dark); if (k === 'paint' || k === 'gloss') mesh.castShadow = true; root.add(mesh); }
  // contact shadow
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(m.W + 0.5, m.L + 0.7), new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false, opacity: 0.85 })); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.03; sh.renderOrder = 1; g.add(sh);
  // wheels
  const wg = wheelGeos(m, opt.rimStyle || m.rim); const rimM = rimMat(opt.rimColor ?? m.rimColor ?? null);
  const wheels = [];
  for (const [sx, zc, front] of [[-1, F.fa, true], [1, F.fa, true], [-1, F.ra, false], [1, F.ra, false]]) {
    const tr = F.HW(zc) - m.tw / 2 - 0.005; const pivot = new THREE.Group(); pivot.position.set(sx * tr, m.wr, zc);
    const spin = new THREE.Group(); spin.scale.x = sx; pivot.add(spin);
    const t = new THREE.Mesh(wg.tire, S.tire); t.castShadow = true; spin.add(t); spin.add(new THREE.Mesh(wg.rim, rimM));
    root.add(pivot); wheels.push({ pivot, spin, front });
  }
  // police dress
  let bar = null;
  if (opt.police) {
    const red = new THREE.MeshStandardMaterial({ color: 0x300000, emissive: 0xff0a0a, emissiveIntensity: 0 }), blue = new THREE.MeshStandardMaterial({ color: 0x000030, emissive: 0x1a4aff, emissiveIntensity: 0 });
    bar = new THREE.Group();
    if (!opt.unmarked) {
      const tex = M('copTexT', () => { const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#f2f2ee'; x.fillRect(0, 0, 512, 128); x.fillStyle = '#11151c'; x.font = 'bold 70px Arial'; x.fillText('POLICE', 120, 88); x.fillStyle = '#1a3fa0'; x.fillRect(0, 106, 512, 14); x.font = 'bold 18px Arial'; x.fillStyle = '#444'; x.fillText('PORT CALDER PD', 160, 24); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; });
      const dm = M('copDoorM', () => new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35, envMap: ENV }));
      const zc = (m.cowl + m.roofR) / 2 - 0.15, yc = (m.belt + m.sill) / 2 + 0.06;
      for (const sd of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(1.9, m.cowl - m.roofR + 0.3), (m.belt - m.sill) * 0.62), dm); p.position.set(sd * (F.sideX(zc, yc) + 0.012), yc, zc); p.rotation.y = sd * Math.PI / 2; root.add(p); }
      bar.position.set(0, m.roof + 0.03, (m.roofF + m.roofR) / 2 + 0.15);
      const base2 = new THREE.Mesh(new THREE.BoxGeometry(m.W * 0.68, 0.06, 0.28), S.gloss); bar.add(base2);
      const rl = new THREE.Mesh(new THREE.BoxGeometry(m.W * 0.3, 0.09, 0.24), red); rl.position.set(-m.W * 0.17, 0.07, 0); const bl = new THREE.Mesh(new THREE.BoxGeometry(m.W * 0.3, 0.09, 0.24), blue); bl.position.set(m.W * 0.17, 0.07, 0); bar.add(rl, bl);
    } else { const z = F.frontZ(0.3, m.nose - 0.05); const rl = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 0.04), red); rl.position.set(-0.28, m.nose - 0.05, z); const bl = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 0.04), blue); bl.position.set(0.28, m.nose - 0.05, z); bar.add(rl, bl); const dash = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.04, 0.06), red); dash.position.set(0, m.belt + 0.05, m.cowl - 0.15); bar.add(dash); }
    bar.userData = { red, blue }; root.add(bar);
  }
  if (opt.taxi) { const sign = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.2, 0.26), new THREE.MeshStandardMaterial({ color: 0xffe08a, emissive: 0xffc040, emissiveIntensity: 0.5 })); sign.position.set(0, m.roof + 0.12, (m.roofF + m.roofR) / 2); root.add(sign); }
  let glow = null;
  if (opt.underglow != null) { const gm = new THREE.MeshBasicMaterial({ color: opt.underglow, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }); glow = new THREE.Mesh(new THREE.PlaneGeometry(m.W + 1.2, m.L + 1), gm); glow.rotation.x = -Math.PI / 2; glow.position.y = 0.04; g.add(glow); }
  const flameM = M('flame', () => new THREE.MeshBasicMaterial({ color: 0x6aa8ff, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
  const flames = []; const exY = F.B(-F.h + 0.15) + 0.04;
  for (const sd of [-1, 1]) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.9, 8, 1, true), flameM); f.rotation.x = -Math.PI / 2; f.position.set(sd * 0.5, exY, -F.h - 0.5); f.visible = false; root.add(f); flames.push(f); }
  return { group: g, root, wheels, headMat, tailMat, bar, flames, body: b, paint, glow };
}
