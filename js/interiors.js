// Interior mapping: rooms and shops that exist only in the shader. For each pixel of glass we follow the
// view ray into an imaginary box behind the wall and draw what it hits. No geometry is added.
import * as THREE from 'three';
import { patch, after } from './patch.js';
import { mood } from './night.js';

export const SIGN_COLORS = [0xff2e88, 0x19c8ff, 0xffa51f, 0x2ff08a, 0xff4030, 0x9a5bff, 0xffe2b0, 0x20e0d0];
export const NAMES = ['PALM GRILL', 'مقهى النخيل', 'GOLD SOUK', 'عطور الخليج', 'MARINA CAFE', 'سوق التمور', 'SILK & LINEN', 'إلكترونيات', 'DHOW BOOKS', 'حلويات', 'NIGHT MARKET', 'صيدلية', 'SPICE HOUSE', 'أزياء', 'TURBO TYRES', 'شاي كرك'];
export function signAtlas(names = NAMES) { // 2 columns by 8 rows of white lettering on black
  const c = document.createElement('canvas'); c.width = c.height = 1024; const k = c.getContext('2d'); k.fillStyle = '#000'; k.fillRect(0, 0, 1024, 1024); k.fillStyle = '#fff'; k.textAlign = 'center'; k.textBaseline = 'middle';
  names.forEach((n, i) => { k.font = '700 78px "Saira Condensed", "Segoe UI", Tahoma, Arial, "Yu Gothic", "Hiragino Sans", "Noto Sans JP", "Noto Sans CJK JP", sans-serif'; const w = k.measureText(n).width; k.save(); k.translate((i % 2) * 512 + 256, (i >> 1) * 128 + 68); k.scale(Math.min(1.15, 440 / w), 1.05); k.fillText(n, 0, 0); k.restore(); });
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; t.colorSpace = THREE.NoColorSpace; return t;
}
const palette = SIGN_COLORS.map((h) => { const c = new THREE.Color(h); return `vec3(${c.r.toFixed(3)},${c.g.toFixed(3)},${c.b.toFixed(3)})`; }).join(',');

const COMMON = `uniform float ivNight; varying vec2 ivUv; varying vec3 ivP; varying vec3 ivN;
float ih(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec3 hue(float h){ return clamp(abs(fract(h+vec3(0.,.667,.333))*6.-3.)-1.,0.,1.); }
// where a ray from the glass (p, z = 0) meets a box of size s; n is which side: 0 side wall, 1 floor or ceiling, 2 back
vec3 boxHit(vec2 p, vec3 d, vec3 s, out int n){
  vec3 t=vec3(((d.x>0.?s.x:0.)-p.x)/(abs(d.x)<1e-4?1e-4:d.x), ((d.y>0.?s.y:0.)-p.y)/(abs(d.y)<1e-4?1e-4:d.y), s.z/d.z);
  float m=min(t.x,min(t.y,t.z)); n = m==t.z?2:(m==t.x?0:1); return vec3(p,0.)+d*m; }
float person(vec2 q){ // simple standing figure, q in metres from the feet
  float head=length((q-vec2(0.,1.62))*vec2(1.15,1.))-.115, body=max(abs(q.x)-mix(.13,.225,smoothstep(0.,1.3,q.y)),abs(q.y-.72)-.72), arm=max(abs(abs(q.x)-.25)-.05,abs(q.y-1.05)-.33);
  return 1.-smoothstep(-.01,.02,min(head,min(body,arm))); }
vec3 ivRay(){ vec3 v=normalize(ivP-cameraPosition), n=normalize(ivN), t=normalize(vec3(n.z,0.,-n.x)); return vec3(dot(v,t),v.y,max(.02,-dot(v,n))); }
`;
const VERT = (s) => { s.vertexShader = after(after(s.vertexShader, 'common', 'varying vec2 ivUv; varying vec3 ivP; varying vec3 ivN;'), 'project_vertex', 'ivUv=uv; ivP=(modelMatrix*vec4(transformed,1.)).xyz; ivN=mat3(modelMatrix)*objectNormal;'); };

// ---------- tower windows: every pane of the 8 x 8 facade picture is one room ----------
export function addRooms(mat) {
  return patch(mat, 'rooms', (s) => {
    s.uniforms.ivNight = mood.night; VERT(s);
    s.fragmentShader = after(s.fragmentShader, 'common', COMMON + `
    vec3 room(vec2 cell, vec2 f, float px){
      float a=ih(cell), b=ih(cell+17.3), c=ih(cell+41.7), e=ih(cell+73.1), g=ih(cell+5.9);
      bool lit=a<.40; vec3 tint=b<.62?vec3(1.,.67,.34):(b<.9?vec3(1.,.86,.66):vec3(.55,.78,1.)); float power=lit?.45+.75*c:.018;
      vec3 flatC=tint*power*.34; float k=1.-smoothstep(.1,.42,px); if(k<=0.) return flatC;
      vec3 S=vec3(3.25,3.0,3.6+2.*g), d=ivRay(); vec2 p=f*S.xy; int n; vec3 h=boxHit(p,d,S,n);
      vec3 wall=mix(vec3(.85,.78,.68),mix(vec3(.55,.68,.72),vec3(.8,.5,.42),step(.5,e)),.65*step(.45,b)), col;
      if(n==2){ col=wall; vec2 q=h.xy-vec2(S.x*(.3+.4*c),1.7); float fr=max(abs(q.x)-.45,abs(q.y)-.32); col=mix(col,hue(g)*.45+.12,step(fr,0.)); col*=1.-.75*step(abs(fr-.03),.03);
        if(e>.55) col=mix(col,vec3(.22,.14,.09)+.1*step(.5,fract(h.y*2.2))*hue(ih(floor(h.xy*vec2(7.,2.2))+cell)),step(h.y,1.05)*step(S.x*.45,h.x)); } // picture, sideboard or bookcase
      else if(n==0) col=wall*.72; else if(d.y<0.) col=vec3(.34,.22,.14)*(.85+.15*step(.5,fract(h.x*3.)));
      else { col=vec3(.9); float l=length(h.xz-S.xz*vec2(.5,.45)); col+=(lit?2.6:0.)*(1.-smoothstep(.22,.34,l)); }
      col*=.45+.75*exp(-length(h-vec3(S.x*.5,S.y-.2,S.z*.45))*.42);                        // brighter near the ceiling lamp
      if(e<.24&&lit){ float z=S.z*(.3+.35*g); vec3 q=vec3(p,0.)+d*(z/d.z); if(z<h.z) col=mix(col,vec3(.05,.045,.05)+.08*hue(c),person(q.xy-vec2(S.x*(.28+.44*b),0.))); }
      if(g<.42){ vec3 q=vec3(p,0.)+d*(.14/d.z); float w=g<.09?.52:.12+.26*c, x=q.x/S.x, m=max(1.-smoothstep(w-.02,w,x),smoothstep(1.-w,1.02-w,x)); // curtains, some fully drawn
        vec3 cl=mix(vec3(.8,.72,.6),hue(b)*.55+.2,step(.5,c))*(.55+.3*sin(q.x*34.+c*6.)); col=mix(col,cl*(lit?.62:.5),m); }
      return mix(flatC,col*tint*power,k); }`);
    s.fragmentShader = after(s.fragmentShader, 'metalnessmap_fragment', `
      vec3 ivE=vec3(0.); { vec2 q=ivUv*8., w=fwidth(q); float px=max(w.x,w.y), glass=(1.-smoothstep(.2,.5,roughnessFactor))*step(abs(normalize(ivN).y),.5);
        if(glass>.01){ vec3 r=px<1.4?room(floor(q),fract(q),px):vec3(0.); ivE=mix(r,vec3(.17,.12,.075),smoothstep(.45,1.3,px))*glass; } diffuseColor.rgb*=mix(mix(1.,.8,ivNight),mix(.6,.22,ivNight),glass); }`);
    s.fragmentShader = after(s.fragmentShader, 'emissivemap_fragment', 'totalEmissiveRadiance+=ivE*mix(.22,1.5,ivNight);');
  });
}

// ---------- shopfronts: uv.x counts shops, uv.y is height in metres ----------
export function addShops(mat, atlas) {
  return patch(mat, 'shops', (s) => {
    s.uniforms.ivNight = mood.night; s.uniforms.ivAtlas = { value: atlas }; VERT(s);
    s.fragmentShader = after(s.fragmentShader, 'common', COMMON + `uniform sampler2D ivAtlas;
    const vec3 SIGN[8]=vec3[8](${palette});
    vec3 goods(vec2 q, float seed, float kind, float px){ // merchandise on shelves; q in metres along and up
      float rh=kind<.36?.5:(kind<.68?.42:1.25), iw=kind<.36?.23:(kind<.68?.105:.085), row=floor(q.y/rh), fy=fract(q.y/rh), it=floor(q.x/iw), fx=fract(q.x/iw);
      float a=ih(vec2(it,row)+seed), b=ih(vec2(floor(it/3.),row)+seed+9.); vec3 c=mix(hue(b*.9+.02),vec3(.95),.18+.3*a)*(.55+.45*a), back=vec3(.16,.13,.11), o=back;
      if(kind<.68){ float top=.3+.5*ih(vec2(floor(it/3.),row)+seed+3.); float in1=step(.09,fy)*step(fy,.09+top)*step(.06,fx)*step(fx,.94); if(kind>.36) in1*=step(fy,.09+top*.62)+step(abs(fx-.5),.17); // boxes, or bottles with necks
        o=mix(back,c*(.75+.4*sin(fx*3.14)),in1); o=mix(o,vec3(.95),in1*step(abs(fy-.09-top*.38),.045)*.7); o=mix(o,vec3(.62,.52,.42),step(fy,.075)); }
      else { float len=.35+.35*b; o=mix(back,c*(.6+.5*sin(fx*3.14)),step(1.-len-.08,fy)*step(fy,.92)); o=mix(o,vec3(.7),step(abs(fy-.95),.012)); } // clothes on a rail
      // farther away: keep the shelves and blocks of colour, drop the single items
        vec3 block=mix(back,mix(hue(b*.9+.02),vec3(.9),.3)*.62,.8)*(.35+.65*step(.12,fy)*step(fy,.72)); o=mix(o,block,smoothstep(.3,.9,px/iw)); return mix(o,vec3(.3,.25,.22),smoothstep(.2,.6,px/rh)); }`);
    s.fragmentShader = after(s.fragmentShader, 'metalnessmap_fragment', `
      vec3 ivE=vec3(0.); if(abs(normalize(ivN).y)<.5){
        const float W=6.; float id=floor(ivUv.x), x=fract(ivUv.x)*W, y=ivUv.y; vec2 fw=fwidth(vec2(ivUv.x*W,y)); float px=max(fw.x,fw.y);
        float a=ih(vec2(id,3.)), b=ih(vec2(id,11.)), c=ih(vec2(id,29.)), aa=max(px,.008); bool shut=a<.24; int ci=int(b*7.99); vec3 sc=SIGN[ci];
        float inX=smoothstep(.22,.22+aa,x)*(1.-smoothstep(W-.22-aa,W-.22,x)), win=inX*smoothstep(.3,.3+aa,y)*(1.-smoothstep(3.45,3.45+aa,y));
        float door=W*(c<.5?.17:.83), bars=smoothstep(.035,.035+aa,abs(abs(x-door)-.62))*smoothstep(.025,.025+aa,abs(x-(c<.5?W*.63:W*.37))); win*=bars; float board=inX*smoothstep(3.62,3.62+aa,y)*(1.-smoothstep(4.82,4.82+aa,y));
        diffuseColor.rgb*=.8;
        if(shut&&win>.0){ // metal roller shutter
          float sl=fract(y*9.), k=1.-smoothstep(.02,.09,px); diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.42,.45,.48),hue(c)*.35+.25,step(.6,c))*(1.-k*.45*smoothstep(.7,1.,sl)),win); roughnessFactor=mix(roughnessFactor,.42,win); metalnessFactor=mix(metalnessFactor,.75,win);
          ivE+=win*diffuseColor.rgb*.05; }
        else if(win>.0){
          vec3 S=vec3(W,3.6,4.6), d=ivRay(), tint=c<.55?vec3(1.,.8,.56):vec3(.82,.93,1.); vec2 p=vec2(x,y); int n; vec3 h=boxHit(p,d,S,n), col; float far=px*(1.+h.z*.25), kind=fract(b*7.3+c);
          if(n==2) col=goods(h.xy,id,kind,far); else if(n==0) col=goods(vec2(h.z+2.,h.y),id+50.,kind,far*1.5)*.8; else if(d.y<0.) col=vec3(.5,.46,.42)*(.85+.15*step(.5,fract((floor(h.x*1.6)+floor(h.z*1.6))*.5)));
          else col=vec3(.8)+2.2*step(abs(fract(h.x/2.)-.5),.07);
          float z=2.1; vec3 q=vec3(p,0.)+d*(z/d.z); if(z<h.z&&q.y<1.28&&q.y>0.&&abs(q.x-W*.5)<1.75){ col=goods(q.xy+7.,id+90.,fract(kind+.37)*.67,far)*1.05; h=q; } // low display in the middle
          else if(ih(vec2(id,47.))<.45){ z=2.9; q=vec3(p,0.)+d*(z/d.z); if(z<h.z) col=mix(col,vec3(.07,.06,.07)+.1*hue(a),person(q.xy-vec2(W*(.14+.72*c),0.))); }
          col*=(.62+.5*smoothstep(0.,3.4,h.y))*(1.-h.z*.075); ivE+=win*mix(col,vec3(.5,.43,.37),smoothstep(.35,1.2,px))*tint*1.05; roughnessFactor=mix(roughnessFactor,.04,win); diffuseColor.rgb*=1.-.9*win; }
        // sign board with lettering
        vec2 u=vec2((x-.35)/(W-.7),(y-3.66)/1.12); float nm=floor(ih(vec2(id,61.))*15.99); vec2 at=(vec2(mod(nm,2.),7.-floor(nm/2.))+clamp(u,.01,.99))/vec2(2.,8.); float tx=texture2D(ivAtlas,at).r*step(0.,u.x)*step(u.x,1.), on=shut?.06:1.;
        diffuseColor.rgb=mix(diffuseColor.rgb,sc*.12,board); ivE+=board*on*(sc*.16+mix(sc,vec3(1.),.35)*tx*2.6);
        // the sign washes the wall around it
        float wash=exp(-abs(y-4.2)*.75)*(1.-win)*(1.-board); ivE+=diffuseColor.rgb*sc*wash*.5*on; }`);
    s.fragmentShader = after(s.fragmentShader, 'emissivemap_fragment', 'totalEmissiveRadiance+=ivE*mix(.62,1.25,ivNight);');
  });
}
