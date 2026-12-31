// The opening film, played by the game itself: your car on the grid, the start, the city from the air, the front wheel at full speed, and the name.
// The sound (js/intro-sound.js) is made for exactly these cuts.
import INTRO from './intro-sound.js';
import { placeCar } from './sim.js';
const CUTS = [0, 2, 4.1, 5.6, 7], END = 10, ease = (x) => x * x * (3 - 2 * x), mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
export const film = {
  t: 0, cut: -1, pace: 0, on: false, clock: null, // clock can be set by hand to look at one moment
  begin(race, T, box) { Object.assign(this, { race, T, box, cut: -1, t: 0, on: true, t0: performance.now() }); this.next(); },
  // moves the story on; true on a cut, so the camera jumps instead of gliding
  next() { this.t = this.clock ?? (performance.now() - this.t0) / 1000; const c = CUTS.findLastIndex((x) => this.t >= x); this.pace = c === 0 ? 0 : c === 4 ? 0.2 : 1; if (c === this.cut) return false; this.cut = c;
    const { race, T } = this, me = race.player; race.phase = 'race';
    if (c === 1) { const i = T.at(me.i + 9); this.post = { i, side: me.d > 0 ? -1 : 1 }; }
    if (c >= 2 && !this.fast) { // the pack at full speed on the longest straight, you in front
      let best = -1, at = 0; for (let i = 0; i < T.n; i += 4) { let v = 99; for (let j = 0; j < 95; j += 5) v = Math.min(v, T.v[T.at(i + j)] - Math.abs(T.k[T.at(i + j)]) * 900); if (v > best) { best = v; at = i; } }
      [me, ...race.cars.filter((x) => x !== me)].forEach((x, i) => { placeCar(T, x, (at + 30) * T.ds - i * 8.5 - (i ? 4 : 0), i % 2 ? 2.6 : -2.6); x.off = x.d - T.line[x.i]; x.vx = Math.sin(x.h) * 62; x.vz = Math.cos(x.h) * 62; x.speed = 62; x.lap = 1; }); this.fast = true; }
    me.skill = 1.25; me.nitro = c >= 3 ? 1 : 0; this.box.classList.toggle('named', c === 4); return true; },
  // where the camera is, in metres ahead, to the right and above your car
  shoot(c, cam) {
    const n = this.cut, a = CUTS[n], b = CUTS[n + 1] ?? END, k = Math.min(1, Math.max(0, (this.t - a) / (b - a))), s = Math.sin(c.h), q = Math.cos(c.h), tall = c.tall || 0;
    const set = (p, l, fov) => { cam.p.set(c.x + s * p[0] - q * p[1], c.y + p[2] - (c.slope || 0) * -p[0], c.z + q * p[0] + s * p[1]); cam.l.set(c.x + s * l[0] - q * l[1], c.y + l[2], c.z + q * l[0] + s * l[1]); cam.fov = fov; };
    if (n === 0) set(mix([3.5, -1.9, 0.5 + tall], [4.9, 1.7, 0.62 + tall], ease(k)), mix([1.5, -0.7, 0.62 + tall], [0.6, 0.1, 0.62 + tall], ease(k)), 40 - 4 * k);
    else if (n === 1) { const { i, side } = this.post, T = this.T, d = side * (T.hw - 0.9); cam.p.set(T.x[i] - T.tz[i] * d, T.y[i] + 0.55, T.z[i] + T.tx[i] * d); cam.l.set(c.x, c.y + 0.7, c.z); cam.fov = 44; }
    else if (n === 2) set(mix([27, 5, 11], [15, -4.5, 5.5], ease(k)), [-7, 0, 0], 50);
    else if (n === 3) set(mix([3.1, -2.2, 0.55], [2.3, -2.7, 0.75], k), [-2.6, -0.2, 0.75 + tall], 64);
    else set(mix([6.6, 2.3, 0.7], [5.4, 3.1, 0.85], ease(k)), [0.4, 0, 1.55 + tall], 46);
  },
};
export async function playIntro(box, sound, { roll, done }) {
  const line = box.querySelector('#loading'), KINDS = ['pointerdown', 'keydown'], calm = matchMedia('(prefers-reduced-motion: reduce)').matches, finger = matchMedia('(hover: none)').matches;
  const press = () => { let on; const stop = () => KINDS.forEach((t) => removeEventListener(t, on, true)); // one click or key, kept away from the menu underneath
    return { stop, wait: new Promise((f) => { on = (e) => { if (e.type === 'keydown' && (e.repeat || ['Shift', 'Control', 'Alt', 'Meta', 'Tab'].includes(e.key))) return; e.preventDefault(); e.stopPropagation(); stop(); f(); }; KINDS.forEach((t) => addEventListener(t, on, true)); }) }; };
  await box.querySelector('.shot').decode?.().catch(() => {});
  line.textContent = finger ? 'Tap to start' : 'Click or press any key to start'; box.classList.add('ready'); await press().wait; // browsers allow sound only after a click or a key
  sound.start(); const x = sound.ctx, from = calm ? CUTS[4] - 1 : 0; let src;
  if (x) try { const bytes = Uint8Array.from(atob(INTRO), (c) => c.charCodeAt(0)), buffer = await x.decodeAudioData(bytes.buffer); src = x.createBufferSource(); src.buffer = buffer; src.gain = x.createGain(); src.gain.gain.value = 1.25; src.connect(src.gain).connect(sound.out); src.start(0, from); } catch { /* no sound, the picture still plays */ }
  if (finger) box.querySelector('#skip').textContent = 'Tap to skip';
  box.classList.add('play'); if (calm) box.classList.add('still', 'named'); else { film.fast = false; roll(film); }
  const skip = press(); await Promise.race([new Promise((f) => { if (calm) setTimeout(f, 3000); else { const id = setInterval(() => { if (film.t >= END || !film.on) { clearInterval(id); f(); } }, 60); } }), skip.wait]); skip.stop();
  if (src) src.gain.gain.setTargetAtTime(0, x.currentTime, 0.12);
  film.on = false; box.classList.add('out'); done(); setTimeout(() => box.remove(), 600);
}
