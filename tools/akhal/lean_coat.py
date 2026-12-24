"""The coats of the Akhal-Teke, painted on the horse himself like those of the proud one (proud_coat.py): pale gold with a
cream mane, and a warm dark bay with black points. Every colour is a soft change over the shape: no painted shadow, no line."""
import numpy as np, cv2
from hair import unit, ease
from pack import OUT, webp
from paint import texels
from proud_coat import fields, grains, noise, spots, spread, to_srgb

# linear light: coat, where it lies in the sun, where it is deeper, bare skin, edge of the lids, horn, inside of the ear, hair, legs
COATS = dict(gold=dict(coat=(.600, .372, .150), light=(.740, .535, .285), deep=(.455, .250, .080), skin=(.300, .188, .118), rim=(.085, .046, .027), horn=(.270, .200, .135), ear=(.560, .390, .215), hair=(.760, .610, .390), legs=(.640, .420, .175), points=0., grain=.50),
             bay=dict(coat=(.122, .0470, .0205), light=(.205, .093, .043), deep=(.058, .0218, .0112), skin=(.030, .023, .021), rim=(.026, .017, .013), horn=(.060, .050, .043), ear=(.130, .055, .026), hair=(.0125, .0100, .0092), legs=(.0088, .0072, .0068), points=1., grain=.50))


def paint(p, name, size=2048, out=None):
    k = COATS[name]; b = p.parts['AkhalBody']; t, bary = texels(b['T'], b['uv'][b['T']], size); on = t >= 0; V = p.inv[b['T']][t[on]]; B = bary[on]; take = lambda a: np.einsum('nj,nj...->n...', B, a[V]); F = fields(p); f = {n: take(a) for n, a in F.items()}; X = take(p.R); low = take(np.clip(p.low * 1.3, 0, 1)); N = take(p.n); grain = grains(p, on, size, f, k['grain']); c = np.tile(np.array(k['coat']), (len(X), 1)); mix = lambda a, col, m: a * (1 - m[:, None]) + np.array(col) * m[:, None]; cloud = noise(X, .17, 3) * .6 + noise(X, .06, 5) * .4; body = (1 - f['head']) * (1 - low)
    c = mix(c, k['deep'], np.clip(.42 * body * ease((N[:, 1] - .15) / .7) * (.8 + .4 * cloud) + .20 * np.clip(-f['hollow'], 0, 1) + .22 * f['croup'] * np.clip(.4 + cloud, 0, 1), 0, .75)); c = mix(c, k['light'], np.clip(.72 * f['under'] + .20 * np.clip(f['hollow'], 0, 1) * body + .16 * np.clip(cloud, 0, 1), 0, .85))
    c = mix(c, k['light'], .10 * f['croup'] * (1 - spots(X + .016 * np.stack([noise(X, .035, 21), noise(X, .035, 22), noise(X, .035, 23)], 1), .055, 9)))
    edge = np.where(X[:, 2] < 0, .66, .60) + .035 * noise(X, .05, 12) + .02 * noise(X, .012, 13); leg = ease((edge + .13 - X[:, 1]) / .26) * np.clip(low * 1.2, 0, 1); c = mix(c, k['legs'], leg * (.96 if k['points'] else .65)); c = mix(c, k['deep'], (0. if k['points'] else .22) * f['joint'] * low)
    if k['points']: c = mix(c, k['hair'], .8 * ease((f['ear_edge'] - .2) / .6))
    m = f['muzzle']; m = np.clip(ease(m * 1.15) if k['points'] else m ** 1.5, 0, 1) * (1 + .10 * noise(X, .014, 8)); c = mix(c, k['skin'], np.clip(m * (.86 if k['points'] else .78), 0, 1)); c = mix(c, k['deep'], .10 * f['bridge'] * (1 - m)); c = mix(c, k['skin'], .52 * f['lid']); c = mix(c, k['rim'], .85 * f['rim']); c = mix(c, k['hair'], f['bed'] * .92); c = mix(c, k['ear'], .8 * f['ear']); c = c * grain[:, None]
    ring = 1 + .045 * np.sin(X[:, 1] * 2 * np.pi / .0085 + 5 * noise(X, .05, 4)) + .10 * noise(X * [1, .15, 1], .010, 6); c = c * (1 - f['horn'][:, None]) + np.array(k['horn']) * (ring * (.8 + .25 * ease(X[:, 1] / .07)))[:, None] * f['horn'][:, None]; c = mix(c, np.array(k['skin']) * .32, .75 * f['lips']); c = mix(c, (.0060, .0042, .0038), .97 * f['hole'])
    im = spread(c, on, size, k['coat']); path = (out or OUT) / f'akhal-{name}.webp'; path.write_bytes(webp(im, 88)); print(path, round(path.stat().st_size / 1e6, 3), 'MB'); return im


def gloss(p, size=512):
    """how smooth (G) and how much like metal (B): the hair of the coat shines, bare skin and horn do not"""
    b = p.parts['AkhalBody']; t, bary = texels(b['T'], b['uv'][b['T']], size); on = t >= 0; V = p.inv[b['T']][t[on]]; F = fields(p); take = lambda a: np.einsum('nj,nj->n', bary[on], a[V]); dry = np.clip(np.maximum.reduce([take(F[q]) for q in ('muzzle', 'horn', 'hole', 'lid', 'ear')]) * 1.1, 0, 1); X = take(p.R[:, 1]); soft = .10 * noise(np.einsum('nj,nji->ni', bary[on], p.R[V]), .09, 31)
    from proud_coat import fill
    im = np.zeros((size, size, 3), np.float32); im[on] = np.stack([np.ones(len(dry)), np.clip(.62 + soft + .26 * dry, 0, 1), np.clip(.95 * (1 - dry), 0, 1)], 1); return (np.clip(fill(im, on, (1, .62, .9)), 0, 1) * 255 + .5).astype(np.uint8)
