// The player's progress: name, points, cars and the challenge. No graphics here, so it can be tested on its own.
import { CARS, COLORS, carById, colorHex, START_POINTS, PLACE_POINTS, SELL } from './cars.js';
export const TOP = 3; // finish in the first three to reach the next city
const shuffle = (list, rng) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export class Career {
  constructor(store, cities, rng = Math.random) { this.store = store; this.cities = cities; this.rng = rng; this.p = null;
    try { const p = JSON.parse(store.get('player', 'null')); if (p && typeof p.name === 'string' && Number.isFinite(p.points)) this.p = this.clean(p); } catch { /* unreadable save: sign up again */ } }
  clean(p) { // a save from an older version, or one that was damaged, must not break the game
    const cars = CARS.map((c) => c.id).filter((id) => p.cars?.includes?.(id)), ch = p.challenge; if (!cars.length) cars.push('starter'); // you always have one car
    const ok = ch && Array.isArray(ch.order) && ch.order.length > 0 && new Set(ch.order).size === ch.order.length && ch.order.every((c) => this.cities.includes(c)) && ch.stage >= 0 && ch.stage < ch.order.length;
    return { name: p.name.slice(0, 14) || 'Player', points: Math.max(0, Math.round(p.points)), cars, car: cars.includes(p.car) ? p.car : cars[0], paint: Object.fromEntries(CARS.filter((c) => cars.includes(c.id) && COLORS.some((k) => k.id === p.paint?.[c.id])).map((c) => [c.id, p.paint[c.id]])), best: p.best && typeof p.best === 'object' ? p.best : {}, races: p.races | 0, wins: p.wins | 0, tours: p.tours | 0, challenge: ok ? { order: ch.order, stage: ch.stage, grid: Math.min(8, Math.max(1, ch.grid | 0 || 8)), tries: ch.tries | 0 } : null };
  }
  save() { this.store.set('player', JSON.stringify(this.p)); }
  register(name) { this.p = this.clean({ name: name.trim(), points: START_POINTS, cars: ['starter'], car: 'starter' }); this.save(); }
  owns(id) { return this.p.cars.includes(id); }
  paintOf(id) { return this.p?.paint[id] || carById(id).paint; }
  get car() { const c = carById(this.p?.car); return { ...c, color: colorHex(this.paintOf(c.id)) }; } // the car you drive, in your colour
  repaint(id, color) { if (!this.owns(id) || !COLORS.some((k) => k.id === color)) return false; this.p.paint[id] = color; this.save(); return true; }
  buy(id, color) { const c = carById(id); if (c.id !== id || this.owns(id) || this.p.points < c.points) return false; this.p.points -= c.points; this.p.cars.push(id); this.p.car = id; if (!this.repaint(id, color)) this.save(); return true; }
  // Selling gives half of the shop price. Your last car cannot be sold.
  worth(id) { return Math.round(carById(id).points * SELL); }
  canSell(id) { return this.owns(id) && this.p.cars.length > 1; }
  sell(id) { if (!this.canSell(id)) return 0; const got = this.worth(id), p = this.p; p.cars = p.cars.filter((c) => c !== id); delete p.paint[id]; p.points += got; if (p.car === id) p.car = [...p.cars].sort((a, b) => carById(b).points - carById(a).points)[0]; this.save(); return got; }
  rename(name) { const n = String(name).trim().slice(0, 14); if (!n) return false; this.p.name = n; this.save(); return true; }
  use(id) { if (!this.owns(id)) return false; this.p.car = id; this.save(); return true; }
  newChallenge() { this.p.challenge = { order: shuffle(this.cities, this.rng), stage: 0, grid: 8, tries: 0 }; this.save(); return this.p.challenge; }
  get challenge() { return this.p.challenge; }
  get nextCity() { const c = this.p.challenge; return c && c.order[c.stage]; }
  // Called once when a race ends. In the challenge, a top-three place opens the next city and becomes your starting place there.
  finish({ city, place, best, challenge }) {
    const p = this.p, gained = PLACE_POINTS[place - 1] ?? 0, old = p.best[city]; p.points += gained; p.races++; if (place === 1) p.wins++;
    const record = !!best && (!old || best < old); if (record) p.best[city] = best;
    const out = { gained, record, old, advanced: false, done: false };
    if (challenge && p.challenge && this.nextCity === city) { const c = p.challenge;
      if (place <= TOP) { out.advanced = true; c.grid = place; c.stage++; c.tries = 0; if (c.stage >= c.order.length) { out.done = true; p.tours++; p.challenge = null; } } else c.tries++; }
    this.save(); return out;
  }
}
// The weather is drawn before every race; the player cannot choose it.
export const drawWeather = (rng = Math.random) => ({ night: rng() < 0.5, rain: rng() < 0.4 });
export const weatherText = (w) => `${w.night ? 'Night' : 'Day'}, ${w.rain ? 'rain' : 'dry road'}`;
