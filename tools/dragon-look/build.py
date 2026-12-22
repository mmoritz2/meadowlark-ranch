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
    js = "import {leatherWingShape,leatherWingPose} from '%s';const s=leatherWingShape('near');const P=new Float32Array(s.count*3),N=new Float32Array(s.count*3);s.solve(leatherWingPose({open:1,glide:1}),P,N);const f=v=>Array.from(v);console.log(JSON.stringify({p:f(P),n:f(N),i:f(s.index),chart:f(s.chart),along:f(s.along)}));" % (ROOT / 'assets/leather-wings.js')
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
    aw = np.stack([np.gradient(aP[:, 0]) * 0 + 1, aP[:, 0] * 0, aP[:, 0] * 0], 1); o = np.argsort(aC[:, 1]); cen = np.stack([np.convolve(np.pad(aP[o, d], 14, 'edge'), np.ones(29) / 29, 'valid') for d in range(3)], 1); g = np.gradient(cen, axis=0); aw[o] = unit(np.stack([np.convolve(np.pad(g[:, d], 20, 'edge'), np.ones(41) / 41, 'valid') for d in range(3)], 1)); asz = np.interp(aC[:, 1], [0, .3, .6, 1], [.030, .026, .019, .013])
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


if __name__ == '__main__':
    quick = '--quick' in sys.argv; K = make(quick); d = Path(sys.argv[sys.argv.index('--preview') + 1]); q = K['pic']
    cv2.imwrite(str(d / 'normal.png'), (np.clip(bleed(q['normal'], q['drawn']) * .5 + .5, 0, 1) * 255).astype(np.uint8)[..., ::-1]); cv2.imwrite(str(d / 'edge.png'), (np.stack([q['edge'], q['tone'], q['gap']], 2) * 255).clip(0, 255).astype(np.uint8))
    A = K['A']; b = K['b']; pickle.dump(dict(items=A.items, tail_uv=K['tail_uv'], uv=K['Y'].uv, S=b.skin, N=b.normal, I=b.I, E=b.B['base'][EYE], EI=b.H.meshes[EYE]['indices'], T=b.B['base'][TACK], TI=b.H.meshes[TACK]['indices'], D=b.B['base'][SADDLE], DI=b.H.meshes[SADDLE]['indices'], styles=STYLES, pic={k: v for k, v in q.items() if k in ('normal', 'edge', 'tone', 'gap', 'along', 'drawn')}, hoof=K['hoof'], arm=K['arm']), open(d / 'arm.pkl', 'wb'))
