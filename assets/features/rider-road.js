/* The rider's road. Whatever you do with your horses brings your rider a little further, and every step has a present: colours for the name, gestures,
   things for the ranch, two horses that come no other way. It only gives: nothing in the valley asks for the level or is locked by it, nothing runs out,
   and a present that is not opened today waits on the page.   Rules: assets/rider-road/rules.mjs. Save: s.road. */
import * as R from '../rider-road/rules.mjs?v=1';
import {createView,page,picture,words,about,plate} from '../rider-road/page.js?v=1';
import {createPieces,PIECES} from '../rider-road/pieces.js?v=1';
import {createCaster} from '../rider-road/cast.js?v=1';
export const id='rider-road';
export function install(G){
 const S=G.save,DC=G.tables.DECOR_CAT,P=G.horse.player,today=()=>new Date().toDateString(),read=()=>R.clean(S.fresh()?.road);
 for(const k in PIECES)DC[k]={...PIECES[k],price:0,gift:true,mk(){}};
 S.ensure?.(s=>{if(s.road===undefined)s.road={...R.clean({p:R.startPoints(s)})};});
 G.net?.words?.add?.('nameColour',R.NAME_COLOURS.map(c=>c.id));
 let rec=read(),loose=0,deeds=[],timer=0,shown=null,snooze=0,level=R.levelOf(rec.p);
 const title=()=>G.account?.titleOf?.(S.fresh())||'',body=()=>S.fresh()?.rider?.body||'f',name=()=>G.net?.myName?.()||G.account?.name?.()||'Rider';

 /* ---- points ---- */
 /** everything of the last second goes into the save together; `loose` are the points for riding, which come drop by drop */
 function flush(){clearTimeout(timer);timer=0;if(!deeds.length&&loose<1)return 0;const list=deeds,ride=Math.floor(loose);deeds=[];loose-=ride;let got=0;S.sync(s=>{const r=R.clean(s.road);for(const d of list){if(typeof d==='number'){r.p=Math.min(99900,r.p+d);got+=d;}else got+=R.earn(r,d,1,today());}r.p=Math.min(99900,r.p+ride);s.road=r;rec=r;});if(got)view.gain(got);paint();return got;}
 const soon=()=>{if(!timer)timer=setTimeout(flush,1300);},deed=k=>{if(k in R.DEEDS){deeds.push(k);soon();}},feat=k=>{deeds.push(R.FEATS[k]);soon();};
 G.on('dailyEvt',type=>{deed(type);});G.on('missionClaim',()=>{feat('story');});G.on('rideDay',()=>{feat('rideDay');});G.on('showDay',()=>{feat('showDay');});
 G.on('shadowClock',o=>{if(o?.woke)feat('stone');});G.on('oldMine',o=>{if(o?.sung)feat('mine');});G.on('oldMaps',o=>{if(o?.found)feat('oldMap');});
 G.on('interval30',()=>{flush();});addEventListener('pagehide',flush);document.addEventListener('visibilitychange',()=>{if(document.hidden)flush();});

 /* ---- presents ---- */
 /** the present of a step is handed over: in one go with the mark that it was opened, so it can neither be lost nor come twice */
 function unwrap(step){let out=null;S.sync(s=>{const r=R.clean(s.road),g=R.giftOf(step);if(!g||r.got.includes(step)||step>R.levelOf(r.p))return;const have=g.gesture&&G.horse.emoteOwned?.(s,g.gesture);let horse=null,extra=null;
   if(g.horse){horse=G.horse.grantHorse(s,g.horse,{src:'exclusive',bond:35,extra:{exclusive:'A present on your rider’s road'}});if(!horse)return;}
   else if(have){extra={dust:20};G.money.payReward(s,extra);}else if(g.gesture)(s.emotes||={})[g.gesture]=1;
   else if(g.decor){(s.decorShed||=[]).push({id:Math.random().toString(36).slice(2,8),t:g.decor,x:0,z:0,ry:0});const k=pieces.statues[g.decor];if(k)r.st[k]=G.horse.ridden?.()?.id??null;}
   else if(g.r)G.money.payReward(s,g.r);
   r.got.push(step);r.got.sort((a,b)=>a-b);s.road=r;rec=r;out={gift:g,horse,extra};});
  if(!out)return null;G.money.refreshWallet?.();if(out.horse)G.horse.reloadHorses?.();if(out.gift.r?.g||out.gift.horse||out.gift.decor)G.sGem?.();else G.sChime?.();paint();G.ui?.rerender?.('roadPanel');return out;}
 const next=()=>R.waiting(rec)[0]||0;
 function offer(){const l=R.waiting(rec),first=l.length>2&&!rec.got.length;shown={step:l[0]};
  view.show({title:first?'You have a rider level now: '+level:l.length>1?l.length+' presents for you':'Level '+l[0]+'!',text:first?'Everything you have done so far counts. '+l.length+' presents are waiting on your road, one for every level.':l.length>1?'You have come a good way. One for every level.':'A present for you.',buttons:[['open',l.length>1?'Open the first one':'Open it'],['later','Later']]});}
 function opened(o){const g=o.gift,more=R.waiting(rec).length,c=R.nameColour(rec.name);shown={step:g.step,gift:g,horse:o.horse};
  const text=g.horse?o.horse.name+' is waiting in your stable. '+about(g,G):o.extra?'You could do that one already, so there are 20 dust in the parcel as well.':g.decor?about(g,G)+' It lies in the shed.':about(g,G);
  const own=g.name?[['wear','Wear it']]:g.decor?[['place','Set it down']]:g.horse?[['meet','To the stable']]:[];
  view.show({title:words(g,G),text,inside:picture(g,G,{colour:c,body:body(),size:124}),buttons:[...own,...(more?[['open','Next one']]:[]),['later',more||own.length?'Later':'Ride on']]});}
 function act(op){
  if(op==='open'){const l=R.waiting(rec),o=unwrap(l.includes(shown?.step)?shown.step:l[0]);if(o)opened(o);else{view.hide();shown=null;}return;}
  const g=shown?.gift;view.hide();shown=null;snooze=op==='later'&&R.waiting(rec).length?1e9:6;
  if(op==='wear'&&g?.name)colour(g.name);else if(op==='place'&&g?.decor)G.ranchSys.startPlace(g.decor);else if(op==='meet')G.$?.('stableBtn')?.click();}
 function colour(c){if(!R.coloursOf(rec).some(q=>q.id===c))return;S.sync(s=>{const r=R.clean(s.road);r.name=c;s.road=r;rec=r;});pieces.paint();G.sChime?.();G.ui?.rerender?.('roadPanel');}

 /* ---- the pieces for the ranch ---- */
 const caster=createCaster({G});let trying={};
 const pieces=createPieces({G,colour:()=>R.nameColour(rec.name),model});
 function model(kind){if(caster.busy||(trying[kind]||0)>performance.now()||document.hidden)return;const s=S.fresh();if(!s)return;const want=rec.st[pieces.statues[kind]],h=s.horses.find(q=>q.id===want)||G.horse.ridden?.()||s.horses[0];if(!h)return;trying[kind]=performance.now()+25e3;pieces.write(kind,h.name);
  caster.cast(h).then(l=>{if(l?.length)pieces.setCast(kind,l,h.name);});}
 /** somebody else shall stand model */
 function pose(kind){const h=G.horse.ridden?.();if(!h)return;const k=pieces.statues[kind];S.sync(s=>{const r=R.clean(s.road);r.st[k]=h.id;s.road=r;rec=r;});trying[kind]=0;G.toast?.(h.name+' stands very still for a moment.');model(kind);}
 const near={kind:'roadstatue',id:'road_statue',x:0,z:0,g:null,reach:4.4,label:()=>'',use(){}};let statue=null;
 near.label=()=>{const h=G.horse.ridden?.();return statue&&h&&!G.course?.get?.()&&rec.st[pieces.statues[statue.d.t]]!==h.id?'Make it look like '+h.name+' (E)':'';};near.use=()=>{if(statue)pose(statue.d.t);};G.world.addThing?.(near);
 function statues(){statue=null;let best=5;for(const o of G.ranchSys?.decorObjs||[])if(o.d.t in pieces.statues){const d=Math.hypot(o.d.x-P.pos.x,o.d.z-P.pos.z);if(d<best){best=d;statue=o;}}near.x=statue?statue.d.x:0;near.z=statue?statue.d.z:-9999;}
 /* a present is never sold: taken off the ground it lies in the shed again */
 G.on('decorRemoved',d=>{if(!DC[d?.t]?.gift)return;S.sync(s=>{(s.decorShed||=[]).push({id:d.id,t:d.t,x:d.x,z:d.z,ry:d.ry||0});});G.toast?.('A present is never sold. '+DC[d.t].label+' lies in the shed again.');});

 /* ---- the name of a friend, in the colour the friend has chosen ---- */
 G.on('netPos',(payload,s)=>{const c=R.clean(s?.road).name;if(c!=='cream')payload.nc=c;});
 G.on('remote',(m,r)=>{if(!r)return;const c=m?.nc||'cream';if((r.nc||'cream')===c)return;r.nc=c;r.ink=R.nameColour(c);G.net?.retag?.(r);});

 /* ---- the badge, the card, the page ---- */
 const view=createView({G,onOpen:()=>openPage(),onAct:act});
 const begun=()=>S.fresh()?.story?.era===2;let started=false;
 function paint(){const p=R.progress(rec.p);if(p.level>level){level=p.level;snooze=Math.min(snooze,2);G.sChime?.();}view.level(p,R.waiting(rec).length,started);}
 function openPage(){view.hide();shown=null;flush();G.ui?.open?.('roadPanel');}
 G.ui?.panel?.({id:'roadPanel',title:'Rider level',render:()=>page(G,rec,{name:name(),title:title(),body:body()})});
 G.ui?.action?.('road',a=>{const [op,arg]=a||[];if(op==='open'||op==='next'){const step=op==='open'?+arg:next(),o=unwrap(step);if(o){G.hidePanels?.();G.seFrame?.settle?.();setTimeout(()=>opened(o),60);}}else if(op==='colour')colour(arg);else if(op==='title'){G.hidePanels?.();G.ui.openShop('prestige');}else openPage();});
 G.on('escape',()=>{if(!view.on)return;act('later');return true;});
 const quiet=()=>!document.getElementById('load')&&!document.hidden&&!G.input?.blocked?.()&&!G.course?.get?.()&&!G.course?.drillActive?.()&&!G.raceTogether?.busy&&!G.rideDays?.state&&!G.showDay?.state&&!G.photoStudio?.on&&!G.valleyTales?.busy&&!G.valleyTales?.filming&&!G.foalTale?.busy&&!G.oldMine?.mine?.on&&!G.shadowClock?.moment&&!G.dialogue?.active&&!G.tackSummon?.ceremony?.active&&!G.airSchool?.on&&!P.flying&&!(P.y>.2)&&Math.abs(P.speed)<7&&
  !/\b(se-ov-open|se-screen-open|se-frame-open|se-char-open|dialogue-open|hm-card|hm-film|sc-card|sc-rest|rd-card|vt-film|om-film|calm-ask)\b/.test(document.body.className)&&!document.querySelector('#wrCard.on,#calmAsk.on,#seChar.on');
 let slow=0,calm=0;
 G.on('lighting',dt=>{dt=Math.min(dt||0,.1);if(!(dt>0))return;pieces.tick(dt);if(!P.onFoot&&!P.flying&&Math.abs(P.speed)>.6&&!document.hidden)loose+=R.RIDE*dt;slow-=dt;if(slow>0)return;const step=.5-slow;slow=.5;statues();
  if(!started){started=begun()&&!document.getElementById('load');if(!started)return;document.body.classList.toggle('rr-still',!!S.fresh()?.a11y?.motion);paint();}
  if(loose>=5)flush();
  if(view.on){if(P.speed>7&&!shown?.gift){view.hide();shown=null;snooze=20;}return;}if(snooze>0){snooze-=step;return;}
  if(!next()||!quiet()){calm=0;return;}calm+=step;if(calm>4){calm=0;offer();}});
 const api={rules:R,NAME_COLOURS:R.NAME_COLOURS,DEEDS:R.DEEDS,open:openPage,get rec(){return rec;},get level(){return level;},flush,unwrap,offer,act,colour,pieces,caster,view,pose,quiet,plate};G.riderRoad=api;return api;
}
