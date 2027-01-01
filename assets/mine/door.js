/* The way into the old mine: a knoll of rock under the north hills, and in its side a round stone like the old clock itself, with
   five hollows and a sixth. Every hour that wakes lights one of them; when the clock goes again the stone rolls aside, for good.
   The shapes come from tools/mine/bake-door.mjs, the stone surface is the one of the standing stones. */
import {loadShapes,createStones,hourMarks} from '../shadow-clock/stones.js?v=valley-tales-3';
import {TONE} from '../shadow-clock/sounds.mjs?v=1';
const FILE=new URL('../models/mine/door.bin?v=1',import.meta.url).href;
/** how far the stone rolls, how it stands, and how long it takes */
export const ROLL=4.05,HIGH=1.98,OUT=-.52,LONG=4.6;
/** the ways in and out in the knoll's own metres: x to the right hand of somebody coming out, z into the hill */
export const COME_OUT=Object.freeze({x:-.9,z:-5.2}),GO_IN=1.2;
/** round bodies that keep horses out of the hill: [x, z, r]; the gap between them is the way in */
export const BODIES=Object.freeze([[-3.35,1.55,1.5],[-5.4,2.2,2.0],[-7.6,3.6,2.3],[-8.6,6.4,2.4],[3.35,1.55,1.5],[5.6,2.0,2.0],[8.2,3.4,2.5],[10.0,6.2,2.7],[-6.2,9.8,2.6],[9.0,9.8,2.8],[1.0,9.0,4.4],[-2.6,11.2,2.6],[5.0,12.0,3.2]]);
const soft=k=>k*k*(3-2*k),clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
export async function createDoor({G,site,sound,warm}){
 const T=G.THREE,W=G.world,rock=W.fallsLandscape?.rock?.material;if(!rock?.map||!rock.normalMap)throw Error('The rock pictures are not there yet');
 const shapes=await loadShapes(T,FILE),kit=createStones({THREE:T,map:rock.map,normal:rock.normalMap}),group=new T.Group(),y=W.groundH(site.x,site.z)-(site.sink||0);group.name='The old mine | door';group.position.set(site.x,y,site.z);group.rotation.y=site.turn;group.userData.collisionIgnore=true;
 const mesh=(g,m,name,into=group)=>{const o=new T.Mesh(g,m);o.name='Old mine | '+name;o.castShadow=o.receiveShadow=true;o.userData.collisionIgnore=true;into.add(o);return o;};
 const hill=kit.material('grey'),disc=kit.material('grey');hill.userData.u.scMoss.value=.72;disc.userData.u.scMoss.value=.34;
 const near=mesh(shapes.knoll,hill,'the knoll'),far=mesh(shapes['knoll-far'],hill,'the knoll from afar'),stone=new T.Group();group.add(stone);const face=mesh(shapes.door,disc,'the round stone',stone),faceFar=mesh(shapes['door-far'],disc,'the round stone from afar',stone);
 /* the five signs in their hollows: dull bronze until their hour is awake */
 const signs=hourMarks(T).map((m,i)=>{const b=i/5*2*Math.PI;m.material=m.material.clone();m.material.emissiveIntensity=0;m.name='Old mine | sign '+(i+1);m.scale.set(1.62,1.4,1.62);m.position.set(Math.sin(b)*1.13,Math.cos(b)*1.13,-.185);m.rotation.set(-Math.PI/2,Math.PI,0);m.castShadow=false;m.userData.collisionIgnore=true;stone.add(m);return m;});
 /* it is dark in there: three veils, one behind the other */
 const dark=[[.55,.50],[1.5,.66],[2.7,.80],[3.9,1]].map(([z,a],i)=>{const o=new T.Mesh(new T.PlaneGeometry(3.7,4.1),new T.MeshBasicMaterial({name:'Old mine | dark',color:0x030405,transparent:a<1,opacity:a,depthWrite:a===1,fog:false,toneMapped:false}));o.position.set(0,1.6,z);o.rotation.y=Math.PI;o.renderOrder=2+(3-i);o.name='Old mine | the dark '+i;o.raycast=()=>{};group.add(o);return o;});
 const lamp=G.lampLight?.lamp?.(0xffb060,0,9,1.8);if(lamp){lamp.position.set(1.0,2.5,1.4);group.add(lamp);}
 const c=Math.cos(site.turn),s=Math.sin(site.turn),out=(x,z)=>({x:site.x+x*c+z*s,z:site.z-x*s+z*c}),into=(x,z)=>{const a=x-site.x,b=z-site.z;return {x:a*c-b*s,z:a*s+b*c};};
 /* solid: the hill all the time, the stone where it stands at the moment */
 const body=(x,z,r)=>{const p=out(x,z),o={x:p.x,z:p.z,r,keep:true};W.colliders.push(o);return o;};BODIES.forEach(b=>body(...b));const shut=[-1.35,0,1.35].map(k=>Object.assign(body(k,-.35,.62),{k}));
 group.updateMatrixWorld(true);G.scene.add(group);W.followCamera?.registerCameraOnly?.(far);if(warm)await warm(group);
 let open=0,state='shut',clock=0,lit=0;const want=[0,0,0,0,0],glow=[0,0,0,0,0];
 function place(u){open=u;stone.position.set(u*ROLL,HIGH,OUT);stone.rotation.z=-u*ROLL/2.02;for(const o of shut){const p=out(o.k+u*ROLL,-.45);o.x=p.x;o.z=p.z;}}place(0);
 return {group,out,into,signs,shapes,get open(){return open;},get state(){return state;},
  /** which hours are awake: their signs glow */
  light(found){for(let i=0;i<5;i++)want[i]=found[i]?1:0;},
  /** no ceremony: it has been open for a long time */
  stand(){state='open';place(1);},
  /** the signs answer one after the other, then the stone goes */
  roll(){if(state!=='shut')return false;state='signs';clock=0;lit=0;return true;},
  tick(dt,far_){near.visible=face.visible=far_<62;far.visible=faceFar.visible=!near.visible;for(const m of signs)m.visible=far_<62;for(const d of dark)d.visible=far_<120&&open>.02;
   for(let i=0;i<5;i++){glow[i]+=(want[i]-glow[i])*Math.min(1,dt*2.2);signs[i].material.emissiveIntensity=glow[i]*(state==='signs'&&i<lit?1.5:.55);}
   if(lamp)lamp.intensity=(3.4+.3*Math.sin(clock*9)+.2*Math.sin(clock*23))*clamp(open*1.6-.5,0,1)*(far_<70?1:0);
   clock+=dt;
   if(state==='signs'){const n=Math.min(5,Math.floor(clock/.55));while(lit<n){sound?.bell(TONE[signs[lit].userData.hour],.8);lit++;}if(clock>3.4){state='roll';clock=0;sound?.grind(LONG);}}
   else if(state==='roll'){const k=clamp(clock/LONG,0,1);place(soft(k)*(1-.0)+(k<1?.004*Math.sin(clock*31)*(1-k):0));if(k>=1){place(1);state='open';sound?.grind(.5);}}},
  /** is somebody riding in? */
  crossing(p){if(open<.9)return false;const q=into(p.x,p.z);return q.z>GO_IN-.9&&q.z<5&&Math.abs(q.x)<1.75;},
  exit(){const p=out(COME_OUT.x,COME_OUT.z);return {...p,turn:site.turn+Math.PI};},
  dispose(){group.removeFromParent();kit.dispose();for(const g of Object.values(shapes))g.dispose();}};}
