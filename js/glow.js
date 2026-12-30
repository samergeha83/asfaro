// Air you can see: warm cones under the street lamps and a soft halo in each sign's own colour.
import * as THREE from 'three';
const fade = 'float hz=exp(-dist*.0055);';
export function lampCones(heads) {
  const H = 8.3, g = new THREE.CylinderGeometry(0.28, 3.5, H, 20, 1, true).translate(0, -H / 2, 0);
  const m = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec3 w, n; varying float h; void main(){ vec4 p=instanceMatrix*vec4(position,1.); w=p.xyz; n=normal; h=-position.y/8.3; gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader: `varying vec3 w, n; varying float h; void main(){ vec3 v=cameraPosition-w; float dist=length(v); ${fade}
      vec3 N=normalize(vec3(n.x,0.,n.z)); float f=abs(dot(N,normalize(vec3(v.x,0.,v.z)+1e-4))); // thick in the middle, nothing at the rim
      float k=pow(f,2.4)*pow(1.-h,1.6)*smoothstep(0.,.03,h)*smoothstep(1.,.8,h)*smoothstep(2.,9.,dist)*hz; gl_FragColor=vec4(vec3(1.,.62,.28)*k*.34,1.); }` }), heads.length);
  const M = new THREE.Matrix4(); heads.forEach((p, i) => m.setMatrixAt(i, M.makeTranslation(p.x, p.y - 0.05, p.z))); m.frustumCulled = false; m.layers.set(1); m.renderOrder = 3; return m;
}
export function signHalos(boards) {
  const g = new THREE.PlaneGeometry(13, 8.6), m = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 q; varying vec3 c; varying float dist; void main(){ q=position.xy; c=instanceColor; vec4 p=viewMatrix*instanceMatrix*vec4(position,1.); dist=-p.z; gl_Position=projectionMatrix*p; }',
    fragmentShader: `varying vec2 q; varying vec3 c; varying float dist; void main(){ vec2 e=abs(q)-vec2(2.6,.65); float d=length(max(e,0.)), end=smoothstep(3.6,1.2,d); ${fade}
      gl_FragColor=vec4(c*(exp(-d*1.5)*.34+exp(-d*5.)*.4)*end*hz,1.); }` }), boards.length); // the board itself stands in front, so the name is never covered
  const o = new THREE.Object3D(); boards.forEach((b, i) => { o.position.set(b.x, b.y, b.z); o.rotation.y = b.h; o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, b.c); }); m.frustumCulled = false; m.renderOrder = 2; return m;
}
