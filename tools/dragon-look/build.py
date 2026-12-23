"""Makes everything a horse-shaped dragon needs: python3 tools/dragon-look/build.py [--preview DIR] [--quick]"""
import sys, json, subprocess, pickle, time
from pathlib import Path
import cv2
from armour import *
from layout import Layout, dense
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
    extra = dict(tail=dict(uv=tuv.reshape(-1, 2), tri=ti, w=.95), arm=dict(uv=auv, tri=np.array(own), w=.90)); Y = Layout(b, extra, dense, log)
    # patches: outer skin, the tail, the arm; mouths and sockets stay smooth
    outside = (b.part[b.I] == 0).all(1) & Y.own; hidden = np.zeros(len(b.I), bool)
    for q, w in Y.scale.items():
        if not isinstance(q, str) and w < Y.k * .6: hidden |= Y.lab[b.I[:, 0]] == q
    hoof = hoof_mask(b); smooth_ = outside & ~hidden & (hoof[b.I].max(1) < .5); rest = Y.own & ~smooth_
    tc = np.repeat(c, k, 1).reshape(-1, 3); tp = R.reshape(-1, 3); tw = np.repeat(np.gradient(c[:, 0], axis=0)[:, None], k, 1).reshape(-1, 3); ts = np.repeat(np.interp(s / s[-1], [0, .3, .7, 1], [.030, .024, .0155, .010])[:, None], k, 1).reshape(-1)
    aw = np.stack([np.gradient(aP[:, 0]) * 0 + 1, aP[:, 0] * 0, aP[:, 0] * 0], 1); o = np.argsort(aC[:, 1]); cen = np.stack([np.convolve(np.pad(aP[o, d], 14, 'edge'), np.ones(29) / 29, 'valid') for d in range(3)], 1); g = np.gradient(cen, axis=0); aw[o] = unit(np.stack([np.convolve(np.pad(g[:, d], 20, 'edge'), np.ones(41) / 41, 'valid') for d in range(3)], 1)); asz = np.interp(aC[:, 1], [0, .3, .6, 1], [.034, .028, .020, .013])
    patches = [Patch('body', b.skin, b.normal, way, size, b.I[smooth_], Y.uv), Patch('tail', tp, unit(tp - tc), unit(tw), ts, ti, Y.extra['tail']), Patch('wing arm', aP, aN, aw, asz, np.array(own), Y.extra['arm']), Patch('smooth', b.skin, b.normal, way, size, b.I[rest], Y.uv, lift=0)]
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


#: how far the stirrups hang outward to leave room for a shut wing behind the calf, and between which heights that grows (metres)
STIRRUPS = (.080, 1.46, 1.12)


def stirrups_out(H, HB, i, p):
    """Both stirrups and their leathers, found by where they hang, swung outward: the shut wing lies between them and the ribs."""
    if i not in (TACK, SADDLE): return p
    isl = HB.islands(H.meshes[i]['indices'], len(p)); q = p.copy(); push, high, low = STIRRUPS
    for k in np.unique(isl):
        m = isl == k; v = p[m]
        if np.abs(v[:, 0]).min() > .29 and v[:, 1].max() < 1.6 and v[:, 1].min() < 1.46 and v[:, 2].min() > .06 and v[:, 2].max() < .36: q[m, 0] += np.sign(v[:, 0]) * push * ss(high, low, v[:, 1])
    return q


def export(K, log=print):
    sys.path.insert(0, str(LOOK)); import importlib.util
    spec = importlib.util.spec_from_file_location('horse_look_build', LOOK / 'build.py'); HB = importlib.util.module_from_spec(spec); spec.loader.exec_module(HB); import bake
    b, A, Y, q = K['b'], K['A'], K['Y'], K['pic']; H, B = b.H, b.B; B['skin'], B['normal'] = b.skin, b.normal; OUT.mkdir(parents=True, exist_ok=True); blob = bytearray()
    def put(a, kind):
        while len(blob) % 4: blob.append(0)
        at = len(blob); a = np.ascontiguousarray(np.asarray(a).astype(kind)); blob.extend(a.tobytes()); return dict(byteOffset=at, count=int(a.size))
    def packed(v): s = max(np.abs(v).max(), 1e-9) / 32767; return dict(put(np.round(v / s).reshape(-1), '<i2'), scale=float(s))
    carried = B['field'].carried; op = carried['operators']; parts = carried['parts']; records = []; m = H.meshes[BODY]
    for i in (BODY, EYE, TACK, SADDLE):
        c = parts[i]; p = b.skin if i == BODY else HB.follow(H, B, i) if i in (TACK, SADDLE) else B['base'][i]; p = stirrups_out(H, HB, i, p); n = b.normal if i == BODY else HB.smooth_normals(H, i, p)
        raw, nr = HB.to_raw(c['linear'], c['p'] - np.einsum('nij,nj->ni', c['linear'], H.meshes[i]['raw']), p, n); records.append(dict(meshIndex=i, name=H.meshes[i]['name'], vertexCount=len(p), positionDelta=packed(raw - H.meshes[i]['raw']), normalDelta=packed(nr - unit(H.meshes[i]['normal']))))
        if i == BODY: body_raw = raw
    i = H.softened; skin = dict(meshIndex=BODY, vertices=put(i, '<u2'), joints=put(m['joints'][i], '<u2'), weights=put(np.round(m['weights'][i] * 65535), '<u2'))
    byte = lambda v: np.clip(np.round(np.asarray(v) * 255), 0, 255)
    sky = np.clip(bake.sky_light(b.skin, b.normal, b.skin, b.I, 90, 900), 0, 1); P, N = b.skin, b.normal; inner = (b.part > 0)
    for q_, w in Y.scale.items():
        if not isinstance(q_, str) and w < Y.k * .45: inner |= (Y.lab == q_) & (P[:, 1] > .3) & (P[:, 2] > 0)
    # zone: 0 = the dark of the back and the lower legs, 1 = the main colour of the flanks; skin inside the mouth is marked by a zone of its own
    y, z = P[:, 1], P[:, 2]; l = b.head(P); from scipy.spatial import cKDTree as KT
    crest = KT(K['L']['crest']).query(P)[0]; eye = np.minimum(*(np.linalg.norm(P - b.J[k], axis=1) for k in ('eye_l_059', 'eye_r_063'))); face = np.exp(-(np.linalg.norm(P - b.head0, axis=1) / .62) ** 6)
    zone = 1 - .92 * ss(.25, .95, N[:, 1]) * ss(1.0, 1.35, y) * (l[:, 0] < .02) - .85 * ss(.20, .045, crest) * (z > .30) - ss(1.02, .42, y) * .34 - .55 * ss(.40, .58, l[:, 0]) * face - .55 * ss(.050, .030, eye) - .40 * ss(.02, .10, l[:, 2]) * face * ss(.02, .10, l[:, 0]); zone = np.clip(zone, 0, 1)
    body = dict(uv=put(np.round(np.clip(Y.uv, 0, 1) * 65535), '<u2'), part=put(np.stack([np.where(inner, 6, 0), byte(zone), byte(np.where(inner, np.array([0., .5, 0., 1.])[b.part], K['hoof'])), byte(sky)], 1), 'u1'), cut=put(b.curtain(), '<u2'))
    # the armour: every vertex follows its own fixed mix of joints, like the hair of a horse
    armour = {}
    for name in ['all'] + sorted({q_['group'] for q_ in A.items} - {'all'}):
        items = [q_ for q_ in A.items if q_['group'] == name]; at = 0; I, far = [], []; cat = lambda k: np.concatenate([q_[k] for q_ in items])
        for q_ in items:
            size = np.linalg.norm(np.cross(q_['p'][q_['i'][:, 1]] - q_['p'][q_['i'][:, 0]], q_['p'][q_['i'][:, 2]] - q_['p'][q_['i'][:, 0]]), axis=1).sum() / 2; I.append(q_['i'] + at)
            if size > BIG: far.append(coarse(q_['p'], q_['i'], GRAIN) + at)
            at += len(q_['p'])
        p, n, w, kind, t, s, seed = (cat(k) for k in ('p', 'n', 'w', 'kind', 't', 's', 'seed')); J_ = np.argsort(-w, 1)[:, :4]; W = np.take_along_axis(w, J_, 1); W /= W.sum(1, keepdims=True); M = np.einsum('nw,nwij->nij', W, op[J_]); raw, nr = HB.to_raw(M[:, :3, :3], M[:, :3, 3] + TRANSLATION, p, n); uv = np.zeros((len(p), 2))
        for q_, start in zip(items, np.cumsum([0] + [len(q_['p']) for q_ in items[:-1]])):
            if q_['uv'].min() >= 0: uv[start:start + len(q_['p'])] = q_['uv']
            if q_['kind'][0] == HIDE: u = K['tail_uv']; u = np.r_[u, u[-1:]]; uv[start:start + len(u)] = u; zz = np.clip(.72 - .80 * q_['t'], 0, 1); t[start:start + len(u)] = zz; s[start:start + len(u)] = 0; seed[start:start + len(u)] = 1
        lo, hi = raw.min(0), raw.max(0); I = np.concatenate(I); far = np.concatenate(far) if far else I[:0]
        armour[name] = dict(vertexCount=len(p), min=lo.tolist(), max=hi.tolist(), position=put(np.round((raw - lo) / (hi - lo) * 65535), '<u2'), normal=put(np.round(np.c_[nr, np.zeros(len(nr))] * 127), '<i1'), uv=put(np.round(np.clip(uv, 0, 1) * 65535), '<u2'), part=put(np.stack([kind, byte(t), byte(s), byte(seed)], 1), 'u1'), joints=put(J_, '<u2'), weights=put(np.round(W * 255), 'u1'), index=put(I, '<u2'), far=put(far, '<u2')); log(name, len(p), 'points', len(I), 'triangles,', len(far), 'far away')
    # eyes: where every point of the eyeball lies as seen from the front of its own eye, one eye radius = 1
    e = H.meshes[EYE]; E = B['base'][EYE]; look = np.zeros((len(E), 4)); J = b.J
    for side, c, f in (('l', J['eye_l_059'], J['eyeend_l_060']), ('r', J['eye_r_063'], J['eyeend_r_064'])):
        mine = np.linalg.norm(E - J['eye_l_059'], axis=1) < np.linalg.norm(E - J['eye_r_063'], axis=1); mine = mine if side == 'l' else ~mine; q_ = E[mine]; ball = HB.islands(e['indices'], len(E)); big = max(set(ball[mine]), key=lambda k: (ball == k).sum()); g_ = E[ball == big]; A_ = np.c_[2 * g_, np.ones(len(g_))]; sol = np.linalg.lstsq(A_, (g_ ** 2).sum(1), rcond=None)[0]; mid = sol[:3]; rad = np.sqrt(sol[3] + (mid ** 2).sum()); ub = e['uv'][mine][ball[mine] == big]; dd = ((ub - np.median(ub, 0)) ** 2).sum(1); far_ = (ub - .5) ** 2; near_ = np.argsort(far_.sum(1))[:24]; fwd = unit((g_[near_] - mid).mean(0)); log('   middle of its picture', ub[near_[0]].round(3), 'spread', ub.min(0).round(2), ub.max(0).round(2)); log(f'eye {side}: radius {rad * 1000:.1f} mm, joint to front', unit(f - c).round(2), 'taken', fwd.round(2)); up = unit(UP - fwd * fwd[1]); sd = np.cross(up, fwd); d = (q_ - mid) / rad; look[mine] = np.c_[d @ sd, d @ up, d @ fwd, np.ones(len(q_))]
    eyes = dict(meshIndex=EYE, look=put(np.round(np.clip(look, -1.5, 1.5) / 1.5 * 32767), '<i2'))
    def carrier(bone): M = np.eye(4); L_ = op[H.index[bone]].copy(); L_[:3, 3] += TRANSLATION; return np.linalg.inv(L_).T.reshape(-1).tolist()       # standing metres -> the mesh's own space, for something fixed to that joint
    throat = b.from_head([.335, 0, -.108]); jaw = b.from_head([.10, 0, -.10]); chest = K['L']['throat'][len(K['L']['throat']) // 2]
    (OUT / 'dragon-horse.bin').write_bytes(blob); import hashlib; digest = lambda f: hashlib.sha256((OUT / f).read_bytes()).hexdigest()
    pictures = {}
    n = bleed(q['normal'], q['drawn']); e_ = bleed(np.stack([q['edge'], q['tone'], q['along']], 2), q['drawn']); relief = np.stack([n[..., 0] * .5 + .5, n[..., 1] * .5 + .5, e_[..., 0]], 2)
    for name, img, size, quality in (('relief', relief, 2048, 90), ('mask', np.stack([e_[..., 1], e_[..., 2], bleed(q['gap'][..., None], q['drawn'])[..., 0]], 2), 1024, 86), ('web', web_picture(), 512, 84)):
        if img.shape[0] != size: img = cv2.resize(img.astype(np.float32), (size, size), interpolation=cv2.INTER_AREA)
        from PIL import Image; Image.fromarray(np.clip(img * 255 + .5, 0, 255).astype(np.uint8)).save(OUT / f'{name}.webp', 'WEBP', quality=quality, method=6, use_sharp_yuv=True); pictures[name] = dict(file=f'./models/dragon-look/{name}.webp', sha256=digest(f'{name}.webp'), size=size); back = np.asarray(Image.open(OUT / f'{name}.webp')).astype(float) / 255; log(name, (OUT / f'{name}.webp').stat().st_size // 1024, 'KB, off by', (np.abs(back - img).mean((0, 1)) * 255).round(1))
    breed = b.breed; seat = B['seat'] - TRANSLATION; row = dict(schemaVersion=1, tool='tools/dragon-look/build.py', original='Scales, plates, horns, crest, wings, tail, pictures and shaping: original work for this game', dependsOn='WildMesh 3D horse mesh, skeleton, weights, eyes and tack, CC BY-NC 4.0 (to be replaced; every dragon part is placed by landmarks and can be drawn again on another horse body)', sourceSha256=hashlib.sha256(SOURCE.read_bytes()).hexdigest(),
        file='./models/dragon-look/dragon-horse.bin', sha256=digest('dragon-horse.bin'), byteLength=len(blob), meshes=records, skin=skin, body=body, eyes=eyes, armour=armour, dragons=DRAGONS, pictures=pictures, relief=dict(size=2048, dotsPerMetre=Y.k * 2048), armChart=arm_chart(K), carriage=dict(zip(CARRIAGE, breed['carriage'])), sourceSeat=seat.tolist(), wing=dict(bone='spine_04_012', from_=carrier('spine_04_012')), breath=dict(bone='head_019', from_=carrier('head_019'), origin=throat.tolist(), direction=unit(b.face[0] - .20 * b.face[2]).tolist()))
    (OUT / 'manifest.json').write_text(json.dumps(row, indent=1).replace('from_', 'from') + '\n'); log('bin', len(blob) // 1024, 'KB'); return row


def arm_chart(K):
    """The arm's place on the picture as a straight-line map from (round, along) to uv: u = a + b*round + c*along."""
    C, U = K['arm']['chart'], K['arm']['uv']; A = np.c_[np.ones(len(C)), C]; s = np.linalg.lstsq(A, U, rcond=None)[0]; assert np.abs(A @ s - U).max() < 1e-4; return s.T.reshape(-1).tolist()


if __name__ == '__main__':
    quick = '--quick' in sys.argv; K = make(quick); q = K['pic']
    if '--preview' in sys.argv:
        d = Path(sys.argv[sys.argv.index('--preview') + 1]); A = K['A']; b = K['b']; pickle.dump(dict(items=A.items, tail_uv=K['tail_uv'], uv=K['Y'].uv, S=b.skin, N=b.normal, I=b.I, E=b.B['base'][EYE], EI=b.H.meshes[EYE]['indices'], T=b.B['base'][TACK], TI=b.H.meshes[TACK]['indices'], D=b.B['base'][SADDLE], DI=b.H.meshes[SADDLE]['indices'], styles=STYLES, pic={k: v for k, v in q.items() if k in ('normal', 'edge', 'tone', 'gap', 'along', 'drawn')}, hoof=K['hoof'], arm=K['arm']), open(d / 'arm.pkl', 'wb'))
    if not quick: export(K)
