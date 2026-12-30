/* ---------- 3D specimens ----------
   A small WebGL2 ray tracer, no library. Light bends through the plastic, glass and liquid, a lab room is
   reflected in every wet surface, and the picture keeps refining while the specimen is still.
   Growth is computed as a real height map (domes, not dots) after what the college photos show. */
const rnd3 = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const PLU = .966; // agar radius; the maps cover this square

/* ---- growth maps: colour, height, and a mask (above 0 = growth, below 0 = medium cleared by hemolysis or a drug) ---- */
const mkNZ = () => { const R = rnd3(77), a = new Float32Array(65536); for (let i = 0; i < 65536; i++) a[i] = R() * 2 - 1; return a; }, NZ = mkNZ();
function nz(x, y) { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); const a = (j & 255) << 8, b = (j + 1 & 255) << 8, k = i & 255, l = i + 1 & 255; return (NZ[a + k] * (1 - f) + NZ[a + l] * f) * (1 - g) + (NZ[b + k] * (1 - f) + NZ[b + l] * f) * g; }
/* distance to the nearest of many scattered points: what thousands of touching colonies look like */
const sst = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

function plateMap(N, base, seed, plan) { // plan: only work out what lies where, paint nothing
  const s = N / 2048, A = plan ? 1 : N * N, col = new Uint8ClampedArray(A * 4), hm = new Float32Array(A * 2), m = 1024; let T0 = seed | 0, keepT = 0, dry = !!plan; const R = () => { T0 = T0 + 0x6D2B79F5 | 0; let t = Math.imul(T0 ^ T0 >>> 15, 1 | T0); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  if (!plan) for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i += 4) {
    const v = 1 + .03 * nz(x / s / 210 + seed, y / s / 210) + .016 * nz(x / s / 7, y / s / 7 + seed) + .02 * nz(x / s / 2.3 + seed, y / s / 2.3);
    col[i] = base[0] * v; col[i + 1] = base[1] * v; col[i + 2] = base[2] * v; col[i + 3] = 255;
  }
  const P = {
    N, s, col, hm, R, m, over: [],
    /* flat things lying on the agar (paper, strips): height only; the print goes on the canvas in `over` */
    slab(cx, cy, w, h, ang, H) { if (dry) return; const c = Math.cos(ang), n = Math.sin(ang), B = Math.hypot(w, h) / 2 + 3; for (let j = Math.max(0, (cy - B) * s | 0); j < Math.min(N, (cy + B) * s); j++) for (let i = Math.max(0, (cx - B) * s | 0); i < Math.min(N, (cx + B) * s); i++) { const x = i / s - cx, y = j / s - cy, u = Math.abs(x * c + y * n) - w / 2, v = Math.abs(-x * n + y * c) - h / 2, d = Math.max(u, v); if (d < 0) { const q = (j * N + i) * 2; hm[q] = H * Math.min(1, -d / 3); hm[q + 1] = 1; } } },
  };
  return P;
}
/* each plate: [colour, opacity of the medium, growth shine 0 wet to 1 matte, seed, paint, photo relief]
   with a relief number the inside is the college photo itself, flattened by tools/plates.py; the number is how tall the growth stands */
const PLATES = {
  nutrient: [[204, 186, 134], .5, .1, 1],
  blood: [[196, 8, 12], .97, .1, 2],
  choc: [[96, 52, 44], .98, .25, 3],
  tcbs: [[26, 128, 66], .55, .1, 4],
  mac: [[146, 98, 114], .78, .15, 5],
  gamma: [[200, 14, 22], .97, .1, 6, 0, .012],
  beta: [[170, 28, 6], .95, .2, 7, 0, .010],
  alpha: [[178, 30, 8], .97, .6, 8, 0, .003],
  msa: [[150, 120, 20], .95, .45, 9, 0, .003],
  gold: [[96, 96, 78], .85, .3, 10, 0, .012],
  neiss: [[112, 58, 24], .98, .06, 11, 0, .008],
  candida: [[124, 114, 58], .88, .6, 12, 0, .017],
  disc: [[92, 104, 74], .97, .6, 13, 0, .006],
  etest: [[110, 14, 14], .96, .5, 14, 0, .006],
  cat: [[92, 112, 98], .92, .25, 15, 0, .016],
  oxi: [[196, 190, 200], .55, .6, 16, p => {
    p.slab(850, 770, 1260, 210, .72, .012);
    p.over.push(g => { g.save(); g.translate(850, 770); g.rotate(.72); g.fillStyle = '#FAF8F2'; g.fillRect(-630, -105, 1260, 210); for (let i = 0; i < 1600; i++) { g.fillStyle = `rgba(120,110,90,${p.R() * .06})`; g.fillRect(-630 + p.R() * 1240, -105 + p.R() * 206, 3 + p.R() * 16, 1.5); } g.restore();
      for (let i = 0; i < 260; i++) { const a = p.R() * 6.283, d = p.R() * 92, x = 1180 + Math.cos(a) * d * 1.2, y = 1052 + Math.sin(a) * d * .8, r = 5 + p.R() * 24 * (1 - d / 110), k = g.createRadialGradient(x, y, 0, x, y, r); k.addColorStop(0, 'rgba(66,28,150,.62)'); k.addColorStop(1, 'rgba(84,44,170,0)'); g.fillStyle = k; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } });
  }],
};
const VS = `#version 300 es
in vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`;
const GL_COMMON = `#version 300 es
precision highp float;precision highp sampler2D;out vec4 O;
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;
/* the lab room, baked once into a picture that every surface reflects */
const FS_ENV = GL_COMMON + `uniform vec2 uRes;
float bx(vec2 p,vec2 s,float e){vec2 d=abs(p)-s;return smoothstep(e,-e,max(d.x,d.y));}
void main(){vec2 u=gl_FragCoord.xy/uRes;float a=(u.x-.5)*6.28318,e=(u.y-.5)*3.14159;vec3 d=vec3(sin(a)*cos(e),sin(e),cos(a)*cos(e));
  vec3 S=vec3(70.,d.y>0.?36.:20.,90.),q=S/max(abs(d),1e-4);float t=min(q.x,min(q.y,q.z));vec3 p=d*t,c;
  if(t==q.y&&d.y>0.){c=vec3(.50,.51,.50);vec2 g=abs(fract(p.xz/14.)-.5);c*=1.-.25*smoothstep(.485,.495,max(g.x,g.y));
    for(int i=0;i<4;i++){vec2 k=vec2(i<2?-24.:24.,(i&1)==0?-50.:30.);vec2 r=p.xz-k;float b=bx(r,vec2(17.,5.),.4);c=mix(c,vec3(6.2,6.4,6.3)*(.82+.18*smoothstep(.0,.8,abs(sin(r.y*1.2)))),b);c*=1.-.5*(bx(r,vec2(18.2,6.2),.4)-b);}}
  else if(t==q.y){c=vec3(.10,.105,.11);}
  else if(t==q.z&&d.z<0.){ // window wall
    c=vec3(.42,.42,.40);vec2 w=p.xy-vec2(-14.,14.);float o=bx(w,vec2(38.,14.),.3);float m=bx(vec2(mod(w.x+38.,19.)-9.5,w.y),vec2(8.9,13.4),.25);m*=1.-bx(vec2(w.x,w.y-3.),vec2(40.,.5),.2);
    vec3 sky=mix(vec3(5.2,5.6,6.),vec3(3.6,4.6,6.4),smoothstep(-6.,14.,w.y));float tr=-7.+7.*ns(vec2(p.x*.11,2.))+2.5*ns(vec2(p.x*.7,5.));sky=mix(sky,vec3(.55,.75,.42)*(.6+.9*ns(p.xy*.8)),smoothstep(.8,-.8,w.y-tr));
    c=mix(c,mix(vec3(.6),sky,m),o);}
  else if(t==q.z){ // shelves with bottles
    c=vec3(.30,.27,.23);float y=p.y+8.,r=floor(y/11.),fy=mod(y,11.);float k=floor(p.x/4.2),fx=mod(p.x,4.2)-2.1;float hh=5.+3.5*h2(vec2(k,r));
    if(p.y<30.){vec3 b=mix(vec3(.62,.50,.28),vec3(.24,.10,.04),h2(vec2(k,r+7.)));b=mix(b,vec3(.75,.76,.74),step(.6,h2(vec2(k+3.,r))));float s=bx(vec2(fx,fy-hh*.5-.6),vec2(1.5,hh*.5),.15)*step(.15,h2(vec2(k,r+2.)));
      c=mix(vec3(.13,.11,.09),b*(.6+.5*smoothstep(1.4,-.8,fx)),s);c=mix(c,vec3(.85,.83,.78),bx(vec2(fx,fy-hh*.45),vec2(1.45,.9),.1)*s*.9);c=mix(c,vec3(.55,.42,.28),step(fy,.7));}}
  else{ // side walls, cupboards
    c=vec3(.52,.53,.52);vec2 g=vec2(mod(p.z,22.)-11.,p.y-14.);float k=bx(g,vec2(10.6,10.),.15);c=mix(c*.75,vec3(.66,.67,.66),k);c=mix(c,vec3(.2),bx(g-vec2(8.6,-6.),vec2(.3,1.6),.1));if(d.x>0.){c*=.72;float o=bx(p.zy-vec2(26.,9.),vec2(11.,17.),.3);float m=bx(vec2(mod(p.z-15.,11.)-5.5,p.y-9.),vec2(5.1,16.4),.2);c=mix(c,mix(vec3(.5),vec3(5.4,5.7,6.),m),o);}else{c=mix(c,vec3(4.2,4.1,3.8),bx(p.zy-vec2(38.,6.),vec2(4.,20.),.3));}}
  if(p.y<0.&&d.y<0.&&t!=q.y)c=mix(c,vec3(.16,.165,.17),.75);
  O=vec4(c,1.);}`;
/* pieces shared by the two scenes */
const GL_SCENE = GL_COMMON + `
uniform int uZ;
#define ZERO min(uZ,0)
uniform vec2 uRes,uJ,uL;uniform vec3 uCam;uniform float uBack,uAp;uniform sampler2D uE;
const vec3 K=vec3(-.449,.725,-.522);const vec3 KC=vec3(1.75,1.70,1.60);
vec3 env(vec3 d,float l){vec3 c=textureLod(uE,vec2(atan(d.x,d.z)/6.28318+.5,asin(clamp(d.y,-1.,1.))/3.14159+.5),l).rgb;return c;}
vec3 amb(vec3 n){return mix(vec3(.30,.30,.31),vec3(.92,.95,1.),n.y*.5+.5);}
float fres(float c,float n1,float n2){float g=n2/n1;g=g*g-1.+c*c;if(g<=0.)return 1.;g=sqrt(g);float a=(g-c)/(g+c),b=(c*(g+c)-1.)/(c*(g-c)+1.);return .5*a*a*(1.+b*b);}
float rb(vec2 p,vec2 c,vec2 h,float r){vec2 q=abs(p-c)-h+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float smn(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
bool cyl(vec3 ro,vec3 rd,vec2 c,float r,float y0,float y1,out float a,out float b){vec2 o=ro.xz-c;float A=max(dot(rd.xz,rd.xz),1e-7),B=dot(o,rd.xz),D=B*B-A*(dot(o,o)-r*r);if(D<0.){a=1e5;b=-1.;return false;}D=sqrt(D);
  float u=(y0-ro.y)/rd.y,v=(y1-ro.y)/rd.y;a=max(max((-B-D)/A,min(u,v)),0.);b=min((-B+D)/A,max(u,v));if(b<=a){a=1e5;b=-1.;return false;}return true;}
vec3 slate(vec3 p){float l=length(p.xz);float n=ns(p.xz*85.),m=ns(p.xz*210.+7.);vec3 c=vec3(.040,.046,.053)*(.88+.16*ns(p.xz*2.3)+.10*n);c=mix(c,vec3(.15,.16,.17),smoothstep(.88,.96,m)*.45);c*=1.-.35*smoothstep(.8,.93,ns(p.xz*130.+31.));return c;}
vec3 benchLit(vec3 p,vec3 rd,float sh,float ao){vec3 c=slate(p)*(amb(vec3(0,1,0))*ao+KC*.725*sh);vec3 n=normalize(vec3(ns(p.xz*160.)-.5,24.,ns(p.xz*160.+9.)-.5));float f=.022+.45*pow(1.-max(-rd.y,0.),5.);c+=f*env(reflect(rd,n),4.2)*ao;return c;}
vec3 tone(vec3 x){return x;}
void camera(vec3 tg,out vec3 ro,out vec3 rd){vec2 uv=(gl_FragCoord.xy+uJ-.5*uRes)/min(uRes.x,uRes.y);ro=tg+uCam;vec3 f=normalize(-uCam),r=normalize(cross(f,vec3(0,1,0))),u=cross(r,f);rd=normalize(f+.80*(uv.x*r+uv.y*u));
  float fd=length(uCam)*.93;vec3 q=ro+rd*fd/dot(rd,f);ro+=(uL.x*r+uL.y*u)*uAp;rd=normalize(q-ro);if(abs(rd.y)<1e-4)rd.y=1e-4;}
`;
const FS_PLATE = GL_SCENE + `
uniform float uLid,uOp,uMat,uPx;uniform vec3 uBase;uniform sampler2D uC,uH;
const float A=.155,RA=.966,HM=.05;vec2 lc;float ly;
float sdB(vec3 p){vec2 q=vec2(length(p.xz),p.y);return smn(rb(q,vec2(0.,.016),vec2(1.,.013),.006),rb(q,vec2(.985,.152),vec2(.015,.149),.011),.012);}
float sdL(vec3 p){p.xz-=lc;vec2 q=vec2(length(p.xz),p.y-ly);float d=smn(rb(q,vec2(0.,.334),vec2(1.052,.012),.008),rb(q,vec2(1.037,.236),vec2(.014,.108),.009),.014);return smn(d,rb(q,vec2(.93,.349),vec2(.013,.011),.007),.008);}
float map(vec3 p){return min(sdB(p),sdL(p));}
vec3 nrm(vec3 p){vec3 n=vec3(0.);for(int i=ZERO;i<4;i++){vec3 e=.5773*(2.*vec3(float(((i+3)>>1)&1),float((i>>1)&1),float(i&1))-1.);n+=e*map(p+e*.0011);}return normalize(n);}
float hgt(vec2 x,float l){float r=length(x);return textureLod(uH,x/RA*.5+.5,l).r+.026*exp(-max(RA-r,0.)/.013);}
vec3 lightBox(vec3 p){return vec3(2.05,2.02,1.95)*(1.-.10*length(p.xz));}
vec3 bench(vec3 p,vec3 rd){
  vec2 s=-K.xz/K.y;float l=length(p.xz),l1=length(p.xz-s*.13),l2=length(p.xz-s*.27);
  float sh=1.-.86*smoothstep(1.05,.90,l1);sh*=1.-.30*smoothstep(1.10,1.0,l2)*(1.-uLid);
  float side=smoothstep(-.1,.8,dot(normalize(p.xz),normalize(s)));sh+=side*(.75*exp(-abs(l2-1.10)*34.)+.35*exp(-abs(l2-1.0)*60.));
  float ao=1.-.62*exp(-max(l-1.,0.)*7.);
  if(uLid>.01){float h=max(ly+.33,.05),L=length(p.xz-lc-s*h),w=.03+h*.12;sh*=1.-.22*smoothstep(1.05+w,1.05-w,L);sh*=1.-.35*exp(-abs(L-1.04)/w)*.8;sh+=.5*exp(-abs(L-.93)/(w*.8))*.5;ao*=1.-.35*exp(-max(length(p.xz-lc)-1.05,0.)*9.)*exp(-ly*8.);}
  vec3 c=benchLit(p,rd,sh,ao);c+=uBase*uBase*.10*(1.-uOp*.5)*smoothstep(1.35,.95,l1)*step(1.,l);
  vec3 r=reflect(rd,vec3(0,1,0));float a,b;if(cyl(p,r,vec2(0.),1.,.0,.3,a,b))c=mix(c,uBase*uBase*.25,.10*exp(-a*2.));
  return mix(c,lightBox(p),uBack);}
vec3 sideCol(vec3 p,vec3 rd){float y=clamp(p.y/A,0.,1.);vec3 c=uBase;vec3 n=normalize(vec3(p.x,0.,p.z));vec3 a=c*(amb(n)*.62+KC*max(dot(n,K),0.)*.5)*(.55+.55*y*y);a+=c*c*.5*(1.-uOp);return mix(a,pow(c,vec3(1.1))*1.9*(1.-.35*uOp),uBack);}
vec3 agar(vec3 p,vec3 rd,float dist){
  float l=clamp(log2(dist*uPx*1060./max(-rd.y,.25)*.7),0.,6.);vec2 u=p.xz/RA*.5+.5;vec3 c=textureLod(uC,u,l).rgb;float m=textureLod(uH,u,l).g,g=max(m,0.),cl=max(-m,0.);
  float e=max(1.3,exp2(l))/1060.;vec2 d=vec2(hgt(p.xz+vec2(e,0),l)-hgt(p.xz-vec2(e,0),l),hgt(p.xz+vec2(0,e),l)-hgt(p.xz-vec2(0,e),l))/(2.*e);
  d+=vec2(sin(p.x*4.1+p.z*2.3),sin(p.z*3.7-p.x*1.9+2.))*.0035*(1.-g)+(vec2(ns(p.xz*240.),ns(p.xz*240.+5.))-.5)*mix(.002,.12*uMat,g);
  vec3 n=normalize(vec3(-d.x,1.,-d.y));
  float sh=1.,h0=p.y;for(int i=1;i<=9;i++){float s=float(i*i)*.0011+.0012;vec3 q=p+K*s;if(length(q.xz)>RA)break;sh=min(sh,1.-smoothstep(0.,.0045+s*.10,A+hgt(q.xz,l)-q.y));}
  vec3 sn=normalize(mix(n,vec3(0,1,0),mix(.55,.12,g)));float df=max(dot(sn,K),0.);
  float occ=1.-.35*smoothstep(.0,.03,hgt(p.xz,l+3.5)-hgt(p.xz,l))*(1.-g*.5);float r=length(p.xz);
  vec3 lit=amb(sn)*occ*.82+KC*df*mix(sh,1.,.22*(1.-g));vec3 a=c*lit*.56;
  a+=c*c*(1.-abs(dot(n,-rd)))*.28*g*sh; // light leaking through the thin rim of a colony
  float op=mix(mix(uOp,uOp*.94,cl),1.,g);vec3 pn=vec3(0,1,0);vec3 bg=slate(p-rd*(A/rd.y))*1.35;float len=.125/max(-rd.y,.3);a=mix(bg*pow(c,vec3(.55+len*3.)),a,op);
  a*=1.-.30*smoothstep(.90,.966,r);a+=c*.10*exp(-max(RA-r,0.)/.012);
  vec3 rf=reflect(rd,n);rf.y=abs(rf.y);float F=mix(.022,.034,g);F+=(1.-F)*pow(1.-max(dot(-rd,n),0.),5.)*.85;
  vec3 sp=env(rf,mix(1.6,mix(1.,5.,uMat),g));sp*=mix(.62,1.,g);a=mix(a,sp,F*mix(1.,.62,uMat*g)*mix(.45,1.,sh));float hk=max(dot(rf,K),0.);a+=KC*sh*g*mix(1.6*pow(hk,260.)+.05*pow(hk,18.),.035*pow(hk,7.),smoothstep(.2,.7,uMat));
  vec3 t=pow(c,vec3(1.15))*2.3*mix(.98,.40,uOp);t=mix(t,t*vec3(1.75,1.6,1.4)+.06,cl);t*=mix(vec3(1.),vec3(.44,.36,.29),g*(.75+.25*n.y));t+=sp*F*.25;
  return mix(a,t,uBack);}
/* the growth is a real relief: walk along the ray until it meets a dome */
bool relief(vec3 ro,vec3 rd,float lim,out float th){
  float a,b;if(!cyl(ro,rd,vec2(0.),RA,A-.002,A+HM,a,b)||a>lim)return false;if(rd.y>0.&&ro.y>A+HM)return false;
  float st=(b-a)/30.,t=a,pv=a;for(int i=0;i<31;i++){vec3 p=ro+rd*t;if(p.y<A+hgt(p.xz,0.)){float lo=pv,hi=t;for(int k=0;k<6;k++){float m=.5*(lo+hi);vec3 q=ro+rd*m;if(q.y<A+hgt(q.xz,0.))hi=m;else lo=m;}th=hi;return true;}pv=t;t+=st;}
  return false;}
void main(){
  lc=mix(vec2(0.),vec2(1.42,-1.62),smoothstep(0.,1.,uLid));ly=sin(3.1416*uLid)*.85-.127*uLid;
  vec3 ro,rd;camera(vec3(0.,.1,0.),ro,rd);vec3 C=vec3(0.),T=vec3(1.);bool in_=false;float dist=0.;bool done=false;
  for(int i=0;i<12;i++){
    float a,b,a2,b2;cyl(ro,rd,vec2(0.),1.004,-.001,.306,a,b);cyl(ro,rd,lc,1.058,ly+.12,ly+.366,a2,b2);
    float t=min(a,a2),e=max(b,b2);bool hit=false;
    if(e>0.)for(int k=0;k<52;k++){if(t>e)break;float d=abs(map(ro+rd*t));if(d<.0005){hit=true;break;}t+=max(d*.96,.0007);if(t>b&&t<a2&&a2<1e4)t=a2;if(t>b2&&t<a&&a<1e4)t=a;}
    float tg=hit?t:1e5,to;
    if(!in_){
      if(relief(ro,rd,tg,to)&&to<tg){C+=T*agar(ro+rd*to,rd,dist+to);done=true;break;}
      if(!hit){ if(rd.y<0.){float tb=-ro.y/rd.y;vec3 p=ro+rd*tb;float l=length(p.xz);vec3 c=bench(p,rd);c=mix(c,env(normalize(vec3(rd.x,.02,rd.z)),4.),smoothstep(7.,17.,l)*(1.-uBack));C+=T*c;}else C+=T*mix(env(rd,3.4),vec3(1.6),uBack*.8);done=true;break;}
    }
    if(!hit){C+=T*bench(ro,rd);done=true;break;}
    vec3 p=ro+rd*t;dist+=t;float r=length(p.xz);
    vec3 n=nrm(p);if(dot(n,rd)>0.)n=-n;
    if(in_&&r<.9715&&p.y>.02&&p.y<A+.02&&sdB(p)<.002){C+=T*sideCol(p,rd);done=true;break;} // agar touching the wall
    vec2 q=p.xz-lc;float lr=length(q);
    if(abs(n.y)>.9&&p.y-ly>.3){ n=normalize(n+vec3(sin(q.x*3.1+q.y*1.7),0.,sin(q.y*2.7-q.x*1.3+1.))*.0035);}
    float n1=in_?1.55:1.,n2=in_?1.:1.55,cs=max(dot(-rd,n),0.),F=fres(cs,n1,n2);
    if(F<1.){vec3 rf=reflect(rd,n);if(!in_){vec3 ev=env(rf,.4);if(rf.y<0.)ev=mix(slate(p)*1.1,ev,.3);C+=T*F*ev*mix(1.,.35,uBack);}else C+=T*F*.35*env(rf,2.)*mix(1.,.35,uBack);T*=1.-F;rd=normalize(refract(rd,n,n1/n2));if(!in_)T*=vec3(.985,.99,.992);in_=!in_;ro=p-n*.0016;}
    else{rd=reflect(rd,n);ro=p+n*.0016;}
    if(abs(rd.y)<1e-4)rd.y=1e-4;
    if(max(T.x,max(T.y,T.z))<.02){done=true;break;}
  }
  if(!done)C+=T*mix(env(rd,3.),vec3(1.2),uBack)*.6;
  O=vec4(min(C,vec3(24.)),1.);}`;
const FS_OUT = `#version 300 es
precision highp float;uniform sampler2D uT;uniform vec2 uRes;uniform float uBack;out vec4 O;
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){vec2 u=gl_FragCoord.xy/uRes;vec3 c=texture(uT,u).rgb*.80;vec2 v=u-.5;c*=1.-.55*dot(v,v)*(1.-uBack);
  c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);c=clamp(c,0.,1.);c=mix(12.92*c,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));O=vec4(c+(h2(gl_FragCoord.xy)-.5)/255.,1.);}`;

let GL3 = null; // one canvas and one context, moved between stations
function gl3() {
  if (GL3) return GL3.bad ? null : GL3;
  const cv = document.createElement('canvas'), gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl || !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))) { GL3 = { bad: 1 }; return null; }
  gl.getExtension('OES_texture_float_linear');
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const progs = {}, wait = {}, par = gl.getExtension('KHR_parallel_shader_compile');
  const srcOf = k => { if (k === 'env') return FS_ENV; if (k === 'out') return FS_OUT; return FS_PLATE; };
  const begin = k => {
    if (progs[k] || wait[k]) return;
    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; }, p = gl.createProgram(), f = sh(gl.FRAGMENT_SHADER, srcOf(k));
    gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, f); gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); wait[k] = { p, f };
  };
  const ready = k => { begin(k); return !!progs[k] || !par || gl.getProgramParameter(wait[k].p, par.COMPLETION_STATUS_KHR); };
  const prog = k => {
    if (progs[k]) return progs[k]; begin(k); const { p, f } = wait[k];
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.warn(k, gl.getShaderInfoLog(f), gl.getProgramInfoLog(p)); return null; }
    const U = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const u = gl.getActiveUniform(p, i).name; U[u] = gl.getUniformLocation(p, u); }
    return progs[k] = { p, U };
  };
  const tex = (unit, min, mag = gl.LINEAR, wrap = gl.CLAMP_TO_EDGE) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, mag); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
  const tC = tex(0, gl.LINEAR_MIPMAP_LINEAR), tH = tex(1, gl.LINEAR_MIPMAP_LINEAR), tE = tex(2, gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR, gl.REPEAT), tA = tex(3, gl.LINEAR), fb = gl.createFramebuffer();
  const into = t => { gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); };
  const G = { cv, gl, prog, begin, ready, into, tC, tH, tA, aw: 0, ah: 0, key: null };
  G.size = (w, h) => { if (G.aw === w && G.ah === h) return; G.aw = w; G.ah = h; gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, tA); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null); };
  const e = prog('env'); if (!e || !prog('out')) { GL3 = { bad: 1 }; return null; }
  gl.activeTexture(gl.TEXTURE2); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, 1024, 512, 0, gl.RGBA, gl.HALF_FLOAT, null); into(tE);
  if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { GL3 = { bad: 1 }; return null; }
  gl.viewport(0, 0, 1024, 512); gl.useProgram(e.p); gl.uniform2f(e.U.uRes, 1024, 512); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.generateMipmap(gl.TEXTURE_2D);
  cv.addEventListener('webglcontextlost', x => { x.preventDefault(); GL3 = null; });
  return GL3 = G;
}
const lin3 = c => c.map(x => { x /= 255; return x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; });
const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = i / b | 0; } return r; };
/* Plates are painted in the background so the page never freezes; the result of the last few is kept. */
const PAINT = new Map(); let PW = null;
const plateN = () => Math.min(innerWidth, innerHeight) < 700 || (navigator.deviceMemory || 8) < 4 ? 1536 : 2048;
function plateWorker() {
  if (PW) return PW; const src = `const rnd3=${rnd3},mkNZ=${mkNZ},NZ=mkNZ(),sst=${sst};${nz}\n${relief}\n${plateMap}\nconst F={${Object.keys(PLATES).filter(k => PLATES[k][4]).map(k => `${k}:${PLATES[k][4]}`).join(',')}};onmessage=e=>{const {key,N,base,seed,px,H}=e.data;if(px){const hm=relief(px,N,H);postMessage({key,hm},[hm.buffer]);return}const p=plateMap(N,base,seed);if(F[key])F[key](p);postMessage({key,col:p.col,hm:p.hm},[p.col.buffer,p.hm.buffer])}`;
  const w = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' }))); PW = { w, wait: {} };
  w.onmessage = e => { const f = PW.wait[e.data.key]; delete PW.wait[e.data.key]; if (f) f[0](e.data); }; w.onerror = () => { const all = Object.values(PW.wait); PW.wait = {}; PW.dead = 1; all.forEach(f => f[1]()); };
  return PW;
}
/* photo plates: red is height, green growth, blue cleared agar. Smoothing takes the 8-bit steps out of the slopes */
function relief(px, N, H) {
  const n = N * N, hm = new Float32Array(n * 2), a = new Float32Array(n), b = new Float32Array(n), r = N > 1800 ? 2 : 1, w = 1 / (2 * r + 1); for (let i = 0; i < n; i++) a[i] = px[i * 4];
  for (let t = 0; t < 2; t++) for (const [p, q, st, ln] of [[a, b, 1, N], [b, a, N, 1]]) for (let l = 0; l < N; l++) { const o = l * ln; let v = p[o] * (r + 1); for (let k = 0; k < r; k++) v += p[o + k * st]; for (let k = 0; k < N; k++) { v += p[o + Math.min(N - 1, k + r) * st] - (k ? p[o + Math.max(0, k - r - 1) * st] : p[o]); q[o + k * st] = v * w; } }
  for (let i = 0; i < n; i++) { const g = px[i * 4 + 1] / 255, c = px[i * 4 + 2] / 255; hm[i * 2] = a[i] / 160 * H; hm[i * 2 + 1] = g > .12 ? g : -c; }
  return hm;
}
const photoPx = async (src, N) => { const i = new Image(); i.src = src; await i.decode(); const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, N, N); const d = g.getImageData(0, 0, N, N).data; c.width = c.height = 0; return d; };
function paintPlate(key) {
  if (PAINT.has(key)) return PAINT.get(key);
  const [base, , , seed, paint, H] = PLATES[key], N = plateN();
  const send = (m, move) => new Promise((ok, no) => { try { const P = plateWorker(); if (P.dead) return no(); P.wait[key] = [ok, no]; P.w.postMessage(Object.assign({ key, N, base, seed }, m), move); } catch (x) { no(); } });
  const job = H ? Promise.all([photoPx(`img/3d/${key}.webp`, N), photoPx(`img/3d/${key}_h.webp`, N)]).then(([col, px]) => send({ px, H }).catch(() => ({ hm: relief(px, N, H) })).then(m => ({ N, s: N / 2048, col, hm: m.hm, over: [] })))
    : send({}).catch(() => { const p = plateMap(N, base, seed); if (paint) paint(p); return { col: p.col, hm: p.hm }; }).then(m => { const p = plateMap(N, base, seed, 1); if (paint) paint(p); return { N, s: p.s, col: m.col, hm: m.hm, over: p.over }; });
  job.catch(() => PAINT.delete(key)); // no signal: try again next time
  PAINT.set(key, job); while (PAINT.size > 2) PAINT.delete(PAINT.keys().next().value);
  return job;
}
function loadPlate(G, p) {
  const { gl } = G, N = p.N, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'); g.putImageData(new ImageData(p.col, N, N), 0, 0); g.scale(p.s, p.s); p.over.forEach(f => f(g));
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, G.tC); gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, G.tH); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG16F, N, N, 0, gl.RG, gl.FLOAT, p.hm); gl.generateMipmap(gl.TEXTURE_2D);
  c.width = c.height = 0;
}
/* mount a specimen in `box`; returns controls, or null when the device can't draw it */
function specimen(box, key) {
  const G = gl3(); if (!G) return null;
  const { cv, gl } = G, out = G.prog('out'), pk = 'plate'; let pr = null, U, map = null;
  const setup = () => {
    pr = G.prog(pk); if (!pr) return false; U = pr.U; gl.useProgram(pr.p); gl.uniform1i(U.uE, 2);
    const P = PLATES[key]; if (G.key !== key) { while (gl.getError()) { if (gl.isContextLost()) return false; } loadPlate(G, map); G.key = key; if (gl.getError()) { G.key = null; return false; } } // if the card refuses the picture, show the real photo, never the previous plate
      gl.uniform1i(U.uC, 0); gl.uniform1i(U.uH, 1); gl.uniform3fv(U.uBase, lin3(P[0])); gl.uniform1f(U.uOp, P[1]); gl.uniform1f(U.uMat, P[2]);
    return true;
  };
  const lim = { p: [.16, 1.54], d: [.95, 4.8] };
  const home = { y: PLATES[key][5] ? 0 : .5, // photo plates open the same way round as the picture
    p: .98, d: 2.62 };
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const now3 = Object.assign({ lid: 0, back: 0 }, home, calm ? {} : { y: home.y - .7, p: home.p + .22, d: home.d + .6 }), to = Object.assign({ lid: 0, back: 0 }, home);
  let raf = 0, dead = false, n = 0, last = 0, slow = 16, sc = G.sc || .7; const MAX = 56;
  const draw = still => {
    const w = Math.max(1, Math.round(box.clientWidth * Math.min(2, devicePixelRatio || 1))), h = Math.max(1, Math.round(w * box.clientHeight / Math.max(1, box.clientWidth)));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; n = 0; }
    const q = still ? 1 : sc, W = Math.max(1, Math.round(w * q)), H = Math.max(1, Math.round(h * q)); if (G.aw !== W || G.ah !== H) n = 0;
    G.size(W, H); G.into(G.tA); gl.viewport(0, 0, W, H); gl.useProgram(pr.p);
    const i = n % MAX, a = 6.283 * halton(i, 5), r = Math.sqrt(halton(i, 7));
    gl.uniform2f(U.uRes, W, H); gl.uniform2f(U.uJ, i ? halton(i, 2) - .5 : 0, i ? halton(i, 3) - .5 : 0); gl.uniform2f(U.uL, i ? r * Math.cos(a) : 0, i ? r * Math.sin(a) : 0); gl.uniform1f(U.uAp, .0075 * now3.d);
    gl.uniform3f(U.uCam, now3.d * Math.cos(now3.p) * Math.sin(now3.y), now3.d * Math.sin(now3.p), now3.d * Math.cos(now3.p) * Math.cos(now3.y)); gl.uniform1f(U.uBack, now3.back);
    gl.uniform1f(U.uLid, now3.lid); gl.uniform1f(U.uPx, .8 / Math.min(W, H));
    if (n) { gl.enable(gl.BLEND); gl.blendColor(0, 0, 0, 1 / (n + 1)); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA); } gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND); n++;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); gl.useProgram(out.p); gl.activeTexture(gl.TEXTURE3); gl.uniform1i(out.U.uT, 3); gl.uniform2f(out.U.uRes, w, h); gl.uniform1f(out.U.uBack, now3.back); gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  /* moving: one quick picture at a size the device can keep up with; still: keep adding samples */
  const tick = t => {
    raf = 0; if (dead || !pr) return; let mv = 0; for (const k in to) { const e = to[k] - now3[k]; if (Math.abs(e) > .0012) { now3[k] += calm ? e : e * (k === 'lid' ? .085 : .17); mv = 1; } else if (e) { now3[k] = to[k]; mv = 1; } }
    if (mv) { if (last && t - last < 400) { slow = slow * .8 + (t - last) * .2; if (slow > 42 && sc > .5) { sc *= .88; slow = 30; } else if (slow < 20 && sc < 1) sc = Math.min(1, sc * 1.03); G.sc = sc; } last = t; n = 0; } else last = 0;
    draw(!mv); if (mv || n < MAX) raf = requestAnimationFrame(tick);
  };
  const kick = () => { n = 0; if (!raf && !dead && pr) raf = requestAnimationFrame(tick); };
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
  cv.style.opacity = 0; box.prepend(cv); const ro = new ResizeObserver(kick); ro.observe(box);
  const V = { move, to, home, done: () => n >= MAX, shot: k => { cancelAnimationFrame(raf); raf = 0; Object.assign(now3, to); n = 0; for (let i = 0; i < (k || MAX); i++) draw(true); return cv; }, fail: null, zoom: k => move({ d: to.d * k }), lid: on => move({ lid: on ? 1 : 0 }), back: on => move(on ? { back: 1, p: 1.5, d: 2.6 } : { back: 0, p: home.p, d: home.d }), reset: () => move(Object.assign({}, home)), off: () => { dead = true; cancelAnimationFrame(raf); ro.disconnect(); cv.remove(); box.classList.remove('wait'); } };
  if (G.key !== key) paintPlate(key).then(m => { map = m; }, () => { if (!dead && V.fail) V.fail(); });
  G.begin(pk); box.classList.add('wait'); const start = () => { if (dead) return; if (!G.ready(pk) || (!map && G.key !== key)) { setTimeout(start, 40); return; } box.classList.remove('wait'); if (!setup()) { if (V.fail) V.fail(); return; } cv.style.opacity = 1; kick(); }; setTimeout(start, 40); // let the page appear first
  return V;
}
