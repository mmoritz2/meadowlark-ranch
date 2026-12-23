"""Read and write .glb files with numpy, nothing else needed."""
import json, struct, io
import numpy as np

CT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
CODE = {np.dtype(v): k for k, v in CT.items()}


class Glb:
    def __init__(self, path):
        b = open(path, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; self.j = json.loads(b[20:20 + n]); self.b = b[20 + n + 8:]; self.par = {}
        for i, q in enumerate(self.j['nodes']):
            for c in q.get('children', []): self.par[c] = i

    def get(self, i, real=True):
        a = self.j['accessors'][i]; v = self.j['bufferViews'][a['bufferView']]; t = np.dtype(CT[a['componentType']]); k = NC[a['type']]; at = v.get('byteOffset', 0) + a.get('byteOffset', 0); st = v.get('byteStride', 0)
        if st and st != t.itemsize * k: o = np.stack([np.frombuffer(self.b, t, k, at + st * r) for r in range(a['count'])])
        else: o = np.frombuffer(self.b, t, a['count'] * k, at).reshape(-1, k)
        if real and a.get('normalized'): o = o.astype(np.float64) / np.iinfo(t).max
        return o[:, 0] if k == 1 else o

    def image(self, i):
        v = self.j['bufferViews'][self.j['images'][i]['bufferView']]; return self.b[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']]

    def local(self, i, pose=None):
        q = self.j['nodes'][i]; p = (pose or {}).get(i, {}); return trs(p.get('translation', q.get('translation', [0, 0, 0])), p.get('rotation', q.get('rotation', [0, 0, 0, 1])), p.get('scale', q.get('scale', [1, 1, 1])))

    def world(self, pose=None):
        W = {}
        def go(i, m):
            W[i] = m @ self.local(i, pose)
            for c in self.j['nodes'][i].get('children', []): go(c, W[i])
        for r in self.j['scenes'][0]['nodes']: go(r, np.eye(4))
        return W

    def name(self, i): return self.j['nodes'][i].get('name')
    def node(self, name): return next(i for i, q in enumerate(self.j['nodes']) if q.get('name') == name)

    def clip(self, name):
        a = next(a for a in self.j['animations'] if a['name'] == name); out = {}
        for c in a['channels']:
            s = a['samplers'][c['sampler']]; t = self.get(s['input']); v = self.get(s['output'])
            if c['target']['path'] == 'weights': v = v.reshape(len(t), -1)
            out[(c['target']['node'], c['target']['path'])] = (t, v, s.get('interpolation', 'LINEAR'))
        return out

    def pose(self, clip, time):
        P = {}
        for (n, k), (t, v, how) in clip.items():
            i = min(max(np.searchsorted(t, time, 'right') - 1, 0), len(t) - 1); j = min(i + 1, len(t) - 1); f = 0 if j == i or how == 'STEP' else np.clip((time - t[i]) / (t[j] - t[i]), 0, 1); a, b = v[i], v[j]
            if k == 'rotation' and a @ b < 0: b = -b
            q = a * (1 - f) + b * f
            if k == 'rotation': q = q / np.linalg.norm(q)
            P.setdefault(n, {})[k] = q
        return P


def trs(t, q, s):
    x, y, z, w = q; R = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
    M = np.eye(4); M[:3, :3] = R * np.asarray(s); M[:3, 3] = t; return M


def skinned(P, N, J, W, bones):
    M = np.einsum('nk,nkij->nij', W, bones[J]); p = np.einsum('nij,nj->ni', M[:, :3, :3], P) + M[:, :3, 3]; n = np.einsum('nij,nj->ni', M[:, :3, :3], N); return p, n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)


class Writer:
    def __init__(self): self.b = bytearray(); self.views = []; self.acc = []
    def raw(self, data, target=None, stride=None):
        while len(self.b) % 4: self.b.append(0)
        v = dict(buffer=0, byteOffset=len(self.b), byteLength=len(data))
        if target: v['target'] = target
        if stride: v['byteStride'] = stride
        self.b += data; self.views.append(v); return len(self.views) - 1
    def add(self, a, kind=None, normalized=False, target=None, bounds=False):
        a = np.ascontiguousarray(a); k = 1 if a.ndim == 1 else a.shape[1]; kind = kind or {1: 'SCALAR', 2: 'VEC2', 3: 'VEC3', 4: 'VEC4', 16: 'MAT4'}[k]; size = a.dtype.itemsize * k; pad = -size % 4 if target == 34962 else 0
        data = a.tobytes() if not pad else np.concatenate([a, np.zeros((len(a), pad // a.dtype.itemsize), a.dtype)], 1).tobytes()
        v = self.raw(data, target, size + pad if pad else None); c = dict(bufferView=v, componentType=CODE[a.dtype], count=len(a), type=kind)
        if normalized: c['normalized'] = True
        if bounds: c['min'] = np.atleast_1d(a.min(0)).tolist(); c['max'] = np.atleast_1d(a.max(0)).tolist()
        self.acc.append(c); return len(self.acc) - 1
    def save(self, path, j):
        while len(self.b) % 4: self.b.append(0)
        j = dict(j, accessors=self.acc, bufferViews=self.views, buffers=[dict(byteLength=len(self.b))]); t = json.dumps(j, separators=(',', ':')).encode(); t += b' ' * (-len(t) % 4)
        with open(path, 'wb') as f: f.write(struct.pack('<4sII', b'glTF', 2, 28 + len(t) + len(self.b)) + struct.pack('<I4s', len(t), b'JSON') + t + struct.pack('<I4s', len(self.b), b'BIN\0') + self.b)
