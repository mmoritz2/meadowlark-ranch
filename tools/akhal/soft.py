"""What the maker made too strong, made softer: the wide open nostrils and the deep folds of skin and muscle.
All of it is worked out on the standing horse and then carried back to where the bones want the points."""
import numpy as np, scipy.sparse as sp
from horse import laplace, normals

unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)
ease = lambda x: (lambda t: t * t * (3 - 2 * t))(np.clip(x, 0, 1))
# the rim of his left nostril as seen by a camera in front of him (pixels of 900 x 700)
EYE, AT, FOV, SIZE, RIM = (.35, 1.75, 2.6), (0, 1.70, 1.5), 16, (900, 700), [(462, 309), (520, 336), (538, 430), (521, 524), (480, 572), (430, 520), (404, 430), (424, 356)]
MIDDLE = -.0075          # his muzzle is not quite in the middle


def cast(P, T, eye, d):
    a, b, c = P[T[:, 0]], P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]; h = np.cross(d, c); det = (b * h).sum(1); det = np.where(np.abs(det) < 1e-14, np.inf, det); s = eye - a; u = (s * h).sum(1) / det; q = np.cross(s, b); v = (q @ d) / det; t = (c * q).sum(1) / det; ok = (u >= 0) & (v >= 0) & (u + v <= 1) & (t > .1); return eye + d * t[ok].min() if ok.any() else None


def nostril(P, T, side):
    """the rim in space: middle, long axis (up), short axis (outwards), out of the face, half lengths"""
    Q = P             # the right one is taken as the left one in a mirror
    e, a = np.array(EYE, float), np.array(AT, float); f = unit(a - e); r = unit(np.cross(f, [0, 1., 0])); u = np.cross(r, f); s = SIZE[1] / 2 / np.tan(np.radians(FOV / 2)); near = T[(Q[T][:, :, 2] > 1.45).all(1) & (Q[T][:, :, 0].mean(1) > 0)]; rim = np.array([cast(Q, near, e, unit(f + r * (x - SIZE[0] / 2) / s + u * (SIZE[1] / 2 - y) / s)) for x, y in RIM]); c = rim.mean(0); axes = np.linalg.svd(rim - c)[2]; long = axes[0] * np.sign(axes[0][1]); out = axes[2] * np.sign(axes[2] @ unit(e - c)); short = np.cross(out, long)
    if side < 0: flip = np.array([-1, 1, 1.]); c = c * flip + [2 * MIDDLE, 0, 0]; long, short, out = long * flip, short * flip, out * flip; rim = rim * flip + [2 * MIDDLE, 0, 0]
    return dict(c=c, long=long, short=short, out=out, a=np.abs((rim - c) @ long).max(), b=np.abs((rim - c) @ short).max(), rim=rim)


def close_nostrils(h, P, T, length=.62, width=.44, low=.30):
    """smaller and comma-shaped: the skin round the hole follows, the lips hardly"""
    out = P.copy(); lips = np.clip(h.share('lip', 'chin', 'jaw') * 1.6, 0, 1)
    for side in (1, -1):
        n = nostril(P, T, side); q = P - n['c']; x, y, z = q @ n['long'], q @ n['short'], q @ n['out']; x0 = -n['a'] * (1 - 2 * low); X = x - x0; ax = np.where(X > 0, n['a'] - x0, n['a'] + x0); r = np.hypot(X / ax, y / n['b']); rr = np.maximum(r, 1e-6); edge = np.hypot(X, y) / rr       # how far the rim is in this direction
        beyond = np.maximum(np.hypot(X, y) - edge, 0); dx, dy = -(1 - length) * X / np.maximum(rr, 1), -(1 - width) * y / np.maximum(rr, 1); reach = 1.75 * np.hypot((1 - length) * X, (1 - width) * y) / rr + .012; k = np.where(r <= 1, 1, 1 - ease(beyond / reach)); k = k * ease((z + .075) / .03) * (1 - ease((z - .03) / .03)) * ((P[:, 0] - MIDDLE) * side > -.002) * (P[:, 2] > 1.42) * ease(((P[:, 0] - MIDDLE) * side - .006) / .026)
        k = k * (1 - .85 * lips * ease(beyond / .012)); bend = -.10 * n['b'] * (1 - np.clip(X / ax, -1, 1) ** 2) * (r <= 1.6)   # a little comma
        out += (dx * k)[:, None] * n['long'] + ((dy + bend) * k)[:, None] * n['short'] - (.004 * k * (z > -.012))[:, None] * n['out']
        band = k * (r > 1.02) * (beyond > .003); D, _ = laplace(T, len(P)); D = sp.eye(len(P)) - D
        for _ in range(7): out = out + (np.clip(band * 1.6, 0, 1) * .5)[:, None] * (D @ out - out)
    return out


def ease_folds(h, P, T, amount=.34, size=.020):
    """a third less of everything smaller than about two fingers: folds of the face, cheek, neck and shoulder"""
    n = len(P); L, A = laplace(T, n); edge = np.median(np.linalg.norm(P[T[:, 0]] - P[T[:, 1]], axis=1)); t = (size / edge) ** 2; keep = h.share('lid', 'eye', 'lip', 'nostril', 'ear', 'hoof', 'pastern', 'tail', 'tongue', 'chin') ; w = np.clip(1 - 1.4 * keep, 0, 1); y = P[:, 1]; w = w * (.35 + .65 * ease((y - .75) / .25))
    S = P; D = sp.diags(1 / np.maximum(np.asarray(A.sum(1)).ravel(), 1)) @ A
    for _ in range(int(round(2 * t))): S = .5 * S + .5 * (D @ S)
    eye = np.array([h.g.world(None)[h.g.node('DEF-eye.' + s)][:3, 3] for s in 'LR']); far = np.minimum(*[np.linalg.norm(h.P - e, axis=1) for e in eye]); w = w * ease((far - .030) / .03); return P + (amount * w)[:, None] * (S - P)


def soften(h, bones):
    """new points and normals of the horse, in the place where the bones expect them"""
    M = np.einsum('nk,nkij->nij', h.W, bones[h.J]); R, t = M[:, :3, :3], M[:, :3, 3]; P = np.einsum('nij,nj->ni', R, h.P) + t; N = np.einsum('nij,nj->ni', R, h.N); Q = ease_folds(h, P, h.T); Q = close_nostrils(h, Q, h.T); moved = np.linalg.norm(Q - P, axis=1) > 1e-6; n = np.where(moved[:, None], unit(unit(N) + normals(Q, h.T) - normals(P, h.T)), unit(N)); I = np.linalg.inv(R); return np.einsum('nij,nj->ni', I, Q - t), unit(np.einsum('nij,nj->ni', np.swapaxes(R, 1, 2), n))


def calm(rgb, T, uv, part, amount=(.42, .30), sigma=(13, 38)):
    """the painted shadows in the folds a good third lighter, piece by piece so that no neighbour's colour comes in"""
    import cv2
    H, Wd = rgb.shape[:2]; out = rgb.astype(np.float32) / 255; px = uv.reshape(-1, 3, 2) * [Wd, H]
    for q in np.unique(part):
        t = np.round(px[part == q] * 16).astype(np.int32); x0, y0 = np.maximum(t.reshape(-1, 2).min(0) // 16 - 8, 0); x1, y1 = np.minimum(t.reshape(-1, 2).max(0) // 16 + 9, [Wd, H]); m = np.zeros((y1 - y0, x1 - x0), np.uint8)
        for a in t: cv2.fillConvexPoly(m, a - [x0 * 16, y0 * 16], 255, cv2.LINE_8, 4)
        w = (m > 0).astype(np.float32); wide = cv2.dilate(m, np.ones((9, 9), np.uint8)) > 0; c = out[y0:y1, x0:x1]; new = c.copy(); lum = (c @ np.array([.3, .59, .11], np.float32)) + .01; gain = np.ones_like(lum)
        for a, s in zip(amount, sigma): b = cv2.GaussianBlur(w, (0, 0), s) + 1e-5; low = cv2.GaussianBlur(lum * w, (0, 0), s) / b; ratio = np.clip(lum / np.maximum(low, .02), .15, 1); gain *= 1 + (ratio ** -a - 1) * ease((low - .16) / .14)
        lift = np.minimum(gain, 2.2)[..., None]; warm = 1 + (lift - 1) * np.array([1., 1.06, .95], np.float32); new = c * warm; out[y0:y1, x0:x1] = np.where(wide[..., None], new, c)
    return (np.clip(out, 0, 1) * 255 + .5).astype(np.uint8)
