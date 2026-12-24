"""Draws what stage.mjs has skinned: python3 -I tools/foal-look/draw.py frames.bin out.jpg [columns] [height]
Each frame: a json line {"title","meshes":[{"name","vertices","triangles"}],"view":{"turn","up","scale","at"}} then its numbers."""
import json, sys
import cv2
import numpy as np

SHADE = {'28326': (205, 208, 212), '3854': (40, 34, 30), '19566': (120, 120, 124), 'wing': (165, 170, 176), 'ground': (150, 172, 150), 'scarf': (190, 110, 60)}


def tone(name, n):
    for k, c in SHADE.items():
        if k in name or k == str(n): return c
    return (175, 176, 180)


def frame(meshes, view, size, title):
    W, Hh = size; a, b = np.radians(view['turn']), np.radians(view.get('up', 6)); R = np.array([[np.cos(a), 0, -np.sin(a)], [0, 1, 0], [np.sin(a), 0, np.cos(a)]]); T = np.array([[1, 0, 0], [0, np.cos(b), -np.sin(b)], [0, np.sin(b), np.cos(b)]]); R = T @ R
    s = view['scale']; at = np.array(view['at']); img = np.full((Hh, W, 3), 226, np.uint8); light = np.array([-.35, .75, .56]); faces = []
    g = np.array([[x, 0, z] for x in np.arange(-3, 3.01, .25) for z in (-3, 3)] + [[x, 0, z] for z in np.arange(-3, 3.01, .25) for x in (-3, 3)]) + np.array([round(at[0] / .25) * .25, view.get('floor', 0), round(at[2] / .25) * .25]); q = (g - at) @ R.T
    for k in range(0, len(q), 2): cv2.line(img, tuple(int(v) for v in (W / 2 + q[k, 0] * s, Hh / 2 - q[k, 1] * s)), tuple(int(v) for v in (W / 2 + q[k + 1, 0] * s, Hh / 2 - q[k + 1, 1] * s)), (188, 206, 188), 1, cv2.LINE_AA)
    for name, p, t in meshes:
        q = (p - at) @ R.T; u = np.stack([W / 2 + q[:, 0] * s, Hh / 2 - q[:, 1] * s], 1); n = np.cross(q[t[:, 1]] - q[t[:, 0]], q[t[:, 2]] - q[t[:, 0]]); l = np.linalg.norm(n, axis=1) + 1e-12; n /= l[:, None]; flat = name.endswith('*'); solid = not flat
        keep = (n[:, 2] > 0) if solid else np.ones(len(t), bool); d = np.clip((np.abs(n @ light) if flat else n @ light) * .60 + .42, .12, 1.05)
        faces.append((q[t, 2].mean(1)[keep], u[t][keep], np.outer(d, tone(name, len(t)))[keep]))
    z = np.concatenate([f[0] for f in faces]); u = np.round(np.concatenate([f[1] for f in faces]) * 8).astype(np.int32); c = np.clip(np.concatenate([f[2] for f in faces]), 0, 255)
    for k in np.argsort(z): cv2.fillConvexPoly(img, u[k], tuple(int(v) for v in c[k]), cv2.LINE_AA, 3)
    cv2.putText(img, title, (8, 20), cv2.FONT_HERSHEY_SIMPLEX, .5, (40, 40, 40), 1, cv2.LINE_AA); return img


b = open(sys.argv[1], 'rb').read(); k = 0; out = []; cols = int(sys.argv[3]) if len(sys.argv) > 3 else 4; Hh = int(sys.argv[4]) if len(sys.argv) > 4 else 420
while k < len(b):
    e = b.index(b'\n', k); head = json.loads(b[k:e]); k = e + 1; meshes = []
    for m in head['meshes']:
        n = m['vertices'] * 3; p = np.frombuffer(b, '<f4', n, k).reshape(-1, 3); k += n * 4; n = m['triangles'] * 3; t = np.frombuffer(b, '<u4', n, k).reshape(-1, 3); k += n * 4; meshes.append((m['name'], p, t))
    out.append(frame(meshes, head['view'], (int(Hh * head['view'].get('wide', 1.15)), Hh), head['title']))
while len(out) % cols: out.append(np.full_like(out[0], 226))
cv2.imwrite(sys.argv[2], np.concatenate([np.concatenate(out[i:i + cols], 1) for i in range(0, len(out), cols)], 0), [cv2.IMWRITE_JPEG_QUALITY, 86])
