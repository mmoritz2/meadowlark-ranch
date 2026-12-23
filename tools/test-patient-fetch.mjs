/* A lost request for a list of animals or horse looks is asked for again; a clear "not there" is not. */
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {patientFetch} from '../assets/patient-fetch.mjs';
const wait=async()=>{},ok={ok:true,status:200},busy={ok:false,status:503},gone={ok:false,status:404};
const run=async answers=>{let n=0;const fetcher=async()=>{const a=answers[Math.min(n++,answers.length-1)];if(a instanceof Error)throw a;return a;};
 try{return {r:await patientFetch('x',{},{fetcher,wait}),n};}catch(error){return {error,n};}};
const lost=new TypeError('network');
let t=await run([ok]);assert.equal(t.n,1);assert.equal(t.r,ok);
t=await run([lost,ok]);assert.equal(t.n,2);assert.equal(t.r,ok);
t=await run([lost,busy,lost,ok]);assert.equal(t.n,4);assert.equal(t.r,ok);
t=await run([gone]);assert.equal(t.n,1);assert.equal(t.r,gone);
t=await run([lost]);assert.equal(t.n,4);assert.equal(t.error,lost);
t=await run([busy]);assert.equal(t.n,4);assert.equal(t.r,busy);
for(const f of ['wild-animals.mjs','hollowpeak-wildlife.mjs','native-horse-look.mjs','dragon-horse.js','features/pet-models.js']){
 const s=readFileSync(new URL('../assets/'+f,import.meta.url),'utf8');
 assert.ok(/import \{patientFetch\} from '\.\.?\/patient-fetch\.mjs\?v=1'/.test(s),f+' imports it');
 assert.ok(!/[^t]fetch\([^)]*manifest/i.test(s.replace(/patientFetch\(/g,'')),f+' asks for no list only once');
}
console.log('patient-fetch: all good');
