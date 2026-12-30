"""Copper pot, wooden spoon and board (Poly Haven, CC0) in one small file for Marta's kettle.
Run: python3 -I tools/kettle/pack.py SOURCES_DIR assets/models/kettle/kettle.glb"""
import json,struct,sys,io,numpy as np
from PIL import Image
R=sys.argv[1].rstrip('/')+'/';OUT=sys.argv[2];T={5121:np.uint8,5123:np.uint16,5125:np.uint32,5126:np.float32};N={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
buf=bytearray();views=[];acc=[];images=[];textures=[];mats=[];meshes=[];nodes=[]
def view(b,target=None):
    while len(buf)%4: buf.append(0)
    v={'buffer':0,'byteOffset':len(buf),'byteLength':len(b)}
    if target: v['target']=target
    buf.extend(b);views.append(v);return len(views)-1
def tex(path,size,q):
    im=Image.open(path).convert('RGB').resize((size,size),Image.LANCZOS);o=io.BytesIO();im.save(o,'WEBP',quality=q,method=6);images.append({'mimeType':'image/webp','bufferView':view(o.getvalue())});textures.append({'sampler':0,'extensions':{'EXT_texture_webp':{'source':len(images)-1}}});return len(textures)-1
for name,key,size in [('pot','brass_pot_02',1024),('spoon','wooden_spoon',512),('board','wooden_cutting_board',512)]:
    d=json.load(open(R+key+'/'+key+'.gltf'));b=open(R+key+'/'+d['buffers'][0]['uri'],'rb').read()
    def get(i):
        a=d['accessors'][i];v=d['bufferViews'][a['bufferView']];return np.frombuffer(b,T[a['componentType']],a['count']*N[a['type']],v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(a['count'],-1)
    p=d['meshes'][0]['primitives'][0];P=get(p['attributes']['POSITION']).astype('f4');Q=get(p['attributes']['NORMAL']).astype('f4');U=get(p['attributes']['TEXCOORD_0']).astype('f4');I=get(p['indices']).astype('u2')
    at={}
    for k,data,ct,ty,norm in [('POSITION',P,5126,'VEC3',0),('NORMAL',np.pad(np.round(Q*127).astype('i1'),((0,0),(0,1))),5120,'VEC3',1),('TEXCOORD_0',U,5126,'VEC2',0)]:
        a={'bufferView':view(data.tobytes(),34962),'componentType':ct,'count':len(P),'type':ty}
        if norm:a['normalized']=True;views[a['bufferView']]['byteStride']=4
        if k=='POSITION':a['min']=P.min(0).tolist();a['max']=P.max(0).tolist()
        acc.append(a);at[k]=len(acc)-1
    acc.append({'bufferView':view(I.tobytes(),34963),'componentType':5123,'count':I.size,'type':'SCALAR'})
    f=R+key+'/textures/'+key+'_';o=tex(f+'arm_1k.jpg',size,80);mats.append({'name':'Kettle | '+name,'doubleSided':name=='pot','pbrMetallicRoughness':{'baseColorTexture':{'index':tex(f+'diff_1k.jpg',size,84)},'metallicRoughnessTexture':{'index':o}},'normalTexture':{'index':tex(f+'nor_gl_1k.jpg',size,84)},'occlusionTexture':{'index':o}})
    meshes.append({'name':name,'primitives':[{'attributes':at,'indices':len(acc)-1,'material':len(mats)-1}]});nodes.append({'name':name,'mesh':len(meshes)-1})
while len(buf)%4: buf.append(0)
J=json.dumps({'asset':{'version':'2.0','generator':'tools/kettle/pack.py','copyright':'Poly Haven, CC0'},'extensionsUsed':['EXT_texture_webp','KHR_mesh_quantization'],'extensionsRequired':['EXT_texture_webp','KHR_mesh_quantization'],'scene':0,'scenes':[{'nodes':[0,1,2]}],'nodes':nodes,'meshes':meshes,'materials':mats,'textures':textures,'samplers':[{'magFilter':9729,'minFilter':9987,'wrapS':10497,'wrapT':10497}],'images':images,'accessors':acc,'bufferViews':views,'buffers':[{'byteLength':len(buf)}]},separators=(',',':')).encode()
J+=b' '*(-len(J)%4);open(OUT,'wb').write(struct.pack('<III',0x46546C67,2,28+len(J)+len(buf))+struct.pack('<II',len(J),0x4E4F534A)+J+struct.pack('<II',len(buf),0x4E4942)+bytes(buf));print(OUT,28+len(J)+len(buf))
