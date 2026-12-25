"""python3 -I tools/mountain-rock.py SOURCE_FOLDER  -  the rock of Hollowpeak's mountain from Poly Haven's CC0 scan marble_cliff_06 (blocks of a
real cliff, 8.1 m across) in the grey of marble_cliff_05: assets/textures/falls/mountain_rock_*.webp and their entry in manifest.json.
SOURCE_FOLDER holds marble_cliff_0N_{diff,nor_gl,arm}_2k.jpg and info.json (address, sums and authors of each)."""
import sys, json, pathlib, hashlib, datetime
import numpy as np, cv2
SRC = pathlib.Path(sys.argv[1]); OUT = pathlib.Path(__file__).resolve().parents[1] / 'assets/textures/falls'; LUM = np.array([.2126, .7152, .0722])
read = lambda k, n: cv2.imread(str(SRC / f'{k}_{n}_2k.jpg'))[..., ::-1].astype(np.float32) / 255
lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4); srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.clip(c, 0, None) ** (1 / 2.4) - .055)
block, grey = lin(read('marble_cliff_06', 'diff')), lin(read('marble_cliff_05', 'diff'))
L = block @ LUM; tone = np.median(grey.reshape(-1, 3), 0); tone = .5 + .5 * tone / (tone @ LUM); tone = tone / (tone @ LUM)
# its own warm stains stay as a breath of colour; the body of the stone takes the tone of the grey cliff
c = L[..., None] * (.80 * tone + .20 * block / np.maximum(L, 1e-3)[..., None]); wide = cv2.GaussianBlur(np.pad(L, 256, mode='wrap'), (0, 0), 90)[256:-256, 256:-256]
c = c * (np.median(L) / wide)[..., None] ** .55 * .74               # the largest light and dark patches would show how often the picture repeats
out = {}
for name, im, size, q in (('diff', srgb(np.clip(c, 0, 1)), 2048, 84), ('nor_gl', read('marble_cliff_06', 'nor_gl'), 1024, 90), ('arm', read('marble_cliff_06', 'arm'), 1024, 84)):
    if size != im.shape[0]: im = cv2.resize(im, (size, size), interpolation=cv2.INTER_AREA)
    f = OUT / f'mountain_rock_{name}.webp'; cv2.imwrite(str(f), (np.clip(im, 0, 1) * 255 + .5).astype(np.uint8)[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, q]); b = f.read_bytes(); out[name] = dict(file=f.name, size=size, bytes=len(b), sha256=hashlib.sha256(b).hexdigest(), colorSpace='sRGB' if name == 'diff' else 'linear'); print(f.name, len(b) // 1024, 'KB')
info = json.loads((SRC / 'info.json').read_text()); m = json.loads((OUT / 'manifest.json').read_text()); m = [r for r in m if r['id'] != 'mountain_rock']
m.append(dict(id='mountain_rock', page='https://polyhaven.com/a/marble_cliff_06', alsoFrom='https://polyhaven.com/a/marble_cliff_05', authors=info['marble_cliff_06_diff']['authors'], license='CC0-1.0', licenseURL='https://polyhaven.com/license', scaleMetres=info['marble_cliff_06_diff']['scale'], retrieved='2026-12-25', change='tools/mountain-rock.py: the blocks of marble_cliff_06 in the grey of marble_cliff_05', files=[dict(url=info['marble_cliff_06_' + n]['url'], sourceMD5=info['marble_cliff_06_' + n]['md5'], sourceSHA256=info['marble_cliff_06_' + n]['sha256'], sourceBytes=info['marble_cliff_06_' + n]['bytes'], output=out[n]) for n in out]))
(OUT / 'manifest.json').write_text(json.dumps(m, indent=2) + '\n')
