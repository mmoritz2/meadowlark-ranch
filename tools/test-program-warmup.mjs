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
 return {sent,renderer,scene,picture,add,warmup:createProgramWarmup({renderer,scene})};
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
