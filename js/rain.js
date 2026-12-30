// 2,600 raindrops. Every drop is placed by the graphics card from one random number set, so the processor does no work per drop.
import * as THREE from 'three';
export const DROPS = 2600, CLEAR = 3; // metres around the camera that stay free of rain
export class Rain {
  constructor(scene) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const s = new Float32Array(DROPS * 4); for (let i = 0; i < s.length; i++) s[i] = Math.random(); g.setAttribute('seed', new THREE.InstancedBufferAttribute(s, 4)); g.instanceCount = DROPS;
    this.u = { time: { value: 0 }, eye: { value: new THREE.Vector3() }, fwd: { value: new THREE.Vector3() }, vel: { value: new THREE.Vector3() }, px: { value: 600 } };
    const m = this.mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: this.u,
      vertexShader: `attribute vec4 seed; uniform float time, px; uniform vec3 eye, fwd, vel; varying float a; varying vec2 q;
        void main(){ vec3 box=vec3(38.,17.,38.), fall=vec3(1.3,-(10.5+3.*seed.w),.7), o=eye+vec3(fwd.x*15.,1.5,fwd.z*15.)-box*.5;
          vec3 p=mod(seed.xyz*box+fall*time-o,box)+o;                          // endless rain that moves with you
          vec3 ax=normalize(fall-vel*.22); float len=.2+.2*seed.w; vec3 b=p+ax*len, toE=eye-p;
          float t=clamp(dot(toE,ax)/len,0.,1.), d=distance(eye,p+ax*len*t);      // nearest point of this drop to the camera
          if(d<${CLEAR.toFixed(1)}){ gl_Position=vec4(2.,2.,2.,1.); return; }    // never closer than three metres
          vec3 sd=normalize(cross(ax,toE)); float w=.007, wide=max(w,1.1*d/px); q=position.xy; a=(w/wide)*smoothstep(3.,5.,d)*(1.-smoothstep(16.,27.,d));
          gl_Position=projectionMatrix*viewMatrix*vec4(p+ax*len*position.y+sd*position.x*wide,1.); }`,
      fragmentShader: `varying float a; varying vec2 q; void main(){ float k=a*(1.-abs(q.x)*1.4)*sin(q.y*3.14159); gl_FragColor=vec4(.42,.50,.66,k*.55); }` });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.layers.set(1); this.mesh.renderOrder = 5; scene.add(this.mesh);
  }
  update(t, camera, vel, px) { this.u.time.value = t; this.u.eye.value.copy(camera.position); camera.getWorldDirection(this.u.fwd.value); this.u.vel.value.copy(vel); this.u.px.value = px; }
}
