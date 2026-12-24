#!/usr/bin/env python3
"""Bakes the two pictures the winter feast is painted with (colour and relief).

Sources are pictures the game already ships and credits: the fir bough (own), and the CC0
bark, planks, linen and snow surfaces from Poly Haven. The hay, the frosted glass and the
iron are drawn here. Run:  python3 -I tools/bake-wreath-road-atlas.py REPO OUT_DIR
"""
import sys, math, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT, OUT = sys.argv[1], sys.argv[2]
T = ROOT + '/assets/textures/'
W, H = 2048, 1024
rng = random.Random(1224)
nrng = np.random.default_rng(1224)
col = Image.new('RGBA', (W, H), (128, 128, 128, 255))
nor = Image.new('RGB', (W, H), (128, 128, 255))

def load(p, mode='RGB'):
    return Image.open(T + p).convert(mode)

def grade(im, sat=1.0, gain=(1, 1, 1), gamma=1.0):
    a = np.asarray(im.convert('RGB')).astype(np.float32) / 255
    g = a.mean(axis=2, keepdims=True)
    a = np.clip((g + (a - g) * sat) * np.array(gain, np.float32), 0, 1) ** gamma
    return Image.fromarray((a * 255).astype(np.uint8))

def normal_from_height(h, k=2.0):
    gy, gx = np.gradient(h.astype(np.float32))
    n = np.dstack([-gx * k, gy * k, np.ones_like(h, np.float32)])
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    return Image.fromarray(((n * .5 + .5) * 255).astype(np.uint8))

def fractal(w, h, octaves=6, seed=0):
    r = np.random.default_rng(seed); out = np.zeros((h, w), np.float32); amp = 1; tot = 0
    for o in range(octaves):
        n = 2 ** (o + 2)
        g = Image.fromarray((r.random((n, n)) * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC)
        out += np.asarray(g).astype(np.float32) / 255 * amp; tot += amp; amp *= .55
    return out / tot

# A: fir bough, 512
fir = Image.open(T + 'realism/foliage_needle_rgba.png').convert('RGBA').resize((512, 512), Image.LANCZOS)
a = np.asarray(fir).astype(np.float32)
rgb = a[..., :3] / 255
g = rgb.mean(axis=2, keepdims=True)
rgb = np.clip((g + (rgb - g) * .92) * np.array([.86, .98, .90], np.float32), 0, 1)
fir = Image.fromarray(np.dstack([rgb * 255, a[..., 3:]]).astype(np.uint8), 'RGBA')
col.paste(fir, (0, 0))
lum = np.asarray(fir.convert('L')).astype(np.float32) * (a[..., 3] / 255)
nor.paste(normal_from_height(np.asarray(Image.fromarray(lum.astype(np.uint8)).filter(ImageFilter.GaussianBlur(1))) / 255 * 6, .55), (0, 0))

STRAW = [(196, 164, 98), (178, 144, 82), (212, 184, 122), (158, 126, 70), (188, 170, 112), (150, 140, 84), (222, 200, 146), (136, 106, 58)]
def straw_picture(size, count, spread, alpha, length, width, seed, base):
    """Stalks laid over each other, each with a light side, a shaded side and a node or two."""
    S = 2; r = random.Random(seed); n = size * S
    im = Image.new('RGBA', (n, n), base); hgt = Image.new('L', (n, n), 0); d = ImageDraw.Draw(im); dh = ImageDraw.Draw(hgt)
    for i in range(count):
        q = i / count; x = r.uniform(-.1, 1.1) * n; y = r.uniform(-.1, 1.1) * n
        if alpha: x = n * (.5 + r.gauss(0, .17)); y = n * (.52 + r.gauss(0, .12))
        ang = r.gauss(0, spread); L = r.uniform(*length) * n; w = r.uniform(*width) * S
        bend = r.gauss(0, .16); c = r.choice(STRAW); k = .46 + .54 * q; k *= r.uniform(.86, 1.12)
        pts = []
        for s in range(9):
            t = s / 8 - .5; aa = ang + bend * t
            pts.append((x + math.cos(aa) * L * t, y + math.sin(aa) * L * t))
        if alpha and any(not (n * .03 < px < n * .97 and n * .03 < py < n * .97) for px, py in pts): continue
        cc = tuple(int(min(255, v * k)) for v in c)
        dark = tuple(int(v * .62) for v in cc); lite = tuple(int(min(255, v * 1.16 + 8)) for v in cc)
        nx, ny = -math.sin(ang), math.cos(ang)
        d.line([(px + nx * w * .45, py + ny * w * .45) for px, py in pts], fill=dark + (255,), width=max(1, int(w)), joint='curve')
        d.line(pts, fill=cc + (255,), width=max(1, int(w)), joint='curve')
        d.line([(px - nx * w * .22, py - ny * w * .22) for px, py in pts], fill=lite + (255,), width=max(1, int(w * .35)), joint='curve')
        dh.line(pts, fill=int(60 + 190 * q), width=max(1, int(w)), joint='curve')
        if r.random() < .3:
            m = pts[r.randint(2, 6)]; d.line([(m[0] - nx * w * .5, m[1] - ny * w * .5), (m[0] + nx * w * .5, m[1] + ny * w * .5)], fill=dark + (255,), width=S)
    im = im.resize((size, size), Image.LANCZOS); hgt = hgt.resize((size, size), Image.LANCZOS)
    return im, normal_from_height(np.asarray(hgt.filter(ImageFilter.GaussianBlur(.7))) / 255 * 6, .5)

# B: packed hay, 512. E: a loose wisp with clear edges, 512
hay, hn = straw_picture(512, 5200, .55, False, (.10, .34), (1.6, 3.4), 7, (74, 56, 30, 255)); col.paste(hay, (512, 0)); nor.paste(hn, (512, 0))
wisp, wn = straw_picture(512, 190, .34, True, (.28, .72), (1.7, 3.3), 9, (176, 146, 86, 0)); col.paste(wisp, (0, 512)); nor.paste(wn, (0, 512))

# C: bark for the posts, 256 x 1024 (mirrored round the post). D: boards for the sledge
bark = load('landmarks/bark_brown_02_diff.webp').crop((560, 0, 816, 1024)); col.paste(grade(bark, .62, (1.02, 1.0, .98)), (1024, 0))
nor.paste(load('landmarks/bark_brown_02_nor_gl.webp').crop((560, 0, 816, 1024)), (1024, 0))
pl = load('builder/weathered_brown_planks_diff.webp'); k = pl.size[0] / 400
plank = pl.crop((0, int(110 * k), pl.size[0], int(143 * k))).rotate(90, expand=True).resize((256, 1024), Image.LANCZOS)
pn = load('builder/weathered_brown_planks_nor_gl.webp'); kn = pn.size[0] / 400
pnorm = np.asarray(pn.crop((0, int(110 * kn), pn.size[0], int(143 * kn))).rotate(90, expand=True).resize((256, 1024), Image.LANCZOS)).astype(np.float32)
pnorm = np.dstack([255 - pnorm[..., 1], pnorm[..., 0], pnorm[..., 2]]).astype(np.uint8)
col.paste(grade(plank, .7, (1.14, 1.1, 1.05)), (1280, 0)); nor.paste(Image.fromarray(pnorm), (1280, 0))

# F: woven ribbon with a stitched selvedge, 256
lin = np.asarray(load('builder/rough_linen_diff.webp').resize((1024, 1024), Image.LANCZOS).crop((0, 0, 512, 512)).resize((256, 256), Image.LANCZOS).convert('L')).astype(np.float32)
lin = (lin - lin.mean()) / 255 * 1.6 + 1
rib = np.array([132, 22, 26], np.float32)[None, None, :] * lin[..., None]
for y0 in (14, 242):
    for x in range(256):
        if x % 16 < 10: rib[y0 - 2:y0 + 2, x] = np.array([206, 186, 146]) * lin[y0, x]
rib[0:6] *= .7; rib[-6:] *= .7
col.paste(Image.fromarray(np.clip(rib, 0, 255).astype(np.uint8)), (512, 512))
nor.paste(load('builder/rough_linen_nor_gl.webp').resize((1024, 1024), Image.LANCZOS).crop((0, 0, 512, 512)).resize((256, 256), Image.LANCZOS), (512, 512))

# G: snow, 256: cold white, fine grain
sn = fractal(256, 256, 7, 3); s8 = 222 + (sn - .5) * 46 + nrng.normal(0, 3.5, (256, 256))
col.paste(Image.fromarray(np.clip(np.dstack([s8 * .965, s8 * .985, s8 * 1.02]), 0, 255).astype(np.uint8)), (768, 512))
nor.paste(normal_from_height(sn * 26 + nrng.normal(0, .35, (256, 256)), .35), (768, 512))

# H: forged iron and tarnished tin, 256
ir = fractal(256, 256, 7, 5); scr = fractal(256, 256, 7, 6)
iron = 92 + (ir - .5) * 80 + np.clip((scr - .56) * 5, 0, 1) * 20
col.paste(Image.fromarray(np.clip(np.dstack([iron * 1.03, iron, iron * .95]), 0, 255).astype(np.uint8)), (512, 768))
nor.paste(normal_from_height(ir * 14, .3), (512, 768))

# I: plain, for berries, cones and flame, 256
pln = 244 + (fractal(256, 256, 6, 8) - .5) * 20
col.paste(Image.fromarray(np.dstack([pln] * 3).clip(0, 255).astype(np.uint8)), (768, 768))

# J: a lantern pane, 512: warm in the middle, frost flowers creeping in from the corners
yy, xx = np.mgrid[0:512, 0:512] / 511.0
edge = np.maximum(np.abs(xx - .5), np.abs(yy - .5)) * 2; corner = np.hypot(xx - .5, yy - .5) * 1.42
frost = np.clip((corner + (fractal(512, 512, 7, 11) - .5) * .9 - .62) * 2.6, 0, 1)
fim = Image.new('L', (1024, 1024), 0); fd = ImageDraw.Draw(fim)
def fern(x, y, ang, L, depth):
    x2, y2 = x + math.cos(ang) * L, y + math.sin(ang) * L
    fd.line((x, y, x2, y2), fill=120 + 40 * depth, width=1 + depth)
    if depth <= 0 or L < 5: return
    for s in range(1, 7):
        t = s / 7; px, py = x + (x2 - x) * t, y + (y2 - y) * t
        for sg in (-1, 1): fern(px, py, ang + sg * .95, L * .36 * (1 - t * .55), depth - 1)
for i in range(46):
    cx, cy = rng.choice([(0, 0), (1023, 0), (0, 1023), (1023, 1023)]); 
    if i > 24: cx, cy = (rng.uniform(0, 1023), rng.choice([0, 1023])) if i % 2 else (rng.choice([0, 1023]), rng.uniform(0, 1023))
    fern(cx, cy, math.atan2(512 - cy, 512 - cx) + rng.gauss(0, .5), rng.uniform(90, 250), 2)
fr = np.asarray(fim.resize((512, 512), Image.LANCZOS)).astype(np.float32) / 255
al = np.clip(.10 + frost * .46 + fr * (.25 + .55 * frost), 0, .92)
pane = np.dstack([np.full_like(al, 236), np.full_like(al, 243), np.full_like(al, 250), al * 255])
col.paste(Image.fromarray(pane.astype(np.uint8), 'RGBA'), (1536, 0)); nor.paste(normal_from_height((frost * 3 + fr * 2), .5), (1536, 0))

# K: strap leather, 512 x 256; L: rope, 512 x 256
le = grade(load('builder/brown_leather_diff.webp').resize((1024, 1024), Image.LANCZOS).crop((0, 0, 512, 256)), .75, (.62, .56, .52)); 
la = np.asarray(le).astype(np.float32)
for x in range(512):
    if x % 14 < 9: la[18:22, x] = la[234:238, x] = (168, 142, 100)
col.paste(Image.fromarray(la.astype(np.uint8)), (1536, 512)); nor.paste(load('builder/brown_leather_nor_gl.webp').resize((1024, 1024), Image.LANCZOS).crop((0, 0, 512, 256)), (1536, 512))
ph = (np.mgrid[0:256, 0:512][1] / 512 * 12 + np.mgrid[0:256, 0:512][0] / 256 * 2) % 1
rh = np.sin(ph * math.pi) ** .6; rc = (.45 + .55 * rh + nrng.normal(0, .05, rh.shape))[..., None] * np.array([186, 156, 104], np.float32)
col.paste(Image.fromarray(np.clip(rc, 0, 255).astype(np.uint8)), (1536, 768)); nor.paste(normal_from_height(rh * 7, .4), (1536, 768))

col.save(OUT + '/feast-colour.png'); nor.save(OUT + '/feast-relief.png')
