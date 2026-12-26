// Pictures of things already in the world go to the graphics chip before anybody looks at them.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createProgramWarmup} from '../assets/program-warmup.mjs';

let clock=0;Object.defineProperty(performance,'now',{value:()=>clock,configurable:true});
function world(){
 const sent=[],props=new Map(),get=o=>props.get(o)||props.set(o,{}).get(o),all=[];
 const renderer={properties:{get},initTexture(t){sent.push(t.name);get(t).__version=t.version;clock+=20;}};
 const scene={visible:true,parent:null,traverse(f){f(scene);all.forEach(f);}};
 const picture=(name,more={})=>({isTexture:true,name,version:1,image:{complete:true},...more});
 const add=(material,more={})=>{const o={isMesh:true,visible:true,parent:scene,cullState:0,material:{visible:true,version:0,...material},geometry:{attributes:{},morphAttributes:{}},...more};all.push(o);return o;};
 return {sent,renderer,scene,picture,add,warmup:createProgramWarmup({renderer,scene,elsewhere:t=>t.elsewhere===true})};
}
test('behind the loading picture many go at once, but not without end',()=>{
 const w=world();for(let i=0;i<20;i++)w.add({map:w.picture('p'+i)});clock=10000;
 w.warmup.update({covered:true});assert.equal(w.sent.length,8,'150 ms of 20 ms each');
 for(let i=0;i<4;i++){clock+=1000;w.warmup.update({covered:true});}
 assert.equal(new Set(w.sent).size,20);assert.equal(w.sent.length,20,'none is sent twice');assert.equal(w.warmup.state.waiting,0);
});
test('on a ride they go one by one',()=>{
 const w=world();for(let i=0;i<5;i++)w.add({map:w.picture('p'+i)});clock+=10000;
 let most=0;for(let f=0;f<120;f++){const before=w.sent.length;clock+=17;w.warmup.update();most=Math.max(most,w.sent.length-before);}
 assert.equal(most,1);assert.equal(w.sent.length,5);
});
test('hidden things, render targets and pictures still on their way are left alone',()=>{
 const w=world(),late=w.picture('late',{version:0}),one=w.picture('shared');
 w.add({map:w.picture('hidden')},{visible:false});w.add({map:w.picture('in a hidden house')},{parent:{visible:false,parent:w.scene}});w.add({map:w.picture('batched')},{cullState:1});
 w.add({map:w.picture('target',{isRenderTargetTexture:true})});w.add({map:w.picture('half there',{image:{complete:false}})});w.add({map:late});w.add({map:one,normalMap:one});w.add({map:one});
 clock+=10000;w.warmup.update({covered:true});assert.deepEqual(w.sent,['shared']);
 while(w.renderer.upcoming.next());   // the renderer has started their programs
 late.version=1;clock+=1000;w.warmup.update({covered:true});assert.deepEqual(w.sent,['shared','late']);
});
test('a picture that is unpacked beside the page is not sent from here, until the other side has let it go',()=>{
 const w=world(),big=w.picture('big',{elsewhere:true}),late=w.picture('taken meanwhile');w.add({map:big,normalMap:w.picture('small')});w.add({map:late});
 clock+=10000;const now=w.renderer.initTexture;w.renderer.initTexture=t=>{now(t);clock+=200;};w.warmup.update({covered:true});assert.equal(w.sent.length,1);
 const other=w.sent[0]==='small'?late:null;if(other)other.elsewhere=true;w.warmup.update({covered:true});assert.ok(!w.sent.includes('big'));if(other)assert.deepEqual(w.sent,['small']);
 while(w.renderer.upcoming.next());big.elsewhere=late.elsewhere=false;clock+=1000;for(let i=0;i<3;i++)w.warmup.update({covered:true});assert.deepEqual([...w.sent].sort(),['big','small','taken meanwhile']);
});
test('a horse that is still out of sight goes first, and is there when the driver has finished it',async()=>{
 const w=world();for(let i=0;i<3;i++)w.add({map:w.picture('old'+i)});clock+=10000;w.warmup.update();w.sent.length=0;
 const horse=[],root={parent:null,visible:true,traverse(f){horse.forEach(f);}},piece=name=>{const o={isMesh:true,visible:true,parent:root,cullState:0,material:{visible:true,version:0,map:w.picture(name)},geometry:{attributes:{},morphAttributes:{}}};horse.push(o);return o;};
 piece('coat');piece('mane');let there=false;const soon=w.warmup.soon(root).then(()=>{there=true;});
 const frame=async()=>{clock+=17;w.warmup.update();const got=[];if(w.renderer.upcoming.milliseconds)for(let o;(o=w.renderer.upcoming.next());)got.push(o);for(const o of got)w.renderer.properties.get(o.material).currentProgram??={ready:false,isReady(){return this.ready;}};await null;await null;return got;};
 const first=await frame();assert.ok(horse.every(o=>first.includes(o)));assert.ok(horse.includes(first[0]),'before all others');
 for(let i=0;i<4;i++)await frame();assert.deepEqual(w.sent.filter(n=>!n.startsWith('old')),['coat','mane']);assert.equal(there,false,'the driver is not ready yet');
 for(const o of horse)w.renderer.properties.get(o.material).currentProgram.ready=true;await frame();await soon;assert.equal(there,true);
});
test('nobody waits for ever for a program, not even when nothing is drawn',async()=>{
 const w=world(),o={isMesh:true,parent:{},material:{visible:true},geometry:{}};let there=false;w.warmup.soon({traverse(f){f(o);}},20).then(()=>{there=true;});await new Promise(r=>setTimeout(r,60));assert.equal(there,true);
});
test('a picture of the horse out of sight that is unpacked beside the page is left to the other side, and the horse waits for it',async()=>{
 const w=world(),beside=w.picture('beside',{elsewhere:true}),o={isMesh:true,visible:true,parent:{},cullState:0,material:{visible:true,version:0,map:beside,normalMap:w.picture('here')},geometry:{attributes:{},morphAttributes:{}}};let there=false;
 w.warmup.soon({traverse(f){f(o);}},60000).then(()=>{there=true;});
 const frame=async()=>{clock+=17;w.warmup.update();if(w.renderer.upcoming.milliseconds)while(w.renderer.upcoming.next());w.renderer.properties.get(o.material).currentProgram={isReady:()=>true};await new Promise(r=>setImmediate(r));};
 for(let i=0;i<4;i++)await frame();assert.deepEqual(w.sent,['here']);assert.equal(there,false);
 beside.elsewhere=false;w.renderer.properties.get(beside).__version=beside.version;for(let i=0;i<3;i++)await frame();assert.deepEqual(w.sent,['here'],'the other side has sent it');assert.equal(there,true);
});
test('whoever unpacks beside the page is asked for what is still out of sight, once, and files on their way are waited for if wished',async()=>{
 const w=world(),asked=[],beside=w.picture('beside',{elsewhere:true}),far=w.picture('far',{version:0}),warmup=createProgramWarmup({renderer:w.renderer,scene:w.scene,elsewhere:t=>t.elsewhere===true,bring:t=>asked.push(t.name)});
 const o={isMesh:true,visible:true,parent:{},cullState:0,material:{visible:true,version:0,map:beside,normalMap:far},geometry:{attributes:{},morphAttributes:{}}};let there=false,quick=false;
 warmup.soon({traverse(f){f(o);}},60000,{files:true}).then(()=>{there=true;});
 const frame=async()=>{clock+=17;warmup.update();if(w.renderer.upcoming.milliseconds)while(w.renderer.upcoming.next());w.renderer.properties.get(o.material).currentProgram={isReady:()=>true};await new Promise(r=>setImmediate(r));};
 for(let i=0;i<4;i++)await frame();assert.deepEqual(asked,['beside']);assert.equal(there,false);
 w.renderer.properties.get(beside).__version=beside.version;for(let i=0;i<3;i++)await frame();assert.equal(there,false,'one file has not arrived');
 far.version=1;for(let i=0;i<3;i++)await frame();assert.equal(there,true);assert.deepEqual(w.sent,['far']);
 far.version=0;warmup.soon({traverse(f){f(o);}},60000).then(()=>{quick=true;});for(let i=0;i<3;i++)await frame();assert.equal(quick,true,'nobody waits for a file unasked');
});
test('every finished program is asked early, never one that the driver still works on',()=>{
 const w=world(),asked=[],make=(name,ready=true)=>({name,ready,isReady(){return this.ready;},getUniforms(){asked.push(name);clock+=1;}});w.renderer.info={programs:[make('a'),make('b',false),make('c')]};
 clock+=10000;w.warmup.update({covered:true});assert.deepEqual(asked,['a','c']);assert.equal(w.warmup.state.unasked,1);
 w.renderer.info.programs[1].ready=true;w.warmup.update({covered:true});w.warmup.update({covered:true});assert.deepEqual(asked,['a','c','b'],'each one once');assert.equal(w.warmup.state.unasked,0);
 for(let i=0;i<4;i++)w.renderer.info.programs.push(make('late'+i));let most=0;for(let f=0;f<6;f++){const n=asked.length;clock+=17;w.warmup.update();most=Math.max(most,asked.length-n);}
 assert.equal(most,1,'one a frame in the ride');assert.equal(asked.length,7);
});
test('two trees share a surface: when the first is put away, the pictures come with the other',()=>{
 const w=world(),shared={visible:true,version:0,map:w.picture('leaves',{version:0})},near=w.add({}),far=w.add({});near.material=far.material=shared;clock+=10000;w.warmup.update({covered:true});while(w.renderer.upcoming?.next());assert.deepEqual(w.sent,[]);
 near.visible=false;shared.map.version=1;for(let i=0;i<3;i++){clock+=1000;w.warmup.update({covered:true});}assert.deepEqual(w.sent,['leaves']);
});
