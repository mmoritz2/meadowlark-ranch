/* Horses of one body share what was measured and cut for the first of them, and nobody waits for a saddle in one long
   breath. This checks, without a browser:
   - the second horse in the same tack is dressed without measuring or cutting anything again, and looks the same
   - a horse that is grazing, walking or lying down is measured as it stood when it was put together
   - a horse keeps what it wears until all of its new tack is ready, and a change of mind leaves nothing half done
   - tack nobody wears leaves the graphics card but is still there for the next horse; tack still worn stays
   - work between the pictures keeps to its time, takes the nearest horse first and survives a job that fails
     node tools/test-tack-shared.mjs */
import assert from 'node:assert/strict';
import {T as THREE,nativeActor} from './native-starter-tack-fixture.mjs';
import {createTackCollection,tackCollectionSteps,cutTackAhead} from '../assets/tack-collection-models.js';
import {createSlices} from '../assets/work-slices.mjs';
import {TACK_PIECES} from '../assets/tack-collection.mjs';
import {readFileSync} from 'node:fs';
// the very module the fitting works with: a basic saddle is known by being that object
const basics=readFileSync(new URL('../assets/tack-collection-models.js',import.meta.url),'utf8').match(/basic-riding-tack\.mjs[^']*/)[0],{BASIC_RIDING_TACK}=await import('../assets/'+basics);
const ids=[...new Set(TACK_PIECES.map(p=>p.collectionId))],set=id=>Object.fromEntries(TACK_PIECES.filter(p=>p.collectionId===id).map(p=>[p.slot,p]));
const standing=scene=>{const nodes=[];scene.traverse(o=>{if(o!==scene)nodes.push(o);});const at=new Float64Array(nodes.length*10);nodes.forEach((o,i)=>{o.position.toArray(at,i*10);o.quaternion.toArray(at,i*10+3);o.scale.toArray(at,i*10+7);});return{nodes,at};};
const first=nativeActor();first.rig.standing=standing(first.scene);
const horse=(x=0)=>{const a=nativeActor();a.rig.skin.geometry=first.rig.skin.geometry;a.tack.geometry=first.tack.geometry;a.saddle.geometry=first.saddle.geometry;a.rig.standing=standing(a.scene);a.mount.position.set(x,2,-x*.7);a.mount.rotation.y=x;a.mount.updateMatrixWorld(true);return a;};
const wear=(a,designs,more={})=>createTackCollection({THREE,rig:a.rig,mount:a.mount,equippedDesigns:designs,...more});
const shapes=kit=>{const out=[];kit.group.traverse(o=>{if(o.isMesh)out.push(o.geometry);});return out;};
const pose=a=>{for(const b of a.rig.skin.skeleton.bones)if(/neck|spine|upperarm|upperleg/.test(b.name))b.rotateX(.25);a.scene.updateMatrixWorld(true);};
const steps=gen=>{let n=0,at;do{at=gen.next();n++;}while(!at.done);return {n,value:at.value};};
const same=(a,b,what)=>{assert.equal(a.length,b.length,what);for(let i=0;i<a.length;i++)if(a[i]!==b[i])assert.fail(what+' differs at '+i+': '+a[i]+' '+b[i]);};

const one=set(ids[0]),two={...BASIC_RIDING_TACK,saddle:set(ids[4]).saddle};
{ // the second horse
 const a=wear(first,one),b=horse(3),t=steps(tackCollectionSteps({THREE,rig:b.rig,mount:b.mount,equippedDesigns:one,patient:true})),A=shapes(a),B=shapes(t.value);
 assert(t.n<8,'nothing is measured or cut for the second horse, it took '+t.n+' steps');
 assert.equal(A.length,B.length);assert.equal(A.filter((g,i)=>g===B[i]).length,A.length-1,'every shape but the hidden source reins is shared');
 const own=[];t.value.group.traverse(o=>{if(o.isMesh)own.push(o.material);});a.group.traverse(o=>{if(o.isMesh)assert(!own.includes(o.material),'each horse has materials of its own');});
 const gone=[];for(const g of A)g.addEventListener('dispose',()=>gone.push(g));
 t.value.dispose();assert.equal(gone.length,0,'the first horse keeps its tack when the second is sold');
 a.dispose();assert.equal(new Set(gone).size,A.length,'tack nobody wears leaves the graphics card');
 const c=wear(horse(5),one,{ifCut:true});assert.equal(c.equipped,one,'and is still there for the next horse');assert.equal(shapes(c).filter((g,i)=>g===A[i]).length,A.length-1);c.dispose();
 const bare=wear(horse(6),two,{ifCut:true});assert.deepEqual(bare.equipped,{},'tack that is not ready yet is not waited for');assert.equal(shapes(bare).length,0);bare.dispose();
}
{ // a horse that moves: fitted fresh, in the pose it was put together in
 const still=nativeActor(),busy=nativeActor();for(const a of[still,busy])a.rig.standing=standing(a.scene);
 const plain=wear(still,two);pose(busy);const was=busy.rig.skin.skeleton.bones.map(b=>b.quaternion.toArray()).flat(),gen=tackCollectionSteps({THREE,rig:busy.rig,mount:busy.mount,equippedDesigns:two,patient:true});
 let at,n=0;do{at=gen.next();if(n++%40===0){busy.mount.position.x+=.7;busy.mount.updateMatrixWorld(true);}}while(!at.done);
 const A=shapes(plain),B=shapes(at.value);assert.equal(A.length,B.length);A.forEach((g,i)=>{for(const k in g.attributes)same(g.attributes[k].array,B[i].attributes[k].array,'a moving horse, '+k);});
 same(busy.rig.skin.skeleton.bones.map(b=>b.quaternion.toArray()).flat(),was,'and it goes on as it was moving');plain.dispose();at.value.dispose();
}
{ // changing the saddle
 const a=horse(1),kit=wear(a,one),before=shapes(kit),next=set(ids[7]);assert(!kit.ready(next));
 let gen=kit.applySteps(next),at;for(let i=0;i<60;i++)at=gen.next();assert(!at.done);assert.equal(kit.equipped,one);same(shapes(kit).map(g=>g.id),before.map(g=>g.id),'the old saddle stays on while the new one is cut');
 gen.return();assert.equal(kit.equipped,one,'a change of mind changes nothing');gen=kit.applySteps(two);while(!(at=gen.next()).done)assert.equal(kit.equipped,one);assert.equal(kit.equipped,two);assert(kit.ready(two));
 const names=[];kit.group.traverse(o=>{if(/^Collection /.test(o.name))names.push(o.name);});assert.deepEqual(names,['Collection saddle','Collection pad','Collection bridle']);
 assert(kit.stats.restingReins?.originalBasic,'a basic bridle has its reins');kit.apply({});assert.equal(shapes(kit).length,0);kit.dispose();assert(kit.disposed);
 const b=horse(2),empty=wear(b,{});const cut=steps(cutTackAhead({THREE,rig:b.rig,mount:b.mount,designs:set(ids[9])}));assert(cut.n>50);assert(empty.ready(set(ids[9])),'what was cut ahead is lying ready');empty.dispose();
}
{ // the work between the pictures
 let now=0;const clock=()=>now,log=[],job=function*(name,n,ms){for(let i=0;i<n;i++){now+=ms;log.push(name);yield;}},S=createSlices(clock);
 let far=9;S.add(job('far',6,3),{rank:()=>far,done:()=>log.push('far done')});S.add(job('near',3,3),{rank:()=>2});
 S.run(()=>10);assert.deepEqual(log,['near','near','near','far'],'the nearest first, and no longer than the time there is');
 S.add(function*(){yield;throw Error('a job that fails');}(),{rank:()=>1});const warn=console.warn;console.warn=()=>{};S.run(()=>4);console.warn=warn;assert.equal(S.jobs,1,'the others go on');
 let alive=true,dropped=false;S.add(job('never',1,1),{rank:()=>1,alive:()=>alive,dropped:()=>dropped=true});alive=false;S.run(()=>1);assert(!log.includes('never'));assert(dropped,'work for a horse that is gone is given up');
 log.length=0;while(S.busy)S.run(()=>Infinity);assert.equal(log.at(-1),'far done');
 const long=createSlices(clock);long.add(job('x',1,500),{rank:()=>1});long.add(job('y',1,5),{rank:()=>2});log.length=0;long.run(()=>10);assert.deepEqual(log,['x'],'after a long step the next job waits for the next picture');
}
console.log('ok   one body, one fit: shared, spread, and the same tack');
