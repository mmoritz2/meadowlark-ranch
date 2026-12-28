// A lock of the mane keeps four bones for its whole length (assets/akhal-hair.js): it may never break at a corner where one bone takes another's place.
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import * as T from '../assets/vendor/three/build/three.module.js';
import {hairRoots} from '../assets/akhal-hair.js';
const BONES=['DEF-spine_03','DEF-neck_01','DEF-neck_02','DEF-neck_03','DEF-neck_04','DEF-neck_05','DEF-head','DEF-girthL'],R=24;
/** Two locks of 24 rows from the poll to the shoulder, one on either side; every row has the four bones nearest to it. */
function mane(Weights=Uint8Array,most=255){
 const P=[],U=[],H=[],J=[],W=[];
 for(const side of [1,-1])for(let r=0;r<R;r++)for(let k=0;k<3;k++){const t=r/(R-1),near=5.6-5.8*t;
  P.push(side*(.02+.14*t)+.004*k,2-.8*t,.9-.1*t);U.push(k/2,t);H.push(Math.round(255*t*t),0);
  const w=BONES.map((_,b)=>[b,b===7?.02:Math.exp(-((b-near)**2)/3)]).sort((x,y)=>y[1]-x[1]).slice(0,4),all=w.reduce((s,q)=>s+q[1],0);let left=most;
  w.forEach(([b,v],c)=>{const q=c===3?left:Math.round(v/all*most);left-=q;J.push(b);W.push(q);});}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setAttribute('_hang',new T.BufferAttribute(new Uint8Array(H),2));
 g.setAttribute('skinIndex',new T.BufferAttribute(new Uint8Array(J),4));g.setAttribute('skinWeight',new T.BufferAttribute(new Weights(W),4,true));
 return {g,skeleton:{bones:BONES.map(name=>({name}))}};
}
const row=(g,i)=>{const o=new Map();for(let c=0;c<4;c++){const w=g.attributes.skinWeight.getComponent(i,c);if(w>0)o.set(g.attributes.skinIndex.getComponent(i,c),(o.get(g.attributes.skinIndex.getComponent(i,c))||0)+w);}return o;};
const change=(a,b)=>{let s=0;for(const k of new Set([...a.keys(),...b.keys()]))s+=Math.abs((a.get(k)||0)-(b.get(k)||0));return s/2;};
/** Where the point goes when bone b has moved by b*b (a neck that goes down moves its far bones much farther). */
const goes=o=>{let s=0;for(const [b,w]of o)s+=w*b*b;return s;};

test('every lock keeps four bones and its shares change by and by',()=>{
 for(const [Type,most]of [[Uint8Array,255],[Uint16Array,65535]]){
  const {g,skeleton}=mane(Type,most),before=Array.from({length:g.attributes.position.count},(_,i)=>row(g,i));hairRoots(T,g,skeleton);
  for(const lock of [0,1]){const bones=new Set(),at=r=>(lock*R+r)*3;
   for(let r=2;r<R;r++){const o=row(g,at(r));for(const [b,w]of o)if(w>1e-3)bones.add(b);const sum=[...o.values()].reduce((s,w)=>s+w,0);assert.ok(Math.abs(sum-1)<1e-3,'the shares of a point are one whole: '+sum);assert.deepEqual([...row(g,at(r)+2)],[...o],'a lock is not twisted: its whole width goes together');}
   assert.ok(bones.size<=4,'bones in one lock: '+bones.size);
   for(let r=0;r<2;r++)assert.ok(change(row(g,at(r)),before[at(r)])<1e-3,'the root stays in the skin');
   for(let r=2;r<7;r++)assert.ok(Math.abs(goes(row(g,at(r)))-goes(before[at(r)]))<2.2,'on the crest it goes with the skin');
   let worst=0;for(let r=8;r<R-1;r++)worst=Math.max(worst,Math.abs(goes(row(g,at(r+1)))-2*goes(row(g,at(r)))+goes(row(g,at(r-1)))));
   assert.ok(worst<.9,'a corner in the lock: '+worst.toFixed(2));}
 }
});
test('the numbers of the file stay as they are, and a second time changes nothing',()=>{
 const {g,skeleton}=mane(),j=g.attributes.skinIndex.array,w=g.attributes.skinWeight.array,J=j.slice(),W=w.slice();hairRoots(T,g,skeleton);
 assert.deepEqual(j,J);assert.deepEqual(w,W);const first=g.attributes.skinWeight.array.slice();hairRoots(T,g,skeleton);assert.deepEqual(g.attributes.skinWeight.array,first);
});
test('a whole lock belongs to one side of the neck, in the shader and in the point worked out for hands and reins',()=>{
 const {g,skeleton}=mane();hairRoots(T,g,skeleton);const r=g.attributes.akRoot;assert.equal(r.itemSize,4);
 for(let i=0;i<r.count;i++)assert.equal(r.getW(i),i<R*3?1:-1);
 const src=fs.readFileSync(new URL('../assets/akhal-hair.js',import.meta.url),'utf8');assert.ok(!/sign\(akO\.x\)|Math\.sign\(w\.o\.x\)/.test(src),'the side changes along the lock again');assert.ok(!/SWAPPED_HERE/.test(src.replace(/if\(SWAPPED_HERE\)|'SWAPPED_HERE'/g,'')));
});
