// What is done in every picture must be cheap: no lists over the whole ranch, no writing of what is there already, and the same results.
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8'),page=read('ranch3d.html');
const part=(from,to)=>{const i=page.indexOf(from);assert.ok(i>=0,from);return page.slice(i,page.indexOf(to,i));};
test('trunks and fences push the horse out exactly as before',()=>{
 let seed=11;const R=()=>(seed=(seed*16807)%2147483647)/2147483647,groundH=(x,z)=>Math.sin(x*.2)+Math.cos(z*.15),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const make=new Function('colliders','walls','player','groundH',part('function keepOutOfRound(){','function tickWorld(stepSeconds){').replace(/let trustWasShown=true;\n/,'')+'\nreturn {keepOutOfRound,keepOutOfFences};');
 const colliders=Array.from({length:900},(_,i)=>({x:R()*60-30,z:R()*60-30,r:R()*1.6,...(i%7===0?{precise:true}:{}),...(i%5===0?{height:R()*2}:{}),...(i%11===0?{terrainCliff:true,topY:R()*2}:{}),...(i%13===0?{climb:true}:{})}));
 const walls=Array.from({length:160},(_,i)=>{const x=R()*60-30,z=R()*60-30;return i%40===0?{x1:x,z1:z,x2:x,z2:z}:{x1:x,z1:z,x2:x+R()*9-4.5,z2:z+R()*9-4.5};});
 const before=p=>{
  for(const c of colliders){if(c.precise||p.y>=(c.height??Math.max(2.5,c.r*2.5)))continue;if(c.terrainCliff&&groundH(p.pos.x,p.pos.z)+p.y>=c.topY)continue;if(c.climb&&p.onFoot)continue;const ox=p.pos.x-c.x,oz=p.pos.z-c.z,d2=ox*ox+oz*oz,rad=c.r+.55;if(d2<rad*rad){const d=Math.sqrt(d2);if(d<.02){p.pos.x=c.x+Math.sin(p.heading+Math.PI)*rad;p.pos.z=c.z+Math.cos(p.heading+Math.PI)*rad;}else{p.pos.x=c.x+ox/d*rad;p.pos.z=c.z+oz/d*rad;}}}
  for(const w of walls){const abx=w.x2-w.x1,abz=w.z2-w.z1,tt=clamp(((p.pos.x-w.x1)*abx+(p.pos.z-w.z1)*abz)/(abx*abx+abz*abz),0,1),cx=w.x1+abx*tt,cz=w.z1+abz*tt,ox=p.pos.x-cx,oz=p.pos.z-cz,d2=ox*ox+oz*oz,rad=.65;if(d2<rad*rad){const d=Math.sqrt(d2);if(d<.02){const nl=Math.hypot(abz,abx)||1;p.pos.x=cx+(-abz/nl)*rad;p.pos.z=cz+(abx/nl)*rad;}else{p.pos.x=cx+ox/d*rad;p.pos.z=cz+oz/d*rad;}}}
 };
 for(let i=0;i<1500;i++){const at={x:R()*60-30,z:R()*60-30},state={y:i%3?0:R()*3,heading:R()*6,onFoot:i%4===0},a={...state,pos:{...at}},b={...state,pos:{...at}};if(i%50===0){at.x=a.pos.x=b.pos.x=colliders[i%900].x;at.z=a.pos.z=b.pos.z=colliders[i%900].z;}
  before(a);const f=make(colliders,walls,b,groundH);f.keepOutOfRound();f.keepOutOfFences();assert.deepEqual(b.pos,a.pos,'place '+i);}
});
test('a strap of the reins is lit as three.js would light it',async()=>{
 const T=await import('../assets/vendor/three/build/three.module.js'),src=read('assets/native-rider.js'),i=src.indexOf('export function faceNormals'),{faceNormals}=await import('data:text/javascript,'+encodeURIComponent(src.slice(i,src.indexOf('export function ribbon',i))));
 const g=new T.IcosahedronGeometry(1,2),index=[...Array(g.attributes.position.count).keys()];g.setIndex(index);g.deleteAttribute('normal');g.computeVertexNormals();const n=new Float32Array(g.attributes.position.array.length);faceNormals(g.attributes.position.array,index,n);assert.deepEqual([...n],[...g.attributes.normal.array]);
});
test('far from the mountain the water has its answer at once, near it nothing changed',async()=>{
 const {waterFootprintAt}=await import('../assets/hollowpeak-design.mjs'),far=waterFootprintAt(300,300,2);assert.equal(far.inside,false);assert.equal(far.level,null);assert.equal(far.overlaps,0);
 let wet=0;for(let x=-330;x<=-60;x+=3)for(let z=-330;z<=-60;z+=3)if(waterFootprintAt(x,z).inside)wet++;assert.ok(wet>10,'the lakes are found: '+wet);
});
test('labels are written only when their words change',()=>{
 for(const id of ['gaitEl','questTrack','ctx','tameHud'])assert.doesNotMatch(page,new RegExp("\\$\\('"+id+"'\\)\\.textContent="),id);
 const say=new Function(page.match(/const say=\(el,text\)=>\{.*\};/)[0]+'return say;')();let writes=0;const el={v:'',get textContent(){return this.v;},set textContent(t){writes++;this.v=t;}};say(el,'a');say(el,'a');say(el,7);say(el,'7');say(null,'x');assert.equal(writes,2);
 assert.doesNotMatch(read('assets/features/course-engine.js'),/ge\.textContent/);
});
