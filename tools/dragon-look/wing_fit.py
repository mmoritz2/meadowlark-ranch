"""Where the wings lie on the body: prints the tables WING_BODY.root and WING_SHUT.lie of assets/leather-wings.js.

    python3 tools/dragon-look/wing_fit.py            (after the body's shape or the room changed)

The shut wing is a broad fan on the animal's side, with the rider's lower leg behind it. It lies on a skin
that is stretched over everything it must leave room for. That room was measured in the running game, in the
wing's own frame, as pictures seen from the side (room.npz: how far out, in thousandths of a metre, one dot
per centimetre): `body` the bare animal standing and in every gait, `tack` saddles, pads, girth and hanging
stirrups, `leg` the rider's leg in the same moments. The stretched skin is then written down as smooth hills
on a coarse net (a uniform cubic B-spline), which the game can ask for any place.
"""
import json, pathlib
import numpy as np, cv2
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


def rings(X, n=24, sink=.012):
    """The line on the skin where the wing's shoulder begins, when it is spread and when it is shut: 0 = in front, a quarter = on top."""
    out = {}
    for name, (y, z, fore, up, back, down) in dict(open=(1.505, .430, .165, .185, .150, .235), shut=(1.545, .455, .150, .150, .140, .130)).items():
        a = np.arange(n) / n * 2 * np.pi; c, s = np.cos(a), np.sin(a); Y = y + np.where(s > 0, up, down) * s; Z = z + np.where(c > 0, fore, back) * c; out[name] = [[round(float(q), 3) for q in p] for p in np.stack([X(Y, Z) - sink, Y, Z], 1)]
    return out


#: the net of the hills: lowest row, hindmost column, distance, rows, columns (WING_SHUT.lie)
LOW, BACK, NET, ROWS, COLS = .70, -1.62, .12, 10, 22
RY0, RZ0, RS = .60, -1.70, .01                                                # where room.npz begins, and its step
CLEAR, SOFT = .012, .002                                                      # air over everything, a little more over cloth and leather
PULL = dict(fold=0, pad=.24, ride=.20)                                        # over how long a way the skin sinks back to the ribs beside an empty stirrup, and beside a boot
STATES = dict(fold=('body',), pad=('body', 'tack'), ride=('body', 'tack', 'leg'))


def cloak(room, kinds, base=None, pull=0, rounds=6000):
    """The stretched skin over the named things; `base` = the same over the bare animal, to which it clings where nothing is in the way."""
    H, W = room['body'].shape; y, z = np.meshgrid(RY0 + RS * np.arange(H), RZ0 + RS * np.arange(W), indexing='ij'); O = np.zeros((H, W)); wide = lambda m, r: cv2.dilate(m.astype(np.float32), np.ones((2 * r + 1, 2 * r + 1), np.uint8))
    for k in kinds: m = wide(room[k], 1); O = np.maximum(O, m + (0 if k == 'body' else SOFT) * (m > 0))
    O = np.where(O > 0, O + CLEAR, 0); rear = .285 - .02 * np.clip((-1.05 - z) / .35, 0, 1); O = np.where((z < -.98) & (y > .7), np.maximum(O, rear), O)       # behind the thigh the tips draw in, but leave the swinging tail its room
    if base is not None: O = np.maximum(O, base)
    F = np.maximum(O, .30)
    for s in (8, 4, 2, 1):                                                     # from coarse to fine
        h, w = H // s, W // s; o = -cv2.resize(cv2.erode((-O).astype(np.float32), np.ones((s, s), np.uint8)), (w, h), interpolation=cv2.INTER_NEAREST) if s > 1 else O
        f = np.maximum(cv2.resize(F.astype(np.float32), (w, h)), o); under = None if base is None else cv2.resize(base.astype(np.float32), (w, h))
        for _ in range(rounds // (s if s < 4 else 1) // 2):
            a = np.pad(f, 1, 'edge'); mean = (a[2:, 1:-1] + a[:-2, 1:-1] + a[1:-1, 2:] + a[1:-1, :-2]) / 4; f = np.maximum(o, mean - (.00002 * s * s * mean if base is None else .25 * (RS * s / pull) ** 2 * (mean - under)))
        F = cv2.resize(f, (W, H))
    F = np.maximum(F, O); G = cv2.GaussianBlur(F.astype(np.float32), (0, 0), 4.5); return F, G + np.maximum(0, cv2.GaussianBlur(np.maximum(0, F - G).astype(np.float32), (0, 0), 6) * 2), O


def hills(G, O):
    """The same surface as heights on the net, nowhere under the room `O`."""
    def basis(v, o, n):
        f = (v - o) / NET; i = np.clip(np.floor(f).astype(int), 0, n - 1); t = f - i; w = np.stack([(1 - t) ** 3, 3 * t ** 3 - 6 * t * t + 4, -3 * t ** 3 + 3 * t * t + 3 * t + 1, t ** 3], 1) / 6; M = np.zeros((len(v), n))
        for k in range(4): np.add.at(M, (np.arange(len(v)), np.clip(i + k - 1, 0, n - 1)), w[:, k])
        return M
    Y, Z = RY0 + RS * np.arange(G.shape[0]), RZ0 + RS * np.arange(G.shape[1]); r, c = (Y > .84) & (Y < 1.68) & (np.arange(len(Y)) % 2 == 0), (Z > -1.50) & (Z < .80) & (np.arange(len(Z)) % 2 == 0); A = np.kron(basis(Y[r], LOW, ROWS), basis(Z[c], BACK, COLS))
    F, O = G[np.ix_(r, c)].reshape(-1), O[np.ix_(r, c)].reshape(-1); y, z = np.meshgrid(Y[r], Z[c], indexing='ij'); care = ((y < 1.50) | (z < 0)).reshape(-1); w, want = np.ones(len(F)), F.copy()
    for _ in range(14):
        q = np.linalg.solve((A * w[:, None]).T @ A + 1e-3 * np.eye(A.shape[1]), (A * w[:, None]).T @ want); S = A @ q; bad = care & (S < O - .001); w[bad] *= 2.2; want = np.where(bad, np.maximum(want, O + .002), want)
    return np.round(q * 1000).astype(int).tolist(), float((O - S)[care].max())


if __name__ == '__main__':
    b = Body(); I = b.I[(b.part[b.I] == 0).all(1)]; X = Side(side(b.skin, I))
    for k, v in rings(X).items(): print(k, json.dumps(v).replace(' ', '').replace('0.', '.'))
    room = {k: v / 1000 for k, v in np.load(pathlib.Path(__file__).with_name('room.npz')).items()}; base = None
    for k, kinds in STATES.items():
        F, G, O = cloak(room, kinds, base, PULL[k]); base = F if base is None else base; t, under = hills(G, O); print(f'{k}:' + json.dumps(t).replace(' ', ''), f'  // under the room by {under * 1000:.1f} mm at most')
