/* Feature package 'two-skies': the mare who is only seen when the sun goes and the stallion who is only seen when it comes. Two letters
   of the almanac-keeper, two marks on the map, two meetings (assets/two-skies/stage.js, fetched when somebody comes near at the right
   hour), and the moment in which the two see each other for the first time. Their foal is a line in features/horse-roster.js.
   No clock runs out, nothing can be lost, and it can be tried again on every day. Save: s.skies. */
import * as K from '../two-skies/plan.mjs?v=1';
import {takeAlong} from '../families/plan.mjs?v=1';
export const id='two-skies';
export function install(G){
 const S=G.save,W=G.world,H=G.horse,P=H?.player;if(!P||!W?.addThing||!H?.standing)return;
 let stage=null,card=null,left={},coming=null,failed=0,slow=0,rec=null,ready={},rest=null,meet=null,stood=0,clock=0;
 const kept=()=>rec||=K.clean(S.fresh()?.skies),write=fn=>{let r=null;S.sync(s=>{const k=K.clean(s.skies);if(fn(k,s)===false)return;s.skies=k;r=k;});if(r)rec=r;return r;};
 const day=()=>G.time?.dayT?.()??.5,dist=(x,z)=>Math.hypot(P.pos.x-x,P.pos.z-z),hyp=Math.hypot;
 /* the photo studio is not in this list: the world stands still in there, and she may have her picture taken */
 const busy=()=>!!(G.course?.get?.()||G.course?.drillActive?.()||G.raceTogether?.busy||G.rideDays?.state||G.showDay?.state||G.valleyTales?.busy||G.valleyTales?.filming||G.foalTale?.busy||G.tackSummon?.ceremony?.active||G.worldPkg?.vehicle?.()||G.roundup?.isActive?.()||G.oldMine?.mine?.on||G.oldMine?.mine?.busy||P.flying);
 const START={mare:{x:K.WALK[0][0],z:K.WALK[0][1],when:K.DUSK,is:K.isDusk,key:K.MARE},stallion:{x:K.RUN[0][0],z:K.RUN[0][1],when:K.DAWN,is:K.isDawn,key:K.STALLION}};

 /* ---- fetched when needed ---- */
 const load=()=>stage?Promise.resolve(stage):coming||=Promise.all([import('../two-skies/stage.js?v=1'),import('../shadow-clock/card.js?v=old-mine-1')]).then(([s,c])=>{card=c.createCard({G,onAct:act,onStop:()=>endRest(true)});return stage=s.createStage({G,onTouch,onSeen,onGone:kind=>{left[kind]=true;}});}).catch(e=>{console.warn('two skies',e);failed++;return null;}).finally(()=>{coming=null;});
 /** its own coat first, never a borrowed one */
 const body=key=>ready[key]||=Promise.resolve(H.breedModels?.get?.(key)||H.worldLOD?.loadFull?.(key)||H.breedModels?.load?.(key)).then(()=>{ready[key].done=true;}).catch(()=>{setTimeout(()=>{delete ready[key];},8000);});

 /* ---- what is seen, given and remembered ---- */
 function onSeen(kind){const k=kind==='mare'?'dusk':'dawn';if(!kept()[k])write(r=>{r[k]=1;});}
 function onTouch(kind,at,share){const mare=kind==='mare';let h=null,along=false;
  write((r,s)=>{if(r[kind])return false;h=H.grantHorse(s,mare?K.MARE:K.STALLION,{name:mare?'Eventide':'Daystar',src:'exclusive',bond:Math.round(35+25*share),extra:{sex:mare?'f':'m',exclusive:mare?'She came to you when the first star was out':'He ran with you until the sun was up'}});if(!h)return false;r[kind]=1;r[mare?'dusk':'dawn']=1;G.money?.payReward?.(s,K.GIFT);try{along=takeAlong(s,h.id,H.alongRoom?.()||1);}catch(e){}});
  if(!h)return;H.reloadHorses?.();G.money?.refreshWallet?.();const mate=H.herd?.().find(a=>H.myHorses[a.idx]?.id===h.id);if(mate){mate.pos.set(at.x,0,at.z);mate.heading=at.h;mate.parts.group.position.set(at.x,W.groundH(at.x,at.z),at.z);mate.parts.group.rotation.y=at.h;}
  const both=kept().mare&&kept().stallion,pic=G.ui?.k?.thumb?.(h.breed,{size:158,alt:''})||'';
  card?.show({pic,title:h.name+' goes home with you',lines:[mare?'She is quiet, and so are you. That was all she was waiting for.':share>.6?'Side by side, the whole way! Nobody ever did that before.':'He does not mind who was first. He ran with somebody, that is all he wanted.',...(both?['Now you have the evening and the morning. Be on your meadow with both of them when the sun goes down or comes up.']:[])],small:'+'+K.GIFT.c+' coins · +'+K.GIFT.g+' gems',buttons:[['on','Ride on']]});G.sChime?.();G.run('twoSkies',{got:kind,id:h.id});look();}

 /* ---- waiting for the right hour ---- */
 function startRest(kind){if(rest||busy())return;const want=START[kind].when.rest,left=((want-day())%1+1)%1;load().then(st=>{if(!st||rest)return;body(START[kind].key);rest={left,gone:0,kind};G.riding?.lock?.('two-skies',true);card.rest(kind==='mare'?'You wait for the evening':'You wait for the morning');st.clearSky();});}
 function endRest(){if(!rest)return;rest=null;G.riding?.lock?.('two-skies',false);card?.rest('');}
 function restTick(dt){const step=Math.min(rest.left,dt*Math.min(.085,.006+rest.gone*1.1,.004+rest.left*1.1));rest.left-=step;rest.gone+=step;G.time.setDay(day()+step-dt/480);if(busy()||rest.left<=1e-5)endRest();}
 for(const [kind,o] of Object.entries(START))W.addThing({kind:'sky'+kind,id:'sky_'+kind,x:o.x,z:o.z,g:null,reach:7,label:()=>known(kind)&&!kept()[kind]&&!rest&&!stage?.on&&(left[kind]||!o.is(day()))&&!busy()?(kind==='mare'?'Wait here for the evening (E)':'Wait here for the morning (E)'):'',use:()=>startRest(kind)});

 /* ---- letters and marks ---- */
 let letters={};const known=kind=>kind==='mare'?!!(kept().dusk||letters['sky-mare']):!!(kept().dawn||letters['sky-stallion']);
 function readLetters(s){letters={};for(const l of s?.inbox||[])if(/^sky-/.test(l.id))letters[l.id]=1;if(s?.skies?.mare)letters['sky-stallion']=1;}
 function post(){const s=S.fresh();if(!s||(s.story?.era===2&&(s.story.idx||0)<3))return;const l=K.letterDue(s,kept());if(!l){readLetters(s);return;}if(!(s.inbox||[]).some(q=>q.id===l.id)&&!(l.id==='sky-mare'?kept().dusk:kept().dawn)){S.sync(q=>{G.inbox?.push(q,{id:l.id,from:l.from,title:l.title,body:l.body});});G.toast?.('A letter from Wick the Almanac-Keeper is in your inbox.');}readLetters(S.fresh());look();}
 const marks={mare:{x:START.mare.x,z:START.mare.z,glyph:'🌙',label:'A mare in the evening'},stallion:{x:START.stallion.x,z:START.stallion.z,glyph:'☀️',label:'A stallion in the morning'}},dots={mare:{x:START.mare.x,z:START.mare.z,col:'#c3b0ff',r:4},stallion:{x:START.stallion.x,z:START.stallion.z,col:'#ffce6a',r:4}};let shown={};
 for(const k of ['mare','stallion']){marks[k].hidden=dots[k].hidden=()=>!shown[k];W.mapMarkers?.push(marks[k]);W.miniMarkers?.push(dots[k]);}
 function look(){for(const k of ['mare','stallion'])shown[k]=known(k)&&!kept()[k];}

 /* ---- the evening and the morning see each other ---- */
 const own=key=>H.herd?.().find(e=>H.myHorses[e.idx]?.breed===key&&!H.myHorses[e.idx].foal&&e.rig&&e.parts.group.visible&&e.sky==null&&!e.called)||null,act2=(e,k)=>{const m=e.rig?.heroMotion;if(m?.supportsAction?.(k))m.startAction(k);};
 /** at home: the yard and the big pasture, that is where Marta can see them */
 const home=p=>p.x>-114&&p.x<44&&p.z>-58&&p.z<58;
 function tryMeet(){const k=kept();if(meet||k.met||!k.mare||!k.stallion||busy()||stood<1.6||!(K.isDusk(day())||K.isDawn(day()))||G.input?.blocked?.()||card?.on||!home(P.pos))return;const a=own(K.MARE),b=own(K.STALLION);if(!a||!b||a.play||b.play||!home(a.pos)||!home(b.pos)||dist(a.pos.x,a.pos.z)>42||dist(b.pos.x,b.pos.z)>42)return;meet={a,b,t:0,step:'see',left:2.2};act2(a,'look');act2(b,'toss');G.beep?.(440,442,1.4,'sine',.03);G.beep?.(659.25,660,1.4,'sine',.03,.3);load();}
 function meetTick(dt){const {a,b}=meet,herd=H.herd(),end=()=>{for(const e of [a,b]){e.play=null;e.rest=5;e.tx=e.pos.x;e.tz=e.pos.z;}meet=null;};if(!herd.includes(a)||!herd.includes(b)||busy()||(P.speed||0)>4){end();return;}
  const dx=b.pos.x-a.pos.x,dz=b.pos.z-a.pos.z,gap=hyp(dx,dz)||.01,ux=dx/gap,uz=dz/gap,to=(e,s)=>{const w=Math.atan2(ux*s,uz*s)-e.heading;e.heading+=Math.atan2(Math.sin(w),Math.cos(w))*Math.min(1,dt*2.6);};meet.left-=dt;
  const stand=e=>{e.play={speed:0};e.rest=.4;e.graze=0;e.tx=e.pos.x;e.tz=e.pos.z;};
  if(meet.step==='see'){stand(a);stand(b);to(a,1);to(b,-1);if(meet.left<=0){meet.step='go';meet.left=30;}}
  else if(meet.step==='go'){if(gap<2.75||meet.left<=0){meet.step='touch';meet.left=4.2;act2(a,'nuzzle');setTimeout(()=>act2(b,'nuzzle'),420);[293.66,440,587.33,880].forEach((f,i)=>G.beep?.(f,f*1.002,2,'triangle',.035,i*.18));return;}for(const [e,s] of [[a,1],[b,-1]]){e.play={speed:gap>9?2.6:1.3};e.rest=0;e.graze=0;e.tx=e.pos.x+ux*s*Math.min(3,gap/2);e.tz=e.pos.z+uz*s*Math.min(3,gap/2);}}
  else{stand(a);stand(b);to(a,1);to(b,-1);if(meet.left<=0){end();write((r,s)=>{r.met=1;G.money?.payReward?.(s,K.GIFT);});G.money?.refreshWallet?.();
   card?.show({pic:G.ui?.k?.thumb?.(K.MARE,{size:158,alt:''})||'',title:'Evening and morning',lines:['One is only there when the sun goes, the other when it comes. Today they stood nose to nose on your meadow.','Marta watched from the barn. She says that a foal of these two would have both skies in its coat.'],small:'+'+K.GIFT.c+' coins · +'+K.GIFT.g+' gems',buttons:[['on','How lovely'],['barn','Go to the foaling barn']]});G.run('twoSkies',{met:true});}}}
 function act(op){if(op==='barn')G.ui?.open?.('breedPanel');}

 /* ---- every moment ---- */
 G.on('tick',(dt0,t0)=>{const dt=Math.min(typeof dt0==='number'?dt0:dt0?.dt||.016,.1);if(!(dt>0)||document.getElementById('load'))return;clock+=dt;stood=Math.abs(P.speed||0)<.4?stood+dt:0;
  if(rest)restTick(dt);if(stage?.on)stage.tick(dt,busy());if(meet)meetTick(dt);
  slow-=dt;if(slow>0)return;slow=.5;const t=day(),k=kept();if(document.hidden)return;
  if(!stage?.on&&!busy())for(const [kind,o] of Object.entries(START)){if(left[kind]&&!o.is(t))left[kind]=false;   // who was left behind has gone for this evening, and is there again on the next
   if(k[kind]||left[kind]||failed>3)continue;const d=dist(o.x,o.z),near=t>o.when.from-.06&&t<o.when.to;
   if(d<330&&near&&H.RIG?.()?.ready){load();body(o.key);}
   if(stage&&d<240&&o.is(t)&&t<o.when.to-.012&&ready[o.key]?.done&&!G.rideDays?.alone){stage.put(kind);break;}}
  if(k.mare&&k.stallion&&!k.met){if(!stage&&!coming&&failed<4&&(K.isDusk(t)||K.isDawn(t)))load();tryMeet();}});
 G.on('interval30',()=>post());G.on('boot',()=>setTimeout(()=>{rec=null;post();look();},11000));G.on('rebuild',()=>{rec=null;});
 G.on('ride',r=>{if(rest){r.target=0;r.noJump=true;}});G.on('escape',()=>{if(rest){endRest();return true;}if(card?.mine){card.hide();return true;}});
 G.on('travelGate',()=>{if(stage?.on)stage.drop();return undefined;});
 S.ensure?.(s=>{if(s.skies!==undefined)s.skies=K.clean(s.skies);});
 G.quest?.addAch?.({id:'twoskies',icon:'🌙',label:'Both skies',desc:'Bring home the mare of the evening and the stallion of the morning',v:s=>(s.skies?.mare?1:0)+(s.skies?.stallion?1:0),goal:2,r:{g:6,c:400}});
 G.twoSkies={K,load,kept,post,startRest,reread(){rec=null;readLetters(S.fresh());look();},get stage(){return stage;},get card(){return card;},get resting(){return !!rest;},get meeting(){return meet;}};
}
