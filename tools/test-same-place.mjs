import test from 'node:test';import assert from 'node:assert/strict';
import {createPlaces} from '../assets/same-place.mjs';import {nearThings} from '../assets/near-things.mjs';
let seed=7;const rnd=()=>{seed=Math.imul(seed^seed>>>15,2246822519)+0x9e3779b9|0;return (seed>>>0)/4294967296;};
test('places are counted exactly as text keys would count them, however many there are',()=>{
 const p=createPlaces(4),texts=new Map();
 for(let i=0;i<60000;i++){const v=[0,0,0,0,0].map(()=>Math.round((rnd()-.5)*9)*(rnd()<.01?1e9:1)),k=v.join(',');let n=texts.get(k);if(n===undefined){assert.equal(p.find(...v),-1);texts.set(k,n=texts.size);}assert.equal(p.of(...v),n);assert.equal(p.find(...v),n);}
 assert.equal(p.count,texts.size);assert.equal(p.of(-0,0,0),p.of(0,-0,0),'minus nought is nought');
});
test('nothing that can matter at a place is left out, and the order stays',()=>{
 const things=Array.from({length:1500},()=>({x:(rnd()-.5)*700,z:(rnd()-.5)*700,r:rnd()<.01?300*rnd():rnd()*4})),near=nearThings(things,c=>[c.x-c.r-5,c.z-c.r-5,c.x+c.r+5,c.z+c.r+5]);let looked=0;
 for(let i=0;i<4000;i++){const x=(rnd()-.5)*900,z=(rnd()-.5)*900,list=near(x,z);looked+=list.length;let before=-1;for(const c of things)if(Math.hypot(c.x-x,c.z-z)-c.r<5){const at=list.indexOf(c);assert.ok(at>before);before=at;}}
 assert.ok(looked/4000<30,'and few are looked at: '+looked/4000);assert.deepEqual([...nearThings(null,()=>[])(1,2)],[]);assert.deepEqual([...nearThings([{x:NaN}],c=>[c.x,0,c.x,0])(0,0)],[]);
});
test('the boards of the signposts take the big picture of the wood once, not once for each board (a copy of 16 MB each in Safari)',async()=>{
 const {readFileSync}=await import('node:fs'),t=readFileSync(new URL('../assets/features/world-paths.js',import.meta.url),'utf8'),a=t.indexOf(' const CW=512,CH=112;'),b=t.indexOf(' function buildSign(sp){',a);assert.ok(a>0&&b>a);
 const drawn=[],document={createElement:()=>({getContext(){const me=this;return {drawImage:(im,...r)=>drawn.push([im.name||'small',r.length])};}})},SIGNS=[{arms:[1,2,3]},{arms:[1]}],grain=new Function('document','SIGNS',t.slice(a,b)+'\nreturn boardGrain;')(document,SIGNS),wood={name:'wood',width:2048,height:2048};
 const strips=grain(wood);assert.equal(grain(wood),strips);assert.equal(drawn.filter(d=>d[0]==='wood').length,1);assert.deepEqual([strips.width,strips.height],[512,112*6]);assert.equal(grain(null),null);
 const paint=t.slice(t.indexOf('function paintBoards(strips=null){'),t.indexOf('  paintBoards();\n'));assert.equal(paint.split('drawImage(').length-1,2,'one for all fronts, one for all backs');assert.match(t,/grainStrips\.width=grainStrips\.height=0/);
});
