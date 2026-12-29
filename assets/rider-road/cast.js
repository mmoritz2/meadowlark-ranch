/* A horse stands model for its statue: it is built out of sight, rears once, and what the sculptor sees at that moment is kept as a plain shape without any bones.
   After that the model is given back. Works for every horse of the game, with wings or without. */
export const createCaster=({G})=>{
 const T=G.THREE,H=G.horse,A=G.anim,v=new T.Vector3(),n=new T.Matrix4();let busy=null;
 const tack=o=>{for(let p=o;p;p=p.parent)if(p.userData?.tack||/tack|saddle|bridle|rein|girth|stirrup|headstall|halter/i.test(p.name||''))return true;return false;};
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 /** a mesh as it stands now, in the measure of `root`. In slices, so that nobody feels it */
 async function freeze(mesh,back){const g=mesh.geometry,p=g.attributes.position,out=new Float32Array(p.count*3);n.multiplyMatrices(back,mesh.matrixWorld);let t0=performance.now();
  for(let i=0;i<p.count;i++){mesh.isSkinnedMesh||mesh.morphTargetInfluences?mesh.getVertexPosition(i,v):v.fromBufferAttribute(p,i);v.applyMatrix4(n);out[i*3]=v.x;out[i*3+1]=v.y;out[i*3+2]=v.z;if(!(i&511)&&performance.now()-t0>5){await wait(12);t0=performance.now();}}
  return out;}
 function shape(mesh,at){const src=mesh.geometry,g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(at,3));if(src.attributes.uv)g.setAttribute('uv',src.attributes.uv.clone());
  if(src.index)g.setIndex(src.index.clone());const r=src.drawRange;if(r&&r.count!==Infinity)g.setDrawRange(r.start,r.count);g.computeVertexNormals();smooth(g);
  /* light on what looks up, dark in the folds and below: that is how a statue ages */
  const N=g.attributes.normal,c=new Float32Array(N.count*3);for(let i=0;i<N.count;i++){const up=N.getY(i)*.5+.5,k=.50+.58*up*up;c[i*3]=k;c[i*3+1]=k*(1.02-.03*up);c[i*3+2]=k*(1.05-.08*up);}g.setAttribute('color',new T.BufferAttribute(c,3));g.computeBoundingSphere();g.computeBoundingBox();return g;}
 /** seams of the skin have two points in one place: they share one direction */
 function smooth(g){const p=g.attributes.position,N=g.attributes.normal,m=new Map();for(let i=0;i<p.count;i++){const k=Math.round(p.getX(i)*4e3)+'|'+Math.round(p.getY(i)*4e3)+'|'+Math.round(p.getZ(i)*4e3),l=m.get(k);l?l.push(i):m.set(k,[i]);}
  for(const l of m.values()){if(l.length<2)continue;let x=0,y=0,z=0;for(const i of l){x+=N.getX(i);y+=N.getY(i);z+=N.getZ(i);}const d=Math.hypot(x,y,z)||1;for(const i of l)N.setXYZ(i,x/d,y/d,z/d);}}
 /** h: a horse of the save. Returns the parts of the statue, or null when its model does not come */
 async function cast(h,{pose='rear',second=1.55,speed=.001}={}){
  if(busy)return busy;return busy=(async()=>{const parts=H.makeHorse({colors:h.colors,seed:h.id,breed:h.breed}),ent={parts,pos:new T.Vector3(0,-60,0),heading:0,phase:0,rest:0};parts.group.name='Rider road | the model';parts.group.visible=false;parts.group.position.set(0,-60,0);G.scene.add(parts.group);
   const opts={breed:h.breed,bareback:true,foal:h.foal,horn:h.horn,wings:h.wings,coat:h.coat,dragon:h.dragon,seed:h.id,wild:true};
   try{for(let i=0;i<400&&(!ent.rig||ent.rigStandIn);i++){H.dressWithRig(ent,parts,h.colors,opts);await wait(ent.rig?120:60);}
    const rig=ent.rig;if(!rig)return null;if(G.small)rig.setAkhalLevel?.(1);const hero=rig.heroMotion,can=hero?.supportsAction?.(pose);for(let i=0;i<4;i++){A.tickRig(ent,.001,1/60,i/60);await wait(16);}
    if(speed>1)for(let t=0;t<second;t+=1/30){A.tickRig(ent,speed,1/30,t);if(performance.now()%7<1)await wait(8);}
    else if(can){hero.startAction(pose);for(let t=0;t<second;t+=1/30){A.tickRig(ent,.001,1/30,t);if(performance.now()%7<1)await wait(8);}}
    parts.group.updateWorldMatrix(true,true);const back=parts.group.matrixWorld.clone().invert(),grow=parts.group.scale.x||1,list=[];
    const meshes=[];parts.group.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||!o.geometry?.attributes?.position||tack(o))return;for(let p=o;p&&p!==parts.group;p=p.parent)if(!p.visible)return;const m=[].concat(o.material)[0];if(!m||m.visible===false||m.transparent&&m.opacity<.2||/lash|tongue/i.test(o.name))return;meshes.push(o);});
    for(const o of meshes){const at=await freeze(o,back);if(grow!==1)for(let i=0;i<at.length;i++)at[i]*=grow;const m=[].concat(o.material)[0];list.push({geometry:shape(o,at),hair:m.alphaTest>0&&m.map?m.map:null,name:o.name});await wait(16);}
    let low=1e9;for(const p of list)if(!p.hair)low=Math.min(low,p.geometry.boundingBox.min.y);for(const p of list)p.geometry.translate(0,-low,0);
    return list;
   }catch(e){console.warn('statue',e);return null;}finally{try{G.ranchSys.disposeHorseEnt(ent);}catch(e){G.scene.remove(parts.group);}}})().finally(()=>{busy=null;});}
 return {cast,get busy(){return !!busy;}};
};
