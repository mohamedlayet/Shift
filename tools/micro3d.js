/* Not part of the site: this drew the pictures in img/mic/ (640x640, 10 averaged samples each).
   l00-l23 = leaning in (k from 0 to .95, yaw .62), s00-s59 = once around (yaw .62 + i * 6 degrees).
   It was too slow to build live on a first visit (7 to 17 s), so the site shows the ready frames instead. */
const MIC_FS = `#version 300 es
precision highp float; uniform vec2 R; uniform vec3 O, T, tint; uniform float F, lamp; uniform vec2 J; uniform int Z; out vec4 o;
float bx(vec3 p, vec3 b, float r){ vec3 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.) - r; }
float cy(vec3 p, float r, float h, float e){ vec2 d = abs(vec2(length(p.xz), p.y)) - vec2(r, h) + e; return min(max(d.x, d.y), 0.) + length(max(d, 0.)) - e; }
float sm(float a, float b, float k){ float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
const vec3 D = vec3(0., .622, .783);
vec3 tube(vec3 p){ return vec3(p.x, dot(p, D), dot(p, vec3(0., -.783, .622))); }
float obj(vec3 q, vec3 d){ float t = dot(q, d), r = length(q - d * t); vec2 a = abs(vec2(r, t - .2)) - vec2(.083, .15), b = abs(vec2(r, t - .4)) - vec2(.048, .06);
  float x = min(max(a.x, a.y), 0.) + length(max(a, 0.)), y = min(max(b.x, b.y), 0.) + length(max(b, 0.)); return sm(x, y, .05); }
int M;
float map(vec3 p){
  vec3 s = vec3(abs(p.x), p.yz); float d = bx(p - vec3(0., .13, -.05), vec3(.56, .13, .86), .1);
  d = sm(d, bx(p - vec3(0., 1., -.74), vec3(.17, .95, .17), .11), .22); d = sm(d, bx(p - vec3(0., 2., -.3), vec3(.2, .16, .58), .12), .2);
  vec3 h = tube(p - vec3(0., 2.2, .14)); d = sm(d, bx(p - vec3(0., 2.12, .1), vec3(.25, .16, .25), .1), .14); d = sm(d, bx(h - vec3(0., .08, 0.), vec3(.29, .15, .14), .07), .1);
  vec3 q = tube(s - vec3(.17, 2.28, .22)); d = sm(d, cy(q - vec3(0., .3, 0.), .1, .3, .02), .04); M = 1; float e;
  e = min(cy(q - vec3(0., .7, 0.), .118, .13, .03), cy(q - vec3(0., .5, 0.), .108, .025, .01)); e = max(e, -cy(q - vec3(0., .86, 0.), .085, .06, .01)); if (e < d) { d = e; M = 2; }
  e = cy(q - vec3(0., .8, 0.), .09, .006, .002); if (e < d) { d = e; M = 9; }
  e = min(bx(p - vec3(0., 1.04, .12), vec3(.58, .035, .46), .02), bx(p - vec3(0., .92, -.35), vec3(.13, .13, .3), .04)); e = min(e, cy(p - vec3(0., .88, .12), .17, .12, .02)); e = min(e, cy(p - vec3(0., .29, .12), .21, .06, .02)); if (e < d) { d = e; M = 2; }
  vec3 k = vec3(s.y - .6, s.x, s.z + .74); e = min(cy(k - vec3(0., .25, 0.), .17, .07, .02), cy(k - vec3(0., .37, 0.), .085, .06, .015)); if (e < d) { d = e; M = 2; }
  e = cy(p - vec3(0., .35, .12), .155, .012, .006); if (e < d) { d = e; M = 5; }
  vec3 n = p - vec3(0., 1.76, .12); if (length(n) < .75) { vec3 a = vec3(0., -.906, -.423); float t = dot(n, a); vec2 w = abs(vec2(length(n - a * t), t - .03)) - vec2(.24, .05) + .03; e = min(max(w.x, w.y), 0.) + length(max(w, 0.)) - .03; if (e < d) { d = e; M = 3; }
    vec3 m = vec3(abs(n.x), n.yz); e = min(obj(n, vec3(0., -1., 0.)), min(obj(m, vec3(.423, -.821, -.383)), obj(n, vec3(0., -.642, -.766)))); if (e < d) { d = e; M = 8; } } else { e = length(n) - .6; if (e < d) { d = e; M = 3; } }
  e = bx(p - vec3(.05, 1.084, .12), vec3(.4, .009, .125), .004); if (e < d) { d = e; M = 4; }
  e = bx(s - vec3(.3, 1.1, .0), vec3(.018, .008, .17), .006); if (e < d) { d = e; M = 3; }
  return d; }
vec3 nrm(vec3 p){ vec3 n = vec3(0.); for (int i = Z; i < 4; i++) { vec3 e = 2. * vec3(float(((i + 3) >> 1) & 1), float((i >> 1) & 1), float(i & 1)) - 1.; n += e * map(p + .0012 * e); } return normalize(n); }
vec3 env(vec3 d){ vec3 c = mix(vec3(.16, .17, .19), vec3(.52, .56, .6), smoothstep(-.3, 1., d.y)); // a lab: a big window on one side, ceiling panels above
  vec3 w = vec3(d.x - .72, d.y - .35, d.z - .55); float a = smoothstep(.34, .26, abs(d.x * .6 - d.z * .8 + .02)) * smoothstep(.36, .28, abs(d.y - .42)) * step(0., d.x + d.z); c += vec3(1.7, 1.75, 1.85) * a * (.75 + .25 * smoothstep(.015, .03, abs(d.x * .6 - d.z * .8 + .02)));
  float b = smoothstep(.75, .85, d.y) * smoothstep(.2, .12, abs(d.x + .15)); return c + vec3(1.5) * b; }
float shade(vec3 p, vec3 l){ float r = 1., t = .03; for (int i = Z; i < 26; i++) { float h = map(p + l * t); r = min(r, 9. * h / t); t += clamp(h, .03, .25); if (r < .01 || t > 3.) break; } return clamp(r, 0., 1.); }
float occ(vec3 p, vec3 n){ float a = 0., k = 1.; for (int i = Z + 1; i < 5; i++) { float h = .055 * float(i); a += (h - map(p + n * h)) * k; k *= .7; } return clamp(1. - 2.2 * a, 0., 1.); }
float hs(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hs(i), hs(i + vec2(1, 0)), f.x), mix(hs(i + vec2(0, 1)), hs(i + 1.), f.x), f.y); }
vec3 ray(vec3 ro, vec3 rd){
  vec3 L = normalize(vec3(.55, .85, .6)), iv = 1. / rd, a = (vec3(-.95, 0., -1.15) - ro) * iv, b = (vec3(.95, 3.1, 1.15) - ro) * iv, lo = min(a, b), hi = max(a, b); float n = max(max(lo.x, lo.y), max(lo.z, 0.)), f = min(hi.x, min(hi.y, hi.z)), t = n; bool hit = false; int m = 0;
  if (n < f) for (int i = Z; i < 110; i++) { float h = map(ro + rd * t); if (h < .0009 * (1. + t)) { hit = true; m = M; break; } t += h * .93; if (t > f) break; }
  float g = hit ? t : -ro.y / rd.y; vec3 p = ro + rd * g, N = vec3(0., 1., 0.); if (hit) N = nrm(p); float ss = 0.; if (hit || (rd.y < -.001 && dot(p.xz, p.xz) < 10.24)) ss = shade(p + N * .004, L); else ss = 1.;
  if (!hit) { vec3 bg = mix(vec3(.30, .33, .36), vec3(.10, .115, .13), smoothstep(-.12, .55, rd.y)); if (rd.y > -.001) return bg; float r = length(p.xz); vec3 c = vec3(.205, .22, .235) * (1. + .05 * (ns(p.xz * 60.) - .5)); float sh = r < 3.2 ? mix(.35, 1., ss) * mix(.45, 1., smoothstep(0., .5, bx(p - vec3(0., .0, -.05), vec3(.56, .2, .86), .1))) : 1.;
    c = c * (.55 + .9 * sh) + env(reflect(rd, vec3(0, 1, 0))) * .05; c += vec3(1., .85, .6) * lamp * .05 / (1. + 3. * r * r); return mix(c, bg, smoothstep(3., 9., r)); }
  vec3 rf = reflect(rd, N), V = -rd; float fr = pow(1. - max(dot(N, V), 0.), 5.), ao = occ(p, N), sh = ss, df = max(dot(N, L), 0.) * sh, sk = .5 + .5 * N.y; vec3 H = normalize(L + V), c; float sp = max(dot(N, H), 0.);
  if (m == 9) return tint * (1.15 + .5 * max(dot(N, V), 0.)) * lamp;
  if (m == 5) return vec3(1.5, 1.32, 1.02) * lamp;
  vec3 alb = m == 1 ? vec3(.80, .81, .80) : m == 2 ? vec3(.026, .027, .03) : m == 3 ? vec3(.42, .43, .45) : m == 4 ? vec3(.5, .56, .58) : vec3(.62, .63, .65); float k0 = m == 3 || m == 8 ? .5 : m == 4 ? .12 : .04;
  if (m == 8) { vec3 q = p - vec3(0., 1.76, .12); float r = length(q); if (r > .29 && r < .315) alb = q.x < -.08 ? vec3(.75, .05, .05) : q.x > .08 ? vec3(.05, .22, .7) : vec3(.85, .62, .05); if (r > .12 && r < .17) alb *= .55 + .45 * step(.5, fract(atan(q.x, q.z) * 7.)); }
  if (m == 2 && abs(p.y - .6) < .2 && p.z < -.5) alb *= .6 + .8 * step(.5, fract(atan(p.y - .6, p.z + .74) * 6.));
  c = alb * (df * vec3(1.5, 1.46, 1.38) + sk * ao * vec3(.52, .56, .62) + .06 * ao);
  if (m == 4) { vec2 q = (p.xz - vec2(.0, .12)); float e = length(q * vec2(1., 1.5)) + .05 * ns(q * 34.) - .03; float ti = smoothstep(.085, .075, e) * (.55 + .6 * ns(q * 120.)); c = mix(c, tint * (.75 + .6 * lamp), ti); if (p.x > .3) c = vec3(.86) * (.4 + .7 * df + .2 * ao); c += vec3(1., .9, .75) * lamp * .5 * exp(-90. * dot(q, q)) * (1. - ti); }
  c += env(rf) * (k0 + (1. - k0) * fr) * mix(.35, 1., ao) * (m == 3 || m == 8 ? alb * 1.6 + .1 : vec3(1.)) + pow(sp, m == 1 ? 60. : 160.) * sh * (m == 1 ? .35 : .8);
  c += vec3(1., .85, .6) * lamp * .35 * alb * max(dot(N, normalize(vec3(0., .36, .12) - p)), 0.) / (1. + 14. * dot(p - vec3(0., .36, .12), p - vec3(0., .36, .12))); return c; }
void main(){ vec3 w = normalize(T - O), u = normalize(cross(w, vec3(0., 1., 0.))), v = cross(u, w), s; vec2 g = (gl_FragCoord.xy + J - R * .5) / R.y; s = ray(O, normalize(g.x * u + g.y * v + F * w)); s = s / (1. + s * .35);
  vec2 q = gl_FragCoord.xy / R - .5; s *= 1. - .5 * dot(q, q); o = vec4(pow(s * 1.12, vec3(1. / 2.2)), 1.); }`;
function micGL() {
  if (micGL.G !== undefined) return micGL.G;
  try {
    const cv = document.createElement('canvas'), gl = cv.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' }); if (!gl) return micGL.G = null;
    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; }, p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}')); const f = sh(gl.FRAGMENT_SHADER, MIC_FS); gl.attachShader(p, f); gl.linkProgram(p);
    const ext = gl.getExtension('KHR_parallel_shader_compile'), U = {}; cv.addEventListener('webglcontextlost', () => { micGL.G = null; });
    // the first build can take seconds: it runs in the background and ready() says when it is done (true), still going (false) or failed (null)
    const G = { cv, gl, U, q: 1, ok: false, ready() {
      if (G.ok) return true; if (micGL.G !== G) return null; if (ext && !gl.getProgramParameter(p, ext.COMPLETION_STATUS_KHR)) return false;
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.error('microscope', gl.getShaderInfoLog(f)); return micGL.G = null; }
      gl.useProgram(p); ['R', 'O', 'T', 'tint', 'F', 'lamp', 'J'].forEach(k => U[k] = gl.getUniformLocation(p, k)); return G.ok = true; } };
    return micGL.G = G;
  } catch (e) { return micGL.G = null; }
}
const MIC_E = [.17, 2.78, .85], MIC_D = [0, .622, .783]; // the right eyepiece and the way it points
/* k: 0 = standing at the bench, 1 = eye on the lens */
function micDraw(G, w, h, k, yaw, pit, tint, n) { // n: how many still frames are already averaged in
  const { gl, U, cv } = G, s = G.q * Math.min(devicePixelRatio || 1, 1.5), W = Math.max(2, Math.round(w * s)), H = Math.max(2, Math.round(h * s)); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  const e = k * k * (3 - 2 * k), r = 5.9, a = [Math.sin(yaw) * Math.cos(pit) * r, 1.42 + Math.sin(pit) * r, Math.cos(yaw) * Math.cos(pit) * r], end = MIC_E.map((v, i) => v + MIC_D[i] * .13), mid = MIC_E.map((v, i) => v + MIC_D[i] * 1.5), O = a.map((v, i) => (1 - e) * (1 - e) * v + 2 * e * (1 - e) * mid[i] + e * e * end[i]), t1 = MIC_E.map((v, i) => v - MIC_D[i] * .6), q = Math.min(1, e * 1.5), T = [0, 1.47, 0].map((v, i) => v + (t1[i] - v) * q);
  gl.viewport(0, 0, W, H); gl.uniform2f(U.R, W, H); gl.uniform3fv(U.O, O); gl.uniform3fv(U.T, T); gl.uniform3fv(U.tint, tint); gl.uniform1f(U.F, 1.62 * Math.min(1, w / h * 1.05)); gl.uniform1f(U.lamp, 1); const jx = (n * .7549 + .5) % 1 - .5, jy = (n * .5698 + .5) % 1 - .5; gl.uniform2f(U.J, n ? jx : 0, n ? jy : 0);
  if (n) { gl.enable(gl.BLEND); gl.blendColor(0, 0, 0, 1 / (n + 1)); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA); } else gl.disable(gl.BLEND);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}
