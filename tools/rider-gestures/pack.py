# python3 tools/rider-gestures/pack.py OUTDIR : f.png and m.png of shoot.cjs become assets/textures/rider-gestures/*.webp
import sys,pathlib
from PIL import Image
out=pathlib.Path(__file__).resolve().parents[2]/'assets/textures/rider-gestures';out.mkdir(parents=True,exist_ok=True)
for b in 'fm':
    im=Image.open(pathlib.Path(sys.argv[1])/(b+'.png')).convert('RGB');im.save(out/(b+'.webp'),quality=84,method=6);print(b,im.size,(out/(b+'.webp')).stat().st_size)
