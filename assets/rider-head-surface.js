/* Exact static triangle indexing for Head-local hair roots and bind-space fitting.
   Input geometry is copied once; animated bones never mutate the indexed surface. */
// Every person wears the same few heads and garments, and sorting one of them takes
// fifty milliseconds. The last ones sorted are kept, and compared corner by corner.
const sorted=[],KEPT=16;
function alreadySorted(position,index,first,count){
 if(!count)return null;
 for(let n=sorted.length-1;n>=0;n--){
  const s=sorted[n];if(s.count!==count||s.first!==first)continue;
  const {vertices,corners}=s;let same=true;
  for(let i=0,o=0;i<count*3&&same;i++,o+=3){const id=index?index.getX(first+i):first+i;same=corners[i]===id&&vertices[o]===position.getX(id)&&vertices[o+1]===position.getY(id)&&vertices[o+2]===position.getZ(id);}
  if(!same)continue;
  if(n!==sorted.length-1){sorted.splice(n,1);sorted.push(s);}
  return s;
 }
 return null;
}
export function createTriangleSurface(THREE,geometry){
 const started=performance.now(),position=geometry.attributes.position,index=geometry.index,draw=geometry.drawRange||{start:0,count:Infinity};
 const available=index?index.count:(position?.count||0),first=Math.max(0,draw.start||0),end=Math.min(available,first+(draw.count??Infinity)),count=Math.max(0,Math.floor((end-first)/3));
 const kept=alreadySorted(position,index,first,count);
 let vertices=kept?.vertices||new Float64Array(count*9),normals=kept?.normals||new Float64Array(count*3),corners=kept?.corners||new Uint32Array(count*3),bounds=kept?null:new Float64Array(count*6),centroids=kept?null:new Float64Array(count*3),order=kept?.order||new Uint32Array(count),nodes=kept?.nodes||null;
 const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),normal=new THREE.Vector3(),hit=new THREE.Vector3(),ray=new THREE.Ray();
 if(!kept)for(let triangle=0;triangle<count;triangle++){
  const offset=first+triangle*3,points=[a,b,c];
  for(let k=0;k<3;k++){const id=index?index.getX(offset+k):offset+k;corners[triangle*3+k]=id;points[k].fromBufferAttribute(position,id).toArray(vertices,triangle*9+k*3);}
  THREE.Triangle.getNormal(a,b,c,normal).toArray(normals,triangle*3);
  for(let axis=0;axis<3;axis++){const x=vertices[triangle*9+axis],y=vertices[triangle*9+3+axis],z=vertices[triangle*9+6+axis];bounds[triangle*6+axis]=Math.min(x,y,z);bounds[triangle*6+3+axis]=Math.max(x,y,z);centroids[triangle*3+axis]=(x+y+z)/3;}
  order[triangle]=triangle;
 }
 // A tree of boxes: six numbers of a box (low, high), and beside them its first and last triangle and the two boxes in it (or -1).
 let leaves=kept?.leaves||0,made=0;const boxes=[],links=[];
 function build(start,finish){
  const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity],clo=[Infinity,Infinity,Infinity],chi=[-Infinity,-Infinity,-Infinity];
  for(let i=start;i<finish;i++){const t=order[i];for(let axis=0;axis<3;axis++){lo[axis]=Math.min(lo[axis],bounds[t*6+axis]);hi[axis]=Math.max(hi[axis],bounds[t*6+3+axis]);clo[axis]=Math.min(clo[axis],centroids[t*3+axis]);chi[axis]=Math.max(chi[axis],centroids[t*3+axis]);}}
  const id=made++;boxes.push(...lo,...hi);links.push(start,finish,-1,-1);if(finish-start<=8){leaves++;return id;}
  const spans=chi.map((v,k)=>v-clo[k]),axis=spans.indexOf(Math.max(...spans));order.subarray(start,finish).sort((x,y)=>centroids[x*3+axis]-centroids[y*3+axis]||x-y);
  const middle=(start+finish)>>>1;links[id*4+2]=build(start,middle);links[id*4+3]=build(middle,finish);return id;
 }
 if(count&&!kept){build(0,count);nodes={count:made,box:Float64Array.from(boxes),link:Int32Array.from(links)};boxes.length=links.length=0;sorted.push({count,first,vertices,normals,corners,order,nodes,leaves});if(sorted.length>KEPT)sorted.shift();}bounds=null;centroids=null;const nodeCount=nodes?.count||0;let box=nodes?.box,link=nodes?.link,stack=new Int32Array(nodeCount),disposed=false;
 const metrics={triangleCount:count,nodeCount,leafCount:leaves,buildMs:performance.now()-started,queries:0,hits:0,misses:0,trianglesTested:0,nodesVisited:0};
 function entry(node,limit){
  let near=0,far=limit+1e-12;for(let axis=0;axis<3;axis++){const origin=ray.origin.getComponent(axis),d=ray.direction.getComponent(axis),lo=box[node*6+axis]-1e-12,hi=box[node*6+3+axis]+1e-12;if(d===0){if(origin<lo||origin>hi)return Infinity;continue;}let one=(lo-origin)/d,two=(hi-origin)/d;if(one>two){const swap=one;one=two;two=swap;}near=Math.max(near,one);far=Math.min(far,two);if(near>far)return Infinity;}return near;
 }
 function result(triangle,point,distance){
  const offset=triangle*3,n=new THREE.Vector3().fromArray(normals,offset);
  return {point:point.clone(),normal:n,distance,faceIndex:Math.floor(first/3)+triangle,face:{a:corners[offset],b:corners[offset+1],c:corners[offset+2],normal:n}};
 }
 function cast(origin,direction,accept=null,limit=Infinity){
  metrics.queries++;ray.origin.copy(origin);ray.direction.copy(direction).normalize();
  if(disposed||!count||ray.direction.lengthSq()===0||!Number.isFinite(ray.direction.lengthSq())){metrics.misses++;return null;}
  let size=0,best=limit,bestTriangle=-1,bestHit=null;stack[size++]=0;
  while(size){const node=stack[--size];metrics.nodesVisited++;if(entry(node,best)===Infinity)continue;
   const one=link[node*4+2],two=link[node*4+3];
   if(one>=0){const left=entry(one,best),right=entry(two,best);if(left<right){if(right!==Infinity)stack[size++]=two;if(left!==Infinity)stack[size++]=one;}else{if(left!==Infinity)stack[size++]=one;if(right!==Infinity)stack[size++]=two;}continue;}
   for(let i=link[node*4],finish=link[node*4+1];i<finish;i++){const triangle=order[i],offset=triangle*9;metrics.trianglesTested++;a.fromArray(vertices,offset);b.fromArray(vertices,offset+3);c.fromArray(vertices,offset+6);if(!ray.intersectTriangle(a,b,c,false,hit))continue;const distance=ray.origin.distanceTo(hit);
    if(distance>best||(distance===best&&bestTriangle>=0&&triangle>=bestTriangle))continue;
    const candidate=accept?result(triangle,hit,distance):null;if(accept&&!accept(candidate))continue;best=distance;bestTriangle=triangle;bestHit=candidate||result(triangle,hit,distance);
   }
  }
  if(bestTriangle<0){metrics.misses++;return null;}metrics.hits++;return bestHit;
 }
 function dispose(){disposed=true;vertices=null;normals=null;corners=null;order=null;nodes=box=link=null;stack=null;}
 return {cast,metrics,dispose};
}

/* Match a DoubleSide Mesh Raycaster from the measured skull center, including
   face-normal lift and the original target fallback when the neck opening misses. */
export function createHeadSurface(THREE,geometry,centerVector){
 const surface=createTriangleSurface(THREE,geometry),center=centerVector.clone(),direction=new THREE.Vector3();
 return {sample(target,lift=.002){direction.copy(target).sub(center).normalize();const hit=surface.cast(center,direction);return hit?hit.point.addScaledVector(hit.normal,lift):target.clone();},metrics:surface.metrics,dispose:surface.dispose};
}
