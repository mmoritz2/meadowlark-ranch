"""The skin behind his elbow. On the maker's horse it is held by the forearm on one side of a fold and by the ribs on the
other, two fingers apart: when the leg swings back the elbow runs into the ribs, the fold turns inside out and stands there
like a shelf. A real horse has loose skin there that slides along with the elbow. Here the helper bone `girth` carries that
skin: all of it at the elbow, less and less towards the ribs behind and above. motion_rig.py moves the bone with the elbow.

python3 -I tools/akhal/elbow.py FILE.glb ...   mends finished files in place (points and pictures stay as they are)."""
import sys, pathlib, json, struct
sys.path[:0] = [str(pathlib.Path(__file__).resolve().parent)]
import numpy as np, scipy.sparse as sp, scipy.sparse.linalg as sl
from scipy.spatial import cKDTree
from glb import Glb

ease = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
FORE = ('radius', 'elbow_helper'); LEG = FORE + ('humerus', 'shoulder_helper', 'metacarpus', 'scapula'); TRUNK = ('spine_', 'girth', 'belly', 'pelvis')


def slides(P, T, W, names, back=.50, up=.38, ahead=.10, middle=.12, soften=6e-4):
    """how much of the way each point goes with the elbow: {side: 0..1}, smooth along the skin"""
    n = len(P); e = np.sort(np.r_[T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]], 1); e = np.unique(e[e[:, 0] != e[:, 1]], axis=0); size = np.maximum(np.linalg.norm(P[e[:, 0]] - P[e[:, 1]], axis=1), 1e-4); k = 1 / size; area = np.zeros(n); f = np.linalg.norm(np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]), axis=1) / 6; out = {}
    for c in range(3): np.add.at(area, T[:, c], f)
    A = sp.coo_matrix((np.r_[k, k], (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), shape=(n, n)).tocsr(); L = sp.diags(np.asarray(A.sum(1)).ravel()) - A; lu = sl.splu((sp.diags(area) + soften * area.mean() / np.median(area) * 1e-1 * L).tocsc())
    for s in 'LR':
        fore = W[:, [names.index(f'DEF-{q}.{s}') for q in FORE]].sum(1); src = P[(fore > .45)]; d, i = cKDTree(src * [1, 1, 1]).query(P); q = P - src[i]; x = np.abs(q[:, 0]); r = np.sqrt((q[:, 2] / np.where(q[:, 2] < 0, back, ahead)) ** 2 + (q[:, 1] / up) ** 2 + (x / .30) ** 2)
        side = 1 if s == 'L' else -1; a = ease(1, 0, r) * ease(-.01, middle, side * P[:, 0]); out[s] = np.clip(lu.solve(area * a), 0, 1)
    return out


def mend(P, T, W, names, **o):
    """P points as he stands, T triangles, W (points x bones), names of the bones. Gives the new W."""
    _, first, inv = np.unique(P.round(5), axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); w = W[first].copy(); trunk = [i for i, k in enumerate(names) if any(q in k for q in TRUNK)]
    for s, a in slides(P[first], inv[T], w, names, **o).items():
        g = names.index(f'DEF-girth.{s}'); other = names.index(f"DEF-girth.{'R' if s == 'L' else 'L'}"); mine = [k for k in trunk if k != other]; whole = w[:, mine].sum(1); w[:, mine] *= (1 - a)[:, None]; w[:, g] += whole * a
    return w[inv]


def four(W):
    J = np.argsort(-W, 1, kind='stable')[:, :4]; w = np.take_along_axis(W, J, 1); w /= w.sum(1, keepdims=True); q = np.round(w * 65535).astype(np.int64); q[:, 0] += 65535 - q.sum(1); return J, q


def dense(J, W, n): D = np.zeros((len(J), n)); np.add.at(D, (np.repeat(np.arange(len(J)), J.shape[1]), J.ravel()), W.ravel()); return D


def file(path):
    """mends one finished file in place; one that is mended already is left alone. The horse stands exactly as before."""
    path = pathlib.Path(path); raw = bytearray(path.read_bytes()); g = Glb(path); j = g.j; start = 20 + struct.unpack('<I', raw[12:16])[0] + 8; joints = j['skins'][0]['joints']; names = [g.name(i) for i in joints]; q = next(m for m in j['meshes'] if m['name'] == 'AkhalBody')['primitives'][0]; a = q['attributes']
    P = g.get(a['POSITION']).astype(float); N = g.get(a['NORMAL']).astype(float); T = g.get(q['indices']).reshape(-1, 3).astype(int); W = dense(g.get(a['JOINTS_0']).astype(int), g.get(a['WEIGHTS_0']).astype(float), len(names)); W /= W.sum(1, keepdims=True)
    if W[:, [names.index('DEF-girth.L'), names.index('DEF-girth.R')]].max() > .6: return print(path.name, 'is mended already')
    up = g.world(); ib = g.get(j['skins'][0]['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1); B = np.stack([up[n] for n in joints]) @ ib; hold = lambda W: np.einsum('vb,bij->vij', W, B); M = hold(W); S = np.einsum('vij,vj->vi', M[:, :3, :3], P) + M[:, :3, 3]; stood = np.einsum('vij,vj->vi', M[:, :3, :3], N)
    J, w = four(mend(S, T, W, names)); V = dense(J, w / 65535, len(names)); new = np.abs(V - W).sum(1) > 1e-4; M = hold(V); P2, N2 = P.copy(), N.copy(); P2[new] = np.linalg.solve(M[new][:, :3, :3], (S - M[:, :3, 3])[new][..., None])[..., 0]; N2[new] = np.linalg.solve(M[new][:, :3, :3], stood[new][..., None])[..., 0]; N2 /= np.linalg.norm(N2, axis=1, keepdims=True); J0, w0 = g.get(a['JOINTS_0']).copy(), g.get(a['WEIGHTS_0'], real=False).copy(); J0[new], w0[new] = J[new], w[new]
    for k, data in (('JOINTS_0', J0), ('WEIGHTS_0', w0), ('POSITION', P2), ('NORMAL', np.round(N2 * 32767))):
        c = j['accessors'][a[k]]; v = j['bufferViews'][c['bufferView']]; t = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5126: np.float32}[c['componentType']]; data = data.astype(t); size = data.dtype.itemsize * data.shape[1]; at = start + v.get('byteOffset', 0) + c.get('byteOffset', 0); step = v.get('byteStride', size); assert t != np.int8
        for r in np.flatnonzero(new): raw[at + step * r:at + step * r + size] = data[r].tobytes()
    part = path.with_suffix('.part'); part.write_bytes(raw); part.replace(path); g = Glb(path); P = g.get(a['POSITION']).astype(float); M = hold(dense(g.get(a['JOINTS_0']).astype(int), g.get(a['WEIGHTS_0']).astype(float), len(names))); far = np.abs(np.einsum('vij,vj->vi', M[:, :3, :3], P) + M[:, :3, 3] - S).max(); print(path.name, len(P), 'points,', int(new.sum()), 'held anew, standing moved by at most', round(1000 * float(far), 3), 'mm')


def calm(path, name='coat relief', reach=(.24, .16), left=.2):
    """the ripples in the maker's relief right there: on skin that stretches with every stride they look like dirt. Only
    `left` of them stays. The picture keeps its place in the file."""
    import io, cv2; from PIL import Image; from paint import texels
    path = pathlib.Path(path); raw = bytearray(path.read_bytes()); size = struct.unpack('<I', raw[12:16])[0]; g = Glb(path); j = g.j; start = 20 + size + 8; k = next(i for i, q in enumerate(j['images']) if q['name'] == name); q = next(m for m in j['meshes'] if m['name'] == 'AkhalBody')['primitives'][0]; a = q['attributes']; joints = j['skins'][0]['joints']; up = g.world(); ib = g.get(j['skins'][0]['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1)
    W = g.get(a['WEIGHTS_0']).astype(float); M = np.einsum('vk,vkij->vij', W / W.sum(1, keepdims=True), (np.stack([up[n] for n in joints]) @ ib)[g.get(a['JOINTS_0']).astype(int)]); P = g.get(a['POSITION']).astype(float); S = np.einsum('vij,vj->vi', M[:, :3, :3], P) + M[:, :3, 3]; T = g.get(q['indices']).reshape(-1, 3).astype(int); old = g.image(k); im = np.asarray(Image.open(io.BytesIO(old)).convert('RGB')).astype(np.float32); n = im.shape[0]
    tri, bary = texels(T, g.get(a['TEXCOORD_0']).astype(float)[T], n)[:2]; on = tri >= 0; X = np.zeros((n, n, 3)); X[on] = np.einsum('tk,tkc->tc', bary[on], S[T[tri[on]]]); x = np.abs(X[..., 0]); d = np.sqrt(((X[..., 2] - .36) / reach[0]) ** 2 + ((X[..., 1] - 1.09) / reach[1]) ** 2); m = (ease(1, .55, d) * ease(.10, .16, x) * on).astype(np.float32)
    k0 = (m > 0).astype(np.float32); wide = lambda z: cv2.GaussianBlur(z, (0, 0), n / 85); smooth = wide(im * k0[..., None]) / np.maximum(wide(k0), 1e-3)[..., None]; w = (m * (1 - left))[..., None]; v = (im * (1 - w) + smooth * w) / 127.5 - 1; v /= np.maximum(np.linalg.norm(v, axis=2, keepdims=True), 1e-6); new = np.where(m[..., None] > 0, np.clip((v + 1) * 127.5 + .5, 0, 255), im).astype(np.uint8)
    for quality in range(92, 40, -2):
        b = io.BytesIO(); Image.fromarray(new).save(b, 'WEBP', quality=quality, method=6); b = b.getvalue()
        if len(b) <= len(old): break
    at = start + j['bufferViews'][j['images'][k]['bufferView']].get('byteOffset', 0); raw[at:at + len(old)] = b + bytes(len(old) - len(b)); part = path.with_suffix('.part'); part.write_bytes(raw); part.replace(path); print(path.name, name, 'calmed at', int((m > .5).sum()), 'points, quality', quality, len(old), '->', len(b), 'bytes')


if __name__ == '__main__':
    for f in sys.argv[1:]: file(f)
