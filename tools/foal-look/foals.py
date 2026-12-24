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
                   neck=dict(long=.70, thick=.66, wide=.66, rise=7), head=dict(long=.378, face=.745, dome=.034, eye=1.44, muzzle=.745, jaw=.86, wide=.96, ears=1.02), belly=.0, tuck=.020, hip=.80, soft=30,
                   mane=.092, tail=.30, fluff=1.0, tuft=.066, lash=1.10, blade=.020),
    'foal-2': dict(withers=1.12, levels=dict(hoof=.049, fetlock=.124, knee=.388, hock=.450, elbow=.622, stifle=.640, back=.985, croup=1.014), length=.80, wide=.755, legs=.82, joint=1.0, hoof=.84,
                   neck=dict(long=.78, thick=.70, wide=.68, rise=7, arch=.012, top=.97), head=dict(long=.376, face=.84, dome=.022, eye=1.33, muzzle=.79, jaw=.86, wide=.96, ears=1.02), belly=.0, tuck=.022, hip=.84, soft=30,
                   mane=.125, tail=.42, fluff=.90, tuft=.088, fall=.45, lash=1.08, blade=.022),
    'foal-3': dict(withers=1.38, levels=dict(hoof=.048, fetlock=.120, knee=.362, hock=.424, elbow=.594, stifle=.616, back=.984, croup=1.022), length=.89, wide=.82, legs=.85, joint=.98, hoof=.90,
                   neck=dict(long=.90, thick=.76, wide=.72, rise=7, arch=.050, top=.90), head=dict(long=.382, face=.95, dome=.008, eye=1.22, muzzle=.86, jaw=.88, wide=.97, ears=.99), belly=.0, tuck=.028, hip=.90, soft=30,
                   mane=.20, tail=.62, fluff=.62, tuft=.115, fall=1., lash=1.04, blade=.022),
}

FINISH = dict(roughness=.92, specularIntensity=.22, envMapIntensity=.62, sheen=.55, fiber=.20)
COATS = {
    'foal-1': dict(coat=dict(body='#7f7570', deep='#6a615d', pale='#a69c95', legs='#4a4343', skin='#3b3436', wool=.10, dark=.90, seed=5), tone='#6d6460', hair=(.205, .180, .168), finish=FINISH),
    'foal-2': dict(coat=dict(body='#96908c', deep='#7d7773', pale='#b9b2ac', legs='#514b4a', skin='#3e383a', wool=.09, dark=.84, seed=9), tone='#807a76', hair=(.250, .232, .222), finish=FINISH),
    'foal-3': dict(coat=dict(body='#b0adaa', deep='#969290', pale='#cdc9c5', legs='#6a6462', skin='#464043', wool=.07, dark=.72, seed=13), tone='#989491', hair=(.345, .332, .325), finish=FINISH),
}
