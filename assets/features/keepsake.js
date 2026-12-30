/* Feature package 'keepsake': the horse that is white as an empty page. It stands under a signpost and waits for somebody who has been
   somewhere; and wherever you go together, a little of the land stays on it. Rules and words: assets/keepsake/plan.mjs, the page where
   the looks are mixed: assets/keepsake/page.js, how they look: assets/own-magic-coats.js. Nothing runs out and nothing is ever lost.
   Save: s.keepsake (lands seen, met), and with the horse itself: lands, colors.page. */
import * as K from '../keepsake/plan.mjs?v=1';
import {takeAlong} from '../families/plan.mjs?v=1';
export const id='keepsake';
export function install(G){
 const S=G.save,W=G.world,H=G.horse,P=H?.player,T=G.THREE;if(!P||!W?.addThing||!H?.standing)return;
 let crop=null,rec=null,gone=0,was=null,clock=0,at=null,stay=0,ent=null,body=null,card=null,page=null,coming=null,failed=0,view=null,more={},due=0,letter=false;
 const kept=()=>rec||=K.clean(S.fresh()?.keepsake),write=fn=>{let r=null;S.sync(s=>{const k=K.clean(s.keepsake);if(fn(k,s)===false)return;s.keepsake=k;r=k;});if(r)rec=r;return r;};
 const hyp=Math.hypot,dist=p=>hyp(P.pos.x-p.x,P.pos.z-p.z),note=(f,sec,v,late=0)=>G.beep?.(f,f*1.002,sec,'triangle',v,late);
 const busy=()=>!!(G.course?.get?.()||G.course?.drillActive?.()||G.raceTogether?.busy||G.rideDays?.state||G.showDay?.state||G.valleyTales?.busy||G.valleyTales?.filming||G.foalTale?.busy||G.tackSummon?.ceremony?.active||G.worldPkg?.vehicle?.()||G.roundup?.isActive?.()||G.oldMine?.mine?.on||G.twoSkies?.stage?.on||G.twoSkies?.resting||G.photoStudio?.on);
 const row=()=>G.tables.BREEDS3.find(b=>b[0]===K.KEY);
 const load=()=>card&&page?Promise.resolve(true):coming||=Promise.all([import('../shadow-clock/card.js?v=old-mine-1'),import('../keepsake/page.js?v=1')]).then(([c,p])=>{crop=p.crop;card=c.createCard({G,onAct:act});page=p.createPage({act:onPage,turn});return true;}).catch(e=>{console.warn('keepsake',e);failed++;return null;}).finally(()=>{coming=null;});

 /* ---- the lands ---- */
 function here(){const x=P.pos.x,z=P.pos.z;let lake=999;try{lake=W.loonLake?.shoreDistance?.(x,z)??999;}catch(e){}
  return K.landsAt(x,z,{white:!!G.hoofPrints?.white?.(x,z),river:Math.abs(z-W.riverZ(x)),lake,day:G.time?.dayT?.()??.5});}
 /** the horses that remember, and are with you now: the one you ride (or lead), and those at your side */
 function mates(){const l=[],mine=H.myHorses,r=H.ridden?.(),along=new Set(H.alongIds?.()||[]);if(r?.breed===K.KEY&&(!G.onFoot?.on||G.onFoot.leading))l.push(r.id);for(const h of mine)if(h.breed===K.KEY&&!h.egg&&along.has(h.id)&&!l.includes(h.id))l.push(h.id);return l;}
 /** what was ridden since it was last written down; `now` before the page is opened and when the game is left */
 function settle(now=false){if(!Object.keys(more).length)return;const news=[];
  S.sync(s=>{for(const [hid,by] of Object.entries(more)){const h=s.horses.find(q=>q.id===+hid);if(!h)continue;let lands=K.cleanLands(h.lands),look=K.cleanPage(h.colors?.page);
   for(const [land,sec] of Object.entries(by)){const r=K.add(lands,look,land,sec);if(r.fresh.length)news.push({h,land,part:r.fresh.at(-1),shown:r.page!==look});lands=r.lands;look=r.page;}
   h.lands=lands;h.colors={...h.colors,page:look};}});
  more={};due=0;const s=S.fresh();for(const h of s.horses)if(h.breed===K.KEY)show(h);
  if(news.length&&!now)tell(news.at(-1));}
 /** the new look, on the horse itself and at once */
 function show(h){const m=H.myHorses.find(q=>q.id===h.id);if(!m)return;m.lands=h.lands;if((m.colors?.page||'000')===(h.colors?.page||'000'))return;m.colors=h.colors;if(H.ridden?.()?.id===h.id){try{H.applyCoat();}catch(e){}try{H.hairColour?.();}catch(e){}}for(const e of H.herd?.()||[])if(H.myHorses[e.idx]?.id===h.id&&e.rig&&!e.rigStandIn){try{e.rig.syncOwnTraits?.(m,row());G.mastery?.applyLook?.(e.rig,e.parts.group,m);}catch(err){}}G.seHorses?.repaint?.();}
 let first=true;
 function tell({h,land,part,shown}){const l=K.LANDS.find(q=>q.id===land),line=l[part];[523.25,659.25,783.99,1046.5].forEach((f,i)=>note(f,1.1,.035,i*.14));
  if(shown&&first&&K.parts(h.lands)===1&&!busy()&&!G.input?.blocked?.()){first=false;load().then(ok=>{if(ok&&!busy()&&!G.input?.blocked?.())card.show({pic:crop({mane:1,legs:2,coat:3}[part],K.IDS.indexOf(land)+1),title:'Look at '+h.name+'!',lines:[line,'That is what it was waiting for. It takes a little of every land along, and none of it washes off.'],buttons:[['look','Look at it'],['on','Ride on']]});else G.toast?.(h.name+': '+line);});}
  else G.toast?.(h.name+': '+line+(shown?'':' You can choose it on its page.'));
  G.run('keepsake',{land,part,id:h.id});}

 /* ---- the page ---- */
 const spot=v=>{if(!v)return null;const r=H.ridden?.();if(r?.id===v.id&&!G.onFoot?.on)return {x:P.pos.x,z:P.pos.z,h:P.heading,s:P.mesh?.scale?.y||1};const e=H.herd?.().find(q=>H.myHorses[q.idx]?.id===v.id&&q.parts.group.visible);if(e)return {x:e.pos.x,z:e.pos.z,h:e.heading,s:e.parts.group.scale.y||1,e};if(r?.id===v.id){const f=G.onFoot?.horse?.();const q=f?.pos||P.pos;return {x:q.x,z:q.z,h:f?.heading??P.heading,s:1};}return null;};
 function open(hid){settle(true);const s=S.fresh(),h=s?.horses.find(q=>q.id===hid);if(!h||h.breed!==K.KEY||h.egg)return false;
  if(busy()){G.toast?.('First bring this to an end, then we look at '+h.name+'.');return false;}
  if(H.ridden?.()?.id!==hid&&!(spot({id:hid})&&hyp(spot({id:hid}).x-P.pos.x,spot({id:hid}).z-P.pos.z)<45)){if(h.foal){G.toast?.('Take '+h.name+' along first, then we can look at it together.');return false;}const i=s.horses.indexOf(h),sel=document.getElementById('horseSel');if(sel?.onchange){sel.value=String(i);sel.onchange();}}
  load().then(ok=>{if(!ok)return;G.hidePanels?.();card.hide();view={id:hid,a:null,side:1,turn:0,k:0};G.riding?.lock?.('keepsake',true);page.show(h);});return true;}
 function close(){if(!view)return;if(view.e)view.e.still=false;view=null;G.riding?.lock?.('keepsake',false);page.close();G.followCam?.reset?.();}
 function onPage(op,part,land){if(op==='close'){close();return;}if(op!=='put'||!view)return;let h=null;S.sync(s=>{const horse=s.horses.find(x=>x.id===view.id);if(!horse||!K.may(horse.lands,part,+land))return;horse.colors={...horse.colors,page:K.put(horse.colors?.page,part,+land)};h=horse;});if(!h)return;show(h);page.paint(h);const n=[523.25,440,587.33,392,493.88,659.25,349.23][+land];note(n,.7,.04);note(n*1.5,.9,.03,.09);}
 function turn(dx){if(view)view.turn-=dx*.0085;}
 const eye=T?new T.Vector3():null,aim=T?new T.Vector3():null,from=T?new T.Vector3():null;
 /** beside the horse, a little before it, on the side where nothing stands in the way; the horse in the part of the window the sheet leaves free */
 function place(v,q,a,out){const cam=G.camera,t=page.taken(),fov=cam.fov*Math.PI/360,wide=Math.tan(fov)*cam.aspect,free=1-t.side,high=1-t.low,d=Math.max(4.3,3.7*q.s/(2*wide*free),2.7*q.s/(2*Math.tan(fov)*high)),y=W.groundH(q.x,q.z);
  out.set(q.x+Math.sin(a)*d,0,q.z+Math.cos(a)*d);out.y=Math.max(W.groundH(out.x,out.z)+.7,y+1.55*q.s);const off=t.side*wide*d,low=t.low*Math.tan(fov)*d;aim.set(q.x+Math.cos(a)*off,y+1.12*q.s-low,q.z-Math.sin(a)*off);out.x+=Math.cos(a)*off;out.z-=Math.sin(a)*off;out.y-=low*.0;return d;}
 function shot(){if(!view||!page?.on)return false;const q=spot(view);if(!q)return false;if(q.e!==view.e){if(view.e)view.e.still=false;view.e=q.e;if(q.e)q.e.still=true;}
  if(view.a===null){let best=-1;for(const side of [1,-1])for(const w of [1.12,1.45,.8,1.85]){const a=q.h+side*w;place(view,q,a,eye);from.set(q.x,W.groundH(q.x,q.z)+1.3,q.z);let k=1;try{k=W.solidWorld.cameraLimit(from,eye,.3)??1;}catch(e){}const n=k-Math.abs(w-1.12)*.12+(side===1?.02:0);if(n>best){best=n;view.a=side*w;}}}
  place(view,q,q.h+view.a+view.turn,eye);const cam=G.camera;cam.position.copy(eye);cam.lookAt(aim);return true;}
 G.on('camera',()=>shot());

 /* ---- the meeting ---- */
 const ready=()=>K.ready(kept())&&letter;
 function put(){if(ent||!row())return;const r=row(),o=r[7]||{},h={id:-821,name:'Keepsake',breed:K.KEY,colors:{body:r[5],mane:r[6]},coat:o.coat||null,glow:true,horn:false,wings:false,dragon:false,foal:false,bond:0,stats:{speed:9,stamina:9,jump:9,accel:9,agility:9}},e=H.standing.make(h),g=e.parts.group;Object.assign(e,{h,pos:new T.Vector3(K.SPOT.x,0,K.SPOT.z),heading:K.FACING,phase:0});g.name='The white horse under the signpost';g.rotation.order='YXZ';g.visible=false;ent=e;}
 function away(){if(!ent)return;H.standing.away(ent);ent=null;}
 function pose(dt){const e=ent,d=dist(e.pos),A=G.anim,you=Math.atan2(P.pos.x-e.pos.x,P.pos.z-e.pos.z),to=d<9?you:K.FACING,w=Math.atan2(Math.sin(to-e.heading),Math.cos(to-e.heading));e.heading+=w*Math.min(1,dt*1.6);e.phase+=dt*1.2;A.animateHorse(e.parts,e.phase,.05,A.gaitFor(0),true,clock,0,dt);H.dressWithRig(e,e.parts,e.h.colors,{inTurn:true,breed:e.h.breed,coat:e.h.coat,seed:e.h.id});A.tickRig(e,0,dt,clock,0);const g=e.parts.group;g.visible=!!e.rig&&!e.rigStandIn;g.position.set(e.pos.x,W.groundH(e.pos.x,e.pos.z),e.pos.z);g.rotation.y=e.heading;
  if(d<9&&!e.saw){e.saw=true;const m=e.rig?.heroMotion;if(m?.supportsAction?.('look'))m.startAction('look');}if(d>30)e.saw=false;}
 W.addThing({kind:'keepsake',id:'keepsake_post',x:K.SPOT.x,z:K.SPOT.z,g:null,reach:5.5,first:()=>!!ent,label:()=>ent?.parts.group.visible&&!busy()&&!card?.on?'Let the white horse sniff at you (E)':'',use:()=>hello()});
 function hello(){const m=ent?.rig?.heroMotion;if(m?.supportsAction?.('nuzzle'))m.startAction('nuzzle');G.petVoice?.('horse');load().then(ok=>{if(!ok||!ent)return;card.show({pic:G.ui?.k?.thumb?.(K.KEY,{size:158,alt:''})||'',title:'It wants to know everything',lines:['It finds '+K.finds(kept().seen)+'. It sniffs at all of it for a long time.','Then it looks up at the signpost, and then at you. Its coat is white as a page on which nobody has written yet.'],buttons:[['come','Come with me'],['on','Not now']]});});}
 function take(){let h=null;const e=ent;write((k,s)=>{if(k.mine)return false;h=H.grantHorse(s,K.KEY,{name:'Keepsake',src:'exclusive',bond:45,extra:{exclusive:'It sniffed at you under the signpost and came along'}});if(!h)return false;k.mine=1;h.lands={};h.colors={...h.colors,page:'000'};G.money?.payReward?.(s,K.GIFT);try{takeAlong(s,h.id,H.alongRoom?.()||1);}catch(x){}});
  if(!h)return;const p={x:e.pos.x,z:e.pos.z,h:e.heading};away();H.reloadHorses?.();G.money?.refreshWallet?.();const mate=H.herd?.().find(a=>H.myHorses[a.idx]?.id===h.id);if(mate){mate.pos.set(p.x,0,p.z);mate.heading=p.h;mate.parts.group.position.set(p.x,W.groundH(p.x,p.z),p.z);mate.parts.group.rotation.y=p.h;}
  card.show({pic:G.ui?.k?.thumb?.(K.KEY,{size:158,alt:''})||'',title:h.name+' goes with you',lines:['Ride through snow, red rock, water, the autumn wood, flowers and the night. Look at the mane after a while!','You find its page under My Horses: Where we have been.'],small:'+'+K.GIFT.c+' coins · +'+K.GIFT.g+' gems',buttons:[['on','Ride on']]});G.sChime?.();G.run('keepsake',{got:true,id:h.id});look();}
 function act(op){if(op==='come')take();else if(op==='look'){const m=mates()[0];if(m!==undefined)open(m);}}

 /* ---- the letter and the mark ---- */
 let shown=false;const look=()=>{shown=ready();};
 W.mapMarkers?.push({x:K.SPOT.x,z:K.SPOT.z,glyph:'🐴',label:'A white horse under the signpost',hidden:()=>!shown});W.miniMarkers?.push({x:K.SPOT.x,z:K.SPOT.z,col:'#ffffff',r:4,hidden:()=>!shown});
 function post(){const s=S.fresh();if(!s)return;letter=!!(s.inbox||[]).some(q=>q.id===K.LETTER.id)||letter;if(!K.ready(kept())||letter||(s.story?.era===2&&(s.story.idx||0)<3)){look();return;}S.sync(s2=>{G.inbox?.push(s2,{id:K.LETTER.id,from:K.LETTER.from,title:K.LETTER.title,body:K.LETTER.body});});letter=true;G.toast?.('A letter from Nell is in your inbox.');look();}

 /* ---- every moment ---- */
 G.on('tick',dt0=>{const dt=Math.min(typeof dt0==='number'?dt0:dt0?.dt||.016,.1);if(!(dt>0)||document.getElementById('load'))return;clock+=dt;if(ent)pose(dt);if(view&&(busy()||!spot(view)))close();
  gone+=dt;if(gone<.5)return;const sec=gone;gone=0;if(document.hidden)return;
  const v=was?dist(was)/sec:0,going=v>K.SLOW&&v<30;was={x:P.pos.x,z:P.pos.z};const lands=going&&!busy()?here():[];
  if(lands.length){const k=kept();for(const l of lands)if(!k.seen?.[l]){if(at===l)stay+=sec;else{at=l;stay=0;}if(stay>=8){write(r=>{(r.seen||={})[l]=1;});stay=0;post();}break;}
   const m=mates();if(m.length){for(const hid of m)for(const l of lands){const by=more[hid]||={};by[l]=(by[l]||0)+sec;}due+=sec;const s=due>=12||m.some(hid=>{const h=H.myHorses.find(q=>q.id===hid);return Object.entries(more[hid]).some(([l,v])=>{const n=h.lands?.[l]||0;return K.PARTS.some(p=>n<p.after&&n+v>=p.after);});});if(s)settle();}}
  if(ready()&&!busy()){const d=dist(K.SPOT);if(d<150&&failed<4&&H.RIG?.()?.ready){if(!body){body={done:false};Promise.resolve(H.breedModels?.get?.(K.KEY)||H.worldLOD?.loadFull?.(K.KEY)||H.breedModels?.load?.(K.KEY)).then(()=>{body.done=true;}).catch(()=>{setTimeout(()=>{body=null;},8000);});load();}if(body?.done&&d<120)put();}else if(d>190)away();}else if(ent&&!ready())away();});
 G.on('interval30',()=>{if(due)settle();post();});G.on('boot',()=>setTimeout(()=>{rec=null;post();},12500));G.on('rebuild',()=>{rec=null;});
 addEventListener('pagehide',()=>{try{settle(true);}catch(e){}});
 G.on('ride',r=>{if(view){r.target=0;r.noJump=true;}});G.on('escape',()=>{if(view){close();return true;}if(card?.mine){card.hide();return true;}});
 G.on('travelGate',()=>{close();return undefined;});
 S.ensure?.(s=>{if(s.keepsake!==undefined)s.keepsake=K.clean(s.keepsake);for(const h of s.horses||[])if(h.breed===K.KEY){h.lands=K.cleanLands(h.lands);const p=K.honest(h.colors?.page,h.lands);if(h.colors&&h.colors.page!==p)h.colors.page=p;}});
 G.quest?.addAch?.({id:'keepsake',icon:'🐴',label:'A page full of roads',desc:'Let Keepsake remember all six lands',v:s=>Math.max(0,...(s.horses||[]).filter(h=>h.breed===K.KEY).map(h=>K.LANDS.filter((l,i)=>K.may(h.lands,'mane',i+1)).length)),goal:6,r:{g:8,c:600}});
 G.keepsake={K,load,kept,post,settle,open,close,here,mates,hello,take,reread(){rec=null;letter=!!(S.fresh()?.inbox||[]).some(q=>q.id===K.LETTER.id);look();},
  /** the button on its card under My Horses */
  chips:h=>h?.breed===K.KEY&&!h.egg?[{k:'kp:open',on:false,l:'Where we have been',t:'Mix what the lands have left on '+(h.name||'it'),i:'sparkle',main:true}]:[],chip:(k,hid)=>open(hid),
  get page(){return page;},get card(){return card;},get ent(){return ent;},get view(){return view;}};
}
