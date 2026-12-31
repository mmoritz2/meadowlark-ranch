"""House furniture: Poly Haven scans (CC0) made small. One mesh per material, whole-number points, webp pictures.
   python3 -I tools/house/pack.py SOURCES OUT [ids…]"""
import sys, os, json, io, struct
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'akhal'))
from thin import thin

# id: source, most triangles, picture size, turn (quarter turns so the front looks to +z), place: f floor, w wall, t top of something, c ceiling
#     parts: keep only the pieces whose name fits; size: another scale
PIECES = {
 'sofa':('Sofa_01',4200,1024,0,'f'), 'sofa_big':('sofa_03',7000,1024,0,'f'), 'armchair':('ArmChair_01',5000,1024,0,'f'), 'chair_green':('GreenChair_01',4300,1024,0,'f'),
 'rocker':('Rockingchair_01',7000,1024,0,'f'), 'lounge':('mid_century_lounge_chair',5500,1024,0,'f'), 'chair_white':('painted_wooden_chair_01',800,1024,0,'f'), 'chair_leather':('dining_chair_02',6500,1024,0,'f'),
 'bench_red':('painted_wooden_bench',700,1024,0,'f'), 'ottoman':('Ottoman_01',4000,1024,0,'f'), 'stool_round':('wooden_stool_01',4000,512,0,'f'), 'stool_white':('painted_wooden_stool',700,512,0,'f'), 'bench_low':('wooden_stool_02',4500,512,0,'f',{'size':1.75}),
 'bed_carved':('GothicBed_01',15000,1024,0,'f'), 'bed_day':('vintage_day_bed',2800,1024,0,'f'),
 'table_round':('round_wooden_table_01',5000,1024,0,'f',{'size':.86}), 'table_blue':('painted_wooden_table',700,1024,0,'f',{'size':.84}), 'table_low':('CoffeeTable_01',6500,1024,0,'f',{'size':.82}), 'table_marble':('coffee_table_round_01',4100,1024,0,'f',{'size':.8}),
 'table_plant':('side_table_tall_01',4200,512,0,'f'), 'table_side':('side_table_01',2800,512,0,'f'), 'night_blue':('painted_wooden_nightstand',500,1024,0,'f'), 'night_dark':('ClassicNightstand_01',2100,512,0,'f'),
 'dresser_oak':('WoodenTable_03',2400,1024,0,'f'), 'shelf_big':('wooden_bookshelf_worn',5200,1024,0,'f',{'size':.92}), 'cupboard_blue':('painted_wooden_cabinet_02',1000,1024,0,'f',{'size':.86}), 'cupboard_white':('painted_wooden_cabinet',2300,1024,0,'f'),
 'drawers':('vintage_wooden_drawer_01',5200,1024,0,'f',{'size':.8}), 'cabinet_carved':('GothicCabinet_01',10000,1024,0,'f',{'size':.86}), 'cabinet_glass':('vintage_cabinet_01',16000,1024,0,'f',{'size':.92}), 'console':('ClassicConsole_01',6000,1024,0,'f'),
 'shelf_light':('wooden_display_shelves_01',3200,1024,1,'f'), 'shelf_steel':('drawer_cabinet',9000,1024,0,'f'), 'commode':('GothicCommode_01',4000,1024,0,'f'), 'chest':('treasure_chest',12000,1024,0,'f'), 'suitcases':('vintage_suitcase',6000,1024,0,'f',{'near':.62}),
 'stove_tall':('scandinavian_masonry_heater',9400,1024,0,'f',{'size':.94}), 'cooker':('electric_stove',7000,1024,0,'f'), 'spinning':('spinning_wheel_01',14000,1024,0,'f'), 'clock_tall':('vintage_grandfather_clock_01',7000,1024,0,'f'),
 'plant_tall':('potted_plant_01',27000,1024,0,'f',{'leaves':.72}), 'plant_leaf':('potted_plant_02',18000,1024,0,'f'),
 'plant_small':('potted_plant_04',5500,512,0,'t'), 'vase_white':('ceramic_vase_01',2600,512,0,'t'), 'vase_brass':('brass_vase_02',3600,512,0,'t'), 'lamp_oil':('vintage_oil_lamp',4500,1024,0,'t'), 'clock_mantel':('mantel_clock_01',8000,512,0,'t'), 'horse_white':('horse_statue_01',9000,512,0,'t',{'size':1.5}), 'horse_bronze':('horse_head',7000,1024,0,'t'),
 'books':('book_encyclopedia_set_01',9000,1024,0,'t'), 'chess':('chess_set',22000,1024,0,'t',{'size':.86}), 'cake_carrot':('carrot_cake',3600,512,0,'t'), 'cake_berry':('strawberry_chocolate_cake',7000,512,0,'t'), 'tea':('tea_set_01',9000,512,0,'t',{'near':.55}), 'goblets':('brass_goblets',4200,512,0,'t'), 'pot':('pot_enamel_01',4500,512,0,'t'), 'bowl':('wooden_bowl_01',3000,512,0,'t'), 'basket':('wicker_basket_01',8000,512,0,'t'), 'basket_lid':('wicker_basket_02',7000,512,0,'f'), 'pillows':('throw_pillows_01',4500,512,0,'t',{'near':.6}),
 'ukulele':('Ukulele_01',5500,1024,0,'w'), 'mirror_gold':('ornate_mirror_01',8000,1024,0,'w',{'size':1.5}), 'shelf_wall':('painted_wooden_shelves',600,1024,0,'w'), 'darts':('dartboard',2600,1024,0,'w'),
 'frame_gold':('fancy_picture_frame_02',12000,512,0,'w',{'size':1.25}), 'frame_oval':('hanging_picture_frame_03',7000,512,0,'w',{'size':1.4}), 'frame_white':('hanging_picture_frame_02',2200,512,0,'w',{'size':1.45}), 'frame_thin':('fancy_picture_frame_01',1000,512,0,'w',{'size':1.6}),
 'chandelier':('Chandelier_01',12000,512,0,'c'), 'lantern_big':('lantern_chandelier_01',6000,512,0,'c'),
}


def matrix(n):
    if 'matrix' in n: return np.array(n['matrix'], float).reshape(4, 4).T
    m = np.eye(4); x, y, z, w = n.get('rotation', (0, 0, 0, 1)); m[:3, :3] = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]]) * np.array(n.get('scale', (1, 1, 1))); m[:3, 3] = n.get('translation', (0, 0, 0)); return m


def read(folder, name):
    g = json.load(open(os.path.join(folder, name + '.gltf'))); bufs = [open(os.path.join(folder, b['uri']), 'rb').read() for b in g['buffers']]
    def acc(i):
        a = g['accessors'][i]; v = g['bufferViews'][a['bufferView']]; t = {5126: '<f4', 5125: '<u4', 5123: '<u2', 5121: 'u1'}[a['componentType']]; k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]; size = np.dtype(t).itemsize * k; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); step = v.get('byteStride', size); raw = np.frombuffer(bufs[v['buffer']], 'u1', offset=o, count=step * (a['count'] - 1) + size)
        return np.lib.stride_tricks.as_strided(raw, (a['count'], size), (step, 1)).copy().view(t).reshape(a['count'], k)
    out = []
    def walk(i, m):
        n = g['nodes'][i]; m = m @ matrix(n)
        if 'mesh' in n:
            for p in g['meshes'][n['mesh']]['primitives']:
                A = p['attributes']; P = acc(A['POSITION']).astype(float) @ m[:3, :3].T + m[:3, 3]; N = acc(A['NORMAL']).astype(float) @ np.linalg.inv(m[:3, :3]); N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9); I = acc(p['indices']).reshape(-1, 3).astype(np.int64)
                if np.linalg.det(m[:3, :3]) < 0: I = I[:, ::-1]
                out.append(dict(P=P, N=N, U=acc(A['TEXCOORD_0']).astype(float), I=I, mat=p.get('material', 0), name=n.get('name', '')))
        for c in n.get('children', []): walk(c, m)
    for r in g['scenes'][g.get('scene', 0)]['nodes']: walk(r, np.eye(4))
    return g, out


def islands(P, I):
    """a number for every loose piece"""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    _, w = np.unique(np.round(P * 1e5).astype(np.int64), axis=0, return_inverse=True); w = w.ravel(); T = w[I]; n = w.max() + 1; e = np.r_[T[:, [0, 1]], T[:, [1, 2]]]; return connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (n, n)), directed=False)[1][T[:, 0]]


def fewer(P, N, U, I, target):
    """thinned; seams in the picture or in the light keep their line"""
    q = np.round(P * 2e5).astype(np.int64); pu, w = np.unique(q, axis=0, return_inverse=True); w = w.ravel(); W = np.zeros((len(pu), 3)); W[w] = P
    T = w[I]; good = (T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2]); I = I[good]; T = T[good]
    corner = np.unique(np.c_[q, np.round(U * 1e5).astype(np.int64), np.round(N * 60).astype(np.int64)], axis=0, return_inverse=True)[1].ravel()
    e = np.r_[T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]; c = np.r_[corner[I][:, [0, 1]], corner[I][:, [1, 2]], corner[I][:, [2, 0]]]; f = e[:, 0] > e[:, 1]; e[f] = e[f][:, ::-1]; c[f] = c[f][:, ::-1]
    o = np.lexsort((e[:, 1], e[:, 0])); e, c = e[o], c[o]; same = (e[1:] == e[:-1]).all(1); uv = (c[1:] == c[:-1]).all(1); seam = np.r_[e[:-1][same & ~uv]]; first = np.r_[True, ~same]; last = np.r_[~same, True]; seam = np.r_[seam, e[first & last]]; seam = np.unique(seam, axis=0)
    if len(T) <= target: return I
    t, src = thin(W, T, int(target), np.ones(len(W)), np.zeros((len(W), 1)), seam)
    # every corner takes the picture place its own piece of skin has at that point
    key = {}
    from collections import defaultdict
    at = defaultdict(list)
    for k, v in zip(w, range(len(w))): at[k].append(v)
    out = np.zeros_like(t)
    for a in range(len(t)):
        old = I[src[a]]; mu = U[old].mean(0); mn = N[old].mean(0)
        for b in range(3):
            c = at[t[a, b]]; out[a, b] = c[0] if len(c) == 1 else min(c, key=lambda v: ((U[v] - mu) ** 2).sum() * 4 + ((N[v] - mn) ** 2).sum() * .05)
    return out


def webp(im, size, q):
    im = im.convert('RGB' if im.mode != 'RGBA' else 'RGBA')
    if max(im.size) > size: im = im.resize((size * im.width // max(im.size), size * im.height // max(im.size)), Image.LANCZOS)
    b = io.BytesIO(); im.save(b, 'WEBP', quality=q, method=6); return b.getvalue()


def pack(id, src, out):
    name, most, size, turn, place, *o = PIECES[id]; o = o[0] if o else {}; folder = os.path.join(src, name); g, parts = read(folder, name)
    if o.get('near'):                                 # laid out side by side for a photograph: moved together
        pass
    k = o.get('size', 1); a = turn * np.pi / 2; R = np.array([[np.cos(a), 0, np.sin(a)], [0, 1, 0], [-np.sin(a), 0, np.cos(a)]])
    for p in parts: p['P'] = p['P'] @ R.T * k; p['N'] = p['N'] @ R.T
    if o.get('leaves'):
        rng = np.random.default_rng(4)
        for p in parts:
            m = g['materials'][p['mat']]
            if m.get('alphaMode', 'OPAQUE') == 'OPAQUE': continue
            il = islands(p['P'], p['I']); n = il.max() + 1; keep = rng.random(n) < o['leaves']; I = p['I'][keep[il]]; il = il[keep[il]]
            for c in np.unique(il):
                v = np.unique(I[il == c]); m0 = p['P'][v].mean(0); p['P'][v] = m0 + (p['P'][v] - m0) * 1.28
            p['I'] = I
    allP = np.concatenate([p['P'][np.unique(p['I'])] for p in parts]); lo, hi = allP.min(0), allP.max(0); mid = (lo + hi) / 2
    off = {'f': [mid[0], lo[1], mid[2]], 't': [mid[0], lo[1], mid[2]], 'w': [mid[0], mid[1], lo[2]], 'c': [mid[0], hi[1], mid[2]]}[place]
    total = sum(len(p['I']) for p in parts); by = {}
    for p in parts:
        want = most * len(p['I']) / total
        I = fewer(p['P'], p['N'], p['U'], p['I'], max(want, 12)); by.setdefault(p['mat'], []).append((p['P'] - off, p['N'], p['U'], I))
    J = dict(asset=dict(version='2.0', generator='meadowlark house'), extensionsUsed=['KHR_mesh_quantization', 'EXT_texture_webp'], extensionsRequired=['KHR_mesh_quantization', 'EXT_texture_webp'], scene=0, scenes=[dict(nodes=[0])], nodes=[], meshes=[dict(primitives=[])], materials=[], textures=[], images=[], samplers=[dict(magFilter=9729, minFilter=9987, wrapS=10497, wrapT=10497)], accessors=[], bufferViews=[], buffers=[]); B = bytearray()
    def view(b, target=None, stride=None):
        while len(B) % 4: B.append(0)
        v = dict(buffer=0, byteOffset=len(B), byteLength=len(b)); B.extend(b)
        if target: v['target'] = target
        if stride: v['byteStride'] = stride
        J['bufferViews'].append(v); return len(J['bufferViews']) - 1
    pics = {}
    def tex(ti, s, q):
        im = g['images'][g['textures'][ti['index']]['source']]['uri']
        if im not in pics:
            pics[im] = len(J['textures']); J['images'].append(dict(bufferView=view(webp(Image.open(os.path.join(folder, im)), s, q)), mimeType='image/webp')); J['textures'].append(dict(sampler=0, extensions=dict(EXT_texture_webp=dict(source=len(J['images']) - 1))))
        return dict(index=pics[im])
    s = float(max(np.abs((hi - off)).max(), np.abs((lo - off)).max())); J['nodes'] = [dict(name=id, mesh=0, scale=[s, s, s])]; tris = 0
    for mat, rows in by.items():
        m = g['materials'][mat]; pb = m.get('pbrMetallicRoughness', {}); M = dict(name=m.get('name', 'm%d' % mat), pbrMetallicRoughness={x: pb[x] for x in ('baseColorFactor', 'metallicFactor', 'roughnessFactor') if x in pb})
        for x in ('alphaMode', 'alphaCutoff', 'doubleSided', 'emissiveFactor'):
            if x in m: M[x] = m[x]
        cut = m.get('alphaMode', 'OPAQUE') != 'OPAQUE'
        if cut: M['alphaMode'] = 'MASK' if m['alphaMode'] == 'MASK' or o.get('leaves') or 'plant' in id else m['alphaMode']; M.setdefault('alphaCutoff', .4) if M['alphaMode'] == 'MASK' else None
        if 'baseColorTexture' in pb: M['pbrMetallicRoughness']['baseColorTexture'] = tex(pb['baseColorTexture'], size, 84 if place != 't' else 78)
        if 'metallicRoughnessTexture' in pb: M['pbrMetallicRoughness']['metallicRoughnessTexture'] = tex(pb['metallicRoughnessTexture'], min(size, 512), 78)
        if 'normalTexture' in m: M['normalTexture'] = tex(m['normalTexture'], size if size < 1024 else 768, 82 if place != 't' else 72)
        J['materials'].append(M)
        P = np.concatenate([r[0] for r in rows]); N = np.concatenate([r[1] for r in rows]); U = np.concatenate([r[2] for r in rows]); n = 0; I = []
        for r in rows: I.append(r[3] + n); n += len(r[0])
        I = np.concatenate(I); qp = np.round(P / s * 32767).astype(np.int64); qn = np.round(N * 127).astype(np.int64); wide = U.min() < 0 or U.max() > 1; qu = np.round(U * 65535).astype(np.int64) if not wide else np.round(U * 1e5).astype(np.int64)
        used, inv = np.unique(np.c_[qp, qn, qu][I.ravel()], axis=0, return_inverse=True); F = inv.reshape(-1, 3); F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]
        # neighbours in the list are neighbours on the thing: smaller after gzip and quicker to draw
        order = np.full(len(used), -1); nxt = 0; c = F[np.argsort(used[F].reshape(len(F), 3, -1)[:, :, 1].mean(1))]
        flat = c.ravel(); u, first = np.unique(flat, return_index=True); order[u[np.argsort(first)]] = np.arange(len(u)); used = used[np.argsort(order)]; F = order[c]; tris += len(F)
        pos = np.zeros((len(used), 4), '<i2'); pos[:, :3] = used[:, :3]; nor = np.zeros((len(used), 4), 'i1'); nor[:, :3] = used[:, 3:6]
        def A(view_, comp, count, type_, norm, **kw): J['accessors'].append(dict(bufferView=view_, componentType=comp, count=count, type=type_, **({'normalized': True} if norm else {}), **kw)); return len(J['accessors']) - 1
        at = dict(POSITION=A(view(pos.tobytes(), 34962, 8), 5122, len(used), 'VEC3', True, min=[int(x) for x in used[:, :3].min(0)], max=[int(x) for x in used[:, :3].max(0)]), NORMAL=A(view(nor.tobytes(), 34962, 4), 5120, len(used), 'VEC3', True),
                  TEXCOORD_0=A(view(used[:, 6:8].astype('<u2').tobytes(), 34962, 4), 5123, len(used), 'VEC2', True) if not wide else A(view((used[:, 6:8] / 1e5).astype('<f4').tobytes(), 34962, 8), 5126, len(used), 'VEC2', False))
        big = len(used) > 65535; J['meshes'][0]['primitives'].append(dict(attributes=at, indices=A(view(F.astype('<u4' if big else '<u2').tobytes(), 34963), 5125 if big else 5123, F.size, 'SCALAR', False), material=len(J['materials']) - 1))
    while len(B) % 4: B.append(0)
    J['buffers'] = [dict(byteLength=len(B))]; j = json.dumps(J, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
    blob = struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(B)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(B), b'BIN\0') + bytes(B); open(os.path.join(out, id + '.glb'), 'wb').write(blob)
    z = (hi - lo); return dict(tris=tris, kb=len(blob) // 1024, size=[round(float(x), 3) for x in z], place=place)


if __name__ == '__main__':
    src, out, *ids = sys.argv[1:]; os.makedirs(out, exist_ok=True); info = {}
    for id in ids or PIECES:
        try: info[id] = pack(id, src, out); print(id, info[id], flush=True)
        except Exception as e:
            import traceback; print(id, 'FAILED', repr(e), traceback.format_exc()[-300:], flush=True)
    p = os.path.join(out, 'sizes.json'); old = json.load(open(p)) if os.path.exists(p) else {}; old.update(info); json.dump(old, open(p, 'w'), indent=0)
