"""Flatten the real plate photos into round maps for the 3D lab: python -I tools/plates.py [key ...]
img/3d/<key>.webp is the colour seen from straight above; <key>_h.webp holds relief (red), growth (green), cleared agar (blue)."""
import sys, math, pathlib, numpy as np
from PIL import Image
R = pathlib.Path(__file__).resolve().parent.parent; OUT = R / 'img' / '3d'; N = 2048
yy, xx = np.mgrid[0:N, 0:N].astype(np.float32); U = (xx + .5) / N * 2 - 1; V = (yy + .5) / N * 2 - 1; RR = np.sqrt(U * U + V * V); AN = np.degrees(np.arctan2(V, U))
def box(a, r):
    r = max(1, int(round(r)))
    for ax in (0, 1):
        p = [(0, 0)] * a.ndim; p[ax] = (r + 1, r); c = np.cumsum(np.pad(a, p, mode='edge'), axis=ax, dtype=np.float64); n = a.shape[ax]; k = 2 * r + 1
        a = ((np.take(c, range(k, n + k), ax) - np.take(c, range(0, n), ax)) / k).astype(np.float32)
    return a
def blur(a, s):  # three boxes are close to a gaussian; wide ones run on a small copy
    if s >= 6:
        q = 8 if s >= 24 else 4 if s >= 12 else 2; h = a.shape[0]; b = a.reshape(h // q, q, h // q, q, *a.shape[2:]).mean((1, 3)); return up(blur(b, s / q) if s / q < 24 else blur(b, 23), h)
    for _ in range(3): a = box(a, s)
    return a
def up(b, N=N):
    f = [np.asarray(Image.fromarray(c).resize((N, N), Image.BICUBIC)) for c in ([b] if b.ndim == 2 else [b[..., i] for i in range(3)])]
    return f[0].astype(np.float32) if b.ndim == 2 else np.stack(f, -1).astype(np.float32)
def ss(a, b, x): x = np.clip((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x)
rng = np.random.default_rng(7)
def noise(p):  # smooth noise, about p texels per bump, -1..1
    m = int(N / p) + 2; return np.clip(np.asarray(Image.fromarray(rng.normal(size=(m, m)).astype(np.float32)).resize((N, N), Image.BICUBIC)) * .6, -1.6, 1.6)
def sample(im, x, y):  # Catmull-Rom, mirrored past the photo's edge
    h, w = im.shape[:2]; x = x - .5; y = y - .5; i = np.floor(x).astype(int); j = np.floor(y).astype(int); f = (x - i)[..., None]; g = (y - j)[..., None]
    W = lambda t: (((-t + 2) * t - 1) * t / 2, ((3 * t - 5) * t * t + 2) / 2, ((-3 * t + 4) * t + 1) * t / 2, (t - 1) * t * t / 2)
    m = lambda v, n: np.abs((v + n * 2 - 0) % (2 * n) - np.where((v % (2 * n)) >= n, 2 * n - 1, 0)).clip(0, n - 1)
    out = 0
    for b, wy in enumerate(W(g)):
        for a, wx in enumerate(W(f)): out = out + im[m(j + b - 1, h), m(i + a - 1, w)] * wx * wy
    return out.astype(np.float32)
# photo, centre x y, half width, half height, turn; all in the photo's own pixels
P = {
    'gamma': ('ml2_1_p32_gamma1', 527, 294, 392, 216, 2), 'beta': ('ml2_1_p33_beta2', 175, 174, 161, 160, 0), 'alpha': ('ml2_2_p04_alpha_hem', 281, 286, 274, 221, 3),
    'msa': ('ml2_1_p34_msa_pos1', 146, 100, 82, 71, 0), 'gold': ('ml2_1_p35_endopigment', 115, 112, 92, 98, 0), 'neiss': ('ml2_2_p06_neisseria_choc', 289, 224, 213, 172, 0),
    'candida': ('ml2_2_p19_candida_sda', 281, 277, 226, 226, 0), 'cat': ('ml2_1_p36_cat2', 117, 118, 92, 91, 0), 'disc': ('ml2_1_p38_disc_diff', 247, 163, 134, 134, 0), 'etest': ('ml2_1_p39_etest', 321, 323, 326, 326, 0),
}
def flat(k):
    f, cx, cy, ax, ay, t = P[k]; im = np.asarray(Image.open(R / 'img' / f'{f}.webp').convert('RGB')).astype(np.float32); t = math.radians(t); px = N / 2 / ((ax + ay) / 2)
    a, b = U[::2, ::2] * ax, V[::2, ::2] * ay; im = im[16:-16, 16:-16] if k == 'etest' else im
    c = sample(im, cx + a * math.cos(t) - b * math.sin(t), cy + a * math.sin(t) + b * math.cos(t)); return up(blur(c, px * (.24 if k == 'msa' else .11)) if px > 8 else c), px
lum = lambda c: c @ np.array([.3, .59, .11], np.float32)
def medium(c, g, s, skin=0):  # the agar's own colour, with the growth, the rim and any fingers left out
    w = np.clip(1 - g * 1.6, 0, 1) * (RR < (.86 if s > 50 else 1.1)) * (c[..., 0] - c[..., 1] < 38 if skin else 1) + 0.; m = (c * w[..., None]).mean((0, 1)) / w.mean(); e = .02 if s > 50 else 1e-3
    return (blur(c * w[..., None], s) + e * m) / (blur(w, s)[..., None] + e)
def grain(a=1): return 1 + a * (.018 * noise(150) + .012 * noise(9) + .014 * noise(2.6))
def sharp(c, px, a): return c + a * (c - blur(c, px * .75))
def make(k):
    c, px = flat(k); c = np.clip(c, 0, 255); L = lum(c); cl = np.zeros_like(L); fill = 1.; amp = .8; det = 1.
    if k == 'msa': c = np.clip(L[..., None] + blur(c - L[..., None], px * 1.5), 0, 255)  # smooth away the photo's colour blocks, keep its lines
    hp = lambda s: L - blur(L, s)
    if k == 'gamma': g0 = np.minimum(c[..., 1], c[..., 2]) ; g = ss(62, 96, sharp(g0, px, .8)) * ss(.955, .9, RR); g = g * ss(.25, .5, blur(g, px * 2.2))
    elif k == 'beta': z = ss(52, 96, c[..., 1]); cl = z; g = ss(5, 17, -hp(px * 3.2)) * ss(.5, .9, blur(z, px)) * ss(.96, .93, RR); fill = 0; amp = .5
    elif k == 'alpha': gr = c[..., 0] - c[..., 1]; z = ss(150, 40, gr); g = ss(3.5, 11, -hp(px * 7)) * ss(.05, .4, z) * ss(.9, .8, RR); fill = 0; amp = .4
    elif k == 'msa': g = ss(6, 22, sharp(hp(px * 5), px, .5)) * ss(.965, .93, RR); fill = 0
    elif k == 'gold': g = ss(26, 60, sharp(L - blur(np.minimum(L, 105), px * 14), px, .8)) * ss(.975, .955, RR) * ss(40, 28, c[..., 0] - c[..., 1]) * (1 - (RR > .9) * (V > .55))
    elif k == 'neiss': g = ss(4, 15, blur(np.abs(hp(px * 6)), px * .9)) * ss(.985, .95, RR); fill = 0
    elif k == 'candida': g = ss(150, 182, sharp(L, px, .8)) * ss(.985, .97, RR); g = g * ss(.34, .5, blur(g, px * 1.5)) * (1 - ((AN > 22) & (AN < 52) & (RR > .89) | (AN > 106) & (AN < 139) & (RR > .875))); amp = 1.3
    elif k == 'cat': g = ss(-6, 14, hp(px * 22)) * ss(.985, .95, RR); fill = 0; amp = .7
    elif k == 'disc': g = ss(-30, -16, hp(px * 22)); fill = 0; amp = .16; det = .5
    elif k == 'etest': c = c * .9; g = ss(100, 150, sharp(c[..., 1], px, .5)); fill = 0; amp = .3; det = .6
    M = medium(c, g, 60 if fill else px * 3, k == 'gold'); s = sharp(c, px, .9); bg = M * fill + s * (1 - fill)
    gg = g[..., None]; bump = noise(max(7, px * .8)) + .6 * noise(4.5); tex = (1 + det * g * (.024 * bump + .02 * noise(2.2)))[..., None] * grain(.8)[..., None]
    col = (bg * (1 - gg) + s * gg) * tex
    d = blur(g, max(2, px * .55)); hh = amp * (np.sqrt(np.clip(d, 0, 1)) * .62 * (g > .02) + np.clip(blur(hp(px * 2.2), 2), -30, 30) / 90 * g * (0 if k in ('beta', 'alpha') else 1) + det * g * .05 * bump)
    h8 = np.stack([np.clip(blur(hh, 2) * 160, 0, 255), g * 255, cl * 255], -1)
    OUT.mkdir(exist_ok=True); Image.fromarray(np.clip(col, 0, 255).astype(np.uint8)).save(OUT / f'{k}.webp', quality=84, method=5); Image.fromarray(h8.astype(np.uint8)).save(OUT / f'{k}_h.webp', quality=88, method=5)
    print(k, 'px', round(px, 1), 'growth', round(float(g[RR < 1].mean()), 3), [round((OUT / f'{k}{e}.webp').stat().st_size / 1024) for e in ('', '_h')], flush=True)
for k in (sys.argv[1:] or P): make(k)
