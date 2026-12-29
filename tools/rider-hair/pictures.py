"""python3 -I tools/rider-hair/pictures.py DIR   the pictures of pictures.cjs, 192 pixels wide, into assets/textures/rider-hair/"""
import sys
from pathlib import Path
from PIL import Image
out=Path(__file__).resolve().parents[2]/'assets/textures/rider-hair';out.mkdir(exist_ok=True)
for p in sorted(Path(sys.argv[1]).glob('*.png')):Image.open(p).convert('RGB').resize((192,192),Image.LANCZOS).save(out/(p.stem+'.webp'),quality=88,method=6)
print(sum(f.stat().st_size for f in out.glob('*.webp'))//1024,'KB')
