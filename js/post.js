/* The picture pipeline, all in HDR (half-float) until the last step:
   mirrored street at half size -> scene -> motion blur from depth -> bloom on the brightest lights -> ACES tone mapping. */
import * as THREE from 'three';
import { Mirror, wet } from './wet.js';

const SHUTTER = 1 / 120, MAXBLUR = 0.032; // the blur covers a fixed slice of time, so it looks the same at 30, 60 or 144 frames a second
const VS = 'varying vec2 uv0; void main(){ uv0=uv; gl_Position=vec4(position.xy,0.,1.); }';
const pass = (fragmentShader, uniforms, extra) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: 'varying vec2 uv0;\n' + fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false, ...extra });
const HF = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, generateMipmaps: false };

export class Post {
  constructor(renderer, scene, camera, cars) {
    Object.assign(this, { renderer, scene, camera, cars, mirror: new Mirror(), motion: true, low: false, mirrorOn: true, prevOK: false, blurScale: 0 });
    camera.layers.enable(1); // layer 1 = things that must not show up in the mirrored picture (road, rain, light cones)
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.qs = new THREE.Scene(); this.qs.add(this.quad); this.qc = new THREE.Camera();
    const T = () => ({ value: null }), M4 = () => ({ value: new THREE.Matrix4() });
    this.vel = pass(`uniform sampler2D depth; uniform mat4 inv, cur, prev, car[${cars}]; uniform float k; void main(){
      vec4 w=inv*vec4(vec3(uv0,texture2D(depth,uv0).r)*2.-1.,1.); w/=w.w; vec4 a=cur*w, b=prev*w; vec2 v=a.w>0.&&b.w>0.?(a.xy/a.w-b.xy/b.w)*.5*k:vec2(0.);
      float l=length(v); v*=min(1.,${MAXBLUR}/max(l,1e-6)); float m=0.; for(int i=0;i<${cars};i++){ vec3 q=(car[i]*w).xyz; if(abs(q.x)<1.1&&q.y>.025&&q.y<2.&&abs(q.z)<2.62) m=1.; } // is this pixel part of a car?
      gl_FragColor=vec4(v,m,1.); }`, { depth: T(), inv: M4(), cur: M4(), prev: M4(), car: { value: Array.from({ length: cars }, () => new THREE.Matrix4()) }, k: { value: 0 } });
    this.blur = pass(`uniform sampler2D img, vel; void main(){ vec3 c=texture2D(img,uv0).rgb, v=texture2D(vel,uv0).xyz; if(v.z>.5||dot(v.xy,v.xy)<1e-7){ gl_FragColor=vec4(c,1.); return; }
      float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5, n=1.; vec3 s=c;
      for(int i=0;i<10;i++){ vec2 u=uv0+v.xy*((float(i)+.5+j)/10.-.5); float w=1.-step(.5,textureLod(vel,u,0.).z); s+=min(textureLod(img,u,0.).rgb,vec3(24.))*w; n+=w; } // never pull colour out of a car
      gl_FragColor=vec4(s/n,1.); }`, { img: T(), vel: T() });
    this.bright = pass(`uniform sampler2D img; uniform vec2 px, cut; vec3 f(vec2 u){ vec3 c=min(textureLod(img,u,0.).rgb,vec3(30.)); float l=dot(c,vec3(.2126,.7152,.0722)); c*=smoothstep(cut.x,cut.y,l); return c/(1.+l*.35); } // only the brightest lights pass; deep red tail lamps stay below the line
      void main(){ gl_FragColor=vec4((f(uv0+px*vec2(-1.,-1.))+f(uv0+px*vec2(1.,-1.))+f(uv0+px*vec2(-1.,1.))+f(uv0+px))*.25,1.); }`, { img: T(), px: { value: new THREE.Vector2() }, cut: { value: new THREE.Vector2(1.35, 2.6) } });
    this.down = pass(`uniform sampler2D img; uniform vec2 px; void main(){ vec3 c=texture2D(img,uv0).rgb*4.; for(int i=0;i<4;i++){ vec2 o=vec2(i<2?-1.:1.,mod(float(i),2.)*2.-1.); c+=texture2D(img,uv0+px*o).rgb; } gl_FragColor=vec4(c/8.,1.); }`, { img: T(), px: { value: new THREE.Vector2() } });
    this.up = pass(`uniform sampler2D img; uniform vec2 px; uniform float k; void main(){ vec3 c=texture2D(img,uv0).rgb*4.; for(int i=0;i<4;i++){ vec2 o=vec2(i<2?-1.:1.,mod(float(i),2.)*2.-1.); c+=texture2D(img,uv0+px*o).rgb; vec2 e=i<2?vec2(float(i)*2.-1.,0.):vec2(0.,float(i)*2.-5.); c+=texture2D(img,uv0+px*e).rgb*2.; } gl_FragColor=vec4(c/16.*k,1.); }`, { img: T(), px: { value: new THREE.Vector2() }, k: { value: 1 } }, { blending: THREE.AdditiveBlending, transparent: true });
    this.final = pass(`uniform sampler2D img, bloom; uniform float k; void main(){ gl_FragColor=vec4(texture2D(img,uv0).rgb+texture2D(bloom,uv0).rgb*k,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`, { img: T(), bloom: T(), k: { value: 0.55 } }, { toneMapped: true });
    this.VP = new THREE.Matrix4(); this.prevVP = new THREE.Matrix4(); this.smooth = new THREE.PerspectiveCamera(); this.last = new THREE.Vector3();
  }
  resize(w, h) {
    w = Math.max(2, Math.floor(w)); h = Math.max(2, Math.floor(h)); this.w = w; this.h = h; for (const t of [this.hdr, this.mir, this.vt, this.bt, ...(this.chain || [])]) t?.dispose(); this.hdr?.depthTexture?.dispose();
    const RT = (a, b, o) => new THREE.WebGLRenderTarget(Math.max(1, a | 0), Math.max(1, b | 0), { ...HF, ...o });
    this.hdr = RT(w, h, { depthBuffer: true, samples: this.low ? 0 : 4, depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) });
    this.mir = RT(w / 2, h / 2, { depthBuffer: true, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); // half resolution
    this.vt = RT(w, h, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); this.bt = RT(w, h); this.chain = Array.from({ length: 6 }, (_, i) => RT(w >> (i + 1), h >> (i + 1)));
    wet.tex.value = this.mir.texture; wet.texel.value.set(1 / w, 1 / h); this.prevOK = false;
  }
  weather(night, rain) { this.mirrorOn = rain; this.bright.uniforms.cut.value.set(night ? 1.35 : 2.4, night ? 2.6 : 5); this.final.uniforms.k.value = night ? 0.55 : 0.35; } // by day only the sun and its glints glow
  draw(mat, target, clear = true) { const r = this.renderer; this.quad.material = mat; r.autoClear = clear; r.setRenderTarget(target); r.render(this.qs, this.qc); r.autoClear = true; }
  /* view = { p, l, fov, cut } is the camera without its small random shake, so the shake never adds blur; dt is the real time since the last picture */
  render(car, meshes, view, dt, setPx) {
    const r = this.renderer, cam = this.camera;
    if (this.mirrorOn) { setPx(this.h / 2); r.setRenderTarget(this.mir); r.render(this.scene, this.mirror.setFrom(cam, car)); } // only wet roads need the mirrored picture
    setPx(this.h); r.setRenderTarget(this.hdr); r.render(this.scene, cam);
    // where was each pixel one picture ago?
    const s = this.smooth; s.position.copy(view.p); s.up.set(0, 1, 0); s.lookAt(view.l); s.fov = view.fov; s.aspect = cam.aspect; s.near = cam.near; s.far = cam.far; s.updateProjectionMatrix(); s.updateMatrixWorld(); this.VP.multiplyMatrices(s.projectionMatrix, s.matrixWorldInverse);
    let img = this.hdr.texture; const go = this.motion && this.prevOK && !view.cut && dt > 0 && dt < 0.25 && this.last.distanceTo(view.p) < 40;
    this.blurScale = go ? SHUTTER / dt : 0;
    if (go) { const u = this.vel.uniforms; u.depth.value = this.hdr.depthTexture; u.inv.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse); u.cur.value.copy(this.VP); u.prev.value.copy(this.prevVP); u.k.value = this.blurScale; meshes.forEach((m, i) => u.car.value[i].copy(m.matrixWorld).invert());
      this.draw(this.vel, this.vt); this.blur.uniforms.img.value = img; this.blur.uniforms.vel.value = this.vt.texture; this.draw(this.blur, this.bt); img = this.bt.texture; }
    if (dt > 0 || !this.prevOK) { this.prevVP.copy(this.VP); this.last.copy(view.p); this.prevOK = true; }
    const C = this.chain, px = (u, t) => u.px.value.set(1 / t.width, 1 / t.height);
    this.bright.uniforms.img.value = img; this.bright.uniforms.px.value.set(1 / this.w, 1 / this.h); this.draw(this.bright, C[0]);
    for (let i = 1; i < C.length; i++) { this.down.uniforms.img.value = C[i - 1].texture; px(this.down.uniforms, C[i - 1]); this.draw(this.down, C[i]); }
    for (let i = C.length - 1; i > 0; i--) { this.up.uniforms.img.value = C[i].texture; px(this.up.uniforms, C[i]); this.up.uniforms.k.value = 0.8; this.draw(this.up, C[i - 1], false); }
    this.final.uniforms.img.value = img; this.final.uniforms.bloom.value = C[0].texture; this.draw(this.final, null);
  }
}
