"""python3 -I tools/akhal/make.py [thin|unwrap|bake|levels|pack ...]  -  from the original download to the small files of the game."""
import sys, time, pathlib
sys.path[:0] = [str(pathlib.Path(__file__).resolve().parent)]
import numpy as np, cv2
from horse import Horse, WORK, laplace

NEAR, MIDDLE, FAR = 36000, 13000, 4200


def importance(h): s = h.share; return 1 + 9 * s('head', 'lid', 'brow', 'lip', 'muzzle', 'nostril', 'chin', 'cheek') + 4 * s('jaw') + 14 * s('lid', 'nostril') + 6 * s('ear') + 1.5 * s('hoof', 'pastern', 'metac', 'metat')


def near(h):
    from thin import thin
    T, _ = thin(h.P, h.T, NEAR, importance(h), h.S); np.savez(WORK / 'near.npz', T=T)


def unwrap(h):
    from parts import labels, seen; from unwrap import unwrap as flat
    T = np.load(WORK / 'near.npz')['T']; hit = seen(h, T, h.g.pose(h.g.clip('Trot'), 0)); lab, S = labels(h, T); head = S[:, 0]; eye = np.array([h.g.world()[h.g.node('DEF-eye.' + s)][:3, 3] for s in 'LR']); C = h.P[T].mean(1); d = np.minimum(*[np.linalg.norm(C - e, axis=1) for e in eye]); dens = np.where(hit == 0, .3, 1 + .45 * head + .5 * np.exp(-(d / .09) ** 2)); lab = np.where((hit == 0) & (head > .5), 40, lab); uv, part = flat(h.P, T, lab, dens, worst=2.3, smallest=40); np.savez(WORK / 'layout.npz', T=T, uv=uv, part=part, hit=hit)


def pictures(h):
    dec = lambda i: cv2.imdecode(np.frombuffer(h.g.image(i), np.uint8), cv2.IMREAD_COLOR)[..., ::-1].copy(); return dict(rgb=dec(1), normal=dec(0), rm=dec(2)[..., 1:].copy())


def shown(h, z): o = np.zeros(len(h.P), bool); t = z['hit'][:] > 0; o[z['T'][t]] = True; tree = __import__('scipy.spatial', fromlist=['cKDTree']).cKDTree(h.P[o]); return tree.query(h.P)[0] < .006


def bake(h):
    from bake import bake as paint, painted
    z = np.load(WORK / 'layout.npz'); pic = pictures(h); out = paint(h, z['T'], z['uv'], pic, 2048, 2, heal=painted(h, pic, outside=shown(h, z))); rm = out['rm']
    for k in ('rgb', 'normal'): cv2.imwrite(str(WORK / f'coat-{k}.png'), (out[k][..., ::-1] * 255 + .5).astype(np.uint8))
    cv2.imwrite(str(WORK / 'coat-rm.png'), (np.dstack([rm[..., 1], rm[..., 0], rm[..., 0] * 0 + 1]) * 255 + .5).astype(np.uint8))


def levels(h):
    from levels import corners, fewer
    z = np.load(WORK / 'layout.npz'); T, part = z['T'], z['part']; pt, uv, i0, keys = corners(T, z['uv'], part); imp = importance(h); i1, t1, p1 = fewer(h.P, T, part, keys, MIDDLE, imp, h.S); i2, t2, _ = fewer(h.P, t1, p1, keys, FAR, imp ** .7, h.S, stiff=.004); print('points', len(pt), 'triangles', len(i0), len(i1), len(i2)); np.savez(WORK / 'levels.npz', point=pt, uv=uv, near=i0, middle=i1, far=i2)


def pack(h):
    import pack as p, elbow
    p.pack(h); elbow.file(p.OUT / 'akhal.glb'); elbow.calm(p.OUT / 'akhal.glb')            # the loose skin behind the elbow


if __name__ == '__main__':
    h = Horse(); t = time.time(); steps = dict(thin=near, unwrap=unwrap, bake=bake, levels=levels, pack=pack)
    for k in sys.argv[1:] or steps: steps[k](h); print(k, round(time.time() - t, 1), 's', flush=True)
