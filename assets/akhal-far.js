/* A horse far away: a few thousand triangles without bones, moved by six poses taken from the real horse (four of his walk, standing,
 * grazing), so that a herd on the next hill costs next to nothing. world-horse-lod.mjs decides who is shown so and moves them.
 *
 * Every breed is baked once, in small steps between two pictures; what colour a horse has is said by his own materials. */
import {hangingPoint} from './akhal-hair.js?v=living-sky-1';
import {FAR_COATS} from './akhal-far-coats.js?v=rider-level-1';
/** Triangles of mane and tail that are left; the hairs lie in the file so that the first ones cover him best. */
const HAIR=7200;
export const FAR_BYTES=14*1024*1024;

/** One small picture holds all coats (tools/akhal/far_coats.py), so a herd of many colours needs one picture and none of the large ones. */
let sheet=null;const coats=new Map();
const coatSheet=THREE=>sheet||(sheet=new THREE.TextureLoader().loadAsync(new URL('./models/akhal/far-coats.webp?v=10',import.meta.url).href).then(t=>{t.colorSpace=THREE.SRGBColorSpace;t.flipY=false;return t;}).catch(e=>{sheet=null;throw e;}));
function coatIn(all,name){
 if(coats.has(name))return coats.get(name);const i=FAR_COATS.names.indexOf(name),n=FAR_COATS.across;if(i<0)return null;
 // A copy is a window on the same picture: it must not be sent to the graphics chip once more.
 const sent=all.source.version,t=all.clone();all.source.version=sent;t.repeat.set(1/n,1/n);t.offset.set(i%n/n,Math.floor(i/n)/n);coats.set(name,t);return t;
}
/** The points that `corners` of `index` use, and a new index for them. */
function used(index,corners){
 const seen=new Map(),ids=[],next=new Uint16Array(corners);for(let i=0;i<corners;i++){const v=index.getX(i);let n=seen.get(v);if(n===undefined){n=ids.length;seen.set(v,n);ids.push(v);}next[i]=n;}
 return {ids,next};
}
/** Where the points `ids` are and which way they face, as the horse stands now. */
function pose(THREE,mesh,ids){
 const g=mesh.geometry.attributes,sk=mesh.skeleton,B=sk.boneMatrices,n=ids.length,P=new Float32Array(n*3),N=new Float32Array(n*3),p=new THREE.Vector3(),q=new THREE.Vector3(),skin=new THREE.Matrix4(),e=skin.elements,hang=g._hang;
 for(let i=0;i<n;i++){const v=ids[i];e.fill(0);for(let k=0;k<4;k++){const w=g.skinWeight.getComponent(v,k);if(!w)continue;const at=g.skinIndex.getComponent(v,k)*16;for(let c=0;c<16;c++)e[c]+=B[at+c]*w;}
  skin.premultiply(mesh.bindMatrixInverse).multiply(mesh.bindMatrix);
  if(hang&&hang.getY(v)<.5)hangingPoint(THREE,mesh,v,p,null);else p.fromBufferAttribute(g.position,v).applyMatrix4(skin);
  q.fromBufferAttribute(g.normal,v).transformDirection(skin);p.toArray(P,i*3);q.toArray(N,i*3);}
 return [new THREE.BufferAttribute(P,3),new THREE.BufferAttribute(N,3)];
}
/** `inst`: a dressed horse nobody sees; `motion`: his movement; `rest()`: comes back when the next picture has been drawn. */
export async function bakeAkhalFar({THREE,inst,motion,hair,colours,rest=async()=>{}}){
 const skin=inst.skin,levels=skin.geometry.userData.akhalLevels,far=(levels?.at(-1)||skin.geometry).index,rows=[],all=await coatSheet(THREE);
 for(const [mesh,index,corners]of [[skin,far,far.count],[hair,hair.geometry.index,Math.min(hair.geometry.index.count,HAIR*3)]]){
  const {ids,next}=used(index,corners),g=new THREE.BufferGeometry(),uv=mesh.geometry.attributes.uv,at=new Float32Array(ids.length*2);ids.forEach((v,i)=>{at[i*2]=uv.getX(v);at[i*2+1]=uv.getY(v);});
  g.setAttribute('uv',new THREE.BufferAttribute(at,2));g.setIndex(new THREE.BufferAttribute(next,1));g.morphTargetsRelative=false;g.morphAttributes={position:[],normal:[]};rows.push({source:mesh,ids,geometry:g,name:mesh.name,userData:{}});
 }
 const take=()=>{inst.scene.updateMatrixWorld(true);for(const k of new Set(rows.map(r=>r.source.skeleton)))k.update();for(const r of rows){const [p,n]=pose(THREE,r.source,r.ids);r.geometry.morphAttributes.position.push(p);r.geometry.morphAttributes.normal.push(n);}};
 const walk=inst.profile.nativeGaits.walk,time=walk.durationS;await rest();
 motion.set('walk',{speedMps:walk.nominalSpeedMps});motion.update(time,{rate:1});take();for(let i=1;i<4;i++){await rest();motion.update(time/4,{rate:1});take();}
 await rest();motion.set('rest');motion.update(1);take();
 await rest();if(!motion.startAction('graze',{elapsedS:2.88}))throw Error('Far horse: no grazing');motion.update(.22);take();
 let bytes=0,triangles=0,vertices=0;
 for(const r of rows){const g=r.geometry;g.setAttribute('position',g.morphAttributes.position[4].clone());g.setAttribute('normal',g.morphAttributes.normal[4].clone());r.matrix=r.source.matrixWorld.clone();g.computeBoundingBox();g.computeBoundingSphere();r.sourceBounds=g.boundingBox.clone();
  const n=r.ids.length;vertices+=n;triangles+=g.index.count/3;bytes+=n*(8+24+24*6+2*4*4*2*6)+g.index.array.byteLength;r.body=r.source===skin;delete r.source;delete r.ids;}
 const strands=hair.material.map,make=look=>{const c=colours(look);return rows.map(r=>r.body?new THREE.MeshStandardMaterial({name:'Far coat',map:coatIn(all,c.paint),color:c.coat,roughness:.62,envMapIntensity:.7}):new THREE.MeshStandardMaterial({name:'Far hair',map:strands,alphaTest:.22,side:THREE.DoubleSide,color:c.hair,roughness:.6,envMapIntensity:.5}));};
 make({}).forEach((m,i)=>{rows[i].material=m;});
 return {akhal:true,rows,make,profile:{...inst.profile},duration:time,nominalSpeedMps:walk.nominalSpeedMps*inst.scene.scale.x,residentBytes:bytes*2,baseBytes:bytes,morphBytes:0,packedBytes:0,triangles,vertices,targets:6,geometryCount:rows.length,dispose(){for(const r of rows){r.geometry.dispose();r.material.dispose();}}};
}
