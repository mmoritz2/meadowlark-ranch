"""Paint the coat over from the original's crowded pictures into the new layout: for every point of the new picture the
place on the original's skin is looked up, and the original is read well inside its little square, so that no
neighbour's colour comes along. Relief is turned from the old picture's frame into the new one's."""
import numpy as np, cv2
from numba import njit, prange
from scipy.spatial import cKDTree
from look import frames


@njit(cache=True)
def _fill(uv, size, tri, bar):
    for t in range(len(uv)):
        ax, ay = uv[t, 0] * size; bx, by = uv[t, 1] * size; cx, cy = uv[t, 2] * size; d = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay)
        if abs(d) < 1e-9: continue
        for j in range(max(0, int(min(ay, by, cy))), min(size - 1, int(max(ay, by, cy)) + 1) + 1):
            for i in range(max(0, int(min(ax, bx, cx))), min(size - 1, int(max(ax, bx, cx)) + 1) + 1):
                px, py = i + .5, j + .5; u = ((px - ax) * (cy - ay) - (cx - ax) * (py - ay)) / d; v = ((bx - ax) * (py - ay) - (px - ax) * (by - ay)) / d
                if u >= -1e-6 and v >= -1e-6 and u + v <= 1 + 1e-6: tri[j, i] = t; bar[j, i, 0] = 1 - u - v; bar[j, i, 1] = u; bar[j, i, 2] = v


@njit(cache=True)
def _near(p, a, b, c):
    ab = b - a; ac = c - a; ap = p - a; d1 = (ab * ap).sum(); d2 = (ac * ap).sum()
    if d1 <= 0 and d2 <= 0: return 1., 0., 0.
    bp = p - b; d3 = (ab * bp).sum(); d4 = (ac * bp).sum()
    if d3 >= 0 and d4 <= d3: return 0., 1., 0.
    vc = d1 * d4 - d3 * d2
    if vc <= 0 and d1 >= 0 and d3 <= 0: v = d1 / (d1 - d3); return 1 - v, v, 0.
    cp = p - c; d5 = (ab * cp).sum(); d6 = (ac * cp).sum()
    if d6 >= 0 and d5 <= d6: return 0., 0., 1.
    vb = d5 * d2 - d1 * d6
    if vb <= 0 and d2 >= 0 and d6 <= 0: w = d2 / (d2 - d6); return 1 - w, 0., w
    va = d3 * d6 - d5 * d4
    if va <= 0 and (d4 - d3) >= 0 and (d5 - d6) >= 0: w = (d4 - d3) / ((d4 - d3) + (d5 - d6)); return 0., 1 - w, w
    s = va + vb + vc; return va / s, vb / s, vc / s


@njit(cache=True, parallel=True)
def _find(tt, bb, P, N, T, HP, HT, HN, start, cand, out_t, out_b):
    for i in prange(len(tt)):
        t = T[tt[i]]; p = P[t[0]] * bb[i, 0] + P[t[1]] * bb[i, 1] + P[t[2]] * bb[i, 2]; n = N[t[0]] * bb[i, 0] + N[t[1]] * bb[i, 1] + N[t[2]] * bb[i, 2]; n = n / np.sqrt((n * n).sum()); best = 1e30
        for k in range(start[tt[i]], start[tt[i] + 1]):
            h = cand[k]; q = HT[h]; u, v, w = _near(p, HP[q[0]], HP[q[1]], HP[q[2]]); d = HP[q[0]] * u + HP[q[1]] * v + HP[q[2]] * w - p; e = (d * d).sum() + 2e-5 * max(0., .55 - (HN[h] * n).sum()) ** 2 * 10
            if e < best: best = e; out_t[i] = h; out_b[i, 0] = u; out_b[i, 1] = v; out_b[i, 2] = w


def read(im, uv):
    n = len(uv); m = -n % 8192; q = np.r_[uv, np.zeros((m, 2))]; o = cv2.remap(im, (q[:, 0] * im.shape[1] - .5).astype(np.float32).reshape(-1, 8192), (q[:, 1] * im.shape[0] - .5).astype(np.float32).reshape(-1, 8192), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE); return o.reshape(-1, *im.shape[2:])[:n].astype(np.float32)


def inset(b, tri_uv, size, room):
    """keep every reading at least `room` points of the original picture away from the edges of its own triangle's piece"""
    a = tri_uv * size; area = np.abs((a[:, 1, 0] - a[:, 0, 0]) * (a[:, 2, 1] - a[:, 0, 1]) - (a[:, 2, 0] - a[:, 0, 0]) * (a[:, 1, 1] - a[:, 0, 1])); e = np.stack([np.linalg.norm(a[:, 2] - a[:, 1], axis=1), np.linalg.norm(a[:, 0] - a[:, 2], axis=1), np.linalg.norm(a[:, 1] - a[:, 0], axis=1)], 1); return np.minimum(room * e / np.maximum(area, 1e-9)[:, None], .30)


def original(h, T, uv, size):
    """where on the original's skin every point of the new picture lies: rows, cols, new triangle + place, old triangle + place"""
    tri = np.full((size, size), -1, np.int32); bar = np.zeros((size, size, 3), np.float32); _fill(uv, size, tri, bar); y, x = np.nonzero(tri >= 0); tt = tri[y, x].astype(np.int64); bb = bar[y, x].astype(np.float64); P, HT = h.P, h.T
    HC = P[HT].mean(1); hr = np.linalg.norm(P[HT] - HC[:, None], axis=2).max(1); C = P[T].mean(1); r = np.linalg.norm(P[T] - C[:, None], axis=2).max(1); tree = cKDTree(HC); lists = tree.query_ball_point(C, r + .006); far = np.array([len(l) for l in lists]) < 3
    for i in np.flatnonzero(far): lists[i] = list(tree.query(C[i], 12)[1])
    start = np.r_[0, np.cumsum([len(l) for l in lists])].astype(np.int64); cand = np.concatenate([np.asarray(l, np.int64) for l in lists]); f = np.cross(P[HT[:, 1]] - P[HT[:, 0]], P[HT[:, 2]] - P[HT[:, 0]]); f /= np.maximum(np.linalg.norm(f, axis=1, keepdims=True), 1e-20)
    ot = np.zeros(len(tt), np.int64); ob = np.zeros((len(tt), 3)); _find(tt, bb, P, h.N, T, P, HT, f, start, cand, ot, ob); return y, x, tt, bb, ot, ob


def edge_table(h):
    """for every side of every old triangle: is the neighbour in the same piece of the old picture?"""
    T, c = h.T, h.corner; key = {}; n = len(T); joined = np.zeros((n, 3), bool); e = np.stack([T[:, [1, 2]], T[:, [2, 0]], T[:, [0, 1]]], 1); s = np.sort(e, 2); q = s.reshape(-1, 2); o = np.lexsort((q[:, 1], q[:, 0])); m = (q[o][1:] == q[o][:-1]).all(1); a, b = o[:-1][m], o[1:][m]
    def ends(i): t, k = i // 3, i % 3; p, r = (k + 1) % 3, (k + 2) % 3; u, v = c[t, p], c[t, r]; sw = T[t, p] > T[t, r]; return np.where(sw[:, None], v, u), np.where(sw[:, None], u, v)
    (a1, a2), (b1, b2) = ends(a), ends(b); ok = (np.abs(a1 - b1).max(1) < 2e-5) & (np.abs(a2 - b2).max(1) < 2e-5); joined.reshape(-1)[a[ok]] = True; joined.reshape(-1)[b[ok]] = True; return joined


def bake(h, T, uv, pictures, size=2048, over=2, heal=None, log=print):
    """pictures: rgb, normal, rm (rough, metal) as uint8 arrays; returns the same three, new layout, float 0..1"""
    n = size * over; y, x, tt, bb, ot, ob = original(h, T, uv, n); log('points', len(tt)); joined = edge_table(h); cuv = h.corner[ot]; src = pictures['rgb'].shape[0]; lim = inset(ob, cuv, src, 2.2); lim = np.where(joined[ot], 0, lim); b = np.maximum(ob, lim); b /= b.sum(1, keepdims=True); at = np.einsum('nk,nkj->nj', b, cuv)
    rgb = read(pictures['rgb'], at); rm = read(pictures['rm'], at); nm = read(pictures['normal'], at) / 127.5 - 1; nm[:, 2] = np.maximum(nm[:, 2], .05)
    # old frame -> skin direction
    N = np.einsum('nk,nkj->nj', ob, h.N[h.T[ot]]); N /= np.linalg.norm(N, axis=1, keepdims=True); flatT = np.arange(len(h.T) * 3).reshape(-1, 3); du, dv = frames(h.P[h.T].reshape(-1, 3), h.corner.reshape(-1, 2), flatT, N, ot); w = du * nm[:, :1] - dv * nm[:, 1:2] + N * nm[:, 2:]; w /= np.linalg.norm(w, axis=1, keepdims=True)
    if heal is not None:
        m, col, rrm, grain = heal; k = np.einsum('nk,nk->n', ob, m[h.T[ot]])[:, None]; g = np.einsum('nk,nk->n', ob, grain[h.T[ot]]); f = g > .01; mott = np.ones(len(g)); mott[f] += g[f] * mottle(np.einsum('nk,nkj->nj', ob[f], h.P[h.T[ot[f]]])); rgb = rgb * (1 - k) + np.einsum('nk,nkj->nj', ob, col[h.T[ot]]) * mott[:, None] * k; rm = rm * (1 - k) + np.einsum('nk,nkj->nj', ob, rrm[h.T[ot]]) * k; w = w * (1 - k) + N * k; w /= np.linalg.norm(w, axis=1, keepdims=True)
    # skin direction -> new frame
    n2 = np.einsum('nk,nkj->nj', bb, h.N[T[tt]]); n2 /= np.linalg.norm(n2, axis=1, keepdims=True); fT = np.arange(len(T) * 3).reshape(-1, 3); du, dv = frames(h.P[T].reshape(-1, 3), uv.reshape(-1, 2), fT, n2, tt); M = np.stack([du, -dv, n2], 2); s = np.linalg.solve(M + 1e-9 * np.eye(3), w[..., None])[..., 0]; s[:, 2] = np.maximum(s[:, 2], .08); s /= np.linalg.norm(s, axis=1, keepdims=True)
    out = {}; hit = np.zeros((n, n), np.float32); hit[y, x] = 1; small = lambda a: a.reshape(size, over, size, over, -1).sum((1, 3))
    c = small(hit)
    for name, v in (('rgb', (rgb / 255) ** 2.2), ('rm', rm / 255), ('normal', s)):
        im = np.zeros((n, n, v.shape[1]), np.float32); im[y, x] = v; im = small(im) / np.maximum(c, 1)
        if name == 'rgb': im = im ** (1 / 2.2)
        if name == 'normal': im /= np.maximum(np.linalg.norm(im, axis=2, keepdims=True), 1e-9); im = im * .5 + .5
        out[name] = flood(im, c[..., 0] > 0)
    out['mask'] = c[..., 0] > 0; return out


def mottle(p):
    """the quiet unevenness of a short coat, for places where the original has none: our own noise, in metres"""
    def noise(q):
        i = np.floor(q).astype(np.int64); f = q - i; f = f * f * (3 - 2 * f); o = 0
        for c in range(8):
            d = np.array([c & 1, c >> 1 & 1, c >> 2 & 1]); k = i + d; h = (k[:, 0] * 73856093) ^ (k[:, 1] * 19349663) ^ (k[:, 2] * 83492791); h = (h * 2654435761) & 0xffffffff; o = o + (h / 0xffffffff - .5) * np.prod(np.where(d, f, 1 - f), axis=1)
        return o
    return .20 * noise(p * [130, 45, 130]) + .16 * noise(p * [420, 160, 420] + 7) + .12 * noise(p * [34, 24, 34] + 3)


def painted(h, pictures, outside=None):
    """colour, roughness and metal at every point of the skin, and which points lie on places to be painted over: the
    healed belly, the lips, and the pale blurred ring where the maker joined head and neck"""
    import scipy.sparse.linalg as sl
    from horse import laplace
    n = len(h.P); m = len(h.T); col = np.zeros((n, 3)); rm = np.zeros((n, 2)); cn = np.zeros(n); rng = np.random.default_rng(0); s = np.stack([read(pictures['rgb'], np.einsum('nk,nkj->nj', rng.dirichlet((2, 2, 2), m), h.corner)) for _ in range(10)], 1); sd = s.std(1).mean(1); ps = np.zeros(n)
    for k in range(3):
        w = np.full((m, 3), .12); w[:, k] = .76; at = np.einsum('nk,nkj->nj', w, h.corner); np.add.at(col, h.T[:, k], read(pictures['rgb'], at)); np.add.at(rm, h.T[:, k], read(pictures['rm'], at)); np.add.at(cn, h.T[:, k], 1); np.add.at(ps, h.T[:, k], sd)
    col /= cn[:, None]; rm /= cn[:, None]; ps /= cn; L, A = laplace(h.T, n); D = np.asarray(A.sum(1)).ravel()
    for _ in range(3): ps = (ps + np.asarray(A @ ps) / D) / 2
    ring = (ps < 3.1) & (h.share('neck', 'head', 'larynx') > .5) & (h.P[:, 1] > 1.5) & (h.P[:, 2] < 1.02) & (h.P[:, 2] > .55) & (col.max(1) > 70)
    grow = lambda x, k: x if k == 0 else grow(x | (np.asarray(A @ x) > 0), k - 1); shrink = lambda x, k: ~grow(~x, k); ring = grow(shrink(ring, 1), 3); belly = grow(h.heal.copy(), 4); both = ring | belly
    i = np.flatnonzero(both); o = np.flatnonzero(~both); lu = sl.splu(L[i][:, i].tocsc())
    for a in (col, rm): a[i] = lu.solve(-(L[i][:, o] @ a[o]))
    k = shrink(both, 2).astype(float)
    for _ in range(3): k = np.asarray(A @ k) / D * .6 + k * .4
    k = np.where(both, np.clip(k * 1.5, 0, 1), 0); k = np.maximum(k, h.heal); grain = k.copy()
    if outside is not None:
        # the inside of the lips is painted red and shows as a gash when his mouth is shut: what can be seen from outside becomes muzzle skin
        lips = h.share('lip', 'muzzle', 'chin', 'nostril', 'jaw') > .5; front = h.P[:, 2] > 1.38; near = lips & front; red = (col[:, 0] > 1.55 * col[:, 1]) & (col[:, 0] > 62) & (h.share('lip', 'chin', 'muzzle') > .3); skin = near & ~red & (col.max(1) < 130) & (col.max(1) > 45); m = grow(red & near & outside, 2) & near; tone = np.median(col[skin], 0) * .8; w = m.astype(float)
        for _ in range(3): w = np.maximum(np.asarray(A @ w) / D * .7, m)
        w = np.where(near, w, 0); col = np.where(w[:, None] > .01, tone, col); rm = np.where(w[:, None] > .01, [205, 60], rm); k = np.maximum(k, w); grain = np.maximum(grain, w)
    return k, col, rm, grain


def flood(im, mask):
    """the empty ground takes the colour of the nearest piece and then softens, so that small sizes of the picture stay clean"""
    from scipy.ndimage import distance_transform_edt
    k = distance_transform_edt(~mask, return_indices=True)[1]; o = im[k[0], k[1]]; s = cv2.GaussianBlur(o, (0, 0), 6); s = s.reshape(o.shape); d = distance_transform_edt(~mask); f = np.clip((d - 8) / 10, 0, 1)[..., None]; return o * (1 - f) + s * f
