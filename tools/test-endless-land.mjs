// Larkgate Valley: the ground, the joins with the old countryside, and the border she rides in.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {Worker} from 'node:worker_threads';
// The backdrop paints two small pictures when it is made; a page-less run needs a stand-in.
const any=()=>new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?()=>0:k==='data'?new Uint8ClampedArray(4*1024*1024):k==='then'?undefined:any(),apply:()=>any(),set:()=>true,construct:()=>any()});
globalThis.document={createElement:()=>any(),createElementNS:()=>any()};globalThis.Image=function(){return any();};
const THREE=await import('../assets/vendor/three/build/three.module.js');
const L=await import('../assets/endless/land.mjs'),Tile=await import('../assets/endless/tile.mjs'),Gate=await import('../assets/endless/gate-scenery.mjs');
const {createOuterLandscape,foothillHeight}=await import('../assets/outer-landscape.js');
const {regionalProfileAt}=await import('../assets/regional-landscape.mjs');
const {createTerrainSurface}=await import('../assets/terrain-realism.js');
const {installBackdrop}=await import('../assets/world-art.js');

// Home's edge as the running game drew it (tools/fixtures/larkgate-surroundings.json, saved from
// the page). In the game itself the valley reads the live mesh; this copy only feeds the test.
const saved=JSON.parse(fs.readFileSync(new URL('./fixtures/larkgate-surroundings.json',import.meta.url)));
const S=513,at=(rows,q)=>{const i=Math.round((q+500)/L.STEP)-saved.first;return i>=0&&i<rows.length?rows[i]:0;};
const edgeHeight=(x,z)=>x>=500?at(saved.edgeX,z):z>=500?at(saved.edgeZ,x):0;
function homeMesh(){
 const g=new THREE.PlaneGeometry(1000,1000,S-1,S-1);g.rotateX(-Math.PI/2);const p=g.attributes.position;
 for(let i=0;i<p.count;i++)p.setY(i,edgeHeight(p.getX(i),p.getZ(i)));
 g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(p.count*3).fill(.8),3));g.computeVertexNormals();
 return new THREE.Mesh(g,new THREE.MeshStandardMaterial());
}
const home=homeMesh(),scene=new THREE.Scene(),outer=createOuterLandscape({THREE,scene,heightAt:edgeHeight,groundMesh:home}),ring=outer.mesh;
function around(){
 const g=home.geometry,p=g.attributes.position,n=g.attributes.normal,c=g.attributes.color,out={edgeX:new Float32Array(S),edgeZ:new Float32Array(S),normalX:new Float32Array(S*3),normalZ:new Float32Array(S*3),colorX:new Float32Array(S*3),colorZ:new Float32Array(S*3)};
 for(let i=0;i<S;i++)for(const [side,k] of [['X',i*S+S-1],['Z',(S-1)*S+i]]){out['edge'+side][i]=p.getY(k);for(const [to,a] of [['normal',n],['color',c]])for(let q=0;q<3;q++)out[to+side][i*3+q]=a.array[k*3+q];}
 return {...out,...Gate.readRing(ring)};
}
const data=around(),old=Tile.surroundings(data,foothillHeight,regionalProfileAt),land=Tile.createLand(old);
const wanted=[];for(let tz=0;tz<20;tz++)for(let tx=0;tx<20;tx++)if(Tile.tileWanted(tx,tz))wanted.push([tx,tz]);
const tiles=new Map(wanted.map(([tx,tz])=>[tx*64+tz,Tile.buildTile(land,old,tx,tz)]));
const digest=list=>{const h=createHash('sha256');for(const t of list)for(const k of ['position','normal','valley','bloom','color','trees','rocks'])h.update(new Uint8Array(t[k].buffer,t[k].byteOffset,t[k].byteLength));return h.digest('hex');};
const random=(()=>{let s=0x2f6e2b1;return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};})();
const ray=a=>[Math.cos(a),Math.sin(a)];

test('the saved copy of home\'s edge still fits the saved ring, so it can be trusted here',()=>{
 for(const [rows,ref] of [[data.rayA,saved.rayA],[data.rayB,saved.rayB]]){assert.equal(rows.length,ref.length);rows.forEach((r,i)=>{assert.ok(Math.abs(r[0]-ref[i][0])<.01);assert.ok(Math.abs(r[1]-ref[i][1])<.002,`ring row ${i}: ${r[1]} now, ${ref[i][1]} saved`);});}
});
test('the same seed gives the same valley every time, also on a worker thread',async()=>{
 const again=Tile.createLand(Tile.surroundings(around(),foothillHeight,regionalProfileAt)),pick=wanted.filter((_,i)=>i%5===0);
 const here=digest(pick.map(([a,b])=>tiles.get(a*64+b)));
 assert.equal(digest(pick.map(([a,b])=>Tile.buildTile(again,old,a,b))),here);
 const code=`import {parentPort,workerData as d} from 'node:worker_threads';import {createHash} from 'node:crypto';
  const T=await import(d.tile),{foothillHeight}=await import(d.outer),{regionalProfileAt}=await import(d.region);
  const old=T.surroundings(d.around,foothillHeight,regionalProfileAt),land=T.createLand(old),h=createHash('sha256');
  for(const [a,b] of d.pick){const t=T.buildTile(land,old,a,b);for(const k of ['position','normal','valley','bloom','color','trees','rocks'])h.update(new Uint8Array(t[k].buffer,t[k].byteOffset,t[k].byteLength));}
  parentPort.postMessage(h.digest('hex'));`;
 const url=p=>new URL(p,import.meta.url).href;
 const there=await new Promise((yes,no)=>{const w=new Worker(new URL('data:text/javascript,'+encodeURIComponent(code)),{workerData:{around:data,pick,tile:url('../assets/endless/tile.mjs'),outer:url('../assets/outer-landscape.js'),region:url('../assets/regional-landscape.mjs')}});w.once('message',yes);w.once('error',no);});
 assert.equal(there,here);
});
test('neighbouring squares share their edges exactly and hold no bad number',()=>{
 let shared=0;
 for(const t of tiles.values()){
  for(const k of ['position','trees','rocks','heights'])for(const v of t[k])if(!Number.isFinite(v))assert.fail(`${k} in ${t.tx},${t.tz}`);
  const right=tiles.get((t.tx+1)*64+t.tz),below=tiles.get(t.tx*64+t.tz+1);
  for(let i=0;i<=64;i++){if(right){assert.equal(t.heights[i*65+64],right.heights[i*65]);shared++;}if(below){assert.equal(t.heights[64*65+i],below.heights[i]);shared++;}}
 }
 assert.ok(shared>3000);
});
test('the ground under her hooves is the drawn ground, with or without its square',()=>{
 let n=0;
 while(n<10000){
  const x=300+random()*1250,z=250+random()*1250;if(!L.onLand(x,z,0))continue;n++;
  const gx=(x+500)/L.STEP,gz=(z+500)/L.STEP,ix=Math.floor(gx),iz=Math.floor(gz),t=tiles.get(Math.floor(ix/64)*64+Math.floor(iz/64));assert.ok(t,`no square at ${x},${z}`);
  const drawn=land.heightAt(x,z,(i,j)=>{const a=i-t.tx*64,b=j-t.tz*64;return t.heights[b*65+a];});
  assert.equal(drawn,land.heightAt(x,z));
 }
});
test('it meets home\'s edge to the millimetre',()=>{
 let n=0;
 for(let j=0;j<=512;j++){
  const q=j*L.STEP-500;
  if(L.inset(500,q)>=0){assert.ok(Math.abs(land.heightNode(512,j)-data.edgeX[j])<1e-3,`x=500 z=${q}`);n++;}
  if(L.inset(q,500)>=0){assert.ok(Math.abs(land.heightNode(j,512)-data.edgeZ[j])<1e-3,`x=${q} z=500`);n++;}
 }
 assert.ok(n>120);
});
test('it meets both cut edges of the old ring, and lies just under what is left of it',()=>{
 let widest=0;
 for(const [rows,q] of [[data.rayA,L.GATE.a],[data.rayB,L.GATE.b]]){
  const l=Math.hypot(...q);
  for(let r=l+2;r<1590;r+=3){
   const i=rows.findIndex(a=>a[0]>=r),a=rows[i-1],b=rows[i],ring=a[1]+(b[1]-a[1])*(r-a[0])/(b[0]-a[0]),h=land.heightAt(q[0]/l*r,q[1]/l*r);
   widest=Math.max(widest,Math.abs(h-ring));
  }
 }
 // Two metres of ground lie between two heights, so the join may step a little, never gape.
 assert.ok(widest<.22,`largest step at a cut ${widest.toFixed(3)} m`);
});
test('it is dry, and nowhere too steep to ride',()=>{
 const riverZ=x=>120+Math.sin(x*.012)*45;let steep=0,n=0;
 for(let u=620;u<1250;u+=2.5)for(let v=-.1405*u;v<.1405*u;v+=2.5){
  const [x,z]=L.place(u,v);if(L.atHome(x,z)||L.outside(x,z))continue;n++;
  const h=land.heightAt(x,z),s=Math.hypot(land.heightAt(x+1,z)-h,land.heightAt(x,z+1)-h);steep=Math.max(steep,s);
  assert.ok(Math.abs(z-riverZ(x))>60,'the river never comes here');
 }
 assert.ok(n>20000);assert.ok(Math.atan(steep)*57.2958<32,`steepest ${(Math.atan(steep)*57.2958).toFixed(1)} degrees`);
});
test('the far end runs under the last mountain ridge, which stays',()=>{
 const holder={add(g){this.g=g;}};installBackdrop({THREE,scene:holder});const far=holder.g.children.find(m=>m.userData.regionalLayer===0),p=far.geometry.attributes.position;
 const ridge=(a,r)=>{const i=Math.round(((a%(2*Math.PI))+2*Math.PI)%(2*Math.PI)/(2*Math.PI)*512)%512;let was=null;for(let j=0;j<=48;j++){const k=j*513+i,q=Math.hypot(p.getX(k),p.getZ(k)),y=p.getY(k);if(was&&q>=r&&was[0]<=r)return was[1]+(y-was[1])*(r-was[0])/(q-was[0]);was=[q,y];}return -99;};
 for(let a=.526;a<.869;a+=.004){const [c,s]=ray(a),r=L.GATE.drawRadius-3;assert.ok(land.height(c*r,s*r)<ridge(a,r)-.3,`gap under the ridge at angle ${a.toFixed(3)}`);}
});
test('the big mountains on both sides stand clear of the gap',()=>{
 const src=fs.readFileSync(new URL('../assets/features/world-vistas.js',import.meta.url),'utf8').split('\n');
 const start=src.findIndex(l=>/function massif\(cfg\)/.test(l)),end=src.findIndex((l,i)=>i>start&&/return \{id:cfg\.id/.test(l))+2,ms=src.findIndex(l=>/const MASSIFS=\[/.test(l)),me=src.findIndex((l,i)=>i>ms&&/\]\.map\(cfg/.test(l));
 assert.ok(start>0&&end>start&&ms>0&&me>ms,'the mountain maker has moved: measure the gap again');
 const body=['const clamp=(v,a,b)=>v<a?a:v>b?b:v;','const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);};',...src.slice(52,59),'const SKY_BASE=-18;const rockMat=null;const scene={add(){}};const hornRelief=()=>0;',...src.slice(start,end),'return '+src.slice(ms,me).join('\n').replace(/^\s*const MASSIFS=/,'')+'].map(massif);'].join('\n');
 const all=new Function('THREE','regionalProfileAt',body)({...THREE},regionalProfileAt);let below=0,above=9;
 for(const m of all){const p=m.mesh.geometry.attributes.position;for(let i=0;i<p.count;i++){const a=Math.atan2(p.getZ(i),p.getX(i)),r=Math.hypot(p.getX(i),p.getZ(i));if(r>1750||a<0||a>1.57)continue;if(a<.70)below=Math.max(below,a);else above=Math.min(above,a);}}
 const lowest=Math.atan2(L.GATE.a[1],L.GATE.a[0]),highest=Math.atan2(L.GATE.b[1],L.GATE.b[0]);
 assert.ok(below<lowest-.02&&above>highest+.02,`mountains end at ${below.toFixed(3)} and begin at ${above.toFixed(3)}; the gap is ${lowest.toFixed(3)} to ${highest.toFixed(3)}`);
});
test('only the old hills inside the gap are left out, in one straight cut on each side',()=>{
 const open=Gate.without(THREE,ring.geometry,(x,z)=>x>0&&z>0&&L.inset(x,z)>0),kept=open.index.array,p=ring.geometry.attributes.position;
 assert.ok(kept.length<ring.geometry.index.count);assert.equal(open.attributes.position,p);
 for(const i of kept)if(p.getX(i)>0&&p.getZ(i)>0)assert.ok(L.inset(p.getX(i),p.getZ(i))<.01,'a kept triangle reaches into the gap');
 const gone=ring.geometry.index.count-kept.length;assert.ok(gone/3>2000&&gone/3<4500,`${gone/3} triangles left out`);
});
test('trees and stones keep off the worn way, stand on the land and are the same for everyone',()=>{
 let trees=0,pines=0;
 for(const t of tiles.values()){
  for(let i=0;i<t.trees.length;i+=7){const x=t.trees[i],z=t.trees[i+2];trees++;if(t.trees[i+5]===0)pines++;assert.ok(L.wayDistance(x,z)>4.4,'a tree on the way');assert.ok(!L.atHome(x,z));assert.ok(L.inset(x,z)>-100);assert.ok(Math.abs(t.trees[i+1]-(L.inset(x,z)<-.5?land.outsideAt(x,z)-.35:land.heightAt(x,z)))<2e-3);}
  for(let i=0;i<t.rocks.length;i+=7)assert.ok(L.wayDistance(t.rocks[i],t.rocks[i+2])>3.5);
 }
 let logs=0;for(const t of tiles.values())for(let i=0;i<t.logs.length;i+=6){logs++;assert.ok(L.wayDistance(t.logs[i],t.logs[i+2])-t.logs[i+3]/2>2.2,'a fallen trunk lies on the way');}
 assert.ok(logs>5&&logs<40,`${logs} fallen trunks`);
 assert.ok(trees>3000&&trees<9000,`${trees} trees`);assert.ok(pines>1500);
 for(const r of L.GATE_ROCKS)if(r.group==='gate')assert.ok(L.wayDistance(r.x,r.z)-r.size*.5>6,'a gate rock stands on the way');
});
test('a thousand wild rides stay where riding is allowed and never jump',()=>{
 let farthest=0;
 for(let k=0;k<1000;k++){
  let u=460+random()*780,p=L.wayPoint(u),x=p.x,z=p.z,h=random()*6.283;
  for(let i=0;i<600;i++){
   h+=(random()-.5)*.5;const px=x,pz=z,dx=Math.sin(h)*.3,dz=Math.cos(h)*.3;x+=dx;z+=dz;
   const r=Math.hypot(x,z);if(r>L.GATE.homeRadius){const b=L.resolveBorder(x,z);x=b.x;z=b.z;}
   assert.ok(Math.hypot(x-px,z-pz)<=.81,'a jump');const o=L.outside(x,z);if(o){farthest=Math.max(farthest,o.distance);assert.ok(o.distance<.65,`${o.distance} m outside`);}
  }
 }
 assert.ok(farthest<.65);
});
test('the way in is one line from Willowmere to the far glade',()=>{
 let was=null;for(let u=430;u<=1285;u+=1){const p=L.wayPoint(u),r=Math.hypot(p.x,p.z);if(r<1248)assert.equal(L.outside(p.x,p.z),null,`the way leaves the land at ${u}`);if(was)assert.ok(Math.hypot(p.x-was.x,p.z-was.z)<1.4);was=p;}
 for(let u=640;u<1200;u+=2){const a=L.wayPoint(u),b=L.wayPoint(u+2);assert.ok(Math.abs(land.heightAt(a.x,a.z)-land.heightAt(b.x,b.z))<.75,`too steep a way at ${u}`);}
});
