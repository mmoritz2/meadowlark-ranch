import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {SEE_THROUGH,seeThroughOpen,leafLetsGo,seeThroughUniforms,aimSeeThrough,seeThroughState,patchSeeThrough,patchSeeThroughWood,seeThroughMaterial,createFigureJoints} from '../assets/see-through.mjs';

// A horse seven metres ahead of the eye, 1.4 m right and 0.4 m below the middle of the picture.
const window_=(over={})=>({at:[1.4,-.4,7,1],size:[1.3,1.4,7.1,8.6],eye:[0,0,0,3.4],...over});
const onLine=(s,f)=>[s.at[0]*f,s.at[1]*f,s.at[2]*f];

test('a leaf on the line to the animal lets go, whatever its number',()=>{
 const s=window_();
 for(const f of[.2,.4,.6,.8,1])for(const own of[0,.3,.7,1])assert.ok(leafLetsGo(seeThroughOpen(...onLine(s,f),s),own),`${f} ${own}`);
});
test('leaves beside and beyond the animal stay',()=>{
 const s=window_(),stays=(x,y,z)=>assert.equal(leafLetsGo(seeThroughOpen(x,y,z,s),0),false,`${x} ${y} ${z}`);
 stays(1.4+1.3*2,-.4,5.2);stays(1.4,-.4+1.4*2,5.2);stays(-3.5,0,4.2);
 for(const f of[1.25,1.5,2,30])stays(...onLine(s,f));
 stays(1.4,-.4,-6);
});
test('the window has no rim: it closes little by little',()=>{
 const s=window_();let last=1,steps=0;
 for(let r=0;r<=2.4;r+=.02){const o=seeThroughOpen(1.4*.7+1.3*r*.7,-.4*.7,7*.7,s);assert.ok(o<=last+1e-12);assert.ok(last-o<.045,`jump at ${r}`);if(o>0&&o<1)steps++;last=o;}
 assert.equal(last,0);assert.ok(steps>25);
});
test('close round the eye everything lets go, also beside the line',()=>{
 const s=window_();
 for(const p of[[.6,0,.6],[-.8,.3,.3],[0,1,.2],[0,-.9,-.3]])assert.ok(leafLetsGo(seeThroughOpen(...p,s),1),String(p));
 assert.equal(seeThroughOpen(-3.2,1.4,.6,s),0);
});
test('closed, every leaf stays',()=>{
 const s=window_({at:[1.4,-.4,7,0]});
 for(const p of[onLine(s,.1),onLine(s,.5),[0,0,.3],[0,0,0]]){assert.equal(seeThroughOpen(...p,s),0);assert.equal(leafLetsGo(0,0),false);}
});
test('leaves go one after the other while the window opens',()=>{
 const gone=o=>{let n=0;for(let i=0;i<=100;i++)n+=leafLetsGo(o,i/100);return n;};
 assert.equal(gone(0),0);assert.equal(gone(1),101);let last=0;for(let o=0;o<=1;o+=.05){assert.ok(gone(o)>=last);last=gone(o);}
 assert.ok(gone(.5)>40&&gone(.5)<60);
});

// A camera at x,y,z that looks along -z.
const camera=(x,y,z)=>({matrixWorld:{elements:[1,0,0,0,0,1,0,0,0,0,1,0,x,y,z,1]},matrixWorldInverse:{elements:[1,0,0,0,0,1,0,0,0,0,1,0,-x,-y,-z,1]}});
const horse=[-1,0,-7, 1,0,-7, -1,2.4,-7, 1.2,1.8,-7.4];
test('it is aimed at the animal, opens and closes softly and waits when nobody rides',()=>{
 const u=seeThroughUniforms,cam=camera(0,2,0);
 aimSeeThrough(1/60,cam,null);assert.equal(u.uSeeAt.value[3],0);
 const first=aimSeeThrough(1/60,cam,horse);assert.ok(first>0&&first<.2,'no popping');
 let t=0;while(aimSeeThrough(1/60,cam,horse)<.9)t+=1/60;assert.ok(t>.15&&t<.3,`open after ${t} s`);
 while(aimSeeThrough(1/60,cam,horse)<1);
 assert.ok(Math.abs(u.uSeeAt.value[2]-7.2)<.01&&Math.abs(u.uSeeAt.value[1]+.8)<.15);
 for(let i=0;i<horse.length;i+=3){const d=-horse[i+2],k=.6;assert.ok(leafLetsGo(seeThroughOpen(horse[i]*k,(horse[i+1]-2)*k,d*k),1),'every joint is free '+i);}
 assert.deepEqual(u.uSeeEye.value.slice(0,3),[0,2,0]);
 t=0;while(aimSeeThrough(1/60,cam,null)>0)t+=1/60;assert.ok(t>.35&&t<1.5,`closed after ${t} s`);
 assert.equal(seeThroughState.strength,0);
});
test('the eye zone never reaches the animal and a figure behind the eye opens nothing',()=>{
 for(let i=0;i<90;i++)aimSeeThrough(1/60,camera(0,1,-5),horse);
 assert.ok(seeThroughUniforms.uSeeEye.value[3]<=Math.max(1.2,.6*2.3));
 for(let i=0;i<400;i++)aimSeeThrough(1/60,camera(0,1,-20),horse);
 assert.equal(seeThroughUniforms.uSeeAt.value[3],0);
});
test('a frozen world leaves the window as it is',()=>{
 for(let i=0;i<60;i++)aimSeeThrough(1/60,camera(0,2,0),horse);
 const before=seeThroughUniforms.uSeeAt.value[3];aimSeeThrough(0,camera(0,2,0),horse);assert.equal(seeThroughUniforms.uSeeAt.value[3],before);
});

const bone=(name,x,y,z)=>({name,matrixWorld:{elements:[1,0,0,0,0,1,0,0,0,0,1,0,x,y,z,1]}});
test('wings, tail and hair may be covered; head, legs and rider count',()=>{
 const names=['pelvis','head','FL.hoof','FL.forearm','tail.1','wing_L_1','w_arm_L','mane_3','hand_l','index_01_l','ik_ACT_tail_5'];
 const skin={visible:true,isSkinnedMesh:true,skeleton:{bones:names.map((n,i)=>bone(n,i,1,2))},children:[]};
 const root={visible:true,position:{x:10,y:0,z:0},matrixWorld:{elements:[1,0,0,0,0,1,0,0,0,0,1,0,9,0,0,1]},children:[skin,{visible:false,isSkinnedMesh:true,skeleton:{bones:[bone('head',99,9,9)]},children:[]}]};
 const joints=createFigureJoints(),p=joints(root,0);
 assert.equal(joints.count/3,5);
 assert.deepEqual([0,1,2,3,4].map(i=>p[i*3]),[1,2,3,4,9],'moved along with the figure');
});

const shader=()=>({uniforms:{},vertexShader:'void main(){\n#include <clipping_planes_vertex>\n}',fragmentShader:'void main(){\n#include <alphamap_fragment>\n#include <alphatest_fragment>\n}'});
test('one set of uniforms for all trees, and another eye always sees whole trees',()=>{
 const a=shader(),b=shader();patchSeeThrough(a);patchSeeThroughWood(b);
 for(const k of['uSeeAt','uSeeSize','uSeeEye']){assert.equal(a.uniforms[k],seeThroughUniforms[k]);assert.equal(b.uniforms[k],a.uniforms[k]);}
 for(const s of[a,b]){assert.match(s.vertexShader,/distance\(cameraPosition,uSeeEye\.xyz\)<\.05\?/);assert.match(s.fragmentShader,/vSeeLeaf<1\.5&&uSeeAt\.w>0\.0/);assert.match(s.fragmentShader,/#include <alphatest_fragment>/);}
 const once=a.fragmentShader;patchSeeThrough(a);assert.equal(a.fragmentShader,once);
 assert.throws(()=>patchSeeThrough({uniforms:{},vertexShader:'',fragmentShader:''}));
});
test('a material keeps its own hook and gets a key of its own',()=>{
 let ran=0;const m={onBeforeCompile(){ran++;},customProgramCacheKey(){return 'willow';}};
 seeThroughMaterial(m,patchSeeThrough,{corners:8});m.onBeforeCompile(shader(),null);
 assert.equal(ran,1);assert.match(m.customProgramCacheKey(),/^willow\|see-through-1/);
});

test('every tree system draws with this one module, and its shadow pass never does',()=>{
 const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
 const users=['assets/world-photoscans.js','assets/vegetation.js','assets/tree-impostors.js','assets/world-art.js','assets/features/world-flora.js','assets/willow-art.js','assets/thunder-oak-art.js','assets/village-planting.js','assets/oasis-art.js','assets/undergrowth.js'];
 for(const f of users){
  const text=read(f);assert.deepEqual([...text.matchAll(/see-through\.mjs[^']*/g)].map(m=>m[0]),['see-through.mjs?v=see-through-1'],f);
  for(const m of text.matchAll(/depth\.onBeforeCompile=([^;]+);/g))assert.doesNotMatch(m[1],/[sS]eeThrough/,f);
 }
 const page=read('ranch3d.html');assert.equal(page.split("'./assets/see-through.mjs?v=see-through-1'").length,2);
 assert.ok(page.indexOf('aimTreeWindow(frameDt)')<page.indexOf('waterReflections.update();'));
 assert.equal(SEE_THROUGH.profile,'see-through-1');
});
test('no figure to look at while the count of the last picture is still there (first person, menus): it closes, it does not stop the game',()=>{
 for(let i=0;i<90;i++)aimSeeThrough(1/60,camera(0,1,-5),horse,horse.length);
 assert.ok(seeThroughUniforms.uSeeAt.value[3]>.9);
 for(let i=0;i<200;i++)aimSeeThrough(1/60,camera(0,1,-5),null,horse.length);
 assert.equal(seeThroughUniforms.uSeeAt.value[3],0);
});
test('a quick swing of the camera does not leave the animal behind the edge of the window',()=>{
 const still=camera(0,1,-5);for(let i=0;i<90;i++)aimSeeThrough(1/60,still,horse,horse.length);
 const u=seeThroughUniforms,middle=u.uSeeAt.value[0];
 let worst=0;for(let i=1;i<=20;i++){const x=i*.12;aimSeeThrough(1/60,camera(x,1,-5),horse,horse.length);worst=Math.max(worst,Math.abs(Math.abs(u.uSeeAt.value[0]-middle)-x));}
 assert.ok(worst<.12,`the window is ${worst} m beside her`);
});
