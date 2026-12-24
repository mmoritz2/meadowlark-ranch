/* Chapters one to eight. Each step is told as a small script: what is seen, what is said, what the hands do, and what
 * she does. Nothing here can go wrong for good: whoever is too fast waits a breath, whoever cannot do it is helped. */
import {PLACES as P,STALL,inStall,onLine,along} from './foal-tale-places.mjs?v=foal-tale-1';
import {WORDS as W,NAMES} from './foal-tale-words.mjs?v=foal-tale-1';
import {view,from,headOf,pair,meAt,herAt,shoulder,eyes,face,run,duo,behind} from './foal-tale-shots.mjs?v=foal-tale-1';
import {SCARVES} from './foal-tale-rules.mjs?v=foal-tale-1';
import {createPatience} from './foal-tale-lead.mjs?v=foal-tale-1';
const TURN=STALL.turn,LIGHT={dusk:.79,dawn:.165,morning:.205,day:.40,gold:.735,night:.93};
const at=(C,p,up=0)=>({x:p.x,y:C.ground(p.x,p.z)+up,z:p.z}),toward=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
/* She is put in her place and shown, whole and ready. */
async function bring(C,step,p,{act=null,side=0,scarf=C.tale.scarf}={}){const f=C.foal;if(f.step!==step){f.show(false);await C.ready(f,step);}f.setScarf(scarf);C.put(f,p.x,p.z,p.heading??0);f.show(true);if(!f.ready)await C.ready(f);f.cancel();if(act)f.act(act,side?{side}:undefined);return f;}
/** The herd comes over: out of the sun, across the lake, away over the pasture. */
export function herdOver(C,{high=62,seconds=30,dip=null,dipAfter=9,lake=false}={}){
 const H=C.herd,base=C.ground(33,20);H.show(true);const p=H.pass(lake?{from:{x:-120,y:base+52,z:42},via:[{x:-45,y:base+34,z:12},{x:-8,y:base+25,z:-6},{x:22,y:base+27,z:-28}],to:{x:150,y:base+72,z:-170},seconds}:{from:{x:210,y:base+high+40,z:-34},via:[{x:110,y:base+high+10,z:2},{x:40,y:base+high,z:24},{x:-40,y:base+high+6,z:20}],to:{x:-210,y:base+high+36,z:-50},seconds});p.catch?.(()=>{});
 if(dip)C.wait(dipAfter).then(()=>H.dipLead(dip,9)).catch(()=>{});return p;
}
const lead=(C,o={})=>C.api.life.lead(true,o);
/* Where the reeds grow: behind her in the shallow water and on both sides of her. The stalks on the bank that carry the feather
 * stand there in the first chapter only; later the eye of the picture is where they were. */
export const REEDS=[[31.85,23.15,.75,.38,13,34],[34.35,23.35,.6,.45,10,26],[31.15,23.95,.42,.45,8,22],[35.6,22.9,.5,.4,6,16]];
const STALKS=[[30.64,25.5,.05,.05,1,3],[31.47,25.42,.06,.06,1,3]];
export const SCENES_A={
 // ---------------------------------------------------------------- 1
 reeds:{near:8.5,range:46,at:()=>P.wait,
  async enter(C,step){
   const i=['rook','print','feather','reeds','found','dawn'].indexOf(step);C.sky.hold(LIGHT.dusk,.2);C.person('rook',P.rook.x,P.rook.z,toward(P.rook,P.wait));
   await C.dark(async()=>{const p=i<2?P.wait:i<3?P.bank[0]:{x:32.95,z:26.35};C.me.place(p.x,p.z,i<2?toward(P.wait,P.rook):toward(p,P.reeds));const f=await bring(C,1,P.reeds,{act:'hide'});f.mood({fear:.9,joy:0,tired:.5});f.show(i>=3);C.veil(i<4);C.props.reeds(32.78,25.32,.1);C.props.reedBed([...REEDS,...STALKS]);C.props.hoofprint(P.print.x,P.print.z,.6);if(i>=4)C.props.get('reeds').userData.part(.85);
    C.cam.to(i<2?pair(C,meAt(C),()=>at(C,P.rook),{back:2.9,up:1.5,look:1.3,fov:46,side:-1}):eyes(C,()=>({x:f.pos.x,y:f.pos.y+.4,z:f.pos.z})),0);});
  },
  steps:{
   async rook(C){C.sound.grass();await C.wait(.8);await C.tell(W.reeds.shh,W.reeds.wind);},
   async print(C){
    C.say('');await C.walk(29.75,25.0);C.me.face(P.print.x,P.print.z);C.cam.to(view(()=>({x:29.2,y:C.ground(29.2,26.4)+1.25,z:26.45}),()=>at(C,P.print,.15),40),1.6);
    await C.tap('kneel');C.hands.set({kneel:1});C.cam.to(view(()=>({x:P.print.x-.42,y:C.ground(P.print.x,P.print.z)+.55,z:P.print.z+.62}),()=>at(C,P.print,.02),30,.008),1.5);C.say(W.reeds.print);await C.wait(3.2);
   },
   async feather(C){
    // it hangs on a stalk; then it rides on her breath from reed to reed
    const f=C.props.feather('small'),b=P.bank,hang={x:b[0].x+.42,z:b[0].z+.05};f.userData.follow=null;f.position.set(hang.x,C.ground(hang.x,hang.z)+.92,hang.z);f.rotation.set(.5,.7,.3);
    if(C.me.x<29||C.distance({x:b[0].x,z:b[0].z},C.me)>1.6)await C.walk(29.9,25.2);C.me.face(hang.x,hang.z);C.hands.set({});
    C.cam.to(eyes(C,()=>({x:f.position.x,y:f.position.y+.05,z:f.position.z}),{fov:50}),1.5);
    await C.tap('pick');C.hands.want('reach');await C.wait(.55);C.props.carry(f,C.hands.palm,C.V(0,.012,0));C.sound.down();C.say(W.reeds.blow);
    for(let i=1;i<b.length;i++){
     C.hands.want('reach');await C.hold('breathe',{s:1.35,back:.4,mode:'breathe',keep:true,each:(p,dt,h)=>{if(h&&Math.floor(C.t*2)!==Math.floor((C.t-dt)*2))C.sound.breathIn();}});C.api.ui.ask(null);await C.until(()=>!C.hands.hold,2.5);C.hands.listen(false);C.sound.breathOut();C.props.breath('me');C.hands.want('reach',0);
     const a={x:f.position.x,y:f.position.y,z:f.position.z},to=b[i],y=C.ground(to.x,to.z)+(i===b.length-1?1.15:.95);C.props.drop(f);
     await C.tween(2.5,(k,t)=>{f.position.set(C.mix(a.x,to.x+.35,k)+Math.sin(t*9)*.06,C.mix(a.y,y,k)+Math.sin(t*Math.PI)*.38+Math.sin(t*13)*.03,C.mix(a.z,to.z-.15,k)+Math.cos(t*7)*.05);f.rotation.set(.4+Math.sin(t*8)*.5,t*5,Math.sin(t*6)*.6);});
     if(i<b.length-1){C.hush();await C.walk(to.x-.1,to.z+.35,{speed:1.1});C.me.face(f.position.x,f.position.z);C.hands.want('reach');await C.wait(.45);C.props.carry(f,C.hands.palm,C.V(0,.012,0));}
    }
   },
   async reeds(C){
    const f=C.foal,r=C.props.get('reeds')||C.props.reeds(32.78,25.32,.1);C.hush();const s={x:32.95,z:26.35};if(C.distance(s,C.me)>.5)await C.walk(s.x,s.z,{speed:1});C.me.face(f.pos.x,f.pos.z);C.hands.set({kneel:.0});
    C.cam.to(eyes(C,()=>({x:32.72,y:C.ground(32.7,24.9)+.58,z:24.6}),{fov:52}),1.5);C.wait(1.35).then(()=>f.show(true)).catch(()=>{});   // only when the stalks stand between them
    let shiver=0;C.hands.want('pull');await C.strokes('part',{need:7,mode:'sweep',each:(p,dt)=>{shiver=Math.max(0,shiver-dt);r.userData.part(p*.9,shiver*.5,C.t);if(Math.floor(p*7)>(C.partAt||0)){C.partAt=Math.floor(p*7);C.sound.reeds(.05);}},fast:()=>{shiver=1;C.sound.reeds(.16);f.mood({fear:1});C.say(W.reeds.slow);}});C.partAt=0;C.hands.want('pull',0);
   },
   async found(C){
    const f=C.foal;C.veil(false);f.show(true);C.hands.set({kneel:1});C.cam.to(view(()=>{const h=headOf(C,f);return {x:h.x+.10,y:h.y+.30,z:h.z+1.12};},()=>headOf(C,f),34,.01),2.4);f.look(C.head(),.6);f.mood({fear:.7});await C.wait(1.4);f.act('peek');C.sound.breathOut();await C.wait(1.6);C.say(W.reeds.hello);await C.wait(3.4);
    // all of her, as small as she can make herself
    C.cam.to(view(()=>({x:f.pos.x+.42,y:f.pos.y+.86,z:f.pos.z+1.5}),()=>({x:f.pos.x+.05,y:f.pos.y+.30,z:f.pos.z}),44),2.6);await C.wait(4.2);
   },
   async dawn(C){
    const f=C.foal,ex=35.3,ez=24.95,gy=C.ground(ex,ez),eye=()=>({x:ex,y:gy+.60,z:ez}),rook={x:P.sunrise.x-1.25,z:P.sunrise.z-.15};void C.herd;C.hush();await C.tap('stay');
    await C.dark(async()=>{C.person('rook',rook.x,rook.z,2.3);C.props.reeds(32.78,25.32,.1).userData.part(.06);C.me.place(P.sunrise.x,P.sunrise.z,2.5);C.hands.set({sit:1},true);C.put(f,P.reeds.x,P.reeds.z,2.0);f.act('lie');f.mood({fear:.5,tired:.3});C.cam.to(view(eye,()=>({x:27.5,y:gy+1.6,z:23.0}),56),0);});
    await C.morning(LIGHT.dawn,8);
    // from the west, over the lake, the white mare lowest of all; the foal, the reeds and you are in the same picture
    herdOver(C,{lake:true,seconds:33,dip:{x:10,y:C.ground(33,20)+9,z:6},dipAfter:7});
    const M=C.herd,look=()=>M.lead,sky=()=>{const l=look(),d=Math.hypot(l.x-ex,l.z-ez)||1,k=8/d;return {x:C.mix(27.5,ex+(l.x-ex)*k,.3),y:gy+C.mix(1.6,Math.min(6,(l.y-gy)*k),.13),z:C.mix(23.0,ez+(l.z-ez)*k,.3)};};C.cam.to(view(eye,sky,56),4);
    await C.wait(5);C.sound.call({who:'mother',far:1});f.look(look(),.7);for(let k=0;k<14;k++){await C.wait(.75);f.look(look(),1);if(k===4)C.sound.call({who:'mother',far:1});}
    // she looks up; one finger's width; then she folds them again
    f.look(look(),1);C.cam.to(view(()=>({x:f.pos.x+1.55,y:f.pos.y+.52,z:f.pos.z+.12}),()=>{const h=headOf(C,f);return {x:h.x-.1,y:h.y+.06,z:h.z};},40),2.2);await C.wait(1.6);const p=C.act('callNoSound');f.wings({open:.14});await p;await C.wait(1.4);f.wings({open:0});await C.wait(.6);f.look(null);f.wings(null);f.act('hide');f.mood({fear:.8});await C.wait(1.6);
    C.person('rook',rook.x,rook.z,toward(rook,C.me)+.25);C.me.face(rook.x,rook.z);C.cam.to(pair(C,meAt(C),()=>at(C,rook),{back:3.2,up:1.05,look:.85,side:-1,fov:44}),2.2);await C.wait(1.2);await C.tell(W.reeds.down,W.reeds.leave,W.reeds.never);await C.wait(.6);
   }
  }},
 // ---------------------------------------------------------------- 2
 still:{near:8.5,range:46,at:()=>P.seat,
  spots:[[32.6,24.3],[32.35,25.0],[32.3,25.45],[32.465,25.79]],
  async enter(C,step){
   const i=['sit','near1','near2','near3','hand','sleep'].indexOf(step),s=this.spots[Math.max(0,Math.min(3,i-1))];C.sky.hold(LIGHT.morning,.2);
   await C.dark(async()=>{const f=await bring(C,1,{x:s[0],z:s[1],heading:i<2?.7:toward({x:s[0],z:s[1]},P.seat)},{act:i<2?'hide':null,side:1});f.mood({fear:[.8,.7,.45,.3,.2,.1][i]??.3,tired:0});C.props.reeds(32.95,24.75,.1).userData.part(.95);C.props.reedBed(REEDS);C.me.place(P.seat.x,P.seat.z,toward(P.seat,P.reeds));if(i>0)C.hands.set({sit:1},true);C.cam.to(this.low(C),0);});
  },
  low:C=>pair(C,meAt(C),herAt(C),{back:2.7,up:.72,look:.42,side:-1,fov:40}),
  /* Doing nothing: the longer it is quiet, the nearer she dares. A frog, a fish; stay as you are. */
  async nearer(C,i,what){
   const f=C.foal,to=this.spots[i];C.hush();C.say(W.still.nothing);C.hands.listen(true);C.ui.ask('nothing','still');let calm=0,warned=0,tries=0;
   const wait=async n=>{calm=0;await C.until(dt=>{if(C.hands.moving||C.hands.hold){if(warned<=0){warned=4;tries++;C.say(W.still.moved);f.stop();f.look(C.head(),1);f.mood({fear:.6});}calm=0;}else calm+=dt;warned-=dt;return calm>=n;},tries>2?n:40);};
   await wait(1.7);
   if(what==='frog'){C.sound.drop(0,700);C.sound.drop(.16,900);C.props.ring(34.4,21.6,.6);f.look({x:34.4,y:C.floor(34.4,21.6),z:21.6},1);f.mood({fear:.55});}else if(what==='fish'){C.sound.splash(.35);C.props.ring(31.6,20.4,1.1);f.look({x:31.6,y:C.floor(31.6,20.4),z:20.4},1);f.mood({fear:.5});}
   await wait(2.1);f.look(C.head(),1);f.mood({fear:.45-.12*i});f.walk({x:to[0],z:to[1],heading:toward({x:to[0],z:to[1]},C.me),speed:.55});C.sound.grass(.03);await C.until(()=>f.arrived,7);C.ui.ask(null);C.hands.listen(false);await C.wait(.9);
  },
  steps:{
   async sit(C){C.say(W.still.sit);await C.tap('sit');C.hands.set({sit:1});C.sound.grass();await C.wait(2.2);C.hush();},
   async near1(C){
    const f=C.foal;C.say(W.still.breathe);C.cam.to(SCENES_A.still.low(C),1.6);let ears=0;await C.breathe({need:3,each:p=>{if(p>.35&&ears<1){ears=1;f.mood({fear:.55});f.look(C.head(),.5);}if(p>.7&&ears<2){ears=2;f.mood({fear:.4});f.look(C.head(),1);if(!C.flagged)f.act('peek');}}});
    // up, on legs that are much too long for her
    C.hush();if(f.acting){f.act('rise',{side:1});await C.wait(5.9);}f.look(C.head(),1);await SCENES_A.still.nearer(C,1,null);
   },
   async near2(C){await SCENES_A.still.nearer(C,2,'frog');},
   async near3(C){await SCENES_A.still.nearer(C,3,'fish');},
   async hand(C){
    const f=C.foal;C.say(W.still.hand);C.cam.to(pair(C,meAt(C),herAt(C),{back:1.75,up:.78,look:.62,side:-1,fov:36}),1.8);let sniff=false;const p=C.hands.palm,past=k=>{const q=p.position,d=Math.hypot(q.x-f.pos.x,q.z-f.pos.z)||1;return q[k]+(k==='y'?-.012:(q[k]-f.pos[k])/d*.04);},nose={get x(){return past('x');},get y(){return past('y');},get z(){return past('z');}};   // a little into the palm, so that she touches it
    await C.hold('hand',{s:4.2,back:.5,each:(k,dt,h)=>{C.hands.want('reach',h?1:0);f.look(h?p.position:C.head(),1);if(k>.32&&!sniff){sniff=true;C.hands.want('offer');C.join(f.act('sniffHand',{at:nose,hold:true,live:true})).catch(()=>{});C.hush();}if(!h&&sniff&&k<.2){sniff=false;C.hands.want('offer',0);f.release();}}});
    C.hands.want('reach');C.hands.want('offer');C.sound.breathOut();C.props.breath(f.anchors.muzzle);C.cam.to(view(()=>{const m=C.hands.palm.position,h=C.me.heading;return {x:m.x-Math.cos(h)*-.62-Math.sin(h)*.05,y:m.y+.22,z:m.z+Math.sin(h)*-.62-Math.cos(h)*.05};},()=>{const m=C.hands.palm.position,q=headOf(C,f);return {x:(m.x+q.x)/2,y:(m.y+q.y)/2,z:(m.z+q.z)/2};},34,.008),1.8);
    f.mood({fear:.05,joy:.35});await C.wait(2.2);C.say(W.still.warm);await C.wait(3.4);C.sound.breathOut();f.release();C.hands.want('reach',0);await C.wait(1.4);C.hands.want('offer',0);
   },
   async sleep(C){
    const f=C.foal;C.hush();await C.dark(async()=>{const h=C.me.heading,b=from({x:P.seat.x,z:P.seat.z},h,-.05,.62);C.put(f,b.x,b.z,h+1.45);f.act('sleep');f.mood({fear:0,joy:.2,tired:1});f.look(null);C.hands.set({lie:1},true);C.cam.to(view(()=>from({x:C.me.x,y:C.me.y,z:C.me.z},h,2.0,2.1,1.15),()=>from({x:C.me.x,y:C.me.y,z:C.me.z},h,-.35,.35,.22),40),0);C.sound.breathOut();await C.wait(2.9);});
    C.sky.run(.30,9);await C.wait(4);C.cam.to(view(()=>from({x:C.me.x,y:C.me.y,z:C.me.z},C.me.heading,3.6,3.3,2.3),()=>from({x:C.me.x,y:C.me.y,z:C.me.z},C.me.heading,-.4,.3,.2),42),6);for(let i=0;i<3;i++){C.sound.breathOut();await C.wait(1.9);}
   }
  },
  leave(C){C.foal?.release?.();}},
 // ---------------------------------------------------------------- 3
 home:{near:9,range:70,
  at:s=>({heron:P.seat,washing:P.heron,door:P.past,straw:P.door,notch1:P.door})[s]||P.seat,
  async enter(C,step){
   C.sky.hold(step==='straw'?.90:step==='notch1'?LIGHT.dawn+.03:step==='door'?LIGHT.gold:LIGHT.day,.2);C.stall(true);
   await C.dark(async()=>{const p={heron:P.seat,washing:{x:50.6,z:18.6},door:P.past,straw:P.door,notch1:P.door}[step],h={heron:1.45,washing:3.0,door:P.past.heading,straw:P.door.heading,notch1:P.door.heading}[step],b=from(p,h,-.4,1.7);C.me.place(p.x,p.z,h);const f=await bring(C,1,{x:b.x,z:b.z,heading:h});f.mood({fear:.2,joy:.2,tired:0});C.cam.drop();
    if(step==='heron')await C.props.heron(P.heron.x,P.heron.z,-.4);if(['heron','washing','door'].includes(step))C.props.washing(P.washing.x,P.washing.z,.75);});
  },
  steps:{
   async heron(C){
    const f=C.foal;C.cam.free(1);C.say(W.home.rope);C.moving(true);lead(C,{pace:1.25});C.way(P.heron);let told=0;const bird=C.props.get('heron')||await C.props.heron(P.heron.x,P.heron.z,-.4);
    await C.until(()=>{const d=C.distance(P.heron,C.me);if(d<13&&!told){told=1;C.say(W.home.behind);}return d<6.2;});
    // it goes up with a great clap of wings
    bird.userData.go();C.sound.birds();C.way(null);C.cam.to(behind(C),1.1);C.api.life.lead(false);f.stop();f.cancel();f.mood({fear:1});f.act('startle');await C.wait(1.6);f.act('hide');C.say(W.home.between);
    const b=()=>{const h=toward(f.pos,P.heron);return {x:f.pos.x+Math.sin(h)*1.25,z:f.pos.z+Math.cos(h)*1.25};};let calm=0,t=0;await C.until(dt=>{const q=b(),d=C.distance(q,C.me);C.way(q);t+=dt;calm=d<1.7&&C.me.speed<1?calm+dt:0;return calm>1.6||t>24&&d<5||t>50&&d<14;});
    C.way(null);C.moving(false);C.me.face(f.pos.x,f.pos.z);C.cam.to(pair(C,meAt(C),herAt(C),{back:3.1,up:.95,look:.6,fov:40}),1.5);C.hush();await C.wait(1.4);f.mood({fear:.35});f.look(C.head(),1);C.sound.breathOut();f.act('rise');await C.wait(5.4);f.mood({fear:.1,joy:.2});C.flag({at:{x:50.4,z:18.8}});
   },
   async washing(C){
    const f=C.foal,line=C.props.get('washing')||C.props.washing(P.washing.x,P.washing.z,.75),w=P.washing;C.cam.free(1.2);C.moving(true);lead(C,{pace:1.3});C.way(P.way[5]);await C.until(()=>C.distance(P.way[5],C.me)<5||C.distance(w,C.me)<11);C.way({x:w.x+1.6,z:w.z+4.4});await C.until(()=>C.distance(w,C.me)<7.2);
    // the sheet cracks right across the path; she stands with her legs apart
    line.userData.wind(1.0);line.userData.crack();C.sound.cloth();C.sound.gust(2.4,.06);C.api.life.lead(false);f.stop();f.look({x:w.x,y:C.ground(w.x,w.z)+1.5,z:w.z},1);f.mood({fear:1});f.act('bracedStand');C.say(W.home.wind);const spot={x:w.x-.55,z:w.z+1.55};C.way(spot);let k=0;
    await C.until(dt=>{k-=dt;if(k<0){k=2.6;line.userData.crack();C.sound.cloth(.11);}return C.distance(spot,C.me)<1.25;});
    C.way(null);C.moving(false);C.me.face(toward(w,spot));C.say(W.home.arms);
    // she goes by behind you, close, and looks at your sleeves. And then one wing, as wide as a hand.
    const past=[{x:spot.x+1.25,z:spot.z+1.15},{x:spot.x-.15,z:spot.z+1.05},{x:spot.x-2.3,z:spot.z-.4}];C.cam.to(view(()=>({x:spot.x+1.2,y:C.ground(spot.x,spot.z)+1.35,z:spot.z+4.3}),()=>({x:spot.x-.1,y:C.ground(spot.x,spot.z)+.95,z:spot.z+.3}),42),1.7);let leg=0,shown=false;const slow=createPatience(),there=dt=>f.arrived||leg>0&&slow.on(C.distance(f,past[leg-1]),past[leg-1],'',dt)>4;/* nothing on her way may hold her for good */if(C.distance()>7||C.herWay.corner(f.pos,past[0],1,.96)?.none)await C.dark(()=>{C.put(f,past[0].x+.9,past[0].z+.6,-1.9);f.act('bracedStand');});C.hands.listen(true);C.ui.ask('arms','hold');
    await C.until(dt=>{const h=C.hands.hold;C.hands.want('arms',h?1:0);k-=dt;if(k<0){k=3;line.userData.crack();C.sound.cloth(.09);}
     if(h&&C.hands.arms>.55){if(f.acting==='bracedStand'){f.release();f.mood({fear:.6});}else if(!f.acting){if(there(dt)&&leg<past.length){f.walk({...past[leg],speed:1.05});leg++;}}if(leg===2&&!shown){f.look({x:C.me.x,y:C.me.y+1.35,z:C.me.z},1);}if(leg===3&&!shown){shown=true;f.wings({open:.3,side:1});}}else if(!h&&f.speed>.2&&leg<3){f.stop();if(leg>0)leg--;}
     return leg>=3&&there(0);});C.ui.ask(null);C.hands.listen(false);
    C.hush();/* from a little above, so that the wing is seen from its broad side */C.cam.to(view(()=>from({x:f.pos.x,y:f.pos.y,z:f.pos.z},f.heading,1.75,.95,1.72),()=>from({x:f.pos.x,y:f.pos.y,z:f.pos.z},f.heading,.02,.2,.66),36),1.2);f.wings({open:.8,side:1});C.say(W.home.saw);await C.wait(2.3);f.wings({open:0});C.sound.down();f.look(C.head(),1);await C.wait(.9);f.wings(null);C.hands.want('arms',0);f.mood({fear:.1,joy:.35});line.userData.wind(.3);await C.wait(1.2);C.flag({at:{x:P.past.x,z:P.past.z}});
   },
   async door(C){
    const f=C.foal;C.cam.free(1.4);C.sky.hold(LIGHT.gold,24);C.say(W.home.on,6);C.moving(true);lead(C,{pace:1.3});for(const p of P.way.slice(9,15)){C.way(p,pathLength(P.way)-onLine(P.way,p.x,p.z).s+dist2(P.way.at(-1),P.door));await C.until(()=>C.distance(p,C.me)<2.2||!C.corner&&onLine(P.way,C.me.x,C.me.z).s>onLine(P.way,p.x,p.z).s||C.distance(P.door,C.me)<4.5);}/* the feather stays until she stands before the door: it is round the corner of the little hut */C.way(P.door,.1);let slow=0;await C.until(dt=>{const d=C.distance(P.door,C.me);if(d<8&&(slow+=dt)>9){slow=-9;C.say(W.home.on,5);}return d<1.9;});
    C.way(null);C.api.life.lead(false);C.moving(false);const s=P.home;f.walk({x:s.x,z:s.z,heading:toward(s,P.stall),speed:1.1});C.me.face(P.stall.x,P.stall.z);C.cam.to(view(()=>({...inStall(2.9,6.4),y:1.75}),()=>({...inStall(-.1,1.2),y:.95}),44),1.8);await C.until(()=>f.arrived,6);f.mood({fear:.7});f.act('bracedStand');C.say(W.home.door);await C.wait(3.2);
   },
   async straw(C){
    const f=C.foal;C.say(W.home.lie);await C.tap('lie');const bed=P.bed,b=P.bedFoal;
    await C.dark(async()=>{C.sky.hold(.88,.1);C.props.strawHeap(P.stall.x,P.stall.z,1.25,.14,'bedding');C.me.place(bed.x,bed.z,bed.heading);C.hands.set({lie:1},true);f.show(false);C.props.lantern(...Object.values(inStall(-1.35,-1.05)));C.cam.to(view(()=>({...inStall(-1.28,.98),y:C.ground(P.stall.x,P.stall.z)+1.38}),()=>({...inStall(.02,-.42),y:C.ground(P.stall.x,P.stall.z)+.18}),54,.01),0);},{into:1.1});C.hush();
    await C.wait(1.6);
    // shut your eyes. Straw rustles. Something lies down next to you.
    C.ui.fade(1,1.6);await C.until(()=>C.ui.faded>=1,4);await C.wait(1.1);C.sound.straw(.08);await C.wait(1.1);C.sound.straw(.10);await C.wait(.9);C.sound.breathOut();C.put(f,b.x,b.z,b.heading);f.show(true);f.act('sleep');f.mood({fear:0,joy:.2,tired:1});f.look(null);f.cancel();f.act('sleep');await C.wait(3.4);C.ui.fade(0,2.2);await C.wait(2.4);C.sound.breathOut();await C.wait(2.6);
   },
   async notch1(C){
    const f=C.foal;await C.dark(async()=>{C.sky.hold(LIGHT.dawn+.03,.1);C.hands.set({},true);C.me.place(P.post.x,P.post.z,P.post.heading);C.put(f,P.stand.x,P.stand.z,P.stand.heading+1.1);f.show(true);f.cancel();f.mood({fear:.05,joy:.3,tired:0});C.props.notches(0);C.person('wren',...Object.values(inStall(-2.1,2.5)),P.post.heading-.7);C.props.notches(1);C.props.get('notches').userData.cuts[0].visible=false;notchView(C,.96);});
    await C.tell(W.home.stall,W.home.cut);await cutNotch(C,0,.96);
   }
  }},
 // ---------------------------------------------------------------- 4
 feathers:{near:9,range:46,at:()=>P.door,leave(C){C.hats?.();C.hats=null;},
  async enter(C,step){
   const i=['down','tickle','scarf','dawn','notch2'].indexOf(step);C.stall(true);C.sky.hold(i<4?.93:LIGHT.dawn+.03,.2);if(i<3){C.sky.rain(true);C.sound.bed('roof');}
   await C.dark(async()=>{await SCENES_A.feathers.inside(C,step==='notch2'?2:1,i>=2);if(step==='notch2')outside(C);else SCENES_A.feathers.look(C);});
  },
  async inside(C,body=1){C.props.strawHeap(P.stall.x,P.stall.z,1.25,.14,'bedding');const l=inStall(1.25,-1.05);C.props.lantern(l.x,l.z,C.ground(l.x,l.z)+1.0);const m=inStall(.02,.55),f=inStall(.05,-.12);C.me.place(m.x,m.z,TURN+Math.PI);const h=await bring(C,body,{x:f.x,z:f.z,heading:TURN+Math.PI/2});h.mood({fear:.05,joy:.3,tired:.2});return h;},
  look:(C,sec=0)=>C.cam.to(view(()=>({...inStall(-1.40,1.16),y:C.ground(P.stall.x,P.stall.z)+1.25}),()=>({...inStall(.12,.12),y:C.ground(P.stall.x,P.stall.z)+.74}),52,.012),sec),
  steps:{
   async down(C){
    const f=C.foal,b=C.props.brush(),lay=(a,s)=>stroke(C,a,s),hand=()=>C.G.horse.player.rider?.rig?.bones?.hand_r;C.say(W.feathers.lie);C.hands.set({kneel:1});if(hand())C.props.carry(b,C.hands.palm,C.V());else b.visible=false;
    const parts=[f.anchors.withers,f.anchors.back,f.anchors.wingR],v=C.V();let part=0;
    for(const a of parts){let n=0;part++;await C.strokes('brush',{need:4.2,mode:'brush',max:60,each:(p,dt,o)=>{n+=Math.max(0,o.x);lay(a,Math.sin(C.t*2.6)*.10);if(n>.5){n=0;C.sound.down();a.getWorldPosition(v);if(!f.ready)v.set(f.pos.x,f.pos.y+.75,f.pos.z);C.props.puff('down',v,{n:7,v:[0,.35,0],spread:.42,r:.13});}},back:()=>{C.say(W.feathers.wrong);f.wings({open:.10});f.look({x:f.pos.x-Math.sin(f.heading),y:f.pos.y+.7,z:f.pos.z-Math.cos(f.heading)},.8);C.wait(1.6).then(()=>{f.wings(null);f.look(null);}).catch(()=>{});}});if(part===2){C.cam.to(view(()=>({...inStall(-.72,1.05),y:C.ground(P.stall.x,P.stall.z)+1.18}),()=>({x:f.pos.x,y:f.pos.y+.74,z:f.pos.z}),40,.01),2);C.hush();}}
    // under the down something shines
    f.wings({open:.22,side:1});C.say(W.feathers.shine);await C.wait(2.6);f.act('shake');a0(C,f);await C.wait(2.2);f.wings(null);C.hands.touch(null);C.props.drop(b);b.visible=false;
   },
   async tickle(C){
    const f=C.foal,R=C.G.horse.player.rider,hat=R?.rig?.helmet;SCENES_A.feathers.look(C,1.2);
    for(let i=0;i<2;i++){
     C.hands.want('kneel',1);stroke(C,f.anchors.wingR,0);await C.tap('brush');stroke(C,f.anchors.wingR,-.08);await C.wait(.35);f.wings({open:.85,side:1});f.look(C.head(),1);C.sound.wings(.09);if(!i)C.say(W.feathers.tickle);
     const c=hat?.visible!==false&&hat?tumbleHat(C,hat):null;C.hands.touch(null);await C.wait(.9);f.wings({open:.05,side:1});await C.wait(1.0);if(i)f.act('callNoSound');
     if(c){if(i)C.say(W.feathers.hat);await C.tap('hat');C.hands.want('handUp');await C.wait(.45);c.back();await C.wait(.5);C.hands.want('handUp',0);}else await C.wait(1);f.wings(null);
    }
    C.hush();C.hands.set({kneel:1});await C.wait(1.1);f.act('lipHair',{at:C.head()});C.cam.to(view(()=>({...inStall(-1.05,1.15),y:C.ground(P.stall.x,P.stall.z)+1.05}),()=>{const h=C.head();return {x:(h.x+f.pos.x)/2,y:h.y-.45,z:(h.z+f.pos.z)/2};},44,.01),1.4);await C.wait(1.4);C.say(W.feathers.comb);C.sound.breathOut();await C.wait(2.8);C.hands.set({});
   },
   async scarf(C){
    const f=C.foal,cols={blue:'#3d6fb4',red:'#b5342e',yellow:'#e0b23c',green:'#4d8a4f'};let b=inStall(-.95,.62);C.props.scarfBox(b.x,b.z,TURN+.5);const w=inStall(-.4,2.2);C.person('wren',w.x,w.z,TURN+Math.PI);SCENES_A.feathers.look(C,1);C.hands.set({kneel:1});C.cam.to(view(()=>({...inStall(1.32,1.08),y:C.ground(P.stall.x,P.stall.z)+1.42}),()=>({...inStall(-.55,.4),y:C.ground(P.stall.x,P.stall.z)+.55}),52,.01),1.8);C.say(W.feathers.knit);await C.wait(2.2);
    const id=await C.choose(SCARVES.map(id=>({id,label:NAMES.scarves[id],color:cols[id]})));C.flag({scarf:id});C.hush();C.sound.cloth(.05);stroke(C,f.anchors.scarf,0);await C.wait(.9);f.setScarf(id);C.sound.down();f.mood({joy:.6});C.cam.to(view(()=>({...inStall(1.42,1.02),y:C.ground(P.stall.x,P.stall.z)+1.2}),()=>{const h=headOf(C,f);return {x:h.x,y:h.y-.12,z:h.z};},36,.01),1.6);await C.wait(1);C.hands.touch(null);f.act('nuzzle',{at:C.head()});await C.wait(3.4);
   },
   async dawn(C){
    const f=C.foal;await C.tap('stay');C.sky.rain(false);C.sound.bed('');
    await C.dark(async()=>{const w=inStall(-1.6,3.5),m=inStall(-.95,.2),s=inStall(.25,.35);C.person('wren',w.x,w.z,TURN+2.2);C.me.place(m.x,m.z,TURN);C.hands.set({sit:1},true);C.put(f,s.x,s.z,TURN);f.cancel();C.cam.to(view(()=>({...inStall(.62,-1.12),y:C.ground(P.stall.x,P.stall.z)+1.28}),()=>({...inStall(-.05,2.6),y:C.ground(P.stall.x,P.stall.z)+1.25}),58,.01),0);});
    const m=C.morning(LIGHT.dawn+.01,8);await C.wait(1);await C.tell(W.feathers.dawn,W.feathers.said,W.feathers.sky);await m;
    // over the open door they go, very high. She takes one step out, into the light.
    const o=inStall(0,40),q=inStall(0,120);C.herd.show(true);C.herd.pass({from:{x:P.stall.x+150,y:78,z:o.z-10},via:[{x:o.x+40,y:46,z:o.z}],to:{x:q.x-170,y:80,z:o.z-30},seconds:26}).catch?.(()=>{});C.sound.call({who:'mother',far:1,at:3});await C.wait(3.4);
    const out=inStall(.05,2.35);f.walk({x:out.x,z:out.z,heading:TURN,speed:.8});await C.until(()=>f.arrived,7);f.mood({joy:.4,fear:.2});f.look({x:o.x,y:42,z:o.z},1);C.cam.to(view(()=>({...inStall(1.7,4.3),y:C.ground(...Object.values(inStall(1.7,4.3)))+.75}),()=>{const h=headOf(C,f);return {x:h.x,y:h.y-.05,z:h.z};},44),2.6);await C.wait(1.6);C.say(W.feathers.step);C.sound.call({who:'mother',far:1});await C.wait(5.6);f.look(null);
   },
   async notch2(C){await C.dark(async()=>{C.sky.hold(LIGHT.dawn+.03,.1);C.hands.set({},true);C.foal.show(false);await C.ready(C.foal,2);C.foal.setScarf(C.tale.scarf);outside(C);notchView(C,1.12);});await cutNotch(C,1,1.12);C.foal.act('nuzzle',{at:C.head()});await C.wait(2.6);}
  }},
 // ---------------------------------------------------------------- 5
 arms:{near:10,range:80,at:()=>P.riseTop,
  async enter(C,step){C.sky.hold(LIGHT.day,.2);await C.dark(async()=>{await bring(C,2,P.riseTop);SCENES_A.arms.top(C,step==='run1'?-3.1:.9);});},
  top(C,eye=.9){const f=C.foal,t=P.riseTop,s=from(t,t.heading,-.3,-1.5);C.me.place(t.x,t.z,t.heading);C.put(f,s.x,s.z,t.heading);f.cancel();f.mood({fear:0,joy:.4,tired:0});f.look(C.head(),.8);C.cam.to(view(()=>from({x:C.me.x,y:C.me.y,z:C.me.z},t.heading,-3.5,eye,1.75),()=>from({x:C.me.x,y:C.me.y,z:C.me.z},t.heading,7,-.4,.2),52),0);},
  /* The run: arms open and she goes, all the way down the green rise. each(share of the way, metres run) every frame;
   when it says 'stop' the run is over. */
  async down(C,{speed=5.2,each=null,shot=null,sec=1.4}={}){
   const f=C.foal,way=P.rise,L=pathLength(way);let s=0,idle=0;const d=C.drive({x:way[1].x,z:way[1].z,speed:0,k:4});C.cam.to(shot||run(C,()=>({x:C.me.x,y:C.me.y,z:C.me.z,h:C.me.heading}),{back:3.0,side:1.7,up:.85,look:.85,ahead:1.6}),sec);C.hands.listen(true);C.ui.ask('arms','hold');
   await C.until(dt=>{const o=onLine(way,C.me.x,C.me.z);s=Math.max(s,o.s);const n=along(way,Math.min(L,s+3.2));d.x=n.x;d.z=n.z;const h=C.hands.hold;idle=h?0:idle+dt;C.hands.want('arms',h||C.me.speed>2.5&&idle<.5?1:0);d.speed=h?speed*C.clamp((L-s)/3,.25,1):0;return each?.(s/L,s,dt)==='stop'||s>=L-.6;},90);
   d.speed=0;C.ui.ask(null);C.hands.listen(false);C.hands.want('arms',0);await C.until(()=>C.me.speed<.4,2);C.drive(null);
  },
  /* She keeps beside you, on the side the camera leaves free. */
  beside(C,{side=-1.6,ahead=0,speed=null}={}){const f=C.foal,p=from({x:C.me.x,z:C.me.z},C.me.heading,ahead+C.me.speed*.45,side);const d=Math.hypot(p.x-f.pos.x,p.z-f.pos.z);if(d>.5||C.me.speed>.5)f.walk({x:p.x,z:p.z,speed:speed??C.clamp(C.me.speed+(d-.8)*1.2,.8,8.5)});},
  steps:{
   async run1(C){const f=C.foal;C.say(W.arms.run);f.wings({open:0});let told=0;await SCENES_A.arms.down(C,{sec:.7,shot:duo(C,{ahead:.78,side:-.63,dist:4.6,up:1.05,look:.85,fov:46,start:[-.72,-.70]}),each:p=>{SCENES_A.arms.beside(C,{ahead:-1.0});f.look(C.head(),.9);if(p>.45&&!told){told=1;C.say(W.arms.bird);}}});f.wings(null);f.look(C.head(),1);C.cam.to(pair(C,meAt(C),herAt(C),{back:3.2,up:1.0,look:.75,fov:42,side:0}),1.4);await C.wait(3);C.hush();},
   async run2(C){
    const f=C.foal;await C.dark(()=>SCENES_A.arms.top(C));let fell=false,down=null,after=0;C.say(W.arms.again);
    await SCENES_A.arms.down(C,{shot:duo(C,{ahead:-.95,side:.32,dist:4.4,up:.95,look:.8,fov:48}),each:(p,s,dt)=>{if(p<.5)SCENES_A.arms.beside(C,{ahead:.3});else if(!fell){f.wings({open:.75,side:1});const q=from({x:C.me.x,z:C.me.z},C.me.heading,4.5+C.me.speed*.4,-3.4);f.walk({x:q.x,z:q.z,speed:6.4});if(p>.68){fell=true;f.wings(null);C.sound.straw(.10);down=f.act('tumble');C.say('');}}else if((after+=dt)>.35)return 'stop';}});
    if(!fell){down=f.act('tumble');}C.me.face(f.pos.x,f.pos.z);C.cam.to(view(()=>from({x:f.pos.x,y:f.pos.y,z:f.pos.z},f.heading,2.5,1.8,.8),()=>{const q=headOf(C,f);return {x:C.mix(f.pos.x,q.x,.5),y:C.mix(f.pos.y+.35,q.y,.62),z:C.mix(f.pos.z,q.z,.5)};},44),1.2);await C.join(down);f.look(C.head(),1);f.act('sneeze');await C.wait(2.6);
   },
   async run3(C){
    const f=C.foal,w=C.props.band('wave',{color:'#fff4c8',opacity:.20,wide:13,deep:4.2}),L=pathLength(P.rise);await C.dark(()=>SCENES_A.arms.top(C));C.say(W.arms.wind);let at=L,caught=false,tries=0,hum=0;
    // a wave of wind comes up the hill through the grass, again and again
    const blow=dt=>{at-=dt*(at>9?8.5:6.2);if(at<-7){at=L+4;C.sound.gust(3.2,.08);}const q=along(P.rise,Math.max(0,Math.min(L,at)));w.userData.at(q.x,q.z,q.heading,C.clamp(1-Math.abs(at-L*.45)/(L*.62)));if(at>0&&at<L&&(hum-=dt)<0){hum=.12;C.props.puff('seed',{x:q.x,y:C.ground(q.x,q.z)+.4,z:q.z},{n:2,v:[-Math.sin(q.heading)*3.2,.5,-Math.cos(q.heading)*3.2],spread:.7,r:4});}};
    C.sound.gust(3.4,.09);C.hands.listen(true);C.ui.ask('arms','hold');let call=0;await C.until(dt=>{blow(dt);const now=at<8.5&&at>-3.5;if(now&&!call)C.say(W.arms.now,2);call=now?1:0;if(C.hands.hold){caught=at<8.5&&at>-3.5||tries>1;return true;}return false;});C.ui.ask(null);
    let up=null,flown=false;f.look(null);if(caught)C.sound.feathers(5,.13);
    await SCENES_A.arms.down(C,{speed:5.5,shot:duo(C,{ahead:-.84,side:-.54,dist:4.8,up:.75,look:.95,fov:48,lean:.62}),each:(p,s,dt)=>{blow(dt);if(!up||flown)SCENES_A.arms.beside(C,{ahead:1.1,side:-1.9});f.wings(up&&!flown?null:{open:p<.12?p*7:caught?1:.55});
     if(p>.52&&!up){const h=C.me.heading,a={x:f.pos.x,z:f.pos.z},big=caught?1:.45,pt=(m,y)=>{const q=from(a,h,m,0);return {x:q.x,y:C.ground(q.x,q.z)+y,z:q.z};};up=f.fly([{x:a.x,y:f.pos.y,z:a.z},pt(2.4,.45*big),pt(4.8,.62*big),{...pt(7.6,0),end:'land'}],{speed:6});C.sound.feathers(2.4,.15);up.then(()=>{flown=true;});}}});
    await C.join(up||Promise.resolve(),6);{const q=from({x:C.me.x,z:C.me.z},C.me.heading,.9,-1.9);f.walk({x:q.x,z:q.z,speed:5});}await C.until(()=>C.distance()<3,2.6);f.wings({open:.3});C.me.face(f.pos.x,f.pos.z);C.cam.to(pair(C,meAt(C),herAt(C),{back:3.4,up:1.0,look:.75,fov:42,side:0}),1.3);f.mood({joy:.8});C.say(W.arms.see);f.act('shake');await C.wait(3.6);f.wings(null);
   }
  }},
 // ---------------------------------------------------------------- 6
 bale:{near:10,range:60,at:()=>P.bales,
  async enter(C,step){
   const i=['you','bale','catch','beat1','beat2','note'].indexOf(step);C.sky.hold(LIGHT.day+.03,.2);
   await C.dark(async()=>{const S=SCENES_A.bale;S.set(C);const f=await bring(C,2,{x:-52.9,z:-25.9,heading:2.0});f.mood({fear:.2,joy:.3});if(i<1)C.me.place(-52.7,-27.2,1.57);else S.mine(C);if(i>=2)S.up(C);C.cam.to(S.wide(C),0);});
  },
  set(C){const s=C.props.bale('small',P.small.x,P.small.z,.72,0),b=C.props.bale('big',P.big.x,P.big.z,1.18,0);C.props.strawHeap(P.heap.x,P.heap.z,1.75,.72);C.smallTop=s.userData.top;C.bigTop=b.userData.top;},
  mine(C){C.me.place(P.heap.x+2.45,P.heap.z,-1.57);C.hands.lift(0);},
  up(C){const f=C.foal;C.put(f,P.big.x,P.big.z,1.57);f.cancel();const y=C.ground(P.big.x,P.big.z)+C.bigTop;f.act('hopUp',{at:{x:P.big.x+.12,y,z:P.big.z}});f.mood({fear:.45});},
  wide:C=>view(()=>({x:P.heap.x+1.3,y:C.ground(P.heap.x,P.heap.z)+1.35,z:P.heap.z+6.3}),()=>({x:P.heap.x-.75,y:C.ground(P.heap.x,P.heap.z)+.85,z:P.heap.z}),47),
  /* You hold your arms open; she makes up her mind; she jumps. beats: how often her wings come down on the way. */
  async leap(C,beats=0){
   const f=C.foal;C.hands.listen(true);C.ui.ask('arms','hold');let sure=0,stamp=0;await C.until(dt=>{const h=C.hands.hold;C.hands.want('arms',h?1:0);f.look(C.head(),1);if(h)sure+=dt;else if(sure>.4){sure=Math.max(.2,sure-dt*2);if((stamp-=dt)<0&&!f.acting){stamp=3;f.act('stamp');C.say(W.bale.stamp,3);}}f.mood({fear:C.clamp(.5-sure*.16)});return sure>2.5&&!f.acting;});C.ui.ask(null);C.hands.listen(false);
   const g=C.ground(P.heap.x,P.heap.z),to={x:P.heap.x+.75,z:P.heap.z},y0=f.pos.y,mid=(k,y)=>({x:C.mix(P.big.x,to.x,k),y,z:to.z});C.sound.wings(.10);const S=[[{x:f.pos.x,y:y0,z:f.pos.z},mid(.45,y0+.22),{...mid(1,g+.35),end:'land'}],[{x:f.pos.x,y:y0,z:f.pos.z},mid(.35,y0+.42),mid(.75,y0+.12),{...mid(1.1,g+.3),end:'land'}],[{x:f.pos.x,y:y0,z:f.pos.z},mid(.3,y0+.62),mid(.65,y0+.72),mid(1,y0+.2),{...mid(1.2,g+.3),end:'land'}]][beats];
   const p=f.fly(S,{speed:beats?2.7:3.8,beat:beats?'auto':0});for(let i=0;i<beats;i++)C.wait(.35+i*.55).then(()=>{C.sound.wings(.17);C.say(i?W.bale.two:W.bale.one);}).catch(()=>{});await C.join(p,6);
   C.props.get('heap')?.userData.squash();C.sound.straw(.18);C.props.puff('straw',{x:to.x,y:g+.5,z:to.z},{n:46,v:[.6,2.3,0],spread:1.7,r:.6});C.hands.want('arms',0);f.look(C.head(),1);f.walk({x:P.heap.x+1.42,z:P.heap.z,speed:1.2});await C.wait(.5);C.hands.want('shelter');await C.wait(1.2);C.hands.want('shelter',0);f.act('shake');C.props.puff('straw',{x:f.pos.x,y:f.pos.y+.7,z:f.pos.z},{n:18,v:[0,1,0],spread:1.1,r:.3});await C.wait(2.0);
  },
  async again(C){const f=C.foal;f.walk({x:P.small.x-1.15,z:P.small.z+1.5,speed:3});await C.wait(2.4);await C.dark(()=>{SCENES_A.bale.mine(C);SCENES_A.bale.up(C);C.cam.to(SCENES_A.bale.wide(C),0);},{out:.3,into:.4});await C.wait(1);},
  steps:{
   async you(C){
    const g=C.ground;C.say(W.bale.first);C.cam.to(view(()=>({x:P.big.x-1.6,y:g(P.big.x,P.big.z)+1.55,z:P.big.z+5.2}),()=>({x:P.big.x+.6,y:g(P.big.x,P.big.z)+.95,z:P.big.z}),46),1.2);
    await C.tap('climb');await C.hop({x:P.small.x,z:P.small.z,y:C.smallTop},{s:.7,high:.3});C.sound.straw(.05);await C.tap('climb');await C.hop({x:P.big.x,z:P.big.z,y:C.bigTop},{s:.75,high:.35});C.sound.straw(.05);C.me.face(1.57);C.foal.look(C.head(),1);
    C.hands.listen(true);C.ui.ask('arms','hold');let n=0;await C.until(dt=>{const h=C.hands.hold;C.hands.want('arms',h?1:0);n=h?n+dt:0;C.ui.fill(n/1.2);return n>1.2;});C.ui.ask(null);C.hands.listen(false);C.sound.gust(1.2,.05);
    await C.hop({x:P.heap.x-.1,z:P.heap.z,y:.50},{s:.85,high:.75});C.hands.want('arms',0);C.hands.set({lie:1});C.props.get('heap').userData.squash();C.sound.straw(.22);C.props.puff('straw',{x:P.heap.x,y:g(P.heap.x,P.heap.z)+.6,z:P.heap.z},{n:80,v:[.5,3.0,0],spread:2.3,r:.8});C.foal.act('startle');await C.wait(2.4);C.hands.set({});C.hands.lift(0);
   },
   async bale(C){
    const f=C.foal,g=C.ground;C.hush();await C.hop({x:P.heap.x+2.45,z:P.heap.z,y:0},{s:.7,high:.16});C.me.face(P.big.x,P.big.z);C.cam.to(view(()=>({x:P.small.x-2.2,y:g(P.small.x,P.small.z)+.95,z:P.small.z+3.6}),()=>({x:P.small.x-.1,y:g(P.small.x,P.small.z)+.62,z:P.small.z}),44),1.5);
    f.walk({x:P.small.x-1.05,z:P.small.z,heading:1.57,speed:1.1});await C.until(()=>f.arrived,7);f.act('stamp',{side:1});C.say(W.bale.look);await C.wait(1.9);f.look(C.head(),1);
    await C.walk(P.small.x-.3,P.small.z+1.15,{speed:1.8,max:12});C.me.face(P.small.x,P.small.z);C.hands.want('reach');C.say(W.bale.pat);let pats=0;await C.hold('pat',{s:1.9,back:.2,each:(p,dt,h)=>{C.hands.want('reach',h?.7+.3*Math.abs(Math.sin(C.t*7)):.5);if(h&&Math.floor(p*5)>pats){pats=Math.floor(p*5);C.sound.straw(.05);C.props.puff('straw',{x:P.small.x,y:g(P.small.x,P.small.z)+C.smallTop,z:P.small.z+.2},{n:4,v:[0,.7,0],spread:.4,r:.1});}}});C.hands.want('reach',0);
    await C.act('hopUp',{at:{x:P.small.x,y:g(P.small.x,P.small.z)+C.smallTop,z:P.small.z}});C.sound.straw(.06);await C.wait(.5);await C.act('hopUp',{at:{x:P.big.x+.12,y:g(P.big.x,P.big.z)+C.bigTop,z:P.big.z}});C.sound.straw(.06);f.mood({fear:.6});f.look({x:P.heap.x,y:g(P.heap.x,P.heap.z),z:P.heap.z},1);await C.wait(1.8);
   },
   async catch(C){const f=C.foal;if(C.distance({x:P.heap.x+2.45,z:P.heap.z},C.me)>.8)await C.walk(P.heap.x+2.45,P.heap.z,{speed:2.6,max:6});C.me.face(P.big.x,P.big.z);if(f.pos.y<C.ground(f.pos.x,f.pos.z)+.2)SCENES_A.bale.up(C);C.cam.to(SCENES_A.bale.wide(C),1.4);C.say(W.bale.hold);await SCENES_A.bale.leap(C,0);},
   async beat1(C){await SCENES_A.bale.again(C);await SCENES_A.bale.leap(C,1);const q=P.fence;C.person('june',q.x,q.z,toward(q,P.heap));await C.wait(.3);},
   async beat2(C){const q=P.fence;C.person('june',q.x,q.z,toward(q,P.heap));C.cam.to(view(()=>({x:q.x-2.5,y:C.ground(q.x,q.z)+1.5,z:q.z+.5}),()=>({x:q.x,y:C.ground(q.x,q.z)+1.3,z:q.z}),40),1.0);C.say(W.bale.hens);await C.wait(4.2);await SCENES_A.bale.again(C);await SCENES_A.bale.leap(C,2);},
   async note(C){const f=C.foal;C.hush();C.cam.to(face(C,f,{away:.75,side:-1.7,up:.10,fov:44}),1.4);f.act('shake');await C.wait(2.2);C.oneNote=true;const p=C.act('call');await C.wait(.9);f.wings({open:.35});await p;C.oneNote=false;f.mood({fear:.4,joy:.6});f.look(C.head(),1);await C.wait(1.3);f.wings(null);C.say(W.bale.you);await C.wait(3.6);}
  },leave(C){C.oneNote=false;C.hands.lift(0);}},
 // ---------------------------------------------------------------- 7
 splash:{near:9,range:60,at:s=>s==='notch3'?P.door:P.splash,
  async enter(C,step){const i=['jump','splash','over','dry','notch3'].indexOf(step);C.sky.hold(LIGHT.day+.05,.2);if(i>3)C.stall(true);
   await C.dark(async()=>{if(i>3)return;const w=P.splashWater,f=await bring(C,2,{x:48.9,z:8.2,heading:-1.5});f.mood({fear:.6,joy:.2});if(i===1||i===2)C.me.place(w.x+1.2,w.z,1.57);else C.me.place(50.4,9.6,-1.57);C.cam.to(SCENES_A.splash.side(C),0);});},
  side:C=>view(()=>({x:42.6,y:C.floor(41,9.6)+1.25,z:16.4}),()=>({x:44.3,y:C.ground(45,9)+.25,z:9}),52),
  steps:{
   async jump(C){
    const f=C.foal,w=P.splashWater;C.say(W.splash.edge);f.walk({x:47.6,z:8.6,heading:-1.5,speed:.8});await C.wait(2.6);f.act('bracedStand');await C.wait(1);C.hands.listen(true);C.ui.ask('arms','hold');const d=C.drive({x:45.2,z:9.4,speed:0});
    await C.until(()=>{const h=C.hands.hold;C.hands.want('arms',h?1:0);d.speed=h?5.2:0;return C.me.x<46.3;},40);C.drive(null);C.ui.ask(null);C.hands.listen(false);C.hands.want('arms');C.say(W.splash.go);await C.hop({x:w.x+1.1,z:w.z,y:.0},{s:.95,high:1.05});
    const y=C.floor(w.x,w.z);C.sound.splash(1.2);C.props.puff('drop',{x:w.x+1.1,y:y+.1,z:w.z},{n:200,v:[-.4,4.6,0],spread:2.9,r:.6,size:2.3});for(let i=0;i<4;i++)C.props.ring(w.x+1.1,w.z,1+i*.7);C.hands.want('arms',0);f.release();f.act('startle');await C.wait(1.6);C.me.face(1.57);
   },
   async splash(C){
    const f=C.foal,w=P.splashWater;let n=0,back=0;C.say(W.splash.wet);C.me.face(f.pos.x,f.pos.z);C.cam.to(view(()=>({x:C.me.x-2.6,y:C.floor(w.x,w.z)+1.55,z:C.me.z+1.6}),()=>({x:46.6,y:C.ground(46.6,9)+.5,z:9}),50),1.4);
    await C.strokes('splash',{need:6.2,mode:'strokes',max:26,each:(p,dt,o)=>{n+=Math.abs(o.x);C.hands.want('reach',.5+.5*Math.abs(Math.sin(C.t*6)));if(n>.8){n=0;const y=C.floor(C.me.x,C.me.z);C.sound.splash(.5);C.props.puff('drop',{x:C.me.x+.5,y:y+.15,z:C.me.z},{n:26,v:[3.6,2.7,-.2],spread:.9,r:.15,size:1.2});C.props.ring(C.me.x+.5,C.me.z,.8);if(back<3&&!f.acting){back++;if(back<3)f.walk({x:47.6+back*.6,z:8.6,heading:-1.5,speed:1});else{f.act('stamp');C.say(W.splash.enough,3);}}}}});C.hands.want('reach',0);
   },
   async over(C){
    const f=C.foal,w=P.splashWater,y=C.floor(w.x,w.z);if(f.acting)f.cancel();f.act('stamp');await C.wait(1.5);
    // over your head and past you, three times as far as any foal can jump
    C.cam.to(view(()=>({x:C.me.x-.4+C.clamp(f.pos.x-C.me.x,-7,2)*.4,y:y+.75,z:C.me.z+5.6}),()=>({x:C.mix(C.me.x+.2,f.pos.x,.5),y:y+1.2+.35*C.clamp(f.pos.y-y,0,3),z:C.me.z}),58,.015),1.1);f.walk({x:46.4,z:9.2,speed:5});await C.wait(.75);C.sound.feathers(2.6,.17);f.mood({fear:0,joy:1});const a=f.pos;
    await C.join(f.fly([{x:a.x,y:a.y,z:a.z},{x:44.2,y:C.ground(45,9)+1.5,z:9.4},{x:41.4,y:y+2.75,z:9.5},{x:38.6,y:y+1.7,z:9.7},{x:36.2,y:y-.1,z:9.9,end:'land'}],{speed:6.8}),8);C.sound.splash(1.3);C.props.puff('drop',{x:f.pos.x,y:y+.15,z:f.pos.z},{n:200,v:[-.8,4.3,0],spread:2.9,r:.7,size:2.3});for(let i=0;i<4;i++)C.props.ring(f.pos.x,f.pos.z,1.2+i*.8);C.me.face(f.pos.x,f.pos.z);await C.wait(1.5);f.look(C.head(),1);C.say(W.splash.forgot);C.cam.to(pair(C,meAt(C),herAt(C),{back:5.2,up:1.2,look:.7,fov:52,side:-1}),1.2);await C.wait(2.4);
    let n=0,k=1.5;await C.strokes('splash',{need:5,mode:'strokes',max:14,each:(p,dt,o)=>{n+=Math.abs(o.x);k-=dt;if(k<0){k=3.1;f.act('splash');C.sound.splash(.4);C.props.puff('drop',{x:f.pos.x+.5,y:y+.2,z:f.pos.z},{n:22,v:[2.8,2.2,0],spread:.9,r:.2});}if(n>.8){n=0;C.sound.splash(.5);C.props.puff('drop',{x:C.me.x-.5,y:y+.15,z:C.me.z},{n:26,v:[-3.2,2.6,0],spread:.9,r:.15,size:1.2});C.props.ring(C.me.x-.5,C.me.z,.8);}}});C.hush();
   },
   async dry(C){
    const f=C.foal;await C.dark(async()=>{C.me.place(47.4,10.3,-.35);C.put(f,49.3,10.6,-.25);f.cancel();f.mood({fear:0,joy:.4,tired:.2});f.look(null);f.act('dryWings');C.cam.to(view(()=>({x:47.7,y:C.ground(47.7,15)+1.15,z:15.6}),()=>({x:48.3,y:C.ground(48.3,10.4)+.85,z:10.4}),42),0);});
    let drip=0;C.say(W.splash.dry);await C.hold('arms',{s:7,back:.15,each:(p,dt,h)=>{C.hands.want('arms',h?1:0);if((drip-=dt)<0){drip=.22;for(const a of [f.anchors.wingL,f.anchors.wingR]){const v=C.V();a.getWorldPosition(v);C.props.puff('drop',v,{n:1,v:[0,0,0],spread:.1,r:.25});}}}});C.hands.want('arms',0);C.hush();f.release();await C.wait(1);f.act('shake');C.props.puff('drop',{x:f.pos.x,y:f.pos.y+.9,z:f.pos.z},{n:60,v:[0,1.2,0],spread:2.2,r:.3});await C.wait(2.2);
   },
   async notch3(C){
    await C.dark(async()=>{C.stall(true);C.sky.hold(LIGHT.dawn+.03,.1);C.hands.set({},true);C.foal.show(false);await C.ready(C.foal,3);C.foal.setScarf(C.tale.scarf);outside(C);notchView(C,1.38);});await cutNotch(C,2,1.38);
    // she steps on her own long feather, and looks round to see who did that
    const f=C.foal,q=inStall(2.6,4.2);C.cam.to(view(()=>({...inStall(-1.6,6.2),y:1.35}),()=>({x:f.pos.x,y:f.pos.y+.8,z:f.pos.z}),44),1.6);f.wings({open:.12,hang:.8,side:-1});f.walk({x:q.x,z:q.z,speed:1.2});await C.wait(1.7);f.act('stumble');await C.wait(1.2);C.say(W.splash.feather);await C.wait(.6);f.look({x:f.pos.x-Math.sin(f.heading)*1.2,y:f.pos.y+.2,z:f.pos.z-Math.cos(f.heading)*1.2},1);await C.wait(2.4);f.wings(null);f.look(C.head(),1);await C.wait(1.6);
   }
  }},
 // ---------------------------------------------------------------- 8
 water:{near:9,range:80,at:s=>s==='round'?P.run:P.far,
  async enter(C,step){C.sky.hold(LIGHT.gold-.03,.2);await C.dark(async()=>{const f=await bring(C,3,{x:P.run.x,z:P.run.z,heading:-1.57});f.mood({fear:.3,joy:.2,tired:0});f.look(C.head(),1);if(step==='round')C.me.place(55.6,11.4,-2.2);else{C.me.place(P.far.x,P.far.z,2.2);if(step==='answer'){C.put(f,P.far.x+1.6,P.far.z-.5,-1.2);}}if(step==='round')C.cam.drop();else C.cam.to(SCENES_A.water.back(C),0);});},
  back:C=>view(()=>from({x:C.me.x,y:C.me.y,z:C.me.z},C.me.heading,-2.7,.95,1.75),()=>from({x:C.me.x,y:C.me.y,z:C.me.z},C.me.heading,9,-.3,.95),46),
  steps:{
   async round(C){
    const f=C.foal;C.say(W.water.round);C.cam.free(1);C.moving(true);let far=0;for(const p of P.way8){C.way(p,pathLength(P.way8)-onLine(P.way8,p.x,p.z).s);await C.until(()=>{f.look(C.head(),1);const q=C.distance(p,C.me)<(p===P.way8.at(-1)?2:4.5);return q||p!==P.way8.at(-1)&&C.distance(P.far,C.me)<6;});if(++far===5)C.say(W.water.smaller);}C.way(null);C.moving(false);
   },
   async wind(C){
    const f=C.foal,s=C.props.feather('stalk'),hand=()=>C.G.horse.player.rider?.rig?.bones?.hand_r;C.say(W.water.wind);C.cam.to(SCENES_A.water.back(C),1.4);C.hands.want('handUp');if(hand())C.props.carry(s,hand(),C.V(0,.05,.03));let ok=0;C.hands.listen(true);C.ui.ask('stalk','turn');const goal=()=>toward(C.me,f.pos);C.turnTo=()=>{const e=C.wrap(goal()-C.me.heading);return Math.abs(e)<.1?0:e>0?-1:1;};
    await C.until(dt=>{const o=C.hands.sweep(),t=C.hands.turn;C.me.turn(-t*dt*1.25-o.x*.22);const e=Math.abs(C.wrap(goal()-C.me.heading));if(o&&e<.2){ok+=dt;}else ok=0;if(Math.floor(C.t*1.4)!==Math.floor((C.t-dt)*1.4)){const h=C.me.heading,q=from({x:C.me.x,y:C.me.y+1.6,z:C.me.z},h,.2,-.1);C.props.puff('seed',q,{n:2,v:[2.4,.1,-.05],spread:.15,r:.05});C.sound.gust(1.6,.035);}return ok>.9;},60);
    C.turnTo=null;C.ui.ask(null);C.hands.listen(false);C.me.face(f.pos.x,f.pos.z);C.hands.want('handUp',0);await C.wait(.5);C.props.drop(s);s.visible=false;
   },
   async across(C){
    const f=C.foal,w=C.props.band('ripple',{color:'#16323f',opacity:.42,wide:15,deep:3.4,water:true}),S=()=>C.floor(33,10);C.cam.to(SCENES_A.water.back(C),1.2);let x=26,done=false,told=0;C.sound.gust(4,.06);
    const wind=dt=>{x+=dt*4.4;if(x>50){x=22.5;C.sound.gust(4,.06);}w.userData.at(Math.min(x,41),10.2,1.57,C.clamp(1-Math.abs(x-32)/11.5));if(x>42&&x<49&&Math.floor(C.t*8)!==Math.floor((C.t-dt)*8))C.props.puff('seed',{x:x+3,y:C.ground(48,10)+.5,z:10},{n:2,v:[3.4,.3,0],spread:.6,r:1.6});};
    while(!done){
     f.look(C.head(),1);C.hands.listen(true);C.ui.ask('arms','hold');let held=0;C.say(W.water.comes,5);await C.until(dt=>{wind(dt);const here=x>38.5&&x<49;if(C.hands.hold){held+=dt;C.hands.want('arms');if(!here&&held>.6&&told!==2){told=2;C.say(W.water.comes,4);}return here||held>9;}C.hands.want('arms',0);if(held>.4&&!here&&told!==3){told=3;C.say(W.water.calm,3.5);}held=0;if(here&&told!==1){told=1;C.say(W.water.now,2.2);}if(!here&&told===1)told=0;return false;});C.ui.ask(null);C.hands.want('arms');C.sound.call({who:'foal',far:0});C.hush();
     // She runs. The bank ends.
     done=true;C.ui.scene(true,true);C.sky.hold(LIGHT.gold,6);f.look(null);f.mood({fear:.1,joy:.7});f.wings({open:.7});f.walk({x:47.6,z:9.7,speed:8});/* between her and the tree on the bank */const near=x=>2.3*Math.exp(-(((x-39.3)/3.4)**2));C.cam.to(view(()=>{const x=C.clamp(f.pos.x-1.5,31,52);return {x,y:Math.max(S()+.85,f.pos.y+.35),z:f.pos.z+6.2-near(x)};},()=>({x:f.pos.x-.8,y:f.pos.y+.75,z:f.pos.z}),48,.015),1.5);await C.until(()=>f.pos.x<48.4,6);
     const y=S(),lip=C.ground(45.5,9.6);const p=f.fly([{x:f.pos.x,y:f.pos.y,z:f.pos.z},{x:45.2,y:lip+.42,z:9.65},{x:41.5,y:lip+.75,z:9.7},{x:37.5,y:y+.85,z:9.85},{x:33.6,y:y+.10,z:10},{x:31.4,y:y+.06,z:10.05},{x:28.2,y:y+.95,z:10.2},{x:24.6,y:y+.85,z:10.3},{x:22.7,y:C.ground(22.7,10.4),z:10.4,end:'land'}],{speed:7.2});C.sound.feathers(4.6,.16);
     let a=0,b=0,cut=0;const sh=C.props.band('shade',{color:'#04141c',opacity:.36,wide:1.6,deep:.9,water:true});await C.until(()=>{const q=f.pos;if(q.x<44&&q.x>23.5)sh.userData.at(q.x,q.z,-1.57,1);else sh.visible=false;if(!a&&q.x<33.8){a=1;C.props.ring(q.x,q.z,.9);C.props.puff('drop',{x:q.x,y:y+.05,z:q.z},{n:16,v:[-1.6,1.1,0],spread:.4,r:.1});C.sound.splash(.22);}if(!b&&q.x<31.9){b=1;C.props.ring(q.x,q.z,1);C.props.puff('drop',{x:q.x,y:y+.05,z:q.z},{n:22,v:[-1.8,1.3,0],spread:.4,r:.1});C.sound.splash(.26);C.sound.wings(.26);}if(!cut&&q.x<27.5){cut=1;C.cam.to(view(()=>({x:P.far.x-2.6,y:C.ground(P.far.x,P.far.z)+1.3,z:P.far.z+2.5}),()=>({x:C.mix(P.far.x,f.pos.x,.5),y:Math.max(f.pos.y,C.me.y)+.75,z:C.mix(P.far.z,f.pos.z,.5)}),50),.9);}return !f.flying;},14);sh.visible=false;await C.join(p,4);
     // much too fast, into your open arms, and over you go
     f.walk({x:C.me.x+.9,z:C.me.z,speed:3});await C.wait(.35);C.hands.set({lie:1});C.sound.straw(.10);f.act('tumble');await C.wait(3.2);C.say(W.water.did);await C.wait(3.4);C.hands.set({sit:1});
    }
   },
   async answer(C){
    const f=C.foal,g=C.ground(21,10);C.hush();if(!C.hands.wish.sit)C.hands.set({sit:1});C.herd.show(true);C.herd.circle({x:22,z:4,r:34,y:g+34,seconds:34,from:1.2}).catch?.(()=>{});C.cam.to(view(()=>({x:P.far.x-2.9,y:g+.75,z:P.far.z+2.9}),()=>{const l=C.herd.lead;return {x:C.mix(f.pos.x,l.x,.35),y:C.mix(f.pos.y+1.1,l.y,.40),z:C.mix(f.pos.z,l.z,.35)};},58),2);await C.wait(2.2);C.sound.call({who:'mother',far:1});await C.until(()=>f.acting!=='tumble',4);await C.wait(1.4);f.look(C.herd.lead,1);f.act('shake');await C.wait(2.3);f.look({x:C.herd.lead.x,y:C.herd.lead.y,z:C.herd.lead.z},1);C.cam.to(face(C,f,{away:2.1,side:1.1,up:-.12,fov:40}),1.6);await C.wait(.9);await C.act('call');f.mood({joy:1});await C.wait(.6);C.sound.call({who:'mother',far:1});
    // the white mare comes down as low as the oak on the island, once round, and looks at you
    C.herd.dipLead({x:30,y:g+8,z:6},10).catch?.(()=>{});C.cam.to(view(()=>({x:P.far.x-2.4,y:g+1.0,z:P.far.z+2.2}),()=>{const l=C.herd.lead;return {x:l.x,y:l.y,z:l.z};},44),2.2);await C.wait(8.5);const rk=P.rook;C.person('rook',rk.x,rk.z,toward(rk,{x:30,z:16}));C.cam.to(view(()=>({x:23.4,y:C.ground(23.4,19.4)+1.55,z:19.2}),()=>({x:rk.x,y:C.ground(rk.x,rk.z)+1.3,z:rk.z}),40),0);C.say(W.water.fish);await C.wait(3.8);
   }
  },leave(C){C.turnTo=null;C.hands.set({});}},
};
/* She has grown in the night, and stands beside the door post. */
function outside(C){const f=C.foal;C.stall(true);C.me.place(P.post.x,P.post.z,P.post.heading);C.put(f,P.stand.x,P.stand.z,P.stand.heading+1.1);f.show(true);f.cancel();f.mood({fear:.05,joy:.4,tired:0});f.look(C.head(),1);const w=inStall(-2.1,2.5);C.person('wren',w.x,w.z,P.post.heading-.7);}
/* The right hand on her coat at one of her anchors, along the way the hair lies. s: metres towards the tail. */
function stroke(C,anchor,s=0){const f=C.foal,v=C.V(),h=f.heading;if(f.ready)anchor.getWorldPosition(v);else v.set(f.pos.x,f.pos.y+.7,f.pos.z);const rx=-Math.cos(h),rz=Math.sin(h),d=Math.sign((C.me.x-f.pos.x)*rx+(C.me.z-f.pos.z)*rz)||1,q=anchor===f.anchors.wingR||anchor===f.anchors.wingL?.02:.05;C.hands.touch({x:v.x+rx*d*q-Math.sin(h)*s,y:v.y,z:v.z+rz*d*q-Math.cos(h)*s},{x:-rx*d*.8,y:-.6,z:-rz*d*.8});}
function a0(C,f){const v=C.V();f.anchors.back.getWorldPosition(v);if(!f.ready)v.set(f.pos.x,f.pos.y+.8,f.pos.z);C.props.puff('down',v,{n:26,v:[0,.5,0],spread:.9,r:.25});}
/* The hat flies off, falls in the straw, and waits there to be put on again. */
function tumbleHat(C,hat){const o=hat.clone(true),p=C.V(),q=new C.THREE.Quaternion(),s=C.V();hat.updateWorldMatrix(true,true);hat.matrixWorld.decompose(p,q,s);o.position.copy(p);o.quaternion.copy(q);o.scale.copy(s);o.visible=true;C.G.scene.add(o);hat.visible=false;const x0=p.x,y0=p.y,z0=p.z,to=inStall(-.75,.75),g=C.ground(to.x,to.z)+.16;C.tween(.85,(k,t)=>{o.position.set(C.mix(x0,to.x,t),C.mix(y0,g,t)+1.5*t*(1-t),C.mix(z0,to.z,t));o.rotation.set(t*5,t*3,0);}).catch(()=>{o.removeFromParent();hat.visible=true;});const back=()=>{o.removeFromParent();hat.visible=true;};C.hats=back;return {back};}
const dist2=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const pathLength=w=>{let l=0;for(let i=1;i<w.length;i++)l+=Math.hypot(w[i].x-w[i-1].x,w[i].z-w[i-1].z);return l;};
/* The door post, seen close, with her beside it. */
/* She stands at the post with her hand on it, the foal on the other side. As the notches climb, so does the picture. */
function notchView(C,high,sec=0){const p=C.props.post(),g=C.ground(p.x,p.z),k=high-.96;C.cam.to(view(()=>({...inStall(-.28,4.25+1.0*k),y:g+1.30+.45*k}),()=>({...inStall(-.62,1.5),y:g+1.02+.55*k}),40,.012),sec);}
export async function cutNotch(C,i,high){
 const n=C.props.notches(i+1),cut=n?.userData.cuts[i];if(cut)cut.visible=false;notchView(C,high,1.2);C.hush();let k=0;const q=C.props.post(),s=Math.sin(q.heading),c=Math.cos(q.heading);C.hands.touch({x:q.x+s*.055,y:C.ground(q.x,q.z)+high+.01,z:q.z+c*.055},{x:-s,y:0,z:-c});
 await C.hold('cut',{s:2.6,back:0,each:(p,dt,h)=>{if(cut){cut.visible=p>.05;cut.scale.set(Math.max(.05,p),1,1);}if(h&&(k-=dt)<0){k=.62;C.sound.cut();C.props.puff('grit',{x:n.position.x,y:n.position.y+high,z:n.position.z},{n:3,v:[0,-.2,0],spread:.16,r:.02,size:.5});}}});
 if(cut)cut.scale.set(1,1,1);C.hands.touch(null);C.foal.look(C.V(n.position.x,n.position.y+high,n.position.z),1);await C.wait(1.8);
}
export {bring,LIGHT,at,toward,lead,notchView,SCARVES,NAMES,run,face};
