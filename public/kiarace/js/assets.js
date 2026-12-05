// Redline Heat — Higgsfield-generated 3D assets (GLB): vehicles, people, city pieces
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makeWheel, detectWheels, deckHeight, addAero, patchPaint, toPhysical } from './looks.js?v=22';

// vehicles: file -> facing flip (true = model's front points to -z after normalising)
const VEHICLES = { golf: 1, eclipse: 1, rx7: 1, s2000: 1, mustang: 1, sti: 1, skyline: 0, elise: 1, m3gtr: 0, sl65: 1, z06: 1, db9: 1, gt2: 0, viper: 1, r8: 0, murcielago: 0,
  cop_crownvic: 1, cop_charger: 1, cop_tahoe: 1, charger_unmarked: 1, cop_z06: 1, camry: 1, civic: 1, f150: 1, transit: 1, tahoe: 1, taxi: 1, c8: 1, f8: 1, gallardo: 1, brian: 1 };
// multi-part models (converted from the NFS Most Wanted mod): named parts for body kits, hoods and spoilers
const MULTI = { gallardo: { axles: [1.245, -1.315], half: 0.8, r: 0.335, ground: -0.155 } }; // ground: tyre contact height in model units (arch tops sit ~0.52 above the model origin)
const PEOPLE = { ppl_player: 1.78, ppl_officer: 1.82, ppl_man: 1.76, ppl_woman: 1.66 };
const CITY = ['bld_tower', 'bld_brick', 'bld_house', 'bld_warehouse', 'prop_lamp', 'prop_hydrant', 'prop_tree'];

export const ASSETS = { cars: {}, people: {}, city: {}, clips: {}, ready: false, failed: [] };

export const ASSET_V = 1; export const CITY_ASSETS = CITY; // bump on every publish so browsers fetch new models instead of cached ones
const bust = (u) => (u.startsWith('data:') || u.startsWith('blob:')) ? u : u + (u.includes('?') ? '&' : '?') + 'v=' + ASSET_V;
export async function loadAssets(onProgress, want) {
  const mgr = new THREE.LoadingManager(); mgr.setURLModifier(bust); const L = new GLTFLoader(mgr); const all = want ? want.filter(n => n in VEHICLES || n in PEOPLE || CITY.includes(n)) : [...Object.keys(VEHICLES), ...Object.keys(PEOPLE), ...CITY]; let done = 0;
  // Fetch the glTF JSON ourselves, decode its embedded geometry buffer and hand the loader a GLB.
  // (The page's content policy blocks the loader from fetching data: URLs; textures are same-origin files.)
  const asGlb = async (url) => {
    const j = await (await fetch(bust(url))).json();
    const uri = j.buffers[0].uri; const b64 = uri.slice(uri.indexOf(',') + 1); const bin = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
    delete j.buffers[0].uri; j.buffers[0].byteLength = bin.length;
    let js = new TextEncoder().encode(JSON.stringify(j)); const jp = (4 - js.length % 4) % 4, bp = (4 - bin.length % 4) % 4;
    const total = 12 + 8 + js.length + jp + 8 + bin.length + bp; const out = new ArrayBuffer(total); const dv = new DataView(out); const u8 = new Uint8Array(out);
    dv.setUint32(0, 0x46546C67, true); dv.setUint32(4, 2, true); dv.setUint32(8, total, true);
    dv.setUint32(12, js.length + jp, true); dv.setUint32(16, 0x4E4F534A, true); u8.set(js, 20); for (let i = 0; i < jp; i++) u8[20 + js.length + i] = 0x20;
    const bo = 20 + js.length + jp; dv.setUint32(bo, bin.length + bp, true); dv.setUint32(bo + 4, 0x004E4942, true); u8.set(bin, bo + 8);
    return out;
  };
  await Promise.all(all.map(name => new Promise(res => {
    const fail = (e) => { console.warn('asset load failed', name, e); ASSETS.failed.push(name); ASSETS.lastError = (e && e.message) || String(e); done++; onProgress && onProgress(done / all.length, name); res(); };
    asGlb('models/' + name + '.json').then(ab => L.parse(ab, 'models/', (g) => {
      try {
        if (name in MULTI) ASSETS.cars[name] = prepMulti(g, MULTI[name]);
        else if (name in VEHICLES) { ASSETS.cars[name] = prepVehicle(g, VEHICLES[name]); const ex = g.asset && g.asset.extras; if (ex && ex.mask) { const A = ASSETS.cars[name]; A.paintSrc = ex.paint; A.mask = new THREE.TextureLoader().load(bust('models/' + ex.mask)); A.mask.flipY = false; A.mask.colorSpace = THREE.NoColorSpace; A.mask.anisotropy = 4; } }
        else if (name in PEOPLE) { ASSETS.people[name] = { gltf: g, h: PEOPLE[name] }; for (const a of g.animations) { const k = /walk/i.test(a.name) ? 'walk' : /run/i.test(a.name) ? 'run' : a.name; if (!ASSETS.clips[k]) ASSETS.clips[k] = a; } }
        else ASSETS.city[name] = prepStatic(g, name);
      } catch (e) { console.warn('asset prep failed', name, e); ASSETS.failed.push(name); }
      done++; onProgress && onProgress(done / all.length, name); res();
    }, fail)).catch(fail);
  })));
  ASSETS.ready = true; return ASSETS;
}

function firstMesh(root) { let m = null; root.updateMatrixWorld(true); root.traverse(o => { if (o.isMesh && !m) m = o; }); return m; }
function fixMat(mat) { mat = mat.clone(); mat.envMapIntensity = 1.0; if (mat.map) mat.map.anisotropy = 8; return mat; }

function prepVehicle(g, flip) {
  const mesh = firstMesh(g.scene); const geo = mesh.geometry.clone(); geo.applyMatrix4(mesh.matrixWorld);
  geo.computeBoundingBox(); let b = geo.boundingBox;
  if (b.max.x - b.min.x > b.max.z - b.min.z) geo.rotateY(Math.PI / 2);
  if (flip) geo.rotateY(Math.PI);
  geo.computeBoundingBox(); b = geo.boundingBox;
  geo.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2);
  const len = b.max.z - b.min.z; geo.scale(1 / len, 1 / len, 1 / len); // unit length; scaled per model later
  geo.computeBoundingBox(); geo.computeBoundingSphere();
  const s = geo.boundingBox.getSize(new THREE.Vector3());
  return { geo, mat: fixMat(mesh.material), w: s.x, h: s.y, wheels: detectWheels(geo), deck: deckHeight(geo, s.x) };
}
function prepMulti(g, info) {
  g.scene.updateMatrixWorld(true); const parts = {};
  for (const node of g.scene.children) {
    const geos = [], mats = [];
    node.traverse(o => { if (!o.isMesh) return; const gg = o.geometry.clone(); gg.applyMatrix4(o.matrixWorld); for (const k of Object.keys(gg.attributes)) if (!['position', 'normal', 'uv'].includes(k)) gg.deleteAttribute(k); geos.push(gg); const m = fixMat(o.material); m.name = o.material.name; mats.push(m); });
    if (geos.length) parts[node.name] = { geo: mergeGeometries(geos, true), mats };
  }
  const bb = new THREE.Box3(); for (const k of ['base', 'body0']) { parts[k].geo.computeBoundingBox(); bb.union(parts[k].geo.boundingBox); }
  const cx = (bb.min.x + bb.max.x) / 2, cz = (bb.min.z + bb.max.z) / 2, y0 = info.ground ?? bb.min.y, len = bb.max.z - bb.min.z;
  for (const k in parts) { const gg = parts[k].geo; gg.translate(-cx, -y0, -cz); gg.scale(1 / len, 1 / len, 1 / len); gg.computeBoundingBox(); gg.computeBoundingSphere(); }
  const w = (bb.max.x - bb.min.x) / len, h = (bb.max.y - y0) / len;
  const wheels = []; for (const ax of info.axles) for (const sd of [-1, 1]) wheels.push({ x: sd * info.half / len, z: (ax - cz) / len, front: ax > 0, r: info.r / len });
  return { multi: true, parts, w, h, wheels, deck: deckHeight(parts.body0.geo, w) };
}
function prepStatic(g, name) {
  const mesh = firstMesh(g.scene); let geo = mesh.geometry.clone(); geo.applyMatrix4(mesh.matrixWorld);
  geo.computeBoundingBox(); let b = geo.boundingBox;
  // buildings: unit cube footprint; props: unit height
  if (name.startsWith('prop_')) {
    geo.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2); const h = b.max.y - b.min.y; geo.scale(1 / h, 1 / h, 1 / h);
  } else {
    geo.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2);
    geo.scale(1 / (b.max.x - b.min.x), 1 / (b.max.y - b.min.y), 1 / (b.max.z - b.min.z));
  }
  geo.computeBoundingBox(); geo.computeBoundingSphere();
  return { geo, mat: fixMat(mesh.material) };
}

// ---------- vehicles ----------
const tintCache = new Map();
// Models generated from a photo arrive already painted. For those, repaint by swapping only texels near the
// factory paint colour (keeps glass, lights, carbon and wheels), instead of multiplying the whole texture.
const PREPAINTED = { murcielago: { src: 0x85b618, factory: [0x7ac943] }, skyline: { src: 0x203d91, factory: [0x6a7f96] }, mustang: { src: 0x1d2247, factory: [0x1c3f8c] } };
const FACTORY_ONLY = { r8: [0x8c9096], brian: [0xc4c8cc], f8: [0xeae7e0] }; // silver models: keep factory finish unless repainted
function tinted(base, key, hex, look = {}) {
  const lk = [look.finish || 'gloss', look.vinyl | 0, look.vcol ?? 0, (look._h || 0).toFixed(3), look._clear ? 'c' : '', look._hideW ? 'w' : '', look._fac ?? ''].join(','); const k = key + '|' + hex + '|' + lk; if (tintCache.has(k)) return tintCache.get(k); const m = look._clear ? toPhysical(base) : base.clone(); const pp = PREPAINTED[key];
  const fancy = (look.finish && look.finish !== 'gloss') || (look.vinyl | 0) || look._clear;
  const A = ASSETS.cars[key];
  if (A && A.mask) { // repaired model: paint / glass / wheel masks baked offline
    patchPaint(m, look, 'mask', { from: A.paintSrc, to: hex ?? A.paintSrc, on: hex != null && hex !== look._fac }, A.mask, !!look._hideW);
    tintCache.set(k, m); return m;
  }
  if (fancy) {
    if (pp) patchPaint(m, look, 'swap', { from: pp.src, to: hex ?? pp.factory[0], on: hex != null && !pp.factory.includes(hex) });
    else { patchPaint(m, look, 'mul'); if (hex != null && !(FACTORY_ONLY[key] || []).includes(hex)) m.color.setHex(hex); }
    tintCache.set(k, m); return m;
  }
  if (pp) {
    if (hex != null && !pp.factory.includes(hex)) {
      const from = new THREE.Color(pp.src), to = new THREE.Color(hex);
      m.onBeforeCompile = (sh) => {
        sh.uniforms.uFrom = { value: from }; sh.uniforms.uTo = { value: to };
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uFrom; uniform vec3 uTo;')
          .replace('#include <map_fragment>', `#include <map_fragment>
          { vec3 c = diffuseColor.rgb; const vec3 W = vec3(0.2126, 0.7152, 0.0722);
            float l = dot(c, W), ls = max(dot(uFrom, W), 1e-3);
            vec3 cn = c / max(c.r + c.g + c.b, 1e-4), sn = uFrom / max(uFrom.r + uFrom.g + uFrom.b, 1e-4);
            float chroma = max(max(c.r, c.g), c.b) - min(min(c.r, c.g), c.b);
            float mk = (1.0 - smoothstep(0.07, 0.17, distance(cn, sn))) * smoothstep(0.012, 0.05, chroma);
            diffuseColor.rgb = mix(c, uTo * (0.72 + 0.28 * clamp(l / ls, 0.0, 1.8)), mk); }`);
      };
      m.customProgramCacheKey = () => 'paintswap' + hex;
    }
  } else if (hex != null && !(FACTORY_ONLY[key] || []).includes(hex)) m.color.setHex(hex);
  tintCache.set(k, m); return m;
}
let shadowTex = null, glowTex = null;
function glowTexture() { if (glowTex) return glowTex; const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 64, 6, 32, 64, 62); g.addColorStop(0, '#fff'); g.addColorStop(0.45, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 128); glowTex = new THREE.CanvasTexture(c); return glowTex; }
function shadowTexture() { if (shadowTex) return shadowTex; const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 64, 4, 32, 64, 60); g.addColorStop(0, 'rgba(0,0,0,0.85)'); g.addColorStop(0.55, 'rgba(0,0,0,0.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 128); shadowTex = new THREE.CanvasTexture(c); return shadowTex; }
const glowMat = (hex) => new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, userData: { glow: hex } });

// emissive-like material driven through emissiveIntensity by Vehicle.sync
function lampMat(hex) { const m = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: hex, emissiveIntensity: 0, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false }); return m; }

export function buildGlbCar(glbKey, info, opt = {}) {
  const A = ASSETS.cars[glbKey]; const { m, b } = info; const L = m.L, k = L;
  const g = new THREE.Group(); const root = new THREE.Group(); g.add(root);
  const tint = opt.tint === false ? null : (opt.color ?? null); const look = Object.assign({}, opt.look || {}, { _h: A.h });
  let mat;
  if (A.multi) {
    mat = A.parts.base.mats.find(m => m.name === 'paint') || A.parts.body0.mats.find(m => m.name === 'paint');
    const pk = 'multi|' + glbKey + '|' + tint + '|' + [look.finish, look.vinyl, look.vcol].join(',');
    let paint = tintCache.get(pk + opt.fancy); if (!paint) { const P = { color: tint ?? 0xf2b21b, metalness: 0.4, roughness: 0.26, envMapIntensity: 1.15 }; paint = opt.fancy ? new THREE.MeshPhysicalMaterial({ ...P, clearcoat: 1, clearcoatRoughness: 0.05 }) : new THREE.MeshStandardMaterial(P); patchPaint(paint, look, 'solid'); tintCache.set(pk + opt.fancy, paint); }
    mat = paint;
    const pick = (pre, i) => A.parts[pre + (i | 0)] || A.parts[pre + '0'];
    for (const P of [A.parts.base, pick('body', look.kit), pick('hood', look.hood), (look.spoiler | 0) >= 0 ? pick('wing', look.spoiler) : null]) {
      if (!P) continue; const mesh = new THREE.Mesh(P.geo, P.mats.map(m => m.name === 'paint' ? paint : m)); mesh.scale.setScalar(k); mesh.castShadow = true; root.add(mesh);
    }
  } else {
    const customW = !!(A.wheels && look.wheel && look.wheel !== 'stock' && opt.tint !== false);
    mat = tinted(A.mat, glbKey, tint, { ...look, _clear: !!opt.fancy, _hideW: customW && !!A.mask, _fac: opt.factory });
    const mesh = new THREE.Mesh(A.geo, mat); mesh.scale.setScalar(k); mesh.castShadow = true; root.add(mesh);
  }
  const H = A.h * k, W = A.w * k;
  // wheels: always for multi-part models (they ship without wheels), otherwise when custom wheels are fitted
  const wheels = [];
  if (A.wheels && (A.multi || (look.wheel && look.wheel !== 'stock')) && opt.tint !== false) {
    const r = A.multi ? A.wheels[0].r * k : info.m.wr * 1.04;
    for (const wp of A.wheels) { const wl = makeWheel(A.multi && (!look.wheel || look.wheel === 'stock') ? { ...look, wheel: 'five', rim: look.rim ?? 0xc9ccd1, caliper: look.caliper ?? 0xf2c418 } : look, r, wp.front, Math.sign(wp.x) || 1); wl.pivot.position.set(wp.x * k - Math.sign(wp.x) * (A.multi ? 0 : r * 0.36 - 0.025), r, wp.z * k); root.add(wl.pivot); wheels.push(wl); }
  }
  if (!A.multi && ((look.kit | 0) > 0 || (look.spoiler | 0) > 0)) addAero(root, L, W, A.deck * k, A.wheels && A.wheels.map(w => ({ z: w.z * k })), look.kit | 0, look.spoiler | 0);
  const headMat = lampMat(0xfff2dc), tailMat = lampMat(0xff1a10); headMat.userData.glb = tailMat.userData.glb = true;
  for (const sd of [-1, 1]) {
    const hl = new THREE.Mesh(new THREE.CircleGeometry(0.13, 16), headMat); hl.position.set(sd * W * 0.34, H * 0.42, L / 2 + 0.03); root.add(hl);
    const tl = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.09), tailMat); tl.position.set(sd * W * 0.34, H * 0.55, -L / 2 - 0.03); tl.rotation.y = Math.PI; root.add(tl);
  }
  // contact shadow
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(W + 0.5, L + 0.7), new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false, opacity: 0.85 })); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.03; sh.renderOrder = 1; g.add(sh);
  let bar = null;
  if (opt.police) {
    const red = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xff0a0a, emissiveIntensity: 0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), blue = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0x1a4aff, emissiveIntensity: 0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    bar = new THREE.Group();
    if (!opt.unmarked) { bar.position.set(0, H + 0.02, -0.15); const rl = new THREE.Mesh(new THREE.BoxGeometry(W * 0.3, 0.12, 0.3), red); rl.position.x = -W * 0.17; const bl = new THREE.Mesh(new THREE.BoxGeometry(W * 0.3, 0.12, 0.3), blue); bl.position.x = W * 0.17; bar.add(rl, bl); }
    else { const rl = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.07, 0.05), red); rl.position.set(-0.3, H * 0.42, L / 2 + 0.04); const bl = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.07, 0.05), blue); bl.position.set(0.3, H * 0.42, L / 2 + 0.04); bar.add(rl, bl); }
    bar.userData = { red, blue }; root.add(bar);
  }
  let glow = null;
  if (opt.underglow != null) { const gm = new THREE.MeshBasicMaterial({ color: opt.underglow, map: glowTexture(), transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }); glow = new THREE.Mesh(new THREE.PlaneGeometry(W + 1.2, L + 1), gm); glow.rotation.x = -Math.PI / 2; glow.position.y = 0.04; g.add(glow); }
  const flameM = new THREE.MeshBasicMaterial({ color: 0x6aa8ff, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
  const flames = []; for (const sd of [-1, 1]) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.9, 8, 1, true), flameM); f.rotation.x = -Math.PI / 2; f.position.set(sd * 0.45, 0.28, -L / 2 - 0.5); f.visible = false; root.add(f); flames.push(f); }
  return { group: g, root, wheels, headMat, tailMat, bar, flames, body: b, paint: mat, glow, glb: true };
}

// ---------- people ----------
export function hasPeople() { return ASSETS.ready && ASSETS.people.ppl_player && ASSETS.clips.walk && ASSETS.clips.run; }
export function buildGlbPerson(kind, tintHex) {
  const P = ASSETS.people[kind] || ASSETS.people.ppl_man; const src = P.gltf.scene;
  const clone = SkeletonUtils.clone(src); if (!P.box) { src.updateMatrixWorld(true); P.box = new THREE.Box3().setFromObject(src, true); } const box = P.box; const h = box.max.y - box.min.y;
  const holder = new THREE.Group(); holder.add(clone); clone.scale.setScalar(P.h / h); clone.position.y = -box.min.y * P.h / h;
  clone.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; if (tintHex != null) { o.material = o.material.clone(); o.material.color.setHex(tintHex); } } });
  const g = new THREE.Group(); g.add(holder);
  const mixer = new THREE.AnimationMixer(clone);
  const walk = mixer.clipAction(ASSETS.clips.walk), run = mixer.clipAction(ASSETS.clips.run);
  walk.play(); run.play(); walk.setEffectiveWeight(1); run.setEffectiveWeight(0); walk.time = Math.random() * walk.getClip().duration;
  return { g, holder, mixer, walk, run, glb: true, phase: 0 };
}
export function animGlbPerson(p, speed, dt, air, down) {
  const runW = Math.max(0, Math.min(1, (speed - 3.5) / 2.5));
  p.walk.setEffectiveWeight(1 - runW); p.run.setEffectiveWeight(runW);
  p.walk.timeScale = speed < 0.3 ? 0 : Math.min(2, speed / 1.5); p.run.timeScale = Math.min(1.6, speed / 6.5);
  if (air) { p.walk.timeScale = 0; p.run.timeScale = 0; }
  p.mixer.update(dt);
  p.holder.rotation.x = down > 0 ? -Math.PI / 2 * Math.min(1, down) : 0; p.holder.position.y = down > 0 ? 0.25 * Math.min(1, down) : 0;
}

// ---------- city: near-range high-detail swap for buildings / trees ----------
export class NearSwap {
  constructor(scene, cap) { this.scene = scene; this.cap = cap; this.groups = {}; this.active = new Set(); this.t = 99; }
  addType(name, asset, shadow) { const im = new THREE.InstancedMesh(asset.geo, asset.mat, this.cap); im.count = 0; im.castShadow = shadow; im.receiveShadow = true; im.frustumCulled = false; this.scene.add(im); this.groups[name] = im; }
  // items: [{type, x, z, matrix, hide(), show()}]
  update(dt, items, px, pz, radius) {
    this.t += dt; if (this.t < 0.6) return; this.t = 0;
    const near = []; for (const it of items) { const d = Math.hypot(it.x - px, it.z - pz); if (d < radius) near.push([d, it]); }
    near.sort((a, b) => a[0] - b[0]); const pick = new Set(near.slice(0, this.cap).map(n => n[1]));
    for (const it of this.active) if (!pick.has(it)) it.show();
    const counts = {}; for (const k in this.groups) counts[k] = 0;
    for (const it of pick) { const im = this.groups[it.type]; if (!im) continue; im.setMatrixAt(counts[it.type]++, it.matrix); if (!this.active.has(it)) it.hide(); }
    for (const k in this.groups) { this.groups[k].count = counts[k]; this.groups[k].instanceMatrix.needsUpdate = true; this.groups[k].computeBoundingSphere?.(); }
    this.active = pick;
  }
}
