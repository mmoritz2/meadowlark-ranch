"""Makes everything a horse-shaped dragon needs: python3 tools/dragon-look/build.py [--preview DIR] [--quick]"""
import sys, json, subprocess, pickle, time
from pathlib import Path
import cv2
from armour import *
from layout import Layout
from scales import Patch, picture, skin_plan, bleed, smoothstep as ss
from preview import *
ROOT = Path(__file__).resolve().parents[2]; OUT = ROOT / 'assets/models/dragon-look'


def wing_arm():
    """The arm of the wing as assets/leather-wings.js builds it, to draw its scales on."""
    js = "import {leatherWingShape,leatherWingPose} from '%s';const s=leatherWingShape('near');const P=new Float32Array(s.count*3),N=new Float32Array(s.count*3);s.solve(leatherWingPose({open:1,glide:1}),P,N);const f=v=>Array.from(v);console.log(JSON.stringify({p:f(P),n:f(N),i:f(s.index.slice(0,s.armIndex)),chart:f(s.chart),along:f(s.along)}));" % (ROOT / 'assets/leather-wings.js')
    r = json.loads(subprocess.run(['node', '--input-type=module', '-e', js], capture_output=True, text=True, check=True).stdout); P, N, C = (np.array(r[k]).reshape(-1, d) for k, d in (('p', 3), ('n', 3), ('chart', 2))); T = np.array(r['i']).reshape(-1, 3); T = T[(C[T, 0] >= 0).all(1)]; use = np.unique(T); m = np.full(len(P), -1); m[use] = np.arange(len(use)); return P[use], N[use], C[use], m[T]


def make(quick=False, log=print):
    t0 = time.time(); b = Body(); S = Surface(b); L = landmarks(S); A = Armour(S, L).build(); log(f'body and armour {time.time() - t0:.0f} s')
    way, size = skin_plan(b, S, L)
    # the tail: half its girth, folded behind and in front, so both sides share one drawing
    R = A.tail_rings; n, k, _ = R.shape; h = k // 2 + 1; roll = R; side = np.array([1., 0, 0]); c = R.mean(1, keepdims=True); ang = np.arange(k) / k; half = np.abs(((ang + .25) % 1) * 2 - 1); keep = np.argsort(half)                                           # 0 .. 1 from one seam to the other
    girth = np.linalg.norm(np.diff(np.concatenate([R, R[:, :1]], 1), axis=1), axis=2).sum(1); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(c[:, 0], axis=0), axis=1))]; tuv = np.stack([half[None] * girth[:, None] / 2 * np.interp(s / s[-1], [0, .5, 1], [1, 1.05, 1.5])[:, None], np.repeat(s[:, None], k, 1)], 2)
    ti = quads(n, k, True); left = np.array([half[(q % k)].max() - half[(q % k)].min() < .4 for q in ti]) & np.array([(R.reshape(-1, 3)[q].mean(0) - c[q[0] // k, 0])[0] > 0 for q in ti]); ti = ti[left]
    aP, aN, aC, aT = wing_arm(); al = 1.86; agirth = .33; auv = np.c_[aC[:, 0] * agirth / 2, aC[:, 1] * al]; aside = np.array([aC[q, 0].max() - aC[q, 0].min() < .4 for q in aT]); half_a = aT[aside]; seen = {}; own = []
    for q in half_a:
        key = tuple(np.round(auv[q].mean(0), 5))
        if key not in seen: seen[key] = 1; own.append(q)
    extra = dict(tail=dict(uv=tuv.reshape(-1, 2), tri=ti, w=.95), arm=dict(uv=auv, tri=np.array(own), w=.90)); Y = Layout(b, extra, log)
    # patches: outer skin, the tail, the arm; mouths and sockets stay smooth
    at, hoof = Y.at, hoof_mask(b); P, N = b.skin[at], b.normal[at]; smooth_ = Y.own & (b.part[at[Y.I]] == 0).all(1) & (hoof[at[Y.I]].max(1) < .5); rest = Y.own & ~smooth_
    tc = np.repeat(c, k, 1).reshape(-1, 3); tp = R.reshape(-1, 3); tw = np.repeat(np.gradient(c[:, 0], axis=0)[:, None], k, 1).reshape(-1, 3); ts = np.repeat(np.interp(s / s[-1], [0, .3, .7, 1], [.030, .024, .0155, .010])[:, None], k, 1).reshape(-1)
    aw = np.stack([np.gradient(aP[:, 0]) * 0 + 1, aP[:, 0] * 0, aP[:, 0] * 0], 1); o = np.argsort(aC[:, 1]); cen = np.stack([np.convolve(np.pad(aP[o, d], 14, 'edge'), np.ones(29) / 29, 'valid') for d in range(3)], 1); g = np.gradient(cen, axis=0); aw[o] = unit(np.stack([np.convolve(np.pad(g[:, d], 20, 'edge'), np.ones(41) / 41, 'valid') for d in range(3)], 1)); asz = np.interp(aC[:, 1], [0, .3, .6, 1], [.034, .028, .020, .013])
    patches = [Patch('body', P, N, way[at], size[at], Y.I[smooth_], Y.uv), Patch('tail', tp, unit(tp - tc), unit(tw), ts, ti, Y.extra['tail']), Patch('wing arm', aP, aN, aw, asz, np.array(own), Y.extra['arm']), Patch('smooth', P, N, way[at], size[at], Y.I[rest], Y.uv, lift=0)]
    pic = picture(patches, 1024 if quick else 2048, log=log); log(f'scales {time.time() - t0:.0f} s')
    return dict(b=b, S=S, L=L, A=A, Y=Y, pic=pic, hoof=hoof, way=way, size=size, tail_uv=Y.extra['tail'], arm=dict(p=aP, uv=Y.extra['arm'], chart=aC), patches=patches)


def hoof_mask(b):
    """1 on the horn of a hoof, 0 above the coronet, which slopes down toward the heel."""
    P = b.skin; out = np.zeros(len(P))
    for sx in (1, -1):
        for fz in (1, -1):
            m = (np.sign(b.rest[:, 0]) == sx) & (np.sign(b.rest[:, 2]) == fz) & (P[:, 1] < .2) & (b.part == 0); q = P[m]; z0, z1 = q[q[:, 1] < .06][:, 2].min(), q[q[:, 1] < .06][:, 2].max(); u = np.clip((P[:, 2] - z0) / (z1 - z0), 0, 1); top = .052 + .040 * u; out[m] = ss(.004, -.004, P[m, 1] - top[m])
    return out


def web_picture(size=512, seed=11):
    """Veins and folds of the wing skin: across = from finger to finger, down = root to free edge.
    Red: how high it stands, green: how dark the vein is, blue: the long soft folds that run from the wrist to the edge."""
    r = np.random.default_rng(seed); K = 2; n = size * K; vein = np.zeros((n, n), np.float32)
    def grow(x, y, a, wide, left, home, depth):
        while left > 0 and wide > 1.5 and -.02 < x < 1.02 and y < 1.02:
            q = .014; a += r.normal(0, .075) + (home - a) * .030; x2, y2 = x + np.cos(a) * q, y + np.sin(a) * q; cv2.line(vein, (int(x * n * 16), int(y * n * 16)), (int(x2 * n * 16), int(y2 * n * 16)), float(min(1, .20 + wide / 13) * min(1, left * 7)), max(1, int(round(wide * min(1, .25 + left * 6)))), cv2.LINE_AA, 4); x, y = x2, y2; left -= q; wide *= .984
            if depth < 2 and r.random() < .11: side = r.choice([-1, 1]); grow(x, y, a + side * r.uniform(.40, .75), wide * .60, left * .55, home + side * .35, depth + 1)
    for i, y in enumerate((.03, .20, .40, .62)): w = 15 * (1.05 - y * .55); grow(0., y + r.uniform(-.02, .02), r.uniform(.45, .75), w, .72, np.pi / 2 - .30, 0); grow(1., y + .09 + r.uniform(-.02, .02), np.pi - r.uniform(.45, .75), w, .72, np.pi / 2 + .30, 0)
    def noise(fx, fy, a=1): return cv2.resize(r.random((fy, fx)).astype(np.float32), (n, n), interpolation=cv2.INTER_CUBIC) * a
    wave = lambda v: .5 - .5 * np.cos(2 * np.pi * v); u = np.linspace(0, 1, n, dtype=np.float32)[None]
    folds = wave(u * 4.0 + noise(5, 5, .95)) * .62 + wave(u * 9.0 + noise(9, 5, 1.1)) * .38; folds = cv2.GaussianBlur(folds, (0, 0), 3) * (.55 + .45 * np.clip(noise(4, 4, 1.3), 0, 1))
    # old leather: a fine net of shallow cells
    pts = r.random((2600, 2)); from scipy.spatial import cKDTree as KT; g = np.stack(np.meshgrid(np.arange(size), np.arange(size)), 2).reshape(-1, 2) / size; t = np.concatenate([pts + [i, j] for i in (-1, 0, 1) for j in (-1, 0, 1)]); t = t[(np.abs(t - .5) < .56).all(1)]; d = KT(t).query(g, k=2)[0]; net = cv2.resize(np.clip((d[:, 1] - d[:, 0]) * 85, 0, 1).reshape(size, size).astype(np.float32), (n, n), interpolation=cv2.INTER_LINEAR)
    soft = cv2.GaussianBlur(vein, (0, 0), 3.0) * .75 + cv2.GaussianBlur(vein, (0, 0), 9) * .75
    out = np.stack([np.clip(soft * .52 + net * .16 + folds * .30, 0, 1), np.clip(cv2.GaussianBlur(vein, (0, 0), 2.4) * 1.05, 0, 1), np.clip(folds * .86 + net * .14, 0, 1)], 2); return cv2.resize(out, (size, size), interpolation=cv2.INTER_AREA)


#: which horns and crest each dragon wears; its colours live in assets/dragon-horse.js
DRAGONS = STYLES
BIG, GRAIN = .0011, .024                        # far away only parts above this size (m2) are drawn, and nothing finer than this (m)


def coarse(p, i, grain):
    """The same part with fewer triangles over the same points: neighbours inside one small cube become one."""
    cell = np.unique(np.floor(p / grain).astype(int), axis=0, return_inverse=True)[1].reshape(-1); mean = np.stack([np.bincount(cell, p[:, k]) for k in range(3)], 1) / np.bincount(cell)[:, None]
    d = np.linalg.norm(p - mean[cell], axis=1); order = np.lexsort((d, cell)); first = np.r_[True, np.diff(cell[order]) > 0]; pick = np.empty(cell.max() + 1, int); pick[cell[order][first]] = order[first]; i = pick[cell][i]
    i = i[(i[:, 0] != i[:, 1]) & (i[:, 1] != i[:, 2]) & (i[:, 0] != i[:, 2])]; return i[np.unique(np.sort(np.c_[i.min(1)[:, None], i], 1), axis=0, return_index=True)[1]] if len(i) else i


def horse(p): return np.asarray(p, float) / SIZE + [0, 0, SEAT]                 # from the standing dragon's metres to those of the horse under him, in which the file is written


def levels(b, Y, middle=13000, far=4200):
    """The same body with fewer triangles, on the same points."""
    from levels import fewer
    T = Y.at[Y.I]; key = T.reshape(-1).astype(np.int64) * 100000 + np.repeat(Y.parts, 3); keys, first = np.unique(key, return_index=True); mine = Y.I.reshape(-1)[first]; of = b.p.of
    imp = 1 + 9 * b.p.headshare + 14 * of('lid', 'nostril') + 6 * of('ear') + 1.5 * of('hoof', 'pastern', 'metac', 'metat'); P = b.p.P; i1, t1, p1 = fewer(P, T, Y.parts, keys, middle, imp, b.p.S); i2, _, _ = fewer(P, t1, p1, keys, far, imp ** .7, b.p.S, stiff=.004); return [Y.I, mine[i1], mine[i2]]


def export(K, log=print):
    """One file with the whole dragon: skin, eyes, joints and everything that grows on him, and three pictures. The body
    under the scales is the horse of tools/akhal; manifest.json says where each row of numbers stands in the file."""
    from light import sky_light; import hashlib
    b, A, Y, q = K['b'], K['A'], K['Y'], K['pic']; H, J, at = b.H, b.J, Y.at; OUT.mkdir(parents=True, exist_ok=True); blob = bytearray(); byte = lambda v: np.clip(np.round(np.asarray(v) * 255), 0, 255)
    def put(a, kind):
        while len(blob) % 4: blob.append(0)
        o = len(blob); a = np.ascontiguousarray(np.asarray(a).astype(kind)); blob.extend(a.tobytes()); return dict(byteOffset=o, count=int(a.size))
    def places(p): p = horse(p); lo, hi = p.min(0), p.max(0); return dict(min=lo.tolist(), max=hi.tolist(), position=put(np.round((p - lo) / (hi - lo) * 65535), '<u2'))
    def pulls(j, w): w = w / w.sum(1, keepdims=True); n = np.round(w * 255).astype(int); n[np.arange(len(n)), n.argmax(1)] += 255 - n.sum(1); return dict(joints=put(j, 'u1'), weights=put(n, 'u1'))
    pack3 = lambda n: put(np.round(np.c_[unit(n), np.zeros(len(n))] * 32767), '<i2'); pic = lambda uv: put(np.round(np.clip(uv, 0, 1) * 65535), '<u2')
    # what every point of the skin is. zone: 0 = the dark of the back and the lower legs, 1 = the main colour of the flanks
    P, N = b.skin, b.normal; sky = np.clip(sky_light(P, N, P, b.I, 90, 900), 0, 1); inner = b.part > 0; y, z = P[:, 1], P[:, 2]; l = b.head(P); from scipy.spatial import cKDTree as KT
    crest = KT(K['L']['crest']).query(P)[0]; eye = np.minimum(*(np.linalg.norm(P - J[k], axis=1) for k in ('eye_l_059', 'eye_r_063'))); face = np.exp(-(np.linalg.norm(P - b.head0, axis=1) / .62) ** 6)
    zone = 1 - .92 * ss(.25, .95, N[:, 1]) * ss(1.0, 1.35, y) * (l[:, 0] < .02) - .85 * ss(.20, .045, crest) * (z > .30) - ss(1.02, .42, y) * .34 - .55 * ss(.40, .58, l[:, 0]) * face - .55 * ss(.050, .030, eye) - .40 * ss(.02, .10, l[:, 2]) * face * ss(.02, .10, l[:, 0]); zone = np.clip(zone, 0, 1)
    m = H.meshes[BODY]; body = dict(vertexCount=len(at), **places(P[at]), normal=pack3(N[at]), uv=pic(Y.uv), part=put(np.stack([np.where(inner, 6, 0), byte(zone), byte(np.where(inner, 0, K['hoof'])), byte(sky)], 1)[at], 'u1'), **pulls(m['joints'][at], m['weights'][at]), index=[put(i, '<u2') for i in levels(b, Y)]); assert len(at) < 65536; log('body', len(at), 'points', [i['count'] // 3 for i in body['index']], 'triangles')
    # the armour: every point follows its own fixed mix of joints
    armour = {}
    for name in ['all'] + sorted({q_['group'] for q_ in A.items} - {'all'}):
        items = [q_ for q_ in A.items if q_['group'] == name]; n0 = 0; I, far = [], []; cat = lambda k: np.concatenate([q_[k] for q_ in items])
        for q_ in items:
            size = np.linalg.norm(np.cross(q_['p'][q_['i'][:, 1]] - q_['p'][q_['i'][:, 0]], q_['p'][q_['i'][:, 2]] - q_['p'][q_['i'][:, 0]]), axis=1).sum() / 2; I.append(q_['i'] + n0)
            if size > BIG: far.append(coarse(q_['p'], q_['i'], GRAIN) + n0)
            n0 += len(q_['p'])
        p, n, w, kind, t, s, seed = (cat(k) for k in ('p', 'n', 'w', 'kind', 't', 's', 'seed')); J_ = np.argsort(-w, 1)[:, :4]; uv = np.zeros((len(p), 2))
        for q_, start in zip(items, np.cumsum([0] + [len(q_['p']) for q_ in items[:-1]])):
            if q_['uv'].min() >= 0: uv[start:start + len(q_['p'])] = q_['uv']
            if q_['kind'][0] == HIDE: u = K['tail_uv']; u = np.r_[u, u[-1:]]; uv[start:start + len(u)] = u; zz = np.clip(.72 - .80 * q_['t'], 0, 1); t[start:start + len(u)] = zz; s[start:start + len(u)] = 0; seed[start:start + len(u)] = 1
        I = np.concatenate(I); far = np.concatenate(far) if far else I[:0]
        armour[name] = dict(vertexCount=len(p), **places(p), normal=put(np.round(np.c_[unit(n), np.zeros(len(n))] * 127), '<i1'), uv=pic(uv), part=put(np.stack([kind, byte(t), byte(s), byte(seed)], 1), 'u1'), **pulls(J_, np.take_along_axis(w, J_, 1)), index=put(I, '<u2'), far=put(far, '<u2')); log(name, len(p), 'points', len(I), 'triangles,', len(far), 'far away')
    # eyes: where every point of the eyeball lies as seen from the front of its own eye, one eye radius = 1. The front is where the middle of its picture lies.
    e = H.meshes[EYE]; E = b.B['base'][EYE]; look = np.zeros((len(E), 4)); half_ = e['left']
    for mine, joint in ((np.arange(half_), 'eye_l_059'), (np.arange(half_, len(E)), 'eye_r_063')):
        q_, u = E[mine], e['uv'][mine]; sol = np.linalg.lstsq(np.c_[2 * q_, np.ones(len(q_))], (q_ ** 2).sum(1), rcond=None)[0]; mid = sol[:3]; rad = np.sqrt(sol[3] + (mid ** 2).sum()); near = np.argsort(((u - .5) ** 2).sum(1))[:12]; fwd = unit((q_[near] - mid).mean(0)); up = unit(UP - fwd * fwd[1]); d = (q_ - mid) / rad; look[mine] = np.c_[d @ np.cross(up, fwd), d @ up, d @ fwd, np.ones(len(q_))]; log(f'eye: radius {rad * 1000:.1f} mm, looks', fwd.round(2), 'off its joint', np.round((mid - J[joint]) * 1000, 1), 'mm')
    en = np.zeros_like(E); np.add.at(en, e['indices'].reshape(-1), np.repeat(np.cross(E[e['indices'][:, 1]] - E[e['indices'][:, 0]], E[e['indices'][:, 2]] - E[e['indices'][:, 0]]), 3, 0)); ej = np.zeros((len(E), 4), int); ej[:half_, 0] = H.index['eye_l_059']; ej[half_:, 0] = H.index['eye_r_063']
    eyes = dict(vertexCount=len(E), **places(E), normal=pack3(en), uv=pic(e['uv']), look=put(np.round(np.clip(look, -1.5, 1.5) / 1.5 * 32767), '<i2'), **pulls(ej, np.tile([1., 0, 0, 0], (len(E), 1))), index=put(e['indices'], '<u2'))
    # joints, each in the frame of the one above it; and the two places where wings and breath are fixed: from the dragon's standing metres to the file's
    c = b.horse; bones = []
    for k, name in enumerate(H.names): up = c.g.par.get(c.joints[k]); t, r = c.local(b.p.W, k); bones.append([name.replace('.', ''), c.joints.index(up) if up in c.joints else -1, *(round(float(x), 6) for x in (*t, *r))])
    M = np.eye(4) / SIZE; M[3, 3] = 1; M[2, 3] = SEAT; M = M.T.reshape(-1).tolist(); X = horse(P); near = lambda v: X[(np.abs(X[:, 0]) < .035) & (np.abs(X[:, 2] - v) < .03), 1].max(); throat = b.from_head([.335, 0, -.108])
    (OUT / 'dragon-horse.bin').write_bytes(blob); digest = lambda f: hashlib.sha256((OUT / f).read_bytes()).hexdigest(); pictures = {}
    n = bleed(q['normal'], q['drawn']); e_ = bleed(np.stack([q['edge'], q['tone'], q['along']], 2), q['drawn']); relief = np.stack([n[..., 0] * .5 + .5, n[..., 1] * .5 + .5, e_[..., 0]], 2)
    for name, img, size, quality in (('relief', relief, 2048, 90), ('mask', np.stack([e_[..., 1], e_[..., 2], bleed(q['gap'][..., None], q['drawn'])[..., 0]], 2), 1024, 86), ('web', web_picture(), 512, 84)):
        if img.shape[0] != size: img = cv2.resize(img.astype(np.float32), (size, size), interpolation=cv2.INTER_AREA)
        from PIL import Image; Image.fromarray(np.clip(img * 255 + .5, 0, 255).astype(np.uint8)).save(OUT / f'{name}.webp', 'WEBP', quality=quality, method=6, use_sharp_yuv=True); pictures[name] = dict(file=f'./models/dragon-look/{name}.webp', sha256=digest(f'{name}.webp'), size=size); back = np.asarray(Image.open(OUT / f'{name}.webp')).astype(float) / 255; log(name, (OUT / f'{name}.webp').stat().st_size // 1024, 'KB, off by', (np.abs(back - img).mean((0, 1)) * 255).round(1))
    row = dict(schemaVersion=2, tool='tools/dragon-look/build.py', original='Scales, plates, horns, crest, wings, tail, pictures and shaping: original work for this game', dependsOn='The horse under the scales, his joints and eyes: "Akhal-Teke Stallion - Rigged & Animated 3D Model" by Animal Animator, CC BY 4.0, reshaped (models/akhal/ATTRIBUTION.md)',
        file='./models/dragon-look/dragon-horse.bin', sha256=digest('dragon-horse.bin'), byteLength=len(blob), scale=SIZE, withers=[round(float(near(.47)), 5), .47], seat=SEAT, leg=round(float(b.p.o[H.index['DEF-radius.L']][1] / c.W0[H.index['DEF-radius.L'], 1, 3]), 4), bones=bones, body=body, eyes=eyes, armour=armour, dragons=DRAGONS, pictures=pictures, relief=dict(size=2048, dotsPerMetre=Y.k * 2048), armChart=arm_chart(K), wing=dict(bone='DEF-spine_03', from_=M), breath=dict(bone='DEF-head', from_=M, origin=throat.tolist(), direction=unit(b.face[0] - .20 * b.face[2]).tolist()))
    (OUT / 'manifest.json').write_text(json.dumps(row, indent=1).replace('from_', 'from') + '\n'); log('bin', len(blob) // 1024, 'KB'); return row


def arm_chart(K):
    """The arm's place on the picture as a straight-line map from (round, along) to uv: u = a + b*round + c*along."""
    C, U = K['arm']['chart'], K['arm']['uv']; A = np.c_[np.ones(len(C)), C]; s = np.linalg.lstsq(A, U, rcond=None)[0]; assert np.abs(A @ s - U).max() < 1e-4; return s.T.reshape(-1).tolist()


if __name__ == '__main__':
    quick = '--quick' in sys.argv; K = make(quick); q = K['pic']
    if '--preview' in sys.argv:
        d = Path(sys.argv[sys.argv.index('--preview') + 1]); A = K['A']; b = K['b']; Y = K['Y']; pickle.dump(dict(items=A.items, tail_uv=K['tail_uv'], uv=Y.uv, at=Y.at, S=b.skin, N=b.normal, I=Y.I, E=b.B['base'][EYE], EI=b.H.meshes[EYE]['indices'], styles=STYLES, pic={k: v for k, v in q.items() if k in ('normal', 'edge', 'tone', 'gap', 'along', 'drawn')}, hoof=K['hoof'], arm=K['arm']), open(d / 'arm.pkl', 'wb'))
    if not quick: export(K)
