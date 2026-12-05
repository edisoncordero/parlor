// Redline Heat — Phase 3 world detail: asphalt, street furniture, highway hardware, distant skyline and hills
import * as THREE from 'three';
import { L, N, roadW, EDGE, HALF, rng } from './world.js?v=22';

// ---------- asphalt ----------
// Multi-scale aggregate, polished tyre tracks, patches and cracks; returns { map, normalMap }.
export function asphaltTextures(w, h, opt = {}) {
  const R = rng(opt.seed || 11);
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  x.fillStyle = opt.base || '#2b2d31'; x.fillRect(0, 0, w, h);
  // low / mid frequency blotches (stains, uneven wear)
  for (const [sw, sh, a] of [[8, 16, 0.22], [32, 64, 0.14]]) {
    const s = document.createElement('canvas'); s.width = sw; s.height = sh; const sx = s.getContext('2d'); const id = sx.createImageData(sw, sh);
    for (let i = 0; i < sw * sh; i++) { const v = 20 + R() * 60 | 0; id.data[i * 4] = v; id.data[i * 4 + 1] = v; id.data[i * 4 + 2] = v + 2; id.data[i * 4 + 3] = 255; }
    sx.putImageData(id, 0, 0); x.globalAlpha = a; x.imageSmoothingEnabled = true; x.drawImage(s, 0, 0, w, h); x.globalAlpha = 1;
  }
  // repair patches
  for (let i = 0; i < (opt.patches ?? 3); i++) { x.fillStyle = `rgba(${R() < 0.5 ? '18,19,21' : '58,59,62'},0.35)`; const pw = w * (0.12 + R() * 0.25), ph = h * (0.04 + R() * 0.1); x.fillRect(R() * (w - pw), R() * (h - ph), pw, ph); }
  // tyre tracks: darker, polished strips along v
  if (opt.tracks) { for (const u of opt.tracks) { const g = x.createLinearGradient((u - 0.05) * w, 0, (u + 0.05) * w, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, 'rgba(8,8,10,0.22)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect((u - 0.05) * w, 0, w * 0.1, h); } }
  // fine aggregate grain
  const id = x.getImageData(0, 0, w, h), d = id.data;
  for (let i = 0; i < w * h; i++) { const n = (R() - 0.5) * 30 + (R() < 0.04 ? 40 * R() : 0); d[i * 4] = Math.max(0, Math.min(255, d[i * 4] + n)); d[i * 4 + 1] = Math.max(0, Math.min(255, d[i * 4 + 1] + n)); d[i * 4 + 2] = Math.max(0, Math.min(255, d[i * 4 + 2] + n * 1.05)); }
  x.putImageData(id, 0, 0);
  // cracks
  x.strokeStyle = 'rgba(6,6,8,0.55)'; x.lineWidth = Math.max(1, w / 512);
  for (let i = 0; i < (opt.cracks ?? 5); i++) { let px = R() * w, py = R() * h; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 14; k++) { px += (R() - 0.5) * w * 0.06; py += (R() - 0.3) * h * 0.03; x.lineTo(px, py); } x.stroke(); }
  // paint (callers draw lane markings in their own px-per-metre)
  if (opt.paint) opt.paint(x, w, h, R);
  // normal map from luminance (Sobel)
  const lum = x.getImageData(0, 0, w, h).data, nc = document.createElement('canvas'); nc.width = w; nc.height = h; const nx = nc.getContext('2d'); const nd = nx.createImageData(w, h);
  const Y = (i, j) => { i = (i + w) % w; j = (j + h) % h; const k = (j * w + i) * 4; return (lum[k] + lum[k + 1] + lum[k + 2]) / 765; };
  const st = opt.bump ?? 2.4;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const dx = (Y(i + 1, j - 1) + 2 * Y(i + 1, j) + Y(i + 1, j + 1) - Y(i - 1, j - 1) - 2 * Y(i - 1, j) - Y(i - 1, j + 1)) * st;
    const dy = (Y(i - 1, j + 1) + 2 * Y(i, j + 1) + Y(i + 1, j + 1) - Y(i - 1, j - 1) - 2 * Y(i, j - 1) - Y(i + 1, j - 1)) * st;
    const l = Math.hypot(dx, dy, 1), k = (j * w + i) * 4; nd.data[k] = (-dx / l * 0.5 + 0.5) * 255; nd.data[k + 1] = (-dy / l * 0.5 + 0.5) * 255; nd.data[k + 2] = (1 / l * 0.5 + 0.5) * 255; nd.data[k + 3] = 255;
  }
  nx.putImageData(nd, 0, 0);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; const normalMap = new THREE.CanvasTexture(nc);
  for (const t of [map, normalMap]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; }
  return { map, normalMap };
}
// worn lane paint: solid strokes with speckled wear
function wornRect(x, R, px, py, pw, ph, col) { x.fillStyle = col; x.fillRect(px, py, pw, ph); x.fillStyle = 'rgba(43,45,49,0.6)'; for (let i = 0; i < pw * ph / 14; i++) x.fillRect(px + R() * pw, py + R() * ph, 1 + R() * 2, 1 + R() * 2); }
export function roadTextures(lanesPer, width, hi) {
  const w = hi ? 512 : 256, h = hi ? 1024 : 512, ppm = w / width;
  const tr = []; const lanes = width >= 30 ? 4 : lanesPer * 2; for (let k = 0; k < lanes; k++) { const c = (k + 0.5) / lanes; tr.push(c - 0.9 / width, c + 0.9 / width); }
  return asphaltTextures(w, h, { seed: 7 + lanesPer * 3 + width, tracks: tr, patches: 4, cracks: 6, paint: (x, w, h, R) => {
    const W = '#dcd8cc', Yl = '#e2b43a';
    wornRect(x, R, ppm * 0.6, 0, ppm * 0.16, h, W); wornRect(x, R, w - ppm * 0.76, 0, ppm * 0.16, h, W);
    if (width >= 30) { wornRect(x, R, w / 2 - ppm * 0.6, 0, ppm * 0.16, h, Yl); wornRect(x, R, w / 2 + ppm * 0.44, 0, ppm * 0.16, h, Yl); for (const lx of [7.5, 22.5]) for (let s = 0; s < h; s += h / 2) wornRect(x, R, ppm * lx - ppm * 0.07, s, ppm * 0.14, h * 0.2, W); }
    else if (lanesPer === 1) { wornRect(x, R, w / 2 - ppm * 0.2, 0, ppm * 0.13, h, Yl); wornRect(x, R, w / 2 + ppm * 0.07, 0, ppm * 0.13, h, Yl); }
    else { wornRect(x, R, w / 2 - ppm * 0.25, 0, ppm * 0.14, h, Yl); wornRect(x, R, w / 2 + ppm * 0.11, 0, ppm * 0.14, h, Yl); for (const s of [-1, 1]) { const lx = w / 2 + s * ppm * width / 4; for (let k = 0; k < 2; k++) wornRect(x, R, lx - ppm * 0.07, k * h / 2, ppm * 0.14, h * 0.25, W); } }
    // oil drips down the lane centres
    for (let i = 0; i < 26; i++) { const c = ((R() * lanes | 0) + 0.5) / lanes; x.fillStyle = 'rgba(4,4,6,0.16)'; x.beginPath(); x.ellipse(c * w + (R() - 0.5) * ppm * 0.6, R() * h, ppm * (0.1 + R() * 0.25), ppm * (0.2 + R() * 0.5), 0, 0, 6.3); x.fill(); }
  } });
}

// ---------- street furniture ----------
const box = (w, h, d, y = 0) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(0, h / 2 + y, 0); return g; };
function inst(scene, geo, mat, list, shadow = true) {
  const im = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length)); im.count = list.length; const o = new THREE.Object3D();
  list.forEach((t, i) => { o.position.set(t[0], t[1] || 0, t[2]); o.rotation.set(0, t[3] || 0, 0); o.scale.set(t[4] || 1, t[5] || 1, t[6] || 1); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
  im.castShadow = shadow; im.receiveShadow = true; scene.add(im); return im;
}
function signCanvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }

export function buildStreetFurniture(world, scene) {
  const steel = new THREE.MeshStandardMaterial({ color: 0x5b6066, roughness: 0.45, metalness: 0.7 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1c1e21, roughness: 0.6, metalness: 0.3 });
  const galv = new THREE.MeshStandardMaterial({ color: 0xa9adb0, roughness: 0.35, metalness: 0.85 });
  // traffic lights: two poles per inner intersection, mast arm over the road
  const poles = [], arms = [], heads = [], blades = [], lamps = [];
  for (let i = 1; i < N; i++) for (let j = 1; j < N; j++) {
    const x = L(i), z = L(j), wi = roadW(i) / 2, wj = roadW(j) / 2;
    for (const s of [-1, 1]) {
      const px = x + s * (wi + 1.3), pz = z + s * (wj + 1.3); poles.push([px, 0, pz]); world.addCircle(px, pz, 0.28, 'tree');
      // arm over the road along x (serves traffic on the z-running road i)… and one along z
      const ax = -s * Math.min(wi, 7) / 2;
      arms.push([px + ax, 5.6, pz, 0, Math.min(wi, 7), 1, 1]); heads.push([px + ax * 2, 4.7, pz, 0]); lamps.push({ p: [px + ax * 2, 4.7, pz], axis: 'z', face: s });
      const az = -s * Math.min(wj, 7) / 2;
      arms.push([px, 5.2, pz + az, Math.PI / 2, Math.min(wj, 7), 1, 1]); heads.push([px, 4.3, pz + az * 2, Math.PI / 2]); lamps.push({ p: [px, 4.3, pz + az * 2], axis: 'x', face: s });
      blades.push([px, 3.3, pz, s > 0 ? 0 : Math.PI / 2]);
    }
  }
  inst(scene, new THREE.CylinderGeometry(0.12, 0.16, 6, 8).translate(0, 3, 0), steel, poles);
  inst(scene, box(1, 0.12, 0.12).translate(0, -0.06, 0), steel, arms, false);
  inst(scene, box(0.38, 1.05, 0.34), dark, heads);
  const bladeTex = signCanvas(256, 48, (x, w, h) => { x.fillStyle = '#0f6b3a'; x.fillRect(0, 0, w, h); x.strokeStyle = '#e9efe9'; x.lineWidth = 3; x.strokeRect(4, 4, w - 8, h - 8); x.fillStyle = '#f2f4f0'; x.font = 'bold 26px Arial Narrow, Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('PORT CALDER', w / 2, h / 2 + 1); });
  inst(scene, box(1.6, 0.3, 0.04), new THREE.MeshStandardMaterial({ map: bladeTex, roughness: 0.5 }), blades, false);
  // signal lamps: red / amber / green spheres; colours driven per frame through a uniform-free instance colour swap
  const lg = new THREE.SphereGeometry(0.11, 10, 8); const lm = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const L3 = new THREE.InstancedMesh(lg, lm, lamps.length * 3); const o = new THREE.Object3D(); let k = 0;
  for (const l of lamps) for (let q = 0; q < 3; q++) { const off = l.axis === 'z' ? [0, 0.3 - q * 0.3, 0.18 * l.face] : [0.18 * l.face, 0.3 - q * 0.3, 0]; o.position.set(l.p[0] + off[0], l.p[1] + 0.52 + off[1], l.p[2] + off[2]); o.updateMatrix(); L3.setMatrixAt(k++, o.matrix); }
  scene.add(L3);
  const off = new THREE.Color(0x16100e), RED = new THREE.Color(4, 0.25, 0.15), AMB = new THREE.Color(4, 2.2, 0.2), GRN = new THREE.Color(0.3, 4, 1.2);
  let phase = -1;
  const setPhase = (p) => { if (p === phase) return; phase = p; // p: 0 z-green, 1 z-amber, 2 x-green, 3 x-amber
    let n = 0; for (const l of lamps) { const go = (l.axis === 'z') === (p < 2), amber = p % 2 === 1; const st = go ? (amber ? 1 : 2) : 0;
      for (let q = 0; q < 3; q++) L3.setColorAt(n++, q === st ? [RED, AMB, GRN][q] : off); }
    L3.instanceColor.needsUpdate = true; };
  setPhase(0);
  world.signalT = 0; world.updateSignals = (dt) => { world.signalT = (world.signalT + dt) % 28; const t = world.signalT; setPhase(t < 11 ? 0 : t < 14 ? 1 : t < 25 ? 2 : 3); };

  // ---------- highway: W-beam guardrail on the city side, overhead gantry signs ----------
  const rails = [], posts = [];
  const in0 = L(0) + roadW(0) / 2 + 0.25, in1 = L(N) - roadW(N) / 2 - 0.25;
  for (let j = 0; j < N; j++) {
    const a = L(j) + roadW(j) / 2 + 4, b = L(j + 1) - roadW(j + 1) / 2 - 4, len = b - a, mid = (a + b) / 2;
    for (const e of [in0, in1]) {
      rails.push([e, 0.55, mid, 0, 0.12, 1, len]); rails.push([mid, 0.55, e, Math.PI / 2, 0.12, 1, len]);
      for (let s = a; s <= b; s += 4) { posts.push([e, 0, s]); posts.push([s, 0, e]); }
      world.addRect(e - 0.15, a, e + 0.15, b, 'wall'); world.addRect(a, e - 0.15, b, e + 0.15, 'wall');
    }
  }
  inst(scene, box(1, 0.32, 1), galv, rails);
  inst(scene, box(0.14, 0.75, 0.1), steel, posts, false);
  // gantries across the outer highway with green guide signs (fictional destinations)
  const dests = [['DOWNTOWN', 'NEXT RIGHT'], ['PORT DOCKS', 'EXIT 4'], ['KESTREL HILLS', '2 KM'], ['AIRPORT', 'EXIT 11'], ['OLD TOWN', 'EXIT 6'], ['HARBOR BRIDGE', '1 KM'], ['INDUSTRIAL', 'EXIT 9'], ['CITY CENTER', 'KEEP LEFT']];
  const signMats = dests.map(([a, b]) => new THREE.MeshStandardMaterial({ roughness: 0.4, map: signCanvas(512, 200, (x, w, h) => {
    x.fillStyle = '#0e6a3b'; x.fillRect(0, 0, w, h); x.strokeStyle = '#eef3ee'; x.lineWidth = 6; x.strokeRect(8, 8, w - 16, h - 16);
    x.fillStyle = '#f4f6f2'; x.textAlign = 'center'; x.font = 'bold 74px Arial Narrow, Arial'; x.fillText(a, w / 2, 100); x.font = 'bold 44px Arial Narrow, Arial'; x.fillText(b + '  ↗', w / 2, 160); }) }));
  const gx = [], gb = [], signs = signMats.map(() => []);
  const hw = roadW(0); let si = 0;
  for (const [side, axis] of [[L(0), 'x'], [L(N), 'x'], [L(0), 'z'], [L(N), 'z']]) {
    for (const t of [L(3) + 75, L(9) - 75]) {
      const c = side, a = c - hw / 2 - 1, b = c + hw / 2 + 1; const P = (u, v) => axis === 'x' ? [u, v] : [v, u];
      for (const e of [a, b]) { const [px, pz] = P(e, t); gx.push([px, 0, pz]); world.addCircle(px, pz, 0.35, 'tree'); }
      const [mx, mz] = P(c, t); gb.push([mx, 6.6, mz, axis === 'x' ? 0 : Math.PI / 2, hw + 2, 1, 1]);
      const [sx, sz] = P(c - hw / 4, t); signs[si % signMats.length].push([sx, 6.75, sz, axis === 'x' ? 0 : Math.PI / 2]); si++;
      const [sx2, sz2] = P(c + hw / 4, t); signs[si % signMats.length].push([sx2, 6.75, sz2, axis === 'x' ? 0 : Math.PI / 2]); si++;
    }
  }
  inst(scene, new THREE.CylinderGeometry(0.22, 0.26, 7.4, 8).translate(0, 3.7, 0), galv, gx);
  inst(scene, box(1, 0.5, 0.5), galv, gb);
  const sg = new THREE.PlaneGeometry(6.2, 2.4); sg.translate(0, 1.4, 0); const sgBack = sg.clone().rotateY(Math.PI);
  signs.forEach((list, i) => { if (!list.length) return; inst(scene, sg, signMats[i], list.map(s => [s[0], s[1], s[2], s[3] + 0.0]), false); inst(scene, sgBack, signMats[(i + 3) % signMats.length], list, false); });

  // ---------- rooftop billboards (fictional brands), lit at night ----------
  const ads = [
    ['REDLINE 99.9', 'THE CITY AFTER DARK', '#101014', '#ff3b30', '#ffb03a'],
    ['NITRO COLA', 'TASTE THE BOOST', '#0b2a6b', '#ffffff', '#8fd0ff'],
    ['CALDER MOTORS', 'ZERO DOWN · DRIVE TONIGHT', '#f2efe6', '#1c1c1c', '#c0262b'],
    ['APEX TYRES', 'GRIP IS EVERYTHING', '#151515', '#ffd23a', '#ffffff'],
    ['HARBOR LIGHT', 'CASINO · HOTEL · SPA', '#3a0f4a', '#ffd9f2', '#ff5fb0'],
    ['KESTREL AIR', 'FLY PORT CALDER', '#0f4f5c', '#ffffff', '#ffd23a']];
  const adMats = ads.map(([a, b, bg, fg, ac]) => { const t = signCanvas(512, 224, (x, w, h) => {
    x.fillStyle = bg; x.fillRect(0, 0, w, h); x.fillStyle = ac; x.fillRect(0, h - 26, w, 26); x.fillStyle = fg; x.textAlign = 'center';
    x.font = 'italic 900 86px Arial Black, Arial'; x.fillText(a, w / 2, 112, w - 30); x.font = 'bold 34px Arial Narrow, Arial'; x.fillText(b, w / 2, 168, w - 40); });
    return new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.6 }); });
  world.adMats = adMats;
  const R = rng(909); const boards = adMats.map(() => []), frames = [];
  for (const b of world.buildings) { if (b.noCol || !((b.style === 1 && b.h > 28) || b.style === 0) || b.h > 70 || R() > 0.3) continue;
    const along = b.w > b.d, ry = along ? 0 : Math.PI / 2, fw = Math.min(14, (along ? b.w : b.d) * 0.8), y = b.h + 1.2;
    const k = R() * adMats.length | 0; boards[k].push([b.x, y, b.z, ry + (R() < 0.5 ? Math.PI : 0), fw / 12, 1, 1]); frames.push([b.x, b.h, b.z, ry, fw / 12, 1, 1]); }
  const bg = new THREE.PlaneGeometry(12, 5.25); bg.translate(0, 2.62, 0.2);
  boards.forEach((list, i) => { if (list.length) inst(scene, bg, adMats[i], list, false); });
    inst(scene, box(12.4, 5.6, 0.25, 1.1), dark, frames);
}

// ---------- distant skyline + rolling hills (replaces the cone mountains) ----------
export function buildHorizon(scene, bldMat, R) {
  // skyline clusters: a ring of towers well outside the city, hazed by fog; shares the building shader (lit windows at night)
  const towers = [];
  const clusters = [[0.35, 1350, 1.0], [1.2, 1600, 0.7], [2.3, 1250, 0.85], [3.3, 1800, 0.6], [4.3, 1450, 0.9], [5.4, 1700, 0.75]];
  for (const [ang, rad, dens] of clusters) {
    const n = 26 + (dens * 26 | 0);
    for (let i = 0; i < n; i++) {
      const a = ang + (R() - 0.5) * 0.55, r = rad + (R() - 0.5) * 260; const core = 1 - Math.abs(a - ang) / 0.28;
      const h = 35 + Math.pow(R(), 1.3) * 230 * Math.max(0.2, core) * dens + (core > 0.5 ? 40 + R() * 120 : 0);
      towers.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, w: 18 + R() * 34, d: 18 + R() * 34, h, ry: 0 });
    }
  }
  // sparse low-rise filling the gaps
  for (let i = 0; i < 160; i++) { const a = R() * Math.PI * 2, r = 1150 + R() * 700; towers.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, w: 20 + R() * 40, d: 20 + R() * 40, h: 8 + R() * 22, ry: 0 }); }
  const geo = new THREE.BoxGeometry(1, 1, 1); geo.translate(0, 0.5, 0);
  const st = new Float32Array(towers.length); towers.forEach((t, i) => { st[i] = t.h > 40 ? 0 : (R() < 0.5 ? 1 : 3); });
  geo.setAttribute('aStyle', new THREE.InstancedBufferAttribute(st, 1));
  const im = new THREE.InstancedMesh(geo, bldMat, towers.length); const o = new THREE.Object3D(); const c = new THREE.Color();
  const pal = [0x8f9aa3, 0x737f8a, 0xa3a59c, 0x5f6b77, 0x9b8c7a, 0xb0b4b6];
  towers.forEach((t, i) => { o.position.set(t.x, 0, t.z); o.rotation.y = t.ry; o.scale.set(t.w, t.h, t.d); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.setHex(pal[i % pal.length])); });
  im.castShadow = false; im.receiveShadow = false; scene.add(im);
  // rolling hills: smooth ring, low near the skyline rising to ridges far out
  const segA = 160, segR = 10, r0 = 2000, r1 = 3600; const pos = [], idx = [];
  for (let j = 0; j <= segR; j++) for (let i = 0; i <= segA; i++) {
    const a = i / segA * Math.PI * 2, t = j / segR, r = r0 + (r1 - r0) * t;
    const n = Math.sin(a * 3 + 1.3) * 0.5 + Math.sin(a * 7 + 0.4) * 0.3 + Math.sin(a * 13 + 2.1) * 0.15 + Math.sin(a * 23) * 0.06;
    const hgt = Math.max(0, (n * 0.5 + 0.55)) * 420 * Math.pow(Math.sin(t * Math.PI * 0.92), 1.4) + t * 60;
    pos.push(Math.cos(a) * r, hgt - 2, Math.sin(a) * r);
  }
  for (let j = 0; j < segR; j++) for (let i = 0; i < segA; i++) { const a = j * (segA + 1) + i, b = a + 1, c2 = a + segA + 1, d = c2 + 1; idx.push(a, c2, b, b, c2, d); }
  const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); hg.setIndex(idx); hg.computeVertexNormals();
  const hm = new THREE.Mesh(hg, new THREE.MeshStandardMaterial({ color: 0x5d6a48, roughness: 1 })); scene.add(hm);
  return im;
}
