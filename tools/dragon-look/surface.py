"""Finding places on the skin: nearest point, walking over it, shooting at it, and the named places
of the animal (landmarks) that every horn, plate and wing is measured from. No vertex numbers."""
import json
import numpy as np
from scipy.spatial import cKDTree
from body import *


class Surface:
    """The skin as a thing you can touch. `p` skin points, `n` normals, `i` triangles, `part` 0 = outside."""
    def __init__(self, body, count=520000, seed=3):
        self.b = body; I = body.I[(body.part[body.I] == 0).all(1)]; S, N = body.skin, body.normal; self.S, self.N = S, N
        A = np.linalg.norm(np.cross(S[I[:, 1]] - S[I[:, 0]], S[I[:, 2]] - S[I[:, 0]]), axis=1); r = np.random.default_rng(seed)
        # small triangles hold the face; give them their share by the square root of their size
        w = np.sqrt(A); t = r.choice(len(I), count, p=w / w.sum()); u = r.random((count, 2)); f = u.sum(1) > 1; u[f] = 1 - u[f]; bary = np.c_[1 - u.sum(1), u]
        self.V = I[t]; self.bary = bary; self.q = np.einsum('nk,nkj->nj', bary, S[self.V]); self.qn = unit(np.einsum('nk,nkj->nj', bary, N[self.V])); self.tree = cKDTree(self.q); self.I = I
        self.qmid = np.einsum('nk,nk->n', bary, body.mid[self.V]); m = body.H.meshes[BODY]; self.mj, self.mw = m['joints'], m['weights']

    def nearest(self, p, side=None):
        """Point on the skin next to p, its normal, and which sample it was."""
        p = np.atleast_2d(np.asarray(p, float)); d, k = self.tree.query(p, k=6); w = 1 / (d + 1e-3) ** 2; w /= w.sum(1, keepdims=True); n = unit((self.qn[k] * w[..., None]).sum(1)); s = (self.q[k] * w[..., None]).sum(1)
        return p - ((p - s) * n).sum(1, keepdims=True) * n, n, k[:, 0]

    def walk(self, p, d, dist, step=.006):
        """Go `dist` metres over the skin from p, setting out along d; returns every point passed, normals too."""
        p, n, _ = self.nearest(p); p, n = p[0], n[0]; d = np.asarray(d, float); out, ns, at = [p], [n], [0.]; gone = 0
        while gone < dist - 1e-9:
            s = min(step, dist - gone); d = unit(d - n * (d @ n)); q, m, _ = self.nearest(p + d * s); d = unit(q[0] - p); p, n = q[0], m[0]; gone += s; out.append(p); ns.append(n); at.append(gone)
        return np.array(out), np.array(ns), np.array(at)

    def ray(self, o, d):
        """First and last skin met from o along d."""
        o, d = np.asarray(o, float), unit(np.asarray(d, float)); A, B, C = (self.S[self.I[:, k]] for k in range(3)); e1, e2 = B - A, C - A; h = np.cross(d, e2); a = (e1 * h).sum(1); ok = np.abs(a) > 1e-12; f = 1 / np.where(ok, a, 1); s = o - A; u = f * (s * h).sum(1); q = np.cross(s, e1); v = f * (q @ d); t = f * (e2 * q).sum(1)
        t = np.sort(t[ok & (u >= -1e-6) & (v >= -1e-6) & (u + v <= 1 + 1e-6) & (t > 1e-6)]); return o + t[:, None] * d

    def weights(self, p, spread=0.0, inside=None):
        """The skin's own joint weights at p, dense over all joints."""
        p = np.atleast_2d(p); _, k = self.tree.query(p, k=8 if spread == 0 else 60); out = np.zeros((len(p), len(self.b.H.joints)))
        d = np.linalg.norm(self.q[k] - p[:, None], axis=2); w = 1 / (d + .003 + spread) ** 2; w /= w.sum(1, keepdims=True)
        for c in range(k.shape[1]):
            V, B = self.V[k[:, c]], self.bary[k[:, c]]
            for j in range(3):
                for q in range(4): np.add.at(out, (np.arange(len(p)), self.mj[V[:, j], q]), w[:, c] * B[:, j] * self.mw[V[:, j], q])
        return out / out.sum(1, keepdims=True)

    def middle(self, want):
        """The line where left meets right, as an ordered path; `want(points)` picks the stretch."""
        S, I, m = self.S, self.I, self.b.mid; out = []
        for a, b in ((0, 1), (1, 2), (2, 0)):
            u, v = I[:, a], I[:, b]; c = (m[u] <= 0) != (m[v] <= 0); t = m[u][c] / (m[u][c] - m[v][c]); out.append(S[u][c] + (S[v][c] - S[u][c]) * t[:, None])
        q = np.concatenate(out); return q[want(q)]


def path(points, centre, step=.012, smooth_by=.03, turn=1):
    """Order loose points of one bent line by the way they lie round `centre` (y, z), evenly spaced and calmed."""
    a = np.unwrap(np.sort(np.arctan2(points[:, 1] - centre[0], points[:, 2] - centre[1]) * -turn)); o = np.argsort(np.arctan2(points[:, 1] - centre[0], points[:, 2] - centre[1]) * -turn); P = points[o]
    bins = np.arange(a[0], a[-1], .02); L = np.array([P[(a >= q) & (a < q + .02)].mean(0) for q in bins if ((a >= q) & (a < q + .02)).any()])
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(L, axis=0), axis=1))]; u = np.arange(0, s[-1], step); F = np.stack([np.interp(u, s, L[:, k]) for k in range(3)], 1)
    k = np.exp(-((u[:, None] - u[None]) / smooth_by) ** 2); k /= k.sum(1, keepdims=True); G = k @ F; e = np.minimum(np.minimum(u, u[-1] - u) / smooth_by, 1)[:, None]; L = F + (G - F) * e; return L, np.r_[0, np.cumsum(np.linalg.norm(np.diff(L, axis=0), axis=1))]


def along(L, s, t):
    """Place and direction on a path at distance t."""
    p = np.stack([np.interp(t, s, L[:, k]) for k in range(3)], -1); a = np.stack([np.interp(np.asarray(t) + .015, s, L[:, k]) for k in range(3)], -1); b = np.stack([np.interp(np.asarray(t) - .015, s, L[:, k]) for k in range(3)], -1); return p, unit(a - b)


def landmarks(S):
    """Named places on the standing dragon, all from joints and the skin itself."""
    b, J = S.b, S.b.J; L = {}; head = lambda n: b.head(J[n])
    L['earLine'] = float((head('ear_01_l_051')[0] + head('ear_01_r_055')[0]) / 2); L['eye'] = J['eye_l_059']; L['nostril'] = J['outernostril_l_079']
    top = S.middle(lambda q: (q[:, 1] > 1.35) & (q[:, 2] > -1.05)); up = S.nearest(top)[1][:, 1]; poll = b.from_head([L['earLine'] - .02, 0, .14]); poll = S.nearest(poll)[0][0]
    ridge = top[(up > .05) & (b.head(top)[:, 0] < L['earLine'] + .02)]; crest, s = path(ridge, (1.2, .20), turn=-1); L['crest'], L['crestAt'] = crest, s
    low = S.middle(lambda q: (q[:, 1] > .85) & (q[:, 1] < 2.05) & (q[:, 2] > -.40)); low = low[S.nearest(low)[1][:, 1] < .30]; h = b.head(low); low = low[((low[:, 1] < 1.62) | (h[:, 0] < .235) & (h[:, 2] < -.02)) & (low[:, 2] < .895)]
    L['throat'], L['throatAt'] = path(low, (1.55, .30), smooth_by=.035)
    for k in ('hand', 'foot', 'fingers', 'toes', 'wrist', 'ankle'):
        for q in 'lr':
            n = next((v for v in J if v.startswith(f'{k}_{q}_')), None)
            if n: L[f'{k}_{q}'] = J[n]
    t = b.B['base'][SADDLE]; L['saddle'] = [t.min(0), t.max(0)]; L['seat'] = b.B['seat']; L['dock'] = J['tail_01_0367']; L['tail'] = [J[n] for n in TAIL]; return L


TAIL = ['tail_01_0367', 'tail_02_0368', 'tail_03_0369', 'tail_04_0370', 'tail_05_0371', 'dyn_tail_06_0372', 'dyn_tail_07_0373', 'dyn_tail_08_0374', 'dyn_tail_08_end_0375']


def plain(v):
    if isinstance(v, dict): return {k: plain(x) for k, x in v.items()}
    if isinstance(v, (list, tuple)): return [plain(x) for x in v]
    if isinstance(v, np.ndarray): return np.round(v, 4).tolist()
    return round(float(v), 4) if isinstance(v, (float, np.floating)) else v


if __name__ == '__main__':
    b = Body(); S = Surface(b); L = landmarks(S); print(json.dumps({k: v for k, v in plain(L).items() if k not in ('crest', 'crestAt', 'throat', 'throatAt')}, indent=0))
    for k in ('crest', 'throat'): print(k, len(L[k]), L[k + 'At'][-1].round(3)); print(L[k][::6].round(3).tolist())
    for n in ('tail_01_0367', 'saddle_0333', 'lowerleg_l', 'lowerarm_l'): print(n, [(k, v.round(3).tolist()) for k, v in b.J.items() if k.startswith(n)][:2])
