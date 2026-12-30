// Puts a car together: shapes from models.js, materials, wheels, lights, the shadow layer and the nitro flame.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { pbr } from './materials.js';
import { carPaint } from './shine.js';
import { glowMaterial, glowPoints, mood } from './night.js';
import { model, wheel, AXLE, R, lift } from './models.js';
export { lift };
const shared = {};
// One flat layer per car: soft shadow, darker spots under the tyres, and coloured light from under the car. No shadow maps.
const vivid = (c) => { const k = new THREE.Color(c), h = {}; k.getHSL(h); return k.setHSL(h.h, h.s < 0.2 ? 0.7 : 1, 0.5); };
const shadowMaterial = (color) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  uniforms: { tint: { value: vivid(color) }, power: { value: 0.75 } },
  vertexShader: 'varying vec2 p; void main(){ p=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `varying vec2 p; uniform vec3 tint; uniform float power; void main(){
    vec2 q=abs(p)-vec2(.62,1.85); float d=length(max(q,0.))+min(max(q.x,q.y),0.); float body=1.-smoothstep(-.35,.72,d);
    vec2 t=(vec2(abs(p.x),abs(p.y))-vec2(.85,1.36))/vec2(.24,.34); float tyre=exp(-dot(t,t)*1.1), dark=1.-(1.-body*.86)*(1.-tyre*.9);
    float edge=smoothstep(1.75,.9,d), glow=(exp(-pow((d-.30)/.34,2.))*.75+exp(-max(d,0.)*2.2)*.30)*edge*(1.-tyre*.75); // brightest just outside the sills
    gl_FragColor=vec4(tint*glow*power,dark); }` });
// Nitro flame: white-hot in the middle, blue to violet and orange at the edge. Brightness is HDR, so it feeds the bloom.
const flameTime = { value: 0 };
const flameMaterial = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: flameTime, k: { value: 0 } },
  vertexShader: `uniform float t, k; varying vec2 q; void main(){ q=uv; float a=uv.y; vec3 p=position; float w=sin(t*47.+a*9.)*.012+sin(t*31.-a*14.)*.010; p.x+=w*a; p.y+=w*a*.7; p.z*=k*(.86+.14*sin(t*63.)); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
  fragmentShader: `uniform float t, k; varying vec2 q; void main(){ float a=q.y, r=abs(q.x-.5)*2.; // a: 0 at the pipe, 1 at the tip; r: 0 in the middle, 1 at the edge
    float w=mix(.60,.10,pow(a,.8)), core=1.-smoothstep(w*.2,w*.62,r), edge=(1.-smoothstep(w*.7,min(1.,w*1.5+.12),r))*(1.-core);
    float beat=.8+.2*sin(a*26.-t*70.); vec3 rim=mix(vec3(.10,.42,1.),mix(vec3(.55,.16,1.),vec3(1.,.36,.06),smoothstep(.45,.9,a)),smoothstep(.05,.5,a));
    gl_FragColor=vec4((vec3(1.,.97,.92)*core*5.*beat*(1.-a*.85)+rim*edge*2.4)*(1.-smoothstep(.7,1.,a))*smoothstep(0.,.25,k),1.); }` });
const flameGeo = () => mergeGeometries([0, Math.PI / 2].map((r) => new THREE.PlaneGeometry(0.34, 1.5, 6, 12).translate(0, 0.75, 0).rotateX(-Math.PI / 2).rotateZ(r))); // two crossed sheets, tip pointing back

// maker's badges that are pictures (webp inside the car file)
const decal = (id, src) => shared[id] ||= pbr('trim', { color: 0xffffff, roughness: 0.3, map: Object.assign(new THREE.TextureLoader().load(src), { colorSpace: THREE.SRGBColorSpace, flipY: false, anisotropy: 4 }), alphaTest: 0.4, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });

export function makeCarMesh(color, variant = 'corolla') {
  if (!shared.glass) Object.assign(shared, {
    glass: pbr('glass', { color: 0x141c22, side: THREE.DoubleSide }), gloss: pbr('trim', { color: 0x0b0c0e, roughness: 0.2, side: THREE.DoubleSide }), soft: pbr('cloth', { color: 0x1d1f21 }), dark: pbr('alloy', { color: 0x26282b, metalness: 0.8, roughness: 0.34, side: THREE.DoubleSide }), lens: pbr('glass', { color: 0x1a1e22, roughness: 0.08 }), clear: pbr('glass', { color: 0xb9c2c8, roughness: 0.1, metalness: 0.4 }), red: pbr('glass', { color: 0x3a0508, roughness: 0.1 }), amber: pbr('lamp', { color: 0xe07a10 }), trim: pbr('trim', { color: 0x0c0d0f, side: THREE.DoubleSide }), carbon: pbr('carbon', { color: 0x17191c }), leather: pbr('leather', { color: 0x2a2523 }), chrome: pbr('chrome', { color: 0xdfe3e6 }),
    stripe: carPaint({ color: 0xf3f1ea, metalness: 0.1 }), drl: pbr('lamp', { color: 0xffffff, emissive: 0xf2f7ff, emissiveIntensity: 3.2 }), head: pbr('lamp', { color: 0xffffff, emissive: 0xfff6e4, emissiveIntensity: 7 }), reverse: pbr('lamp', { color: 0xe8e8e8 }), reflector: pbr('lamp', { color: 0x8c0a10 }),
    rubber: pbr('rubber', { color: 0x141415 }), alloy: pbr('alloy', { color: 0xc3c8cd, side: THREE.DoubleSide }), disc: pbr('brakeDisc', { color: 0x9a9d9f }), badge: pbr('chrome', { color: 0xf0f2f4, metalness: 0.55, roughness: 0.22, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), badgeDark: pbr('trim', { color: 0x0b0c0e, roughness: 0.2, side: THREE.DoubleSide }), badgeRed: pbr('trim', { color: 0xb00c18, roughness: 0.25, side: THREE.DoubleSide }), caliper: pbr('paint', { color: 0xf2b705, metalness: 0.2 }), wheels: {},
  });
  const M = model(variant), g = new THREE.Group(), body = new THREE.Group(), tail = pbr('lamp', { color: 0x7a0509, emissive: 0xff0018, emissiveIntensity: 0.42 }), paint = carPaint({ color }); g.add(body);
  for (const [k, geo] of Object.entries(M.geo)) { const m = new THREE.Mesh(geo, k === 'paint' ? paint : k === 'tail' ? tail : M.decals?.[k] ? decal(variant + k, M.decals[k]) : shared[k.replace(/^badge\d/, 'badge')]); m.name = k; body.add(m); }
  const W = (shared.wheels[M.wheel[0]] ||= wheel(M.wheel[0])), wheels = [];
  for (const [x, z] of [[-1, AXLE], [1, AXLE], [-1, -AXLE], [1, -AXLE]]) {
    const piv = new THREE.Group(), spin = new THREE.Group(); const r = z > 0 ? M.rf ?? M.r : M.r; piv.position.set(x * M.track, R * r, z); piv.scale.setScalar(r); piv.add(spin); g.add(piv); spin.scale.x = 1; const face = new THREE.Group(); if (x < 0) face.rotation.y = Math.PI; spin.add(face);
    for (const [k, geo] of Object.entries(W)) { const m = new THREE.Mesh(geo, shared[k === 'alloy' ? M.wheel[1] : k === 'rim' ? (M.wheel[1] === 'dark' && M.wheel[0] !== 'star' ? 'dark' : 'chrome') : k]); face.add(m); }
    const cal = new THREE.Mesh(shared.cal ||= new THREE.TorusGeometry(0.155, 0.032, 8, 12, 1.1).rotateY(Math.PI / 2), shared[M.caliper]); cal.position.x = x * 0.02; cal.rotation.x = z > 0 ? 2.6 : -0.6; piv.add(cal);
    wheels.push({ piv, spin, front: z > 0 });
  }
  const shade = new THREE.Mesh(shared.quad ||= new THREE.PlaneGeometry(5, 7.6).rotateX(-Math.PI / 2), shadowMaterial(color)); shade.position.y = 0.03; shade.layers.set(1); shade.renderOrder = 1; g.add(shade);
  const flames = [-0.36, 0.36].map((x) => { const f = new THREE.Mesh(shared.flame ||= flameGeo(), flameMaterial()); f.position.set(Math.sign(x) * M.pipe[0], M.pipe[1], (M.back ?? -2.27) - 0.08); f.visible = false; body.add(f); return f; });
  const halo = glowMaterial(); body.add(glowPoints([-1, 1].flatMap((s) => [[s * M.lamp[0], M.lamp[1], M.lamp[2] + 0.06, 0xfff0d8, 1.15, 0, 0, 1], [s * M.tail[0], M.tail[1], (M.back ?? -2.27) - 0.09, 0xff0a10, 0.62, 0, 0, -1]]), halo));
  g.userData = { paint, halo, body, wheels, tail, flames, roll: 0, pitch: 0, last: 0, r: R * M.r, shade };
  return g;
}
export function paintCar(g, color, k = 1) { const p = g.userData.paint.color; p.lerp(color, k); if (k === 1) g.userData.shade.material.uniforms.tint.value.copy(vivid(color.getHex())); }
export function dropCarMesh(g) { const own = new Set(Object.values(shared)); g.traverse((o) => { if (o.material && !own.has(o.material)) o.material.dispose(); }); g.removeFromParent(); }

export function poseCar(g, c, dt) {
  const u = g.userData;
  g.position.set(c.x, c.y, c.z);
  g.rotation.set(-Math.atan(c.slope) * Math.cos(c.h - c.trackH), c.h, 0, 'YXZ');
  const acc = dt > 0 ? (c.speed - u.last) / dt : 0; u.last = c.speed;
  const e = 1 - Math.exp(-dt * 7);
  u.roll += (Math.max(-0.07, Math.min(0.07, c.w * c.speed * 0.0026)) - u.roll) * e;
  u.pitch += (Math.max(-0.035, Math.min(0.035, -acc * 0.0014)) - u.pitch) * e;
  u.body.rotation.set(u.pitch, 0, -u.roll);
  for (const w of u.wheels) { w.spin.rotation.x += (c.speed * dt) / u.r; if (w.front) w.piv.rotation.y = -c.steer * 0.38 / (1 + Math.abs(c.speed) * 0.018) + (c.drift ? c.slip * -0.6 : 0); }
  u.tail.emissiveIntensity = c.brake > 0 ? 0.95 : 0.42;
  const N = mood.night.value; u.halo.uniforms.power.value.set(0.12 + 0.78 * N, (c.brake > 0 ? 0.8 : 0.35) * (0.4 + 0.6 * N)); u.shade.material.uniforms.power.value = 0.75 * N;
  flameTime.value += dt / 6; u.burn = (u.burn || 0) + ((c.boosting ? 1 : 0) - (u.burn || 0)) * (1 - Math.exp(-dt * (c.boosting ? 16 : 9)));
  for (const f of u.flames) { f.visible = u.burn > 0.03; f.material.uniforms.k.value = u.burn; }
}
