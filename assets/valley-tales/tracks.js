/* The long way next door: somebody comes to Ilse's door every morning over the whole ridge, and lives ten steps away. */
import {plain} from './props.js?v=valley-tales-1';
import {createHoofPrints} from '../hoof-prints.mjs?v=snow-light-1';
import {RIDGE,along} from './places2.mjs?v=1';
import {TRACKS as SAY} from './words.mjs?v=valley-tales-3';
const STEP=.72,BOOTS=1.72,MORNING=d=>d>.27&&d<.46;
export async function createTracks(G,S,store){
 const {T,W,P}=S,scene=G.scene,group=new T.Group(),ground=W.groundH;group.name='Valley tale | the long way next door';group.userData.collisionIgnore=true;
 const {trail:TRAIL,ilse:HERS,tomas:HIS,bench:BENCH,stand:STAND}=RIDGE,way=along(TRAIL,STEP),ALL=way.length;
 /* The snow of this tale keeps its prints: they are not among the nine hundred of the rider's own horse. */
 const kindAt=(x,z)=>{const k=G.hoofPrints?.kindAt?.(x,z);return k&&{deep:2.1,white:1,lift:k.lift||0};};
 const boots=createHoofPrints({THREE:T,scene,heightAt:ground,kindAt,most:Math.ceil(ALL*1.3)+140}),steps=createHoofPrints({THREE:T,scene,heightAt:ground,kindAt,most:260});boots.mesh.name='Valley tale | boot prints';steps.mesh.name='Valley tale | steps between the doors';
 const mark=RIDGE.marks.map(q=>{const i=Math.min(ALL-1,Math.round(q*(ALL-1)));return {...way[i],i};});
 /* Behind which tree somebody stood: the nearest one to the second place, or none. */
 let trunk=null;{const m=mark[1];let best=7;for(const c of W.colliders||[]){if(!(c.height>3))continue;const d=Math.hypot(c.x-m.x,c.z-m.z);if(d<best&&d>.5){best=d;trunk=c;}}}
 function press(){
  boots.clear();let left=false,skip=0;const put=(x,z,h,side,k=1)=>boots.press(1,x+Math.cos(h)*side*.15,z-Math.sin(h)*side*.15,[Math.sin(h+side*.12),Math.cos(h+side*.12)],BOOTS,k),sat=mark[3].i,hare=mark[2].i;
  for(let i=0;i<ALL;i++){const o=way[i];if(i>sat-3&&i<sat+2)continue;if(i===hare-1||i===hare){continue;}
   // cold toes: every fifth step is made on the same foot again
   if(!(skip=(skip+1)%5))left=!left;left=!left;put(o.x,o.z,o.h,left?1:-1);}
  // trodden round and round, behind the tree
  {const m=trunk?{x:trunk.x+(trunk.x-HERS[0])/Math.hypot(trunk.x-HERS[0],trunk.z-HERS[1])*(trunk.r+.55),z:trunk.z+(trunk.z-HERS[1])/Math.hypot(trunk.x-HERS[0],trunk.z-HERS[1])*(trunk.r+.55)}:mark[1],to=Math.atan2(HERS[0]-m.x,HERS[1]-m.z);const w=mark[1],n=Math.floor(Math.hypot(m.x-w.x,m.z-w.z)/STEP),h=Math.atan2(m.x-w.x,m.z-w.z);for(let i=1;i<=n;i++){const q=i/(n+1);put(w.x+(m.x-w.x)*q,w.z+(m.z-w.z)*q,h,i%2?1:-1);put(w.x+(m.x-w.x)*q+.7*Math.cos(h),w.z+(m.z-w.z)*q-.7*Math.sin(h),h+Math.PI,i%2?1:-1);}
   for(let i=0;i<15;i++){const a=i*2.4,r=.16+.62*Math.sqrt(i/15);put(m.x+Math.cos(a)*r,m.z+Math.sin(a)*r,to+(i%3-1)*.5,i%2?1:-1,.9);}}
  // both boots side by side, and what they waited for: across the way in leaps, two small prints and two long ones
  {const m=way[Math.max(0,hare-2)],o=way[hare];put(m.x,m.z,m.h,1);put(m.x,m.z,m.h,-1);const a=o.h+Math.PI/2+.25;for(let i=-9;i<=9;i++){const x=o.x+Math.sin(a)*i*1.05+Math.sin(i*1.3)*.12,z=o.z+Math.cos(a)*i*1.05,c=Math.cos(a),s=Math.sin(a),spot=(f,r,k)=>boots.press(0,x+s*f+c*r,z+c*f-s*r,[s,c],k,.8);spot(-.26,.02,.46);spot(-.03,-.02,.46);spot(.28,.10,.68);spot(.28,-.10,.68);}}
  // somebody sat down: two deep hollows, two long lines of heels, and a hand on each side
  {const o=way[sat],c=Math.cos(o.h),s=Math.sin(o.h),spot=(f,r,k,turn=0,deep=1.2)=>boots.press(0,o.x+s*f+c*r,o.z+c*f-s*r,[Math.sin(o.h+turn),Math.cos(o.h+turn)],k,deep);spot(-.12,.17,2.7,Math.PI,.9);spot(-.12,-.17,2.7,Math.PI,.9);for(let i=0;i<8;i++)for(const r of[.18,-.19])spot(.40+i*.13,r,.85,0,.7);spot(-.08,.66,1.3,.4,.8);spot(-.14,-.68,1.3,-.4,.8);}
 }
 /* ---- the path from door to door: it grows every time somebody rides along it ---- */
 const LEN=Math.hypot(HIS[0]-HERS[0],HIS[1]-HERS[1]),dir=[(HIS[0]-HERS[0])/LEN,(HIS[1]-HERS[1])/LEN],bend=q=>Math.sin(q*Math.PI)*.45,spotAt=(q,side=0)=>{const b=bend(q)+side;return [HERS[0]+dir[0]*LEN*q+dir[1]*b,HERS[1]+dir[1]*LEN*q-dir[0]*b];};
 const trodden=(()=>{const NU=Math.ceil(LEN/.25),NV=8,wide=.62,pos=[],nor=[],col=[],uv=[],ix=[];for(let i=0;i<=NU;i++)for(let j=0;j<=NV;j++){const q=i/NU,v=j/NV*2-1,edge=wide*(1+.14*Math.sin(i*1.9+j)+.10*Math.sin(i*.7)),[x,z]=spotAt(q,v*edge),y=ground(x,z)+.024,d=.12,sx=(ground(x+d,z)-ground(x-d,z))/(2*d),sz=(ground(x,z+d)-ground(x,z-d))/(2*d),l=Math.hypot(sx,1,sz),a=Math.min(1,(1-Math.abs(v))*2.1)*Math.min(1,q*9,(1-q)*9);pos.push(x,y,z);nor.push(-sx/l,1/l,-sz/l);const n=.93+.07*Math.sin(i*2.7+j*1.9)*Math.sin(i*1.1-j*2.3);col.push(.55*n,.64*n,.80*n,a);uv.push(x*.5,z*.5);}
  for(let i=0;i<NU;i++)for(let j=0;j<NV;j++){const q=i*(NV+1)+j;ix.push(q,q+1,q+NV+1,q+1,q+NV+2,q+NV+1);}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('color',new T.Float32BufferAttribute(col,4));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);
  // like the prints, it has no colour of its own: it only makes the snow under it a little darker and bluer
  const m=new T.ShaderMaterial({name:'Valley tale | trodden snow',uniforms:{much:{value:0}},vertexShader:'attribute vec4 color;varying vec4 vC;void main(){vC=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float much;varying vec4 vC;void main(){gl_FragColor=vec4(mix(vec3(1.),vC.rgb,vC.a*much),1.);}',transparent:true,depthWrite:false,toneMapped:false,blending:T.CustomBlending,blendSrc:T.ZeroFactor,blendDst:T.SrcColorFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,side:T.DoubleSide}),o=plain(new T.Mesh(g,m),false);o.name='The path next door';o.renderOrder=1.1;return o;})();group.add(trodden);
 const fade=dt=>{const u=trodden.material.uniforms.much;u.value+=(trodden.userData.to-u.value)*(1-Math.exp(-dt*2));};
 let level=-1;function tread(n,now=true){if(n===level)return;level=n;const to=[0,.34,.62,.90][n];trodden.userData.to=to;if(now)trodden.material.uniforms.much.value=to;trodden.visible=n>0;steps.clear();if(!n)return;
  for(let r=0;r<n;r++){const back=r%2,m=Math.floor(LEN/.55);for(let i=1;i<m;i++){const q=i/m,[x,z]=spotAt(back?1-q:q,(i%2?.13:-.13)+(r-1)*.10),h=Math.atan2(dir[0],dir[1])+(back?Math.PI:0);steps.press(n===3&&r===2?1:0,x,z,[Math.sin(h),Math.cos(h)],.95,.8);}}}

 /* ---- a bench between the doors, with two cups that steam ---- */
 const set=new T.Group();set.name='The bench next door';group.add(set);const steam=[];let bench=null;
 async function furnish(){if(bench)return;const land=await G.hobsRound.makeLand(),kit=await G.hobsRound.load()||G.hobsRound.kit;if(!land||!kit||bench)return;bench=land.bench(BENCH[0],BENCH[1],BENCH[2]);bench.position.y-=.05;set.add(bench);
  const c=Math.cos(BENCH[2]),s=Math.sin(BENCH[2]),y=bench.position.y+land.SEAT;for(const [id,u]of[['post3',.10],['doctor5',-.10]]){const o=kit.make({id,kind:'cup'});o.scale.setScalar(1.25);o.position.set(BENCH[0]+u*c+.08*s,y,BENCH[1]-u*s+.08*c);o.rotation.y=BENCH[2]+u*9;set.add(o);for(let i=0;i<3;i++){const m=new T.Sprite(new T.SpriteMaterial({name:'Valley tale | steam',map:puff(),transparent:true,depthWrite:false,opacity:0,color:'#ffffff'}));m.raycast=()=>{};m.userData.tale=true;m.userData.o=[o.position.x,y+.10,o.position.z,i/3];set.add(m);steam.push(m);}}
  W.colliders?.push({x:BENCH[0],z:BENCH[1],r:.75});}
 let cloud=null;const puff=()=>{if(cloud)return cloud;const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,2,32,32,31);g.addColorStop(0,'rgba(255,255,255,.55)');g.addColorStop(.5,'rgba(255,255,255,.20)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);cloud=new T.CanvasTexture(c);cloud.colorSpace=T.SRGBColorSpace;return cloud;};
 let whole=false;scene.add(group);await furnish().catch(()=>{});Promise.resolve(G.programWarmup?.soon?.(group,6000,{files:true})).catch(()=>{}).then(()=>{whole=true;});

 const step=()=>store.step('tracks'),ilse=()=>S.person('ilse'),tomas=()=>S.person('tomas');let seen=0,passes=0,last='',off=0,place='',slow=0,pressed=false,hinted=false;
 const seat=u=>{const c=Math.cos(BENCH[2]),s=Math.sin(BENCH[2]);return [BENCH[0]+u*c+.02*s,BENCH[1]-u*s+.02*c];};
 function sitDown(){for(const [p,u]of[[ilse(),.44],[tomas(),-.44]]){if(!p)continue;const [x,z]=seat(u);p.put(x,z,BENCH[2]);p.seat(true,true);}}
 function places(){if(S.busy)return;const want=step()==='done'&&MORNING(S.sky.now)?'bench':'';if(want===place)return;if(Math.hypot(P.pos.x-BENCH[0],P.pos.z-BENCH[1])<42)return;place=want;if(want)sitDown();else{ilse()?.release();tomas()?.release();}}
 function show(){const s=step(),on=s===''||s==='trail'||s==='back';if(on&&!pressed){pressed=true;press();}boots.mesh.visible=on;set.visible=s==='done';if(s==='done')tread(3);else if(s!=='path')tread(0);places();}

 /* ---- the talks ---- */
 async function atDoor(S){await S.say(...SAY.door);store.advance('tracks','trail');}
 async function toTomas(S){
  await S.talk('tomas',SAY.over,[SAY.soDid]);await S.talk('tomas',SAY.straight,[SAY.why]);await S.talk('tomas',SAY.came,[SAY.say,SAY.knock]).then(async a=>{await S.talk('tomas',a?SAY.coward:SAY.little,['\u2026']);});await S.talk('tomas',SAY.not,[SAY.think]);S.endTalk();passes=0;last='';if(store.advance('tracks','back'))store.note('snow',SAY.pathAsk[1]);
 }
 /* ---- reading, from the saddle ---- */
 function reading(){
  // whoever cuts a corner goes on from where the prints are met again
  for(let i=seen;i<mark.length;i++)if(Math.hypot(P.pos.x-mark[i].x,P.pos.z-mark[i].z)<(i===1?5.4:4.2)){store.note('snow',SAY.marks[i]);seen=i+1;return;}
  const e=way[ALL-1];if(seen>=mark.length-1&&Math.hypot(P.pos.x-e.x,P.pos.z-e.z)<5.5)S.play('tracks:door',atDoor,{film:false});
 }
 /* ---- there and back, until it is a path ---- */
 function treading(dt){
  fade(dt);const at=o=>Math.hypot(P.pos.x-o[0],P.pos.z-o[1])<2.3,here=at(HERS)?'ilse':at(HIS)?'tomas':'';
  const rx=P.pos.x-HERS[0],rz=P.pos.z-HERS[1];off=Math.max(off,Math.abs(rx*dir[1]-rz*dir[0]));if(!here)return;if(here===last){off=0;return;}const good=last&&off<3.4&&!P.flying;last=here;off=0;if(!good)return;
  passes++;tread(Math.min(3,passes),false);store.note('snow',SAY.paths[Math.min(2,passes-1)]);S.beep(520,640,.12,'sine',.03);if(passes>=3){hold=2.4;}
 }
 let hold=0;
 /* ---- the next morning ---- */
 async function morning(S){
  const i=ilse(),t=tomas(),at=(o,y)=>[o[0],y,o[1]],mid=spotAt(.5);await S.veil(1,.7);await furnish().catch(()=>{});await S.until(()=>whole||S.run?.fast,6);S.sky.hold(.318,.05);boots.mesh.visible=false;tread(3);set.visible=true;place='bench';
  const a=spotAt(.10),b=spotAt(.86),h0=Math.atan2(b[0]-a[0],b[1]-a[1]);i.seat(false,true);t.seat(false,true);i.put(HERS[0],HERS[1],h0);t.put(b[0],b[1],h0+Math.PI);i.see('tomas');t.see('ilse');S.stand(STAND[0],STAND[1],STAND[2]);
  const side=(q,s,y)=>{const p=spotAt(q,s);return [p[0],y,p[1]];},out=RIDGE.side||1;
  S.cut(side(1.25,out*2.6,2.1),side(.35,0,.6),{fov:40,to:side(1.05,out*2.3,1.9),sec:10});await S.veil(0,.8);await S.say(...SAY.morning);const come=t.walk([spotAt(.45),spotAt(.215)],{speed:.85});await S.wait(1.2);await come;
  S.cut(side(.42,out*1.55,1.55),side(.02,0,1.52),{fov:30,to:side(.36,out*1.35,1.55),sec:12});await S.say(...SAY.short[0]);S.cut(side(-.10,out*1.35,1.60),side(.25,0,1.55),{fov:30,to:side(-.05,out*1.15,1.6),sec:12});await S.say(...SAY.short[1]);
  S.cut(side(.17,out*3.5,1.5),side(.125,0,1.32),{fov:38,to:side(.15,out*3.1,1.48),sec:16});for(const l of SAY.sat)await S.say(...l);
  S.cut(side(-.08,out*1.35,1.60),side(.25,0,1.55),{fov:28,to:side(-.04,out*1.2,1.6),sec:8});await S.say(...SAY.seven2[0]);S.cut(side(.42,out*1.45,1.55),side(.02,0,1.52),{fov:28,to:side(.36,out*1.3,1.55),sec:12});await S.say(...SAY.seven2[1]);await S.say(...SAY.come[0]);S.cut(side(-.08,out*1.35,1.60),side(.25,0,1.55),{fov:28,sec:8});await S.say(...SAY.come[1]);
  // two on a bench, and eleven steps
  await S.veil(1,.6);sitDown();S.sky.hold(.345,6);const f=(u,v,y)=>{const c=Math.cos(BENCH[2]),s=Math.sin(BENCH[2]);return [BENCH[0]+u*c+v*s,y,BENCH[1]-u*s+v*c];};i.see('tomas');t.see([mid[0],mid[1]]);S.cut(f(.9,2.5,1.15),f(0,0,.88),{fov:36,to:f(.3,2.9,1.2),sec:12});await S.veil(0,.7);await S.wait(1.6);t.see('ilse');await S.say(...SAY.end);await S.wait(1.2);S.cut(f(1.6,4.6,2.2),f(-.3,0,.8),{fov:38,to:f(2.4,6.4,3.0),sec:9});await S.wait(3.2);
  const won=store.finish('tracks','path');await S.veil(1,.9);show();S.film(false);await store.page('tracks',won);await S.veil(0,.8);
 }
 function tick(dt){
  const s=step();if(boots.mesh.visible)boots.light();if(level>0)steps.light();steps.mesh.visible=level>0;slow-=dt;if(slow<=0){slow=.5;places();}
  if(set.visible)for(const m of steam){const [x,y,z,k]=m.userData.o,u=(S.clock*.32+k)%1;m.position.set(x+Math.sin(S.clock*.9+k*9)*.02*u,y+u*.24,z+Math.cos(S.clock*.7+k*7)*.02*u);m.scale.setScalar(.05+.13*u);m.material.opacity=.34*Math.sin(u*Math.PI);}
  if(S.busy||store.apart)return;if(s==='trail')reading();else if(s==='path'){if(hold>0){hold-=dt;fade(dt);if(hold<=0)S.play('tracks:morning',morning);}else treading(dt);}
 }
 show();
 return {id:'tracks',group,show,tick,toTomas,morning,mark,way,boots,steps,
  target(s){if(s==='trail'){const m=mark[seen]||way[ALL-1];return {x:m.x,z:m.z};}if(s==='back'){const t=tomas();return t&&{x:t.x,z:t.z};}if(s==='path'){const o=last==='ilse'?HIS:HERS;return {x:o[0],z:o[1]};}return null;},
  talk(id,s){if(id==='tomas'&&s==='back'){S.play('tracks:tomas',toTomas,{film:false});return true;}return s==='path'&&(id==='tomas'||id==='ilse');},
  get state(){return {seen,passes,last,place,prints:boots.pressed,level,bench:!!bench};},
  dispose(){boots.mesh.removeFromParent();steps.mesh.removeFromParent();group.removeFromParent();}};
}
export async function ask(S){
 await S.talk('ilse',SAY.ask,[SAY.what]);await S.talk('ilse',SAY.ridge,[SAY.warm]);await S.talk('ilse',SAY.seven,[SAY.nobody]);await S.talk('ilse',SAY.flint,[SAY.go]);return true;
}
export const after=async()=>{};
