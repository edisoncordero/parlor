// Redline Heat — vehicles: roster, arcade physics
import * as THREE from 'three';
import { MODELS, modelInfo, buildCarMesh as buildModel, setModelEnv } from './carmodels.js?v=22';
import { ASSETS, buildGlbCar } from './assets.js?v=22';

// body info per model key (dimensions used by physics / AI)
export const BODIES = new Proxy({}, { get: (t, k) => (MODELS[k] ? modelInfo(k).b : undefined) });

// player roster: real cars, matched to the supplied engine recordings. top: km/h, t100: 0-100 km/h s, hand: 0-1
export const CARS = {
  golf: { name: 'Volkswagen Golf GTI', maker: 'Volkswagen', body: 'golf', snd: 'golf', top: 235, t100: 6.9, hand: 0.8, mass: 1340, price: 9000, cls: 'C', turbo: true, color: 0xc8202a, desc: 'Mk5 hot hatch. 2.0 turbo, front-wheel drive, easy to drive fast.' },
  eclipse: { name: 'Mitsubishi Eclipse GT', maker: 'Mitsubishi', body: 'eclipse', snd: 'eclipse', top: 238, t100: 6.4, hand: 0.7, mass: 1500, price: 12000, cls: 'C', turbo: false, color: 0xe86a1a, desc: 'V6 sport coupe with a long, sloping glass hatch.' },
  rx7: { name: 'Mazda RX-7', maker: 'Mazda', body: 'rx7', snd: 'kitsune', top: 250, t100: 5.3, hand: 0.84, mass: 1280, price: 0, cls: 'C', turbo: true, color: 0xd8d8d4, desc: 'FD twin-turbo rotary. Light, balanced and happy to slide.' },
  s2000: { name: 'Honda S2000', maker: 'Honda', body: 's2000', snd: 'haru', top: 241, t100: 5.8, hand: 0.87, mass: 1250, price: 16000, cls: 'C', turbo: false, color: 0xc8202a, desc: 'Roadster with a 9,000 rpm four-cylinder and razor steering.' },
  mustang: { name: 'Ford Mustang GT', maker: 'Ford', body: 'mustang', snd: 'stallion', top: 250, t100: 5.2, hand: 0.62, mass: 1600, price: 22000, cls: 'C', turbo: false, color: 0x1c3f8c, desc: '2005 S197 V8. Big torque, heavy nose, loves a burnout.' },
  sti: { name: 'Subaru Impreza WRX STI', maker: 'Subaru', body: 'sti', snd: 'sti', top: 255, t100: 5.0, hand: 0.83, mass: 1490, price: 30000, cls: 'B', turbo: true, color: 0x1c3f8c, desc: 'Rally-bred turbo boxer with symmetrical all-wheel drive.' },
  skyline: { name: 'Nissan Skyline GT-R V-Spec', maker: 'Nissan', body: 'skyline', snd: 'kaizen', top: 265, t100: 4.9, hand: 0.8, mass: 1560, price: 36000, cls: 'B', turbo: true, color: 0x6a7f96, desc: 'R34 twin-turbo straight six with ATTESA all-wheel drive.' },
  elise: { name: 'Lotus Elise 111R', maker: 'Lotus', body: 'elise', snd: 'sprite', top: 241, t100: 4.9, hand: 0.96, mass: 860, price: 38000, cls: 'B', turbo: false, color: 0xf2c418, desc: 'Featherweight. Slowest in a straight line, fastest through a corner.' },
  m3gtr: { name: 'BMW M3 GTR', maker: 'BMW', body: 'm3gtr', snd: 'ostwind', top: 290, t100: 4.3, hand: 0.85, mass: 1400, price: 62000, cls: 'B', turbo: false, color: 0xe8e6e0, kitDefault: 1, spoilerDefault: 3, desc: 'E46 race homologation special with a V8 and a full aero package.' },
  sl65: { name: 'Mercedes-Benz SL65 AMG', maker: 'Mercedes-Benz', body: 'sl65', snd: 'sl65', top: 300, t100: 4.2, hand: 0.7, mass: 2000, price: 58000, cls: 'B', turbo: true, color: 0x101114, desc: 'Twin-turbo V12 grand tourer. Absurd torque, considerable weight.' },
  z06: { name: 'Chevrolet Corvette Z06', maker: 'Chevrolet', body: 'z06', snd: 'viceroy', top: 318, t100: 3.9, hand: 0.76, mass: 1420, price: 75000, cls: 'A', turbo: false, color: 0xd9a21a, desc: 'C6 with a 7.0 L V8 and an aluminium frame.' },
  db9: { name: 'Aston Martin DB9', maker: 'Aston Martin', body: 'db9', snd: 'db9', top: 300, t100: 4.8, hand: 0.75, mass: 1760, price: 70000, cls: 'A', turbo: false, color: 0x3a4a3a, desc: 'V12 GT. Elegant, quick, and happiest on long sweepers.' },
  gt2: { name: 'Porsche 911 GT2', maker: 'Porsche', body: 'gt2', snd: 'falke', top: 329, t100: 3.7, hand: 0.9, mass: 1440, price: 95000, cls: 'A', turbo: true, color: 0xe8e6e0, spoilerDefault: 3, desc: '997 twin-turbo flat six, rear-wheel drive only. Treat with respect.' },
  viper: { name: 'Dodge Viper SRT-10', maker: 'Dodge', body: 'viper', snd: 'serpent', top: 305, t100: 3.9, hand: 0.68, mass: 1560, price: 90000, cls: 'A', turbo: false, color: 0xa1121a, desc: '8.3 L V10 and side pipes. No traction control, no mercy.' },
  r8: { name: 'Audi R8 V10', maker: 'Audi', body: 'r8', snd: 'ring', top: 316, t100: 3.9, hand: 0.87, mass: 1620, price: 110000, cls: 'A', turbo: false, color: 0x8c9096, desc: 'Mid-engined V10 with quattro all-wheel drive. Fast and calm.' },
  murcielago: { name: 'Lamborghini Murciélago LP640', maker: 'Lamborghini', body: 'murcielago', snd: 'taurino', top: 340, t100: 3.4, hand: 0.8, mass: 1665, price: 155000, cls: 'S', turbo: false, color: 0x7ac943, desc: '6.5 L V12, scissor doors, all-wheel drive. The top of the food chain.' },
  gallardo: { name: 'Lamborghini Gallardo', maker: 'Lamborghini', body: 'gallardo', glb: 'gallardo', snd: 'taurino', top: 315, t100: 4.0, hand: 0.86, mass: 1520, price: 120000, cls: 'A', turbo: false, color: 0xf2b21b, desc: '5.0 L V10 and all-wheel drive. Converted from the Most Wanted add-on, with 4 real body kits, 3 hoods and 3 spoilers.' },
  f8: { name: 'Ferrari F8 Spider', maker: 'Ferrari', body: 'f8', glb: 'f8', snd: 'ferrari', top: 345, t100: 2.8, hand: 0.93, mass: 1435, price: 240000, cls: 'S', turbo: true, color: 0xeae7e0, desc: '3.9 L twin-turbo F154 V8, 720 hp. The quickest car in Port Calder.' },
  brian: { name: "Nissan Skyline GT-R R34 (Brian's tribute)", maker: 'Nissan', body: 'skyline', glb: 'brian', snd: 'kaizen', top: 280, t100: 4.4, hand: 0.84, mass: 1540, price: 58000, cls: 'B', turbo: true, color: 0xc4c8cc, look: { glow: 0x2a6bff }, desc: 'Silver with blue swooping vinyls, blue wing, chrome five-spokes and blue underglow. A tribute to the most famous R34 street racer of the early 2000s.' },
  c8: { name: "Rena's Corvette C8 Z06", maker: 'Chevrolet', body: 'c8', glb: 'c8', snd: 'viceroy', top: 325, t100: 3.3, hand: 0.9, mass: 1560, price: 0, cls: 'S', turbo: false, color: 0x0c0c0e, noSale: true, desc: 'Flat-plane V8 behind your head. Rena never let anyone else drive it. Now it is yours.' },
};
// police & civilian
export const NPC = {
  cruiser: { name: 'Ford Crown Victoria Police Interceptor', glb: 'cop_crownvic', body: 'crownvic', snd: 'cop', top: 210, t100: 7.2, hand: 0.68, mass: 1880, cop: true },
  interceptor: { name: 'Dodge Charger Pursuit', glb: 'cop_charger', body: 'charger', snd: 'cop', top: 250, t100: 5.6, hand: 0.74, mass: 1850, cop: true },
  rhino: { name: 'Chevrolet Tahoe PPV', glb: 'cop_tahoe', body: 'tahoe', snd: 'stallion', top: 220, t100: 6.8, hand: 0.6, mass: 2600, cop: true },
  undercover: { name: 'Dodge Charger (unmarked)', glb: 'charger_unmarked', body: 'charger', snd: 'cop', top: 280, t100: 4.8, hand: 0.8, mass: 1800, cop: true, unmarked: true, color: 0x2a2c30 },
  federal: { name: 'Chevrolet Corvette Z06 Pursuit', glb: 'cop_z06', body: 'z06', snd: 'viceroy', top: 318, t100: 3.9, hand: 0.82, mass: 1420, cop: true },
  rena: { name: 'Chevrolet Corvette C8 Z06', glb: 'c8', body: 'c8', snd: 'viceroy', top: 318, t100: 3.4, hand: 0.9, mass: 1560, color: 0x0c0c0e, ally: true },
  sedan: { name: 'Toyota Camry', body: 'camry', snd: 'traffic', top: 200, t100: 8.5, hand: 0.6, mass: 1500 },
  hatch: { name: 'Honda Civic', body: 'civic', snd: 'traffic', top: 200, t100: 9, hand: 0.65, mass: 1250 },
  van: { name: 'Ford Transit', body: 'transit', snd: 'traffic', top: 155, t100: 13, hand: 0.5, mass: 2300 },
  pickup: { name: 'Ford F-150', body: 'f150', snd: 'stallion', top: 180, t100: 8, hand: 0.55, mass: 2200 },
  suvc: { name: 'Chevrolet Tahoe', body: 'tahoe', snd: 'traffic', top: 185, t100: 9, hand: 0.55, mass: 2400 },
  taxi: { name: 'Ford Crown Victoria Taxi', glb: 'taxi', body: 'crownvic', snd: 'traffic', top: 190, t100: 9, hand: 0.6, mass: 1800, taxi: true },
};
export const OLD_IDS = { kitsune: 'rx7', haru: 's2000', stallion: 'mustang', kaizen: 'skyline', sprite: 'elise', ostwind: 'm3gtr', viceroy: 'z06', falke: 'gt2', serpent: 'viper', ring: 'r8', taurino: 'murcielago' };
export const UPGRADES = {
  engine: { name: 'Engine', tiers: [6000, 14000, 26000], fx: (s, t) => { s.top *= 1 + 0.035 * t; s.acc *= 1 + 0.05 * t; } },
  drivetrain: { name: 'Drivetrain', tiers: [4000, 9000, 17000], fx: (s, t) => { s.acc *= 1 + 0.06 * t; } },
  tires: { name: 'Tires', tiers: [3000, 7000, 13000], fx: (s, t) => { s.grip *= 1 + 0.07 * t; } },
  suspension: { name: 'Suspension', tiers: [3500, 8000, 15000], fx: (s, t) => { s.steer *= 1 + 0.05 * t; s.grip *= 1 + 0.03 * t; } },
  nitrous: { name: 'Nitrous', tiers: [5000, 11000, 20000], fx: (s, t) => { s.nos *= 1 + 0.18 * t; } },
  brakes: { name: 'Brakes', tiers: [2500, 6000, 11000], fx: (s, t) => { s.brake *= 1 + 0.1 * t; } },
};
export const PAINTS = [0xe8e6e0, 0x101114, 0x8c9096, 0xc8202a, 0xe86a1a, 0xf2c418, 0x7ac943, 0x1f8a5a, 0x1aa6c9, 0x1c3f8c, 0x5a2a8c, 0xd94f9a, 0x6a4a2a, 0xb8a06a, 0x3a4a3a, 0x2a2c30];

export function buildSpec(def, up = {}) {
  const top = def.top / 3.6;
  const s = { top, acc: 27.8 / (def.t100 * 0.72), grip: 6.5 + def.hand * 5, steer: 1.45 + def.hand * 0.75, brake: 15, nos: 1, mass: def.mass, turbo: !!def.turbo, snd: def.snd, body: def.body };
  for (const k in up) if (UPGRADES[k] && up[k]) UPGRADES[k].fx(s, up[k]);
  s.gears = [0.24, 0.38, 0.52, 0.67, 0.83, 1.0].map(f => f * s.top * 1.02);
  return s;
}
export function setEnv(e) { setModelEnv(e); }
export function buildCarMesh(key, opt = {}) { const g = opt.glb || key; if (ASSETS.cars[g]) return buildGlbCar(g, modelInfo(key), CARS[key] && opt.factory == null ? { ...opt, factory: CARS[key].color } : opt); return buildModel(key, opt); }

// ---------- physics ----------
export class Vehicle {
  constructor(def, opts = {}) {
    this.def = def; this.up = opts.up || {}; this.spec = buildSpec(def, this.up); this.kind = opts.kind || 'traffic';
    this.b = BODIES[def.body];
    this.meshOpts = opts;
    this.mesh = buildCarMesh(def.body, { glb: def.glb, tint: !(def.cop || def.taxi || def.ally), color: opts.color ?? def.color ?? 0x888888, fancy: opts.fancy, police: def.cop, unmarked: def.unmarked, kit: opts.kit, spoiler: opts.spoiler, rimColor: opts.rimColor, roofColor: opts.roofColor ?? (def.cop && !def.unmarked && def.body !== 'z06' ? 0xf2f2ee : undefined), underglow: opts.underglow, taxi: def.taxi , look: opts.look});
    this.x = opts.x || 0; this.z = opts.z || 0; this.yaw = opts.yaw || 0; this.vx = 0; this.vz = 0; this.w = 0; this.steerS = 0;
    this.rpm = 0.1; this.gear = 1; this.shiftT = 0; this.nitro = 1; this.nitroOn = false; this.damage = 0; this.popped = false; this.disabled = false;
    this.input = { thr: 0, brk: 0, steer: 0, hb: 0, nos: 0 }; this.slip = 0; this.speed = 0; this.vF = 0; this.vR = 0; this.wheelRot = 0; this.lastHit = 0; this.lightT = Math.random() * 10; this.siren = false; this.onGrass = false; this.bounce = 0; this.roll = 0; this.pitch = 0; this.y = 0; this.vy = 0; this.air = false; this.airPitch = 0; this.airT = 0;
    this.circR = this.b.W * 0.5; this.circOff = [-this.b.L * 0.3, 0, this.b.L * 0.3];
    this.mass = def.mass;
    this.sync();
  }
  setUpgrades(up) { this.up = up; this.spec = buildSpec(this.def, up); }
  get fx() { return Math.sin(this.yaw); } get fz() { return Math.cos(this.yaw); }
  launch(vy, pitch) { this.air = true; this.vy = vy; this.y = Math.max(this.y, 0.05); this.airPitch = pitch; this.airT = 0; }
  update(dt, world) {
    if (this.air) { // ballistic flight: no grip, no steering, keep momentum
      this.airT += dt; this.vy -= 9.81 * 1.35 * dt; this.y += this.vy * dt; this.x += this.vx * dt; this.z += this.vz * dt; this.yaw += this.w * 0.35 * dt;
      this.airPitch += ((-this.vy * 0.025) - this.airPitch) * Math.min(1, dt * 2.5); this.wheelRot += this.vF * dt / this.b.wr;
      if (this.rpm < 0.95 && this.input.thr > 0) this.rpm = Math.min(1, this.rpm + dt * 2);
      if (this.y <= 0) { this.y = 0; this.air = false; const imp = -this.vy; this.vy = 0; this.airPitch = 0; this.bounce = Math.min(1, imp / 12); this.pitch = 0.06 * this.bounce; this.onLand && this.onLand(imp, this.airT); }
      this.speed = Math.hypot(this.vx, this.vz); this.slip = 0; return;
    }
    const s = this.spec, inp = this.disabled ? { thr: 0, brk: 0.4, steer: 0, hb: 0, nos: 0 } : this.input;
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw), rx = -Math.cos(this.yaw), rz = Math.sin(this.yaw);
    let vF = this.vx * fx + this.vz * fz, vR = this.vx * rx + this.vz * rz;
    const grass = world && !world.onRoad(this.x, this.z) && this.onGrassCheck(world);
    this.onGrass = grass;
    // nitrous
    this.nitroOn = inp.nos > 0 && this.nitro > 0 && vF > 3 && inp.thr > 0;
    if (this.nitroOn) this.nitro = Math.max(0, this.nitro - dt * 0.16 / s.nos);
    const wear = Math.max(0, Math.min(1, (this.damage - 35) / 65)); // damaged cars lose top speed
    let vmax = s.top * (this.nitroOn ? 1.12 : 1) * (this.popped ? 0.5 : 1) * (grass ? 0.75 : 1) * (1 - 0.4 * wear);
    if (this.shiftT > 0) this.shiftT -= dt;
    let a = 0;
    if (inp.thr > 0 && this.shiftT <= 0) { const r = Math.max(0, Math.min(1.2, vF / vmax)); a += inp.thr * s.acc * (1 - Math.pow(r, 2.4)) * (this.nitroOn ? 1.55 * s.nos : 1) * (this.gear === 1 ? 1.1 : 1); if (vF < 0) a += inp.thr * s.brake * 0.6; }
    if (inp.brk > 0) { if (vF > 0.6) a -= inp.brk * s.brake; else if (inp.thr <= 0) a -= inp.brk * 7 * (vF > -11 ? 1 : 0); }
    if (inp.hb > 0) a -= Math.sign(vF) * 5 * inp.hb;
    a -= Math.sign(vF) * (0.35 + 0.00025 * vF * vF) * (inp.thr > 0 ? 0 : 1) + (grass ? Math.sign(vF) * 2.5 : 0);
    const nvF = vF + a * dt; vF = (Math.sign(nvF) !== Math.sign(vF) && inp.thr <= 0 && Math.abs(vF) < 1.5 && inp.brk <= 0) ? 0 : nvF;
    if (vF > vmax * 1.02) vF -= (vF - vmax) * Math.min(1, dt * 1.5);
    // lateral grip
    const slide = Math.abs(vR) > 3.2;
    let gk = s.grip * (inp.hb > 0 ? 0.14 : 1) * (this.popped ? 0.4 : 1) * (grass ? 0.55 : 1) * (slide ? 0.62 : 1);
    if (world && world.wet) gk *= 1 - 0.2 * world.wet; // wet roads
    vR *= Math.exp(-gk * dt);
    // steering
    const sp = Math.abs(vF);
    const sMax = 1 - 0.68 * Math.min(1, sp / 70);
    const target = inp.steer * sMax;
    this.steerS += (target - this.steerS) * Math.min(1, dt * (Math.abs(target) > Math.abs(this.steerS) ? 7 : 10));
    let wT = -this.steerS * s.steer * Math.min(1, sp / 7) * Math.sign(vF || 1) * (this.popped ? 0.7 + 0.3 * Math.sin(performance.now() / 90) : 1);
    if (inp.hb > 0 && sp > 5) wT *= 1.55;
    if (slide) wT += -Math.sign(vR) * 0.0 + (-vR * 0.02);
    this.w += (wT - this.w) * Math.min(1, dt * (inp.hb > 0 ? 3.5 : 7));
    this.yaw += this.w * dt;
    const nfx = Math.sin(this.yaw), nfz = Math.cos(this.yaw), nrx = -Math.cos(this.yaw), nrz = Math.sin(this.yaw);
    this.vx = nfx * vF + nrx * vR; this.vz = nfz * vF + nrz * vR;
    this.x += this.vx * dt; this.z += this.vz * dt;
    this.vF = vF; this.vR = vR; this.speed = Math.hypot(this.vx, this.vz); this.slip = Math.abs(vR) + (inp.thr > 0.5 && sp < 9 && this.gear === 1 && s.acc > 7 ? 4 : 0) + (inp.brk > 0 && vF > 12 ? 2 : 0);
    // gears / rpm
    const g = s.gears; const gi = this.gear - 1;
    if (vF > g[gi] * 0.97 && this.gear < 6 && this.shiftT <= 0) { this.gear++; this.shiftT = 0.22; this.onShift && this.onShift(1); }
    else if (this.gear > 1 && vF < (gi > 0 ? g[gi - 1] * 0.72 : 0)) { this.gear--; this.onShift && this.onShift(-1); }
    const lo = this.gear > 1 ? g[this.gear - 2] * 0.62 : 0, hi = g[this.gear - 1];
    let rt = Math.max(0, Math.min(1.04, (Math.abs(vF) - lo) / (hi - lo)));
    if (this.gear === 1) rt = Math.abs(vF) / hi;
    rt = 0.08 + rt * 0.92;
    if (inp.thr > 0 && (sp < 6 || this.slip > 5)) rt = Math.max(rt, Math.min(1, 0.35 + inp.thr * 0.5 + this.slip * 0.02));
    if (this.shiftT > 0) rt *= 0.8;
    if (inp.thr <= 0 && sp < 1) rt = 0.06;
    this.rpm += (rt - this.rpm) * Math.min(1, dt * (rt > this.rpm ? 9 : 5));
    this.wheelRot += vF * dt / this.b.wr;
    // body motion (visual pitch/roll)
    this.pitch += ((-a * 0.004) - this.pitch) * Math.min(1, dt * 6);
    this.roll += ((this.w * sp * 0.0018) - this.roll) * Math.min(1, dt * 6);
    if (this.lastHit > 0) this.lastHit -= dt;
  }
  onGrassCheck(world) { const bi = Math.floor((this.x + 900) / 150), bj = Math.floor((this.z + 900) / 150); const b = world.blocks[bi * 12 + bj]; return b && b.type === 'park' && this.x > b.ix0 && this.x < b.ix1 && this.z > b.iz0 && this.z < b.iz1 && Math.abs(this.x - (b.ix0 + b.ix1) / 2) > 4 && Math.abs(this.z - (b.iz0 + b.iz1) / 2) > 4; }
  sync(dt = 0.016, night = 0) {
    const m = this.mesh; m.group.position.set(this.x, this.y, this.z); m.group.rotation.y = this.yaw;
    m.root.rotation.x = this.pitch + this.airPitch; m.root.rotation.z = this.roll; m.root.position.y = this.disabled ? -0.05 : 0;
    for (const w of m.wheels) { w.spin.rotation.x = this.wheelRot; if (w.front) w.pivot.rotation.y = -this.steerS * 0.5; }
    const brake = this.input.brk > 0 && this.vF > 0.5;
    if (m.glb) { m.tailMat.emissiveIntensity = brake ? 3 : night * 1.4; m.headMat.emissiveIntensity = this.disabled ? 0 : night * 3; }
    else { m.tailMat.emissiveIntensity = brake ? 2.6 : (0.35 + night * 0.9); m.headMat.emissiveIntensity = this.disabled ? 0 : 0.5 + night * 2.5; }
    if (m.bar) { this.lightT += dt; const on = this.siren && !this.disabled; const ph = (this.lightT * 7.5) % 2; m.bar.userData.red.emissiveIntensity = on ? (ph < 1 ? 6 : 0.2) : 0; m.bar.userData.blue.emissiveIntensity = on ? (ph >= 1 ? 6 : 0.2) : 0; }
    for (const f of m.flames) { f.visible = this.nitroOn; if (this.nitroOn) { f.scale.set(1, 0.7 + Math.random() * 0.6, 1); } }
  }
  reset(x, z, yaw) { this.x = x; this.z = z; this.yaw = yaw; this.vx = this.vz = this.w = 0; this.rpm = 0.1; this.gear = 1; }
}

// ---------- collisions ----------
export function collideStatic(v, world, onHit) {
  const cx = Math.sin(v.yaw), cz = Math.cos(v.yaw);
  for (const off of v.circOff) {
    const px = v.x + cx * off, pz = v.z + cz * off, r = v.circR;
    const h = world.near(px, pz); if (!h) continue;
    for (const R of h.r) {
      const qx = Math.max(R.x0, Math.min(px, R.x1)), qz = Math.max(R.z0, Math.min(pz, R.z1));
      let dx = px - qx, dz = pz - qz, d = Math.hypot(dx, dz);
      if (d >= r) continue;
      let nx, nz, pen;
      if (d < 1e-4) { // center inside: push along smallest axis
        const l = px - R.x0, rr = R.x1 - px, t = pz - R.z0, bb = R.z1 - pz, m = Math.min(l, rr, t, bb);
        if (m === l) { nx = -1; nz = 0; } else if (m === rr) { nx = 1; nz = 0; } else if (m === t) { nx = 0; nz = -1; } else { nx = 0; nz = 1; } pen = m + r;
      } else { nx = dx / d; nz = dz / d; pen = r - d; }
      resolve(v, nx, nz, pen, off, onHit, R.tag);
    }
    for (const C of h.c) {
      if (!C.on || C.r < 0.05) continue;
      const dx = px - C.x, dz = pz - C.z, d = Math.hypot(dx, dz), rr = r + C.r; if (d >= rr || d < 1e-4) continue;
      if (C.tag === 'breaker') { onHit && onHit(v, 0, 'breaker', C); continue; }
      resolve(v, dx / d, dz / d, rr - d, off, onHit, C.tag);
    }
  }
}
function resolve(v, nx, nz, pen, off, onHit, tag) {
  v.x += nx * pen; v.z += nz * pen;
  const vn = v.vx * nx + v.vz * nz;
  if (vn < 0) {
    const e = 0.25; v.vx -= (1 + e) * vn * nx; v.vz -= (1 + e) * vn * nz;
    const tx = -nz, tz = nx, vt = v.vx * tx + v.vz * tz; const fr = Math.min(1, -vn * 0.02);
    v.vx -= tx * vt * fr; v.vz -= tz * vt * fr;
    // yaw kick: hitting with nose/tail rotates car
    const fx = Math.sin(v.yaw), fz = Math.cos(v.yaw); const side = (fx * nz - fz * nx);
    v.w += side * off * (-vn) * 0.05;
    onHit && onHit(v, -vn, tag, null, v.x - nx * v.circR + Math.sin(v.yaw) * off, v.z - nz * v.circR + Math.cos(v.yaw) * off, nx, nz);
  }
}
export function collideCars(list, onHit) {
  const n = list.length;
  for (let i = 0; i < n; i++) {
    const a = list[i]; if (a.hidden) continue;
    for (let j = i + 1; j < n; j++) {
      const b = list[j]; if (b.hidden) continue; const dx0 = b.x - a.x, dz0 = b.z - a.z; if (dx0 * dx0 + dz0 * dz0 > 64) continue;
      const afx = Math.sin(a.yaw), afz = Math.cos(a.yaw), bfx = Math.sin(b.yaw), bfz = Math.cos(b.yaw);
      let best = null;
      for (const oa of a.circOff) for (const ob of b.circOff) {
        const ax = a.x + afx * oa, az = a.z + afz * oa, bx = b.x + bfx * ob, bz = b.z + bfz * ob;
        const dx = bx - ax, dz = bz - az, d = Math.hypot(dx, dz), rr = a.circR + b.circR;
        if (d < rr && d > 1e-4 && (!best || rr - d > best.pen)) best = { nx: dx / d, nz: dz / d, pen: rr - d, oa, ob };
      }
      if (!best) continue;
      const ma = a.parked ? a.mass * 3 : a.mass, mb = b.parked ? b.mass * 3 : b.mass, tot = ma + mb;
      a.x -= best.nx * best.pen * mb / tot; a.z -= best.nz * best.pen * mb / tot; b.x += best.nx * best.pen * ma / tot; b.z += best.nz * best.pen * ma / tot;
      const rvx = b.vx - a.vx, rvz = b.vz - a.vz, vn = rvx * best.nx + rvz * best.nz;
      if (vn < 0) {
        const e = 0.3, jimp = -(1 + e) * vn / (1 / ma + 1 / mb);
        a.vx -= jimp * best.nx / ma; a.vz -= jimp * best.nz / ma; b.vx += jimp * best.nx / mb; b.vz += jimp * best.nz / mb;
        a.w += (afx * best.nz - afz * best.nx) * best.oa * jimp / ma * 0.06; b.w -= (bfx * best.nz - bfz * best.nx) * best.ob * jimp / mb * 0.06;
        onHit && onHit(a, b, -vn, best);
      }
    }
  }
}
