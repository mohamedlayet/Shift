/* Not part of the site: a small path tracer that draws the microscope pictures in img/mic/.
   Run it in any WebGL2 page: await micBake(opts) returns a canvas. micMeta gives where the eyepiece lands in the picture. */
const MIC_MAP = `
float bx(vec3 p, vec3 b, float r){ vec3 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.) - r; }
float cy(vec3 p, float r, float h, float e){ vec2 d = abs(vec2(length(p.xz), p.y)) - vec2(r, h) + e; return min(max(d.x, d.y), 0.) + length(max(d, 0.)) - e; }
float cz(vec2 q, float r, float t, float h, float e){ vec2 d = abs(q - vec2(0., t)) - vec2(r, h) + e; return min(max(d.x, d.y), 0.) + length(max(d, 0.)) - e; }
float sm(float a, float b, float k){ float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
const vec3 D = vec3(0., .622, .783);
vec3 tube(vec3 p){ return vec3(p.x, dot(p, D), dot(p, vec3(0., -.783, .622))); }
int M; void u(inout float d, float e, int m){ if (e < d) { d = e; M = m; } }
void obj(inout float d, vec3 q, vec3 a, float L, int ring){ float t = dot(q, a), r = length(q - a * t); vec2 v = vec2(r, t);
  if (length(v - vec2(0., .28)) - .4 > d) return;
  u(d, cz(v, .094, .11, .05, .008), 3); u(d, cz(v, .082, .15 + L * .3, L * .3, .012), 4); u(d, cz(v, .0835, .15 + L * .46, .012, .003), ring); u(d, cz(v, .0835, .15 + L * .2, .004, .001), 2); u(d, sm(cz(v, .062, .15 + L * .72, L * .14, .012), cz(v, .04, .15 + L * .9, L * .1, .008), .03), 3); }
float map(vec3 p){
  vec3 s = vec3(abs(p.x), p.yz); float d = 1e3, e; M = 1;
  // base: low, tapered, with a dark foot and a front panel
  vec3 b = p - vec3(0., .15, -.02); float tp = .6 - .05 * p.z - .1 * p.y; e = bx(b, vec3(tp, .105, .92), .09); e = sm(e, bx(p - vec3(0., .3, -.62), vec3(.3, .16, .3), .13), .24);
  e = sm(e, bx(p - vec3(0., 1.05, -.78 + .06 * sin(p.y * 1.6)), vec3(.155 + .03 * smoothstep(1., 0., p.y), 1., .165), .1), .2); e = sm(e, bx(p - vec3(0., 2.03, -.34), vec3(.185, .15, .56), .11), .24);
  e = max(e, -(abs(length(vec2(p.y - 1.42, 0.))) - .0035 + 1e3 * step(p.z, -2.))); u(d, e, 1);
  u(d, bx(p - vec3(0., .035, -.02), vec3(.575, .03, .9), .02), 2);
  u(d, bx(p - vec3(0., 1.12, -.618), vec3(.085, .56, .02), .015), 2); // dark spine
  // head: a graphite wedge with a pearl cap
  vec3 h = tube(p - vec3(0., 2.24, .14)); e = sm(cy(p - vec3(0., 2.17, .1), .25, .06, .02), bx(h - vec3(0., .1, .01), vec3(.3, .17, .15), .08), .12); u(d, e, 1);
  u(d, cy(p - vec3(0., 2.09, .1), .262, .018, .006), 5); u(d, cy(p - vec3(0., 2.03, .1), .235, .05, .01), 2);
  // eyepieces
  vec3 q = tube(s - vec3(.17, 2.32, .23)); if (length(q - vec3(0., .5, 0.)) < .75) { vec2 v = vec2(length(q.xz), q.y); float kn = .0022 * cos(atan(q.x, q.z) * 44.);
    u(d, cz(v, .108, .16, .2, .015), 1); u(d, cz(v, .098, .43, .1, .006), 3); u(d, cz(v, .113 + kn, .475, .036, .008), 2); u(d, cz(v, .1145, .53, .008, .003), 5);
    float c = cz(v, .118 + .012 * smoothstep(.62, .8, v.y), .69, .15, .028); c = max(c, -cz(v, .088, .86, .1, .02)); u(d, c, 6); u(d, cz(v, .092, .765, .006, .002), 9); u(d, max(cz(v, .094, .782, .008, .003), -(v.x - .08)), 3); } else u(d, length(q - vec3(0., .5, 0.)) - .6, 6);
  // stage with its slide holder and the hanging drive
  u(d, bx(p - vec3(0., 1.06, .1), vec3(.64, .028, .47), .022), 2); u(d, bx(p - vec3(0., 1.022, .1), vec3(.6, .016, .43), .01), 3); u(d, bx(p - vec3(0., .95, -.36), vec3(.14, .12, .3), .04), 2);
  u(d, bx(p - vec3(0., 1.098, -.12), vec3(.56, .012, .035), .006), 3); u(d, bx(s - vec3(.47, 1.1, .05), vec3(.022, .012, .17), .008), 3); u(d, cy(vec3(p.x + .3, p.y - 1.105, p.z + .12), .035, .02, .006), 5);
  { vec3 g = p - vec3(.5, .84, -.08); vec2 v = vec2(length(g.xz), g.y); float kn = .003 * cos(atan(g.x, g.z) * 30.); u(d, cz(v, .03, .1, .14, .005), 3); u(d, cz(v, .062 + kn, -.02, .045, .01), 2); u(d, cz(v, .046 + kn, -.13, .05, .01), 3); }
  u(d, bx(p - vec3(.0, 1.094, .1), vec3(.44, .008, .135), .003), 10);
  // condenser and lamp
  { vec3 g = p - vec3(0., .87, .1); vec2 v = vec2(length(g.xz), g.y); float kn = .002 * cos(atan(g.x, g.z) * 50.); u(d, cz(v, .13, .1, .07, .015), 3); u(d, cz(v, .175 + kn, .0, .05, .012), 2); u(d, cz(v, .15, -.075, .03, .01), 3); u(d, bx(g - vec3(.19, -.075, .09), vec3(.06, .008, .012), .006), 5); }
  { vec3 g = p - vec3(0., .3, .1); vec2 v = vec2(length(g.xz), g.y); float kn = .0025 * cos(atan(g.x, g.z) * 60.); u(d, cz(v, .235, -.03, .04, .02), 2); u(d, cz(v, .205 + kn, .03, .05, .012), 3); u(d, max(cz(v, .185, .085, .02, .008), -(v.x - .15)), 2); u(d, cz(v, .155, .078, .01, .004), 8); }
  // coarse and fine knobs
  { vec3 k = vec3(s.y - .64, s.x, s.z + .76); vec2 v = vec2(length(k.xz), k.y); float a = atan(k.x, k.z); u(d, cz(v, .19 + .004 * cos(a * 40.), .245, .06, .014), 2); u(d, cz(v, .175, .312, .01, .004), 5); u(d, cz(v, .1 + .003 * cos(a * 28.), .37, .055, .012), 3); u(d, cz(v, .07, .428, .008, .004), 2); }
  // nosepiece and lenses
  vec3 n = p - vec3(0., 1.84, .1); if (length(n) < .85) { vec3 a = vec3(0., -.906, -.423); float t = dot(n, a); vec3 w = n - a * t; vec2 v = vec2(length(w), t); float kn = .003 * cos(atan(w.x, dot(w, vec3(0., -.423, .906))) * 60.);
    u(d, cz(v, .262 + kn, -.02, .035, .01), 2); u(d, sm(cz(v, .235, .05, .04, .02), length(n - a * -.02) - .19, .06), 3);
    vec3 m = vec3(abs(n.x), n.yz); obj(d, n, vec3(0., -1., 0.), .42, 7); obj(d, m, vec3(.423, -.821, -.383), .3, p.x > 0. ? 11 : 12); obj(d, n, vec3(0., -.642, -.766), .22, 5); } else u(d, length(n) - .7, 3);
  u(d, bx(p - vec3(.33, .155, .895 - .0), vec3(.03, .012, .012), .008), 13); // power light
  return d; }`;
const MIC_PT = `#version 300 es
precision highp float; precision highp int; uniform vec2 R; uniform vec3 O, T, crop; uniform float F; uniform int S, Z; uniform sampler2D txt; out vec4 o;
${MIC_MAP}
uint sd; float rn(){ sd = sd * 747796405u + 2891336453u; uint w = ((sd >> ((sd >> 28u) + 4u)) ^ sd) * 277803737u; w = (w >> 22u) ^ w; return float(w) / 4294967296.; }
vec3 nrm(vec3 p){ vec3 n = vec3(0.); for (int i = Z; i < 4; i++) { vec3 e = 2. * vec3(float(((i + 3) >> 1) & 1), float((i >> 1) & 1), float(i & 1)) - 1.; n += e * map(p + .0009 * e); } return normalize(n); }
float box(vec3 d, vec3 c, vec3 a, float w, float h){ vec3 n = normalize(c), r = normalize(a), t = cross(n, r); float k = dot(d, n); if (k < .05) return 0.; vec2 q = vec2(dot(d, r), dot(d, t)) / k; vec2 e = smoothstep(vec2(w, h), vec2(w, h) * .82, abs(q)); return e.x * e.y; }
vec3 env(vec3 d){ vec3 c = mix(vec3(.018, .02, .028), vec3(.06, .066, .085), smoothstep(-.2, 1., d.y));
  c += vec3(1., .965, .92) * 5.2 * box(d, vec3(.95, .85, .75), vec3(-.6, 0., .8), .55, .42); // key
  c += vec3(.62, .76, 1.) * 5.5 * box(d, vec3(-1., .35, -.65), vec3(-.5, 0., .8), .3, .95); // cool rim
  c += vec3(1., .30, .36) * 3.2 * box(d, vec3(.75, .12, -1.), vec3(.8, 0., .6), .3, .6); // crimson kick
  c += vec3(.9, .95, 1.) * 2.4 * box(d, vec3(-.55, .5, 1.), vec3(.9, 0., .5), .5, .6); return c; }
vec3 back(vec2 g){ float r = length(g - vec2(.03, .06)); return 2.3 * mix(vec3(.12, .118, .14), vec3(.014, .013, .02), smoothstep(.05, .85, r)); }
vec3 hemi(vec3 n){ float a = 6.2832 * rn(), z = 2. * rn() - 1.; return normalize(n + sqrt(max(0., 1. - z * z)) * vec3(cos(a), sin(a), 0.) + vec3(0., 0., z)); }
vec3 sph(){ float a = 6.2832 * rn(), z = 2. * rn() - 1.; return sqrt(1. - z * z) * vec3(cos(a), sin(a), 0.) + vec3(0., 0., z); }
void main(){ ivec2 ip = ivec2(gl_FragCoord.xy); sd = uint(ip.x) * 1973u + uint(ip.y) * 9277u + uint(S) * 26699u + 1u; rn(); rn();
  vec3 w = normalize(T - O), uu = normalize(cross(w, vec3(0., 1., 0.))), v = cross(uu, w); vec2 g = (gl_FragCoord.xy + vec2(rn(), rn()) - .5 - R * .5) / R.y * crop.z + crop.xy;
  vec3 ro = O, rd = normalize(g.x * uu + g.y * v + F * w), th = vec3(1.), L = vec3(0.);
  for (int bo = Z; bo < 5; bo++) {
    vec3 iv = 1. / rd, a = (vec3(-.82, 0., -1.12) - ro) * iv, b = (vec3(.82, 3.16, 1.18) - ro) * iv, lo = min(a, b), hi = max(a, b); float n = max(max(lo.x, lo.y), max(lo.z, 0.)), f = min(hi.x, min(hi.y, hi.z)), t = n; bool hit = false; int m = 0;
    if (n < f) for (int i = Z; i < 150; i++) { float h = map(ro + rd * t); if (h < .0004 * (1. + t)) { hit = true; m = M; break; } t += h * .85; if (t > f) break; }
    float tg = rd.y < 0. ? -ro.y / rd.y : 1e9; bool gr = !hit && tg < 1e8 && tg > .0005; if (!hit && !gr) { L += th * (bo == 0 ? back(g) : min(env(rd), vec3(6.))); break; }
    vec3 p = ro + rd * (hit ? t : tg), N = hit ? nrm(p) : vec3(0., 1., 0.); if (dot(N, rd) > 0.) N = -N; vec3 al = vec3(.8), em = vec3(0.); float ro2 = .3, k0 = .04; bool me = false;
    if (gr) { al = vec3(.03, .029, .036); ro2 = .34; k0 = .035; float r = length(p.xz); if (bo == 0) { float q = smoothstep(1.6, 5.5, r); if (rn() < q) { L += th * back(g); break; } } }
    else if (m == 1) { al = vec3(.70, .70, .70); ro2 = .14; k0 = .045; vec2 q = vec2(-(p.z + .32) / .5, (p.y - 2.045) / .16); if (abs(N.x) > .9 && abs(q.x) < .5 && abs(q.y) < .5) { if (p.x < 0.) q.x = -q.x; float k = texture(txt, q + .5).r; al = mix(al, vec3(.62, .02, .06), k); } }
    else if (m == 2) { al = vec3(.022, .022, .025); ro2 = .32; } else if (m == 3) { me = true; al = vec3(.84, .84, .86); ro2 = .13; } else if (m == 4) { me = true; al = vec3(.72, .73, .76); ro2 = .26; }
    else if (m == 5) { me = true; al = vec3(.78, .045, .10); ro2 = .2; } else if (m == 6) { al = vec3(.014); ro2 = .55; k0 = .03; } else if (m == 7) { al = vec3(.9, .55, .03); } else if (m == 11) { al = vec3(.03, .22, .8); } else if (m == 12) { al = vec3(.05, .5, .2); }
    else if (m == 8) { L += th * vec3(1., .80, .52) * (bo == 0 ? 7. : 11.); break; } else if (m == 13) { L += th * vec3(.6, 4., 1.2); break; } else if (m == 9) { vec3 r = reflect(rd, N); float fr = .05 + .95 * pow(1. - abs(dot(N, rd)), 5.); L += th * (vec3(.98, .60, .86) * 2.1 + min(env(r), vec3(5.)) * fr); break; }
    else if (m == 10) { al = vec3(.42, .47, .5); ro2 = .03; k0 = .09; vec2 q = p.xz - vec2(0., .1); float e = length(q * vec2(1., 1.35)) + .012 * sin(q.x * 70.) * sin(q.y * 60.); if (N.y > .5) { if (p.x < -.29) al = vec3(.86); float ti = smoothstep(.092, .082, e); em = mix(vec3(1., .84, .6) * 5. * exp(-60. * dot(q, q)), vec3(.95, .33, .66) * 2.2, ti) * step(-.29, p.x); al = mix(al, vec3(.8, .25, .5), ti); } }
    L += th * em; float cs = max(dot(N, -rd), 0.), fr = k0 + (1. - k0) * pow(1. - cs, 5.); vec3 r = normalize(reflect(rd, N) + ro2 * ro2 * 1.6 * sph() * sqrt(rn())); if (dot(r, N) < 0.) r = reflect(rd, N);
    if (me) { th *= al + (1. - al) * pow(1. - cs, 5.); rd = r; } else { float pr = clamp(fr, .12, .9); if (rn() < pr) { th *= fr / pr; rd = r; } else { th *= al * (1. - fr) / (1. - pr); rd = hemi(N); } }
    ro = p + N * .0016; if (bo > 1) { float q = min(.95, max(th.x, max(th.y, th.z))); if (rn() > q) break; th /= q; } }
  o = vec4(min(L, vec3(14.)), 1.); }`;
const MIC_E = [.17, 2.32 + .622 * .773, .23 + .783 * .773], MIC_CAM = { yaw: .60, pit: .27, r: 7.4, F: 2.0, T: [0, 1.44, .02] };
const micCam = yaw => { const { pit, r, T } = MIC_CAM, O = [Math.sin(yaw) * Math.cos(pit) * r, T[1] + Math.sin(pit) * r, Math.cos(yaw) * Math.cos(pit) * r]; const sub = (a, b) => a.map((v, i) => v - b[i]), nz = a => { const l = Math.hypot(...a); return a.map(v => v / l); }, x = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; const w = nz(sub(T, O)), u = nz(x(w, [0, 1, 0])), v = x(u, w); return { O, pr: p => { const d = sub(p, O), z = dt(d, w); return [dt(d, u) / z * MIC_CAM.F, dt(d, v) / z * MIC_CAM.F]; } }; };
/* eyepiece centre and the picture of its right and up directions, in picture widths, y up, from the middle */
const micMeta = () => { const c = micCam(MIC_CAM.yaw), e = c.pr(MIC_E), r = .088, a = c.pr([MIC_E[0] + r, MIC_E[1], MIC_E[2]]), b = c.pr([MIC_E[0], MIC_E[1] + .783 * r, MIC_E[2] - .622 * r]); return { e, a: [a[0] - e[0], a[1] - e[1]], b: [b[0] - e[0], b[1] - e[1]] }; };
async function micBake({ n = 540, spp = 60, yaw = MIC_CAM.yaw, crop = [0, 0, 1] }) {
  let G = micBake.G; if (!G) { const cv = document.createElement('canvas'), gl = cv.getContext('webgl2', { preserveDrawingBuffer: true, alpha: false }); gl.getExtension('EXT_color_buffer_float');
    const V = '#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}', pg = f => { const p = gl.createProgram(); [[gl.VERTEX_SHADER, V], [gl.FRAGMENT_SHADER, f]].forEach(([t, s]) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); }); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p)); return p; };
    const P = pg(MIC_PT), Q = pg('#version 300 es\nprecision highp float;uniform sampler2D A;uniform float N;out vec4 o;void main(){vec3 c=texelFetch(A,ivec2(gl_FragCoord.xy),0).rgb/N*.40;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1.);}');
    const tc = document.createElement('canvas'); tc.width = 640; tc.height = 205; const g = tc.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 640, 205); g.fillStyle = '#fff'; g.font = 'italic 900 150px Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('SHIFT!', 320, 108); const tx = gl.createTexture(); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tx); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, tc); gl.generateMipmap(gl.TEXTURE_2D); gl.activeTexture(gl.TEXTURE0);
    G = micBake.G = { cv, gl, P, Q, tex: gl.createTexture(), fb: gl.createFramebuffer() }; }
  const { cv, gl, P, Q } = G, U = (p, k) => gl.getUniformLocation(p, k); cv.width = cv.height = n; gl.bindTexture(gl.TEXTURE_2D, G.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, n, n, 0, gl.RGBA, gl.FLOAT, null); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.bindFramebuffer(gl.FRAMEBUFFER, G.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, G.tex, 0); gl.getExtension('EXT_float_blend'); gl.viewport(0, 0, n, n); gl.disable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(P);
  gl.uniform2f(U(P, 'R'), n, n); gl.uniform3fv(U(P, 'O'), micCam(yaw).O); gl.uniform3fv(U(P, 'T'), MIC_CAM.T); gl.uniform3fv(U(P, 'crop'), crop); gl.uniform1f(U(P, 'F'), MIC_CAM.F); gl.uniform1i(U(P, 'txt'), 1); const uS = U(P, 'S'), px = new Float32Array(4);
  for (let s = 0; s < spp; s++) { gl.uniform1i(uS, s); gl.enable(gl.SCISSOR_TEST); for (let y = 0; y < n; y += 360) { gl.scissor(0, y, n, 360); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, px); } gl.disable(gl.SCISSOR_TEST); if (s % 4 === 3) await new Promise(r => setTimeout(r, 0)); }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.disable(gl.BLEND); gl.useProgram(Q); gl.uniform1i(U(Q, 'A'), 0); gl.uniform1f(U(Q, 'N'), spp); gl.drawArrays(gl.TRIANGLES, 0, 3);
  const o = document.createElement('canvas'); o.width = o.height = n; const g = o.getContext('2d'); g.drawImage(cv, 0, 0); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .22; g.filter = `blur(${n * .022}px) brightness(.8) contrast(2.4)`; g.drawImage(cv, 0, 0); return o; // a little glow around the lights
}
