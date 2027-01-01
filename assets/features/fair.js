/* Feature package 'fair': the little fair at Cottonwood. Four stalls with the people of the valley behind them, a game of skill at each, and
   rosettes that one keeps. Everything is fetched and built when somebody comes near; what counts is in assets/fair/plan.mjs, the games in
   assets/fair/game.js. Save: s.fair. Nothing here costs anything, and nothing is left to chance. */
import * as K from '../fair/plan.mjs?v=1';
import {PLACE,POLE,TIE,MIDDLE,FOLK,spot,bare as trodden} from '../fair/place.mjs?v=1';
export const id='fair';
export function install(G){
 const S=G.save,W=G.world,F=G.onFoot,P=G.horse?.player;if(!P||!W?.addThing||!F)return;
 let fair=null,game=null,card=null,coming=null,failed=0,rec=null,bare=false,slow=0,up=0,lamps=[];
 const kept=()=>rec||=K.clean(S.fresh()?.fair),far=()=>Math.hypot(P.pos.x-MIDDLE[0],P.pos.z-MIDDLE[1]),soft=(a,b,v)=>{const k=Math.max(0,Math.min(1,(v-a)/(b-a)));return k*k*(3-2*k);},day=()=>G.time?.dayT?.()??.5,night=()=>{const t=day();return t>.80||t<.17;};
 const busy=()=>!!(G.course?.get?.()||G.course?.drillActive?.()||G.raceTogether?.busy||G.rideDays?.state||G.showDay?.state||G.valleyTales?.busy||G.valleyTales?.filming||G.foalTale?.busy||G.tackSummon?.ceremony?.active||G.worldPkg?.vehicle?.()||G.roundup?.isActive?.()||G.house?.on||G.skyIsles?.on||P.flying);
 const load=()=>fair?Promise.resolve(fair):coming||=Promise.all([import('../homes/parts.js?v=light-1'),import('../fair/build.js?v=1'),import('../fair/game.js?v=light-1'),import('../shadow-clock/card.js?v=old-mine-1'),W.ranchBuilderArt.ready]).then(async([p,b,g,c])=>{const X=p.createParts({G}),Q=G.boutique?.kit;if(!Q)throw new Error('the cloth is not there yet');
  const f=await b.buildFair({X,Q,G},PLACE,POLE);f.root.visible=false;G.scene.add(f.root);f.tie=TIE;const play=g.createGame({G,fair:f,kit:{X,Q},onDone:done});for(const k of K.IDS)play.frames[k].visible=false;
  await Promise.all([G.programWarmup?.soon?.(f.root,6000),...K.IDS.map(k=>G.programWarmup?.soon?.(play.frames[k],6000))]);f.root.visible=true;for(const k of K.IDS){play.frames[k].visible=true;const s=f.made[k].g.userData.solidParts;if(s)W.solidWorld?.registerParts?.(f.made[k].g,s);}
  card||=c.createCard({G,onAct:act});lamps=Object.values(f.made).map(m=>{const [lx,ly,lz,power]=m.light,c=Math.cos(m.ry),s=Math.sin(m.ry),l=G.lampLight?.lamp?.('#ffb56a',0,13,1.6);if(!l)return null;l.name='Fair | lamp';l.userData.power=power;l.position.set(m.x+lx*c+lz*s,m.y+ly,m.z-lx*s+lz*c);G.scene.add(l);return l;}).filter(Boolean);game=play;fair=f;return f;}).catch(e=>{console.warn('the fair',e);failed++;return null;}).finally(()=>{coming=null;});
 const folk=Object.fromEntries(FOLK.map(f=>[f.stall,f])),first=k=>folk[k].name;
 for(const f of FOLK){const p=spot(f.stall,...f.at),h=PLACE[f.stall][2]+Math.PI;try{const e=W.addNPC({id:f.id,name:f.name,icon:f.icon,x:p.x,z:p.z,rot:h,hat:f.hat,shirt:f.shirt,folk:true,idle:''});e.quiet=true;e.g?.traverse?.(o=>{if(o.isSprite&&o.scale.x>2){o.scale.multiplyScalar(.46);o.position.y=2.02;}});}catch(e){console.warn('fair '+f.id,e);}}
 const TELL={shoes:['Five shoes, one stake. A shoe round the stake counts three, one that leans on it two, one right beside it one.'],rings:['Six rings. The front row counts one, the middle row two, the back row three, and the golden bottle four.'],ducks:['Forty-five seconds. Red ducks count one, blue ones two, and the quick golden one three.'],pony:['Three ponies step onto the scales. Measure, read my card, and say what each of them weighs. Then the needle shows who is right.']};
 const medals=n=>K.MEDALS[n]||'No rosette yet',pic=n=>'<svg viewBox="0 0 100 100" aria-hidden="true" style="width:84%">'+(n?'<g fill="'+['','#3f7a52','#3c6a96','#b0302a'][n]+'"><path d="M38 52 27 94l14-7 8 11 3-40zM62 52l11 42-14-7-8 11-3-40z" opacity=".86"/>'+Array.from({length:14},(_,i)=>{const a=i/14*Math.PI*2;return '<circle cx="'+(50+Math.cos(a)*25).toFixed(1)+'" cy="'+(38+Math.sin(a)*25).toFixed(1)+'" r="8"/>';}).join('')+'</g><circle cx="50" cy="38" r="24" fill="'+['','#3f7a52','#3c6a96','#b0302a'][n]+'"/><circle cx="50" cy="38" r="15" fill="#f5ecd6"/>':'<circle cx="50" cy="42" r="27" fill="none" stroke="#3b382f" stroke-width="4" stroke-dasharray="7 7"/>')+'</svg>';
 function come(k){if(busy()||game?.on)return;if(!fair){load();return;}const r=kept(),s=K.STALLS[k],n=K.medal(k,r.best[k]),next=s.marks[n];card.show({pic:pic(n),title:s.name,lines:['“'+TELL[k][0]+'”'],small:n===3?'You have the red rosette. Your best: '+r.best[k]+' points.':(r.best[k]?'Your best: '+r.best[k]+' points. ':'')+K.MEDALS[n+1]+': '+next+' points.',buttons:[['play:'+k,'Play'],['on','Not now']]});}
 function act(op){const [what,k]=op.split(':');if(what==='play')setTimeout(()=>game?.play(k),60);}
 /** a round is over: the better result stays, every new rosette is paid once */
 function done(k,points){let r=null;S.sync(s=>{r=K.finish(s.fair,k,points);s.fair=r.rec;if(r.pay.c||r.pay.g)G.money?.payReward?.(s,r.pay);if(r.prize){(s.boutique||={}).own||={};s.boutique.own[K.PRIZE]=Date.now();}});rec=r.rec;if(r.pay.c||r.prize){G.money?.refreshWallet?.();G.sChime?.();}
  const s=K.STALLS[k],now=K.medal(k,r.rec.best[k]),next=s.marks[now],won=r.pay.c>0;
  card.show({pic:pic(won?r.medal:now),title:won?'The '+K.MEDALS[r.medal].toLowerCase()+'!':points+(points===1?' point':' points'),lines:[won?points+' points! '+first(k)+' hands you your rosette.':r.better?'Your best round so far.':now===3?'The red rosette is yours already. Nice to play, isn’t it?':'Your best is '+r.rec.best[k]+' points.',...(r.prize?['All four red rosettes! For your horse there is a straw hat with poppies. Nobody can buy that one.']:[])],small:won?'+'+r.pay.c+' coins'+(r.pay.g?' · +'+r.pay.g+' gem':''):next?K.MEDALS[now+1]+': '+next+' points.':'',buttons:[['play:'+k,'Once more'],['on','Done']]});G.run('fairDone',{id:k,points,medal:r.medal,prize:r.prize});}
 /** from dusk on the lanterns burn and the canvas glows */
 function shine(d){const t=day(),k=Math.max(soft(.80,.87,t),1-soft(.125,.18,t));fair.glow(k);for(const l of lamps)l.intensity=d<110?k*l.userData.power:0;}
 for(const k of K.IDS){const [x,z]=PLACE[k];W.addThing({kind:'fair',id:'fair_'+k,x,z,g:null,reach:3.0,label:()=>!fair||game?.on||busy()||card?.on?'':K.STALLS[k].name+': play (E)',use:()=>come(k)});}
 W.mapMarkers?.push({x:MIDDLE[0],z:MIDDLE[1],glyph:'🎈',label:'The little fair'});W.miniMarkers?.push({x:MIDDLE[0],z:MIDDLE[1],col:'#e0574a',r:4});
 const sweep=()=>{const p=G.photoscans,was=p?.excludesGroundCover;if(!was)return;p.excludesGroundCover=(x,z)=>trodden(x,z)||was(x,z);bare=true;};
 G.on('tick',dt0=>{const dt=Math.min(typeof dt0==='number'?dt0:dt0?.dt||.016,.1);if(!(dt>0)||document.getElementById('load'))return;if(!bare)sweep();const d=far();if(game){if(game.on&&busy())game.leave();game.tick(dt,{near:d,night:night()});}
  up+=dt;slow-=dt;if(slow>0)return;slow=.5;if(fair)shine(d);if(document.hidden||failed>3)return;if(!fair&&(d<75||d<190&&up>25)&&   // from home it waits until the start is long over
   G.horse.RIG?.()?.ready)load();});
 G.on('camera',()=>game?.on?game.camera():undefined);G.on('ride',r=>{if(game?.on){r.target=0;r.noJump=true;}});
 G.on('escape',()=>{if(game?.on){game.leave();return true;}if(card?.mine){card.hide();return true;}});G.on('travelGate',()=>{if(game?.on)game.leave(true);return undefined;});G.on('rebuild',()=>{rec=null;});
 /** Tilda writes once, as long as nobody has played */
 function post(){const s0=S.fresh();if(!s0||s0.story?.era===2&&(s0.story.idx||0)<3)return;const l=K.letterDue(s0,kept());if(!l||(s0.inbox||[]).some(q=>q.id===l.id))return;S.sync(q=>{G.inbox?.push(q,{id:l.id,from:l.from,title:l.title,body:l.body});});G.toast?.('A letter from Tilda is in your inbox.');}
 G.on('interval30',post);G.on('boot',()=>setTimeout(post,30000));
 S.ensure?.(s=>{if(s.fair!==undefined)s.fair=K.clean(s.fair);});
 G.quest?.addAch?.({id:'fair_red',icon:'🎈',label:'Four red rosettes',desc:'Win the red rosette at every stall of the little fair',v:s=>{const r=K.clean(s.fair);return K.IDS.filter(k=>K.medal(k,r.best[k])===3).length;},goal:4,r:{g:6,c:500}});
 G.fair={K,PLACE,FOLK,load,kept,come,play:k=>game?.play(k),post,reread(){rec=null;},get built(){return fair;},get game(){return game;},get card(){return card;}};
}
