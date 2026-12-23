"""Pictures for a breed: the muscle normal map and the painted coat, both in the body's own UVs.

The normal map is solved against the exact tangent frame three.js builds from UV
derivatives, so it can be used as an ordinary `normalMap` with no extra vertex data.
"""
import numpy as np, cv2
from numba import njit, prange
from horse_source import *


@njit(cache=True)
def _cover(uv, tris, size, tri, bary):
    for t in range(tris.shape[0]):
        a, b, c = tris[t]; x0, y0 = uv[a]; x1, y1 = uv[b]; x2, y2 = uv[c]
        det = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0)
        if abs(det) < 1e-12: continue
        for y in range(max(0, int(min(y0, y1, y2) - 1)), min(size - 1, int(max(y0, y1, y2) + 1)) + 1):
            for x in range(max(0, int(min(x0, x1, x2) - 1)), min(size - 1, int(max(x0, x1, x2) + 1)) + 1):
                px, py = x + .5, y + .5
                u = ((px - x0) * (y2 - y0) - (x2 - x0) * (py - y0)) / det; v = ((x1 - x0) * (py - y0) - (px - x0) * (y1 - y0)) / det
                if u < -1e-5 or v < -1e-5 or u + v > 1 + 1e-5: continue
                tri[y, x] = t; bary[y, x, 0] = 1 - u - v; bary[y, x, 1] = u; bary[y, x, 2] = v


class Atlas:
    """Every texel of the body texture as a point on the skin."""
    def __init__(self, uv, indices, size):
        self.size, self.indices, self.uv = size, indices, uv
        tri = np.full((size, size), -1, np.int64); bary = np.zeros((size, size, 3)); _cover((uv % 1) * size if (uv.min() < -.01 or uv.max() > 1.01) else uv * size, indices, size, tri, bary)
        self.mask = tri >= 0; self.tri = tri[self.mask]; self.bary = bary[self.mask]
        gap = cv2.distanceTransformWithLabels((~self.mask).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)[1]
        ids = np.zeros(gap.max() + 1, np.int64); ids[gap[self.mask]] = np.arange(self.mask.sum()); self.fill = ids[gap]

    def at(self, v): return np.einsum('nk,nk...->n...', self.bary, v[self.indices[self.tri]])
    def picture(self, values, fill=None): return values[self.fill if fill is None else fill]

    def over_the_edge(self, group, rest, reach=9):
        """In the source layout the picture of the body lies on top of the one inside the eye sockets, edge to edge, so a
        line of socket grey shows along the seams of the legs. Here the body's own colour runs on for a few texels."""
        of = group[self.indices[self.tri, 0]]; y = rest[self.indices[self.tri, 0], 1]
        low = np.full(of.max() + 1, np.inf); np.minimum.at(low, of, y); inner = np.zeros(self.mask.shape, bool); inner[self.mask] = low[of] > 1.9
        skin = self.mask & ~inner; far, near = cv2.distanceTransformWithLabels((~skin).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
        own = np.zeros(self.mask.shape, np.int64); own[self.mask] = np.arange(self.mask.sum()); ids = np.zeros(near.max() + 1, np.int64); ids[near[skin]] = own[skin]; return np.where(inner & (far < reach), ids[near], self.fill)


def relief_normal(atlas, B, eps=.0011):
    """Where the skin really faces, against what the vertices already show."""
    r = atlas.at(B['rest'][0]); n = unit(atlas.at(B['rest_normal'])); base = unit(atlas.at(B['base_normal'])); seen = unit(atlas.at(B['normal']))
    ref = np.where(np.abs(n[:, 1:2]) < .8, [[0, 1., 0]], [[1., 0, 0]]); a = unit(np.cross(ref, n)); b = np.cross(n, a); R, k = B['relief'], B['relief_scale']
    k = k * (atlas.at(R.inside.astype(float)) < .5)
    slope = [(R.height(r + e * eps, n) - R.height(r - e * eps, n)) * k / (2 * eps) for e in (a, b)]
    # skin over muscle never turns sharper than about forty degrees: ease the steep edges
    steep = np.hypot(*slope); ease = 1 / np.sqrt(1 + (steep / .85) ** 2); slope = [s * ease for s in slope]
    # carry the slope from the resting skin onto the carried one: turn by the change of normal
    axis = np.cross(n, base); c = (n * base).sum(1, keepdims=True); turn = lambda v: v * c + np.cross(axis, v) + axis * (axis * v).sum(1, keepdims=True) / (1 + c)
    want = unit(base - turn(a) * slope[0][:, None] - turn(b) * slope[1][:, None])
    height = R.height(r, n) * k
    return r, n, base, seen, want, height


def tangent_map(atlas, skin, seen, want):
    """Coefficients of `want` in three.js's getTangentFrame built on the seen normal."""
    I = atlas.indices[atlas.tri]; p = skin[I]; uv = atlas.uv[I]; e1, e2 = p[:, 1] - p[:, 0], p[:, 2] - p[:, 0]; d1, d2 = uv[:, 1] - uv[:, 0], uv[:, 2] - uv[:, 0]
    N = seen; q1 = np.cross(e2, N); q0 = np.cross(N, e1)
    T = q1 * d1[:, :1] + q0 * d2[:, :1]; Bt = q1 * d1[:, 1:] + q0 * d2[:, 1:]
    s = 1 / np.sqrt(np.maximum(np.maximum((T * T).sum(1), (Bt * Bt).sum(1)), 1e-30))[:, None]; hand = np.sign((np.cross(e1, e2) * N).sum(1, keepdims=True)); hand[hand == 0] = 1
    T, Bt = T * s * hand, Bt * s * hand
    w = want / np.maximum((want * N).sum(1, keepdims=True), .25); d = w - N * (w * N).sum(1, keepdims=True)
    # in a tight fold, as at the throat, the skin's own direction wins: never lean further than about 35 degrees
    far = np.linalg.norm(d, axis=1, keepdims=True); d = d / (1 + (far / .7) ** 4) ** .25
    tt, bb, tb = (T * T).sum(1), (Bt * Bt).sum(1), (T * Bt).sum(1); det = np.maximum(tt * bb - tb * tb, 1e-4); x, y = (d * T).sum(1), (d * Bt).sum(1)
    m = np.stack([(bb * x - tb * y) / det, (tt * y - tb * x) / det, np.ones(len(x))], 1); m[:, :2] = np.clip(m[:, :2], -1.6, 1.6)
    return unit(m)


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
