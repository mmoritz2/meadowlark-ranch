#!/usr/bin/env python3
"""Paints the two feather sheets the winged horses wear (assets/textures/feather-color.webp, feather-relief.webp).

Everything here is drawn from arithmetic: no photograph and no other work goes in, and the same seed gives the same
picture. Left half: a flight feather. Right half: a covert. v runs from the quill (0) to the tip (1); the shaft is
at the middle of each half and the vane reaches .24 of the sheet to either side for .62 of a feather's width. Where the
barbs part is left to the shader (assets/feathered-wings.js), so that no two feathers are torn alike.

  python3 -I tools/feather-textures/build.py assets/textures
"""
import sys, numpy as np
from PIL import Image
OUT = sys.argv[1] if len(sys.argv) > 1 else '.'
N = 1024; SS = 2; R = np.random.default_rng(7)

def noise(x, y, seed):
    """smooth value noise on a lattice, vectorised"""
    g = np.random.default_rng(seed).random((257, 257))
    i = np.floor(x).astype(int); j = np.floor(y).astype(int); u = x - i; v = y - j
    u = u*u*(3-2*u); v = v*v*(3-2*v); i &= 255; j &= 255
    return (g[i, j]*(1-u)+g[i+1, j]*u)*(1-v)+(g[i, j+1]*(1-u)+g[i+1, j+1]*u)*v
def fbm(x, y, seed, o=4): return sum(noise(x*2**k, y*2**k, seed+k)*.5**(k+1) for k in range(o))/(1-.5**o)
def ss(a, b, x): t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)

def sheet(covert):
    W, H = N//2*SS, N*SS
    x = (np.arange(W)+.5)/W-.5; y = 1-(np.arange(H)+.5)/H
    u, t = np.meshgrid(x, y); s = u/.48*1.24; a = np.abs(s); side = np.where(s < 0, 0, 1)
    edge = np.where(s < 0, .36, .64) if not covert else np.full_like(s, .52)
    e = np.clip(a/edge, 0, 1.2)
    # The barbs leave the shaft at a slant and bow toward the tip; q is constant along one barb.
    slant = .30 if covert else .165
    q = t-slant*np.power(a, 1.18)+.010*(fbm(s*3+9, t*6, 11)-.5)
    rows = 60 if covert else 118
    wob = fbm(q*22+3, side*5+a*1.3, 21, 3)
    barb = .5+.5*np.cos(2*np.pi*(q*rows+wob*1.4))
    lock = noise(q*rows*.23+7, side*17+a*1.6, 31)           # barbs hook together in small bunches
    lock2 = noise(q*rows*.07+2, side*11+a*.8, 41)
    down = np.power(np.clip(1-t/(.55 if covert else .20), 0, 1), 1.4)   # the loose downy foot of the vane
    fluff = fbm(s*26+4, t*(16 if covert else 60), 51, 4)
    sw = (.016 if covert else .024)*(1.12-.86*t)
    shaft = np.exp(-np.power(a/sw, 2.4)); lip = np.exp(-np.power((a-sw*1.7)/(sw*.8), 2))
    bars = noise(q*(9 if covert else 16)+1, np.zeros_like(q)+.5, 61)         # faint growth bars
    # ---- colour, nearly neutral: the horse's own palette tints it
    v = .915+.050*(lock-.5)*2+.030*(lock2-.5)*2-.022*(1-barb)*(1-down)+.020*(bars-.5)*2
    v -= .13*down*(fluff-.15)
    v += .040*ss(.55, 1.05, e)+.050*ss(.86, 1., t)                   # worn, paler margins
    v -= .090*(1-ss(0, .40, t))+.090*lip                             # the vane sinks beside the shaft and under its neighbours
    v = v*(1-shaft)+shaft*(.80+.13*t+.05*np.cos(np.clip(s/sw, -1.5, 1.5)*1.6))
    warm = .020*(1-t)+.050*shaft+.018*down
    rgb = np.stack([v+warm*.25, v-warm*.10, v-warm*.85], -1)
    # ---- relief
    h = .42*barb*(1-down)*(1-shaft)+1.5*(lock-.5)+1.6*(lock2-.5)+1.7*shaft-.55*lip+.9*down*fluff
    # each vane bellies a little between shaft and edge
    h += 1.6*np.sin(np.clip(e, 0, 1)*np.pi)*.9
    return np.clip(rgb, 0, 1), h

rgb, hh = zip(*[sheet(False), sheet(True)])
rgb = np.concatenate(rgb, 1); parts = []
for h in hh:
    gy, gx = np.gradient(h); parts.append((gx, gy))
gx = np.concatenate([p[0] for p in parts], 1)*1.15; gy = np.concatenate([p[1] for p in parts], 1)*1.15
nx, ny = -gx, gy; l = np.sqrt(nx*nx+ny*ny+1); nrm = np.stack([nx/l, ny/l, 1/l], -1)*.5+.5
def small(a): return a.reshape(N, SS, N, SS, 3).mean((1, 3))
Image.fromarray((small(rgb)*255+.5).astype('uint8')).save(OUT+'/feather-color.webp', quality=88, method=6)
Image.fromarray((small(nrm)*255+.5).astype('uint8')).save(OUT+'/feather-relief.webp', quality=88, method=6)
