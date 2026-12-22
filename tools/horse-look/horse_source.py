"""Reads a rigged horse and moves it between its own mesh space and the standing horse.

Everything else in this folder works on the standing horse in metres (+Z forward, +Y up)
and never looks at how the source file stores it, so another body only needs this file
and the landmarks in anatomy.py.
"""
from pathlib import Path
import sys
import numpy as np

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'tools/asset-gen'))
import rig_hero_horse as glb  # noqa: E402

SOURCE = ROOT / 'review/native-trot-reference-kit/white/model.glb'
TRANSLATION = np.array([-6.225790382362317e-9, .0047147771075021355, -1.6744842715166992])
SEAT = np.array([6.225790382362317e-9, 1.7380817122270678, 1.6744842715166992]) + TRANSLATION
BODY, EYE, HAIR, TACK, SADDLE = range(5)
#: Neck and head joints that carry the horse's posture, base first.
CARRIAGE = ['neck_01_014', 'neck_02_015', 'neck_03_016', 'neck_04_017', 'neck_05_018', 'head_019']


def smooth(a, b, x):
    t = np.clip((np.asarray(x, float) - a) / (b - a), 0., 1.)
    return t * t * t * (10. + t * (-15. + 6. * t))


def unit(v):
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)


def rot_x(degrees):
    """Lifts +Z towards +Y by the given angle."""
    a = np.radians(degrees); c, s = np.cos(a), np.sin(a)
    return np.array([[1, 0, 0], [0, c, s], [0, -s, c]], float)


class Horse:
    def __init__(self, path=SOURCE):
        self.doc, self.binary = glb.read_glb(path)
        doc = self.doc
        skin = doc['skins'][0]
        self.joints = skin['joints']
        self.names = [doc['nodes'][i]['name'] for i in self.joints]
        self.index = {n: i for i, n in enumerate(self.names)}
        self.inverse = glb.accessor(doc, self.binary, skin['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1)
        self.parent = {c: i for i, n in enumerate(doc['nodes']) for c in n.get('children', [])}
        self.local = [glb.local_matrix(n) for n in doc['nodes']]
        self.meshes = []
        for mi, mesh in enumerate(doc['meshes']):
            prim = mesh['primitives'][0]; at = prim['attributes']
            get = lambda k: glb.accessor(doc, self.binary, at[k])
            self.meshes.append(dict(index=mi, name=mesh['name'], raw=get('POSITION').astype(float), normal=get('NORMAL').astype(float),
                                    uv=get('TEXCOORD_0').astype(float), joints=get('JOINTS_0').astype(int), weights=get('WEIGHTS_0').astype(float),
                                    indices=glb.accessor(doc, self.binary, prim['indices']).astype(int).reshape(-1, 3)))
        self.rest = self.pose({})
        self.weld()

    def worlds(self, lift):
        """World matrices with the carriage joints turned about the horse's side axis."""
        base, out = {}, {}
        def walk(i, turned):
            store = out if turned else base
            if i in store: return store[i]
            m = self.local[i]
            if turned:
                name = self.doc['nodes'][i].get('name')
                if name in lift and lift[name]:
                    r = walk(i, False)[:3, :3]; r = r / np.linalg.norm(r, axis=0)
                    o = np.eye(4); o[:3, :3] = r.T @ rot_x(lift[name]) @ r
                    m = m @ o
            p = self.parent.get(i)
            store[i] = m if p is None else walk(p, turned) @ m
            return store[i]
        return np.array([walk(i, True) for i in self.joints])

    def pose(self, lift):
        w = self.worlds(lift); op = w @ self.inverse
        r = dict(operators=op, joints={n: w[i][:3, 3] + TRANSLATION for i, n in enumerate(self.names)}, parts=[])
        for m in self.meshes:
            q = np.einsum('nw,nwij->nij', m['weights'], op[m['joints']]); L = q[:, :3, :3]
            r['parts'].append(dict(linear=L, p=np.einsum('nij,nj->ni', q, np.c_[m['raw'], np.ones(len(m['raw']))])[:, :3] + TRANSLATION,
                                   n=unit(np.linalg.solve(L.transpose(0, 2, 1), m['normal'][..., None])[..., 0])))
        return r

    def weld(self):
        """Body vertices that sit on the same spot across texture seams share one id."""
        p = self.rest['parts'][BODY]['p']
        _, self.welded = np.unique(np.round(p * 2e4).astype(np.int64), axis=0, return_inverse=True)
        self.welded = self.welded.reshape(-1)
        self.weld_count = self.welded.max() + 1

    def share(self, values):
        """Average a per-vertex body value over its welded copies."""
        v = np.asarray(values, float); flat = v.reshape(len(v), -1); n = np.bincount(self.welded, minlength=self.weld_count)
        out = np.stack([np.bincount(self.welded, flat[:, k], self.weld_count) for k in range(flat.shape[1])], 1) / n[:, None]
        return out[self.welded].reshape(v.shape)
