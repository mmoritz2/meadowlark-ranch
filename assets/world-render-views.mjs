// Render-only stand-ins that let the camera skip what it cannot see.
//
//  Instances: a field of grass is one draw of 20,000 tufts, two thirds of them
//  behind or beside the camera. The view holds only the rows inside a wedge a bit
//  wider than the picture, and is refilled when the camera has turned or moved
//  past that margin, or when the source rows changed.
//
//  Large meshes: terrain and walls are one mesh each. The view re-sorts a copy of
//  the index by ground cell and draws the visible cells as ranges.
//
// The source mesh is never touched. Its shadow pass, picking, collision and row
// numbers stay exactly as they were; see Object3D.renderView in the vendored engine.
//
//  Far away: rows of a heavy plant and single heavy stones take a simpler shape
//  (far-shapes.mjs) as soon as its triangles are only a few pixels large.
import {createFarOwner,reachOf as goodFrom,FAR} from './far-shapes.mjs?v=1';
export function createWorldRenderViews({THREE:T,camera,renderer,farthest:reachOf,haze=()=>0,group=null,shapes=null,focal=()=>800,picture=()=>0}){
 const views=new Set(),state={instanced:0,meshes:0,single:0,refills:0,copied:0};
 const wedge={x:0,y:0,z:0,focal:0,lx:0,lz:0,rx:0,rz:0,all:true,serial:0,yaw:0,half:0,haze:0},ray=new T.Vector3(),MARGIN=.16,MOVE=3;
 let frame=-1;
 const shareGeometry=(source,index)=>{
  const g=new T.BufferGeometry();g.attributes=source.attributes;g.index=index;g.groups=source.groups;
  g.boundingSphere=source.boundingSphere;g.boundingBox=source.boundingBox;g.drawRange=source.drawRange;return g;
 };
 // The horizontal slice of the world the picture can contain. Looking steeply up
 // or down it covers every direction, and instances are then drawn in full.
 function aim(){
  const e=camera.matrixWorld.elements,x=e[12],y=e[13],z=e[14],lens=focal(),yaw=Math.atan2(-e[8],-e[10]);let half=0;
  for(let i=0;i<4;i++){
   ray.set(i&1?1:-1,i&2?1:-1,.5).applyMatrix4(camera.projectionMatrixInverse).transformDirection(camera.matrixWorld);
   if(ray.x*ray.x+ray.z*ray.z<.03){half=Math.PI;break;}
   let turn=Math.atan2(ray.x,ray.z)-yaw;turn=Math.atan2(Math.sin(turn),Math.cos(turn));half=Math.max(half,Math.abs(turn));
  }
  let off=yaw-wedge.yaw;off=Math.abs(Math.atan2(Math.sin(off),Math.cos(off)));
  if(wedge.serial&&Math.hypot(x-wedge.x,z-wedge.z)<MOVE&&Math.abs(y-wedge.y)<MOVE*2&&Math.abs(lens-wedge.focal)<=wedge.focal*.05&&Math.abs(haze()-wedge.haze)<.0002&&(wedge.all?half>1.25:off+half<=wedge.half&&half>wedge.half-MARGIN*3))return;
  wedge.x=x;wedge.y=y;wedge.z=z;wedge.focal=lens;wedge.haze=haze();wedge.yaw=yaw;wedge.half=half+MARGIN;wedge.all=wedge.half>1.48;wedge.serial++;
  const a=yaw+wedge.half,b=yaw-wedge.half; // inward normals of the two edges
  wedge.lx=-Math.cos(a);wedge.lz=Math.sin(a);wedge.rx=Math.cos(b);wedge.rz=-Math.sin(b);
 }
 const aimOnce=()=>{if(!wedge.serial||frame!==renderer.info.render.frame){frame=renderer.info.render.frame;aim();}};
 function instances(mesh){
  const source=mesh.geometry,capacity=mesh.instanceMatrix.count,matrix=new T.InstancedBufferAttribute(new Float32Array(capacity*16),16);matrix.setUsage(T.DynamicDrawUsage);
  const view={isInstancedMesh:true,active:false,count:0,geometry:shareGeometry(source,source.index),instanceMatrix:matrix,instanceColor:null,ranges:null,mesh,source,kind:'instances',
   serial:-1,version:-1,rows:-1,colors:-1,size:1,radius:1,reach:0,asked:-9,hadFar:false,far:null,dispose(){view.far?.end();matrix.array=null;view.geometry.index=null;view.geometry.attributes={};view.geometry.dispose();}};
  if(!source.boundingSphere)source.computeBoundingSphere();
  view.reach=source.boundingSphere.center.length()+source.boundingSphere.radius;
  // The rows of its simpler shapes are drawn while the whole ones are asked for and sorted.
  view.far=mesh.userData.farShape===false?null:createFarOwner(T,{group,shapes,geometry:source,material:mesh.material,rows:mesh.count,receive:mesh.receiveShadow,tinted:!!mesh.instanceColor,name:mesh.name,owner:mesh,
   shown:from=>view.active&&view.asked>=picture()-1&&mesh.visible&&(from===camera||!!(renderer.cullSelfMask&64))});
  view.select=(frustum,from)=>{
   if(from!==camera){if(!(renderer.cullSelfMask&64))view.active=false;return;} // the mirror looks the same way
   const color=mesh.instanceColor;
   if(mesh.geometry!==source||mesh.instanceMatrix.count!==capacity||!mesh.instanceMatrix.array||color&&(color.itemSize!==3||!color.array)){drop(view);return;}
   aimOnce();view.asked=picture();
   const changed=view.version!==mesh.instanceMatrix.version||view.rows!==mesh.count||color&&view.colors!==color.version;
   if(view.serial===wedge.serial&&!changed&&(!view.far||view.far.ready===view.hadFar)){view.active=!wedge.all;return;}
   if(view.far)view.hadFar=view.far.ready;
   view.serial=wedge.serial;view.geometry.drawRange=source.drawRange;
   if(wedge.all){view.active=false;return;}
   fill(view,mesh,color,changed);view.active=true;
  };
  return view;
 }
 function fill(view,mesh,color,changed){
  const from=mesh.instanceMatrix.array,to=view.instanceMatrix.array,w=mesh.matrixWorld.elements,n=mesh.count,scaleW=mesh.matrixWorld.getMaxScaleOnAxis();
  const still=w[0]===1&&w[5]===1&&w[10]===1&&w[12]===0&&w[14]===0&&w[8]===0&&w[2]===0;
  let tint=null;
  if(color){if(!view.instanceColor){view.instanceColor=new T.InstancedBufferAttribute(new Float32Array(view.instanceMatrix.count*3),3);view.instanceColor.setUsage(T.DynamicDrawUsage);}tint=view.instanceColor.array;}
  if(changed){ // largest row, for the margin and the smallest useful distance
   let top=0;for(let i=0,k=0;i<n;i++,k+=16){const s=Math.max(from[k]*from[k]+from[k+1]*from[k+1]+from[k+2]*from[k+2],from[k+4]*from[k+4]+from[k+5]*from[k+5]+from[k+6]*from[k+6],from[k+8]*from[k+8]+from[k+9]*from[k+9]+from[k+10]*from[k+10]);if(s>top)top=s;}
   view.size=Math.sqrt(top)*scaleW*view.reach;view.radius=Math.sqrt(top)*scaleW*view.source.boundingSphere.radius;view.version=mesh.instanceMatrix.version;view.rows=n;view.colors=color?color.version:-1;
  }
  const {x,z,lx,lz,rx,rz}=wedge,margin=view.size+MOVE+1.5,closest=(view.size+16)**2,farthest=(reachOf(view.size,view.radius,mesh.material)+MOVE)**2;
  const far=view.far&&!!tint===!!mesh.instanceColor?view.far.aim(wedge.focal,view.instanceMatrix.count,MOVE+1.5):null;if(far)view.far.size(view.radius);else view.far?.none();
  let count=0;
  for(let i=0,k=0;i<n;i++,k+=16){
   let px=from[k+12],py=from[k+13],pz=from[k+14];
   if(!still){const a=w[0]*px+w[4]*py+w[8]*pz+w[12];const b=w[1]*px+w[5]*py+w[9]*pz+w[13];pz=w[2]*px+w[6]*py+w[10]*pz+w[14];px=a;py=b;}
   const dx=px-x,dz=pz-z,d=dx*dx+dz*dz;
   if(d>closest&&(dx*lx+dz*lz<-margin||dx*rx+dz*rz<-margin||d>farthest))continue;
   if(from[k]===0&&from[k+1]===0&&from[k+2]===0&&from[k+4]===0&&from[k+5]===0&&from[k+6]===0)continue; // retired row
   let level=null;if(far){const dy=py-wedge.y,q=d+dy*dy;for(let l=0;l<far.length&&q>far[l].beyond;l++)level=far[l];}
   const at=level?level.put++:count++,into=level?level.to:to,o=at*16;for(let j=0;j<16;j++)into[o+j]=from[k+j];
   if(tint){const own=level?level.tint:tint,q=at*3,c=color.array;own[q]=c[i*3];own[q+1]=c[i*3+1];own[q+2]=c[i*3+2];}
  }
  if(far)for(const l of far)l.send();
  view.count=count;state.refills++;state.copied+=count;
  if(count){
   const a=view.instanceMatrix;a.clearUpdateRanges();a.addUpdateRange(0,count*16);a.needsUpdate=true;
   if(tint){const b=view.instanceColor;b.clearUpdateRanges();b.addUpdateRange(0,count*3);b.needsUpdate=true;}
  }
 }
 function cells(mesh){
  const g=mesh.geometry,p=g.attributes.position,index=g.index?.array||null,total=index?index.length:p.count,w=mesh.matrixWorld;
  if(!g.boundingSphere)g.computeBoundingSphere();
  const v=new T.Vector3(),at=i=>v.set(p.getX(i),p.getY(i),p.getZ(i)).applyMatrix4(w),radius=g.boundingSphere.radius*w.getMaxScaleOnAxis(),centre=g.boundingSphere.center.clone().applyMatrix4(w);
  const side=Math.min(24,Math.max(4,Math.ceil(radius*2/36))),span=radius*2/side,x0=centre.x-radius,z0=centre.z-radius,tri=total/3,owner=new Uint16Array(tri),starts=new Uint32Array(side*side+1),boxes=new Map();
  for(let i=0;i<tri;i++){
   const a=index?index[i*3]:i*3,b=index?index[i*3+1]:i*3+1,c=index?index[i*3+2]:i*3+2;
   at(a);const ax=v.x,ay=v.y,az=v.z;at(b);const bx=v.x,by=v.y,bz=v.z;at(c);
   const cx=Math.min(side-1,Math.max(0,Math.floor(((ax+bx+v.x)/3-x0)/span))),cz=Math.min(side-1,Math.max(0,Math.floor(((az+bz+v.z)/3-z0)/span))),id=cz*side+cx;
   owner[i]=id;starts[id+1]++;let q=boxes.get(id);if(!q)boxes.set(id,q=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity]);
   q[0]=Math.min(q[0],ax,bx,v.x);q[1]=Math.min(q[1],ay,by,v.y);q[2]=Math.min(q[2],az,bz,v.z);q[3]=Math.max(q[3],ax,bx,v.x);q[4]=Math.max(q[4],ay,by,v.y);q[5]=Math.max(q[5],az,bz,v.z);
  }
  if(boxes.size<3)return null;
  for(let i=0;i<side*side;i++)starts[i+1]+=starts[i];
  const next=starts.slice(),sorted=p.count>65535?new Uint32Array(total):new Uint16Array(total);
  for(let i=0;i<tri;i++){const o=next[owner[i]]++*3;sorted[o]=index?index[i*3]:i*3;sorted[o+1]=index?index[i*3+1]:i*3+1;sorted[o+2]=index?index[i*3+2]:i*3+2;}
  const list=[...boxes].sort((a,b)=>a[0]-b[0]).map(([id,q])=>{const s=new T.Sphere(new T.Vector3((q[0]+q[3])/2,(q[1]+q[4])/2,(q[2]+q[5])/2));s.radius=Math.hypot(q[3]-q[0],q[4]-q[1],q[5]-q[2])/2+.6;return {start:starts[id]*3,count:(starts[id+1]-starts[id])*3,sphere:s};});
  const attribute=new T.BufferAttribute(sorted,1);attribute.countedInBytes=true;attribute.onUpload(function(){this.array=null;});
  const ranges={starts:new Int32Array(list.length),counts:new Int32Array(list.length),count:0},bytes=sorted.BYTES_PER_ELEMENT,geometry=shareGeometry(g,attribute);
  const view={active:true,count:0,geometry,ranges,mesh,source:g,kind:'cells',version:p.version,indexArray:g.index?.array,indexVersion:g.index?.version,matrix:w.elements.slice(),
   dispose(){geometry.attributes={};geometry.dispose();}};
  view.select=frustum=>{
   const e=mesh.matrixWorld.elements;
   if(mesh.geometry!==g||g.attributes.position!==p||p.version!==view.version||g.index?.array!==view.indexArray||g.index?.version!==view.indexVersion||g.drawRange.start!==0||g.drawRange.count<total||view.matrix.some((x,i)=>x!==e[i])){drop(view);return;}
   let n=0,end=-1;
   for(const c of list){if(!frustum.intersectsSphere(c.sphere))continue;if(end===c.start)ranges.counts[n-1]+=c.count;else{ranges.starts[n]=c.start*bytes;ranges.counts[n++]=c.count;}end=c.start+c.count;}
   ranges.count=view.count=n;
  };
  return view;
 }
 // One heavy stone or house that stands alone: the whole shape near, a simpler one far away.
 const CROWN=FAR.crown,KIND={cells:'meshes',instances:'instanced',single:'single'},eye=new T.Vector3(),ball=new T.Sphere();
 function single(mesh){
  const g=mesh.geometry,r=shapes.of(g,mesh.material,1);if(!r)return null;if(!g.boundingSphere)g.computeBoundingSphere();
  const version=g.attributes.position.version,view={active:false,count:1,geometry:g,ranges:null,mesh,source:g,kind:'single',level:-1,dispose(){}};
  view.select=(frustum,from)=>{
   if(mesh.geometry!==g||g.attributes.position.version!==version||r.ready&&!r.levels.length){drop(view);return;}
   const mirror=from!==camera&&!!(renderer.cullSelfMask&64);if(!r.ready||from!==camera&&!mirror){view.active=false;view.level=-1;return;}
   ball.copy(g.boundingSphere).applyMatrix4(mesh.matrixWorld);if(r.leaf&&ball.radius>CROWN){drop(view);return;}
   if(!mirror){
    const away=Math.max(0,eye.setFromMatrixPosition(camera.matrixWorld).distanceTo(ball.center)-ball.radius*.5),lens=focal();let level=-1;
    // A little play, so that a shape does not change back and forth while somebody stands at its limit.
    for(let l=0;l<r.levels.length&&away>goodFrom(ball.radius,r.levels[l],lens)*(l<=view.level?.93:1);l++)level=l;
    view.level=level;view.active=level>=0;if(view.active)view.geometry=r.levels[level].geometry;
   }
   if(view.active)view.count=frustum.intersectsSphere(ball)?1:0;
  };
  return view;
 }
 function drop(view){view.active=false;views.delete(view);if(view.mesh.renderView===view)view.mesh.renderView=null;state[KIND[view.kind]]--;view.dispose();}
 function adopt(mesh,view){if(!view)return false;mesh.renderView=view;views.add(view);state[KIND[view.kind]]++;return true;}
 return {
  state,drop,wedge,aimOnce,
  considerInstances(mesh){
   const g=mesh.geometry,a=mesh.instanceMatrix,heavy=!!shapes&&!!a?.array&&mesh.userData.farShape!==false&&(g.index?g.index.count:g.attributes.position.count)/3>=3000&&!!shapes.of(g,mesh.material,a.count);if(mesh.renderView||!a?.array||a.count<6&&!heavy||Object.keys(g.morphAttributes).length||g.isInstancedBufferGeometry)return false;
   if((g.index?g.index.count:g.attributes.position.count)/3*a.count<12000&&!heavy||mesh.instanceColor&&mesh.instanceColor.itemSize!==3)return false;
   for(const k in g.attributes){const q=g.attributes[k];if(q.isInstancedBufferAttribute||q.data?.isInstancedInterleavedBuffer)return false;}
   return adopt(mesh,instances(mesh));
  },
  considerCells(mesh){
   const g=mesh.geometry,p=g.attributes.position;if(mesh.renderView||!p?.array||g.index&&!g.index.array||g.groups.length||g.isInstancedBufferGeometry||p.usage!==T.StaticDrawUsage||Array.isArray(mesh.material)||mesh.material.transparent||Object.keys(g.morphAttributes).length||g.drawRange.start!==0||g.drawRange.count!==Infinity)return false;
   const total=g.index?g.index.count:p.count;if(total%3||total/3<15000)return false;
   if(!g.boundingSphere)g.computeBoundingSphere();if(!(g.boundingSphere.radius*mesh.matrixWorld.getMaxScaleOnAxis()>60))return false;
   return adopt(mesh,cells(mesh));
  },
  considerSingle(mesh){
   const g=mesh.geometry,m=mesh.material;if(!shapes||mesh.renderView||mesh.userData.farShape===false||Array.isArray(m)||m.transparent||m.transmission>0||!g.attributes.position?.array||(g.index?g.index.count:g.attributes.position.count)/3<1200)return false;
   return adopt(mesh,single(mesh));
  },
  clear(){for(const v of [...views])drop(v);},
 };
}
