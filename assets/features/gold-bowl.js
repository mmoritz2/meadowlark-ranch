/* Feature package 'gold-bowl': a black bowl that broke in six, and what happens when somebody mends it with gold. Six pieces lie where six
   friends hid them; a note on the potter's bench by the river says where to look. With all six one lays the bowl together and lets the gold
   run (assets/gold-bowl/page.js), fills it with water and sets it out, and Goldseam comes to drink (assets/gold-bowl/stage.js).
   Rules, places and words: assets/gold-bowl/plan.mjs. Save: s.goldBowl. */
import * as K from '../gold-bowl/plan.mjs?v=1';
import {takeAlong} from '../families/plan.mjs?v=1';
export const id='gold-bowl';
export function install(G){
 const S=G.save,W=G.world,H=G.horse,P=H?.player;if(!P||!W?.addThing||!H?.standing)return;
 let stage=null,card=null,page=null,coming=null,failed=0,slow=0,rec=null,body=null,shown=false,working=false;
 const kept=()=>rec||=K.clean(S.fresh()?.goldBowl),write=fn=>{let r=null;S.sync(s=>{const k=K.clean(s.goldBowl);if(fn(k,s)===false)return;s.goldBowl=k;r=k;});if(r)rec=r;return r;};
 const bench=K.spot(K.BENCH.x,K.BENCH.z),stone=K.spot(K.STONE.x,K.STONE.z),far=()=>Math.hypot(P.pos.x-K.KILN.x,P.pos.z-K.KILN.z);
 const busy=()=>!!(G.course?.get?.()||G.course?.drillActive?.()||G.raceTogether?.busy||G.rideDays?.state||G.showDay?.state||G.valleyTales?.busy||G.valleyTales?.filming||G.foalTale?.busy||G.tackSummon?.ceremony?.active||G.worldPkg?.vehicle?.()||G.roundup?.isActive?.()||G.oldMine?.mine?.on||G.oldMine?.mine?.busy||G.skyIsles?.on||P.flying);

 /* ---- fetched when needed ---- */
 const load=()=>stage?.ready?Promise.resolve(stage):coming||=Promise.all([import('../gold-bowl/stage.js?v=1'),import('../gold-bowl/page.js?v=1'),import('../shadow-clock/card.js?v=old-mine-1')]).then(async([s,p,c])=>{card||=c.createCard({G,onAct:act,onStop(){}});page||=p.createPage({act:work,sound,calm:()=>!!(S.fresh()?.a11y?.motion)||matchMedia('(prefers-reduced-motion: reduce)').matches});stage||=s.createStage({G,onTouch});await stage.build();return stage;}).catch(e=>{console.warn('gold bowl',e);failed++;return null;}).finally(()=>{coming=null;});
 /** its own coat first, never a borrowed one */
 const model=()=>body||=Promise.resolve(H.breedModels?.get?.(K.KEY)||H.worldLOD?.loadFull?.(K.KEY)).catch(()=>{setTimeout(()=>{body=null;},8000);});
 const note=(f,sec,v,late=0,kind='triangle')=>G.beep?.(f,f*1.002,sec,kind,v,late),RUN=[293.66,349.23,392,440,523.25,587.33,698.46,783.99,880];let ran=-1;
 function sound(kind,n=0){if(kind==='lift')note(1320,.07,.012);else if(kind==='clink'){note(1568+n*98,.32,.040);note(2637+n*131,.22,.016,.012,'sine');}else if(kind==='gold'){const k=Math.floor(n*(RUN.length-.01));if(k!==ran){ran=k;note(RUN[k],1.1,.030,0,'sine');}}else if(kind==='whole'){ran=-1;[587.33,739.99,880,1174.66].forEach((f,i)=>note(f,1.5,.040,i*.13));}}
 /** the bowl as a drawing: what is there is dark, what is missing is a dotted line */
 const drawing=k=>'<svg class="scCut" viewBox="-1.12 -1.12 2.24 2.24" aria-hidden="true">'+K.IDS.map(i=>'<path d="M'+K.SHAPES[i].map(([x,y])=>x.toFixed(3)+' '+(-y).toFixed(3)).join('L')+'Z" stroke-width=".026" style="'+(k[i]?'fill:#15181c;stroke:'+(k.whole?'#d99a35':'#9a7a5c'):'fill:none;stroke-dasharray:.05 .05;stroke:#4c463b')+'"/>').join('')+'</svg>';
 const left=()=>K.PIECES.filter(p=>!kept()[p.id]);

 /* ---- the pieces ---- */
 for(const p of K.PIECES)W.addThing({kind:'bowlpiece',id:'bowl_'+p.id,x:p.x,z:p.z,g:null,reach:3.4,label:()=>kept()[p.id]||kept().whole||!stage?.ready||busy()||page?.on||card?.on?'':'Pick up the black piece (E)',use:()=>take(p)});
 function take(p){if(busy()||kept()[p.id])return;write(k=>{k[p.id]=1;});sound('clink',K.count(kept()));const n=K.count(kept()),all=n===K.IDS.length;
  load().then(ok=>{if(!ok)return;card.show({pic:drawing(kept()),awake:true,title:all?'The last piece!':n===1?'A piece of a black bowl':'Another piece',lines:[p.found,'Somebody scratched a letter into the back: '+p.mark+'.',...(all?['Take them to the old kiln by the river. There is gold in the little box on the bench.']:[])],small:n+' of '+K.IDS.length+' pieces',buttons:[['on','Ride on'],...(all?[['kiln','Show me the kiln']]:kept().read?[['where','Where are the others?']]:[['kiln','Who made it?']])]});});
  G.run('goldBowl',{piece:p.id,n});G.quest?.dailyEvt?.('forage',1);look();}

 /* ---- the bench ---- */
 W.addThing({kind:'kilnbench',id:'kiln-bench',x:bench.x,z:bench.z,g:null,reach:3.6,label:()=>!stage?.ready||busy()||page?.on||card?.on||kept().whole?'':K.count(kept())===K.IDS.length?'Mend the black bowl (E)':'Read the note on the bench (E)',use});
 function use(){if(busy()||kept().whole)return;if(!stage?.ready){load();return;}if(K.count(kept())===K.IDS.length){openPage();return;}if(!kept().read)write(k=>{k.read=1;});look();riddles();}
 function riddles(){const n=K.count(kept()),l=left();card.show({pic:drawing(kept()),title:'The note under the pebble',lines:['My best bowl fell and broke in six. Six friends hid the pieces. Whoever finds them all: there is gold in the little box. Do not hide the cracks. Let everybody see them.',...l.map(p=>'• '+p.riddle)],small:n?n+' of '+K.IDS.length+' pieces found':'',buttons:[['on','Ride on'],['where','Show me on the map']]});}
 function act(op){if(op==='where')G.lookOnMap?.('Pieces of the black bowl',left().map(p=>({x:p.x,z:p.z,label:p.where})));else if(op==='kiln')G.lookOnMap?.('The old kiln',[{x:K.KILN.x,z:K.KILN.z,label:'The old kiln'}]);else if(op==='horses')G.ui?.openStable?.();else if(op==='fill')fill();}

 /* ---- the work ---- */
 function openPage(){if(working)return;working=true;G.hidePanels?.();card.hide();G.riding?.lock?.('gold-bowl',true);ran=-1;page.open();model();}
 function closePage(){if(!working)return;working=false;page.close();G.riding?.lock?.('gold-bowl',false);}
 function work(op){if(op==='step'){if(page.look().step==='whole'&&!kept().whole){write(k=>{k.whole=1;});G.run('goldBowl',{whole:true});look();}return;}if(op==='close'){closePage();return;}if(op==='fill'){closePage();setTimeout(fill,60);}}

 /* ---- the stone ---- */
 W.addThing({kind:'bowlstone',id:'bowl-stone',x:stone.x,z:stone.z,g:null,reach:3.4,label:()=>!stage?.ready||!kept().whole||kept().mare||stage.guest||busy()||page?.on||card?.on?'':'Fill the bowl with water (E)',use:()=>fill()});
 function fill(){if(!stage?.ready||!kept().whole||kept().mare||stage.guest||busy())return;stage.mended();Promise.resolve(model()).then(()=>{if(busy()||stage.guest)return;if(!stage.fill())G.toast?.('Step back a little, so that somebody can come to the bowl.');});}
 function onTouch(at){let h=null;
  write((k,s)=>{if(k.mare)return false;h=H.grantHorse(s,K.KEY,{name:K.NAME,src:'exclusive',bond:55,noName:true,extra:{exclusive:'It drank from a bowl that was broken once, too'}});if(!h)return false;k.mare=k.whole=k.read=1;G.money?.payReward?.(s,K.GIFT);try{takeAlong(s,h.id,H.alongRoom?.()||1);}catch(e){}});
  if(!h)return;H.reloadHorses?.();G.money?.refreshWallet?.();const mate=H.herd?.().find(a=>H.myHorses[a.idx]?.id===h.id);if(mate){mate.pos.set(at.x,0,at.z);mate.heading=at.h;mate.parts.group.position.set(at.x,W.groundH(at.x,at.z),at.z);mate.parts.group.rotation.y=at.h;}
  card?.show({pic:G.ui?.k?.thumb?.(K.KEY,{size:158,alt:''})||drawing(kept()),title:h.name+' goes home with you',lines:['It came with grey cracks all over, and now there is gold in every one.','It is not less than before. It is more.'],small:'+'+K.GIFT.c+' coins · +'+K.GIFT.g+' gems',buttons:[['on','Ride on'],['horses','My horses']]});G.sChime?.();G.run('goldBowl',{id:h.id});look();}

 /* ---- the letter and the mark ---- */
 function post(){const s=S.fresh();if(!s||(s.story?.era===2&&(s.story.idx||0)<3))return;const l=K.letterDue(s,kept());if(l&&!(s.inbox||[]).some(q=>q.id===l.id)){S.sync(q=>{G.inbox?.push(q,{id:l.id,from:l.from,title:l.title,body:l.body});});G.toast?.('A letter from Marta is in your inbox.');}look();}
 function look(){shown=!kept().mare&&(!!kept().read||K.count(kept())>0||!!(S.fresh()?.inbox||[]).some(q=>q.id===K.LETTER.id));}
 W.mapMarkers?.push({x:K.KILN.x,z:K.KILN.z,glyph:'🏺',label:'The old kiln',hidden:()=>!shown});W.miniMarkers?.push({x:K.KILN.x,z:K.KILN.z,col:'#e0a040',r:4,hidden:()=>!shown});

 let bare=false;const sweep=()=>{const p=G.photoscans,was=p?.excludesGroundCover;if(!was)return;p.excludesGroundCover=(x,z)=>K.trodden(x,z)||was(x,z);bare=true;};
 const near=()=>{let d=far();if(!kept().whole)for(const p of K.PIECES)if(!kept()[p.id])d=Math.min(d,Math.hypot(P.pos.x-p.x,P.pos.z-p.z)+60);return d;};

 /* ---- every moment ---- */
 G.on('tick',dt0=>{const dt=Math.min(typeof dt0==='number'?dt0:dt0?.dt||.016,.1);if(!(dt>0)||document.getElementById('load'))return;if(!bare)sweep();
  if(stage)stage.tick(dt,{busy:busy()||!!page?.on,kept:kept()});if(working&&busy())closePage();
  slow-=dt;if(slow>0)return;slow=.5;if(document.hidden||failed>3)return;if(near()<210&&!stage?.ready&&H.RIG?.()?.ready)load();if(kept().whole&&!kept().mare&&far()<90)model();});
 G.on('camera',c=>stage?.view?.(c)||false);
 G.on('interval30',()=>post());G.on('boot',()=>setTimeout(()=>{rec=null;post();look();},13500));G.on('rebuild',()=>{rec=null;});
 G.on('ride',r=>{if(working){r.target=0;r.noJump=true;}});G.on('escape',()=>{if(working){closePage();return true;}if(card?.mine){card.hide();return true;}});
 G.on('travelGate',()=>{closePage();stage?.leave?.();return undefined;});
 S.ensure?.(s=>{if(s.goldBowl!==undefined)s.goldBowl=K.clean(s.goldBowl);});
 G.quest?.addAch?.({id:'goldbowl',icon:'🏺',label:'Mended with gold',desc:'Find the six pieces of the black bowl and mend it',v:s=>K.count(s.goldBowl),goal:6,r:{g:4,c:300}});
 G.goldBowl={K,load,kept,post,openPage,fill,reread(){rec=null;look();},get stage(){return stage;},get card(){return card;},get page(){return page;},get working(){return working;}};
}
