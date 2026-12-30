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
function cel(x, y) { const i = Math.floor(x), j = Math.floor(y); let m = 9; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const k = ((j + b & 255) << 8) + (i + a & 255), u = i + a + .5 + .42 * NZ[k] - x, v = j + b + .5 + .42 * NZ[k ^ 0x5A5A] - y, d = u * u + v * v; if (d < m) m = d; } return m; }
const sst = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

function plateMap(N, base, seed, plan) { // plan: only work out what lies where, paint nothing
  const s = N / 2048, A = plan ? 1 : N * N, col = new Uint8ClampedArray(A * 4), hm = new Float32Array(A * 2), m = 1024; let T0 = seed | 0, keepT = 0, dry = !!plan; const R = () => { T0 = T0 + 0x6D2B79F5 | 0; let t = Math.imul(T0 ^ T0 >>> 15, 1 | T0); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  if (!plan) for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i += 4) {
    const v = 1 + .03 * nz(x / s / 210 + seed, y / s / 210) + .016 * nz(x / s / 7, y / s / 7 + seed) + .02 * nz(x / s / 2.3 + seed, y / s / 2.3);
    col[i] = base[0] * v; col[i + 1] = base[1] * v; col[i + 2] = base[2] * v; col[i + 3] = 255;
  }
  const P = {
    N, s, col, hm, R, m, over: [],
    /* soft areas around growth: list of [x,y,r]; computed small, then laid over the plate */
    zone(list, c, clear, a = 1, soft = .3, wob = .05, Z = 512) {
      if (dry) return;
      const Y6 = Z / 64, q = new Float32Array(Z * Z), k = Z / 2048;
      for (const [X, Y, r0] of list) { const x = X * k, y = Y * k, r = r0 * k, x0 = Math.max(0, x - r | 0), x1 = Math.min(Z - 1, x + r + 1 | 0), y0 = Math.max(0, y - r | 0), y1 = Math.min(Z - 1, y + r + 1 | 0);
        for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) { const d = Math.sqrt((i - x) * (i - x) + (j - y) * (j - y)) / r; if (d < 1) { const v = d < 1 - soft ? 1 : sst(1, 1 - soft, d), n = j * Z + i; if (v > q[n]) q[n] = v; } } }
      const near = new Uint8Array(4096); for (let j = 0; j < Z; j++) for (let i = 0; i < Z; i++) if (q[j * Z + i]) near[(j / Y6 | 0) * 64 + (i / Y6 | 0)] = 1;
      const nb = new Uint8Array(4096); for (let j = 0; j < 64; j++) for (let i = 0; i < 64; i++) for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) if (near[(j + b & 63) * 64 + (i + a & 63)]) nb[j * 64 + i] = 1;
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        if (!nb[(y / N * 64 | 0) * 64 + (x / N * 64 | 0)]) continue;
        const w = wob * 60 * Z / 512, u = Math.max(0, Math.min(Z - 1.01, x / N * Z + w * .25 * nz(x / s / 26, y / s / 26))), v = Math.max(0, Math.min(Z - 1.01, y / N * Z + w * .25 * nz(x / s / 26 + 90, y / s / 26)));
        const i = u | 0, j = v | 0, f = u - i, g = v - j, n = j * Z + i, z = (q[n] * (1 - f) + q[n + 1] * f) * (1 - g) + (q[n + Z] * (1 - f) + q[n + Z + 1] * f) * g;
        if (z < .004) continue; const e = z * a, o = (y * N + x) * 4;
        const X = x / s, Y = y / s, t = 1 + .05 * nz(X / 34, Y / 34 + 9) + .045 * nz(X / 5, Y / 5) + (z < .97 && clear > .5 ? .07 : 0); col[o] += (c[0] * t - col[o]) * e; col[o + 1] += (c[1] * t - col[o + 1]) * e; col[o + 2] += (c[2] * t - col[o + 2]) * e; const h = (y * N + x) * 2 + 1; if (hm[h] <= 0) hm[h] = Math.min(hm[h], -z * clear);
      }
    },
    /* one colony: a low dome with an uneven outline, a denser middle, faint growth rings and a thin see-through rim */
    colony(X, Y, r0, c, o = {}) {
      const u1 = R(), sd = R() * 99; if (dry) return;
      const { h = .3, k = .62, al = 1, wob = .07, rim = .2, hi = .1, tex = 0, ring = .05 } = o, x = X * s, y = Y * s, r = r0 * s, H = h * r0 / 1060 * (.85 + .3 * u1), B = r * (1.12 + wob) + 1, tone = 1 + (u1 - .5) * .12, wb = wob * (.7 + sd % 1), sx = 1 + .1 * nz(sd, 3.5), sy = 1 / sx;
      const x0 = Math.max(0, x - B | 0), x1 = Math.min(N - 1, x + B + 1 | 0), y0 = Math.max(0, y - B | 0), y1 = Math.min(N - 1, y + B + 1 | 0), aa = Math.min(.5, 1.6 / r), fine = r0 > 11 ? 1 : 0;
      for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
        const dx = (i - x) / r * sx, dy = (j - y) / r * sy, d2 = dx * dx + dy * dy; if (d2 > 1.5) continue;
        const d = Math.sqrt(d2) * (1 - wb * nz(dx * 1.7 + sd, dy * 1.7 + sd) - fine * .03 * nz(dx * 6 + sd, dy * 6)); if (d >= 1) continue;
        const q = j * N + i, w = q * 2, z = q * 4, e = 1 - d * d, wave = fine ? ring * Math.sin(d * 13 + sd) * d : 0; let hh = H * Math.pow(e, k) * (1 + wave * .5);
        if (tex) hh *= 1 + tex * (nz(i / s / 5, j / s / 5) + .6 * nz(i / s / 2.2, j / s / 2.2));
        if (hh > hm[w]) hm[w] = hh;
        const cv = (d > 1 - aa ? (1 - d) / aa : 1) * al * (1 - (tex ? .2 : .45) * d2 * d2 * d2), t = tone * (1 - rim * d2 * d2 + hi * e + wave + .05 * nz(dx * 4 + sd, dy * 4 + sd) + fine * .035 * nz(i / s / 1.9, j / s / 1.9));
        col[z] += (c[0] * t - col[z]) * cv; col[z + 1] += (c[1] * t - col[z + 1]) * cv; col[z + 2] += (c[2] * t - col[z + 2]) * cv; if (cv > hm[w + 1]) hm[w + 1] = cv;
      }
    },
    /* walk every pixel within M of the line from (x0,y0): f(index, along, across, X, Y) */
    band(x0, y0, c, n, L, M, f) {
      if (dry) return;
      const g = Math.abs(n) > Math.abs(c), k = g ? n : c, e = L + M, A = g ? y0 : x0, lo = Math.min(A - Math.abs(k) * M - M, A + k * e - M), hi = Math.max(A + Math.abs(k) * M + M, A + k * e + M), hs = M / Math.abs(k) + 1;
      for (let p = Math.max(0, lo * s | 0), P1 = Math.min(N - 1, hi * s | 0); p <= P1; p++) { const w = p / s, o = g ? x0 + (w - y0) * c / n : y0 + (w - x0) * n / c;
        for (let r = Math.max(0, (o - hs) * s | 0), R1 = Math.min(N - 1, (o + hs) * s | 0); r <= R1; r++) { const X = g ? r / s : w, Y = g ? w : r / s, u = (X - x0) * c + (Y - y0) * n; if (u < -M || u > L + M) continue; f(g ? p * N + r : r * N + p, u, (Y - y0) * c - (X - x0) * n, X, Y); } }
    },
    /* one pass of the loop: a film of merged growth with a ragged, beaded edge that thins out into separate colonies.
       w half width · r colony size · d0 to d1 how crowded it is from start to end · c film colour · cc colony colour */
    stroke(x0, y0, x1, y1, o) {
      const { w = 14, r = 8, d0 = 1, d1 = .3, c, cc = c, h = .02, al = .9, bow = 0, big = 1.7, co = {}, gr = .5, grain = 1, lone = 1 } = o, L = Math.hypot(x1 - x0, y1 - y0), cs = (x1 - x0) / L, sn = (y1 - y0) / L, ph = R() * 90, pts = [];
      const mid = u => bow * Math.sin(3.14 * Math.max(0, Math.min(1, u / L))) + w * .55 * nz(u / 130 + ph, ph), D = u => d0 + (d1 - d0) * u / L + .2 * nz(u / 60 + ph, ph + 7), at = (u, v) => [x0 + u * cs - v * sn, y0 + u * sn + v * cs];
      if (gr) for (let k = 0; k < 2; k++) { const v0 = (R() - .5) * w * 1.1, a = gr * (.5 + R() * .7); P.band(x0, y0, cs, sn, L, Math.abs(bow) + w * 2, (q, u, v) => { if (u < 0 || u > L) return; const e = Math.abs(v - mid(u) - v0) / 2.6; if (e < 1 && hm[q * 2] <= 0) { const z = (1 - e * e) * a * (.6 + .4 * nz(u / 50 + ph, k)) * Math.min(1, (L - u) / 60); hm[q * 2] = Math.min(hm[q * 2], -.0007 * z); col[q * 4] *= 1 + .05 * z; col[q * 4 + 1] *= 1 + .05 * z; col[q * 4 + 2] *= 1 + .05 * z; } }); }
      if (Math.max(d0, d1) > .45) P.band(x0, y0, cs, sn, L, Math.abs(bow) + w * 2.2, (q, u, v0, X, Y) => {
        const f = sst(.5, .78, D(Math.max(0, Math.min(L, u)))); if (f <= 0) return;
        const v = v0 - mid(u), W = w * (.55 + .45 * f) * (1 + .2 * nz(u / 41 + ph, 1.5) + .16 * nz(u / (r * 1.3) + ph, v > 0 ? 3.5 : 8.5)), U = u < 0 ? -u : u > L ? u - L : 0, e = Math.sqrt(v * v + U * U) / W; if (e >= 1) return;
        const m = Math.min(1, cel(X / r / 1.5, Y / r / 1.5) * 2.1), fine = nz(X / 3.1, Y / 3.1), rake = nz(v / 3.4 + ph, u / 170), e4 = e * e * e * e, z = q * 2, i = q * 4;
        const H = h * Math.sqrt(1 - e4) * (1 + .3 * e * e) * (1 - .3 * grain * m * m) * (1 + .1 * rake + .03 * fine) * (.4 + .6 * f); if (H > hm[z]) hm[z] = H;
        const A = al * Math.min(1, (1 - e) * W * s / 1.8) * (.72 + .28 * f) * (1 - .3 * grain * m), t = 1 + grain * (.09 - .2 * m) + .07 * rake + .04 * fine - .1 * e4;
        col[i] += (c[0] * t - col[i]) * A; col[i + 1] += (c[1] * t - col[i + 1]) * A; col[i + 2] += (c[2] * t - col[i + 2]) * A; if (A > hm[z + 1]) hm[z + 1] = A;
      });
      for (let u = 0; u < L;) { // colonies: tiny and touching where it is crowded, bigger with room to grow
        const d = Math.max(.02, Math.min(1, D(u))), film = d > .7, q = R(), rr = r * (film ? .5 + q * .5 : .55 + q * .35 + (1 - d) * (big - .7) * (.6 + R() * .6)), v = film ? (R() < .5 ? -1 : 1) * w * (.72 + R() * .42) : (R() - .5) * w * 1.5 * Math.min(1, d * 1.6), [x, y] = at(u, mid(u) + v);
        if (Math.hypot(x - m, y - m) < 955 - rr) { P.colony(x, y, rr, cc, Object.assign({ h: .4, al }, co, film ? { al: (co.al || al) * .8, h: (co.h || .4) * .8 } : {})); pts.push([x, y, rr]); }
        if (film) pts.push([...at(u, mid(u)), w]);
        u += film ? r * (.55 + R() * .5) : rr * (1.05 + -Math.log(1 - R() * .97) * lone * 3.4 * (.78 - d) / .7);
      }
      return pts;
    },
    /* a set of strokes side by side. ang direction · offs across the plate · a to b along it (from the centre) */
    hatch(ang, from, gap, n, a, b, o) {
      const c = Math.cos(ang), t = Math.sin(ang), all = [];
      for (let i = 0; i < n; i++) { const f = n > 1 ? i / (n - 1) : 0, q = typeof o === 'function' ? o(f, i) : o, y = from + i * gap + (R() - .5) * Math.abs(gap) * .42, H = Math.sqrt(Math.max(0, 918 * 918 - y * y)), l0 = Math.max(-H, (q.a == null ? a : q.a) + (R() - .5) * 70), l1 = Math.min(H * (.95 + R() * .05), (q.b == null ? b : q.b) + (R() - .5) * 130); if (l1 - l0 < 40) continue;
        const k = (R() - .5) * .06, p = (l, y) => [m + l * c - y * t, m + l * t + y * c], [x0, y0] = p(l0, y - k * 400), [x1, y1] = p(l1, y + k * 400); all.push(...P.stroke(x0, y0, x1, y1, Object.assign({ bow: (R() - .5) * 46 }, q, { w: (q.w || 14) * (.82 + R() * .4) }))); }
      return all;
    },
    /* where will the growth be? run it without painting, so the medium under it can be changed first */
    twice(f) { dry = true; keepT = T0; const t = f(); dry = !!plan; return t; }, redo(f) { T0 = keepT; return f(); },
    singles(l, c, o) { l.forEach(([x, y, r]) => P.colony(x, y, r, c, o)); return l; },
    /* flat things lying on the agar (paper, strips): height only; the print goes on the canvas in `over` */
    slab(cx, cy, w, h, ang, H) { if (dry) return; const c = Math.cos(ang), n = Math.sin(ang), B = Math.hypot(w, h) / 2 + 3; for (let j = Math.max(0, (cy - B) * s | 0); j < Math.min(N, (cy + B) * s); j++) for (let i = Math.max(0, (cx - B) * s | 0); i < Math.min(N, (cx + B) * s); i++) { const x = i / s - cx, y = j / s - cy, u = Math.abs(x * c + y * n) - w / 2, v = Math.abs(-x * n + y * c) - h / 2, d = Math.max(u, v); if (d < 0) { const q = (j * N + i) * 2; hm[q] = H * Math.min(1, -d / 3); hm[q + 1] = 1; } } },
    coin(cx, cy, r, H) { if (dry) return; for (let j = (cy - r) * s | 0; j < (cy + r) * s; j++) for (let i = (cx - r) * s | 0; i < (cx + r) * s; i++) { const d = r - Math.hypot(i / s - cx, j / s - cy); if (d > 0) { const q = (j * N + i) * 2; hm[q] = H * Math.min(1, d / 3.5) * (1 + .05 * nz(i / s / 3, j / s / 3)); hm[q + 1] = 1; } } },
    /* even lawn: fine merged growth with the swab's direction showing */
    /* even lawn of merged growth: the swab's strokes, a fine grain, and tiny separate colonies where a drug thins it out */
    lawn(c, a, ang, keep, st = .3) {
      if (dry) return; const u = Math.cos(ang), v = Math.sin(ang);
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const X = x / s, Y = y / s; let k = keep ? keep(X, Y) : 1; if (k <= 0) continue;
        const m = Math.min(1, cel(X / 5.2, Y / 5.2) * 2); if (k < 1) { k = sst(m * .9 - .12, m * .9 + .12, k); if (k <= 0) continue; }
        const p = X * u + Y * v, w = -X * v + Y * u + 9 * nz(p / 260, 4), g = nz(w / 9, p / 520), g2 = nz(w / 34, p / 900), line = sst(.52, .8, nz(w / 15 + 40, p / 1400)), e = Math.max(0, Math.min(1, k * a * (.86 + st * (.3 * g + .35 * g2) - .16 * m - st * .55 * line))), q = y * N + x, o = q * 4, t = 1 + .07 * g + .05 * nz(X / 3, Y / 3) - .07 * m;
        col[o] += (c[0] * t - col[o]) * e; col[o + 1] += (c[1] * t - col[o + 1]) * e; col[o + 2] += (c[2] * t - col[o + 2]) * e; hm[q * 2] = Math.max(hm[q * 2], k * (.0024 - .0011 * m + .0006 * g - .0004 * line)); hm[q * 2 + 1] = Math.max(hm[q * 2 + 1], e);
      }
    },
    /* foam: clear domes with a bright rim, packed together */
    foam(list, c) {
      if (dry) return;
      list.forEach(([X, Y, r]) => { const x = X * s, y = Y * s, q = r * s; for (let j = Math.max(0, y - q | 0); j <= Math.min(N - 1, y + q); j++) for (let i = Math.max(0, x - q | 0); i <= Math.min(N - 1, x + q); i++) { const d = Math.hypot(i - x, j - y) / q; if (d >= 1) continue; const w = j * N + i, e = Math.sqrt(1 - d * d); hm[w * 2] = r / 1060 * .55 * e + .002; const f = sst(.6, .95, d) * .85 + (r < 20 ? .3 : .02), k = r > 30 ? 1 - .3 * (1 - d) : 1; for (let z = 0; z < 3; z++) { const o = w * 4 + z; col[o] *= k; col[o] += (c[z] - col[o]) * f; } hm[w * 2 + 1] = f * .5; } });
    },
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
  // γ, after the photos: pinkish see-through growth, crossed streaks on one side, beads running off, the red untouched
  gamma: [[176, 8, 20], .97, .1, 6, p => {
    const c = [214, 134, 142], cc = [234, 184, 184], co = { h: .3, al: .8, rim: .3, hi: .16, k: .62 };
    p.hatch(1.34, -850, 40, 13, -820, 820, { w: 13, r: 8, d0: 1, d1: .82, c, cc, co, h: .0075, al: .72 });
    p.hatch(2.72, -600, 72, 14, -760, 720, f => ({ w: 8, r: 8, d0: .95, d1: .1, c, cc, co, h: .0065, al: .68, big: 2.1, b: 740 - 420 * f }));
    p.hatch(2.35, 250, 74, 4, -120, 560, { w: 9, r: 8, d0: .3, d1: .06, c, cc, co, big: 2.4 });
  }],
  // β, after the photos: colonies browner than the wide clear orange band around them, sharp band edges
  beta: [[150, 12, 6], .95, .14, 7, p => {
    const c = [186, 92, 28], cc = [160, 78, 30], co = { h: .28, al: .9, rim: .34, hi: .3, k: .62 }, sets = [
      [1.5, 850, -39, 15, -880, 860, { w: 11, r: 6.5, d0: 1, d1: .9, c, cc, co, h: .008, al: .62 }],
      [-.24, -800, 82, 10, -180, 830, f => ({ w: 9, r: 7, d0: .9, d1: .55, c, cc, co, h: .009, al: .7, big: 1.6, a: f > .8 ? 40 : -190 })],
      [1.42, -760, 104, 7, 190, 720, f => ({ w: 6, r: 7.5, d0: .62, d1: .26, c, cc, co, h: .009, al: .7, big: 1.9, b: 640 + 120 * f, lone: .8 })]];
    const run = () => sets.flatMap(a => p.hatch(...a)), one = [[930, 1290, 15], [905, 1640, 15], [1130, 1360, 14], [1010, 1480, 12]];
    const t = p.twice(run); p.zone([...t, ...one].map(([x, y, r]) => [x, y, r + 27]), [232, 122, 46], 1, .97, .16, .05, 1024); p.redo(run); p.singles(one, cc, co);
  }],
  // α, after the photo: no clearing at all; the blood turns murky olive over the growth and fades out, colonies hardly show
  alpha: [[166, 22, 12], .95, .1, 8, p => {
    const c = [78, 74, 14], cc = [58, 60, 20], co = { h: .16, al: .7, k: .6, rim: .1, hi: .1 };
    const run = () => [...p.hatch(1.57, -880, 38, 15, -860, 860, { w: 13, r: 5, d0: 1, d1: .95, c, cc, co, h: .0028, al: .36, grain: .5 }),
      ...p.hatch(3.08, 660, -74, 8, -420, 640, f => ({ w: 7, r: 6, d0: .85, d1: .08, c, cc, co, h: .005, al: .5, big: 1.8, b: 660 - 260 * f }))];
    const t = p.twice(run); p.zone(t.map(([x, y, r]) => [x, y, r + 74]), [92, 90, 16], 0, .95, .92, .14, 256); p.zone(t.map(([x, y, r]) => [x, y, r + 22]), [80, 82, 12], 0, .4, .8, .1); p.redo(run);
  }],
  // mannitol fermented: the pink medium itself has gone yellow around the growth, a pink patch is left
  msa: [[206, 62, 84], .72, .15, 9, p => {
    const c = [214, 190, 48], cc = [238, 218, 92], co = { h: .3, al: .92, hi: .2 };
    const A = () => [...p.hatch(.04, -860, 47, 12, -760, 760, { w: 16, r: 8, d0: 1, d1: .92, c, cc, co, h: .009 }), ...p.hatch(.93, -800, 50, 9, -640, 860, { w: 15, r: 8, d0: 1, d1: .85, c, cc, co, h: .009 }),
      ...p.hatch(1.86, -470, 64, 10, 260, 860, f => ({ w: 12, r: 8, d0: .95 - .4 * f, d1: .5 - .3 * f, c, cc, co, h: .008, a: 240 + 200 * f }))], B = () => p.hatch(3.02, -470, 62, 8, -120, 720, { w: 9, r: 6, d0: .42, d1: .1, c, cc, co, big: 1.7 });
    const run = () => [A(), B()], t = p.twice(run); p.zone(t[0].filter((x, i) => i % 3 === 0).map(([x, y]) => [x, y, 255]), [206, 188, 40], .12, .97, .95, .3, 256); p.zone(t[1].map(([x, y, r]) => [x, y, r + 26]), [214, 150, 40], .05, .5, .9, .1, 256); p.redo(run);
  }],
  // golden pigment: thick opaque ridges with clean agar between them, tight rows, then scattered golden dots
  gold: [[150, 146, 112], .36, .12, 10, p => {
    const c = [214, 164, 58], cc = [236, 182, 62], co = { h: .32, al: .98, hi: .18, rim: .26 };
    p.hatch(2.2, 830, -66, 12, -860, 760, f => ({ w: 23, r: 9, d0: 1, d1: .96, c, cc, co, h: .0125, al: .97, b: 760 - 260 * f }));
    p.hatch(.12, -770, 48, 12, 130, 860, f => ({ w: 13, r: 9, d0: 1 - .35 * f, d1: .8 - .35 * f, c, cc, co, h: .010, al: .96, a: 60 + 160 * f }));
    p.hatch(1.8, -760, 84, 15, 130, 860, { w: 22, r: 10, d0: .34, d1: .16, c, cc, co, big: 1.75, gr: .3, a: 150 });
  }],
  // Neisseria: glossy, almost colourless drops, so the brown shows through them; the loop's scratches catch the light
  neiss: [[98, 50, 24], .98, .02, 11, p => {
    const c = [142, 92, 52], cc = [156, 108, 66], co = { h: .3, al: .42, k: .68, rim: .34, hi: .24, wob: .06 };
    p.hatch(.1, -850, 37, 11, -720, -60, f => ({ w: 9, r: 9, d0: .95, d1: .5, c, cc, co, h: .007, al: .4, a: -740, b: -60 + 120 * f }));
    p.hatch(1.5, -850, 44, 11, -640, 800, f => ({ w: 10, r: 10, d0: .9 - .3 * f, d1: .62 - .25 * f, c, cc, co, h: .007, al: .4, gr: .9, big: 1.8 }));
    p.hatch(3.02, -800, 76, 10, -360, 760, f => ({ w: 11, r: 10, d0: .36, d1: .04, c, cc, co, gr: 1.6, big: 2.5, lone: 1.7 }));
  }],
  // Candida: big, soft, opaque cream mounds with a dull surface
  candida: [[176, 146, 52], .56, .72, 12, p => {
    const c = [240, 224, 176], cc = [248, 236, 198], co = { h: .4, al: 1, k: .5, rim: .16, tex: .04, wob: .055, hi: .06 }, o = { c, cc, co, al: 1, gr: .25 };
    p.hatch(1.55, 770, -62, 3, -640, 440, f => Object.assign({ w: 27, r: 19, d0: .96 - .25 * f, d1: 1 - .2 * f, h: .02, big: 1.5 }, o));
    p.hatch(1.5, 560, 0, 1, -600, 330, Object.assign({ w: 26, r: 20, d0: .4, d1: .3, big: 1.5 }, o)); p.hatch(1.6, 880, 0, 1, -180, 260, Object.assign({ w: 20, r: 18, d0: .45, d1: .4 }, o));
    p.hatch(.4, 800, -72, 5, -780, 560, f => Object.assign({ w: 28 - 8 * f, r: 18, d0: 1, d1: .92 - .35 * f, h: .02, big: 1.6 }, o));
    p.hatch(.4, 400, -90, 2, -500, 640, f => Object.assign({ w: 10, r: 21, d0: .5 - .2 * f, d1: .34, big: 1.9, lone: 1.2 }, o));
    p.hatch(.03, -790, 78, 2, -420, 420, f => Object.assign({ w: 22, r: 24, d0: .9 - .55 * f, d1: .4 - .2 * f, h: .02, big: 1.8 }, o));
    p.singles([[1165, 760, 44], [1232, 650, 42], [1090, 1330, 30]], cc, co);
  }],
  // discs where the college photo has them; two with no clear ring (resistant)
  disc: [[54, 68, 54], .62, .5, 13, p => {
    const d = [[30, -640, 236], [480, -468, 122], [670, -12, 0], [498, 432, 150], [24, 624, 0], [-420, 432, 112], [-618, -12, 116], [-432, -462, 128]].map(([x, y, z]) => [1024 + x, 1024 + y, z]);
    p.lawn([134, 148, 98], .97, 1.53, (x, y) => { let k = 1; for (const [a, b, z] of d) { const e = (x - a) * (x - a) + (y - b) * (y - b); if (z && e < (z + 30) * (z + 30)) k = Math.min(k, fromTo(Math.sqrt(e) + 7 * nz(x / 17, y / 17), z - 12, z + 16)); } return k; }, .24);
    d.forEach(([x, y], i) => { p.coin(x, y, 62, .022); p.over.push(g => { g.fillStyle = '#F1EFE6'; g.beginPath(); g.arc(x, y, 62, 0, 7); g.fill(); for (let q = 0; q < 260; q++) { const a = p.R() * 6.283, r = Math.sqrt(p.R()) * 58; g.fillStyle = `rgba(${p.R() < .5 ? '110,104,84' : '255,255,255'},.10)`; g.fillRect(x + Math.cos(a) * r, y + Math.sin(a) * r, 5 + p.R() * 9, 1.6); } g.strokeStyle = 'rgba(80,76,60,.35)'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 60.5, 0, 7); g.stroke(); g.fillStyle = '#33323A'; g.font = '700 34px Arial'; g.textAlign = 'center'; g.save(); g.translate(x, y); g.rotate(i * .8); g.fillText([10, 30, 5, 15, 30, 10, 25, 5][i], 0, 12); g.restore(); }); });
  }],
  etest: [[142, 12, 18], .96, .5, 14, p => {
    const S = [[-1.571, 1], [.52, .62], [2.62, .8]].map(([a, w]) => [a, w, Math.cos(a), Math.sin(a)]);
    p.lawn([236, 204, 190], .97, .62, (x, y) => { let k = 1; for (const [, w, c, n] of S) { const X = x - 1024, Y = y - 1024, u = X * c + Y * n, v = -X * n + Y * c; if (u > 250) { const t = (u - 250) / 690, e = w * 330 * Math.pow(t, .62) * (1.12 - .3 * t); k = Math.min(k, fromTo(Math.abs(v) + 13 * nz(x / 13, y / 13) + 6 * nz(x / 5, y / 5), e - 8, e + 16)); } } return k; }, .3);
    S.forEach(([a]) => { const L = 800, c = 130 + L / 2; p.slab(1024 + Math.cos(a) * c, 1024 + Math.sin(a) * c, L, 88, a, .009); p.over.push(g => { g.save(); g.translate(1024, 1024); g.rotate(a); g.fillStyle = '#F5F2EA'; g.fillRect(130, -44, L, 88); g.fillStyle = '#231F1E'; g.font = '700 19px Arial'; for (let i = 0; i < 30; i++) { const x = 150 + i * 22; g.fillRect(x, -44, 2.4, i % 2 ? 15 : 24); g.fillRect(x, i % 2 ? 29 : 20, 2.4, i % 2 ? 15 : 24); if (i % 2 === 0) { g.save(); g.translate(x + 5, 0); g.rotate(1.571); g.textAlign = 'center'; g.fillText(['.016', '.03', '.06', '.12', '.25', '.5', '1', '2', '4', '8', '16', '32', '64', '128', '256'][i / 2], 0, 3); g.restore(); } } g.fillRect(836, -44, 16, 88); g.restore(); }); });
  }],
  cat: [[62, 78, 68], .55, .2, 15, p => { // a wide smear with finger-like ends, and peroxide foaming on part of it
    const c = [142, 154, 116];
    for (let q = 0; q < 13; q++) { const y = 470 + q * 88; p.stroke(330 + p.R() * 190 + (q === 3 || q === 4 ? 90 : 0), y + (p.R() - .5) * 20, 1180 + p.R() * 330 - Math.abs(q - 6) * 20, y - 50 + p.R() * 60, { w: 54, r: 7, d0: 1, d1: .9, c, cc: [160, 170, 128], co: { h: .1, al: .5 }, h: .0042, al: .62, grain: .45, gr: .3, bow: 30 }); }
    p.zone([[1290, 880, 500]], [120, 146, 128], .3, .75, .25);
    const B = []; for (let t = 0; t < 6500 && B.length < 760; t++) { const a = p.R() * 6.283, d = Math.sqrt(p.R()) * 440, big = Math.cos(a) > -.2, r = t < 60 ? (big ? 48 : 30) + p.R() * 34 : t < 600 ? 20 + p.R() * 24 : 6 + p.R() * 12, x = 1290 + Math.cos(a) * d, y = 880 + Math.sin(a) * d; if (B.some(b => Math.hypot(b[0] - x, b[1] - y) < (b[2] + r) * .93)) continue; B.push([x, y, r]); }
    p.foam(B, [220, 240, 232]);
  }],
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
  if (PW) return PW; const src = `const rnd3=${rnd3},mkNZ=${mkNZ},NZ=mkNZ(),sst=${sst},fromTo=${fromTo};${nz}\n${cel}\n${plateMap}\nconst F={${Object.keys(PLATES).filter(k => PLATES[k][4]).map(k => `${k}:${PLATES[k][4]}`).join(',')}};onmessage=e=>{const {key,N,base,seed}=e.data,p=plateMap(N,base,seed);if(F[key])F[key](p);postMessage({key,col:p.col,hm:p.hm},[p.col.buffer,p.hm.buffer])}`;
  const w = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' }))); PW = { w, wait: {} };
  w.onmessage = e => { const f = PW.wait[e.data.key]; delete PW.wait[e.data.key]; if (f) f[0](e.data); }; w.onerror = () => { const all = Object.values(PW.wait); PW.wait = {}; PW.dead = 1; all.forEach(f => f[1]()); };
  return PW;
}
function paintPlate(key) {
  if (PAINT.has(key)) return PAINT.get(key);
  const [base, , , seed, paint] = PLATES[key], N = plateN(), here = () => { const p = plateMap(N, base, seed); if (paint) paint(p); return { col: p.col, hm: p.hm }; };
  const job = new Promise((ok, no) => { try { const P = plateWorker(); if (P.dead) return no(); P.wait[key] = [ok, no]; P.w.postMessage({ key, N, base, seed }); } catch (x) { no(); } }).catch(here).then(m => { const p = plateMap(N, base, seed, 1); if (paint) paint(p); return { N, s: p.s, col: m.col, hm: m.hm, over: p.over }; });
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
  const home = { y: .5, p: .98, d: 2.62 };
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
