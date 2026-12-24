/* Chapters nine to twelve: the wind comes back, the white mare on the hill, the edge, and the one who came back. */
import {PLACES as P,STALL,inStall,onLine,along,dist} from './foal-tale-places.mjs?v=foal-tale-1';
import {WORDS as W,NAMES} from './foal-tale-words.mjs?v=foal-tale-1';
import {view,from,headOf,pair,meAt,herAt,face,run} from './foal-tale-shots.mjs?v=foal-tale-1';
import {FEARS,COATS} from './foal-tale-rules.mjs?v=foal-tale-1';
import {bring,LIGHT,at,toward,notchView,cutNotch,REEDS} from './foal-tale-scenes-a.mjs?v=foal-tale-1';
import {createPatience} from './foal-tale-lead.mjs?v=foal-tale-1';
import {lastRide,atRunway} from './foal-tale-last-ride.mjs?v=foal-tale-1';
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
    await S.reeds(C);if(i===3)C.hands.set({},true);if(i<5)C.cam.to(S.low(C),0);else S.nest(C,true);
   });
  },
  back:C=>view(()=>from(me3(C),C.me.heading,-2.7,.95,1.75),()=>from(me3(C),C.me.heading,9,-.3,1.3),46),
  low:C=>pair(C,meAt(C),herAt(C),{back:2.9,up:.8,look:.5,side:-1,fov:42}),
  async reeds(C){const f=await bring(C,3,{x:P.reeds.x,z:P.reeds.z,heading:toward(P.reeds,P.seat)+.5},{act:'hide'});f.mood({fear:1,joy:0,tired:.6});C.props.reeds(32.95,24.75,.1).userData.part(.8);C.props.reedBed(REEDS);C.me.place(P.seat.x,P.seat.z,toward(P.seat,P.reeds));C.hands.set({sit:1},true);},
  nest(C,quick=false){
   const f=C.foal,h=NESTH,b=from({x:NEST.x,z:NEST.z},h,-.16,1.0);C.me.place(NEST.x,NEST.z,h);C.hands.set({lie:1},quick);C.put(f,b.x,b.z,h);f.cancel();f.act('lie',{side:1}).catch?.(()=>{});f.cover({x:NEST.x,z:NEST.z});f.mood({fear:0,joy:.2,tired:.5});f.look(C.head(),.7);C.cam.to(SCENES_B.rain.under(C),quick?0:2.6,{raw:true});
  },
  // the whole world is the underside of a wing
  under:C=>view(()=>{const p=from({x:NEST.x,z:NEST.z},NESTH,1.28,-1.0);return {x:p.x,y:C.ground(p.x,p.z)+.66,z:p.z};},()=>{const p=from({x:NEST.x,z:NEST.z},NESTH,-.42,.36);return {x:p.x,y:C.ground(p.x,p.z)+.52,z:p.z};},52,.008),
  steps:{
   async high(C){
    const f=C.foal,y=C.floor(33,10),lip=C.ground(45.5,9.6);C.say(W.rain.again);await C.hold('arms',{s:1,back:0,each:(p,dt,h)=>C.hands.want('arms',h?1:0)});C.hands.want('arms');C.sound.call({who:'foal'});f.look(null);f.wings({open:.8});f.walk({x:47.6,z:9.7,speed:8.5});
    C.cam.to(view(()=>({x:C.clamp(f.pos.x-3,27,50),y:Math.max(y+1.1,f.pos.y*.55+y*.45+.6),z:f.pos.z+9.5}),()=>({x:f.pos.x-.6,y:f.pos.y+.9,z:f.pos.z}),50,.015),1.4);await C.until(()=>f.pos.x<48.4,6);
    const p=f.fly([{x:f.pos.x,y:f.pos.y,z:f.pos.z},{x:44,y:lip+1.4,z:9.7},{x:39.5,y:y+3.6,z:9.4},{x:34.6,y:y+5.2,z:10.4},{x:31,y:y+5.6,z:12.6},{x:28.6,y:y+4.7,z:11.4},{x:30.6,y:y+2.3,z:9.7},{x:33.4,y:y+.05,z:9.9}],{speed:7.4});p.catch?.(()=>{});C.sound.feathers(4,.16);await C.wait(1.5);C.say(W.rain.high,2);await C.until(()=>f.pos.x<36.6,4);
    // the wind turns. It is the wind of the first night.
    C.hush();C.sound.gust(4.2,.22);C.sky.hold(LIGHT.dusk+.005,5);C.hands.want('arms',0);f.wings({open:1,side:1});C.props.puff('seed',{x:28,y:y+5,z:9},{n:60,v:[6,-.6,1.4],spread:3,r:2.4,size:1.5});C.cam.to(view(()=>({x:C.me.x+2.2,y:C.me.y+1.7,z:C.me.z+1.5}),()=>({x:f.pos.x,y:Math.max(y+.2,f.pos.y+.2),z:f.pos.z}),40,.03),1.2);
    let top=y;await C.until(()=>{top=Math.max(top,f.pos.y);return !f.flying||top>y+3&&f.pos.y<y+.75;},8);C.sound.splash(1.6);C.props.puff('drop',{x:f.pos.x,y:y+.2,z:f.pos.z},{n:160,v:[.6,4.8,0],spread:3.2,r:.8,size:1.7});for(let i=0;i<4;i++)C.props.ring(f.pos.x,f.pos.z,1.4+i);f.show(false);await C.join(p,3);f.wings(null);
    C.cam.to(pair(C,meAt(C),()=>from(me3(C),C.me.heading,1.6,0),{back:2.4,up:1.35,look:1.3,side:1,fov:38}),0);C.hands.want('handUp',.5);await C.wait(1.7);C.hands.want('handUp',0);
    // she comes out on the far side, and is not hurt
    C.put(f,41.6,9.6,1.5);f.cancel();f.show(true);f.mood({fear:.9,joy:0,tired:.4});f.wings({open:0});f.walk({x:47.2,z:9.1,speed:1.5});C.cam.to(view(()=>({x:C.me.x+3,y:C.me.y+1.9,z:C.me.z+1.4}),()=>({x:f.pos.x,y:f.pos.y+.7,z:f.pos.z}),20,.02),0);await C.until(()=>f.pos.x>46.6,8);await C.wait(.4);f.act('shake');C.props.puff('drop',{x:f.pos.x,y:f.pos.y+.9,z:f.pos.z},{n:50,v:[0,1.2,0],spread:2,r:.3});await C.wait(2.4);f.look(C.head(),1);await C.wait(2.6);f.look(null);f.walk({x:62,z:4,speed:3.4});await C.wait(3.4);
   },
   async gone(C){
    const f=C.foal;C.sky.rain(true);C.sound.bed('rain');for(let i=0;i<5;i++)C.wait(i*.5).then(()=>C.props.ring(33.4+i*.5,9.9-i*.3,1.6)).catch(()=>{});C.cam.to(SCENES_B.rain.back(C),1);C.say(W.rain.gone);await C.wait(3.6);f.show(false);
    // not in the stall, not in the pasture
    await C.dark(()=>{C.props.strawHeap(STALL.x,STALL.z,1.25,.14,'bedding');C.cam.to(view(()=>({...inStall(.3,3.9),y:C.ground(STALL.x,STALL.z)+1.35}),()=>({...inStall(0,0),y:C.ground(STALL.x,STALL.z)+.7}),46),0);});await C.wait(2.4);
    await C.dark(()=>C.cam.to(view(()=>({x:-63,y:C.ground(-63,-3)+1.7,z:-1}),()=>({x:-48,y:C.ground(-48,-20)+.6,z:-20}),52),0));await C.wait(2.4);
    await C.dark(()=>C.cam.drop());
   },
   async search(C){
    const f=C.foal;C.say(W.rain.where,6);C.moving(true);await SCENES_B.rain.away(C,f);let t=0,lamp=null,told=false,first=false;C.ui.scene(true,false);
    // first no light and no arrow, only the words. After a quarter of a minute Rook lifts his lantern by the lake.
    const road=[...P.search.slice(1).map(p=>[p.x,p.z]),[P.seat.x,P.seat.z]],last=road.length-1;let k=0;
    await C.until(dt=>{t+=dt;const d=E(C.me,P.seat);for(let i=last-1;i>=k;i--)if(E(C.me,{x:road[i][0],z:road[i][1]})<3){k=i+1;break;}if(d<8)k=last;C.api.secret={x:road[k][0],z:road[k][1]};
     if(!first&&t>7){first=true;if(d>9)C.say(W.rain.first,6);}
     if(!lamp&&t>15){lamp=true;const q=P.rook;C.person('rook',q.x,q.z,toward(q,C.me));C.props.lantern(q.x+.35,q.z-.2,C.ground(q.x,q.z)+1.55);C.props.beacon({x:q.x+.35,z:q.z-.2});C.say(W.rain.lamp,5);}
     if(lamp)C.way({x:road[k][0],z:road[k][1]});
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
    const f=C.foal;C.cam.to(SCENES_B.rain.low(C),1.6);C.say(W.rain.tell);const id=await C.choose(FEARS.map(id=>({id,label:NAMES.fears[id]})));C.flag({fear:id});f.look(C.head(),.5);C.cam.to(view(()=>from(me3(C),C.me.heading,1.5,-1.35,.95),()=>from(me3(C),C.me.heading,.1,0,.66),40,.015),1.6);await C.tell(...W.rain[id]);/* she looks past your shoulder, so that her face is seen and not the back of her head */const y=C.head(),dx=f.pos.x-C.me.x,dz=f.pos.z-C.me.z,l=Math.hypot(dx,dz)||1;f.look({x:y.x+dz/l*1.1,y:y.y,z:y.z-dx/l*1.1},1);f.mood({fear:.7});C.cam.to(SCENES_B.rain.low(C),1.8);await C.tell(W.rain.stay);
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
 // ---------------------------------------------------------------- 10
 hill:{near:9,range:130,at:s=>s==='follow'?P.door:s==='climb'?P.slope:P.top,
  async enter(C,step){
   const i=['follow','climb','mother','chalk','wait'].indexOf(step);C.sky.hold(LIGHT.night,.2);C.sound.bed(i<1?'':'hill');
   await C.dark(async()=>{const S=SCENES_B.hill;
    if(i<1){const p=inStall(-.85,-.45),q=inStall(.72,-.62);C.stall(true);C.props.strawHeap(STALL.x,STALL.z,1.25,.14,'bedding');const l=inStall(1.25,-1.05);C.props.lantern(l.x,l.z,C.ground(l.x,l.z)+1);const f=await bring(C,3,{x:q.x,z:q.z,heading:toward(q,p)});f.mood({fear:0,joy:.6});C.me.place(p.x,p.z,TURN);C.hands.set({lie:1},true);C.cam.to(view(()=>({...inStall(-.25,1.32),y:C.ground(STALL.x,STALL.z)+1.62}),()=>({...inStall(-.05,-.62),y:C.ground(STALL.x,STALL.z)+.72}),62),0);return;}
    S.lamp(C);if(i<2){const f=await bring(C,3,P.slope);f.mood({fear:0,joy:.5});C.me.place(P.slope.x+1.6,P.slope.z-1.2,toward(P.slope,P.knee));C.cam.drop();return;}
    await S.top(C,i);
   });
  },
  lamp(C){const h=C.G.horse.player.rider?.rig?.bones?.hand_l,l=C.props.lantern();if(h)C.props.carry(l,h,C.V(0,-.27,0),'up');else{l.position.set(C.me.x,C.me.y+.8,C.me.z);}},
  /* On top: chalk in the moonlight, a white mare, and the little one beside you. */
  async top(C,i){
   const t=P.top,h=t.heading,M=C.mother,f=await bring(C,3,{...from(t,h,-.4,-1.6),heading:h});f.mood({fear:0,joy:.7});f.look(M.pos,1);C.me.place(t.x,t.z,h);for(let k=0;k<13;k++){const a=from(t,h,1.2+k*.72,((k*7)%5-2)*.55);C.props.hoofprint(a.x,a.z,h+PI+((k*3)%4-1.5)*.22,1.9,true);}
   const g=from(t,h,i>2?1.9:10.5,i>2?.9:.2);await C.ready(M);C.put(M,g.x,g.z,h+PI+(i>2?.5:0));M.show(true);M.look(C.head(),1);if(i>3){C.hands.set({sit:1},true);f.act('lie').catch?.(()=>{});C.props.turf(...Object.values(SCENES_B.hill.eye())).userData.clear(1);M.act('restHead').catch?.(()=>{});}
   if(i===3)C.props.turf(...Object.values(SCENES_B.hill.eye())).userData.clear(0);C.cam.to(SCENES_B.hill.wide(C),0);
  },
  eye:()=>{const p=from(P.top,P.top.heading,1.15,-.1);return {x:p.x,z:p.z};},
  wide:C=>view(()=>from({...P.top,y:C.ground(P.top.x,P.top.z)},P.top.heading,-3.2,2.2,1.45),()=>from({...P.top,y:C.ground(P.top.x,P.top.z)},P.top.heading,4.2,-.2,1.05),48),
  /* This time she goes first. She waits whenever you are far behind, and never leaves you alone in the dark. When you have
   * overtaken her she comes after you, and when a rail holds her she comes over it. */
  async guide(C,points,{pace=2.6,until=2.4}={}){
   const road=points.map(p=>C.herWay.roomy(p)),f=C.foal,end=road.length-1,S=[0],still=createPatience();for(let i=1;i<=end;i++)S.push(S[i-1]+dist(road[i-1],road[i]));
   C.moving(true);let k=0,wait=0,over=null,tries=0,ask=0,g=0;C.way(road[0]);
   const come=()=>{const h=along(road,Math.min(S[end],onLine(road,C.me.x,C.me.z).s+1)).heading;tries++;over=C.over(h,tries>2).catch(e=>{if(!e?.left)console.warn('foal tale',e);}).then(()=>{over=null;still.rest();});};
   await C.until(dt=>{
    const d=E(f.pos,C.me),mine=onLine(road,C.me.x,C.me.z).s,passed=mine>onLine(road,f.pos.x,f.pos.z).s+2;/* the feather hangs at the next place you have not come to, and does not go back when the way there leads round something */while(g<end&&(E(C.me,road[g])<3||mine>S[g]+.6))g++;if(E(C.me,road[g])>45)g=Math.max(0,S.findIndex(s=>s>mine-1));k=Math.max(k,g);const to=road[k];
    if(over)still.rest();
    else if(d>9&&!passed){f.stop();still.rest();f.look(C.head(),1);f.wings({open:.55,side:1});wait+=dt;if(wait>7){wait=0;f.act('call').catch?.(()=>{});}}
    else{wait=0;f.wings(null);
     if(E(f.pos,to)<1.3){still.rest();tries=0;if(k<end)k++;else f.look(C.head(),1);}
     else{const q=C.herWay.corner(f.pos,to,dt,1.38,still.s>1.1),n=q&&!q.none?q:to,s=still.on(q?q.left:E(f.pos,to),to,q?q.none?'none':'round':'',dt);f.walk({x:n.x,z:n.z,speed:C.clamp(passed?C.me.speed+1+d*.25:pace+(4.5-d)*.5,1.2,6)});if(s>2.6||s>.5&&q&&(q.none||q.left>E(f.pos,to)+15))come();}}
    // a place that nobody can walk to is left out
    if((ask-=dt)<0){ask=.8;if(g<end&&!C.corner&&!C.herWay.way(C.me,road[g]))g++;}C.way(road[g],S[end]-S[g]);return E(C.me,road[end])<until&&!over;});
   if(E(f.pos,C.me)>6||C.herWay.corner(f.pos,C.me,1)?.none){come();await C.join(over,6);}
   C.way(null);C.moving(false);f.wings(null);
  },
  steps:{
   async follow(C){
    const f=C.foal;await C.wait(.8);f.act('nuzzle',{at:C.head()});C.sound.breathOut();await C.wait(1.6);C.hands.set({sit:1});C.me.face(f.pos.x,f.pos.z);await C.wait(1);C.say(W.hill.show);await C.wait(3);
    await C.dark(async()=>{C.hands.set({},true);C.stall(false);C.api.setRun({wide:true});SCENES_B.hill.lamp(C);C.me.place(2.2,103,0);C.put(f,1.2,107.5,.1);f.cancel();C.sound.bed('');C.cam.drop();});C.sky.hold(LIGHT.night,.2);C.say(W.hill.follow);
    await SCENES_B.hill.guide(C,[{x:0,z:120},...P.hill.slice(0,6),P.slope],{pace:3.2});
   },
   async climb(C){
    const f=C.foal,road=[P.slope,P.hill[7],P.knee,{x:-41,z:183},{x:-47,z:188}];C.sound.bed('hill');let L=0;for(let i=1;i<road.length;i++)L+=dist(road[i-1],road[i]);C.hands.listen(true);
    // the wind pushes you back; in the shelter of her wing it does not
    C.sound.gust(4,.18);C.say(W.hill.hold);C.ui.ask('wingHold','hold');let s=Math.min(L-1,onLine(road,C.me.x,C.me.z).s),blow=0,puff=0,alone=0;const d=C.drive({x:C.me.x,z:C.me.z,speed:0,k:5});f.look(C.head(),.8);f.wings({open:.8,side:-1});C.cam.to(run(C,()=>({...me3(C),h:along(road,s+1).heading}),{back:4.2,side:-2.2,up:1.35,look:1.0,ahead:1.6,fov:50}),1.6);
    await C.until(dt=>{const h=C.hands.hold;blow-=dt;puff-=dt;if(blow<0){blow=4.6;C.sound.gust(4,h?.09:.17);}if(puff<0){puff=.09;const q=from(me3(C),along(road,s+1).heading,2.6,((C.t*9)%5)-2.5,.5);const w=along(road,s+1).heading+PI;C.props.puff('seed',q,{n:1,v:[Math.sin(w)*5.2,.2,Math.cos(w)*5.2],spread:.6,r:.8});}
     const o=onLine(road,C.me.x,C.me.z);s=h?Math.max(s,o.s):o.s;const a=along(road,Math.min(L,s+2)),b=along(road,Math.min(L,s+.9)),gap=E(f.pos,C.me),side=gap>2.4?from({x:C.me.x,z:C.me.z},b.heading,.6,1.25):from({x:b.x,z:b.z},b.heading,.35,1.35);d.x=a.x;d.z=a.z;alone=h&&gap>2.9?alone+dt:0;d.speed=h&&(gap<2.9||alone>2)?1.95:0;C.hands.want('reach',h?.9:0);C.hands.want('arms',0);if(h||gap>2.4)f.walk({x:side.x,z:side.z,speed:h?2.5:2.2,heading:b.heading});return s>=L-1.6;},150);
    d.speed=0;C.ui.ask(null);C.hands.listen(false);C.hands.want('reach',0);C.drive(null);f.wings(null);C.hush();await C.wait(.5);
    await C.dark(()=>SCENES_B.hill.top(C,2),{out:.7,into:1.1});
   },
   async mother(C){
    const f=C.foal,M=C.mother;C.cam.to(view(()=>from({...P.top,y:C.ground(P.top.x,P.top.z)},P.top.heading,-.6,1.2,1.5),()=>{const p=from(P.top,P.top.heading,3,0);return {x:p.x,y:C.ground(p.x,p.z)+.1,z:p.z};},44),.1);C.say(W.hill.here);await C.wait(3.4);C.cam.to(view(()=>from({...P.top,y:C.ground(P.top.x,P.top.z)},P.top.heading,-1.7,.8,1.55),()=>({x:M.pos.x,y:M.pos.y+1.35,z:M.pos.z}),34),2.6);f.look(M.pos,1);await C.wait(2.6);M.act('call');await C.wait(2.4);f.act('call');await C.wait(2.4);C.hush();
    // you know how this goes: stand still, breathe, open your hand
    C.hands.listen(true);C.ui.ask('nothing','still');let calm=0,p=from(P.top,P.top.heading,4.6,.1);M.walk({x:p.x,z:p.z,speed:1});await C.until(dt=>{calm=C.hands.moving||C.hands.hold?0:calm+dt;if(!calm)M.stop();else if(!M.arrived||calm<.2)M.walk({x:p.x,z:p.z,speed:1});return calm>4&&M.arrived;},24);C.ui.ask(null);C.hands.listen(false);
    C.cam.to(pair(C,meAt(C),()=>({x:M.pos.x,y:M.pos.y,z:M.pos.z}),{back:3.7,up:1.25,look:1.1,side:1,fov:42}),2);await C.breathe({with:M,need:1.6,max:30});p=from(P.top,P.top.heading,1.95,.05);M.walk({x:p.x,z:p.z,heading:P.top.heading+PI,speed:.9});await C.until(()=>M.arrived,9);C.say(W.hill.hand);await C.tap('hand');C.hush();C.hands.want('reach');await C.wait(.8);M.act('sniffHand',{at:C.hands.palm.position,live:true});C.sound.breathOut();f.act('nuzzle',{at:C.head()});await C.wait(4);C.hands.want('reach',0);
    C.cam.to(view(()=>from({...P.top,y:C.ground(P.top.x,P.top.z)},P.top.heading,.9,-2.1,1.6),()=>{const h=headOf(C,M),q=C.head();return {x:(h.x+q.x)/2,y:(h.y+q.y)/2-.05,z:(h.z+q.z)/2};},36),1.8);M.act('restHead',{at:C.head()}).catch?.(()=>{});C.hands.want('handUp',.8);await C.wait(5);C.hands.want('handUp',0);M.release();await C.wait(1);
   },
   async chalk(C){
    const f=C.foal,M=C.mother,e=SCENES_B.hill.eye(),t=C.props.turf(e.x,e.z),h=P.top.heading;t.userData.clear(0);const a=from(e,h,1.5,.75),b=from(e,h,.2,-1.75);M.walk({x:a.x,z:a.z,heading:h+PI+.35,speed:.8});f.walk({x:b.x,z:b.z,heading:h-PI/2,speed:.8});await C.wait(2.4);C.cam.to(view(()=>from({...e,y:C.ground(e.x,e.z)},h,-1.9,2.5,1.75),()=>({x:e.x,y:C.ground(e.x,e.z)+.45,z:e.z}),46),2);await C.until(()=>M.arrived&&f.arrived,6);
    M.act('scrape');C.sound.grass(.08);await C.wait(1.3);f.act('scrape');C.say(W.hill.scrape);await C.wait(1.2);C.hands.set({kneel:1});let n=0,k=2.4;
    await C.strokes('scrape',{need:8,mode:'strokes',max:60,each:(p,dt,o)=>{n+=Math.abs(o.x);k-=dt;t.userData.clear(p);C.hands.want('reach',.5+.5*Math.abs(Math.sin(C.t*5)));if(n>.9){n=0;C.sound.grass(.09);C.props.puff('grit',{x:e.x,y:C.ground(e.x,e.z)+.08,z:e.z},{n:10,v:[0,1,0],spread:.9,r:.3});}if(k<0){k=2.9;M.act('scrape');C.wait(.8).then(()=>f.act('scrape')).catch(()=>{});C.props.puff('grit',{x:e.x,y:C.ground(e.x,e.z)+.08,z:e.z},{n:8,v:[0,1,0],spread:.8,r:.4});}}});t.userData.clear(1);C.hands.want('reach',0);
    C.cam.to(view(()=>from({...e,y:C.ground(e.x,e.z)},h,-.7,.5,1.7),()=>({x:e.x,y:C.ground(e.x,e.z),z:e.z}),48),1.8);C.say(W.hill.them);await C.wait(4.2);
   },
   async wait(C){
    const f=C.foal,M=C.mother,h=P.top.heading;C.hands.set({sit:1});const b=from(P.top,h,-.2,-1.5);f.walk({x:b.x,z:b.z,heading:h,speed:.9});await C.wait(2);f.act('lie',{side:-1}).catch?.(()=>{});const a=from(P.top,h,-.7,1.7);M.walk({x:a.x,z:a.z,heading:h,speed:.8});C.cam.to(view(()=>from({...P.top,y:C.ground(P.top.x,P.top.z)},h,-4.6,.3,1.75),()=>from({...P.top,y:C.ground(P.top.x,P.top.z)},h,5,0,1.0),50),2.6);C.say(W.hill.always);await C.wait(4.4);C.say(W.hill.wait);await C.tap('stay');C.hush();await C.morning(LIGHT.dawn-.012,8);await C.wait(2.2);
   }
  }},
 // ---------------------------------------------------------------- 11
 edge:{near:12,range:150,at:()=>P.top,mounted:s=>s!=='look',
  async enter(C,step){
   const i=['look','gallop','edge','tilt','letgo','feather'].indexOf(step),S=SCENES_B.edge;C.sky.hold(LIGHT.dawn-.008+(i>2?.012:0),.2);
   await C.dark(async()=>{
    if(i>0){C.api.setRun({riding:true});if(C.G.onFoot?.on)C.G.onFoot.mount({here:true});}
    if(i<5){const f=await bring(C,3,{...from(P.edge,CREST,i<1?-5.4:-3,-1.7),heading:CREST});f.mood({fear:i<1?.25:0,joy:.4});}else C.foal.show(false);
    if(i<3){const M=C.mother,q=from(P.edge,CREST,-1.8,3.4);await C.ready(M);C.put(M,q.x,q.z,CREST);M.show(true);}
    if(i<1){const p=from(P.edge,CREST,-5.2,0);C.me.place(p.x,p.z,CREST);C.cam.to(S.lip(C),0);}
    else if(i<2)S.start(C);else{const p=from(P.edge,CREST,-2.6,0);C.me.place(p.x,p.z,CREST);C.cam.to(S.sky(C),0);if(i===3){C.put(C.foal,-34,184,CREST+PI);C.foal.fly([{x:-34,y:S.high(C)+3,z:186},{x:-50,y:S.high(C)+7,z:192}],{speed:8}).catch?.(()=>{});}if(i===4)S.round(C);}
   });
  },
  high:C=>C.ground(P.edge.x,P.edge.z),
  lip:C=>view(()=>from({...P.edge,y:SCENES_B.edge.high(C)},CREST,-8.4,1.9,2.0),()=>from({...P.edge,y:SCENES_B.edge.high(C)},CREST,4,-.8,.7),50),
  /* Behind you, looking after her; it turns with her, but never so far that you are out of the picture yourself. */
  sky:C=>{const eye=()=>from(me3(C),CREST,-5.6,1.7,2.0);return view(eye,()=>{const e=eye(),h=C.head(),f=C.foal.pos,a=Math.atan2(h.x-e.x,h.z-e.z),b=Math.atan2(f.x-e.x,f.z-e.z),up=(p,y)=>Math.atan2(y-e.y,Math.hypot(p.x-e.x,p.z-e.z)),yaw=a+C.clamp(C.wrap(b-a)*.5,-.5,.5),q=up(h,h.y),pitch=q+C.clamp((up(f,f.y+.6)-q)*.5,-.22,.3);return {x:e.x+Math.sin(yaw)*12,y:e.y+Math.tan(pitch)*12,z:e.z+Math.cos(yaw)*12};},()=>56);},
  round(C){const y=SCENES_B.edge.high(C);C.herd.show(true);C.herd.circle({x:-26,z:186,r:36,y:y+25,seconds:400,from:2.4}).catch?.(()=>{});},
  /* All three at the far end of the ridge, looking into the light. */
  start(C){const c=P.crest;C.me.place(c.x,c.z,CREST);const a=from(c,CREST,-.6,-2.5),b=from(c,CREST,13,4.0),f=C.foal,M=C.mother;C.put(f,a.x,a.z,CREST);f.cancel();f.look(C.head(),.7);C.put(M,b.x,b.z,CREST);M.show(true);M.cancel();C.cam.to(run(C,()=>({...me3(C),h:CREST}),{back:6.0,side:2.7,up:1.9,look:1.55,ahead:4,fov:52}),0);},
  steps:{
   async look(C){
    const f=C.foal,M=C.mother,a=from(P.edge,CREST,-.9,-.9);await C.wait(1);f.walk({x:a.x,z:a.z,heading:CREST,speed:.9});await C.walk(...Object.values(from(P.edge,CREST,-1.9,.35)).filter((_,i)=>i!==1),{speed:1,max:7});C.me.face(CREST);await C.until(()=>f.arrived,6);f.look({x:P.edge.x+9,y:SCENES_B.edge.high(C)-8,z:P.edge.z+3},1);f.mood({fear:.6});C.cam.to(view(()=>from({...P.edge,y:SCENES_B.edge.high(C)},CREST,1.2,-3.6,1.5),()=>({x:(C.me.x+f.pos.x)/2,y:f.pos.y+1.15,z:(C.me.z+f.pos.z)/2}),50),2);await C.wait(3);f.act('stamp');await C.wait(1.8);const b=from(P.edge,CREST,-3.9,1.9);f.walk({x:b.x,z:b.z,heading:toward(b,M.pos),speed:1.4});M.look(f.pos,.9);C.cam.to(view(()=>from({...P.edge,y:SCENES_B.edge.high(C)},CREST,.4,-4.6,1.65),()=>from({...P.edge,y:SCENES_B.edge.high(C)},CREST,-2.0,2.0,1.0),46),2.6);C.say(W.edge.look);await C.wait(3.4);M.act('nuzzle',{at:headOf(C,f)}).catch?.(()=>{});f.mood({fear:.3});C.say(W.edge.whistle);await C.tap('whistle');C.hush();for(const [d,n]of [[0,880],[.28,1180]])C.G.beep?.(n,n*1.25,.24,'sine',.05,d);C.sound.hoof(.12);await C.wait(.8);
    await C.dark(()=>{C.api.setRun({riding:true});C.G.onFoot?.mount?.({here:true});SCENES_B.edge.start(C);},{out:.6,into:.9});C.say(W.edge.up);await C.wait(1.6);
   },
   async gallop(C){
    const f=C.foal,M=C.mother,S=SCENES_B.edge;let tries=C.api.run?.tries||0;for(;;){
     C.say(W.edge.gallop);C.hands.listen(true);C.ui.ask('arms','hold');const d=C.drive({...P.edge,speed:0,k:5});f.look(null);f.mood({fear:.1,joy:.8});let s=0,off=0,open=0,hoof=0,quick=4.4,mum=false,said=false,ok=false;
     await C.until(()=>C.hands.hold||tries>1,30);if(tries>1)C.sound.call({who:'mother'});C.sound.gust(3,.08);
     await C.until(dt=>{
      const h=C.hands.hold||tries>1;s=onLine(LIP,C.me.x,C.me.z).s;off=h?0:off+dt;open=C.clamp(open+(h?dt*.9:-dt*1.6));C.hands.want('arms',h&&s>9?1:0);C.hands.tiltTo(0);
      const n=along(LIP,Math.min(LONG,s+9));d.x=n.x;d.z=n.z;quick=Math.min(10.6,quick+dt*(h?2.6:0));d.speed=off>.7&&s<LONG-16?3.2:quick;if(s>9&&!said){said=true;C.say(W.edge.arms,3);}
      const q=from(C.me,CREST,C.me.speed*.42+.4,-2.35);f.walk({x:q.x,z:q.z,speed:C.clamp(C.me.speed+(E(q,f.pos)-.6)*1.3,2,11)});f.wings({open:C.clamp((s-12)/14)*open});f.look({...from({...P.edge,y:S.high(C)},CREST,30,0,2)},.8);
      const m=from(P.crest,CREST,Math.min(LONG+1,s+14+s*.12),4.2);if(!mum){const ms=onLine(LIP,M.pos.x,M.pos.z).s;/* She gallops ahead of you; before you catch up with her she takes to the air. */if(ms-s>10.5&&s<LONG*.4)M.walk({x:m.x,z:m.z,speed:11});else{mum=true;const y=S.high(C);M.fly([{x:M.pos.x,y:M.pos.y,z:M.pos.z},{...from(P.crest,CREST,Math.min(LONG*.7,ms+11),3.9),y:C.ground(M.pos.x,M.pos.z)+1.7},{...from(P.crest,CREST,LONG*.92,3.2),y:y+3.4},{...from(P.edge,CREST,8,0),y:y+6},{...from(P.edge,CREST,30,-8),y:y+13},{...from(P.edge,CREST,48,-30),y:y+20}],{speed:14}).catch?.(()=>{});C.sound.wings(.22);}}
      if((hoof-=dt)<0&&C.me.speed>4){hoof=.105;C.sound.hoof(.05);C.props.puff('grit',{x:f.pos.x,y:f.pos.y+.05,z:f.pos.z},{n:2,v:[-Math.sin(CREST)*1.4,1,-Math.cos(CREST)*1.4],spread:.7,r:.2});}
      if(off>2.6&&s<LONG-16)return true;ok=s>=LONG-13;return ok;},40);
     C.ui.ask(null);if(ok){C.api.setRun({brave:true});return;}
     // Lowered arms, a slower horse: back together, and once more.
     tries++;C.api.setRun({tries});d.speed=0;C.hands.want('arms',0);f.wings(null);f.stop();C.say(W.edge.more);await C.wait(1.6);C.drive(null);await C.dark(()=>S.start(C));
    }
   },
   async edge(C){
    const f=C.foal,M=C.mother,S=SCENES_B.edge,y=S.high(C);
    if(!C.run().brave){C.put(f,...Object.values(from(P.edge,CREST,-14,-2.35)).filter((_,i)=>i!==1),CREST);const p=from(P.edge,CREST,-14,0);C.me.place(p.x,p.z,CREST);C.cam.to(run(C,()=>({...me3(C),h:CREST}),{back:6,side:2.7,up:1.9,look:1.55,ahead:4,fov:52}),0);C.G.horse.player.speed=9;}
    C.hush();C.hands.want('arms');f.wings({open:1});const d=C.drive({...from(P.edge,CREST,20,0),speed:10.6,k:5});f.walk({...from(P.edge,CREST,6,-2.3),speed:11});let gone=false,p=null;
    // the lip. Your horse stops, by itself. She does not.
    await C.until(dt=>{const s=onLine(LIP,C.me.x,C.me.z).s,left=LONG-2.4-s;if(left<7)d.speed=0;const v=Math.sqrt(Math.max(0,2*8.4*left));if(C.G.horse.player.speed>v)C.G.horse.player.speed=v;const a=(f.pos.x-P.edge.x)*Math.sin(CREST)+(f.pos.z-P.edge.z)*Math.cos(CREST);
     if(!gone&&(a>-1.4)){gone=true;const q=k=>from(P.edge,CREST,k,-2.1),lo=(k,up)=>({x:q(k).x,z:q(k).z,y:Math.max(up,C.ground(q(k).x,q(k).z)+1.1)});p=f.fly([{x:f.pos.x,y:f.pos.y,z:f.pos.z},lo(3,y+.5),lo(8,y-2.6),lo(13,y-6.6),lo(18,y-12)],{speed:10,beat:0});C.sound.feathers(1.2,.12);}
     return gone&&left<.4&&C.me.speed<.4;},8);C.drive(null);
    // Everything is silent. The horse's ears. The empty edge.
    C.api.setRun({blank:true});C.sound.hush(30);C.cam.to(view(()=>from(me3(C),CREST,.34,0,2.52),()=>from({...P.edge,y},CREST,9,-.5,1.7),58,.006),.5);await C.until(()=>f.pos.y<y-5||!f.flying,3);f.show(false);C.hands.want('arms',0);M.show(false);await C.wait(2.3);
    // one. two.
    const w=from(P.edge,CREST,17,-1);C.put(f,w.x,w.z,CREST+PI);f.show(true);const u=(k,side,up)=>({...from(P.edge,CREST,k,side),y:up});p=f.fly([{x:f.pos.x,y:f.pos.y,z:f.pos.z},u(10,-.7,y-3.2),u(5,-.5,y+1.6),u(.4,-.3,y+4.4),u(-6,.2,y+7.2),u(-16,2,y+9.6),u(-24,12,y+11),u(-14,22,y+11.5),u(6,20,y+11),u(16,6,y+10)],{speed:10.5});
    await C.until(()=>f.pos.y>y-1.2,5);C.sound.hush(0);C.sound.wings(.3);C.sound.gust(2.6,.2);C.props.puff('seed',{...from(P.edge,CREST,.5,0),y:y+.3},{n:70,v:[-Math.sin(CREST)*4,1.2,-Math.cos(CREST)*4],spread:3,r:1.7,size:1.4});await C.until(()=>f.pos.y>y+3.6,3);C.sound.wings(.32);f.act('call').catch?.(()=>{});C.sound.call({who:'foal'});C.cam.to(S.sky(C),1.3);S.round(C);await C.wait(1.4);C.sound.call({who:'herd',far:1});await C.wait(.7);C.sound.call({who:'mother',far:1});await C.wait(3.4);C.api.setRun({blank:false});
   },
   async tilt(C){
    const f=C.foal,S=SCENES_B.edge,y=S.high(C),mid=from(P.edge,CREST,17,-1);if(!C.herd.flying)S.round(C);C.cam.to(S.sky(C),1);C.say(W.edge.tilt,6);C.hands.listen(true);C.ui.ask('arms','tilt');let t=0,rest=0,flown=0,beat=0;
    await C.until(dt=>{t+=dt;const h=C.hands.hold,x=h?C.hands.turn:0;C.hands.want('arms',h?1:0);C.hands.tiltTo(x);if(h){flown+=dt;rest=0;}else rest+=dt;const d=E(f.pos,mid),home=Math.atan2(mid.x-f.pos.x,mid.z-f.pos.z),out=C.clamp((d-7)/8),turn=C.clamp(C.wrap(home-f.heading)*1.3,-1,1)*out;f.steerFlight({turn:C.clamp(-C.hands.tilt*(1-out*.75)+turn+(h?0:.16),-1,1),lift:C.clamp((y+8.5-f.pos.y)*.3,-.6,.8)});if((beat-=dt)<0){beat=1.5;C.sound.wings(.05);}
     return flown>11&&rest>1.6||flown>30||t>75;});
    C.ui.ask(null);C.hands.listen(false);C.hands.want('arms',0);C.hands.tiltTo(0);C.hush();
    const q=from(me3(C),CREST,-.2,-2.9),a=C.wrap(f.heading),ax=f.pos.x,az=f.pos.z,far=E(f.pos,q);const g=C.ground(q.x,q.z);await C.join(f.fly([{x:ax,y:f.pos.y,z:az},{x:ax+Math.sin(a)*7,y:f.pos.y-.4,z:az+Math.cos(a)*7},...(far>16?[{...from(q,CREST,-15,-4),y:g+5.2}]:[{...from(q,CREST,-20,-9),y:g+6.6},{...from(q,CREST,-13,-2.5),y:g+4}]),{...from(q,CREST,-6,0),y:g+1.5},{x:q.x,y:g,z:q.z,end:'land'}],{speed:8.2}),22);
    if(E(f.pos,q)>4)f.walk({x:q.x,z:q.z,heading:CREST,speed:4});f.look(C.head(),1);f.mood({joy:1});C.cam.to(pair(C,meAt(C),herAt(C),{back:5,up:1.8,look:1.25,side:-1,fov:46}),1.8);await C.wait(1);f.act('stamp');await C.wait(1.8);f.act('shake');await C.wait(2.2);
   },
   async letgo(C){
    const f=C.foal,H=C.herd,S=SCENES_B.edge,y=S.high(C);if(!H.flying)S.round(C);const q=from(me3(C),CREST,.5,-2.0);f.walk({x:q.x,z:q.z,heading:CREST,speed:1.2});C.cam.to(view(()=>from(me3(C),CREST,-4.6,1.0,1.9),()=>{const l=H.lead,h=headOf(C,f);return {x:C.mix(h.x,l.x,.3),y:C.mix(h.y,l.y,.34),z:C.mix(h.z,l.z,.3)};},54),2);await C.wait(1.4);f.look(H.lead,1);C.sound.call({who:'mother',far:1});await C.wait(2.4);f.look(C.head(),1);await C.wait(2);f.look(H.lead,1);await C.wait(1.8);f.look(C.head(),1);C.say(W.edge.wait);await C.wait(3.4);C.say(W.edge.go);
    C.cam.to(pair(C,meAt(C),herAt(C),{back:4.2,up:1.9,look:1.45,side:-1,fov:42}),1.8);await C.tap('go');C.hush();C.hands.want('reach',.9);f.act('nuzzle',{at:C.head()});await C.wait(3);C.hands.want('reach',0);C.hands.want('up');await C.wait(1.2);
    // seven and one
    const l={...H.lead};H.pass({from:l,via:[{x:l.x+Math.sin(l.heading)*30,y:l.y+2,z:l.z+Math.cos(l.heading)*30},{x:40,y:y+34,z:190}],to:{x:330,y:y+74,z:150},seconds:42}).catch?.(()=>{});f.look(null);f.wings({open:1});f.walk({...from(P.edge,CREST,3,-1.6),speed:9});C.cam.to(view(()=>from(me3(C),CREST,-5.2,1.5,2.1),()=>({x:f.pos.x,y:C.clamp(f.pos.y+.8,y-1,y+60),z:f.pos.z}),()=>C.clamp(56-E(f.pos,C.me)*.16,30,56)),1.4);
    await C.until(()=>((f.pos.x-P.edge.x)*Math.sin(CREST)+(f.pos.z-P.edge.z)*Math.cos(CREST))>-1.2,3);C.sound.wings(.2);const u=(k,s,up)=>({...from(P.edge,CREST,k,s),y:y+up});f.fly([{x:f.pos.x,y:f.pos.y,z:f.pos.z},u(5,-1.4,.9),u(14,-1,3.4),u(26,0,8),u(44,1,14),u(70,0,21),u(110,-6,29),u(180,-24,42)],{speed:11}).catch?.(()=>{});
    await C.wait(2.8);C.hands.want('up',0);f.look(C.head(),1);C.sound.call({who:'foal',far:1});C.say(W.edge.back);await C.wait(2.6);f.look(null);await C.wait(7);C.hush();await C.wait(3);
   },
   async feather(C){
    const f=C.foal;f.show(false);const o=C.props.feather('long'),hand=()=>C.G.horse.player.rider?.rig?.bones?.hand_r,t0=from(me3(C),CREST,3.4,.2);C.cam.to(view(()=>from(me3(C),CREST,2.7,-1.5,2.0),()=>({x:C.mix(o.position.x,C.me.x,.55),y:C.mix(o.position.y,C.me.y+2.1,.45),z:C.mix(o.position.z,C.me.z,.55)}),44),1.8);
    const to=from(me3(C),CREST,.62,.24);await C.tween(8,(k,t)=>{const s=Math.sin(t*15)*(1-t);o.position.set(C.mix(t0.x,to.x,t)+s*.9*Math.cos(CREST),C.me.y+C.mix(7.2,1.72,t),C.mix(t0.z,to.z,t)-s*.9*Math.sin(CREST));o.rotation.set(.5+s*.5,t*6,s*1.1);if(t>.75)C.hands.want('reach',1);});C.sound.down();if(hand())C.props.carry(o,hand(),C.V(0,.03,0),'face');C.cam.to(view(()=>from(me3(C),CREST,1.7,-1.1,2.15),()=>({x:o.position.x,y:o.position.y+.05,z:o.position.z}),32),1.8);await C.wait(4.6);
   }
  },leave(C){C.api.setRun({blank:false});C.sound.hush(0);C.herd.show(false);}},
 // ---------------------------------------------------------------- 12
 back:{near:9,range:80,at:s=>['water','turn','coat','name'].includes(s)?P.drink:P.door,mounted:s=>s==='home',
  async enter(C,step){
   const S=SCENES_B.back,i=['hang','dawns','water','turn','coat','name','notch4','ride','home'].indexOf(step);C.sky.hold(i<1?LIGHT.gold:LIGHT.morning-(i<4?.02:0),.2);
   await C.dark(async()=>{
    if(i<2){C.foal.show(false);C.stall(true);C.me.place(P.post.x,P.post.z,P.post.heading);if(i>0)C.props.postFeather(true);C.cam.to(S.quiet(C),0);return;}
    if(i<6){await S.shore(C,i);return;}
    if(i<8){C.stall(true);await S.stand(C);if(i>6)S.shoulder(C);else{C.props.bale('step',P.post.x,P.post.z,.42,P.post.heading);notchView(C,1.68);}return;}
    C.cam.drop();
   });
  },
  quiet:C=>view(()=>({...inStall(1.3,5.4),y:1.5}),()=>({...inStall(-.2,1.2),y:1.15}),44),
  /* By the water: you kneel, she stands behind you, taller than you. */
  async shore(C,i){
   const h=P.drink.heading,q=from(P.drink,h,-1.15,.62),f=await bring(C,4,{x:q.x,z:q.z,heading:h+.12});f.mood({fear:0,joy:.3,tired:0});if(i<=2){f.show(false);const p=from(P.drink,h,-3.4,.3);C.me.place(p.x,p.z,h);C.cam.to(SCENES_B.back.water(C),0);return;}
   C.me.place(P.drink.x,P.drink.z,h);if(i===3){C.hands.set({kneel:1},true);C.cam.to(SCENES_B.back.folded(C),0);return;}
   const g=from(P.drink,h,-1.7,.1);C.put(f,g.x,g.z,h+PI/2+.25);const s=from(P.drink,h,-.35,0);C.me.place(s.x,s.z,h+PI);f.look(C.head(),.7);if(i>4)f.coatReveal(C.tale.coat||'moon',1);else f.coatReveal('moon',0);C.cam.to(SCENES_B.back.beside(C),0);
  },
  /* From over the lake, down on the smooth water: first only what is in it. */
  water:C=>{const h=P.drink.heading,y=C.floor(...Object.values(from(P.drink,h,2.2,0)).filter((_,i)=>i!==1));return view(()=>from({...P.drink,y},h,4.1,-.55,1.30),()=>from({...P.drink,y},h,1.15,0,-.18),40,.006);},
  folded:C=>{const h=P.drink.heading;return view(()=>from({...P.drink,y:C.ground(P.drink.x,P.drink.z)},h,3.0,-1.5,1.25),()=>from({...P.drink,y:C.ground(P.drink.x,P.drink.z)},h,-.35,.2,1.05),44,.008);},
  beside:C=>{const h=P.drink.heading;return view(()=>from({...P.drink,y:C.ground(P.drink.x,P.drink.z)},h,-.35,-3.7,1.55),()=>from({...P.drink,y:C.ground(P.drink.x,P.drink.z)},h,-1.15,.05,1.2),46,.01);},
  async stand(C){const f=await bring(C,4,{...inStall(1.45,2.55),heading:P.stand.heading+1.1});f.coatReveal(C.tale.coat||'moon',1);f.mood({fear:0,joy:.4});C.me.place(P.post.x,P.post.z,P.post.heading);f.look(C.head(),1);},
  shoulder(C){const f=C.foal,p=inStall(1.6,6.4),m=from({x:p.x,z:p.z},TURN+.25,.1,1.45);C.put(f,p.x,p.z,TURN+.25);C.me.place(m.x,m.z,Math.atan2(p.x-m.x,p.z-m.z));C.cam.to(pair(C,meAt(C),herAt(C),{back:4.6,up:1.4,look:1.0,side:1,fov:46}),0);},
  steps:{
   async hang(C){
    const o=C.props.feather('long'),hand=C.G.horse.player.rider?.rig?.bones?.hand_r;if(hand)C.props.carry(o,hand,C.V(0,.03,0),'face');else o.visible=false;C.say(W.back.quiet);await C.wait(3);C.hands.want('handUp');C.cam.to(view(()=>({...inStall(1.15,3.5),y:1.95}),()=>({x:C.props.post().x,y:1.66,z:C.props.post().z}),44),1.6);await C.tap('hang');C.hush();C.hands.want('up',.8);await C.wait(.7);C.props.drop(o);o.visible=false;C.props.postFeather(true);C.sound.knock();C.hands.want('up',0);C.hands.want('handUp',0);await C.wait(2.8);
   },
   async dawns(C){
    await C.tap('stay');C.api.setRun({wide:true});const places=[{x:P.far.x,z:P.far.z,h:P.far.heading},{x:P.riseTop.x,z:P.riseTop.z,h:1.35},{x:P.run.x-1,z:P.run.z,h:1.3},{x:P.edge.x-3,z:P.edge.z-.6,h:CREST}];C.stall(false);
    for(let i=0;i<5;i++){const p=places[i%4===0?0:i],y=C.ground(p.x,p.z);
     await C.dark(()=>{C.sky.hold(.132,.01);C.hands.set({},true);C.me.place(p.x,p.z,p.h);C.cam.to(view(()=>from({x:p.x,y,z:p.z},p.h,-4.4,1.3,1.15),()=>from({x:p.x,y,z:p.z},p.h,9,-1.2,4.6),54),0);if(i<4){C.herd.show(true);const a=from(p,p.h,120,-50),b=from(p,p.h,46,-4),c=from(p,p.h,60,80);C.herd.pass({from:{...a,y:y+46},via:[{...b,y:y+30}],to:{...c,y:y+44},seconds:19}).catch?.(()=>{});}else C.herd.show(false);},{out:.5,into:.7});
     C.sky.run(LIGHT.dawn+.012,5);C.hands.want('arms');await C.wait(1.6);if(i<4)C.sound.call({who:'herd',far:1});if(i===3)C.say(W.back.fourth);if(i===4)C.say(W.back.empty);await C.wait(i===4?4.4:3.4);if(i===4)C.hands.want('arms',0);}
    await C.wait(1);
   },
   async water(C){
    const f=C.foal,S=SCENES_B.back,h=P.drink.heading,D=P.drink;await C.dark(()=>S.shore(C,2));C.sky.hold(LIGHT.morning-.02,.2);const w=from(D,h,2.0,0),y=C.floor(w.x,w.z);const M=await S.mirror(C,w,y,h);C.say(W.back.still);await C.walk(D.x,D.z,{speed:.9,max:9});C.me.face(h);await C.tap('drink');C.hush();C.hands.set({drink:1});await C.wait(1.8);C.sound.drop();C.sound.drop(.35,900);M?.stir(1);for(let k=0;k<3;k++)C.wait(k*.4).then(()=>C.props.ring(...Object.values(from(D,h,1.3,0)).filter((_,i)=>i!==1),.7+k*.35)).catch(()=>{});await C.wait(3.4);C.hands.set({kneel:1});
    // The water grows smooth. Behind you stands somebody very tall.
    await C.wait(2.4);const a=from(D,h,-4.6,.9),b=from(D,h,-1.15,.62);C.put(f,a.x,a.z,h);f.show(true);M?.of(f.root);f.walk({x:b.x,z:b.z,heading:h+.12,speed:.85});await C.until(()=>f.arrived,9);f.look(C.head(),.6);await C.wait(3.4);
   },
   async turn(C){
    const f=C.foal,S=SCENES_B.back,h=P.drink.heading,D=P.drink;C.hands.set({kneel:1});f.cover({x:C.me.x,z:C.me.z});C.sound.feathers(2.4,.09);C.cam.to(S.folded(C),3.2);await C.wait(4.6);await C.tap('turn');f.cover(null);C.hands.set({});C.me.face(f.pos.x,f.pos.z);C.cam.to(view(()=>from({...D,y:C.ground(D.x,D.z)},h,.6,-3.1,1.5),()=>{const q=headOf(C,f),m=C.head();return {x:(q.x+m.x)/2,y:(q.y+m.y)/2-.2,z:(q.z+m.z)/2};},42),2);await C.wait(1.8);await C.tap('hand');C.hands.want('reach');await C.wait(.8);f.act('sniffHand',{at:C.hands.palm.position,live:true});C.sound.breathOut();await C.wait(2.6);C.say(W.back.nobody);await C.wait(4);C.hands.want('reach',0);f.act('restHead',{at:C.head()}).catch?.(()=>{});await C.wait(2.4);
    // the two old men, and the herd low over the lake
    const r=from(D,h,-7,-1.6),w=from(D,h,-9.2,1.7);C.person('rook',r.x,r.z,toward(r,{x:32,z:2}));C.person('wren',w.x,w.z,toward(w,{x:32,z:2}));C.herd.show(true);C.herd.pass({from:{x:124,y:44,z:-34},via:[{x:58,y:21,z:-6},{x:32,y:15.5,z:0},{x:4,y:20,z:2}],to:{x:-120,y:50,z:-6},seconds:19}).catch?.(()=>{});await C.wait(1);f.release();const o=from(D,h,-12.6,.1),oy=C.ground(o.x,o.z);C.cam.to(view(()=>({x:o.x,y:oy+1.75,z:o.z}),()=>{const l=C.herd.lead;return {x:C.mix(D.x,l.x,.3),y:C.mix(oy+1.6,l.y,.27),z:C.mix(D.z,l.z,.3)};},56),1.8);await C.wait(3);C.sound.call({who:'mother',far:1});await C.wait(1.4);C.say(W.back.right);await C.wait(4.6);C.hush();
   },
   async coat(C){
    const f=C.foal,S=SCENES_B.back,b=C.props.brush(),hand=C.G.horse.player.rider?.rig?.bones?.hand_r;S.mirrorOff(C);if(E(f.pos,C.me)>2.6||C.hands.weights.kneel>.3)await C.dark(()=>S.shore(C,4));else C.cam.to(S.beside(C),1.8);f.coatReveal('moon',0);if(hand)C.props.carry(b,hand,C.V(0,-.06,.02));else b.visible=false;let n=0;const v=C.V();
    await C.strokes('brush',{need:8,mode:'brush',max:60,each:(p,dt,o)=>{n+=Math.max(0,o.x);C.hands.want('reach',.62+.36*Math.abs(Math.sin(C.t*2.4)));f.coatReveal('moon',p);if(n>.5){n=0;C.sound.down();f.anchors.back.getWorldPosition(v);if(!f.ready)v.set(f.pos.x,f.pos.y+1.3,f.pos.z);C.props.puff('down',v,{n:12,v:[0,.35,0],spread:.6,r:.3});}}});C.hands.want('reach',0);C.props.drop(b);b.visible=false;f.coatReveal('moon',1);f.act('shake');C.props.puff('down',v,{n:50,v:[0,.7,0],spread:1.5,r:.5});await C.wait(1.2);
    // You step aside to see the whole of her, and the picture shows the two of you.
    {const D={...P.drink,y:C.ground(P.drink.x,P.drink.z)},h=D.heading,q=from(D,h,-.7,-2.35);C.cam.to(view(()=>from(D,h,4.0,-.2,1.55),()=>from(D,h,-1.5,-.35,1.2),46),2.4);await C.walk(q.x,q.z,{speed:1.2,max:3.2});C.me.face(f.pos.x,f.pos.z);}C.say(W.back.coat,6);let id='moon';const dot={moon:'#f2f5fb',rain:'#b9bec6',night:'#2a2a3a'};C.ui.choose(COATS.map(k=>({id:k,label:NAMES.coats[k][0],sub:NAMES.coats[k][1],color:dot[k]})),k=>{id=k;f.coatReveal(k,1);},{keep:true,on:'moon'});C.hands.listen(true);C.ui.ask('next','tap');await C.until(()=>C.hands.tap());C.ui.ask(null);C.ui.choose(null);C.hands.listen(false);C.hush();C.flag({coat:id});f.coatReveal(id,1);f.act('nuzzle',{at:C.head()});await C.wait(2);
   },
   async name(C){
    const f=C.foal;C.say(W.back.name);await C.wait(1.2);let name='';for(;;){let done=false;C.lock(true);asking=true;(C.G.ui.nameDialog)({title:W.back.name[1],def:C.tale.name||'Lark',max:14,cancel:false,onDone:n=>{name=n||C.tale.name||'Lark';done=true;asking=false;}});await C.until(()=>done);
     // She comes into the stable here, once and for ever. Written, and read back.
     if(C.adopt({coat:C.tale.coat||'moon',name}))break;C.say(W.back.retry);await C.tap('again');}
    C.say(['',C.tale.name+'.'],3);f.act('call');C.sound.chime();f.mood({joy:1});await C.wait(3);C.hush();
   },
   async notch4(C){
    const S=SCENES_B.back;if(E(C.me,P.post)>1.4)await C.dark(async()=>{C.stall(true);await S.stand(C);C.props.bale('step',P.post.x,P.post.z,.42,P.post.heading);notchView(C,1.68);});const b=C.props.get('step');C.hands.lift(b?.userData.top||.3);const w=inStall(-2.1,2.5);C.person('wren',w.x,w.z,P.post.heading-.7);C.say(W.back.hold);await C.wait(2.4);await cutNotch(C,3,1.68);C.hands.lift(0);if(b)b.visible=false;C.foal.act('nuzzle',{at:C.head()});await C.wait(2);
   },
   async ride(C){
    const f=C.foal,S=SCENES_B.back;if(!f.shown||E(f.pos,C.me)>3)await C.dark(()=>S.shoulder(C));else{await C.dark(()=>S.shoulder(C));}C.say(W.back.lowers);const p=f.act('lowerShoulder',{side:-1,hold:true});p.catch?.(()=>{});await C.wait(1.2);await C.tap('ride');C.hush();
    await C.dark(async()=>{f.release();C.api.setRun({riding:true,flying:true,wide:true});if(!C.mountHer())throw Error('She is not in the stable');f.show(false);atRunway(C);await C.wait(.6);},{into:1});
    for(;;){const how=await S.fly(C);if(how!=='not loaded')break;C.say(W.back.retry);await C.tap('again');}
   },
   async home(C){C.hush();C.ui.flying(false);C.ui.scene(true,true);C.lock(true);C.cam.to(view(()=>from(me3(C),C.me.heading,3.6,-2.6,1.6),()=>from(me3(C),C.me.heading,.2,0,1.55),42),2);await C.wait(1.4);C.say(W.back.last);await C.wait(5.4);C.hush();}
  },
  async mirror(C,w,y,h){S_mirror?.dispose();S_mirror=null;try{const mod=await C.join(import('./foal-tale-mirror.mjs?v=foal-tale-1'),6);if(!mod)return null;S_mirror=mod.createTaleMirror(C.G,{x:w.x,z:w.z,y,heading:h});S_mirror?.of(C.G.onFoot?.walker?.()||C.G.horse.player.mesh);C.api.setRun({each:(dt,t)=>S_mirror?.update(dt,t)});}catch(e){if(e?.left)throw e;console.warn('still water',e);}return S_mirror;},
  mirrorOff(C){C.api.setRun({each:null});S_mirror?.dispose();S_mirror=null;},
  /* Up to the herd. They come to where you are, and make room for one more. */
  fly:C=>lastRide(C),
  leave(C){C.api.secret=null;if(asking){asking=false;const d=globalThis.document?.getElementById?.('dlg');if(d)d.style.display='none';}SCENES_B.back.mirrorOff(C);C.foal.cover(null);C.G.airSchool?.stop?.('tale');}}
};
let S_mirror=null,asking=false;
