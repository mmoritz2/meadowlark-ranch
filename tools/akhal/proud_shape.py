"""The proud body: the finished Akhal-Teke as he stands, drawn again as a Friesian. Broad chest, deep barrel, short back,
round croup, strong bone, the neck set on high with a soft arch, a little more head.

`Shape` is one map of space. The skin, the eyes, the lashes, the tongue and the places of the bones all go through it, so
they stay together. The bones keep the direction they had: every movement of the Akhal-Teke then plays on this horse as it
is, and the arch stays in the neck at every pace, also when the gallop stretches it. Metres of the file, (height, ahead)."""
import numpy as np, scipy.sparse as sp
from horse import laplace, normals

unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)
ease = lambda x: (lambda t: t * t * (3 - 2 * t))(np.clip(x, 0, 1))

# Outline of the neck, withers to poll and chest to throat, as (ahead, height): of the horse that stands there ...
CREST = [(.45, 1.536), (.53, 1.566), (.605, 1.606), (.69, 1.700), (.77, 1.800), (.82, 1.870), (.86, 1.935), (.90, 1.985), (.94, 2.015), (1.0, 2.044), (1.06, 2.047)]
UNDER = [(.965, 1.120), (.963, 1.225), (.978, 1.300), (.998, 1.400), (1.022, 1.480), (1.045, 1.550), (1.062, 1.610), (1.065, 1.660), (1.063, 1.700)]
# ... and of the proud one. The last point of the underside is not drawn: it is where the head takes the throat.
CREST_NEW = [(.45, 1.542), (.53, 1.585), (.597, 1.665), (.652, 1.770), (.703, 1.885), (.758, 1.990), (.822, 2.072), (.890, 2.120), (.955, 2.136), (1.012, 2.125)]
UNDER_NEW = [(.985, 1.120), (.990, 1.220), (.983, 1.320), (.965, 1.420), (.942, 1.520), (.925, 1.605), (.922, 1.685)]
HEAD = dict(turn=10., size=1.06, old=CREST[-1], new=CREST_NEW[-1])      # degrees that the nose comes back, about the poll
WIDE = dict(z=[-.80, -.62, -.40, -.15, .10, .35, .60, .80, 1.0], k=[1.07, 1.12, 1.16, 1.19, 1.18, 1.16, 1.17, 1.18, 1.16])
TOP = dict(z=[-.80, -.65, -.50, -.37, -.20, 0, .15, .27, .45], y=[-.055, -.036, .000, .014, .018, .020, .020, .012, 0])
BELLY = dict(z=[-.60, -.40, -.27, -.10, .10, .40, .62, .80, .95], y=[-.01, -.040, -.066, -.056, -.046, -.034, -.030, -.028, -.015])
SHORT = .06                                                            # the back is this much shorter
LOW = ('radius', 'metacarpus', 'fore_pastern', 'fore_hoof', 'tibia', 'metatarsus', 'hind_pastern', 'hind_hoof')


def curve(points, n=400):
    """a smooth line through the points, equal steps along it"""
    P = np.array(points, float); t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
    from scipy.interpolate import CubicSpline
    c = CubicSpline(t, P, bc_type='natural'); u = np.linspace(0, t[-1], 2000); q = c(u); w = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]; g = np.linspace(0, w[-1], n); return np.stack([np.interp(g, w, q[:, k]) for k in range(2)], 1)


def turned(q, degrees):
    """(ahead, height) with the nose taken down and back by so many degrees"""
    a = np.radians(degrees); return np.stack([q[..., 0] * np.cos(a) + q[..., 1] * np.sin(a), q[..., 1] * np.cos(a) - q[..., 0] * np.sin(a)], -1)


class Shape:
    def __init__(self):
        self.c0, self.u0 = curve(CREST), curve(UNDER); h = HEAD; self.throat = turned(np.array(UNDER[-1]) - h['old'], h['turn']) * h['size'] + h['new']; self.c1, self.u1 = curve(CREST_NEW), curve(UNDER_NEW + [tuple(self.throat)])

    def stations(self, q):
        """for points (ahead, height): the station between withers (0) and poll (1), and how far from crest (0) to underside (1)"""
        d = self.u0 - self.c0; s = np.linspace(0, 1, len(d)); S = np.full(len(q), -1.); V = np.zeros(len(q))
        for k in range(0, len(q), 4000):
            r = q[k:k + 4000, None] - self.c0[None]; f = d[None, :, 0] * r[..., 1] - d[None, :, 1] * r[..., 0]; v = (r * d[None]).sum(2) / (d * d).sum(1)[None]
            hit = (f[:, :-1] * f[:, 1:] <= 0) & (v[:, 1:] > -.6) & (v[:, 1:] < 1.6); any_ = hit.any(1); i = np.where(any_, hit.argmax(1), 0); a = np.arange(len(i)); f0, f1 = f[a, i], f[a, i + 1]; t = np.where(any_, f0 / np.where(np.abs(f0 - f1) < 1e-15, 1, f0 - f1), 0); S[k:k + 4000] = np.where(any_, s[i] + t * (s[1] - s[0]), -1); V[k:k + 4000] = np.where(any_, v[a, i] * (1 - t) + v[a, i + 1] * t, 0)
        # neither: behind the first line is body, before the last one is head
        no = S == -1
        if no.any(): r = q[no] - self.c0[-1]; d1 = d[-1]; ahead = d1[0] * r[:, 1] - d1[1] * r[:, 0] > 0; S[no] = np.where(ahead & (q[no][:, 1] > 1.45) & (q[no][:, 0] > .9), 2., -1.)
        return S, V

    def head(self, P):
        """as the skull goes: one turn, one size"""
        h = HEAD; q = turned(P[:, [2, 1]] - h['old'], h['turn']) * h['size'] + h['new']; return np.stack([P[:, 0] * h['size'], q[:, 1], q[:, 0]], 1)

    def neck(self, P):
        q = P[:, [2, 1]]; s, v = self.stations(q); on = (s >= 0) & (s <= 1); i = np.clip(s, 0, 1) * (len(self.c1) - 1); a = np.minimum(i.astype(int), len(self.c1) - 2); f = (i - a)[:, None]; at = lambda L: L[a] * (1 - f) + L[a + 1] * f; w = at(self.c1) * (1 - v[:, None]) + at(self.u1) * v[:, None]
        wide = np.interp(s, [0, .25, .55, .85, 1], [1.17, 1.16, 1.12, 1.03, 1.06]); wide *= 1 + .10 * np.exp(-((v - .08) / .16) ** 2) * ease((s - .1) / .2) * ease((1 - s) / .2)      # a crest with some flesh on it
        out = np.stack([P[:, 0] * wide, w[:, 1], w[:, 0]], 1); return out, s, on

    def body(self, P, low, leg):
        """`low` 0..1 = how much of a point belongs to the legs below elbow and stifle; `leg` = places (x, ahead) of the middle of its leg"""
        x, y, z = P.T; up = 1 - low; k = np.interp(z, WIDE['z'], WIDE['k']); xb = x * k; xl = leg[:, 0] * (k - 1) + x
        top = ease((y - 1.12) / .28); under = ease((1.30 - y) / .34) * up; dy = np.interp(z, TOP['z'], TOP['y']) * top * up + np.interp(z, BELLY['z'], BELLY['y']) * under
        front = .024 * np.exp(-((z - .95) / .10) ** 2 - ((y - 1.13) / .15) ** 2) * up * ease((.26 - np.abs(x)) / .1); rump = -.007 * np.exp(-((z + .74) / .13) ** 2 - ((y - 1.08) / .20) ** 2) * up
        nz = z + SHORT * (1 - ease((z + .30) / .58)) + front + rump; return np.stack([xb * up + xl * low, y + dy, nz], 1)

    def points(self, P, low, leg, skull=None):
        """`skull` 0..1 where a point is known to be head (eyes, lashes, tongue)"""
        B = self.body(P, low, leg); N, s, on = self.neck(P); H = self.head(P); h = np.where(s > 1, 1., ease((s - .72) / .28)); h = h if skull is None else np.maximum(h, skull); t = np.where(on, 1., 0.); w = np.where(on, ease(s / .10), t); out = np.where(on[:, None], B * (1 - w)[:, None] + N * w[:, None], B); return out * (1 - h)[:, None] + H * h[:, None], s


def legs(P, S, names, T):
    """how much every point belongs to the lower legs, and the middle of the leg beside it; four legs by their bones"""
    n = len(P); low = np.zeros(n); mid = np.zeros((n, 2)); L, A = laplace(T, n); D = sp.diags(np.ones(n)) - L
    for f in ('fore', 'hind'):
        for side in 'LR':
            words = [w + '.' + side for w in (LOW[:4] if f == 'fore' else LOW[4:])]; w = S[:, [i for i, k in enumerate(names) if any(k.endswith(q) for q in words)]].sum(1); top = .93 if f == 'fore' else .86; w = np.clip(w * ease((top + .06 - P[:, 1]) / .20), 0, 1); own = (P[:, 0] > 0) == (side == 'L'); w = w * own
            on = w > .5; y = np.linspace(0, top, 60); c = np.full((60, 2), np.nan)
            for i, q in enumerate(y):
                a = P[on & (np.abs(P[:, 1] - q) < .025)][:, [0, 2]]
                if len(a): c[i] = (a.min(0) + a.max(0)) / 2
            ok = ~np.isnan(c[:, 0]); c = np.stack([np.interp(y, y[ok], c[ok, k]) for k in range(2)], 1); k = np.ones(7) / 7; c = np.stack([np.convolve(np.pad(c[:, j], 3, 'edge'), k, 'valid') for j in range(2)], 1); q = np.stack([np.interp(P[:, 1], y, c[:, j]) for j in range(2)], 1); take = w > low; mid[take] = q[take]; low = np.maximum(low, w)
    side = np.sign(P[:, 0]) + (P[:, 0] == 0); far = low <= 0; mid[far] = np.stack([side[far] * .16, P[far, 2]], 1)
    for _ in range(6): low = .5 * low + .5 * (D @ low)
    return low, mid


def bone(P, low, mid):
    """stronger legs: forearm and gaskin fuller, cannon, joints and pastern thicker, a broader round hoof"""
    y = P[:, 1]; k = np.interp(y, [0, .05, .09, .16, .30, .48, .62, .80, .95], [1.15, 1.13, 1.15, 1.13, 1.17, 1.10, 1.13, 1.10, 1.0]); q = P.copy(); g = 1 + (k - 1) * ease(low * 1.3); q[:, 0] = mid[:, 0] + (P[:, 0] - mid[:, 0]) * g; q[:, 2] = mid[:, 1] + (P[:, 2] - mid[:, 1]) * (1 + (g - 1) * .92); return q


def lines(R, N, low, head, back=.115):
    """a soft line down the middle of the chest between two muscles, and a shallow one down the back of each thigh"""
    x, y, z = R.T; body = (1 - np.clip(low * 1.4, 0, 1)) * (1 - head); front = ease((z - .80) / .09) * np.exp(-((y - 1.15) / .17) ** 2) * body; m = -.0125 * np.exp(-(x / .021) ** 2) + .0070 * np.exp(-((np.abs(x) - .085) / .045) ** 2); out = front * m
    mid = (body > .5) & (np.abs(x) > .06) & (z < -.3); h = np.linspace(.80, 1.40, 25); edge = np.array([z[mid & (np.abs(y - q) < .025)].min() for q in h]); line = np.interp(y, h, np.convolve(np.pad(edge, 3, 'edge'), np.ones(7) / 7, 'valid')) + back + .10 * (y - 1.05); out = out - .0105 * np.exp(-((z - line) / .026) ** 2) * np.exp(-((y - 1.03) / .17) ** 2) * ease((np.abs(x) - .05) / .06) * body * (z < -.3); return R + N * out[:, None]


def smooth(P, T, weight, size, keep=None):
    """away with everything smaller than `size` metres, as much of it as `weight` says"""
    n = len(P); L, A = laplace(T, n); edge = np.median(np.linalg.norm(P[T[:, 0]] - P[T[:, 1]], axis=1)); D = sp.diags(1 / np.maximum(np.asarray(A.sum(1)).ravel(), 1)) @ A; S = P
    for _ in range(int(round(2 * (size / edge) ** 2))): S = .5 * S + .5 * (D @ S)
    return P + weight[:, None] * (S - P)


def carry_normals(A, B, NA, T):
    """the finer normals of the old skin turned along with the surface"""
    a, b = normals(A, T), normals(B, T); v = np.cross(a, b); c = (a * b).sum(1, keepdims=True); r = NA - a; k = 1 / np.maximum(1 + c, .05); turn = r * c + np.cross(v, r) + v * (v * r).sum(1, keepdims=True) * k; return unit(b + turn), b
