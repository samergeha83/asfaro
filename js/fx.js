// Smoke, dust, sparks and tyre marks. Tyre smoke, road dust and wall dust are filmed puffs: img/smoke.webp holds three simulations side by side, 6 x 6 frames each.
import * as THREE from 'three';
export class Effects {
  constructor(scene) {
    const N = this.N = 900; this.p = []; this.k = 0;
    const g = this.g = new THREE.BufferGeometry(); this.pos = new Float32Array(N * 3); this.col = new Float32Array(N * 4); this.size = new Float32Array(N); this.film = new Float32Array(N * 3).fill(-1);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('rgba', new THREE.BufferAttribute(this.col, 4)); g.setAttribute('size', new THREE.BufferAttribute(this.size, 1)); g.setAttribute('film', new THREE.BufferAttribute(this.film, 3));
    const tex = this.tex = new THREE.TextureLoader().load('./img/smoke.webp'); tex.flipY = false; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
    this.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { px: { value: 600 }, sheet: { value: tex } }, // film: which puff (-1 = plain dot), age 0 to 1, mirrored or not
      vertexShader: 'attribute vec4 rgba; attribute float size; attribute vec3 film; uniform float px; varying vec4 c; varying vec3 f; void main(){ c=rgba; f=film; vec4 m=modelViewMatrix*vec4(position,1.); if(film.x>=0.) m.y+=size*(film.x>1.5?.18:.42); gl_Position=projectionMatrix*m; gl_PointSize=min(film.x<0.?220.:420.,size*px/max(1.,-m.z)); }',
      fragmentShader: `varying vec4 c; varying vec3 f; uniform sampler2D sheet;
        vec4 tile(vec2 p,float n){ return texture2D(sheet,vec2((floor(f.x+.5)+(mod(n,6.)+p.x)/6.)/3.,(floor(n/6.)+p.y)/6.)); }
        void main(){
          if(f.x<-.5){ float r=length(gl_PointCoord-.5)*2.; float a=c.a*smoothstep(1.,.15,r); if(a<.01) discard; gl_FragColor=vec4(c.rgb*c.rgb,a); return; }
          vec2 p=gl_PointCoord; if(f.z>.5) p.x=1.-p.x; p=clamp(p,.01,.99);
          float n=clamp(f.y,0.,1.)*34.99, k=floor(n); vec4 s=mix(tile(p,k),tile(p,k+1.),n-k);
          float a=c.a*s.a; if(a<.01) discard;
          float lit=.42+s.r*.75+(f.z>.5?s.b:s.g)*.4; // lit from above and from one side
          gl_FragColor=vec4(c.rgb*c.rgb*lit,a); }` });
    const pts = new THREE.Points(g, this.mat); pts.frustumCulled = false; pts.layers.set(1); pts.renderOrder = 4; scene.add(pts);
    for (let i = 0; i < N; i++) this.p.push({ l: 0 });
    const M = this.M = 900; this.mk = 0; this.mg = new THREE.BufferGeometry(); this.mp = new Float32Array(M * 18); this.mg.setAttribute('position', new THREE.BufferAttribute(this.mp, 3));
    this.marks = new THREE.Mesh(this.mg, new THREE.MeshBasicMaterial({ color: 0x0c0b0c, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 })); this.marks.frustumCulled = false; this.marks.layers.set(1); scene.add(this.marks);
    this.trail = new Map(); this.wet = true; this.bright = 1; this.rate = matchMedia('(pointer: coarse)').matches ? 0.6 : 1; // bright: smoke is lit by the day
  }
  add(x, y, z, vx, vy, vz, life, size, grow, r, g, b, a, grav = 0) { const q = r > 1 ? 1 : this.bright; Object.assign(this.p[this.k++ % this.N], { x, y, z, vx, vy, vz, l: life, L: life, size, grow, r: r * q, g: g * q, b: b * q, a, grav, film: -1 }); }
  puff(film, x, y, z, vx, vy, vz, life, size, grow, r, g, b, a) { const q = this.bright === 1 ? 1.9 : 1; /* street lamps light it at night */ this.add(x, y, z, vx, vy, vz, life, size, grow, r * q, g * q, b * q, a); Object.assign(this.p[(this.k - 1) % this.N], { film, flip: Math.random() < 0.5 ? 1 : 0 }); }
  car(c, hw, dt, near = true) {
    const fx = Math.sin(c.h), fz = Math.cos(c.h), off = Math.abs(c.d) > hw + 0.4 && Math.abs(c.speed) > 8, skid = (c.drift && Math.abs(c.slip) > 0.1) || (c.brake > 0.5 && c.speed > 30);
    for (const s of [-1, 1]) {
      const x = c.x - fx * 1.36 - fz * 0.88 * s, z = c.z - fz * 1.36 + fx * 0.88 * s, key = c.name + s, y = c.y + 0.03;
      if (skid && !off) {
        const t = this.trail.get(key), now = [x - fz * 0.13, y, z + fx * 0.13, x + fz * 0.13, y, z - fx * 0.13];
        if (!t) this.trail.set(key, now);
        else if (Math.hypot(t[0] - now[0], t[2] - now[2]) > 0.7) { this.mp.set([t[0], t[1], t[2], t[3], t[4], t[5], now[0], now[1], now[2], t[3], t[4], t[5], now[3], now[4], now[5], now[0], now[1], now[2]], (this.mk++ % this.M) * 18); this.mg.attributes.position.needsUpdate = true; this.trail.set(key, now); }
      } else this.trail.delete(key);
      const v = Math.abs(c.speed); // light spray of road water, thrown up and back by the rear tyres
      if (this.wet && near && !off && v > 9 && Math.random() < dt * Math.min(34, v * 0.5)) { const q = 0.5 + Math.random() * 0.5; this.add(x - fx * 0.3, y + 0.12, z - fz * 0.3, c.vx * 0.55 + (Math.random() - 0.5) * 1.8, 0.7 + v * 0.022 * q, c.vz * 0.55 + (Math.random() - 0.5) * 1.8, 0.5, 0.32, 2.6, 0.42, 0.46, 0.55, 0.15 * Math.min(1, v / 35), -3.2); }
      const w = () => Math.random() - 0.5;
      if (c.drift && skid && Math.random() < dt * 26 * this.rate) this.puff(0, x + w() * 0.3, y, z + w() * 0.3, c.vx * 0.22 + w(), 0.15, c.vz * 0.22 + w(), 1.1 + Math.random() * 0.5, 3.6 + Math.random() * 1.2, 1.2, 0.31, 0.305, 0.31, 0.58);
      if (off && Math.random() < dt * (this.wet ? 8 : 20) * this.rate) this.puff(1, x + w() * 0.3, y, z + w() * 0.3, c.vx * 0.3 + w(), 0.2, c.vz * 0.3 + w(), 1 + Math.random() * 0.4, 3.3 + Math.random() * 1.2, 1, 0.27, 0.21, 0.145, this.wet ? 0.3 : 0.62);
    }
    if (c.wall > 1.5 && near) this.puff(2, c.x + fz * -c.side, c.y + 0.1, c.z + fx * c.side, c.vx * 0.35, 0.3, c.vz * 0.35, 1.1, 4.6, 1.4, 0.27, 0.25, 0.24, Math.min(0.7, 0.25 + c.wall * 0.06));
    if (c.wall > 1.5 || c.hit > 3) for (let i = 0; i < 7; i++) this.add(c.x + fz * -c.side, c.y + 0.5, c.z + fx * c.side, c.vx * 0.6 + (Math.random() - 0.5) * 9, 2 + Math.random() * 4, c.vz * 0.6 + (Math.random() - 0.5) * 9, 0.45, 0.16, 0, 2.2, 1.6, 0.8, 1, -14);
  }
  update(dt, h) {
    this.mat.uniforms.px.value = h * 0.9;
    this.p.forEach((q, i) => {
      if (q.l > 0) { q.l -= dt; q.vy += q.grav * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.size += q.grow * dt; }
      const on = q.l > 0; this.pos.set(on ? [q.x, q.y, q.z] : [0, -99, 0], i * 3); this.col.set(on ? [q.r, q.g, q.b, q.film < 0 ? q.a * q.l / q.L : q.a] : [0, 0, 0, 0], i * 4); this.size[i] = on ? q.size : 0; this.film.set(on ? [q.film, 1 - q.l / q.L, q.flip] : [-1, 0, 0], i * 3);
    });
    for (const a of ['position', 'rgba', 'size', 'film']) this.g.attributes[a].needsUpdate = true;
  }
  clear() { this.p.forEach((q) => (q.l = 0)); this.mp.fill(0); this.mg.attributes.position.needsUpdate = true; this.trail.clear(); }
}
