// 3D walkaround studio: the 2027 Telluride built from this unit's own photos.
// The body is the car's silhouettes carved into a mesh; the studio photos are
// projected back onto it, so every light, badge and line is the real car.
import * as THREE from 'three';
import { OrbitControls } from './../vendor/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from './../vendor/jsm/environments/RoomEnvironment.js';

const BASE = 'media/telluride/';
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches || !!window.__nlFast;

// Walkaround stops — car coordinates: +x front, +z passenger side, -z driver side.
export const STOPS = [
  { id: 'front', n: 1, title: 'The front', kicker: 'First impression', cam: [8.4, 1.6, 3.4], at: [0.8, 0.8, 0], pin: [2.56, 0.95, 0], face: [1, 0, 0], hood: 0, gate: 0,
    photos: [['p-front34.jpg', 'This unit, front three-quarter']],
    say: 'Before we walk around it — what is the one thing this vehicle has to get right for you?',
    points: ['Start here, side by side with the guest, not across from them.', 'Let the vertical light signature and the new face do the talking for a second.', 'Recap what they told you on the guest sheet so they hear "that\'s right".'] },
  { id: 'hood', n: 2, title: 'Under the hood', kicker: 'Engine compartment', cam: [5.9, 3.4, 2.2], at: [1.2, 0.95, 0], pin: [1.85, 1.33, 0], face: [0.4, 1, 0], hood: 1, gate: 0,
    photos: [['p-hood.jpg', 'Hood up on the lot'], ['engine.jpg', 'The engine bay of this unit']],
    say: 'You mentioned you put a lot of miles on — let me show you the only things you will ever touch in here.',
    points: ['Open the hood yourself — it shows you are proud of what is under it.', 'Point to the fluid caps the guest will actually use.', 'Feature → Function → Benefit: tie maintenance to the schedule they described.'] },
  { id: 'passenger', n: 3, title: 'Passenger side', kicker: 'Doors, wheels, second row', cam: [0.3, 1.5, 8.8], at: [0, 0.8, 0], pin: [0.2, 1.0, 1.02], face: [0, 0, 1], hood: 0, gate: 0,
    photos: [['p-row2.jpg', 'Second-row captain\'s chair'], ['p-door.jpg', 'Wide door opening']],
    say: 'Would you be against hopping in the second row for a second? Tell me how it feels.',
    points: ['Hand them the wheel: open the rear door and let them sit.', 'Wheels and stance — let them see the profile from a few steps back.', 'Ask a calibrated question: "How would your family use this row?"'] },
  { id: 'rear', n: 4, title: 'The rear', kicker: 'Liftgate & cargo', cam: [-8.7, 2.0, 2.8], at: [-1.3, 0.9, 0], pin: [-2.55, 1.15, 0], face: [-1, 0, 0], hood: 0, gate: 1,
    photos: [['p-liftgate.jpg', 'Liftgate open'], ['cargo.jpg', 'Cargo area of this unit']],
    say: 'You said weekends are the soccer gear and the cooler — show me where that would go.',
    points: ['Open the liftgate and step back so they can picture their own stuff in it.', 'Show it with the third row up, then folded.', 'Benefit in their words, not a spec sheet.'] },
  { id: 'driver', n: 5, title: 'Driver side', kicker: 'Third row & the roof', cam: [-1.2, 1.5, -8.8], at: [-0.2, 0.85, 0], pin: [-0.7, 1.05, -1.02], face: [0, 0, -1], hood: 0, gate: 0,
    photos: [['p-row3.jpg', 'Access to the third row'], ['p-cabin.jpg', 'Cabin and dual sunroof']],
    say: 'Who usually rides in the very back? Let\'s see how easy it is for them to get in.',
    points: ['Walk the third-row access — this is where families decide.', 'Look up: show the sunroof from inside the cabin.', 'Keep it about who rides with them, not about you.'] },
  { id: 'seat', n: 6, title: 'The driver\'s seat', kicker: 'Close in the cockpit', cam: [3.4, 1.8, -6.6], at: [0.4, 1.0, -0.3], pin: [0.55, 1.2, -1.0], face: [0, 0.2, -1], hood: 0, gate: 0,
    photos: [['p-cockpit.jpg', 'Driver\'s seat and wheel'], ['p-console.jpg', 'Center console'], ['p-doorpanel.jpg', 'Driver door panel']],
    say: 'Go ahead and get comfortable — how does it feel from the driver\'s seat?',
    points: ['Put them in the driver\'s seat last — it is where the decision gets made.', 'Set the seat and mirrors with them, then stay quiet.', 'Bridge to the demo drive and Drive Wise on the road.'] },
];

export async function mountTelluride(host, { onStop, onState, onProgress } = {}) {
  const rig = await (await fetch(BASE + 'rig.json')).json();
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  host.appendChild(renderer.domElement);
  renderer.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;touch-action:none';

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 80);
  camera.position.set(...STOPS[0].cam);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.07;
  controls.enablePan = false;
  controls.minDistance = 3.4; controls.maxDistance = 15;
  controls.minPolarAngle = 0.25; controls.maxPolarAngle = 1.52;
  controls.rotateSpeed = 0.6; controls.zoomSpeed = 0.8;
  controls.target.set(...STOPS[0].at);

  scene.add(new THREE.HemisphereLight(0xcfd6ff, 0x1a1030, 1.1));
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(4, 7, 5); scene.add(key);
  const rim = new THREE.DirectionalLight(0x9f8cff, 1.4); rim.position.set(-6, 3, -4); scene.add(rim);

  // ---------------------------------------------------------- loading
  const manager = new THREE.LoadingManager();
  manager.onProgress = (_, a, b) => onProgress?.(a / b);
  const tl = new THREE.TextureLoader(manager);
  const tex = (f, srgb = true) => { const t = tl.load(BASE + f); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const T = { side_r: tex('side_r.jpg'), side_l: tex('side_l.jpg'), front: tex('front.jpg'), rear: tex('rear.jpg') };
  // compact mesh: base64 int16 millimetre positions + uint16 indices
  manager.itemStart('mesh');
  const md = await (await fetch(BASE + 'telluride-mesh.json')).json();
  manager.itemEnd('mesh');
  const b64 = (str) => { const bin = atob(str), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u.buffer; };
  const q = new Int16Array(b64(md.pos)), pos = new Float32Array(q.length); for (let i = 0; i < q.length; i++) pos[i] = q[i] * md.unit;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setIndex(new THREE.BufferAttribute(new Uint16Array(b64(md.idx)), 1));
  geo.computeVertexNormals();

  // ---------------------------------------------------------- the projection material
  const V = rig.views, m4 = (k) => new THREE.Vector4(V[k].u[0], V[k].u[1], V[k].v[0], V[k].v[1]);
  const paint = new THREE.ShaderMaterial({
    side: THREE.DoubleSide, toneMapped: false,
    uniforms: {
      tSR: { value: T.side_r }, tSL: { value: T.side_l }, tF: { value: T.front }, tB: { value: T.rear },
      mSR: { value: m4('side_r') }, mSL: { value: m4('side_l') }, mF: { value: m4('front') }, mB: { value: m4('rear') },
      uKey: { value: new THREE.Vector3(4, 7, 5).normalize() }, uGlow: { value: 0 }, uMode: { value: 0 },
      uHood: { value: new THREE.Vector3(rig.hood.x[0], rig.hood.x[1], rig.hood.z) }, uCut: { value: new THREE.Vector3(...rig.hood.cut) },
      uGate: { value: new THREE.Vector4(rig.gate.x, rig.gate.y[0], rig.gate.y[1], rig.gate.z) },
    },
    vertexShader: /* glsl */`
      varying vec3 vP; varying vec3 vN; varying vec3 vWN; varying vec3 vV;
      void main(){
        vP = position; vN = normal;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWN = normalize(mat3(modelMatrix) * normal);
        vV = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: /* glsl */`
      uniform sampler2D tSR, tSL, tF, tB; uniform vec4 mSR, mSL, mF, mB; uniform vec3 uKey; uniform float uGlow;
      uniform int uMode; uniform vec3 uHood, uCut; uniform vec4 uGate;
      bool inHood(vec3 p, float e){ return p.x > uHood.x - e && p.x < uHood.y + e && abs(p.z) < uHood.z + e && p.y > uCut.x*p.x*p.x + uCut.y*p.x + uCut.z - e; }
      bool inGate(vec3 p, float e){ return p.x < uGate.x + e && p.y > uGate.y - e && p.y < uGate.z + e && abs(p.z) < uGate.w + e; }
      varying vec3 vP; varying vec3 vN; varying vec3 vWN; varying vec3 vV;
      vec3 tx(sampler2D t, vec4 m, float a, float b){ vec2 uv = vec2(m.x*a + m.y, 1.0 - (m.z*b + m.w)); return texture2D(t, clamp(uv, 0.002, 0.998)).rgb; }
      vec3 sky(vec3 r){ float h = r.y*0.5 + 0.5; return mix(vec3(0.03,0.025,0.06), vec3(0.55,0.58,0.75), smoothstep(0.35, 1.0, h)) + vec3(1.0,0.86,0.6)*pow(max(dot(r, normalize(vec3(0.5,0.8,0.3))),0.0), 60.0)*0.8; }
      void main(){
        bool h = inHood(vP, 0.0), g = inGate(vP, 0.0);
        if (uMode == 0 && (h || g)) discard;
        if (uMode == 1 && !h) discard;
        if (uMode == 2 && !g) discard;
        if (!gl_FrontFacing) { gl_FragColor = vec4(uMode == 0 ? vec3(0.012,0.012,0.018) : vec3(0.05,0.05,0.06), 1.0);
          #include <colorspace_fragment>
          return; }
        vec3 n = normalize(vN);
        float wR = pow(max(n.z,0.0),6.0), wL = pow(max(-n.z,0.0),6.0), wF = pow(max(n.x,0.0),6.0), wB = pow(max(-n.x,0.0),6.0);
        float wT = pow(max(n.y,0.0),4.0)*1.4, wD = pow(max(-n.y,0.0),4.0);
        vec3 c = wR*tx(tSR,mSR,vP.x,vP.y) + wL*tx(tSL,mSL,vP.x,vP.y) + wF*tx(tF,mF,vP.z,vP.y) + wB*tx(tB,mB,vP.z,vP.y);
        vec3 wn = normalize(vWN), r = reflect(-normalize(vV), wn);
        float fr = pow(1.0 - max(dot(wn, normalize(vV)), 0.0), 3.0);
        vec3 top = vec3(0.010,0.011,0.015) + sky(r)*(0.03 + 0.32*fr);
        c += wT*top + wD*vec3(0.01);
        c /= max(wR+wL+wF+wB+wT+wD, 1e-4);
        c *= 0.86 + 0.24*max(dot(wn, uKey), 0.0);
        c += sky(r) * fr * 0.12;
        c += uGlow * vec3(0.95,0.75,0.35) * fr;
        if (uMode == 0 && (inHood(vP, 0.006) || inGate(vP, 0.006))) c *= 0.18;
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  });

  const car = new THREE.Group(); scene.add(car);
  // three views of one mesh: body, hood, liftgate (textures and uniforms shared, only uMode differs)
  const mk = (mode) => new THREE.Mesh(geo, new THREE.ShaderMaterial({ side: paint.side, toneMapped: false, vertexShader: paint.vertexShader, fragmentShader: paint.fragmentShader, uniforms: { ...paint.uniforms, uMode: { value: mode } } }));
  const body = mk(0); car.add(body);
  const pivot = (mesh, h) => { const g = new THREE.Group(); g.position.set(...h); mesh.position.set(-h[0], -h[1], -h[2]); g.add(mesh); car.add(g); return g; };
  const hoodMesh = mk(1), gateMesh = mk(2);
  const hood = pivot(hoodMesh, rig.hoodHinge);
  const gate = pivot(gateMesh, rig.gateHinge);

  // engine bay and cargo hold, revealed when the panels open
  const photoMat = (f) => new THREE.MeshBasicMaterial({ map: tex(f), toneMapped: false, side: THREE.DoubleSide });
  const hb = rig.hoodBounds, gb = rig.gateBounds;
  const bay = new THREE.Mesh(new THREE.PlaneGeometry((hb[1][0] - hb[0][0]) * 0.95, (hb[1][2] - hb[0][2]) * 0.97), photoMat('engine.jpg'));
  { const n = new THREE.Vector3(0.25, 1, 0).normalize(), u = new THREE.Vector3(-1, 0.25, 0).normalize(), r = new THREE.Vector3().crossVectors(u, n);
    bay.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(r, u, n)); }
  bay.position.set((hb[0][0] + hb[1][0]) / 2, hb[0][1] - 0.03, 0);
  car.add(bay);
  const hold = new THREE.Mesh(new THREE.PlaneGeometry(rig.gate.z * 2 + 0.04, rig.gate.y[1] - rig.gate.y[0] + 0.04), photoMat('cargo.jpg'));
  hold.rotation.y = -Math.PI / 2; hold.position.set(gb[1][0] + 0.22, (rig.gate.y[0] + rig.gate.y[1]) / 2, 0);
  car.add(hold);
  const floorIn = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.5), new THREE.MeshStandardMaterial({ color: 0x0b0b10, roughness: 0.95 }));
  floorIn.rotation.x = -Math.PI / 2; floorIn.position.set(gb[0][0] + 0.5, gb[0][1] + 0.02, 0); car.add(floorIn);
  // wheels: tyre + the real wheel face cropped from each side photo
  const W = rig.W, wr = rig.wheels.r;
  const tyreMat = new THREE.MeshStandardMaterial({ color: 0x0c0c0e, roughness: 0.85 });
  const wheelFace = { r: tex('wheel_r.jpg'), l: tex('wheel_l.jpg') };
  const wheels = [];
  for (const x of [rig.wheels.xf, rig.wheels.xr]) for (const s of [1, -1]) {
    const g = new THREE.Group(); g.position.set(x, rig.wheels.y, s * (W / 2 - 0.16)); car.add(g);
    const tyre = new THREE.Mesh(new THREE.CylinderGeometry(wr, wr, 0.26, 48, 1, true), tyreMat); tyre.rotation.x = Math.PI / 2; g.add(tyre);
    const inner = new THREE.Mesh(new THREE.CircleGeometry(wr, 48), tyreMat); inner.position.z = -s * 0.13; inner.rotation.y = s > 0 ? Math.PI : 0; g.add(inner);
    const faceMat = new THREE.MeshBasicMaterial({ map: wheelFace[s > 0 ? 'r' : 'l'], toneMapped: false });
    const face = new THREE.Mesh(new THREE.CircleGeometry(wr * 1.02, 64), faceMat); face.position.z = s * 0.131; if (s < 0) face.rotation.y = Math.PI; g.add(face);
    wheels.push(g);
  }
  // mirrors
  const mirMat = new THREE.MeshStandardMaterial({ color: 0x07070a, metalness: 0.6, roughness: 0.18, envMapIntensity: 1.4 });
  for (const s of [1, -1]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.13, 0.17, 4, 4, 4), mirMat);
    const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i); v.multiplyScalar(1 - 0.18 * (Math.abs(v.y) / 0.065) ** 2); p.setXYZ(i, v.x, v.y, v.z); }
    m.geometry.computeVertexNormals();
    m.position.set(rig.mirror[0] - 0.04, rig.mirror[1] - 0.02, s * (W / 2 + 0.06)); car.add(m);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.04, 0.12), mirMat); arm.position.set(rig.mirror[0] + 0.02, rig.mirror[1] - 0.06, s * (W / 2 - 0.02)); car.add(arm);
  }

  // stage floor: soft contact shadow + ring light
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const cx = cv.getContext('2d');
  const gr = cx.createRadialGradient(128, 128, 10, 128, 128, 128); gr.addColorStop(0, 'rgba(0,0,0,.92)'); gr.addColorStop(0.55, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  cx.fillStyle = gr; cx.fillRect(0, 0, 256, 256);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(rig.L * 1.25, W * 1.6), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.002; scene.add(shadow);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(9, 96), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 vU; void main(){ vU = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `varying vec2 vU; void main(){ float d = length(vU); float ring = smoothstep(0.05,0.0,abs(d-4.2))*0.55 + smoothstep(0.03,0.0,abs(d-4.5))*0.25;
      vec2 g = abs(fract(vU*1.0)-0.5); float grid = smoothstep(0.485,0.5,max(g.x,g.y))*0.12*smoothstep(8.5,2.0,d);
      vec3 c = vec3(0.95,0.76,0.42)*ring + vec3(0.48,0.36,1.0)*grid; float a = clamp(ring + grid + (1.0 - smoothstep(0.0, 8.5, d))*0.35, 0.0, 1.0);
      gl_FragColor = vec4(c + vec3(0.07,0.05,0.16)*(1.0-smoothstep(0.0,8.5,d)), a); }`,
  }));
  floor.rotation.x = -Math.PI / 2; scene.add(floor);

  // ---------------------------------------------------------- state & animation
  const st = { hood: 0, gate: 0, hoodT: 0, gateT: 0, auto: false, stop: 0, fly: null, idle: 0 };
  const HOOD_MAX = 0.95, GATE_MAX = -1.32;
  const setHood = (v) => { st.hoodT = v ? 1 : 0; onState?.(stateOut()); };
  const setGate = (v) => { st.gateT = v ? 1 : 0; onState?.(stateOut()); };
  const stateOut = () => ({ hood: !!st.hoodT, gate: !!st.gateT, auto: st.auto, stop: st.stop });

  const cyl = (p, t) => { const dx = p.x - t.x, dz = p.z - t.z; return { a: Math.atan2(dz, dx), r: Math.hypot(dx, dz), y: p.y }; };
  function goTo(i, opts = {}) {
    const s = STOPS[i]; st.stop = i;
    const from = { pos: camera.position.clone(), at: controls.target.clone() };
    const toAt = new THREE.Vector3(...s.at), toPos = new THREE.Vector3(...s.cam);
    const a0 = cyl(from.pos, new THREE.Vector3()), a1 = cyl(toPos, new THREE.Vector3());
    let da = a1.a - a0.a; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
    st.fly = { t: 0, dur: REDUCED ? 0.01 : opts.dur || 1.8, from, toAt, a0, a1, da };
    setHood(s.hood); setGate(s.gate);
    onStop?.(s, i);
  }
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

  // pins projected to the overlay
  const pins = STOPS.map((s, i) => {
    const el = document.createElement('button'); el.className = 'tpin'; el.type = 'button'; el.textContent = s.n; el.setAttribute('aria-label', `Stop ${s.n}: ${s.title}`);
    el.addEventListener('click', () => { stopAuto(); goTo(i); }); host.appendChild(el);
    return { el, p: new THREE.Vector3(...s.pin), f: new THREE.Vector3(...s.face).normalize() };
  });

  let autoT = 0;
  function stopAuto() { if (st.auto) { st.auto = false; onState?.(stateOut()); } }
  controls.addEventListener('start', () => { stopAuto(); st.fly = null; st.idle = 0; });

  // resize & visibility
  const size = () => { const w = host.clientWidth, h = host.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < 640 ? 36 : 30; camera.updateProjectionMatrix(); };
  const ro = new ResizeObserver(size); ro.observe(host); size();
  let visible = true;
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }); io.observe(host);

  const clock = new THREE.Clock(); let raf = 0; const tmp = new THREE.Vector3();
  function frame() {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05);
    if (!visible) return;
    // panels
    const k = REDUCED ? 1 : 1 - Math.exp(-dt * 5.5);
    st.hood += (st.hoodT - st.hood) * k; st.gate += (st.gateT - st.gate) * k;
    hood.rotation.z = HOOD_MAX * ease(Math.min(1, st.hood));
    gate.rotation.z = GATE_MAX * ease(Math.min(1, st.gate));
    bay.visible = st.hood > 0.01; hold.visible = floorIn.visible = st.gate > 0.01;
    // camera flight around the car (cylindrical, never through it)
    if (st.fly) {
      const f = st.fly; f.t = Math.min(1, f.t + dt / f.dur); const e = ease(f.t);
      const a = f.a0.a + f.da * e, r = f.a0.r + (f.a1.r - f.a0.r) * e, y = f.a0.y + (f.a1.y - f.a0.y) * e + Math.sin(e * Math.PI) * 0.35;
      const rr = Math.max(r, 3.6 + Math.sin(e * Math.PI) * 1.2 * Math.min(1, Math.abs(f.da)));
      camera.position.set(Math.cos(a) * rr, y, Math.sin(a) * rr);
      controls.target.lerpVectors(f.from.at, f.toAt, e);
      if (f.t >= 1) st.fly = null;
    }
    if (st.auto && !st.fly) { autoT += dt; if (autoT > 6.5) { autoT = 0; goTo((st.stop + 1) % STOPS.length, { dur: 2.4 }); } }
    else if (!st.auto) autoT = 0;
    controls.update();
    // pins
    const w = host.clientWidth, h = host.clientHeight;
    for (const p of pins) {
      tmp.copy(p.p).project(camera);
      const facing = tmp.z < 1 && p.f.dot(new THREE.Vector3().subVectors(camera.position, p.p).normalize()) > 0.15;
      p.el.style.transform = `translate(${(tmp.x * 0.5 + 0.5) * w}px,${(-tmp.y * 0.5 + 0.5) * h}px) translate(-50%,-50%)`;
      p.el.classList.toggle('off', !facing);
    }
    pins.forEach((p, i) => p.el.classList.toggle('on', i === st.stop));
    paint.uniforms.uGlow.value += ((st.fly ? 0.15 : 0) - paint.uniforms.uGlow.value) * 0.05;
    renderer.render(scene, camera);
  }
  if (window.__nlFast) window.__tel = { camera, THREE, host, renderer };
  camera.position.set(9, 3.2, 6);
  frame();
  goTo(0, { dur: REDUCED ? 0.01 : 2.6 });

  return {
    goTo: (i) => { stopAuto(); goTo(i); },
    next: () => { stopAuto(); goTo((st.stop + 1) % STOPS.length); },
    prev: () => { stopAuto(); goTo((st.stop - 1 + STOPS.length) % STOPS.length); },
    toggleHood: () => setHood(!st.hoodT),
    toggleGate: () => setGate(!st.gateT),
    auto: () => { st.auto = !st.auto; autoT = 6; onState?.(stateOut()); },
    state: stateOut,
    dispose() { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); controls.dispose(); renderer.dispose(); pmrem.dispose(); pins.forEach((p) => p.el.remove()); renderer.domElement.remove(); },
  };
}
