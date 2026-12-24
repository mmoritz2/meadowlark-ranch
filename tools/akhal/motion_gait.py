"""One stride of a gait for the Akhal-Teke, made from when, where and how long each foot is on the ground.

On the ground a hoof goes back with the ground, flat, then rolls over its toe; the joints above are worked out from it,
the fetlock sinks under the load. In the air the leg folds as in the maker's own trot and gallop, bent so that it leaves
and meets the ground without a kink. The trunk rises, falls and rocks by what the legs push: the load of every leg is
added up and integrated twice. The tail is a chain that hangs from the croup in the wind."""
import numpy as np
from scipy.interpolate import CubicSpline
from motion_rig import Rig, Pose, Leg, FEET, Rx, Ry, Rz, ahead, rad, nearest, _turn

G = 9.81; PIVOT = .115; _ONE = np.eye(3)                       # he turns on the spot about the place where the rider sits
wrap = lambda w: np.asarray(w, float) % 1
ease = lambda x: (lambda t: t * t * (3 - 2 * t))(np.clip(x, 0, 1))
soft = lambda x: (lambda t: t ** 3 * (10 - 15 * t + 6 * t * t))(np.clip(x, 0, 1))


def loop(x, y):
    """a smooth curve through the given moments of the stride that comes back to its beginning"""
    x = np.asarray(x, float); y = np.asarray(y, float); o = np.argsort(x); x, y = x[o], y[o]; return CubicSpline(np.r_[x, x[0] + 1], np.concatenate([y, y[:1]]), bc_type='periodic')


# ---- how the maker's horse folds his legs in the air: turns of the five bones from lift-off (0) to touch-down (1)
SPANS = dict(trot=('Akhal Trot', 22, dict(FL=(9.2, 22.), FR=(20.2, 33.), HL=(20.2, 33.5), HR=(9.3, 22.5))), gallop=('Akhal Gallop', 15, dict(FL=(10.2, 21.9), FR=(8.4, 19.7), HL=(6.4, 16.7), HR=(5.3, 14.7))))


class Fold:
    def __init__(self, rig):
        g = rig.g; self.t = {}
        for kind, (clip, m, spans) in SPANS.items():
            c = g.clip(clip); end = max(v[0][-1] for v in c.values()); W = [g.world(g.pose(c, end * i / m)) for i in range(m)]; got = {}
            for f, (a, b) in spans.items():
                k = rig.chain[f][1:] if f[0] == 'F' else rig.chain[f]; q = []
                for n in k:
                    v = []
                    for w in W: R = w[n][:3, :3]; R = R / np.linalg.norm(R, axis=0) @ rig.R0[n].T; v.append(-np.degrees(np.arctan2(R[2, 1] - R[1, 2], R[1, 1] + R[2, 2])))
                    v = np.degrees(np.unwrap(np.radians(v))); z = np.fft.rfft(v); h = np.arange(len(z)); z *= np.exp(-(h / (5.5 if kind == 'trot' else 4.2)) ** 4); v = np.fft.irfft(z, m); q.append(v)
                q = np.array(q).T; s = CubicSpline(np.arange(m + 1), np.vstack([q, q[:1]]), bc_type='periodic'); u = np.linspace(0, 1, 41); got[f] = s(a + u * (b - a))
            for limb in 'FH': L, R = got[limb + 'L'], got[limb + 'R']; self.t[kind, limb] = (L + R) / 2

    def mix(self, limb, gallop, knee=1.):
        """turns at 41 moments of the swing; `knee` folds knee or hock more or less"""
        q = self.t['trot', limb] * (1 - gallop) + self.t['gallop', limb] * gallop; q = q.copy(); u = np.linspace(0, 1, 41)
        if knee != 1:
            if limb == 'F': fold = q[:, 1] - q[:, 2]; d = (knee - 1) * fold; q[:, 2] -= d; q[:, 3] -= d; q[:, 4] -= d
            else: d = (knee - 1) * (q[:, 1] - (q[0, 1] * (1 - u) + q[-1, 1] * u)); q[:, 1] += d; q[:, 3] += .6 * d; q[:, 4] += .6 * d
        return CubicSpline(u, np.c_[q, q[:, :2] * 0])            # and no lean and no turn about the long axis


def sole(l, S, q):
    """lowest place of the hoof of the leg l for these turns"""
    H = l.joints(S, q, q[5], q[6])[-1]; T = Ry(rad(q[6])) @ Rz(rad(q[5])) @ ahead(q[4]); return (H + (l.r.sole[l.f] - l.r.p0[l.hoof]) @ T.T)[:, 1].min()


def hill(u, high, low):
    """the smallest round hill that lifts a hoof clear of the ground over its swing"""
    need = high * ease(u / .16) * ease((1 - u) / .20) - np.array(low); need[(u < .05) | (u > .95)] = np.minimum(need[(u < .05) | (u > .95)], 0); top = np.maximum(need, 0); out = np.zeros_like(u)
    if top.max() > 0:
        for _ in range(60):
            k = np.argmax(top - out)
            if top[k] - out[k] < 5e-4: break
            w = np.minimum(u[k], 1 - u[k]) * .95; d = np.clip(1 - ((u - u[k]) / max(w, .08)) ** 2, 0, 1) ** 2; out = np.maximum(out, 0) + (top[k] - out[k]) * d
    s = CubicSpline(u, out, bc_type='clamped'); return lambda v: max(0., float(s(v)))


def raised(l, S, q, up):
    """the same leg with its hoof higher: knee or hock folds a little more"""
    if up < 1e-5: return q
    q = np.array(q, float); J3 = lambda q: l.joints(S, q, q[5], q[6])[-1]; goal = J3(q)[1:] + [up, 0]; M = np.array([[.5, 0, 0], [0, .9, 0], [0, 0, 1.5]]) if l.fore else np.array([[1., 0], [0, 1.], [1., 0]])
    for _ in range(6):
        H = J3(q)[1:]; e = goal - H
        if np.abs(e).max() < 1e-4: break
        J = np.array([(J3(q + np.r_[M[:, k], M[2, k] * .8, M[2, k] * .8, 0, 0] * .1)[1:] - H) / .1 for k in range(M.shape[1])]).T; d = J.T @ np.linalg.solve(J @ J.T + 1e-9 * np.eye(2), e); d = np.clip(d, -12, 12); a = M @ d; q = q + np.r_[a, a[2] * .8, a[2] * .8, 0, 0]
    return q


class Gait:
    """all moments are parts of the stride, 0 = the first hind foot comes down"""
    full = .990; high = dict(F=.030, H=.022)                       # how straight a leg may get; how high a hoof is at least carried
    seconds = .6; speed = 5.; spin = 0.; bank = 0.; like = None; down = dict(HL=0., FL=.25, HR=.5, FR=.75); stay = dict(F=.35, H=.35); land = dict(F=1.15, H=-.1)      # land: how far ahead the middle of the sole comes down
    wide = dict(F=.13, H=.12)                                 # how far from the middle he sets his feet
    gallop = dict(F=0., H=0.); knee = dict(F=1., H=1.)        # how he folds in the air: 0 as in the trot, 1 as in the gallop
    roll = dict(F=(.72, 46.), H=(.69, 46.)); sink = dict(F=14., H=13.); meet = dict(F=-9., H=-6.); buckle = dict(F=7.)       # heel off from, by how much; fetlock under load, at landing; knee at lift-off
    blade = 11.; walk = False; drop = .0; bounce = 1.; rock = .5; nose = 0.                                           # shoulder blade; trunk lower; rise and fall; rocking; nose-up of the trunk
    tuck = (0., 0., .1, 1)                                    # loins: middle, swing, when the croup is tucked most, times a stride
    neck = 57.; nod = (0., 0., 1); face = 42.; facenod = (0., 0., 1); sway = 0.; hips = 0.; twist = 0.; ears = 0.; dock = 8.; curl = 0.; look = 0.; weight = dict(F=.56, H=.44)

    def __init__(self, rig, fold=None, **k):
        for a, b in k.items(): setattr(self, a, b)
        self.r = rig; self.shift = dict.fromkeys(FEET, 0.); self.fold = fold or Fold(rig); self.legs = {f: Leg(rig, f) for f in FEET}; self.swing = {f: self.fold.mix(f[0], self.gallop[f[0]], self.knee[f[0]]) for f in FEET}; self.forces(); self.dress()

    # ---- the trunk
    def load(self, s, limb):
        s = np.asarray(s, float); on = (s >= 0) & (s <= 1); x = np.clip(s, 0, 1)
        if self.walk: q = np.sin(np.pi * x) ** .7 * (1 - .34 * np.exp(-((x - .5) / .17) ** 2)) * 1.12
        else: q = np.sin(np.pi * x ** .93) ** 1.1
        return np.where(on, q, 0)

    def forces(self, n=512):
        t = np.arange(n) / n; F = np.zeros(n); M = np.zeros(n); com = .17
        for f in FEET:
            l = f[0]; s = wrap(t - self.down[f]) / self.stay[l]; q = self.load(s, l) * (s <= 1); q *= self.weight[l] / 2 / max(q.mean(), 1e-9); z = self.land[l] - self.speed * self.seconds * self.stay[l] * np.clip(s, 0, 1); F += q; M += q * (z - com)
        w = 2 * np.pi * np.fft.rfftfreq(n, 1 / n) / self.seconds
        def twice(a, cut): z = np.fft.rfft(a - a.mean()); z[1:] /= -w[1:] ** 2; z[1:] *= np.exp(-(np.arange(1, len(z)) / cut) ** 4); z[0] = 0; return np.fft.irfft(z, n)
        self.lift = loop(t, G * twice(F, 9) * self.bounce); self.pitch = loop(t, np.degrees(G * twice(M, 6) / .55 ** 2) * self.rock)
        if self.walk:                                         # he vaults over legs that stay straight: withers and croup are highest while one leg stands upright
            hump = lambda limb, a: (lambda c: loop(t, a * (np.cos(4 * np.pi * (t - c)))))(self.down[limb + 'L'] + self.stay[limb] * .5); f, h = hump('F', .013), hump('H', .017); self.lift = loop(t, .45 * f(t) + .55 * h(t)); self.pitch = loop(t, np.degrees((f(t) - h(t)) / 1.1))

    def trunk(self, t):
        p = Pose(self.r); a = float(self.pitch(t)) + self.nose; m, A, c, n = self.tuck; b = m + A * np.cos(2 * np.pi * n * (t - c)); side = np.sin(2 * np.pi * (t - self.down['HL'] - self.stay['H'] / 2 + .25))       # side = 1 while the left hind foot carries him
        com = np.array([0, 1.16, .17]); R = Ry(rad(0)) @ Rx(-rad(a)); pel = self.r.i['pelvis']; lean = Rz(-rad(self.bank)); p.root = lean @ (R @ (self.r.p0[pel] - com) + com) - self.r.p0[pel] + [self.sway * side, float(self.lift(t)) - self.drop, 0]; R = lean @ R
        yaw = self.twist * np.cos(2 * np.pi * (t - self.down['HR'])) + self.curl; roll = self.hips * side                    # the hip of the foot that lands goes ahead; the hip that carries is high
        p.own[pel] = R @ Ry(rad(yaw)) @ Rz(rad(roll)) @ Rx(-rad(b)); p.own[self.r.i['spine_01']] = Rx(rad(b * .86)) @ Ry(rad(-yaw * 1.25)) @ Rz(rad(-roll * .8)); p.own[self.r.i['spine_02']] = Rx(rad(b * .08)) @ Ry(rad(-yaw * .35)) @ Rz(rad(-roll * .35)); p.own[self.r.i['spine_03']] = Rx(rad(b * .06)) @ Ry(rad(yaw * .3)); return p

    # ---- a leg
    def wave(self, f, t):
        """the shoulder blade: turned ahead most just before the foot comes down, back most as it leaves"""
        l = f[0]; w = wrap(t - self.down[f]); on = self.stay[l]; s = getattr(self, '_blade', None)
        if s is None: a, b = -.045, on - .015; self._blade = s = loop([a, (a * .5 + b * .5), b, (b + 1 + a) / 2], [1., .05, -1., -.02])
        return self.blade * float(s(w))

    def shoulder(self, p, f, t):
        l = self.legs[f]; w = float(wrap(t - self.down[f])) / self.stay['F']; q = float(self.load(w, 'F')) if w <= 1 else 0.; a = self.wave(f, t); k = l.k[0]; side = 1 if f[1] == 'L' else -1; p.own[k] = ahead(a); p.off[k] = np.array([-side * .00045 * a, -.00175 * a + .012 * q, -.0016 * a - .012 * q]); u = self.r.i['spine_03']
        return p, k

    def joint(self, p, f, t):
        """where shoulder or hip joint is; the trunk must be solved"""
        l = self.legs[f]; r = self.r
        if f[0] == 'H': k = l.k[0]; u = r.up[k]; return p.p[u] + p.D[u] @ (r.p0[k] - r.p0[u])
        k = l.k[0]; u = r.up[k]; at = p.p[u] + p.D[u] @ (r.p0[k] - r.p0[u] + p.off[k]); return at + p.D[u] @ p.own[k] @ (r.p0[l.root] - r.p0[k])

    def standing(self, S, f, s):
        """the leg on the ground at the moment s of its stance (0..1)"""
        l = self.legs[f]; b = f[0]; at, most = self.roll[b]; q = np.clip((s - at) / (1 - at), 0, 1); turned = most * q ** 1.75; z = self.land[b] + self.shift[f] - self.speed * self.seconds * self.stay[b] * s; x = self.wide[b] * (1 if f[1] == 'L' else -1); D = ahead(-turned); half = (self.r.toe[f] - self.r.heel[f])[2] / 2
        Y = _ONE
        if self.spin: a = -self.spin * self.seconds * self.stay[b] * (s - .5); Y = Ry(a); c = Y @ [x, 0, z - PIVOT]; x, z = c[0], c[2] + PIVOT; D = Y @ D
        toe = np.array([x, 0, z]) + Y @ [0, 0, half]; H = l.place(D, toe, toe=True); g = float(self.load(s, b)); m = self.meet[b]; pastern = m * (1 - ease(s / .30)) * 1. + self.sink[b] * g - turned * (.86 if b == 'F' else .80); bend = self.buckle['F'] * q ** 2 if b == 'F' else 0.
        yaw = np.degrees(a) if self.spin else 0.; turns, lean, over = l.reach(S, H, pastern, bend, yaw); return np.array([*turns, pastern, -turned, lean, yaw]), over

    def leg(self, p, f, t):
        """turns of the five bones, lean, how flat the hoof is held to the world (1 on the ground)"""
        b = f[0]; on = self.stay[b]; w = float(wrap(t - self.down[f]))
        if w <= on: q, over = self.standing(self.joint(p, f, t), f, w / on); self.over[f] = max(self.over.get(f, 0), over); return q, 1.
        u = (w - on) / (1 - on); (A, dA), (B, dB) = self.ends[f]; s = self.swing[f]; a0, b0 = s(0.), s(1.); da, db = s(0., 1), s(1., 1); e0, e1, d0, d1 = A - a0, B - b0, dA - da, dB - db; h = lambda u: (2 * u ** 3 - 3 * u * u + 1, u ** 3 - 2 * u * u + u, -2 * u ** 3 + 3 * u * u, u ** 3 - u * u); h0, h1, h2, h3 = h(u); q = s(u) + e0 * h0 + d0 * h1 + e1 * h2 + d1 * h3
        # the bend of the slopes stays near the ends
        k = .32; near = lambda v: v * (1 - np.clip(v / k, 0, 1)) ** 3 * (v < k); q = q - d0 * h1 - d1 * h3 + d0 * near(u) - d1 * near(1 - u)
        if f in self.lifts: q = self.raised(p, f, t, q, float(self.lifts[f](u)))
        return q, float(1 - ease(u / .12) * ease((1 - u) / .12))

    def clear(self, f):
        """how much higher than the maker's fold the hoof must be carried over the ground, along the swing"""
        b = f[0]; on = self.stay[b]; u = np.linspace(0, 1, 33); low = []
        for v in u: t = self.down[f] + on + v * (1 - on); p = self.body(t); S = self.joint(p, f, t); q = self.leg(p, f, t)[0] if 0 < v < 1 else self.ends[f][int(v)][0]; low.append(sole(self.legs[f], S, q))
        return hill(u, self.high[b], low)

    def raised(self, p, f, t, q, up): return raised(self.legs[f], self.joint(p, f, t), q, up)

    def meetings(self):
        """turns and their speed as each foot leaves and meets the ground"""
        self.ends = {}; self.over = {}; self.lifts = {}; e = .0025
        for f in FEET:
            on = self.stay[f[0]]; out = []
            for at, d in ((on, -1), (0., 1)):
                q = []
                for k in (0, 1, 2): w = at + d * e * k; t = self.down[f] + w; p = self.body(t); q.append(self.standing(self.joint(p, f, t), f, w / on)[0])
                v = d * (-1.5 * q[0] + 2 * q[1] - .5 * q[2]) / e; out.append((q[0], v * (1 - on)))
            self.ends[f] = out

    def at_leg(self, f, t):
        """turns of a leg at the moment t of the stride and how fast they change, per second"""
        e = .003; q = [self.leg(self.body(t + d), f, t + d)[0] for d in (-e, 0, e)]; return q[1], (q[2] - q[0]) / (2 * e * self.seconds)

    def body(self, t):
        p = self.trunk(t)
        for f in ('FL', 'FR'): self.shoulder(p, f, t)
        return p.solve()

    def drawn(self, f, s):
        """how much of its length the leg uses at the moment s of its stance"""
        l = self.legs[f]; t = self.down[f] + s * self.stay[f[0]]; S = self.joint(self.body(t), f, t); q, over = self.standing(S, f, s); j = l.joints(S, q, q[5], q[6]); a = np.linalg.norm((j[2] - S)[1:]); full = np.linalg.norm(l.up[1:]) + np.linalg.norm((l.r1 + l.m1)[1:]) if l.fore else np.linalg.norm((l.f1 + l.m1)[1:]) + np.linalg.norm(l.t1[1:]); return (a + over) / full

    def dress(self):
        """his left and right legs are not equally long: every foot is set a little more ahead or behind, and the trunk is
        carried low enough, that no leg is drawn quite straight"""
        if self.like: self.shift = dict(self.like.shift); self.drop = self.like.drop
        for _ in range(0 if self.like else 8):
            worst = 0
            for f in FEET:
                for _ in range(3):
                    a, b = self.drawn(f, 0.), max(self.drawn(f, v) for v in (self.roll[f[0]][0], (1 + self.roll[f[0]][0]) / 2, 1.))
                    if max(a, b) > self.full - .012: self.shift[f] = float(np.clip(self.shift[f] - (a - b) * .55, -.045, .045))
                worst = max(worst, a, b)
            if worst <= self.full: break
            self.drop += .004 + .35 * (worst - self.full)
        self.meetings(); self.lifts = {f: self.clear(f) for f in FEET}

    def at(self, t):
        p = self.trunk(t); self.carry(p, t)
        for f in ('FL', 'FR'): self.shoulder(p, f, t)
        p.solve()
        for f in FEET:
            q, flat = self.leg(p, f, t); l = self.legs[f]; l.lay(p, q, q[5], q[6], Ry(rad(q[6])) @ Rz(rad(q[5]) * (1 - flat)) @ ahead(q[4]))
        return p.solve()

    # ---- neck, head, ears
    def carry(self, p, t):
        A, c, n = self.nod; B, d, m = self.facenod; neck(p, self.neck + A * np.cos(2 * np.pi * n * (t - c)), self.face + B * np.cos(2 * np.pi * m * (t - d)), trunk=float(self.pitch(t)) + self.nose, yaw=self.look, roll=self.bank * .7)
        for s, k in (('L', 1), ('R', -1)): p.bend('ear_01.' + s, up=self.ears + 1.5 * np.cos(2 * np.pi * (2 * t - .1 * k)))


NECK = (('neck_01', 5 / 19, (1.30, .74)), ('neck_02', 8 / 19, (1.40, .80)), ('neck_03', 6 / 19, None)); HEAD = (('neck_04', 2 / 38), ('neck_05', 9 / 38), ('head', 27 / 38))
STAND = (61., 42.5)                                           # neck above level and face ahead of upright as he stands; see angles.py


LOW = (.60, .09, .02, .15, .14)                               # a neck that reaches for the ground bends all along, most at the withers


def neck(p, angle, face, trunk=0., yaw=0., roll=0., low=0., share=None):
    """sets the neck `angle` degrees above level and the face `face` degrees ahead of upright, whatever the trunk does"""
    LOW = share or globals()['LOW']; r = p.r; down = (STAND[0] - (angle - trunk)) / 1.0; out = face - STAND[1] - trunk + down * .985
    for (n, w, pivot), v in zip(NECK, LOW):
        a = -down * (w * (1 - low) + v * low); p.bend(n, up=a, left=yaw * w)
        if pivot: k = r.i[n]; R = Rx(-rad(a)); v = np.array([0, *pivot]) - r.p0[k]; p.shift(n, (v - R @ v) * (1 - low))
    for n, w in HEAD:
        v = dict(neck_04=(-LOW[3], 0.), neck_05=(-LOW[4], 0.), head=(0., 1.))[n]
        p.bend(n, up=out * w * (1 - low) + low * (down * v[0] + out * v[1]), left=yaw * .3 * w, roll=roll * w)
    return p


class Tail:
    """a chain on the croup: the dock holds itself as he carries it, the hair hangs and streams"""
    def __init__(self, rig):
        self.r = rig; self.k = [rig.i[f'tail_0{i}'] for i in range(1, 8)] + [rig.i[f'tail_hair_0{i}'] for i in range(1, 5)]; p = rig.p0; self.rest = np.array([p[b] - p[a] for a, b in zip(self.k, self.k[1:])] + [(p[self.k[-1]] - p[self.k[-2]]) * .9]); self.len = np.linalg.norm(self.rest, axis=1); self.dir0 = self.rest / self.len[:, None]

    def run(self, poses, seconds, speed, dock=8., rounds=7, sub=3, swish=None, calm=0., once=False, lift=None):
        """swings the chain along with the poses until every round is the same; gives a direction per bone and pose.
        Every bone follows its goal like a weight on a spring, the later in the chain the slower: that is what makes the wave."""
        n = len(poses); u = self.r.up[self.k[0]]; m = len(self.k); sub = max(sub, int(np.ceil(seconds / n * 70 / .4))); dt = seconds / n / sub; root = np.array([q.p[self.k[0]] for q in poses]) + (0 if lift is None else np.array(lift)); after = (lambda a: np.vstack([a[1:], a[-1:]])) if once else (lambda a: np.roll(a, -1, 0)); prior = (lambda a: np.vstack([a[:1], a[:-1]])) if once else (lambda a: np.roll(a, 1, 0)); D = np.array([q.D[u] for q in poses])
        push = (after(root) - 2 * root + prior(root)) / (seconds / n) ** 2
        if once: push[0] = push[-1] = 0
        push = (after(push) + push + prior(push)) / 3 * .55
        want = np.array([Rx(-rad(-dock * min(1, (b + 1) / 2.5))) @ d for b, d in enumerate(self.dir0)]); hold = np.array([1, .97, .93, .88, .82, .74, .62, .34, .18, .10, .06]); hold = hold + (1 - hold) * calm; quick = np.array([70, 58, 48, 40, 33, 27, 22, 15, 12, 10, 9.]); hang = np.array([0, -G, -1.55 * speed]); d = np.array([D[0] @ w for w in want]); V = np.zeros_like(d); out = np.zeros((n, m, 3)); unit = lambda a: a / np.linalg.norm(a, axis=-1, keepdims=True)
        # at rest to begin with
        for c in range(-1, rounds):
            for i in range(n):
                if c < 0 and once: i = 0
                for j in range(sub):
                    f = 0 if c < 0 and once else j / sub; k = min(i + 1, n - 1) if once else (i + 1) % n; R = D[i] * (1 - f) + D[k] * f; pull = unit(hang - (push[i] * (1 - f) + push[k] * f)); M = R; goal = np.zeros_like(d)
                    for b in range(m): w = want[b] if swish is None else swish((i + f) / n, b) @ want[b]; g = M @ w; goal[b] = hold[b] * g + (1 - hold[b]) * pull; M = nearest(g, d[b]) @ M
                    V += dt * (quick[:, None] ** 2 * (unit(goal) - d) - 1.15 * quick[:, None] * V); d = d + dt * V; q = unit(d); V -= (V * q).sum(1, keepdims=True) * q; d = q
                    if j == 0 and c == rounds - 1: out[i] = d
        return out

    def lay(self, poses, dirs):
        for p, d in zip(poses, dirs):
            u = self.r.up[self.k[0]]; M = p.D[u]
            for b, k in enumerate(self.k): M = nearest(M @ self.dir0[b], d[b]) @ M; p.free[k] = M
            p.solve()
        return poses


def stride(gait, frames=32, tail=None):
    """the poses of one stride, first and last not repeated"""
    poses = [gait.at(i / frames) for i in range(frames)]; tail = tail or Tail(gait.r); return tail.lay(poses, tail.run(poses, gait.seconds, gait.speed, gait.dock))
