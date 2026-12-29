/* The rider's gestures: the list, the poses in between, that a hand arrives where it is meant to and comes back exactly, the reins in the other hand,
   and that everybody who has to know a gesture knows it. How they look is seen with tools/rider-gestures/shoot.cjs and qa-rider-gestures.cjs. */
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import * as T from '../assets/vendor/three/build/three.module.js';
import {FINGERS,GESTURES,gesturePose,createGestures} from '../assets/rider-gestures.mjs?v=1';
const src=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8'),near=(a,b,e,m)=>assert(Math.abs(a-b)<=e,m+': '+a+' '+b),IDS=Object.keys(GESTURES);

test('every gesture is written completely',()=>{
 assert(IDS.length>=29);
 for(const id of IDS){const g=GESTURES[id];assert(g.dur>=1.5&&g.dur<=6.5,id);let was=0;for(const [at,p] of g.keys){assert(at>was&&at<1,id);was=at;if(p)for(const s of ['r','l'])if(p[s]){for(const k of ['at','to','f','b'])assert(p[s][k].length===3&&p[s][k].every(Number.isFinite),id+k);assert(FINGERS[p[s].hand],id+' '+p[s].hand);}}
  assert(g.keys[0][1],id+' begins with a pose');
  if(g.free)assert(g.keys.every(([,p])=>!p?.l),id+': one hand stays with the reins, always the same one');}
 for(const [n,f] of Object.entries(FINGERS)){for(const k of 'imrp')assert.equal(f[k].length,3,n);assert.equal(f.t.length,4,n);}
});

test('it begins and ends in the rider\'s own pose and never jumps',()=>{
 for(const id of IDS){const g=GESTURES[id];
  for(const t of [0,g.dur]){const p=gesturePose(id,t);near(p.r.w+p.l.w,0,1e-6,id);near(Math.hypot(...p.back,...p.head),0,1e-6,id+' stands straight again');}
  let last=null;for(let t=0;t<=g.dur;t+=1/60){const p=gesturePose(id,t),now=[p.r.w,p.l.w,...(p.r.w>.99?p.r.at:[0,0,0]),...p.head,...p.back];assert(now.every(Number.isFinite),id);if(last){near(p.r.w,last[0],.2,id+' right hand');near(p.l.w,last[1],.2,id+' left hand');for(let i=5;i<11;i++)near(now[i],last[i],.14,id+' head and back');}last=now;}}
});

/* a body like the rider's: arms stretched out sideways, palms down, looking along +z */
function body(){
 const at={root:[0,0,0],pelvis:[0,.95,0],spine_01:[0,1.05,0],spine_02:[0,1.2,0],spine_03:[0,1.383,0],neck_01:[0,1.577,-.04],Head:[0,1.642,-.01]},up={pelvis:'root',spine_01:'pelvis',spine_02:'spine_01',spine_03:'spine_02',neck_01:'spine_03',Head:'neck_01'};
 for(const [s,k] of [['l',1],['r',-1]]){Object.assign(at,{['clavicle_'+s]:[k*.03,1.5,0],['upperarm_'+s]:[k*.147,1.5,-.03],['lowerarm_'+s]:[k*.392,1.5,-.04],['hand_'+s]:[k*.641,1.5,-.05],['thigh_'+s]:[k*.1,.93,0],['calf_'+s]:[k*.1,.5,0],['foot_'+s]:[k*.1,.08,0]});Object.assign(up,{['clavicle_'+s]:'spine_03',['upperarm_'+s]:'clavicle_'+s,['lowerarm_'+s]:'upperarm_'+s,['hand_'+s]:'lowerarm_'+s,['thigh_'+s]:'pelvis',['calf_'+s]:'thigh_'+s,['foot_'+s]:'calf_'+s});
  for(const [i,f] of ['index','middle','ring','pinky','thumb'].entries())for(let j=1;j<4;j++){at[f+'_0'+j+'_'+s]=[k*(.70+j*.025-(f==='thumb'?.05:0)),1.5,-.05+(f==='thumb'?.045:.03-i*.018)];up[f+'_0'+j+'_'+s]=j>1?f+'_0'+(j-1)+'_'+s:'hand_'+s;}}
 const bones={},root=new T.Group();for(const n in at){const b=bones[n]=new T.Bone();b.name=n;b.quaternion.setFromEuler(new T.Euler(n.length*.3,n.length*.7,n.length*1.1));}
 const world=n=>new T.Matrix4().compose(new T.Vector3(...at[n]),bones[n].userData.q||(bones[n].userData.q=bones[n].quaternion.clone()),new T.Vector3(1,1,1));   // every bone turned in some way of its own
 for(const n in at){const w=world(n),l=up[n]?world(up[n]).invert().multiply(w):w;l.decompose(bones[n].position,bones[n].quaternion,bones[n].scale);(up[n]?bones[up[n]]:root).add(bones[n]);}
 root.updateMatrixWorld(true);const mesh=new T.SkinnedMesh(new T.BufferGeometry(),new T.MeshBasicMaterial());mesh.bind(new T.Skeleton(Object.values(bones)),new T.Matrix4());return {root,bones,body:mesh,rain109:{}};
}
const place=(rig,n)=>rig.bones[n].getWorldPosition(new T.Vector3());
test('the hand arrives, the arm keeps its length, and afterwards every bone is where it was',()=>{
 const G=createGestures(T);
 for(const turned of [0,1.9]){const rig=body(),outer=new T.Group();outer.rotation.y=turned;outer.position.set(40,2,-7);outer.add(rig.root);outer.updateMatrixWorld(true);
  const before=Object.values(rig.bones).map(b=>b.quaternion.toArray()),len=place(rig,'upperarm_r').distanceTo(place(rig,'lowerarm_r'));
  for(const id of IDS){const away=G.apply(rig,id,GESTURES[id].dur*.5);assert(away&&away.r>=0&&away.r<=1&&away.l<=1,id);near(place(rig,'upperarm_r').distanceTo(place(rig,'lowerarm_r')),len,1e-6,id);
   for(const b of Object.values(rig.bones))assert(b.quaternion.toArray().every(Number.isFinite),id+' '+b.name);if(GESTURES[id].free)assert.equal(away.l,0,id);
   rig.ungesture();Object.values(rig.bones).forEach((b,i)=>b.quaternion.toArray().forEach((x,j)=>assert.equal(x,before[i][j],id+' comes back')));rig.root.updateMatrixWorld(true);}
  const local=n=>outer.worldToLocal(place(rig,n));
  G.apply(rig,'cheer',GESTURES.cheer.dur*.45);for(const s of 'lr')assert(local('hand_'+s).y>1.85,'both arms up');assert(local('hand_l').x>0&&local('hand_r').x<0,'each on its own side');rig.ungesture();rig.root.updateMatrixWorld(true);
  G.apply(rig,'point',GESTURES.point.dur*.5);{const h=local('hand_r');assert(h.z>.38,'the arm points forwards '+h.z);const f=local('middle_01_r').sub(h).normalize();assert(f.z>.9,'and the hand with it');}rig.ungesture();rig.root.updateMatrixWorld(true);
  G.apply(rig,'kiss',GESTURES.kiss.dur*.3);assert(local('hand_r').distanceTo(local('Head'))<.24,'the hand is at the mouth');rig.ungesture();
 }
});

test('who has to know a gesture knows it',()=>{
 const feature=src('assets/features/bond-personality-emotes.js'),table=feature.slice(feature.indexOf(' const RIDER_EMOTES={'),feature.indexOf(' const OWN_GESTURES=')),keys=[...table.matchAll(/^  ([a-z]+):\{label:'([^']+)',tier:'(free|earn)'/gm)].map(m=>[m[1],m[2],m[3]]);
 assert(keys.length>=28);for(const [k,label] of keys){assert(GESTURES[k]&&!GESTURES[k].of&&!GESTURES[k].own,k);assert(label.replace(/^[^\p{L}]+/u,'').length<=18,label);}assert.equal(new Set(keys.map(k=>k[1])).size,keys.length);
 for(const id of IDS)if(!GESTURES[id].of&&!GESTURES[id].own)assert(keys.some(k=>k[0]===id),id+' can be chosen');
 const pictures=JSON.parse('['+feature.match(/const GESTURE_PICTURES=\[([^\]]+)\]/)[1].replaceAll("'",'"')+']'),order=JSON.parse('['+src('tools/rider-gestures/shoot.cjs').match(/const ORDER=\[([^\]]+)\]/)[1].replaceAll("'",'"')+']');
 assert.deepEqual(pictures,order,'the pictures lie in the order the page thinks');assert.deepEqual([...pictures,'brush'].sort(),keys.map(k=>k[0]).sort());
 const shows=src('assets/features/phrase-bar.js').match(/const SHOWS=\{([^}]+)\}/)[1];for(const m of shows.matchAll(/(\d+):'([a-z]+)'/g))assert(GESTURES[m[2]],m[2]);
 assert(feature.includes("add('riderEmote',[...Object.keys(RIDER_EMOTES),...Object.keys(OWN_GESTURES)])"));
 const page=src('ranch3d.html');assert(page.indexOf("G.run('riderGesture',R,tm,dt)")>page.indexOf('if(R._sync)R._sync();'),'after the seat');assert.equal(src('assets/features/on-foot.js').split("G.run('riderGesture',R,t,dt)").length,3,'walking and sitting down');
 for(const f of ['assets/akhal-rider.js','assets/native-rider.js'])assert(/holds\?\.\[side\]/.test(src(f)),f+' gives the rein to the other hand');
});

test('the people of the valley wave back, clap for a dance and sometimes wave first',async()=>{
 const {ANSWER,residentHands,createWaveBack}=await import('../assets/wave-back.mjs?v=1');for(const [k,a] of Object.entries(ANSWER))assert(GESTURES[k]&&GESTURES[a],k+' '+a);
 const who=(id,x,z,o={})=>({def:{id},g:{position:{x,z},rotation:{y:0}},...o}),player={pos:{x:0,z:0},speed:0},list=[who('near',0,-8),who('sits',3,-9,{sit:1}),who('far',0,-60),who('scene',1,-7,{quiet:true}),who('horse',2,-6,{ride:true}),who('unseen',2,-8)],m=createWaveBack({people:()=>list,seen:e=>e.def.id!=='unseen',player,random:()=>.5});
 assert.equal(m.answer('dance'),2);assert.equal(list[0].gest.type,'clap');assert.equal(list[1].gest.type,'clap');assert(list[0].gest.wait>.3);assert(!list[2].gest&&!list[3].gest&&!list[4].gest&&!list[5].gest);assert.equal(m.answer('point'),0);
 for(const e of list)e.gest=null;m.answer('bow');assert.equal(list[0].gest.type,'bow');assert.equal(list[1].gest.type,'wave','nobody bows on a bucket');for(const e of list)e.gest=null;
 const n=createWaveBack({people:()=>list,seen:()=>true,player});let waves=0;const run=s=>{for(let i=0;i<s*20;i++){n.tick(.05);for(const e of list)if(e.gest){waves++;assert.equal(e.gest.type,'wave');e.gest=null;}}};run(3);assert.equal(waves,0,'not at once');run(60);assert.equal(waves,3,'each of the three who are near and free, once');run(120);assert.equal(waves,3);run(200);assert(waves>3,'much later again');
 // hanging arms and other bone names: the hand still goes up
 const G=createGestures(T),rig=body(),names={};{const back={spine_01:'Spine',spine_02:'Spine1',spine_03:'Spine2',neck_01:'Neck',Head:'Head'};for(const [S,s] of [['L','l'],['R','r']]){Object.assign(back,{['clavicle_'+s]:S+'_Clavicle',['upperarm_'+s]:S+'_UpperArm',['lowerarm_'+s]:S+'_Forearm',['hand_'+s]:S+'_Hand'});['thumb','index','middle','ring','pinky'].forEach((f,i)=>{for(let j=1;j<4;j++)back[f+'_0'+j+'_'+s]=S+'_Finger'+i+(j>1?j-1:'');});}
  for(const [n,b] of Object.entries(rig.bones))if(back[n])names[b.name=back[n]]=b;}
 rig.root.add(rig.body);const h=residentHands({root:rig.root,bones:names});assert(h&&h.bones.hand_r===names.R_Hand&&h.alias);G.apply(h,'cheer',GESTURES.cheer.dur*.45);assert(h.bones.hand_r.getWorldPosition(new T.Vector3()).y>1.85);h.ungesture();
});
