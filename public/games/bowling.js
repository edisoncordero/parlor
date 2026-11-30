import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { css, resultCard } from './common.js';
import { esc } from '/js/ui.js';
import { bowlingScore, frameMarks } from '/shared/games/bowling.js';

css('bowl', `
.bowl { position:absolute; inset:0; touch-action:none; user-select:none; -webkit-user-select:none; background:#0b1a33; }
.bowl canvas { position:absolute; inset:0; width:100% !important; height:100% !important; display:block; }
.bw-card { position:absolute; top:56px; left:50%; transform:translateX(-50%); z-index:5; background:rgba(255,255,255,.96); color:#1b2a4a; border-radius:14px; padding:6px; box-shadow:0 10px 30px rgba(0,0,0,.35); max-width:calc(100% - 16px); overflow-x:auto; }
.bw-card table { border-collapse:separate; border-spacing:2px; font:700 12px Inter; }
.bw-card td { background:#eef3fb; border-radius:5px; text-align:center; padding:0; min-width:30px; height:34px; vertical-align:top; }
.bw-card td.nm { min-width:62px; max-width:80px; padding:0 6px; text-align:left; vertical-align:middle; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; font-weight:800; }
.bw-card tr.cur td.nm { background:#3d7bff; color:#fff; }
.bw-card td.cur { box-shadow:inset 0 0 0 2px #3d7bff; }
.bw-card .mk { display:flex; justify-content:flex-end; gap:1px; height:15px; font-size:11px; padding:1px 2px 0; }
.bw-card .mk span { width:12px; text-align:center; }
.bw-card .mk span.x { color:#e0333f; } .bw-card .mk span.sp { color:#2a7de1; }
.bw-card .tot { font-size:13px; font-weight:900; padding-top:1px; }
.bw-card td.total { min-width:40px; font-size:15px; font-weight:900; vertical-align:middle; background:#dfe8f7; }
.bw-hint { position:absolute; left:50%; top:112px; transform:translateX(-50%); z-index:5; display:flex; gap:10px; align-items:center; flex-direction:column; pointer-events:none; }
.bw-hint .seg { pointer-events:auto; background:rgba(0,0,0,.45); }
.bw-hint .seg button { color:#cfe0ff; }
.bw-hint .seg button.on { background:#fff; color:#1b2a4a; }
.bw-hint .tip { font-weight:800; color:#fff; text-shadow:0 2px 6px rgba(0,0,0,.6); background:rgba(0,0,0,.35); padding:7px 14px; border-radius:99px; text-align:center; }
.bw-big { position:absolute; inset:0; display:grid; place-items:center; z-index:8; pointer-events:none; }
.bw-big div { font:900 clamp(56px,14vw,120px) Inter; font-style:italic; letter-spacing:-2px; color:#fff; -webkit-text-stroke:4px #1b3fa8; text-shadow:0 8px 0 #1b3fa8, 0 0 40px rgba(80,140,255,.8); animation:bwbig 1.8s cubic-bezier(.2,1.4,.4,1) forwards; }
.bw-big div.spare { -webkit-text-stroke-color:#0d8a5a; text-shadow:0 8px 0 #0d8a5a, 0 0 40px rgba(60,220,140,.8); }
@keyframes bwbig { 0% { transform:scale(.2) rotate(-8deg); opacity:0 } 25% { transform:scale(1.1) rotate(-4deg); opacity:1 } 80% { transform:scale(1) rotate(-4deg); opacity:1 } 100% { transform:scale(1.4); opacity:0 } }
.bw-who { position:absolute; left:50%; top:50%; transform:translate(-50%,-50%); z-index:6; font-weight:900; font-size:20px; background:rgba(0,0,0,.45); padding:10px 18px; border-radius:16px; pointer-events:none; }
`);

const LANE_W = 1.0541, LANE_L = 18.288, BALL_R = 0.108, PIN_SP = 0.3048;
const PIN_Z0 = -LANE_L;
const PIN_POS = (() => {
  const p = [];
  for (let row = 0; row < 4; row++) for (let i = 0; i <= row; i++) p.push([(i - row / 2) * PIN_SP, PIN_Z0 - row * PIN_SP * 0.866]);
  return p;
})();
const PROFILE = [[0, 0], [0.026, 0], [0.033, 0.02], [0.047, 0.06], [0.058, 0.1], [0.0605, 0.13], [0.058, 0.165], [0.048, 0.2], [0.034, 0.235], [0.0235, 0.26], [0.022, 0.28], [0.027, 0.31], [0.032, 0.335], [0.031, 0.355], [0.024, 0.372], [0.012, 0.38], [0, 0.381]];
const PIN_COM = 0.14;

let root, ctx, S = null, renderer, scene, camera, world, clock;
let ballMesh, ballBody, pins = [], pinMeshes = [], aimArrow;
let mode = 'move', pos = 0, ang = 0, phase = 'idle', swing = null, simT = 0, curThrow = null, pendingS = null;
let camTarget = new THREE.Vector3(), camPos = new THREE.Vector3(), cardEl, hintEl, bigEl, whoEl, overShown = false;
let lastRelay = 0, rollingSoundAt = 0, pinsSounded = false, standingNow = Array(10).fill(true);

// ---------- textures ----------
function laneTexture() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 4096;
  const t = c.getContext('2d');
  const boards = 39, bw = c.width / boards;
  for (let i = 0; i < boards; i++) {
    const l = 0.9 + Math.random() * 0.1;
    t.fillStyle = `rgb(${Math.round(226 * l)},${Math.round(178 * l)},${Math.round(118 * l)})`;
    t.fillRect(i * bw, 0, bw, c.height);
    for (let k = 0; k < 40; k++) { t.fillStyle = `rgba(150,90,40,${Math.random() * 0.12})`; t.fillRect(i * bw + Math.random() * bw, Math.random() * c.height, 1, 40 + Math.random() * 300); }
    t.fillStyle = 'rgba(110,60,20,.35)'; t.fillRect(i * bw, 0, 1, c.height);
  }
  // board seams across (lane is made of sections)
  const zToY = (z) => (1 - z / 19.3) * c.height; // z measured from foul line (m)
  t.fillStyle = 'rgba(30,20,10,.6)';
  // arrows at 15 ft (4.57 m)
  for (const b of [5, 10, 15, 20, 25, 30, 35]) {
    const off = Math.abs(b - 20) * 0.11;
    const y = zToY(4.4 + off);
    const x = (b - 0.5) * bw;
    t.fillStyle = '#5a2e12';
    t.beginPath(); t.moveTo(x, y - 90); t.lineTo(x + bw * 0.5, y); t.lineTo(x - bw * 0.5, y); t.closePath(); t.fill();
  }
  // dots at 7 ft
  for (const b of [3, 5, 8, 11, 14, 25, 28, 31, 34, 36]) { t.fillStyle = '#5a2e12'; t.beginPath(); t.arc((b - 0.5) * bw, zToY(2.1), 4, 0, 7); t.fill(); }
  // pin spots
  for (const [x, z] of PIN_POS) { t.fillStyle = 'rgba(90,40,10,.6)'; t.beginPath(); t.arc((x / LANE_W + 0.5) * c.width, zToY(-z), 5, 0, 7); t.fill(); }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return tex;
}
function approachTexture() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 1024;
  const t = c.getContext('2d');
  t.fillStyle = '#e8c99a'; t.fillRect(0, 0, 512, 1024);
  for (let i = 0; i < 39; i++) { t.fillStyle = `rgba(150,100,50,${0.08 + Math.random() * 0.08})`; t.fillRect((i * 512) / 39, 0, 1, 1024); }
  t.fillStyle = '#111'; t.fillRect(0, 0, 512, 14); // foul line
  for (const yy of [260, 520]) for (const b of [6, 11, 16, 20, 24, 29, 34]) { t.fillStyle = '#6a3a18'; t.beginPath(); t.arc((b - 0.5) * (512 / 39), yy, 6, 0, 7); t.fill(); }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; return tex;
}
function ballTexture(color) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const t = c.getContext('2d');
  const g2 = t.createLinearGradient(0, 0, 512, 256); g2.addColorStop(0, color[0]); g2.addColorStop(1, color[1]);
  t.fillStyle = g2; t.fillRect(0, 0, 512, 256);
  // marbled swirl
  for (let i = 0; i < 90; i++) {
    t.strokeStyle = `rgba(255,255,255,${Math.random() * 0.18})`; t.lineWidth = 2 + Math.random() * 10;
    t.beginPath(); let x = Math.random() * 512, y = Math.random() * 256; t.moveTo(x, y);
    for (let k = 0; k < 6; k++) { x += (Math.random() - 0.5) * 120; y += (Math.random() - 0.5) * 60; t.quadraticCurveTo(x + 30, y - 20, x, y); }
    t.stroke();
  }
  // finger holes
  t.fillStyle = '#05070d';
  for (const [x, y, r] of [[256, 60, 13], [236, 92, 10], [276, 92, 10]]) { t.beginPath(); t.ellipse(x, y, r, r * 1.6, 0, 0, 7); t.fill(); }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; return tex;
}
function pinGeometry() {
  const pts = PROFILE.map(([r, y]) => new THREE.Vector2(r, y));
  const geo = new THREE.LatheGeometry(pts, 40);
  const pos2 = geo.attributes.position;
  const colors = new Float32Array(pos2.count * 3);
  for (let i = 0; i < pos2.count; i++) {
    const y = pos2.getY(i);
    const red = (y > 0.25 && y < 0.262) || (y > 0.27 && y < 0.282);
    colors.set(red ? [0.82, 0.07, 0.09] : [0.97, 0.97, 0.96], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  geo.translate(0, -PIN_COM, 0);
  return geo;
}

// ---------- scene ----------
function buildScene() {
  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  root.prepend(renderer.domElement);
  scene = new THREE.Scene();
  scene.background = new THREE.Color('#1a3366');
  scene.fog = new THREE.Fog('#1a3366', 22, 48);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  camera = new THREE.PerspectiveCamera(46, 1, 0.05, 80);
  scene.add(new THREE.HemisphereLight('#dbe8ff', '#4a3520', 0.7));
  const sun = new THREE.DirectionalLight('#ffffff', 1.6);
  sun.position.set(2.5, 7, -8); sun.target.position.set(0, 0, -12);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 14, bottom: -14, near: 1, far: 30 });
  scene.add(sun, sun.target);
  const deck = new THREE.SpotLight('#fff6e0', 30, 9, 0.6, 0.5);
  deck.position.set(0, 3.2, PIN_Z0 + 1.6); deck.target.position.set(0, 0, PIN_Z0 - 0.6); deck.castShadow = true;
  scene.add(deck, deck.target);

  const laneTex = laneTexture();
  const laneMat = new THREE.MeshPhysicalMaterial({ map: laneTex, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.08 });
  const appMat = new THREE.MeshStandardMaterial({ map: approachTexture(), roughness: 0.45 });
  const gutterMat = new THREE.MeshStandardMaterial({ color: '#2b3442', metalness: 0.6, roughness: 0.35 });
  const capMat = new THREE.MeshStandardMaterial({ color: '#d7dde8', roughness: 0.4 });
  const pinGeo = pinGeometry();
  const pinMat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.05 });

  const addLane = (ox, main) => {
    const lane = new THREE.Mesh(new THREE.PlaneGeometry(LANE_W, 19.3), laneMat);
    lane.rotation.x = -Math.PI / 2; lane.position.set(ox, 0, -9.65); lane.receiveShadow = true; scene.add(lane);
    const app = new THREE.Mesh(new THREE.PlaneGeometry(LANE_W + 0.24 + 0.3, 4.6), appMat);
    app.rotation.x = -Math.PI / 2; app.position.set(ox, 0.001, 2.3); app.receiveShadow = true; scene.add(app);
    for (const side of [-1, 1]) {
      const gut = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 19.3, 20, 1, true, Math.PI / 2, Math.PI), gutterMat);
      gut.rotation.x = Math.PI / 2; gut.rotation.y = 0; gut.position.set(ox + side * (LANE_W / 2 + 0.12), 0.0, -9.65);
      gut.rotation.z = Math.PI; gut.receiveShadow = true; scene.add(gut);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 19.3), capMat);
      cap.position.set(ox + side * (LANE_W / 2 + 0.32), 0.02, -9.65); cap.receiveShadow = true; scene.add(cap);
    }
    // pin deck back + masking unit
    const pit = new THREE.Mesh(new THREE.BoxGeometry(LANE_W + 0.6, 0.9, 0.1), new THREE.MeshStandardMaterial({ color: '#0a0a10', roughness: 0.9 }));
    pit.position.set(ox, 0.35, PIN_Z0 - 1.6); scene.add(pit);
    const mask = new THREE.Mesh(new THREE.BoxGeometry(LANE_W + 0.62, 0.9, 0.2), new THREE.MeshStandardMaterial({ color: main ? '#2457d6' : '#2a4aa0', roughness: 0.5, emissive: '#0a1f60', emissiveIntensity: 0.6 }));
    mask.position.set(ox, 1.35, PIN_Z0 - 0.9); scene.add(mask);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(LANE_W + 0.62, 0.08, 0.21), new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#88aaff', emissiveIntensity: 0.8 }));
    stripe.position.set(ox, 1.05, PIN_Z0 - 0.9); scene.add(stripe);
    if (!main) {
      for (const [x, z] of PIN_POS) { const m = new THREE.Mesh(pinGeo, pinMat); m.position.set(ox + x, PIN_COM, z); m.castShadow = true; scene.add(m); }
    }
  };
  for (const ox of [-4.4, -2.2, 0, 2.2, 4.4]) addLane(ox, ox === 0);
  // floor between lanes
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 30), new THREE.MeshStandardMaterial({ color: '#1f2b44', roughness: 0.8 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, -0.12, -8); scene.add(floor);
  // back wall with glow
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(14, 6), new THREE.MeshStandardMaterial({ color: '#1e3f8f', emissive: '#10245c', emissiveIntensity: 0.6 }));
  wall.position.set(0, 3, PIN_Z0 - 1.7); scene.add(wall);

  ballMesh = new THREE.Mesh(new THREE.SphereGeometry(BALL_R, 48, 32), new THREE.MeshPhysicalMaterial({ map: ballTexture(['#1d4fff', '#7a2bd9']), roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.03 }));
  ballMesh.castShadow = true; scene.add(ballMesh);
  for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(pinGeo, pinMat); m.castShadow = true; m.receiveShadow = true; scene.add(m); pinMeshes.push(m); }
  // aim arrow
  const arrowShape = new THREE.Shape();
  arrowShape.moveTo(-0.05, 0); arrowShape.lineTo(0.05, 0); arrowShape.lineTo(0.05, 1.4); arrowShape.lineTo(0.13, 1.4); arrowShape.lineTo(0, 1.75); arrowShape.lineTo(-0.13, 1.4); arrowShape.lineTo(-0.05, 1.4);
  aimArrow = new THREE.Mesh(new THREE.ShapeGeometry(arrowShape), new THREE.MeshBasicMaterial({ color: '#4dd2ff', transparent: true, opacity: 0.75, depthWrite: false }));
  aimArrow.rotation.x = -Math.PI / 2; scene.add(aimArrow);
}

// ---------- physics ----------
const matLane = new CANNON.Material('lane'), matBall = new CANNON.Material('ball'), matPin = new CANNON.Material('pin');
function buildWorld() {
  world = new CANNON.World({ gravity: new CANNON.Vec3(0, -9.81, 0) });
  world.allowSleep = true;
  world.solver.iterations = 14;
  world.addContactMaterial(new CANNON.ContactMaterial(matBall, matLane, { friction: 0.04, restitution: 0.1 }));
  world.addContactMaterial(new CANNON.ContactMaterial(matPin, matLane, { friction: 0.35, restitution: 0.25 }));
  world.addContactMaterial(new CANNON.ContactMaterial(matBall, matPin, { friction: 0.2, restitution: 0.55 }));
  world.addContactMaterial(new CANNON.ContactMaterial(matPin, matPin, { friction: 0.25, restitution: 0.5 }));
  const box = (hx, hy, hz, x, y, z, mat = matLane) => {
    const b = new CANNON.Body({ mass: 0, material: mat, shape: new CANNON.Box(new CANNON.Vec3(hx, hy, hz)) });
    b.position.set(x, y, z); world.addBody(b); return b;
  };
  box(LANE_W / 2, 0.05, 11.7, 0, -0.05, -7.6);          // lane + approach
  for (const s of [-1, 1]) {
    box(0.12, 0.05, 9.65, s * (LANE_W / 2 + 0.12), -0.16, -9.65);   // gutter floor
    box(0.05, 0.3, 9.65, s * (LANE_W / 2 + 0.29), 0.0, -9.65);      // gutter wall
    box(0.05, 0.6, 1.4, s * (LANE_W / 2 + 0.25), 0.3, PIN_Z0 - 0.2); // kickbacks
  }
  box(1.2, 0.05, 1.0, 0, -0.45, PIN_Z0 - 1.6);           // pit floor
  box(1.2, 0.8, 0.05, 0, 0.2, PIN_Z0 - 1.75, matPin);    // back cushion
  box(1.2, 0.3, 0.05, 0, 1.3, PIN_Z0 - 0.85);            // masking unit (stops flying pins)
  ballBody = new CANNON.Body({ mass: 7, material: matBall, shape: new CANNON.Sphere(BALL_R), linearDamping: 0.02, angularDamping: 0.02 });
  ballBody.allowSleep = false;
  world.addBody(ballBody);
  for (let i = 0; i < 10; i++) {
    const b = new CANNON.Body({ mass: 1.55, material: matPin, linearDamping: 0.05, angularDamping: 0.1, sleepSpeedLimit: 0.05 });
    b.addShape(new CANNON.Cylinder(0.035, 0.026, 0.06, 10), new CANNON.Vec3(0, 0.03 - PIN_COM, 0));
    b.addShape(new CANNON.Cylinder(0.058, 0.035, 0.08, 12), new CANNON.Vec3(0, 0.10 - PIN_COM, 0));
    b.addShape(new CANNON.Cylinder(0.04, 0.06, 0.1, 12), new CANNON.Vec3(0, 0.19 - PIN_COM, 0));
    b.addShape(new CANNON.Cylinder(0.024, 0.036, 0.07, 10), new CANNON.Vec3(0, 0.27 - PIN_COM, 0));
    b.addShape(new CANNON.Sphere(0.032), new CANNON.Vec3(0, 0.34 - PIN_COM, 0));
    world.addBody(b); pins.push(b);
  }
}
function resetPins(standing) {
  pins.forEach((b, i) => {
    const on = standing[i];
    b.velocity.setZero(); b.angularVelocity.setZero(); b.quaternion.set(0, 0, 0, 1);
    if (on) { b.position.set(PIN_POS[i][0], PIN_COM + 0.001, PIN_POS[i][1]); b.collisionResponse = true; b.type = CANNON.Body.DYNAMIC; b.mass = 1.55; b.updateMassProperties(); b.wakeUp(); }
    else { b.position.set(50 + i, -5, 0); b.type = CANNON.Body.STATIC; b.mass = 0; b.updateMassProperties(); }
    pinMeshes[i].visible = on;
  });
  standingNow = standing.slice();
}
function resetBall() {
  ballBody.velocity.setZero(); ballBody.angularVelocity.setZero();
  ballBody.position.set(pos, BALL_R + 0.002, 0.9);
  ballBody.quaternion.setFromEuler(0.4, 0, 0);
  ballBody.type = CANNON.Body.KINEMATIC;
}
function knockedPins() {
  const out = [];
  const up = new CANNON.Vec3();
  pins.forEach((b, i) => {
    if (!standingNow[i]) return;
    b.quaternion.vmult(new CANNON.Vec3(0, 1, 0), up);
    const moved = Math.hypot(b.position.x - PIN_POS[i][0], b.position.z - PIN_POS[i][1]);
    if (up.y < 0.82 || b.position.y < PIN_COM - 0.06 || moved > 0.9) out.push(i);
  });
  return out;
}

// ---------- throw ----------
function startThrow(p) {
  curThrow = p;
  pos = p.x; ang = p.ang;
  ballBody.type = CANNON.Body.DYNAMIC; ballBody.mass = 7; ballBody.updateMassProperties();
  ballBody.position.set(p.x, BALL_R + 0.002, 0.2);
  const v = p.speed;
  ballBody.velocity.set(Math.sin(p.ang) * v, 0, -Math.cos(p.ang) * v);
  ballBody.angularVelocity.set(-v / BALL_R * 0.4, 0, p.spin * 8);
  phase = 'rolling'; simT = 0; pinsSounded = false;
  aimArrow.visible = false;
  ctx.sfx.roll(Math.min(4, LANE_L / v + 0.3), 0.9);
  hintEl.innerHTML = '';
}
function physicsStep(dt) {
  const n = Math.ceil(dt / (1 / 240));
  for (let i = 0; i < n; i++) {
    if (phase === 'rolling' && curThrow) {
      const z = ballBody.position.z;
      // hook: the dry back end of the lane lets spin grab
      const prog = Math.min(1, Math.max(0, (-z - 7) / 9));
      if (ballBody.position.y > 0 && Math.abs(ballBody.position.x) < LANE_W / 2) ballBody.applyForce(new CANNON.Vec3(curThrow.spin * 26 * prog * prog, 0, 0), ballBody.position);
    }
    world.step(1 / 240);
  }
}

// ---------- loop ----------
function frame() {
  const dt = Math.min(0.05, clock.getDelta());
  if (phase === 'rolling' || phase === 'settle') {
    physicsStep(dt);
    simT += dt;
    if (!pinsSounded && ballBody.position.z < PIN_Z0 + 0.25) {
      pinsSounded = true;
      setTimeout(() => ctx.sfx.pins(Math.max(1, knockedPins().length + 2)), 30);
    }
    const ballDone = ballBody.position.z < PIN_Z0 - 1.2 || ballBody.position.y < -0.3 || simT > 7;
    if (phase === 'rolling' && ballDone) { phase = 'settle'; simT = Math.min(simT, 6); }
    const calm = pins.every((b) => b.type !== CANNON.Body.DYNAMIC || b.sleepState === CANNON.Body.SLEEPING || (b.velocity.length() < 0.05 && b.angularVelocity.length() < 0.2));
    if (phase === 'settle' && ((calm && simT > 1.2) || simT > 9)) finishThrow();
  }
  // sync meshes
  ballMesh.position.copy(ballBody.position); ballMesh.quaternion.copy(ballBody.quaternion);
  pins.forEach((b, i) => { pinMeshes[i].position.copy(b.position); pinMeshes[i].quaternion.copy(b.quaternion); });
  if (phase === 'aim' || phase === 'idle') {
    ballBody.position.set(pos, BALL_R + 0.002, 0.9);
    aimArrow.position.set(pos, 0.004, 0.65);
    aimArrow.rotation.z = -ang;
    aimArrow.visible = phase === 'aim';
  }
  updateCamera(dt);
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
function updateCamera(dt) {
  let p, t;
  const bz = ballBody.position.z;
  if (phase === 'rolling' && bz > -13.5) {
    p = new THREE.Vector3(ballBody.position.x * 0.6, 0.85, bz + 2.4); t = new THREE.Vector3(ballBody.position.x * 0.3, 0.15, bz - 6);
  } else if (phase === 'rolling' || phase === 'settle' || phase === 'done') {
    p = new THREE.Vector3(0.35, 1.1, PIN_Z0 + 3.4); t = new THREE.Vector3(0, 0.15, PIN_Z0 - 0.3);
  } else {
    p = new THREE.Vector3(pos * 0.8, 0.92, 2.45); t = new THREE.Vector3(pos * 0.3, -1.25, -12);
  }
  const k = 1 - Math.exp(-dt * (phase === 'rolling' ? 6 : 3.5));
  camPos.lerp(p, k); camTarget.lerp(t, k);
  camera.position.copy(camPos); camera.lookAt(camTarget);
}
function resize() {
  const w = root.clientWidth, h = root.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.fov = w / h < 0.8 ? 64 : 50;
  camera.updateProjectionMatrix();
}

function finishThrow() {
  phase = 'done';
  const knocked = knockedPins();
  const by = curThrow?.by;
  const no = curThrow?.no;
  curThrow = null;
  if (by === ctx.me) ctx.send({ type: 'result', no, knocked });
  // keep showing fallen pins briefly, then the state update resets the deck
  if (pendingS) { const s = pendingS; pendingS = null; setTimeout(() => applyState(s), 900); }
}

// ---------- input: Wii-style swing ----------
function onDown(e) {
  if (!isMyTurn() || phase !== 'aim') return;
  const r = root.getBoundingClientRect();
  const x = e.clientX - r.left, y = e.clientY - r.top;
  root.setPointerCapture?.(e.pointerId);
  if (y > r.height * 0.55) swing = { x0: x, y0: y, maxY: y, pts: [{ x, y, t: performance.now() }], mode: 'swing' };
  else swing = { x0: x, y0: y, mode: 'adjust', pos0: pos, ang0: ang };
}
function onMove(e) {
  if (!swing) return;
  const r = root.getBoundingClientRect();
  const x = e.clientX - r.left, y = e.clientY - r.top;
  if (swing.mode === 'adjust') {
    const dx = x - swing.x0;
    if (mode === 'move') pos = Math.max(-LANE_W / 2 + BALL_R + 0.02, Math.min(LANE_W / 2 - BALL_R - 0.02, swing.pos0 + dx * 0.0025));
    else ang = Math.max(-0.08, Math.min(0.08, swing.ang0 + dx * 0.0004));
    relay();
    return;
  }
  swing.pts.push({ x, y, t: performance.now() });
  if (swing.pts.length > 40) swing.pts.shift();
  swing.maxY = Math.max(swing.maxY, y);
}
function onUp() {
  if (!swing) return;
  const sw = swing; swing = null;
  if (sw.mode !== 'swing') return;
  const pts = sw.pts;
  const last = pts[pts.length - 1];
  const back = sw.maxY - sw.y0;
  // forward stroke: from the lowest point of the backswing to release
  let iMax = 0; pts.forEach((p, i) => { if (p.y >= pts[iMax].y) iMax = i; });
  const ref = pts[iMax];
  const dtv = Math.max(16, Math.min(600, last.t - ref.t));
  const vy = (ref.y - last.y) / dtv * 1000; // px/s upward
  const vx = (last.x - ref.x) / dtv * 1000;
  if (ref.y - last.y < 60 || vy < 250) { ctx.toast('Pull the ball back, then flick it forward'); return; }
  const h = root.clientHeight;
  const speed = Math.max(4.2, Math.min(10.5, 3 + (vy / h) * 2.2 + Math.min(1, back / (h * 0.15)) * 0.8));
  const spin = Math.max(-1, Math.min(1, (vx / vy) * 1.6));
  ctx.send({ type: 'throw', p: { x: pos, ang, speed, spin } });
}
function relay() {
  const t = performance.now();
  if (t - lastRelay < 70) return;
  lastRelay = t;
  ctx.relay('aim', { pos, ang });
}
const isMyTurn = () => S && S.phase === 'aim' && S.seats[S.cur] === ctx.me;

// ---------- HUD ----------
function renderCard() {
  if (!S || S.phase === 'lobby') { cardEl.innerHTML = ''; cardEl.style.display = 'none'; return; }
  cardEl.style.display = '';
  const rows = S.seats.map((id, pi) => {
    const fr = S.frames[id] || [];
    const tots = bowlingScore(fr);
    const cells = Array.from({ length: 10 }, (_, f) => {
      const marks = frameMarks(fr[f]);
      const cur = S.phase !== 'over' && S.cur === pi && S.frame === f;
      return `<td class="${cur ? 'cur' : ''}"><div class="mk">${(f === 9 ? [0, 1, 2] : [0, 1]).map((k) => `<span class="${marks[k] === 'X' ? 'x' : marks[k] === '/' ? 'sp' : ''}">${marks[k] || ''}</span>`).join('')}</div><div class="tot">${tots[f] ?? ''}</div></td>`;
    }).join('');
    const total = tots.filter((x) => x !== null).pop() ?? 0;
    return `<tr class="${S.cur === pi && S.phase !== 'over' ? 'cur' : ''}"><td class="nm">${esc(ctx.name(id))}</td>${cells}<td class="total">${total}</td></tr>`;
  }).join('');
  cardEl.innerHTML = `<table>${rows}</table>`;
}
function renderHint() {
  if (!S || S.phase !== 'aim') { hintEl.innerHTML = ''; whoEl.style.display = 'none'; return; }
  if (isMyTurn()) {
    whoEl.style.display = 'none';
    hintEl.innerHTML = `<div class="seg"><button data-m="move" class="${mode === 'move' ? 'on' : ''}">↔ Move</button><button data-m="turn" class="${mode === 'turn' ? 'on' : ''}">⟲ Turn</button></div>
      <div class="tip">Drag up top to ${mode === 'move' ? 'move' : 'turn'} · Pull the ball <b>down</b> then flick <b>up</b> to bowl<br><span style="opacity:.75;font-weight:600">Flick sideways at release to curve it</span></div>`;
    hintEl.querySelectorAll('[data-m]').forEach((b) => { b.onclick = () => { mode = b.dataset.m; renderHint(); }; });
  } else {
    hintEl.innerHTML = '';
    whoEl.style.display = ''; whoEl.textContent = `${ctx.name(S.seats[S.cur])} is up…`;
  }
}
function big(text, cls) {
  bigEl.innerHTML = `<div class="${cls || ''}">${text}</div>`;
  setTimeout(() => { bigEl.innerHTML = ''; }, 1800);
}

function applyState(s) {
  const prev = S;
  S = s;
  if (s.phase === 'lobby') { renderCard(); renderHint(); return; }
  if (s.phase === 'rolling' && s.lastThrow && (!prev || prev.throwNo !== s.throwNo || prev.phase !== 'rolling') && phase !== 'rolling') {
    startThrow({ ...s.lastThrow.p, by: s.lastThrow.by, no: s.lastThrow.no });
    renderCard(); renderHint();
    return;
  }
  if (phase === 'rolling' || phase === 'settle') { pendingS = s; return; }
  if (s.lastKnock && prev && prev.throwNo === s.throwNo && prev.phase === 'rolling') {
    const k = s.lastKnock;
    if (k.strike) { big('STRIKE!'); ctx.sfx.cheer(); }
    else if (k.spare) { big('SPARE!', 'spare'); ctx.sfx.cheer(); }
    else if (k.n === 0) big('Gutter…', 'spare');
  }
  if (s.phase === 'aim') {
    phase = 'aim';
    if (!prev || prev.cur !== s.cur || prev.frame !== s.frame || prev.phase !== 'aim') { pos = 0; ang = 0; }
    resetPins(s.standing); resetBall();
  }
  if (s.phase === 'over' && !overShown) {
    overShown = true;
    phase = 'done';
    const totals = s.seats.map((id) => [id, bowlingScore(s.frames[id])[9] || 0]).sort((a, b) => b[1] - a[1]);
    setTimeout(() => {
      const iWon = s.winner === ctx.me;
      (iWon || s.seats.length === 1) ? ctx.sfx.win() : ctx.sfx.lose();
      resultCard(root, {
        title: s.seats.length === 1 ? `Final score: ${totals[0][1]}` : iWon ? 'You win! 🎳' : `${ctx.name(s.winner)} wins`,
        sub: totals.map(([id, t]) => `${ctx.name(id)} ${t}`).join(' · '),
        buttons: [{ label: 'Play again', cls: 'green', onClick: () => ctx.send({ type: 'rematch' }) }],
      });
    }, 1200);
  }
  if (s.phase !== 'over') { overShown = false; root.querySelector('.result-card')?.remove(); }
  renderCard(); renderHint();
}

export default {
  startLabel: 'Start bowling',
  mount(stage, c) {
    ctx = c;
    root = document.createElement('div'); root.className = 'bowl';
    root.innerHTML = '<div class="bw-card"></div><div class="bw-hint"></div><div class="bw-big"></div><div class="bw-who" style="display:none"></div>';
    stage.append(root);
    cardEl = root.querySelector('.bw-card'); hintEl = root.querySelector('.bw-hint'); bigEl = root.querySelector('.bw-big'); whoEl = root.querySelector('.bw-who');
    buildScene(); buildWorld(); resetPins(Array(10).fill(true)); resetBall();
    camPos.set(0, 0.92, 2.45); camTarget.set(0, -1.25, -12);
    clock = new THREE.Clock();
    resize(); new ResizeObserver(resize).observe(root);
    root.addEventListener('pointerdown', onDown);
    root.addEventListener('pointermove', onMove);
    root.addEventListener('pointerup', onUp);
    root.addEventListener('pointercancel', onUp);
    ctx.onRelay(({ ev, data }) => { if (ev === 'aim' && S?.phase === 'aim' && !isMyTurn()) { pos = data.pos; ang = data.ang; } });
    requestAnimationFrame(frame);
  },
  update({ s }) { applyState(s); },
};
