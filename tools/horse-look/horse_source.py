"""Reads a rigged horse and moves it between its own mesh space and the standing horse.

Everything else in this folder works on the standing horse in metres (+Z forward, +Y up)
and never looks at how the source file stores it, so another body only needs this file
and the landmarks in anatomy.py.
"""
from pathlib import Path
import sys
import numpy as np
from scipy.sparse import coo_matrix, diags

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'tools/asset-gen'))
import rig_hero_horse as glb  # noqa: E402

SOURCE = ROOT / 'review/native-trot-reference-kit/white/model.glb'
TRANSLATION = np.array([-6.225790382362317e-9, .0047147771075021355, -1.6744842715166992])
SEAT = np.array([6.225790382362317e-9, 1.7380817122270678, 1.6744842715166992]) + TRANSLATION
BODY, EYE, HAIR, TACK, SADDLE = range(5)
#: A small joint on the base of the neck, for the skin above the breast alone.
BREAST = 'neck_01_middleslider_01_0171'
#: Neck and head joints that carry the horse's posture, base first.
CARRIAGE = ['neck_01_014', 'neck_02_015', 'neck_03_016', 'neck_04_017', 'neck_05_018', 'head_019']


def smooth(a, b, x):
    t = np.clip((np.asarray(x, float) - a) / (b - a), 0., 1.)
    return t * t * t * (10. + t * (-15. + 6. * t))


def unit(v):
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)


#: Joints that take part in a breed's own bone lengths; every other joint rides rigidly on its parent.
FRAME = r'^(pelvis|spine|neck|neckOff|head|hips|clavicle|upperarm|lowerarm|hand|fingers_0[12]|upperleg|lowerleg|foot|toes_0[12]|tail)(_\d\d)*(_[lr])?_\d+$'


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
        self.soften()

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

    def stretched(self, move):
        """The same horse with other bone lengths. `move(points)` tells how far each resting point goes.
        Joint angles, skin weights and inverse binds stay, so every clip still fits; `offsets` holds
        what has to be added to a joint's own position in the game."""
        import copy, re
        h = copy.copy(self); h.local = list(self.local); h.offsets = {}; old, new = {}, {}; joint = set(self.joints)
        def walk(i, store, local):
            if i not in store: p = self.parent.get(i); store[i] = local[i] if p is None else walk(p, store, local) @ local[i]
            return store[i]
        def visit(i):
            name = self.doc['nodes'][i].get('name', '')
            if i in joint and re.match(FRAME, name):
                at = walk(i, old, self.local)[:3, 3]; to = at + move((at + TRANSLATION)[None])[0]; p = self.parent[i]; m = self.local[i].copy()
                m[:3, 3] = (np.linalg.inv(walk(p, new, h.local)) @ np.r_[to, 1])[:3]; d = m[:3, 3] - self.local[i][:3, 3]
                if np.abs(d).max() > 2e-6: h.local[i] = m; h.offsets[name] = d
            walk(i, new, h.local)
            for c in self.doc['nodes'][i].get('children', []): visit(c)
        for i in range(len(self.doc['nodes'])):
            if i not in self.parent: visit(i)
        op = h.worlds({}) @ self.inverse; h.meshes = []
        for m, r in zip(self.meshes, self.rest['parts']):
            q = np.einsum('nw,nwij->nij', m['weights'], op[m['joints']]); want = r['p'] + move(r['p']) - TRANSLATION - q[:, :3, 3]
            h.meshes.append(dict(m, raw=np.linalg.solve(q[:, :3, :3], want[..., None])[..., 0]))
        h.rest = h.pose({}); return h

    def weld(self):
        """Body vertices that sit on the same spot across texture seams share one id."""
        p = self.rest['parts'][BODY]['p']
        _, self.welded = np.unique(np.round(p * 2e4).astype(np.int64), axis=0, return_inverse=True)
        self.welded = self.welded.reshape(-1)
        self.weld_count = self.welded.max() + 1

    def soften(self, times=60):
        """Let the neck, shoulder and withers skin share its joints over a wider stretch, so the
        shoulder does not stand out as a sharp flap when the head goes down to graze."""
        m = self.meshes[BODY]; self.source = m['joints'], m['weights']; near, first, amount, w = self.spread()
        for _ in range(times): w = w + amount[:, None] * .7 * (near @ w - w)
        w = w[self.welded]; j = np.argsort(-w, 1)[:, :4]; q = np.take_along_axis(w, j, 1); q /= q.sum(1, keepdims=True); self.reweigh(amount, j, q)

    def spread(self):
        """What both softenings start from: neighbours on the skin, one vertex per spot, where to soften, the source's weights."""
        m = self.meshes[BODY]; p = self.rest['parts'][BODY]['p']; count = len(p); full = np.zeros((count, len(self.joints)))
        np.add.at(full, (np.arange(count)[:, None], self.source[0]), self.source[1])
        tri = self.welded[m['indices']]; e = np.r_[tri[:, [0, 1]], tri[:, [1, 2]], tri[:, [2, 0]]]; e = np.r_[e, e[:, ::-1]]; n = self.weld_count
        near = coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (n, n)).tocsr(); near.data[:] = 1; near = diags(1 / np.maximum(np.asarray(near.sum(1)).ravel(), 1)) @ near
        first = np.zeros(n, int); first[self.welded] = np.arange(count); y, z = p[first, 1], p[first, 2]
        breast = np.exp(-(((z - .66) / .27) ** 2 + ((y - 1.38) / .36) ** 2) ** 2); withers = np.exp(-(((z - .40) / .26) ** 2 + ((y - 1.74) / .17) ** 2) ** 2)
        amount = np.maximum(breast, withers); amount[amount < 1e-3] = 0; return near, first, amount, full[first]

    def reweigh(self, amount, j, q):
        m = self.meshes[BODY]; self.softened = np.where(amount[self.welded] > 0)[0]; m['joints'], m['weights'] = self.source[0].copy(), self.source[1].copy()
        m['joints'][self.softened] = j[self.softened]; m['weights'][self.softened] = q[self.softened]
        self.rest = self.pose({})

    def supple(self, fill=.5, times=60):
        """The same horse with a breast that never tears. A point of the skin may follow four joints and no more; here the
        fifth fades out instead of being cut off, so neighbours always follow the same ones. `fill` of the hollow between
        neck and breast hangs on a joint of its own (BREAST), which no clip moves: the game pushes it forward at the gallop."""
        import copy
        h = copy.copy(self); h.meshes = [dict(m) for m in self.meshes]; near, first, amount, w = h.spread(); r = self.rest['parts'][BODY]['p'][first]
        for a, b in (('neckOff_middleslider_00_0166', 'spine_04_012'), (BREAST, 'neck_01_014')): w[:, h.index[b]] += w[:, h.index[a]]; w[:, h.index[a]] = 0
        for _ in range(times): w = w + amount[:, None] * .7 * (near @ w - w)
        c = fill * np.exp(-(((r[:, 2] - .765) / .13) ** 2 + ((r[:, 1] - 1.37) / .115) ** 2 + ((r[:, 0] + .012) / .15) ** 2) ** 1.3)[:, None]; w = w * (1 - c); w[:, h.index[BREAST]] += c[:, 0]
        fifth = np.partition(w, -5, 1)[:, -5][:, None]; w = np.maximum(w - fifth * np.minimum(1, amount[:, None] * 50), 0); w = w[self.welded]
        j = np.argsort(-w, 1)[:, :4]; q = np.take_along_axis(w, j, 1); q /= q.sum(1, keepdims=True); h.reweigh(amount, j, q); h.rest = self.rest; return h      # he stands exactly as before: `stretched` lays the skin back there

    def share(self, values):
        """Average a per-vertex body value over its welded copies."""
        v = np.asarray(values, float); flat = v.reshape(len(v), -1); n = np.bincount(self.welded, minlength=self.weld_count)
        out = np.stack([np.bincount(self.welded, flat[:, k], self.weld_count) for k in range(flat.shape[1])], 1) / n[:, None]
        return out[self.welded].reshape(v.shape)
