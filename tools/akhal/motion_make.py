"""python3 -I tools/akhal/motion_make.py [check]  -  all movements of the Akhal-Teke into assets/models/akhal/motion.bin

The file: 4 bytes length of the heading, the heading (JSON), then whole numbers of 2 bytes. Per clip and moment first the
turns of its `rot` bones (x y z of the turn away from the standing horse in the bone's own frame, w is positive and left
out), then the shifts of its `pos` bones in tenths of a millimetre. Turns away from standing, so that a horse with the same
bones who stands differently (the proud one) keeps his own carriage in every movement."""
import json, sys, time
import pathlib
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import numpy as np
from motion_rig import Rig, FEET, FILE, quat
from motion_gait import Gait, Fold, Tail, stride
from motion_paces import PACES, ROUND, mirrored
from motion_act import Jump, ACTS, Stand
import motion_idle

OUT = pathlib.Path(__file__).resolve().parents[2] / 'assets/models/akhal/motion.bin'; FRAMES = {'Walk': 30, 'Trot': 24, 'Cante': 28, 'Gallo': 28}


def mul(a, b): return np.stack([a[..., 3] * b[..., 0] + a[..., 0] * b[..., 3] + a[..., 1] * b[..., 2] - a[..., 2] * b[..., 1], a[..., 3] * b[..., 1] - a[..., 0] * b[..., 2] + a[..., 1] * b[..., 3] + a[..., 2] * b[..., 0], a[..., 3] * b[..., 2] + a[..., 0] * b[..., 1] - a[..., 1] * b[..., 0] + a[..., 2] * b[..., 3], a[..., 3] * b[..., 3] - a[..., 0] * b[..., 0] - a[..., 1] * b[..., 1] - a[..., 2] * b[..., 2]], -1)


class Book:
    def __init__(self, rig):
        self.r = rig; n = len(rig.name); u = rig.up; self.q0 = np.array([quat((np.eye(3) if u[k] < 0 else rig.R0[u[k]]).T @ rig.R0[k]) for k in range(n)]); self.t0 = np.array([(np.eye(3) if u[k] < 0 else rig.R0[u[k]]).T @ (rig.p0[k] - (0 if u[k] < 0 else rig.p0[u[k]])) for k in range(n)]); self.clips = []; self.data = []; self.size = 0; self.kept = {}

    def add(self, name, poses, seconds, loop, face=None, **more):
        """poses of one stride (loop: the first is not repeated at the end) or of a whole movement"""
        got = [p.locals() for p in poses]; q = np.array([g[0] for g in got]); t = np.array([g[1] for g in got]); d = mul(np.broadcast_to(self.q0 * [-1, -1, -1, 1], q.shape), q); d *= np.where(d[..., 3:] < 0, -1, 1); m = t - self.t0
        if face:
            for i in range(len(poses)):
                for k, (a, b) in face(seconds * i / (len(poses) - (0 if loop else 1))).items(): d[i, k] = a; m[i, k] = b
        self.put(name, d, m, seconds, loop, **more)

    def put(self, name, d, m, seconds, loop, **more):
        rot = [k for k in range(d.shape[1]) if np.abs(d[:, k, :3]).max() > 4e-4]; pos = [k for k in range(m.shape[1]) if np.abs(m[:, k]).max() > 1.5e-4]; a = np.round(np.clip(d[:, rot, :3], -1, 1) * 32767).astype('<i2').reshape(len(d), -1); b = np.round(m[:, pos] * 1e4).astype('<i2').reshape(len(m), -1); body = np.concatenate([a, b], 1); self.clips.append(dict(name=name, seconds=round(seconds, 5), frames=len(d), loop=bool(loop), rot=rot, pos=pos, at=self.size, **more)); self.data.append(body.tobytes()); self.size += body.size; self.kept[name] = (d, m)

    def save(self, path=OUT, **more):
        head = json.dumps(dict(bones=['DEF-' + n for n in self.r.name], clips=self.clips, **more), separators=(',', ':')).encode(); head += b' ' * (-(4 + len(head)) % 4); path.write_bytes(np.uint32(len(head)).tobytes() + head + b''.join(self.data)); return path.stat().st_size


def gaits(rig, book, fold, tail, only=None):
    out = {}; r5 = lambda v: round(float(v), 5)
    for name, k in list(PACES.items()) + [(n, dict(PACES[a], **more)) for n, (a, more) in ROUND.items()]:
        for lead in ('L', 'R') if name.startswith(('Canter', 'Gallop')) else ('',):
            full = f'{name} {lead}'.strip(); k2 = dict(k)
            if only and full not in only: continue
            if lead == 'R': k2.update(down=mirrored(k['down']))
            if name in ROUND:
                k2['like'] = out[f'{ROUND[name][0]} {lead}'.strip()][0]
                if lead == 'R': k2.update({n: -k2[n] for n in ('spin', 'bank', 'curl') if n in k2})
            g = Gait(rig, fold, **k2); n = FRAMES.get(name[:5].strip(), 28); ps = stride(g, n, tail); out[full] = (g, ps)
            book.add(full, ps, g.seconds, True, speed=r5(-g.speed if name == 'Back' else g.speed), spin=r5(g.spin), down={f: r5(v) for f, v in g.down.items()}, stay={b: r5(v) for b, v in g.stay.items()})
    return out


def soles(rig):
    """places round the edge of each sole, in the frame of its hoof"""
    out = []
    for f in FEET:
        h = rig.chain[f][-1]; q = rig.sole[f]; a = np.arange(8) / 8 * 2 * np.pi; k = sorted({int(np.argmax((q - q.mean(0)) @ [np.cos(x), 0, np.sin(x)])) for x in a}); out.append([h, np.round((q[k] - rig.p0[h]) @ rig.R0[h], 4).tolist()])
    return out


def make(say=print):
    t = time.time(); rig = Rig(); fold = Fold(rig); tail = Tail(rig); book = Book(rig); out = gaits(rig, book, fold, tail)
    for lead in 'LR':
        for name, pace, v in (('Jump slow', 'Canter slow', 4.5), ('Jump', 'Canter', 9.)): a = Jump(rig, tail, canter=out[f'{pace} {lead}'][0], lead=lead, speed=v); book.add(f'{name} {lead}', a.poses(), a.seconds, False, speed=v)
    motion_idle.stand(rig, book, tail)
    for key, A in ACTS.items(): a = A(rig, tail); book.add('Act ' + key, a.poses(), a.seconds, False, face=motion_idle.mouth(rig) if key == 'graze' else None, act=key)
    size = book.save(lids=motion_idle.lids(rig), soles=soles(rig)); say(OUT.name, round(size / 1e3), 'KB', len(book.clips), 'clips', round(time.time() - t), 's'); return rig, book, out


if __name__ == '__main__':
    rig, book, out = make()
    if 'check' in sys.argv:
        import motion_check; motion_check.report()
