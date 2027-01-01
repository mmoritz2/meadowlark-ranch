/* Feature package 'guests': the horse of the month. Every month another horse is a guest of the Blossom Inn and stands across the square;
   for every day on which somebody rides a little, a horseshoe is hung up over it, and with ten of them it comes home with you. Rules and
   words: assets/guests/plan.mjs, notes.mjs; the stable: stable.js; the guest book: page.js. All of it is fetched when somebody is near.
   Save: s.guests. Nothing here costs anything, nothing runs out, and every guest is back in its month next year. */
import * as K from '../guests/plan.mjs?v=1';
import {takeAlong} from '../families/plan.mjs?v=1';
export const id='guests';
export function install(G){
 const S=G.save,W=G.world,H=G.horse,P=H?.player,T=G.THREE;if(!P||!W?.addThing||!H?.standing)return;
 let stable=null,page=null,card=null,coming=null,failed=0,rec=null,clock=0,slow=0,up=0,was=null,metres=0,day='',month=0,open=false,bodies={},lamp=null,fresh=new Set();
 const horses=[null,null],cols=[[],[]];let asked=/[?&]qa\b/.test(location.search)&&+(/[?&]guest=(\d{1,2})\b/.exec(location.search)||[])[1]||0;
 const kept=()=>rec||=K.clean(S.fresh()?.guests),today=()=>G.time.dateKey(),thisMonth=()=>asked>=1&&asked<=12?asked:new Date().getMonth()+1;
 const far=()=>Math.hypot(P.pos.x-K.PLACE.x,P.pos.z-K.PLACE.z),note=(f,sec,v,late=0)=>G.beep?.(f,f*1.002,sec,'triangle',v,late);
 const busy=()=>!!(G.course?.get?.()||G.course?.drillActive?.()||G.raceTogether?.busy||G.rideDays?.state||G.showDay?.state||G.valleyTales?.busy||G.valleyTales?.filming||G.foalTale?.busy||G.tackSummon?.ceremony?.active||G.worldPkg?.vehicle?.()||G.roundup?.isActive?.()||G.house?.on||G.skyIsles?.on||G.oldMine?.mine?.on||document.body.classList.contains('fr-play')||P.flying);
 const row=key=>G.tables.BREEDS3.find(b=>b[0]===key),name=m=>K.of(m).name;
 const words=()=>page?Promise.resolve(page):import('../guests/page.js?v=1').then(p=>page||=p.createPage({act,now:()=>({rec:kept(),month,day,metres})}));
 const load=()=>stable?Promise.resolve(stable):coming||=Promise.all([import('../guests/stable.js?v=1'),import('../shadow-clock/card.js?v=old-mine-1'),words()]).then(async([m,c])=>{card||=c.createCard({G,onAct:()=>{}});const made=await m.buildStable(G);made.root.visible=made.live.visible=false;G.scene.add(made.root,made.live);show(made);
   await Promise.resolve(Promise.all([G.programWarmup?.soon?.(made.root,6000,{files:true}),G.programWarmup?.soon?.(made.live,6000)])).catch(()=>{});made.root.visible=made.live.visible=true;W.followCamera?.register?.(made.root);
   lamp=G.lampLight?.lamp?.('#ffb56a',0,13,1.6)||null;if(lamp){lamp.name='Guest stable | lamp';lamp.position.set(K.PLACE.x,made.y+2.3,K.PLACE.z-1.7);G.scene.add(lamp);}stable=made;return made;}).catch(e=>{console.warn('guest stable',e);failed++;return null;}).finally(()=>{coming=null;});

 /* ---- the boards and the shoes ---- */
 function show(s=stable){if(!s)return;const at=K.stands(kept(),month);for(const i of [0,1]){const m=at[i];if(m)s.set(i,{big:name(m),small:K.ready(kept(),m)?'would like to go home with you':'our guest in '+K.MONTHS[m-1],n:K.shoes(kept(),m),fresh:fresh.delete(m)});
   else{const next=month%12+1;s.set(i,i||K.got(kept(),next)?{big:'The Blossom Inn',small:'rooms for horses, with breakfast',n:0}:{big:name(next),small:'comes in '+K.MONTHS[next-1],n:0});}}}
 /** far enough for today: one horseshoe more for everybody who stands there */
 function hang(){let got=[];S.sync(s=>{const r=K.ride(s.guests,month,day);got=r.fresh;if(!got.length)return;s.guests=r.rec;rec=r.rec;});if(!got.length)return;
  const m=got[0],n=K.shoes(kept(),m),full=got.filter(q=>K.ready(kept(),q));for(const q of got)fresh.add(q);if(stable&&far()<60)show();[784,988,1175].forEach((f,i)=>note(f,.5,.035,i*.09));
  G.toast?.(full.length?'All ten horseshoes are hanging! '+name(full[0])+' would like to go home with you.':got.length>1?'New horseshoes for '+name(got[0])+' and '+name(got[1])+'.':'A new horseshoe for '+name(m)+': '+n+' of '+K.SHOES+'.');G.run('guests',{months:got});}

 /* ---- who stands there ---- */
 function put(i,m){const g=K.of(m),r=row(g.key);if(!r)return;const o=r[7]||{},h={id:-841-m,name:g.name,breed:g.key,colors:{body:r[5],mane:r[6]},coat:o.coat||null,glow:true,horn:false,wings:false,dragon:false,foal:false,bond:0,stats:{speed:9,stamina:9,jump:9,accel:9,agility:9}},p=K.at(i),e=H.standing.make(h),body=e.parts.group;Object.assign(e,{h,month:m,pos:new T.Vector3(p.x,0,p.z),heading:p.h,home:p.h,phase:i*2,next:5+i*4,still:false});body.name='Guest of the month | '+g.name;body.rotation.order='YXZ';body.visible=false;horses[i]=e;}
 function away(i){const e=horses[i];if(!e)return;H.standing.away(e);horses[i]=null;for(const c of cols[i]){const k=W.colliders.indexOf(c);if(k>=0)W.colliders.splice(k,1);}cols[i]=[];}
 function pose(i,dt){const e=horses[i],A=G.anim,d=Math.hypot(P.pos.x-e.pos.x,P.pos.z-e.pos.z),m=e.rig?.heroMotion,you=Math.atan2(P.pos.x-e.pos.x,P.pos.z-e.pos.z),turn=d<8?Math.max(-.22,Math.min(.22,Math.atan2(Math.sin(you-e.home),Math.cos(you-e.home))*.25)):0;
  e.heading+=(e.home+turn-e.heading)*Math.min(1,dt*1.2);e.phase+=dt*1.2;A.animateHorse(e.parts,e.phase,.05,A.gaitFor(0),true,clock+i*3,0,dt);H.dressWithRig(e,e.parts,e.h.colors,{inTurn:true,breed:e.h.breed,coat:e.h.coat,seed:e.h.id});A.tickRig(e,0,dt,clock+i*3,0);
  const g=e.parts.group,was=g.visible;g.visible=!!e.rig&&!e.rigStandIn;g.position.set(e.pos.x,W.groundH(e.pos.x,e.pos.z),e.pos.z);g.rotation.y=e.heading;
  if(g.visible&&!was&&!cols[i].length)for(const q of [.55,-.55]){const c={x:e.pos.x+Math.sin(e.home)*q,z:e.pos.z+Math.cos(e.home)*q,r:.46,onFoot:true};cols[i].push(c);W.colliders.push(c);}
  if(d<9&&!e.saw){e.saw=true;e.next=6;if(m?.supportsAction?.('look'))m.startAction('look');}if(d>26)e.saw=false;
  if(d<40&&g.visible&&(e.next-=dt)<0){e.next=8+Math.random()*9;const a=['toss','graze','paw','look','graze'][Math.random()*5|0];if(!e.acting&&m?.supportsAction?.(a))m.startAction(a);}}
 const body=key=>bodies[key]||=(()=>{const b={done:false};Promise.resolve(H.breedModels?.get?.(key)||H.worldLOD?.loadFull?.(key)||H.breedModels?.load?.(key)).then(()=>{b.done=true;}).catch(()=>{setTimeout(()=>{delete bodies[key];},8000);});return b;})();
 function people(d){const at=open?K.stands(kept(),month):[0,0];if(G.small&&at[0]&&at[1])at[K.ready(kept(),at[1])&&!K.ready(kept(),at[0])?0:1]=0;   // a phone carries one guest at a time, the one that is packed first
  for(const i of [0,1]){const m=at[i],e=horses[i];if(e&&(e.month!==m||d>170))away(i);if(m&&!horses[i]&&d<115&&stable&&body(K.of(m).key).done)put(i,m);}}

 /* ---- the book ---- */
 const nearer=d=>d<4&&!W.npcList?.some(e=>!e.quiet&&e.def?.id!=='cw_rosa'&&Math.hypot(P.pos.x-e.g.position.x,P.pos.z-e.g.position.z)<d);   // Bo stands close by: whoever is nearer is spoken to; Rosa only walks past
 for(const i of [0,1])W.addThing({kind:'guest',id:'guest_'+(i+1),x:1e6,z:1e6,g:null,reach:3.7,use:()=>read(i),
  label:()=>{const m=K.stands(kept(),month)[i];return !stable||!m||busy()||page?.on||card?.on?'':K.ready(kept(),m)?name(m)+' would like to come with you (E)':'Say hello to '+name(m)+' (E)';},
  tick(dt,t,d){const on=open&&stable&&K.stands(kept(),month)[i];t.x=on?K.at(i).x:1e6;t.z=on?K.at(i).z-.9:1e6;t.first=!!on&&nearer(d);}});
 W.addThing({kind:'guest',id:'guest_book',x:K.BOOK.x,z:K.BOOK.z,g:null,reach:3.2,tick(dt,t,d){t.first=!!stable&&open&&nearer(d)&&!K.stands(kept(),month).some(Boolean);},label:()=>!stable||!open||busy()||page?.on||card?.on||K.stands(kept(),month).some(Boolean)?'':'Look into the guest book (E)',use:()=>book(month)});
 function read(i){const m=K.stands(kept(),month)[i],e=horses[i],a=e?.rig?.heroMotion;if(!m)return;if(a?.supportsAction?.('nuzzle'))a.startAction('nuzzle');G.petVoice?.('horse');setTimeout(()=>book(m),e?520:0);}
 function book(m=month){if(busy()||G.input?.blocked?.()&&!page?.on)return;return words().then(p=>{G.hidePanels?.();card?.hide?.();G.riding?.lock?.('guests',true);p.show(m);return p;}).catch(e=>{console.warn('guest book',e);});}
 function close(){if(!page?.on)return;page.close();G.riding?.lock?.('guests',false);}
 function act(op,m){if(op==='close')close();else if(op==='take')take(m);}
 function take(m){const i=K.stands(kept(),month).indexOf(m);if(i<0||!K.ready(kept(),m))return;const g=K.of(m),e=horses[i],p=e?{x:e.pos.x,z:e.pos.z,h:e.heading}:K.at(i);let h=null;
  S.sync(s=>{const r=K.take(s.guests,m);if(!r)return;h=H.grantHorse(s,g.key,{name:g.name,src:'exclusive',bond:45,noName:true,extra:{exclusive:'A guest of the Blossom Inn in '+K.MONTHS[m-1]+' who stayed with you'}});if(!h)return;s.guests=r;G.money?.payReward?.(s,K.GIFT);try{takeAlong(s,h.id,H.alongRoom?.()||1);}catch(x){}});
  close();if(!h){G.toast?.('There is no room for another horse on your ranch yet. '+g.name+' will wait for you.');return;}rec=null;away(i);show();H.reloadHorses?.();G.money?.refreshWallet?.();
  const mate=H.herd?.().find(a=>H.myHorses[a.idx]?.id===h.id),to={x:p.x+Math.sin(p.h)*1.2,z:p.z-2.6};if(mate){mate.pos.set(to.x,0,to.z);mate.heading=p.h;mate.parts.group.position.set(to.x,W.groundH(to.x,to.z),to.z);mate.parts.group.rotation.y=p.h;}
  load().then(()=>card?.show({pic:G.ui?.k?.thumb?.(g.key,{size:158,alt:''})||'',title:g.name+' goes home with you',lines:['“'+K.NOTES[m-1][9]+'”','That is the last page in the guest book. The ten horseshoes came along, and you will find '+g.name+' under My Horses.'],small:'+'+K.GIFT.c+' coins · +'+K.GIFT.g+' gems',buttons:[['on','Ride on']]}));G.sChime?.();G.run('guests',{got:m,id:h.id});}

 /* ---- the letter and the mark ---- */
 function post(){const s=month?S.fresh():null;if(!s)return;const l=K.letter(month,new Date().getFullYear()),has=(s.inbox||[]).some(q=>/^guest-/.test(q.id));
  open=has||!!kept().w||Object.keys(kept().m).length>0;if(s.story?.era===2&&(s.story.idx||0)<3)return;const w=new Date().getFullYear()+'-'+month;if(kept().w===w||(s.inbox||[]).some(q=>q.id===l.id)){open=true;return;}
  S.sync(q=>{q.guests=rec={...K.clean(q.guests),w};if(!K.got(rec,month))G.inbox?.push(q,{id:l.id,from:l.from,title:l.title,body:l.body});});open=true;if(K.got(kept(),month))return;G.toast?.('A letter from the Blossom Inn is in your inbox.');}
 W.mapMarkers?.push({x:K.PLACE.x,z:K.PLACE.z,glyph:'🐴',label:'The guest of the month',hidden:()=>!open});W.miniMarkers?.push({x:K.PLACE.x,z:K.PLACE.z-1,col:'#e6b04a',r:4,hidden:()=>!open});

 /* ---- every moment ---- */
 const soft=(a,b,v)=>{const k=Math.max(0,Math.min(1,(v-a)/(b-a)));return k*k*(3-2*k);};
 G.on('tick',dt0=>{const dt=Math.min(typeof dt0==='number'?dt0:dt0?.dt||.016,.1);if(!(dt>0)||document.getElementById('load'))return;clock+=dt;up+=dt;for(const i of [0,1])if(horses[i])pose(i,dt);if(page?.on&&busy())close();
  const near=far();if(stable&&near<45)stable.tick(dt);
  if(was&&!G.onFoot?.on&&!G.house?.on){const q=Math.hypot(P.pos.x-was.x,P.pos.z-was.z);if(q<3)metres+=q;}(was||={}).x=P.pos.x;was.z=P.pos.z;
  slow-=dt;if(slow>0)return;slow=.5;const now=today(),m=thisMonth();if(now!==day||m!==month){if(day&&now!==day)metres=0;day=now;if(m!==month){month=m;if(up>20)post();}show();}
  if(open&&metres>=K.WAY&&!busy()&&!K.done(kept(),month,day))hang();
  if(document.hidden||failed>3)return;if(open&&!stable&&(near<75||near<190&&up>25)&&H.RIG?.()?.ready)load();if(stable){if(near<90)stable.plant();if(fresh.size&&near<60)show();people(near);if(lamp){const t=G.time?.dayT?.()??.5,k=Math.max(soft(.80,.87,t),1-soft(.125,.18,t));lamp.intensity=near<110?k*8.5:0;}}});
 G.on('interval30',post);G.on('boot',()=>setTimeout(()=>{rec=null;month=thisMonth();day=today();post();show();},13500));G.on('rebuild',()=>{rec=null;show();});
 G.on('ride',r=>{if(page?.on){r.target=0;r.noJump=true;}});G.on('escape',()=>{if(page?.on){close();return true;}if(card?.mine){card.hide();return true;}});G.on('travelGate',()=>{close();return undefined;});
 S.ensure?.(s=>{if(s.guests!==undefined)s.guests=K.clean(s.guests);});
 const home=s=>Object.values(K.clean(s.guests).m).filter(r=>r.got).length;
 G.quest?.addAch?.({id:'guest_one',icon:'🐴',label:'A guest who stayed',desc:'Hang up ten horseshoes for a guest of the Blossom Inn and take it home',v:home,goal:1,r:{g:4,c:300}});
 G.quest?.addAch?.({id:'guest_year',icon:'🌟',label:'A whole year of guests',desc:'Take home the guests of all twelve months',v:home,goal:12,r:{g:20,c:2000}});
 G.guests={K,load,kept,book,close,take,read,post,hang,show,reread(){rec=null;month=thisMonth();day=today();post();show();},set month(m){asked=month=m;show();},get month(){return month;},get metres(){return metres;},set metres(v){metres=v;},get stable(){return stable;},get horses(){return horses;},get page(){return page;},get card(){return card;},get open(){return open;}};
}
