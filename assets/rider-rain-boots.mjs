// Tall riding boots for Rain's own riding outfit.
//
// Her source model wears loose trousers over bare ankles and canvas shoes. The game already owns a
// fitted pair of tall boots on the same skeleton; this module makes the trousers go into them the way
// breeches do. Everything is measured from the two meshes, in the shared bind pose.
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
const TAPER=.25;                                            // metres above the boot top over which the leg narrows
const kept=new WeakMap();

/** Bounds of one leg (side 1 is +x) between two heights. */
function section(p,side,lo,hi){
 const s={x0:Infinity,x1:-Infinity,z0:Infinity,z1:-Infinity,n:0};
 for(let i=0;i<p.count;i++){const x=p.getX(i)*side,y=p.getY(i);if(x<=.004||y<lo||y>hi)continue;const z=p.getZ(i);s.n++;s.x0=Math.min(s.x0,x);s.x1=Math.max(s.x1,x);s.z0=Math.min(s.z0,z);s.z1=Math.max(s.z1,z);}
 return s.n>5?{x:(s.x0+s.x1)/2,z:(s.z0+s.z1)/2,rx:(s.x1-s.x0)/2,rz:(s.z1-s.z0)/2}:null;
}
/** Remove the triangles for which hidden(y of all three corners) holds. */
function keepTriangles(g,hidden){
 const a=g.index.array,p=g.attributes.position,out=[];
 for(let i=0;i<a.length;i+=3)if(!hidden(p.getY(a[i]),p.getY(a[i+1]),p.getY(a[i+2])))out.push(a[i],a[i+1],a[i+2]);
 const index=g.index.clone();index.array=new a.constructor(out);index.count=out.length;g.setIndex(index);return a.length/3-out.length/3;
}
/** Her trousers, narrowed into the boot tops and without the part nobody can see. One copy serves every rider. */
export function trousersInBoots(source,boot){
 if(kept.has(source))return kept.get(source);
 const g=source.clone(),p=g.attributes.position,from=source.attributes.position,b=boot.attributes.position;let top=-Infinity;for(let i=0;i<b.count;i++)top=Math.max(top,b.getY(i));
 // The cloth ends a little way inside the boot. Whatever hangs lower goes; the last row is lifted to that line.
 const end=top-.022,removed=keepTriangles(g,(a,b,c)=>Math.max(a,b,c)<end-.004),bend=bootBend(boot,top);
 for(const side of[1,-1]){
  const mouth=section(b,side,top-.03,top);if(!mouth)throw Error('Riding boot has no top opening');
  const rows=[];for(let y=top-.18;y<=top+TAPER+.02;y+=.01)rows.push([y,section(from,side,y-.014,y+.014)]);
  const at=y=>{const k=Math.max(0,Math.min(rows.length-1.001,(y-rows[0][0])/.01)),i=Math.floor(k),t=k-i,A=rows[i][1],B=rows[i+1][1]||A;if(!A)return null;return {x:A.x+(B.x-A.x)*t,z:A.z+(B.z-A.z)*t,rx:A.rx+(B.rx-A.rx)*t,rz:A.rz+(B.rz-A.rz)*t};};
  for(let i=0;i<from.count;i++){
   const x=from.getX(i)*side,y=from.getY(i),z=from.getZ(i);if(x<=0||y<top-.17||y>top+TAPER)continue;const s=at(y);if(!s)continue;
   const t=1-smooth(top+.012,top+TAPER,y),inner=.91-.15*smooth(top+.004,end+.004,y),fit=(r,want)=>Math.max(.55,Math.min(1.22,want/r));
   const nx=mouth.x+(x-s.x)*fit(s.rx,mouth.rx*inner),nz=mouth.z+(z-s.z)*fit(s.rz,mouth.rz*inner);
   p.setXYZ(i,(x+(nx-x)*t)*side,Math.max(end,y),z+(nz-z)*t);
   const follow=1-smooth(top+.004,top+.075,y);if(follow>0)bend(g,i,follow);
  }
 }
 g.computeBoundingBox();g.computeBoundingSphere();g.userData.boots={top,removed};kept.set(source,g);return g;
}
/** Cloth inside a boot moves with the leather round it: hand over the bone weights of the nearest rim point. */
function bootBend(boot,top){
 const a=boot.attributes,rim=[];for(let i=0;i<a.position.count;i++)if(a.position.getY(i)>top-.03)rim.push(i);
 return (g,i,share)=>{
  const p=g.attributes.position,ix=g.attributes.skinIndex,w=g.attributes.skinWeight,x=p.getX(i),z=p.getZ(i);let near=rim[0],best=Infinity;
  for(const k of rim){const d=(a.position.getX(k)-x)**2+(a.position.getZ(k)-z)**2;if(d<best){best=d;near=k;}}
  const sum=new Map(),add=(n,v)=>{if(v>0)sum.set(n,(sum.get(n)||0)+v);};
  for(let c=0;c<4;c++){add(ix.getComponent(i,c),w.getComponent(i,c)*(1-share));add(a.skinIndex.getComponent(near,c),a.skinWeight.getComponent(near,c)*share);}
  const top4=[...sum].sort((m,n)=>n[1]-m[1]).slice(0,4),all=top4.reduce((t,v)=>t+v[1],0);
  for(let c=0;c<4;c++){ix.setComponent(i,c,top4[c]?top4[c][0]:0);w.setComponent(i,c,top4[c]?top4[c][1]/all:0);}
 };
}
/** Bare feet and ankles are inside the boots now, whatever she wears. */
export const dropFeet=g=>keepTriangles(g,(a,b,c)=>Math.max(a,b,c)<.45);
