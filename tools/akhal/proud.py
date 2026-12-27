"""python3 -I tools/akhal/proud.py [glb] [black] [white]  -  the proud horse (Friesians, pegasi and that group).

Reads the standing horse of stand.py (first horse outside the repo, new mouth) and writes assets/models/akhal/akhal-proud.glb: the same 87 bones and
names, the body of proud_shape.py, the hair of hair.py; and the two coats proud-black.webp and proud-white.webp. Run it
again after every `make.py pack`, and raise PROUD_BUILD in assets/akhal-proud.js. Bind pose = standing pose.

No movements inside: assets/akhal-motion.js plays them as turns away from the standing horse, so he keeps his own arch in
every gait. The bones keep their directions, only the joints have new places; the head alone has a turn of its own."""
import sys, pathlib, json
sys.path[:0] = [str(pathlib.Path(__file__).resolve().parent)]
import numpy as np, cv2
from scipy.ndimage import gaussian_filter1d
import hair, proud_shape as ps
from glb import Glb, Writer, skinned, trs
from horse import WORK, normals
from stand import Stand, FIRST
from pack import OUT, webp
from carriage import quat

FILE = OUT / 'akhal-proud.glb'; unit, ease = ps.unit, ps.ease
# the dock leaves the croup lower and falls sooner; behind it the bones of the long hair, (ahead, height)
TAIL = [(-.580, 1.392), (-.672, 1.383), (-.735, 1.352), (-.780, 1.305), (-.808, 1.250), (-.822, 1.190), (-.830, 1.130), (-.836, 1.070), (-.852, .860), (-.868, .640), (-.880, .420)]
OPEN = 10.                                       # degrees that the upper lid stands higher than the Akhal-Teke's
TAILS = [f'DEF-tail_0{i}' for i in range(1, 8)] + [f'DEF-tail_hair_0{i}' for i in range(1, 5)]


class Proud(Stand):
    lids, dock = OPEN, .12                       # degrees that the upper lid stands higher; from where on the skin of the dock has the colour of the hair

    def __init__(self, **how): super().__init__(**how); self.shape()

    def shape(self):
        a = np.radians(ps.HEAD['turn']); self.turn = np.array([[1, 0, 0], [0, np.cos(a), -np.sin(a)], [0, np.sin(a), np.cos(a)]])
        P, T, s = self.P, self.T, self.share; low, mid = ps.legs(P, self.S, self.names, T); sh = self.map = ps.Shape(); fine = np.clip(1 - 1.4 * s('lid', 'eye', 'nostril', 'ear_', 'hoof'), 0, 1) * (1 - .75 * np.clip(s('lip', 'chin'), 0, 1)); head = np.clip(s('head', 'jaw', 'cheek', 'brow', 'muzzle', 'lip', 'chin', 'lid', 'eye', 'nostril', 'ear_'), 0, 1); eye = np.array([self.at0('DEF-eye.' + q) for q in 'LR']); far = np.minimum(*[np.linalg.norm(P - e, axis=1) for e in eye]); fine = fine * ease((far - .034) / .035)
        # rounder: the ribs, the point of the hip, veins and folds go; joints, cheek and eye keep their bone
        Q = ps.smooth(P, T, fine * (.88 * (1 - head) * (1 - low) + .34 * low * (1 - head) + .62 * head), .036); Q = ps.smooth(Q, T, fine * head * .5, .018); near, self.quiet = self.face(head, far); Q = ps.smooth(Q, T, near * .90, .024); Q = ps.smooth(Q, T, near * .60, .016); Q = ps.bone(Q, low, mid); R, self.station = sh.points(Q, low, mid); R = ps.smooth(R, T, fine * (1 - head) * (1 - low) * .7, .022); R = ps.lines(R, normals(R, T), low, head); self.low = low; self.headshare = head
        # places of the bones: along with what lies around them; the head and all on it go as one
        o = self.W0[:, :3, 3]; lowb = np.array([float(any(w + '.' in n for w in ps.LOW)) for n in self.names]); side = np.sign(o[:, 0]); legx = np.stack([np.where(side == 0, 1, side) * .16, o[:, 2]], 1); at, _ = sh.points(o, lowb, legx); self.onhead = np.array([self.under(i, 'DEF-head') for i in range(len(o))]); at[self.onhead] = sh.head(o[self.onhead])
        # tail: from the line it had (after the body moved) to the new one
        R = self.tail(R, at, TAIL)
        floor = R[self.share('hoof') > .5, 1].min(); R[:, 1] -= floor; self.o = at; R = self.opened(R, self.S); self.R = R; carried, own = ps.carry_normals(P, R, self.N, T); self.n = unit(own + (carried - own) * (1 - self.quiet)[:, None]); W1 = self.W0.copy(); W1[:, :3, 3] = at; W1[self.onhead, :3, :3] = self.turn @ self.W0[self.onhead, :3, :3]; self.W1 = W1

    def face(self, head, far):
        """round the eye, but not on its lids: where the hard furrow over the inner corner goes; and how much of the maker's finer
        normals is left out on the face: nearly all of them there, half of the ropes of vein between eye, nostril and mouth"""
        s = self.share; near = head * ease((far - .026) / .012) * (1 - np.clip(s('ear_', 'lid') * 1.5, 0, 1)) * (1 - ease((far - .085) / .060)); e = (self.at0('DEF-eye.L') + self.at0('DEF-eye.R')) / 2; m = self.at0('DEF-lip_corner.L'); d = self.P - e; along = (d[:, 1] * (m[1] - e[1]) + d[:, 2] * (m[2] - e[2])) / ((m[1] - e[1]) ** 2 + (m[2] - e[2]) ** 2)
        side = head * ease((along - .10) / .20) * (1 - ease((along - .95) / .15)) * ease((np.abs(self.P[:, 0]) - .012) / .02) * (1 - np.clip(2 * s('lip', 'nostril', 'lid'), 0, 1)); return near, np.clip(.85 * near + .58 * side, 0, .9)

    def tail(self, R, at, line):
        """dock and bones of the tail from the line they had to a new one, (ahead, height)"""
        k = [self.index[n] for n in TAILS]; old = at[k].copy(); new = np.stack([np.zeros(len(k)), [q[1] for q in line], [q[0] for q in line]], 1); w = ease((self.share('tail') - .30) / .5); f = np.linspace(0, 1, 300); arc = lambda C: np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; lo, ln = arc(old), arc(new); u = f * lo[-1]; Co = np.stack([gaussian_filter1d(np.interp(u, lo, old[:, c]), 8, mode='nearest') for c in range(3)], 1); un = np.interp(u, lo, ln); Cn = np.stack([gaussian_filter1d(np.interp(un, ln, new[:, c]), 8, mode='nearest') for c in range(3)], 1); to, tn = unit(np.gradient(Co, axis=0)), unit(np.gradient(Cn, axis=0)); angle = np.unwrap(np.arctan2(tn[:, 1], tn[:, 2]) - np.arctan2(to[:, 1], to[:, 2]))
        m = np.flatnonzero(w > 0); i = np.array([np.linalg.norm(Co - q, axis=1).argmin() for q in R[m]]); d = R[m] - Co[i]; c, z = np.cos(angle[i]), np.sin(angle[i]); q = Cn[i] + np.stack([d[:, 0], d[:, 1] * c + d[:, 2] * z, d[:, 2] * c - d[:, 1] * z], 1); e = (w[m] * ease((u[i] + .02) / .07))[:, None]; R[m] = R[m] * (1 - e) + q * e; at[k] = new; at[k[0]] = new[0]; self.chain = new; return R

    def opened(self, X, S, more=0.):
        """a gentle, awake eye: the upper lid turns about the middle of the eyeball, away from where it goes when it shuts"""
        X = X.copy()
        for q, sign in (('L', 1), ('R', -1)):
            k = self.index['DEF-lid_upper.' + q]; c = self.o[self.index['DEF-eye.' + q]]; axis = self.turn @ self.W0[k, :3, 0] * sign; a = np.radians(self.lids + more) * S[:, k]; d = X - c; co, si = np.cos(a)[:, None], np.sin(a)[:, None]; m = S[:, k] > 0; X[m] = (c + d * co + np.cross(axis, d) * si + axis * (d @ axis)[:, None] * (1 - co))[m]
        return X

    def lashes(self):
        """two of three, shorter, lifted off the ball: a fine dark line along the edge of the lid"""
        d = self.small('AkhalLashes'); P = d['P'].copy(); S = np.zeros((len(P), len(self.names))); np.add.at(S, (np.repeat(np.arange(len(P)), 4), d['J'].ravel()), d['W'].ravel()); L = P.reshape(-1, 4, 3, 3); assert len(P) % 12 == 0; root = L[:, :1]
        for i in range(len(L)):
            q = 'L' if L[i, 0, 0, 0] > 0 else 'R'; k = self.index['DEF-lid_upper.' + q]; axis = self.turn @ self.W0[k, :3, 0] * (1 if q == 'L' else -1); a = np.radians([0, 26, 36, 42])[:, None, None]; v = (L[i] - root[i]) * .58; mid = v.mean(1, keepdims=True); v = mid + (v - mid) * np.array([.9, .7, .5, .3])[:, None, None]; L[i] = root[i] * [1, 1, 1] + v * np.cos(a) + np.cross(axis, v) * np.sin(a) + axis * (v @ axis)[..., None] * (1 - np.cos(a))
        P = self.opened(L.reshape(-1, 3), np.minimum(S, 1)); keep = np.arange(len(L)) % 3 != 1; T = d['T'][keep[d['T'][:, 0] // 12]]; use = np.unique(T); new = np.full(len(P), -1); new[use] = np.arange(len(use)); return dict(P=P[use], N=d['N'][use], uv=d['uv'][use], J=d['J'][use], W=d['W'][use], T=new[T])

    def facing(self, T):
        """no triangle of the new muzzle looks inward, in any of the three bodies"""
        P, N = self.R[self.inv], self.n[self.inv]; f = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); m = self.mouth['skin'][T].all(1) & ((f * N[T].sum(1)).sum(1) < 0); return np.where(m[:, None], T[:, ::-1], T)

    def local(self, W, k):
        n = self.joints[k]; p = self.g.par.get(n); up = W[self.joints.index(p)] if p in self.joints else np.eye(4); L = np.linalg.inv(up) @ W[k]; return L[:3, 3], quat(L[:3, :3])

    def keeps(self):
        """how much of the folds and of the fine hair in the maker's relief stays, for every point; nothing of the old mouth"""
        new = self.mouth_skin * (self.share('lip', 'chin', 'muzzle', 'nostril', 'jaw', 'cheek', 'head') > .5); return .22 * (1 - new), .9 - .6 * new

    def small(self, name):
        """eyes, lashes and tongue go with the head"""
        q = self.parts[name]; return dict(P=self.map.head(q['p']), N=q['n'] @ self.turn.T, uv=q['uv'], J=q['J'], W=q['W'], T=q['T'])

    def hairs(self, seed=4):
        r = np.random.default_rng(seed); skin = hair.Skin(self.R, normals(self.R, self.T), self.T, self.S, self.names); o = hair.Locks(); at = lambda n: self.o[self.index[n]]; ears = (at('DEF-ear_01.L') + at('DEF-ear_01.R')) / 2; ear = self.share('ear_') > .05; crest = hair.Crest(skin, .462, ears[2] - .052, ear); self.crest = crest
        up = self.turn @ self.up_of_head(); ahead = unit(np.cross(np.array([1., 0, 0]), up)); eyes = [at('DEF-eye.L'), at('DEF-eye.R')]; poll = np.array([ears[0], ears[1], ears[2]])
        hair.mane(o, skin, crest, self.index, r); hair.ridge(o, skin, crest, self.index, r); hair.forelock(o, skin, self.index, (poll, ahead, up, np.array([1., 0, 0]), eyes), r); hair.tail(o, skin, self.index, self.chain, TAILS, r)
        hair.feather(o, skin, self.index, self.legs(), r); return o.done()

    def legs(self, top=.46):
        """for the long hair over the hooves: the bones of each leg and the line down its middle"""
        legs = []
        for front in (1, 0):
            for s in 'LR':
                words = [f'DEF-{w}.{s}' for w in (('radius', 'metacarpus', 'fore_pastern', 'fore_hoof') if front else ('tibia', 'metatarsus', 'hind_pastern', 'hind_hoof'))]; share = self.S[:, [self.index[w] for w in words]].sum(1); y = np.arange(.02, top + .001, .02); c = []
                for q in y: m = self.R[(share > .5) & (np.abs(self.R[:, 1] - q) < .025)]; c.append((m.min(0) + m.max(0)) / 2)
                c = np.array(c); c[:, 1] = y; c[:, 0] = gaussian_filter1d(c[:, 0], 1.5, mode='nearest'); c[:, 2] = gaussian_filter1d(c[:, 2], 1.5, mode='nearest'); legs.append((words, c))
        return legs

    def ahead_of_head(self): return unit(np.cross(np.array([1., 0, 0]), self.turn @ self.up_of_head()))

    def up_of_head(self):
        """out of the top of the skull, on the standing Akhal-Teke: square to the line from poll to nose"""
        nose = unit(self.at0('DEF-lip_upper.C') - self.at0('DEF-head')); nose[0] = 0; u = np.array([0, nose[2], -nose[1]]); return unit(u)


def relief(p, sigma=2.8):
    """the fine structure of the hair stays; of folds and veins only as much as `keeps` says for that place"""
    from paint import texels
    nm = cv2.imdecode(np.frombuffer(p.g.image(1), np.uint8), cv2.IMREAD_COLOR)[..., ::-1].astype(np.float32) / 127.5 - 1; b = p.parts['AkhalBody']; t, bary = texels(b['T'], b['uv'][b['T']], nm.shape[0]); on = (t >= 0).astype(np.float32); f = lambda a: cv2.GaussianBlur(a, (0, 0), sigma); w = f(on) + 1e-4; low = np.dstack([f(nm[..., k] * on) / w for k in range(2)]); fine = np.zeros_like(on); fold = np.zeros_like(on); V = p.inv[b['T']][t[t >= 0]]
    for m, q in zip((fold, fine), p.keeps()): m[t >= 0] = (bary[t >= 0] * q[V]).sum(1)
    xy = (nm[..., :2] - low) * fine[..., None] + low * fold[..., None]; z = np.sqrt(np.maximum(1 - (xy ** 2).sum(2), .05)); q = np.dstack([xy, z]); q /= np.linalg.norm(q, axis=2, keepdims=True); return ((q * .5 + .5) * 255 + .5).astype(np.uint8)


def write(p, path=FILE):
    g = p.g; w = Writer(); new = [p.local(p.W1, k) for k in range(len(p.joints))]; nodes = []
    for k, n in enumerate(p.joints):
        t, q = new[k]; d = dict(name=p.names[k], translation=[round(float(x), 7) for x in t], rotation=[round(float(x), 7) for x in q]); ch = [p.joints.index(c) for c in g.j['nodes'][n].get('children', []) if c in p.joints]
        if ch: d['children'] = ch
        nodes.append(d)
    roots = [k for k, n in enumerate(p.joints) if g.par.get(n) not in p.joints]; V, I = 34962, 34963; f32 = lambda a: np.asarray(a, np.float32); lo = np.array([-.5, -.05, -1.35]); span = 2.95
    def weights(W): q = np.round(W / W.sum(1, keepdims=True) * 65535).astype(np.int64); q[np.arange(len(q)), q.argmax(1)] += 65535 - q.sum(1); return q.astype(np.uint16)
    def skin_mesh(d): return dict(POSITION=w.add(f32(d['P']), target=V, bounds=True), NORMAL=w.add(np.round(unit(d['N']) * 32767).astype(np.int16), normalized=True, target=V), TEXCOORD_0=w.add(np.round(np.clip(d['uv'], 0, 1) * 65535).astype(np.uint16), normalized=True, target=V), **(dict(TANGENT=w.add(np.round(np.c_[d['X'], np.ones(len(d['X']))] * 127).astype(np.int8), normalized=True, target=V)) if 'X' in d else {}), JOINTS_0=w.add(np.asarray(d['J'], np.uint8), target=V), WEIGHTS_0=w.add(weights(d['W']), normalized=True, target=V))
    index = lambda T: w.add(np.asarray(T).reshape(-1).astype(np.uint16 if np.max(T) < 65535 else np.uint32), target=I); meshes = []; counts = {}
    def mesh(name, attributes, T, material, extras=None): meshes.append(dict(name=name, primitives=[dict(attributes=attributes, indices=index(T), material=material)], **(dict(extras=extras) if extras else {}))); counts[name] = len(T)
    b = p.parts['AkhalBody']; a = skin_mesh(dict(P=p.R[p.inv], N=p.n[p.inv], uv=b['uv'], J=b['J'], W=b['W']))
    for n in ('AkhalBody', 'AkhalBodyMiddle', 'AkhalBodyFar'): mesh(n, a, p.facing(p.parts[n]['T']), 0)
    ball = p.small('AkhalEyes'); mid = np.array([p.o[p.index['DEF-eye.' + ('L' if x > 0 else 'R')]] for x in ball['P'][:, 0]]); ball['P'] = mid + (ball['P'] - mid) * 1.035; mesh('AkhalEyes', skin_mesh(ball), ball['T'], 1); lash = p.lashes(); mesh('AkhalLashes', skin_mesh(lash), lash['T'], 2); mesh('AkhalTongue', skin_mesh(p.small('AkhalTongue')), p.parts['AkhalTongue']['T'], 4)
    h = p.hair = p.hairs(); at = skin_mesh(h); at['_HANG'] = w.add(np.dstack([np.round(h['hang'] * 255), h['role']])[0].astype(np.uint8), target=V); steps = [int(np.searchsorted(h['rank'], q, 'right')) for q in (.62, .34)]; mesh('ProudHair', at, h['T'], 3, dict(middle=steps[0], far=steps[1]))
    ib = np.linalg.inv(p.W1).transpose(0, 2, 1).reshape(-1, 16); skin = dict(joints=list(range(len(p.joints))), inverseBindMatrices=w.add(f32(ib), 'MAT4'), name='Proud'); first = len(nodes); nodes += [dict(name=m['name'], mesh=i, skin=0) for i, m in enumerate(meshes)]
    images, textures = [], []
    def picture(data, name): images.append(dict(name=name, mimeType='image/webp', bufferView=w.raw(data))); textures.append(dict(sampler=0, extensions=dict(EXT_texture_webp=dict(source=len(images) - 1)))); return len(textures) - 1
    tex = [picture(webp(relief(p), 84), 'coat relief'), picture(g.image(3), 'lashes'), picture(g.image(4), 'tongue'), picture(webp(s := hair.picture(), 86), 'strands')]; cv2.imwrite(str(WORK / 'proud-strands.png'), s[..., [2, 1, 0, 3]]); mat = lambda name, **k: dict(name=name, **k)
    shine = dict(metallicFactor=0, roughnessFactor=.6)
    if hasattr(p, 'gloss'): shine = dict(metallicRoughnessTexture=dict(index=picture(webp(p.gloss(), 80), 'coat gloss and metal')))
    materials = [mat('AkhalCoat', pbrMetallicRoughness=shine, normalTexture=dict(index=tex[0])), mat('AkhalEye', pbrMetallicRoughness=dict(baseColorFactor=[.12, .06, .03, 1], metallicFactor=0, roughnessFactor=.3)), mat('AkhalLash', alphaMode='MASK', alphaCutoff=.3, doubleSided=True, pbrMetallicRoughness=dict(baseColorTexture=dict(index=tex[1]), metallicFactor=0, roughnessFactor=.6)), mat('ProudHair', alphaMode='MASK', alphaCutoff=.18, doubleSided=True, pbrMetallicRoughness=dict(baseColorTexture=dict(index=tex[3]), metallicFactor=0, roughnessFactor=.5)), mat('AkhalTongueSkin', pbrMetallicRoughness=dict(baseColorFactor=[.35, .3, .3, 1], baseColorTexture=dict(index=tex[2]), metallicFactor=0, roughnessFactor=.4))]
    w.save(path, dict(asset=dict(version='2.0', generator='tools/akhal/proud.py', copyright=g.j['asset']['copyright']), extensionsUsed=['EXT_texture_webp', 'KHR_mesh_quantization'], extensionsRequired=['EXT_texture_webp', 'KHR_mesh_quantization'], scene=0, scenes=[dict(nodes=roots + list(range(first, len(nodes))))], nodes=nodes, meshes=meshes, skins=[skin], materials=materials, images=images, textures=textures, samplers=[dict(magFilter=9729, minFilter=9987, wrapS=33071, wrapT=33071)]))
    print(path, round(path.stat().st_size / 1e6, 2), 'MB', counts, 'hair points', len(h['P']), 'fewer', steps, 'height', round(float(p.R[:, 1].max()), 3))


if __name__ == '__main__':
    p = Proud(); what = sys.argv[1:] or ['glb', 'black', 'white']
    if "glb" in what: write(p)
    else: p.hairs()
    for k in ('black', 'white'):
        if k in what: import proud_coat; proud_coat.paint(p, k)
