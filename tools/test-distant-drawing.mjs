// What nobody can see at a distance is not drawn, and nothing else is left out.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../assets/vendor/three/build/three.module.js';
import {createWorldRenderBatches} from '../assets/world-render-batches.mjs';

const SKIP=1;
function world(density=.0015){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(50,16/9,.1,4000);if(density)scene.fog=new T.FogExp2(0xffffff,density);
 camera.position.set(0,2,0);scene.add(camera);camera.lookAt(0,2,-100);scene.updateMatrixWorld();
 const renderer={domElement:{height:1000},info:{render:{frame:0}},cullSelfMask:1};
 const batches=createWorldRenderBatches({THREE:T,scene,camera,renderer});
 const tick=(n=1)=>{for(let i=0;i<n;i++){renderer.info.render.frame++;scene.updateMatrixWorld();batches.update();}};
 return {scene,camera,batches,tick,focal:1000/(2*Math.tan(25*Math.PI/180))};
}
// Its own shader keeps a mesh out of the shared batches: it is judged and drawn by itself.
const plain=(material={})=>{const m=new T.MeshStandardMaterial({color:0x808080,...material});m.onBeforeCompile=()=>{};return m;};
function ball(w,radius,distance,material){const mesh=new T.Mesh(new T.SphereGeometry(radius,6,5),plain(material));mesh.position.set(0,2,-distance);w.scene.add(mesh);return mesh;}
const skipped=o=>(o.cullState&SKIP)!==0;

test('haze makes a distant single object too faint to draw',()=>{
 const w=world(),clear=world(0),far=ball(w,1,800),same=ball(clear,1,800);w.tick(3);clear.tick(3);
 assert(1*w.focal/800>1.2,'it is more than a pixel in radius');
 assert(skipped(far),'behind 800 m of haze nobody sees it');
 assert(!skipped(same),'in clear air it is drawn');
});
test('a third of the size always counts, whatever the haze: outlines against the sky stay',()=>{
 const w=world(.02),tree=ball(w,5,1000);w.tick(3);assert(!skipped(tree));
});
test('near things, lit windows and things without haze keep the plain rule',()=>{
 const w=world(),near=ball(w,.2,60),lit=ball(w,1,800,{emissive:0xffcc88,emissiveIntensity:2}),glass=ball(w,1,800,{fog:false});w.tick(3);
 assert(!skipped(near));assert(!skipped(lit));assert(!skipped(glass));
});
test('coming closer shows it again',()=>{
 const w=world(),o=ball(w,1,800);w.tick(3);assert(skipped(o));
 w.camera.position.z=-600;w.tick(1);assert(!skipped(o),'after a jump at once');
});
function rider(w,distance){
 const root=new T.Group(),bones=[new T.Bone(),new T.Bone()];bones[1].position.y=1;bones[0].add(bones[1]);
 const g=new T.BoxGeometry(.9,2,2.2),n=g.attributes.position.count,index=new Uint16Array(n*4),weight=new Float32Array(n*4);for(let i=0;i<n;i++)weight[i*4]=1;
 g.setAttribute('skinIndex',new T.BufferAttribute(index,4));g.setAttribute('skinWeight',new T.BufferAttribute(weight,4));
 const skin=new T.SkinnedMesh(g,plain());skin.add(bones[0]);root.add(skin);root.position.set(0,0,-distance);w.scene.add(root);w.scene.updateMatrixWorld();skin.bind(new T.Skeleton(bones));return {root,skin,bones};
}
const frustum=(w)=>{w.camera.updateMatrixWorld();return new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(w.camera.projectionMatrix,w.camera.matrixWorldInverse));};
test('a rider too small to see sleeps as a whole and wakes when the camera comes back',()=>{
 const w=world(),r=rider(w,1600);w.tick(40);
 assert(r.root.cullSphere&&!frustum(w).intersectsSphere(r.root.cullSphere),'no part of her is gone through');
 w.camera.position.z=-1500;w.tick(1);
 assert(frustum(w).intersectsSphere(r.root.cullSphere),'seen again on the very next picture');assert(!r.root.asleep&&!r.root.held);
});
test('a far rider is placed every second to fourth frame, never a near one',()=>{
 for(const [distance,least,most] of [[30,1,1],[200,1,1],[600,.45,.55],[1200,.2,.3]]){
  const w=world(.0004),r=rider(w,distance);w.tick(40);let placed=0;const n=120;
  for(let i=0;i<n;i++){w.tick(1);if(!r.root.held)placed++;}
  assert(placed/n>=least&&placed/n<=most,distance+' m: placed on '+placed+' of '+n);
 }
});
/* ---------- hidden for a while, then shown again ---------- */
// So many things that one walk over the world takes a dozen pictures, as in the game.
const crowd=w=>{for(let i=0;i<160;i++){const g=new T.Group();for(let k=0;k<49;k++)g.add(new T.Object3D());w.scene.add(g);}};
const walks=(w,n)=>{const to=w.batches.state.cycle+n;let pictures=0;while(w.batches.state.cycle<to){w.tick();pictures++;}return pictures;};
const inPicture=(w,r)=>r.root.visible&&!r.root.asleep&&!r.root.held&&frustum(w).intersectsSphere(r.root.cullSphere)&&[r.skin,...(r.parts||[])].some(o=>o.visible&&!skipped(o));
test('whoever was hidden, near or not, is in the very next picture when shown again',()=>{
 for(const distance of [4,30,150,500]){
  const w=world();crowd(w);const r=rider(w,distance);assert(walks(w,4)/4>8,'a walk takes many pictures');assert(inPicture(w,r));
  for(let shift=0;shift<14;shift++){ // at every place of the walk
   r.root.visible=false;walks(w,3);w.tick(shift);r.root.visible=true;
   for(let i=0;i<30;i++){w.tick();assert(inPicture(w,r),distance+' m, shown '+shift+' pictures into the walk: missing from picture '+(i+1));}
  }
 }
});
test('a body that comes back beside a small part that stayed is in the very next picture',()=>{
 const w=world();crowd(w);const r=rider(w,24),buckle=new T.SkinnedMesh(r.skin.geometry.clone().scale(.004,.004,.004),plain());
 buckle.bind(r.skin.skeleton);r.root.add(buckle);walks(w,4);assert(skipped(buckle),'the buckle is too small to see');
 for(let shift=0;shift<14;shift++){
  r.skin.visible=false;walks(w,4);w.tick(shift);r.skin.visible=true;
  for(let i=0;i<30;i++){w.tick();assert(inPicture(w,r),'missing from picture '+(i+1));}
 }
});
test('one too small to see, hidden and shown again, sleeps as soon as she has been looked at',()=>{
 const w=world();crowd(w);const r=rider(w,1600);walks(w,5);const gone=()=>!frustum(w).intersectsSphere(r.root.cullSphere);assert(gone());
 r.root.visible=false;walks(w,4);r.root.visible=true;walks(w,4);assert(gone());
});
test('wings that can be seen keep the whole animal awake, and reach out of the body',()=>{
 const w=world(),r=rider(w,1100),feather=new T.InstancedMesh(new T.PlaneGeometry(5,1.4),plain(),2);
 feather.setMatrixAt(0,new T.Matrix4());feather.setMatrixAt(1,new T.Matrix4());feather.boundingSphere=new T.Sphere(new T.Vector3(0,1,0),6);feather.userData.actorPart=true;r.root.add(feather);
 w.camera.position.z=-700;w.tick(40);assert(!skipped(feather));
 w.camera.position.z=0;w.tick(40);assert(!skipped(feather),'the wing is still drawn');
 assert(skipped(r.skin),'the body alone is too small by now');assert(frustum(w).intersectsSphere(r.root.cullSphere),'the wing is still in the picture');assert(!r.root.asleep);
 assert(r.root.cullSphere.radius>=6,'the wing tips count for the edge of the picture');
 feather.visible=false;w.tick(40);assert(!frustum(w).intersectsSphere(r.root.cullSphere),'without wings she sleeps');
});
/* ---------- a bundled thing that leaves its bundle ---------- */
// Once it is no part of the bundle, nobody else draws it: no note of its own may keep the renderer away, not for one picture.
const drawn=o=>{for(let p=o;p;p=p.parent)if(!p.visible||p.cullState&(1|2))return false;return true;},shaded=o=>{for(let p=o;p;p=p.parent)if(p.cullState&(4|8))return false;return true;};
test('a thing that leaves its bundle is in the very next picture, and so is its shadow',()=>{
 const stone=new T.MeshStandardMaterial({color:0x907050}),wood=new T.MeshStandardMaterial({color:0x604020});
 const ways={
  'it is moved':(w,o)=>{o.position.x+=.4;},
  'its group is moved':(w,o)=>{o.parent.position.y+=.3;},
  'it gets another material':(w,o)=>{o.material=wood;},
  'it is put into another group':(w,o)=>{const g=new T.Group();w.scene.add(g);g.add(o);},
  'it was hidden and is shown again':(w,o)=>{o.parent.visible=false;walks(w,3);o.parent.visible=true;},
 };
 for(const [how,change] of Object.entries(ways)){
  const w=world();crowd(w);const all=[];for(let i=0;i<5;i++){const g=new T.Group(),m=new T.Mesh(new T.SphereGeometry(.6,8,6),stone);m.castShadow=m.receiveShadow=true;g.position.set(i*2-4,1,-14);g.add(m);w.scene.add(g);all.push(m);}
  crowd(w);walks(w,16);const o=all[2];assert(all.every(m=>m.renderRecord?.entry?.baked),how+': all five are in one bundle first');assert(!drawn(o),'so none is drawn by itself');
  change(w,o);
  for(let i=0;i<40;i++){w.tick();if(o.renderRecord.entry?.baked)break;assert(drawn(o),how+': missing from picture '+(i+1));if(how!=='it gets another material'&&i<6)assert(shaded(o),how+': no shadow in picture '+(i+1));}
  assert(all.filter(m=>m!==o).every(m=>m.renderRecord.entry?.baked),how+': the others stay where they are');
 }
});
