#!/usr/bin/env python3
"""Hangs the cat's skin on its bones anew (assets/models/pets/cat.glb, in place).

The model came with automatic weights: a third of its chest hung on the jaw, its trunk partly on a bone that never
moves, and a tenth of its face on the front legs. So the face slid off the eyes when it looked round, and the body
tore when it sat or lay down. Here every point is held by the bones it lies along, and only by neighbours of the
nearest one; the weights are then smoothed over the mesh. Same number of points, same file layout.

    python3 tools/reskin-cat.py [file]
"""
import json, struct, sys
import numpy as np

FILE = sys.argv[1] if len(sys.argv) > 1 else 'assets/models/pets/cat.glb'
raw = bytearray(open(FILE, 'rb').read())
jl = struct.unpack('<I', raw[12:16])[0]
J = json.loads(raw[20:20 + jl])
B0 = 20 + jl + 8
N = J['nodes']
joints = J['skins'][0]['joints']
name = [N[q]['name'].replace('Wolf_', '').replace('SHJnt', '') for q in joints]
TYPES = {5121: 'u1', 5123: '<u2', 5125: '<u4', 5126: '<f4'}


def spot(i, c):
    a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]; t = np.dtype(TYPES[a['componentType']])
    return a['count'], t, v.get('byteStride') or t.itemsize * c, B0 + v.get('byteOffset', 0) + a.get('byteOffset', 0)


def read(i, c):
    n, t, st, o = spot(i, c)
    return np.array([np.frombuffer(raw, t, count=c, offset=o + k * st) for k in range(n)])


def write(i, c, data):
    n, t, st, o = spot(i, c)
    data = np.asarray(data, dtype=t)
    for k in range(n):
        raw[o + k * st:o + k * st + t.itemsize * c] = data[k].tobytes()


def bone(key):
    hit = [k for k, n in enumerate(name) if n.rsplit('_', 1)[0] == key]
    assert len(hit) == 1, (key, hit)
    return hit[0]


inv = read(J['skins'][0]['inverseBindMatrices'], 16).reshape(-1, 4, 4).transpose(0, 2, 1)
at = {k: np.linalg.inv(inv[k])[:3, 3] for k in range(len(joints))}
# each bone: where its stretch of the body ends, and how thick the body is round it
SEG, LINK = {}, {}


def chain(keys, radii, end, parent=None):
    ids = [bone(k) for k in keys]
    for n, k in enumerate(ids):
        SEG[k] = (at[k], at[ids[n + 1]] if n + 1 < len(ids) else np.array(end), radii[n])
        LINK.setdefault(k, set())
        up = ids[n - 1] if n else parent
        if up is not None:
            LINK[k].add(up); LINK.setdefault(up, set()).add(k)
    return ids


T = chain(['ROOT', 'Spine_01', 'Spine_02', 'Spine_03', 'Spine_04', 'Spine_Top', 'Neck_01', 'Neck_02', 'Neck_Top'],
          [.062, .060, .060, .060, .060, .056, .040, .040, .062], [0, .292, .285])
chain(['Tail_01_02', 'Tail_01_03', 'Tail_01_04', 'Tail_01_05'], [.020, .017, .016, .016], [.024, .156, -.405], T[0])
for s in 'lr':
    chain([s + '_FrontLeg_Hip', s + '_FrontLeg_Knee', s + '_FrontLeg_Ankle', s + '_FrontLeg_Ball', s + '_FrontLeg_Toe'],
          [.030, .024, .016, .018, .018], at[bone(s + '_FrontLeg_Toe')] + [0, 0, .015], T[5])
    chain([s + '_HindLeg_Hip', s + '_HindLeg_Knee1', s + '_HindLeg_Knee2', s + '_HindLeg_Ankle', s + '_HindLeg_Ball', s + '_HindLeg_Toe'],
          [.040, .034, .018, .018, .018, .018], at[bone(s + '_HindLeg_Toe')] + [0, 0, .015], T[0])


def near(P, k):
    a, b, r = SEG[k]; d = b - a; t = np.clip(((P - a) @ d) / max(1e-9, d @ d), 0, 1)
    return np.linalg.norm(P - (a + t[:, None] * d), axis=1) / r


def neighbours(k, hops):
    out = {k}
    for _ in range(hops): out |= {m for q in out for m in LINK[q]}
    return out


for node in N:
    if 'mesh' not in node or 'skin' not in node: continue
    for p in J['meshes'][node['mesh']]['primitives']:
        A = p['attributes']; P = read(A['POSITION'], 3).astype(float); n = len(P); M = len(joints)
        head = T[-1]
        if n < 1000:                                   # the eyes: with the head; and two small rings left on the floor by its maker, which stay there
            W = np.zeros((n, M)); low = P[:, 1] < .1; W[~low, head] = 1; W[low, 0] = 1
        else:
            D = np.full((n, M), 1e3)
            for k in SEG: D[:, k] = near(P, k)
            for k in SEG:                              # a leg holds nothing of the other side
                side = 1 if name[k].startswith('l_') else -1 if name[k].startswith('r_') else 0
                if side: D[:, k] += np.clip(-side * P[:, 0] / .012, 0, 1) * 6 + np.clip((.026 - side * P[:, 0]) / .016, 0, 1) * np.clip((P[:, 1] - .09) / .03, 0, 1) * 1.4   # and the breast and the belly between the legs belong to the trunk
            best = D.argmin(1); W = np.zeros((n, M))
            for k in SEG:
                m = best == k
                for q in neighbours(k, 1): W[m, q] = 1 / (D[m, q] ** 4 + .02)
            # the skull is one piece, up to where the throat begins
            y, z = P[:, 1], P[:, 2]; skull = np.clip((z + .55 * y - (.243 + .55 * .262)) / .022, 0, 1)
            skull[(y < .225) | (z < .19)] = 0
            W /= W.sum(1, keepdims=True); H = np.zeros(M); H[head] = 1
            W = W * (1 - skull[:, None]) + H * skull[:, None]
            # smooth over the mesh, points at the same place counting as one
            key = {}; same = np.array([key.setdefault(tuple(q), len(key)) for q in np.round(P, 5)]); c = len(key)
            idx = same[read(p['indices'], 1).ravel().astype(int)].reshape(-1, 3); E = np.vstack([idx[:, [0, 1]], idx[:, [1, 2]], idx[:, [2, 0]]]); E = np.vstack([E, E[:, ::-1]])
            G = np.zeros((c, M)); cnt = np.zeros(c); np.add.at(G, same, W); np.add.at(cnt, same, 1); G /= cnt[:, None]
            hold = np.zeros(c); np.maximum.at(hold, same, skull)
            for _ in range(18):
                S = np.zeros_like(G); m = np.zeros(c); np.add.at(S, E[:, 0], G[E[:, 1]]); np.add.at(m, E[:, 0], 1)
                mix = (.5 * (1 - (hold > .999)))[:, None]; G = G * (1 - mix) + mix * S / np.maximum(1, m)[:, None]
            W = G[same]
        o = np.argsort(-W, axis=1)[:, :4]; w = np.take_along_axis(W, o, 1); w[w < .01] = 0; w /= w.sum(1, keepdims=True); o[w == 0] = 0
        write(A['JOINTS_0'], 4, o); write(A['WEIGHTS_0'], 4, w)
        print(node['name'], n, {name[k]: round(float(W[:, k].sum()), 1) for k in np.argsort(-W.sum(0))[:12]})
open(FILE, 'wb').write(raw)
