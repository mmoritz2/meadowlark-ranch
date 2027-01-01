// A phone that closed the ranch starts it one step lighter (assets/small-memory.mjs).  node --test tools/test-phone-life.mjs
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {phoneLife,LIGHT,clearUp,smallMemory} from '../assets/small-memory.mjs';import {halfSky} from '../assets/half-sky.mjs';import {renderPixelRatio} from '../assets/render-budget.js';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),IPHONE='Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X)';
function phone({side=393,agent=IPHONE,memory,computer=false}={}){
 const kept=new Map(),store={getItem:k=>kept.get(k)??null,setItem:(k,v)=>kept.set(k,v)};let t=1e9;
 return {kept,wait(s){t+=s*1000;},start(search=''){
  const on={},doc={visibilityState:'visible',addEventListener:(k,f)=>{on['doc '+k]=f;}},page={document:doc,addEventListener:(k,f)=>{on[k]=f;}};let beat=()=>{};
  const life=phoneLife({store,page,search,side,agent,memory,computer,now:()=>t,every:f=>{beat=f;}});
  return {life,ride(s){for(let k=0;k<s;k+=5){t+=5000;beat();}},leave(){on.pagehide?.();},hide(){doc.visibilityState='hidden';on['doc visibilitychange']?.();},show(){doc.visibilityState='visible';on['doc visibilitychange']?.();}};
 }};
}
test('a phone with room starts with the whole ranch, a small one lighter',()=>{
 for(const side of [393,402,430,440])assert.equal(phone({side}).start().life.light,0);
 for(const side of [320,375,390,428])assert.equal(phone({side}).start().life.light,1,side+' wide');
 assert.equal(phone({agent:'Linux; Android 15',memory:4}).start().life.light,1);assert.equal(phone({agent:'Linux; Android 15',memory:8}).start().life.light,0);
});
test('left in the ordinary way, it stays as it is',()=>{
 const p=phone();for(let k=0;k<4;k++){const v=p.start();v.ride(120);v.leave();p.wait(5);}assert.equal(p.start().life.light,0);
 const q=phone();for(let k=0;k<4;k++){const v=q.start();v.ride(60);v.hide();q.wait(3600);}const last=q.start();assert.equal(last.life.light,0,'put away and closed by the phone while nobody looked');assert.equal(last.life.falls,0);
});
test('closed by the phone and opened again at once: one step lighter each time, never beyond the lightest',()=>{
 const p=phone();let v=p.start();v.ride(20);p.wait(3);v=p.start();assert.equal(v.life.light,1);assert.equal(v.life.fell,true);assert.deepEqual(v.life.last,{light:0,riding:0,seconds:20,lost:0});
 v.life.riding();v.ride(90);p.wait(3);v=p.start();assert.equal(v.life.light,2);assert.deepEqual(v.life.last,{light:1,riding:1,seconds:90,lost:0});
 v.ride(30);p.wait(3);v=p.start();assert.equal(v.life.light,2);assert.equal(v.life.falls,3);
 v.ride(30);v.leave();p.wait(9);v=p.start();assert.equal(v.life.light,2,'and it stays so');assert.equal(v.life.fell,false);assert.equal(v.life.falls,3);
});
test('swiped away and opened an hour later says little, twice in a row says enough',()=>{
 const p=phone();let v=p.start();v.ride(60);p.wait(3600);v=p.start();assert.equal(v.life.light,0);assert.equal(v.life.fell,false);v.ride(60);v.leave();p.wait(60);
 v=p.start();v.ride(60);p.wait(3600);v=p.start();assert.equal(v.life.light,0,'an ordinary goodbye in between clears the doubt');v.ride(60);p.wait(3600);assert.equal(p.start().life.light,1);
});
test('hidden for a while and shown again it counts again',()=>{const p=phone(),v=p.start();v.ride(10);v.hide();p.wait(500);v.show();v.ride(10);p.wait(2);assert.equal(p.start().life.light,1);});
test('a graphics card that gives up counts as well',()=>{const p=phone(),v=p.start();v.life.riding();v.ride(40);assert.equal(v.life.tooMuch(),1);v.leave();const w=p.start();assert.equal(w.life.light,1);assert.equal(w.life.last.lost,1);assert.equal(w.life.falls,1);});
test('the player can choose, and ?light= tries a step without leaving a trace',()=>{
 const p=phone();let v=p.start();v.life.choose(2);assert.equal(v.life.light,0);assert.equal(v.life.next,2);v.leave();assert.equal(p.start().life.light,2);
 const q=phone(),w=q.start('?qa&light=1');assert.equal(w.life.light,1);w.ride(20);w.life.riding();assert.equal(q.kept.size,0);
});
const MAC='Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',desk=o=>phone({agent:MAC,computer:true,...o});
test('a computer starts with the whole ranch, one with little memory lighter',()=>{
 assert.equal(desk().start().life.light,0);assert.equal(desk({memory:8}).start().life.light,0);assert.equal(desk({memory:4}).start().life.light,1);
});
test('quitting the browser while riding never makes a computer lighter',()=>{
 const p=desk();for(let k=0;k<6;k++){const v=p.start();assert.equal(v.life.light,0);assert.equal(v.life.fell,false);v.ride(30);v.life.riding();v.ride(600);p.wait(k%2?40:7200);}
});
test('whoever gives up after a minute and a half finds a lighter ranch the next time',()=>{
 for(const quit of [false,true]){const p=desk();let v=p.start();v.ride(95);if(!quit)v.leave();p.wait(900);v=p.start();assert.equal(v.life.light,1);assert.equal(v.life.gave,true);assert.equal(v.life.last.gave,1);assert.equal(v.life.last.riding,0);}
 const q=desk();let v=q.start();v.ride(30);v.leave();q.wait(5);assert.equal(q.start().life.light,0,'closed after half a minute says nothing');
 const r=desk();v=r.start();v.ride(20);v.hide();r.wait(4000);v.show();v.ride(20);v.leave();assert.equal(r.start().life.light,0,'time in another tab is not waiting');
});
test('closed by the system and opened again at once: lighter, down to the third step',()=>{
 const p=desk();for(let want=1;want<=4;want++){let v=p.start();v.ride(20);p.wait(3);v=p.start();assert.equal(v.life.light,Math.min(3,want));assert.equal(v.life.fell,true);v.leave();p.wait(60);}
});
test('three quick starts give a computer one step back, once; a choice of the player stays',()=>{
 const p=desk();let v=p.start();v.ride(95);v.leave();p.wait(60);const quick=()=>{const w=p.start();w.ride(25);w.life.riding();w.ride(300);w.leave();p.wait(60);return w.life;};
 assert.deepEqual([quick(),quick(),quick()].map(l=>l.light),[1,1,1]);assert.equal(quick().light,0);v=p.start();v.ride(95);v.leave();p.wait(60);for(let k=0;k<5;k++)assert.equal(quick().light,1,'not up and down for ever');
 const q=desk();v=q.start();v.life.choose(2);v.life.riding();v.leave();for(let k=0;k<5;k++){const w=q.start();assert.equal(w.life.light,2);w.ride(10);w.life.riding();w.leave();}
});
test('a graphics card that blinks once (a computer waking up) is no reason, twice is',()=>{
 const p=desk();let v=p.start();v.life.riding();assert.equal(v.life.tooMuch(),0);v.leave();p.wait(60);v=p.start();assert.equal(v.life.light,0);v.life.riding();assert.equal(v.life.tooMuch(),1);v.leave();assert.equal(p.start().life.light,1);
});
test('a browser without a store, or with nonsense in it, still starts',()=>{
 assert.equal(phoneLife({store:null,page:{},search:'',side:393,agent:IPHONE,every(){}}).light,0);
 for(const bad of ['nonsense','null','[]','{"light":99}','{"light":"x"}']){const l=phoneLife({store:{getItem:()=>bad,setItem(){throw Error('full');}},page:{},search:'',side:393,agent:IPHONE,every(){}}).light;assert.ok([0,1,2].includes(l),bad);}
});
test('every step is lighter than the one before',()=>{
 for(let k=1;k<LIGHT.length;k++)for(const key of ['cell','ratio','trees'])assert.ok(LIGHT[k][key]<LIGHT[k-1][key],key);
 assert.equal(renderPixelRatio(844,390,3,'high',LIGHT[1].ratio),1.5);assert.equal(renderPixelRatio(844,390,3,'low',LIGHT[0].ratio),1.5);assert.equal(renderPixelRatio(844,390,3,'high'),2);
});
test('the sky at half its size keeps its light, row by row',()=>{
 const image={width:4,height:2,data:Uint16Array.from({length:32},(_,i)=>i*100)};halfSky(image);assert.equal(image.width,2);assert.equal(image.height,1);assert.equal(image.data.length,8);
 assert.equal(image.data[0],(0+400+1600+2000)/4);assert.equal(image.data[5],(900+1300+2500+2900)/4);const odd={width:3,height:3,data:new Uint16Array(36)};assert.equal(halfSky(odd).width,3);
});
test('clearing up asks Safari only, and gives everything back',async()=>{assert.equal(await clearUp({webkit:false}),0);assert.equal(await clearUp({webkit:true,block:64,wait:async()=>{}}),13);});
test('the page uses it',()=>{
 const page=read('ranch3d.html');for(const s of ["'webglcontextlost',()=>{if(document.visibilityState!=='hidden')G.life.tooMuch()","G.life.riding()",'most:SMALL?.cell','layer:SMALL?.ground','shrink:SMALL?.sky'])assert.ok(page.includes(s),s);
 assert.match(read('assets/world-photoscans.js'),/G\.small\?750000\*light/);assert.match(read('assets/endless/world.mjs'),/!G\.small&&/);assert.match(read('assets/features/account-economy.js'),/acct:light:/);
});
