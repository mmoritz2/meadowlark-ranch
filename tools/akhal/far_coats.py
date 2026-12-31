"""python3 -I tools/akhal/far_coats.py  -  one small picture with every coat, for horses far away: assets/models/akhal/far-coats.webp and its
list assets/akhal-far-coats.js. Run it after painting a coat (breed.py, breed_coat.py)."""
import pathlib
import cv2, numpy as np
ROOT = pathlib.Path(__file__).resolve().parents[2]; OUT = ROOT / 'assets/models/akhal'; SIDE, ACROSS = 128, 12
files = {'black': OUT / 'proud-black.webp', 'white': OUT / 'proud-white.webp'}
for f in sorted((OUT / 'breeds').glob('*.webp')): files['coat:' + f.stem[5:] if f.stem.startswith('coat-') else 'breed:' + f.stem] = f
assert len(files) <= ACROSS ** 2, 'the picture is full: make it larger'
sheet = np.zeros((SIDE * ACROSS, SIDE * ACROSS, 3), np.uint8)
for i, f in enumerate(files.values()):
    # Averaged as light, so that a small spotted horse is as bright as a large one.
    im = (cv2.imread(str(f)).astype(np.float32) / 255) ** 2.2; y, x = divmod(i, ACROSS)
    sheet[y * SIDE:(y + 1) * SIDE, x * SIDE:(x + 1) * SIDE] = np.clip(cv2.resize(im, (SIDE, SIDE), interpolation=cv2.INTER_AREA) ** (1 / 2.2) * 255 + .5, 0, 255)
cv2.imwrite(str(OUT / 'far-coats.webp'), sheet, [cv2.IMWRITE_WEBP_QUALITY, 86])
(ROOT / 'assets/akhal-far-coats.js').write_text('/* Written by tools/akhal/far_coats.py: the coats in models/akhal/far-coats.webp, row by row. */\nexport const FAR_COATS=Object.freeze({across:%d,names:%s});\n' % (ACROSS, str(list(files)).replace(' ', '')))
print(len(files), 'coats', (OUT / 'far-coats.webp').stat().st_size // 1024, 'KB')
