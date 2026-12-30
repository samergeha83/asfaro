// What makes each city itself: colours, daylight, shop names, landmarks and the buildings along the road.
// build(k) places landmarks with the kit from city.js; building(k, x, z, h, o) places one ordinary building, o metres from the road.
const ss = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const pick = (k, l) => l[(k.rnd() * l.length) | 0];
const dunes = (x, z, d) => { const far = ss(60, 500, d), r = Math.sin(x * 0.021 + Math.sin(z * 0.013) * 2.1) * 0.5 + 0.5, q = Math.sin(z * 0.03 + x * 0.011) * 0.5 + 0.5; return r * r * 15 + q * q * 8 + far * 26 * Math.pow(Math.sin(x * 0.006 + z * 0.0045) * 0.5 + 0.5, 2); };
const roll = (x, z, a) => a * (0.5 + 0.5 * Math.sin(x * 0.011 + Math.sin(z * 0.009) * 1.7)) * (0.6 + 0.4 * Math.sin(z * 0.017 + 1));
// a tower with a stepped or pointed top
function highrise(k, x, z, h0, kinds, H, y = 0) {
  const { rnd } = k, w = 18 + rnd() * 15, d = 18 + rnd() * 15; if (!k.claim(x, z, Math.hypot(w, d) / 2)) return; const m = pick(k, kinds), ry = h0 + (rnd() < 0.15 ? 0.4 : 0), s = rnd();
  if (s < 0.45) { k.box(m, w, H * 0.72, d, x, y, z, ry); k.box(m, w * 0.74, H * 0.28, d * 0.74, x, y + H * 0.72, z, ry); k.box('steel', 0.9, 14, 0.9, x, y + H, z); }
  else { k.box(m, w, H, d, x, y, z, ry); k.box('steel', w * 1.03, 1.6, d * 1.03, x, y + H, z, ry); k.box('concrete', w * 0.45, 4, d * 0.45, x, y + H + 1.6, z, ry); }
  k.shops(w * 1.2, 6.5, d * 1.2, x, z, ry, y);
}
// a lower house block with shops below and, if asked, a pitched roof
function block(k, x, z, ry, { mats, h, w = [16, 26], d = [13, 18], roof, shop = true, tank }) {
  const { rnd } = k, W = w[0] + rnd() * (w[1] - w[0]), D = d[0] + rnd() * (d[1] - d[0]); if (!k.claim(x, z, Math.max(W, D) * 0.56)) return; const H = h[0] + rnd() * (h[1] - h[0]), y = k.groundY(x, z), m = pick(k, mats);
  k.box(m, W, H + 5, D, x, y - 5, z, ry); if (shop) k.shops(W * 1.05, 5.2, D * 1.05, x, z, ry, y);
  if (roof) k.frustum(roof[0], W * 1.06, D * 1.06, roof[1], x, y + H, z, ry, roof[2], roof[3] ?? roof[2]); else { k.box('concrete', W * 1.02, 0.9, D * 1.02, x, y + H, z, ry); if (tank) { k.cyl(tank, 1.2, 1.2, 2.2, x + 3, y + H + 0.8, z - 2, 10); k.box('concrete', 4, 3, 4, x - 4, y + H + 0.8, z + 1, ry); } }
}
const minaret = (k, mat, x, y, z, h, r = 1.7) => { k.cyl(mat, r, r * 1.25, h * 0.6, x, y, z, 10); k.cyl(mat, r * 1.7, r * 1.4, 1.4, x, y + h * 0.6, z, 12); k.cyl(mat, r * 0.75, r * 0.85, h * 0.24, x, y + h * 0.61, z, 10); k.cyl(mat, r * 1.25, r, 1, x, y + h * 0.85, z, 12); k.cyl(mat, 0.05, r * 0.85, h * 0.14, x, y + h * 0.86, z, 10); };
const boat = (k, x, z, s, sail) => { const g = new k.THREE.BoxGeometry(9 * s, 1.5 * s, 2.8 * s), p = g.attributes.position; for (let i = 0; i < p.count; i++) { if (p.getX(i) > 0) p.setZ(i, p.getZ(i) * 0.25); if (p.getY(i) < 0) { p.setZ(i, p.getZ(i) * 0.6); p.setX(i, p.getX(i) * 0.85); } } g.computeVertexNormals(); k.put('sail', g.translate(x, -1.8, z)); if (sail) { k.bar('wood', [x, -1, z], [x, 13 * s, z], 0.25); const t = new k.THREE.BufferGeometry(); t.setAttribute('position', new k.THREE.Float32BufferAttribute([x - 4 * s, 0, z, x + 0.2, 13 * s, z, x + 3.4 * s, 0.6, z + 0.6], 3)); t.setAttribute('uv', new k.THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0], 2)); t.computeVertexNormals(); k.put('sail', t); } else k.box('sail', 3 * s, 1.5 * s, 1.9 * s, x - s, -1, z); };
const WOOD = { wood: ['bark', { color: 0x6b4a2e }] };
const palmTree = (de) => (de < 0.4 ? ['palm', 1] : null);

export const THEMES = {
  dubai: {
    blurb: 'Glass towers, the sea and a loop through the dunes.', photo: { i: 0.965, back: 26, up: 6, off: 5, look: 60, lift: 16 },
    day: { top: 0x2f6fb8, haze: 0xd6cdbd, sun: 0xfff0d8, dir: [0.45, 0.72, 0.52], gnd: 0xb89a72, water: 0x1d7f92 },
    ground: [0xa99a88, 0xd99a5b, 0xe8cda0], verge: 0xc4a47c, shoulder: 0xb8a68d, wall: '#0d5b63', water: 'sea',
    wild: (x, z) => Math.max(ss(-330, -470, z + 40 * Math.sin(x * 0.01)), ss(-560, -700, x), ss(480, 640, x) * ss(60, -80, z)),
    hill(x, z, d) { const m = this.wild(x, z); return m > 0 ? m * dunes(x, z, d) : 0; },
    names: ['PALM GRILL', 'مقهى النخيل', 'GOLD SOUK', 'عطور الخليج', 'MARINA CAFE', 'سوق التمور', 'SILK & LINEN', 'إلكترونيات', 'DHOW BOOKS', 'حلويات', 'NIGHT MARKET', 'صيدلية', 'SPICE HOUSE', 'أزياء', 'TURBO TYRES', 'شاي كرك'],
    gantries: [['ASFARO   DUBAI', '#c8202f', '#fff7ea'], ['DESERT LOOP', '#e0a63c', '#2b1420'], ['MARINA  600 m', '#0d5b63', '#fff7ea']],
    streetTree: palmTree, rows: { off: [32, 82, 128], jitter: 8, fill: 260 },
    building(k, x, z, h, o) {
      if (o < 40 && Math.abs(x) < 370 && z > -48) z -= 16; const { rnd, box, cyl, put, THREE } = k, w = 18 + rnd() * 16, d = 18 + rnd() * 16; if (!k.claim(x, z, Math.hypot(w, d) / 2)) return;
      const ry = h + (rnd() < 0.2 ? 0.4 : 0), m = pick(k, ['teal', 'blue', 'bronze', 'white', 'sandy', 'teal', 'blue']); let H = (45 + Math.pow(rnd(), 1.7) * 190) * (o < 40 ? 0.62 : 0.95); if (m === 'sandy' || m === 'white') H = Math.min(H, 85); const s = rnd();
      if (s < 0.2) { cyl(m, w / 2, w / 2, H, x, 0, z, 26); cyl('steel', w / 2 - 3, w / 2, 5, x, H, z, 26); }
      else if (s < 0.55) { box(m, w, H * 0.72, d, x, 0, z, ry); box(m, w * 0.74, H * 0.28, d * 0.74, x, H * 0.72, z, ry); box('steel', 1.2, 22, 1.2, x, H, z); }
      else { box(m, w, H, d, x, 0, z, ry); box('steel', w * 1.03, 2, d * 1.03, x, H, z, ry); box('concrete', w * 0.45, 5, d * 0.45, x, H + 2, z, ry); if (H > 120) put('steel', new THREE.ConeGeometry(w * 0.42, 34, 4).rotateY(Math.PI / 4 + ry).translate(x, H + 24, z)); }
      k.shops(w * 1.25, 7, d * 1.25, x, z, ry); },
    build(k) {
      const { box, cyl, put, taken, THREE, rnd } = k;
      { const X = 60, Z = -190; taken.push([X, Z, 62]); cyl('concrete', 58, 60, 2, X, 0, Z, 40); // the needle: tallest tower, visible from the whole lap
        for (let t = 0; t < 21; t++) { const a = ((t % 3) * Math.PI * 2) / 3 + 0.5, top = 95 + t * 14.5, out = 27 - t * 1.15, r = 11 - t * 0.33; cyl('blue', r, r, top, X + Math.cos(a) * out, 0, Z + Math.sin(a) * out, 18); cyl('steel', r + 0.25, r + 0.25, 1.4, X + Math.cos(a) * out, top, Z + Math.sin(a) * out, 18); }
        cyl('blue', 9, 14, 410, X, 0, Z, 18); cyl('steel', 3.2, 6, 60, X, 410, Z, 12); cyl('steel', 0.3, 2.2, 75, X, 470, Z, 8); }
      { const X = 170, Z = 235, N = 30, H = 190, pos = [], P = [], I = (i, j) => pos[i * 11 + j]; cyl('concrete', 62, 70, 9, X, -7, Z, 36); // sail hotel on its island
        for (let i = 0; i <= N; i++) { const t = i / N, w = 46 * Math.pow(1 - t, 0.62) + 3; for (let j = 0; j <= 10; j++) { const a = (j / 10) * Math.PI - Math.PI / 2; pos.push([X - 20 + Math.cos(a) * w * 0.95, 2 + t * H, Z + Math.sin(a) * w * 0.62]); } }
        for (let i = 0; i < N; i++) for (let j = 0; j < 10; j++) P.push(...I(i, j), ...I(i + 1, j), ...I(i, j + 1), ...I(i, j + 1), ...I(i + 1, j), ...I(i + 1, j + 1));
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.computeVertexNormals(); put('sail', g);
        box('teal', 5, H * 0.86, 40, X - 21, 0, Z); box('sail', 4, H + 40, 4, X - 23, 2, Z); cyl('steel', 11, 5, 3, X - 34, 178, Z, 24); }
      { const X = 20, Z = -735; taken.push([X, Z, 70]); box('gold', 13, 150, 9, X - 46, 0, Z); box('gold', 13, 150, 9, X + 46, 0, Z); box('gold', 105, 13, 9, X, 138, Z); box('gold', 105, 14, 9, X, 0, Z); // golden frame in the desert
        put('steel', new THREE.TorusGeometry(26, 11, 20, 48).scale(1.25, 0.92, 1).rotateY(0.5).translate(-270, 40, -120)); taken.push([-270, -120, 52]); cyl('concrete', 40, 44, 9, -270, 0, -120, 30); cyl('dark', 24, 34, 12, -270, 8, -120, 24); }
      if (k.claim(-120, -95, 24)) k.twisted('bronze', 28, 235, -120, -95, 1.55); if (k.claim(270, -95, 24)) k.twisted('teal', 27, 205, 270, -95, -1.3);
      for (let i = 0; i < 70; i++) { const x = rnd() < 0.5 ? 620 + rnd() * 500 : -760 - rnd() * 500; box(pick(k, ['teal', 'blue', 'bronze', 'white', 'sandy']), 26 + rnd() * 20, 50 + rnd() * 170, 26 + rnd() * 20, x, -6, 20 - rnd() * 260); }
      k.railway(-27, -350, 350); put('gold', new THREE.SphereGeometry(1, 36, 14, 0, Math.PI * 2, 0, Math.PI / 2).scale(38, 13, 9).translate(80, 8, -27)); taken.push([80, -27, 10]); for (let x = 52; x <= 108; x += 7) box('dark', 2.2, 4, 18.4, x, 9, -27);
      for (let i = 0; i < 130; i++) { const x = -330 + rnd() * 760, z = 34 + rnd() * 26; if (Math.abs(x - k.grandX) < 62 && z < 42) continue; k.plant('palm', x, z, 0.9 + rnd() * 0.5); }
      for (let i = 0; i < 900 && k.shrubs.length < 420; i++) { const x = -900 + rnd() * 1700, z = -330 - rnd() * 620; if (k.wild(x, z) < 0.6 || k.near(x, z, 4)[0] < 16) continue; (rnd() < 0.7 ? k.shrubs : k.rocks).push([x, k.groundY(x, z) - 0.1, z, rnd() * 6, 0.6 + rnd() * 1.6]); }
    },
  },

  beirut: {
    blurb: 'The seafront, then up between the houses on the hill.', photo: { i: 0.99, back: 24, up: 6, off: -5, look: 60, lift: 11 },
    day: { top: 0x2a74c4, haze: 0xc9d6df, sun: 0xfff2dc, dir: [0.5, 0.7, 0.5], gnd: 0xa09078, water: 0x1a6e94, cover: 0.3 },
    ground: [0xb0a390, 0x8f9a5e, 0xd9c49c], verge: 0xbfae92, shoulder: 0xb0a288, wall: '#1f6f4f', water: 'sea', dusty: 0.8, leaf: 0x6a8a48, rock: 0xcdb48c,
    wild: (x, z) => Math.max(ss(-470, -620, z), ss(620, 760, Math.abs(x))),
    hill: (x, z) => 24 * ss(-60, -380, z) + 150 * ss(-430, -1000, z) + roll(x, z, 10) * ss(-300, -500, z),
    names: ['CAFÉ CORNICHE', 'منقوشة', 'ROSE DES SABLES', 'فلافل الحي', 'CEDAR BOOKS', 'حلويات الأرز', 'LE PETIT PAIN', 'صيدلية', 'BYBLOS JEANS', 'مقهى البحر', 'SOUK EL TAYEB', 'أزياء ليلى', 'MOONLIGHT BAR', 'عصير طازج', 'TURBO TYRES', 'مكتبة المدينة'],
    gantries: [['ASFARO   BEIRUT', '#c8202f', '#fff7ea'], ['HILLSIDE', '#1f6f4f', '#fff7ea'], ['CORNICHE  700 m', '#155a8a', '#fff7ea']],
    facades: { cream: [[205, 14, 30], '#e6d3b0', 11, false, [9, 6, 9, 6]], ochre: [[205, 14, 28], '#d9a872', 12, false, [9, 5, 9, 7]], rose: [[205, 12, 30], '#dcb3a0', 13, false, [8, 6, 8, 6]], pale: [[205, 16, 32], '#efeade', 14, false, [3, 8, 3, 6]] },
    plain: { tile: ['building', { color: 0xb5502f }], azure: ['building', { color: 0x2f7fb6, roughness: 0.4 }], stone: ['building', { color: 0xe0c391 }], cliff: ['rock', { color: 0xcfae80, flatShading: true }], ...WOOD },
    streetTree: (de, i, s) => (de < 0.4 ? (i % 2 ? ['tree', 0.9] : ['palm', 1]) : i % 3 ? ['cedar', 0.8] : ['tree', 1]), rows: { off: [30, 58, 92, 130], jitter: 5, every: 8, fill: 420 },
    building(k, x, z, h, o) { const r = k.rnd(); if (z > -215 && r < 0.16 && o > 40) return highrise(k, x, z, h, ['teal', 'pale', 'blue'], 50 + k.rnd() * 85, k.groundY(x, z) - 1); const low = r > 0.55; block(k, x, z, h, { mats: ['cream', 'ochre', 'rose', 'pale', 'cream'], h: low ? [9, 15] : [16, 34], roof: low ? ['tile', 4.5, 0.12, 0.35] : null, shop: o < 40, tank: 'steel' }); },
    build(k) {
      const { box, cyl, dome, taken, put, THREE, rnd } = k;
      { const X = 40, Z = -120, y = k.groundY(X, Z); taken.push([X, Z, 46]); box('stone', 74, 6, 60, X, y - 4, Z); box('stone', 50, 20, 44, X, y + 2, Z); cyl('stone', 15, 15, 8, X, y + 21, Z, 28); dome('azure', 15.4, X, y + 29, Z, 1.1, 32); cyl('gold', 0.1, 0.5, 6, X, y + 45, Z, 8); // blue-domed mosque
        for (const [a, b] of [[-1, -1], [1, 1], [-1, 1], [1, -1]]) { dome('azure', 6, X + a * 17, y + 22, Z + b * 14, 1, 20); minaret(k, 'stone', X + a * 31, y + 2, Z + b * 26, 66); } for (let x = -20; x <= 20; x += 8) box('dark', 4, 10, 0.6, X + x, y + 4, Z + 22); }
      { const X = 145, Z = -95, y = k.groundY(X, Z); if (k.claim(X, Z, 20)) { box('stone', 18, 16, 30, X, y - 2, Z); k.frustum('tile', 19, 31, 8, X, y + 14, Z, 0, 0.02, 1); box('stone', 8, 40, 8, X - 13, y - 2, Z + 10); k.frustum('tile', 9, 9, 9, X - 13, y + 38, Z + 10, 0, 0.02); box('dark', 3, 5, 8.3, X - 13, y + 27, Z + 10); } } // stone church with a bell tower
      for (const [X, Z, w, h, hole] of [[95, 175, 30, 40, 1], [150, 190, 17, 34, 0]]) { // the two sea rocks, one with an arch
        const g = new THREE.IcosahedronGeometry(1, 4), p = g.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const q = 1 + 0.12 * Math.sin(x * 9 + y * 13) + 0.1 * Math.sin(z * 11 - y * 7); y = Math.max(-0.4, Math.min(0.92, y * 1.25)); const n = 1 - 0.22 * ss(0.1, -0.4, y); p.setXYZ(i, X + x * w * q * n, y * h * 0.95 + 3, Z + z * w * 0.55 * q * n); }
        g.computeVertexNormals(); put('cliff', g); if (hole) put('dark', new THREE.CylinderGeometry(7.5, 8.5, w * 1.35, 18).rotateX(Math.PI / 2).scale(1, 1.5, 1).translate(X + 3, 5, Z)); }
      { const X = -230, Z = 78; for (let i = 0; i < 6; i++) cyl(i % 2 ? 'dark' : 'sail', 3.6 - i * 0.32, 3.9 - i * 0.32, 6.5, X, -4 + i * 6.5, Z, 18); cyl('steel', 3.4, 2.4, 1.2, X, 35, Z, 18); cyl('dark', 1.6, 1.6, 3.4, X, 36, Z, 14); dome('tile', 2, X, 39.4, Z); } // lighthouse
      for (let i = 0; i < 14; i++) boat(k, 220 + (i % 7) * 26, 122 + (i / 7 | 0) * 34 + rnd() * 6, 1 + rnd() * 0.7, i % 2);
      k.mountain(-300, -1650, 1100, 420, 0x7f8a78, 0.32); k.mountain(620, -1700, 1200, 520, 0x7b8779, 0.38); k.mountain(1500, -1300, 900, 330, 0x808a76, 0.2);
      for (let x = -380; x < 480; x += 13) { if (Math.abs(x - k.grandX) > 62) k.plant('palm', x, 27, 1.05); } k.forest('cedar', 170, [-700, 700, -900, -430], 18, [0.8, 1.7]); k.forest('tree', 260, [-600, 640, -480, -30], 10, [0.8, 1.2]);
    },
  },

  cairo: {
    blurb: 'Out of the city and around the pyramids.', photo: { i: 0.36, back: 26, up: 7, off: 5, look: 70, lift: 14 },
    day: { top: 0x3b7fc4, haze: 0xe6d3ad, sun: 0xffeccb, dir: [0.35, 0.62, 0.6], gnd: 0xc29a62, water: 0x3d7c74, cover: 0.15 },
    ground: [0xbd9f74, 0xdcab66, 0x7f9150], verge: 0xd0a86c, shoulder: 0xcaa671, wall: '#7a2d1c', water: 'river', rock: 0xc79f6a, signGap: 9,
    wild: (x, z) => Math.max(ss(-105, -170, z), ss(430, 560, Math.abs(x))),
    hill(x, z, d) { const m = this.wild(x, z); return m > 0 ? m * dunes(x, z, d) * 0.62 : 0; },
    names: ['NILE COFFEE', 'كشري الملك', 'KHAN BAZAAR', 'عطور النيل', 'PAPYRUS SHOP', 'فول وطعمية', 'SPHINX SILVER', 'صيدلية', 'LOTUS FABRICS', 'مقهى الفيشة', 'SUN BOAT TOURS', 'قصب السكر', 'ALABASTER', 'حلويات القاهرة', 'TURBO TYRES', 'نحاس وفوانيس'],
    gantries: [['ASFARO   CAIRO', '#c8202f', '#fff7ea'], ['PYRAMIDS', '#e0a63c', '#2b1420'], ['NILE ROAD  500 m', '#7a2d1c', '#fff7ea']],
    facades: { brick: [[205, 12, 24], '#a9764e', 21, false, [9, 7, 9, 7]], mud: [[205, 12, 26], '#c9a274', 22, false, [10, 7, 10, 8]], dusty: [[205, 14, 30], '#d8c39a', 23, false, [6, 7, 6, 6]] },
    plain: { lime: ['rock', { color: 0xdcb87e }], limeTop: ['rock', { color: 0xefe0bd }], stone: ['building', { color: 0xdabf8e }], ...WOOD },
    streetTree: palmTree, rows: { off: [30, 58, 88], jitter: 6, every: 7, fill: 160 },
    building(k, x, z, h, o) { block(k, x, z, h, { mats: ['brick', 'mud', 'dusty', 'mud'], h: [12, 34], shop: o < 40, tank: 'steel' }); },
    build(k) {
      const { box, cyl, put, taken, THREE, rnd, dome } = k;
      const pyramid = (X, Z, w, h, cap) => { const y = Math.min(k.groundY(X - w / 2, Z), k.groundY(X + w / 2, Z), k.groundY(X, Z)) - 3; taken.push([X, Z, w * 0.72]); const N = 34; for (let i = 0; i < N; i++) { const t = i / N, W = w * (1 - t); box(cap && t > 0.8 ? 'limeTop' : 'lime', W, h / N + 0.05, W, X, y + t * h, Z); } }; // built in courses, like the real ones
      pyramid(95, -262, 176, 122, true); pyramid(-20, -760, 230, 152, false); pyramid(740, -430, 190, 128, true); pyramid(255, -700, 70, 44, false); pyramid(330, -735, 60, 38, false); pyramid(-560, -420, 130, 84, false);
      { const X = -120, Z = -215, y = k.groundY(X, Z) - 1; taken.push([X, Z, 34]); // the sphinx, looking at the start straight
        box('lime', 15, 11, 42, X, y, Z - 12); put('lime', new THREE.SphereGeometry(9, 18, 12).scale(1, 0.8, 1.3).translate(X, y + 9, Z - 28)); for (const s of [-1, 1]) box('lime', 4.4, 5, 30, X + s * 5.4, y, Z + 20); box('lime', 11, 18, 10, X, y, Z + 6); k.frustum('limeTop', 15, 9, 13, X, y + 14, Z + 6, 0, 0.62, 0.8); put('lime', new THREE.SphereGeometry(4.6, 18, 14).scale(0.95, 1.25, 1).translate(X, y + 21, Z + 9.6)); }
      { const X = 150, Z = -68, y = 0; if (k.claim(X, Z, 26)) { box('stone', 40, 15, 28, X, y, Z); cyl('stone', 9, 9, 6, X, y + 15, Z, 24); dome('stone', 9.3, X, y + 21, Z, 1.25, 28); for (const s of [-1, 1]) minaret(k, 'stone', X + s * 22, y, Z + 12, 58, 1.9); for (let x = -14; x <= 14; x += 7) box('dark', 3.4, 9, 0.5, X + x, y + 2, Z + 14); } }
      { const X = -210, Z = 330; k.lattice('stone', X, 0, Z, 150, (t) => 9 - 3.5 * Math.sin(t * 3.1), 14, 1.6); cyl('stone', 11, 7, 9, X, 150, Z, 20); cyl('steel', 0.4, 1.5, 24, X, 159, Z, 8); } // river tower
      for (let i = 0; i < 60; i++) { const x = -800 + i * 27, z = 300 + rnd() * 120; box(pick(k, ['brick', 'mud', 'dusty', 'white']), 20 + rnd() * 14, 18 + rnd() * 60, 20, x, -2, z); }
      for (let i = 0; i < 9; i++) boat(k, -330 + i * 92 + rnd() * 30, 125 + rnd() * 70, 1.5, true);
      for (let i = 0; i < 230; i++) { const x = -480 + rnd() * 1000, z = 27 + rnd() * 30; if (Math.abs(x - k.grandX) > 62 || z > 44) k.plant('palm', x, z, 0.85 + rnd() * 0.5); } k.forest('bush', 220, [-500, 560, 34, 66], 2, [0.6, 1.2]); k.forest('palm', 60, [-300, 420, -520, -130], 14, [0.8, 1.2], (x, z) => Math.sin(x * 0.03) * Math.sin(z * 0.04) > 0.55);
      for (let i = 0; i < 700 && k.rocks.length < 260; i++) { const x = -900 + rnd() * 1800, z = -130 - rnd() * 820; if (k.near(x, z, 4)[0] > 16) k.rocks.push([x, k.groundY(x, z) - 0.2, z, rnd() * 6, 0.4 + rnd() * 1.5]); }
      for (let i = 0; i < 8; i++) { const [x, , z] = k.side(k.at(300 - i * 9, -545), (k.T.lim + 13) * (i % 2 ? 1 : -1)), y = k.groundY(x, z); camel(k, x, y, z, rnd() * 6); }
    },
  },

  paris: {
    blurb: 'Boulevards, the iron tower and a drive through the arch.', photo: { i: 0.755, back: 30, up: 7, off: -4, look: 70, lift: 24 },
    day: { top: 0x3f7fc0, haze: 0xcfd6dc, sun: 0xfff0da, dir: [-0.5, 0.66, 0.55], gnd: 0x8b8a78, water: 0x3f6a64, cover: 0.5 },
    ground: [0xa39f96, 0x7f9a52, 0xa8a294], verge: 0xaaa595, shoulder: 0x86985c, wall: '#1d3f72', water: 'river', dusty: 0.35, leaf: 0x5f8a3c, bush: 0x4c7a34,
    wild: (x, z) => Math.max(1 - ss(105, 135, Math.hypot((x + 70) * 0.75, z + 180)), ss(-760, -900, z), ss(700, 860, Math.abs(x))),
    hill: (x, z) => 5 * ss(-300, -560, z) + 44 * Math.exp(-(((x + 560) / 130) ** 2) - (((z + 470) / 130) ** 2)),
    names: ['CAFÉ DU PONT', 'BOULANGERIE', 'FROMAGERIE', 'LIBRAIRIE LUNE', 'PÂTISSERIE', 'FLEURS DE MAI', 'LE BISTROT', 'PHARMACIE', 'MODE & SOIE', 'VINS DU QUAI', 'CHOCOLATS', 'BRASSERIE', 'TABAC', 'CRÊPERIE', 'TURBO PNEUS', 'ANTIQUITÉS'],
    gantries: [['ASFARO   PARIS', '#c8202f', '#fff7ea'], ['L\'ARC  400 m', '#1d3f72', '#fff7ea'], ['LES QUAIS', '#e0a63c', '#2b1420']],
    facades: { stone1: [[210, 14, 30], '#e3d6ba', 31, false, [10, 3, 10, 4]], stone2: [[210, 14, 28], '#d9caa8', 32, false, [10, 2, 10, 5]], stone3: [[210, 14, 32], '#ece3cf', 33, false, [9, 3, 9, 4]] },
    plain: { slate: ['building', { color: 0x59646f, roughness: 0.6 }], iron: ['steel', { color: 0x8a6a4c, roughness: 0.6, metalness: 0.35 }], arch: ['building', { color: 0xe0d2b2 }], glassy: ['glass', { color: 0x9fc0cc, metalness: 0.4 }], ...WOOD },
    streetTree: (de) => ['tree', de < 0.4 ? 1 : 1.2], rows: { off: [30, 60, 94, 130], jitter: 3, every: 9, fill: 330 },
    building(k, x, z, h, o) { if (o === 200 && Math.hypot(x - 640, z + 520) < 170) return highrise(k, x, z, h, ['blue', 'teal', 'white'], 90 + k.rnd() * 90, 0); block(k, x, z, h, { mats: ['stone1', 'stone2', 'stone3'], h: [18, 23], w: [23, 28], d: [14, 17], roof: ['slate', 6.5, 0.82, 0.55], shop: o < 40 }); },
    build(k) {
      const { box, cyl, dome, taken, bar, rnd } = k;
      { const X = -70, Z = -180; taken.push([X, Z, 92]); const half = (t) => 5 + 57 * Math.pow(1 - Math.min(1, t * 1.02), 2.5) + 3 * (1 - t); // the iron tower
        k.lattice('iron', X, 0, Z, 292, (t) => Math.max(2.2, half(t) * (t > 0.9 ? 0.6 : 1)), 24, 5.2); for (const [y, r, h] of [[57, 40, 7], [116, 24, 6], [276, 8, 7]]) { box('iron', r * 2, h, r * 2, X, y, Z); box('dark', r * 2.04, h * 0.45, r * 2.04, X, y + h * 0.3, Z); } cyl('iron', 0.5, 3, 34, X, 283, Z, 8);
        for (const [dx, dz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { let p; for (let i = 0; i <= 14; i++) { const a = (i / 14) * Math.PI, u = Math.cos(a) * 43, y = 12 + Math.sin(a) * 41, q = [X + (dz ? u : dx * 50), y, Z + (dx ? u : dz * 50)]; if (p) bar('iron', p, q, 2); p = q; } } // the four arches at its feet
        for (const [a, b] of [[-1, -1], [1, 1], [-1, 1], [1, -1]]) box('concrete', 20, 5, 20, X + a * 60, -1, Z + b * 60); }
      { const i = k.at(10, -607), [x, y, z] = k.side(i, 0), h = k.T.h[i], c = Math.cos(h), s = Math.sin(h), at = (o, u) => [x - c * o + s * u, z + s * o + c * u], L = k.T.lim; // the arch stands over the road
        for (const q of [-1, 1]) { const [a, b] = at(q * (L + 10), 0); taken.push([a, b, 20]); box('arch', 17, 32, 24, a, y - 1, b, h); box('arch', 19, 2.5, 26, a, y + 12, b, h); box('arch', 19, 2, 26, a, y - 1, b, h); box('dark', 5, 9, 24.4, a, y + 2, b, h); }
        box('arch', 2 * L + 38, 13, 25, x, y + 24, z, h); box('arch', 2 * L + 42, 2.6, 28, x, y + 37, z, h); box('arch', 2 * L + 34, 7, 22, x, y + 39, z, h); for (let t = 0; t < 8; t++) { const a = (t + 0.5) / 8 * Math.PI, o = Math.cos(a) * (L + 1.5), [p, q] = at(o, 0); box('arch', 4.4, 5, 23.5, p, y + 13 + Math.sin(a) * 9, q, h); } }
      { const X = 275, Z = -140; taken.push([X, Z, 40]); k.frustum('glassy', 38, 38, 25, X, 0, Z, 0, 0.01); for (let i = 1; i < 6; i++) { const t = i / 6, w = 38.3 * (1 - t); box('steel', w, 0.35, w, X, t * 25, Z); } for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) bar('steel', [X + a * 19, 0, Z + b * 19], [X, 25, Z], 0.5); box('concrete', 70, 0.8, 70, X, -0.4, Z); }
      { const X = -560, Z = -470, y = k.groundY(X, Z); taken.push([X, Z, 44]); box('sail', 34, 30, 44, X, y - 3, Z); cyl('sail', 10, 10, 14, X, y + 26, Z, 24); dome('sail', 10.5, X, y + 40, Z, 1.7, 28); for (const [a, b] of [[-1, -1], [1, 1], [-1, 1], [1, -1]]) { cyl('sail', 4.5, 4.5, 8, X + a * 13, y + 27, Z + b * 15, 16); dome('sail', 4.8, X + a * 13, y + 35, Z + b * 15, 1.6, 18); } box('dark', 8, 14, 0.6, X, y + 2, Z + 22); } // white domes on the hill
      for (const X of [-330, 230]) { for (let i = 0; i < 5; i++) box('arch', 6, 12, 14, X, -8, 88 + i * 34); box('arch', 11, 2.4, 178, X, 2.6, 156); for (const s of [-1, 1]) box('arch', 0.6, 1.2, 178, X + s * 5.2, 5, 156); } // bridges
      for (let i = 0; i < 46; i++) { const x = -660 + i * 29, z = 290 + (i % 3) * 14; box(['stone1', 'stone2', 'stone3'][i % 3], 25, 22, 16, x, -2, z); k.frustum('slate', 26, 17, 6.5, x, 20, z, 0, 0.82, 0.55); } for (let i = 0; i < 5; i++) boat(k, -240 + i * 110, 140 + (i % 2) * 40, 2.4, false);
      k.forest('tree', 330, [-230, 100, -310, -50], 8, [0.9, 1.4], (x, z) => k.wild(x, z) > 0.5 && Math.abs(x + 70) > 14); k.forest('tree', 200, [-700, 700, -1000, -640], 12, [1, 1.6]); for (let x = -420; x < 460; x += 11) if (Math.abs(x - k.grandX) > 62) k.plant('tree', x, 28, 1.1);
    },
  },

  losangeles: {
    blurb: 'Beach road, downtown and a climb into the hills.', photo: { i: 0.955, back: 26, up: 6, off: 5, look: 60, lift: 13 },
    day: { top: 0x2b78cf, haze: 0xe2cfc0, sun: 0xffe6c4, dir: [0.55, 0.5, 0.6], gnd: 0xa9936c, water: 0x226f92, cover: 0.2 },
    ground: [0xaaa196, 0xb3a05a, 0xe6cf9f], verge: 0xb8a98c, shoulder: 0xb2a274, wall: '#d9591c', water: 'sea', dusty: 0.8, leaf: 0x66833f, bush: 0x7b8446, rock: 0xb08d62,
    wild: (x, z) => Math.max(ss(-330, -440, z + 30 * Math.sin(x * 0.012)), ss(720, 860, Math.abs(x))),
    hill(x, z, d) { return 20 * ss(-270, -430, z) + this.wild(x, z) * (roll(x, z, 26) + 120 * ss(-600, -950, z)); },
    names: ['SUNSET DINER', 'SURF & SKATE', 'TACO CORNER', 'VINYL RECORDS', 'NEON MOTEL', 'BLUE WAVE CAFE', 'DONUT STOP', 'PALM PHARMACY', 'STAR CINEMA', 'BURGER YARD', 'GUITAR HOUSE', 'BEACH BIKES', 'ICE CREAM', 'NIGHT OWL BAR', 'TURBO TYRES', 'COMIC WORLD'],
    gantries: [['ASFARO   LOS ANGELES', '#c8202f', '#fff7ea'], ['CANYON ROAD', '#e0a63c', '#2b1420'], ['BEACH  600 m', '#155a8a', '#fff7ea']],
    facades: { stucco: [[205, 20, 32], '#eadcc4', 41, false, [6, 8, 6, 8]], coral: [[205, 18, 32], '#e0a88c', 42, false, [6, 8, 6, 8]], mint: [[205, 18, 32], '#b9cfc0', 43, false, [6, 8, 6, 8]] },
    plain: { tile: ['building', { color: 0xb9623c }], letters: ['building', { color: 0xf7f5ef }], red: ['steel', { color: 0xc93a2b, metalness: 0.2 }], ...WOOD },
    streetTree: (de) => (de < 0.45 ? ['tallpalm', 1] : null), rows: { off: [30, 62, 96, 134], jitter: 6, every: 8, fill: 330 },
    building(k, x, z, h, o) { const c = Math.hypot(x - 60, (z + 190) * 1.3); if (c < 190 && o > 40) return highrise(k, x, z, h, ['blue', 'teal', 'bronze', 'white'], 60 + (1 - c / 190) * 190 * k.rnd() + 20, 0); const low = k.rnd() < 0.6; block(k, x, z, h, { mats: ['stucco', 'coral', 'mint', 'stucco'], h: low ? [6, 10] : [10, 24], roof: low && k.rnd() < 0.5 ? ['tile', 3, 0.2, 0.5] : null, shop: o < 40 }); },
    build(k) {
      const { box, cyl, taken, bar, THREE, rnd } = k;
      { const X = 60, Z = -190; taken.push([X, Z, 26]); cyl('blue', 21, 21, 215, X, 0, Z, 30); cyl('white', 17, 17, 240, X, 0, Z, 30); cyl('steel', 22, 22, 5, X, 214, Z, 30); cyl('steel', 18, 18, 4, X, 240, Z, 30); } // round-topped tower downtown
      { const text = 'LOS ANGELES', X = 135, Z = -640, F = { L: ['1000', '1000', '1000', '1000', '1111'], O: ['0110', '1001', '1001', '1001', '0110'], S: ['0111', '1000', '0110', '0001', '1110'], A: ['0110', '1001', '1111', '1001', '1001'], N: ['1001', '1101', '1011', '1001', '1001'], G: ['0111', '1000', '1011', '1001', '0111'], E: ['1111', '1000', '1110', '1000', '1111'] }; // white letters on the hillside
        [...text].forEach((ch, i) => F[ch]?.forEach((row, r) => [...row].forEach((b, c) => { if (b === '1') { const x = X + (i - 5) * 17 + c * 3.3, y = Math.max(k.groundY(X + (i - 5) * 17 + 5, Z), 28) + 6 + (4 - r) * 3.6; box('letters', 3.35, 3.65, 1.4, x, y, Z); if (r === 4) bar('wood', [x, y - 14, Z - 1], [x, y, Z - 1], 0.5); } }))); }
      { const X = 175, Z = 128; box('wood', 14, 1.2, 170, X, 2.6, 118); for (let z = 40; z < 205; z += 11) for (const s of [-6, 6]) box('wood', 0.9, 12, 0.9, X + s, -8, z); // pier with a big wheel
        box('wood', 50, 1.2, 40, X, 2.6, Z + 34); const c = [X + 6, 32, Z + 34], R = 25; for (const s of [-2, 2]) { let p; for (let i = 0; i <= 24; i++) { const a = (i / 24) * 6.2832, q = [c[0] + Math.cos(a) * R, c[1] + Math.sin(a) * R, c[2] + s]; if (p) bar('red', p, q, 0.7); p = q; if (i < 24 && i % 2) bar('steel', [c[0], c[1], c[2] + s], q, 0.35); } bar('red', [c[0] - 13, 3, c[2] + s * 2], [c[0], c[1], c[2] + s], 1); bar('red', [c[0] + 13, 3, c[2] + s * 2], [c[0], c[1], c[2] + s], 1); }
        for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.2832 + 0.13; box(['gold', 'letters', 'red'][i % 3], 3, 3, 3.4, c[0] + Math.cos(a) * R, c[1] + Math.sin(a) * R - 3.4, c[2]); k.glows.push([c[0] + Math.cos(a) * R, c[1] + Math.sin(a) * R, c[2], [0xff5470, 0x47c8ff, 0xffb347][i % 3], 5]); } k.shops(28, 6, 9, X - 10, Z + 24, 0, 3.8); }
      for (const x of [-300, -20, 330]) { box('letters', 4, 3, 4, x, 3.5, 52); box('red', 5, 0.5, 5, x, 6.5, 52); for (const [a, b] of [[-1.7, -1.7], [1.7, 1.7], [-1.7, 1.7], [1.7, -1.7]]) box('wood', 0.3, 8, 0.3, x + a, -4, 52 + b); } // lifeguard huts
      k.mountain(-500, -1600, 1200, 260, 0x8d8259); k.mountain(700, -1650, 1300, 330, 0x887d58);
      for (let i = 0; i < 120; i++) { const x = -430 + rnd() * 1000, z = 27 + rnd() * 24; if (Math.abs(x - k.grandX) > 62 || z > 44) k.plant('tallpalm', x, z, 0.8 + rnd() * 0.45); } k.forest('bush', 620, [-700, 800, -900, -330], 6, [0.6, 1.5], (x, z) => k.wild(x, z) > 0.4); k.forest('tree', 170, [-600, 700, -700, -50], 8, [0.8, 1.3]);
    },
  },

  bata: {
    blurb: 'From the port quay into the rain forest.', photo: { i: 0.965, back: 26, up: 6, off: 4, look: 60, lift: 11 },
    day: { top: 0x3a7cc0, haze: 0xc6d8d4, sun: 0xfff0d4, dir: [0.45, 0.72, 0.5], gnd: 0x55663a, water: 0x2b7474, cover: 0.55, fog: 0.0011 },
    ground: [0x9d7a58, 0x54682c, 0xd8c08c], verge: 0xa56a42, shoulder: 0x5f7436, wall: '#1b6b3a', water: 'sea', dusty: 0.7, leaf: 0x4c8434, bush: 0x3d7a2a, grass: 0x6f9a3c, rock: 0x7d7568, town: 0.45,
    wild: (x, z) => Math.max(ss(-70, -140, z), ss(330, 420, Math.abs(x + 20))),
    hill(x, z, d) { return this.wild(x, z) * (roll(x, z, 14) + 30 * ss(120, 600, d)); },
    names: ['CAFÉ DEL PUERTO', 'FERRETERÍA', 'MERCADO CENTRAL', 'PANADERÍA', 'TELAS DE ÁFRICA', 'FARMACIA', 'PESCADO FRESCO', 'BAR LITORAL', 'LIBRERÍA', 'RÍO CAMPO', 'FRUTAS', 'ABACERÍA', 'MÚSICA', 'PELUQUERÍA', 'TURBO NEUMÁTICOS', 'CAFÉ MONTE BATA'],
    gantries: [['ASFARO   BATA', '#c8202f', '#fff7ea'], ['SELVA', '#1b6b3a', '#fff7ea'], ['PUERTO  700 m', '#155a8a', '#fff7ea']],
    facades: { lime: [[205, 14, 30], '#d9cf9f', 51, false, [8, 8, 8, 8]], sky2: [[205, 14, 30], '#a9c3cb', 52, false, [8, 8, 8, 8]], peach: [[205, 14, 30], '#dfae8e', 53, false, [8, 8, 8, 8]] },
    plain: { tin: ['steel', { color: 0x9a5a42, metalness: 0.4, roughness: 0.6 }], crane: ['steel', { color: 0xd9591c, metalness: 0.2, roughness: 0.5 }], c1: ['building', { color: 0x8f2f2a }], c2: ['building', { color: 0x1f5b94 }], c3: ['building', { color: 0x2f7a4c }], c4: ['building', { color: 0xc7832b }], hull: ['building', { color: 0x1c2b3a, roughness: 0.5 }], quay: ['building', { color: 0xa9a59b }], ...WOOD },
    streetTree: (de, i) => (de < 0.4 ? (i % 2 ? ['palm', 0.95] : ['tree', 1]) : i % 2 ? ['bush', 1.2] : null), bulbs: true, rows: { off: [29, 54, 80], jitter: 6, every: 7, fill: 90 },
    building(k, x, z, h, o) { const low = k.rnd() < 0.7; block(k, x, z, h, { mats: ['lime', 'sky2', 'peach'], h: low ? [5, 8] : [10, 22], roof: low ? ['tin', 2.4, 0.1, 1] : null, shop: o < 40 }); },
    build(k) {
      const { box, cyl, taken, bar, rnd } = k, C = ['c1', 'c2', 'c3', 'c4', 'sail'];
      box('quay', 420, 9, 62, 175, -8.2, 73); taken.push([175, 73, 20]);
      for (const X of [60, 175, 290]) { const Z = 82; for (const a of [-11, 11]) for (const b of [-13, 13]) bar('crane', [X + a, 0.8, Z + b], [X + a, 46, Z + b], 1.8); for (const b of [-13, 13]) { bar('crane', [X - 11, 15, Z + b], [X + 11, 15, Z + b], 1.6); bar('crane', [X - 11, 46, Z + b], [X + 11, 46, Z + b], 1.6); } for (const a of [-11, 11]) { bar('crane', [X + a, 17, Z - 13], [X + a, 46, Z + 13], 0.9); bar('crane', [X + a, 46, Z - 13], [X + a, 46, Z + 13], 1.6); } // quay cranes over the ship
        for (const a of [-4, 4]) { bar('crane', [X + a, 47, Z - 34], [X + a, 47, Z + 66], 1.6); bar('steel', [X + a, 68, Z], [X + a, 48, Z + 56], 0.45); bar('steel', [X + a, 68, Z], [X + a, 48, Z - 30], 0.45); bar('crane', [X + a, 46, Z + 8], [X, 69, Z], 1.2); bar('crane', [X + a, 46, Z - 8], [X, 69, Z], 1.2); } box('sail', 10, 6, 12, X, 48, Z - 20); box('dark', 3, 3, 3, X, 42, Z + 34); bar('steel', [X, 42, Z + 34], [X, 24, Z + 34], 0.2); box(C[(X / 9 | 0) % 5], 12, 2.6, 2.5, X, 21, Z + 34); }
      for (let i = 0; i < 90; i++) { const c = i % 15, r = (i / 15) | 0; const n = 1 + (rnd() * 4 | 0); for (let q = 0; q < n; q++) box(pick(k, C), 12, 2.6, 2.44, 18 + c * 13 + (c > 7 ? 8 : 0), 0.8 + q * 2.62, 46 + r * 3); } // container stacks
      { const X = 180, Z = 128; box('hull', 180, 14, 28, X, -5, Z); k.frustum('hull', 40, 28, 14, X + 105, -5, Z, 0, 1.3, 0.35); box('c1', 182, 2.4, 28.4, X, -4.6, Z); box('sail', 14, 34, 24, X - 76, 9, Z); box('dark', 14.3, 2.6, 24.4, X - 76, 37, Z); cyl('c1', 2.4, 3, 10, X - 88, 34, Z, 12); for (let c = 0; c < 11; c++) for (let r = 0; r < 9; r++) { const n = 2 + (rnd() * 4 | 0); for (let q = 0; q < n; q++) box(pick(k, C), 12, 2.6, 2.44, X - 58 + c * 13, 9 + q * 2.62, Z - 11 + r * 2.7); } }
      { const X = -150, Z = -62; if (k.claim(X, Z, 15)) { cyl('sail', 5.5, 8, 5, X, 0, Z, 24); cyl('sail', 2.2, 3.4, 62, X, 5, Z, 20); cyl('sail', 11, 5, 5, X, 60, Z, 28); cyl('dark', 10.6, 10.6, 4, X, 65, Z, 28); cyl('sail', 9, 11.4, 2.5, X, 69, Z, 28); cyl('steel', 0.2, 1.2, 18, X, 71, Z, 8); for (const y of [16, 27, 38]) cyl('gold', 3.7, 3.7, 0.9, X, y, Z, 20); } } // the city tower
      { const X = 130, Z = -58; if (k.claim(X, Z, 17)) { box('lime', 16, 13, 28, X, 0, Z); k.frustum('tin', 17, 29, 7, X, 13, Z, 0, 0.02, 1); for (const s of [-1, 1]) { box('lime', 6, 27, 6, X + s * 9, 0, Z + 15); k.frustum('tin', 6.6, 6.6, 9, X + s * 9, 27, Z + 15, 0, 0.02); } } } // church with two towers
      k.mountain(-700, -1500, 900, 250, 0x4d6b4a); k.mountain(500, -1700, 1300, 330, 0x4a6650);
      k.forest('jungle', 1000, [-560, 640, -720, -75], 4, [0.8, 1.5], (x, z) => k.wild(x, z) > 0.4 && k.near(x, z, 4)[0] < 95); k.forest('jungle', 450, [-800, 900, -1000, -75], 40, [0.9, 1.6], (x, z) => k.wild(x, z) > 0.4); k.forest('bush', 1500, [-560, 640, -720, -70], 1.6, [0.7, 1.7], (x, z) => k.wild(x, z) > 0.3 && k.near(x, z, 4)[0] < 75); k.forest('palm', 130, [-520, 600, -700, -60], 4, [0.8, 1.2], (x, z) => k.near(x, z, 4)[0] < 50); k.forest('grass', 1500, [-560, 640, -720, -50], 0.6, [0.8, 1.6], (x, z) => k.wild(x, z) > 0.3 && k.near(x, z, 4)[0] < 32);
      for (let i = 0; i < 70; i++) { const x = -420 + rnd() * 380, z = 30 + rnd() * 26; if (Math.abs(x - k.grandX) > 62 || z > 44) k.plant('palm', x, z, 0.8 + rnd() * 0.5); }
    },
  },

  nairobi: {
    blurb: 'Open savanna, acacia trees and the skyline behind you.', photo: { i: 0.32, back: 24, up: 5.5, off: 5, look: 70, lift: 8 },
    day: { top: 0x3f86cc, haze: 0xe4d3ae, sun: 0xffe9c0, dir: [0.4, 0.6, 0.62], gnd: 0xa88a4c, cover: 0.42 },
    ground: [0xa8906a, 0xc2a052, 0xc2a052], verge: 0xb9824c, shoulder: 0xbf9a50, wall: '#8a3a1a', grass: 0xd8b860, bush: 0x7d8a44, leaf: 0x6f8a3c, rock: 0x9a6f4c, town: 0.12, bulbs: false,
    wild: (x, z) => (z > 120 ? ss(330, 430, Math.abs(x)) : z > -60 ? Math.max(ss(430, 520, Math.abs(x)), ss(45, -10, z)) : 1),
    hill(x, z, d) { return (z < 30 ? 1 : 0.15) * (roll(x, z, 9) + 14 * ss(150, 600, d)); },
    names: ['SAVANNA CAFE', 'DUKA LA CHAI', 'SAFARI TOURS', 'NYAMA CHOMA', 'KITENGE HOUSE', 'MATUNDA FRESH', 'ACACIA LODGE', 'DUKA LA DAWA', 'COFFEE FARM', 'SIMBA SPORTS', 'BEADS & CRAFT', 'SOKO KUU', 'LION BOOKS', 'MKATE BAKERY', 'TURBO TYRES', 'JUA KALI'],
    gantries: [['ASFARO   NAIROBI', '#c8202f', '#fff7ea'], ['SAVANNA', '#e0a63c', '#2b1420'], ['CITY  700 m', '#8a3a1a', '#fff7ea']],
    plain: { terra: ['building', { color: 0xb87c50 }], ele: ['cloth', { color: 0x857a70 }], gir: ['cloth', { color: 0xc98f45 }], zebra: ['cloth', { color: 0xe6e2d8 }], thatch: ['cloth', { color: 0xa98b52 }], ...WOOD },
    streetTree: (de, i) => (i % 15 === 0 ? ['acacia', 1] : null), rows: { off: [40, 82], every: 9, fill: 260 },
    building(k, x, z, h) { if (z < 120) return; highrise(k, x, z, 0, ['blue', 'white', 'sandy', 'teal', 'bronze'], 34 + Math.pow(k.rnd(), 1.6) * 120, 0); },
    build(k) {
      const { box, cyl, taken, rnd } = k;
      { const X = -40, Z = 215; taken.push([X, Z, 34]); cyl('terra', 17, 17, 105, X, 0, Z, 28); for (let y = 8; y < 100; y += 7) cyl('dark', 17.3, 17.3, 3, X, y, Z, 28); cyl('terra', 24, 17, 7, X, 105, Z, 28); cyl('terra', 15, 23, 6, X, 112, Z, 28); cyl('steel', 0.4, 1.4, 20, X, 118, Z, 8); k.frustum('terra', 26, 26, 22, X + 38, 0, Z - 8, 0.4, 0.02); } // round conference tower
      { const X = 120, Z = 250; if (k.claim(X, Z, 30)) { box('blue', 26, 200, 26, X, 0, Z); k.frustum('steel', 26, 26, 30, X, 200, Z, 0, 0.1); } }
      k.mountain(-150, -1900, 1500, 560, 0x6f7f96, 0.3); k.mountain(1300, -1500, 700, 190, 0x8a8a6a); k.mountain(-1500, -1300, 800, 170, 0x8a8a6a);
      k.forest('acacia', 210, [-900, 980, -1100, 30], 14, [0.9, 1.7], (x, z) => k.wild(x, z) > 0.5); k.forest('acacia', 110, [-620, 720, -760, 40], 5, [0.9, 1.5], (x, z) => k.wild(x, z) > 0.5 && k.near(x, z, 4)[0] < 42); k.forest('bush', 330, [-700, 800, -820, 40], 6, [0.5, 1.2], (x, z) => k.wild(x, z) > 0.5); k.forest('grass', 5200, [-620, 720, -760, 40], 0.7, [0.7, 1.5], (x, z) => k.wild(x, z) > 0.4 && k.near(x, z, 4)[0] < 48);
      for (let i = 0; i < 500 && k.rocks.length < 160; i++) { const x = -800 + rnd() * 1700, z = 20 - rnd() * 900; if (k.near(x, z, 4)[0] > 16) k.rocks.push([x, k.groundY(x, z) - 0.2, z, rnd() * 6, 0.4 + rnd() * 1.4]); }
      const beast = (fn, x, z, n, s) => { for (let i = 0; i < n; i++) { const a = x + (rnd() - 0.5) * 34, b = z + (rnd() - 0.5) * 26; if (k.free(a, b, 3)) fn(k, a, k.groundY(a, b), b, rnd() * 6.28, s * (0.75 + rnd() * 0.4)); } };
      beast(elephant, 210, -290, 6, 1); beast(elephant, 420, -330, 5, 1); beast(giraffe, -120, -330, 6, 1); beast(giraffe, -430, -230, 5, 1); beast(zebra, 60, -200, 12, 1); beast(zebra, 640, -120, 9, 1); beast(giraffe, 330, -150, 5, 1); beast(zebra, -300, -330, 10, 1);
      for (const [x, z] of [[-250, -190], [-232, -205], [-262, -214], [500, -520], [520, -505]]) if (k.free(x, z, 6)) { const y = k.groundY(x, z); cyl('terra', 4, 4, 3.2, x, y - 0.4, z, 18); cyl('thatch', 0.1, 5.4, 3.4, x, y + 2.6, z, 18); }
    },
  },

  tokyo: {
    blurb: 'Neon streets, the red tower and a mountain on the horizon.', photo: { i: 0.965, back: 24, up: 5.5, off: 4, look: 60, lift: 13 },
    day: { top: 0x3f7fc4, haze: 0xd3d8df, sun: 0xfff1e0, dir: [-0.5, 0.65, 0.55], gnd: 0x8c8c88, water: 0x2c627a, cover: 0.38 },
    ground: [0x96938e, 0x7f9a58, 0xa39f94], verge: 0xa09a90, shoulder: 0x98948c, wall: '#5a2a86', water: 'sea', dusty: 0.3, bush: 0x4f7f3c, signGap: 6,
    wild: (x, z) => Math.max(1 - ss(52, 74, Math.hypot(x - 20, z + 262)), ss(-760, -900, z), ss(720, 860, Math.abs(x))),
    hill: (x, z) => roll(x, z, 5) * ss(-760, -900, z),
    names: ['ラーメン横丁', 'SUSHI BAR', '喫茶みなと', 'ARCADE 88', '本屋さくら', 'KARAOKE', '薬局', 'ROBOT TOYS', '焼き鳥', 'NEON COFFEE', '居酒屋', 'ANIME WORLD', '花屋', 'MIDNIGHT NOODLE', 'TURBO TYRES', '電気街'],
    gantries: [['ASFARO   TOKYO', '#c8202f', '#fff7ea'], ['TORII GATE', '#d8411e', '#fff7ea'], ['BAY SIDE  600 m', '#5a2a86', '#fff7ea']],
    facades: { grey: [[205, 14, 32], '#b7b8ba', 61, false, [3, 9, 3, 6]], tileW: [[205, 14, 32], '#e4e2dd', 62, false, [5, 8, 5, 7]], brown: [[205, 14, 28], '#8d6f5e', 63, false, [4, 9, 4, 6]] },
    plain: { vermilion: ['building', { color: 0xd8411e, roughness: 0.5 }], roofK: ['building', { color: 0x3f4a52 }], ...WOOD },
    streetTree: (de, i) => (i % 2 ? ['blossom', 1] : null), rows: { off: [28, 54, 82, 116], jitter: 4, every: 7, fill: 420 },
    building(k, x, z, h, o) {
      if (o < 40 && Math.abs(x) < 300 && z > -46) z -= 17; const { rnd } = k, w = 12 + rnd() * 14, d = 12 + rnd() * 12; if (!k.claim(x, z, Math.max(w, d) * 0.6)) return; const H = Math.hypot(x - 20, z + 262) < 130 ? 14 + rnd() * 16 : (o < 40 ? 20 : 26) + Math.pow(rnd(), 1.8) * (o > 60 ? 170 : 55), m = pick(k, ['grey', 'tileW', 'brown', 'blue', 'teal', 'grey']);
      k.box(m, w, H, d, x, 0, z, h); k.box('concrete', w * 1.02, 1.1, d * 1.02, x, H, z, h); k.box('concrete', w * 0.4, 3.4, d * 0.4, x, H + 1, z, h); if (o < 70) { k.shops(w * 1.06, 5.2, d * 1.06, x, z, h, 0); neon(k, x, z, h, w, d, H); } },
    build(k) {
      const { box, cyl, taken, bar, rnd } = k;
      { const X = 20, Z = -262; taken.push([X, Z, 58]); const half = (t) => 3 + 34 * Math.pow(1 - t, 2.1); k.lattice('vermilion', X, 0, Z, 250, half, 20, 3.6, 'sail'); box('sail', 34, 9, 34, X, 98, Z); box('dark', 34.6, 4, 34.6, X, 100.5, Z); box('sail', 16, 6, 16, X, 178, Z); box('dark', 16.4, 2.6, 16.4, X, 180, Z); cyl('vermilion', 0.4, 2.4, 60, X, 248, Z, 8); box('grey', 52, 16, 40, X, 0, Z); }
      { const i = k.at(205, -536), [x, y, z] = k.side(i, 0), h = k.T.h[i], c = Math.cos(h), s = Math.sin(h), L = k.T.lim + 2.6; const at = (o) => [x - c * o, z + s * o]; // red gate over the road
        for (const q of [-1, 1]) { const [a, b] = at(q * L); taken.push([a, b, 4]); cyl('vermilion', 1.15, 1.35, 19, a, y - 1, b, 18); cyl('roofK', 1.7, 1.8, 1.6, a, y - 0.6, b, 18); } box('vermilion', L * 2 + 7, 1.6, 1.7, x, y + 13, z, h); box('vermilion', L * 2 + 11, 1.7, 2.2, x, y + 17.4, z, h); box('roofK', L * 2 + 14, 1, 3, x, y + 19.1, z, h); box('gold', 2.6, 3, 0.8, x, y + 14.5, z, h); }
      { const X = -120, Z = -300; if (k.claim(X, Z, 17)) for (let i = 0; i < 5; i++) { const w = 15 - i * 1.7; box('vermilion', w * 0.72, 5, w * 0.72, X, i * 6.4, Z); k.frustum('roofK', w * 1.35, w * 1.35, 2.3, X, 4.6 + i * 6.4, Z, 0, 0.45); if (i === 4) cyl('gold', 0.15, 0.4, 9, X, 32, Z, 8); } } // five-storey pagoda
      k.railway(-27, -270, 250);
      k.mountain(-380, -2100, 1300, 700, 0x5f7391, 0.36, 48); k.mountain(900, -2000, 1000, 170, 0x6e8078);
      { for (const X of [250]) { for (const z of [150, 300]) { for (const s of [-7, 7]) box('sail', 3, 78, 4, X + s, -8, z); box('sail', 18, 3, 4, X, 60, z); } box('steel', 14, 2.4, 420, X, 24, 245); for (const s of [-6.5, 6.5]) for (let i = 0; i < 12; i++) { const a = i / 12, b = (i + 1) / 12, y = (t) => 70 - Math.sin(t * Math.PI) * 42; bar('sail', [X + s, y(a), 150 + a * 150], [X + s, y(b), 150 + b * 150], 0.7); bar('steel', [X + s, y(b), 150 + b * 150], [X + s, 25, 150 + b * 150], 0.25); } } } // bay bridge
      for (let i = 0; i < 40; i++) box(pick(k, ['grey', 'tileW', 'blue', 'teal']), 22 + rnd() * 14, 30 + rnd() * 110, 20, -900 + i * 45, -8, 520 + rnd() * 80);
      k.forest('blossom', 90, [-70, 110, -350, -175], 6, [1, 1.5], (x, z) => k.wild(x, z) > 0.3); for (let x = -330; x < 400; x += 10) if (Math.abs(x - k.grandX) > 62) k.plant('blossom', x, 27.5, 1.05); k.forest('blossom', 120, [-420, 440, -600, -40], 5, [0.8, 1.2]);
    },
  },

  london: {
    blurb: 'Over Tower Bridge, along the south bank and back past Big Ben.', photo: { i: 0.12, back: 30, up: 8, off: 4, look: 70, lift: 14 },
    day: { top: 0x4f83b8, haze: 0xcdd3d8, sun: 0xfff0dc, dir: [-0.5, 0.62, 0.6], gnd: 0x84867c, water: 0x4a6660, cover: 0.6 },
    ground: [0x9b9891, 0x6f9448, 0xa6a298], verge: 0xa39e92, shoulder: 0x8d8a82, wall: '#1b2f5e', water: 'river', deck: true, dusty: 0.35, leaf: 0x55803a, bush: 0x47742f,
    wild: (x, z) => Math.max(ss(-420, -480, x) * ss(-60, -120, z), ss(-640, -760, z), ss(700, 840, Math.abs(x))),
    hill: (x, z) => 6 * ss(-420, -700, z),
    names: ['THE ANCHOR PUB', 'FISH & CHIPS', 'TEA ROOMS', 'RED LION', 'BOOKS & MAPS', 'CORNER BAKERY', 'VINYL SOHO', 'HATS & UMBRELLAS', 'CHEMIST', 'CURRY HOUSE', 'MARKET HALL', 'TAILOR', 'THE CROWN', 'NEWSAGENT', 'TURBO TYRES', 'RIVER CAFE'],
    gantries: [['ASFARO   LONDON', '#c8202f', '#fff7ea'], ['SOUTH BANK', '#1b2f5e', '#fff7ea'], ['WEST END', '#e0a63c', '#2b1420']],
    facades: { brickL: [[210, 12, 28], '#a0654a', 71, false, [9, 6, 9, 6]], brickY: [[210, 12, 28], '#bda27a', 72, false, [9, 6, 9, 6]], portland: [[210, 12, 30], '#dcd6c6', 73, false, [9, 4, 9, 5]], gothic: [[40, 22, 26], '#c9ad78', 74, true] },
    plain: { slate: ['building', { color: 0x4c555e, roughness: 0.6 }], honey: ['building', { color: 0xcdb27c }], pale: ['building', { color: 0xddd8ca }], granite: ['building', { color: 0xb8b3a6 }], lead: ['steel', { color: 0x8fa0a8, metalness: 0.3, roughness: 0.55 }], bridge: ['steel', { color: 0x4d9fc6, metalness: 0.2, roughness: 0.5 }], red: ['steel', { color: 0xc3161c, metalness: 0.1, roughness: 0.4 }], black: ['steel', { color: 0x14161a, metalness: 0.2, roughness: 0.35 }], pod: ['glass', { color: 0xa9c9d6, metalness: 0.3 }], shard: ['glass', { color: 0x9db9c6, metalness: 0.45 }], lawn: ['cloth', { color: 0x7f8b62 }], ...WOOD },
    streetTree: (de, i) => (i % 2 || de > 0.4 ? ['tree', de < 0.4 ? 1 : 1.25] : null), rows: { off: [30, 58, 90, 124], jitter: 3, every: 8, fill: 330 },
    building(k, x, z, h, o) { if (x > 110 && z < -40 && z > -420 && o > 40) return highrise(k, x, z, h, ['blue', 'teal', 'white', 'bronze'], 55 + k.rnd() * 105, 0); const r = k.rnd(); block(k, x, z, h, r < 0.45 ? { mats: ['brickL', 'brickY'], h: [11, 16], w: [18, 26], roof: ['slate', 4, 0.3, 0.5], shop: o < 40 } : { mats: ['portland', 'portland', 'brickY'], h: [17, 26], w: [22, 30], roof: ['slate', 5, 0.86, 0.6], shop: o < 40 }); },
    build(k) {
      const { box, cyl, dome, taken, bar, put, THREE, rnd } = k, L = k.T.lim;
      box('lawn', 3200, 1, 1500, -40, -1.8, 1255); // land goes on behind the south bank
      // Tower Bridge: the road runs through both towers
      { const towers = [122, 208].map((tz) => { const i = k.at(402, tz), [x, y, z] = k.side(i, 0); return { i, x, y, z, h: k.T.h[i] }; });
        for (const { x, y, z, h } of towers) { const c = Math.cos(h), s = Math.sin(h), at = (o, u) => [x - c * o + s * u, z + s * o + c * u], W = L + 4.5;
          box('granite', 2 * W + 24, 9, 30, x, y - 11, z, h); taken.push([x, z, 34]);
          for (const q of [-1, 1]) { const [a, b] = at(q * (W + 2.5), 0); box('granite', 7, 19, 17, a, y - 2, b, h); for (const u of [-1, 1]) { const [e, f] = at(q * (W + 4.5), u * 8); cyl('pale', 2.5, 2.8, 50, e, y - 2, f, 12); cyl('pale', 3, 2.5, 1.6, e, y + 47, f, 12); cyl('lead', 0.1, 2.7, 12, e, y + 48.5, f, 12); cyl('gold', 0.1, 0.25, 3, e, y + 60, f, 6); } }
          box('portland', 2 * W + 9, 27, 16, x, y + 17, z, h); for (const v of [16.4, 26, 35, 43.4]) box('pale', 2 * W + 10, 1, 17, x, y + v, z, h);
          for (let t = 0; t < 9; t++) { const a = ((t + 0.5) / 9) * Math.PI, [e, f] = at(Math.cos(a) * W, 0); box('pale', 4.8, 4, 16.6, e, y + 9.5 + Math.sin(a) * 6.5, f, h); }
          k.frustum('lead', 2 * W + 4, 15, 17, x, y + 44, z, h, 0.3, 0.12); cyl('gold', 0.15, 0.4, 7, x, y + 61, z, 8); }
        const [A, B] = towers, mx = (A.x + B.x) / 2, mz = (A.z + B.z) / 2, d = Math.hypot(B.x - A.x, B.z - A.z), r = Math.atan2(B.x - A.x, B.z - A.z);
        for (const q of [-1, 1]) { const ox = Math.cos(r) * q * (L + 1), oz = -Math.sin(r) * q * (L + 1); box('bridge', 4, 1.1, d - 14, mx + ox, A.y + 34, mz + oz, r); box('bridge', 4.4, 0.8, d - 14, mx + ox, A.y + 39.4, mz + oz, r); for (let u = -d / 2 + 9; u < d / 2 - 9; u += 6) for (const w of [-2, 2]) { const p = (t, y) => [mx + ox + Math.sin(r) * t + Math.cos(r) * w, y, mz + oz + Math.cos(r) * t - Math.sin(r) * w]; bar('pale', p(u, A.y + 35), p(u + 6, A.y + 39.4), 0.35); bar('pale', p(u + 6, A.y + 35), p(u, A.y + 39.4), 0.35); } }
        for (const [t, dir] of [[A, -1], [B, 1]]) for (const q of [-1, 1]) { let p; for (let j = 0; j <= 12; j++) { const i = k.T.at(t.i + Math.round(dir * (8 + (j * 74) / 12) / k.T.ds)), [x, y, z] = k.side(i, q * (L + 3.6)), v = j / 12, e = [x, y + 1.6 + 32 * (1 - v) ** 2, z]; if (p) bar('bridge', p, e, 0.75); if (j && j < 12) bar('pale', e, [x, y, z], 0.3); p = e; } } }
      // piers under both bridges
      for (let i = 0; i < k.T.n; i += 3) if (k.T.z[i] > 70 && k.T.z[i] < 250) { const [x, y, z] = k.side(i, 0); box('granite', 2 * L + 8, 1.6, k.T.ds * 3 + 1, x, y - 2.6, z, k.T.h[i]); if (i % 12 === 0) box('granite', 2 * L + 2, 14, 5, x, y - 16, z, k.T.h[i]); }
      // Parliament and Big Ben
      { const X = -386, Z = -6; taken.push([X, Z, 15]); box('honey', 13, 6, 13, X, -1, Z); box('gothic', 11.5, 56, 11.5, X, 2, Z); for (const a of [-1, 1]) for (const b of [-1, 1]) { box('honey', 1.6, 62, 1.6, X + a * 5.6, 0, Z + b * 5.6); k.frustum('honey', 1.8, 1.8, 6, X + a * 6, 74, Z + b * 6, 0, 0.05); } for (let y = 12; y < 58; y += 9) box('honey', 12.4, 0.8, 12.4, X, y, Z);
        box('honey', 14, 15, 14, X, 58, Z); box('gold', 14.6, 0.7, 14.6, X, 58, Z); box('gold', 14.6, 0.7, 14.6, X, 73, Z); k.frustum('slate', 13.6, 13.6, 9, X, 74, Z, 0, 0.6); box('gold', 7.6, 5, 7.6, X, 83, Z); k.frustum('slate', 8.6, 8.6, 14, X, 88, Z, 0, 0.03); cyl('gold', 0.1, 0.3, 6, X, 101, Z, 8);
        const face = k.canvasTex(256, 256, (c) => { c.fillStyle = '#8d7440'; c.fillRect(0, 0, 256, 256); c.fillStyle = '#f7f1dc'; c.beginPath(); c.arc(128, 128, 118, 0, 7); c.fill(); c.translate(128, 128); c.fillStyle = '#182238'; for (let i = 0; i < 60; i++) { c.fillRect(-(i % 5 ? 1.5 : 4), -112, i % 5 ? 3 : 8, i % 5 ? 9 : 24); c.rotate(Math.PI / 30); } c.save(); c.rotate(5.3); c.fillRect(-6, -62, 12, 74); c.restore(); c.rotate(0.95); c.fillRect(-4, -100, 8, 114); }, false);
        const m = new THREE.MeshBasicMaterial({ map: face, color: new THREE.Color().setScalar(k.isNight ? 1.25 : 0.9) }); for (let q = 0; q < 4; q++) { const f = new THREE.Mesh(new THREE.PlaneGeometry(11, 11), m); f.rotation.y = (q * Math.PI) / 2; f.position.set(X + Math.sin(f.rotation.y) * 7.1, 65.6, Z + Math.cos(f.rotation.y) * 7.1); k.root.add(f); }
        taken.push([-490, 22, 40], [-430, 22, 32], [-560, 22, 44]); box('gothic', 170, 21, 30, -490, 0, 26); k.frustum('slate', 170, 28, 7, -490, 21, 26, 0, 0.96, 0.15); for (let x = -572; x <= -406; x += 8.3) for (const z of [10.6, 41.4]) { box('honey', 1.3, 25, 1.3, x, 0, z); k.frustum('honey', 1.5, 1.5, 4, x, 25, z, 0, 0.05); }
        box('gothic', 22, 74, 22, -584, 0, 22); for (const a of [-1, 1]) for (const b of [-1, 1]) { cyl('honey', 2.4, 2.6, 84, -584 + a * 11, 0, 22 + b * 11, 10); cyl('slate', 0.1, 2.6, 9, -584 + a * 11, 84, 22 + b * 11, 10); } cyl('steel', 0.2, 0.4, 24, -584, 74, 22, 6); }
      // big wheel on the south bank
      { const c = [-205, 66, 268], R = 58; taken.push([c[0], c[2] + 6, 26]); for (const s of [-1.6, 1.6]) { let p; for (let i = 0; i <= 48; i++) { const a = (i / 48) * 6.28319, q = [c[0] + Math.cos(a) * R, c[1] + Math.sin(a) * R, c[2] + s]; if (p) bar('pale', p, q, 0.8); p = q; if (i < 48 && i % 2 === (s > 0 ? 0 : 1)) bar('steel', [c[0], c[1], c[2]], q, 0.16); } }
        for (let i = 0; i < 32; i++) { const a = (i / 32) * 6.28319, q = [c[0] + Math.cos(a) * (R + 2.6), c[1] + Math.sin(a) * (R + 2.6), c[2]]; put('pod', new THREE.SphereGeometry(1.9, 12, 8).scale(1.1, 1, 2).translate(...q)); k.glows.push([...q, i % 2 ? 0xff4a7a : 0x6aa8ff, 4]); }
        cyl('pale', 2, 2, 1, c[0], c[1] - 0.5, c[2], 12); for (const s of [-1, 1]) bar('pale', [c[0] + s * 20, 0, c[2] + 24], [c[0], c[1], c[2] + 3], 2); box('granite', 60, 2, 14, c[0], -0.6, c[2] + 2); }
      // the Shard
      { const X = 262, Z = 432; taken.push([X, Z, 36]); for (let q = 0; q < 4; q++) { const a = (q * Math.PI) / 2, H = 296 + (q % 3) * 9; put('shard', (() => { const g = new THREE.CylinderGeometry(1.6, 33, H, 4, 1, true, a + 0.05, Math.PI / 2 - 0.1); return g; })().translate(X + Math.sin(a + 0.785) * 0.8, H / 2 - 1, Z + Math.cos(a + 0.785) * 0.8)); } k.frustum('blue', 42, 42, 270, X, 0, Z, Math.PI / 4, 0.06); for (let y = 12; y < 250; y += 12) { const w = 43.6 * (1 - y / 288); box('steel', w, 0.5, w, X, y, Z, Math.PI / 4); } }
      // St Paul's
      { const X = 20, Z = -98; taken.push([X, Z, 46]); box('portland', 78, 22, 27, X, 0, Z); box('portland', 28, 22, 56, X, 0, Z); k.frustum('lead', 78, 25, 6, X, 22, Z, 0, 0.97, 0.1); k.frustum('lead', 26, 56, 6, X, 22, Z, 0, 0.1, 0.97); cyl('pale', 13.5, 14.5, 12, X, 22, Z, 28); for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.283; cyl('pale', 0.7, 0.7, 11, X + Math.cos(a) * 15.6, 32, Z + Math.sin(a) * 15.6, 8); } cyl('pale', 13, 13, 12, X, 32, Z, 28); cyl('pale', 16.8, 16.8, 1.4, X, 43, Z, 28); cyl('pale', 13, 13.4, 5, X, 44, Z, 28); dome('lead', 13.4, X, 49, Z, 1.2, 32); cyl('pale', 2.2, 2.6, 7, X, 64, Z, 12); dome('gold', 2.3, X, 71, Z, 1.2, 12); cyl('gold', 0.2, 0.3, 6, X, 73, Z, 6); for (const q of [-1, 1]) { box('portland', 9, 34, 9, X - 38, 0, Z + q * 12); cyl('pale', 3.2, 3.6, 9, X - 38, 34, Z + q * 12, 12); dome('lead', 3.6, X - 38, 43, Z + q * 12, 1.6, 14); } for (let x = -34; x <= 34; x += 8.5) box('dark', 3.4, 9, 0.6, X + x, 4, Z + 13.6); }
      // the Gherkin
      { const X = 215, Z = -165; taken.push([X, Z, 30]); const rad = (t) => 24 * (0.8 + 0.42 * Math.sin(Math.min(1, t * 1.05) * 2.35)) * Math.pow(Math.max(0, 1 - Math.pow(t, 3.6)), 0.62) + 0.4, pts = []; for (let i = 0; i <= 40; i++) pts.push(new THREE.Vector2(rad(i / 40), (i / 40) * 178)); put('teal', new THREE.LatheGeometry(pts, 36).translate(X, 0, Z)); for (const d of [-1, 1]) for (let q = 0; q < 9; q++) { let p; for (let i = 0; i <= 20; i++) { const t = (i / 20) * 0.97, a = (q / 9) * 6.283 + d * t * 2.4, e = [X + Math.cos(a) * (rad(t) + 0.2), t * 178, Z + Math.sin(a) * (rad(t) + 0.2)]; if (p) bar(d > 0 ? 'dark' : 'pale', p, e, 0.6); p = e; } } }
      // the Tower of London beside the bridge
      { const X = 300, Z = -62; taken.push([X, Z, 34]); box('granite', 34, 24, 30, X, 0, Z); for (const a of [-1, 1]) for (const b of [-1, 1]) { box('granite', 7, 30, 7, X + a * 16, 0, Z + b * 14); dome('lead', 4, X + a * 16, 30, Z + b * 14, 1.3, 14); } for (let x = -14; x <= 14; x += 4) for (const b of [-15, 15]) box('granite', 2, 1.8, 1, X + x, 24, Z + b); for (const b of [-1, 1]) { box('granite', 66, 8, 2.4, X, 0, Z + b * 28); for (const a of [-1, 1]) cyl('granite', 4.4, 4.8, 12, X + a * 33, 0, Z + b * 28, 14); } }
      // Trafalgar Square
      { const X = -130, Z = -278, y = k.groundY(X, Z); taken.push([X, Z, 40]); box('pale', 74, 0.8, 60, X, y - 0.3, Z); box('granite', 9, 6, 9, X, y, Z); cyl('pale', 1.5, 1.9, 40, X, y + 6, Z, 16); box('dark', 5, 1.5, 5, X, y + 46, Z); cyl('pale', 0.6, 1, 5, X, y + 47.5, Z, 10); for (const a of [-1, 1]) for (const b of [-1, 1]) { box('granite', 6, 3, 3, X + a * 10, y, Z + b * 9); put('black', new THREE.SphereGeometry(1.4, 12, 8).scale(2, 0.9, 1).translate(X + a * 10, y + 4, Z + b * 9)); put('black', new THREE.SphereGeometry(1, 12, 8).translate(X + a * 12, y + 5, Z + b * 9)); } for (const q of [-1, 1]) { cyl('pale', 8, 8.6, 1.4, X + q * 24, y, Z + 6, 28); cyl('pod', 7.4, 7.4, 0.3, X + q * 24, y + 1.2, Z + 6, 28); } }
      // south bank houses, buses, phone boxes and boats
      for (let i = 0; i < k.T.n; i += 7) if (k.T.z[i] > 286) for (const s of [-1, 1]) for (const o of [32, 62, 96]) { const [x, , z] = k.side(i, s * o); if (z > 278 && z < 520) this.building(k, x, z, k.T.h[i], o); }
      for (let i = 0; i < 70; i++) this.building(k, -760 + rnd() * 1500, 430 + rnd() * 130, 0, 200);
      const bus = (i, s) => { const [x, y, z] = k.side(i, s * (L + 8.5)), h = k.T.h[i]; if (z > 45 && z < 262) return; if (!k.free(x, z, 5, -3)) return; taken.push([x, z, 6]); box('red', 2.5, 4, 10.5, x, y + 0.1, z, h); box('dark', 2.56, 0.95, 9.6, x, y + 1.3, z, h); box('dark', 2.56, 0.85, 9.6, x, y + 2.9, z, h); box('dark', 2.2, 0.9, 10.56, x, y + 1.3, z, h); box('pale', 2.52, 0.14, 10.52, x, y + 2.4, z, h); for (const u of [-3.2, 3.2]) put('black', new THREE.CylinderGeometry(0.52, 0.52, 2.62, 14).rotateZ(Math.PI / 2).rotateY(h).translate(x + Math.sin(h) * u, y + 0.1, z + Math.cos(h) * u)); };
      for (let i = 22; i < k.T.n; i += 31) bus(i, (i / 31 | 0) % 2 ? 1 : -1);
      const booth = (i, s) => { const [x, y, z] = k.side(i, s * (L + 5)), h = k.T.h[i]; if (z > 45 && z < 262) return; box('red', 1.1, 2.6, 1.1, x, y - 0.3, z, h); box('dark', 1.14, 1.6, 0.8, x, y + 0.35, z, h); box('dark', 0.8, 1.6, 1.14, x, y + 0.35, z, h); for (const u of [-0.18, 0.18]) box('red', 1.18, 1.7, 0.06, x + Math.sin(h) * u, y + 0.35, z + Math.cos(h) * u, h); dome('red', 0.62, x, y + 2.3, z, 0.45, 10); };
      for (let i = 9; i < k.T.n; i += 23) booth(i, (i / 23 | 0) % 2 ? -1 : 1);
      for (let i = 0; i < 6; i++) boat(k, -250 + i * 105 + rnd() * 30, 135 + (i % 2) * 45, 2.3, false);
      k.forest('tree', 280, [-900, -430, -620, -70], 8, [1, 1.6]); k.forest('tree', 190, [-700, 700, -1050, -650], 12, [1, 1.6]); for (let x = -300; x < 300; x += 11) if (Math.abs(x - k.grandX) > 62) k.plant('tree', x, 30, 1);
    },
  },

  melbourne: {
    blurb: 'The bay, the lake in the park and the towers of the centre.', photo: { i: 0.9, back: 26, up: 6, off: -4, look: 60, lift: 13 },
    day: { top: 0x2c74c8, haze: 0xd3dbe0, sun: 0xfff0d6, dir: [0.5, 0.62, 0.58], gnd: 0x9a9468, water: 0x2a7c96, cover: 0.42 },
    ground: [0xa49e92, 0x8fa050, 0xe2cf9f], verge: 0xb0a68e, shoulder: 0x98985c, wall: '#0f5a3c', water: 'sea', dusty: 0.5, leaf: 0x748a50, bush: 0x6f8444, rock: 0xa98a66,
    wild: (x, z) => Math.max(1 - ss(0.9, 1.15, Math.hypot((x + 30) / 285, (z + 158) / 128)), ss(-820, -960, z), ss(760, 900, Math.abs(x))),
    hill: (x, z) => 4 * ss(-420, -640, z),
    names: ['LANEWAY COFFEE', 'MEAT PIE SHOP', 'BAYSIDE SURF', 'FLAT WHITE BAR', 'VICTORIA MARKET', 'TRAM STOP CAFE', 'FOOTY STORE', 'BLUE GUM BOOKS', 'DUMPLING HOUSE', 'SOUVLAKI KING', 'BEACH CRICKET', 'CHEMIST', 'VINYL LANE', 'GELATO', 'TURBO TYRES', 'BARBECUE CO'],
    gantries: [['ASFARO   MELBOURNE', '#c8202f', '#fff7ea'], ['CITY CENTRE', '#e0a63c', '#2b1420'], ['THE BAY  700 m', '#0f5a3c', '#fff7ea']],
    facades: { bluestone: [[205, 12, 28], '#7f858a', 81, false, [9, 5, 9, 6]], redbrick: [[205, 12, 28], '#a4573f', 82, false, [9, 6, 9, 6]], creamM: [[205, 14, 30], '#e2d3ac', 83, false, [9, 5, 9, 6]] },
    plain: { ochre: ['building', { color: 0xd7a043 }], brickR: ['building', { color: 0xa5503a }], copper: ['steel', { color: 0x5f9a86, metalness: 0.2, roughness: 0.6 }], iron: ['steel', { color: 0x9aa4a8, metalness: 0.4, roughness: 0.55 }], cream: ['building', { color: 0xeee3c6 }], tramG: ['steel', { color: 0x1c6b43, metalness: 0.15, roughness: 0.4 }], tramY: ['steel', { color: 0xf0c22e, metalness: 0.1, roughness: 0.45 }], b1: ['building', { color: 0xd8342c }], b2: ['building', { color: 0x1f63b0 }], b3: ['building', { color: 0xf2b52a }], b4: ['building', { color: 0x2f9a6a }], b5: ['building', { color: 0xe87aa0 }], b6: ['building', { color: 0x6fc3dc }], turf: ['cloth', { color: 0x5d9a3a }], ...WOOD },
    streetTree: (de, i) => (de < 0.35 ? (i % 2 ? ['tree', 1] : ['palm', 1]) : i % 3 ? ['tree', 1.35] : null), rows: { off: [30, 60, 92, 128], jitter: 5, every: 8, fill: 420 },
    building(k, x, z, h, o) { if (z < -330 && Math.abs(x + 20) < 330 && o > 40) return highrise(k, x, z, h, ['blue', 'teal', 'white', 'bronze', 'blue'], 60 + Math.pow(k.rnd(), 1.4) * 170, k.groundY(x, z) - 1); const low = k.rnd() < 0.65; block(k, x, z, h, { mats: ['creamM', 'redbrick', 'bluestone', 'creamM'], h: low ? [7, 11] : [13, 24], roof: low ? ['iron', 3.4, 0.25, 0.5] : null, shop: o < 40 }); },
    build(k) {
      const { box, cyl, dome, taken, bar, put, THREE, rnd } = k, L = k.T.lim;
      { const g = new THREE.CircleGeometry(1, 64).rotateX(-Math.PI / 2).scale(178, 1, 62), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), q = 1 + 0.07 * Math.sin(a * 3 + 1) + 0.05 * Math.sin(a * 5); p.setX(i, p.getX(i) * q); p.setZ(i, p.getZ(i) * q); } // the lake in the park
        const m = new THREE.Mesh(g, k.pbr('water', k.isNight ? { color: 0x0c2a38, envMap: k.mats.steel.envMap, envMapIntensity: 0.1, roughness: 0.35 } : { color: 0x3b7f92, roughness: 0.14 })); m.position.set(-30, 0.35, -158); k.root.add(m); taken.push([-150, -158, 62], [-90, -158, 66], [-30, -158, 68], [30, -158, 66], [90, -158, 62]);
        for (let i = 0; i < 9; i++) { const x = -150 + i * 29, z = -175 + rnd() * 36; put('sail', new THREE.BoxGeometry(5, 0.8, 1.6).translate(x, 0.8, z)); bar('wood', [x, 0.8, z], [x, 9, z], 0.14); const t = new THREE.BufferGeometry(); t.setAttribute('position', new THREE.Float32BufferAttribute([x - 2.6, 1.6, z, x, 9, z, x + 2.2, 1.6, z + 0.4], 3)); t.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0], 2)); t.computeVertexNormals(); put('sail', t); } }
      // Flinders Street station
      { const X = 292, Z = -412, y = k.groundY(X, Z) - 1; taken.push([X - 45, Z, 24], [X, Z, 24], [X + 45, Z, 26], [X - 20, Z + 40, 18], [X + 22, Z + 40, 18], [X + 58, Z + 40, 16]); box('ochre', 124, 17, 26, X, y, Z); for (const v of [6, 11.5, 17]) box('cream', 125, 0.9, 27, X, y + v, Z); for (let x = -58; x <= 38; x += 8) { box('dark', 4.6, 4, 0.6, X + x, y + 1.2, Z + 13.1); put('dark', new THREE.CylinderGeometry(2.3, 2.3, 0.6, 16).rotateX(Math.PI / 2).translate(X + x, y + 5, Z + 13.1)); box('dark', 2.6, 3.2, 0.6, X + x, y + 7.6, Z + 13.1); box('dark', 2.6, 3.2, 0.6, X + x, y + 12.9, Z + 13.1); }
        const D = X + 52; box('ochre', 25, 24, 31, D, y, Z); box('cream', 26, 1.2, 32, D, y + 23, Z); cyl('ochre', 9.6, 10, 9, D, y + 24, Z, 24); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; cyl('cream', 0.7, 0.7, 8, D + Math.cos(a) * 10.4, y + 24.5, Z + Math.sin(a) * 10.4, 8); } cyl('cream', 11.2, 11.2, 1.2, D, y + 33, Z, 24); dome('copper', 10.4, D, y + 34, Z, 1.15, 28); cyl('cream', 1.6, 2, 4, D, y + 45.5, Z, 10); dome('copper', 1.9, D, y + 49.5, Z, 1.4, 12); for (const q of [-1, 1]) { box('ochre', 5, 31, 5, D + q * 11, y, Z + 14); dome('copper', 3, D + q * 11, y + 31, Z + 14, 1.3, 12); }
        put('dark', new THREE.CylinderGeometry(6.4, 6.4, 0.8, 24).rotateX(Math.PI / 2).translate(D, y + 7, Z + 15.4)); box('dark', 12.8, 7, 0.8, D, y, Z + 15.4); for (let i = 0; i < 7; i++) { const x = D - 7.2 + i * 2.4; put('sail', new THREE.CylinderGeometry(0.85, 0.85, 0.3, 16).rotateX(Math.PI / 2).translate(x, y + 15.2, Z + 15.8)); k.glows.push([x, y + 15.2, Z + 16.2, 0xffd9a0, 2]); } }
      // the gold-topped tower and its neighbours
      { const X = -52, Z = -492, y = k.groundY(X, Z) - 1; taken.push([X, Z, 30]); box('blue', 34, 232, 34, X, y, Z); for (let v = 20; v < 228; v += 13) box('sail', 34.5, 0.7, 34.5, X, y + v, Z); box('gold', 30, 40, 30, X, y + 232, Z); box('b1', 1.4, 240, 7, X + 17.4, y, Z + 6); box('steel', 12, 12, 12, X + 4, y + 272, Z); cyl('steel', 0.3, 0.7, 20, X, y + 284, Z, 6); }
      if (k.claim(-120, -470, 24)) box('bronze', 30, 190, 30, -120, 3, -470); if (k.claim(20, -520, 22)) { box('teal', 28, 205, 28, 20, 3, -520); k.frustum('teal', 28, 28, 26, 20, 208, -520, 0, 0.1); } if (k.claim(-90, -560, 20)) k.twisted('white', 25, 160, -90, -560, 0.8, 3);
      // the arts spire
      { const X = 60, Z = -440, y = k.groundY(X, Z) - 1; if (k.claim(X, Z, 17, 13)) { cyl('concrete', 16, 17, 7, X, y, Z, 28); k.lattice('sail', X, y + 6, Z, 74, (t) => 13 * Math.pow(1 - t, 1.7) + 0.7, 14, 0.9); cyl('gold', 0.1, 0.8, 46, X, y + 78, Z, 8); } }
      // the great cricket ground
      { const X = -392, Z = -432, y = k.groundY(X, Z), G = new THREE.LatheGeometry([[52, 0.3], [58, 2], [66, 9], [68, 13], [78, 26], [82, 26], [82, 0]].map(([a, b]) => new THREE.Vector2(a, b)), 56); taken.push([X, Z, 84]); put('concrete', G.scale(1, 1, 0.86).translate(X, y - 1, Z)); put('turf', new THREE.CylinderGeometry(53, 53, 0.4, 48).scale(1, 1, 0.86).translate(X, y, Z)); box('sandy', 3, 0.5, 20, X, y, Z);
        put('sail', new THREE.RingGeometry(62, 86, 56, 1).rotateX(-Math.PI / 2).scale(1, 1, 0.86).translate(X, y + 33, Z)); for (let i = 0; i < 28; i++) { const a = (i / 28) * 6.283, c = Math.cos(a), s = Math.sin(a) * 0.86; bar('steel', [X + c * 82, y + 20, Z + s * 82], [X + c * 84, y + 33, Z + s * 84], 0.6); } for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283 + 0.4, x = X + Math.cos(a) * 92, z = Z + Math.sin(a) * 80; cyl('steel', 0.7, 1.3, 66, x, y - 1, z, 10); box('sail', 11, 8, 1.2, x, y + 62, z, Math.atan2(X - x, Z - z)); k.glows.push([x, y + 66, z, 0xeaf2ff, 26]); } for (let i = 0; i < 44; i++) { const a = (i / 44) * 6.283; box(['b2', 'b1', 'b3'][i % 3], 4.2, 7, 1, X + Math.cos(a) * 82.4, y + 13, Z + Math.sin(a) * 71, Math.PI / 2 - a); } }
      // the exhibition palace with its dome
      { const X = 598, Z = -215, y = 0; taken.push([X, Z, 52], [X - 58, Z, 24]); box('creamM', 34, 19, 96, X, y, Z); box('creamM', 46, 24, 26, X, y, Z); k.frustum('iron', 34, 96, 7, X, y + 19, Z, 0, 0.1, 0.97); box('cream', 17, 11, 17, X, y + 24, Z); cyl('cream', 9.5, 10, 8, X, y + 35, Z, 16); dome('brickR', 10.4, X, y + 43, Z, 1.35, 8); cyl('cream', 1.7, 2.1, 6, X, y + 56.5, Z, 10); cyl('gold', 0.1, 0.5, 7, X, y + 62, Z, 6); for (const q of [-1, 1]) { box('creamM', 7, 32, 7, X - 21, y, Z + q * 12); dome('brickR', 4, X - 21, y + 32, Z + q * 12, 1.3, 8); } put('dark', new THREE.CylinderGeometry(6, 6, 0.8, 20).rotateZ(Math.PI / 2).translate(X - 23.2, y + 10, Z)); box('dark', 0.8, 10, 12, X - 23.2, y, Z); }
      // painted bathing boxes along the beach
      { const c = ['b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'cream']; for (let x = -430, i = 0; x < 520; x += 5.4, i++) { if (Math.abs(x - k.grandX) < 66 || i % 13 === 12) continue; const z = 46, y = k.groundY(x, z) + 0.1, a = c[(i * 3) % 7], b = c[(i * 5 + 2) % 7]; box(a, 3.2, 2.7, 4.2, x, y, z); k.frustum(b, 3.7, 4.6, 1.5, x, y + 2.7, z, 0, 0.04, 1); for (const q of [-1, 1]) { box(b, 1.5, 2, 0.1, x, y + 0.3, z + q * 2.14); for (const s of [-1.45, 1.45]) box('cream', 0.22, 2.7, 0.14, x + s, y, z + q * 2.12); if (i % 3 === 0) for (const w of [0.55, 1.45]) box('cream', 2.6, 0.28, 0.06, x, y + w, z + q * 2.12); } } }
      { box('wood', 9, 1, 190, 250, 1.4, 140); for (let z = 60; z < 232; z += 11) for (const s of [-4, 4]) box('wood', 0.8, 10, 0.8, 250 + s, -8, z); box('wood', 26, 1, 22, 250, 1.4, 236); box('cream', 13, 6, 9, 250, 2.4, 236); k.frustum('b1', 14.4, 10.4, 4, 250, 8.4, 236, 0, 0.3); cyl('cream', 1.4, 1.6, 6, 250, 11, 236, 10); dome('b1', 1.9, 250, 17, 236, 1, 10); } // pier with its kiosk
      // trams beside the road
      const tram = (i, s) => { const h = k.T.h[i], [x, y, z] = k.side(i, s * (L + 8.5)); if (z > 30 || !k.free(x, z, 7, -4)) return; taken.push([x, z, 8]); const at = (u) => [x + Math.sin(h) * u, z + Math.cos(h) * u]; box('tramG', 2.6, 1.4, 14.4, x, y + 0.35, z, h); box('tramY', 2.62, 1.5, 14.2, x, y + 1.75, z, h); box('dark', 2.68, 1, 12.6, x, y + 1.95, z, h); box('dark', 2.1, 1.1, 14.3, x, y + 1.9, z, h); box('cream', 2.3, 0.5, 13.4, x, y + 3.25, z, h); for (const u of [-4, 4]) { const [a, b] = at(u); box('dark', 2.2, 0.7, 2.6, a, y - 0.3, b, h); } const [a, b] = at(1), [e, f] = at(-3); bar('dark', [a, y + 3.7, b], [e, y + 5.6, f], 0.1); };
      for (let i = 26; i < k.T.n; i += 34) tram(i, (i / 34 | 0) % 2 ? 1 : -1);
      for (let i = 0; i < 10; i++) boat(k, -330 + i * 85 + rnd() * 30, 135 + rnd() * 90, 1.4, true);
      for (let i = 0; i < 46; i++) box(pick(k, ['blue', 'teal', 'white', 'bronze', 'blue']), 24 + rnd() * 14, 60 + rnd() * 170, 24, -420 + i * 18, -4, -780 - rnd() * 130);
      k.mountain(1100, -1700, 1000, 190, 0x72866f); k.mountain(-1000, -1800, 1300, 150, 0x72866f);
      k.forest('tree', 230, [-340, 270, -300, -40], 4, [1, 1.7], (x, z) => k.wild(x, z) > 0.3); k.forest('bush', 130, [-340, 270, -300, -40], 3, [0.6, 1.1], (x, z) => k.wild(x, z) > 0.3); for (let x = -420; x < 500; x += 14) if (Math.abs(x - k.grandX) > 66) k.plant('palm', x, 31, 1.05); k.forest('tree', 200, [-760, 760, -760, -20], 8, [0.8, 1.2]);
    },
  },
};

// upright and rooftop neon boards for the Tokyo streets: strips in strong colours, no lettering
function neon(k, x, z, h, w, d, H) {
  const c = Math.cos(h), s = Math.sin(h), cols = [0xff2e88, 0x19c8ff, 0xffa51f, 0x2ff08a, 0xff4030, 0x9a5bff], { THREE, rnd } = k; k.neon ||= { list: [] };
  for (const q of [-1, 1]) { if (rnd() < 0.35) continue; const o = q * (w / 2 + 0.7), u = (rnd() - 0.5) * (d - 3), L = Math.min(H - 8, 7 + rnd() * 12), g = new THREE.BoxGeometry(0.5, L, 1.7).rotateY(h).translate(x + c * o + s * u, 7 + L / 2, z - s * o + c * u); k.neon.list.push([g, cols[(rnd() * 6) | 0]]); }
  if (!k.neon.done) { k.neon.done = true; const old = k.inst; queueMicrotask(() => { const G = k.neon.list.map(([g, col]) => { const K = new THREE.Color(col), a = []; for (let i = 0; i < 24; i++) { const f = 0.55 + 0.45 * ((i * 7) % 3 ? 1 : 0); a.push(K.r * f, K.g * f, K.b * f); } g.setAttribute('color', new THREE.Float32BufferAttribute(a, 3)); return g; }); const m = new THREE.Mesh(k.mergeGeometries(G), new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color().setScalar(k.isNight ? 1.7 : 0.8) })); k.root.add(m); }); }
}
const part = (k, mat, g, X, Y, Z, ry, s) => k.put(mat, g.scale(s, s, s).rotateY(ry).translate(X, Y, Z));
function legs(k, mat, w, l, h, r, ...at) { for (const a of [-1, 1]) for (const b of [-1, 1]) part(k, mat, new k.THREE.CylinderGeometry(r, r * 0.85, h, 8).translate(a * w, h / 2, b * l), ...at); }
function elephant(k, x, y, z, ry, s) { const T = k.THREE, at = [x, y - 0.1, z, ry, s], S = (r, a, b, c, X, Y, Z) => part(k, 'ele', new T.SphereGeometry(r, 14, 10).scale(a, b, c).translate(X, Y, Z), ...at); S(1.35, 0.85, 0.9, 1.4, 0, 2.3, 0); S(0.75, 0.9, 1, 0.9, 0, 2.9, 2.1); for (const q of [-1, 1]) S(0.7, 0.75, 1, 0.12, q * 0.95, 2.9, 1.85); legs(k, 'ele', 0.65, 1.1, 1.8, 0.33, ...at); part(k, 'ele', new T.CylinderGeometry(0.24, 0.1, 2.3, 8).rotateX(0.18).translate(0, 1.55, 2.95), ...at); for (const q of [-1, 1]) part(k, 'sail', new T.CylinderGeometry(0.02, 0.07, 0.9, 6).rotateX(-2.2).translate(q * 0.3, 2.2, 3), ...at); }
function giraffe(k, x, y, z, ry, s) { const T = k.THREE, at = [x, y - 0.1, z, ry, s]; part(k, 'gir', new T.SphereGeometry(0.75, 12, 10).scale(0.75, 0.85, 1.4).translate(0, 2.9, 0), ...at); legs(k, 'gir', 0.32, 0.65, 2.5, 0.11, ...at); part(k, 'gir', new T.CylinderGeometry(0.14, 0.3, 2.9, 8).rotateX(0.32).translate(0, 4.5, 1.25), ...at); part(k, 'gir', new T.SphereGeometry(0.24, 10, 8).scale(0.8, 0.85, 1.7).translate(0, 5.9, 1.9), ...at); }
function zebra(k, x, y, z, ry, s) { const T = k.THREE, at = [x, y - 0.1, z, ry, s]; for (let i = 0; i < 7; i++) part(k, i % 2 ? 'dark' : 'zebra', new T.CylinderGeometry(0.42 - Math.abs(i - 3) * 0.025, 0.42 - Math.abs(i - 3) * 0.025, 0.25, 12).rotateX(Math.PI / 2).translate(0, 1.25, -0.75 + i * 0.25), ...at); legs(k, 'zebra', 0.24, 0.65, 1.05, 0.08, ...at); part(k, 'zebra', new T.CylinderGeometry(0.15, 0.25, 0.9, 8).rotateX(0.7).translate(0, 1.7, 1.05), ...at); part(k, 'zebra', new T.SphereGeometry(0.2, 10, 8).scale(0.8, 0.9, 1.8).translate(0, 2, 1.5), ...at); }
function camel(k, x, y, z, ry) { const T = k.THREE, at = [x, y - 0.1, z, ry, 1]; part(k, 'lime', new T.SphereGeometry(0.75, 12, 10).scale(0.75, 0.8, 1.45).translate(0, 1.9, 0), ...at); part(k, 'lime', new T.ConeGeometry(0.5, 0.95, 10).translate(0, 2.7, -0.05), ...at); legs(k, 'lime', 0.32, 0.75, 1.6, 0.11, ...at); part(k, 'lime', new T.CylinderGeometry(0.14, 0.2, 1.5, 8).rotateX(0.55).translate(0, 2.5, 1.35), ...at); part(k, 'lime', new T.SphereGeometry(0.2, 10, 8).scale(0.8, 0.9, 1.8).translate(0, 3.15, 1.85), ...at); }
