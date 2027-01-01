/* Every other breed on the body that may be sold: the Akhal-Teke, reshaped by tools/akhal/breed.py (rights and origin:
 * models/akhal/ATTRIBUTION.md). A breed is one small file with his shape, his bones and his hair; which points make a
 * triangle, where they lie in the picture and which bones move them is the same for all and stays in akhal-proud.glb.
 *
 * `BREED_KINDS`: hair = colour of the roots in linear light, tip = lighter points, feather = colour of the long hair over the
 * hooves, core = of the hair in the middle of a mane that stands up, bars = of the pale locks in a striped one, short = the mane lies flat to one side, colors = body and mane for the lists, eye = colour of the iris (else nearly black), mark = the marking that his own picture shows
 * and that a horse of his own colour may name. Metres, +Z forward, +Y up. */
export const BREEDS_BUILD='1';
const black=[.0125,.0112,.0106],kind=(colors,hair,more={})=>Object.freeze({breed:true,coat:'white',plain:true,colors,hair,...more});
export const BREED_KINDS=Object.freeze({
 'bay-sporthorse':kind(['#765035','#221b16'],black,{short:true}),
 akhal:kind(['#c9a24a','#e8d79a'],[.78,.64,.44],{tall:1.59,short:true,tip:[.80,.70,.52],finish:'metal',mark:'metal',lids:4}),
 bay:kind(['#8a5a2b','#332214'],black,{short:true}),
 chestnut:kind(['#9c4f23','#6e3617'],[.40,.215,.095],{mark:'roan',tip:[.56,.34,.17]}),
 palomino:kind(['#d9a85c','#f4e6c5'],[.62,.55,.42],{short:true,tip:[.70,.64,.52]}),
 haflinger:kind(['#c98643','#f7ecd4'],[.64,.57,.45],{tip:[.72,.66,.54]}),
 grey:kind(['#b9bec6','#787f8a'],[.115,.120,.130],{mark:'dapple',tip:[.30,.305,.315]}),
 pinto:kind(['#7d4f24','#3a2a1a'],[.050,.026,.016],{mark:'pinto',short:true}),
 appaloosa:kind(['#8a6a4a','#4a3a2a'],[.030,.020,.015],{mark:'appaloosa',short:true}),
 sunset:kind(['#c96a4f','#ffd166'],[.52,.41,.235],{short:true,tip:[.66,.55,.36]}),
 iceland:kind(['#6a4a32','#d8c49a'],[.50,.42,.30],{mark:'roan',tip:[.62,.55,.42]}),
 welsh:kind(['#8d6742','#efe3c8'],[.62,.54,.40],{tip:[.70,.63,.50]}),
 stock:kind(['#9a6a3a','#4a3020'],[.055,.027,.016],{mark:'roan',short:true}),
 fjord:kind(['#c2a06a','#3a3428'],[.60,.535,.41],{mark:'dun',short:true,up:true,tip:[.70,.64,.52],core:[.040,.032,.027]}),
 morgan:kind(['#5a3a24','#2a1a12'],black,{short:true}),
 thoro:kind(['#7a4a28','#2a1c12'],black,{short:true}),
 knab:kind(['#8a7a68','#5a5048'],[.10,.075,.060],{mark:'leopard',short:true,tip:[.22,.18,.15]}),
 vanner:kind(['#4a3a30','#f0e6d2'],[.62,.58,.51],{mark:'pinto',tip:[.72,.68,.61],feather:[.98,.93,.84]}),
 marwari:kind(['#8a5a3a','#3a2418'],[.030,.018,.012],{mark:'pinto',short:true}),
 lipiz:kind(['#efece4','#e0ddd4'],[.62,.60,.57],{tip:[.70,.685,.65]}),
 percheron:kind(['#a8adb4','#6a6f78'],[.070,.072,.080],{tip:[.16,.163,.172]}),
 shire:kind(['#3a3530','#1d1a17'],black,{mark:'roan',feather:[.98,.90,.78]}),
 clyde:kind(['#7a4526','#2e2018'],[.020,.014,.011],{mark:'pinto',feather:[.98,.90,.78]}),
 // Rows that the game once drew on another breed: how tall each is stands here.
 connemara:kind(['#565a63','#1e1d22'],[.032,.033,.038],{tall:1.42}),
 suffolk:kind(['#a8561f','#c47a42'],[.34,.170,.074],{tall:1.68,tip:[.46,.26,.13]}),
 rockymtn:kind(['#4a3226','#e6d6b4'],[.54,.46,.33],{tall:1.50,tip:[.66,.59,.46]}),
 hanover:kind(['#a0552a','#7a3c1c'],[.125,.053,.024],{tall:1.68,short:true}),
 camargue:kind(['#c9cac5','#e6e4de'],[.58,.555,.51],{tall:1.42,tip:[.67,.65,.61]}),
 lusitano:kind(['#7a4a2a','#231811'],black,{tall:1.58}),
 dutchwarmblood:kind(['#71432e','#241a16'],black,{tall:1.69,short:true}),
 tennesseewalker:kind(['#614737','#e7d4b0'],[.55,.465,.335],{tall:1.55,tip:[.67,.60,.47]}),
 dales:kind(['#292d32','#13171c'],black,{tall:1.44}),
 belgian:kind(['#ba753d','#f3dfb2'],[.62,.545,.415],{tall:1.75,tip:[.72,.66,.54]}),
 highland:kind(['#8e8475','#38332f'],[.052,.048,.046],{mark:'dun',tall:1.42,tip:[.20,.19,.18],feather:[.16,.145,.125]}),
 exmoor:kind(['#5c4028','#1d1714'],[.0165,.0130,.0112],{tall:1.26}),
 blackforest:kind(['#44291c','#ecdcbb'],[.60,.515,.375],{tall:1.52,tip:[.71,.64,.51],feather:[.46,.36,.24]}),
 noriker:kind(['#ece6dc','#3a332f'],[.060,.052,.048],{mark:'leopard',tall:1.62,tip:[.34,.32,.30],feather:[.62,.58,.52]}),
 przewalski:kind(['#a4774c','#2a211c'],[.030,.023,.019],{tall:1.34,up:true,core:[.022,.018,.016]}),
 curly:kind(['#8a5434','#c08a5a'],[.36,.195,.095],{tall:1.50,tip:[.50,.31,.17]}),
 americancream:kind(['#dcc191','#f6ecd6'],[.72,.655,.535],{tall:1.62,tip:[.80,.745,.635],eye:'#c98d38'}),
 ardennes:kind(['#8d6453','#1f1815'],[.0165,.0135,.0120],{mark:'roan',tall:1.58,feather:[.034,.026,.021]}),
 nokota:kind(['#626a76','#1b1c21'],[.0150,.0150,.0170],{mark:'roan',tall:1.50}),
 chincoteague:kind(['#d9a662','#f5ead2'],[.70,.625,.485],{mark:'pinto',tall:1.34,tip:[.78,.715,.585],eye:'#94c6e6'}),
 criollo:kind(['#a9793f','#1e1815'],[.022,.018,.016],{tall:1.44,up:true,core:[.018,.015,.014]}),
 yakut:kind(['#968f84','#dfd9cd'],[.52,.495,.445],{tall:1.40,keep:true,tip:[.72,.70,.65],feather:[.46,.44,.40]}),
 boulonnais:kind(['#c9cacd','#f3f2ee'],[.64,.63,.61],{tall:1.66,tip:[.74,.73,.71]}),
 pasofino:kind(['#c99a52','#1c1613'],black,{tall:1.46,eye:'#d79a32'}),
 caspian:kind(['#9a5a2c','#1d1613'],[.021,.017,.0155],{tall:1.17}),
 spanishmustang:kind(['#d1cdc7','#f0e8d8'],[.70,.645,.555],{tall:1.45,tip:[.78,.73,.64],eye:'#94c6e6'}),
 breton:kind(['#c08a72','#efe0c2'],[.68,.59,.44],{mark:'roan',tall:1.56,tip:[.77,.70,.56],feather:[.88,.78,.62]}),
 brumby:kind(['#3a261c','#1e1512'],[.0165,.0120,.0100],{tall:1.47,tip:[.30,.120,.043]}),
 finnhorse:kind(['#b06a34','#f1e2c0'],[.70,.61,.455],{tall:1.55,tip:[.79,.715,.57],eye:'#94c6e6',feather:[.92,.87,.78]}),
 camarillo:kind(['#d3d0c9','#f6f1e6'],[.74,.715,.67],{tall:1.58,tip:[.80,.78,.735]}),
 orlov:kind(['#a7adb6','#f1f2f3'],[.62,.625,.63],{tall:1.62,tip:[.76,.765,.775],finish:'silver'}),
 karabakh:kind(['#c08a3e','#3a241a'],[.052,.026,.015],{tall:1.47,tip:[.120,.060,.030],finish:'metal'}),
 murgese:kind(['#5d6674','#17181c'],[.0135,.0130,.0145],{mark:'roan',tall:1.57}),
 welshcob:kind(['#4a2a1c','#ecdab6'],[.68,.585,.44],{tall:1.48,tip:[.77,.70,.56],feather:[.92,.86,.76]}),
 gotland:kind(['#7d6c56','#221d1a'],[.028,.0245,.0230],{tall:1.26}),
 kladruber:kind(['#dedbd3','#f2efe8'],[.73,.715,.68],{tall:1.70,tip:[.80,.785,.75]}),
 hackney:kind(['#3c241a','#1a1513'],[.0205,.0165,.0155],{tall:1.50}),
 warlander:kind(['#646a74','#17171b'],[.0130,.0127,.0140],{mark:'dapple',tall:1.59,feather:[.024,.023,.024]}),
 pintabian:kind(['#c4c0b8','#1b1817'],[.0150,.0132,.0128],{mark:'pinto',tall:1.53}),
 drumhorse:kind(['#8a4a2a','#efe3cc'],[.68,.62,.52],{mark:'pinto',tall:1.77,tip:[.77,.72,.63],feather:[.97,.92,.83]}),
 saddlebred:kind(['#d39c4c','#f6ead0'],[.74,.67,.54],{tall:1.60,tip:[.82,.765,.65]}),
 poa:kind(['#cec6bd','#cdb196'],[.60,.475,.345],{mark:'leopard',tall:1.33,tip:[.76,.67,.55]}),
 konik:kind(['#8f8b84','#1f1c1b'],[.0215,.0198,.0195],{mark:'dun',tall:1.36,tip:[.100,.095,.090]}),
 // Six from six countries.
 merens:kind(['#26211f','#1a1716'],[.0130,.0120,.0125],{tall:1.47,feather:[.0150,.0135,.0138]}),
 trakehner:kind(['#7a4224','#4d2616'],[.070,.028,.0135],{tall:1.65,tip:[.19,.080,.036]}),
 hucul:kind(['#a07044','#241c17'],[.0200,.0165,.0150],{mark:'dun',tall:1.35,tip:[.105,.062,.036]}),
 foxtrotter:kind(['#c68c48','#e8d9b4'],[.62,.50,.33],{tall:1.52,core:[.40,.29,.16]}),
 tersk:kind(['#d3d2d1','#c9c8c8'],[.46,.455,.45],{mark:'dapple',tall:1.53,finish:'silver',core:[.20,.195,.20]}),
 clevelandbay:kind(['#8f4a26','#1e1816'],[.0165,.0145,.0140],{tall:1.66}),
 // Seven more from all over the world, one of them wild.
 comtois:kind(['#7d3f22','#e6d6b2'],[.60,.49,.325],{tall:1.57,tip:[.70,.62,.47],feather:[.36,.215,.105]}),
 frederiksborg:kind(['#b06532','#ead9b4'],[.62,.51,.345],{tall:1.60,core:[.42,.31,.18]}),
 mangalarga:kind(['#d9c9a4','#efe6d4'],[.66,.60,.50],{mark:'pinto',tall:1.50,tip:[.76,.71,.62]}),
 irishdraught:kind(['#a9adb3','#5a5d64'],[.060,.062,.070],{mark:'dapple',tall:1.66,tip:[.20,.205,.22]}),
 newfoundland:kind(['#b98472','#5c2c1a'],[.080,.031,.0150],{mark:'roan',tall:1.32,tip:[.26,.125,.066],feather:[.105,.042,.0200]}),
 mongolian:kind(['#c9a566','#241c17'],[.0200,.0165,.0150],{mark:'dun',tall:1.30,tip:[.120,.082,.050]}),
 namib:kind(['#b07a46','#2a1f18'],[.0290,.0210,.0165],{tall:1.47,tip:[.125,.072,.040]}),
 // Long ears and stripes, and two rare horses. What a zebra or a donkey wears stays under every colour.
 zebra:kind(['#e6e1d6','#1f1b1a'],[.045,.040,.037],{tall:1.36,keep:true,up:true,core:[.020,.0175,.0165],bars:[.58,.54,.47],tip:[.16,.145,.130]}),
 donkey:kind(['#8f8a82','#2b2522'],[.050,.043,.039],{tall:1.20,keep:true,up:true,core:[.030,.026,.024],tip:[.15,.135,.120]}),
 poitou:kind(['#5b3f30','#4a3226'],[.040,.022,.0140],{tall:1.45,keep:true,tip:[.13,.078,.050],feather:[.070,.041,.027]}),
 mule:kind(['#8b5d3c','#241b17'],[.022,.0175,.0155],{tall:1.56,up:true,core:[.020,.016,.0145]}),
 nezperce:kind(['#d3a75e','#c6a678'],[.50,.39,.23],{tall:1.57,short:true,mark:'appaloosa',tip:[.66,.55,.37]}),
 sorraia:kind(['#9a948b','#1f1b1a'],[.022,.0195,.0185],{tall:1.46,mark:'dun',tip:[.11,.100,.092]}),
 // The five with the wings of real birds: what their feathers wear stays under every colour, like a zorse's stripes (keep), and what is white stays white (whites).
 barnowl:kind(['#c69a62','#efe5cd'],[.72,.665,.55],{tall:1.58,keep:true,whites:true,tip:[.80,.755,.65],feather:[.86,.82,.73]}),
 kingfisher:kind(['#1f5a72','#143a4c'],[.0095,.034,.056],{tall:1.46,keep:true,whites:true,tip:[.030,.165,.235],finish:'silver'}),
 jaywing:kind(['#a67d6d','#241f20'],[.0165,.0145,.0150],{tall:1.55,keep:true,whites:true,tip:[.060,.050,.050]}),
 goldfinch:kind(['#a07650','#221e1b'],[.0170,.0140,.0125],{tall:1.42,keep:true,whites:true,tip:[.50,.29,.045]}),
 swallow:kind(['#1f2a48','#161b2c'],[.0100,.0135,.0290],{tall:1.61,keep:true,whites:true,tip:[.020,.030,.066],finish:'silver'}),
 // The five with butterfly wings (butterfly-wings.js), kept in the same way.
 monarch:kind(['#a24d1f','#1b1512'],[.0150,.0115,.0100],{tall:1.56,keep:true,whites:true,tip:[.50,.150,.020]}),
 swallowtail:kind(['#cda95f','#1c1714'],[.0150,.0125,.0110],{tall:1.58,keep:true,whites:true,tip:[.60,.42,.105]}),
 peacockeye:kind(['#853021','#2a1518'],[.030,.012,.013],{tall:1.52,keep:true,whites:true,tip:[.095,.120,.420]}),
 morpho:kind(['#1a3f86','#1d5fc0'],[.0095,.055,.240],{tall:1.60,keep:true,whites:true,tip:[.045,.300,.760],finish:'silver'}),
 lunamoth:kind(['#b8c1a6','#dbe6c6'],[.60,.70,.48],{tall:1.54,keep:true,whites:true,tip:[.80,.86,.66],feather:[.52,.33,.35]}),
 zorse:kind(['#a47d58','#3a2a20'],[.050,.0283,.0137],{tall:1.46,keep:true,up:true,core:[.030,.017,.0082],tip:[.30,.170,.081]}),
});
/** The young ones: light foals of riding horses and winged horses, sturdy ones of ponies and heavy horses. A foal has a shape of its own
 * (tools/akhal/breeds.py, FOAL) and the coat of his breed. His body is as tall as his breed's: whoever sets him down makes him smaller. */
const STURDY=new Set(['chestnut','haflinger','iceland','welsh','fjord','connemara','dales','vanner','percheron','shire','clyde','suffolk','belgian','highland','exmoor','blackforest','noriker','przewalski','americancream','ardennes','chincoteague','yakut','boulonnais','breton','finnhorse','drumhorse','poa','konik','merens','hucul','comtois','newfoundland','mongolian']);
const LIKE_NO_HORSE={donkey:'foal-donkey',poitou:'foal-donkey',mule:'foal-donkey',zebra:'foal-zebra'};
export const foalShapeOf=shape=>LIKE_NO_HORSE[shape]||(STURDY.has(shape)?'foal-sturdy':'foal');
/** Which of these bodies a row of the catalogue stands on: its own breed, or the one it borrows. */
export const breedShapeOf=(key,row)=>BREED_KINDS[key]?key:BREED_KINDS[row?.foundation]?row.foundation:null;
/** Coats painted anew since: only these are fetched again by whoever has been here before. */
const PAINTED=Object.fromEntries(['grey','percheron','connemara','iceland','rockymtn','welsh','haflinger','belgian','tennesseewalker','coat-liver','coat-champagne','coat-rosegrey','coat-pinto-grey','coat-flax'].map(k=>[k+'.webp','2']));
// the heavy horses and the ponies got bodies of their own, and most of them a new coat
for(const k of ['shire','clyde','percheron','belgian','suffolk','vanner','chestnut','welsh','iceland','fjord','haflinger','connemara','dales'])PAINTED[k+'.bin']=PAINTED[k+'.webp']='3';
const at=(name,ending)=>{const u=new URL(`./models/akhal/breeds/${name}.${ending}`,import.meta.url);u.searchParams.set('build',PAINTED[name+'.'+ending]||BREEDS_BUILD);return u.href;};
export const breedCoatFile=name=>at(name,'webp');

const files=new Map();
/** The file of a breed: {head, bytes}. */
export function readBreed(name){
 if(!files.has(name))files.set(name,fetch(at(name,'bin')).then(r=>{if(!r.ok)throw Error('Breed shape missing: '+name+' '+r.status);return r.arrayBuffer();}).then(bytes=>{const n=new DataView(bytes).getUint32(0,true);return {head:JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,4,n))),bytes,from:4+n};}).catch(e=>{files.delete(name);throw e;}));
 return files.get(name);
}
/** Puts the breed on a copy of the shared horse, `scene`: points, normals, bones and hair of his own, everything else shared. */
export function wearBreed(THREE,scene,{head,bytes,from}){
 const plain=n=>n.replace(/[.\s]/g,''),numbers=(Type,o,n)=>new Type(bytes,from+o,n);
 const places=p=>{const n=p.count,q=numbers(Uint16Array,p.position.at,n*3),out=new Float32Array(n*3),{lo,step}=p.position;for(let i=0;i<n;i++)for(let c=0;c<3;c++)out[i*3+c]=lo[c]+q[i*3+c]*step[c];return new THREE.BufferAttribute(out,3);};
 const ways=p=>{const q=numbers(Int16Array,p.normal,p.count*3),out=new Float32Array(q.length);for(let i=0;i<q.length;i++)out[i]=q[i]/32767;return new THREE.BufferAttribute(out,3);};
 const meshes=[];scene.traverse(o=>{if(o.isSkinnedMesh)meshes.push(o);});const body=meshes.find(o=>o.name==='AkhalBody'),bones=body.skeleton.bones,point=places(head.parts.AkhalBody),normal=ways(head.parts.AkhalBody);
 for(const o of meshes){
  const old=o.geometry,g=new THREE.BufferGeometry();g.name=o.name+' '+head.name;
  if(o.name==='ProudHair'){
   const p=head.parts.ProudHair,n=p.count,put=(name,Type,at,size,norm=false)=>g.setAttribute(name,new THREE.BufferAttribute(numbers(Type,at,n*size),size,norm));
   g.setAttribute('position',places(p));put('normal',Int8Array,p.normal,4,true);put('tangent',Int8Array,p.tangent,4,true);put('uv',Uint16Array,p.uv,2,true);put('skinIndex',Uint8Array,p.joints,4);put('skinWeight',Uint8Array,p.weights,4,true);put('_hang',Uint8Array,p.hang,2);if(p.band!==undefined)put('akBand',Uint8Array,p.band,1,true);
   g.setIndex(new THREE.BufferAttribute(numbers(p.wide?Uint32Array:Uint16Array,p.index,p.corners),1));o.userData={...o.userData,middle:p.middle,far:p.far};
  }else{
   const skin=o.name.startsWith('AkhalBody'),p=head.parts[skin?'AkhalBody':o.name];if(old.attributes.position.count!==p.count)throw Error('Breed shape does not fit: '+head.name+' '+o.name);
   for(const [k,a]of Object.entries(old.attributes))g.setAttribute(k,a);g.setAttribute('position',skin?point:places(p));g.setAttribute('normal',skin?normal:ways(p));g.setIndex(old.index);
   // Markings are painted by the places of the shared horse, so they sit on the same spot of every body.
   if(skin)g.setAttribute('akAt',old.attributes.position);
  }
  g.computeBoundingBox();g.computeBoundingSphere();o.geometry=g;
 }
 bones.forEach((b,i)=>{const v=head.bones[i];b.position.fromArray(v);b.quaternion.fromArray(v,3).normalize();b.updateMatrix();});
 scene.updateMatrixWorld(true);const inverses=bones.map(b=>new THREE.Matrix4().multiplyMatrices(new THREE.Matrix4().copy(b.matrixWorld).invert(),body.matrixWorld)),skeleton=new THREE.Skeleton(bones,inverses);
 for(const o of meshes)o.bind(skeleton,o.bindMatrix);return scene;
}
