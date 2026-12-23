"""A new layout for the coat pictures: a few large pieces with room between them, in place of 6207 small ones.
Pieces start as left and right halves of each part of the horse and are halved again until each lies flat."""
import numpy as np, scipy.sparse as sp, scipy.sparse.linalg as sl, heapq
from numba import njit


def frame(P, T):
    e1 = P[T[:, 1]] - P[T[:, 0]]; e2 = P[T[:, 2]] - P[T[:, 0]]; l = np.maximum(np.linalg.norm(e1, axis=1), 1e-12); x = e1 / l[:, None]; n = np.cross(e1, e2); a = np.linalg.norm(n, axis=1); n = n / np.maximum(a, 1e-20)[:, None]; y = np.cross(n, x)
    q = np.zeros((len(T), 3, 2)); q[:, 1, 0] = l; q[:, 2, 0] = (e2 * x).sum(1); q[:, 2, 1] = np.maximum((e2 * y).sum(1), 1e-9); return q, n, a / 2


def pieces(T, label):
    """connected pieces of equal label"""
    m = len(T); e = np.sort(np.r_[T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]], 1); t = np.tile(np.arange(m), 3); o = np.lexsort((e[:, 1], e[:, 0])); e, t = e[o], t[o]; same = (e[1:] == e[:-1]).all(1); a, b = t[:-1][same], t[1:][same]; k = label[a] == label[b]
    return sp.csgraph.connected_components(sp.coo_matrix((np.ones(k.sum()), (a[k], b[k])), shape=(m, m)), directed=False)[1], a, b


def rims(T):
    """the outline loops of a piece, and whether it is a disk"""
    h = {(int(a), int(b)) for t in T for a, b in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0]))}; nxt = {}
    for a, b in h:
        if (b, a) not in h:
            if a in nxt: return None                      # pinched
            nxt[a] = b
    loops = []
    while nxt:
        s = next(iter(nxt)); l = [s]; c = nxt.pop(s)
        while c != s: l.append(c); c = nxt.pop(c)
        loops.append(l)
    return loops


def flatten(P, T, turns=24):
    """as-rigid-as-possible, from a round start that never folds; None when the piece is no disk"""
    u, t = np.unique(T, return_inverse=True); t = t.reshape(-1, 3); p = P[u]; n = len(u); loops = rims(t)
    if loops is None or len(loops) != 1 or len(u) - (len(t) * 3 + len(loops[0])) // 2 + len(t) != 1: return None
    q, _, area = frame(p, t); L = np.array(loops[0]); s = np.r_[0, np.cumsum(np.linalg.norm(p[np.roll(L, -1)] - p[L], axis=1))]; r = np.sqrt(area.sum() / np.pi); a = s[:-1] / s[-1] * 2 * np.pi; x = np.zeros((n, 2)); x[L] = np.c_[np.cos(a), np.sin(a)] * r
    cot = np.zeros((len(t), 3))
    for k in range(3): a_, b_ = q[:, (k + 1) % 3] - q[:, k], q[:, (k + 2) % 3] - q[:, k]; cot[:, k] = np.clip((a_ * b_).sum(1) / np.maximum(np.abs(a_[:, 0] * b_[:, 1] - a_[:, 1] * b_[:, 0]), 1e-12), .02, 20)
    i, j, w = [], [], []
    for k in range(3): i.append(t[:, (k + 1) % 3]); j.append(t[:, (k + 2) % 3]); w.append(cot[:, k])
    i, j, w = np.concatenate(i), np.concatenate(j), np.concatenate(w); A = sp.coo_matrix((np.r_[w, w], (np.r_[i, j], np.r_[j, i])), shape=(n, n)).tocsr(); U = A.copy(); U.data[:] = 1
    free = np.setdiff1d(np.arange(n), L)
    if len(free): D = (sp.diags(np.asarray(U.sum(1)).ravel()) - U).tocsr(); x[free] = sl.spsolve(D[free][:, free].tocsc(), -D[free][:, L] @ x[L]).reshape(-1, 2)
    K = (sp.diags(np.asarray(A.sum(1)).ravel()) - A).tocsc(); K = K + sp.coo_matrix(([1e-6], ([0], [0])), shape=(n, n)); solve = sl.factorized(K.tocsc()); best = loose = x; stuck = 0
    for _ in range(turns):
        X = x[t]; S = np.zeros((len(t), 2, 2))
        for k in range(3): S += cot[:, k, None, None] * np.einsum('ni,nj->nij', X[:, (k + 1) % 3] - X[:, (k + 2) % 3], q[:, (k + 1) % 3] - q[:, (k + 2) % 3])
        c, d = S[:, 0, 0] + S[:, 1, 1], S[:, 1, 0] - S[:, 0, 1]; l = np.maximum(np.hypot(c, d), 1e-20); c, d = c / l, d / l; b = np.zeros((n, 2))
        for k in range(3):
            v = q[:, (k + 1) % 3] - q[:, (k + 2) % 3]; r_ = cot[:, k, None] * np.c_[c * v[:, 0] - d * v[:, 1], d * v[:, 0] + c * v[:, 1]]; np.add.at(b, t[:, (k + 1) % 3], r_); np.add.at(b, t[:, (k + 2) % 3], -r_)
        new = np.c_[solve(b[:, 0]), solve(b[:, 1])]; d = new - x; step = 1.
        if (signed(new, t) <= 1e-3 * area).any():           # go only as far as no triangle turns over (some may stand still)
            while step > .02 and (signed(x + step * d, t) <= 1e-3 * area).any(): step *= .6
            if step <= .02: loose = new; stuck += 1
            if stuck > 1: break
            if step <= .02: x = x + .02 * d if not (signed(x + .02 * d, t) <= 0).any() else x; continue
        x = x + step * d; best = x
    if stuck and (signed(loose, t) <= 0).sum() <= max(1, .004 * len(t)) and np.abs(signed(loose, t))[signed(loose, t) <= 0].sum() < .001 * area.sum(): best = loose
    return u, t, best, q, area


def signed(x, t): a = x[t[:, 1]] - x[t[:, 0]]; b = x[t[:, 2]] - x[t[:, 0]]; return (a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0]) / 2


def stretch(x, t, q):
    d = q[:, 1, 0] * q[:, 2, 1]; a, b = x[t[:, 1]] - x[t[:, 0]], x[t[:, 2]] - x[t[:, 0]]; J0 = a / q[:, 1, :1]; J1 = (b - J0 * q[:, 2, :1]) / q[:, 2, 1:]; e, f = (J0 ** 2).sum(1) + (J1 ** 2).sum(1), np.abs(J0[:, 0] * J1[:, 1] - J0[:, 1] * J1[:, 0]); r = np.sqrt(np.maximum(e * e - 4 * f * f, 0)); return np.sqrt((e + r) / 2), np.sqrt(np.maximum((e - r) / 2, 0))


@njit(cache=True)
def cover(x, t, w, h):
    g = np.zeros((h, w), np.int32)
    for k in range(len(t)):
        ax, ay = x[t[k, 0]]; bx, by = x[t[k, 1]]; cx, cy = x[t[k, 2]]; d = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay)
        if abs(d) < 1e-12: continue
        for j in range(max(0, int(min(ay, by, cy))), min(h - 1, int(max(ay, by, cy)) + 1) + 1):
            for i in range(max(0, int(min(ax, bx, cx))), min(w - 1, int(max(ax, bx, cx)) + 1) + 1):
                px, py = i + .5, j + .5; u = ((px - ax) * (cy - ay) - (cx - ax) * (py - ay)) / d; v = ((bx - ax) * (py - ay) - (px - ax) * (by - ay)) / d
                if u >= 0 and v >= 0 and u + v <= 1: g[j, i] += 1
    return g


def halve(P, T, N, area):
    """two connected halves, each as flat as can be: seeds that look furthest apart, grown over the surface"""
    m = len(T); C = P[T].mean(1); size = np.linalg.norm(np.ptp(C, 0)) + 1e-9; _, a, b = pieces(T, np.zeros(m, int)); nb = [[] for _ in range(m)]
    for i, j in zip(a, b): nb[i].append(j); nb[j].append(i)
    mean = (N * area[:, None]).sum(0); s0 = int(np.argmin(N @ mean + 0 * area)); s1 = int(np.argmin(N @ N[s0] - .3 * np.linalg.norm(C - C[s0], axis=1) / size)); seeds = [s0, s1]; lab = None
    for _ in range(8):
        NN = [N[s] for s in seeds] if lab is None else [(lambda v: v / max(np.linalg.norm(v), 1e-9))((N[lab == k] * area[lab == k, None]).sum(0)) for k in (0, 1)]; CC = [C[s] for s in seeds] if lab is None else [np.average(C[lab == k], axis=0, weights=area[lab == k]) for k in (0, 1)]
        E = np.stack([((N - NN[k]) ** 2).sum(1) + .55 * ((C - CC[k]) ** 2).sum(1) / size ** 2 * 4 for k in (0, 1)], 1)
        if lab is not None: seeds = [int(np.flatnonzero(lab == k)[np.argmin(E[lab == k, k])]) for k in (0, 1)]
        new = np.full(m, -1); heap = [(0., seeds[0], 0), (0., seeds[1], 1)]
        while heap:
            _, i, k = heapq.heappop(heap)
            if new[i] >= 0: continue
            new[i] = k
            for j in nb[i]:
                if new[j] < 0: heapq.heappush(heap, (float(E[j, k]), j, k))
        if (new == 1).sum() == 0 or (new == 0).sum() == 0: new = np.zeros(m, int); new[seeds[1]] = 1
        if lab is not None and (new == lab).all(): break
        lab = new
    return lab


def unwrap(P, T, label, density, worst=1.55, smallest=24, log=print):
    """returns corner places (triangles, 3, 2) in 0..1 and the piece number of every triangle"""
    q, N, area = frame(P, T); comp, a, b = pieces(T, label)
    for _ in range(60):                                   # crumbs join the neighbour they touch most
        n = np.bincount(comp); small = np.flatnonzero((n > 0) & (n < smallest))
        if not len(small): break
        c = small[np.argmin(n[small])]; k = (comp[a] == c) ^ (comp[b] == c)
        if not k.any(): break
        o = np.where(comp[a[k]] == c, comp[b[k]], comp[a[k]]); comp[comp == c] = np.bincount(o).argmax()
    todo = [np.flatnonzero(comp == c) for c in np.unique(comp)]; done = []; why = [0, 0, 0, 0]; log('start', len(todo))
    while todo:
        k = todo.pop(); r = flatten(P, T[k]) if len(k) > 1 else flatten(P, T[k]); ok = False
        if r:
            u, t, x, qq, ar = r; s1, s2 = stretch(x, t, qq); f = np.sqrt(np.average(s1 * s2, weights=ar)); s1, s2 = s1 / f, s2 / f; bad = np.maximum(s1, 1 / np.maximum(s2, 1e-6)); o = np.argsort(bad); w95 = bad[o][np.searchsorted(np.cumsum(ar[o]), .95 * ar.sum(), 'left').clip(0, len(o) - 1)]
            y = x - x.min(0); sc = 300 / max(y.max(), 1e-9); g = cover(y * sc, t, 302, 302); over = (g > 1).sum() / max((g > 0).sum(), 1); ok = w95 < worst and over < .006; why[0 if w95 >= worst else 1 if not ok else 2] += 1
        if ok or len(k) <= 2: done.append((k, u, t, x / f)); continue
        why[3] += r is None; l = halve(P, T[k], N[k], area[k])
        for h in (0, 1):
            z = k[l == h]; c, _, _ = pieces(T[z], np.zeros(len(z), int)); todo += [z[c == i] for i in np.unique(c)]
    log('stretched, folded over, good, no disk', why); log('pieces', len(done), 'largest', sorted([len(d[0]) for d in done])[::-1][:12]); return pack(done, T, density, log)


@njit(cache=True)
def _place(grid, m):
    H, W = grid.shape; h, w = m.shape; ys, xs = np.nonzero(m); best = (1 << 30, 0, 0)
    for y in range(H - h + 1):
        if y + h >= best[0]: break
        for x in range(W - w + 1):
            ok = True
            for k in range(len(ys)):
                if grid[y + ys[k], x + xs[k]]: ok = False; break
            if ok: best = (y + h, y, x); break
    return best


def pack(done, T, density, log, cells=256):
    """pieces laid close but never nearer than one cell (8 of 2048 points)"""
    from scipy.ndimage import binary_dilation
    items = []
    for k, u, t, x in done:
        d = np.sqrt(np.average(density[k] ** 2, weights=np.maximum(signed(x, t), 1e-12))); c = x - x.mean(0); w = np.linalg.eigh(c.T @ c)[1]; best = None
        for a in np.linspace(0, np.pi / 2, 24, endpoint=False):
            y = c @ np.array([[np.cos(a), -np.sin(a)], [np.sin(a), np.cos(a)]]); s = np.prod(np.ptp(y, 0))
            if best is None or s < best[0]: best = (s, y)
        y = best[1]
        if np.ptp(y[:, 0]) < np.ptp(y[:, 1]): y = np.c_[y[:, 1], -y[:, 0]]
        items.append((k, u, t, (y - y.min(0)) * d))
    total = sum(np.abs(signed(x, t)).sum() for _, _, t, x in items); order = sorted(range(len(items)), key=lambda i: -np.ptp(items[i][3][:, 1]) - .15 * np.ptp(items[i][3][:, 0])); full = np.ones((3, 3), bool)
    def attempt(s):
        grid = np.zeros((cells, cells), bool); at = {}
        for i in order:
            _, u, t, x = items[i]; best = None
            for turn in range(2):
                y = x * s if turn == 0 else np.c_[x[:, 1], np.ptp(x[:, 0]) - x[:, 0]][:, :] * s; w, h = int(np.ceil(np.ptp(y[:, 0]))) + 2, int(np.ceil(np.ptp(y[:, 1]))) + 2
                if w > cells or h > cells: continue
                m = cover((y + .5) * 4, t, w * 4 + 4, h * 4 + 4) > 0; H, W = m.shape; m = m[:H // 4 * 4, :W // 4 * 4].reshape(H // 4, 4, W // 4, 4).any((1, 3)); m = binary_dilation(np.pad(m, ((0, 1), (0, 1))), full); r = _place(grid, m)
                if r[0] < (1 << 30) and (best is None or r[0] < best[0][0]): best = (r, m, y)
            if best is None: return None
            r, m, y = best; h, w = m.shape; grid[r[1]:r[1] + h, r[2]:r[2] + w] |= m; at[i] = (y + .5 + np.array([r[2], r[1]])) / cells
        return at
    s = np.sqrt(cells * cells * .80 / total); got = None
    for _ in range(40):
        got = attempt(s)
        if got: break
        s *= .97
    out = np.zeros((len(T), 3, 2)); part = np.zeros(len(T), int)
    for n, (k, u, t, x) in enumerate(items): out[k] = got[n][t]; part[k] = n
    log('picture filled %.0f%%' % (100 * total * s * s / cells ** 2), 'points of 2048 per metre', round(s * 2048 / cells)); return out, part
