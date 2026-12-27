/* Feature package 'hands-on': she can touch her own horse. By his head (E), with the pet key anywhere near him, or with
   the ✋ on the screen she strokes him; then she may scratch his withers, lay her forehead on his, or hug him, as far as
   the two know each other. ../hands-on.mjs does the work, ../hands-bar.mjs the row of pictures. Nothing runs at import time. */
import {createTouch,TOUCHES,touchOf,STROKE} from '../hands-on.mjs?v=treat-1';
import {createHandsBar} from '../hands-bar.mjs?v=treat-1';
import {createHandSounds} from '../hands-sounds.mjs?v=treat-1';
export const id='hands-on';
const PICS='1';                                   // the number in the addresses of the four pictures (assets/hands)
const AGAIN=75;                                   // seconds until the same touch counts for the friendship again
const NEAR=3.1;
export function install(G){
 const W=G.world,F=G.onFoot,P=G.horse?.player;if(!G.THREE||!F?.sit||!W?.things||!P)return;
 const touch=createTouch(G),sound=createHandSounds(G),horse=()=>G.horse.ridden?.(),name=()=>horse()?.name||'your horse',level=()=>touch.level();
 const SAY={treat:n=>n+' loves the fresh grass',stroke:n=>n+' goes all soft under your hand',scratch:n=>'Right there! '+n+' stretches out a happy lip',face:n=>'You and '+n+', heads together',hug:n=>n+' folds around you'};
 const bar=createHandsBar({touches:TOUCHES,pic:t=>'assets/hands/'+t+'.webp?v='+PICS,level,name,friend:l=>(G.horse.BOND_NAMES||[])[l]||'',choose:t=>t==='treat'&&touch.now==='treat'?give(kind):touch.change(t),give:k=>give(k,true),start:()=>begin(),locked:t=>G.toast('🔒 '+t.word+': when '+name()+' knows you better (friendship '+t.level+')')});
 let wish=null;
 /** Start with a stroke; from the saddle she gets off first, and he may need a moment to stand ready. */
 function begin(kind='stroke',paid=false){if(touch.now)return touch.change(kind);if(touch.begin(kind)){if(paid)touch.state.paid=true;return true;}if(!F.on&&(P.y>0||Math.abs(P.speed||0)>2||P.flying))return false;wish={kind,paid,t:0};return F.on;}
 const beside=()=>{const e=F.parked;return !!(F.on&&e&&!F.sitting&&!F.leading&&(P.y||0)<=0&&Math.hypot(P.pos.x-e.x,P.pos.z-e.z)<NEAR*Math.max(1,(e.sc||1))&&touch.can());};
 W.things.push({kind:'touch',id:'touch-own-horse',g:null,x:0,z:1e9,reach:1.7,label:()=>beside()&&Math.abs(P.speed||0)<3?'✋ Stroke '+name()+' (E)':'',use:()=>begin()});
 const thing=W.things[W.things.length-1];
 /* what he can have from her hand: what she carries, and always a handful of grass from the ground */
 let kind=null,shown=[];const FOOD=()=>G.tables?.FOODS3||{},GRASS={k:'grass',label:'Fresh grass',icon:'🌿',n:null},FIRST=['carrot','apple','lettuce','orange','pumpkin','truffle','oats','hay'];
 function foods(){const own=G.save.fresh?.()?.items||{},L=FIRST.filter(k=>FOOD()[k]&&(own[k]>0||shown.includes(k))).slice(0,small()?4:6).map(k=>({k,label:FOOD()[k].label,icon:FOOD()[k].emoji,n:own[k]||0}));shown=L.map(f=>f.k);return [...L,GRASS];}
 const small=()=>innerWidth<460;
 /** k: which; only: that one or none (she tapped it), else whatever there is */
 function give(k,only=false){const L=foods().filter(f=>f.n!==0),f=L.find(x=>x.k===k)||(only?null:L[0]);if(!f)return false;if(touch.feed.give(f.k)){kind=f.k;return true;}return false;}
 /** he has it between his teeth: now it is gone from her bag, and it does him good */
 function eaten(S){if(S.felt&&kind==='grass'){if(!S.paid)pay(S);return;}if(!((G.save.fresh?.()?.items||{})[kind]>0))return;busy=true;try{G.ui.careAct(kind);}finally{busy=false;}const e=S.e,r=1.5*S.size;G.horse.burst?.(e.x+Math.sin(e.heading)*r,W.groundH(e.x,e.z)+1.7*S.size,e.z+Math.cos(e.heading)*r,'heart');}
 function feeding(S){const M=touch.feed.state;if(!M)return;if(!M.first&&!touch.coming){M.first=true;shown=[];give(kind);}if((foodT-=1)<0||M.cue){foodT=20;bar.foods(foods(),M.phase==='wait'&&!M.next?null:M.kind||M.next);}
  const c=M.cue,hard={carrot:1,apple:.9,pumpkin:.7,truffle:.3,orange:.3,lettuce:.6,oats:.4,hay:.45,grass:.35}[M.kind]??.5;M.cue=null;if(c==='sniff')sound.sniff();else if(c==='first'){sound.crunch(hard);eaten(S);}else if(c==='crunch')sound.crunch(hard);else if(c==='chew')sound.chew(hard);}
 let foodT=0;
 /* friendship: each touch counts once in a while, after she has really stayed with it */
 const paidAt={};
 function pay(S){S.paid=true;const now=performance.now()/1000,h=horse();sound.sigh(1);if(!h||paidAt[h.id+S.id]&&now-paidAt[h.id+S.id]<AGAIN)return;paidAt[h.id+S.id]=now;
  let g=0;G.save.sync(s=>{const q=s.horses?.find(x=>x.id===h.id);if(!q)return;q.needs=q.needs||{};q.needs.happy=Math.min(100,(q.needs.happy||0)+8);const was=q.bond||0;G.horse.addBond(s,q,S.id==='stroke'?2:3,'pet');g=q.bond-was;});
  const e=S.e,r=1.05*S.size;G.horse.burst?.(e.x+Math.sin(e.heading)*r,W.groundH(e.x,e.z)+2.0*S.size,e.z+Math.cos(e.heading)*r,'heart');G.toast('💗 '+SAY[S.id](name())+(g>0?' · +'+Math.round(g*10)/10+' bond':''));G.quest?.dailyEvt?.('pet',1);G.horse.flushBondToasts?.();}
 /* brushed all over, on both sides: that is a grooming, with all it brings; then she strokes him once, for standing so well */
 const SLEEK=240;let sleekAt={};
 function brushed(S){if(!S.shone||S.told)return;S.told=true;const now=performance.now()/1000,h=horse(),e=S.e;if(!h)return;
  if(!S.paid&&!(sleekAt[h.id]&&now-sleekAt[h.id]<SLEEK)){sleekAt[h.id]=now;busy=true;try{G.ui.careAct('groom');}finally{busy=false;}}else G.toast('✨ '+name()+' shines all over!');
  for(const z of [.6,-.1,-.7])G.horse.burst?.(e.x+Math.sin(e.heading)*z*S.size,W.groundH(e.x,e.z)+1.35*S.size,e.z+Math.cos(e.heading)*z*S.size,'star',7);sound.sigh(1.1);
  setTimeout(()=>{if(touch.state===S&&S.id==='brush'){S.paid=true;touch.change('stroke');}},1900);}
 let beat=0,offerT=0,busy=false;
 let rubT=0,taught=false,lookT=0;
 // the menu's own grooming makes him shine as well, and he goes on shining however often his coat is put on anew
 G.on('careDone',(k,ok,h)=>{if(k!=='groom'||!ok||busy||!h?.id||touch.now)return;touch.brush.polish(h.id);});
 let came=null;      // he came at her whistle: E is for riding then, until she has walked a step or two of her own (the small button strokes him all the same)
 G.on('tick',(a,b)=>{const dt=Math.min(typeof a==='number'&&a<1?a:.016,.1);
  if(wish){wish.t+=dt;if(touch.now||wish.t>3||!F.on&&wish.t>.6)wish=null;else if(touch.begin(wish.kind)){if(wish.paid)touch.state.paid=true;wish=null;}}
  const e=F.parked;if(e&&!came&&!touch.now&&touch.can()&&!(G.leading?.on&&Math.abs(P.speed||0)>.2)){const r=1.02*(e.sc||1);thing.x=e.x+Math.sin(e.heading)*r;thing.z=e.z+Math.cos(e.heading)*r;}else{thing.x=0;thing.z=1e9;}
  touch.tick(dt,b);if((lookT-=dt)<0){lookT=.7;const h=horse();if(h&&!touch.now)touch.brush.dress(F.parked?.rig||G.horse.RIG?.(),h.id);}
  const S=touch.state;if(F.calling)came={x:P.pos.x,z:P.pos.z};else if(came&&(!F.on||S||Math.hypot(P.pos.x-came.x,P.pos.z-came.z)>1.1))came=null;bar.show(S?S.id:null);if((offerT-=dt)<0){offerT=.25;const ctx=document.getElementById('ctx');bar.offer(!S&&!wish&&beside()&&Math.abs(P.speed||0)<1.2&&!(document.body.classList.contains('ctx-on')&&/Stroke /.test(ctx?.textContent||'')));}
  if(!S||touch.coming){beat=0;return;}
  if(S.id==='brush'){brushed(S);const B=touch.brush.state,all=touch.brush.part;if(B){if(B.moved>.5&&B.taught)taught=true;bar.tell(all>.94?name()+' shines all over':!taught&&S.t>1.2?(document.body.classList.contains('touch')?'Rub '+name()+' with your finger':'Hold the mouse and rub '+name()):'Brushed '+Math.round(Math.min(1,all/.95)*100)+' %',Math.min(1,all/.95));}}
  else if(S.id==='treat')feeding(S);
  else if(S.t>3.4&&!S.paid)pay(S);
  const was=beat;beat=S.t;if(S.id==='stroke'){if(Math.floor(beat/STROKE)!==Math.floor(was/STROKE)||was===0)sound.stroke();}else if(S.id==='scratch'){if(beat>.8&&Math.floor(beat/.9)!==Math.floor(was/.9))sound.scratch();}else if(S.id==='brush'){const B=touch.brush.state;if(B){if(B.rub>.12&&(rubT-=dt)<0){rubT=.17+Math.random()*.03;sound.brush(Math.min(1,B.rub/.7));}}}else if(was===0&&S.id!=='treat')sound.cloth();
  if(was>4&&Math.floor(beat/9.5)!==Math.floor(was/9.5))sound.sigh(.8+Math.random()*.4);});
 G.on('escape',()=>touch.now?touch.end():undefined);
 G.on('camera',c=>touch.camera(c));
 G.hands=Object.assign(touch,{TOUCHES,start:begin,beside,
  /** A key while she is with him: 1 to 6 choose (Escape ends, see above). true = it was for us. */
  key(code){if(!touch.now)return false;const m=/^(?:Digit|Numpad)([1-6])$/.exec(code);if(m){const t=TOUCHES[+m[1]-1];if(t.level>level()&&!touch.state.free)G.toast('🔒 '+t.word+': when '+name()+' knows you better (friendship '+t.level+')');else if(t.id==='treat'&&touch.now==='treat')give(kind);else touch.change(t.id);return true;}return false;}});
}
