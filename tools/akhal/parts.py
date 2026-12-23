"""Which part of the horse every triangle belongs to (for the layout), and which can ever be seen."""
import numpy as np, sys, pathlib
from glb import skinned
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / 'dragon-look'))
from preview import _raster  # noqa: E402

GROUPS = [('head', ('head', 'jaw', 'lid', 'brow', 'cheek', 'lip', 'chin', 'muzzle', 'nostril', 'tongue', 'eye', 'larynx')), ('earL', ('ear_01.L', 'ear_02.L', 'ear_03.L')), ('earR', ('ear_01.R', 'ear_02.R', 'ear_03.R')), ('neck', ('neck',)), ('tail', ('tail',)),
          ('foreL', ('radius.L', 'metacarpus.L', 'elbow_helper.L')), ('foreR', ('radius.R', 'metacarpus.R', 'elbow_helper.R')), ('hindL', ('tibia.L', 'metatarsus.L')), ('hindR', ('tibia.R', 'metatarsus.R')),
          ('hoofFL', ('fore_hoof.L', 'fore_pastern.L')), ('hoofFR', ('fore_hoof.R', 'fore_pastern.R')), ('hoofHL', ('hind_hoof.L', 'hind_pastern.L')), ('hoofHR', ('hind_hoof.R', 'hind_pastern.R')), ('torso', ('spine', 'pelvis', 'belly', 'scapula', 'humerus', 'pectoral', 'girth', 'femur', 'shoulder'))]


def sides(h):
    """how far left or right of its own bone every point lies"""
    M = np.stack([h.g.world()[i] for i in h.joints]); y = M[:, :3, 1] / np.linalg.norm(M[:, :3, 1], axis=1, keepdims=True); x = np.array([1., 0, 0]) - y * y[:, :1]; x /= np.linalg.norm(x, axis=1, keepdims=True)
    k = [i for i, n in enumerate(h.names) if n == 'DEF-head'][0]
    for i, n in enumerate(h.names):
        if any(w in n for w in GROUPS[0][1]): M[i] = M[k]; x[i] = x[k]
        if any(w in n for w in ('scapula', 'humerus', 'pectoral', 'girth', 'femur', 'shoulder')): M[i, 0, 3] = 0; x[i] = (1, 0, 0)
    return ((h.P[:, None, :] - M[None, :, :3, 3]) * x[None]).sum(2)


def labels(h, T):
    S = np.stack([h.share(*w) for _, w in GROUPS], 1); s = sides(h); own = (s * h.S).sum(1); part = S[T].sum(1).argmax(1); side = own[T].mean(1) > 0; lab = part * 2 + side
    e = np.sort(np.r_[T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]], 1); t = np.tile(np.arange(len(T)), 3); o = np.lexsort((e[:, 1], e[:, 0])); e, t = e[o], t[o]; m = (e[1:] == e[:-1]).all(1); a, b = t[:-1][m], t[1:][m]
    for _ in range(12):                                  # quieter borders
        v = np.zeros((len(T), len(GROUPS) * 2)); np.add.at(v, (a, lab[b]), 1); np.add.at(v, (b, lab[a]), 1); v[np.arange(len(T)), lab] += 1.1; lab = v.argmax(1)
    return lab, S[T].mean(1)


def seen(h, T, pose, size=900):
    """triangles some viewer outside the standing horse can see (mouth shut)"""
    p, _ = skinned(h.P, h.N, h.J, h.W, h.bones(pose)); c = (p.min(0) + p.max(0)) / 2; hit = np.zeros(len(T), int); k = np.arange(90) + .5; phi = np.arccos(1 - 2 * k / 90); th = np.pi * (1 + 5 ** .5) * k
    for d in np.c_[np.cos(th) * np.sin(phi), np.cos(phi), np.sin(th) * np.sin(phi)]:
        a = np.cross(d, [0, 0, 1.] if abs(d[2]) < .9 else [0, 1., 0]); a /= np.linalg.norm(a); b = np.cross(d, a); sc = size / 3.; S = np.stack([(p - c) @ a * sc + size / 2, (p - c) @ b * sc + size / 2, 5 - (p - c) @ d], 1); z = np.zeros((size, size)); t = np.full((size, size), -1, np.int64); w = np.zeros((size, size, 3)); _raster(S, T, size, size, z, t, w); hit += np.bincount(t[t >= 0], minlength=len(T)) > 0
    return hit
