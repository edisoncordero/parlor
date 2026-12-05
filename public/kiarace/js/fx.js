// Redline Heat — sky, lighting presets, post-processing, particles, skid marks
import * as THREE from 'three';

export const TIMES = {
  golden: { name: 'Golden Hour', sun: [0.55, 0.32, 0.45], sunCol: 0xffd29a, sunI: 3.2, hemiTop: 0xbfd0e0, hemiBot: 0x6a5a40, hemiI: 1.15, skyTop: [0.30, 0.48, 0.72], skyHor: [1.0, 0.78, 0.52], fog: 0xd9b88a, fogD: 0.0011, night: 0, grade: 0, exposure: 1.0 },
  noon: { name: 'Clear Noon', sun: [0.3, 0.85, 0.35], sunCol: 0xfff4e4, sunI: 3.4, hemiTop: 0xcfe2f5, hemiBot: 0x7a7060, hemiI: 1.3, skyTop: [0.22, 0.45, 0.85], skyHor: [0.72, 0.82, 0.92], fog: 0xb9c8d4, fogD: 0.0008, night: 0, grade: 1, exposure: 0.95 },
  overcast: { name: 'Overcast', sun: [0.2, 0.7, 0.6], sunCol: 0xd8dde0, sunI: 1.3, hemiTop: 0xc0c8cc, hemiBot: 0x5a5c58, hemiI: 1.8, skyTop: [0.5, 0.55, 0.58], skyHor: [0.72, 0.74, 0.74], fog: 0x9da3a6, fogD: 0.0018, night: 0, grade: 2, exposure: 1.05 },
  night: { name: 'Night', sun: [-0.3, 0.55, 0.5], sunCol: 0x7f9cd8, sunI: 0.35, hemiTop: 0x2a3550, hemiBot: 0x1a1612, hemiI: 0.55, skyTop: [0.01, 0.02, 0.05], skyHor: [0.08, 0.09, 0.14], fog: 0x141824, fogD: 0.0016, night: 1, grade: 3, exposure: 1.25 },
};

export function makeSky(scene) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Vector3() }, hor: { value: new THREE.Vector3() }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, sunCol: { value: new THREE.Color() }, night: { value: 0 }, time: { value: 0 } },
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); gl_Position.z=gl_Position.w; }`,
    fragmentShader: `uniform vec3 top,hor,sunDir,sunCol; uniform float night,time; varying vec3 vDir;
      float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      float n2(vec2 p){vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float fbm(vec2 p){float v=0.0,a=0.5; for(int i=0;i<5;i++){v+=a*n2(p);p*=2.03;a*=0.5;} return v;}
      void main(){ vec3 d=normalize(vDir); float y=max(d.y,0.0);
        vec3 c=mix(hor,top,pow(y,0.55)); if(d.y<0.0) c=hor*0.85;
        float s=max(dot(d,normalize(sunDir)),0.0);
        c+=sunCol*(pow(s,900.0)*18.0*(1.0-night) + pow(s,12.0)*0.35 + pow(s,3.0)*0.12*(1.0-night));
        vec2 uv=d.xz/(d.y+0.15)*1.6; float cl=smoothstep(0.52,0.85,fbm(uv+vec2(time*0.004,0.0)));
        vec3 ccol=mix(vec3(1.0,0.9,0.8)*(0.7+0.5*pow(s,4.0)), vec3(0.08,0.09,0.12), night);
        c=mix(c,ccol,cl*smoothstep(0.02,0.25,d.y)*0.75);
        if(night>0.5){ float st=step(0.9975,h(floor(d.xz/(d.y+0.3)*300.0))); c+=vec3(st)*smoothstep(0.1,0.5,d.y)*0.8; }
        gl_FragColor=vec4(c,1.0); }`
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(4000, 32, 16), mat); m.frustumCulled = false; m.renderOrder = -10; scene.add(m); return m;
}

export class Post {
  constructor(renderer) {
    this.r = renderer; this.scale = 1; this.msaa = renderer.capabilities.isWebGL2 ? 4 : 0; this.makeRT();
    this.mat = new THREE.ShaderMaterial({
      uniforms: { t: { value: this.rt.texture }, uSharp: { value: 0.25 }, uAA: { value: this.msaa ? 0 : 1 }, uPx: { value: new THREE.Vector2(1 / 1280, 1 / 720) }, uBlur: { value: 0 }, uSlow: { value: 0 }, uTime: { value: 0 }, uBloom: { value: 0.6 }, uFlash: { value: 0 }, uGrade: { value: 0 }, uExpo: { value: 1 }, uVig: { value: 1 }, uRed: { value: 0 }, uHeat: { value: 0 } },
      vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.0,1.0); }`,
      fragmentShader: `precision highp float; uniform sampler2D t; uniform vec2 uPx; uniform float uBlur,uSlow,uTime,uBloom,uFlash,uGrade,uExpo,uVig,uRed,uHeat,uSharp,uAA; varying vec2 vUv;
        vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14),0.0,1.0); }
        float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
        vec3 fxaa(vec2 uv){ const vec3 W=vec3(0.299,0.587,0.114);
          vec3 nw=texture2D(t,uv+vec2(-1.,-1.)*uPx).rgb, ne=texture2D(t,uv+vec2(1.,-1.)*uPx).rgb, sw=texture2D(t,uv+vec2(-1.,1.)*uPx).rgb, se=texture2D(t,uv+vec2(1.,1.)*uPx).rgb, m=texture2D(t,uv).rgb;
          float a=dot(min(nw,4.),W),b=dot(min(ne,4.),W),c2=dot(min(sw,4.),W),d2=dot(min(se,4.),W),e=dot(min(m,4.),W);
          float lo=min(e,min(min(a,b),min(c2,d2))), hi=max(e,max(max(a,b),max(c2,d2)));
          vec2 dir=vec2(-((a+b)-(c2+d2)),(a+c2)-(b+d2)); float red=max((a+b+c2+d2)*0.03125,1./128.);
          dir=clamp(dir/(min(abs(dir.x),abs(dir.y))+red),vec2(-8.),vec2(8.))*uPx;
          vec3 A=0.5*(texture2D(t,uv+dir*(-1./6.)).rgb+texture2D(t,uv+dir*(1./6.)).rgb);
          vec3 Bv=A*0.5+0.25*(texture2D(t,uv-dir*0.5).rgb+texture2D(t,uv+dir*0.5).rgb);
          float lb=dot(min(Bv,4.),W); return (lb<lo||lb>hi)?A:Bv; }
        void main(){ vec2 uv=vUv; vec2 c=vec2(0.5,0.52); vec2 d=uv-c; float r=length(d);
          vec3 col = uAA > 0.5 ? fxaa(uv) : texture2D(t,uv).rgb;
          // contrast-adaptive sharpening: restores detail lost to upscaling and filtering
          if (uSharp > 0.001) { vec3 n4 = texture2D(t,uv+vec2(uPx.x,0.)).rgb + texture2D(t,uv-vec2(uPx.x,0.)).rgb + texture2D(t,uv+vec2(0.,uPx.y)).rgb + texture2D(t,uv-vec2(0.,uPx.y)).rgb;
            vec3 mn = min(col, n4 * 0.25), mx = max(col, n4 * 0.25); float amp = clamp(1.0 - dot(mx - mn, vec3(0.33)) * 2.0, 0.0, 1.0);
            col = max(col + (col - n4 * 0.25) * uSharp * 2.2 * amp, 0.0); }
          if(uBlur>0.002){ vec3 acc=col; for(int i=1;i<9;i++){ float k=float(i)/9.0; acc+=texture2D(t,uv-d*uBlur*k*r*0.9).rgb; } col=acc/9.0; }
          vec3 b=textureLod(t,uv,2.0).rgb*0.45+textureLod(t,uv,4.0).rgb*0.35+textureLod(t,uv,6.0).rgb*0.2;
          col+=max(b-0.95,0.0)*uBloom*1.1;
          col*=uExpo;
          col=aces(col);
          col=pow(col,vec3(1.0/2.2));
          float l=dot(col,vec3(0.299,0.587,0.114));
          if(uGrade<0.5){ col=mix(vec3(l),col,1.16); col*=mix(vec3(0.94,1.0,1.04),vec3(1.04,1.0,0.94),smoothstep(0.1,0.8,l)); col=mix(col,col*col*(3.0-2.0*col),0.32); }
          else if(uGrade<1.5){ col=mix(vec3(l),col,1.12); col=mix(col,col*col*(3.0-2.0*col),0.3); }
          else if(uGrade<2.5){ col=mix(vec3(l),col,0.8); col*=vec3(0.97,1.0,1.03); col=mix(col,col*col*(3.0-2.0*col),0.3); }
          else { col=mix(vec3(l),col,1.05); col*=mix(vec3(0.85,0.95,1.15),vec3(1.05,0.98,0.9),smoothstep(0.2,0.9,l)); }
          // pursuit tint pulses
          col=mix(col, col*vec3(1.08,0.94,0.94), uRed*0.5*(0.5+0.5*sin(uTime*8.0)));
          // slow-mo
          float ls=dot(col,vec3(0.299,0.587,0.114)); col=mix(col, vec3(ls)*vec3(0.85,0.95,1.1)+vec3(0.0,0.02,0.05), uSlow*0.65);
          col*=1.0-uVig*smoothstep(0.45,1.0,r*1.25)*0.55;
          col+=(h(uv*vec2(1920.0,1080.0)+uTime)-0.5)*0.012;
          col=mix(col,vec3(1.0),uFlash);
          gl_FragColor=vec4(col,1.0); }`,
      depthTest: false, depthWrite: false
    });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat); this.quad.frustumCulled = false;
    this.scene = new THREE.Scene(); this.scene.add(this.quad); this.cam = new THREE.Camera();
  }
  makeRT() {
    if (this.rt) this.rt.dispose();
    this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, samples: this.msaa, depthBuffer: true });
    if (!this.msaa) this.rt.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
    if (this.mat) { this.mat.uniforms.t.value = this.rt.texture; this.mat.uniforms.uAA.value = this.msaa ? 0 : 1; }
  }
  setMSAA(n) { n = this.r.capabilities.isWebGL2 ? n : 0; if (n === this.msaa) return; this.msaa = n; const w = this.w, h = this.h; this.makeRT(); if (w) this.setSize(w, h); }
  setSize(w, h) { this.w = w; this.h = h; const W = Math.max(1, Math.floor(w * this.scale)), H = Math.max(1, Math.floor(h * this.scale)); this.rt.setSize(W, H); this.mat.uniforms.uPx.value.set(1 / W, 1 / H); this.mat.uniforms.uSharp.value = this.scale < 0.95 ? 0.42 : 0.28; }
  render(scene, camera) { this.r.setRenderTarget(this.rt); this.r.render(scene, camera); this.r.setRenderTarget(null); this.r.render(this.scene, this.cam); }
}

// ---------- particles ----------
export class Particles {
  constructor(scene, max, opts) {
    this.max = max; this.n = 0; this.list = [];
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(max * 3); this.size = new Float32Array(max); this.alpha = new Float32Array(max); this.col = new Float32Array(max * 3);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('size', new THREE.BufferAttribute(this.size, 1).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('alpha', new THREE.BufferAttribute(this.alpha, 1).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage));
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: opts.additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      uniforms: { scale: { value: 600 } },
      vertexShader: `attribute float size; attribute float alpha; attribute vec3 color; varying float vA; varying vec3 vC; uniform float scale; void main(){ vA=alpha; vC=color; vec4 mv=modelViewMatrix*vec4(position,1.0); gl_PointSize=size*scale/max(1.0,-mv.z); gl_Position=projectionMatrix*mv; }`,
      fragmentShader: opts.additive ? `varying float vA; varying vec3 vC; void main(){ vec2 p=gl_PointCoord-0.5; float d=length(p); if(d>0.5) discard; gl_FragColor=vec4(vC*vA*(1.0-d*2.0)*2.0,1.0); }`
        : `varying float vA; varying vec3 vC; void main(){ vec2 p=gl_PointCoord-0.5; float d=length(p); if(d>0.5) discard; float a=vA*smoothstep(0.5,0.1,d); gl_FragColor=vec4(vC,a); }`
    });
    this.points = new THREE.Points(g, m); this.points.frustumCulled = false; scene.add(this.points); this.g = g; this.m = m;
    this.opts = opts;
  }
  emit(x, y, z, vx, vy, vz, life, s0, s1, a0, r = 1, gC = 1, b = 1, drag = 1, grav = 0) {
    if (this.list.length >= this.max) this.list.shift();
    this.list.push({ x, y, z, vx, vy, vz, life, t: 0, s0, s1, a0, r, g: gC, b, drag, grav });
  }
  update(dt) {
    const L = this.list; let w = 0;
    for (let i = 0; i < L.length; i++) { const p = L[i]; p.t += dt; if (p.t >= p.life) continue; const k = Math.exp(-p.drag * dt); p.vx *= k; p.vz *= k; p.vy = p.vy * k - p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < 0.02 && p.grav) { p.y = 0.02; p.vy *= -0.4; } L[w++] = p; }
    L.length = w;
    for (let i = 0; i < this.max; i++) {
      if (i < L.length) { const p = L[i], f = p.t / p.life; this.pos[i * 3] = p.x; this.pos[i * 3 + 1] = p.y; this.pos[i * 3 + 2] = p.z; this.size[i] = p.s0 + (p.s1 - p.s0) * f; this.alpha[i] = p.a0 * (1 - f) * Math.min(1, p.t * 8); this.col[i * 3] = p.r; this.col[i * 3 + 1] = p.g; this.col[i * 3 + 2] = p.b; }
      else if (i < this.lastN) { this.alpha[i] = 0; this.size[i] = 0; }
    }
    this.lastN = L.length;
    for (const k of ['position', 'size', 'alpha', 'color']) this.g.attributes[k].needsUpdate = true;
    this.g.setDrawRange(0, Math.max(L.length, 1));
  }
  clear() { this.list.length = 0; }
}

export class Skids {
  constructor(scene, max = 3000) {
    this.max = max; this.i = 0; const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(max * 4 * 3); const idx = [];
    for (let q = 0; q < max; q++) { const b = q * 4; idx.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x050505, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }));
    this.mesh.frustumCulled = false; scene.add(this.mesh); this.g = g; this.last = new Map();
  }
  add(id, x, z, nx, nz, w = 0.13) {
    const l = this.last.get(id); this.last.set(id, [x, z]);
    if (!l) return; const dx = x - l[0], dz = z - l[1]; if (dx * dx + dz * dz < 0.04 || dx * dx + dz * dz > 25) return;
    const q = this.i % this.max, b = q * 12, y = 0.035;
    const P = this.pos; P[b] = l[0] + nx * w; P[b + 1] = y; P[b + 2] = l[1] + nz * w; P[b + 3] = l[0] - nx * w; P[b + 4] = y; P[b + 5] = l[1] - nz * w;
    P[b + 6] = x - nx * w; P[b + 7] = y; P[b + 8] = z - nz * w; P[b + 9] = x + nx * w; P[b + 10] = y; P[b + 11] = z + nz * w;
    this.i++; this.g.attributes.position.needsUpdate = true;
  }
  lift(id) { this.last.delete(id); }
}

// ---------- live reflections ----------
// A small cube camera follows the player's car and captures the city one face per frame; car paint and glass
// reflect real buildings, road and sky instead of a plain sky gradient.
export class ReflectionProbe {
  constructor(renderer, scene, size = 128) {
    this.r = renderer; this.scene = scene; this.face = 0; this.every = 1; this.tick = 0;
    this.rt = new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType, generateMipmaps: false });
    this.cam = new THREE.CubeCamera(0.6, 450, this.rt); this.cams = this.cam.children; scene.add(this.cam); this.cam.coordinateSystem = renderer.coordinateSystem; this.cam.updateCoordinateSystem();
    this.texture = this.rt.texture; this.ready = false;
  }
  update(pos, hide) {
    if (++this.tick < this.every) return; this.tick = 0;
    const r = this.r; this.cam.position.set(pos.x, 1.1, pos.z); this.cam.updateMatrixWorld(true);
    const prevRT = r.getRenderTarget(), prevAuto = r.shadowMap.autoUpdate, prevXR = r.xr.enabled; r.shadowMap.autoUpdate = false; r.xr.enabled = false;
    const vis = hide ? hide.visible : null; if (hide) hide.visible = false;
    // do all six faces the first time, then one per frame
    const faces = this.ready ? [this.face] : [0, 1, 2, 3, 4, 5];
    for (const f of faces) { r.setRenderTarget(this.rt, f); r.render(this.scene, this.cams[f]); }
    if (hide) hide.visible = vis; r.setRenderTarget(prevRT); r.shadowMap.autoUpdate = prevAuto; r.xr.enabled = prevXR;
    this.face = (this.face + 1) % 6; if (!this.ready || this.face === 0) { this.texture.needsPMREMUpdate = true; this.ready = true; }
  }
}
