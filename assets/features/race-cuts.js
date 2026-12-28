/* The short cuts of the races (assets/race-cuts.mjs says where). While the riders stand on the line a high fence and a signpost
   are put up; whoever jumps it need not ride to the gate at the corner. A knock costs a second and a half, a refusal more than
   the corner was worth. One of the riders you race against always goes that way, so that everybody sees it can be done. */
import {cutOf,nearest,clears,KNOCK,HIGHER} from '../race-cuts.mjs?v=1';
export function install(G){
 const W=G.world,P=G.horse.player,plans=new Map();let live=null;
 function plan(ev){
  if(!ev?.race||ev.rush||ev.plan||ev.gauntlet||ev.xc)return null;const n=(G.tables.RACE_ROUTES[ev.route]||[]).length,key=ev.route+(ev.rev?'<':'')+n;
  if(!plans.has(key))plans.set(key,n>3?cutOf(ev.route,!!ev.rev,n):null);return plans.get(key);
 }
 function away(){if(!live)return;for(const g of live.made)G.scene.remove(g);live=null;}       // the shapes belong to the fence builder and are used again
 G.on('courseStart',c=>{
  away();const cut=c&&!c.dressage&&plan(c.ev);if(!cut||!c.jumps[cut.to])return;
  live={c,cut,made:[],fences:cut.fences.map(f=>({...f,kind:'fence',look:f.kind,prevSide:0,cd:0,g:null})),next:0,told:false,over:false,f:+((c.ce?.diff?.fence||1)*HIGHER).toFixed(2)};
 });
 /* one piece a frame, and not shown before the graphics card has it: the horse is still waiting for the start */
 function raise(){
  const L=live,make=G.courseFences?.();if(!make)return;const n=L.made.length;if(n>L.fences.length)return;let g;
  if(n<L.fences.length){const f=L.fences[n];g=make.make(f.look,{x:f.x,z:f.z,rotY:f.rotY,wild:true,f:L.f,colours:'sun'});f.g=g;}
  else{const s=L.cut.sign;g=make.cutSign(L.cut.side);g.position.set(s.x,W.groundH(s.x,s.z),s.z);g.rotation.y=s.rotY;}
  g.name='Short cut | '+g.name;L.made.push(g);G.scene.add(g);
  if(!L.c.started&&G.programWarmup?.soon){g.visible=false;G.programWarmup.soon(g,6000,{files:true}).then(()=>{g.visible=true;});}
 }
 const airborne=r=>(r?.heroJumpAge!=null&&r.heroJumpAge<1.35)||(P.y||0)>.3;
 function open(c){return live&&live.c===c&&c.started&&!c.done&&!live.over&&c.idx===live.cut.skip&&!P.onFoot;}
 const well=()=>{try{return G.xp.effStats(G.horse.ridden()).jump||3;}catch(e){return 3;}};
 function crossing(c,dt){
  const L=live,f=L.fences[L.next],lx=P.pos.x-f.x,lz=P.pos.z-f.z,sn=Math.sin(f.rotY),cs=Math.cos(f.rotY),side=lx*cs-lz*sn,ahead=lx*sn+lz*cs,now=ahead>0?1:-1,rig=G.horse.RIG?.();f.cd=Math.max(0,f.cd-dt);
  if(ahead<0&&ahead>-1.5&&Math.abs(side)<1.9&&Math.abs(P.speed)>2.5&&!airborne(rig)&&!P.flying&&f.cd<=0){
   f.cd=2;P.speed=0;P.pos.x=f.x-sn*1.9;P.pos.z=f.z-cs*1.9;c.cutStops=(c.cutStops||0)+1;G.beep(90,120,.18,'square',.09);
   G.toast('🛑 Too high without a jump! '+(document.body.classList.contains('touch')?'Tap Jump':'Press Space')+' on the way to it, or ride round by the gate.');
  }else if(f.prevSide<0&&now>0&&Math.abs(side)<1.9&&ahead<1.6){
   const age=rig?.heroJumpAge,clean=P.flying||(rig?.heroMotion&&age!=null?clears(age,well()):(P.y||0)>.45);
   if(!clean){const cost=KNOCK*(c.railShare??1);c.t+=cost;c.cutKnocks=(c.cutKnocks||0)+1;f.cd=3;G.run('railsDown',f);G.beep(90,120,.18,'square',.09);G.toast(cost?'💥 Knocked it! +'+cost+' s':'🎀 Knocked it, but it costs nothing');}else G.sChime?.();
   f.prevSide=0;if(++L.next>=L.fences.length)through(c,clean);return;
  }
  f.prevSide=Math.abs(ahead)>.05?now:f.prevSide;
 }
 /* the gate at the corner counts as ridden, and nobody asks how neatly */
 function through(c,clean){
  const j=c.jumps[live.cut.skip];live.over=true;c.cut=clean&&!c.cutKnocks?'clean':'knocked';j?.ring?.material?.color?.set?.(0x69db7c);c.idx++;const state=G.events2?.state;if(state)state.lastIdx=c.idx;
  if(clean)G.toast('🌿 Short cut! One corner saved.');G.run('raceCut',c,live.cut);
 }
 let warned=false;
 G.on('courseTick',(c,dt)=>{
  if(!warned&&c.started&&c.race&&P.speed>4&&(c.hazards||[]).some(h=>!h.bale&&Math.hypot(h.x-P.pos.x-Math.sin(P.heading)*12,h.z-P.pos.z-Math.cos(P.heading)*12)<5)){warned=true;G.toast('🪵 A log ahead: jump it, or ride round its end.');}   // once a visit
  if(!live||live.c!==c)return;raise();if(!open(c))return;
  if(!live.told){live.told=true;if(!c.resumedStarted)G.toast((live.cut.side>0?'↖️':'↗️')+' Short cut on the '+(live.cut.side>0?'left':'right')+', over '+live.cut.over+'!');}
  crossing(c,dt);
 });
 G.on('tick',()=>{if(live&&G.course.get()!==live.c)away();});
 /* the second time round: the fence stands again, and may be jumped again */
 G.on('railsUp',c=>{if(!live||live.c!==c)return;live.next=0;live.over=false;for(const f of live.fences){f.prevSide=0;f.cd=0;if(f.g)G.courseFences?.()?.restore?.(f.g);}});
 G.raceCuts={
  plan,of:c=>c?plan(c.ev):null,
  /* the fence in front of her, for a horse that measures its jump */
  next:()=>{const c=live?.c;return c&&open(c)?[live.fences[live.next]]:[];},
  /* how far round the race somebody on the short cut is, in the metres of the course; 0 when not on it */
  arc(c,p,GH){
   if(!open(c)||!GH?.cum?.length)return 0;const {cut}=live,[m,off]=nearest(cut,p.x,p.z);if(off>4.5||m<3)return 0;
   const a=GH.cum[cut.from],b=GH.cum[cut.to];return a+(b-a)*m/cut.length+((c.ce?.lap||1)-1)*GH.len;
  },
  state:()=>live&&{route:live.cut.route,next:live.next,over:live.over,made:live.made.length,shown:live.made.filter(g=>g.visible).length,fences:live.fences.map(f=>({x:f.x,z:f.z,rotY:f.rotY,look:f.look})),sign:live.cut.sign}
 };
}
