/* ---------- 3D specimens ----------
   A small WebGL2 ray tracer, no library. Light bends through the plastic, glass and liquid, a lab room is
   reflected in every wet surface, and the picture keeps refining while the specimen is still.
   Growth is computed as a real height map (domes, not dots) after what the college photos show. */
const rnd3 = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const PLU = .966; // agar radius; the maps cover this square

/* ---- growth maps: colour, height, and a mask (above 0 = growth, below 0 = medium cleared by hemolysis or a drug) ---- */
const NZ = (() => { const R = rnd3(77), a = new Float32Array(65536); for (let i = 0; i < 65536; i++) a[i] = R() * 2 - 1; return a; })();
function nz(x, y) { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); const a = (j & 255) << 8, b = (j + 1 & 255) << 8, k = i & 255, l = i + 1 & 255; return (NZ[a + k] * (1 - f) + NZ[a + l] * f) * (1 - g) + (NZ[b + k] * (1 - f) + NZ[b + l] * f) * g; }
const sst = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

function plateMap(N, base, seed) {
  const s = N / 2048, col = new Uint8ClampedArray(N * N * 4), hm = new Float32Array(N * N * 2), R = rnd3(seed), Z = 512, m = 1024;
  for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i += 4) {
    const v = 1 + .018 * nz(x / s / 210 + seed, y / s / 210) + .018 * nz(x / s / 7, y / s / 7 + seed);
    col[i] = base[0] * v; col[i + 1] = base[1] * v; col[i + 2] = base[2] * v; col[i + 3] = 255;
  }
  const P = {
    N, s, col, hm, R, m, over: [],
    /* soft areas around growth: list of [x,y,r]; computed small, then laid over the plate */
    zone(list, c, clear, a = 1, soft = .3, wob = .05) {
      const q = new Float32Array(Z * Z), k = Z / 2048;
      for (const [X, Y, r0] of list) { const x = X * k, y = Y * k, r = r0 * k, x0 = Math.max(0, x - r | 0), x1 = Math.min(Z - 1, x + r + 1 | 0), y0 = Math.max(0, y - r | 0), y1 = Math.min(Z - 1, y + r + 1 | 0);
        for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) { const d = Math.sqrt((i - x) * (i - x) + (j - y) * (j - y)) / r; if (d < 1) { const v = d < 1 - soft ? 1 : sst(1, 1 - soft, d), n = j * Z + i; if (v > q[n]) q[n] = v; } } }
      const near = new Uint8Array(4096); for (let j = 0; j < Z; j++) for (let i = 0; i < Z; i++) if (q[j * Z + i]) near[(j >> 3) * 64 + (i >> 3)] = 1;
      const nb = new Uint8Array(4096); for (let j = 0; j < 64; j++) for (let i = 0; i < 64; i++) for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) if (near[(j + b & 63) * 64 + (i + a & 63)]) nb[j * 64 + i] = 1;
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        if (!nb[(y / N * 64 | 0) * 64 + (x / N * 64 | 0)]) continue;
        const w = wob * 60, u = Math.max(0, Math.min(Z - 1.01, x / N * Z + w * .25 * nz(x / s / 26, y / s / 26))), v = Math.max(0, Math.min(Z - 1.01, y / N * Z + w * .25 * nz(x / s / 26 + 90, y / s / 26)));
        const i = u | 0, j = v | 0, f = u - i, g = v - j, n = j * Z + i, z = (q[n] * (1 - f) + q[n + 1] * f) * (1 - g) + (q[n + Z] * (1 - f) + q[n + Z + 1] * f) * g;
        if (z < .004) continue; const e = z * a, o = (y * N + x) * 4;
        col[o] += (c[0] - col[o]) * e; col[o + 1] += (c[1] - col[o + 1]) * e; col[o + 2] += (c[2] - col[o + 2]) * e; const h = (y * N + x) * 2 + 1; if (hm[h] <= 0) hm[h] = Math.min(hm[h], -z * clear);
      }
    },
    /* one colony: a dome with an uneven edge, thinner and more see-through at the rim */
    colony(X, Y, r0, c, o = {}) {
      const { h = .3, k = .62, al = 1, wob = .07, rim = .2, hi = .1, tex = 0 } = o, x = X * s, y = Y * s, r = r0 * s, H = h * r0 / 1060, B = r * (1 + wob) + 1, tone = 1 + (R() - .5) * .07, sd = R() * 99;
      const x0 = Math.max(0, x - B | 0), x1 = Math.min(N - 1, x + B + 1 | 0), y0 = Math.max(0, y - B | 0), y1 = Math.min(N - 1, y + B + 1 | 0), aa = Math.min(.5, 1.6 / r);
      for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
        const dx = (i - x) / r, dy = (j - y) / r, d2 = dx * dx + dy * dy; if (d2 > 1.4) continue;
        const d = Math.sqrt(d2) * (1 - wob * nz(dx * 1.7 + sd, dy * 1.7 + sd)); if (d >= 1) continue;
        const q = j * N + i, w = q * 2, z = q * 4; let e = 1 - d * d, hh = H * Math.pow(e, k);
        if (tex) hh *= 1 + tex * nz(i / s / 5, j / s / 5);
        if (hh > hm[w]) hm[w] = hh;
        const cv = (d > 1 - aa ? (1 - d) / aa : 1) * al * (1 - (tex ? .2 : .5) * d2 * d2 * d2), t = tone * (1 - rim * d2 * d2 + hi * e + .05 * nz(dx * 4 + sd, dy * 4 + sd));
        col[z] += (c[0] * t - col[z]) * cv; col[z + 1] += (c[1] * t - col[z + 1]) * cv; col[z + 2] += (c[2] * t - col[z + 2]) * cv; if (cv > hm[w + 1]) hm[w + 1] = cv;
      }
    },
    /* the loop's path over four quadrants: merged growth first, then thinning to single colonies */
    streak({ r = 11, big = 19, rot = 0, single = 60 } = {}) {
      const pts = [], rad = 930;
      const line = (ang, off, a, b, dens, rr, bow) => { const c = Math.cos(ang), n = Math.sin(ang), ph = R() * 9; for (let t = a; t < b;) { const y = off + 5 * nz(t / 90 + ph, ph) + bow * (t / 700) ** 2, q = [m + t * c - y * n, m + t * n + y * c]; const e = R(), rv = rr * (.72 + e * e * .7); if (Math.hypot(q[0] - m, q[1] - m) < rad - rv) pts.push([q[0] + (R() - .5) * 5, q[1] + (R() - .5) * 5, rv]); t += rv * (dens < 1 ? .8 + (1 / dens - 1) * -Math.log(1 - R() * .98) * 2 : .75); } };
      const zone = (ang, n, from, gap, len0, len1, dens, r2, bow) => { for (let i = 0; i < n; i++) { const off = -(from - i * gap) + (R() - .5) * gap * .7, la = len0 * (.86 + R() * .16), lb = len1 * (.72 + R() * .34), half = Math.sqrt(Math.max(0, rad * rad - off * off)); line(ang + (R() - .5) * .035, off, -half * la, half * lb, dens * (1 - .5 * i / n) * (.7 + R() * .5), r2 * (.85 + R() * .3), bow * (.3 + R() * 1.4)); } };
      zone(rot, 15, 850, 27, .82, .86, 1.6, r, 20);
      zone(rot + 1.42, 12, 850, 36, .93, .74, .95, r * 1.05, 26);
      zone(rot + 2.9, 9, 840, 50, .9, .66, .5, r * 1.2, 30);
      zone(rot + 4.3, 5, 800, 78, .74, .5, .24, r * 1.45, 40);
      for (let i = 0, t = 0; i < single && t < 900; t++) { const a = R() * 6.283, d = Math.sqrt(R()) * 400, x = m + Math.cos(a) * d + Math.cos(rot + .9) * 60, y = m + Math.sin(a) * d + Math.sin(rot + .9) * 60, rr = big * (.7 + R() * .5); if (pts.some(p => Math.hypot(p[0] - x, p[1] - y) < p[2] + rr + 7)) continue; pts.push([x, y, rr]); i++; }
      return pts;
    },
    /* flat things lying on the agar (paper, strips): height only; the print goes on the canvas in `over` */
    slab(cx, cy, w, h, ang, H) { const c = Math.cos(ang), n = Math.sin(ang), B = Math.hypot(w, h) / 2 + 3; for (let j = Math.max(0, (cy - B) * s | 0); j < Math.min(N, (cy + B) * s); j++) for (let i = Math.max(0, (cx - B) * s | 0); i < Math.min(N, (cx + B) * s); i++) { const x = i / s - cx, y = j / s - cy, u = Math.abs(x * c + y * n) - w / 2, v = Math.abs(-x * n + y * c) - h / 2, d = Math.max(u, v); if (d < 0) { const q = (j * N + i) * 2; hm[q] = H * Math.min(1, -d / 3); hm[q + 1] = 1; } } },
    coin(cx, cy, r, H) { for (let j = (cy - r) * s | 0; j < (cy + r) * s; j++) for (let i = (cx - r) * s | 0; i < (cx + r) * s; i++) { const d = r - Math.hypot(i / s - cx, j / s - cy); if (d > 0) { const q = (j * N + i) * 2; hm[q] = H * Math.min(1, d / 3.5) * (1 + .05 * nz(i / s / 3, j / s / 3)); hm[q + 1] = 1; } } },
    /* even lawn: fine merged growth with the swab's direction showing */
    lawn(c, a, ang, keep) { const u = Math.cos(ang), v = Math.sin(ang); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const X = x / s, Y = y / s, k = keep ? keep(X, Y) : 1; if (k <= 0) continue; const p = X * u + Y * v, w = -X * v + Y * u, t = .5 + .5 * nz(X / 4.2, Y / 4.2), g = .5 + .5 * nz(w / 11, p / 420), e = k * a * (.62 + .24 * t + .26 * g), q = (y * N + x), o = q * 4; col[o] += (c[0] - col[o]) * e; col[o + 1] += (c[1] - col[o + 1]) * e; col[o + 2] += (c[2] - col[o + 2]) * e; hm[q * 2] = Math.max(hm[q * 2], k * (.0008 + .0012 * t + .0007 * g)); hm[q * 2 + 1] = Math.max(hm[q * 2 + 1], e); } },
  };
  return P;
}
const fromTo = (d, a, b) => sst(a, b, d);
/* each plate: [colour, opacity of the medium, growth shine 0 wet to 1 matte, paint] */
const PLATES = {
  nutrient: [[214, 188, 116], .5, .1, 1],
  blood: [[158, 10, 14], .97, .1, 2],
  choc: [[82, 36, 22], .98, .25, 3],
  tcbs: [[16, 112, 52], .62, .1, 4],
  mac: [[146, 98, 114], .78, .15, 5],
  gamma: [[164, 10, 16], .97, .12, 6, p => p.streak({ r: 12, big: 21, single: 46 }).forEach(([x, y, r]) => p.colony(x, y, r, [226, 206, 200], { h: .42, al: .93, rim: .22 }))],
  // β: wide, sharp, cleared orange bands; colonies tan and low, close to the zone's own colour
  beta: [[150, 14, 8], .95, .12, 7, p => { const t = p.streak({ r: 9, big: 14, single: 30, rot: 1.3 }); p.zone(t.map(([x, y, r]) => [x, y, r * 2.6 + 27]), [226, 112, 40], 1, .96, .2, .04); t.forEach(([x, y, r]) => p.colony(x, y, r, [204, 132, 66], { h: .34, al: .85, rim: .3 })); }],
  // α: no clearing, a dull green stain that fades out; colonies tiny, dark and greenish
  alpha: [[156, 16, 12], .95, .1, 8, p => { const t = p.streak({ r: 6, big: 9, single: 44, rot: -.5 }); p.zone(t.map(([x, y, r]) => [x, y, r * 5 + 52]), [88, 88, 20], 0, .93, .85, .1); t.forEach(([x, y, r]) => p.colony(x, y, r, [92, 94, 40], { h: .26, al: .8, k: .4, rim: .3 })); }],
  msa: [[214, 74, 92], .72, .15, 9, p => { const t = p.streak({ r: 11, big: 18, single: 30, rot: 2.2 }); p.zone(t.map(([x, y, r]) => [x, y, r * 4 + 88]), [222, 186, 22], .12, .97, .75, .1); t.forEach(([x, y, r]) => p.colony(x, y, r, [240, 212, 72], { h: .42 })); }],
  gold: [[186, 170, 122], .42, .12, 10, p => p.streak({ r: 12, big: 19, single: 130, rot: .3 }).forEach(([x, y, r]) => p.colony(x, y, r, [232, 170, 44], { h: .46, hi: .14 }))],
  neiss: [[96, 44, 24], .98, .02, 11, p => p.streak({ r: 12, big: 20, single: 70, rot: 3.5 }).forEach(([x, y, r]) => p.colony(x, y, r, [196, 172, 138], { h: .4, al: .74, k: .55 }))],
  candida: [[204, 166, 66], .6, .75, 12, p => p.streak({ r: 21, big: 40, single: 20, rot: 1.1 }).forEach(([x, y, r]) => p.colony(x, y, r, [248, 234, 196], { h: .5, k: .5, rim: .14, tex: .035, wob: .1 }))],
  disc: [[92, 102, 72], .6, .5, 13, p => {
    const d = [120, 0, 62, 46, 0, 78, 0].map((z, i) => { const a = i / 7 * 6.283 - 1.57; return [1024 + Math.cos(a) * 640, 1024 + Math.sin(a) * 640, z ? 54 + z * 1.5 : 0]; }); d.push([1024, 1024, 130]);
    p.lawn([194, 196, 152], .92, 1.5, (x, y) => { let k = 1; for (const [a, b, z] of d) { const e = (x - a) * (x - a) + (y - b) * (y - b); if (z && e < (z + 16) * (z + 16)) k = Math.min(k, fromTo(Math.sqrt(e) + 5 * nz(x / 14, y / 14), z - 5, z + 9)); } return k; });
    d.forEach(([x, y], i) => { p.coin(x, y, 52, .02); p.over.push(g => { g.fillStyle = '#F3F1E8'; g.beginPath(); g.arc(x, y, 52, 0, 7); g.fill(); g.fillStyle = '#33323A'; g.font = '700 30px Arial'; g.textAlign = 'center'; g.save(); g.translate(x, y); g.rotate(i * .8); g.fillText([10, 30, 5, 15, 30, 10, 25, 5][i], 0, 11); g.restore(); }); });
  }],
  etest: [[142, 12, 18], .96, .5, 14, p => {
    const S = [[-1.571, 1], [.52, .62], [2.62, .8]].map(([a, w]) => [a, w, Math.cos(a), Math.sin(a)]);
    p.lawn([232, 198, 182], .95, .5, (x, y) => { let k = 1; for (const [, w, c, n] of S) { const X = x - 1024, Y = y - 1024, u = X * c + Y * n, v = -X * n + Y * c; if (u > 250) { const t = (u - 250) / 690, e = w * 330 * Math.pow(t, .62) * (1.12 - .3 * t); k = Math.min(k, fromTo(Math.abs(v) + 7 * nz(x / 11, y / 11), e - 4, e + 12)); } } return k; });
    S.forEach(([a]) => { const L = 800, c = 130 + L / 2; p.slab(1024 + Math.cos(a) * c, 1024 + Math.sin(a) * c, L, 88, a, .009); p.over.push(g => { g.save(); g.translate(1024, 1024); g.rotate(a); g.fillStyle = '#F5F2EA'; g.fillRect(130, -44, L, 88); g.fillStyle = '#231F1E'; g.font = '700 19px Arial'; for (let i = 0; i < 30; i++) { const x = 150 + i * 22; g.fillRect(x, -44, 2.4, i % 2 ? 15 : 24); g.fillRect(x, i % 2 ? 29 : 20, 2.4, i % 2 ? 15 : 24); if (i % 2 === 0) { g.save(); g.translate(x + 5, 0); g.rotate(1.571); g.textAlign = 'center'; g.fillText(['.016', '.03', '.06', '.12', '.25', '.5', '1', '2', '4', '8', '16', '32', '64', '128', '256'][i / 2], 0, 3); g.restore(); } } g.fillRect(836, -44, 16, 88); g.restore(); }); });
  }],
  cat: [[98, 112, 104], .55, .2, 15, p => {
    for (let k = 0; k < 17; k++) { const a = 300 + p.R() * 130, b = 1000 + p.R() * 300; for (let x = a; x < b; x += 8) p.colony(x + p.R() * 6, 480 + k * 60 + Math.sin(x / 95 + k) * 13 + (p.R() - .5) * 30, 20 + p.R() * 14, [178, 188, 162], { h: .04, al: .085, k: .5, rim: .05 }); }
    p.zone([[1290, 880, 480]], [150, 172, 156], .3, .7, .25);
    const B = []; for (let t = 0; t < 5200 && B.length < 620; t++) { const a = p.R() * 6.283, d = Math.sqrt(p.R()) * 430, r = t < 60 ? 46 + p.R() * 34 : t < 500 ? 22 + p.R() * 24 : 7 + p.R() * 13, x = 1290 + Math.cos(a) * d, y = 880 + Math.sin(a) * d; if (B.some(b => Math.hypot(b[0] - x, b[1] - y) < (b[2] + r) * .93)) continue; B.push([x, y, r]); }
    const { N, s, col, hm } = p; B.forEach(([X, Y, r]) => { const x = X * s, y = Y * s, q = r * s; for (let j = Math.max(0, y - q | 0); j <= Math.min(N - 1, y + q); j++) for (let i = Math.max(0, x - q | 0); i <= Math.min(N - 1, x + q); i++) { const d = Math.hypot(i - x, j - y) / q; if (d >= 1) continue; const w = j * N + i, e = Math.sqrt(1 - d * d); hm[w * 2] = r / 1060 * .62 * e + .002; const f = sst(.62, .97, d) * .8 + .06; col[w * 4] += (232 - col[w * 4]) * f; col[w * 4 + 1] += (244 - col[w * 4 + 1]) * f; col[w * 4 + 2] += (238 - col[w * 4 + 2]) * f; hm[w * 2 + 1] = f * .5; } });
  }],
  oxi: [[196, 190, 200], .55, .6, 16, p => {
    p.slab(850, 770, 1260, 210, .72, .012);
    p.over.push(g => { g.save(); g.translate(850, 770); g.rotate(.72); g.fillStyle = '#FAF8F2'; g.fillRect(-630, -105, 1260, 210); for (let i = 0; i < 1600; i++) { g.fillStyle = `rgba(120,110,90,${p.R() * .06})`; g.fillRect(-630 + p.R() * 1240, -105 + p.R() * 206, 3 + p.R() * 16, 1.5); } g.restore();
      for (let i = 0; i < 260; i++) { const a = p.R() * 6.283, d = p.R() * 92, x = 1180 + Math.cos(a) * d * 1.2, y = 1052 + Math.sin(a) * d * .8, r = 5 + p.R() * 24 * (1 - d / 110), k = g.createRadialGradient(x, y, 0, x, y, r); k.addColorStop(0, 'rgba(66,28,150,.62)'); k.addColorStop(1, 'rgba(84,44,170,0)'); g.fillStyle = k; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } });
  }],
};
/* tubes: [kind, colour, cloudiness, fill height, bubbles]; kind 0 liquid · 1 solid slope · 2 meat under broth · 3 clot · 5 empty jar */
const TUBES = {
  peptone: { r: .24, x: .42, a: [0, [240, 242, 236], .1, 1.45, 1], b: [0, [226, 232, 230], 1.5, 1.52, 0] },
  broth: { r: .24, x: .42, a: [0, [242, 214, 112], .34, 1.5, 0], b: [0, [234, 192, 70], .26, 1.56, 0] },
  loffler: { r: .46, x: 0, n: 1, shape: 1, a: [1, [232, 186, 40], 0, .62, 0], cap: [116, 22, 16], capk: 1, h: 1.42 },
  lj: { r: .25, x: .42, a: [1, [92, 176, 132], 0, .95, 0], b: [1, [84, 160, 108], 1, .95, 0], cap: [20, 20, 22] },
  rcm: { r: .25, x: .42, a: [2, [222, 186, 126], .55, 1.55, 0], b: [2, [226, 192, 136], .4, 1.42, 0] },
  coag: { r: .24, x: .42, a: [3, [234, 220, 146], .16, 1.02, 0], b: [0, [214, 186, 70], .34, 1.24, 0] },
  jar: { r: .78, x: 0, n: 1, shape: 2, a: [5, [255, 255, 255], 0, 0, 0], cap: [226, 200, 120], capk: 2, h: 1.7 },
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
const FS_TUBE = GL_SCENE + `
uniform float uR,uX,uTop;uniform vec3 uCap,uCA,uCB;uniform vec4 uTA,uTB;uniform vec2 uBub;
const float TH=.026;vec4 TT;vec3 CC;float sd_,bub;
float yb(){return uN>1.5?.075:.004;}
void pick(vec3 p){bool r=uN>1.5&&p.x>0.;TT=r?uTB:uTA;CC=r?uCB:uCA;sd_=r?2.:1.;bub=r?uBub.y:uBub.x;}
vec3 loc(vec3 p){if(uN>1.5)p.x-=p.x>0.?uX:-uX;return p;}
float outer(vec2 q){float y0=yb();
  if(uShape<.5)return length(vec2(q.x,min(q.y-y0-uR,0.)))-uR;
  if(uShape<1.5){float b=rb(q,vec2(0.,y0+.53),vec2(uR,.53),.10),n=rb(q,vec2(0.,1.3),vec2(uR*.62,.4),.02);return smn(b,n,.16);}
  return rb(q,vec2(0.,y0+1.5),vec2(uR,1.5),.07);}
float shell(vec2 q){float th=uShape>1.5?.04:TH,o=outer(q),d=abs(o+th*.5)-th*.5;d=max(d,q.y-uTop);float lr=uShape>.5&&uShape<1.5?uR*.62:uR;return min(d,length(q-vec2(lr-th*.42,uTop))-th*.72);}
float cave(vec2 q){return outer(q)+(uShape>1.5?.04:TH);}
float gro(vec3 p){vec2 u=vec2(dot(p.xz,vec2(.8,-.6)),p.y);float a=ns(u*vec2(15.,13.)+3.),b=ns(u*vec2(38.,34.));float cv=smoothstep(.34,.52,a*.6+b*.5);float f=ns(u*vec2(90.,82.));return cv*(.45+.35*b+.35*f);}
float surf(vec3 p){vec2 q=vec2(length(p.xz),p.y);
#if JAR
  return 1.;
#endif
#if SLOPE
  {float w=dot(p.xz,vec2(.6,.8));float k=uShape>.5?.55:.40;float s=(p.y-TT.w)*k+w*sqrt(1.-k*k);s=(uShape>.5)?s+.17:s;if(TT.z>.5)s-=.034*gro(p)*smoothstep(uR*.95,uR*.8,q.x);return TT.z>.5?s*.38:s*.85;}
#endif
  return (p.y-TT.w-.030*exp(-max(uR-TH-q.x,0.)/.022))*.72;}
float box(vec3 p,vec3 h,float r){vec3 q=abs(p)-h+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float solid(vec3 p){ // things light does not pass: rack, caps, sachet
  float d=1e4;vec3 l=loc(p);vec2 q=vec2(length(l.xz),p.y);
  if(uN>1.5){float b=box(p-vec3(0.,.12,0.),vec3(.98,.12,.42),.03);b=max(b,-(rb(q,vec2(0.,.4),vec2(uR+.018,.345),.02)));float c=box(p-vec3(0.,.245,.36),vec3(.98,.02,.05),.012);d=b;}
  if(uCapK==0.){}
  else if(uCapK<.5){float a=atan(l.x,l.z);float r=uR*1.10+.006*smoothstep(-.3,.5,cos(a*34.));d=min(d,rb(q,vec2(0.,uTop+.10),vec2(r,.16),.022)*.9);}
  else if(uCapK<1.5){float c=rb(q,vec2(0.,uTop+.10),vec2(uR*.80,.085),.035);float b=rb(q,vec2(0.,uTop-.06),vec2(uR*.62-TH-.006,.12),.02);d=min(d,min(c,b));}
  else{float c=rb(q,vec2(0.,uTop+.075),vec2(uR*1.13,.055),.025);c=smn(c,rb(q,vec2(0.,uTop+.16),vec2(uR*1.0,.07),.045),.03);c=smn(c,rb(q,vec2(uR*.80,uTop+.23),vec2(.02,.02),.012),.03);float k=rb(q,vec2(0.,uTop+.27),vec2(.085,.055),.02);d=min(d,min(c,k));
    vec3 s=p-vec3(.05,.27,-.12);float ca=.42,sa=.907;s.yz=mat2(ca,sa,-sa,ca)*s.yz;s.xz=mat2(.94,.34,-.34,.94)*s.xz;d=min(d,box(s,vec3(.30,.012,.24),.008));}
  return d;}
float allD(vec3 p,out float g,out float s,out float o){pick(p);vec3 l=loc(p);vec2 q=vec2(length(l.xz),l.y);g=shell(q);float c=cave(q);s=max(abs(surf(l)),c);o=solid(p);return min(min(abs(g),s),o);}
int region(vec3 p){pick(p);vec3 l=loc(p);vec2 q=vec2(length(l.xz),l.y);if(shell(q)<0.)return 1;if(cave(q)<0.&&surf(l)<0.)return 2;return 0;}
vec3 gradG(vec3 p){p=loc(p);vec3 n=vec3(0.);for(int i=ZERO;i<4;i++){vec3 e=.5773*(2.*vec3(float(((i+3)>>1)&1),float((i>>1)&1),float(i&1))-1.);vec3 q=p+e*.0015;n+=e*shell(vec2(length(q.xz),q.y));}return normalize(n);}
vec3 gradS(vec3 p){p=loc(p);vec3 n=vec3(0.);for(int i=ZERO;i<4;i++){vec3 e=.5773*(2.*vec3(float(((i+3)>>1)&1),float((i>>1)&1),float(i&1))-1.);n+=e*surf(p+e*.0026);}return normalize(n);}
vec3 gradO(vec3 p){vec3 n=vec3(0.);for(int i=ZERO;i<4;i++){vec3 e=.5773*(2.*vec3(float(((i+3)>>1)&1),float((i>>1)&1),float(i&1))-1.);n+=e*solid(p+e*.0015);}return normalize(n);}
vec3 shadeO(vec3 p,vec3 rd){vec3 n=gradO(p);float ao=clamp(.35+.65*(solid(p+n*.06)/.06),0.,1.);vec3 l=loc(p);vec3 c;float gl=.04,lod=4.;
  if(p.y<.26&&uN>1.5){c=vec3(.80,.81,.80);c*=.97+.05*ns(p.xz*90.);float r=length(l.xz);ao*=1.-.5*smoothstep(uR+.10,uR,r)*step(.5,n.y);lod=4.5;}
  else if(p.y>uTop-.2){c=uCap;if(uCapK>1.5&&p.y>uTop+.235&&length(l.xz)<.1)c=vec3(.36,.05,.03);if(uCapK>.5&&uCapK<1.5)c*=.8+.35*ns(l.xz*22.);lod=uCapK<.5?3.2:3.8;}
  else{c=vec3(.88,.87,.83);vec2 u=vec2(p.x-.05,-(p.y-.27)*1.05);float ln=step(.55,fract(u.y*22.))*step(.35,ns(vec2(u.x*60.,floor(u.y*22.))));c=mix(c,vec3(.25,.24,.25),ln*.55*step(-.05,u.y));c=mix(c,vec3(.55,.08,.07),step(u.y,-.09)*step(-.17,u.y));}
  float sh=1.;for(int i=1;i<9;i++){float s=float(i)*.05;sh=min(sh,.5+solid(p+n*.01+K*s)/(s*.35));}sh=clamp(sh,0.,1.);
  vec3 a=c*(amb(n)*ao+KC*max(dot(n,K),0.)*sh)*.62;float f=gl+(1.-gl)*pow(1.-max(dot(-rd,n),0.),5.)*.6;return a+env(reflect(rd,n),lod)*f*ao;}
vec3 shadeSolid(vec3 p,vec3 n,vec3 rd,bool wall){vec3 l=loc(p);vec3 c=CC;float w=0.;if(TT.z>.5){w=smoothstep(.12,.4,gro(l));if(wall)w*=smoothstep(.03,.0,abs(surf(l)))*.8;vec3 b=mix(vec3(.80,.60,.27),vec3(.93,.80,.52),ns(l.xy*70.));c=mix(c,b*b,w);}
  c*=.93+.12*ns(l.xy*26.+l.z*9.);vec3 lt=amb(n)*.85+KC*(max(dot(n,K),0.)*.75+.18);vec3 a=c*lt*.62;if(!wall){float f=(.010+.12*pow(1.-max(dot(-rd,n),0.),5.))*(1.-.85*w);a+=env(reflect(rd,n),mix(3.2,4.5,w))*f;}
  return mix(a,c*1.7,uBack*.6);}
/* cooked meat: packed lumps, found by walking through a jittered cell grid */
#if MEAT
float meat(vec3 p,out float id){vec3 g=p*9.5,i=floor(g),f=fract(g);float d=9.;id=0.;for(int x=ZERO-1;x<=1;x++)for(int y=ZERO-1;y<=1;y++)for(int z=ZERO-1;z<=1;z++){vec3 o=vec3(x,y,z);float h=h3(i+o+sd_*13.);vec3 c=o+.5+(vec3(h,fract(h*17.),fract(h*61.))-.5)*.75-f;c*=vec3(1.,1.15+.5*fract(h*7.),1.);float k=length(c)-(.40+.24*fract(h*37.));if(k<d){d=k;id=h;}}
  return (d+(n3(p*46.)-.5)*.34+(n3(p*105.)-.5)*.16)/9.5;}
#endif
vec3 lightIn(vec3 l){return vec3(1.05,1.03,1.)*(.62+.38*smoothstep(-.3,.3,-l.x*.6-l.z*.4));}
void liquid(vec3 ro,vec3 rd,float L,inout vec3 C,inout vec3 T,out bool stop){stop=false;vec3 l=loc(ro);float st=L;
#if MEAT
  {float top=.80+(sd_>1.5?.06:0.)+.05*ns(vec2(l.x*9.+sd_*7.,l.z*9.));float t=0.,id;for(int i=0;i<26;i++){vec3 p=l+rd*t;if(t>L)break;float d=max(meat(p,id),(p.y-top)*.8);if(d<.0025){st=t;stop=true;float k;vec3 n=vec3(0.);for(int i=ZERO;i<4;i++){vec3 e=.5773*(2.*vec3(float(((i+3)>>1)&1),float((i>>1)&1),float(i&1))-1.);n+=e*meat(p+e*.0045,k);}n=normalize(n);
        vec3 c=mix(vec3(.13,.052,.030),vec3(.31,.165,.095),id);c*=.75+.5*n3(p*60.);float cr=smoothstep(-.01,.012,meat(p+n*.02,k)-.004);vec3 a=c*(amb(n)*.8+KC*(max(dot(n,K),0.)*.7+.12))*mix(.30,1.,cr);a+=env(reflect(rd,n),4.)*.03;
        vec3 tr=exp(-(1.-CC)*t*2.2);C+=T*a*tr;break;}t+=clamp(d*.8,.003,.05);}}
#endif
  float sc=TT.z;vec3 tr=exp(-(1.-CC)*st*(1.5+sc));float hz=1.-exp(-sc*st);
#if CLOT
  if(TT.x==3.){float s=st/14.,D=0.;for(int i=0;i<14;i++){vec3 p=l+rd*s*(float(i)+.5);float y=p.y-yb();float e=length(vec3(p.x*1.1,(y-.25)*.95,p.z*1.1))-.235;e+=(n3(p*9.)-.5)*.20+(n3(p*vec3(30.,14.,30.))-.5)*.12;D+=smoothstep(.03,-.05,e)*s*(5.+26.*pow(n3(p*17.+4.),2.));}float k=1.-exp(-D*1.5);C+=T*vec3(.80,.78,.66)*lightIn(l)*k*.92;T*=1.-k;}
#endif
  if(!stop){C+=T*hz*CC*lightIn(l)*.72*mix(1.,1.7,uBack);T*=tr*(1.-hz);}
  }
vec3 bench(vec3 p,vec3 rd){vec2 s=-K.xz/K.y;float sh=1.,ao=1.;
  if(uN>1.5){vec2 d=max(abs(p.xz-s*.10)-vec2(.94,.38),0.),c=max(abs(p.xz)-vec2(.97,.41),0.);sh=1.-.9*smoothstep(.13,.0,length(d));ao=1.-.6*exp(-length(c)*8.);
    for(int i=0;i<2;i++){vec2 q=p.xz-vec2(i==0?-uX:uX,0.);float h=clamp(dot(q,s)/dot(s,s),.2,uTop+.2),w=.02+.06*h,e=length(q-s*h);sh*=1.-.45*smoothstep(uR+w,uR-w,e);sh+=.30*exp(-pow(e/(uR*.25),2.))*smoothstep(1.8,.4,h);}}
  else{float l=length(p.xz);float h=clamp(dot(p.xz,s)/dot(s,s),.0,uTop+.2),w=.03+.08*h,e=length(p.xz-s*h);sh=1.-.40*smoothstep(uR+w,uR-w,e);if(h>uTop-.1)sh*=1.-.5*smoothstep(uR+w,uR-w,e);sh+=.35*exp(-abs(e-uR*.96)*26.)*step(uR,l);sh*=1.-.0*l;ao=1.-.55*exp(-max(l-uR,0.)*9.);if(l<uR)ao=.55;}
  return mix(benchLit(p,rd,max(sh,0.),ao),vec3(1.5),uBack*.85);}
void main(){
  vec3 ro,rd;camera(vec3(0.,uTop*.5+.12,0.),ro,rd);vec3 C=vec3(0.),T=vec3(1.);int rg=0;bool done=false;
  vec3 S=uN>1.5?vec3(1.0,uTop+.32,.44):vec3(uR*1.2,uTop+.36,uR*1.2);
  for(int i=0;i<15;i++){
    vec3 m=1./(abs(rd)+1e-6)*sign(rd+1e-9),nn=m*(ro-vec3(0.,S.y*.5,0.)),k=abs(m)*vec3(S.x,S.y*.5,S.z);vec3 t1=-nn-k,t2=-nn+k;float tn=max(max(max(t1.x,t1.y),t1.z),0.),tf=min(min(t2.x,t2.y),t2.z);
    float t=tn,g=1.,s=1.,o=1.;bool hit=false;
    if(tf>tn)for(int j=0;j<64;j++){if(t>tf)break;float d=allD(ro+rd*t,g,s,o);if(d<.0006){hit=true;break;}t+=max(d*.94,.0008);}
    if(!hit){vec3 e=mix(env(rd,3.2),vec3(1.9),uBack*.92);if(rd.y<0.){float tb=-ro.y/rd.y;vec3 p=ro+rd*max(tb,0.);vec3 b=bench(p,rd);e=mix(b,mix(env(normalize(vec3(rd.x,.02,rd.z)),4.),vec3(1.7),uBack*.9),smoothstep(5.,14.,length(p.xz)));}C+=T*e;done=true;break;}
    vec3 p=ro+rd*t;
    if(rg==2){pick(ro+rd*t*.5);bool stp;liquid(ro,rd,t,C,T,stp);if(stp){done=true;break;}}
    else if(rg==1)T*=exp(-t*vec3(.55,.22,.36));
    if(o<=min(abs(g),s)+.0002){C+=T*shadeO(p,rd);done=true;break;}
    int nr=region(p+rd*.0022);if(nr==rg){ro=p+rd*.0024;continue;}
    bool wall=abs(g)<=s;vec3 n=wall?gradG(p):gradS(p);if(dot(n,rd)>0.)n=-n;pick(p);
#if SLOPE
    if(nr==2){C+=T*shadeSolid(p,n,rd,wall);done=true;break;}
#endif
    if(bub>.5&&wall&&rg+nr==3){vec3 l=loc(p);vec2 u=vec2(atan(l.x,l.z)*uR,l.y)*30.,id=floor(u),f=fract(u)-.5;float w=h2(id),z=.07+.22*fract(w*17.)*fract(w*5.);f-=(vec2(fract(w*7.),fract(w*31.))-.5)*.5;float e=length(f)/z;if(e<1.&&fract(w*53.)<.42){vec3 tg=normalize(cross(vec3(0,1,0),n));n=normalize(n+(tg*f.x+vec3(0,1,0)*f.y)/z*1.1);C+=T*.35*smoothstep(.5,1.,e)*smoothstep(1.,.9,e);}}
    float I1=rg==0?1.:rg==1?1.5:1.34,I2=nr==0?1.:nr==1?1.5:1.34,cs=max(dot(-rd,n),0.),F=fres(cs,I1,I2);
    vec3 rr=reflect(rd,n);
    if(F<1.){if(rg==0||nr==0){vec3 e=env(rr,rg==0?.3:1.2);if(rr.y<0.)e=mix(slate(p)*1.1,e,.25);C+=T*F*e*(rg==0?1.:.45)*mix(1.,.5,uBack);}T*=1.-F;rd=normalize(refract(rd,n,I1/I2));ro=p-n*.0022;rg=nr;}
    else{rd=rr;ro=p+n*.0022;}
    if(max(T.x,max(T.y,T.z))<.02){done=true;break;}
  }
  if(!done)C+=T*mix(env(rd,3.),vec3(1.4),uBack)*.6;
  O=vec4(min(C,vec3(24.)),1.);}`;
/* film look: exposure, soft highlight roll-off, a little glow kept out */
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
  const srcOf = k => { if (k === 'env') return FS_ENV; if (k === 'out') return FS_OUT; if (k === 'plate') return FS_PLATE; const t = TUBES[k], has = n => +[t.a, t.b || t.a].some(x => x[0] === n), f = v => (+v).toFixed(2);
    return FS_TUBE.replace('uniform int uZ;', `#define uN ${f(t.n || 2)}\n#define uShape ${f(t.shape || 0)}\n#define uCapK ${f(t.cap ? t.capk || .25 : 0)}\n#define SLOPE ${has(1)}\n#define MEAT ${has(2)}\n#define CLOT ${has(3)}\n#define JAR ${has(5)}\nuniform int uZ;`); };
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
/* paint a plate's maps and hand them to the graphics card */
function loadPlate(G, key) {
  const { gl } = G, [base, , , seed, paint] = PLATES[key], N = Math.min(innerWidth, innerHeight) < 700 || (navigator.deviceMemory || 8) < 4 ? 1536 : 2048, p = plateMap(N, base, seed);
  if (paint) paint(p);
  const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'); g.putImageData(new ImageData(p.col, N, N), 0, 0); g.scale(p.s, p.s); p.over.forEach(f => f(g));
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, G.tC); gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, G.tH); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG16F, N, N, 0, gl.RG, gl.FLOAT, p.hm); gl.generateMipmap(gl.TEXTURE_2D);
  c.width = c.height = 0;
}
/* mount a specimen in `box`; returns controls, or null when the device can't draw it */
function specimen(box, key) {
  const G = gl3(); if (!G) return null;
  const { cv, gl } = G, tb = TUBES[key], out = G.prog('out'); pk = tb ? key : 'plate'; let pr = null, U;
  const setup = () => {
    pr = G.prog(pk); if (!pr) return false; U = pr.U; gl.useProgram(pr.p); gl.uniform1i(U.uE, 2);
    if (tb) {
      const b = tb.b || tb.a; gl.uniform1f(U.uR, tb.r); gl.uniform1f(U.uX, tb.x); gl.uniform1f(U.uTop, tb.h || 2);
      gl.uniform3fv(U.uCap, lin3(tb.cap || [0, 0, 0])); gl.uniform3fv(U.uCA, lin3(tb.a[1])); gl.uniform3fv(U.uCB, lin3(b[1]));
      gl.uniform4f(U.uTA, tb.a[0], 0, tb.a[2], tb.a[3]); gl.uniform4f(U.uTB, b[0], 0, b[2], b[3]); gl.uniform2f(U.uBub, tb.a[4], b[4]);
    } else {
      const P = PLATES[key]; if (G.key !== key) { loadPlate(G, key); G.key = key; }
      gl.uniform1i(U.uC, 0); gl.uniform1i(U.uH, 1); gl.uniform3fv(U.uBase, lin3(P[0])); gl.uniform1f(U.uOp, P[1]); gl.uniform1f(U.uMat, P[2]);
    }
    return true;
  };
  const lim = tb ? { p: [.04, 1.1], d: [1.5, 6.4] } : { p: [.16, 1.54], d: [.95, 4.8] };
  const home = tb ? { y: .35, p: .2, d: tb.shape === 2 ? 5 : tb.n ? 3.1 : 3.7 } : { y: .5, p: .80, d: 3.15 };
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const now3 = Object.assign({ lid: 0, back: 0 }, home, calm ? {} : { y: home.y - .7, p: home.p + .22, d: home.d + .6 }), to = Object.assign({ lid: 0, back: 0 }, home);
  let raf = 0, dead = false, n = 0, last = 0, slow = 16, sc = G.sc || .7; const MAX = 56;
  const draw = still => {
    const w = Math.max(1, Math.round(box.clientWidth * Math.min(2, devicePixelRatio || 1))), h = Math.max(1, Math.round(w * box.clientHeight / Math.max(1, box.clientWidth)));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; n = 0; }
    const q = still ? 1 : sc, W = Math.max(1, Math.round(w * q)), H = Math.max(1, Math.round(h * q)); if (G.aw !== W || G.ah !== H) n = 0;
    G.size(W, H); G.into(G.tA); gl.viewport(0, 0, W, H); gl.useProgram(pr.p);
    const i = n % MAX, a = 6.283 * halton(i, 5), r = Math.sqrt(halton(i, 7));
    gl.uniform2f(U.uRes, W, H); gl.uniform2f(U.uJ, i ? halton(i, 2) - .5 : 0, i ? halton(i, 3) - .5 : 0); gl.uniform2f(U.uL, i ? r * Math.cos(a) : 0, i ? r * Math.sin(a) : 0); gl.uniform1f(U.uAp, (tb ? .010 : .0075) * now3.d);
    gl.uniform3f(U.uCam, now3.d * Math.cos(now3.p) * Math.sin(now3.y), now3.d * Math.sin(now3.p), now3.d * Math.cos(now3.p) * Math.cos(now3.y)); gl.uniform1f(U.uBack, now3.back);
    if (!tb) { gl.uniform1f(U.uLid, now3.lid); gl.uniform1f(U.uPx, .8 / Math.min(W, H)); }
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
  const V = { tube: !!tb, move, to, home, done: () => n >= MAX, shot: k => { cancelAnimationFrame(raf); raf = 0; Object.assign(now3, to); n = 0; for (let i = 0; i < (k || MAX); i++) draw(true); return cv; }, fail: null, zoom: k => move({ d: to.d * k }), lid: on => move({ lid: on ? 1 : 0 }), back: on => move(on ? (tb ? { back: 1 } : { back: 1, p: 1.5, d: 2.6 }) : Object.assign({ back: 0 }, tb ? {} : { p: home.p, d: home.d })), reset: () => move(Object.assign({}, home)), off: () => { dead = true; cancelAnimationFrame(raf); ro.disconnect(); cv.remove(); box.classList.remove('wait'); } };
  G.begin(pk); box.classList.add('wait'); const start = () => { if (dead) return; if (!G.ready(pk)) { setTimeout(start, 40); return; } box.classList.remove('wait'); if (!setup()) { if (V.fail) V.fail(); return; } cv.style.opacity = 1; kick(); }; setTimeout(start, 40); // let the page appear first
  return V;
}
