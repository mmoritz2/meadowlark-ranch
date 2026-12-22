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


class Field:
    """Smooth breed deformation. `r` resting points, `p` the same points as carried."""
    def __init__(self, horse, breed):
        self.b, self.h = breed, horse
        self.lift = dict(zip(CARRIAGE, breed['carriage'])); self.carried = horse.pose(self.lift)
        J0 = horse.rest['joints']
        # neck axis: one straight line through the resting neck, so nothing can crease
        self.root0, end = np.array([.50, 1.50]), J0['head_019'][[2, 1]] + [-.02, .0]
        self.len0 = np.linalg.norm(end - self.root0); self.tan0 = (end - self.root0) / self.len0; self.dorsal0 = np.array([-self.tan0[1], self.tan0[0]])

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
        line = A.curve(self.b['topline'], False, 60); a = self.turn(T); dz, dy = self.dorsal0; d = np.stack([np.cos(a) * dz - np.sin(a) * dy, np.sin(a) * dz + np.cos(a) * dy], 1)
        rel = line[None] - P[:, None]; along = (rel * d[:, None]).sum(2); off = np.abs(rel[..., 0] * d[:, None, 1] - rel[..., 1] * d[:, None, 0]); i = off.argmin(1)
        grow = np.where(off.min(1) < .02, along[np.arange(len(T)), i], 0); u = np.linspace(T[0], T[-1], 60)
        k = np.exp(-((u[:, None] - T[None]) / .045) ** 2); self.arch_t = np.r_[T[0] - .1, u, T[-1] + .1]; self.arch = np.r_[0, (k @ grow) / k.sum(1), 0]; self.arch_h = np.r_[H[0], (k @ H) / k.sum(1), H[-1]]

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
        # the whole crest follows one drawn arch, fading to nothing at the middle of the neck
        rise = np.interp(t, self.arch_t, self.arch); k = np.clip(h / np.interp(t, self.arch_t, self.arch_h), 0, 1.15); q_ = q_ + rise * k * k * (2 - k * .9) / 1.1 * smooth(1.50, 1.62, y + .35 * smooth(.2, .6, t))
        q[:, 1] += q_ * dy; q[:, 2] += q_ * dz
        q[:, 0] += w * (prof(n['side'], t) - 1) * x * (1 - .25 * smooth(.10, .2, h))
        # --- trunk ------------------------------------------------------------
        trunk = smooth(.95, 1.10, y)
        chest = smooth(.25, .52, z) * (1 - smooth(1.42, 1.62, y)) * smooth(.92, 1.08, y) * (1 - smooth(.78, .95, z))
        q[:, 0] += chest * (b['chest']['wide'] - 1) * x
        q[:, 2] += b['chest']['deep'] * chest * smooth(.55, .74, z) * g(y, 1.24, .17)
        q[:, 1] -= b['chest']['deep'] * .5 * chest * g(y, 1.05, .12) * (1 - smooth(.13, .20, np.abs(x)) * .9)
        ribs = smooth(-.52, -.12, z) * (1 - smooth(.22, .48, z)) * trunk * (1 - smooth(1.52, 1.68, y))
        q[:, 0] += ribs * (b['barrel']['wide'] - 1) * x
        q[:, 1] -= b['barrel']['deep'] * smooth(-.56, -.24, z) * (1 - smooth(.12, .42, z)) * (1 - smooth(1.08, 1.42, y)) * smooth(.86, 1.0, y)
        hind = smooth(.30, .52, -z) * smooth(1.0, 1.16, y); k = b['quarters']
        q[:, 0] += hind * (k['wide'] - 1) * x * (1 - .5 * smooth(1.60, 1.70, y))
        q[:, 1] += k['round'] * g(z, -.62, .22) * smooth(1.48, 1.66, y)
        q[:, 2] -= k['back'] * smooth(.80, .95, -z) * g(y, 1.30, .22)
        q[:, 1] += b['dock'] * smooth(.76, .95, -z) * smooth(1.40, 1.55, y)
        # --- legs -------------------------------------------------------------
        L = b['legs']; J = self.h.rest['joints']
        for s in (1, -1):
            for front in (1, 0):
                pts = self.limbs[(s, front)]
                cz = np.interp(y, pts[:, 1], pts[:, 2]); cx = np.interp(y, pts[:, 1], pts[:, 0])
                near = (side == s) * (1 - smooth(.13, .21, np.abs(z - cz)))
                near = near * ((z > -.1) if front else (z < -.1))
                if front:
                    f = np.interp(y, [0, .07, .12, .20, .30, .46, .565, .66, .84, 1.0, 1.10], [L['hoof'], L['hoof'], L['fetlock'], L['fetlock'], L['cannon'], L['cannon'], L['knee'], (L['knee'] + L['arm']) / 2, L['arm'], L['arm'], 1])
                else:
                    f = np.interp(y, [0, .07, .12, .20, .30, .50, .64, .74, .86, .98, 1.12], [L['hoof'], L['hoof'], L['fetlock'], L['fetlock'], L['cannon'], L['cannon'], L['hock'], (L['hock'] + L['gaskin']) / 2, L['gaskin'], L['gaskin'], 1])
                q[:, 0] += near * (f - 1) * (x - cx); q[:, 2] += near * (f - 1) * (z - cz)
        # --- head -------------------------------------------------------------
        k = b['head']
        w = self.head_weight(r)
        l = (r - self.head0) @ self.face0.T           # along face, across, out of the forehead
        d = np.zeros_like(l); a = l[:, 0]
        d[:, 0] = (k['length'] - 1) * a
        wide = np.interp(a, [-.05, .10, .26, .42, .52], [k['width'], k['jowl'], k['width'], k['muzzle'], k['muzzle']])
        d[:, 1] = (wide - 1) * l[:, 1]
        d[:, 2] = (np.interp(a, [-.05, .10, .26, .42, .52], [1, k['jowl'], 1, k['muzzle'], k['muzzle']]) - 1) * l[:, 2] + k['dish'] * g(a, .28, .13) * smooth(.0, .05, l[:, 2])
        for bone in ('ear_01_l_051', 'ear_01_r_055'):
            c = (J[bone] - self.head0) @ self.face0.T; e = smooth(.0, .035, (l - c) @ self.ear_dir[bone]) * smooth(.10, .07, np.linalg.norm(l - c - self.ear_dir[bone] * .07, axis=1))
            d += e[:, None] * (k['ears'] - 1) * (l - c)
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
        self.head0 = J['head_019'].copy()
        nose = body_r[z.argmax()]; f = nose - self.head0; f /= np.linalg.norm(f); lateral = J['eye_l_059'] - J['eye_r_063']; lateral -= f * (lateral @ f); lateral /= np.linalg.norm(lateral)
        self.face0 = np.stack([f, lateral, np.cross(f, lateral) * np.sign(np.cross(f, lateral)[1])])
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
        return smooth(-.02, .10, l[:, 0] + .35 * np.maximum(0, l[:, 2]) + .0) * (r[:, 2] > .8)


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


def build(horse, breed):
    F = Field(horse, breed); body = horse.meshes[BODY]; r = [q['p'] for q in horse.rest['parts']]; F.prepare(r[BODY])
    base = [F.warp(r[i], F.carried['parts'][i]['p']) for i in range(5)]
    x, y, z = r[BODY].T; fold = np.exp(-(((z - .66) / .17) ** 2 + ((y - 1.40) / .19) ** 2) ** 2); base[BODY] = relax(horse, base[BODY], fold, 26)
    n0 = smooth_normals(r[BODY], body['indices'], horse.share); nb = smooth_normals(base[BODY], body['indices'], horse.share)
    R = Relief(horse, F, breed['muscle']); hgt = horse.share(R.height(r[BODY], n0, .011) * breed['relief'] * ~R.inside)
    skin = base[BODY] + nb * hgt[:, None]
    out = dict(field=F, relief=R, rest=r, rest_normal=n0, base=base, base_normal=nb, height=hgt, skin=skin, normal=smooth_normals(skin, body['indices'], horse.share))
    out['relief_scale'] = breed['relief']; out['seat'] = F.warp(SEAT[None], SEAT[None])[0]
    return out
