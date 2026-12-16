// National Level 2.0 — real-time 3D.
//  heroField(canvas): gold light-dust + light ribbons over the hero reel; the camera follows the mouse.
//  carStage(host, onSense): a chrome SUV on a night stage with the five Drive Wise "senses"
//    rendered live (radar cone, camera frustum, corner radars, ultrasonic whiskers, surround drone).
//    Mouse steers the car and the camera; drag spins it; select a sense to isolate it.
import * as THREE from 'three';
import { EffectComposer } from './../vendor/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from './../vendor/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from './../vendor/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from './../vendor/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from './../vendor/jsm/environments/RoomEnvironment.js';

const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const GOLD = 0xf3c46b, VIO = 0x7b5cff, CYAN = 0x5fe3ff;

// Pointer shared by every scene: -1..1, eased each frame.
const ptr = { x: 0, y: 0, tx: 0, ty: 0 };
addEventListener('pointermove', (e) => { ptr.tx = (e.clientX / innerWidth) * 2 - 1; ptr.ty = (e.clientY / innerHeight) * 2 - 1; }, { passive: true });
addEventListener('deviceorientation', (e) => { if (e.gamma == null) return; ptr.tx = Math.max(-1, Math.min(1, e.gamma / 30)); ptr.ty = Math.max(-1, Math.min(1, (e.beta - 45) / 30)); }, { passive: true });

function loop(fn, host) {
  let raf = 0, visible = true, last = performance.now();
  const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible && !raf) tick(); });
  io.observe(host);
  function tick() {
    raf = 0;
    if (!visible || !host.isConnected) return;
    const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
    ptr.x += (ptr.tx - ptr.x) * 0.06; ptr.y += (ptr.ty - ptr.y) * 0.06;
    fn(now / 1000, dt);
    if (!REDUCED) raf = requestAnimationFrame(tick);
  }
  tick();
  return () => { io.disconnect(); cancelAnimationFrame(raf); };
}

function sizer(renderer, camera, host, composer) {
  const fit = () => {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    composer?.setSize(w, h);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(fit); ro.observe(host); fit();
  return ro;
}

function glowSprite(color = '#f3c46b') {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, '#fff'); gr.addColorStop(0.25, color); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ---------------------------------------------------------------- hero dust
export function heroField(canvas) {
  const host = canvas.parentElement;
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 100);
  camera.position.set(0, 0, 10);
  const N = innerWidth < 700 ? 700 : 1600;
  const pos = new Float32Array(N * 3), seed = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    pos[i * 3] = (Math.random() - 0.3) * 26; pos[i * 3 + 1] = (Math.random() - 0.5) * 14; pos[i * 3 + 2] = -Math.random() * 18 + 4;
    seed[i] = Math.random();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { t: { value: 0 }, map: { value: glowSprite() }, px: { value: renderer.getPixelRatio() } },
    vertexShader: `attribute float seed; uniform float t; uniform float px; varying float vA; varying float vS;
      void main(){ vec3 p = position; p.y += sin(t*.35 + seed*30.)*.35; p.x += cos(t*.22 + seed*20.)*.3 + mod(t*.25 + seed*26., 26.) - 13.;
        vec4 mv = modelViewMatrix * vec4(p,1.); gl_Position = projectionMatrix * mv;
        float tw = .55 + .45*sin(t*2. + seed*50.); vA = tw; vS = seed;
        gl_PointSize = (seed < .06 ? 34. : 9. + seed*12.) * px * (6. / -mv.z); }`,
    fragmentShader: `uniform sampler2D map; varying float vA; varying float vS;
      void main(){ vec4 c = texture2D(map, gl_PointCoord); vec3 col = mix(vec3(1.,.82,.48), vec3(.62,.52,1.), step(.72, vS));
        gl_FragColor = vec4(col, c.a * vA * .8); }`,
  });
  scene.add(new THREE.Points(geo, mat));
  // light ribbons: long-exposure car trails, the cover's signature
  const ribbons = [];
  for (let i = 0; i < 5; i++) {
    const pts = []; for (let k = 0; k <= 40; k++) pts.push(new THREE.Vector3(k * 0.7 - 14, Math.sin(k * 0.25 + i) * 0.4 - 3.8 - i * 0.18, -2 - i));
    const tube = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, 0.018 + i * 0.004, 6, false);
    const m = new THREE.MeshBasicMaterial({ color: [GOLD, 0xff5a6e, CYAN, GOLD, 0xffffff][i], transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false });
    const mesh = new THREE.Mesh(tube, m); scene.add(mesh); ribbons.push(mesh);
  }
  sizer(renderer, camera, host);
  return loop((t) => {
    mat.uniforms.t.value = t;
    camera.position.x = ptr.x * 1.4; camera.position.y = -ptr.y * 0.8;
    camera.lookAt(0, 0, -4);
    ribbons.forEach((r, i) => { r.material.opacity = 0.35 + 0.25 * Math.sin(t * 0.8 + i); r.position.x = ((t * (3 + i)) % 18) - 9; });
    renderer.render(scene, camera);
  }, host);
}

// ---------------------------------------------------------------- the car
function suv() {
  const car = new THREE.Group();
  const paint = new THREE.MeshPhysicalMaterial({ color: 0x14163a, metalness: 0.75, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.4 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x05060f, metalness: 0.9, roughness: 0.04, clearcoat: 1, envMapIntensity: 2 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xe8e8f2, metalness: 1, roughness: 0.12 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x0b0b10, roughness: 0.85 });

  const body = new THREE.Shape();
  body.moveTo(2.3, 0.35); body.lineTo(2.36, 0.72); body.quadraticCurveTo(2.37, 0.98, 2.1, 1.0);
  body.lineTo(1.25, 1.1); body.lineTo(-1.9, 1.15); body.quadraticCurveTo(-2.3, 1.12, -2.32, 0.85); body.lineTo(-2.3, 0.35);
  body.lineTo(-1.93, 0.35); body.absarc(-1.45, 0.35, 0.48, Math.PI, 0, true); body.lineTo(0.97, 0.35);
  body.absarc(1.45, 0.35, 0.48, Math.PI, 0, true); body.lineTo(2.3, 0.35);
  const ex = (shape, depth, bevel) => { const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 5, curveSegments: 28 }); g.translate(0, 0, -depth / 2); return g; };
  car.add(new THREE.Mesh(ex(body, 1.72, 0.09), paint));

  const cab = new THREE.Shape();
  cab.moveTo(1.22, 1.1); cab.lineTo(0.32, 1.66); cab.lineTo(-1.72, 1.71); cab.quadraticCurveTo(-2.02, 1.68, -2.1, 1.16); cab.lineTo(1.22, 1.1);
  car.add(new THREE.Mesh(ex(cab, 1.46, 0.07), glass));
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.06, 1.5), paint); roof.position.set(-0.7, 1.75, 0); car.add(roof);
  for (const z of [-0.62, 0.62]) { const rail = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.04, 0.05), chrome); rail.position.set(-0.72, 1.81, z); car.add(rail); }
  // B/C pillars in body color
  for (const x of [-0.45, -1.35]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.56, 1.5), paint); p.position.set(x, 1.4, 0); car.add(p); }

  // lights (emissive → bloom)
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 1.5), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.9, 2.6) }));
  head.position.set(2.42, 0.93, 0); car.add(head);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, 1.6), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 0.25, 0.35) }));
  tail.position.set(-2.4, 1.02, 0); car.add(tail);
  const belt = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.1, 0.45) });
  for (const z of [-0.95, 0.95]) { const b = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.012, 0.012), belt); b.position.set(-0.3, 1.12, z); car.add(b); }

  const wheels = [];
  for (const x of [-1.45, 1.45]) for (const z of [-0.84, 0.84]) {
    const w = new THREE.Group();
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.3, 48), rubber); tire.rotation.x = Math.PI / 2; w.add(tire);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.31, 48), chrome); rim.rotation.x = Math.PI / 2; w.add(rim);
    const hub = new THREE.Group();
    for (let k = 0; k < 5; k++) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.5, 0.04), rubber); s.rotation.z = (k / 5) * Math.PI * 2; s.position.z = z > 0 ? 0.16 : -0.16; hub.add(s); }
    w.add(hub); w.position.set(x, 0.42, z); car.add(w); wheels.push(w);
  }
  car.userData.wheels = wheels;
  return car;
}

function floorTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 1024;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(512, 512, 0, 512, 512, 512);
  gr.addColorStop(0, 'rgba(123,92,255,.55)'); gr.addColorStop(0.35, 'rgba(40,24,110,.35)'); gr.addColorStop(1, 'rgba(7,6,26,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 1024);
  g.strokeStyle = 'rgba(180,160,255,.22)'; g.lineWidth = 1.5;
  for (let i = 0; i <= 1024; i += 48) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 1024); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(1024, i); g.stroke(); }
  g.globalCompositeOperation = 'destination-in';
  const m = g.createRadialGradient(512, 512, 120, 512, 512, 512); m.addColorStop(0, '#000'); m.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = m; g.fillRect(0, 0, 1024, 1024);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

export function carStage(host, onSense) {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-label', 'Interactive 3D vehicle showing the five Drive Wise sensors');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;touch-action:pan-y;cursor:grab';
  host.prepend(canvas);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 200);

  // studio light: gold key, violet rim, cool fill
  const key = new THREE.SpotLight(0xffd9a0, 60, 30, 0.6, 0.6); key.position.set(4, 7, 5); scene.add(key);
  const rim = new THREE.PointLight(VIO, 40, 20); rim.position.set(-5, 3, -4); scene.add(rim);
  scene.add(new THREE.HemisphereLight(0x8a7cff, 0x0a0820, 0.6));

  const floor = new THREE.Mesh(new THREE.CircleGeometry(14, 96), new THREE.MeshBasicMaterial({ map: floorTexture(), transparent: true, depthWrite: false }));
  floor.rotation.x = -Math.PI / 2; scene.add(floor);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(6, 3), new THREE.MeshBasicMaterial({ map: (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'); const gr = g.createRadialGradient(128, 64, 10, 128, 64, 120); gr.addColorStop(0, 'rgba(0,0,0,.85)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 128); return new THREE.CanvasTexture(c); })(), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.01; scene.add(shadow);

  const rig = new THREE.Group(); scene.add(rig);
  const car = suv(); rig.add(car);

  // ---- the five senses
  const add = (o) => { rig.add(o); return o; };
  const fx = (color, opacity = 0.35) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const senses = {};
  // The Bat: front radar cone sweeping ahead
  { const g = new THREE.Group(); const cone = new THREE.Mesh(new THREE.ConeGeometry(1.6, 6, 48, 1, true), fx(0x2ee68c, 0.16));
    cone.rotation.z = Math.PI / 2; cone.position.x = 3; g.add(cone);
    const sweep = new THREE.Mesh(new THREE.PlaneGeometry(6, 0.03), fx(0xa0ffc8, 0.9)); sweep.position.x = 3; g.add(sweep);
    g.position.set(2.45, 0.6, 0); g.userData = { cone, sweep }; senses.bat = add(g); }
  // The Eye: camera frustum from the top of the windshield
  { const g = new THREE.Group(); const pts = []; const o = new THREE.Vector3(0, 0, 0);
    for (const [y, z] of [[-1.2, -1.8], [-1.2, 1.8], [0.4, 1.8], [0.4, -1.8]]) pts.push(o, new THREE.Vector3(7, y, z));
    pts.push(new THREE.Vector3(7, -1.2, -1.8), new THREE.Vector3(7, -1.2, 1.8), new THREE.Vector3(7, -1.2, 1.8), new THREE.Vector3(7, 0.4, 1.8), new THREE.Vector3(7, 0.4, 1.8), new THREE.Vector3(7, 0.4, -1.8), new THREE.Vector3(7, 0.4, -1.8), new THREE.Vector3(7, -1.2, -1.8));
    const lines = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: CYAN, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending }));
    g.add(lines); g.position.set(0.5, 1.62, 0); senses.eye = add(g); }
  // The Ears: rear-corner radar arcs, expanding
  { const g = new THREE.Group(); const arcs = [];
    for (const z of [-1, 1]) for (let k = 0; k < 3; k++) {
      const a = new THREE.Mesh(new THREE.RingGeometry(0.9, 0.95, 48, 1, z > 0 ? Math.PI : Math.PI * 0.5, Math.PI * 0.5), fx(0x4f8dff, 0.8));
      a.rotation.x = -Math.PI / 2; a.position.set(-2.2, 0.12, z * 0.9); a.userData = { k }; g.add(a); arcs.push(a); }
    g.userData.arcs = arcs; senses.ears = add(g); }
  // The Whiskers: ultrasonic pulses around both bumpers
  { const g = new THREE.Group(); const dots = []; const spr = glowSprite('#f3c46b');
    for (const x of [2.45, -2.42]) for (const z of [-0.75, -0.25, 0.25, 0.75]) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: spr, color: GOLD, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
      s.position.set(x, 0.55, z); s.userData = { x, z, ph: Math.random() }; g.add(s); dots.push(s); }
    g.userData.dots = dots; senses.whiskers = add(g); }
  // The Drone: surround-view ring orbiting the car
  { const g = new THREE.Group(); const ring = new THREE.Mesh(new THREE.TorusGeometry(3.1, 0.015, 8, 160), fx(0xb49cff, 0.9));
    ring.rotation.x = Math.PI / 2; ring.scale.set(1, 0.62, 1); g.add(ring);
    const cams = []; for (let k = 0; k < 4; k++) { const c = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 16), fx(0xe6dcff, 1)); g.add(c); cams.push(c); }
    g.position.y = 0.05; g.userData = { ring, cams }; senses.drone = add(g); }

  // road light trails on both sides
  const trails = [];
  for (let i = 0; i < 10; i++) {
    const len = 2 + Math.random() * 3;
    const m = new THREE.Mesh(new THREE.BoxGeometry(len, 0.02, 0.02), new THREE.MeshBasicMaterial({ color: new THREE.Color(...(i % 3 ? [2.2, 1.5, 0.5] : [2.4, 0.3, 0.4])) }));
    m.position.set(Math.random() * 30 - 15, 0.03, (i % 2 ? 1 : -1) * (2.4 + Math.random() * 2)); m.userData.v = 8 + Math.random() * 10;
    scene.add(m); trails.push(m);
  }

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(512, 512), 0.75, 0.55, 0.82);
  composer.addPass(bloom); composer.addPass(new OutputPass());
  sizer(renderer, camera, host, composer);

  // interaction: drag to spin, mouse steers
  let spin = 0, vel = 0, drag = null, focus = null, camAng = 0.6, autoSpin = 0;
  canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, s: spin }; canvas.style.cursor = 'grabbing'; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => { if (!drag) return; const ns = drag.s + (e.clientX - drag.x) * 0.008; vel = ns - spin; spin = ns; });
  const up = () => { drag = null; canvas.style.cursor = 'grab'; };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  const FOCUS = { bat: 0.25, eye: 0.35, ears: Math.PI - 0.5, whiskers: 0.9, drone: 1.9 };

  const api = {
    focus(id) {
      focus = focus === id ? null : id;
      for (const [k, g] of Object.entries(senses)) g.visible = !focus || k === focus;
      onSense?.(focus);
      return focus;
    },
    dispose: null,
  };

  api.dispose = loop((t, dt) => {
    if (!drag) { spin += vel; vel *= 0.94; }
    autoSpin += focus ? 0 : dt * 0.12;
    const target = focus ? FOCUS[focus] : 0.6 + ptr.x * 0.5;
    camAng += (target - camAng) * 0.04;
    rig.rotation.y = spin + (focus ? 0 : autoSpin * 0.0) + ptr.x * 0.12;
    const r = innerWidth < 700 ? 13.5 : 10.5, h = 3.2 - ptr.y * 1.4;
    camera.position.set(Math.sin(camAng + autoSpin) * r, h, Math.cos(camAng + autoSpin) * r);
    camera.lookAt(0, 0.8, 0);
    car.userData.wheels.forEach((w) => (w.rotation.z -= dt * 6));
    car.position.y = Math.sin(t * 2.4) * 0.008;
    // senses
    const b = senses.bat.userData; b.sweep.rotation.y = Math.sin(t * 2.2) * 0.32; b.cone.material.opacity = 0.12 + 0.06 * Math.sin(t * 4);
    senses.ears.userData.arcs.forEach((a) => { const p = ((t * 0.9 + a.userData.k / 3) % 1); a.scale.setScalar(0.4 + p * 2.2); a.material.opacity = (1 - p) * 0.8; });
    senses.whiskers.userData.dots.forEach((s) => { const p = (t * 1.6 + s.userData.ph) % 1; s.position.x = s.userData.x + Math.sign(s.userData.x) * p * 0.9; s.scale.setScalar(0.35 + p * 0.25); s.material.opacity = 1 - p; });
    const d = senses.drone.userData; d.cams.forEach((c, k) => { const a = t * 0.6 + (k * Math.PI) / 2; c.position.set(Math.cos(a) * 3.1, 0.05, Math.sin(a) * 3.1 * 0.62); });
    senses.eye.children[0].material.opacity = 0.45 + 0.3 * Math.sin(t * 3);
    trails.forEach((m) => { m.position.x -= m.userData.v * dt; if (m.position.x < -16) m.position.x = 16; });
    composer.render();
  }, host);
  return api;
}
