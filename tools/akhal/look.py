"""Pictures of the horse without a browser: textures, normal maps, metal, sun, sky and shadow.
Only for judging shape and seams; the game's own light and material are something else."""
import sys, pathlib
import numpy as np, cv2
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / 'dragon-look'))
from preview import _raster, unit, save, grid  # noqa: E402  (our own rasteriser)


def tex(im, uv, wrap=True):
    """bilinear; im float h,w,c, row 0 = v 0"""
    h, w = im.shape[:2]; x = uv[:, 0] * w - .5; y = uv[:, 1] * h - .5; x0 = np.floor(x).astype(int); y0 = np.floor(y).astype(int); fx = (x - x0)[:, None]; fy = (y - y0)[:, None]
    g = (lambda a, n: a % n) if wrap else (lambda a, n: np.clip(a, 0, n - 1)); a, b, c, d = g(x0, w), g(x0 + 1, w), g(y0, h), g(y0 + 1, h)
    return (im[c, a] * (1 - fx) + im[c, b] * fx) * (1 - fy) + (im[d, a] * (1 - fx) + im[d, b] * fx) * fy


def frames(P, uv, T, N, tri):
    """the tangent frame three.js derives from the picture places: columns T, B (toward +u, +v), N"""
    e1 = P[T[tri, 1]] - P[T[tri, 0]]; e2 = P[T[tri, 2]] - P[T[tri, 0]]; a = uv[T[tri, 1]] - uv[T[tri, 0]]; b = uv[T[tri, 2]] - uv[T[tri, 0]]
    g = np.cross(e1, e2); s = np.sign(np.einsum('ij,ij->i', g, N)); s[s == 0] = 1; p1 = np.cross(e2, N); p2 = np.cross(N, e1); det = np.einsum('ij,ij->i', e1, p1)  # dual basis of (e1, e2) in the plane of N
    det = np.where(np.abs(det) < 1e-20, 1e-20, det)[:, None]; du = (p1 * a[:, :1] + p2 * b[:, :1]) / det; dv = (p1 * a[:, 1:] + p2 * b[:, 1:]) / det
    m = np.sqrt(np.maximum(np.einsum('ij,ij->i', du, du), np.einsum('ij,ij->i', dv, dv)))[:, None]; m = np.maximum(m, 1e-12); return du / m, dv / m


def srgb(x): return np.clip(x, 0, 1) ** 2.2


def shot(parts, eye, at, fov=30, size=(1600, 900), sun=(.55, .75, .55), aa=2, bg=(.62, .72, .82), exposure=1.0, ground=True, flat=False, warm=(2.4, 2.2, 1.9)):
    """parts: dicts p, n, i, uv, rgb (image 0..1 srgb or 3-tuple), normal (image), nscale, rough, metal (image or number), cut (alpha image, limit), gleam"""
    w, h = size[0] * aa, size[1] * aa; P, N, U, I, W = [], [], [], [], []; k0 = 0
    for k, q in enumerate(parts):
        P.append(q['p']); N.append(q['n']); U.append(q.get('uv', np.zeros((len(q['p']), 2)))); I.append(np.asarray(q['i']) + k0); W.append(np.full(len(q['i']), k)); k0 += len(q['p'])
    if ground:
        P.append(np.array([[-8, 0, -8], [8, 0, -8], [8, 0, 8], [-8, 0, 8.]])); N.append(np.tile([0, 1., 0], (4, 1))); U.append(np.zeros((4, 2))); I.append(np.array([[0, 2, 1], [0, 3, 2]]) + k0); W.append(np.full(2, -1))
    P, N, U, I, W = np.concatenate(P).astype(float), np.concatenate(N).astype(float), np.concatenate(U).astype(float), np.concatenate(I).astype(np.int64), np.concatenate(W)
    eye, at = np.array(eye, float), np.array(at, float); f = unit(at - eye); r = unit(np.cross(f, [0, 1., 0])); u = np.cross(r, f); q = P - eye; z = q @ f; s = h / 2 / np.tan(np.radians(fov) / 2); zz = np.maximum(z, 1e-3)
    S = np.stack([w / 2 + (q @ r) / zz * s, h / 2 - (q @ u) / zz * s, z], 1); keep = np.ones(len(I), bool); L = unit(np.array(sun, float))
    zb = np.zeros((h, w)); tb = np.full((h, w), -1, np.int64); bb = np.zeros((h, w, 3)); _raster(S, I, w, h, zb, tb, bb)
    for k, q in enumerate(parts):                      # cut-out hair: draw it apart and lay the kept points over the picture
        if 'cut' not in q: continue
        solid = I[W != k]; z0 = np.zeros((h, w)); t0 = np.full((h, w), -1, np.int64); b0 = np.zeros((h, w, 3)); _raster(S, solid, w, h, z0, t0, b0); idx = np.flatnonzero(W != k); t0 = np.where(t0 >= 0, idx[t0], -1); hair = np.flatnonzero(W == k); left = hair
        for turn in range(5):                          # peel: up to five layers
            z1 = np.zeros((h, w)); t1 = np.full((h, w), -1, np.int64); b1 = np.zeros((h, w, 3)); _raster(S, I[hair][turn % 1::1] if turn == 0 else I[hair][np.random.default_rng(turn).permutation(len(hair))[:len(hair) * (5 - turn) // 5]], w, h, z1, t1, b1)
            sel = hair if turn == 0 else hair[np.random.default_rng(turn).permutation(len(hair))[:len(hair) * (5 - turn) // 5]]; m = (t1 >= 0) & (z1 > z0)
            if not m.any(): break
            tt = sel[t1[m]]; uv = np.einsum('nk,nkj->nj', b1[m], U[I[tt]]); ok = tex(q['cut'][0][..., None], uv)[:, 0] > q['cut'][1]; yy, xx = np.nonzero(m); yy, xx, tt, bz = yy[ok], xx[ok], tt[ok], b1[m][ok]; z0[yy, xx] = z1[yy, xx]; t0[yy, xx] = tt; b0[yy, xx] = bz
        zb, tb, bb = z0, t0, b0
    m = tb >= 0; t = tb[m]; b = bb[m]; V = I[t]; get = lambda a: np.einsum('nk,nkj->nj', b, a[V]); p = get(P); n = unit(get(N)); uv = get(U); who = W[t]; v = unit(eye - p)
    c = np.full((len(p), 3), 0.); ro = np.ones(len(p)); me = np.zeros(len(p)); coat = np.zeros(len(p)); c[who < 0] = (.16, .20, .09)
    for k, q in enumerate(parts):
        a = who == k
        if not a.any(): continue
        x = q.get('rgb', (.5, .5, .5)); c[a] = srgb(tex(x, uv[a])[:, :3]) if isinstance(x, np.ndarray) and x.ndim == 3 else np.asarray(x, float)
        for name, to in (('rough', ro), ('metal', me)):
            x = q.get(name, 1 if name == 'rough' else 0); to[a] = tex(x[..., None], uv[a])[:, 0] if isinstance(x, np.ndarray) else x
        coat[a] = q.get('clear', 0)
        if 'normal' in q:
            du, dv = frames(P, U, I, n[a], t[a]); y = tex(q['normal'], uv[a])[:, :3] * 2 - 1; y[:, :2] *= q.get('nscale', 1); n[a] = unit(du * y[:, :1] - dv * y[:, 1:2] + n[a] * y[:, 2:])
    fl = (n * v).sum(1) < 0; two = np.array([bool(q.get('two')) for q in parts] + [False])[who]; n[fl & two] *= -1
    a = unit(np.cross(L, [0, 0, 1.])); e = np.cross(L, a); sw = 2400; sc = sw / 6; SS = np.stack([(P @ a + 3) * sc, (P @ e + 3) * sc, 10 - P @ L], 1); sz = np.zeros((sw, sw)); st = np.full((sw, sw), -1, np.int64); sb = np.zeros((sw, sw, 3)); _raster(SS, I[W >= 0], sw, sw, sz, st, sb)
    d = 10 - (p + n * .012) @ L; lit = np.zeros(len(p)); X = (p @ a + 3) * sc; Y = (p @ e + 3) * sc
    for ox in (-1.5, 0, 1.5):
        for oy in (-1.5, 0, 1.5): xi, yi = np.clip((X + ox).astype(int), 0, sw - 1), np.clip((Y + oy).astype(int), 0, sw - 1); lit += (1 / np.maximum(sz[yi, xi], 1e-6) > d - .008) | (sz[yi, xi] == 0)
    lit /= 9; al = np.clip(ro, .06, 1)[:, None] ** 2; F0 = .04 * (1 - me[:, None]) + c * me[:, None]; dif = c * (1 - me[:, None]); nl = (np.maximum(n @ L, 0) * lit)[:, None]; H = unit(v + L); nh = np.clip((n * H).sum(1), 0, 1)[:, None]; nv = np.clip((n * v).sum(1), .05, 1)[:, None]; vh = np.clip((v * H).sum(1), 0, 1)[:, None]
    D = al ** 2 / (np.pi * ((nh ** 2) * (al ** 2 - 1) + 1) ** 2); F = F0 + (1 - F0) * (1 - vh) ** 5; G = .5 / np.maximum(nl * np.sqrt(nv * nv * (1 - al ** 2) + al ** 2) + nv * np.sqrt(nl * nl * (1 - al ** 2) + al ** 2), .05); sunc = np.array(warm)
    sky = (.5 + .5 * n[:, 1])[:, None]; amb = np.array([.42, .52, .66]) * sky + np.array([.22, .22, .15]) * (1 - sky); rf = 2 * (n * v).sum(1, keepdims=True) * n - v; rs = (.5 + .5 * rf[:, 1])[:, None]; rs = rs * (1 - al * .6) + sky * al * .6; env = np.array([.55, .66, .82]) * rs ** 1.4 + np.array([.20, .20, .13]) * (1 - rs)
    out = dif * (amb * .85 + nl * sunc) + D * F * G * nl * sunc * np.pi * .8 + env * (F0 + (np.maximum(1 - al, F0) - F0) * (1 - nv) ** 5)
    if coat.any(): cd = .0025 / (np.pi * ((nh ** 2) * (.0025 - 1) + 1) ** 2); fc = (.04 + .96 * (1 - nv) ** 5) * coat[:, None]; out = out * (1 - fc) + fc * env + coat[:, None] * cd * .04 * nl * sunc
    if flat: out = c
    img = np.ones((h, w, 3)) * np.array(bg); img[m] = out * exposure; x = np.maximum(img, 0)
    if not flat: x[m] = (x[m] * (2.51 * x[m] + .03)) / (x[m] * (2.43 * x[m] + .59) + .14)
    return (cv2.resize((np.clip(x, 0, 1) ** (1 / 2.2)).astype(np.float32), size, interpolation=cv2.INTER_AREA) * 255).astype(np.uint8)


VIEWS = dict(side=((5.6, 1.35, .2), (0, 1.08, .2), 28), left=((-5.6, 1.35, .2), (0, 1.08, .2), 28), three=((3.3, 1.7, 4.6), (0, 1.12, .25), 28), front=((.0, 1.5, 5.8), (0, 1.12, .3), 26), behind=((2.4, 1.6, -5.2), (0, 1.05, .0), 28), head=((1.5, 1.95, 1.9), (0, 1.86, 1.27), 28), eye=((.62, 1.95, 1.5), (.05, 1.93, 1.22), 26), neck=((2.3, 1.9, 1.3), (0, 1.6, .75), 30), under=((2.6, .55, -.2), (0, .95, -.25), 34), top=((.5, 4.2, -.3), (0, 1.4, .2), 40))
