"""python3 -I tools/akhal/mane_torn.py  -  takes torn locks out of the lean one's mane, in assets/models/akhal/akhal.glb

Between two rows of the skin the crest changes from the rib cage to the neck. A lock whose root has one corner on each side
of that border was torn into a long pale slab when he lowered his head. Its triangles are folded up to nothing."""
import pathlib, sys
import numpy as np
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from glb import Glb

FILE = pathlib.Path(__file__).resolve().parents[2] / 'assets/models/akhal/akhal.glb'; ROWS = 14; JUMP = .45


def clean(path=FILE):
    g = Glb(path); q = [m for m in g.j['meshes'] if m['name'] == 'AkhalMane'][0]['primitives'][0]; a = q['attributes']; J = g.get(a['JOINTS_0']).astype(int); W = g.get(a['WEIGHTS_0']); names = [str(g.name(j)) for j in g.j['skins'][0]['joints']]
    trunk = np.array([n.startswith(('DEF-spine', 'DEF-scapula')) for n in names]); share = (W * trunk[J]).sum(1).reshape(-1, ROWS); torn = np.flatnonzero(abs(share[:, 0] - share[:, 1]) > JUMP)
    I = g.j['accessors'][q['indices']]; b = g.j['bufferViews'][I['bufferView']]; t = np.dtype({5123: '<u2', 5125: '<u4'}[I['componentType']]); data = bytearray(open(path, 'rb').read()); at = len(data) - len(g.b) + b.get('byteOffset', 0) + I.get('byteOffset', 0); T = np.frombuffer(bytes(data[at:at + I['count'] * t.itemsize]), t).reshape(-1, 3).copy(); k = np.isin(T[:, 0] // ROWS, torn); new = k & (T[:, 0] != T[:, 1]); T[k] = T[k][:, :1]
    if new.any(): data[at:at + T.nbytes] = T.tobytes(); path.write_bytes(data)
    return torn, int(new.sum())


if __name__ == '__main__': print('torn locks, triangles folded up now:', *clean())
