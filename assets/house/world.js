/* The room in the running game. It lies far outside the valley. While somebody is in it the valley is not drawn; the floor, the walls
   and the camera ask the room; the sun of the valley falls through its windows, and what one sees outside them is a picture of the
   land round the house, taken at the moment one comes in. Everything is asked from where the rider is: whoever leaves by any way at
   all (a race, the map) gets the valley back at once. */
import {OFFSET,ROOM,DOOR,HEARTH,KEEP,pieceOf,angle} from './plan.mjs?v=1';
import {buildRoom} from './room.js?v=light-1';
import {createPieces} from './pieces.js?v=dragon-family-1';
import {inSteps} from '../in-steps.mjs?v=1';
import {smallMemory} from '../small-memory.mjs?v=light-1';
const clamp=(x,a,b)=>x<a?a:x>b?b:x,soft=(a,b,x)=>{const k=clamp((x-a)/(b-a),0,1);return k*k*(3-2*k);};
const VIEW=smallMemory()?512:1024,ENV=64;
export async function createHouse({G,onIn,onOut}){
 const T=G.THREE,WD=G.world,P=G.horse.player,[X,Y,Z]=OFFSET,W=ROOM.w/2,D=ROOM.d/2,R=G.renderer;
 /* ---- the land outside, all round, in one long picture ---- */
 const land=new T.WebGLRenderTarget(VIEW*4,VIEW,{type:T.HalfFloatType,generateMipmaps:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:true,samples:4}),eye=new T.PerspectiveCamera(90,1,5.6,2600);
 const paneU={land:{value:land.texture},tint:{value:[0,1,2,3].map(()=>new T.Color(1,1,1))},bright:{value:1},sheen:{value:new T.Color(0,0,0)}};
 const pane=new T.ShaderMaterial({name:'House | window view',uniforms:paneU,vertexShader:'varying vec3 vP,vN;void main(){vec4 p=modelMatrix*vec4(position,1.);vP=p.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*p;}',
  fragmentShader:`uniform sampler2D land;uniform vec3 tint[4],sheen;uniform float bright;varying vec3 vP,vN;
void main(){vec3 d=normalize(vP-cameraPosition);float ax=abs(d.x),az=abs(d.z),m=max(ax,az);float f,u;if(ax>az){f=d.x>0.?0.:1.;u=d.x>0.?d.z:-d.z;}else{f=d.z>0.?2.:3.;u=d.z>0.?-d.x:d.x;}
 float v=d.y/m;v=v<-.10?-.10-.22*(1.-exp((v+.10)*1.6)):v;vec3 c=texture2D(land,vec2((f+clamp(u/m*.5+.5,.003,.997))*.25,clamp(v*.5+.5,.004,.996))).rgb;float k=pow(1.-abs(dot(d,vN)),4.);vec3 now=f<.5?tint[0]:f<1.5?tint[1]:f<2.5?tint[2]:tint[3];gl_FragColor=vec4(c*now*bright*(1.-.5*k)+sheen*(.02+.5*k),1.);}`});
 const room=await inSteps(buildRoom({G,view:{material:pane}})),pieces=createPieces({G,room}),{root,light}=room;root.position.set(X,Y,Z);root.visible=false;root.updateMatrixWorld(true);G.scene.add(root);
 const inside=(x,z)=>Math.abs(x-X)<W+3&&Math.abs(z-Z)<D+3,here=()=>inside(P.pos.x,P.pos.z);

 /* ---- the ground, the walls and the name of the place ---- */
 const E=G.endless,old={},REGION={name:'🏠 Home',id:'house',biome:'house',x:X,z:Z,r:20};const take=(name,fn)=>{old[name]=E[name];E[name]=(...q)=>fn(...q);};
 take('groundOutside',(x,z)=>inside(x,z)?Y:old.groundOutside(x,z));
 take('hold',p=>inside(p.x,p.z)||old.hold(p));
 take('regionAt',(x,z)=>inside(x,z)?REGION:old.regionAt(x,z));
 take('solid',(p,above)=>inside(p.x,p.z)?walls(p):old.solid(p,above));
 take('cameraLimit',(from,to,r)=>inside(from.x,from.z)?1:old.cameraLimit(from,to,r));
 const BODY=.24;
 /** a person keeps off the walls, the chimney and what stands on the floor */
 function walls(p){let x=clamp(p.x-X,-W+BODY,W-BODY),z=clamp(p.z-Z,-D+BODY,D-BODY);
  for(let n=0;n<3;n++){const hz=-D+HEARTH.deep+.10+BODY;if(z<hz&&Math.abs(x-HEARTH.x)<HEARTH.w/2+BODY){const side=HEARTH.w/2+BODY-Math.abs(x-HEARTH.x);if(side<hz-z)x+=Math.sign(x-HEARTH.x||1)*side;else z=hz;}
   for(const o of pieces.all){if(o.held||o.q.place!=='f'&&!(o.q.place==='t'&&o.r.y===0))continue;const a=angle(o.r.t),c=Math.cos(a),s=Math.sin(a),dx=x-o.r.x/100,dz=z-o.r.z/100;let u=dx*c-dz*s,v=dx*s+dz*c;
    if(o.q.round){const r=o.q.size[0]/2+BODY-.06,l=Math.hypot(u,v);if(l<r){const k=r/(l||1e-3);u*=k;v*=k;}else continue;}
    else{const w=o.q.size[0]/2+BODY-.06,d=o.q.size[2]/2+BODY-.06;if(Math.abs(u)>=w||Math.abs(v)>=d)continue;if(w-Math.abs(u)<d-Math.abs(v))u=Math.sign(u||1)*w;else v=Math.sign(v||1)*d;}
    x=o.r.x/100+u*c+v*s;z=o.r.z/100-u*s+v*c;}
   x=clamp(x,-W+BODY,W-BODY);z=clamp(z,-D+BODY,D-BODY);}
  p.x=X+x;p.z=Z+z;}

 /* ---- the light ---- */
 const sun=G.scene.children.find(o=>o.isDirectionalLight&&o.castShadow),hemi=G.scene.children.find(o=>o.isHemisphereLight),air=G.worldFinish?.air,ambient=G.ambient,lent=[0,1,2].map(i=>{const l=G.lampLight.lamp(0xffffff,0,9,2);l.name='House | light '+(i+1);G.scene.add(l);return l;});
 const SKY_DAY=new T.Color(.86,.95,1.08),SKY_GOLD=new T.Color(1.10,.74,.46),SKY_NIGHT=new T.Color(.020,.032,.070),SUN_HIGH=new T.Color('#fff0d6'),SUN_LOW=new T.Color('#ff9f55'),MOON=new T.Color('#a9c2f0'),tmp=new T.Color(),tmp2=new T.Color(),was_=new T.Color(),v0=new T.Vector3(),v1=new T.Vector3(),toSun=new T.Vector3(),UP=new T.Vector3(0,1,0);
 const S={level:1.0,sky:3.3,sun:9.5,moon:1.1,hemi:.16,exposure:1.0,out:1.3,fire:1,back:1.0,rider:1.5};   // the strengths, all in one place
 let on=false,kept=null,seconds=0,look=0,shots=[40,40,40,40],wait=0,night=0,lampsOn=true;const lamps=[];
 const elevNow=()=>-12+66*(.5-.5*Math.cos((G.time?.dayT?.()??.5)*Math.PI*2)),dayOf=e=>soft(-4,12,e);
 function sky(e,out){const d=soft(-3,14,e),g=soft(20,4,e)*soft(-6,1,e),n=1-soft(-7,0,e);return out.copy(SKY_DAY).multiplyScalar(d*(1-.45*g)).add(tmp2.copy(SKY_GOLD).multiplyScalar(g*.55)).add(tmp2.copy(SKY_NIGHT).multiplyScalar(n)).multiplyScalar(1-.42*(globalThis._weather?.grey||0));}
 function lighting(dt){const e=elevNow(),U=light.U,sunny=e>-1.5,grey=globalThis._weather?.grey||0;night=1-soft(-2,9,e);
  // the sun or the moon: WD.sunOff points at it already
  if(api.turn)WD.sunOff.applyAxisAngle(UP,-api.turn);toSun.copy(WD.sunOff).normalize();const strong=(sunny?S.sun*soft(-1,9,e)*(1-.86*grey):S.moon*soft(-1.5,-7,e));if(sun){sun.position.copy(P.pos).addScaledVector(toSun,95);sun.color.copy(sunny?tmp.copy(SUN_LOW).lerp(SUN_HIGH,soft(4,28,e)):MOON);sun.intensity=strong*S.level;}
  sky(e,U.hsSky.value).multiplyScalar(S.sky*S.level);if(hemi){hemi.color.copy(U.hsSky.value).multiplyScalar(1/S.sky).lerp(tmp.set('#ffd9a8').multiplyScalar(.5),night*.7);hemi.groundColor.copy(hemi.color).multiplyScalar(.7);hemi.intensity=S.hemi*(1+.4*night);}
  // where the sun lands it lights the room a second time
  const hits=[];if(strong>.05)for(const w of room.windows){const dot=w.n[0]*-toSun.x+w.n[2]*-toSun.z;if(dot<.04)continue;const t=Math.min(toSun.y>1e-3?w.y/toSun.y:1e9,wallAt(w,toSun)),x=w.x-toSun.x*t,z=w.z-toSun.z*t,y=Math.max(.02,w.y-toSun.y*t);hits.push([w.area*dot,x,y,z]);}
  hits.sort((a,b)=>b[0]-a[0]);for(let i=0;i<2;i++){const h=hits[i],p=U.hsPatch.value[i],c=U.hsPatchC.value[i];if(h){p.set(h[1],h[2]+.05,h[3],h[0]);c.copy(sun.color).multiply(tmp.setRGB(.52,.40,.29)).multiplyScalar(strong*S.level*.62);}else{p.set(0,0,0,.001);c.setRGB(0,0,0);}}
  // the view from the windows gets darker and bluer with the evening
  const now=dayOf(e);sky(e,tmp);shots.forEach((at,i)=>{sky(at,was_);paneU.tint.value[i].setRGB(...['r','g','b'].map(k=>clamp((tmp[k]+.004)/(was_[k]+.004),0,3)));});paneU.bright.value=S.out*(1+.5*now);paneU.sheen.value.setRGB(.5,.36,.2).multiplyScalar(night);
  // lamps and fire
  const flick=.86+.09*Math.sin(seconds*9.3)+.06*Math.sin(seconds*17.9+1)+.05*Math.sin(seconds*31.1);let n=0;lamps.length=0;if(api.fire){lamps.push({x:HEARTH.x,y:.42,z:-D+HEARTH.deep+.10,c:[1,.60,.29],k:(2.2+3.8*night)*flick*S.fire,far:7});}
  for(const o of pieces.all){const f=o.q.glow||null;if(o.flame)o.flame.visible=!o.r.off&&night>.05;if(o.r.off||o.held)continue;if(f){const k=f[4]*night;if(k<.02)continue;tmp.set(f[3]);lamps.push({x:o.r.x/100,y:(o.q.place==='c'?ROOM.h:o.r.y/100)+f[1],z:o.r.z/100,c:tmp.toArray(),k:k*1.15,far:9});}else if(o.q.fire){const a=angle(o.r.t);lamps.push({x:o.r.x/100+Math.sin(a)*o.q.fire[2],y:o.q.fire[1],z:o.r.z/100+Math.cos(a)*o.q.fire[2],c:[1,.58,.28],k:(1.2+1.6*night)*flick,far:5});}}
  if(night>.02&&lamps.length<2+(api.fire?1:0)&&api.candle)lamps.push({x:HEARTH.x+.72,y:HEARTH.shelf+.20,z:-D+.30,c:[1,.74,.42],k:2.8*night*(.94+.06*flick),far:6});
  lamps.sort((a,b)=>b.k-a.k);for(let i=0;i<U.hsLamp.value.length;i++){const l=lamps[i];if(l){U.hsLamp.value[i].set(l.x,l.y,l.z,l.far);U.hsLampC.value[i].setRGB(l.c[0],l.c[1],l.c[2]).multiplyScalar(l.k);}else U.hsLamp.value[i].w=0;}
  room.ember.emissiveIntensity=api.fire?1.7+1.2*flick:0;room.fire.visible=api.fire;U.hsBack.value=S.back;
  /* the rider is lit by the three lamp places of the game: the windows and lamps that count most where the rider is */
  const px=P.pos.x-X,pz=P.pos.z-Z,near=[];for(const l of lamps)near.push([l.k/(1+(l.x-px)**2+(l.y-1.3)**2+(l.z-pz)**2),l.x,l.y,l.z,l.c[0],l.c[1],l.c[2],l.k,l.far]);const s=U.hsSky.value;for(const w of room.windows){const dx=px-w.x,dz=pz-w.z,r=dx*dx+dz*dz+.4,c=Math.max(0,(dx*w.n[0]+dz*w.n[2])/Math.sqrt(r)),k=w.area*c;near.push([Math.max(s.r,s.g,s.b)*k/(1+r),w.x-w.n[0]*.35,w.y+.2,w.z-w.n[2]*.35,s.r,s.g,s.b,k,14]);}
  near.sort((a,b)=>b[0]-a[0]);lent.forEach((l,i)=>{const q=near[i];if(!q||q[0]<.004){l.intensity=0;return;}l.position.set(X+q[1],Y+q[2],Z+q[3]);l.color.setRGB(Math.max(0,q[4]),Math.max(0,q[5]),Math.max(0,q[6]));l.intensity=q[7]*S.rider;l.distance=q[8];});
  G.scene.fog.density=0;if(air)air.amount=0;if(G.look?.hour)G.look.hour(S.exposure*api.bright,1+.4*night,0);else R.toneMappingExposure=S.exposure*api.bright;}
 /** how far a sunbeam from the middle of a window goes before it meets a wall */
 function wallAt(w,s){let t=1e9;if(s.x>1e-4)t=Math.min(t,(w.x+W)/s.x||1e9);if(s.x<-1e-4)t=Math.min(t,(w.x-W)/s.x||1e9);if(s.z>1e-4)t=Math.min(t,(w.z+D)/s.z||1e9);if(s.z<-1e-4)t=Math.min(t,(w.z-D)/s.z||1e9);return t>.05?t:1e9;}

 /* ---- what the walls throw back: a small picture of the room from its middle, one side in each frame ---- */
 const cube=new T.WebGLCubeRenderTarget(ENV,{type:T.HalfFloatType,generateMipmaps:false,minFilter:T.LinearFilter}),cubeCam=new T.CubeCamera(.05,20,cube),pmrem=new T.PMREMGenerator(R);cubeCam.position.set(X,Y+1.45,Z+.35);let envMap=null,face=0,age=0,envKey='',rounds=0;
 function shootFace(i){if(cubeCam.coordinateSystem!==R.coordinateSystem){cubeCam.coordinateSystem=R.coordinateSystem;cubeCam.updateCoordinateSystem();}cubeCam.updateMatrixWorld(true);const was=R.getRenderTarget(),a=R.getActiveCubeFace(),b=R.getActiveMipmapLevel(),sh=R.shadowMap.autoUpdate,hid=[],put=Object.values(room.parts).filter(o=>!o.visible);R.shadowMap.autoUpdate=false;for(const o of[...bodies(),...root.children.filter(o=>o.userData.page)])if(o?.visible){o.visible=false;hid.push(o);}for(const o of put)o.visible=true;   // the page folds walls away: the light in the room is that of a whole room all the same
  try{R.setRenderTarget(cube,i);R.clear();R.render(G.scene,cubeCam.children[i]);}finally{for(const o of hid)o.visible=true;for(const o of put)o.visible=false;R.setRenderTarget(was,a,b);R.shadowMap.autoUpdate=sh;}}
 const bodies=()=>[G.onFoot?.walker?.(),P.mesh,G.onFoot?.horse?.()?.group];
 function develop(){const sh=R.shadowMap.autoUpdate;R.shadowMap.autoUpdate=false;try{const t=pmrem.fromCubemap(cube.texture,envMap);envMap=t;t.texture.name='House | what the room throws back';G.scene.environment=t.texture;}finally{R.shadowMap.autoUpdate=sh;}}
 function environment(dt,all=false){if(all){for(let n=0;n<2;n++){for(let i=0;i<6;i++)shootFace(i);develop();}face=0;rounds=9;envKey=keyNow();age=0;return;}
  age+=dt;if(face===0){const k=keyNow();if(k===envKey&&rounds>=3||age<.6)return;if(k!==envKey){envKey=k;rounds=0;}age=0;rounds++;}
  shootFace(face);face=(face+1)%6;if(face===0)develop();}
 let changes=0;const keyNow=()=>[Math.round((G.time?.dayT?.()??0)*90),Math.round(night*8),room.style.w,room.style.f,changes,api.fire].join();pieces.onChange=()=>{changes++;};

 /* ---- the picture of the land, without people and horses, who would stand in it like stone: one side in each quarter, taken again when the light outside has changed too much for a tint ---- */
 const WAYS=[[1,0],[-1,0],[0,1],[0,-1]];
 function photograph(sides=[0,1,2,3]){const x=api.at?.x??P.pos.x,z=api.at?.z??P.pos.z,h=WD.groundH(x,z),was=R.getRenderTarget(),sh=R.shadowMap.autoUpdate,auto=R.autoClear,hid=[];R.shadowMap.autoUpdate=false;for(const o of[root,...bodies(),...(WD.npcList||[]).map(n=>n.g),...G.scene.children.filter(o=>o.userData.breed||o.name==='Horse to guide home'||/\| (farm)?house$/.test(o.name))])if(o?.visible){o.visible=false;hid.push(o);}
  try{R.autoClear=true;eye.position.set(x,h+(api.at?.up||2.1),z);land.scissorTest=true;for(const i of sides){eye.up.set(0,1,0);v0.copy(eye.position).add(v1.set(WAYS[i][0],0,WAYS[i][1]).applyAxisAngle(UP,api.turn));eye.lookAt(v0);eye.updateMatrixWorld();land.viewport.set(i*VIEW,0,VIEW,VIEW);land.scissor.set(i*VIEW,0,VIEW,VIEW);R.setRenderTarget(land);R.clear();R.render(G.scene,eye);shots[i]=elevNow();}}
  catch(e){console.warn('house, view',e);}finally{R.autoClear=auto;for(const o of hid)o.visible=true;R.setRenderTarget(was);R.shadowMap.autoUpdate=sh;}}
 /** while one is inside the valley is put away: it is taken out for one picture of one side, in the light it has just now */
 function again(sides){const env=G.scene.environment,fog=G.scene.fog.density;for(const o of kept.shown)o.visible=true;try{if(kept.update){kept.update.call(ambient,1,true);G.scene.environment=ambient.texture||env;}if(!fog)G.scene.fog.density=kept.fog;if(air&&!air.amount)air.amount=kept.air;photograph(sides);}finally{for(const o of kept.shown)o.visible=false;G.scene.environment=env;}}
 function outside(dt){wait-=dt;if(wait>0)return;wait=.5;sky(elevNow(),tmp);const l=tmp.r+tmp.g+tmp.b+.01;let worst=-1,most=2.1;shots.forEach((e,i)=>{sky(e,was_);const q=(was_.r+was_.g+was_.b+.01)/l,k=Math.max(q,1/q);if(k>most){most=k;worst=i;}});if(worst>=0)again([worst]);}

 /* ---- there and not there ---- */
 function show(){on=true;root.visible=true;const c=G.camera;kept={far:c.far,near:c.near,update:ambient?.update,shown:[],sun:sun?.intensity,hemi:hemi?.intensity,exp:R.toneMappingExposure,fog:G.scene.fog.density,air:air?.amount,env:G.scene.environment,look:G.look?.get?.()};G.look?.set?.({cool:0,contrast:1.05,sat:1.0});c.far=60;c.near=.12;c.updateProjectionMatrix();if(ambient)ambient.update=()=>false;document.body.classList.add('in-house');clearView(9);onIn?.();}
 function hide(){on=false;root.visible=false;const c=G.camera;c.far=kept.far;c.near=kept.near;c.updateProjectionMatrix();if(ambient){ambient.update=kept.update;G.scene.environment=ambient.texture||kept.env;}if(sun)sun.intensity=kept.sun;if(hemi)hemi.intensity=kept.hemi;R.toneMappingExposure=kept.exp;G.scene.fog.density=kept.fog;if(air)air.amount=kept.air;for(const o of kept.shown)o.visible=true;for(const l of lent)l.intensity=0;document.body.classList.remove('in-house');if(kept.look)G.look.set({cool:kept.look.cool,contrast:kept.look.contrast,sat:kept.look.sat});kept=null;for(const g of Object.values(room.parts))g.visible=true;onOut?.();}
 const mine=o=>o===root||o===G.onFoot?.walker?.()||o.isLight||o.isLamp||o===sun?.target||o.isCamera||o.userData?.mine;
 function clearView(dt){look-=dt;if(look>0)return;look=.4;for(const o of G.scene.children)if(o.visible&&!mine(o)&&!kept.shown.includes(o)){o.visible=false;kept.shown.push(o);}}
 function tick(dt){const now=here();if(now!==on)now?show():hide();if(!on)return;seconds+=dt;clearView(dt);outside(dt);lighting(dt);environment(dt);}
 /* walls that would stand between the camera and the room are left out */
 function open(cam){const x=cam.position.x-X,y=cam.position.y-Y,z=cam.position.z-Z,p=room.parts;p.back.visible=z>-D+.02;p.front.visible=z<D-.02;p.left.visible=x>-W+.02;p.right.visible=x<W-.02;p.top.visible=y<ROOM.h-.02;p.hearth.visible=p.back.visible;room.fire.visible=api.fire&&p.back.visible;
  for(const o of pieces.all){if(o.q.place==='w'){const s={0:'back',6:'left',12:'front',18:'right'}[o.r.t];o.g.visible=!s||p[s].visible;}else if(o.q.place==='c')o.g.visible=p.top.visible||y<ROOM.h+4;}}
 const api={root,room,pieces,S,tick,open,inside,here,photograph,again,environment,elevNow,fire:true,candle:true,at:null,/** the page looks at the room from far away and wants it brighter */bright:1,/** how the house in the valley is turned: the windows look the way they do from outside */turn:0,get on(){return on;},get night(){return night;},get seconds(){return seconds;},lamps,local:p=>({x:p.x-X,z:p.z-Z}),spot:(x,z)=>({x:x+X,z:z+Z}),
  /** the first picture must not wait for anything: every program is made and every picture is on the card before the door opens */
  async warm(){await Promise.race([Promise.all([room.loaded(),pieces.loaded()]),new Promise(r=>setTimeout(r,9000))]);root.visible=false;await G.programWarmup?.soon?.(root,6000,{files:true});},
  dispose(){if(on)hide();for(const k in old)E[k]=old[k];G.scene.remove(root,...lent);land.dispose();cube.dispose();pmrem.dispose();}};
 return api;
}
