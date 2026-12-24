"""Standing: a loop of sixteen seconds in which he breathes, shifts his weight, rests a hind leg on its toe, looks about,
turns an ear, swishes his tail. And what the face does: eyelids and chewing, taken from the maker's own 'Chewing'."""
import numpy as np
from motion_rig import quat, Rx, Ry, Rz, rad
from motion_act import Act, Track, Stand

MOUTH = ('jaw', 'tongue', 'lip_', 'chin', 'cheek', 'nostril', 'larynx')
_source = None


def source():
    """the maker's file (large, not in the repo) and his chewing"""
    global _source
    if _source is None: from glb import Glb; from horse import SOURCE; g = Glb(SOURCE); _source = g, g.clip('Chewing')
    return _source


def _local(g, i, pose): M = g.local(i, pose); R = M[:3, :3]; return R / np.linalg.norm(R, axis=0), M[:3, 3]


def lids(rig):
    """for each eyelid its turn when it is shut (x y z, away from open)"""
    g, c = source(); out = {}; ts = np.arange(0, 9.4, 1 / 60); ps = [g.pose(c, t) for t in ts]
    for n in ('lid_upper.L', 'lid_lower.L', 'lid_upper.R', 'lid_lower.R'):
        i = g.node('DEF-' + n); R0 = _local(g, i, ps[0])[0]; q = np.array([quat(R0.T @ _local(g, i, p)[0]) for p in ps]); q *= np.sign(q[:, 3:]); k = np.argmin(q[:, 3]); out[str(rig.i[n])] = [round(float(v), 5) for v in q[k, :3]]
    return out


def chewing(rig):
    """t -> {bone: (turn, shift)} of the mouth, away from closed"""
    g, c = source(); names = [n for n in rig.name if any(k in n for k in MOUTH)]; rest = g.pose(c, 0); first = {n: _local(g, g.node('DEF-' + n), rest) for n in names}
    def at(t, w):
        p = g.pose(c, .02 + t % 3.98); out = {}                # the chews of the first four seconds
        for n in names:
            R, x = _local(g, g.node('DEF-' + n), p); R0, x0 = first[n]; q = quat(R0.T @ R); q *= np.sign(q[3]) or 1; q = np.r_[q[:3] * w, 1 - w + w * q[3]]; out[rig.i[n]] = (q / np.linalg.norm(q), (x - x0) * w)
        return out
    return at


class Idle(Act):
    seconds = 16.; frames = 160

    def make(self):
        T = self.seconds; self.breath = Track(*[(i * T / 10, 1. if i % 2 else 0.) for i in range(11)], blur=.35)
        self.side = Track((0, .008), (3.2, .014), (5.2, .020), (6.6, .030), (12.4, .030), (14.2, .012), (T, .008), blur=.3); self.up = Track((0, 0), (5.2, 0), (6.8, -.012), (12.4, -.012), (14.0, 0), (T, 0), blur=.25); self.hip = Track((0, 0), (5.4, 0), (6.8, 5.2), (9.5, 5.6), (12.5, 5.2), (13.8, 0), (T, 0), blur=.25); self.ahead = Track((0, 0), (5.0, .004), (6.8, -.008), (12.4, -.008), (14.4, 0), (T, 0), blur=.3)
        self.neck = Track((0, 61), (1.6, 61.8), (3.6, 60.2), (5.6, 61.2), (8.2, 58.2), (11.2, 57.8), (13.4, 61.8), (T, 61), blur=.35); self.face = Track((0, 42.5), (2, 43.3), (4, 41.8), (8, 41.0), (11, 41.6), (13.4, 43.6), (T, 42.5), blur=.35); self.look = Track((0, 0), (1.7, 0), (2.7, 11), (4.3, 12), (5.6, 1), (8.6, -2), (9.6, -11), (11.4, -10), (12.6, 1), (T, 0), blur=.22); self.tilt = Track((0, 0), (2.8, -1.6), (5.6, 0), (9.8, 1.6), (12.6, 0), (T, 0), blur=.3)
        ear = lambda *k: Track((0, 0), *k, (T, 0), blur=.05); self.ears = {'L': ear((2.4, -2), (6.8, 3), (7.1, 10), (7.5, 3), (12, 0)), 'R': ear((2.6, 0), (4.6, 9), (4.95, 1), (10.0, -2), (12, 2))}; self.earturn = {'L': ear((1.2, 0), (1.55, 24), (2.5, 20), (2.8, 2), (7.0, 0), (7.25, 34), (9.2, 30), (9.6, 0), (12.9, 0), (13.1, 14), (13.4, 0)), 'R': ear((4.4, 0), (4.7, -26), (6.2, -22), (6.6, 0), (10.6, 0), (10.9, -30), (12.2, -26), (12.6, 0))}
        self.legs['HR'] = [Stand(-9, 5.55, off=.2, most=20), (5.86, [5, -8, 5, -14, -26]), Stand(6.15, 12.75, z=.075, tip=lambda t: 27. - 27 * max(0, 1 - (t - 6.15) / .1) * 0), (13.02, [6, -9, 6, -12, -24]), Stand(13.36, 99)]

    @staticmethod
    def swish(t, b):
        s = 16 * t; w = lambda c, r: np.exp(-((s - c) / r) ** 2); a = (1.4 + .5 * b) * np.sin(2 * np.pi * (4 * t - .05 * b)) + (5 + 2.6 * b) * (w(3.3 + .035 * b, .33) - .9 * w(4.0 + .035 * b, .36) + .3 * w(4.7 + .035 * b, .4)) + (4 + 2.4 * b) * (-w(10.6 + .035 * b, .34) + .8 * w(11.3 + .035 * b, .38)); return Ry(rad(np.clip(a, -34, 34)))


def stand(rig, book, tail): a = Idle(rig, tail); book.add('Stand', a.poses(loop=True), a.seconds, True)


def mouth(rig):
    """he tears and chews while he grazes"""
    chew = chewing(rig); on = Track((0, 0), (1.7, 0), (2.1, 1), (5.3, 1), (6.4, .6), (7.2, 0), blur=.12); return lambda t: chew(t, on(t))
