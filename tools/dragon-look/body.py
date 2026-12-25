"""The dragon's body: the proud horse of tools/akhal, drier and larger, and sculpted further.

Reads tools/akhal and changes nothing there; nothing of another horse is used. Everything is measured on the standing
animal in metres (+Z forward from the middle of the saddle, +Y up, +X its left side). Joints answer to the short names in
ALSO, so the parts in armour.py need not know which horse carries them.
"""
import sys
from pathlib import Path
import numpy as np, scipy.sparse as sp
AKHAL = Path(__file__).resolve().parents[1] / 'akhal'
if str(AKHAL) not in sys.path: sys.path.append(str(AKHAL))
import proud, proud_shape as ps     # noqa: E402
from horse import laplace, normals  # noqa: E402

unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)
def smooth(a, b, x): t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
g = lambda v, m, s: np.exp(-((np.asarray(v) - m) / s) ** 2)
BODY, EYE, TACK, SADDLE = 0, 1, 3, 4

#: larger than the horse it is made from, and where the middle of the saddle is on that horse (metres ahead)
SIZE, SEAT = 1.11, .125
#: how much of the folds and muscles goes on trunk, legs and head (the proud horse: .88, .34, .62)
ROUND = dict(trunk=.52, leg=.12, head=.50)
#: the tail from the croup to its tip as it hangs, (height, ahead)
TAIL_LINE = [(1.545, -.783), (1.512, -.920), (1.410, -1.035), (1.262, -1.112), (1.085, -1.145), (.880, -1.142), (.690, -1.135), (.530, -1.165), (.440, -1.225)]
#: short names for the joints
ALSO = {'head_019': 'DEF-head', 'jaw_020': 'DEF-jaw', 'eye_l_059': 'DEF-eye.L', 'eye_r_063': 'DEF-eye.R', 'ear_01_l_051': 'DEF-ear_01.L', 'ear_02_l_052': 'DEF-ear_02.L', 'ear_01_r_055': 'DEF-ear_01.R', 'ear_02_r_056': 'DEF-ear_02.R', 'outernostril_l_079': 'DEF-nostril_dilator.L',
        'tail_01_0367': 'DEF-tail_01', 'tail_02_0368': 'DEF-tail_03', 'tail_03_0369': 'DEF-tail_05', 'tail_04_0370': 'DEF-tail_07', 'tail_05_0371': 'DEF-tail_hair_01', 'dyn_tail_06_0372': 'DEF-tail_hair_02', 'dyn_tail_07_0373': 'DEF-tail_hair_03', 'dyn_tail_08_0374': 'DEF-tail_hair_04',
        'hand_l_': 'DEF-metacarpus.L', 'hand_r_': 'DEF-metacarpus.R', 'foot_l_': 'DEF-metatarsus.L', 'foot_r_': 'DEF-metatarsus.R', 'spine_04_012': 'DEF-spine_03'}


def curve(points, n):
    from scipy.interpolate import CubicSpline
    P = np.array(points, float); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; return CubicSpline(s, P)(np.linspace(0, s[-1], n))


class Carrier(proud.Proud):
    """The proud horse with less taken away, so that his muscles stay to be seen under scales, and joints all down a long tail."""
    lids = 7.

    def shape(self):
        a = np.radians(ps.HEAD['turn']); self.turn = np.array([[1, 0, 0], [0, np.cos(a), -np.sin(a)], [0, np.sin(a), np.cos(a)]])
        P, T, s = self.P, self.T, self.share; low, mid = ps.legs(P, self.S, self.names, T); sh = self.map = ps.Shape(); fine = np.clip(1 - 1.4 * s('lid', 'eye', 'nostril', 'ear_', 'hoof'), 0, 1) * (1 - .75 * np.clip(s('lip', 'chin'), 0, 1)); head = np.clip(s('head', 'jaw', 'cheek', 'brow', 'muzzle', 'lip', 'chin', 'lid', 'eye', 'nostril', 'ear_'), 0, 1); eye = np.array([self.at0('DEF-eye.' + q) for q in 'LR']); far = np.minimum(*[np.linalg.norm(P - e, axis=1) for e in eye]); fine = fine * smooth(.034, .069, far)
        Q = ps.smooth(P, T, fine * (ROUND['trunk'] * (1 - head) * (1 - low) + ROUND['leg'] * low * (1 - head) + ROUND['head'] * head), .036); near, self.quiet = self.face(head, far); Q = ps.smooth(Q, T, near * .90, .024); Q = ps.smooth(Q, T, near * .60, .016); Q = ps.bone(Q, low, mid); R, self.station = sh.points(Q, low, mid); R = ps.smooth(R, T, fine * (1 - head) * (1 - low) * .5, .016); R = ps.lines(R, normals(R, T), low, head); self.low, self.headshare = low, head
        o = self.W0[:, :3, 3]; lowb = np.array([float(any(w + '.' in n for w in ps.LOW)) for n in self.names]); side = np.sign(o[:, 0]); legx = np.stack([np.where(side == 0, 1, side) * .16, o[:, 2]], 1); at, _ = sh.points(o, lowb, legx); self.onhead = np.array([self.under(i, 'DEF-head') for i in range(len(o))]); at[self.onhead] = sh.head(o[self.onhead])
        C = curve(TAIL_LINE, 200)[:int(200 * .93)]; k = np.linspace(0, len(C) - 1, 11).astype(int); R = self.tail(R, at, [(z / SIZE + SEAT, y / SIZE) for y, z in C[k]])
        # the middle: neck and skull stand a finger to one side here and there; crest and shields want one straight line
        x, y, z = R.T; self.bent = lambda X, st, hd: np.where(hd > .5, self.skull_x, np.interp(np.clip(st, 0, 1), self.neck_s, self.neck_x) * smooth(-.02, .2, st)); trunk = (low < .2) & (head < .3); S_ = np.linspace(.05, .95, 19); m = []
        for q in S_: w = trunk & (np.abs(self.station - q) < .035); m.append((x[w].min() + x[w].max()) / 2 if w.sum() > 20 else np.nan)
        m = np.array(m); ok = ~np.isnan(m); self.neck_s, self.neck_x = S_, np.interp(S_, S_[ok], m[ok]); f = np.ones(3) / 3; self.neck_x = np.convolve(np.pad(self.neck_x, 1, 'edge'), f, 'valid'); self.skull_x = float((at[self.index['DEF-eye.L']][0] + at[self.index['DEF-eye.R']][0]) / 2)
        st = np.where(self.station > 1, 1, self.station); w = np.clip(1 - low, 0, 1); shift = np.where(st < 0, 0, np.interp(np.clip(st, 0, 1), self.neck_s, self.neck_x) * smooth(0, .2, st)) * (1 - head) + self.skull_x * head; R[:, 0] -= shift * w
        bs, _ = sh.stations(at[:, [2, 1]]); neckbone = np.array([n.startswith('DEF-neck') for n in self.names]); at[:, 0] -= np.where(self.onhead, self.skull_x, np.where(neckbone, np.interp(np.clip(bs, 0, 1), self.neck_s, self.neck_x), 0)); at[neckbone, 0] *= .3; self.moved = self.skull_x
        floor = R[self.share('hoof') > .5, 1].min(); R[:, 1] -= floor; at[:, 1] -= floor; self.o = at; R = self.opened(R, self.S); self.R = R; carried, own = ps.carry_normals(P, R, self.N, T); self.n = unit(own + (carried - own) * (1 - self.quiet)[:, None]); W1 = self.W0.copy(); W1[:, :3, 3] = at; W1[self.onhead, :3, :3] = self.turn @ self.W0[self.onhead, :3, :3]; self.W1 = W1


def half(P, T, side=1, near=.0035):
    """The part of a skin on one side of the middle, cut exactly along it. Returns for every point of the half two old points
    and how much of the second it takes, whether it lies on the cut, and the triangles."""
    x = P[:, 0] * side; e = np.sort(np.r_[T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]], 1); lo = np.zeros(len(P), bool); hi = lo.copy()
    for a, b in ((0, 1), (1, 0)): lo[e[:, a]] |= x[e[:, b]] < -near; hi[e[:, a]] |= x[e[:, b]] > near
    on = (np.abs(x) <= near) & lo & hi; s = np.where(on, 0, np.sign(x)); s[(s == 0) & ~on] = 1; out, cut = [], {}
    def mid(a, b):
        k = (min(a, b), max(a, b))
        if k not in cut: cut[k] = len(P) + len(cut)
        return cut[k]
    for t in T[(s[T] >= 0).all(1) & (s[T] > 0).any(1)]: out.append(tuple(t))
    for t in T[(s[T] > 0).any(1) & (s[T] < 0).any(1)]:
        poly = []
        for k in range(3):
            a, b = int(t[k]), int(t[(k + 1) % 3])
            if s[a] >= 0: poly.append(a)
            if s[a] * s[b] < 0: poly.append(mid(a, b))
        out += [(poly[0], poly[k], poly[k + 1]) for k in range(1, len(poly) - 1)]
    out = np.array(out); A = np.r_[np.arange(len(P)), [k[0] for k in cut]].astype(int); B = np.r_[np.arange(len(P)), [k[1] for k in cut]].astype(int); f = np.zeros(len(A)); c = slice(len(P), None); f[c] = x[A[c]] / (x[A[c]] - x[B[c]]); line = np.r_[on, np.ones(len(cut), bool)]
    use = np.unique(out); new = np.full(len(A), -1); new[use] = np.arange(len(use)); return A[use], B[use], f[use], line[use], new[out]


def turned(T):
    """All triangles the same way round as their neighbours: a few round the mouth are not."""
    m = len(T); e = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); t = np.tile(np.arange(m), 3); k = np.sort(e, 1); o = np.lexsort((k[:, 1], k[:, 0])); k, e, t = k[o], e[o], t[o]; two = (k[1:] == k[:-1]).all(1); a, b, same = t[:-1][two], t[1:][two], (e[:-1][two] == e[1:][two]).all(1); near = [[] for _ in range(m)]
    for x, y, f in zip(a, b, same): near[x].append((y, f)); near[y].append((x, f))
    flip = np.full(m, -1)
    for s in range(m):
        if flip[s] >= 0: continue
        flip[s] = 0; todo, mine = [s], [s]
        while todo:
            x = todo.pop()
            for y, f in near[x]:
                if flip[y] < 0: flip[y] = flip[x] ^ int(f); todo.append(y); mine.append(y)
        if flip[mine].mean() > .5: flip[mine] = 1 - flip[mine]
    T = T.copy(); T[flip == 1] = T[flip == 1][:, ::-1]; return T


class Pair:
    """The proud horse with two equal sides: his left half and its mirror image, skin, joints and all. A crest, shields and
    scales want one straight line to stand on, and both sides can share one drawing."""
    def __init__(self, p, side=1):
        n = p.names; ix = p.index; q = np.array([ix[k[:-2] + ('.R' if k.endswith('.L') else '.L')] if k[-2:] in ('.L', '.R') else i for i, k in enumerate(n)]); M = np.array([-1., 1, 1]); A, B, f, line, T = half(p.R, p.T, side); k = len(A); mix = lambda v: v[A] * (1 - f.reshape(-1, *[1] * (v.ndim - 1))) + v[B] * f.reshape(-1, *[1] * (v.ndim - 1))
        P = mix(p.R); P[line, 0] = 0; other = np.where(line, np.arange(k), 0); T = turned(T); free = np.flatnonzero(~line); other[free] = k + np.arange(len(free)); self.twin = np.r_[other, free]; join = lambda v, w: np.r_[v, w[free]]
        def share(S): L = mix(S); L[line] = .5 * (L[line] + L[line][:, q]); return join(L, L[:, q])
        self.P = join(P, P * M); self.T = np.r_[T, other[T][:, ::-1]] if side > 0 else np.r_[other[T][:, ::-1], T]; self.left = len(T); self.S, self.soft = share(p.S), share(p.soft); self.line = join(line, line); both = lambda v: join(mix(v), mix(v)); self.inside, self.headshare, self.low, self.hole = both(p.inside), both(p.headshare), both(p.low), both(np.minimum(p.hole, 9.))
        # joints: one side from the other; those of the middle stand exactly in it
        W = p.W1.copy(); m = np.diag([-1., 1, 1, 1])
        for i, name in enumerate(n):
            if q[i] == i: R = W[i, :3, :3]; R = R + np.diag(M) @ R @ np.diag(M); u, _, v = np.linalg.svd(R); W[i, :3, :3] = u @ v; W[i, 0, 3] = 0
            elif name.endswith('.R' if side > 0 else '.L'): W[i] = m @ p.W1[q[i]] @ m
        self.W, self.o = W, W[:, :3, 3].copy(); self.names, self.index = n, ix
        # the cut left a crease here and there: both sides of the middle run into each other softly
        soft = np.exp(-(self.P[:, 0] / .030) ** 2) * (1 - np.clip(2 * self.of('lid', 'eye', 'nostril'), 0, 1)) * (self.inside < .5); X = ps.smooth(self.P, self.T, soft * (1 - .7 * self.headshare), .022); X = (X + X[self.twin_of()] * M) / 2; self.P = X; self.P[self.line, 0] = 0

    def twin_of(self):
        """for every point the number of the one opposite"""
        k = int((~self.line).sum() / 2) + int(self.line.sum()); t = np.arange(len(self.P)); a = np.flatnonzero(~self.line[:k]); t[a] = k + np.arange(len(a)); t[k:] = a; return t

    def of(self, *words): return self.S[:, [i for i, k in enumerate(self.names) if any(w in k for w in words)]].sum(1)


class Bones:
    """What the other tools ask of the horse itself: joints by name, how much each pulls at a point, triangles."""
    def __init__(self, p):
        self.names = [*p.names]; self.joints = self.names; self.index = {n: i for i, n in enumerate(self.names)}; self.index.update({a: self.index[b] for a, b in ALSO.items()}); J = np.argsort(-p.soft, 1)[:, :4]; W = np.take_along_axis(p.soft, J, 1); self.meshes = {BODY: dict(joints=J, weights=W / W.sum(1, keepdims=True), indices=p.T)}


class Body:
    """The finished resting skin with the frames everything else is placed by."""
    def __init__(self):
        c = self.horse = Carrier(); p = self.p = Pair(c); self.H = H = Bones(p); m = H.meshes[BODY]; self.I = m['indices']; to = self.to = lambda X: (np.asarray(X, float) - [0, 0, SEAT]) * SIZE; self.skin = to(p.P).copy(); self.rest = self.skin.copy(); at = to(p.o); self.J = {n: at[i] for n, i in H.index.items()}
        self.part = (p.inside > .5).astype(int); self.B = dict(normal=normals(self.skin, self.I), base={}); self.eyes(c); self.mid = self.skin[:, 0].copy()
        # the head's own frame: down the face, across to its left, out of the forehead
        self.head0 = self.J['head_019'] * [0, 1, 1]; self.face = np.stack([c.ahead_of_head(), [1., 0, 0], c.turn @ c.up_of_head()]); self.face = unit(self.face * [[0, 1, 1], [1, 0, 0], [0, 1, 1]]); self.sculpt(); self.normal = normals(self.skin, self.I)

    def eyes(self, c):
        """the left eyeball and its mirror image, a little larger than the horse's"""
        q = c.small('AkhalEyes'); L = q['P'][:, 0] > 0; P = q['P'][L]; mid = c.o[c.index['DEF-eye.L']]; P = mid + (P - mid) * 1.035; new = np.full(len(L), -1); new[L] = np.arange(L.sum()); T = new[q['T']]; T = T[(T >= 0).all(1)]; n = len(P); self.B['base'][EYE] = self.to(np.r_[P, P * [-1, 1, 1]]); self.H.meshes[EYE] = dict(indices=np.r_[T, T[:, ::-1] + n], uv=np.r_[q['uv'][L], q['uv'][L]], left=n)

    # Places on the head are written for one skull: ears at .02, eye at .18, nose at .57 down the face. Another skull is
    # stretched to that, so that the same drawing fits.
    DOWN = ([-1.0, .022, .222, .624, 1.6], [-1.0, .019, .177, .566, 1.542]); ACROSS, OUT = .91, (.86, .200, .113)

    def head(self, p): d = (np.asarray(p, float) - self.head0) @ self.face.T; return np.stack([np.interp(d[..., 0], *self.DOWN), d[..., 1] * self.ACROSS, (d[..., 2] - self.OUT[1]) * self.OUT[0] + self.OUT[2]], -1)
    def from_head(self, l): l = np.asarray(l, float); return self.head0 + np.stack([np.interp(l[..., 0], *self.DOWN[::-1]), l[..., 1] / self.ACROSS, (l[..., 2] - self.OUT[2]) / self.OUT[0] + self.OUT[1]], -1) @ self.face

    def ridge(self, line, height, wide, side=True, sharp=2., snap=True, clear=None, way=None):
        """Push the skin of the head out (or in) along a drawn line (down the face, across, out of the forehead).
        `snap` first lays the line on the skin, so that another head needs only roughly the same places. `clear`: the lids and the inner corner of the eye keep their place, the push only starts
        at the first and is whole at the second distance from it. `way`: one direction for all (down the face, out to the side,
        out of the forehead) where the skin has folds, whose own directions would turn them inside out."""
        l = self.head(self.skin); on = self.part == 0
        for s in ((1, -1) if side else (1,)):
            L = np.array(line, float) * [1, s, 1]; u = np.linspace(0, 1, 60); k = np.linspace(0, 1, len(L)); P = np.stack([np.interp(u, k, L[:, i]) for i in range(3)], 1)
            if snap: near = np.nonzero(on & (np.abs(l[:, 1]) < .16) & (l[:, 0] > -.05))[0]; d = np.linalg.norm(P[:, None] - l[near][None], axis=2); w = 1 / (np.sort(d, 1)[:, :4] + 1e-3) ** 2; q = l[near][np.argsort(d, 1)[:, :4]]; P = (q * (w / w.sum(1, keepdims=True))[..., None]).sum(1); P = np.stack([np.convolve(np.pad(P[:, i], 4, 'edge'), np.ones(9) / 9, 'valid') for i in range(3)], 1)
            hh = np.interp(u, np.linspace(0, 1, len(height)), height) if np.ndim(height) else np.full(60, height)
            d = np.linalg.norm(l[:, None] - P[None], axis=2); j = d.argmin(1); d = d.min(1); f = np.exp(-(d / wide) ** sharp) * hh[j] * on * (1 if clear is None else smooth(*clear, np.linalg.norm(l - self.head(self.J['eye_l_059' if s > 0 else 'eye_r_063']) - np.array([.030, -.004 * s, 0]), axis=1)))
            self.skin += (self.B['normal'] * (1 - self.lift_) + self.lift_dir * self.lift_ if way is None else unit(self.face.T @ (np.array(way, float) * [1, s, 1]))) * f[:, None]

    def bump(self, at, height, wide, sharp=2.):
        """A swelling round a place on the standing animal, on both sides."""
        for s in (1, -1): self.skin += self.B['normal'] * (np.exp(-(np.linalg.norm(self.skin - np.array(at) * [s, 1, 1], axis=1) / wide) ** sharp) * height * (self.part == 0))[:, None]

    lift_ = 0.; lift_dir = np.array([0, 1., 0])

    def skull(self):
        """How much every point of the skin belongs to the head and its small bones (0 neck and body, 1 head)."""
        return self.p.headshare

    def front(self, w):
        """The front edge of neck and breast: how far forward the skin reaches at each height, from the breast to the throat."""
        y, z = self.skin[:, 1], self.skin[:, 2]; m = (self.part == 0) & (np.abs(self.mid) < .045) & (y > 1.0) & (z > .4) & (w < .30); Y = np.arange(1.05, 2.0, .03); Z = np.array([z[m & (np.abs(y - v) < .035)].max(initial=0) for v in Y]); ok = Z > 0; Y, Z = Y[ok], Z[ok]
        return Y, np.convolve(np.pad(Z, 2, 'edge'), [.1, .2, .4, .2, .1], 'valid')

    def gullet(self, deep=.092, at=1.70, reach=.17, full=.044, breast=1.30, wide=.13):
        """The underside of a proud neck is no column: hollow under the throat, one bend, full again above the breast."""
        w = self.skull(); y, z = self.skin[:, 1].copy(), self.skin[:, 2].copy(); Y, Z = self.front(w)
        near = smooth(0, 1, (z - np.interp(y, Y, Z) + .30) / .30) * (1 - smooth(.10, .70, w)) * (self.part == 0) * smooth(.28, .46, z); self.skin[:, 2] -= near * (deep * g(y, at, reach) - full * g(y, breast, wide)); self.skin[:, 0] -= near * g(y, at + .06, .17) * .13 * self.mid
        soft = np.exp(-(((z - .84) / .11) ** 2 + ((y - 1.88) / .13) ** 2) ** 2) * (1 - .75 * smooth(.3, .9, w)); self.skin = ps.smooth(self.skin, self.I, soft, .030)

    def sculpt(self):
        """From horse to dragon without touching the build: a proud underline, brow, cheek and nose edges, a hollow
        temple, flared nostrils, a long lip line over a heavy jaw, swellings that carry horns and wings; and the
        hairless stump of the dock drawn in under the new tail."""
        self.gullet(); self.bump((.215, 1.500, .43), .021, .125)
        self.ridge([(.266, .064, .044), (.236, .084, .062), (.200, .096, .076), (.160, .097, .082), (.112, .086, .090)], (.004, .017, .034, .031, .006), .0165, snap=False, clear=CLEAR, way=(-.10, .74, .66))                      # brow: a roof over the eye
        self.ridge([(.245, .088, .010), (.300, .073, -.012), (.370, .052, -.030), (.430, .040, -.040)], (.002, .008, .007, .001), .013, snap=False)                          # cheek bone
        self.ridge([(.20, 0, .075), (.30, 0, .055), (.40, 0, .034), (.49, 0, .012)], (.002, .007, .008, .004), .012, side=False, snap=False)                                              # nose
        self.ridge([(.110, .070, .055), (.090, .068, .030)], -.008, .020, snap=False)                                                                                                    # temple
        # nostrils: a flared wing round the outside, a rim inside, the hole itself deeper
        self.ridge([(.490, .036, .014), (.502, .056, -.002), (.526, .064, -.022), (.552, .056, -.042)], (.006, .015, .017, .006), .0125)
        self.ridge([(.488, .024, .018), (.520, .018, .008), (.550, .020, -.012)], (.004, .010, .004), .010)
        self.ridge([(.522, .040, -.014), (.534, .043, -.026)], -.010, .010)
        # the mouth: a long line drawn back over the cheek between two swollen lips, the upper one hooked a little over the lower
        self.ridge([(.586, .016, -.080), (.556, .036, -.080), (.512, .048, -.080), (.450, .056, -.070), (.390, .068, -.060)], (.005, .008, .009, .008, .001), .0105)
        self.ridge([(.512, .046, -.093), (.465, .052, -.086), (.415, .060, -.077), (.365, .070, -.068)], (-.004, -.010, -.009, -.001), .0065)
        self.ridge([(.570, .022, -.112), (.520, .036, -.112), (.455, .046, -.104), (.390, .058, -.094)], (.004, .008, .008, .001), .0105)
        self.lift_, self.lift_dir = 1., unit(self.face[0] * .8 - self.face[2] * .6); self.ridge([(.592, .010, -.062), (.592, 0, -.062)], .010, .020); self.lift_ = 0.
        # the jaw: heavier along its lower edge, square at the angle, a chin
        self.ridge([(.500, .018, -.142), (.420, .026, -.150), (.330, .040, -.165), (.250, .050, -.190), (.170, .052, -.172), (.110, .056, -.130)], (.007, .011, .013, .016, .010, .001), .021)
        self.ridge([(.548, 0, -.140), (.520, 0, -.146)], .010, .020, side=False)
        # the swellings of the skull that carry the horns
        a0 = float(self.head(self.J['ear_01_l_051'])[0] + self.head(self.J['ear_01_r_055'])[0]) / 2; self.horn_root = [a0 + HORN_AT[0], HORN_AT[1]]
        l = self.head(self.skin); on = (self.part == 0) & (l[:, 2] > .02)
        for s in (1, -1): c = l[on][np.linalg.norm(l[on][:, :2] - [self.horn_root[0], self.horn_root[1] * s], axis=1).argmin()]; d = np.linalg.norm((l - c) * [1.15, 1, 1], axis=1); self.skin += self.B['normal'] * (np.exp(-(d / .054) ** 2.4) * .021 * (self.part == 0))[:, None]
        J = self.J; w = self.p.of('tail')
        C = tail_line(J); d = np.linalg.norm(self.skin[:, None] - C[None], axis=2); c = C[d.argmin(1)]; k = smooth(.25, .9, w)[:, None]; self.skin = self.skin * (1 - k) + (c + (self.skin - c) * .45) * k


#: how far from the inner corner of the eye the roof of the brow may begin (metres)
CLEAR = (.024, .048)
#: the horns' roots: how far down the face from the line between the ears, and how far from the middle (metres)
HORN_AT = (.040, .058)
def tail_line(J, n=90):
    """The middle of the tail as it hangs, from inside the croup to the tip."""
    C = curve([(TAIL_LINE[0][0] + .010, TAIL_LINE[0][1] + .150), *TAIL_LINE], n); return np.stack([np.zeros(n), C[:, 0], C[:, 1]], 1)


if __name__ == '__main__':
    import time; from preview import *; t = time.time(); b = Body(); print(time.time() - t); s = Scene().add(b.skin, b.I, b.normal, (.12, .05, .04), .45); s.add(b.B['base'][EYE], b.H.meshes[EYE]['indices'], None, (.7, .4, .1), .1)
    out = Path(sys.argv[1]); save(out / 'body.jpg', grid([[s.shot(*VIEWS[k], size=(900, 640)) for k in r] for r in (('side', 'three'), ('front', 'head'))])); print(time.time() - t)
    print('head frame', b.face.round(3)); print({k: b.head(b.J[k]).round(3).tolist() for k in ('eye_l_059', 'ear_01_l_051', 'outernostril_l_079', 'jaw_020', 'DEF-lip_upper.C', 'DEF-lip_lower.C', 'DEF-lip_corner.L')}); np.savez(out / 'body.npz', S=b.skin, N=b.normal)
