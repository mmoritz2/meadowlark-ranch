"""The coat of every breed, painted on the standing horse from the shape alone (proud_coat.py has the tools). A coat is a row in
COATS: colours in linear light and which of the markings he has. Places are those of the horse all breeds are made from
(knee .47 m, hock .56 m, withers 1.53 m), so a marking sits on the same spot of every body."""
import numpy as np, cv2
from proud_coat import fields, grains, spread, noise
from hair import unit, ease
from pack import webp
from paint import texels
import proud_shape as ps

BLACK, WHITE = (.0125, .0112, .0106), (.60, .575, .53)
SKIN, PINK, HORN, PALEHORN = (.030, .026, .025), (.42, .235, .19), (.045, .038, .033), (.30, .235, .16)
# back = darker over the topline, belly = lighter below; pale = how much of `mealy` lies under the belly; points = strength of black legs and how high (m); mealy = pale nose and flanks
BASE = dict(back=.22, belly=.16, light=None, points=0., high=.62, pointcol=BLACK, mealy=0., pale=.6, dapple=0., net=None, size=.060, tight=0., steel=0., tobiano=None, curls=0., tiger=0., zebra=0., shag=0., even=0., frost=WHITE, sooty=0., grain=.50, face=None, socks=(0, 0, 0, 0), patches=None, spots=None, stripe=0., cross=0., bars=0., mask=0., bed=None, skin=SKIN, horn=HORN, roan=0., ragged=.012, seed=3)
COATS = {
 'bay-sporthorse': dict(coat=(.118, .051, .0245), points=1., face=('star',), socks=(0, 0, .20, 0)),
 'bay': dict(coat=(.172, .083, .036), points=1., high=.58, sooty=.25, face=('star',), mealy=.2),
 'chestnut': dict(roan=.10, coat=(.205, .078, .031), light=(.36, .175, .080), dapple=.22, belly=.24, mealy=.55, sooty=.12, bed=(.26, .125, .055), face=None),
 'palomino': dict(coat=(.485, .285, .112), sooty=.30, dapple=.25, net=(.30, .165, .065), belly=.25, mealy=.3, bed=(.60, .52, .38), face=('star',)),
 'haflinger': dict(coat=(.300, .132, .048), light=(.44, .235, .100), dapple=.30, belly=.26, mealy=.45, bed=(.62, .55, .43), face=('blaze', .9)),
 'grey': dict(coat=(.440, .440, .435), net=(.118, .122, .132), dapple=.96, size=.060, points=.75, high=.95, pointcol=(.060, .063, .070), mask=.25, bed=(.10, .104, .115), back=0., belly=0., mealy=0.),
 'pinto': dict(coat=(.150, .066, .030), points=.6, patches=dict(size=.52, cover=.50), socks=(.46, .46, .52, .52), face=('blaze', 1.1), seed=6),
 'appaloosa': dict(coat=(.142, .070, .034), points=.7, spots='blanket', roan=.25, face=('star',), seed=5),
 'sunset': dict(coat=(.215, .086, .037), light=(.33, .155, .070), dapple=.22, belly=.2, bed=(.52, .41, .235), face=('blaze', .7), socks=(0, .21, .24, .22)),
 'iceland': dict(coat=(.062, .031, .0185), light=(.108, .060, .037), dapple=.60, size=.058, bed=(.45, .38, .27), mealy=.2),
 'welsh': dict(coat=(.235, .102, .040), light=(.36, .185, .085), dapple=.42, size=.058, belly=.22, mealy=.35, bed=(.60, .52, .38), face=('blaze', .9), socks=(.22, .20, .24, .24)),
 'stock': dict(roan=.26, coat=(.200, .092, .040), sooty=.3, points=.35, face=('blaze', .55), socks=(0, 0, .22, 0), bed=(.060, .030, .018)),
 'fjord': dict(coat=(.405, .278, .150), belly=.34, light=(.60, .485, .33), points=.62, high=.50, pointcol=(.075, .055, .040), stripe=1., bars=.9, mealy=.5, bed=(.05, .040, .032), back=.16, sooty=.10),
 'morgan': dict(coat=(.060, .0290, .0165), points=.9, high=.55, back=.3, mealy=.3, light=(.115, .054, .027)),
 'thoro': dict(coat=(.125, .050, .0225), points=1., high=.55, face=('blaze', .5), socks=(0, 0, 0, .23), dapple=.12),
 'knab': dict(coat=(.055, .036, .026), spots='leopard', skin=(.10, .070, .060), seed=9),
 'vanner': dict(coat=(.0200, .0150, .0125), tobiano=((0, .66, 1.12, .19, .27), (1, -.22, 1.20, .34, .26), (-1, -.40, 1.16, .30, .30), (-1, .16, 1.20, .15, .16), (1, .92, 1.52, .10, .22), (0, .98, 1.72, .12, .20), (0, -.62, 1.40, .10, .10)), socks=(.70, .74, .92, .92), ragged=.03, face=('blaze', 1.2), bed=(.60, .56, .49), back=0., belly=.1, seed=4),
 'marwari': dict(coat=(.150, .064, .029), points=.5, patches=dict(size=.44, cover=.38), face=('blaze', 1.), socks=(.40, .24, .46, .30), seed=11),
 'lipiz': dict(coat=(.560, .545, .515), net=(.36, .355, .35), dapple=.10, back=0., belly=.0, mealy=0., bed=(.60, .585, .55), points=.12, high=.7, pointcol=(.30, .295, .29)),
 'percheron': dict(coat=(.470, .473, .480), net=(.060, .063, .071), dapple=.84, size=.050, tight=.8, steel=.80, points=.88, high=.98, pointcol=(.036, .038, .044), mask=.45, bed=(.055, .057, .063), back=0., belly=.10),
 'shire': dict(coat=(.0125, .0112, .0108), socks=(.47, .50, .66, .62), ragged=.030, face=('blaze', 1.15), back=0., belly=.3, light=(.022, .0175, .0150)),
 'clyde': dict(coat=(.112, .044, .0185), light=(.21, .092, .042), points=.55, high=.74, socks=(.52, .60, .82, .70), ragged=.050, face=('blaze', 1.5), dapple=.20, sooty=.30, belly=.26, roan=.05, seed=8),
 'connemara': dict(coat=(.420, .423, .432), net=(.055, .058, .067), dapple=.78, size=.045, tight=.8, steel=.62, points=.85, high=1.0, pointcol=(.026, .028, .034), mask=.5, bed=(.030, .031, .036), back=.06, belly=.12, seed=13),
 'suffolk': dict(coat=(.190, .070, .027), light=(.31, .140, .060), dapple=.20, belly=.22, mealy=.2, bed=(.26, .125, .055), face=('star',), seed=14),
 'rockymtn': dict(coat=(.056, .0275, .0165), light=(.128, .070, .042), dapple=.65, size=.066, bed=(.50, .42, .30), mealy=.2, seed=15),
 'hanover': dict(coat=(.158, .066, .030), light=(.27, .125, .060), belly=.2, bed=(.110, .048, .022), face=('blaze', .75), socks=(0, 0, .24, .28), seed=16),
 'camargue': dict(coat=(.525, .510, .480), net=(.31, .305, .30), dapple=.22, size=.070, back=0., belly=0., bed=(.56, .54, .50), points=.22, high=.6, pointcol=(.24, .235, .23), seed=17),
 'lusitano': dict(coat=(.104, .047, .0245), points=1., high=.66, dapple=.30, size=.066, sooty=.25, mealy=.15, seed=18),
 'dutchwarmblood': dict(coat=(.080, .0365, .0205), light=(.150, .072, .037), points=1., high=.64, dapple=.15, mealy=.3, face=('blaze', .45), socks=(0, 0, 0, .24), seed=19),
 'tennesseewalker': dict(coat=(.088, .046, .0275), light=(.180, .105, .065), dapple=.35, belly=.22, bed=(.52, .44, .32), face=('blaze', .6), socks=(0, .20, .22, 0), seed=20),
 'dales': dict(coat=(.0150, .0138, .0135), light=(.028, .0235, .0215), belly=.3, back=0., face=('star',), seed=21),
 'belgian': dict(coat=(.262, .108, .039), light=(.42, .205, .088), dapple=.28, belly=.26, mealy=.5, bed=(.60, .53, .41), face=('blaze', 1.2), socks=(.24, .22, .32, .30), ragged=.02, seed=22),
 'highland': dict(coat=(.176, .150, .118), light=(.330, .288, .232), belly=.22, points=.95, high=.58, pointcol=(.040, .036, .034), stripe=1., bars=.75, mealy=.4, mask=.22, dapple=.22, size=.062, bed=(.050, .046, .044), back=.12, sooty=.12, seed=24),
 'exmoor': dict(coat=(.084, .045, .0255), light=(.40, .285, .175), belly=.10, points=.85, high=.60, mealy=1., pale=.24, back=.30, sooty=.28, seed=25),
 'blackforest': dict(coat=(.060, .0275, .0160), light=(.105, .050, .029), dapple=.30, size=.064, belly=.20, mealy=.15, bed=(.56, .48, .345), face=('blaze', .62), seed=26),
 'noriker': dict(coat=(.0190, .0155, .0145), spots='leopard', skin=(.075, .058, .052), seed=33),
 'przewalski': dict(coat=(.236, .134, .068), light=(.54, .43, .30), belly=.17, points=.92, high=.58, pointcol=(.034, .026, .022), stripe=1., bars=.7, mealy=1., pale=.30, back=.14, bed=(.030, .024, .021), seed=28),
 'curly': dict(coat=(.158, .070, .034), light=(.31, .160, .084), belly=.26, mealy=.35, bed=(.34, .185, .090), curls=1., face=('star',), seed=34),
 'americancream': dict(coat=(.545, .350, .180), light=(.64, .475, .295), dapple=.34, belly=.26, bed=(.66, .60, .49), skin=(.36, .205, .155), face=('blaze', .8), socks=(.20, 0, .26, .24), seed=35),
 'ardennes': dict(coat=(.150, .064, .030), points=1., high=.80, roan=.25, even=.5, mask=.28, sooty=.15, dapple=.14, bed=BLACK, back=.05, seed=36),
 'nokota': dict(coat=(.0200, .0205, .0245), points=1., high=.72, roan=.46, even=.72, frost=(.47, .515, .60), mask=.95, bed=BLACK, back=0., belly=.05, seed=38),
 'chincoteague': dict(coat=(.420, .225, .082), light=(.55, .345, .160), dapple=.22, tobiano=((0, .70, 1.10, .22, .30), (1, -.52, 1.26, .27, .30), (-1, -.60, 1.22, .24, .34), (1, .22, 1.04, .20, .18), (1, .02, 1.20, .16, .13), (-1, .12, 1.28, .24, .16), (-1, -.06, 1.08, .17, .16), (1, .80, 1.62, .16, .16), (-1, .92, 1.70, .13, .16)), ragged=.03, socks=(.52, .48, .60, .56), face=('blaze', 1.15), bed=(.62, .55, .42), seed=41),
 'criollo': dict(coat=(.215, .126, .062), light=(.375, .250, .140), belly=.30, points=1., high=.52, pointcol=(.019, .0155, .0145), stripe=1., bars=1.5, mask=.30, mealy=.34, sooty=.34, back=.22, dapple=.10, bed=(.018, .015, .0145), seed=43),
 'yakut': dict(coat=(.300, .272, .232), light=(.480, .450, .400), belly=.24, points=.80, high=.52, pointcol=(.070, .062, .057), stripe=.85, bars=.55, mask=.30, mealy=.55, back=.14, sooty=.10, grain=1.0, bed=(.115, .102, .092), shag=1.9, seed=44),
 'boulonnais': dict(coat=(.560, .562, .568), net=(.120, .138, .182), dapple=.88, size=.084, tight=.92, back=0., belly=0., points=.30, high=.70, pointcol=(.27, .285, .32), mask=.10, bed=(.60, .592, .575), seed=45),
 'caspian': dict(coat=(.262, .103, .034), light=(.415, .195, .072), points=1., high=.50, dapple=.46, size=.058, belly=.28, mealy=.38, sooty=.22, back=.12, bed=(.019, .0155, .0145), face=('star',), seed=47),
 'pasofino': dict(coat=(.352, .176, .066), light=(.485, .282, .124), points=1., high=.62, sooty=.42, dapple=.42, size=.060, belly=.22, mealy=.30, bed=BLACK, face=('star',), seed=46),
 'merens': dict(coat=(.0150,.0128,.0122),light=(.036,.027,.023),points=.6,high=.6,belly=.10,dapple=.10,size=.066,bed=BLACK,seed=121),
 'trakehner': dict(coat=(.080,.0315,.0135),light=(.165,.072,.0300),points=.25,high=.5,dapple=.10,size=.060,belly=.16,mealy=.14,bed=(.052,.0195,.0105),face=('blaze',.65),socks=(.0,.22,.30,.26),seed=122),
 'hucul': dict(coat=(.100,.050,.0250),light=(.200,.115,.0620),belly=.28,points=1.,high=.62,stripe=1.,bars=.9,mealy=.45,back=.10,sooty=.20,bed=BLACK,seed=123),
 'foxtrotter': dict(coat=(.300,.140,.048),light=(.450,.245,.100),belly=.24,points=.0,dapple=.16,size=.062,mealy=.20,bed=(.34,.18,.075),face=('blaze',.85),socks=(.30,.28,.40,.38),seed=124),
 'tersk': dict(coat=(.235,.240,.252),light=(.430,.438,.450),points=.75,high=.62,pointcol=(.075,.076,.082),dapple=.34,size=.056,belly=.14,mask=.30,bed=(.060,.058,.060),seed=125),
 'clevelandbay': dict(coat=(.122,.0490,.0185),light=(.225,.100,.0390),points=1.,high=.70,dapple=.08,size=.066,belly=.18,mealy=.22,bed=BLACK,seed=126),
 'comtois': dict(coat=(.088,.0305,.0125),light=(.190,.080,.032),dapple=.34,size=.068,belly=.22,mealy=.28,sooty=.12,points=.35,high=.62,pointcol=(.050,.0195,.0105),bed=(.60,.50,.345),face=('star',),seed=131),
 'frederiksborg': dict(coat=(.235,.078,.0245),light=(.375,.165,.062),dapple=.16,size=.062,belly=.24,mealy=.24,bed=(.62,.52,.36),face=('blaze',.95),socks=(.24,.20,.34,.32),seed=132),
 'mangalarga': dict(coat=(.385,.205,.075),light=(.52,.325,.150),dapple=.10,belly=.2,cap=.12,tobiano=((0,.60,1.10,.22,.28),(1,-.34,1.20,.30,.30),(-1,-.46,1.16,.32,.27),(1,.26,1.26,.17,.20),(-1,.18,1.30,.19,.18),(0,.96,1.66,.24,.28)),ragged=.03,socks=(.66,.62,.74,.72),face=('blaze',1.0),bed=(.62,.575,.50),back=0.,seed=133),
 'irishdraught': dict(coat=(.325,.332,.348),net=(.052,.056,.066),dapple=.84,size=.050,tight=.38,steel=.88,points=.95,high=1.02,pointcol=(.022,.0235,.028),mask=.55,bed=(.034,.036,.042),back=.10,belly=.08,seed=134),
 'newfoundland': dict(coat=(.200,.071,.0300),points=.95,high=.70,pointcol=(.088,.034,.0165),roan=.44,even=.60,frost=(.70,.555,.490),mask=.85,bed=(.100,.040,.019),back=0.,belly=.06,seed=135),
 'mongolian': dict(coat=(.330,.196,.082),light=(.500,.345,.180),belly=.30,points=1.,high=.60,pointcol=(.021,.017,.0155),stripe=1.,bars=.8,mealy=.55,mask=.28,sooty=.10,back=.12,shag=.5,bed=(.0200,.0165,.0150),seed=136),
 'namib': dict(coat=(.205,.100,.044),light=(.345,.205,.108),belly=.30,points=.95,high=.60,pointcol=(.028,.0215,.0185),mealy=.55,sooty=.16,back=.20,dapple=.06,bed=(.030,.0225,.0180),face=('star',),seed=137),
 'donkey': dict(coat=(.118,.106,.094), light=(.50,.465,.405), belly=.22, mealy=1.0, pale=.42, back=.14, cross=1., points=.30, high=.5, pointcol=(.062,.054,.048), stripe=1., bars=.35, bed=(.030,.026,.024), seed=101),
 'mule': dict(coat=(.120,.060,.0330), light=(.47,.36,.24), belly=.10, mealy=.9, pale=.30, back=.20, points=.8, high=.62, bed=(.022,.0175,.0155), seed=102),
 'zebra': dict(coat=(.560,.525,.465), light=(.60,.575,.53), belly=.2, zebra=1., pointcol=(.0150,.0130,.0125), back=.03, bed=(.0150,.0130,.0125), stripe=.9, skin=(.022,.019,.018), seed=103),
 'poitou': dict(coat=(.046,.0245,.0150), light=(.42,.37,.31), belly=.10, mealy=1.0, pale=.34, back=.14, shag=2.6, grain=1.1, bed=(.030,.017,.0115), seed=104),
 'nezperce': dict(coat=(.415,.235,.085), light=(.58,.38,.17), belly=.2, spots='blanket', mealy=.2, bed=(.44,.33,.18), points=.0, face=('blaze',.5), socks=(.20,0,.24,.22), seed=105),
 'sorraia': dict(coat=(.150,.141,.131), light=(.300,.285,.262), belly=.16, points=1., high=.66, pointcol=(.0170,.0150,.0145), stripe=1., bars=1., mask=.62, mealy=.15, back=.10, bed=(.0170,.0150,.0145), seed=106),
 'zorse': dict(coat=(.365, .205, .098), light=(.56, .415, .270), belly=.34, mealy=.10, tiger=1., pointcol=(.0310, .0172, .0084), stripe=1., back=.10, bed=(.031, .0172, .0084), skin=(.036, .0205, .0100), horn=(.052, .0294, .0142), seed=47),
 # `cap`: a white head that keeps its colour over ears and poll, and round the eyes; `dipped`: white from below, as if he had walked through milk up to that height (m).
 'spanishmustang': dict(coat=(.128, .050, .0225), light=(.24, .105, .046), sooty=.20, dapple=.15, cap=.135, tobiano=((0, .62, 1.06, .17, .23), (1, -.70, 1.26, .17, .19), (-1, -.80, 1.36, .12, .14), (1, -.24, 1.00, .15, .10), (-1, -.26, 1.02, .19, .13), (-1, .20, 1.30, .055, .045), (1, .12, 1.34, .040, .035), (0, .90, 1.74, .20, .11)), ragged=.03, socks=(.9, .9, .9, .9), bed=(.62, .58, .50), back=0., belly=.1, seed=57),
 'breton': dict(coat=(.235, .088, .034), light=(.36, .165, .075), points=.75, high=.70, pointcol=(.190, .066, .027), roan=.50, even=.62, frost=(.66, .545, .47), mask=.45, dapple=.16, size=.070, bed=(.60, .515, .39), face=('blaze', .85), socks=(.24, .22, .30, .28), ragged=.03, back=.04, belly=.10, seed=53),
 'brumby': dict(coat=(.0290, .0185, .0140), light=(.170, .072, .029), dapple=.40, size=.064, belly=.30, mealy=.55, pale=.75, back=-.55, sooty=.0, points=1., high=.62, bed=(.024, .0165, .0130), socks=(0, 0, 0, .20), seed=54),
 'finnhorse': dict(coat=(.262, .110, .041), light=(.40, .200, .088), dapple=.34, size=.068, belly=.1, sooty=.10, dipped=.985, socks=(.9, .9, .9, .9), face=('blaze', 2.3), bed=(.64, .555, .42), seed=55),
 'orlov': dict(coat=(.470, .486, .505), net=(.078, .092, .120), dapple=1., size=.064, tight=.55, points=.92, high=.86, pointcol=(.036, .041, .052), mask=.28, back=.05, belly=0., mealy=0., bed=(.60, .605, .61), seed=58),
 'karabakh': dict(coat=(.385, .205, .066), light=(.590, .385, .170), dapple=.20, size=.066, belly=.40, mealy=.40, sooty=.30, back=.24, points=.60, high=.52, pointcol=(.090, .044, .021), bed=(.050, .025, .014), face=('star',), socks=(0, 0, .22, 0), seed=59),
 'murgese': dict(coat=(.0175, .0185, .0225), points=1., high=.86, roan=.52, even=.86, frost=(.42, .475, .575), mask=1., bed=BLACK, dapple=.18, size=.070, back=0., belly=.06, seed=66),
 'welshcob': dict(coat=(.064, .0270, .0150), light=(.128, .058, .030), dapple=.48, size=.066, belly=.20, mealy=.16, bed=(.62, .54, .41), face=('blaze', .95), socks=(.44, .40, .52, .50), ragged=.03, seed=67),
 'gotland': dict(coat=(.138, .105, .076), light=(.330, .262, .188), belly=.34, dapple=.16, size=.060, points=1., high=.56, pointcol=(.030, .026, .024), stripe=1., bars=.75, mask=.26, mealy=.80, pale=.34, back=.12, sooty=.10, bed=(.028, .0245, .0230), seed=68),
 'kladruber': dict(coat=(.585, .575, .550), net=(.40, .397, .395), dapple=.12, size=.070, back=0., belly=0., mealy=0., points=.10, high=.62, pointcol=(.34, .335, .33), mask=.05, bed=(.64, .63, .60), seed=69),
 'hackney': dict(coat=(.0420, .0195, .0128), light=(.110, .0480, .0245), points=.9, high=.70, dapple=.26, size=.064, belly=.18, mealy=.22, bed=(.020, .0160, .0148), face=('blaze', .8), socks=(.40, .43, .52, .50), ragged=.02, seed=70),
 'warlander': dict(coat=(.285, .295, .318), net=(.0270, .0285, .0340), dapple=.92, size=.050, tight=.80, steel=.66, points=1., high=1.06, pointcol=(.0125, .0125, .0145), mask=.85, bed=BLACK, back=.10, belly=.08, seed=71),
 'pintabian': dict(coat=(.0170, .0148, .0142), light=(.034, .0270, .0235), belly=.12, tobiano=((0, .74, 1.14, .24, .30), (1, -.48, 1.22, .30, .32), (-1, -.36, 1.18, .36, .27), (1, .20, 1.30, .18, .20), (-1, .30, 1.36, .15, .17), (0, .98, 1.70, .30, .34)), ragged=.03, socks=(.62, .58, .70, .66), face=('blaze', .8), bed=BLACK, back=0., seed=72),
 'drumhorse': dict(coat=(.150, .058, .0245), light=(.245, .110, .050), dapple=.30, size=.070, points=.5, high=.66, tobiano=((0, .66, 1.10, .25, .32), (1, -.30, 1.18, .40, .30), (-1, -.52, 1.20, .30, .34), (-1, .14, 1.12, .18, .22), (0, .98, 1.66, .28, .32)), ragged=.04, socks=(.74, .78, .94, .90), face=('blaze', 1.35), bed=(.60, .55, .46), back=.06, belly=.16, seed=73),
 'saddlebred': dict(coat=(.430, .222, .068), light=(.590, .385, .165), dapple=.62, size=.066, belly=.26, mealy=.22, sooty=.20, back=.14, bed=(.66, .59, .46), face=('blaze', .75), socks=(.40, .43, .50, .48), ragged=.025, seed=74),
 'poa': dict(coat=(.185, .066, .0255), spots='leopard', skin=(.20, .125, .10), seed=76),
 'konik': dict(coat=(.196, .186, .172), light=(.365, .350, .325), belly=.30, points=1., high=.60, pointcol=(.0230, .0215, .0215), stripe=1., bars=1.1, mask=.62, mealy=.20, dapple=.16, size=.064, back=.06, sooty=.06, bed=(.0200, .0185, .0180), seed=77),
 # `bird`: whose colours he has (plumage, below); the numbers before it are the ground they lie on.
 'barnowl': dict(coat=(.470, .300, .138), light=(.640, .575, .470), dapple=.20, size=.056, back=.10, belly=.40, mealy=.30, bed=(.66, .60, .485), skin=(.30, .185, .150), horn=(.20, .155, .110), bird='barnowl', seed=61),
 'kingfisher': dict(coat=(.0125, .058, .098), light=(.022, .135, .190), dapple=.55, size=.052, back=.10, belly=0., points=.92, high=.60, pointcol=(.0080, .0165, .0290), bed=(.0095, .034, .056), bird='kingfisher', seed=62),
 'jaywing': dict(coat=(.262, .160, .116), light=(.400, .275, .215), dapple=.22, size=.060, back=.06, belly=.26, mealy=.30, points=.95, high=.62, pointcol=(.030, .023, .022), bed=(.0165, .0145, .0150), bird='jaywing', seed=63),
 'goldfinch': dict(coat=(.225, .115, .052), light=(.370, .225, .115), dapple=.28, size=.054, back=.16, belly=.0, points=.85, high=.50, pointcol=(.052, .032, .022), bed=(.0170, .0140, .0125), bird='goldfinch', seed=64),
 'swallow': dict(coat=(.0110, .0155, .0350), light=(.022, .035, .085), dapple=.50, size=.062, back=.05, belly=0., points=.6, high=.70, pointcol=(.0085, .0105, .0190), bed=(.0100, .0135, .0290), bird='swallow', seed=65),
 # The five with butterfly wings; what else they wear of their butterfly is in `plumage`.
 'monarch': dict(coat=(.265, .082, .0215), light=(.400, .160, .045), dapple=.34, size=.056, back=.10, belly=.0, points=1., high=.70, pointcol=(.0135, .0105, .0095), bed=(.0150, .0115, .0100), bird='monarch', seed=71),
 'swallowtail': dict(coat=(.520, .385, .175), light=(.640, .535, .320), dapple=.26, size=.056, back=.0, belly=.30, points=1., high=.62, pointcol=(.0135, .0115, .0105), bed=(.0150, .0125, .0110), bird='swallowtail', seed=72),
 'peacockeye': dict(coat=(.125, .0270, .0135), light=(.225, .062, .030), dapple=.30, size=.056, back=.20, belly=.0, points=.94, high=.66, pointcol=(.030, .016, .015), bed=(.030, .012, .013), bird='peacockeye', seed=73),
 'morpho': dict(coat=(.0110, .034, .125), light=(.020, .095, .330), dapple=.62, size=.058, back=.0, belly=0., points=.96, high=.72, pointcol=(.0085, .0095, .0190), bed=(.010, .060, .260), bird='morpho', seed=74),
 'lunamoth': dict(coat=(.575, .620, .490), light=(.680, .690, .610), net=(.450, .530, .370), dapple=.34, size=.060, back=0., belly=.20, points=.80, high=.46, pointcol=(.245, .105, .135), bed=(.62, .72, .50), skin=(.300, .165, .175), horn=(.230, .150, .165), bird='lunamoth', seed=75),
 'camarillo': dict(coat=(.615, .598, .565), light=(.64, .62, .59), back=0., belly=0., mealy=0., skin=(.50, .285, .235), horn=PALEHORN, points=0., bed=(.63, .610, .575), grain=.4, seed=56),
 # The winged foal of the tale, three times on her way to her own colour: mouse grey, dove grey, silver. Dark legs, pale round the nose and below.
 'foal': dict(coat=(.205, .180, .168), light=(.375, .338, .312), belly=.26, mealy=.62, back=.16, points=.72, high=.60, pointcol=(.066, .054, .053), dapple=0., bed=(.120, .102, .094), skin=(.044, .034, .037), grain=.6, seed=5),
 'foal-2': dict(coat=(.262, .239, .224), light=(.440, .404, .374), belly=.24, mealy=.55, back=.14, points=.66, high=.58, pointcol=(.088, .075, .073), dapple=.10, size=.066, net=(.170, .156, .148), bed=(.185, .170, .160), skin=(.050, .040, .043), seed=9),
 'foal-3': dict(coat=(.335, .322, .311), light=(.500, .480, .460), belly=.20, mealy=.45, back=.10, points=.55, high=.60, pointcol=(.150, .134, .130), dapple=.30, size=.070, net=(.255, .243, .234), bed=(.300, .288, .278), skin=(.060, .050, .053), seed=13),
}


COATS['foal-donkey'] = COATS['donkey']; COATS['foal-zebra'] = COATS['zebra']      # the young ones wear the coat of their breed: only their shape and hair are files of their own
# Natural coats that any breed may wear (a foal has those of the parents, a horse from the shop one of his breed's list): no star, no blaze, no sock,
# those are laid over it in the game. All breeds share one layout of the picture. Names: assets/akhal-coats.js.
CREAM, FLAX = (.60, .55, .45), (.56, .47, .32)
NATURAL = {
 'bay': dict(coat=(.150, .069, .030), light=(.27, .145, .070), points=1., high=.60, sooty=.18, dapple=.12, mealy=.25),
 'darkbay': dict(coat=(.066, .0315, .0185), light=(.140, .070, .036), points=1., high=.66, sooty=.35, dapple=.18, mealy=.35),
 'chestnut': dict(coat=(.182, .077, .034), light=(.30, .145, .068), dapple=.28, belly=.2, bed=(.150, .064, .029)),
 'flax': dict(coat=(.205, .092, .040), light=(.33, .170, .080), dapple=.35, belly=.24, mealy=.35, bed=FLAX),
 'liver': dict(coat=(.076, .036, .0215), light=(.145, .075, .045), dapple=.40, size=.064, belly=.2, bed=FLAX),
 'cream': dict(coat=(.555, .465, .325), light=(.60, .54, .42), back=.06, belly=.15, bed=CREAM, skin=(.36, .22, .18)),
 'buckskin': dict(coat=(.420, .270, .118), light=(.56, .41, .22), points=1., high=.58, sooty=.28, dapple=.18, mealy=.35, bed=BLACK),
 'champagne': dict(coat=(.400, .270, .150), light=(.52, .39, .245), dapple=.40, belly=.22, bed=CREAM, skin=(.24, .15, .12), back=.12),
 'blueroan': dict(coat=(.0190, .0180, .0190), points=1., high=.66, roan=.62, mask=.95, bed=BLACK, back=0., belly=.05),
 'redroan': dict(coat=(.165, .068, .030), points=.8, high=.62, pointcol=(.115, .045, .020), roan=.62, mask=.75, bed=(.125, .053, .024), back=0., belly=.05),
 'grulla': dict(coat=(.190, .172, .150), light=(.30, .275, .245), belly=.24, points=1., high=.66, stripe=1., bars=.9, mask=.55, mealy=.15, bed=(.020, .018, .017), back=.05),
 'reddun': dict(coat=(.400, .225, .110), light=(.52, .345, .20), belly=.28, points=.75, high=.58, pointcol=(.170, .070, .032), stripe=1., bars=.9, mask=.25, mealy=.2, bed=(.165, .070, .033), back=.05),
 'leopard': dict(coat=(.045, .027, .019), spots='leopard', skin=(.12, .085, .072), seed=12),
 'fewspot': dict(coat=(.120, .070, .045), spots='few', skin=(.20, .125, .10), seed=15),
 'snowflake': dict(coat=(.052, .032, .0225), light=(.105, .068, .048), points=.7, spots='snow', roan=.10, bed=(.030, .020, .015), seed=17),
 'fleabitten': dict(coat=(.545, .530, .500), net=(.36, .355, .35), dapple=.06, back=0., belly=0., mealy=0., spots='flea', bed=(.56, .54, .50), points=.10, high=.6, pointcol=(.30, .295, .29), seed=19),
 'rosegrey': dict(coat=(.440, .375, .345), net=(.165, .100, .081), dapple=.85, size=.060, points=.7, high=.95, pointcol=(.085, .052, .042), mask=.4, bed=(.17, .125, .11), back=0., belly=0.),
 'pinto-black': dict(coat=(.0160, .0142, .0135), patches=dict(size=.55, cover=.50), socks=(.46, .50, .55, .52), bed=BLACK, back=0., seed=23),
 'pinto-gold': dict(coat=(.440, .255, .100), light=(.55, .37, .18), patches=dict(size=.50, cover=.46), socks=(.46, .46, .55, .52), dapple=.2, bed=CREAM, seed=27),
 'pinto-red': dict(coat=(.182, .077, .034), light=(.30, .145, .068), patches=dict(size=.50, cover=.50), socks=(.50, .46, .52, .58), dapple=.2, bed=(.150, .064, .029), seed=31),
 'pinto-grey': dict(coat=(.235, .245, .265), net=(.055, .058, .068), dapple=.55, size=.062, points=.6, pointcol=(.05, .052, .06), patches=dict(size=.54, cover=.46), socks=(.46, .50, .55, .52), bed=(.07, .072, .08), back=0., seed=37),
}


def rounds(P, skin, size, seed, tight=0.):
    """Dapples as they grow: light rounds lying close together, large on the quarters and the barrel, small on shoulder and neck, each as
    strong as it likes and soft at the edge, with the dark left over between them; `tight` = 1: they touch and only a fine net is left between them. 0 in the middle
    of the strongest, 1 in the net."""
    from scipy.spatial import cKDTree
    wide = lambda q: size * np.interp(q[:, 2], [-.45, .05, .42, .80], [1.06, 1., .80, .62]) * np.interp(q[:, 1], [.80, 1.05], [.80, 1.])
    r = np.random.default_rng(seed); C = skin[r.permutation(len(skin))] + r.normal(0, .004, skin.shape); room = wide(C) * r.uniform(.80, 1.16, len(C)); keep = []; tree = {}; cell = lambda q: tuple(np.floor(q / size).astype(int))
    for q, m in zip(C, room):
        c = cell(q); near = [i for dx in (-1, 0, 1) for dy in (-1, 0, 1) for dz in (-1, 0, 1) for i in tree.get((c[0] + dx, c[1] + dy, c[2] + dz), ())]
        if any(np.linalg.norm(keep[i][0] - q) < .5 * (m + keep[i][1]) for i in near): continue
        tree.setdefault(c, []).append(len(keep)); keep.append((q, m))
    c, m = np.array([k[0] for k in keep]), np.array([k[1] for k in keep]); some = P[::max(1, len(P) // 400000)]
    for _ in range(2):                           # each moves to the middle of the skin that is his, so that none is left alone
        i = cKDTree(c).query(some)[1]; n = np.bincount(i, minlength=len(c)); at = np.stack([np.bincount(i, some[:, a], len(c)) for a in range(3)], 1) / np.maximum(n, 1)[:, None]; c = np.where(n[:, None] > 0, c + .8 * (at - c), c)
    d, i = cKDTree(c).query(P, 5); d = d / (m[i] * .5); o = np.argsort(d, 1); d = np.take_along_axis(d, o, 1); first = np.take_along_axis(i, o, 1)[:, 0]
    border = 2 * d[:, 0] / (d[:, 0] + d[:, 1] + 1e-6); light = 1 - ease((.45 * border + .55 * np.minimum(d[:, 0], 1.3) - .20) / .74); own = r.uniform(0, 1, len(c))
    return 1 - light * (.42 + .58 * own ** .7)[first] * (1 - tight) - tight * (1 - ease((border - .46 - .14 * own[first]) / .46)) * (.60 + .40 * own)[first]


def curls(X, N, f, trunk, low, seed, wide=.050, turn=.0185):
    """The coat of a curly horse: little whorls lying side by side, on the neck drawn out into waves; where a turn rises it is light, where it dips dark. None on nose, ears and hoof."""
    from scipy.spatial import cKDTree
    r = np.random.default_rng(seed); g = X[r.permutation(len(X))[:60000]]; keep = np.zeros(len(g), bool); cell = {}
    for i, q in enumerate(g):                    # their middles, about as far apart as they are wide
        c = tuple((q / wide).astype(int)); near = [j for a in (-1, 0, 1) for b in (-1, 0, 1) for d in (-1, 0, 1) for j in cell.get((c[0] + a, c[1] + b, c[2] + d), ())]
        if all(np.linalg.norm(g[j] - q) > wide * .78 for j in near): keep[i] = True; cell.setdefault(c, []).append(i)
    at = g[keep]; d, i = cKDTree(at).query(X, 3); first = i[:, 0]; v = X - at[first]; up = np.array([0, 1., 0]); side = unit(np.cross(N, up) + 1e-6); high = np.cross(side, N); a = np.arctan2((v * high).sum(1), (v * side).sum(1)); hand = np.where(r.uniform(size=len(at)) < .5, -1, 1)[first]; begin = r.uniform(0, 6.283, len(at))[first]
    far = d[:, 0] * (1 + .24 * noise(X, .022, seed + 2)) + .0022 * noise(X, .007, seed + 4); puff = 1 - ease(d[:, 0] / (.62 * wide)); whorl = np.sin(2 * np.pi * far / turn + hand * a + begin); seam = ease((d[:, 1] - d[:, 0]) / (.30 * wide)); wave = np.sin(2 * np.pi * (X[:, 1] * .8 + X[:, 2] * .35 + .012 * noise(X, .045, seed + 3)) / .024); neck = ease((X[:, 2] - .45) / .25)
    much = (1 - f['muzzle']) * (1 - np.clip(f['ear'] + f['ear_edge'] + f['lid'] * 2 + f['horn'], 0, 1)) * (.35 + .65 * np.clip(trunk + .5 * low + .8 * neck, 0, 1)); return much * (.20 * (whorl * (1 - .35 * neck) + wave * .35 * neck) * (.35 + .65 * seam) * (.7 + .5 * noise(X, .05, seed + 5)) + .15 * (puff - .45) - .05 * (1 - seam))


def bands(X, f, low, seed, wide=.060):
    """The stripes of a zebra's foal: upright on the barrel, fanning over the quarters into rings round the hind legs, leaning over with the neck,
    rings on the forelegs and small arrows down the face. 1 in the middle of a stripe."""
    x, y, z = X.T; warp = .020 * noise(X, .17, seed + 1) + .0065 * noise(X, .055, seed + 2); turn = np.radians(50.); nz, ny, far = .26, 2.02, .74; hz, hy, reach = -.27, .93, .44
    a = np.arctan2(z - nz, ny - y); way = np.where(z < nz, z - nz, np.where(a < turn, far * a, far * turn + (z - nz) * np.cos(turn) + (y - ny) * np.sin(turn)))
    b = np.arctan2(hz - z, y - hy); hind = hz - nz; round_ = np.where(y > hy, hind - reach * np.clip(b, 0, np.pi / 2), hind - reach * np.pi / 2 - (hy - y) * 1.30); way = np.where((z < hz) | ((y < hy) & (low > .35) & (z < 0)), round_, way)
    wave = lambda v, l, thick: ease((np.sin(2 * np.pi * v / l) - thick) / .42); trunk = wave(way + warp, wide, .06)
    ring = wave(y + .55 * warp + .10 * np.abs(x), .046, .0); fore = ease((1.00 + 1.2 * warp - y) / .10) * ease((low - .15) / .3) * (z > 0); m = trunk * (1 - fore) + ring * fore
    q = np.stack([z, y], 1) - np.array(ps.CREST[-1]); down = q @ np.array([.70, -.714]); face = wave(down + .85 * np.abs(x) + .35 * warp, .031, .10); head = ease((f['head'] - .35) / .3); m = m * (1 - head) + .85 * face * head * (1 - ease((down - .40) / .10))
    much = 1 - .30 * np.exp(-((z + .05) / .30) ** 2) * (1 - low) * (1 - head); return np.clip(m * much * (1 - .75 * ease(f['under'] * 1.4) * (1 - low)) * (.86 + .34 * noise(X, .10, seed + 3)), 0, 1) * (1 - f['ear'])


striped = lambda m: ease((m - .30) / .26)


def stripe(p, at):
    """how dark the stripes of a zebra are at places on the crest, so that the mane can carry them on"""
    k = {**BASE, **COATS[p.key]}; none = np.zeros(len(at)); return striped(bands(at, dict(head=none, under=none, ear=none), none, 70 + k['seed'], .104))


def shag(X, f, seed):
    """winter hair as long as a finger: it hangs in tips, each a little lighter at its end and with a shadow under it"""
    r = noise(X * [1, .20, 1], .0105, seed) + .6 * noise(X * [1, .24, 1], .0052, seed + 1); row = X[:, 1] / .052 + .55 * noise(X * [1, .3, 1], .016, seed + 2); t = row - np.floor(row); tip = np.where(t < .2, t / .2, 1 - (t - .2) / .8)
    return (.11 * r + .17 * (tip - .5)) * (1 - f['muzzle']) * (1 - .75 * f['head']) * (1 - np.clip(f['horn'] + f['ear_edge'] + f['lid'] * 2, 0, 1))


def round_head(p, X, down):
    """How far round the head a place lies, from the head's own cross section and not from its bumps: 1 on the brow, 0 at the side, -1 under the jaw."""
    ahead = lambda P: (np.stack([P[:, 2], P[:, 1]], 1) - np.array(ps.CREST[-1])) @ np.array([.714, .70]); q = p.P[p.headshare > .5]; along = (np.stack([q[:, 2], q[:, 1]], 1) - np.array(ps.CREST[-1])) @ np.array([.70, -.714]); up = ahead(q); at = np.linspace(.03, .58, 23)
    rows = [q_ for q_ in ((v, np.abs(along - v) < .022) for v in at) if q_[1].sum() > 20]; at = [v for v, _ in rows]; top, low, wide = (np.array([f(m) for _, m in rows]) for f in (lambda m: np.percentile(up[m], 97), lambda m: np.percentile(up[m], 3), lambda m: np.percentile(np.abs(q[m, 0]), 97)))
    from scipy.ndimage import gaussian_filter1d as calm; top, low, wide = (np.interp(down, at, calm(v, 1.2)) for v in (top, low, wide)); return np.cos(np.arctan2(np.abs(X[:, 0]) / wide, (ahead(X) - (top + low) / 2) / ((top - low) / 2)))


def plumage(p, kind, c, X, f, down, trunk, low, n0, wob, fray, dots):
    """The colours of a bird on a horse. `out` runs round the head (1 between the eyes, 0 at its side, less below), `down` along it from the poll."""
    x, y, z = X.T; a = np.abs(x); out = round_head(p, X, down); head = f['head']; near = ease((head - .25) / .2); mix = lambda c, col, m: c * (1 - np.clip(m, 0, 1)[..., None]) + np.asarray(col) * np.clip(m, 0, 1)[..., None]; keep = 1 - np.clip(f['ear'] + f['ear_edge'], 0, 1)
    edge = .05 * fray + .05 * wob(.05, 81); on = lambda lo, hi, s=.03: ease((down - lo) / s) * (1 - ease((down - hi) / s)); body = trunk * (1 - ease((head - .1) / .3))
    # what lies below is pale: the line follows the roundness of the trunk, rises to the chest and is lost on the thigh
    below = lambda line, soft, w=.03: 1 - ease((y + .13 * n0[:, 1] - line - w * wob(.13, 82) - .022 * fray - .12 * ease((z - .30) / .32) + .05 * ease((-z - .30) / .25)) / soft + .5)
    if kind == 'barnowl':                         # white below, gold above with a grey veil and pearls strung along it; the white heart of his face with its brown rim
        veil = trunk * ease((y - 1.18 + .07 * wob(.10, 83)) / .22) * np.clip(.62 + 1.0 * wob(.05, 84) + .5 * wob(.018, 87), 0, 1); c = mix(c, (.175, .165, .165), .66 * veil)
        high = trunk * ease((y - 1.04) / .20); d = dots(.036, .0062, 85, .70); c = mix(c, (.050, .042, .038), .80 * high * (1 - ease((d - 1.05) / .45))); c = mix(c, (.76, .73, .66), .95 * high * (1 - ease((d - .55) / .30)))
        c = mix(c, (.70, .665, .585), below(1.04, .20) * (1 - .9 * head)); fleck = dots(.050, .0042, 86, .34); c = mix(c, (.12, .085, .055), .55 * (1 - ease((fleck - .7) / .5)) * below(1.10, .18) * trunk)
        cleft = .050 + .070 * np.exp(-(a / .018) ** 2); T = np.interp(down, [.05, .10, .17, .24, .32, .41, .50, .60], [.60, .10, -.30, -.22, .10, .42, .62, .72]); m = ease((out - T + .10 * fray) / .13) * ease((down - cleft + .006 * fray) / .012) * near * keep
        c = mix(c, (.105, .055, .028), .85 * np.clip(4 * m * (1 - m), 0, 1)); c = mix(c, (.76, .735, .68), m ** 1.8)
    if kind == 'kingfisher':                      # orange below, a streak of brightest blue down the back, blue pearls on neck and brow; orange cheek and white throat
        c = mix(c, (.030, .285, .395), .80 * (1 - ease((a - .055 - .02 * wob(.06, 83)) / .05)) * ease((n0[:, 1] - .1) / .3) * (1 - head) * ease((y - 1.22) / .08))
        d = dots(.032, .0052, 85, .72); up = np.clip(trunk * ease((y - 1.16) / .16) + near * ease((out - .15) / .3), 0, 1) * keep; c = mix(c, (.052, .390, .500), .85 * up * (1 - ease((d - .70) / .40)))
        c = mix(c, (.520, .205, .045), .97 * below(1.00, .17, .045) * trunk * (1 - .92 * head)); lore = np.interp(down, [.16, .24, .34, .46], [.05, .22, .34, .42]); c = mix(c, (.520, .205, .045), .95 * near * keep * on(.17, .47, .04) * ease((lore - out + edge) / .10) * ease((out + .52 - edge) / .12))
        c = mix(c, (.62, .59, .54), .95 * near * ease((-.44 - out + edge) / .12) * on(.05, .42, .05)); c = mix(c, (.0085, .030, .050), .92 * near * ease((lore + .16 - out) / .05) * ease((out - lore) / .05) * on(.19, .48, .03))
    if kind == 'jaywing':                         # a streaked pale brow, a black moustache, a white throat and a white rump
        brow = near * keep * ease((out - .45) / .2) * on(.02, .23, .04); c = mix(c, (.60, .56, .52), .78 * brow); st = ease((np.sin(x * 2 * np.pi / .0135 + 1.4 * wob(.03, 83)) - .10) / .3) * ease((.6 + wob(.022, 84)) / .4); c = mix(c, (.022, .018, .018), .88 * brow * st)
        c = mix(c, (.62, .59, .545), .92 * near * ease((-.50 - out + edge) / .14) * on(.03, .40, .05)); line = np.interp(down, [.24, .34, .46], [-.36, -.12, .02]); c = mix(c, (.020, .016, .017), .95 * near * on(.25, .49, .025) * ease((.21 - np.abs(out - line) + edge) / .07))
        c = mix(c, (.68, .655, .61), .96 * (1 - head) * (1 - ease((np.hypot(a / .25, (y - 1.25) / .29) - 1 + .07 * wob(.09, 85) + .06 * fray) / .10)) * ease((-z - .42) / .05) * (1 - low))
    if kind == 'goldfinch':                       # cream below, a scarlet face, white cheeks, a black cap that comes down behind them
        c = mix(c, (.64, .575, .465), .92 * below(.99, .20, .05) * trunk * (1 - head)); black = (.0170, .0140, .0125); c = mix(c, (.66, .62, .55), .96 * near * keep * on(.10, .60, .02) * ease((.42 - out) / .12))
        T = np.interp(down, [.10, .16, .24, .34, .46, .60], [.70, .20, .02, .14, .10, -.6]); c = mix(c, (.255, .024, .009), .97 * near * keep * ease((out - T + edge) / .10) * ease((down - .115 + .01 * fray) / .014))
        back = np.interp(out, [-.8, -.2, .3, .8], [.150, .125, .108, .088]); c = mix(c, black, .97 * near * (1 - ease((down - back - .010 * fray) / .014)) * ease((out + .95) / .15)); c = mix(c, black, .7 * keep * ease((.16 - out) / .1) * near * np.exp(-((down - back - .012) / .012) ** 2))
    ink = (.0135, .0105, .0095); side = np.abs(n0[:, 0]); pearls = lambda s, r, q, keep, m, col=(.74, .71, .65): mix(c, col, .96 * m * (1 - ease((dots(s, r, q, keep) - .70) / .30)))
    def ring(z0, y0, rows, w=1., soft=.006):       # the eye of a wing on his quarter: [radius, colour] from outside to inside, on both sides
        nonlocal c; r = np.hypot((z - z0) / w, y - y0) + .0006 * noise(X * [1, .25, 1], .006, 43); on_ = (1 - head) * ease((side - .10) / .15) * (1 - low * .6)
        for radius, col in rows: c = mix(c, col, .97 * on_ * (1 - ease((r - radius) / soft)))
    if kind == 'monarch':                         # black legs, chest, mask and back line, all of it strung with white pearls like the edge of the wing
        chest = (1 - head) * ease((z - .47 + .07 * wob(.10, 83) + .02 * fray) / .035) * (1 - ease((y - 1.33 + .05 * wob(.09, 84)) / .04)) * (1 - low); c = mix(c, ink, .97 * chest)
        mask = near * keep * np.clip(ease((down - .300 + .03 * wob(.05, 86) + .02 * fray) / .025) + ease((.03 - out) / .10) * ease((down - .16) / .04), 0, 1); c = mix(c, ink, .96 * mask)
        spine = (1 - ease((a - .034 - .012 * wob(.06, 33) - .006 * fray) / .010)) * ease((n0[:, 1] - .3) / .25) * (1 - head) * ease((y - 1.18) / .06); c = mix(c, ink, .97 * spine)
        dark = np.clip(chest + ease((.84 - y + .03 * wob(.07, 31)) / .05) * ease((y - .30) / .08) * (1 - trunk * ease((y - .9) / .05)), 0, 1); c = pearls(.046, .0105, 85, .92, dark); c = pearls(.030, .0062, 87, .75, mask * ease((.52 - down) / .05) * (1 - ease((f['muzzle'] - .05) / .1)))
    if kind == 'swallowtail':                     # wedges of black down his sides, a black back line, and blue dust over the knees
        m = np.zeros(len(X))
        for z0, long, lean in ((.47, .26, -.12), (.31, .36, -.08), (.13, .30, -.03), (-.05, .33, .02), (-.23, .40, .06), (-.40, .36, .12), (-.55, .22, .16)):
            t = (1.50 - y) / long; m = np.maximum(m, (1 - ease((np.abs(z - z0 - lean * t - .012 * wob(.08, 83)) + .006 * fray - .030 * np.clip(1 - t, 0, 1) ** .65) / .007)) * (t < 1))
        c = mix(c, ink, .97 * m * (1 - head) * (1 - low * .4)); spine = (1 - ease((a - .045 - .010 * wob(.06, 33) - .006 * fray) / .010)) * ease((n0[:, 1] - .3) / .25) * (1 - head) * ease((y - 1.18) / .06); c = mix(c, ink, .97 * spine)
        leg = (1 - trunk * ease((y - .9) / .05)); band = np.exp(-((y - np.where(z < 0, .60, .50) + .02 * wob(.09, 84)) / .085) ** 2) * leg; c = mix(c, ink, .85 * band); c = mix(c, (.013, .036, .125), .75 * band * band * np.clip(.80 + .5 * wob(.030, 87), 0, 1))
        c = mix(c, ink, .95 * near * keep * (1 - ease((np.abs(out - np.interp(down, [.16, .30, .50], [.18, .30, .52])) + edge - .07) / .05)) * on(.20, .56, .03))
    if kind == 'peacockeye':                      # one great eye on each quarter, blue in black in gold, and dark and gold by turns under the mane
        ring(-.40, 1.20, ((.176, (.700, .500, .215)), (.150, (.0150, .0100, .0110)), (.112, (.034, .046, .220)), (.078, (.120, .190, .560))), .96)
        cut = on_ = (1 - head) * ease((side - .10) / .15); c = mix(c, (.0150, .0100, .0110), .95 * on_ * (1 - ease((np.abs(z + .40 + .10 * (y - 1.20)) - .020 + .006 * fray) / .008)) * (1 - ease((np.abs(y - 1.20) - .085) / .02)))
        for z0, y0, r in ((-.345, 1.268, .012), (-.318, 1.232, .009)): c = mix(c, (.80, .83, .92), .97 * on_ * (1 - ease((np.hypot(z - z0, y - y0) - r) / .004)))
        c = mix(c, (.0190, .0110, .0110), .80 * near * keep * ease((down - .34 + .03 * fray) / .06)); neck = (1 - head) * ease((z - .42) / .1) * ease((n0[:, 1] + .15) / .5) * ease((y - 1.42) / .08); w = np.sin((z - .4) * 2 * np.pi / .165 + 1.0 * wob(.06, 83)); c = mix(c, ink, .85 * neck * ease((w - .25) / .3)); c = mix(c, (.66, .47, .20), .85 * neck * ease((-w - .55) / .25))
    if kind == 'morpho':                          # bright blue over shoulder, back and quarters, night blue below, and pearls where the two meet
        line = y + .10 * n0[:, 1] - 1.05 - .05 * wob(.14, 82) - .015 * fray - .10 * ease((z - .30) / .32); up = ease(line / .16) * (1 - .55 * head); c = mix(c, (.0100, .012, .030), .92 * (1 - ease((line + .05) / .10)) * (1 - head)); c = mix(c, (.0165, .150, .520), .55 * up * np.clip(.70 + .6 * wob(.09, 83), 0, 1))
        c = pearls(.052, .0100, 85, .85, (1 - head) * np.exp(-((line + .055) / .050) ** 2) * (1 - low * .5), (.70, .80, .92)); c = mix(c, (.0100, .012, .030), .90 * near * keep * ease((down - .32 + .03 * fray) / .06)); c = pearls(.030, .0055, 87, .60, near * keep * on(.26, .46, .04), (.70, .80, .92))
    if kind == 'lunamoth':                        # moon white with a breath of green, rose legs, and a small moon in a golden ring on his brow
        c = mix(c, (.245, .105, .135), .70 * np.clip(f['ear_edge'], 0, 1)); leg = 1 - trunk * ease((y - .9) / .05); c = mix(c, (.440, .270, .285), .75 * leg * ease((.80 - y + .05 * wob(.07, 84)) / .34) * ease((y - .30) / .12))
        q = np.hypot(a / .85, (down - .185)) + .0010 * fray; b_ = near * keep * ease((out - .2) / .2)
        for radius, col in ((.036, (.100, .035, .055)), (.031, (.700, .520, .120)), (.024, (.360, .110, .180)), (.0175, (.73, .74, .68))): c = mix(c, col, .97 * b_ * (1 - ease((q - radius) / .004)))
        c = mix(c, (.300, .080, .150), .5 * near * ease((down - .40) / .10))
    if kind == 'swallow':                         # rust brow and throat, a dark collar, cream below
        c = mix(c, (.66, .555, .415), .96 * below(.97, .10, .03) * trunk * (1 - head)); rust = (.265, .062, .023)
        c = mix(c, rust, .96 * near * keep * ease((out - .40 + edge) / .12) * on(.035, .165, .02)); c = mix(c, rust, .96 * near * ease((-.30 - out + edge) / .12) * ease((down - .0) / .03))
    return c


def paint(p, path, size=2048):
    k = {**BASE, **COATS[p.key]}; b = p.parts['AkhalBody']; t, bary = texels(b['T'], b['uv'][b['T']], size); on = t >= 0; V = p.inv[b['T']][t[on]]; B = bary[on]; take = lambda a: np.einsum('nj,nj...->n...', B, a[V]); F = fields(p); f = {n: take(a) for n, a in F.items()}; S = p.P + 0.; X = take(S); x, y, z = X.T; n0 = unit(take(p.N)); wob = lambda s, q: noise(X, s, q + k['seed'])
    mix = lambda a, col, m: a * (1 - m[..., None]) + np.asarray(col) * m[..., None]; cloud = wob(.17, 3) * .6 + wob(.06, 5) * .4; head = f['head']; trunk = (1 - head) * ease((y - .82) / .22); low = take(p.low)
    q = np.stack([z, y], 1) - np.array(ps.CREST[-1]); down = q @ np.array([.70, -.714]); out = np.stack([n0[:, 2], n0[:, 1]], 1) @ np.array([.714, .70])                 # along the face from the poll; how much a place looks out of it
    coat = np.array(k['coat'], float); light = np.array(k['light'] if k['light'] else np.minimum(coat * 1.55 + .01, .62)); c = np.tile(coat, (len(X), 1)) * (1 + .10 * cloud)[:, None]
    # light and shade of the hair itself: darker over the back, paler below, behind the elbow, in the flank and round the nose
    c = c * (1 - k['back'] * ease((y - 1.18) / .30) * trunk * (.75 + .4 * cloud))[:, None]; below = np.clip(f['under'] * .9 + .5 * np.exp(-((z + .40) / .10) ** 2 - ((y - .98) / .12) ** 2) * trunk, 0, 1); c = mix(c, light, np.clip(k['belly'] * 2.2 * below, 0, .85))
    if k['mealy']: c = mix(c, light * 1.15, np.clip(k['mealy'] * (ease((f['muzzle'] - .02) / .4) * (1 - ease((f['muzzle'] - .55) / .3)) + .55 * f['halo'] + k['pale'] * below), 0, .8))
    if k['sooty']: c = c * (1 - k['sooty'] * np.clip(ease((y - 1.10) / .34) * trunk * (.6 + .9 * cloud) + .45 * head * ease((down - .10) / .3), 0, 1))[:, None]
    if k['dapple']:
        bend = np.stack([wob(.045, 21), wob(.045, 22), wob(.045, 23)], 1); hairs = noise(X * [1, .28, 1], .0034, 24); net = rounds(X + (.006 + .008 * k['tight']) * bend + (.0032 + .003 * k['tight']) * hairs[:, None] * [0, 1, .6], p.P[(p.headshare < .1) & (p.P[:, 1] > .7)], k['size'], 9 + k['seed'], k['tight']); area = trunk * np.clip(.25 + ease((1.55 - np.abs(y - 1.18) * 2.2) / 1.) * .9 + .5 * cloud, 0, 1) * (.62 + .38 * ease((.25 - z) / .5)) * (1 - .8 * ease((n0[:, 2] - .45) / .35) * ease((z - .30) / .15) * (1 - ease((np.abs(x) - .09) / .09))); dark = np.array(k['net']) if k['net'] else coat * .52
        if k['steel']: c = mix(c, dark, np.clip(k['steel'] * trunk * (.95 * ease((-z - .12 + .10 * cloud) / .36) + .45 * ease((z - .38 + .08 * cloud) / .24) * (1 - ease((y - 1.42) / .2)) + .25 * ease((y - 1.34) / .12)), 0, .8))      # the quarters and the shoulder keep the dark of his youth longest
        if k['net']: c = mix(c, dark, np.clip(k['dapple'] * area * (.06 + .94 * net) * (.74 + .5 * cloud) * (1 + k['tight'] * .7 * wob(.07, 25)), 0, .93))
        else: c = mix(c, light, np.clip(k['dapple'] * area * (1 - net) * 1.15 * (.8 + .5 * cloud), 0, .9)); c = mix(c, dark, np.clip(.30 * k['dapple'] * area * ease((net - .5) / .4), 0, 1))
    if k['curls']: c = c * (1 + k['curls'] * curls(X, n0, f, trunk, low, k['seed']))[:, None]
    if k['shag']: c = c * (1 + k['shag'] * shag(X, f, 60 + k['seed']))[:, None]
    if k['mask']: c = mix(c, k['pointcol'], np.clip(k['mask'] * head * (.35 + .9 * ease((down - .16) / .26)), 0, .9))
    if k['points']:
        rise = np.where(z < 0, k['high'] + .10, k['high']); leg = 1 - ease((y - rise + .16 + .07 * wob(.07, 31) + .03 * wob(.02, 32)) / .30); c = mix(c, k['pointcol'], np.clip(k['points'] * leg * (1 - trunk * ease((y - .95) / .1)), 0, .97)); c = mix(c, k['pointcol'], k['points'] * np.clip(.92 * f['ear_edge'] * .8, 0, 1))
    if k['roan']: tick = noise(X * [1, .5, 1], .0024, 40); c = mix(c, k['frost'], np.clip(k['roan'] * trunk * (.55 + .8 * (1 - k['even']) * cloud) * (.75 + .6 * tick), 0, .7))
    if k['stripe']: line = (1 - ease((np.abs(x) - .017 - .006 * wob(.05, 33)) / .012)) * ease((n0[:, 1] - .35) / .2) * (1 - head) * ease((y - 1.28) / .06); c = mix(c, k['bed'], .92 * k['stripe'] * line)
    if k['cross']: arm = np.exp(-((z - .50 - .10 * (1.5 - y) - .012 * wob(.05, 36)) / (.020 * (.6 + .6 * ease((y - 1.0) / .5)))) ** 2) * ease((y - 1.06 - .05 * wob(.03, 37)) / .14) * (1 - low) * (1 - head); c = mix(c, k['bed'], .86 * k['cross'] * arm)
    if k['bars']: bar = ease((np.sin(y * 2 * np.pi / .064 + 2.6 * wob(.09, 34)) - .25) / .5) * np.clip(low * 1.3, 0, 1) * np.exp(-((y - np.where(z < 0, .66, .60)) / .11) ** 2); c = mix(c, k['pointcol'], .62 * k['bars'] * bar)
    if k['zebra']: c = mix(c, k['pointcol'], .97 * k['zebra'] * striped(bands(X, f, low, 70 + k['seed'], .104)))
    if k['tiger']: c = mix(c, k['pointcol'], .93 * k['tiger'] * bands(X, f, low, 70 + k['seed']))
    bed = k['bed'] if k['bed'] is not None else (np.array(BLACK) if k['points'] >= .5 else coat * .55); c = mix(c, bed, .92 * f['bed'])
    # bare skin round nose, lips and eyes
    edge = np.clip(f['muzzle'] * 1.2 + .22 * wob(.016, 8) * (f['muzzle'] > .05) * (f['muzzle'] < .85), 0, 1); c = mix(c, k['skin'], ease(edge) * .86); c = mix(c, np.array(k['skin']), .62 * f['lid']); horn = np.tile(np.array(k['horn']), (len(X), 1)); white = np.zeros(len(X)); rosy = np.zeros(len(X))
    # white: crisp edges, a shade darker where the skin below changes from black to pink
    def paint_white(m): nonlocal white; white = np.maximum(white, m)
    fray = .55 * wob(.05, 41) + .30 * wob(.02, 42) + .25 * noise(X * [1, .25, 1], .006, 43)
    for at, (high, side, fore) in enumerate(zip(k['socks'], (1, -1, 1, -1), (1, 1, 0, 0))):
        if high: own = ((x > 0) == (side > 0)) & ((z > 0) == bool(fore)); paint_white(own * (1 - ease((y - high - k['ragged'] * 2.6 * fray - .03 * np.sin(np.arctan2(z - .6 * fore, x) * 2 + at)) / .012)) * (1 - trunk * ease((y - .9) / .06))); horn = np.where(own[:, None], np.array(PALEHORN), horn)
    if k['face']:
        kind = k['face'][0]; wide = k['face'][1] if len(k['face']) > 1 else 1.; middle = x + .006 * np.sin(down * 14 + k['seed']); a = np.abs(middle) + .006 * fray
        if kind == 'star': m = 1 - ease((np.hypot(a / .024, (down - .185) / .034) - 1 + .25 * wob(.02, 44)) / .16)
        else: w = wide * np.interp(down, [.08, .16, .24, .36, .44, .56], [.006, .026, .022, .020, .030, .030]); m = (1 - ease((a - w) / .004)) * ease((down - .10) / .02)
        paint_white(m * ease((out - .15) / .15) * head)
    if k['patches']:
        d = k['patches']; big = noise(X * [1.15, .85, 1.0], d['size'], 50) + .42 * noise(X, d['size'] * .42, 51) + .10 * noise(X, .055, 52) + .035 * noise(X, .018, 53); area = (1 - head) * ease((y - .55) / .08); cut = np.quantile(big[area > .5], 1 - d['cover']); m = ease((big - cut) / .018 + .5); paint_white(m * (1 - ease((head - .2) / .3)))
    if k['tobiano']:                             # large dark fields with a round, sharp edge on white: (left side or right or both, ahead, height, half length, half height)
        field = np.full(len(X), -9.)
        for side, az, ay, rz, ry in k['tobiano']: own = (x * side > -.02) if side else np.ones(len(X), bool); field = np.maximum(field, np.where(own, 1 - np.hypot((z - az) / rz, (y - ay) / ry), -9.))
        field = field + .20 * noise(X, .16, 71) + .10 * noise(X, .06, 72) + .035 * noise(X, .018, 73); paint_white((1 - ease(field / .022 + .5)) * (1 - ease((head - .2) / .3)))
    if k.get('cap'):                             # the head is white but for ears and poll and a soft ring round the eyes
        cover = np.maximum(1 - ease((down - k['cap'] - .03 * fray - .012 * wob(.03, 74)) / .010), np.clip(f['ear'] + f['ear_edge'], 0, 1)); cover = np.maximum(cover, .9 * ease((np.clip(f['lid'], 0, 1) - .15) / .3)); paint_white(ease((head - .22) / .16) * (1 - np.clip(cover, 0, 1)))
    if k.get('dipped'): line = k['dipped'] + .055 * wob(.26, 75) + .030 * wob(.07, 76) + .022 * fray + .05 * ease((z - .45) / .3); paint_white((1 - ease((y - line) / .011 + .5)) * (1 - ease((head - .1) / .2)))
    if k.get('splash'): m = ease((.955 + .05 * fray + .05 * wob(.2, 54) - y) / .014) * (1 - np.clip(low * 1.5, 0, 1)) * (1 - head); paint_white(m * (wob(.24, 55) > -.35))
    if k['spots'] or k.get('bird'):
        def dots(s, r, q, keep): from scipy.spatial import cKDTree; g = np.random.default_rng(q); lo, hi = X.min(0) - s, X.max(0) + s; n = np.ceil((hi - lo) / s).astype(int); m = np.stack(np.meshgrid(*[np.arange(v) for v in n], indexing='ij'), -1).reshape(-1, 3); at = lo + (m + g.uniform(.1, .9, m.shape)) * s; rad = r * g.uniform(.55, 1.25, len(at)) * (g.uniform(size=len(at)) < keep); shape = 1 + .16 * wob(.035, q); d, i = cKDTree(at).query(X * [1, 1, 1], 3); return ((d * shape[:, None]) / np.maximum(rad[i], 1e-4)).min(1)
    if k['spots']:
        if k['spots'] == 'blanket': area = ease((-.10 + .10 * wob(.12, 45) + .05 * fray - z) / .04) * ease((y - .84 - .10 * wob(.10, 46)) / .05) * (1 - head); d = np.minimum(dots(.105, .030, 61, .85), dots(.075, .016, 62, .5)); paint_white(area * ease((d - 1.) / .10)); halo = area * ease((d - .9) / .2) * (1 - ease((d - 1.25) / .35)); rosy = np.maximum(rosy, halo)
        elif k['spots'] == 'few': d = np.minimum(dots(.150, .0230, 63, .42), dots(.090, .0110, 64, .30)); paint_white(ease((d - 1.) / .10) * (1 - .9 * ease(edge)) * (1 - .55 * ease((.42 - y) / .12) * (z < .2)))
        elif k['spots'] == 'snow': d = np.minimum(dots(.066, .0150, 63, .72), dots(.036, .0072, 64, .60)); paint_white((1 - ease((d - .70) / .45)) * trunk * np.clip(.75 + 1.1 * cloud + .5 * ease((-z) / .4), 0, 1))
        elif k['spots'] == 'freckled': d = np.minimum(dots(.030, .0052, 63, .80), dots(.018, .0030, 64, .72)); much = .55 + .55 * ease(head) + .45 * ease((z - .1) / .4) + .5 * cloud; c = mix(c, (.215, .088, .040), np.clip(.92 * much, 0, .95) * (1 - ease((d - .72) / .42)) * (1 - f['muzzle']) * ease((y - .30) / .3))
        elif k['spots'] == 'flea': d = np.minimum(dots(.026, .0036, 63, .62), dots(.016, .0020, 64, .50)); c = mix(c, (.150, .078, .050), .80 * (1 - ease((d - .7) / .5)) * (1 - f['muzzle']) * ease((y - .30) / .3))
        else: d = np.minimum(dots(.100, .0285, 63, .92), dots(.070, .0150, 64, .55)); less = 1 - .55 * ease((.50 - y) / .2); paint_white(ease((d / less - 1.) / .10) * (1 - .9 * ease(edge)))
    hair_white = np.array(WHITE) * (1 + .05 * cloud)[:, None]; pink = white * ease(edge) * .8; hair_white = mix(hair_white, PINK, pink); hair_white = mix(hair_white, np.array(WHITE) * .55, .5 * rosy); line = 4 * white * (1 - white); c = mix(c, hair_white, white); c = c * (1 - .10 * line)[:, None]
    if k['spots'] in ('leopard', 'few'): c = mix(c, np.array(k['skin']), .55 * f['lid'])
    if k.get('bird'): c = plumage(p, k['bird'], c, X, f, down, trunk, low, n0, wob, fray, dots); c = mix(c, k['skin'], ease(edge) * .93); c = mix(c, np.array(k['skin']) * .7, .62 * f['lid'])
    c = mix(c, (.052, .045, .042), .80 * f['rim']); c = mix(c, np.minimum(c * .55 + .01, .4), .55 * f['ear']); c = c * grains(p, on, size, f, k['grain'])[:, None]
    ring = 1 + .045 * np.sin(take(p.R)[:, 1] * 2 * np.pi / .0085 + 5 * wob(.05, 4)) + .10 * noise(X * [1, .15, 1], .010, 6); c = c * (1 - f['horn'][:, None]) + horn * (ring * (.8 + .25 * ease(y / .07)))[:, None] * f['horn'][:, None]; c = mix(c, np.array(SKIN) * .30, .7 * f['lips']); c = mix(c, (.0058, .0046, .0044), .97 * f['hole'])
    im = spread(c, on, size, coat); path.write_bytes(webp(im, 86)); print(path.name, round(path.stat().st_size / 1e3), 'KB', flush=True); return im
