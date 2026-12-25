"""python3 -I tools/akhal/lean.py [glb] [gold] [bay]  -  the lean Akhal-Teke, akhal.glb in the work folder, and his coats.

breed.py makes the file of the game out of him (breeds/akhal.bin), motion_make.py fits the movements to him.

Starts from the standing horse of stand.py like the proud one and keeps every bone but those of the tail, which hang closer.
The body keeps its make: only ribs, the hollow at the point of the hip, the folds in front of the saddle and the withers are
softer, the underside of the neck and the belly get a slight curve. The hair is drawn by hair.py: a short fine mane that
lies to his left, a small forelock, a tail that is full from the root."""
import sys, pathlib
sys.path[:0] = [str(pathlib.Path(__file__).resolve().parent)]
import numpy as np
import hair, proud, proud_shape as ps
from horse import normals, WORK
from pack import OUT

FILE = WORK / 'akhal.glb'; unit, ease = ps.unit, ps.ease; bump = lambda x, c, r: np.exp(-((x - c) / r) ** 2)
# dock and long hair close to the buttocks, (ahead, height)
TAIL = [(-.640, 1.420), (-.728, 1.408), (-.792, 1.376), (-.838, 1.330), (-.866, 1.272), (-.880, 1.210), (-.888, 1.150), (-.893, 1.090), (-.905, .900), (-.915, .700), (-.920, .500)]


class Map:
    """where the skull goes: it stays"""
    def head(self, P): return np.array(P, float)


class Lean(proud.Proud):
    lids, dock = 4., .55

    def shape(self):
        P, T, s = self.P, self.T, self.share; x, y, z = P.T; self.turn = np.eye(3); self.map = Map(); low, mid = ps.legs(P, self.S, self.names, T); self.low = low; head = np.clip(s('head', 'jaw', 'cheek', 'brow', 'muzzle', 'lip', 'chin', 'lid', 'eye', 'nostril', 'ear_'), 0, 1); self.headshare = head; body = (1 - head) * (1 - low)
        eye = np.array([self.at0('DEF-eye.' + q) for q in 'LR']); far = np.minimum(*[np.linalg.norm(P - e, axis=1) for e in eye])
        # softer: folds of the shoulder in front of the saddle, ribs, the hollow at the hip; the face a little, never at the eye
        shoulder = bump(z, .60, .20) * bump(y, 1.22, .34); ribs = bump(z, .02, .34) * bump(y, 1.10, .24); hip = bump(z, -.36, .20) * bump(y, 1.22, .20); stifle = bump(z, -.45, .16) * bump(y, .98, .14); neck = ease((z - .55) / .15) * ease((y - 1.30) / .2)
        w = body * np.clip(.30 + .50 * shoulder + .48 * ribs + .52 * hip + .35 * stifle + .15 * neck, 0, .85); R = ps.smooth(P, T, w, .030); R = ps.smooth(R, T, body * np.clip(.62 * hip + .40 * shoulder + .3 * ribs, 0, .7), .050); skull = head * ease((far - .034) / .030) * (1 - np.clip(s('ear_', 'lid'), 0, 1)); R = ps.smooth(R, T, skull * .55, .012); near, self.quiet = self.face(head, far); R = ps.smooth(R, T, near * .90, .024); R = ps.smooth(R, T, near * .60, .016)        # and most of all the hard furrow over the inner corner of the eye
        # the ropes of muscle between neck and shoulder go altogether: a finely trained horse has one plain shoulder there
        plain = self.plain = np.clip(1.9 * bump(z, .62, .17) * bump(y, 1.34, .23) + 1.0 * bump(z, .42, .14) * bump(y, 1.32, .18) + 1.0 * bump(z, .30, .10) * bump(y, 1.42, .11), 0, 1) * body * ease((np.abs(x) - .03) / .05); R = ps.smooth(R, T, plain, .085); R = ps.smooth(R, T, plain, .060)
        # one soft shoulder: the edge of the blade as a low swell, from the withers down and ahead to the point of the shoulder
        n = normals(R, T); line = np.interp(y, [.95, 1.15, 1.35, 1.52], [.80, .70, .585, .50]); R = R + n * (.0050 * bump(z, line - .035, .055) * bump(y, 1.24, .20) * body * ease((np.abs(x) - .05) / .06))[:, None]
        # outline: the underside of the neck full below and hollow at the throat, some depth behind the girth, round withers
        q = P[:, [2, 1]]; st, v = ps.Shape().stations(q); on = ((st >= 0) & (st <= 1)); under = ease((v - .42) / .5) * on * (1 - head); push = (.020 * bump(st, .24, .17) - .009 * bump(st, .76, .14)) * under; d = unit(ps.Shape().u0 - ps.Shape().c0); k = np.clip((np.clip(st, 0, 1) * (len(d) - 1)).astype(int), 0, len(d) - 1); R[:, 2] += push * d[k, 0]; R[:, 1] += push * d[k, 1]
        R[:, 1] -= .024 * bump(z, .04, .24) * ease((1.16 - y) / .26) * body * ease((y - .70) / .1); top = ease((y - 1.40) / .12) * bump(z, .44, .15) * body; R[:, 0] *= 1 + .16 * top; crest = np.maximum(y - 1.512, 0) * top; R[:, 1] -= .30 * crest
        at = self.W0[:, :3, 3].copy(); self.onhead = np.array([self.under(i, 'DEF-head') for i in range(len(at))]); R = self.tail(R, at, TAIL); floor = R[s('hoof') > .5, 1].min(); R[:, 1] -= floor; self.o = at; R = self.opened(R, self.S); self.R = R; carried, own = ps.carry_normals(P, R, self.N, T); keep = (1 - .97 * plain) * (1 - .45 * body) * (1 - self.quiet); self.n = unit(own + (carried - own) * keep[:, None]); self.W1 = self.W0.copy(); self.W1[:, :3, 3] = at; self.station = st

    def keeps(self):
        P = self.R; z, y = P[:, 2], P[:, 1]; fold = .62 - .44 * np.clip(bump(z, .60, .24) * bump(y, 1.25, .34) * 1.2, 0, 1) - .30 * bump(z, .0, .34) * bump(y, 1.10, .26) - .34 * bump(z, -.38, .22) * bump(y, 1.22, .24); fold = np.clip(fold, .16, 1) * (1 - .9 * self.plain) * (1 - self.headshare) + 0.16 * self.headshare; new = self.mouth_skin * (self.headshare > .5); return fold * (1 - new), (.95 - .6 * new) * (1 - .55 * self.plain - .30 * (1 - self.headshare) * (1 - self.low) * (1 - self.plain))

    def gloss(self): import lean_coat; return lean_coat.gloss(self)

    def hairs(self, seed=7):
        r = np.random.default_rng(seed); skin = hair.Skin(self.R, normals(self.R, self.T), self.T, self.soft, self.names); o = hair.Locks(); at = lambda n: self.o[self.index[n]]; ears = (at('DEF-ear_01.L') + at('DEF-ear_01.R')) / 2; ear = self.share('ear_') > .05; self.crest = crest = hair.Crest(skin, .500, ears[2] - .045, ear)
        up = self.up_of_head(); ahead = unit(np.cross(np.array([1., 0, 0]), up)); eyes = [at('DEF-eye.L'), at('DEF-eye.R')]
        hair.short(o, skin, crest, self.index, r); hair.forelock(o, skin, self.index, (ears.copy(), ahead, up, np.array([1., 0, 0]), eyes), r, locks=58, long=.27, wave=.004, fine=.62); hair.tail(o, skin, self.index, self.chain, proud.TAILS, r, locks=190, end=.34, wave=.009, pitch=.46, full=[.034, .058, .078, .088, .080, .062, .036]); return o.done()


if __name__ == '__main__':
    p = Lean(); what = sys.argv[1:] or ['glb']; p.hair = p.hairs()
    if 'glb' in what: proud.write(p, FILE)
    for k in ('gold', 'bay'):
        if k in what: import lean_coat; lean_coat.paint(p, k)
