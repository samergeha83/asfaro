// Fine surface detail: repeating noise made in code, used as a normal map (plus colour grain, spots and dust).
// It is laid on by world position, so walls of any size get the same grain, and it fades with distance so nothing shimmers.
import * as THREE from 'three';
import { patch, unpatch } from './patch.js';

const N = 512;
function lattice(seed, cells) { // tileable smooth noise: the grid wraps at the texture edge
  const g = new Float32Array(cells * cells); let s = seed;
  for (let i = 0; i < g.length; i++) { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; g[i] = ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  return (x, y) => { // x, y in 0..1
    const X = x * cells, Y = y * cells, a = Math.floor(X), b = Math.floor(Y); let u = X - a, v = Y - b; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
    const q = (i, j) => g[(j % cells) * cells + (i % cells)]; return (q(a, b) * (1 - u) + q(a + 1, b) * u) * (1 - v) + (q(a, b + 1) * (1 - u) + q(a + 1, b + 1) * u) * v;
  };
}
// Red, green = normal; blue = grain for colour; alpha = large soft spots.
function noiseTexture(height, spots, bump) {
  const h = new Float32Array(N * N), d = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) h[y * N + x] = height(x / N, y / N);
  const at = (x, y) => h[((y + N) % N) * N + ((x + N) % N)];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const nx = (at(x - 1, y) - at(x + 1, y)) * bump, ny = (at(x, y - 1) - at(x, y + 1)) * bump, l = Math.hypot(nx, ny, 1), i = (y * N + x) * 4;
    d[i] = (nx / l * 0.5 + 0.5) * 255; d[i + 1] = (ny / l * 0.5 + 0.5) * 255; d[i + 2] = Math.min(1, Math.max(0, h[y * N + x])) * 255; d[i + 3] = Math.min(1, Math.max(0, spots(x / N, y / N))) * 255;
  }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 2; t.needsUpdate = true;
  return t;
}
const fbm = (seed, cells, oct) => { const l = Array.from({ length: oct }, (_, i) => lattice(seed + i * 101, cells << i)); return (x, y) => { let a = 0.5, s = 0, n = 0; for (const f of l) { s += a * f(x, y); n += a; a *= 0.55; } return s / n; }; };
const step = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

export function asphaltNoise() { // small stones, with pits between them
  const stone = lattice(3, 128), fine = lattice(9, 256), pit = lattice(21, 64), spot = fbm(40, 5, 4);
  return noiseTexture((x, y) => step(0.25, 0.8, stone(x, y)) * 0.6 + fine(x, y) * 0.4 - step(0.72, 0.9, pit(x, y)) * 0.35, (x, y) => step(0.53, 0.7, spot(x, y)), 1.5);
}
export function wallNoise() { // plaster: soft waves plus fine sand grain
  const soft = fbm(60, 12, 4), fine = lattice(77, 256), spot = fbm(90, 4, 4);
  return noiseTexture((x, y) => soft(x, y) * 0.65 + fine(x, y) * 0.35, (x, y) => step(0.42, 0.72, spot(x, y)), 1.6);
}

export const detail = { amount: { value: 1 }, fade: { value: 1 }, speed: { value: 0 } }; // speed 0..1 softens the grain while driving fast, like motion blur; amount 0 switches the effect off; fade 0 is only for testing

const users = []; let off = false;
export const clearDetail = () => { users.length = 0; }; // a new city is being built
export function removeDetail() { // for slow computers: go back to the plain surfaces, also in the next cities
  off = true;
  for (const m of users.splice(0)) unpatch(m, 'detail');
}
/* kind: 'road' or 'wall'. tile: metres per repeat. near, far: metres over which grain fades out.
   heightAttr: geometry gives height above its own base in attribute "hgt"; otherwise world height is used for dust. */
export function addDetail(mat, tex, { kind, tile, strength, grain, spots, dust, near, far, heightAttr = false }) {
  if (off) return mat; users.push(mat);
  return patch(mat, ['detail', kind, tile, strength, grain, spots, dust, near, far, heightAttr].join(), (s) => {
    Object.assign(s.uniforms, { dtTex: { value: tex }, dtAmount: detail.amount, dtFade: detail.fade, dtSpeed: detail.speed, dtDust: { value: new THREE.Color(0xb59a74) } });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 dtP; varying vec3 dtN; varying float dtH; ${heightAttr ? 'attribute float hgt;' : ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>\ndtP=(modelMatrix*vec4(transformed,1.)).xyz; dtN=mat3(modelMatrix)*objectNormal; dtH=${heightAttr ? 'hgt' : 'dtP.y'};`);
    const f = (v) => Number(v).toFixed(4);
    const sample = kind === 'road'
      ? `vec4 t=textureGrad(dtTex,q.xz,gx.xz,gy.xz); vec3 dn=vec3(t.x*2.-1.,0.,t.y*2.-1.); float gr=t.b;`
      : `vec3 w=pow(abs(normalize(dtN)),vec3(6.)); w/=w.x+w.y+w.z;
         vec4 a=textureGrad(dtTex,q.zy,gx.zy,gy.zy), b=textureGrad(dtTex,q.xz,gx.xz,gy.xz), c=textureGrad(dtTex,q.xy,gx.xy,gy.xy);
         vec3 dn=vec3(0.,a.y*2.-1.,a.x*2.-1.)*w.x+vec3(b.x*2.-1.,0.,b.y*2.-1.)*w.y+vec3(c.x*2.-1.,c.y*2.-1.,0.)*w.z; float gr=a.b*w.x+b.b*w.y+c.b*w.z;`;
    const plane = kind === 'road' ? 'dtP.xz' : 'vec2(dtP.x+dtP.z,dtP.y)';
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D dtTex; uniform float dtAmount,dtFade,dtSpeed; uniform vec3 dtDust; varying vec3 dtP; varying vec3 dtN; varying float dtH;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      {
        float dist=length(vViewPosition), solid=${kind === 'wall' ? 'smoothstep(.45,.8,roughnessFactor)' : '1.'}; // glass panes stay smooth
        vec3 q=dtP/${f(tile)}, gx=dFdx(q), gy=dFdy(q);
        // fade by distance, and sooner where one screen pixel already covers many grains (shallow angles)
        float foot=max(dot(gx,gx),dot(gy,gy));
        float k=mix(1.,(1.-smoothstep(${f(near)},${f(far)},dist))*(1.-smoothstep(.0004,.012,foot)),dtFade)*dtAmount*solid*(1.-dtSpeed*.7);
        if(k>.003){ ${sample}
          normal=normalize(normal+(viewMatrix*vec4(dn,0.)).xyz*${f(strength)}*k);
          diffuseColor.rgb*=1.+(gr-.5)*${f(grain)}*k; }
        // big soft spots: two sizes that do not line up, so the repeat is hard to see
        vec2 big=${plane}, bx=dFdx(big), by=dFdy(big); float kb=mix(1.,1.-smoothstep(${f(far)},${f(far * (kind === 'road' ? 4 : 2.2))},dist),dtFade)*dtAmount;
        if(${kind === 'road' ? 'true' : 'kb*solid>.003||dtH<7.'}){ // skip all of this for window panes and distant walls
        float m1=${f(1 / (tile * 3.7))}, m2=${f(1 / (tile * 9.1))}, s1=textureGrad(dtTex,big*m1,bx*m1,by*m1).a, s2=textureGrad(dtTex,big.yx*m2+.37,bx.yx*m2,by.yx*m2).a;
        diffuseColor.rgb*=1.-(s1*.6+s2*.7)*${f(spots)}*kb*solid;
        ${kind === 'road' ? `roughnessFactor=clamp(roughnessFactor-s1*.08*kb,.04,1.); // oily spots shine slightly more
        float e=abs(vMapUv.x-.5)*2.; float du=smoothstep(.55,1.05,e+(s2-.4)*.35+(s1-.4)*.2)*${f(dust)}*dtAmount;`
        : `float du=exp(-max(dtH,0.)/${heightAttr ? '.28' : '1.5'})*(.55+.45*s1)*${f(dust)}*dtAmount*smoothstep(.9,.4,abs(normalize(dtN).y));`}
        diffuseColor.rgb=mix(diffuseColor.rgb,dtDust,du); roughnessFactor=mix(roughnessFactor,.95,du); }
      }`);
  });
}
