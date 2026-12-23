/* Chapters nine to twelve: the wind comes back, the white mare on the hill, the edge, and the one who came back. */
import {PLACES as P,STALL,inStall,onLine,along,dist} from './foal-tale-places.mjs?v=foal-tale-1';
import {WORDS as W,NAMES} from './foal-tale-words.mjs?v=foal-tale-1';
import {view,from,headOf,pair,meAt,herAt,face,run} from './foal-tale-shots.mjs?v=foal-tale-1';
import {FEARS,COATS} from './foal-tale-rules.mjs?v=foal-tale-1';
import {bring,LIGHT,at,toward,notchView,cutNotch} from './foal-tale-scenes-a.mjs?v=foal-tale-1';
const TURN=STALL.turn,PI=Math.PI,me3=C=>({x:C.me.x,y:C.me.y,z:C.me.z}),E=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const CREST=Math.atan2(P.edge.x-P.crest.x,P.edge.z-P.crest.z),LIP=[P.crest,P.edge],LONG=dist(P.crest,P.edge);
/* She lies beside you, and her wing is over you. */
const NEST={x:P.seat.x-.05,z:P.seat.z+.35},NESTH=P.seat.heading;
export const SCENES_B={
 // ---------------------------------------------------------------- 9
 rain:{near:9,range:80,at:s=>['sit','tell','wing'].includes(s)?P.seat:P.far,
  async enter(C,step){
   const i=['high','gone','search','sit','tell','wing'].indexOf(step);C.sky.hold(i<1?LIGHT.gold+.02:i>4?.80:LIGHT.dusk+.005,.2);if(i>0){C.sky.rain(true);C.sound.bed(i>4?'wing':'rain');}
   await C.dark(async()=>{const S=SCENES_B.rain;
    if(i<1){const f=await bring(C,3,{x:P.run.x,z:P.run.z,heading:-1.57});f.mood({fear:0,joy:.8,tired:0});C.me.place(P.far.x,P.far.z,P.far.heading);f.look(C.head(),1);C.cam.to(S.back(C),0);return;}
    if(i<3){C.foal.show(false);C.me.place(P.far.x,P.far.z,P.far.heading);if(i===2)C.cam.drop();return;}
    await S.reeds(C);if(i<5)C.cam.to(S.low(C),0);else S.nest(C,true);
   });
  },
  back:C=>view(()=>from(me3(C),C.me.heading,-2.7,.95,1.75),()=>from(me3(C),C.me.heading,9,-.3,1.3),46),
  low:C=>pair(C,meAt(C),herAt(C),{back:2.9,up:.8,look:.5,side:-1,fov:42}),
  async reeds(C){const f=await bring(C,3,{x:P.reeds.x,z:P.reeds.z,heading:toward(P.reeds,P.seat)+.5},{act:'hide'});f.mood({fear:1,joy:0,tired:.6});C.props.reeds(32.95,24.75,.1).userData.part(.8);C.me.place(P.seat.x,P.seat.z,toward(P.seat,P.reeds));C.hands.set({sit:1},true);},
  nest(C,quick=false){
   const f=C.foal,h=NESTH,b=from({x:NEST.x,z:NEST.z},h,-.35,1.02);C.me.place(NEST.x,NEST.z,h);C.hands.set({lie:1},quick);C.put(f,b.x,b.z,h);f.cancel();f.act('lie',{side:1}).catch?.(()=>{});f.cover({x:NEST.x,z:NEST.z});f.mood({fear:0,joy:.2,tired:.5});f.look(C.head(),.7);C.cam.to(SCENES_B.rain.under(C),quick?0:2.6,{raw:true});
  },
  // the whole world is the underside of a wing
  under:C=>view(()=>{const p=from({x:NEST.x,z:NEST.z},NESTH,.95,-.95);return {x:p.x,y:C.ground(p.x,p.z)+.62,z:p.z};},()=>{const p=from({x:NEST.x,z:NEST.z},NESTH,-.62,.28);return {x:p.x,y:C.ground(p.x,p.z)+.50,z:p.z};},52,.008),
  steps:{
   async high(C){
    const f=C.foal,y=C.floor(33,10),lip=C.ground(45.5,9.6);C.say(W.rain.again);await C.hold('arms',{s:1,back:0,each:(p,dt,h)=>C.hands.want('arms',h?1:0)});C.hands.want('arms');C.sound.call({who:'foal'});f.look(null);f.wings({open:.8});f.walk({x:47.6,z:9.7,speed:8.5});
    C.cam.to(view(()=>({x:C.clamp(f.pos.x-3,27,50),y:Math.max(y+1.1,f.pos.y*.55+y*.45+.6),z:f.pos.z+9.5}),()=>({x:f.pos.x-.6,y:f.pos.y+.9,z:f.pos.z}),50,.015),1.4);await C.until(()=>f.pos.x<48.4,6);
    const p=f.fly([{x:f.pos.x,y:f.pos.y,z:f.pos.z},{x:44,y:lip+1.4,z:9.7},{x:39.5,y:y+3.6,z:9.4},{x:36,y:y+5.2,z:8.4},{x:34.5,y:y+5.4,z:6.4},{x:36.2,y:y+4.2,z:4.6},{x:38.6,y:y+2.2,z:5.6},{x:39.4,y:y+.05,z:7.4}],{speed:7.4});p.catch?.(()=>{});C.sound.feathers(4,.16);await C.wait(1.5);C.say(W.rain.high,2);await C.until(()=>f.pos.x<36.6,4);
    // the wind turns. It is the wind of the first night.
    C.hush();C.sound.gust(4.2,.22);C.sky.hold(LIGHT.dusk+.005,5);C.hands.want('arms',0);f.wings({open:1,side:1});C.props.puff('seed',{x:33,y:y+4.5,z:6},{n:60,v:[6,-.6,1.4],spread:3,r:2.4,size:1.5});C.cam.to(view(()=>({x:C.me.x+2.2,y:C.me.y+1.7,z:C.me.z+1.5}),()=>({x:f.pos.x,y:Math.max(y+.2,f.pos.y+.2),z:f.pos.z}),40,.03),1.2);
    await C.until(()=>f.pos.y<y+.75&&f.pos.x>37.5||!f.flying||f.shown&&f.pos.x>39.2&&f.pos.y<y+1,8);C.sound.splash(1.6);C.props.puff('drop',{x:f.pos.x,y:y+.2,z:f.pos.z},{n:160,v:[.6,4.8,0],spread:3.2,r:.8,size:1.7});for(let i=0;i<4;i++)C.props.ring(f.pos.x,f.pos.z,1.4+i);f.show(false);await C.join(p,3);f.wings(null);
    C.cam.to(pair(C,meAt(C),()=>from(me3(C),C.me.heading,1.6,0),{back:2.4,up:1.35,look:1.3,side:1,fov:38}),0);C.hands.want('handUp',.5);await C.wait(1.7);C.hands.want('handUp',0);
    // she comes out on the far side, and is not hurt
    C.put(f,42.4,9.4,1.5);f.cancel();f.show(true);f.mood({fear:.9,joy:0,tired:.4});f.wings({open:0});f.walk({x:47.2,z:9.1,speed:1.5});C.cam.to(view(()=>({x:C.me.x+3,y:C.me.y+1.9,z:C.me.z+1.4}),()=>({x:f.pos.x,y:f.pos.y+.7,z:f.pos.z}),20,.02),0);await C.until(()=>f.pos.x>46.6,8);await C.wait(.4);f.act('shake');C.props.puff('drop',{x:f.pos.x,y:f.pos.y+.9,z:f.pos.z},{n:50,v:[0,1.2,0],spread:2,r:.3});await C.wait(2.4);f.look(C.head(),1);await C.wait(2.6);f.look(null);f.walk({x:62,z:4,speed:3.4});await C.wait(3.4);
   },
   async gone(C){
    const f=C.foal;C.sky.rain(true);C.sound.bed('rain');for(let i=0;i<5;i++)C.wait(i*.5).then(()=>C.props.ring(24.5+i*.9,11-i*.7,1.6)).catch(()=>{});C.cam.to(SCENES_B.rain.back(C),1);C.say(W.rain.gone);await C.wait(3.6);f.show(false);
    // not in the stall, not in the pasture
    await C.dark(()=>{C.props.strawHeap(STALL.x,STALL.z,1.25,.14,'bedding');C.cam.to(view(()=>({...inStall(.3,3.9),y:C.ground(STALL.x,STALL.z)+1.35}),()=>({...inStall(0,0),y:C.ground(STALL.x,STALL.z)+.7}),46),0);});await C.wait(2.4);
    await C.dark(()=>C.cam.to(view(()=>({x:-63,y:C.ground(-63,-3)+1.7,z:-1}),()=>({x:-48,y:C.ground(-48,-20)+.6,z:-20}),52),0));await C.wait(2.4);
    await C.dark(()=>C.cam.drop());
   },
   async search(C){
    const f=C.foal;C.say(W.rain.where,6);C.moving(true);await SCENES_B.rain.away(C,f);let t=0,lamp=null,told=false;C.ui.scene(true,false);
    // no light, no arrow. After half a minute Rook lifts his lantern by the lake.
    const road=[[20.4,14],[22.5,20],[27,25],[P.seat.x,P.seat.z]];let k=0;
    await C.until(dt=>{t+=dt;const d=E(C.me,P.seat);if(k<3&&E(C.me,{x:road[k][0],z:road[k][1]})<2.5)k++;if(d<9)k=3;C.api.secret={x:road[k][0],z:road[k][1]};
     if(!lamp&&t>30){lamp=true;const q=P.rook;C.person('rook',q.x,q.z,toward(q,C.me));C.props.lantern(q.x+.35,q.z-.2,C.ground(q.x,q.z)+1.55);C.props.beacon({x:q.x+.35,z:q.z-.2});C.say(W.rain.lamp,5);C.way(P.seat);}
     if(!told&&d<6.5){told=true;C.props.wool(P.reeds.x+.75,C.ground(P.reeds.x,P.reeds.z)+1.05,P.reeds.z+.75,{blue:'#3d6fb4',red:'#b5342e',yellow:'#e0b23c',green:'#4d8a4f'}[C.tale.scarf||'blue']);C.say(W.rain.wool,4);}
     return d<(C.me.foot?1.9:3);});
    C.api.secret=null;C.way(null);C.props.beacon(null);C.moving(false);
   },
   /* She is in the reeds long before anybody comes, and out of sight. */
   async sit(C){
    const f=C.foal;C.ui.scene(true,true);if(!f.shown||E(f.pos,P.reeds)>1)await C.dark(()=>SCENES_B.rain.reeds(C).then(()=>{C.hands.set({},true);}));C.me.face(P.reeds.x,P.reeds.z);C.cam.to(SCENES_B.rain.low(C),1.8);await C.wait(.8);
    await C.tap('sit');C.hands.set({sit:1});await C.wait(1);C.say(W.rain.try);await C.breathe({need:1.7,max:40});C.hush();C.herd.show(true);C.herd.pass({from:{x:150,y:88,z:-10},via:[{x:40,y:80,z:18}],to:{x:-140,y:88,z:0},seconds:20}).catch?.(()=>{});C.sound.call({who:'mother',far:1});C.me.face(P.reeds.x,P.reeds.z);await C.wait(3.6);C.cam.to(face(C,f,{away:1.9,side:.8,up:.15,fov:36}),1.8);C.say(W.rain.not);await C.wait(3.4);
   },
   async tell(C){
    const f=C.foal;C.cam.to(SCENES_B.rain.low(C),1.6);C.say(W.rain.tell);const id=await C.choose(FEARS.map(id=>({id,label:NAMES.fears[id]})));C.flag({fear:id});f.look(C.head(),.5);C.cam.to(view(()=>from(me3(C),C.me.heading,1.5,-1.35,.95),()=>from(me3(C),C.me.heading,.1,0,.66),40,.015),1.6);await C.tell(...W.rain[id]);f.look(C.head(),1);f.mood({fear:.7});C.cam.to(SCENES_B.rain.low(C),1.8);await C.tell(W.rain.stay);
   },
   async wing(C){
    const f=C.foal;if(C.hands.weights.lie<.5){
     await C.tap('back');C.hush();C.me.face(NESTH);C.hands.set({lie:1});C.cam.to(view(()=>{const p=from(me3(C),C.me.heading,.6,1.5);return {x:p.x,y:C.me.y+1.75,z:p.z};},()=>{const p=from(me3(C),C.me.heading,-.5,0);return {x:p.x,y:C.me.y+.2,z:p.z};},44,.015),2.4);await C.wait(5.6);
     C.sound.reeds(.07);await C.dark(()=>SCENES_B.rain.nest(C,true),{out:1.1,into:1.6});}
    f.wings(null);C.sound.bed('wing');C.sky.hold(.80,12);C.hush();
    // Nothing is asked, for as long as anybody wants to stay here.
    let t=0;await C.wait(9);C.sound.breathOut();await C.wait(4);C.say(W.rain.wing,5);await C.wait(3);C.hands.listen(true);C.ui.ask('next','tap');await C.until(dt=>{t+=dt;if(Math.floor(t/5.2)!==Math.floor((t-dt)/5.2))C.sound.breathOut();return C.hands.tap();});C.ui.ask(null);C.hands.listen(false);
    await C.dark(()=>{C.sky.rain(false);C.sound.bed('');C.sky.hold(LIGHT.dawn+.02,.1);f.cover(null);C.hands.set({sit:1},true);C.cam.to(pair(C,meAt(C),herAt(C),{back:3,up:.9,look:.6,side:-1,fov:40}),0);});f.act('restHead',{at:C.head()}).catch?.(()=>{});await C.wait(3);
   }
  },
  async away(C,f){f.show(false);await C.ready(f,3);C.put(f,P.reeds.x,P.reeds.z,toward(P.reeds,P.seat)+.5);f.show(true);f.cancel();f.act('hide').catch?.(()=>{});f.mood({fear:1,joy:0,tired:.6});C.props.reeds(32.95,24.75,.1).userData.part(.35);},
  leave(C){C.api.secret=null;C.foal.cover(null);}},
};
let S_mirror=null;
