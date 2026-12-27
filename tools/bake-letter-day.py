"""Bakes the pictures of Letter Day (assets/letter-day/): python3 -I tools/bake-letter-day.py TEXDIR PICTURES.png
TEXDIR holds four CC0 scans from Poly Haven at 1k (NAME_Diffuse.jpg, NAME_nor_gl.jpg, NAME_Rough.jpg):
wood_peeling_paint_weathered, green_metal_rust, rusty_metal_04, weathered_planks. PICTURES.png is the sheet of the
25 painted pictures (own drawings, 5 x 5 cells, see-through ground).
post-colour.webp  what a thing looks like; where there is paint it is a pale grey that takes the colour of the corner
post-relief.webp  red and green: the relief, blue: how much paint is left
signs-colour.webp / signs-relief.webp  the 25 enamel signs, blue: how much enamel is left"""
import sys, os
import numpy as np, cv2
tex, pics = sys.argv[1], sys.argv[2]
out = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'assets', 'letter-day')
rd = lambda n: cv2.imread(os.path.join(tex, n + '.jpg')).astype(np.float32) / 255
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
rng = np.random.default_rng(7)

def noise(h, w, cell, seed):
    r = np.random.default_rng(seed); g = r.random((h // cell + 3, w // cell + 3)).astype(np.float32)
    return cv2.resize(g, (w + 2 * cell, h + 2 * cell), interpolation=cv2.INTER_CUBIC)[:h, :w]

def paint_apart(c, mask, grey=.80):
    """paint -> an even pale grey with its own light and dark, bare places -> as they are"""
    lum = c @ np.array([.114, .587, .299], np.float32); mid = np.median(lum[mask > .6]); k = np.clip(lum / mid, .45, 1.5)
    p = np.repeat((grey * (.35 + .65 * k))[..., None], 3, 2); return np.clip(c * (1 - mask[..., None]) + p * mask[..., None], 0, 1)

wood, tin, rust, plank = [rd(n + '_Diffuse') for n in ('wood_peeling_paint_weathered', 'green_metal_rust', 'rusty_metal_04', 'weathered_planks')]
nw, nt, nr, npl = [rd(n + '_nor_gl') for n in ('wood_peeling_paint_weathered', 'green_metal_rust', 'rusty_metal_04', 'weathered_planks')]
mw = sm(-.03, .05, wood[..., 0] - wood[..., 2] + .04)                    # blue-grey paint against orange wood
mt = sm(-.01, .06, tin[..., 1] - tin[..., 2])                            # green paint against rust and scratches
sat = rust.max(2) - rust.min(2); mr = sm(.02, .16, .22 - sat) * sm(.18, .34, rust.mean(2))   # pale old paint against rust
wood_c = paint_apart(wood * np.array([1.0, 1.08, 1.12], np.float32), mw)
# the bare wood under the paint is silver after so many winters, not orange
bare = (1 - mw)[..., None]; g = wood_c.mean(2, keepdims=True); wood_c = wood_c * (1 - bare * .55) + (g * np.array([.80, .95, 1.06], np.float32) * 1.10) * bare * .55
tin_c = paint_apart(tin, mt, .82); rust_c = paint_apart(rust, mr, .78)
A = np.zeros((2048, 2048, 3), np.float32); R = np.zeros_like(A); R[..., 1] = R[..., 2] = .5   # bgr: b = paint, g = y, r = x

def put(x, y, w, h, col, nor, mask):
    f = lambda i: cv2.resize(i, (w, h), interpolation=cv2.INTER_AREA)
    A[y:y + h, x:x + w] = f(col); n = f(nor); R[y:y + h, x:x + w, 1] = n[..., 1]; R[y:y + h, x:x + w, 2] = n[..., 2]; R[y:y + h, x:x + w, 0] = f(mask)

none = np.zeros((1024, 1024), np.float32)
put(0, 0, 1024, 1024, wood_c, nw, mw)
put(1024, 0, 1024, 512, tin_c[:512], nt[:512], mt[:512])
put(1024, 512, 1024, 512, rust_c[60:572], nr[60:572], mr[60:572])
put(0, 1024, 1024, 1024, plank * 1.25, npl, none)
# bark, zinc, paper, red leather: four upright strips; bark comes from the winter feast's own scan
f = cv2.imread(os.path.join(os.path.dirname(out), 'wreath-road', 'feast-colour.webp')).astype(np.float32) / 255
fr = cv2.imread(os.path.join(os.path.dirname(out), 'wreath-road', 'feast-relief.webp')).astype(np.float32) / 255
put(1024, 1024, 256, 1024, f[:, 1024:1280], fr[:, 1024:1280], none)
z = noise(1024, 256, 40, 3) * .5 + noise(1024, 256, 9, 4) * .3 + noise(1024, 256, 3, 5) * .2; streak = cv2.GaussianBlur(rng.random((1024, 256)).astype(np.float32), (0, 0), sigmaX=.8, sigmaY=22); streak = (streak - streak.mean()) / streak.std()
zinc = np.clip(.50 + (z - .5) * .26 + streak * .018, 0, 1)[..., None] * np.array([1.03, 1.0, .965], np.float32)
flat = np.zeros((1024, 256, 3), np.float32) + np.array([1, .5, .5], np.float32)
put(1280, 1024, 256, 1024, zinc, flat, none)
fib = cv2.GaussianBlur(rng.random((1024, 256)).astype(np.float32), (0, 0), 1.1); fib = (fib - fib.mean()) / fib.std(); wash = noise(1024, 256, 70, 8)
paper = np.clip(np.array([.76, .87, .93], np.float32) * (1 + fib[..., None] * .012 - .07 * wash[..., None]), 0, 1); put(1536, 1024, 256, 1024, paper, flat, none)
lea = f[512:760, 520:760]; ln = fr[512:760, 520:760]; put(1792, 1024, 256, 1024, cv2.resize(np.vstack([lea, lea[::-1]] * 2), (256, 1024)), cv2.resize(np.vstack([ln, ln[::-1]] * 2), (256, 1024)), none)
save = lambda n, i, q: cv2.imwrite(os.path.join(out, n), np.clip(i * 255 + .5, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, q])
save('post-colour.webp', A, 86); save('post-relief.webp', R, 88)

# ---- the signs: white enamel on iron, a coloured ring, the picture, chips at the rim and round the two holes ----
S = 408; W = S * 5; art = cv2.imread(pics, cv2.IMREAD_UNCHANGED).astype(np.float32) / 255; art = cv2.resize(art, (W, W), interpolation=cv2.INTER_AREA)
RING = ['#35603b', '#1f5e78', '#7d2320', '#93302b', '#8a5a1d', '#7a5a1e', '#4d6a2a', '#33261a', '#7d2320', '#4d6a2a', '#2f5f94', '#35525f', '#7a3a17', '#2f6d3c', '#a34d17', '#1f5e78', '#6e4a14', '#5d2020', '#2f4f86', '#33406b', '#5b3d25', '#523618', '#3f77a8', '#4d6a2a', '#4a2f1c']
hexc = lambda h: np.array([int(h[i:i + 2], 16) / 255 for i in (5, 3, 1)], np.float32)
yy, xx = np.mgrid[0:S, 0:S].astype(np.float32); X, Y = (xx + .5) / S * 2 - 1, (yy + .5) / S * 2 - 1; rad = np.hypot(X, Y)
SC = np.zeros((W, W, 3), np.float32); SR = np.zeros_like(SC) + np.array([1, .5, .5], np.float32)
rustbig = cv2.resize(rust, (2048, 2048), interpolation=cv2.INTER_CUBIC)
for i in range(25):
    cx, cy = i % 5 * S, i // 5 * S; a = art[cy:cy + S, cx:cx + S]
    # smaller, in the middle of the plate
    k = .70; m = np.float32([[k, 0, S * (1 - k) / 2], [0, k, S * (1 - k) / 2]]); a = cv2.warpAffine(a, m, (S, S), flags=cv2.INTER_AREA)
    wob = noise(S, S, 6, 100 + i) - .5; body = .5 * noise(S, S, 60, 200 + i) + .5 * noise(S, S, 17, 300 + i)
    base = np.array([.80, .90, .935], np.float32) * (1 - .10 * body[..., None])
    ring = hexc(RING[i]); r2 = rad + wob * .010
    band = sm(.852, .862, r2) * (1 - sm(.925, .935, r2)); thin = sm(.800, .808, r2) * (1 - sm(.818, .826, r2))
    col = base * (1 - band[..., None]) + ring * band[..., None]; col = col * (1 - thin[..., None] * .85) + ring * thin[..., None] * .85
    # brush marks in the painted picture
    ang = (i * 37 % 180) / 180 * np.pi; br = cv2.GaussianBlur(np.random.default_rng(400 + i).random((S, S)).astype(np.float32), (0, 0), sigmaX=9, sigmaY=.9); rot = cv2.getRotationMatrix2D((S / 2, S / 2), np.degrees(ang), 1.5); br = cv2.warpAffine(br, rot, (S, S)); br = (br - br.mean()) / br.std()
    al = np.clip(a[..., 3], 0, 1); un = a[..., :3]
    # chips: at the rim, a few inside
    chip = .55 * noise(S, S, 22, 500 + i) + .45 * noise(S, S, 7, 600 + i); left = 1 - sm(.0, .035, chip - (1.13 - .56 * sm(.80, 1.0, rad) - .0)) ; left *= 1 - sm(.0, .03, chip - (.90 + .25 * sm(.0, .5, np.abs(rad - .55))))
    col = col * (1 - al[..., None]) + un * (1 + br[..., None] * .045) * al[..., None]
    col *= (1 - .10 * sm(.6, 1.0, Y * .5 + .5) * noise(S, S, 30, 700 + i))[..., None]
    x0, y0 = (i * 311) % 1600, (i * 173) % 1500; rs = rustbig[y0:y0 + S, x0:x0 + S] * np.array([.55, .62, .74], np.float32)
    halo = cv2.GaussianBlur(1 - left, (0, 0), 3.2); col = col * (1 - np.clip(halo * .55, 0, .5)[..., None] * (1 - np.array([.45, .62, .82], np.float32)))
    col = col * left[..., None] + rs * (1 - left[..., None])
    h = cv2.GaussianBlur(left, (0, 0), 1.0) * 1.7 + cv2.GaussianBlur(al, (0, 0), .8) * .35 + br * .05 * al; gx = cv2.Sobel(h, cv2.CV_32F, 1, 0, ksize=3) / 4; gy = cv2.Sobel(h, cv2.CV_32F, 0, 1, ksize=3) / 4
    n = np.dstack([-gx * 1.5, gy * 1.5, np.ones_like(gx)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
    SC[cy:cy + S, cx:cx + S] = col; SR[cy:cy + S, cx:cx + S, 2] = n[..., 0] * .5 + .5; SR[cy:cy + S, cx:cx + S, 1] = n[..., 1] * .5 + .5; SR[cy:cy + S, cx:cx + S, 0] = left
save('signs-colour.webp', SC, 86); save('signs-relief.webp', SR, 82)
print({n: os.path.getsize(os.path.join(out, n)) // 1024 for n in sorted(os.listdir(out))})
