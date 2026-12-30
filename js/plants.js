// Trees, bushes and grass. A tree crown is a cloud of small leaf pictures whose light direction points outwards, so it looks soft and full.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { pbr } from './materials.js';
import { patch, after } from './patch.js';
let s = 5; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.userData.keep = true; return t; };
let leaf, blade;
export const canopyTexture = () => (leaf ||= tex(256, 256, (k, w) => { for (let i = 0; i < 230; i++) { const a = rnd() * 6.28, r = Math.sqrt(rnd()) * w * 0.44, v = 135 + rnd() * 120 | 0; k.save(); k.translate(w / 2 + Math.cos(a) * r, w / 2 + Math.sin(a) * r); k.rotate(rnd() * 6.28); k.fillStyle = `rgb(${v},${v},${v * 0.86 | 0})`; k.beginPath(); k.ellipse(0, 0, 14, 6, 0, 0, 7); k.fill(); k.restore(); } }));
export const grassTexture = () => (blade ||= tex(256, 128, (k, w, h) => { for (let i = 0; i < 95; i++) { const x = rnd() * w, v = 130 + rnd() * 125 | 0, l = h * (0.45 + rnd() * 0.5), b = (rnd() - 0.5) * 34; k.strokeStyle = `rgb(${v},${v},${v * 0.8 | 0})`; k.lineWidth = 2.6; k.beginPath(); k.moveTo(x, h); k.quadraticCurveTo(x, h - l * 0.6, x + b, h - l); k.stroke(); } }));
function crown(n, cx, cy, cz, rx, ry, rz, size, low = -0.55) { // n leaf pictures on an egg shape
  const out = []; for (let i = 0; i < n; i++) { const y = low + (1 - low) * (i + 0.5) / n, a = i * 2.39996 + rnd() * 0.5, r = Math.sqrt(Math.max(0, 1 - y * y)), q = 0.72 + rnd() * 0.3, d = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r), z = size * (0.8 + rnd() * 0.5);
    const g = new THREE.PlaneGeometry(z, z).rotateZ(rnd() * 6).rotateX((rnd() - 0.5) * 1.6 - y).rotateY(Math.PI / 2 - a + (rnd() - 0.5) * 1.4).translate(cx + d.x * rx * q, cy + d.y * ry * q, cz + d.z * rz * q), N = g.attributes.normal; for (let j = 0; j < 4; j++) N.setXYZ(j, d.x * 0.8, d.y * 0.7 + 0.45, d.z * 0.8); g.normalizeNormals(); out.push(g); }
  return out;
}
const limb = (a, b, r0, r1) => { const A = new THREE.Vector3(...a), v = new THREE.Vector3(...b).sub(A), l = v.length(); return new THREE.CylinderGeometry(r1, r0, l, 7).translate(0, l / 2, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize())).translate(...a); };
// leaf pictures are lit the same from both sides
const soft = (m) => patch(m, 'soft', (q) => { q.fragmentShader = after(q.fragmentShader, 'normal_fragment_begin', 'normal*=faceDirection;'); });
const leaves = (color) => soft(pbr('leaf', { color, map: canopyTexture(), alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.75 })), bark = (color) => pbr('bark', { color });
export const TREES = { // each gives [geometry, material, casts shadow]
  tree: (C) => [[mergeGeometries([limb([0, 0, 0], [0.1, 3.2, 0], 0.26, 0.2), limb([0.1, 3, 0], [1.1, 5, 0.3], 0.13, 0.05), limb([0.1, 2.9, 0], [-0.9, 5, -0.5], 0.13, 0.05), limb([0.1, 3, 0], [0, 6, 0.4], 0.14, 0.05)]), bark(0x6b5a48), true], [mergeGeometries(crown(46, 0, 5.6, 0, 2.7, 2.4, 2.7, 1.9)), leaves(C.leaf || 0x5d8a3a), true]],
  blossom: () => [[mergeGeometries([limb([0, 0, 0], [0.1, 2.2, 0], 0.22, 0.17), limb([0.1, 2, 0], [1.4, 4, 0.3], 0.12, 0.05), limb([0.1, 2, 0], [-1.3, 4, -0.5], 0.12, 0.05)]), bark(0x4a3a36), true], [mergeGeometries(crown(44, 0, 4.3, 0, 2.9, 1.8, 2.9, 1.7)), leaves(0xffb7cf), true]],
  acacia: () => [[mergeGeometries([limb([0, 0, 0], [0.3, 2.4, 0], 0.3, 0.2), limb([0.3, 2.3, 0], [2.6, 5.6, 0.6], 0.15, 0.06), limb([0.3, 2.3, 0], [-2.3, 5.5, -0.8], 0.16, 0.06), limb([0.3, 2.4, 0], [0.4, 5.8, 1.9], 0.13, 0.05), limb([0.3, 2.4, 0], [0.5, 5.7, -2], 0.13, 0.05)]), bark(0x6a5642), true], [mergeGeometries([...crown(44, 0.2, 5.9, 0, 4.4, 0.75, 4.2, 2.1, -0.3), ...crown(14, 1.6, 6.7, 0.5, 2.2, 0.5, 2, 1.6, -0.2)]), leaves(0x7d8f3e), true]],
  jungle: () => [[mergeGeometries([limb([0, -1, 0], [0.4, 11, 0.2], 0.5, 0.3), limb([0.4, 9, 0.2], [2.8, 13, 0.6], 0.2, 0.08), limb([0.4, 9, 0.2], [-2.4, 13, -0.8], 0.2, 0.08)]), bark(0x7a6a58), true], [mergeGeometries([...crown(40, 0.3, 13.5, 0, 4.6, 3.4, 4.6, 3.3), ...crown(12, 2.6, 11, 1, 2, 1.4, 2, 2.2)]), leaves(0x3f7a2e), true]],
  bush: (C) => [[mergeGeometries(crown(16, 0, 0.9, 0, 1.7, 1.3, 1.7, 1.7, -0.1)), leaves(C.bush || 0x3f7a2e), false]],
  cedar: () => [[mergeGeometries([limb([0, 0, 0], [0, 9, 0], 0.38, 0.1)]), bark(0x5e4c3e), true], [mergeGeometries([0, 1, 2, 3].flatMap((i) => crown(20 - i * 4, 0, 3.6 + i * 1.75, 0, 4.4 - i * 0.95, 0.55, 4.4 - i * 0.95, 1.9 - i * 0.2, -0.4))), leaves(0x33543a), true]],
  tallpalm: () => { const lv = []; for (let f = 0; f < 13; f++) { const g = new THREE.PlaneGeometry(0.7, 2.6, 2, 4), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = p.getY(i) / 2.6 + 0.5, x = p.getX(i); p.setXYZ(i, x * (1 - v * 0.7), 0.7 * Math.sin(v * 2.2) - v * v * 1.5 - Math.abs(x) * 0.5, v * 2.4); } g.rotateY((f / 13) * 6.283).translate(0.5, 15.2 + (f % 2) * 0.3, 0); g.computeVertexNormals(); lv.push(g); }
    return [[limb([0, 0, 0], [0.5, 15.3, 0], 0.24, 0.13), bark(0x8d7a64), true], [mergeGeometries(lv), pbr('leaf', { color: 0x587a3a, side: THREE.DoubleSide }), true]]; },
  grass: (C) => [[mergeGeometries([0, 1.05, 2.1].map((r) => { const g = new THREE.PlaneGeometry(2.6, 1.15).translate(0, 0.55, 0).rotateY(r), N = g.attributes.normal; for (let j = 0; j < 4; j++) N.setXYZ(j, 0, 1, 0); return g; })), soft(pbr('leaf', { color: C.grass || 0xc9ad5c, map: grassTexture(), alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.9 })), false]],
};
