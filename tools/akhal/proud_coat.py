"""The two coats of the proud horse, painted on the horse itself: Friesian black and pearl grey. Of the Akhal-Teke's
picture only the fine grain of the hair is used, never its colour; everything else is drawn here from the shape."""
import numpy as np, cv2, scipy.sparse as sp
from horse import laplace
from hair import unit, ease
from pack import OUT, webp
from paint import texels, LUM

to_srgb = lambda x: np.where(x <= .0031308, x * 12.92, 1.055 * np.maximum(x, 1e-9) ** (1 / 2.4) - .055)
# linear light: coat, thin parts of the coat, bare skin of muzzle and lids, horn of the hoof, inside of the ear
COATS = dict(black=dict(coat=(.0108, .0104, .0106), thin=(.0150, .0138, .0134), skin=(.0170, .0158, .0154), rim=(.050, .043, .040), horn=(.0300, .0275, .0255), ear=(.0140, .0130, .0128), hair=(.0070, .0069, .0074), grain=.55, dapple=0.),
             white=dict(coat=(.545, .520, .480), thin=(.300, .283, .262), skin=(.088, .080, .077), rim=(.060, .053, .050), horn=(.235, .200, .165), ear=(.430, .385, .350), hair=(.66, .63, .585), grain=.42, dapple=.12))


def noise(P, size, seed):
    """soft spots of about `size` metres, in space, so that no seam shows"""
    r = np.random.default_rng(seed); g = r.uniform(-1, 1, (64, 64, 64)).astype(np.float32); q = P / size + 32.37; i = np.floor(q).astype(int); f = q - i; f = f * f * (3 - 2 * f); o = np.zeros(len(P), np.float32)
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1): o += g[(i[:, 0] + a) % 64, (i[:, 1] + b) % 64, (i[:, 2] + c) % 64] * np.where(a, f[:, 0], 1 - f[:, 0]) * np.where(b, f[:, 1], 1 - f[:, 1]) * np.where(c, f[:, 2], 1 - f[:, 2])
    return o


def spots(P, size, seed):
    """dapples: light islands in a darker net, 1 = in the net"""
    from scipy.spatial import cKDTree
    r = np.random.default_rng(seed); lo, hi = P.min(0) - size, P.max(0) + size; n = np.ceil((hi - lo) / size).astype(int); g = np.stack(np.meshgrid(*[np.arange(k) for k in n], indexing='ij'), -1).reshape(-1, 3); c = lo + (g + r.uniform(.12, .88, g.shape)) * size; d, _ = cKDTree(c).query(P, 2); return 1 - ease((d[:, 1] - d[:, 0]) / size / .80)


def fields(p):
    """what every point of the skin is: how much muzzle, lid, horn, joint ... all from the shape and the bones"""
    P, s = p.R, p.share; o = {n: p.o[p.index[n]] for n in p.names}; n = len(P); L, A = laplace(p.T, n); D = sp.diags(np.ones(n)) - L; blur = lambda a, k: a if k == 0 else blur(.5 * a + .5 * (D @ a), k - 1)
    nose = (o['DEF-nostril_dilator.L'] + o['DEF-nostril_dilator.R'] + o['DEF-lip_upper.C'] + o['DEF-lip_lower.C']) / 4; head = p.headshare; d = np.linalg.norm(P - nose, axis=1); muzzle = head * (1 - ease((d - .062) / .115)); lid = np.zeros(n); halo = np.zeros(n); rim = np.zeros(n)
    for q in 'LR': e = np.linalg.norm(P - o['DEF-eye.' + q], axis=1); lid = np.maximum(lid, 1 - ease((e - .030) / .030)); halo = np.maximum(halo, 1 - ease((e - .036) / .060)); rim = np.maximum(rim, 1 - ease((e - .0385) / .006))
    horn = np.zeros(n)
    for f in ('fore', 'hind'):
        for q in 'LR':
            c = o[f'DEF-{f}_hoof.{q}']; near = (np.abs(P[:, 0] - c[0]) < .12) & (np.abs(P[:, 2] - c[2]) < .20) & (P[:, 1] < .16); toe = P[near, 2].max(); heel = P[near, 2].min(); line = np.interp(P[:, 2], [heel, toe], [.040, .098]); horn = np.where(near, np.maximum(horn, 1 - ease((P[:, 1] - line + .004) / .008)), horn)
    joint = np.exp(-((P[:, 1] - .47) / .09) ** 2) + .8 * np.exp(-((P[:, 1] - .16) / .08) ** 2); joint = np.where(P[:, 2] < 0, np.exp(-((P[:, 1] - .56) / .10) ** 2) + .8 * np.exp(-((P[:, 1] - .16) / .08) ** 2), joint) * np.clip(p.low * 1.4, 0, 1); inner = s('ear_') * np.clip((p.n @ np.array([0, .1, 1.])) * 1.4 - .1, 0, 1); croup = np.exp(-((P[:, 2] + .42) / .30) ** 2 - ((P[:, 1] - 1.28) / .22) ** 2) + .7 * np.exp(-((P[:, 2] - .66) / .20) ** 2 - ((P[:, 1] - 1.15) / .20) ** 2) + .35 * np.exp(-((P[:, 2] - .1) / .3) ** 2 - ((P[:, 1] - 1.05) / .15) ** 2)
    # the bed of mane and tail has the colour of the hair, so nothing shines through a parting
    top = p.crest.tree.query(P[:, 1:])[0] if hasattr(p, 'crest') else np.full(n, 9.); bed = (1 - ease((np.hypot(top, P[:, 0]) - .035) / .03)) * (1 - head * ease((P[:, 2] - .98) / .05)); bed = np.maximum(bed, ease((s('tail') - p.dock) / .35)); hollow = np.clip(blur(((D @ P - P) * p.n).sum(1), 4) / .0010, -1, 1); bridge = head * ease((p.n @ p.ahead_of_head() + .1) / .8) * (1 - ease((np.abs(P[:, 0]) - .035) / .05)); return dict(head=head, halo=halo * head, rim=rim * head, bridge=blur(bridge, 6), muzzle=blur(muzzle, 2), lid=blur(lid, 1), horn=horn, joint=np.clip(joint, 0, 1), ear=blur(inner, 2), croup=np.clip(croup, 0, 1) * (1 - head), bed=blur(bed, 1), hollow=hollow, hole=blur(ease((1.02 - p.hole) / .42) * p.mouth_skin + 0., 0) if hasattr(p, 'hole') else np.zeros(n), lips=blur(np.clip(p.lipline, 0, 1), 1), inside=p.inside, ear_edge=blur(s('ear_02', 'ear_03') * 1., 2) * ease((P[:, 1] - (o['DEF-ear_03.L'][1])) / .03 + .5), under=ease((1.02 - P[:, 1]) / .2) * (1 - np.clip(p.low * 1.3, 0, 1)))


def grains(p, on, size, f, power):
    """only the fine grain of the hair of the maker's picture, never its colour; none of it on the new muzzle"""
    src = cv2.imdecode(np.frombuffer(p.g.image(0), np.uint8), cv2.IMREAD_COLOR)[..., ::-1].astype(np.float32) / 255; w = on.astype(np.float32); lum = (src @ LUM.astype(np.float32)) + .02; low = cv2.GaussianBlur(lum * w, (0, 0), 3.2) / (cv2.GaussianBlur(w, (0, 0), 3.2) + 1e-4); g = np.clip(lum / np.maximum(low, .02), .6, 1.5)[on]; return g ** (power * (1 - .85 * np.clip(f['muzzle'] * 1.6, 0, 1)))


def fill(im, on, rest):
    """the colour goes a little past every edge of the picture's pieces, so that no other colour bleeds in"""
    w = on.astype(np.float32); im = im.copy()
    for _ in range(12): ww = cv2.blur(w, (3, 3)); ff = cv2.blur(im * w[..., None], (3, 3)); new = (w == 0) & (ww > 0); im[new] = ff[new] / ww[new][:, None]; w[new] = 1
    im[w == 0] = np.array(rest); return im


def spread(c, on, size, rest): im = np.zeros((size, size, 3), np.float32); im[on] = to_srgb(np.clip(c, 0, 1)); return (np.clip(fill(im, on, to_srgb(np.array(rest))), 0, 1) * 255 + .5).astype(np.uint8)


def paint(p, name, size=2048, out=None):
    k = COATS[name]; b = p.parts['AkhalBody']; t, bary = texels(b['T'], b['uv'][b['T']], size); on = t >= 0; V = p.inv[b['T']][t[on]]; B = bary[on]; take = lambda a: np.einsum('nj,nj...->n...', B, a[V]); F = fields(p); f = {n: take(a) for n, a in F.items()}; X = take(p.R)
    grain = grains(p, on, size, f, k['grain'])
    c = np.tile(np.array(k['coat']), (len(X), 1)); mix = lambda a, col, m: a * (1 - m[:, None]) + np.array(col) * m[:, None]; cloud = noise(X, .16, 3) * .6 + noise(X, .055, 5) * .4
    if name == 'white':
        c = mix(c, k['thin'], .55 * f['joint'] * (.8 + .4 * cloud)); c = mix(c, k['thin'], np.clip(.24 * f['under'] + .16 * np.clip(-f['hollow'], 0, 1), 0, 1)); c = mix(c, k['thin'], k['dapple'] * 5 * f['croup'] * spots(X + .016 * np.stack([noise(X, .035, 21), noise(X, .035, 22), noise(X, .035, 23)], 1), .052, 9) * (.7 + .5 * cloud)); c = mix(c, k['thin'], .55 * f['bed'])
        edge = np.clip(f['muzzle'] * 1.25 + .22 * noise(X, .016, 8) * (f['muzzle'] > .05) * (f['muzzle'] < .85), 0, 1); c = mix(c, k['skin'], ease(edge) * .92); c = mix(c, k['thin'], np.clip(.42 * f['bridge'] * (.8 + .5 * cloud) + .50 * f['halo'] + .14 * f['head'], 0, .8)); c = mix(c, k['skin'], .60 * f['lid']); c = mix(c, k['rim'], .85 * f['rim'])
    else:
        c = c * (1 + .16 * cloud)[:, None]; c = mix(c, k['thin'], np.clip(.50 * f['joint'] * 0 + .55 * f['under'] + .30 * f['croup'] * np.clip(cloud + .3, 0, 1), 0, 1)); c = mix(c, k['skin'], .85 * f['muzzle']); c = mix(c, k['skin'], .5 * f['lid']); c = mix(c, k['rim'], .8 * f['rim']); c = mix(c, k['hair'], f['bed'])
    c = mix(c, k['ear'], .7 * f['ear']); c = c * grain[:, None]; ring = 1 + .045 * np.sin(X[:, 1] * 2 * np.pi / .0085 + 5 * noise(X, .05, 4)) + .10 * noise(X * [1, .15, 1], .010, 6); c = c * (1 - f['horn'][:, None]) + np.array(k['horn']) * (ring * (.8 + .25 * ease(X[:, 1] / .07)))[:, None] * f['horn'][:, None]; c = mix(c, np.array(k['skin']) * .30, .7 * f['lips']); c = mix(c, (.0058, .0046, .0044), .97 * f['hole'])
    im = spread(c, on, size, k['coat']); path = (out or OUT) / f'proud-{name}.webp'; path.write_bytes(webp(im, 88 if name == 'white' else 90)); print(path, round(path.stat().st_size / 1e6, 2), 'MB'); return im
