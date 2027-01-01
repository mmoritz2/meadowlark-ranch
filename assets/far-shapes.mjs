// The same plant or stone with fewer triangles, for when it is far away.
//
// A scanned periwinkle has 2,580 triangles. Forty metres off it is eight pixels wide, and there were hundreds of them
// in a picture. Every shape of more than a few hundred triangles gets one or two simpler ones here:
//
//  Leaves  (materials with holes) lose most of their cards. The ones that stay are picked by chance, always the same
//          ones, and grow until they cover what all of them covered. Not for the crowns of trees (FAR.crown metres and
//          more): one would see them get lighter, and trees have far pictures of their own (tree-impostors.js).
//  Solids  are woven coarser: corners that lie in the same little cube become one. Only the list of corners is new, the
//          corners themselves are the ones of the whole shape, so it costs hardly any memory.
//
// Nobody can see the difference, because a simpler shape is taken only where one of its triangles is a few pixels large
// (reachOf). Shapes are made in small steps between the pictures, the ones that save most first.
import {numbersOf} from './folded-shapes.mjs?v=phone-peak-1';
export const FAR=Object.freeze({least:600,smallest:140,steps:[6,36],pixels:4,fills:.6,card:6,cube:3.5,slice:1500,grow:5,crown:2.6});
/** From so far away on (in metres) a simpler shape is good enough for something of this radius. focal: pixels of one metre at
    one metre. Its triangles, its grown leaves and the little cubes its corners fell into are then only a few pixels large. */
export const reachOf=(radius,level,focal)=>radius*focal*level.reach;
const reach=(triangles,radius,card,cube)=>Math.max(2*Math.sqrt(FAR.fills/(FAR.pixels*triangles)),card/(radius*FAR.card),cube/(radius*FAR.cube));
/** How many triangles the simpler shapes should have. */
export function wanted(triangles){
 const out=[];let last=triangles;if(triangles<FAR.least)return out;
 for(const by of FAR.steps){const n=Math.max(FAR.smallest,Math.round(triangles/by));if(n<last/2.2){out.push(n);last=n;}}
 return out;
}
const count=g=>(g.index?g.index.count:g.attributes.position.count)/3;
// All corners as plain numbers; the list of triangles as well.
function points(g){
 const p=g.attributes.position,n=p.count,out=new Float32Array(n*3);
 if(p.isInterleavedBufferAttribute||p.normalized||!(numbersOf(p) instanceof Float32Array))for(let i=0;i<n;i++){out[i*3]=p.getX(i);out[i*3+1]=p.getY(i);out[i*3+2]=p.getZ(i);}
 else{const list=numbersOf(p),s=p.itemSize;for(let i=0;i<n;i++){out[i*3]=list[i*s];out[i*3+1]=list[i*s+1];out[i*3+2]=list[i*s+2];}}
 return out;
}
function corners(g){if(g.index)return numbersOf(g.index).slice();const n=g.attributes.position.count,out=new Uint32Array(n);for(let i=0;i<n;i++)out[i]=i;return out;}
const chance=i=>{let h=Math.imul(i+1,2654435761);h^=h>>>15;h=Math.imul(h,2246822519);return ((h^(h>>>13))>>>0)/4294967296;};
const area=(P,a,b,c)=>{a*=3;b*=3;c*=3;const ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[c]-P[a],vy=P[c+1]-P[a+1],vz=P[c+2]-P[a+2];return Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx)/2;};

/** A list of triangles woven coarser, to about `want` of them: {list, cube}. P: corners, I: triangles. */
export function*weave(P,I,want){
 const tri=I.length/3;let whole=0,x0=Infinity,y0=Infinity,z0=Infinity;
 for(let t=0;t<tri;t++){whole+=area(P,I[t*3],I[t*3+1],I[t*3+2]);for(let k=0;k<3;k++){const a=I[t*3+k]*3;if(P[a]<x0)x0=P[a];if(P[a+1]<y0)y0=P[a+1];if(P[a+2]<z0)z0=P[a+2];}if(t%FAR.slice===FAR.slice-1)yield;}
 if(!(whole>0))return null;
 let cube=Math.sqrt(2*whole/want),best=null,size=0;const owner=new Int32Array(P.length/3);
 for(let round=0;round<4;round++){
  const cells=new Map(),sums=[];owner.fill(-1);
  for(let i=0;i<I.length;i++){
   const v=I[i];if(owner[v]>=0)continue;const a=v*3,key=(Math.floor((P[a]-x0)/cube)*4096+Math.floor((P[a+1]-y0)/cube))*4096+Math.floor((P[a+2]-z0)/cube);
   let c=cells.get(key);if(c===undefined){c=sums.length;cells.set(key,c);sums.push([0,0,0,0,-1,Infinity]);}
   owner[v]=c;const s=sums[c];s[0]+=P[a];s[1]+=P[a+1];s[2]+=P[a+2];s[3]++;if(i%(FAR.slice*3)===0)yield;
  }
  // The corner nearest to the middle of a cube speaks for all of them.
  for(let v=0;v<owner.length;v++){const c=owner[v];if(c<0)continue;const s=sums[c],a=v*3,d=(P[a]-s[0]/s[3])**2+(P[a+1]-s[1]/s[3])**2+(P[a+2]-s[2]/s[3])**2;if(d<s[5]){s[5]=d;s[4]=v;}if(v%(FAR.slice*4)===0)yield;}
  const out=[];for(let t=0;t<tri;t++){const a=owner[I[t*3]],b=owner[I[t*3+1]],c=owner[I[t*3+2]];if(a!==b&&b!==c&&a!==c)out.push(sums[a][4],sums[b][4],sums[c][4]);if(t%(FAR.slice*2)===0)yield;}
  const n=out.length/3;if(n&&(!best||Math.abs(n-want)<Math.abs(best.length/3-want))){best=out;size=cube;}
  if(n>want*.7&&n<want*1.35)break;
  cube*=Math.min(2.2,Math.max(.45,Math.sqrt(Math.max(1,n)/want)));
 }
 return best&&{list:best,cube:size};
}
/** Fewer and larger cards: the same crown from afar. Gives a geometry of its own, or null when there is nothing to thin out. */
export function*thin(T,g,want){
 const P=points(g),I=corners(g),tri=I.length/3,n=P.length/3,root=new Int32Array(n);for(let i=0;i<n;i++)root[i]=i;yield;
 const top=i=>{while(root[i]!==i){root[i]=root[root[i]];i=root[i];}return i;},join=(a,b)=>{a=top(a);b=top(b);if(a!==b)root[Math.max(a,b)]=Math.min(a,b);};
 // Cards that share a place belong together, also where a seam has split the corners.
 const at=new Map();for(let i=0;i<n;i++){const key=(Math.round(P[i*3]*2000)*73856093^Math.round(P[i*3+1]*2000)*19349663^Math.round(P[i*3+2]*2000)*83492791)|0,o=at.get(key);if(o===undefined)at.set(key,i);else if(Math.abs(P[o*3]-P[i*3])+Math.abs(P[o*3+1]-P[i*3+1])+Math.abs(P[o*3+2]-P[i*3+2])<.002)join(o,i);if(i%FAR.slice===0)yield;}
 for(let t=0;t<tri;t++){join(I[t*3],I[t*3+1]);join(I[t*3],I[t*3+2]);if(t%FAR.slice===0)yield;}
 const cards=new Map();let whole=0;const mid=[0,0,0];
 for(let t=0;t<tri;t++){
  const a=I[t*3],b=I[t*3+1],c=I[t*3+2],r=top(a),s=area(P,a,b,c);let q=cards.get(r);if(!q)cards.set(r,q={id:r,tris:[],area:0,x:0,y:0,z:0});
  q.tris.push(t);q.area+=s;whole+=s;for(const v of [a,b,c]){q.x+=P[v*3]*s/3;q.y+=P[v*3+1]*s/3;q.z+=P[v*3+2]*s/3;}if(t%FAR.slice===0)yield;
 }
 const list=[...cards.values()].filter(q=>q.area>0);if(list.length<4)return null;
 for(const q of list){mid[0]+=q.x/whole;mid[1]+=q.y/whole;mid[2]+=q.z/whole;q.x/=q.area;q.y/=q.area;q.z/=q.area;}
 // Stems and anything else that is large by itself stay, woven coarser; of the cards a few stay.
 const big=list.filter(q=>q.tris.length>want*.4),small=list.filter(q=>q.tris.length<=want*.4).sort((a,b)=>chance(a.id)-chance(b.id)||a.id-b.id);
 if(small.length<4)return null;yield;
 let bigTris=0,smallArea=0;for(const q of big)bigTris+=q.tris.length;for(const q of small)smallArea+=q.area;
 const room=big.length?want*.65:want,keep=[];let tris=0,had=0;for(const q of small){if(tris>=room)break;keep.push(q);tris+=q.tris.length;had+=q.area;}
 if(!(had>0))return null;
 const grow=Math.min(FAR.grow,Math.max(1,Math.sqrt(smallArea/had)*.94)),from=[],to=[],moved=[],take=new Map();
 const corner=(v,card,k,q)=>{const key=v;let o=take.get(key);if(o===undefined){o=from.length;take.set(key,o);from.push(v);if(q)moved.push(k*q.x+(1-k)*mid[0]+(P[v*3]-q.x)*grow,k*q.y+(1-k)*mid[1]+(P[v*3+1]-q.y)*grow,k*q.z+(1-k)*mid[2]+(P[v*3+2]-q.z)*grow);else moved.push(P[v*3],P[v*3+1],P[v*3+2]);}to.push(o);};
 let wide=0;for(const q of list)wide=Math.max(wide,Math.hypot(q.x-mid[0],q.y-mid[1],q.z-mid[2]));
 for(const q of keep){
  // A larger card at the rim moves inwards, so the crown does not grow with its leaves.
  const half=Math.sqrt(q.area)*.5,k=wide>0?Math.max(.55,1-(grow-1)*half/wide):1;
  for(const t of q.tris)for(let c=0;c<3;c++)corner(I[t*3+c],q,k,q);
 }
 yield;let cube=0;
 if(big.length){const all=new Uint32Array(bigTris*3);let o=0;for(const q of big)for(const t of q.tris){all[o++]=I[t*3];all[o++]=I[t*3+1];all[o++]=I[t*3+2];}const woven=yield*weave(P,all,want*.35);if(woven){for(const v of woven.list)corner(v,null,1,null);cube=woven.cube;}}
 const out=new T.BufferGeometry();
 for(const name in g.attributes){
  const a=g.attributes[name];if(name==='position'){out.setAttribute('position',new T.BufferAttribute(new Float32Array(moved),3));continue;}
  const inter=a.isInterleavedBufferAttribute,src=inter?a.data.array:numbersOf(a),step=inter?a.data.stride:a.itemSize,off=inter?a.offset:0,size=a.itemSize,array=new src.constructor(from.length*size);
  for(let i=0;i<from.length;i++)for(let k=0;k<size;k++)array[i*size+k]=src[from[i]*step+off+k];
  const made=new T.BufferAttribute(array,size,a.normalized);if(a.gpuType!==undefined)made.gpuType=a.gpuType;out.setAttribute(name,made);yield;
 }
 out.setIndex(new T.BufferAttribute(from.length>65535?new Uint32Array(to):new Uint16Array(to),1));
 out.userData={card:grow*Math.sqrt(had/keep.length),cube};return out;
}
/** A solid shape woven coarser; it shares every corner with the whole one. */
export function*coarser(T,g,want){
 const P=points(g),I=corners(g);yield;const woven=yield*weave(P,I,want);if(!woven||woven.list.length>I.length/1.8)return null;const list=woven.list;
 const out=new T.BufferGeometry();out.attributes=g.attributes;out.setIndex(new T.BufferAttribute(g.attributes.position.count>65535?new Uint32Array(list):new Uint16Array(list),1));out.userData={card:0,cube:woven.cube};return out;
}
/** The rows that are drawn with one simpler shape. The owner of the whole shape writes them while it sorts its own rows
    (to, tint, put) and says in every picture whether they count (shown). */
function farRows(T,group,{name,level,material,receive,tinted,shown,owner}){
 const mesh=new T.InstancedMesh(level.geometry,material,0);mesh.name='Far shapes | '+name;mesh.frustumCulled=mesh.castShadow=mesh.matrixAutoUpdate=false;mesh.receiveShadow=receive;mesh.raycast=()=>{};mesh.userData.collisionIgnore=true;mesh.boundingSphere=new T.Sphere(new T.Vector3(),1);
 const view={isInstancedMesh:true,active:true,count:0,geometry:level.geometry,instanceMatrix:null,instanceColor:null,ranges:null,select:(frustum,from)=>{view.count=me.rows&&shown(from)?me.rows:0;}};
 const me={mesh,view,triangles:level.triangles,level,rows:0,put:0,beyond:0,far:0,move:0,to:null,tint:null,capacity:0,
  room(n){if(n<=me.capacity)return;me.capacity=Math.ceil(n*1.2)+4;
   view.instanceMatrix=new T.InstancedBufferAttribute(me.to=new Float32Array(me.capacity*16),16);view.instanceMatrix.setUsage(T.DynamicDrawUsage);
   if(tinted){mesh.instanceColor=view.instanceColor=new T.InstancedBufferAttribute(me.tint=new Float32Array(me.capacity*3),3);view.instanceColor.setUsage(T.DynamicDrawUsage);}},
  // The rows of a single patch are told from where that patch stands; those of a pool from the middle of the world.
  send(){me.rows=me.put;if(!me.rows)return;if(owner&&!mesh.matrix.equals(owner.matrixWorld)){mesh.matrix.copy(owner.matrixWorld);mesh.matrixWorldNeedsUpdate=true;}for(const [a,size] of [[view.instanceMatrix,16],[view.instanceColor,3]])if(a){a.clearUpdateRanges();a.addUpdateRange(0,me.rows*size);a.needsUpdate=true;}},
  end(){mesh.removeFromParent();mesh.renderView=null;mesh.dispose();me.rows=0;view.instanceMatrix=view.instanceColor=null;}};
 mesh.renderView=view;group.add(mesh);return me;
}
/** What an owner of rows holds: once its simpler shapes are made, `aim` opens them and says from where on each one is good enough. */
export function createFarOwner(T,{group,shapes,geometry,material,rows,receive=true,tinted=false,name='',shown=()=>true,owner=null}){
 const r=shapes?.of(geometry,material,rows);if(!r)return null;let levels=null;
 return {get ready(){return r.ready;},get levels(){return levels;},
  /** Called before a sorting. move: metres the camera may come nearer before the next one. */
  aim(focal,capacity,move){
   if(!r.ready||!r.levels.length)return null;levels||=r.levels.map(level=>farRows(T,group,{name:name||material.name||'instances',level,material,receive,tinted,shown,owner}));
   for(const l of levels){l.put=0;l.far=reachOf(1,l.level,focal);l.move=move;l.room(capacity);}return levels;
  },
  /** The next rows are so large. */
  size(radius){const keep=r.leaf&&radius>FAR.crown;for(const l of levels)l.beyond=keep?Infinity:(l.far*radius+l.move)**2;},
  none(){if(levels)for(const l of levels)l.rows=l.put=0;},end(){if(levels)for(const l of levels)l.end();levels=null;}};
}
export function createFarShapes({THREE:T}){
 const known=new WeakMap(),state={made:0,asked:0,waiting:0,triangles:0,lens:1};let queue=[],job=null;
 const fits=g=>{const p=g?.attributes?.position;if(!p||g.isInstancedBufferGeometry||g.groups.length>1||Object.keys(g.morphAttributes).length||g.drawRange.start!==0||g.drawRange.count!==Infinity)return false;for(const k in g.attributes)if(g.attributes[k].isInstancedBufferAttribute||g.attributes[k].data?.isInstancedInterleavedBuffer)return false;const n=count(g);return n>=FAR.least&&n%1===0;};
 function*make(r){
  for(const want of r.want){
   const g=r.leaf?yield*thin(T,r.source,want):yield*coarser(T,r.source,want);if(!g)break;
   if(!r.source.boundingSphere)r.source.computeBoundingSphere();g.boundingSphere=r.source.boundingSphere.clone();g.boundingBox=r.source.boundingBox;g.name='far';
   const n=g.index.count/3;if(n>=(r.levels.at(-1)?.triangles??r.triangles)/1.8){g.attributes={};break;}r.levels.push({geometry:g,triangles:n,reach:reach(n,g.boundingSphere.radius,g.userData.card,g.userData.cube)});state.made++;state.triangles+=n;yield;
  }
 }
 return {state,
  /** The simpler shapes of this one: {levels:[{geometry,triangles}],ready}. Null when it is simple enough as it is. rows: how often it stands in the world. */
  of(g,material,rows=1){
   let r=known.get(g);if(r===undefined){r=null;
    if(fits(g)){const n=count(g),want=wanted(n);if(want.length){r={source:g,leaf:!!(material.alphaTest>0||material.alphaMap||material.alphaHash),triangles:n,want,levels:[],ready:false,worth:0,version:g.attributes.position.version};queue.push(r);state.asked++;}}
    known.set(g,r);}
   if(r&&!r.ready)r.worth+=r.triangles*rows;return r;
  },
  /** Makes shapes for so many milliseconds. True when nothing is left to do. */
  work(milliseconds,now=()=>performance.now()){
   const end=now()+milliseconds;
   do{
    if(!job){if(!queue.length){state.waiting=0;return true;}let i=0;for(let k=1;k<queue.length;k++)if(queue[k].worth>queue[i].worth)i=k;const r=queue.splice(i,1)[0];job={r,run:make(r)};}
    let step;try{step=job.run.next();}catch(error){job.r.levels.length=0;step={done:true};console.warn('A far shape stays as it is',error);}
    if(step.done){job.r.ready=true;job=null;}
   }while(now()<end);
   state.waiting=queue.length+(job?1:0);return false;
  }};
}
