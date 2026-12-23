"""Builds the hand-shaped horses in assets/models/horse-look.

    python3 tools/horse-look/build.py [breed ...]

Body: carriage, proportions and muscle (shape.py, anatomy.py). Skin: relief and coat
pictures (bake.py, coat.py). Hair: locks (groom.py). Everything drawn here is original;
the mesh, its UVs, skeleton and skin weights still come from the source horse.
"""
import hashlib, json, sys, time
import cv2
import numpy as np
from PIL import Image
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree
from horse_source import *
from breeds import BREEDS, READY
import bake, coat, groom, shape

OUT = ROOT / 'assets/models/horse-look'
SIZE = 2048      # the relief: close up it carries the skin
COAT = 1024      # the coat is soft colour only; a quarter of the memory looks the same
#: Hair colour (linear) and surface of the first three; later breeds carry theirs in breeds.py.
HAIR = {'black': (.0104, .0088, .0085), 'grey': (.232, .232, .236), 'bay-sporthorse': (.0125, .0090, .0076)}
FINISH = {'black': dict(roughness=.41, specularIntensity=.78, envMapIntensity=.80, sheen=.03, fiber=.32), 'grey': dict(roughness=.42, specularIntensity=.90, envMapIntensity=.66, sheen=.04, fiber=.36),
          'bay-sporthorse': dict(roughness=.44, specularIntensity=.86, envMapIntensity=.68, sheen=.03, fiber=.34)}


def islands(indices, count):
    I = np.asarray(indices); return connected_components(coo_matrix((np.ones(len(I) * 2), (np.r_[I[:, 0], I[:, 1]], np.r_[I[:, 1], I[:, 2]])), (count, count)), False)[1]


def to_raw(linear, shift, p, n):
    """Standing metres back to the mesh's own space, through the posed skin."""
    return np.linalg.solve(linear, (p - shift)[..., None])[..., 0], unit(np.einsum('nji,nj->ni', linear, n))


def follow(H, B, i):
    """Tack rides on the finished skin: it takes the muscle and smoothing under it."""
    r = B['rest'][i]; plain = B['field'].warp(B['rest'][BODY], B['field'].carried['parts'][BODY]['p']); d, k = cKDTree(B['rest'][BODY]).query(r, k=6); w = 1 / (d + .004) ** 2; w /= w.sum(1, keepdims=True)
    p = B['base'][i] + ((B['skin'] - plain)[k] * w[..., None]).sum(1) * (1 - smooth(.03, .10, d[:, :1]))
    return reins(H, B, r, p, d[:, 0]) if i == TACK and B['breed'].get('frame') else p


def reins(H, B, r, p, far):
    """Reins hang in one line from the bit to the hand: between the two they take a share of each
    end's movement instead of the neck's, and stay outside the neck."""
    x, y, z = r.T; D = p - r; tree = cKDTree(B['skin']); q = p.copy(); part = islands(H.meshes[TACK]['indices'], len(r)); loose = np.zeros(len(r), bool)
    for c in range(part.max() + 1):       # straps that swing free beside the neck, with their buckles
        m = part == c; loose[m] = far[m].max() > .07 and y[m].min() > 1.5 and z[m].min() > .17 and z[m].max() > .6
    for s in (1, -1):
        m = loose & (np.sign(x + .04) == s) & (np.abs(x + .04) > .03); a, b = m & (np.abs(z - .25) < .05), m & (np.abs(z - 1.29) < .03)
        if not a.any() or not b.any(): continue
        t = np.clip((z[m] - .25) / (1.29 - .25), 0, 1)[:, None]; w = (smooth(.20, .34, z[m]) * (1 - smooth(1.25, 1.32, z[m])))[:, None]; v = p[m] * (1 - w) + (r[m] + D[a].mean(0) * (1 - t) + D[b].mean(0) * t) * w
        # clear of the neck, by an amount that changes slowly along the rein
        e, k = tree.query(v); h = ((v - B['skin'][k]) * B['normal'][k]).sum(1); need = np.maximum(.016 - h, 0) * (e < .2); u = np.linspace(.15, 1.4, 60); worst = np.array([need[np.abs(z[m] - c) < .05].max(initial=0) for c in u]); g = np.exp(-((u[:, None] - u[None]) / .07) ** 2); worst = (g @ worst) / g.sum(1); v[:, 0] += s * np.interp(z[m], u, worst) * 1.15 * w[:, 0]; q[m] = v
    return q


def lashes(H):
    """Eyelash cards are kept where they are; they only borrow a strand column of our own picture."""
    m = H.meshes[HAIR_ID]; lab = islands(m['indices'], len(m['raw'])); r = H.rest['parts'][HAIR_ID]['p']; eyes = [H.rest['joints'][b] for b in ('eye_l_059', 'eye_r_063')]; keep, uv = [], np.zeros((len(r), 2))
    for c in range(lab.max() + 1):
        s = np.where(lab == c)[0]; e = min(eyes, key=lambda q: np.linalg.norm(r[s].mean(0) - q)); far = np.linalg.norm(r[s] - e, axis=1)
        if far.max() > .058 or len(s) > 40: continue
        keep.append(s); u, _, v = np.linalg.svd(r[s] - r[s].mean(0), full_matrices=False); a, b = (r[s] - r[s].mean(0)) @ v[0], (r[s] - r[s].mean(0)) @ v[1]; a = a if np.corrcoef(a, far)[0, 1] > 0 else -a; q = lambda t: (t - t.min()) / max(np.ptp(t), 1e-6)
        uv[s] = np.stack([(6 + .1 + .8 * q(b)) / groom.STRIPS, .30 + .66 * q(a)], 1)
    ids = np.concatenate(keep); new = np.full(len(r), -1); new[ids] = np.arange(len(ids)); t = m['indices']; t = t[(new[t] >= 0).all(1)]
    return ids, uv[ids], new[t]


HAIR_ID = 2


def hair(H, B, breed):
    B['tack'] = follow(H, B, TACK)
    ids, luv, lt = lashes(H); C, S = groom.comb(H, B, breed, groom.TOTAL - len(ids)); G = C.done(); assert C.count + len(ids) == groom.TOTAL, (C.count, len(ids))
    carried = B['field'].carried; op = carried['operators']; source = H.meshes[HAIR_ID]; src = carried['parts'][HAIR_ID]['p']; lab = islands(source['indices'], len(source['raw']))
    raw = source['raw']; big = np.array([np.ptp(raw[lab == c], axis=0).max() >= 4 for c in range(lab.max() + 1)])[lab]; zc = np.array([(raw[lab == c, 2].min() + raw[lab == c, 2].max()) / 2 for c in range(lab.max() + 1)])[lab]
    pool = {'tail': np.where(zc < -60)[0], 'forelock': np.where(big & (zc > 112))[0], 'mane': np.where(big & (zc >= -60) & (zc <= 112))[0]}
    dense = np.zeros((C.count, 677), np.float32); start = 0; full = lambda m, i: np.eye(677, dtype=np.float32)[m['joints'][i]].transpose(0, 2, 1) @ m['weights'][i][..., None].astype(np.float32)
    skin = cKDTree(B['skin']); trees = {k: cKDTree(src[v] + ([0, breed['dock'], 0] if k == 'tail' else [0, 0, 0])) for k, v in pool.items()}; body = H.meshes[BODY]; roots = []
    for part, cols in zip(C.p, C.cols):
        n = len(part); role = G['role'][start]; mid = part.reshape(-1, cols, 3).mean(1)
        if role in ('tail', 'forelock'): _, k = trees[role].query(mid, k=5); w = full(source, pool[role][k].ravel())[..., 0].reshape(len(mid), 5, 677).mean(1)
        else:
            _, k = skin.query(mid, k=5); w = full(body, k.ravel())[..., 0].reshape(len(mid), 5, 677).mean(1)
            if role == 'mane': _, k = trees['mane'].query(mid, k=5); v = full(source, pool['mane'][k].ravel())[..., 0].reshape(len(mid), 5, 677).mean(1); s = np.linspace(0, .45, len(mid))[:, None]; w = w * (1 - s) + v * s
        for _ in range(3): w = np.concatenate([w[:1], (w[:-2] + 2 * w[1:-1] + w[2:]) / 4, w[-1:]])
        dense[start:start + n] = np.repeat(w, cols, 0); roots.append(dict(start=start, count=n, cols=cols, role='lash' if role == 'feather' else str(role))); start += n
    J = np.argsort(-dense, 1)[:, :4]; W = np.take_along_axis(dense, J, 1).astype(float); W /= W.sum(1, keepdims=True)
    J, W = np.r_[J, source['joints'][ids]], np.r_[W, source['weights'][ids]]; q = np.einsum('nw,nwij->nij', W, op[J]); p = np.r_[G['p'], B['base'][HAIR_ID][ids]]; n = np.r_[G['n'], carried['parts'][HAIR_ID]['n'][ids]]
    L = q[:, :3, :3]; raw, nr = to_raw(q[:, :3, :3], q[:, :3, 3] + TRANSLATION, p, n); tri = np.r_[G['t'], lt + C.count]; assert len(tri) <= groom.LIMIT, len(tri)
    across = np.zeros_like(raw); across[:C.count] = unit(np.linalg.solve(L[:C.count], G['a'][..., None])[..., 0]); across[C.count:] = unit(np.cross(nr[C.count:], [0, 0, 1.]) + 1e-6)
    return dict(position=raw, normal=nr, across=across, uv=np.r_[G['uv'], luv], joints=J, weights=W, index=tri, locks=roots, lash=[C.count, len(ids)], standing=p, count=C.count), G


def webp(path, rgb, size=None, **k):
    if size: rgb = cv2.resize(rgb.astype(np.float32), (size, size), interpolation=cv2.INTER_AREA)
    Image.fromarray(np.clip(rgb * 255 + .5, 0, 255).astype(np.uint8)).save(path, 'WEBP', **k); return dict(file='./models/horse-look/' + path.name, sha256=hashlib.sha256(path.read_bytes()).hexdigest())


def groove(B, r, n):
    """How much a point lies below (-) or above (+) the muscle around it, in millimetres: lines and broad forms."""
    R, k = B['relief'], B['relief_scale'] * 1000; return (R.height(r, n) - R.height(r, n, .022)) * k, (R.height(r, n, .022) - R.height(r, n, .090)) * k


def make(H, key, atlas, parts, neutral=False):
    breed = BREEDS[key]; H = H.supple(breed['supple']) if breed.get('supple') else H; B = shape.build(H, breed); B['breed'] = breed; m = H.meshes[BODY]; blob = bytearray(); records = []
    def put(a, kind):
        while len(blob) % 4: blob.append(0)
        at = len(blob); a = np.ascontiguousarray(a.astype(kind)); blob.extend(a.tobytes()); return dict(byteOffset=at, count=int(a.size))
    def packed(v): s = max(np.abs(v).max(), 1e-9) / 32767; return dict(put(np.round(v / s).reshape(-1), '<i2'), scale=float(s))
    carried = B['field'].carried['parts']
    for i in (BODY, EYE, TACK, SADDLE):
        c = carried[i]; p = B['skin'] if i == BODY else follow(H, B, i) if i in (TACK, SADDLE) else B['base'][i]; n = B['normal'] if i == BODY else smooth_normals(H, i, p)
        raw, nr = to_raw(c['linear'], c['p'] - np.einsum('nij,nj->ni', c['linear'], B['field'].frame.meshes[i]['raw']), p, n)
        records.append(dict(meshIndex=i, name=H.meshes[i]['name'], vertexCount=len(p), positionDelta=packed(raw - H.meshes[i]['raw']), normalDelta=packed(nr - unit(H.meshes[i]['normal']))))
    i = H.softened; skin = dict(meshIndex=BODY, vertices=put(i, '<u2'), joints=put(m['joints'][i], '<u2'), weights=put(np.round(m['weights'][i] * 65535), '<u2'))
    h, G = hair(H, B, breed); lo, hi = h['position'].min(0), h['position'].max(0)
    groomed = dict(meshIndex=HAIR_ID, name=H.meshes[HAIR_ID]['name'], vertexCount=groom.TOTAL, min=lo.tolist(), max=hi.tolist(), position=put(np.round((h['position'] - lo) / (hi - lo) * 65535), '<u2'), normal=put(np.round(h['normal'] * 32767), '<i2'), across=put(np.round(np.c_[h['across'], np.ones(groom.TOTAL)] * 127), '<i1'),
                   uv=put(np.round(h['uv'] * 65535), '<u2'), joints=put(h['joints'], '<u2'), weights=put(np.round(h['weights'] * 65535), '<u2'), index=put(h['index'], '<u2'), locks=put(np.array([[l['start'], l['count'], l['cols'], ('mane', 'forelock', 'tail', 'lash').index(l['role'])] for l in h['locks']]), '<u2'), lash=h['lash'])
    (OUT / f'{key}.bin').write_bytes(blob)
    r, n, base, seen, want, height = bake.relief_normal(atlas, B); tangent = bake.tangent_map(atlas, B['skin'], seen, want); pic = atlas.picture(tangent)
    sky = np.clip(atlas.at(bake.sky_light(B['skin'], B['normal'], B['skin'], m['indices'], 90, 900)), 0, 1); s = coat.Skin(r, n, B['field'], H.rest['joints'], parts[m['indices'][atlas.tri, 0]]); pts = r[np.random.default_rng(1).permutation(len(r))[:90000]]; s.groove = groove(B, r, n)
    relief = webp(OUT / f'{key}-relief.webp', pic * .5 + .5, quality=93, method=6); paint = webp(OUT / f'{key}-coat.webp', coat.enc(atlas.picture(coat.paint(key, breed, s, pts, height, sky), atlas.over_the_edge(islands(m['indices'], len(m['uv'])), H.rest['parts'][BODY]['p']) if breed['coat'].get('kind') == 'pearl' else None)), COAT, quality=95 if breed['coat'].get('kind') == 'pearl' else 88, method=6)
    if neutral: webp(OUT / 'neutral.webp', coat.enc(atlas.picture(coat.neutral(s, pts, height, sky))), COAT, quality=86, method=6)
    seat = B['seat'] - TRANSLATION
    row = dict(id=key, file=f'./models/horse-look/{key}.bin', sha256=hashlib.sha256(blob).hexdigest(), byteLength=len(blob), meshes=records, skin=skin, groom=groomed, coat=dict(paint, hairColorLinear=list(breed.get('hair') or HAIR[key])), relief=relief, carriage=dict(zip(CARRIAGE, breed['carriage'])), finish=breed.get('finish') or FINISH[key], sourceSeat=seat.tolist(), triangles=int(len(h['index'])), **(dict(proud=True) if breed.get('proud') else {}))
    if breed.get('frame'):
        # bone lengths, and the size in the game: the withers stand where the breed's own height says
        z = H.rest['parts'][BODY]['p'][:, 2]; row.update(frame={k: [round(float(v), 6) for v in d] for k, d in B['field'].frame.offsets.items()}, fitScale=round(float(breed['withers'] / (B['skin'][(z > .22) & (z < .32), 1].max() + .045)), 6))
    B['groom'] = G; return row, B


def smooth_normals(H, i, p):
    """Fresh normals for a bent part: turn the source normal by how its surface turned."""
    I = H.meshes[i]['indices']; q = H.meshes[i]['raw']; o = H.rest['parts'][i]; f = lambda v: shape.smooth_normals(v, I, lambda a: a); a, b = f(o['p']), f(p); axis = np.cross(a, b); c = (a * b).sum(1, keepdims=True); n = o['n']
    return unit(n * c + np.cross(axis, n) + axis * (axis * n).sum(1, keepdims=True) / np.maximum(1 + c, .1))


def save(man, path): path.write_text(json.dumps(man, indent=1) + '\n')


def main(keys):
    OUT.mkdir(parents=True, exist_ok=True); H = Horse(); m = H.meshes[BODY]; atlas = bake.Atlas(m['uv'], m['indices'], SIZE); I = H.welded[m['indices']]; parts = islands(I, H.weld_count)[H.welded]; path = OUT / 'manifest.json'
    man = json.loads(path.read_text()) if path.exists() else {}; man.update(schemaVersion=1, tool='tools/horse-look/build.py', source=SOURCE.name, sourceSha256=hashlib.sha256(SOURCE.read_bytes()).hexdigest(), original='Shape, relief, coat and hair: original work for this game', dependsOn='WildMesh 3D horse mesh, UVs, skeleton, weights, eyes and tack, CC BY-NC 4.0'); man.setdefault('breeds', {})
    if not (OUT / 'strands.webp').exists() or 'strands' in keys: l, a = groom.strands(); Image.fromarray(np.dstack([l, l, l, a]).__mul__(255).round().astype(np.uint8)).save(OUT / 'strands.webp', 'WEBP', quality=88, alpha_quality=95, method=6, exact=True)
    man['strands'] = dict(file='./models/horse-look/strands.webp', sha256=hashlib.sha256((OUT / 'strands.webp').read_bytes()).hexdigest())
    for key in keys:
        if key not in BREEDS: continue
        t = time.time(); man['breeds'][key], _ = make(H, key, atlas, parts, key == 'bay-sporthorse'); print(key, round(time.time() - t, 1), 's', man['breeds'][key].get('fitScale'), len(man['breeds'][key].get('frame', [])), 'joints', man['breeds'][key]['triangles'], 'hair triangles', flush=True); save(man, path)
    if (OUT / 'neutral.webp').exists(): man['neutral'] = dict(file='./models/horse-look/neutral.webp', sha256=hashlib.sha256((OUT / 'neutral.webp').read_bytes()).hexdigest())
    save(man, path)


if __name__ == '__main__': main(sys.argv[1:] or [k for k in BREEDS if k in READY])
