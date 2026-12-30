// Car paint under a mirror-like clear coat, with water droplets on the upper surfaces.
// The nearest signs and street lamps are followed ray by ray, so their reflections slide over the car as it moves.
import * as THREE from 'three';
import { PBR } from './materials.js';
import { patch, after } from './patch.js';
import { mood } from './night.js';
const S = 8, L = 8, v4 = (n) => Array.from({ length: n }, () => new THREE.Vector4()), v3 = (n) => Array.from({ length: n }, () => new THREE.Vector3());
export const shine = { shS: { value: v4(S) }, shD: { value: v3(S) }, shC: { value: v3(S) }, shL: { value: v4(L) }, shA: { value: null }, amount: { value: 1 } };

export function updateShine(world, x, z) {
  const pick = (list, n, reach) => { for (const e of list) e._d = Math.hypot(e.x - x, e.z - z); const s = [...list].sort((a, b) => a._d - b._d).slice(0, n + 1), lim = Math.min(reach, s[n]?._d ?? reach); return s.slice(0, n).map((e) => [e, Math.min(1, Math.max(0, (lim - e._d) / 14))]); }; // fades to nothing before it is swapped
  pick(world.boards, S, 170).forEach(([e, w], i) => { shine.shS.value[i].set(e.x, e.y, e.z, w); shine.shD.value[i].set(Math.cos(e.h), -Math.sin(e.h), e.name); shine.shC.value[i].set(e.c.r, e.c.g, e.c.b); });
  pick(world.heads, L, 150).forEach(([e, w], i) => shine.shL.value[i].set(e.x, e.y, e.z, w)); shine.shA.value = world.atlas;
}

export function carPaint(extra) {
  const m = new THREE.MeshPhysicalMaterial({ ...PBR.paint, clearcoat: 1, clearcoatRoughness: 0.03, ...extra }); m.name = 'paint';
  return patch(m, 'shine', (s) => {
    Object.assign(s.uniforms, { shS: shine.shS, shD: shine.shD, shC: shine.shC, shL: shine.shL, shA: shine.shA, cpNight: mood.night, cpRain: mood.rain });
    s.vertexShader = after(after(s.vertexShader, 'common', 'varying vec3 cpO, cpN, cpW, cpX, cpZ;'), 'project_vertex', 'cpO=transformed; cpN=objectNormal; cpW=(modelMatrix*vec4(transformed,1.)).xyz; cpX=normalMatrix*vec3(1.,0.,0.); cpZ=normalMatrix*vec3(0.,0.,1.);');
    s.fragmentShader = after(s.fragmentShader, 'common', `uniform float cpNight, cpRain; varying vec3 cpO, cpN, cpW, cpX, cpZ; uniform vec4 shS[${S}], shL[${L}]; uniform vec3 shD[${S}], shC[${S}]; uniform sampler2D shA;
      vec3 cpH(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yxz+33.33); return fract((q.xxy+q.yzz)*q.zyx); }
      vec3 cpDrops(vec2 p, float sz){ vec2 c=floor(p/sz), f=p/sz-c-.5; vec3 h=cpH(c); float r=.13+.22*h.z*h.z; vec2 d=f-(h.xy-.5)*(1.-2.*r); float l=length(d)/r; return l<1.?vec3(d/r*(.35+l),1.)*step(h.x*.6+h.y*.4,.62):vec3(0.); }`);
    s.fragmentShader = after(s.fragmentShader, 'clearcoat_normal_fragment_maps', `
      float cpTop=cpRain*smoothstep(.62,.86,normalize(cpN).y), cpBead=0.; if(cpTop>.01){ vec2 w=fwidth(cpO.xz); float k=1.-smoothstep(.004,.016,max(w.x,w.y)); // beads only on top, and only while they are bigger than a pixel
        if(k>.01){ vec3 a=cpDrops(cpO.xz,.034), b=cpDrops(cpO.xz+.013,.019); vec3 d=a.z>.5?a:b*.8; cpBead=d.z*k*cpTop; clearcoatNormal=normalize(clearcoatNormal+(cpX*d.x+cpZ*d.y)*.85*k*cpTop); } }`);
    s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoatF0=vec3(.09); diffuseColor.rgb*=1.-cpBead*.25;')
      .replace('#include <opaque_fragment>', `if(cpNight>.5){ // signs and lamps in the clear coat
        vec3 V=normalize(vViewPosition), R=inverseTransformDirection(reflect(-V,clearcoatNormal),viewMatrix), sum=vec3(0.); float F=.10+.90*pow(1.-clamp(dot(clearcoatNormal,V),0.,1.),5.);
        for(int i=0;i<${S};i++){ vec3 u=vec3(shD[i].x,0.,shD[i].y), n=vec3(-u.z,0.,u.x), o=shS[i].xyz-cpW; float t=dot(o,n)/(abs(dot(R,n))<1e-4?1e-4:dot(R,n)); if(t<=0.||shS[i].w<=0.) continue;
          vec3 h=R*t-o; vec2 q=vec2(dot(h,u),h.y), e=abs(q)-vec2(2.6,.65); float d=length(max(e,0.))+min(max(e.x,e.y),0.); float in1=1.-smoothstep(-.06,.1,d), halo=exp(-max(d,0.)*1.1)*.22;
          if(in1+halo<.004) continue; float tx=0.; if(in1>.01){ vec2 a=clamp(q/vec2(5.2,1.3)+.5,.01,.99); a.x=1.-a.x; tx=textureLod(shA,(vec2(mod(shD[i].z,2.),7.-floor(shD[i].z/2.))+a)/vec2(2.,8.),1.).r; }
          sum+=(shC[i]*(in1*2.2+halo)+mix(shC[i],vec3(1.),.6)*tx*in1*3.)*shS[i].w; }
        for(int i=0;i<${L};i++){ vec3 o=shL[i].xyz-cpW; float ds=length(o), c=dot(R,o/ds); if(c<.9) continue; float off=sqrt(max(0.,2.-2.*c))*ds; sum+=vec3(1.,.70,.40)*(10.*(1.-smoothstep(.2,.65,off))+.03*exp(-off*1.5))*shL[i].w; }
        outgoingLight+=sum*F*mix(.25,1.,cpNight); }
      #include <opaque_fragment>`);
  });
}
