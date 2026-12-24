"""The standing horse that both bodies start from: the packed first horse (make.py pack, outside the repo), with a finer
skin round the mouth and a mouth and nostrils of our own shape (face.py). lean.py and proud.py go on from here."""
import sys, pathlib, pickle, hashlib
sys.path[:0] = [str(pathlib.Path(__file__).resolve().parent)]
import numpy as np
from glb import Glb, skinned
from horse import WORK
import face

FIRST = WORK / 'first.glb'


class Stand:
    def __init__(self, path=FIRST, mended=True):
        g = self.g = Glb(path); self.joints = g.j['skins'][0]['joints']; self.names = [g.name(i) for i in self.joints]; self.index = {n: k for k, n in enumerate(self.names)}; W = g.world(); self.W0 = np.stack([W[i] for i in self.joints]); ib = g.get(g.j['skins'][0]['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1); self.B = self.W0 @ ib
        R = self.W0[:, :3, :3]; assert np.abs(np.linalg.norm(R, axis=1) - 1).max() < 1e-4, 'a bone of the standing horse is scaled'
        self.parts = {m['name']: self.part(m['primitives'][0]) for m in g.j['meshes']}; b = self.parts['AkhalBody']; self.nostril = np.full(len(b['p']), 9.)
        if mended:                                           # half a minute of work, so the result is kept beside the first horse
            key = hashlib.sha256(pathlib.Path(path).read_bytes() + pathlib.Path(face.__file__).read_bytes()).hexdigest()[:16]; store = WORK / 'stand.pkl'; old = pickle.loads(store.read_bytes()) if store.exists() else {}
            if old.get('key') != key: face.finer(self, b); face.mend(self, b); old = dict(key=key, body=b, nostril=self.nostril, mouth=self.mouth); store.write_bytes(pickle.dumps(old))
            b.update(old['body']); self.nostril, self.mouth = old['nostril'], old['mouth']
        self.weld()

    def weld(self):
        """one point for every place of the skin, however many pieces of the picture meet there"""
        b = self.parts['AkhalBody']; _, first, inv = np.unique(b['p'].round(6), axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); self.first, self.inv = first, inv; self.P, self.N = b['p'][first], b['n'][first]; T = inv[b['T']]; self.T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])]; self.hole = self.nostril[first]; m = getattr(self, 'mouth', None); one = np.ones(len(first)); self.mouth_skin, self.inside, self.lipline = (one, one * 0, one * 0) if m is None else (m['skin'][first] * 1., (m['near'] & ~m['outer'])[first] * 1., m['line'][first])
        self.S = np.zeros((len(first), len(self.names))); np.add.at(self.S, (np.repeat(np.arange(len(first)), 4), b['J'][first].ravel()), b['W'][first].ravel())

    def part(self, pr):
        g = self.g; a = pr['attributes']; J = g.get(a['JOINTS_0'], False).astype(int); W = g.get(a['WEIGHTS_0']).astype(float); W /= W.sum(1, keepdims=True); p, n = skinned(g.get(a['POSITION']).astype(float), g.get(a['NORMAL']).astype(float), J, W, self.B); return dict(p=p, n=n, J=J, W=W, uv=g.get(a['TEXCOORD_0']).astype(float), T=g.get(pr['indices']).reshape(-1, 3).astype(np.int64))

    def share(self, *words): return self.S[:, [i for i, k in enumerate(self.names) if any(w in k for w in words)]].sum(1)

    def at0(self, name): return self.W0[self.index[name], :3, 3]

    def under(self, k, name):
        n = self.joints[k]
        while n is not None:
            if self.g.name(n) == name: return True
            n = self.g.par.get(n)
        return False
