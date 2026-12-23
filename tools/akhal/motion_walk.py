"""A walk in four beats, made from the legs of his own trot: each hind foot, then the forefoot of the same side, a quarter of
a stride apart; every foot stays on the ground for six tenths of the stride; the back swings little and the neck nods softly."""
import numpy as np
import carriage

FRAMES, SECONDS, STAY = 32, 1.06, .60
DOWN = dict(HL=0., FL=.25, HR=.5, FR=.75)                      # when each foot comes down, in parts of the stride
TROT = dict(FL=0., HR=0., FR=.5, HL=.5)                        # the same in his trot
LEFT = dict(F=.409, H=.455)                                   # how long a foot stays down in his trot
FORE = ('scapula', 'humerus', 'radius', 'metacarpus', 'fore_', 'elbow', 'shoulder', 'pectoral'); HIND = ('femur', 'tibia', 'metatarsus', 'hind_', 'stifle', 'hock', 'glute')


def at(v, x, turn):
    """a repeating track at the places x (0..1), smoothly between its pictures"""
    m = len(v) - 1; x = (np.asarray(x) % 1) * m; i = np.floor(x).astype(int) % m; f = (x - np.floor(x))[:, None]; p = [v[(i + k) % m] for k in (-1, 0, 1, 2)]
    if turn: p = [q * np.where((q * p[1]).sum(1, keepdims=True) < 0, -1, 1) for q in p]
    a, b, c, d = p; q = .5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f ** 2 + (3 * b - 3 * c + d - a) * f ** 3); return q / np.linalg.norm(q, axis=1, keepdims=True) if turn else q


def place(foot, u):
    """the moment of the trot that this foot shows at the moment u of the walk"""
    w = (u - DOWN[foot]) % 1; stay = LEFT[foot[0]]; return TROT[foot] + np.where(w < STAY, w / STAY * stay, stay + (w - STAY) / (1 - STAY) * (1 - stay))


def mean(v, turn):
    v = v[:-1]
    if not turn: return v.mean(0)
    return np.linalg.eigh(v.T @ v)[1][:, -1]


def walk(g, trot):
    """tracks of the walk, still hanging where the trot had him"""
    u = np.arange(FRAMES + 1) / FRAMES; out = {}
    for (n, k), v in trot.items():
        name = g.name(n).replace('DEF-', ''); side = name[-1] if name[-2:] in ('.L', '.R') else ''; turn = k == 'rotation'
        limb = 'F' if side and name.startswith(FORE) else 'H' if side and name.startswith(HIND) else ''
        if limb: out[(n, k)] = at(v, place(limb + side, u), turn); continue
        m = mean(v, turn); q = at(v, u + (.25 if turn else 0), turn); share = .35 if turn else .0    # trunk, head and tail: a third of the trot's swing, none of its bounce
        if turn: m = m * np.sign(m @ v[0]); q = q * np.sign((q * m).sum(1, keepdims=True)); q = m + share * (q - m); q /= np.linalg.norm(q, axis=1, keepdims=True)
        else: q = m + share * (q - m)
        out[(n, k)] = q
    return out


HOOF = dict(FL='fore_hoof.L', FR='fore_hoof.R', HL='hind_hoof.L', HR='hind_hoof.R')
CHAIN = dict(F=(('humerus', .8), ('radius', 1.), ('metacarpus', .35), ('fore_hoof', 0)), H=(('femur', 1.), ('tibia', 1.), ('metatarsus', .6), ('hind_hoof', 0)))   # joints that may give, and how readily


def poses(tracks, frames):
    """picture by picture {bone: {rotation, translation, scale}}"""
    out = [{} for _ in range(frames)]
    for (n, k), v in tracks.items():
        for i in range(frames): out[i].setdefault(n, {})[k] = np.array(v[i], float)
    return out


def hooves(h, now):
    """for each hoof, picture by picture: how high its lowest point is over the ground, and how far ahead it is"""
    from glb import skinned
    out = {}
    for f, n in HOOF.items(): k = np.flatnonzero(h.share('DEF-' + n) > .6); q = [skinned(h.P[k], h.P[k], h.J[k], h.W[k], h.bones(p))[0] for p in now]; out[f] = np.array([[a[:, 1].min(), a[:, 2].mean()] for a in q])
    return out


def move(g, p, n, M):
    """the rigid move M of the world on bone n of the pose p"""
    Wp = g.world(p)[g.par[n]]; s = np.cbrt(np.linalg.det(Wp[:3, :3])); Q = Wp.copy(); Q[:3, :3] /= s; F = np.linalg.inv(Q) @ M @ Q; F[:3, 3] /= s; carriage.put(g, p, n, F)


def reach(g, p, foot, goal):
    """the joints of one leg give a little, so that the hoof goes up by goal[0] and ahead by goal[1]; it keeps its slant"""
    bones = [(g.node(f'DEF-{n}.{foot[1]}'), w) for n, w in CHAIN[foot[0]]]; hoof = bones[-1][0]; start = g.world(p)[hoof][:3, 3].copy(); want = start[1:] + goal; total = 0
    for _ in range(5):
        W = g.world(p); at = W[hoof][:3, 3]; e = want - at[1:]
        if np.abs(e).max() < 3e-4: break
        J = np.array([[(at - W[n][:3, 3])[2] * w, -(at - W[n][:3, 3])[1] * w] for n, w in bones[:-1]]).T; q = J.T @ np.linalg.solve(J @ J.T + 1e-4 * np.eye(2), e)
        for (n, w), a in zip(bones, q): a = float(np.clip(a * w, -.12, .12)); total += a; move(g, p, n, carriage.rigid(carriage.LATERAL, np.degrees(a), g.world(p)[n][:3, 3]))
    move(g, p, hoof, carriage.rigid(carriage.LATERAL, -np.degrees(total), g.world(p)[hoof][:3, 3])); return p


def grounded(g, h, tracks, rounds=3):
    """every foot that carries him stands on the ground and goes back at one and the same even speed; what that takes
    fades out while the foot swings. The back is held at one height, low enough for his legs."""
    u = np.arange(FRAMES) / FRAMES; now = poses(tracks, FRAMES); y = hooves(h, now); stands = {f: (u - DOWN[f]) % 1 < STAY for f in y}; low = np.quantile(np.concatenate([y[f][stands[f], 0] for f in y]), .72)
    for p in now: move(g, p, g.node('DEF-pelvis'), np.block([[np.eye(3), np.array([[0], [-low], [0]])], [np.zeros((1, 3)), np.ones((1, 1))]]))
    y = hooves(h, now); pace = {f: np.polyfit((u - DOWN[f])[stands[f]] % 1, y[f][stands[f], 1], 1)[0] for f in y}; v = np.mean(list(pace.values())); mid = {f: y[f][stands[f], 1].mean() for f in y}
    aim = {}
    for _ in range(rounds):
        y = hooves(h, now)
        if aim:
            for f in y:
                for i in range(FRAMES): reach(g, now[i], f, aim[f][i] - y[f][i])
            continue
        for f in y:
            w = (u - DOWN[f]) % 1; s = stands[f]; e = np.zeros((FRAMES, 2)); e[s] = np.c_[-y[f][s, 0], mid[f] + v * (w[s] - w[s].mean()) - y[f][s, 1]]; o = np.argsort(w); first, last = e[o[0]], e[o[s.sum() - 1]]; t = np.clip((w - STAY) / (1 - STAY), 0, 1)[:, None]; t = t * t * (3 - 2 * t); e = np.where(s[:, None], e, last * (1 - t) + first * t); air = ~s & (y[f][:, 0] + e[:, 0] < .012 * np.sin(np.pi * np.clip((w - STAY) / (1 - STAY), 0, 1))); e[air, 0] = .012 * np.sin(np.pi * np.clip((w[air] - STAY) / (1 - STAY), 0, 1)) - y[f][air, 0]
            if f[0] == 'F': k = np.sin(np.pi * np.clip((w - STAY) / (1 - STAY), 0, 1)) ** .7; e[:, 0] -= np.where(s, 0, .46 * k * (y[f][:, 0] + e[:, 0]))      # he does not lift his knees as in the trot
            aim[f] = y[f] + e
            for i in range(FRAMES): reach(g, now[i], f, e[i])
    y = hooves(h, now); ms = lambda a: int(round(1000 * a)); print('walk: ground', round(-v / SECONDS, 2), 'm/s; standing feet mm', {f: (ms(y[f][stands[f], 0].min()), ms(y[f][stands[f], 0].max())) for f in y}, 'swinging', {f: (ms(y[f][~stands[f], 0].min()), ms(y[f][:, 0].max())) for f in y}, 'slip mm', {f: ms(np.abs(y[f][stands[f], 1] - mid[f] - v * ((u - DOWN[f]) % 1 - ((u - DOWN[f]) % 1)[stands[f]].mean())[stands[f]]).max()) for f in y})
    for n, k in {(n, k) for p in now for n in p for k in p[n]}:
        a = np.array([p[n][k] for p in now]); a = np.vstack([a, a[:1]])
        if k == 'rotation':
            for i in range(1, len(a)): a[i] *= np.sign(a[i] @ a[i - 1]) or 1
        tracks[(n, k)] = a
    return tracks


def nod(g, tracks, level, degrees=2.6):
    """the neck set as for the walk; it sinks and rises twice a stride, lowest while a hind foot has just come down"""
    out = dict(tracks); names = [n for n, _, _ in carriage.STANDING]; got = {}
    for i in range(FRAMES + 1):
        a = degrees * np.cos(4 * np.pi * (i / FRAMES - .10)); b = [(n, d - a * w, p) for (n, d, p), w in zip(carriage.bends('walk'), (.45, .55, .25, 0, 0, -.55))]; F = carriage.turns(g, level, b)[0]
        for n, f in F.items():
            p = {n: {k: tracks[(n, k)][min(i, len(tracks[(n, k)]) - 1)] for k in ('rotation', 'translation') if (n, k) in tracks}}; carriage.put(g, p, n, f)
            for k in ('rotation', 'translation'): got.setdefault((n, k), []).append(p[n][k])
    for q, v in got.items():
        v = np.array(v, float)
        if q[1] == 'rotation':
            for i in range(1, len(v)): v[i] *= np.sign(v[i] @ v[i - 1]) or 1
        out[q] = v
    return out


def make(g, h, trot, level): return nod(g, grounded(g, h, walk(g, trot)), level)
