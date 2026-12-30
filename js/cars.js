// The garage: every car in the shop, its points and how it drives. Names and points are Samer's list; the shapes are our own.
// spec: accel m/s2, vmax m/s, brake m/s2, lat = cornering grip m/s2, grip = how quickly a slide stops
const spec = (accel, vmax, lat, brake = 30, grip = 8) => ({ accel, vmax, brake, lat, grip });
// The five basic colours. Every car can have any of them, free of charge.
export const COLORS = [
  { id: 'white', name: 'White', hex: 0xe9e6df }, { id: 'black', name: 'Black', hex: 0x101114 }, { id: 'red', name: 'Red', hex: 0xd40f1c }, { id: 'blue', name: 'Blue', hex: 0x1d55b8 }, { id: 'yellow', name: 'Yellow', hex: 0xf2b705 },
];
export const colorHex = (id) => (COLORS.find((c) => c.id === id) || COLORS[0]).hex;
export const CARS = [
  { id: 'starter', name: 'City 1.6', points: 0, paint: 'blue', style: 'city', spec: spec(12.2, 69, 22.9), text: 'Your first car. Honest, light and a little slow.' },
  { id: 'jeep', name: 'Jeep', points: 500, paint: 'yellow', style: 'jeep', spec: spec(12.6, 69.5, 23.2, 30, 8.4), text: 'Tall and tough. Steady when you slide.' },
  { id: 'prado', name: 'Toyota Prado', points: 800, paint: 'blue', style: 'prado', spec: spec(12.9, 71.5, 23.4, 31, 8.4), text: 'Heavy but sure-footed.' },
  { id: 'bmw', name: 'BMW', points: 800, paint: 'yellow', style: 'bmw', spec: spec(13.4, 72.5, 24.4, 32), text: 'Sharp in the corners.' },
  { id: 'mercedes', name: 'Mercedes', points: 1500, paint: 'white', style: 'mercedes', spec: spec(13.9, 75, 24.8, 32), text: 'Fast and calm on long straights.' },
  { id: 'ram', name: 'Ram', points: 1500, paint: 'black', style: 'ram', spec: spec(14.8, 74, 24.0, 31, 8.2), text: 'Huge pull out of slow corners.' },
  { id: 'corvette', name: 'Corvette', points: 2000, paint: 'blue', style: 'corvette', spec: spec(14.8, 78, 25.6, 33), text: 'A proper sports car at last.' },
  { id: 'lamborghini', name: 'Lamborghini', points: 2500, paint: 'blue', style: 'lamborghini', spec: spec(15.3, 80, 26.3, 34), text: 'Low, wide and very loud.' },
  { id: 'ferrari', name: 'Ferrari', points: 3000, paint: 'red', style: 'ferrari', spec: spec(15.7, 81.5, 26.9, 35), text: 'The best car in the corners.' },
  { id: 'bugatti', name: 'Bugatti', points: 4000, paint: 'black', style: 'bugatti', spec: spec(16.8, 86, 26.6, 35), text: 'Nothing here is faster in a straight line.' },
].map((c) => ({ ...c, color: colorHex(c.paint) })); // paint = the colour it has until you choose another
export const carById = (id) => CARS.find((c) => c.id === id) || CARS[0];
export const START_POINTS = 100;
export const PLACE_POINTS = [50, 35, 20, 10, 10, 10, 5, 5]; // first to eighth
// Rivals drive cars close to yours, so a better car helps you win but the race stays a race.
export function pickRivals(id, n, rng = Math.random) {
  const i = CARS.findIndex((c) => c.id === id); return Array.from({ length: n }, (_, k) => CARS[Math.max(0, Math.min(CARS.length - 1, i - 2 + (k + ((rng() * 2) | 0)) % 4))]);
}
