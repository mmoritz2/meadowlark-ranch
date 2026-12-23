/* The gifts of level 35, 40, 45 and 50: given once to every horse, also to one that was above long before;
   a way of standing whose hooves stay where they stood; a braid that lies on the neck and bends with it. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import * as THREE from '../assets/vendor/three/build/three.module.js';
import {LEVELS,TITLES,dueGifts,giveGifts,giftLetter,fittingTitle,titleOf,restsLeg,hasGoldPlate} from '../assets/features/level-gifts.js';
import {restingLegPose,standLayer} from '../assets/features/horse-stand.mjs';
import {createCrestBraid,tuckMane} from '../assets/native-braid.mjs';
import {loadNativeHorseFixture} from './test-native-horse-actions.mjs';

const stats=(speed,stamina,jump,accel,agility)=>({speed,stamina,jump,accel,agility});
const horse=(id,level,more={})=>({id,name:'H'+id,level,stats:stats(3,4,9,2,1),...more});
const again=s=>JSON.parse(JSON.stringify(s));

test('nothing below level 35, one gift at each step',()=>{
 const s={horses:[horse(1,34)]};assert.deepEqual(giveGifts(s),[]);assert.equal(s.horses[0].lvGift,undefined);
 for(const level of LEVELS){s.horses[0].level=level;const news=giveGifts(s,level);assert.deepEqual(news.map(n=>n.gifts),[[level]]);assert.deepEqual(giveGifts(again(s)),[],'a reload gives nothing');}
 assert.deepEqual(Object.keys(s.horses[0].lvGift).map(Number),LEVELS);
});
test('horses that stood above long before get everything once, and lose nothing',()=>{
 const old={horses:[horse(1,50,{hair:{mane:'roached',tail:'plait'},acc:{legs:'wraps-white'}}),horse(2,41),horse(3,12),horse(4,36,{foal:true}),{id:5,name:'Egg',egg:true,level:50}],inbox:[]};
 const before=again(old),news=giveGifts(old,1000);
 assert.deepEqual(news.map(n=>[n.id,n.gifts]),[[1,[35,40,45,50]],[2,[35,40]],[4,[35]]]);
 for(const [i,h]of old.horses.entries())for(const k of Object.keys(before.horses[i]))assert.deepEqual(h[k],before.horses[i][k],'nothing of the horse is changed: '+k);
 let s=old;for(let n=0;n<5;n++){s=again(s);assert.deepEqual(giveGifts(s,5000+n),[]);}
 assert.equal(s.horses[0].lvGift[50],1000,'the day it was given stays');
});
test('one letter for the whole stable, in plain words',()=>{
 assert.equal(giftLetter([]),null);
 const one=giftLetter(giveGifts({horses:[horse(1,45,{lvGift:{35:1,40:1}})]}));assert.match(one.title,/A gift for H1/);assert.match(one.body,/a new way of standing/);assert.doesNotMatch(one.body,/braid/);
 const many=giftLetter(giveGifts({horses:Array.from({length:12},(_,i)=>horse(i,50))}));assert.match(many.title,/12 horses/);assert.match(many.body,/And 4 more/);assert.ok(many.body.length<1400);
});
test('the title follows the strongest stat; equal stats do not make a stable of the same title',()=>{
 assert.equal(fittingTitle(horse(1,40)),'jump');assert.equal(fittingTitle(horse(1,40,{stats:stats(3,9,4,2,1)})),'stamina');
 const all=Array.from({length:40},(_,i)=>fittingTitle(horse('h'+i,50,{stats:stats(10,10,10,10,10)})));assert.ok(new Set(all).size>=4);
 assert.equal(fittingTitle(horse('h7',50,{stats:stats(10,10,10,10,10)})),fittingTitle(horse('h7',50,{stats:stats(10,10,10,10,10)})));
 const h=horse(1,40);assert.equal(titleOf(h),'');giveGifts({horses:[h]});assert.equal(titleOf(h),TITLES.jump);h.title='none';assert.equal(titleOf(h),'');giveGifts({horses:[h]});assert.equal(titleOf(h),'','a title put away stays away');
 assert.equal(fittingTitle({}),fittingTitle({}));
});
test('standing and plate only for those who have them; standing can be switched off',()=>{
 const h=horse(1,50);assert.equal(restsLeg(h),false);assert.equal(hasGoldPlate(h),false);giveGifts({horses:[h]});assert.equal(restsLeg(h),true);assert.equal(hasGoldPlate(h),true);h.stand='plain';assert.equal(restsLeg(h),false);
});
test('the resting leg: the toe on the ground, the carrying hoof where it stood',()=>{
 for(const kind of ['bay','white']){
  const {root,body}=loadNativeHorseFixture(new URL('../review/native-trot-reference-kit/'+kind+'/model.glb',import.meta.url));
  const bones=[];root.traverse(o=>{if(o.isBone)bones.push([o,o.quaternion.clone(),o.position.clone()]);});
  const {deltas,report}=restingLegPose({THREE,root,body});
  for(const [o,q,p]of bones){assert(o.quaternion.equals(q));assert(o.position.equals(p));}
  assert(Math.abs(report.toeLift)<.002,kind+' toe on the ground '+report.toeLift);assert(report.slide<.002,kind+' carrying hoof '+report.slide);assert(report.toeAside<.002);
  assert(report.hipDrop>.02&&report.hipDrop<.07,kind+' the hip sinks '+report.hipDrop);assert(report.heelLift>.05*report.size);
  assert(deltas.every(([n,q])=>root.getObjectByName(n)&&Math.abs(q.length()-1)<1e-6));
  assert(!deltas.some(([n])=>/spine|pelvis|saddle|hand|finger|arm/.test(n)),'the saddle and the forelegs are left alone');
 }
});
test('the pose comes softly after a while, goes before the first step, and leaves no trace',()=>{
 const {root,body}=loadNativeHorseFixture(new URL('../review/native-trot-reference-kit/bay/model.glb',import.meta.url)),pose=restingLegPose({THREE,root,body}),layer=standLayer({THREE,root,pose});
 const bone=root.getObjectByName('upperleg_l_0405'),rest=bone.quaternion.clone();
 let t=0,last=0,step=0;while(t<2.3){assert.equal(layer.update(1/60,true),0);t+=1/60;}assert(bone.quaternion.equals(rest));
 while(t<6){const w=layer.update(1/60,true);step=Math.max(step,w-last);last=w;t+=1/60;}assert.equal(last,1);assert(step<.02);
 const held=bone.quaternion.clone();for(let i=0;i<600;i++)layer.update(1/60,true);assert(bone.quaternion.angleTo(held)<1e-6,'a joint the animation does not write is not turned further and further');
 bone.quaternion.copy(rest);layer.update(1/60,true);assert(bone.quaternion.angleTo(held)<1e-6,'and one it writes every frame looks the same');
 let n=0;while(layer.update(1/60,false)>0)n++;assert(n<=18,'out within a third of a second: '+n);assert(bone.quaternion.angleTo(rest)<1e-6);
});
test('the running braid lies on the crest and bends with the neck',()=>{
 const {root,body}=loadNativeHorseFixture(new URL('../review/native-trot-reference-kit/white/model.glb',import.meta.url)),scene=new THREE.Group();scene.scale.setScalar(1.1);scene.position.set(3,1,5);scene.rotation.y=.7;scene.add(root);scene.updateMatrixWorld(true);
 const count=root.children.length,b=createCrestBraid({THREE,rig:{scene,skin:body},hair:'#332214'}),m=b.group,g=m.geometry;
 assert(g.index.count/3<6000);assert(b.length>.5&&b.length<1.2);for(const a of Object.values(g.attributes))assert([...a.array].every(Number.isFinite));
 const v=new THREE.Vector3(),inv=scene.matrixWorld.clone().invert(),at=(mesh,i)=>mesh.getVertexPosition(i,new THREE.Vector3()).applyMatrix4(mesh.matrixWorld).applyMatrix4(inv);
 const skinAt=[];for(let i=0;i<body.geometry.attributes.position.count;i++)skinAt.push(at(body,i));
 const gap=()=>{let worst=0;for(let i=0;i<g.attributes.position.count;i+=37){const p=at(m,i);let best=9;for(const s of skinAt)best=Math.min(best,s.distanceToSquared(p));worst=Math.max(worst,Math.sqrt(best));}return worst;};
 const flat=gap();assert(flat<.075,'close to the neck '+flat);
 root.getObjectByName('neck_03_016').rotateX(.35);root.getObjectByName('neck_01_014').rotateX(.25);root.updateMatrixWorld(true);m.skeleton.update();
 for(let i=0;i<skinAt.length;i++)skinAt[i].copy(at(body,i));const bent=gap();assert(bent<.085,'and with the neck bent '+bent);
 b.dispose();assert.equal(root.getObjectByName('Running braid'),undefined);assert.equal(root.children.length,count);
});
test('the braided mane no longer hangs down the neck, and comes back whole',()=>{
 // three locks of four corners: on the neck, on the forehead, on the tail
 const bones=['neck_03_016','head_end_027','tail_02_0368'].map(n=>{const b=new THREE.Bone();b.name=n;return b;}),g=new THREE.BufferGeometry(),scene=new THREE.Group();
 g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(36),3));g.setAttribute('skinIndex',new THREE.BufferAttribute(Uint16Array.from({length:48},(_,i)=>i%4?0:Math.floor(i/16)),4));g.setAttribute('skinWeight',new THREE.BufferAttribute(Float32Array.from({length:48},(_,i)=>i%4?0:1),4));
 g.setIndex([0,1,2,2,1,3,4,5,6,6,5,7,8,9,10,10,9,11]);
 const hair=new THREE.SkinnedMesh(g,new THREE.MeshBasicMaterial());hair.add(...bones);hair.bind(new THREE.Skeleton(bones));scene.add(hair);
 let thrown=0;g.addEventListener('dispose',()=>thrown++);
 const down=tuckMane({THREE,rig:{scene,skin:null,profile:{hairVertexCount:12}}});
 assert.deepEqual([...hair.geometry.index.array],[4,5,6,6,5,7,8,9,10,10,9,11],'forelock and tail stay');assert.equal(hair.geometry.attributes.position,g.attributes.position,'and still sway with the same points');
 hair.geometry.setAttribute('dye',new THREE.BufferAttribute(new Float32Array(12),1));
 down();assert.equal(hair.geometry,g);assert.equal(g.index.count,18);assert.ok(g.attributes.dye,'a colour chosen meanwhile stays');assert.equal(thrown,0);
 assert.doesNotThrow(tuckMane({THREE,rig:{scene,profile:{}}}));
});
test('the game carries the package, and the braid is open to a horse that was given it',()=>{
 const read=f=>fs.readFileSync(new URL('../assets/'+f,import.meta.url),'utf8');
 assert.match(read('features/index.js'),/trainingDrills,levelGifts[,\]]/);assert.match(read('features/mastery-style.js'),/gifted=\(h,part,d\)=>part==='mane'&&d\.id==='braid'&&!!h\.lvGift\?\.\[35\]/);
 assert.doesNotMatch(read('features/level-gifts.js'),/localStorage/);
});
