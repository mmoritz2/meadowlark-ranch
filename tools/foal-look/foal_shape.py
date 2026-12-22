"""Grows the standing horse back into a foal: not a smaller horse, another build.

Every point of the resting horse is carried by one smooth map (legs, trunk, neck, head), and
the joints go with it, so the clips of the grown horse still bend her where her joints are.
"""
import sys
from pathlib import Path
import numpy as np
from scipy.interpolate import PchipInterpolator
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'horse-look'))
import horse_source  # noqa: E402
from horse_source import *  # noqa: E402,F403
import shape  # noqa: E402

# the joints of face and ears move with her smaller head too
horse_source.FRAME = r'^(pelvis|spine|neck|neckOff|head|hips|clavicle|upperarm|lowerarm|hand|fingers_0[12]|fingers_end|upperleg|lowerleg|foot|toes_0[12]|toes_end|tail|dyn_tail|jaw|bottomlip|upperlip|ear_0[12]|eye|uppereyelid|lowereyelid|mouthcorner|innernostril|outernostril)(_\d\d)*(_[lr])?_0?\d+$'
H = 1.735                     # the grown horse at the withers, standing
G = lambda v, m, s: np.exp(-((v - m) / s) ** 2)


class FoalField(shape.Field):
    def __init__(self, horse, breed):
        self.f = f = breed['foal']; b = horse.rest['parts'][BODY]['p']; self.rest_limbs = limb_lines(b); lv = f['levels']; h = H
        k = lambda *p: PchipInterpolator(*np.array(p, float).T, extrapolate=True)
        self.fore = k((-.05, -.05 * f['hoof']), (0, 0), (.075, lv['hoof'] * h), (.20, lv['fetlock'] * h), (.565, lv['knee'] * h), (1.02, lv['elbow'] * h), (1.40, .835 * h), (1.735, h), (2.4, h + .60))
        self.hind = k((-.05, -.05 * f['hoof']), (0, 0), (.075, lv['hoof'] * h), (.20, (lv['fetlock'] + .004) * h), (.64, lv['hock'] * h), (1.02, lv['stifle'] * h), (1.38, .845 * h), (1.70, lv['croup'] * h), (2.4, h + .60))
        self.midc = k((0, 0), (.95, (lv['elbow'] - .035) * h), (1.05, (lv['elbow'] - .004) * h), (1.40, .835 * h), (1.64, lv['back'] * h), (2.4, h + .60))
        self.sz = f['length'] * h / 1.80; self.z0 = .30
        super().__init__(horse, dict(breed, frame=True))

    def trunk(self, r):
        """Shorter, narrower and less deep than a grown horse, all from the same soft map."""
        f = self.f; x, y, z = r.T; w = smooth(-.62, -.18, z) * (1 - smooth(.10, .42, z)); front = smooth(-.20, .30, z)
        a = front * self.fore(y) + (1 - front) * self.hind(y); q = r.copy(); q[:, 1] = a * (1 - w) + self.midc(y) * w
        q[:, 1] += f['tuck'] * H * G(z, -.36, .20) * (1 - smooth(1.05, 1.40, y)) * smooth(.80, .95, y)
        q[:, 2] = (z - self.z0) * self.sz + self.z0 * .80
        hips = smooth(-.30, -.62, z); wide = f['wide'] * (1 - hips) + f['hip'] * hips; q[:, 0] = x * wide
        return q

    def leg(self, r):
        """Below elbow and stifle the bone keeps its own thickness and only its line is moved."""
        f = self.f; x, y, z = r.T; q = np.empty_like(r); fore = z > -.12; s = np.where(x + .02 * (z > 0) > 0, 1, -1)
        for front in (1, 0):
            for side in (1, -1):
                m = (fore == bool(front)) & (s == side)
                if not m.any(): continue
                L = self.rest_limbs[(side, front)]; yy = y[m]; cx, cz = np.interp(yy, L[:, 1], L[:, 0]), np.interp(yy, L[:, 1], L[:, 2]); joint = .565 if front else .64
                t = np.interp(yy, [0, .07, .13, .19, .28, joint - .16, joint - .02, joint + .05, joint + .20, 1.02], [f['hoof'], f['hoof'], f['legs'] * 1.04, f['legs'] * 1.10, f['legs'], f['legs'], f['joint'] * .96, f['joint'] * .94, f['legs'] * .96, f['wide'] * 1.05])
                c = self.trunk(np.stack([cx, yy, cz], 1)); up = self.fore(yy) if front else self.hind(yy)
                # a foal's hind leg is held straighter, and her feet stand under her
                q[m] = np.stack([c[:, 0] * (1.0) + (x[m] - cx) * t, up, c[:, 2] + (z[m] - cz) * t], 1)
        return q

    def neckmap(self, r):
        f = self.f['neck']; t, h = self.neck_coords(r); axis = self.root0 + t[:, None] * self.len0 * self.tan0          # (z, y) on the grown horse's straight neck line
        root = self.trunk(np.array([[0, self.root0[1], self.root0[0]]]))[0]; a = np.radians(f['rise']); c, s = np.cos(a), np.sin(a); tan = np.array([self.tan0[0] * c - self.tan0[1] * s, self.tan0[0] * s + self.tan0[1] * c]); up = np.array([-tan[1], tan[0]])
        top = f.get('top', 1.); bow = f.get('arch', 0.) * self.len0 * f['long'] * np.sin(np.pi * np.clip(t, 0, 1)) ** 1.2          # growing up, the neck begins to round itself and gets slim behind the jaw
        g = np.interp(t, [-.2, 0, .3, .75, .95, 1.1], [1.02, .98, 1, .96 * top, .98 * (1 + top) / 2, 1.0]) * f['thick']; q = r.copy(); n = np.array([root[2], root[1]]) + (t * self.len0 * f['long'])[:, None] * tan + (h * g + bow)[:, None] * up
        q[:, 0] = r[:, 0] * f['wide']; q[:, 1], q[:, 2] = n[:, 1], n[:, 0]; self.neck_turn = (tan, up); return q

    def headmap(self, r):
        """Round forehead, short fine face, big eyes: the head is made again in its own frame."""
        k = self.f['head']; size = k['long'] * H / .665; l = (r - self.head0) @ self.face0.T; a, b, c = l.T
        d = l.copy(); brow = .165
        d[:, 0] = np.where(a > brow, brow + (a - brow) * k['face'], a)
        wide = np.interp(a, [-.05, .05, .15, .28, .42, .52], [k['wide'], k['wide'] * 1.03, k['wide'] * 1.03, .86, k['muzzle'], k['muzzle']]); d[:, 1] = b * wide
        deep = np.interp(a, [-.05, .08, .22, .34, .44, .52], [.96, k['jaw'], k['jaw'], .82, k['muzzle'] * 1.02, k['muzzle']]); d[:, 2] = np.where(c < 0, c * deep, c * np.interp(a, [.2, .36, .5], [1, .86, .80]))
        d[:, 2] += k['dome'] / size * G(a, .085, .085) * (1 - smooth(.055, .11, np.abs(b))) * smooth(-.01, .05, c) - .010 * G(a, .27, .07) * smooth(.0, .05, c) * (1 - smooth(.03, .06, np.abs(b)))
        q = self.head_at() + (d * size) @ self.face_now; return q

    def head_at(self):
        if not hasattr(self, '_head'):
            self._head = self.neckmap(self.head0[None])[0]; a = np.radians(self.f['neck']['rise'] * .35); c, s = np.cos(a), np.sin(a); R = np.array([[1, 0, 0], [0, c, s], [0, -s, c]]); self.face_now = self.face0 @ R.T
        return self._head

    def move(self, r):
        r = np.asarray(r, float); self.head_at(); x, y, z = r.T; body = self.trunk(r); leg = self.leg(r); w = (1 - smooth(.80, 1.16, y))[:, None]; q = body * (1 - w) + leg * w
        t, h = self.neck_coords(r); n = (smooth(-.12, .42, t) * smooth(1.18, 1.46, y) * smooth(.30, .52, z + .18 * smooth(1.5, 1.7, y)))[:, None]; q = q * (1 - n) + self.neckmap(r) * n
        g = self.head_weight(r)[:, None]; head = self.headmap(r); q = q * (1 - g) + head * g
        for bone, end in (('eye_l_059', .030), ('eye_r_063', .030)):          # eyes grow about their own middle, lids with them
            e = self.h.rest['joints'][bone]; c = self.headmap(e[None])[0]; v = np.linalg.norm(r - e, axis=1); k = 1 - smooth(.024, .070, v); q += (k * (self.f['head']['eye'] - 1))[:, None] * (q - c)
        for bone in ('ear_01_l_051', 'ear_01_r_055'):
            e = self.h.rest['joints'][bone]; c = self.headmap(e[None])[0]; k = smooth(.0, .04, (r - e) @ np.array([0, .9, .1])) * (1 - smooth(.10, .17, np.linalg.norm(r - e - np.array([0, .07, 0]), axis=1))) * (np.sign(r[:, 0] + .035) == np.sign(e[0] + .035)); q += (k * (self.f['head']['ears'] / (self.f['head']['long'] * H / .665) - 1))[:, None] * (q - c)
        # the muscle that will carry the wing: a soft swelling behind the shoulder blade, high on the side
        e = self.h.rest['joints']['spine_04_012']; at = self.trunk(e[None])[0]; dy, dz = q[:, 1] - .872 * H, q[:, 2] - at[2] - .010 * H; q[:, 0] += np.sign(x) * self.f.get('blade', 0) * smooth(.035, .10, np.abs(x)) * np.exp(-(dy / .115) ** 2 - (np.where(dz > 0, dz / .12, dz / .24)) ** 2) * (1 - n[:, 0]) * (1 - g[:, 0])
        return q - r

    def shift(self, z, y=1.7): return self.move(np.array([[0, y, z]]))[0]

    def draw_arch(self, body_r):
        # her neck is short, straight and has no crest yet: nothing to draw
        self.arch_t, self.arch, self.arch_h = np.array([-1., 2.]), np.zeros(2), np.ones(2)


def limb_lines(body_r):
    """Middle line of each leg, by height, on the resting horse."""
    x, y, z = body_r.T; out = {}
    for s in (1, -1):
        for front in (1, 0):
            rows = []; sel = (np.sign(x) == s) & ((z > .1) if front else (z < -.25))
            for yy in np.arange(.0, 1.06, .03):
                m = sel & (np.abs(y - yy) < .024)
                if m.sum() > 6: lo, hi = np.percentile(body_r[m], [2, 98], axis=0); rows.append([(lo[0] + hi[0]) / 2, yy, (lo[2] + hi[2]) / 2])
            rows = np.array(rows)
            for _ in range(2): rows[:, [0, 2]] = np.stack([np.convolve(np.pad(rows[:, k], 1, 'edge'), [.25, .5, .25], 'valid') for k in (0, 2)], 1)
            out[(s, front)] = rows
    return out


#: Nothing of the grown breeds' own forming is wanted on top.
PLAIN = dict(carriage=[0, 0, 0, 0, 0, 0], neck=dict(under=(1, 1, 1), side=(1, 1, 1)), chest=dict(deep=0., wide=1.), barrel=dict(wide=1., deep=0.), quarters=dict(wide=1., round=0., back=0.), dock=0.,
             legs=dict(arm=1, knee=1, cannon=1, fetlock=1, hoof=1, gaskin=1, hock=1), head=dict(size=1., length=1., width=1., jowl=1., muzzle=1., dish=0., ears=1., eye=1.),
             muscle=dict(tone=.34, dry=.10, veins=0., ribs=.0, joints=.55, breast=.25), relief=.55, frame=True)


GROWN = shape.build


def build(horse, foal, **more):
    """shape.build with the foal's own field and softer flesh."""
    old = shape.Field; shape.Field = FoalField
    try: out = GROWN(horse, dict(PLAIN, foal=foal, withers=foal['withers'], **more))
    finally: shape.Field = old
    return out
