"""Where the wings lie on the body: prints the tables WING_BODY and `way` of assets/leather-wings.js.

    python3 tools/dragon-look/wing_fit.py            (after the body's shape changed)

The shut wing has to follow shoulder, ribs, flank and quarters. Its fingers are drawn here on the
animal's own side as heights over the ground, and the skin itself says how far out they lie: like a
strap pulled over it, touching where it bulges and sinking a little into the hollow of the flank.
"""
import sys, json
import numpy as np
from body import *
from preview import _raster

Z0, Z1, Y0, Y1, STEP = -1.35, 1.15, .70, 1.95, .005


def side(P, I):
    """How far out the left side reaches at every (y, z)."""
    w, h = int((Z1 - Z0) / STEP), int((Y1 - Y0) / STEP); S = np.stack([(P[:, 2] - Z0) / STEP, (P[:, 1] - Y0) / STEP, 1 / np.maximum(P[:, 0] + 1, 1e-3)], 1)
    zb = np.zeros((h, w)); _raster(S, I.astype(np.int64), w, h, zb, np.full((h, w), -1, np.int64), np.zeros((h, w, 3))); return np.where(zb > 0, zb - 1, 0)


class Side:
    def __init__(self, m): self.m = m
    def __call__(self, y, z):
        y, z = np.asarray(y, float), np.asarray(z, float); a, b = np.clip((y - Y0) / STEP, 0, self.m.shape[0] - 2), np.clip((z - Z0) / STEP, 0, self.m.shape[1] - 2); i, j = a.astype(int), b.astype(int); u, v = a - i, b - j; m = self.m
        return (m[i, j] * (1 - u) + m[i + 1, j] * u) * (1 - v) + (m[i, j + 1] * (1 - u) + m[i + 1, j + 1] * u) * v


def strap(x, z, give):
    """The line pulled tight over the bulges x(z), then let into the hollows by `give`."""
    o = np.argsort(z); hull = []
    for q in zip(z[o], x[o]):
        while len(hull) > 1 and (hull[-1][0] - hull[-2][0]) * (q[1] - hull[-2][1]) - (hull[-1][1] - hull[-2][1]) * (q[0] - hull[-2][0]) >= 0: hull.pop()
        hull.append(q)
    H = np.array(hull); t = np.interp(z, H[:, 0], H[:, 1]); return t + (np.maximum(x, t - .12) - t) * give


#: the shut wing on the animal's side: the wrist, then for each finger (front edge of the open wing first, lowest when shut)
#: heights at these places along the body, and where it ends; `clear` = from the skin to the middle of the finger
SHUT = dict(                                                       # they end one after the other, or the bundle would look cut off like a book
    ride=dict(z=[.60, .46, .32, .18, .02, -.20, -.45, -.70, -.95, -1.22], y=[[1.190, 1.112, 1.052, 1.022, 1.006, .988, .966, .942, .918, .890], [1.190, 1.140, 1.100, 1.076, 1.066, 1.055, 1.040, 1.016, .985, .950], [1.190, 1.172, 1.148, 1.130, 1.126, 1.128, 1.112, 1.072, 1.026, .98], [1.190, 1.200, 1.196, 1.182, 1.186, 1.202, 1.186, 1.138, 1.09, 1.04]], end=[-1.22, -1.03, -.82, -.60]),
    fold=dict(z=[.56, .42, .28, .12, -.05, -.25, -.48, -.72, -.95, -1.22], y=[[1.200, 1.124, 1.066, 1.034, 1.012, .990, .966, .942, .918, .890], [1.200, 1.156, 1.122, 1.100, 1.084, 1.066, 1.042, 1.016, .985, .950], [1.200, 1.188, 1.176, 1.164, 1.156, 1.145, 1.116, 1.070, 1.026, .98], [1.200, 1.214, 1.226, 1.228, 1.232, 1.226, 1.192, 1.136, 1.09, 1.04]], end=[-1.22, -1.03, -.82, -.60]))
CLEAR = [.034, .030, .028, .026]
GIVE = lambda z: .30 + .55 * np.exp(-((z - .25) / .16) ** 2) + .45 * np.exp(-((z + .38) / .20) ** 2)       # it is let deepest into the hollow behind the elbow, where a rider's calf needs the room


def ways(X, bulge=None):
    """Four fingers of eight places each, from behind the wrist to the tip."""
    out = {}
    for name, p in SHUT.items():
        rows = []
        for f in range(4):
            z = np.linspace(p['z'][0], p['end'][f], 60); y = np.interp(z, p['z'][::-1], p['y'][f][::-1]); y = np.convolve(np.pad(y, 6, 'edge'), np.ones(13) / 13, 'valid'); lie = lambda q: np.max([q(y + d, z) for d in (-.02, 0, .02)], 0); x = lie(X)
            if bulge is not None: x = np.maximum(x, lie(bulge))
            x[z < -.80] = np.interp(z[z < -.80], [-1.22, -1.0, -.80], [.165, .222, x[z >= -.80][-1]]); x = strap(x, z, GIVE(z)) + CLEAR[f]; x = np.convolve(np.pad(x, 4, 'edge'), np.ones(9) / 9, 'valid')
            k = np.linspace(0, 59, 9).round().astype(int)[1:]; rows.append([[round(float(v), 3) for v in q] for q in np.stack([x, y, z], 1)[k]])
        out[name] = rows
    return out


def rings(X, n=24, sink=.012):
    """The line on the skin where the wing's shoulder begins, when it is spread and when it is shut: 0 = in front, a quarter = on top."""
    out = {}
    for name, (y, z, fore, up, back, down) in dict(open=(1.505, .430, .165, .185, .150, .235), shut=(1.545, .455, .150, .150, .140, .130)).items():
        a = np.arange(n) / n * 2 * np.pi; c, s = np.cos(a), np.sin(a); Y = y + np.where(s > 0, up, down) * s; Z = z + np.where(c > 0, fore, back) * c; out[name] = [[round(float(q), 3) for q in p] for p in np.stack([X(Y, Z) - sink, Y, Z], 1)]
    return out


if __name__ == '__main__':
    b = Body(); I = b.I[(b.part[b.I] == 0).all(1)]; X = Side(side(b.skin, I)); W = ways(X)
    for k, v in W.items(): print(k, 'way:' + json.dumps(v).replace(' ', '').replace('0.', '.'))
    for k, v in rings(X).items(): print(k, json.dumps(v).replace(' ', '').replace('0.', '.'))
