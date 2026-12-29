"""One clean line round a galloping horse: runner.py PICTURE.png OUT.mjs [PREVIEW.png]
PICTURE is the game's own horse in black on white, drawn from the frozen shape of assets/rider-road/cast.js (cast(h,{speed:12.5,second:2.3}))."""
import sys, cv2, numpy as np
a = cv2.imread(sys.argv[1], 0); m = (a < 200).astype(np.uint8) * 255
m = cv2.copyMakeBorder(m, 20, 60, 20, 20, cv2.BORDER_CONSTANT, value=0)
m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
line = lambda q: max(cv2.findContours(q, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0], key=cv2.contourArea)
f = np.zeros_like(m); cv2.drawContours(f, [line(m)], -1, 255, -1)
f = (cv2.GaussianBlur(f, (0, 0), 3.2) > 127).astype(np.uint8) * 255
q = cv2.approxPolyDP(line(f), 1.25, True)[:, 0, :].astype(float)
x0, x1, y1 = q[:, 0].min(), q[:, 0].max(), q[:, 1].max(); w = x1 - x0
p = [[round((x - (x0 + x1) / 2) / w, 4), round((y1 - y) / w, 4)] for x, y in q]
if sum(p[i][0] * p[(i + 1) % len(p)][1] - p[(i + 1) % len(p)][0] * p[i][1] for i in range(len(p))) < 0: p = p[::-1]
print(len(p), 'points, height', max(y for _, y in p))
open(sys.argv[2], 'w').write("/* A horse at a gallop as one line, seen from its right side: 1 wide, standing on y=0, looking along +x. Drawn from the game's own horse (tools/rider-road/runner.py).\n   Used by the weathervane, the flag and the badge of the rider's level. */\nexport const RUNNER=[" + ','.join('[%g,%g]' % (x, y) for x, y in p) + "];\n/** the same line for a drawing on the page, `w` wide, its left foot at (x,y) */\nexport const runnerPath=(w,x=0,y=0)=>'M'+RUNNER.map(([a,b])=>(x+(a+.5)*w).toFixed(1)+' '+(y-b*w).toFixed(1)).join('L')+'z';\n")
if len(sys.argv) > 3:
    o = np.full((680, 1000), 255, np.uint8); cv2.fillPoly(o, [np.array([[int(x * 900 + 500), int(640 - y * 900)] for x, y in p])], 0, cv2.LINE_AA); cv2.imwrite(sys.argv[3], o)
