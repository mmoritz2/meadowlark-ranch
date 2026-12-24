"""The skeleton of the Akhal-Teke as movements are made on it: a trunk that is moved freely, four legs whose joints are
worked out from where the hoof is, helper bones that follow as they do in the maker's own trot and gallop.

Everything is said as a turn AWAY FROM THE STANDING HORSE, in the axes of the world (+X his left, +Y up, +Z ahead), so no
bone's own axes matter. A leg is a flat figure that swings ahead and back; `pitch` is in degrees, ahead is positive."""
import pathlib
import numpy as np
from glb import Glb, skinned
from horse import WORK

FILE = pathlib.Path(__file__).resolve().parents[2] / 'assets/models/akhal/akhal.glb'; FIRST = WORK / 'first.glb'          # the first packed file still holds the maker's trot and gallop
FEET = ('FL', 'FR', 'HL', 'HR')
FORE = ('scapula', 'humerus', 'radius', 'metacarpus', 'fore_pastern', 'fore_hoof'); HIND = ('femur', 'tibia', 'metatarsus', 'hind_pastern', 'hind_hoof')
rad = np.radians


def Rx(a): c, s = np.cos(a), np.sin(a); return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])
def Ry(a): c, s = np.cos(a), np.sin(a); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
def Rz(a): c, s = np.cos(a), np.sin(a); return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])
def ahead(deg): return Rx(-rad(deg))                      # what hangs down swings ahead; what points ahead goes up
def bearing(v): return np.degrees(np.arctan2(v[2], -v[1]))   # 0 hangs straight down, + ahead


def quat(R):
    """rotation matrix to x y z w"""
    t = np.trace(R); i = int(np.argmax([R[0, 0], R[1, 1], R[2, 2], t]))
    if i == 3: q = np.array([R[2, 1] - R[1, 2], R[0, 2] - R[2, 0], R[1, 0] - R[0, 1], 1 + t])
    else: j, k = (i + 1) % 3, (i + 2) % 3; q = np.zeros(4); q[i] = 1 - t + 2 * R[i, i]; q[j] = R[j, i] + R[i, j]; q[k] = R[k, i] + R[i, k]; q[3] = R[k, j] - R[j, k]
    return q / np.linalg.norm(q)


def nearest(a, b):
    """the smallest turn that brings the direction a onto b"""
    a, b = a / np.linalg.norm(a), b / np.linalg.norm(b); v = np.cross(a, b); c = a @ b; K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + K + K @ K / (1 + c)


class Rig:
    def __init__(self, file=FIRST):
        g = self.g = Glb(file); a = g.j['meshes'][0]['primitives'][0]['attributes']; self.P = g.get(a['POSITION']).astype(float); self.J = g.get(a['JOINTS_0']).astype(int); W = g.get(a['WEIGHTS_0']); self.W = W / W.sum(1, keepdims=True); self.ib = g.get(g.j['skins'][0]['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1); self.joints = g.j['skins'][0]['joints']
        self.name = [g.name(i).replace('DEF-', '') for i in range(len(self.joints))]; self.i = {n: k for k, n in enumerate(self.name)}; n = len(self.name); W = g.world(); self.M0 = np.stack([W[k] for k in range(n)]); self.p0 = self.M0[:, :3, 3].copy(); s = np.linalg.norm(self.M0[:, :3, :3], axis=1); self.R0 = self.M0[:, :3, :3] / s[:, None]; self.up = [g.par.get(k, -1) if g.par.get(k, -1) < n else -1 for k in range(n)]
        self.order = []; todo = [k for k in range(n) if self.up[k] < 0]
        while todo: k = todo.pop(0); self.order.append(k); todo += [c for c in range(n) if self.up[c] == k]
        i = self.i; self.chain = {f: [i[f'{b}.{f[1]}'] for b in (FORE if f[0] == 'F' else HIND)] for f in FEET}; self.stand = skinned(self.P, self.P, self.J, self.W, self.M0 @ self.ib)[0]
        # the sole: its lowest points on the standing horse, the toe and the heel among them
        self.sole = {}; self.toe = {}; self.heel = {}; self.hoofskin = {}
        for f in FEET:
            h = self.chain[f][-1]; share = (self.W * (self.J == h)).sum(1); k = np.flatnonzero(share > .6); self.hoofskin[f] = k; q = self.stand[k]; q = q[q[:, 1] < .007]; z = q[:, 2]; mid = np.median(q[:, 0]); self.sole[f] = q; self.toe[f] = np.array([mid, 0, z.max() - .006]); self.heel[f] = np.array([mid, 0, z.min() + .006])
        # helper bones that look at a place on the upper arm (read off the maker's clips, where they do so exactly)
        def point(s, p): h = i['humerus.' + s]; return self.R0[h] @ np.array(p)
        self.aim = {i['pectoral.L']: (i['humerus.L'], point('L', [.0344, .3103, .0196])), i['pectoral.R']: (i['humerus.R'], point('R', [-.0356, .3240, .0172]))}
        # the loose skin behind the elbow slides along with it (elbow.py gives it to these two)
        self.slide = {i['girth.' + s]: (i['radius.' + s], self.p0[i['radius.' + s]] + [side * .05, -.01, -.12]) for s, side in (('L', 1), ('R', -1))}
        self.part = {i[f'{a}_helper.{s}']: i[f'{b}.{s}'] for a, b in (('elbow', 'radius'), ('shoulder', 'humerus')) for s in 'LR'}   # these go three quarters of the way with the bone beside them

    def rest(self, a, b): return self.p0[self.i[b] if isinstance(b, str) else b] - self.p0[self.i[a] if isinstance(a, str) else a]


class Pose:
    """one moment. D[k] = how bone k is turned away from standing, p[k] = where it is"""
    def __init__(self, rig): self.r = rig; self.own = {}; self.free = {}; self.off = {}; self.scale = {}; self.root = np.zeros(3); self.D = {}; self.p = {}
    def bend(self, name, up=0., left=0., roll=0.): k = self.r.i[name]; self.own[k] = Rz(rad(roll)) @ Ry(rad(left)) @ Rx(-rad(up)) @ self.own.get(k, np.eye(3)); return self    # up: what lies ahead of the bone rises; left: goes to his left; roll: left side up
    def shift(self, name, v): k = self.r.i[name]; self.off[k] = self.off.get(k, 0) + np.asarray(v, float); return self

    def solve(self, only=None):
        r = self.r; D, p = self.D, self.p
        for k in r.order:
            u = r.up[k]; Du = np.eye(3) if u < 0 else D[u]
            p[k] = r.p0[k] + self.root + self.off.get(k, 0) if u < 0 else p[u] + Du @ (r.p0[k] - r.p0[u] + self.off.get(k, 0))
            if k in self.free: D[k] = self.free[k]
            elif k in r.part and r.part[k] in self.free: E = self.free[r.part[k]]; D[k] = Du @ _power(Du.T @ E, .75)
            else: D[k] = Du @ self.own.get(k, _ONE)
        for k, (h, q) in r.aim.items():
            if h in D: u = r.up[k]; at = D[u].T @ (p[h] + D[h] @ q - p[k]); D[k] = D[u] @ nearest(r.p0[h] + q - r.p0[k], at)
        for k, (h, c) in r.slide.items():
            if h in D: u = r.up[k]; go = D[u].T @ (p[h] + D[h] @ (c - r.p0[h]) - p[u]) - (c - r.p0[u]); D[k] = D[u]; p[k] = p[u] + D[u] @ (r.p0[k] - r.p0[u] + SLIDE * go)
        return self

    def locals(self):
        """per bone its own turn and place as the file wants them: rotation x y z w in the parent's frame, translation"""
        r = self.r; q = np.zeros((len(r.name), 4)); t = np.zeros((len(r.name), 3))
        for k in range(len(r.name)):
            u = r.up[k]; R = self.D[k] @ r.R0[k]; U = np.eye(3) if u < 0 else self.D[u] @ r.R0[u]; q[k] = quat(U.T @ R); t[k] = U.T @ (self.p[k] - (0 if u < 0 else self.p[u]))
        return q, t

    def matrices(self): r = self.r; M = np.tile(np.eye(4), (len(r.name), 1, 1)); M[:, :3, :3] = np.stack([self.D[k] @ r.R0[k] for k in range(len(r.name))]) * np.linalg.norm(r.M0[:, :3, :3], axis=1)[:, None]; M[:, :3, 3] = np.stack([self.p[k] for k in range(len(r.name))]); return M
    def skin(self, pick=None): r = self.r; k = slice(None) if pick is None else pick; return skinned(r.P[k], r.P[k], r.J[k], r.W[k], self.matrices() @ r.ib)[0]


_ONE = np.eye(3); SLIDE = np.array([.5, .80, .92])         # how much of the elbow's way its skin goes


def _power(R, w):
    c = np.clip((np.trace(R) - 1) / 2, -1, 1); a = np.arccos(c)
    if a < 1e-7: return R
    v = np.array([R[2, 1] - R[1, 2], R[0, 2] - R[2, 0], R[1, 0] - R[0, 1]]); v /= np.linalg.norm(v); K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); b = a * w; return np.eye(3) + np.sin(b) * K + (1 - np.cos(b)) * K @ K


class Leg:
    """the joints of one leg. Turns are measured from the standing horse: 0 everywhere is how he stands."""
    def __init__(self, rig, foot):
        r = self.r = rig; self.f = foot; self.fore = foot[0] == 'F'; c = self.k = rig.chain[foot]; p = rig.p0
        if self.fore: _, h, ra, m, pa, ho = c; self.up, self.r1, self.m1 = p[ra] - p[h], p[m] - p[ra], p[pa] - p[m]; self.root = h
        else: h, ti, m, pa, ho = c; self.f1, self.t1, self.m1 = p[ti] - p[h], p[m] - p[ti], p[pa] - p[m]; self.root = h
        self.pa = p[ho] - p[pa]; self.hoof = ho; self.pastern = pa; self.x0 = (p[pa] - p[self.root])[0]

    def place(self, hoofD, spot, toe=False):
        """where the hoof bone is when the middle of the sole (or the toe) is at `spot`, the hoof turned by hoofD"""
        r = self.r; h = r.p0[self.hoof]; s = r.toe[self.f] if toe else (r.toe[self.f] + r.heel[self.f]) / 2; return spot + hoofD @ (h - s)

    def reach(self, S, H, pastern, bend, yaw=0., hock=0.):
        """S: shoulder or hip joint, H: the hoof bone, pastern: its turn; `bend` = how far the knee is folded (foreleg), `hock` =
        cannon ahead of the thigh (hind leg). Gives the turns (upper, lower, cannon), the lean and how far the leg is overdrawn."""
        lean = 0.; Y = Ry(rad(yaw))
        for _ in range(5):
            F = H - Y @ Rz(lean) @ ahead(pastern) @ self.pa; v = Y.T @ (F - S)
            lean = _lean(v[0], v[1], self.x0)
        d = Rz(-lean) @ v; d2 = np.array([0, d[1], d[2]])
        flat = lambda w: np.array([0, w[1], w[2]])
        if self.fore: a, b = flat(self.up), flat(self.r1) + ahead(-bend) @ flat(self.m1); back = 1
        else: a, b = flat(self.f1) + ahead(hock) @ flat(self.m1), flat(self.t1); back = -1
        la, lb, ld = np.linalg.norm(a), np.linalg.norm(b), np.linalg.norm(d2); over = max(0., ld - (la + lb) * .9995); ld = min(ld, (la + lb) * .9995); A = np.degrees(np.arccos(np.clip((la * la + ld * ld - lb * lb) / (2 * la * ld), -1, 1))); one = bearing(d2) - back * A; upper = one - bearing(a); rest = d2 / np.linalg.norm(d2) * ld - ahead(upper) @ a; lower = _turn(bearing(rest) - bearing(b)); upper = _turn(upper)
        return (upper, lower, lower - bend if self.fore else upper + hock), np.degrees(lean), over

    def lay(self, pose, turns, lean=0., yaw=0., hoof=None):
        """puts the turns (upper, lower, cannon, pastern, hoof) on the pose; `hoof` = a whole turn of its own instead"""
        T = Ry(rad(yaw)) @ Rz(rad(lean)); k = self.k[1:] if self.fore else self.k
        for b, a in zip(k, turns): pose.free[b] = T @ ahead(a)
        if hoof is not None: pose.free[k[-1]] = hoof
        return pose

    def joints(self, S, turns, lean=0., yaw=0.):
        """places of elbow/stifle, knee/hock, fetlock, hoof bone for these turns"""
        T = Ry(rad(yaw)) @ Rz(rad(lean)); seg = (self.up, self.r1, self.m1, self.pa) if self.fore else (self.f1, self.t1, self.m1, self.pa); p = S; out = []
        for v, a in zip(seg, turns): p = p + T @ ahead(a) @ v; out.append(p)
        return out


def _turn(a): return (a + 180) % 360 - 180


def _lean(x, y, x0):
    """the turn about the long axis that brings a point at x, y (below the joint) into the plane at x0"""
    q = np.hypot(x, y); return np.arctan2(x, -y) - np.arcsin(np.clip(x0 / max(q, 1e-9), -1, 1))
