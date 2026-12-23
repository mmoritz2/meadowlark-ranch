"""The dragon's own picture layout. The right side uses the left side's scales mirrored and the head is
folded down its middle, so one 2048 picture holds twice the detail. The tail and the wing's arm get a
place on it too. Charts are found from the mesh, never from fixed numbers."""
import numpy as np
from scipy.signal import fftconvolve
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree

GRID = 512


def charts(uv, tri):
    e = np.concatenate([tri[:, [0, 1]], tri[:, [1, 2]]]); n = len(uv); _, lab = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (n, n)), False); return lab


def areas(P, uv, T):
    a = .5 * np.linalg.norm(np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]), axis=1); d1, d2 = uv[T[:, 1]] - uv[T[:, 0]], uv[T[:, 2]] - uv[T[:, 0]]; return a, .5 * np.abs(d1[:, 0] * d2[:, 1] - d1[:, 1] * d2[:, 0])


class Layout:
    """uv: new places for every vertex of the body; `own` = the triangles that draw the picture."""
    def __init__(self, body, extra, dense, log=print):
        P, uv0, T = body.skin, body.uv0.astype(float), body.I; lab = charts(uv0, T); names = np.unique(lab); mid = body.mid; self.lab = lab; A, U = areas(P, uv0, T); tl = lab[T[:, 0]]
        area = {c: A[tl == c].sum() for c in names}; uva = {c: U[tl == c].sum() for c in names}; side = {c: mid[lab == c].mean() for c in names}; count = {c: (lab == c).sum() for c in names}; part = {c: body.part[lab == c].max() for c in names}
        local = {}; twin = {}; own = np.zeros(len(T), bool)
        for c in names:                                                          # right-hand charts look for their left-hand twin
            if side[c] >= -.004 or part[c] > 0 or area[c] < .004: continue
            best = None
            for d in names:
                if side[d] <= .004 or part[d] > 0 or abs(area[d] / area[c] - 1) > .12 or abs(count[d] / count[c] - 1) > .08: continue
                a, b = P[lab == c] * [-1, 1, 1], P[lab == d]; far = np.linalg.norm(a.mean(0) - b.mean(0))
                if far < .25 and (best is None or far < best[0]): best = (far, d)
            if best: twin[c] = best[1]
        head = max((c for c in names if part[c] == 0 and c not in twin and c not in twin.values() and body.head(P[lab == c]).mean(0)[0] > .05), key=lambda c: area[c])
        self.head_chart, self.twin = head, twin; places = {}
        for c in names:
            q = uv0[lab == c]; k = np.sqrt(area[c] / max(uva[c], 1e-9)) if area[c] > 1e-5 else 0.; places[c] = q * k      # metres
        fold = uv0[lab == head][:, 1]; line = np.median(uv0[(lab == head) & (np.abs(mid) < .0015)][:, 1]); k = np.sqrt(area[head] / uva[head]); places[head] = np.c_[uv0[lab == head][:, 0] * k, np.abs(fold - line) * k * np.where((fold > line) == (np.median(mid[lab == head][fold > line]) > 0), 1, 1)]
        self.opposite(body, head, T[tl == head], places, lab, head, mid)
        for c, d in twin.items():
            a, b = uv0[lab == c], uv0[lab == d]; m = np.array([1, -1.]); t = b.mean(0) - (a * m).mean(0); tree = cKDTree(b)
            for _ in range(30): q = a * m + t; dist, j = tree.query(q); good = dist < np.quantile(dist, .8) + 1e-9; t = t + (b[j] - q)[good].mean(0)
            q = a * m + t; dist, j = tree.query(q); kd = np.sqrt(area[d] / uva[d]); q = np.where((dist < .004)[:, None], b[j], q); bad = dist.max() * kd > .014; log(f'chart {c} on {d}: off by {np.median(dist) * kd * 1000:.1f} mm in the middle, {dist.max() * kd * 1000:.1f} at most' + (', placed by its shape' if bad else '')); places[c] = q * kd
            if bad: self.opposite(body, c, T[tl == d], places, lab, d, mid)
        # what gets packed: every chart that is not somebody's twin
        items = []
        for c in names:
            if c in twin or area[c] < 1e-5: continue
            tri = T[tl == c]
            if c == head: tri = tri[(mid[tri].mean(1) > 0)]; own[np.isin(np.arange(len(T)), np.nonzero(tl == c)[0][(mid[T[tl == c]].mean(1) > 0)])] = True
            else: own[tl == c] = True
            tiny = area[c] < .0015 or uva[c] / max(area[c], 1e-9) > 60; w = .15 if tiny else dense(c, P[lab == c], body.H, part[c], body); items.append(dict(key=c, uv=places[c], tri=np.searchsorted(np.nonzero(lab == c)[0], tri), w=w))
        for k, e in extra.items(): items.append(dict(key=k, uv=e['uv'], tri=e['tri'], w=e['w']))
        self.pack(items, log); self.uv = np.zeros_like(uv0); self.own = own; self.extra = {}
        for q in items:
            if isinstance(q['key'], str): self.extra[q['key']] = q['put'](q['uv'])
            else: self.uv[lab == q['key']] = q['put'](q['uv'])
        put = {q['key']: q['put'] for q in items}
        for c, d in twin.items(): self.uv[lab == c] = put[d](places[c])
        self.scale = {q['key']: self.k * q['w'] for q in items}

    def opposite(self, body, c, left, places, lab, d, mid):
        """Right-hand points of chart c get the picture of the point that lies opposite on chart d of the left."""
        if c == d: left = left[mid[left].mean(1) > 0]
        P, N = body.skin, body.normal; r = np.random.default_rng(5); t = r.integers(0, len(left), 60000); u = r.random((60000, 2)); f = u.sum(1) > 1; u[f] = 1 - u[f]; w = np.c_[1 - u.sum(1), u]; q = np.einsum('nk,nkj->nj', w, P[left[t]]); n = np.einsum('nk,nkj->nj', w, N[left[t]]); tree = cKDTree(q)
        ids = np.nonzero(lab == c)[0]; go = (mid[ids] < 0) if c == d else np.ones(len(ids), bool); ids = ids[go]; m = np.array([1, -1, 1.])
        if c == d: a = body.from_head(body.head(P[ids]) * m); an = (N[ids] @ body.face.T * m) @ body.face
        else: a = (P[ids] - P[ids].mean(0)) * [-1, 1, 1] + P[lab == d].mean(0); an = N[ids] * [-1, 1, 1]
        dist, k = tree.query(a, k=24); dist = dist + .05 * (np.einsum('nkj,nj->nk', n[k], an) < .2); best = k[np.arange(len(a)), dist.argmin(1)]; V = left[t[best]]; A, B, C = (P[V[:, i]] for i in range(3)); e1, e2, e = B - A, C - A, a - A; d11, d12, d22, x1, x2 = (e1 * e1).sum(1), (e1 * e2).sum(1), (e2 * e2).sum(1), (e * e1).sum(1), (e * e2).sum(1); det = np.maximum(d11 * d22 - d12 ** 2, 1e-18); v = np.clip((d22 * x1 - d12 * x2) / det, 0, 1); z = np.clip((d11 * x2 - d12 * x1) / det, 0, 1); over = np.maximum(v + z, 1); v, z = v / over, z / over
        at = np.full(len(lab), -1); at[np.nonzero(lab == d)[0]] = np.arange((lab == d).sum()); L = places[d][at[V]]; places[c][go] = L[:, 0] * (1 - v - z)[:, None] + L[:, 1] * v[:, None] + L[:, 2] * z[:, None]

    def pack(self, items, log):
        lo, hi, best = .05, .9, None
        for q in items: q['size'] = np.ptp(q['uv'] * q['w'], axis=0).prod()
        order = sorted(items, key=lambda q: -q['size'])
        for _ in range(9):
            k = (lo + hi) / 2; r = self.trial(order, k)
            if r: best, lo = (k, r), k
            else: hi = k
        self.k, places = best; used = 0
        for q, (turn, at, base) in zip(order, places):
            q['put'] = (lambda q, turn, at, base, k: lambda uv: (self.turn(uv * q['w'] * k, turn) - base) + np.array(at) / GRID)(q, turn, at, base, self.k)
        log(f'packed {len(items)} charts, {self.k * 2048:.0f} dots a metre at weight 1 ({1000 / (self.k * 2048):.2f} mm a dot)')

    @staticmethod
    def turn(uv, t): c, s = [(1, 0), (0, 1), (-1, 0), (0, -1)][t]; return np.c_[uv[:, 0] * c - uv[:, 1] * s, uv[:, 0] * s + uv[:, 1] * c]

    def trial(self, order, k):
        import cv2; busy = np.zeros((GRID, GRID), np.float32); out = []
        for q in order:
            best = None
            for t in range(4):
                uv = self.turn(q['uv'] * q['w'] * k, t); base = uv.min(0) - 2.0 / GRID; g = (uv - base) * GRID; w, h = np.ceil(g.max(0) + 2).astype(int)
                if w > GRID or h > GRID: continue
                m = np.zeros((h, w), np.uint8)
                for a in g[q['tri']]: cv2.fillConvexPoly(m, np.round(a * 16).astype(np.int32), 1, cv2.LINE_8, 4)
                m = cv2.dilate(m, np.ones((3, 3), np.uint8)); hit = fftconvolve(busy, m[::-1, ::-1].astype(np.float32), mode='valid') if busy.any() else np.zeros((GRID - h + 1, GRID - w + 1)); free = np.argwhere(hit < .5)
                if not len(free): continue
                y, x = free[(free[:, 0] + h * .5 + .35 * free[:, 1]).argmin()]; cost = max(y + h, 0) * 1.0 + .35 * (x + w)
                if best is None or cost < best[0]: best = (cost, t, (x, y), base, m)
            if best is None: return None
            _, t, (x, y), base, m = best; busy[y:y + m.shape[0], x:x + m.shape[1]] += m; busy = np.minimum(busy, 1); out.append((t, (x, y), base))
        return out


def dense(c, P, H, part, body):
    """How closely a region is drawn, against the trunk."""
    if part > 0: return .30
    l = body.head(P).mean(0); y = P[:, 1].mean()
    if min(np.linalg.norm(P.mean(0) - body.J[k]) for k in ('ear_01_l_051', 'ear_02_l_052', 'ear_01_r_055', 'ear_02_r_056')) < .075 and len(P) > 200: return 1.35
    if abs(l[1]) < .14 and -.02 < l[0] < .66 and abs(l[2]) < .20: return 1.70 if np.ptp(body.head(P)[:, 1]) > .16 else .40
    if y > 2.05: return 1.5
    if P[:, 2].mean() < -.95 and y > 1.3: return .2
    if y < .02: return .5
    if y < .16: return .9
    if y < .75: return 1.25
    return .97


if __name__ == '__main__':
    import pickle, sys; from body import Body; import cv2; b = Body(); L = Layout(b, {}, dense); img = np.zeros((1024, 1024, 3), np.uint8)
    for t in b.I[L.own]: cv2.fillConvexPoly(img, np.round(L.uv[t] * 1024).astype(np.int32), tuple(int(v) for v in np.random.default_rng(int(L.lab[t[0]])).integers(60, 255, 3)))
    cv2.imwrite(sys.argv[1] + '/layout.png', img)
