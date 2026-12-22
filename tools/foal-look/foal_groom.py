"""A foal's hair: a mane that stands up like a brush, a tuft between the ears, a short curly tail,
woolly down along her outline and the first soft hair over the hooves. Combed lock by lock."""
import numpy as np
from foal_shape import *  # noqa: F401,F403
from scipy.spatial import cKDTree
import groom
from groom import Coil, Crest, Surface, even, ease, strip, smooth, unit

UP = np.array([0, 1., 0])


def curl(L, across, amp, turns, phase, rng):
    """Down never lies straight: every lock turns a little about its own line."""
    n, rows = L.shape[:2]; t = np.linspace(0, 1, rows)[None]; along = unit(np.gradient(L, axis=1)); b = np.cross(along, across[:, None]); a = 2 * np.pi * t * turns[:, None] + phase[:, None]; w = (amp[:, None] * smooth(0, .55, t))[..., None]
    return L + across[:, None] * w * np.sin(a)[..., None] + b * w * .8 * (np.cos(a) - np.cos(phase[:, None]))[..., None]


def grow(S, root, d, length, rows, bend, off):
    """Hair that keeps its own direction and only gives a little to its weight (bend) as it gets longer."""
    p = root.copy(); out = [p.copy()]; v = unit(d); ds = (length / (rows - 1))[:, None]
    for k in range(rows - 1):
        v = unit(v + bend * (.4 + k / rows)); p = p + v * ds; q = S.push(p, off * (k + 1) / rows)[0]; v = unit(v + (q - p) / ds * .5); p = q; out.append(p.copy())
    return np.stack(out, 1)


def comb(H, B, breed, budget, seed=11):
    foal = breed['foal']; rng = np.random.default_rng(seed); S = Surface(B, H); S.strap = (cKDTree([[99., 99., 99.]]), np.zeros(1)); C = Coil(); F = B['field']; J = F.carried['joints']; rest = B['rest'][BODY][S.vertex]
    fluff = foal['fluff']; taper = lambda rows, w: w * np.interp(np.linspace(0, 1, rows), [0, .10, .32, .66, .88, 1], [.55, .92, 1, .92, .66, .22])
    put = lambda L, ac, w, role, lo=0, hi=8, v0=.30: [C.lock(L[j], np.repeat(ac[j][None], L.shape[1], 0), taper(L.shape[1], w * rng.uniform(.7, 1.3)), strip(rng.integers(lo, hi), rng.random() < .5, v0 * rng.random(), .985), role, 2) for j in range(len(L))]
    # --- mane: a brush, thick in the middle of the neck, short at both ends ---------------------
    poll = (J['ear_01_l_051'] + J['ear_01_r_055']) / 2; z0 = F.shift(.42)[2] + .42; crest = Crest(S, F, z0, poll[2] - .030, .2); N = 820; s, layer = even(N, rng, .5); at, tang, up = crest.at(s); lat = np.array([1., 0, 0]); x = rng.uniform(-1, 1, N) * (1 - .3 * layer)
    root = at + lat * (x * .017)[:, None] + up * .02; _, i = S.tree.query(root); root = S.p[i] - S.n[i] * .006
    long = foal['mane'] * np.interp(s, [0, .10, .30, .75, .93, 1], [.42, .72, 1, 1, .86, .70]) * rng.uniform(.62, 1.12, N); lean = .10 + .28 * foal.get('fall', 0)
    d = up + lat * (x * .55 + foal.get('fall', 0) * .5)[:, None] + tang * rng.normal(.10, .22, N)[:, None] + rng.normal(0, .10, (N, 3))
    L = grow(S, root, d, long, 6, np.array([0, -1., 0]) * .10 + lat * lean * .4 * np.sign(x)[:, None], .004); face = unit(tang + rng.normal(0, .35, (N, 3))); L = curl(L, face, .0050 * fluff * rng.uniform(.4, 1.3, N), rng.uniform(.6, 1.5, N), rng.uniform(0, 6.3, N), rng); put(L, face, .0165, 'mane', 0, 8, .25)
    # --- forelock: one small tuft that falls between the ears ------------------------------------
    N = 120; fwd, side, top = F.face1; e = (S.p - poll) @ np.stack([fwd, side, top], 1); bed = np.where((np.abs(e[:, 1]) < .024) & (e[:, 0] > -.040) & (e[:, 0] < .034) & (np.abs(e[:, 2]) < .07) & (S.n @ top > .3))[0]; i = rng.choice(bed, N); u = e[i, 1] / .024
    L = grow(S, S.p[i] - S.n[i] * .005, top * .9 + fwd * rng.uniform(.3, 1.0, N)[:, None] + side * (u * .55 + rng.normal(0, .15, N))[:, None], foal['mane'] * rng.uniform(.6, 1.08, N), 6, fwd * .30 - UP * .16, .005); ac = unit(side + rng.normal(0, .3, (N, 3))); L = curl(L, ac, .0045 * fluff * rng.uniform(.4, 1.2, N), rng.uniform(.6, 1.4, N), rng.uniform(0, 6.3, N), rng); put(L, ac, .0140, 'forelock', 2, 8)
    # --- tail: down on the dock and a short curly brush at its end ------------------------------
    N = 600; dock = np.where((rest[:, 2] < -.925) & (rest[:, 1] > 1.30) & (rest[:, 1] < 1.545) & (np.abs(rest[:, 0]) < .062))[0]; a = J['tail_01_0367']; tip = S.p[dock][S.p[dock][:, 1].argmin()]; k = np.clip((S.p[dock] - a) @ (tip - a) / ((tip - a) @ (tip - a)), 0, 1); w = .30 + k ** 1.5; i = rng.choice(len(dock), N, p=w / w.sum()); k = k[i]; i = dock[i]
    down = unit(tip - a); L = grow(S, S.p[i] - S.n[i] * .004, S.n[i] * .55 + down * .9 + UP * -.25 + rng.normal(0, .10, (N, 3)), foal['tail'] * (.30 + .70 * k) * rng.uniform(.62, 1.06, N), 7, np.array([0, -1., -.03]) * .34, .006); mid = L.mean(0)
    L += (mid - L) * np.array([1, .0, 1]) * (.38 * smooth(.35, 1, np.linspace(0, 1, 7)))[None, :, None] * k[:, None, None]; ac = unit(np.cross(S.n[i], down) + rng.normal(0, .25, (N, 3))); L = curl(L, ac, .0105 * fluff * rng.uniform(.4, 1.3, N), rng.uniform(.8, 1.9, N), rng.uniform(0, 6.3, N), rng); put(L, ac, .022, 'tail', 0, 8, .2)
    # --- the first hair over the hooves ---------------------------------------------------------
    N = (budget - C.count) // 8; y = rest[:, 1]; low = np.where((y > .070) & (y < .27) & (S.n[:, 1] < .7))[0]; back = np.clip(-S.n[low, 2], 0, 1); w = (.10 + back ** 1.2) * np.interp(y[low], [.07, .10, .20, .27], [.6, 1, .8, .2]); i = rng.choice(low, N, p=w / w.sum()); back = np.clip(-S.n[i, 2], 0, 1)
    L = grow(S, S.p[i] - S.n[i] * .002, S.n[i] * .55 - UP * .9, foal['tuft'] * (.45 + .55 * back) * rng.uniform(.6, 1.1, N), 4, -UP * .25, .006); L[..., 1] = np.maximum(L[..., 1], .008); ac = unit(np.cross(S.n[i], UP) + rng.normal(0, .15, (N, 3))); put(L, ac, .0095, 'feather', 3, 8)
    rest_ = budget - C.count
    if rest_: L = np.linspace(0, 1, rest_)[:, None] * [0, -.001, 0] + S.p[0] - S.n[0] * .02; C.lock(L, np.repeat([[1., 0, 0]], rest_, 0), np.zeros(rest_), strip(0, False), 'feather', 1)
    return C, S
