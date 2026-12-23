"""Middle and far body: fewer triangles on the same points of the near one, so all three share one set of numbers."""
import numpy as np
from thin import thin


def corners(T, uv, part):
    """one number for every (point, piece): rows of [point, u, v] and the triangles that use them"""
    key = T.reshape(-1).astype(np.int64) * 100000 + np.repeat(part, 3); u, first, inv = np.unique(key, return_index=True, return_inverse=True); return T.reshape(-1)[first], uv.reshape(-1, 2)[first], inv.reshape(-1, 3), u


def seams(T, part):
    e = np.sort(np.r_[T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]], 1); p = np.tile(part, 3); o = np.lexsort((e[:, 1], e[:, 0])); e, p = e[o], p[o]; m = (e[1:] == e[:-1]).all(1) & (p[1:] != p[:-1]); return e[:-1][m]


def fewer(P, T, part, keys, target, imp, w, **k):
    t, src = thin(P, T, target, imp, w, seams(T, part), **k); at = t.astype(np.int64) * 100000 + part[src][:, None]; i = np.searchsorted(keys, at); assert (keys[np.minimum(i, len(keys) - 1)] == at).all(); return i, t, part[src]
