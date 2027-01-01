"""Long hair for the proud horse: mane, forelock, tail and the feather over the hooves. Every lock starts under the skin
of the standing horse and falls under its own weight; neighbours fall together in hanks that share a wave and an end.
Picture and locks are drawn here from nothing. Metres of the file, +Z ahead, +Y up, the left of the horse on +X."""
import numpy as np, cv2
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter1d

unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)
ease = lambda x: (lambda t: t * t * (3 - 2 * t))(np.clip(x, 0, 1))
STRIPS = 8                                       # locks in the picture: 0-3 full, 4-5 looser, 6-7 a few hairs
MANE, FORELOCK, TAIL, FEATHER = 0, 1, 2, 3


def picture(size=1024, seed=11):
    """eight locks side by side, root at the top, drawn hair by hair: light (grey, about .66) and cover"""
    r = np.random.default_rng(seed); k = 3; n = size * k; w = n // STRIPS; light = np.full((n, n), .64, np.float32); cover = np.zeros((n, n), np.float32); t = np.linspace(0, 1, 48)
    for c in range(STRIPS):
        count = [330, 310, 290, 260, 190, 150, 70, 34][c]; tips = np.sort(r.uniform(.20, .80, [3, 4, 3, 5, 4, 4, 3, 2][c])); reach = r.uniform(.80, 1.0, len(tips)); reach[r.integers(len(tips))] = 1.; L = np.full((n, w), .64, np.float32); A = np.zeros((n, w), np.float32)
        for j in r.permutation(count):
            x0 = .055 + .89 * (j + r.uniform(0, 1)) / count; b = np.abs(tips - x0).argmin(); edge = abs(x0 - .5) * 2; end = reach[b] * (1 - .55 * r.beta(1.1, 3.2) - .16 * edge * r.uniform()); pull = (.30 + .55 * r.uniform()) * ease(t ** 1.25 / .95); sway = .020 * np.sin(t * r.uniform(5, 11) + r.uniform(0, 6)) * t + .010 * np.sin(t * r.uniform(16, 26) + r.uniform(0, 6)) * t; x = np.clip(x0 * (1 - pull) + tips[b] * pull + sway, .02, .98) * w
            if end < .1: continue
            u = np.linspace(0, 1, 44); q = np.stack([np.interp(u * end, t, x), u * end * (n - 1)], 1); thick = r.choice([1.6, 2.2, 3.0, 3.8], p=[.30, .36, .24, .10]); tone = float(np.clip(.655 + .085 * r.normal(), .44, .95)); near = float(np.clip(.5 + .5 * r.uniform(), 0, 1))
            for a in range(len(q) - 1):
                s = max(1, int(round(thick * (1 - .62 * u[a] ** 2.2)))); p = tuple(np.round(q[a] * 16).astype(int).tolist()); e = tuple(np.round(q[a + 1] * 16).astype(int).tolist()); cv2.line(L, p, e, tone * (1 + .05 * np.sin(u[a] * 14 + j)), s, cv2.LINE_AA, 4); cv2.line(A, p, e, 1. if near > .2 else .8, s, cv2.LINE_AA, 4)
        if c < 4:                                # a full lock has more hair behind it: closed in the middle, open at the sides and the end
            v = np.linspace(0, 1, n)[:, None]; u = np.abs(np.linspace(-1, 1, w))[None]; core = np.clip((1.02 - u ** 2 * 1.12) * 2.2, 0, 1) * np.clip((([.86, .82, .78, .70][c]) - v) * 2.2, 0, 1) * np.clip(cv2.blur(A, (2 * k * 9 + 1, 2 * k * 25 + 1)) * 2.4 - .75, 0, 1); deep = A < .5; L = np.where(deep & (core > .02), .52, L); A = np.maximum(A, core)
        light[:, c * w:(c + 1) * w] = L; cover[:, c * w:(c + 1) * w] = A
    f = lambda q: cv2.resize(q, (size, size), interpolation=cv2.INTER_AREA); a = f(cover); l = f(light * np.maximum(cover, .02)) / np.maximum(f(np.maximum(cover, .02)), 1e-4); far = cv2.GaussianBlur(l * a, (0, 0), 5) / np.maximum(cv2.GaussianBlur(a, (0, 0), 5), 1e-3); l = np.where(a > .04, l, np.where(far > .2, far, .62))
    return np.dstack([np.repeat((np.clip(l, 0, 1) * 255)[..., None], 3, 2), np.clip(a * 1.06, 0, 1) * 255]).round().astype(np.uint8)


class Skin:
    """the standing horse, for hair to lie on"""
    def __init__(self, P, N, T, S, names):
        self.P, self.N, self.S, self.names, self.tree = P, N, S, names, cKDTree(P)
    def at(self, q, k=8):
        d, i = self.tree.query(q, k); w = 1 / (d + 2e-3) ** 2; w /= w.sum(-1, keepdims=True); return (self.P[i] * w[..., None]).sum(-2), unit((self.N[i] * w[..., None]).sum(-2)), i[..., 0]
    def push(self, q, gap):
        """out of the skin until `gap` above it"""
        for _ in range(2): b, n, _i = self.at(q); h = ((q - b) * n).sum(-1); near = np.linalg.norm(q - b, axis=-1) < .14; q = q + n * (np.maximum(gap - h, 0) * near)[..., None]
        return q
    def weights(self, q):
        """soft: the average of what the skin round there does"""
        d, i = self.tree.query(q, 10); w = np.exp(-(d / .03) ** 2) + 1e-6; w /= w.sum(-1, keepdims=True); return np.einsum('...k,...kj->...j', w, self.S[i])


def fall(skin, root, first, length, rows, gap, drift, stiff=.62, guide=None):
    """locks (n, rows, 3) from `root`: they set out along `first`, bend down, and stay `gap` above the skin"""
    n = len(root); sub = 3; m = (rows - 1) * sub; step = (length / m)[:, None]; d = unit(first); p = root.copy(); out = [p.copy()]; g = np.array([0, -1., 0])
    for k in range(m):
        t = k / m; keep = stiff ** (1 / sub); d = unit(d * keep + (g + (drift(t) if callable(drift) else drift)) * (1 - keep)); q = p + d * step; lift = gap(t) if callable(gap) else gap * ease((t + .5 / m) / .16) if np.ndim(gap) else gap
        q2 = skin.push(q, lift); d2 = unit(q2 - p); q = p + d2 * step
        if guide: q = guide(q, t)
        d = unit(q - p) * .8 + d * .2; p = q
        if (k + 1) % sub == 0: out.append(p.copy())
    return np.stack(out, 1)


def calm(L, times=2):
    for _ in range(times): L[:, 1:-1] = L[:, 1:-1] * .5 + (L[:, :-2] + L[:, 2:]) * .25
    return L


def even(n, r, jitter=.4): return (np.arange(n) + .5 + r.uniform(-jitter, jitter, n)) / n


class Locks:
    """ribbons with two or three points across; every point knows how freely it hangs and to which lock it belongs"""
    def __init__(self): self.P, self.N, self.X, self.uv, self.W, self.hang, self.T, self.count, self.rank, self.role, self.root = [], [], [], [], [], [], [], 0, [], [], []
    def add(self, line, normal, width, strip, W, hang, role, rank, cols=2, bow=0., v=(0., 1.), flip=False, shade=None):
        m = len(line); along = unit(np.gradient(line, axis=0)); side = unit(np.cross(along, normal)); up = unit(np.cross(side, along)); up *= np.sign((up * normal).sum(1, keepdims=True) + 1e-9); s = np.linspace(-1, 1, cols); u0, u1 = (strip + .02) / STRIPS, (strip + .98) / STRIPS
        if flip: u0, u1 = u1, u0
        P = line[:, None] + side[:, None] * (s[None, :, None] * width[:, None, None] / 2) + up[:, None] * ((1 - s ** 2)[None, :, None] * bow * width[:, None, None]); N = unit(up[:, None] + side[:, None] * s[None, :, None] * .45); N = N if shade is None else unit(N * .45 + shade[None, None] * .55); uv = np.stack(np.broadcast_arrays((u0 + (u1 - u0) * (s + 1) / 2)[None], np.linspace(*v, m)[:, None]), 2)
        i = (np.arange(m - 1)[:, None] * cols + np.arange(cols - 1)[None]).reshape(-1) + self.count; T = np.concatenate([np.stack([i, i + cols, i + 1], 1), np.stack([i + 1, i + cols, i + cols + 1], 1)])
        x = unit(side[:, None] - N * (N * side[:, None]).sum(2, keepdims=True)) * (-1 if flip else 1); self.P.append(P.reshape(-1, 3)); self.N.append(N.reshape(-1, 3)); self.X.append(x.reshape(-1, 3)); self.uv.append(uv.reshape(-1, 2)); self.W.append(np.repeat(W, cols, 0)); self.hang.append(np.repeat(hang, cols)); self.T.append(T); self.rank.append(np.full(len(T), rank)); self.role.append(np.full(m * cols, role)); self.root.append(np.repeat(line[:1], m * cols, 0)); self.count += m * cols
    def one_shine(self):
        """where locks lie over each other they share the direction of the hair and of the surface, or each would catch the light for itself and look like a tile"""
        P, N, X, role = (np.concatenate(a) for a in (self.P, self.N, self.X, self.role)); down = np.cross(N, X); turn = np.where(down[:, 1] > 0, -1., 1.); down = down * turn[:, None]
        for part, size, much in ((MANE, .024, .85), (TAIL, .022, .55), (FEATHER, .016, .85)):
            i = np.flatnonzero(role == part)
            if not len(i): continue
            d, j = cKDTree(P[i]).query(P[i], 48); w = np.exp(-(d / size) ** 2)[..., None]; n = unit((N[i][j] * w).sum(1)); a = unit((down[i][j] * w).sum(1)); n = unit(N[i] * (1 - much) + n * much); a = unit(down[i] * (1 - much) + a * much); N[i] = n; X[i] = unit(np.cross(a, n)) * turn[i][:, None]
        return N, X
    def done(self):
        N, X = self.one_shine(); W = np.concatenate(self.W); J = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, J, 1); rank = np.concatenate(self.rank); T = np.concatenate(self.T); o = np.argsort(rank, kind='stable')      # the most needed locks first: fewer of them are drawn far away
        return dict(P=np.concatenate(self.P), N=N, X=X, uv=np.concatenate(self.uv), J=J, W=w / w.sum(1, keepdims=True), hang=np.concatenate(self.hang), role=np.concatenate(self.role), root=np.concatenate(self.root), T=T[o], rank=rank[o])


ROOTED = lambda t: np.interp(t, [0, .05, .16, .40, .70, .90, 1], [.55, .74, .92, 1, .95, .74, .42])


class Crest:
    """the top of the neck from withers to poll"""
    def __init__(self, skin, z0, z1, ear, near=.014, low=1.4):
        P = skin.P; z = np.linspace(z0, z1, 90); q = []
        for a in z: m = np.flatnonzero((np.abs(P[:, 2] - a) < near) & (np.abs(P[:, 0]) < .05) & ~ear & (P[:, 1] > low)); i = m[np.argsort(-P[m, 1])[:4]]; q.append([P[i, 0].mean(), P[i, 1].max(), a])
        q = gaussian_filter1d(np.array(q), 3, axis=0, mode='nearest'); q[:, 0] = gaussian_filter1d(q[:, 0], 10, mode='nearest'); self.q = q; self.d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]; t = unit(np.gradient(q, axis=0)); self.t = t; self.up = unit(np.stack([t[:, 0] * 0, t[:, 2], -t[:, 1]], 1)); self.tree = cKDTree(q[:, 1:])
    def at(self, s): f = lambda a: np.stack([np.interp(s * self.d[-1], self.d, a[:, k]) for k in range(3)], 1); return f(self.q), unit(f(self.t)), unit(f(self.up))
    def press(self, L, cap):
        """no lock stands higher than `cap` over the line of the neck, so the outline stays one arch"""
        f = L.reshape(-1, 3).copy(); _, i = self.tree.query(f[:, 1:]); h = ((f - self.q[i]) * self.up[i])[:, 1:].sum(1); over = np.maximum(h, 0); f -= self.up[i] * (over - cap * np.tanh(over / cap))[:, None]; return f.reshape(L.shape)


def _ribbons(o, skin, L, flat, width, strip, W, role, rank, r, cols, bow, hang, roll=.18, shade=None):
    n = len(L); b, nn, _ = skin.at(L.reshape(-1, 3)); nn = nn.reshape(L.shape); nn = calm(unit(nn + flat[:, None]), 3); d = unit(np.gradient(L, axis=1)); nn = unit(nn - d * (nn * d).sum(2, keepdims=True)); x = np.cross(d, nn); a = r.normal(0, roll, n)[:, None, None]; nn = unit(nn * np.cos(a) + x * np.sin(a))
    for j in range(n): o.add(L[j], nn[j], width[j], strip[j], W[j], hang[j], role, rank[j], cols[j], bow, flip=bool(r.integers(2)), shade=None if shade is None else shade[j])


def mane(o, skin, crest, bones, r, main=1, locks=300, other=.25, long=.86, wave=.021, pitch=.235, thick=.040, stop=.50, curl=0.):
    """long and thick, two thirds and more of it on the side `main` (+1 = his left), some strands on the other; `curl` = 1: ringlets down to the withers too"""
    n = locks; far = int(round(n * other)); side = np.r_[np.full(n - far, main), np.full(far, -main)]; s = np.r_[even(n - far, r), even(far, r)]; layer = np.r_[(np.arange(n - far) * .6180339887) % 1, (np.arange(far) * .6180339887 + .3) % 1]; q, t, up = crest.at(s); small = side != main
    # the parting: a lock begins on the far side of the ridge and crosses over it, the upper hair from farthest over, so that no line of skin is open
    root = q + np.stack([-side * np.where(small, .010 * layer - .004, .022 * layer + .002), np.full(n, .02), np.zeros(n)], 1); b, nn, _ = skin.at(root); soft = ease(s / .16); root = b - nn * .005
    hank = np.zeros(n, int); beat, reach = [], []
    for sg, c in ((main, 15), (-main, 8)):
        k = np.flatnonzero(side == sg); m = (np.arange(c) + .5 + r.uniform(-.34, .34, c)) / c; hank[k] = np.abs(s[k][:, None] - m).argmin(1) + len(beat); beat += list(r.uniform(0, 2 * np.pi, c)); reach += list(r.uniform(.80, 1.08, c))
    beat, reach = np.array(beat), np.array(reach); length = long * np.interp(s, [0, .10, .30, .60, .85, 1], [.74, .92, 1.04, 1.04, .95, .80]) * reach[hank] * r.uniform(.90, 1.05, n) * np.where(small, .72, 1.) * (.86 + .14 * layer)
    first = up * (.55 * r.uniform(.5, 1, n) * (.35 + .65 * soft))[:, None] + np.stack([side * 1.0, np.zeros(n), np.zeros(n)], 1) + t * r.normal(-.10, .12, n)[:, None]; rows = 24; gap = .004 + layer * thick * (.55 + .45 * soft) * np.where(small, .55, 1.)
    sweep = np.stack([side * .10, np.zeros(n), np.interp(s, [0, .3, .7, 1], [.16, .20, .16, .02]) + r.normal(0, .05, n)], 1); stop = stop + .10 * r.uniform(size=n) * ease(s / .4)
    def guide(p, k): p = p.copy(); p[:, 2] = np.maximum(p[:, 2], np.minimum(stop, root[:, 2])); return p       # nothing reaches back under the saddle
    L = calm(fall(skin, root, first, length, rows, gap, sweep, guide=guide), 2); u = np.linspace(0, 1, rows); d = u[None] * length[:, None]
    # hanks draw together, then wave as one; every lock keeps a little will of its own
    for b in np.unique(hank):
        k = hank == b; e = unit(t[k].mean(0)); a = (L[k] * e).sum(2); L[k] += e * (((a.mean(0) - a) * (.42 * ease((u - .12) / .8))[None] * r.uniform(.5, 1.15, (k.sum(), 1))))[..., None]
    grow = np.clip(u * 3.2, 0, 1)[None]; phase = beat[hank][:, None] + r.uniform(-.55, .55, n)[:, None]; low = 1 - ease((s - .10) / .55); amp = (wave * r.uniform(.65, 1.3, n) * np.where(small, .8, 1.) * (1 - .55 * low * (1 - curl)))[:, None]; pitch = (pitch * (1 + .75 * low * (1 - curl)))[:, None]                 # low on the neck the locks fall long and smooth, else their turns read like scales
    L += t[:, None] * (amp * grow * np.sin(2 * np.pi * d / (pitch * r.uniform(.88, 1.14, n)[:, None]) + phase) + .0040 * grow * np.sin(2 * np.pi * d / (pitch * .52) + 5 * phase))[..., None]; out = np.stack([side, side * 0, side * 0], 1)[:, None]; L += out * (.009 * grow * (1 + np.sin(2 * np.pi * d / (pitch * 1.07) + phase + 1.6)) * (.4 + .6 * layer[:, None]))[..., None]
    L = crest.press(L, .017); L[:, 1:] = skin.push(L[:, 1:].reshape(-1, 3), np.repeat((.0025 + layer * .016)[:, None], rows - 1, 1).reshape(-1)).reshape(L[:, 1:].shape)
    own = skin.weights(root); lie = skin.weights(L.reshape(-1, 3)).reshape(n, rows, -1)
    for k_, name in enumerate(skin.names):             # where hair lies on the shoulder it goes with the neck and the chest, not with the leg
        if any(w in name for w in ('scapula', 'humerus', 'pectoral', 'shoulder', 'girth', 'belly', 'elbow', 'radius')): lie[..., bones['DEF-spine_03']] += lie[..., k_]; lie[..., k_] = 0
        if any(w in name for w in ('jaw', 'cheek', 'larynx', 'ear_')): lie[..., bones['DEF-neck_05']] += lie[..., k_]; lie[..., k_] = 0; own[:, bones['DEF-neck_05']] += own[:, k_]; own[:, k_] = 0
    f = (.55 * ease((u - .05) / .6))[None, :, None]; W = own[:, None] * (1 - f) + lie * f; W = np.stack([gaussian_filter1d(w, 1.5, axis=0, mode='nearest') for w in W])
    wide = np.where(layer < .5, .062, np.where(layer < .86, .046, .020)) * (1 - .30 * low) * r.uniform(.8, 1.2, n) * np.where(small, .82, 1.) * (.72 + .28 * soft); strip = np.where(layer < .5, r.integers(0, 4, n), np.where(layer < .86, r.integers(1, 6, n), r.integers(5, 8, n))); cols = np.where(layer < .86, 3, 2); hang = ease((u - .10) / .9)[None] * np.ones((n, 1))
    _ribbons(o, skin, L, np.stack([side * .5, side * 0 + .12, side * 0], 1), wide[:, None] * ROOTED(u)[None], strip, W, MANE, (layer + small * .05) , r, cols, .05, hang, roll=.07, shade=unit(np.stack([side * .93, side * 0 + .37, side * 0], 1)))      # each lock keeps its own depth and all take the light alike: crossing ribbons read as scales


def short(o, skin, crest, bones, r, main=1, locks=250, long=.265, stop=.50):
    """the thin mane of a fine-skinned horse: single silky strands of uneven length, all lying flat to the side `main`"""
    n = locks; s = even(n, r); layer = (np.arange(n) * .6180339887) % 1; q, t, up = crest.at(s); root = q + np.stack([-main * (.016 * layer - .004), np.full(n, .02), np.zeros(n)], 1); b, nn, _ = skin.at(root); root = b - nn * .004; rows = 14; u = np.linspace(0, 1, rows); slow = np.interp(s, np.linspace(0, 1, 23), r.uniform(.70, 1.18, 23)); length = long * np.interp(s, [0, .08, .25, .60, .88, 1], [.40, .66, .98, 1.08, .95, .72]) * slow * r.uniform(.55, 1.12, n) * (.80 + .20 * layer)
    first = up * (.24 + .22 * layer)[:, None] + np.array([main * 1., 0, 0]) - t * (.42 + r.normal(0, .10, n))[:, None]; L = calm(fall(skin, root, first, length, rows, .0025 + .0105 * layer, np.stack([np.full(n, main * .04), np.zeros(n), np.full(n, -.10) + r.normal(0, .05, n)], 1), stiff=.60, guide=lambda p, k: np.stack([p[:, 0], p[:, 1], np.maximum(p[:, 2], stop)], 1)), 2); d = u[None] * length[:, None]; beat = np.interp(s, np.linspace(0, 1, 15), r.uniform(0, 6.3, 15)); L += t[:, None] * (.0050 * np.clip(u * 3, 0, 1)[None] * np.sin(2 * np.pi * d / .19 + beat[:, None]))[..., None]
    L = crest.press(L, .008); L[:, 1:] = skin.push(L[:, 1:].reshape(-1, 3), np.repeat((.002 + .008 * layer)[:, None], rows - 1, 1).reshape(-1)).reshape(L[:, 1:].shape); W = skin.weights(L.reshape(-1, 3)).reshape(n, rows, -1)
    for k_, name in enumerate(skin.names):
        if any(w in name for w in ('scapula', 'humerus', 'pectoral', 'shoulder')): W[..., bones['DEF-spine_03']] += W[..., k_]; W[..., k_] = 0
        if any(w in name for w in ('jaw', 'cheek', 'larynx', 'ear_')): W[..., bones['DEF-neck_05']] += W[..., k_]; W[..., k_] = 0
    W = np.stack([gaussian_filter1d(w, 1., axis=0, mode='nearest') for w in W]); wide = np.where(layer < .5, .034, np.where(layer < .85, .026, .014)) * r.uniform(.75, 1.25, n); strip = np.where(layer < .5, r.integers(1, 5, n), np.where(layer < .85, r.integers(4, 6, n), r.integers(6, 8, n))); _ribbons(o, skin, L, np.stack([np.full(n, main * .5), np.full(n, .2), np.zeros(n)], 1), wide[:, None] * ROOTED(u)[None], strip, W, MANE, layer, r, np.where(layer < .85, 3, 2), .05, (.55 * ease((u - .15) / .85))[None] * np.ones((n, 1)), roll=.06, shade=np.tile(unit(np.array([main * .90, .43, 0])), (n, 1)))


def brush(o, skin, crest, bones, r, locks=420, long=.13):
    """a mane cut short that stands up along the ridge, highest in the middle of the neck: the Fjord horse. The hair of the middle (roots within 7 mm of the ridge) is dark in the game"""
    n = locks; s = even(n, r); lane = r.uniform(-1, 1, n); q, t, up = crest.at(s); q[:, 0] *= 0; mid = np.abs(lane) < .34; lane = np.where(mid, lane * .8, np.sign(lane) * (.55 + (np.abs(lane) - .34) * .68)); root = q + np.stack([lane * .020, np.full(n, .02), np.zeros(n)], 1); b, nn, _ = skin.at(root); root = b - nn * .006; root[:, 0] = lane * .020; rows = 6; u = np.linspace(0, 1, rows); tall = long * np.interp(s, [0, .10, .35, .7, .92, 1], [.30, .62, 1., 1., .80, .55]) * np.where(mid, r.uniform(1.0, 1.06, n), r.uniform(.82, .89, n) * (1 - .10 * np.abs(lane))); way = unit(up + np.stack([lane * .10, 0 * s, 0 * s], 1) + t * (.10 + r.normal(0, .035, n))[:, None])
    L = root[:, None] + way[:, None] * (u[None] * tall[:, None])[..., None]; W = np.repeat(skin.weights(root)[:, None], rows, 1)
    for k_, name in enumerate(skin.names):
        if any(w in name for w in ('jaw', 'cheek', 'larynx', 'ear_')): W[..., bones['DEF-neck_05']] += W[..., k_]; W[..., k_] = 0
    side = np.sign(lane) + (lane == 0); flat = np.stack([side, side * 0 + .1, side * 0], 1); _ribbons(o, skin, L, flat, (.034 * r.uniform(.8, 1.2, n))[:, None] * np.interp(u, [0, .5, 1], [1, 1, .8])[None], r.integers(0, 4, n), W, MANE, (np.arange(n) * .6180339887) % 1, r, np.full(n, 2), .04, (.10 * u)[None] * np.ones((n, 1)), roll=.5, shade=unit(np.stack([side * .8, side * 0 + .6, side * 0], 1)))


def fluff(o, skin, crest, bones, r, locks=600, long=.10):
    """the mane of a foal: short and woolly, standing up and leaning a little every way"""
    n = locks; s = even(n, r); lane = r.uniform(-1, 1, n); q, t, up = crest.at(s); root = q + np.stack([lane * .022, np.full(n, .02), np.zeros(n)], 1); b, nn, _ = skin.at(root); root = b - nn * .006; rows = 7; u = np.linspace(0, 1, rows); tuft = np.round(s * 34 + lane * .8); rr = np.random.default_rng(3); lean = rr.normal(0, .22, (80, 2))[tuft.astype(int) % 80]
    tall = long * np.interp(s, [0, .10, .35, .7, .92, 1], [.35, .70, 1., 1., .85, .65]) * r.uniform(.62, 1.08, n) * (1 - .22 * np.abs(lane)); way = unit(up + np.stack([lane * .30 + lean[:, 0] + r.normal(0, .10, n), 0 * lane, 0 * lane], 1) + t * (-.18 + lean[:, 1] * .6 + r.normal(0, .10, n))[:, None]); L = root[:, None] + way[:, None] * (u[None] * tall[:, None])[..., None]
    droop = (u[None] ** 2 * tall[:, None]) * .30; L[..., 1] -= droop; L[..., 0] += (np.sign(way[:, 0]) * .8)[:, None] * droop; ac = unit(np.cross(way, t)); L += ac[:, None] * (.006 * u[None] * np.sin(5.5 * u[None] + r.uniform(0, 6.3, n)[:, None]))[..., None]; W = np.repeat(skin.weights(root)[:, None], rows, 1)
    for k_, name in enumerate(skin.names):
        if any(w in name for w in ('jaw', 'cheek', 'larynx', 'ear_')): W[..., bones['DEF-neck_05']] += W[..., k_]; W[..., k_] = 0
    side = np.sign(lane) + (lane == 0); flat = np.stack([side, side * 0 + .1, side * 0], 1); _ribbons(o, skin, L, flat, (.026 * r.uniform(.7, 1.25, n))[:, None] * np.interp(u, [0, .5, 1], [1, 1, .7])[None], r.integers(4, 8, n), W, MANE, (np.arange(n) * .6180339887) % 1, r, np.full(n, 2), .10, (.16 * u)[None] * np.ones((n, 1)), roll=.8, shade=unit(np.stack([side * .7, side * 0 + .7, side * 0], 1)))


def ridge(o, skin, crest, bones, r, main=1, locks=150, rows=19):
    """the hair right on the ridge: it sets out along the line of the neck, goes over to the side and falls the whole way with the mane, so that no short end lies on it like a tile; it closes the parting"""
    n = locks; s = np.r_[np.linspace(.86, 1, n // 4), even(n - n // 4, r) * .72 + .15]; q, t, up = crest.at(s); high = (np.arange(n) * .6180339887) % 1; soft = ease((1 - s) / .2); side = np.where(np.arange(n) % 4 == 3, -main, main); x = -side * r.uniform(-.004, .018, n); b, nn, _ = skin.at(q + np.stack([x, np.full(n, .02), np.zeros(n)], 1)); root = b - nn * .003; L = calm(fall(skin, root, -t + up * .08 + np.stack([side * (.40 + .30 * high), 0 * s, 0 * s], 1), np.where(side == main, .66, .44) * (.62 + .38 * soft) * r.uniform(.78, 1.12, n), rows, .003 + .006 * high, np.stack([side * .24, np.zeros(n), np.zeros(n)], 1), stiff=.72, guide=lambda p, k: np.stack([p[:, 0], p[:, 1], np.maximum(p[:, 2], .53)], 1)), 2); u = np.linspace(0, 1, rows); beat = np.interp(s, np.linspace(0, 1, 19), r.uniform(0, 6.3, 19)); L += t[:, None] * (.011 * np.clip(u * 2.4 - .2, 0, 1)[None] * np.sin(2 * np.pi * u[None] * 2.1 + beat[:, None]))[..., None]
    L = crest.press(L, .013); L[:, 1:] = skin.push(L[:, 1:].reshape(-1, 3), np.repeat((.005 + .011 * high)[:, None], rows - 1, 1).reshape(-1)).reshape(L[:, 1:].shape); W = skin.weights(L.reshape(-1, 3)).reshape(n, rows, -1)
    for k_, name in enumerate(skin.names):
        if any(w in name for w in ('scapula', 'humerus', 'pectoral', 'shoulder')): W[..., bones['DEF-spine_03']] += W[..., k_]; W[..., k_] = 0
        if any(w in name for w in ('jaw', 'cheek', 'larynx', 'ear_')): W[..., bones['DEF-neck_05']] += W[..., k_]; W[..., k_] = 0
    W = np.stack([gaussian_filter1d(w, 1., axis=0, mode='nearest') for w in W]); hang = .9 * ease((u - .16) / .84)[None] * np.ones((n, 1)); _ribbons(o, skin, L, np.stack([side * .4, side * 0 + .35, side * 0], 1), (.032 * r.uniform(.75, 1.2, n))[:, None] * np.interp(u, [0, .08, .35, .75, 1], [.55, .85, 1, .72, .30])[None], r.integers(2, 6, n), W, MANE, high * .3, r, np.full(n, 3), .06, hang, roll=.05, shade=unit(np.stack([side * .80, side * 0 + .60, side * 0], 1)))


def forelock(o, skin, bones, frame, r, locks=92, long=.50, wave=.010, fine=1.):
    """from between the ears down the forehead, parted a little, never over an eye"""
    poll, ahead, up, left, eyes = frame; n = locks; over = (np.arange(n) * .6180339887 + .2) % 1; u0 = r.permutation(2 * even(n, r) - 1); q = poll + ahead * (.014 - .078 * over)[:, None] + left * (u0 * (.026 - .008 * over))[:, None] + up * .03; b, nn, _ = skin.at(q); root = b - nn * .006
    bunch = np.array([-.85, -.45, -.08, .30, .72]); near = np.abs(u0[:, None] - bunch).argmin(1); length = long * np.array([.70, .95, 1.05, .98, .72])[near] * r.uniform(.72, 1.06, n) * (.8 + .2 * over); rows = 17; first = ahead * 1.0 + left * (u0 * .30)[:, None]; g = lambda t: .003 + over * .004 + (.003 + over * .018) * ease((t * length + .014 - .078 * over - .045) / .04)      # flat between the ears, over the browband in front of them
    room = r.uniform(.8, 1.2, n)
    def guide(p, k):
        a = (p - poll) @ ahead; x = (p - poll) @ left; most = np.interp(a, [-.03, .02, .07, .12, .2], [.024, .030, .040, .070, .080]) * room; return p + left * (most * np.tanh(x / most) - x)[:, None]
    L = calm(fall(skin, root, first, length, rows, g, left * (u0 * .14)[:, None] + up * -.55 + ahead * -.10, stiff=.45, guide=guide), 2); u = np.linspace(0, 1, rows)
    for b_ in range(5):
        k = near == b_; c = L[k].mean(0) if k.any() else 0; L[k] += (c - L[k]) * np.array([1, .1, .1]) * (.55 * ease((u - .2) / .8))[None, :, None]
    d = u[None] * length[:, None]; ph = bunch[near][:, None] * 6 + r.uniform(-.5, .5, n)[:, None]; L += left * ((wave * np.clip(u * 3, 0, 1))[None] * np.sin(2 * np.pi * d / .17 + ph))[..., None]
    # away from the eyes: a lock that comes near one ends above it
    for j in range(n):
        for e in eyes:
            hit = np.flatnonzero((np.linalg.norm(L[j] - e, axis=1) < .052))
            if len(hit): f = max((hit[0] - .5) / (rows - 1), .35); L[j] = np.stack([np.interp(u * f, u, L[j][:, c]) for c in range(3)], 1)
    L[:, 1:] = skin.push(L[:, 1:].reshape(-1, 3), np.repeat((.0025 + over * .008)[:, None], rows - 1, 1).reshape(-1)).reshape(L[:, 1:].shape); W = np.zeros((n, rows, len(skin.names))); W[..., bones['DEF-head']] = 1
    wide = np.where(over < .6, .036, np.where(over < .85, .026, .014)) * fine * r.uniform(.8, 1.2, n); strip = np.where(over < .5, r.integers(0, 4, n), np.where(over < .85, r.integers(3, 6, n), r.integers(6, 8, n))); _ribbons(o, skin, L, np.tile(up * .25, (n, 1)), wide[:, None] * ROOTED(u)[None], strip, W, FORELOCK, over, r, np.where(over < .85, 3, 2), .07, (.75 * ease((u - .15) / .85))[None] * np.ones((n, 1)), roll=.12)


def tail(o, skin, bones, chain, names, r, locks=225, end=.05, wave=.021, pitch=.33, full=(.036, .062, .092, .125, .128, .104, .060)):
    """full and wavy, from all round the dock nearly to the ground; `chain` = places of the bones of the tail, `names` theirs"""
    C = np.array(chain, float); down = C[-1] - C[-2]; C = np.vstack([C, C[-1] + down / -down[1] * (C[-1][1] - end)]); fine = np.linspace(0, 1, 240); a = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; from scipy.interpolate import PchipInterpolator
    M = gaussian_filter1d(PchipInterpolator(a, C)(fine * a[-1]), 5, axis=0, mode='nearest'); D = np.r_[0, np.cumsum(np.linalg.norm(np.diff(M, axis=0), axis=1))]; at = lambda v: np.stack([np.interp(v, D, M[:, k]) for k in range(3)], -1); joint = np.array([D[np.linalg.norm(M - c, axis=1).argmin()] for c in C[:-1]]); dock = joint[len([k for k in names if 'hair' not in k]) - 1]; ids = np.array([bones[k] for k in names]); n = locks; rows = 26
    full = PchipInterpolator(np.array([0, .10, .22, .42, .66, .86, 1.]) * D[-1], full); hanks = 9; turn = (np.arange(hanks) + r.uniform(-.25, .25, hanks)) / hanks * 2 * np.pi; hub = np.where(np.arange(hanks) % 3 == 2, .40, .82); hx, hz = np.cos(turn) * hub, np.sin(turn) * hub; beat = r.uniform(0, 6.3, hanks); swing = wave * r.uniform(.7, 1.25, hanks); reach = 1 - .20 * r.uniform(size=hanks); reach[:3] = 1; begin = even(n, r) ** 1.1; phi = (np.arange(n) * 2.39996323) % (2 * np.pi); ring = np.sqrt((np.arange(n) * .7548776662 + .3) % 1 * .92 + .08)
    for j in range(n):
        v0 = begin[j] * dock * .96; c0 = at(v0); x, z = np.cos(phi[j]), np.sin(phi[j]); high = z if v0 > dock * .4 else abs(z) * .8 + .1; aim = c0 + np.array([x * .034, .026 * high + .004, -.024 * high]); b, nn, _ = skin.at(aim); root = b - nn * .005
        X, Z = x * ring[j], z * ring[j]; h = ((hx - X) ** 2 + (hz - Z) ** 2).argmin(); stop = D[-1] * reach[h] * (1 - .20 * r.beta(1.2, 3)); u = np.linspace(0, 1, rows); v = v0 + (stop - v0) * u; c = at(v); rad = full(v); pull = .08 + .40 * ease((v / D[-1] - .3) / .7); grow = ease((v - v0) / (.30 * D[-1])); a_ = 2 * np.pi * v / (pitch * (1 + .12 * np.sin(h)))
        off = np.stack([(X + (hx[h] - X) * pull) * rad, np.zeros(rows), -(Z + (hz[h] - Z) * pull) * rad * .85], 1) + np.stack([np.sin(a_ + beat[h]) * swing[h] * grow, np.zeros(rows), np.cos(a_ * .9 + 1.7 * beat[h]) * swing[h] * .7 * grow], 1) + np.stack([np.sin(a_ * 1.6 + j), np.zeros(rows), np.cos(a_ * 1.5 + 2 * j)], 1) * (.0045 * grow)[:, None]
        k = ease((v - v0) / .22)[:, None]; L = c + (root - c0) * (1 - k) + off * k; L[1:] = skin.push(L[1:], .004 + .010 * ring[j])
        i = np.clip(np.searchsorted(joint, v, 'right') - 1, 0, len(ids) - 1); nx = np.minimum(i + 1, len(ids) - 1); g = np.clip((v - joint[i]) / np.maximum(joint[nx] - joint[i], .05), 0, 1); W = np.zeros((rows, len(skin.names))); hi = np.where(nx > i, np.clip(g - .5, 0, .5), 0); lo = np.where(i > 0, np.clip(.5 - g, 0, .5), 0); q = np.arange(rows); np.add.at(W, (q, ids[nx]), hi); np.add.at(W, (q, ids[np.maximum(i - 1, 0)]), lo); np.add.at(W, (q, ids[i]), 1 - hi - lo)
        out = unit(np.stack([np.full(rows, X), np.full(rows, .05), np.full(rows, -Z * .85 - .15)], 1)); t = r.uniform(); wide = (.072 if t < .5 else .050 if t < .86 else .020) * r.uniform(.8, 1.2) * ROOTED(u) * np.interp(v / D[-1], [0, .08, .3], [.55, .75, 1.]); st = int(r.integers(0, 4) if t < .5 else r.integers(2, 6) if t < .86 else r.integers(6, 8)); al = unit(np.gradient(L, axis=0)); out = unit(out - al * (out * al).sum(1, keepdims=True)); w = np.cross(al, out); f = r.normal(0, .3); o.add(L, unit(out * np.cos(f) + w * np.sin(f)), wide, st, W, ease((v - v0) / (.75 * D[-1])), TAIL, (j * .6180339887) % 1 * .5 + .5 * t, 3 if t < .86 else 2, .07, flip=bool(r.integers(2)))


def feather(o, skin, bones, legs, r, locks=165, long=.275):
    """silky hair from below knee and hock, thickest behind the fetlock, falling over the hoof; `legs` = (words of the bones, side, line of its middle)"""
    P, N = skin.P, skin.N
    for words, line in legs:
        ids = [i for i, k in enumerate(skin.names) if any(k == w for w in words)]; share = skin.S[:, ids].sum(1); y = P[:, 1]; own = np.flatnonzero((share > .5) & (y > .098) & (y < .42)); mid = np.stack([np.interp(y[own], line[:, 1], line[:, k]) for k in (0, 2)], 1); back = unit(np.stack([P[own, 0] - mid[:, 0], P[own, 2] - mid[:, 1]], 1)); rear = -back[:, 1]; w = np.interp(y[own], [.098, .12, .16, .22, .30, .42], [1, 1, 1, .62, .30, .04]) * np.interp(rear, [-1, -.3, .3, 1], [.30, .45, .90, 1.1]); pick = r.choice(own, locks, replace=False, p=w / w.sum()); k = np.searchsorted(own, pick); behind = ease((rear[k] + .5) / 1.2); h = P[pick, 1]; deep = r.uniform(size=locks)
        n = N[pick]; length = long * np.interp(h, [.06, .10, .16, .24, .40], [.50, .78, 1.05, .95, .60]) * (.55 + .5 * behind) * r.uniform(.72, 1.14, locks); rows = 7; full = (.35 + .65 * behind) * np.interp(h, [.06, .14, .28, .40], [.8, 1, .6, .2]); L = calm(fall(skin, P[pick] - n * .005, n * (.42 + .5 * deep * full)[:, None] + np.array([0, -.9, 0]), length, rows, .005 + .044 * deep * full, n * (.12 + .42 * deep * full)[:, None] + [0, 0, -.06], stiff=.72), 2)
        ac = unit(np.cross(n, [0, 1., 0])); u = np.linspace(0, 1, rows); cell = np.round(P[pick] @ np.array([1., .4, 1.]) / .016)
        for c in np.unique(cell): m = cell == c; e = L[m].mean(0); L[m] += (e - L[m]) * np.array([1, 0, 1]) * (.35 * ease((u - .3) / .7))[None, :, None]
        L += ac[:, None] * ((r.uniform(.002, .007, locks)[:, None] * u[None]) * np.sin(2 * np.pi * u[None] * length[:, None] / r.uniform(.07, .12, locks)[:, None] + cell[:, None] * 1.7))[..., None]; L[..., 1] = np.maximum(L[..., 1], .006 + .012 * deep[:, None]); L[:, 1:] = skin.push(L[:, 1:].reshape(-1, 3), np.tile(np.full(rows - 1, .004), locks)).reshape(L[:, 1:].shape)
        W = np.repeat(skin.weights(P[pick])[:, None], rows, 1); hoof = [i for i in ids if 'hoof' in skin.names[i]][0]; lay = ease((.095 - L[..., 1]) / .06)[..., None] * .55; H = np.zeros(len(skin.names)); H[hoof] = 1; W = W * (1 - lay) + H * lay; wide = np.where(deep < .7, .027, .013) * r.uniform(.75, 1.25, locks); strip = np.where(deep < .25, r.integers(2, 4, locks), np.where(deep < .7, r.integers(4, 6, locks), r.integers(6, 8, locks)))
        for j in range(locks): a = r.uniform(.30, .52); o.add(L[j], np.repeat(unit(n[j] + [0, .1, 0])[None], rows, 0), wide[j] * np.interp(u, [0, .17, .34, .6, 1], [.05, .62, .95, .90, .30]), strip[j], W[j], .30 * ease((u - .2) / .8), FEATHER, .9 * (j / locks), 2, 0, v=(a, 1.), flip=bool(r.integers(2)))


def plume(o, skin, bones, legs, r, locks=300, long=.30, wide=1., high=(.44, .56), all_round=.45, rows=7):
    """the feather of a heavy horse: a soft thick bell from behind knee and hock down, all round the fetlock, over the hoof to the ground. `high` = where it begins
    behind (fore, hind); `wide` = how far it stands out; `all_round` = how much of it grows in front. Two coats: a dense one below, loose ends over it."""
    P, N = skin.P, skin.N
    for at, (words, line) in enumerate(legs):
        ids = [i for i, k in enumerate(skin.names) if any(k == w for w in words)]; share = skin.S[:, ids].sum(1); y = P[:, 1]; top = high[0] if at < 2 else high[1]; own = np.flatnonzero((share > .5) & (y > .088) & (y < top)); mx, mz = (np.interp(y[own], line[:, 1], line[:, k]) for k in (0, 2)); way = unit(np.stack([P[own, 0] - mx, P[own, 2] - mz], 1)); rear = -way[:, 1]
        h = y[own]; w = np.interp(h, [.088, .15, .20, .28, top - .06, top], [1, 1, .80, .46, .24, .01]) * np.where(h > .17, ease((rear + .10 - .60 * (h - .17) / (top - .17)) / .55), np.interp(rear, [-1, 0, 1], [all_round, .85, 1.1])); a = r.permutation(len(own))[:locks * 6]; k = a[np.argsort(-w[a] * r.uniform(.05, 1, len(a)))[:locks]]; n = len(k); pick = own[k]; behind = ease((rear[k] + .6) / 1.4); h = P[pick, 1]; deep = (np.arange(n) * .6180339887) % 1; d = np.stack([way[k, 0], np.zeros(n), way[k, 1]], 1)
        # a hair ends a little over the ground if it can reach it; those from higher up lie over the ones below
        length = np.minimum(long * np.interp(h, [.09, .16, .26, top], [.62, 1., .95, .55]) * r.uniform(.78, 1.12, n), (h - .012) * r.uniform(.96, 1.16, n) + .03); stand = wide * np.interp(h, [.09, .16, .26, top], [.7, 1., .70, .22]) * (.45 + .55 * behind); u = np.linspace(0, 1, rows)
        out = d * (stand * (.016 + .058 * deep))[:, None]; L = P[pick][:, None] - N[pick][:, None] * .004 + d[:, None] * 0; fallen = u[None] * length[:, None]; bell = ease(u / .75) ** .8; L = L + out[:, None] * (.35 * ease(u / .25) + .65 * bell)[None, :, None] * 1.25; L[..., 1] -= fallen * (1 - .10 * np.exp(-u * 6))
        hoofward = ease((.115 - L[..., 1]) / .10)[..., None]; L = L + d[:, None] * hoofward * (.020 + .020 * wide) * np.array([1, 0, 1]); L = calm(L, 1)
        cell = np.round(np.arctan2(d[:, 0], d[:, 2]) / .30) + 40 * np.round(h / .075)                     # locks: neighbours draw together and wave as one
        for c in np.unique(cell): m = cell == c; e = L[m].mean(0); L[m] += (e - L[m]) * np.array([1, 0, 1]) * (.42 * ease((u - .25) / .75))[None, :, None]
        ac = unit(np.cross(d, [0, 1., 0])); beat = np.sin(cell * 12.9898) * 3.; L += ac[:, None] * ((.0035 + .0045 * r.uniform(size=n))[:, None] * u[None] * np.sin(2 * np.pi * fallen / .105 + beat[:, None]))[..., None]
        L[:, 1:] = skin.push(L[:, 1:].reshape(-1, 3), np.repeat((.003 + .010 * deep)[:, None], rows - 1, 1).reshape(-1)).reshape(L[:, 1:].shape); L[..., 1] = np.maximum(L[..., 1], .004 + .010 * deep[:, None])
        W = np.repeat(skin.weights(P[pick])[:, None], rows, 1); hoof = [i for i in ids if 'hoof' in skin.names[i]][0]; lay = ease((.105 - L[..., 1]) / .08)[..., None] * .5; H = np.zeros(len(skin.names)); H[hoof] = 1; W = W * (1 - lay) + H * lay
        broad = np.where(deep < .55, .058, np.where(deep < .85, .040, .020)) * r.uniform(.8, 1.2, n) * (.8 + .2 * wide); strip = np.where(deep < .55, r.integers(0, 4, n), np.where(deep < .85, r.integers(2, 6, n), r.integers(5, 8, n))); shade = unit(d + np.array([0, .32, 0]))
        for j in range(n): v = r.uniform(.22, .40); o.add(L[j], np.repeat(unit(d[j] * .8 + N[pick[j]] * .4 + [0, .15, 0])[None], rows, 0), broad[j] * np.interp(u, [0, .12, .4, .75, 1], [.30, .75, 1, .90, .42]), strip[j], W[j], .30 * ease((u - .2) / .8), FEATHER, .9 * (j / n), 2, 0, v=(v, 1.), flip=bool(r.integers(2)), shade=shade[j])
