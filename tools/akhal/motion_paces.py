"""His gaits in numbers. Each gait has a slow and a fast stride; the game goes from one to the other with the speed, so
that the hooves keep pace with the ground (assets/akhal-motion.js). Times are parts of the stride."""


def between(a, b, w=.5):
    """the stride between two strides"""
    if isinstance(a, dict): return {k: between(a[k], b[k], w) if k in a and k in b else a.get(k, b.get(k)) for k in {**a, **b}}
    if isinstance(a, (tuple, list)): return tuple(between(x, y, w) for x, y in zip(a, b))
    return a if isinstance(a, (bool, str)) or a is None else a * (1 - w) + b * w


def mirrored(d): return {k[0] + ('R' if k[1] == 'L' else 'L'): v for k, v in d.items()}


WALK = dict(HL=0., FL=.25, HR=.5, FR=.75); TROT = dict(FL=0., HR=.0, FR=.5, HL=.5)
CANTER = dict(HR=0., HL=.20, FR=.225, FL=.42); GALLOP = dict(HR=0., HL=.125, FR=.33, FL=.475)      # on the left lead

walk = dict(walk=True, down=WALK, stay=dict(F=.62, H=.62), gallop=dict(F=0, H=0), knee=dict(F=.62, H=.62), roll=dict(F=(.72, 50.), H=(.68, 52.)), sink=dict(F=5., H=5.), meet=dict(F=-6., H=-3.), blade=9., wide=dict(F=.125, H=.12), buckle=dict(F=9.), neck=53., nod=(3.4, .12, 2), face=42., facenod=(1.6, .20, 2), sway=.012, hips=3.0, twist=3.2, ears=4., dock=0., tuck=(0., 1.0, .1, 2))
trot = dict(down=TROT, stay=dict(F=.42, H=.42), gallop=dict(F=0, H=0), blade=11.5, wide=dict(F=.125, H=.12), neck=57., nod=(.8, .3, 2), face=42., tuck=(0., 1.8, .12, 2), sway=.004, hips=1.2, twist=1.2, ears=2., dock=6., rock=.5)
canter = dict(down=CANTER, gallop=dict(F=.55, H=.55), blade=13., wide=dict(F=.115, H=.11), neck=49., nod=(3.6, .22, 1), face=43., facenod=(3., .30, 1), tuck=(1., 6., .10, 1), rock=.42, ears=6., dock=14., sink=dict(F=18., H=15.))
gallop = dict(down=GALLOP, gallop=dict(F=1., H=1.), blade=16., wide=dict(F=.10, H=.10), nod=(3.4, .26, 1), facenod=(2.4, .34, 1), tuck=(2., 10., .10, 1), rock=.4, ears=20., dock=24., sink=dict(F=23., H=19.))

turn = dict(walk, seconds=1.15, speed=0., land=dict(F=.80, H=-.66), stay=dict(F=.66, H=.66), knee=dict(F=.42, H=.42), roll=dict(F=(.86, 14.), H=(.84, 16.)), blade=3., nod=(1.6, .12, 2), neck=57., drop=.012, twist=1.5, sway=.016, high=dict(F=.045, H=.035), wide=dict(F=.135, H=.13), buckle=dict(F=5.))
back = dict(walk, seconds=1.12, speed=.85, land=dict(F=1.02, H=-.36), down=dict(HL=0., FR=.05, HR=.5, FL=.55), stay=dict(F=.62, H=.62), knee=dict(F=.40, H=.45), roll=dict(F=(.84, 22.), H=(.82, 24.)), blade=6., nod=(1.2, .1, 2), neck=58., face=34., facenod=(.8, .2, 2), drop=.02, nose=1.2, hips=2., twist=1.5, high=dict(F=.04, H=.03), ears=12.)

PACES = {
    'Walk slow': dict(walk, seconds=1.24, speed=1.12, land=dict(F=1.12, H=-.16), stay=dict(F=.65, H=.65), nod=(2.6, .12, 2)),
    'Walk': dict(walk, seconds=1.06, speed=1.62, land=dict(F=1.20, H=-.05), stay=dict(F=.60, H=.60), drop=.008),
    'Trot slow': dict(trot, seconds=.76, speed=2.7, land=dict(F=1.16, H=-.13), stay=dict(F=.44, H=.44)),
    'Trot': dict(trot, seconds=.68, speed=4.4, land=dict(F=1.29, H=-.03), stay=dict(F=.365, H=.365), drop=.012, blade=13.),
    'Canter slow': dict(canter, seconds=.60, speed=4.6, land=dict(F=1.22, H=-.06), stay=dict(F=.385, H=.385), drop=.01, bounce=.6),
    'Canter': dict(canter, seconds=.50, speed=7.8, land=dict(F=1.31, H=.04), stay=dict(F=.30, H=.30), drop=.02, bounce=.78, blade=15., gallop=dict(F=.75, H=.75)),
    'Gallop slow': dict(gallop, seconds=.475, speed=9.5, land=dict(F=1.33, H=.05), stay=dict(F=.258, H=.258), drop=.03, neck=41., face=47.),
    'Gallop': dict(gallop, seconds=.43, speed=15., land=dict(F=1.37, H=.10), stay=dict(F=.195, H=.195), drop=.05, neck=31., face=53.),
    'Walk small': dict(walk, seconds=1.30, speed=.50, land=dict(F=.99, H=-.44), stay=dict(F=.66, H=.66), knee=dict(F=.48, H=.46), roll=dict(F=(.80, 32.), H=(.76, 34.)), blade=5., nod=(1.8, .12, 2), neck=55., hips=2.4, twist=2., high=dict(F=.04, H=.03)),
    'Step': turn,                                             # on the spot, straight on
    'Turn left': dict(turn, spin=.65, look=9., curl=2.), 'Turn right': dict(turn, spin=-.65, look=-9., curl=-2.),
    'Back': back,                                             # made as a slow walk in pairs and played backward
}
for _n in ('Trot', 'Canter', 'Gallop'): PACES[_n + ' middle'] = between({'drop': 0., 'bounce': 1., 'face': 43., 'neck': 0., **PACES[_n + ' slow']}, {'drop': 0., 'bounce': 1., 'face': 43., 'neck': 0., **PACES[_n]})
# The same strides on a curve to the left; the game adds only what is different in them, as much as the curve needs.
ROUND = {'Walk round': ('Walk', dict(spin=.75, curl=1.5)), 'Trot round': ('Trot', dict(spin=.8, bank=3., curl=1.)), 'Canter round': ('Canter', dict(spin=.8, bank=4.5)), 'Gallop round': ('Gallop', dict(spin=.7, bank=4.5))}
