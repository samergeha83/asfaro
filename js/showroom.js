// The car shop: a round hall with one lit stand per car. The camera stands in the middle and turns from stand to stand.
import * as THREE from 'three';
import { CARS, colorHex } from './cars.js';
import { makeCarMesh, poseCar, paintCar } from './car.js';
import { pbr } from './materials.js';

const N = CARS.length, STEP = Math.PI * 2 / N, RING = 13.5, WALL = 18.5, TOP = 0.32, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const angle = (i) => -i * STEP; // the next car stands to the right of the one in front, as the arrows say
const basic = (r, g, b) => new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(r, g, b), side: THREE.DoubleSide });

// What the paint reflects: a warm dark room with long soft lamps in the ceiling and a lit wall all round.
function hallLight(renderer) {
  const s = new THREE.Scene(), add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); s.add(m); return m; };
  add(new THREE.CylinderGeometry(20, 20, 9, 40, 1, true), basic(0.16, 0.30, 0.33), 0, 4, 0); add(new THREE.CircleGeometry(20, 40).rotateX(-Math.PI / 2), basic(0.10, 0.07, 0.085), 0, -0.4, 0); add(new THREE.CircleGeometry(20, 40).rotateX(Math.PI / 2), basic(0.07, 0.05, 0.065), 0, 8.5, 0);
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; add(new THREE.BoxGeometry(1.5, 0.1, 9), basic(9, 8.4, 7.4), Math.sin(a) * 8, 8, Math.cos(a) * 8).rotation.y = a; }
  add(new THREE.CylinderGeometry(19.5, 19.5, 0.5, 40, 1, true), basic(3.2, 2.4, 1.4), 0, 6.4, 0);
  const pm = new THREE.PMREMGenerator(renderer), t = pm.fromScene(s, 0.015, 0.1, 100).texture; pm.dispose(); s.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); return t;
}

export class Showroom {
  constructor(renderer) {
    const s = this.scene = new THREE.Scene(); s.background = new THREE.Color(0x140810); s.environment = hallLight(renderer); s.environmentIntensity = 0.95; this.i = 0; this.a = 0; this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches; this.still = 0;
    const put = (geo, mat, y = 0, to = s) => { const m = new THREE.Mesh(geo, mat); m.position.y = y; to.add(m); return m; };
    put(new THREE.CircleGeometry(WALL + 0.5, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x2a1822, roughness: 0.34, metalness: 0 }));
    put(new THREE.CircleGeometry(WALL + 0.5, 64).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x1c0d16, roughness: 1 }), 8.6);
    // the wall is brightest behind the cars, so that a black car stands out as well as a white one
    const wall = new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec2 q; void main(){ q=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec2 q; void main(){ float y=q.y*8.6, x=fract(q.x*${N}.)-.5; float k=exp(-pow((y-1.4)/2.7,2.))*(.42+.58*exp(-x*x*16.)); // one pool of light per stand
        vec3 c=mix(vec3(.010,.032,.040),vec3(.085,.30,.33),k); c*=1.-.65*smoothstep(.488,.497,abs(x)); gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
    put(new THREE.CylinderGeometry(WALL, WALL, 8.6, 120, 1, true).rotateY(-STEP / 2), wall, 4.3); // stand 0 sits in the middle of its wall section
    const lamp = basic(5.5, 4.9, 4.0), deck = new THREE.CylinderGeometry(3.15, 3.25, TOP, 64), top = new THREE.MeshStandardMaterial({ color: 0x57494f, roughness: 0.42, metalness: 0.1 }), side = pbr('steel', { color: 0x6d5a62 }), ring = new THREE.TorusGeometry(3.2, 0.035, 8, 96).rotateX(Math.PI / 2), bar = new THREE.BoxGeometry(4.6, 0.08, 0.16);
    this.stands = CARS.map((c, i) => {
      const a = angle(i), g = new THREE.Group(); g.position.set(Math.sin(a) * RING, 0, Math.cos(a) * RING); g.rotation.y = a; s.add(g);
      put(deck, [side, top, top], TOP / 2, g); const edge = put(ring, basic(1, 1, 1), TOP - 0.02, g); for (const z of [-1.6, 1.6]) put(bar, lamp, 6.6, g).position.z = z;
      const sign = put(new THREE.PlaneGeometry(6.4, 1.6), new THREE.MeshBasicMaterial({ transparent: true, map: this.label(c.name) }), 3.45, g); sign.position.z = WALL - RING - 0.45; sign.rotation.y = Math.PI;
      const m = makeCarMesh(c.color, c.style); s.add(m); return { g, edge, m, turn: 0, x: g.position.x, z: g.position.z, a, color: new THREE.Color(c.color) };
    });
    const key = this.key = new THREE.SpotLight(0xfff1de, 300, 26, 0.62, 0.8, 1.6); s.add(key, key.target); // follows the camera, so the car in front is always the best lit
  }
  label(text) { // the name on the wall behind each stand
    const c = document.createElement('canvas'), k = c.getContext('2d'); c.width = 1024; c.height = 256; k.font = 'italic 900 190px "Saira Condensed","Arial Narrow",sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; const w = k.measureText(text).width; k.translate(512, 132); k.scale(Math.min(1, 960 / w), 1); k.fillStyle = '#fff3df'; k.fillText(text, 0, 0);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  }
  paint(id, key, now) { const s = this.stands[CARS.findIndex((c) => c.id === id)]; s.color.set(colorHex(key)); if (now) paintCar(s.m, s.color, 1); }
  look(id, now) { this.i = CARS.findIndex((c) => c.id === id); this.still = 0; if (now) { this.a = angle(this.i); for (const s of this.stands) s.turn = 0; } }
  update(dt, camera, cam) {
    const to = wrap(angle(this.i) - this.a); this.a += to * (this.calm ? 1 : 1 - Math.exp(-dt * 5.5)); this.still = Math.abs(to) < 0.05 ? this.still + dt : 0;
    this.stands.forEach((s, i) => { const on = i === this.i;
      if (on && this.still > 0.8 && !this.calm) s.turn += dt * 0.32 * Math.min(1, this.still - 0.8); else if (!on) s.turn = wrap(s.turn) * Math.exp(-dt * 3); // the car in front turns slowly, the others wait
      poseCar(s.m, { x: s.x, y: TOP, z: s.z, slope: 0, trackH: 0, h: s.a + Math.PI - 0.62 + s.turn, speed: 0, w: 0, steer: 0.35, slip: 0, brake: 0, boosting: false }, dt); s.g.rotation.y = s.a; paintCar(s.m, s.color, 1 - Math.exp(-dt * 10));
      const e = s.edge.material.color, k = 1 - Math.exp(-dt * 7); e.r += ((on ? 4.2 : 0.35) - e.r) * k; e.g += ((on ? 2.5 : 0.24) - e.g) * k; e.b += ((on ? 0.6 : 0.16) - e.b) * k; });
    const s = Math.sin(this.a), k = Math.cos(this.a), wide = camera.aspect, back = wide > 1.5 ? 4.6 : wide > 1.1 ? 3.2 : 0; // stand further back on a narrow screen
    cam.p.set(s * back, 1.95, k * back); cam.l.set(s * RING, 0.52, k * RING); cam.fov = 40; cam.cut = true; camera.position.copy(cam.p); camera.lookAt(cam.l); if (camera.fov !== cam.fov) { camera.fov = cam.fov; camera.updateProjectionMatrix(); }
    this.key.position.set(s * 6.5, 7.6, k * 6.5); this.key.target.position.set(s * RING, 0.4, k * RING);
  }
  setPx(h, fov) { const px = h * 0.5 / Math.tan(fov * Math.PI / 360); for (const s of this.stands) s.m.userData.halo.uniforms.px.value = px; }
}
