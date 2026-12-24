"""Builds the winged foal while she grows: python3 -I tools/foal-look/build.py [foal-1 ...]

Works like tools/horse-look/build.py and uses its workshop, but writes to assets/models/tale-foal
and never touches a grown horse.
"""
import hashlib, json, sys, time
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import foal_shape
from foal_shape import *  # noqa: F401,F403
sys.modules.pop('build', None)
import importlib.util
spec = importlib.util.spec_from_file_location('grown_build', ROOT / 'tools/horse-look/build.py'); look = importlib.util.module_from_spec(spec); spec.loader.exec_module(look)
import bake, groom  # noqa: E402
import foal_coat, foal_groom, foal_wool  # noqa: E402,F401
from foals import STEPS, COATS  # noqa: E402

OUT = ROOT / 'assets/models/tale-foal'


def main(keys):
    OUT.mkdir(parents=True, exist_ok=True); path = OUT / 'manifest.json'; man = json.loads(path.read_text()) if path.exists() else {}
    man.update(schemaVersion=1, tool='tools/foal-look/build.py', original='Foal shape, relief, coat and hair: original work for this game', dependsOn='WildMesh 3D horse mesh, UVs, skeleton, weights and eyes, CC BY-NC 4.0'); man.setdefault('breeds', {})
    H_ = Horse(); m = H_.meshes[BODY]; look.SIZE, look.COAT, look.OUT = 1024, 1024, OUT; atlas = bake.Atlas(m['uv'], m['indices'], look.SIZE); parts = look.islands(H_.welded[m['indices']], H_.weld_count)[H_.welded]
    shape.build = lambda horse, breed: foal_shape.build(horse, breed['foal'], **{k: breed[k] for k in ('coat', 'hair', 'finish', 'groom')}); look.groom.comb = foal_groom.comb; plain = look.hair; look.hair = lambda H, B, breed: plain(H, foal_groom.lashes(H, B, look.lashes(H)[0], breed), breed)
    for key in keys:
        t = time.time(); foal, dress = STEPS[key], COATS[key]; breed = dict(foal=foal, withers=foal['withers'], frame=True, coat=dict(dress['coat'], kind='down', hair=dress['tone']), hair=dress['hair'], finish=dress['finish'], groom=dict(mane={}))
        look.BREEDS[key] = dict(foal_shape.PLAIN, **breed); row, B = look.make(H_, key, atlas, parts); z = B['rest'][BODY][:, 2]; top = B['skin'][(z > .22) & (z < .32), 1].max()
        row['fitScale'] = round(float(foal['withers'] / top), 6); row = json.loads(json.dumps(row).replace('./models/horse-look/', './models/tale-foal/')); row['withersM'] = foal['withers']; row['carriage'] = {k: 0. for k in CARRIAGE}; B['parts'] = parts; row['wool'] = foal_wool.wool(H_, B, key, breed, OUT); man['breeds'][key] = row; path.write_text(json.dumps(man, separators=(',', ':')) + '\n'); print(key, round(time.time() - t, 1), 's', row['fitScale'], len(row['frame']), 'joints', row['triangles'], 'hair triangles', row['wool']['triangles'], 'wool net', row['wool']['tufts'], 'tufts', flush=True)


if __name__ == '__main__': main([k for k in sys.argv[1:] if k in STEPS] or list(STEPS))
