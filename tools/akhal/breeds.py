"""The measures of every breed, as shares of the Akhal-Teke that all of them are made from (breed.py reads them).

`tall`: height at the withers in metres. legs = length of the legs, long = of the back, deep = depth of the girth, barrel / chest /
rump = width there, drop = degrees that the neck stands lower, arch = degrees of arch in it, neck_long, neck_low / neck_thick = depth
of the neck near the chest and in the middle, neck_wide = its width, crest = flesh on top of it, nose = degrees that the nose comes
back, head = its size, dish = metres of hollow in the face (less than 0: a rounded nose), joint / shaft / hoof / thigh = of the legs,
round = how much of ribs and hip is covered, croup / back / withers / breast / ham = metres more there,
flank = metres that the belly hangs lower in front of the thigh.

Only for foals: body = length of the whole trunk, face = the part of the head below the eye, dome = metres that the forehead stands
out, muzzle / jaw = how strong these are, eye = how big, dock = length of the tail,
calm = how much of the folds in the face is smoothed away.

mane: 'short' lies to one side, 'long' falls in locks, 'up' is cut and stands."""
STANDARD = dict(legs=1., long=1., deep=1., barrel=1., chest=1., rump=1., drop=8., arch=0., neck_long=1., neck_low=1., neck_thick=1., neck_wide=1., crest=0., nose=0., head=1., head_wide=1., dish=0., ears=1., lids=5.,
                joint=1., shaft=1., hoof=1., thigh=1., round=.3, croup=0., flank=0., back=0., withers=0., breast=0., ham=0., mane='short', mane_long=.30, mane_locks=250, mane_other=.25, fore_locks=58, fore_long=.27, tail_locks=190, tail_end=.30, tail_full=1.05, outline=None, plume=0, plume_long=.30, plume_wide=1., plume_high=(.44, .56), plume_round=.45, feather=0, feather_long=.24, tall=1.60, seat=.12, body=1., face=1., dome=0., muzzle=1., jaw=1., eye=1., dock=1., calm=0.)
RIDING = dict(flank=.022, legs=.965, long=.95, deep=1.04, barrel=1.16, chest=1.14, rump=1.14, drop=8., arch=2., neck_long=.93, neck_low=1., neck_thick=1.10, neck_wide=1.14, crest=.03, nose=3., head=.94, head_wide=1.08, ears=.86, joint=1.06, shaft=1.06, hoof=1.05, thigh=1.10, round=.45, croup=.008, withers=-.006, breast=.0054, ham=.010, tail_end=.22)
STOCK = {**RIDING, **dict(flank=.030, legs=.93, long=.94, deep=1.08, barrel=1.24, chest=1.24, rump=1.25, drop=14., arch=0., neck_long=.88, neck_low=1.02, neck_thick=1.13, neck_wide=1.22, crest=.04, nose=4., head=.93, head_wide=1.12, ears=.82, joint=1.10, shaft=1.10, hoof=1.08, thigh=1.20, round=.55, croup=.010, withers=-.012, breast=.0099, ham=.020)}
PONY = {**RIDING, **dict(flank=.058, legs=.86, long=.95, deep=1.12, barrel=1.32, chest=1.26, rump=1.26, drop=9., arch=3., neck_long=.86, neck_low=1.03, neck_thick=1.22, neck_wide=1.32, crest=.09, nose=5., head=.92, head_wide=1.16, ears=.80, joint=1.05, shaft=1.09, hoof=1.05, thigh=1.10, round=.75, croup=.012, withers=-.022, breast=.0072, ham=.012,
         mane='long', mane_long=.60, mane_locks=290, fore_locks=92, fore_long=.44, tail_locks=225, tail_end=.10, tail_full=1.3)}
DRAFT = dict(flank=.060, legs=.96, long=.98, deep=1.17, barrel=1.50, chest=1.50, rump=1.46, drop=8., arch=5., neck_long=.92, neck_low=1.08, neck_thick=1.36, neck_wide=1.55, crest=.12, nose=6., head=1.02, head_wide=1.16, ears=.90, joint=1.38, shaft=1.40, hoof=1.46, thigh=1.42, round=1., croup=.018, withers=-.012, breast=.0153, ham=.026,
             mane='long', mane_long=.58, mane_locks=270, fore_locks=84, fore_long=.42, tail_locks=210, tail_end=.14, tail_full=1.3)
# The heavy ones and the ponies have an outline of their own (outline.py): legs, back, belly and neck come from there, these rows only say how wide.
HEAVY = {**DRAFT, **dict(outline=dict(draft=1.), headlen=40.5, barrel=1.38, chest=1.40, rump=1.42, neck_wide=1.50, crest=.10, round=.50, head_wide=1.10, split=.022, muscle=1., broad=1.15)}
COB = {**PONY, **dict(outline=dict(draft=.5, light=.5), headlen=40., barrel=1.26, chest=1.22, rump=1.22, neck_wide=1.34, crest=.08, round=.45, head_wide=1.12, split=.008, muscle=.6, broad=.75)}
SHELTIE = {**PONY, **dict(outline=dict(shetland=1.), headlen=44.5, barrel=1.38, chest=1.28, rump=1.28, neck_wide=1.50, crest=.12, round=.65, head_wide=1.16, split=.006, muscle=.4, wool=.012, leg_round=.75, broad=.9)}
BAROQUE = {**RIDING, **dict(flank=.046, legs=.95, long=.92, deep=1.07, barrel=1.26, chest=1.24, rump=1.24, drop=3., arch=9., neck_long=.92, neck_low=1.05, neck_thick=1.24, neck_wide=1.30, crest=.10, nose=8., head=.96, head_wide=1.08, dish=-.008, round=.75, croup=.016, breast=.0090, ham=.014, mane='long', mane_long=.66, mane_locks=280, fore_locks=88, fore_long=.44, tail_locks=225, tail_end=.10, tail_full=1.3)}
FOAL = dict(legs=1.22, body=.82, long=.86, deep=.90, barrel=.94, chest=.92, rump=1.04, drop=2., arch=0., neck_long=.75, neck_low=.82, neck_thick=.84, neck_wide=.87, crest=0., nose=0., head=1.04, head_wide=1.03, dish=.006, ears=.95, lids=8.5,
            joint=1.16, shaft=.96, hoof=.97, thigh=.98, round=1., croup=-.006, back=.022, flank=.0, withers=-.006, breast=.0, ham=.0, face=.78, dome=.020, muzzle=.80, jaw=.90, eye=1.42, dock=.52, calm=.8,
            mane='fluff', mane_long=.105, mane_locks=620, fore_locks=60, fore_long=.12, tail_locks=170, tail_end=.86, tail_full=.72)
BREEDS = {
 'foal': {**FOAL, 'tall': 1.60},                                                                                     # of every riding horse, and the winged foal of the tale when she is found
 'foal-sturdy': {**FOAL, **dict(legs=1.13, long=.90, deep=1.0, barrel=1.22, chest=1.20, rump=1.30, neck_low=.98, neck_thick=1.04, neck_wide=1.14, crest=.03, head_wide=1.12, ears=.86, joint=1.36, shaft=1.24, hoof=1.26, thigh=1.18, muzzle=.86, jaw=.96, mane_long=.13, mane_locks=700, tail_locks=200, tail_full=1.0, fore_long=.16, fore_locks=80)},      # of ponies and heavy horses
 'foal-2': {**FOAL, **dict(legs=1.15, body=.87, long=.90, deep=.94, barrel=1.0, chest=.97, rump=1.07, drop=0., arch=3., neck_long=.83, neck_low=.88, neck_thick=.88, neck_wide=.92, head=1.02, joint=1.12, shaft=.98, hoof=.99, face=.86, dome=.014, muzzle=.85, jaw=.93, eye=1.30, lids=7.5, calm=.65, dock=.62, mane_long=.15, fore_long=.16, tail_end=.70, tail_full=.86)},
 'foal-3': {**FOAL, **dict(legs=1.07, body=.94, long=.94, deep=.99, barrel=1.05, chest=1.02, rump=1.09, drop=-1., arch=7., neck_long=.95, neck_low=.94, neck_thick=.94, neck_wide=.98, head=.98, joint=1.08, shaft=1.0, hoof=1., face=.95, dome=.006, muzzle=.93, jaw=.96, eye=1.16, lids=6.5, calm=.4, dock=.80, round=.8, mane='short', mane_long=.20, mane_locks=230, fore_locks=62, fore_long=.20, tail_locks=190, tail_end=.42, tail_full=1.0)},
 'bay-sporthorse': {**RIDING, 'tall': 1.64},
 'bay': {**STOCK, **dict(tall=1.52, legs=.92, rump=1.29, ham=.024, thigh=1.24)},                                    # Quarter Horse
 'chestnut': {**SHELTIE, **dict(tall=1.02, ears=.70, mane_long=.98, mane_locks=380, mane_other=.45, fore_locks=130, fore_long=.66, tail_end=.02, tail_full=1.75)},      # Shetland
 'palomino': {**STOCK, **dict(tall=1.45, barrel=1.18, chest=1.16, rump=1.14, ham=.006, thigh=1.10, neck_thick=1.10, head=.98, mane_long=.44, tail_end=.14, tail_full=1.2, breast=.0054)},      # Mustang
 'haflinger': {**COB, **dict(tall=1.45, mane_long=.66)},
 'grey': {**BAROQUE, **dict(tall=1.60)},                                                                             # Andalusian
 'pinto': {**STOCK, **dict(tall=1.55, legs=.95, barrel=1.20, rump=1.22, neck_long=.91)},                             # Paint
 'appaloosa': {**STOCK, **dict(tall=1.54, legs=.95, barrel=1.18, rump=1.20, chest=1.18, neck_long=.92, neck_thick=1.08, mane_long=.20, mane_locks=190, fore_long=.18, tail_full=.72, tail_end=.42)},
 'sunset': {**RIDING, **dict(flank=.012, tall=1.50, legs=.98, long=.88, deep=1.02, barrel=1.12, chest=1.08, rump=1.10, drop=3., arch=7., neck_long=.94, neck_low=.98, neck_thick=1.03, neck_wide=1.08, crest=.04, nose=6., head=.87, head_wide=1.16, dish=.016, ears=.74, joint=1.02, shaft=1.02, hoof=1., croup=.018, mane_long=.42, fore_long=.36, tail_end=.12, tail_full=1.25)},      # Arabian
 'iceland': {**COB, **dict(tall=1.38, outline=dict(draft=.35, light=.35, shetland=.3), headlen=41.5, mane_long=.82, mane_locks=330, mane_other=.42, tail_end=.05, tail_full=1.55, fore_locks=112, fore_long=.60)},
 'welsh': {**COB, **dict(tall=1.19, outline=dict(light=1.), headlen=37.5, barrel=1.18, chest=1.13, rump=1.15, neck_wide=1.20, head_wide=1.16, dish=.012, ears=.70, mane_long=.50)},
 'stock': {**RIDING, **dict(tall=1.55, drop=10., rump=1.18, barrel=1.18)},
 'fjord': {**COB, **dict(tall=1.42, outline=dict(draft=.65, light=.35), neck_wide=1.42, crest=.12, head_wide=1.16, mane='up', mane_long=.13, mane_locks=520, fore_locks=70, fore_long=.26)},
 'morgan': {**RIDING, **dict(tall=1.52, long=.90, barrel=1.22, chest=1.22, rump=1.20, drop=4., arch=6., neck_thick=1.18, neck_wide=1.24, crest=.07, ears=.80, mane_long=.46, tail_end=.10, tail_full=1.25, round=.6)},
 'thoro': {**RIDING, **dict(flank=.0, tall=1.66, legs=1.02, long=.99, deep=1.02, barrel=1.05, chest=1.04, rump=1.10, drop=11., arch=0., neck_long=.98, neck_thick=1., neck_wide=1.03, crest=0., head=.94, joint=1.02, shaft=1.01, hoof=1., withers=.004, round=.25, mane_long=.24)},
 'knab': {**RIDING, **dict(tall=1.64, barrel=1.18, mane_long=.24, mane_locks=200, fore_long=.20, tail_full=.8, tail_end=.36)},
 'vanner': {**HEAVY, **dict(tall=1.50, outline=dict(draft=.8, light=.2), headlen=40., mane_long=.92, mane_locks=290, fore_locks=95, fore_long=.60, mane_other=.40, tail_end=.03, tail_full=1.6, plume=1.12, plume_long=.36, plume_wide=1.2, plume_high=(.47, .60), plume_round=.62)},
 'marwari': {**RIDING, **dict(tall=1.58, legs=.99, barrel=1.08, chest=1.06, rump=1.08, drop=3., arch=6., neck_long=.98, neck_thick=1.04, neck_wide=1.06, head=.97, dish=-.010, ears=1.02, mane_long=.34)},
 'lipiz': {**BAROQUE, **dict(tall=1.56, legs=.92, barrel=1.30, neck_long=.90, dish=-.012, mane_long=.52)},
 'percheron': {**HEAVY, **dict(tall=1.73, mane_long=.50)},
 'shire': {**HEAVY, **dict(tall=1.82, headlen=41.5, dish=-.014, ears=1., plume=1.1, plume_long=.32)},
 'clyde': {**HEAVY, **dict(tall=1.78, headlen=41., barrel=1.30, chest=1.30, rump=1.28, dish=-.010, ears=1., plume=1.1, plume_long=.31, plume_wide=.95)},
 'connemara': {**COB, **dict(tall=1.42, outline=dict(light=1.), headlen=38.5, barrel=1.17, chest=1.13, rump=1.15, neck_wide=1.18, crest=.05, head_wide=1.08, mane_long=.44, mane_locks=250, fore_long=.36, tail_full=1.2, tail_end=.14)},
 'suffolk': {**HEAVY, **dict(tall=1.68, barrel=1.42, chest=1.38, rump=1.38, mane_long=.42, mane_locks=230, fore_long=.34, tail_full=1.1, tail_end=.20)},
 'rockymtn': {**RIDING, **dict(tall=1.50, long=.93, barrel=1.20, chest=1.18, rump=1.18, drop=5., arch=5., neck_thick=1.13, neck_wide=1.20, crest=.05, head=.95, ears=.82, round=.6, mane='long', mane_long=.56, mane_locks=260, fore_long=.42, fore_locks=80, tail_full=1.35, tail_end=.10)},
 'hanover': {**RIDING, **dict(tall=1.68, legs=.985, long=.96, barrel=1.18, chest=1.16, rump=1.18, drop=5., arch=4., neck_long=.96, neck_thick=1.12, head=.97, mane_long=.20, mane_locks=200, fore_long=.20, tail_full=.95, tail_end=.30)},
 'camargue': {**BAROQUE, **dict(tall=1.42, legs=.90, long=.94, barrel=1.32, chest=1.26, rump=1.24, drop=8., arch=3., neck_long=.88, neck_thick=1.20, crest=.07, head=1.02, head_wide=1.12, dish=-.012, ears=.80, joint=1.06, mane_long=.64, fore_long=.48, tail_full=1.4)},
 'lusitano': {**BAROQUE, **dict(tall=1.58, legs=.98, long=.90, barrel=1.20, chest=1.18, rump=1.20, neck_long=.96, neck_thick=1.18, arch=10., dish=-.018, head=.97, mane_long=.56, tail_full=1.2)},
 'dutchwarmblood': {**RIDING, **dict(tall=1.69, legs=1.01, long=.97, barrel=1.12, chest=1.11, rump=1.15, drop=3., arch=5., neck_long=.99, neck_thick=1.08, head=.95, ears=.92, mane_long=.18, mane_locks=190, fore_long=.18, tail_full=.95, tail_end=.32)},
 'tennesseewalker': {**RIDING, **dict(tall=1.55, legs=1., long=.94, barrel=1.14, chest=1.12, rump=1.13, drop=2., arch=4., neck_long=.99, neck_thick=1.04, neck_wide=1.10, head=.98, ears=.96, croup=.002, mane='long', mane_long=.54, mane_locks=240, fore_long=.40, tail_full=1.35, tail_end=.10)},
 'dales': {**COB, **dict(tall=1.44, outline=dict(draft=.6, light=.4), neck_wide=1.34, mane_long=.74, mane_locks=300, fore_long=.52, tail_full=1.45, tail_end=.05, mane_other=.36, plume=.75, plume_long=.24, plume_wide=.7, plume_high=(.36, .44), plume_round=.35)},
 'belgian': {**HEAVY, **dict(tall=1.75, barrel=1.40, chest=1.42, rump=1.38, neck_wide=1.58, crest=.13, mane_long=.60, mane_other=.34, plume=.62, plume_long=.24, plume_wide=.75, plume_high=(.34, .42), plume_round=.35)},
 'highland': {**COB, **dict(tall=1.42, outline=dict(draft=.6, light=.25, shetland=.15), headlen=40.5, barrel=1.30, neck_wide=1.38, crest=.09, head_wide=1.15, ears=.76, mane_long=.76, mane_locks=310, mane_other=.38, fore_locks=104, fore_long=.54, tail_full=1.5, tail_end=.04, plume=.62, plume_long=.22, plume_wide=.65, plume_high=(.33, .41), plume_round=.32)},
 'exmoor': {**COB, **dict(tall=1.26, outline=dict(light=.55, shetland=.45), headlen=42., barrel=1.28, chest=1.20, rump=1.20, neck_wide=1.32, crest=.07, head_wide=1.18, ears=.70, round=.55, mane_long=.50, mane_locks=280, fore_long=.40, fore_locks=96, tail_full=1.4, tail_end=.10)},
 'blackforest': {**HEAVY, **dict(tall=1.52, outline=dict(draft=.72, light=.28), headlen=39.5, barrel=1.32, chest=1.32, rump=1.34, neck_wide=1.46, crest=.12, dish=.004, ears=.82, mane_long=.88, mane_locks=300, mane_other=.36, fore_locks=104, fore_long=.60, tail_full=1.55, tail_end=.05, plume=.60, plume_long=.22, plume_wide=.7, plume_high=(.33, .41), plume_round=.35)},
 'noriker': {**HEAVY, **dict(tall=1.62, outline=dict(draft=.9, light=.1), headlen=41., barrel=1.38, chest=1.36, rump=1.38, neck_wide=1.50, crest=.10, dish=-.010, mane_long=.54, mane_locks=250, mane_other=.30, fore_long=.38, tail_full=1.25, tail_end=.12, plume=.55, plume_long=.20, plume_wide=.65, plume_high=(.31, .39), plume_round=.32)},
 'przewalski': {**COB, **dict(tall=1.34, outline=dict(draft=.55, shetland=.45), headlen=45., barrel=1.30, chest=1.20, rump=1.20, neck_wide=1.40, crest=.10, head_wide=1.14, dish=-.008, ears=.86, round=.55, mane='up', mane_long=.105, mane_locks=520, fore_locks=22, fore_long=.09, tail_full=1.0, tail_end=.22)},      # the wild horse
}
