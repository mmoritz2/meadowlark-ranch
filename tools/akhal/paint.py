"""The maker's painted shadows made lighter where they read as dirt: the black streaks on the shoulder, the hard dark
edges on the muzzle and chin; and the pale callus inside each foreleg takes the colour of the leg.

Every point of the skin gets a colour to go by, spread over the skin from its well-lit neighbours; a dark spot is then
moved toward it, colour and all, and keeps its fine hair. Worked out on the skin, not on the picture, so no seam shows."""
import sys, pathlib
import numpy as np, scipy.sparse as sp
from horse import laplace, normals
from soft import nostril, ease, MIDDLE
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / 'dragon-look'))
from preview import _raster  # noqa: E402

LUM = np.array([.3, .59, .11])
CALLUS = np.array([(.109, .592, .643), (-.104, .602, .557)])  # inside of the forelegs, on our standing horse, metres


def texels(T, uv, size):
    """which triangle lies under every point of the picture, and where in it"""
    n = len(T); S = np.c_[uv.reshape(-1, 2) * size, np.ones(n * 3)]; z = np.zeros((size, size)); t = np.full((size, size), -1, np.int64); b = np.zeros((size, size, 3)); _raster(S.astype(float), np.arange(n * 3).reshape(-1, 3), size, size, z, t, b); return t, b


def spread(D, colour, weight, turns):
    """colours run over the skin from where the weight is high"""
    a, w = colour * weight[:, None], weight.copy()
    for _ in range(turns): a, w = .5 * a + .5 * (D @ a), .5 * w + .5 * (D @ w); a += 1e-4 * colour * weight[:, None]; w += 1e-4 * weight
    return a / np.maximum(w, 1e-9)[:, None]


def clean(h, rgb, shine, T, uv, before, stood):
    """the coat and its shine, both 8 bit, come back cleaned; `before` = points of the maker's standing horse (for the nostrils), `stood` = points of ours"""
    size = rgb.shape[0]; t, b = texels(T, uv, size); on = t >= 0; V = T[t[on]]; B = b[on]; x = rgb.astype(np.float32) / 255; n = len(stood); c = np.zeros((n, 3)); k = np.zeros(n)
    for j in range(3): np.add.at(c, V[:, j], x[on] * B[:, j:j + 1]); np.add.at(k, V[:, j], B[:, j])
    _, A = laplace(h.T, n); D = sp.diags(1 / np.maximum(np.asarray(A.sum(1)).ravel(), 1)) @ A; known = k > .5; c = np.where(known[:, None], c / np.maximum(k, 1e-6)[:, None], .3); c = spread(D, c, known * 1., 3); lum = c @ LUM; y, z, side = stood[:, 1], stood[:, 2], np.abs(stood[:, 0])
    head = np.clip(h.share('head', 'muzzle', 'nostril', 'lip', 'chin', 'cheek', 'jaw', 'brow', 'lid') * 1.3, 0, 1); ears = h.share('ear'); muzzle = head * ease((before[:, 2] - 1.38) / .10); eye = np.array([before[h.share('DEF-eye.' + s, 'lid').argmax()] for s in 'LR'])
    # how far below his own topline: the dark stripe along the back and the crest stays
    top = np.full(60, -9.); q = np.clip(((z + .9) / 2.1 * 60).astype(int), 0, 59); mid = side < .05; np.maximum.at(top, q[mid], y[mid]); top = np.where(top < 0, y.max(), top); below = np.interp(z, (np.arange(60) + .5) / 60 * 2.1 - .9, top) - y
    body = (1 - head) * (1 - ears) * ease((below - .05) / .12) * ease((y - .86) / .16) * ease((side - .035) / .05) * (1 - np.clip(h.share('tail') * 2, 0, 1))
    gold = spread(D, c, known * ease((lum - .30) / .14) * (1 - muzzle) + 1e-5, 260); skin = spread(D, c, known * muzzle * ease((lum - .20) / .10) + 1e-6, 90)
    hole = np.zeros(n)
    for s in (1, -1):
        r = nostril(before, h.T, s); g = before - r['c']; d = np.sqrt((g @ r['long'] / (r['a'] * .60)) ** 2 + (g @ r['short'] / (r['b'] * .46)) ** 2 + (np.minimum(g @ r['out'], 0) / .06) ** 2); hole = np.maximum(hole, 1 - ease((d - .95) / .5))
    near = np.minimum(*[np.linalg.norm(before - e, axis=1) for e in eye]); face = head * (1 - muzzle) * ease((near - .035) / .03) * ease((below - .02) / .06)
    amount = .66 * body + .38 * face; ref = gold * (1 - .16 * body[:, None]) * (1 - muzzle[:, None]) + skin * muzzle[:, None]; amount = amount * (1 - muzzle) + .55 * muzzle * (1 - hole)
    take = lambda a: np.einsum('nj,nj...->n...', B, a[V]); p, R, a = np.maximum(x[on], .004), np.maximum(take(ref), .01), take(amount); ratio = (p @ LUM) / (R @ LUM); a = a * ease((1.02 - ratio) / .34); q = R * (p / R) ** (1 - a[:, None])
    where = np.einsum('nj,njk->nk', B, stood[V]); rm = shine.astype(np.float32) / 255; r = rm[on]
    # the horny callus above the knee, pale and shiny as it was painted: the colour and the gloss of the skin around it
    for spot in CALLUS:
        d = np.linalg.norm(where - spot, axis=1); ring = (d > .050) & (d < .066); m = (1 - ease((d - .034) / .014))[:, None]; q = q * (1 - m) + np.median(q[ring], 0) * 1.15 * m; r = r * (1 - m) + np.median(r[ring], 0) * m
    rm[on] = r; out = x.copy(); out[on] = q; print('paint: lighter', int((a > .1).sum()), 'of', len(p))
    # the rim round every piece takes the colour beside it, or a thin line shows at the seams
    import cv2
    w = on.astype(np.float32); f = np.where(on[..., None], out, 0)
    for _ in range(10): ww = cv2.blur(w, (3, 3)); ff = cv2.blur(f, (3, 3)); new = (w == 0) & (ww > 0); f[new] = ff[new] / ww[new][:, None]; w[new] = 1
    out = np.where((w > 0)[..., None], f, out); return (np.clip(out, 0, 1) * 255 + .5).astype(np.uint8), (np.clip(rm, 0, 1) * 255 + .5).astype(np.uint8)
