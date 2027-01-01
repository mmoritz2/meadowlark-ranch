/* The stall as a place: your horse's own stall and the barn aisle in front of it, in a picture of its own beside the game's.
 * It never draws with the ranch's renderer and never borrows one of its materials. It knows nothing about menus either:
 * assets/features/stall-menu.js tells it what to show and is told what is pointed at. */
import * as THREE from 'three';
import {V,rng,createMaterials,texturesReady,tex} from './kit.mjs?v=stall-menu-3';
import {barnSteps,buildView,strawH,slotX,L,SUN} from './barn.mjs?v=stall-menu-3';
import {bladeGeometry,strawMaterial,strawSteps,bakeStraw} from './straw.mjs?v=phone-memory-1';
import {createPost} from './post.mjs?v=phone-memory-1';
import {createStable,lookOf} from './horses.mjs?v=light-1';
import {createPictureStrips,plainPicture} from '../picture-strips.mjs?v=quick-load-1';
import {createPictureKeeper} from '../picture-press.mjs?v=hair-cuts-1';
import {paintPictures} from '../picture-painter.mjs?v=quick-colours-1';
import {ownsItsObjects} from '../drawn-once.mjs?v=phone-memory-1';
import {smallMemory} from '../small-memory.mjs?v=light-1';
import {thingSteps,hangTack,hangSteps,doorPlate,buildNest,buildBlanket} from './props.mjs?v=stall-photos-1';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2,mod=(a,n)=>((a%n)+n)%n;
const TALL=1.94,PET=V(-.18,0,-1.18);

/* env: {G, calm, soft (fewer pixels, for phones and Medium), pause() between steps, hurry() (somebody waits for the picture), hover(id), pick(id), tag, tooSlow(), lost()} */
export async function createStage(canvas,env){
 const {G}=env,soft=!!env.soft,pause=env.pause;
 const shape=()=>innerHeight<=500&&innerWidth>innerHeight?'phone':innerWidth<innerHeight*.85?'tall':'wide';
 const renderer=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'});
 if(!renderer.capabilities.isWebGL2||!renderer.extensions.has('EXT_color_buffer_float')&&!renderer.extensions.has('EXT_color_buffer_half_float'))throw new Error('no float targets');
 const giveBack=ownsItsObjects(renderer),gone=new AbortController(),here={signal:gone.signal},keeper=createPictureKeeper({renderer,halve:smallMemory()?.halve||0});paintPictures(renderer);renderer.setPixelRatio(1);renderer.toneMapping=THREE.NoToneMapping;/* the lens (post.mjs) writes the finished colours itself: said here too, so that no shader is made ahead for the wrong kind of picture and then made again */renderer.outputColorSpace=THREE.LinearSRGBColorSpace;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.compare=/sampler2DShadow/.test(THREE.ShaderChunk.shadowmap_pars_fragment);/* the game's own shadow filter (world-shadow-filter.js) wants depth maps it can compare */renderer.setClearColor(0x000000,1);renderer.info.autoReset=false;
 canvas.addEventListener('webglcontextlost',e=>{if(gone.signal.aborted)return;e.preventDefault();stop();env.lost();});
 renderer.debug.checkShaderErrors=location.search.includes('qa');const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(46,16/9,.05,60);
 const {M}=createMaterials();
 /* the graphics card draws the ranch as well: it gets one piece of work from here at a time, and the next when that is done */
 async function drained(){const gl=renderer.getContext(),f=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush();for(const t=performance.now();f&&performance.now()-t<1500&&gl.getSyncParameter(f,gl.SYNC_STATUS)!==gl.SIGNALED;)await new Promise(r=>setTimeout(r,8));gl.deleteSync(f);await pause();}
 /* a big picture goes up in strips, one a frame, unless somebody waits for the stall (then in one piece, which is sooner done) */
 const early=env.early||(async f=>f()),strips=G.picturesAhead?.state.strips?createPictureStrips({renderer}):null,big=t=>typeof ImageBitmap!=='undefined'&&t.image instanceof ImageBitmap&&t.version>0&&plainPicture(t)&&t.image.width*t.image.height>=512*1024;
 async function send(t){try{if(strips&&!env.hurry?.()&&big(t))await strips.fill(t,t.image,()=>!env.hurry?.()&&t.image.width>0);await early(()=>renderer.initTexture(t));if(t.userData.unpacked){t.userData.unpacked=false;t.image.close();}}catch(e){}await drained();}
 const steps=async w=>{let q;while(!(q=w.next()).done)await pause();return q.value;};
 const {own,row,end}=await steps(barnSteps(M));scene.add(own,row,end);row.visible=end.visible=false;
 const view=buildView(tex);scene.add(view);await pause();

 /* ---- light: low morning sun through the barn, soft sky in the doorway, a warm room ----------------- */
 const sun=new THREE.DirectionalLight(0xffc98a,11);scene.add(sun,sun.target);sun.castShadow=true;sun.shadow.mapSize.setScalar(soft?1024:2048);{const c=sun.shadow.camera;c.near=.5;c.far=30;c.top=3.6;c.bottom=-2.6;sun.shadow.bias=-.0006;sun.shadow.normalBias=soft?.02:.012;}
 const spot=(c,i,angle,shadow)=>{const s=new THREE.SpotLight(c,i,0,angle,1,2);scene.add(s,s.target);if(shadow){s.castShadow=true;s.shadow.mapSize.set(shadow,shadow);s.shadow.bias=-.0008;s.shadow.normalBias=.02;s.shadow.camera.near=.2;s.shadow.camera.far=14;}return s;};
 const door=spot(0xd6e4ff,9,1.35,0),key=spot(0xffe8cd,34,.95,soft?512:1024),glow=spot(0xffd09a,0,.5,0),lamp=new THREE.PointLight(0xffa45a,5,9,2);scene.add(lamp);
 /* the same four lamps serve both places; only where they hang changes, so nothing has to be compiled again */
 const STALL={sun:[0,1,-1.2,5.2],door:[[-1.19,1.55,-2.25],[-.35,.75,.6],9,1.35],key:[[-1.6,2.55,2.2],[.4,1.1,-1.2],34,.95],lamp:[[1.6,2.0,-3.9],4.5]};
 const aisleLight=x=>({sun:[x*.6,1,-3.6,7.2],door:[[x-3.5,1.9,-4.9],[x+.6,1.35,-4.3],62,.5],key:[[x-1.5,2.85,-2.45],[x+.25,1.4,-5.1],24,.85],lamp:[[x+2.4,2.6,-3.5],6]});
 function light(r){sun.target.position.set(r.sun[0],r.sun[1],r.sun[2]);sun.position.copy(sun.target.position).addScaledVector(SUN,-13);const c=sun.shadow.camera;c.left=-r.sun[3];c.right=r.sun[3];c.updateProjectionMatrix();
  for(const [l,q] of[[door,r.door],[key,r.key]]){l.position.set(...q[0]);l.target.position.set(...q[1]);l.intensity=q[2];l.angle=q[3];}lamp.position.set(...r.lamp[0]);lamp.intensity=r.lamp[1];lamp.userData.k=r.lamp[1];sun.shadow.needsUpdate=key.shadow.needsUpdate=true;}
 sun.shadow.autoUpdate=key.shadow.autoUpdate=false;light(STALL);
 const aside=(o,cam)=>Promise.race([compiled(o,cam,o),new Promise(r=>setTimeout(r,2500))]).catch(()=>{});
 /* reflections: a dark timber room with one bright door and a high window behind you */
 {const s=new THREE.Scene(),box=(c,w,h,d,p,k=1)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(k),side:THREE.DoubleSide}));m.position.set(...p);s.add(m);};
  box(0x4a3522,9,5,9,[0,1.2,0],.42);box(0x8a6a38,8,.1,8,[0,-1.2,0],.8);box(0x2a1f15,8,.1,8,[0,3.2,0],.6);box(0xfff0d8,1.3,2.5,.1,[-1.4,.7,-4.2],16);box(0xf2ead8,3.4,1.7,.1,[-1.6,1.7,4.1],5);box(0xffb469,.35,.35,.35,[2.7,1.6,-3.6],9);
  /* three shaders are needed for it (the room, the empty box round it, the blur): made ahead, off to the side. Waiting for them in one go held the ranch for a third of a second. */
  const g=new THREE.PMREMGenerator(renderer),eye=new THREE.PerspectiveCamera(90,1,.1,20),alone=(geo,mat)=>{const r=new THREE.Scene();r.add(new THREE.Mesh(geo,mat));return r;};
  const round=new THREE.MeshBasicMaterial({name:'PMREM.Background',side:THREE.BackSide,depthWrite:false,depthTest:false}),cube=new THREE.BoxGeometry();let first=null;
  await aside(s,eye);await pause();await aside(alone(cube,round),eye);await pause();
  if(g._setSize&&g._allocateTargets){g._setSize(256);first=g._allocateTargets();if(g._blurMaterial&&g._lodPlanes[0])await aside(alone(g._lodPlanes[0],g._blurMaterial),new THREE.OrthographicCamera());await pause();}
  scene.environment=g.fromScene(s,.03,.1,20).texture;await drained();g.dispose();first?.dispose();round.dispose();cube.dispose();s.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});}
 await pause();
 const post=createPost(renderer,{samples:soft?2:4,sunSize:soft?1024:2048});

 /* ---- straw and things ------------------------------------------------------------------------------- */
 M.strawBed=await bakeStraw(renderer,{pause,compiled:aside});await pause();M.bale=await bakeStraw(renderer,{aligned:true,seed:8,n:8000,pause,compiled:aside});await pause();
 const blade=bladeGeometry(),strawMat=strawMaterial(),inStall=[],k=soft?.55:1;
 {const n=30,geo=new THREE.PlaneGeometry(L.XR-L.XL,L.ZR-L.ZF,n*2,n*2);geo.rotateX(-Math.PI/2);geo.translate((L.XR+L.XL)/2,0,(L.ZR+L.ZF)/2);const p=geo.attributes.position,uv=geo.attributes.uv;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);p.setY(i,strawH(x,z)-.012);uv.setXY(i,x*.86,-z*.86);}geo.computeVertexNormals();
  const bed=new THREE.Mesh(geo,M.strawBed);bed.receiveShadow=true;bed.name='bed';scene.add(bed);
  const mine=m=>{inStall.push(m);scene.add(m);};
  for(let part=0;part<3;part++){mine(await steps(strawSteps(Math.round(5000*k),(i,r)=>{const x=L.XL+.03+r()*(L.XR-L.XL-.06),z=L.ZF+.02+Math.pow(r(),.9)*(L.ZR-L.ZF-1.2),pit=(r()-.5)*.7*(r()<.25?1.5:.55);return {p:V(x,strawH(x,z)+r()*.02+Math.abs(pit)*.03,z),yaw:r()*6.283,pitch:pit,roll:r()*6,len:.10+r()*r()*.30,w:.0034+r()*.0036};},strawMat,blade,{seed:5+part*31})));await pause();}
  mine(await steps(strawSteps(Math.round(2600*k),(i,r)=>{const x=L.XL+.1+r()*(L.XR-L.XL-.2),z=L.ZF+.05+r()*3.2;return {p:V(x,strawH(x,z)+.02+r()*.03,z),yaw:r()*6.283,pitch:(r()-.5)*1.5,roll:r()*6,len:.09+r()*.20,w:.0036+r()*.0036};},strawMat,blade,{seed:14,cast:true})));await pause();
  /* blown about in the aisle: heaped along both sides, trodden thin down the middle. The row's share repeats with it. */
  const loose=(x0,x1,n,seed)=>steps(strawSteps(Math.round(n*k),(i,r)=>{const x=x0+r()*(x1-x0),edge=r()<.6,z=edge?(r()<.5?L.ZF-.05-r()*r()*.6:L.ZB+.05+r()*r()*.6):L.ZB+r()*3.2;return {p:V(x,.012+r()*.012,z),yaw:r()*6.283,pitch:(r()-.5)*.12,roll:r()*6,len:.07+r()*r()*.26,w:.003+r()*.003};},strawMat,blade,{seed}));
  scene.add(await loose(-5,L.SEAM,2500,9));await pause();const two=await loose(L.SEAM,L.SEAM+L.TWO,1560,10);for(let i=0;i<L.PAIRS;i++){const q=i?two.clone():two;if(i){q.geometry=two.geometry;q.position.x=i*L.TWO;}row.add(q);}}
 await pause();
 const things=await steps(thingSteps({scene,M,strawMat,blade}));
 const pickBox=(id,p,s,at)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(...s),new THREE.MeshBasicMaterial());m.position.set(...p);m.visible=false;scene.add(m);m.updateMatrixWorld(true);things[id]={id,pick:m,at:V(...(at||p))};};
 pickBox('ride',[-1.19,1.15,L.ZF-.02],[1.0,2.2,.05],[-1.19,1.35,L.ZF]);pickBox('horses',[1.7,1.9,L.ZF-.05],[1.7,.95,.06],[1.9,2.0,L.ZF-2]);pickBox('pets',[PET.x,strawH(PET.x,PET.z)+.24,PET.z],[.52,.52,.48],[PET.x,strawH(PET.x,PET.z)+.30,PET.z]);
 const blanket=buildBlanket(M,{at:PET,strawH});scene.add(blanket);hangTack(things,null);
 await texturesReady(send);
 /* the sun's picture of the building: how large each thing is, and the plain colour it is drawn in, are made ready before */
 {const all=[],kinds=new Map(),flat=new THREE.MeshBasicMaterial({side:THREE.DoubleSide});scene.traverse(o=>{if(!o.isMesh)return;all.push(o);const k=(o.isInstancedMesh?'i':'')+(o.isSkinnedMesh?'s':'')+(o.receiveShadow?'r':'');if(!kinds.has(k))kinds.set(k,o);});
  for(let i=0;i<all.length;i++){const o=all[i];if(o.frustumCulled){if(o.isInstancedMesh){if(!o.boundingSphere)o.computeBoundingSphere();}else if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();}if(i%8===7)await pause();}
  for(const o of kinds.values()){const own=o.material,v=o.visible;let p;o.material=flat;o.visible=true;try{p=compiled(o);}catch(e){}finally{o.material=own;o.visible=v;}await Promise.race([p,new Promise(r=>setTimeout(r,2500))]);await pause();}
  view.visible=false;const hid=row.visible;row.visible=true;post.bakeSun(scene,SUN,V(-.4,1.4,-2.6),[8,3.6],26,flat);row.visible=hid;view.visible=true;await pause();}

 /* dust: a few hundred specks that only show where the sun finds them */
 const motes=(()=>{const N=soft?260:520,r=rng(4),p=new Float32Array(N*3),q=new Float32Array(N);for(let i=0;i<N;i++){p[i*3]=-2+r()*4.6;p[i*3+1]=r()*2.3;p[i*3+2]=-5.2+r()*6.2;q[i]=r();}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('seed',new THREE.BufferAttribute(q,1));
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{t:{value:0},h:{value:900},tSun:{value:post.sun.depth},sunM:{value:post.sun.matrix}},
   vertexShader:`attribute float seed;uniform float t,h;uniform sampler2D tSun;uniform mat4 sunM;varying float a;void main(){float s=seed*6.283;vec3 p=position+vec3(sin(t*.11+s*3.)*.22+sin(t*.31+s)*.05,sin(t*.07+s*5.)*.18+sin(t*.23+s*2.)*.04,cos(t*.09+s*7.)*.22);
    vec4 q=sunM*vec4(p,1.);vec3 c=q.xyz*.5+.5;float lit=step(c.z-.002,texture2D(tSun,c.xy).r);vec4 v=viewMatrix*vec4(p,1.);float z=-v.z;a=lit*(.35+.65*fract(seed*17.))*smoothstep(.35,.9,z)*(.7+.3*sin(t*1.7+s*9.));float sz=(.0032+.0045*fract(seed*31.))*h*1.18/z;a*=min(1.,sz*sz/3.);gl_PointSize=max(1.5,sz);gl_Position=projectionMatrix*v;}`,
   fragmentShader:'varying float a;void main(){vec2 d=gl_PointCoord-.5;float k=smoothstep(.5,.1,length(d));gl_FragColor=vec4(vec3(1.,.80,.52)*a*k*1.5,1.);}'});
  const o=new THREE.Points(g,m);o.frustumCulled=false;o.name='motes';o.renderOrder=5;scene.add(o);return o;})();

 /* ---- the camera ------------------------------------------------------------------------------------------ */
 const HOME=()=>({phone:{p:V(-.52,1.62,1.62),t:V(-.84,1.22,-2.4),fov:43},tall:{p:V(.02,1.62,2.0),t:V(.30,.62,-1.4),fov:60},wide:{p:V(-.5,1.60,1.8),t:V(-.5,1.10,-2.4),fov:46}})[shape()];
 const AISLE=p=>{const x=slotX(p);return {phone:{p:V(x-1.95,1.62,-3.15),t:V(x+2.2,1.26,-5.05),fov:42},tall:{p:V(x-1.55,1.66,-2.85),t:V(x+.24,.66,-5.2),fov:58},wide:{p:V(x-2.0,1.62,-3.0),t:V(x+2.2,1.14,-4.86),fov:46}}[shape()];};
 /* where you lean to look at one thing before its screen opens */
 const CLOSE={map:()=>({p:V(-.42,1.62,-.98),t:V(-.33,1.55,-2.1)}),tack:()=>({p:V(-.52,1.50,-.36),t:V(-.27,1.14,-1.74)}),shop:()=>({p:V(-.30,1.22,-.55),t:V(.26,.42,-1.75)}),journey:()=>({p:V(-.86,1.12,-.18),t:V(-.78,.40,-1.0)}),club:()=>({p:V(-.02,1.98,-1.02),t:V(.14,1.93,-2.1)}),breeding:()=>({p:V(-.46,1.96,-1.12),t:V(-.42,1.97,-2.1)}),pets:()=>({p:V(-.36,.98,.12),t:V(PET.x,.42,PET.z)}),ride:()=>({p:V(-1.19,1.60,-1.55),t:V(-1.95,1.45,-6)})};
 const S={view:'stall',time:0,mx:0,my:0,cx:0,cy:0,focus:1.7,lens:2.2,lensTo:2.2,shade:1,shadeTo:1,fade:1,fadeTo:1,q:1,slow:0,avg:16,floor:50,dust:.08,hover:null,lit:null,hl:0,nuzzle:0,flying:null,running:false,herd:[],sel:0,v:0,base:-1,dirty:true,err:0,back:0,calm:0};
 const pose={...HOME()};const right=V(),up=V(0,1,0),fwd=V(),aim=V(),tmp=V(),eye=V();
 function fly(points,dur,on,done){if(env.calm())dur=.001;const P=[pose.p.clone(),...points.map(q=>q.p)],T=[pose.t.clone(),...points.map(q=>q.t)],last=points.at(-1),f0=pose.fov;
  const cp=new THREE.CatmullRomCurve3(P,false,'centripetal'),ct=new THREE.CatmullRomCurve3(T,false,'centripetal');setHover(null);S.flying?.done?.();
  return new Promise(ok=>{S.flying={t:0,dur,step(q){const e=ease(q);points.length>1?(cp.getPointAt(e,pose.p),ct.getPoint(e,pose.t)):(pose.p.lerpVectors(P[0],P[1],e),pose.t.lerpVectors(T[0],T[1],e));pose.fov=f0+((last.fov||f0)-f0)*e;on?.(q);},done(){S.flying=null;pose.p.copy(last.p);pose.t.copy(last.t);pose.fov=last.fov||f0;on?.(1);done?.();ok();}};});}
 const settle=q=>{S.flying=null;pose.p.copy(q.p);pose.t.copy(q.t);pose.fov=q.fov;};

 /* ---- who lives here ------------------------------------------------------------------------------------- */
 const stable=createStable(G,{softHair:true,pause}),actors=new Map(),plates=new Map(),nests=new Map();let me=null,mePending=null;
 const isEgg=h=>!!h.egg;
 const keyOf=(h,ridden)=>lookOf(G,h,ridden);
 async function ensure(h,{ridden=false,still}={}){const old=actors.get(h.id),want=keyOf(h,ridden);if(old&&old.key===want&&!old.gone)return old;
  const act=await stable.build(h,{ridden,still});if(!act)return null;if(old)old.free();const now=actors.get(h.id);if(now&&now!==old){act.free();return now;}
  act.holder.visible=false;scene.add(act.holder);act.used=S.time;actors.set(h.id,act);act.ridden=ridden;warm(act);return act;}
 /* the first look at a new horse must not stop the picture: its drawing recipes are made ready before it steps in */
 /* three.js's own compileAsync trips over a material that is let go while it waits (a pet or horse swapped quickly) */
 function compiled(o,cam=camera,room=scene){const left=renderer.compile(o,cam,room),rest=()=>{for(const m of left){const p=renderer.properties.get(m).currentProgram;if(!p||!p.program||p.isReady())left.delete(m);}return left.size;};
  return rest()?new Promise(done=>{const look=()=>rest()?setTimeout(look,12):done();setTimeout(look,4);}):Promise.resolve();}
 function warm(act){act.ready=false;const v=act.holder.visible;act.holder.visible=true;let p;try{p=compiled(act.holder);}catch(e){p=Promise.resolve();}act.holder.visible=v;Promise.race([p,new Promise(r=>setTimeout(r,1200))]).then(()=>{act.ready=true;S.dirty=true;},()=>{act.ready=true;S.dirty=true;});}
 /* a taller horse stands further back and bows a little more; the high-necked one most of all, or his ears leave the picture. A dragon has horns above them */
 const ABOVE={antlers:.46,kirin:.40,moon:.38,coral:.26,amber:.14},EARS={poitou:.20,mule:.20},above=a=>a.above??=ABOVE[G.tables.BREEDS3.find(b=>b[0]===a.h?.breed)?.[7]?.crown]||EARS[a.h?.breed]||0;   // what stands up over the head wants its place in the picture
 const backOf=a=>clamp((a.tall-TALL)*1.5+(a.rig.profile?.akhalBody?.22:0)+(a.rig.profile?.dragonLook?.28:0),0,.75)+above(a),bowOf=a=>.56+backOf(a)*(a.rig.profile?.akhalBody?.62:.5);
 function standInStall(a){const back=backOf(a);a.holder.position.set(1.17+back*.35,.10,-.50-back);a.holder.rotation.y=Math.atan2(-.9,.42);a.holder.scale.setScalar(a.tall>2.7?2.7/a.tall:1);a.look.bow=bowOf(a);a.every=1;if(shape()==='tall'){a.holder.position.x-=.02;}}
 function standInRow(a,p){const small=a.tall<1.55,proud=a.rig.profile?.akhalBody?1:0;a.holder.scale.setScalar(a.tall>2.25?2.25/a.tall:1-.05*proud);a.holder.position.set(slotX(p)-.05*proud,small?.26:.05-.03*proud,L.ZB-(small?.62:.80+.20*proud));a.holder.rotation.y=(mod(p,2)?-.06:-.14);a.look.bow=small?.06:.34+.16*proud+.10*mod(p,2);}   // a broad chest and a high head need room behind the door
 const roll=()=>S.herd.length>4,at=v=>roll()?S.herd[mod(v,S.herd.length)]:S.herd[v]||null;
 const ahead=soft?1:2;
 /* put everybody who is loaded where they belong for what is on screen now */
 function arrange(){S.dirty=false;const seen=new Set();
  if(S.view==='stall'){for(const m of inStall)m.visible=true;row.visible=true;end.visible=false;for(const c of row.children)c.visible=c.position.x===0;
   if(me){standInStall(me);me.holder.visible=true;seen.add(me);}
   if(!soft&&S.herd.length>1){const h=S.herd.find(x=>x.id!==me?.id&&!isEgg(x)&&actors.has(x.id)),n=h&&actors.get(h.id);if(n&&n.ready){standInRow(n,0);n.holder.visible=true;n.every=4;seen.add(n);}}
   for(const p of plates.values())p.visible=false;for(const n of nests.values())n.visible=false;
  }else{for(const m of inStall)m.visible=false;row.visible=end.visible=true;for(const c of row.children)c.visible=true;const now=new Set(),nestNow=new Set();
   for(let v=S.v-2;v<=S.v+4;v++){const p=v-S.base,h=at(v);if(!h||p<0||p>8)continue;
    if(v<=S.v+3&&v>=S.v-1){let q=plates.get(h.id);if(!q||q.userData.name!==h.name){if(q){q.removeFromParent();q.userData.free();}q=doorPlate(M,h.name||'Horse',0,L.ZB+.075);q.userData.name=h.name;plates.set(h.id,q);scene.add(q);}q.position.x=slotX(p);q.visible=true;now.add(q);}
    if(isEgg(h)){let n=nests.get(h.id);if(!n){n=buildNest(M,h);nests.set(h.id,n);scene.add(n);}n.position.set(slotX(p),0,L.ZB-.42);n.visible=true;nestNow.add(n);continue;}
    const a=actors.get(h.id);if(a&&a.ready&&v>=S.v-1&&v<=S.v+ahead+1){standInRow(a,p);a.holder.visible=true;a.every=v===S.v?1:2;seen.add(a);}}
   for(const [id,q] of plates){if(!now.has(q)){q.visible=false;if(plates.size>9){q.removeFromParent();q.userData.free();plates.delete(id);}}}
   for(const [id,n] of nests)if(!nestNow.has(n)){n.visible=false;if(nests.size>5){n.removeFromParent();n.userData.free();nests.delete(id);}}
  }
  for(const a of actors.values()){if(seen.has(a))a.used=S.time;else a.holder.visible=false;}
  const spare=[...actors.values()].filter(a=>!seen.has(a)&&a!==me).sort((a,b)=>a.used-b.used);while(actors.size>6&&spare.length){const a=spare.shift();actors.delete(a.id);a.free();}
  sun.shadow.needsUpdate=key.shadow.needsUpdate=true;}
 /* the horse you look at first, then its neighbours, one at a time */
 let loading=0;
 async function fill(){const turn=++loading,still=()=>turn===loading&&S.running;
  for(const d of[0,1,-1,2].filter(d=>d<=ahead)){const h=at(S.v+d);if(!h||isEgg(h)){S.dirty=true;continue;}if(!still())return;if(!actors.has(h.id)||actors.get(h.id).key!==keyOf(h,h.id===S.riddenId)){try{const a=await ensure(h,{ridden:h.id===S.riddenId,still});if(a&&h.id===S.riddenId)me=a;}catch(e){console.warn('stall horse',h.breed,e);}S.dirty=true;await new Promise(r=>setTimeout(r,90));}}}
 async function setRidden(h){S.riddenId=h?h.id:null;if(!h||isEgg(h)){me=null;hangTack(things,null);S.dirty=true;return;}
  const was=me,want=keyOf(h,true);if(was&&!was.gone&&was.id===h.id&&was.key===want)return;
  const job=mePending=ensure(h,{ridden:true});const a=await job;if(mePending!==job)return;if(a){me=a;if(was&&was!==a&&!was.gone&&was.ridden){actors.delete(was.id);was.free();}standInStall(me);for(let i=0;i<5;i++)stable.tick(me,.1,i*.1,camera.position,true);if(!S.running)await pause();G.horse.finishGrooms();try{G.tackCollectionModels.update(me.rig,0);}catch(e){}if(S.running)hangTack(things,me);else{await pause();await steps(hangSteps(things,a));if(me!==a)hangTack(things,me);}}S.dirty=true;}

 /* ---- the pet in the straw: the game's own animal, sitting or lying where the blanket was ------------------ */
 let pet=null,petKey=null;
 async function setPet(k){if(k===petKey)return;petKey=k;if(pet){pet.free();pet=null;}blanket.visible=true;S.dirty=true;if(!k)return;
  let made=null;
  try{const inst=await G.petModels?.realInstance?.(k);if(inst){if(petKey!==k){inst.dispose();return;}const h=inst.dims?.h||inst.dims?.height||.5,sit=inst.has('sit')?'sit':inst.has('lie')?'lie':inst.pick('sit')||'idle';let t=0;inst.update(.01,{w:{[sit]:1},snap:true});
    /* the dogs' sitting clip only folds the legs; leaned back as well, they really sit */
    const seat=new THREE.Group();seat.add(inst.root);seat.rotation.x=sit==='sit'&&(k==='dog'||k==='corgi')?-.74:0;
    /* the lowest point of the posed animal rests on the ground */
    seat.updateMatrixWorld(true);const lie=new THREE.Box3();seat.traverse(o=>{if(!o.isMesh||!o.visible)return;o.skeleton?.update();const n=o.geometry.attributes.position.count,st=Math.max(1,Math.floor(n/1500));for(let i=0;i<n;i+=st)lie.expandByPoint(o.getVertexPosition(i,tmp).applyMatrix4(o.matrixWorld));});if(!lie.isEmpty())seat.position.set(-(lie.min.x+lie.max.x)/2,-lie.min.y,-(lie.min.z+lie.max.z)/2);
    const wide=lie.isEmpty()?0:Math.max(lie.max.x-lie.min.x,lie.max.z-lie.min.z);
    made={root:seat,h,wide,sits:sit!=='idle',tick(dt,tm){t+=dt;inst.update(dt,{w:{[sit]:1}});tmp.copy(camera.position).sub(pet.group.position);let y=Math.atan2(tmp.x,tmp.z)-pet.group.rotation.y;y=Math.atan2(Math.sin(y),Math.cos(y));const w=Math.sin(tm*.31)>-.2?1:.25;pet.yaw=(pet.yaw||0)+(clamp(y,-.8,.8)*w-(pet.yaw||0))*(1-Math.exp(-dt*2.2));inst.look?.(pet.yaw,.10*w);},free(){inst.dispose();}};}}catch(e){console.warn('stall pet',k,e&&e.message);}
  if(!made&&petKey===k)try{const P=G.petModels.make(k,G.pets.cfg(k)),copies=[];P.group.traverse(o=>{if(!o.isMesh)return;const one=m=>{const c=m.clone();if(Object.prototype.hasOwnProperty.call(m,'onBeforeCompile'))c.onBeforeCompile=m.onBeforeCompile;if(Object.prototype.hasOwnProperty.call(m,'customProgramCacheKey'))c.customProgramCacheKey=m.customProgramCacheKey;copies.push(c);return c;};o.material=Array.isArray(o.material)?o.material.map(one):one(o.material);});
    const box=new THREE.Box3().setFromObject(P.group);P.group.position.y-=box.min.y;made={root:P.group,h:box.max.y-box.min.y,sits:false,tick(){},free(){copies.forEach(c=>c.dispose());}};}catch(e){console.warn('stall pet',k,e&&e.message);}
  if(!made||petKey!==k)return;
  const g=new THREE.Group();g.name='pet';g.add(made.root);made.root.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;o.frustumCulled=false;}});const size=Math.min(clamp(.50/made.h,.8,1.25),Math.max(.5,.95/(made.wide||.5)));g.scale.setScalar(size);g.position.set(PET.x,strawH(PET.x,PET.z)+.034,PET.z);g.rotation.y=made.sits?.72:.42;scene.add(g);
  pet={group:g,tick:made.tick,free(){g.removeFromParent();made.free();}};things.pets.at.y=g.position.y+Math.min(.5,made.h*size)*.7;blanket.visible=true;S.dirty=true;
  try{compiled(g);}catch(e){}}

 /* ---- walking about --------------------------------------------------------------------------------------- */
 const setHover=id=>{if(id===S.hover)return;S.hover=id;canvas.style.cursor=id?'pointer':'';if(id&&id!=='me')S.lit=id;env.hover(id);};
 const headAt=(a=me)=>a&&a.head?tmp.setFromMatrixPosition(a.head.matrixWorld).clone():V(.6,1.7,-.2);
 function rebase(need=0){/* keep the shown place at one of two spots in the row; one repeat is two stalls */
  let p=S.v-S.base;const from=p;while(p>2)p-=2;while(p<1+need)p+=2;if(p===from)return;const by=(p-from)*L.W;S.base=S.v-p;pose.p.x+=by;pose.t.x+=by;S.dirty=true;}
 function toStall(){S.view='stall';settle(HOME());light(STALL);S.shade=S.shadeTo=1;arrange();}
 function toAisle(i){S.view='aisle';S.sel=S.v=i;S.base=i-1;settle(AISLE(1));light(aisleLight(slotX(1)));S.shade=S.shadeTo=-1;arrange();fill();}
 async function walkToAisle(i){S.sel=S.v=i;S.base=i-1;fill();const a=AISLE(1);let in_=false;
  await fly([{p:V(-1.05,1.6,.1),t:V(-1.3,1.45,-3)},{p:V(-1.18,1.6,-2.15),t:V(-1.5,1.5,-5.4)},{p:V(-.6,1.6,-3.1),t:V(2.6,1.45,-4.6)},{p:a.p,t:a.t,fov:a.fov}],1.9,q=>{if(q>.42&&!in_){in_=true;S.view='aisle';S.shadeTo=-1;arrange();}if(in_)follow();});S.view='aisle';}
 async function walkToStall(){let out=false;loading++;
  if(S.v-S.base>1)rebase();const h=HOME();
  await fly([{p:V(-.6,1.6,-3.0),t:V(-1.6,1.4,-1.6)},{p:V(-1.15,1.6,-2.1),t:V(-.6,1.25,.4)},{p:V(-1.0,1.6,-.4),t:V(.3,1.3,-.9)},{p:h.p,t:h.t,fov:h.fov}],1.5,q=>{if(!out)follow();if(q>.34&&!out){out=true;S.view='stall';S.shadeTo=1;light(STALL);arrange();}});S.view='stall';}
 const follow=()=>{const x=Math.max(slotX(0),pose.p.x+2.0);light(aisleLight(x));};
 /* one stall on, one back, or straight to a name further down the row */
 async function select(i){const n=S.herd.length;if(!n)return;i=mod(i,n);if(i===S.sel)return;if(S.flying)S.flying.done();
  let d=i-S.sel;if(roll()){d=mod(d,n);if(d>n/2)d-=n;}S.sel=i;
  if(Math.abs(d)>3){S.fadeTo=0;await new Promise(r=>setTimeout(r,env.calm()?0:170));if(S.sel!==i)return;S.v+=d;S.base=S.v-1;settle(AISLE(1));follow();arrange();const t0=performance.now();fill();const h=at(S.v);while(!isEgg(h)&&!actors.get(h.id)?.ready&&performance.now()-t0<1600&&S.sel===i)await new Promise(r=>setTimeout(r,40));if(S.sel===i)arrange();S.fadeTo=1;return;}
  let p=S.v-S.base;if(d<0)while(p+d<1)p+=2;if(p!==S.v-S.base){const by=(p-(S.v-S.base))*L.W;S.base=S.v-p;pose.p.x+=by;pose.t.x+=by;}S.v+=d;arrange();fill();
  await fly([AISLE(S.v-S.base)],Math.min(1.5,.75+.2*Math.abs(d)),follow,()=>{rebase();arrange();follow();});}
 async function approach(id){const c=CLOSE[id]&&CLOSE[id]();if(!c||S.view!=='stall')return;S.lit=id;S.keep=id;const h=HOME(),e=id==='ride'?.9:.42;await fly([{p:h.p.clone().lerp(c.p,e),t:h.t.clone().lerp(c.t,e),fov:h.fov-3}],id==='ride'?.5:.38);S.keep=null;}

 /* ---- pointing ------------------------------------------------------------------------------------------- */
 const ray=new THREE.Raycaster(),ndc=new THREE.Vector2(),box=new THREE.Box3();
 function pick(x,y){ndc.set(x/innerWidth*2-1,1-y/innerHeight*2);ray.setFromCamera(ndc,camera);const list=[];
  if(S.view==='aisle'){for(const [id,a] of actors){if(!a.holder.visible)continue;const p=a.holder.position;box.min.set(p.x-1.05,.1,L.ZB-.9);box.max.set(p.x+1.05,2.4,L.ZB+.4);const q=ray.ray.intersectBox(box,V());if(q)list.push([q.distanceTo(ray.ray.origin),'horse:'+id]);}}
  else{for(const t of Object.values(things))for(const m of[t.pick,t.pick2])if(m){m.visible=true;const h=ray.intersectObject(m,false)[0];m.visible=false;if(h)list.push([h.distance,t.id]);}
   if(me){box.setFromCenterAndSize(headAt().add(V(-.14,-.16,.12)),V(.42,.62,.46));const q=ray.ray.intersectBox(box,V());if(q)list.push([q.distanceTo(ray.ray.origin),'me']);}}
  list.sort((a,b)=>a[0]-b[0]);return list.length?list[0][1]:null;}
 let drag=null;
 const move=e=>{if(!S.running)return;if(e.pointerType==='touch'){if(drag){S.mx=clamp(drag.mx-(e.clientX-drag.x)/innerWidth*2.6,-1,1);S.my=clamp(drag.my-(e.clientY-drag.y)/innerHeight*2.6,-1,1);if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>10)drag.moved=true;}return;}
  S.mx=e.clientX/innerWidth*2-1;S.my=e.clientY/innerHeight*2-1;if(!S.flying&&e.target===canvas)setHover(pick(e.clientX,e.clientY));else if(e.target!==canvas&&canvas.style.cursor){canvas.style.cursor='';}};
 addEventListener('pointermove',move,here);canvas.addEventListener('pointerleave',()=>setHover(null));
 canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')drag={x:e.clientX,y:e.clientY,mx:S.mx,my:S.my,moved:false};});
 /* touch: the first tap names a thing, the second opens it */
 addEventListener('pointerup',e=>{if(e.pointerType!=='touch'||!drag)return;const d=drag;drag=null;if(!S.running||d.moved||S.flying)return;if(S.view==='aisle'&&Math.abs(e.clientX-d.x)<10){const id=pick(e.clientX,e.clientY);if(id)env.pick(id);return;}const id=pick(e.clientX,e.clientY);if(id&&id===S.hover)env.pick(id);else setHover(id);},here);
 let touched=0;canvas.addEventListener('pointerdown',e=>{touched=e.pointerType==='touch'?performance.now():0;});
 canvas.addEventListener('click',e=>{if(touched||e.pointerType==='touch'||!S.running)return;if(S.flying){S.flying.done();return;}const id=pick(e.clientX,e.clientY);if(id)env.pick(id);});
 let swipe=null;canvas.addEventListener('touchstart',e=>{swipe=S.view==='aisle'&&e.touches.length===1?e.touches[0].clientX:null;},{passive:true});canvas.addEventListener('touchend',e=>{if(swipe==null)return;const dx=e.changedTouches[0].clientX-swipe;swipe=null;if(Math.abs(dx)>50)env.step(dx<0?1:-1);},{passive:true});
 let tilt0=null;addEventListener('deviceorientation',e=>{if(!S.running||e.beta==null||drag)return;const land=(screen.orientation?.angle||90)>=180?-1:1,a=e.beta*land,b=e.gamma*land;tilt0=tilt0||[a,b];S.mx=clamp((a-tilt0[0])/22,-1,1);S.my=clamp((tilt0[1]-b)/26,-1,1);},here);

 function resize(){if(!S.running)return;const w=innerWidth,h=innerHeight,most=soft?1.5e6:2.6e6,k=S.q*clamp(Math.min(devicePixelRatio||1,1.6),1,Math.max(.7,Math.sqrt(most/(w*h))));const W=Math.max(2,Math.round(w*k)),H=Math.max(2,Math.round(h*k));renderer.setSize(W,H,false);post.resize(W,H);camera.aspect=w/h;if(!S.flying)settle(S.view==='aisle'?AISLE(S.v-S.base):HOME());if(me&&S.view==='stall')standInStall(me);S.dirty=true;}
 addEventListener('resize',resize,here);

 /* ---- every frame ------------------------------------------------------------------------------------------ */
 let last=0,n=0,raf=0;const away=V(-1.0,1.5,-2.2),away2=V();
 function step(dt,snap){S.time+=dt;const k4=1-Math.exp(-dt*4);
  if(S.flying){const f=S.flying;f.t+=Math.max(dt,Math.min(S.raw||0,.16));const k=Math.min(1,f.t/f.dur);if(k>=1)f.done();else f.step(k);}
  if(S.dirty)arrange();
  S.cx+=(S.mx-S.cx)*k4;S.cy+=(S.my-S.cy)*k4;const amp=env.calm()?0:S.view==='aisle'||S.flying?.5:1;
  fwd.copy(pose.t).sub(pose.p).normalize();right.crossVectors(fwd,up).normalize();const br=env.calm()?0:Math.sin(S.time*1.25)*.004;
  camera.position.copy(pose.p).addScaledVector(right,S.cx*.07*amp).addScaledVector(up,-S.cy*.035*amp+br);aim.copy(pose.t).addScaledVector(right,S.cx*.30*amp).addScaledVector(up,-S.cy*.14*amp);camera.lookAt(aim);camera.fov=pose.fov;camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
  end.position.x=pose.p.x+L.FAR;
  S.shade+=(S.shadeTo-S.shade)*(1-Math.exp(-dt*3));S.fade+=(S.fadeTo-S.fade)*(1-Math.exp(-dt*16));
  S.nuzzle=Math.max(0,S.nuzzle-dt);const nz=Math.sin(Math.min(1,S.nuzzle/2.6)*Math.PI);if(me&&S.view==='stall')me.look.bow=bowOf(me)+.16*nz;
  /* mostly the horse watches you; now and then something outside is more interesting */
  const wander=Math.sin(S.time*.23-1.9)+Math.sin(S.time*.117-1)>1.35&&!S.nuzzle&&!S.flying&&!S.still;away2.set(camera.position.x+4,1.5,-3.6);
  stable.update(dt,S.time,a=>{if(a===me&&S.view==='stall'){a.look.weight=wander?.34:S.hover&&S.hover!=='me'?1:.66;return wander?away:camera.position;}const mine=at(S.v)?.id===a.id;a.look.weight=mine?.62:.45;return !mine&&Math.sin(S.time*.19+a.phase)>.45?away2:camera.position;},snap);
  /* tack is fitted a moment after the horse: when more of it has come, the rack gets it too */
  if((S.look=(S.look||0)+dt)>.4){S.look=0;for(const a of actors.values())if(a.holder.visible&&a.adopt()&&a===me)hangTack(things,me);}
  if(pet){pet.group.visible=S.view==='stall';if(pet.group.visible)try{pet.tick(dt,S.time);}catch(e){pet.tick=()=>{};}}blanket.visible=S.view==='stall';
  motes.visible=S.view==='stall'||!!S.flying;motes.material.uniforms.t.value=S.time;motes.material.uniforms.h.value=renderer.domElement.height;
  /* the horse in front of you is always sharp; pointing at a thing brings that thing into focus as well */
  let ft=1.7;const act=S.view==='aisle'?actors.get(at(S.v)?.id):me;if(act?.head){eye.setFromMatrixPosition(act.head.matrixWorld);ft=clamp(eye.distanceTo(camera.position)-.06,.8,4.5);}else if(S.view==='aisle')ft=2.9;
  S.focus+=(ft-S.focus)*(snap?1:1-Math.exp(-dt*5));const near=S.view==='stall'&&(S.hover&&S.hover!=='me'||S.keep);S.lensTo=S.view==='aisle'?2.4:near?.35:1.5;S.lens+=(S.lensTo-S.lens)*(snap?1:1-Math.exp(-dt*6));
  /* the soft light on the thing you point at */
  S.hl+=((near?1:0)-S.hl)*(1-Math.exp(-dt*7));
  if(S.lit&&things[S.lit]&&S.view==='stall'){const a=things[S.lit].at,big=S.lit==='ride'||S.lit==='horses';tmp.copy(camera.position).sub(a).setLength(1.15);glow.position.copy(a).add(tmp);glow.position.y+=.55;glow.position.x-=.15;glow.target.position.copy(a);glow.target.updateMatrixWorld();glow.intensity=big?0:7.5*S.hl;view.material.uniforms.g.value=1.6*(1+.22*(S.lit==='ride'?S.hl:0));lamp.intensity=lamp.userData.k*(1+1.6*(S.lit==='horses'?S.hl:0));}else glow.intensity=0;
  place();
  {const k=n++%4;if(k===0)sun.shadow.needsUpdate=true;else if(k===2)key.shadow.needsUpdate=true;}          // the horses only breathe here: the two shadows take turns
  renderer.info.reset();post.render(scene,camera,{time:S.time,focus:S.focus,lens:S.lens,exposure:1.2,dust:S.dust,fade:S.fade,shade:S.shade,dim:S.hl});
  /* somebody would like a copy of the picture: of the horse alone, not while something is pointed at or on its way */
  if(S.copy&&S.view==='stall'&&!S.flying&&!S.nuzzle&&S.hl<.02&&S.fade>.98&&me?.holder.visible){const copy=S.copy;S.copy=null;copy(canvas);}}
 const LOW={ride:.5,horses:-.9,journey:-1.7,shop:-2.0,pets:-1.9,me:.9,tack:.95,map:.85,club:.35,breeding:.75};
 function place(){const tag=env.tag;if(!tag||!S.hover||S.view!=='stall')return;const w=S.hover==='me'?headAt().add(V(.62,-.10,.1)):things[S.hover]?.at;if(!w)return;tmp.copy(w).project(camera);const tw=tag.offsetWidth,th=tag.offsetHeight;const x=clamp((tmp.x*.5+.5)*innerWidth,tw/2+16,innerWidth-tw/2-16),y=clamp((.5-tmp.y*.5)*innerHeight+th*(LOW[S.hover]??.55),10,innerHeight-th-10);tag.style.transform=`translate(${(x-tw/2).toFixed(1)}px,${y.toFixed(1)}px)`;}
 /* a slower computer gets a slightly softer picture before it gets a jerky one; if even that crawls, the still picture takes over */
 function pace(ms){if(S.hold||document.hidden||ms>400||S.time<1.5)return;S.floor=Math.min(S.floor+.02,ms);S.avg+=(ms-S.avg)*.04;const bad=S.avg>20&&S.avg>S.floor*1.35;S.slow=clamp(S.slow+(bad?ms:-ms),0,4000);
  if(S.slow>1800&&S.q>.62){S.q=Math.max(.62,S.q*.85);S.slow=0;resize();}else if(S.slow>3500&&S.avg>62){stop();env.tooSlow();}
  /* a busy moment passes: after five calm seconds the picture gets its sharpness back, twice at most */
  S.calm=S.avg<18?(S.calm||0)+ms:0;if(S.calm>5000&&S.q<1&&S.back<2){S.back++;S.calm=0;S.q=Math.min(1,S.q/.85);resize();}}
 function frame(now){if(!S.running)return;raf=requestAnimationFrame(frame);const ms=now-last;last=now;if(S.hold)return;pace(ms);if(!S.running)return;S.raw=ms/1000;try{keeper.update('stage');step(clamp(ms/1000,.001,.05));S.err=0;}catch(e){if(!S.err++)console.warn('stall picture',e);if(S.err>8){stop();env.lost();}}}
 function start(){if(S.running)return;S.running=true;S.back=S.calm=0;S.avg=16;S.slow=0;S.floor=50;S.fade=S.fadeTo=1;resize();last=performance.now();}
 /* go() after start(): the first picture is drawn at once, so that nothing blinks */
 function go(){step(.016,true);cancelAnimationFrame(raf);raf=requestAnimationFrame(t=>{last=t;frame(t);});}
 /* keep: only a screen has opened over the menu and the same horses will be wanted again in a moment */
 function stop(keep){S.running=false;S.copy=null;cancelAnimationFrame(raf);loading++;if(S.flying)S.flying=null;setHover(null);S.hl=0;S.keep=null;post.free();renderer.setSize(2,2,false);if(keep===true)return;for(const a of [...actors.values()])if(a!==me){actors.delete(a.id);a.free();}for(const m of[plates,nests]){for(const q of m.values()){q.removeFromParent();q.userData.free();}m.clear();}}
 /* everything drawn once out of sight, small, a piece at a time, so that the first opening is as quick as the tenth */
 async function warmUp(){row.visible=end.visible=true;scene.updateMatrixWorld(true);
  const seen=new Set(),meshes=[];scene.traverse(o=>{if(!o.isMesh&&!o.isPoints)return;for(const m of[].concat(o.material)){const id=m.uuid+(o.isSkinnedMesh?'s':'')+(o.isInstancedMesh?'i':'');if(!seen.has(id)){seen.add(id);meshes.push(o);break;}}});
  /* the shaders first, each one made off to the side while the ranch goes on: of the things, of their shadows, of the lens */
  const ready=async make=>{try{await Promise.race([make(),new Promise(r=>setTimeout(r,2500))]);}catch(e){}await pause();},coats=new Map();
  const coat=m=>{const key=[m.side,m.shadowSide,m.alphaTest>0&&(m.map?.uuid||m.alphaMap?.uuid),!!m.map].join();if(!coats.has(key)){const d=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,side:m.shadowSide??[THREE.BackSide,THREE.FrontSide,THREE.DoubleSide][m.side],map:m.map,alphaMap:m.alphaMap,alphaTest:m.alphaTest});coats.set(key,d);}return coats.get(key);};
  for(const o of meshes){const v=o.visible,own=o.material;
   await ready(()=>{o.visible=true;try{return compiled(o);}finally{o.visible=v;}});
   if(o.castShadow&&o.isMesh)await ready(()=>{o.visible=true;o.material=o.customDepthMaterial||(Array.isArray(own)?own.map(coat):coat(own));try{return compiled(o);}finally{o.material=own;o.visible=v;}});}
  for(const o of post.pieces())await ready(()=>compiled(o,post.cam,post.room));
  /* each finished program is asked once, alone: at its first drawing the answer would hold a frame */
  for(const p of [...renderer.info.programs]){if(env.hurry?.())break;if(p.program&&p.isReady()){await early(()=>p.getUniforms());await pause();}}
  const made=new Set(renderer.info.programs);
  const texs=new Set();scene.traverse(o=>{if(o.isMesh)for(const m of[].concat(o.material))for(const q in m){const t=m[q];if(t&&t.isTexture&&!t.isRenderTargetTexture&&t.image)texs.add(t);}});for(const t of texs)if(!renderer.properties.get(t).__webglTexture)await send(t);
  const run=S.running;if(run)return;const w=160,h=90;renderer.setSize(w,h,false);post.resize(w,h);camera.aspect=16/9;S.view='stall';settle(HOME());arrange();
  camera.position.copy(pose.p);camera.lookAt(pose.t);camera.fov=pose.fov;camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
  const all=[];scene.traverse(o=>{if((o.isMesh||o.isPoints)&&o.visible)all.push([o,o.frustumCulled,o.layers.mask]);});row.visible=end.visible=true;
  /* a few things in every small picture, wherever they stand: each shape goes to the graphics card on a frame of its own */
  for(const [o] of all){o.layers.mask=0;o.frustumCulled=false;}
  for(const one of post.firsts()){if(S.running)break;one();renderer.setRenderTarget(null);await drained();}
  /* what is drawn in a new way comes alone, the rest three by three */
  const ways=new Set(),fresh=[],known=[];for(const q of all){const o=q[0],k=[].concat(o.material).map(m=>m.uuid).join()+(o.isInstancedMesh?'i':'')+(o.isSkinnedMesh?'s':'')+(o.castShadow?'c':'');(ways.has(k)?known:fresh).push(q);ways.add(k);}
  const turns=fresh.map(q=>[q]);for(let i=0;i<known.length;i+=3)turns.push(known.slice(i,i+3));
  for(const few of turns){if(S.running)break;for(const [o,,l] of few)o.layers.mask=l;sun.shadow.needsUpdate=key.shadow.needsUpdate=true;post.render(scene,camera,{time:0,focus:2,lens:1.5,exposure:1.2,dust:.08,fade:1,shade:1,dim:0});for(const [o] of few)o.layers.mask=0;await drained();}
  S.late=renderer.info.programs.filter(q=>!made.has(q)).map(q=>q.name+' '+q.cacheKey.replace(/^[^]*?void main[^]*\}/,'').slice(0,400));   // should be none
  for(const d of coats.values())d.dispose();
  for(const [o,c,l] of all){o.layers.mask=l;o.frustumCulled=c;}sun.shadow.needsUpdate=key.shadow.needsUpdate=true;S.dirty=true;if(!S.running){post.free();renderer.setSize(2,2,false);arrange();}else resize();}
 const api={THREE,scene,camera,renderer,M,S,post,things,stable,actors,pose,HOME,AISLE,step,start,go,stop,resize,arrange,fill,setRidden,setPet,toStall,toAisle,walkToAisle,walkToStall,select,approach,setHover,warmUp,rebase,
  get me(){return me;},get pet(){return pet;},get view(){return S.view;},get flying(){return !!S.flying;},hurry(){S.flying?.done();},
  setHerd(list){S.herd=list;S.dirty=true;},pat(){S.nuzzle=2.6;},copyNext(fn){S.copy=fn;},
  /* everything back, the pictures and shapes it borrowed from the ranch as well; the canvas cannot be used again */
  dispose(){if(gone.signal.aborted)return;stop();gone.abort();for(const a of actors.values())a.free();actors.clear();try{pet?.free?.();}catch(e){}giveBack();renderer.dispose();renderer.forceContextLoss();}};
 return api;
}
