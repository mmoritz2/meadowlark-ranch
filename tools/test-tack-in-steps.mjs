/* The stall menu dresses its copy of a horse while the ranch runs, so the tack is fitted there in small steps
   (tackCollectionSteps). This checks that the steps give exactly the tack the ranch fits in one go, vertex for vertex and
   colour for colour, and that no single step is a large part of the whole.
     node tools/test-tack-in-steps.mjs */
import assert from 'node:assert/strict';
import {T as THREE,nativeActor} from './native-starter-tack-fixture.mjs';
import {createTackCollection,tackCollectionSteps} from '../assets/tack-collection-models.js';
import {TACK_PIECES} from '../assets/tack-collection.mjs';
import {BASIC_RIDING_TACK} from '../assets/basic-riding-tack.mjs';
const other=process.argv[2]&&(await import(process.argv[2])).createTackCollection;   // an earlier version of the file, to compare the fit in one go with
const set=id=>Object.fromEntries(TACK_PIECES.filter(p=>p.collectionId===id).map(p=>[p.slot,p]));
const ids=[...new Set(TACK_PIECES.map(p=>p.collectionId))],rainbow=TACK_PIECES.find(p=>p.design.rainbow)?.collectionId,premium=TACK_PIECES.find(p=>p.design.premiumTheme)?.collectionId;
const cases={basic:BASIC_RIDING_TACK,nothing:{},'only a bridle':{bridle:set(ids[1]).bridle},[ids[0]]:set(ids[0]),[ids[5]]:set(ids[5]),rainbow:set(rainbow),premium:set(premium),'basic under a long mane':BASIC_RIDING_TACK,'a set under a long mane':set(ids[0])};
const same=(a,b,what)=>{assert.equal(a.length,b.length,what+' length');for(let i=0;i<a.length;i++)if(!Object.is(a[i],b[i])&&!(a[i]===b[i]))assert.fail(what+' differs at '+i+': '+a[i]+' '+b[i]);};
const meshes=kit=>{const out=[];kit.group.traverse(o=>{if(o.isMesh)out.push(o);});return out;};
function compare(a,b,name){
 const A=meshes(a),B=meshes(b);assert.deepEqual(B.map(m=>m.name),A.map(m=>m.name),name+': the same pieces in the same order');
 A.forEach((m,i)=>{const n=B[i],w=name+', '+m.name.slice(0,40);assert.equal(n.parent.name,m.parent.name);assert.deepEqual(n.userData.partRanges,m.userData.partRanges);assert.equal(n.visible,m.visible);same(m.matrix.elements,n.matrix.elements,w+' place');
  assert.deepEqual(Object.keys(n.geometry.attributes).sort(),Object.keys(m.geometry.attributes).sort());for(const k in m.geometry.attributes)same(m.geometry.attributes[k].array,n.geometry.attributes[k].array,w+' '+k);same(m.geometry.index.array,n.geometry.index.array,w+' index');
  const [p,q]=[m.material,n.material];assert.equal(q.color.getHex(),p.color.getHex());assert.equal(q.roughness,p.roughness);assert.equal(q.metalness,p.metalness);assert.equal(q.side,p.side);for(const k of['map','bumpMap']){assert.equal(!!q[k],!!p[k]);if(p[k]?.image?.data)same(p[k].image.data,q[k].image.data,w+' '+k);}});
 assert.deepEqual(b.stats,a.stats,name+': the same numbers');}
/* a horse with a long loose mane (the pegasus): some of the skin over the neck stands in for the hair */
const actor=name=>{const a=nativeActor();if(!/long mane/.test(name))return a;const skin=a.rig.skin,geo=skin.geometry.clone();geo.userData={nativeReinOverMane:.07};const mane=new THREE.SkinnedMesh(geo,skin.material);mane.name='Mane';skin.parent.add(mane);mane.bind(skin.skeleton,skin.bindMatrix);mane.updateMatrixWorld(true);return a;};
const clock=()=>Number(process.hrtime.bigint())/1e6;
for(const [name,designs] of Object.entries(cases)){
 const a=actor(name),b=actor(name),c=actor(name);
 const t0=clock(),whole=createTackCollection({THREE,rig:a.rig,mount:a.mount,equippedDesigns:designs}),ms=clock()-t0;
 if(other)compare(other({THREE,rig:c.rig,mount:c.mount,equippedDesigns:designs}),whole,name+' (as before)');
 const steps=tackCollectionSteps({THREE,rig:b.rig,mount:b.mount,equippedDesigns:designs,patient:true}),times=[];let at;do{const s=clock();at=steps.next();times.push(clock()-s);}while(!at.done);
 compare(whole,at.value,name);
 const long=times.map((t,i)=>[t,i]).sort((x,y)=>y[0]-x[0]);console.log(name.padEnd(28),'in one go',ms.toFixed(0)+' ms; in steps',times.reduce((x,y)=>x+y,0).toFixed(0)+' ms,',times.length,'steps, longest',long.slice(0,5).map(x=>x[0].toFixed(1)+' (#'+x[1]+')').join(', '));
 if(name!=='nothing')assert(long[2][0]<ms*.2,name+': the steps are small beside the whole');
 /* a second copy of a horse that is already dressed shares the cut pieces, wears them the same, and lets go of them alone */
 if(name!=='nothing'){const d=actor(name);for(const k of['skin'])d.rig[k].geometry=a.rig[k].geometry;const more=tackCollectionSteps({THREE,rig:d.rig,mount:d.mount,equippedDesigns:designs,patient:true});let n=0,z;const s=clock();do{z=more.next();n++;}while(!z.done);
  compare(whole,z.value,name+' (copied)');const A=meshes(whole),D=meshes(z.value);assert(D.filter((m,i)=>m.geometry===A[i].geometry).length>=D.length-1,'the shapes are shared');assert(D.every((m,i)=>m.material!==A[i].material),'the materials are not');
  let gone=0;for(const m of A){m.geometry.addEventListener('dispose',()=>gone++);m.material.map?.addEventListener('dispose',()=>gone++);}z.value.dispose();assert.equal(gone,0,'the first horse keeps its tack');console.log('  copied in',(clock()-s).toFixed(0)+' ms,',n,'steps');}
 at.value.dispose();whole.dispose();assert.equal(b.mount.getObjectByName('FittedTackCollection'),undefined);
}
console.log('ok   the tack fitted in steps is the same tack');
