"""Paints the butterfly wings: the veins are laid as a butterfly has them, and every mark sits in its own field between two veins."""
import sys, numpy as np
from scipy import ndimage as ND
from scipy.spatial import cKDTree
from PIL import Image
sys.path.insert(0, __file__.rsplit('/', 1)[0] if '/' in __file__ else '.')
from shape import W, edge
PX = 910                                    # pixels a metre while painting; half of it is kept
rng = np.random.default_rng(7)
# which control point is the tip of the front edge, and which the corner behind
CORNER = {'monarch': ((4, 9), (3, 7)), 'swallowtail': ((4, 9), (3, 11)), 'peacock': ((4, 10), (3, 9)), 'morpho': ((4, 9), (3, 7)), 'luna': ((4, 9), (3, 15))}
hexc = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float) / 255
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def noise(shape, cell, seed=0):
    r = np.random.default_rng(seed); g = r.random((int(shape[0] / cell) + 4, int(shape[1] / cell) + 4)); z = ND.zoom(g, cell, order=3); return np.clip(z[:shape[0], :shape[1]], 0, 1)
def bez(a, b, c, d, n=60):
    t = np.linspace(0, 1, n)[:, None]; return (1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t * t * c + t ** 3 * d
class Wing:
    def __init__(w, name, part):
        w.name, w.part = name, part; o = w.o = edge(name, part, 1600); m = .03
        w.x0, w.x1, w.y0, w.y1 = o[:, 0].min() - m, o[:, 0].max() + m, o[:, 1].min() - m, o[:, 1].max() + m
        w.nx, w.ny = int((w.x1 - w.x0) * PX), int((w.y1 - w.y0) * PX); X, Y = np.meshgrid(np.arange(w.nx), np.arange(w.ny)); w.X, w.Y = w.x0 + (X + .5) / PX, w.y1 - (Y + .5) / PX
        from PIL import ImageDraw
        im = Image.new('L', (w.nx, w.ny)); ImageDraw.Draw(im).polygon([((x - w.x0) * PX, (w.y1 - y) * PX) for x, y in o], fill=255); w.inside = np.asarray(im) > 0
        P = np.stack([w.X, w.Y], -1).reshape(-1, 2); d, i = cKDTree(o).query(P, workers=4); w.d = np.where(w.inside, d.reshape(w.X.shape), -d.reshape(w.X.shape)); w.s = i.reshape(w.X.shape) / (len(o) - 1.); w.P = P
        c = np.array(W[name][part], float); at = lambda k: int(np.argmin(((o - c[k]) ** 2).sum(1))) / (len(o) - 1.); w.tip, w.back = (at(k) for k in CORNER[name][part == 'hind']); w.veins()
    def on(w, s): return w.o[int(round(np.clip(s, 0, 1) * (len(w.o) - 1)))]
    def veins(w):
        fore = w.part == 'fore'; root = np.array([.03, .02 if fore else -.03]); T, B = w.tip, w.back; L = np.linalg.norm(w.on((T + B) / 2) - root)
        mid = (w.on(T + (B - T) * .42) - root) / L; side = np.array([-mid[1], mid[0]]); r = .50 if fore else .46
        top, bot = root + mid * L * r + side * L * (.115 if fore else .14), root + mid * L * (r - .05) - side * L * (.085 if fore else .13); w.lines = []
        add = lambda p, wide: w.lines.append((p, wide))
        hi = bez(root, root + (top - root) * .4 + side * .06 * L, top - mid * .12 * L, top); lo = bez(root, root + (bot - root) * .4 - side * .05 * L, bot - mid * .12 * L, bot)
        add(hi, 1.2); add(lo, 1.2); cross = bez(top, top + mid * .05 * L - side * .05 * L, bot + mid * .06 * L + side * .05 * L, bot); add(cross, .8); ends = []
        def branch(start, s, wide=.9, bow=.25):
            e = w.on(s); v = e - start; l = np.linalg.norm(v); add(bez(start, start + (v * .35 + mid * l * bow * .35), e - v * .3 + mid * 0, e), wide); ends.append(s)
        if fore:
            for f, k in ((.52, .74), (.68, .85), (.84, .94)): branch(hi[int(59 * f)], T * k, .8, .5)
            for k in (0, 1, 2): branch(cross[int(59 * k / 2)] if k else top, T + (B - T) * (.04 + .19 * k), .9)
            for f, k in ((1, .57), (.80, .76), (.55, .92)): branch(lo[int(59 * f)], T + (B - T) * k, .9, .1)
            branch(root + (bot - root) * .1 - side * .01, B + (1 - B) * .10, .9, -.15)
        else:
            branch(root + side * .02, T * .93, .9, .5)
            for f, k in ((.75, .03), (1, .18)): branch(hi[int(59 * f)], T + (B - T) * k, .9, .3)
            for f, k in ((.5, .34), (1, .50)): branch(cross[int(59 * f)], T + (B - T) * k, .9)
            for f, k in ((.85, .67), (.6, .84)): branch(lo[int(59 * f)], T + (B - T) * k, .9, 0)
            branch(root - side * .02, B + (1 - B) * .02, .9, -.1); branch(root - side * .04, B + (1 - B) * .45, .7, -.2)
        w.ends = np.sort(np.array([0.] + ends + [1.])); pts = np.vstack([p for p, _ in w.lines]); wide = np.concatenate([np.full(len(p), k) * np.linspace(1.25, .7, len(p)) for p, k in w.lines])
        fine = np.vstack([np.stack([np.interp(np.linspace(0, len(p) - 1, 500), np.arange(len(p)), p[:, j]) for j in (0, 1)], 1) for p, _ in w.lines]); fw = np.concatenate([np.interp(np.linspace(0, 1, 500), [0, 1], [1.25 * k, .7 * k]) for _, k in w.lines])
        dd, ii = cKDTree(fine).query(w.P, workers=4); w.v = dd.reshape(w.X.shape); w.vw = fw[ii].reshape(w.X.shape)
        k = np.clip(np.searchsorted(w.ends, w.s, side='right') - 1, 0, len(w.ends) - 2); w.k = k; w.c = (w.s - w.ends[k]) / (w.ends[k + 1] - w.ends[k]); w.long = w.ends[k + 1] - w.ends[k]; w.total = np.linalg.norm(np.diff(w.o, axis=0), axis=1).sum()
        w.wcell = w.long * w.total; lab, n = ND.label(w.inside & (w.v > .008)); w.lab = lab
        w.R = np.hypot(w.X - root[0], w.Y - root[1]); w.root = root; w.n1, w.n2, w.n3 = noise(w.X.shape, 70, 1), noise(w.X.shape, 16, 2), noise(w.X.shape, 5, 3)
        w.margin = sm(T - .10, T + .02, w.s) * (1 - sm(B - .01, B + .06, w.s))          # 1 along the outer edge
        w.dm = w.d / np.maximum(w.margin, .02); w.seen = sm(.45, .60, w.margin)            # a border runs out narrow, it does not fade
    def spot(w, at, r, soft=.004):
        """A round mark `r` metres wide about a point, its edge a little ragged as painted by scales."""
        return 1 - sm(r - soft, r + soft, np.hypot(w.X - at[0], w.Y - at[1]) + (w.n3 - .5) * .010 + (w.n2 - .5) * .012)
    def row(w, deep, tall, broad, twin=0, soft=.004):
        """A mark in every field, `deep` metres from the edge; `twin` puts two side by side."""
        c = w.c if not twin else (w.c * 2) % 1; wc = w.wcell / (2 if twin else 1); u = (c - .5) * wc; v = w.d - deep; b = np.minimum(broad, wc * .36)
        q = np.hypot(u / np.maximum(b, 1e-4), v / tall) * np.minimum(b, tall); return (1 - sm(np.minimum(b, tall) - soft, np.minimum(b, tall) + soft, q + (w.n3 - .5) * .006)) * w.seen
def over(c, col, a): return c * (1 - a[..., None]) + (hexc(col) if isinstance(col, str) else col) * a[..., None]
def scales(w, c, much=.10):
    g = 1 + much * (w.n1 - .5) * 1.2 + much * (w.n3 - .5) + much * .8 * (np.random.default_rng(5).random(w.X.shape) - .5); return c * g[..., None]
def eye(w, c, at, rings, squash=1, turn=0):
    dx, dy = w.X - at[0], w.Y - at[1]; a, b = np.cos(turn), np.sin(turn); r = np.hypot(dx * a + dy * b, (-dx * b + dy * a) * squash) + (w.n2 - .5) * .016 + (w.n3 - .5) * .010
    for rad, col in rings: c = over(c, col, 1 - sm(rad - .006, rad + .006, r))
    return c
def monarch(w):
    fore = w.part == 'fore'; c = np.broadcast_to(hexc('#d8691a'), w.X.shape + (3,)).copy(); c = over(c, '#f0962f', sm(.35, 1.3, w.R) * .75 * (.6 + .8 * w.n1)); c = over(c, '#b84a10', (1 - sm(.1, .7, w.R)) * .7)
    vein = 1 - sm(.0085 * w.vw, .0085 * w.vw + .0045, w.v - .006 * sm(.10, .02, w.d)); shade = np.exp(-(w.v / .035) ** 2) * .28; c = over(c, '#7d2d08', shade)
    black = np.maximum(vein, (1 - sm(.105 if fore else .098, .125 if fore else .115, w.dm + (w.n2 - .5) * .02 - .012 * np.cos((w.c - .5) * 6.283)))); black = np.maximum(black, 1 - sm(.026, .036, w.d))
    if fore:
        a = w.on(w.tip); ax = (w.X - a[0]) * .80 + (w.Y - a[1]) * .60; apex = sm(-.66, -.60, ax + (w.n2 - .5) * .05 - .05 * np.cos((w.c - .5) * 6.283)); black = np.maximum(black, apex)
        costa = 1 - sm(.045, .060, np.where(w.s < w.tip, w.d, 9)); black = np.maximum(black, costa)
        warm = np.zeros_like(black)
        for u, v, r, q in ((1.30, .60, .070, 1.9), (1.46, .52, .085, 1.7), (1.56, .40, .080, 1.5), (1.60, .27, .062, 1.3)):
            dx, dy = w.X - u, w.Y - v; warm = np.maximum(warm, 1 - sm(r - .012, r + .012, np.hypot((dx * .93 + dy * .36) / q, -dx * .36 + dy * .93) * 1.25 + (w.n2 - .5) * .03))
        warm *= 1 - vein; c = over(c, '#17100d', black); c = over(c, '#efa24a', warm)
        for u, v, r in ((1.70, .665, .027), (1.80, .56, .030), (1.775, .425, .026), (1.55, .715, .022)): c = over(c, '#f6efe0', w.spot((u, v), r))
    else: c = over(c, '#17100d', black)
    for deep, r in ((.036, .0135), (.076, .0165)): c = over(c, '#f8f2e6', w.row(deep, r, r * 1.15, 1))
    return scales(w, c), dict()
def swallowtail(w):
    fore = w.part == 'fore'; c = np.broadcast_to(hexc('#f3d65c'), w.X.shape + (3,)).copy(); c = over(c, '#fbe98f', sm(.4, 1.4, w.R) * .7); vein = 1 - sm(.0075 * w.vw, .0075 * w.vw + .0045, w.v); ink = '#16120f'
    if fore:
        band = 1 - sm(.235, .255, w.dm + (w.n2 - .5) * .02 + .022 * np.cos((w.c - .5) * 6.283)); root = 1 - sm(.55, .70, w.R + (w.n1 - .5) * .10 + .05 * np.sin(w.Y * 9)); black = np.maximum.reduce([vein, band, root, 1 - sm(.040, .055, np.where(w.s < w.tip, w.d, 9))])
        for u, v, a, b in ((.96, .44, .075, .13), (1.24, .55, .060, .13)): dx, dy = w.X - u, w.Y - v; black = np.maximum(black, 1 - sm(.92, 1.08, np.hypot((dx * .92 + dy * .39) / a, (-dx * .39 + dy * .92) / b) + (w.n2 - .5) * .2))
        dust = band * (1 - sm(.12, .25, np.abs(w.d - .175) * 2)); c = over(c, ink, black); c = over(c, '#c9a63a', dust * .42 * w.n3); c = over(c, '#d9b844', root * .30 * sm(.35, .8, w.n3)); c = over(c, '#f8dc66', w.row(.070, .036, .060)); c = over(c, '#f8dc66', w.row(.020, .010, .05) * .8)
    else:
        band = 1 - sm(.30, .33, w.dm + (w.n2 - .5) * .02 + .035 * np.cos((w.c - .5) * 6.283)); tail = sm(-1.36, -1.46, w.Y) * sm(1.0, 1.12, w.X); inner = 1 - sm(.05, .13, np.where(w.s > w.back, w.d, 9) + (w.n2 - .5) * .05); black = np.maximum.reduce([vein, band, tail, inner])
        c = over(c, ink, black); blue = band * np.exp(-((w.d - .20) / .050) ** 2) * (1 - sm(.24, .46, np.abs(w.c - .5))) * w.margin * (1 - tail); c = over(c, '#3f7fd6', blue * (.72 + .4 * w.n3)); c = over(c, '#f8dc66', w.row(.066, .034, .062) * (1 - tail)); c = over(c, '#f8dc66', (1 - sm(.018, .026, w.d)) * tail * .9)
        c = eye(w, c, (.79, -1.255), ((.118, ink), (.098, '#4a86d8'), (.076, '#c8361c'), (.052, '#e8602c')), 1.1)
    return scales(w, c), dict()
def peacock(w):
    fore = w.part == 'fore'; c = np.broadcast_to(hexc('#a63419'), w.X.shape + (3,)).copy(); c = over(c, '#c54d22', sm(.4, 1.2, w.R) * (.4 + .8 * w.n1)); c = over(c, '#5b1f12', (1 - sm(.15, .75, w.R)) * .75); vein = 1 - sm(.0055 * w.vw, .0055 * w.vw + .005, w.v); c = over(c, '#5a1a0e', vein * .75)
    rim = 1 - sm(.115, .150, w.dm + (w.n2 - .5) * .035); c = over(c, '#3a2a22', rim * .92); c = over(c, '#8d7a63', (1 - sm(.030, .042, w.dm)) * .8); c = over(c, '#241812', (1 - sm(.010, .016, w.d)))
    if fore:
        costa = 1 - sm(.050, .075, np.where(w.s < w.tip, w.d, 9)); c = over(c, '#241812', costa)
        for u, v, a, b in ((.88, .53, .085, .15), (1.24, .63, .085, .13)):
            dx, dy = w.X - u, w.Y - v; q = np.hypot((dx * .92 + dy * .39) / a, (-dx * .39 + dy * .92) / b) + (w.n2 - .5) * .2; c = over(c, '#1b1210', 1 - sm(.9, 1.1, q))
        for u, v in ((1.06, .60), (1.37, .72)): c = over(c, '#f1d489', w.spot((u, v), .050, .010))
        c = eye(w, c, (1.60, .47), ((.235, '#efcf7e'), (.200, '#1c1414'), (.165, '#7a2a1c'), (.120, '#41306a'), (.085, '#6f7fd0')), 1.05, .5)
        for u, v, r in ((1.565, .60, .022), (1.665, .565, .020), (1.72, .47, .019), (1.70, .37, .017), (1.52, .515, .016)): c = over(c, '#eef1ff', w.spot((u, v), r))
        for u, v in ((1.36, .02), (1.22, -.12)): c = over(c, '#e9d9c0', w.spot((u, v), .021))
    else:
        c = eye(w, c, (1.12, -.62), ((.262, '#d9c39a'), (.222, '#191318'), (.150, '#2f3f94'), (.108, '#5f86e0'), (.055, '#a9c6f6')), 1.05, .2); q = np.hypot(w.X - 1.20, w.Y + .62); c = over(c, '#191318', (1 - sm(.045, .062, np.abs(w.X - 1.12 + (w.Y + .62) * .3) + (w.n2 - .5) * .02)) * (1 - sm(.12, .16, np.hypot(w.X - 1.12, w.Y + .62))) * .85)
    return scales(w, c), dict()
def morpho(w):
    fore = w.part == 'fore'; c = np.broadcast_to(hexc('#1466d6'), w.X.shape + (3,)).copy(); c = over(c, '#2f9cf4', sm(.3, 1.1, w.R) * (1 - sm(1.2, 1.9, w.R)) * (.5 + .7 * w.n1)); c = over(c, '#0b3a94', (1 - sm(.1, .6, w.R)) * .8); vein = 1 - sm(.0045 * w.vw, .0045 * w.vw + .005, w.v); c = over(c, '#0a2f86', vein * .7)
    rim = 1 - sm(.150, .215, w.dm + (w.n2 - .5) * .03 + .02 * np.cos((w.c - .5) * 6.283))
    if fore: a = w.on(w.tip); rim = np.maximum(rim, sm(-.46, -.30, (w.X - a[0]) * .80 + (w.Y - a[1]) * .60 + (w.n2 - .5) * .05)); rim = np.maximum(rim, 1 - sm(.040, .062, np.where(w.s < w.tip, w.d, 9)))
    c = over(c, '#0a0d18', rim); shine = 1 - rim
    for deep, r in ((.044, .016), (.112, .022)): c = over(c, '#eaf4ff', w.row(deep, r, r * 1.1))
    if fore:
        for u, v, r in ((1.70, .74, .030), (1.86, .62, .026), (1.52, .76, .020)): c = over(c, '#f4f9ff', w.spot((u, v), r))
    return scales(w, c, .07), dict(shine=shine)
def luna(w):
    fore = w.part == 'fore'; c = np.broadcast_to(hexc('#a9d99a'), w.X.shape + (3,)).copy(); c = over(c, '#cdeeb9', sm(.3, 1.2, w.R) * (.5 + .6 * w.n1)); c = over(c, '#f3f6e4', (1 - sm(.12, .55, w.R)) * .8); vein = 1 - sm(.006 * w.vw, .006 * w.vw + .006, w.v); c = over(c, '#8bbd80', vein * .55)
    c = over(c, '#e8d98a', (1 - sm(.020, .034, w.d)) * .8)
    if fore:
        c = over(c, '#7a2f55', 1 - sm(.034, .046, np.where(w.s < w.tip + .02, w.d, 9))); c = over(c, '#c98fae', (1 - sm(.050, .070, np.where(w.s < w.tip + .02, w.d, 9))) * .5 * sm(.030, .046, w.d)); at = (1.16, .36); k = 1.
    else:
        at = (.86, -.66); k = 1.12; tail = sm(-1.35, -2.0, w.Y); c = over(c, '#e6e39a', tail * .45); c = over(c, '#d48fb0', tail * (1 - sm(.03, .06, w.d)) * .55)
    band = np.exp(-((w.d - .16) / .022) ** 2) * w.margin * (.6 + .5 * w.n2); c = over(c, '#86b97e', band * .6)
    c = eye(w, c, at, ((.118 * k, '#2c1a24'), (.104 * k, '#e9cf6a'), (.078 * k, '#b5527e'), (.056 * k, '#f3e9ef'), (.032 * k, '#5a6f8a')), 1.25, .5)
    return scales(w, c, .06), dict()
KINDS = dict(monarch=monarch, swallowtail=swallowtail, peacock=peacock, morpho=morpho, luna=luna)
if __name__ == '__main__':                  # python3 paint.py OUTDIR [kinds]: a look at the open wings
    for name in sys.argv[2:] or KINDS:
        both = []
        for part in ('fore', 'hind'):
            w = Wing(name, part); c, more = KINDS[name](w); a = sm(-.004, .002, w.d); both.append((w, np.dstack([np.clip(c, 0, 1), a])))
        wide = max(b[0].nx for b in both); high = int((both[0][0].y1 - both[1][0].y0) * PX); page = Image.new('RGB', (wide * 2 + 60, high + 40), (214, 220, 214)); x0 = wide + 30; top = both[0][0].y1
        for w, im in both[::-1]:
            pic = Image.fromarray((im * 255).astype('uint8'), 'RGBA'); y = 20 + int((top - w.y1) * PX); page.paste(pic, (x0 + int(w.x0 * PX), y), pic); mir = pic.transpose(0); page.paste(mir, (x0 - int(w.x0 * PX) - w.nx, y), mir)
        page.thumbnail((1100, 1100)); page.save(f'{sys.argv[1]}/look-{name}.png')
