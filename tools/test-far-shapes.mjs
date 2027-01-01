// Simpler shapes for what is far away, and bundles for materials whose own shader text leaves the corners alone.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../assets/vendor/three/build/three.module.js';
import {createFarShapes,createFarOwner,reachOf,wanted,FAR} from '../assets/far-shapes.mjs?v=1';
import {createWorldRenderBatches} from '../assets/world-render-batches.mjs';

const done=shapes=>{for(let i=0;i<1e5&&!shapes.work(5);i++);assert.equal(shapes.state.waiting,0);};
const tris=g=>g.index.count/3,solid=()=>new T.MeshStandardMaterial(),leaf=()=>new T.MeshStandardMaterial({alphaTest:.5});
// A bush: cards all over a ball of one metre.
function bush(n=1500){
 const P=[],U=[],I=[];let s=7;const r=()=>(s=(s*16807)%2147483647)/2147483647;
 for(let i=0;i<n;i++){const a=r()*6.283,b=Math.acos(2*r()-1),q=.55+.45*r(),x=Math.sin(b)*Math.cos(a)*q,y=1+Math.cos(b)*q,z=Math.sin(b)*Math.sin(a)*q,w=.05,k=P.length/3;P.push(x-w,y-w,z,x+w,y-w,z,x+w,y+w,z,x-w,y+w,z);U.push(0,0,1,0,1,1,0,1);I.push(k,k+1,k+2,k,k+2,k+3);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();return g;
}
const area=g=>{const p=g.attributes.position,i=g.index.array,a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();let n=0;for(let t=0;t<i.length;t+=3){a.fromBufferAttribute(p,i[t]);b.fromBufferAttribute(p,i[t+1]).sub(a);c.fromBufferAttribute(p,i[t+2]).sub(a);n+=b.cross(c).length()/2;}return n;};

test('only what is heavy gets simpler shapes',()=>{
 assert.deepEqual(wanted(FAR.least-1),[]);const w=wanted(6000);assert.equal(w[0],1000);assert(w.every(n=>n>=FAR.smallest));
 const shapes=createFarShapes({THREE:T});assert.equal(shapes.of(new T.BoxGeometry(1,1,1),solid()),null);
});
test('a solid shape is woven coarser from its own corners and keeps its size',()=>{
 const shapes=createFarShapes({THREE:T}),g=new T.SphereGeometry(1,64,48),r=shapes.of(g,solid());done(shapes);
 assert(r.ready&&r.levels.length>=1);let last=tris(g);
 for(const l of r.levels){assert(l.triangles<last/1.8);last=l.triangles;assert.equal(l.geometry.attributes.position,g.attributes.position,'no corner is stored twice');l.geometry.index.array.forEach(i=>assert(i<g.attributes.position.count));
  assert(Math.abs(area(l.geometry)/area({attributes:g.attributes,index:g.index})-1)<.25,'about as large as the whole');}
});
test('a bush keeps what its leaves cover, and its outline',()=>{
 const shapes=createFarShapes({THREE:T}),g=bush(),r=shapes.of(g,leaf());done(shapes);assert(r.leaf&&r.levels.length);
 const l=r.levels[0];assert(l.triangles<tris(g)/4);const k=area(l.geometry)/area(g);assert(k>.6&&k<1.15,'covers '+k.toFixed(2));
 g.computeBoundingBox();l.geometry.boundingBox=null;l.geometry.computeBoundingBox();const a=g.boundingBox,b=l.geometry.boundingBox;
 for(const v of ['x','y','z']){assert(b.max[v]<a.max[v]+.12&&b.max[v]>a.max[v]-.25);assert(b.min[v]>a.min[v]-.12&&b.min[v]<a.min[v]+.25);}
});
test('a simpler shape is used only where its triangles, leaves and corners are a few pixels large',()=>{
 const shapes=createFarShapes({THREE:T}),r=shapes.of(bush(),leaf());done(shapes);const focal=1000;
 for(const l of r.levels){const d=reachOf(1,l,focal),R=l.geometry.boundingSphere.radius;assert(l.geometry.userData.card/R*focal/d<=FAR.card+1e-6);assert(Math.PI*(focal/d)**2/l.triangles<=FAR.pixels*Math.PI/.6/4*4+1e-6);}
});
function world(){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(50,16/9,.1,4000);camera.position.set(0,2,0);scene.add(camera);camera.lookAt(0,2,-100);scene.updateMatrixWorld();
 const notes=new Map(),renderer={domElement:{height:1000},info:{render:{frame:0}},cullSelfMask:1,properties:{get:m=>{if(!notes.has(m))notes.set(m,{});return notes.get(m);}}};
 const batches=createWorldRenderBatches({THREE:T,scene,camera,renderer}),tick=(n=1)=>{for(let i=0;i<n;i++){renderer.info.render.frame++;scene.updateMatrixWorld();batches.update({milliseconds:50});}};
 const frustum=()=>new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
 return {scene,camera,batches,tick,notes,frustum,focal:1000/(2*Math.tan(25*Math.PI/180))};
}
const settle=w=>{for(let i=0;i<4000&&(i<60||w.batches.far.waiting);i++)w.tick();w.tick(20);};
test('far rows of a patch stand exactly where the patch has them',()=>{
 const w=world(),g=new T.SphereGeometry(.5,40,30),m=new T.InstancedMesh(g,solid(),30),at=new T.Matrix4();for(let i=0;i<30;i++)m.setMatrixAt(i,at.makeTranslation(i%5*2-4,0,-i*9));
 m.position.set(3,1,-20);m.rotation.y=.2;w.scene.add(m);settle(w);
 const view=m.renderView;assert(view,'the patch has a view');m.updateMatrixWorld();view.select(w.frustum(),w.camera);
 const far=w.batches.group.children.filter(o=>o.name.startsWith('Far shapes'));assert(far.length);let rows=view.count;const places=new Set();
 const note=(mesh,array,n)=>{mesh.updateMatrixWorld(true);for(let i=0;i<n;i++){const p=new T.Vector3(array[i*16+12],array[i*16+13],array[i*16+14]).applyMatrix4(mesh.matrixWorld);places.add(p.toArray().map(v=>v.toFixed(2)).join());}};
 note(m,view.instanceMatrix.array,view.count);for(const o of far){o.renderView.select(w.frustum(),w.camera);rows+=o.renderView.count;note(o,o.renderView.instanceMatrix.array,o.renderView.count);}
 assert(rows>10&&view.count<rows,'some near, some far');assert.equal(places.size,rows,'nobody twice');
 const own=new Set();for(let i=0;i<30;i++){m.getMatrixAt(i,at);own.add(new T.Vector3().setFromMatrixPosition(at).applyMatrix4(m.matrixWorld).toArray().map(v=>v.toFixed(2)).join());}
 for(const p of places)assert(own.has(p),p+' is a place of the patch');
});
test('the crown of a tree keeps all its leaves',()=>{
 const w=world(),g=bush(),m=new T.InstancedMesh(g,leaf(),12),at=new T.Matrix4();for(let i=0;i<12;i++)m.setMatrixAt(i,at.makeScale(5,5,5).setPosition(i*3-18,0,-150-i*10));w.scene.add(m);settle(w);
 m.renderView?.select(w.frustum(),w.camera);for(const o of w.batches.group.children)if(o.name.startsWith('Far shapes')){o.renderView.select(w.frustum(),w.camera);assert.equal(o.renderView.count,0);}
});
test('one heavy stone by itself: whole near, simpler far',()=>{
 const w=world(),mat=solid();mat.onBeforeCompile=()=>{};const o=new T.Mesh(new T.SphereGeometry(1,60,45),mat);o.position.set(0,2,-300);w.scene.add(o);settle(w);
 const v=o.renderView;assert.equal(v.kind,'single');v.select(w.frustum(),w.camera);assert(v.active&&tris(v.geometry)<1000);
 o.position.z=-6;w.tick(2);v.select(w.frustum(),w.camera);assert(!v.active);
});
test('own colours may be bundled, own corners never',()=>{
 const w=world(),make=(text,note,same)=>{const m=solid();m.onBeforeCompile=text;m.customProgramCacheKey=()=>'own-1';if(note!==undefined)w.notes.set(m,{vertexAsMade:note,uniforms:{lift:{value:1}}});if(same)m.userData.sameLook={lift:same};return m;};
 const text=s=>s,rows=[],add=(m,x)=>{const o=new T.Mesh(new T.BoxGeometry(1,1,1),m);o.position.set(x,1,-20);w.scene.add(o);rows.push(o);return o;};
 const one=make(text,true),a=add(one,0),b=add(one,2),c=add(make(text,true,'dye'),4),d=add(make(text,true,'dye'),6),e=add(make(text,true,'other'),8),moved=add(make(text,false),10),unseen=add(make(text),12);settle(w);
 const cls=o=>{for(const k of w.batches.classes.values())for(const q of k.members)if(q.mesh===o)return k;return null;};
 assert(cls(a)&&cls(a)===cls(b),'the same material');assert(cls(c)&&cls(c)===cls(d),'two materials that look the same');assert.notEqual(cls(c),cls(e),'another colour');assert.notEqual(cls(a),cls(c));
 assert.equal(cls(moved),null,'a text that moves corners');assert.equal(cls(unseen),null,'nobody has read its text yet');
});
test('patches whose text only paints are drawn by one mesh, as soon as their program is known',()=>{
 const w=world(),make=()=>{const m=solid();m.onBeforeCompile=s=>s;m.customProgramCacheKey=()=>'petals';return m;},paint=make(),bend=make(),g=new T.SphereGeometry(.1,8,6),at=new T.Matrix4();
 const patch=(m,x)=>{const o=new T.InstancedMesh(g,m,5);for(let i=0;i<5;i++)o.setMatrixAt(i,at.makeTranslation(i,0,0));o.position.set(x,0,-20);w.scene.add(o);return o;};
 for(let i=0;i<4;i++){patch(paint,i*3);patch(bend,i*3);}settle(w);const shared=()=>w.batches.group.children.filter(o=>o.name.startsWith('Shared patches'));assert.equal(shared().length,0);
 w.notes.set(paint,{vertexAsMade:true,uniforms:{}});w.notes.set(bend,{vertexAsMade:false,uniforms:{}});settle(w);
 assert.equal(shared().length,1);assert.equal(shared()[0].material,paint);
});
test('a bundle far away takes simpler shapes, near it is whole, its shadow always',()=>{
 const w=world(),m=solid(),g=new T.SphereGeometry(1,50,40);for(const z of [-300,-303,-306]){const o=new T.Mesh(g.clone(),m);o.castShadow=true;o.position.set(0,2,z);w.scene.add(o);}settle(w);settle(w);
 const mesh=w.batches.group.children.find(o=>o.multiRange);assert(mesh);const count=pass=>{mesh.multiRange.select(pass,w.frustum(),w.camera);const p=mesh.multiRange.passes[pass];let n=0;for(let i=0;i<p.count;i++)n+=p.counts[i]/3;return n;},all=3*tris(g);
 assert(count(0)<all/4,'far: '+count(0)+' of '+all);assert.equal(count(1),all,'shadow');
 w.camera.position.z=-292;w.tick(2);assert.equal(count(0),all,'near');
});
