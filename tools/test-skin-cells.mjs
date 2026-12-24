import test from 'node:test';import assert from 'node:assert/strict';
import {createSkinCells} from '../assets/skin-cells.mjs';
let seed=7;const random=()=>{seed=Math.imul(seed^seed>>>15,2246822519)+0x9e3779b9|0;return ((seed^seed>>>13)>>>0)/4294967296;};
const size=.07,point=(x,y,z)=>({x,y,z});
// The old search, word for word in what it answers: cells by name, then everything when nothing is near.
function old(points){
 const cells=new Map(),key=(x,y,z)=>x+','+y+','+z,at=v=>Math.floor(v/size),far=(a,b)=>{const x=a.x-b.x,y=a.y-b.y,z=a.z-b.z;return x*x+y*y+z*z;};
 points.forEach((p,i)=>{const k=key(at(p.x),at(p.y),at(p.z));if(!cells.has(k))cells.set(k,[]);cells.get(k).push(i);});
 return p=>{let best=-1,d=Infinity;const cx=at(p.x),cy=at(p.y),cz=at(p.z);
  for(let r=1;r<=4;r++){for(let x=-r;x<=r;x++)for(let y=-r;y<=r;y++)for(let z=-r;z<=r;z++)for(const i of cells.get(key(cx+x,cy+y,cz+z))||[]){const n=far(p,points[i]);if(n<d){d=n;best=i;}}if(best>=0&&d<Math.pow((r-1)*size,2))break;}
  if(best<0)points.forEach((q,i)=>{const n=far(p,q);if(n<d){d=n;best=i;}});return best;};
}
test('every place gets the very same answer as before, also between twins and far off the skin',()=>{
 const points=[];for(let i=0;i<2600;i++){const a=random()*6.283,b=random()*2-1,r=Math.sqrt(1-b*b);points.push(point(Math.cos(a)*r*.32,1+b*.42,Math.sin(a)*r*1.05));if(i%9===0)points.push({...points.at(-1)});if(i%40===0)points.push(point(Math.round(random()*8)*size,1,Math.round(random()*8)*size));}
 const slow=old(points),fast=createSkinCells(points,size);
 for(let i=0;i<2500;i++){const wide=i%5?1.3:4,p=point((random()-.5)*wide,1+(random()-.5)*wide,(random()-.5)*2.4*wide);assert.equal(fast.nearest(p),slow(p));}
 for(let i=0;i<points.length;i+=7)assert.equal(fast.nearest(points[i]),slow(points[i]));
});
test('the neighbours of a place come cell by cell in their old order',()=>{
 const points=Array.from({length:900},()=>point(random()*.6-.3,random()*.6,random()*.6-.3)),fast=createSkinCells(points,size),at=v=>Math.floor(v/size);
 for(const c of points.slice(0,40)){const got=[],want=[];fast.near(c.x,c.y,c.z,2,i=>got.push(i));
  for(let x=-2;x<=2;x++)for(let y=-2;y<=2;y++)for(let z=-2;z<=2;z++)points.forEach((p,i)=>{if(at(p.x)===at(c.x)+x&&at(p.y)===at(c.y)+y&&at(p.z)===at(c.z)+z)want.push(i);});
  assert.deepEqual(got,want);}
});
