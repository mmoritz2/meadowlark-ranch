/* How a winged horse moves his legs in the air: every leg on its own, the joints within what a horse can do, drawn in
 * for a trick and a dive, never a jump, and nothing left behind in his own clips. */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../assets/vendor/three/build/three.module.js';
import {createNativeHorseFlight,FLIGHT_LEGS} from '../assets/native-horse-flight.mjs';
import {createNativeHorseTail} from '../assets/native-horse-tail.mjs';
import {createWingMotion} from '../assets/wing-motion.mjs';
import {createAirMoves,makeAirTrick} from '../assets/air-tricks.mjs';
import {loadNativeHorseFixture} from './native-flight-fixture.mjs';

const HEAD='head';
const ENDS=['fingers_02_l','fingers_02_r','toes_02_l','toes_02_r'];
function horse(){
 const {root,clips,bone}=loadNativeHorseFixture(),flight=createNativeHorseFlight({THREE,root,clips}),life=createWingMotion({seed:.37}),moves=createAirMoves(),still=[];root.traverse(o=>still.push([o,o.quaternion.clone(),o.position.clone()]));
 const h={flight,life,root,bone,high:9,trick:null,most:0,last:null,states:[]};
 h.at=n=>bone(n).getWorldPosition(new THREE.Vector3());
 h.run=(seconds,o={},each)=>{for(let i=0;i<Math.round(seconds*60);i++){h.high=Math.max(0,h.high+(o.up||0)/60);if(h.trick)h.trick.t+=1/60;const air=moves.step(1/60,{trick:h.trick,flying:true,climb:o.climb||0,altitudeM:h.high,landing:!!o.landing});if(h.trick&&h.trick.t>=h.trick.dur)h.trick=null;
  const s={flying:true,altitudeM:h.high,speedMps:o.speed??9,landing:!!o.landing,turn:o.turn||0};life.update(1/60,{...s,altitude:h.high,grounded:false,ridden:true,air});
  flight.beforePose();if(!(i%7))for(const [b,q,p] of still){assert.ok(b.quaternion.equals(q)&&b.position.equals(p),'left behind: '+b.name);}
  flight.fly({...s,wing:life.pose,air},1/60);flight.afterPose();root.updateMatrixWorld(true);const now=ENDS.map(h.at);if(h.last)now.forEach((p,k)=>{h.most=Math.max(h.most,p.distanceTo(h.last[k])*60);});h.last=now;each?.(flight.state,now);}};
 return h;
}
const like=(a,b)=>{const m=v=>v.reduce((x,y)=>x+y,0)/v.length,A=m(a),B=m(b);let s=0,p=0,q=0;a.forEach((v,i)=>{s+=(v-A)*(b[i]-B);p+=(v-A)**2;q+=(b[i]-B)**2;});return s/Math.sqrt(p*q||1);};

test('no two legs do the same at the same time, climbing or going along',()=>{
 const h=horse();h.run(4,{up:2.6});
 for(const [name,o,seconds] of [['climbing',{up:2.6},8],['going along',{},16]]){const all=ENDS.map(()=>[]);h.run(seconds,o,(s,now)=>now.forEach((p,k)=>all[k].push(p.y+p.z*.5)));for(let i=0;i<4;i++){const r=Math.max(...all[i])-Math.min(...all[i]);assert.ok(r>.08,name+': leg '+i+' moves '+r.toFixed(3));for(let j=i+1;j<4;j++)if((i<2)===(j<2))assert.ok(like(all[i],all[j])<.90,name+': legs '+i+' and '+j+' go together '+like(all[i],all[j]).toFixed(2));}}
});
test('climbing, every leg keeps time with the wings',()=>{
 const h=horse();h.run(6,{up:2.6});const off=[[],[],[],[]];h.run(5,{up:2.6},s=>s.legs.forEach((l,k)=>{const d=h.life.pose.beat-l.phase;off[k].push(d-Math.round(d));}));
 for(const [k,v] of off.entries()){const c=Math.atan2(v.reduce((s,x)=>s+Math.sin(x*Math.PI*2),0),v.reduce((s,x)=>s+Math.cos(x*Math.PI*2),0))/Math.PI/2,spread=Math.max(...v.map(x=>Math.abs(x-c-Math.round(x-c))));assert.ok(spread<.14,'leg '+k+' drifts by '+spread.toFixed(2)+' of a beat');}
});
test('the joints stay within what a horse can do, and no leg ever jumps, whatever comes after what',()=>{
 const h=horse(),each=s=>s.legs.forEach((l,k)=>l.bent.forEach((b,m)=>{const [lo,hi]=FLIGHT_LEGS.limits[k>1?1:0][m];assert.ok(b>=lo-7&&b<=hi+7,'leg '+k+' joint '+m+' at '+b.toFixed(0));assert.ok(Number.isFinite(b));}));
 h.high=0;h.run(1.5,{up:2.5},each);h.run(2,{up:2.6},each);h.run(4,{},each);
 for(const [type,o] of [['roll',{}],['spin',{turn:1}],['flip',{up:2.5}],['roll',{turn:-1}]]){h.trick=makeAirTrick(type,{random:()=>.3});h.run(1.7,o,each);}
 h.run(1.2,{climb:-1,up:-8},each);h.high=20;h.run(2,{},each);h.run(2,{speed:0},each);h.run(1,{turn:1},each);h.run(1,{turn:-1},each);h.high=4;h.run(2.4,{landing:true,up:-1.8,speed:4},each);
 assert.ok(h.most<9,'the fastest hoof '+h.most.toFixed(1)+' m/s');console.log('fastest hoof '+h.most.toFixed(1)+' m/s');
});
test('all four are drawn in for a trick and come out again',()=>{
 const h=horse();h.run(6);const low=()=>ENDS.map(n=>h.at(n).y),before=low();h.trick=makeAirTrick('roll',{random:()=>.5});let up=[-9,-9,-9,-9];h.run(1.2,{},(s,now)=>{up=up.map((v,k)=>Math.max(v,now[k].y));});
 up.forEach((v,k)=>assert.ok(v>.42,'hoof '+k+' only at '+v.toFixed(2)));h.run(1.5);low().forEach((v,k)=>assert.ok(v<up[k]-.05,'hoof '+k+' hangs again '+v.toFixed(2)+' under '+up[k].toFixed(2)));assert.ok(before.every(Number.isFinite));
});
test('in a turn the inner foreleg folds and the outer one reaches',()=>{
 const h=horse();h.run(5);const mean=side=>{let l=0,r=0,n=0;h.run(1.2,{turn:side});h.run(3,{turn:side},s=>{l+=s.legs[0].bent[3];r+=s.legs[1].bent[3];n++;});return [l/n,r/n];};
 const [l,r]=mean(1);assert.ok(l<r-12,'to his left the left knee is bent more: '+l.toFixed(0)+' and '+r.toFixed(0));const [L,R]=mean(-1);assert.ok(R<L-12,'and the other way round');
});
test('a horse who gets his wings later gets the same legs, however he stands just then',()=>{
 const a=loadNativeHorseFixture(),b=loadNativeHorseFixture(),rest=[];b.root.traverse(o=>rest.push([o,o.position.clone(),o.quaternion.clone(),o.scale.clone()]));const mixer=new THREE.AnimationMixer(b.root);mixer.clipAction(b.clips.gallopLeft).play();mixer.update(.2);
 const f=createNativeHorseFlight({THREE,...a}),g=createNativeHorseFlight({THREE,root:b.root,clips:b.clips,rest});mixer.stopAllAction();for(const [o,p,q,s] of rest){o.position.copy(p);o.quaternion.copy(q);o.scale.copy(s);}
 for(let i=0;i<90;i++)for(const x of [f,g]){x.beforePose();x.fly({flying:true,altitudeM:9,speedMps:9},1/60);x.afterPose();}a.root.updateMatrixWorld(true);b.root.updateMatrixWorld(true);
 for(const n of ENDS)assert.ok(a.bone(n).getWorldPosition(new THREE.Vector3()).distanceTo(b.bone(n).getWorldPosition(new THREE.Vector3()))<.002,n);
});
test('going along and gliding, left and right are hardly ever alike',()=>{
 const h=horse();h.run(5);const same=[0,0];let n=0;h.run(24,{},s=>{n++;for(const k of [0,1]){const a=s.legs[k*2].bent,b=s.legs[k*2+1].bent;if(a.every((v,m)=>Math.abs(v-b[m])<9))same[k]++;}});
 same.forEach((v,k)=>assert.ok(v/n<.12,(k?'hind':'fore')+'legs alike '+(v/n*100).toFixed(0)+' % of the time'));console.log('alike',same.map(v=>(v/n*100).toFixed(1)+' %').join(', '));
});
test('the tail of a horse who gets his wings later streams out like that of one who had them, however he stands just then',()=>{
 const a=loadNativeHorseFixture(),b=loadNativeHorseFixture(),rest=[];b.root.traverse(o=>rest.push([o,o.position.clone(),o.quaternion.clone(),o.scale.clone()]));const mixer=new THREE.AnimationMixer(b.root);mixer.clipAction(b.clips.gallopLeft).play();mixer.update(.2);
 const f=createNativeHorseTail({THREE,root:a.root}),g=createNativeHorseTail({THREE,root:b.root,rest});mixer.stopAllAction();for(const [o,p,q,s] of rest){o.position.copy(p);o.quaternion.copy(q);o.scale.copy(s);}
 const tips=x=>{const out=[];x.root.updateMatrixWorld(true);x.root.traverse(o=>{if(o.isBone&&/tail_08/.test(o.name))out.push(o.getWorldPosition(new THREE.Vector3()));});return out;},before=tips(a);
 for(let i=0;i<120;i++)for(const x of [f,g]){x.beforePose();x.afterPose(1/60,{air:1,speedMps:9});}
 const A=tips(a),B=tips(b);assert.ok(A.length>0);A.forEach((p,i)=>{assert.ok(p.distanceTo(B[i])<.002);assert.ok(before[i].z-p.z>.25&&p.y>before[i].y+.15,'it lifts and streams back '+(before[i].z-p.z).toFixed(2)+' '+(p.y-before[i].y).toFixed(2));});
});
test('drawn in for a trick, the two of a pair never lie on each other; falling, they stay apart and keep moving',()=>{
 const h=horse(),apart=(now,i,j)=>Math.hypot(now[i].y-now[j].y,now[i].z-now[j].z);h.run(6);h.trick=makeAirTrick('roll',{random:()=>.5});let fore=[],hind=[];h.run(1.2,{},(s,now)=>{if(s.tight>.97){fore.push(apart(now,0,1));hind.push(apart(now,2,3));}});
 assert.ok(fore.length>15&&fore.reduce((s,v)=>s+v,0)/fore.length>.13,'forelegs '+(fore.reduce((s,v)=>s+v,0)/fore.length).toFixed(2)+' m apart');assert.ok(hind.reduce((s,v)=>s+v,0)/hind.length>.08,'hind legs '+(hind.reduce((s,v)=>s+v,0)/hind.length).toFixed(2)+' m apart');
 h.run(2);h.high=60;h.run(1.5,{climb:-1,up:-8});const all=ENDS.map(()=>[]);let n=0,near=0;h.run(5,{climb:-1,up:-8},(s,now)=>{n++;if(apart(now,0,1)<.08||apart(now,2,3)<.08)near++;now.forEach((p,k)=>all[k].push(p.clone()));});
 assert.ok(near/n<.05,'side by side '+(near/n*100).toFixed(0)+' % of the dive');for(const [k,list] of all.entries()){let far=0;for(const p of list)far=Math.max(far,p.distanceTo(list[0]));assert.ok(far>.10,'hoof '+k+' is still in the dive: '+far.toFixed(2));}
});
test('in a dive his neck reaches ahead and down, and comes up again when he brakes',()=>{
 const h=horse(),head=()=>h.at(HEAD).clone();h.run(6);const level=head();h.high=60;h.run(1.6,{climb:-1,up:-8});const down=head();assert.ok(down.y<level.y-.18&&down.z>level.z+.05,'the head goes '+(level.y-down.y).toFixed(2)+' m down and '+(down.z-level.z).toFixed(2)+' m ahead');
 h.high=30;h.run(2.5);assert.ok(head().distanceTo(level)<.05,'up again');
});
