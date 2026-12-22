"""Mane, forelock, tail and feather, combed as locks of hair for each breed.

Every lock starts on the skin of the carried horse and falls under its own weight over
the neck, the brow or the dock. The vertex count matches the horse it is made for, so the
game's own hair movement, dyes and distance models keep working on it unchanged.
"""
import numpy as np
from scipy.interpolate import PchipInterpolator
from scipy.spatial import cKDTree
from horse_source import *

TOTAL, LIMIT = 23514, 26588


class Coil:
    def __init__(self): self.p, self.n, self.uv, self.t, self.role, self.cols, self.a, self.count = [], [], [], [], [], [], [], 0
    def lock(self, line, across, width, strip, role, cols=2, bow=0., twist=None):
        """A ribbon along `line` (rows,3); `across` is its side direction; bow lifts its middle."""
        rows = len(line); along = np.gradient(line, axis=0); along /= np.maximum(np.linalg.norm(along, axis=1, keepdims=True), 1e-9)
        a = across - along * (across * along).sum(1, keepdims=True); a /= np.maximum(np.linalg.norm(a, axis=1, keepdims=True), 1e-9); out = np.cross(a, along)
        s = np.linspace(-1, 1, cols); base = self.count; v = np.linspace(0, 1, rows)
        P = line[:, None] + a[:, None] * (s[None, :, None] * width[:, None, None] / 2) + out[:, None] * ((1 - s ** 2)[None, :, None] * bow * width[:, None, None])
        N = out[:, None] + a[:, None] * s[None, :, None] * .55; u0, u1, v0, v1 = strip
        UV = np.stack(np.broadcast_arrays(u0 + (u1 - u0) * (s[None] + 1) / 2, (v0 + (v1 - v0) * v)[:, None]), 2)
        i = np.arange(rows - 1)[:, None] * cols + np.arange(cols - 1)[None]; i = i.reshape(-1) + base
        self.p.append(P.reshape(-1, 3)); self.n.append(unit(N.reshape(-1, 3))); self.uv.append(UV.reshape(-1, 2)); self.a.append(np.repeat(a, cols, 0)); self.t += [np.stack([i, i + cols, i + 1], 1), np.stack([i + 1, i + cols, i + cols + 1], 1)]; self.role += [role] * (rows * cols); self.cols.append(cols); self.count += rows * cols
    def done(self): return dict(p=np.concatenate(self.p), n=np.concatenate(self.n), uv=np.concatenate(self.uv), t=np.concatenate(self.t), a=np.concatenate(self.a), role=np.array(self.role))


STRIPS = 8
def strip(k, flip, v0=.012, v1=.985):
    """One lock's column in the strand picture; mirrored half the time so repeats never line up."""
    a, b = (k + .03) / STRIPS, (k + .97) / STRIPS; return (b, a, v0, v1) if flip else (a, b, v0, v1)


class Surface:
    def __init__(self, B, H, count=420000):
        rng = np.random.default_rng(3); p, I = B['skin'], H.meshes[BODY]['indices']; a, b, c = (p[I[:, k]] for k in range(3)); area = np.linalg.norm(np.cross(b - a, c - a), axis=1); t = rng.choice(len(I), count, p=area / area.sum())
        u, v = rng.random((2, count)); f = u + v > 1; u[f], v[f] = 1 - u[f], 1 - v[f]; w = np.stack([1 - u - v, u, v], 1); self.p = np.einsum('nk,nkd->nd', w, p[I[t]]); self.n = unit(np.einsum('nk,nkd->nd', w, B['normal'][I[t]])); self.vertex = I[t, w.argmax(1)]; self.tree = cKDTree(self.p); self.strap = None
        # the bridle lies on the skin; hair goes over it, not through it
        q = B['tack']; d, i = self.tree.query(q); h = ((q - self.p[i]) * self.n[i]).sum(1); on = (q[:, 1] > 1.75) & (q[:, 2] > .80) & (h > 0) & (h < .035); self.strap = (cKDTree(q[on]), h[on])
    def push(self, q, off):
        """Keep points at least `off` outside the skin."""
        d, i = self.tree.query(q, workers=-1); h = ((q - self.p[i]) * self.n[i]).sum(1); near = d < .12; e, k = self.strap[0].query(q, distance_upper_bound=.030, workers=-1); hit = np.isfinite(e); off = np.where(hit, np.maximum(off, self.strap[1][np.where(hit, k, 0)] + .012), off); return q + self.n[i] * np.where(near, np.maximum(off - h, 0), 0)[:, None], self.n[i], d


def hang(S, root, first, length, rows, off, comb, weight=.42, keep=.62, sub=3):
    """Let locks fall from their roots over the body. All arrays run over locks."""
    n = len(root); p = root.copy(); v = unit(first); out = [p.copy()]; ds = (length / ((rows - 1) * sub))[:, None]
    for k in range((rows - 1) * sub):
        s = k / ((rows - 1) * sub); v = unit(v * keep + np.array([0, -1., 0]) * weight * (.35 + s) + comb * (1 - s) * .3); q = p + v * ds
        q, _, _ = S.push(q, off * min(1, .25 + s * 3)); step = q - p; v = unit(step + 1e-9); p = p + v * ds; p, _, _ = S.push(p, off * min(1, .2 + s * 3))
        if (k + 1) % sub == 0: out.append(p.copy())
    return np.stack(out, 1)


def clear(line, points, gap, rise):
    """Trim locks that would hang over an eye: they stop a little above it."""
    t = np.linspace(0, 1, line.shape[1])
    for j in range(len(line)):
        fine = np.stack([np.interp(np.linspace(0, 1, 80), t, line[j, :, c]) for c in range(3)], 1); end = 80
        for e in points:
            hit = np.where((np.linalg.norm(fine - e, axis=1) < gap) | ((np.abs(fine[:, 0] - e[0]) < gap * .8) & (np.abs(fine[:, 2] - e[2]) < gap * 1.5) & (fine[:, 1] < e[1] + rise)))[0]
            if len(hit): end = min(end, max(hit[0], 14))
        if end < 80: line[j] = np.stack([np.interp(t * (end - 1) / 79, np.linspace(0, 1, 80), fine[:, c]) for c in range(3)], 1)
    return line


def ease(line, times=2):
    for _ in range(times): line[:, 1:-1] = line[:, 1:-1] * .5 + (line[:, :-2] + line[:, 2:]) * .25
    return line


def wave(line, across, amp, metres, phase, length):
    """Soft waves shared by neighbouring locks, growing from the root."""
    s = np.linspace(0, 1, line.shape[1])[None]; w = amp[:, None] * np.clip(s * 2.2, 0, 1) * np.sin(2 * np.pi * s * length[:, None] / metres[:, None] + phase[:, None]); return line + across * w[..., None]


def comb(H, B, breed, budget, seed=21):
    """Build the whole groom for one breed."""
    g = breed['groom']; rng = np.random.default_rng(seed); S = Surface(B, H); C = Coil(); J = B['field'].carried['joints']; sm = lambda t, a, b: smooth(a, b, t); noise = lambda s, f, ph: np.sin(s * f + ph) * .6 + np.sin(s * f * 2.3 + ph * 1.7) * .4
    prof = lambda t: np.interp(t, [0, .12, .3, .7, .88, 1], [.62, .86, 1, .96, .74, .30])
    # --- mane ------------------------------------------------------------------
    m = g['mane']; line = np.array(breed['topline']); from anatomy import curve
    arch = curve(line, False, 40); arch = arch[(arch[:, 0] > m.get('start', .33))]; d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(arch, axis=0), axis=1))]
    N = m['locks']; s = (np.arange(N) + rng.uniform(.1, .9, N)) / N; rng.shuffle(s); zc, yc = np.interp(s * d[-1], d, arch[:, 0]), np.interp(s * d[-1], d, arch[:, 1]); mid = np.interp(zc, [0, J['neck_01_014'][2], J['neck_04_017'][2], J['head_019'][2]], [0, J['neck_01_014'][0], J['neck_04_017'][0], J['head_019'][0]])
    side = np.where(rng.random(N) < m['left'], 1, -1); layer = rng.random(N) ** 1.2; q = np.stack([mid + side * rng.uniform(-.020, .008, N), yc + .02, zc], 1); _, i = S.tree.query(q); root = S.p[i] - S.n[i] * .004
    tang = np.stack([np.zeros(N), np.interp(s, np.linspace(0, 1, 40), np.gradient(np.interp(np.linspace(0, d[-1], 40), d, arch[:, 1]))), np.interp(s, np.linspace(0, 1, 40), np.gradient(np.interp(np.linspace(0, d[-1], 40), d, arch[:, 0])))], 1); tang = unit(tang)
    length = m['length'] * np.interp(s, [0, .15, .5, .85, 1], m.get('shape', (.66, .9, 1, .92, .72))) * rng.uniform(1 - m['ragged'], 1.04, N) * (1 - .22 * (1 - layer) * (m['ragged'] > .1)); crest = np.cross(tang, [1., 0, 0]); crest *= np.sign(crest[:, 1:2])
    first = (crest * .35 + np.array([0, .65, .10])) * m['lift'] * rng.uniform(.8, 1.25, N)[:, None] + np.stack([side * (.55 + .5 * rng.random(N)), np.zeros(N), np.zeros(N)], 1) + tang * rng.normal(0, .10, N)[:, None]
    R3 = rng.random(N) < m.get('three', .5)
    for cols, pick in ((3, R3), (2, ~R3)):
        k = np.where(pick)[0]; rows = m['rows'] + (3 if cols == 2 else 0)
        L = hang(S, root[k], first[k], length[k], rows, .003 + layer[k] * m['depth'], np.tile([0, -.15, m.get('sweep', .10)], (len(k), 1)), weight=.62, keep=.55); L = ease(L)
        a = np.repeat(tang[k][:, None], rows, 1); L = wave(L, a, m['wave'] * rng.uniform(.6, 1.25, len(k)), rng.uniform(.9, 1.15, len(k)) * m['pitch'], noise(s[k], 26, 1.) * 1.7 + layer[k] * 1.1, length[k])
        L = L + np.stack([side[k][:, None] * np.linspace(0, 1, rows)[None] * layer[k][:, None] * .012, np.zeros((len(k), rows)), np.zeros((len(k), rows))], 2)
        for j, e in enumerate(k):
            w = m['width'] * (.75 + .5 * rng.random()) * prof(np.linspace(0, 1, rows)); C.lock(L[j], np.repeat(tang[e][None], rows, 0), w, strip(rng.integers(0, 6), rng.random() < .5), 'mane', cols, .10 if cols == 3 else 0)
    # --- forelock ----------------------------------------------------------------
    f = g['forelock']; N = f['locks']; F = B['field']; up = F.face1[2]; lat = F.face1[1]; fwd = F.face1[0]; poll = (J['ear_01_l_051'] + J['ear_01_r_055']) / 2; spread = rng.uniform(-1, 1, N); back = rng.random(N); fan = np.sign(spread + 1e-3) * np.abs(spread) ** .8 + rng.normal(0, .30, N)
    q = poll + lat * (spread * .030)[:, None] - fwd * (.030 * back - .012)[:, None] + up * .05; _, i = S.tree.query(q); root = S.p[i] - S.n[i] * .003; length = f['length'] * rng.uniform(.60, 1.05, N) * (1 - .52 * np.clip(np.abs(fan), 0, 1.3) ** 1.6 * rng.uniform(.5, 1.1, N)); layer = rng.random(N)
    first = fwd * .8 + up * .50 + lat * (fan * .75)[:, None]; rows = f['rows']; L = ease(hang(S, root, first, length, rows, .004 + layer * f['depth'], np.tile(fwd * .5, (N, 1)) + lat * (fan * f['part'] * 1.5)[:, None], keep=.7)); L = wave(L, np.repeat(np.tile(lat, (N, 1))[:, None], rows, 1), np.full(N, f['wave']) * rng.uniform(.5, 1.2, N), np.full(N, f['pitch']), spread * 2.2, length); L = clear(L, [J['eye_l_059'], J['eye_r_063']], .050, .036)
    for j in range(N): C.lock(L[j], np.repeat(lat[None], rows, 0), f['width'] * (.7 + .5 * rng.random()) * (1 - .35 * min(1, abs(fan[j]))) * prof(np.linspace(0, 1, rows)), strip(rng.integers(2, 8) if abs(fan[j]) > .55 else rng.integers(0, 6), rng.random() < .5), 'forelock', 2)
    # --- tail ----------------------------------------------------------------------
    t = g['tail']; tail = [J[k] for k in ('tail_01_0367', 'tail_02_0368', 'tail_03_0369', 'tail_04_0370', 'tail_05_0371')]; shift = np.array([0, breed['dock'], -breed['quarters']['back']]); dock = np.array(tail) * [1, 1, 1] + shift; 
    x0 = dock[0, 0]; end = t['end']; path = np.array([dock[0] + [0, .012, .012], dock[1] + [0, -.004, .022], [x0, 1.37, -1.022], [x0, 1.22, -1.026], [x0, 1.0, -1.010], [x0, .70, -1.004], [x0, end, -1.012]])
    from scipy.ndimage import gaussian_filter1d
    main = np.stack([np.interp(np.linspace(0, 1, 121), np.linspace(0, 1, len(c)), c) for c in curve(path, False, 40).T], 1); main = gaussian_filter1d(main, 5, axis=0, mode='nearest'); D = np.r_[0, np.cumsum(np.linalg.norm(np.diff(main, axis=0), axis=1))]; at = lambda v: np.stack([np.interp(v, D / D[-1], main[:, c]) for c in range(3)], -1)
    budget -= g['feather']['locks'] // 4 * 4 * g['feather']['rows'] * 2 if g.get('feather') else 0; used = 0; want = budget - C.count
    while used < want:
        cols = 3 if rng.random() < t.get('three', .5) else 2; rows = t['rows'] + (3 if cols == 2 else 0); left = want - used
        if left < 110: cols, rows = {0: (2, left // 2), 1: (3, 9)}[left % 2]
        if cols == 2 and rows > 30: rows = 16
        used += cols * rows; phi, ring = rng.uniform(0, 2 * np.pi), np.sqrt(rng.uniform(.12, 1)); start, tip, phase = rng.random() ** 1.35 * t['dock'], 1 - rng.random() ** 1.6 * t['ragged'], phi * 1.3 + ring * 1.2
        u = np.linspace(0, 1, rows); v = start + (tip - start) * u; c = at(v); full = PchipInterpolator([0, .10, .32, .60, .85, 1], np.array([.44, .84, 1.04, 1, .80, .46]) * t['full'])(u) * (1 if t['ragged'] > .1 else np.interp(u, [0, .8, 1], [1, 1, 1.15]))
        o = np.stack([np.cos(phi + .5 * u) * full * ring * t['wide'], np.zeros(rows), np.sin(phi + .5 * u) * full * ring * t['wide'] * .80], 1)
        w = t['wave'] * np.clip(u * 2, 0, 1); a = 2 * np.pi * u * (tip - start) * D[-1] / t['pitch'] + phase; o += np.stack([np.sin(a) * w, np.zeros(rows), np.cos(a * .8 + 1) * w * .6], 1); l = c + o; l, _, _ = S.push(l, .004)
        ac = np.array([-np.sin(phi), 0, np.cos(phi) * .80]); C.lock(l, np.repeat(ac[None], rows, 0), t['width'] * (.75 + .5 * rng.random()) * prof(u), strip(rng.integers(0, 6), rng.random() < .5), 'tail', cols, .10 if cols == 3 else 0)
    # --- feather ---------------------------------------------------------------------
    if g.get('feather'):
        e = g['feather']; y = S.p[:, 1]; low = np.where((y > e['low']) & (y < e['high']) & (S.n[:, 1] < .75))[0]; limb = B['field'].limbs; r = []
        for sgn in (1, -1):
            for front in (1, 0):
                L = limb[(sgn, front)]; k = low[(np.sign(S.p[low, 0]) == sgn) & ((S.p[low, 2] > 0) == bool(front))]; rear = np.interp(S.p[k, 1], L[:, 1], L[:, 2]) - S.p[k, 2]; w = np.clip(.25 + rear / .03, .04, 1) * np.interp(S.p[k, 1], [e['low'], e['low'] + .05, e['high']], [1, 1, .25]); r.append(rng.choice(k, e['locks'] // 4, replace=False, p=w / w.sum()))
        r = np.concatenate(r); N = len(r); rear = np.clip(-S.n[r, 2], 0, 1); length = e['length'] * (.62 + .5 * rear) * rng.uniform(.82, 1.1, N); rows = e['rows']; L = ease(hang(S, S.p[r] - S.n[r] * .002, S.n[r] * .45 + np.array([0, -.9, -.20]), length, rows, .004 + rng.random(N) * .016, S.n[r] * .32 + [0, 0, -.12], keep=.66)); ac = unit(np.cross(S.n[r], [0, 1., 0])); L = wave(L, np.repeat(ac[:, None], rows, 1), np.full(N, .003), np.full(N, .16), S.p[r, 1] * 30 + S.n[r, 0] * 2, length)
        for j in range(N): C.lock(L[j], np.repeat(ac[j][None], rows, 0), e['width'] * (.7 + .6 * rng.random()) * prof(np.linspace(0, 1, rows)), strip(rng.integers(1, 6), rng.random() < .5, .012 + .30 * rng.random()), 'feather', 2)
    return C, S


def strands(size=2048, seed=5):
    """Eight locks of hair, root at the top, each drawn strand by strand. Returns light and cover."""
    import cv2
    ss = 3 if size < 2000 else 2; W = H_ = size * ss; w = W // STRIPS; light, cover = np.zeros((H_, W), np.float32), np.zeros((H_, W), np.float32); rng = np.random.default_rng(seed)
    for k in range(STRIPS):
        n = int([150, 135, 120, 110, 95, 85, 60, 40][k] * (size / 1024) ** .75); L, A = np.zeros((H_, w), np.float32), np.zeros((H_, w), np.float32); clumps = np.sort(rng.uniform(.18, .82, 3 + k % 3)); order = rng.permutation(n)
        for j in order:
            x0 = (j + rng.uniform(.1, .9)) / n * .84 + .08; c = clumps[np.abs(clumps - x0).argmin()]; end = rng.uniform(.70, 1.0) if rng.random() < .75 else rng.uniform(.38, .8); t = np.linspace(0, end, 40)
            pull = .62 * (t ** 1.8); sway = .012 * np.sin(t * rng.uniform(5, 9) + rng.uniform(0, 6)) * t; x = (x0 * (1 - pull) + c * pull + sway) * w; pts = np.stack([x, t * (H_ - 1)], 1)
            tone = np.clip(.70 + .10 * rng.normal(), .42, 1); thick = max(1, int(round(ss * rng.choice([1, 1.5, 2], p=[.35, .4, .25])))); 
            for a in range(39):
                fade = min(1, (end - t[a]) / .16); 
                if fade < .25 and thick > 1: thick = 1
                q = (np.round(pts[a] * 8).astype(int).tolist(), np.round(pts[a + 1] * 8).astype(int).tolist()); cv2.line(L, tuple(q[0]), tuple(q[1]), float(tone), thick, cv2.LINE_AA, 3); cv2.line(A, tuple(q[0]), tuple(q[1]), float(.35 + .65 * fade), thick, cv2.LINE_AA, 3)
        if k < 5: core = np.clip(1.15 - np.abs(np.linspace(-1, 1, w))[None] ** 2 * 1.35, 0, 1) * np.clip(1.35 - np.linspace(0, 1, H_)[:, None] * [1.75, 1.85, 1.95, 2.1, 2.3][k], 0, .92); L = np.where(A > .05, L, .52); A = np.maximum(A, core)
        light[:, k * w:(k + 1) * w] = np.where(A > .02, L, .55); cover[:, k * w:(k + 1) * w] = A
    f = lambda v: cv2.resize(v, (size, size), interpolation=cv2.INTER_AREA); a = f(cover); l = f(light * np.maximum(cover, .02)) / np.maximum(f(np.maximum(cover, .02)), 1e-4); return np.clip(l, 0, 1), np.clip(a, 0, 1)
