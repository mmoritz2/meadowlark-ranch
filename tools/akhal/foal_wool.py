"""python3 -I tools/akhal/foal_wool.py [foal foal-2 foal-3]  -  where the winged foal of the tale is woolly.

For each of her three shapes one small file, breeds/KEY-wool.bin: how long the down stands on every point of the skin and what
colour it has there (from her coat, so paint that first), a light net of triangles to grow it on, and the places where longer
tufts hang out of it: cheeks, breast, belly, elbows, over the hooves and all round the root of the wing. The list of them is
models/akhal/foal-wool.json; assets/tale-foal-wool.mjs draws them. Metres of the file: withers 1.60, +Z ahead."""
import sys, pathlib, json, hashlib
sys.path[:0] = [str(pathlib.Path(__file__).resolve().parent)]
import numpy as np, cv2
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import dijkstra
from scipy.spatial import cKDTree
import proud, proud_shape as ps
from breed import Breed
from hair import ease, unit
from proud_coat import fields, noise

#: how long the wool stands at its longest and how long the tufts are, in metres of the game
LENGTH = {'foal': (.0150, .046), 'foal-2': (.0120, .044), 'foal-3': (.0078, .040)}
OUT = proud.OUT / 'breeds'
bump = lambda x, c, r: np.exp(-((x - c) / r) ** 2)


def net(p, I, gap):
    """Fewer triangles over the same skin: every point goes to the nearest of a few chosen ones, along the skin."""
    n = len(p); a, b = np.r_[I[:, 0], I[:, 1], I[:, 2]], np.r_[I[:, 1], I[:, 2], I[:, 0]]; d = np.linalg.norm(p[a] - p[b], axis=1) + 1e-6; G = csr_matrix((np.r_[d, d], (np.r_[a, b], np.r_[b, a])), (n, n)); rng = np.random.default_rng(2)
    free = np.ones(n, bool); keep = []; tree = cKDTree(p); used = np.unique(I)
    for i in used[np.argsort(gap[used] + rng.random(len(used)) * .004)]:
        if free[i]: keep.append(i); free[tree.query_ball_point(p[i], gap[i])] = False
    # two sides of a thin ear are near each other but not along the skin: whatever is far along the skin gets its own
    far, _, src = dijkstra(G, indices=keep, min_only=True, return_predecessors=True); src = np.where(np.isfinite(far), src, np.arange(n)); T = src[I]; T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])]
    _, first = np.unique(np.sort(T, 1), axis=0, return_index=True); return T[np.sort(first)]


def wool(key):
    p = Breed(key); p.hair = p.hairs(); f = fields(p); P, n = p.R, unit(p.n); x, y, z = P.T; head, low, ear = p.headshare, np.clip(p.low, 0, 1), np.clip(p.share('ear_'), 0, 1); body = (1 - head) * (1 - low); at = lambda b: p.o[p.index[b]]
    q = p.P[:, [2, 1]] - np.array(ps.CREST[-1]); down, out = q @ np.array([.70, -.714]), q @ np.array([.714, .70])                          # on the head of the horse all are made from: down the face, out of the forehead
    cheek = head * ease((down - .08) / .09) * (1 - ease((down - .27) / .10)) * (1 - ease((out + .045) / .06)); under = np.clip(f['under'], 0, 1); eye = np.minimum(*[np.linalg.norm(P - at('DEF-eye.' + s), axis=1) for s in 'LR'])
    breast = ease((z - .50) / .16) * ease((y - .95) / .2) * (1 - ease((n[:, 1] + .1) / .6)) * body; quarter = ease((-z - .35) / .2) * (1 - ease((n[:, 1] - .3) / .5)) * body; rear = ease((-n[:, 2] + .1) / .8)
    L = .60 + .40 * under + .22 * quarter + .25 * breast + .16 * noise(P, .13, 2); L = L * (1 - head) + head * (.30 + .42 * cheek); L *= 1 - head * ease((down - .30 + .03 * noise(P, .015, 2)) / .16)
    leg = np.where(z > 0, .24, .26) + .30 * rear + .28 * bump(y, .175, .055) * (.4 + .6 * rear); L = L * (1 - low) + leg * low; L *= (1 - .45 * ear) * (1 - .45 * np.clip(f['bed'], 0, 1)) * ease((eye - .040) / .034)
    L *= (1 - ease(f['horn'] / .3)) * (1 - ease((f['muzzle'] - .25) / .4)); L = np.clip(L, 0, 1); L[(f['horn'] > .02) | (p.share('hoof') > .5) & (y < .07)] = 0
    # its colour is that of the coat below, a little blurred
    b = p.parts['AkhalBody']; uv = b['uv']; img = cv2.imdecode(np.fromfile(OUT / f'{key}.webp', np.uint8), cv2.IMREAD_COLOR)[..., ::-1].astype(np.float32) / 255; size = img.shape[0]; img = cv2.GaussianBlur(img ** 2.2, (0, 0), 2.2); c = cv2.remap(img, (uv[:, 0] * size - .5).astype(np.float32)[None], (uv[:, 1] * size - .5).astype(np.float32)[None], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)[0]
    N = len(P); cw, k = np.zeros((N, 3)), np.zeros(N); np.add.at(cw, p.inv, c); np.add.at(k, p.inv, 1); c = (cw / np.maximum(k, 1)[:, None]) ** (1 / 2.2)
    gap = np.where(f['bed'] > .4, .024, .027); gap = gap * (1 - head) + .016 * head; gap = gap * (1 - low) + .0155 * low; gap = np.where(ear > .3, .0085, gap); drawn = np.unique(p.T); T = net(P, p.T, gap); T = T[L[T].max(1) > .03]
    # tufts
    rng = np.random.default_rng(31); wy, wz = .915 * 1.60, at('DEF-spine_03')[2] + .035 * 1.60; dy, dz = y - wy, z - wz; side = np.sign(x) * n[:, 0] > .35
    root = np.exp(-((dy / .14) ** 2 + (np.where(dz > 0, dz / .16, dz / .31)) ** 2) ** 1.3) * side * (head < .1) * (y > 1.1); elbow, stifle = at('DEF-radius.L'), at('DEF-tibia.L')
    ways = {'wing': (root, 260 if key == 'foal' else 200, (.62, .95), 1), 'belly': (under * (n[:, 1] < -.55) * (z > -.40) * body, 60, (.40, .68), 0), 'breast': (ease((z - .55) / .12) * bump(y, 1.18, .16) * (n[:, 2] > .2) * body, 46, (.36, .62), 0), 'cheek': (cheek * (n[:, 1] < .1), 34, (.26, .44), 0),
            'elbow': (bump(z, elbow[2] - .05, .07) * bump(y, elbow[1], .08) + bump(z, stifle[2] - .20, .07) * bump(y, stifle[1] + .02, .15) * (n[:, 2] < -.2), 40, (.34, .60), 0), 'hoof': (low * bump(y, .125, .045) * (.12 + rear) * (y > .08), 300, (.46, 1.), 2)}
    ids, long, kind = [], [], []; use = np.zeros(N, bool); use[drawn] = True
    for w, count, (lo, hi), sort in ways.values():
        w = w * (L > .02) * use; pick = rng.choice(N, min(count, int((w > 1e-3).sum())), replace=False, p=w / w.sum()); ids.append(pick); long.append((lo + (hi - lo) * rng.random(len(pick))) * (.55 + .45 * np.clip(w[pick] / w.max(), 0, 1) ** .5)); kind.append(np.full(len(pick), sort))
    ids, long, kind = np.concatenate(ids), np.concatenate(long), np.concatenate(kind)
    # from the welded skin to the points of the file
    first = np.full(N, -1); first[p.inv[::-1]] = np.arange(len(p.inv))[::-1]; T, ids = first[T], first[ids]; assert len(p.inv) < 65536 and T.min() >= 0
    point = np.c_[np.clip(L * 255 + .5, 0, 255), np.clip(c * 255 + .5, 0, 255)].astype(np.uint8)[p.inv]; blob = point.tobytes() + T.astype('<u2').tobytes() + ids.astype('<u2').tobytes() + np.c_[np.clip(long * 255, 0, 255), kind].astype(np.uint8).tobytes(); path = OUT / f'{key}-wool.bin'; path.write_bytes(blob); print(path.name, len(blob) // 1000, 'KB', len(T), 'triangles', len(ids), 'tufts', 'mean', round(float(L.mean()), 2), flush=True)
    return dict(file=f'./models/akhal/breeds/{path.name}', sha256=hashlib.sha256(blob).hexdigest(), byteLength=len(blob), vertexCount=len(p.inv), triangles=int(len(T)), tufts=int(len(ids)), length=LENGTH[key][0], tuft=LENGTH[key][1])


if __name__ == '__main__':
    path = proud.OUT / 'foal-wool.json'; rows = json.loads(path.read_text()) if path.exists() else {}
    for key in sys.argv[1:] or LENGTH: rows[key] = wool(key)
    path.write_text(json.dumps(rows, separators=(',', ':')))
