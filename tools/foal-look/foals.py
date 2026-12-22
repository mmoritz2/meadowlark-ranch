"""What makes the winged foal herself, step by step while she grows. Written by eye beside
photographs of real foals in side view; every number here is our own.

All lengths are shares of her own height at the withers, so a step can be read beside a photo:
levels: how high the landmarks of the leg stand (hoof, fetlock, knee, hock, elbow, stifle, croup)
length: from the point of the shoulder to the buttock (a grown horse is about as long as high)
wide: ribs against a grown horse of the same height; legs: how thick; joint: knees and hocks
neck: how long and how thick against the grown one; head: length of the whole head
face: the part below the eye; dome: how round the forehead stands out; eye: how big
"""
STEPS = {
    'foal-1': dict(withers=.96, levels=dict(hoof=.050, fetlock=.128, knee=.405, hock=.468, elbow=.640, stifle=.655, back=.985, croup=1.012), length=.735, wide=.70, legs=.80, joint=1.02, hoof=.80,
                   neck=dict(long=.70, thick=.66, wide=.66, rise=7), head=dict(long=.385, face=.80, dome=.026, eye=1.42, muzzle=.74, jaw=.80, wide=.96, ears=1.02), belly=.0, tuck=.020, hip=.80, soft=30,
                   mane=.092, tail=.30, fluff=1.0, tuft=.060),
    'foal-2': dict(withers=1.12, levels=dict(hoof=.049, fetlock=.124, knee=.388, hock=.450, elbow=.622, stifle=.640, back=.985, croup=1.014), length=.80, wide=.755, legs=.82, joint=1.0, hoof=.84,
                   neck=dict(long=.78, thick=.70, wide=.68, rise=7, arch=.012, top=.97), head=dict(long=.378, face=.87, dome=.018, eye=1.32, muzzle=.79, jaw=.83, wide=.96, ears=1.02), belly=.0, tuck=.022, hip=.84, soft=30,
                   mane=.125, tail=.42, fluff=.85, tuft=.085, fall=.45),
    'foal-3': dict(withers=1.38, levels=dict(hoof=.048, fetlock=.120, knee=.362, hock=.424, elbow=.594, stifle=.616, back=.984, croup=1.022), length=.89, wide=.82, legs=.85, joint=.98, hoof=.90,
                   neck=dict(long=.90, thick=.76, wide=.72, rise=7, arch=.050, top=.90), head=dict(long=.382, face=.95, dome=.008, eye=1.22, muzzle=.86, jaw=.88, wide=.97, ears=.99), belly=.0, tuck=.028, hip=.90, soft=30,
                   mane=.20, tail=.62, fluff=.55, tuft=.115, fall=1.),
}

FINISH = dict(roughness=.92, specularIntensity=.22, envMapIntensity=.62, sheen=.55, fiber=.20)
COATS = {
    'foal-1': dict(coat=dict(body='#726e6e', deep='#575454', pale='#9a9591', legs='#383435', skin='#3a3336', wool=.34, dark=.92, seed=5), tone='#5f5b5b', hair=(.150, .140, .138), finish=FINISH),
    'foal-2': dict(coat=dict(body='#8d8987', deep='#6e6a69', pale='#b0aba6', legs='#403b3b', skin='#3d3639', wool=.26, dark=.84, seed=9), tone='#6f6a69', hair=(.190, .180, .176), finish=FINISH),
    'foal-3': dict(coat=dict(body='#a9a6a4', deep='#878383', pale='#c9c5c1', legs='#5a5453', skin='#453e41', wool=.16, dark=.70, seed=13), tone='#8b8785', hair=(.300, .290, .285), finish=FINISH),
}
