/* The stall menu: you stand in your horse's stall, and the things around you are the sections of the game. */
import * as THREE from 'three';
import {V,rng,createMaterials,texturesReady,tex} from './kit.mjs';
import {buildBarn,buildView,strawH,L,SUN} from './barn.mjs';
import {bladeGeometry,strawMaterial,strawField,bakeStraw} from './straw.mjs';
import {createPost} from './post.mjs';
import {createStable,SAMPLE,readSave} from './horses.mjs';
import {buildThings,doorPlate,buildPet} from './props.mjs';

const $=id=>document.getElementById(id),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
const canvas=$('view'),params=new URLSearchParams(location.search),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const phone=()=>innerHeight<=500;
const renderer=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'});
renderer.setPixelRatio(1);renderer.toneMapping=THREE.NoToneMapping;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.setClearColor(0x000000,1);renderer.info.autoReset=false;
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(46,16/9,.05,60);
const {M}=createMaterials(),barn=buildBarn(M),view=buildView(tex);scene.add(barn,view);

/* ---- light: low morning sun through the barn, soft sky in the doorway, a warm room ----------------- */
const sun=new THREE.DirectionalLight(0xffc98a,11);scene.add(sun,sun.target);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);{const c=sun.shadow.camera;c.near=.5;c.far=30;c.top=3.6;c.bottom=-2.6;sun.shadow.bias=-.0006;sun.shadow.normalBias=.012;}
const spot=(c,i,angle,shadow)=>{const s=new THREE.SpotLight(c,i,0,angle,1,2);scene.add(s,s.target);if(shadow){s.castShadow=true;s.shadow.mapSize.set(shadow,shadow);s.shadow.bias=-.0008;s.shadow.normalBias=.02;s.shadow.camera.near=.2;s.shadow.camera.far=14;}return s;};
const door=spot(0xd6e4ff,9,1.35,0),key=spot(0xffe8cd,34,.95,1024),glow=spot(0xffd09a,0,.5,0),lamp=new THREE.PointLight(0xffa45a,5,9,2);scene.add(lamp);
/* the same four lamps serve both views; only their places change, so nothing has to be compiled again */
const RIGS={
 stall:{sun:[0,1,-1.2,5.2],door:[[-1.19,1.55,-2.25],[-.35,.75,.6],9,1.35],key:[[-1.6,2.55,2.2],[.4,1.1,-1.2],34,.95],lamp:[[1.6,2.0,-3.9],4.5]},
 aisle:x=>({sun:[x*.6,1,-3.6,7.2],door:[[-2.0,1.9,-4.9],[x+.6,1.35,-4.3],44+12*x,.5],key:[[x-1.5,2.85,-2.45],[x+.25,1.4,-5.1],34,.85],lamp:[[x+2.4,2.6,-3.5],6]}),
};
function light(r){sun.target.position.set(r.sun[0],r.sun[1],r.sun[2]);sun.position.copy(sun.target.position).addScaledVector(SUN,-13);const c=sun.shadow.camera;c.left=-r.sun[3];c.right=r.sun[3];c.updateProjectionMatrix();
 for(const [l,q] of[[door,r.door],[key,r.key]]){l.position.set(...q[0]);l.target.position.set(...q[1]);l.intensity=q[2];l.angle=q[3];}lamp.position.set(...r.lamp[0]);lamp.intensity=r.lamp[1];sun.shadow.needsUpdate=key.shadow.needsUpdate=true;}
sun.shadow.autoUpdate=key.shadow.autoUpdate=false;light(RIGS.stall);
/* reflections: a dark timber room with one bright door and a high window behind you */
{const s=new THREE.Scene(),box=(c,w,h,d,p,k=1)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(k),side:THREE.DoubleSide}));m.position.set(...p);s.add(m);};
 box(0x4a3522,9,5,9,[0,1.2,0],.42);box(0x8a6a38,8,.1,8,[0,-1.2,0],.8);box(0x2a1f15,8,.1,8,[0,3.2,0],.6);box(0xfff0d8,1.3,2.5,.1,[-1.4,.7,-4.2],16);box(0xf2ead8,3.4,1.7,.1,[-1.6,1.7,4.1],5);box(0xffb469,.35,.35,.35,[2.7,1.6,-3.6],9);
 const g=new THREE.PMREMGenerator(renderer);scene.environment=g.fromScene(s,.03,.1,20).texture;g.dispose();}

const post=createPost(renderer);
const S={tall:null,ready:false,time:0,mx:0,my:0,cx:0,cy:0,fade:1,focus:1.7,focusTo:1.7,lens:3.4,exposure:1.2,shade:1,shadeTo:1,q:1,slow:0,avg:16,dust:.08,dustNow:.08,view:'stall',hover:null,hl:0,sel:0,flying:null,nuzzle:0};
const stable=await createStable(),save=readSave(stable.rows),herd=(save?save.horses:SAMPLE).slice(0,4);
const me=await stable.add(herd[0]);scene.add(me.mount);
[].concat(...[me].map(a=>a)).forEach(trim);
function trim(a){a.mount.traverse(o=>{if(o.isMesh)for(const m of[].concat(o.material)){if(m.name==='M_Body'&&!params.has('two'))m.side=THREE.FrontSide;else if(m.name==='M_Hair'){m.specularIntensity=.22;m.envMapIntensity=.3;}else if(/Saddle|rein/i.test(m.name||'')){m.color.setRGB(.60,.47,.40);m.roughness=.62;}}});}       // nobody sees the inside of a horse; half the shading work
const TALL=1.94;
function measure(){for(let i=0;i<50;i++)stable.update(.05,i*.05,()=>camera.position);me.mount.updateMatrixWorld(true);S.tall=new THREE.Vector3().setFromMatrixPosition(me.head.matrixWorld).y;standInStall();}
function standInStall(){me.mount.position.set(1.05,.10,-.50);me.mount.rotation.y=Math.atan2(-.9,.42);me.look.bow=.28;me.mount.visible=true;
 /* a tall horse, or a dragon, stands a little further back so that its head stays in the picture */
 const back=S.tall?clamp((S.tall-TALL)*1.5,0,.75):0;me.mount.position.x+=back*.35;me.mount.position.z-=back;me.look.bow+=back*.5;}
function standInRow(a,i){a.mount.position.set(L.ROW[i],.05,L.ZB-.80);a.mount.rotation.y=(i%2?-.06:-.14);a.look.bow=.34+.10*(i%2);}
standInStall();

/* ---- straw and things -------------------------------------------------------------------------------- */
M.strawBed=bakeStraw(renderer);M.bale=bakeStraw(renderer,{aligned:true,seed:8,n:8000});
const blade=bladeGeometry(),strawMat=strawMaterial();
{const n=30,geo=new THREE.PlaneGeometry(L.XR-L.XL,L.ZR-L.ZF,n*2,n*2);geo.rotateX(-Math.PI/2);geo.translate((L.XR+L.XL)/2,0,(L.ZR+L.ZF)/2);const p=geo.attributes.position,uv=geo.attributes.uv;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);p.setY(i,strawH(x,z)-.012);uv.setXY(i,x*.86,-z*.86);}geo.computeVertexNormals();
 const bed=new THREE.Mesh(geo,M.strawBed);bed.receiveShadow=true;bed.name='bed';scene.add(bed);S.inStall=[];
 const inStall=[];const own=m=>{inStall.push(m);scene.add(m);};own(strawField(15000,(i,r)=>{const x=L.XL+.03+r()*(L.XR-L.XL-.06),z=L.ZF+.02+Math.pow(r(),.9)*(L.ZR-L.ZF-1.2),pit=(r()-.5)*.7*(r()<.25?1.5:.55);return {p:V(x,strawH(x,z)+r()*.02+Math.abs(pit)*.03,z),yaw:r()*6.283,pitch:pit,roll:r()*6,len:.10+r()*r()*.30,w:.0034+r()*.0036};},strawMat,blade));
 own(strawField(2600,(i,r)=>{const x=L.XL+.1+r()*(L.XR-L.XL-.2),z=L.ZF+.05+r()*3.2;return {p:V(x,strawH(x,z)+.02+r()*.03,z),yaw:r()*6.283,pitch:(r()-.5)*1.5,roll:r()*6,len:.09+r()*.20,w:.0036+r()*.0036};},strawMat,blade,{seed:14,cast:true}));S.inStall=inStall;
 scene.add(strawField(5200,(i,r)=>{const x=-5+r()*16,edge=r()<.6,z=edge?(r()<.5?L.ZF-.05-r()*r()*.6:L.ZB+.05+r()*r()*.6):L.ZB+r()*3.2;return {p:V(x,.012+r()*.012,z),yaw:r()*6.283,pitch:(r()-.5)*.12,roll:r()*6,len:.07+r()*r()*.26,w:.003+r()*.003};},strawMat,blade,{seed:9}));}
const things=buildThings({scene,M,actor:me.neck.length===5?me:null,strawMat,blade});
const pickBox=(id,p,s,at)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(...s),new THREE.MeshBasicMaterial());m.position.set(...p);m.visible=false;m.userData.id=id;scene.add(m);m.updateMatrixWorld(true);things[id]={id,pick:m,at:V(...(at||p))};};
pickBox('ride',[-1.19,1.15,L.ZF-.02],[1.0,2.2,.05],[-1.19,1.35,L.ZF]);pickBox('horses',[1.7,1.9,L.ZF-.05],[1.7,.95,.06],[1.9,2.0,L.ZF-2]);
await texturesReady();
view.visible=false;me.mount.visible=false;post.bakeSun(scene,SUN,V(-.4,1.4,-2.6),[8,3.6],26);view.visible=true;me.mount.visible=true;

/* dust: a few hundred specks that only show where the sun finds them */
const motes=(()=>{const N=520,r=rng(4),p=new Float32Array(N*3),q=new Float32Array(N);for(let i=0;i<N;i++){p[i*3]=-2+r()*4.6;p[i*3+1]=r()*2.3;p[i*3+2]=-5.2+r()*6.2;q[i]=r();}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('seed',new THREE.BufferAttribute(q,1));
 const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{t:{value:0},h:{value:900},tSun:{value:post.sun.depth},sunM:{value:post.sun.matrix}},
  vertexShader:`attribute float seed;uniform float t,h;uniform sampler2D tSun;uniform mat4 sunM;varying float a;void main(){float s=seed*6.283;vec3 p=position+vec3(sin(t*.11+s*3.)*.22+sin(t*.31+s)*.05,sin(t*.07+s*5.)*.18+sin(t*.23+s*2.)*.04,cos(t*.09+s*7.)*.22);
   vec4 q=sunM*vec4(p,1.);vec3 c=q.xyz*.5+.5;float lit=step(c.z-.002,texture2D(tSun,c.xy).r);vec4 v=viewMatrix*vec4(p,1.);float z=-v.z;a=lit*(.35+.65*fract(seed*17.))*smoothstep(.35,.9,z)*(.7+.3*sin(t*1.7+s*9.));float sz=(.0032+.0045*fract(seed*31.))*h*1.18/z;a*=min(1.,sz*sz/3.);gl_PointSize=max(1.5,sz);gl_Position=projectionMatrix*v;}`,
  fragmentShader:'varying float a;void main(){vec2 d=gl_PointCoord-.5;float k=smoothstep(.5,.1,length(d));gl_FragColor=vec4(vec3(1.,.80,.52)*a*k*1.5,1.);}'});
 const o=new THREE.Points(g,m);o.frustumCulled=false;o.name='motes';o.renderOrder=5;scene.add(o);return o;})();

/* ---- words --------------------------------------------------------------------------------------------- */
const TEXT={ride:['Ride','Out to the ranch','The ride starts out there.'],horses:['My Horses','Walk down the aisle',''],shop:['Shop','Something new on the trunk','The shop opens here.'],tack:['Tack & Wardrobe','Saddles, bridles and your own clothes','Tack and your rider\u2019s clothes open here.'],journey:['Journey','Your story so far','Your goals and story open here.'],
 map:['World Map','Where shall we go?','The big map opens here.'],club:['Friends & Club','Ribbons you won together','Friends, clubs and shows open here.'],breeding:['Breeding','A foal of your own','Breeding opens here.'],pets:['Pets','Someone wants to play','Your pets open here.'],me:[herd[0].name,'Give a pat','']};
const MORE=[['Out on the ranch',['Riding events','Call your horse','Horse actions','Photo mode','Build your ranch','Ranch store']],['Your horses',['Horse care','Horse style','Breed collection','Breed studio','Tack fitting room','Summoning Stall']],['You',['Your rider','Season pass','Treasures','Leaderboards']],['Together and settings',['Riding club','Race club','Club chat','Inbox','Settings','Graphics','Sound']]];
$('more').innerHTML='<h2 class="name">More places</h2>'+MORE.map(([h,l])=>`<div><h3>${h}</h3><ul>${l.map(n=>`<li><button data-place="${n}">${n}</button></li>`).join('')}</ul></div>`).join('')+'<button class="round close" data-back aria-label="Close"><svg class="i"><use href="#i-back"/></svg></button>';
const heart=(n)=>Array.from({length:5},(_,i)=>`<svg class="${i<n?'':'off'}" viewBox="0 0 24 24"><use href="#i-heart"/></svg>`).join('');
$('whoName').textContent=herd[0].name;$('whoLine').textContent=`${herd[0].kind}, level ${herd[0].level}`;$('whoHearts').innerHTML=heart(herd[0].hearts);
if(save){if(save.coins!=null)$('coins').textContent=Number(save.coins).toLocaleString('en-US');if(save.gems!=null)$('gems').textContent=Number(save.gems).toLocaleString('en-US');}
$('herd').textContent=save&&save.count>4?`${save.count} horses, the first 4 are in the barn`:`${herd.length} ${herd.length===1?'horse':'horses'}`;
$('names').innerHTML=herd.map((h,i)=>`<button data-horse="${i}"></button>`).join('');[...$('names').children].forEach((b,i)=>b.textContent=herd[i].name);
function card(){const h=herd[S.sel];$('cStars').innerHTML='<svg viewBox="0 0 24 24"><use href="#i-star"/></svg>'.repeat(h.stars);$('cRarity').textContent=h.rarity;$('cName').textContent=h.name;$('cBreed').textContent=h.kind+(h.foal?' foal':'');$('cLevel').textContent=h.level;$('cHearts').innerHTML=heart(h.hearts);$('cBond').textContent=h.bond;$('cWhere').textContent=h.where;$('cRide').textContent='Ride '+h.name;
 const n=$('cName');n.style.fontSize='';const w=n.scrollWidth,max=n.parentElement.clientWidth;if(w>max)n.style.fontSize=parseFloat(getComputedStyle(n).fontSize)*max/w*.98+'px';[...$('names').children].forEach((b,i)=>b.classList.toggle('on',i===S.sel));}

/* ---- the camera ------------------------------------------------------------------------------------------ */
const HOME=()=>phone()?{p:V(-.52,1.62,1.62),t:V(-.84,1.22,-2.4),fov:43}:{p:V(-.5,1.60,1.8),t:V(-.5,1.10,-2.4),fov:46};
const AISLE=i=>{const x=L.ROW[i];return phone()?{p:V(x-1.95,1.62,-3.15),t:V(x+2.2,1.26,-5.05),fov:42}:{p:V(x-2.0,1.62,-3.0),t:V(x+2.2,1.14,-4.86),fov:46};};
/* where the camera goes to look at one thing: near enough to touch */
const CLOSE={map:()=>({p:V(-.42,1.62,-.98),t:V(-.33,1.55,-2.1)}),tack:()=>({p:V(-.62,1.50,-.62),t:V(-.16,1.17,-1.9)}),shop:()=>({p:V(-.30,1.22,-.55),t:V(.26,.42,-1.75)}),journey:()=>({p:V(-.86,1.12,-.18),t:V(-.78,.40,-1.0)}),club:()=>({p:V(-.02,1.98,-1.02),t:V(.14,1.93,-2.1)}),breeding:()=>({p:V(-.46,1.96,-1.12),t:V(-.42,1.97,-2.1)}),pets:()=>({p:V(-.36,.98,.12),t:things.pets?things.pets.at.clone():V(-.2,.3,-1)}),ride:()=>({p:V(-1.19,1.60,-1.55),t:V(-1.95,1.45,-6)})};
const pose={...HOME()};const right=V(),up=V(0,1,0),fwd=V(),aim=V(),tmp=V();
function fly(points,dur,done,{hide=true}={}){
 if(calm)dur=.01;const P=[pose.p.clone(),...points.map(q=>q.p)],T=[pose.t.clone(),...points.map(q=>q.t)],end=points.at(-1),f0=pose.fov;
 const cp=new THREE.CatmullRomCurve3(P,false,'centripetal'),ct=new THREE.CatmullRomCurve3(T,false,'centripetal');if(hide)document.body.classList.add('flying');setHover(null);
 S.flying={t:0,dur,step(k){const e=ease(k);points.length>1?(cp.getPointAt(e,pose.p),ct.getPoint(e,pose.t)):(pose.p.lerpVectors(P[0],P[1],e),pose.t.lerpVectors(T[0],T[1],e));pose.fov=f0+((end.fov||f0)-f0)*e;if(points.on)points.on(k);},done};
}
const show=v=>{S.view=v;document.body.dataset.view=v;document.body.classList.remove('flying');};
function focusOn(p){S.focusTo=Math.max(.5,camera.position.distanceTo(p));}
function goHome(){const from=S.view;closeMore();if(from==='more'){show('stall');return;}
 if(from==='aisle'){const h=HOME();fly([{p:V(-1.1,1.6,-3.2),t:V(-1.2,1.4,-1.0)},{p:V(-1.15,1.6,-2.2),t:V(-.6,1.2,.6)},{p:V(-1.0,1.6,-.4),t:V(.3,1.3,-.9)},{p:h.p,t:h.t,fov:h.fov}].map(q=>q),2.6,()=>show('stall'));S.flying.on=k=>{if(k>.36&&!S.flying.moved){S.flying.moved=true;enterStall();}};return;}
 fly([HOME()],1.1,()=>show('stall'));}
function enterStall(){S.inStall.forEach(m=>m.visible=true);light(RIGS.stall);standInStall();S.shadeTo=1;for(const a of stable.list)if(a!==me){a.every=3;a.mount.visible=a.row===1;}me.every=1;}
function enterAisle(){S.inStall.forEach(m=>m.visible=false);light(RIGS.aisle(L.ROW[S.sel]));me.row=0;standInRow(me,0);S.shadeTo=-1;for(const a of stable.list){a.mount.visible=true;a.every=a.row===S.sel?1:2;}}
async function openHorses(){await loadRow();if(S.view==='aisle')return;S.sel=0;card();const a=AISLE(0);fly([{p:V(-1.05,1.6,.1),t:V(-1.3,1.45,-3)},{p:V(-1.18,1.6,-2.15),t:V(-1.7,1.5,-5.4)},{p:V(-.95,1.6,-3.0),t:V(1.2,1.4,-5.0)},{p:a.p,t:a.t,fov:a.fov}],2.8,()=>show('aisle'));S.flying.on=k=>{if(k>.52&&!S.flying.moved){S.flying.moved=true;enterAisle();}};}
function select(i){i=(i+herd.length)%herd.length;if(i===S.sel||S.flying)return;S.sel=i;card();const a=AISLE(i);const from={...RIGS.aisle(L.ROW[S.sel])};fly([a],1.25,()=>show('aisle'),{hide:false});S.flying.on=()=>{};light(from);for(const b of stable.list)b.every=b.row===i?1:2;}
let rowLoading=null;
function loadRow(){return rowLoading||(rowLoading=(async()=>{for(let i=1;i<herd.length;i++){const a=await stable.add(herd[i]);a.row=i;trim(a);standInRow(a,i);scene.add(a.mount);a.mount.visible=S.view==='aisle'||i===1;a.every=3;await new Promise(r=>setTimeout(r,60));}})());}
herd.forEach((h,i)=>scene.add(doorPlate(M,h.name,L.ROW[i],L.ZB+.075)));

/* ---- choosing ---------------------------------------------------------------------------------------------- */
const tag=$('tag');
function setHover(id){if(id===S.hover)return;S.hover=id;document.querySelectorAll('.menu [data-go]').forEach(b=>b.classList.toggle('on',b.dataset.go===id));canvas.style.cursor=id?'pointer':'';
 if(id&&TEXT[id]){tag.children[0].textContent=TEXT[id][0];tag.children[1].textContent=TEXT[id][1];const w=id==='me'?headAt():things[id].at;if(id!=='me'){S.lit=id;}id==='ride'?S.focusTo=6.5:focusOn(w);}else S.focusTo=null;tag.classList.toggle('on',!!id);}
const headAt=()=>tmp.setFromMatrixPosition(me.head.matrixWorld).clone();
function open(id){if(S.flying)return;
 if(id==='horses')return openHorses();if(id==='more')return openMore();if(id==='me'){S.nuzzle=2.6;return;}
 if(CLOSE[id]&&things[id]&&S.view==='stall'){const c=CLOSE[id]();S.lit=id;fly([{...c,fov:HOME().fov-4}],1.15,()=>arrive(TEXT[id][0],TEXT[id][2]));S.flying.goal=id==='ride'?V(-1.2,1.3,-6):things[id].at;return;}
 arrive(TEXT[id]?.[0]||id,TEXT[id]?.[2]||'');}
function arrive(name,line){$('arrive').children[0].textContent=name;$('arrive').children[1].textContent=line;S.back=S.view==='aisle'?'aisle':'stall';show('thing');}
function openMore(){$('more').hidden=false;S.view='more';document.body.dataset.view='more';}
function closeMore(){$('more').hidden=true;}
const PLACES={inbox:'Inbox',settings:'Settings',rideThis:'Ride',details:'Details & tack',care:'Care',whistle:'Whistle',along:'Take along',breeding2:'Breeding',pets2:'Pets',breeds:'Breed collection',gethorse:'Get a new horse'};
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b){if(S.view==='stall'&&S.hover&&e.target===canvas)open(S.hover);return;}
 if(b.dataset.back!=null){if(S.view==='thing'&&S.back==='aisle'){show('aisle');return;}goHome();return;}
 if(b.dataset.step)return select(S.sel+Number(b.dataset.step));if(b.dataset.horse)return select(Number(b.dataset.horse));
 if(b.dataset.place){closeMore();S.view='stall';return arrive(b.dataset.place,'This opens in the game.');}
 const g=b.dataset.go;if(!g)return;if(g==='fav'){b.classList.toggle('on');return;}if(PLACES[g])return arrive(PLACES[g],'This opens in the game.');open(g);});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&S.view!=='stall'&&!S.flying){if(S.view==='thing'&&S.back==='aisle')show('aisle');else goHome();}if(S.view==='aisle'&&!S.flying){if(e.key==='ArrowLeft')select(S.sel-1);if(e.key==='ArrowRight')select(S.sel+1);}});
for(const b of document.querySelectorAll('.menu [data-go]')){const id=b.dataset.go;const on=()=>{if(S.view==='stall'&&!S.flying&&things[id])setHover(id);},off=()=>{if(S.hover===id)setHover(null);};b.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch')on();});b.addEventListener('pointerleave',off);b.addEventListener('focus',()=>{if(b.matches(':focus-visible'))on();});b.addEventListener('blur',off);}
const ray=new THREE.Raycaster(),ndc=new THREE.Vector2(),horseBox=new THREE.Box3();
function pick(x,y){ndc.set(x/innerWidth*2-1,1-y/innerHeight*2);ray.setFromCamera(ndc,camera);
 const list=[];for(const t of Object.values(things))for(const m of[t.pick,t.pick2])if(m){m.visible=true;const h=ray.intersectObject(m,false)[0];m.visible=false;if(h)list.push([h.distance,t.id]);}
 const h=headAt();horseBox.setFromCenterAndSize(h.add(V(-.14,-.16,.12)),V(.42,.62,.46));const q=ray.ray.intersectBox(horseBox,V());if(q)list.push([q.distanceTo(ray.ray.origin),'me']);
 list.sort((a,b)=>a[0]-b[0]);return list.length?list[0][1]:null;}
let drag=null;
addEventListener('pointermove',e=>{if(e.pointerType==='touch'){if(drag){S.mx=clamp(drag.mx-(e.clientX-drag.x)/innerWidth*2.6,-1,1);S.my=clamp(drag.my-(e.clientY-drag.y)/innerHeight*2.6,-1,1);if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>10)drag.moved=true;}return;}
 S.mx=e.clientX/innerWidth*2-1;S.my=e.clientY/innerHeight*2-1;if(S.view==='stall'&&!S.flying&&e.target===canvas)setHover(pick(e.clientX,e.clientY));});
addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&e.target===canvas)drag={x:e.clientX,y:e.clientY,mx:S.mx,my:S.my,moved:false};});
/* touch: the first tap names a thing, the second opens it */
addEventListener('pointerup',e=>{if(e.pointerType!=='touch'||!drag)return;const d=drag;drag=null;if(d.moved||S.view!=='stall'||S.flying)return;const id=pick(e.clientX,e.clientY);if(id&&id===S.hover)open(id);else setHover(id);e.preventDefault();});
canvas.addEventListener('click',e=>{if(e.pointerType==='touch')e.stopPropagation();},true);
let tilt0=null;addEventListener('deviceorientation',e=>{if(e.beta==null||drag)return;const land=(screen.orientation?.angle||90)>=180?-1:1,a=e.beta*land,b=e.gamma*land;tilt0=tilt0||[a,b];S.mx=clamp((a-tilt0[0])/22,-1,1);S.my=clamp((tilt0[1]-b)/26,-1,1);});

function resize(){const w=innerWidth,h=innerHeight,k=S.q*clamp(Math.min(devicePixelRatio||1,phone()?2:1.5),1,Math.max(1,Math.sqrt(2.6e6/(w*h))));renderer.setSize(Math.round(w*k),Math.round(h*k),false);post.resize(Math.round(w*k),Math.round(h*k));camera.aspect=w/h;if(!S.flying&&S.ready){const q=S.view==='aisle'?AISLE(S.sel):HOME();if(S.view!=='thing'){pose.p.copy(q.p);pose.t.copy(q.t);pose.fov=q.fov;}}}
addEventListener('resize',resize);resize();

/* ---- every frame --------------------------------------------------------------------------------------------- */
let last=0,n=0;const away=V(-1.0,1.5,-2.2),eye=V();
function step(dt){S.time+=dt;const k4=1-Math.exp(-dt*4);
 if(S.flying){const f=S.flying;f.t+=dt;const k=Math.min(1,f.t/f.dur);f.step(k);f.on&&f.on(k);if(k>=1){S.flying=null;f.done&&f.done();}}
 S.cx+=(S.mx-S.cx)*k4;S.cy+=(S.my-S.cy)*k4;const amp=S.view==='aisle'||S.flying?.5:S.view==='thing'?.35:1;
 fwd.copy(pose.t).sub(pose.p).normalize();right.crossVectors(fwd,up).normalize();const br=calm?0:Math.sin(S.time*1.25)*.004;
 camera.position.copy(pose.p).addScaledVector(right,S.cx*.07*amp).addScaledVector(up,-S.cy*.035*amp+br);aim.copy(pose.t).addScaledVector(right,S.cx*.30*amp).addScaledVector(up,-S.cy*.14*amp);camera.lookAt(aim);camera.fov=pose.fov;camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
 S.shade+=(S.shadeTo-S.shade)*(1-Math.exp(-dt*2.5));
 S.nuzzle=Math.max(0,S.nuzzle-dt);const nz=Math.sin(Math.min(1,S.nuzzle/2.6)*Math.PI);if(S.view!=='aisle'&&!(S.flying&&S.flying.moved))me.look.bow=.56+.16*nz;
 /* mostly the horse watches you; now and then something outside is more interesting */
 const wander=Math.sin(S.time*.23)+Math.sin(S.time*.117+1)>1.35&&!S.nuzzle&&!S.flying&&!S.still;
 stable.update(dt,S.time,a=>{if(a===me&&S.view!=='aisle'){a.look.weight=a===me&&S.view!=='aisle'?(wander?.34:S.hover&&S.hover!=='me'?1:.66):(wander?.42:1);return wander?away:camera.position;}const w=Math.sin(S.time*.19+a.phase)>.45&&a.row!==S.sel;a.look.weight=a.row===S.sel?.62:.45;return w?away:camera.position;});
 if(petTick)petTick(dt);motes.material.uniforms.t.value=S.time;motes.material.uniforms.h.value=renderer.domElement.height;
 /* focus: the thing you point at, else the horse in front of you */
 let ft=S.focusTo;const act=S.view==='aisle'?stable.list.find(a=>(a.row||0)===S.sel):me;if(S.flying?.goal)ft=camera.position.distanceTo(S.flying.goal);else if(S.view==='thing'&&S.back==='stall'&&S.lit&&things[S.lit])ft=S.lit==='ride'?7:camera.position.distanceTo(things[S.lit].at);else if(!ft&&act){eye.setFromMatrixPosition(act.head.matrixWorld);ft=eye.distanceTo(camera.position)-.08;}
 S.focus+=((ft||1.7)-S.focus)*(1-Math.exp(-dt*(S.focusTo?7:5)));
 /* the soft light on the thing you point at */
 const on=(S.hover&&S.hover!=='me')||(S.view==='thing'&&S.back==='stall'&&S.lit)?1:0;S.hl+=(on-S.hl)*(1-Math.exp(-dt*6));
 if(S.lit&&things[S.lit]){const a=things[S.lit].at;tmp.copy(camera.position).sub(a).setLength(1.15);glow.position.copy(a).add(tmp).add(V(-.15,.55,0));glow.target.position.copy(a);glow.target.updateMatrixWorld();const big=S.lit==='ride'||S.lit==='horses';glow.intensity=big?0:7.5*S.hl;view.children[0].material.uniforms.g.value=1.6*(1+.25*(S.lit==='ride'?S.hl:0));{const out=S.lit==='ride'&&(S.view==='thing'||S.flying?.goal);S.dustNow+=((out?.018:S.dust)-S.dustNow)*.06;}lamp.intensity=(S.view==='aisle'?6:4.5)*(1+1.6*(S.lit==='horses'?S.hl:0));}
 if(tag.classList.contains('on')&&S.hover){const w=S.hover==='me'?headAt().add(V(.62,-.10,.1)):things[S.hover].at;tmp.copy(w).project(camera);const tw=tag.offsetWidth,th=tag.offsetHeight;let x=(tmp.x*.5+.5)*innerWidth,y=(.5-tmp.y*.5)*innerHeight;const lo={ride:.5,horses:-.9,journey:-1.7,shop:-2.0,pets:-1.9,me:.9,tack:.95,map:.85,club:.35,breeding:.75}[S.hover]??.55;y+=th*lo;x=clamp(x,tw/2+16,innerWidth-tw/2-16);y=clamp(y,10,innerHeight-th-10);tag.style.transform=`translate(${(x-tw/2).toFixed(1)}px,${y.toFixed(1)}px)`;}
 {const k=n++%4;if(k===0)sun.shadow.needsUpdate=true;else if(k===2)key.shadow.needsUpdate=true;}          // the horses only breathe here: the two shadows take turns
 renderer.info.reset();post.render(scene,camera,{time:S.time,focus:S.focus,lens:S.lens,exposure:S.exposure,dust:S.dustNow||S.dust,fade:S.fade,shade:S.shade,dim:S.hl*(S.view==='stall'?1:.6)});}
let petTick=null;
buildPet({scene,THREE,at:V(-.18,0,-1.18),strawH}).then(p=>{things.pets=p;petTick=p.tick;}).catch(e=>console.warn('pet',e.message));
window.__stall={THREE,scene,camera,renderer,M,barn,view,post,S,L,SUN,lights:{sun,door,key,glow,lamp},stable,me,things,step,pose,fly,open,setHover,goHome,select,loadRow,HOME,AISLE,ready:false};
/* a slower computer gets a slightly softer picture before it gets a jerky one: after two seconds of slow frames, draw fewer pixels */
function pace(ms){if(params.has('qa')||S.hold||document.hidden||!S.ready||ms>250)return;S.avg+=(ms-S.avg)*.04;S.slow=clamp(S.slow+(S.time>3&&S.avg>20?ms:-ms),0,4000);if(S.slow>2000&&S.q>.62){S.q=Math.max(.62,S.q*.87);S.slow=0;resize();}}
function frame(now){pace(now-last);const dt=Math.min(.05,(now-last)/1000||.016);last=now;if(!S.hold)step(dt);requestAnimationFrame(frame);}
measure();requestAnimationFrame(t=>{last=t;frame(t);requestAnimationFrame(()=>{S.ready=true;document.body.classList.remove('loading');window.__stall.ready=true;setTimeout(loadRow,900);});});
