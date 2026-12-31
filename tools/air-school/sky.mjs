/* The sky islands for tests without a browser: the turf, the rock, the towers and the trees, from the same files and the same words as the game. */
import fs from 'node:fs';
import {ISLES,ISLETS,SHAPES,TOWERS,towerAir} from '../../assets/sky-isles/plan.mjs';
import {OFFSET} from '../../assets/sky-isles/plan.mjs';
import {createFeel} from '../../assets/sky-isles/feel.mjs';
import {treeRows} from '../../assets/sky-isles/planting.mjs';
function tables(id){const f=fs.readFileSync(new URL('../../assets/models/sky-isles/'+id+'.bin',import.meta.url)),a=f.buffer.slice(f.byteOffset,f.byteOffset+f.length),len=new DataView(a).getUint32(0,true),head=JSON.parse(new TextDecoder().decode(new Uint8Array(a,4,len))),base=4+len,G=head.ground,B=head.block;
 return {ground:{...G,h:new Uint16Array(a,base+G.h,G.n*G.n),e:new Int8Array(a,base+G.e,G.n*G.n)},block:{...B,v:new Int8Array(a,base+B.at,B.n[0]*B.n[1]*B.n[2])}};}
const data=Object.fromEntries([...ISLES,...SHAPES].map(I=>[I.id,tables(I.id)])),shells=TOWERS.map(t=>({x:t.x,y:0,z:t.z,r:t.R+4,air:(x,y,z)=>towerAir(t,x,y,z)}));
export const feel=createFeel(ISLES,data,ISLETS,shells);for(const s of shells)s.y=feel.top(feel.list.find(q=>q.I.id==='towers'),s.x,s.z);
/** the trees, sky-local: where, how high they reach, how wide the crown is and where it begins */
export const TREES=(r=>{const o=[];for(let i=0;i<r.length;i+=7)o.push({x:r[i]-OFFSET[0],z:r[i+2]-OFFSET[2],y:r[i+1],h:r[i+3],r:r[i+3]*.34,low:r[i+1]+r[i+3]*.22});return o;})(treeRows(feel).rows);
/** metres of air between a point and rock, walls and trees; 9 is simply far */
export function air(x,y,z){let m=feel.air(x,y,z);for(const t of TREES){const d=Math.hypot(x-t.x,z-t.z);if(d>t.r+9)continue;const top=t.y+t.h-y,side=d-t.r,crown=y>t.low?side:d-.5;m=Math.min(m,top<0?Math.max(side,-top):crown);}return m;}
