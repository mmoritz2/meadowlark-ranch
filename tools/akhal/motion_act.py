"""Movements that happen once: the jump, grazing, rearing and small gestures. Written as moments in seconds for the trunk,
the neck and every foot. A foot that stands stays exactly where it is while the horse moves over it; a foot in the air
goes through a few poses of the leg, and leaves and meets the ground without a kink."""
import numpy as np
from scipy.interpolate import CubicSpline, CubicHermiteSpline, PchipInterpolator
from motion_rig import Pose, Leg, FEET, Rx, Ry, Rz, ahead, rad
from motion_gait import neck, Tail, Gait, ease, sole, hill, raised


class Track:
    """a value through given moments, eased; starts and ends at rest unless told how fast"""
    def __init__(self, *keys, seconds=None, blur=.05):
        t = np.array([k[0] for k in keys], float); v = np.array([k[1] for k in keys], float); self.a, self.b = t[0], t[-1]
        if len(t) == 1: self.f = lambda q: v[0]; return
        n = max(8, int((t[-1] - t[0]) * 240)); x = np.linspace(t[0], t[-1], n + 1); y = PchipInterpolator(t, v)(x); k = int(np.ceil(3 * blur * 240)); w = np.exp(-.5 * (np.arange(-k, k + 1) / (blur * 240)) ** 2); w /= w.sum(); pad = np.r_[2 * y[0] - y[k:0:-1], y, 2 * y[-1] - y[-2:-k - 2:-1]] if n > k else np.pad(y, k, 'edge'); z = np.convolve(pad, w, 'valid'); fade = np.clip(np.minimum(x - x[0], x[-1] - x) / (3 * blur), 0, 1); z = y * (1 - ease(fade)) + z * ease(fade); self.f = CubicSpline(x, z)
    def __call__(self, t): return float(self.f(np.clip(t, self.a, self.b)))


class Stand:
    """a time on the ground. z0: how far ahead (of where the foot stands at rest, or `sole`: of the horse) at the start;
    speed: how fast the ground goes back; off: seconds before leaving in which the heel rises; most: how far"""
    def __init__(self, a, b, z=0., speed=0., sole=None, off=.10, most=38., sink=0., meet=0., x=0., buckle=6., tip=None, bend=None): self.a, self.b, self.z, self.speed, self.sole, self.off, self.most, self.sink, self.meet, self.x, self.buckle, self.tip, self.bend = a, b, z, speed, sole, off, most, sink, meet, x, buckle, tip, bend


class Act:
    """subclassed by filling in the tracks; `legs[f]` = list of Stand and of (second, turns) in order of time"""
    seconds = 4.; frames = 60; dock = 0.; speed = 0.; calm = .9; swish = None; pivot = (1.16, .17); base = (0, 0); share = None

    def __init__(self, rig, tail=None, **k):
        self.r = rig; self.leg = {f: Leg(rig, f) for f in FEET}; none = Track((0, 0)); self.up = self.ahead = self.side = self.pitch = self.roll = self.yaw = self.tuck = self.hip = self.sling = self.long = self.low = self.look = self.tilt = self.breath = self.stoop = self.crest = none; self.neck = Track((0, 61.)); self.face = Track((0, 42.5)); self.ears = {'L': none, 'R': none}; self.earturn = {'L': none, 'R': none}; self.blade = {}; self.legs = {f: [Stand(-9, 99)] for f in FEET}; self.extra = {}
        for a, b in k.items(): setattr(self, a, b)
        self.tail = tail or Tail(rig); self.over = {}; self.make()

    def make(self): pass

    def prepare(self):
        """turns the poses of each leg into curves between the times on the ground"""
        self.fly = {}; e = .004
        for f in FEET:
            run = []; before = None
            for q in self.legs[f] + [None]:
                if isinstance(q, Stand) or q is None:
                    if run or (before is not None and q is not None):
                        t = [k[0] for k in run]; v = [np.r_[np.asarray(k[1], float), np.zeros(7 - len(k[1]))] for k in run]; sa = sb = None
                        if before is not None: s, g = self.edge(f, before, before.b, -e); t.insert(0, before.b); v.insert(0, s); sa = g
                        if q is not None: s, g = self.edge(f, q, q.a, e); t.append(q.a); v.append(s); sb = g
                        if len(run) and len(run[0]) > 2: sa = np.r_[np.asarray(run[0][2], float), np.zeros(7 - len(run[0][2]))]
                        if len(run) and len(run[-1]) > 2 and q is None: sb = np.r_[np.asarray(run[-1][2], float), np.zeros(7 - len(run[-1][2]))]
                        v = np.array(v); t = np.array(t); m = np.gradient(v, t, axis=0) if len(t) > 2 else np.zeros_like(v)
                        # slopes: none at a turning point, at the ends those of the leg on the ground
                        for i in range(1, len(t) - 1): d0, d1 = (v[i] - v[i - 1]) / (t[i] - t[i - 1]), (v[i + 1] - v[i]) / (t[i + 1] - t[i]); m[i] = np.where(d0 * d1 <= 0, 0, .5 * (d0 + d1)); m[i] = np.sign(m[i]) * np.minimum(np.abs(m[i]), 2.2 * np.minimum(np.abs(d0), np.abs(d1)))
                        m[0] = sa if sa is not None else 0; m[-1] = sb if sb is not None else 0; c = CubicHermiteSpline(t, v, m); u = np.linspace(0, 1, 33); low = []
                        for w in t[0] + u * (t[-1] - t[0]): S = self.joint(self.trunk(w), f); low.append(sole(self.leg[f], S, c(w)) + self.mount(w))
                        self.fly.setdefault(f, []).append((t[0], t[-1], c, hill(u, .03, low)))
                    run = []; before = q
                else: run.append(q)

    def edge(self, f, s, t, d): a = self.ground(f, s, t); b = self.ground(f, s, t + d); return a, (b - a) / d

    def trunk(self, t):
        p = Pose(self.r); a = self.pitch(t); com = np.array([0, *self.pivot]); R = Ry(rad(self.yaw(t))) @ Rz(rad(self.roll(t))) @ Rx(-rad(a)); pel = self.r.i['pelvis']; b = self.tuck(t); p.root = R @ (self.r.p0[pel] - com) + com - self.r.p0[pel] + [self.side(t), self.up(t), self.ahead(t)]; h = self.hip(t); p.own[pel] = R @ Rz(rad(h)) @ Rx(-rad(b)); p.own[self.r.i['spine_01']] = Rx(rad(b * .80)) @ Rz(rad(-h * .75)); o = self.stoop(t); p.own[self.r.i['spine_02']] = Rx(rad(b * .10 + o * .4)) @ Rz(rad(-h * .25)); p.own[self.r.i['spine_03']] = Rx(rad(b * .10 + o * .6))
        p.shift('belly', (0, -.006 * self.breath(t), 0))
        for f in ('FL', 'FR'):
            a = self.blade[f](t) if f in self.blade else 0.; side = 1 if f[1] == 'L' else -1; k = self.leg[f].k[0]; p.own[k] = ahead(a); p.off[k] = np.array([-side * .00045 * a, -.00175 * a + self.sling(t), -.0016 * a])
        return p.solve()

    def joint(self, p, f):
        l = self.leg[f]; r = self.r; k = l.k[0]; u = r.up[k]
        if f[0] == 'H': return p.p[u] + p.D[u] @ (r.p0[k] - r.p0[u])
        return p.p[l.root]

    def ground(self, f, s, t):
        p = self.trunk(t); S = self.joint(p, f); l = self.leg[f]; r = self.r; q = np.clip((t - (s.b - s.off)) / s.off, 0, 1); turned = s.most * q ** 1.75; half = (r.toe[f] - r.heel[f])[2] / 2; mid = (r.toe[f] + r.heel[f]) / 2; gone = s.speed * (t - s.a); c = np.array([mid[0] + s.x, 0, (mid[2] + s.z if s.sole is None else s.sole) - gone])
        if s.tip is not None: turned = s.tip(t)
        D = ahead(-turned); H = l.place(D, c + [0, 0, half], toe=True); w = np.clip((t - s.a) / max(s.b - s.a, 1e-6), 0, 1); g = np.sin(np.pi * w) ** 1.1 if s.sink else 0.; pastern = s.meet * (1 - ease(w / .3)) + s.sink * g - turned * (.86 if l.fore else .80); turns, lean, over = l.reach(S, H, pastern, s.bend(t) if s.bend else s.buckle * q ** 2 if l.fore else 0.); self.over[f] = max(self.over.get(f, (0, 0)), (round(over * 1000), round(t, 2))); return np.array([*turns, pastern, -turned, lean, 0.])

    def at(self, t):
        p = self.trunk(t); neck(p, self.neck(t), self.face(t), trunk=self.pitch(t) - self.stoop(t), yaw=self.look(t) - self.yaw(t), roll=self.tilt(t), low=self.low(t), share=self.share)
        if (g := self.crest(t)): p.shift('neck_01', (0, g, -g * .2))
        if (g := self.long(t)):                                # a neck reaching for the grass grows longer
            for n, w in (('neck_01', .30), ('neck_02', .25), ('neck_03', .25), ('neck_04', .20)): b = self.r.i[n]; c = self.r.i[dict(neck_01='neck_02', neck_02='neck_03', neck_03='neck_04', neck_04='neck_05')[n]]; d = self.r.p0[c] - self.r.p0[b]; p.shift(n, d / np.linalg.norm(d) * g * w)
        for s in 'LR': p.bend('ear_01.' + s, up=self.ears[s](t), left=self.earturn[s](t))
        for n, f in self.extra.items(): f(p, t)
        p.solve()
        for f in FEET:
            s = next((q for q in self.legs[f] if isinstance(q, Stand) and q.a <= t <= q.b), None)
            if s is not None: q = self.ground(f, s, t); flat = 1.
            else: a, b, c, up = next(k for k in self.fly[f] if k[0] - 1e-9 <= t <= k[1] + 1e-9); q = raised(self.leg[f], self.joint(p, f), c(t), up((t - a) / (b - a))); flat = 0.
            self.leg[f].lay(p, q, q[5], q[6], Rz(rad(q[5]) * (1 - flat)) @ ahead(q[4]))
        return p.solve()

    def poses(self, loop=False):
        self.prepare(); n = self.frames; ps = [self.at(self.seconds * i / n) for i in range(n + (0 if loop else 1))]; lift = [np.array([0, self.mount(self.seconds * i / n), 0]) for i in range(len(ps))]
        return self.tail.lay(ps, self.tail.run(ps, self.seconds * len(ps) / n, self.speed, self.dock, rounds=3 if loop else 1, swish=self.swish, calm=self.calm, once=not loop, lift=lift))

    def mount(self, t): return 0.                             # how high the game itself carries him at that moment


LIFT = lambda t: .78 * np.sin(np.pi * np.clip((t - .24) / (.86 - .24), 0, 1)) ** 1.3


class Jump(Act):
    """he lands with both hind feet close together, pushes off, folds his forelegs, rounds his back and stretches his neck over
    the top, comes down on the forelegs one after the other and is back in the canter as the hind feet reach the ground"""
    seconds = 1.1; frames = 33; speed = 6.; dock = 14.; calm = 0.; lead = 'L'
    mount = staticmethod(LIFT)

    def make(self):
        c = self.canter; T = c.seconds; pa = 1 - .05 / T; v = self.speed; A = 'F' + self.lead; B = 'F' + ('R' if self.lead == 'L' else 'L'); hA = 'H' + B[1]; hB = 'H' + A[1]       # A: leading foreleg, B: the other
        g = lambda f, ph: c.at_leg(f, ph)
        self.pitch = Track((0, float(c.pitch(pa)) + 2), (.10, 9), (.235, 23), (.36, 17), (.54, 0), (.70, -12), (.84, -17), (.95, -10), (1.05, 0), (1.1, float(c.pitch(0))), blur=.03)
        y = float(c.lift(0)) - c.drop; self.up = Track((0, float(c.lift(pa)) - c.drop), (.09, -.055), (.235, .115), (.40, .06), (.62, .04), (.855, .10), (.96, -.045), (1.04, -.05), (1.1, y), blur=.022); self.ahead = Track((0, 0), (.235, .04), (.55, 0), (1.1, 0))
        k = lambda ph: c.tuck[0] + c.tuck[1] * np.cos(2 * np.pi * (ph - c.tuck[2])); self.tuck = Track((0, k(pa)), (.09, 9), (.25, -9), (.52, 5), (.74, -3), (.95, -4), (1.1, k(0)))
        self.neck = Track((0, 50), (.12, 56), (.25, 53), (.40, 36), (.55, 27), (.72, 33), (.88, 47), (1.0, 50), (1.1, 49)); self.face = Track((0, 43), (.25, 45), (.42, 52), (.57, 53), (.80, 46), (1.1, 43)); self.ears = {s: Track((0, 2), (.4, -4), (.8, 6), (1.1, 6)) for s in 'LR'}
        self.blade = {f: Track((0, c.wave(f, pa)), (.24, 12), (.55, 15), (.80, 13), (.98 if f == B else 1.05, -10), (1.1, c.wave(f, 0)), blur=.03) for f in ('FL', 'FR')}
        self.prepare_body = True; up = lambda f, i: (lambda a: a)([[.13, [22, 62, -30, -78, -92]], [.23, [31, 86, -36, -100, -120]], [.40, [40, 92, -58, -122, -148]], [.56, [33, 80, -50, -108, -132]], [.71, [24, 64, 16, -8, -26]], [.80, [16, 46, 44, 6, 2]]][i])
        for f in (A, B):
            a = .915 if f == A else .855; b = a + min(.14, .84 / v); s = g(f, pa); lag = .012 if f == A else -.012
            self.legs[f] = [(0., *s)] + [(q[0] + lag, np.array(q[1]) + ([3, 4, 5, 4, 0] if f == A else [0] * 5)) for q in (up(f, i) for i in range(6))] + [Stand(a, b, sole=1.40 if f == A else 1.27, speed=v, off=.045, most=44, sink=22, meet=-9, buckle=8), (1.1, *g(f, c.down[f] + c.stay['F'] + (1.1 - b) / T))]
        for f in (hA, hB):
            b = .228 if f == hA else .240; a = b - min(.183, 1.10 / v); s = g(f, pa if f == hA else c.down[hB] - (.058 / T))
            self.legs[f] = [(0., s[0], s[1])] + [Stand(a, b, sole=.02 if f == hA else .05, speed=v, off=.055, most=48, sink=16, meet=-5)] + [(.33, [-18, -48, -20, -62, -70]), (.48, [-10, -66, -14, -84, -98]), (.64, [0, -66, -4, -72, -84]), (.80, [14, -46, 12, -34, -40]), (.96, [27, -14, 26, 2, -2])] + [(1.1, *g(f, 0.))]


class Graze(Act):
    """he looks at the grass, steps one forefoot ahead, lowers his head, tears and chews, looks up again"""
    seconds = 7.2; frames = 86; share = (.46, .16, .09, .15, .14); swish = staticmethod(lambda t, b: Rz(rad((1.5 + 1.6 * b) * np.sin(2 * np.pi * (3 * t - .06 * b)) * np.sin(np.pi * t) ** 2)))

    def make(self):
        T = self.seconds; self.neck = Track((0, 61), (.35, 57), (1.75, -102.5), (2.3, -115.5), (3.0, -111.5), (3.7, -115.5), (4.5, -112.5), (5.2, -115.5), (5.5, -104.5), (6.75, 58), (T, 61), blur=.12); self.low = Track((0, 0), (.4, 0), (1.5, 1), (5.7, 1), (6.6, 0), (T, 0), blur=.12); self.sling = Track((0, 0), (.6, 0), (1.8, 0.085), (5.3, 0.085), (6.8, 0), (T, 0), blur=.15); self.long = Track((0, 0), (.5, 0), (1.9, .10), (5.3, .10), (6.5, 0), (T, 0), blur=.12); self.face = Track((0, 42.5), (.5, 38), (1.75, 24), (2.4, 20), (3.0, 27), (3.7, 19), (4.4, 26), (5.2, 20), (6.6, 40), (T, 42.5), blur=.12)
        self.pitch = Track((0, 0), (.6, .6), (1.8, -2.8), (5.3, -2.8), (6.8, 0), (T, 0), blur=.15); self.up = Track((0, 0), (.6, -.004), (1.8, 0.014), (5.3, 0.014), (6.9, 0), (T, 0), blur=.15); self.ahead = Track((0, 0), (.6, -.025), (1.8, .035), (5.3, .03), (6.5, -.01), (T, 0), blur=.15); self.side = Track((0, 0), (.5, .025), (1.5, .012), (5.4, .012), (6.0, .025), (T, 0), blur=.12)
        self.look = Track((0, 0), (1.8, 0), (2.7, 9), (3.6, 5), (4.6, -7), (5.3, -3), (6.6, 0), (T, 0), blur=.15); self.breath = Track(*[(i * T / 8, (1. if i % 2 else 0)) for i in range(9)], blur=.2); self.ears = {'L': Track((0, 0), (1.6, 14), (2.9, 6), (3.3, 16), (5.2, 10), (6.4, 0), (T, 0)), 'R': Track((0, 0), (1.6, 12), (3.8, 14), (4.1, 4), (5.2, 12), (6.4, 0), (T, 0))}
        # Back and rib cage bend with the neck: withers and neck make one line, without a hump.
        self.stoop = Track((0, 0), (.6, -.6), (1.8, 17), (5.3, 17), (6.8, 0), (T, 0), blur=.15); self.crest = Track((0, 0), (.6, 0), (1.8, 0.045), (5.3, 0.045), (6.7, 0), (T, 0), blur=.15)
        d = .17; k = [6, 24, 2, -10, -14]; self.blade = {'FR': Track((0, 0), (.55, -1), (1.15, 4), (5.75, 4), (6.35, -1), (T, 0), blur=.1), 'FL': Track((0, 0), (1.6, -2), (5.3, -2), (6.9, 0), (T, 0), blur=.1)}
        self.legs['FR'] = [Stand(-9, .62, off=.16, most=22), (.84, [6, 28, -10, -44, -56]), Stand(1.24, 5.70, z=.24, off=.16, most=14), (5.94, [6, 28, -12, -44, -56]), Stand(6.4, 99)]


class Rear(Act):
    """he sinks on his hind legs, rises, paws the air once with one foreleg after the other and comes down softly"""
    seconds = 3.8; frames = 57; dock = -6.; calm = .5; pivot = (1.24, -.49); out = Track((0, 0), (.45, 8), (1.1, 52), (1.65, 74), (2.15, 70), (2.7, 34), (3.1, 6), (3.8, 0), blur=.10)
    swish = staticmethod(lambda t, b: Rx(rad(Rear.out(3.8 * t) * min(1, (b + 1) / 3))))    # the tail swings out behind the hocks

    def make(self):
        T = self.seconds; self.pitch = Track((0, 0), (.32, -2.5), (.62, 5), (1.15, 38), (1.65, 47), (2.05, 45), (2.45, 33), (2.92, 3), (3.12, -3), (3.42, .5), (T, 0), blur=.06); self.up = Track((0, 0), (.36, -.055), (.8, -.075), (1.5, -.055), (2.2, -.07), (2.8, -.05), (3.12, -.045), (3.5, -.004), (T, 0), blur=.07); self.ahead = Track((0, 0), (.36, -.05), (1.2, -.10), (2.2, -.10), (2.9, -.02), (T, 0), blur=.08); self.tuck = Track((0, 0), (.4, 5), (1.1, -4), (2.1, -2), (2.7, 6), (3.2, 2), (T, 0), blur=.08)
        self.neck = Track((0, 61), (.35, 56), (.9, 74), (1.6, 82), (2.2, 76), (2.75, 60), (3.15, 54), (T, 61), blur=.08); self.face = Track((0, 42.5), (.35, 38), (1.2, 44), (1.7, 40), (2.3, 40), (3.1, 42), (T, 42.5), blur=.08); self.ears = {s: Track((0, 0), (.5, 14), (2.4, 14), (3.3, 0), (T, 0)) for s in 'LR'}
        self.blade = {'FL': Track((0, 0), (.6, -5), (1.1, 8), (2.4, 9), (2.95, 6), (3.3, -1), (T, 0), blur=.06), 'FR': Track((0, 0), (.55, -5), (1.0, 9), (2.4, 8), (2.95, 6), (3.3, -1), (T, 0), blur=.06)}
        self.legs['FL'] = [Stand(-9, .66, off=.16, most=34), (.98, [30, 66, -28, -80, -96]), (1.35, [46, 96, 2, -52, -66]), (1.72, [52, 104, 30, -22, -40]), (2.05, [44, 92, -14, -70, -86]), (2.45, [30, 70, 4, -34, -46]), (2.78, [8, 26, 18, -4, -10]), Stand(2.98, 99)]
        self.legs['FR'] = [Stand(-9, .60, off=.16, most=34), (.92, [32, 72, -20, -72, -88]), (1.30, [48, 102, 26, -26, -44]), (1.62, [46, 96, -10, -66, -82]), (2.02, [50, 100, 22, -28, -46]), (2.40, [30, 70, 0, -40, -52]), (2.76, [10, 30, 16, -8, -14]), Stand(3.03, 99)]


class Look(Act):
    """an unhurried look to either side"""
    seconds = 5.4; frames = 54

    def make(self):
        T = self.seconds; self.look = Track((0, 0), (1.2, 34), (1.95, 36), (3.35, -30), (4.05, -32), (T, 0), blur=.14); self.neck = Track((0, 61), (1.2, 63.5), (2.6, 61), (3.6, 63), (T, 61), blur=.14); self.face = Track((0, 42.5), (1.3, 45), (2.6, 41), (3.6, 45), (T, 42.5), blur=.14); self.tilt = Track((0, 0), (1.3, -3), (3.6, 3), (T, 0), blur=.14)
        self.side = Track((0, 0), (1.5, -.012), (3.6, .012), (T, 0), blur=.2); self.ears = {s: Track((0, 0), (1.1, -7), (2.1, -6), (3.3, -7), (T, 0)) for s in 'LR'}; self.breath = Track((0, 0), (1.3, 1), (2.7, 0), (4.0, 1), (T, 0), blur=.2)


class Nuzzle(Act):
    """a soft reach to the side and down, a little rub, and back"""
    seconds = 3.2; frames = 40

    def make(self):
        T = self.seconds; self.neck = Track((0, 61), (.95, 38), (1.3, 40), (1.6, 37), (1.9, 40), (2.2, 39), (T, 61), blur=.08); self.face = Track((0, 42.5), (.95, 34), (1.3, 42), (1.6, 32), (1.9, 41), (2.2, 36), (T, 42.5), blur=.07); self.look = Track((0, 0), (.95, 17), (1.3, 21), (1.6, 15), (1.9, 20), (2.3, 13), (T, 0), blur=.08); self.tilt = Track((0, 0), (.9, 5), (1.5, 8), (2.2, 5), (T, 0), blur=.1); self.ahead = Track((0, 0), (1, .02), (2.2, .02), (T, 0), blur=.15); self.pitch = Track((0, 0), (1, -1), (2.2, -1), (T, 0), blur=.15); self.ears = {s: Track((0, 0), (.8, -5), (1.6, 6), (2.2, -4), (T, 0)) for s in 'LR'}


class Toss(Act):
    """he throws up his head twice"""
    seconds = 2.4; frames = 36

    def make(self):
        T = self.seconds; self.neck = Track((0, 61), (.28, 54), (.62, 73), (.95, 57), (1.25, 70), (1.65, 59), (T, 61), blur=.05); self.face = Track((0, 42.5), (.28, 30), (.62, 66), (.95, 32), (1.25, 58), (1.65, 39), (T, 42.5), blur=.05); self.look = Track((0, 0), (.6, 6), (1.2, -5), (T, 0), blur=.08); self.tilt = Track((0, 0), (.6, -5), (1.2, 5), (T, 0), blur=.08); self.pitch = Track((0, 0), (.35, -.8), (.7, 1.2), (1.3, .8), (T, 0), blur=.08); self.ahead = Track((0, 0), (.35, .01), (.7, -.02), (T, 0), blur=.1); self.ears = {s: Track((0, 0), (.4, 16), (1.4, 14), (T, 0)) for s in 'LR'}


class Paw(Act):
    """two scrapes with the left forefoot"""
    seconds = 4.6; frames = 69

    def make(self):
        T = self.seconds; self.neck = Track((0, 61), (.7, 46), (2.0, 41), (3.4, 44), (T, 61), blur=.12); self.face = Track((0, 42.5), (.7, 34), (2.0, 28), (3.4, 33), (T, 42.5), blur=.12); self.side = Track((0, 0), (.45, -.045), (3.7, -.045), (T, 0), blur=.12); self.roll = Track((0, 0), (.45, 1.2), (3.7, 1.2), (T, 0), blur=.12); self.pitch = Track((0, 0), (.5, .8), (3.7, .8), (T, 0), blur=.1); self.ahead = Track((0, 0), (.5, -.02), (3.7, -.02), (T, 0), blur=.12); self.ears = {s: Track((0, 0), (.6, -6), (3.6, -4), (T, 0)) for s in 'LR'}
        self.blade = {'FL': Track((0, 0), (.62, -3), (1.02, 10), (1.60, -9), (2.02, 0), (2.36, 10), (2.95, -9), (3.4, 2), (T, 0), blur=.06)}; up = [16, 52, -18, -66, -84]
        self.legs['FL'] = [Stand(-9, .60, off=.14, most=26), (.84, up), (1.04, [20, 48, 22, -14, -24]), Stand(1.20, 1.66, z=.24, speed=.95, off=.14, most=40), (1.94, up), (2.22, [21, 50, 24, -12, -22]), Stand(2.44, 2.92, z=.25, speed=.95, off=.14, most=40), (3.20, up), (3.48, [6, 18, 4, -10, -14]), Stand(3.72, 99)]


class Bow(Act):
    """a curtsy: one foreleg stretched ahead, the other one standing bent under his chest, the neck round, the nose to the chest"""
    seconds = 4.4; frames = 62

    def make(self):
        T = self.seconds; low, up = 2.05, 2.85; self.pitch = Track((0, 0), (.9, 0), (low, -12.5), (up, -12.5), (3.65, 0), (T, 0), blur=.10); self.up = Track((0, 0), (.9, -.01), (low, -.125), (up, -.125), (3.65, -.01), (T, 0), blur=.10); self.ahead = Track((0, 0), (.5, -.035), (1.0, -.03), (low, -.075), (up, -.075), (3.65, -.03), (4.1, -.02), (T, 0), blur=.10); self.sling = Track((0, 0), (.9, 0), (low, .03), (up, .03), (3.65, 0), (T, 0), blur=.1)
        self.neck = Track((0, 61), (.8, 57), (low, 30), (up, 31), (3.7, 58), (T, 61), blur=.12); self.face = Track((0, 42.5), (.8, 36), (low, -24), (up, -22), (3.7, 38), (T, 42.5), blur=.12); self.side = Track((0, 0), (.4, -.03), (.85, .02), (low, .015), (up, .015), (3.6, .02), (3.95, -.03), (T, 0), blur=.08); self.ears = {s: Track((0, 0), (1.5, 22), (3.2, 22), (T, 0), blur=.1) for s in 'LR'}
        self.blade = {'FL': Track((0, 0), (.4, -3), (.8, 9), (low, 13), (up, 13), (3.6, 9), (4.1, -1), (T, 0), blur=.08), 'FR': Track((0, 0), (.9, -2), (1.3, -5), (low, -8), (up, -8), (3.5, -4), (T, 0), blur=.08)}
        tip = Track((1.18, 14), (low, 10), (up, 10), (3.36, 14), blur=.08); bend = Track((1.18, 10), (low, 62), (up, 62), (3.36, 10), blur=.08)
        self.legs['FL'] = [Stand(-9, .36, off=.14, most=26), (.56, [16, 44, -10, -44, -56]), Stand(.84, 3.70, z=.40, off=.14, most=22), (3.88, [10, 36, -14, -50, -62]), Stand(4.10, 99)]
        self.legs['FR'] = [Stand(-9, .92, off=.14, most=26), (1.05, [0, 14, -18, -40, -50]), Stand(1.18, 3.36, z=-.07, tip=tip, bend=bend), (3.50, [2, 20, -14, -40, -50]), Stand(3.66, 99)]


class Kick(Act):
    """up with the croup and out with both hind legs, for fun"""
    seconds = 2.9; frames = 44; dock = 10.; calm = .35; pivot = (1.05, .48)

    def make(self):
        T = self.seconds; self.pitch = Track((0, 0), (.34, 1.5), (.60, -9), (.88, -25), (1.08, -23), (1.36, -5), (1.55, 1), (1.9, 0), (T, 0), blur=.045); self.up = Track((0, 0), (.36, -.05), (.62, -.02), (.9, -.03), (1.36, -.045), (1.55, -.05), (1.95, 0), (T, 0), blur=.05); self.ahead = Track((0, 0), (.36, -.02), (.7, .03), (1.0, .04), (1.5, .01), (2.0, 0), (T, 0), blur=.06); self.tuck = Track((0, 0), (.36, 6), (.62, 4), (.9, -7), (1.3, 4), (1.6, 3), (2.0, 0), (T, 0), blur=.05); self.sling = Track((0, 0), (.4, 0), (.8, .03), (1.2, .02), (1.7, 0), (T, 0), blur=.06)
        self.neck = Track((0, 61), (.35, 54), (.62, 36), (.92, 18), (1.15, 26), (1.6, 56), (2.0, 63), (T, 61), blur=.06); self.face = Track((0, 42.5), (.35, 34), (.9, 20), (1.2, 26), (1.7, 42), (T, 42.5), blur=.06); self.ears = {s: Track((0, 0), (.32, 88), (1.45, 94), (2.05, 10), (T, 0), blur=.06) for s in 'LR'}; self.blade = {f: Track((0, 0), (.5, -2), (.9, -5), (1.3, -2), (1.8, 0), (T, 0), blur=.06) for f in ('FL', 'FR')}
        for f, d in (('HL', 0.), ('HR', .03)): self.legs[f] = [Stand(-9, .60 + d, off=.12, most=44), (.74 + d, [8, -58, 6, -62, -80]), (.90 + d, [-46, -46, -40, -66, -78]), (1.0 + d, [-54, -30, -50, -72, -84]), (1.16 + d, [-20, -52, -20, -60, -72]), (1.30 + d, [2, -32, 2, -30, -38]), Stand(1.44 + d, 99)]


ACTS = dict(bow=Bow, kick=Kick, graze=Graze, rear=Rear, look=Look, nuzzle=Nuzzle, toss=Toss, paw=Paw)
