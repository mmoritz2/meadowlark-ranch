"""Filmstrips of a movement without the game: the horse in his own coat, several moments beside each other."""
import sys, pathlib
import numpy as np, cv2
import look
from horse import normals, WORK


class Film:
    def __init__(self, rig):
        g = self.g = rig.g; self.r = rig; rd = lambda k: cv2.imdecode(np.frombuffer(g.image(k), np.uint8), cv2.IMREAD_COLOR)[..., ::-1].astype(np.float32) / 255; rm = rd(2); self.coat = dict(rgb=np.clip(cv2.resize(rd(0), (1024, 1024), interpolation=cv2.INTER_AREA) * 1.15, 0, 1), normal=cv2.resize(rd(1), (1024, 1024), interpolation=cv2.INTER_AREA), nscale=.6, rough=np.clip(cv2.resize(rm[..., 1], (1024, 1024)), .45, 1), metal=0.)
        self.parts = []
        for m in g.j['meshes']:
            if m['name'] in ('AkhalBodyMiddle', 'AkhalBodyFar', 'AkhalLashes', 'AkhalTongue'): continue
            q = m['primitives'][0]; a = {k: g.get(v) for k, v in q['attributes'].items()}; W = a['WEIGHTS_0'] / a['WEIGHTS_0'].sum(1, keepdims=True); self.parts.append(dict(name=m['name'], P=a['POSITION'].astype(float), uv=a['TEXCOORD_0'].astype(float), J=a['JOINTS_0'].astype(int), W=W, T=g.get(q['indices']).reshape(-1, 3).astype(np.int64)))
        im = cv2.imdecode(np.frombuffer(g.image([i['name'] for i in g.j['images']].index('strands')), np.uint8), cv2.IMREAD_UNCHANGED).astype(np.float32) / 255; self.hair = im

    def picture(self, M, eye, at, fov, size, aa=1, lift=0., ground=0.):
        """M: the 87 world matrices; `ground`: how far the ground has gone by"""
        from glb import skinned
        out = [self.floor(ground)]
        for q in self.parts:
            P = skinned(q['P'], q['P'], q['J'], q['W'], M @ self.r.ib)[0] + [0, lift, 0]; d = dict(p=P, n=normals(P, q['T']), i=q['T'], uv=q['uv'], two=True)
            if q['name'] == 'AkhalBody': d.update(self.coat, two=False)
            elif q['name'] == 'AkhalEyes': d.update(rgb=(.01, .008, .006), rough=.15)
            else: d.update(rgb=self.hair[..., 2::-1], cut=(self.hair[..., 3], .35), rough=.7)
            out.append(d)
        return look.shot(out, eye, at, fov, size=size, aa=aa)

    def floor(self, gone):
        """a strip of ground with a mark every half metre"""
        z = np.linspace(-3, 3, 61); P = np.array([[x, 0, q] for q in z for x in (-1.6, 1.6)]); T = np.array([t for i in range(60) for t in ([2 * i, 2 * i + 2, 2 * i + 1], [2 * i + 1, 2 * i + 2, 2 * i + 3])]); im = np.full((64, 8, 3), (.46, .50, .33), np.float32); im[:4] = (.36, .40, .25); return dict(p=P, n=np.tile([0, 1., 0], (len(P), 1)), i=T, uv=np.c_[(P[:, 0] + 1.6) / 3.2, (P[:, 2] + gone) / .5], rgb=im, rough=.95, two=True)

    def strip(self, moments, columns=4, view='side', size=(520, 400), aa=1, marks=None):
        """moments: list of (label, matrices, lift, how far the ground has gone by)"""
        V = dict(side=((6.4, 1.15, .22), (0, 1.02, .22), 25), left=((-6.4, 1.15, .22), (0, 1.02, .22), 25), front=((.35, 1.35, 6.2), (0, 1.05, .2), 22), behind=((-.35, 1.35, -6.2), (0, 1.05, -.1), 22), three=((4.0, 1.5, 4.6), (0, 1.02, .2), 25), top=((.01, 6.4, .2), (0, 1.0, .25), 25)); out = []
        for label, M, lift, gone in moments: im = self.picture(M, *V[view], size, aa, lift, gone).copy(); cv2.putText(im, label, (10, 24), cv2.FONT_HERSHEY_SIMPLEX, .55, (20, 20, 20), 1, cv2.LINE_AA); out.append(im)
        return look.grid([out[i:i + columns] for i in range(0, len(out), columns)])


def save(path, im, q=90): cv2.imwrite(str(path), im[..., ::-1], [cv2.IMWRITE_JPEG_QUALITY, q])
