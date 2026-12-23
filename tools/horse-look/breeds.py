"""What makes each horse itself. Lengths in metres, angles in degrees, scales as factors.

carriage: how the neck and head are carried (turn at each joint, base first, + lifts).
proud: keeps the lift at the base of the neck at the gallop and over a jump too.
neck: ventral/side thickness at base, middle and throat. topline: the single clean arch from
withers to poll as the horse stands, (z, y); the crest is raised or lowered to lie on it.

Later breeds also have:
frame: bone lengths against the source horse (legs and neck as factors, back in metres).
arch, instead of topline: slope of the crest at the withers and at the poll in degrees, and how
far each of the two directions reaches along it; poll lifts or lowers its end.
neck.gullet: the underside as a drawn line (how deep the hollow, at what height, how far it reaches,
how full the neck stands above the breast), in metres; the head then ends at the crease behind the jaw.
neck.line: more of that line, bow by bow: (how far forward, + or -, at what height, over what reach).
back: withers, dip behind them and loin, in metres; quarters.slope: + level croup, - falling one;
quarters.point: the point of the buttock; barrel.tuck: how far the flank is drawn up.
head: size of the whole head, dish (- dished) and nose (+ convex), brow, curl of the ear tips.
tail.carry: 0 hangs quietly, 1 is flagged. coat, hair, finish: what coat.py paints and how it shines.
"""
# The horses that are finished and worn in the game; the others below are drafts and are only built when named.
READY = ('black', 'grey', 'bay-sporthorse', 'pegasus')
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
        groom=dict(mane=dict(locks=250, length=.72, rows=15, left=.62, lift=.45, cap=.020, pad=.385, depth=.036, wave=.021, pitch=.31, width=.048, ragged=.24, start=.398, shape=(.24, .66, 1, .96, .74)),
                   forelock=dict(locks=110, length=.44, rows=10, depth=.016, wave=.010, pitch=.27, width=.019, part=.55),
                   tail=dict(end=.10, rows=17, wide=.122, shape=(.40, .78, 1.06, 1.12, 1.04, .86, .60), hanks=13, wave=.034, pitch=.46, width=.054, ragged=.26, dock=.125),
                   feather=dict(locks=520, low=.105, high=.33, length=.165, rows=4, width=.019))),
    # Noble Iberian: arched neck, a little convex long face, round croup, low-set tail.
    'grey': dict(
        carriage=[11, 6, 1, -6, -7, -12], withers=1.60,
        neck=dict(under=(1.05, 1.07, 1.0), side=(1.10, 1.20, 1.08)),
        topline=[(.09, 1.667), (.23, 1.705), (.335, 1.766), (.415, 1.850), (.482, 1.943), (.552, 2.030), (.635, 2.108), (.725, 2.170), (.82, 2.210), (.915, 2.224)],
        chest=dict(deep=.022, wide=1.08), barrel=dict(wide=1.11, deep=.034), quarters=dict(wide=1.07, round=.020, back=.004), dock=-.026,
        legs=dict(arm=1.10, knee=1.05, cannon=1.07, fetlock=1.05, hoof=1.03, gaskin=1.12, hock=1.05),
        head=dict(length=1.0, width=.98, jowl=1.02, muzzle=.98, dish=.007, ears=.93, eye=1.12),
        muscle=dict(tone=1.0, dry=.42, veins=.65, ribs=.10, joints=.85), relief=.95,
        groom=dict(mane=dict(locks=280, length=.54, rows=13, left=.68, lift=.40, cap=.015, pad=.385, depth=.028, wave=.014, pitch=.30, width=.042, ragged=.22, start=.398, shape=(.28, .74, 1, .94, .74)),
                   forelock=dict(locks=105, length=.38, rows=10, depth=.011, wave=.008, pitch=.26, width=.018, part=.45),
                   tail=dict(end=.17, rows=17, wide=.112, shape=(.40, .78, 1.06, 1.12, 1.02, .82, .56), hanks=12, wave=.031, pitch=.44, width=.050, ragged=.25, dock=.135))),
    # Lean, athletic, long sloping shoulder, dry defined muscle.
    'bay-sporthorse': dict(
        carriage=[6, 4, 1, -3, -4, -7], withers=1.64,
        neck=dict(under=(1.0, 1.0, .98), side=(1.04, 1.12, 1.04)),
        topline=[(.09, 1.667), (.23, 1.705), (.345, 1.762), (.445, 1.843), (.535, 1.930), (.622, 2.008), (.71, 2.073), (.80, 2.126), (.89, 2.168), (.974, 2.193)],
        chest=dict(deep=.012, wide=1.04), barrel=dict(wide=1.03, deep=.012), quarters=dict(wide=1.05, round=.012, back=.006), dock=0.,
        legs=dict(arm=1.07, knee=1.03, cannon=1.03, fetlock=1.03, hoof=1.0, gaskin=1.10, hock=1.03),
        head=dict(length=.985, width=.98, jowl=1.0, muzzle=.97, dish=-.002, ears=.94, eye=1.10),
        muscle=dict(tone=1.0, dry=.42, veins=.75, ribs=.15, joints=.9), relief=1.0,
        groom=dict(mane=dict(locks=340, length=.270, rows=9, left=.80, lift=.22, cap=.009, pad=.385, depth=.016, wave=.005, pitch=.26, width=.036, ragged=.18, start=.398, shape=(.32, .82, 1, .95, .8)),
                   forelock=dict(locks=110, length=.31, rows=9, depth=.009, wave=.004, pitch=.18, width=.017, part=.35),
                   tail=dict(end=.27, rows=18, wide=.102, shape=(.40, .76, 1.04, 1.10, 1.0, .80, .56), hanks=11, wave=.027, pitch=.46, width=.048, ragged=.20, dock=.15))),

    # Pegasus: the horse of the legends. A baroque body, short in the back and deep in the chest, a high
    # arched neck, clean dry bone, a small noble head with large dark eyes, and hair to its knees.
    'pegasus': dict(
        proud=True, supple=.5, withers=1.68, frame=dict(legs=1.01, neck=1.28, back=-.095), carriage=[7, 11, 8, -7, -13, -14], arch=(49, -2, .42, .45), poll=.006,
        back=dict(withers=.028, dip=.0, loin=.006), neck=dict(under=(1.06, .90, .90), side=(1.14, 1.05, .86), throat=.20, slim=.105, gullet=(.055, 1.70, .24, .028), line=((.038, 1.605, .135), (-.046, 1.41, .10), (.020, 1.245, .10))),
        chest=dict(deep=.055, wide=1.15, prow=.045, shoulder=.022), barrel=dict(wide=1.12, deep=.038, tuck=.014, flank=.034), quarters=dict(wide=1.13, round=.019, back=.004, slope=-.005, full=.026, ham=.018), dock=-.010,
        legs=dict(arm=1.18, knee=1.07, cannon=1.04, fetlock=1.06, hoof=1.05, gaskin=1.24, hock=1.07),
        head=dict(size=1.015, length=.985, width=.98, jowl=1.04, muzzle=.92, dish=-.004, brow=.002, ears=.86, eye=1.22),
        muscle=dict(tone=1.12, dry=.40, veins=.0, ribs=0., joints=.95, breast=.42, soft={'vastus': .35, 'flank furrow': .15, 'tensor fasciae': .7, 'knee joint': .0, 'knee foot': .0, 'knee top': .45, 'knee lower': .45, 'hock front': .3, 'cannon furrow': 1.7, 'hind cannon furrow': 1.7, 'fore flexor': 1.5, 'hind flexor': 1.5}), relief=1.0,
        groom=dict(mane=dict(locks=214, length=1.72, rows=16, left=.72, lift=.13, cap=.004, pad=.372, depth=.038, wave=.036, pitch=.58, width=.058, ragged=.30, start=.352, shape=(.25, .48, .94, 1, .96), hanks=22, uneven=.46, gather=.74, free=(.180, .270), top=.036, flat=.50, over=.003, back=.17),
                   forelock=dict(locks=100, length=.48, rows=10, depth=.014, wave=.014, pitch=.27, width=.020, part=.55),
                   tail=dict(carry=.42, cover=.055, beside=.030, end=.07, rows=16, wide=.150, shape=(.42, .84, 1.10, 1.18, 1.14, 1.0, .78), hanks=13, wave=.040, pitch=.52, width=.070, ragged=.20, dock=.125),
                   feather=dict(locks=900, low=.088, high=.47, length=.205, rows=4, width=.0150, silk=True))),

    # --- riding and sport breeds --------------------------------------------------------------
    # Quarter Horse: low, wide and massive behind, a short clean neck set low, a short wedge of a head.
    'bay': dict(
        withers=1.52, frame=dict(legs=.945, neck=.965, back=.01), carriage=[1, 2, 1, -1, -3, -6], arch=(33, 8, .36, .36),
        back=dict(withers=.004, dip=.004, loin=.003), neck=dict(under=(1.10, 1.06, .96), side=(1.14, 1.16, 1.02)),
        chest=dict(deep=.040, wide=1.17), barrel=dict(wide=1.10, deep=.026), quarters=dict(wide=1.19, round=.014, back=.028, slope=-.022, point=.014), dock=-.020,
        legs=dict(arm=1.24, knee=1.05, cannon=1.02, fetlock=1.02, hoof=.98, gaskin=1.34, hock=1.06),
        head=dict(size=.965, length=.94, width=1.05, jowl=1.12, muzzle=.92, dish=-.004, ears=.80, eye=1.12),
        muscle=dict(tone=1.0, dry=.40, veins=.45, ribs=0., joints=.8), relief=1.0,
        groom=dict(mane=dict(locks=300, length=.30, rows=9, left=.90, lift=.20, cap=.008, pad=.385, depth=.017, wave=.006, pitch=.26, width=.038, ragged=.20, start=.398, shape=(.34, .84, 1, .95, .8)),
                   forelock=dict(locks=95, length=.32, rows=9, depth=.010, wave=.005, pitch=.20, width=.017, part=.4),
                   tail=dict(carry=0., end=.22, rows=17, wide=.112, shape=(.40, .80, 1.08, 1.12, 1.02, .84, .60), hanks=12, wave=.028, pitch=.46, width=.050, ragged=.18, dock=.14))),
    # Thoroughbred: all leg, lung and length; high withers, lean neck, drawn-up flank, thin skin.
    'thoro': dict(
        withers=1.66, frame=dict(legs=1.065, neck=1.10, back=.015), carriage=[5, 4, 1, -2, -4, -8], arch=(35, 13, .35, .35),
        back=dict(withers=.026, dip=.010, loin=.002), neck=dict(under=(.94, .88, .90), side=(.94, .92, .93)),
        chest=dict(deep=.020, wide=.95), barrel=dict(wide=.95, deep=.004, tuck=.050), quarters=dict(wide=1.0, round=.008, back=.012, slope=-.012, point=.010), dock=-.006,
        legs=dict(arm=1.04, knee=1.03, cannon=.92, fetlock=.96, hoof=.94, gaskin=1.10, hock=1.02),
        head=dict(size=.955, length=1.0, width=.95, jowl=.99, muzzle=.93, dish=.0, ears=.98, eye=1.14),
        muscle=dict(tone=1.0, dry=.62, veins=1.0, ribs=.30, joints=1.1), relief=1.12,
        groom=dict(mane=dict(locks=230, length=.165, rows=7, left=.0, lift=.16, cap=.005, pad=.385, depth=.010, wave=.003, pitch=.24, width=.028, ragged=.14, start=.398, shape=(.45, .9, 1, .95, .8)),
                   forelock=dict(locks=60, length=.24, rows=8, depth=.007, wave=.003, pitch=.18, width=.014, part=.3),
                   tail=dict(carry=.10, end=.42, rows=17, wide=.080, shape=(.42, .78, 1.0, 1.04, .98, .90, .80), hanks=9, wave=.020, pitch=.46, width=.040, ragged=.07, dock=.15))),
    # Friesian Sporthorse: the Friesian's upright crested neck and hair on a taller, leaner frame.
    'sport': dict(
        withers=1.68, frame=dict(legs=1.045, neck=1.06, back=0.), carriage=[13, 7, 1, -6, -9, -15], arch=(50, 3, .40, .42), poll=.004,
        back=dict(withers=.012, dip=.004, loin=.003), neck=dict(under=(1.0, 1.0, .96), side=(1.07, 1.15, 1.05)),
        chest=dict(deep=.022, wide=1.04), barrel=dict(wide=1.03, deep=.020, tuck=.016), quarters=dict(wide=1.05, round=.013, back=.010, slope=-.010), dock=-.008,
        legs=dict(arm=1.10, knee=1.05, cannon=1.05, fetlock=1.05, hoof=1.04, gaskin=1.14, hock=1.05),
        head=dict(size=.965, length=1.0, width=.98, jowl=1.02, muzzle=.98, dish=-.002, ears=.88, eye=1.12),
        muscle=dict(tone=1.0, dry=.46, veins=.6, ribs=.05, joints=.9), relief=.98,
        groom=dict(mane=dict(locks=250, length=.56, rows=14, left=.85, lift=.38, cap=.014, pad=.385, depth=.028, wave=.024, pitch=.24, width=.046, ragged=.24, start=.398, shape=(.26, .70, 1, .96, .76)),
                   forelock=dict(locks=105, length=.42, rows=10, depth=.014, wave=.011, pitch=.22, width=.018, part=.5),
                   tail=dict(carry=.25, end=.15, rows=17, wide=.116, shape=(.40, .78, 1.06, 1.12, 1.04, .86, .58), hanks=12, wave=.034, pitch=.40, width=.052, ragged=.24, dock=.13))),
    # Akhal-Teke: a greyhound. Very long slim neck set almost upright, flat croup, no spare hair at all.
    'akhal': dict(
        withers=1.59, frame=dict(legs=1.075, neck=1.17, back=.045), carriage=[15, 8, 2, -4, -8, -14], arch=(47, 24, .28, .28), poll=0.,
        back=dict(withers=.030, dip=.008, loin=-.001), neck=dict(under=(.84, .74, .80), side=(.84, .80, .84)),
        chest=dict(deep=-.006, wide=.86), barrel=dict(wide=.88, deep=-.018, tuck=.066), quarters=dict(wide=.92, round=-.004, back=-.002, slope=.006), dock=-.004,
        legs=dict(arm=.97, knee=1.0, cannon=.90, fetlock=.93, hoof=.92, gaskin=1.0, hock=1.0),
        head=dict(size=.965, length=1.07, width=.88, jowl=.93, muzzle=.90, dish=.0, nose=.003, ears=1.12, eye=1.08),
        muscle=dict(tone=.95, dry=.70, veins=1.0, ribs=.30, joints=1.1), relief=1.08,
        groom=dict(mane=dict(locks=230, length=.085, rows=6, left=1., lift=.06, cap=.002, pad=.385, depth=.005, wave=.002, pitch=.22, width=.020, ragged=.16, start=.398, shape=(.35, .8, 1, .85, .5)),
                   forelock=dict(locks=18, length=.10, rows=7, depth=.004, wave=.002, pitch=.18, width=.010, part=.2),
                   tail=dict(carry=.20, end=.40, rows=17, wide=.056, shape=(.46, .70, .90, 1.0, 1.0, .92, .66), hanks=8, wave=.022, pitch=.46, width=.030, ragged=.26, dock=.15))),
    # Arabian: short back, level croup, tail flagged like a banner, dished face with a small fine muzzle.
    'sunset': dict(
        withers=1.50, frame=dict(legs=1.0, neck=1.05, back=-.055), carriage=[12, 8, 3, -5, -11, -18], arch=(45, -6, .42, .50), poll=.006,
        back=dict(withers=.006, dip=.006, loin=.001), neck=dict(under=(.95, .90, .82), side=(.96, .98, .88)),
        chest=dict(deep=.014, wide=1.0), barrel=dict(wide=1.03, deep=.014, tuck=.022), quarters=dict(wide=1.0, round=-.004, back=-.004, slope=.058), dock=.026,
        legs=dict(arm=1.03, knee=1.03, cannon=.94, fetlock=.96, hoof=.95, gaskin=1.06, hock=1.02),
        head=dict(size=.93, length=.95, width=1.02, jowl=1.08, muzzle=.80, dish=-.017, brow=.009, ears=.80, eye=1.26),
        muscle=dict(tone=.95, dry=.58, veins=.95, ribs=.08, joints=1.05), relief=1.05,
        groom=dict(mane=dict(locks=290, length=.40, rows=12, left=.75, lift=.34, cap=.008, pad=.385, depth=.020, wave=.014, pitch=.22, width=.032, ragged=.26, start=.398, shape=(.34, .82, 1, .94, .7)),
                   forelock=dict(locks=85, length=.34, rows=10, depth=.009, wave=.008, pitch=.20, width=.014, part=.5),
                   tail=dict(carry=.75, end=.16, rows=19, wide=.112, shape=(.36, .66, .98, 1.14, 1.10, .90, .56), hanks=12, wave=.034, pitch=.38, width=.040, ragged=.28, dock=.10))),
    # Morgan: compact and proud. Thick crested neck straight out of a deep shoulder, round barrel, short head.
    'morgan': dict(
        withers=1.52, frame=dict(legs=.965, neck=.965, back=-.04), carriage=[14, 7, 0, -7, -9, -14], arch=(52, -2, .44, .48), poll=.006,
        back=dict(withers=.004, dip=.0, loin=.004), neck=dict(under=(1.12, 1.12, .98), side=(1.14, 1.22, 1.06)),
        chest=dict(deep=.040, wide=1.10), barrel=dict(wide=1.14, deep=.040), quarters=dict(wide=1.09, round=.014, back=.006, slope=.016), dock=.006,
        legs=dict(arm=1.12, knee=1.05, cannon=1.02, fetlock=1.02, hoof=1.0, gaskin=1.14, hock=1.04),
        head=dict(size=.945, length=.93, width=1.03, jowl=1.08, muzzle=.90, dish=-.007, brow=.003, ears=.78, eye=1.18),
        muscle=dict(tone=1.0, dry=.42, veins=.5, ribs=0., joints=.85), relief=.96,
        groom=dict(mane=dict(locks=270, length=.46, rows=13, left=.70, lift=.40, cap=.013, pad=.385, depth=.028, wave=.016, pitch=.28, width=.042, ragged=.22, start=.398, shape=(.30, .76, 1, .95, .76)),
                   forelock=dict(locks=110, length=.38, rows=10, depth=.013, wave=.008, pitch=.24, width=.018, part=.5),
                   tail=dict(carry=.42, end=.12, rows=17, wide=.124, shape=(.38, .76, 1.06, 1.12, 1.04, .86, .58), hanks=13, wave=.034, pitch=.42, width=.052, ragged=.24, dock=.12))),
    # Australian Stock Horse: a tough all-rounder; good withers and shoulder, long strong hip, neat short mane.
    'stock': dict(
        withers=1.55, frame=dict(legs=1.0, neck=1.035, back=-.01), carriage=[3, 3, 1, -2, -3, -7], arch=(32, 12, .36, .36),
        back=dict(withers=.020, dip=.008, loin=.005), neck=dict(under=(.99, .97, .94), side=(1.02, 1.05, .99)),
        chest=dict(deep=.026, wide=1.05), barrel=dict(wide=1.03, deep=.024, tuck=.020), quarters=dict(wide=1.10, round=.013, back=.022, slope=-.036, point=.012), dock=-.020,
        legs=dict(arm=1.13, knee=1.04, cannon=1.0, fetlock=1.0, hoof=1.0, gaskin=1.22, hock=1.05),
        head=dict(size=.965, length=.98, width=1.0, jowl=1.05, muzzle=.95, dish=.0, ears=.90, eye=1.12),
        muscle=dict(tone=1.0, dry=.52, veins=.8, ribs=.12, joints=1.0), relief=1.06,
        groom=dict(mane=dict(locks=290, length=.20, rows=8, left=1.0, lift=.18, cap=.007, pad=.385, depth=.013, wave=.004, pitch=.24, width=.032, ragged=.16, start=.398, shape=(.40, .86, 1, .95, .8)),
                   forelock=dict(locks=80, length=.27, rows=9, depth=.008, wave=.004, pitch=.18, width=.016, part=.35),
                   tail=dict(carry=.05, end=.36, rows=17, wide=.096, shape=(.40, .78, 1.05, 1.10, 1.04, .92, .72), hanks=11, wave=.024, pitch=.46, width=.046, ragged=.12, dock=.145))),
    # Knabstrupper: a big baroque riding horse; strong arched neck, a little Roman nose, thin mane and tail.
    'knab': dict(
        withers=1.64, frame=dict(legs=1.01, neck=1.02, back=.01), carriage=[9, 6, 1, -4, -6, -10], arch=(43, 6, .40, .40),
        back=dict(withers=.012, dip=.002, loin=.004), neck=dict(under=(1.06, 1.06, 1.0), side=(1.08, 1.14, 1.05)),
        chest=dict(deep=.026, wide=1.09), barrel=dict(wide=1.08, deep=.030), quarters=dict(wide=1.10, round=.017, back=.010, slope=-.010), dock=-.010,
        legs=dict(arm=1.10, knee=1.07, cannon=1.07, fetlock=1.05, hoof=1.06, gaskin=1.14, hock=1.07),
        head=dict(size=1.0, length=1.02, width=.99, jowl=1.02, muzzle=1.02, dish=.006, nose=.007, ears=.92, eye=1.10),
        muscle=dict(tone=1.0, dry=.42, veins=.55, ribs=.05, joints=.9), relief=.95,
        groom=dict(mane=dict(locks=170, length=.22, rows=8, left=.62, lift=.22, cap=.007, pad=.385, depth=.010, wave=.006, pitch=.22, width=.026, ragged=.34, start=.398, shape=(.34, .8, 1, .9, .7)),
                   forelock=dict(locks=48, length=.22, rows=8, depth=.006, wave=.004, pitch=.18, width=.013, part=.4),
                   tail=dict(carry=.15, end=.30, rows=17, wide=.074, shape=(.44, .78, 1.0, 1.04, .96, .82, .56), hanks=9, wave=.026, pitch=.42, width=.036, ragged=.30, dock=.14))),
    # Appaloosa: smooth ranch horse; lower neck, sloping hip, wispy mane and the short thin "rat" tail.
    'appaloosa': dict(
        withers=1.54, frame=dict(legs=.985, neck=1.0, back=.005), carriage=[0, 1, 1, 0, -2, -5], arch=(29, 14, .34, .34),
        back=dict(withers=.014, dip=.008, loin=.004), neck=dict(under=(1.0, .97, .93), side=(1.03, 1.03, .97)),
        chest=dict(deep=.028, wide=1.08), barrel=dict(wide=1.05, deep=.020, tuck=.010), quarters=dict(wide=1.12, round=.012, back=.018, slope=-.034, point=.010), dock=-.020,
        legs=dict(arm=1.14, knee=1.05, cannon=1.0, fetlock=1.0, hoof=1.0, gaskin=1.22, hock=1.05),
        head=dict(size=.98, length=.97, width=1.02, jowl=1.05, muzzle=.96, dish=.002, ears=.92, eye=1.10),
        muscle=dict(tone=1.0, dry=.46, veins=.6, ribs=.08, joints=.9), relief=1.0,
        groom=dict(mane=dict(locks=150, length=.155, rows=7, left=.75, lift=.16, cap=.005, pad=.385, depth=.008, wave=.003, pitch=.22, width=.024, ragged=.38, start=.398, shape=(.38, .85, 1, .85, .6)),
                   forelock=dict(locks=36, length=.16, rows=8, depth=.005, wave=.003, pitch=.18, width=.012, part=.4),
                   tail=dict(carry=0., end=.52, rows=16, wide=.062, shape=(.48, .84, 1.0, .98, .88, .72, .48), hanks=8, wave=.020, pitch=.40, width=.032, ragged=.36, dock=.17))),
    # Paint Horse: stock build like the Quarter Horse but longer lined, with a long loose mane and tail.
    'pinto': dict(
        withers=1.55, frame=dict(legs=.985, neck=1.03, back=.02), carriage=[5, 4, 1, -2, -5, -9], arch=(38, 6, .38, .40),
        back=dict(withers=.010, dip=.006, loin=.003), neck=dict(under=(1.05, 1.02, .95), side=(1.09, 1.12, 1.0)),
        chest=dict(deep=.034, wide=1.12), barrel=dict(wide=1.08, deep=.024), quarters=dict(wide=1.15, round=.017, back=.022, slope=-.022, point=.010), dock=-.014,
        legs=dict(arm=1.18, knee=1.05, cannon=1.01, fetlock=1.02, hoof=1.0, gaskin=1.27, hock=1.05),
        head=dict(size=.97, length=.96, width=1.03, jowl=1.08, muzzle=.93, dish=-.003, ears=.84, eye=1.12),
        muscle=dict(tone=1.0, dry=.42, veins=.5, ribs=0., joints=.85), relief=1.0,
        groom=dict(mane=dict(locks=270, length=.50, rows=13, left=.60, lift=.34, cap=.012, pad=.385, depth=.024, wave=.012, pitch=.30, width=.042, ragged=.32, start=.398, shape=(.30, .80, 1, .9, .72)),
                   forelock=dict(locks=100, length=.38, rows=10, depth=.012, wave=.007, pitch=.24, width=.018, part=.5),
                   tail=dict(carry=.08, end=.11, rows=17, wide=.116, shape=(.40, .80, 1.08, 1.12, 1.04, .88, .62), hanks=12, wave=.032, pitch=.44, width=.052, ragged=.26, dock=.13))),
    # Lipizzaner: long low baroque body on short strong legs, very thick upright crest, ram's nose.
    'lipiz': dict(
        withers=1.56, frame=dict(legs=.925, neck=.985, back=.045), carriage=[14, 7, 0, -7, -10, -16], arch=(50, -4, .46, .50), poll=.008,
        back=dict(withers=-.006, dip=.0, loin=.006), neck=dict(under=(1.16, 1.18, 1.04), side=(1.16, 1.28, 1.12)),
        chest=dict(deep=.040, wide=1.14), barrel=dict(wide=1.16, deep=.046), quarters=dict(wide=1.14, round=.017, back=.012, slope=-.020), dock=-.014,
        legs=dict(arm=1.16, knee=1.08, cannon=1.10, fetlock=1.06, hoof=1.0, gaskin=1.20, hock=1.08),
        head=dict(size=1.0, length=1.04, width=.99, jowl=1.05, muzzle=.99, dish=.011, nose=.012, ears=.78, eye=1.12),
        muscle=dict(tone=1.0, dry=.36, veins=.5, ribs=0., joints=.85), relief=.92,
        groom=dict(mane=dict(locks=280, length=.42, rows=12, left=.88, lift=.38, cap=.014, pad=.385, depth=.028, wave=.012, pitch=.30, width=.042, ragged=.20, start=.398, shape=(.30, .78, 1, .95, .76)),
                   forelock=dict(locks=100, length=.34, rows=9, depth=.011, wave=.007, pitch=.24, width=.018, part=.45),
                   tail=dict(carry=.12, end=.13, rows=17, wide=.122, shape=(.40, .80, 1.08, 1.12, 1.04, .86, .60), hanks=13, wave=.032, pitch=.44, width=.052, ragged=.24, dock=.13))),
    # Marwari: tall desert war horse; high-held slender neck, convex nose, ears whose tips curl in to touch.
    'marwari': dict(
        withers=1.58, frame=dict(legs=1.05, neck=1.08, back=-.02), carriage=[14, 8, 2, -5, -9, -15], arch=(50, 10, .36, .36), poll=0.,
        back=dict(withers=.022, dip=.004, loin=.002), neck=dict(under=(.95, .90, .90), side=(.96, .98, .94)),
        chest=dict(deep=.012, wide=.96), barrel=dict(wide=.97, deep=.004, tuck=.034), quarters=dict(wide=1.0, round=.010, back=.004, slope=-.026), dock=-.010,
        legs=dict(arm=1.02, knee=1.02, cannon=.95, fetlock=.96, hoof=.95, gaskin=1.06, hock=1.02),
        head=dict(size=.975, length=1.05, width=.93, jowl=.98, muzzle=.93, dish=.008, nose=.011, ears=1.10, curl=.056, open=.30, eye=1.12),
        muscle=dict(tone=.98, dry=.58, veins=.8, ribs=.12, joints=1.0), relief=1.04,
        groom=dict(mane=dict(locks=230, length=.25, rows=9, left=.85, lift=.24, cap=.007, pad=.385, depth=.014, wave=.007, pitch=.22, width=.030, ragged=.28, start=.398, shape=(.34, .82, 1, .92, .7)),
                   forelock=dict(locks=70, length=.28, rows=9, depth=.008, wave=.005, pitch=.18, width=.014, part=.35),
                   tail=dict(carry=.30, end=.30, rows=17, wide=.086, shape=(.40, .74, 1.0, 1.08, 1.02, .86, .58), hanks=10, wave=.028, pitch=.42, width=.040, ragged=.22, dock=.13))),
    # Shetland pony: very short legs under a barrel, short thick neck, and hair enough for two horses.
    'chestnut': dict(
        withers=1.02, frame=dict(legs=.70, neck=.86, back=-.05), carriage=[8, 5, 0, -5, -6, -9], arch=(46, 0, .42, .46), poll=.004,
        back=dict(withers=-.012, dip=-.004, loin=.003), neck=dict(under=(1.20, 1.18, 1.04), side=(1.22, 1.30, 1.14)),
        chest=dict(deep=.040, wide=1.18), barrel=dict(wide=1.22, deep=.075), quarters=dict(wide=1.16, round=.018, back=.004, slope=-.016), dock=-.020,
        legs=dict(arm=1.20, knee=1.14, cannon=1.20, fetlock=1.16, hoof=1.06, gaskin=1.22, hock=1.12),
        head=dict(size=1.03, length=.90, width=1.08, jowl=1.10, muzzle=.98, dish=-.006, ears=.66, eye=1.18),
        muscle=dict(tone=.85, dry=.20, veins=.10, ribs=0., joints=.5), relief=.70,
        groom=dict(mane=dict(locks=300, length=.54, rows=13, left=.52, lift=.52, cap=.026, pad=.385, depth=.046, wave=.018, pitch=.28, width=.054, ragged=.30, start=.398, shape=(.34, .80, 1, .98, .82)),
                   forelock=dict(locks=130, length=.42, rows=10, depth=.022, wave=.010, pitch=.24, width=.022, part=.55),
                   tail=dict(carry=.0, end=.045, rows=16, wide=.150, shape=(.44, .82, 1.08, 1.14, 1.08, .94, .72), hanks=13, wave=.034, pitch=.40, width=.060, ragged=.22, dock=.13))),
    # Mustang: small, hard and wild; big plain head, deep girth, goose rump, a long ragged mane on both sides.
    'palomino': dict(
        withers=1.45, frame=dict(legs=.955, neck=.96, back=-.015), carriage=[4, 3, 1, -2, -4, -7], arch=(39, 9, .40, .38),
        back=dict(withers=.012, dip=.010, loin=.006), neck=dict(under=(1.08, 1.05, 1.0), side=(1.06, 1.10, 1.03)),
        chest=dict(deep=.028, wide=1.04), barrel=dict(wide=1.10, deep=.044), quarters=dict(wide=1.05, round=.016, back=.006, slope=-.058, point=.004), dock=-.036,
        legs=dict(arm=1.10, knee=1.07, cannon=1.06, fetlock=1.05, hoof=1.05, gaskin=1.13, hock=1.07),
        head=dict(size=1.045, length=1.0, width=1.02, jowl=1.05, muzzle=1.0, dish=.002, nose=.004, ears=.86, eye=1.08),
        muscle=dict(tone=.98, dry=.46, veins=.5, ribs=.06, joints=.95), relief=1.0,
        groom=dict(mane=dict(locks=270, length=.52, rows=13, left=.55, lift=.48, cap=.018, pad=.385, depth=.034, wave=.020, pitch=.26, width=.044, ragged=.42, start=.398, shape=(.32, .84, 1, .92, .74)),
                   forelock=dict(locks=105, length=.42, rows=10, depth=.015, wave=.010, pitch=.24, width=.019, part=.5),
                   tail=dict(carry=.0, end=.12, rows=17, wide=.120, shape=(.42, .82, 1.08, 1.10, 1.0, .82, .56), hanks=12, wave=.036, pitch=.38, width=.052, ragged=.34, dock=.13))),
    # --- natural breeds of the shop and the wild that used to borrow another horse's body --------
    # Hanoverian: tall straight warmblood, long sloping shoulder and strong hind leg, plaited-length mane.
    'hanover': dict(
        withers=1.68, frame=dict(legs=1.04, neck=1.06, back=.01), carriage=[7, 5, 1, -3, -5, -9], arch=(39, 10, .38, .36),
        back=dict(withers=.018, dip=.004, loin=.004), neck=dict(under=(1.0, .97, .94), side=(1.02, 1.07, 1.0)),
        chest=dict(deep=.022, wide=1.03), barrel=dict(wide=1.02, deep=.014, tuck=.020), quarters=dict(wide=1.07, round=.010, back=.012, slope=-.004), dock=.0,
        legs=dict(arm=1.10, knee=1.07, cannon=1.03, fetlock=1.03, hoof=1.03, gaskin=1.15, hock=1.06),
        head=dict(size=.985, length=1.03, width=.97, jowl=1.01, muzzle=.97, dish=.003, ears=.96, eye=1.12),
        muscle=dict(tone=1.0, dry=.50, veins=.8, ribs=.10, joints=1.0), relief=1.02,
        groom=dict(mane=dict(locks=310, length=.225, rows=8, left=.0, lift=.18, cap=.007, pad=.385, depth=.014, wave=.004, pitch=.24, width=.032, ragged=.12, start=.398, shape=(.42, .90, 1, .96, .84)),
                   forelock=dict(locks=90, length=.29, rows=9, depth=.009, wave=.004, pitch=.18, width=.016, part=.35),
                   tail=dict(carry=.18, end=.30, rows=17, wide=.098, shape=(.38, .74, 1.02, 1.10, 1.04, .94, .78), hanks=11, wave=.024, pitch=.46, width=.046, ragged=.08, dock=.14))),
    # Lusitano: hot baroque horse, lighter than the Lipizzaner; convex face, short back, strong sloping croup.
    'lusitano': dict(
        withers=1.60, frame=dict(legs=.985, neck=1.01, back=-.02), carriage=[13, 7, 1, -6, -9, -14], arch=(49, 0, .43, .45), poll=.004,
        back=dict(withers=.006, dip=.002, loin=.006), neck=dict(under=(1.06, 1.06, .98), side=(1.10, 1.18, 1.05)),
        chest=dict(deep=.026, wide=1.06), barrel=dict(wide=1.09, deep=.030, tuck=.008), quarters=dict(wide=1.08, round=.014, back=.004, slope=-.034), dock=-.020,
        legs=dict(arm=1.10, knee=1.05, cannon=1.03, fetlock=1.03, hoof=1.0, gaskin=1.15, hock=1.05),
        head=dict(size=.985, length=1.04, width=.96, jowl=1.02, muzzle=.95, dish=.010, nose=.013, ears=.90, eye=1.12),
        muscle=dict(tone=1.0, dry=.46, veins=.65, ribs=.05, joints=.9), relief=.98,
        groom=dict(mane=dict(locks=290, length=.50, rows=13, left=.20, lift=.38, cap=.012, pad=.385, depth=.026, wave=.018, pitch=.26, width=.042, ragged=.24, start=.398, shape=(.28, .76, 1, .95, .75)),
                   forelock=dict(locks=105, length=.40, rows=10, depth=.012, wave=.009, pitch=.22, width=.018, part=.5),
                   tail=dict(carry=.12, end=.14, rows=17, wide=.112, shape=(.40, .78, 1.06, 1.12, 1.02, .84, .58), hanks=12, wave=.034, pitch=.40, width=.050, ragged=.26, dock=.13))),
    # Camargue: the small white marsh horse; heavy square head, short thick neck, wide feet, wild hair.
    'camargue': dict(
        withers=1.42, frame=dict(legs=.93, neck=.94, back=.0), carriage=[6, 4, 1, -3, -5, -8], arch=(42, 6, .42, .42), poll=.004,
        back=dict(withers=.002, dip=.002, loin=.004), neck=dict(under=(1.14, 1.12, 1.03), side=(1.12, 1.18, 1.08)),
        chest=dict(deep=.032, wide=1.10), barrel=dict(wide=1.14, deep=.052), quarters=dict(wide=1.08, round=.012, back=.0, slope=-.044), dock=-.030,
        legs=dict(arm=1.12, knee=1.10, cannon=1.10, fetlock=1.08, hoof=1.12, gaskin=1.14, hock=1.10),
        head=dict(size=1.06, length=.97, width=1.05, jowl=1.08, muzzle=1.03, dish=.004, nose=.004, ears=.78, eye=1.12),
        muscle=dict(tone=.96, dry=.36, veins=.35, ribs=0., joints=.85), relief=.90,
        groom=dict(mane=dict(locks=290, length=.54, rows=13, left=.55, lift=.50, cap=.020, pad=.385, depth=.036, wave=.026, pitch=.24, width=.044, ragged=.36, start=.398, shape=(.32, .82, 1, .96, .80)),
                   forelock=dict(locks=115, length=.44, rows=10, depth=.016, wave=.013, pitch=.22, width=.019, part=.5),
                   tail=dict(carry=.0, end=.07, rows=17, wide=.128, shape=(.42, .82, 1.08, 1.12, 1.04, .88, .64), hanks=13, wave=.040, pitch=.36, width=.052, ragged=.30, dock=.13))),
    # Rocky Mountain Horse: medium, round and gentle, neck set high, thick flaxen mane and tail.
    'rockymtn': dict(
        withers=1.50, frame=dict(legs=.975, neck=1.01, back=-.005), carriage=[10, 6, 1, -4, -6, -11], arch=(45, 4, .40, .42),
        back=dict(withers=.006, dip=.003, loin=.004), neck=dict(under=(1.05, 1.03, .96), side=(1.06, 1.12, 1.0)),
        chest=dict(deep=.028, wide=1.06), barrel=dict(wide=1.10, deep=.032), quarters=dict(wide=1.07, round=.011, back=.006, slope=-.010), dock=-.006,
        legs=dict(arm=1.07, knee=1.04, cannon=1.0, fetlock=1.0, hoof=1.0, gaskin=1.12, hock=1.03),
        head=dict(size=.965, length=.97, width=1.0, jowl=1.04, muzzle=.93, dish=-.002, ears=.86, eye=1.16),
        muscle=dict(tone=.98, dry=.40, veins=.45, ribs=0., joints=.85), relief=.96,
        groom=dict(mane=dict(locks=280, length=.50, rows=13, left=.62, lift=.42, cap=.014, pad=.385, depth=.028, wave=.012, pitch=.32, width=.043, ragged=.24, start=.398, shape=(.30, .78, 1, .95, .78)),
                   forelock=dict(locks=112, length=.42, rows=10, depth=.014, wave=.007, pitch=.26, width=.019, part=.5),
                   tail=dict(carry=.28, end=.10, rows=17, wide=.122, shape=(.38, .78, 1.08, 1.12, 1.04, .88, .62), hanks=12, wave=.030, pitch=.46, width=.052, ragged=.24, dock=.12))),
    # Dutch Warmblood: the show jumper; uphill, long-legged, neck set high on, huge hind leg.
    'dutchwarmblood': dict(
        withers=1.70, frame=dict(legs=1.06, neck=1.08, back=-.02), carriage=[11, 6, 1, -5, -7, -12], arch=(46, 6, .39, .40),
        back=dict(withers=.022, dip=.004, loin=.004), neck=dict(under=(.98, .96, .93), side=(1.02, 1.09, 1.01)),
        chest=dict(deep=.022, wide=1.03), barrel=dict(wide=1.0, deep=.010, tuck=.030), quarters=dict(wide=1.09, round=.013, back=.016, slope=-.014), dock=-.006,
        legs=dict(arm=1.11, knee=1.06, cannon=1.0, fetlock=1.0, hoof=1.0, gaskin=1.20, hock=1.06),
        head=dict(size=.97, length=1.02, width=.96, jowl=1.0, muzzle=.95, dish=.002, ears=.98, eye=1.12),
        muscle=dict(tone=1.0, dry=.54, veins=.85, ribs=.12, joints=1.0), relief=1.06,
        groom=dict(mane=dict(locks=300, length=.185, rows=8, left=.0, lift=.17, cap=.006, pad=.385, depth=.012, wave=.003, pitch=.24, width=.030, ragged=.10, start=.398, shape=(.44, .90, 1, .96, .84)),
                   forelock=dict(locks=80, length=.27, rows=9, depth=.008, wave=.004, pitch=.18, width=.015, part=.35),
                   tail=dict(carry=.30, end=.34, rows=17, wide=.092, shape=(.36, .70, 1.0, 1.08, 1.04, .96, .84), hanks=10, wave=.022, pitch=.46, width=.044, ragged=.06, dock=.13))),
    # Tennessee Walking Horse: long graceful neck held high, short back, steep hip, tail and mane to match.
    'tennesseewalker': dict(
        withers=1.57, frame=dict(legs=1.02, neck=1.12, back=-.02), carriage=[12, 7, 2, -4, -7, -12], arch=(44, 10, .36, .36),
        back=dict(withers=.016, dip=.004, loin=.004), neck=dict(under=(.98, .92, .90), side=(1.0, 1.02, .95)),
        chest=dict(deep=.022, wide=1.03), barrel=dict(wide=1.05, deep=.020, tuck=.012), quarters=dict(wide=1.05, round=.008, back=.010, slope=-.040), dock=-.010,
        legs=dict(arm=1.07, knee=1.05, cannon=1.0, fetlock=1.0, hoof=1.05, gaskin=1.13, hock=1.05),
        head=dict(size=.985, length=1.05, width=.96, jowl=1.0, muzzle=.95, dish=.001, ears=1.02, eye=1.12),
        muscle=dict(tone=.98, dry=.46, veins=.6, ribs=.05, joints=.9), relief=.98,
        groom=dict(mane=dict(locks=270, length=.56, rows=14, left=.80, lift=.34, cap=.011, pad=.385, depth=.024, wave=.018, pitch=.32, width=.040, ragged=.26, start=.398, shape=(.28, .74, 1, .94, .74)),
                   forelock=dict(locks=100, length=.42, rows=10, depth=.012, wave=.009, pitch=.26, width=.018, part=.5),
                   tail=dict(carry=.55, end=.09, rows=18, wide=.112, shape=(.36, .70, 1.0, 1.12, 1.08, .92, .62), hanks=12, wave=.034, pitch=.42, width=.048, ragged=.26, dock=.11))),
}

# Coats. kind natural: body, top (along the back), under (belly, elbow, flank) as colour and strength;
# points: two colours, strength and how high they climb; dapple: size and strength; white marks; patch.
# hair is the colour of mane and tail (linear), finish how the light runs over the coat.
SATIN = dict(roughness=.43, specularIntensity=.88, envMapIntensity=.72, sheen=.03, fiber=.34)
BLACK_POINTS = ('#3a1f12', '#17110f', 1., 0.)
COAT = {
    'pegasus': dict(coat=dict(kind='pearl', body='#bfbab4', shade='#a59e97', hollow='#6a615b', skin='#4b4446', crest='#b5b1ad', seed=77, socks=.34), hair=(1.10, 1.05, .96), finish=dict(roughness=.38, specularIntensity=1., envMapIntensity=.62, sheen=.10, clearcoat=.30, clearcoatRoughness=.38, fiber=.55, tone='#dad5cf', pale=dict(calm=1., tip=[.64, .635, .625], env=.34, roughness=.40, bounce=[1.42, 1.28, 1.12]), bounce=[1.40, 1.31, 1.21], reinOver=.07)),
    'bay': dict(coat=dict(body='#6d3b1f', top=('#34190d', .82), under=('#95613c', .95), dapple=(.062, .20), points=BLACK_POINTS, face=('#5f331c', .4), crest='#17110f'), hair=(.0125, .0090, .0076)),
    'thoro': dict(coat=dict(body='#4b2413', top=('#1e0f0a', .95), under=('#7b4728', .85), dapple=(.056, .26), points=('#2a1510', '#120e0d', 1., .10), face=('#3c1d11', .5), crest='#140f0d', star=(.170, .002, .032, .019), seed=13), hair=(.0112, .0084, .0074), finish=dict(SATIN, roughness=.40, specularIntensity=.95, envMapIntensity=.80)),
    'sport': dict(coat=dict(body='#231918', top=('#110e0f', .9), under=('#3f2a1f', .85), dapple=(.062, .22), points=('#171212', '#0f0d0d', .9, .14), mealy=('#5a3d28', .30), crest='#120f0f', light=(1., 1.06, 1.10), hoof=('#1d1917', '#3a322c'), seed=5), hair=(.0108, .0088, .0082), finish=dict(SATIN, roughness=.41, specularIntensity=.80, envMapIntensity=.80, fiber=.32)),
    'akhal': dict(coat=dict(body='#986632', top=('#6d441f', .80), under=('#bb8d58', .85), dapple=(.058, .10), legs=('#5f4022', .70, .0), grain=.06, face=('#a07240', .4), muzzle=('#4a3a30', .85), crest='#8c662f', light=(1., 1.0, 1.0), hoof=('#3a2e24', '#75614a'), crease=.12), hair=(.180, .105, .038), finish=dict(roughness=.35, specularIntensity=1., envMapIntensity=1.05, metalness=.30, sheen=.08, fiber=.34)),
    'sunset': dict(coat=dict(body='#7b3918', top=('#4e1f0c', .85), under=('#a5673e', .90), dapple=(.058, .30), legs=('#6a3016', .5, -.05), face=('#743516', .4), muzzle=('#33231f', .93), crest='#4a1c0c', light=(1., 1.08, 1.08), hoof=('#3a2c22', '#6d5842'), seed=17), hair=(.105, .031, .012), finish=dict(SATIN, roughness=.39, specularIntensity=.95, envMapIntensity=.82)),
    'morgan': dict(coat=dict(body='#4f210f', top=('#1d0f0a', .95), under=('#80482a', .80), dapple=(.064, .24), points=('#2b1610', '#130f0d', 1., .07), mealy=('#8a5a36', .55), crest='#140f0d', seed=19), hair=(.0118, .0086, .0074)),
    'stock': dict(coat=dict(body='#5a2713', top=('#2c110a', .90), under=('#86492d', .85), dapple=(.060, .22), points=('#37190f', '#15100e', 1., -.02), face=('#4e2111', .4), crest='#16100e', light=(1., 1.18, 1.22), seed=23), hair=(.0125, .0090, .0076)),
    'knab': dict(coat=dict(body='#d0ccc4', patch='leopard', gap=.062, size=.0150, spot='#2b211d', crest='#8f8983', light=(1., 1., 1.), striped=True, hoof=('#4a4038', '#7c6e5e'), dapple=(.06, .04), muzzle=('#8f6c66', .55)), hair=(.030, .025, .021), finish=dict(SATIN, roughness=.46, envMapIntensity=.62, specularIntensity=.85)),
    'appaloosa': dict(coat=dict(body='#7c4a28', top=('#472413', .75), under=('#a47049', .85), dapple=(.060, .14), points=('#40241a', '#1b1411', .92, -.06), patch='blanket', gap=.082, size=.0190, crest='#1b1411', striped=True, hoof=('#4a3f36', '#7f705f'), seed=29), hair=(.0150, .0110, .0092)),
    'pinto': dict(coat=dict(body='#6c3016', top=('#40190c', .80), under=('#97583a', .75), dapple=(.060, .16), points=('#37190f', '#17110f', .7, -.16), patch='paint', crest='#3a1d12', light=(1., 1.16, 1.20), hoof=('#8d7a62', '#b9a78c'), seed=31,
        shapes=[('neck', 0, [(1.01, 2.20), (1.10, 2.24), (1.17, 2.13), (1.12, 2.03), (1.10, 1.92), (1.07, 1.80), (.98, 1.66), (.90, 1.52), (.79, 1.46), (.70, 1.54), (.62, 1.66), (.50, 1.76), (.40, 1.90), (.60, 2.12), (.86, 2.30)]),
                ('chest', 1, [(.92, 1.36), (.82, 1.30), (.66, 1.22), (.60, 1.08), (.62, .94), (.74, .90), (.92, 1.02)]), ('chest', -1, [(.92, 1.42), (.78, 1.36), (.62, 1.34), (.56, 1.16), (.62, .98), (.76, .92), (.92, 1.04)]),
                ('barrel', 1, [(.34, 1.30), (.20, 1.44), (.02, 1.46), (-.14, 1.38), (-.30, 1.40), (-.42, 1.30), (-.38, 1.14), (-.20, 1.02), (.04, .93), (.28, .92), (.40, 1.06)]), ('barrel', -1, [(.38, 1.22), (.24, 1.34), (.10, 1.52), (-.10, 1.54), (-.22, 1.40), (-.34, 1.22), (-.30, 1.06), (-.06, .95), (.22, .92), (.42, 1.04)]),
                ('thigh', 1, [(-.52, 1.32), (-.66, 1.44), (-.84, 1.46), (-1.12, 1.52), (-1.14, 1.20), (-.98, 1.02), (-.96, .84), (-.98, .66), (-.86, .60), (-.76, .74), (-.62, .92), (-.46, 1.08)]), ('thigh', -1, [(-.48, 1.22), (-.62, 1.40), (-.80, 1.58), (-1.12, 1.60), (-1.14, 1.20), (-.98, 1.00), (-.94, .80), (-.82, .76), (-.66, .90), (-.46, 1.06)]),
                ('loin', 0, [(-.44, 1.80), (-.44, 1.60), (-.54, 1.55), (-.66, 1.60), (-.74, 1.72), (-.72, 1.86)]),
                ('forearm', 1, [(.28, .98), (.44, 1.03), (.57, .90), (.565, .72), (.535, .60), (.49, .50), (.455, .60), (.41, .72), (.33, .84)])]), hair=(.0190, .0140, .0112)),
    'lipiz': dict(coat=dict(kind='grey', body='#a9a8a6', shade='#85868a', legs='#74757a', dapple=.20, crest='#9a9b9c'), hair=(.300, .300, .305), finish=dict(SATIN, roughness=.44, envMapIntensity=.62, specularIntensity=.88)),
    'marwari': dict(coat=dict(body='#84552e', top=('#59361b', .80), under=('#a87c50', .85), dapple=(.058, .14), points=('#4c2f1b', '#1c1411', .95, -.03), stripe=('#3a2416', .7), face=('#7d5433', .4), crest='#1a1310', blaze=(.115, .52, .020, .016, .030), light=(1., 1.08, 1.06), seed=37), hair=(.0125, .0090, .0076)),
    'chestnut': dict(coat=dict(body='#7b3a19', top=('#552510', .75), under=('#a0623a', .85), dapple=(.066, .18), legs=('#6e3419', .4, -.05), grain=.16, crest='#b08a58', blaze=(.130, .56, .030, .032, .060), light=(1., 1.08, 1.06), hoof=('#4a3a2c', '#7a654c'), seed=41), hair=(.360, .245, .118), finish=dict(SATIN, roughness=.50, specularIntensity=.75, envMapIntensity=.60, fiber=.46)),
    'palomino': dict(coat=dict(body='#9a703a', top=('#7a5426', .80), under=('#bd9764', .85), dapple=(.062, .30), legs=('#7d6242', .60, -.02), face=('#8f6a3a', .4), muzzle=('#4a3b34', .90), crest='#cdbb95', light=(1., 1.05, 1.02), hoof=('#3f342a', '#75634e'), seed=43), hair=(.470, .400, .280)),
    'hanover': dict(coat=dict(body='#7e3816', top=('#54220d', .80), under=('#a9643a', .85), dapple=(.060, .26), legs=('#6c3015', .5, .0), face=('#743414', .4), muzzle=('#34231e', .93), crest='#54220f', star=(.170, -.004, .040, .022), socks=(.0, .24, .0, .17), light=(1., 1.10, 1.12), hoof=('#3a2c22', '#6d5842'), seed=47), hair=(.075, .024, .0105)),
    'lusitano': dict(coat=dict(body='#59301a', top=('#26130b', .90), under=('#875232', .85), dapple=(.066, .32), points=('#2c1811', '#130f0d', 1., .05), face=('#432314', .5), crest='#140f0d', seed=53), hair=(.0115, .0086, .0075)),
    'camargue': dict(coat=dict(kind='grey', body='#a6a4a0', shade='#7e8084', legs='#777675', dapple=.34, flea=.35, crest='#a19e98', seed=59), hair=(.330, .318, .295), finish=dict(SATIN, roughness=.50, envMapIntensity=.55, specularIntensity=.78, fiber=.44)),
    'rockymtn': dict(coat=dict(body='#3a2318', top=('#1f130e', .85), under=('#5e3f2c', .80), dapple=(.066, .42), legs=('#2b1a13', .6, .05), face=('#33201a', .4), muzzle=('#1f1614', .93), crest='#8f7a58', light=(1., 1.06, 1.08), hoof=('#2b221c', '#5a4a3a'), seed=61), hair=(.450, .345, .205)),
    'dutchwarmblood': dict(coat=dict(body='#60301a', top=('#2c150c', .90), under=('#8c5434', .85), dapple=(.058, .24), points=('#2e1911', '#130f0d', 1., .04), face=('#4f2816', .4), crest='#150f0d', star=(.165, .0, .026, .016), snip=(.012), seed=67), hair=(.0118, .0087, .0075)),
    'tennesseewalker': dict(coat=dict(body='#4a3022', top=('#2a1a13', .80), under=('#735340', .80), dapple=(.060, .30), legs=('#35221a', .55, .04), face=('#412a1f', .4), muzzle=('#231a17', .93), crest='#96805d', blaze=(.120, .50, .016, .012, .018), socks=(.0, .20, .0, .20), light=(1., 1.05, 1.06), hoof=('#2f261f', '#64533f'), seed=71), hair=(.480, .385, .245)),
}
for _k, _v in COAT.items(): BREEDS[_k].update(dict(dict(finish=SATIN), **_v))
