"""Our own triangle thinner: quadric error, always onto an existing point (so skin weights, normals and picture places
stay exactly those of the original), never across a seam, never turning a triangle over."""
import heapq
import numpy as np
from numba import njit


@njit(cache=True)
def _cost(Q, u, v, P, imp, w, stiff):
    x, y, z = P[v]; q = Q[u] + Q[v]
    e = q[0] * x * x + 2 * q[1] * x * y + 2 * q[2] * x * z + 2 * q[3] * x + q[4] * y * y + 2 * q[5] * y * z + 2 * q[6] * y + q[7] * z * z + 2 * q[8] * z + q[9]
    l = (P[u, 0] - x) ** 2 + (P[u, 1] - y) ** 2 + (P[u, 2] - z) ** 2; d = 0.
    for k in range(w.shape[1]): d += (w[u, k] - w[v, k]) ** 2
    return (max(e, 0.) + 1e-4 * l * l + stiff * d * l * l) * imp[u] + 1e-16 * l


@njit(cache=True)
def _thin(P, T, seam, imp, w, target, stiff, limit):
    n = len(P); m = len(T); T = T.copy(); live = np.ones(m, np.bool_); vt = [[0 for _ in range(0)] for _ in range(n)]; Q = np.zeros((n, 10)); stamp = np.zeros(n, np.int64); dead = np.zeros(n, np.bool_); to = np.arange(n)
    for t in range(m):
        a, b, c = T[t]; e = P[b] - P[a]; f = P[c] - P[a]; g = np.array([e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]); s = np.sqrt((g ** 2).sum()); 
        for v in (a, b, c): vt[v].append(t)
        if s < 1e-18: continue
        g /= s; d = -(g * P[a]).sum(); q = np.array([g[0] * g[0], g[0] * g[1], g[0] * g[2], g[0] * d, g[1] * g[1], g[1] * g[2], g[1] * d, g[2] * g[2], g[2] * d, d * d]) * s
        for v in (a, b, c): Q[v] += q
    sn = [[0 for _ in range(0)] for _ in range(n)]
    for k in range(len(seam)):
        a, b = seam[k]; sn[a].append(b); sn[b].append(a)
    for a, b in seam:                                # a wall along every seam and edge keeps its line
        for t in vt[a]:
            if b in (T[t, 0], T[t, 1], T[t, 2]):
                i, j, k = T[t]; e = P[j] - P[i]; f = P[k] - P[i]; g = np.array([e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]); r = P[b] - P[a]; h = np.array([r[1] * g[2] - r[2] * g[1], r[2] * g[0] - r[0] * g[2], r[0] * g[1] - r[1] * g[0]]); s = np.sqrt((h ** 2).sum())
                if s < 1e-18: continue
                h /= s; d = -(h * P[a]).sum(); q = np.array([h[0] * h[0], h[0] * h[1], h[0] * h[2], h[0] * d, h[1] * h[1], h[1] * h[2], h[1] * d, h[2] * h[2], h[2] * d, d * d]) * (r ** 2).sum() * 4; Q[a] += q; Q[b] += q
    heap = [(0., 0, 0, 0, 0)]; heap.pop()
    for t in range(m):
        for k in range(3):
            a = T[t, k]; b = T[t, (k + 1) % 3]; heap.append((_cost(Q, a, b, P, imp, w, stiff), a, b, 0, 0)); heap.append((_cost(Q, b, a, P, imp, w, stiff), b, a, 0, 0))
    heapq.heapify(heap); left = m
    while left > target and len(heap):
        c, u, v, su, sv = heapq.heappop(heap)
        if c > limit: break
        if dead[u] or dead[v] or stamp[u] != su or stamp[v] != sv: continue
        if len(sn[u]):                                # a seam point only slides along its seam
            if len(sn[u]) != 2 or v not in sn[u]: continue
        vt[u] = [t for t in vt[u] if live[t]]; vt[v] = [t for t in vt[v] if live[t]]; near = set([-1]); com = set([-1]); near_v = set([-1])
        for t in vt[v]:
            for k in range(3): near_v.add(T[t, k])
        for t in vt[u]:
            for k in range(3):
                q = T[t, k]
                if q != u and q != v:
                    near.add(q)
                    if q in near_v: com.add(q)
        both = 0
        for t in vt[u]:
            if T[t, 0] == v or T[t, 1] == v or T[t, 2] == v: both += 1
        if len(com) - 1 != both or both == 0: continue
        if len(vt[u]) + len(vt[v]) - 2 * both > 14: continue
        ok = True
        for t in vt[u]:
            if T[t, 0] == v or T[t, 1] == v or T[t, 2] == v: continue
            a0 = P[T[t, 0]]; b0 = P[T[t, 1]]; c0 = P[T[t, 2]]; e = b0 - a0; f = c0 - a0; g0 = np.array([e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]])
            a1 = P[v] if T[t, 0] == u else a0; b1 = P[v] if T[t, 1] == u else b0; c1 = P[v] if T[t, 2] == u else c0; e = b1 - a1; f = c1 - a1; g1 = np.array([e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]); l0 = np.sqrt((g0 ** 2).sum()); l1 = np.sqrt((g1 ** 2).sum()); long = max((e ** 2).sum(), (f ** 2).sum(), ((c1 - b1) ** 2).sum())
            if l1 < 1e-14 or (g0 * g1).sum() < .30 * l0 * l1 or l1 < .06 * long: ok = False; break
        if not ok: continue
        for t in vt[u]:
            if T[t, 0] == v or T[t, 1] == v or T[t, 2] == v: live[t] = False; left -= 1; continue
            for k in range(3):
                if T[t, k] == u: T[t, k] = v
            vt[v].append(t)
        if len(sn[u]):
            o = sn[u][0] if sn[u][1] == v else sn[u][1]; sn[v] = [q for q in sn[v] if q != u]; sn[o] = [q for q in sn[o] if q != u]
            if o != v and o not in sn[v]: sn[v].append(o); sn[o].append(v)
        Q[v] += Q[u]; imp[v] = max(imp[v], imp[u]); dead[u] = True; to[u] = v; stamp[v] += 1; vt[v] = [t for t in vt[v] if live[t]]; seen = set([-1])
        for t in vt[v]:
            for k in range(3): seen.add(T[t, k])
        for q in seen:
            if q < 0 or q == v: continue
            heapq.heappush(heap, (_cost(Q, v, q, P, imp, w, stiff), v, q, stamp[v], stamp[q])); heapq.heappush(heap, (_cost(Q, q, v, P, imp, w, stiff), q, v, stamp[q], stamp[v]))
    return T, live, to


def thin(P, T, target, imp=None, w=None, seam=None, stiff=.02, limit=1e9):
    """P points (welded), T triangles; returns the triangles that stay (same point numbers) and which triangle each was"""
    seam = np.zeros((0, 2), np.int64) if seam is None or not len(seam) else np.asarray(seam, np.int64)
    T2, live, to = _thin(P.astype(np.float64), T.astype(np.int64), seam, np.ones(len(P)) if imp is None else imp.astype(float).copy(), np.zeros((len(P), 1)) if w is None else w.astype(float), target, stiff, limit); return T2[live], np.flatnonzero(live)
