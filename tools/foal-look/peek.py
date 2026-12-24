"""A quick look at the shape without any browser: python3 tools/foal-look/peek.py out.jpg [step ...]"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import cv2
import numpy as np
import foal_shape as F
from foal_shape import *
from foals import STEPS


def view(p, tri, normal, turn, scale, size, centre):
    a = np.radians(turn); R = np.array([[np.cos(a), 0, -np.sin(a)], [0, 1, 0], [np.sin(a), 0, np.cos(a)]]); q = (p - centre) @ R.T; n = normal @ R.T; W, Hh = size
    u = np.stack([W / 2 + q[:, 0] * scale, Hh / 2 - q[:, 1] * scale], 1); f = tri[np.argsort(q[tri, 2].mean(1))]; img = np.full((Hh, W, 3), 205, np.uint8); light = np.array([.35, .75, .56]); d = np.clip((n @ light) * .62 + .36, .08, 1)
    fn = np.cross(u[f[:, 1]] - u[f[:, 0]], u[f[:, 2]] - u[f[:, 0]]); f = f[fn < 0] if True else f; s = d[f].mean(1)
    pts = np.round(u[f] * 8).astype(np.int32)
    for k in range(len(f)): c = int(40 + 190 * s[k]); cv2.fillConvexPoly(img, pts[k], (c, c, c), cv2.LINE_AA, 3)
    return img


def sheet(B, H, out=None, extra=()):
    I = H.meshes[BODY]['indices']; p, n = B['skin'], B['normal']; parts = [(p, I, n)]; e = B['base'][EYE]; parts.append((e, H.meshes[EYE]['indices'], np.tile([0, .2, .4], (len(e), 1)))); parts += list(extra)
    P, T, N, k = [], [], [], 0
    for a, b, c in parts: P.append(a); T.append(b + k); N.append(c); k += len(a)
    P, T, N = np.concatenate(P), np.concatenate(T), np.concatenate(N); c = np.array([0, 1.02, -.0]); h = B['field'].headmap(B['field'].h.rest['joints']['eye_l_059'][None])[0]
    row = [view(P, T, N, -90, 330, (820, 760), c), view(P, T, N, -40, 330, (760, 760), c), view(P, T, N, 0, 330, (420, 760), c), view(P, T, N, 180, 330, (420, 760), c), view(P, T, N, -90, 900, (640, 760), h + [0, -.09, -.02]), view(P, T, N, -25, 900, (560, 760), h + [0, -.09, 0])]
    img = np.concatenate(row, 1)
    if out: cv2.imwrite(out, img)
    return img


if __name__ == '__main__':
    H_ = Horse(); rows = []
    for key in sys.argv[2:] or STEPS:
        B = F.build(H_, STEPS[key]); z = B['rest'][BODY][:, 2]; s = B['skin']; print(key, 'withers', round(s[(z > .22) & (z < .32), 1].max(), 3), 'croup', round(s[(z < -.45) & (z > -.75), 1].max(), 3), 'length', round(np.ptp(s[(B['rest'][BODY][:, 1] > 1.0) & (z < .92), 2]), 3), 'low', round(s[:, 1].min(), 3)); rows.append(sheet(B, H_))
    cv2.imwrite(sys.argv[1], np.concatenate(rows, 0), [cv2.IMWRITE_JPEG_QUALITY, 88])
