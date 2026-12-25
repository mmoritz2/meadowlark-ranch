// Patterns with many thousands of small rows of numbers ([[x,y,z],…]) as one compact file instead of JSON: a fifth of the
// size, nothing to parse, and in the page's memory only the file itself. Whoever reads a table gets ordinary nested lists,
// exactly as JSON.parse would have made them; they are made at that moment and only held for as long as somebody uses them
// (a list of three numbers takes ten times the room of the three numbers). Written by tools/pack-number-files.mjs.
//
// File: "MNF1", length of the head, the head (JSON), numbers. In the head a table is {"$":n}; tables[n] says where it lies:
//   d: how many of what, e.g. [2671,3]; c: one column of the last kind each as [type, first byte, how many];
//   r: rows of different length: [type, first byte, how many] of the lengths, then d[0] counts all entries of all rows.
export const TYPES=[Uint8Array,Uint16Array,Uint32Array,Int32Array,Float32Array,Float64Array];
// holder[key] is made when somebody reads it, and forgotten when nobody uses it any more.
export function lend(holder,key,make){
 let held=null;
 Object.defineProperty(holder,key,{enumerable:true,configurable:true,
  get(){let a=held?.deref();if(!a){a=make();held=typeof WeakRef==='undefined'?null:new WeakRef(a);}return a;},
  set(value){Object.defineProperty(this,key,{value,writable:true,enumerable:true,configurable:true});}});
 return holder;
}
// The same data under another roof with some things changed. ({...data} would read, and then hold, every table.)
export const withChanges=(data,changes)=>Object.assign(Object.defineProperties({},Object.getOwnPropertyDescriptors(data)),changes);
export function readNumberFile(buffer){
 if(new TextDecoder().decode(new Uint8Array(buffer,0,4))!=='MNF1')throw Error('Not a number file');
 const length=new DataView(buffer).getUint32(4,true),{data,tables}=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,8,length))),from=8+length+(-(8+length)&7);
 const column=([type,at,n])=>new TYPES[type](buffer,from+at,n);
 function table({d,c,r}){
  const columns=c.map(column),wide=columns.length,last=wide>1||d.length>1&&d[d.length-1]===1?d.length-1:d.length;let k=0;
  const row=()=>{const a=new Array(wide);for(let i=0;i<wide;i++)a[i]=columns[i][k];k++;return a;};
  const block=l=>{if(l===last)return row();const n=d[l],a=new Array(n);if(l===last-1&&wide===1&&last===d.length){const only=columns[0];for(let i=0;i<n;i++)a[i]=only[k++];return a;}for(let i=0;i<n;i++)a[i]=block(l+1);return a;};
  if(!r)return block(0);
  const inner=l=>l>=d.length?columns[0][k++]:l===last?row():block(l);
  return Array.from(column(r),n=>{const a=new Array(n);for(let i=0;i<n;i++)a[i]=inner(1);return a;});
 }
 (function walk(x){if(x&&typeof x==='object')for(const key of Object.keys(x)){const v=x[key];if(v&&typeof v==='object'&&'$' in v)lend(x,key,()=>table(tables[v.$]));else walk(v);}})(data);
 return data;
}
