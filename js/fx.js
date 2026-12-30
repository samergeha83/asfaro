// Smoke, dust, sparks and tyre marks.
import * as THREE from 'three';
export class Effects {
  constructor(scene) {
    const N = this.N = 900; this.p = []; this.k = 0;
    const g = this.g = new THREE.BufferGeometry(); this.pos = new Float32Array(N * 3); this.col = new Float32Array(N * 4); this.size = new Float32Array(N);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('rgba', new THREE.BufferAttribute(this.col, 4)); g.setAttribute('size', new THREE.BufferAttribute(this.size, 1));
    this.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { px: { value: 600 } },
      vertexShader: 'attribute vec4 rgba; attribute float size; uniform float px; varying vec4 c; void main(){ c=rgba; vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; gl_PointSize=min(220.,size*px/max(1.,-m.z)); }',
      fragmentShader: 'varying vec4 c; void main(){ float r=length(gl_PointCoord-.5)*2.; float a=c.a*smoothstep(1.,.15,r); if(a<.01) discard; gl_FragColor=vec4(c.rgb*c.rgb,a); }' });
    const pts = new THREE.Points(g, this.mat); pts.frustumCulled = false; pts.layers.set(1); pts.renderOrder = 4; scene.add(pts);
    for (let i = 0; i < N; i++) this.p.push({ l: 0 });
    const M = this.M = 900; this.mk = 0; this.mg = new THREE.BufferGeometry(); this.mp = new Float32Array(M * 18); this.mg.setAttribute('position', new THREE.BufferAttribute(this.mp, 3));
    this.marks = new THREE.Mesh(this.mg, new THREE.MeshBasicMaterial({ color: 0x0c0b0c, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 })); this.marks.frustumCulled = false; this.marks.layers.set(1); scene.add(this.marks);
    this.trail = new Map(); this.wet = true; this.bright = 1; // bright: smoke is lit by the day
  }
  add(x, y, z, vx, vy, vz, life, size, grow, r, g, b, a, grav = 0) { const q = r > 1 ? 1 : this.bright; Object.assign(this.p[this.k++ % this.N], { x, y, z, vx, vy, vz, l: life, L: life, size, grow, r: r * q, g: g * q, b: b * q, a, grav }); }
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
      if (c.drift && skid && Math.random() < dt * 45) this.add(x, y + 0.2, z, c.vx * 0.25 + Math.random() - 0.5, 0.9, c.vz * 0.25 + Math.random() - 0.5, 0.9, 0.9, 3.2, 0.27, 0.25, 0.28, 0.34);
      if (off && Math.random() < dt * 40) this.add(x, y + 0.2, z, c.vx * 0.3 + Math.random() - 0.5, 1.4, c.vz * 0.3, 0.9, 0.8, 3, 0.24, 0.18, 0.12, 0.45);
    }
    if (c.wall > 1.5 || c.hit > 3) for (let i = 0; i < 7; i++) this.add(c.x + fz * -c.side, c.y + 0.5, c.z + fx * c.side, c.vx * 0.6 + (Math.random() - 0.5) * 9, 2 + Math.random() * 4, c.vz * 0.6 + (Math.random() - 0.5) * 9, 0.45, 0.16, 0, 2.2, 1.6, 0.8, 1, -14);
  }
  update(dt, h) {
    this.mat.uniforms.px.value = h * 0.9;
    this.p.forEach((q, i) => {
      if (q.l > 0) { q.l -= dt; q.vy += q.grav * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.size += q.grow * dt; }
      const on = q.l > 0; this.pos.set(on ? [q.x, q.y, q.z] : [0, -99, 0], i * 3); this.col.set(on ? [q.r, q.g, q.b, q.a * q.l / q.L] : [0, 0, 0, 0], i * 4); this.size[i] = on ? q.size : 0;
    });
    for (const a of ['position', 'rgba', 'size']) this.g.attributes[a].needsUpdate = true;
  }
  clear() { this.p.forEach((q) => (q.l = 0)); this.mp.fill(0); this.mg.attributes.position.needsUpdate = true; this.trail.clear(); }
}
