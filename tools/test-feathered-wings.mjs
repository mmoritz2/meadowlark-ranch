/* The winged horses' wings, without a browser: how big they are, how they are held when shut, that they leave the
 * rider and the ground alone, and that they never jump. Lengths are the wing's own; one is a metre on a horse who
 * stands 1.52 at the withers, and the wing hangs 1.35 above the ground. */
import assert from 'node:assert/strict';
import * as THREE from '../assets/vendor/three/build/three.module.js';
import {createFeatheredWings,WING_PALETTES} from '../assets/feathered-wings.js';
import {createWingMotion,WING_PACE} from '../assets/wing-motion.mjs';

const HANG=1.52*.885,wings=createFeatheredWings(THREE),SHOULDER={skin:()=>[-.03,.98,.1,.05]},pair=wings.build(SHOULDER),[left,right]=pair,CALM={ride:0,run:0,show:0,amp:0,glide:0,flare:0,breath:0,bob:0,ruffle:0,wave:0,bank:0,speed:0};
const done=[];const test=(name,f)=>{f();done.push(name);};
/* every feather as [root, tip], flight feathers first */
function feathers(kind){const a=right.children[kind].instanceMatrix.array,out=[];for(let i=0;i<right.children[kind].count;i++){const e=i*16;out.push([[a[e+12],a[e+13],a[e+14]],[a[e+12]+a[e],a[e+13]+a[e+1],a[e+14]+a[e+2]]]);}return out;}
function hold(open,beat,m){for(let i=0;i<4;i++){right.userData.seen=left.userData.seen=left.userData.tick;wings.pose(pair,open,beat,1.3,{...CALM,...m});}return [feathers(0),feathers(1)];}
const all=([a,b])=>[...a,...b].flat();
const degrees=([p,t])=>Math.atan2(t[1]-p[1],-(t[2]-p[2]))*57.2958;

test('a pair is four draw calls and shares its feathers',()=>{
 assert.equal(pair.reduce((n,w)=>n+w.children.length,0),4);assert.ok(left.children.every(m=>m.isInstancedMesh));
 for(const i of [0,1])assert.equal(left.children[i].instanceMatrix,right.children[i].instanceMatrix);
 assert.equal(left.scale.x,-1);assert.ok(wings.count>400&&wings.count<620,'feathers '+wings.count);
});
test('open, each wing is longer than the horse and deep at the arm',()=>{
 const [f,c]=hold(1,0,{glide:1}),pts=all([f,c]),reach=Math.max(...pts.map(p=>Math.hypot(p[0],p[1])));
 assert.ok(reach>2.55,'reach '+reach);
 const arm=f.slice(10,24).map(([p,t])=>Math.abs(t[2]-p[2]));assert.ok(Math.min(...arm)>.72,'depth '+Math.min(...arm));
 const tips=f.slice(4,10).map(q=>q[1]);for(let i=1;i<tips.length;i++)assert.ok(Math.hypot(...tips[i].map((v,k)=>v-tips[i-1][k]))>.10,'fingers apart');
});
for(const [name,m,low] of [['shut',{},-.80],['shut with a rider up',{ride:1},-.95],['at a gallop',{ride:1,run:1,bob:1},-.95],['at a gallop, nobody up',{run:1,bob:-1},-.95]])test(name+', the wing is proud: a fan from above the croup to the belly, never flat',()=>{
 const [f,c]=hold(0,0,m),fan=f.slice(0,10),up=fan.map(degrees),tips=fan.map(q=>q[1]);
 assert.ok(up[0]>42,'top feather points up: '+up[0]);assert.ok(up[9]<6,'lowest about level: '+up[9]);assert.ok(up[0]-up[9]>40,'a whole hand of feathers: '+(up[0]-up[9]));
 for(let i=1;i<10;i++)assert.ok(up[i-1]-up[i]>3.5,'feathers '+(i-1)+' and '+i+' stand apart');
 assert.ok(Math.max(...tips.map(p=>p[1]))>.62,'above the croup');assert.ok(Math.min(...tips.map(p=>p[2]))<-2.0,'past the tail');
 for(const p of all([f,c])){assert.ok(p[1]>low&&p[1]>-HANG+.3,'clear of the ground '+p[1]);assert.ok(p[0]>-.24,'on its own side of the horse '+p[0]);}
});
test('nothing touches the ground or the other wing at any point of the stroke',()=>{
 for(let b=0;b<1;b+=.05)for(const m of [{amp:1},{amp:1,flare:1},{amp:.6,glide:.5}]){const low=Math.min(...all(hold(1,b,m)).map(p=>p[1]));assert.ok(low>-1.9,'stroke '+b.toFixed(2)+' reaches '+low);assert.ok(Math.min(...all(hold(1,b,m)).map(p=>p[0]))>-.30,'crosses over at '+b.toFixed(2));}
});
/* The mounted rider on a pegasus, as measured in the game (metres, in the horse's frame), against the vanes. */
const into=p=>[p[0]-.167,p[1]-1.488,p[2]-.363].map(v=>v/1.105),body={hip:[.099,1.669,-.115],knee:[.336,1.467,.177],foot:[.343,.993,.088],pelvis:[.002,1.658,-.109],chest:[.004,1.995,-.06],shoulder:[.143,2.123,-.072],elbow:[.153,1.912,.02],hand:[.11,1.899,.25]};
const limbs=[['thigh','hip','knee',.075],['shin','knee','foot',.055],['trunk','pelvis','chest',.13],['upper arm','shoulder','elbow',.045],['forearm','elbow','hand',.04]].map(([n,a,b,r])=>[n,into(body[a]),into(body[b]),r/1.105]);
const off=(p,a,b)=>{const d=b.map((v,i)=>v-a[i]),t=Math.max(0,Math.min(1,d.reduce((s,v,i)=>s+(p[i]-a[i])*v,0)/d.reduce((s,v)=>s+v*v,0)));return Math.hypot(...p.map((v,i)=>v-a[i]-d[i]*t));};
test('the wings leave the rider her legs, arms and reins',()=>{
 const poses=[['at rest',0,0,{ride:1}],['breathing out',0,0,{ride:1,breath:-1}],['at a gallop',0,0,{ride:1,run:1,bob:1}],['pleased',0,0,{ride:1,show:.34}],['gliding',1,0,{ride:1,glide:1}],['landing',1,.3,{ride:1,flare:1,amp:.6}]];
 for(const o of [.15,.3,.5,.7,.85])poses.push(['opening '+o,o,0,{ride:1,amp:.8}]);for(let b=0;b<1;b+=.125)poses.push(['stroke '+b,1,b,{ride:1,amp:1}]);
 for(const [name,open,beat,m] of poses){hold(open,beat,m);for(const kind of [0,1]){const mesh=right.children[kind],A=mesh.instanceMatrix.array,bend=right.userData.flex[kind].array;
  for(let i=0;i<mesh.count;i++){const e=i*16;for(const t of [.05,.25,.45,.65,.85,1])for(const w of [-.55,-.25,0,.3]){const [over,curve,turn]=bend.subarray(i*3,i*3+3),q=w*Math.min(1,(1-t)*3+.2),y=over*t*t,c=Math.cos(turn*t),s=Math.sin(turn*t),p=[0,1,2].map(k=>A[e+12+k]+A[e+k]*t+A[e+4+k]*(y-q*s)+A[e+8+k]*(q*c+curve*t*t));
   for(const [limb,a,b,r] of limbs){const d=off(p,a,b)-r;assert.ok(d>-.028,name+': '+(kind?'covert ':'flight feather ')+i+' cuts the '+limb+' by '+(-d*110).toFixed(1)+' cm');}}}}}
});
test('every palette is complete',()=>{for(const [name,p] of Object.entries(WING_PALETTES)){for(const k of ['cov','sec','prim','tip'])assert.match(p[k],/^#[0-9a-f]{6}$/i,name+'.'+k);wings.tint(left,name);assert.ok(left.userData.colors.every(c=>c.array.every(Number.isFinite)));}});

const run=(m,seconds,state,each)=>{for(let i=0;i<seconds*60;i++)each?.(m.update(1/60,typeof state==='function'?state(i/60):state),i/60);};
test('take-off, cruise and landing are one movement',()=>{
 const m=createWingMotion({seed:.4});let last=null,fastest=0,height=0;const seen={glide:0,beat:0,flare:0};
 const follow=p=>{right.userData.seen=left.userData.seen=left.userData.tick;wings.pose(pair,p.open,p.beat,0,p);const now=feathers(0).slice(0,10).map(q=>q[1]);
  for(const v of now.flat())assert.ok(Number.isFinite(v));if(last)now.forEach((q,i)=>{fastest=Math.max(fastest,Math.hypot(q[0]-last[i][0],q[1]-last[i][1],q[2]-last[i][2]));});last=now;
  if(p.glide>.9)seen.glide++;if(p.amp>.6)seen.beat++;if(p.flare>.6)seen.flare++;};
 run(m,3,{grounded:true},follow);
 run(m,WING_PACE.openS+.1,t=>({flying:true,grounded:false,speedMps:8,altitude:height=t*2}),follow);assert.ok(m.pose.open>.99,'open '+m.pose.open);
 run(m,30,t=>({flying:true,grounded:false,speedMps:9,altitude:height=Math.min(8,1.5+t*2)}),follow);
 assert.ok(seen.glide>200,'glides');assert.ok(seen.beat>200,'beats');
 run(m,5,t=>({flying:true,grounded:false,speedMps:5,landing:true,altitude:height=Math.max(.05,8-t*2)}),follow);assert.ok(seen.flare>20,'flares before the ground');
 run(m,WING_PACE.foldS+.1,{grounded:true},follow);assert.ok(m.pose.open<.01,'folded');
 // six metres of tip travel in half a stroke at the very most: a jump would be far more in one frame
 assert.ok(fastest<.34,'fastest tip in one frame '+fastest);
});
test('somebody the horse likes is greeted once, and less broadly in a stall',()=>{
 const m=createWingMotion({seed:.2});run(m,3,{grounded:true});assert.equal(m.greet(),true);assert.equal(m.greet(),false);let most=0;run(m,4,{grounded:true},p=>{most=Math.max(most,p.show);});assert.ok(most>.9);
 const n=createWingMotion({seed:.2});run(n,3,{grounded:true});n.greet({indoors:true});most=0;run(n,4,{grounded:true},p=>{most=Math.max(most,p.show);});assert.ok(most>.2&&most<.45,'in the stall '+most);
});
test('called away in the middle of a greeting, the wings come down gently',()=>{
 for(const [name,after] of [['walks off',{grounded:true,speedMps:1.4}],['trots off',{grounded:true,speedMps:4}],['gallops off',{grounded:true,speedMps:11,phase01:.2}]])for(const at of [.5,1.1,1.5,2.2]){
  const m=createWingMotion({seed:.3});run(m,3,{grounded:true});m.greet();let last=null,fastest=0;
  run(m,at+2,t=>t<at?{grounded:true}:after,p=>{right.userData.seen=left.userData.seen=left.userData.tick;wings.pose(pair,p.open,p.beat,0,p);const now=feathers(0).slice(0,10).map(q=>q[1]);if(last)now.forEach((q,i)=>{fastest=Math.max(fastest,Math.hypot(...q.map((v,k)=>v-last[i][k])));});last=now;});
  assert.ok(fastest<.075,name+' after '+at+' s: a tip moves '+fastest.toFixed(3)+' in one frame');assert.ok(m.pose.show<.02,'and they are shut again');
 }
});
test('the usual view shows rounded feathers, all of them, also after looking from far away',()=>{
 const camera=new THREE.PerspectiveCamera(52,16/9,.1,900),flight=right.children[0],small=right.children[1],scene=new THREE.Scene(),mount=new THREE.Group();scene.add(mount);mount.scale.setScalar(1.105);mount.add(...pair);scene.updateMatrixWorld(true);
 const from=d=>{for(let i=0;i<3;i++){camera.position.set(0,1.5,-d);camera.updateMatrixWorld(true);left.children[0].onBeforeRender(null,scene,camera);right.children[0].onBeforeRender(null,scene,camera);wings.pose(pair,0,0,0,CALM);}return {tris:[flight,small].reduce((n,m)=>n+m.geometry.index.count/3*m.count,0)*2,count:small.count,rows:small.geometry.attributes.position.count};};
 const usual=from(8.2),out=from(13),back=from(8.2),near=from(2.5),field=from(20),far=from(60);console.log('triangles per pair, near to far: '+[near,usual,out,field,far].map(v=>v.tris).join(' '));
 assert.deepEqual(back,usual,'zooming out and back changes nothing');assert.equal(out.count,usual.count);assert.equal(field.count,usual.count,'no feather missing across a field');assert.ok(field.tris>usual.tris*.5,'no cliff between the steps');
 assert.ok(far.tris<usual.tris*.25);assert.ok(field.rows>=20,'rounded tips');
 // The shadow is drawn from the big rows alone.
 small.geometry=right.userData.geos[1][1];small.count=right.userData.nC;small.onBeforeShadow();assert.ok(small.count<right.userData.nC*.35,'small feathers in the shadow '+small.count);small.onAfterShadow();assert.equal(small.count,right.userData.nC);from(8.2);for(const w of pair)w.removeFromParent();
});
test('a wearer without a shoulder to show has no down floating beside it',()=>{
 const down=w=>{const A=w[1].children[1].instanceMatrix.array;let n=0;wings.rows.covert.forEach((r,i)=>{if(r.body&&Math.hypot(A[i*16],A[i*16+1],A[i*16+2])>.05)n++;});return n;};
 hold(0,0,{});assert.ok(down(pair)>80,'a full shoulder on a horse: '+down(pair));const other=wings.build();assert.equal(down(other),0);wings.disposePair(other);
});
test('a pair costs little to move',()=>{
 const m=createWingMotion({seed:.7}),times=[];run(m,30,{flying:true,grounded:false,speedMps:8,altitude:6},p=>{right.userData.seen=left.userData.seen=left.userData.tick;const a=performance.now();wings.pose(pair,p.open,p.beat,1,p);times.push(performance.now()-a);});
 times.sort((a,b)=>a-b);const mid=times[times.length>>1];console.log('pose: '+mid.toFixed(3)+' ms');assert.ok(mid<.6,'median '+mid);
});
wings.disposePair(pair);wings.dispose();
console.log(done.length+' wing checks passed');
