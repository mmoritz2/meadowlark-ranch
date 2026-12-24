"""python3 -I tools/akhal/proud.py [glb] [black] [white]  -  the proud horse (Friesians, pegasi and that group).

Reads the finished assets/models/akhal/akhal.glb, whatever movements it holds, and writes assets/models/akhal/
akhal-proud.glb: the same 87 bones and names, the body of proud_shape.py, the hair of hair.py, the same movements; and
the two coats proud-black.webp and proud-white.webp. Run it again after every `make.py pack`. Bind pose = standing pose.

Every turn a movement gives a bone stays as it is; only the places of the joints are the new ones, and the head carries
its own constant turn. `asset.extras.places` keeps old and new places, so that assets/akhal-proud.js can do the same with
movements that come from another file."""
import sys, pathlib, json
sys.path[:0] = [str(pathlib.Path(__file__).resolve().parent)]
import numpy as np, cv2
from scipy.ndimage import gaussian_filter1d
import hair, proud_shape as ps
from glb import Glb, Writer, skinned, trs
from horse import WORK, normals
from pack import OUT, qmul, webp
from carriage import quat

SOURCE, FILE = OUT / 'akhal.glb', OUT / 'akhal-proud.glb'; unit, ease = ps.unit, ps.ease
# the dock leaves the croup lower and falls sooner; behind it the bones of the long hair, (ahead, height)
TAIL = [(-.580, 1.392), (-.672, 1.383), (-.735, 1.352), (-.780, 1.305), (-.808, 1.250), (-.822, 1.190), (-.830, 1.130), (-.836, 1.070), (-.852, .860), (-.868, .640), (-.880, .420)]
TAILS = [f'DEF-tail_0{i}' for i in range(1, 8)] + [f'DEF-tail_hair_0{i}' for i in range(1, 5)]


class Proud:
    def __init__(self, path=SOURCE):
        g = self.g = Glb(path); self.joints = g.j['skins'][0]['joints']; self.names = [g.name(i) for i in self.joints]; self.index = {n: k for k, n in enumerate(self.names)}; W = g.world(); self.W0 = np.stack([W[i] for i in self.joints]); ib = g.get(g.j['skins'][0]['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1); self.B = self.W0 @ ib
        R = self.W0[:, :3, :3]; assert np.abs(np.linalg.norm(R, axis=1) - 1).max() < 1e-4, 'a bone of the standing horse is scaled'
        self.parts = {m['name']: self.part(m['primitives'][0]) for m in g.j['meshes']}; b = self.parts['AkhalBody']; _, first, inv = np.unique(b['p'].round(6), axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); self.first, self.inv = first, inv; self.P, self.N = b['p'][first], b['n'][first]; T = inv[b['T']]; self.T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])]
        self.S = np.zeros((len(first), len(self.names))); np.add.at(self.S, (np.repeat(np.arange(len(first)), 4), b['J'][first].ravel()), b['W'][first].ravel()); self.shape()

    def part(self, pr):
        g = self.g; a = pr['attributes']; J = g.get(a['JOINTS_0'], False).astype(int); W = g.get(a['WEIGHTS_0']).astype(float); W /= W.sum(1, keepdims=True); p, n = skinned(g.get(a['POSITION']).astype(float), g.get(a['NORMAL']).astype(float), J, W, self.B); return dict(p=p, n=n, J=J, W=W, uv=g.get(a['TEXCOORD_0']), T=g.get(pr['indices']).reshape(-1, 3).astype(np.int64))

    def share(self, *words): return self.S[:, [i for i, k in enumerate(self.names) if any(w in k for w in words)]].sum(1)

    def shape(self):
        P, T, s = self.P, self.T, self.share; low, mid = ps.legs(P, self.S, self.names, T); sh = self.map = ps.Shape(); fine = np.clip(1 - 1.4 * s('lid', 'eye', 'nostril', 'ear_', 'hoof'), 0, 1) * (1 - .75 * np.clip(s('lip', 'chin'), 0, 1)); head = np.clip(s('head', 'jaw', 'cheek', 'brow', 'muzzle', 'lip', 'chin', 'lid', 'eye', 'nostril', 'ear_'), 0, 1); eye = np.array([self.at0('DEF-eye.' + q) for q in 'LR']); far = np.minimum(*[np.linalg.norm(P - e, axis=1) for e in eye]); fine = fine * ease((far - .034) / .035)
        # rounder: the ribs, the point of the hip, veins and folds go; joints, cheek and eye keep their bone
        Q = ps.smooth(P, T, fine * (.88 * (1 - head) * (1 - low) + .34 * low * (1 - head) + .62 * head), .036); Q = ps.smooth(Q, T, fine * head * .5, .018); Q = ps.bone(Q, low, mid); R, self.station = sh.points(Q, low, mid); R = ps.smooth(R, T, fine * (1 - head) * (1 - low) * .7, .022); self.low = low; self.headshare = head
        # places of the bones: along with what lies around them; the head and all on it go as one
        o = self.W0[:, :3, 3]; lowb = np.array([float(any(w + '.' in n for w in ps.LOW)) for n in self.names]); side = np.sign(o[:, 0]); legx = np.stack([np.where(side == 0, 1, side) * .16, o[:, 2]], 1); at, _ = sh.points(o, lowb, legx); self.onhead = np.array([self.under(i, 'DEF-head') for i in range(len(o))]); at[self.onhead] = sh.head(o[self.onhead])
        # tail: from the line it had (after the body moved) to the new one
        k = [self.index[n] for n in TAILS]; old = at[k].copy(); new = np.stack([np.zeros(len(k)), [q[1] for q in TAIL], [q[0] for q in TAIL]], 1); w = ease((s('tail') - .30) / .5); f = np.linspace(0, 1, 300); arc = lambda C: np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; lo, ln = arc(old), arc(new); u = f * lo[-1]; Co = np.stack([gaussian_filter1d(np.interp(u, lo, old[:, c]), 8, mode='nearest') for c in range(3)], 1); un = np.interp(u, lo, ln); Cn = np.stack([gaussian_filter1d(np.interp(un, ln, new[:, c]), 8, mode='nearest') for c in range(3)], 1); to, tn = unit(np.gradient(Co, axis=0)), unit(np.gradient(Cn, axis=0)); angle = np.unwrap(np.arctan2(tn[:, 1], tn[:, 2]) - np.arctan2(to[:, 1], to[:, 2]))
        m = np.flatnonzero(w > 0); i = np.array([np.linalg.norm(Co - q, axis=1).argmin() for q in R[m]]); d = R[m] - Co[i]; c, z = np.cos(angle[i]), np.sin(angle[i]); q = Cn[i] + np.stack([d[:, 0], d[:, 1] * c + d[:, 2] * z, d[:, 2] * c - d[:, 1] * z], 1); e = (w[m] * ease((u[i] + .02) / .07))[:, None]; R[m] = R[m] * (1 - e) + q * e; at[k] = new; at[k[0]] = new[0]
        R[:, 1] -= R[self.share('hoof') > .5, 1].min(); self.R = R; self.n, _ = ps.carry_normals(P, R, self.N, T); self.o = at; self.chain = new
        a = -np.radians(ps.HEAD['turn']) * -1; self.turn = np.array([[1, 0, 0], [0, np.cos(a), -np.sin(a)], [0, np.sin(a), np.cos(a)]]); W1 = self.W0.copy(); W1[:, :3, 3] = at; W1[self.onhead, :3, :3] = self.turn @ self.W0[self.onhead, :3, :3]; self.W1 = W1

    def at0(self, name): return self.W0[self.index[name], :3, 3]

    def under(self, k, name):
        n = self.joints[k]
        while n is not None:
            if self.g.name(n) == name: return True
            n = self.g.par.get(n)
        return False

    def local(self, W, k):
        n = self.joints[k]; p = self.g.par.get(n); up = W[self.joints.index(p)] if p in self.joints else np.eye(4); L = np.linalg.inv(up) @ W[k]; return L[:3, 3], quat(L[:3, :3])

    def small(self, name):
        """eyes, lashes and tongue go with the head"""
        q = self.parts[name]; return dict(P=self.map.head(q['p']), N=q['n'] @ self.turn.T, uv=q['uv'], J=q['J'], W=q['W'], T=q['T'])

    def hairs(self, seed=4):
        r = np.random.default_rng(seed); skin = hair.Skin(self.R, normals(self.R, self.T), self.T, self.S, self.names); o = hair.Locks(); at = lambda n: self.o[self.index[n]]; ears = (at('DEF-ear_01.L') + at('DEF-ear_01.R')) / 2; ear = self.share('ear_') > .05; crest = hair.Crest(skin, .462, ears[2] - .052, ear); self.crest = crest
        up = self.turn @ self.up_of_head(); ahead = unit(np.cross(np.array([1., 0, 0]), up)); eyes = [at('DEF-eye.L'), at('DEF-eye.R')]; poll = np.array([ears[0], ears[1], ears[2]])
        hair.mane(o, skin, crest, self.index, r); hair.ridge(o, skin, crest, self.index, r); hair.forelock(o, skin, self.index, (poll, ahead, up, np.array([1., 0, 0]), eyes), r); hair.tail(o, skin, self.index, self.chain, TAILS, r)
        legs = []
        for front in (1, 0):
            for s in 'LR':
                words = [f'DEF-{w}.{s}' for w in (('radius', 'metacarpus', 'fore_pastern', 'fore_hoof') if front else ('tibia', 'metatarsus', 'hind_pastern', 'hind_hoof'))]; share = self.S[:, [self.index[w] for w in words]].sum(1); y = np.linspace(.02, .46, 23); c = []
                for q in y: m = self.R[(share > .5) & (np.abs(self.R[:, 1] - q) < .025)]; c.append((m.min(0) + m.max(0)) / 2)
                c = np.array(c); c[:, 1] = y; c[:, 0] = gaussian_filter1d(c[:, 0], 1.5, mode='nearest'); c[:, 2] = gaussian_filter1d(c[:, 2], 1.5, mode='nearest'); legs.append((words, c))
        hair.feather(o, skin, self.index, legs, r); return o.done()

    def up_of_head(self):
        """out of the top of the skull, on the standing Akhal-Teke: square to the line from poll to nose"""
        nose = unit(self.at0('DEF-lip_upper.C') - self.at0('DEF-head')); nose[0] = 0; u = np.array([0, nose[2], -nose[1]]); return unit(u)


def movements(p):
    """every clip of the source with the new places: {name: (seconds, {(joint, path): (times, values)})}"""
    g = p.g; out = {}; number = {n: k for k, n in enumerate(p.joints)}
    old = [p.local(p.W0, k) for k in range(len(p.joints))]; new = [p.local(p.W1, k) for k in range(len(p.joints))]; size = np.where(p.onhead, ps.HEAD['size'], 1.); size[p.index['DEF-head']] = 1.
    for a in g.j['animations']:
        t_end = 0; tracks = {}
        for (n, path), (t, v, _) in g.clip(a['name']).items():
            k = number[n]; v = np.asarray(v, float); t_end = max(t_end, float(t[-1]))
            if path == 'translation': v = new[k][0] + size[k] * (v - old[k][0])
            elif path == 'rotation' and p.names[k] == 'DEF-head': q = old[k][1] * [-1, -1, -1, 1]; e = qmul(q, new[k][1]); v = qmul(v, np.repeat(e[None], len(v), 0))
            tracks[(k, path)] = (np.asarray(t, float), v)
        out[a['name']] = (t_end, tracks)
    return out, old, new


def relief(p, keep=.22, sigma=2.8):
    """the fine structure of the hair stays, folds and veins keep a fifth of their depth"""
    from paint import texels
    nm = cv2.imdecode(np.frombuffer(p.g.image(1), np.uint8), cv2.IMREAD_COLOR)[..., ::-1].astype(np.float32) / 127.5 - 1; b = p.parts['AkhalBody']; t, _ = texels(b['T'], b['uv'][b['T']], nm.shape[0]); on = (t >= 0).astype(np.float32); f = lambda a: cv2.GaussianBlur(a, (0, 0), sigma); w = f(on) + 1e-4; low = np.dstack([f(nm[..., k] * on) / w for k in range(2)]); xy = (nm[..., :2] - low) * .9 + low * keep; z = np.sqrt(np.maximum(1 - (xy ** 2).sum(2), .05)); q = np.dstack([xy, z]); q /= np.linalg.norm(q, axis=2, keepdims=True); return ((q * .5 + .5) * 255 + .5).astype(np.uint8)


def write(p, path=FILE):
    g = p.g; w = Writer(); clips, old, new = movements(p); nodes = []
    for k, n in enumerate(p.joints):
        t, q = new[k]; d = dict(name=p.names[k], translation=[round(float(x), 7) for x in t], rotation=[round(float(x), 7) for x in q]); ch = [p.joints.index(c) for c in g.j['nodes'][n].get('children', []) if c in p.joints]
        if ch: d['children'] = ch
        nodes.append(d)
    roots = [k for k, n in enumerate(p.joints) if g.par.get(n) not in p.joints]; V, I = 34962, 34963; f32 = lambda a: np.asarray(a, np.float32); lo = np.array([-.5, -.05, -1.35]); span = 2.95
    def weights(W): q = np.round(W / W.sum(1, keepdims=True) * 65535).astype(np.int64); q[np.arange(len(q)), q.argmax(1)] += 65535 - q.sum(1); return q.astype(np.uint16)
    def skin_mesh(d): return dict(POSITION=w.add(f32(d['P']), target=V, bounds=True), NORMAL=w.add(np.round(unit(d['N']) * 32767).astype(np.int16), normalized=True, target=V), TEXCOORD_0=w.add(f32(d['uv']), target=V), **(dict(TANGENT=w.add(np.round(np.c_[d['X'], np.ones(len(d['X']))] * 127).astype(np.int8), normalized=True, target=V)) if 'X' in d else {}), JOINTS_0=w.add(np.asarray(d['J'], np.uint8), target=V), WEIGHTS_0=w.add(weights(d['W']), normalized=True, target=V))
    index = lambda T: w.add(np.asarray(T).reshape(-1).astype(np.uint16 if np.max(T) < 65535 else np.uint32), target=I); meshes = []; counts = {}
    def mesh(name, attributes, T, material, extras=None): meshes.append(dict(name=name, primitives=[dict(attributes=attributes, indices=index(T), material=material)], **(dict(extras=extras) if extras else {}))); counts[name] = len(T)
    b = p.parts['AkhalBody']; a = skin_mesh(dict(P=p.R[p.inv], N=p.n[p.inv], uv=b['uv'], J=b['J'], W=b['W']))
    for n in ('AkhalBody', 'AkhalBodyMiddle', 'AkhalBodyFar'): mesh(n, a, p.parts[n]['T'], 0)
    mesh('AkhalEyes', skin_mesh(p.small('AkhalEyes')), p.parts['AkhalEyes']['T'], 1); mesh('AkhalLashes', skin_mesh(p.small('AkhalLashes')), p.parts['AkhalLashes']['T'], 2); mesh('AkhalTongue', skin_mesh(p.small('AkhalTongue')), p.parts['AkhalTongue']['T'], 4)
    h = p.hair = p.hairs(); at = skin_mesh(h); at['_HANG'] = w.add(np.dstack([np.round(h['hang'] * 255), h['role']])[0].astype(np.uint8), target=V); steps = [int(np.searchsorted(h['rank'], q, 'right')) for q in (.62, .34)]; mesh('ProudHair', at, h['T'], 3, dict(middle=steps[0], far=steps[1]))
    ib = np.linalg.inv(p.W1).transpose(0, 2, 1).reshape(-1, 16); skin = dict(joints=list(range(len(p.joints))), inverseBindMatrices=w.add(f32(ib), 'MAT4'), name='Proud'); first = len(nodes); nodes += [dict(name=m['name'], mesh=i, skin=0) for i, m in enumerate(meshes)]
    images, textures = [], []
    def picture(data, name): images.append(dict(name=name, mimeType='image/webp', bufferView=w.raw(data))); textures.append(dict(sampler=0, extensions=dict(EXT_texture_webp=dict(source=len(images) - 1)))); return len(textures) - 1
    tex = [picture(webp(relief(p), 84), 'coat relief'), picture(g.image(3), 'lashes'), picture(g.image(4), 'tongue'), picture(webp(s := hair.picture(), 86), 'strands')]; cv2.imwrite(str(WORK / 'proud-strands.png'), s[..., [2, 1, 0, 3]]); mat = lambda name, **k: dict(name=name, **k)
    materials = [mat('AkhalCoat', pbrMetallicRoughness=dict(metallicFactor=0, roughnessFactor=.6), normalTexture=dict(index=tex[0])), mat('AkhalEye', pbrMetallicRoughness=dict(baseColorFactor=[.12, .06, .03, 1], metallicFactor=0, roughnessFactor=.3)), mat('AkhalLash', alphaMode='MASK', alphaCutoff=.3, doubleSided=True, pbrMetallicRoughness=dict(baseColorTexture=dict(index=tex[1]), metallicFactor=0, roughnessFactor=.6)), mat('ProudHair', alphaMode='MASK', alphaCutoff=.18, doubleSided=True, pbrMetallicRoughness=dict(baseColorTexture=dict(index=tex[3]), metallicFactor=0, roughnessFactor=.5)), mat('AkhalTongueSkin', pbrMetallicRoughness=dict(baseColorFactor=[.35, .3, .3, 1], baseColorTexture=dict(index=tex[2]), metallicFactor=0, roughnessFactor=.4))]
    anims, times = [], {}
    for name, (_, tracks) in clips.items():
        s_, c = [], []
        for (k, path_), (t, v) in tracks.items():
            key = t.tobytes()
            if key not in times: times[key] = w.add(f32(t), 'SCALAR', bounds=True)
            s_.append(dict(input=times[key], output=w.add(f32(v)), interpolation='LINEAR')); c.append(dict(sampler=len(s_) - 1, target=dict(node=k, path=path_)))
        anims.append(dict(name=name, samplers=s_, channels=c))
    r7 = lambda a: [round(float(x), 6) for x in a]; places = dict(size=ps.HEAD['size'], head='DEF-head', onHead=[p.names[k] for k in range(len(p.names)) if p.onhead[k] and p.names[k] != 'DEF-head'], turn=r7(qmul(old[p.index['DEF-head']][1] * [-1, -1, -1, 1], new[p.index['DEF-head']][1])), old={n: r7(old[k][0]) for k, n in enumerate(p.names)}, new={n: r7(new[k][0]) for k, n in enumerate(p.names)})
    w.save(path, dict(asset=dict(version='2.0', generator='tools/akhal/proud.py', copyright=g.j['asset']['copyright'], extras=dict(places=places)), extensionsUsed=['EXT_texture_webp', 'KHR_mesh_quantization'], extensionsRequired=['EXT_texture_webp', 'KHR_mesh_quantization'], scene=0, scenes=[dict(nodes=roots + list(range(first, len(nodes))))], nodes=nodes, meshes=meshes, skins=[skin], materials=materials, images=images, textures=textures, samplers=[dict(magFilter=9729, minFilter=9987, wrapS=33071, wrapT=33071)], animations=anims))
    print(path, round(path.stat().st_size / 1e6, 2), 'MB', counts, 'hair points', len(h['P']), 'fewer', steps, 'height', round(float(p.R[:, 1].max()), 3))


if __name__ == '__main__':
    p = Proud(); what = sys.argv[1:] or ['glb', 'black', 'white']
    if "glb" in what: write(p)
    else: p.hairs()
    for k in ('black', 'white'):
        if k in what: import proud_coat; proud_coat.paint(p, k)
