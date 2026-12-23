"""Tail and mane of our own: fine silky locks on small bands, drawn from nothing and laid on the standing horse."""
import numpy as np, cv2
from scipy.spatial import cKDTree

unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)
ease = lambda x: (lambda t: t * t * (3 - 2 * t))(np.clip(x, 0, 1))
COLUMNS = 5


def picture(size=1024, seed=7):
    """five locks side by side, root at the top: hundreds of fine hairs, close at the root, thin at the tip"""
    r = np.random.default_rng(seed); k = 2; n = size * k; cw = n / COLUMNS; a = np.zeros((n, n), np.float32); tone = np.full((n, n), .5, np.float32); y = np.linspace(0, 1, 40)
    for c in range(COLUMNS):
        thick = [150, 130, 105, 80, 60][c]
        for i in range(thick):
            x0 = np.clip(r.normal(.5, .20), .12, .88); tip = .5 + (x0 - .5) * r.uniform(.5, 1.15) + r.normal(0, .04); wave = r.uniform(.004, .022) * np.sin(y * r.uniform(3, 9) + r.uniform(0, 6)); x = (x0 * (1 - y) + tip * y + wave * y); end = r.beta(5, 1.6) if i > 12 else r.uniform(.8, 1); start = r.uniform(0, .02); m = (y >= start) & (y <= end); q = np.stack([(c + np.clip(x[m], .05, .95)) * cw, y[m] * (n - 1)], 1)
            if len(q) < 2: continue
            w = int(r.choice([1, 2, 2, 3])); pts = np.round(q * 16).astype(np.int32)[None]; layer = tone; cv2.polylines(layer, pts, False, float(np.clip(r.normal(.5, .20), .05, 1)), w, cv2.LINE_AA, 4); cv2.polylines(a, pts, False, 1., w, cv2.LINE_AA, 4)
    down = lambda q: cv2.resize(q, (size, size), interpolation=cv2.INTER_AREA); a = np.clip(down(a) * 1.5, 0, 1); tone = down(tone); tone = np.where(a > .05, tone, cv2.GaussianBlur(tone, (0, 0), 6)); v = np.linspace(0, 1, size)[:, None]; dark, light = np.array([22, 17, 15.]), np.array([104, 78, 58.]); rgb = dark + (light - dark) * (tone ** 1.7 * (.45 + .55 * v))[..., None]; return np.dstack([rgb, a * 255]).clip(0, 255).astype(np.uint8)


class Bands:
    def __init__(self): self.P, self.N, self.uv, self.J, self.W, self.T, self.n = [], [], [], [], [], [], 0
    def add(self, path, out, width, column, J, W, flip=False, v1=1.):
        """one band along `path`, its flat side to `out`"""
        m = len(path); along = unit(np.gradient(path, axis=0)); side = unit(np.cross(along, out)); w = np.asarray(width)[:, None] / 2; u = np.array([.06, .94]) if not flip else np.array([.94, .06]); v = np.linspace(0, v1, m)
        for k, s in enumerate((-1, 1)): self.P.append(path + side * w * s); self.N.append(unit(out + side * .35 * s)); self.uv.append(np.stack([(column + np.full(m, u[k])) / COLUMNS, v], 1)); self.J.append(J); self.W.append(W)
        i = np.arange(m - 1) + self.n; self.T.append(np.concatenate([np.stack([i, i + m, i + 1], 1), np.stack([i + 1, i + m, i + m + 1], 1)])); self.n += 2 * m
    def done(self): return dict(P=np.concatenate(self.P), N=np.concatenate(self.N), uv=np.concatenate(self.uv), J=np.concatenate(self.J), W=np.concatenate(self.W), T=np.concatenate(self.T))


def tail(names, at, count=78, seed=3, reach=.50, full=1.):
    """roots all round the dock, the hair falls along the tail bones and a little beyond the last one"""
    r = np.random.default_rng(seed); ids = [names.index(f'DEF-tail_0{i}') for i in range(2, 8)] + [names.index(f'DEF-tail_hair_0{i}') for i in range(1, 5)]; C = np.array([at[names[i]] for i in ids]); last = unit(C[-1] - C[-2]); C = np.vstack([C, C[-1] + last * (C[-1][1] - reach) / -last[1]]); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; dock = L[6]; b = Bands(); m = 12
    for k in range(count):
        s0 = dock * (.04 + .92 * (k + r.uniform()) / count) * .97; f = r.uniform(-np.pi, np.pi) if s0 > dock * .55 else r.uniform(-1.9, 1.9); end = L[-1] * (1 - .26 * r.uniform() ** 1.5) if k % 5 else L[-1] * r.uniform(.62, .8); t = np.linspace(0, 1, m); s = s0 + (end - s0) * t; c = np.stack([np.interp(s, L, C[:, j]) for j in range(3)], 1); d = unit(np.stack([np.interp(s + .01, L, C[:, j]) for j in range(3)], 1) - c + 1e-9); d[-1] = d[-2]; x = np.array([1., 0, 0]); back = unit(np.cross(d, x)); back *= np.sign(-back[:, 2:3] + 1e-9)
        o = x * np.sin(f) + back * np.cos(f); thick = np.interp(s, [0, dock, dock + .18, L[-1]], [.026, .024, .046, .020]) * full * r.uniform(.45, 1.12); thick[0] = np.interp(s0, [0, dock], [.024, .020]); p = c + o * thick[:, None] + x * (.012 * np.sin(t * r.uniform(2, 5) + r.uniform(0, 6)) * t)[:, None]; i = np.clip(np.searchsorted(L, s, 'right') - 1, 0, len(ids) - 1); g = (s - L[i]) / np.maximum(L[np.minimum(i + 1, len(L) - 1)] - L[i], 1e-6); J = np.zeros((m, 4), int); W = np.zeros((m, 4)); J[:, 0] = np.array(ids)[i]; hi = np.clip(g - .5, 0, .5); lo = np.clip(.5 - g, 0, .5); lo = np.where(i == 0, 0, lo); hi = np.where(i == len(ids) - 1, 0, hi); J[:, 1] = np.array(ids)[np.minimum(i + 1, len(ids) - 1)]; J[:, 2] = np.array(ids)[np.maximum(i - 1, 0)]; W[:, 1], W[:, 2] = hi, lo; W[:, 0] = 1 - hi - lo
        roll = r.normal(0, .55); b.add(p, unit(o * np.cos(roll) + np.cross(d, o) * np.sin(roll)), np.interp(t, [0, .25, .75, 1], [.022, .046, .044, .014]) * r.uniform(.8, 1.2), int(r.integers(0, 4) if k % 4 else 4), J, W, bool(r.integers(2)))
    return b.done()


def mane(P, N, J, W, count=120, long=.135, side=-1, seed=5, avoid=()):
    """a short fine mane that lies on one side of the neck, from the withers to just behind the ears; `avoid` = ear bones"""
    r = np.random.default_rng(seed); ears = np.isin(J, avoid) & (W > .02); keep = ~ears.any(1); P, N, J, W = P[keep], N[keep], J[keep], W[keep]; tree = cKDTree(P); z = np.linspace(.50, 1.005, 60); top = []
    for q in z: m = np.flatnonzero((np.abs(P[:, 2] - q) < .012) & (np.abs(P[:, 0]) < .06) & (P[:, 1] > 1.4)); i = m[np.argmax(P[m, 1])]; top.append(P[i])
    top = np.array(top); k = np.ones(9) / 9; pad = np.pad(top, ((4, 4), (0, 0)), 'edge'); top = np.stack([np.convolve(pad[:, j], k, 'valid') for j in range(3)], 1); b = Bands()
    def lay(p, pull, length, m, width, column, lift):
        path, out, near = [], [], []
        for t in np.linspace(0, 1, m):
            d, i = tree.query(p, 6); w = 1 / (d + 1e-3); n = unit((N[i] * w[:, None]).sum(0) / w.sum()); q = (P[i] * w[:, None]).sum(0) / w.sum(); p = p - n * ((p - q) @ n - (lift * (.35 + np.sin(np.pi * min(t * 1.25, 1)) + .3 * t))); path.append(p); out.append(n); near.append(i[0]); g = pull(t); g = unit(g - n * (g @ n)); p = p + g * length / (m - 1)
        near = np.array(near); near = np.minimum.reduce([near]); b.add(np.array(path), unit(np.array(out)), np.interp(np.linspace(0, 1, m), [0, .4, 1], [.030, .034, .020]) * width, column, J[near], W[near], bool(r.integers(2)), v1=r.uniform(.8, 1))
    for i in range(count):
        s = (i + r.uniform()) / count; p = np.array([np.interp(s, np.linspace(0, 1, 60), top[:, j]) for j in range(3)]); grow = long * np.interp(s, [0, .12, .5, 1], [.55, .85, 1.1, .95]) * r.uniform(.75, 1.2); lean = r.normal(-.25, .18); lay(p + [0, .002, 0], lambda t, lean=lean: np.array([side * (1.2 if t < .3 else .25), -1. if t > .1 else -.1, lean]), grow, 7, r.uniform(.8, 1.25), int(r.integers(0, 5)), r.uniform(.003, .011))
    return b.done()


def home(q, bones):
    """from the standing horse back to where the bones expect the points"""
    M = np.einsum('nk,nkij->nij', q['W'] / q['W'].sum(1, keepdims=True), bones[q['J']]); I = np.linalg.inv(M[:, :3, :3]); return dict(q, P=np.einsum('nij,nj->ni', I, q['P'] - M[:, :3, 3]), N=unit(np.einsum('nij,nj->ni', np.swapaxes(M[:, :3, :3], 1, 2), q['N'])))
