"""A small picture maker for looking at the dragon without a browser: sun, soft sky, shadows, gloss.

Only for judging shape and scales while drawing them; the game's own materials are in
assets/dragon-horse-skin.js.
"""
import numpy as np, cv2
from numba import njit, prange


@njit(cache=True)
def _raster(S, T, w, h, zb, tb, bb):
    for t in range(T.shape[0]):
        a, b, c = T[t]
        if S[a, 2] < .05 or S[b, 2] < .05 or S[c, 2] < .05: continue
        x0, y0 = S[a, 0], S[a, 1]; x1, y1 = S[b, 0], S[b, 1]; x2, y2 = S[c, 0], S[c, 1]
        det = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0)
        if abs(det) < 1e-9: continue
        for y in range(max(0, int(min(y0, y1, y2))), min(h - 1, int(max(y0, y1, y2)) + 1) + 1):
            for x in range(max(0, int(min(x0, x1, x2))), min(w - 1, int(max(x0, x1, x2)) + 1) + 1):
                px, py = x + .5, y + .5
                u = ((px - x0) * (y2 - y0) - (x2 - x0) * (py - y0)) / det; v = ((x1 - x0) * (py - y0) - (px - x0) * (y1 - y0)) / det
                if u < 0 or v < 0 or u + v > 1: continue
                iz = (1 - u - v) / S[a, 2] + u / S[b, 2] + v / S[c, 2]
                if iz > zb[y, x]:
                    zb[y, x] = iz; tb[y, x] = t; bb[y, x, 0] = (1 - u - v) / S[a, 2] / iz; bb[y, x, 1] = u / S[b, 2] / iz; bb[y, x, 2] = v / S[c, 2] / iz


def unit(v): return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)


class Scene:
    """Meshes given as dict(p, n, i, color(callable or array), uv?, gloss?)"""
    def __init__(self): self.parts = []
    def add(self, p, i, n=None, rgb=(.5, .5, .5), rough=.5, uv=None, shade=None, twosided=False, extra=None):
        p = np.asarray(p, float); i = np.asarray(i)
        if n is None:
            f = np.cross(p[i[:, 1]] - p[i[:, 0]], p[i[:, 2]] - p[i[:, 0]]); n = np.zeros_like(p)
            for k in range(3): np.add.at(n, i[:, k], f)
            n = unit(n)
        c = np.broadcast_to(np.asarray(rgb, float), (len(p), 3)); r = np.broadcast_to(np.asarray(rough, float), (len(p),))
        self.parts.append(dict(p=p, i=i, n=n, c=c, r=r, uv=np.zeros((len(p), 2)) if uv is None else uv, shade=shade, two=twosided, extra=extra)); return self

    def merge(self):
        at = 0; P, N, C, R, U, I, W = [], [], [], [], [], [], []
        for k, q in enumerate(self.parts):
            P.append(q['p']); N.append(q['n']); C.append(q['c']); R.append(q['r']); U.append(q['uv']); I.append(q['i'] + at); W.append(np.full(len(q['i']), k)); at += len(q['p'])
        return np.concatenate(P), np.concatenate(N), np.concatenate(C), np.concatenate(R), np.concatenate(U), np.concatenate(I).astype(np.int64), np.concatenate(W)

    def shot(self, eye, at, fov=30, size=(1200, 800), sun=(.55, .75, .55), aa=2, ground=True, bg=(.62, .72, .82), exposure=1.15):
        w, h = size[0] * aa, size[1] * aa; P, N, C, R, U, I, W = self.merge()
        if ground:
            g = np.array([[-6, 0, -6], [6, 0, -6], [6, 0, 6], [-6, 0, 6.]]); n0 = len(P); P = np.r_[P, g]; N = np.r_[N, np.tile([0, 1., 0], (4, 1))]; C = np.r_[C, np.tile([.16, .20, .09], (4, 1))]; R = np.r_[R, np.ones(4)]; U = np.r_[U, np.zeros((4, 2))]; I = np.r_[I, [[n0, n0 + 2, n0 + 1], [n0, n0 + 3, n0 + 2]]]; W = np.r_[W, [-1, -1]]
        eye, at = np.array(eye, float), np.array(at, float); f = unit(at - eye); r = unit(np.cross(f, [0, 1., 0])); u = np.cross(r, f); q = P - eye; z = q @ f; k = h / 2 / np.tan(np.radians(fov) / 2); zz = np.maximum(z, 1e-3)
        S = np.stack([w / 2 + (q @ r) / zz * k, h / 2 - (q @ u) / zz * k, z], 1); zb = np.zeros((h, w)); tb = np.full((h, w), -1, np.int64); bb = np.zeros((h, w, 3)); _raster(S, I, w, h, zb, tb, bb)
        L = unit(np.array(sun, float)); m = tb >= 0; t = tb[m]; b = bb[m]; V = I[t]; get = lambda a: np.einsum('nk,nkj->nj', b, a[V])
        p = get(P); n = unit(get(N)); c = get(C); ro = get(R[:, None])[:, 0]; uv = get(U); who = W[t]; v = unit(eye - p); face = unit(np.cross(P[V[:, 1]] - P[V[:, 0]], P[V[:, 2]] - P[V[:, 0]])); back = (face * v).sum(1) < 0
        two = np.array([q['two'] for q in self.parts] + [False]); flip = back & two[who]; n[flip] *= -1; face[flip] *= -1; trans = np.zeros((len(p), 3))
        for k_, q_ in enumerate(self.parts):
            if q_['shade']:
                s = who == k_
                if s.any(): out = q_['shade'](dict(p=p[s], n=n[s], uv=uv[s], c=c[s], r=ro[s], tri=t[s], bary=b[s], V=V[s], ex=None if q_['extra'] is None else np.einsum('nk,nkj->nj', b[s], q_['extra'][V[s] - (V[s].min() * 0) - sum(len(x['p']) for x in self.parts[:k_])]))); c[s], n[s], ro[s] = out[:3]; trans[s] = out[3] if len(out) > 3 else 0
        # sun shadow
        a = unit(np.cross(L, [0, 0, 1.])); e = np.cross(L, a); sw = 1600; lo = np.array([-3., -3.]); sc = sw / 6; SS = np.stack([(P @ a - lo[0]) * sc, (P @ e - lo[1]) * sc, 10 - P @ L], 1); sz = np.zeros((sw, sw)); st = np.full((sw, sw), -1, np.int64); sb = np.zeros((sw, sw, 3)); solid = I[W >= 0]; _raster(SS, solid, sw, sw, sz, st, sb)
        d = 10 - (p + n * .012) @ L; lit = np.zeros(len(p)); X = (p @ a - lo[0]) * sc; Y = (p @ e - lo[1]) * sc
        for ox in (-1.2, 0, 1.2):
            for oy in (-1.2, 0, 1.2):
                xi, yi = np.clip((X + ox).astype(int), 0, sw - 1), np.clip((Y + oy).astype(int), 0, sw - 1); lit += (1 / np.maximum(sz[yi, xi], 1e-6) > d - .008) | (sz[yi, xi] == 0)
        lit /= 9; nl = np.maximum(n @ L, 0) * lit; H = unit(v + L); nh = np.clip((n * H).sum(1), 0, 1); nv = np.clip((n * v).sum(1), .05, 1); al = np.clip(ro, .08, 1) ** 2; D = al ** 2 / (np.pi * ((nh ** 2) * (al ** 2 - 1) + 1) ** 2); F = .04 + .96 * (1 - np.clip((v * H).sum(1), 0, 1)) ** 5
        spec = D * F / (4 * np.maximum(nv, .1)) * nl * .9; sky = .5 + .5 * n[:, 1]; amb = np.array([.42, .52, .66]) * sky[:, None] + np.array([.22, .22, .15]) * (1 - sky)[:, None]
        rf = 2 * (n * v).sum(1, keepdims=True) * n - v; rs = (.5 + .5 * rf[:, 1])[:, None]; env = np.array([.45, .56, .72]) * rs ** 1.5 + np.array([.10, .10, .07]) * (1 - rs); fr = (.04 + .4 * (1 - nv) ** 5 * (1 - al))[:, None]
        thru = np.maximum(-(n @ L), 0)[:, None] * trans
        out = c * (amb * .85 + nl[:, None] * np.array([2.3, 2.1, 1.75])) + spec[:, None] * np.array([2.3, 2.1, 1.75]) * 1.4 + env * fr * (1 - .55 * al[:, None]) + thru * 1.6
        img = np.ones((h, w, 3)) * np.array(bg); img[m] = out * exposure; x = np.maximum(img, 0); x[m] = (x[m] * (2.51 * x[m] + .03)) / (x[m] * (2.43 * x[m] + .59) + .14); img = np.clip(x, 0, 1) ** (1 / 2.2)
        img = cv2.resize(img.astype(np.float32), size, interpolation=cv2.INTER_AREA); return (img * 255).astype(np.uint8)


def save(path, img): cv2.imwrite(str(path), img[:, :, ::-1], [cv2.IMWRITE_JPEG_QUALITY, 90])
def grid(rows): return np.concatenate([np.concatenate(r, 1) for r in rows], 0)


VIEWS = dict(side=((5.3, 1.45, -.1), (0, 1.32, -.1), 33), front=((.0, 1.5, 5.6), (0, 1.32, .3), 31), three=((3.2, 1.75, 4.3), (0, 1.32, .0), 34), behind=((-2.2, 1.9, -4.9), (0, 1.32, -.1), 34), head=((1.25, 2.15, 2.55), (0, 2.10, 1.05), 34), neck=((1.9, 1.8, 2.0), (0, 1.6, .65), 32))
