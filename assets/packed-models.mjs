/* The numbers of a model lie in its file as they lie in memory: twelve bytes for each point, and gzip finds little to save in
   them. The big models of a first visit are therefore sent packed (tools/pack-models.mjs writes the files and the list below).
   A packed file holds the same .glb, only its lists of numbers are written as steps from one point to the next, first all
   low bytes, then all high ones: that is a third of the size on the line. Here it is turned back into the .glb it was made
   from, byte for byte in the same order, and whoever loads it (GLTFLoader.js) sees no difference.
   Scenery is kept to 1/65535 of its size, less than a millimetre on a tall tree; animals and people keep every bit. */
import {PACKED} from './packed-list.mjs';
const MAGIC=0x4b504c4d; // MLPK
// Where the packed copy of a model lies, or null. Whatever stands behind the ? belongs to the model it was made from.
export function packedAddress(url,list=PACKED){
 const at=String(url).split(/[?#]/)[0],i=at.lastIndexOf('assets/models/');if(i<0)return null;
 const name=at.slice(i+14),print=Object.hasOwn(list,name)&&list[name];
 return print?at.slice(0,i)+'assets/packed/'+name.replaceAll('/','-').replace(/\.glb$/,'')+'-'+print+'.bin':null;
}
/* One number of every point, `count` of them, every `step`th place of `to`. In small functions: the browser makes those fast. */
function grid(from,at,to,o,step,count,first,size){
 let q=0;for(let i=0,hi=at+count;i<count;i++,o+=step){const z=from[at+i]|from[hi+i]<<8;q=q+(z>>>1^-(z&1))&65535;to[o]=(first+q)*size;}
 return at+2*count;
}
function whole(from,at,to,o,step,count){
 let q=0;for(let i=0,b=at+count,c=b+count,d=c+count;i<count;i++,o+=step){const z=from[at+i]|from[b+i]<<8|from[c+i]<<16|from[d+i]<<24;q=q+(z>>>1^-(z&1))|0;to[o]=q;}
 return at+4*count;
}
function short(from,at,to,o,step,count){
 let q=0;for(let i=0,hi=at+count;i<count;i++,o+=step){const z=from[at+i]|from[hi+i]<<8;q=q+(z>>>1^-(z&1))&65535;to[o]=q;}
 return at+2*count;
}
function tiny(from,at,to,o,step,count){
 let q=0;for(let i=0;i<count;i++,o+=step){const z=from[at+i];q=q+(z>>>1^-(z&1))&255;to[o]=q;}
 return at+count;
}
export function unpackModel(data){
 if(!(data instanceof ArrayBuffer)||data.byteLength<8)return data;
 const head=new DataView(data);if(head.getUint32(0,true)!==MAGIC)return data;
 const long=head.getUint32(4,true),plan=JSON.parse(new TextDecoder().decode(new Uint8Array(data,8,long))),from=new Uint8Array(data);
 const out=new ArrayBuffer(plan.size),bytes=new Uint8Array(out),full=out.byteLength-out.byteLength%4,F=new Float32Array(out,0,full/4),I=new Int32Array(out,0,full/4),S=new Uint16Array(out,0,out.byteLength>>1);
 let at=8+long;
 for(const [o,n] of plan.plain){bytes.set(from.subarray(at,at+n),o);at+=n;}
 // kind, first byte, bytes from point to point, points, numbers of a point; for the grid also its first line for each number, and its size
 for(const [kind,o,stride,count,parts,firsts,size] of plan.lists)for(let k=0;k<parts;k++){
  if(kind==='grid')at=grid(from,at,F,o/4+k,stride/4,count,firsts[k],size);
  else if(kind==='whole')at=whole(from,at,I,o/4+k,stride/4,count);
  else if(kind==='short')at=short(from,at,S,o/2+k,stride/2,count);
  else at=tiny(from,at,bytes,o+k,stride,count);
 }
 if(at!==data.byteLength)throw Error('A packed model does not fit its plan');
 return out;
}
