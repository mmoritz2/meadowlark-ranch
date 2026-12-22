"""The dragon's body: the proud baroque horse of tools/horse-look, drier, and sculpted further.

Reads tools/horse-look and changes nothing there. Everything is measured on the standing animal in
metres (+Z forward, +Y up, +X its left side), so another horse body only needs horse_source.py.
"""
import copy, sys
from pathlib import Path
import numpy as np
LOOK = Path(__file__).resolve().parents[1] / 'horse-look'
sys.path.insert(0, str(LOOK))
from horse_source import *          # noqa: E402,F401,F403
from breeds import BREEDS           # noqa: E402
import shape                        # noqa: E402

g = lambda v, m, s: np.exp(-((np.asarray(v) - m) / s) ** 2)


def dragon_breed():
    b = copy.deepcopy(BREEDS['black']); b.pop('groom', None)
    b['neck'] = dict(under=(1.12, 1.14, 1.0), side=(1.12, 1.20, 1.04))
    b['barrel'] = dict(wide=1.10, deep=.026); b['chest'] = dict(deep=.040, wide=1.12)
    b['legs'] = dict(arm=1.16, knee=1.12, cannon=1.12, fetlock=1.12, hoof=1.12, gaskin=1.18, hock=1.10)
    b['head'] = dict(length=.985, width=1.0, jowl=1.06, muzzle=.97, dish=.002, ears=.92, eye=1.10)
    b['muscle'] = dict(tone=1.0, dry=.55, veins=.25, ribs=.10, joints=1.0); b['relief'] = 1.05
    return b


class Body:
    """The finished resting skin with the frames everything else is placed by."""
    def __init__(self):
        self.H = H = Horse(); self.breed = dragon_breed(); self.B = B = shape.build(H, self.breed); m = H.meshes[BODY]; self.I = m['indices']; self.uv0 = m['uv']
        self.part = shape.parts(H); self.field = F = B['field']; self.J = F.carried['joints']; self.rest = B['rest'][BODY]
        self.mid = F.off_middle(self.rest)                                   # + on its left
        # the head's own frame: down the face, across to its left, out of the forehead
        self.head0 = self.J['head_019']; self.face = F.face1.copy(); self.skin = B['skin'].copy(); self.sculpt(); self.normal = shape.smooth_normals(self.skin, self.I, H.share)

    def head(self, p): return (np.asarray(p) - self.head0) @ self.face.T
    def from_head(self, l): return self.head0 + np.asarray(l) @ self.face

    def ridge(self, line, height, wide, side=True, sharp=2.):
        """Push the skin of the head out along a drawn line (down the face, across, out of the forehead)."""
        l = self.head(self.skin); on = self.part == 0
        for s in ((1, -1) if side else (1,)):
            L = np.array(line, float) * [1, s, 1]; u = np.linspace(0, 1, 60); k = np.linspace(0, 1, len(L)); P = np.stack([np.interp(u, k, L[:, i]) for i in range(3)], 1)
            hh = np.interp(u, np.linspace(0, 1, len(height)), height) if np.ndim(height) else np.full(60, height)
            d = np.linalg.norm(l[:, None] - P[None], axis=2); j = d.argmin(1); d = d.min(1); f = np.exp(-(d / wide) ** sharp) * hh[j] * on
            if np.ndim(line[0]) and len(line[0]) == 3: self.skin += (self.B['normal'] * (1 - self.lift_) + self.lift_dir * self.lift_) * f[:, None]

    lift_ = 0.; lift_dir = np.array([0, 1., 0])

    def sculpt(self):
        """From horse to dragon without touching the build: brow, cheek and nose edges, a hollow temple,
        wide nostrils, a sharper jaw; and the hairless stump of the dock drawn in under the new tail."""
        up = -self.face[0] * .55 + self.face[2] * .85; self.lift_dir = up / np.linalg.norm(up)
        self.lift_ = .55; self.ridge([(.262, .060, .052), (.225, .078, .070), (.180, .090, .083), (.130, .090, .088), (.085, .080, .092)], (.002, .013, .019, .015, .003), .017)      # brow
        self.lift_ = 0.; self.ridge([(.245, .088, .010), (.300, .073, -.012), (.370, .052, -.030), (.430, .040, -.040)], (.002, .008, .007, .001), .013)                             # cheek bone
        self.ridge([(.20, 0, .075), (.30, 0, .055), (.40, 0, .034), (.49, 0, .012)], (.002, .006, .006, .003), .012, side=False)                                                       # nose
        self.ridge([(.110, .070, .055), (.090, .068, .030)], -.007, .020)                                                                                                             # temple
        self.ridge([(.505, .036, .000), (.530, .043, -.020), (.525, .040, -.045)], .007, .013)                                                                                        # nostril wing
        self.ridge([(.13, .050, -.150), (.20, .044, -.178), (.27, .034, -.165)], .007, .018)                                                                                         # jaw angle
        F, J = self.field, self.J; m = self.H.meshes[BODY]; tail = np.array(['tail' in n for n in self.H.names]); w = (tail[m['joints']] * m['weights']).sum(1); w = self.H.share(w)
        C = tail_line(J); d = np.linalg.norm(self.skin[:, None] - C[None], axis=2); c = C[d.argmin(1)]; k = smooth(.25, .9, w)[:, None]; self.skin = self.skin * (1 - k) + (c + (self.skin - c) * .45) * k


#: how far the tail hangs behind the joints that swing it, dock first (back, up)
TAIL_BACK = [(.0, .010), (-.030, .020), (-.085, .010), (-.125, .000), (-.155, -.02), (-.205, -.035), (-.215, -.02), (-.235, .055)]


def tail_line(J, n=90):
    """The middle of the tail as it hangs, from inside the croup to the tip."""
    from scipy.interpolate import CubicSpline
    names = ['tail_01_0367', 'tail_02_0368', 'tail_03_0369', 'tail_04_0370', 'tail_05_0371', 'dyn_tail_06_0372', 'dyn_tail_07_0373', 'dyn_tail_08_0374']; P = [J[k] + [0, u, z] for k, (z, u) in zip(names, TAIL_BACK)]; P = [P[0] + [0, .010, .150]] + P + [P[-1] + [0, -.085, -.060]]; P = np.array(P); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; C = CubicSpline(s, P)(np.linspace(0, s[-1], n)); C[:, 0] = np.interp(np.linspace(0, 1, n), [0, .2, 1], [P[0, 0], P[2, 0], P[-1, 0]]); return C


if __name__ == '__main__':
    import time; from preview import *; t = time.time(); b = Body(); print(time.time() - t); s = Scene().add(b.skin, b.I, b.normal, (.12, .05, .04), .45); E = b.B['base'][EYE]; s.add(E, b.H.meshes[EYE]['indices'], None, (.7, .4, .1), .1)
    out = Path(sys.argv[1]); save(out / 'body.jpg', grid([[s.shot(*VIEWS[k], size=(900, 640)) for k in r] for r in (('side', 'three'), ('front', 'head'))])); print(time.time() - t)
    l = b.head(b.skin); print('head frame', b.face.round(3)); print({k: b.head(b.J[k]).round(3).tolist() for k in ('eye_l_059', 'ear_01_l_051', 'outernostril_l_079', 'jaw_020', 'jaw_end_021', 'head_end_027', 'bottomlip_024', 'upperlip_0104')}); np.savez(out / 'body.npz', S=b.skin, N=b.normal)
