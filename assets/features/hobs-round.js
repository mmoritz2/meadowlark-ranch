/* Feature package 'hobs-round': sixty small things from ten houses that are gone, twenty-four chests that are on no map, ten places to sit down.
   What there is and what it brings: assets/hobs-round/{houses,rules}.mjs, where: places.mjs, the little models: things.js. Save: s.hobRound. */
import * as R from '../hobs-round/rules.mjs?v=1';
import {THINGS,HOUSES} from '../hobs-round/houses.mjs?v=1';
import {PLACES} from '../hobs-round/places.mjs?v=ribbon-new-1';
import {createCard,page,words} from '../hobs-round/page.js?v=1';
import {createStops} from '../hobs-round/stops.js?v=1';
export const id='hobs-round';
export function install(G){
 const S=G.save,W=G.world,P=G.horse?.player,T=G.THREE;if(!P||!W)return;let kit=null,loading=null,failed=0,slow=0,glint=null,lift=null,fresh=0;const pick={};
 S.ensure?.(s=>{if(s.hobRound!==undefined)s.hobRound=R.clean(s.hobRound);});let rec=R.clean(S.fresh()?.hobRound);
 const card=createCard({onAct:op=>{card.hide();if(op==='book')openPage();}});
 const free=()=>!G.input?.blocked?.()&&!G.course?.get?.()&&!G.course?.drillActive?.()&&!G.rideDays?.state&&!G.showDay?.state&&!G.photoStudio?.on&&!G.oldMine?.mine?.on&&!G.oldMaps?.dig?.on&&!G.shadowClock?.moment&&!P.flying&&!(P.y>.2);

 /* ---- the things in the land: made when somebody comes near, one at a time ---- */
 const load=()=>kit?Promise.resolve(kit):loading||=import('../hobs-round/things.js?v=1').then(m=>{kit=m.createThings(T);
   const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,246,214,1)');g.addColorStop(.12,'rgba(255,236,180,.75)');g.addColorStop(.4,'rgba(255,220,140,.14)');g.addColorStop(1,'rgba(255,220,140,0)');x.fillStyle=g;x.fillRect(0,0,64,64);x.strokeStyle='rgba(255,250,232,.9)';x.lineWidth=1.6;for(const [a,b]of[[32,3],[3,32]]){x.beginPath();x.moveTo(32-(b===32?29:0),32-(a===32?29:0));x.lineTo(32+(b===32?29:0),32+(a===32?29:0));x.stroke();}
   glint=new T.SpriteMaterial({name:'Small things | glint',map:new T.CanvasTexture(c),transparent:true,depthWrite:false,blending:T.AdditiveBlending,premultipliedAlpha:false});return kit;}).catch(e=>{console.warn('hobs round',e);failed++;return null;}).finally(()=>{loading=null;});
 const spots=THINGS.map((t,i)=>{const q=PLACES.things[t.id];return q?{t,i,x:q[0],z:q[1],turn:i*2.399,on:false,g:null,star:null}:null;}).filter(Boolean),up=new T.Vector3(0,1,0),n=new T.Vector3();
 /* Sheds of the quarters and some rocks look for their place anew at every start. Where one of them came to stand on a thing, the thing lies a few steps further on. */
 const v0=new T.Vector3(),clear=(x,z)=>{if(!(G.worldPkg?.open?.(x,z)??true)||G.onFoot?.waterAt?.(x,z)?.depth>.02)return false;if(!W.solidWorld?.resolve)return true;const y=W.groundH(x,z);v0.set(x,0,z);W.solidWorld.resolve(v0,{bottom:y+.38,top:y+2.65,radius:.55,previous:{x,z}});return Math.hypot(v0.x-x,v0.z-z)<.02;};
 function settle(o){if(o.settled)return o;o.settled=true;if(clear(o.x,o.z))return o;for(let d=1.5;d<9;d+=1.25)for(let k=0;k<12;k++){const a=o.i*2.399+k*Math.PI/6,x=o.x+Math.sin(a)*d,z=o.z+Math.cos(a)*d;if(clear(x,z)){o.x=x;o.z=z;if(o.thing){o.thing.x=x;o.thing.z=z;}return o;}}return o;}
 /* a thing is seen when its shader programs are ready: the first glass bottle used to hold a picture up for thirty milliseconds */
 const gently=(o,g,wait)=>{g.visible=false;Promise.resolve(G.programWarmup?.soon?.(g,wait,{files:true})).catch(()=>{}).then(()=>{o.ready=true;if(o.on)g.visible=true;});};
 function stand(o){if(!o.g){settle(o);o.g=land.plinth(o.x,o.z,o.i);o.g.name='Hob’s round | '+o.t.id;const m=kit.make(o.t);m.rotation.y=o.turn;m.scale.setScalar(1.35);o.item=new T.Group();o.item.position.y=land.TOP+.004;o.item.add(m);o.star=new T.Sprite(glint.clone());o.star.position.y=.24;o.star.raycast=()=>{};o.item.add(o.star);o.model=m;o.g.add(o.item);G.scene.add(o.g);gently(o,o.g,3000);}o.on=true;o.g.visible=!!o.ready;}
 const put=o=>{o.on=false;if(o.g&&lift?.o!==o)o.g.visible=false;};
 for(const o of spots)W.addThing?.(o.thing={kind:'hobthing',id:'hr_'+o.t.id,x:o.x,z:o.z,g:null,reach:R.REACH,label:()=>o.on&&!rec.f[o.t.id]&&!card.on&&free()?'Pick it up (E)':'',use:()=>{if(o.on&&!rec.f[o.t.id]&&free())take(o);}});
 function take(o){let r=null;S.sync(s=>{r=R.find(s.hobRound,o.t.id);if(!r.fresh)return;s.hobRound=r.rec;for(const p of r.pay)G.money.payReward(s,p);});if(!r?.fresh)return;rec=r.rec;G.money.refreshWallet?.();G.run('hobsRound',{found:o.t.id,house:r.house?.id||null,all:r.all});lift={o,t:0,r};G.beep?.(660,990,.16,'sine',.10);G.beep?.(990,1320,.22,'sine',.07,.12);pick[o.t.house]=o.t.id;}
 function told({o,r}){const h=HOUSES.find(h=>h.id===o.t.house);card.show({thing:o.t,head:h.name+' · '+(r.house?'the story is whole':r.n+' of 6'),gift:r.all?'That was the last one. All ten houses have told their story: '+words(r.pay[2]):r.house?words(r.pay[1])+' · two more lines at the back of the notebook':''});G.ui?.rerender?.('roundPanel');}
 G.on('lighting',(dt,t)=>{dt=Math.min(dt||0,.1);if(!(dt>0))return;
  if(lift){lift.t+=dt;const k=Math.min(1,lift.t/.55),e=1-(1-k)*(1-k);lift.o.item.position.y=land.TOP+e*.85;lift.o.model.rotation.y+=dt*5;lift.o.item.scale.setScalar(1+.6*e-(k>.8?(k-.8)*8*e:0));lift.o.star.material.opacity=1-k;if(k>=1){const l=lift;lift=null;l.o.item.visible=false;told(l);}}
  for(const o of spots)if(o.on&&o.star&&lift?.o!==o){const d=Math.hypot(P.pos.x-o.x,P.pos.z-o.z),k=Math.max(0,1-d/R.GLINT),w=Math.pow(Math.max(0,Math.sin(performance.now()/1000*1.9+o.i)),6);o.star.material.opacity=Math.min(1,k*2.2)*(.12+.88*w);o.star.scale.setScalar(.16+.34*w);}
  slow-=dt;if(slow>0)return;slow=.35;if(document.getElementById('load')||document.hidden)return;let made=false,soon=false;
  for(const o of spots){const had=rec.f[o.t.id];if(had&&!o.on)continue;const d=Math.hypot(P.pos.x-o.x,P.pos.z-o.z);if(d<55){if(!had)soon=true;if(kit&&land&&!o.on&&(o.g||!made)){made=!o.g;stand(o);}}else if(o.on&&d>65)put(o);}if(soon&&!kit&&!loading&&failed<3)load();if(soon&&!land&&!making&&failed<3)makeLand();});

 /* ---- where the houses stood, and a bench beside each of them ---- */
 let land=null,making=null;const makeLand=()=>land?Promise.resolve(land):making||=import('../hobs-round/ground.js?v=1').then(m=>land=m.createGround({G})).catch(e=>{console.warn('hobs round',e);failed++;return null;}).finally(()=>{making=null;});
 const homes=HOUSES.map((h,i)=>{const q=PLACES.houses[h.id],b=PLACES.rests[h.id];return q&&b?{h,i,x:q[0],z:q[1],turn:q[2]||0,bx:b[0],bz:b[1],face:b[2]||0,side:b[3]||1,on:false,g:null}:null;}).filter(Boolean);
 const stops=createStops({G,homes});let looked=0,known=false;
 /* a landmark that has just been visited, a bench somebody has rested on: from now on one can travel there */
 const newStops=()=>{const got=stops.sync(S.fresh());if(known&&got.length)G.toast?.('You can travel to '+got.join(' and ')+' now. It is on your map.');known=true;return got;};
 function raise(o){if(!o.g){o.g=new T.Group();o.g.name='Hob’s round | '+o.h.id;o.bench=land.bench(o.bx,o.bz,o.face);o.g.add(land.house(o.x,o.z,o.turn,o.i+1),o.bench);G.scene.add(o.g);W.solidWorld?.register?.(o.bench,{primitives:true});gently(o,o.g,6000);}o.on=true;o.g.visible=!!o.ready;}
 const lower=o=>{o.on=false;if(o.g)o.g.visible=false;};
 let sit=null;const sitting=o=>G.onFoot?.sitting?.round===o;
 function sitDown(o){if(G.onFoot.sitting)return G.onFoot.standUp();if(!free())return;const back=.03;if(!G.onFoot.sit({x:o.bx+Math.sin(o.face)*.30,z:o.bz+Math.cos(o.face)*.30,h:o.face,seat:land.SEAT-back,floor:W.groundH(o.bx+Math.sin(o.face)*.7,o.bz+Math.cos(o.face)*.7),view:3.4,round:o}))return;
  if(sit&&sit.o!==o){G.scene.remove(sit.p.g);sit=null;}if(!sit){const p=land.picnic(),a=o.face,w1=1.05*o.side,x=o.bx+Math.sin(a)*1.15+Math.cos(a)*w1,z=o.bz+Math.cos(a)*1.15-Math.sin(a)*w1,e=.4;n.set(W.groundH(x-e,z)-W.groundH(x+e,z),2*e,W.groundH(x,z-e)-W.groundH(x,z+e)).normalize();const w=new T.Group();w.quaternion.setFromUnitVectors(up,n);w.position.set(x,W.groundH(x,z)+.02,z);p.g.rotation.y=a+.3;w.add(p.g);G.scene.add(w);sit={o,p:{...p,g:w,k:0},t:0,done:false,x,z};}sit.t=0;sit.done=false;
  /* the horse leaves the cloth to the bread: it steps round the front to the free side of the bench */
  const e=G.onFoot.horse?.();if(e&&Math.hypot(e.x-sit.x,e.z-sit.z)<3){const at=(f,s)=>({x:o.bx+Math.sin(o.face)*f-Math.cos(o.face)*s*o.side,z:o.bz+Math.cos(o.face)*f+Math.sin(o.face)*s*o.side});G.onFoot.lead?.({path:[at(4.2,.4),at(3.2,2.9),at(1.5,2.9)],h:o.face+.7*o.side});}}
 function rested(o){let r=null;S.sync(s=>{r=R.rest(s.hobRound,o.h.id);if(!r.fresh)return;s.hobRound=r.rec;G.money.payReward(s,r.pay);});fresh=R.FRESH;P.stam=1;if(r?.fresh){rec=r.rec;G.money.refreshWallet?.();G.run('hobsRound',{rest:o.h.id,n:r.n});G.ui?.rerender?.('roundPanel');newStops();}const name=G.horse.ridden?.()?.name||'Your horse';G.toast?.(name+' is fresh again and will hardly get tired for the next ten minutes.'+(r?.fresh?' '+words(r.pay):''));}
 for(const o of homes)W.addThing?.({kind:'hobseat',id:'hrs_'+o.h.id,get first(){return !!G.onFoot?.on&&o.on&&Math.hypot(P.pos.x-o.bx,P.pos.z-o.bz)<1.8;},x:o.bx,z:o.bz,g:null,reach:2.2,label:()=>!o.on||card.on||!land?'':sitting(o)?'Get up (E)':!G.onFoot?.sitting&&free()?'Sit down for a rest (E)':'',use:()=>sitDown(o)});
 G.on('ride',Q=>{if(fresh>0&&!P.onFoot)Q.drain*=.35;});

 /* ---- hiding places: a chest that wants a key, and a line in the notebook ---- */
 const chests=R.CHESTS.map(c=>{const q=PLACES.chests[c.id];return q?{c,x:q[0],z:q[1],turn:q[2]||0,on:false,g:null,lid:null,k:0}:null;}).filter(Boolean);
 function show(o){if(!o.g){if(land.SETS[o.c.id]){o.set=land.scenery(o.c.id,o.x,o.z,o.turn);G.scene.add(o.set);W.solidWorld?.register?.(o.set,{primitives:true});}const m=W.discoveryArt.chest(o.c.tier);o.g=m.root;o.lid=m.lid;o.g.name='Hob’s round | chest '+o.c.id;o.g.rotation.y=o.turn;o.g.position.set(o.x,W.groundH(o.x,o.z),o.z);G.scene.add(o.g);W.colliders?.push({x:o.x,z:o.z,r:.42,keep:true});if(rec.c[o.c.id])o.lid.rotation.x=-1.2;}o.g.visible=o.on=true;if(o.set)o.set.visible=true;}
 const hush=o=>{o.on=false;if(o.g)o.g.visible=false;if(o.set)o.set.visible=false;};
 G.on('ground',q=>{for(const o of chests)if(o.g&&Math.hypot(o.x-q.x,o.z-q.z)<q.r)o.g.position.y=W.groundH(o.x,o.z);});
 for(const o of chests)W.addThing?.({kind:'hobchest',id:'hrc_'+o.c.id,x:o.x,z:o.z,g:null,reach:2.6,label:()=>!o.on||rec.c[o.c.id]||card.on||!free()?'':keys>0?'Open it with a Brass Key (E)':'Locked. It wants a Brass Key (E)',use:()=>{if(o.on&&!rec.c[o.c.id]&&free())unlock(o);}});
 function unlock(o){let r=null;S.sync(s=>{r=R.unlock(s.hobRound,o.c.id,s.keys||0);if(!r.fresh)return;s.keys--;s.hobRound=r.rec;G.money.payReward(s,r.pay);});if(!r)return;if(!r.fresh){if(r.why==='key')G.toast?.('It is locked. Events, big chests and whole houses bring Brass Keys.');return;}rec=r.rec;o.k=1e-3;G.sGem?.();G.money.refreshWallet?.();G.run('hobsRound',{chest:o.c.id,n:r.n});G.toast?.('One of Hob’s hiding places! '+words(r.pay)+' · '+r.n+' of 24');G.ui?.rerender?.('roundPanel');}
 let far=0,keys=0;G.on('lighting',dt=>{dt=Math.min(dt||0,.1);if(!(dt>0))return;fresh=Math.max(0,fresh-dt);
  for(const o of chests)if(o.k>0&&o.k<1){o.k=Math.min(1,o.k+dt/.7);const e=1-Math.pow(1-o.k,3);o.lid.rotation.x=-1.2*e;}
  if(sit){const on=sitting(sit.o)&&(G.onFoot.seated??true);sit.t+=on?dt:0;sit.p.k=Math.max(0,Math.min(1,sit.p.k+(on&&sit.t>1.1?dt/.9:on?0:-dt/.6)));sit.p.set(sit.p.k);if(on&&sit.t>6&&!sit.done){sit.done=true;rested(sit.o);}if(!sitting(sit.o)&&sit.p.k<=0){G.scene.remove(sit.p.g);sit=null;}}
  far-=dt;if(far>0)return;far=.45;if(document.getElementById('load')||document.hidden)return;let need=false,one=false;looked-=.45;if(looked<=0){looked=2.4;if(!known||stops.near(P.pos.x,P.pos.z))newStops();}
  for(const o of homes){const d=Math.min(Math.hypot(P.pos.x-o.x,P.pos.z-o.z),Math.hypot(P.pos.x-o.bx,P.pos.z-o.bz));if(d<120){need=true;if(land&&!o.on&&(o.g||!one)){one=!o.g;raise(o);}}else if(o.on&&d>140)lower(o);}
  for(const o of chests){const d=Math.hypot(P.pos.x-o.x,P.pos.z-o.z);if(d<5&&!rec.c[o.c.id])keys=S.fresh()?.keys||0;if(d<70){need=true;if(land&&!o.on&&(o.g||!one)){one=!o.g;show(o);}}else if(o.on&&d>84)hush(o);}
  if(need&&!land&&!making&&failed<3)makeLand();});

 /* ---- the notebook ---- */
 function openPage(){G.ui?.open?.('roundPanel');}
 G.ui?.panel?.({id:'roundPanel',title:'Hob’s Notebook',render:()=>page(rec,pick)});G.ui?.action?.('round',a=>{if(a?.[0]==='see'){const t=THINGS.find(t=>t.id===a[1]);if(t){pick[t.house]=t.id;G.ui.rerender('roundPanel');}}else openPage();});
 G.on('escape',()=>{if(card.on){card.hide();return true;}return undefined;});
 G.quest?.addAch?.({id:'hobsround',icon:'📓',label:'Ten houses',desc:'Find all sixty small things on Hob’s round',v:s=>R.total(s.hobRound).things,goal:60,r:{g:10,c:1500}});
 G.on('state',o=>{o.hobsRound={...R.total(rec),on:spots.filter(o=>o.on).map(o=>o.t.id),card:card.on};});
 G.hobsRound={R,spots,settle,homes,chests,stops,newStops,sitDown,unlock,makeLand,get fresh(){return fresh;},get land(){return land;},get sit(){return sit;},open:openPage,card,load,take,get rec(){return rec;},refresh(){rec=R.clean(S.fresh()?.hobRound);},get kit(){return kit;}};
}
