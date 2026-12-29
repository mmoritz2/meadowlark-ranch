/* What is kept of the photo albums: which pictures are found, which halves and albums are paid, how many were taken.
   The pictures themselves lie on the device (store.js), never in the save. No game in here. */
import {ALBUMS,TASKS,PAY} from './albums.mjs?v=1';
const KNOWN=new Set(TASKS.map(t=>t.id)),PRIZES=new Set(ALBUMS.flatMap(a=>[a.id+'_half',a.id+'_all']));
export function clean(r){r=r&&typeof r==='object'?r:{};const only=(o,K)=>Object.fromEntries(Object.keys(o&&typeof o==='object'?o:{}).filter(k=>K.has(k)&&o[k]).map(k=>[k,1]));const n=Math.floor(+r.n);return {n:n>0?Math.min(n,99900):0,done:only(r.done,KNOWN),paid:only(r.paid,PRIZES)};}
/** a picture fulfils these tasks: what is new, and what it pays */
export function record(r,ids){
 const c=clean(r),got=ids.filter(i=>KNOWN.has(i)&&!c.done[i]);c.n=Math.min(99900,c.n+1);for(const i of got)c.done[i]=1;let coins=got.length*PAY.task,gems=0;const full=[];
 for(const a of ALBUMS){const n=a.tasks.filter(t=>c.done[t.id]).length;if(n>=5&&!c.paid[a.id+'_half']){c.paid[a.id+'_half']=1;gems+=PAY.half.g;full.push({album:a.id,name:a.name,half:true});}if(n>=a.tasks.length&&!c.paid[a.id+'_all']){c.paid[a.id+'_all']=1;gems+=PAY.album.g;full.push({album:a.id,name:a.name,half:false});}}
 return {rec:c,got,coins,gems,full};
}
export const total=r=>Object.keys(clean(r).done).length,all=TASKS.length;
