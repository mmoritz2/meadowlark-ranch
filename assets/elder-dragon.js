/* The elder build: a heavier, older dragon made from the CC BY 4.0 European Dragon (Regina Cachoa).
 *
 * elder-shape.bin holds only our own sculpting, never the creator's data: how far each vertex of that
 * mesh moves, the matching normals, and the faces of the antlers re-used as two long swept horns.
 * Same vertex count, triangle count, skeleton, weights, clips, UVs and textures as the source, so it
 * costs exactly what the source costs and every animation, seat and breath anchor still fits. */
const shapes=new Map(),built=new WeakMap();
export function loadElderShape(url){
 const key=String(url);if(!shapes.has(key))shapes.set(key,fetch(url).then(r=>{if(!r.ok)throw Error('Dragon shape HTTP '+r.status);return r.arrayBuffer();}).catch(e=>{shapes.delete(key);throw e;}));
 return shapes.get(key);
}
export function applyElderShape(THREE,skin,buffer){
 const source=skin.geometry;if(built.has(source)){skin.geometry=built.get(source);return skin.geometry;}
 const head=new DataView(buffer),n=head.getUint32(4,true),horn=head.getUint32(8,true),faces=head.getUint32(12,true);
 if(head.getUint32(0,true)!==0x31444c4d||n!==source.attributes.position.count)throw Error('Dragon shape does not fit this mesh');
 let at=20;const take=(Type,count)=>{const a=new Type(buffer,at,count);at+=Math.ceil(a.byteLength/4)*4;return a;};
 const move=take(Int16Array,n*3),normal=take(Int8Array,n*4),hornUv=take(Float32Array,horn*3),hornAt=take(Uint16Array,horn),faceAt=take(Uint16Array,faces),face=take(Uint16Array,faces*3);
 const g=source.clone(),p=g.attributes.position,q=g.attributes.normal,uv=g.attributes.uv,si=g.attributes.skinIndex,sw=g.attributes.skinWeight,index=g.index,bone=head.getUint32(16,true);
 for(let i=0;i<n;i++){p.setXYZ(i,p.getX(i)+move[i*3]/4096,p.getY(i)+move[i*3+1]/4096,p.getZ(i)+move[i*3+2]/4096);q.setXYZ(i,normal[i*4]/127,normal[i*4+1]/127,normal[i*4+2]/127);}
 for(let i=0;i<horn;i++){uv.setXY(hornAt[i],hornUv[i*3],hornUv[i*3+1]);si.setXYZW(hornAt[i],bone,0,0,0);sw.setXYZW(hornAt[i],1,0,0,0);}
 for(let i=0;i<faces;i++)for(let k=0;k<3;k++)index.setX(faceAt[i]*3+k,face[i*3+k]);
 for(const a of [p,q,uv,si,sw,index])a.needsUpdate=true;
 g.computeBoundingBox();g.computeBoundingSphere();built.set(source,g);skin.geometry=g;return g;
}
