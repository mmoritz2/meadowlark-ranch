"""Mouse grey baby wool, dark legs, pale round the eyes and below, and a small white wing on the forehead."""
import numpy as np
import coat
from coat import finish, mix, smooth, tone, unit


def feather_mark(s):
    """Three short feathers that fan up from between the eyes: the same mark all her life."""
    hairy = s.noise(s.r * np.array([1, .30, .45]), .0042, 2); a, b = s.along + .004 * s.noise(s.r, .02, 2) + .009 * hairy, s.head_across + .003 * s.noise(s.r + 5, .02, 2) + .0035 * hairy; m = np.zeros(len(a)); root = np.array([.178, -.020])
    for tip, wide in (((.060, .012), .0105), ((.082, .034), .0095), ((.112, .046), .0085)):
        v = np.array(tip) - root; k = ((a - root[0]) * v[0] + (b - root[1]) * v[1]) / (v @ v); t = np.clip(k, 0, 1); bow = .010 * np.sin(np.pi * t); d = np.hypot(a - root[0] - v[0] * t - bow * .3, b - root[1] - v[1] * t - bow); w = wide * np.sin(np.pi * np.clip(t * .86 + .10, 0, 1)) ** .7
        m = np.maximum(m, 1 - smooth(-.0060, .0050, d - w))
    return m * smooth(.25, .55, s.front) * s.head


def down(s, pts, height, sky, k):
    N = s.noise; one = np.ones((len(s.r), 1)); broad = N(s.r, .38, 2); q = s.r * np.array([1, .55, .75]); wool = N(q, .020, 3); fine = N(q + 3, .008, 2)
    c = mix(tone(k['body']) * one, tone(k['deep']), np.clip(.16 + .13 * broad + .30 * s.back + .25 * s.neck * smooth(1.8, 2.0, s.y) + .20 * s.quarter * (1 - s.back) - .30 * s.belly, 0, .8))
    c = mix(c, tone(k['pale']), np.clip(.80 * s.belly + .50 * s.fold + .60 * s.medial * (1 - s.leg) + .22 * s.head * (1 - s.muzzle), 0, .85))
    leg = 1 - smooth(-.22, .34, s.y - s.knee + .07 * s.ripple + .10 * N(s.r, .15, 2)); c = mix(c, tone(k['legs']), k.get('dark', .9) * leg)
    c = mix(c, tone(k['pale']), .72 * s.socket * (1 - s.lids)); c = mix(c, tone(k['pale']), k.get('band', .16) * s.head * smooth(.22, .36, s.along) * (1 - smooth(.36, .48, s.along)))
    c = mix(c, tone(k['skin']), .84 * smooth(.02, 1.05, s.muzzle + s.head * (.16 * N(s.r * np.array([1, .4, .5]), .0055, 2) + .14 * N(s.r + 9, .030, 2) + .40 * smooth(.20, .41, s.along + .030 * N(s.r + 3, .018, 2))) * smooth(.0, .30, s.muzzle + .4 * smooth(.21, .40, s.along)) * (1 - s.lids))); c = mix(c, tone('#1b1718'), .7 * s.muzzle * (1 - smooth(.012, .034, s.nostril))); c = mix(c, tone('#1d191b'), .93 * s.lids); c = mix(c, tone(k['deep']), .45 * s.ear)
    # wool, not satin: soft tufts of lighter and darker hair everywhere but on the bare skin
    bare = np.clip(s.muzzle + s.lids, 0, 1); c = c * (1 + (1 - bare) * (k.get('wool', .10) * wool + .06 * fine))[:, None]
    m = feather_mark(s) * k.get('mark', .95); c = mix(c, tone('#cfccc9') * (1 + .10 * wool)[:, None], m)
    return finish(s, c, height, sky, '#2b2624', '#5b5049', ao=.50, crease=.06, mane=k['hair'])


coat.KINDS['down'] = down
