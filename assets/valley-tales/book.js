/* The book of the valley tales: opens a tale when somebody asks for it or comes near its place, keeps the way sign,
   and turns the page when it has ended. */
import {createStage} from './stage.js?v=valley-tales-3';
import {ABOUT,NAMES,UI,GATE,LETTER,KIP,TRACKS,BRIDGE,THIEF,BELL,STILL,PUNT} from './words.mjs?v=valley-tales-3';
import * as gate from './gate.js?v=valley-tales-3';
import * as letter from './letter.js?v=valley-tales-3';
import * as kip from './kip.js?v=valley-tales-3';
import * as tracks from './tracks.js?v=valley-tales-3';
import * as bridge from './bridge.js?v=valley-tales-3';
import * as thief from './thief.js?v=valley-tales-3';
import * as bell from './bell.js?v=light-1';
import * as still from './still.js?v=light-1';
import * as punt from './punt.js?v=light-1';
import {holesOf} from './rules.mjs?v=valley-tales-3';
const PARTS={gate:{open:gate.createGate,ask:gate.ask,after:gate.after,ready:G=>!!G.worldPkg?.townDress?.timber&&!!G.lampLight},letter:{open:letter.createLetter,ask:letter.ask,after:letter.after,ready:G=>!!G.waterPkg?.jetty},kip:{open:kip.createKip,ask:kip.ask,after:kip.after,ready:G=>!!G.courseFences?.()&&!!G.anim?.carry},
 tracks:{open:tracks.createTracks,ask:tracks.ask,after:tracks.after,ready:G=>!!G.hoofPrints?.kindAt&&!!G.hobsRound&&!!G.world.ranchBuilderArt?.kit},bridge:{open:bridge.createBridge,ask:bridge.ask,after:bridge.after,ready:G=>!!G.world.npcCharacters?.ride},thief:{open:thief.createThief,ask:thief.ask,after:thief.after,ready:G=>!!G.petModels?.realInstance&&!!G.hobsRound&&!!G.world.ranchBuilderArt?.kit},
 bell:{open:bell.createBell,ask:bell.ask,after:bell.after,ready:G=>!!G.petModels?.realInstance&&!!G.world.ranchBuilderArt?.kit&&!!G.lampLight},
 still:{open:still.createStill,ask:still.ask,after:still.after,ready:G=>!!G.horse?.makeHorse&&!!G.anim&&!!G.world.ranchBuilderArt?.kit},
 punt:{open:punt.createPunt,ask:punt.ask,after:punt.after,ready:G=>!!G.world.ranchBuilderArt?.kit&&!!G.lampLight&&!!G.onFoot}};
const LINES={gate:GATE.idle,letter:LETTER.idle,kip:KIP.idle,tracks:TRACKS.idle,bridge:BRIDGE.idle,thief:THIEF.idle,bell:BELL.idle,still:STILL.idle,punt:PUNT.idle};
export function openBook(G,store){
 const S=createStage(G,{onStop:()=>store.follow(null)}),{P,W,camera=G.camera}=Object.assign(S,{}),T=G.THREE,open={},opening={},v=new T.Vector3();let signIn=0;
 /** The set of a tale: built once, when it is needed. */
 function set(id){
  if(open[id])return Promise.resolve(open[id]);if(opening[id])return opening[id];const p=PARTS[id];if(!p?.ready(G))return Promise.resolve(null);
  return opening[id]=p.open(G,S,stage).then(o=>open[id]=o).catch(e=>{console.error('valley tale '+id,e);return null;}).finally(()=>{if(!open[id])setTimeout(()=>delete opening[id],20000);else delete opening[id];});
 }
 const stage={step:store.step,holes:()=>holesOf(store.rec,new Date().toDateString()),get apart(){return other;},get following(){return store.following;},follow:id=>store.follow(id),advance(id,from){const to=store.advance(id,from);if(to){refresh();}return to;},
  /** The last step. Returns what was earned: nothing the second time. */
  finish(id,from){const won=store.finish(id,from);refresh();return won;},
  page(id,won){return new Promise(done=>S.ui.page({title:ABOUT[id].title,line:ABOUT[id].page,picture:store.picture(id),gift:won?UI.reward+': '+won:''},done));},
  note(who,words){S.ui.note(NAMES[who],words,1.8+words.length*.06);}};
 function refresh(){for(const o of Object.values(open))o.show();lines();}
 /* What people say from then on. */
 function lines(){for(const id of Object.keys(LINES))if(store.step(id)==='done')for(const [who,t] of Object.entries(LINES[id])){const say=typeof t==='function'?t(stage.holes()):t,e=W.npcList.find(n=>n.def?.id===who);if(e&&e.def.idle!==say)e.def.idle=say;}}
 async function begin(id){
  if(S.busy||store.step(id))return false;const set1=set(id);const ok=await S.play(id+':ask',async S=>{if(await PARTS[id].ask(S)){store.begin(id);await PARTS[id].after(S);S.endTalk();}},{film:false});await set1;refresh();return ok;
 }
 /* While another ride is on, or high in the air, a tale offers nothing. */
 const apart=()=>!!(P.flying&&P.y>3||G.course?.get?.()||G.course?.drillActive?.()||G.roundup?.isActive?.()||G.trail?.ride||G.foalTale?.busy||G.wreathRoad?.feast?.ride?.on||G.wreathRoad?.feast?.film?.running||G.letterDay?.feast?.ride?.on||G.letterDay?.feast?.film);
 const free=()=>!(S.busy||G.dialogue?.active||G.input?.blocked?.()||apart());let other=false,otherIn=0;
 function target(){const id=store.following;if(!id)return null;const s=store.step(id);if(s==='done')return null;const o=open[id],p=s?o?.target(s):teller(id);return p?{...p,id,step:s}:null;}
 const teller=id=>{const e=W.npcList.find(n=>n.def?.id===store.teller(id));return e&&{x:e.g.position.x,z:e.g.position.z};};
 function sign(dt){
  signIn-=dt;if(signIn>0)return;signIn=.12;const g=free()?target():null;if(!g){S.ui.sign(null);return;}
  const d=Math.hypot(g.x-P.pos.x,g.z-P.pos.z),A=ABOUT[g.id],here=g.r&&d<g.r;camera.getWorldDirection(v);
  S.ui.sign({name:A.sign[g.step],how:here?A.steps[g.step]:d>12?UI.metres(Math.round(d/5)*5):A.steps[g.step],here,turn:S.wrap(Math.atan2(g.x-P.pos.x,g.z-P.pos.z)-Math.atan2(v.x,v.z))});
 }
 function tick(dt){S.tick(dt);otherIn-=dt;if(otherIn<=0){otherIn=.4;const a=apart();if(a!==other){other=a;if(!S.busy)refresh();}}for(const o of Object.values(open))o.tick(dt);sign(dt);}
 lines();
 return {S,open,set,begin,refresh,tick,target,free,talk(id,tale){const o=open[tale];return !!o&&!S.busy&&o.talk(id,store.step(tale));},key:c=>S.key(c),again(id){S.ui.page({title:ABOUT[id].title,line:ABOUT[id].page,picture:store.picture(id)},()=>{});},
  get state(){return {busy:S.busy,run:S.run?.id||null,said:S.ui.said,sign:S.ui.signed,page:S.ui.paged,sets:Object.fromEntries(Object.entries(open).map(([k,o])=>[k,o.state]))};}};
}
