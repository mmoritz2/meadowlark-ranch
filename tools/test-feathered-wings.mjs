/* The winged horses' wings, without a browser: how big they are, how they are held when shut, that they leave the
 * rider and the ground alone, and that they never jump. Lengths are the wing's own; one is a metre on a horse who
 * stands 1.52 at the withers, and the wing hangs 1.35 above the ground. */
import assert from 'node:assert/strict';
import * as THREE from '../assets/vendor/three/build/three.module.js';
import {createFeatheredWings,WING_PALETTES} from '../assets/feathered-wings.js';
import {createWingMotion,WING_PACE} from '../assets/wing-motion.mjs';

const HANG=1.52*.885,wings=createFeatheredWings(THREE),SHOULDER={shoulder:true},pair=wings.build(SHOULDER),[left,right]=pair,CALM={ride:0,run:0,show:0,amp:0,glide:0,flare:0,breath:0,bob:0,ruffle:0,wave:0,bank:0,speed:0};
const done=[];const test=(name,f)=>{f();done.push(name);};
/* every feather as [root, tip], flight feathers first */
function feathers(kind){const a=right.children[kind].instanceMatrix.array,out=[];for(let i=0;i<right.children[kind].count;i++){const e=i*16;out.push([[a[e+12],a[e+13],a[e+14]],[a[e+12]+a[e],a[e+13]+a[e+1],a[e+14]+a[e+2]]]);}return out;}
function hold(open,beat,m){for(let i=0;i<4;i++){right.userData.seen=left.userData.seen=left.userData.tick;wings.pose(pair,open,beat,1.3,{...CALM,...m});}return [feathers(0),feathers(1)];}
const all=([a,b])=>[...a,...b].flat();
/* the points of the long feathers where they really are, with every bend and turn the feather has */
const points=()=>{const m=right.children[0],A=m.instanceMatrix.array,X=right.userData.flex[0].array,F=m.geometry.attributes.fwFixed.array;return wings.rows.flight.map((r,i)=>{const e=i*16,y=X[i*3],z=F[i*4]+X[i*3+1];return [0,1,2].map(k=>A[e+12+k]+A[e+k]+A[e+4+k]*y+A[e+8+k]*z);});};
const degrees=([p,t])=>Math.atan2(t[1]-p[1],-(t[2]-p[2]))*57.2958;

test('a pair is four draw calls and shares its feathers',()=>{
 assert.equal(pair.reduce((n,w)=>n+w.children.length,0),4);assert.ok(left.children.every(m=>m.isInstancedMesh));
 for(const i of [0,1])assert.equal(left.children[i].instanceMatrix,right.children[i].instanceMatrix);
 assert.equal(left.scale.x,-1);assert.ok(wings.count>400&&wings.count<680,'feathers '+wings.count);
});
/* The horse is 1.63 m from the point of the shoulder to the point of the buttock, which is 1.48 of the wing's own metres. */
const HORSE=1.48;
test('open, each wing is long and slim, with a bend at the wrist and a pointed tip',()=>{
 const [f,c]=hold(1,0,{glide:1}),pts=all([f,c]),reach=Math.max(...pts.map(p=>Math.hypot(p[0],p[1])));
 assert.ok(reach>1.7*HORSE,'reach '+reach);
 const arm=f.slice(10,24).map(([p,t])=>Math.abs(t[2]-p[2])),depth=Math.max(...arm)/reach;assert.ok(Math.min(...arm)>.68,'depth '+Math.min(...arm));assert.ok(depth>.25&&depth<.40,'depth against length '+depth);
 // The wrist is the most forward place of the front edge, near the middle of it, and from there the hand goes back.
 const front=f.slice(0,24).map(q=>q[0]),wrist=front.reduce((a,b)=>b[2]>a[2]?b:a),shoulder=f[30][0],tip=f.slice(0,10).map(q=>q[1]).reduce((a,b)=>b[0]>a[0]?b:a);
 assert.ok(wrist[0]/tip[0]>.38&&wrist[0]/tip[0]<.56,'wrist at '+wrist[0]/tip[0]);assert.ok(wrist[2]>shoulder[2]+.10,'ahead of the shoulder');assert.ok(tip[2]<wrist[2]-.25,'the hand sweeps back');
 const tips=f.slice(4,10).map(q=>q[1]);for(let i=1;i<tips.length;i++)assert.ok(Math.hypot(...tips[i].map((v,k)=>v-tips[i-1][k]))>.10,'fingers apart');
});
/* Where the bones of the arm lie, read off the small feathers that grow on them: the first row, along the leading edge. */
const alongArm=(a,b)=>{const A=right.children[1].instanceMatrix.array,p=[0,0,0];let n=0;wings.rows.covert.forEach((r,i)=>{if(r.body||r.under||r.row!==5||r.s<a||r.s>b)return;for(let k=0;k<3;k++)p[k]+=A[i*16+12+k];n++;});return p.map(v=>v/n);};
/* m, the lowest any feather may hang, how steeply the top and the bottom one of the long feathers point. Closed like a
   resting bird's: back and a little down, one over the other, and nothing of the wing above the line of her back. */
for(const [name,m,low,top,bottom] of [['shut',{},-.68,[-16,8],[-22,-4]],['shut with a rider up',{ride:1},-.90,[2,22],[-28,-4]],['at a gallop',{ride:1,run:1,bob:1},-.95,[2,24],[-28,-3]],['at a gallop, nobody up',{run:1,bob:-1},-.72,[-18,6],[-24,-3]]])test(name+', the arm is a Z and nine long feathers stream from it past the tail',()=>{
 const [f,c]=hold(0,0,m),upper=alongArm(.2,.4),elbow=alongArm(.93,1.07),wrist=alongArm(1.93,2.07),hand=alongArm(2.6,2.9);
 assert.ok(elbow[2]<upper[2]-.15,'the upper arm goes back '+(elbow[2]-upper[2]));assert.ok(wrist[2]>elbow[2]+.30,'the forearm comes forward again '+(wrist[2]-elbow[2]));assert.ok(wrist[1]<elbow[1]-.21,'and down '+(wrist[1]-elbow[1]));assert.ok(hand[2]<wrist[2]-.18,'the hand goes back');
 // The wrist is the front of the whole wing, beside the chest and well clear of it, level with the point of the shoulder.
 const front=Math.max(...f.flat().map(p=>p[2]));assert.ok(front<wrist[2]+.09,'nothing long stands before the wrist: '+(front-wrist[2]));assert.ok(wrist[2]>.02,'beside the chest '+wrist[2]);assert.ok(wrist[0]>.24,'clear of it '+wrist[0]);assert.ok(wrist[1]<-.18&&wrist[1]>-.45,'at the height of the shoulder point '+wrist[1]);
 // Nine feathers make the outline, from top to bottom, each a hand's width apart from the next at the tip.
 const at=points(),line=wings.rows.flight.map((r,i)=>[r,[f[i][0],at[i]]]).filter(([r])=>r.tip!==undefined&&r.tip%1===0).sort((a,b)=>a[0].tip-b[0].tip).map(q=>q[1]),angle=line.map(degrees),tips=line.map(q=>q[1]);
 assert.equal(line.length,9);assert.ok(angle[0]>top[0]&&angle[0]<top[1],'the top one '+angle[0]);assert.ok(angle[8]>bottom[0]&&angle[8]<bottom[1],'the lowest '+angle[8]);
 for(let i=1;i<9;i++){assert.ok(tips[i][1]<tips[i-1][1]-.04,'in order from the top: '+i);assert.ok(Math.hypot(...tips[i].map((v,k)=>v-tips[i-1][k]))>.10,'tips '+(i-1)+' and '+i+' apart: '+Math.hypot(...tips[i].map((v,k)=>v-tips[i-1][k])).toFixed(3));}
 assert.ok(Math.min(...tips.map(p=>p[2]))<-1.75,'past the tail');
 for(const p of all([f,c])){assert.ok(p[1]>low,'clear of the ground '+p[1]);assert.ok(p[1]<.15,'no higher than her back '+p[1]);assert.ok(p[0]>-.12,'on its own side of the horse '+p[0]);}
});
/* The horse herself, as wide as the pegasus is under the saddle and at the haunch (metres out, at heights and places along her). */
const FLANK=[[-.35,.75,1.5,.31],[-.85,.8,1.45,.30],[-1.0,.8,1.45,.22]];
test('a shut wing lies outside the horse, her saddle cloth and her haunch',()=>{
 for(const [name,m] of [['shut',{}],['ridden',{ride:1}],['gallop',{ride:1,run:1,bob:1}],['breathing out',{breath:-1}]]){hold(0,0,m);const mesh=right.children[0],A=mesh.instanceMatrix.array;
  for(let i=0;i<24;i++){const e=i*16;for(const t of [.1,.4,.7,1]){const x=(A[e+12]+A[e]*t)*1.105+.167,y=(A[e+13]+A[e+1]*t)*1.105+1.488,z=(A[e+14]+A[e+2]*t)*1.105+.363;for(const [back,lo,hi,out] of FLANK)if(z>back&&z<.35&&y>lo&&y<hi)assert.ok(x>out,name+': long feather '+i+' runs into the horse at '+[x,y,z].map(v=>v.toFixed(2)));}}}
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
