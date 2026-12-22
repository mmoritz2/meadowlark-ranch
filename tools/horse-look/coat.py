"""Coat colour painted on the skin itself: every value is a function of where on the resting
horse a point lies, so there are no seams and nothing is borrowed from a source picture."""
import numpy as np
from scipy.ndimage import map_coordinates
from scipy.spatial import cKDTree
from horse_source import smooth, unit


def srgb(h): return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float) / 255
def lin(c): c = np.asarray(c, float); return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def enc(c): c = np.clip(c, 0, 1); return np.where(c <= .0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - .055)
def tone(h): return lin(srgb(h))


class Noise:
    def __init__(self, seed): self.v = np.random.default_rng(seed).random((64, 64, 64)).astype(np.float32)
    def __call__(self, p, cell, octaves=1):
        """Smooth noise about zero, one unit wide; `cell` in metres."""
        out, amp, full = 0, 1, 0
        for o in range(octaves):
            out = out + amp * (map_coordinates(self.v, (p / cell * 2 ** o + 17.3 * o).T, order=1, mode='grid-wrap') - .5); full += amp; amp *= .5
        return out / full * 2


def mix(a, b, t): return a + (b - a) * np.asarray(t)[:, None]


def scatter(points, gap, seed):
    """An even, natural spacing of centres over the skin."""
    rng = np.random.default_rng(seed); order = rng.permutation(len(points)); tree = cKDTree(points); free = np.ones(len(points), bool); keep = []
    for i in order:
        if not free[i]: continue
        keep.append(i); free[tree.query_ball_point(points[i], gap(points[i]) if callable(gap) else gap)] = False
    return points[keep]


class Skin:
    """Named areas of a horse, as soft masks."""
    def __init__(self, r, n, field, joints, part):
        x, y, z = r.T; self.r, self.n, self.x, self.y, self.z, self.part = r, n, np.abs(x), y, z, part; self.noise = Noise(4); N = self.noise
        f = (r - field.head0) @ field.face0.T; self.along, self.out = f[:, 0], f[:, 2]; self.across = np.abs(f[:, 1]); head = z > .95
        self.eye = np.minimum(*[np.linalg.norm(r - joints[b], axis=1) for b in ('eye_l_059', 'eye_r_063')])
        ripple = N(r, .05, 3); self.ripple = ripple
        self.inside = part > 0
        self.muzzle = smooth(.36, .50, self.along + .012 * ripple) * head
        self.nostril = np.minimum(*[np.linalg.norm(r - joints[b], axis=1) for b in ('outernostril_l_079', 'outernostril_r_083')])
        self.lids = (1 - smooth(.016, .040, self.eye)) * head
        self.socket = (1 - smooth(.035, .085, self.eye)) * head
        ear = np.minimum(*[np.linalg.norm(r - (joints[b] + np.array([0, .07, .02])), axis=1) for b in ('ear_01_l_051', 'ear_01_r_055')]); self.ear = (1 - smooth(.06, .10, ear)) * (y > 2.05)
        self.head = smooth(.98, 1.08, z) * smooth(1.55, 1.62, y)
        fore = z > 0
        self.knee = np.where(fore, .57, .64)                      # knee and hock height
        self.leg = 1 - smooth(-.16, .40, y - self.knee + .09 * ripple + .10 * N(r, .16, 2) - np.where(fore, .02, .0))
        self.pastern = 1 - smooth(.13, .24, y + .015 * ripple)
        near = np.stack([np.hypot(x - np.interp(y, L[:, 1], L[:, 0]), z - np.interp(y, L[:, 1], L[:, 2])) for L in field.limbs.values()], 1).argmin(1); limbs = list(field.limbs.values())
        toe = z - np.array([L[np.abs(L[:, 1] - .05).argmin(), 2] for L in limbs])[near]; self.crown = .092 - .22 * np.clip(toe + .02, -.08, .10); self.hoof = 1 - smooth(-.004, .004, y - self.crown)
        self.back = smooth(.55, .95, n[:, 1]) * smooth(1.45, 1.62, y) * (1 - smooth(.72, 1.02, z))
        self.belly = (1 - smooth(-.75, -.05, n[:, 1])) * smooth(.95, 1.05, y) * (1 - smooth(.55, .92, z))
        self.trunk = smooth(.98, 1.18, y) * (1 - smooth(.55, .85, z)) * (1 - self.head)
        self.quarter = smooth(.35, .60, -z) * smooth(1.05, 1.20, y)
        self.shoulder = smooth(.12, .32, z) * (1 - smooth(.62, .80, z)) * smooth(1.0, 1.15, y) * (1 - smooth(1.55, 1.72, y))
        self.neck = smooth(.52, .72, z) * smooth(1.35, 1.55, y) * (1 - self.head)
        ridge = np.array(field.b['topline']); middle = np.abs(field.off_middle(r)); self.crest = (1 - smooth(.026, .062, middle)) * smooth(.10, .50, n[:, 1]) * smooth(.36, .50, z) * (y > np.interp(z, ridge[:, 0], ridge[:, 1]) - .30) * (1 - smooth(1.09, 1.15, z))
        self.dock = smooth(.915, .975, -z) * smooth(1.36, 1.41, y) * (1 - smooth(.050, .075, self.x)) * np.where(y > 1.40, 1, 0)
        self.medial = smooth(.1, .7, -np.sign(x) * n[:, 0]) * (y < 1.25) * (self.x < .30)
        soft = .03 * N(r, .12, 2); self.fold = (1 - smooth(.0, .24, np.hypot(z - .33, y - 1.05) + soft)) + (1 - smooth(.0, .26, np.hypot(z + .40, y - 1.20) + soft))


def dapples(s, pts, size, seed):
    """Pale islands of many sizes that melt into the darker ground: 1 inside, 0 between.
    Three spacings are laid over each other and the ground wanders, so no net shows."""
    N = s.noise; q = s.r + np.stack([N(s.r + k * 3.1, .045, 3) for k in range(3)], 1) * size * .42; total = 0
    for step, (scale, share) in enumerate(((1., .62), (.62, .34), (1.45, .30))):
        z = size * scale; c = scatter(pts, z * .86, seed + step * 5); rng = np.random.default_rng(seed + 1 + step); rad = z * rng.uniform(.40, .70, len(c)); force = rng.uniform(.10, 1, len(c))
        d, i = cKDTree(c).query(q, k=3, workers=-1); total = total + share * (np.exp(-(d / rad[i]) ** 2 * 1.5) * force[i]).max(1)
    return np.clip(total * (1 + .35 * N(s.r, .20)), 0, 1)


def finish(s, c, height, sky, hoof, hoof_pale, mouth='#5d3f3c', ao=.55, crease=.10, mane=None):
    """Shared last layer: bare skin, horn, folds and the light that reaches them."""
    N = s.noise; low = height * 1000
    if mane: c = mix(c, tone(mane), .92 * np.maximum(s.crest, s.dock))     # roots of the mane and tail, so no bare skin shows between them
    c = c * (1 - ao * (1 - np.clip(sky, 0, 1)) ** 1.15)[:, None]
    c = c * np.clip(1 + crease * (1 - .65 * s.leg) * np.clip(low / 4, -1.4, .8), .72, 1.12)[:, None]
    horn = mix(tone(hoof)[None] * np.ones((len(c), 1)), tone(hoof_pale), np.clip(.35 + .9 * N(np.c_[s.r[:, 0] * 9, s.r[:, 1] * .8, s.r[:, 2] * 9], .06, 2) + .5 * smooth(.0, .07, s.y), 0, 1))
    c = mix(c, horn * (1 - .35 * (1 - np.clip(sky, 0, 1)))[:, None], s.hoof); c = c * (1 - .35 * np.exp(-((s.y - s.crown) / .005) ** 2) * (s.y < .16))[:, None]
    m = tone(mouth) * np.ones((len(c), 1)); m = mix(m, tone('#7d5450'), (s.part == 3) * 1.); teeth = smooth(.44, .47, s.along) * smooth(.1, .5, s.n[:, 2]) * ((s.part == 1) | (s.part == 2)); m = mix(m, tone('#b9a988'), teeth)
    return np.where(s.inside[:, None], m, c)


def friesian(s, pts, height, sky):
    N = s.noise; c = tone('#1c1718') * np.ones((len(s.r), 1)); broad = N(s.r, .45, 2); fine = N(s.r, .10, 3)
    c = mix(c, tone('#110e0f'), np.clip(.45 * s.back + .55 * s.leg + .45 * s.head + .3 * s.neck, 0, .85))
    c = mix(c, tone('#2c1d18'), np.clip(.55 * s.fold + .42 * s.belly + .22 * s.quarter * (1 - s.back) + .28 * broad, 0, .6))     # sun-warmed flank and elbow
    c *= (1 + .16 * fine + .10 * broad)[:, None]
    d = dapples(s, pts, .062, 5); c *= (1 + .16 * (d - .5) * s.trunk * (1 - s.fold.clip(0, 1)))[:, None]     # bloom of a fit horse
    c = mix(c, tone('#1c1618'), .85 * s.muzzle); c = mix(c, tone('#2b2021'), .55 * s.muzzle * (1 - smooth(.012, .034, s.nostril))); c = mix(c, tone('#100d0d'), .8 * s.lids); c = mix(c, tone('#171213'), .6 * s.ear)
    return finish(s, c, height, sky, '#1d1917', '#3a322c', crease=.14)


def andalusian(s, pts, height, sky):
    N = s.noise; one = np.ones((len(s.r), 1)); broad = N(s.r, .40, 2); fine = N(s.r, .07, 3)
    # how far each part has greyed out: face and belly first, quarters and legs last
    grey = np.clip(.42 + .50 * s.head + .16 * s.neck + .26 * s.belly + .10 * s.back - .26 * s.quarter * (1 - s.back) - .20 * s.shoulder + .24 * broad, 0, 1)
    ground = mix(tone('#4e4f51') * one, tone('#8a8a8c'), grey); isle = mix(tone('#949596') * one, tone('#bababa'), grey)
    d = np.clip(1.25 * dapples(s, pts, .078, 7), 0, 1); where = np.clip(1.1 * s.trunk + .55 * s.shoulder + .62 * s.neck, 0, 1) * (1 - .85 * s.leg) * (1 - .5 * s.back)
    plain = mix(tone('#707174') * one, tone('#b7b6b5'), np.clip(grey + .10, 0, 1))
    c = mix(plain, mix(ground, isle, np.clip(d + .10 * fine, 0, 1)), where)
    fade = 1 - smooth(-.42, .66, s.y - s.knee + .07 * s.ripple + .16 * N(s.r, .17, 2)); c = mix(c, tone('#3d3d40'), np.clip(fade * (.92 + .25 * fine), 0, .90)); c = mix(c, tone('#26262a'), np.clip(.7 * fade * np.exp(-((s.y - s.knee) / .13) ** 2) + .5 * s.pastern * s.leg, 0, .7))
    c = mix(c, tone('#6f747b'), .45 * s.fold.clip(0, 1)); c *= (1 + .12 * fine)[:, None]
    flea = smooth(.60, .85, N(s.r, .011) + .22 * broad); c = mix(c, tone('#7b7570'), .30 * flea * (s.head * .8 + s.neck * .6) * (1 - s.muzzle))
    c = mix(c, tone('#8b8e93'), .40 * s.head * smooth(.24, .40, s.along)); c = mix(c, tone('#3e3b3e'), .92 * s.muzzle); c = mix(c, tone('#211d1f'), .7 * s.muzzle * (1 - smooth(.012, .036, s.nostril))); c = mix(c, tone('#5f4746'), .20 * s.muzzle * smooth(.0, .6, N(s.r, .03, 2)))
    c = mix(c, tone('#7b7d82'), .55 * s.socket); c = mix(c, tone('#1d1a1c'), .92 * s.lids); c = mix(c, tone('#74767b'), .45 * s.ear)
    return finish(s, c, height, sky, '#241f1d', '#4f453d', ao=.62, crease=.13, mane='#57575a')


def bay(s, pts, height, sky):
    N = s.noise; broad = N(s.r, .45, 2); fine = N(s.r, .09, 3); c = tone('#62341c') * np.ones((len(s.r), 1))
    high = smooth(1.12, 1.62, s.y + .05 * broad) * (1 - s.head); c = mix(c, tone('#2f160b'), np.clip(.62 * s.back + .34 * high * s.trunk + .42 * s.neck * smooth(1.72, 2.0, s.y) + .20 * broad, 0, .85))
    c = mix(c, tone('#8a5334'), np.clip(.50 * s.belly + .42 * s.fold + .26 * s.medial * (1 - s.leg) + .10 * s.shoulder - .12 * broad, 0, .62))     # paler and softer underneath, still a red brown
    d = dapples(s, pts, .060, 9); c *= (1 + .24 * (d - .45) * s.trunk * (1 - .7 * s.back))[:, None]; c *= (1 + .11 * fine)[:, None]
    c = mix(c, tone('#5b3019'), .35 * s.head * smooth(.0, .06, s.out)); points = np.clip(1.15 * s.leg + .10 * fine, 0, 1)
    c = mix(c, tone('#3a1f12'), .7 * smooth(.02, .45, points)); c = mix(c, tone('#17110f'), .95 * smooth(.22, .95, points)); c = mix(c, tone('#1a1412'), .55 * s.ear * smooth(2.16, 2.21, s.y))
    c = mix(c, tone('#a3714a'), .30 * s.muzzle * (1 - smooth(.30, .44, s.along))); c = mix(c, tone('#7a4527'), .30 * s.socket); c = mix(c, tone('#2a1d19'), .93 * smooth(.05, 1., s.muzzle)); c = mix(c, tone('#120d0c'), .7 * s.muzzle * (1 - smooth(.012, .036, s.nostril))); c = mix(c, tone('#181110'), .92 * s.lids)
    c = c * np.array([.98, 1.27, 1.36])     # the game's sunlight is warm: a true brown bay, not a cherry red one
    return finish(s, c, height, sky, '#231c18', '#4a3b2f', ao=.55, crease=.12, mane='#17110f')


def neutral(s, pts, height, sky):
    """For dyed coats: light, depth and bare skin only, no pigment, middle grey-white."""
    c = tone('#dcdcdc') * np.ones((len(s.r), 1)); c *= (1 + .10 * s.noise(s.r, .10, 3) + .10 * s.noise(s.r, .45, 2))[:, None]
    d = dapples(s, pts, .060, 11); c *= (1 + .09 * (d - .5) * s.trunk)[:, None]
    c = mix(c, tone('#4a4442'), .80 * s.muzzle); c = mix(c, tone('#2a2422'), .85 * s.lids); c = mix(c, tone('#251f1d'), .6 * s.muzzle * (1 - smooth(.012, .036, s.nostril)))
    return finish(s, c, height, sky, '#3a332e', '#6b5d50', ao=.55, crease=.12)


COATS = {'black': friesian, 'grey': andalusian, 'bay-sporthorse': bay}
