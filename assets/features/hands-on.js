/* Feature package 'hands-on': she can touch her own horse. By his head (E), with the pet key anywhere near him, or with
   the ✋ on the screen she strokes him; then she may scratch his withers, lay her forehead on his, or hug him, as far as
   the two know each other. ../hands-on.mjs does the work, ../hands-bar.mjs the row of pictures. Nothing runs at import time. */
import {createTouch,TOUCHES,touchOf,STROKE} from '../hands-on.mjs?v=brush-1';
import {createHandsBar} from '../hands-bar.mjs?v=brush-1';
import {createHandSounds} from '../hands-sounds.mjs?v=brush-1';
export const id='hands-on';
const PICS='1';                                   // the number in the addresses of the four pictures (assets/hands)
const AGAIN=75;                                   // seconds until the same touch counts for the friendship again
const NEAR=3.1;
export function install(G){
 const W=G.world,F=G.onFoot,P=G.horse?.player;if(!G.THREE||!F?.sit||!W?.things||!P)return;
 const touch=createTouch(G),sound=createHandSounds(G),horse=()=>G.horse.ridden?.(),name=()=>horse()?.name||'your horse',level=()=>touch.level();
 const SAY={stroke:n=>n+' goes all soft under your hand',scratch:n=>'Right there! '+n+' stretches out a happy lip',face:n=>'You and '+n+', heads together',hug:n=>n+' folds around you'};
 const bar=createHandsBar({touches:TOUCHES,pic:t=>'assets/hands/'+t+'.webp?v='+PICS,level,name,friend:l=>(G.horse.BOND_NAMES||[])[l]||'',choose:t=>touch.change(t),start:()=>begin(),locked:t=>G.toast('🔒 '+t.word+': when '+name()+' knows you better (friendship '+t.level+')')});
 let wish=null;
 /** Start with a stroke; from the saddle she gets off first, and he may need a moment to stand ready. */
 function begin(kind='stroke',paid=false){if(touch.now)return touch.change(kind);if(touch.begin(kind)){if(paid)touch.state.paid=true;return true;}if(!F.on&&(P.y>0||Math.abs(P.speed||0)>2||P.flying))return false;wish={kind,paid,t:0};return F.on;}
 const beside=()=>{const e=F.parked;return !!(F.on&&e&&!F.sitting&&!F.leading&&(P.y||0)<=0&&Math.hypot(P.pos.x-e.x,P.pos.z-e.z)<NEAR*Math.max(1,(e.sc||1))&&touch.can());};
 W.things.push({kind:'touch',id:'touch-own-horse',g:null,x:0,z:1e9,reach:1.7,label:()=>beside()&&Math.abs(P.speed||0)<3?'✋ Stroke '+name()+' (E)':'',use:()=>begin()});
 const thing=W.things[W.things.length-1];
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
 G.on('careDone',(k,ok,h)=>{if(k!=='groom'||!ok||busy||!h?.id||touch.now)return;const s=touch.brush.shineOf(h.id);s.fill(1);s.gloss=1;s.film=0;});
 let came=null;      // he came at her whistle: E is for riding then, until she has walked a step or two of her own (the small button strokes him all the same)
 G.on('tick',(a,b)=>{const dt=Math.min(typeof a==='number'&&a<1?a:.016,.1);
  if(wish){wish.t+=dt;if(touch.now||wish.t>3||!F.on&&wish.t>.6)wish=null;else if(touch.begin(wish.kind)){if(wish.paid)touch.state.paid=true;wish=null;}}
  const e=F.parked;if(e&&!came&&!touch.now&&touch.can()){const r=1.02*(e.sc||1);thing.x=e.x+Math.sin(e.heading)*r;thing.z=e.z+Math.cos(e.heading)*r;}else{thing.x=0;thing.z=1e9;}
  touch.tick(dt,b);if((lookT-=dt)<0){lookT=.7;const h=horse();if(h&&!touch.now)touch.brush.dress(F.parked?.rig||G.horse.RIG?.(),h.id);}
  const S=touch.state;if(F.calling)came={x:P.pos.x,z:P.pos.z};else if(came&&(!F.on||S||Math.hypot(P.pos.x-came.x,P.pos.z-came.z)>1.1))came=null;bar.show(S?S.id:null);if((offerT-=dt)<0){offerT=.25;const ctx=document.getElementById('ctx');bar.offer(!S&&!wish&&beside()&&Math.abs(P.speed||0)<1.2&&!(document.body.classList.contains('ctx-on')&&/Stroke /.test(ctx?.textContent||'')));}
  if(!S||touch.coming){beat=0;return;}
  if(S.id==='brush'){brushed(S);const B=touch.brush.state,all=touch.brush.part;if(B){if(B.moved>.5&&B.taught)taught=true;bar.tell(all>.94?name()+' shines all over':!taught&&S.t>1.2?(document.body.classList.contains('touch')?'Rub '+name()+' with your finger':'Hold the mouse and rub '+name()):'Brushed '+Math.round(Math.min(1,all/.95)*100)+' %',Math.min(1,all/.95));}}
  else if(S.t>3.4&&!S.paid)pay(S);
  const was=beat;beat=S.t;if(S.id==='stroke'){if(Math.floor(beat/STROKE)!==Math.floor(was/STROKE)||was===0)sound.stroke();}else if(S.id==='scratch'){if(beat>.8&&Math.floor(beat/.9)!==Math.floor(was/.9))sound.scratch();}else if(S.id==='brush'){const B=touch.brush.state;if(B){if(B.rub>.12&&(rubT-=dt)<0){rubT=.17+Math.random()*.03;sound.brush(Math.min(1,B.rub/.7));}}}else if(was===0)sound.cloth();
  if(was>4&&Math.floor(beat/9.5)!==Math.floor(was/9.5))sound.sigh(.8+Math.random()*.4);});
 G.on('escape',()=>touch.now?touch.end():undefined);
 G.on('camera',c=>touch.camera(c));
 G.hands=Object.assign(touch,{TOUCHES,start:begin,beside,
  /** A key while she is with him: 1 to 5 choose (Escape ends, see above). true = it was for us. */
  key(code){if(!touch.now)return false;const m=/^(?:Digit|Numpad)([1-5])$/.exec(code);if(m){const t=TOUCHES[+m[1]-1];if(t.level>level()&&!touch.state.free)G.toast('🔒 '+t.word+': when '+name()+' knows you better (friendship '+t.level+')');else touch.change(t.id);return true;}return false;}});
}
