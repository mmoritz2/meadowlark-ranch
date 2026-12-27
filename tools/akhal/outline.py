"""The outline of a heavy horse, of a cob, of a pony: a body whose proportions differ too much from the Akhal-Teke's for shares of his own.

An outline is a list of places seen from the side in hundredths of the height at the withers, (ahead of the withers, above the ground), measured on
photographs of standing horses of those breeds. `BASE` has the same places on the Akhal-Teke, in metres of his file. `Traced` bends the plane so that
one comes to lie on the other, softly in between; skin, eyes, lashes, tongue, bones and the root of the tail go through it together like through
breed.BreedMap. Seen from the side both legs of a pair are one: the left one is laid on the right one, bent, and put back.

A breed names its outline by shares, `outline=dict(draft=.7, light=.3)`, and may move places of it by `trace=dict(belly=-2, ...)`."""
import numpy as np
from scipy.interpolate import RBFInterpolator
import proud_shape as ps
from horse import normals

unit, ease = ps.unit, ps.ease
rows = lambda *q: np.array(q, float)

# ---- the Akhal-Teke. Legs by height only: where their edges are is looked up on him.
HIND_Y = [0, .04, .075, .11, .165, .25, .35, .43, .50, .58, .65, .72, .80, .87]
FORE_Y = [0, .04, .075, .11, .165, .25, .35, .43, .50, .57, .65, .74, .82, .90]
BACK_Y = [.95, 1.02, 1.10, 1.20, 1.30, 1.36]                                          # of the buttocks
BASE = dict(                                                                          # (ahead, height)
    stifle=rows((-.37, .93), (-.29, 1.0)),
    chest=rows((.93, .95), (.96, 1.0), (.965, 1.10), (.97, 1.20), (.985, 1.30), (1.0, 1.40), (1.02, 1.50), (1.05, 1.60), (1.063, 1.70)),
    crest=rows((.47, 1.54), (.53, 1.566), (.605, 1.606), (.69, 1.70), (.77, 1.80), (.86, 1.935), (.94, 2.015), (1.0, 2.044)),
    top=rows((.35, 1.48), (.20, 1.447), (.05, 1.465), (-.10, 1.49), (-.25, 1.51), (-.38, 1.52), (-.50, 1.50), (-.60, 1.47), (-.66, 1.44)),
    belly=rows((.45, .862), (.30, .856), (.15, .862), (0, .885), (-.10, .92), (-.20, .962)))

# ---- outlines: legs as (height, back edge, front edge), everything else as (ahead, height)
KIND = dict(
    draft=dict(
        hind=rows((0, -72.5, -58.5), (3.4, -73, -59), (6, -74, -61), (8.5, -76, -65), (12, -78, -67), (18, -77.6, -69), (24.5, -77.6, -68.6), (30, -78.2, -66.4), (34.5, -78.6, -64), (39.5, -78.2, -61), (44, -75.6, -58), (48.5, -74, -54.6), (53.5, -73.6, -51), (57.5, -74.2, -48.6)),
        back=rows((-75.2, 61), (-76.8, 66), (-78, 71), (-78.6, 78), (-77.6, 85), (-76, 89)),
        stifle=rows((-46.6, 57.8), (-42, 60)),
        fore=rows((0, 16.2, 30.2), (3.4, 16.8, 29.4), (6, 17, 26.8), (8.5, 15.2, 23.6), (11.8, 13, 21.8), (17, 13.6, 20.6), (23, 13.4, 20.7), (27.5, 12.8, 21.9), (31.5, 12.2, 22.9), (36, 11.8, 23.4), (41.5, 10.7, 24.8), (47.5, 9.6, 26.9), (53, 8.8, 29), (58, 8.6, 31)),
        chest=rows((33.5, 62), (35.8, 66), (37.2, 73), (37.8, 80), (38.4, 87), (39.4, 93), (40.6, 98.5), (42.4, 104), (44.6, 108.8)),
        crest=rows((0, 100), (4.6, 103.8), (10, 110), (16, 117), (22.2, 122.8), (31, 128.2), (39, 131), (44.6, 131.6)),
        top=rows((-7.5, 99), (-16.5, 97.9), (-25.5, 98.7), (-34, 100.6), (-43, 102.6), (-51, 103.3), (-60, 101.8), (-67.6, 98), (-72.6, 93.4)),
        belly=rows((6, 54), (-3, 53), (-13, 52.4), (-22, 52.8), (-29, 54.2), (-35.6, 56.4))),
    light=dict(
        hind=rows((0, -72.5, -61), (3.2, -73, -61.4), (5.6, -73.6, -63.2), (8.2, -75, -66.4), (11.6, -76.6, -68), (17.5, -76, -69.6), (24, -76, -69.4), (29.5, -76.8, -67.6), (34, -77.4, -65.6), (39, -77.2, -63.2), (43.5, -74.4, -60.4), (48, -72.2, -57), (53, -71.4, -52.6), (57, -72, -49)),
        back=rows((-73.4, 60.5), (-75, 65.5), (-76.4, 71), (-77.2, 78), (-76.6, 85), (-75, 89.4)),
        stifle=rows((-46.6, 57.6), (-41.4, 60)),
        fore=rows((0, 16, 27.4), (3.2, 16.6, 27), (5.6, 16.4, 24.8), (8.2, 14.6, 21.8), (11.4, 12.8, 20.2), (16.6, 13.6, 19), (22.6, 13.4, 19), (27.2, 12.9, 20), (31.2, 12.5, 20.8), (35.6, 12.3, 21), (41, 11.4, 22), (47, 10.4, 23.6), (52.4, 9.6, 26), (57.5, 9.4, 28.4)),
        chest=rows((30.5, 62), (33, 66), (34.4, 73), (35, 80), (35.6, 87), (37, 93.4), (39, 99.5), (41.6, 105), (43.8, 109.8)),
        crest=rows((0, 100), (5, 103), (10.6, 108.8), (17, 115.8), (23.2, 121.8), (32, 128.2), (40, 131.6), (45.4, 132.6)),
        top=rows((-7.5, 98.4), (-16.5, 95.8), (-25.5, 95.6), (-34, 97.2), (-43, 99.6), (-51, 100.8), (-59.6, 99.8), (-66.6, 96.8), (-71.2, 93.4)),
        belly=rows((6, 53), (-3, 51.6), (-13, 51), (-22, 51.6), (-29, 53.4), (-35.4, 55.8))),
    shetland=dict(
        hind=rows((0, -72.4, -59.6), (3, -72.8, -60), (5.4, -73.6, -62), (7.6, -75.6, -65.4), (10.6, -77.6, -67.2), (14.6, -77.6, -68.6), (19, -77.8, -68.2), (23, -78.4, -66.6), (26.6, -78.8, -64.6), (31, -78.4, -61.8), (35.6, -77, -59.2), (40.4, -76.6, -56.4), (46, -77, -53), (51, -78, -50.4)),
        back=rows((-79, 55.5), (-80, 61.5), (-80.6, 68), (-80.6, 76), (-79.2, 84), (-77.4, 88.4)),
        stifle=rows((-49, 51.8), (-45, 53.8)),
        fore=rows((0, 11.6, 24), (3, 12, 23.4), (5.4, 12, 21.4), (7.6, 10.2, 18.8), (10.4, 8.4, 17.4), (14, 8.8, 16.2), (18, 8.6, 16.2), (21.6, 8, 17.2), (24.8, 7.4, 18), (28.6, 7, 18.4), (33, 6, 19.8), (38.4, 5, 22), (44, 4.2, 25), (49.4, 4, 28)),
        chest=rows((29.6, 47.5), (33, 52.5), (35.4, 60.5), (36.8, 68), (38, 75.4), (39.4, 82.4), (41, 89), (43, 95), (45.4, 100.4)),
        crest=rows((0, 100), (4.8, 103.6), (10, 108.6), (16, 114.8), (22.2, 120.4), (31, 126), (39, 129), (44.6, 129.8)),
        top=rows((-7.5, 99), (-16.5, 98), (-25.6, 98.8), (-34.6, 100.8), (-44, 102.7), (-52, 103.4), (-61, 102.2), (-69, 98.6), (-74, 93.8)),
        belly=rows((4.6, 42.4), (-4, 40.8), (-13, 40), (-22.4, 40.6), (-30.4, 42.6), (-38, 46))))
HEAD = [(1.06, 2.047), (1.063, 1.705), (1.14, 1.96), (1.12, 1.70), (1.22, 1.88), (1.22, 1.62), (1.36, 1.72), (1.40, 1.54)]     # places of the skull, which only turns and grows


def edges(P, ys, own, back=True, front=True):
    """(back, front) edge of what is `own` at these heights"""
    out = []
    for y in ys:
        q = P[own & (np.abs(P[:, 1] - max(y, .008)) < .014), 2]; out.append((q.min(), q.max()))
    return np.array(out)


class Traced:
    """goes where BreedMap goes; metres of the finished horse who is 1.60 m high"""
    size = 1.

    def __init__(self, b, P, low, head, tail, skull):
        """P: the Akhal-Teke's skin; `head`: BreedMap.head, which knows how the skull is made; `skull`: length of his head"""
        self.b = b; self.skullmap = head; body = (tail < .05) & (head_share(P) < .5); L = lambda s, f: ((P[:, 0] > 0) == (s > 0)) & ((P[:, 2] > 0) == f) & body
        self.ys = np.linspace(0, .84, 43); self.off = {}
        for f, top in ((True, .84), (False, .82)):
            c = [edges(P, self.ys[self.ys <= top], L(s, f) & (low > .45)).mean(1) for s in (1, -1)]; d = c[0] - c[1]; k = np.ones(5) / 5; d = np.convolve(np.pad(d, 2, 'edge'), k, 'valid'); self.off[f] = np.r_[d, np.full(len(self.ys) - len(d), d[-1])]
        A, B = [], []; t = self.target = mixed(b)
        for name, ys, f in (('hind', HIND_Y, False), ('fore', FORE_Y, True)):
            own = L(-1, f) & ((P[:, 2] < -.30) if not f else (P[:, 2] > .40)) & (P[:, 0] < -.05); e = edges(P, ys, own & ((low > .3) | (P[:, 1] > .80))); q = t[name]; self.__dict__[name] = (np.array(ys), e, q)
            if f: e[-1, 1] = .705; e[-2, 1] = .685
            A += [(z, y) for k in (0, 1) for z, y in zip(e[:, k], ys)]; B += [(z, y) for k in (1, 2) for z, y in zip(q[:, k], q[:, 0])]
        e = edges(P, BACK_Y, L(-1, False) & (P[:, 0] < -.03) & (P[:, 2] < -.5)); A += list(zip(e[:, 0], BACK_Y)); B += [tuple(v) for v in t['back']]
        for name in ('stifle', 'chest', 'crest', 'top', 'belly'): A += [tuple(v) for v in BASE[name]]; B += [tuple(v) for v in t[name]]
        A, B = np.array(A), np.array(B) * .016; h = np.array(HEAD); g = head(np.c_[np.zeros(len(h)), h[:, 1], h[:, 0]])[:, [2, 1]]; self.A = np.vstack([A, h]); self.B = np.vstack([B, g])
        self.f = RBFInterpolator(self.A, self.B - self.A * 1.04, kernel='thin_plate_spline', smoothing=2e-5)

    def flat(self, q): return q * 1.04 + self.f(q)
    def along(self, z): z = np.atleast_1d(np.asarray(z, float)); y = np.interp(z, BASE['top'][::-1, 0], BASE['top'][::-1, 1]); return self.flat(np.stack([z, y - .10], 1))[:, 0]
    def head(self, P): return self.skullmap(P)

    def haunch(self, P):
        """the left hind leg stands behind the right one with thigh, stifle and the fold of the flank too, the left foreleg before it with the elbow"""
        x, y, z = P.T; return ease(x / .07) * np.maximum(ease((-.13 - z) / .17) * ease((1.36 - y) / .34), .8 * ease((z - .42) / .10) * ease((1.02 - y) / .14))

    def width(self, z):
        b = self.b; from breed import soft; return 1.04 * soft(np.asarray(z, float), [-.62, -.36, -.08, .12, .40, .66, .95], [b['rump'], .5 * (b['rump'] + b['barrel']), b['barrel'], b['barrel'], .5 * (b['barrel'] + b['chest']), b['chest'], b['chest']])

    def points(self, P, low, leg, skull=None):
        b = self.b; P = np.asarray(P, float); x, y, z = P.T; fore = z > 0; left = x > 0; d = np.where(fore, np.interp(y, self.ys, self.off[True]), np.interp(y, self.ys, self.off[False])) * left * np.maximum(low, self.haunch(P)); q = self.flat(np.stack([z - d, y - .028 * left * np.exp(-((z + .37) / .11) ** 2 - ((y - 1.0) / .11) ** 2)], 1)); q[:, 0] += d      # his left flank begins a little higher than the right one
        # across: the trunk by its width, a leg about its own middle by how much thicker it has become
        k = self.width(z); ks = 1.04 + (k - 1.04) * b.get('stand', .8); g = np.ones(len(P))
        for name, f in (('fore', True), ('hind', False)):
            ys, e, t = self.__dict__[name]; r = (t[:, 2] - t[:, 1]) * .016 / (e[:, 1] - e[:, 0]); g = np.where(fore == f, np.interp(y, ys, 1.04 + (r - 1.04) * b.get('across', .8)), g)
        g = g * (1 + b.get('broad', 1.) * np.where(fore, np.interp(y, [0, .07, .12, .25, .40, .50, .70, .90], [.16, .14, .06, .08, .06, .06, .22, .25]), np.interp(y, [0, .07, .12, .25, .45, .58, .72, .90], [.16, .14, .06, .10, .06, .10, .34, .42])))
        xl = leg[:, 0] * ks + (x - leg[:, 0]) * g; s, v = ps.Shape().stations(np.stack([z, y], 1)); on = (s >= 0) & (s <= 1)
        neck = 1.04 * np.interp(s, [0, .25, .6, 1], [b['chest'], .5 * (b['chest'] + b['neck_wide']), b['neck_wide'], b['head'] * b['head_wide'] / 1.04]); neck = neck * (1 + b['crest'] * np.exp(-((v - .10) / .16) ** 2) * ease((s - .1) / .2) * ease((1 - s) / .2)); w = np.where(on, ease(s / .10), 0.)
        out = np.stack([(x * k * (1 - w) + x * neck * w) * (1 - low) + xl * low, q[:, 1], q[:, 0]], 1); h = np.where(s > 1, 1., ease((s - .72) / .28)) * (s >= 0); h = h if skull is None else np.maximum(h, skull); H = self.head(P); return out * (1 - h)[:, None] + H * h[:, None], s


    def even(self, R, P, share):
        """the neck of the horse this all began with is some centimetres thicker on the right, under his mane; here both sides are the same"""
        from scipy.ndimage import gaussian_filter
        s, v = ps.Shape().stations(np.stack([P[:, 2], P[:, 1]], 1)); on = (s >= 0) & (s <= 1) & (share > .6); a, h = np.linspace(0, 1, 26), np.linspace(np.percentile(v[on], .5), np.percentile(v[on], 99.5), 15); i, j = np.clip(np.round(s * 25).astype(int), 0, 25), np.clip(np.round((v - h[0]) / (h[1] - h[0])).astype(int), 0, 14)
        lo, hi = np.full((26, 15), np.inf), np.full((26, 15), -np.inf); np.minimum.at(lo, (i[on], j[on]), R[on, 0]); np.maximum.at(hi, (i[on], j[on]), R[on, 0]); good = (lo < -.004) & (hi > .004); mid = np.where(good, (np.where(good, lo, 0) + np.where(good, hi, 0)) / 2, 0); w = gaussian_filter(good.astype(float), (1.6, 1.8)); mid = gaussian_filter(mid, (1.6, 1.8)) / np.maximum(w, 1e-3)
        from scipy.interpolate import RegularGridInterpolator
        f = RegularGridInterpolator((a, h), mid, bounds_error=False, fill_value=None); d = f(np.stack([np.clip(s, 0, 1), np.clip(v, h[0], h[-1])], 1)); R = R.copy(); fade = share * ease(s / .16) * ease((1 - s) / .16) * (s > 0) * (s < 1); R[:, 0] -= d * fade
        # and the ridge itself runs down the middle
        from scipy.ndimage import gaussian_filter1d
        line, top = np.zeros(26), np.zeros(26)
        for k in range(26): m = np.flatnonzero(on & (np.abs(s * 25 - k) < 1.)); m = m[np.argsort(-R[m, 1])[:8]] if k < 22 else m[np.argsort(-v[m])[:8]]; line[k], top[k] = R[m, 0].mean(), v[m].max()
        line = gaussian_filter1d(line, 1.5); R[:, 0] -= np.interp(s, a, line) * fade * np.exp(-((np.interp(s, a, gaussian_filter1d(top, 1.5)) - v).clip(0) / .06) ** 2); return R

    def filled(self, R, P, body, much=.85):
        """a lean horse is hollow between ribs and haunch; a heavy one is not: there the side is carried over from one to the other"""
        from scipy.ndimage import gaussian_filter, grey_closing, grey_dilation
        x, y, z = P.T; a, h = np.arange(-.72, .62, .02), np.arange(.84, 1.52, .02); w = np.zeros((len(a), len(h))); on = body > .5; i, j = np.clip(np.round((z - a[0]) / .02).astype(int), 0, len(a) - 1), np.clip(np.round((y - h[0]) / .02).astype(int), 0, len(h) - 1); inside = on & (z > a[0]) & (z < a[-1]) & (y > h[0]) & (y < h[-1])
        np.maximum.at(w, (i[inside], j[inside]), np.abs(R[inside, 0])); w = np.where(w > 0, w, grey_dilation(w, 3)); w = gaussian_filter(w, 1.); full = np.maximum(gaussian_filter(grey_closing(np.pad(w, ((0, 0), (0, 0)), mode='edge'), (27, 1)), (2.2, 1.2)), w); room = (full - w) * np.interp(a, [-.60, -.46, -.14, .10], [0, 1, 1, 0])[:, None] * np.interp(h, [.92, 1.02, 1.36, 1.46], [0, 1, 1, 0])[None]
        push = much * room[i, j] * inside * np.clip(np.abs(R[:, 0]) / np.maximum(w[i, j], .05), 0, 1); R = R.copy(); R[:, 0] += np.sign(R[:, 0]) * push; return R

    def flesh(self, R, P, T, keep, body):
        """what lies under the skin of a heavy horse: soft where a leg leaves the trunk, the two halves of the croup, breast, forearm and thigh; `wool` = metres of coat"""
        b = self.b; x, y, z = P.T; bump = lambda v, c, r: np.exp(-((v - c) / r) ** 2); fore = np.maximum(bump(z, .66, .17) * bump(y, .885, .085), .9 * bump(z, .86, .12) * bump(y, .93, .075)); fold = bump(z, -.34, .11) * bump(y, .95, .09)
        R = ps.smooth(R, T, keep * np.clip(1.15 * fore + .75 * fold, 0, .95), .050); R = ps.smooth(R, T, keep * np.clip(1.0 * fore + .3 * fold, 0, .9), .030); crease = bump(z, -.33, .13) * ease((y - .85) / .12) * ease((1.50 - y) / .12); R = ps.smooth(R, T, keep * body * .85 * crease, .055); hips = bump(z, -.34, .20) * ease((y - 1.30) / .08) * ease((np.abs(x) - .05) / .07); R = ps.smooth(R, T, keep * body * .9 * hips, .070); leg = 1 - body; R = ps.smooth(R, T, keep * leg * b.get('leg_round', .30) * ease((y - .10) / .05), .026); R = self.filled(R, P, body); R = ps.smooth(R, T, keep * body * .6 * np.clip(crease * 1.3, 0, 1), .040); n = normals(R, T); side = ease((np.abs(x) - .02) / .05)
        groove = b.get('split', 0.) * bump(x, 0, .030) * ease((y - 1.36) / .06) * np.interp(z, [-.66, -.58, -.40, -.22, -.12], [.4, 1, 1, .5, 0]); half = b.get('split', 0.) * .75 * bump(np.abs(x), .105, .060) * ease((y - 1.30) / .1) * bump(z, -.42, .20)
        breast = b.get('muscle', 0.) * (.020 * bump(np.abs(x), .095, .055) * bump(y, 1.06, .10) * ease((z - .86) / .05) - .012 * bump(x, 0, .022) * bump(y, 1.05, .12) * ease((z - .88) / .05)); arm = b.get('muscle', 0.) * .010 * bump(z, .60, .13) * bump(y, 1.04, .09) * side; thigh = b.get('muscle', 0.) * (.012 * bump(z, -.52, .12) * bump(y, 1.02, .13) + .008 * bump(z, -.64, .07) * bump(y, 1.12, .16)) * side
        wool = b.get('wool', 0.) * (body * (.75 + .6 * ease((1.05 - y) / .15)) + .35 * (1 - body)) * keep; R = R + n * ((half + breast + arm + thigh) * body + wool)[:, None]; R[:, 1] -= groove * body; return R


def head_share(P): return ((P[:, 2] > .98) & (P[:, 1] > 1.55)).astype(float)


def mixed(b):
    """the outline of a breed: shares of the kinds, then its own changes (names of places, or 'legs' = everything below the trunk)"""
    w = b['outline']; n = sum(w.values()); t = {k: sum(KIND[j][k] * v for j, v in w.items()) / n for k in KIND['draft']}
    for name, d in b.get('trace', {}).items():
        d = np.asarray(d, float)
        if name in ('hind_thick', 'fore_thick'):                                     # share by which a leg is thicker
            q = t[name[:4]]; mid = (q[:, 1] + q[:, 2]) / 2; q[:, 1:] = mid[:, None] + (q[:, 1:] - mid[:, None]) * (d if d.ndim == 0 else d[:, None])
        else: t[name] = t[name] + d                                                  # (ahead, height) for all its places, or one for each
    return t
