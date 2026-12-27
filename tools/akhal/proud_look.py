"""Pictures of the proud horse without a browser, with hair that is cut out hair by hair (look.py cannot do that).
python3 -I tools/akhal/proud_look.py OUT.jpg black|white [view ...]   - of the packed akhal-proud.glb, standing
Only for judging shape, fall and cover; the game's own light and materials are something else."""
import sys, pathlib
sys.path[:0] = [str(pathlib.Path(__file__).resolve().parent)]
import numpy as np, cv2
from numba import njit
import look
from look import _raster, unit, srgb, tex


@njit(cache=True)
def _strands(S, T, U, A, cut, w, h, zb, tb, bb):
    H, W = A.shape
    for t in range(T.shape[0]):
        a, b, c = T[t]
        if S[a, 2] < .05 or S[b, 2] < .05 or S[c, 2] < .05: continue
        x0, y0 = S[a, 0], S[a, 1]; x1, y1 = S[b, 0], S[b, 1]; x2, y2 = S[c, 0], S[c, 1]; det = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0)
        if abs(det) < 1e-9: continue
        for y in range(max(0, int(min(y0, y1, y2))), min(h - 1, int(max(y0, y1, y2)) + 1) + 1):
            for x in range(max(0, int(min(x0, x1, x2))), min(w - 1, int(max(x0, x1, x2)) + 1) + 1):
                px, py = x + .5, y + .5; u = ((px - x0) * (y2 - y0) - (x2 - x0) * (py - y0)) / det; v = ((x1 - x0) * (py - y0) - (px - x0) * (y1 - y0)) / det
                if u < 0 or v < 0 or u + v > 1: continue
                iz = (1 - u - v) / S[a, 2] + u / S[b, 2] + v / S[c, 2]
                if iz <= zb[y, x]: continue
                p, q, r = (1 - u - v) / S[a, 2] / iz, u / S[b, 2] / iz, v / S[c, 2] / iz; i = min(max(int((U[a, 0] * p + U[b, 0] * q + U[c, 0] * r) * W), 0), W - 1); j = min(max(int((U[a, 1] * p + U[b, 1] * q + U[c, 1] * r) * H), 0), H - 1)
                if A[j, i] < cut: continue
                zb[y, x] = iz; tb[y, x] = t; bb[y, x, 0] = p; bb[y, x, 1] = q; bb[y, x, 2] = r


def shot(parts, hairs, eye, at, fov=30, size=(1000, 750), sun=(.55, .75, .55), aa=2, bg=(.62, .72, .82), warm=(2.4, 2.2, 1.9), extra=()):
    """parts as in look.shot; hairs: dict p, n, i, uv, image (rgba 0..1), rgb (linear)"""
    w, h = size[0] * aa, size[1] * aa; q = parts + list(extra); g = np.array([[x, 0, z] for x in np.linspace(-6, 6, 25) for z in np.linspace(-6, 6, 25)]); k = np.array([[i * 25 + j, i * 25 + j + 1, i * 25 + j + 25, i * 25 + j + 26] for i in range(24) for j in range(24)]); q = q + [dict(p=g, n=np.tile([0, 1., 0], (len(g), 1)), i=np.r_[k[:, [0, 1, 2]], k[:, [1, 3, 2]]], rgb=(.13, .18, .06), rough=1.)]
    P = np.concatenate([a['p'] for a in q]); N = np.concatenate([a['n'] for a in q]); U = np.concatenate([a.get('uv', np.zeros((len(a['p']), 2))) for a in q]).astype(float); o = np.cumsum([0] + [len(a['p']) for a in q]); I = np.concatenate([a['i'] + b for a, b in zip(q, o)]).astype(np.int64); who_ = np.concatenate([np.full(len(a['i']), j) for j, a in enumerate(q)])
    eye, at = np.array(eye, float), np.array(at, float); f = unit(at - eye); r = unit(np.cross(f, [0, 1., 0])); u = np.cross(r, f); s = h / 2 / np.tan(np.radians(fov) / 2); L = unit(np.array(sun, float))
    def cam(p): e = p - eye; z = e @ f; zz = np.maximum(z, 1e-3); return np.stack([w / 2 + (e @ r) / zz * s, h / 2 - (e @ u) / zz * s, z], 1)
    zb, tb, bb = np.zeros((h, w)), np.full((h, w), -1, np.int64), np.zeros((h, w, 3)); _raster(cam(P), I, w, h, zb, tb, bb); a = unit(np.cross(L, [0, 0, 1.])); e = np.cross(L, a); sw = 2600; sc = sw / 6; flat = lambda p: np.stack([(p @ a + 3) * sc, (p @ e + 3) * sc, 10 - p @ L], 1); sz, st, sb = np.zeros((sw, sw)), np.full((sw, sw), -1, np.int64), np.zeros((sw, sw, 3)); body = I[who_ < len(q) - 1]; _raster(flat(P), body, sw, sw, sz, st, sb); hz, ht, hb = np.zeros((h, w)), np.full((h, w), -1, np.int64), np.zeros((h, w, 3))
    if hairs is not None: A = hairs['image'][..., 3].astype(np.float64); T = hairs['i'].astype(np.int64); hz[:] = zb; _strands(cam(hairs['p']), T, hairs['uv'].astype(float), A, .32, w, h, hz, ht, hb); _strands(flat(hairs['p']), T, hairs['uv'].astype(float), A, .32, sw, sw, sz, st, sb)
    def lit(p, n, bias): d = 10 - (p + n * bias) @ L; o_ = np.zeros(len(p)); X, Y = (p @ a + 3) * sc, (p @ e + 3) * sc; [np.add(o_, (1 / np.maximum(sz[np.clip((Y + j).astype(int), 0, sw - 1), np.clip((X + i).astype(int), 0, sw - 1)], 1e-6) > d - .008) | (sz[np.clip((Y + j).astype(int), 0, sw - 1), np.clip((X + i).astype(int), 0, sw - 1)] == 0), out=o_, casting='unsafe') for i in (-1.6, 0, 1.6) for j in (-1.6, 0, 1.6)]; return o_ / 9
    img = np.ones((h, w, 3)) * np.array(bg); m = (tb >= 0) & (ht < 0); t = tb[m]; b = bb[m]; V = I[t]; get = lambda x: np.einsum('nk,nkj->nj', b, x[V]); p, n, uv, who, sun_ = get(P), unit(get(N)), get(U), who_[t], np.array(warm); v = unit(eye - p); c, ro = np.zeros((len(p), 3)), np.ones(len(p))
    for j, x in enumerate(q):
        z = who == j
        if not z.any(): continue
        y = x['rgb']; c[z] = srgb(tex(y, uv[z])[:, :3]) if isinstance(y, np.ndarray) and y.ndim == 3 else np.asarray(y, float); ro[z] = x.get('rough', .6)
        if 'normal' in x: du, dv = look.frames(P, U, I, n[z], t[z]); y = tex(x['normal'], uv[z])[:, :3] * 2 - 1; y[:, :2] *= x.get('nscale', 1); n[z] = unit(du * y[:, :1] - dv * y[:, 1:2] + n[z] * y[:, 2:])
    def light(c, n, v, l, al, f0):
        nl = (np.maximum(n @ L, 0) * l)[:, None]; H = unit(v + L); nh = np.clip((n * H).sum(1), 0, 1)[:, None]; nv = np.clip((n * v).sum(1), .05, 1)[:, None]; D = al ** 2 / (np.pi * (nh ** 2 * (al ** 2 - 1) + 1) ** 2); F = f0 + (1 - f0) * (1 - np.clip((v * H).sum(1), 0, 1)[:, None]) ** 5; sky = (.5 + .5 * n[:, 1])[:, None]; amb = np.array([.42, .52, .66]) * sky + np.array([.22, .22, .15]) * (1 - sky); rf = 2 * (n * v).sum(1, keepdims=True) * n - v; rs = (.5 + .5 * rf[:, 1])[:, None]; env = np.array([.55, .62, .72]) * rs ** 1.4 + np.array([.2, .2, .13]) * (1 - rs); return c * (amb * .85 + nl * sun_) + D * F * nl * sun_ * .7 + env * f0 * (1 + 5 * (1 - nv) ** 5) * (1.2 - al)
    img[m] = light(c, n, v, lit(p, n, .012), np.clip(ro, .06, 1)[:, None] ** 2, .04)
    m = ht >= 0
    if m.any():
        t, b = ht[m], hb[m]; V = T[t]; get = lambda x: np.einsum('nk,nkj->nj', b, x[V]); p, n, uv = get(hairs['p']), unit(get(hairs['n'])), get(hairs['uv']); v = unit(eye - p); n = np.where((n * v).sum(1, keepdims=True) < -.2, -n, n); along = unit(np.cross(n, get(hairs['x']))); along *= np.sign(-along[:, 1:2] + 1e-9); tone = tex(hairs['image'][..., :1].astype(float), uv, False); hang = get(hairs['hang'][:, None])
        c = (get(hairs['rgb']) if np.ndim(hairs['rgb']) == 2 else np.asarray(hairs['rgb'])) * (srgb(tone) / .40) ** 1.2 * (.62 + .45 * np.clip(hang * 2 + .3, 0, 1)); l = lit(p, n, .02); H = unit(v + L); tilt = along + n * (.12 + (tone - .64) * 1.2); th = (unit(tilt) * H).sum(1); sp = np.sqrt(np.maximum(1 - th ** 2, 0)) ** 60; nl = np.clip((n @ L) * .7 + .3, 0, 1) * l; sky = (.5 + .5 * n[:, 1])[:, None]; amb = np.array([.42, .50, .60]) * sky + np.array([.22, .22, .15]) * (1 - sky); img[m] = c * (amb * .8 + nl[:, None] * sun_ * .9) + (.05 * sp * nl)[:, None] * sun_ + np.sqrt(np.maximum(c, 0)) * (.10 * sp * nl)[:, None] * sun_
    x = np.maximum(img, 0); y = (tb >= 0) | (ht >= 0); x[y] = (x[y] * (2.51 * x[y] + .03)) / (x[y] * (2.43 * x[y] + .59) + .14); return (cv2.resize((np.clip(x, 0, 1) ** (1 / 2.2)).astype(np.float32), size, interpolation=cv2.INTER_AREA) * 255).astype(np.uint8)


VIEWS = dict(side=((5.0, 1.35, .15), (0, 1.12, .12), 30), far=((-5.0, 1.35, .15), (0, 1.12, .12), 30), three=((3.0, 1.7, 4.3), (0, 1.12, .2), 30), mane=((2.2, 1.9, 1.0), (0, 1.62, .75), 34), manefar=((-2.2, 1.9, 1.0), (0, 1.62, .75), 34), face=((1.3, 1.95, 2.1), (0, 1.85, 1.1), 28), front=((.1, 1.7, 4.6), (0, 1.25, .3), 30), legs=((1.6, .45, 1.5), (0, .25, .3), 34), hoof=((.9, .3, -.1), (.17, .13, -.55), 32), behind=((-2.4, 1.7, -4.2), (0, 1.05, -.1), 30), tail=((2.2, .9, -2.2), (0, .8, -.75), 34), top=((-.5, 2.9, -1.1), (0, 1.75, .7), 34), ride=((0, 2.45, -.05), (0, 1.95, 1.1), 62))
COAT = dict(black=((.013, .0115, .0105), (.0155, .0130, .0115)), white=((.68, .655, .61), (.62, .60, .555)))
