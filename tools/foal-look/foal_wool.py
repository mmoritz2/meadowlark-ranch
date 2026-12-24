"""Where a foal is woolly: how long the down stands on every point of her skin and what colour it has there, a
light net of triangles to grow it on, and the places where longer tufts hang out of it (cheeks, breast, belly, elbows,
over the hooves and all round the root of the wing). One small file for each step."""
import hashlib
import cv2
import numpy as np
from PIL import Image
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import dijkstra
from foal_shape import *  # noqa: F401,F403
import coat
from coat import smooth

#: how long the wool stands at its longest and how long the tufts are, in metres in the game
LENGTH = {'foal-1': (.0150, .046), 'foal-2': (.0120, .044), 'foal-3': (.0078, .040)}


def net(p, I, gap):
    """Fewer triangles over the same skin: every point goes to the nearest of a few chosen ones, along the skin."""
    n = len(p); a, b = np.r_[I[:, 0], I[:, 1], I[:, 2]], np.r_[I[:, 1], I[:, 2], I[:, 0]]; d = np.linalg.norm(p[a] - p[b], axis=1) + 1e-6; G = csr_matrix((np.r_[d, d], (np.r_[a, b], np.r_[b, a])), (n, n)); rng = np.random.default_rng(2); near = [[] for _ in range(n)]
    for u, v in zip(a, b): near[u].append(v); near[v].append(u)
    free = np.ones(n, bool); keep = []
    from scipy.spatial import cKDTree
    tree = cKDTree(p); used = np.unique(I)
    for i in used[np.argsort(gap[used] + rng.random(len(used)) * .004)]:
        if free[i]: keep.append(i); free[tree.query_ball_point(p[i], gap[i])] = False
    # two sides of a thin ear are near each other but not along the skin: whatever is far along the skin gets its own
    far, _, src = dijkstra(G, indices=keep, min_only=True, return_predecessors=True); src = np.where(np.isfinite(far), src, np.arange(n)); T = src[I]; ok = (T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2]); T = T[ok]
    _, first = np.unique(np.sort(T, 1), axis=0, return_index=True); return T[np.sort(first)]


def wool(H, B, key, breed, out):
    m = H.meshes[BODY]; r = H.rest['parts'][BODY]; s = coat.Skin(r['p'], r['n'], B['field'], H.rest['joints'], B['parts']); N = s.noise; q = B['skin']; nq = B['normal']; full, tuft = LENGTH[key]
    L = .60 + .40 * s.belly + .22 * s.quarter * (1 - s.back) + .25 * smooth(.45, .62, s.z) * smooth(1.0, 1.2, s.y) * (1 - s.head) * (1 - smooth(-.1, .5, r['n'][:, 1])) + .16 * N(s.r, .14, 2)
    cheek = s.head * smooth(.02, .12, s.along) * (1 - smooth(.24, .34, s.along)) * (1 - smooth(-.02, .06, s.out)); face = .30 + .42 * cheek
    L = L * (1 - s.head) + face * s.head; L *= 1 - s.head * smooth(.31, .48, s.along + .040 * N(s.r, .016, 2)); back = smooth(-.01, .05, s.rear)
    leg = np.where(s.fore, .24, .26) + .30 * back; L = L * (1 - s.leg) + leg * s.leg; L += .28 * s.pastern * s.leg * (.4 + .6 * back)
    L = L * (1 - .45 * s.ear); L *= 1 - .45 * np.clip(s.crest + s.dock, 0, 1); L *= smooth(.021, .043, s.eye) * (s.part == 0) * smooth(.000, .016, s.y - s.crown); L = np.clip(L, 0, 1)
    L = np.where(s.head * (s.nostril < .06) > 0, 0, L)
    W = H.welded; first = np.full(H.weld_count, -1); first[W[::-1]] = np.arange(len(W))[::-1]; lw = np.zeros(H.weld_count); np.maximum.at(lw, W, L); L = np.where(L > 0, lw[W], L)
    img = np.asarray(Image.open(out / f'{key}-coat.webp').convert('RGB')).astype(np.float32) / 255; size = img.shape[0]; img = cv2.GaussianBlur(coat.lin(img).astype(np.float32), (0, 0), 2.2); uv = m['uv']; c = cv2.remap(img, (uv[:, 0] * size - .5).astype(np.float32)[None], (uv[:, 1] * size - .5).astype(np.float32)[None], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)[0]
    cw, k = np.zeros((H.weld_count, 3)), np.zeros(H.weld_count); np.add.at(cw, W, c); np.add.at(k, W, 1); c = coat.enc((cw / np.maximum(k, 1)[:, None])[W])
    gap = np.full(len(q), .029); gap = np.where(s.neck > .4, .026, gap); gap = np.where(s.head > .4, .017, gap); gap = gap * (1 - s.leg) + .0165 * s.leg; gap = np.where(s.ear > .3, .009, gap)
    I = W[m['indices']]; T = net(q[first], I, gap[first]); T = first[T]; T = T[L[T].max(1) > .03]
    # --- tufts ---------------------------------------------------------------------------------
    rng = np.random.default_rng(31); spine = B['field'].carried['joints']['spine_04_012']; wy, wz = .900 * 1.735, spine[2] + .035 * 1.735; side = np.sign(q[:, 0]) * nq[:, 0] > .35; dy, dz = q[:, 1] - wy, q[:, 2] - wz
    root = np.exp(-((dy / .15) ** 2 + (np.where(dz > 0, dz / .17, dz / .34)) ** 2) ** 1.3) * side * (s.head < .1) * (s.y > 1.2)
    ways = {'wing': (root, 260 if key == 'foal-1' else 200, (.62, .95), 1), 'belly': (s.belly * (s.x < .12) * (s.z > -.42) * smooth(-.35, -.8, nq[:, 1]) if False else s.belly * (nq[:, 1] < -.55) * (s.z > -.42), 60, (.40, .68), 0),
            'breast': (smooth(.50, .62, s.z) * smooth(1.05, 1.2, s.y) * (1 - smooth(1.45, 1.6, s.y)) * (nq[:, 2] > .2) * (1 - s.head), 46, (.36, .62), 0), 'cheek': (cheek * (nq[:, 1] < .1), 34, (.26, .44), 0),
            'elbow': (np.exp(-(((s.z - .10) / .07) ** 2 + ((s.y - 1.03) / .08) ** 2)) + np.exp(-(((s.z + .66) / .06) ** 2 + ((s.y - 1.02) / .16) ** 2)) * (nq[:, 2] < -.2), 40, (.34, .60), 0),
            'hoof': (s.leg * np.exp(-(((s.y - .135) / .05) ** 2)) * (.12 + back) * (s.y > .085), 300, (.46, 1.), 2)}
    ids, long, kind = [], [], []
    for w, count, (lo, hi), sort in ways.values():
        w = w * (s.part == 0) * (L > .02); w = np.where(np.isin(np.arange(len(w)), first), w, 0); pick = rng.choice(len(w), min(count, int((w > 1e-3).sum())), replace=False, p=w / w.sum()); ids.append(pick); long.append((lo + (hi - lo) * rng.random(len(pick))) * (.55 + .45 * np.clip(w[pick] / w.max(), 0, 1) ** .5)); kind.append(np.full(len(pick), sort))
    ids, long, kind = np.concatenate(ids), np.concatenate(long), np.concatenate(kind)
    blob = np.c_[np.clip(L * 255 + .5, 0, 255), np.clip(c * 255 + .5, 0, 255)].astype(np.uint8).tobytes() + T.astype('<u2').tobytes() + ids.astype('<u2').tobytes() + np.c_[np.clip(long * 255, 0, 255), kind].astype(np.uint8).tobytes(); path = out / f'{key}-wool.bin'; path.write_bytes(blob)
    return dict(file=f'./models/tale-foal/{path.name}', sha256=hashlib.sha256(blob).hexdigest(), byteLength=len(blob), vertexCount=len(q), triangles=int(len(T)), tufts=int(len(ids)), length=full, tuft=tuft)
