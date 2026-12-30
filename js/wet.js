// Wet road: puddles, rain ripples and a real mirrored picture of the street laid onto the asphalt.
import * as THREE from 'three';
import { patch, after } from './patch.js';

export const wet = { tex: { value: null }, texel: { value: new THREE.Vector2(1, 1) }, time: { value: 0 }, on: { value: 1 } }; // texel = 1 / screen size in pixels

export function addWet(mat, noise) {
  return patch(mat, 'wet', (s) => {
    Object.assign(s.uniforms, { wtTex: wet.tex, wtPx: wet.texel, wtT: wet.time, wtOn: wet.on, wtNoise: { value: noise } });
    s.vertexShader = after(after(s.vertexShader, 'common', 'varying vec3 wtP;'), 'project_vertex', 'wtP=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = after(s.fragmentShader, 'common', `varying vec3 wtP; uniform sampler2D wtTex, wtNoise; uniform vec2 wtPx; uniform float wtT, wtOn;
      float wtPud; vec2 wtRip;
      vec3 wtH(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yxz+33.33); return fract((q.xxy+q.yzz)*q.zyx); }
      vec2 wtDrop(vec2 p, float sz, float sp){ // one ring spreading from a random point in each cell, again and again
        vec2 c=floor(p/sz), f=p/sz-c; vec3 h=wtH(c); float t=wtT*sp+h.z, k=fract(t); vec3 g=wtH(c+floor(t)*7.3); vec2 d=f-(.3+.4*g.xy); float r=length(d), w=(r-k*.3)*sz*150.;
        return d/max(r,1e-3)*sin(w)*exp(-w*w*.09)*(1.-k)*(1.-k)*step(g.z,.75); }`);
    s.fragmentShader = after(s.fragmentShader, 'normal_fragment_maps', `{
        float dist=length(vViewPosition), a=texture2D(wtNoise,wtP.xz/17.3).a, b=texture2D(wtNoise,wtP.zx/6.1+.31).a, edge=abs(vMapUv.x-.5)*2.;
        wtPud=smoothstep(.40,.62,a*.72+b*.34+smoothstep(.72,1.,edge)*.22);
        float near=1.-smoothstep(7.,24.,dist); wtRip=near>.01?(wtDrop(wtP.xz,.36,1.35)+wtDrop(wtP.zx+3.7,.23,1.7)*.7)*near:vec2(0.);
        diffuseColor.rgb*=mix(.62,.48,wtPud);                    // wet stone is darker
        roughnessFactor=mix(roughnessFactor,.1,wtPud*.9);
        normal=normalize(mix(normal,nonPerturbedNormal,wtPud*.94)+(viewMatrix*vec4(wtRip.x,0.,wtRip.y,0.)).xyz*(.10+.16*wtPud)); }`);
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `{
        vec3 toC=cameraPosition-wtP; float dist=length(toC), c=clamp(toC.y/dist,0.,1.), F=.035+.965*pow(1.-c,4.2);
        // the mirrored camera sees the same picture, flipped left to right
        vec2 uv=gl_FragCoord.xy*wtPx; uv.x=1.-uv.x;
        vec2 rip=wtRip*(.010+.016*wtPud)/(1.+dist*.12);
        vec3 sharp=textureLod(wtTex,uv+rip,0.).rgb;
        // rough wet stone: smear the picture up and down, more the farther away you look
        float far=smoothstep(3.,70.,dist), L=mix(.018,.15,far), lod=mix(1.2,3.8,far); vec3 soft=vec3(0.); float wsum=0.;
        float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
        for(int i=-4;i<=4;i++){ float t=(float(i)+j)/4.; float w=exp(-t*t*1.7); soft+=textureLod(wtTex,uv+rip*.5+vec2(normal.x*.006,t*L),lod).rgb*w; wsum+=w; }
        soft/=wsum; float mirror=wtPud*(1.-far*.55);
        vec3 refl=mix(soft*(.62+.3*far),sharp,mirror);
        reflectedLight.indirectSpecular*=.12;                    // the mirrored picture replaces the general sky reflection
        vec3 lit=reflectedLight.directDiffuse+reflectedLight.indirectDiffuse+reflectedLight.directSpecular+reflectedLight.indirectSpecular+totalEmissiveRadiance;
        outgoingLight=mix(outgoingLight,mix(lit,refl,clamp(F*mix(.85,1.15,wtPud),0.,.92)),wtOn);
        outgoingLight+=vec3(.5,.55,.7)*abs(wtRip.x+wtRip.y)*.035*wtOn;
      }
      #include <opaque_fragment>`);
  });
}

// The mirrored camera. The mirror is the slope of the road under your car.
export class Mirror {
  constructor() { this.cam = new THREE.PerspectiveCamera(); this.cam.matrixAutoUpdate = this.cam.matrixWorldAutoUpdate = false; this.R = new THREE.Matrix4(); this.flip = new THREE.Matrix4().makeScale(-1, 1, 1); this.plane = new THREE.Plane(); this.v4 = new THREE.Vector4(); this.q = new THREE.Vector4(); this.n = new THREE.Vector3(); this.pt = new THREE.Vector3(); this.vp = new THREE.Plane(); }
  setFrom(camera, car) {
    const l = Math.hypot(1, car.slope), n = this.n.set(-Math.sin(car.trackH ?? car.h) * car.slope / l, 1 / l, -Math.cos(car.trackH ?? car.h) * car.slope / l), c = this.cam, { x, y, z } = n, w = -(x * car.x + y * car.y + z * car.z);
    this.R.set(1 - 2 * x * x, -2 * x * y, -2 * x * z, -2 * w * x, -2 * x * y, 1 - 2 * y * y, -2 * y * z, -2 * w * y, -2 * x * z, -2 * y * z, 1 - 2 * z * z, -2 * w * z, 0, 0, 0, 1);
    camera.updateMatrixWorld(); c.matrixWorld.multiplyMatrices(this.R, camera.matrixWorld).multiply(this.flip); c.matrixWorldInverse.copy(c.matrixWorld).invert(); c.projectionMatrix.copy(camera.projectionMatrix); c.near = camera.near; c.far = camera.far;
    // tilt the near plane onto the road, so nothing below it gets into the picture
    this.plane.setFromNormalAndCoplanarPoint(n, this.pt.set(car.x, car.y + 0.02, car.z)); this.vp.copy(this.plane).applyMatrix4(c.matrixWorldInverse);
    const p = this.v4.set(this.vp.normal.x, this.vp.normal.y, this.vp.normal.z, this.vp.constant), e = c.projectionMatrix.elements, q = this.q.set((Math.sign(p.x) + e[8]) / e[0], (Math.sign(p.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]);
    p.multiplyScalar(2 / p.dot(q)); e[2] = p.x; e[6] = p.y; e[10] = p.z + 1; e[14] = p.w; c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    return c;
  }
}
