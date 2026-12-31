// Builds one city around its circuit: sky, ground, road, buildings and everything beside the road.
// What makes each city different lives in themes.js. { night, rain } comes from the draw before each race.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PBR, pbr } from './materials.js';
import { addWet } from './wet.js';
import { lampCones, signHalos } from './glow.js';
import { patch, after } from './patch.js';
import { addRooms, addShops, signAtlas, SIGN_COLORS } from './interiors.js';
import { HAZE, makeSky, makeDaySky, makeEnvironment, addLampLight, glowMaterial, glowPoints, SignLights, mood } from './night.js';
import { addDetail, asphaltNoise, wallNoise, clearDetail } from './detail.js';
import { THEMES } from './themes.js';
import { canopyTexture, grassTexture, TREES } from './plants.js';

export const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
function rngFrom(seed) { return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const canvasTex = (w, h, draw, rep = true) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};
let stone, plaster; // noise pictures shared by all cities
export function buildCity(scene, renderer, T, id, { night: isNight = true, rain = true } = {}) {
  const C = THEMES[id], night = +isNight, rnd = rngFrom(77), root = new THREE.Group(), dusty = C.dusty ?? 1, n = T.n; clearDetail(); mood.night.value = night; mood.rain.value = +rain;
  stone ||= asphaltNoise(); plaster ||= wallNoise();
  const day = { ...C.day, cover: rain ? 1 : C.day.cover ?? 0.35 }, sky = isNight ? makeSky(false, C.town ?? 1) : makeDaySky(day, false);
  root.add(sky); scene.fog = isNight ? new THREE.FogExp2(HAZE, 0.00115 * (rain ? 1 : 0.75)) : new THREE.FogExp2(new THREE.Color(rain ? 0x98a1a9 : day.haze), rain ? 0.0016 : C.day.fog ?? 0.0007);
  scene.environment = makeEnvironment(renderer, isNight ? makeSky(true, C.town ?? 1) : makeDaySky(day, true)); scene.environmentIntensity = isNight ? 1.5 : 1;
  if (isNight) { const moon = new THREE.DirectionalLight(0xa9bdf0, 1.25), fill = new THREE.HemisphereLight(0x9fb2e6, 0x6b5a4a, 0.75); moon.position.set(-0.4, 0.8, 0.5); root.add(moon, fill); } // a clear, bright night: you can read the road, the cars and the houses without the lamps
  else if (!rain) { // the sun's shadows are drawn once when the city is built and then only looked up, so they cost almost nothing while you drive
    const sun = new THREE.DirectionalLight(day.sun, 3.4), q = new THREE.Vector3(...day.dir).normalize(), x0 = Math.min(...T.x), x1 = Math.max(...T.x), z0 = Math.min(...T.z), z1 = Math.max(...T.z), c = sun.shadow.camera;
    sun.target.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); sun.position.copy(sun.target.position).addScaledVector(q, 900); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.5; const r = Math.hypot(x1 - x0, z1 - z0) / 2 + 40; c.left = c.bottom = -r; c.right = c.top = r; c.near = 10; c.far = 2200; root.add(sun, sun.target);
  } else { const l = new THREE.DirectionalLight(0xdfe6ee, 0.7); l.position.set(0.3, 1, 0.2); root.add(l); }
  const atlas = signAtlas(C.names), glow = glowMaterial(), glows = [], signs = [], GAP = 12 * T.ds, lit = (m, k = 1) => (isNight ? addLampLight(m, GAP, 3 * T.ds, k) : m);
  const near = (x, z, step = 2) => { let b = 1e18, bi = 0; for (let i = 0; i < T.n; i += step) { const q = (x - T.x[i]) ** 2 + (z - T.z[i]) ** 2; if (q < b) { b = q; bi = i; } } return [Math.sqrt(b), bi]; };

  // ---------- ground and water ----------
  const wild = C.wild; // 0 = city, 1 = nature
  const shore = (z) => (C.water ? smooth(62, 105, z) * (C.water === 'river' ? 1 - smooth(215, 255, z) : 1) : 0);
  function groundY(x, z) {
    const [d, i] = near(x, z, 4), a = smooth(26, 95, d), s = shore(z);
    return (C.hill(x, z, d) * a + (T.y[i] - 0.45) * (1 - a)) * (1 - s) - s * 7;
  }
  { const W = 3000, D = 2300, nx = 200, nz = 154, g = new THREE.PlaneGeometry(W, D, nx, nz).rotateX(-Math.PI / 2), p = g.attributes.position, col = [], c = new THREE.Color();
    const nature = new THREE.Color(C.ground[1]), pave = new THREE.Color(C.ground[0]), beach = new THREE.Color(C.ground[2]);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) - 40, z = p.getZ(i) - 640; p.setX(i, x); p.setZ(i, z); p.setY(i, groundY(x, z));
      c.copy(pave).lerp(nature, wild(x, z)); if (C.water) c.lerp(beach, smooth(28, 60, z) * (C.water === 'river' ? 1 - smooth(250, 280, z) : 1)); c.multiplyScalar(0.93 + rnd() * 0.12); col.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
    const uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 14, p.getZ(i) / 14);
    const grain = canvasTex(256, 256, (k, w) => { k.fillStyle = '#e9e9e9'; k.fillRect(0, 0, w, w); for (let i = 0; i < 9000; i++) { const v = 190 + Math.random() * 65 | 0; k.fillStyle = `rgba(${v},${v},${v},.5)`; k.fillRect(Math.random() * w, Math.random() * w, 2.5, 1.3); } });
    const m = new THREE.Mesh(g, pbr('sand', { vertexColors: true, map: grain })); m.receiveShadow = true; root.add(m);
  }
  let rip = null;
  if (C.water) { const sea = new THREE.Mesh(new THREE.PlaneGeometry(6000, 3000).rotateX(-Math.PI / 2), pbr('water', isNight ? { color: 0x0c2a38, envMap: scene.environment, envMapIntensity: 0.1, roughness: 0.35 } : { color: C.day.water ?? 0x1c6f86, roughness: 0.16 })); sea.position.set(0, -2.6, 1560);
    rip = canvasTex(256, 256, (k, w) => { k.fillStyle = '#808080'; k.fillRect(0, 0, w, w); for (let i = 0; i < 500; i++) { k.fillStyle = `rgba(${i % 2 ? 255 : 0},${i % 2 ? 255 : 0},${i % 2 ? 255 : 0},.12)`; k.beginPath(); k.ellipse(Math.random() * w, Math.random() * w, 6 + Math.random() * 22, 2 + Math.random() * 4, 0, 0, 7); k.fill(); } });
    rip.colorSpace = THREE.NoColorSpace; rip.repeat.set(260, 130); sea.material.bumpMap = rip; sea.material.bumpScale = 2; root.add(sea); }

  const WALL = { kind: 'wall', tile: 2.4, strength: 0.45, grain: 0.16, spots: 0.13, dust: 0.75 * dusty, near: 22, far: 95 };
  // ---------- road ----------
  const strip = (o1, o2, y1, y2, mat, vScale = 12, from = 0, to = n) => {
    const pos = [], uv = [], hgt = [], road = [], idx = [];
    for (let k = from; k <= to; k++) { const i = T.at(k), over = C.deck && T.z[i] > 66 && T.z[i] < 252; for (let [o, y, u] of [[o1, y1, 0], [o2, y2, 1]]) { if (over && Math.abs(o) > T.lim + 4) o = Math.sign(o) * (T.lim + 4); // a bridge deck is narrow
      pos.push(T.x[i] - T.tz[i] * o, T.y[i] + y, T.z[i] + T.tx[i] * o); uv.push(u, (k * T.ds) / vScale); hgt.push(Math.max(0, y)); road.push(k * T.ds, o); } }
    for (let k = 0; k < to - from; k++) { const a = k * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('road', new THREE.Float32BufferAttribute(road, 2)); g.setAttribute('hgt', new THREE.Float32BufferAttribute(hgt, 1)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat); if (y1 < 0.5 && y2 < 0.5) m.layers.set(1); m.receiveShadow = true; root.add(m); return m;
  };
  const grey = new THREE.Color().setScalar(night ? 1 : rain ? 1.5 : 2.3); // daylight shows the true grey of the asphalt
  const roadTex = canvasTex(512, 512, (k, w, h) => {
    k.fillStyle = '#3c3c40'; k.fillRect(0, 0, w, h);
    for (let i = 0; i < 26000; i++) { const v = 38 + Math.random() * 48 | 0; k.fillStyle = `rgba(${v},${v},${v + 2},.22)`; k.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    for (const x of [0.3, 0.7]) { const g = k.createLinearGradient((x - 0.12) * w, 0, (x + 0.12) * w, 0); g.addColorStop(0, 'rgba(20,20,22,0)'); g.addColorStop(0.5, 'rgba(20,20,22,.35)'); g.addColorStop(1, 'rgba(20,20,22,0)'); k.fillStyle = g; k.fillRect(0, 0, w, h); }
    k.fillStyle = '#ece6da'; k.fillRect(w * 0.03, 0, 7, h); k.fillRect(w * 0.97 - 7, 0, 7, h);
    for (const x of [1 / 3, 2 / 3]) k.fillRect(w * x - 3, 0, 6, h * 0.42);
  });
  strip(-T.hw, T.hw, 0, 0, addDetail(rain ? addWet(lit(pbr('asphalt', { map: roadTex, color: grey })), stone) : lit(pbr('asphalt', { map: roadTex, color: grey })), stone, { kind: 'road', tile: 1.6, strength: 0.6, grain: 0.75, spots: 0.3, dust: 0.48 * dusty, near: 9, far: 48 }), 16);
  const kerb = lit(pbr('kerb', { map: canvasTex(8, 64, (k) => { k.fillStyle = C.kerb || '#c8202f'; k.fillRect(0, 0, 8, 32); k.fillStyle = '#f3efe6'; k.fillRect(0, 32, 8, 32); }) }));
  const verge = lit(pbr('sand', { color: C.verge })), wall = pbr('barrier', { side: THREE.DoubleSide, map: canvasTex(256, 64, (k, w, h) => {
    k.fillStyle = '#d9d4ca'; k.fillRect(0, 0, w, h); }) });
  const wallTex = canvasTex(64, 1024, (k, w, h) => { k.fillStyle = '#e8e3d8'; k.fillRect(0, 0, w, h); k.fillStyle = C.wall; k.fillRect(0, 0, w, h / 2); k.fillStyle = '#b9b1a2'; for (let y = 0; y < h; y += 128) k.fillRect(0, y, w, 3); });
  wall.map = wallTex; addDetail(lit(wall, 0.7), plaster, { ...WALL, tile: 1.8, dust: 0.85 * dusty, near: 12, far: 60, heightAttr: true });
  const LIM = T.lim;
  for (const s of [-1, 1]) {
    const S = (a, b, ya, yb, m, v) => (s > 0 ? strip(a, b, ya, yb, m, v) : strip(-b, -a, yb, ya, m, v));
    S(T.hw - 0.1, T.hw + 0.75, 0.012, 0.05, kerb, 4); S(T.hw + 0.7, LIM, 0.0, 0.0, verge);
    S(LIM, LIM + 0.02, 0, 0.95, wall, 48); S(LIM, LIM + 0.45, 0.95, 0.95, lit(pbr('barrier', { color: 0xcfc8ba }))); S(LIM + 0.45, LIM + 0.47, 0.95, -3, pbr('barrier', { color: 0xb5aa98, side: THREE.DoubleSide }));
    S(LIM + 0.45, LIM + 14, -0.25, -0.9, lit(pbr('sand', { color: C.shoulder })));
  }
  { // start line
    const t = canvasTex(256, 32, (k) => { for (let x = 0; x < 32; x++) for (let y = 0; y < 4; y++) { k.fillStyle = (x + y) % 2 ? '#111' : '#f5f2ea'; k.fillRect(x * 8, y * 8, 8, 8); } }, false);
    const m = strip(-T.hw, T.hw, 0.015, 0.015, lit(pbr('roadPaint', { map: t })), T.ds, 0, 1); m.material.map.wrapT = THREE.ClampToEdgeWrapping; }

  // ---------- buildings, merged by material ----------
  const bins = {}, put = (mat, g) => { (bins[mat] ||= []).push(g.index ? g.toNonIndexed() : g); };
  // Each facade gets two pictures: its colours, and a roughness (green) / metalness (blue) map, so panes are 0.04 glass and walls are 0.85.
  const facade = (base, frame, seed, vertical, pane) => {
    const draw = (data) => (k, w) => {
      const r = rngFrom(seed), s = 32, G = PBR.facadeGlass, W = PBR.building, px = (m) => `rgb(0,${Math.round(m.roughness * 255)},${Math.round(m.metalness * 255)})`; k.fillStyle = data ? px(W) : frame; k.fillRect(0, 0, w, w);
      for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const v = r(); k.fillStyle = data ? px(G) : `hsl(${base[0]} ${base[1]}% ${base[2] + v * 11}%)`; pane ? k.fillRect(x * s + pane[0], y * s + pane[1], s - pane[0] - pane[2], s - pane[1] - pane[3]) : vertical ? k.fillRect(x * s + 4, y * s, s - 8, s - 3) : k.fillRect(x * s + 1.5, y * s + 7, s - 3, s - 8); }
    };
    const map = canvasTex(256, 256, draw(false)), data = canvasTex(256, 256, draw(true)); data.colorSpace = THREE.NoColorSpace;
    const m = pbr('building', { map, roughnessMap: data, metalnessMap: data }); m.roughness = 1; m.metalness = 1; return addDetail(addRooms(m), plaster, WALL); // the map holds the real values
  };
  const lazy = {
    teal: () => facade([188, 30, 40], '#d5d8d2', 1), blue: () => facade([210, 30, 42], '#6d7d8a', 2, true), bronze: () => facade([28, 30, 40], '#b9987a', 3, true),
    white: () => facade([205, 18, 38], '#e9e3d6', 4), sandy: () => facade([205, 12, 34], '#cdb592', 5),
    steel: () => pbr('steel', { color: 0xc9d3da }), sail: () => addDetail(pbr('building', { color: 0xf4f2ec, side: THREE.DoubleSide, emissive: 0x2a86b8, emissiveIntensity: 0.16 * night }), plaster, { ...WALL, dust: 0 }), shop: () => addDetail(addShops(pbr('building', { color: 0xb9b2a6 }), atlas), plaster, { ...WALL, dust: 0.35 }), gold: () => pbr('gold', { color: 0xe0a63c, emissive: 0xc87416, emissiveIntensity: 0.32 * night }), concrete: () => addDetail(pbr('building', { color: 0xcfc8ba }), plaster, WALL), dark: () => pbr('glass', { color: 0x1c282e, emissive: 0xffb765, emissiveIntensity: 0.75 * night }),

    ...Object.fromEntries(Object.entries(C.facades || {}).map(([k, a]) => [k, () => facade(...a)])), ...Object.fromEntries(Object.entries(C.plain || {}).map(([k, a]) => [k, () => { const m = pbr(...a); return a[0] === 'building' ? addDetail(m, plaster, WALL) : m; }])),
  }, mats = new Proxy({}, { get: (t, k) => (t[k] ||= lazy[k]()) }); // made only when a city uses them
  const U = 26; // metres per facade texture tile
  function box(mat, w, h, d, x, y, z, ry = 0) {
    const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, seed = (rnd() * 90 | 0), dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let i = 0; i < 24; i++) { const [a, b] = dims[i >> 2], roof = (i >> 2) === 2 || (i >> 2) === 3; roof ? uv.setXY(i, 0.002, 0.03) : uv.setXY(i, (uv.getX(i) * Math.max(1, Math.round(a / U * 4))) / 4 + seed + (i >> 2) * 7, uv.getY(i) * b / U); }
    put(mat, g.rotateY(ry).translate(x, y + h / 2, z));
  }
  function shops(w, h, d, x, z, ry, y = 0) { // one storefront about every 6 m; the shader draws everything else
    const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, seed = (rnd() * 900 | 0), len = [d, d, w, w, w, w];
    for (let i = 0; i < 24; i++) uv.setXY(i, uv.getX(i) * Math.max(1, Math.round(len[i >> 2] / 6)) + seed + (i >> 2) * 17, uv.getY(i) * h);
    put('shop', g.rotateY(ry).translate(x, y + h / 2, z));
  }
  function cyl(mat, r1, r2, h, x, y, z, seg = 20) { const g = new THREE.CylinderGeometry(r1, r2, h, seg), uv = g.attributes.uv, seed = (rnd() * 90 | 0); for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.round(6.3 * r2 / U + 1) + seed, uv.getY(i) * h / U); put(mat, g.translate(x, y + h / 2, z)); }
  function twisted(mat, w, h, x, z, turn, y = 0) {
    const g = new THREE.BoxGeometry(w, h, w, 1, 40, 1), p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) { const a = (p.getY(i) / h + 0.5) * turn, X = p.getX(i), Z = p.getZ(i); p.setX(i, X * Math.cos(a) - Z * Math.sin(a)); p.setZ(i, X * Math.sin(a) + Z * Math.cos(a)); uv.setXY(i, uv.getX(i), uv.getY(i) * h / U); }
    g.computeVertexNormals(); put(mat, g.translate(x, y + h / 2, z));
  }
  const taken = []; const claim = (x, z, r, clear = 15) => { if (near(x, z)[0] < T.lim + r + clear - 12 || taken.some(([a, b, c]) => Math.hypot(a - x, b - z) < c + r)) return false; taken.push([x, z, r]); return true; };

  const side = (i, o) => [T.x[i] - T.tz[i] * o, T.y[i], T.z[i] + T.tx[i] * o];
  const free = (x, z, r, clear = 4) => near(x, z)[0] > T.lim + r + clear && !taken.some(([a, b, c]) => Math.hypot(a - x, b - z) < c + r);
  // a straight bar between two points; lattice towers, cranes and wheels are made of these
  const up = new THREE.Vector3(0, 1, 0);
  function bar(mat, a, b, w, w2 = w) { const A = new THREE.Vector3(...a), v = new THREE.Vector3(...b).sub(A), l = v.length(), g = new THREE.CylinderGeometry(w2 * 0.707, w * 0.707, l, 4, 1).rotateY(Math.PI / 4).translate(0, l / 2, 0); put(mat, g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, v.normalize())).translate(A.x, A.y, A.z)); }
  function frustum(mat, w, d, h, x, y, z, ry = 0, top = 0.6, topD = top) { // roofs and pyramids: a box whose top is smaller than its base
    const g = new THREE.BoxGeometry(1, h, 1).toNonIndexed(), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = p.getY(i) > 0; p.setX(i, p.getX(i) * w * (t ? top : 1)); p.setZ(i, p.getZ(i) * d * (t ? topD : 1)); }
    g.computeVertexNormals(); put(mat, g.rotateY(ry).translate(x, y + h / 2, z)); }
  // four curved legs with cross bars; half(t) = half width at height t (0..1)
  function lattice(mat, x, y, z, H, half, levels, w, band) { const P = (t, a) => { const r = half(t); return [x + (a & 1 ? r : -r), y + t * H, z + (a & 2 ? r : -r)]; };
    for (let q = 0; q < levels; q++) { const t0 = q / levels, t1 = (q + 1) / levels, k = band && q % 2 ? band : mat, W = w * (1 - t0 * 0.75); for (const [a, b] of [[0, 1], [1, 3], [3, 2], [2, 0]]) { bar(k, P(t0, a), P(t1, a), W, W * 0.92); bar(k, P(t0, a), P(t1, b), W * 0.32); bar(k, P(t0, b), P(t1, a), W * 0.32); bar(k, P(t1, a), P(t1, b), W * 0.42); } } }
  const dome = (mat, r, x, y, z, tall = 1, seg = 24) => put(mat, new THREE.SphereGeometry(r, seg, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, tall, 1).translate(x, y, z));
  // far mountains: a silhouette with its own haze, so the fog does not swallow it
  function mountain(x, z, w, h, color, snow = 0, seg = 40) { const g = new THREE.ConeGeometry(1, 1, seg, 14, true).toNonIndexed(), p = g.attributes.position, c = [], hz = isNight ? HAZE.clone().multiplyScalar(0.8) : new THREE.Color(rain ? 0x98a1a9 : day.haze), A = new THREE.Color(color), W = new THREE.Color(0xf4f6fa), K = new THREE.Color();
    for (let i = 0; i < p.count; i++) { const t = p.getY(i) + 0.5, a = Math.atan2(p.getZ(i), p.getX(i)), q = 1 + 0.16 * Math.sin(a * 5 + x) * (1 - t) + 0.09 * Math.sin(a * 13 + t * 9); const r = Math.pow(1 - t, 1.35) * q + 0.02; p.setXYZ(i, Math.cos(a) * r * w, t * h * (1 + 0.05 * Math.sin(a * 9)), Math.sin(a) * r * w * 0.6);
      K.copy(t > 1 - snow + 0.06 * Math.sin(a * 11) ? W : A).multiplyScalar(isNight ? 0.02 : 0.82 + 0.25 * Math.sin(a + 0.6)).lerp(hz, isNight ? 0.6 : 0.42 + 0.3 * (1 - t)); c.push(K.r, K.g, K.b); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide })); m.position.set(x, -12, z); root.add(m); }

  // ---------- plants ----------
  const plants = {}, plant = (kind, x, z, s = 1, y = null) => (plants[kind] ||= []).push([x, (y ?? groundY(x, z)) - 0.25, z, rnd() * 6.3, s]);
  function forest(kind, count, area, clear, size, ok = () => true) { for (let i = 0, k = 0; i < count * 6 && k < count; i++) { const x = area[0] + rnd() * (area[1] - area[0]), z = area[2] + rnd() * (area[3] - area[2]); if (!ok(x, z) || !free(x, z, 0, clear)) continue; plant(kind, x, z, size[0] + rnd() * (size[1] - size[0])); k++; } }
  const palms = (plants.palm = []), shrubs = [], rocks = [], pal = [0xf4f1ea, 0xf4f1ea, 0xd7263d, 0x0fa3b1, 0xf2b705, 0x22303a, 0x2f9e44];
  const inst = (geo, mat, list, cast = true) => { const m = new THREE.InstancedMesh(geo, mat, list.length), o = new THREE.Object3D(); list.forEach(([x, y, z, ry, s], i) => { o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.frustumCulled = false; m.castShadow = cast; root.add(m); return m; };
  function stand(x, z = 19, w = 110) { // grandstand full of people
    for (let r = 0; r < 7; r++) box('concrete', w, 1 + r * 0.9, 2, x, 0, z + r * 2); box('sail', w + 4, 0.4, 17, x, 13, z + 7); for (let q = -w / 2; q <= w / 2; q += 18) box('steel', 0.5, 13, 0.5, x + q, 0, z + 14);
    const N = 560, crowd = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.26, 0.6, 2, 6), pbr('cloth'), N), M = new THREE.Matrix4(), K = new THREE.Color();
    for (let i = 0; i < N; i++) { const r = i % 7; crowd.setMatrixAt(i, M.makeTranslation(x + (rnd() - 0.5) * (w - 4), 1.55 + r * 0.9 + rnd() * 0.15, z + r * 2)); crowd.setColorAt(i, K.set(pal[(rnd() * pal.length) | 0])); } root.add(crowd); }
  let train = null; // elevated railway beside the start straight
  function railway(z, x0, x1, light = 'dark') { const w = x1 - x0, c = (x0 + x1) / 2; for (let x = x0 + 20; x <= x1 - 20; x += 22) box('concrete', 2.6, 8, 2.6, x, -0.5, z); box('concrete', w, 1.2, 8, c, 7.5, z); for (const s of [-4, 4]) box('steel', w, 1, 0.2, c, 8.7, z + s);
    train = new THREE.Group(); for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(17, 3, 2.8), mats.steel), q = new THREE.Mesh(new THREE.BoxGeometry(16, 1.1, 2.86), mats[light]); b.position.x = q.position.x = i * 17.6; q.position.y = 0.4; train.add(b, q); } train.position.set(0, 10.4, z - 1.6); train.userData = { x0, x1 }; root.add(train); }
  const grandX = T.x[0] + T.tx[0] * 55, kit = { THREE, T, C, rnd, night, isNight, rain, root, near, wild, groundY, claim, taken, free, box, shops, cyl, twisted, bar, frustum, lattice, dome, mountain, put, mats, plant, forest, palms, shrubs, rocks, inst, side, stand, railway, grandX, canvasTex, glows, smooth, mergeGeometries, pbr, at: (x, z) => near(x, z, 1)[1] };
  taken.push([grandX, 26, 58]);
  C.build(kit);
  if (C.stand !== false) stand(grandX);
  // buildings lining the road, then more behind
  if (C.building) {
    const g = C.rows || {}; for (let i = 0; i < n; i += g.every || 9) for (const s of [-1, 1]) for (const o of g.off || [40, 82, 128]) { const [x, , z] = side(i, s * (o + rnd() * (g.jitter ?? 8))); if ((C.water && z > 12) || (z > 12 && z < 48 && Math.abs(x - grandX) < 75) || wild(x, z) > 0.25) continue; C.building(kit, x, z, T.h[i], o); }
    for (let i = 0; i < (g.fill ?? 200); i++) { const x = -640 + rnd() * 1300, z = (C.water ? -20 : 460) - rnd() * (C.water ? 720 : 1200); if (wild(x, z) < 0.25) C.building(kit, x, z, (rnd() * 4 | 0) * Math.PI / 2, 200); }
  }
  for (const [k, list] of Object.entries(bins)) {
    const m = new THREE.Mesh(mergeGeometries(list.map((g) => { for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(a)) g.deleteAttribute(a); return g; })), mats[k]); m.castShadow = m.receiveShadow = true; root.add(m);
  }

  // ---------- roadside objects (instanced) ----------
  const signAt = new Set(), boards = [], heads = [];
  for (let i = 5, k = 0; i < n; k++) { const s = k % 2 ? 1 : -1, [x, y, z] = side(i, s * (LIM + 3.1)), city = wild(x, z) < 0.35, [lx, , lz] = side(i, s * (LIM - 1.4));
    signs.push({ x: lx, y: y + 4.4, z: lz, i, s, px: x, py: y, pz: z, color: SIGN_COLORS[(k * 5 + (k >> 3)) % 8], name: (k * 7) % 16 }); for (let q = -1; q <= 1; q++) signAt.add(s * (i + q)); i += city ? C.signGap || 8 : 26; }
  { const G = [], P = []; for (const q of signs) { const g = new THREE.BoxGeometry(5.2, 1.3, 0.28), uv = g.attributes.uv, c = new THREE.Color(q.color), col = [];
      for (let i = 0; i < 24; i++) { const f = i >> 2; f > 3 ? uv.setXY(i, ((q.name % 2) + uv.getX(i) * 0.98 + 0.01) / 2, (7 - (q.name >> 1) + uv.getY(i) * 0.96 + 0.02) / 8) : uv.setXY(i, 0.001, 0.001); col.push(c.r, c.g, c.b); }
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); G.push(g.rotateY(T.h[q.i]).translate(q.px, q.py + 4.9, q.pz)); P.push(new THREE.CylinderGeometry(0.09, 0.12, 5.2, 8).translate(q.px, q.py + 1.9, q.pz)); }
    const m = pbr('sign', { color: 0x141418, vertexColors: false }); m.defines = { ...m.defines }; m.emissive.set(0xffffff);
    patch(m, 'roadsign' + night, (sh) => { sh.uniforms.sgA = { value: atlas }; sh.vertexShader = after(after(sh.vertexShader, 'common', 'attribute vec3 tone; varying vec3 sgC; varying vec2 sgU;'), 'project_vertex', 'sgC=tone; sgU=uv;');
      sh.fragmentShader = after(after(sh.fragmentShader, 'common', 'uniform sampler2D sgA; varying vec3 sgC; varying vec2 sgU;'), 'emissivemap_fragment', `totalEmissiveRadiance=sgC*.42+mix(sgC,vec3(1.),.6)*texture2D(sgA,sgU).r*2.6; totalEmissiveRadiance*=${isNight ? '1.' : '.62'};`); });
    const g = mergeGeometries(G); g.setAttribute('tone', g.attributes.color); g.deleteAttribute('color'); root.add(new THREE.Mesh(g, m), new THREE.Mesh(mergeGeometries(P), mats.steel));
    for (const q of signs) boards.push({ x: q.px, y: q.py + 4.9, z: q.pz, h: T.h[q.i], name: q.name, c: new THREE.Color(q.color) }); if (isNight) root.add(signHalos(boards)); }
  const lamps = [];
  for (let i = 0; i < n; i += 5) for (const s of [-1, 1]) {
    const [x, y, z] = side(i, s * (LIM + 3.2)), de = wild(x, z);
    if (signAt.has(s * i)) continue;
    if ((z > 10 && Math.abs(x - grandX) < 62) || (C.deck && z > 40 && z < 262)) continue; const k = C.streetTree?.(de, i, s); if (k) (plants[k[0]] ||= []).push([x, y - 0.4, z, rnd() * 6.3, k[1] * (0.85 + rnd() * 0.4)]);
  }
  for (let i = 3; i < n; i += 12) for (const s of [-1, 1]) { const [x, y, z] = side(i, s * (LIM + 1.3)), [hx, hy, hz] = side(i, s * (LIM - 1)); lamps.push([x, y - 0.3, z, T.h[i] + (s < 0 ? Math.PI : 0), 1]); glows.push([hx, hy + 8.5, hz, 0xffb469, 3.0]); heads.push({ x: hx, y: hy + 8.5, z: hz }); }
  if (C.bulbs !== false) { // strings of bulbs from lamp post to lamp post, across the street and back
    const bulbs = [], wire = [], cols = [0xffb347, 0xffb347, 0xffd9a0, 0xff5470, 0x47c8ff, 0x55e08a];
    const hang = (i, j, s) => { const a = side(i, s * (LIM + 1.2)), b = side(j, -s * (LIM + 1.2)), N = 20; let last; for (let k = 0; k <= N; k++) { const t = k / N, p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + 8.3 - Math.sin(t * Math.PI) * 1.15, a[2] + (b[2] - a[2]) * t]; if (last) wire.push(...last, ...p); last = p; if (k && k < N) bulbs.push([p[0], p[1] - 0.1, p[2], 0, 1, cols[(k + i) % 6]]); } };
    for (let i = 3; i + 12 < n; i += 12) if (wild(T.x[i], T.z[i]) < 0.35 && wild(T.x[i + 12], T.z[i + 12]) < 0.35) { hang(i, i, 1); hang(i, i + 12, (i / 12 | 0) % 2 ? 1 : -1); }
    const w = new THREE.BufferGeometry(); w.setAttribute('position', new THREE.Float32BufferAttribute(wire, 3)); root.add(new THREE.LineSegments(w, new THREE.LineBasicMaterial({ color: 0x0a0b10 })));
    const m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.085, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }), bulbs.length), M = new THREE.Matrix4(), C = new THREE.Color(); bulbs.forEach(([x, y, z, , , c], i) => { m.setMatrixAt(i, M.makeTranslation(x, y, z)); m.setColorAt(i, C.set(c).multiplyScalar(isNight ? 1.6 : 0.7)); glows.push([x, y, z, C.set(c).multiplyScalar(0.5).clone(), 0.85]); }); m.frustumCulled = false; root.add(m);
  }
  if (palms.length) { const tr = [], lv = []; for (let i = 0; i < 6; i++) tr.push(new THREE.CylinderGeometry(0.17, 0.21, 1.35, 7).translate(Math.sin(i * 0.25) * 0.3, 0.65 + i * 1.3, 0));
    for (let f = 0; f < 11; f++) { const g = new THREE.PlaneGeometry(0.95, 3.4, 2, 5), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = p.getY(i) / 3.4 + 0.5, x = p.getX(i); p.setXYZ(i, x * (1 - v * 0.75) * (v < 0.1 ? 0.4 : 1), 0.95 * Math.sin(v * 2.1) - v * v * 1.7 - Math.abs(x) * 0.5, v * 3.1); } g.rotateY((f / 11) * Math.PI * 2 + (f % 2) * 0.1).translate(0.28, 8.0 + (f % 2) * 0.25, 0); g.computeVertexNormals(); lv.push(g); }
    inst(mergeGeometries(tr), pbr('bark', { color: 0x8a6f52 }), palms); inst(mergeGeometries(lv), pbr('leaf', { color: 0x5b7f3c, side: THREE.DoubleSide }), palms); }
  { const a = new THREE.CylinderGeometry(0.09, 0.14, 9, 8).translate(0, 4.5, 0), b = new THREE.BoxGeometry(2.8, 0.12, 0.16).translate(1.3, 9, 0); inst(mergeGeometries([a, b]), mats.steel, lamps); inst(new THREE.BoxGeometry(1.1, 0.1, 0.3).translate(2.3, 8.9, 0), pbr('lamp', { color: 0xf4f4ee, emissive: 0xffc98a, emissiveIntensity: 5 * night }), lamps, false); }
  for (const [k, list] of Object.entries(plants)) if (k !== 'palm' && list.length) for (const [geo, mat, cast] of TREES[k](C)) inst(geo, mat, list, cast);
  if (shrubs.length) inst(new THREE.IcosahedronGeometry(1, 0).scale(1.1, 0.7, 1), pbr('leaf', { color: 0x7d8548, flatShading: true }), shrubs); if (rocks.length) inst(new THREE.DodecahedronGeometry(1.2, 0).scale(1.3, 0.7, 1), pbr('rock', { color: C.rock || 0xa88462, flatShading: true }), rocks);

  // corner arrows on the outside of every real bend
  { const t = canvasTex(256, 128, (k) => { k.fillStyle = '#c8202f'; k.fillRect(0, 0, 256, 128); k.fillStyle = '#fff'; for (const x of [30, 105, 180]) { k.beginPath(); k.moveTo(x, 18); k.lineTo(x + 22, 18); k.lineTo(x + 56, 64); k.lineTo(x + 22, 110); k.lineTo(x, 110); k.lineTo(x + 34, 64); k.fill(); } }, false);
    const L = [], R = []; for (let i = 0; i < n; i += 7) { const k = T.k[i]; if (Math.abs(k) < 0.0085) continue; const s = k > 0 ? 1 : -1, [x, y, z] = side(i, s * (LIM + 0.9)); (k > 0 ? L : R).push([x, y + 1.75, z, T.h[i] + Math.PI + s * 0.45, 1]); }
    const mk = (flip) => { const g = new THREE.PlaneGeometry(3.6, 1.7); if (flip) { const u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setX(i, 1 - u.getX(i)); } return g; };
    const mat = pbr('sign', { emissive: 0xffffff, emissiveIntensity: isNight ? 0.85 : 0.3, emissiveMap: t, map: t, side: THREE.DoubleSide }); if (R.length) inst(mk(false), mat, R); if (L.length) inst(mk(true), mat, L); }
  // gantries
  const sign = (i, text, bg, fg) => { const [x, y, z] = side(i, 0), grp = new THREE.Group(); grp.position.set(x, y, z); grp.rotation.y = T.h[i];
    const t = canvasTex(1024, 128, (k) => { k.fillStyle = bg; k.fillRect(0, 0, 1024, 128); k.fillStyle = fg; k.font = 'italic 900 92px "Saira Condensed", Impact, sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(text, 512, 70); }, false);
    const b = new THREE.Mesh(new THREE.BoxGeometry(2 * T.lim + 1.6, 3, 0.6), [0, 1, 2, 3].map(() => mats.steel).concat([pbr('sign', { emissive: 0xffffff, emissiveIntensity: isNight ? 0.85 : 0.3, emissiveMap: t, map: t }), pbr('sign', { emissive: 0xffffff, emissiveIntensity: isNight ? 0.85 : 0.3, emissiveMap: t, map: t })])); b.position.y = 8.2; grp.add(b);
    for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.7, 9.6, 0.7), mats.steel); p.position.set(s * (T.lim + 0.6), 4.6, 0); grp.add(p); } root.add(grp); };
  C.gantries.forEach(([t, bg, fg], i) => sign(i ? T.at(Math.round(n * (i === 1 ? 0.36 : 0.72))) : 1, t, bg, fg));

  let lights = null; if (isNight) { root.add(glowPoints(glows, glow), lampCones(heads)); lights = new SignLights(root, signs); }
  scene.add(root); let heading = null;
  return {
    id, night: isNight, rain, root, sky, glow, lights, signs, boards, heads, atlas,
    update(t, car, dt) {
      sky.position.set(car.x, 0, car.z); lights?.update(car.x, car.z, dt);
      if (isNight) { // the warm glow stays at the far end of the street you are driving along
        const want = T.h[T.at(car.i + 45)]; if (heading === null) heading = want; heading += Math.atan2(Math.sin(want - heading), Math.cos(want - heading)) * (1 - Math.exp(-dt * 0.9));
        sky.material.uniforms.street.value.set(Math.sin(heading), Math.cos(heading)); scene.environmentRotation.set(0, heading, 0); } else scene.environmentRotation.set(0, 0, 0);
      rip?.offset.set(t * 0.012, t * 0.02); kit.tick?.(t);
      if (train) { const { x0, x1 } = train.userData, w = x1 - x0; train.position.x = x0 - 400 + ((t * 24) % (w + 800)); train.visible = train.position.x > x0 + 8 && train.position.x + 62 < x1; }
    },
    dispose() { // give all graphics memory back before the next city
      scene.remove(root); const seen = new Set(), drop = (o) => { if (o && !seen.has(o)) { seen.add(o); o.dispose?.(); } };
      root.traverse((o) => { if (o.isInstancedMesh) o.dispose(); if (o.isLight) o.shadow?.dispose?.(); drop(o.geometry); for (const m of [].concat(o.material ?? [])) { for (const k of ['map', 'roughnessMap', 'metalnessMap', 'bumpMap', 'alphaMap', 'emissiveMap']) if (!m[k]?.userData.keep) drop(m[k]); drop(m); } });
      drop(atlas); drop(this.env);
    },
    env: scene.environment,
  };
}
