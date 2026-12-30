// Night lighting: sky, environment map, street lamp light on the road, glow sprites and the four live sign lights.
import * as THREE from 'three';
import { patch, after } from './patch.js';

export const mood = { night: { value: 1 }, rain: { value: 1 } }; // read by the window, paint and road shaders
export const HAZE = new THREE.Color().setRGB(0.092, 0.116, 0.196);
const SKY = `uniform vec2 street; uniform float env, town; varying vec3 d;
  float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
  float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
  vec3 sky(vec3 v){ float y=max(v.y,0.); vec3 c=mix(vec3(.060,.080,.160),vec3(.018,.032,.088),smoothstep(0.,.6,y))+vec3(.040,.050,.070)*exp(-y*9.); // deep Gulf blue
    float a=max(dot(normalize(v.xz+1e-5),street),0.); c+=vec3(.55,.235,.075)*(1.-env*.6)*(.15+.85*town)*(pow(a,12.)*exp(-y*8.)*.75+pow(a,3.)*exp(-y*6.)*.07); // warm glow at the end of the street
    float k=n(v.xz/(y+.2)*1.8)*.6+n(v.xz/(y+.2)*5.)*.4; return c+vec3(.034,.034,.050)*smoothstep(.5,.85,k)*smoothstep(.02,.2,y); }
  void main(){ vec3 v=normalize(d), c=sky(v);
    if(env<.5){ vec2 s=v.xz/(abs(v.y)+.6)*140.; float st=h(floor(s)); c+=vec3(.5,.55,.7)*step(.9965,st)*(1.-smoothstep(.1,.45,length(fract(s)-.5)))*smoothstep(.12,.4,v.y);
      float az=atan(v.x,v.z), sea=1.-smoothstep(.25,.6,v.z), top=0.; for(int i=0;i<2;i++){ float q=az*(i==0?26.:47.)+float(i)*3.7, id=floor(q); top=max(top,(.018+.085*pow(h(vec2(id,float(i))),2.2))*step(.06,fract(q))*mix(.25,1.,sea)); }
      float sil=town*(1.-smoothstep(top-.0012,top+.0012,v.y)); c=mix(c,c*1.28+vec3(.008,.011,.02),sil); } // skyline behind the street: a little lighter than the sky
    else { // only in the reflections: streaks of coloured light running along both sides of the street
      vec2 f=street; float along=dot(v.xz,f), side=dot(v.xz,vec2(-f.y,f.x)), A=along/max(abs(side),.05), B=v.y/max(abs(side),.05); float sg=side>0.?1.:0.;
      for(int i=0;i<5;i++){ float fi=float(i), y0=.1+fi*.15, w=.016+.012*h(vec2(fi,sg)); float on=smoothstep(.36,.6,n(vec2(A*1.3+fi*7.+sg*31.,fi))); float g=exp(-pow((B-y0)/w,2.));
        vec3 col=i==0?vec3(1.,.22,.5):i==1?vec3(.1,.75,1.):i==2?vec3(1.,.6,.16):i==3?vec3(.6,.32,1.):vec3(.15,.95,.6); c+=town*col*g*on*2.4*smoothstep(7.,1.5,abs(A)); }
      c+=vec3(1.,.62,.3)*exp(-pow(length(vec2(dot(normalize(v),vec3(f.x,.06,f.y))-1.,0.))*60.,2.))*.7;
      c+=vec3(1.,.8,.55)*smoothstep(.985,1.,v.y)*1.2; if(v.y<0.) c=mix(c,vec3(.044,.046,.060),smoothstep(0.,-.12,v.y)); }
    gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;
export function makeSky(env, town = 1) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(2600, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { street: { value: new THREE.Vector2(0, 1) }, env: { value: env ? 1 : 0 }, town: { value: town } },
    vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: SKY }));
  m.frustumCulled = false; return m;
}
// Daylight: blue sky with drifting clouds and a sun, or a closed grey sky when it rains (cover = 1).
export function makeDaySky(D, env) {
  const c = (h) => ({ value: new THREE.Color(h) }), m = new THREE.Mesh(new THREE.SphereGeometry(2600, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { top: c(D.top), hor: c(D.haze), sunC: c(D.sun), gnd: c(D.gnd ?? 0x8a8070), dir: { value: new THREE.Vector3(...D.dir).normalize() }, cover: { value: D.cover }, env: { value: env ? 1 : 0 } },
    vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform vec3 top, hor, sunC, gnd, dir; uniform float cover, env; varying vec3 d;
      float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
      float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      float fb(vec2 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*n(p); p=p*2.03+17.; a*=.5; } return s; }
      void main(){ vec3 v=normalize(d); float y=max(v.y,0.), s=max(dot(v,dir),0.), wetSky=smoothstep(.8,1.,cover);
        vec3 c=mix(hor,top,pow(smoothstep(0.,.75,y),.55)); c+=sunC*(pow(s,6.)*.10+pow(s,90.)*.25)*(1.-wetSky);
        vec2 p=v.xz/(y+.16)*1.15; float f=fb(p), k=smoothstep(1.-.62*cover-.1,1.-.62*cover+.22,f+.12)*smoothstep(.02,.2,y), thick=smoothstep(.45,.85,fb(p+dir.xz*.18));
        vec3 cl=mix(vec3(1.02,1.02,1.03),vec3(.66,.71,.79),thick*.8)+sunC*pow(s,8.)*.3; c=mix(c,cl,k*.88*(1.-wetSky));
        c=mix(c,mix(vec3(.40,.43,.46),vec3(.22,.25,.29),smoothstep(.0,.6,y))*(.78+.5*fb(p*1.6)),wetSky);
        if(env>.5) c=mix(c,vec3(dot(c,vec3(.3,.55,.15)))*vec3(1.02,1.,.97),.5); // light in the shade is only slightly blue
        if(env<.5) c+=sunC*14.*smoothstep(.99955,.9998,dot(v,dir))*(1.-wetSky)*(1.-k*.9); if(v.y<0.) c=mix(c,gnd*(.55-.35*wetSky),smoothstep(0.,-.1,v.y)*(env>.5?1.:.0));
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }));
  m.frustumCulled = false; return m;
}
export function makeEnvironment(renderer, sky) { const s = new THREE.Scene(); s.add(sky); const pm = new THREE.PMREMGenerator(renderer), t = pm.fromScene(s, 0.004, 1, 4000).texture; pm.dispose(); sky.geometry.dispose(); sky.material.dispose(); return t; }

// Light from the rows of street lamps, worked out from the distance along the road, so it needs no light objects.
export function addLampLight(mat, gap, first, scale = 1) {
  const f = (v) => Number(v).toFixed(4);
  return patch(mat, 'lamps' + scale, (s) => {
    s.vertexShader = after(after(s.vertexShader, 'common', 'attribute vec2 road; varying vec2 lpR;'), 'project_vertex', 'lpR=road;');
    s.fragmentShader = after(after(s.fragmentShader, 'common', 'varying vec2 lpR;'), 'emissivemap_fragment', `{
      float q=mod(lpR.x-${f(first)}+${f(gap / 2)},${f(gap)})-${f(gap / 2)}; vec2 o=vec2(lpR.y-9.3,lpR.y+9.3); vec2 e=74./(q*q+o*o+74.); e*=e; // two rows, lamps 8.6 m up
      totalEmissiveRadiance+=diffuseColor.rgb*(vec3(1.,.74,.46)*(e.x+e.y)*.86+vec3(.085,.080,.095))*${f(scale)}; }`);
  });
}

// Soft glow sprites: lamps, bulbs and car lights share one small shader. dir points the light one way (0,0,0 = all round).
export function glowMaterial() {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { px: { value: 600 }, power: { value: new THREE.Vector2(1, 1) } },
    vertexShader: `attribute vec3 tint; attribute vec3 dir; attribute float size; uniform float px; uniform vec2 power; varying vec3 c;
      void main(){ vec4 w=modelMatrix*vec4(position,1.), m=viewMatrix*w; vec3 to=normalize(cameraPosition-w.xyz); float k=1.; if(dot(dir,dir)>.1){ k=smoothstep(.05,.95,dot(normalize(mat3(modelMatrix)*dir),to))*(dir.z>0.?power.x:power.y); }
        float s=size*px/max(1.,-m.z); c=tint*k*exp(-max(0.,-m.z-40.)*.0045)*min(1.,s/2.5); gl_Position=projectionMatrix*m; gl_PointSize=clamp(s,2.5,260.); }`,
    fragmentShader: 'varying vec3 c; void main(){ float r=length(gl_PointCoord-.5)*2.; if(r>1.) discard; float g=pow(1.-r,3.4)*.16+pow(1.-r,11.)*2.2; gl_FragColor=vec4(c*g,1.); }' });
}
export function glowPoints(list, mat) { // [x, y, z, colour, size, dirX, dirY, dirZ]
  const g = new THREE.BufferGeometry(), p = [], t = [], s = [], d = [], c = new THREE.Color(); for (const [x, y, z, col, size, a = 0, b = 0, e = 0] of list) { p.push(x, y, z); c.set(col); t.push(c.r, c.g, c.b); s.push(size); d.push(a, b, e); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('tint', new THREE.Float32BufferAttribute(t, 3)); g.setAttribute('size', new THREE.Float32BufferAttribute(s, 1)); g.setAttribute('dir', new THREE.Float32BufferAttribute(d, 3));
  const m = new THREE.Points(g, mat); m.frustumCulled = false; return m;
}

/* The four signs nearest the car are real lights. A sign's strength falls to exactly zero as its distance reaches that of
   the fifth nearest sign, so when two signs trade places both are dark. On top of that every change is eased over time. */
export class SignLights {
  constructor(scene, signs, power = 230) { this.signs = signs; this.power = power; this.slots = [0, 1, 2, 3].map(() => { const l = new THREE.PointLight(0xffffff, 0, 46, 1.7); scene.add(l); return { l, sign: null }; }); this.d = signs.map((s) => ({ s, d: 0 })); }
  update(x, z, dt) {
    // measure from where the car will be in a moment, so a sign has finished brightening when you reach it
    if (dt > 0) { const vx = (x - (this.x ?? x)) / dt, vz = (z - (this.z ?? z)) / dt, k = Math.hypot(vx, vz) < 140 ? 1 - Math.exp(-dt * 5) : 0; this.vx = (this.vx || 0) + (vx - (this.vx || 0)) * k; this.vz = (this.vz || 0) + (vz - (this.vz || 0)) * k; this.x = x; this.z = z; }
    x += (this.vx || 0) * 0.35; z += (this.vz || 0) * 0.35;
    for (const e of this.d) e.d = Math.hypot(e.s.x - x, e.s.z - z);
    const near = [...this.d].sort((a, b) => a.d - b.d).slice(0, 5), limit = near[4].d, top = near.slice(0, 4);
    // a light only moves to another sign once it is dark, and it eases to its new strength instead of following it exactly
    for (const q of this.slots) if (q.l.intensity < this.power * 0.004 && !top.some((e) => e.s === q.sign)) q.sign = null;
    for (const e of top) if (!this.slots.some((q) => q.sign === e.s)) { const q = this.slots.find((k) => !k.sign); if (!q) continue; q.sign = e.s; q.l.position.set(e.s.x, e.s.y, e.s.z); q.l.color.set(e.s.color); }
    for (const q of this.slots) { const e = top.find((k) => k.s === q.sign); let want = 0; if (e) { const t = Math.min(1, (limit - e.d) / 30), far = Math.max(0, 1 - e.d / 110); want = this.power * t * t * (3 - 2 * t) * Math.min(1, far * 2.2); }
      const step = (want - q.l.intensity) * (1 - Math.exp(-dt * 9)), cap = this.power * 3 * dt; q.l.intensity += Math.max(-cap, Math.min(cap, step)); } // never more than 5% of full strength in one frame at 60 fps
  }
}
