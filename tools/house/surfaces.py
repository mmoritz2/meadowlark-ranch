# floors, boards and cloth of the rooms, from Poly Haven (CC0): SOURCES OUT
import sys,os
from PIL import Image,ImageEnhance
S,O=sys.argv[1:3]
def pic(k,w):
    for e in('jpg','png'):
        f=f'{S}/{k}/{w}.{e}'
        if os.path.exists(f):return Image.open(f).convert('RGB')
def put(im,name,n,q):
    im=im.resize((n,n),Image.LANCZOS) if im.size!=(n,n) else im;f=f'{O}/{name}.webp';im.save(f,quality=q,method=6);print(name,n,os.path.getsize(f)//1024,'KB')
for k in 'wood_floor laminate_floor_02 wooden_floor_02 herringbone_parquet dark_wooden_planks terracotta_floor_tiles interior_tiles stone_tiles_02'.split():
    d=pic(k,'diff')
    if k[:5]=='terra':d=ImageEnhance.Brightness(ImageEnhance.Color(d).enhance(.62)).enhance(1.12)   # fired clay, not red: the game's colour print deepens warm tones
    put(d,k+'_diff',1024,80);put(pic(k,'nor'),k+'_nor',1024,80);put(pic(k,'rough'),k+'_rough',512,72)
for k,n in(('white_planks_clean',1024),('wood_plank_wall',1024)):
    put(pic(k,'diff'),k+'_diff',n,78);put(pic(k,'nor'),k+'_nor',n,80)
put(pic('curly_teddy_natural','diff'),'fleece_diff',512,80);put(pic('curly_teddy_natural','nor'),'fleece_nor',512,82)
put(pic('rough_linen','nor'),'linen_nor',512,80);put(pic('knitted_fleece','nor'),'knit_nor',512,80)
