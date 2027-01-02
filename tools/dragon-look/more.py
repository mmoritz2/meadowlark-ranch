"""Horns and crests of the younger family of horse-shaped dragons: python3 tools/dragon-look/more.py [--preview DIR] [names]

Body, scales, plates, wings and tail are those of build.py and stay as they are. Every dragon here gets one small file of its own with
its horns and its crest, which is only fetched when somebody meets it; the list is models/dragon-look/manifest.json (`more`)."""
import sys, json, hashlib, time
from pathlib import Path
from armour import *

#: what each of them wears
MORE = dict(coaldrake=('horns:crown', 'crest:flame'), thunderdrake=('horns:bolt', 'crest:spine'), reefdrake=('horns:coral', 'crest:fin'),
            honeydrake=('horns:ram', 'crest:brush'), peonydrake=('horns:twist', 'crest:petal'), moondrake=('horns:crescent', 'crest:veil'))


def polyline(points, n, soft=.16):
    """A line with real corners, each only a little rounded."""
    P = np.array(points, float); out = [P[0]]
    for k in range(1, len(P) - 1):
        a, b, c = P[k - 1], P[k], P[k + 1]; p, q = b + (a - b) * soft, b + (c - b) * soft; u = np.linspace(0, 1, 7)[:, None]; out += list(p * (1 - u) ** 2 + 2 * b * u * (1 - u) + q * u ** 2)
    L = np.array(out + [P[-1]]); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(L, axis=0), axis=1))]; return np.stack([np.interp(np.linspace(0, s[-1], n), s, L[:, c]) for c in range(3)], 1)


class More(Armour):
    def horns(self, style):
        """The same roots between crownpiece and browband as the three older ones have; above the ears every one goes its own way."""
        self.group = 'horns:' + style; w = self.bone('head_019'); b = self.b; a0, y0 = b.horn_root
        for s in (1, -1):
            o = b.from_head([a0, y0 * s, .30]); p = self.S.ray(o, -b.face[2])[0]; _, n, _ = self.S.nearest(p); n = n[0]; X = np.array([s, 0, 0.]); q = lambda x, u, z: p + X * x + UP * u + BACK * z; foot = [p - n * .022, q(.001, .024, -.046), q(.006, .084, -.094)]; girth = .0340
            if style == 'crown':       # a heavy beam swept far back, and points that stand up from it like those of a crown
                C = spline(foot + [q(.024, .152, -.090), q(.058, .212, -.030), q(.092, .250, .062), q(.118, .276, .168), q(.130, .316, .276), q(.120, .384, .356)], 66); self.horn(C, s, w, .0345, .0305, 13, .62, 1.3)
                for k, long, lean, r in ((21, .118, -.20, .0150), (30, .150, .02, .0150), (39, .112, .22, .0125)):
                    c = C[k]; d = unit(UP + X * .16 + BACK * lean); D = spline([c - UP * .008, c + d * long * .16, c + d * long * .45 - BACK * .006, c + d * long * .76 - BACK * .004, c + d * long + BACK * .010], 16); self.tine(D, s, w, r, k / 65, r * 1.75)
                o = b.from_head([a0 + .012, .30 * s, .040]); p2 = self.S.ray(o, -X)[0]; q2 = lambda x, u, z: p2 + X * x + UP * u + BACK * z; self.horn(spline([q2(-.016, -.004, 0), q2(.016, .014, .012), q2(.056, .034, .076), q2(.082, .050, .164), q2(.092, .086, .244)], 26), s, w, .0135, .0120, 8, .5, .8, seed=.7)
            elif style == 'bolt':      # lightning: up, aside, up, aside, up
                C = polyline([p - n * .022, q(.001, .026, -.050), q(.012, .182, -.108), q(.104, .206, .006), q(.070, .334, -.006), q(.156, .344, .116), q(.118, .520, .136)], 84, .11); self.horn(C, s, w, .0340, .0290, 7, .30, .9)
                k = 46; c = C[k]; D = polyline([c - X * .004, c + X * .034 + UP * .030, c + X * .040 + UP * .078, c + X * .070 + UP * .104], 18, .2); self.tine(D, s, w, .0110, k / 83, .0190)
            elif style == 'coral':     # a branch of coral: it forks again and again, every end round and a little swollen
                C = spline(foot + [q(.028, .150, -.086), q(.066, .214, -.040), q(.096, .286, .026), q(.104, .366, .088), q(.124, .446, .126)], 62); self.horn(C, s, w, .0330, .0300, 9, .34, .8)
                for k, way, long, r in ((20, (.75, .55, -.55), .120, .0135), (28, (.35, .80, .62), .150, .0140), (36, (1.0, .42, .05), .125, .0120), (44, (-.35, .95, -.30), .110, .0110), (50, (.72, .55, .42), .085, .0095)):
                    c = C[k]; d = unit(X * way[0] + UP * way[1] + BACK * way[2]); e = unit(d + UP * .9); D = spline([c - d * .006, c + d * long * .20, c + d * long * .52 + UP * long * .05, c + d * long * .78 + UP * long * .16, c + d * long * .95 + UP * long * .36], 18); self.twig(D, s, w, r, k / 61, r * 1.7, k)
                    c = D[10]; f = unit(d * .5 + UP * .8 - BACK * way[2] * .9 + X * (.5 - way[0]) * .5); E = spline([c - f * .004, c + f * long * .18, c + f * long * .36, c + f * long * .50 + UP * long * .05], 12); self.twig(E, s, w, r * .72, .6, r * .95, k + 3)
            elif style == 'ram':       # a ram's: once round, well outside the ear, the point forward and out
                C = spline(foot + [q(.034, .150, -.078), q(.082, .196, -.012), q(.130, .192, .078), q(.163, .134, .142), q(.178, .050, .146), q(.184, -.020, .092), q(.190, -.036, .016), q(.204, -.004, -.046), q(.226, .050, -.062)], 92); self.horn(C, s, w, .0400, .0330, 27, .90, 1.5); girth = .0385
            elif style == 'twist':     # a screw of two turns, slender, leaning back and out
                A = spline(foot + [q(.026, .150, -.080), q(.060, .222, -.030), q(.096, .300, .034), q(.132, .380, .104), q(.166, .462, .176)], 90); u = np.linspace(0, 1, 90); T, e1, e2 = frames(A, X); turn = 2 * np.pi * 2.7 * u ** 1.02 * s; wide = .043 * np.clip((u - .18) / .22, 0, 1) ** 1.2 * (1 - .60 * u)
                C = A + e1 * (np.cos(turn) * wide)[:, None] + e2 * (np.sin(turn) * wide)[:, None]; self.horn(C, s, w, .0320, .0265, 9, .42, .45); girth = .0335
            else:                      # the moon two days old, standing over the brow: out, up, and nearly closed above
                C = spline(foot + [q(.044, .136, -.090), q(.098, .206, -.068), q(.134, .296, -.040), q(.132, .392, -.012), q(.096, .472, .008), q(.040, .520, .020)], 74); self.horn(C, s, w, .0345, .0260, 6, .18, .6)
            self.collar(p, C, s, w, girth * 1.02)

    def twig(self, C, s, w, r, t0, foot, seed):
        """A side branch of coral: hardly thinner toward its end, knobbly, the end round."""
        n = 11; u = np.linspace(0, 1, n); v = np.linspace(0, 1, len(C)); K = np.stack([np.interp(u, v, C[:, k]) for k in range(3)], 1); q = r * (1 - .34 * u) * (1 + .10 * np.exp(-((u - .86) / .10) ** 2)) * np.sqrt(np.clip(1 - np.clip((u - .86) / .15, 0, 1) ** 2, .05, 1)) + (foot - r) * np.exp(-(u / .15) ** 1.6)
        self.tube(K, q, q * .94, np.array([s, 0, 0.]), 9, HORN, w, .4 + (.13 if s > 0 else .57), t=np.clip(t0 + (1 - t0) * u, 0, 1), bump=lambda _, th: 1 + .07 * np.sin(2 * th + u[:, None] * 19 + seed) * np.sin(u[:, None] * 27 + seed)); it = self.items[-1]; it['uv'] = np.c_[np.full(len(it['p']), .72), np.ones(len(it['p']))]

    #: rays, how tall, how far they lie back, how deep the skin is cut in between, how far up it reaches, how each fourth ray compares with the next, and how tall the crest is from ears to saddle
    SAIL = dict(flame=(17, 1.10, 1.20, .52, .84, (1, .60, .86, .52), (.110, .168, .200, .168, .092, .030)), spine=(18, 1.06, .70, .18, .34, (1, .72), (.110, .160, .188, .160, .100, .034)),
                fin=(13, 1.24, .74, .10, .97, (1,), (.104, .186, .208, .150, .084, .030)), brush=(21, .78, 1.05, .22, .88, (1, .86), (.120, .176, .190, .170, .120, .036)),
                petal=(9, 1.12, .95, -.24, .78, (1,), (.118, .170, .196, .166, .104, .040)), veil=(12, 1.20, 1.95, .34, .92, (1, .90), (.120, .176, .204, .186, .120, .036)))

    def crest(self, style):
        self.group = 'crest:' + style; L, at = self.L['crest'], self.L['crestAt']; z = L[:, 2]; s0 = np.interp(-(self.b.from_head([self.L['earLine'] - .052, 0, .11])[2]), -z, at); s1 = np.interp(-CREST_END, -z, at)
        count, tall, lean, dip, reach, turns, line = self.SAIL[style]; X = np.array([1., 0, 0])
        for row in ((-1, 1) if style == 'brush' else (0,)):                     # the brush stands in two rows that lean apart
            R, W = [], []
            for k in range(count):
                u = k / (count - 1); p, t = along(L, at, s0 + (s1 - s0) * u ** 1.04)
                if row: P, N, _ = self.S.walk(p, X * row, .013 * np.interp(u, [0, 1], [1, .8])); q, n = P[-1:], N[-1:]
                else: q, n, _ = self.S.nearest(p)
                n = unit(unit(n[0] * [.15, 1, 1]) + X * row * .30); high = np.interp(u, [0, .10, .35, .62, .85, 1], line) * tall * turns[k % len(turns)]; d = unit(n + t * lean * (.55 + .45 * u))
                C = spline([q[0] - n * .012, q[0] + d * high * .35 + n * high * .05, q[0] + d * high * .72 + n * high * .04, q[0] + d * high + (t * high * .10 if style == 'veil' else 0)], 10); w = self.skin_weight(q[0], .03); R.append(C); W.append(w)
                v = np.linspace(0, 1, 10); stout = 1.45 if style == 'spine' else 1.; r = (1 - v ** 1.5) * .0078 * stout * (.55 + .45 * high / .18) + .0010; end = 9 if style == 'petal' else 10; self.tube(C[:end] if end == 10 else spline(C[:end], 10), r * .8, r * 1.15, X, 6, SPIKE, w, .27 * k + .11 * row, t0=.12)
            for k in range(count - 1): self.web(R[k], R[k + 1], W[k], W[k + 1], reach=reach, dip=dip, across=7 if style == 'petal' else 6, along=7, thick=.0016, seed=.21 * k + .09 * row)
        for k in range(count * 2 - 1):                                          # paired keeled scales at its foot, so that it grows out of the neck
            u = k / (count * 2 - 2); p, t = along(L, at, s0 - .012 + (s1 - s0 + .035) * u); big = np.interp(u, [0, .4, 1], [.8, 1.1, .75])
            for s in (1, -1): P, N, _ = self.S.walk(p, np.array([s, 0, 0.]), (.030 if style == 'brush' else .021) * big); self.scale(P[-1], N[-1], t + np.array([s, 0, 0]) * .35, .040 * big, .0135 * big, .0085 * big, self.skin_weight(P[-1], .02), k * .43 + (s > 0) * .2)
        self.group = 'all'

    def build(self, names=MORE):
        for k in names:
            for g in MORE[k]: kind, style = g.split(':'); getattr(self, kind)(style)
        return self


def export(b, A, names, log=print):
    """One file for each dragon; its rows go into the list beside those of build.py."""
    from build import OUT, BIG, GRAIN, coarse, horse
    book = json.loads((OUT / 'manifest.json').read_text()); byte = lambda v: np.clip(np.round(np.asarray(v) * 255), 0, 255)
    for key in names:
        blob = bytearray(); rows = {}; file = f'./models/dragon-look/{key}.bin'
        def put(a, kind):
            while len(blob) % 4: blob.append(0)
            o = len(blob); a = np.ascontiguousarray(np.asarray(a).astype(kind)); blob.extend(a.tobytes()); return dict(byteOffset=o, count=int(a.size))
        for name in MORE[key]:
            items = [q for q in A.items if q['group'] == name]; n0 = 0; I, far = [], []; cat = lambda k: np.concatenate([q[k] for q in items])
            for q in items:
                size = np.linalg.norm(np.cross(q['p'][q['i'][:, 1]] - q['p'][q['i'][:, 0]], q['p'][q['i'][:, 2]] - q['p'][q['i'][:, 0]]), axis=1).sum() / 2; I.append(q['i'] + n0)
                if size > BIG: far.append(coarse(q['p'], q['i'], GRAIN) + n0)
                n0 += len(q['p'])
            p, n, w, kind, t, s, seed = (cat(k) for k in ('p', 'n', 'w', 'kind', 't', 's', 'seed')); uv = np.maximum(cat('uv'), 0); J = np.argsort(-w, 1)[:, :4]; I = np.concatenate(I); far = np.concatenate(far); x = horse(p); lo, hi = x.min(0), x.max(0); assert len(p) < 65536
            w = np.take_along_axis(w, J, 1); w = w / w.sum(1, keepdims=True); k = np.round(w * 255).astype(int); k[np.arange(len(k)), k.argmax(1)] += 255 - k.sum(1)
            rows[name] = dict(file=file, vertexCount=len(p), min=lo.tolist(), max=hi.tolist(), position=put(np.round((x - lo) / (hi - lo) * 65535), '<u2'), normal=put(np.round(np.c_[unit(n), np.zeros(len(n))] * 127), '<i1'), uv=put(np.round(np.clip(uv, 0, 1) * 65535), '<u2'), part=put(np.stack([kind, byte(t), byte(s), byte(seed)], 1), 'u1'), joints=put(J, 'u1'), weights=put(k, 'u1'), index=put(I, '<u2'), far=put(far, '<u2')); log(key, name, len(p), 'points', len(I), 'triangles,', len(far), 'far away')
        (OUT / f'{key}.bin').write_bytes(blob); sha = hashlib.sha256(blob).hexdigest(); log(key, len(blob) // 1024, 'KB')
        for r in rows.values(): r['sha256'] = sha
        book['armour'].update(rows); book['dragons'][key] = list(MORE[key])
    (OUT / 'manifest.json').write_text(json.dumps(book, indent=1) + '\n')


if __name__ == '__main__':
    t0 = time.time(); args = sys.argv[1:]; show = Path(args[args.index('--preview') + 1]) if '--preview' in args else None; names = [a for a in args if a in MORE] or list(MORE)
    b = Body(); S = Surface(b); L = landmarks(S); A = More(S, L).build(names); print(f'horns and crests {time.time() - t0:.0f} s')
    if show:
        from preview import *; import pickle
        old = show / 'arm.pkl'; base = [q for q in pickle.load(open(old, 'rb'))['items'] if q['group'] == 'all'] if old.exists() else []
        for key in names:
            A2 = More(S, L); A2.items = base + [q for q in A.items if q['group'] in MORE[key]]; M = A2.merged(); own = sum(len(q['i']) for q in A.items if q['group'] in MORE[key]); print(key, own, 'triangles of its own')
            col = np.array([[.045, .010, .010], [.16, .13, .11], [.36, .15, .06], [.42, .11, .03], [.09, .055, .045], [.30, .12, .05], [.1, .02, .02], [.16, .055, .03]])[M['kind']]
            s = Scene().add(b.skin, b.I, b.normal, (.045, .010, .010), .42).add(b.B['base'][EYE], b.H.meshes[EYE]['indices'], None, (.7, .4, .1), .1).add(M['p'], M['i'], M['n'], col, .4)
            V = dict(side=((4.2, 1.9, .7), (0, 1.95, .7), 22), front=((0, 2.0, 4.6), (0, 2.1, .9), 20), three=((2.2, 2.3, 3.3), (0, 2.05, .8), 26), top=((1.6, 3.4, 2.4), (0, 2.2, .9), 24))
            save(show / f'more-{key}.jpg', np.concatenate([s.shot(*V[k], size=(700, 700)) for k in V], 1))
    else: export(b, A, names)
