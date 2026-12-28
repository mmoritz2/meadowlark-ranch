"""Bakes the pictures of the ride days (assets/ride-days/): python3 -I tools/bake-ride-days.py TEXDIR
TEXDIR holds two CC0 scans from ambientCG at 1k: Paper005 and Wicker010A (Color, NormalGL).
parcels-colour.webp  wrapping paper, basket weave, planks, twine, quilt, stripes, wax, labels, straw
parcels-relief.webp  red and green: the relief, blue: how rough"""
import sys, os
import numpy as np, cv2
tex = sys.argv[1]; root = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); out = os.path.join(root, 'assets', 'ride-days')
rd = lambda p: cv2.imread(p).astype(np.float32) / 255
N = 1024; A = np.zeros((N, N, 3), np.float32); R = np.zeros_like(A); R[..., 1] = R[..., 2] = .5; R[..., 0] = .9
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
hexc = lambda h: np.array([int(h[i:i + 2], 16) / 255 for i in (5, 3, 1)], np.float32)
def noise(h, w, cell, seed):
    g = np.random.default_rng(seed).random((h // cell + 3, w // cell + 3)).astype(np.float32); return cv2.resize(g, (w + 2 * cell, h + 2 * cell), interpolation=cv2.INTER_CUBIC)[:h, :w]
def relief(height, k):
    """a height picture (0..1) -> x and y of its surface, green up"""
    height = np.ascontiguousarray(height, np.float32)
    gx = cv2.Sobel(height, cv2.CV_32F, 1, 0, ksize=3, scale=.125) * k; gy = cv2.Sobel(height, cv2.CV_32F, 0, 1, ksize=3, scale=.125) * k
    n = np.dstack([-gx, gy, np.ones_like(gx)]); n /= np.linalg.norm(n, axis=2, keepdims=True); return n[..., 0] * .5 + .5, n[..., 1] * .5 + .5
def put(x, y, col, nx=None, ny=None, rough=.9):
    h, w = col.shape[:2]; A[y:y + h, x:x + w] = col
    if nx is not None: R[y:y + h, x:x + w, 2] = nx; R[y:y + h, x:x + w, 1] = ny
    R[y:y + h, x:x + w, 0] = rough
fit = lambda i, w, h: cv2.resize(i, (w, h), interpolation=cv2.INTER_AREA)
# wrapping paper, 512 x 512
p, pn = rd(tex + '/Paper005/Paper005_1K-JPG_Color.jpg'), rd(tex + '/Paper005/Paper005_1K-JPG_NormalGL.jpg'); p = fit(p, 512, 512); pn = fit(pn, 512, 512)
lum = p.mean(2, keepdims=True); p = np.clip(lum / lum.mean() * np.array([.275, .445, .605], np.float32) * (1 + (noise(512, 512, 90, 1)[..., None] - .5) * .10), 0, 1); 
# its creases are what one sees from the saddle: lay them on twice as deep and let them catch some dark
d = cv2.GaussianBlur(fit(rd(tex + '/Paper005/Paper005_1K-JPG_Displacement.jpg'), 512, 512)[..., 0], (0, 0), 1.2); d = (d - cv2.GaussianBlur(d, (0, 0), 14)); d /= d.std()
p = np.clip(p * (1 + np.clip(d, -2.5, 2.5) * .075)[..., None], 0, 1); hx, hy = np.clip((pn[..., 2] - .5) * 2.4 + .5, .04, .96), np.clip((pn[..., 1] - .5) * 2.4 + .5, .04, .96); put(0, 0, p, hx, hy, .86)
# basket weave, 512 x 512
w, wn = rd(tex + '/Wicker010A/Wicker010A_1K-JPG_Color.jpg'), rd(tex + '/Wicker010A/Wicker010A_1K-JPG_NormalGL.jpg'); put(512, 0, np.clip(fit(w, 512, 512) * np.array([.92, .98, 1.0], np.float32), 0, 1), fit(wn, 512, 512)[..., 2], fit(wn, 512, 512)[..., 1], .7)
# planks from the post of Letter Day, 256 x 512, lighter: they are new
q, qn = rd(os.path.join(root, 'assets/letter-day/post-colour.webp')), rd(os.path.join(root, 'assets/letter-day/post-relief.webp'))
b = fit(q[1024:2048, 0:512], 256, 512); bl = b.mean(2, keepdims=True); b = np.clip(b * .35 + bl * np.array([.62, .86, 1.10], np.float32) * 1.05, 0, 1); bn = fit(qn[1024:2048, 0:512], 256, 512); put(0, 512, b, bn[..., 2], bn[..., 1], .85)
# twine, 64 x 256 : strands that run aslant
yy, xx = np.mgrid[0:256, 0:64].astype(np.float32); s = ((xx + yy * .75) % 16) / 16; ht = np.sqrt(np.clip(1 - (s * 2 - 1) ** 2, 0, 1)); fib = cv2.GaussianBlur(np.random.default_rng(3).random((256, 64)).astype(np.float32), (0, 0), .7); nx, ny = relief(ht + (fib - .5) * .35, 9)
put(256, 512, np.clip(hexc('#b89a63') * (.55 + .5 * ht + (fib - .5) * .35)[..., None], 0, 1), nx, ny, .95)
# straw, 64 x 256
st = cv2.GaussianBlur(np.random.default_rng(5).random((256, 64)).astype(np.float32), (0, 0), sigmaX=.8, sigmaY=26); st = (st - st.min()) / (st.max() - st.min()); nx, ny = relief(st, 5); put(320, 512, np.clip(hexc('#d9b85f') * (.62 + .55 * st)[..., None], 0, 1), nx, ny, .8)
# wax with a pressed ring, 128 x 256
wx = noise(256, 128, 28, 7) * .6 + noise(256, 128, 7, 8) * .4; nx, ny = relief(wx, 2.2); put(384, 512, np.clip(hexc('#b03a26') * (.86 + .26 * wx)[..., None], 0, 1), nx, ny, .58)
# quilt, 256 x 256 : eight patches a side, seams and quilting
def cloth(h, w, seed): r = np.random.default_rng(seed).random((h, w)).astype(np.float32); return cv2.GaussianBlur(r, (0, 0), .6) - .5
Q = np.zeros((256, 256, 3), np.float32); H = np.zeros((256, 256), np.float32); pal = [hexc(c) for c in ('#8c2f39', '#d8c69a', '#3f6177', '#5f7a48', '#c98b3c', '#ece2cb', '#7a4b6b', '#2f4a5a')]; rng = np.random.default_rng(11); c = 32; y2, x2 = np.mgrid[0:c, 0:c].astype(np.float32); ed = np.minimum.reduce([x2, y2, c - 1 - x2, c - 1 - y2]); puff = np.sqrt(np.clip(ed / 10, 0, 1))
for j in range(8):
    for i in range(8):
        a, d = pal[(i * 3 + j * 5) % 8], pal[(i * 5 + j * 2 + 3) % 8]; tri = (x2 + y2 < c) if (i + j) % 2 else (x2 < y2); col = np.where(tri[..., None], a, d); col = col * .82 + col.mean(2, keepdims=True) * .18
        k = (i + 2 * j) % 4
        if k == 1: dots = (((x2 % 8) - 4) ** 2 + ((y2 % 8) - 4) ** 2) < 2.4; col = np.where((dots & tri)[..., None], hexc('#f3ead6'), col)
        if k == 2: col = np.where(((x2 % 6 < 1.4) & ~tri)[..., None], col * .72, col)
        Q[j * c:j * c + c, i * c:i * c + c] = col * (.70 + .30 * puff)[..., None]; H[j * c:j * c + c, i * c:i * c + c] = puff
nx, ny = relief(H + cloth(256, 256, 12) * .25, 6); put(256, 768, np.clip(Q * (1 + cloth(256, 256, 13)[..., None] * .5), 0, 1), nx, ny, .95)
# stripes for the hat box, 256 x 256
y3, x3 = np.mgrid[0:256, 0:256].astype(np.float32); t = (x3 % 32) / 32; band = sm(.02, .05, t) * (1 - sm(.48, .51, t)); thin = sm(.70, .72, t) * (1 - sm(.78, .80, t)); S = hexc('#efe6d2') * (1 - band[..., None]) + hexc('#5d8796') * band[..., None]; S = S * (1 - thin[..., None]) + hexc('#c08a3a') * thin[..., None]
nx, ny = relief(noise(256, 256, 9, 21), .7); put(512, 512, np.clip(S * (.93 + .10 * noise(256, 256, 40, 22)[..., None] + cloth(256, 256, 23)[..., None] * .05), 0, 1), nx, ny, .6)
# checked cloth for the jam, 128 x 128
G = np.zeros((128, 128, 3), np.float32) + hexc('#f1e9d8'); y4, x4 = np.mgrid[0:128, 0:128]; g1 = ((x4 // 8) % 2).astype(np.float32); g2 = ((y4 // 8) % 2).astype(np.float32); m = (g1 + g2) / 2; G = G * (1 - m[..., None]) + hexc('#b8433c') * m[..., None]; nx, ny = relief(cloth(128, 128, 31) + .5, 2.5); put(768, 512, np.clip(G * (1 + cloth(128, 128, 32)[..., None] * .4), 0, 1), nx, ny, .95)
# plain white card, 128 x 128, and plain ribbon silk 128 x 128 (both take the colour of the corner)
put(896, 512, np.zeros((128, 128, 3), np.float32) + .86 * (1 + (noise(128, 128, 5, 41)[..., None] - .5) * .05), None, None, .7)
sk = cv2.GaussianBlur(np.random.default_rng(42).random((128, 128)).astype(np.float32), (0, 0), sigmaX=.6, sigmaY=9); sk = (sk - sk.min()) / (sk.max() - sk.min()); put(768, 640, np.zeros((128, 128, 3), np.float32) + (.72 + .26 * sk)[..., None], None, None, .38)
# feathers of the hen, 128 x 128
f = np.zeros((128, 128), np.float32)
for j in range(17):
    for i in range(12):
        cx, cy = i * 12 + (j % 2) * 6, j * 8; d = np.sqrt(((x4 - cx) / 6.6) ** 2 + ((y4 - cy) / 8.5) ** 2); on = (d < 1) & (y4 > cy - 9); f = np.where(on, .55 + .45 * (1 - d), f)
nx, ny = relief(f, 4); put(896, 640, np.clip(hexc('#c9783a') * (.45 + .7 * f)[..., None], 0, 1), nx, ny, .9)
# address labels: eight, 128 x 64 each, cream paper, a frame, three lines of somebody's handwriting and a stamp
inks = ['#22304a', '#3a2a20', '#22304a', '#5a2030', '#22304a', '#2c3d2a', '#3a2a20', '#22304a']; stampc = ['#a8322a', '#2f6590', '#4f7a3a', '#c28a26', '#7a3f6b', '#2f7f93', '#a9521f', '#33406b']
for i in range(8):
    L = np.zeros((256, 512, 3), np.float32) + hexc('#f2e6c8') * (1 + (noise(256, 512, 60, 50 + i)[..., None] - .5) * .12); r = np.random.default_rng(70 + i); ink = tuple(float(v) for v in hexc(inks[i])); cv2.rectangle(L, (12, 12), (500, 244), tuple(float(v) for v in hexc(stampc[i])), 5)
    for k, (y, x1) in enumerate([(92, 300), (146, 330), (200, 250)]):
        x = 44; pts = []; ph = r.random() * 6
        while x < x1:
            if r.random() < .10 and pts: cv2.polylines(L, [np.int32(pts)], False, ink, 4, cv2.LINE_AA); pts = []; x += 16
            up = (24 if r.random() < .24 else 11) * (1.25 if k == 0 else 1); pts += [[x, y], [x + 5, y - up], [x + 9, y - up * .4], [x + 13, y + (12 if r.random() < .12 else 1)]]; x += 13
        if pts: cv2.polylines(L, [np.int32(pts)], False, ink, 4, cv2.LINE_AA)
    sc = tuple(float(v) for v in hexc(stampc[i])); cv2.rectangle(L, (392, 34), (482, 142), (.93, .95, .97), -1); cv2.rectangle(L, (400, 42), (474, 134), sc, -1); wh = (.86, .93, .96)
    # a horse's head on the stamp
    cv2.fillPoly(L, [np.int32([[418, 128], [422, 100], [430, 78], [440, 62], [446, 52], [450, 64], [462, 84], [466, 96], [456, 102], [444, 94], [448, 112], [456, 128]])], wh, cv2.LINE_AA)
    for a in (0, 9, 18): cv2.ellipse(L, (380, 86), (44 - a, 44 - a), 0, 0, 360, (.32, .30, .34), 2, cv2.LINE_AA)
    put(512 + (i % 2) * 128, 768 + (i // 2) * 64, np.clip(fit(L, 128, 64), 0, 1), None, None, .8)
save = lambda n, i, q: cv2.imwrite(os.path.join(out, n), np.clip(i * 255 + .5, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, q])
save('parcels-colour.webp', A, 88); save('parcels-relief.webp', R, 88)
