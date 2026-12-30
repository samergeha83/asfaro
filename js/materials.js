// One table of physically based (PBR) values for every surface. Change a look here and it changes everywhere.
import * as THREE from 'three';
export const PBR = {
  paint:     { roughness: 0.38, metalness: 0.7 },   // metallic car paint
  glass:     { roughness: 0.04, metalness: 0 },
  asphalt:   { roughness: 0.55, metalness: 0 },
  building:  { roughness: 0.85, metalness: 0 },     // walls, concrete, stone cladding
  facadeGlass: { roughness: 0.04, metalness: 0.55 }, // coated tower glass, painted into each facade's own map
  roadPaint: { roughness: 0.6, metalness: 0 },
  kerb:      { roughness: 0.65, metalness: 0 },
  barrier:   { roughness: 0.8, metalness: 0 },
  sand:      { roughness: 0.97, metalness: 0 },
  water:     { roughness: 0.12, metalness: 0 },
  steel:     { roughness: 0.35, metalness: 0.9 },
  gold:      { roughness: 0.3, metalness: 1 },
  chrome:    { roughness: 0.12, metalness: 1 },
  alloy:     { roughness: 0.28, metalness: 0.95 },
  brakeDisc: { roughness: 0.4, metalness: 0.9 },
  carbon:    { roughness: 0.42, metalness: 0.15 },
  rubber:    { roughness: 0.92, metalness: 0 },
  trim:      { roughness: 0.7, metalness: 0 },
  leather:   { roughness: 0.75, metalness: 0 },
  sign:      { roughness: 0.5, metalness: 0 },
  bark:      { roughness: 0.95, metalness: 0 },
  leaf:      { roughness: 0.6, metalness: 0 },
  rock:      { roughness: 0.93, metalness: 0 },
  cloth:     { roughness: 0.95, metalness: 0 },
  lamp:      { roughness: 0.2, metalness: 0 },
};
export const pbr = (kind, extra) => { if (!PBR[kind]) throw new Error('No material: ' + kind); const m = new THREE.MeshStandardMaterial({ ...PBR[kind], ...extra }); m.name = kind; return m; };
