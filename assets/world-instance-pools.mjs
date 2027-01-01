// One draw for every patch of the same plant.
//
// Trees, stumps, succulents and flowers are planted in ground cells, and every cell
// is an InstancedMesh of its own: seventy draws for one kind of succulent. Cells that
// share a geometry and a material are drawn here together, by one mesh whose rows are
// refilled from the cells that are shown and can be in the picture.
//
// The cells stay in the scene as the owners of picking, collision, distance tiers and
// shadows. Their visibility, row count and row versions are read again before every
// picture, so a tier that swaps a tree for its card does so in the same frame.
// Rows far away are drawn with a simpler shape (far-shapes.mjs).
import {createFarOwner} from './far-shapes.mjs?v=1';
export function createWorldInstancePools({THREE:T,group,camera,renderer,views,farthest:reachOf,hidden,release,shapes=null,focal=()=>800}){
 const MAX_TRIANGLES=7000,MAX_ROWS=6000,pools=new Map(),state={pools:0,members:0,refills:0,rows:0};
 const plainCompile=T.Material.prototype.onBeforeCompile,stock=T.Object3D.prototype,wedge=views.wedge;
 const hooks=['onBeforeRender','onAfterRender'];
 // The renderer notes, once it has made the program, that a material's own text leaves the corners alone. Where it does not, its maker
 // may say that it reads the place of a row only as modelMatrix * instanceMatrix, or for the beat of the wind (userData.rowsAnywhere).
 const plainCorners=m=>m.userData.rowsAnywhere===true||renderer.properties?.get(m)?.vertexAsMade===true;
 const identity=e=>e[0]===1&&e[5]===1&&e[10]===1&&e[1]===0&&e[2]===0&&e[4]===0&&e[6]===0&&e[8]===0&&e[9]===0&&e[12]===0&&e[13]===0&&e[14]===0;
 // Rows take over the cell's own transform, which is only exact without a skewing scale.
 function evenScale(e){
  const a=e[0]*e[0]+e[1]*e[1]+e[2]*e[2],b=e[4]*e[4]+e[5]*e[5]+e[6]*e[6],c=e[8]*e[8]+e[9]*e[9]+e[10]*e[10],n=a*1e-3;
  return a>0&&Math.abs(a-b)<n&&Math.abs(a-c)<n&&Math.abs(e[0]*e[4]+e[1]*e[5]+e[2]*e[6])<n&&Math.abs(e[0]*e[8]+e[1]*e[9]+e[2]*e[10])<n&&Math.abs(e[4]*e[8]+e[5]*e[9]+e[6]*e[10])<n;
 }
 const LATER=Symbol('not drawn yet');
 function keyOf(o){
  const g=o.geometry,m=o.material,a=o.instanceMatrix;
  if(o.constructor!==T.InstancedMesh||!m||Array.isArray(m)||m.transparent||!m.depthWrite||!m.depthTest||m.transmission>0||o.layers.mask!==1||o.children.length||o.morphTexture||o.userData.fineGroundCover)return null;
  if(!a?.array||a.count>MAX_ROWS||a.isInterleavedBufferAttribute||o.instanceColor&&(o.instanceColor.itemSize!==3||!o.instanceColor.array))return null;
  if(g.isInstancedBufferGeometry||Object.keys(g.morphAttributes).length||g.groups.length&&g.groups.length>1||!g.attributes.position)return null;
  if((g.index?g.index.count:g.attributes.position.count)/3>MAX_TRIANGLES)return null;
  for(const k of hooks)if(o[k]!==stock[k])return null;
  for(let p=o;p;p=p.parent)if(p.renderOrder!==0||p.isLOD)return null;
  const e=o.matrixWorld.elements;if(o.matrixWorld.determinant()<=0||!identity(e)&&(!m.isMeshStandardMaterial||!evenScale(e)))return null;
  if(!identity(e)&&m.onBeforeCompile!==plainCompile&&!plainCorners(m))return renderer.properties?.get(m)?.vertexAsMade===undefined?LATER:null;
  return g.uuid+'|'+m.uuid+'|'+o.receiveShadow+'|'+!!o.instanceColor;
 }
 const shownNow=o=>{if(o.layers.mask!==1)return false;for(let p=o;p;p=p.parent)if(!p.visible)return false;return true;};
 function measure(e){
  const m=e.mesh,a=m.instanceMatrix.array,g=m.geometry;let top=0;if(!g.boundingSphere)g.computeBoundingSphere();
  for(let i=0,k=0;i<m.count;i++,k+=16)top=Math.max(top,a[k]*a[k]+a[k+1]*a[k+1]+a[k+2]*a[k+2],a[k+4]*a[k+4]+a[k+5]*a[k+5]+a[k+6]*a[k+6],a[k+8]*a[k+8]+a[k+9]*a[k+9]+a[k+10]*a[k+10]);
  const scale=Math.sqrt(top)*m.matrixWorld.getMaxScaleOnAxis();e.radius=scale*g.boundingSphere.radius;e.size=scale*g.boundingSphere.center.length()+e.radius;
 }
 function allocate(pool){
  let rows=0;for(const e of pool.members.values())rows+=e.mesh.instanceMatrix.count;
  if(rows<=pool.capacity)return;
  pool.capacity=Math.ceil(rows*1.25)+8;const mesh=pool.mesh;
  mesh.dispose();// frees the old instance buffers only
  mesh.instanceMatrix=new T.InstancedBufferAttribute(new Float32Array(pool.capacity*16),16);mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  if(pool.color){mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(pool.capacity*3),3);mesh.instanceColor.setUsage(T.DynamicDrawUsage);}
  pool.serial=-1;
 }
 function open(pool,first){
  const mesh=pool.mesh=new T.InstancedMesh(first.geometry,first.material,0);
  mesh.name='Shared patches | '+(first.name||first.material.name||'instances');mesh.frustumCulled=false;mesh.castShadow=false;mesh.receiveShadow=first.receiveShadow;
  mesh.matrixAutoUpdate=false;mesh.raycast=()=>{};mesh.userData.collisionIgnore=true;mesh.boundingSphere=new T.Sphere(new T.Vector3(),1);mesh.count=0;
  mesh.renderView={active:false,count:0,select:(frustum,from)=>select(pool,from)};
  group.add(mesh);state.pools++;let rows=0;for(const e of pool.members.values())rows+=e.mesh.instanceMatrix.count;
  pool.far=first.userData.farShape===false?null:createFarOwner(T,{group,shapes,geometry:first.geometry,material:first.material,rows,receive:first.receiveShadow,tinted:pool.color,name:first.name});pool.hadFar=false;
 }
 function close(pool){pool.far?.end();pool.far=null;pool.mesh.removeFromParent();pool.mesh.dispose();pool.mesh=null;pool.capacity=0;state.pools--;}
 function select(pool,from){
  let changed=false;
  if(from!==camera){
   if(renderer.cullSelfMask&64)return; // the mirror looks the same way
   for(const e of pool.members.values())e.shown=shownNow(e.mesh);
   fill(pool,true,false);pool.serial=-1;return;
  }
  views.aimOnce();
  for(const e of pool.members.values()){
   const m=e.mesh;if(!m.visible&&!e.shown)continue;
   const shown=shownNow(m);if(shown!==e.shown){e.shown=shown;changed=true;}
   if(!shown)continue;
   const c=m.instanceColor;
   if(e.rows!==m.count||e.version!==m.instanceMatrix.version||e.world!==m.worldVersion||c&&e.colors!==c.version){
    if(e.version!==m.instanceMatrix.version)e.churn++;
    e.rows=m.count;e.version=m.instanceMatrix.version;e.world=m.worldVersion;e.colors=c?c.version:-1;measure(e);changed=true;
   }
  }
  if(pool.far&&pool.hadFar!==pool.far.ready){pool.hadFar=pool.far.ready;changed=true;}
  if(changed||pool.serial!==wedge.serial){pool.serial=wedge.serial;fill(pool,wedge.all);}
 }
 function fill(pool,all,simpler=true){
  const mesh=pool.mesh,near=mesh.instanceMatrix.array,tint=pool.color?mesh.instanceColor.array:null,{x,y,z,lx,lz,rx,rz}=wedge;
  const far=simpler&&pool.far?.ready?pool.far.aim(focal(),pool.capacity,4.5):null;let count=0;if(!far)pool.far?.none();
  for(const e of pool.members.values()){
   if(!e.shown||!e.record.pooled)continue;
   const m=e.mesh,from=m.instanceMatrix.array,w=m.matrixWorld.elements,still=identity(w),n=m.count,color=tint?m.instanceColor.array:null;
   if(far)pool.far.size(e.radius);
   const margin=e.size+4.5,closest=(e.size+16)**2,farthest=(reachOf(e.size,e.radius,e.material)+3)**2;
   for(let i=0,k=0;i<n;i++,k+=16){
    let px=from[k+12],py=from[k+13],pz=from[k+14];
    if(!still){const a=w[0]*px+w[4]*py+w[8]*pz+w[12],b=w[1]*px+w[5]*py+w[9]*pz+w[13];pz=w[2]*px+w[6]*py+w[10]*pz+w[14];px=a;py=b;}
    const dx=px-x,dz=pz-z,d=dx*dx+dz*dz;if(!all){if(d>closest&&(dx*lx+dz*lz<-margin||dx*rx+dz*rz<-margin||d>farthest))continue;}
    if(from[k]===0&&from[k+1]===0&&from[k+2]===0&&from[k+4]===0&&from[k+5]===0&&from[k+6]===0)continue; // retired row
    let level=null;if(far){const dy=py-y,q=d+dy*dy;for(let l=0;l<far.length&&q>far[l].beyond;l++)level=far[l];}
    if(!level&&count>=pool.capacity)break;
    const to=level?level.to:near,o=(level?level.put:count)*16;
    if(still)for(let j=0;j<16;j++)to[o+j]=from[k+j];
    else{
     for(let c=0;c<12;c+=4){const a=from[k+c],b=from[k+c+1],q=from[k+c+2];to[o+c]=w[0]*a+w[4]*b+w[8]*q;to[o+c+1]=w[1]*a+w[5]*b+w[9]*q;to[o+c+2]=w[2]*a+w[6]*b+w[10]*q;to[o+c+3]=0;}
     to[o+12]=px;to[o+13]=py;to[o+14]=pz;to[o+15]=1;
    }
    if(tint){const own=level?level.tint:tint,q=(level?level.put:count)*3;own[q]=color[i*3];own[q+1]=color[i*3+1];own[q+2]=color[i*3+2];}
    if(level)level.put++;else count++;
   }
  }
  mesh.count=count;state.refills++;if(far)for(const l of far)l.send();
  if(count){
   const a=mesh.instanceMatrix;a.clearUpdateRanges();a.addUpdateRange(0,count*16);a.needsUpdate=true;
   if(tint){const b=mesh.instanceColor;b.clearUpdateRanges();b.addUpdateRange(0,count*3);b.needsUpdate=true;}
  }
 }
 // A cell joins its kind; the kind is drawn together from the second cell on. False: ask again, its program is not made yet.
 function consider(o,record){
  const key=keyOf(o);if(!key||key===LATER)return key!==LATER;
  let pool=pools.get(key);if(!pool)pools.set(key,pool={key,mesh:null,members:new Map(),capacity:0,serial:-1,color:!!o.instanceColor,dirty:false,far:null,hadFar:false});
  pool.members.set(o,{mesh:o,record,geometry:o.geometry,material:o.material,parent:o.parent,shown:false,rows:-1,version:-1,colors:-1,world:-1,moved:o.worldVersion,size:1,radius:1,churn:0});
  record.pool=pool;pool.dirty=true;return true;
 }
 // Called once per walk over the scene, when every cell has been seen.
 function settle(){
  for(const pool of pools.values()){
   for(const e of pool.members.values()){if(e.churn>40){e.record.unpooled=true;eject(e.mesh);}else e.churn>>=1;}
   if(!pool.dirty)continue;pool.dirty=false;
   if(pool.members.size<2){if(pool.mesh){for(const e of pool.members.values())leave(e);close(pool);}if(!pool.members.size)pools.delete(pool.key);continue;}
   if(!pool.mesh)open(pool,pool.members.keys().next().value);
   allocate(pool);for(const e of pool.members.values())if(!e.record.pooled){e.record.pooled=true;state.members++;hidden(e.mesh);}pool.serial=-1;
  }
 }
 function eject(o){
  const r=o.renderRecord,pool=r?.pool;if(!pool)return;
  leave(pool.members.get(o));pool.members.delete(o);pool.dirty=true;pool.serial=-1;r.pool=null;r.pooledAs=null;
 }
 function leave(e){if(!e.record.pooled)return;e.record.pooled=false;state.members--;release(e.mesh);}
 function check(){
  for(const pool of pools.values())for(const e of pool.members.values()){
   const m=e.mesh;
   if(m.geometry!==e.geometry||m.material!==e.material||m.parent!==e.parent||pool.color!==!!m.instanceColor||!m.instanceMatrix.array||m.material.transparent||pool.mesh&&m.receiveShadow!==pool.mesh.receiveShadow||e.moved!==m.worldVersion&&keyOf(m)!==pool.key)eject(m);
   else e.moved=m.worldVersion;
  }
 }
 function clear(){for(const pool of [...pools.values()]){for(const e of [...pool.members.values()])eject(e.mesh);if(pool.mesh)close(pool);}pools.clear();}
 return {state,consider,settle,check,eject,clear,pools};
}
