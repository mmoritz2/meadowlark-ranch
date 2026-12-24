"""The small file of the game: body in three steps, eyes, lashes, tongue, tail, 87 bones, a standing pose and one stride
each of the author's own trot and gallop. Metres, +Z forward, +Y up, left of the horse on +X."""
import json, io, hashlib, pathlib
import numpy as np, cv2
from PIL import Image
from glb import Writer, skinned
from horse import WORK, normals
from thin import thin
import carriage, locks, motion_walk, paint, soft

OUT = pathlib.Path(__file__).resolve().parents[2] / 'assets/models/akhal'
qmul = lambda a, b: np.stack([a[..., 3] * b[..., 0] + a[..., 0] * b[..., 3] + a[..., 1] * b[..., 2] - a[..., 2] * b[..., 1], a[..., 3] * b[..., 1] - a[..., 0] * b[..., 2] + a[..., 1] * b[..., 3] + a[..., 2] * b[..., 0], a[..., 3] * b[..., 2] + a[..., 0] * b[..., 1] - a[..., 1] * b[..., 0] + a[..., 2] * b[..., 3], a[..., 3] * b[..., 3] - a[..., 0] * b[..., 0] - a[..., 1] * b[..., 1] - a[..., 2] * b[..., 2]], -1)
turn = lambda axis, a: np.concatenate([np.outer(np.sin(np.atleast_1d(a) / 2), axis), np.cos(np.atleast_1d(a) / 2)[:, None]], 1)


def mean_rotation(v): v = v * np.sign(v @ v[0])[:, None]; q = np.linalg.eigh(v.T @ v)[1][:, -1]; return q * np.sign(q[3] if abs(q[3]) > 1e-9 else 1)


def standing(g):
    """square on four feet as in the author's 'Chewing', neck, head and mouth as he carries them on average in his 'Trot'"""
    P = g.pose(g.clip('Chewing'), 0); trot = g.clip('Trot'); own = lambda n: any(k in n for k in ('neck', 'head', 'jaw', 'lip', 'chin', 'larynx', 'eye', 'lid', 'ear_', 'brow', 'cheek', 'muzzle', 'nostril', 'tongue', 'tail'))
    for (n, k), (t, v, _) in trot.items():
        if k in ('translation', 'rotation', 'scale') and own(g.name(n)): v = v[:-1] if len(v) > 3 else v; P.setdefault(n, {})[k] = mean_rotation(v) if k == 'rotation' else v.mean(0)
    return P


def straighten(g, pose):
    """the author's horse carries his head a hand's breadth to the left of his chest: turns for the lowest neck bones and
    the head that bring it over the middle again, the same in every movement"""
    W = g.world(pose); at = lambda n: W[g.node(n)][:3, 3]; lean = np.arctan2(at('DEF-head')[0] - at('DEF-neck_02')[0], at('DEF-head')[1] - at('DEF-neck_02')[1]); out = {}
    for n, a in (('DEF-neck_01', .35 * lean), ('DEF-neck_02', .75 * lean), ('DEF-head', -1.10 * lean)):
        i = g.node(n); R = W[g.par[i]][:3, :3]; R = R / np.linalg.norm(R, axis=0); axis = R.T @ np.array([0, 0, 1.]); out[i] = turn(axis, a)[0]   # +z turn takes the top to the horse's right
    return out


def apply(fix, pose):
    for i, q in fix.items():
        if i in pose and 'rotation' in pose[i]: pose[i]['rotation'] = qmul(q, np.asarray(pose[i]['rotation'], float))
    return pose


def stride(g, name, frames, fix):
    """one stride of a movement the author repeats four times; the last picture equals the first"""
    out = {}
    for (n, k), (t, v, how) in g.clip(name).items():
        if k == 'weights': continue
        v = np.asarray(v, float)
        if len(v) <= frames: v = np.repeat(v[:1], frames + 1, 0)
        else:
            v = v[:frames + 1].copy(); d = v[-1] * (np.sign(v[-1] @ v[0]) if k == 'rotation' else 1) - v[0]
            if k == 'rotation':
                for i in range(1, len(v)): v[i] *= np.sign(v[i] @ v[i - 1]) or 1
                d = v[-1] * np.sign(v[-1] @ v[0]) - v[0]
            v = v - np.linspace(0, 1, len(v))[:, None] * d
            if k == 'rotation': v /= np.linalg.norm(v, axis=1, keepdims=True)
        if k == 'rotation' and n in fix: v = qmul(np.repeat(fix[n][None], len(v), 0), v)
        out[(n, k)] = v
    return out


def carried(g, clip, moves):
    """a movement with the neck set higher: the same small moves on top of every picture of it"""
    out = dict(clip); base = lambda n, k: np.asarray(g.j['nodes'][n].get(k, dict(translation=[0, 0, 0], rotation=[0, 0, 0, 1])[k]), float); m = max(len(v) for v in clip.values())
    for n, F in moves.items():
        t = np.asarray(clip.get((n, 'translation'), np.repeat(base(n, 'translation')[None], m, 0)), float); q = np.asarray(clip.get((n, 'rotation'), np.repeat(base(n, 'rotation')[None], m, 0)), float); out[(n, 'translation')] = t @ F[:3, :3].T + F[:3, 3]; out[(n, 'rotation')] = qmul(np.repeat(carriage.quat(F[:3, :3])[None], len(q), 0), q)
    return out


def leap(gallop, seconds, frames, when):
    """a jump for now: his own gallop stride with the flight drawn out; `when` = (time, place in the stride) pairs"""
    t = np.linspace(0, seconds, frames + 1); at = np.interp(t, *zip(*when)); out = {}
    for (n, k), v in gallop.items():
        m = len(v) - 1; x = (at % 1) * m; i = np.minimum(x.astype(int), m - 1); f = (x - i)[:, None]; a, b = v[i], v[i + 1]
        if k == 'rotation': b = b * np.where((a * b).sum(1, keepdims=True) < 0, -1, 1)
        q = a * (1 - f) + b * f; out[(n, k)] = q / np.linalg.norm(q, axis=1, keepdims=True) if k == 'rotation' else q
    return out


def idle(g, rest, seconds=8., rate=10):
    """standing: breath, ears that listen, a weight that shifts a little, a tail that swings; ours, not the author's"""
    t = np.arange(int(seconds * rate) + 1) / rate; w = 2 * np.pi * t / seconds; out = {}; node = g.node
    base = lambda n, k: np.asarray(rest.get(node(n), {}).get(k, g.j['nodes'][node(n)].get(k, dict(translation=[0, 0, 0], rotation=[0, 0, 0, 1], scale=[1, 1, 1])[k])), float)
    def rot(n, *turns):
        q = np.repeat(base(n, 'rotation')[None], len(t), 0)
        for axis, a in turns: q = qmul(q, turn(np.array(axis, float), a))
        out[(node(n), 'rotation')] = q
    bump = lambda c, r: np.exp(-(((t - c + seconds / 2) % seconds - seconds / 2) / r) ** 2); breath = np.sin(2 * w)
    out[(node('DEF-belly'), 'scale')] = np.ones((len(t), 3)) * base('DEF-belly', 'scale') + (breath * .010)[:, None]
    rot('DEF-neck_02', ([1, 0, 0], .010 * np.sin(w))); rot('DEF-neck_05', ([1, 0, 0], .012 * np.sin(w + 1))); rot('DEF-head', ([1, 0, 0], .010 * np.sin(2 * w + .6)), ([0, 1, 0], .012 * np.sin(w + 2)))
    for s, m in (('L', 1), ('R', -1)): rot('DEF-ear_01.' + s, ([0, 1, 0], m * (.34 * bump(1.6 if m > 0 else 5.1, .45) + .10 * np.sin(w + m))), ([1, 0, 0], .06 * np.sin(2 * w + m)))
    for i in range(1, 8): rot(f'DEF-tail_0{i}', ([0, 0, 1], .028 * np.sin(2 * w - i * .45) + .02 * np.sin(3 * w - i * .4)), ([1, 0, 0], .006 * np.sin(w - i * .5)))
    return out, t


def eyes(h):
    """two round eyes of 32 by 24, the picture centre on the pupil"""
    P, N, U, J, T = [], [], [], [], []
    for s in 'LR':
        e = h.parts[f'Horse_Eye_{s}_Mesh']; c = (e['P'].min(0) + e['P'].max(0)) / 2; r = np.linalg.norm(e['P'] - c, axis=1).mean(); out = e['P'][np.argmin(np.abs(e['uv'] - .4968).sum(1))] - c; out /= np.linalg.norm(out); up = np.array([0, 1., 0]); up -= out * (up @ out); up /= np.linalg.norm(up); along = np.cross(up, out); k = len(P); m = 32; n = 24
        rows = [(0., 0)] + [(np.pi * i / n, j) for i in range(1, n) for j in range(m)] + [(np.pi, 0)]
        for a, j in rows:
            b = 2 * np.pi * j / m; d = out * np.cos(a) + (along * np.cos(b) + up * np.sin(b)) * np.sin(a); P.append(c + d * r); N.append(d); U.append([.5 + .5 * a / np.pi * np.cos(b), .5 - .5 * a / np.pi * np.sin(b)]); J.append(h.names.index(f'DEF-eye.{s}'))
        at = lambda i, j: k + (0 if i == 0 else 1 + (i - 1) * m + j % m if i < n else 1 + (n - 1) * m)
        for i in range(n):
            for j in range(m):
                a, b, c2, d = at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)
                if i < n - 1: T.append([a, b, c2])
                if i > 0: T.append([a, c2, d])
    J = np.array(J); return dict(P=np.array(P), N=np.array(N), uv=np.array(U), J=np.c_[J, J * 0, J * 0, J * 0], W=np.c_[J * 0 + 1., J * 0, J * 0, J * 0], T=np.array(T))


def tongue(h, count=600):
    q = h.parts['Horse_Tongue_Mesh']; _, first, inv = np.unique(q['P'].round(6), axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); T = inv[q['T']]; P = q['P'][first]; ok = (T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2]); T, src = thin(P, T[ok], count); used, T = np.unique(T, return_inverse=True); f = first[used]; return dict(P=q['P'][f], N=q['N'][f], uv=q['uv'][f], J=q['J'][f], W=q['W'][f], T=T.reshape(-1, 3))


def webp(im, quality, lossless=False): b = io.BytesIO(); Image.fromarray(im).save(b, 'WEBP', quality=quality, method=6, lossless=lossless, exact=True); return b.getvalue()


def read(name): return cv2.imread(str(WORK / name), cv2.IMREAD_UNCHANGED)


def settle(h, rest, up):
    """the points as the bones want them, after the folds and nostrils are softer (seen on the maker's standing horse) and
    the neck is set up and faired (seen on ours)"""
    P, N = soft.soften(h, h.bones(rest)); M = np.einsum('nk,nkij->nij', h.W, h.bones(up)[h.J]); R, t = M[:, :3, :3], M[:, :3, 3]; unit = soft.unit
    A = np.einsum('nij,nj->ni', R, P) + t; B = carriage.shape(A); n = unit(unit(np.einsum('nij,nj->ni', R, N)) + normals(B, h.T) - normals(A, h.T)); return np.einsum('nij,nj->ni', np.linalg.inv(R), B - t), unit(np.einsum('nij,nj->ni', np.swapaxes(R, 1, 2), n)), B, n


def pack(h):
    g = h.g; w = Writer(); rest = standing(g); fix = straighten(g, rest); rest = apply(fix, rest); level = rest; carry = lambda pace: carriage.turns(g, level, carriage.bends(pace))[0]; rest = carriage.turns(g, level, carriage.bends('stand'))[1]; asleep = skinned(h.P, h.N, h.J, h.W, h.bones(level))[0]; h.P, h.N, stood, stood_n = settle(h, level, rest); names = {i: g.name(i) for i in range(len(g.j['nodes']))}; joints = h.joints; roots = [i for i in joints if g.par.get(i) not in joints]; number = {n: k for k, n in enumerate(joints)}; nodes = []
    # ground: the lowest point of the standing horse lies on 0
    B = h.bones(rest); P, N = skinned(h.P, h.N, h.J, h.W, B); above = [np.linalg.multi_dot([np.eye(4), g.world(rest)[g.par[r]]]) if r in g.par else np.eye(4) for r in roots]; assert all(np.abs(a - np.eye(4)).max() < 1e-6 for a in above), 'the bones hang under a moved node'
    default = dict(translation=[0, 0, 0], rotation=[0, 0, 0, 1], scale=[1, 1, 1])
    value = lambda n, k: np.asarray(rest.get(n, {}).get(k, g.j['nodes'][n].get(k, default[k])), float)
    for n in joints:
        q = dict(name=names[n]); ch = [number[c] for c in g.j['nodes'][n].get('children', []) if c in number]
        for k in default:
            v = value(n, k)
            if np.abs(v - default[k]).max() > 1e-7: q[k] = [round(float(x), 7) for x in v]
        if ch: q['children'] = ch
        nodes.append(q)
    f32 = lambda a: np.asarray(a, np.float32); V = 34962; I = 34963
    def weights(W): q = np.round(W / W.sum(1, keepdims=True) * 65535).astype(np.int64); q[np.arange(len(q)), q.argmax(1)] += 65535 - q.sum(1); return q.astype(np.uint16)
    def skin_mesh(d): return dict(POSITION=w.add(f32(d['P']), target=V, bounds=True), NORMAL=w.add(np.round(d['N'] / np.linalg.norm(d['N'], axis=1, keepdims=True) * 32767).astype(np.int16), normalized=True, target=V), TEXCOORD_0=w.add(f32(d['uv']), target=V), JOINTS_0=w.add(np.asarray(d['J'], np.uint8), target=V), WEIGHTS_0=w.add(weights(d['W']), normalized=True, target=V))
    index = lambda T: w.add(np.asarray(T).reshape(-1).astype(np.uint16 if np.max(T) < 65535 else np.uint32), target=I)
    z = np.load(WORK / 'levels.npz'); pt = z['point']; body = dict(P=h.P[pt], N=h.N[pt], uv=z['uv'], J=h.J[pt], W=h.W[pt]); a = skin_mesh(body); meshes = []; counts = {}
    def mesh(name, attributes, T, material): meshes.append(dict(name=name, primitives=[dict(attributes=attributes, indices=index(T), material=material)])); counts[name] = len(T)
    # triangles in an order that is kind to the graphics chip: by piece, then along the body
    for name, k in (('AkhalBody', 'near'), ('AkhalBodyMiddle', 'middle'), ('AkhalBodyFar', 'far')): mesh(name, a, z[k], 0)
    mesh('AkhalEyes', skin_mesh(e := eyes(h)), e['T'], 1); lash = h.parts['Horse_Eyelashes_Mesh']; up = g.world(rest); at = {n: up[g.node(n)][:3, 3] for n in h.names}; tail = locks.home(locks.tail(h.names, at), B); mane = locks.home(locks.mane(stood, stood_n, h.J, h.W, avoid=[i for i, n in enumerate(h.names) if 'ear_' in n]), B); mesh('AkhalLashes', skin_mesh(lash), lash['T'], 2); mesh('AkhalTail', skin_mesh(tail), tail['T'], 3); mesh('AkhalMane', skin_mesh(mane), mane['T'], 3); mesh('AkhalTongue', skin_mesh(t := tongue(h)), t['T'], 4)
    ib = g.get(g.j['skins'][0]['inverseBindMatrices']).reshape(-1, 16); skin = dict(joints=list(range(len(joints))), inverseBindMatrices=w.add(f32(ib), 'MAT4'), name='Akhal'); first = len(nodes)
    for i, m in enumerate(meshes): nodes.append(dict(name=m['name'], mesh=i, skin=0))
    images = []; textures = []
    def picture(data, name): images.append(dict(name=name, mimeType='image/webp', bufferView=w.raw(data))); textures.append(dict(sampler=0, extensions=dict(EXT_texture_webp=dict(source=len(images) - 1)))); return len(textures) - 1
    flat = np.load(WORK / 'layout.npz'); rgb = soft.calm(read('coat-rgb.png')[..., ::-1].copy(), flat['T'], flat['uv'], flat['part']); nm = read('coat-normal.png')[..., ::-1]; rgb, rm = paint.clean(h, rgb, read('coat-rm.png')[..., ::-1].copy(), flat['T'], flat['uv'], asleep, stood); dec = lambda i: cv2.imdecode(np.frombuffer(g.image(i), np.uint8), cv2.IMREAD_UNCHANGED); hair = dec(5); hair = cv2.cvtColor(cv2.resize(hair, (1024, 1024), interpolation=cv2.INTER_AREA), cv2.COLOR_BGRA2RGBA); tex = [picture(webp(rgb.copy(), 90), 'coat'), picture(webp(nm.copy(), 92), 'coat relief'), picture(webp(rm.copy(), 82), 'coat gloss and metal'), picture(webp(cv2.resize(hair, (256, 256), interpolation=cv2.INTER_AREA), 88), 'lashes'), picture(webp(cv2.resize(dec(7)[..., 2::-1], (256, 256), interpolation=cv2.INTER_AREA).copy(), 80), 'tongue'), picture(webp(strands := locks.picture(), 88), 'strands')]; cv2.imwrite(str(WORK / 'strands.png'), strands[..., [2, 1, 0, 3]])
    mat = lambda name, **k: dict(name=name, **k)
    materials = [mat('AkhalCoat', pbrMetallicRoughness=dict(baseColorTexture=dict(index=tex[0]), metallicRoughnessTexture=dict(index=tex[2])), normalTexture=dict(index=tex[1])), mat('AkhalEye', pbrMetallicRoughness=dict(baseColorFactor=[.12, .06, .03, 1], metallicFactor=0, roughnessFactor=.3)), mat('AkhalLash', alphaMode='MASK', alphaCutoff=.3, doubleSided=True, pbrMetallicRoughness=dict(baseColorTexture=dict(index=tex[3]), metallicFactor=0, roughnessFactor=.6)), mat('AkhalTailHair', alphaMode='MASK', alphaCutoff=.35, doubleSided=True, pbrMetallicRoughness=dict(baseColorTexture=dict(index=tex[5]), metallicFactor=0, roughnessFactor=.62)), mat('AkhalTongueSkin', pbrMetallicRoughness=dict(baseColorFactor=[.35, .3, .3, 1], baseColorTexture=dict(index=tex[4]), metallicFactor=0, roughnessFactor=.4))]
    def feet(tracks, frames, seconds):
        o = {}
        for f, n in (('FL', 'fore_hoof.L'), ('FR', 'fore_hoof.R'), ('HL', 'hind_hoof.L'), ('HR', 'hind_hoof.R')):
            k = np.flatnonzero(h.share('DEF-' + n) > .6); y, zz = [], []
            for i in range(frames):
                pose = {}
                for (a_, b_), v in tracks.items(): pose.setdefault(a_, {})[b_] = v[i]
                p, _ = skinned(h.P[k], h.N[k], h.J[k], h.W[k], h.bones(pose)); y.append(p[:, 1].min()); zz.append(p[:, 2].mean())
            y, zz = np.array(y), np.array(zz); on = y < .012; down = [i for i in range(frames) if on[i] and not on[i - 1]]; v = (np.roll(zz, 1) - np.roll(zz, -1)) / (2 * seconds / frames); o[f] = dict(down=round(down[0] / frames, 3) if down else None, stance=round(on.mean(), 3), speed=round(float(np.median(v[on & np.roll(on, 1) & np.roll(on, -1)])) if (on & np.roll(on, 1) & np.roll(on, -1)).any() else 0, 2), low=round(float(y.min()), 3))
        return o
    clips = []; times = {}
    def clip(name, tracks, seconds):
        s, c = [], []
        for (n, k), v in tracks.items():
            if n not in number: continue
            still = np.abs(v - v[0]).max() < 2e-5
            if still and np.abs(v[0] * (np.sign(v[0] @ value(n, k)) if k == 'rotation' else 1) - value(n, k)).max() < 2e-5: continue
            m = 2 if still else len(v); key = (name, m)
            if key not in times: times[key] = w.add(f32(np.linspace(0, seconds, m)), 'SCALAR', bounds=True)
            s.append(dict(input=times[key], output=w.add(f32(v[[0, -1]] if still else v)), interpolation='LINEAR')); c.append(dict(sampler=len(s) - 1, target=dict(node=number[n], path=k)))
        clips.append(dict(name=name, samplers=s, channels=c))
    steps = stride(g, 'Trot', 22, fix); walk = motion_walk.make(g, h, steps, level); trot = carried(g, steps, carry('trot')); run = stride(g, 'Run_Gallop', 15, fix); canter, gallop = carried(g, run, carry('canter')), carried(g, run, carry('gallop')); jump = leap(carried(g, run, carry('jump')), 1.1, 33, [(0, .10), (.22, .42), (.36, .76), (.70, 1.0), (.86, 1.33), (1.1, 1.62)]); still, _ = idle(g, rest); clip('Akhal Stand', still, 8.); clip('Akhal Walk', walk, motion_walk.SECONDS); clip('Akhal Trot', trot, 22 / 30); clip('Akhal Canter', canter, .5); clip('Akhal Gallop', gallop, .5); clip('Akhal Jump', jump, 1.1)
    OUT.mkdir(parents=True, exist_ok=True); path = WORK / 'first.glb'          # not the file of the game: stand.py and lean.py go on from here
    w.save(path, dict(asset=dict(version='2.0', generator='tools/akhal', copyright='Akhal-Teke Stallion - Rigged & Animated 3D Model by Animal Animator (animalanimator.com), CC BY 4.0, generated with AI; changed, see ATTRIBUTION.md'), extensionsUsed=['EXT_texture_webp', 'KHR_mesh_quantization'], extensionsRequired=['EXT_texture_webp', 'KHR_mesh_quantization'], scene=0, scenes=[dict(nodes=[number[r] for r in roots] + list(range(first, len(nodes))))], nodes=nodes, meshes=meshes, skins=[skin], materials=materials, images=images, textures=textures, samplers=[dict(magFilter=9729, minFilter=9987, wrapS=33071, wrapT=33071)], animations=clips))
    # numbers the game wants
    W = g.world(rest); at = lambda n: [round(float(x), 4) for x in W[g.node(n)][:3, 3]]; mid = np.abs(P[:, 0]) < .03; top = lambda q: float(P[mid & (np.abs(P[:, 2] - q) < .025) & (P[:, 1] > 1), 1].max()); line = {round(q, 2): round(top(q), 4) for q in np.arange(-.7, .61, .05)}
    info = dict(file='akhal.glb', sha256=hashlib.sha256(path.read_bytes()).hexdigest(), joints=len(joints), bodyVertices=len(pt), triangles=counts, back=line, bones={n: at(n) for n in h.names}, trot=feet(trot, 22, 22 / 30), gallop=feet(gallop, 15, .5), lowest=round(float(P[:, 1].min()), 4), top=round(float(P[:, 1].max()), 4)); (WORK / 'info.json').write_text(json.dumps(info, indent=1)); print(path, round(path.stat().st_size / 1e6, 2), 'MB', counts, 'points', len(pt)); print(info['trot'], info['gallop'], info['lowest'], info['top'])
