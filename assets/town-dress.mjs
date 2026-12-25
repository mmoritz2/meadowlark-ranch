// What the towns of Kestrel Basin are fenced and walled with: Barleyfold's dry-stone wall with its gates, the show arenas' white
// paddock rails and sanded floors, the sanctuaries' round-post corrals. The old plain boxes stay where they are and stay the only
// thing a horse or the camera can bump into; they are just not drawn any more. Everything here is one mesh a place.
// Dry stone: Poly Haven rustic_stone_wall_02, adobe: clay_plaster (both CC0). Timber and stone caps wear the lookouts' surfaces.
import {STONE,WOOD,WATER,layPiece,stoneArrays} from './landmark-dress.mjs?v=phone-memory-1';
export const TOWN_DRESS=Object.freeze({profile:'town-dress-1',files:Object.freeze({wall:'./textures/towns/drystone_diff.webp',wallLie:'./textures/towns/drystone_nor.webp',adobe:'./textures/towns/adobe_diff.webp',adobeLie:'./textures/towns/adobe_nor.webp'}),wallMetres:1.5});
const fract=v=>v-Math.floor(v),chance=(a,b=0)=>fract(Math.sin(a*127.1+b*311.7+23.9)*43758.5453),mix=(a,b,t)=>a+(b-a)*t,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const hash2=(x,y)=>chance(x*1.37+y*57.31,y*.71),cloud=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g);return mix(mix(hash2(i,j),hash2(i+1,j),u),mix(hash2(i,j+1),hash2(i+1,j+1),u),v);};

/* ---- shapes, as loose triangles in metres ---- */
function facets(quads,tris=[]){
 const P=[],N=[],put=list=>{const[a,b]=list,d=list[list.length-1],u=b.map((v,i)=>v-a[i]),w=d.map((v,i)=>v-a[i]),f=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],l=Math.hypot(...f);if(l<1e-12)return;for(const q of list.length===4?[a,b,list[2],a,list[2],d]:list){P.push(...q);N.push(f[0]/l,f[1]/l,f[2]/l);}};
 quads.forEach(put);tris.forEach(put);return{position:P,normal:N};
}
/** A sawn board along x: length, height (y), thickness (z), its four long edges taken off. */
export function plank(L,H,D,edge=.006){
 const e=Math.min(edge,H*.3,D*.3),h=H/2,d=D/2,o=[[-h+e,-d],[h-e,-d],[h,-d+e],[h,d-e],[h-e,d],[-h+e,d],[-h,d-e],[-h,-d+e]],q=[],t=[];
 for(let i=0;i<8;i++){const a=o[i],b=o[(i+1)%8];q.push([[-L/2,...a],[-L/2,...b],[L/2,...b],[L/2,...a]]);if(i>0&&i<7){t.push([[L/2,...o[0]],[L/2,...a],[L/2,...b]]);t.push([[-L/2,...o[0]],[-L/2,...b],[-L/2,...a]]);}}
 return facets(q,t);
}
/** An upright: outline in x and z (counter-clockwise from above), levels = [height, how wide]. Closed on top. */
export function upright(outline,levels){
 outline=[...outline].reverse();const n=outline.length,q=[],t=[],at=(i,l)=>[outline[i%n][0]*l[1],l[0],outline[i%n][1]*l[1]],top=levels[levels.length-1];
 for(let l=1;l<levels.length;l++)for(let i=0;i<n;i++)q.push([at(i,levels[l-1]),at(i,levels[l]),at(i+1,levels[l]),at(i+1,levels[l-1])]);
 for(let i=1;i<n-1;i++)t.push([at(0,top),at(i+1,top),at(i,top)]);
 return facets(q,t);
}
const square=(w,e=.012)=>{const a=w/2,b=a-e;return[[b,a],[a,b],[a,-b],[b,-a],[-b,-a],[-a,-b],[-a,b],[-b,a]];};
const roundish=(r,k,n=9)=>Array.from({length:n},(_,i)=>{const a=-i/n*Math.PI*2,q=r*(.93+.14*chance(k,i));return[Math.cos(a)*q,Math.sin(a)*q];});

/** Gathers pieces for one mesh on the lookouts' material (stone, timber, water). */
export function pile(T){
 const P=[],N=[],C=[],out={uv:[],kind:[]},ink=new T.Color(),v=new T.Vector3(),n=new T.Vector3(),one=new T.Quaternion();let pieces=0;
 function add(shape,{at=[0,0,0],size=[1,1,1],turn=null,hex='#a08a6c',kind=WOOD,shade=1,round=false,tone=null}={}){
  const{position,normal}=shape,count=position.length/3,min=[9e9,9e9,9e9],max=[-9e9,-9e9,-9e9],q=turn||one,k=++pieces;
  for(let i=0;i<position.length;i++){const a=i%3;if(position[i]<min[a])min[a]=position[i];if(position[i]>max[a])max[a]=position[i];}
  layPiece(out,{kind,position,normal,count,scale:size,min,max,round,at:k+at[0]*.13+at[2]*.29});ink.set(hex);
  for(let i=0;i<count;i++){
   v.set(position[i*3]*size[0],position[i*3+1]*size[1],position[i*3+2]*size[2]).applyQuaternion(q);v.x+=at[0];v.y+=at[1];v.z+=at[2];P.push(v.x,v.y,v.z);
   n.set(normal[i*3]/size[0],normal[i*3+1]/size[1],normal[i*3+2]/size[2]).normalize().applyQuaternion(q);N.push(n.x,n.y,n.z);
   const m=(tone?tone(v):1)*shade;C.push(ink.r*m,ink.g*m,ink.b*m);
  }
  return k;
 }
 const geometry=()=>{const g=new T.BufferGeometry(),f=(a,s)=>new T.BufferAttribute(new Float32Array(a),s);g.setAttribute('position',f(P,3));g.setAttribute('normal',f(N,3));g.setAttribute('color',f(C,3));g.setAttribute('uv',f(out.uv,2));g.setAttribute('surfaceKind',f(out.kind,1));g.computeBoundingBox();g.computeBoundingSphere();return g;};
 return{add,geometry,get triangles(){return P.length/9;},get pieces(){return pieces;}};
}
const along=(T,a,b)=>{const d=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]),L=d.length(),flat=Math.hypot(d.x,d.z)||1e-9;return{L,mid:[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2],turn:new T.Quaternion().setFromEuler(new T.Euler(0,Math.atan2(-d.z,d.x),Math.atan2(d.y,flat),'YZX'))};};

/** A rail split from a trunk: three-cornered, one side still round, thinner at one end, sagging a little in the middle. */
export function splitRail(L,c,sag=.04){
 const ring=(x,w)=>[[.8,-.8],[.95,.35],[.1,1.05],[-.95,.55],[-.9,-.75]].map(([a,b])=>[x,a*c*w,b*c*w*.8]),A=ring(-L/2,.86),M=ring(0,1.02),B=ring(L/2,.94),quads=[],tris=[];for(const m of M)m[1]-=sag;
 for(let i=0;i<5;i++){const j=(i+1)%5;quads.push([A[i],A[j],M[j],M[i]],[M[i],M[j],B[j],B[i]]);if(i>0&&i<4)tris.push([B[0],B[i],B[i+1]],[A[0],A[i+1],A[i]]);}
 return facets(quads,tris);
}

/* ---- fences ---- */
/** Reads where the old fence boxes stand: uprights and the two ends of every rail, in the space of their group. */
export function readFence(T,sources){
 const posts=[],rails=[],v=new T.Vector3();
 for(const m of sources){if(!m.visible)continue;const p=m.geometry.parameters;m.updateMatrix();
  if(p.height>.7&&p.width<.4){posts.push({x:m.position.x,y:m.position.y-p.height/2,z:m.position.z,h:p.height});continue;}
  const end=s=>{v.set(s*p.width/2,0,0).applyMatrix4(m.matrix);return[v.x,v.y,v.z];};rails.push({a:end(-1),b:end(1)});}
 return{posts,rails};
}
/** Show arena: three white boards on square posts with a turned cap; an oak sign frame over the way in. */
export function paddockFence(T,{posts,rails},{ground,paint='#faf8f1'}){
 const p=pile(T),low=posts.filter(q=>q.h<2),tall=posts.filter(q=>q.h>=2),stand=low.map(q=>[q.x,q.z]),near=(x,z)=>stand.some(q=>Math.hypot(q[0]-x,q[1]-z)<.4),dirt=v=>mix(.50,1,clamp((v.y-ground(v.x,v.z)-.02)/.34)),turn=(x,z)=>new T.Quaternion().setFromEuler(new T.Euler((chance(x,z)-.5)*.025,Math.atan2(x*.5625,z)+(chance(z,x)-.5)*.06,(chance(x+3,z)-.5)*.025));
 for(const r of rails)for(const e of[r.a,r.b])if(!near(e[0],e[2]))stand.push([e[0],e[2]]);
 for(const[x,z]of stand){const y=ground(x,z);p.add(upright(square(.125),[[-.35,1],[1.13,1],[1.13,1.25],[1.165,1.25],[1.235,.12]]),{at:[x,y,z],turn:turn(x,z),hex:paint,tone:dirt,shade:.97+chance(x,z+5)*.06});}
 for(const r of rails){
  const ax=r.a[0],az=r.a[2],bx=r.b[0],bz=r.b[2],l=Math.hypot(ax,az)||1,inn=[-ax/l*.075,-az/l*.075];
  for(const[h,k]of[[.98,0],[.66,1],[.34,2]]){const s=k*7+ax*3+az,jog=q=>(chance(s,q)-.5)*.018,e=along(T,[ax+inn[0],ground(ax,az)+h+jog(1),az+inn[1]],[bx+inn[0],ground(bx,bz)+h+jog(2),bz+inn[1]]);p.add(plank(e.L+.01,.135,.026),{at:e.mid,turn:e.turn,hex:paint,tone:dirt,shade:.96+chance(s,9)*.07});}
 }
 signFrame(T,p,tall,ground);
 return p;
}
function signFrame(T,p,posts,ground,hex='#6d5238'){
 for(const q of posts){const y=ground(q.x,q.z),h=q.h+.45;p.add(upright(square(.20,.02),[[-.4,1],[h,1],[h+.05,.55]]),{at:[q.x,y,q.z],hex,shade:.95+chance(q.x,q.z)*.1});p.add(upright(square(.46,.04),[[-.3,1],[.20,1],[.26,.8]]),{at:[q.x,y,q.z],hex:'#a39a86',kind:STONE});}
 if(posts.length!==2)return;const[a,b]=posts,y=Math.max(ground(a.x,a.z),ground(b.x,b.z))+a.h+.34,l=Math.hypot(b.x-a.x,b.z-a.z),u=[(b.x-a.x)/l,(b.z-a.z)/l],o=.45,e=along(T,[a.x-u[0]*o,y,a.z-u[1]*o],[b.x+u[0]*o,y,b.z+u[1]*o]);
 p.add(plank(e.L,.20,.16,.02),{at:e.mid,turn:e.turn,hex});
 for(const[q,s]of[[a,1],[b,-1]]){const k=along(T,[q.x+u[0]*s*.08,y-.62,q.z+u[1]*s*.08],[q.x+u[0]*s*.62,y-.06,q.z+u[1]*s*.62]);p.add(plank(k.L,.10,.09,.012),{at:k.mid,turn:k.turn,hex});}
}
/** Corral: round larch posts with their bark off, two split rails between them, a timber trough and a crib for the hay. */
export function corral(T,{posts,rails},{ground,troughAt=null,cribAt=null}){
 const p=pile(T),low=posts.filter(q=>q.h<2),tall=posts.filter(q=>q.h>=2),wood=['#9b7d5a','#a78a66','#8c7152'],lean=(x,z)=>new T.Quaternion().setFromEuler(new T.Euler((chance(x,z)-.5)*.07,chance(z,x)*6,(chance(x+3,z)-.5)*.07));
 for(const q of low){const k=q.x*3+q.z;p.add(upright(roundish(.085+chance(k,2)*.02,k),[[-.4,1.05],[.5,1],[1.22+chance(k,4)*.12,.94],[1.27+chance(k,4)*.12,.62]]),{at:[q.x,ground(q.x,q.z),q.z],turn:lean(q.x,q.z),hex:wood[Math.floor(chance(k,6)*3)],round:true});}
 for(const r of rails){const k=r.a[0]*5+r.a[2]*3+r.a[1],h=r.a[1]>.75?1.0:.55,o=(q,i)=>(chance(k,i)-.5)*.10,g=(e,i,j)=>[e[0],ground(e[0],e[2])+h+o(0,i),e[2]],e=along(T,g(r.a,1),g(r.b,2)),L=e.L+.34,c=.055+chance(k,3)*.02;
  p.add(splitRail(L,c,.03+chance(k,8)*.03),{at:e.mid,turn:e.turn.clone().multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),chance(k,5)*6)),hex:wood[Math.floor(chance(k,7)*3)]});}
 if(tall.length)signFrame(T,p,tall,ground,'#7a5f42');
 if(troughAt){const[x,z]=troughAt,y=ground(x,z),w=1.9,d=.62,h=.52,b=(L,H,D,X,Y,Z,s=1)=>p.add(plank(L,H,D,.008),{at:[x+X,y+Y,z+Z],hex:'#7d6146',shade:s});for(const s of[-1,1]){b(w,.24,.05,0,.17,s*d/2);b(w,.24,.05,0,.42,s*d/2,1.06);for(const X of[-w*.36,w*.36])b(.09,.6,.05,X,.27,s*(d/2+.045),.8);p.add(plank(.05,.48,d,.008),{at:[x+s*(w/2-.02),y+.30,z],hex:'#7d6146',shade:.95});}b(w,.06,d,0,.09,0,.6);
  p.add(facets([[[-w/2+.03,0,-d/2+.02],[-w/2+.03,0,d/2-.02],[w/2-.03,0,d/2-.02],[w/2-.03,0,-d/2+.02]]]),{at:[x,y+h-.09,z],hex:'#22343a',kind:WATER});}
 if(cribAt){const[x,z]=cribAt,y=ground(x,z);for(const X of[-1.15,1.15])for(const Z of[-.55,.55])p.add(upright(square(.10,.01),[[-.3,1],[1.02,1],[1.05,.7]]),{at:[x+X,y,z+Z],hex:'#8a6c4c'});for(const Z of[-.55,.55])for(const h of[.24,.58,.92])p.add(plank(2.46,.11,.03),{at:[x,y+h,z+Z*1.12],hex:'#8a6c4c',shade:.9+chance(h,Z)*.2});for(const X of[-1.15,1.15])for(const h of[.24,.58,.92])p.add(plank(.03,.11,1.2),{at:[x+X*1.05,y+h,z],hex:'#8a6c4c',shade:.9+chance(h,X)*.2});}
 return p;
}

/* ---- the sanded floor of a show arena ---- */
export function arenaFloor(T,{A,B,ground,lift=.035,rings=26,parts=132}){
 const P=[],N=[],U=[],I=[];const at=(i,j)=>{const a=j/parts*Math.PI*2,r=i/rings;return[Math.cos(a)*A*r,Math.sin(a)*B*r];};
 for(let i=0;i<=rings;i++)for(let j=0;j<=parts;j++){const[x,z]=at(i,j),y=ground(x,z),e=.35,n=[ground(x-e,z)-ground(x+e,z),2*e,ground(x,z-e)-ground(x,z+e)],l=Math.hypot(...n);P.push(x,y+lift,z);N.push(n[0]/l,n[1]/l,n[2]/l);U.push(x/4.7,z/4.7);}
 const w=parts+1;for(let i=0;i<rings;i++)for(let j=0;j<parts;j++){const a=i*w+j,b=a+1,c=a+w,d=c+1;if(i)I.push(a,b,d);I.push(a,d,c);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);g.computeBoundingSphere();return g;
}
/** The home arena's footing for another ring: same sand, prints and rake marks, laid round its own middle and running out into the grass. */
export function arenaSand(T,home,{x,z,A,B,tint='#c6ae88',dress,name}){
 const m=new T.MeshStandardMaterial({color:tint,map:home.map,normalMap:home.normalMap,normalScale:home.normalScale.clone(),roughnessMap:home.roughnessMap,roughness:1,envMapIntensity:home.envMapIntensity});m.name='Town arena | groomed riding footing | '+name;
 dress(m);const before=m.onBeforeCompile,key=m.customProgramCacheKey.bind(m),here={value:new T.Vector4(x,z,A,B)},sand={value:new T.Color(tint).multiply(new T.Color('#c6ae88').set(1/new T.Color('#c6ae88').r,1/new T.Color('#c6ae88').g,1/new T.Color('#c6ae88').b))};
 m.onBeforeCompile=function(sh,r){
  before.call(this,sh,r);sh.uniforms.townArena=here;sh.uniforms.townSand=sand;
  const old='vec2 ap=vArrivalWorld.xz;float ar=length(ap/vec2(23.5,18.5));',up='normalize(vec3(footSlope.x*.85*footNear,1.0,footSlope.y*.85*footNear))';
  if(!sh.fragmentShader.includes(old)||!sh.fragmentShader.includes(up))throw Error('The home arena footing has changed: fit the town arenas to it');
  sh.vertexShader='varying vec3 vTownUp;\n'+sh.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\n vTownUp=normalize(mat3(modelMatrix)*objectNormal);');
  sh.fragmentShader='uniform vec4 townArena;uniform vec3 townSand;varying vec3 vTownUp;\n'+sh.fragmentShader.replace(old,'vec2 ap=vArrivalWorld.xz-townArena.xy;float ar=length(ap/townArena.zw);')
   .replaceAll('ap/vec2(23.5,18.5)','ap/townArena.zw').replaceAll('ap.y/18.5,ap.x/23.5','ap.y/townArena.w,ap.x/townArena.z')
   .replace(up,'normalize(vTownUp+vec3(footSlope.x*.85*footNear,0.0,footSlope.y*.85*footNear))')
   .replace('#include <alphatest_fragment>','diffuseColor.a*=1.0-smoothstep(.945,1.0,ar+(arrivalNoise(ap*1.1)-.5)*.055+(arrivalNoise(ap*4.3)-.5)*.03);\n#include <alphatest_fragment>')
   .replace('#include <roughnessmap_fragment>','diffuseColor.rgb*=townSand;\n#include <roughnessmap_fragment>');
 };
 m.customProgramCacheKey=()=>key()+'|'+TOWN_DRESS.profile;m.transparent=true;m.depthWrite=false;m.polygonOffset=true;m.polygonOffsetFactor=-3;m.polygonOffsetUnits=-3;return m;
}

/* ---- the farm wall ---- */
/** Joins the wall pieces that still stand into runs: start, direction and length, with which ends are free (not a corner). */
export function wallRuns(records,{piece=6.1,reach=1.6}={}){
 const runs=[],by=new Map();for(const r of records){if(r.body&&r.body.visible===false)continue;if(!by.has(r.run))by.set(r.run,[]);by.get(r.run).push(r);}
 for(const list of by.values()){let cur=null;for(const r of list){const d=[Math.cos(r.rotation),-Math.sin(r.rotation)];
  if(cur&&Math.hypot(r.x-cur.last.x,r.z-cur.last.z)<piece*1.35){cur.last=r;}else{cur={first:r,last:r,d,run:r.run};runs.push(cur);}}}
 const ends=runs.flatMap(q=>{let d=[q.last.x-q.first.x,q.last.z-q.first.z],l=Math.hypot(...d);d=l>1e-6?d.map(v=>v/l):q.d;q.dir=d;q.a=[q.first.x-d[0]*piece/2,q.first.z-d[1]*piece/2];q.length=l+piece;q.b=[q.a[0]+d[0]*q.length,q.a[1]+d[1]*q.length];return[[q,'a'],[q,'b']];});
 for(const[q,k]of ends)q['free'+k]=!ends.some(([o,j])=>o.run!==q.run&&Math.hypot(o[j][0]-q[k][0],o[j][1]-q[k][1])<reach);
 return runs.map(({a,b,dir,length,freea,freeb,run})=>({a,b,dir,length,freeA:freea,freeB:freeb,run}));
}
/** Both faces of a wall whose middle line is place(s) = {x,z,y,side:[x,z],dir:[x,z]}; it leans in as it rises. Closed ends where asked. */
function masonry(T,{place,from,to,step,levels,top,foot,head,height,ids,ends=[false,false]}){
 const P=[],U=[],C=[],I=[],cols=Math.max(1,Math.round((to-from)/step)),n=levels.length,m=TOWN_DRESS.wallMetres;
 const put=(q,w,y,u,s,f)=>{const damp=clamp(1-y/.55)*.38+.10*cloud(s*.4,y*2+f),moss=clamp((cloud(s*.62+f*9,y*1.3+ids)-.52)*3)*clamp(1.25-y*.55)*.55,tone=(1.02+.24*(cloud(s*.21+f*5,y*.5)-.5))*(1-damp);
  P.push(q.x+q.side[0]*w,q.y+y,q.z+q.side[1]*w);U.push(u,(y+ids)/m);C.push(tone*mix(1,.74,moss),tone*mix(1,.98,moss),tone*mix(.97,.52,moss));};
 const wide=(s,j,y,h,f)=>mix(foot,head,clamp(y/height))+(cloud(s*.55+ids,j*.9+f*11)-.5)*.085*(j===n-1?.4:1);
 for(const f of[-1,1]){const base=P.length/3;
  for(let i=0;i<=cols;i++){const s=mix(from,to,i/cols),q=place(s),h=top(s);for(let j=0;j<n;j++){const y=j===n-1?h:levels[j];put(q,wide(s,j,y,h,f)*f,y,f*s/m+(f>0?.37:0),s,f);}}
  for(let i=0;i<cols;i++)for(let j=0;j<n-1;j++){const p=base+i*n+j,q=p+n;if(f>0)I.push(p,q,q+1,p,q+1,p+1);else I.push(p,q+1,q,p,p+1,q+1);}
 }
 for(const[k,s]of[[0,from],[1,to]])if(ends[k]){const base=P.length/3,q=place(s),h=top(s),o=k?1:-1,e={...q,x:q.x+q.dir[0]*o*.02,z:q.z+q.dir[1]*o*.02};
  for(const f of[-1,1])for(let j=0;j<n;j++){const y=j===n-1?h:levels[j],w=wide(s,j,y,h,f)*f;put(e,w,y,w/m+s*.31+.2,s,f);}
  for(let j=0;j<n-1;j++){const p=base+j,q=p+n;if(k)I.push(p,q+1,q,p,p+1,q+1);else I.push(p,q,q+1,p,q+1,p+1);}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals();g.computeBoundingSphere();return g;
}
/** Upright cope stones, shoulder to shoulder, each one its own; they lean on one another and close the wall. */
function copeStones({place,from,to,top,head,ids,wide=[.13,.12],tall=[.27,.16],lean=.16}){
 const cope=[];let s=from+.02,k=Math.round(from*10)+Math.round(ids);
 while(s<to-.06){const w=wide[0]+chance(k,1)*wide[1],h=tall[0]+chance(k,2)*tall[1]+(chance(k,3)>.8?tall[0]*.3:0),m=Math.min(s+w/2,to-w/2),q=place(m);
  cope.push({x:q.x,z:q.z,y:q.y+top(m)+h*.40,w:w*1.16,h,d:head*2+.10+chance(k,4)*.10,lean:lean+(chance(k,5)-.5)*.22,yaw:(chance(k,6)-.5)*.22,dir:q.dir,k});s+=w;k++;}
 return cope;
}
/** One stretch of the farm wall, following the ground, and the stones set on edge along its top. */
export function wallStretch(T,{a,dir,length},{from=0,to=length,ground,height=2.05,foot=.44,head=.29,step=.5}){
 const side=[-dir[1],dir[0]],at=s=>[a[0]+dir[0]*s,a[1]+dir[1]*s],bed=s=>{let y=0;for(const q of[-1.2,-.4,.4,1.2])y+=ground(...at(clamp(s+q,0,length)))/4;return y;};
 const ids=a[0]*3+a[1]*7,top=s=>height+.06*(cloud(s*.7+ids,3)-.5),place=s=>{const[x,z]=at(s);return{x,z,y:bed(s),side,dir};};
 return{geometry:masonry(T,{place,from,to,step,levels:[-.45,0,.42,.86,1.3,1.72,1],top,foot,head,height,ids}),cope:copeStones({place,from,to,top,head,ids})};
}
/** A low field wall along a lane: line = points it runs through. Low enough to jump, with a finished end at both sides. */
export function laneWall(T,line,{ground,height=.70,foot=.31,head=.245,step=.4}){
 let L=line.map(q=>[...q]);for(let r=0;r<2;r++){const o=[L[0]];for(let i=0;i<L.length-1;i++){const[p,q]=[L[i],L[i+1]];o.push([p[0]*.75+q[0]*.25,p[1]*.75+q[1]*.25],[p[0]*.25+q[0]*.75,p[1]*.25+q[1]*.75]);}o.push(L[L.length-1]);L=o;}   // corners cut round, ends kept
 const far=[0];for(let i=1;i<L.length;i++)far.push(far[i-1]+Math.hypot(L[i][0]-L[i-1][0],L[i][1]-L[i-1][1]));const length=far[far.length-1];
 const at=s=>{s=clamp(s,0,length);let i=1;while(i<L.length-1&&far[i]<s)i++;const t=(s-far[i-1])/((far[i]-far[i-1])||1);return[mix(L[i-1][0],L[i][0],t),mix(L[i-1][1],L[i][1],t)];};
 const ids=L[0][0]*3+L[0][1]*7,top=s=>height+.05*(cloud(s*.8+ids,3)-.5),place=s=>{const p=at(s-.45),q=at(s+.45),l=Math.hypot(q[0]-p[0],q[1]-p[1])||1,dir=[(q[0]-p[0])/l,(q[1]-p[1])/l],[x,z]=at(s);let y=0;for(const d of[-.5,0,.5])y+=ground(...at(s+d))/3;return{x,z,y,dir,side:[-dir[1],dir[0]]};};
 const o={place,from:0,to:length,top,head,ids};
 return{length,geometry:masonry(T,{...o,step,levels:[-.35,0,.24,.48,1],foot,height,ends:[true,true]}),cope:copeStones({...o,wide:[.10,.09],tall:[.19,.10]})};
}
/** A gate pier: four faces of the same masonry. */
export function wallPier(T,{x,z,dir,ground,width=.98,height=2.62}){
 const P=[],N=[],U=[],C=[],I=[],side=[-dir[1],dir[0]],y0=ground(x,z),w=width/2,cs=[[-w,-w],[w,-w],[w,w],[-w,w]],ys=[-.5,.0,.5,1.3,height];
 for(let f=0;f<4;f++){const a=cs[f],b=cs[(f+1)%4],base=P.length/3,n=[(b[1]-a[1])/width,-(b[0]-a[0])/width];
  for(const q of[a,b])for(const y of ys){P.push(x+dir[0]*q[0]+side[0]*q[1],y0+y,z+dir[1]*q[0]+side[1]*q[1]);N.push(dir[0]*n[0]+side[0]*n[1],0,dir[1]*n[0]+side[1]*n[1]);U.push((q===a?0:width)/TOWN_DRESS.wallMetres+f*.41+x*.17,(y+z)/TOWN_DRESS.wallMetres);const t=1.0-clamp(1-y/.5)*.36;C.push(t,t,t*.97);}
  const n5=ys.length;for(let j=0;j<n5-1;j++)I.push(base+j,base+n5+j+1,base+n5+j,base+j,base+j+1,base+n5+j+1);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);g.computeBoundingSphere();return g;
}
export function joinGeometries(T,list){
 const names=['position','normal','uv','color'],g=new T.BufferGeometry(),count=list.reduce((n,q)=>n+q.attributes.position.count,0),I=[];let at=0;const arrays=Object.fromEntries(names.map(n=>[n,new Float32Array(count*(n==='uv'?2:3))]));
 for(const q of list){for(const n of names)arrays[n].set(q.attributes[n].array,at*(n==='uv'?2:3));for(const i of q.index.array)I.push(i+at);at+=q.attributes.position.count;q.dispose();}
 for(const n of names)g.setAttribute(n,new T.BufferAttribute(arrays[n],n==='uv'?2:3));g.setIndex(I);g.computeBoundingBox();g.computeBoundingSphere();return g;
}
const STONES=new Map();const stone=(k,n=2)=>{const id=k%9,at=id+n*16;if(!STONES.has(at))STONES.set(at,stoneArrays(id+3,n));return STONES.get(at);};
/** A trunk the flood left: along x, bent, thinner to its far end, both ends torn, one broken branch standing off it. */
export function driftwood(k,L,r){
 const n=8,quads=[],tris=[],bend=(chance(k,1)-.5)*L*.13,rise=(chance(k,2)-.3)*L*.05,trunk=t=>[(t-.5)*L,Math.sin(t*3.1)*rise,Math.sin(t*2.9+chance(k,3))*bend];
 const limb=(at,ra,rb,parts,along,across,s)=>{const rings=[];
  for(let i=0;i<=parts;i++){const t=i/parts,c=at(t),w=mix(ra,rb,t)*(1+.16*(chance(k*3+s,i)-.5)),ring=[];
   for(let j=0;j<n;j++){const a=j/n*Math.PI*2,q=w*(1+.20*(chance(k+j*5+s,i*2)-.5)),torn=i===0||i===parts?(chance(k+j,i+s)-.5)*w*1.5:0,u=Math.cos(a)*q,v=Math.sin(a)*q;ring.push([c[0]+along[0]*torn+across[0][0]*u+across[1][0]*v,c[1]+along[1]*torn+across[0][1]*u+across[1][1]*v,c[2]+along[2]*torn+across[0][2]*u+across[1][2]*v]);}rings.push(ring);}
  for(let i=0;i<parts;i++)for(let j=0;j<n;j++){const b=(j+1)%n;quads.push([rings[i][j],rings[i][b],rings[i+1][b],rings[i+1][j]]);}
  for(let j=1;j<n-1;j++)tris.push([rings[0][0],rings[0][j+1],rings[0][j]],[rings[parts][0],rings[parts][j],rings[parts][j+1]]);};
 limb(trunk,r*1.35,r*.55,7,[1,0,0],[[0,1,0],[0,0,1]],0);
 const t=.35+chance(k,7)*.35,c=trunk(t),side=chance(k,8)>.5?1:-1,l=r*(3+chance(k,9)*4),d=[.55,.42,.72*side],dl=Math.hypot(...d),a=d.map(v=>v/dl),h=Math.hypot(a[0],a[2]),u=[-a[2]/h,0,a[0]/h],v=[a[1]*u[2]-a[2]*u[1],a[2]*u[0]-a[0]*u[2],a[0]*u[1]-a[1]*u[0]];
 limb(q=>c.map((p,i)=>p+a[i]*l*q),r*.42,r*.14,3,a,[u,v],31);
 return facets(quads,tris);
}
/** Loose stones and washed-up trunks lying about: items = where the old plain shapes lay ({x,y,z,sx,sy,sz,rx,ry,rz,c}). */
export function looseInto(T,p,kind,items){
 for(const[i,o]of items.entries()){const turn=new T.Quaternion().setFromEuler(new T.Euler(o.rx||0,o.ry||0,o.rz||0));
  if(kind==='stone')p.add(stone(i+Math.round(o.sx*40),Math.max(o.sx,o.sz)>.7?4:3),{at:[o.x,o.y,o.z],size:[o.sx*1.9,o.sy*1.9,o.sz*1.9],turn,hex:o.c,kind:STONE,shade:.86+chance(i,4)*.28});
  else p.add(driftwood(i,o.sx,Math.max(o.sy,o.sz)*.62),{at:[o.x,o.y-.02,o.z],turn,hex:['#8f8371','#9a8d79','#857862'][i%3],shade:.9+chance(i,5)*.25,round:true});
 }
}
export function copeInto(T,p,cope){
 const inks=['#a8987f','#b3a288','#978a76','#a39377','#8d8676'];
 for(const c of cope)p.add(stone(c.k),{at:[c.x,c.y,c.z],size:[c.w,c.h*1.15,c.d],turn:new T.Quaternion().setFromEuler(new T.Euler(0,Math.atan2(-c.dir[1],c.dir[0])+c.yaw,c.lean,'YXZ')),hex:inks[Math.floor(chance(c.k,8)*inks.length)],kind:STONE,shade:.80+chance(c.k,9)*.34});
}
/** Capstone of a pier: a thick slab and a low worn pyramid on it. */
export function pierCap(T,p,{x,z,dir,y}){const turn=new T.Quaternion().setFromEuler(new T.Euler(0,Math.atan2(-dir[1],dir[0]),0));p.add(upright(square(1.20,.03),[[0,.97],[.03,1],[.13,1],[.16,.95]]),{at:[x,y,z],turn,hex:'#a89a82',kind:STONE,shade:.95});p.add(upright(square(1.0,.03),[[.15,1],[.24,.9],[.42,.18]]),{at:[x,y,z],turn,hex:'#a89a82',kind:STONE,shade:1.02});}
/** The timber arch over a way in, wide enough for a cart, the farm's name hanging under its beam. */
export function gateArch(T,p,{x,z,dir,ground,half=2.75,hex='#6d5238'}){
 const tops=[-1,1].map(s=>{const X=x+dir[0]*half*s,Z=z+dir[1]*half*s,y=ground(X,Z);return{X,Z,y,s};}),beam=Math.max(...tops.map(t=>t.y))+4.02;
 for(const t of tops){p.add(upright(roundish(.15,t.X+t.Z,11),[[-.5,1.12],[.4,1.04],[beam-t.y+.05,.92],[beam-t.y+.12,.6]]),{at:[t.X,t.y,t.Z],hex,round:true});p.add(upright(square(.62,.06),[[-.35,1],[.22,1],[.30,.82]]),{at:[t.X,t.y,t.Z],hex:'#a39a86',kind:STONE});
  const k=along(T,[t.X-dir[0]*t.s*.10,beam-.98,t.Z-dir[1]*t.s*.10],[t.X-dir[0]*t.s*.95,beam-.08,t.Z-dir[1]*t.s*.95]);p.add(plank(k.L,.13,.12,.015),{at:k.mid,turn:k.turn,hex});}
 const e=along(T,[x-dir[0]*(half+.75),beam,z-dir[1]*(half+.75)],[x+dir[0]*(half+.75),beam,z+dir[1]*(half+.75)]);p.add(plank(e.L,.27,.23,.03),{at:e.mid,turn:e.turn,hex});
 for(const s of[-1.15,1.15])p.add(plank(.022,.46,.022,.004),{at:[x+dir[0]*s,beam-.33,z+dir[1]*s],hex:'#3d3a36'});
 return{beam,signY:beam-.72,posts:tops.map(t=>[t.X,t.Z])};
}
const READ_NORMAL=/vec3 mapN = texture2D\( normalMap, vNormalMapUv \)\.xyz \* 2\.0 - 1\.0;/;
/** The photographed wall is a metre and a half wide; a second reading of it, half a tile on, hides that it repeats. */
export function wallMaterial(T,{map,normalMap}){
 const m=new T.MeshStandardMaterial({map,normalMap,normalScale:new T.Vector2(1.15,1.15),vertexColors:true,roughness:.95,metalness:0,envMapIntensity:.58});m.name='Barleyfold | dry stone';
 m.onBeforeCompile=sh=>{const chunk=T.ShaderChunk.normal_fragment_maps;if(!READ_NORMAL.test(chunk))throw Error('The normal step of three.js has changed');
  sh.fragmentShader=`float wallHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 float wallCloud(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(wallHash(i),wallHash(i+vec2(1.,0.)),f.x),mix(wallHash(i+vec2(0.,1.)),wallHash(i+vec2(1.)),f.x),f.y);}
 float wallOther=0.0;vec2 wallShift=vec2(.471,.333);
`+sh.fragmentShader.replace('#include <map_fragment>',`
  vec4 wallA=texture2D(map,vMapUv),wallB=texture2D(map,vMapUv+wallShift);wallOther=smoothstep(.44,.56,wallCloud(vMapUv*vec2(.62,.9))+(wallB.g-wallA.g)*.35);
  diffuseColor*=mix(wallA,wallB,wallOther);`)
   .replace('#include <normal_fragment_maps>',chunk.replace(READ_NORMAL,'vec3 mapN=mix(texture2D(normalMap,vNormalMapUv).xyz,texture2D(normalMap,vNormalMapUv+wallShift).xyz,wallOther)*2.0-1.0;'));};
 m.customProgramCacheKey=()=>TOWN_DRESS.profile+'-wall';return m;
}
/** Loads the four pictures. */
export async function loadTowns(T,{anisotropy=4,load=u=>new T.TextureLoader().loadAsync(u)}={}){
 const names=Object.keys(TOWN_DRESS.files),made=await Promise.all(names.map(n=>load(new URL(TOWN_DRESS.files[n],import.meta.url).href)));
 return Object.fromEntries(names.map((n,i)=>{const t=made[i];t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=anisotropy;t.colorSpace=/Lie/.test(n)?T.NoColorSpace:T.SRGBColorSpace;t.needsUpdate=true;return[n,t];}));
}
