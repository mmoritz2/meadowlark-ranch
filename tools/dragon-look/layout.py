"""The dragon's own picture layout. Only the left half of the skin is laid out; the right half shares its picture, mirrored,
so one 2048 picture holds twice the detail and there is no seam down the middle. The tail and the wing's arm get a place on
it too. tools/akhal/unwrap.py cuts the skin into pieces that lie flat and packs them."""
import numpy as np
from body import *
import unwrap as uw     # tools/akhal, on the path since body.py

#: how far down the face the head begins to have a picture of its own (the ears stand at .02)
BEHIND = .020
#: the big regions, by the joints that move them: each is cut out by itself first
REGIONS = [('head', ('head', 'jaw', 'lid', 'brow', 'cheek', 'lip', 'chin', 'muzzle', 'nostril', 'tongue', 'eye', 'larynx')), ('ear', ('ear_',)), ('neck', ('neck',)), ('tail', ('tail',)), ('fore', ('radius', 'metacarpus', 'elbow_helper')), ('hind', ('tibia', 'metatarsus')),
           ('forefoot', ('fore_hoof', 'fore_pastern')), ('hindfoot', ('hind_hoof', 'hind_pastern')), ('trunk', ('spine', 'pelvis', 'belly', 'scapula', 'humerus', 'pectoral', 'girth', 'femur', 'shoulder'))]
#: how closely each is drawn, against the trunk; what lies in the mouth hardly at all
DENSE = dict(head=1.65, ear=1.30, neck=1.0, tail=.35, fore=1.22, hind=1.22, forefoot=.95, hindfoot=.95, trunk=.97, inside=.42)


def regions(b, T):
    """which region each triangle belongs to, with quiet borders"""
    S = np.stack([b.p.of(*w) for _, w in REGIONS], 1); lab = S[T].sum(1).argmax(1); _, x, y = uw.pieces(T, np.zeros(len(T), int)); hole = (b.p.hole[T].max(1) < 1.0) if hasattr(b.p, 'hole') else np.zeros(len(T), bool)
    for _ in range(14):
        v = np.zeros((len(T), len(REGIONS))); np.add.at(v, (x, lab[y]), 1); np.add.at(v, (y, lab[x]), 1); v[np.arange(len(T)), lab] += 1.1; lab = v.argmax(1)
    names = [n for n, _ in REGIONS]; k = {n: i for i, n in enumerate(names)}; c = b.head(b.skin[T].mean(1))[:, 0]; lab[(lab == k['head']) & (c < BEHIND)] = k['neck']                        # the line behind the face runs through the ear, so that nothing is a ring
    lab[(b.part[T] > 0).all(1)] = len(names); return lab, names + ['inside']


def flat(b, T, lab, log=print):
    """Every region laid flat. Pits and folds (nostril, lids, the root of the tail) would tear it into rags; so the places are
    found on a skin smoothed over them, and a pit becomes a small, close-drawn spot of the whole."""
    comp, _, _ = uw.pieces(T, lab); S = b.skin; loose = np.isin(lab, [len(REGIONS), [n for n, _ in REGIONS].index('tail')]); smooth_ = {}; done = []; todo = [np.flatnonzero(comp == c) for c in range(comp.max() + 1)]; N = uw.frame(S, T)[1]; A = uw.frame(S, T)[2]
    while todo:
        k = todo.pop(); best = None
        for r in (0, .02, .035, .06, .10):
            if r not in smooth_: smooth_[r] = S if r == 0 else ps.smooth(S, b.I, np.ones(len(S)), r)
            f = uw.flatten(smooth_[r], T[k])
            if f is None: break
            u, t, x, _, _ = f; q, _, ar = uw.frame(S[u], t); s1, s2 = uw.stretch(x, t, q); g = np.sqrt(np.average(s1 * s2, weights=ar)); s1, s2 = s1 / g, s2 / g; bad = np.maximum(s1, 1 / np.maximum(s2, 1e-6)); o = np.argsort(bad); w = bad[o][np.searchsorted(np.cumsum(ar[o]), .93 * ar.sum()).clip(0, len(o) - 1)]; turned = (uw.signed(x, t) <= 0).sum(); y = x - x.min(0); sc = 300 / max(y.max(), 1e-9); m = uw.cover(y * sc, t, 302, 302); over = (m > 1).sum() / max((m > 0).sum(), 1); cost = w + 40 * over + .02 * turned
            if best is None or cost < best[0]: best = (cost, w, over, turned, r, u, t, x / g)
            if cost < 1.5: break
        if best and (best[2] < .004 and best[3] <= .002 * len(k) + 1 and (best[1] < 3 or loose[k[0]]) or len(k) <= 40): done.append((k, *best[5:])); log(f'   {len(k)} triangles, {A[k].sum():.3f} m2: stretched {best[1]:.2f}, smoothed {best[4] * 1000:.0f} mm, folded {best[2] * 100:.1f} %, turned {best[3]}'); continue
        l = uw.halve(S, T[k], N[k], A[k])
        for h in (0, 1): z = k[l == h]; c, _, _ = uw.pieces(T[z], np.zeros(len(z), int)); todo += [z[c == i] for i in np.unique(c)]
    return done


class Layout:
    """`at`: which point of the skin every corner of the picture is, `uv` its place, `I` the triangles in corners, first those of
    the left half; `own` = the triangles that draw the picture; `extra`: places of the parts that lie on it besides."""
    def __init__(self, b, extra, log=print):
        T = b.I[:b.p.left]; lab, names = regions(b, T); done = flat(b, T, lab, log); tri = [T]; dense = [np.array([DENSE[n] for n in names])[lab]]; start = {}; at, k = len(b.skin), len(T)
        for name, e in extra.items():                                             # the others come as flat pieces already
            u, t = np.unique(e['tri'], return_inverse=True); t = t.reshape(-1, 3); x = e['uv'][u]; t = t if uw.signed(x, t).sum() > 0 else t[:, ::-1]; tri.append(u[t] + at); done.append((k + np.arange(len(t)), u + at, t, x)); dense.append(np.full(len(t), e['w'])); start[name] = (at, k, len(e['uv']), len(t)); at += len(e['uv']); k += len(t)
        tri, dense = np.concatenate(tri), np.concatenate(dense); uv, piece = uw.pack(done, tri, dense, log); per = np.sqrt(np.median(np.concatenate([np.abs(uw.signed(uv[q].reshape(-1, 2), np.arange(3 * len(q)).reshape(-1, 3))) / np.maximum(np.abs(uw.signed(x, t)) * dense[q] ** 2, 1e-15) for q, _, t, x in done]))); self.k = per; log(f'{len(done)} pieces, {per * 2048:.0f} dots a metre at weight 1 ({1000 / (per * 2048):.2f} mm a dot)')
        self.extra = {}
        for name, (a, t, n, m) in start.items(): u = np.zeros((n, 2)); u[tri[t:t + m] - a] = uv[t:t + m]; self.extra[name] = self.whole(extra[name]['uv'], extra[name]['tri'], u)
        n = b.p.left; key = T.reshape(-1).astype(np.int64) * 100000 + np.repeat(piece[:n], 3); u, first, inv = np.unique(key, return_index=True, return_inverse=True); left = inv.reshape(-1, 3); at = T.reshape(-1)[first]; place = uv[:n].reshape(-1, 2)[first]; self.piece = piece[:n]
        # the other side: the same places; along the middle both sides share their points
        twin = b.p.twin_of(); same = twin[at] == at; k = len(at); other = np.where(same, np.arange(k), 0); free = np.flatnonzero(~same); other[free] = k + np.arange(len(free)); self.at = np.r_[at, twin[at[free]]]; self.uv = np.r_[place, place[free]]; self.I = np.r_[left, other[left][:, ::-1]]; self.own = np.arange(len(self.I)) < n; self.region = np.r_[lab, lab]; self.names = names; self.scale = np.r_[dense[:n], dense[:n]] * per; self.parts = np.r_[piece[:n], piece[:n] + piece.max() + 1]
        assert (np.sort(self.at[self.I], 1) == np.sort(b.I, 1)).all()

    @staticmethod
    def whole(old, tri, new):
        """a flat piece was only turned, mirrored and scaled: every point of it goes the same way, also those that no triangle uses"""
        use = np.unique(tri); A = np.c_[old[use], np.ones(len(use))]; s = np.linalg.lstsq(A, new[use], rcond=None)[0]; off = np.abs(A @ s - new[use]).max(); assert off < 2e-3, off; return np.c_[old, np.ones(len(old))] @ s


if __name__ == '__main__':
    import cv2; b = Body(); L = Layout(b, {}); img = np.zeros((1024, 1024, 3), np.uint8)
    for t, r in zip(L.I[L.own], L.piece): cv2.fillConvexPoly(img, np.round(L.uv[t] * 1024).astype(np.int32), tuple(int(v) for v in np.random.default_rng(int(r)).integers(60, 255, 3)))
    cv2.imwrite(sys.argv[1] + '/layout.png', img); print(len(L.at), 'corners')
