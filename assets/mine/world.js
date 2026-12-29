/* The old mine in the running game. It lies far outside the valley and is only fetched when somebody comes near its door. While a
   rider is in there the valley is not drawn, the sun is taken down and lights the horse the way the rock round it is lit, and the
   floor, the walls and the camera ask feel.mjs. Whoever leaves by any way at all, on foot, by the map, by a race, gets the valley
   back at once: everything is asked from where the rider is, nothing is remembered. */
import {OFFSET,BOX,COME,GO,LAKE,SINGERS} from './plan.mjs?v=1';
import {loadRock,createRock,ART} from './rock.js?v=1';
import {createThings} from './things.js?v=1';
const clamp=(x,a,b)=>x<a?a:x>b?b:x,soft=(a,b,x)=>{const k=clamp((x-a)/(b-a),0,1);return k*k*(3-2*k);};
/** the colour of the day that falls through the roof, by the height of the sun in degrees */
export function dayLight(elev,out){const d=soft(-3,10,elev),g=soft(16,3,elev)*soft(-5,1,elev),n=1-soft(-6,0,elev);out.setRGB(1*d+.55*g+.10*n,1.10*d*(1-.25*g)+.18*g+.17*n,1.16*d*(1-.60*g)+.02*g+.34*n);return out;}
export async function createMine({G,exit,onIn,onOut,small=!!G.small}){
 const T=G.THREE,W=G.world,P=G.horse.player,[X,Y,Z]=OFFSET,skin=W.fallsLandscape.rock.material;
 const [data,art]=await Promise.all([loadRock(),new T.TextureLoader().loadAsync(ART).then(t=>{t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;}).catch(()=>null)]);const rock=createRock({THREE:T,map:skin.map,normal:skin.normalMap,data,art}),things=await createThings({THREE:T,rock,data,map:skin.map,normal:skin.normalMap,small}),feel=things.feel;
 const root=new T.Group();root.name='The old mine';root.position.set(X,Y,Z);root.add(rock.root,things.root);root.visible=false;root.updateMatrixWorld(true);G.scene.add(root);rock.at.set(X,Y,Z);things.water.off.value.set(X,Y,Z);
 SINGERS.forEach((s,i)=>rock.light.songs.value[i].setRGB(...s.color));
 const inside=(x,z)=>x-X>BOX[0]&&x-X<BOX[1]&&z-Z>BOX[2]&&z-Z<BOX[3],here=()=>inside(P.pos.x,P.pos.z);
 /* ---- the ground, the walls, the camera and the name: asked where the land beyond the valley is asked ---- */
 const E=G.endless,old={},REGION={name:'⛏️ The Old Mine',id:'oldmine',biome:'cave',x:X+30,z:Z+80,r:140},spot={x:0,z:0},a={},b={};
 const take=(name,fn)=>{old[name]=E[name];E[name]=(...q)=>fn(...q);};
 take('groundOutside',(x,z)=>inside(x,z)?Y+feel.floor(x-X,z-Z):old.groundOutside(x,z));
 take('hold',p=>inside(p.x,p.z)||old.hold(p));
 take('regionAt',(x,z)=>inside(x,z)?REGION:old.regionAt(x,z));
 take('solid',(p,above)=>{if(!inside(p.x,p.z))return old.solid(p,above);
  // a horse is long: its chest and its quarters stay out of the rock as well as its middle
  const foot=P.onFoot,r=foot?.38:.72,k=foot?0:.95,sx=Math.sin(P.heading),cz=Math.cos(P.heading);for(const e of k?[0,k,-k]:[0]){spot.x=p.x-X+sx*e;spot.z=p.z-Z+cz*e;const x=spot.x,z=spot.z;if(feel.keep(spot,r)){p.x+=spot.x-x;p.z+=spot.z-z;}}});
 take('cameraLimit',(from,to,r)=>{if(!inside(from.x,from.z))return old.cameraLimit(from,to,r);a.x=from.x-X;a.y=from.y-Y;a.z=from.z-Z;b.x=to.x-X;b.y=to.y-Y;b.z=to.z-Z;const k=feel.look(a,b,.34);return k==null?undefined:Math.max(k,Math.min(1,3.3/Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z)));   // rather through the rock (it only has an inside) than into the horse
 });
 /* ---- the light ---- */
 const sun=W.sunOff&&G.scene.children.find(o=>o.isDirectionalLight&&o.castShadow),hemi=G.scene.children.find(o=>o.isHemisphereLight),lit={c:[0,0,0],d:[0,1,0],day:0,sing:[0,0,0,0,0]},sumC=new T.Color(),colour=new T.Color(),dir=new T.Vector3(.2,1,.1).normalize(),to=new T.Vector3();
 const lamp=G.lampLight.lamp(0xffb765,0,13,1.7);lamp.name='Mine | the rider’s lantern';G.scene.add(lamp);
 const air=G.worldFinish?.air,ambient=G.ambient,FOG=new T.Color(.012,.020,.026);let on=false,kept=null,veil=null,busy=false,wade=0,seconds=0;
 const elev=()=>-12+66*(.5-.5*Math.cos((G.time?.dayT?.()??.5)*Math.PI*2));
 function show(){on=true;root.visible=true;const c=G.camera;kept={far:c.far,update:ambient?.update,shown:[]};c.far=190;c.updateProjectionMatrix();if(ambient)ambient.update=()=>false;document.body.classList.add('in-mine');
  onIn?.();}
 function hide(){on=false;root.visible=false;const c=G.camera;c.far=kept.far;c.updateProjectionMatrix();if(ambient)ambient.update=kept.update;for(const o of kept.shown)o.visible=true;lamp.intensity=0;document.body.classList.remove('in-mine');kept=null;onOut?.();}
 /** what flies, falls and shines round the rider in the valley stays outside; asked again and again, for some of it is put there anew every day */
 let look=0;const mine=o=>o===root||o===P.mesh||o.isLight||o.isLamp||o===sun?.target||o.isCamera||o.userData?.mine;
 function clearView(dt){look-=dt;if(look>0)return;look=.5;for(const o of G.scene.children){if(!o.visible||mine(o)||kept.shown.includes(o))continue;if(o===P.rider?.g||o.userData?.rider)continue;const p=o.position;if(Math.hypot(p.x-P.pos.x,p.z-P.pos.z)<9&&!FOLLOW.test(o.name||''))continue;o.visible=false;kept.shown.push(o);}}
 const FOLLOW=/sky|star|rain|snow|cloud|moon|mist|bird|leaf|leaves|dust|haze|grass|meadow/i;
 const smooth=(o,k,v,q)=>{o[k]+=(v-o[k])*q;};
 function tick(dt){seconds+=dt;const now=here();if(now!==on)now?show():hide();if(!on)return;
  const x=P.pos.x-X,z=P.pos.z-Z,L=rock.light,q=Math.min(1,dt*3.2);L.time.value=seconds;dayLight(elev(),L.day.value);
  things.tick(dt);clearView(dt);
  feel.light(x,z,lit);sumC.setRGB(0,0,0);const lamps=L.lamps.value;sumC.r+=lit.c[0]*lamps;sumC.g+=lit.c[1]*lamps;sumC.b+=lit.c[2]*lamps;colour.copy(L.day.value).multiplyScalar(lit.day);sumC.add(colour);to.set(lit.d[0],lit.d[1],lit.d[2]).multiplyScalar(.2126*lit.c[0]+.7152*lit.c[1]+.0722*lit.c[2]);to.y+=lit.day*1.1;
  for(let i=0;i<5;i++){const v=lit.sing[i]*L.sing.value[i];if(v<.001)continue;const s=SINGERS[i],dx=s.x-x,dz=s.z-z,l=Math.hypot(dx,1.2,dz);colour.copy(L.songs.value[i]).multiplyScalar(v);sumC.add(colour);to.x+=dx/l*v;to.y+=1.2/l*v;to.z+=dz/l*v;}
  const wake=L.wake.value;sumC.r+=.03*wake;sumC.g+=.16*wake;sumC.b+=.20*wake;
  if(to.lengthSq()>1e-6){to.normalize();to.y=Math.max(to.y,.62);dir.lerp(to.normalize(),q*.6).normalize();}
  const most=Math.max(.02,sumC.r,sumC.g,sumC.b),strong=Math.min(3.2,most);
  if(sun){W.sunOff.copy(dir).multiplyScalar(95);sun.position.copy(P.pos).addScaledVector(dir,95);colour.copy(sumC).multiplyScalar(1/most);sun.color.lerp(colour,q);sun.intensity=(tick.sun=(tick.sun??0)+(strong*2.1-(tick.sun??0))*q);}
  if(hemi){colour.copy(sumC).multiplyScalar(1/most);hemi.color.copy(sun?sun.color:colour);hemi.groundColor.copy(hemi.color).multiplyScalar(.42);hemi.intensity=(tick.hemi=(tick.hemi??0)+(1.15+strong*1.25-(tick.hemi??0))*q);}
  G.scene.fog.color.copy(FOG).multiplyScalar(1+1.6*wake);G.scene.fog.density=.0085;for(const f of things.root.userData.fogged){f.fogColor.value.copy(G.scene.fog.color);f.fogDensity.value=.0085;}
  if(air)air.amount=0;G.renderer.toneMappingExposure=1.12;
  if(ambient){const w=ambient.wanted;w.zenith.copy(sumC).multiplyScalar(.10).addScalar(.006);w.horizon.copy(sumC).multiplyScalar(.13).addScalar(.008);w.ground.copy(sumC).multiplyScalar(.05).addScalar(.004);w.glow.copy(sumC);w.glowAmount=.35;w.level=1;w.sun.copy(dir);kept.update.call(ambient,dt);}
  // the lantern at the saddle
  const s=Math.sin(P.heading),c=Math.cos(P.heading);lamp.position.set(P.pos.x+c*.62+s*.9,Y+feel.floor(x,z)+P.y+1.75,P.pos.z-s*.62+c*.9);lamp.intensity=(5.2+.35*Math.sin(seconds*9.1)+.25*Math.sin(seconds*23.7))*(tick.lantern??1);
  // hooves in the lake
  const wet=LAKE.level-feel.floor(x,z);wade-=dt;if(wet>.06&&wade<0&&Math.abs(P.speed)>.3){wade=clamp(.62-Math.abs(P.speed)*.05,.22,.6);things.splash(x+(Math.random()-.5)*.5+s*.7,z+(Math.random()-.5)*.5+c*.7,1+Math.abs(P.speed)*.12);}
  if(!busy&&z<GO&&Math.cos(P.heading)<.2)leave();}
 /* ---- in and out, behind a dark veil ---- */
 function cover(){if(!veil){veil=document.createElement('div');veil.id='omVeil';veil.style.cssText='position:fixed;inset:0;z-index:58;background:#05080a;opacity:0;pointer-events:none;transition:opacity .45s ease';document.body.append(veil);}return veil;}
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 function put(x,z,h){P.pos.set(x,0,z);P.heading=h;P.speed=0;P.y=0;P.vy=0;P.flying=false;P.landing=false;P.stam=1;G.followCam?.reset?.();}
 async function through(fn){if(busy)return false;busy=true;G.riding?.lock?.('mine',true);const v=cover();v.style.opacity=1;await wait(480);fn();await wait(420);v.style.opacity=0;G.riding?.lock?.('mine',false);busy=false;return true;}
 const enter=()=>through(()=>{put(X+COME.x,Z+COME.z,COME.turn);tick(1/60);dir.set(.2,1,-.4).normalize();}),leave=()=>through(()=>{const o=exit();put(o.x,o.z,o.turn);tick(1/60);});
 return {root,rock,things,feel,lamp,tick,enter,leave,inside,here,get on(){return on;},get busy(){return busy;},local:(x,z)=>({x:x-X,z:z-Z}),at:(x,z)=>({x:x+X,z:z+Z}),dispose(){if(on)hide();for(const k in old)E[k]=old[k];G.scene.remove(root,lamp);}};}
