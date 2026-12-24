"""Pictures of what game.mjs wrote: the horse of the game with saddle, bridle and reins, without the game.
python3 -I tools/akhal/tack.py GAME.json OUT.jpg [frame] [view ...]"""
import json, sys, pathlib
sys.path[:0] = [str(pathlib.Path(__file__).resolve().parent)]
import numpy as np, cv2
import look
from glb import Glb
from horse import WORK, normals
from pack import OUT

VIEWS = dict(look.VIEWS, saddle=((2.2, 1.75, .35), (0, 1.35, .05), 34), saddletop=((.9, 2.7, -.9), (0, 1.45, .05), 34), bridle=((1.25, 1.85, 1.75), (0, 1.72, 1.2), 34), bridlefront=((.45, 1.9, 2.5), (0, 1.74, 1.25), 26), chest=((1.6, 1.3, 2.6), (0, 1.3, .3), 38), whole=((4.2, 1.5, .5), (0, 1.1, .15), 38), three=((2.7, 1.7, 3.6), (0, 1.15, .1), 36), rider=((.0, 2.5, -1.3), (0, 1.7, 1.2), 60), behind=((-2.4, 1.9, -3.2), (0, 1.1, 0), 36))


def parts(frame, coat=True):
    g = Glb(WORK / 'first.glb'); rd = lambda k: cv2.imdecode(np.frombuffer(g.image(['rgb', 'normal', 'rm'].index(k)), np.uint8), cv2.IMREAD_COLOR)[..., ::-1].astype(np.float32) / 255; out = []  # as packed
    for q in frame['parts']:
        P = np.array(q['p'], float).reshape(-1, 3); T = np.array(q['i'], np.int64).reshape(-1, 3)
        if not len(P) or not len(T): continue
        d = dict(p=P, n=normals(P, T), i=T, uv=np.array(q['uv']).reshape(-1, 2) if q['uv'] else np.zeros((len(P), 2)), rgb=np.broadcast_to(np.clip(np.array(q['color'][:3]), 0, 1) ** (1 / 2.2), (2, 2, 3)).astype(np.float32), rough=.6, metal=q['metal'], two=True)
        if q['name'] == 'AkhalBody' and coat: rm = rd('rm'); d.update(rgb=rd('rgb'), normal=rd('normal'), rough=rm[..., 1], metal=rm[..., 2], two=False)
        if q['name'] == 'AkhalEyes': d.update(rgb=np.full((2, 2, 3), .06, np.float32), rough=.15)
        if q['name'] == 'AkhalLashes': continue
        if q['name'] in ('AkhalTail', 'AkhalMane'):
            im = cv2.imread(str(WORK / 'strands.png'), cv2.IMREAD_UNCHANGED).astype(np.float32) / 255; d.update(rgb=im[..., 2::-1], cut=(im[..., 3], .35))
        out.append(d)
    return out


if __name__ == '__main__':
    frames = json.load(open(sys.argv[1])); f = next(q for q in frames if q['name'] == (sys.argv[3] if len(sys.argv) > 3 else 'stand')); ps = parts(f); v = sys.argv[4:] or ['whole', 'saddle', 'saddletop', 'bridle', 'bridlefront', 'chest']; o = [look.shot(ps, *VIEWS[k], size=(960, 720), aa=2 if len(v) < 3 else 1) for k in v]; look.save(sys.argv[2], look.grid([o[i:i + 3] for i in range(0, len(o), 3)]) if len(o) > 1 else o[0])
