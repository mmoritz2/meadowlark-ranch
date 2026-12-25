"""How open every point of a shape is to the sky and the ground: soft shade in folds and under the belly."""
import numpy as np
from numba import njit, prange


@njit(parallel=True, cache=True)
def _lit(P, N, D, R, U, V, zb, lo, scale, bias, out):
    w = zb.shape[0]
    for i in prange(P.shape[0]):
        c = N[i, 0] * D[0] + N[i, 1] * D[1] + N[i, 2] * D[2]
        if c <= 0: continue
        x = int(((P[i] * U).sum() - lo[0]) * scale); y = int(((P[i] * V).sum() - lo[1]) * scale); z = -(P[i] * D).sum()
        if 0 <= x < w and 0 <= y < w and z < zb[y, x] + bias: out[i] += c


@njit(cache=True)
def _depth(S, tris, zb):
    w = zb.shape[0]
    for t in range(tris.shape[0]):
        a, b, c = tris[t]; x0, y0, z0 = S[a]; x1, y1, z1 = S[b]; x2, y2, z2 = S[c]; det = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0)
        if abs(det) < 1e-12: continue
        for y in range(max(0, int(min(y0, y1, y2))), min(w - 1, int(max(y0, y1, y2)) + 1) + 1):
            for x in range(max(0, int(min(x0, x1, x2))), min(w - 1, int(max(x0, x1, x2)) + 1) + 1):
                u = ((x + .5 - x0) * (y2 - y0) - (x2 - x0) * (y + .5 - y0)) / det; v = ((x1 - x0) * (y + .5 - y0) - (x + .5 - x0) * (y1 - y0)) / det
                if u < -.01 or v < -.01 or u + v > 1.01: continue
                z = z0 + u * (z1 - z0) + v * (z2 - z0)
                if z < zb[y, x]: zb[y, x] = z


def sky_light(points, normals, skin, indices, rays=90, w=900):
    """How open each point is to the sky and ground, so folds and the belly sit in soft shade."""
    out = np.zeros(len(points)); total = 0; k = np.arange(rays) + .5; y = 1 - 2 * k / rays; ph = np.pi * (1 + 5 ** .5) * k; r = np.sqrt(1 - y * y)
    dirs = np.stack([r * np.cos(ph), y, r * np.sin(ph)], 1); weight = np.where(dirs[:, 1] > 0, 1, .55); full = np.zeros(len(points))
    for D, g in zip(dirs, weight):
        U = np.cross(D, [0, 0, 1.] if abs(D[2]) < .9 else [1., 0, 0]); U /= np.linalg.norm(U); V = np.cross(D, U); a, b = skin @ U, skin @ V; lo = np.array([a.min(), b.min()]) - .02; scale = w / (max(np.ptp(a), np.ptp(b)) + .04)
        zb = np.full((w, w), 1e9); _depth(np.stack([(a - lo[0]) * scale, (b - lo[1]) * scale, -(skin @ D)], 1), indices, zb)
        o = np.zeros(len(points)); _lit(points, normals, D, None if False else np.zeros(1), U, V, zb, lo, scale, .012, o); out += o * g; full += np.maximum(normals @ D, 0) * g
    return out / np.maximum(full, 1e-6)
