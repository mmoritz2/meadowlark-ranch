// node tools/pack-number-files.mjs [--check] : writes assets/models/rider/connected/*.bin from the *.json beside them, and proves
// that reading them gives exactly the same data, number by number (without the UNREAD notes). The JSON files are the source;
// the game loads the .bin.
import {readFileSync,writeFileSync,readdirSync,existsSync} from 'node:fs';import {createHash} from 'node:crypto';import {isDeepStrictEqual} from 'node:util';
import {TYPES,readNumberFile} from '../assets/number-file.mjs';
const SMALLEST=48; // numbers; smaller tables stay in the head
// Notes of how the pattern was made, which nothing in the game reads (tools/test-number-files.mjs looks for readers).
export const UNREAD=new Set('cornerUVs rawSourcePositions easePositions sourceQuadIDs normalEasePerVertexM localNormalEasePerVertexM originalSourceVertexIDs originalSourceQuadIDs designFrontMask tuckedWorkCut91 rootConstruction96 rootFixedVertexIDs appendedNeckProvenance originalFullBodyTriangleMembership originalFullBodyVertexMembership originalFullBodyQuadMembership coveredOriginalSourceVertexIDs coveredSourceQuadIDs sleeveSupportRadiiM sleeveChangedIDs shapeChangedIDs'.split(' '));
export const readPart=x=>Array.isArray(x)?x.map(readPart):x&&typeof x==='object'?Object.fromEntries(Object.entries(x).filter(([k])=>!UNREAD.has(k)).map(([k,v])=>[k,readPart(v)])):x;
const shapeOf=x=>{if(!Array.isArray(x))return typeof x==='number'?[]:null;if(!x.length)return null;const s=shapeOf(x[0]);if(!s)return null;for(const y of x){const t=shapeOf(y);if(!t||t.length!==s.length||t.some((n,i)=>n!==s[i]))return null;}return [x.length,...s];};
const fits=[v=>Number.isInteger(v)&&v>=0&&v<256,v=>Number.isInteger(v)&&v>=0&&v<65536,v=>Number.isInteger(v)&&v>=0&&v<2**32,v=>Number.isInteger(v)&&Math.abs(v)<2**31,v=>Object.is(Math.fround(v),v),()=>true].map((f,i)=>i<4?v=>f(v)&&!Object.is(v,-0):f);
const typeOf=a=>fits.findIndex(f=>a.every(f));
export function packNumberFile(json){
 const tables=[],parts=[];let at=0;
 const store=a=>{const type=typeOf(a),bytes=Buffer.from(new TYPES[type](a).buffer),here=at;parts.push(bytes);at+=bytes.length;const pad=-at&7;if(pad){parts.push(Buffer.alloc(pad));at+=pad;}return [type,here,a.length];};
 const columns=(flat,wide)=>Array.from({length:wide},(_,c)=>store(flat.filter((_,i)=>i%wide===c)));
 function table(x){
  let d=shapeOf(x),r=null,flat;
  if(d)flat=x.flat(9);
  else{ // rows of different length, with one kind of entry in all of them
   if(!Array.isArray(x)||!x.every(Array.isArray))return null;const all=x.flat(1);if(!all.length)return null;d=typeof all[0]==='number'&&all.every(v=>typeof v==='number')?[all.length]:shapeOf(all);if(!d)return null;flat=all.flat(9);r=x.map(y=>y.length);
  }
  if(flat.length<SMALLEST||!flat.every(Number.isFinite))return null;const last=d[d.length-1],wide=d.length>1&&last<=4?last:1;
  const t={d,c:columns(flat,wide)};if(r)t.r=store(r);tables.push(t);return {$:tables.length-1};
 }
 // A table directly inside a list has no name to be read by: such a list stays as it is.
 const named=(x,own=true)=>{if(!x||typeof x!=='object')return x;if(Array.isArray(x)){if(own){const t=table(x);if(t)return t;}return x.map(v=>named(v,false));}return Object.fromEntries(Object.entries(x).map(([k,v])=>[k,named(v)]));};
 const data=named(json),head=Buffer.from(JSON.stringify({data,tables})),start=Buffer.alloc(8);start.write('MNF1');start.writeUInt32LE(head.length,4);
 return Buffer.concat([start,head,Buffer.alloc(-(8+head.length)&7),...parts]);
}
const plain=x=>Array.isArray(x)?x.map(plain):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).map(k=>[k,plain(x[k])])):x;
export const sameData=(bin,json)=>isDeepStrictEqual(plain(readNumberFile(bin.buffer.slice(bin.byteOffset,bin.byteOffset+bin.byteLength))),json);
if(process.argv[1]&&import.meta.url.endsWith(process.argv[1].split('/').pop())){
 const dir=new URL('../assets/models/rider/connected/',import.meta.url),check=process.argv.includes('--check');let bad=0,before=0,after=0;
 for(const f of readdirSync(dir).filter(f=>f.endsWith('.json'))){
  if(!/^(cloth|mask|pants|boots|cotton76|garment99|breeches99)-/.test(f))continue;
  const text=readFileSync(new URL(f,dir)),json=readPart(JSON.parse(text)),to=new URL(f.replace('.json','.bin'),dir),bin=packNumberFile(json);if(!sameData(bin,json))throw Error(f+' does not come back the same');
  before+=text.length;after+=bin.length;const old=existsSync(to)?readFileSync(to):null,same=!!old&&old.equals(bin);if(!same){bad++;if(!check)writeFileSync(to,bin);}
  console.log(f.padEnd(20),(text.length/1024|0)+' KB ->',(bin.length/1024|0)+' KB',createHash('sha256').update(bin).digest('hex').slice(0,8),same?'':check?'DIFFERS':'written');
 }
 console.log('together',(before/1048576).toFixed(1),'MB ->',(after/1048576).toFixed(1),'MB');if(check&&bad)process.exit(1);
}
