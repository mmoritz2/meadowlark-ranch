"""Muscle, tendon and vein relief of a standing horse, painted by hand from anatomy.

Original work for this game. Shapes are drawn on the side view of the resting horse
(z forward, y up, metres) and on the front view of the chest (x, y). Each muscle is an
outline that is pillowed up inside its edge, so neighbours meet in a soft furrow the way
they do under skin. Nothing is sampled from a photograph or from another model.

A different horse body needs only its own LANDMARKS: every outline is written against the
landmarks below and is carried to the new body by a smooth warp.
"""
import numpy as np
import cv2

S = 800                      # canvas pixels per metre
Z0, Z1, Y0, Y1 = -1.20, 1.55, -.02, 2.36
W, H = int((Z1 - Z0) * S), int((Y1 - Y0) * S)
FX, FY0, FY1 = .45, .85, 1.75   # front view half width and height range
FW, FH = int(2 * FX * S), int((FY1 - FY0) * S)


def curve(points, closed, n=14):
    """Smooth line through the drawn points."""
    p = np.asarray(points, float); k = len(p); out = []
    for i in range(k if closed else k - 1):
        a, b, c, d = (p[(i + j) % k] if closed else p[np.clip(i + j, 0, k - 1)] for j in (-1, 0, 1, 2))
        t = np.linspace(0, 1, n, endpoint=False)[:, None]
        out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3))
    if not closed: out.append(p[-1:])
    return np.concatenate(out)


# name: (rise in mm, shoulder width in mm, outline). Rise is how proud the belly stands.
SIDE = {
    # neck
    'brachiocephalic': (8, 42, [(1.015, 2.03), (.93, 1.885), (.85, 1.735), (.765, 1.60), (.69, 1.45), (.635, 1.30), (.66, 1.22), (.712, 1.24), (.742, 1.36), (.80, 1.485), (.865, 1.60), (.93, 1.725), (.985, 1.86), (1.02, 1.95)]),
    'sternocephalic': (6, 22, [(1.0, 1.845), (.955, 1.745), (.89, 1.615), (.825, 1.50), (.766, 1.375), (.745, 1.27), (.725, 1.27), (.73, 1.40), (.79, 1.525), (.855, 1.62), (.92, 1.74), (.975, 1.85)]),
    'splenius': (5, 55, [(1.03, 2.085), (.93, 2.045), (.80, 1.975), (.68, 1.90), (.57, 1.83), (.50, 1.765), (.56, 1.735), (.68, 1.775), (.80, 1.855), (.91, 1.95), (1.0, 2.035)]),
    'serratus neck': (5, 52, [(.985, 1.995), (.90, 1.915), (.79, 1.825), (.67, 1.745), (.57, 1.70), (.545, 1.645), (.60, 1.565), (.68, 1.555), (.765, 1.66), (.855, 1.80), (.935, 1.93)]),
    'crest': (4, 26, [(1.03, 2.125), (.88, 2.075), (.74, 2.005), (.60, 1.925), (.48, 1.845), (.40, 1.79), (.43, 1.765), (.55, 1.845), (.68, 1.925), (.80, 1.995), (.93, 2.065), (1.03, 2.10)]),
    # shoulder
    'trapezius': (5, 45, [(.40, 1.775), (.30, 1.735), (.17, 1.665), (.09, 1.64), (.17, 1.61), (.27, 1.585), (.345, 1.575), (.40, 1.63), (.45, 1.71)]),
    'supraspinatus': (9, 40, [(.47, 1.705), (.55, 1.625), (.635, 1.51), (.705, 1.39), (.727, 1.30), (.69, 1.275), (.635, 1.345), (.55, 1.465), (.465, 1.575), (.405, 1.665)]),
    'infraspinatus': (9, 42, [(.375, 1.645), (.45, 1.555), (.54, 1.43), (.62, 1.325), (.645, 1.265), (.60, 1.245), (.53, 1.31), (.44, 1.415), (.355, 1.525), (.31, 1.605)]),
    'deltoid': (6, 28, [(.395, 1.475), (.47, 1.385), (.545, 1.30), (.605, 1.235), (.60, 1.185), (.545, 1.20), (.48, 1.29), (.41, 1.385), (.375, 1.44)]),
    'triceps long': (10, 70, [(.305, 1.575), (.365, 1.475), (.41, 1.375), (.455, 1.29), (.475, 1.19), (.45, 1.105), (.40, 1.055), (.345, 1.055), (.315, 1.13), (.285, 1.26), (.265, 1.40), (.275, 1.50)]),
    'triceps lateral': (11, 45, [(.49, 1.295), (.545, 1.21), (.575, 1.14), (.555, 1.075), (.49, 1.045), (.43, 1.06), (.455, 1.12), (.485, 1.20)]),
    'biceps': (9, 34, [(.695, 1.255), (.64, 1.215), (.60, 1.16), (.585, 1.085), (.615, 1.045), (.665, 1.085), (.70, 1.155), (.715, 1.21)]),
    # barrel
    'latissimus': (4, 60, [(.25, 1.605), (.08, 1.625), (-.12, 1.605), (-.05, 1.52), (.07, 1.41), (.18, 1.29), (.255, 1.20), (.275, 1.33), (.255, 1.48)]),
    'thoracic serratus': (4, 34, [(.285, 1.20), (.17, 1.205), (.05, 1.18), (-.06, 1.15), (.02, 1.105), (.15, 1.07), (.29, 1.045)]),
    'oblique': (3, 60, [(.0, 1.36), (-.15, 1.43), (-.32, 1.47), (-.375, 1.40), (-.34, 1.28), (-.24, 1.19), (-.10, 1.16), (.02, 1.22)]),
    'loin': (6, 45, [(.13, 1.655), (-.10, 1.655), (-.30, 1.67), (-.40, 1.675), (-.415, 1.625), (-.28, 1.595), (-.08, 1.59), (.10, 1.60)]),
    # quarters
    'tensor fasciae': (9, 48, [(-.415, 1.575), (-.38, 1.47), (-.395, 1.34), (-.435, 1.22), (-.50, 1.19), (-.545, 1.27), (-.535, 1.40), (-.49, 1.51), (-.45, 1.57)]),
    'gluteus medius': (11, 65, [(-.41, 1.635), (-.50, 1.695), (-.63, 1.69), (-.76, 1.63), (-.83, 1.57), (-.77, 1.50), (-.67, 1.465), (-.57, 1.475), (-.49, 1.54)]),
    'gluteus superficial': (5, 46, [(-.515, 1.485), (-.61, 1.46), (-.69, 1.42), (-.72, 1.36), (-.68, 1.30), (-.61, 1.29), (-.56, 1.33), (-.545, 1.41)]),
    'vastus': (9, 48, [(-.45, 1.21), (-.545, 1.26), (-.605, 1.265), (-.63, 1.20), (-.595, 1.12), (-.54, 1.085), (-.495, 1.10), (-.465, 1.15)]),
    'biceps femoris': (9, 60, [(-.785, 1.55), (-.835, 1.485), (-.825, 1.375), (-.775, 1.26), (-.705, 1.15), (-.63, 1.075), (-.585, 1.08), (-.625, 1.17), (-.68, 1.27), (-.735, 1.37), (-.745, 1.47)]),
    'biceps femoris rear': (6.5, 44, [(-.845, 1.515), (-.882, 1.43), (-.873, 1.31), (-.825, 1.19), (-.755, 1.08), (-.69, 1.02), (-.655, 1.045), (-.725, 1.145), (-.795, 1.26), (-.838, 1.37), (-.842, 1.46)]),
    'semitendinosus': (8, 42, [(-.885, 1.535), (-.93, 1.45), (-.935, 1.33), (-.905, 1.20), (-.86, 1.085), (-.82, 1.005), (-.77, .985), (-.735, 1.02), (-.775, 1.085), (-.835, 1.185), (-.883, 1.305), (-.895, 1.42)]),
    'semimembranosus': (4, 30, [(-.945, 1.46), (-.965, 1.37), (-.96, 1.25), (-.925, 1.13), (-.885, 1.04), (-.88, 1.09), (-.92, 1.20), (-.948, 1.32)]),
    # gaskin
    'long extensor': (9, 30, [(-.565, 1.055), (-.615, 1.025), (-.685, .935), (-.755, .83), (-.815, .735), (-.79, .715), (-.725, .775), (-.655, .865), (-.595, .955), (-.55, 1.02)]),
    'lateral extensor': (7, 22, [(-.65, 1.02), (-.705, .985), (-.765, .895), (-.815, .80), (-.85, .72), (-.825, .725), (-.77, .81), (-.71, .895), (-.655, .965)]),
    'gastrocnemius': (9, 28, [(-.735, 1.02), (-.795, 1.0), (-.82, .945), (-.835, .89), (-.815, .865), (-.77, .915), (-.73, .97)]),
    # forearm
    'radial extensor': (7.5, 32, [(.585, 1.03), (.57, .94), (.55, .83), (.525, .72), (.505, .655), (.485, .665), (.505, .77), (.525, .88), (.53, .98), (.55, 1.035)]),
    'digital extensor': (4.5, 20, [(.525, 1.025), (.518, .93), (.50, .82), (.483, .71), (.475, .65), (.463, .65), (.468, .74), (.478, .84), (.488, .94), (.492, 1.02)]),
    'ulnaris': (5, 26, [(.485, 1.02), (.477, .93), (.462, .82), (.448, .71), (.435, .64), (.415, .63), (.418, .72), (.427, .83), (.433, .94), (.437, 1.02)]),
    'flexor': (4.5, 20, [(.43, 1.03), (.424, .93), (.417, .82), (.41, .71), (.40, .66), (.39, .72), (.388, .84), (.388, .95), (.398, 1.03)]),
    # head
    'masseter': (4, 40, [(1.05, 2.0), (1.13, 1.985), (1.195, 1.955), (1.245, 1.895), (1.235, 1.83), (1.185, 1.775), (1.12, 1.765), (1.05, 1.81), (1.015, 1.89), (1.02, 1.955)]),
    'buccinator': (2.5, 24, [(1.262, 1.83), (1.225, 1.775), (1.245, 1.725), (1.305, 1.685), (1.345, 1.69), (1.345, 1.735), (1.305, 1.79)]),
    'nasal levator': (2.5, 16, [(1.255, 1.955), (1.30, 1.905), (1.345, 1.835), (1.385, 1.765), (1.37, 1.745), (1.325, 1.80), (1.28, 1.865), (1.245, 1.92)]),
}
# lines: (height in mm, half width in mm, points). Negative lines are furrows.
SIDE_LINES = {
    'scapula spine': (1.4, 20, [(.36, 1.675), (.44, 1.60), (.53, 1.485), (.61, 1.37), (.665, 1.295)]),
    'jugular furrow': (-5.0, 13, [(.975, 1.86), (.925, 1.745), (.86, 1.615), (.80, 1.505), (.75, 1.395), (.728, 1.29)]),
    'elbow furrow': (-3.0, 18, [(.325, 1.02), (.318, 1.10), (.298, 1.20), (.28, 1.32)]),
    'flank furrow': (-5.0, 16, [(-.385, 1.50), (-.365, 1.38), (-.375, 1.26), (-.40, 1.19)]),
    'gaskin hollow': (-5.0, 20, [(-.815, .90), (-.862, .815), (-.905, .735), (-.915, .69)]),
    'achilles': (4.0, 8, [(-.825, .945), (-.865, .855), (-.915, .765), (-.948, .705)]),
    'hock bone': (4.0, 13, [(-.950, .70), (-.944, .655), (-.935, .605)]),
    'hock joint': (3.0, 16, [(-.845, .672), (-.853, .635)]),
    'hock front': (-2.5, 9, [(-.80, .71), (-.835, .64), (-.853, .575)]),
    'hind extensor': (1.0, 9, [(-.865, .56), (-.872, .42), (-.876, .30), (-.872, .235)]),
    'hind cannon furrow': (-1.5, 10, [(-.910, .575), (-.913, .45), (-.915, .33), (-.918, .27)]),
    'hind flexor furrow': (-0.8, 7, [(-.930, .55), (-.932, .44), (-.934, .33), (-.932, .27)]),
    'hind flexor': (1.5, 9, [(-.944, .57), (-.946, .44), (-.948, .32), (-.95, .25)]),
    'hind sesamoid': (3.0, 12, [(-.948, .222), (-.945, .20)]),
    'knee top': (2.6, 14, [(.505, .615), (.475, .62)]),
    'knee joint': (-2.6, 7, [(.515, .583), (.465, .580), (.43, .59)]),
    'knee lower': (2.6, 14, [(.505, .55), (.465, .548)]),
    'knee foot': (-2.0, 7, [(.508, .515), (.46, .51)]),
    'pisiform': (4.0, 12, [(.413, .592), (.412, .565)]),
    'fore extensor': (1.0, 9, [(.492, .50), (.488, .38), (.488, .28), (.492, .235)]),
    'cannon furrow': (-1.5, 10, [(.453, .51), (.449, .40), (.446, .30), (.445, .26)]),
    'flexor furrow': (-0.8, 7, [(.434, .49), (.430, .39), (.427, .30), (.426, .26)]),
    'fore flexor': (1.5, 9, [(.421, .52), (.418, .40), (.415, .30), (.412, .25)]),
    'sesamoid': (3.0, 12, [(.418, .222), (.422, .20)]),
    'facial crest': (3.2, 7, [(1.215, 1.915), (1.255, 1.875), (1.295, 1.825)]),
    'cheek arch': (3.0, 8, [(1.205, 2.015), (1.165, 2.035), (1.12, 2.06)]),
    'eye hollow': (-4.0, 13, [(1.20, 2.055), (1.18, 2.065)]),
    'jaw edge': (2.4, 9, [(1.005, 1.90), (1.02, 1.83), (1.07, 1.785), (1.14, 1.755), (1.195, 1.755)]),
    'cheek furrow': (-2.4, 8, [(1.235, 1.905), (1.235, 1.84), (1.20, 1.785)]),
    'bridge': (2.0, 7, [(1.275, 1.975), (1.325, 1.885), (1.375, 1.80)]),
    'throat crease': (-2.0, 10, [(1.005, 2.0), (.995, 1.93), (.99, 1.865)]),
    'throat crease 2': (-1.2, 9, [(.965, 1.97), (.955, 1.89), (.945, 1.80)]),
}
VEINS = [
    (1.1, 4.6, [(.335, 1.135), (.25, 1.115), (.16, 1.125), (.06, 1.115), (-.05, 1.135), (-.16, 1.15), (-.25, 1.20)]),
    (.7, 3.6, [(.10, 1.118), (.04, 1.155), (-.05, 1.185), (-.12, 1.225)]),
    (.6, 3.4, [(-.06, 1.138), (-.13, 1.115), (-.20, 1.125)]),
    (1.2, 3.0, [(.60, 1.095), (.585, 1.03), (.565, .95), (.53, .86), (.512, .75), (.50, .67)]),
    (.9, 2.4, [(.50, 1.165), (.475, 1.10), (.45, 1.04), (.455, .96)]),
    (.8, 2.2, [(.52, 1.25), (.50, 1.19), (.515, 1.13), (.50, 1.09)]),
    (1.1, 2.6, [(-.60, .985), (-.655, .90), (-.735, .80), (-.80, .71), (-.835, .655)]),
    (.8, 2.2, [(-.56, 1.20), (-.585, 1.12), (-.62, 1.06), (-.665, 1.0)]),
    (1.2, 2.6, [(1.262, 1.905), (1.25, 1.855), (1.225, 1.805), (1.19, 1.765), (1.165, 1.735)]),
    (.9, 2.0, [(1.252, 1.86), (1.29, 1.815), (1.33, 1.765), (1.36, 1.72)]),
    (.8, 1.9, [(1.29, 1.815), (1.30, 1.765), (1.29, 1.72)]),
    (.7, 1.8, [(1.235, 1.955), (1.262, 1.93), (1.29, 1.895), (1.315, 1.85)]),
    (.8, 2.0, [(1.20, 1.93), (1.15, 1.915), (1.10, 1.925), (1.06, 1.955)]),
    (1.4, 4.2, [(.985, 1.845), (.93, 1.735), (.865, 1.605), (.80, 1.49), (.752, 1.38)]),
    (.8, 2.2, [(-.44, 1.24), (-.39, 1.20), (-.32, 1.21), (-.26, 1.235)]),
    (.8, 2.2, [(.475, .47), (.462, .40), (.458, .32), (.46, .25)]),
    (.8, 2.2, [(-.905, .52), (-.902, .42), (-.905, .32), (-.90, .25)]),
]
# front of the chest: right half is mirrored from the left
FRONT = {
    'pectoral': (15, 60, [(.012, 1.315), (.07, 1.33), (.145, 1.30), (.205, 1.235), (.225, 1.15), (.205, 1.07), (.155, 1.03), (.09, 1.035), (.035, 1.075), (.012, 1.15)]),
    'arm head': (7, 45, [(.05, 1.50), (.12, 1.47), (.20, 1.40), (.255, 1.31), (.265, 1.24), (.225, 1.255), (.16, 1.325), (.085, 1.365), (.03, 1.39)]),
    'lower pectoral': (7, 32, [(.018, 1.06), (.07, 1.02), (.13, 1.01), (.17, .97), (.12, .945), (.055, .965), (.015, 1.01)]),
}
FRONT_LINES = {
    'breast furrow': (-6.0, 19, [(0, 1.34), (0, 1.22), (0, 1.10), (0, 1.0)]),
    'arm furrow': (-3.0, 16, [(.235, 1.265), (.24, 1.16), (.215, 1.06), (.165, 1.0)]),
}


def _pillow(shape, pts, rise, width, sub=2):
    big = np.zeros((shape[0] * sub, shape[1] * sub), np.uint8)
    cv2.fillPoly(big, [np.round(pts * sub).astype(np.int32)], 255)
    d = cv2.distanceTransform(big, cv2.DIST_L2, 5) / sub / S * 1000
    s = np.clip(d / width, 0, 1); h = rise * s * (2 - s)
    return cv2.resize(h.astype(np.float32), (shape[1], shape[0]), interpolation=cv2.INTER_AREA)


def _line(shape, pts, height, width, taper=True):
    """A soft raised or sunken cord that thins towards its ends."""
    out = np.zeros(shape, np.float32); p = np.asarray(pts, float); n = len(p)
    r = int(np.ceil(width / 1000 * S * 3)) + 2; yy, xx = np.mgrid[-r:r + 1, -r:r + 1]
    for i, (x, y) in enumerate(p):
        t = i / max(1, n - 1); k = min(1, t / .14, (1 - t) / .22) if taper else 1; k = max(0, k); w = width * (.55 + .45 * k) / 1000 * S
        ix, iy = int(round(x)), int(round(y))
        if not (r <= ix < shape[1] - r and r <= iy < shape[0] - r): continue
        g = k * np.exp(-((xx + ix - x) ** 2 + (yy + iy - y) ** 2) / (w * w))
        v = out[iy - r:iy + r + 1, ix - r:ix + r + 1]; np.maximum(v, g, out=v)
    return out * height


def dense(p, step):
    d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; t = np.arange(0, d[-1], step)
    return np.stack([np.interp(t, d, p[:, 0]), np.interp(t, d, p[:, 1])], 1)


def to_side(p): p = np.asarray(p, float); return np.stack([(p[:, 0] - Z0) * S, (Y1 - p[:, 1]) * S], 1)
def to_front(p): p = np.asarray(p, float); return np.stack([(p[:, 0] + FX) * S, (FY1 - p[:, 1]) * S], 1)


def _fibres(shape, seed, angle, long_mm, wide_mm):
    """Noise drawn out along one direction, for the grain within a muscle."""
    r = np.random.default_rng(seed).standard_normal(shape).astype(np.float32); L = int(long_mm / 1000 * S) | 1
    k = np.zeros((L, L), np.float32); c = L // 2; a = np.radians(angle)
    cv2.line(k, (int(round(c - c * np.cos(a))), int(round(c + c * np.sin(a)))), (int(round(c + c * np.cos(a))), int(round(c - c * np.sin(a)))), 1.0, 1, cv2.LINE_AA)
    r = cv2.GaussianBlur(cv2.filter2D(r, -1, k / k.sum()), (0, 0), wide_mm / 1000 * S); r -= r.mean()
    return r / r.std()


FIBRE = {'triceps long': 118, 'triceps lateral': 125, 'biceps femoris': 62, 'biceps femoris rear': 66, 'semitendinosus': 78, 'gluteus medius': 20,
         'brachiocephalic': 58, 'serratus neck': 55, 'splenius': 35, 'latissimus': 140, 'tensor fasciae': 80, 'supraspinatus': 135, 'infraspinatus': 135,
         'pectoral': 60, 'radial extensor': 82, 'long extensor': 52, 'vastus': 60, 'deltoid': 128, 'biceps': 110}


# Muscles that lie side by side under one skin: they share a broad swell and part only faintly.
BUNDLES = [(('supraspinatus', 'infraspinatus', 'deltoid'), 9.5, 92, 1.9),
           (('triceps long', 'triceps lateral'), 11.0, 86, 2.4),
           (('loin', 'gluteus medius', 'gluteus superficial', 'tensor fasciae'), 9.5, 95, 2.4),
           (('biceps femoris', 'biceps femoris rear', 'semitendinosus', 'semimembranosus'), 11.0, 105, 2.6),
           (('radial extensor', 'digital extensor', 'ulnaris', 'flexor'), 8.0, 52, 1.6)]


def _bundle(shape, names, rise, width):
    m = np.zeros(shape, np.uint8)
    for n in names: cv2.fillPoly(m, [np.round(to_side(curve(SIDE[n][2], True))).astype(np.int32)], 255)
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (61, 61)); m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, k); d = cv2.distanceTransform(m, cv2.DIST_L2, 5) / S * 1000
    s = np.clip(d / width, 0, 1); return cv2.GaussianBlur((rise * s * (2 - s)).astype(np.float32), (0, 0), .010 * S)


def paint(tone=1.0, dry=1.0, veins=1.0, ribs=1.0, joints=1.0, breast=1.0, soft=None):
    """Height in millimetres on the side and front canvases.
    tone: how much the muscles stand out; dry: how sharply they part; veins; ribs;
    breast: how far the two breast muscles stand out in front;
    soft: single muscles or furrows by name, 1 as drawn, 0 gone."""
    soft = soft or {}
    side, front = np.zeros((H, W), np.float32), np.zeros((FH, FW), np.float32)
    grain_s, grain_f = np.zeros_like(side), np.zeros_like(front)
    share = {n: (keep, rise) for names, rise, _, keep in BUNDLES for n in names}; swell = np.zeros_like(side); part = np.zeros_like(side)
    for names, rise, width, _ in BUNDLES: swell = np.maximum(swell, _bundle(side.shape, names, rise, width))
    for i, (name, (rise, width, pts)) in enumerate(SIDE.items()):
        m = _pillow(side.shape, to_side(curve(pts, True)), rise * soft.get(name, 1), width)
        if name in share: part = np.maximum(part, m / rise * share[name][0]); m = m * 0
        side = np.maximum(side, m)
        if name in FIBRE:
            k = np.clip(m / max(rise, 1e-3), 0, 1); grain_s = np.where(k > .02, np.maximum(-9, _fibres(side.shape, 11 + i, FIBRE[name], 95, 3.2) * k), grain_s) if grain_s.any() else _fibres(side.shape, 11 + i, FIBRE[name], 95, 3.2) * k
    side = np.maximum(side, swell + cv2.GaussianBlur(part, (0, 0), .008 * S))
    side = cv2.GaussianBlur(side, (0, 0), (14.0 - 5.0 * dry) / 1000 * S) * tone + cv2.GaussianBlur(grain_s, (0, 0), 1.2) * .07 * dry
    lines = np.zeros_like(side)
    for name, (h, w, pts) in SIDE_LINES.items():
        k = joints if any(q in name for q in ('knee', 'hock', 'cannon', 'flexor', 'extensor', 'sesamoid', 'pisiform', 'achilles')) else dry
        lines += _line(side.shape, dense(to_side(curve(pts, False)), 1.5), h * k * soft.get(name, 1), w)
    side += lines
    if ribs:
        z = np.linspace(Z0, Z1, W, endpoint=False)[None, :]; y = np.linspace(Y1, Y0, H, endpoint=False)[:, None]
        phase = (z + .34 * (1.55 - y) - .9 * np.maximum(0, 1.25 - y) ** 2) / .062
        area = np.exp(-((z + .02) / .22) ** 4 - ((y - 1.33) / .19) ** 4)
        side += ribs * 1.0 * area * np.sin(phase * 2 * np.pi)
    vein = np.zeros_like(side)
    for h, w, pts in VEINS:
        p = dense(to_side(curve(pts, False)), 1.0); n = len(p); t = np.linspace(0, 1, n); rng = np.random.default_rng(int(abs(pts[0][0]) * 1e4))
        wander = sum(np.sin(t * f * 2 * np.pi + rng.uniform(0, 6)) / f for f in (2, 3, 5, 8)) * 3.0; d = np.gradient(p, axis=0); d /= np.maximum(np.linalg.norm(d, axis=1, keepdims=True), 1e-6)
        vein = np.maximum(vein, _line(side.shape, p + np.stack([-d[:, 1], d[:, 0]], 1) * (wander * np.sin(np.pi * t))[:, None], h, w))
    side += vein * veins
    for i, (name, (rise, width, pts)) in enumerate(FRONT.items()):
        for s in (1, -1): front = np.maximum(front, _pillow(front.shape, to_front(curve(np.asarray(pts) * [s, 1], True)), rise * (breast if 'pectoral' in name else 1), width))
    front = cv2.GaussianBlur(front, (0, 0), (15 - 5.0 * dry + 12 * (1 - breast)) / 1000 * S) * tone
    for name, (h, w, pts) in FRONT_LINES.items():
        for s in ((1, -1) if name != 'breast furrow' else (1,)): front += _line(front.shape, dense(to_front(curve(np.asarray(pts) * [s, 1], False)), 1.5), h * dry * breast, w * (2 - breast))
    return side, front


def sample(canvas, px, py, how=cv2.INTER_CUBIC):
    """Read a picture at any number of points (OpenCV only takes them as a tidy rectangle)."""
    n = len(px); w = 4096; k = -n % w; grid = lambda v: np.pad(v.astype(np.float32), (0, k), 'edge').reshape(-1, w)
    out = cv2.remap(canvas, grid(px), grid(py), how, borderMode=cv2.BORDER_REPLICATE); return out.reshape(-1, *canvas.shape[2:])[:n]
