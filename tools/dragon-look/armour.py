"""Everything that grows out of the dragon: horns, brow, jaw fan, crest, throat plates, back scales,
tail and spurs, as one mesh on the horse's own joints. All of it is drawn here from landmarks and
from the skin's own surface; nothing is taken from another model.

A horn, a ray or a plate follows one single mix of joints, so it stays stiff and the skin between
bends. `kind` tells the shader what a vertex is made of; `t` runs from the root to the tip, `s` across.
"""
from surface import *

HIDE, HORN, PLATE, WEB, SPIKE, SHIELD = range(6)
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

    def scale(self, at, n, d, length, wide, high, w, seed=0., kind=SPIKE, rows=5, cols=7, point=1.0, sink=.004):
        """A raised, keeled scale lying on the skin: d toward its free point, highest near the point."""
        n = unit(n); d = unit(d - n * (d @ n)); side = np.cross(n, d); u = np.linspace(0, 1, rows); q = np.linspace(-1, 1, cols); P, T, Q, H = [], [], [], []
        for a in u:
            half = wide * np.sin(np.pi * np.clip(.18 + .82 * a ** .85 * (1 - .0), 0, 1)) ** (.55 * point) if a < 1 else 0.; half = max(half, 0.0005)
            for c in q: H.append((high * (a ** .8)) * (1 - abs(c) ** 1.6) + .0012 * a - sink * (1 - a) - .0025 * abs(c)); P.append(at + d * (a - .35) * length + side * c * half); T.append(a); Q.append((c + 1) / 2)
        P = np.array(P); G, M, _ = self.S.nearest(P); ok = (np.linalg.norm(G - P, axis=1) < length * .6)[:, None]; P = np.where(ok, G, P) + unit(np.where(ok, M, n) + n) * np.array(H)[:, None]; i = quads(rows, cols); f = np.cross(P[i[:, 1]] - P[i[:, 0]], P[i[:, 2]] - P[i[:, 0]]).sum(0); top = i if f @ n > 0 else i[:, ::-1]; self.add(P, top, kind, w, T, Q, seed)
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
        self.group = 'horns:' + style; w = self.bone('head_019'); b = self.b; a0 = self.L['earLine'] + .052
        for s in (1, -1):
            o = b.from_head([a0, .036 * s, .30]); p = self.S.ray(o, -b.face[2])[0]; _, n, _ = self.S.nearest(p); n = n[0]; X = np.array([s, 0, 0.]); q = lambda x, u, z: p + X * x + UP * u + BACK * z
            if style == 'lyre':        # an antelope's: up, opening outward, the tips levelling forward
                C = spline([p - n * .022, q(.001, .024, -.046), q(.006, .086, -.094), q(.022, .160, -.092), q(.050, .232, -.036), q(.080, .292, .050), q(.102, .340, .150), q(.110, .388, .250), q(.104, .446, .336), q(.088, .512, .392)], 74); self.horn(C, s, w, .0325, .0285, 14, .72, 1.9)
            elif style == 'fork':      # a stag's first fork: a strong beam swept back with one tine in front
                C = spline([p - n * .022, q(.001, .024, -.046), q(.006, .084, -.094), q(.026, .150, -.092), q(.066, .206, -.034), q(.110, .246, .054), q(.142, .284, .150), q(.150, .336, .238), q(.138, .402, .296)], 62); self.horn(C, s, w, .0330, .0290, 9, .44, 1.5)
                k = 27; D = spline([C[k], C[k] + X * .010 + UP * .040 - BACK * .012, C[k] + X * .026 + UP * .092 - BACK * .010, C[k] + X * .030 + UP * .140 + BACK * .012], 16); self.horn(D, s, w, .0155, .0135, 4, .3, .6, seed=.4)
            else:                       # ice lances: long, almost straight, a shorter pair behind and below
                C = spline([p - n * .022, q(.001, .022, -.044), q(.006, .080, -.088), q(.022, .146, -.078), q(.048, .200, -.006), q(.074, .240, .100), q(.096, .274, .222), q(.114, .306, .350)], 60); self.horn(C, s, w, .0305, .0270, 10, .52, 1.4)
                o = b.from_head([a0 + .012, .30 * s, .040]); p2 = self.S.ray(o, -X)[0]; q2 = lambda x, u, z: p2 + X * x + UP * u + BACK * z; C = spline([q2(-.016, -.004, 0), q2(.014, .016, .010), q2(.048, .046, .066), q2(.070, .074, .140), q2(.080, .092, .210)], 24); self.horn(C, s, w, .0120, .0105, 8, .4, .6, seed=.7)
            self.collar(p, n, s, w, .034)

    def horn(self, C, s, w, ra, rb, rings, until, depth, seed=0.):
        n = len(C); u = np.linspace(0, 1, n); r = (1 - u ** 1.9) ** .85 * .94 + .06 * (1 - u); ring = lambda u, th: 1 + depth * .105 * ((.5 + .5 * np.sin(2 * np.pi * rings * u ** .86 + .5 * np.sin(th + 4 * u))) ** 1.8 - .35) * np.clip(u / .03, 0, 1) * np.clip((until - u) / .18, 0, 1)
        self.tube(C, ra * r, rb * r, np.array([s, 0, 0.]), 12, HORN, w, seed + (.13 if s > 0 else .57), bump=ring)

    def collar(self, p, n, s, w, r):
        side = unit(np.cross(n, UP)); fwd = np.cross(side, n)
        for k in range(9):
            a = k / 9 * 2 * np.pi + .3; d = side * np.cos(a) + fwd * np.sin(a); q, m, _ = self.S.nearest(p + d * r * 1.02); self.scale(q[0], m[0], -d * .4 + n * 0 + d * 1.2, .017, .0085, .0045, w, k * .37, kind=SPIKE, rows=4, cols=5)

    def head(self):
        self.group = 'all'; b, w = self.b, self.bone('head_019'); a = b.face
        for s in (1, -1):
            # brow: five keeled scales on the ridge over the eye, the middle ones longest
            for k, (x, y, c, long, wide) in enumerate([(.244, .077, .072, .034, .0090), (.222, .084, .083, .052, .0110), (.198, .091, .091, .072, .0125), (.172, .096, .098, .088, .0130), (.146, .098, .101, .072, .0120), (.120, .094, .103, .048, .0100)]):
                p, n, _ = self.S.nearest(b.from_head([x, y * s, c])); d = -a[0] * 1.0 + a[1] * s * .22 + a[2] * .30; self.spike(p[0], n[0] * .34 + unit(d) * 1.0, -a[0] + a[2] * .2, long, wide, w, .11 * k, flat=.80, bend=.34, sink=.6, rows=7)
            # cheek: a row of flat scales down the bone, getting smaller
            for k, u in enumerate(np.linspace(0, 1, 6)):
                q = np.array([.255, .092, .004]) * (1 - u) + np.array([.415, .046, -.036]) * u; p, n, _ = self.S.nearest(b.from_head(q * [1, s, 1])); self.scale(p[0], n[0], -a[0] - a[2] * .25, 0.050 - .018 * u, .0165 - .005 * u, .0115 - .004 * u, w, .17 * k + .3, sink=.0015)
            # chin barbels behind the noseband's front edge
            for k, (x, y, long) in enumerate([(.508, .013, .046), (.474, .017, .078), (.436, .019, .066), (.398, .020, .046)]):
                p = self.S.ray(b.from_head([x, y * s, -.24]), a[2])[0]; _, n, _ = self.S.nearest(p); jaw = self.bone('jaw_020'); self.spike(p, n[0], -a[0], long, .0110, jaw, .23 * k, flat=.75, bend=.55, sink=.5)
        for k, x in enumerate(np.linspace(.155, .470, 12)):
            p = self.S.ray(b.from_head([x, 0, .30]), -a[2])[0]; _, n, _ = self.S.nearest(p); u = k / 11; self.scale(p, n[0], -a[0], .056 - .022 * u, .0215 - .0085 * u, .0135 - .0055 * u, w, k * .31, sink=.0015)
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
        self.group = 'crest:' + style; L, at = self.L['crest'], self.L['crestAt']; z = L[:, 2]; s0 = np.interp(-(self.b.from_head([self.L['earLine'] - .052, 0, .11])[2]), -z, at); s1 = np.interp(-.432, -z, at)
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
        for k, zz in enumerate(np.arange(.418, .395, -.022)):
            p, t = along(L, at, np.interp(-zz, -z, at)); q, n, _ = self.S.nearest(p); self.scale(q[0], n[0], t, .036, .013, .007, self.skin_weight(q[0], .02), k * .33)

    def plates(self):
        """Broad shields down the throat and chest to the girth: each lies over the next."""
        self.group = 'all'; L, at = self.L['throat'], self.L['throatAt']; end = at[np.argmax((L[:, 1] < 1.02) & (L[:, 2] < .72))]; count = 17; s = np.linspace(.050, end, count + 1); s = .05 + (s - .05) * (1 + .10 * ((s - .05) / (end - .05)) - .10); step = np.diff(s)
        half = lambda q: np.interp(q, [0, .12, .36, .62, .78, .90, 1], [.046, .070, .100, .134, .140, .118, .070])
        for k in range(count):
            u = (s[k] - s[0]) / (end - s[0]); w = half(u); long = step[k] * 1.42; rows, cols = 6, 11; q = np.linspace(-1, 1, cols); P = np.zeros((rows, cols, 3)); N = np.zeros_like(P); H = np.zeros((rows, cols))
            for r in range(rows):
                v = r / (rows - 1); line = {}
                # the free edge hangs in a shallow bow with a hint of a point
                for sgn in (1, -1):
                    for c in range(cols):
                        if q[c] * sgn < 0 and q[c] != 0: continue
                        a = abs(q[c]); m, t = along(L, at, s[k] - .012 + long * v * (1 - .34 * a ** 2.2)); X = np.array([1., 0, 0]); key = c; dist = a * w * (.97 + .03 * v)
                        A, B, _ = self.S.walk(m, X * sgn, max(dist, 1e-4), .010); P[r, c], N[r, c] = A[-1], B[-1]
                H[r] = .0065 * min(1, v * 4) - .0035 + (.0085 * v ** .9 + .0022 * np.exp(-(q / .22) ** 2) * v) * (1 - .40 * np.abs(q) ** 3) * (.75 + .25 * min(1, (1 - u) * 3))
            V = P + N * H[..., None]; T = np.repeat(np.linspace(0, 1, rows), cols); Q = np.tile((q + 1) / 2, rows); mid = V[rows // 2, cols // 2]; wt = self.skin_weight(P[rows // 2, cols // 2], .03); i = quads(rows, cols); f = np.cross(V.reshape(-1, 3)[i[:, 1]] - V.reshape(-1, 3)[i[:, 0]], V.reshape(-1, 3)[i[:, 2]] - V.reshape(-1, 3)[i[:, 0]]); good = (f * N.reshape(-1, 3)[i[:, 0]]).sum() > 0
            self.add(V.reshape(-1, 3), i if good else i[:, ::-1], PLATE, wt, T, Q, k * .29)
            # its thickness, all round the free edges
            rim = [(r, 0) for r in range(rows)] + [(rows - 1, c) for c in range(1, cols - 1)] + [(r, cols - 1) for r in range(rows - 1, -1, -1)]; a = np.array([V[x] for x in rim]); nn = np.array([N[x] for x in rim]); c = a - nn * .0165; E = np.r_[a, c]; m = len(rim); e = np.array([(x, x + 1, m + x) for x in range(m - 1)] + [(x + 1, m + x + 1, m + x) for x in range(m - 1)]); out = E[:m] - mid; f = np.cross(E[e[:, 1]] - E[e[:, 0]], E[e[:, 2]] - E[e[:, 0]]); good = (f * (E[e[:, 0]] - mid)).sum() > 0
            self.add(E, e if good else e[:, ::-1], PLATE, wt, 1., np.r_[[Q[r * cols + x] for r, x in rim]] .tolist() * 2, k * .29)

    def back(self):
        """Low keeled scales from behind the pad to the tail."""
        self.group = 'all'; L, at = self.L['crest'], self.L['crestAt']; z = L[:, 2]; a, e = np.interp(.52, -z, at), np.interp(.875, -z, at)
        for k, q in enumerate(np.linspace(a, e, 12)):
            p, t = along(L, at, q); x, n, _ = self.S.nearest(p); u = k / 11; self.scale(x[0], n[0], t, .046 + .010 * u, .0165 + .003 * u, .010 + .008 * u, self.skin_weight(x[0], .02), k * .37)

    def tail(self):
        """The dragon's own tail on the joints that swing a horse's: scaled, tapering, a fin at its end."""
        self.group = 'all'; C = tail_line(self.b.J, 44); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; u = s / s[-1]; self.tailAt = s; J = np.array([self.b.J[k] for k in TAIL[:8]]); near = np.linalg.norm(C[:, None] - J[None], axis=2).argmin(0); knots = np.maximum.accumulate(u[near] + np.arange(8) * 1e-6)
        W = np.zeros((len(C), len(self.names)))
        for i, v in enumerate(u):
            f = np.interp(v, knots, np.arange(8)); a = int(min(6, f)); f = f - a; f = f * f * (3 - 2 * f); W[i, self.idx[TAIL[a]]] += 1 - f; W[i, self.idx[TAIL[a + 1]]] += f
        base = self.S.weights(C[:1] + [[0, .05, 0]], .03)[0]; k = np.clip(1 - u / .10, 0, 1)[:, None]; W = W * (1 - k) + base * k
        r = np.interp(u, [0, .06, .16, .30, .50, .72, .88, 1], [.050, .062, .057, .046, .034, .0225, .0145, .006]); sides = 16; uv = None
        P = self.tube(C, r * .92, r * 1.04, np.array([1., 0, 0]), sides, HIDE, W, 0., cap=True, t=u); self.tail_rings = P; T, A, B = frames(C, np.array([1., 0, 0])); B = B * np.where((B @ BACK) < 0, -1, 1)[:, None]
        at = lambda v, M: np.array([np.interp(v, u, M[:, k]) for k in range(M.shape[1])])
        for k, v in enumerate(np.linspace(.085, .70, 19)):       # the row on its back grows into spines toward the end
            c, b_, t_, rr = at(v, C), unit(at(v, B)), unit(at(v, T)), np.interp(v, u, r); w = at(v, W); tall = np.interp(v, [.08, .35, .72], [.022, .034, .052]); self.spike(c + b_ * rr * 1.02, b_ + t_ * .55, t_, tall, 0.0155 - .006 * v, w, k * .41, flat=.42, bend=.42)
        # the fin: two lobes of skin on back-swept rays, half folded, that show from the side and from behind
        end = [(.700, .060), (.745, .125), (.800, .172), (.865, .188), (.930, .165), (.985, .112)]
        for s in (1, -1):
            R, Q = [], []
            for k, (v, long) in enumerate(end):
                c, b_, t_ = at(v, C), unit(at(v, B)), unit(at(v, T)); w = at(v, W); x = np.array([s, 0, 0.]); d = unit(x * .78 + b_ * .50 + t_ * (.75 + .9 * k / 5)); K = spline([c, c + d * long * .5 + x * long * .04, c + d * long + t_ * long * .10], 8); q = np.linspace(0, 1, 8); rr = (1 - q ** 1.5) * .0048 + .0008; self.tube(K, rr, rr, b_, 5, SPIKE, w, .17 * k, t0=.15); R.append(K); Q.append(w)
            for k in range(len(R) - 1): self.web(R[k], R[k + 1], Q[k], Q[k + 1], reach=.88, dip=.20, across=5, along=6, seed=.25 * k + .1)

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
                for k, (y, long) in enumerate([(.172, .080), (.215, .112), (.262, .092), (.305, .060)]):
                    ring = P[np.abs(P[:, 1] - y) < .025]; cc = np.array([(ring[:, 0].min() + ring[:, 0].max()) / 2, y, (ring[:, 2].min() + ring[:, 2].max()) / 2]); hit = self.S.ray(cc + BACK * .25, -BACK); p = hit[0]; _, n, _ = self.S.nearest(p); self.spike(p, BACK + UP * .25, UP * .9 + BACK * .55, long, .0155, self.skin_weight(p, .02), k * .31, flat=.62, bend=.62, sink=1.5, rows=8)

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
        M = A.merged(STYLES[key]); print(key, 'tris', len(M['i']), 'verts', len(M['p'])); col = np.array([[.045, .010, .010], [.16, .13, .11], [.36, .15, .06], [.42, .11, .03], [.09, .055, .045], [.30, .12, .05]])[M['kind']]
        s = Scene().add(b.skin, b.I, b.normal, (.045, .010, .010), .42).add(b.B['base'][EYE], b.H.meshes[EYE]['indices'], None, (.7, .4, .1), .1).add(M['p'], M['i'], M['n'], col, .4)
        save(out / f'arm-{key}.jpg', np.concatenate([np.concatenate([s.shot(*VIEWS[k], size=(900, 700)) for k in r], 1) for r in (('side', 'three'), ('front', 'behind'), ('head', 'neck'))], 0))
    pickle.dump(dict(items=A.items, rings=A.tail_rings, S=b.skin, N=b.normal, I=b.I, E=b.B['base'][EYE], EI=b.H.meshes[EYE]['indices'], T=b.B['base'][TACK], TI=b.H.meshes[TACK]['indices'], D=b.B['base'][SADDLE], DI=b.H.meshes[SADDLE]['indices'], styles=STYLES), open(out / 'arm.pkl', 'wb')); print(round(time.time() - t, 1))
