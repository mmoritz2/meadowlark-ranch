"""Mouth and nostrils of our own shape. The maker's horse has his lower jaw two fingers off to the right, a lip that hangs
from it like a sack, a torn upper lip on the left and nostrils that are closed by a skin. Here the muzzle is drawn anew:
the same on both sides, the lips shut in one line with the upper one a little over the lower, the nostrils two small
open commas. All in the frame of the skull: x to his left, y along the nose, z out of the face; metres.

`finer` first splits the triangles there, since a nostril needs a finer net than a cheek."""
import numpy as np
from scipy.ndimage import gaussian_filter1d, gaussian_filter

unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)
ease = lambda x: (lambda t: t * t * (3 - 2 * t))(np.clip(x, 0, 1))
MID = -.003                                                  # the middle of his muzzle
C = np.array([MID, .462, -.045])                             # the muzzle is seen from here: one distance for every direction
# the line between the lips, from the middle in front to the corner: (out, along the nose, out of the face)
LIPS = np.array([(.0, .537, -.100), (.020, .533, -.103), (.036, .521, -.105), (.047, .503, -.102), (.053, .480, -.094), (.057, .455, -.086), (.059, .432, -.084), (.059, .412, -.087)])
CORNER = .418
NOSE = dict(at=(.046, .503, -.014), long=.0205, wide=.0080, deep=.020)      # the nostril: middle, half lengths, depth


def frame(s): return s.W0[s.index['DEF-head']]
def local(P, H): return ((P - H[:3, 3]) @ H[:3, :3]) * [-1, 1, 1]
def world(q, H): return (q * [-1, 1, 1]) @ H[:3, :3].T + H[:3, 3]


def finer(s, b, passes=3):
    """splits long edges round mouth and nostrils; new points are the middles of old ones and never leave a gap"""
    H = frame(s)
    for _ in range(passes):
        p, T = b['p'], b['T']; _, inv = np.unique(p.round(6), axis=0, return_inverse=True); inv = inv.ravel(); q = local(p, H); near = (q[:, 1] > .36) & (q[:, 1] < .60) & (np.abs(q[:, 2]) < .20) & (np.abs(q[:, 0]) < .12); hole = np.minimum(*[np.linalg.norm((q - [MID + k * NOSE['at'][0], *NOSE['at'][1:]]) / [.024, .031, .033], axis=1) for k in (1, -1)]); size = np.where(hole < 1, .0042, np.where(q[:, 1] > .40, .0105, .014)); E = np.stack([T, np.roll(T, -1, 1)], 2)                     # corner -> next corner
        L = np.linalg.norm(p[E[..., 0]] - p[E[..., 1]], axis=2); want = (L > 1.35 * np.minimum(size[E[..., 0]], size[E[..., 1]])) & near[E].all(2); key = np.sort(inv[E], 2); key = key[..., 0] * (inv.max() + 1) + key[..., 1]
        while True:                                          # two split edges ask for the third: only whole quarters and halves
            hot = np.isin(key, key[want]); more = hot.sum(1) == 2
            if not more.any(): break
            want = hot.copy(); want[more] = True
        n = hot.sum(1); pair = np.sort(E, 2)[hot]; pairs, back = np.unique(pair, axis=0, return_inverse=True); mid = np.full(E.shape[:2], -1); mid[hot] = back.ravel() + len(p); a, c = pairs.T
        J = np.concatenate([b['J'][a], b['J'][c]], 1); W = np.concatenate([b['W'][a], b['W'][c]], 1) * .5; D = np.zeros((len(a), len(s.names))); np.add.at(D, (np.repeat(np.arange(len(a)), 8), J.ravel()), W.ravel()); top = np.argsort(-D, 1, kind='stable')[:, :4]; w = np.take_along_axis(D, top, 1); w /= w.sum(1, keepdims=True)
        b.update(p=np.r_[p, (p[a] + p[c]) / 2], n=np.r_[b['n'], unit(b['n'][a] + b['n'][c])], J=np.r_[b['J'], top], W=np.r_[b['W'], w], uv=np.r_[b['uv'], (b['uv'][a] + b['uv'][c]) / 2])
        four, m = T[n == 3], mid[n == 3]; out = [T[n == 0], np.stack([four[:, 0], m[:, 0], m[:, 2]], 1), np.stack([m[:, 0], four[:, 1], m[:, 1]], 1), np.stack([m[:, 2], m[:, 1], four[:, 2]], 1), m]
        k = np.flatnonzero(n == 1); e = hot[k].argmax(1); t = T[k]; r = np.arange(len(k)); A, B_, D_ = t[r, e], t[r, (e + 1) % 3], t[r, (e + 2) % 3]; x = mid[k, e]; out += [np.stack([A, x, D_], 1), np.stack([x, B_, D_], 1)]; b['T'] = np.concatenate(out)
    s.nostril = np.full(len(b['p']), 9.)


def seen(P, T, near, size=700, count=70):
    """from how many sides every point can be seen"""
    import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / 'dragon-look')); from preview import _raster
    c = (P[near].min(0) + P[near].max(0)) / 2; R = np.abs(P[near] - c).max() * 1.5; hit = np.zeros(len(T), int); k = np.arange(count) + .5; phi = np.arccos(1 - 2 * k / count); th = np.pi * (1 + 5 ** .5) * k
    for d in np.c_[np.cos(th) * np.sin(phi), np.cos(phi), np.sin(th) * np.sin(phi)]:
        a = np.cross(d, [0, 0, 1.] if abs(d[2]) < .9 else [0, 1., 0]); a /= np.linalg.norm(a); e = np.cross(d, a); sc = size / 2 / R; S = np.stack([(P - c) @ a * sc + size / 2, (P - c) @ e * sc + size / 2, 5 - (P - c) @ d], 1); z = np.zeros((size, size)); t = np.full((size, size), -1, np.int64); w = np.zeros((size, size, 3)); _raster(S, T, size, size, z, t, w); hit += np.bincount(t[t >= 0], minlength=len(T)) > 0
    v = np.zeros(len(P), int); np.maximum.at(v, T.ravel(), np.repeat(hit, 3)); return v


STEP = 2.                                                    # degrees of the map of directions
def aim(q):
    d = q - C; r = np.linalg.norm(d, axis=1); return np.degrees(np.arctan2(d[:, 0], d[:, 1])), np.degrees(np.arcsin(np.clip(d[:, 2] / np.maximum(r, 1e-9), -1, 1))), r
def toward(phi, e): p, k = np.radians(phi), np.radians(e); return np.stack([np.sin(p) * np.cos(k), np.cos(p) * np.cos(k), np.sin(k)], -1)
def read(M, phi, e):
    """a map of directions read between its points; it closes round the back"""
    x = (np.asarray(phi) + 180) / STEP % (M.shape[1]); y = np.clip((np.asarray(e) + 90) / STEP, 0, M.shape[0] - 1.001); i, j = np.floor(x).astype(int), np.floor(y).astype(int); f, g = x - i, y - j; k = (i + 1) % M.shape[1]; i = i % M.shape[1]; return (M[j, i] * (1 - f) + M[j, k] * f) * (1 - g) + (M[j + 1, i] * (1 - f) + M[j + 1, k] * f) * g


def far(q, T):
    """for every direction from C the farthest hit on these triangles; nan where there is none"""
    A = np.arange(-180, 180, STEP); B = np.arange(-90, 90 + STEP / 2, STEP); d = toward(*np.meshgrid(A, B)).reshape(-1, 3); a, u, v = q[T[:, 0]], q[T[:, 1]] - q[T[:, 0]], q[T[:, 2]] - q[T[:, 0]]; s = C - a; k = np.cross(s, u); o = np.full(len(d), -np.inf); tn = (v * k).sum(1)
    for i in range(0, len(d), 400):
        D = d[i:i + 400, None]; h = np.cross(D, v[None]); det = (u[None] * h).sum(2); det = np.where(np.abs(det) < 1e-12, np.inf, det); x = (s[None] * h).sum(2) / det; y = (D * k[None]).sum(2) / det; t = tn[None] / det; ok = (x >= -1e-6) & (y >= -1e-6) & (x + y <= 1 + 1e-6) & (t > .01); o[i:i + 400] = np.where(ok, t, -np.inf).max(1)
    return np.where(np.isfinite(o), o, np.nan).reshape(len(B), len(A))


AXIS = -.055                                                 # the corner of the mouth is seen from a line along the nose
def tube(q, T, ys, th):
    """the farthest skin straight out from that line, for every place along it and every angle"""
    Y, H = np.meshgrid(ys, np.radians(th), indexing='ij'); o = np.stack([np.full(Y.size, MID), Y.ravel(), np.full(Y.size, AXIS)], 1); d = np.stack([np.sin(H), 0 * H, np.cos(H)], -1).reshape(-1, 3); a, u, v = q[T[:, 0]], q[T[:, 1]] - q[T[:, 0]], q[T[:, 2]] - q[T[:, 0]]; best = np.full(len(d), np.nan)
    for i in range(0, len(d), 200):
        D, s = d[i:i + 200, None], o[i:i + 200, None] - a[None]; h = np.cross(D, v[None]); det = (u[None] * h).sum(2); det = np.where(np.abs(det) < 1e-12, np.inf, det); x = (s * h).sum(2) / det; k = np.cross(s, u[None]); y = (D * k).sum(2) / det; t = (v[None] * k).sum(2) / det; ok = (x >= -1e-6) & (y >= -1e-6) & (x + y <= 1 + 1e-6) & (t > .015); m = np.where(ok, t, -np.inf).max(1); best[i:i + 200] = np.where(np.isfinite(m), m, np.nan)
    return best.reshape(Y.shape)


def soft(M, sigma, keep=None):
    """blurred without counting the empty places, which are filled from their neighbours"""
    w = np.isfinite(M).astype(float); f = np.where(w > 0, M, 0); g = lambda a, k: gaussian_filter(a, k, mode=('nearest', 'wrap')); o = g(f, sigma) / np.maximum(g(w, sigma), 1e-9)
    for k in (3, 6, 12, 24): hole = g(w, sigma) < .05; o = np.where(hole, g(f, k) / np.maximum(g(w, k), 1e-9), o) if k == 3 else np.where((g(w, k / 2) < .02), g(f, k) / np.maximum(g(w, k), 1e-9), o)
    return o


mirror = lambda M: np.roll(M[:, ::-1], 1, 1)                 # -180 stays, x goes to -x


def line(phi):
    """how high the line between the lips stands in every direction"""
    q = LIPS + [MID, 0, 0]; a, e, _ = aim(q); return np.interp(np.abs(phi), a, e)


def nose(q, side):
    """place in the nostril: (along: + is up and forward, across: + is toward the middle of the face, comma distance 0..1..)"""
    c = np.array([MID + side * NOSE['at'][0], *NOSE['at'][1:]]); out = unit(np.array([side * .80, .58, .12])); long = np.array([side * .26, -.40, .86]); long = unit(long - out * (long @ out)); across = np.cross(long, out) * side; d = q - c; a = d @ long / NOSE['long']; b = d @ across / NOSE['wide']
    bend = b - .55 * (1 - a * a); w = np.interp(a, [-1.2, -.7, -.2, .5, 1.2], [.85, 1.12, 1.05, .74, .55]); r = np.sqrt(a * a + (bend / w) ** 2); return a, b, r, d @ out, out, long, across


def mend(s, b):
    H = frame(s); P, T = b['p'], b['T']; _, first, inv = np.unique(P.round(6), axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); P = P[first]; T = inv[T]; T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])]; q = local(P, H); q0 = q.copy(); from horse import normals, laplace
    S = np.zeros((len(P), len(s.names))); np.add.at(S, (np.repeat(np.arange(len(P)), 4), b['J'][first].ravel()), b['W'][first].ravel()); share = lambda *w: S[:, [i for i, k in enumerate(s.names) if any(x in k for x in w)]].sum(1); head = share('head', 'jaw', 'lip', 'chin', 'muzzle', 'nostril', 'cheek', 'larynx', 'brow', 'lid') > .5
    here = head & (q[:, 1] > .30); vis = seen(P, T, np.flatnonzero(here)); low = share('jaw', 'lip_lower', 'chin') + .5 * share('lip_corner'); lower = here & (low > .5) & (q[:, 2] < -.05); A = laplace(T, len(P))[1]
    # 1. the lower jaw comes into the middle, narrower and less deep
    y = q[:, 1]; cx = np.interp(y, [.36, .41, .44, .47, .50, .54], [-.004, -.006, -.012, -.018, -.017, -.018]); narrow = np.interp(y, [.38, .43, .47, .50, .54], [1, .93, .84, .80, .74]); front = ease((y - .37) / .07); k = ease((low - .25) / .5) * front * here
    q[:, 0] += k * ((MID + (q[:, 0] - cx) * narrow) - q[:, 0]); top = np.interp(y, [.40, .46, .52], [-.095, -.092, -.108]); q[:, 2] += k * ((top + (q[:, 2] - top) * np.interp(y, [.40, .47, .54], [.90, .66, .66]) + .004) - q[:, 2]); q[:, 1] -= k * .004
    # 2. one distance for every direction, right and left alike; the torn lip on the left counts little
    N = normals(P, T); q1 = q.copy(); outer = here & (vis > 4); ring = lambda m: m[T].all(1); up, dn = far(q1, T[ring(outer & ~lower)]), far(q1, T[ring(outer & lower)]); a = np.arange(-180, 180, STEP); e = np.arange(-90, 90 + STEP / 2, STEP); PHI, EE = np.meshgrid(a, e); L = line(PHI)
    torn = np.exp(-((EE - L - 6) / 16) ** 2) * (np.abs(PHI) < 110); wl = np.where(PHI > 0, 1 - .96 * torn, 1.); both = lambda M, w: np.where(np.isfinite(M) & np.isfinite(mirror(M)), (np.nan_to_num(M) * w + np.nan_to_num(mirror(M)) * mirror(w)) / (w + mirror(w)), np.where(np.isfinite(M), M, mirror(M)))
    U = both(np.where(EE > L - 4, up, np.nan), wl); D = both(np.where(EE < L + 10, dn, np.nan), np.ones_like(up)); U, D = soft(U, 2.6), soft(D, 2.6)
    # the lower lip meets the upper one a little farther in, then swells to the chin
    atU = np.stack([np.interp(L[0], e, U[:, i]) if False else np.interp(L[0, i], e, U[:, i]) for i in range(len(a))]); atD = np.stack([np.interp(L[0, i] - 5, e, D[:, i]) for i in range(len(a))]); inside = np.where(np.abs(a) < 140, .0045, 0); off = gaussian_filter1d(atU - inside - atD, 3, mode='wrap'); D = D + off[None] * np.exp(-np.clip(L - EE, 0, None) / 14.)
    M = np.where(EE >= L, U, D); corner = 1 - ease((np.abs(PHI) - 112) / 16); lipline = np.exp(-((EE - L) / 3.4) ** 2) * corner; M = M - .0035 * lipline; s.lips = (M, L)
    # 3. every point keeps its direction and takes the distance; the rims of both lips meet on the line
    phi, el, r = aim(q); lm = line(phi); wide = corner_of(phi); isup, islow = outer & ~lower, outer & lower
    bins = np.arange(-180, 181, 6.); idx = np.clip(np.digitize(phi, bins) - 1, 0, 59); near = np.abs(phi) < 118
    rimU, rimL = np.full(60, np.nan), np.full(60, np.nan)
    for i in range(60):
        m = isup & (idx == i) & (el < lm + 40) & near & (r < .16)
        if m.sum() > 3: rimU[i] = np.percentile(el[m] - lm[m], 2)
        m = islow & (idx == i) & near & (r < .16)
        if m.sum() > 3: rimL[i] = np.percentile(el[m] - lm[m], 98)
    fill = lambda v: gaussian_filter1d(np.interp(np.arange(60), np.flatnonzero(np.isfinite(v)), v[np.isfinite(v)]), 1.2, mode='wrap'); rU, rL = np.interp(phi, bins[:-1] + 3, fill(rimU), period=360), np.interp(phi, bins[:-1] + 3, fill(rimL), period=360); x = el - lm; span = 34.
    xu = np.where(x < span, span - (span - x) * (span + 1.0) / np.maximum(span - rU, 8), x); xl = np.where(x > -span, -span + (x + span) * (span + 2.0) / np.maximum(span + rL, 8), x); new = np.where(isup & (r < .17), x + (np.maximum(xu, -1.5) - x) * wide, np.where(islow, x + (np.minimum(xl, 3.) - x) * wide, x)); el2 = np.clip(lm + new, -89, 89)
    R = np.where(islow, read(D, phi, el2), read(M, phi, el2)); R = np.where(islow & (new > -1.), R - .0012 * (new + 1.), R); R = np.where(outer, R, np.minimum(r, .86 * read(M, phi, el2) - .004)); go = C + toward(phi, el2) * R[:, None]; w = np.where(q0[:, 2] > -.045, ease((q0[:, 1] - .40) / .07), ease((q0[:, 1] - .385) / .055)) * here; q = q + w[:, None] * (go - q)
    # quieter net: points slide along the skin, never off it
    n = len(P); Dm = laplace(T, n)[0]; move = outer & (w > .2)
    for _ in range(6):
        g_ = -(Dm @ q); nn = normals(q, T); g_ -= nn * (g_ * nn).sum(1, keepdims=True); rim = np.exp(-((aim(q)[1] - lm) / 5) ** 2) * wide; q[move] += (.45 * (1 - .8 * rim) * w)[move][:, None] * g_[move]; phi2, e2, _ = aim(q); Q = np.where(islow, read(D, phi2, e2), read(M, phi2, e2)); m2 = move & ((np.abs(e2 - line(phi2)) > 5) | (wide < .1)); q[m2] += (w * .9)[m2][:, None] * ((C + toward(phi2, e2) * Q[:, None]) - q)[m2]
    # the corner of the mouth: folds and rags of the old skin all come to lie on one smooth cheek
    ys, th = np.arange(.33, .50, .0025), np.arange(-180, 180, 3.); reach = (q[T][:, :, 1].min(1) < .51) & (q[T][:, :, 1].max(1) > .32); E = soft(tube(q, T[ring(outer) & reach], ys, th), (2.2, 2.2)); E = (E + mirror(E)) / 2
    def cheek(v, off=0.): i = np.clip((v[:, 1] - ys[0]) / .0025, 0, len(ys) - 1.001); j = ((np.degrees(np.arctan2(v[:, 0] - MID, v[:, 2] - AXIS)) + 180) / 3) % len(th); a, b_ = np.floor(i).astype(int), np.floor(j).astype(int); f, g = i - a, j - b_; c = (b_ + 1) % len(th); b_ %= len(th); return (E[a, b_] * (1 - g) + E[a, c] * g) * (1 - f) + (E[a + 1, b_] * (1 - g) + E[a + 1, c] * g) * f
    r2 = np.hypot(q[:, 0] - MID, q[:, 2] - AXIS); low_ = ease((AXIS + .012 - q[:, 2]) / .02); zone = here * ease((q[:, 1] - .372) / .018) * ease((.456 - q[:, 1]) / .014) * low_; under = r2 - cheek(q); skin = under > -.013; goal = np.where(skin, cheek(q), np.minimum(r2, cheek(q) - .013)); k = 1 + zone * (goal / np.maximum(r2, 1e-6) - 1); q[:, 0] = MID + (q[:, 0] - MID) * k; q[:, 2] = AXIS + (q[:, 2] - AXIS) * k
    # its light comes from the smooth shape itself, so that no old fold of the skin shows
    def surface(M_, p_, e_): return C + toward(p_, e_) * read(M_, p_, e_)[:, None]
    p3, e3, _ = aim(q); d_ = 1.5; smooth = np.zeros((n, 3))
    for M_, m in ((M, ~islow), (D, islow)): a3, b3 = surface(M_, p3[m] + d_, e3[m]) - surface(M_, p3[m] - d_, e3[m]), surface(M_, p3[m], np.minimum(e3[m] + d_, 89)) - surface(M_, p3[m], np.maximum(e3[m] - d_, -89)); smooth[m] = unit(np.cross(b3, a3))
    smooth *= np.sign((smooth * (q - C)).sum(1, keepdims=True))
    put = lambda y, t: (lambda v: np.stack([MID + np.sin(t) * v, y, AXIS + np.cos(t) * v], 1))(cheek(np.stack([MID + np.sin(t), y, AXIS + np.cos(t)], 1)))
    t3 = np.arctan2(q[:, 0] - MID, q[:, 2] - AXIS); a3 = put(q[:, 1] + .003, t3) - put(q[:, 1] - .003, t3); b3 = put(q[:, 1], t3 + .05) - put(q[:, 1], t3 - .05); round_ = unit(np.cross(a3, b3)); round_ *= np.sign((round_ * np.stack([np.sin(t3), 0 * t3, np.cos(t3)], 1)).sum(1, keepdims=True)); smooth = unit(smooth * (1 - zone)[:, None] + round_ * zone[:, None]); w = np.maximum(w, zone); outer = outer | ((zone > .5) & skin)
    before = -normals(q, T)                                  # (this frame is a mirror of the world's)
    # 4. the nostrils
    hole = np.full(n, 9.)
    for side in (1, -1):
        a_, b_, rho, h, out, long, across = nose(q, side); near = here & (q[:, 0] * side > .008) & (rho < 3.2) & ~lower; skin = near & outer & (np.abs(h) < .030); dip = NOSE['deep'] * ease((1.04 - rho) / .62); lift = .0030 * np.exp(-((rho - 1.30) / .26) ** 2) * (1 + .5 * np.clip(b_, -1, 1)); hollow = .0022 * np.exp(-((rho - 2.0) / .5) ** 2) * (a_ > -.4); q[skin] += (out * (lift - hollow - dip)[:, None] + long * (.007 * ease((1.0 - rho) / .8))[:, None] - across * (.004 * ease((1.0 - rho) / .8))[:, None])[skin]
        deep = near & ~outer & (rho < 1.8); q[deep] -= out * .016; hole = np.where(near, np.minimum(hole, rho), hole)
    new = world(q, H); turn = lambda v: (v * [-1, 1, 1]) @ H[:3, :3].T; moved = np.linalg.norm(new - P, axis=1) > 1e-6; old_n = b['n'][first]; base = normals(new, T); part = (ease((w - .5) / .4) * outer)[:, None]; base = unit(base * (1 - part) + part * (turn(smooth) + base - unit(turn(before)))); keep = np.maximum(ease(np.linalg.norm(new - P, axis=1) / .002)[:, None], part); carried = unit(old_n + base - normals(P, T)); nn = np.where(moved[:, None], unit(carried * (1 - keep) + base * keep), old_n); s.nostril = hole[inv]; T_ = inv[b['T']]; f_ = np.cross(new[T_[:, 1]] - new[T_[:, 0]], new[T_[:, 2]] - new[T_[:, 0]]); back = ((f_ * nn[T_].sum(1)).sum(1) < 0) & ((w > .5) & outer)[T_].all(1); b['T'] = np.where(back[:, None], b['T'][:, ::-1], b['T']); s.mouth = dict(near=(here & (q0[:, 1] > .40))[inv], lower=lower[inv], outer=outer[inv], skin=((w > .5) & outer)[inv], line=(1 - ease(np.abs(aim(q)[1] - line(aim(q)[0])) / 5.) * 1.)[inv] * (wide * (w > .5) * outer)[inv]); b['p'], b['n'] = new[inv], nn[inv]


def corner_of(phi): return 1 - ease((np.abs(phi) - 112) / 16)
