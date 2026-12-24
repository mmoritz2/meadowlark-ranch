/* Lost downloads, with a clock that is wound by hand. node tools/test-keep-asking.mjs */
import assert from 'node:assert/strict';
import {createKeepAsking,askAgain,shared,again,PAUSES} from '../assets/keep-asking.mjs';
const flush=async()=>{for(let i=0;i<12;i++)await null;};
function clock(){let now=0,id=0;const due=new Map();return{later:(f,ms)=>{due.set(++id,[now+ms,f]);return id;},cancel:t=>due.delete(t),now:()=>now,
 async run(s){await flush();const end=now+s*1000;for(;;){const next=[...due].filter(([,[t]])=>t<=end).sort((a,b)=>a[1][0]-b[1][0])[0];if(!next)break;due.delete(next[0]);now=next[1][0];next[1][1]();await flush();}now=end;await flush();},left:()=>due.size};}
const page=()=>{const on={};return{addEventListener:(k,f)=>{on[k]=f;},document:{hidden:false,addEventListener:(k,f)=>{on[k]=f;}},say:k=>on[k]&&on[k]()};};

{ /* first time lucky */
 const c=clock(),a=createKeepAsking({...c,page:null}),j=a.ask(()=>Promise.resolve('statue'));assert.equal(j.state,'coming');await flush();
 assert.equal(j.state,'here');assert.equal(j.tries,1);assert.equal(await j.here,'statue');assert.equal(await j.try(),true);assert.equal(c.left(),0,'no timer is left behind');}
for(const lost of[1,3]){ /* lost once, lost three times */
 const c=clock(),a=createKeepAsking({...c,page:null}),at=[];const j=a.ask(n=>{at.push(c.now()/1000);return n<=lost?Promise.reject(new Error('Failed to fetch')):Promise.resolve(n);});await flush();
 assert.equal(j.state,'lost');await c.run(60);assert.equal(j.state,'here');assert.equal(j.tries,lost+1);assert.deepEqual(at,[0,1,3,7].slice(0,lost+1),'the pauses grow');assert.equal(c.left(),0);}
{ /* gone for a minute: asked for all the while, never given up, there soon after */
 const c=clock(),a=createKeepAsking({...c,page:null}),at=[];const j=a.ask(()=>{at.push(c.now()/1000);return c.now()<60000?Promise.reject(new Error('offline')):Promise.resolve(1);});
 await c.run(59);assert.equal(j.state,'lost');assert.equal(at.length,6);await c.run(31);assert.equal(j.state,'here');
 for(let i=2;i<at.length;i++)assert.ok(at[i]-at[i-1]>=at[i-1]-at[i-2]);assert.equal(PAUSES[PAUSES.length-1],30,'never more than half a minute between tries');}
{ /* the browser says the connection is back: at once, not at the next turn */
 const c=clock(),p=page(),a=createKeepAsking({...c,page:p});let up=false;const j=a.ask(()=>up?Promise.resolve(1):Promise.reject(new Error('offline')));await c.run(20);assert.equal(j.state,'lost');up=true;p.say('online');await flush();assert.equal(j.state,'here');assert.equal(c.left(),0);}
{ /* one file coming through wakes the others */
 const c=clock(),a=createKeepAsking({...c,page:null});let up=false;const load=()=>up?Promise.resolve(1):Promise.reject(new Error('offline')),x=a.ask(load);await c.run(16);const y=a.ask(load);await flush();assert.equal(a.waiting(),2);up=true;await c.run(1.1);assert.equal(y.state,'here');assert.equal(x.state,'here','woken by the other');}
{ /* a try that never answers is not waited for for ever, and may still win */
 const c=clock(),a=createKeepAsking({...c,page:null});let slow;const j=a.ask(n=>n===1?new Promise(r=>{slow=r;}):new Promise(()=>{}));await c.run(29);assert.equal(j.state,'coming');await c.run(2.5);assert.equal(j.tries,2);slow('late');await flush();assert.equal(j.state,'here');assert.equal(await j.here,'late');assert.equal(c.left(),0);}
{ /* pressing Buy asks at once, and hears yes or no */
 const c=clock(),a=createKeepAsking({...c,page:null});let up=false;const j=a.ask(()=>up?Promise.resolve(1):Promise.reject(new Error('x')));await c.run(20);const n=j.tries;let r=j.try();assert.equal(j.tries,n+1,'at once');assert.equal(await r,false);up=true;assert.equal(await j.try(),true);}
{ /* a few tries, then a plain failure */
 const c=clock();let n=0;const p=askAgain(()=>{n++;return Promise.reject(new Error('no'));},{tries:4,...c}).catch(e=>e.message);await c.run(30);assert.equal(await p,'no');assert.equal(n,4);
 let m=0;const q=askAgain(k=>{m=k;return k<3?Promise.reject(new Error('no')):Promise.resolve('yes');},{...c});await c.run(30);assert.equal(await q,'yes');assert.equal(m,3);}
{ /* a shared answer is kept, a shared failure is not */
 const map=new Map();let n=0;const make=()=>++n===1?Promise.reject(new Error('lost')):Promise.resolve('here');await assert.rejects(shared(map,'a',make));await flush();assert.equal(map.has('a'),false);assert.equal(await shared(map,'a',make),'here');assert.equal(await shared(map,'a',make),'here');assert.equal(n,2);}
assert.equal(again('a.glb',1),'a.glb');assert.equal(again('a.glb',2),'a.glb?again=2');assert.equal(again('a.glb?v=1',3),'a.glb?v=1&again=3');
console.log('keep asking: all checks passed');
