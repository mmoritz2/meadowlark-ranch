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
    b['carriage'] = [v + d for v, d in zip(b['carriage'], (2, 2, 1, -1, -2, -3))]            # a prouder arch: the neck higher, the face nearer to upright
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

    def ridge(self, line, height, wide, side=True, sharp=2., snap=True, clear=None, way=None):
        """Push the skin of the head out (or in) along a drawn line (down the face, across, out of the forehead).
        `snap` first lays the line on the skin, so that another head needs only roughly the same places. `clear`: the lids and the inner corner of the eye keep their place, the push only starts
        at the first and is whole at the second distance from it. `way`: one direction for all (down the face, out to the side,
        out of the forehead) where the skin has folds, whose own directions would turn them inside out."""
        l = self.head(self.skin); on = self.part == 0
        for s in ((1, -1) if side else (1,)):
            L = np.array(line, float) * [1, s, 1]; u = np.linspace(0, 1, 60); k = np.linspace(0, 1, len(L)); P = np.stack([np.interp(u, k, L[:, i]) for i in range(3)], 1)
            if snap: near = np.nonzero(on & (np.abs(l[:, 1]) < .16) & (l[:, 0] > -.05))[0]; d = np.linalg.norm(P[:, None] - l[near][None], axis=2); w = 1 / (np.sort(d, 1)[:, :4] + 1e-3) ** 2; q = l[near][np.argsort(d, 1)[:, :4]]; P = (q * (w / w.sum(1, keepdims=True))[..., None]).sum(1); P = np.stack([np.convolve(np.pad(P[:, i], 4, 'edge'), np.ones(9) / 9, 'valid') for i in range(3)], 1)
            hh = np.interp(u, np.linspace(0, 1, len(height)), height) if np.ndim(height) else np.full(60, height)
            d = np.linalg.norm(l[:, None] - P[None], axis=2); j = d.argmin(1); d = d.min(1); f = np.exp(-(d / wide) ** sharp) * hh[j] * on * (1 if clear is None else smooth(*clear, np.linalg.norm(l - self.head(self.J['eye_l_059' if s > 0 else 'eye_r_063']) - np.array([.030, -.004 * s, 0]), axis=1)))
            self.skin += (self.B['normal'] * (1 - self.lift_) + self.lift_dir * self.lift_ if way is None else unit(self.face.T @ (np.array(way, float) * [1, s, 1]))) * f[:, None]

    def bump(self, at, height, wide, sharp=2.):
        """A swelling round a place on the standing animal, on both sides."""
        for s in (1, -1): self.skin += self.B['normal'] * (np.exp(-(np.linalg.norm(self.skin - np.array(at) * [s, 1, 1], axis=1) / wide) ** sharp) * height * (self.part == 0))[:, None]

    lift_ = 0.; lift_dir = np.array([0, 1., 0])

    def skull(self):
        """How much every point of the skin belongs to the head and its small bones (0 neck and body, 1 head)."""
        H, m = self.H, self.H.meshes[BODY]; mine = np.array([n.startswith(('head', 'jaw', 'eye', 'ear', 'lip', 'upperlip', 'bottomlip', 'outernostril', 'innernostril', 'dyn_head')) for n in H.names])
        return H.share((mine[m['joints']] * m['weights']).sum(1))

    def front(self, w):
        """The front edge of neck and breast: how far forward the skin reaches at each height, from the breast to the throat."""
        y, z = self.skin[:, 1], self.skin[:, 2]; m = (self.part == 0) & (np.abs(self.mid) < .045) & (y > 1.0) & (z > .4) & (w < .30); Y = np.arange(1.05, 2.0, .03); Z = np.array([z[m & (np.abs(y - v) < .035)].max(initial=0) for v in Y]); ok = Z > 0; Y, Z = Y[ok], Z[ok]
        return Y, np.convolve(np.pad(Z, 2, 'edge'), [.1, .2, .4, .2, .1], 'valid')

    def gullet(self, deep=.092, at=1.70, reach=.17, full=.044, breast=1.30, wide=.13):
        """The underside of a proud neck is no column: hollow under the throat, one bend, full again above the breast."""
        H = self.H; w = self.skull(); y, z = self.skin[:, 1].copy(), self.skin[:, 2].copy(); Y, Z = self.front(w)
        near = smooth(0, 1, (z - np.interp(y, Y, Z) + .30) / .30) * (1 - smooth(.10, .70, w)) * (self.part == 0) * smooth(.28, .46, z); self.skin[:, 2] -= near * (deep * g(y, at, reach) - full * g(y, breast, wide)); self.skin[:, 0] -= near * g(y, at + .06, .17) * .13 * self.mid
        soft = np.exp(-(((z - .84) / .11) ** 2 + ((y - 1.88) / .13) ** 2) ** 2) * (1 - .75 * smooth(.3, .9, w)); self.skin = shape.relax(H, self.skin, soft, 10)

    def curtain(self, angle=.36):
        """The horse's lips are sewn together: when the jaw drops, a flat sheet is stretched between them. Turns the jaw as the
        breathing dragon does and returns the triangles of that sheet; without them the mouth opens on gums and tongue."""
        H, m, I = self.H, self.H.meshes[BODY], self.I; mine = np.array([n.startswith(('jaw', 'bottomlip')) for n in H.names]); w = (mine[m['joints']] * m['weights']).sum(1)
        d = self.skin - self.J['jaw_020']; k = self.face[1]; P = self.skin + w[:, None] * (d * np.cos(angle) + np.cross(k, d) * np.sin(angle) + np.outer(d @ k, k) * (1 - np.cos(angle)) - d)
        far = self.head(self.skin[I].mean(1))[:, 0]; tie = w[I].max(1) - w[I].min(1); long = lambda P: np.linalg.norm(P[I] - P[np.roll(I, 1, 1)], axis=2).max(1); now, was = long(P), long(self.skin); near = self.skin[I].mean(1)[:, 2] > .8
        seam = near & (now > 1.8 * was) & (tie > .45) & (now > .045) & (far > .40); on = np.zeros(len(w), bool); on[I[seam]] = True; edge = on[I].sum(1) >= 2
        cut = near & (seam | ((far > .52) & (now > 1.8 * was) & (now > .018) & (tie > .10)) | (edge & (now > 2.2 * was) & (now > .03) & (tie > .2) & (far > .45)))
        from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components; T = I[~cut]; part = connected_components(coo_matrix((np.ones(len(T) * 2), (np.r_[T[:, 0], T[:, 1]], np.r_[T[:, 1], T[:, 2]])), shape=(len(w),) * 2), False)[1]
        left = np.bincount(part[T[:, 0]], minlength=part.max() + 1); cut |= near & (far > .42) & (left[part[I[:, 0]]] <= 4) & on[I].any(1); return I[cut]      # and no loose shred is left hanging in the air

    def sculpt(self):
        """From horse to dragon without touching the build: a proud underline, brow, cheek and nose edges, a hollow
        temple, flared nostrils, a long lip line over a heavy jaw, swellings that carry horns and wings; and the
        hairless stump of the dock drawn in under the new tail."""
        self.gullet(); self.bump((.215, 1.500, .43), .021, .125)
        self.ridge([(.266, .064, .044), (.236, .084, .062), (.200, .096, .076), (.160, .097, .082), (.112, .086, .090)], (.004, .017, .034, .031, .006), .0165, snap=False, clear=CLEAR, way=(-.10, .74, .66))                      # brow: a roof over the eye
        self.ridge([(.245, .088, .010), (.300, .073, -.012), (.370, .052, -.030), (.430, .040, -.040)], (.002, .008, .007, .001), .013, snap=False)                          # cheek bone
        self.ridge([(.20, 0, .075), (.30, 0, .055), (.40, 0, .034), (.49, 0, .012)], (.002, .007, .008, .004), .012, side=False, snap=False)                                              # nose
        self.ridge([(.110, .070, .055), (.090, .068, .030)], -.008, .020, snap=False)                                                                                                    # temple
        # nostrils: a flared wing round the outside, a rim inside, the hole itself deeper
        self.ridge([(.490, .036, .014), (.502, .056, -.002), (.526, .064, -.022), (.552, .056, -.042)], (.006, .015, .017, .006), .0125)
        self.ridge([(.488, .024, .018), (.520, .018, .008), (.550, .020, -.012)], (.004, .010, .004), .010)
        self.ridge([(.522, .040, -.014), (.534, .043, -.026)], -.010, .010)
        # the mouth: a long line drawn back over the cheek between two swollen lips, the upper one hooked a little over the lower
        self.ridge([(.586, .016, -.080), (.556, .036, -.080), (.512, .048, -.080), (.450, .056, -.070), (.390, .068, -.060)], (.005, .008, .009, .008, .001), .0105)
        self.ridge([(.512, .046, -.093), (.465, .052, -.086), (.415, .060, -.077), (.365, .070, -.068)], (-.004, -.010, -.009, -.001), .0065)
        self.ridge([(.570, .022, -.112), (.520, .036, -.112), (.455, .046, -.104), (.390, .058, -.094)], (.004, .008, .008, .001), .0105)
        self.lift_, self.lift_dir = 1., unit(self.face[0] * .8 - self.face[2] * .6); self.ridge([(.592, .010, -.062), (.592, 0, -.062)], .010, .020); self.lift_ = 0.
        # the jaw: heavier along its lower edge, square at the angle, a chin
        self.ridge([(.500, .018, -.142), (.420, .026, -.150), (.330, .040, -.165), (.250, .050, -.190), (.170, .052, -.172), (.110, .056, -.130)], (.007, .011, .013, .016, .010, .001), .021)
        self.ridge([(.548, 0, -.140), (.520, 0, -.146)], .010, .020, side=False)
        # the swellings of the skull that carry the horns
        a0 = float(self.head(self.J['ear_01_l_051'])[0] + self.head(self.J['ear_01_r_055'])[0]) / 2; self.horn_root = [a0 + HORN_AT[0], HORN_AT[1]]
        l = self.head(self.skin); on = (self.part == 0) & (l[:, 2] > .02)
        for s in (1, -1): c = l[on][np.linalg.norm(l[on][:, :2] - [self.horn_root[0], self.horn_root[1] * s], axis=1).argmin()]; d = np.linalg.norm((l - c) * [1.15, 1, 1], axis=1); self.skin += self.B['normal'] * (np.exp(-(d / .054) ** 2.4) * .021 * (self.part == 0))[:, None]
        F, J = self.field, self.J; m = self.H.meshes[BODY]; tail = np.array(['tail' in n for n in self.H.names]); w = (tail[m['joints']] * m['weights']).sum(1); w = self.H.share(w)
        C = tail_line(J); d = np.linalg.norm(self.skin[:, None] - C[None], axis=2); c = C[d.argmin(1)]; k = smooth(.25, .9, w)[:, None]; self.skin = self.skin * (1 - k) + (c + (self.skin - c) * .45) * k
        self.skin = self.H.share(self.skin)


#: how far from the inner corner of the eye the roof of the brow may begin (metres)
CLEAR = (.024, .048)
#: the horns' roots: how far down the face from the line between the ears, and how far from the middle (metres)
HORN_AT = (.040, .058)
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
