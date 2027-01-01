"""python3 -I tools/akhal/breed.py KEY [KEY ...] [--shape] [--coat]  -  every other breed, made from the finished Akhal-Teke:
assets/models/akhal/breeds/KEY.bin (shape, bones and hair) and KEY.webp (his coat, breed_coat.py). Both without an option.
`--natural [NAME ...]`: the coats that any breed may wear, coat-NAME.webp.

`BreedMap` is one map of space again (see proud_shape.py): skin, eyes, lashes, tongue, the bones and the root of the tail all go
through it. A breed is a row of measures in breeds.py, each a share of the Akhal-Teke's own: 1 = as his. The neck is natural: it
leaves the withers lower than his and carries no arch but what the row says. Metres of the file, (height, ahead)."""
import sys, pathlib
sys.path[:0] = [str(pathlib.Path(__file__).resolve().parent)]
import numpy as np
import hair, lean, proud, proud_shape as ps
from horse import normals
from breeds import BREEDS, STANDARD

unit, ease, bump = ps.unit, ps.ease, lean.bump
KNEE = .90                                       # the legs end here, the trunk begins
FOOT = .20                                       # below: pastern and hoof
EYE = (.236, -.023, .071)                        # where it is: down the face, out of the forehead, to the side
INNER = (-.30, .34)                              # between the legs: only here the back gets longer or shorter


def ramp(x, a, b):
    """integral of a soft step from a to b: 0 below, x - (a + b) / 2 above"""
    t = np.clip((x - a) / (b - a), 0, 1); return (b - a) * (t ** 3 - t ** 4 / 2) + np.maximum(x - b, 0)


def soft(x, at, value, r=.075):
    """a line through the points without corners"""
    g = np.linspace(at[0] - 1, at[-1] + 1, 600); from scipy.ndimage import gaussian_filter1d as f; return np.interp(x, g, f(np.interp(g, at, value), r / (g[1] - g[0]), mode='nearest'))


class BreedMap(ps.Shape):
    def __init__(self, b):
        self.b = b; self.c0, self.u0 = ps.curve(ps.CREST), ps.curve(ps.UNDER); n = len(self.c0); s = np.linspace(0, 1, n)
        base = lambda q: self.body(np.array([[0, q[1], q[0]]]), np.zeros(1), np.zeros((1, 2)))[0][[2, 1]]
        c, u = base(self.c0[0]), base(self.u0[0]); m0 = (self.c0 + self.u0) / 2; d0 = (self.c0 - self.u0) / 2; first = np.linalg.norm(c - u) / 2 / np.linalg.norm(d0[0]); tilt = np.degrees(np.arctan2(*(c - u)) - np.arctan2(*d0[0]))
        turn = b['drop'] * ease(s / .55) + b['arch'] * (1.25 * ease((s - .45) / .55) - .55 * ease(s / .45) * (1 - .3 * s)); thick = np.interp(s, [0, .30, .62, 1], [first, b['neck_low'], b['neck_thick'], (1 + b['neck_thick']) / 2 * b['head']]); k = np.ones(41) / 41; thick = np.convolve(np.pad(thick, 20, 'edge'), k, 'valid')
        step = np.diff(m0, axis=0) * b['neck_long']; way = np.stack([ps.turned(step[i], (turn[i] + turn[i + 1]) / 2) for i in range(n - 1)]); m1 = np.vstack([[0, 0], np.cumsum(way, 0)]) + (c + u) / 2
        d1 = np.stack([ps.turned(d0[i], turn[i] + tilt * (1 - ease(s[i] / .3))) for i in range(n)]) * thick[:, None]; self.c1, self.u1 = m1 + d1, m1 - d1; self.h = dict(turn=b['nose'], old=np.array(ps.CREST[-1]), new=self.c1[-1])

    def along(self, z):
        a, c = INNER; k = self.b['long'] - 1; z = np.asarray(z, float); return self.b['body'] * (z + k * (ramp(z, a, a + .2) - ramp(z, c - .2, c) - (c - a - .2) / 2))

    def up(self, y):
        """only cannon, forearm and gaskin get shorter or longer: hoof and pastern keep their slope"""
        return y - (1 - self.b['legs']) * KNEE / (KNEE - FOOT) * (ramp(y, FOOT - .06, FOOT + .06) - ramp(y, KNEE - .16, KNEE + .16))

    def width(self, z): b = self.b; return soft(z, [-.62, -.36, -.08, .12, .40, .66, .95], [b['rump'], .5 * (b['rump'] + b['barrel']), b['barrel'], b['barrel'], .5 * (b['barrel'] + b['chest']), b['chest'], b['chest']])

    def body(self, P, low, leg):
        b = self.b; x, y, z = P.T; up = 1 - low; k = self.width(z); xb = x * k; stand = .5 + .5 * np.minimum(k, 1.6); xl = x + leg[:, 0] * (k - 1) * .82
        under = ease((1.32 - y) / .36) * up; deep = soft(z, [-.62, -.40, -.10, .20, .55, .85, 1.0], [.05, .62, 1, 1, .92, .55, .2]); dy = -((b['deep'] - 1) * .64 * deep + b['flank'] * bump(z, -.36, .20)) * under
        top = ease((y - 1.12) / .28) * up; dy = dy + top * (b['croup'] * bump(z, -.52, .20) + b['back'] * bump(z, .02, .20) + b['withers'] * bump(z, .47, .15))
        front = b['breast'] * np.exp(-((z - .95) / .10) ** 2 - ((y - 1.13) / .15) ** 2) * up * ease((.26 - np.abs(x)) / .1); ham = -b['ham'] * bump(z, -.74, .13) * bump(y, 1.10, .20) * up
        go = self.along(z)
        if b['body'] != 1: go = go * up + (self.along(leg[:, 1]) + z - leg[:, 1]) * low          # a shorter body, not flatter legs
        return np.stack([xb * up + xl * low, self.up(y) + dy, go + front + ham], 1)

    def young(self, P):
        """the face of a foal: big eyes, a round forehead, short below the eye, small mouth and cheeks"""
        b = self.b
        if b['face'] == b['eye'] == b['muzzle'] == b['jaw'] == 1 and not b['dome']: return P
        F, O = np.array([.70, -.714]), np.array([.714, .70]); q = P[:, [2, 1]] - self.h['old']; x = P[:, 0].copy(); a, f = q @ F, q @ O; A, U, X = EYE
        for s in (1, -1):
            d = np.stack([x - s * X, a - A, f - U], 1); w = (b['eye'] - 1) * np.exp(-(np.linalg.norm(d, axis=1) / .047) ** 4); x, a, f = x + d[:, 0] * w * .8, a + d[:, 1] * w, f + d[:, 2] * w
        f = f + b['dome'] * bump(a, .135, .130) * ease((f + .06) / .07) * (1 - .55 * ease((np.abs(x) - .02) / .06)); low = ease((a - .27) / .17); cheek = ease((-f - .02) / .06) * (1 - ease((a - .30) / .14)); line = -.055 - .02 * low
        x = x * (1 + (b['muzzle'] - 1) * low); f = line + (f - line) * (1 + (b['muzzle'] - 1) * low); f = f * (1 + (b['jaw'] - 1) * cheek); brow = A + .025; a = np.where(a > brow, brow + (a - brow) * b['face'], a)
        q = a[:, None] * F + f[:, None] * O + self.h['old']; return np.stack([x, q[:, 1], q[:, 0]], 1)

    def head(self, P):
        b = self.b; h = self.h; P = self.young(np.array(P, float)); q = P[:, [2, 1]] - h['old']; face = np.array([.70, -.714]); a = q @ face; f = q @ np.array([.714, .70])                      # down the face, out of the forehead
        out = b['dish'] * (-bump(a, .30, .10) + .55 * bump(a, .12, .08)) * ease((f + .04) / .10); q = q + out[:, None] * np.array([.714, .70])
        q = ps.turned(q, h['turn']) * b['head'] + h['new']; wide = b['head'] * (1 + (b['head_wide'] - 1) * (1 - .45 * ease((a - .22) / .25))); return np.stack([P[:, 0] * wide, q[:, 1], q[:, 0]], 1)

    def neck(self, P):
        q = P[:, [2, 1]]; s, v = self.stations(q); on = (s >= 0) & (s <= 1); i = np.clip(s, 0, 1) * (len(self.c1) - 1); a = np.minimum(i.astype(int), len(self.c1) - 2); f = (i - a)[:, None]; at = lambda c: c[a] * (1 - f) + c[a + 1] * f
        c, u = at(self.c1), at(self.u1); w = c + (u - c) * v[:, None]; b = self.b; wide = np.interp(s, [0, .25, .6, 1], [b['chest'], .5 * (b['chest'] + b['neck_wide']), b['neck_wide'], b['head'] * b['head_wide']])
        wide = wide * (1 + b['crest'] * np.exp(-((v - .10) / .16) ** 2) * ease((s - .1) / .2) * ease((1 - s) / .2)); return np.stack([P[:, 0] * wide, w[:, 1], w[:, 0]], 1), s, on


def bone(P, low, mid, b):
    """stronger or finer legs: hoof, pastern and joints, cannon, forearm and gaskin"""
    y = P[:, 1]; k = np.interp(y, [0, .06, .10, .16, .30, .44, .52, .60, .80, .95], [b['hoof'], b['hoof'], b['shaft'], b['joint'], b['shaft'], b['joint'], b['joint'], .5 * (b['joint'] + b['thigh']), b['thigh'], 1.]); q = P.copy(); g = 1 + (k - 1) * ease(low * 1.3); q[:, 0] = mid[:, 0] + (P[:, 0] - mid[:, 0]) * g; q[:, 2] = mid[:, 1] + (P[:, 2] - mid[:, 1]) * (1 + (g - 1) * .92); return q


class Breed(lean.Lean):
    slide = 0.
    def __init__(self, key, **over): self.key = key; self.b = {**STANDARD, **BREEDS[key], **over}; self.lids = self.b['lids']; super().__init__()

    def shape(self):
        super().shape(); b = self.b; T, s = self.T, self.share; P, n0, at0 = self.R.copy(), self.n, self.o.copy(); self.leg0 = at0[self.index['DEF-radius.L']][1]; low, mid = ps.legs(P, self.S, self.names, T); head = self.headshare; body = (1 - head) * (1 - low); keep = 1 - np.clip(s('ear_', 'lid', 'eye', 'hoof'), 0, 1)
        Q = ps.smooth(P, T, keep * b['round'] * (.88 * body + .30 * low * (1 - head)), .036) if b['round'] > 0 else P; Q = ps.smooth(Q, T, b['calm'] * head * keep * (1 - np.clip(s('lip', 'nostril') * 1.5, 0, 1)), .022) if b['calm'] else Q; m = self.map = self.space(P, low, head); Q = bone(Q, low, mid, b) if isinstance(m, BreedMap) else Q; R, self.station = m.points(Q, low, mid)
        if b['ears'] != 1:
            for q in 'LR': e = self.share(f'ear_01.{q}', f'ear_02.{q}', f'ear_03.{q}'); root = m.head(at0[[self.index[f'DEF-ear_01.{q}']]])[0]; R = R + (R - root) * ((b['ears'] - 1) * ease(e))[:, None]
        if b['ear_long'] != 1:                       # the long ears of a mule: drawn out from the root to the tip, so the skin of the poll stays where it is
            tips = {}
            for q in 'LR':
                e = self.share(f'ear_01.{q}', f'ear_02.{q}', f'ear_03.{q}'); r, t = (m.head(at0[[self.index[f'DEF-ear_0{i}.{q}']]])[0] for i in (1, 3)); way = unit((t - r)[None])[0]; far = (R - r) @ way; full = far[e > .5].max(); tips[q] = (r, way, full)
                R = R + (way * (np.clip(far, 0, None) * (b['ear_long'] - 1))[:, None] + (R - r - far[:, None] * way) * (.16 * (b['ear_long'] - 1) * ease(np.clip(far / full * 1.6 - .2, 0, 1)))[:, None]) * ease(e)[:, None]
        if not isinstance(m, BreedMap): R = m.even(R, P, (1 - low) * (1 - np.clip(s('ear_', 'eye', 'lid'), 0, 1))); R = m.flesh(R, P, T, keep, body)
        R = ps.smooth(R, T, keep * body * (.25 + .5 * b['round']), .020); o = at0; lowb = np.array([float(any(w + '.' in n for w in ps.LOW)) for n in self.names]); side = np.sign(o[:, 0]); legx = np.stack([np.where(side == 0, 1, side) * .16, o[:, 2]], 1); at, _ = m.points(o, lowb, legx); at[self.onhead] = m.head(o[self.onhead])
        if not isinstance(m, BreedMap):              # the haunch reaches farther back, yet the hip he swings his leg from stays nearly over the stifle: else he throws up his hind feet
            for q in 'LR': f, t_ = self.index[f'DEF-femur.{q}'], self.index[f'DEF-tibia.{q}']; at[f, 2] = max(at[f, 2], at[t_, 2] + (o[f, 2] - o[t_, 2]) - .045)
        if b['ears'] != 1:
            for q in 'LR':
                r = at[self.index[f'DEF-ear_01.{q}']].copy()
                for k, n in enumerate(self.names):
                    if n.startswith('DEF-ear_') and n.endswith('.' + q): at[k] = r + (at[k] - r) * b['ears']
        if b['ear_long'] != 1:
            for q in 'LR':
                r, way, full = tips[q]
                for k, n in enumerate(self.names):
                    if n.startswith('DEF-ear_') and n.endswith('.' + q): at[k] = at[k] + way * max(0., (at[k] - r) @ way) * (b['ear_long'] - 1)
        self.chain = [m.points(np.array([c], float), np.zeros(1), np.array([[.16, c[2]]]))[0][0] for c in self.chain]
        if b['dock'] != 1:
            r0 = self.chain[0].copy(); k = b['dock']; self.chain = [r0 + (c - r0) * k for c in self.chain]; e = np.clip(self.share('tail') * 1.4, 0, 1)[:, None]; R = R + (R - r0) * (k - 1) * e * np.array([.45, 1, 1])
            for i, n in enumerate(self.names):
                if n.startswith('DEF-tail'): at[i] = r0 + (at[i] - r0) * k
        floor = R[s('hoof') > .5, 1].min(); tops = (np.abs(R[:, 0]) < .05) & (np.abs(R[:, 2] - m.along(np.array([.47]))[0]) < .03) & (head < .1); k = self.size = 1.60 / (R[tops, 1].max() - floor); hoofs = ['hoof' in n and n.startswith('DEF') for n in self.names]; slide = self.slide = 0. if isinstance(m, BreedMap) else at0[hoofs, 2].mean() * 1.04 - at[hoofs, 2].mean() * k; lift = lambda X: (np.asarray(X) - [0, floor, 0]) * k + [0, 0, slide]      # he stands where every other horse stands: his feet around the same middle
        R, at, self.chain = lift(R), lift(at), [lift(c) for c in self.chain]; old = m.head; m.head = lambda X: lift(old(X)); a = np.radians(b['nose']); turn = np.array([[1, 0, 0], [0, np.cos(a), -np.sin(a)], [0, np.sin(a), np.cos(a)]]); carried, own = ps.carry_normals(P, R, n0, T)
        self.R, self.o, self.low, self.turn = R, at, low, turn; keep_way = 1 - .35 * b['round'] if isinstance(m, BreedMap) else (.22 + .70 * np.maximum(head, .5 * low))[:, None]; self.n = unit(own + (carried - own) * keep_way); self.W1 = self.W0.copy(); self.W1[:, :3, 3] = at; self.W1[self.onhead, :3, :3] = turn @ self.W0[self.onhead, :3, :3]

    def space(self, P, low, head):
        b = self.b; m = BreedMap(b)
        if not b.get('outline'): return m
        import outline; t = outline.mixed(b); poll = (self.at0('DEF-ear_01.L') + self.at0('DEF-ear_01.R')) / 2; far = np.linalg.norm((P - poll)[head > .6][:, 1:], axis=1).max(); b['head'] = b['headlen'] * .016 / far; m.h['new'] = np.array(t['crest'][-1]) * .016 + [.055 * b['head'], 0]
        return outline.Traced(b, P, low, m.head, self.share('tail'), far)

    def hairs(self, seed=7):
        b = self.b; r = np.random.default_rng(seed); skin = hair.Skin(self.R, normals(self.R, self.T), self.T, self.soft, self.names); o = hair.Locks(); at = lambda n: self.o[self.index[n]]; ears = (at('DEF-ear_01.L') + at('DEF-ear_01.R')) / 2; ear = self.share('ear_') > .05; first = self.map.along(np.array([.49]))[0] * self.size + self.slide; stop = first - .04 if self.b.get('outline') else .50; crest = self.crest = hair.Crest(skin, first, ears[2] - (.045 if b['fore_locks'] else -.012), ear, near=.022 * max(1, self.size), low=1.2); up = self.turn @ self.up_of_head(); ahead = unit(np.cross(np.array([1., 0, 0]), up)); eyes = [at('DEF-eye.L'), at('DEF-eye.R')]; frame = (ears.copy(), ahead, up, np.array([1., 0, 0]), eyes)
        style = b['mane']
        if style == 'short': hair.short(o, skin, crest, self.index, r, long=b['mane_long'], locks=b['mane_locks'], stop=stop)
        elif style == 'up': hair.brush(o, skin, crest, self.index, r, long=b['mane_long'], locks=b['mane_locks'])
        elif style == 'fluff': hair.fluff(o, skin, crest, self.index, r, long=b['mane_long'], locks=b['mane_locks'])
        elif style == 'long': hair.mane(o, skin, crest, self.index, r, long=b['mane_long'], locks=b['mane_locks'], other=b['mane_other'], stop=stop, **(dict(wave=.021 + .010 * b['curl'], pitch=.235 - .125 * b['curl'], thick=.040 + .030 * b['curl'], curl=b['curl']))); hair.ridge(o, skin, crest, self.index, r)
        if b['fore_locks']: hair.forelock(o, skin, self.index, frame, r, locks=b['fore_locks'], long=b['fore_long'], wave=.004 if style == 'short' else .010 + .006 * b['curl'], fine=.62 if style == 'short' else 1.)
        f = b['tail_full']; hair.tail(o, skin, self.index, self.chain, proud.TAILS, r, locks=b['tail_locks'], end=b['tail_end'], wave=.009 if style == 'short' else .018 + .012 * b['curl'], pitch=.42 - .24 * b['curl'], full=[v * f for v in (.034, .058, .078, .088, .080, .062, .036)])
        if b['plume']: hair.plume(o, skin, self.index, self.legs(.62), r, locks=int(300 * b['plume']), long=b['plume_long'], wide=b['plume_wide'], high=b['plume_high'], all_round=b['plume_round'])
        if b['feather']: hair.feather(o, skin, self.index, self.legs(), r, locks=int(165 * b['feather']), long=b['feather_long'])
        return o.done()

class Teke(lean.Lean):
    """the Akhal-Teke himself: the lean horse as he is, only brought to the height of the others in the files"""
    key, b = 'akhal', dict(tall=1.59, seat=.115)

    def shape(self):
        super().shape(); self.leg0 = self.W0[self.index['DEF-radius.L'], 1, 3]; tops = (np.abs(self.R[:, 0]) < .05) & (np.abs(self.R[:, 2] - .47) < .03) & (self.headshare < .1); k = self.size = 1.60 / self.R[tops, 1].max()
        self.R, self.o, self.chain = self.R * k, self.o * k, np.asarray(self.chain) * k; self.W1[:, :3, 3] *= k; self.map.head = lambda P: np.array(P, float) * k; self.map.along = lambda z: z


def small(a, bits=16):
    """numbers between a lowest and a highest one, in whole steps: (bytes, lowest, size of a step) for each column"""
    a = np.asarray(a, float); lo, hi = a.min(0), a.max(0); step = np.maximum((hi - lo) / (2 ** bits - 1), 1e-12); return np.round((a - lo) / step).astype(np.uint16), lo, step


def pack(p, path):
    """One file: length of the head, the head (JSON), the numbers. Everything that all breeds share stays in akhal-proud.glb:
    which points make a triangle, where they lie in the picture, which bones move them (assets/akhal-breeds.js puts it together)."""
    import json; blob = bytearray(); parts = {}
    def put(a): a = np.ascontiguousarray(a); blob.extend(b'\0' * (-len(blob) % 4)); at = len(blob); blob.extend(a.tobytes()); return at
    def places(P): q, lo, step = small(P); return dict(at=put(q), lo=[round(float(v), 7) for v in lo], step=[float(f'{v:.9g}') for v in step])
    way = lambda N, bits=16: put(np.round(unit(np.asarray(N, float)) * (32767 if bits == 16 else 127)).astype(np.int16 if bits == 16 else np.int8))
    def skin(name, P, N): parts[name] = dict(count=len(P), position=places(P), normal=way(N))
    skin('AkhalBody', p.R[p.inv], p.n[p.inv]); ball = p.small('AkhalEyes'); mid = np.array([p.o[p.index['DEF-eye.' + ('L' if x > 0 else 'R')]] for x in ball['P'][:, 0]]); skin('AkhalEyes', mid + (ball['P'] - mid) * 1.035, ball['N']); lash = p.lashes(); skin('AkhalLashes', lash['P'], lash['N']); tongue = p.small('AkhalTongue'); skin('AkhalTongue', tongue['P'], tongue['N'])
    h = p.hair; W = h['W'] / h['W'].sum(1, keepdims=True); q = np.round(W * 255).astype(int); q[np.arange(len(q)), q.argmax(1)] += 255 - q.sum(1); steps = [int(np.searchsorted(h['rank'], v, 'right')) for v in (.62, .34)]; T = np.asarray(h['T']).reshape(-1); four = lambda a, w: np.c_[a, np.full(len(a), w)]
    parts['ProudHair'] = dict(count=len(h['P']), position=places(h['P']), normal=put(np.round(four(unit(h['N']), 0) * 127).astype(np.int8)), tangent=put(np.round(four(h['X'], 1) * 127).astype(np.int8)), uv=put(np.round(np.clip(h['uv'], 0, 1) * 65535).astype(np.uint16)), joints=put(h['J'].astype(np.uint8)), weights=put(q.astype(np.uint8)), hang=put(np.dstack([np.round(h['hang'] * 255), h['role']])[0].astype(np.uint8)), index=put(T.astype(np.uint16 if len(h['P']) < 65536 else np.uint32)), wide=len(h['P']) >= 65536, corners=len(T), middle=steps[0], far=steps[1])
    import breed_coat
    if breed_coat.COATS.get(p.key, {}).get('zebra'):      # the stripes of the neck go on into the mane: how dark each lock is, read where it grows out of the skin
        from scipy.spatial import cKDTree; d, i = cKDTree(p.R).query(h['root'], 4); w = 1 / (d + .002); at = (p.P[i] * (w / w.sum(1, keepdims=True))[..., None]).sum(1); parts['ProudHair']['band'] = put(np.round(np.where(h['role'] < .5, breed_coat.stripe(p, at), 0) * 255).astype(np.uint8))
    bones = []
    for k in range(len(p.joints)): t, r = p.local(p.W1, k); bones.append([round(float(x), 6) for x in (*t, *r)])
    m = p.map; on = lambda z: round(float(m.along(np.array([z]))[0] * p.size + p.slide), 4); leg = float((p.o[p.index['DEF-radius.L']][1]) / p.leg0)
    head = json.dumps(dict(name=p.key, tall=p.b['tall'], withersZ=on(.47), seatZ=on(p.b['seat']), leg=round(leg, 4), bones=bones, parts=parts), separators=(',', ':')).encode(); head += b' ' * (-(4 + len(head)) % 4)
    path.write_bytes(np.uint32(len(head)).tobytes() + head + bytes(blob)); print(path.name, round(path.stat().st_size / 1e6, 2), 'MB', 'hair', len(h['P']), 'leg', round(leg, 3), flush=True)


if __name__ == '__main__':
    asked = [a for a in sys.argv[1:] if not a.startswith('--')]; OUT = proud.OUT / 'breeds'; OUT.mkdir(exist_ok=True); both = len(asked) == len(sys.argv) - 1
    if '--natural' in sys.argv:                  # coats that any breed may wear: breeds/coat-NAME.webp
        import breed_coat; p = Breed('bay-sporthorse')
        for name in asked or breed_coat.NATURAL: p.key = 'coat-' + name; breed_coat.COATS[p.key] = breed_coat.NATURAL[name]; breed_coat.paint(p, OUT / f'{p.key}.webp')
        sys.exit()
    for key in asked or [*BREEDS, 'akhal']:
        p = Teke() if key == 'akhal' else Breed(key); p.hair = p.hairs()
        if both or '--shape' in sys.argv: pack(p, OUT / f'{key}.bin')
        if both or '--coat' in sys.argv:
            if key == 'akhal': import lean_coat; q = lean.Lean(); q.hair = None; lean_coat.paint(q, 'gold', out=OUT); (OUT / 'akhal-gold.webp').replace(OUT / 'akhal.webp')
            else: import breed_coat; breed_coat.paint(p, OUT / f'{key}.webp')
