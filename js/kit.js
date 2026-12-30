// Tools for building car bodies: smooth curves, surfaces, and drawing flat shapes onto the finished body.
import * as THREE from 'three';
export const curve = (tab) => (z) => { // smooth interpolation through [z, value] pairs, without overshoot
  const n = tab.length; if (z <= tab[0][0]) return tab[0][1]; if (z >= tab[n - 1][0]) return tab[n - 1][1];
  let i = 0; while (tab[i + 1][0] < z) i++;
  const sl = (k) => (tab[k + 1][1] - tab[k][1]) / (tab[k + 1][0] - tab[k][0]);
  const m = (k) => { if (k === 0 || k === n - 1) return 0; const a = sl(k - 1), b = sl(k); return a * b <= 0 ? 0 : (2 * a * b) / (a + b); };
  const h = tab[i + 1][0] - tab[i][0], t = (z - tab[i][0]) / h, t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * tab[i][1] + (t3 - 2 * t2 + t) * h * m(i) + (3 * t2 - 2 * t3) * tab[i + 1][1] + (t3 - t2) * h * m(i + 1);
};
export const mixPt = (pts, v) => { // Catmull-Rom through cross-section points
  const n = pts.length, i = Math.min(n - 2, Math.max(0, Math.floor(v))), t = v - i, g = (k) => pts[k < 0 ? 0 : k >= n ? n - 1 : k];
  const [a, b, c, d] = [g(i - 1), g(i), g(i + 1), k2(pts, i + 2)];
  return [0, 1].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3));
};
const k2 = (pts, i) => (i < pts.length ? pts[i] : [-pts[pts.length - 2][0], pts[pts.length - 2][1]]); // mirror across the centre line

// Grid of a surface; pick(z, v) chooses the bin for each quad so windows and pillars share one smooth surface.
export function skin(fn, zs, vs, pick) {
  const rows = vs.length * 2 - 1, pos = [], uv = [], bins = {};
  for (const z of zs) for (let j = 0; j < rows; j++) { const left = j < vs.length, v = left ? vs[j] : vs[rows - 1 - j], [x, y] = fn(z, v); pos.push(left ? -x : x, y, z); uv.push(z, v); }
  for (let i = 0; i < zs.length - 1; i++) for (let j = 0; j < rows - 1; j++) {
    const vm = j < vs.length - 1 ? (vs[j] + vs[j + 1]) / 2 : (vs[rows - 1 - j] + vs[rows - 2 - j]) / 2, a = i * rows + j, b = a + 1, c = a + rows, d = c + 1;
    const k = pick((zs[i] + zs[i + 1]) / 2, vm); if (k) (bins[k] ||= []).push(a, c, b, b, c, d);
  }
  const base = new THREE.BufferGeometry(); base.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); base.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  base.setIndex(Object.values(bins).flat()); base.computeVertexNormals();
  return Object.fromEntries(Object.entries(bins).map(([k, idx]) => { const g = base.clone(); g.setIndex(idx); return [k, g.toNonIndexed()]; }));
}
export const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
export const poly = (pts, depth, bevel = 0.012) => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1 }); };


// Rounds the corners of a polygon. r is the length cut from each side of a corner.
export const round = (pts, r = 0.03) => pts.flatMap((p, i) => { const a = pts[(i + pts.length - 1) % pts.length], b = pts[(i + 1) % pts.length], go = (q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, k = Math.min(0.45, r / l); return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]; }, s = go(a), e = go(b);
  return [0, 0.33, 0.67, 1].map((t) => [0, 1].map((k) => s[k] * (1 - t) ** 2 + 2 * p[k] * t * (1 - t) + e[k] * t * t)); });
export const spline = (pts, n = 5) => { const g = (i) => pts[Math.max(0, Math.min(pts.length - 1, i))], out = []; for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < n; j++) { const t = j / n, [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)]; out.push([0, 1].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3))); } out.push(pts[pts.length - 1]); return out; };
export const circle = (x, y, r, n = 22, k = 1) => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * Math.PI * 2) * r * k, y + Math.sin(i / n * Math.PI * 2) * r]);

/* A picture of how far the body reaches in one direction (front, rear, side or top). Shapes drawn flat in that view
   can then be laid on the body: lamps, grilles, windows and gaps follow its curves exactly. */
const VIEW = { front: [0, 1, 2, 1], rear: [0, 1, 2, -1], side: [2, 1, 0, 1], top: [2, 0, 1, 1] }, CELL = 0.0125, SPAN = 2.5;
export class View {
  constructor(name, geos) {
    const [a, b, c, s] = VIEW[name]; Object.assign(this, { a, b, c, s }); const n = this.n = Math.round(SPAN * 2 / CELL), d = this.d = new Float32Array(n * n).fill(-9);
    for (const g of geos) { const p = g.attributes.position.array; for (let i = 0; i < p.length; i += 9) {
      const X = [0, 3, 6].map((k) => (p[i + k + a] + SPAN) / CELL), Y = [0, 3, 6].map((k) => (p[i + k + b] + SPAN) / CELL), Z = [0, 3, 6].map((k) => p[i + k + c] * s), det = (Y[1] - Y[2]) * (X[0] - X[2]) + (X[2] - X[1]) * (Y[0] - Y[2]); if (Math.abs(det) < 1e-9) continue;
      for (let y = Math.max(0, Math.ceil(Math.min(...Y))); y <= Math.min(n - 1, Math.max(...Y)); y++) for (let x = Math.max(0, Math.ceil(Math.min(...X))); x <= Math.min(n - 1, Math.max(...X)); x++) {
        const u = ((Y[1] - Y[2]) * (x - X[2]) + (X[2] - X[1]) * (y - Y[2])) / det, v = ((Y[2] - Y[0]) * (x - X[2]) + (X[0] - X[2]) * (y - Y[2])) / det, w = 1 - u - v; if (u < -1e-6 || v < -1e-6 || w < -1e-6) continue; const z = u * Z[0] + v * Z[1] + w * Z[2]; if (z > d[y * n + x]) d[y * n + x] = z; } } }
    for (let k = 0; k < 5; k++) { const o = d.slice(); for (let y = 1; y < n - 1; y++) for (let x = 1; x < n - 1; x++) { const i = y * n + x; if (o[i] > -9) continue; let m = 0, t = 0; for (const j of [i - 1, i + 1, i - n, i + n]) if (o[j] > -9) { m += o[j]; t++; } if (t) d[i] = m / t; } } // carry the edge outwards a little
  }
  at(u, v) { const n = this.n, x = Math.min(n - 2.001, Math.max(0, (u + SPAN) / CELL)), y = Math.min(n - 2.001, Math.max(0, (v + SPAN) / CELL)), i = x | 0, j = y | 0, f = x - i, g = y - j, d = this.d, q = [d[j * n + i], d[j * n + i + 1], d[j * n + n + i], d[j * n + n + i + 1]], m = Math.max(...q); for (let k = 0; k < 4; k++) if (q[k] < -8) q[k] = m; return (q[0] * (1 - f) + q[1] * f) * (1 - g) + (q[2] * (1 - f) + q[3] * f) * g; }
  point(u, v, off) { const e = 0.016, du = (this.at(u + e, v) - this.at(u - e, v)) / (2 * e), dv = (this.at(u, v + e) - this.at(u, v - e)) / (2 * e), l = Math.hypot(du, dv, 1), p = [0, 0, 0], n = [0, 0, 0]; n[this.a] = -du / l; n[this.b] = -dv / l; n[this.c] = this.s / l; p[this.a] = u; p[this.b] = v; p[this.c] = this.at(u, v) * this.s; return [p.map((k, i) => k + n[i] * off), n]; }
  // a flat outline laid on the body, off metres above it; flip mirrors it to the other side of the car
  lay(pts, off, flip, L = this.a ? 0.12 : 0.06) {
    const v2 = pts.map(([x, y]) => new THREE.Vector2(x, y)); let tri = THREE.ShapeUtils.triangulateShape(v2, []).map((t) => t.map((i) => pts[i])); const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], long = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) > L;
    for (let more = true, k = 0; more && k < 7; k++) { more = false; tri = tri.flatMap(([a, b, c]) => { const x = long(a, b), y = long(b, c), z = long(c, a); if (!x && !y && !z) return [[a, b, c]]; more = true; const p = mid(a, b), q = mid(b, c), r = mid(c, a);
      if (x && y && z) return [[a, p, r], [p, b, q], [r, q, c], [p, q, r]]; if (x && y) return [[p, b, q], [a, p, q], [a, q, c]]; if (y && z) return [[q, c, r], [b, q, r], [b, r, a]]; if (z && x) return [[r, a, p], [c, r, p], [c, p, b]]; return x ? [[a, p, c], [p, b, c]] : y ? [[b, q, a], [q, c, a]] : [[c, r, b], [r, a, b]]; }); }
    const P = [], N = [], ax = 0, seen = new Map(), at = (q) => { const k = q[0] + ',' + q[1]; let r = seen.get(k); if (!r) seen.set(k, r = this.point(q[0], q[1], off)); return r; };
    for (const t of tri) { if (t.some(([u, v]) => this.at(u, v) < -8)) continue; const c = t.map(at), [a, b, d] = c.map((k) => k[0]), e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], n = c[0][1], dot = (e[1] * f[2] - e[2] * f[1]) * n[0] + (e[2] * f[0] - e[0] * f[2]) * n[1] + (e[0] * f[1] - e[1] * f[0]) * n[2]; const o = (dot < 0) !== !!flip ? [c[0], c[2], c[1]] : c; for (const [p, m] of o) { P.push(...p.map((k, i) => (flip && i === ax ? -k : k))); N.push(...m.map((k, i) => (flip && i === ax ? -k : k))); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); return g;
  }
  tube(pts, r, off, flip, closed) { const ax = 0, c = new THREE.CatmullRomCurve3(pts.map(([u, v]) => { const p = this.point(u, v, off)[0]; if (flip) p[ax] *= -1; return new THREE.Vector3(...p); }), closed, 'centripetal'); return new THREE.TubeGeometry(c, Math.max(8, pts.length * 2), r, 6, closed); }
}
// A line of constant width as an outline
export const ribbon = (pts, w) => { const L = [], M = []; pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = -(b[1] - a[1]) / l * w / 2, y = (b[0] - a[0]) / l * w / 2; L.push([p[0] + x, p[1] + y]); M.unshift([p[0] - x, p[1] - y]); }); return [...L, ...M]; };
