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
        middle = np.abs(field.off_middle(r))
        if 'topline' in field.b: ridge = np.array(field.b['topline']); high = y > np.interp(z, ridge[:, 0], ridge[:, 1]) - .30
        else: high = field.neck_coords(r)[1] > .03
        self.crest = (1 - smooth(.026, .062, middle)) * smooth(.10, .50, n[:, 1]) * smooth(.36, .50, z) * high * (1 - smooth(1.09, 1.15, z))
        self.limb, self.fore, self.rear = near, fore, -toe; self.front = n @ field.face0[2]; self.side = np.sign(field.off_middle(r)); self.head_across = f[:, 1]
        self.dock = smooth(.885, .935, -z) * smooth(1.36, 1.41, y) * (1 - smooth(.050, .075, self.x)) * np.where(y > 1.40, 1, 0)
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


def edge(s, d, soft=.004, rough=.010, cell=.030):
    """1 inside a drawn border, 0 outside; hair crosses it a little, so it is never a ruled line."""
    N = s.noise; return 1 - smooth(-soft, soft, d + rough * N(s.r, cell, 3) + rough * .45 * N(s.r, .006, 2))


def white(s, k):
    """White markings: how white each point is. Heights and sizes in metres on the source horse.
    star=(along, across, half length, half width); blaze=(from, to, width above, width between eyes and nose, width at nose);
    snip=(half width); socks=(left fore, left hind, right fore, right hind)."""
    N = s.noise; m = np.zeros(len(s.r)); face = smooth(.20, .50, s.front) * s.head; a, x = s.along + .010 * N(s.r, .06, 2), s.head_across + .006 * N(s.r + 5, .05, 2)
    if 'star' in k: c, o, h, w = k['star']; m = np.maximum(m, face * edge(s, (np.hypot((a - c) / h, (x - o) / (w * (1 - .35 * np.clip((a - c) / h, -1, 1)))) - 1) * w, .004, .005, .02))
    if 'blaze' in k:
        a0, a1, w0, w1, w2 = k['blaze']; w = np.interp(a, [a0, a0 + .05, .26, .34, a1], [w0 * .5, w0, w1, w1, w2]); m = np.maximum(m, face * edge(s, np.maximum(np.abs(x) - w, np.maximum(a0 - a, a - a1)), .004, .006, .025))
    if 'snip' in k: m = np.maximum(m, face * edge(s, np.hypot((a - .47) / 1.6, x - .004) - k['snip'], .003, .005, .02))
    if 'socks' in k:
        h = np.asarray(k['socks'], float)[s.limb]; m = np.maximum(m, (s.y < .95) * edge(s, s.y - h - .10 * np.clip(s.rear, -.05, .05) * (h > .15), .006, .016, .05))
    return m


def natural(s, pts, height, sky, k):
    """A solid coat as it grows on a horse: darker along the back, softer and paler below, dappled when
    fit, with black points or without, white where it is marked. All colours come from breeds.py."""
    N = s.noise; one = np.ones((len(s.r), 1)); broad = N(s.r, .45, 2); fine = N(s.r, .09, 3); c = tone(k['body']) * one
    high = smooth(1.12, 1.62, s.y + .05 * broad) * (1 - s.head); t, a = k.get('top', (k['body'], 0)); c = mix(c, tone(t), np.clip(a * (.62 * s.back + .34 * high * s.trunk + .42 * s.neck * smooth(1.72, 2.0, s.y) + .20 * broad), 0, .88))
    t, a = k.get('under', (k['body'], 0)); c = mix(c, tone(t), np.clip(a * (.50 * s.belly + .42 * s.fold + .26 * s.medial * (1 - s.leg) + .10 * s.shoulder - .12 * broad), 0, .75))
    size, a = k.get('dapple', (.060, .24)); d = dapples(s, pts, size, k.get('seed', 9)); c *= (1 + a * (d - .45) * np.clip(s.trunk + .45 * s.neck, 0, 1) * (1 - .7 * s.back) * (1 - s.leg))[:, None]; c *= (1 + k.get('grain', .11) * fine)[:, None]
    if 'face' in k: c = mix(c, tone(k['face'][0]), k['face'][1] * s.head * smooth(.0, .06, s.out + .02))
    if 'legs' in k:       # a leg colour that melts in, without points
        t, a, up = k['legs']; c = mix(c, tone(t), a * np.clip(1 - smooth(-.20, .45, s.y - s.knee - up + .09 * s.ripple + .08 * N(s.r, .16, 2)), 0, 1))
    if 'points' in k:
        mid, dark, a, up = k['points']; q = np.clip(1.15 * (1 - smooth(-.16, .40, s.y - s.knee - up + .09 * s.ripple + .10 * N(s.r, .16, 2))) + .10 * fine, 0, 1); c = mix(c, tone(mid), .75 * a * smooth(.02, .45, q)); c = mix(c, tone(dark), .96 * a * smooth(.22, .95, q)); c = mix(c, tone(dark), .65 * a * s.ear * smooth(2.15, 2.21, s.y))
    if 'stripe' in k: t, a = k['stripe']; c = mix(c, tone(t), a * (1 - smooth(.012, .030, np.abs(s.r[:, 0] + .006 * N(s.r, .1)))) * s.back)          # the dun's line down the back
    if 'mealy' in k: t, a = k['mealy']; c = mix(c, tone(t), a * np.clip(s.muzzle * (1 - smooth(.62, 1., s.muzzle)) * 2.2 + .55 * s.socket + .55 * s.fold + .35 * s.belly, 0, 1))
    skin, a = k.get('muzzle', ('#2a1d19', .93)); c = mix(c, tone(skin), a * smooth(.05, 1., s.muzzle)); c = mix(c, tone('#120d0c'), .7 * a * s.muzzle * (1 - smooth(.012, .036, s.nostril))); c = mix(c, tone(k.get('lids', '#181110')), .92 * s.lids)
    if 'patch' in k: c = patches(s, c, pts, k)
    m = white(s, k)
    if m.any(): c = bleach(s, c, m)
    c = c * np.array(k.get('light', (.98, 1.20, 1.26))); horn = k.get('hoof', ('#231c18', '#4a3b2f')); pale = pale_hoof(s, k)
    deep = k.get('crease', .13) + .11 * bool(k.get('patch')); out = finish(s, c, height, sky, *horn, ao=k.get('ao', .58), crease=deep, mane=k.get('crest'))
    if pale is not None: h = finish(s, c, height, sky, '#7c6b56', '#a39279', ao=k.get('ao', .58), crease=deep, mane=k.get('crest')); out = mix(out, h, s.hoof * pale)
    return out


def bleach(s, c, m):
    """White hair, a little grey in its depth, over pink skin at the lips, nostrils and lids."""
    N = s.noise; w = tone('#a8a39d') * np.ones((len(s.r), 1)); w = mix(w, tone('#7c7976'), np.clip(.40 * s.fold + .30 * s.belly + .18 * N(s.r, .30, 2), 0, .5)); w *= (1 + .05 * N(s.r, .05, 3))[:, None]
    pink = np.clip(.92 * smooth(.30, 1., s.muzzle) + .55 * s.lids + .5 * (1 - smooth(.004, .022, np.abs(s.y - s.crown))) * (s.y < .16), 0, 1); w = mix(w, tone('#a87a72'), pink * .72); w = mix(w, tone('#5b3b38'), .7 * s.muzzle * (1 - smooth(.010, .030, s.nostril))); return mix(c, w, m)


def pale_hoof(s, k):
    if 'socks' in k: return (np.asarray(k['socks'], float)[s.limb] > .12) * (1 - .35 * smooth(.0, .3, s.noise(np.c_[s.r[:, 0] * 9, s.r[:, 1] * .8, s.r[:, 2] * 9], .05, 2)))
    if k.get('striped'): return smooth(-.12, .12, s.noise(np.c_[s.r[:, 0] * 9, s.r[:, 1] * .5, s.r[:, 2] * 9], .06, 2))


def spots(s, pts, gap, size, seed, keep=1.):
    """Dark spots of every size, none quite round, thicker in some places than in others: 1 inside."""
    rng = np.random.default_rng(seed); N = s.noise; c = scatter(pts, gap, seed); full = np.clip(.95 + .9 * N(c + 3, .28, 2), .35, 1) * keep; c = c[rng.random(len(c)) < full]; c = c + rng.normal(0, gap * .16, c.shape) if not callable(gap) else c
    small = np.where(c[:, 1] < .95, .66, 1) * np.where(c[:, 2] > 1.05, .60, 1); rad = size * small * np.exp(np.clip(rng.normal(-.10, .36, len(c)), -.9, .5)); q = s.r + np.stack([N(s.r + k * 3.1, .030, 3) for k in range(3)], 1) * .016
    turn = rng.uniform(.62, 1, len(c)); d, i = cKDTree(c).query(q, k=4, workers=-1); v = q[:, None] - c[i]; far = np.sqrt((v[..., 0] ** 2 + v[..., 1] ** 2 * turn[i] ** 2 + v[..., 2] ** 2)); g = (far - rad[i]).min(1)
    return 1 - smooth(-.0030, .0034, g + .0028 * N(s.r, .006, 2)), 1 - smooth(.0, .012, g)


def patches(s, c, pts, k):
    """Patterned coats: leopard and blanket (spots on white), and the broad patches of a Paint."""
    N = s.noise; kind = k['patch']; ground = c
    if kind == 'leopard':
        w = bleach(s, c, np.ones(len(c))); mottled = np.clip(smooth(.05, .45, N(s.r, .020, 3) + .10) * np.clip(s.muzzle * 1.2 + s.lids + .5 * s.socket, 0, 1), 0, 1); w = mix(w, tone('#3c2f2d'), .80 * mottled)
        a, halo = spots(s, pts, k['gap'], k['size'], k.get('seed', 3)); b, _ = spots(s, pts, k['gap'] * .55, k['size'] * .36, k.get('seed', 3) + 1, .45); w = mix(w, tone('#8f8a88'), .30 * halo * (1 - a)); return mix(w, tone(k['spot']), np.maximum(a, b) * .97)
    if kind == 'blanket':
        reach = s.z + .10 + .62 * np.maximum(0, 1.42 - s.y) + .10 * N(s.r, .22, 2) + .05 * N(s.r, .06, 3); low = 1.20 + .16 * N(s.r + 2, .24, 2) + .07 * N(s.r + 9, .07, 2) - .55 * np.maximum(0, -s.z - .55) - s.y
        area = 1 - smooth(-.05, .05, np.maximum(reach + .10, low) + .055 * N(s.r, .008, 2)); a, halo = spots(s, pts, k['gap'], k['size'], k.get('seed', 3)); b, _ = spots(s, pts, k['gap'] * .5, k['size'] * .34, k.get('seed', 3) + 1, .5)
        frost = .30 * smooth(.18, .50, N(s.r, .007, 2)) * (1 - smooth(.0, .42, reach)) * s.trunk; c = mix(c, tone('#b4aca4'), frost); w = bleach(s, c, np.ones(len(c))); return mix(c, mix(mix(w, ground * .8, .30 * halo), ground * .62, np.maximum(a, b)), area)
    if kind == 'paint':
        from anatomy import curve; import cv2
        z = s.z + .030 * N(s.r, .16, 2) + .010 * N(s.r + 7, .035, 3); y = s.y + .030 * N(s.r + 11, .16, 2) + .010 * N(s.r + 19, .035, 3); S = 200; dark = np.full(len(c), 9.)
        for name, side, line in k['shapes']:
            q = curve(np.array(line, float), True); g = np.zeros((520, 640), np.uint8); cv2.fillPoly(g, [np.round((q + [1.4, .05]) * S).astype(np.int32)], 255); d = (cv2.distanceTransform(255 - g, cv2.DIST_L2, 5) - cv2.distanceTransform(g, cv2.DIST_L2, 5)) / S
            from anatomy import sample; v = sample(d.astype(np.float32), (z + 1.4) * S, (y + .05) * S, cv2.INTER_LINEAR); dark = np.minimum(dark, np.where((s.side == side) | (side == 0), v, 9.))
        m = smooth(-.0045, .0045, dark + .006 * N(s.r, .006, 2)); w = bleach(s, c, np.ones(len(c))); ring = np.exp(-(dark / .010) ** 2) * (1 - m); return mix(mix(c, tone('#8d7a70'), .22 * ring), w, m)
    raise KeyError(kind)


def flat_grey(s, pts, height, sky, k):
    """A grey horse gone nearly white: skin shows dark through the short hair of face, joints and folds."""
    N = s.noise; one = np.ones((len(s.r), 1)); broad = N(s.r, .40, 2); fine = N(s.r, .07, 3); c = mix(tone(k['body']) * one, tone(k['shade']), np.clip(.35 + .5 * broad + .35 * s.quarter * (1 - s.back) + .25 * s.shoulder - .3 * s.head - .25 * s.back, 0, 1))
    d = dapples(s, pts, .072, k.get('seed', 7)); c *= (1 + k.get('dapple', .12) * (d - .5) * np.clip(s.trunk + .5 * s.neck, 0, 1) * (1 - s.back))[:, None]
    fade = 1 - smooth(-.30, .30, s.y - s.knee + .06 * s.ripple + .10 * N(s.r, .15, 2)); c = mix(c, tone(k['legs']), np.clip(fade * (.55 + .25 * fine), 0, .8)); c = mix(c, tone('#77787c'), .40 * s.fold.clip(0, 1)); c *= (1 + .07 * fine)[:, None]
    if k.get('flea'): c = mix(c, tone('#80685a'), k['flea'] * smooth(.52, .80, N(s.r, .010) + .25 * broad) * np.clip(s.head * .7 + s.neck + s.shoulder * .7 + .3 * s.trunk, 0, 1) * (1 - s.muzzle))
    c = mix(c, tone('#7b7d82'), .40 * s.head * smooth(.26, .42, s.along)); c = mix(c, tone('#6a676b'), .75 * s.head * smooth(.30, .42, s.along + .014 * s.ripple)); c = mix(c, tone('#37333a'), .92 * smooth(.35, .50, s.along + .020 * s.ripple) * s.head); c = mix(c, tone('#1d191b'), .7 * s.muzzle * (1 - smooth(.012, .036, s.nostril))); c = mix(c, tone('#6c6d72'), .55 * s.socket); c = mix(c, tone('#1b181a'), .92 * s.lids); c = mix(c, tone('#85868a'), .40 * s.ear)
    return finish(s, c, height, sky, '#241f1d', '#4f453d', ao=.72, crease=.24, mane=k.get('crest'))


def pearl(s, pts, height, sky, k):
    """A white horse in fine condition: warm white, never flat, with soft grey where the skin shows through
    the short hair (muzzle, eyes, knees, hocks) and warm shade in the hollows instead of black."""
    N = s.noise; one = np.ones((len(s.r), 1)); broad = N(s.r, .42, 2); fine = N(s.r, .08, 3); low = height * 1000
    # on white every thin dark line shows: take the light of the surroundings, not of a single seam or crease
    few = np.random.default_rng(4).permutation(len(s.r))[:120000]; near = cKDTree(s.r[few]).query(s.r, k=17, workers=-1)[1]; sky = np.median(sky[few][near], 1)
    c = mix(tone(k['body']) * one, tone(k['shade']), np.clip(.22 + .40 * broad + .34 * s.quarter * (1 - s.back) + .20 * s.shoulder + .20 * s.belly - .25 * s.back - .30 * s.head - .18 * s.neck, 0, .85))
    d = dapples(s, pts, .066, k.get('seed', 7)); c *= (1 + k.get('dapple', .07) * (d - .5) * np.clip(s.trunk + .4 * s.neck, 0, 1) * (1 - .6 * s.back))[:, None]; c *= (1 + .045 * fine)[:, None]
    line, form = s.groove; calm = 1 - .55 * s.head      # hollows between the muscles go warm grey, their rounded backs stay bright
    under = np.exp(-(((s.z if hasattr(s, 'z') else s.r[:, 2]) + .90) / .10) ** 2) * smooth(1.10, 1.28, s.y)      # skin beside the dock stays light: the tail lies there
    shade = np.clip(1.0 * (1 - .75 * under) * .82 * (1 - np.clip(sky, 0, 1)) ** 1.2 + .22 * s.fold.clip(0, 1) + calm * (.28 * smooth(.2, 3.6, -line) + .60 * smooth(.3, 13.0, -form)) * (1 - .5 * s.leg * (1 - smooth(.55, .95, s.y))), 0, .92); c = mix(c, tone(k['hollow']), shade); c *= (1 + calm * (.12 * smooth(.3, 3., line) + .16 * smooth(.8, 7., form)))[:, None]
    joint = np.exp(-((s.y - s.knee) / .105) ** 2); fade = 1 - smooth(-.35, .30, s.y - s.knee + .06 * s.ripple + .12 * N(s.r, .15, 2)); c = mix(c, tone('#7d7673'), np.clip(fade * (.24 * joint + .16 + .10 * fine) + .22 * s.pastern, 0, .55) * (1 if not k.get('socks') else smooth(.0, .22, s.y - k['socks'] + .05 * s.ripple + .05 * N(s.r, .11, 2))))
    if k.get('socks'): white = 1 - smooth(-.10, .16, s.y - k['socks'] + .05 * s.ripple + .06 * N(s.r, .09, 2)); c = mix(c, tone(k.get('sock', '#d8d4cf')), .88 * white * (1 - .5 * np.clip(smooth(.4, 3., -line), 0, 1)))     # white under the feather, so that its edge melts into the leg
    a = s.along + .016 * s.ripple; c = mix(c, tone('#a39b96'), .45 * s.head * smooth(.25, .42, a)); c = mix(c, tone('#7a7170'), .75 * s.head * smooth(.36, .47, a)); c = mix(c, tone(k['skin']), .90 * s.head * smooth(.41, .52, a)); c = mix(c, tone('#1f1a1b'), .7 * s.muzzle * (1 - smooth(.012, .036, s.nostril)))
    c = mix(c, tone('#8b8380'), .48 * s.socket); c = mix(c, tone('#1d191a'), .93 * s.lids); c = mix(c, tone('#8f8782'), .62 * s.ear * (.55 + .45 * np.clip(1 - sky, 0, 1)))
    c = finish(s, c, height, sky, '#3a332e', '#6e6257', ao=.10, crease=.07, mane=k.get('crest')); bare = np.exp(-((s.r[:, 2] + .91) / .09) ** 4) * np.exp(-((s.r[:, 1] - 1.40) / .16) ** 4) * (1 - smooth(.06, .11, np.abs(s.r[:, 0])))
    return mix(c, tone('#a59d96'), .80 * bare)      # the dock and the skin below it: light, so no dark hole shows where the tail lifts


KINDS = {'natural': natural, 'grey': flat_grey, 'pearl': pearl}
def paint(key, breed, *a): return COATS[key](*a) if key in COATS else KINDS[breed['coat'].get('kind', 'natural')](*a, breed['coat'])


COATS = {'black': friesian, 'grey': andalusian, 'bay-sporthorse': bay}
