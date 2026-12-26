// One post-allocation source-foot plan. No Three resources, random draws,
// loader, source/variant choice, quota refill or scene mutation lives here.
export const HOLLOWPEAK_SOURCE_FOOT_PROFILE='hollowpeak-owned-source-foot-2';
// .22m low wood band and .25m exposure follow the existing resident root
// adapter. Its one-metre sink/burial guards are retained, rather than imposing
// centimetre burial on flared roots known to be naturally embedded. Grade and
// wet exclusion intentionally retire unsuitable NEW habitats; no body claim.
const POLICY=Object.freeze({bandM:.22,maximumExposureM:.25,maximumBurialM:1,maximumAdjustmentM:1,maximumGrade:.55,wetMarginM:.6,numericalToleranceM:.00008});
const finite=Number.isFinite,wood=part=>!/leaf|leaves|needle|twig|fruit/i.test((part.mat??part.material)?.name??part.name??''),cache=new WeakMap(),shoreCache=new WeakMap();
export const permitsHollowpeakMember=member=>!member?.retiredFerryLanding&&!member?.madeRoom&&member?.hollowpeakCohort?.action!=='retire';
const bounds=()=>({x0:Infinity,x1:-Infinity,z0:Infinity,z1:-Infinity});
function grow(b,p){b.x0=Math.min(b.x0,p[0]);b.x1=Math.max(b.x1,p[0]);b.z0=Math.min(b.z0,p[2]);b.z1=Math.max(b.z1,p[2]);}
// A polygon lies as x,y,z,x,y,z… in one list of numbers, and so does its cut: hundreds of trees with thousands of triangles
// each, one small array per corner, were 1.4 GB of throwaway lists in one go at the start.
const CORNERS=64,scratch=[new Float64Array(CORNERS*3),new Float64Array(CORNERS*3)],far=new Float64Array(CORNERS);
// Keeps the part of the polygon `from` with n corners whose distances (in `far`) are not negative; writes it to `to`, returns its corners.
function cut(from,n,to){
 if(!n)return 0;if(n>=CORNERS-1)throw Error('Too many corners in one piece of resident wood');
 let m=0,a=n-1,da=far[a];
 for(let b=0;b<n;b++){const db=far[b];
  if(da>=0!==db>=0){const t=da/(da-db);for(let k=0;k<3;k++){const v=from[a*3+k];to[m*3+k]=v+(from[b*3+k]-v)*t;}m++;}
  if(db>=0){to[m*3]=from[b*3];to[m*3+1]=from[b*3+1];to[m*3+2]=from[b*3+2];m++;}
  a=b;da=db;
 }
 return m;
}
// Many polygons one behind the other: polygon i has the corners starts[i] … starts[i+1].
function polygonList(){
 let data=new Float64Array(3*1024);const starts=[0];
 return{starts,get data(){return data;},get length(){return starts.length-1;},add(from,n){const at=starts.at(-1);if((at+n)*3>data.length){const more=new Float64Array(data.length*2);more.set(data);data=more;}
  for(let i=0;i<n*3;i++)data[at*3+i]=from[i];starts.push(at+n);}};
}
function sourceParts(parts){
 if(cache.has(parts))return cache.get(parts);
 const result=[];let sourceVertices=0;
 for(const part of parts.filter(wood)){
  const geo=part.geo??part.geometry,p=geo?.attributes?.position;if(!p)continue;
  if(!Number.isInteger(p.count)||p.count<3)throw Error('Indexed resident source wood positions required');
  const index=geo.index,count=index?.count??index?.array?.length??index?.length??p.count;
  if(!Number.isInteger(count)||count%3)throw Error('Resident wood must contain complete triangles');
  const at=i=>index?(index.getX?index.getX(i):(index.array??index)[i]):i;
  for(let i=0;i<count;i++)if(!Number.isInteger(at(i))||at(i)<0||at(i)>=p.count)throw Error('Invalid resident source wood index');
  const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for(let i=0;i<p.count;i++)for(let k=0;k<3;k++){const v=k===0?p.getX(i):k===1?p.getY(i):p.getZ(i);if(!finite(v))throw Error('Nonfinite resident source wood');lo[k]=Math.min(lo[k],v);hi[k]=Math.max(hi[k],v);}
  // plain lists are read directly: a tree has a hundred thousand corners
  const plain=!p.isInterleavedBufferAttribute&&!p.normalized&&p.itemSize===3&&p.array instanceof Float32Array&&index?.isBufferAttribute&&!index.isInterleavedBufferAttribute&&!index.normalized&&ArrayBuffer.isView(index.array);
  result.push({p,at,count,lo,hi,rungs:null,points:plain?p.array:null,corners:plain?index.array:null});sourceVertices+=p.count;
 }
 if(!result.length)throw Error('Actual resident source wood triangles required');
 const out={parts:result,sourceVertices};cache.set(parts,out);return out;
}
// An upright owner (turned about the vertical only) keeps the order of heights
// of its source, so the low band needs a look at the lowest corners, not at all
// of them: triangles by their lowest corner, and every corner's height, sorted once.
function rungsOf(part){
 if(part.rungs)return part.rungs;
 const {p,at,count}=part,heights=new Float64Array(p.count);for(let i=0;i<p.count;i++)heights[i]=p.getY(i);
 const n=count/3,low=new Float64Array(n),order=new Uint32Array(n);for(let i=0;i<n;i++){low[i]=Math.min(heights[at(i*3)],heights[at(i*3+1)],heights[at(i*3+2)]);order[i]=i;}
 order.sort((a,b)=>low[a]-low[b]||a-b);
 return part.rungs={order,low:Float64Array.from(order,i=>low[i]),heights:heights.slice().sort()};
}
// How many leading entries of an ascending list pass a test that only fails later.
function leading(list,passes){let a=0,b=list.length;while(a<b){const m=(a+b)>>1;if(passes(list[m]))a=m+1;else b=m;}return a;}
function shoreOwners(geometry){
 if(!geometry)return new Map();if(shoreCache.has(geometry))return shoreCache.get(geometry);
 const {position:p,index:I,owners:o}=geometry,map=new Map();
 if(!(p instanceof Float32Array)||!(I instanceof Uint32Array)||!(o instanceof Uint16Array)||o.length!==I.length)throw Error('Actual typed shore geometry required');
 for(let f=0;f<I.length/3;f++){const key=o[f*3]+','+o[f*3+1]+','+o[f*3+2],tri=[0,1,2].map(k=>{const i=I[f*3+k]*3;return[p[i],p[i+1],p[i+2]];}),list=map.get(key)||[];list.push(tri);map.set(key,list);}
 shoreCache.set(geometry,map);return map;
}
const cross=(a,b,x,z)=>(b[0]-a[0])*(z-a[2])-(b[2]-a[2])*(x-a[0]);
const shoreScratch=[new Float64Array(CORNERS*3),new Float64Array(CORNERS*3)];
function intersectsShore(poly,n,tri){
 let p=poly;const sign=cross(tri[0],tri[1],tri[2][0],tri[2][2])>=0?1:-1;
 for(let k=0;k<3&&n;k++){const a=tri[k],b=tri[(k+1)%3],to=shoreScratch[k&1];for(let i=0;i<n;i++)far[i]=sign*cross(a,b,p[i*3],p[i*3+2]);n=cut(p,n,to);p=to;}
 return n>0;
}
// Clip actual low-band source surfaces against each exact anti-diagonal
// canonical plane. Affine wood-minus-ground extrema are polygon vertices.
// This includes triangles crossing the band with NO original vertex inside.
function measure(polys,field,geometry,supportAt){
 const S=1.953125,O=-500,cell=v=>Math.max(0,Math.min(511,Math.floor((v-O)/S))),shores=shoreOwners(geometry),{data,starts}=polys,halves=new Map(),first=new Float64Array(CORNERS*3);
 let minimum=Infinity,maximum=-Infinity,maximumGrade=0,samples=0,canonicalPieces=0,shoreIntersection=false,foreignSupport=false;
 for(let q=0;q<polys.length;q++){const from=starts[q],corners=starts[q+1]-from;
  let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity;
  for(let i=0;i<corners*3;i++)first[i]=data[from*3+i];
  for(let i=0;i<corners;i++){const x=first[i*3],z=first[i*3+2];x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z);}
  if(x0<O||z0<O||x1>500||z1>500)throw Error('Affected source foot outside canonical field');
  const lastZ=cell(z1),lastX=cell(x1);
  for(let iz=cell(z0);iz<=lastZ;iz++)for(let ix=cell(x0);ix<=lastX;ix++)for(let half=0;half<2;half++){
   const x=O+ix*S,z=O+iz*S;let p=first,n=corners;
   for(let side=0;side<3&&n;side++){
    if(half)for(let i=0;i<n;i++)far[i]=side===0?x+S-p[i*3]:side===1?z+S-p[i*3+2]:p[i*3]+p[i*3+2]-x-z-S;
    else for(let i=0;i<n;i++)far[i]=side===0?p[i*3]-x:side===1?p[i*3+2]-z:x+z+S-p[i*3]-p[i*3+2];
    const to=scratch[side&1];n=cut(p,n,to);p=to;
   }
   if(!n)continue;canonicalPieces++;
   const key=(iz*512+ix)*2+half;let owner=halves.get(key);
   if(!owner){const cx=x+S*(half?2/3:1/3),cz=z+S*(half?2/3:1/3);halves.set(key,owner={grade:field.derivativesAt(cx,cz).grade,shore:shores.get(ix+','+iz+','+half)});}
   maximumGrade=Math.max(maximumGrade,owner.grade);
   if(owner.shore)for(const tri of owner.shore)if(intersectsShore(p,n,tri)){shoreIntersection=true;break;}
   for(let i=0;i<n;i++){const vx=p[i*3],vz=p[i*3+2],h=field.heightAt(vx,vz),gap=p[i*3+1]-h;if(!finite(gap))throw Error('Nonfinite canonical source-foot gap');minimum=Math.min(minimum,gap);maximum=Math.max(maximum,gap);samples++;
    if(supportAt){const support=supportAt(vx,vz);if(!finite(support))throw Error('Nonfinite supplied support');if(Math.abs(support-h)>POLICY.numericalToleranceM)foreignSupport=true;}
   }
  }
 }
 if(!samples)throw Error('No canonical intersection for actual resident source foot');
 return{minimum,maximum,maximumGrade,samples,canonicalPieces,shoreIntersection,foreignSupport};
}
export function planHollowpeakSourceFoot({id,parts,matrix,queries,supportAt=null,role='tree',sourceKey=null,onlyAffected=false}){
 const e=Array.from(matrix?.elements??matrix??[]);if(e.length!==16||!e.every(finite)||e[3]!==0||e[7]!==0||e[11]!==0||e[15]!==1)throw Error('Finite affine source owner matrix required');
 if(!Array.isArray(parts)||!queries?.affectsFootprint||!queries.ecologyAt)throw Error('Actual source parts and final owned ecology queries required');
 const field=typeof queries.heightAt==='function'?queries:queries.design;if(typeof field?.heightAt!=='function'||typeof field.derivativesAt!=='function')throw Error('Actual canonical field handle required');
 const src=sourceParts(parts),transform=p=>[p[0]*e[0]+p[1]*e[4]+p[2]*e[8]+e[12],p[0]*e[1]+p[1]*e[5]+p[2]*e[9]+e[13],p[0]*e[2]+p[1]*e[6]+p[2]*e[10]+e[14]],coarse=bounds();
 for(const part of src.parts)for(const x of[part.lo[0],part.hi[0]])for(const y of[part.lo[1],part.hi[1]])for(const z of[part.lo[2],part.hi[2]])grow(coarse,transform([x,y,z]));
 const base={profile:HOLLOWPEAK_SOURCE_FOOT_PROFILE,id,role,sourceKey,originalMatrix:e,matrix:e.slice(),footBounds:coarse,sourceVertices:src.sourceVertices,policy:POLICY,sourceAndPoseChoiceChanged:false,completeBodyAccepted:false,supportScope:'Actual canonical terrain plus explicit exclusion of the shared owned shore. Arbitrary other support callbacks are not certified.'};
 if(!queries.affectsFootprint(coarse,0))return{...base,affected:false,action:'keep',reason:'outside conservative actual wood bounds'};
 let low=Infinity,high=-Infinity;
 const foot=polygonList(),b=bounds(),tri=scratch[0],lower3=scratch[1];let originalBandVertices=0;
 // One triangle of the wood, at its place in the world, cut to the low band.
 const take=(part,first)=>{const p=part.p,points=part.points,corners=part.corners;
  for(let k=0;k<3;k++){const j=points?corners[first+k]:part.at(first+k),x=points?points[j*3]:p.getX(j),y=points?points[j*3+1]:p.getY(j),z=points?points[j*3+2]:p.getZ(j);tri[k*3]=x*e[0]+y*e[4]+z*e[8]+e[12];tri[k*3+1]=x*e[1]+y*e[5]+z*e[9]+e[13];tri[k*3+2]=x*e[2]+y*e[6]+z*e[10]+e[14];far[k]=low+POLICY.bandM-tri[k*3+1];}
  const n=cut(tri,3,lower3);if(!n)return;foot.add(lower3,n);
  for(let i=0;i<n;i++){const x=lower3[i*3],z=lower3[i*3+2];b.x0=Math.min(b.x0,x);b.x1=Math.max(b.x1,x);b.z0=Math.min(b.z0,z);b.z1=Math.max(b.z1,z);}
 };
 if(e[1]===0&&e[9]===0&&e[5]>0){
  const heightOf=y=>y*e[5]+e[13];
  for(const part of src.parts){low=Math.min(low,heightOf(part.lo[1]));high=Math.max(high,heightOf(part.hi[1]));}
  for(const part of src.parts){const rungs=rungsOf(part);
   originalBandVertices+=leading(rungs.heights,y=>heightOf(y)<=low+POLICY.bandM+1e-7);
   for(const t of rungs.order.slice(0,leading(rungs.low,y=>!(heightOf(y)>low+POLICY.bandM))).sort())take(part,t*3);
  }
 }else{
  for(const part of src.parts){const p=part.p;for(let i=0;i<p.count;i++){const y=p.getX(i)*e[1]+p.getY(i)*e[5]+p.getZ(i)*e[9]+e[13];low=Math.min(low,y);high=Math.max(high,y);}}
  for(const part of src.parts){const p=part.p;for(let i=0;i<p.count;i++)if(p.getX(i)*e[1]+p.getY(i)*e[5]+p.getZ(i)*e[9]+e[13]<=low+POLICY.bandM+1e-7)originalBandVertices++;
   for(let i=0;i<part.count;i+=3)take(part,i);
  }
 }
 if(!foot.length)throw Error('Actual indexed source low band is empty');
 Object.assign(base,{footBounds:b,sourceFootPolygons:foot.length,sourceFootVertices:originalBandVertices,sourceWoodHeightM:high-low});
 if(!queries.affectsFootprint(b,0))return{...base,affected:false,action:'keep',reason:'outside complete actual indexed low wood foot'};
 if(onlyAffected)return{...base,affected:true,action:null,reason:'standing on owned ground, not measured'}; // the asker measures it later, at its final place
 const x=(b.x0+b.x1)/2,z=(b.z0+b.z1)/2,r=Math.hypot(b.x1-b.x0,b.z1-b.z0)/2,ecology=queries.ecologyAt(x,z,{pad:r+POLICY.wetMarginM,footprint:b,probe:0,gradeLimit:POLICY.maximumGrade});
 const retire=(reason,extra={})=>({...base,affected:true,action:'retire',reason,ecology,...extra});
 if(ecology.wet||ecology.fall)return retire(ecology.wet?'actual wet footprint intersects conservative source foot':'actual fall envelope intersects conservative source foot');
 const measured=measure(foot,field,queries.shoreGeometry,supportAt),diagnostics={canonicalFootSampleCount:measured.samples,canonicalFootPieces:measured.canonicalPieces,maximumFootGrade:measured.maximumGrade,actualGapBeforeMin:measured.minimum,actualGapBeforeMax:measured.maximum};
 if(measured.shoreIntersection)return retire('actual indexed source foot intersects shared finite wet shore',diagnostics);
 if(measured.foreignSupport)return retire('supplied noncanonical support cannot be certified by canonical source-foot solver',diagnostics);
 if(measured.maximumGrade>POLICY.maximumGrade)return retire('canonical grade exceeds owned root-foot policy',diagnostics);
 const lower=-POLICY.maximumBurialM-measured.minimum,upper=POLICY.maximumExposureM-measured.maximum;
 if(lower>upper+POLICY.numericalToleranceM)return retire('actual low wood cannot fit both exposure and burial bounds',{...diagnostics,lowerAdjustmentM:lower,upperAdjustmentM:upper});
 const adjustmentM=Math.max(lower,Math.min(upper,0));
 if(Math.abs(adjustmentM)>POLICY.maximumAdjustmentM+POLICY.numericalToleranceM)return retire('actual low wood requires excessive additional root seating',{...diagnostics,adjustmentM});
 const out=e.slice();out[13]+=adjustmentM;
 return{...base,matrix:out,affected:true,action:adjustmentM===0?'keep':'fit',reason:adjustmentM===0?'actual indexed low wood already fits':'bounded shared indexed source-foot translation',ecology,...diagnostics,adjustmentM,actualGapMin:measured.minimum+adjustmentM,actualGapMax:measured.maximum+adjustmentM};
}

// Preserve the original source pose/constructor rows. Only an actually owned
// foot uses the new authoritative host, excluding obsolete selected shore.
export function planHollowpeakRebasedSourceFoot(args,originalGroundY){
 const original=Array.from(args.matrix?.elements??args.matrix),first=planHollowpeakSourceFoot(args);
 if(!first.affected)return first;
 if(!Number.isFinite(originalGroundY))throw Error('Captured original placement ground required');
 const matrix=original.slice();matrix[13]+=args.queries.ownedSupportHeightAt(matrix[12],matrix[14])-originalGroundY;
 const plan=planHollowpeakSourceFoot({...args,matrix});
 return {...plan,originalMatrix:original,nominalMatrix:matrix,nominalRootYShiftM:matrix[13]-original[13],adjustmentFromOriginalM:plan.matrix[13]-original[13]};
}
