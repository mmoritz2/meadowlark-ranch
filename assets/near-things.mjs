// Which of many things can matter at a place? `boxOf(thing)` gives [x0, z0, x1, z1]: outside of it the thing does not matter.
// The answer for a place is a short list with every thing whose box holds it (and some neighbours), in the order of `things`.
// It is made for one look round in one go: things that move or come later are not in it.
const NONE=Object.freeze([]);
export function nearThings(things,boxOf,cell=8){
 const cells=new Map(),wide=[],key=(i,j)=>(i+32768)*65536+j+32768;let order=0;const place=new Map();
 for(const thing of things||[]){
  const [x0,z0,x1,z1]=boxOf(thing);place.set(thing,order++);if(!(x0<=x1&&z0<=z1))continue; // not a place at all: it never matters
  const i0=Math.floor(x0/cell),i1=Math.floor(x1/cell),j0=Math.floor(z0/cell),j1=Math.floor(z1/cell);
  if(!((i1-i0+1)*(j1-j0+1)<=1024)||Math.abs(i0)>32000||Math.abs(i1)>32000||Math.abs(j0)>32000||Math.abs(j1)>32000){wide.push(thing);continue;}
  for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const k=key(i,j),list=cells.get(k);if(list)list.push(thing);else cells.set(k,[thing]);}
 }
 if(wide.length)for(const [k,list] of cells)cells.set(k,[...list,...wide].sort((a,b)=>place.get(a)-place.get(b)));
 const else_=wide.length?wide:NONE;
 return (x,z)=>cells.get(key(Math.floor(x/cell),Math.floor(z/cell)))||else_;
}
