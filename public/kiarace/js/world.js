// Redline Heat — procedural city of Port Calder
import * as THREE from 'three';
import { ASSETS, NearSwap } from './assets.js?v=22';
import { asphaltTextures, roadTextures, buildStreetFurniture, buildHorizon } from './world3.js?v=22';

export const B = 150, N = 12, HALF = (N / 2) * B;
export const L = (i) => (i - N / 2) * B;
export const roadW = (i) => (i === 0 || i === N) ? 30 : (i % 4 === 0 ? 22 : 15);
export const lanes = (i) => (roadW(i) >= 22 ? 2 : 1);
export const EDGE = HALF + 15;

export function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ---------- quad batch helper ----------
class Batch {
  constructor() { this.p = []; this.uv = []; this.n = []; this.c = []; this.i = []; }
  quad(x0, z0, x1, z1, y, u0 = 0, v0 = 0, u1 = 1, v1 = 1, rotUV = false, col) {
    const b = this.p.length / 3;
    this.p.push(x0, y, z0, x1, y, z0, x1, y, z1, x0, y, z1);
    if (!rotUV) this.uv.push(u0, v0, u1, v0, u1, v1, u0, v1); else this.uv.push(u0, v0, u0, v1, u1, v1, u1, v0);
    this.n.push(0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0);
    if (col) for (let k = 0; k < 4; k++) this.c.push(col.r, col.g, col.b);
    this.i.push(b, b + 2, b + 1, b, b + 3, b + 2);
  }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); if (this.c.length) g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); return g; }
}

function canvasTex(w, h, draw, repeat = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); draw(x, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; } t.anisotropy = 8; return t;
}
function noiseFill(x, w, h, base, amt, n = 4000) { x.fillStyle = base; x.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { const v = Math.random() * amt | 0; x.fillStyle = `rgba(${v},${v},${v},0.08)`; x.fillRect(Math.random() * w, Math.random() * h, 2, 2); } }

export class World {
  constructor(scene, quality) {
    this.scene = scene; this.q = quality; this.colliders = []; this.circles = []; this.hash = new Map(); this.cell = 25;
    this.props = []; this.propHash = new Map(); this.speedTraps = []; this.breakers = []; this.hides = []; this.blocks = [];
    this.sidewalkPaths = []; this.parkSpots = []; this.lampSpots = [];
    this.mat = {};
    this.build();
  }
  key(cx, cz) { return cx * 10007 + cz; }
  addRect(x0, z0, x1, z1, tag) {
    const r = { x0: Math.min(x0, x1), z0: Math.min(z0, z1), x1: Math.max(x0, x1), z1: Math.max(z0, z1), tag }; const id = this.colliders.length; this.colliders.push(r);
    const c = this.cell; for (let cx = Math.floor(r.x0 / c); cx <= Math.floor(r.x1 / c); cx++) for (let cz = Math.floor(r.z0 / c); cz <= Math.floor(r.z1 / c); cz++) { const k = this.key(cx, cz); let a = this.hash.get(k); if (!a) this.hash.set(k, a = { r: [], c: [] }); a.r.push(r); }
    return r;
  }
  addCircle(x, z, rad, tag) {
    const o = { x, z, r: rad, tag, on: true }; this.circles.push(o); const c = this.cell;
    for (let cx = Math.floor((x - rad) / c); cx <= Math.floor((x + rad) / c); cx++) for (let cz = Math.floor((z - rad) / c); cz <= Math.floor((z + rad) / c); cz++) { const k = this.key(cx, cz); let a = this.hash.get(k); if (!a) this.hash.set(k, a = { r: [], c: [] }); a.c.push(o); }
    return o;
  }
  near(x, z) { return this.hash.get(this.key(Math.floor(x / this.cell), Math.floor(z / this.cell))); }
  solidAt(x, z, pad = 0) {
    const h = this.near(x, z); if (!h) return false;
    for (const r of h.r) if (x > r.x0 - pad && x < r.x1 + pad && z > r.z0 - pad && z < r.z1 + pad) return true;
    return false;
  }
  los(ax, az, bx, bz) { // true if no building between
    const dx = bx - ax, dz = bz - az, d = Math.hypot(dx, dz), n = Math.ceil(d / 5);
    for (let i = 1; i < n; i++) { const t = i / n; if (this.solidAt(ax + dx * t, az + dz * t)) return false; }
    return true;
  }
  // nearest grid line index & distance
  nearestLine(v) { const i = Math.round(v / B + N / 2); return Math.max(0, Math.min(N, i)); }
  onRoad(x, z) { const i = this.nearestLine(x), j = this.nearestLine(z); return Math.abs(x - L(i)) < roadW(i) / 2 || Math.abs(z - L(j)) < roadW(j) / 2; }
  inHide(x, z) { for (const h of this.hides) if (x > h.x0 && x < h.x1 && z > h.z0 && z < h.z1) return h; return null; }

  build() {
    const S = this.scene, R = rng(1337);
    // ---------- materials & textures ----------
    const asphalt = canvasTex(256, 256, (x, w, h) => noiseFill(x, w, h, '#2b2d31', 255, 9000));
    const roadTex = (lanesPer, width) => canvasTex(128, 256, (x, w, h) => {
      noiseFill(x, w, h, '#2a2c30', 255, 3000);
      const px = w / width;
      x.fillStyle = '#d8d4c8'; x.fillRect(px * 0.6, 0, px * 0.18, h); x.fillRect(w - px * 0.78, 0, px * 0.18, h);
      if (lanesPer === 1) { x.fillStyle = '#e0b43c'; x.fillRect(w / 2 - px * 0.2, 0, px * 0.14, h); x.fillRect(w / 2 + px * 0.06, 0, px * 0.14, h); }
      else { x.fillStyle = '#e0b43c'; x.fillRect(w / 2 - px * 0.25, 0, px * 0.15, h); x.fillRect(w / 2 + px * 0.1, 0, px * 0.15, h); x.fillStyle = '#d8d4c8'; for (const s of [-1, 1]) { const lx = w / 2 + s * px * width / 4; x.fillRect(lx - px * 0.08, 0, px * 0.16, h * 0.45); } }
      for (let i = 0; i < 40; i++) { x.fillStyle = 'rgba(0,0,0,0.12)'; x.fillRect(Math.random() * w, Math.random() * h, 3 + Math.random() * 10, 30 + Math.random() * 80); }
    });
    const hwTex = canvasTex(128, 256, (x, w, h) => { noiseFill(x, w, h, '#2e3034', 255, 3000); const px = w / 30; x.fillStyle = '#d8d4c8'; x.fillRect(px * 0.8, 0, px * 0.2, h); x.fillRect(w - px, 0, px * 0.2, h); x.fillStyle = '#e0b43c'; x.fillRect(w / 2 - px * 0.6, 0, px * 0.2, h); x.fillRect(w / 2 + px * 0.4, 0, px * 0.2, h); x.fillStyle = '#d8d4c8'; for (const lx of [7.5, 22.5]) x.fillRect(px * lx - 2, 0, 4, h * 0.4); });
    const walkTex = canvasTex(128, 128, (x, w, h) => { noiseFill(x, w, h, '#8f8a80', 255, 2000); x.strokeStyle = 'rgba(40,35,30,0.35)'; x.lineWidth = 2; for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(i * 32, 0); x.lineTo(i * 32, h); x.stroke(); x.beginPath(); x.moveTo(0, i * 32); x.lineTo(w, i * 32); x.stroke(); } });
    const grassTex = canvasTex(128, 128, (x, w, h) => { x.fillStyle = '#4d6a2c'; x.fillRect(0, 0, w, h); for (let i = 0; i < 3000; i++) { x.fillStyle = `hsla(${70 + Math.random() * 40},45%,${18 + Math.random() * 22}%,0.5)`; x.fillRect(Math.random() * w, Math.random() * h, 2, 3); } });
    const lotTex = canvasTex(128, 128, (x, w, h) => { noiseFill(x, w, h, '#34363a', 255, 2000); x.fillStyle = '#cfcab8'; for (let i = 0; i < 4; i++) x.fillRect(i * 32 + 1, 0, 3, h * 0.55); });
    const zebra = canvasTex(64, 64, (x, w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = 'rgba(225,222,210,0.9)'; for (let i = 0; i < 4; i++) x.fillRect(i * 16 + 3, 0, 9, h); });
    const M = (o) => new THREE.MeshStandardMaterial(o);
    const T1 = roadTextures(1, 15, true), T2 = roadTextures(2, 22, true), TH = roadTextures(2, 30, true), TI = asphaltTextures(1024, 1024, { seed: 99, patches: 6, cracks: 10 });
    const ns = new THREE.Vector2(0.55, 0.55);
    this.mat.road1 = M({ map: T1.map, normalMap: T1.normalMap, normalScale: ns, roughness: 0.86 });
    this.mat.road2 = M({ map: T2.map, normalMap: T2.normalMap, normalScale: ns, roughness: 0.85 });
    this.mat.hw = M({ map: TH.map, normalMap: TH.normalMap, normalScale: ns, roughness: 0.84 });
    this.mat.ix = M({ map: TI.map, normalMap: TI.normalMap, normalScale: ns, roughness: 0.87 });
    this.mat.walk = M({ map: walkTex, roughness: 0.95 });
    this.mat.grass = M({ map: grassTex, roughness: 1 });
    this.mat.lot = M({ map: lotTex, roughness: 0.9 });
    this.mat.zebra = M({ map: zebra, transparent: true, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2 });
    this.mat.plaza = M({ map: walkTex, color: 0xc9b9a0, roughness: 0.9 });

    // ---------- ground ----------
    const g = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000), M({ map: grassTex, color: 0x9aa070, roughness: 1 }));
    g.material.map = grassTex.clone(); g.material.map.repeat.set(600, 600); g.material.map.needsUpdate = true;
    g.rotation.x = -Math.PI / 2; g.position.y = -0.35; g.receiveShadow = true; S.add(g);
    const under = new THREE.Mesh(new THREE.PlaneGeometry(EDGE * 2 + 40, EDGE * 2 + 40), this.mat.ix); under.rotation.x = -Math.PI / 2; under.position.y = -0.12; under.receiveShadow = true;
    S.add(under);

    // ---------- roads ----------
    const rb = { road1: new Batch(), road2: new Batch(), hw: new Batch() };
    const len0 = L(0) - 15, len1 = L(N) + 15;
    for (let i = 0; i <= N; i++) {
      const w = roadW(i), m = w >= 30 ? 'hw' : (w >= 22 ? 'road2' : 'road1'), x = L(i), rep = (len1 - len0) / 12;
      rb[m].quad(x - w / 2, len0, x + w / 2, len1, 0.0, 0, 0, 1, rep); // vertical (along z)
      rb[m].quad(len0, x - w / 2, len1, x + w / 2, 0.003, 0, 0, 1, rep, true); // horizontal (along x)
    }
    for (const k in rb) { const m = new THREE.Mesh(rb[k].geo(), this.mat[k]); m.receiveShadow = true; S.add(m); }
    const ixb = new Batch(), zb = new Batch();
    for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) {
      const x = L(i), z = L(j), wi = roadW(i) / 2, wj = roadW(j) / 2;
      ixb.quad(x - wi, z - wj, x + wi, z + wj, 0.006, x / 40, z / 40, (x + 2 * wi) / 40, (z + 2 * wj) / 40);
      if (i > 0 && i < N && j > 0 && j < N) {
        const cw = 3.2; // crosswalk bands outside intersection
        zb.quad(x - wi, z - wj - cw - 0.5, x + wi, z - wj - 0.5, 0.009, 0, 0, wi * 2 / 4, 1);
        zb.quad(x - wi, z + wj + 0.5, x + wi, z + wj + cw + 0.5, 0.009, 0, 0, wi * 2 / 4, 1);
        zb.quad(x - wi - cw - 0.5, z - wj, x - wi - 0.5, z + wj, 0.009, 0, 0, wj * 2 / 4, 1, true);
        zb.quad(x + wi + 0.5, z - wj, x + wi + cw + 0.5, z + wj, 0.009, 0, 0, wj * 2 / 4, 1, true);
      }
    }
    asphalt.repeat.set(1, 1);
    const ixm = new THREE.Mesh(ixb.geo(), this.mat.ix); ixm.receiveShadow = true; S.add(ixm);
    const zm = new THREE.Mesh(zb.geo(), this.mat.zebra); zm.receiveShadow = true; S.add(zm);

    // ---------- blocks ----------
    const bld = []; // {x,z,w,d,h,style,color}
    const roofs = []; const trees = []; const walkB = new Batch(), grassB = new Batch(), lotB = new Batch(), plazaB = new Batch(), curbB = [];
    const pal = {
      tower: [0x8aa0b4, 0x6f8799, 0xa9b6bd, 0x5d6f80, 0x9c9a8f, 0x7b8f98],
      mid: [0x9a6b52, 0xb48a66, 0x8c5a48, 0xc2a587, 0x7a6a5a, 0xa77d5a, 0xd0c2a8],
      house: [0xd9c9a8, 0xb9c8c9, 0xe0d2b4, 0xa8b49a, 0xd1b39a, 0xc7c2b8],
      ware: [0x8d8f86, 0x9c8c74, 0x6f7b80, 0xa0a39a]
    };
    const pick = (a) => a[Math.floor(R() * a.length)];
    const special = { park: new Set(['3,8', '8,3', '6,10', '1,5', '10,6', '5,1']), lot: new Set(['4,4', '7,2', '2,9', '9,9']), cons: new Set(['5,7', '9,4', '2,2']) };
    for (let bi = 0; bi < N; bi++) for (let bj = 0; bj < N; bj++) {
      const x0 = L(bi) + roadW(bi) / 2, x1 = L(bi + 1) - roadW(bi + 1) / 2, z0 = L(bj) + roadW(bj) / 2, z1 = L(bj + 1) - roadW(bj + 1) / 2;
      const sw = 4, ix0 = x0 + sw, ix1 = x1 - sw, iz0 = z0 + sw, iz1 = z1 - sw;
      const d = Math.max(Math.abs(bi - 5.5), Math.abs(bj - 5.5));
      const k = bi + ',' + bj; let type;
      if (special.park.has(k)) type = 'park'; else if (special.lot.has(k)) type = 'lot'; else if (special.cons.has(k)) type = 'cons';
      else if (d < 2) type = 'down'; else if (bi >= 8 && bj <= 3 || bi <= 2 && bj >= 9) type = 'ind'; else if (d >= 4.5) type = 'res'; else type = 'mid';
      const blk = { bi, bj, x0, x1, z0, z1, ix0, ix1, iz0, iz1, type }; this.blocks.push(blk);
      // sidewalk ring
      walkB.quad(x0, z0, x1, iz0, 0.02, x0 / 6, z0 / 6, x1 / 6, iz0 / 6); walkB.quad(x0, iz1, x1, z1, 0.02, x0 / 6, iz1 / 6, x1 / 6, z1 / 6);
      walkB.quad(x0, iz0, ix0, iz1, 0.02, x0 / 6, iz0 / 6, ix0 / 6, iz1 / 6); walkB.quad(ix1, iz0, x1, iz1, 0.02, ix1 / 6, iz0 / 6, x1 / 6, iz1 / 6);
      curbB.push([x0, z0, x1, z1]);
      this.sidewalkPaths.push([[x0 + 2, z0 + 2], [x1 - 2, z0 + 2], [x1 - 2, z1 - 2], [x0 + 2, z1 - 2]]);
      // lamps along sidewalk
      for (let s = x0 + 12; s < x1 - 8; s += 36) { this.lampSpots.push([s, z0 + 1.2, 0]); this.lampSpots.push([s, z1 - 1.2, Math.PI]); }
      for (let s = z0 + 12; s < z1 - 8; s += 36) { this.lampSpots.push([x0 + 1.2, s, Math.PI / 2]); this.lampSpots.push([x1 - 1.2, s, -Math.PI / 2]); }
      if (type === 'park') {
        grassB.quad(ix0, iz0, ix1, iz1, 0.015, ix0 / 8, iz0 / 8, ix1 / 8, iz1 / 8);
        // paths through park (drivable shortcut)
        const cx = (ix0 + ix1) / 2, cz = (iz0 + iz1) / 2;
        plazaB.quad(cx - 4, iz0, cx + 4, iz1, 0.02, 0, iz0 / 6, 8 / 6, iz1 / 6); plazaB.quad(ix0, cz - 4, ix1, cz + 4, 0.021, ix0 / 6, 0, ix1 / 6, 8 / 6);
        for (let t = 0; t < 46; t++) { const x = ix0 + 4 + R() * (ix1 - ix0 - 8), z = iz0 + 4 + R() * (iz1 - iz0 - 8); if (Math.abs(x - cx) < 7 || Math.abs(z - cz) < 7) continue; trees.push([x, z, 0.8 + R() * 0.6]); this.addCircle(x, z, 0.7, 'tree'); }
        blk.hasFountain = true; this.addCircle(cx, cz, 0.01, 'none');
      } else if (type === 'lot') {
        lotB.quad(ix0, iz0, ix1, iz1, 0.015, ix0 / 4, iz0 / 4, ix1 / 4, iz1 / 4);
        for (let r = 0; r < 4; r++) for (let c = 0; c < 12; c++) if (R() < 0.35) this.parkSpots.push([ix0 + 8 + c * 10, iz0 + 14 + r * 30, Math.PI / 2 * (r % 2 ? 1 : -1) + Math.PI / 2]);
      } else if (type === 'cons') {
        lotB.quad(ix0, iz0, ix1, iz1, 0.015, ix0 / 4, iz0 / 4, ix1 / 4, iz1 / 4);
        // one tall unfinished frame
        bld.push({ x: (ix0 + ix1) / 2 + 20, z: (iz0 + iz1) / 2 + 20, w: 50, d: 45, h: 24 + R() * 20, style: 3, color: 0x7d7f7a });
      } else {
        const cfg = { down: [2, 2, 40, 150, 0], mid: [2, 3, 14, 40, 1], res: [3, 3, 7, 11, 2], ind: [1, 2, 10, 16, 3] }[type];
        const [cols, rows, hmin, hmax, style] = cfg; const alley = type === 'res' ? 10 : 9;
        const cw = (ix1 - ix0 - alley * (cols - 1)) / cols, rh = (iz1 - iz0 - alley * (rows - 1)) / rows;
        for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
          const lx0 = ix0 + c * (cw + alley), lz0 = iz0 + r * (rh + alley);
          if (type !== 'down' && R() < 0.12) { plazaB.quad(lx0, lz0, lx0 + cw, lz0 + rh, 0.016, lx0 / 6, lz0 / 6, (lx0 + cw) / 6, (lz0 + rh) / 6); for (let t = 0; t < 3; t++) { const x = lx0 + 5 + R() * (cw - 10), z = lz0 + 5 + R() * (rh - 10); trees.push([x, z, 0.7 + R() * 0.4]); this.addCircle(x, z, 0.7, 'tree'); } continue; }
          const m = type === 'res' ? 2 + R() * 3 : R() * 2.5;
          const w = cw - m * 2, dd = rh - m * 2; let h = hmin + Math.pow(R(), 1.6) * (hmax - hmin);
          if (type === 'down') h *= 1 - 0.35 * (Math.max(Math.abs(bi - 5.5), Math.abs(bj - 5.5)) - 0.5);
          const st = type === 'down' && R() < 0.35 ? 1 : style;
          const color = st === 0 ? pick(pal.tower) : st === 1 ? pick(pal.mid) : st === 2 ? pick(pal.house) : pick(pal.ware);
          bld.push({ x: lx0 + cw / 2, z: lz0 + rh / 2, w, d: dd, h, style: st, color });
          if (type === 'down' && h > 70 && R() < 0.7) bld.push({ x: lx0 + cw / 2, z: lz0 + rh / 2, w: w * 0.62, d: dd * 0.62, h: h + 10 + R() * 30, style: 0, color, noCol: true });
          if (type === 'res') { bld[bld.length - 1].roofIdx = roofs.length; bld[bld.length - 1].roofH = 0; roofs.push({ x: lx0 + cw / 2, z: lz0 + rh / 2, w: w + 0.6, d: dd + 0.6, y: h, h: 2.5 + R() * 1.5, color: R() < 0.5 ? 0x7a3b2e : 0x4a4f57, rot: R() < 0.5 }); if (R() < 0.6) { const tx = lx0 + R() * cw, tz = lz0 + rh + 3; if (tz < iz1) { trees.push([tx, Math.min(tz, iz1 - 1), 0.6]); } } }
        }
      }
    }
    for (const b of bld) if (!b.noCol) this.addRect(b.x - b.w / 2, b.z - b.d / 2, b.x + b.w / 2, b.z + b.d / 2, 'bld');
    this.buildings = bld;
    for (const [bt, mt] of [[walkB, 'walk'], [grassB, 'grass'], [lotB, 'lot'], [plazaB, 'plaza']]) { if (!bt.p.length) continue; const m = new THREE.Mesh(bt.geo(), this.mat[mt]); m.receiveShadow = true; S.add(m); }
    // curbs: thin raised strips around blocks
    {
      const geo = new THREE.BoxGeometry(1, 1, 1); geo.translate(0, 0.5, 0);
      const cm = new THREE.InstancedMesh(geo, M({ color: 0xa39d92, roughness: 0.9 }), curbB.length * 4); let n = 0; const o = new THREE.Object3D();
      for (const [x0, z0, x1, z1] of curbB) { for (const [cx, cz, sx, sz] of [[(x0 + x1) / 2, z0, x1 - x0, 0.35], [(x0 + x1) / 2, z1, x1 - x0, 0.35], [x0, (z0 + z1) / 2, 0.35, z1 - z0], [x1, (z0 + z1) / 2, 0.35, z1 - z0]]) { o.position.set(cx, 0, cz); o.scale.set(sx, 0.16, sz); o.updateMatrix(); cm.setMatrixAt(n++, o.matrix); } }
      cm.receiveShadow = true; S.add(cm);
    }
    // ---------- buildings mesh ----------
    this.buildBuildings(bld);
    this.buildRoofs(roofs);
    this.buildTrees(trees);
    // ---------- highway guard walls / world boundary ----------
    const wallM = M({ color: 0x9c9890, roughness: 0.85 });
    const E = EDGE + 1.5;
    for (const [x0, z0, x1, z1] of [[-E - 6, -E - 6, E + 6, -E], [-E - 6, E, E + 6, E + 6], [-E - 6, -E, -E, E], [E, -E, E + 6, E]]) { this.addRect(x0, z0, x1, z1, 'wall'); }
    for (const [x, z, w, d] of [[0, -E - 0.4, E * 2, 0.8], [0, E + 0.4, E * 2, 0.8], [-E - 0.4, 0, 0.8, E * 2], [E + 0.4, 0, 0.8, E * 2]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 1.1, d), wallM); m.position.set(x, 0.55, z); m.castShadow = m.receiveShadow = true; S.add(m); }
    for (let k = 0; k < 200; k++) R(); // keep the shared RNG sequence identical to before
    this.horizon = buildHorizon(S, this.bldMat, rng(5150));
    buildStreetFurniture(this, S);
    this.buildProps(R);
    this.buildSpeedTraps();
    this.buildHides();
    this.buildBreakers(R);
    this.buildMinimap();
    this.setupGLB();
  }

  buildBuildings(bld) {
    const geo = new THREE.BoxGeometry(1, 1, 1); geo.translate(0, 0.5, 0);
    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, metalness: 0.0 });
    const styleArr = new Float32Array(bld.length);
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uNight = this.uNight = this.uNight || { value: 0 };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aStyle; varying float vStyle; varying vec3 vWP; varying vec3 vWN; varying vec3 vScale;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvStyle=aStyle; vec4 wp4 = modelMatrix * instanceMatrix * vec4(position,1.0); vWP=wp4.xyz; vWN=normalize(mat3(modelMatrix*instanceMatrix)*normal); vScale=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        uniform float uNight; varying float vStyle; varying vec3 vWP; varying vec3 vWN; varying vec3 vScale;
        float h21(vec2 p){ p=fract(p*vec2(0.1031,0.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
        float gWin; float gLit;`)
        .replace('#include <color_fragment>', `#include <color_fragment>
        {
          vec3 n=normalize(vWN); float side=step(abs(n.y),0.5);
          vec2 hz = abs(n.x)>abs(n.z) ? vec2(vWP.z, vWP.y) : vec2(vWP.x, vWP.y);
          vec2 sp; vec4 wr;
          if(vStyle<0.5){ sp=vec2(2.6,3.8); wr=vec4(0.04,0.96,0.12,0.92); }
          else if(vStyle<1.5){ sp=vec2(3.4,3.6); wr=vec4(0.22,0.78,0.3,0.82); }
          else if(vStyle<2.5){ sp=vec2(4.5,3.2); wr=vec4(0.3,0.66,0.35,0.78); }
          else { sp=vec2(7.0,6.0); wr=vec4(0.1,0.9,0.62,0.86); }
          vec2 f=fract(hz/sp); vec2 cell=floor(hz/sp);
          float w = side*step(wr.x,f.x)*step(f.x,wr.y)*step(wr.z,f.y)*step(f.y,wr.w)*step(1.2,vWP.y);
          float top = 1.0-side;
          float hb = h21(floor(vWP.xz/7.0)+cell.x*0.0);
          gWin=w; gLit = step(0.72, h21(cell+floor(vWP.xz*0.02)*17.0+vStyle*7.0));
          vec3 glass = mix(vec3(0.16,0.22,0.28), vec3(0.42,0.52,0.6), clamp((vWP.y/120.0),0.0,1.0));
          if(vStyle>2.5) glass=vec3(0.25,0.28,0.3);
          // ---- facade materials (faded out with distance via derivatives to avoid shimmer) ----
          float aa = clamp(1.0 - max(fwidth(hz.x), fwidth(hz.y))*5.0, 0.0, 1.0);
          vec3 wall = diffuseColor.rgb*(0.85+0.15*hb);
          float y = vWP.y, H = vScale.y;
          if(vStyle<0.5){ // tower: vertical mullion fins + spandrel panels
            float fin = step(0.94, fract(hz.x/sp.x+0.5)); wall *= 1.0 - fin*0.28*aa;
            float pj = step(0.5, fract(hz.x/(sp.x*0.5))); wall *= 1.0 - side*0.05*pj*aa;
          } else if(vStyle<1.5){ // brick: running bond courses
            float row = floor(y/0.28); float bx = fract(hz.x/0.62 + 0.5*mod(row,2.0)); float by = fract(y/0.28);
            float mortar = max(step(0.93, bx), step(0.86, by));
            float bn = h21(vec2(floor(hz.x/0.62 + 0.5*mod(row,2.0)), row));
            wall = mix(wall*(0.86+0.2*bn), vec3(0.66,0.62,0.56)*(0.85+0.15*hb), mortar*0.6) * aa + wall*(1.0-aa);
            float lintel = step(wr.w, f.y)*step(f.y, wr.w+0.05)*step(wr.x-0.03,f.x)*step(f.x,wr.y+0.03);
            wall = mix(wall, vec3(0.78,0.74,0.66), side*lintel*0.8);
          } else if(vStyle<2.5){ // house: lap siding
            float lap = fract(y/0.22); wall *= 1.0 - side*(smoothstep(0.75,1.0,lap)*0.22)*aa;
          } else { // warehouse: corrugated metal + rust streaks
            float cr = 0.5+0.5*sin(hz.x*6.2832/0.24); wall *= 1.0 - side*(cr*0.18)*aa;
            float rust = smoothstep(0.55,1.0,h21(vec2(floor(hz.x*1.3),3.0)))*smoothstep(H, H-5.0, y);
            wall = mix(wall, vec3(0.42,0.27,0.18), side*rust*0.25);
          }
          // window frames / sills
          float frm = side*step(wr.x-0.04,f.x)*step(f.x,wr.y+0.04)*step(wr.z-0.05,f.y)*step(f.y,wr.w+0.04)*step(1.2,y)*(1.0-w);
          wall = mix(wall, vStyle<0.5 ? wall*0.55 : vec3(0.86,0.84,0.8)*0.75, frm*(vStyle<0.5?1.0:0.7));
          // parapet cap, base grime, rain streaks
          float cap = side*step(H-0.7, y); wall = mix(wall, wall*1.18+0.04, cap);
          wall *= mix(0.68, 1.0, smoothstep(0.0, 3.5, y));
          float streak = h21(vec2(floor(hz.x*2.0), 9.0)); wall *= 1.0 - side*0.12*smoothstep(0.6,1.0,streak)*smoothstep(H*0.4, H, y)*aa;
          diffuseColor.rgb = mix(wall, glass, w*0.92);
          // floor bands
          float band = side*step(0.93,fract(vWP.y/(sp.y)))*step(vStyle,1.5);
          diffuseColor.rgb *= 1.0-band*0.25;
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*0.55, top);
          // ground-floor shopfronts
          float shop = side*step(vWP.y,3.6)*step(0.6,vStyle)*step(vStyle,1.6)*step(0.1,fract(hz.x/8.0))*step(fract(hz.x/8.0),0.85)*step(0.4,vWP.y);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.12,0.14,0.15), shop); gWin=max(gWin,shop); gLit=max(gLit,shop);
          float awn = side*step(3.65,vWP.y)*step(vWP.y,4.25)*step(0.6,vStyle)*step(vStyle,1.6);
          vec3 awc = mix(vec3(0.55,0.12,0.1), vec3(0.1,0.3,0.22), step(0.5,h21(floor(hz/8.0)+3.0)));
          diffuseColor.rgb = mix(diffuseColor.rgb, awc*(0.8+0.2*step(0.5,fract(hz.x/0.8))), awn);
        }`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.08, gWin);')
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, 0.7, gWin*(1.0-uNight*0.8));')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += gWin*gLit*uNight*mix(vec3(1.0,0.72,0.4),vec3(0.75,0.85,1.0),step(0.8,fract(gLit*0.0+vWP.y*0.013)))*0.22;');
    };
    const im = new THREE.InstancedMesh(geo, mat, bld.length); const o = new THREE.Object3D(); const col = new THREE.Color();
    bld.forEach((b, i) => { o.position.set(b.x, 0, b.z); o.scale.set(b.w, b.h, b.d); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, col.setHex(b.color)); styleArr[i] = b.style; });
    geo.setAttribute('aStyle', new THREE.InstancedBufferAttribute(styleArr, 1));
    im.castShadow = true; im.receiveShadow = true; this.scene.add(im); this.bldMesh = im; this.bldMat = mat;
    // rooftop clutter
    const R = rng(77); const top = []; for (const b of bld) { if (b.style === 2) continue; const n = b.style === 3 ? 2 : 1 + (R() * 3 | 0); for (let k = 0; k < n; k++) top.push([b.x + (R() - 0.5) * b.w * 0.6, b.h, b.z + (R() - 0.5) * b.d * 0.6, 2 + R() * 4, 1.5 + R() * 2.5, 2 + R() * 4]); }
    const tm = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: 0x8a8d90, roughness: 0.7 }), top.length);
    top.forEach((t, i) => { o.position.set(t[0], t[1], t[2]); o.scale.set(t[3], t[4], t[5]); o.updateMatrix(); tm.setMatrixAt(i, o.matrix); }); tm.castShadow = true; this.scene.add(tm);
  }
  buildRoofs(roofs) {
    const shape = new THREE.BufferGeometry(); // unit prism, ridge along x
    const v = [-0.5, 0, -0.5, 0.5, 0, -0.5, 0.5, 1, 0, -0.5, 1, 0, -0.5, 0, 0.5, 0.5, 0, 0.5];
    shape.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); shape.setIndex([0, 3, 2, 0, 2, 1, 4, 5, 2, 4, 2, 3, 0, 4, 3, 1, 2, 5, 0, 1, 5, 0, 5, 4]); shape.computeVertexNormals();
    const im = new THREE.InstancedMesh(shape, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, flatShading: true }), roofs.length); const o = new THREE.Object3D(); const c = new THREE.Color();
    roofs.forEach((r, i) => { o.position.set(r.x, r.y, r.z); o.rotation.y = r.rot ? Math.PI / 2 : 0; o.scale.set(r.rot ? r.d : r.w, r.h, r.rot ? r.w : r.d); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.setHex(r.color)); });
    im.castShadow = true; this.scene.add(im); this.roofMesh = im; this.roofList = roofs;
  }
  buildTrees(trees) {
    const tg = new THREE.CylinderGeometry(0.18, 0.28, 3, 6); tg.translate(0, 1.5, 0);
    const fg = new THREE.IcosahedronGeometry(2.2, 1); fg.translate(0, 4.4, 0);
    const tm = new THREE.InstancedMesh(tg, new THREE.MeshStandardMaterial({ color: 0x5a4030, roughness: 1 }), trees.length);
    const fm = new THREE.InstancedMesh(fg, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, flatShading: true }), trees.length);
    const o = new THREE.Object3D(), c = new THREE.Color();
    trees.forEach((t, i) => { o.position.set(t[0], 0, t[1]); o.rotation.y = i; o.scale.setScalar(t[2] * 1.2); o.updateMatrix(); tm.setMatrixAt(i, o.matrix); fm.setMatrixAt(i, o.matrix); fm.setColorAt(i, c.setHSL(0.22 + Math.random() * 0.08, 0.45, 0.22 + Math.random() * 0.12)); });
    tm.castShadow = fm.castShadow = true; this.scene.add(tm, fm); this.treeMeshes = [tm, fm]; this.treeList = trees;
  }
  buildHills(R) {
    const m = new THREE.MeshStandardMaterial({ color: 0x6b7350, roughness: 1, flatShading: true });
    const g = new THREE.ConeGeometry(1, 1, 7, 1);
    const n = 40, im = new THREE.InstancedMesh(g, m, n), o = new THREE.Object3D();
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + R() * 0.1, r = 1500 + R() * 900; o.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); const s = 250 + R() * 400; o.scale.set(s, 90 + R() * 260, s); o.rotation.y = R() * 6; o.updateMatrix(); o.position.y = o.scale.y / 2; o.updateMatrix(); im.setMatrixAt(i, o.matrix); }
    this.scene.add(im);
  }
  // ---------- breakable props ----------
  buildProps(R) {
    const defs = {
      lamp: { geo: () => { const g1 = new THREE.CylinderGeometry(0.09, 0.13, 7, 6); g1.translate(0, 3.5, 0); return g1; }, mat: { color: 0x3a3d40, metalness: 0.6, roughness: 0.4 }, r: 0.35, mass: 2, val: 250 },
      lampHead: null,
      hydrant: { geo: () => { const g = new THREE.CylinderGeometry(0.2, 0.25, 0.8, 8); g.translate(0, 0.4, 0); return g; }, mat: { color: 0xb8261c, roughness: 0.5 }, r: 0.35, mass: 1, val: 150 },
      bench: { geo: () => { const g = new THREE.BoxGeometry(1.8, 0.5, 0.6); g.translate(0, 0.45, 0); return g; }, mat: { color: 0x6a4a30, roughness: 0.8 }, r: 0.9, mass: 1, val: 120 },
      trash: { geo: () => { const g = new THREE.CylinderGeometry(0.32, 0.28, 1, 10); g.translate(0, 0.5, 0); return g; }, mat: { color: 0x2f5d3a, roughness: 0.6 }, r: 0.4, mass: 0.5, val: 60 },
      news: { geo: () => { const g = new THREE.BoxGeometry(0.6, 1.1, 0.5); g.translate(0, 0.55, 0); return g; }, mat: { color: 0x2a62b8, roughness: 0.5 }, r: 0.45, mass: 0.6, val: 80 },
      cone: { geo: () => { const g = new THREE.ConeGeometry(0.22, 0.7, 8); g.translate(0, 0.35, 0); return g; }, mat: { color: 0xff6a10, roughness: 0.6 }, r: 0.3, mass: 0.2, val: 20 },
      barrier: { geo: () => { const g = new THREE.BoxGeometry(2.2, 0.9, 0.5); g.translate(0, 0.45, 0); return g; }, mat: { color: 0xe8e2d8, roughness: 0.6 }, r: 1.1, mass: 1, val: 90 },
      box: { geo: () => { const g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, 0.5, 0); return g; }, mat: { color: 0xa08058, roughness: 0.9 }, r: 0.6, mass: 0.4, val: 30 },
    };
    const spots = { lamp: [], hydrant: [], bench: [], trash: [], news: [], cone: [], barrier: [], box: [] };
    for (const [x, z, r] of this.lampSpots) { if (this.solidAt(x, z, 0.5)) continue; spots.lamp.push([x, z, r]); }
    for (const b of this.blocks) {
      for (let k = 0; k < 6; k++) { const side = k % 4; const t = 0.1 + R() * 0.8; let x, z; if (side === 0) { x = b.x0 + (b.x1 - b.x0) * t; z = b.z0 + 2.6; } else if (side === 1) { x = b.x0 + (b.x1 - b.x0) * t; z = b.z1 - 2.6; } else if (side === 2) { x = b.x0 + 2.6; z = b.z0 + (b.z1 - b.z0) * t; } else { x = b.x1 - 2.6; z = b.z0 + (b.z1 - b.z0) * t; }
        if (this.solidAt(x, z, 1)) continue; const ty = ['hydrant', 'bench', 'trash', 'news', 'trash', 'bench'][k]; spots[ty].push([x, z, side < 2 ? 0 : Math.PI / 2]); }
      if (b.type === 'cons') for (let k = 0; k < 24; k++) { const x = b.ix0 + 5 + R() * (b.ix1 - b.ix0 - 10), z = b.iz0 + 5 + R() * (b.iz1 - b.iz0 - 10); if (!this.solidAt(x, z, 1)) spots[k % 3 ? 'box' : 'cone'].push([x, z, R() * 3]); }
      if (b.type === 'ind') for (let k = 0; k < 10; k++) { const x = b.ix0 + R() * (b.ix1 - b.ix0), z = b.iz0 + R() * (b.iz1 - b.iz0); if (!this.solidAt(x, z, 1.2)) spots.box.push([x, z, R() * 3]); }
    }
    this.propMeshes = {};
    const o = new THREE.Object3D();
    for (const ty in spots) {
      const d = defs[ty]; const list = spots[ty]; if (!list.length) continue;
      const im = new THREE.InstancedMesh(d.geo(), new THREE.MeshStandardMaterial(d.mat), list.length); im.castShadow = true; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      list.forEach(([x, z, r], i) => { o.position.set(x, 0, z); o.rotation.set(0, r, 0); o.updateMatrix(); im.setMatrixAt(i, o.matrix); const p = { ty, idx: i, x, z, y: 0, ry: r, rx: 0, rz: 0, vx: 0, vy: 0, vz: 0, wx: 0, wz: 0, r: d.r, mass: d.mass, val: d.val, state: 0, t: 0 }; this.props.push(p); const k = this.key(Math.floor(x / this.cell), Math.floor(z / this.cell)); let a = this.propHash.get(k); if (!a) this.propHash.set(k, a = []); a.push(p); });
      this.scene.add(im); this.propMeshes[ty] = im;
    }
    // lamp heads (follow lamp instances) + night light pools
    const lamps = this.props.filter(p => p.ty === 'lamp');
    const hg = new THREE.BoxGeometry(0.5, 0.18, 1.4); hg.translate(0, 7, 0.6);
    this.lampHeadMat = new THREE.MeshStandardMaterial({ color: 0x333333, emissive: 0xffd9a0, emissiveIntensity: 0 });
    this.lampHeads = new THREE.InstancedMesh(hg, this.lampHeadMat, lamps.length); this.lampHeads.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    lamps.forEach((p, i) => { p.head = i; o.position.set(p.x, 0, p.z); o.rotation.set(0, p.ry + Math.PI, 0); o.updateMatrix(); this.lampHeads.setMatrixAt(i, o.matrix); });
    this.scene.add(this.lampHeads);
    const poolTex = canvasTex(64, 64, (x, w, h) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,210,150,0.9)'); g.addColorStop(1, 'rgba(255,210,150,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }, false);
    this.poolMat = new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 });
    const pg = new THREE.PlaneGeometry(14, 14); pg.rotateX(-Math.PI / 2);
    this.pools = new THREE.InstancedMesh(pg, this.poolMat, lamps.length);
    lamps.forEach((p, i) => { const dx = -Math.sin(p.ry) * 2.5, dz = -Math.cos(p.ry) * 2.5; o.position.set(p.x + dx, 0.05, p.z + dz); o.rotation.set(0, 0, 0); o.updateMatrix(); this.pools.setMatrixAt(i, o.matrix); });
    this.scene.add(this.pools);
  }
  propsNear(x, z) { const out = []; const c = this.cell; const cx = Math.floor(x / c), cz = Math.floor(z / c); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const l = this.propHash.get(this.key(cx + a, cz + b)); if (l) out.push(...l); } return out; }
  hitProp(p, vx, vz, speed) {
    if (p.state !== 0) return false;
    p.state = 1; const k = Math.min(1.6, speed / 20 + 0.3) / Math.sqrt(p.mass);
    p.vx = vx * 0.9 * k + (Math.random() - 0.5) * 3; p.vz = vz * 0.9 * k + (Math.random() - 0.5) * 3; p.vy = 3 + speed * 0.25 * k; p.wx = (Math.random() - 0.5) * 12; p.wz = (Math.random() - 0.5) * 12; p.t = 0;
    return true;
  }
  updateProps(dt) {
    const o = this.tmpO || (this.tmpO = new THREE.Object3D()); const dirty = {};
    for (const p of this.props) {
      if (p.state !== 1) continue; p.t += dt;
      p.vy -= 22 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rx += p.wx * dt; p.rz += p.wz * dt;
      if (p.ty === 'lamp') { p.rx = Math.min(p.rx + dt * 2.5, Math.PI / 2 * 0.98); p.y = Math.max(0, p.y); p.vx *= 0.9; p.vz *= 0.9; p.wz *= 0.9; if (p.y <= 0) p.vy = 0; }
      if (p.y < 0) { p.y = 0; p.vy *= -0.3; p.vx *= 0.6; p.vz *= 0.6; p.wx *= 0.5; p.wz *= 0.5; if (Math.abs(p.vy) < 1) p.vy = 0; }
      if (p.t > 4) { p.state = 2; }
      o.position.set(p.x, p.y, p.z); o.rotation.set(p.rx, p.ry, p.rz); o.updateMatrix(); this.propMeshes[p.ty].setMatrixAt(p.idx, o.matrix); dirty[p.ty] = 1;
      if (p.ty === 'lamp') { this.lampHeads.setMatrixAt(p.head, o.matrix); this.lampHeads.instanceMatrix.needsUpdate = true; o.scale.setScalar(0); o.updateMatrix(); this.pools.setMatrixAt(p.head, o.matrix); this.pools.instanceMatrix.needsUpdate = true; }
    }
    for (const t in dirty) this.propMeshes[t].instanceMatrix.needsUpdate = true;
  }
  resetProps() {
    const o = new THREE.Object3D(); for (const p of this.props) { if (p.state === 0) continue; p.state = 0; p.x = p.ox ?? p.x; }
  }
  // ---------- speed traps ----------
  buildSpeedTraps() {
    const spots = [[0, 0.5, 'Harbor Run'], [N, 0.62, 'East Loop'], [4, 0.3, 'Ashford Ave'], [8, 0.75, 'Kessler Blvd'], [N, 0.2, 'Northline'], [0, 0.85, 'Westgate']];
    const poleM = new THREE.MeshStandardMaterial({ color: 0x2c2f33, metalness: 0.5, roughness: 0.4 });
    spots.forEach(([line, t, name], k) => {
      const vertical = k % 2 === 0; // alternate road axis
      const c = L(line), along = L(0) + (L(N) - L(0)) * t;
      const x = vertical ? c : along, z = vertical ? along : c;
      const w = roadW(line);
      const g = new THREE.Group();
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 6.5, 8), poleM); pole.position.y = 3.25; g.add(pole);
      const cam = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.6, 1.2), new THREE.MeshStandardMaterial({ color: 0xd8d8d0, roughness: 0.4 })); cam.position.set(0, 6.4, 0); g.add(cam);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff2a1a })); bulb.position.set(0, 6.95, 0); g.add(bulb);
      const off = w / 2 + 1.5; if (vertical) g.position.set(x + off, 0, z); else g.position.set(x, 0, z + off);
      this.scene.add(g);
      // line marker on road
      const lm = new THREE.Mesh(new THREE.PlaneGeometry(vertical ? w : 0.6, vertical ? 0.6 : w), new THREE.MeshBasicMaterial({ color: 0xff3a2a, transparent: true, opacity: 0.55 })); lm.rotation.x = -Math.PI / 2; lm.position.set(x, 0.03, z); this.scene.add(lm);
      this.speedTraps.push({ name, x, z, vertical, w, best: 0, bulb, flash: 0 });
    });
  }
  // ---------- hiding spots (covered road sections / garages) ----------
  buildHides() {
    const roofM = new THREE.MeshStandardMaterial({ color: 0x6c6f72, roughness: 0.9 }), pilM = new THREE.MeshStandardMaterial({ color: 0x85827c, roughness: 0.9 });
    const defs = [[0, 0.33, 70, 'Westgate Underpass'], [N, 0.45, 80, 'East Tunnel'], [N, 0.8, 60, 'Dockside Cover'], [0, 0.7, 60, 'Old Rail Bridge'], [6, 0.12, 50, 'Central Overpass'],
      [2, 0.55, 50, 'Linden Street Arcade', true], [10, 0.35, 55, 'Vance Avenue Viaduct', true], [3, 0.6, 50, 'Rowe Street Overpass', false], [9, 0.3, 50, 'Tanner Street Cover', false], [4, 0.88, 45, 'Market Bridge', false], [8, 0.15, 50, 'Quarry Rail Shed', true]];
    defs.forEach(([line, t, len, name, vert], k) => {
      const vertical = vert ?? k % 2 === 0, c = L(line), along = L(0) + (L(N) - L(0)) * t, w = roadW(line) + 4;
      const x = vertical ? c : along, z = vertical ? along : c;
      const sx = vertical ? w : len, sz = vertical ? len : w;
      const roof = new THREE.Mesh(new THREE.BoxGeometry(sx + 2, 1.4, sz), roofM); roof.position.set(x, 7.5, z); roof.castShadow = roof.receiveShadow = true; this.scene.add(roof);
      for (let s = -len / 2 + 4; s <= len / 2 - 4; s += 14) for (const sd of [-1, 1]) {
        const px = vertical ? x + sd * (w / 2 + 0.6) : x + s, pz = vertical ? z + s : z + sd * (w / 2 + 0.6);
        const p = new THREE.Mesh(new THREE.BoxGeometry(1.2, 7, 1.2), pilM); p.position.set(px, 3.5, pz); p.castShadow = true; this.scene.add(p); this.addCircle(px, pz, 0.8, 'pillar');
      }
      this.hides.push({ name, x, z, x0: x - sx / 2, x1: x + sx / 2, z0: z - sz / 2, z1: z + sz / 2 });
    });
    // roofed parking decks inside the parking-lot blocks
    const deckNames = ['Ashford Parking Deck', 'Fulton Garage', 'Ridge Street Garage', 'Union Parking'];
    const deckM = new THREE.MeshStandardMaterial({ color: 0x77797b, roughness: 0.85 }), stripeM = new THREE.MeshStandardMaterial({ color: 0xe0b43c, roughness: 0.6 });
    this.blocks.filter(b => b.type === 'lot').forEach((b, k) => {
      const x = (b.ix0 + b.ix1) / 2, z = (b.iz0 + b.iz1) / 2, sx = 64, sz = 52;
      const roof = new THREE.Mesh(new THREE.BoxGeometry(sx, 0.9, sz), deckM); roof.position.set(x, 5.2, z); roof.castShadow = roof.receiveShadow = true; this.scene.add(roof);
      const band = new THREE.Mesh(new THREE.BoxGeometry(sx + 0.2, 0.25, sz + 0.2), stripeM); band.position.set(x, 4.7, z); this.scene.add(band);
      for (const px of [-sx / 2 + 3, 0, sx / 2 - 3]) for (const pz of [-sz / 2 + 3, sz / 2 - 3]) { const p = new THREE.Mesh(new THREE.BoxGeometry(1, 4.8, 1), pilM); p.position.set(x + px, 2.4, z + pz); p.castShadow = true; this.scene.add(p); this.addCircle(x + px, z + pz, 0.7, 'pillar'); }
      this.hides.push({ name: deckNames[k % deckNames.length], x, z, x0: x - sx / 2, x1: x + sx / 2, z0: z - sz / 2, z1: z + sz / 2, deck: true });
    });
  }
  // ---------- pursuit breakers ----------
  buildBreakers(R) {
    const kinds = ['billboard', 'watertower', 'scaffold', 'canopy', 'sculpture'];
    const mats = { steel: new THREE.MeshStandardMaterial({ color: 0x5a5f66, metalness: 0.6, roughness: 0.45 }), wood: new THREE.MeshStandardMaterial({ color: 0x8a6a48, roughness: 0.9 }), white: new THREE.MeshStandardMaterial({ color: 0xe4e0d6, roughness: 0.6 }), red: new THREE.MeshStandardMaterial({ color: 0xb33a2a, roughness: 0.6 }), sign: null };
    const signTex = canvasTex(512, 256, (x, w, h) => { const gr = x.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#f2a33a'); gr.addColorStop(1, '#c2402a'); x.fillStyle = gr; x.fillRect(0, 0, w, h); x.fillStyle = '#1a1410'; x.font = 'bold 86px Arial'; x.fillText('CALDER', 30, 120); x.font = 'bold 54px Arial'; x.fillText('COLA  ·  ICE COLD', 30, 200); }, false);
    mats.sign = new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.6, emissive: 0xffffff, emissiveMap: signTex, emissiveIntensity: 0.15 });
    const spots = [[2, 3, 0], [9, 6, 1], [5, 9, 2], [3, 6, 3], [7, 4, 4], [10, 10, 0], [1, 11, 1], [6, 2, 3], [11, 2, 2], [8, 8, 4]];
    for (const [i, j, kk] of spots) {
      const x = L(i) + roadW(i) / 2 + 4.5, z = L(j) + roadW(j) / 2 + 22; // corner of block, near road edge
      if (this.solidAt(x, z, 2)) continue;
      const kind = kinds[kk]; const g = new THREE.Group(); g.position.set(x, 0, z);
      const pieces = [];
      const add = (geo, m, px, py, pz) => { const mesh = new THREE.Mesh(geo, m); mesh.position.set(px, py, pz); mesh.castShadow = true; g.add(mesh); return mesh; };
      if (kind === 'billboard') { const sup = add(new THREE.CylinderGeometry(0.5, 0.6, 12, 8), mats.steel, 0, 6, 0); const s = add(new THREE.BoxGeometry(14, 6, 0.5), mats.sign, -4, 14, 0); s.rotation.y = Math.PI / 2; pieces.push(sup, s); }
      else if (kind === 'watertower') { for (const [a, b] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) pieces.push(add(new THREE.CylinderGeometry(0.25, 0.25, 12, 6), mats.steel, a, 6, b)); pieces.push(add(new THREE.CylinderGeometry(3.4, 3.4, 5, 14), mats.wood, 0, 14.5, 0)); pieces.push(add(new THREE.ConeGeometry(3.6, 2, 14), mats.red, 0, 18, 0)); }
      else if (kind === 'scaffold') { for (let a = 0; a < 3; a++) for (let b = 0; b < 4; b++) { pieces.push(add(new THREE.BoxGeometry(0.25, 4, 0.25), mats.steel, -2 + a * 2, 2 + b * 4, 0)); pieces.push(add(new THREE.BoxGeometry(5, 0.2, 2), mats.wood, 0, 4 + b * 4, 0.8)); } }
      else if (kind === 'canopy') { for (const [a, b] of [[-4, -3], [4, -3], [-4, 3], [4, 3]]) pieces.push(add(new THREE.BoxGeometry(0.5, 6, 0.5), mats.white, a, 3, b)); pieces.push(add(new THREE.BoxGeometry(11, 0.8, 8), mats.red, -3, 6.4, 0)); }
      else { pieces.push(add(new THREE.BoxGeometry(1.6, 3, 1.6), mats.white, 0, 1.5, 0)); pieces.push(add(new THREE.TorusKnotGeometry(2, 0.6, 60, 8), mats.steel, 0, 6.5, 0)); }
      this.scene.add(g);
      const icon = new THREE.Mesh(new THREE.RingGeometry(1.2, 1.7, 24), new THREE.MeshBasicMaterial({ color: 0xff9a1a, transparent: true, opacity: 0.8, side: THREE.DoubleSide })); icon.rotation.x = -Math.PI / 2; icon.position.set(x, 0.05, z); this.scene.add(icon);
      const col = this.addCircle(x, z, 1.1, 'breaker');
      const br = { kind, x, z, g, pieces: pieces.map(p => ({ m: p, p0: p.position.clone(), r0: p.rotation.clone(), vx: 0, vy: 0, vz: 0, w: new THREE.Vector3() })), state: 0, t: 0, col, icon, fallDir: [-1, 0] };
      // fall toward the nearest road
      const dxr = x - (L(i) + roadW(i) / 2), dzr = z - (L(j) + roadW(j) / 2); br.fallDir = dxr < dzr ? [-1, 0] : [0, -1];
      this.breakers.push(br);
    }
  }
  triggerBreaker(br) {
    if (br.state !== 0) return false; br.state = 1; br.t = 0; br.col.on = false; br.icon.visible = false;
    for (const p of br.pieces) { p.vx = br.fallDir[0] * (4 + Math.random() * 6) + (Math.random() - 0.5) * 3; p.vz = br.fallDir[1] * (4 + Math.random() * 6) + (Math.random() - 0.5) * 3; p.vy = 2 + Math.random() * 4; p.w.set((Math.random() - 0.5) * 3, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 3); }
    return true;
  }
  updateBreakers(dt) {
    for (const br of this.breakers) {
      if (br.state === 1) {
        br.t += dt;
        for (const p of br.pieces) { const m = p.m; p.vy -= 18 * dt; m.position.x += p.vx * dt; m.position.y += p.vy * dt; m.position.z += p.vz * dt; m.rotation.x += p.w.x * dt; m.rotation.y += p.w.y * dt; m.rotation.z += p.w.z * dt; if (m.position.y < 0.4) { m.position.y = 0.4; p.vy *= -0.2; p.vx *= 0.5; p.vz *= 0.5; p.w.multiplyScalar(0.5); } }
        if (br.t > 4) { br.state = 2; br.t = 0; }
      } else if (br.state === 2) { br.t += dt; if (br.t > 150) { br.state = 0; br.col.on = true; br.icon.visible = true; for (const p of br.pieces) { p.m.position.copy(p.p0); p.m.rotation.copy(p.r0); } } }
    }
  }

  // ---------- Higgsfield-generated city models ----------
  setupGLB() {
    const C = ASSETS.city; if (!ASSETS.ready) return;
    const types = ['bld_tower', 'bld_brick', 'bld_house', 'bld_warehouse'];
    this.swap = new NearSwap(this.scene, 170); this.swapItems = [];
    for (const t of types) if (C[t]) this.swap.addType(t, C[t], true);
    if (C.prop_tree) this.swap.addType('prop_tree', C.prop_tree, true);
    const zero = new THREE.Matrix4().makeScale(0, 0, 0); const R = rng(4242);
    if (this.bldMesh) this.buildings.forEach((b, i) => {
      const type = types[b.style]; if (!C[type] || type === 'bld_tower' || (type === 'bld_brick' && b.h > 28)) return; // stretched models look wrong on tall towers
      const keep = new THREE.Matrix4(); this.bldMesh.getMatrixAt(i, keep);
      const roofKeep = b.roofIdx != null ? (() => { const m = new THREE.Matrix4(); this.roofMesh.getMatrixAt(b.roofIdx, m); return m; })() : null;
      const rot = (R() * 4) | 0; const h = b.h + (b.roofIdx != null ? this.roofList[b.roofIdx].h : 0);
      const m = new THREE.Matrix4().compose(new THREE.Vector3(b.x, 0, b.z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rot * Math.PI / 2), rot % 2 ? new THREE.Vector3(b.d, h, b.w) : new THREE.Vector3(b.w, h, b.d));
      this.swapItems.push({ type, x: b.x, z: b.z, matrix: m,
        hide: () => { this.bldMesh.setMatrixAt(i, zero); this.bldMesh.instanceMatrix.needsUpdate = true; if (roofKeep) { this.roofMesh.setMatrixAt(b.roofIdx, zero); this.roofMesh.instanceMatrix.needsUpdate = true; } },
        show: () => { this.bldMesh.setMatrixAt(i, keep); this.bldMesh.instanceMatrix.needsUpdate = true; if (roofKeep) { this.roofMesh.setMatrixAt(b.roofIdx, roofKeep); this.roofMesh.instanceMatrix.needsUpdate = true; } } });
    });
    if (C.prop_tree && this.treeMeshes) this.treeList.forEach((t, i) => {
      const [tm, fm] = this.treeMeshes; const k1 = new THREE.Matrix4(); tm.getMatrixAt(i, k1); const k2 = new THREE.Matrix4(); fm.getMatrixAt(i, k2);
      const m = new THREE.Matrix4().compose(new THREE.Vector3(t[0], 0, t[1]), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), R() * 6.28), new THREE.Vector3(1, 1, 1).multiplyScalar(7.5 * t[2]));
      this.swapItems.push({ type: 'prop_tree', x: t[0], z: t[1], matrix: m, hide: () => { tm.setMatrixAt(i, zero); fm.setMatrixAt(i, zero); tm.instanceMatrix.needsUpdate = fm.instanceMatrix.needsUpdate = true; }, show: () => { tm.setMatrixAt(i, k1); fm.setMatrixAt(i, k2); tm.instanceMatrix.needsUpdate = fm.instanceMatrix.needsUpdate = true; } });
    });
    // lamp posts & hydrants: generated models near the player, simple meshes further out (knocked-over ones stay simple)
    this.propSwap = new NearSwap(this.scene, 140); this.propItems = [];
    for (const [ty, key, hgt] of [['lamp', 'prop_lamp', 7.2], ['hydrant', 'prop_hydrant', 0.85]]) {
      if (!C[key] || !this.propMeshes[ty]) continue; this.propSwap.addType(key, C[key], ty === 'hydrant');
      const im = this.propMeshes[ty];
      for (const p of this.props) { if (p.ty !== ty) continue;
        const keep = new THREE.Matrix4(); im.getMatrixAt(p.idx, keep); const headKeep = new THREE.Matrix4(); if (ty === 'lamp') this.lampHeads.getMatrixAt(p.head, headKeep);
        const m = new THREE.Matrix4().compose(new THREE.Vector3(p.x, 0, p.z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), p.ry), new THREE.Vector3(hgt, hgt, hgt));
        this.propItems.push({ type: key, x: p.x, z: p.z, matrix: m, prop: p,
          hide: () => { if (p.state !== 0) return; im.setMatrixAt(p.idx, zero); im.instanceMatrix.needsUpdate = true; if (ty === 'lamp') { this.lampHeads.setMatrixAt(p.head, zero); this.lampHeads.instanceMatrix.needsUpdate = true; } },
          show: () => { if (p.state !== 0) return; im.setMatrixAt(p.idx, keep); im.instanceMatrix.needsUpdate = true; if (ty === 'lamp') { this.lampHeads.setMatrixAt(p.head, headKeep); this.lampHeads.instanceMatrix.needsUpdate = true; } } });
      }
    }
  }
  updateLOD(dt, px, pz, q = 'high') { const k = q === 'low' ? 0 : q === 'med' ? 0.6 : 1; if (this.swap) this.swap.update(dt, this.swapItems, px, pz, 330 * k); if (this.propSwap) this.propSwap.update(dt, this.propItems.filter(it => it.prop.state === 0), px, pz, 160 * k); }
  // ---------- minimap base image ----------
  buildMinimap() {
    const S = 0.5, size = Math.ceil((EDGE * 2 + 40) * S); const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d');
    const tx = (v) => (v + EDGE + 20) * S;
    x.fillStyle = '#14181a'; x.fillRect(0, 0, size, size);
    for (const b of this.blocks) { x.fillStyle = b.type === 'park' ? '#22351f' : b.type === 'lot' || b.type === 'cons' ? '#262a2c' : '#1c2124'; x.fillRect(tx(b.x0), tx(b.z0), (b.x1 - b.x0) * S, (b.z1 - b.z0) * S); }
    x.fillStyle = '#3a4146'; for (const r of this.colliders) if (r.tag === 'bld') x.fillRect(tx(r.x0), tx(r.z0), (r.x1 - r.x0) * S, (r.z1 - r.z0) * S);
    for (let i = 0; i <= N; i++) { const w = roadW(i) * S; x.fillStyle = roadW(i) >= 30 ? '#c9c2a8' : roadW(i) >= 22 ? '#a8a596' : '#7f7f78'; x.fillRect(tx(L(i)) - w / 2, tx(L(0) - 15), w, (L(N) - L(0) + 30) * S); x.fillRect(tx(L(0) - 15), tx(L(i)) - w / 2, (L(N) - L(0) + 30) * S, w); }
    x.fillStyle = 'rgba(120,160,190,0.45)'; for (const h of this.hides) x.fillRect(tx(h.x0), tx(h.z0), (h.x1 - h.x0) * S, (h.z1 - h.z0) * S);
    this.mapCanvas = c; this.mapScale = S; this.mapOff = EDGE + 20;
  }
  setNight(n) { if (this.uNight) this.uNight.value = n; if (this.adMats) for (const m of this.adMats) m.emissiveIntensity = n * 0.85; this.lampHeadMat.emissiveIntensity = n * 3; this.poolMat.opacity = n * 0.55; }
  // ---------- navigation ----------
  nodePos(i, j) { return [L(i), L(j)]; }
  nearestNode(x, z) { return [this.nearestLine(x), this.nearestLine(z)]; }
  bfs(from, to) { // grid path of nodes
    const key = (a) => a[0] * 100 + a[1]; const prev = new Map(); const q = [from]; prev.set(key(from), null);
    while (q.length) { const c = q.shift(); if (c[0] === to[0] && c[1] === to[1]) break; for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = [c[0] + di, c[1] + dj]; if (n[0] < 0 || n[0] > N || n[1] < 0 || n[1] > N) continue; const k = key(n); if (prev.has(k)) continue; prev.set(k, c); q.push(n); } }
    const path = []; let c = to; while (c) { path.unshift(c); c = prev.get(key(c)); } return path;
  }
}
