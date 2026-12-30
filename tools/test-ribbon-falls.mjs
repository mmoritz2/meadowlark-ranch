/* Ribbon Falls: the rock that was grown for them, the water on it, the way behind the water, its view, and the sound. */
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {register} from 'node:module';
register('data:text/javascript,'+encodeURIComponent(`export async function resolve(s,c,n){if(s==='three')return {url:new URL('../assets/vendor/three/build/three.module.js','${import.meta.url}').href,shortCircuit:true};return n(s,c);}`));
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8'),T=await import('three');
const plan=await import('../assets/ribbon-falls/plan.mjs'),{AT,LIP,POOL,LOW,WAY,WINDOW,covers,behind,FALLS_GLADES}=plan;
const raw=readFileSync(new URL('../assets/models/ribbon-falls/rock.bin',import.meta.url));globalThis.fetch=async()=>({arrayBuffer:async()=>raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length)});
const {loadFalls,rockMaterial}=await import('../assets/ribbon-falls/rock.js'),F=await loadFalls(T,'x'),L=JSON.parse(read('tools/ribbon-falls/ground.json'));
const land=(x,z)=>{const u=(x+AT.x-L.x)/L.step,v=(z+AT.z-L.z)/L.step,i=Math.floor(u),k=Math.floor(v),a=u-i,b=v-k,o=k*L.nx+i,h=L.h;return a+b<=1?h[o]+(h[o+1]-h[o])*a+(h[o+L.nx]-h[o])*b:h[o+L.nx+1]+(h[o+L.nx]-h[o+L.nx+1])*(1-a)+(h[o+1]-h[o+L.nx+1])*(1-b);};
const floorAt=(x,z)=>{const f=F.floor,i=Math.round((x-f.x)/f.step),k=Math.round((z-f.z)/f.step);return i<0||k<0||i>=f.nx||k>=f.nz?null:f.h[k*f.nx+i];};
test('the rock is one piece for close by, a light one for afar and one for the walls',()=>{
 assert(raw.length<1.3e6,'heavy: '+raw.length);const n=g=>g.index.count/3;assert(n(F.near)>30000&&n(F.near)<70000);assert(n(F.far)<11000);assert(n(F.walls)<16000);assert(F.near.attributes.normal&&F.near.attributes.say);assert(!F.walls.attributes.normal);
 for(const g of[F.near,F.far,F.walls]){const b=g.boundingBox;assert(b.min.x>-16&&b.max.x<17&&b.min.z>-12&&b.max.z<18.5&&b.max.y<13.6&&b.min.y>-5,JSON.stringify(b));const p=g.attributes.position;for(let i=0;i<p.count;i+=7){const x=p.getX(i),z=p.getZ(i);assert(p.getY(i)>land(x,z)-1.9,'a piece deep under the land');}}});
test('the water falls free into the upper pool, runs down over the steps and ends in the river',async()=>{
 const {FALL,drop,createWater}=await import('../assets/ribbon-falls/water.js');assert(FALL>1&&FALL<1.3);const top=drop(0),foot=drop(FALL);assert(Math.abs(top[1]-LIP.y)<.1&&Math.abs(foot[1]-POOL.y)<.05);assert(((foot[2]-POOL.z)/POOL.rz)**2+((foot[0]-POOL.x)/POOL.rx)**2<.8,'it misses the pool');
 for(const u of[-1,1])assert(Math.abs((drop(FALL,u)[0]-POOL.x)/POOL.rx)<.8,'the sheet is wider than the pool');
 for(const [name,from,to]of[['steps',POOL.y,LOW.y],['sill',LOW.y,AT.river]]){const w=F.water[name],mid=w.cols>>1,y=i=>w.data[(i*w.cols+mid)*7+1];assert(Math.abs(y(0)-from)<.12);assert(Math.abs(y(w.rows-1)-to)<.25,name+' ends at '+y(w.rows-1));let last=1e9;for(let i=0;i<w.rows;i++){assert(y(i)<last+.06,'uphill');last=y(i);}
  for(let j=0;j<w.cols;j++){let t=-1;for(let i=0;i<w.rows;i++){const q=w.data[(i*w.cols+j)*7+4];assert(q>=t,'water that goes back in time');t=q;}}}
 const w=createWater(T,F.water),names=w.root.children.map(o=>o.name);assert.equal(names.length,6);assert(w.root.children.every(o=>o.material===w.material),'one program for all water');});
test('a horse and its rider fit through behind the water, and the floor never makes a jump',()=>{
 const {position:p}=F.walls.attributes,ix=F.walls.index;let last=null;for(let i=1;i<WAY.length;i++)for(let k=0;k<1;k+=.1){const x=WAY[i-1][0]+(WAY[i][0]-WAY[i-1][0])*k,z=WAY[i-1][1]+(WAY[i][1]-WAY[i-1][1])*k,y=Math.max(land(x,z),floorAt(x,z)??-9);if(last!==null)assert(Math.abs(y-last)<.34,'a step at '+x.toFixed(1)+': '+(y-last).toFixed(2));last=y;
   for(let t=0;t<ix.count;t+=3){const a=ix.getX(t),cx=p.getX(a),cz=p.getZ(a),cy=p.getY(a);if(Math.hypot(cx-x,cz-z)<.72)assert(cy<y+.42||cy>y+2.62,'rock in the way at '+[cx,cy,cz].map(v=>v.toFixed(1)));}}
 assert(behind(AT.x,5.6,AT.z-3.3)&&!behind(AT.x,-1,AT.z+12)&&!behind(AT.x-14,3.4,AT.z-5.7));assert(WINDOW.top-WINDOW.rim>2.5);});
test('the view behind the water stays in the open and turns with the rider',async()=>{
 const {along,on,createWayView}=await import('../assets/ribbon-falls/way-view.mjs');for(const [x,z]of WAY){const q=along(x,z);assert(q.d<1e-6);const a=on(q.t);assert(Math.hypot(a.x-x,a.z-z)<1e-6);}
 let hook;const floor=(x,z)=>floorAt(Math.round((x-AT.x)*2)/2,Math.round((z-AT.z)*2)/2)??-Infinity,camera=new T.PerspectiveCamera(52,1.6,.1,100),P={pos:new T.Vector3(),heading:0,y:0,mesh:{}};globalThis.document={body:{classList:{contains:()=>false}}};
 const G={THREE:T,camera,horse:{player:P},world:{groundH:(x,z)=>Math.max(land(x-AT.x,z-AT.z),floor(x,z)),camOrbit:{yaw:0,dragging:false}},on:(n,f)=>{assert.equal(n,'camera');hook=f;}},falls={floor,built:{}};createWayView(G,falls);const camLook=new T.Vector3();
 for(const way of[1,-1])for(let t=6;t<ALLOW();t+=1){const a=on(t);P.pos.set(a.x+AT.x,0,a.z+AT.z);P.heading=Math.atan2(a.dx*way,a.dz*way);camera.position.copy(P.pos);let own;for(let i=0;i<150;i++)own=hook({camLook,dt:.05});assert.equal(own,true);const e=camera.position,q=along(e.x-AT.x,e.z-AT.z);assert(q.d<1.35,'eye in the wall '+q.d);assert((q.t-t)*way<-1.6,'the eye is before the horse');const y=G.world.groundH(e.x,e.z);assert(e.y-y>1.35&&e.y-y<2.7,'eye at '+(e.y-y));}
 P.pos.set(AT.x-30,0,AT.z);assert.equal(hook({camLook,dt:.05}),false);falls.built=null;P.pos.set(AT.x,0,AT.z-3.3);assert.equal(hook({camLook,dt:.05}),false);function ALLOW(){return along(12,-6.2).t-1;}});
test('ferns stand on the rock, off the way and out of the water; trees and strewn rocks keep off',()=>{
 assert(F.ferns.length>=70);for(const [x,y,z,,,h,,k]of F.ferns){assert(k>=0&&k<4&&h>.2&&h<.8);assert(y>land(x,z)-.1);assert(covers(x+AT.x,z+AT.z,.6),'outside '+x+','+z);assert(Math.hypot((x-POOL.x)/POOL.rx,(z-POOL.z)/POOL.rz)>1);}
 assert(covers(AT.x,AT.z)&&!covers(AT.x-21,AT.z-7)&&!covers(327,78));for(const [x,z]of WAY)assert(FALLS_GLADES.some(g=>Math.hypot(g.x-AT.x-x,g.z-AT.z-z)<g.r),'a tree could stand in the way at '+x);
 assert.match(read('assets/shadow-clock/rules.mjs'),/\.\.\.FALLS_GLADES\]/);});
test('it is heard: louder close by, only its deep voice from afar, and nothing at all across the valley',async()=>{
 const {createWaterSound}=await import('../assets/water-sound.mjs'),s=createWaterSound({}),at=d=>s.near(d,1.5);let last=9;for(const d of[0,5,15,40,90]){const k=at(d);assert(k.all<last&&k.all>=0);last=k.all;}assert(at(4).hiss>.8&&at(70).hiss<.12);assert.equal(at(400).all,0);
 const w=read('assets/features/world-water.js');assert.match(w,/P\.sound=createWaterSound\(G,\{falls:\[\{x:342/);assert.match(w,/for\(let i=0;i<573;i\+\+\)rnd\(\);/,'every later stone keeps its place');});
test('nothing here lights the scene, blocks a frame or takes the picture from somebody else',()=>{
 const all=['plan.mjs','falls.js','build.js','rock.js','water.js','bow.js','way-view.mjs'].map(f=>read('assets/ribbon-falls/'+f)).join('\n');assert(!/PointLight|SpotLight|DirectionalLight\(/.test(all));assert.match(all,/prepareSurface\(walls,F\.walls,null,\{camera:true\}\)/);assert.match(all,/await frame\(\)/);assert.match(all,/followCam\?\.yielding/);
 const m=rockMaterial(T,{map:null,normal:null});assert.equal(m.customProgramCacheKey(),rockMaterial(T,{map:null,normal:null}).customProgramCacheKey());});
