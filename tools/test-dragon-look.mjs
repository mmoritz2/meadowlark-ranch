/* Horse-shaped dragons: files match their list, everything stays inside the promised cost, the ten other dragons
 * and the switch back are untouched, wings are solid, clear of saddle and leg, and never produce a broken number. */
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';
import * as THREE from '../assets/vendor/three/build/three.module.js';
import {DRAGON_HORSE_KEYS,HORSE_SHAPED_DRAGONS,dressDragonHorse,loadDragonHorse,useDragonHorses} from '../assets/dragon-horse.js?v=dragon-family-1';
import {DRAGON_HORSE_PALETTES,createDragonHide} from '../assets/dragon-horse-skin.js?v=dragon-family-1';
import {WING_KIND,buildLeatherWings,leatherWingPose,leatherWingShape} from '../assets/leather-wings.js?v=dragon-akhal-1';
import {TEAR,TEAR_PANELS,TEAR_ROWS,TEAR_SLOTS,WING_TEARS,nearTear,tearFrame,tearParts,wingTears} from '../assets/wing-tears.js?v=dragon-family-1';
import {AIR_LEGS,createAirLegs,createFlightBody,createLateTail} from '../assets/dragon-flight-body.mjs?v=dragon-akhal-1';
import {DRAGON_VARIANTS,dragonBreathElement,dragonProfiles} from '../assets/dragon-roster.js';
import {createDragonBreath,firelit} from '../assets/dragon-breath.js?v=dragon-family-1';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),ASSETS=path.join(ROOT,'assets'),read=f=>fs.readFileSync(path.join(ASSETS,f)),look=JSON.parse(read('models/dragon-look/manifest.json')),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const whole=f=>{const b=read(f);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);},bin=whole(look.file),ownFiles=[...new Set(Object.values(look.armour).map(a=>a.file).filter(Boolean))],FIRST=['emberdrake','verdant','frostdrake'];   // the first three share one file, every younger one has a small one of its own
test('every file is the one the list names, and small',()=>{
 assert.equal(sha(read(look.file)),look.sha256);let total=read(look.file).length;for(const p of Object.values(look.pictures)){const b=read(p.file);total+=b.length;assert.equal(sha(b),p.sha256,p.file);}
 assert.ok(total<6e6,'what every dragon needs stays under 6 MB, got '+total);
 assert.equal(ownFiles.length,DRAGON_HORSE_KEYS.length-3);for(const a of Object.values(look.armour))if(a.file){const b=read(a.file);assert.equal(sha(b),a.sha256,a.file);assert.ok(b.length<7e5,a.file+' '+b.length);}
 // One relief of 2048, one tone picture of 1024 and one vein picture of 512, with their smaller copies, for all of them together.
 const memory=Object.values(look.pictures).reduce((a,p)=>a+p.size**2*4*4/3,0);assert.ok(memory<30e6,'picture memory '+memory);
});
test('skin, eyes and joints are whole: every number in its place, every corner of a triangle there',()=>{
 const {body,eyes,bones}=look,all=(r,T)=>new T(bin,r.byteOffset,r.count);assert.equal(bones.length,87);bones.forEach(([name,up,...v],i)=>{assert.ok(!/[.\s]/.test(name),name);assert.ok(up<i,'a joint comes after the one that carries it');assert.equal(v.length,7);assert.ok(Math.abs(Math.hypot(...v.slice(3))-1)<1e-4);});assert.equal(bones.filter(b=>b[1]<0).length,1);
 for(const r of [body,eyes]){assert.equal(r.position.count,r.vertexCount*3);assert.equal(r.normal.count,r.vertexCount*4);assert.equal(r.uv.count,r.vertexCount*2);const j=all(r.joints,Uint8Array),w=all(r.weights,Uint8Array);assert.ok(j.every(k=>k<87));for(let i=0;i<r.vertexCount;i++)assert.equal(w[i*4]+w[i*4+1]+w[i*4+2]+w[i*4+3],255);}
 assert.equal(body.part.count,body.vertexCount*4);assert.equal(eyes.look.count,eyes.vertexCount*4);assert.ok(all(eyes.index,Uint16Array).every(i=>i<eyes.vertexCount));
 const sizes=body.index.map(r=>{const I=all(r,Uint16Array);assert.ok(I.every(i=>i<body.vertexCount));return I.length/3;});assert.ok(sizes[0]<46000&&sizes[1]<=13000&&sizes[2]<=4200,'three levels '+sizes);
 const kinds=new Set(all(body.part,Uint8Array).filter((_,i)=>i%4===0));assert.deepEqual([...kinds].sort(),[0,6]);
});
test('each dragon has horns and a crest of its own, inside the budget',()=>{
 const own=(look.body.index[0].count+look.eyes.index.count)/3,sets=Object.values(look.dragons).map(String);assert.deepEqual(Object.keys(look.dragons).sort(),[...DRAGON_HORSE_KEYS].sort());assert.equal(new Set(sets).size,DRAGON_HORSE_KEYS.length,'not mere recolours');
 for(const kind of ['horns','crest'])assert.equal(new Set(Object.values(look.dragons).map(p=>p.find(k=>k.startsWith(kind)))).size,DRAGON_HORSE_KEYS.length,kind+' differ');
 for(const [key,parts] of Object.entries(look.dragons)){
  let tris=own+leatherWingShape('near').index.length/3*2;for(const p of ['all',...parts]){const a=look.armour[p],from=a.file?whole(a.file):bin;assert.equal(!!a.file,p!=='all'&&!FIRST.includes(key),key+' '+p);tris+=a.index.count/3;assert.ok(a.far.count<a.index.count*.55,p+' is simpler far away');
   const index=new Uint16Array(from,a.index.byteOffset,a.index.count),far=new Uint16Array(from,a.far.byteOffset,a.far.count);for(const i of index)assert.ok(i<a.vertexCount);for(const i of far)assert.ok(i<a.vertexCount);
   const w=new Uint8Array(from,a.weights.byteOffset,a.weights.count),j=new Uint8Array(from,a.joints.byteOffset,a.joints.count);for(let i=0;i<a.vertexCount;i++){assert.equal(w[i*4]+w[i*4+1]+w[i*4+2]+w[i*4+3],255);for(let k=0;k<4;k++)assert.ok(j[i*4+k]<87);}}
  assert.ok(tris<=135000,key+' '+tris+' triangles close up');}
});
test('one switch: the horse-shaped ones change, the ten others and every name stay',()=>{
 assert.equal(HORSE_SHAPED_DRAGONS,true);const sources={'european-dragon':{nativeKind:'european-dragon'},'black-dragon-native':{nativeKind:'black-dragon'}},before=(useDragonHorses(null),dragonProfiles(sources));assert.ok(useDragonHorses(look));const after=dragonProfiles(sources);useDragonHorses(null);
 for(const key of Object.keys(DRAGON_VARIANTS)){assert.equal(after[key].name,before[key].name);assert.equal(after[key].coat,before[key].coat);assert.equal(after[key].family,'dragon');
  if(DRAGON_HORSE_KEYS.includes(key)){assert.equal(before[key].nativeDragon,true);assert.ok(!after[key].nativeDragon);assert.ok(after[key].akhalBody&&!after[key].nativeRoster,'the horse under him is one the game may sell');assert.equal(after[key].nativeKind,'horse');assert.equal(after[key].dragonLook.key,key);assert.ok(after[key].nativeSoftLanding);}else assert.deepEqual(after[key],before[key]);}
 assert.deepEqual(dragonProfiles(sources),before,'back to the lizard bodies');
 assert.equal(useDragonHorses({schemaVersion:1}),false);useDragonHorses(null);
});
test('they stand up from one body, each with armour, neck and look of his own, and nothing of the old horse',async()=>{
 const asked=[],T={...THREE,TextureLoader:class{async loadAsync(u){asked.push(u);return new THREE.Texture();}}},fetchBefore=globalThis.fetch;globalThis.fetch=async u=>{asked.push(String(u));const b=fs.readFileSync(fileURLToPath(String(u).split('?')[0]));return {ok:true,arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),json:async()=>JSON.parse(b)};};
 try{
  useDragonHorses(look);const specs=dragonProfiles({'european-dragon':{},'black-dragon-native':{}});useDragonHorses(null);const made={},necks=new Set();
  for(const key of DRAGON_HORSE_KEYS){const spec={...specs[key]},gltf=await loadDragonHorse({THREE:T,spec});made[key]=gltf;
   const meshes=[];gltf.scene.traverse(o=>{if(o.isSkinnedMesh)meshes.push(o);});assert.ok(meshes.every(m=>m.skeleton===meshes[0].skeleton)&&meshes.length>=2);assert.ok(Math.abs(spec.fitScale-look.scale)<.02,'as big as he was drawn: '+spec.fitScale);
   const v=new THREE.Vector3(),head=meshes[0].skeleton.bones.find(b=>b.name==='DEF-head');gltf.scene.updateMatrixWorld(true);head.getWorldPosition(v);necks.add(v.y.toFixed(3));
   for(const m of meshes)assert.ok(Array.from(m.geometry.attributes.position.array).every(Number.isFinite));
   const {full,simple}=gltf.dragonParts.armour;assert.equal(full.attributes.position,simple.attributes.position,'both levels share their points');assert.ok(simple.index.count<full.index.count*.75);assert.ok(Array.from(full.attributes.position.array).every(Number.isFinite));
   const h=createDragonHide(THREE,{palette:DRAGON_HORSE_PALETTES[key],pictures:gltf.dragonParts.pictures});h.tint({...DRAGON_HORSE_PALETTES[key]},{body:'#123456',accent:'#abcdef'});assert.equal('#'+h.uniforms.dhMain.value.getHexString(),'#123456');h.dispose();}
  assert.equal(necks.size,DRAGON_HORSE_KEYS.length,'each carries his head in his own way');const files=new Set(asked.map(u=>u.split('/assets/')[1].split('?')[0]));assert.ok(![...files].some(f=>/native-roster|horse-look|horse-imports|horse-motions/.test(f)),[...files].join(' '));assert.equal(asked.filter(u=>u.includes('dragon-horse.bin')).length,1,'fetched once for all of them');for(const f of ownFiles)assert.equal(asked.filter(u=>u.includes(f.slice(1))).length,1,f+' fetched once');
  const bodies=DRAGON_HORSE_KEYS.map(k=>{let g=null;made[k].scene.traverse(o=>{if(o.name==='AkhalBody')g=o.geometry;});return g;});assert.equal(new Set(bodies.map(g=>g.attributes.position)).size,1,'and one skin for all of them');assert.equal(typeof dressDragonHorse,'function');
 }finally{globalThis.fetch=fetchBefore;}
});
test('wings are solid, folded beside the saddle, and never broken',()=>{
 const material=new THREE.MeshStandardMaterial(),w=buildLeatherWings(THREE,{material,chart:look.armChart});
 for(const detail of ['near','middle','far']){w.use(detail);const g=w.pair[0].geometry,p=g.attributes.position,n=g.attributes.normal,part=g.attributes.dhPart;
  for(const m of [{open:0,ride:0},{open:0,ride:1},{open:.3,ride:1},{open:.6,beat:.4,amp:.3},{open:1,beat:.1,amp:.9},{open:1,beat:.35,amp:.9},{open:1,beat:.6,amp:.9,ride:1},{open:1,beat:.85,amp:.6},{open:1,glide:1},{open:1,flare:1,beat:.3,amp:.8}]){w.update({beat:0,amp:0,glide:0,flare:0,ride:0,time:1,...m});assert.ok(Array.from(p.array).every(Number.isFinite),detail+JSON.stringify(m));assert.ok(Array.from(n.array).every(Number.isFinite));
   let far=0;for(let i=0;i<p.count;i++)far=Math.max(far,Math.hypot(p.getX(i),p.getY(i)-1.5,p.getZ(i)));assert.ok(far<5.4,'no stray point '+far);}
  const kinds=new Set();for(let i=0;i<part.count;i++)kinds.add(part.getX(i));assert.ok(kinds.has(WING_KIND.web)&&kinds.has(WING_KIND.hide)&&kinds.has(WING_KIND.horn));}
 // At rest the wings lie beside the horse: nothing across the seat, nothing dragging, close to the side.
 w.use('near');for(const ride of [0,1]){w.update({open:0,ride,beat:0,amp:0,glide:0,flare:0,time:0});const p=w.pair[0].geometry.attributes.position;let low=9,out=0,seat=9;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);low=Math.min(low,y);out=Math.max(out,x);if(y>1.62&&z>-.45&&z<.10)seat=Math.min(seat,x);}assert.ok(low>.80,'clear of the ground '+low);assert.ok(out<(ride?.66:.50),'close to the body '+out);assert.ok(seat>.20,'nobody sits on a wing '+seat);}
 w.dispose();
});

test('wings leave room for the leg of a rider: folded, opening, and through the whole stroke',()=>{
 // The left leg in the saddle as measured in the game: hip, knee, calf, ankle, toe, with half its thickness. The shut
 // wing lies outside it from the knee down, and opens round it.
 const leg=[[.18,1.68,.03,.085],[.345,1.55,.165,.065],[.375,1.30,.095,.052],[.403,1.10,.075,.050],[.430,1.13,.23,.045]];
 const gap=(x,y,z)=>{let best=9;for(let a=0;a<4;a++){const A=leg[a],B=leg[a+1],d=[B[0]-A[0],B[1]-A[1],B[2]-A[2]],t=Math.max(0,Math.min(1,((x-A[0])*d[0]+(y-A[1])*d[1]+(z-A[2])*d[2])/(d[0]**2+d[1]**2+d[2]**2)));best=Math.min(best,Math.hypot(x-A[0]-d[0]*t,y-A[1]-d[1]*t,z-A[2]-d[2]*t)-(A[3]+(B[3]-A[3])*t));}return best;};
 for(const detail of ['near','middle']){
  const s=leatherWingShape(detail),P=new Float32Array(s.count*3),N=new Float32Array(s.count*3),worst=m=>{s.solve(leatherWingPose({ride:1,...m}),P,N);let w=9;for(let i=0;i<s.index.length;i+=3){const [a,b,c]=[0,1,2].map(k=>s.index[i+k]*3);for(const [p,q,r] of [[1,0,0],[0,1,0],[0,0,1],[1/3,1/3,1/3],[.5,.5,0],[0,.5,.5],[.5,0,.5]])w=Math.min(w,gap(...[0,1,2].map(k=>P[a+k]*p+P[b+k]*q+P[c+k]*r)));}return w;};
  assert(worst({open:0})>(detail==='near'?0:-.01),`${detail} folded ${worst({open:0})}`);   // the coarser one is only seen from some way off
  for(let o=.05;o<.95;o+=.05)assert(worst({open:o,amp:.7*o,beat:0})>0,`${detail} opening ${o.toFixed(2)} ${worst({open:o,amp:.7*o,beat:0})}`);
  for(let b=0;b<1;b+=.05)assert(worst({open:1,amp:.92,beat:b})>.005,`${detail} stroke ${b.toFixed(2)}`);
  assert(worst({open:1,glide:1})>.02,`${detail} glide`);
 }
});

test('drawn in for a trick the wings are small, fanned shut, and clear of a real rider; they open and close without a jump',()=>{
 // The leg of the rider as she sat in the running game: hip, knee, below the knee, calf, ankle, toe, with half its thickness.
 const leg=[[.19,1.70,-.04,.105],[.345,1.60,.175,.075],[.37,1.50,.18,.070],[.385,1.25,.12,.065],[.41,1.06,.09,.060],[.43,1.04,.26,.050]];
 const gap=(x,y,z)=>{let best=9;for(let a=0;a<5;a++){const A=leg[a],B=leg[a+1],d=[B[0]-A[0],B[1]-A[1],B[2]-A[2]],t=Math.max(0,Math.min(1,((x-A[0])*d[0]+(y-A[1])*d[1]+(z-A[2])*d[2])/(d[0]**2+d[1]**2+d[2]**2)));best=Math.min(best,Math.hypot(x-A[0]-d[0]*t,y-A[1]-d[1]*t,z-A[2]-d[2]*t)-(A[3]+(B[3]-A[3])*t));}return best;};
 for(const detail of ['near','middle']){const s=leatherWingShape(detail),P=new Float32Array(s.count*3),N=new Float32Array(s.count*3);let was=null;
  const at=m=>{s.solve(leatherWingPose({open:1,ride:1,leg:1,...m}),P,N);let wide=0,leg=9;for(let i=0;i<P.length;i+=3){assert.ok(Number.isFinite(P[i]+P[i+1]+P[i+2]+N[i]+N[i+1]+N[i+2]));wide=Math.max(wide,P[i]);leg=Math.min(leg,gap(P[i],P[i+1],P[i+2]));}return {wide:wide*2,leg};};
  const open=at({glide:1}).wide,half=at({glide:1,tuck:.55,dive:1}).wide;assert.ok(open>9,'still huge '+open);assert.ok(half>open*.4&&half<open*.7,'a falcon in the dive '+half);
  for(let q=0;q<=20;q++){const tuck=q/20,now=at({beat:.48,amp:Math.max(0,1-tuck/.8),tuck});assert.ok(now.leg>0,detail+' leaves the knee alone at '+tuck+': '+now.leg);if(tuck>=.84)assert.ok(now.wide<open*.3&&now.wide>.9,'close, but there '+now.wide);
   let move=0;if(was)for(let i=0;i<P.length;i+=3)move=Math.max(move,Math.hypot(P[i]-was[i],P[i+1]-was[i+1],P[i+2]-was[i+2]));assert.ok(move<1.1,'one piece of the way '+move);was=P.slice();}
 }
 // One wing before the other, and one shared shape again afterwards.
 const w=buildLeatherWings(THREE,{material:new THREE.MeshBasicMaterial()}),m={open:1,ride:1,leg:1,beat:.48,amp:0,glide:0,flare:0,near:0,late:1,time:0,tuck:0,lag:.034};
 for(let i=0;i<12;i++){m.time+=1/60;m.tuck=i/12;w.update(m);}const tip=q=>{const p=w.pair[q].geometry.attributes.position.array;let far=0;for(let i=0;i<p.length;i+=3)far=Math.max(far,p[i]);return far;};
 assert.notEqual(w.pair[0].geometry,w.pair[1].geometry);assert.ok(tip(0)>tip(1)+.05,'the late one is further out '+tip(0)+' '+tip(1));m.lag=0;m.time+=1/60;w.update(m);assert.equal(w.pair[0].geometry,w.pair[1].geometry);w.dispose();
});

test('legs in the air: within the joints of a horse, never in step with the neighbour, gathered in a trick',()=>{
 let seed=7;const random=()=>(seed=seed*48271%2147483647)/2147483647,L=createAirLegs({random}),m={beat:0,stroke:0,work:0,turn:0,legs:0,dive:0,pull:0,down:0,heave:0};
 const span=()=>[0,1,2,3].map(()=>({lo:99,hi:-99})),run=(sec,set,each)=>{Object.assign(m,{stroke:0,work:0,turn:0,legs:0,dive:0,pull:0,down:0},set);for(let i=0;i<sec*60;i++){m.beat=(m.beat+(.44+.2*m.work)/60)%1;L.step(1/60,m);L.legs.forEach((l,i)=>{const lim=AIR_LEGS.limit[l.name];l.a.forEach((a,k)=>{const x=a-(k?l.a[k-1]:0);assert.ok(x>=lim[k][0]-.01&&x<=lim[k][1]+.01,l.name+' joint '+k+' '+x);});});each?.(i);}};
 const swing=set=>{const s=span(),pair=[[0,1],[2,3]].map(()=>[0,0,0]),all=[[],[],[],[]];run(2,set);run(12,set,()=>L.legs.forEach((l,i)=>{const v=l.a[l.kind?0:2];s[i].lo=Math.min(s[i].lo,v);s[i].hi=Math.max(s[i].hi,v);all[i].push(v);}));
  const like=(a,b)=>{const A=all[a],B=all[b],ma=A.reduce((x,y)=>x+y)/A.length,mb=B.reduce((x,y)=>x+y)/B.length;let ab=0,aa=0,bb=0;A.forEach((v,i)=>{ab+=(v-ma)*(B[i]-mb);aa+=(v-ma)**2;bb+=(B[i]-mb)**2;});return ab/Math.sqrt(aa*bb);};return {size:s.map(q=>q.hi-q.lo),fore:like(0,1),hind:like(2,3)};};
 const climb=swing({stroke:1,work:1}),cruise=swing({stroke:.8}),glide=swing({});
 for(const c of [climb,cruise,glide]){assert.ok(c.fore<.93,'forelegs in step '+c.fore);assert.ok(c.hind<.93,'hind legs in step '+c.hind);}
 for(let i=0;i<4;i++){assert.ok(climb.size[i]>28,'it works in the climb '+climb.size);assert.ok(climb.size[i]>cruise.size[i]*1.15,'more than in level flight');assert.ok(glide.size[i]>9&&cruise.size[i]>9,'it swims on in the glide '+glide.size.map(Math.round));}
 run(1,{});run(.7,{legs:1});for(const l of L.legs)assert.ok(l.kind?l.a[1]<-25&&l.a[2]>15:l.a[2]>20&&l.a[3]<-40,l.name+' gathered '+l.a.map(Math.round));
 run(1.5,{turn:1});assert.ok(L.legs[0].a[3]<L.legs[1].a[3]-15,'the inner foreleg folds, the outer one reaches '+L.legs[0].a.map(Math.round)+' / '+L.legs[1].a.map(Math.round));
 // A long turn and a long dive are no still pictures: every leg goes on moving in them.
 for(const [name,set,least] of [['turn to the left',{turn:1},9],['turn to the right',{turn:-1},9],['dive',{legs:.72,dive:1},8]]){const q=swing(set);for(let i=0;i<4;i++)assert.ok(q.size[i]>least,name+', leg '+i+' '+q.size.map(Math.round));}
 const t=createLateTail();for(let i=0;i<72;i++)t.step(1/60,5.2);const behind=t.tip;for(let i=0;i<240;i++)t.step(1/60,0);assert.ok(behind>.1&&behind<2.7&&Math.abs(t.tip)<.02,'late, then calm '+behind+' '+t.tip);
});

test('the pose of the flight is laid over a clip and taken off again to the last digit',()=>{
 const root=new THREE.Group(),make=(p,n,x,y,z)=>{const b=new THREE.Bone();b.name='DEF-'+n;b.position.set(x,y,z);p.add(b);return b;},hips=make(root,'pelvis',0,1.4,-.4),loin=make(hips,'spine_01',0,.05,.2);
 for(const [s,x] of [['L',.15],['R',-.15]]){let b=make(loin,'scapula'+s,x,0,.6);const blade=b;for(const [n,y,z] of [['humerus',-.3,.15],['radius',-.25,-.12],['metacarpus',-.4,0],['fore_pastern',-.3,0],['fore_hoof',-.1,.05]]){const up=b;b=make(b,n+s,0,y,z);if(n==='radius')make(up,'elbow_helper'+s,0,y,z);}make(blade,'shoulder_helper'+s,0,-.3,.15);b=make(hips,'femur'+s,x,-.1,0);for(const [n,y,z] of [['tibia',-.35,.1],['metatarsus',-.4,-.25],['hind_pastern',-.4,0],['hind_hoof',-.1,.05]])b=make(b,n+s,0,y,z);}
 let t=hips;for(const n of ['tail_01','tail_02','tail_03','tail_04','tail_05','tail_06','tail_07','tail_hair_01','tail_hair_02','tail_hair_03','tail_hair_04'])t=make(t,n,0,-.01,-.065);const bones=[];root.traverse(o=>{if(o.isBone)bones.push(o);});
 const stand={tracks:bones.map(b=>({name:b.name+'.quaternion',values:b.quaternion.toArray()}))},body=createFlightBody(THREE,{root,stand,random:()=>.4});assert.ok(body.count>=28);
 bones.forEach((b,i)=>b.quaternion.setFromAxisAngle(new THREE.Vector3(1,0,0),.01*i));const clip=bones.map(b=>b.quaternion.toArray()),m={beat:.2,stroke:1,work:1,turn:.4,legs:.5,dive:.2,pull:.3,down:0,heave:.2,swing:.3,trick:'roll',angle:1};
 for(let i=0;i<90;i++){m.angle+=.05;m.beat=(m.beat+.01)%1;body.update(1/60,1,i/60,m);}assert.ok(bones.some((b,i)=>Math.abs(b.quaternion.x-clip[i][0])>.05));body.update(1/60,0,2,m);assert.deepEqual(bones.map(b=>b.quaternion.toArray()),clip);
 // Between drawn-in wings the tail stays near the middle, however fast it spins; with open wings it swings out.
 const side=tuck=>{const f=createFlightBody(THREE,{root,stand,random:()=>.4}),n={...m,trick:'spin',angle:0,tuck,legs:1,dive:0,turn:0},end=bones.find(b=>b.name==='DEF-tail_hair_04'),v=new THREE.Vector3();let far=0;for(let i=0;i<40;i++){n.angle+=.14;f.update(1/60,1,i/60,n);root.updateMatrixWorld(true);far=Math.max(far,Math.abs(end.getWorldPosition(v).x));}f.update(1/60,0,2,n);return far;},shut=side(1),out=side(0);
 assert.ok(shut<out*.5,'tail '+shut.toFixed(2)+' m to the side between shut wings, '+out.toFixed(2)+' m with open ones');
 assert.equal(createFlightBody(THREE,{root:new THREE.Group(),stand}),null,'a body without these joints is left alone');
});

test('shut, the wing is a broad half-open fan on the side: arm back along the ribs, forearm forward, claw in front, skin from pad to belly',()=>{
 const s=leatherWingShape('near'),P=new Float32Array(s.count*3),N=new Float32Array(s.count*3);
 for(const [ride,leg] of [[0,0],[1,0],[1,1]]){const at=s.solve(leatherWingPose({open:0,ride,leg}),P,N);
  assert(at.elbow[2]<-.10&&at.elbow[1]<1.45&&at.elbow[1]>1.25,'the upper arm goes back along the ribs under the pad');assert(at.wrist[2]>at.elbow[2]+.70&&at.wrist[1]<at.elbow[1]-.15,'the forearm comes forward and down');assert(at.wrist[0]<.47,'the wrist rests beside the chest '+at.wrist[0]);
  assert(at.wrist[2]-at.tip[2]>1.7,'the fingers sweep back past the thigh');
  // It must not look like a person's folded arm: the fan's skin lies outside elbow and forearm, and in the bend it reaches in to the chest.
  for(const t of [0,.15,.30,.45]){const y=at.elbow[1]+(at.wrist[1]-at.elbow[1])*t,z=at.elbow[2]+(at.wrist[2]-at.elbow[2])*t;let skin=0,arm=0;for(let i=0;i<s.count;i++)if(Math.hypot(P[i*3+1]-y,P[i*3+2]-z)<.06){if(s.kind[i]===WING_KIND.web)skin=Math.max(skin,P[i*3]);else if(s.kind[i]===WING_KIND.hide&&Math.abs(s.seed[i]-.31)<1e-6)arm=Math.max(arm,P[i*3]);}assert(skin>arm+.01,`skin over the arm at ${t}: ${skin} ${arm}`);}
  {let inner=9;for(let i=0;i<s.count;i++)if(s.kind[i]===WING_KIND.web&&Math.abs(P[i*3+1]-1.28)<.06&&Math.abs(P[i*3+2]-.45)<.06)inner=Math.min(inner,P[i*3]);assert(inner<.38,'no gap between arm and chest '+inner);}
  let top=0,ahead=-9,wide=0,claw=[0,0,-9];for(let i=0;i<s.count;i++){const x=P[i*3],y=P[i*3+1],z=P[i*3+2];top=Math.max(top,y);ahead=Math.max(ahead,z);wide=Math.max(wide,x);if(s.kind[i]===WING_KIND.horn&&Math.abs(s.seed[i]-.62)<1e-6&&z>claw[2])claw=[x,y,z];}
  // Seen from the side the skin covers the animal from the belly line up to the croup, and is widest at the thigh.
  for(const [z,low,high] of [[-.35,.97,1.42],[-.60,.97,1.50],[-.90,.97,1.55]]){let a=9,b=0;for(let i=0;i<s.count;i++)if(s.kind[i]===WING_KIND.web&&Math.abs(P[i*3+2]-z)<.08){a=Math.min(a,P[i*3+1]);b=Math.max(b,P[i*3+1]);}assert(a<low&&b>high,`covered at ${z}: ${a.toFixed(2)} to ${b.toFixed(2)}`);}
  assert(top<1.75,'nothing stands over the back '+top);assert(ahead<.80,'nothing reaches out in front of the breast '+ahead);assert(wide<(ride?.66:.50),'nothing sticks out to the side '+wide);assert(claw[2]>ahead-1e-6&&claw[1]<at.wrist[1],'the claw is the foremost point '+claw);}
 const open=s.solve(leatherWingPose({open:1,glide:1}),P,N);assert(open.wrist[1]>open.tip[1]+.10,'an open wing is an arch');
});
test('the scales of the arm keep their size when it folds',()=>{
 const s=leatherWingShape('near'),P=new Float32Array(s.count*3),N=new Float32Array(s.count*3);s.solve(leatherWingPose({open:1,glide:1}),P,N);for(const v of [0,.1,.3,.6,.95])assert(Math.abs(s.chartV(v)-v)<1e-6);
 for(const ride of [0,1]){s.solve(leatherWingPose({open:0,ride}),P,N);let last=-1;for(let v=0;v<=1.0001;v+=.05){const c=s.chartV(v);assert(Number.isFinite(c)&&c>=last&&c<=1.0001,v+' '+c);last=c;}}
});
/* The tears of a wing, seen on the spread wing itself: where a place of a panel lies (metres). */
const spreadWing=detail=>{const w=leatherWingShape(detail),P=new Float32Array(w.count*3),N=new Float32Array(w.count*3);w.solve(leatherWingPose({open:1,glide:1,ride:1}),P,N);const panels=[0,1,2,3].map(q=>{const at=new Map();for(let i=0;i<w.count;i++)if(w.kind[i]===WING_KIND.web&&Math.abs(w.seed[i]-(.13+q*.19))<1e-6){const k=w.along[i].toFixed(5)+' '+w.side[i].toFixed(5);if(!at.has(k))at.set(k,[w.side[i],w.along[i],P[i*3],P[i*3+1],P[i*3+2]]);}return [...at.values()];});
 return (q,s,t)=>{const L=panels[q],S=[...new Set(L.map(p=>p[0]))].sort((a,b)=>a-b),T=[...new Set(L.map(p=>p[1]))].sort((a,b)=>a-b),cell=(A,v)=>{let i=0;while(i<A.length-2&&A[i+1]<=v)i++;return [A[i],A[i+1],(v-A[i])/(A[i+1]-A[i])];},[s0,s1,u]=cell(S,s),[t0,t1,v]=cell(T,t),get=(a,b)=>L.find(p=>p[0]===a&&p[1]===b);
  const [a,b,c,d]=[get(s0,t0),get(s1,t0),get(s0,t1),get(s1,t1)];return [2,3,4].map(k=>(a[k]*(1-u)+b[k]*u)*(1-v)+(c[k]*(1-u)+d[k]*u)*v);};};
test('tears: few, small, old, never beside a bone or the rider, another pattern for every dragon and every wing',()=>{
 const at=spreadWing('near'),apart=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]),count={},lists=[];assert.deepEqual(Object.keys(WING_TEARS).sort(),[...DRAGON_HORSE_KEYS].sort());
 for(const [key,both] of Object.entries(WING_TEARS)){assert.equal(DRAGON_HORSE_PALETTES[key].tears,both);count[key]=0;for(const side of ['left','right']){const rows=both[side],of=k=>rows.filter(r=>r[0]===TEAR[k]);count[key]+=rows.length;lists.push(JSON.stringify(rows.map(r=>r.slice(0,7))));
  assert.ok(of('notch').filter(r=>r[4]>.15).length<=3,`${key} ${side} long notches`);assert.ok(of('notch').length>=4&&of('notch').length<=6,`${key} ${side} notches`);assert.ok(of('hole').length>=2&&of('hole').length<=3,`${key} ${side} holes`);assert.ok(of('seam').length>=1&&of('seam').length<=2,`${key} ${side} seams`);
  for(const r of rows){const [kind,panel,s,t,long,wide]=r,name=`${key} ${side} ${r}`,here=at(panel,s,t);
   if(kind===TEAR.notch){assert.equal(t,1);assert.ok(long>=.02&&long<=.25&&wide<=.125,name);}else if(kind===TEAR.hole)assert.ok(long>=.03&&long<=.12&&wide>=.015&&wide<=.045&&wide<long*.6,name);else assert.ok(long>.15&&long<=.32,name);
   // room to the bones on both sides, for the whole length
   const F=tearFrame(r),top=kind===TEAR.notch?long:long/2;for(const y of [0,top]){const det=F[0]*F[3]-F[1]*F[2],x=(r[6]+F[4])*top*(y?1:0),ds=(x*F[3]-F[1]*y)/det,dt=(F[0]*y-F[2]*x)/det,p=at(panel,s+ds,Math.min(1,t+dt));for(const bone of panel===3?[0]:[0,1]){let near=9;for(let q=.3;q<=1.0001;q+=.02)near=Math.min(near,apart(p,at(panel,bone,Math.min(1,q))));assert.ok(near-wide/2>.10,name+' is '+near.toFixed(2)+' from a bone');}}
   assert.ok(Math.hypot(here[0],here[1]-1.9,here[2]-.1)>1.2,name+' lies beside the rider');if(panel===3)assert.ok(s<=.5);
   // The frame turns places on the panel into metres: a step of 5 cm on paper is 5 cm on the wing.
   for(const [x,y] of [[.05,.03],[-.05,.03],[0,.08]]){const F=tearFrame(r),det=F[0]*F[3]-F[1]*F[2],ds=(x*F[3]-F[1]*y)/det,dt=(F[0]*y-F[2]*x)/det;if(t+dt>1)continue;const d=apart(here,at(panel,s+ds,t+dt)),want=Math.hypot(x,y);assert.ok(Math.abs(d-want)<want*.25,`${name}: ${d.toFixed(3)} instead of ${want.toFixed(3)}`);}}
  const numbers=wingTears(both);assert.equal(numbers.length,TEAR_ROWS*4);assert.ok(numbers.every(Number.isFinite));assert.equal(wingTears(both),numbers,'the same pattern always');for(let q=0;q<4;q++)assert.ok(rows.filter(r=>r[1]===q).length<=TEAR_SLOTS);}}
 assert.equal(new Set(lists).size,DRAGON_HORSE_KEYS.length*2,'no two wings alike');assert.ok(count.emberdrake>count.verdant&&count.verdant>count.frostdrake,'the red one has the most, the white one the fewest '+JSON.stringify(count));
});
test('tears are cut out of the wing and of its shadow alike, and cost no picture and no triangle',()=>{
 const pictures={relief:new THREE.Texture(),mask:new THREE.Texture(),web:new THREE.Texture()},h=createDragonHide(THREE,{palette:DRAGON_HORSE_PALETTES.emberdrake,pictures}),build=(m,lib)=>{const s={uniforms:{},vertexShader:THREE.ShaderLib[lib].vertexShader,fragmentShader:THREE.ShaderLib[lib].fragmentShader};m.onBeforeCompile(s);return s;};
 const plain=build(h.wing,'physical'),wing=build(h.torn,'physical'),shade=build(h.shadow,'depth'),body=build(h.hide,'physical');for(const s of [wing,shade]){assert.match(s.fragmentShader,/dhRip\(/);assert.match(s.fragmentShader,/discard;/);assert.match(s.vertexShader,/determinant\(mat3\(modelMatrix\)\)/);assert.equal(s.uniforms.dhTear.value,wingTears(WING_TEARS.emberdrake));}
 assert.equal(shade.uniforms.dhTime,wing.uniforms.dhTime,'the lips move together with their shadow');assert.ok('DH_TORN' in h.torn.defines);for(const [m,s] of [[h.wing,plain],[h.hide,body]]){assert.ok(!('DH_TORN' in (m.defines||{})));assert.doesNotMatch(s.fragmentShader,/uniform vec4 dhTear|vec4 dhRip\(vec2/);}assert.equal(plain.vertexShader,wing.vertexShader,'both parts of a wing stand in exactly the same place');assert.notEqual(h.wing.customProgramCacheKey(),h.torn.customProgramCacheKey());
 assert.equal(Object.values(wing.uniforms).filter(u=>u.value?.isTexture).length,2,'no picture more than before');h.dispose();
});
test('only the skin round a tear is drawn with the tears; nothing is drawn twice, nothing is left out',()=>{
 for(const [key,both] of Object.entries(WING_TEARS)){const T=wingTears(both),hide=new THREE.MeshBasicMaterial(),wings=buildLeatherWings(THREE,{material:hide}),before=wings.pair.map(m=>[...m.geometry.index.array]),parts=tearParts(THREE,wings.pair,{tears:T,material:new THREE.MeshBasicMaterial(),shadow:new THREE.MeshDepthMaterial()}),share=[];
  for(const level of ['near','middle','far','near']){wings.use(level);const all=wings.pair.map(m=>m.geometry.index),same=all[0]===all[1];parts.follow();const triples=I=>{const L=[];for(let i=0;i<I.length;i+=3)L.push(I[i]+' '+I[i+1]+' '+I[i+2]);return L;};
   wings.pair.forEach((m,w)=>{const a=triples(m.geometry.index.array),b=triples(parts.parts[w].geometry.index.array);if(same)assert.deepEqual([...a,...b].sort(),triples(all[w].array).sort(),key+' '+level);assert.equal(parts.parts[w].geometry.attributes.position,m.geometry.attributes.position,'the same points');assert.equal(parts.parts[w].parent,m);
    assert.ok(b.length&&b.length<(a.length+b.length)*(level==='near'?.14:level==='middle'?.15:.30),`${key} ${level}: ${b.length} of ${a.length+b.length}`);if(level==='near')share.push(b.length);});}
  // every place that a tear can reach lies in the torn part
  wings.use('near');parts.follow();wings.pair.forEach((m,w)=>{const P=m.geometry.attributes.dhPart.array,I=m.geometry.index.array;for(let i=0;i<I.length;i+=3){if(P[I[i]*4]!==9)continue;const q=Math.floor((P[I[i]*4+3]/255-.13)/.19+.5);if(q<0||q>=TEAR_PANELS)continue;for(const [u,v] of [[1/3,1/3],[0,0],[1,0],[0,1],[.5,.5]]){const at=k=>(P[I[i]*4+k]*(1-u-v)+P[I[i+1]*4+k]*u+P[I[i+2]*4+k]*v)/255,s=at(2),t=at(1);
   for(let k=0;k<TEAR_SLOTS;k++){const o=((w*TEAR_PANELS+q)*TEAR_SLOTS+k)*12;if(T[o+2]<=0)break;const x=T[o+4]*(s-T[o])+T[o+5]*(t-T[o+1]),y=T[o+6]*(s-T[o])+T[o+7]*(t-T[o+1]);assert.ok(Math.abs(x)>T[o+3]*1.5+T[o+2]*.35+.10||Math.abs(y)>T[o+2]+.10,key+' a tear reaches a triangle that is drawn without it');}}}});
  let gone=0;for(const m of [...wings.pair,...parts.parts])m.geometry.addEventListener('dispose',()=>gone++);parts.dispose();assert.equal(gone,4);assert.equal(wings.pair[0].children.length,0);wings.dispose();}
 assert.equal(nearTear(wingTears(null),0,new Uint8Array([9,200,100,33,9,200,100,33,9,200,100,33]),0,1,2),false);
});
test('in a trick one wing moves a touch later than the other, and both keep their tears',()=>{
 const T=wingTears(WING_TEARS.emberdrake),wings=buildLeatherWings(THREE,{material:new THREE.MeshBasicMaterial()}),parts=tearParts(THREE,wings.pair,{tears:T,material:new THREE.MeshBasicMaterial(),shadow:new THREE.MeshDepthMaterial()}),seen=new Set();
 const holds=(why)=>wings.pair.forEach((m,w)=>{const a=m.geometry,b=parts.parts[w].geometry;assert.equal(a.attributes.position,b.attributes.position,why+': both parts of a wing stand on the same points');assert.ok(parts.parts[w].visible&&b.index.count>0,why+': the torn part is there');const T3=I=>{const L=[];for(let i=0;i<I.length;i+=3)L.push(I[i]+' '+I[i+1]+' '+I[i+2]);return L;},whole=new Set(T3(a.index.array));assert.ok(!T3(b.index.array).some(t=>whole.has(t)),why+': nothing is drawn twice');seen.add(a);seen.add(b);});
 let time=5;for(const level of ['near','middle','near','far','near'])for(const late of [1,-1]){wings.use(level);parts.follow();
  for(let i=0;i<30;i++){time+=1/60;const lag=i<22?.034:0;wings.update({open:1,beat:(time*.5)%1,amp:.8,glide:0,flare:0,ride:1,leg:1,near:0,own:0,time,tuck:Math.min(1,i/9),pull:0,dive:0,late,lag});parts.follow();holds(level+' '+late+' '+i);
   const [L,R]=wings.pair.map(m=>m.geometry.attributes.position.array);if(i>6&&i<9)assert.ok(L.some((v,k)=>Math.abs(v-R[k])>.01),'the two wings differ for a moment');if(!lag)assert.equal(L,R,'and are one again after it');}}
 assert.ok(seen.size<=3*2*2*2,'the shapes are used again and not made anew for every trick: '+seen.size);parts.dispose();wings.dispose();
});
test('breath: a fixed pool, whole numbers only, its light goes out again',()=>{
 const camera=new THREE.PerspectiveCamera();camera.position.set(0,2,6);camera.updateMatrixWorld();const scene=new THREE.Scene(),b=createDragonBreath(THREE,{scene,groundAt:()=>0}),o=new THREE.Vector3(0,1.7,1),d=new THREE.Vector3(0,-.3,1);
 for(const e of [...b.elements,'nothing known']){for(let i=0;i<150;i++){b.blow('one',o,d,e,1/60);b.blow('two',o,d,e,1/60);b.tick(1/60,camera,.5);assert(b.live<=520);}assert(b.live>60,e);assert(b.light>.1,e);const a=b.mesh.geometry.attributes.iPlace.array;for(let i=0;i<b.live*4;i++)assert(Number.isFinite(a[i]));for(let i=0;i<b.live;i++)assert(a[i*4+1]>=-1e-4,'nothing sinks into the ground');}
 for(let i=0;i<400;i++)b.tick(1/60,camera,1);assert.equal(b.live,0);assert.equal(b.light,0);assert.equal(b.mesh.visible,false);b.dispose();assert.equal(scene.children.length,0);
 // Two materials that differ keep differing after both have learned to take the light.
 const m=new THREE.MeshStandardMaterial(),q=new THREE.MeshStandardMaterial();m.onBeforeCompile=()=>1;q.onBeforeCompile=()=>2;firelit([m,q,null,new THREE.MeshBasicMaterial()]);const key=m.customProgramCacheKey();assert.notEqual(key,q.customProgramCacheKey());firelit(m);assert.equal(m.customProgramCacheKey(),key,'only once');
});
test('the younger dragons breathe something of their own, it has a sound, and it never flashes fast',()=>{
 const b=createDragonBreath(THREE,{}),page=fs.readFileSync(path.join(ROOT,'ranch3d.html'),'utf8'),sounds=/const BREATH_SND=\{(.*?)\};/.exec(page)[1];for(const e of b.elements)assert.match(sounds,new RegExp('\\b'+e+':\\['),e);
 const own=Object.entries(DRAGON_VARIANTS).filter(([,v])=>v.breath);assert.equal(own.length,5);for(const [key,v] of own)assert.ok(b.elements.includes(v.breath),key);assert.equal(new Set(own.map(([,v])=>v.breath)).size,5);
 assert.equal(dragonBreathElement({dragon:true,coat:'petal'},{dragonVariant:DRAGON_VARIANTS.peonydrake}),'petal');assert.equal(dragonBreathElement({dragon:true,coat:'petal'},{dragonVariant:DRAGON_VARIANTS.blossomdrake}),'water');assert.equal(dragonBreathElement({coat:'petal'},{}),null);
 const f=b.mesh.material.fragmentShader,bolt=f.slice(f.indexOf('k>3.5&&k<4.5'),f.indexOf('k>4.5&&k<5.5')),cloud=f.slice(f.indexOf('e==STORM'),f.indexOf('e==STORM')+200);assert.ok(bolt.length>300&&cloud.length>100);assert.doesNotMatch(bolt+cloud,/time\*(1\d|2\d)/,'nothing flashes more than three times in a second');b.dispose();
});
test('no dragon carries the name of the picture that gave the wish',()=>{
 const old=new RegExp('Ember'+'flight');for(const v of Object.values(DRAGON_VARIANTS))assert(!old.test(v.name));for(const f of ['../ranch3d.html','features/horse-roster.js','dragon-roster.js','models/artist-breeds/manifest.json'])assert(!old.test(read(f)),f);
});
test('riders of other players keep both soles on the irons of a horse-shaped dragon, and only there',async()=>{
 const {createIronFeet}=await import('../assets/dragon-rider-feet.js?v=dragon-horse-8'),html=fs.readFileSync(path.join(ROOT,'ranch3d.html'),'utf8'),cut=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);assert.ok(i>0&&j>i,a);return html.slice(i,j);};
 // the game's own leg solver, as it stands in the page
 const {ikChain,boneAim}=new Function('THREE',cut('const _ik1=','\nfunction makeRider(')+'\nreturn {ikChain,boneAim};')(THREE);
 const group=new THREE.Group(),g=new THREE.Group();group.position.set(12,3,-7);group.rotation.set(0,1.1,0);group.add(g);g.position.set(0,1.62,0);const by={},hinge={};
 for(const s of [1,-1]){const S=s>0?'R':'L',bone=(n,p,x,y,z)=>{const b=new THREE.Bone();b.position.set(x,y,z);p.add(b);return by[n+S]=b;};
  const thigh=bone('thigh',g,s*.10,0,0),shin=bone('shin',thigh,s*.12,-.16,.36),foot=bone('foot',shin,0,-.42,-.06);foot.userData.soleContact={point:new THREE.Vector3(0,-.09,.13),forward:new THREE.Vector3(0,-.05,.14)};hinge['knee'+S]=new THREE.Vector3(1,0,0);}
 // two flat irons, in the order the horse file has them
 const tread=(x,at)=>[[-.05,-.01,-.02],[.05,0,.02],[0,-.01,0]].map(p=>[x+p[0],at[0]+p[1],at[1]+p[2]]),points=[...tread(-.46,[1.03,.17]),...tread(.47,[1.05,.12])].flat(2),mesh=new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(points,3)));group.add(mesh);
 const rig={nativeFantasy:{signature:'dragon-horse'},collectionPieces:{saddle:{}},nativeContacts:{tack:mesh,treadRanges:{left:[0,2],right:[3,5]}}};let synced=0;const rider={sk:{by},g,_sync(){synced++;}},feet=createIronFeet(THREE,{ik:ikChain,aim:boneAim,hinge});
 // one point of an iron is enough here: the real ones have fifty
 rig.nativeContacts.treadRanges={left:[0,0],right:[3,3]};
 assert.equal(feet(rig,rider,group,new THREE.Vector3(12,4,0)),true);assert.equal(synced,1);
 for(const [S,i] of [['R',3],['L',0]]){const sole=by['foot'+S].userData.soleContact.point.clone().applyMatrix4(by['foot'+S].matrixWorld),iron=group.localToWorld(new THREE.Vector3().fromArray(points,i*3));assert.ok(sole.distanceTo(iron)<.02,S+' sole is '+(sole.distanceTo(iron)*100).toFixed(1)+' cm off its iron');}
 assert.equal(feet({...rig,nativeFantasy:null},rider,group,null),false);assert.equal(feet({...rig,collectionPieces:{}},rider,group,null),false);assert.equal(feet(rig,rider,group,new THREE.Vector3(80,4,0)),false);
});
