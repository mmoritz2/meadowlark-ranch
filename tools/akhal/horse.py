"""The original read once: the welded body with its sheath smoothed away and its mouth shut, and the small parts."""
import pathlib, sys
import numpy as np, scipy.sparse as sp, scipy.sparse.linalg as sl
from glb import Glb, skinned

SOURCE = pathlib.Path('/private/tmp/claude-501/s/362567453150/scratchpad/dl/akhal-teke/x/source/Akhal_Teke_Horse_rigged_animated_v2.glb')   # not in the repo: large. See assets/models/akhal/ATTRIBUTION.md for where it comes from
WORK = pathlib.Path('/private/tmp/claude-501/s/362567453150/scratchpad/akhal/work')


def edges(T): e = np.sort(np.r_[T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]], 1); return np.unique(e, axis=0)


def laplace(T, n):
    e = edges(T); A = sp.coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), shape=(n, n)).tocsr(); return sp.diags(np.ones(n)) - sp.diags(1 / np.maximum(np.asarray(A.sum(1)).ravel(), 1)) @ A, A


def normals(P, T):
    f = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); n = np.zeros_like(P)
    for k in range(3): np.add.at(n, T[:, k], f)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-20)


class Horse:
    def __init__(self, path=SOURCE):
        g = self.g = Glb(path); j = g.j; self.joints = j['skins'][0]['joints']; self.names = [g.name(i) for i in self.joints]; self.parts = {}
        for m in j['meshes']:
            pr = m['primitives'][0]; a = {k: g.get(v) for k, v in pr['attributes'].items()}; self.parts[m['name']] = dict(P=a['POSITION'].astype(float), N=a['NORMAL'].astype(float), uv=a['TEXCOORD_2' if 'TEXCOORD_2' in a else 'TEXCOORD_0'].astype(float), J=a['JOINTS_0'].astype(int), W=a['WEIGHTS_0'].astype(float), T=g.get(pr['indices']).reshape(-1, 3).astype(np.int64), shapes=[(g.get(t['POSITION']).astype(float), g.get(t['NORMAL']).astype(float)) for t in pr.get('targets', [])])
        b = self.parts['Akhal_Teke_Horse_Mesh_v4.001']; seal = b['shapes'][0]; b['P'] = b['P'] + seal[0]; b['N'] = b['N'] + seal[1]; b['N'] /= np.linalg.norm(b['N'], axis=1, keepdims=True)   # the shape 'Mouth_Seal' is always on in the author's movements
        raw = b['P'] - seal[0]; _, first, inv = np.unique(raw.round(6), axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); self.corner = b['uv'][b['T']]; self.T = inv[b['T']]; self.P = b['P'][first].copy(); self.N = b['N'][first].copy(); self.J = b['J'][first]; self.W = b['W'][first]; n = len(first)
        self.S = np.zeros((n, len(self.names))); np.add.at(self.S, (np.repeat(np.arange(n), 4), self.J.ravel()), self.W.ravel()); self.sheath()

    def share(self, *words): return self.S[:, [i for i, k in enumerate(self.names) if any(w in k for w in words)]].sum(1)

    def sheath(self):
        """a child's game: what is between the hind legs becomes plain belly"""
        P = self.P; z = P[:, 2]; half = np.interp(z, [-.64, -.56, -.46, -.38, -.30, -.20, -.15], [.030, .045, .062, .088, .098, .100, .085]); inside = (np.abs(P[:, 0] - np.interp(z, [-.6, -.2], [.0, .0])) < half) & (z > -.62) & (z < -.165) & (P[:, 1] < 1.10) & (P[:, 1] > .93); n = len(P)
        L, A = laplace(self.T, n); comp = sp.csgraph.connected_components(A[inside][:, inside], directed=False)[1]; idx = np.flatnonzero(inside); idx = idx[comp == np.argmax(np.bincount(comp))]; free = np.zeros(n, bool); free[idx] = True
        K = (L.T @ L).tocsr(); a = K[idx][:, idx]; b = -K[idx][:, np.flatnonzero(~free)] @ P[~free]; new = sl.spsolve((a + 1e-9 * sp.eye(len(idx))).tocsc(), b); self.P = P = P.copy(); P[idx] = new; N = normals(P, self.T); ring = free.copy()
        for _ in range(2): ring |= np.asarray(A @ ring) > 0
        self.N[ring] = N[ring]; self.heal = free; self.heal_ring = ring; w = sl.spsolve(L[idx][:, idx].tocsc(), -L[idx][:, np.flatnonzero(~free)] @ self.S[~free]); w = np.maximum(w, 0); self.S[idx] = w / w.sum(1, keepdims=True); top = np.argsort(-self.S[idx], 1)[:, :4]; q = np.take_along_axis(self.S[idx], top, 1); self.J[idx] = top; self.W[idx] = q / q.sum(1, keepdims=True)
        self.healed = len(idx)

    def bones(self, pose=None):
        W = self.g.world(pose); ib = self.g.get(self.g.j['skins'][0]['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1); return np.stack([W[i] for i in self.joints]) @ ib
