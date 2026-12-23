/* The valley's trees and stones. The ranch's own photographed trees stand here too: a
   flat eight-sided view of each far one, and the real model for the few that are near.
   Both places share one budget: home chooses first, the valley spends what is left. */
import {along} from './land.mjs?v=larkgate-1';
import {copyMaterial} from './ground.mjs?v=larkgate-1';
import {veil} from './opening.mjs?v=larkgate-1';
export const KINDS=Object.freeze(['mature-pine','pine-0','pine-1','pine-2','canopy-broadleaf','upright-broadleaf','mature-leaf-broadleaf']);
// Whole crowns seen from afar hide much of their light from each other. This goes into the picture's own
// colour: a tree's own tint is read as leaf pigment, and a grey one would paint the needles grey.
const VIEW=Object.freeze([[.55,.66,.58],[.62,.73,.66],[.62,.73,.66],[.62,.73,.66],[.92,.92,.92],[.92,.92,.92],[.92,.92,.92]]);
/* Round its leaves the picture of a tree is black. From afar a point of the screen takes in leaf and
   gap together, and every tuft would wear a dark outline: the black is taken out again here. */
function clearEdges(sh){sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
 #ifdef USE_FOG
  diffuseColor.rgb/=mix(1.0,clamp(diffuseColor.a*1.12,.36,1.0),smoothstep(36.0,120.0,vFogDepth));
 #endif`);}
/* The scanned stones were made to be knee high. At eight metres their picture is coarse, so
   near the eye the ranch's rock photograph is laid over it from three sides, twice as fine again. */
function closeStone(base,rock,shown){
 const m=copyMaterial(base),made=base.onBeforeCompile,key=base.customProgramCacheKey;m.name=base.name+' | close';
 m.onBeforeCompile=(sh,renderer)=>{
  made?.call(base,sh,renderer);veil(sh,shown);if(!rock.map||!rock.relief)return;sh.uniforms.closeRock=rock.map;sh.uniforms.closeRelief=rock.relief;
  sh.vertexShader='varying vec3 vStoneAt;varying vec3 vStoneFace;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vStoneAt=(modelMatrix*instanceMatrix*vec4(transformed,1.0)).xyz;vStoneFace=mat3(instanceMatrix)*objectNormal;');
  sh.fragmentShader='uniform sampler2D closeRock;uniform sampler2D closeRelief;vec3 stoneLean=vec3(0.0);varying vec3 vStoneAt;varying vec3 vStoneFace;float stoneGrain=1.0;\n'+sh.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   float stoneNear=1.0-smoothstep(14.0,52.0,distance(vStoneAt,cameraPosition));
   if(stoneNear>.01){
    vec3 w=pow(abs(normalize(vStoneFace)),vec3(4.0));w/=w.x+w.y+w.z;const vec3 L=vec3(.2126,.7152,.0722)/.3388;
    vec3 a=vStoneAt*.40,b=vStoneAt*1.55+vec3(.37,.11,.73);
    float broad=dot(texture2D(closeRock,a.zy).rgb*w.x+texture2D(closeRock,a.xz).rgb*w.y+texture2D(closeRock,a.xy).rgb*w.z,L);
    float fine=dot(texture2D(closeRock,b.zy).rgb*w.x+texture2D(closeRock,b.xz).rgb*w.y+texture2D(closeRock,b.xy).rgb*w.z,L);
    stoneGrain=pow(clamp(broad,.25,1.9),1.8)*pow(clamp(fine,.3,1.8),1.05);
    // The coarse picture keeps its colour but loses its smeared blotches.
    float own=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));diffuseColor.rgb*=mix(1.0,pow(.17/max(own,.01),.42),stoneNear*.8);
    diffuseColor.rgb*=mix(1.0,clamp(stoneGrain,.20,2.2),stoneNear);
    vec2 nx=texture2D(closeRelief,a.zy).xy*2.0-1.0,ny=texture2D(closeRelief,a.xz).xy*2.0-1.0,nz=texture2D(closeRelief,a.xy).xy*2.0-1.0;
    stoneLean=(vec3(0.0,nx.y,nx.x)*w.x+vec3(ny.x,0.0,ny.y)*w.y+vec3(nz.xy,0.0)*w.z)*stoneNear;
   }`).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   if(stoneNear>.01){
    vec3 sx=dFdx(vViewPosition),sy=dFdy(vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float det=dot(sx,r1);
    normal=normalize(abs(det)*normal-sign(det)*(dFdx(stoneGrain)*r1+dFdy(stoneGrain)*r2)*.015*stoneNear);
    normal=normalize(normal+mat3(viewMatrix)*stoneLean*.95);
   }`);
 };
 m.customProgramCacheKey=()=>(key?key.call(base):'')+'|close-stone-4';return m;
}
const NEAR=26,CELL=24,UP=[0,1,0],band=(x,z)=>{const u=along(x,z);return u<950?0:u<1120?1:u<1290?2:3;};
export function createValleyTrees({THREE:T,G,parent,photoscans,groundAt,outerFog,rock,shown}){
 const kinds=KINDS.map(key=>photoscans.treeSources.find(s=>s.key===key)),hazed=new Map();
 const trees=[],grid=new Map(),banks=[],pools=[],q=new T.Quaternion(),up=new T.Vector3(...UP),v=new T.Vector3(),s=new T.Vector3(),m=new T.Matrix4(),white=new T.Color(1,1,1),none=new T.Matrix4().makeScale(0,0,0);
 const put=(map,x,z,item)=>{const k=Math.floor(x/CELL)*4096+Math.floor(z/CELL);let a=map.get(k);if(!a)map.set(k,a=[]);a.push(item);};
 const state={trees,near:0,triangles:0,draws:0,rebuilds:0};
 function add(rows){
  for(let i=0;i<rows.length;i+=7){
   const kind=rows[i+5],source=kinds[kind],height=rows[i+3],scale=height/source.meta.sourceHeight,x=rows[i],y=rows[i+1],z=rows[i+2],shade=rows[i+6];
   q.setFromAxisAngle(up,rows[i+4]);s.set(scale,scale,scale);v.set(x,y-source.bounds.min.y*scale-.07-.012*height,z);
   const span=Math.max(source.bounds.max.x-source.bounds.min.x,source.bounds.max.z-source.bounds.min.z)*scale,pine=kind<4;
   const tint=new T.Color(1,1,1);
   // One is a little yellower, one a little bluer; none is lighter, because light is not pigment.
   if(pine)tint.setRGB(1-.10*shade,1,.96-.14*(1-shade));else tint.setRGB(.94+.06*shade,1,.80+.16*shade);
   const t={x,y,z,height,kind,source,tint,matrix:new T.Matrix4().compose(v,q,s),bank:null,row:0,near:false,trunk:kind===0?.13+.021*height:pine?.09+.017*height:.12+.026*height,
    // Where its crown would come between the camera and her.
    crownFrom:y+height*(kind===0?.40:pine?.10:.27),crownTo:y+height*.98,crown:span*(pine?.36:.42)};
   trees.push(t);put(grid,x,z,t);
  }
 }
 /** How trees of a kind look from afar. */
 function viewOf(kind){
  const source=kinds[kind];if(hazed.has(source))return hazed.get(source);
  const base=source.card.mat,mat=copyMaterial(base);mat.color.multiply(new T.Color().setRGB(...VIEW[kind],T.LinearSRGBColorSpace));mat.name=base.name;
  mat.onBeforeCompile=(shader,renderer)=>{base.onBeforeCompile(shader,renderer);outerFog(shader);clearEdges(shader);veil(shader,shown);};mat.customProgramCacheKey=()=>base.customProgramCacheKey()+'-outer-haze-veil-clear-edges-1';hazed.set(source,mat);return mat;
 }
 /** One of everything made here, before there is any of it: what can be seen from afar, then what is only close by. */
 function looks(pieces){
  const like=(geometry,material,more)=>({isInstancedMesh:true,castShadow:true,geometry,material,...more});
  return [...kinds.map((s,kind)=>like(s.card.geo,viewOf(kind),{instanceColor:true,customDepthMaterial:s.card.mat.userData.scanDepth})),
   ...pieces.stones.map(p=>like(p.geo,closeOf(p.mat),{receiveShadow:true,near:true})),
   ...kinds.flatMap(s=>s.parts.map(p=>like(p.geo,p.mat,{instanceColor:true,customDepthMaterial:p.mat.userData.scanDepth,receiveShadow:true,first:false}))),
   ...[...pieces.stones,pieces.log].map(p=>like(p.geo,p.mat,{receiveShadow:true,near:true,first:false}))];
 }
 function* finish(){
  const groups=new Map();for(const t of trees){const k=t.kind*4+band(t.x,t.z);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(t);}
  for(const [k,list] of [...groups].sort((a,b)=>a[0]-b[0]))for(let from=0;from<list.length;from+=1500){
   const part=list.slice(from,from+1500),card=kinds[k>>2].card;
   const mesh=new T.InstancedMesh(card.geo,viewOf(k>>2),part.length);mesh.name='Larkgate Valley | '+KINDS[k>>2]+' views';mesh.customDepthMaterial=card.mat.userData.scanDepth;
   mesh.castShadow=true;mesh.receiveShadow=false;
   part.forEach((t,i)=>{t.bank=mesh;t.row=i;mesh.setMatrixAt(i,t.matrix);mesh.setColorAt(i,t.tint);});mesh.computeBoundingSphere();parent.add(mesh);banks.push(mesh);yield;
  }
  for(let kind=0;kind<kinds.length;kind++){
   const source=kinds[kind],parts=source.parts.map(p=>{
    const mesh=new T.InstancedMesh(p.geo,p.mat,NEAR);mesh.name='Larkgate Valley | '+KINDS[kind];mesh.customDepthMaterial=p.mat.userData.scanDepth;mesh.castShadow=mesh.receiveShadow=true;mesh.count=0;mesh.visible=false;
    mesh.setColorAt(0,white);mesh.instanceColor.array.fill(1);mesh.userData.leafy=/leaves|twig/.test(p.mat.name);parent.add(mesh);return mesh;
   });
   pools.push({parts,had:[]});yield;
  }
  state.draws=banks.length;
 }
 const around=(map,x,z,r,out)=>{
  out.length=0;const a=Math.floor((x-r)/CELL),b=Math.floor((x+r)/CELL),c=Math.floor((z-r)/CELL),d=Math.floor((z+r)/CELL);
  for(let i=a;i<=b;i++)for(let j=c;j<=d;j++){const list=map.get(i*4096+j);if(list)for(const t of list)out.push(t);}
  return out;
 };
 const found=[],dir=new T.Vector3();let lastX=1e9,lastZ=1e9,lastYaw=9,lastTier='',seen=0;
 function update(player,camera,tier,vr,now){
  if(!pools.length)return;showStones(player);
  camera.getWorldDirection(dir);const yaw=Math.atan2(dir.x,dir.z);let turn=Math.abs(yaw-lastYaw);if(turn>Math.PI)turn=Math.PI*2-turn;
  if(tier===lastTier&&Math.hypot(player.x-lastX,player.z-lastZ)<1.6&&turn<.3||now-seen<160&&tier===lastTier)return;
  lastX=player.x;lastZ=player.z;lastYaw=yaw;lastTier=tier;seen=now;
  const range=tier==='high'?96:tier==='low'?46:70,most=vr?0:tier==='high'?26:tier==='low'?10:16,l=Math.hypot(dir.x,dir.z)||1,fx=dir.x/l,fz=dir.z/l;
  let slots=most-(photoscans.activeTrees||0),budget=(photoscans.treeTriangleBudget||1800000)-(photoscans.activeTreeTriangles||0),triangles=0;
  const list=around(grid,player.x,player.z,range,found);
  for(const t of list){const dx=t.x-player.x,dz=t.z-player.z,d=Math.hypot(dx,dz),ahead=(dx*fx+dz*fz)/(d||1);t.rank=d>range?1e9:d/(1+.9*Math.max(0,ahead))*(ahead<-.3&&d>26?2.2:1)*(t.near?.80:1)*(12/(t.height+4));}
  list.sort((a,b)=>a.rank-b.rank);
  const chosen=new Set();
  for(const t of list){if(slots<=0||t.rank>=1e9)break;if(triangles+t.source.triangles>budget)continue;chosen.add(t);triangles+=t.source.triangles;slots--;}
  let changed=false;const dirty=new Set();
  pools.forEach((pool,kind)=>{
   const now=[];for(const t of chosen)if(t.kind===kind)now.push(t);
   if(now.length===pool.had.length&&now.every(t=>t.near))return;
   changed=true;for(const t of pool.had)if(!chosen.has(t)){t.near=false;t.bank.setMatrixAt(t.row,t.matrix);t.bank.instanceMatrix.addUpdateRange(t.row*16,16);dirty.add(t.bank);}
   for(const t of now)if(!t.near){t.near=true;t.bank.setMatrixAt(t.row,none);t.bank.instanceMatrix.addUpdateRange(t.row*16,16);dirty.add(t.bank);}
   pool.had=now;
   for(const mesh of pool.parts){
    now.forEach((t,i)=>{mesh.setMatrixAt(i,t.matrix);mesh.setColorAt(i,mesh.userData.leafy?t.tint:white);});
    mesh.count=now.length;mesh.visible=now.length>0;mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true;if(now.length)mesh.computeBoundingSphere();
   }
  });
  for(const bank of dirty)bank.instanceMatrix.needsUpdate=true;
  if(changed){state.near=chosen.size;state.triangles=triangles;state.rebuilds++;}
 }
 /* ---- stones and fallen trunks ---- */
 const stones=[],close=new Map(),stoneGrid=new Map(),rockBanks=[],strewn=[];let stoneX=1e9,stoneZ=1e9;
 function addStones(rows,group){for(let i=0;i<rows.length;i+=7)stones.push({x:rows[i],y:rows[i+1],z:rows[i+2],size:rows[i+3],yaw:rows[i+4],kind:rows[i+5],sink:rows[i+6],group});}
 const logs=[];
 function addLogs(rows){for(let i=0;i<rows.length;i+=6)logs.push({x:rows[i],y:rows[i+1],z:rows[i+2],length:rows[i+3],yaw:rows[i+4],tip:rows[i+5]});}
 function bank(piece,count,name){const mesh=new T.InstancedMesh(piece.geo,piece.mat,count);mesh.name='Larkgate Valley | '+name;mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);rockBanks.push(mesh);return mesh;}
 const closeOf=mat=>{if(!close.has(mat))close.set(mat,closeStone(mat,rock,shown));return close.get(mat);};
 function* finishStones(pieces){
  const by=new Map();let seated=0;
  for(const r of stones){
   const piece=pieces.stones[Math.floor(r.kind)%pieces.stones.length],b=piece.bounds,wide=Math.max(b.max.x-b.min.x,b.max.z-b.min.z),scale=r.size/wide;
   q.setFromAxisAngle(up,r.yaw);s.setScalar(scale);v.set(r.x,r.y-b.min.y*scale-r.sink*(r.group==='strewn'?r.size*.9:1),r.z);
   // Seated on its lowest side, so no stone floats on a slope.
   let low=0;for(let k=0;k<6;k++){const a=k*1.0472;low=Math.min(low,groundAt(r.x+Math.cos(a)*r.size*.36,r.z+Math.sin(a)*r.size*.36)-r.y);}v.y+=low*.8;
   r.radius=r.size*.40;r.top=v.y+b.max.y*scale;put(stoneGrid,r.x,r.z,r);
   if(!by.has(piece))by.set(piece,[[],[]]);by.get(piece)[r.group==='strewn'?1:0].push({matrix:m.compose(v,q,s).clone(),x:r.x,z:r.z,reach:(60+38*r.size)**2});
   if(++seated%60===0)yield;
  }
  for(const [piece,[great,small]] of by){
   if(great.length){const mesh=bank({geo:piece.geo,mat:closeOf(piece.mat)},great.length,'gate stones');great.forEach((r,i)=>mesh.setMatrixAt(i,r.matrix));mesh.computeBoundingSphere();}
   // The small ones are drawn only as far as they can be made out.
   if(small.length){const mesh=bank(piece,small.length,'stones');mesh.count=0;mesh.visible=false;strewn.push({mesh,rows:small});}
   yield;
  }
  if(logs.length){
   const piece=pieces.log,b=piece.bounds,mesh=bank(piece,logs.length,'fallen trunks'),lean=new T.Quaternion(),along=new T.Vector3(0,0,1);mesh.count=0;mesh.visible=false;
   strewn.push({mesh,rows:logs.map(l=>{
    const scale=l.length/(b.max.x-b.min.x),c=Math.cos(l.yaw),d=-Math.sin(l.yaw);
    q.setFromAxisAngle(up,l.yaw).multiply(lean.setFromAxisAngle(along,l.tip));s.setScalar(scale);v.set(l.x,l.y-b.min.y*scale-.16*scale,l.z);
    for(const k of [-.36,-.12,.12,.36]){const x=l.x+c*l.length*k,z=l.z+d*l.length*k;put(stoneGrid,x,z,{x,z,radius:.42*scale,solid:true,top:l.y+Math.tan(l.tip)*l.length*k+.72*scale});}
    return {matrix:m.compose(v,q,s).clone(),x:l.x,z:l.z,reach:150**2};
   })});
  }
 }
 function showStones(p){
  if(Math.hypot(p.x-stoneX,p.z-stoneZ)<9)return;stoneX=p.x;stoneZ=p.z;
  for(const {mesh,rows} of strewn){
   let n=0;for(const r of rows)if((r.x-p.x)**2+(r.z-p.z)**2<r.reach)mesh.setMatrixAt(n++,r.matrix);
   mesh.count=n;mesh.visible=n>0;if(n){mesh.instanceMatrix.clearUpdateRanges();mesh.instanceMatrix.addUpdateRange(0,n*16);mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();}
  }
 }
 /** Keeps her out of trunks and rocks. */
 const hit=[];
 function solid(p,above,ground){
  for(const t of around(grid,p.x,p.z,3,hit)){if(above>t.height*.9)continue;const dx=p.x-t.x,dz=p.z-t.z,r=t.trunk+.55,d2=dx*dx+dz*dz;if(d2<r*r){const d=Math.sqrt(d2)||1e-3;p.x=t.x+dx/d*r;p.z=t.z+dz/d*r;}}
  for(const t of around(stoneGrid,p.x,p.z,7,hit)){if(!t.solid&&t.radius<.5||ground+above>t.top)continue;const dx=p.x-t.x,dz=p.z-t.z,r=t.radius+.55,d2=dx*dx+dz*dz;if(d2<r*r){const d=Math.sqrt(d2)||1e-3;p.x=t.x+dx/d*r;p.z=t.z+dz/d*r;}}
 }
 /** How far a point is inside a crown, a trunk or a rock; 0 in the clear. */
 const eye=[];
 function crownAt(x,y,z){
  let worst=0;
  for(const t of around(grid,x,z,8,eye)){const d=Math.hypot(x-t.x,z-t.z);if(y>t.crownFrom&&y<t.crownTo){const f=(y-t.crownFrom)/(t.crownTo-t.crownFrom),r=t.crown*(t.kind<4?1-.8*f:1);if(d<r)worst=Math.max(worst,r-d);}else if(y<=t.crownFrom&&d<t.trunk+.22)worst=Math.max(worst,t.trunk+.22-d);}
  for(const t of around(stoneGrid,x,z,8,eye)){if(y>t.top+.2)continue;const d=Math.hypot(x-t.x,z-t.z),r=t.radius*1.15+.3;if(d<r)worst=Math.max(worst,r-d);}
  return worst;
 }
 return {state,looks,add,finish,addStones,addLogs,finishStones,update,solid,crownAt,stones,grid};
}
