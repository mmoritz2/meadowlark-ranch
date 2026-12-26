/* node tools/pack-models.mjs [--look FILE...] : writes the packed copies of the models listed here (assets/packed/) and the
   list the game reads (assets/packed-list.mjs). Run it again whenever one of these models changes; tools/test-packed-models.mjs
   notices when somebody forgot. */
import {readFileSync,writeFileSync,readdirSync,mkdirSync,rmSync,existsSync,statSync} from 'node:fs';import {gzipSync} from 'node:zlib';import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';import {join,dirname} from 'node:path';
import {unpackModel,packedAddress} from '../assets/packed-models.mjs';
const root=join(dirname(fileURLToPath(import.meta.url)),'..'),MODELS=join(root,'assets/models'),OUT=join(root,'assets/packed'),LIST=join(root,'assets/packed-list.mjs');
export const sha=b=>createHash('sha256').update(b).digest('hex');
const SIZE={5120:1,5121:1,5122:2,5123:2,5125:4,5126:4},PARTS={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT2:4,MAT3:9,MAT4:16};
export function readGlb(file){const n=file.readUInt32LE(12);return {json:JSON.parse(file.subarray(20,20+n).toString()),bin:20+n+8};}
/* Which numbers may be put on a grid: those of scenery. What has bones, or shapes to change into, keeps every bit, for skins,
   hair and tack are fitted to its points by other files. */
const moves=json=>!!json.skins?.length||(json.meshes||[]).some(m=>m.primitives.some(p=>p.targets?.length));
export function packModel(file,{exact=false}={}){
 const {json,bin}=readGlb(file);exact||=moves(json);
 const job=new Map(),add=(i,what)=>{if(i===undefined||job.has(i))return;job.set(i,what);};
 for(const m of json.meshes||[])for(const p of m.primitives){for(const [k,i] of Object.entries(p.attributes))add(i,k);add(p.indices,'index');for(const t of p.targets||[])for(const i of Object.values(t))add(i,'target');}
 for(const a of json.animations||[])for(const s of a.samplers){add(s.input,'time');add(s.output,'pose');}
 const lists=[],bodies=[],taken=new Uint8Array(file.length);
 const spans=[...job].map(([i,what])=>{const a=json.accessors[i],v=json.bufferViews[a.bufferView];if(!v||a.sparse)return null;const parts=PARTS[a.type],size=SIZE[a.componentType];return {what,type:a.componentType,parts,size,count:a.count,o:bin+(v.byteOffset||0)+(a.byteOffset||0),stride:v.byteStride||parts*size};}).filter(Boolean);
 const F=(s,i,k)=>file.readFloatLE(s.o+i*s.stride+k*4),reach=pick=>{let widest=0;for(const s of spans)if(pick(s))for(let k=0;k<s.parts;k++){let lo=1/0,hi=-1/0;for(let i=0;i<s.count;i++){const x=F(s,i,k);if(x<lo)lo=x;if(x>hi)hi=x;}widest=Math.max(widest,hi-lo);}return widest;};
 // One grid for all pieces of a model, so that points which lay on one another still do.
 const isF=s=>s.type===5126,step={POSITION:exact?0:reach(s=>s.what==='POSITION'&&isF(s))/65534,NORMAL:exact?0:1/511,TANGENT:exact?0:1/511};
 // Where a picture is laid: 1/32768 of it. A piece on which it repeats so often that this would show keeps its own numbers.
 const uv=s=>{if(exact)return 0;const size=Math.max(1/32768,reach(x=>x===s)/65534);return size<=1/8192?size:0;};
 for(const s of spans){
  if(s.o%s.size||s.stride%s.size||(s.size===2&&s.o%2))continue;
  let clash=false;for(let i=0;i<s.count&&!clash;i++)for(let b=0;b<s.parts*s.size;b++)if(taken[s.o+i*s.stride+b]){clash=true;break;}
  if(clash)continue; // two names for one list: it is written once
  for(let i=0;i<s.count;i++)taken.fill(1,s.o+i*s.stride,s.o+i*s.stride+s.parts*s.size);
  const size=/^TEXCOORD/.test(s.what)?isF(s)?uv(s):0:step[s.what]||0,zig=(d,bits)=>{const h=2**(bits-1),w=2*h;d=((d+h)%w+w)%w-h;return d<0?-2*d-1:2*d;};
  const planes=(get,bytes)=>{const body=Buffer.alloc(s.parts*s.count*bytes);let at=0;for(let k=0;k<s.parts;k++){let last=0;for(let i=0;i<s.count;i++){const x=get(i,k),z=zig(x-last,bytes*8);last=x;for(let b=0;b<bytes;b++)body[at+b*s.count+i]=Math.floor(z/256**b)%256;}at+=s.count*bytes;}return body;};
  if(isF(s)&&size>0){
   const firsts=[];let fits=true;for(let k=0;k<s.parts;k++){let lo=1/0,hi=-1/0;for(let i=0;i<s.count;i++){const q=Math.round(F(s,i,k)/size);if(q<lo)lo=q;if(q>hi)hi=q;}firsts.push(lo);if(!(hi-lo<65536))fits=false;}
   if(fits){lists.push(['grid',s.o,s.stride,s.count,s.parts,firsts,size]);bodies.push(planes((i,k)=>Math.round(F(s,i,k)/size)-firsts[k],2));continue;}
  }
  const at=(i,k)=>s.o+i*s.stride+k*s.size;
  if(s.size===4){lists.push(['whole',s.o,s.stride,s.count,s.parts]);bodies.push(planes((i,k)=>file.readInt32LE(at(i,k)),4));}
  else if(s.size===2){lists.push(['short',s.o,s.stride,s.count,s.parts]);bodies.push(planes((i,k)=>file.readUInt16LE(at(i,k)),2));}
  else{lists.push(['tiny',s.o,s.stride,s.count,s.parts]);bodies.push(planes((i,k)=>file[at(i,k)],1));}
 }
 const plain=[],rest=[];for(let i=0;i<file.length;){if(taken[i]){i++;continue;}let e=i,empty=true;while(e<file.length&&!taken[e]){if(file[e])empty=false;e++;}if(!empty){plain.push([i,e-i]);rest.push(file.subarray(i,e));}i=e;} // filler between the points is empty: so is the new file
 const plan=Buffer.from(JSON.stringify({size:file.length,plain,lists})),head=Buffer.alloc(8);head.write('MLPK',0,'latin1');head.writeUInt32LE(plan.length,4);
 return {packed:Buffer.concat([head,plan,...rest,...bodies]),exact,grid:step.POSITION};
}
const gz=b=>gzipSync(b,{level:6}).length;
/* What is packed: the models of a first visit that gain at least 50 KB on the line. */
export const PACK=JSON.parse(readFileSync(join(root,'tools/pack-models.json'),'utf8'));
export const sourceOf=name=>readFileSync(join(MODELS,name));
export const listOf=()=>Object.fromEntries(PACK.models.map(name=>[name,sha(packModel(sourceOf(name),{exact:PACK.exact.includes(name)}).packed).slice(0,12)]));
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const args=process.argv.slice(2);
 if(args[0]==='--look'){
  let a=0,b=0;for(const name of args.slice(1)){const f=sourceOf(name),p=packModel(f,{exact:/^rider/.test(name)});const was=gz(f),is=gz(p.packed);a+=was;b+=is;console.log((was/1e6).toFixed(2),'->',(is/1e6).toFixed(2),p.exact?'exact':'grid '+p.grid.toPrecision(2),name);}
  console.log('together',(a/1e6).toFixed(1),'->',(b/1e6).toFixed(1));
 }else{
  mkdirSync(OUT,{recursive:true});const list={},keep=new Set();let was=0,is=0;
  for(const name of PACK.models){const f=sourceOf(name),{packed}=packModel(f,{exact:PACK.exact.includes(name)});list[name]=sha(packed).slice(0,12);const to=packedAddress('assets/models/'+name,list).split('/').pop();keep.add(to);was+=gz(f);is+=gz(packed);if(!existsSync(join(OUT,to)))writeFileSync(join(OUT,to),packed);if(unpackModel(packed.buffer.slice(packed.byteOffset,packed.byteOffset+packed.length)).byteLength!==f.length)throw Error(name);}
  for(const f of readdirSync(OUT))if(!keep.has(f))rmSync(join(OUT,f));
  writeFileSync(LIST,'// Written by tools/pack-models.mjs. The model as the code asks for it: the fingerprint of its packed copy in assets/packed/.\nexport const PACKED='+JSON.stringify(list,null,1)+';\n');
  console.log(PACK.models.length,'models, as sent',(was/1e6).toFixed(1),'->',(is/1e6).toFixed(1),'MB; on the disk',([...keep].reduce((n,f)=>n+statSync(join(OUT,f)).size,0)/1e6).toFixed(1),'MB');
 }
}
