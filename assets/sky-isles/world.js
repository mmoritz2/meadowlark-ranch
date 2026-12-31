/* The sky islands in the running game. They lie far outside the valley (plan.mjs, OFFSET) and are only fetched when somebody rides a
   winged horse near one of the warm winds. While a rider is above the clouds the valley is not drawn; grass, flowers, hoof prints and the
   sky are the valley's own and simply go on up here. Everything is asked from where the rider is, nothing is remembered: whoever leaves
   by any way at all, by diving, by the map, by a race, gets the valley back at once. */
import {OFFSET,RADIUS,CEILING,THROUGH,ISLES,ISLETS,SHAPES,TOWERS,POND,BROOK_HALF,along,towerAir,towerStop} from './plan.mjs?v=sky-flights-1';
import {loadIsle,rockMaterial} from './rock.js?v=1';
import {createCloudSea,BILLOW} from './clouds.js?v=sky-flights-1';
import {createFeel} from './feel.mjs?v=1';
import {createWater} from './water.js?v=sky-flights-1';
import {createGrown} from './grow.js?v=sky-flights-1';
import {createTowers} from './towers.js?v=quick-change-1';
import {createNineStones} from './nine-stones.js?v=quick-change-1';
import {createFoam} from './foam.js?v=1';
import {copyMaterial} from '../endless/ground.mjs?v=larkgate-1';
import {inSteps,nextPicture} from '../in-steps.mjs?v=1';
/** so many metres the clouds rise toward whoever flies low over them: then hooves and wings are among their heads */
const SWELL=13;
export const FILES=Object.fromEntries([...ISLES,...SHAPES].map(i=>[i.id,new URL('../models/sky-isles/'+i.id+'.bin?v=1',import.meta.url).href]));
const clamp=(x,a,b)=>x<a?a:x>b?b:x,soft=(a,b,x)=>{const k=clamp((x-a)/(b-a),0,1);return k*k*(3-2*k);};
const hash=(x,z,s)=>{let h=Math.imul(x,374761393)+Math.imul(z,668265263)+Math.imul(s,2147483647)|0;h=Math.imul(h^h>>>13,1274126177);return ((h^h>>>16)>>>0)/4294967296;};
const noise=(x,z,s)=>{const i=Math.floor(x),k=Math.floor(z),a=x-i,b=z-k,u=a*a*(3-2*a),v=b*b*(3-2*b),l=(p,q,t)=>p+(q-p)*t;return l(l(hash(i,k,s),hash(i+1,k,s),u),l(hash(i,k+1,s),hash(i+1,k+1,s),u),v);};
/** what of the valley's scene goes on up here */
const KEEP=/^(Living pasture grass|Scanned ground stones|Modelled meadow lupins|Middle distance pasture|Wildflowers|Short turf carpet|Mixed pasture|Stardust trail|DragonBreath|Weather \| breath)/;
export async function createSky({G,small=!!G.small,onIn,onOut}){
 const T=G.THREE,W=G.world,P=G.horse.player,E=G.endless,[X,,Z]=OFFSET,stone=W.fallsLandscape.rock.material;if(!E?.ground)throw Error('the ground of the valley is not ready');
 const texture=url=>new T.TextureLoader().loadAsync(url).then(t=>{t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.anisotropy=4;return t;});
 const [billow,...baked]=await Promise.all([texture(BILLOW),...[...ISLES,...SHAPES].map(i=>loadIsle(T,FILES[i.id]))]),data=Object.fromEntries(baked.map(d=>[d.id,d])),shells=TOWERS.map(t=>({x:t.x,y:0,z:t.z,r:t.R+4,air:(x,y,z)=>towerAir(t,x,y,z)})),feel=createFeel(ISLES,data,ISLETS,shells);for(const s of shells)s.y=feel.top(feel.list.find(q=>q.I.id==='towers'),s.x,s.z);
 const root=new T.Group();root.name='Sky islands';root.position.set(X,0,Z);root.visible=false;root.userData.sky=true;
 const clouds=createCloudSea(T,{map:billow,small,isles:ISLES}),haze={value:new T.Color(.8,.86,.94)},U=clouds.u;root.add(clouds.sea);const foam=createFoam(T,{clouds,small});root.add(foam.mesh);

 /* ---- the three islands ---- one a picture, and the rest in steps too: somebody is riding while they are built */
 const ground=turfMaterial(T,E.ground),isles=[];for(const I of ISLES){await nextPicture();const d=data[I.id],g=new T.Group(),m=rockMaterial(T,{map:stone.map,normal:stone.normalMap,stone:I.hue,haze}),near=new T.Mesh(d.near,m),far=new T.Mesh(d.far,m),turf=new T.Mesh(dress(T,d.turf,I),ground);g.position.set(I.x,0,I.z);g.name='Sky islands | '+I.id;
  near.name=g.name+' rock';far.name=g.name+' rock from afar';turf.name=g.name+' turf';near.castShadow=near.receiveShadow=far.receiveShadow=turf.receiveShadow=turf.castShadow=true;near.visible=false;g.add(near,far,turf);root.add(g);isles.push({I,g,near,far,turf,d});}
 /* ---- the islets: three shapes, each moved, turned and made smaller ---- */
 for(const S of SHAPES){await nextPicture();const d=data[S.id],m=rockMaterial(T,{map:stone.map,normal:stone.normalMap,stone:S.hue,haze,free:[X,0,Z]}),grass=dress(T,d.turf,S);
  for(const I of ISLETS)if(I.shape===S.id){const g=new T.Group(),near=new T.Mesh(d.near,m),far=new T.Mesh(d.far,m),turf=new T.Mesh(grass,ground);g.name='Sky islands | '+I.id;g.position.set(I.x,I.base,I.z);g.rotation.y=I.turn;g.scale.setScalar(I.scale);near.castShadow=near.receiveShadow=far.receiveShadow=turf.receiveShadow=turf.castShadow=true;near.visible=false;g.add(near,far,turf);root.add(g);isles.push({I,g,near,far,turf,d});}}
 await nextPicture();const water=createWater(T,feel);await nextPicture();const grown=createGrown({G,feel,small}),towers=await inSteps(createTowers({G,feel,rock:stone,haze}));await nextPicture();const ring=createNineStones({G,feel,rock:stone,haze});root.add(water.root,towers.root,ring.root);await grown.finish();grown.root.visible=false;
 /* The valley draws its standing things in a few large nets (world-render-batches.mjs), and those are put away up here. So nothing of the
    islands may join them: a hook of its own keeps a mesh out. */
 const alone=()=>{};for(const r of[root,grown.root])r.traverse(o=>{if(o.isMesh)o.onBeforeRender=alone;});
 G.scene.add(root,grown.root);root.updateMatrixWorld(true);

 /* ---- the ground, the rim, the rock, the camera, what grows: asked where the land beyond the valley is asked ---- */
 const up=(x,z)=>Math.abs(x-X)<RADIUS+260&&Math.abs(z-Z)<RADIUS+260,here=()=>up(P.pos.x,P.pos.z);
 const state={on:false,under:null,isle:null,abs:0,fell:0,held:0},old={},p={x:0,y:0,z:0},a={},b={};
 const near=(x,z,r)=>{const dx=x-P.pos.x,dz=z-P.pos.z;return dx*dx+dz*dz<r*r;};
 /** the turf at a place in the sky, or the top of the clouds; whoever flies below an island has the clouds under them, not its meadow */
 function floor(x,z){const q=feel.at(x-X,z-Z);if(!q||state.under&&near(x,z,15))return 0;return feel.top(q,x-X,z-Z);}
 const take=(name,fn)=>{old[name]=E[name];E[name]=(...q)=>up(q[0]?.x??q[0],q[0]?.z??q[1])?fn(...q):old[name](...q);};
 take('groundOutside',floor);
 take('hold',v=>{const x=v.x-X,z=v.z-Z,r=Math.hypot(x,z);if(r>RADIUS){v.x=X+x*RADIUS/r;v.z=Z+z*RADIUS/r;}return true;});
 take('regionAt',(x,z)=>{const q=feel.at(x-X,z-Z,-12);return q&&REGIONS[q.I.id]||REGIONS.clouds;});
 take('biomeAt',()=>'meadow');
 const bare=grown.bare;
 // the pond and the brook: hooves, paws, prints and splashes all ask the lake first. Nobody swims here, it is a pond to wade in
 const lake=W.loonLake;if(lake)W.loonLake=Object.freeze({...lake,waterAt(x,z){if(!up(x,z))return lake.waterAt(x,z);const l=water.level(x-X,z-Z);if(l==null)return null;const q=feel.at(x-X,z-Z),d=q&&!state.under?l-feel.top(q,x-X,z-Z):0;return d>.02?{depth:Math.min(d,.68),surface:l}:null;}});
 take('grassAt',(x,z)=>{const u=x-X,w=z-Z,q=feel.at(u,w,.35);if(!q||state.under&&near(x,z,15))return false;if(feel.rim(q,u,w)<.35+1.1*hash(x*19|0,z*19|0,3))return false;return !bare(u,w,.25+.6*hash(x*23|0,z*29|0,5));});
 take('clutterAt',(x,z)=>{const u=x-X,w=z-Z,q=feel.at(u,w,2.4);return !!q&&!(state.under&&near(x,z,15))&&!bare(u,w,1.1);});
 E.wildAt=(x,z)=>up(x,z)?1:0;
 take('crownAt',(x,y,z)=>grown.crownAt(x,y,z));
 take('cameraLimit',(from,to,r)=>{a.x=from.x-X;a.y=from.y;a.z=from.z-Z;b.x=to.x-X;b.y=to.y;b.z=to.z-Z;return feel.look(a,b,.4)??undefined;});
 /* Called once in every picture, after the rider has moved and before the wings beat: here the height over the clouds is carried across
    the rim of an island, rock is solid, and nobody without wings goes over the edge. */
 take('solid',(v,above)=>{
  const x=v.x-X,z=v.z-Z,wings=!!G.horse.ridden()?.wings||!!G.horse.ridden()?.dragon,flying=P.flying&&!P.onFoot;
  let q=feel.at(x,z),top=q?feel.top(q,x,z):0,was=state.under;
  if(!flying&&!q){                                              // over the rim on hooves or feet
   const from=state.isle||nearest(x,z);if(wings&&!P.onFoot&&Math.abs(P.speed)>4.2&&!G.input.blocked()){fly(top,from);}
   else{p.x=x;p.z=z;feel.stay(from,p,1.3);v.x=X+p.x;v.z=Z+p.z;q=from;state.held=.4;}
   if(P.flying){state.isle=null;state.under=null;return;}}
  if(!flying){if(q&&feel.rim(q,v.x-X,v.z-Z)<1.15&&!(wings&&!P.onFoot&&Math.abs(P.speed)>4.2)){p.x=v.x-X;p.z=v.z-Z;if(feel.stay(q,p,1.15)){v.x=X+p.x;v.z=Z+p.z;}}
   state.under=null;state.isle=q;if(q?.I.id==='towers')for(const t of TOWERS){p.x=v.x-X;p.z=v.z-Z;if(towerStop(t,p,P.onFoot?.35:.72)){v.x=X+p.x;v.z=Z+p.z;}}
   state.abs=(q?feel.top(q,v.x-X,v.z-Z):0)+P.y;grown.solid(v,P.y);ring.push(v,P.y,X,Z);return;}
  // in the air
  let abs=state.abs;state.under=q&&abs<top-1.4?q:null;
  p.x=x;p.y=abs+1.3;p.z=z;if(q&&!state.under?feel.clear(p,1.5,feel.built):feel.clear(p,1.9)){   // over the turf the turf itself is the floor, and only walls are in the way
   v.x=X+p.x;v.z=Z+p.z;abs=p.y-1.3;q=feel.at(p.x,p.z);top=q?feel.top(q,p.x,p.z):0;state.under=q&&abs<top-1.4?q:null;}
  const now=q&&!state.under?q:null,base=now?top:0;
  if(now!==state.isle||was!==state.under||Math.abs(abs-state.abs)>1e-6){const d=state.base-base;if(Math.abs(d)>1e-6||abs!==state.abs){P.y=Math.max(0,abs-base);P.flyAlt=clamp((P.flyAlt??P.y)+d,Math.min(P.y,1.2),CEILING);}if(!!was!==!!state.under)replant();}
  state.isle=now;state.base=base;grown.solid(v,P.y);ring.push(v,P.y,X,Z);});
 const nearest=(x,z)=>feel.list.reduce((m,q)=>{const d=feel.rim(q,clamp(x,q.I.x-q.r+2,q.I.x+q.r-2),clamp(z,q.I.z-q.r+2,q.I.z+q.r-2));return d>m[0]&&Math.abs(x-q.I.x)<q.r&&Math.abs(z-q.I.z)<q.r?[d,q]:m;},[-1e9,feel.list[0]])[1];
 function fly(top,from){const y=from?feel.top(from,clamp(P.pos.x-X,from.I.x-from.r+3,from.I.x+from.r-3),clamp(P.pos.z-Z,from.I.z-from.r+3,from.I.z+from.r-3)):0,h=state.abs||y+P.y;G.horse.setFlying(true);if(!P.flying)return;P.y=h;P.flyAlt=h+2.5;state.abs=h;state.base=0;state.fell=1;}
 const replant=()=>G.world.nearGroundCover?.replant?.(()=>true);
 /** the height one may climb to, counted from the ground under the rider as the game does */
 const ceiling=()=>CEILING-(state.base||0);

 /* ---- the light: the game's own sun and sky, and the clouds that shine back from below ---- */
 const sun=G.scene.children.find(o=>o.isDirectionalLight&&o.castShadow),hemi=G.scene.children.find(o=>o.isHemisphereLight),C=new T.Color(),L=new T.Color(),white=new T.Color();
 function light(dt){
  const w=G.ambient?.wanted,fog=G.scene.fog;fog.density=.00095;
  U.uSunDir.value.copy(sun.position).sub(sun.target.position).normalize();const s=U.uSunDir.value.y;
  U.uSun.value.copy(sun.color).multiplyScalar(sun.intensity*.20);
  if(w){U.uSky.value.copy(w.zenith).multiplyScalar(1.05);C.copy(w.zenith).lerp(w.horizon,.55);const g=C.r*.25+C.g*.55+C.b*.2;U.uShade.value.copy(C).lerp(L.setRGB(g,g,g),.30).multiplyScalar(.80);}
  U.uHaze.value.copy(fog.color).lerp(w?w.horizon:fog.color,.5);
  haze.value.copy(U.uShade.value).lerp(white.copy(U.uSun.value).multiplyScalar(.8).add(U.uShade.value),.42);
  // the clouds are the brightest ground there is
  if(hemi){C.copy(haze.value).multiplyScalar(1/Math.max(.05,Math.max(haze.value.r,haze.value.g,haze.value.b)));hemi.groundColor.lerp(C,.72);}
  if(w)w.ground.copy(haze.value).multiplyScalar(.55);
 }

 /* ---- the valley steps aside ---- */
 let kept=null,seconds=0;const ours=o=>o===root||o.userData?.sky||o===P.mesh||o.isLight||o.isLamp||o===sun?.target||o.isCamera||KEEP.test(o.name||'')||o.material?.name==='Meadowlark daylight';
 /** some of the valley is shown anew in every picture by its own keepers, so it is put away in every picture too */
 function clearView(){for(const o of G.scene.children){if(!o.visible||ours(o))continue;if(o===P.rider?.g||o.userData?.rider)continue;const q=o.position;if(o.frustumCulled!==false&&(q.x||q.z)&&up(q.x,q.z))continue;if(o.isPoints&&o.renderOrder===-2||o.renderOrder===-3||o.renderOrder===-1)continue;o.visible=false;kept.shown.add(o);}}
 function show(){state.on=true;root.visible=grown.root.visible=true;const c=G.camera;kept={far:c.far,shown:new Set()};c.far=9000;c.updateProjectionMatrix();document.body.classList.add('in-sky');state.abs=P.y;state.base=0;state.under=state.isle=null;const q=feel.at(P.pos.x-X,P.pos.z-Z);if(q){const t=feel.top(q,P.pos.x-X,P.pos.z-Z);state.abs=t+P.y;state.isle=q;state.base=t;}onIn?.();}
 function hide(){state.on=false;root.visible=grown.root.visible=false;const c=G.camera;c.far=kept.far;c.updateProjectionMatrix();for(const o of kept.shown)o.visible=true;document.body.classList.remove('in-sky');kept=null;state.under=state.isle=null;state.base=0;towers.rest();onOut?.();}
 function tick(dt){seconds+=dt;const now=here();if(now!==state.on)now?show():hide();if(!state.on)return;
  // the height over the clouds, for the next step
  state.abs=(state.base||0)+P.y;if(!P.flying&&state.isle){state.base=feel.top(state.isle,P.pos.x-X,P.pos.z-Z);state.abs=state.base+P.y;}
  U.uTime.value=seconds;U.uDrift.value.set(seconds*1.15,seconds*.42);U.uEye.value.set(G.camera.position.x-X,G.camera.position.y,G.camera.position.z-Z);
  {const want=P.flying&&!state.isle?SWELL*Math.max(0,Math.min(1,(30-state.abs)/21)):0;U.uUp.value+=(want-U.uUp.value)*(1-Math.exp(-dt*1.1));}
  clearView();light(dt);foam.tick(dt,{on:P.flying&&!P.onFoot&&!state.isle,x:P.pos.x,y:state.abs,z:P.pos.z,heading:P.heading,speed:Math.abs(P.speed)});
  const c=G.camera.position;for(const i of isles){const d=Math.hypot(c.x-X-i.I.x,c.y-i.I.base,c.z-Z-i.I.z)-i.I.r,close=d<(i.near.visible?150:128)*(small?.6:1)*(i.I.islet?.5:1);if(close!==i.near.visible){i.near.visible=close;i.far.visible=!close;i.far.castShadow=false;}}
  water.time.value=seconds;ring.tick(dt,seconds);{const q=ISLES[1],e=P.mesh.position;towers.tick(dt,e,Math.hypot(P.pos.x-X-q.x,P.pos.z-Z-q.z)-q.r,small);}grown.tick(performance.now());}
 /** straight to a place in the sky: x and z of the valley below it, y over the clouds */
 function put(x,y,z,heading=P.heading){P.pos.set(X+x,0,Z+z);P.heading=heading;P.vy=0;P.landing=false;const q=feel.at(x,z),t=q?feel.top(q,x,z):0;const air=y==null?0:Math.max(0,y-t);if(air>.4){if(!P.flying)G.horse.setFlying(true);P.flying=true;P.y=P.flyAlt=air;}else{P.flying=false;P.y=0;P.speed=0;}if(!state.on)show();state.isle=q;state.base=t;state.under=null;state.abs=t+P.y;clearView();G.followCam?.reset?.();}
 return {root,isles,water,grown,towers,ring,clouds,foam,data,feel,state,tick,put,up,here,ceiling,floor,replant,haze,ground,get on(){return state.on;},local:(x,z)=>({x:x-X,z:z-Z}),dispose(){if(state.on)hide();for(const k in old)E[k]=old[k];if(lake)W.loonLake=lake;G.scene.remove(root,grown.root);}};}
export const REGIONS={clouds:{name:'☁️ Above the clouds',id:'skyclouds',biome:'meadow',x:OFFSET[0],z:OFFSET[2],r:RADIUS},...Object.fromEntries(ISLES.map(i=>[i.id,{name:'☁️ '+i.name,id:'sky'+i.id,biome:'meadow',x:OFFSET[0]+i.x,z:OFFSET[2]+i.z,r:i.r}]))};
/** the valley's own ground picture, told that all of this is new land with no old ways in it */
function turfMaterial(T,base){const m=copyMaterial(base),made=base.onBeforeCompile,key=base.customProgramCacheKey;m.name='Sky islands | turf';m.side=T.DoubleSide;m.shadowSide=T.BackSide;m.defines={...base.defines};m.userData={larkgate:true};m.defaultAttributeValues={...base.defaultAttributeValues};
 m.onBeforeCompile=function(sh,r){made.call(this,sh,r);sh.fragmentShader=sh.fragmentShader.replace(/\*smoothstep\(0\.0,24\.0,max\(p\.x,p\.y\)-500\.0\)\*smoothstep\(0\.0,64\.0,min\([^;]*?\)\)\*\(1\.0-vValley\.y\)/,'*(1.0-vValley.y)').replace('#include <roughnessmap_fragment>','if(!gl_FrontFacing)diffuseColor.rgb=vec3(.105,.066,.038);   // whoever flies below sees the earth under the grass\n#include <roughnessmap_fragment>').replace('#include <opaque_fragment>','if(!gl_FrontFacing)outgoingLight*=vec3(.30,.20,.13);\n#include <opaque_fragment>');};m.customProgramCacheKey=()=>key.call(base)+'|sky-turf-3';return m;}
/** bare earth where the water stands and a hand's breadth beyond, as the valley's ground counts the way: 0 in the middle of it, 1 = none */
function shore(I,u,w){if(I.id!=='meadow')return 1;const p=(Math.hypot((u-POND.x)/POND.rx,(w-POND.z)/POND.rz)-1.02)*11,b=along(u,w)[0]-BROOK_HALF*1.05;return clamp((Math.min(p,b)+.9)/6*1.25,0,1);}
const FRESH=[.97,.93,.80];
function dress(T,g,I){const n=g.attributes.position.count,q=g.attributes.position,color=new Uint8Array(n*4),valley=new Uint8Array(n*4),uv=new Float32Array(n*2);
 for(let i=0;i<n;i++){const x=q.getX(i)+I.x,z=q.getZ(i)+I.z,f=.90+.10*noise(x*.032,z*.032,63);for(let k=0;k<3;k++)color[i*4+k]=255*FRESH[k]*f;color[i*4+3]=255;valley[i*4]=255;valley[i*4+2]=255*shore(I,x-I.x,z-I.z);valley[i*4+3]=255*(noise(x*.043,z*.043,61)*.7+noise(x*.16,z*.16,62)*.3);}
 g.setAttribute('color',new T.BufferAttribute(color,4,true));g.setAttribute('valley',new T.BufferAttribute(valley,4,true));g.setAttribute('bloom',new T.BufferAttribute(new Uint8Array(n*4),4,true));g.setAttribute('uv',new T.BufferAttribute(uv,2));return g;}
