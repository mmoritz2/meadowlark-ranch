"""Turns the standing source horse into a breed: carriage, proportions, then muscle.

Weights are read from the resting horse, displacements are applied to the horse as it is
carried, so the same smooth field moves body, eyes, hair, saddle and seat together.
"""
import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from horse_source import *
import anatomy as A

g = lambda v, m, s: np.exp(-((v - m) / s) ** 2)


def ramp(a, b, soft, n=400):
    """Climbs evenly from 0 to 1 between a and b, easing in and out over `soft`."""
    x = np.linspace(a - soft, b + soft, n); d = smooth(a - soft, a + soft, x) * (1 - smooth(b - soft, b + soft, x)); c = np.r_[0, np.cumsum((d[1:] + d[:-1]) / 2)]; c /= c[-1]
    return lambda v: np.interp(v, x, c)


#: Legs grow between the pastern and the elbow or stifle; the hoof keeps its shape.
LEG = (lambda y: (y, (lambda m: np.r_[0, np.cumsum(smooth(.03, .22, m) * (1 - smooth(.90, 1.25, m))) * (y[1] - y[0])])((y[1:] + y[:-1]) / 2)))(np.linspace(0, 2.6, 1301))
BACK, NECK = ramp(-.42, .28, .08), ramp(.06, .92, .10)


class Field:
    """Smooth breed deformation. `r` resting points, `p` the same points as carried."""
    def __init__(self, horse, breed):
        self.b, self.h = breed, horse; J0 = horse.rest['joints']
        self.lift = dict(zip(CARRIAGE, breed['carriage']))
        # neck axis: one straight line through the resting neck, so nothing can crease
        self.root0, end = np.array([.50, 1.50]), J0['head_019'][[2, 1]] + [-.02, .0]
        self.len0 = np.linalg.norm(end - self.root0); self.tan0 = (end - self.root0) / self.len0; self.dorsal0 = np.array([-self.tan0[1], self.tan0[0]])
        body = horse.rest['parts'][BODY]['p']; self.head0 = J0['head_019'].copy(); nose = body[body[:, 2].argmax()]; f = nose - self.head0; f /= np.linalg.norm(f)
        lateral = J0['eye_l_059'] - J0['eye_r_063']; lateral -= f * (lateral @ f); lateral /= np.linalg.norm(lateral); self.face0 = np.stack([f, lateral, np.cross(f, lateral) * np.sign(np.cross(f, lateral)[1])])
        # bone lengths first: longer or shorter legs, back and neck are real ones, so they bend where the joints are
        self.frame = horse.stretched(self.move) if breed.get('frame') else horse; self.carried = self.frame.pose(self.lift)

    def move(self, r):
        """How far a resting point goes for this breed's own leg, back and neck lengths."""
        k = self.b.get('frame') or {}; d = np.zeros_like(r); y, z = r[:, 1], r[:, 2]
        d[:, 1] += (k.get('legs', 1) - 1) * np.interp(np.maximum(y, 0), *LEG); d[:, 2] += k.get('back', 0) * (BACK(z) - .5)
        t, _ = self.neck_coords(r); w = self.head_weight(r); up = NECK(t) * smooth(1.25, 1.45, y); up = up * (1 - w) + w; d[:, [2, 1]] += ((k.get('neck', 1) - 1) * self.len0 * up)[:, None] * self.tan0
        return d

    def shift(self, z, y=1.7): return self.move(np.array([[0, y, z]]))[0]

    def neck_coords(self, r):
        """t along the neck, signed height above its axis, and how much a point is neck."""
        q = r[:, [2, 1]] - self.root0
        return q @ self.tan0 / self.len0, q @ self.dorsal0

    def turn(self, t):
        """How far the carriage has turned the neck at t, radians."""
        c = np.cumsum(self.b['carriage']); return np.radians(np.interp(np.clip(t, 0, 1), [0, .12, .3, .5, .7, .88, 1], [0, c[0], c[1], c[2], c[3], c[4], c[4] + self.b['carriage'][5] * .3]))

    def draw_arch(self, body_r):
        """How far each part of the crest must move to lie on the breed's topline."""
        t, h = self.neck_coords(body_r); p = self.carried['parts'][BODY]['p']; T, H, P = [], [], []
        for a in np.arange(-.24, 1.13, .04):
            m = (np.abs(t - a) < .035) & (h > 0) & (body_r[:, 1] > 1.5) & (np.abs(body_r[:, 0]) < .05)
            if m.any(): i = np.where(m)[0][h[m].argmax()]; T.append(t[i]); H.append(h[i]); P.append(p[i, [2, 1]])
        T, H, P = map(np.array, (T, H, P)); o = np.argsort(T); T, H, P = T[o], H[o], P[o]
        if 'arch' in self.b: self.topline = self.arch_line(P, T)
        else: self.topline = self.b['topline']
        line = A.curve(self.topline, False, 60); a = self.turn(T); dz, dy = self.dorsal0; d = np.stack([np.cos(a) * dz - np.sin(a) * dy, np.sin(a) * dz + np.cos(a) * dy], 1)
        rel = line[None] - P[:, None]; along = (rel * d[:, None]).sum(2); off = np.abs(rel[..., 0] * d[:, None, 1] - rel[..., 1] * d[:, None, 0]); i = off.argmin(1)
        grow = np.where(off.min(1) < .02, along[np.arange(len(T)), i], 0); u = np.linspace(T[0], T[-1], 60)
        k = np.exp(-((u[:, None] - T[None]) / .045) ** 2); self.arch_t = np.r_[T[0] - .1, u, T[-1] + .1]; self.arch = np.r_[0, (k @ grow) / k.sum(1), 0]; self.arch_h = np.r_[H[0], (k @ H) / k.sum(1), H[-1]]

    def arch_line(self, P, T):
        """One clean arch from the withers to the poll, drawn with two directions and two reaches.
        arch=(degrees at the withers, degrees at the poll, reach at the withers, reach at the poll)."""
        a0, a1, k0, k1 = self.b['arch']; w = self.b.get('back', {}).get('withers', 0); o = np.argsort(P[:, 0]); top = lambda z: np.interp(z, P[o, 0], P[o, 1]); s = self.shift(.4)[2]
        z = np.array([.06, .15, .24]) + s; start = np.stack([z, top(z) + w * g(z - s, .24, .17)], 1); a = start[-1] + [.05, .05 * np.tan(np.radians(a0 * .55))]; e = np.array([np.interp(1.03, T, P[:, 0]), np.interp(1.03, T, P[:, 1]) + self.b.get('poll', 0)]); c = np.linalg.norm(e - a)
        d = lambda q: np.array([np.cos(np.radians(q)), np.sin(np.radians(q))]); u = np.linspace(0, 1, 9)[:, None]; b, f = a + d(a0) * c * k0, e - d(a1) * c * k1
        line = (1 - u) ** 3 * a + 3 * u * (1 - u) ** 2 * b + 3 * u * u * (1 - u) * f + u ** 3 * e; return np.r_[start, line, [e + d(a1 - 6) * .05]]

    def warp(self, r, p, eyes=True):
        b = self.b; q = p.copy(); x, y, z = r.T; side = np.sign(x) + (x == 0)
        prof = lambda v, t: np.interp(t, [0, .5, 1], v)
        # --- neck -------------------------------------------------------------
        t, h = self.neck_coords(r); n = b['neck']
        w = smooth(-.05, .30, t) * (1 - smooth(.93, 1.16, t)) * smooth(1.30, 1.50, y)
        # which way is "dorsal" now: the posed frame, found from how the pose turned the axis
        ang = self.turn(t)
        dz, dy = self.dorsal0
        c, s = np.cos(ang), np.sin(ang); dz, dy = c * dz - s * dy, s * dz + c * dy
        q_ = -(prof(n['under'], t) - 1) * np.maximum(-h, 0) * w
        if n.get('throat'):
            # a clean throat: the neck draws back behind the jaw and leaves it free, the head itself keeps its shape
            free = 1 - self.head_weight(r); q_ = q_ * free + n['throat'] * np.maximum(-h, 0) * smooth(.30, .84, t) * free * w
        # the whole crest follows one drawn arch, fading to nothing at the middle of the neck
        rise = np.interp(t, self.arch_t, self.arch); k = np.clip(h / np.interp(t, self.arch_t, self.arch_h), 0, 1.15); q_ = q_ + rise * k * k * (2 - k * .9) / 1.1 * smooth(1.50, 1.62, y + .35 * smooth(.2, .6, t))
        fine = n.get('slim', 0) * smooth(.42, .80, t) * (1 - self.head_weight(r)) * w if n.get('slim') else 0      # slimmer towards the head, from crest, throat and both sides
        q_ = q_ - fine * np.where(h > 0, h * .9, h * 1.5)
        q[:, 1] += q_ * dy; q[:, 2] += q_ * dz
        q[:, 0] += w * (prof(n['side'], t) - 1) * x * (1 - .25 * smooth(.10, .2, h)) - fine * x
        if n.get('gullet'):
            # the underside is drawn as well, by height above the ground: hollow below the jaw, full again above the breast
            deep, at, reach, full = n['gullet']; Y = p[:, 1]; u = (p[:, 2] - np.interp(Y, *self.front) + .30) / .30
            line = sum((amount * g(Y, height, over) for amount, height, over in n.get('line', ())), 0 * Y)
            q[:, 2] -= smooth(0, 1, u) * (1 - self.head_weight(r)) * smooth(.30, .46, z) * (deep * g(Y, at, reach) - full * g(Y, 1.30, .17) - line)
        # --- trunk ------------------------------------------------------------
        k = b.get('back', {}); top = smooth(1.42, 1.64, y)     # withers, the dip behind them, the loin
        q[:, 1] += top * (k.get('withers', 0) * g(z, .24, .17) * (1 - smooth(.0, .30, t)) - k.get('dip', 0) * g(z, -.12, .20) + k.get('loin', 0) * g(z, -.38, .16))
        trunk = smooth(.95, 1.10, y)
        chest = smooth(.25, .52, z) * (1 - smooth(1.42, 1.62, y)) * smooth(.92, 1.08, y) * (1 - smooth(.78, .95, z))
        q[:, 0] += chest * (b['chest']['wide'] - 1) * x
        q[:, 2] += b['chest']['deep'] * chest * smooth(.55, .74, z) * g(y, 1.24, .17)
        q[:, 1] -= b['chest']['deep'] * .5 * chest * g(y, 1.05, .12) * (1 - smooth(.13, .20, np.abs(x)) * .9)
        # a chest that comes forward like a prow, from the breast up into the base of the neck, and a big rounded shoulder
        q[:, 2] += b['chest'].get('prow', 0) * smooth(.56, .76, z) * g(y, 1.34, .13) * (1 - smooth(.16, .27, np.abs(x)) * .8) * (1 - smooth(1.50, 1.66, y))
        q[:, 0] += b['chest'].get('shoulder', 0) * side * g(z, .50, .15) * g(y, 1.24, .15) * smooth(.08, .17, np.abs(x))
        ribs = smooth(-.52, -.12, z) * (1 - smooth(.22, .48, z)) * trunk * (1 - smooth(1.52, 1.68, y))
        q[:, 0] += ribs * (b['barrel']['wide'] - 1) * x
        q[:, 1] -= b['barrel']['deep'] * smooth(-.56, -.24, z) * (1 - smooth(.12, .42, z)) * (1 - smooth(1.08, 1.42, y)) * smooth(.86, 1.0, y)
        q[:, 1] += b['barrel'].get('tuck', 0) * smooth(-.10, -.42, z) * (1 - smooth(-.52, -.66, z)) * (1 - smooth(1.05, 1.36, y)) * smooth(.86, 1.0, y)     # a drawn-up flank
        q[:, 0] += b['barrel'].get('flank', 0) * side * g(z, -.315, .10) * smooth(1.02, 1.22, y) * (1 - smooth(1.58, 1.74, y)) * smooth(.04, .15, np.abs(x))     # a filled flank: barrel and hip run into each other
        hind = smooth(.30, .52, -z) * smooth(1.0, 1.16, y); k = b['quarters']
        q[:, 0] += hind * (k['wide'] - 1) * x * (1 - .5 * smooth(1.60, 1.70, y))
        q[:, 1] += k['round'] * g(z, -.62, .22) * smooth(1.48, 1.66, y)
        q[:, 2] -= k['back'] * smooth(.80, .95, -z) * g(y, 1.30, .22)
        q[:, 1] += k.get('slope', 0) * smooth(.46, .95, -z) * smooth(1.28, 1.52, y)      # + a level croup, - a falling one
        q[:, 2] -= k.get('point', 0) * g(y, 1.42, .16) * smooth(.74, .92, -z)            # the point of the buttock
        q[:, 2] -= k.get('full', 0) * g(y, 1.24, .17) * smooth(.66, .90, -z)                   # full, rounded hams behind the thigh
        q[:, 0] += k.get('ham', 0) * side * g(y, 1.20, .15) * g(z, -.68, .15) * smooth(.06, .16, np.abs(x))
        q[:, 1] += b['dock'] * smooth(.76, .95, -z) * smooth(1.40, 1.55, y)
        # --- legs -------------------------------------------------------------
        L = b['legs']; J = self.h.rest['joints']
        for s in (1, -1):
            for front in (1, 0):
                pts = self.limbs[(s, front)]
                cz = np.interp(y, pts[:, 1], pts[:, 2]); cx = np.interp(y, pts[:, 1], pts[:, 0])
                near = (side == s) * (1 - smooth(.13, .21, np.abs(z - cz)))
                near = near * ((z > -.1) if front else (z < -.1))
                if b.get('frame'): near = near * smooth(.004, .075, np.abs(x))     # a stronger arm must not push the skin of the breast across the middle, where it would fold
                if front:
                    f = np.interp(y, [0, .07, .12, .20, .30, .46, .565, .66, .84, 1.0, 1.10], [L['hoof'], L['hoof'], L['fetlock'], L['fetlock'], L['cannon'], L['cannon'], L['knee'], (L['knee'] + L['arm']) / 2, L['arm'], L['arm'], 1])
                else:
                    f = np.interp(y, [0, .07, .12, .20, .30, .50, .64, .74, .86, .98, 1.12], [L['hoof'], L['hoof'], L['fetlock'], L['fetlock'], L['cannon'], L['cannon'], L['hock'], (L['hock'] + L['gaskin']) / 2, L['gaskin'], L['gaskin'], 1])
                q[:, 0] += near * (f - 1) * (x - cx); q[:, 2] += near * (f - 1) * (z - cz)
        # --- head -------------------------------------------------------------
        k = b['head']
        w = self.head_weight(r)
        l = (r - self.head0) @ self.face0.T           # along face, across, out of the forehead
        d = (k.get('size', 1) - 1) * l; a = l[:, 0]
        d[:, 0] += (k['length'] - 1) * a
        wide = np.interp(a, [-.05, .10, .26, .42, .52], [k['width'], k['jowl'], k['width'], k['muzzle'], k['muzzle']])
        d[:, 1] += (wide - 1) * l[:, 1]
        d[:, 2] += (np.interp(a, [-.05, .10, .26, .42, .52], [1, k['jowl'], 1, k['muzzle'], k['muzzle']]) - 1) * l[:, 2] + (k['dish'] * g(a, .28, .13) + k.get('brow', 0) * g(a, .115, .070) + k.get('nose', 0) * g(a, .36, .10)) * smooth(.0, .05, l[:, 2])
        for bone in ('ear_01_l_051', 'ear_01_r_055'):
            c = (J[bone] - self.head0) @ self.face0.T; e = smooth(.0, .035, (l - c) @ self.ear_dir[bone]) * smooth(.10, .07, np.linalg.norm(l - c - self.ear_dir[bone] * .07, axis=1))
            d += e[:, None] * (k['ears'] - 1) * (l - c)
            if k.get('curl'): u = np.clip((l - c) @ self.ear_dir[bone] / .12, 0, 1.2); d[:, 1] -= e * k['curl'] * np.sign(c[1]) * (u ** 2.4 - k.get('open', .25) * np.sin(np.pi * np.clip(u, 0, 1)))    # tips that turn in towards each other
        q += w[:, None] * (d @ self.face1)
        # larger, calmer eyes: ball, lids and lashes grow together about each eye
        if eyes:
            for bone in ('eye_l_059', 'eye_r_063'):
                c = self.warp(J[bone][None], self.carried['joints'][bone][None], False); e = 1 - smooth(.026, .066, np.linalg.norm(r - J[bone], axis=1)); q += e[:, None] * (b['head']['eye'] - 1) * (q - c)
        return q

    def prepare(self, body_r):
        J = self.h.rest['joints']; self.limbs = {}
        x, y, z = body_r.T
        for s in (1, -1):
            for front in (1, 0):
                rows = []
                sel0 = (np.sign(x) == s) & ((z > .1) if front else (z < -.25))
                for yy in np.arange(.02, 1.0, .03):
                    m = sel0 & (np.abs(y - yy) < .022)
                    if m.sum() > 6:
                        lo, hi = np.percentile(body_r[m], [2, 98], axis=0); rows.append([(lo[0] + hi[0]) / 2, yy, (lo[2] + hi[2]) / 2])
                rows = np.array(rows); rows[:, [0, 2]] = np.stack([np.convolve(np.pad(rows[:, k], 1, 'edge'), [.25, .5, .25], 'valid') for k in (0, 2)], 1)
                self.limbs[(s, front)] = rows
        self.draw_arch(body_r)
        if self.b['neck'].get('gullet'):
            # the front edge of the neck as it is carried, from the breast to the throat
            c = self.carried['parts'][BODY]['p']; m = (self.head_weight(body_r) < .25) & (np.abs(body_r[:, 0]) < .10) & (c[:, 1] > 1.0) & (c[:, 2] > .4); Y = np.arange(1.05, c[m, 1].max(), .03)
            Z = np.array([c[m, 2][np.abs(c[m, 1] - v) < .035].max(initial=0) for v in Y]); ok = Z > 0; Y, Z = Y[ok], Z[ok]; self.front = Y, np.convolve(np.pad(Z, 2, 'edge'), [.1, .2, .4, .2, .1], 'valid')
        op = self.carried['operators'][self.h.index['head_019']] @ np.linalg.inv(self.h.rest['operators'][self.h.index['head_019']])
        self.face1 = self.face0 @ op[:3, :3].T
        self.ear_dir = {}
        for bone in ('ear_01_l_051', 'ear_01_r_055'):
            c = J[bone]; m = np.linalg.norm(body_r - c, axis=1) < .16; tip = body_r[m][body_r[m][:, 1].argmax()]; v = (tip - c) @ self.face0.T; self.ear_dir[bone] = v / np.linalg.norm(v)

    def off_middle(self, r):
        """Signed distance from the horse's own middle: the neck and head of a standing horse lean a little."""
        J = self.h.rest['joints']; k = [(0., 0.)] + [(J[n][2], J[n][0]) for n in ('neck_01_014', 'neck_02_015', 'neck_04_017', 'neck_05_018')]
        z, x = np.array(k).T; w = self.head_weight(r); return (r[:, 0] - np.interp(r[:, 2], z, x)) * (1 - w) + ((r - self.head0) @ self.face0[1]) * w

    def head_weight(self, r):
        l = (r - self.head0) @ self.face0.T
        w = smooth(-.02, .10, l[:, 0] + .35 * np.maximum(0, l[:, 2]) + .0) * (r[:, 2] > .8)
        if self.b['neck'].get('gullet'):
            # the head ends at the crease behind the jaw: the skin over the windpipe below it belongs to the neck and bends with it
            crease = np.interp(r[:, 1], [1.50, 1.765, 2.0], [1.08, .985, 1.005]); w = w * (1 - (1 - smooth(-.070, .004, r[:, 2] - crease)) * (1 - smooth(1.94, 2.08, r[:, 1])))
        return w


def stance(horse):
    """How far each right leg stands from the mirror of the left, by height, to share one drawing."""
    J = horse.rest['joints']; out = {}
    for front, names in ((1, ['upperarm', 'lowerarm', 'hand']), (0, ['upperleg', 'lowerleg', 'foot'])):
        rows = []
        for n in names:
            l = next(v for k, v in J.items() if k.startswith(n + '_l_')); r = next(v for k, v in J.items() if k.startswith(n + '_r_')); rows.append((r[1], l[2] - r[2], l[1] - r[1]))
        out[front] = np.array(sorted(rows))
    return out


def parts(horse):
    """Which connected piece of the body each vertex belongs to; 0 is the skin, the rest lies inside the mouth."""
    I = horse.welded[horse.meshes[BODY]['indices']]; n = horse.weld_count
    return connected_components(coo_matrix((np.ones(len(I) * 2), (np.r_[I[:, 0], I[:, 1]], np.r_[I[:, 1], I[:, 2]])), (n, n)), False)[1][horse.welded]


class Relief:
    """Muscle height, in metres, at any point of the resting skin."""
    def __init__(self, horse, field, muscle):
        self.side, self.front = A.paint(**muscle); self.horse, self.field = horse, field
        body = horse.rest['parts'][BODY]['p']; self.shift = {}
        for front in (1, 0):
            L, R = field.limbs[(1, front)], field.limbs[(-1, front)]; y = L[:, 1]
            self.shift[front] = (y, L[:, 2] - np.interp(y, R[:, 1], R[:, 2]))
        # the skin over the mouth's inside, tongue and teeth has no muscle under it
        self.inside = parts(horse) > 0

    def canonical(self, p):
        z, y = p[:, 2].copy(), p[:, 1]; right = self.field.off_middle(p) < 0
        for front in (1, 0):
            yy, dz = self.shift[front]; m = right & ((z > .05) if front else (z < -.25))
            fade = 1 - smooth(.98, 1.30, y[m]); z[m] += np.interp(y[m], yy, dz) * fade
        return z, y

    def height(self, p, n, blur=None):
        """Muscle height at skin points `p` facing `n`."""
        side, front = self.canvas(blur); z, y = self.canonical(p); m = self.field.off_middle(p); lateral = np.sign(m) * n[:, 0]
        c = A.to_side(np.stack([z, y], 1)); s = A.sample(side, c[:, 0], c[:, 1])
        leg = 1 - smooth(.92, 1.06, y); ws = smooth(.02, .52, lateral); ws = ws * (1 - leg) + leg * (.55 + .45 * smooth(-.35, .35, lateral)) * smooth(.10, .45, np.abs(lateral))
        ws = ws * smooth(.002, np.where(self.field.head_weight(p) > .5, .022, .060), np.abs(m))     # both sides melt into the middle line: no step where left meets right
        # the back and the crest are seen edge-on from the side
        fc = A.to_front(np.stack([p[:, 0], y], 1)); f = A.sample(front, fc[:, 0], fc[:, 1])
        wf = smooth(.30, .75, n[:, 2]) * smooth(.50, .62, z) * smooth(.93, 1.0, y) * (1 - smooth(1.42, 1.58, y))
        return (s * ws * (1 - wf) + f * wf) / 1000

    _cache = None
    def canvas(self, blur):
        if not blur: return self.side, self.front
        if self._cache is None: self._cache = {}
        if blur not in self._cache:
            self._cache[blur] = [A.cv2.GaussianBlur(c, (0, 0), blur * A.S) for c in (self.side, self.front)]
        return self._cache[blur]


def smooth_normals(p, indices, share):
    a, b, c = (p[indices[:, k]] for k in range(3)); f = np.cross(b - a, c - a); n = np.zeros_like(p)
    for k in range(3): np.add.at(n, indices[:, k], f)
    return unit(share(n))


def relax(horse, p, weight, times):
    """Smooth away the small folds a new carriage pushes up, where `weight` allows."""
    I = horse.welded[horse.meshes[BODY]['indices']]; e = np.r_[I[:, [0, 1]], I[:, [1, 2]], I[:, [2, 0]]]; n = horse.weld_count; e = np.r_[e, e[:, ::-1]]; deg = np.maximum(np.bincount(e[:, 0], minlength=n), 1)[:, None]
    first = np.zeros(n, int); first[horse.welded] = np.arange(len(p)); q = p[first].copy(); w = weight[first][:, None]
    for k in range(times):
        for step in (.6, -.61 if k % 4 == 3 else 0):
            m = np.stack([np.bincount(e[:, 0], q[e[:, 1], c], n) for c in range(3)], 1) / deg; q += (m - q) * w * step
    return q[horse.welded]


def untangle(horse, p, area, rounds=8):
    """Where a changed neck folds the skin over itself, ease just that spot until it lies flat again."""
    I = horse.meshes[BODY]['indices']; W = horse.welded[I]; e = np.r_[W[:, [0, 1]], W[:, [1, 2]], W[:, [2, 0]]]; n = horse.weld_count; ok = area[I].all(1)
    for _ in range(rounds):
        a, b, c = (p[I[:, k]] for k in range(3)); f = unit(np.cross(b - a, c - a)); m = unit(smooth_normals(p, I, horse.share)[I].mean(1)); bad = ok & ((f * m).sum(1) < .62)
        if not bad.any(): break
        w = np.zeros(n); w[W[bad]] = 1
        for fall in (1, .8, .55, .3): q = w.copy(); np.maximum.at(q, e[:, 0], w[e[:, 1]] * fall); np.maximum.at(q, e[:, 1], w[e[:, 0]] * fall); w = q
        p = relax(horse, p, w[horse.welded] * area, 8)
    return p


def build(horse, breed):
    F = Field(horse, breed); body = horse.meshes[BODY]; r = [q['p'] for q in horse.rest['parts']]; F.prepare(r[BODY])
    base = [F.warp(r[i], F.carried['parts'][i]['p']) for i in range(5)]
    x, y, z = r[BODY].T; fold = np.exp(-(((z - .66) / .17) ** 2 + ((y - 1.40) / .19) ** 2) ** 2); base[BODY] = relax(horse, base[BODY], fold, 26)
    if breed['neck'].get('gullet'): base[BODY] = relax(horse, base[BODY], np.exp(-(((z - .94) / .085) ** 2 + ((y - 1.70) / .10) ** 2) ** 2) * (1 - .7 * F.head_weight(r[BODY])), 14)     # one soft bend from the jaw into the windpipe
    neck = (z > .30) & (z < 1.03) & (y > 1.10) & (parts(horse) == 0)
    if breed.get('frame'): base[BODY] = untangle(horse, base[BODY], neck)
    n0 = smooth_normals(r[BODY], body['indices'], horse.share); nb = smooth_normals(base[BODY], body['indices'], horse.share)
    R = Relief(horse, F, breed['muscle']); hgt = horse.share(R.height(r[BODY], n0, .011) * breed['relief'] * ~R.inside)
    skin = base[BODY] + nb * hgt[:, None]
    if breed.get('frame'): skin = untangle(horse, skin, neck, 4)
    out = dict(field=F, relief=R, rest=r, rest_normal=n0, base=base, base_normal=nb, height=hgt, skin=skin, normal=smooth_normals(skin, body['indices'], horse.share))
    out['relief_scale'] = breed['relief']; out['seat'] = F.warp(SEAT[None], (SEAT + F.move(SEAT[None])[0] if breed.get('frame') else SEAT)[None])[0]
    return out
