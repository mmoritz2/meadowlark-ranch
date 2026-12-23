/* Horse-shaped dragons: files match their list, everything stays inside the promised cost, the ten other dragons
 * and the switch back are untouched, wings are solid, clear of saddle and leg, and never produce a broken number. */
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';
import * as THREE from '../assets/vendor/three/build/three.module.js';
import {DRAGON_HORSE_KEYS,HORSE_SHAPED_DRAGONS,applyDragonHorseLook,useDragonHorses} from '../assets/dragon-horse.js?v=dragon-horse-6';
import {DRAGON_HORSE_PALETTES,createDragonHide} from '../assets/dragon-horse-skin.js?v=dragon-horse-6';
import {WING_KIND,buildLeatherWings,leatherWingPose,leatherWingShape} from '../assets/leather-wings.js?v=dragon-horse-6';
import {DRAGON_VARIANTS,dragonProfiles} from '../assets/dragon-roster.js';
import {createDragonBreath,firelit} from '../assets/dragon-breath.js?v=dragon-horse-6';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),ASSETS=path.join(ROOT,'assets'),read=f=>fs.readFileSync(path.join(ASSETS,f)),look=JSON.parse(read('models/dragon-look/manifest.json')),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const bin=(()=>{const b=read(look.file);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);})(),COUNTS={0:16159,1:2028,2:23514,3:13895,4:5092};
const base={id:'black',nativeRoster:true,nativeKind:'horse',nativeBreed:true,bodyVertexCount:16159,hairVertexCount:23514,nativeVariant:{id:'black',meshes:[],coat:{file:'x'},groom:{equestrian:true}}};
test('every file is the one the list names, and small',()=>{
 assert.equal(sha(read(look.file)),look.sha256);let total=read(look.file).length;for(const p of Object.values(look.pictures)){const b=read(p.file);total+=b.length;assert.equal(sha(b),p.sha256,p.file);}
 assert.ok(total<6e6,'three dragons stay under 6 MB, got '+total);
 // One relief of 2048, one tone picture of 1024 and one vein picture of 512, with their smaller copies, for all three together.
 const memory=Object.values(look.pictures).reduce((a,p)=>a+p.size**2*4*4/3,0);assert.ok(memory<30e6,'picture memory '+memory);
});
test('shape offsets fit the horse and leave its hair to the horse',()=>{
 assert.deepEqual(look.meshes.map(m=>m.meshIndex).sort(),[0,1,3,4]);for(const m of look.meshes){assert.equal(m.vertexCount,COUNTS[m.meshIndex]);assert.equal(m.positionDelta.count,m.vertexCount*3);assert.equal(m.normalDelta.count,m.vertexCount*3);}
 assert.equal(look.body.uv.count,COUNTS[0]*2);assert.equal(look.body.part.count,COUNTS[0]*4);assert.equal(look.eyes.look.count,COUNTS[1]*4);
 const kinds=new Set(new Uint8Array(bin,look.body.part.byteOffset,look.body.part.count).filter((_,i)=>i%4===0));assert.deepEqual([...kinds].sort(),[0,6]);
});
test('each dragon has horns and a crest of its own, inside the budget',()=>{
 const horse=28326+3854+26588+17194+6464,sets=Object.values(look.dragons).map(String);assert.deepEqual(Object.keys(look.dragons).sort(),[...DRAGON_HORSE_KEYS].sort());assert.equal(new Set(sets).size,3,'not mere recolours');
 for(const kind of ['horns','crest'])assert.equal(new Set(Object.values(look.dragons).map(p=>p.find(k=>k.startsWith(kind)))).size,3,kind+' differ');
 for(const [key,parts] of Object.entries(look.dragons)){
  let tris=28326+3854+17194+6464+leatherWingShape('near').index.length/3*2;for(const p of ['all',...parts]){const a=look.armour[p];tris+=a.index.count/3;assert.ok(a.far.count<a.index.count*.55,p+' is simpler far away');
   const index=new Uint16Array(bin,a.index.byteOffset,a.index.count),far=new Uint16Array(bin,a.far.byteOffset,a.far.count);for(const i of index)assert.ok(i<a.vertexCount);for(const i of far)assert.ok(i<a.vertexCount);
   const w=new Uint8Array(bin,a.weights.byteOffset,a.weights.count),j=new Uint16Array(bin,a.joints.byteOffset,a.joints.count);for(let i=0;i<a.vertexCount;i++){const s=w[i*4]+w[i*4+1]+w[i*4+2]+w[i*4+3];assert.ok(Math.abs(s-255)<=3);for(let k=0;k<4;k++)assert.ok(j[i*4+k]<677);}}
  assert.ok(tris<=horse*2,key+' '+tris+' triangles, a proud horse has '+horse);}
});
test('one switch: three dragons change, ten and every name stay',()=>{
 assert.equal(HORSE_SHAPED_DRAGONS,true);const sources={'european-dragon':{nativeKind:'european-dragon'},'black-dragon-native':{nativeKind:'black-dragon'}},before=(useDragonHorses(null,null),dragonProfiles(sources));assert.ok(useDragonHorses(base,look));const after=dragonProfiles(sources);useDragonHorses(null,null);
 for(const key of Object.keys(DRAGON_VARIANTS)){assert.equal(after[key].name,before[key].name);assert.equal(after[key].coat,before[key].coat);assert.equal(after[key].family,'dragon');
  if(DRAGON_HORSE_KEYS.includes(key)){assert.equal(before[key].nativeDragon,true);assert.equal(after[key].nativeDragon,false);assert.equal(after[key].nativeKind,'horse');assert.equal(after[key].dragonLook.key,key);assert.ok(after[key].nativeSoftLanding);}else assert.deepEqual(after[key],before[key]);}
 assert.deepEqual(dragonProfiles(sources),before,'back to the lizard bodies');
 assert.equal(useDragonHorses(base,{schemaVersion:2}),false);useDragonHorses(null,null);
});
test('the look replaces picture places, weights and hair without touching the shared horse',()=>{
 useDragonHorses(base,look);const spec=dragonProfiles({'european-dragon':{},'black-dragon-native':{}}).emberdrake;useDragonHorses(null,null);
 const mesh=n=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(n*2),2));g.setAttribute('skinIndex',new THREE.BufferAttribute(new Uint16Array(n*4),4));g.setAttribute('skinWeight',new THREE.BufferAttribute(new Float32Array(n*4).map((_,i)=>i%4?0:1),4));g.setIndex([0,1,2]);return new THREE.SkinnedMesh(g,new THREE.MeshPhysicalMaterial());};
 const scene=new THREE.Group(),body=mesh(COUNTS[0]),eye=mesh(COUNTS[1]),hair=mesh(COUNTS[2]),index=hair.geometry.index;scene.add(body,eye,hair);
 const cut=new Uint16Array(bin,look.body.cut.byteOffset,look.body.cut.count);assert.equal(cut.length%3,0);assert.ok(cut.length/3>150&&cut.length/3<450,'only the sheet between the lips');assert.ok(cut.every(i=>i<COUNTS[0]));body.geometry.setIndex([cut[2],cut[0],cut[1],0,1,2,cut[5],cut[4],cut[3]]);const gltf={scene},pictures={relief:new THREE.Texture(),mask:new THREE.Texture(),web:new THREE.Texture()};
 applyDragonHorseLook({THREE,gltf,spec,binary:bin,pictures});const a=body.geometry.attributes;assert.equal(a.dhPart.count,COUNTS[0]);assert.ok(a.uv.normalized);for(let i=0;i<a.skinWeight.count;i+=7){let s=0;for(let k=0;k<4;k++)s+=a.skinWeight.getComponent(i,k);assert.ok(Math.abs(s-1)<1e-4);}
 assert.deepEqual([...body.geometry.index.array],[0,1,2],'the lips are no longer sewn together, everything else stays');
 assert.equal(hair.visible,false);assert.notEqual(hair.geometry.index,index);assert.equal(index.count,3);assert.equal(eye.geometry.attributes.dhLook.count,COUNTS[1]);
 const {full,simple}=gltf.dragonParts.armour;assert.equal(full.attributes.position,simple.attributes.position,'both levels share their points');assert.ok(simple.index.count<full.index.count*.75);assert.ok(Array.from(full.attributes.position.array).every(Number.isFinite));
 for(const key of DRAGON_HORSE_KEYS){const h=createDragonHide(THREE,{palette:DRAGON_HORSE_PALETTES[key],pictures});h.tint({...DRAGON_HORSE_PALETTES[key]},{body:'#123456',accent:'#abcdef'});assert.equal('#'+h.uniforms.dhMain.value.getHexString(),'#123456');h.dispose();}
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
 const leg=[[.20,1.60,.02,.085],[.385,1.46,.17,.070],[.392,1.24,.105,.054],[.406,1.06,.075,.050],[.430,1.06,.26,.045]];
 const gap=(x,y,z)=>{let best=9;for(let a=0;a<4;a++){const A=leg[a],B=leg[a+1],d=[B[0]-A[0],B[1]-A[1],B[2]-A[2]],t=Math.max(0,Math.min(1,((x-A[0])*d[0]+(y-A[1])*d[1]+(z-A[2])*d[2])/(d[0]**2+d[1]**2+d[2]**2)));best=Math.min(best,Math.hypot(x-A[0]-d[0]*t,y-A[1]-d[1]*t,z-A[2]-d[2]*t)-(A[3]+(B[3]-A[3])*t));}return best;};
 for(const detail of ['near','middle']){
  const s=leatherWingShape(detail),P=new Float32Array(s.count*3),N=new Float32Array(s.count*3),worst=m=>{s.solve(leatherWingPose({ride:1,...m}),P,N);let w=9;for(let i=0;i<s.index.length;i+=3){const [a,b,c]=[0,1,2].map(k=>s.index[i+k]*3);for(const [p,q,r] of [[1,0,0],[0,1,0],[0,0,1],[1/3,1/3,1/3],[.5,.5,0],[0,.5,.5],[.5,0,.5]])w=Math.min(w,gap(...[0,1,2].map(k=>P[a+k]*p+P[b+k]*q+P[c+k]*r)));}return w;};
  assert(worst({open:0})>0,`${detail} folded ${worst({open:0})}`);
  for(let o=.05;o<.95;o+=.05)assert(worst({open:o,amp:.7*o,beat:0})>0,`${detail} opening ${o.toFixed(2)} ${worst({open:o,amp:.7*o,beat:0})}`);
  for(let b=0;b<1;b+=.05)assert(worst({open:1,amp:.92,beat:b})>.005,`${detail} stroke ${b.toFixed(2)}`);
  assert(worst({open:1,glide:1})>.02,`${detail} glide`);
 }
});

test('shut, the wing is a broad half-open fan on the side: arm back along the ribs, forearm forward, claw in front, skin from pad to belly',()=>{
 const s=leatherWingShape('near'),P=new Float32Array(s.count*3),N=new Float32Array(s.count*3);
 for(const [ride,leg] of [[0,0],[1,0],[1,1]]){const at=s.solve(leatherWingPose({open:0,ride,leg}),P,N);
  assert(at.elbow[2]<-.10&&at.elbow[1]<1.45&&at.elbow[1]>1.25,'the upper arm goes back along the ribs under the pad');assert(at.wrist[2]>at.elbow[2]+.70&&at.wrist[1]<at.elbow[1]-.15,'the forearm comes forward and down');assert(at.wrist[0]<.42,'the wrist rests beside the chest');
  assert(at.wrist[2]-at.tip[2]>1.7,'the fingers sweep back past the thigh');
  // It must not look like a person's folded arm: the fan's skin lies outside elbow and forearm, and in the bend it reaches in to the chest.
  for(const t of [0,.15,.30,.45]){const y=at.elbow[1]+(at.wrist[1]-at.elbow[1])*t,z=at.elbow[2]+(at.wrist[2]-at.elbow[2])*t;let skin=0,arm=0;for(let i=0;i<s.count;i++)if(Math.hypot(P[i*3+1]-y,P[i*3+2]-z)<.06){if(s.kind[i]===WING_KIND.web)skin=Math.max(skin,P[i*3]);else if(s.kind[i]===WING_KIND.hide&&Math.abs(s.seed[i]-.31)<1e-6)arm=Math.max(arm,P[i*3]);}assert(skin>arm+.01,`skin over the arm at ${t}: ${skin} ${arm}`);}
  {let inner=9;for(let i=0;i<s.count;i++)if(s.kind[i]===WING_KIND.web&&Math.abs(P[i*3+1]-1.28)<.06&&Math.abs(P[i*3+2]-.45)<.06)inner=Math.min(inner,P[i*3]);assert(inner<.32,'no gap between arm and chest '+inner);}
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
test('breath: a fixed pool, whole numbers only, its light goes out again',()=>{
 const camera=new THREE.PerspectiveCamera();camera.position.set(0,2,6);camera.updateMatrixWorld();const scene=new THREE.Scene(),b=createDragonBreath(THREE,{scene,groundAt:()=>0}),o=new THREE.Vector3(0,1.7,1),d=new THREE.Vector3(0,-.3,1);
 for(const e of [...b.elements,'nothing known']){for(let i=0;i<150;i++){b.blow('one',o,d,e,1/60);b.blow('two',o,d,e,1/60);b.tick(1/60,camera,.5);assert(b.live<=520);}assert(b.live>60,e);assert(b.light>.1,e);const a=b.mesh.geometry.attributes.iPlace.array;for(let i=0;i<b.live*4;i++)assert(Number.isFinite(a[i]));for(let i=0;i<b.live;i++)assert(a[i*4+1]>=-1e-4,'nothing sinks into the ground');}
 for(let i=0;i<400;i++)b.tick(1/60,camera,1);assert.equal(b.live,0);assert.equal(b.light,0);assert.equal(b.mesh.visible,false);b.dispose();assert.equal(scene.children.length,0);
 // Two materials that differ keep differing after both have learned to take the light.
 const m=new THREE.MeshStandardMaterial(),q=new THREE.MeshStandardMaterial();m.onBeforeCompile=()=>1;q.onBeforeCompile=()=>2;firelit([m,q,null,new THREE.MeshBasicMaterial()]);const key=m.customProgramCacheKey();assert.notEqual(key,q.customProgramCacheKey());firelit(m);assert.equal(m.customProgramCacheKey(),key,'only once');
});
test('no dragon carries the name of the picture that gave the wish',()=>{
 const old=new RegExp('Ember'+'flight');for(const v of Object.values(DRAGON_VARIANTS))assert(!old.test(v.name));for(const f of ['../ranch3d.html','features/horse-roster.js','dragon-roster.js','models/artist-breeds/manifest.json'])assert(!old.test(read(f)),f);
});
test('riders of other players keep both soles on the irons of a horse-shaped dragon, and only there',async()=>{
 const {createIronFeet}=await import('../assets/dragon-rider-feet.js?v=dragon-horse-6'),html=fs.readFileSync(path.join(ROOT,'ranch3d.html'),'utf8'),cut=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);assert.ok(i>0&&j>i,a);return html.slice(i,j);};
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
