// Pure race simulation: no graphics here, so it can also be tested from Node.
// Heading h: forward = (sin h, cos h). Right of forward = (-cos h, sin h). Steer > 0 = right.
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const wrapPi = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export const SPEC = { accel: 13.5, vmax: 74, brake: 30, lat: 24, grip: 8 }; // the middle of the field; every car in cars.js has its own numbers
export const DIFFICULTY = {
  easy: { skill: 0.79, spread: 0.022, band: 0.05 },
  normal: { skill: 0.897, spread: 0.018, band: 0.03 },
  hard: { skill: 0.98, spread: 0.012, band: 0.015 },
};
export const DRIVERS = [
  { name: 'Nadia', color: 0x0fa3b1 }, { name: 'Kofi', color: 0xf2b705 }, { name: 'Karim', color: 0xf4f1ea },
  { name: 'Lena', color: 0x5b2a86 }, { name: 'Diego', color: 0x2f9e44 },
  { name: 'Yuki', color: 0xe8590c }, { name: 'Amara', color: 0x1c4fd8 },
];

export function buildTrack(def) {
  const P = def.pts, m = P.length, dense = [];
  for (let i = 0; i < m; i++) {
    const [a, b, c, d] = [P[(i + m - 1) % m], P[i], P[(i + 1) % m], P[(i + 2) % m]];
    for (let j = 0; j < 60; j++) {
      const t = j / 60, t2 = t * t, t3 = t2 * t;
      dense.push([0, 1, 2].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3)));
    }
  }
  const cum = [0];
  for (let i = 1; i <= dense.length; i++) {
    const a = dense[i - 1], b = dense[i % dense.length];
    cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const L = cum[dense.length], n = Math.round(L / 3), ds = L / n;
  const F = () => new Float64Array(n);
  const T = { def, n, L, ds, hw: def.halfWidth, lim: def.halfWidth + def.runoff, x: F(), y: F(), z: F(), tx: F(), tz: F(), h: F(), k: F(), line: F(), v: F() };
  for (let i = 0, j = 0; i < n; i++) {
    const s = i * ds;
    while (cum[j + 1] < s) j++;
    const f = (s - cum[j]) / (cum[j + 1] - cum[j]), a = dense[j], b = dense[(j + 1) % dense.length];
    T.x[i] = a[0] + (b[0] - a[0]) * f; T.z[i] = a[1] + (b[1] - a[1]) * f; T.y[i] = a[2] + (b[2] - a[2]) * f;
  }
  const at = (i) => ((i % n) + n) % n;
  T.at = at;
  for (let i = 0; i < n; i++) {
    const a = at(i - 1), b = at(i + 1), dx = T.x[b] - T.x[a], dz = T.z[b] - T.z[a], l = Math.hypot(dx, dz);
    T.tx[i] = dx / l; T.tz[i] = dz / l; T.h[i] = Math.atan2(dx, dz);
  }
  for (let i = 0; i < n; i++) T.k[i] = wrapPi(T.h[at(i + 3)] - T.h[at(i - 3)]) / (6 * ds);
  // Racing line: pull an elastic band tight inside the road.
  const o = T.line, edge = T.hw - 2.2;
  const qx = (i) => T.x[i] - T.tz[i] * o[i], qz = (i) => T.z[i] + T.tx[i] * o[i];
  for (const st of [32, 16, 8, 4, 2, 1]) for (let it = 0; it < 80; it++) for (let i = 0; i < n; i++) {
    const a = at(i - st), b = at(i + st);
    const ex = (qx(a) + qx(b)) / 2 - qx(i), ez = (qz(a) + qz(b)) / 2 - qz(i);
    o[i] = clamp(o[i] + 0.5 * (-ex * T.tz[i] + ez * T.tx[i]), -edge, edge);
  }
  for (let i = 0; i < n; i++) {
    const a = at(i - 5), b = at(i + 5);
    const h1 = Math.atan2(qx(i) - qx(a), qz(i) - qz(a)), h2 = Math.atan2(qx(b) - qx(i), qz(b) - qz(i));
    const kk = Math.abs(wrapPi(h2 - h1)) / Math.hypot(qx(b) - qx(i), qz(b) - qz(i));
    T.v[i] = Math.min(SPEC.vmax * 1.1, Math.sqrt((SPEC.lat * 0.93) / Math.max(kk, 1e-4)));
  }
  for (let r = 0; r < 2; r++) for (let i = n - 1; i >= 0; i--) T.v[i] = Math.min(T.v[i], Math.sqrt(T.v[at(i + 1)] ** 2 + 2 * 20 * ds));
  return T;
}

// Find where a car is on the track: updates c.i (sample), c.d (offset, right positive), c.y, c.prog
export function locate(T, c, full) {
  let best = 1e18, bi = c.i;
  const span = full ? T.n / 2 : 12;
  for (let j = -span; j <= span; j++) {
    const i = T.at(Math.round(c.i + j)), q = (c.x - T.x[i]) ** 2 + (c.z - T.z[i]) ** 2;
    if (q < best) { best = q; bi = i; }
  }
  const dx = c.x - T.x[bi], dz = c.z - T.z[bi];
  const along = clamp(dx * T.tx[bi] + dz * T.tz[bi], -T.ds, T.ds);
  c.d = -dx * T.tz[bi] + dz * T.tx[bi];
  const s = bi * T.ds + along;
  let ds = s - c.s;
  if (ds > T.L / 2) ds -= T.L; else if (ds < -T.L / 2) ds += T.L;
  c.prog += ds; c.s = s; c.i = bi;
  const o = T.at(bi + (along < 0 ? -1 : 1)), f = Math.abs(along) / T.ds;
  c.y = T.y[bi] + (T.y[o] - T.y[bi]) * f;
  c.slope = (T.y[T.at(bi + 2)] - T.y[T.at(bi - 2)]) / (4 * T.ds);
}

export function placeCar(T, c, prog, d) {
  const i = T.at(Math.round(prog / T.ds));
  c.i = i; c.s = i * T.ds; c.prog = Math.round(prog / T.ds) * T.ds;
  c.x = T.x[i] - T.tz[i] * d; c.z = T.z[i] + T.tx[i] * d; c.h = T.h[i];
  c.vx = c.vz = c.w = 0; c.speed = 0; c.slip = 0; c.drift = false;
  locate(T, c);
}

export function makeCar(name, color, spec = SPEC) {
  return { name, color, spec, x: 0, y: 0, z: 0, h: 0, vx: 0, vz: 0, w: 0, i: 0, s: 0, d: 0, prog: 0, slope: 0, speed: 0, slip: 0, drift: false,
    nitro: 0.35, boosting: false, draft: false, steer: 0, brake: 0, lap: 0, lapStart: 0, laps: [], finish: 0, hit: 0, wall: 0, side: 0, skill: 1, bias: 0 };
}

export function stepCar(T, c, inp, dt) {
  const S = c.spec;
  c.steer += clamp(inp.steer - c.steer, -dt * 6, dt * 6);
  c.brake = inp.brake;
  let fx = Math.sin(c.h), fz = Math.cos(c.h);
  let vf = c.vx * fx + c.vz * fz;
  const av = Math.abs(vf);
  if (inp.hand && av > 14 && Math.abs(c.steer) > 0.25) c.drift = true;
  if (c.drift && !inp.hand && (Math.abs(c.slip) < 0.1 || av < 12)) c.drift = false;
  let wm = Math.min(av / 8, S.lat / Math.max(av, 9));
  if (c.drift) wm *= 1.4;
  const target = -c.steer * wm * Math.sign(vf || 1);
  c.w += (target - c.w) * Math.min(1, dt * 11);
  c.h += c.w * dt;
  fx = Math.sin(c.h); fz = Math.cos(c.h);
  const rx = -fz, rz = fx;
  vf = c.vx * fx + c.vz * fz;
  let vr = c.vx * rx + c.vz * rz;
  const g = c.drift ? 2.5 : S.grip, vr2 = vr * Math.exp(-g * dt);
  vf = Math.sign(vf || 1) * Math.sqrt(vf * vf + (vr * vr - vr2 * vr2) * 0.9);
  vr = vr2;
  // engine, brakes, nitro
  c.boosting = !!inp.nitro && c.nitro > 0 && inp.throttle > 0 && vf > 5;
  if (c.boosting) c.nitro = Math.max(0, c.nitro - dt * 0.3);
  const vmax = S.vmax * (c.boosting ? 1.17 : 1) * (c.draft ? 1.05 : 1);
  let a = 0;
  if (inp.throttle > 0) a += inp.throttle * (S.accel + (c.boosting ? 11 : 0)) * (vf > 0 ? 1 - (vf / vmax) ** 2 : 1.6);
  else a -= Math.sign(vf) * Math.min(3, av);
  if (inp.brake > 0) a -= vf > 0.5 ? S.brake * inp.brake : (vf > -11 ? 9 : 0);
  if (inp.hand) a -= Math.sign(vf) * Math.min(7, av);
  if (c.drift) a -= 2.5;
  if (Math.abs(c.d) > T.hw + 0.4) a -= Math.sign(vf) * Math.max(0, av - 27) * 0.75; // sand slows you
  vf += a * dt;
  c.vx = fx * vf + rx * vr; c.vz = fz * vf + rz * vr;
  c.x += c.vx * dt; c.z += c.vz * dt;
  c.speed = vf; c.slip = av > 4 ? Math.atan2(vr, Math.abs(vf)) : 0;
  if (c.drift && Math.abs(c.slip) > 0.12) c.nitro = Math.min(1, c.nitro + dt * 0.26 * Math.min(1.3, Math.abs(c.slip) / 0.3));
  if (c.draft) c.nitro = Math.min(1, c.nitro + dt * 0.12);
  locate(T, c);
  // barriers
  const lim = T.lim - 1.05;
  c.wall = 0;
  if (Math.abs(c.d) > lim) {
    const sd = Math.sign(c.d), nx = -T.tz[c.i] * sd, nz = T.tx[c.i] * sd, over = Math.abs(c.d) - lim;
    c.x -= nx * over; c.z -= nz * over; c.d = sd * lim;
    const out = c.vx * nx + c.vz * nz;
    if (out > 0) {
      c.vx -= nx * out * 1.25; c.vz -= nz * out * 1.25;
      const loss = 1 - Math.min(0.35, out * 0.012) - dt * 0.5;
      c.vx *= loss; c.vz *= loss; c.wall = out; c.side = sd;
      // turn the nose back along the wall
      const along = Math.cos(c.h - T.h[c.i]) >= 0 ? T.h[c.i] : T.h[c.i] + Math.PI;
      c.h += wrapPi(along - c.h) * Math.min(1, dt * 7);
      c.drift = false;
    }
  }
}

export function aiInput(T, c, cars, t) {
  const v = Math.max(6, c.speed);
  // choose a side when closing on somebody
  let want = c.bias;
  for (const o of cars) {
    if (o === c) continue;
    const gap = o.prog - c.prog;
    if (gap > 1 && gap < 9 + v * 0.35 && o.speed < c.speed + 2 && Math.abs(o.d - c.d) < 3.2) want = (o.d > 0 ? -3.4 : 3.4) + o.d - T.line[c.i];
    else if (Math.abs(gap) < 5 && Math.abs(o.d - c.d) < 2.9) want = c.off + (c.d > o.d ? 1.6 : -1.6);
  }
  c.off += clamp(want - c.off, -0.05, 0.05);
  const ahead = 7 + v * 0.42, j = T.at(c.i + Math.round(ahead / T.ds));
  const off = clamp(T.line[j] + c.off, -T.hw + 1.4, T.hw - 1.4);
  const dx = T.x[j] - T.tz[j] * off - c.x, dz = T.z[j] + T.tx[j] * off - c.z;
  const diff = wrapPi(Math.atan2(dx, dz) - c.h), need = (2 * v * Math.sin(diff)) / Math.hypot(dx, dz);
  const wm = Math.min(v / 8, c.spec.lat / Math.max(v, 9));
  const vt = Math.min(T.v[T.at(c.i + 2)] * Math.sqrt(c.spec.lat / SPEC.lat), c.spec.vmax * 1.1) * c.skill * c.band;
  const straight = T.v[T.at(c.i + 50)] > 66 && T.v[c.i] > 66;
  return { steer: clamp(-need / wm, -1, 1), throttle: c.speed < vt ? 1 : 0, brake: c.speed > vt + 1.5 ? 1 : 0, hand: false, nitro: c.nitro > 0.9 || (c.boosting && straight) };
}

function collide(a, b) {
  const R = 1.05, F = 1.2;
  if ((a.x - b.x) ** 2 + (a.z - b.z) ** 2 > 40 || Math.abs(a.y - b.y) > 3) return;
  let deep = 0, nx = 0, nz = 0;
  for (const p of [-F, F]) for (const q of [-F, F]) {
    const dx = a.x + Math.sin(a.h) * p - b.x - Math.sin(b.h) * q, dz = a.z + Math.cos(a.h) * p - b.z - Math.cos(b.h) * q;
    const l = Math.hypot(dx, dz) || 0.01, ov = 2 * R - l;
    if (ov > deep) { deep = ov; nx = dx / l; nz = dz / l; }
  }
  if (!deep) return;
  a.x += nx * deep / 2; a.z += nz * deep / 2; b.x -= nx * deep / 2; b.z -= nz * deep / 2;
  const rel = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;
  if (rel < 0) {
    const j = -rel * 0.62;
    a.vx += nx * j; a.vz += nz * j; b.vx -= nx * j; b.vz -= nz * j;
    a.hit = Math.max(a.hit, -rel); b.hit = Math.max(b.hit, -rel);
  }
}

export class Race {
  constructor(track, { difficulty = 'normal', playerColor = 0xd7263d, playerSpec = SPEC, rivals = [], grid = 8, name = 'You', rng = Math.random } = {}) { // grid: your starting place, 1 = front
    this.T = track; this.laps = track.def.laps; this.diff = DIFFICULTY[difficulty]; this.time = 0; this.phase = 'count'; this.count = 3.6; this.events = [];
    this.player = makeCar(name, playerColor, playerSpec);
    const ai = DRIVERS.map((d, i) => {
      const c = makeCar(d.name, d.color, rivals[i]?.spec);
      c.ai = true; c.off = 0; c.band = 1;
      c.skill = (track.def.ease ?? 1) * this.diff.skill + (3 - i) * this.diff.spread * 0.8 + (rng() - 0.5) * 0.012;
      c.bias = (rng() - 0.5) * 2.2; c.nitro = rng() * 0.4;
      return c;
    });
    this.cars = [...ai, this.player]; // you are always last in this list; the grid is set below
    this.player.off = 0; this.player.band = 1; this.player.skill = 0.9;
    const start = [...ai]; start.splice(Math.min(ai.length, Math.max(0, grid - 1)), 0, this.player);
    start.forEach((c, i) => { placeCar(track, c, -9 - i * 7.5, i % 2 ? 3.4 : -3.4); c.off = c.d - track.line[c.i]; });
    this.order = start;
  }
  step(dt, input) {
    const { T, cars, player } = this;
    if (this.phase === 'count') {
      const b = Math.ceil(this.count - 0.6);
      this.count -= dt;
      const n = Math.ceil(this.count - 0.6);
      if (n !== b && n >= 0) this.events.push({ type: 'count', n });
      if (this.count <= 0.6) this.phase = 'race';
      return;
    }
    this.time += dt;
    for (const c of cars) {
      c.draft = false; c.hit = 0;
      const fx = Math.sin(c.h), fz = Math.cos(c.h);
      if (c.speed > 35) for (const o of cars) {
        if (o === c || o.speed < 30) continue;
        const dx = o.x - c.x, dz = o.z - c.z, f = dx * fx + dz * fz, r = Math.abs(-dx * fz + dz * fx);
        if (f > 4 && f < 30 && r < 2) c.draft = true;
      }
      if (c.ai && !c.finish) { const gap = player.prog - c.prog; c.band = 1 + clamp(gap / 180, -1, 1) * this.diff.band; c.nitro = Math.min(1, c.nitro + dt * 0.03); }
      const auto = c.ai || c.finish;
      if (c.finish) c.band = 0.8;
      stepCar(T, c, auto ? aiInput(T, c, cars, this.time) : input, dt);
    }
    for (let i = 0; i < cars.length; i++) for (let j = i + 1; j < cars.length; j++) collide(cars[i], cars[j]);
    for (const c of cars) {
      const lap = Math.floor(c.prog / T.L) + 1;
      if (lap > c.lap) {
        if (c.lap > 0) {
          const t = this.time - c.lapStart; c.laps.push(t);
          if (c === player && !c.finish) this.events.push({ type: 'lap', t, best: t <= Math.min(...c.laps), final: lap === this.laps });
        }
        c.lap = lap; c.lapStart = this.time;
        if (lap > this.laps && !c.finish) { c.finish = this.time; this.events.push({ type: 'finish', car: c }); }
      }
    }
    this.order.sort((a, b) => (a.finish && b.finish ? a.finish - b.finish : a.finish ? -1 : b.finish ? 1 : b.prog - a.prog));
  }
  place(c = this.player) { return this.order.indexOf(c) + 1; }
  results() { // drivers still on track get an estimated time
    const goal = this.laps * this.T.L;
    return this.order.map((c) => ({ name: c.name, color: c.color, you: c === this.player, best: c.laps.length ? Math.min(...c.laps) : 0,
      time: c.finish || this.time + (goal - c.prog) / Math.max(20, c.prog / this.time), est: !c.finish }));
  }
  reset(c = this.player) { const p = c.prog; placeCar(this.T, c, p, 0); }
}
