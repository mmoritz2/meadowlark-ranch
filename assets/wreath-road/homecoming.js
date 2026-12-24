/* The last evening: the wild herd comes down between the lights to the hay at the ranch, and
   the rider who lit the road stands among them. Real horses of the valley, each walking its
   own way (herd.mjs); the picture can be skipped, and afterwards the rider is free. */
import {createHerd} from './herd.mjs?v=wreath-road-4';
import {along,lengthOf} from './road.mjs?v=wreath-road-4';
/* An old grey mare leads, a foal stays close to her daughter. */
export const HERD=[
 {name:'the grey mare',breed:'grey',body:'#c9ccd0',mane:'#8d939c',lane:-.95,gap:0,scale:1.02,seed:4},
 {name:'the golden one',breed:'haflinger',body:'#c98643',mane:'#f7ecd4',lane:1.05,gap:1.9,scale:.97,seed:2},
 {name:'the bay',breed:'bay',body:'#7d4a24',mane:'#2c1c10',lane:-1,gap:2.6,scale:.99,seed:6},
 {name:'the black one',breed:'black',body:'#2a2628',mane:'#121014',lane:1.1,gap:2.2,scale:1.03,seed:1},
 {name:'the foal',breed:'bay',body:'#8f5b30',mane:'#3a2616',lane:-1.1,gap:2.4,scale:.66,seed:8,foal:true},
 {name:'the pale one',breed:'palomino',body:'#d9b071',mane:'#f4e6c5',lane:.9,gap:2.7,scale:1,seed:3},
 {name:'the old grey',breed:'grey',body:'#a9aeb6',mane:'#5e646d',lane:-1,gap:2.6,scale:1.04,seed:5},
];
/* Long enough for the last horse to find its place at the hay. */
const LENGTH=37;
const cl=(v,a=0,b=1)=>v<a?a:v>b?b:v,ease=t=>t*t*(3-2*t);
export function preload(G){const L=G.horse.worldLOD;for(const b of new Set(HERD.map(h=>h.breed)))try{L?.loadFull?.(b)?.catch?.(()=>{});}catch(e){}}
export async function createHomecoming({G,T,land,ui,mats,Art,group,posts,words,setDay,onHome,onEnd}){
 const W=G.world,H=G.horse,P=H.player,ground=W.groundH,M=land.meadow,A=G.anim;preload(G);
 const herd=createHerd({road:M.road,heaps:M.heaps,members:HERD,rider:{...M.rider,scale:1}}),box=new T.Group();box.name='Wreath Road homecoming';group.add(box);
 const ents=herd.horses.map((h,i)=>{const d=HERD[h.m],parts=H.makeHorse({colors:{body:d.body,mane:d.mane},seed:d.seed,breed:d.breed});parts.group.name='Wreath Road herd '+(i+1);parts.group.visible=false;box.add(parts.group);
  return {d,h,parts,pos:new T.Vector3(h.x,0,h.z),heading:h.heading,phase:i*1.7,rest:0,wall:{x:0,z:0,r:.62,feast:true},stood:false,opts:{breed:d.breed,interacting:true,foal:!!d.foal,seed:'wreath-herd-'+i}};});
 const cam=G.camera,eye=new T.Vector3(),look=new T.Vector3(),e2=new T.Vector3(),l2=new T.Vector3(),keepFov=cam.fov;
 const F={running:false,done:false,day:.878,t:0,dispose,start,tick,ents,herd,skip};let clock=0,state='wait',home=null,friend=0,gone=false,cutAt=-1;
 const rider=()=>({x:P.pos.x,z:P.pos.z,heading:P.heading,scale:1,side:M.side||1,friends:beside()});
 // whoever came along with the rider: the grey filly of the tale, a horse that is led
 const filly=()=>{const f=G.storyQuests?.foal?.();return f&&Number.isFinite(f.x)&&f.group?.visible!==false&&Math.hypot(f.x-P.pos.x,f.z-P.pos.z)<14?f:null;};
 function beside(){const f=filly(),out=f?[{x:f.x,z:f.z,heading:f.heading||0,scale:.78}]:[];for(const a of H.herd?.()||[])if(a?.pos&&Math.hypot(a.pos.x-P.pos.x,a.pos.z-P.pos.z)<14)out.push({x:a.pos.x,z:a.pos.z,heading:a.heading||0,scale:1});return out;}
 function dress(dt,t){for(const e of ents){const h=e.h,spd=h.speed||0;e.pos.set(h.x,0,h.z);e.heading=h.heading;e.phase+=dt*(spd>2?6:spd>.2?4:1.2);const gait=spd>2.2?A.GAITS.trot||A.GAITS.walk:A.GAITS.walk;
   try{A.animateHorse(e.parts,e.phase,spd>.1?.42:.05,gait,true,t,h.graze,dt);if(H.worldLOD?.supportsBreed?.(e.d.breed))H.worldLOD.update(e,e.parts,{body:e.d.body,mane:e.d.mane},e.opts,spd,dt,t,h.graze);else{H.dressWithRig(e,e.parts,{body:e.d.body,mane:e.d.mane},e.opts);A.tickRig(e,spd,dt,t,h.graze);}}catch(x){if(!e.said){e.said=true;console.error('wreath road horse',x);}}
   eat(e,h);e.parts.group.position.set(h.x,ground(h.x,h.z),h.z);e.parts.group.rotation.y=h.heading;
   if((h.mode==='hay')&&!e.stood){e.stood=true;e.wall.x=h.x;e.wall.z=h.z;W.colliders.push(e.wall);}else if(h.mode==='friend'&&e.stood){e.stood=false;const i=W.colliders.indexOf(e.wall);if(i>=0)W.colliders.splice(i,1);}}}
 // the head goes down to the hay, stays there a while, and comes up again
 function eat(e,h){const m=e.rig?.heroMotion;if(!m?.supportsAction?.('graze'))return;const act=m.state?.action?.type;if(h.graze&&h.mode==='hay'){if(!act)m.startAction('graze');}else if(act==='graze'&&h.mode==='friend')m.cancelAction?.();}
 const ready=()=>ents.every(e=>e.rig);
 /* cameras: three quiet places along the road */
 const L=herd.length,at=(s,side,up,o)=>{const p=along(herd.line,cl(s,0,L));return o.set(p.x-p.tz*side,ground(p.x-p.tz*side,p.z+p.tx*side)+up,p.z+p.tx*side);};
 const lead=()=>herd.horses[0];
 // beside the road, but with no signpost and no trunk between the eye and the horses
 const watch=(()=>{let best=M.watch,least=1e9;for(const d of [0,2,-2,4,-4,6,-6,8,-8,10,-10]){const s=M.watch+d;if(s<12||s>L-10)continue;at(s,3.9,0,e2);const views=[s-9,s-3,s+4].map(v=>{const p=along(herd.line,cl(v,0,L)),dx=p.x-e2.x,dz=p.z-e2.z,n=Math.hypot(dx,dz)||1;return [dx/n,dz/n];});
  let bad=Math.abs(d)*.03;for(const c of W.colliders){const dx=c.x-e2.x,dz=c.z-e2.z,r=Math.hypot(dx,dz);if(r>(c.feast?3.4:9))continue;if(r<1.6+(c.r||0))bad+=6;for(const v of views)if(dx*v[0]+dz*v[1]>r*.80)bad+=(9-r)/6;}if(bad<least){least=bad;best=s;}}return best;})();
 function shot(t){
  // 1: the empty road going up into the dark. 2: beside a post while they trot by. 3: over the rider's shoulder.
  if(t<7.2){const k=ease(cl(t/7.2));at(L-7+k*2.2,1.7,1.75-.15*k,eye);at(L-34+k*4,0,2.2,look);return 0;}
  if(t<15.5){const k=cl((t-7.2)/8.3),s=watch;at(s,3.9,1.5,eye);const h=lead();look.set(h.x,ground(h.x,h.z)+1.35,h.z);at(s-9,0,1.4,l2);look.lerp(l2,.45);
   // the first ones pass; the eye goes back to those who follow
   if(k>.34){const f=herd.horses[2],g=herd.horses[4]||f;l2.set((f.x+g.x)/2,(ground(f.x,f.z)+ground(g.x,g.z))/2+1.2,(f.z+g.z)/2);look.lerp(l2,ease(cl((k-.34)/.36))*.9);}return 1;}
  // 4: the camera draws back and up: the rider in the middle, the herd eating, the lights going up the hill behind them.
  const p=P.pos,s=Math.sin(P.heading),c=Math.cos(P.heading),o=M.side||1,near=ease(cl((t-15.5)/9)),far=ease(cl((t-24.5)/12)),back=4.7-.9*near+4.2*far,off=2.3*(1-.55*far);
  eye.set(p.x-s*back-c*off*o,0,p.z-c*back+s*off*o);eye.y=Math.max(ground(p.x,p.z),ground(eye.x,eye.z))+2.4+1.7*far;
  let mx=0,mz=0;for(const h of herd.horses){mx+=h.x/herd.horses.length;mz+=h.z/herd.horses.length;}const dx=mx-p.x,dz=mz-p.z,d=Math.hypot(dx,dz)||1,q=Math.min(d,14)/d;look.set(p.x+s*5,ground(p.x,p.z)+1.35,p.z+c*5);l2.set(p.x+dx*q,ground(mx,mz)+1.3,p.z+dz*q);look.lerp(l2,.55*(1-far*.6));return 2;
 }
 function camera(){if(!F.running||state==='wait')return false;const cut=shot(F.t);cam.position.copy(eye);cam.lookAt(look);const fov=cut===0?46:cut===1?42:48;if(cam.fov!==fov){cam.fov=fov;cam.updateProjectionMatrix();}cutAt=cut;return true;}
 G.on('camera',()=>!gone&&camera());
 /* The two visitors who trot round the ranch keep to its southern side while the herd is here. */
 const south=[[30,30],[-30,34],[-44,0],[-30,34],[30,30],[40,24],[44,-8],[40,24]],visits=(W.visitors||[]).filter(v=>v?.WAY&&v.pos).map((v,i)=>({v,way:v.WAY,i}));
 function away(){for(const {v,i} of visits){v.WAY=south;const at=[1,4][i%2];if(v.pos.z<-4){v.pos.x=south[at][0];v.pos.z=south[at][1];}v.wi=at+1;}}
 function comeBack(){for(const {v,way} of visits)if(v.WAY===south){v.WAY=way;v.wi=v.pos.z<4&&v.pos.x<0?2:0;}}
 /* A horse that is led along waits a step behind, not in the middle of the hay. */
 function company(){const s=Math.sin(P.heading),c=Math.cos(P.heading),o=M.side||1;let k=0;for(const a of H.herd?.()||[]){if(!a?.pos||Math.hypot(a.pos.x-M.heaps[0].x,a.pos.z-M.heaps[0].z)>26&&Math.hypot(a.pos.x-P.pos.x,a.pos.z-P.pos.z)>26)continue;a.pos.x=P.pos.x-s*(2.5+k*.5)+c*(3.1+k*1.9)*o;a.pos.z=P.pos.z-c*(2.5+k*.5)-s*(3.1+k*1.9)*o;a.heading=P.heading;a.rest=Math.max(a.rest||0,2);a.graze=0;a.tx=a.pos.x;a.tz=a.pos.z;k++;}}
 /* The filly of the tale always goes at the rider's shoulder: here at the one where no guest will come. */
 function shoulder(put){const f=G.storyQuests?.foal?.();if(!f||!Number.isFinite(f.x))return;f.side=-(M.side||1);f.flipT=0;if(!put)return;const s=Math.sin(P.heading),c=Math.cos(P.heading);f.x=P.pos.x+s*.4+c*2.8*f.side;f.z=P.pos.z+c*.4-s*2.8*f.side;f.heading=P.heading;f.navigation=undefined;}
 function seat(){company();shoulder(false);G.riding?.releaseAll?.();P.pos.set(M.rider.x,0,M.rider.z);P.heading=M.rider.heading;P.speed=0;if('turnSm' in P)P.turnSm=0;P.y=0;}
 /* The herd may be called from high up in the air: the rider comes down for it, and is still down when it is over. */
 function comeDown(){if(!P.flying&&!(P.y>.1))return;P.y=P.flyAlt=P.vy=0;P.skyHi=false;P.trick=null;if(P.flying)H.setFlying?.(false);if(P.parts)P.parts.wingFly=false;}
 function start(){comeDown();F.running=true;state='wait';F.t=0;clock=0;away();seat();shoulder(true);setDay(F.day);}
 function begin(){state='play';for(const e of ents)e.parts.group.visible=true;ui.film(true,skip);ui.veil(false);ui.line('');}
 function finish(){if(!F.running)return;F.running=false;ui.film(false);cam.fov=keepFov;cam.updateProjectionMatrix();W.followCamera?.reset?.();G.followCam?.reset?.();onEnd?.();
  home=onHome?.();ui.card({title:words.home.title,lines:words.home.lines,gift:home?.gift?words.gifts[home.gift]:'',seconds:16});F.done=true;}
 function skip(){if(!F.running||state!=='play')return;ui.veil(true);setTimeout(()=>{for(let i=0;i<1400&&!herd.arrived();i++)herd.step(.06,rider());finish();setTimeout(()=>ui.veil(false),250);},820);}
 function hoofs(dt){if(!F.running)return;hoofs.k=(hoofs.k||0)-dt;const h=lead(),v=h.speed;if(hoofs.k>0||v<.3)return;hoofs.k=.13/Math.max(.5,v/3);const d=Math.min(...herd.horses.map(o=>Math.hypot(o.x-cam.position.x,o.z-cam.position.z)));const g=cl(1-d/40)*.035;if(g>.002)G.beep?.(95+Math.random()*50,48,.07,'triangle',g);}
 function tick(dt,t){
  if(gone)return;
  if(state==='wait'){clock+=dt;seat();dress(dt,t);if(ready()&&clock>.6||clock>14)begin();return;}
  herd.step(dt,rider());dress(dt,t);hoofs(dt);
  if(F.running){seat();F.t+=dt;ui.line(F.t<4.4?words.film[0]:F.t>5&&F.t<9.5?words.film[1]:F.t>17&&F.t<22?words.film[2]:'');if(F.t>LENGTH)finish();return;}
  // the mare who led them comes to the rider, when all is quiet
  if(herd.arrived()&&!P.onFoot&&Math.abs(P.speed||0)<.3&&Math.hypot(P.pos.x-M.rider.x,P.pos.z-M.rider.z)<16){friend+=dt;if(friend>4||herd.guest){const s=herd.meet(rider(),dt);if(s==='near'&&!F.met){F.met=true;G.sChime?.();ui.card({title:words.friend,lines:[],seconds:6});}}}
  else if(herd.guest)herd.guest.speed*=Math.exp(-dt*4);
  if(Math.hypot(P.pos.x-M.rider.x,P.pos.z-M.rider.z)>150)dispose();
 }
 function dispose(){if(gone)return;gone=true;F.running=false;ui.film(false);comeBack();for(const e of ents){const i=W.colliders.indexOf(e.wall);if(i>=0)W.colliders.splice(i,1);if(G.ranchSys?.disposeHorseEnt)G.ranchSys.disposeHorseEnt(e);else e.parts.group.removeFromParent();}box.removeFromParent();}
 return F;
}
