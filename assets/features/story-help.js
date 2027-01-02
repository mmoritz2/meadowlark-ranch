/* ============================================================================================
   A helping hand — nobody stays stuck in the story.
   ============================================================================================
   After three tries at a story ride that did not work out, the person who gave it offers:
     more time      the clock waits much longer
     an easier way  the horse takes the fences by itself and every horse may start; you only steer
     the story      you hear how the ride went, and the story goes on
   The help stays on for that one ride of the story, until it is done. A ride with the horse jumping
   by itself earns its finishing ribbon and no more, so the full medal can still be won later, and a
   ride that was only told can still be ridden for real on any day (LATER says where).

   Kept in the one save:  s.story.tries {k:label, n}   s.story.help {k:label, kind}   s.story.told [label]
   A try is counted when a story ride is left before the end, when its start is still shut for this
   horse, when a wild horse of the story runs off, when a roundup ends with no horse penned, or after three clipped
   rails at a practice fence. */
export const id='story-help';
export const TRIES=3;
const RIDES=new Set(['event','ribbons','roundup','cleanjump','tame','kestrel']);
export const COUNTED=['roundup','ribbons'];
export const isRide=m=>!!m&&RIDES.has(m.type);
const discOf=ev=>ev?.race?'race':ev?.dressage?'dressage':'jump';
/* Is this event the ride the story asks for now? */
export function isStoryRide(m,ev){
 if(!m||!ev)return false;
 if(m.type==='event')return ev.id===m.ev;
 if(m.type==='ribbons'){const d=discOf(ev),want=m.disc||'any';return want==='any'||d===want||want==='riding'&&d!=='jump';}
 return false;
}
export const keyOf=m=>String(m?.ch||'')+'|'+String(m?.label||'');
export const triesOf=(story,m)=>story?.tries?.k===keyOf(m)?Number(story.tries.n)||0:0;
export const helpOf=(story,m)=>story?.help?.k===keyOf(m)?story.help.kind:null;
/* One more try that did not work out. Says whether it is time to offer help: at the third, then at every second one. */
export function countTry(story,m){
 const n=triesOf(story,m)+1;story.tries={k:keyOf(m),n};
 return n>=TRIES&&(n-TRIES)%2===0;
}
export function choicesFor(m){
 if(!isRide(m))return [];
 return (m.type==='event'||m.type==='ribbons')&&m.disc!=='dressage'?['time','easy','told']:['easy','told'];   // a dressage test has no clock
}
/* What the easier way does on this ride, and nothing more: fences only where there are fences. */
export function easyText(m,ev,horse='your horse'){
 const d=m?.type==='event'?discOf(ev):m?.disc||'any';
 return d==='race'?'Any horse may start, and the clock waits longer. Just follow the gates.':d==='riding'?'Any horse may start, and the clock waits longer.'
  :d==='dressage'?'Any horse may start. Take it slowly, one letter after the other.':horse+' takes the fences by itself, and any horse may start. You only steer.';
}
const TALES={
 h1:'So there you were at the first fence, and all of Cottonwood went quiet. {horse} put both ears forward and counted the strides, and over you went. By the last fence half the village was counting along.',
 h2:'You should have seen it from where I stood! {horse} went past my gate so fast that the washing danced on the line, and the whole meadow turned to look. That one, I said, will keep up with her.',
 a1:'The ducks got off the road just in time. {horse} took the long side by the barley with the wind in the mane, and my old dog ran along as far as the well. Yes, I thought, that is a horse that can follow her.',
 bd:'The sand came up like smoke, and at the second dune I lost sight of you. Then there was {horse} on the far side, still going, and not even in a hurry. Partner, I believe you now.',
 bd2:'This time you knew every dune by name. You let {horse} find the hard sand, and the wind did the rest. A runaway summer needs a rider like that.',
 wt:'It was snowing on the top turn, and I could hear you before I could see you: slow, even hoofbeats. {horse} never hurried and never stopped. That is how a mountain wants to be ridden.',
 w2:'I had my hat in my hands the whole way round, kiddo. {horse} came out of the last turn as if the hill were running downhill. And when they called your name, I forgot to put my hat back on.',
 cleanjump:'You sat still and let {horse} look at the rails. Then came three quiet strides and one big one, and when you landed not a single rail had moved.',
 roundup:'They came in one after the other, the smallest one last of all, and you closed the gate behind them without a sound. {horse} looked very pleased with itself.',
 ribbons:'Day after day you rode out, and every time one more ribbon hung on the tack room door. One evening nobody could see the door any more.',
 tame:'You sat down in the grass and looked the other way. After a while there was warm breath on your shoulder. That is how it always begins.',
 kestrel:'You stood so still that the snow settled on your sleeves. She came down the slope by herself, one step and then another, and laid her nose in your hand.',
};
/* Where a ride that was only told still waits, and it is true for each of them: [the short word on the choice, the note under the tale]. */
const BOARD=['You can still ride it later.','The ride itself waits for you on the 🏆 Events board, with all its ribbons, on any day you like.'];
const LATER={event:BOARD,ribbons:BOARD,
 roundup:['You can still ride a roundup later.','There is always another roundup on the 🏆 Events board, whenever you feel like one.'],
 cleanjump:['The fences stay, so you can still jump them later.','The white practice fences at the ranch stay where they are. Jump them on any day you like.'],
 tame:['You can still tame a wild horse later.','Wild horses still come and go in the valley. Meet one out there on any day you like.'],
 kestrel:['The Silver Kestrel comes home with you.','The Silver Kestrel comes home with you. She will be in your 🐴 Stable.']};
export const laterOf=m=>LATER[m?.type]||BOARD;
export function taleOf(m,horse='your horse'){
 const again=m?.ev==='bd'&&/again/i.test(m.label||'');
 const t=m?.type==='event'?TALES[again?'bd2':m.ev]||'It was a long ride and a good one. {horse} never gave up, and neither did you, and at the end everybody clapped.':TALES[m?.type]||'';
 return t.replace(/\{horse\}/g,horse);
}

export function install(G){
 const S=G.save,Q=G.quest,$=G.$,toast=G.toast,player=G.horse.player,esc=v=>String(v??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const mission=()=>Q.STORY[Q.storyIdx()]||null,open=()=>{const m=mission();return m&&Q.storyProg()<m.goal?m:null;};
 const story=()=>(S.look||S.fresh)()?.story||{},horse=()=>G.horse.ridden()?.name||'your horse';
 const giver=m=>Q.NPC_DEFS.find(n=>n.id===(m?.npc||'wren'))||Q.NPC_DEFS[0];
 // asked for in every frame of a ride, so the answer is remembered for half a second instead of opening the whole save each time
 let known={k:'',t:0,help:null};
 const kind=()=>{const m=open();if(!m)return null;const k=keyOf(m),t=performance.now();if(known.k!==k||!(t-known.t<500))known={k,t,help:helpOf(story(),m)};return known.help;};
 const allows=ev=>{const m=open();return !!m&&isStoryRide(m,ev)&&kind()==='easy';};
 const longer=ev=>{const m=open();return !!m&&isStoryRide(m,ev)&&!!kind();};   // the clock waits longer, and the toast below says how long
 const TOLD=Symbol('the ride was told');let telling=false,pending=false;
 // these two are counted from what was really won, whatever the event says, so the told ride needs a word of its own
 for(const type of COUNTED){const count=Q.types[type];if(count)Q.types[type]=(m,val,p)=>val===TOLD?m.goal:count(m,val,p);}

 /* ---- tries ---- */
 function missed(m=open()){
  if(!isRide(m)||m!==open())return false;
  let offer=false;S.sync(s=>{if(s.story)offer=countTry(s.story,m);});
  if(offer)pending=true;return offer;
 }
 const calm=()=>!G.course.get()&&!G.roundup?.isActive?.()&&!G.dialogue?.active&&!$('load')&&!document.body.classList.contains('photo');
 let watched=null,clips=0,clipFor='',seen=new Map(),fled=false;const finished=new WeakSet();
 function shut(ev){   // the ride of the story does not let this horse start yet
  const m=open();if(!isStoryRide(m,ev)||m.type!=='event'||allows(ev))return;
  const gate=G.run('eventGate',ev,G.horse.ridden());if(gate?.ok!==false&&!(ev.champ&&G.events?.champQualified?.(S.fresh()||{})?.ok===false))return;
  const now=Date.now(),k=keyOf(m);if(now-(seen.get(k)||0)<20000)return;seen.set(k,now);missed(m);
 }
 G.on('eventPage',ev=>{shut(ev);});
 G.on('courseFinish',({c})=>{if(c)finished.add(c);});
 G.on('wildSpooked',()=>{const m=open();if(m?.type==='tame')missed(m);});
 G.on('railClipped',()=>{const m=open();if(m?.type!=='cleanjump')return;const k=keyOf(m);if(clipFor!==k){clipFor=k;clips=0;}if(++clips%3===0)missed(m);});

 /* ---- the help while riding ---- */
 function atBoot(){   // last in the row, so the course is set up before the help is added
  G.on('courseStart',c=>{
   const m=open(),k=kind();if(!c?.ev||!k||!isStoryRide(m,c.ev))return;c.helped=k;
   if(c.ce&&!c.dressage){
    c.ce.timeAllowed*=k==='time'?2:1.5;
    if(k==='easy')for(const j of c.jumps)if(!j.ring&&j.g)j.g.scale.y=.62;
   }
   const sec=Math.round(c.ce?.timeAllowed||0),clock=Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');
   toast(k==='time'?'⏳ No hurry. The clock waits for you: '+clock+' on this ride.':c.dressage?'🌱 Every horse may ride this test today. Take it slowly.':c.ev.race?'🌱 The clock waits longer today: '+clock+'. Just follow the gates.':'🌱 '+horse()+' takes the fences by itself. You only steer.');
  });
  // jumped by the horse alone: the ribbon for finishing, and the rest another day
  G.on('ribbons',RB=>{const c=G.course.get();if(c?.helped==='easy'&&!c.dressage&&c.ev===RB.ev){RB.rib=Math.min(RB.rib||1,1);RB.gold=false;}});
  G.on('ride',(RIDE,dt=0)=>{
   if(hop)glide(RIDE,dt);
   if(kind()!=='easy'||RIDE.noJump)return;const c=G.course.get(),m=open();let j=null;
   if(c){if(c.helped!=='easy'||!c.started)return;j=c.jumps?.[c.idx];if(j&&(j.ring||j.kind==='gate'))j=null;if(j)j.refuseCd=9;}
   else if(m.type==='cleanjump')j=nearest();
   if(!j)return;if(G.horse.ridden()?.wings)lift(j,RIDE);else if(takeoff(j))RIDE.askJump=true;
  });
 }
 /* A dragon or a winged horse has no jump of its own: it opens its wings, sails low over the rails and comes down
    again behind them, all by itself and at the pace it came with. Whoever stops the landing flies on as always. */
 const HOP=1.7;let hop=null;
 function lift(j,RIDE){
  if(player.flying&&!hop||hop?.j===j||!takeoff(j,true))return;
  const v=hop?.v||player.speed;if(!player.flying)G.horse.setFlying(true,HOP);if(!player.flying)return;   // still getting up, or flying is not for now
  player.landing=false;player.flyAlt=HOP;hop={j,v,t:0,down:false,side:Math.sign(local(j).across)};RIDE.target=v;
 }
 function glide(RIDE,dt){
  if(!player.flying||hop.down&&!player.landing){hop=null;return;}   // down again, or the rider has stopped the landing
  if(hop.down){RIDE.target=Math.min(RIDE.target,hop.v);return;}
  RIDE.target=hop.v;player.flyAlt=HOP;hop.t+=dt;                     // over the rails nobody has to hold a key
  const left=local(hop.j).across*hop.side;                           // a late start behind a tight turn climbs faster
  if(left>0)player.y+=Math.max(0,Math.min(6,(1-player.y)*Math.max(3,hop.v)/Math.max(.4,left))-(HOP-player.y)*2.4)*dt;
  if(left<-1.5||hop.t>4){hop.down=player.landing=true;player.flyAlt=0;}
 }
 function local(j){const x=player.pos.x-j.x,z=player.pos.z-j.z,s=Math.sin(j.rotY||0),c=Math.cos(j.rotY||0);return{along:x*c-z*s,across:x*s+z*c};}
 function nearest(){let best=null,d=12;for(const j of G.world.practiceJumps||[]){if(j.g?.visible===false)continue;const r=Math.hypot(player.pos.x-j.x,player.pos.z-j.z);if(r<d){d=r;best=j;}}return best;}
 // the moment that puts the top of the jump over the rails
 function takeoff(j,wings=false){
  const v=player.speed;if(!(v>1.6)||!wings&&player.y>.02)return false;const {along,across}=local(j),h=player.heading,toward=Math.sin(h)*Math.sin(j.rotY||0)+Math.cos(h)*Math.cos(j.rotY||0);
  if(across*toward>=0||Math.abs(toward)<.5)return false;   // riding away from it, or along it
  const gap=Math.abs(across)/Math.abs(toward),there=along+gap*Math.sin(h-(j.rotY||0));   // where this line meets the rails
  return Math.min(Math.abs(along),Math.abs(there))<1.9&&gap<=(wings?v*.6+1.2:v*.78+.15)&&gap>.35;
 }
 let slow=0,round=false,penned=0;
 G.on('tick',dt=>{
  const c=G.course.get();
  if(c!==watched){const old=watched;watched=c;if(old&&old.started&&old.t>2&&!finished.has(old)&&isStoryRide(open(),old.ev))missed();}
  const m=open(),w=G.wild?.get?.();
  if(m?.type==='kestrel'&&w?.wb?.kestrel){
   const runs=w.flee>0;if(kind()==='easy'){if(runs)w.flee=0;const t=G.wild.trust();if(t>0&&t<99)G.wild.setTrust(Math.min(99.5,t+dt*14));}
   else if(runs&&!fled)missed(m);fled=runs;
  }else fled=false;
  if(m?.type!=='cleanjump')clips=0;
  slow+=dt;if(slow<.6)return;slow=0;
  const herding=!!G.roundup?.isActive?.();if(herding!==round){if(round&&m?.type==='roundup'&&Q.storyProg()<=penned)missed(m);round=herding;penned=Q.storyProg();}
  if(pending&&calm()&&Math.abs(player.speed)<9){pending=false;if(open())show();}
 });

 /* ---- the page ---- */
 function page(){
  const m=open(),g=giver(m),name=esc(g.name),head=t=>'<div class="ph">💛 '+t+'<button data-fx="close:storyHelpPanel" style="margin-left:auto">✖</button></div>';
  if(!isRide(m))return head('A helping hand')+'<p>Everything is going well. There is nothing to help with just now.</p>';
  if(telling)return head('How it went')+'<p class="shTale">'+g.icon+' <b>'+name+'</b><br>'+esc(taleOf(m,horse()))+'</p><button class="claimBtn" data-fx="story-help:goon">And the story goes on</button><p class="shNote">'+laterOf(m)[1]+'</p>';
  const wild=m.type==='tame'||m.type==='kestrel',on=helpOf(story(),m),easy=m.type==='event'||m.type==='ribbons'?esc(easyText(m,G.tables.EVENTS3.find(e=>e.id===m.ev),horse()))
   :m.type==='cleanjump'?esc(horse())+' jumps by itself when you ride straight at a practice fence.':m.type==='roundup'?'Three gentle horses, one after the other, and an arrow that shows the way.':'The wild horse is not so shy any more. Go slowly and stay close.';
  const row=(k,icon,title,text)=>'<button class="shRow'+(on===k?' on':'')+'" data-fx="story-help:'+k+'"><i>'+icon+'</i><span><b>'+title+(on===k?' · on':'')+'</b><small>'+text+'</small></span></button>';
  const rows={time:()=>row('time','⏳','More time','The clock waits much longer for you.'),easy:()=>row('easy','🌱',wild?'A calmer horse':'An easier way',easy),told:()=>row('told','📖','Tell me the story','Hear how it went, and the story goes on. '+laterOf(m)[0])};
  return head('A helping hand')+'<p>'+g.icon+' <b>'+name+'</b><br>You did not give up, and that is what I like about you. Some rides are simply tricky. How shall we do this one?</p><p class="shNote shWhat">📜 '+esc(String(m.label).replace(/\{name\}/g,story().name||'the grey mare'))+'</p>'
   +'<div class="shPick">'+choicesFor(m).map(k=>rows[k]()).join('')+'</div><button data-fx="close:storyHelpPanel">I will try again my own way</button>';
 }
 const css=document.createElement('style');css.textContent='#storyHelpPanel .shRow{display:flex;gap:12px;align-items:center;width:100%;text-align:left;margin:0;padding:11px 14px;min-height:58px;border-radius:14px}#storyHelpPanel .shRow i{font-style:normal;font-size:24px;width:32px;text-align:center;flex:none}'
  +'#storyHelpPanel .shRow b{display:block;font-size:16px}#storyHelpPanel .shRow small{display:block;font-size:13.5px;line-height:1.35;font-weight:500;opacity:.85;white-space:normal}#storyHelpPanel .shRow.on{outline:3px solid #7fae5a}'
  +'#storyHelpPanel .shPick{display:grid;gap:10px;margin:4px 0}@media(orientation:landscape) and (max-height:500px){#storyHelpPanel .shPick{grid-auto-flow:column;grid-auto-columns:1fr}#storyHelpPanel .shPick .shRow{align-items:flex-start}#storyHelpPanel .shWhat{display:none}#storyHelpPanel p{margin:2px 0}}'
  +'#storyHelpPanel p{font-size:15px;line-height:1.5}#storyHelpPanel .shNote{font-size:13px;opacity:.8}#storyHelpPanel .shTale{font-size:17px;line-height:1.6}';document.head.appendChild(css);
 G.ui.panel({id:'storyHelpPanel',title:'💛 A helping hand',render:page});
 function show(){telling=false;G.riding?.releaseAll?.();const talk=G.$('dlg');if(talk)talk.style.display='none';G.ui.open('storyHelpPanel');}
 function choose(k){const m=open();if(!m||!choicesFor(m).includes(k))return false;let ok=false;S.sync(s=>{if(s.story){s.story.help={k:keyOf(m),kind:k};ok=true;}});known.k='';return ok;}
 function begin(m){   // straight into the ride, so nobody has to look for it
  G.hidePanels();
  if(m.type==='event'){const ev=G.tables.EVENTS3.find(e=>e.id===m.ev);if(ev)G.course.startCourse(ev,kind()==='easy'?0:1);}
  else if(m.type==='ribbons')G.ui.openEvents();
  else if(m.type==='roundup')G.roundup.start('beginner');
  else toast(m.type==='cleanjump'?'🌱 Ride straight at a practice fence. '+horse()+' does the rest.':'🌱 Walk up slowly and stay close.');
 }
 function goOn(){
  const m=open();if(!isRide(m)){G.hidePanels();return;}telling=false;G.hidePanels();
  S.sync(s=>{if(!s.story)return;s.story.told=(s.story.told||[]).filter(x=>x!==m.label).concat(m.label).slice(-30);});
  if(m.type==='kestrel'){if(!G.wild.get()?.wb?.kestrel){G.wild.despawnWild(true);G.wild.spawnKestrel();}G.wild.tameWild3();return;}
  Q.questEvt(m.type,m.type==='event'?m.ev:COUNTED.includes(m.type)?TOLD:m.goal);
 }
 G.ui.action('story-help',a=>{
  const k=a[0],m=open();if(k==='open'){show();return;}
  if(k==='told'){telling=true;G.ui.rerender('storyHelpPanel');return;}
  if(k==='goon'){goOn();return;}
  if((k==='time'||k==='easy')&&choose(k))begin(m);
 });
 // the person who gave the ride keeps the offer open
 const dlgHtml=def=>{const m=open();return isRide(m)&&def?.id===giver(m).id&&triesOf(story(),m)>=TRIES?'<button data-fx="story-help:open" style="margin:4px 0">💛 A helping hand</button><br>':'';};
 G.on('boot',atBoot);
 G.on('state',o=>{const m=open(),s=story();o.storyHelp={ride:isRide(m),tries:triesOf(s,m),help:m?helpOf(s,m):null,told:(s.told||[]).length};});
 G.storyHelp={allows,longer,calmWild:()=>open()?.type==='tame'&&kind()==='easy',missed,show,choose,goOn,dlgHtml,kind};
}
