/* ---------- 3D specimens ----------
   One small WebGL shader (no library) ray-traces a petri dish, or tubes in a rack.
   Growth is painted on a canvas from what the college photos show: colour, colonies, hemolysis zones. */
const rnd3 = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const PLN = 1024;
const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

function painter(base, trans, seed) {
  const mk = () => { const c = document.createElement('canvas'); c.width = c.height = PLN; return c.getContext('2d'); };
  const C = mk(), H = mk(), R = rnd3(seed);
  C.fillStyle = rgba(base, 1); C.fillRect(0, 0, PLN, PLN); H.fillStyle = `rgb(0,${trans},0)`; H.fillRect(0, 0, PLN, PLN);
  const blob = (g, x, y, r, stops) => { const d = g.createRadialGradient(x, y, 0, x, y, r); stops.forEach(([o, c]) => d.addColorStop(o, c)); g.fillStyle = d; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const P = {
    C, H, R, blob,
    zone(x, y, r, col, tr, a = 1) { blob(C, x, y, r, [[0, rgba(col, a)], [.72, rgba(col, a)], [1, rgba(col, 0)]]); blob(H, x, y, r, [[0, `rgba(0,${tr},0,${a})`], [.72, `rgba(0,${tr},0,${a})`], [1, `rgba(0,${tr},0,0)`]]); },
    col(x, y, r, col, h, tr = 40) {
      const lo = col.map(v => v * .8 | 0), hi = col.map(v => Math.min(255, v * 1.08 + 8) | 0);
      blob(C, x, y, r, [[0, rgba(hi, 1)], [.6, rgba(col, 1)], [.88, rgba(lo, 1)], [1, rgba(lo, 0)]]);
      blob(H, x, y, r, [[0, `rgba(${h},${tr},0,1)`], [.45, `rgba(${h * .9 | 0},${tr},0,1)`], [.8, `rgba(${h * .5 | 0},${tr},0,.95)`], [1, `rgba(0,${tr},0,0)`]]);
    },
    // four-quadrant streak: heavy growth first, single colonies at the end
    streak(size = 1) {
      const pts = [], rad = PLN * .44, m = PLN / 2;
      [[9, 7, 9, 0], [6, 13, 8, 1.45], [5, 20, 8, 2.9], [4, 34, 9, 4.3]].forEach(([n, gap, r, rot], k) => {
        for (let i = 0; i < n; i++) {
          const off = rad * (.9 - i * (k ? .085 : .062)), half = Math.sqrt(Math.max(0, rad * rad - off * off)) * (k ? .8 : .96);
          for (let t = -half; t < half; t += gap * (.75 + R() * .5)) {
            if (k > 1 && R() < .22 * k) continue;
            const x = off + (R() - .5) * 5, y = t, c = Math.cos(rot), s = Math.sin(rot);
            pts.push([m + x * c - y * s, m + x * s + y * c, r * size * (.75 + R() * .45)]);
          }
        }
      });
      for (let i = 0; i < 26; i++) { const a = R() * 6.28, d = Math.sqrt(R()) * PLN * .2; pts.push([m + Math.cos(a) * d - 30, m + Math.sin(a) * d + 30, size * (10 + R() * 5)]); }
      return pts;
    },
    grain(n, a) { for (let i = 0; i < n; i++) { C.fillStyle = R() < .5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`; C.fillRect(R() * PLN, R() * PLN, 2 + R() * 3, 2 + R() * 3); } },
  };
  return P;
}
const RED = [168, 22, 26], AMB = [214, 190, 128];
const PAINT = {
  nutrient: () => { const p = painter([206, 186, 132], 225, 1); p.grain(400, .02); return p; },
  blood: () => { const p = painter(RED, 105, 2); p.grain(900, .025); return p; },
  choc: () => { const p = painter([84, 40, 27], 40, 3); p.grain(2600, .035); return p; },
  tcbs: () => { const p = painter([26, 122, 66], 170, 4); return p; },
  mac: () => { const p = painter([158, 92, 104], 170, 5); return p; },
  gamma: () => { const p = painter(RED, 105, 6); p.streak(.85).forEach(([x, y, r]) => p.col(x, y, r, [226, 206, 204], 120)); return p; },
  beta: () => { const p = painter([176, 34, 22], 100, 7), s = p.streak(.9); s.forEach(([x, y, r]) => p.zone(x, y, r * 2.5 + 6, [222, 132, 66], 250, .85)); s.forEach(([x, y, r]) => p.col(x, y, r, [240, 208, 158], 130)); return p; },
  alpha: () => { const p = painter([162, 30, 22], 100, 8), s = p.streak(.62); s.forEach(([x, y, r]) => p.zone(x, y, r * 3 + 8, [104, 96, 34], 150, .8)); s.forEach(([x, y, r]) => p.col(x, y, r, [150, 146, 84], 85, 90)); return p; },
  msa: () => { const p = painter([222, 92, 104], 200, 9), s = p.streak(1); s.forEach(([x, y, r]) => p.zone(x, y, r * 7 + 40, [226, 196, 38], 215, .5)); s.forEach(([x, y, r]) => p.col(x, y, r, [240, 218, 84], 130)); return p; },
  gold: () => { const p = painter([190, 176, 134], 225, 10); p.streak(1.05).forEach(([x, y, r]) => p.col(x, y, r, [232, 178, 58], 145)); return p; },
  neiss: () => { const p = painter([92, 46, 30], 40, 11); p.streak(.95).forEach(([x, y, r]) => p.col(x, y, r, [204, 186, 156], 95, 70)); return p; },
  candida: () => { const p = painter([204, 172, 84], 220, 12); p.streak(1.35).forEach(([x, y, r]) => p.col(x, y, r, [250, 240, 208], 190)); return p; },
  disc: () => { // lawn of growth, antibiotic discs, clear zones where the drug works
    const p = painter([186, 190, 150], 120, 13), m = PLN / 2; p.grain(5000, .035);
    const d = [[0, 0, 0]].slice(1); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 - 1.57; d.push([m + Math.cos(a) * 320, m + Math.sin(a) * 320, [120, 0, 62, 46, 0, 78, 0][i]]); } d.push([m, m, 54]);
    d.forEach(([x, y, z]) => z && p.zone(x, y, z, [92, 98, 72], 235));
    d.forEach(([x, y]) => { p.C.fillStyle = '#F4F2EA'; p.H.fillStyle = 'rgb(150,30,0)'; [p.C, p.H].forEach(g => { g.beginPath(); g.arc(x, y, 27, 0, 7); g.fill(); }); });
    return p;
  },
  etest: () => {
    const p = painter([214, 176, 160], 110, 14), m = PLN / 2; p.grain(4000, .03);
    [[-1.57, 1], [.52, .6], [2.62, .78]].forEach(([a, k]) => {
      [p.C, p.H].forEach((g, i) => { g.save(); g.translate(m, m); g.rotate(a);
        g.fillStyle = i ? 'rgb(0,120,0)' : '#7E1216'; g.beginPath(); g.moveTo(150, 0); g.quadraticCurveTo(330, -210 * k, 520, -190 * k); g.lineTo(520, 190 * k); g.quadraticCurveTo(330, 210 * k, 150, 0); g.fill();
        g.fillStyle = i ? 'rgb(110,30,0)' : '#F6F3EC'; g.fillRect(70, -22, 400, 44);
        if (!i) { g.fillStyle = '#2A2420'; for (let j = 0; j < 24; j++) g.fillRect(92 + j * 15.5, -18, 2.5, j % 4 ? 14 : 24); }
        g.restore(); });
    });
    return p;
  },
  cat: () => { // growth with bubbles where the reagent was added
    const p = painter([104, 122, 108], 190, 15);
    for (let k = 0; k < 9; k++) for (let x = 190; x < 640; x += 7) p.col(x + p.R() * 4, 300 + k * 46 + Math.sin(x / 40 + k) * 9, 19, [186, 190, 160], 90, 80);
    p.zone(640, 440, 235, [150, 172, 158], 200, .75);
    for (let i = 0; i < 300; i++) { const a = p.R() * 6.28, d = Math.sqrt(p.R()) * 205, r = 6 + p.R() * p.R() * 30, x = 640 + Math.cos(a) * d, y = 440 + Math.sin(a) * d;
      p.blob(p.H, x, y, r, [[0, 'rgba(190,210,0,1)'], [.7, 'rgba(120,210,0,1)'], [1, 'rgba(0,210,0,0)']]);
      p.C.strokeStyle = 'rgba(238,248,242,.8)'; p.C.lineWidth = 2.4; p.C.fillStyle = 'rgba(120,150,134,.35)'; p.C.beginPath(); p.C.arc(x, y, r * .85, 0, 7); p.C.fill(); p.C.stroke(); }
    return p;
  },
  oxi: () => {
    const p = painter([188, 184, 192], 215, 16);
    [p.C, p.H].forEach((g, i) => { g.save(); g.translate(420, 380); g.rotate(.72); g.fillStyle = i ? 'rgb(120,40,0)' : '#FAF9F5'; g.fillRect(-330, -58, 640, 116); g.restore(); });
    for (let i = 0; i < 60; i++) { const a = p.R() * 6.28, d = Math.sqrt(p.R()) * 40; p.blob(p.C, 590 + Math.cos(a) * d, 530 + Math.sin(a) * d, 10 + p.R() * 14, [[0, 'rgba(74,40,150,.8)'], [1, 'rgba(74,40,150,0)']]); }
    return p;
  },
};
/* tubes: t 0 liquid · 1 slope · 2 meat + broth · 3 clot · 5 empty jar */
const TUBES = {
  peptone: { r: .24, x: .42, a: [0, [236, 238, 230], .12, 1.45], b: [0, [214, 222, 222], 3.2, 1.45], cap: null },
  broth: { r: .24, x: .42, a: [0, [214, 186, 96], .7, 1.5], b: [0, [198, 164, 74], 1, 1.5], cap: null },
  loffler: { r: .46, x: 0, n: 1, a: [1, [226, 186, 64], 0, .95], cap: [120, 44, 30], h: 1.5 },
  lj: { r: .25, x: .42, a: [1, [92, 168, 128], 0, 1.15], b: [1, [92, 168, 128], 1, 1.15], cap: [42, 42, 44] },
  rcm: { r: .25, x: .42, a: [2, [206, 170, 116], .8, 1.5], b: [2, [206, 170, 116], .8, 1.42], cap: null },
  coag: { r: .24, x: .42, a: [3, [226, 218, 176], .5, 1.0], b: [0, [206, 190, 112], .5, 1.0], cap: null },
  jar: { r: .78, x: 0, n: 1, a: [5, [255, 255, 255], 0, 0], cap: [232, 214, 150], h: 1.75 },
};

const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
const FS = `precision highp float;
uniform vec2 uRes;uniform vec3 uCam;uniform float uKind,uLid,uBack,uR,uX,uN,uTop,uHasCap;uniform vec3 uBase,uCap,uCA,uCB;uniform vec4 uTA,uTB;uniform sampler2D uC,uH;
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float bx(vec2 p,vec2 s,float e){vec2 d=abs(p)-s;return smoothstep(e,-e,max(d.x,d.y));}
vec3 env(vec3 d){
  vec3 c=mix(vec3(.80,.83,.85),vec3(.93,.95,.97),smoothstep(-.1,.7,d.y));
  if(d.y>.02){vec2 p=d.xz/d.y;c+=vec3(1.,.98,.94)*(bx(p-vec2(-.2,-.9),vec2(1.1,.16),.05)+.8*bx(p-vec2(-.2,.7),vec2(1.1,.16),.05));}
  float a=atan(d.x,d.z);float s=smoothstep(.02,.08,d.y)*smoothstep(.42,.34,d.y);
  c=mix(c,mix(vec3(.55,.63,.70),vec3(.86,.78,.68),ns(vec2(a*7.,d.y*5.))),s*.55);
  return c;}
vec3 bench(vec3 p){float l=length(p.xz);
  vec3 c=vec3(.87,.885,.895)*(.975+.03*ns(p.xz*60.)+.02*ns(p.xz*7.));c*=1.06-.045*l;
  return c;}
bool cyl(vec3 ro,vec3 rd,vec2 c,float r,out float a,out float b){vec2 o=ro.xz-c;float A=dot(rd.xz,rd.xz),B=dot(o,rd.xz),C=dot(o,o)-r*r,D=B*B-A*C;if(D<0.||A<1e-6)return false;D=sqrt(D);a=(-B-D)/A;b=(-B+D)/A;return true;}
void gl1(inout vec3 col,vec3 ro,vec3 rd,vec2 c,float r,float y0,float y1,float t,float tm){if(t<0.||t>tm)return;vec3 p=ro+rd*t;if(p.y<y0||p.y>y1)return;
  vec3 n=vec3(p.xz-c,0.).xzy/r;float f=.05+.75*pow(1.-abs(dot(rd,n)),3.);vec3 rf=reflect(rd,n);if(dot(n,rd)>0.)rf=reflect(rd,-n);
  col=mix(col,env(rf),f);col+=.5*pow(max(dot(rf,normalize(vec3(-.4,.7,.6))),0.),60.);}
void glass(inout vec3 col,vec3 ro,vec3 rd,vec2 c,float r,float y0,float y1,float tm){float a,b;if(!cyl(ro,rd,c,r,a,b))return;gl1(col,ro,rd,c,r,y0,y1,b,tm);gl1(col,ro,rd,c,r,y0,y1,a,tm);}
void rim(inout vec3 col,vec3 ro,vec3 rd,vec2 c,float r,float y,float w,float tm){float t=(y-ro.y)/rd.y;if(t<0.||t>tm)return;float l=length((ro+rd*t).xz-c);col=mix(col,vec3(.96,.98,1.),.6*smoothstep(r-w-.008,r-w,l)*smoothstep(r+.008,r,l));}
vec3 agar(vec3 p,vec3 rd){
  vec2 u=p.xz/.965*.5+.5;vec3 c=texture2D(uC,u).rgb;vec2 h=texture2D(uH,u).rg;float e=2./1024.;
  float dx=texture2D(uH,u+vec2(e,0.)).r-texture2D(uH,u-vec2(e,0.)).r,dz=texture2D(uH,u+vec2(0.,e)).r-texture2D(uH,u-vec2(0.,e)).r;
  vec3 n=normalize(vec3(-dx*2.2,1.,-dz*2.2));vec3 L=normalize(vec3(-.45,1.,-.35));
  float df=.52+.5*max(dot(n,L),0.);vec3 rf=reflect(rd,n);float fr=.03+.5*pow(1.-max(dot(-rd,n),0.),4.);
  vec3 a=c*c*.25+c*.78;a=a*df+env(rf)*fr;a+=.4*pow(max(dot(rf,L),0.),90.);
  a*=1.-.25*smoothstep(.86,.965,length(p.xz));
  vec3 t=pow(c,vec3(.72))*h.g*1.55+.02;return mix(a,t,uBack);}
vec3 plate(vec3 ro,vec3 rd){
  vec3 col=env(rd);float tm=1e5;vec2 lc=mix(vec2(0.),vec2(1.35,-1.75),smoothstep(0.,1.,uLid));float ly=sin(3.1416*uLid)*.9-.08*uLid;
  if(rd.y<0.){float t=-ro.y/rd.y;vec3 p=ro+rd*t;float l=length(p.xz);col=bench(p);
    col*=1.-.42*smoothstep(1.32,.93,l);col=mix(col,uBase*.9,.22*smoothstep(1.5,.98,l));
    col*=1.-.22*smoothstep(1.3,.95,length(p.xz-lc))*(1.-smoothstep(0.,.5,ly))*uLid;
    vec3 w=vec3(1.,.985,.95)*(1.08-.10*l);col=mix(col,w,uBack);
    col=mix(col,env(vec3(rd.x,.0,rd.z)),smoothstep(5.,13.,length(p.xz))*(1.-uBack));tm=t;}
  float A=.155,a,b;
  if(cyl(ro,rd,vec2(0.),.965,a,b)&&a>0.){float y=ro.y+rd.y*a;if(y>.03&&y<A){col=mix(uBase*(.62+.3*(y/A)),uBase*1.15,uBack);tm=a;}}
  float t=(A-ro.y)/rd.y;if(t>0.&&t<tm+.4){vec3 p=ro+rd*t;float l=length(p.xz);if(l<.966){col=mix(agar(p,rd),col,smoothstep(.958,.966,l));tm=t;}}
  glass(col,ro,rd,vec2(0.),1.,.0,.3,tm);rim(col,ro,rd,vec2(0.),1.,.3,.03,tm);
  float y0=.09+ly,y1=.345+ly;
  glass(col,ro,rd,lc,1.05,y0,y1,tm);
  t=(y1-ro.y)/rd.y;if(t>0.&&t<tm){vec3 p=ro+rd*t;float l=length(p.xz-lc);if(l<1.05){vec3 rf=reflect(rd,vec3(0.,1.,0.));float f=.05+.6*pow(1.-abs(rd.y),3.);
    float fog=(.13+.07*ns(p.xz*5.))*(1.-.6*uBack);col=mix(col,vec3(.93,.95,.96),fog);col=mix(col,env(rf),f);}}
  rim(col,ro,rd,lc,1.05,y1,.035,tm);rim(col,ro,rd,lc,.9,y1,.012,tm);
  return col;}
void tube(inout vec3 col,inout float tm,vec3 ro,vec3 rd,float x,vec3 cc,vec4 T,float seed){
  float a,b,y0=.3;vec2 c=vec2(x,0.);float r=uR;float o,q;if(!cyl(ro,rd,c,r,o,q))return;if(o>tm)return;
  if(cyl(ro,rd,c,r*.92,a,b)){float top=T.w+y0*0.;
    // clip to the filled height
    float yl=T.x==1.?uTop:top;float ta=(y0-ro.y)/rd.y,tb=(yl-ro.y)/rd.y;float n=max(a,min(ta,tb)),f=min(b,max(ta,tb));
    if(f>n&&n<tm&&T.x<4.5){
      vec3 p=ro+rd*n;float len=f-n;
      if(T.x==1.){ // solid slope
        float st=len/28.;bool hit=false;vec3 s=p;for(int i=0;i<29;i++){s=p+rd*st*float(i);float ed=top-1.1*(s.x-x+.15*(s.z))/r*.42;if(s.y<ed){hit=true;if(i==0)st=0.;break;}}
        if(hit){vec3 g=cc;float gr=.5*ns(s.xy*vec2(38.,34.)+seed*9.)+.5*ns(s.yx*vec2(74.,80.));bool onS=st>0.;
          if(T.z>.5&&(onS||s.x>x-r*.3)){g=mix(g,vec3(.86,.74,.48),smoothstep(.36,.54,gr));}
          g*=onS?1.08:.78+.25*(1.-abs(s.x-x)/r);col=mix(col,g,.93);}
      }else{
        float ab=T.z;vec3 tr=exp(-(1.-cc)*len*2.6);col=col*tr;col=mix(cc*(.72+.3*(1.-abs(p.x-x)/r)),col,exp(-ab*len*1.3));
        if(T.x==2.){float mh=.78+.10*ns(vec2(p.x*9.+seed*7.,3.));if(p.y<mh){float m=ns(p.xy*vec2(17.,19.)+seed*5.),m2=ns(p.xy*vec2(48.,44.));vec3 g=mix(vec3(.27,.13,.08),vec3(.58,.36,.22),m*.8+m2*.25);g*=.55+.6*smoothstep(.25,.5,m);col=g;}}
        if(T.x==3.&&p.y<.66+.03*ns(p.xx*20.)){float m=ns(p.xy*14.);col=mix(col,vec3(.93,.92,.86)*(.82+.2*m),.88);}
        float d=abs(p.y-top);col+=.16*smoothstep(.02,.0,d);
      }}
  }
  if(T.x>4.5){ // sachet lying inside the jar
    float t=(.36-ro.y)/rd.y;vec3 p=ro+rd*t;if(t>0.&&t<tm&&bx(p.xz-c-vec2(.1,.1),vec2(.3,.2),.01)>.5){col=vec3(.94,.93,.89)*(.8+.2*step(.12,abs(p.z-.1)));}}
  gl1(col,ro,rd,c,r,y0,uTop,q,tm);gl1(col,ro,rd,c,r,y0,uTop,o,tm);
  if(uHasCap>.5){float k=r*1.1,y1=uTop+.24,u,v;if(cyl(ro,rd,c,k,u,v)&&u>0.&&u<tm){float y=ro.y+rd.y*u;vec3 n=vec3((ro+rd*u).xz-c,0.).xzy/k;if(y>uTop-.06&&y<y1){float g=.9+.1*step(.5,fract(atan(n.x,n.z)*9.));col=uCap*(.5+.6*max(dot(n,normalize(vec3(-.5,.4,.7))),0.))*g+.06;tm=u;return;}
      float t=(y1-ro.y)/rd.y;vec3 p=ro+rd*t;if(t>0.&&t<tm&&length(p.xz-c)<k){col=uCap*1.02+.05;tm=t;return;}}}
  else rim(col,ro,rd,c,r,uTop,.03,tm);
}
vec3 rack(vec3 ro,vec3 rd){
  vec3 col=env(rd);float tm=1e5;vec3 S=vec3(uN<1.5?uR+.22:.86,.15,uN<1.5?uR+.22:.42);
  if(rd.y<0.){float t=-ro.y/rd.y;vec3 p=ro+rd*t;vec2 d=max(abs(p.xz)-S.xz,0.);col=bench(p)*(1.-.4*smoothstep(.5,0.,length(d)));col=mix(col,env(vec3(rd.x,0.,rd.z)),smoothstep(5.,13.,length(p.xz)));tm=t;}
  col=mix(col,vec3(1.,.985,.95),uBack*.92);
  vec3 m=1./rd,n=m*(ro-vec3(0.,S.y,0.)),k=abs(m)*S,t1=-n-k,t2=-n+k;float tn=max(max(t1.x,t1.y),t1.z),tf=min(min(t2.x,t2.y),t2.z);
  if(tn<tf&&tf>0.&&tn<tm){vec3 p=ro+rd*tn;vec3 nn=-sign(rd)*step(t1.yzx,t1.xyz)*step(t1.zxy,t1.xyz);vec3 w=vec3(.90,.91,.92);col=w*(.62+.4*max(dot(nn,normalize(vec3(-.4,.9,.5))),0.));
    if(nn.y>.5){float d=min(length(p.xz-vec2(uX,0.)),length(p.xz+vec2(uX,0.)));col*=1.-.35*smoothstep(uR+.14,uR,d);}tm=tn;}
  vec3 f=normalize(vec3(uCam.x,0.,uCam.z));float s=dot(f,vec3(1.,0.,0.));
  if(uN<1.5){tube(col,tm,ro,rd,0.,uCA,uTA,1.);}
  else if(s>0.){tube(col,tm,ro,rd,-uX,uCA,uTA,1.);tube(col,tm,ro,rd,uX,uCB,uTB,2.);}
  else{tube(col,tm,ro,rd,uX,uCB,uTB,2.);tube(col,tm,ro,rd,-uX,uCA,uTA,1.);}
  return col;}
void main(){
  vec2 uv=(gl_FragCoord.xy-.5*uRes)/min(uRes.x,uRes.y);
  vec3 tg=uKind<.5?vec3(0.,.1,0.):vec3(0.,uTop*.5+.1,0.);vec3 ro=tg+uCam;vec3 f=normalize(-uCam),r=normalize(cross(f,vec3(0.,1.,0.))),u=cross(r,f);
  vec3 rd=normalize(f+.86*(uv.x*r+uv.y*u));if(abs(rd.y)<1e-4)rd.y=1e-4;
  vec3 c=uKind<.5?plate(ro,rd):rack(ro,rd);
  c*=1.-.16*dot(uv,uv)*(1.-uBack);gl_FragColor=vec4(pow(clamp(c,0.,1.),vec3(.96)),1.);}`;

let GL3 = null; // one canvas and one context, moved between stations
function gl3() {
  if (GL3) return GL3.bad ? null : GL3;
  const cv = document.createElement('canvas'), gl = cv.getContext('webgl', { antialias: false, alpha: false, preserveDrawingBuffer: false });
  if (!gl) { GL3 = { bad: 1 }; return null; }
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(x)); return x; };
  const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { GL3 = { bad: 1 }; return null; }
  gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  const U = {}; 'uRes uCam uKind uLid uBack uR uX uN uTop uHasCap uBase uCap uCA uCB uTA uTB uC uH'.split(' ').forEach(n => U[n] = gl.getUniformLocation(p, n));
  const tex = [0, 1].map(i => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); return t; });
  gl.uniform1i(U.uC, 0); gl.uniform1i(U.uH, 1);
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); GL3 = null; });
  return GL3 = { cv, gl, U, tex };
}
/* mount a specimen in `box`; returns controls, or null when the device has no WebGL */
function specimen(box, key) {
  const G = gl3(); if (!G) return null;
  const { cv, gl, U } = G, tb = TUBES[key], v3 = c => c.map(x => x / 255);
  if (tb) {
    const n = tb.n || 2, b = tb.b || tb.a; gl.uniform1f(U.uKind, 1); gl.uniform1f(U.uR, tb.r); gl.uniform1f(U.uX, tb.x); gl.uniform1f(U.uN, n); gl.uniform1f(U.uTop, tb.h || 2);
    gl.uniform1f(U.uHasCap, tb.cap ? 1 : 0); gl.uniform3fv(U.uCap, v3(tb.cap || [0, 0, 0])); gl.uniform3fv(U.uCA, v3(tb.a[1])); gl.uniform3fv(U.uCB, v3(b[1]));
    gl.uniform4f(U.uTA, tb.a[0], 0, tb.a[2], tb.a[3]); gl.uniform4f(U.uTB, b[0], 0, b[2], b[3]);
  } else {
    const p = PAINT[key](); gl.uniform1f(U.uKind, 0); const d = p.C.getImageData(8, 8, 1, 1).data; gl.uniform3f(U.uBase, d[0] / 255, d[1] / 255, d[2] / 255);
    [p.C, p.H].forEach((c, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, G.tex[i]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c.canvas); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); });
  }
  const lim = tb ? { p: [.04, 1.1], d: [2.2, 5.6] } : { p: [.16, 1.54], d: [1.35, 4.8] };
  const home = tb ? { y: .35, p: .24, d: 4.1 } : { y: .5, p: .82, d: 3.35 };
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const now3 = Object.assign({ lid: 0, back: 0 }, home, calm ? {} : { y: home.y - 1.1, p: home.p + .3, d: home.d + .9 }), to = Object.assign({ lid: 0, back: 0 }, home);
  let raf = 0, dead = false;
  const draw = () => {
    const w = Math.max(1, Math.round(box.clientWidth * Math.min(2, (devicePixelRatio || 1) * 1.3))), h = Math.max(1, Math.round(w * box.clientHeight / Math.max(1, box.clientWidth)));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } gl.viewport(0, 0, w, h);
    gl.uniform2f(U.uRes, w, h); gl.uniform3f(U.uCam, now3.d * Math.cos(now3.p) * Math.sin(now3.y), now3.d * Math.sin(now3.p), now3.d * Math.cos(now3.p) * Math.cos(now3.y));
    gl.uniform1f(U.uLid, now3.lid); gl.uniform1f(U.uBack, now3.back); gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const tick = () => { raf = 0; if (dead) return; let mv = 0; for (const k in to) { const e = to[k] - now3[k]; if (Math.abs(e) > .0015) { now3[k] += calm ? e : e * (k === 'lid' ? .085 : .16); mv = 1; } else now3[k] = to[k]; } draw(); if (mv) raf = requestAnimationFrame(tick); };
  const kick = () => { if (!raf && !dead) raf = requestAnimationFrame(tick); };
  const cl = (v, [a, b]) => Math.max(a, Math.min(b, v)), move = o => { for (const k in o) to[k] = o[k]; to.p = cl(to.p, lim.p); to.d = cl(to.d, lim.d); kick(); };
  const pts = new Map(); let gap = 0;
  const dist = () => { const [a, b] = [...pts.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
  cv.onpointerdown = e => { try { cv.setPointerCapture(e.pointerId); } catch (x) {} pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 2) gap = dist(); box.classList.add('grab'); };
  cv.onpointermove = e => { const o = pts.get(e.pointerId); if (!o) return; const dx = e.clientX - o[0], dy = e.clientY - o[1]; pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 2) { const g = dist(); if (gap) move({ d: to.d * gap / g }); gap = g; } else if (pts.size === 1) move({ y: to.y - dx * .009, p: to.p + dy * .007 }); };
  cv.onpointerup = cv.onpointercancel = e => { pts.delete(e.pointerId); gap = 0; if (!pts.size) box.classList.remove('grab'); };
  cv.onwheel = e => { e.preventDefault(); move({ d: to.d * Math.exp(e.deltaY * .0012) }); };
  cv.tabIndex = 0; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'عينة 3D، لفّها بالأسهم');
  cv.onkeydown = e => { const m = { ArrowLeft: { y: to.y + .25 }, ArrowRight: { y: to.y - .25 }, ArrowUp: { p: to.p + .15 }, ArrowDown: { p: to.p - .15 }, '+': { d: to.d * .88 }, '=': { d: to.d * .88 }, '-': { d: to.d * 1.13 } }[e.key]; if (m) { e.preventDefault(); e.stopPropagation(); move(m); } };
  box.prepend(cv); const ro = new ResizeObserver(kick); ro.observe(box); kick();
  return { tube: !!tb, move, to, home, zoom: k => move({ d: to.d * k }), lid: on => move({ lid: on ? 1 : 0 }), back: on => move(on ? (tb ? { back: 1 } : { back: 1, p: 1.5, d: 2.7 }) : Object.assign({ back: 0 }, tb ? {} : { p: home.p, d: home.d })), reset: () => move(Object.assign({}, home)), off: () => { dead = true; cancelAnimationFrame(raf); ro.disconnect(); cv.remove(); } };
}
