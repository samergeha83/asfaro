// Cars that began as downloaded 3D models. app/model.mjs makes the files in cars3d/; here they become shapes like the ones in models.js.
import * as THREE from 'three';
import gt from './cars3d/asfaro-gt.js';
import bugatti from './cars3d/bugatti.js';
import corvette from './cars3d/corvette.js';
import ferrari from './cars3d/ferrari.js';
import prado from './cars3d/prado.js';
import bmw from './cars3d/bmw.js';
import jeep from './cars3d/jeep.js';
import mercedes from './cars3d/mercedes.js';
import ram from './cars3d/ram.js';
import lamborghini from './cars3d/lamborghini.js';
// lamp, tail, pipe: where the lights glow and the nitro flame starts [x, y(, z)]; back = z of the rear end; seat = how much higher the driver sits
const CARS3D = { 'asfaro-gt': { data: gt, lamp: [0.62, 0.66, 2.1], tail: [0.55, 0.96], pipe: [0.36, 0.34], back: -1.97, caliper: 'caliper', wheel: ['asfaro-gt', 'alloy'] },
  lamborghini: { data: lamborghini, lamp: [0.7, 0.56, 2.0], tail: [0.68, 0.8], pipe: [0.2, 0.52], back: -2.2, caliper: 'caliper', wheel: ['lamborghini', 'alloy'] },
  bugatti: { data: bugatti, lamp: [0.8, 0.72, 1.95], tail: [0.6, 0.72], pipe: [0.12, 0.38], back: -2.24, caliper: 'caliper', wheel: ['bugatti', 'alloy'] },
  corvette: { data: corvette, lamp: [0.76, 0.72, 2.0], tail: [0.62, 0.9], pipe: [0.12, 0.36], back: -2.2, caliper: 'caliper', wheel: ['corvette', 'alloy'] },
  ferrari: { data: ferrari, lamp: [0.84, 0.72, 2.0], tail: [0.85, 0.85], pipe: [0.36, 0.45], back: -2.2, caliper: 'caliper', wheel: ['ferrari', 'alloy'] },
  prado: { data: prado, lamp: [0.75, 1.0, 2.05], tail: [0.85, 1.15], pipe: [0.45, 0.42], back: -2.33, caliper: 'dark', wheel: ['prado', 'alloy'] },
  bmw: { data: bmw, lamp: [0.7, 0.72, 1.95], tail: [0.72, 0.88], pipe: [0.38, 0.32], back: -2.2, caliper: 'caliper', wheel: ['bmw', 'alloy'] },
  jeep: { data: jeep, lamp: [0.5, 0.95, 2.0], tail: [0.66, 0.9], pipe: [0.36, 0.45], back: -2.2, caliper: 'dark', wheel: ['jeep', 'alloy'] },
  mercedes: { data: mercedes, lamp: [0.75, 0.62, 2.0], tail: [0.66, 0.74], pipe: [0.55, 0.32], back: -2.05, caliper: 'caliper', wheel: ['mercedes', 'alloy'] },
  ram: { data: ram, lamp: [0.75, 1.0, 2.6], tail: [0.8, 1.0], pipe: [0.5, 0.4], back: -2.25, caliper: 'dark', wheel: ['ram', 'alloy'] } };
const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer;
const shapes = (set) => Object.fromEntries(Object.entries(set).map(([k, [p, n, i]]) => { const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(new Int16Array(bytes(p)), (x) => x / 8192), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(bytes(n)), 3, true)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(bytes(i)), 1)); return [k, g]; }));
export const isImported = (id) => id in CARS3D;
export const importedCar = (id) => { const { data, ...rest } = CARS3D[id]; return { track: data.track, r: data.r, rf: data.rf, ...rest, geo: shapes(data.geo) }; };
export const importedWheel = (id) => shapes(CARS3D[id].data.wheel);
