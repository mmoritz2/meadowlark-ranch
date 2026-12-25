"""Everything that grows out of the dragon: horns, brow, jaw fan, crest, throat plates, back scales,
tail and spurs, as one mesh on the horse's own joints. All of it is drawn here from landmarks and
from the skin's own surface; nothing is taken from another model.

A horn, a ray or a plate follows one single mix of joints, so it stays stiff and the skin between
bends. `kind` tells the shader what a vertex is made of; `t` runs from the root to the tip, `s` across.
"""
from surface import *

HIDE, HORN, PLATE, WEB, SPIKE, SHIELD, MOUTH, SCUTE = range(8)                 # a scute is a scale between hide and plate: each has its own mixture of both
#: metres ahead of the seat: where the sail on the neck ends, where the shields under the breast do, where the row on the back begins
CREST_END, SHIELDS_END, BACK_FROM = .470, .800, -.500
UP = np.array([0, 1., 0]); BACK = np.array([0, 0, -1.])


def spline(points, n):
    from scipy.interpolate import CubicSpline
    P = np.array(points, float); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; return CubicSpline(s, P)(np.linspace(0, s[-1], n))


def frames(C, side):
    """Tangent and two crosswise directions along a line, without twisting."""
    T = unit(np.gradient(C, axis=0)); A = []; a = np.asarray(side, float)
    for t in T: a = unit(a - t * (a @ t)); A.append(a)
    A = np.array(A); return T, A, np.cross(T, A)


def quads(rows, cols, close=False, start=0):
    i = []
    for r in range(rows - 1):
        for c in range(cols if close else cols - 1):
            a, b = r * cols + c, r * cols + (c + 1) % cols; i += [(a, b, a + cols), (b, b + cols, a + cols)]
    return np.array(i) + start


class Armour:
    def __init__(self, surface, marks):
        self.S, self.L, self.b = surface, marks, surface.b; self.names = self.b.H.names; self.idx = self.b.H.index; self.items = []; self.group = 'all'

    # ---- collecting ------------------------------------------------------------------------------
    def add(self, p, i, kind, w, t=0., s=0., seed=0., n=None, uv=None, flip=False):
        p = np.asarray(p, float); i = np.asarray(i, int); i = i[:, ::-1] if flip else i; k = len(p)
        if n is None:
            f = np.cross(p[i[:, 1]] - p[i[:, 0]], p[i[:, 2]] - p[i[:, 0]]); n = np.zeros_like(p)
            for c in range(3): np.add.at(n, i[:, c], f)
            n = unit(n)
        w = np.broadcast_to(np.atleast_2d(w), (k, len(self.names)))
        self.items.append(dict(p=p, i=i, n=n, w=np.array(w), kind=np.full(k, kind), t=np.broadcast_to(np.asarray(t, float), (k,)).copy(), s=np.broadcast_to(np.asarray(s, float), (k,)).copy(), seed=np.full(k, seed % 1.), uv=np.full((k, 2), -1.) if uv is None else uv, group=self.group))

    def bone(self, name): w = np.zeros(len(self.names)); w[self.idx[name]] = 1; return w
    def skin_weight(self, p, spread=.02): w = self.S.weights(np.atleast_2d(p), spread).mean(0); j = np.argsort(-w)[4:]; w[j] = 0; return w / w.sum()

    def tube(self, C, ra, rb, side, sides, kind, w, seed=0., t0=0., t1=1., keel=0., cap=True, bump=None, t=None):
        """A tapering round body along C. ra, rb: half width along `side` and across it; keel sharpens one edge."""
        n = len(C); T, A, B = frames(C, side); th = np.arange(sides) / sides * 2 * np.pi; ra, rb = np.broadcast_to(ra, n), np.broadcast_to(rb, n); u = np.linspace(t0, t1, n) if t is None else t
        shape = 1 + keel * np.maximum(0, np.sin(th)) ** 6; r = np.ones((n, sides)) if bump is None else bump(np.linspace(0, 1, n)[:, None], th[None])
        P = C[:, None] + A[:, None] * (np.cos(th)[None] * ra[:, None] * r)[..., None] + B[:, None] * (np.sin(th)[None] * shape[None] * rb[:, None] * r)[..., None]
        p = P.reshape(-1, 3); i = quads(n, sides, True); tt = np.repeat(u, sides); ss = np.tile(th / 2 / np.pi, n)
        if cap: p = np.r_[p, C[-1:] + T[-1:] * min(ra[-1], rb[-1])]; k = (n - 1) * sides; i = np.r_[i, [(k + c, k + (c + 1) % sides, n * sides) for c in range(sides)]]; tt = np.r_[tt, u[-1]]; ss = np.r_[ss, .25]
        if np.ndim(w) == 2: w = np.repeat(w, sides, 0); w = np.r_[w, w[-1:]] if cap else w
        # which way round is outward depends on the handedness of side, tangent, across
        f = np.cross(p[i[0, 1]] - p[i[0, 0]], p[i[0, 2]] - p[i[0, 0]]); flip = (f @ (p[i[0]].mean(0) - C[0])) < 0
        if kind != HIDE:                                                        # a seam of its own, so that nothing drawn round it is squeezed into the last strip
            i = i[:, ::-1] if flip else i; f = np.cross(p[i[:, 1]] - p[i[:, 0]], p[i[:, 2]] - p[i[:, 0]]); nn = np.zeros_like(p)
            for c in range(3): np.add.at(nn, i[:, c], f)
            r_, c_ = np.repeat(np.arange(n), sides + 1), np.tile(np.arange(sides + 1), n); old = r_ * sides + c_ % sides; ss = np.r_[c_ / sides, .25] if cap else c_ / sides; old = np.r_[old, n * sides] if cap else old; j = np.array(quads(n, sides + 1)); k = (n - 1) * (sides + 1)
            if cap: j = np.r_[j, [(k + c, k + c + 1, n * (sides + 1)) for c in range(sides)]]
            w = w[old] if np.ndim(w) == 2 else w; self.add(p[old], j, kind, w, tt[old], ss, seed, n=unit(nn[old]), flip=flip); return p[:n * sides].reshape(n, sides, 3)
        self.add(p, i, kind, w, tt, ss, seed, flip=flip); return p[:n * sides].reshape(n, sides, 3)

    def spike(self, at, n, d, length, wide, w, seed=0., flat=.5, bend=.35, kind=SPIKE, sink=.25, rows=6, sides=8, lift=.0):
        """A keeled scale: broad oval foot in the skin, one curved edge, a point lying back along d."""
        n = unit(n); d = unit(d - n * (d @ n)); side = np.cross(n, d); u = np.linspace(0, 1, rows); up = np.sin(u * np.pi / 2 * .9) * (1 - bend) + lift * u; C = at - n * wide * sink + (d[None] * (u ** 1.35 * bend * 1.6)[:, None] + n[None] * up[:, None]) * length
        r = wide * (1 - u ** 1.5) ** .8 + .0006; self.tube(C, r * flat, r, side, sides, kind, w, seed, keel=.12)

    def scale(self, at, n, d, length, wide, high, w, seed=0., kind=SPIKE, rows=5, cols=7, point=1.0, sink=.004, lay=True, curl=0.):
        """A raised, keeled scale lying on the skin (or, without `lay`, on whatever carries it, `curl` = its bend across): d toward its free point, highest near the point."""
        n = unit(n); d = unit(d - n * (d @ n)); side = np.cross(n, d); u = np.linspace(0, 1, rows); q = np.linspace(-1, 1, cols); P, T, Q, H = [], [], [], []
        for a in u:
            half = wide * np.sin(np.pi * np.clip(.18 + .82 * a ** .85 * (1 - .0), 0, 1)) ** (.55 * point) if a < 1 else 0.; half = max(half, 0.0005)
            for c in q: H.append((high * (a ** .8)) * (1 - abs(c) ** 1.6) + .0012 * a - sink * (1 - a) - .0025 * abs(c)); P.append(at + d * (a - .35) * length + side * c * half - n * curl * (c * half) ** 2); T.append(a); Q.append((c + 1) / 2)
        P = np.array(P); G, M, _ = self.S.nearest(P); ok = (lay & (np.linalg.norm(G - P, axis=1) < length * .6))[:, None]; P = np.where(ok, G, P) + unit(np.where(ok, M, n) + n) * np.array(H)[:, None]; i = quads(rows, cols); f = np.cross(P[i[:, 1]] - P[i[:, 0]], P[i[:, 2]] - P[i[:, 0]]).sum(0); top = i if f @ n > 0 else i[:, ::-1]; self.add(P, top, kind, w, T, Q, seed)
        # the free point turns under to meet the skin
        k = (rows - 2) * cols; R = P[k:k + cols] ; low = R - n * (high * 1.25); V = np.r_[R, P[-1:], low]; e = [(c, c + 1, cols + 1 + c) for c in range(cols - 1)] + [(c + 1, cols + 2 + c, cols + 1 + c) for c in range(cols - 1)]; e = np.array(e); f = np.cross(V[e[:, 1]] - V[e[:, 0]], V[e[:, 2]] - V[e[:, 0]]).sum(0); self.add(V, e if f @ d > 0 else e[:, ::-1], kind, w, .9, np.r_[np.linspace(0, 1, cols), .5, np.linspace(0, 1, cols)], seed)

    def web(self, A, B, wa, wb, reach=.80, dip=.26, across=5, along=6, thick=.0012, kind=WEB, seed=0., ta=1., tb=1.):
        """Skin stretched between two rays, its free edge drawn in between them, both faces."""
        u = np.linspace(0, 1, across); v = np.linspace(0, 1, along); s = np.linspace(0, 1, len(A)); at = lambda R, q: np.stack([np.interp(q, s, R[:, k]) for k in range(3)], -1); P, W, T, Q = [], [], [], []
        for q in v:
            for c in u: e = q * reach * (1 - dip * np.sin(np.pi * c) ** .8); P.append(at(A, e) * (1 - c) + at(B, e) * c); W.append(wa * (1 - c) + wb * c); T.append(q); Q.append(c)
        P, W = np.array(P), np.array(W); i = quads(along, across); n = np.cross(P[i[:, 1]] - P[i[:, 0]], P[i[:, 2]] - P[i[:, 0]]).sum(0); n = unit(n); self.add(P + n * thick, i, kind, W, T, Q, seed); self.add(P - n * thick, i[:, ::-1], kind, W, T, Q, seed)

    # ---- the parts ---------------------------------------------------------------------------------
    def horns(self, style):
        """Roots in the open window of a bridle, between crownpiece and browband. Like an antelope's they leave the
        forehead forward first and only sweep back above the ears, so that an ear can turn without meeting them."""
        self.group = 'horns:' + style; w = self.bone('head_019'); b = self.b; a0, y0 = b.horn_root
        for s in (1, -1):
            o = b.from_head([a0, y0 * s, .30]); p = self.S.ray(o, -b.face[2])[0]; _, n, _ = self.S.nearest(p); n = n[0]; X = np.array([s, 0, 0.]); q = lambda x, u, z: p + X * x + UP * u + BACK * z
            if style == 'lyre':        # an antelope's: up, opening outward, the tips levelling forward
                C = spline([p - n * .022, q(.001, .024, -.046), q(.006, .086, -.094), q(.022, .160, -.092), q(.050, .232, -.036), q(.080, .292, .050), q(.102, .340, .150), q(.110, .388, .250), q(.104, .446, .336), q(.088, .512, .392)], 74); self.horn(C, s, w, .0335, .0295, 19, .76, 1.45)
            elif style == 'fork':      # a stag's first fork: a strong beam swept back with one tine in front
                C = spline([p - n * .022, q(.001, .024, -.046), q(.006, .084, -.094), q(.026, .150, -.092), q(.066, .206, -.034), q(.110, .246, .054), q(.142, .284, .150), q(.150, .336, .238), q(.138, .402, .296)], 62); self.horn(C, s, w, .0340, .0300, 10, .46, 1.4)
                k = 27; D = spline([C[k] - UP * .008, C[k] + X * .006 + UP * .022 - BACK * .010, C[k] + X * .018 + UP * .062 - BACK * .018, C[k] + X * .028 + UP * .106 - BACK * .010, C[k] + X * .031 + UP * .148 + BACK * .012], 18); self.tine(D, s, w, .0160, k / 61, .0300)
            else:                       # ice lances: long, almost straight, a shorter pair behind and below
                C = spline([p - n * .022, q(.001, .022, -.044), q(.006, .080, -.088), q(.022, .146, -.078), q(.048, .200, -.006), q(.074, .240, .100), q(.096, .274, .222), q(.114, .306, .350)], 60); self.horn(C, s, w, .0320, .0285, 12, .55, 1.3)
                o = b.from_head([a0 + .012, .30 * s, .040]); p2 = self.S.ray(o, -X)[0]; q2 = lambda x, u, z: p2 + X * x + UP * u + BACK * z; C = spline([q2(-.016, -.004, 0), q2(.014, .016, .010), q2(.048, .046, .066), q2(.070, .074, .140), q2(.080, .092, .210)], 24); self.horn(C, s, w, .0120, .0105, 8, .4, .6, seed=.7)
            self.collar(p, C, s, w, dict(lyre=.0345, fork=.0350, lance=.0330)[style])

    def horn(self, C, s, w, ra, rb, rings, until, depth, seed=0.):
        """A horn that has grown: year by year a ring that swells slowly and breaks off steeply, no two alike, closer
        together toward the tip, which is worn smooth. Every ring gets rows of its own, so its step stays sharp."""
        g_ = np.random.default_rng(int(seed * 100) + rings + (7 if s > 0 else 19)); step = np.interp(np.arange(rings), [0, 2, rings], [.7, 1.15, .72]) * (1 + g_.uniform(-.20, .20, rings)); at = np.r_[0, np.cumsum(step)] / step.sum() * until; tall = g_.uniform(.65, 1.2, rings) * np.interp(np.arange(rings), [0, 1, rings * .7, rings], [.7, 1, .8, .25]); lean = g_.uniform(-.5, .5, rings)
        u = [0.]; high = [0.]
        for k in range(rings): a, b = at[k], at[k + 1]; u += [a + (b - a) * .42, a + (b - a) * .80, a + (b - a) * .93, b]; high += [.45 * tall[k], 1.0 * tall[k], .86 * tall[k], 0.]
        smooth_ = max(5, int(round((1 - until) * 20))); u = np.array(u + list(until + (1 - until) * np.linspace(0, 1, smooth_ + 1)[1:])); high = np.array(high + [0.] * smooth_); n = len(u); v = np.linspace(0, 1, len(C)); C = np.stack([np.interp(u, v, C[:, k]) for k in range(3)], 1); r = (1 - u ** 1.9) ** .85 * .94 + .06 * (1 - u); wob = np.concatenate([[0], np.repeat(lean, 4), np.zeros(smooth_)])
        self.tube(C, ra * r, rb * r, np.array([s, 0, 0.]), 13, HORN, w, seed + (.13 if s > 0 else .57), bump=lambda _, th: 1 + depth * .115 * high[:, None] * (1 + .35 * np.sin(th + 5 * wob[:, None])) - depth * .012, t=u); q = self.items[-1]; q['uv'] = np.c_[np.r_[np.repeat(np.where(u > until, .8, np.clip(high, 0, 1)), 14), .8], np.ones(n * 14 + 1)]      # how proud each ring stands, for its colour

    def tine(self, C, s, w, r, t0, foot):
        """A side branch: it widens where it leaves the beam and has the beam's own colour there, so that nothing marks a joint."""
        n = 13; u = np.linspace(0, 1, n) ** 1.15; v = np.linspace(0, 1, len(C)); K = np.stack([np.interp(u, v, C[:, k]) for k in range(3)], 1); q = r * ((1 - u ** 1.7) ** .85 * .94 + .06 * (1 - u)) + (foot - r) * np.exp(-(u / .13) ** 1.6)
        self.tube(K, q, q * .90, np.array([s, 0, 0.]), 14, HORN, w, .4 + (.13 if s > 0 else .57), t=t0 + (1 - t0) * u ** .8, bump=lambda _, th: 1 + .035 * np.sin(3 * th + u[:, None] * 5) * (1 - u[:, None])); it = self.items[-1]; it['uv'] = np.c_[np.full(len(it['p']), .72), np.ones(len(it['p']))]

    def collar(self, p, C, s, w, r):
        """The bony base a horn stands on: the forehead rises into it on all sides, and rows of scales climb from the skin up
        to the horn like the bracts of an artichoke, the last row standing up round its foot."""
        d = np.linalg.norm(C - p, axis=1).argmin(); axis = unit(C[min(d + 5, len(C) - 1)] - C[d]); high = .036; a = unit(np.array([s, 0, 0.]) - axis * axis[0] * s); b = np.cross(axis, a); m = 20; th = np.arange(m) / m * 2 * np.pi; ray = np.cos(th)[:, None] * a + np.sin(th)[:, None] * b
        foot, _, _ = self.S.nearest(p + ray * r * 1.95); fn = self.S.nearest(foot)[1]; foot = foot - fn * .004; k = np.linalg.norm(C - (p + axis * high), axis=1).argmin(); top = C[k] + ray * r * 1.03; H = []; rows = 7
        for u in np.linspace(0, 1, rows): h = 2 * u ** 3 - 3 * u ** 2 + 1; h1 = u ** 3 - 2 * u ** 2 + u; h3 = u ** 3 - u ** 2; H.append(foot * h + unit(p - foot) * r * 1.05 * h1 + top * (1 - h) + axis * high * 1.5 * h3)
        H = np.array(H); q = quads(rows, m, True); V = H.reshape(-1, 3); f = np.cross(V[q[:, 1]] - V[q[:, 0]], V[q[:, 2]] - V[q[:, 0]]); out = (f * (V[q].mean(1) - (p - axis * .03))).sum() > 0; self.add(V, q if out else q[:, ::-1], SCUTE, w, np.repeat(np.linspace(.45, .30, rows), m), .5, .37)
        def spot(u, t):
            x, y = np.clip(u, 0, 1) * (rows - 1), (t / 2 / np.pi % 1) * m; i, j = min(int(x), rows - 2), int(y); f, g_ = x - i, y - j; return (H[i, j % m] * (1 - g_) + H[i, (j + 1) % m] * g_) * (1 - f) + (H[i + 1, j % m] * (1 - g_) + H[i + 1, (j + 1) % m] * g_) * f
        for row, (u, count, long, wide, tall) in enumerate([(.02, 13, .032, .0135, .0050), (.24, 12, .031, .0125, .0056), (.48, 11, .029, .0118, .0060), (.72, 10, .028, .0112, .0064)]):
            for c in range(count):
                t = (c + .5 * (row % 2)) / count * 2 * np.pi + .3; x, up, side = spot(u, t), spot(u + .06, t) - spot(u - .02, t), spot(u, t + .12) - spot(u, t - .12); nn = unit(np.cross(up, side)); nn = nn if nn @ (x - p + axis * .02) > 0 else -nn
                self.scale(x, unit(nn - axis * .10 * (row > 2)), unit(up), long * (1 + .10 * np.sin(c * 2.4 + row)), wide, tall, w, c * .37 + row * .23, kind=SCUTE, rows=4, cols=5, sink=.003, lay=row == 0, curl=9.)

    def head(self):
        self.group = 'all'; b, w = self.b, self.bone('head_019'); a = b.face
        for s in (1, -1):
            # brow: broad scales laid over each other like tiles along the roof over the eye, their free ends standing out past
            # it, and between them three short horny points
            for k, (x, y, c, long, wide, high) in enumerate([(.262, .066, .058, .036, .0120, .0050), (.243, .079, .071, .044, .0150, .0070), (.221, .088, .082, .050, .0175, .0090), (.197, .094, .090, .054, .0190, .0105), (.172, .096, .095, .052, .0180, .0100), (.147, .094, .097, .046, .0160, .0080), (.124, .088, .097, .038, .0135, .0060)]):
                p, n, _ = self.S.nearest(b.from_head([x, y * s, c])); self.scale(p[0], unit(n[0] + a[1] * s * .35 + a[2] * .25), -a[0] + a[1] * s * .42 + a[2] * .06, long, wide, high, w, .23 * k + .1, kind=SCUTE, rows=6, cols=7, sink=.003)
            for k, (x, y, c, long, wide) in enumerate([(.226, .092, .092, .056, .0150), (.194, .098, .100, .096, .0190), (.161, .099, .103, .066, .0150)]):
                p, n, _ = self.S.nearest(b.from_head([x, y * s, c])); self.spike(p[0] + n[0] * .002, n[0] * .2 + a[1] * s * 1.25 - a[0] * .40 + a[2] * .22, -a[0] + a[1] * s * .3, long, wide, w, .11 * k, flat=.62, bend=.34, sink=1.35, rows=7)
            # and on the cheek, below the bridle's strap, a second row that stands out to the side
            for k, (x, c, long, wide) in enumerate([(.176, -.052, .058, .0140), (.222, -.060, .080, .0160), (.272, -.068, .062, .0140), (.318, -.074, .044, .0110)]):
                p = self.S.ray(b.from_head([x, .30 * s, c]), -a[1] * s)[:1]; _, n, _ = self.S.nearest(p[0]); self.spike(p[0] + n[0] * .001, n[0] * .45 + a[1] * s * 1.0 - a[0] * .45 - a[2] * .05, -a[0] + a[1] * s * .2, long, wide, w, .19 * k + .05, flat=.60, bend=.36, sink=1.1, rows=7)
            # below the eye a short row of small ones, so that the lid is no smooth ring
            for k, (x, y, c) in enumerate([(.236, .094, .028), (.214, .100, .020), (.190, .102, .018), (.166, .101, .024)]):
                p, n, _ = self.S.nearest(b.from_head([x, y * s, c])); self.scale(p[0], n[0], -a[0] - a[2] * .2, .025, .0095, .0045, w, .31 * k + .4, kind=SCUTE, rows=4, cols=5, sink=.002)
            # lips: a row of small shields along the edge of each, and a few teeth that show past the lower one
            jaw = self.bone('jaw_020')
            for upper, line, bone in ((1, [(.588, .018, -.066), (.560, .040, -.070), (.515, .053, -.070), (.455, .058, -.062), (.395, .068, -.052)], w), (0, [(.572, .020, -.122), (.520, .038, -.122), (.455, .048, -.114), (.392, .060, -.102)], jaw)):
                Q = np.array(line); m = 11 if upper else 9; u = np.linspace(0, 1, m); at = np.stack([np.interp(u, np.linspace(0, 1, len(Q)), Q[:, c]) for c in range(3)], 1)
                for k in range(m): p, n, _ = self.S.nearest(b.from_head(at[k] * [1, s, 1])); self.scale(p[0], n[0], -a[0] + a[2] * (-.35 if upper else .35), .034 - .010 * (k == 0), .0094 - .0020 * (k == 0), .0036, bone, .37 * k + upper * .2, kind=SCUTE, rows=4, cols=5, sink=.0015)
            if s > 0:                                                        # a tongue of our own: it lies hidden until the jaw opens
                C = spline([b.from_head(q) for q in ([.33, 0, -.112], [.42, 0, -.108], [.50, 0, -.104], [.552, 0, -.106])], 9); u = np.linspace(0, 1, 9); r = np.interp(u, [0, .3, .75, .93, 1], [.013, .019, .017, .011, .002]); self.tube(C, r, r * .42, a[1], 9, MOUTH, jaw, .5, t0=.5, t1=.5); self.items[-1]['s'][:] = 1.
            for x, y, c, long, wide, down, bone in ((.556, .030, -.088, .024, .0052, 1, w), (.535, .036, -.090, .014, .0038, 1, w), (.517, .040, -.090, .011, .0034, 1, w), (.546, .028, -.108, .019, .0046, -1, jaw)):
                p, n, _ = self.S.nearest(b.from_head([x, y * s, c])); C = spline([p[0] + a[2] * down * .007 - n[0] * .003, p[0] - a[2] * down * long * .45 + n[0] * .0022, p[0] - a[2] * down * long - a[0] * long * .20 + n[0] * .0005], 5); u = np.linspace(0, 1, 5); self.tube(C, wide * (1 - u ** 1.6) + .0003, wide * (1 - u ** 1.6) + .0003, a[0], 5, HORN, bone, .3 + x, t0=.72, t1=1.)
            # cheek: a row of flat scales down the bone, getting smaller
            for k, u in enumerate(np.linspace(0, 1, 9)):
                q = np.array([.255, .092, .004]) * (1 - u) + np.array([.415, .046, -.036]) * u; p, n, _ = self.S.nearest(b.from_head(q * [1, s, 1])); self.scale(p[0], n[0], -a[0] - a[2] * .25, 0.050 - .018 * u, .0165 - .005 * u, .0095 - .003 * u, w, .17 * k + .3, kind=SCUTE, sink=.0015)
            # chin barbels behind the noseband's front edge
            for k, (x, y, long) in enumerate([(.508, .013, .046), (.474, .017, .078), (.436, .019, .066), (.398, .020, .046)]):
                p = self.S.ray(b.from_head([x, y * s, -.24]), a[2])[0]; _, n, _ = self.S.nearest(p); jaw = self.bone('jaw_020'); self.spike(p, n[0], -a[0], long, .0110, jaw, .23 * k, flat=.75, bend=.55, sink=.5)
        for k, x in enumerate(np.linspace(.155, .470, 12)):
            p = self.S.ray(b.from_head([x, 0, .30]), -a[2])[0]; _, n, _ = self.S.nearest(p); u = k / 11; self.scale(p, n[0], -a[0], .056 - .022 * u, .0215 - .0085 * u, .0120 - .0050 * u, w, k * .31, kind=SCUTE, sink=.0015)
        self.fan(w)

    def fan(self, w, rays=7):
        """A webbed fan behind the jaw that lies back along the neck."""
        b = self.b
        for s in (1, -1):
            R = []
            for k in range(rays):
                u = k / (rays - 1); q = np.array([.058 + .165 * u, .30, -.030 - .132 * u ** .9]); p = self.S.ray(b.from_head(q * [1, s, 1]), -b.face[1] * s)[0]; _, n, _ = self.S.nearest(p); long = [.100, .150, .190, .205, .188, .150, .100][k]
                d = unit(BACK * (1.12 - .12 * u) + UP * (.55 - 1.10 * u) + np.array([s, 0, 0.]) * .34); C = spline([p - n[0] * .008, p + d * long * .35 + np.array([s, 0, 0.]) * long * .10, p + d * long * .72 + np.array([s, 0, 0.]) * long * .10, p + d * long + UP * long * .05], 9); R.append(C)
                r = (1 - np.linspace(0, 1, 9) ** 1.7) * (.0105 if k else .0085) + .0008; self.tube(C, r * .8, r, UP, 7, SPIKE, w, .19 * k, t0=.15)
            for k in range(rays - 1): self.web(R[k], R[k + 1], w, w, reach=.66, dip=.30, across=5, along=5, seed=.3 * k)

    def crest(self, style):
        """A sail of skin on back-swept rays from behind the crownpiece to a hand ahead of the saddle."""
        self.group = 'crest:' + style; L, at = self.L['crest'], self.L['crestAt']; z = L[:, 2]; s0 = np.interp(-(self.b.from_head([self.L['earLine'] - .052, 0, .11])[2]), -z, at); s1 = np.interp(-CREST_END, -z, at)
        count, tall, lean, dip = dict(lyre=(15, 1.0, .92, .30), fork=(13, .90, .72, .10), lance=(16, 1.06, 1.10, .46))[style]; R, W = [], []
        for k in range(count):
            u = k / (count - 1); p, t = along(L, at, s0 + (s1 - s0) * u ** 1.04); q, n, _ = self.S.nearest(p); n = n[0]; n = unit(n * [.15, 1, 1]); high = np.interp(u, [0, .10, .35, .62, .85, 1], [.100, .152, .196, .168, .094, .030]) * tall
            if style != 'fork': high *= 1 if k % 2 == 0 else .82
            d = unit(n + t * lean * (.55 + .45 * u)); C = spline([q[0] - n * .012, q[0] + d * high * .35 + n * high * .05, q[0] + d * high * .72 + n * high * .04, q[0] + d * high], 10); w = self.skin_weight(q[0], .03); R.append(C); W.append(w)
            v = np.linspace(0, 1, 10); r = (1 - v ** 1.5) * .0078 * (.55 + .45 * high / .18) + .0010; self.tube(C, r * .8, r * 1.15, np.array([1., 0, 0]), 6, SPIKE, w, .27 * k, t0=.12)
        for k in range(count - 1): self.web(R[k], R[k + 1], W[k], W[k + 1], reach=.86 if style != 'lance' else .74, dip=dip, across=6, along=7, thick=.0016, seed=.21 * k)
        # paired keeled scales at its foot, so that it grows out of the neck
        for k in range(count * 2 - 1):
            u = k / (count * 2 - 2); p, t = along(L, at, s0 - .012 + (s1 - s0 + .035) * u); big = np.interp(u, [0, .4, 1], [.8, 1.1, .75])
            for s in (1, -1):
                P, N, _ = self.S.walk(p, np.array([s, 0, 0.]), .021 * big); self.scale(P[-1], N[-1], t + np.array([s, 0, 0]) * .35, .040 * big, .0135 * big, .0085 * big, self.skin_weight(P[-1], .02), k * .43 + (s > 0) * .2)
        self.group = 'all'
        for k, zz in enumerate(np.arange(CREST_END - .014, CREST_END - .037, -.022)):
            p, t = along(L, at, np.interp(-zz, -z, at)); q, n, _ = self.S.nearest(p); self.scale(q[0], n[0], t, .036, .013, .007, self.skin_weight(q[0], .02), k * .33)

    def plates(self):
        """Broad shields down the throat and the breast: each lies over the next, none is quite like another, they come
        out of the scales under the jaw and lose themselves in them again between the forelegs, and along both sides
        two rows of scales, half hide and half shield, lie over their edges."""
        self.group = 'all'; L, at = self.L['throat'], self.L['throatAt']; end = at[np.argmax((L[:, 2] < SHIELDS_END) & (L[:, 1] < 1.2))]; count = 19; r_ = np.random.default_rng(23); first = .085
        s = np.linspace(0, 1, count + 1); step = np.interp(s[:-1], [0, .15, .5, .85, 1], [.62, .85, 1.1, 1.05, .72]) * (1 + r_.uniform(-.10, .10, count)); s = first + np.r_[0, np.cumsum(step)] / step.sum() * (end - first)
        half = lambda q: np.interp(q, [0, .08, .20, .36, .62, .78, .90, 1], [.020, .044, .070, .094, .128, .132, .092, .034]); X = np.array([1., 0, 0])
        def spot(q, x):
            m, _ = along(L, at, q); A, B, _ = self.S.walk(m, X * (1 if x >= 0 else -1), max(abs(x), 1e-4), .010); return A[-1], B[-1]
        # The strip bends as one: joints are shared over a hand's breadth along the breast, so no shield tips out of the row when the neck comes down in a gallop.
        line = np.linspace(first - .03, end + .06, 60); share = {}
        for x in (-1, 0, 1):
            M = np.array([self.S.weights(np.atleast_2d(spot(q_, x * max(.6 * half((q_ - first) / (end - first)), .012) + (x == 0) * 1e-4)[0]), .05)[0] for q_ in line]); G = np.exp(-((line[:, None] - line[None]) / .075) ** 2); share[x] = G / G.sum(1, keepdims=True) @ M
        def joints(q_, x):
            i = np.clip(np.searchsorted(line, q_) - 1, 0, len(line) - 2); f = np.clip((q_ - line[i]) / (line[i + 1] - line[i]), 0, 1); a_ = abs(x); one = lambda M: M[i] * (1 - f) + M[i + 1] * f; w_ = one(share[0]) * (1 - a_ * a_) + one(share[1 if x > 0 else -1]) * a_ * a_; j = np.argsort(-w_)[4:]; w_ = w_.copy(); w_[j] = 0; return w_ / w_.sum()
        for k in range(count):
            u = (s[k] - first) / (end - first); wide = half(u) * (1 + r_.uniform(-.07, .07, 2)); long = step[k] / step.sum() * (end - first) * 1.62; rows, cols = 6, 13; q = np.linspace(-1, 1, cols); P = np.zeros((rows, cols, 3)); N = np.zeros_like(P); H = np.zeros((rows, cols)); skew = r_.uniform(-.10, .10); W = []
            chip = np.interp(q, np.sort(np.r_[-1, r_.uniform(-.85, .85, 5), 1]), np.r_[0, r_.uniform(-.055, .02, 5), 0]); full = min(1, u / .10 + .25) * min(1, (1 - u) / .14 + .15)
            for r in range(rows):
                v = r / (rows - 1)
                for c in range(cols):                                     # the free edge hangs in a shallow bow with a hint of a point, worn and chipped
                    a = abs(q[c]); P[r, c], N[r, c] = spot(s[k] - .012 + long * v * (1 - .42 * a ** 2.1 + skew * q[c] * .5 + chip[c] * v), q[c] * wide[int(q[c] > 0)] * (.95 + .05 * v))
                # flat at its root, proud at its free edge, and at both sides down in the skin
                H[r] = (.0058 * min(1, v * 4) + .0088 * v ** .9 + .0024 * np.exp(-(q / .20) ** 2) * v) * (1 - np.abs(q) ** 3.2) * (.45 + .55 * full) - .0035 - .0030 * np.abs(q) ** 6; W += [joints(s[k] + long * v, x) for x in q]
            V = P + N * H[..., None]; T = np.repeat(np.linspace(0, 1, rows), cols); Q = np.tile((q + 1) / 2, rows); W = np.array(W); i = quads(rows, cols); f = np.cross(V.reshape(-1, 3)[i[:, 1]] - V.reshape(-1, 3)[i[:, 0]], V.reshape(-1, 3)[i[:, 2]] - V.reshape(-1, 3)[i[:, 0]]); good = (f * N.reshape(-1, 3)[i[:, 0]]).sum() > 0
            self.add(V.reshape(-1, 3), i if good else i[:, ::-1], PLATE, W, T, Q, k * .29)
            # its thickness along the free edge, turned under
            m = cols; a = V[-1]; low = a - N[-1] * np.maximum(H[-1] + .0035, .002)[:, None] + (V[-2] - V[-1]) * .10; E = np.r_[a, low]; e = np.array([(x, x + 1, m + x) for x in range(m - 1)] + [(x + 1, m + x + 1, m + x) for x in range(m - 1)]); f = np.cross(E[e[:, 1]] - E[e[:, 0]], E[e[:, 2]] - E[e[:, 0]]); good = (f * (E[e[:, 0]] - V[rows // 2, cols // 2])).sum() > 0
            self.add(E, e if good else e[:, ::-1], PLATE, np.r_[W[-m:], W[-m:]], np.r_[np.full(m, 1.), np.full(m, .86)], np.r_[Q[:m], Q[:m]], k * .29)
        # the scales between: the inner row lies over the edge of the shields, the outer one over the inner
        width = lambda q: half((q - first) / (end - first))
        for row, (off, long, wide, high) in enumerate([(.0150, .044, .0185, .0050), (-.0085, .052, .0215, .0066)]):
            q = first - .050 + .014 * row; k = 0
            while q < end + .020:
                u = np.clip((q - first) / (end - first), 0, 1); big = np.interp(u, [0, .12, .5, .9, 1], [.52, .72, 1.05, 1.0, .75])
                for sgn in (1, -1):
                    grow = np.clip(r_.lognormal(0, .30), .58, 1.55); x = width(np.clip(q, first, end)) + off * big + r_.uniform(-.0095, .0095); x = x if first - .02 < q < end else max(.006, x * (.55 if row else .9)); m, t = along(L, at, q + r_.uniform(-.011, .011)); p, n = spot(q, sgn * x); side_ = unit(np.cross(n, t)) * (1 if np.cross(n, t) @ X * sgn > 0 else -1); self.scale(p, n, t - side_ * ((.30 if row else .12) + r_.uniform(-.22, .22)), long * big * grow * r_.uniform(.88, 1.12), wide * big * grow * r_.uniform(.9, 1.1), high * big * grow ** .5, self.skin_weight(p, .03), k * .43 + (sgn > 0) * .21 + row * .1, kind=SCUTE, rows=4, cols=5, point=.8, sink=.0015)
                q += long * big * .46 * r_.uniform(.72, 1.28); k += 1

    def back(self):
        """Low keeled scales from behind the pad to the tail."""
        self.group = 'all'; L, at = self.L['crest'], self.L['crestAt']; z = L[:, 2]; a, e = np.interp(-BACK_FROM, -z, at), at[-1] - .012
        for k, q in enumerate(np.linspace(a, e, 12)):
            p, t = along(L, at, q); x, n, _ = self.S.nearest(p); u = k / 11; self.scale(x[0], n[0], t, .046 + .010 * u, .0165 + .003 * u, .010 + .008 * u, self.skin_weight(x[0], .02), k * .37)

    def tail(self):
        """The dragon's own tail on the joints that swing a horse's: scaled, tapering, a fin at its end."""
        self.group = 'all'; C = tail_line(self.b.J, 44); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; u = s / s[-1]; self.tailAt = s; J = np.array([self.b.J[k] for k in TAIL[:8]]); near = np.linalg.norm(C[:, None] - J[None], axis=2).argmin(0); knots = np.maximum.accumulate(u[near] + np.arange(8) * 1e-6)
        W = np.zeros((len(C), len(self.names)))
        for i, v in enumerate(u):
            f = np.interp(v, knots, np.arange(8)); a = int(min(6, f)); f = f - a; f = f * f * (3 - 2 * f); W[i, self.idx[TAIL[a]]] += 1 - f; W[i, self.idx[TAIL[a + 1]]] += f
        base = self.S.weights(C[:1] + [[0, .05, 0]], .03)[0]; k = np.clip(1 - u / .10, 0, 1)[:, None]; W = W * (1 - k) + base * k
        from scipy.interpolate import PchipInterpolator; r = PchipInterpolator([0, .07, .16, .28, .45, .65, .84, 1], [.088, .083, .070, .056, .042, .0285, .0165, .006])(u); sides = 20; uv = None
        P = self.tube(C, r * .94, r * 1.02, np.array([1., 0, 0]), sides, HIDE, W, 0., cap=True, t=u); P = self.croup(P, C, u, W); self.tail_rings = P; T, A, B = frames(C, np.array([1., 0, 0])); B = B * np.where((B @ BACK) < 0, -1, 1)[:, None]
        at = lambda v, M: np.array([np.interp(v, u, M[:, k]) for k in range(M.shape[1])])
        for k, v in enumerate(np.linspace(.15, .70, 18)):       # the row on its back grows into spines toward the end
            c, b_, t_, rr = at(v, C), unit(at(v, B)), unit(at(v, T)), np.interp(v, u, r); w = at(v, W); tall = np.interp(v, [.08, .35, .72], [.028, .038, .054]); self.spike(c + b_ * rr * 1.02, b_ + t_ * .55, t_, tall, 0.0155 - .006 * v, w, k * .41, flat=.42, bend=.42)
        # the fin: two lobes of skin on back-swept rays, half folded, that show from the side and from behind
        end = [(.700, .060), (.745, .125), (.800, .172), (.865, .188), (.930, .165), (.985, .112)]
        for s in (1, -1):
            R, Q = [], []
            for k, (v, long) in enumerate(end):
                c, b_, t_ = at(v, C), unit(at(v, B)), unit(at(v, T)); w = at(v, W); x = np.array([s, 0, 0.]); d = unit(x * .78 + b_ * .50 + t_ * (.75 + .9 * k / 5)); K = spline([c, c + d * long * .5 + x * long * .04, c + d * long + t_ * long * .10], 8); q = np.linspace(0, 1, 8); rr = (1 - q ** 1.5) * .0048 + .0008; self.tube(K, rr, rr, b_, 5, SPIKE, w, .17 * k, t0=.15); R.append(K); Q.append(w)
            for k in range(len(R) - 1): self.web(R[k], R[k + 1], Q[k], Q[k + 1], reach=.88, dip=.20, across=5, along=6, seed=.25 * k + .1)

    def croup(self, P, C, u, W, reach=.17):
        """The first stretch of the tail is drawn out of the croup: a ring on the skin round the dock, wide on top, from which every
        line of the tail starts along the skin itself. Returns the rings; the last item becomes the finished tail."""
        n, k = P.shape[:2]; m = int(np.searchsorted(u, reach)); d = int(np.argmin(np.linalg.norm(C - self.b.J[TAIL[0]], axis=1))); _, _, B = frames(C, np.array([1., 0, 0])); axis = unit(C[m] - C[max(d, 1)]); c = P[m].mean(0); R = np.zeros((k, 3)); M = np.zeros_like(R); D = np.zeros_like(R)
        for j in range(k):
            o = unit(P[m, j] - c); top = np.clip(o @ UP, 0, 1); o = unit(o - axis * (o @ axis)); q = C[d] + o * (.082 + .040 * top) - axis * (.020 + .060 * top); R[j], M[j] = (v[0] for v in self.S.nearest(q)[:2])
        hub = R.mean(0)
        for j in range(k): D[j] = unit(hub + axis * .06 - R[j])
        R -= M * .006; it = self.items[-1]; w0 = self.S.weights(R, .02); Q = P.copy(); wt = it['w']
        for r in range(m):
            v = r / m; h = 2 * v ** 3 - 3 * v ** 2 + 1; h1 = v ** 3 - 2 * v ** 2 + v; h3 = v ** 3 - v ** 2; l = np.linalg.norm(P[m] - R, axis=1, keepdims=True); Q[r] = R * h + D * l * .95 * h1 + P[m] * (1 - h) + (P[m + 1] - P[m - 1]) / (2 * np.linalg.norm(P[m + 1] - P[m - 1], axis=1, keepdims=True)) * 2 * l * .85 * h3; e = v * v * (3 - 2 * v); wt[r * k:(r + 1) * k] = w0 * (1 - e) + W[m] * e
        it['p'][:n * k] = Q.reshape(-1, 3); p, i = it['p'], it['i']; f = np.cross(p[i[:, 1]] - p[i[:, 0]], p[i[:, 2]] - p[i[:, 0]]); nn = np.zeros_like(p)
        for c_ in range(3): np.add.at(nn, i[:, c_], f)
        it['n'] = unit(nn); return Q

    def legs(self):
        """Small shields round each coronet and three back-curved spurs behind each fetlock."""
        self.group = 'all'; b = self.b; S = b.skin; J = b.J
        for front in (1, 0):
            for sgn, q in ((1, 'l'), (-1, 'r')):
                foot = (np.sign(b.rest[:, 0]) == sgn) & ((b.rest[:, 2] > 0) == bool(front)) & (b.rest[:, 1] < .30) & (b.part == 0); P = S[foot]
                ring = P[np.abs(P[:, 1] - .105) < .03]; c = np.array([(ring[:, 0].min() + ring[:, 0].max()) / 2, 0, (ring[:, 2].min() + ring[:, 2].max()) / 2]); count = 15; w = None
                for k in range(count):
                    th = k / count * 2 * np.pi; d = np.array([np.sin(th), 0, np.cos(th)]); y = .083 - .012 * -np.cos(th) - .010; y = .100 - .020 * (1 - np.cos(th)) / 2 * 1.0 + .0; hit = self.S.ray(c + [0, y, 0] + d * .22, -d)
                    if not len(hit): continue
                    p = hit[0]; _, n, _ = self.S.nearest(p); w = self.skin_weight(p, .02); self.scale(p, n[0], -UP + d * .1, 0.050, .0225, .0080, w, k * .39 + front * .1, kind=SPIKE, rows=5, cols=5, point=.45, sink=.002)
                # shields down the shin, one over the next from the knee to the fetlock, and a boss on the joint itself
                leg_ = lambda y: S[(np.sign(b.rest[:, 0]) == sgn) & ((b.rest[:, 2] > 0) == bool(front)) & (np.abs(S[:, 1] - y) < .02) & (b.part == 0)]
                joint = J['hand_l_'][1] + .006 if front else J['foot_l_'][1] + .023; low = .215; rows_ = np.linspace(joint + .060, low, 12 if front else 14); step = rows_[0] - rows_[1]
                for k, y0 in enumerate(rows_):
                    for side in (0, 1, -1, 2, -2):                                # in front a broad shield, beside it two rows of scales, every second row half a step lower
                        y = y0 - (step * .5 if abs(side) == 1 else 0); ring = leg_(y)
                        if len(ring) < 6: continue
                        cc = np.array([(ring[:, 0].min() + ring[:, 0].max()) / 2, y, (ring[:, 2].min() + ring[:, 2].max()) / 2]); half_ = (ring[:, 0].max() - ring[:, 0].min()) / 2
                        if half_ > .12 or abs(side) == 2 and y > joint - .02: continue
                        turn = {0: 0., 1: .80, 2: 1.52}[abs(side)] * np.sign(side); d = np.array([np.sin(turn), 0, np.cos(turn)]); hit = self.S.ray(cc + d * .25, -d)
                        if not len(hit): continue
                        p = hit[0]; _, n, _ = self.S.nearest(p); boss = np.exp(-((y - joint) / .05) ** 2); thick = np.clip(half_ / .040, .85, 1.45); own = .9 + .2 * ((k * 7 + abs(side) * 3) % 5) / 4
                        self.scale(p, n[0], -UP - d * .04, step * (1.95 if side == 0 else 1.75 if abs(side) == 1 else 1.55) * (1 + .15 * boss) * own, (.0315, .0245, .0190)[abs(side)] * thick, (.0085, .0062, .0048)[abs(side)] * (1 + .6 * boss), self.skin_weight(p, .03), k * .39 + front * .17 + side * .23 + sgn * .07, kind=SHIELD if side == 0 else SCUTE, rows=4, cols=7 if side == 0 else 5, point=.42, sink=.002)
                for k, (y, long) in enumerate([(.168, .105), (.212, .165), (.262, .145), (.312, .100)]):
                    ring = P[np.abs(P[:, 1] - y) < .025]; cc = np.array([(ring[:, 0].min() + ring[:, 0].max()) / 2, y, (ring[:, 2].min() + ring[:, 2].max()) / 2]); hit = self.S.ray(cc + BACK * .25, -BACK); p = hit[0]; _, n, _ = self.S.nearest(p); self.spike(p, BACK + UP * .30, UP * .9 + BACK * .55, long, .0190, self.skin_weight(p, .02), k * .31, flat=.62, bend=.40, sink=1.0, rows=8)

    def build(self):
        for q in ('lyre', 'fork', 'lance'): self.horns(q); self.crest(q)
        self.head(); self.plates(); self.back(); self.tail(); self.legs(); return self

    def merged(self, want=None):
        at = 0; out = {k: [] for k in ('p', 'n', 'w', 'kind', 't', 's', 'seed', 'uv', 'i', 'g')}
        for q in self.items:
            if want and q['group'] != 'all' and q['group'] not in want: continue
            for k in ('p', 'n', 'w', 'kind', 't', 's', 'seed', 'uv'): out[k].append(q[k])
            out['i'].append(q['i'] + at); out['g'].append(np.full(len(q['i']), hash(q['group']) % 997)); at += len(q['p'])
        return {k: np.concatenate(v) for k, v in out.items()}


STYLES = dict(emberdrake=('horns:lyre', 'crest:lyre'), verdant=('horns:fork', 'crest:fork'), frostdrake=('horns:lance', 'crest:lance'))

if __name__ == '__main__':
    import time, pickle; from preview import *; t = time.time(); b = Body(); S = Surface(b); L = landmarks(S); A = Armour(S, L).build(); print('armour', round(time.time() - t, 1)); out = Path(sys.argv[1]); which = sys.argv[2:] or ['emberdrake']
    for key in which:
        M = A.merged(STYLES[key]); print(key, 'tris', len(M['i']), 'verts', len(M['p'])); col = np.array([[.045, .010, .010], [.16, .13, .11], [.36, .15, .06], [.42, .11, .03], [.09, .055, .045], [.30, .12, .05], [.1, .02, .02], [.16, .055, .03]])[M['kind']]
        s = Scene().add(b.skin, b.I, b.normal, (.045, .010, .010), .42).add(b.B['base'][EYE], b.H.meshes[EYE]['indices'], None, (.7, .4, .1), .1).add(M['p'], M['i'], M['n'], col, .4)
        save(out / f'arm-{key}.jpg', np.concatenate([np.concatenate([s.shot(*VIEWS[k], size=(900, 700)) for k in r], 1) for r in (('side', 'three'), ('front', 'behind'), ('head', 'neck'))], 0))
    pickle.dump(dict(items=A.items, rings=A.tail_rings, S=b.skin, N=b.normal, I=b.I, E=b.B['base'][EYE], EI=b.H.meshes[EYE]['indices'], styles=STYLES), open(out / 'arm.pkl', 'wb')); print(round(time.time() - t, 1))
