"""Scales, drawn one by one on the resting skin and then laid into the picture.

Every scale has a place, a size and a way it points. It is a tilted shield: its root lies under the one
before it, its free end stands proud over the next, so rows overlap like tiles on a roof and no bare skin
is left. It is dark only where the free end of the scale before throws its shadow. Sizes run from a few millimetres round the mouth to a hand's breadth on the shoulder."""
import numpy as np
from numba import njit, prange
from scipy.spatial import cKDTree
from preview import _raster, unit


def smoothstep(a, b, x): t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


class Patch:
    """One stretch of skin that owns part of the picture: p, n, way (free end), size (metres), tri, uv."""
    def __init__(self, name, p, n, way, size, tri, uv, body=0., lift=1.): self.name, self.p, self.n, self.way, self.size, self.tri, self.uv, self.body, self.lift = name, p, n, way, size, tri, uv, body, lift


def scatter(patch, seed=5, over=26, rounds=5):
    """Places for scales, evenly apart by the local size, calmed until rows form as they do on a lizard."""
    r = np.random.default_rng(seed); P, T = patch.p, patch.tri; a = np.linalg.norm(np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]), axis=1) / 2; sz = patch.size[T].mean(1); need = a / (.80 * sz ** 2); total = int(need.sum()); n = total * over
    t = r.choice(len(T), n, p=need / need.sum()); u = r.random((n, 2)); f = u.sum(1) > 1; u[f] = 1 - u[f]; b = np.c_[1 - u.sum(1), u]; at = lambda x: np.einsum('nk,nk...->n...', b, x[T[t]])
    q, s, w = at(P), at(patch.size), unit(at(patch.way)); nn = unit(at(patch.n)); w = unit(w - nn * (w * nn).sum(1, keepdims=True)); body = at(patch.body) if np.ndim(patch.body) else np.zeros(n)
    # shrink space along the scale so that they come out longer than wide
    order = r.permutation(n); tree = cKDTree(q); alive = np.ones(n, bool); pick = []
    for i in order:
        if not alive[i]: continue
        pick.append(i); j = tree.query_ball_point(q[i], s[i] * .84); alive[j] = False
    pick = np.array(pick); c = q[pick].copy(); keep = pick
    for _ in range(rounds):
        tr = cKDTree(c); d, k = tr.query(q, k=3); own = (d / s[keep][k]).argmin(1); k = k[np.arange(n), own]; m = np.bincount(k, minlength=len(c)).astype(float); new = np.stack([np.bincount(k, q[:, x], len(c)) for x in range(3)], 1) / np.maximum(m, 1)[:, None]; new = np.where((m > 0)[:, None], new, c); _, j = tree.query(new); c = q[j]; keep = j
    return dict(c=c, s=s[keep], w=w[keep], n=nn[keep], id=r.random(len(c)))


@njit(parallel=True, cache=True, fastmath=True)
def _lay(P, NN, size, near, C, S, W, N, lift, aspect, point):
    m = len(P); h = np.zeros(m, np.float32); edge = np.zeros(m, np.float32); who = np.full(m, -1, np.int32); lx = np.zeros(m, np.float32); ly = np.zeros(m, np.float32)
    for i in prange(m):
        best = -1e9
        for q in range(near.shape[1]):
            k = near[i, q]
            if k >= len(C): continue
            s = S[k]; dx = P[i, 0] - C[k, 0]; dy = P[i, 1] - C[k, 1]; dz = P[i, 2] - C[k, 2]; w0, w1, w2 = W[k]; n0, n1, n2 = N[k]
            a = dx * w0 + dy * w1 + dz * w2; b0 = n1 * w2 - n2 * w1; b1 = n2 * w0 - n0 * w2; b2 = n0 * w1 - n1 * w0; b = dx * b0 + dy * b1 + dz * b2
            u = a / (s * .5 * aspect * 1.66) - .16; v = b / (s * .5 * 1.40)
            # a shield: round at the root, drawn to a blunt point at its free end
            wide = 1.0 if u < .10 else 1.0 - point * (u - .10) * (u - .10)
            if wide <= .02 or u > 1.05 or u < -1.6: continue
            r = (abs(v) / wide) ** 2.4 + abs(u if u > 0 else u * .66) ** 2.8
            if r >= 1: continue
            e = 1 - r ** .42
            z = s * lift * (.105 * (u + 1.5) + .052 * min(1, e * 4.0) ** .6 + .048 * (1 - r) + .020 * max(0, 1 - abs(v) * 5) * (.4 + .6 * max(0, u)))
            if z > best: best = z; h[i] = z; edge[i] = e; who[i] = k; lx[i] = u; ly[i] = v
    return h, edge, who, lx, ly


def picture(patches, size=2048, seed=5, log=print):
    """Draw all patches. Returns normal, height, edge, tone, place and the raw rasters."""
    out = dict(normal=np.zeros((size, size, 3), np.float32), edge=np.zeros((size, size), np.float32), tone=np.zeros((size, size), np.float32), drawn=np.zeros((size, size), bool), gap=np.zeros((size, size), np.float32), pos=np.zeros((size, size, 3), np.float32), patch=np.full((size, size), -1, np.int16), sizes=np.zeros((size, size), np.float32), along=np.zeros((size, size), np.float32), nrm=np.zeros((size, size, 3), np.float32)); out['normal'][..., 2] = 1
    for number, q in enumerate(patches):
        S = np.c_[q.uv * size, np.ones(len(q.uv))]; zb = np.zeros((size, size)); tb = np.full((size, size), -1, np.int64); bb = np.zeros((size, size, 3)); _raster(S, q.tri, size, size, zb, tb, bb); m = (tb >= 0) & ~out['drawn']
        if not m.any(): continue
        b, V = bb[m], q.tri[tb[m]]; get = lambda a: np.einsum('nk,nk...->n...', b, a[V]); P, N, sz = get(q.p), unit(get(q.n)), get(q.size); out['pos'][m] = P; out['nrm'][m] = N; out['patch'][m] = number; out['drawn'] |= m; out['sizes'][m] = sz
        # how the picture runs over the skin at each dot
        A, B, C_ = (q.p[V[:, k]] for k in range(3)); ua, ub, uc = (q.uv[V[:, k]] * size for k in range(3)); e1, e2, d1, d2 = B - A, C_ - A, ub - ua, uc - ua; det = d1[:, 0] * d2[:, 1] - d1[:, 1] * d2[:, 0]; det = np.where(np.abs(det) < 1e-9, 1e-9, det)[:, None]; tu = (e1 * d2[:, 1:2] - e2 * d1[:, 1:2]) / det; tv = (e2 * d1[:, 0:1] - e1 * d2[:, 0:1]) / det
        if q.body == 0. and q.lift > 0:
            s = scatter(q, seed + number); _, near = cKDTree(s['c']).query(P, k=22); h, e, who, lx, ly = _lay(P.astype(np.float64), N, sz, near, s['c'], s['s'], s['w'], s['n'], q.lift, 1.22, .62); log(f"{q.name}: {len(s['c'])} scales, {np.median(s['s'][:]) * 1000:.0f} mm, bare {np.mean(who < 0) * 100:.0f} %")
            H = np.zeros((size, size), np.float32); H[m] = np.where(who < 0, 0, h); H = _fill(H, m); gu = np.zeros_like(H); gv = np.zeros_like(H); gu[:, 1:-1] = (H[:, 2:] - H[:, :-2]) / 2; gv[1:-1] = (H[2:] - H[:-2]) / 2
            nx = -gu[m] / np.maximum(np.linalg.norm(tu, axis=1), 1e-7); ny = -gv[m] / np.maximum(np.linalg.norm(tv, axis=1), 1e-7); n = np.c_[nx, ny, np.ones(len(nx))]; n /= np.linalg.norm(n, axis=1, keepdims=True); out['normal'][m] = n; out['edge'][m] = np.where(who < 0, 0, e); out['tone'][m] = np.where(who < 0, .5, s['id'][np.maximum(who, 0)]); out['gap'][m] = np.where(who < 0, 0, np.clip(h / (sz * .20), 0, 1)); out['along'][m] = np.where(who < 0, 0, np.clip(lx * .5 + .5, 0, 1)); shade(out, H, m, P, sz, tu)
    return out


def shade(out, H, m, P, sz, tu):
    """edge: how much light reaches a dot (0 deep under the free end before it, 1 open), gap: the worn lip along a free end."""
    import cv2
    low = np.where(m, H, 0).astype(np.float32); w = m.astype(np.float32); per = 1 / np.maximum(np.linalg.norm(tu, axis=1), 1e-7); dots = np.zeros(H.shape, np.float32); dots[m] = np.clip(sz * per, 2, 60)        # how many dots one scale is long
    occ = np.zeros(H.shape, np.float32); lip = np.zeros(H.shape, np.float32); reach = np.zeros(H.shape, np.float32)
    for r in (1.0, 1.8, 3.0, 5.0):
        b = cv2.GaussianBlur(low, (0, 0), r) / np.maximum(cv2.GaussianBlur(w, (0, 0), r), 1e-3); k = np.exp(-(np.log(np.maximum(dots, 1) * .085 / r) / .55) ** 2); d = H - b; occ += k * np.clip(-d, 0, None); lip += k * np.clip(d, 0, None); reach += k
    s = np.zeros(H.shape, np.float32); s[m] = sz; s = np.maximum(s, 1e-4); occ /= np.maximum(reach, 1e-3) * s; lip /= np.maximum(reach, 1e-3) * s
    out['edge'][m] = np.clip(1 - occ[m] / .062, 0, 1); out['gap'][m] = np.clip(lip[m] / .050, 0, 1) * smoothstep(.42, .80, out['along'][m])


def _fill(H, m, rounds=4):
    H = H.copy(); k = m.copy()
    for _ in range(rounds):
        s = np.zeros_like(H); c = np.zeros_like(H)
        for a, d in ((0, 1), (0, -1), (1, 1), (1, -1)): s += np.roll(np.where(k, H, 0), d, a); c += np.roll(k, d, a)
        new = ~k & (c > 0); H[new] = s[new] / c[new]; k |= new
    return H


def bleed(img, m, rounds=10):
    img = img.copy(); k = m.copy()
    for _ in range(rounds):
        s = np.zeros_like(img); c = np.zeros(m.shape, np.float32)
        for a, d in ((0, 1), (0, -1), (1, 1), (1, -1)): s += np.roll(np.where(k[..., None], img, 0), d, a); c += np.roll(k, d, a)
        new = ~k & (c > 0); img[new] = s[new] / c[new][:, None]; k |= new
    return img


def skin_plan(b, S, L):
    """Which way scales point and how big they are, everywhere on the body."""
    P, N, J, of = b.skin, b.normal, b.J, b.p.of
    head, neck, ear = b.skull(), of('neck'), of('ear_'); l = b.head(P); y = P[:, 1]; elbow, stifle = J['DEF-radius.L'], J['DEF-tibia.L']
    front = P[:, 2] > 0
    # the way: backwards on trunk, down the neck away from the head, down the legs, up the face from the lips
    crest = L['crest']; near = cKDTree(crest).query(P)[1]; tang = np.gradient(crest, axis=0)[near]; tang = unit(tang); hn = smoothstep(.10, .90, neck) * (1 - head)
    way = np.tile([0, -.20, -1.], (len(P), 1)); way = way * (1 - hn)[:, None] + (tang * .8 + np.array([0, -.45, -.1])) * hn[:, None]
    leg = np.where(front, smoothstep(.1, .9, of('radius', 'metacarpus', 'fore_', 'elbow') + of('humerus') * smoothstep(1.18, .92, y)), smoothstep(.1, .9, of('tibia', 'metatarsus', 'hind_') + of('femur') * smoothstep(1.22, .90, y))); way = way * (1 - leg)[:, None] + np.array([0, -1., -.05]) * leg[:, None]
    fw = np.clip(head, 0, 1) * smoothstep(-.02, .07, l[:, 0]); way = way * (1 - fw)[:, None] + (-b.face[0] * 1.0 + b.face[1] * np.sign(l[:, 1:2]) * .25 - b.face[2] * .15) * fw[:, None]; up = np.clip(ear * 1.5, 0, 1); way = way * (1 - up)[:, None] + b.face[2] * up[:, None] * .6 + UPV * up[:, None] * .6
    size = np.full(len(P), .030); size += .010 * np.exp(-((P[:, 2] - J['DEF-humerus.L'][2] + .20) / .22) ** 2) * smoothstep(1.0, 1.35, y); size += .007 * np.exp(-((P[:, 2] - J['DEF-femur.L'][2] + .06) / .20) ** 2) * smoothstep(1.0, 1.3, y); size = size * (1 - hn) + (.024 + .016 * smoothstep(2.15, 1.55, y)) * hn
    lf = np.interp(y, [.10, .20, .45, .62, .80, 1.0, 1.2], [.0125, .0145, .0175, .0190, .0215, .0250, .030]); size = size * (1 - leg) + np.minimum(size, lf) * leg
    fs = np.interp(l[:, 0], [.02, .16, .30, .42, .50, .60], [.0150, .0125, .0125, .0095, .0065, .0055]) + .006 * smoothstep(.05, .11, np.abs(l[:, 1])) * smoothstep(.02, -.06, l[:, 2]) * (l[:, 0] < .36); eye = b.head(J['eye_l_059']) * [1, 1, 1]; de = np.linalg.norm(np.c_[l[:, 0], np.abs(l[:, 1]), l[:, 2]] - eye, axis=1); fs = np.minimum(fs, np.interp(de, [.022, .035, .07], [.0042, .0065, .015])); size = size * (1 - fw) + fs * fw; size = size * (1 - up) + .0085 * up
    # smaller where the skin bends and hangs, so that muscles show through: belly, flank, behind the elbow, the breast between
    # the forelegs, the bend of the throat; and a little larger again on what stands proud than in the hollows beside it
    bend = np.array([np.interp(.12, L['throatAt'], L['throat'][:, k]) for k in range(3)])
    soft = 1 - (1 - fw) * (1 - np.clip(leg, 0, 1)) * np.clip(.46 * smoothstep(1.18, .98, y) * (N[:, 1] < .35) + .40 * np.exp(-(((P[:, 2] - stifle[2] - .14) / .17) ** 2 + ((y - 1.18) / .20) ** 2)) + .38 * np.exp(-(((P[:, 2] - elbow[2] + .12) / .11) ** 2 + ((y - 1.14) / .20) ** 2)) + .30 * np.exp(-(((P - bend)[:, 1] / .13) ** 2 + ((P - bend)[:, 2] / .12) ** 2)), 0, .56); size = size * soft
    mean = np.stack([_spread(P[:, k], b.I, len(P), 14) for k in range(3)], 1); hump = np.clip(((P - mean) * N).sum(1) / .0035, -1, 1); size = size * (1 + .17 * hump * (1 - fw) * (1 - np.clip(leg, 0, 1)))
    for _ in range(6): size = _spread(size, b.I, len(P))
    size = size * (1 - up) + .0078 * up
    way = np.stack([_spread(way[:, k], b.I, len(P), 3) for k in range(3)], 1); return unit(way), size


UPV = np.array([0, 1., 0])


def _spread(v, T, n, rounds=1):
    for _ in range(rounds):
        s = np.zeros(n); c = np.zeros(n)
        for a, b in ((0, 1), (1, 2), (2, 0), (1, 0), (2, 1), (0, 2)): np.add.at(s, T[:, a], v[T[:, b]]); np.add.at(c, T[:, a], 1)
        v = .5 * v + .5 * s / np.maximum(c, 1)
    return v
