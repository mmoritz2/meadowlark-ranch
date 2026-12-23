"""Mane, forelock, tail and feather, combed as locks of hair for each breed.

Every lock starts on the skin of the carried horse and falls under its own weight over
the neck, the brow or the dock. The vertex count matches the horse it is made for, so the
game's own hair movement, dyes and distance models keep working on it unchanged.
"""
import numpy as np
from scipy.interpolate import PchipInterpolator
from scipy.spatial import cKDTree
from horse_source import *

TOTAL, LIMIT = 23514, 26588


class Coil:
    def __init__(self): self.p, self.n, self.uv, self.t, self.role, self.cols, self.a, self.count = [], [], [], [], [], [], [], 0
    def lock(self, line, across, width, strip, role, cols=2, bow=0., twist=None, along_strip=None):
        """A ribbon along `line` (rows,3); `across` is its side direction; bow lifts its middle.
        along_strip: where each row reads the strand picture, 0 root to 1 tip, instead of evenly."""
        rows = len(line); along = np.gradient(line, axis=0); along /= np.maximum(np.linalg.norm(along, axis=1, keepdims=True), 1e-9)
        a = across - along * (across * along).sum(1, keepdims=True); a /= np.maximum(np.linalg.norm(a, axis=1, keepdims=True), 1e-9); out = np.cross(a, along)
        s = np.linspace(-1, 1, cols); base = self.count; v = np.linspace(0, 1, rows) if along_strip is None else np.asarray(along_strip)
        P = line[:, None] + a[:, None] * (s[None, :, None] * width[:, None, None] / 2) + out[:, None] * ((1 - s ** 2)[None, :, None] * bow * width[:, None, None])
        N = out[:, None] + a[:, None] * s[None, :, None] * .55; u0, u1, v0, v1 = strip
        UV = np.stack(np.broadcast_arrays(u0 + (u1 - u0) * (s[None] + 1) / 2, (v0 + (v1 - v0) * v)[:, None]), 2)
        i = np.arange(rows - 1)[:, None] * cols + np.arange(cols - 1)[None]; i = i.reshape(-1) + base
        self.p.append(P.reshape(-1, 3)); self.n.append(unit(N.reshape(-1, 3))); self.uv.append(UV.reshape(-1, 2)); self.a.append(np.repeat(a, cols, 0)); self.t += [np.stack([i, i + cols, i + 1], 1), np.stack([i + 1, i + cols, i + cols + 1], 1)]; self.role += [role] * (rows * cols); self.cols.append(cols); self.count += rows * cols
    def done(self): return dict(p=np.concatenate(self.p), n=np.concatenate(self.n), uv=np.concatenate(self.uv), t=np.concatenate(self.t), a=np.concatenate(self.a), role=np.array(self.role))


STRIPS = 8
def strip(k, flip, v0=.012, v1=.985):
    """One lock's column in the strand picture; mirrored half the time so repeats never line up."""
    a, b = (k + .03) / STRIPS, (k + .97) / STRIPS; return (b, a, v0, v1) if flip else (a, b, v0, v1)


class Surface:
    def __init__(self, B, H, count=420000):
        rng = np.random.default_rng(3); p, I = B['skin'], H.meshes[BODY]['indices']; a, b, c = (p[I[:, k]] for k in range(3)); area = np.linalg.norm(np.cross(b - a, c - a), axis=1); t = rng.choice(len(I), count, p=area / area.sum())
        u, v = rng.random((2, count)); f = u + v > 1; u[f], v[f] = 1 - u[f], 1 - v[f]; w = np.stack([1 - u - v, u, v], 1); self.p = np.einsum('nk,nkd->nd', w, p[I[t]]); self.n = unit(np.einsum('nk,nkd->nd', w, B['normal'][I[t]])); self.vertex = I[t, w.argmax(1)]; self.tree = cKDTree(self.p); self.strap = None
        # the bridle lies on the skin; hair goes over it, not through it
        q = B['tack']; d, i = self.tree.query(q); h = ((q - self.p[i]) * self.n[i]).sum(1); up = B['field'].shift(.4)[1]; on = (q[:, 1] > 1.75 + up) & (q[:, 2] > .80 + min(up, 0) * .2) & (h > 0) & (h < .035); self.strap = (cKDTree(q[on]), h[on])
    def push(self, q, off):
        """Keep points at least `off` outside the skin."""
        d, i = self.tree.query(q, workers=-1); h = ((q - self.p[i]) * self.n[i]).sum(1); near = d < .12; e, k = self.strap[0].query(q, distance_upper_bound=.030, workers=-1); hit = np.isfinite(e); off = np.where(hit, np.maximum(off, self.strap[1][np.where(hit, k, 0)] + .012), off); return q + self.n[i] * np.where(near, np.maximum(off - h, 0), 0)[:, None], self.n[i], d


def hang(S, root, first, length, rows, off, comb, weight=.42, keep=.62, sub=3, back=None, guide=None, side=None):
    """Let locks fall from their roots over the body. All arrays run over locks."""
    n = len(root); p = root.copy(); v = unit(first); out = [p.copy()]; ds = (length / ((rows - 1) * sub))[:, None]
    for k in range((rows - 1) * sub):
        s = k / ((rows - 1) * sub); v = unit(v * keep + np.array([0, -1., 0]) * weight * (.35 + s) + comb * (1 - s) * .3); q = p + v * ds
        q, _, _ = S.push(q, off * min(1, .25 + s * 3)); step = q - p; v = unit(step + 1e-9); p = p + v * ds; p, _, _ = S.push(p, off * min(1, .2 + s * 3))
        if guide is not None: p = guide(p)
        if back is not None:
            # held in front of the saddle: slide out and down the shoulder, never up the neck
            held = p[:, 2] < back; p[:, 2] = np.maximum(p[:, 2], back); d, i = S.tree.query(p); m = S.n[i].copy(); need = np.maximum(off * min(1, .2 + s * 3) - ((p - S.p[i]) * m).sum(1), 0); go = np.stack([side, side * 0 - .15, side * 0], 1); go /= np.linalg.norm(go, axis=1, keepdims=True); p = p + go * (held * need / np.maximum((go * m).sum(1), .35))[:, None]
        if (k + 1) % sub == 0: out.append(p.copy())
    return np.stack(out, 1)


def clear(line, points, gap, rise):
    """Trim locks that would hang over an eye: they stop a little above it."""
    t = np.linspace(0, 1, line.shape[1])
    for j in range(len(line)):
        fine = np.stack([np.interp(np.linspace(0, 1, 80), t, line[j, :, c]) for c in range(3)], 1); end = 80
        for e in points:
            hit = np.where((np.linalg.norm(fine - e, axis=1) < gap) | ((np.abs(fine[:, 0] - e[0]) < gap * .8) & (np.abs(fine[:, 2] - e[2]) < gap * 1.5) & (fine[:, 1] < e[1] + rise)))[0]
            if len(hit): end = min(end, max(hit[0], 14))
        if end < 80: line[j] = np.stack([np.interp(t * (end - 1) / 79, np.linspace(0, 1, 80), fine[:, c]) for c in range(3)], 1)
    return line


def ease(line, times=2):
    for _ in range(times): line[:, 1:-1] = line[:, 1:-1] * .5 + (line[:, :-2] + line[:, 2:]) * .25
    return line


def wave(line, across, amp, metres, phase, length):
    """Soft waves shared by neighbouring locks, growing from the root."""
    s = np.linspace(0, 1, line.shape[1])[None]; w = amp[:, None] * np.clip(s * 2.2, 0, 1) * np.sin(2 * np.pi * s * length[:, None] / metres[:, None] + phase[:, None]); return line + across * w[..., None]


def even(n, rng, jitter=.35):
    """n places from 0 to 1, evenly spread, each moved a little so no comb shows; and a layer for
    each that differs from its neighbours, so every stretch gets both an under and an outer coat."""
    return (np.arange(n) + .5 + rng.uniform(-jitter, jitter, n)) / n, (np.arange(n) * .6180339887 + rng.random()) % 1


# How wide a lock is along its length: a pointed root buried in the skin, never a cut-off end.
ROOTED = ([0, .04, .13, .34, .66, .88, 1], [.22, .50, .86, 1, .95, .72, .26])


class Crest:
    """The top of the finished neck, seen from the side, and how far hair may stand above it."""
    def __init__(self, S, field, z0, z1, cap):
        p = S.p; z = np.arange(z0 - .16, z1 + .001, .006); y = np.empty(len(z)); x = np.empty(len(z)); near = (p[:, 1] > 1.5 + field.shift(.4)[1]) & (S.n[:, 1] > .15); p = p[near]
        for k, a in enumerate(z): m = np.abs(p[:, 2] - a) < .007; i = np.where(m)[0]; top = i[np.argsort(-p[i, 1])[:12]]; y[k] = p[top[:3], 1].mean(); x[k] = p[top, 0].mean()
        from scipy.ndimage import gaussian_filter1d as soft
        self.z, self.y, self.x = z, soft(y, 3, mode='nearest'), soft(x, 6, mode='nearest'); t = np.stack([np.gradient(self.z), np.gradient(self.y)], 1); t /= np.linalg.norm(t, axis=1, keepdims=True); self.t, self.up = t, np.stack([-t[:, 1], t[:, 0]], 1)
        self.d = np.r_[0, np.cumsum(np.hypot(np.diff(self.z), np.diff(self.y)))]; self.first = np.interp(z0, self.z, self.d); self.cap = cap; self.tree = cKDTree(np.c_[self.z, self.y]); self.ends = z0, z1
    def at(self, s):
        """Place, direction along the neck and direction out of it, at s from withers (0) to poll (1)."""
        d = self.first + s * (self.d[-1] - self.first); f = lambda v: np.interp(d, self.d, v); return np.stack([f(self.x), f(self.y), f(self.z)], 1), unit(np.stack([d * 0, f(self.t[:, 1]), f(self.t[:, 0])], 1)), unit(np.stack([d * 0, f(self.up[:, 1]), f(self.up[:, 0])], 1))
    def lay(self, q):
        """Press down whatever would stand above the crest, so the outline stays one clean arch."""
        f = q.reshape(-1, 3).copy(); _, k = self.tree.query(f[:, [2, 1]]); r = f[:, [2, 1]] - np.c_[self.z, self.y][k]; h = (r * self.up[k]).sum(1)
        cap = self.cap * smooth(self.ends[0] - .06, self.ends[0] + .16, self.z[k]) * (1 - .35 * smooth(self.ends[1] - .10, self.ends[1], self.z[k])) + .0035
        over = np.maximum(h, 0); low = cap * np.tanh(over / cap); f[:, [2, 1]] -= self.up[k] * (over - low)[:, None]; return f.reshape(q.shape)


def comb(H, B, breed, budget, seed=21):
    """Build the whole groom for one breed."""
    g = breed['groom']; rng = np.random.default_rng(seed); S = Surface(B, H); C = Coil(); J = B['field'].carried['joints']; noise = lambda s, f, ph: np.sin(s * f + ph) * .6 + np.sin(s * f * 2.3 + ph * 1.7) * .4
    prof = lambda t: np.interp(t, *ROOTED); old = lambda t: np.interp(t, [0, .12, .3, .7, .88, 1], [.62, .86, 1, .96, .74, .30])
    # --- mane ------------------------------------------------------------------
    m = g['mane']; poll = (J['ear_01_l_051'] + J['ear_01_r_055']) / 2; here = B['field'].shift(.4)[2] if breed.get('frame') else 0; crest = Crest(S, B['field'], m['start'] + here, poll[2] - m.get('top', .046), m['cap']); N = m['locks']; left = int(round(N * m['left'])); parts_ = [(even(k, rng), sgn) for k, sgn in ((left, 1), (N - left, -1))]
    s = np.concatenate([a[0][0] for a in parts_]); layer = np.concatenate([a[0][1] for a in parts_]); side = np.concatenate([np.full(len(a[0][0]), a[1]) for a in parts_]); at, tang, up = crest.at(s)
    # the parting itself: every lock starts beyond it on the far side and crosses over, the under coat nearest
    q = at + np.stack([-side * (.019 + m.get('over', 0) - .020 * layer), np.full(N, .02), np.zeros(N)], 1); _, i = S.tree.query(q); soft = smooth(.0, .20, s); root = S.p[i] - S.n[i] * (.003 + .006 * (1 - soft))[:, None]
    hank = None
    if m.get('hanks'):
        # neighbours fall together in uneven hanks, each with its own length, wave and point
        hank = np.zeros(N, int); mid = []
        for sgn in (1, -1):
            k = np.where(side == sgn)[0]; h = max(3, int(round(m['hanks'] * len(k) / N))); c = (np.arange(h) + .5 + rng.uniform(-.38, .38, h)) / h; hank[k] = np.abs(s[k][:, None] - c).argmin(1) + len(mid); mid += list(c)
        beat, reach = rng.uniform(0, 2 * np.pi, len(mid)), rng.uniform(1 - m.get('uneven', .3), 1.06, len(mid))
    length = m['length'] * np.interp(s, [0, .15, .5, .85, 1], m['shape']) * rng.uniform(1 - m['ragged'], 1.04, N) * (1 - .22 * (1 - layer) * (m['ragged'] > .1))
    if hank is not None: length = length * reach[hank]
    first = up * (m['lift'] * rng.uniform(.5, 1., N) * (.15 + .85 * smooth(0, .30, s)) * (1 - m.get('flat', 0) * smooth(.45, .85, s)))[:, None] + np.stack([side * (.95 + .3 * rng.random(N)), np.zeros(N), np.zeros(N)], 1) + tang * rng.normal(0, .07, N)[:, None]
    # nothing may reach back under the saddle: each lock has its own line in front of the pad
    pad = np.minimum(m['pad'] + here + .11 * rng.random(N) ** 1.3 * smooth(.05, .35, s), root[:, 2] - .012); order = np.arange(N) % 2 == 0
    # the front of the neck, the throat and the cheek stay free: locks from the upper neck run back along it, not down over the jaw
    room = np.interp(s, [0, .5, 1], [1, 1, .86]) * (rng.uniform(.52, 1.04, N) if hank is None else (rng.uniform(.62, 1.0, len(mid))[hank] * rng.uniform(.86, 1.08, N)))
    if m.get('free'): first = first - tang * (.95 * smooth(.45, .95, s) * rng.uniform(.8, 1.1, N))[:, None]
    def behind(p, k, ease_=.42):
        r = p[:, [2, 1]] - np.c_[crest.z, crest.y][(i := crest.tree.query(p[:, [2, 1]])[1])]; along = crest.d[i] / crest.d[-1]; deep = -(r * crest.up[i]).sum(1); most = np.interp(along, [.30, .50, .70, 1], [.70, .34, m['free'][1], m['free'][0]]) * room[k]
        out = p.copy(); out[:, [2, 1]] += crest.up[i] * (np.maximum(deep - most, 0) * ease_)[:, None]; return out
    for cols, pick in ((3, order), (2, ~order)):
        k = np.where(pick)[0]; rows = m['rows'] + (3 if cols == 2 else 0)
        fine = rows * 3 - 2; L = hang(S, root[k], first[k], length[k], fine, .003 + layer[k] * m['depth'] * (1 - m.get('flat', 0) * smooth(.45, .85, s[k])), np.stack([k * 0., k * 0. - .15, m.get('sweep', .10) - m.get('back', 0) * smooth(.55, .97, s[k])], 1) + np.stack([side[k] * .5, k * 0 - .3, k * 0 + .15], 1) * (1 - smooth(.02, .30, s[k]))[:, None], weight=.62 / 1.6, keep=.74, back=pad[k], side=side[k], sub=1, guide=(lambda p, k=k: behind(p, k)) if m.get('free') else None)
        # points sit closer together near the root, where a lock has to bend over the ridge of the neck
        g_ = (np.linspace(0, 1, rows) ** 1.5) * (fine - 1); lo = np.minimum(g_.astype(int), fine - 2); fr = (g_ - lo)[None, :, None]; L = L[:, lo] * (1 - fr) + L[:, lo + 1] * fr
        # a lock caught on the ridge would run along it like a wire: give it its neighbour's fall instead
        run = np.abs((unit(L[:, -1] - L[:, 0]) * tang[k]).sum(1)) > .62 + .3 * (1 - smooth(.04, .22, s[k])); caught = np.where(run | ((L[:, -1, 0] - at[k, 0]) * side[k] < min(.035, m['length'] * .15)))[0]; free_ = np.setdiff1d(np.arange(len(k)), caught)
        for c in caught if len(free_) else ():
            near = np.argsort(np.abs(s[k] - s[k[c]]) + 9. * (side[k] != side[k[c]])); near = near[~np.isin(near, caught)][0]; L[c] = S.push((L[near] - L[near, 0] + root[k[c]]), .003 + layer[k[c]] * m['depth'] * np.linspace(0, 1, rows))[0]; L[c, 0] = root[k[c]]
        L = ease(L); phase = noise(s[k], 26, 1.) * 1.7 + layer[k] * 1.1
        if hank is not None:
            t = smooth(.18, 1., np.linspace(0, 1, rows)); phase = beat[hank[k]] + layer[k] * .8 + rng.uniform(-.35, .35, len(k))
            for b in np.unique(hank[k]):
                e = hank[k] == b; along = unit(tang[k][e].mean(0)); q = (L[e] * along).sum(2); L[e] += along * ((q.mean(0) - q) * (m.get('gather', .5) * t)[None] * rng.uniform(.6, 1.1, (e.sum(), 1)))[..., None]
        a = np.repeat(tang[k][:, None], rows, 1); L = wave(L, a, m['wave'] * rng.uniform(.6, 1.25, len(k)), rng.uniform(.9, 1.15, len(k)) * m['pitch'], phase, length[k])
        L = L + np.stack([side[k][:, None] * np.linspace(0, 1, rows)[None] * layer[k][:, None] * .012, np.zeros((len(k), rows)), np.zeros((len(k), rows))], 2)
        if m.get('free'): L[:, 2:] = behind(L[:, 2:].reshape(-1, 3), np.repeat(k, rows - 2), .8).reshape(L[:, 2:].shape); L = ease(L)
        L[:, 1:, 2] = np.maximum(L[:, 1:, 2], pad[k][:, None]); L = crest.lay(L); out = S.push(L[:, 1:].reshape(-1, 3), .0022)[0].reshape(L[:, 1:].shape); L[:, 1:] = out; L[:, 1:3] = S.push(L[:, 1:3].reshape(-1, 3), np.repeat(.0012 + .0033 * soft[k], 2))[0].reshape(L[:, 1:3].shape)
        # ribbons lie flat on the neck, never on edge
        n = S.n[S.tree.query(L.reshape(-1, 3), workers=-1)[1]].reshape(L.shape); n = unit(n + np.stack([side[k] * .35, k * 0 + .1, k * 0], 1)[:, None]); n = ease(n, 4); flat = np.cross(n, np.gradient(L, axis=1)); flat *= np.where((flat * tang[k][:, None]).sum(2, keepdims=True) < 0, -1, 1); flat = ease(unit(flat + tang[k][:, None] * .15), 2)
        for j, e in enumerate(k):
            w = m['width'] * (.75 + .5 * rng.random()) * np.interp(np.linspace(0, 1, rows), [0, .10, .30, .66, .88, 1], [.50 - .28 * (1 - smooth(.10, .30, s[e])), .92, 1, .95, .72, .26]) * (1 - .45 * smooth(.88, 1., s[e])) * (.45 + .55 * smooth(0, .16, s[e])); C.lock(L[j], flat[j], w, strip(rng.integers(0, 5) if layer[e] < .6 else rng.integers(2, 7), rng.random() < .5), 'mane', cols, .08 * soft[e] if cols == 3 else 0)
    # --- forelock ----------------------------------------------------------------
    f = g['forelock']; N = f['locks']; F = B['field']; up = F.face1[2]; lat = F.face1[1]; fwd = F.face1[0]; rows = f['rows']
    # every lock is rooted on the poll between the ears: the front ones short and under, the back ones long and over
    e = (S.p - poll) @ np.stack([fwd, lat, up], 1); bed = np.where((np.abs(e[:, 1]) < .036) & (e[:, 0] > -.040) & (e[:, 0] < .036) & (e[:, 2] > -.02) & (e[:, 2] < .06) & (S.n @ up > .45))[0]; ground = cKDTree(e[bed][:, :2])
    u, over = even(N, rng, .45); u = 2 * u - 1; _, i = ground.query(np.c_[.030 - .062 * over, u * .032 * (1 - .45 * over)]); i = bed[i]; root = S.p[i] - S.n[i] * .006
    many = 7 if breed.get('frame') else 5; bunch = (np.array([-.92, -.50, -.10, .30, .74]) if many == 5 else np.array([-.95, -.64, -.34, -.05, .25, .55, .88])) + rng.uniform(-.06, .06, many); near = np.abs(u[:, None] - bunch).argmin(1); fan = u * (1 - f['part'] * .35) + np.sign(u) * f['part'] * .30 + rng.normal(0, .05, N)
    length = f['length'] * (.70 + .34 * over) * rng.uniform(.80, 1.06, N) * (1 - .42 * np.abs(u) ** 1.5) * (np.array([.86, 1.02, .90, 1.05, .92]) if many == 5 else np.array([.80, .96, 1.06, .92, 1.04, .90, .84]))[near]
    edge = np.abs(u); room = rng.uniform(.72, 1.30, N); fan = fan * (1 + rng.uniform(-.55, .50, N) * smooth(.45, .9, edge)); length = length * (1 - rng.uniform(0, .45, N) * smooth(.55, 1., edge))
    def between(p):
        """Pass between the ears: spread out only once the hair is in front of them."""
        a = (p - poll) @ fwd; b = (p - poll) @ lat; lim = np.interp(a, [.02, .06, .10], [.036, .050, .20]) * room; return p + lat * (lim * np.tanh(b / lim) - b)[:, None]
    L = hang(S, root, fwd * .9 + S.n[i] * ((.04 + .10 * over) if breed.get('frame') else (.16 + .20 * over))[:, None] + lat * (fan * .55)[:, None], length, rows, .0035 + over * f['depth'], np.tile(fwd * .5, (N, 1)) + lat * (fan * .95)[:, None], keep=.7, guide=between); L = ease(L)
    # neighbours draw together towards their tips and end in points, as real locks do
    t = np.linspace(0, 1, rows); 
    for b in range(many):
        k = near == b
        if k.sum() > 1: c = L[k].mean(0); L[k] += lat * (((c - L[k]) @ lat) * ((.62 if many == 5 else .46) * smooth(.25, 1., t))[None] * (1 - .55 * smooth(.5, .9, edge[k]))[:, None])[..., None]
    L = wave(L, np.repeat(np.tile(lat, (N, 1))[:, None], rows, 1), np.full(N, f['wave']) * rng.uniform(.5, 1.2, N), np.full(N, f['pitch']), bunch[near] * 5 + u, length); L = clear(L, [J['eye_l_059'], J['eye_r_063']], .050, .036)
    for j in range(N): C.lock(L[j], np.repeat(lat[None], rows, 0), f['width'] * (.75 + .5 * rng.random()) * (1 - .30 * smooth(.6, .9, edge[j])) * np.interp(t, *ROOTED), strip(rng.integers(5, 8) if over[j] > .62 or edge[j] > .72 else rng.integers(2, 6), rng.random() < .5), 'forelock', 2)
    # --- tail ----------------------------------------------------------------------
    t = g['tail']; shift = np.array([0, breed['dock'], -breed['quarters']['back']]); dock = np.array([J[k] for k in ('tail_01_0367', 'tail_02_0368', 'tail_03_0369')]) + shift; x0 = dock[0, 0]; end = t['end']; from scipy.ndimage import gaussian_filter1d; from anatomy import curve
    # out over the dock, then down in one long bow, with a slow sway of its own
    path = np.array([dock[0] + [0, .016, .010], dock[1] + [0, .008, -.004], [x0, 1.370, -1.040], [x0 + .008, 1.20, -1.036], [x0 + .012, 1.0, -1.026], [x0, .72, -1.024], [x0 - .010, .45, -1.034], [x0 - .004, end, -1.070]])
    if 'carry' in t:
        # carried: how high and how far out the tail leaves the horse, 0 hanging quietly to 1 flagged
        c = t['carry']; a, b = dock[0], dock[1]; back = b[2]; far = back - .075 * c; low = a[1] - end; at_ = lambda f, dx, dz: [x0 + dx, a[1] - low * f, far + dz]
        path = np.array([a + [0, .016 + .012 * c, .010], b + [0, .008 + .075 * c, -.004 - .006 * c], [x0, a[1] - .182 + .140 * c, back - .038 - .080 * c], at_(.29, .008, -.032 - .026 * c), at_(.43, .012, -.022 - .004 * c), at_(.64, .0, -.018 + .018 * c), at_(.84, -.010, -.026 + .028 * c), [x0 - .004, end, far - .055 + .02 * c]])
    main = np.stack([np.interp(np.linspace(0, 1, 161), np.linspace(0, 1, len(c)), c) for c in curve(path, False, 40).T], 1); main = gaussian_filter1d(main, 4, axis=0, mode='nearest'); D = np.r_[0, np.cumsum(np.linalg.norm(np.diff(main, axis=0), axis=1))]; at = lambda v: np.stack([np.interp(v, D / D[-1], main[:, c]) for c in range(3)], -1)
    stump = np.where((np.linalg.norm(S.p - main[np.linspace(0, 40, 81).astype(int)][:, None], axis=2).min(0) < .062 + t.get('cover', 0) * .8) & (S.p[:, 2] < dock[0, 2] + .012 + t.get('cover', 0)) & (S.p[:, 1] > dock[2, 1] - .02) & (np.abs(S.p[:, 0] - x0) < .062))[0]; bed = cKDTree(S.p[stump])
    # hair hangs in a few heavy hanks, each with its own wave and its own length
    H_ = t['hanks']; turn = (np.arange(H_) + rng.uniform(-.25, .25, H_)) / H_ * 2 * np.pi; hub = np.where(np.arange(H_) % 3 == 2, .38, .80); beat = rng.uniform(0, 2 * np.pi, H_); swing = t['wave'] * rng.uniform(.7, 1.25, H_); reach = 1 - t['ragged'] * rng.random(H_); hx, hz = np.cos(turn) * hub, np.sin(turn) * hub
    full = PchipInterpolator([0, .07, .18, .36, .56, .80, 1], np.array(t['shape']) * t['wide'])
    budget -= g['feather']['locks'] // 4 * 4 * g['feather']['rows'] * 2 if g.get('feather') else 0; used = 0; want = budget - C.count; plan = []
    while used < want:
        cols = 3 if len(plan) % 2 else 2; rows = t['rows'] + (3 if cols == 2 else 0); left = want - used
        if left < 110: cols, rows = {0: (2, left // 2), 1: (3, 9)}[left % 2]
        if cols == 2 and rows > 30: rows = 16
        used += cols * rows; plan.append((cols, rows))
    N = len(plan); down, _ = even(N, rng, .5); phi = (np.arange(N) * 2.39996323 + rng.uniform(-.3, .3, N)) % (2 * np.pi); ring = np.sqrt((np.arange(N) * .7548776662 + .3) % 1 * .90 + .10)
    for j, (cols, rows) in enumerate(plan):
        # rooted on the dock, all the way down it, a little under the skin
        v0 = down[j] ** 1.15 * t['dock']; c0 = at(v0) + np.array([0, .004, 1.]) * t.get('cover', 0) * max(0, 1 - down[j] / (.30 if abs(np.cos(phi[j])) < .55 or not t.get('beside') else .75)); out = np.array([np.cos(phi[j]) * (.030 + t.get('beside', 0) * max(0, 1 - down[j] / .5)), .022 + .012 * np.sin(phi[j] * .5), np.sin(phi[j]) * .012]); aim = c0 + out
        side_ = bool(t.get('beside')) and j % 3 == 2
        if side_: q_ = rng.random(); aim = dock[0] * (1 - q_) + dock[1] * q_ + np.array([(1 if j % 6 == 2 else -1) * (.020 + (t['beside'] - .012) * rng.random() * (1 - .5 * q_)), .030 - .038 * rng.random(), .020 * (1 - q_)])      # a third start on the sides of the dock and hang over it and the hollow below
        _, i = bed.query(aim); i = stump[i]; root = S.p[i] - S.n[i] * .006
        x, z = np.cos(phi[j]) * ring[j], np.sin(phi[j]) * ring[j]; b = ((hx - x) ** 2 + (hz - z) ** 2).argmin(); tip = reach[b] * (1 - .16 * rng.random() ** 1.5); u = np.linspace(0, 1, rows) ** (1.35 if side_ else .92); v = v0 + (tip - v0) * u; c = at(v); r = full(v); pull = .10 + .42 * smooth(.25, 1., v)
        o = np.stack([(x + (hx[b] - x) * pull) * r, np.zeros(rows), (z + (hz[b] - z) * pull) * r * .92], 1)
        a = 2 * np.pi * v * D[-1] / t['pitch']; grow = smooth(.08, .42, v) * (1 - .25 * smooth(.8, 1, v)); o += np.stack([np.sin(a + beat[b]) * swing[b] * grow, np.zeros(rows), np.cos(a * .83 + beat[b] * 1.7) * swing[b] * .8 * grow], 1); o += np.stack([np.sin(a * 1.9 + j), np.zeros(rows), np.cos(a * 1.7 + j * 2)], 1) * .0045 * grow[:, None]
        blend = smooth(0, .24, v - v0)[:, None]; l = c + (root - c0) * (1 - blend) + o * blend
        if side_: fall = smooth(.02, .30, v - v0)[:, None]; s_ = (v - v0)[:, None] * D[-1]; out_ = np.array([np.sign(root[0] - x0), 0, 0]); l = (root + s_ * np.array([0, -1., -.10]) + out_ * (.06 * s_ + .030 * (1 - np.exp(-s_ / .025)))) * (1 - fall) + (c + o) * fall      # these swing out round the dock, fall straight down first and close the hollow under it
        l[:, 2] += .062 * np.clip(z + .35, 0, 1) * (1 - (.8 * abs(x) if t.get('beside') else 0)) * smooth(.025, .085, root[1] - l[:, 1]) * (1 - smooth(.18, .42, v))     # the inner hair lies against the quarters: no daylight under the dock
        free, _, _ = S.push(l, .004); l = np.where(np.linspace(0, 1, rows)[:, None] > .02, free, l)
        ac = np.array([-np.sin(phi[j]), 0, np.cos(phi[j]) * .80]); low = v0 < .05; C.lock(l, np.repeat(ac[None], rows, 0), t['width'] * (.75 + .5 * rng.random()) * prof(np.linspace(0, 1, rows)) * np.interp(v, [0, .08, .2], [.62, .85, 1]), strip(rng.integers(0, 5) if ring[j] < .75 else rng.integers(1, 7), rng.random() < .5), 'tail', cols, .08 if cols == 3 else 0)
    # --- feather ---------------------------------------------------------------------
    if g.get('feather'):
        e = g['feather']; y = S.p[:, 1]; low = np.where((y > e['low']) & (y < e['high']) & (S.n[:, 1] < .75))[0]; limb = B['field'].limbs; r = []
        for sgn in (1, -1):
            for front in (1, 0):
                L = limb[(sgn, front)]; L = L + B['field'].move(L) if breed.get('frame') else L; k = low[(np.sign(S.p[low, 0]) == sgn) & ((S.p[low, 2] > 0) == bool(front))]; rear = np.interp(S.p[k, 1], L[:, 1], L[:, 2]) - S.p[k, 2]; w = np.clip(.25 + rear / .03, .04, 1) * np.interp(S.p[k, 1], [e['low'], e['low'] + .05, e['high']], [1, 1, .25]) if not e.get('silk') else np.maximum(np.clip(.22 + rear / .040, .0, 1) ** 1.3 * np.interp(S.p[k, 1], [e['low'], .125, .19, .27, .34, e['high']], [.55, .9, 1, .60, .20, .002]), np.interp(S.p[k, 1], [e['low'], .115, .155, .20, .25], [.62, .70, .50, .20, 0])) + 1e-6;     # below the fetlock it grows all round
                r.append(rng.choice(k, e['locks'] // 4, replace=False, p=w / w.sum()))
        r = np.concatenate(r); N = len(r); rear = np.clip(-S.n[r, 2], 0, 1); length = e['length'] * (.62 + .5 * rear) * rng.uniform(.82, 1.1, N); rows = e['rows']; L = ease(hang(S, S.p[r] - S.n[r] * .002, S.n[r] * .45 + np.array([0, -.9, -.20]), length, rows, .004 + rng.random(N) * .016, S.n[r] * .32 + [0, 0, -.12], keep=.66)); ac = unit(np.cross(S.n[r], [0, 1., 0]))
        if e.get('silk'):
            # long soft hair: short high on the cannon, long and full at the fetlock, falling in fine locks over the hoof
            h_ = S.p[r, 1]; deep = rng.random(N); behind_ = smooth(-.55, .45, rear_ := -S.n[r, 2]); length = e['length'] * np.interp(h_, [.10, .14, .20, .28, .36, e['high']], [.50, .80, 1, .84, .58, .34]) * rng.uniform(.56, 1.14, N) * (.46 + .54 * behind_); full = np.interp(h_, [.10, .20, .30, e['high']], [.8, 1, .55, .10]) * (.45 + .55 * behind_)
            L = ease(hang(S, S.p[r] - S.n[r] * .003, S.n[r] * (.30 + .45 * deep * full)[:, None] + np.array([0, -.9, -.12]), length, rows * 3 - 2, .003 + deep * .026 * full, S.n[r] * (.16 + .42 * deep * full)[:, None] + [0, -.1, -.10], keep=.72, sub=1), 3)[:, ::3]
            bunch_ = np.round((S.p[r, 0] * 1.0 + h_ * .5) / .011) + np.sign(S.p[r, 0]) * 50 + (S.p[r, 2] > 0) * 500 + np.round(S.n[r, 2]) * 5000
            for b in np.unique(bunch_): k = bunch_ == b; c_ = L[k].mean(0); L[k] += (c_ - L[k]) * np.array([1, 0, 1]) * (.24 * smooth(.35, 1., np.linspace(0, 1, rows)))[None, :, None]
            L = wave(L, np.repeat(ac[:, None], rows, 1), rng.uniform(.002, .007, N), rng.uniform(.09, .16, N), bunch_ * 1.7 + rng.uniform(-.8, .8, N), length); L[..., 1] = np.maximum(L[..., 1], .010 + .012 * deep[:, None])
            free = S.push(L.reshape(-1, 3), np.tile(np.r_[.0005, np.full(rows - 1, .0045)], N))[0].reshape(L.shape); L[:, 1:] = free[:, 1:]; L[:, 0] = np.where((h_ > .20)[:, None], S.p[r] - S.n[r] * .004, L[:, 0])      # no lock dips back under the skin and leaves a loose white dash
        else: L = wave(L, np.repeat(ac[:, None], rows, 1), np.full(N, .003), np.full(N, .16), S.p[r, 1] * 30 + S.n[r, 0] * 2, length)
        if e.get('silk'):
            # both ends of a lock are drawn with the loose tips of the picture: the hair begins strand by strand, not as a cut flake
            u = np.linspace(0, 1, rows)
            for j in range(N): m = rng.uniform(.42, .62); C.lock(L[j], np.repeat(ac[j][None], rows, 0), e['width'] * (.7 + .6 * rng.random()) * np.interp(u, [0, .3, .65, 1], [.45, .95, 1, .60]), strip(rng.integers(4, 8), rng.random() < .5, .0, .985), 'feather', 2, along_strip=np.interp(u, [0, .36, .66, 1], [.97, m, m + .04, rng.uniform(.93, .995)]))
        else:
            for j in range(N): C.lock(L[j], np.repeat(ac[j][None], rows, 0), e['width'] * (.7 + .6 * rng.random()) * old(np.linspace(0, 1, rows)), strip(rng.integers(1, 6), rng.random() < .5, .012 + .30 * rng.random()), 'feather', 2)
    return C, S


def strands(size=2048, seed=5):
    """Eight locks of hair, root at the top, each drawn strand by strand. Returns light and cover,
    half as tall as wide: strands need width to stay fine, and hardly change along their length."""
    import cv2
    ss = 3 if size < 2000 else 2; W = H_ = size * ss; w = W // STRIPS; light, cover = np.zeros((H_, W), np.float32), np.zeros((H_, W), np.float32); rng = np.random.default_rng(seed)
    for k in range(STRIPS):
        n = int([150, 135, 120, 110, 95, 85, 60, 40][k] * (size / 1024) ** .75); L, A = np.zeros((H_, w), np.float32), np.zeros((H_, w), np.float32); clumps = np.sort(rng.uniform(.18, .82, 3 + k % 3)); order = rng.permutation(n)
        for j in order:
            x0 = (j + rng.uniform(.1, .9)) / n * .84 + .08; c = clumps[np.abs(clumps - x0).argmin()]; end = rng.uniform(.70, 1.0) if rng.random() < .75 else rng.uniform(.38, .8); t = np.linspace(0, end, 40)
            pull = .62 * (t ** 1.8); sway = .012 * np.sin(t * rng.uniform(5, 9) + rng.uniform(0, 6)) * t; x = (x0 * (1 - pull) + c * pull + sway) * w; pts = np.stack([x, t * (H_ - 1)], 1)
            tone = np.clip(.71 + .075 * rng.normal(), .54, 1); thick = max(1, int(round(ss * rng.choice([1, 1.5, 2], p=[.35, .4, .25])))); 
            for a in range(39):
                fade = min(1, (end - t[a]) / .16); 
                if fade < .25 and thick > 1: thick = 1
                q = (np.round(pts[a] * 8).astype(int).tolist(), np.round(pts[a + 1] * 8).astype(int).tolist()); cv2.line(L, tuple(q[0]), tuple(q[1]), float(tone), thick, cv2.LINE_AA, 3); cv2.line(A, tuple(q[0]), tuple(q[1]), float(.35 + .65 * fade), thick, cv2.LINE_AA, 3)
        if k < 5: core = np.clip(1.15 - np.abs(np.linspace(-1, 1, w))[None] ** 2 * 1.35, 0, 1) * np.clip(1.35 - np.linspace(0, 1, H_)[:, None] * [1.75, 1.85, 1.95, 2.1, 2.3][k], 0, .92); L = np.where(A > .05, L, .64); A = np.maximum(A, core)
        light[:, k * w:(k + 1) * w] = np.where(A > .02, L, .64); cover[:, k * w:(k + 1) * w] = A
    f = lambda v: cv2.resize(v, (size, size // 2), interpolation=cv2.INTER_AREA); a = f(cover); l = f(light * np.maximum(cover, .02)) / np.maximum(f(np.maximum(cover, .02)), 1e-4); return np.clip(l, 0, 1), np.clip(a, 0, 1)
