// Redline Heat — visual customization for every car: wheels (style, size, colour), carbon aero kits and spoilers,
// paint finishes and vinyls. Works on the photo-built models by overlaying parts and patching the paint shader.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const WHEELS = [
  { id: 'stock', name: 'Factory', price: 0 },
  { id: 'five', name: 'Five Spoke', price: 1800 },
  { id: 'mesh', name: 'Cross Mesh', price: 2600 },
  { id: 'multi', name: 'Ten Spoke', price: 2200 },
  { id: 'split', name: 'Split Six', price: 2400 },
  { id: 'dish', name: 'Deep Dish', price: 2800 },
  { id: 'fan', name: 'Turbofan', price: 3200 },
];
export const RIM_COLORS = [0xd8dade, 0x18191b, 0x3a3d42, 0xc8a24a, 0xe8e6e0, 0xb06a3a, 0xc8202a, 0x1aa6c9];
export const SIZES = [{ n: '18"', r: 0.64 }, { n: '19"', r: 0.69 }, { n: '20"', r: 0.74 }, { n: '21"', r: 0.79 }];
export const FINISHES = [
  { id: 'gloss', name: 'Gloss', price: 0 }, { id: 'metal', name: 'Metallic', price: 900, m: 0.75, r: 0.3 }, { id: 'pearl', name: 'Pearl', price: 1500, m: 0.45, r: 0.16 },
  { id: 'matte', name: 'Matte', price: 1800, m: 0.0, r: 0.82 }, { id: 'chrome', name: 'Chrome', price: 6000, m: 1.0, r: 0.06 },
];
export const VINYLS = [{ id: 0, name: 'None', price: 0 }, { id: 1, name: 'Twin Stripes', price: 1200 }, { id: 2, name: 'Side Stripe', price: 900 }, { id: 3, name: 'Street Graphic', price: 1800 }, { id: 4, name: 'Split Tone', price: 1500 }];
export const KITS = ['Stock', 'Street', 'Race', 'Carbon Aero'];
export const SPOILERS = ['None', 'Ducktail', 'Raised Wing', 'GT Wing'];

const tl = new THREE.TextureLoader(); let carbonTex = null, sideTex = null;
const cache = new Map();
const memo = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };
export function carbonMat() { return memo('carbon', () => { if (!carbonTex) { carbonTex = tl.load('models/carbon.jpg'); carbonTex.wrapS = carbonTex.wrapT = THREE.RepeatWrapping; carbonTex.repeat.set(3, 3); carbonTex.colorSpace = THREE.SRGBColorSpace; } return new THREE.MeshStandardMaterial({ map: carbonTex, color: 0x9a9a9a, metalness: 0.35, roughness: 0.32 }); }); }
const rimMat = (hex) => memo('rim' + hex, () => new THREE.MeshStandardMaterial({ color: hex, metalness: hex === 0x18191b || hex === 0xe8e6e0 ? 0.4 : 0.85, roughness: hex === 0x18191b ? 0.45 : 0.25 }));
const tireMat = () => memo('tire', () => new THREE.MeshStandardMaterial({ color: 0x1a1a1b, roughness: 0.92 }));
const sideMat = () => memo('side', () => { if (!sideTex) { sideTex = tl.load('models/tire_sidewall.png'); sideTex.colorSpace = THREE.SRGBColorSpace; } return new THREE.MeshStandardMaterial({ map: sideTex, roughness: 0.88 }); });
const discMat = () => memo('disc', () => new THREE.MeshStandardMaterial({ color: 0x55585c, metalness: 0.8, roughness: 0.4 }));
const calMat = (hex) => memo('cal' + hex, () => new THREE.MeshStandardMaterial({ color: hex, metalness: 0.3, roughness: 0.35 }));

// one wheel, unit tyre radius, axle along x, outer face at +x
function wheelGeo(style, rr, w) {
  return memo(`wg|${style}|${rr}|${w}`, () => {
    const parts = { tire: [], side: [], rim: [], disc: [] };
    const tread = new THREE.CylinderGeometry(1, 1, w, 36, 1, true); tread.rotateZ(Math.PI / 2); parts.tire.push(tread);
    for (const s of [1, -1]) { const ring = new THREE.RingGeometry(rr * 0.98, 1, 40, 1); ring.rotateY(s * Math.PI / 2); ring.translate(s * w / 2, 0, 0); (s > 0 ? parts.side : parts.tire).push(ring); }
    const barrel = new THREE.CylinderGeometry(rr, rr, w * 0.92, 32, 1, true); barrel.rotateZ(Math.PI / 2); parts.rim.push(barrel);
    const face = w / 2 - (style === 'dish' ? 0.16 : 0.05);
    const lip = new THREE.RingGeometry(rr * (style === 'dish' ? 0.74 : 0.9), rr, 40, 1); lip.rotateY(Math.PI / 2); lip.translate(w / 2 - 0.01, 0, 0); parts.rim.push(lip);
    if (style === 'dish') { const cone = new THREE.CylinderGeometry(rr * 0.9, rr * 0.74, 0.15, 32, 1, true); cone.rotateZ(Math.PI / 2); cone.translate(w / 2 - 0.085, 0, 0); parts.rim.push(cone); }
    const hub = new THREE.CylinderGeometry(rr * 0.2, rr * 0.22, 0.08, 16); hub.rotateZ(Math.PI / 2); hub.translate(face, 0, 0); parts.rim.push(hub);
    const spoke = (ang, wd, from, to, depth = 0.05, twist = 0) => { const L = to - from; const b = new THREE.BoxGeometry(depth, L, wd); b.translate(0, from + L / 2, 0); if (twist) b.rotateY(twist); b.rotateX(ang); b.translate(face - 0.02, 0, 0); parts.rim.push(b); };
    const R = rr * 0.92;
    if (style === 'five') for (let i = 0; i < 5; i++) spoke(i / 5 * Math.PI * 2, rr * 0.2, rr * 0.15, R, 0.06);
    if (style === 'multi') for (let i = 0; i < 10; i++) spoke(i / 10 * Math.PI * 2, rr * 0.08, rr * 0.15, R);
    if (style === 'split') for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; spoke(a + 0.09, rr * 0.07, rr * 0.18, R); spoke(a - 0.09, rr * 0.07, rr * 0.18, R); }
    if (style === 'dish') for (let i = 0; i < 6; i++) spoke(i / 6 * Math.PI * 2, rr * 0.16, rr * 0.15, rr * 0.76, 0.05);
    if (style === 'mesh') { for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; spoke(a, rr * 0.05, rr * 0.2, R, 0.04, 0.0); const b1 = new THREE.BoxGeometry(0.035, R * 0.62, rr * 0.045); b1.translate(0, R * 0.62, 0); b1.rotateZ(0); b1.rotateX(a + 0.28); b1.translate(face - 0.03, 0, 0); parts.rim.push(b1); const b2 = b1.clone(); b2.rotateX(-0.56); parts.rim.push(b2); } }
    if (style === 'fan') { const disc = new THREE.CircleGeometry(R, 36); disc.rotateY(Math.PI / 2); disc.translate(face - 0.03, 0, 0); parts.rim.push(disc); for (let i = 0; i < 12; i++) spoke(i / 12 * Math.PI * 2, rr * 0.1, rr * 0.3, R * 0.95, 0.03, 0.5); }
    const rotor = new THREE.CircleGeometry(rr * 0.82, 28); rotor.rotateY(Math.PI / 2); rotor.translate(face - 0.14, 0, 0); parts.disc.push(rotor);
    const out = {}; for (const k in parts) out[k] = parts[k].length ? mergeGeometries(parts[k].map(g => g.index ? g.toNonIndexed() : g)) : null; return out;
  });
}
export function makeWheel(look, r, front, side) {
  const style = look.wheel || 'five'; const rr = (SIZES[look.wsize ?? 1] || SIZES[1]).r; const w = 0.72;
  const G = wheelGeo(style, rr, w);
  const pivot = new THREE.Group(); const spin = new THREE.Group(); pivot.add(spin); pivot.scale.set(side * r, r, r);
  spin.add(new THREE.Mesh(G.tire, tireMat())); spin.add(new THREE.Mesh(G.side, sideMat())); spin.add(new THREE.Mesh(G.rim, rimMat(look.rim ?? 0xd8dade))); spin.add(new THREE.Mesh(G.disc, discMat()));
  const cal = new THREE.Mesh(memo('calg', () => { const g = new THREE.BoxGeometry(0.16, 0.34, 0.2); return g; }), calMat(look.caliper ?? 0xc8202a)); cal.position.set(w / 2 - 0.2, rr * 0.55, -rr * 0.35); cal.rotation.x = 0.6; pivot.add(cal);
  pivot.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return { pivot, spin, front };
}
// Find where the photo-built model's tyres touch the ground (unit-length model space).
export function detectWheels(geo) {
  const p = geo.attributes.position, n = p.count; const q = [[], [], [], []]; let minY = Infinity;
  for (let i = 0; i < n; i++) minY = Math.min(minY, p.getY(i));
  for (let i = 0; i < n; i++) { const y = p.getY(i); if (y > minY + 0.012) continue; const x = p.getX(i), z = p.getZ(i); q[(x > 0 ? 1 : 0) + (z > 0 ? 2 : 0)].push([x, z]); }
  if (q.some(a => a.length < 6)) return null;
  return q.map((a, k) => { const zs = a.map(v => v[1]).sort((u, v) => u - v), xs = a.map(v => Math.abs(v[0])); const zm = (zs[0] + zs[zs.length - 1]) / 2; return { x: (k & 1 ? 1 : -1) * Math.max(...xs), z: zm, front: k >= 2 }; });
}
// rear deck height (for spoilers) in unit model space
export function deckHeight(geo, w) {
  const p = geo.attributes.position; let h = 0; for (let i = 0; i < p.count; i++) if (p.getZ(i) < -0.42 && Math.abs(p.getX(i)) < w * 0.3) h = Math.max(h, p.getY(i)); return h;
}
// carbon aero parts for any car (meters): kit 1 street, 2 race, 3 carbon aero; spoiler 1 ducktail, 2 raised, 3 GT
export function addAero(root, L, W, deck, wheels, kit, spoiler) {
  const M = carbonMat(); const box = (w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(memo(`bx${w}|${h}|${d}`, () => new THREE.BoxGeometry(w, h, d)), M); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; root.add(m); return m; };
  const fz = wheels ? Math.max(...wheels.map(w => w.z)) : L * 0.32, rz = wheels ? Math.min(...wheels.map(w => w.z)) : -L * 0.3;
  if (kit >= 1) { box(W * 0.86, 0.03, 0.3, 0, 0.075, L / 2 - 0.1); for (const s of [-1, 1]) box(0.06, 0.08, (fz - rz) * 0.62, s * (W / 2 - 0.05), 0.11, (fz + rz) / 2); }
  if (kit >= 2) { box(W * 0.7, 0.025, 0.34, 0, 0.12, -L / 2 + 0.22, 0.12); for (let i = -2; i <= 2; i++) box(0.018, 0.08, 0.3, i * W * 0.13, 0.085, -L / 2 + 0.23); for (const s of [-1, 1]) box(0.24, 0.02, 0.14, s * (W / 2 - 0.14), 0.3, L / 2 - 0.12, 0, s * 0.3, s * 0.25); }
  if (kit >= 3) { const mz = (fz + rz) / 2, hl = (fz - rz) * 0.31; for (const s of [-1, 1]) { box(0.012, 0.12, 0.16, s * (W / 2 - 0.01), 0.16, mz - hl + 0.08); box(0.012, 0.1, 0.14, s * (W / 2 - 0.01), 0.15, mz + hl - 0.07); } box(W * 0.9, 0.022, 0.1, 0, 0.055, L / 2 + 0.03); box(W * 0.6, 0.03, 0.1, 0, 0.2, -L / 2 + 0.03); }
  const y0 = deck;
  if (spoiler === 1) box(W * 0.78, 0.05, 0.16, 0, y0 + 0.02, -L / 2 + 0.1, -0.35);
  if (spoiler === 2) { box(W * 0.84, 0.025, 0.26, 0, y0 + 0.2, -L / 2 + 0.16, -0.12); for (const s of [-1, 1]) box(0.03, 0.2, 0.08, s * W * 0.3, y0 + 0.1, -L / 2 + 0.17); }
  if (spoiler === 3) { box(W * 0.92, 0.03, 0.3, 0, y0 + 0.3, -L / 2 + 0.16, -0.16); for (const s of [-1, 1]) { box(0.02, 0.18, 0.34, s * W * 0.46, y0 + 0.3, -L / 2 + 0.16); box(0.025, 0.3, 0.06, s * W * 0.24, y0 + 0.16, -L / 2 + 0.24, 0.25); } }
}
// copy a standard material into a physical one with a glossy clearcoat (the 'wet paint' look)
export function toPhysical(m) { const p = new THREE.MeshPhysicalMaterial(); THREE.MeshStandardMaterial.prototype.copy.call(p, m); p.defines = { STANDARD: '', PHYSICAL: '' }; p.clearcoat = 1; p.clearcoatRoughness = 0.05; p.envMapIntensity = 1.2; return p; }
// paint shader patch: vinyls + finish, masked to painted areas. mode: 'swap' (prepainted), 'mul' (light body texture), 'solid' (paint-only material)
export function patchPaint(m, look, mode, swap, mask, hideWheels) {
  const F = FINISHES.find(f => f.id === look.finish) || FINISHES[0]; const vin = look.vinyl | 0;
  const phys = !!m.isMeshPhysicalMaterial; const mk = mode === 'mask' && mask;
  if (!swap && !mk && F.id === 'gloss' && !vin && !phys) return false;
  m.onBeforeCompile = (sh) => {
    const U = sh.uniforms; U.uFrom = { value: new THREE.Color(swap ? swap.from : 0xffffff) }; U.uTo = { value: new THREE.Color(swap ? swap.to : 0xffffff) }; U.uSwap = { value: swap && swap.on ? 1 : 0 };
    U.uVin = { value: new THREE.Color(look.vcol ?? 0x1a4aa8) }; U.uVinType = { value: vin }; U.uRough = { value: F.r ?? -1 }; U.uMetal = { value: F.m ?? -1 }; U.uMode = { value: mode === 'swap' ? 0 : mode === 'mul' ? 1 : mode === 'mask' ? 3 : 2 }; U.uH = { value: look._h || 0.28 };
    if (mk) { U.uMask = { value: mask }; U.uHideW = { value: hideWheels ? 1 : 0 }; }
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vObjP; varying vec3 vObjN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvObjP = position; vObjN = normal;');
    if (mk) sh.fragmentShader = '#define USE_PMASK\n' + sh.fragmentShader;
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n#ifdef USE_PMASK\nuniform sampler2D uMask; uniform float uHideW;\n#endif\nuniform vec3 uFrom; uniform vec3 uTo; uniform float uSwap; uniform vec3 uVin; uniform float uVinType; uniform float uRough; uniform float uMetal; uniform float uMode; uniform float uH; varying vec3 vObjP; varying vec3 vObjN;')
      .replace('#include <map_fragment>', `#include <map_fragment>
      float pMask = 1.0; float gMask = 0.0;
      #ifdef USE_PMASK
      vec3 mskT = texture2D(uMask, vMapUv).rgb;
      if (uHideW > 0.5 && mskT.b > 0.5) discard;
      #endif
      { const vec3 W = vec3(0.2126, 0.7152, 0.0722);
        vec3 c = diffuseColor.rgb;
        #ifdef USE_MAP
        if (uMode > 0.5) c = sampledDiffuseColor.rgb;
        #endif
        float l = dot(c, W);
        #ifdef USE_PMASK
        if (uMode > 2.5) { pMask = smoothstep(0.3, 0.7, mskT.r); gMask = smoothstep(0.3, 0.7, mskT.g);
          float ls = max(dot(uFrom, W), 1e-3);
          if (uSwap > 0.5) diffuseColor.rgb = mix(diffuseColor.rgb, uTo * clamp(l / ls, 0.0, 1.25), pMask);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.012, 0.016, 0.02), gMask); }
        else
        #endif
        if (uMode < 0.5) { float ls = max(dot(uFrom, W), 1e-3); vec3 cn = c / max(c.r + c.g + c.b, 1e-4), sn = uFrom / max(uFrom.r + uFrom.g + uFrom.b, 1e-4); float chroma = max(max(c.r, c.g), c.b) - min(min(c.r, c.g), c.b);
          pMask = (1.0 - smoothstep(0.07, 0.17, distance(cn, sn))) * smoothstep(0.012, 0.05, chroma);
          if (uSwap > 0.5) diffuseColor.rgb = mix(diffuseColor.rgb, uTo * (0.72 + 0.28 * clamp(l / ls, 0.0, 1.8)), pMask); }
        else if (uMode < 1.5) pMask = smoothstep(0.42, 0.62, l);
        vec3 p = vObjP, n = normalize(vObjN); float v = 0.0;
        if (uVinType > 0.5 && uVinType < 1.5) { float ax = abs(p.x); v = step(0.5, n.y) * (step(0.018, ax) * step(ax, 0.05)); }
        else if (uVinType > 1.5 && uVinType < 2.5) { v = step(0.55, abs(n.x)) * step(0.4 * uH, p.y) * step(p.y, 0.47 * uH); }
        else if (uVinType > 2.5 && uVinType < 3.5) { float cy = uH * (0.42 + 0.09 * sin(p.z * 22.0) + 0.14 * p.z); v = step(0.5, abs(n.x)) * step(abs(p.y - cy), uH * (0.075 + 0.04 * sin(p.z * 9.0 + 1.0))) * step(-0.45, p.z); }
        else if (uVinType > 3.5) { v = step(0.5 * uH, p.y) * (1.0 - step(0.55, -n.y)); }
        diffuseColor.rgb = mix(diffuseColor.rgb, uVin * mix(1.0, l, uMode < 1.5 ? 0.6 : 0.0), v * pMask); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif (uRough >= 0.0) roughnessFactor = mix(roughnessFactor, uRough, pMask);\nroughnessFactor = mix(roughnessFactor, 0.03, gMask);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nif (uMetal >= 0.0) metalnessFactor = mix(metalnessFactor, uMetal, pMask);\nmetalnessFactor = mix(metalnessFactor, 0.0, gMask);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(mix(normal, nonPerturbedNormal, gMask));')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat *= max(pMask * (uRough > 0.6 ? 0.0 : 1.0), gMask);\n#endif');
  };
  m.customProgramCacheKey = () => `paint|${mode}|${swap && swap.on ? 1 : 0}|${vin}|${F.id}|${phys ? 'p' : 's'}|${mk ? 'm' : ''}`;
  return true;
}
