"""How he carries his neck. The maker's horse holds it out in front of him at every pace, as a racehorse does at the
finish; here it is set on high for standing, walk, trot and canter, and only the full gallop stretches it.

A carriage is a list of turns, one for each bone from the base of the neck up: (bone, degrees up, pivot). The pivot is a
place of the standing horse (height, distance ahead) or None for the bone's own joint; a pivot nearer to the withers than
the joint lets the base of the neck bend where a horse's neck bends, without pushing the crest into his back."""
import numpy as np
from glb import trs

LATERAL = np.array([1., 0, 0])


def rigid(axis, degrees, pivot):
    """a turn about a line through `pivot`; about LATERAL positive degrees lift what lies ahead of it"""
    a = -np.radians(degrees); x, y, z = axis; K = np.array([[0, -z, y], [z, 0, -x], [-y, x, 0]]); R = np.eye(3) + np.sin(a) * K + (1 - np.cos(a)) * K @ K; M = np.eye(4); M[:3, :3] = R; M[:3, 3] = pivot - R @ pivot; return M


def quat(R):
    w, v = np.linalg.eigh(np.array([[R[0, 0] - R[1, 1] - R[2, 2], 0, 0, 0], [R[0, 1] + R[1, 0], R[1, 1] - R[0, 0] - R[2, 2], 0, 0], [R[0, 2] + R[2, 0], R[1, 2] + R[2, 1], R[2, 2] - R[0, 0] - R[1, 1], 0], [R[2, 1] - R[1, 2], R[0, 2] - R[2, 0], R[1, 0] - R[0, 1], R[0, 0] + R[1, 1] + R[2, 2]]]) / 3, UPLO='L'); q = v[:, -1]; return q * np.sign(q[3] or 1)


def put(g, pose, n, F):
    """the rigid move F, in the frame of the parent, on top of what the pose already does with node n"""
    node = g.j['nodes'][n]; p = pose.setdefault(n, {}); t = np.asarray(p.get('translation', node.get('translation', [0, 0, 0])), float); q = np.asarray(p.get('rotation', node.get('rotation', [0, 0, 0, 1])), float); L = trs([0, 0, 0], q / np.linalg.norm(q), [1, 1, 1])[:3, :3]
    p['translation'] = F[:3, :3] @ t + F[:3, 3]; p['rotation'] = quat(F[:3, :3] @ L); return pose


def turns(g, pose, bends):
    """for every bone of `bends` its move in the frame of its parent, worked out on the horse as `pose` has him"""
    out = {}; now = {k: {a: np.array(b, float) for a, b in v.items()} for k, v in pose.items()}; below = np.eye(4)
    for name, degrees, pivot in bends:                     # from the base up; a pivot moves along with what is below it
        n = g.node(name); W = g.world(now); at = W[n][:3, 3] if pivot is None else (below @ [0, *pivot, 1])[:3]; M = rigid(LATERAL, degrees, at); Wp = W[g.par[n]]; s = np.cbrt(np.linalg.det(Wp[:3, :3])); Q = Wp.copy(); Q[:3, :3] /= s
        F = np.linalg.inv(Q) @ M @ Q; F[:3, 3] /= s; out[n] = F; below = M @ below; put(g, now, n, F)
    return out, now


# Standing, and for every pace how much of it is laid on the maker's movement: (the three bones that lift the neck, the
# three that bring the face down again). Neck above level, on the average of a stride: stand 61, walk 52, trot 57,
# canter 50 degrees; at the gallop he may stretch it as the maker has it. Measured by tools/akhal/angles.py.
STANDING = [('DEF-neck_01', 5, (1.30, .74)), ('DEF-neck_02', 8, (1.40, .80)), ('DEF-neck_03', 6, None), ('DEF-neck_04', -2, None), ('DEF-neck_05', -9, None), ('DEF-head', -27, None)]
PACES = dict(stand=(1., 1.), walk=(.55, .55), trot=(.80, .80), canter=(1.64, 1.07), gallop=(0., 0.), jump=(.8, .6))

ease = lambda x: (lambda t: t * t * (3 - 2 * t))(np.clip(x, 0, 1))


def bends(pace): return [(n, a * PACES[pace][k > 2], p) for k, (n, a, p) in enumerate(STANDING)]


def _line(P, along, up, lo, hi, step, wide=.022):
    """the outline of the middle of the horse: for every step of `along` the farthest point in the direction `up`"""
    a, b = P[:, abs(along)], P[:, abs(up)] * np.sign(up); mid = np.abs(P[:, 0]) < wide; out = []
    for q in np.arange(lo, hi, step):
        m = np.flatnonzero(mid & (np.abs(a - q) < step))
        if len(m): i = m[np.argmax(b[m])]; out.append(P[i])
    return np.array(out)


def _smooth(L, s, sigma):
    w = np.exp(-.5 * ((s[:, None] - s[None]) / sigma) ** 2); w /= w.sum(1, keepdims=True); one = np.c_[np.ones_like(s), s]; k = np.linalg.lstsq(one, L, rcond=None)[0]; return one @ k + w @ (L - one @ k)


def _carry(P, line, move, reach):
    """points near the line follow it, less and less with the distance"""
    d2 = ((P[:, None, 1:] - line[None, :, 1:]) ** 2).sum(2) + (.55 * P[:, None, 0]) ** 2; k = d2.argmin(1); d = np.sqrt(d2.min(1)); w = np.exp(-.5 * (d2 - d2.min(1, keepdims=True)) / .02 ** 2); w /= w.sum(1, keepdims=True); return (w @ move) * ease(1 - d / reach)[:, None]


def shape(P):
    """on the standing horse with his neck up: one line from the back over the withers to the poll without a step, and an
    underside that is softly curved instead of straight, the neck a little slimmer toward the head"""
    crest = _line(P, 2, 1, .30, 1.03, .012); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(crest[:, 1:], axis=0), axis=1))]; fine = _smooth(crest, s, .018); goal = _smooth(crest, s, .085); move = goal - fine; move[:, 0] = 0; end = ease((s - .02) / .12) * ease((s[-1] - s) / .10); out = P + _carry(P, fine, move * end[:, None], .20)
    front = _line(out, 1, 2, 1.16, 1.66, .012); u = np.linspace(0, 1, len(front)); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(front[:, 1:], axis=0), axis=1))]; back = np.zeros_like(front); back[:, 2] = -.017 * np.sin(np.pi * ease(u)) ** 1.3; return out + _carry(out, _smooth(front, s, .018), back, .17)
