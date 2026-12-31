"""The files of the butterfly wings: assets/textures/butterfly/ID.webp (colour), ID-relief.webp (veins and scales as a relief; blue: how much the
colour shimmers) and assets/models/butterfly/wings.bin (the skins, two for each kind). Our own drawing, no foreign picture in it.
   python3 tools/butterfly-wings/make.py [kinds]      (without a name: all, and the skins)"""
import json, os, sys, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from scipy import ndimage as ND
from scipy.spatial import Delaunay, cKDTree
from PIL import Image
from matplotlib.path import Path
import paint as P
from shape import W, edge
HOME = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets')); WIDE = 1024; GAP = 8
def layout(name):
    """Where the two wings lie on the sheet: metres to pixels, fore above, hind below."""
    box = []
    for part in ('fore', 'hind'): o = edge(name, part, 1600); box.append((o[:, 0].min() - .03, o[:, 0].max() + .03, o[:, 1].min() - .03, o[:, 1].max() + .03))
    k = WIDE / max(b[1] - b[0] for b in box); hs = [int(np.ceil((b[3] - b[2]) * k)) for b in box]; tall = (hs[0] + GAP + hs[1] + 7) // 8 * 8
    return k, box, (0, hs[0] + GAP), tall
def skin(o, step=.088, rim=.036):
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(o, axis=0), axis=1))]; n = int(s[-1] / rim); q = np.linspace(0, s[-1], n); ring = np.stack([np.interp(q, s, o[:, 0]), np.interp(q, s, o[:, 1])], 1)
    a, b = o.min(0), o.max(0); ys = np.arange(a[1], b[1], step * .866); g = np.array([(x + (j % 2) * step / 2, y) for j, y in enumerate(ys) for x in np.arange(a[0], b[0], step)])
    inside = Path(ring); g = g[inside.contains_points(g)]; g = g[cKDTree(ring).query(g)[0] > step * .45]; p = np.vstack([ring, g]); t = Delaunay(p).simplices; t = t[inside.contains_points(p[t].mean(1))]
    area = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]]); t[area < 0] = t[area < 0][:, ::-1]; t = t[np.abs(area) > 1e-7]; x, y = ring.T; whole = abs(np.sum(x * np.roll(y, -1) - y * np.roll(x, -1))) / 2
    assert abs(np.abs(area).sum() / 2 - whole) < whole * .004, 'the skin does not fill its outline'; return p, t
def sheets(name):
    k, box, at, tall = layout(name); col, rel = np.zeros((tall, WIDE, 3)), np.zeros((tall // 2, WIDE // 2, 3)); rel[:] = (.5, .5, 0)
    for part, b, y0 in zip(('fore', 'hind'), box, at):
        w = P.Wing(name, part); c, more = P.KINDS[name](w); shine = more.get('shine', np.zeros(w.X.shape)); _, (iy, ix) = ND.distance_transform_edt(~w.inside, return_indices=True); c = np.clip(c, 0, 1)[iy, ix]; shine = shine[iy, ix]
        # veins stand up as round ribs, and the skin between them is drawn a little
        h = .0050 * np.exp(-(w.v / (.0085 * w.vw)) ** 2) * (1 - .5 * P.sm(.3, 1.6, w.R)) + .0035 * np.minimum(w.v, .06) / .06 + .0011 * ND.gaussian_filter(w.n1, 6) + .0006 * w.n3; h = ND.gaussian_filter(h[iy, ix], 1.2); gy, gx = np.gradient(h, 1 / P.PX); n = np.stack([-gx, gy, np.ones_like(gx)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
        nw, nh = int(round((b[1] - b[0]) * k)), int(round((b[3] - b[2]) * k)); fit = lambda a, s: np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8')).resize((max(1, nw // s), max(1, nh // s)), Image.LANCZOS), float) / 255
        a = fit(c, 1); col[y0:y0 + nh, :nw] = a[:tall - y0, :WIDE]; r = fit(np.dstack([n[..., 0] * .5 + .5, n[..., 1] * .5 + .5, shine]), 2); y2 = y0 // 2; rel[y2:y2 + r.shape[0], :r.shape[1]] = r[:tall // 2 - y2, :WIDE // 2]
        # what lies beside a wing has the colour of its edge, or a light seam would run round it from afar
        if nw < WIDE: col[y0:y0 + nh, nw:] = col[y0:y0 + nh, nw - 1:nw]
    os.makedirs(HOME + '/textures/butterfly', exist_ok=True); Image.fromarray((col * 255).round().astype('uint8')).save(f'{HOME}/textures/butterfly/{name}.webp', quality=86, method=6); Image.fromarray((rel * 255).round().astype('uint8')).save(f'{HOME}/textures/butterfly/{name}-relief.webp', quality=84, method=6)
    print(name, (WIDE, tall), os.path.getsize(f'{HOME}/textures/butterfly/{name}.webp') // 1024, '+', os.path.getsize(f'{HOME}/textures/butterfly/{name}-relief.webp') // 1024, 'KB')
def skins():
    head, body = {}, b''
    for name in W:
        k, box, at, tall = layout(name); head[name] = {}
        for part, b, y0 in zip(('fore', 'hind'), box, at):
            p, t = skin(edge(name, part, 1600)); uv = np.stack([(p[:, 0] - b[0]) * k / WIDE, 1 - (y0 + (b[3] - p[:, 1]) * k) / tall], 1); assert uv.min() >= 0 and uv.max() <= 1
            # places in metres, a ten-thousandth each; places on the sheet as parts of 65535
            head[name][part] = dict(at=len(body), n=len(p), t=len(t)); body += (p * 10000).round().astype('<i2').tobytes() + (uv * 65535).round().astype('<u2').tobytes() + t.astype('<u2').tobytes(); print(name, part, len(p), 'points', len(t), 'faces')
            body += b'\0' * (-len(body) % 4)
    j = json.dumps(head, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); os.makedirs(HOME + '/models/butterfly', exist_ok=True); open(HOME + '/models/butterfly/wings.bin', 'wb').write(np.array([len(j)], '<u4').tobytes() + j + body); print('wings.bin', os.path.getsize(HOME + '/models/butterfly/wings.bin') // 1024, 'KB')
if __name__ == '__main__':
    if len(sys.argv) < 2: skins()
    for name in sys.argv[1:] or W: sheets(name)
