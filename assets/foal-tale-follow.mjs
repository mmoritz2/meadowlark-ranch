/* The little one between the scenes: she lives in the old stall, comes along when she is asked, and when it says she is
 * with you she is within ten steps of you. She goes where you went, so gates are gates and fences are fences. */
import {PLACES,STARTS,inValley,onLine} from './foal-tale-places.mjs?v=foal-tale-1';
import {CARD} from './foal-tale-words.mjs?v=foal-tale-1';
import {wallBetween,wallRoom,wallGap,wallRadius} from './tale-foal-walls.mjs?v=tale-foal-1';
import {chapterOf,bodyAt} from './foal-tale-rules.mjs?v=foal-tale-1';
const WAITS=['She waits for you.','',3];
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
export function createFollower({G,THREE,C,store,ui,sound,props,foal,needFoal,scene,ground,water,player}){
 const W=G.world,crumbs=[];let slowT=0,on=false,inScene=false,leading=false,pace=0,side=1,sideT=0,callT=0,together=0,apart=0,look=0,thing=null,mini=null,light=null,finding=0,settled='',walked=false,mark=null,homeT=0,playT=9,idleAct=0,dark=true,heldX=0,heldZ=0,heldT=0,seekT=0;
 const px=()=>player.pos.x,pz=()=>player.pos.z,gap=(x=px(),z=pz())=>{const f=foal();return f?Math.hypot(f.pos.x-x,f.pos.z-z):1e9;};
 const walls=()=>C.lines(),blocked=(ax,az,bx,bz)=>wallBetween(walls(),ax,az,bx,bz);
 const wet=(x,z)=>(water(x,z)?.depth||0)>.32;
 /** Where the tale says she lives just now. null: nowhere to be seen. */
 function home(){
  const t=store.tale,c=t.ch,s=t.step;if(c<1||c===1&&chapterOf(1).steps.indexOf(s)<4)return null;
  if(c<3||c===3&&s==='heron')return {id:'reeds',...PLACES.reeds,act:'hide'};
  if(c===3)return s==='straw'||s==='notch1'?{id:'stall',...PLACES.home}:{id:'way',...(s==='door'?PLACES.past:t.at||PLACES.heron),heading:0,act:'lie'};
  if(c<9||c===9&&s==='high'||c===10&&s==='follow')return {id:'stall',...PLACES.home};
  if(c===9)return {id:'lost',...PLACES.reeds,act:'hide'};
  if(c===10||c===11&&!['letgo','feather'].includes(s))return {id:'hill',...PLACES.top};
  if(c===11||c===12&&['hang','dawns'].includes(s))return {id:'flown'};
  if(c===12&&['water','turn','coat','name','notch4'].includes(s))return {id:'lake',...PLACES.bench,x:33.4,z:26.4};
  return null;
 }
 function text(){const h=home();if((on||leading)&&gap()<12)return CARD.with;if(!h)return '';return h.id==='lost'?'You know where she is.':CARD[h.id]||'';}
 function settle(){                                       // puts her where she lives, when nobody can see it happen
  const h=home();if(!h||h.id==='flown'){if(foal()?.shown)foal().show(false);settled='';return;}
  const need=needFoal(bodyAt(store.tale.ch,store.tale.step));const nearIt=Math.hypot(px()-h.x,pz()-h.z)<140;
  if(!nearIt&&!on){if(need.shown&&gap()>60)need.show(false);settled='';return;}
  if(on||settled===h.id&&need.shown)return;
  if(need.shown){if(Math.hypot(need.pos.x-h.x,need.pos.z-h.z)<2.5){settled=h.id;return;}need.walk({x:h.x,z:h.z,heading:h.heading,speed:2.6});homeT+=.5;if(homeT>14&&need.place(h.x,h.z,h.heading||0)){settled=h.id;homeT=0;}return;}
  if(C.G.camera&&Math.hypot(C.G.camera.position.x-h.x,C.G.camera.position.z-h.z)<9&&need.ready)return;
  need.place(h.x,h.z,h.heading||0);need.show(true);settled=h.id;homeT=0;if(h.act&&!need.acting)need.act(h.act).catch?.(()=>{});
 }
 function follow(v){
  if(v===on)return;on=!!v;crumbs.length=0;together=0;apart=0;settled='';if(on){const f=needFoal(bodyAt(store.tale.ch,store.tale.step));if(!f.shown)f.show(true);if(f.acting)f.release();}
 }
 function step(dt){                                        // walking with somebody
  const f=foal();if(!f||!f.shown)return;const d=gap(),v=Math.abs(player.speed||0);
  const last=crumbs.at(-1);if(!last||Math.hypot(last.x-px(),last.z-pz())>.8){crumbs.push({x:px(),z:pz()});if(crumbs.length>90)crumbs.shift();}
  together=d<12?together+dt:0;apart=d>12?apart+dt:0;
  if(!inScene&&(player.flying||G.worldPkg?.vehicle?.()||!inValley(px(),pz())||G.course?.get?.()||G.rideDays?.alone)){on=false;settled='';ui.say(CARD.home,'',4);return;}
  if(f.flying||f.acting&&!['lie','peek','look','call','shake','nuzzle'].includes(f.acting)&&v<.3)return;
  // beside her shoulder, on the side away from the eye that watches
  const h=player.heading,cam=G.camera?.position,rx=Math.cos(h),rz=-Math.sin(h),away=cam?((cam.x-px())*rx+(cam.z-pz())*rz)<-.25?1:((cam.x-px())*rx+(cam.z-pz())*rz)>.25?-1:side:side;
  const far=player.onFoot?1.75:2.7,ahead=player.onFoot?-.15:.1,k=clamp(v*.35,0,1.6),r=wallRadius(f.step===4?1.68:f.step===3?1.38:f.step===2?1.12:.96);
  const at=(s,o=ahead+k)=>({x:px()+rx*far*s+Math.sin(h)*o,z:pz()+rz*far*s+Math.cos(h)*o}),open=s=>{for(const o of [ahead+k,ahead]){const p=at(s,o);if(wet(p.x,p.z)||blocked(px(),pz(),p.x,p.z)||wallRoom(walls(),p.x,p.z)<r+.1)return false;}return true;};
  // a fence or water on that side: the other side, and where there is no room at all, behind you
  let free=open(side);if((away!==side||!free)&&open(-side)){sideT+=dt;if(sideT>(free?1.6:.12)){side=-side;sideT=0;free=true;}}else sideT=0;
  let {x:tx,z:tz}=at(side);
  if(!free){tx=px()-Math.sin(h)*1.7;tz=pz()-Math.cos(h)*1.7;}
  let want=clamp(v+(Math.hypot(tx-f.pos.x,tz-f.pos.z)-.4)*1.1,.7,11);
  let pass=false;if(blocked(f.pos.x,f.pos.z,tx,tz)||d>7&&crumbs.length>3){pass=true;let i=crumbs.length-1;for(;i>=0;i--){const c=crumbs[i];if(wallGap(walls(),f.pos.x,f.pos.z,c.x,c.z)>.32&&!wet(c.x,c.z)&&Math.hypot(c.x-f.pos.x,c.z-f.pos.z)<16)break;}if(i>=0){tx=crumbs[i].x;tz=crumbs[i].z;while(crumbs.length&&i-->0)crumbs.shift();want=clamp(v+d*.5,1.2,11);}}
  /* Held by something she sees no way round: she looks for the way to you, and when there is none she is beside you as soon as nobody looks. */
  if(Math.hypot(tx-f.pos.x,tz-f.pos.z)<1.2||f.acting||Math.hypot(f.pos.x-heldX,f.pos.z-heldZ)>.5){heldX=f.pos.x;heldZ=f.pos.z;heldT=0;}else if((heldT+=dt)>1.6)seekT=5;
  if(seekT>0){seekT-=dt;const q=C.herWay.corner(f.pos,{x:px(),z:pz()},dt,1,true);if(q&&!q.none){tx=q.x;tz=q.z;pass=true;}if(heldT>4){const p=C.herWay.beside({x:px(),z:pz()},h);if(p&&f.place(p.x,p.z,h))heldT=seekT=0;}}
  const need=Math.hypot(tx-f.pos.x,tz-f.pos.z);
  if(v<.25&&d<3.4&&d>.9){if(look<=0&&f.arrived){look=2+((crumbs.length*7)%5);}if(f.speed>.1)f.stop();}else if(need>.45)f.walk({x:tx,z:tz,speed:want,flow:v<.3?0:pass?want:v,heading:v<.3?Math.atan2(px()-f.pos.x,pz()-f.pos.z):null});
  look-=dt;f.look(C.head(),v<.4?.8:.25);
  // too far behind and out of sight: she is quicker than anybody thinks
  if(d>16&&crumbs.length>8){for(let i=crumbs.length-9;i>=0&&i<crumbs.length-6;i++){const c=crumbs[i];if(!wet(c.x,c.z)&&f.place(c.x,c.z,Math.atan2(px()-c.x,pz()-c.z)))break;}}
  if(d>25){callT-=dt;if(callT<=0){callT=7;f.act('call').catch?.(()=>{});}}
  if(d>60&&!inScene){on=false;settled='';}
  if(inScene&&d>9&&v>2.2&&slowT<=0){slowT=9;ui.say(...WAITS);}slowT-=dt;
  // now and then something small that has nothing to do with anybody
  if(v<.2&&d<4){playT-=dt;if(playT<0){playT=11+((++idleAct*5)%9);const c=store.tale.ch,l=c<4?['peek','shake']:c<7?['shake','flutter','sneeze','stamp']:['shake','flutter','callNoSound'];const n=l[idleAct%l.length];if(!f.acting)f.act(n==='callNoSound'&&c>8?'call':n).catch?.(()=>{});}}else playT=Math.max(playT,5);
 }
 /* E beside her: come along, or a hand on her neck. */
 function door(){
  const f=foal(),t=store.tale,ok=f&&f.shown&&!inScene&&t.ch>=4&&t.ch<12&&home()?.id==='stall';
  if(ok&&!thing){thing={kind:'tale-foal',id:'tale-foal',g:null,x:f.pos.x,z:f.pos.z,reach:2.8,label:()=>(on?'Stroke her':'🪶 '+CARD.come)+' (E)',use:()=>{if(!on){follow(true);f.act('nuzzle',{at:C.head()}).catch?.(()=>{});}else{f.act(idleAct++%2?'shake':'nuzzle',{at:C.head()}).catch?.(()=>{});sound.breathOut();}}};W.addThing?W.addThing(thing):W.things.push(thing);}
  if(!ok&&thing){const i=W.things.indexOf(thing);if(i>=0)W.things.splice(i,1);thing=null;}
  if(thing){thing.x=f.pos.x;thing.z=f.pos.z;}
 }
 const spot=()=>{const f=foal(),h=home();if(h?.id==='lost')return null;if(f?.shown&&h?.id!=='flown')return {x:f.pos.x,z:f.pos.z};return h&&Number.isFinite(h.x)?h:null;};
 function marks(){
  const p=spot()||(store.tale.ch<DONE_&&!home()&&store.open?PLACES[STARTS[chapterOf(Math.max(1,store.tale.ch))?.id||'reeds']?.[0]]||null:null),hide=!p||home()?.id==='lost';
  if(!mark){mark={x:0,z:0,glyph:'🪶',label:CARD.little,hidden:()=>dark};W.mapMarkers?.push(mark);mini={x:0,z:0,col:'#fff1c9',r:4,hidden:()=>dark};W.miniMarkers?.push(mini);}
  dark=hide;if(!hide){mark.x=mini.x=p.x;mark.z=mini.z=p.z;}
 }
 const DONE_=13;let slow=0;
 return {
  get with(){return on&&gap()<12;},get leading(){return leading;},get following(){return on;},follow,home,text,spot,
  /** Inside a scene she can be told to come along as well. pace: she will not go faster than a walk or a trot. */
  lead(v,o={}){leading=!!v;pace=o.pace||0;on=false;crumbs.length=0;together=0;const f=foal();if(v&&f&&!f.shown)f.show(true);},
  scene(v,o){inScene=v;leading=false;settled='';if(v){on=false;finding=0;props.beacon?.(null);}else if(o){const f=foal(),t=store.tale;if(f?.shown&&home()?.id==='stall'&&gap()<30&&t.ch>4){on=true;crumbs.length=0;}else if(f?.shown&&home()?.id!=='stall'&&o.reason!=='done'&&gap()<30&&!f.acting)f.act(home()?.act||'lie').catch?.(()=>{});}},
  /** The light on the way. It goes out when the player is there. */
  find(){const p=spot();if(!p)return false;finding=600;return true;},
  way(){if(finding<=0)return null;return spot();},
  update(dt){
   if(inScene){if(leading)step(dt);door();return;}
   if(finding>0){finding-=dt;const p=spot();if(!p||Math.hypot(p.x-px(),p.z-pz())<5){finding=0;props.beacon?.(null);}else props.beacon?.(p);}
   if(on)step(dt);slow-=dt;if(slow<=0){slow=.5;settle();marks();}door();
   const f=foal();if(f?.shown&&!on&&gap()<9&&!f.acting)f.look(C.head(),.6);
  },
  snapshot(){const h=home();return {where:on||leading?'with':h?.id||null,with:(on||leading)&&gap()<12,dist:foal()?.shown?+gap().toFixed(1):null,text:text()};}
 };
}
