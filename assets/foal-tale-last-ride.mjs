/* The last flight of the tale: up to the herd on her own back. Whoever does what the screen says gets there, and so does
 * whoever does nothing but open her arms: she beats her wings by herself until the two of you have flown with the herd.
 * E, the space bar and the big Wings button all lift her; nothing here can be missed, and an early landing only means
 * "once more". */
import {inStall,STALL} from './foal-tale-places.mjs?v=foal-tale-1';
import {WORDS} from './foal-tale-words.mjs?v=foal-tale-1';
import {view,from,run} from './foal-tale-shots.mjs?v=foal-tale-1';
import {wallRoom} from './tale-foal-walls.mjs?v=tale-foal-1';
const W=WORDS.back,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
/* Out on the open grass before the old stall, with nothing over her and the whole sky in front. */
export const RUNWAY=Object.freeze({...inStall(2.2,17),heading:STALL.turn+.25});
/* high and low: between these she holds herself until the herd has made room. meet: seconds in the air before they open.
   with: seconds in the middle of them. tries: how often she is asked again after coming down too soon. */
export const FLIGHT=Object.freeze({high:20,low:16,meet:7,with:18,tries:3});
/* As long as nobody steers she keeps to a wide circle over the meadow; whoever takes the reins may go where she likes. */
const HOME=Object.freeze({x:-8,z:-62,r:62});
/* Where she comes down when nobody steers: the open grass north of the old stall, in a small circle, no roof and no fence. */
export const GREEN=Object.freeze({x:-13,z:-56,r:9});
const her=C=>()=>({x:C.me.x,y:C.me.y,z:C.me.z,h:C.me.heading});
/** She stands ready, with her face to the open sky, and you see the two of you. */
export function atRunway(C){C.me.place(RUNWAY.x,RUNWAY.z,RUNWAY.heading);C.cam.to(before(C),0);}
const before=C=>view(()=>from(her(C)(),C.me.heading,6.6,-3.7,1.45),()=>from(her(C)(),C.me.heading,.1,0,1.8),44);
const beside=C=>run(C,her(C),{back:6.6,side:-3.4,up:2.1,look:2.0,ahead:2.4,fov:54});
/** Up to the herd and down again. Returns how it ended. */
export async function lastRide(C){
 const A=C.G.airSchool;if(!A?.lesson)return 'no air';let end;
 for(let n=1;;n++){end=await once(C,A,n);if(end.met||end.over==='not loaded'||n>=FLIGHT.tries)return end.over;
  // Down too soon: nothing is lost. She gets back on, and up they go.
  C.say(W.more,4);C.ui.scene(true,true);C.lock(true);C.cam.to(before(C),1.6);await C.wait(2.6);if(C.G.horse.player.onFoot)C.mountHer();}
}
async function once(C,A,n){
 const pl=C.G.horse.player,ui=C.ui,btn=()=>!!globalThis.document?.getElementById?.('airWings')?.classList?.contains('on');let over='',met=false;
 ui.scene(true,true);C.lock(n>1);if(!pl.flying)C.cam.to(before(C),n>1?1.6:.01);C.hands.listen(true);if(n<2)C.say(W.arms);ui.ask('arms','hold');let held=0;
 await C.until(dt=>{const h=C.hands.hold;C.hands.want('arms',h?1:0);held=h?held+dt:0;ui.fill(held);return held>1;});ui.ask(null);C.lock(false);ui.flying(true);
 /* First they go round, a little ahead. When she is up with them they open, and the two fly in the middle: the mare
    close by on the left, one on the right, the others ahead in the light. */
 const H=C.herd,L={a:.6,x:pl.pos.x+10,z:pl.pos.z-20,y:38,h:.6+Math.PI/2,k:0,away:0},lead=()=>{const k=C.smooth(L.k),s=Math.sin(L.h),c=Math.cos(L.h),f=8+L.away*5,r=6.5,cx=L.x+Math.sin(L.a)*17,cz=L.z+Math.cos(L.a)*17;return {x:C.mix(cx,pl.pos.x+s*f+c*r,k),y:C.mix(L.y,Math.max(L.y,C.me.y+1)+L.away*1.6,k),z:C.mix(cz,pl.pos.z+c*f-s*r,k),heading:L.h,speed:8};};H.room(0);H.show(true);H.follow(lead);
 const les=A.lesson({kind:'fly',id:'tale-ride',herd:H,quiet:true,help:1,leash:HOME,lifts:[{x:4,z:-52,r:8,h:44,power:5},{x:34,z:4,r:9,h:46,power:5}],onEnd:r=>{over=r?.reason||'landed';}});if(!les){H.show(false);return {over:'not loaded',met};}
 await C.until(()=>over||les.snapshot()?.phase==='ready',12);
 let t=0,up=false,ask=0,near=0,said=0,landing=0,home=0,climbing=true,first=true,hand=9,watched=0,over1=0;
 // Low over a fence she beats her wings once more and comes down behind it.
 const fence=()=>{const w=C.G.world?.walls||[],s=Math.sin(pl.heading),c=Math.cos(pl.heading);for(let d=0;d<=9;d+=3)if(wallRoom(w,pl.pos.x+s*d,pl.pos.z+c*d)<3.2)return true;return false;};
 await C.until(dt=>{
  const a=les.snapshot()||{},alt=a.alt||0,y=C.me.y,F=A.flights,press=F?.press,hold=C.hands.hold,thumb=btn();
  C.hands.want('arms',hold||thumb?1:0);
  if(!up){if(pl.flying)up=true;else{if(a.phase==='ready'&&(ask-=dt)<0){ask=1.2;les.takeOff();}return !!over;}ui.tip('fly');C.cam.to(beside(C),2.4);}
  t+=dt;hand=Math.abs(pl.turnSm||0)>.1?0:hand+dt;if(F?.flight)F.flight.leash=hand>(landing?2:6)?(landing?GREEN:HOME):null;
  // Until the herd has made room she keeps herself up. Only somebody who presses "down" brings her down.
  const down=press?.down||(pl.climbInput||0)<0&&!hold;if(alt>=FLIGHT.high){climbing=false;first=false;}else if(alt<FLIGHT.low)climbing=true;
  if(press)press.beat=home<12&&(thumb||hold)||!landing&&climbing&&!down;
  over1-=dt;if(landing&&home<50&&!press?.down&&!press?.dive&&alt>.7&&alt<4.2&&fence())over1=.5;if(press&&over1>0)press.beat=true;
  C.api.secret=landing?{land:true,home:{x:-52,z:-12}}:{fly:true};
  // The picture is hers for the first beats; then it goes behind her, where flying is easy.
  if(!watched&&t>3.2){watched=1;C.cam.free(2.2);}
  L.a+=dt*8/17;if(alt>13&&t>FLIGHT.meet||t>40)L.k=Math.min(1,L.k+dt/7);H.room(L.k);if(landing)L.away+=dt;
  {const to=L.k>.12?pl.heading:L.a+Math.PI/2;L.h+=wrap(to-L.h)*(1-Math.exp(-dt*1.3));}
  const fx=pl.pos.x+Math.sin(pl.heading)*26,fz=pl.pos.z+Math.cos(pl.heading)*26,k=1-Math.exp(-dt*1.2);L.x=C.mix(L.x,fx,k);L.z=C.mix(L.z,fz,k);const g=C.floor(pl.pos.x,pl.pos.z);L.y=C.mix(L.y,Math.max(g+24,Math.min(g+38,y+3)),1-Math.exp(-dt*.35));
  if(said<1&&t>4){said=1;C.say(W.wind,5);}
  // Once, on the way up, through a thin cloud.
  const mist=first?C.clamp(1-Math.abs(alt-13)/4)*.5:0;ui.veil(mist>.01&&pl.flying?'#f4f6f8':null,mist);
  if(L.k>.5&&alt>9)near+=dt;if(said<2&&(near>.4||t>60)){said=2;C.say(W.room,5);C.sound.call({who:'herd'});C.wait(1.4).then(()=>C.sound.call({who:'foal'})).catch(()=>{});}
  if(!landing&&(near>FLIGHT.with||t>120)){landing=.001;met=true;C.say(W.land,6);ui.tip('glide');}
  // Now she glides down by herself. Whoever only looks on is brought down a little sooner.
  // A child who never lets go may stay up a little longer; then it is time to go home all the same.
  if(landing){landing+=dt;home+=dt;if((hold||thumb)&&home<12)landing=Math.min(landing,5);else if(home>=12)landing=Math.max(landing,11.1);if(landing>11&&over1<=0&&F?.flight&&!F.flight.downOn)F.landNow();}
  return !!over;});
 ui.veil(null,0);ui.flying(false);C.hands.listen(false);C.hands.want('arms',0);C.api.secret=null;if(A.flights?.press)A.flights.press.beat=false;H.show(false);await C.until(()=>!pl.flying,12);C.cam.free(1);
 return {over:over==='tale'?'left':over,met:met||near>FLIGHT.with*.6};
}
