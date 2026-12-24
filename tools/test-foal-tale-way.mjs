/* Every step of The Foal Who Learns to Fly, taken up again after "Later" or a reload: nobody is put down behind a fence, a
 * wall, a house or in the lake, the feather always leads round what stands between, and no reed stands before the eye or
 * before a face. node tools/test-foal-tale-way.mjs [chapter] */
import assert from 'node:assert/strict';import fs from 'node:fs';
import {taleGame,warmTale} from './foal-tale-game.mjs';import {createPilot} from './foal-tale-pilot.mjs';
import {TALE} from '../assets/foal-tale-rules.mjs';import {PLACES as P,HUT,STALL,onLine} from '../assets/foal-tale-places.mjs';
import {createPathSense} from '../assets/foal-tale-path.mjs';import {inTheWay,roundHead,SIGHT} from '../assets/foal-tale-sight.mjs';
import {wallRoom} from '../assets/tale-foal-walls.mjs';import {ground,floor} from './air-school/land.mjs';
const only=Number(process.argv[2])||0,H=Math.hypot,F=JSON.parse(fs.readFileSync(new URL('./foal-tale-fences.json',import.meta.url),'utf8')),walls=F.walls.map(([x1,z1,x2,z2])=>({x1,z1,x2,z2})),posts=F.posts.map(([x,z,r])=>({x,z,r}));
let n=0;const test=async(name,f)=>{try{await f();n++;console.log('ok  '+name);}catch(e){console.error('NOT '+name);console.error(e);process.exitCode=1;}};
/* The game holds her .65 m from a rail and .55 m from a trunk. */
const push=(p,walls2=walls)=>{for(const w of walls2){const ex=w.x2-w.x1,ez=w.z2-w.z1,q=Math.max(0,Math.min(1,((p.x-w.x1)*ex+(p.z-w.z1)*ez)/(ex*ex+ez*ez||1))),dx=p.x-w.x1-ex*q,dz=p.z-w.z1-ez*q,l=H(dx,dz);if(l<.65&&l>1e-6){p.x=w.x1+ex*q+dx/l*.65;p.z=w.z1+ez*q+dz/l*.65;}}for(const c of posts){const dx=p.x-c.x,dz=p.z-c.z,l=H(dx,dz),q=c.r+.55;if(l<q&&l>1e-6){p.x=c.x+dx/l*q;p.z=c.z+dz/l*q;}}return p;};
const deep=(x,z)=>floor(x,z)-ground(x,z)>.7;
/* Where can she have come from? Plain counting of squares outwards from her, without the way-finder: a corner that is closed all round is no place a child can stand. */
function open(me){const R=120,N=2*R+1,X=i=>me.x+(i-R)*.5,Z=j=>me.z+(j-R)*.5,ok=new Uint8Array(N*N),near=walls.filter(w=>Math.min(w.x1,w.x2)<me.x+61&&Math.max(w.x1,w.x2)>me.x-61&&Math.min(w.z1,w.z2)<me.z+61&&Math.max(w.z1,w.z2)>me.z-61),free=(x,z)=>wallRoom(near,x,z)>=.6&&!posts.some(c=>H(c.x-x,c.z-z)<c.r+.5)&&!deep(x,z),list=[[R,R]];ok[R+N*R]=1;while(list.length){const [i,j]=list.pop();for(const [a,b]of [[i+1,j],[i-1,j],[i,j+1],[i,j-1]]){if(a<0||b<0||a>=N||b>=N||ok[a+N*b]||!free(X(a),Z(b)))continue;ok[a+N*b]=1;list.push([a,b]);}}
 return p=>{const i=Math.round((p.x-me.x)/.5)+R,j=Math.round((p.z-me.z)/.5)+R;for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)if(ok[i+a+N*(j+b)]&&H(X(i+a)-p.x,Z(j+b)-p.z)<.8&&wallRoom(near,p.x,p.z)>=.6)return true;return false;};}
/* Somebody who walks straight at the feather, whatever it hangs over. Returns the seconds, or 0 when she hangs. */
function walk(from,goal,{speed=5.5,near=1.9,lines=walls}={}){const p=push({...from},lines),path=createPathSense({walls:()=>lines,posts:()=>posts,shut:deep});let best=1e9,since=0;for(let t=0;t<240;t+=1/20){if(H(goal.x-p.x,goal.z-p.z)<near)return t+.01;const q=path.next(p,goal,1/20),w=q||goal,d=H(w.x-p.x,w.z-p.z),left=q?q.left:d;if(left<best-.05){best=left;since=t;}if(t-since>20)return 0;if(d>1e-3){p.x+=(w.x-p.x)/d*speed/20;p.z+=(w.z-p.z)/d*speed/20;}push(p,lines);}return 0;}
if(!only)await test('home from anywhere round the washing line: none of 110 places holds her, slow or fast',()=>{
 for(const speed of [1.45,5.5]){const bad=[];for(let z=-10;z>=-19;z--)for(let x=30;x<=40;x++){let p={x,z},t=0;for(const g of [P.way[9],P.way[12],P.way[14],P.door]){const s=walk(p,g,{speed,near:2.1});if(!s){bad.push([x,z,g.x,g.z]);break;}t+=s;p={x:g.x+.6,z:g.z+.4};}}assert.deepEqual(bad,[],'speed '+speed);}
 // and straight for the door, with nothing on the way to help
 const bad=[];for(let z=-10;z>=-19;z--)for(let x=30;x<=40;x++)if(!walk({x,z},P.door))bad.push([x,z]);assert.deepEqual(bad,[]);
});
if(!only)await test('to the door of the old stall from every side of the little hut, whose walls are walls',()=>{
 const lines=[...walls,...HUT],bad=[];let k=0,round=0;for(const speed of [1.45,5.5])for(let r=2.6;r<=8;r+=.9)for(let a=0;a<6.28;a+=.35){const p={x:STALL.x+Math.sin(a)*r,z:STALL.z+Math.cos(a)*r};if(wallRoom(lines,p.x,p.z)<.7)continue;const s=walk(p,P.door,{speed,lines});k++;if(!s)bad.push([+p.x.toFixed(1),+p.z.toFixed(1),speed]);if(createPathSense({walls:()=>lines}).find(p,P.door)?.length>1)round++;}assert.deepEqual(bad,[]);assert.ok(k>150&&round>40,k+' '+round);
});
if(!only)await test('round a corner, along a fence, and no way at all',()=>{
 const W=[{x1:0,z1:-6,x2:0,z2:6},{x1:0,z1:6,x2:8,z2:6}],s=createPathSense({walls:()=>W}),a={x:2,z:0},b={x:-2,z:0},way=s.find(a,b);assert.ok(way.length>=2);let q=a;for(const p of way){assert.ok(s.clear(q,p));q=p;}assert.deepEqual([q.x,q.z],[-2,0]);assert.equal(s.next({x:3,z:-9},{x:-3,z:-9}),null,'an open way needs no corner');
 const box=[[4,4,-4,4],[-4,4,-4,-4],[-4,-4,4,-4],[4,-4,4,4]].map(([x1,z1,x2,z2])=>({x1,z1,x2,z2})),shut=createPathSense({walls:()=>box});assert.equal(shut.find({x:0,z:0},{x:9,z:0}),null);assert.equal(shut.next({x:0,z:0},{x:9,z:0}),null,'then the feather stays over the goal');
});
if(!only)await test('what stands in the way of a picture, and what does not',()=>{
 const eye={x:0,y:1,z:0},look={x:0,z:1},f=[{x:0,y:.9,z:3}],reed=(x,z,h=1.6)=>({x,z,y:0,top:h,r:.15});assert.ok(inTheWay(reed(.3,.8),eye,look,f),'a stalk before the lens');assert.ok(inTheWay(reed(.1,2.4),eye,look,f),'a stalk before her face');assert.ok(!inTheWay(reed(1.4,2.6),eye,look,f),'a stalk at the edge may stay');assert.ok(!inTheWay(reed(0,3.4),eye,look,f),'and one behind her');assert.ok(!inTheWay(reed(0,-1),eye,look,f),'and one behind the eye');assert.ok(!inTheWay(reed(.2,1.6,.3),eye,look,f),'and short grass');
 // the eye goes round her head, never through it, and without a jump
 for(const head of [{x:.02,y:1.5,z:3},{x:0,y:1.5,z:3},{x:-.5,y:1.7,z:2},{x:.9,y:1.2,z:4}]){const a={x:0,y:1.5,z:0},b={x:0,y:1.6,z:6};let was=null,least=9;for(let e=0;e<=1.0001;e+=.01){const p=roundHead({x:0,y:1.5+.1*e,z:6*e},a,b,Math.min(1,e),head);least=Math.min(least,H(p.x-head.x,p.y-head.y,p.z-head.z));if(was)assert.ok(H(p.x-was.x,p.y-was.y,p.z-was.z)<.16,'a jump at '+e);was=p;}assert.ok(least>1,'as near as '+least);assert.ok(H(was.x,was.z-6)<1e-6);}
 assert.deepEqual(roundHead({x:0,y:0,z:1},{x:0,y:0,z:0},{x:0,y:0,z:2},.5,{x:0,y:0,z:.4}),{x:0,y:0,z:1},'close to her on purpose stays close');
 assert.ok(inTheWay({x:-1.4,z:2,tx:.2,tz:2,y:0,top:1.1,r:.1},eye,look,f),'one that leans across');
});
// ---------------------------------------------------------------- every step, taken up again
const listeners={keydown:[],keyup:[],blur:[]};globalThis.addEventListener=(k,f)=>listeners[k]?.push(f);globalThis.removeEventListener=(k,f)=>{const l=listeners[k],i=l?.indexOf(f);if(i>=0)l.splice(i,1);};const key=(k,code)=>[...listeners[k]].forEach(g=>g({code}));
const air=await import('../assets/features/air-school.js'),part=await import('../assets/features/foal-tale.js');await warmTale();
const seen={steps:0,goals:0,frames:0,bent:0},hung=[],hidden=[],put=[];
async function again(ch,step){
 for(const l of Object.values(listeners))l.length=0;const f=await taleGame({save:{story:{idx:3,era:1}}});air.install(f.G);part.install(f.G);let turning=0;const D=()=>f.G.foalTale.qa.director(),T=f.T,m=new T.Matrix4(),v=new T.Vector3(),e=new T.Vector3(),h=new T.Vector3();
 const pilot=createPilot(f.G,D,{press:on=>D().hands.press(on),stroke:s=>{const c=s>0?'KeyD':'KeyA';key('keydown',c);key('keyup',c);},turn:v=>{if(v===turning)return;if(turning)key('keyup',turning>0?'KeyD':'KeyA');turning=v;if(v)key('keydown',v>0?'KeyD':'KeyA');},go(a,d){f.P.heading+=Math.atan2(Math.sin(a-f.P.heading),Math.cos(a-f.P.heading))*.35;f.keys.fwd=true;f.keys.run=d>7;},stop(){f.keys.fwd=f.keys.up=f.keys.down=false;f.keys.turn=0;if(turning){key('keyup',turning>0?'KeyD':'KeyA');turning=0;}},fly(o){f.keys.fwd=false;f.keys.up=!!o.up;f.keys.down=!!o.down;f.keys.turn=o.turn;}});
 await f.play(1);const L=TALE.find(c=>c.ch===ch).steps,first=ch===12&&L.indexOf(step)>L.indexOf('name')?'name':step;await f.G.foalTale.qa.jump(ch,first);const name=ch+'.'+step,at=()=>{const s=f.G.foalTale.state();return s.ch+'.'+s.step;};let placed=false,goal='',k=0,t0=f.time;
 // she has to be in the stable for the last steps: played up to there, then "Later", then taken up again
 if(first!==step){while(at()!==name&&f.time-t0<300){const d=D();if(d&&!d.run&&!d.ui.starting&&!d.ui.paged&&d.idle())await f.G.foalTale.go();await f.play(.5,()=>{pilot.step(1/30);return at()===name;});}D().leave('later');await f.play(1.5);t0=f.time;}
 const look=()=>{
  const d=D();if(!d?.run||d.run.ch!==ch)return;
  if(!placed&&d.ui.faded<.5&&d.run.t>1.2){placed=true;seen.steps++;const w=wallRoom(walls,f.P.pos.x,f.P.pos.z),q=Math.min(...posts.map(c=>H(c.x-f.P.pos.x,c.z-f.P.pos.z)-c.r));if(!f.P.flying&&(w<.3||q<.25||deep(f.P.pos.x,f.P.pos.z)))put.push([name,+f.P.pos.x.toFixed(1),+f.P.pos.z.toFixed(1),+w.toFixed(2),+q.toFixed(2)]);}
  const g=d.goal;if(g&&goal!==g.x.toFixed(1)+','+g.z.toFixed(1)){goal=g.x.toFixed(1)+','+g.z.toFixed(1);seen.goals++;/* from where she is, and from twelve places round her: a child does not stand still */const came=f.P.flying||!f.P.onFoot?null:open(f.P.pos);if(came&&H(g.x-f.P.pos.x,g.z-f.P.pos.z)<58&&!came(push({x:g.x,z:g.z})))put.push([name+' has no way to '+goal]);for(let i=0;came&&i<13;i++){const a=i*Math.PI/6,r=i?2.5+(i%3)*2:0,p={x:f.P.pos.x+Math.sin(a)*r,z:f.P.pos.z+Math.cos(a)*r};if(i&&(deep(p.x,p.z)||H(g.x-p.x,g.z-p.z)>66||wallRoom(walls,p.x,p.z)<.66||!came(p)))continue;if(!f.P.flying&&f.P.onFoot&&!walk(p,g))put.push([name+' to '+goal,+p.x.toFixed(1),+p.z.toFixed(1),i]);}}
  if(++k%8||!d.cam.on||d.veiled||d.ui.faded>.4)return;seen.frames++;const cam=f.G.camera;e.copy(cam.position);const foal=d.foal?.shown?d.foal:null;let near=0,before=0;if(foal){const y=foal.pos.y+(foal.acting==='hide'||foal.acting==='lie'||foal.acting==='sleep'?.45:.8);h.set(foal.pos.x,y,foal.pos.z);}const lookAt=cam.getWorldDirection(new T.Vector3());
  d.props.root.traverse(o=>{if(!o.isInstancedMesh||!o.userData.taleReeds)return;o.updateWorldMatrix(true,false);for(let i=0;i<o.count;i++){o.getMatrixAt(i,m);m.premultiply(o.matrixWorld);if(Math.abs(m.determinant())<1e-3)continue;let n1=0,b1=0;for(let s=.3;s<=1.45;s+=.12){v.set(0,s,0).applyMatrix4(m);const dist=v.distanceTo(e);if(dist<1.7){const w=v.clone().project(cam);if(w.z<1&&Math.abs(w.x)<.85&&Math.abs(w.y)<.75)n1=1;}if(foal){const l=e.distanceTo(h),t=v.clone().sub(e).dot(h.clone().sub(e))/(l*l);if(t>.05&&t<.95&&l<12&&e.clone().lerp(h,t).distanceTo(v)<.14&&h.clone().project(cam).z<1)b1=1;}}near+=n1;before+=b1;}});
  if(d.cam.gliding)return;if(near||before)hidden.push([name,+f.time.toFixed(1),near,before]);seen.bent=Math.max(seen.bent,d.sight.bent);
 };
 while(f.time-t0<420&&at()===name){const d=D();if(d&&!d.run&&!d.ui.starting&&!d.ui.paged&&d.idle())await f.G.foalTale.go();await f.play(.5,()=>{pilot.step(1/30);look();return at()!==name;});if(d?.trouble)throw Error(name+' '+d.trouble);if(pilot.stuck>85){hung.push([name,...pilot.hist.at(-1),+f.P.pos.x.toFixed(1),+f.P.pos.z.toFixed(1)]);return;}}
 if(at()===name)hung.push([name,'did not end']);D().leave('later');
}
for(const c of TALE){if(only&&c.ch!==only)continue;await test('chapter '+c.ch+', '+c.steps.length+' steps, each taken up again',async()=>{const a=[hung.length,hidden.length,put.length];for(const s of c.steps)await again(c.ch,s);assert.deepEqual(hung.slice(a[0]),[],'somebody hangs');assert.deepEqual(put.slice(a[2]),[],'put down where there is no way on');assert.equal(hidden.length-a[1],0,'something stands before the picture: '+JSON.stringify(hidden.slice(a[1],a[1]+12)));});}
console.log(JSON.stringify(seen));console.log(n+' checks'+(process.exitCode?', NOT all good':', all good'));process.exit(process.exitCode||0);
