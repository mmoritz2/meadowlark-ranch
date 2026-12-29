/* Reads a picture: who stands in it, how large, what they do, which hour and which weather. albums.mjs decides from this
   whether a picture is one of the sixty. What is hidden behind a barn or a hill does not count: the picture's own depth
   says how far one can see at any spot of it. */
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),MOST=512;
/** Sits right behind the drawing of the world and remembers where its depth lies. The passes behind it wipe that depth, so
    whoever needs it afterwards says `want` first and gets a small copy (a grid of distances) with the next picture. */
export function createDepthTap(){return {isPass:true,enabled:true,needsSwap:false,clear:false,renderToScreen:false,texture:null,want:null,setSize(){},dispose(){this.texture=null;},render(r,w,read){this.texture=read.depthTexture||this.texture;if(this.want&&this.texture){const f=this.want;this.want=null;f(r,this.texture,read.width,read.height);}}};}
/** arm(): the next picture leaves its depth here; distances(spots, camera): metres to what one sees there ([x, y], −1 to 1) */
export function createDepthReader(T,renderer,tap){
 let target=null,quad=null,W=0,H=0,buf=null;const cam=new T.OrthographicCamera(-1,1,1,-1,0,1),scene=new T.Scene();
 function make(){target=new T.WebGLRenderTarget(1,1,{type:T.UnsignedByteType,format:T.RGBAFormat,minFilter:T.NearestFilter,magFilter:T.NearestFilter,depthBuffer:false});
  const m=new T.ShaderMaterial({name:'Photo distances',uniforms:{tDepth:{value:null}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.0,1.0);}',
   fragmentShader:`#include <packing>\nvarying vec2 vUv;uniform sampler2D tDepth;void main(){gl_FragColor=packDepthToRGBA(min(texture2D(tDepth,vUv).x,0.999999));}`,depthTest:false,depthWrite:false,toneMapped:false,blending:T.NoBlending});
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,3,0,-1,-1,0,3,-1,0],3));g.setAttribute('uv',new T.Float32BufferAttribute([0,2,0,0,2,0],2));quad=new T.Mesh(g,m);quad.frustumCulled=false;scene.add(quad);}
 function copy(r,depth,w,h){if(!target)make();const k=Math.min(1,MOST/Math.max(w,h)),a=Math.max(1,Math.round(w*k)),b=Math.max(1,Math.round(h*k));if(a!==W||b!==H){W=a;H=b;target.setSize(W,H);buf=new Uint8Array(W*H*4);}
  const was=r.getRenderTarget(),u=quad.material.uniforms.tDepth;u.value=depth;r.setRenderTarget(target);r.render(scene,cam);r.readRenderTargetPixels(target,0,0,W,H,buf);u.value=null;r.setRenderTarget(was);}
 return {arm(){tap.want=copy;},distances(list,view){
   if(!buf)return list.map(()=>Infinity);const n=view.near,f=view.far;
   return list.map(p=>{const x=clamp(Math.floor((p[0]*.5+.5)*W),0,W-1),y=clamp(Math.floor((p[1]*.5+.5)*H),0,H-1),o=(y*W+x)*4,d=(buf[o]/16777216+buf[o+1]/65536+buf[o+2]/256+buf[o+3])/256;return d>.99999?Infinity:2*n*f/(f+n-(d*2-1)*(f-n));});},
  dispose(){target?.dispose();quad?.material.dispose();quad?.geometry.dispose();target=quad=buf=null;W=H=0;}};
}
const SIZE={bunny:.34,deer:1.35,sheep:.95,chicken:.42,duck:.34,bluebird:.16,turtle:.3};
export function createReport({G,reader,places,aside=null}){
 const T=G.THREE,H=G.horse,W=G.world,v=new T.Vector3(),w=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3();
 const under=(o,top)=>{for(;o;o=o.parent)if(o===top)return true;return false;},shown=o=>{if(aside?.has(o))return false;for(;o;o=o.parent)if(o.visible===false)return false;return true;};
 /** the bones of a body that can be seen, without those of somebody who sits on it */
 function bones(group,skip){const out=new Set();group?.traverseVisible?.(o=>{if(!o.isSkinnedMesh||skip&&under(o,skip))return;for(const q of o.skeleton.bones)out.add(q);});return [...out];}
 /** where a cloud of points lies in the picture */
 function box(points,cam){let x0=9,x1=-9,y0=9,y1=-9,back=0,near=Infinity,far=0,inside=0;
  for(const p of points){v.copy(p).applyMatrix4(cam.matrixWorldInverse);const d=-v.z;if(d<cam.near){back++;continue;}v.applyMatrix4(cam.projectionMatrix);x0=Math.min(x0,v.x);x1=Math.max(x1,v.x);y0=Math.min(y0,v.y);y1=Math.max(y1,v.y);near=Math.min(near,d);far=Math.max(far,d);if(Math.abs(v.x)<1&&Math.abs(v.y)<1)inside++;}
  if(near===Infinity)return null;return {x:(x0+x1)/2,y:(y0+y1)/2,x0,x1,y0,y1,tall:(y1-y0)/2,near,far,whole:!back&&x0>-1.01&&x1<1.01&&y0>-1.01&&y1<1.01,share:inside/points.length};}
 const at=(q,o)=>o.setFromMatrixPosition(q.matrixWorld);
 /** is at least a part of these points not hidden behind something? */
 function seen(points,cam,slack=1){const list=[],d=[];for(const p of points){v.copy(p).applyMatrix4(cam.matrixWorldInverse);const z=-v.z;if(z<cam.near)continue;v.applyMatrix4(cam.projectionMatrix);if(Math.abs(v.x)>.98||Math.abs(v.y)>.98)continue;list.push([v.x,v.y]);d.push(z);}
  if(!list.length)return 0;const far=reader.distances(list,cam);return far.filter((q,i)=>q>d[i]-slack).length/list.length;}
 const some=(list,n)=>list.length<=n?list:Array.from({length:n},(_,i)=>list[Math.floor(i*list.length/n)]);
 const row=k=>G.tables.BREEDS3.find(r=>r[0]===k);
 function horseRow(o,cam){
  if(!o.group||!shown(o.group))return null;at(o.group,w);if(w.distanceTo(cam.position)>140)return null;
  const map=o.rig?.boneMap,list=map?Object.values(map):bones(o.group,o.rider);if(!list.length)return null;const pts=list.map(q=>at(q,new T.Vector3())),m=box(pts,cam);if(!m||m.share<.12||m.tall<.02)return null;if(seen(some(pts,16),cam)<.3)return null;
  const by=n=>map?.[n]||list.find(q=>q.name===n),head=by('DEF-head')||list.find(q=>/head/i.test(q.name)),lip=by('DEF-lip_upperC')||by('DEF-jaw'),pelvis=by('DEF-pelvis')||list.find(q=>/pelvis|hips/i.test(q.name)),r=row(o.breed),opt=r?.[7]||{},mo=o.rig?.heroMotion,st=mo?.state;
  const s={kind:'horse',id:o.breed||'horse',breed:o.breed||null,name:o.name||'',mine:!!o.mine,foal:!!o.foal,wild:!!o.wild,x:m.x,y:m.y,tall:m.tall,near:m.near,whole:m.whole,does:mo?.action?.type||o.rig?.emote?.type||'',gait:String(mo?.mode||'').replace(/(Left|Right)$/,''),
   air:(o.up||0),fly:o.fly||0,wings:!!(opt.wings||opt.dragon||o.wings),dragon:!!(opt.dragon||o.dragon),magic:!!(opt.coat||opt.horn||opt.wings||opt.dragon),front:0,goes:0,head:0};
  if(head){at(head,a);if(lip){at(lip,b);const hx=b.x-a.x,hz=b.z-a.z,cx=cam.position.x-a.x,cz=cam.position.z-a.z,n=Math.hypot(hx,hz)*Math.hypot(cx,cz);s.front=n>1e-6?(hx*cx+hz*cz)/n:0;
    /* the head from the poll to the lips, as a share of the picture's height */
    const mid=a.clone().lerp(b,.5),d=-w.copy(mid).applyMatrix4(cam.matrixWorldInverse).z,long=Math.max(.2,a.distanceTo(b)*1.25);s.head=d>0?long*cam.projectionMatrix.elements[5]/(2*d):0;w.copy(mid).project(cam);if(Math.abs(w.x)>.9||Math.abs(w.y)>.95)s.head=0;}
   if(pelvis){const p=at(pelvis,b).project(cam).x;s.goes=at(head,a).project(cam).x-p;}}
  if(mo&&st?.gait==='stand')s.gait='';return s;
 }
 function horses(){const list=[],P=H.player,rig=H.RIG(),foot=G.onFoot?.on,mine=H.ridden(),pair=foot?G.onFoot.entity?.():null,kind=h=>h?.breed;
  const own=foot?{group:pair?.parts?.group,rig:pair?.rig||G.onFoot.horseActionTarget?.()}:{group:P.mesh,rig,rider:P.rider?.g};
  if(own.group)list.push({...own,mine:true,breed:kind(mine),name:mine?.name,foal:!!mine?.foal,wings:!!mine?.wings,dragon:!!mine?.dragon,up:(P.y||0)+(rig?.heroJumpExtra||0),fly:P.flying?P.y||0:0});
  const add=(e,o)=>{const g=e?.parts?.group||e?.group;if(!g||list.some(l=>l.group===g))return;list.push({group:g,rig:e.rig,rider:e.rider?.g,breed:e.rig?.profile?.breed||e.breed,...o,fly:e.sky||0});};
  const all=H.myHorses;for(const e of [...(H.herd?.()||[]),...(G.ranchSys?.barnHorses?.()||[])]){const h=all[e.idx];add(e,{breed:kind(h),name:h?.name,foal:!!h?.foal,wings:!!h?.wings});}
  for(const e of G.ranch?.standing?.()||[])add(e,{});const f=G.storyQuests?.foal?.();if(f)add(f,{foal:true});const wd=G.wild?.get?.();if(wd)add(wd,{wild:true});
  for(const h of G.worldPkg?.herds||[])for(const e of h.members||[])add(e,{wild:true,foal:!!e.foal,breed:e.breed});for(const e of Object.values(G.net?.remotes||{}))add(e,{rides:true,breed:e.breed});for(const e of W.visitors||[])add(e,{rides:true});
  return list;}
 function thing(o,cam,kind,id,tall,extra){if(!o||!shown(o))return null;at(o,w);if(w.distanceTo(cam.position)>60)return null;const s=o.getWorldScale(b).y||1,pts=[w.clone(),w.clone().setY(w.y+tall*s)],m=box(pts,cam);if(!m||m.share<.5)return null;if(!seen([w.clone().setY(w.y+tall*s*.6),pts[1]],cam,.5))return null;return {kind,id,x:m.x,y:m.y,tall:m.tall,near:m.near,whole:m.whole,...extra};}
 function body(group,cam,kind,id,extra){if(!group||!shown(group))return null;at(group,w);if(w.distanceTo(cam.position)>60)return null;const list=bones(group);if(!list.length)return thing(group,cam,kind,id,kind==='pet'?.45:1.7,extra);const pts=list.map(q=>at(q,new T.Vector3())),m=box(pts,cam);if(!m||m.share<.3||seen(some(pts,10),cam,.7)<.3)return null;return {kind,id,x:m.x,y:m.y,tall:m.tall,near:m.near,whole:m.whole,...extra};}
 /** everybody who is not the rider and the horse they ride: horses, riders, people and pets */
 function others(){const l=[];for(const h of horses())if(!h.mine){l.push(h.group);if(h.rider)l.push(h.rider);}for(const c of G.petComps?.()||[])l.push(c.parts?.group);for(const q of W.npcList||[])l.push(q.g);for(const q of [...(W.visitors||[]),...Object.values(G.net?.remotes||{})])l.push(q.parts?.group,q.rider?.g);return [...new Set(l.filter(Boolean))];}
 /** the picture that is on the canvas right now */
 return {others,read({camera:cam,shape='wide',look='none',frame='',soft=0}={}){
  cam.updateMatrixWorld(true);const P=H.player,see=[],put=o=>{if(o)see.push(o);},foot=!!G.onFoot?.on;
  for(const h of horses())put(horseRow(h,cam));
  put(body(foot?G.onFoot.walker?.():P.rider?.g,cam,'rider','me',{}));
  for(const c of G.petComps?.()||[])put(body(c.parts?.group,cam,'pet',c.key,{}));
  for(const q of W.npcList||[])if(q.g)put(body(q.g,cam,'person',q.def?.id,{name:q.def?.name}));
  for(const q of [...(W.visitors||[]),...Object.values(G.net?.remotes||{})])if(q.rider?.g)put(body(q.rider.g,cam,'person','rider',{rides:true}));
  for(const c of W.critters||[])put(thing(c.p?.group,cam,'animal',c.key,SIZE[c.key]||.4));for(const q of W.turtles||[])put(thing(q.g,cam,'animal','turtle',SIZE.turtle));
  const day=G.time.dayT(),elev=-12+66*(.5-.5*Math.cos(day*Math.PI*2)),sky=G.time.skyNow(),ground=W.groundH(cam.position.x,cam.position.z),dir=cam.getWorldDirection(new T.Vector3());
  const top=[];for(let i=0;i<9;i++)for(const y of [.94,.6])top.push([-.9+i*.225,y]);const open=reader.distances(top,cam).filter(d=>d>1500).length/top.length;
  let sun=null;if(W.sunDir&&elev>-2){v.copy(W.sunDir).multiplyScalar(900).add(cam.position).applyMatrix4(cam.matrixWorldInverse);if(v.z<0){v.applyMatrix4(cam.projectionMatrix);if(Math.abs(v.x)<1.05&&Math.abs(v.y)<1.05)sun={x:v.x,y:v.y};}}
  /* the saddle, and the flower that stands nearest */
  let saddle=0;{const rig=foot?G.onFoot.entity?.()?.rig:H.RIG(),q=rig?.boneMap?.[rig.profile?.nativeSeatBone||'DEF-spine_02'];if(q&&rig.unsaddled!==true){at(q,w);w.y+=.12;const d=w.distanceTo(cam.position);v.copy(w).project(cam);if(v.z<1&&Math.abs(v.x)<.6&&Math.abs(v.y)<.7&&seen([w.clone()],cam,.9))saddle=.62*cam.projectionMatrix.elements[5]/(2*d);}}
  const o={see,cam:{high:cam.position.y-ground,down:-dir.y,lens:cam.fov,far:Math.hypot(cam.position.x,cam.position.z)},day,elev,rain:sky==='rain',snow:!!G.hoofPrints?.white?.(P.pos.x,P.pos.z),stars:elev<-6&&open>.12,sky:open,bow:sky==='rainbow'&&places.bow(cam,box),region:W.regionAt?.(cam.position.x,cam.position.z)?.id||'',shape,look,frame,soft,foot,sun,saddle,flower:places.flower(cam,box,pts=>seen(pts,cam,.25)),places:[]};
  o.places=places.list.filter(p=>{try{return p.see({cam,box,seen:(pts,s)=>seen(pts,cam,s),o});}catch(e){return false;}}).map(p=>p.id);return o;
 }};
}
