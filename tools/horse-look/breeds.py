"""What makes each horse itself. Lengths in metres, angles in degrees, scales as factors.

carriage: how the neck and head are carried (turn at each joint, base first, + lifts).
neck: ventral/side thickness at base, middle and throat. topline: the single clean arch from
withers to poll as the horse stands, (z, y); the crest is raised or lowered to lie on it.
"""
BREEDS = {
    # Baroque, upright, heavy crested neck, compact body, strong feathered legs.
    'black': dict(
        carriage=[13, 7, 0, -7, -9, -15], withers=1.64,
        neck=dict(under=(1.10, 1.16, 1.04), side=(1.16, 1.30, 1.14)),
        topline=[(.09, 1.667), (.23, 1.705), (.325, 1.768), (.395, 1.852), (.455, 1.948), (.522, 2.045), (.602, 2.132), (.70, 2.200), (.80, 2.236), (.898, 2.232)],
        chest=dict(deep=.034, wide=1.13), barrel=dict(wide=1.15, deep=.050), quarters=dict(wide=1.11, round=.026, back=.012), dock=-.018,
        legs=dict(arm=1.17, knee=1.09, cannon=1.15, fetlock=1.12, hoof=1.10, gaskin=1.20, hock=1.09),
        head=dict(length=.965, width=1.03, jowl=1.05, muzzle=1.02, dish=-.004, ears=.86, eye=1.12),
        muscle=dict(tone=1.0, dry=.35, veins=.45, ribs=0., joints=.8), relief=.90,
        groom=dict(mane=dict(locks=250, length=.72, rows=15, left=.66, lift=.70, depth=.040, wave=.021, pitch=.31, width=.046, ragged=.24, start=.30),
                   forelock=dict(locks=40, length=.42, rows=11, depth=.020, wave=.012, pitch=.27, width=.028, part=.55),
                   tail=dict(end=.10, rows=17, wide=.112, full=1.0, wave=.018, pitch=.42, width=.050, ragged=.32, dock=.22),
                   feather=dict(locks=360, low=.085, high=.34, length=.150, rows=4, width=.021))),
    # Noble Iberian: arched neck, a little convex long face, round croup, low-set tail.
    'grey': dict(
        carriage=[11, 6, 1, -6, -7, -12], withers=1.60,
        neck=dict(under=(1.05, 1.07, 1.0), side=(1.10, 1.20, 1.08)),
        topline=[(.09, 1.667), (.23, 1.705), (.335, 1.766), (.415, 1.850), (.482, 1.943), (.552, 2.030), (.635, 2.108), (.725, 2.170), (.82, 2.210), (.915, 2.224)],
        chest=dict(deep=.022, wide=1.08), barrel=dict(wide=1.11, deep=.034), quarters=dict(wide=1.07, round=.020, back=.004), dock=-.026,
        legs=dict(arm=1.10, knee=1.05, cannon=1.07, fetlock=1.05, hoof=1.03, gaskin=1.12, hock=1.05),
        head=dict(length=1.0, width=.98, jowl=1.02, muzzle=.98, dish=.007, ears=.93, eye=1.12),
        muscle=dict(tone=1.0, dry=.62, veins=.8, ribs=.15, joints=.95), relief=.95,
        groom=dict(mane=dict(locks=280, length=.54, rows=13, left=.72, lift=.60, depth=.030, wave=.014, pitch=.30, width=.040, ragged=.20, start=.32),
                   forelock=dict(locks=38, length=.36, rows=10, depth=.012, wave=.008, pitch=.26, width=.026, part=.45),
                   tail=dict(end=.20, rows=17, wide=.098, full=1.0, wave=.013, pitch=.42, width=.046, ragged=.28, dock=.18))),
    # Lean, athletic, long sloping shoulder, dry defined muscle.
    'bay-sporthorse': dict(
        carriage=[6, 4, 1, -3, -4, -7], withers=1.64,
        neck=dict(under=(1.0, 1.0, .98), side=(1.04, 1.12, 1.04)),
        topline=[(.09, 1.667), (.23, 1.705), (.345, 1.762), (.445, 1.843), (.535, 1.930), (.622, 2.008), (.71, 2.073), (.80, 2.126), (.89, 2.168), (.974, 2.193)],
        chest=dict(deep=.012, wide=1.04), barrel=dict(wide=1.03, deep=.012), quarters=dict(wide=1.05, round=.012, back=.006), dock=0.,
        legs=dict(arm=1.07, knee=1.03, cannon=1.03, fetlock=1.03, hoof=1.0, gaskin=1.10, hock=1.03),
        head=dict(length=.985, width=.98, jowl=1.0, muzzle=.97, dish=-.002, ears=.94, eye=1.10),
        muscle=dict(tone=1.0, dry=.9, veins=1.0, ribs=.4, joints=1.), relief=1.0,
        groom=dict(mane=dict(locks=320, length=.270, rows=9, left=.90, lift=.42, depth=.018, wave=.005, pitch=.26, width=.036, ragged=.13, start=.36, shape=(.7, .92, 1, .95, .8)),
                   forelock=dict(locks=38, length=.29, rows=9, depth=.010, wave=.003, pitch=.18, width=.026, part=.30),
                   tail=dict(end=.30, rows=18, wide=.092, full=.96, wave=.009, pitch=.44, width=.044, ragged=.17, dock=.20))),
}
