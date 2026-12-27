/* What Letter Day shows on the screen: a small sign at the top, the open post bag with its wax seals at the
   bottom, one big button under the right thumb, cards that never stop the ride, and sheets of paper to read. */
import {ORDER} from './art.js?v=letters-1';
const esc=v=>String(v).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const SHEET=new URL('./signs-colour.webp',import.meta.url).href+'?v=letters-1';
/* the picture of a letter, cut from the sheet of enamel signs */
export const picture=(key,cls='')=>{const i=ORDER.indexOf(key);return '<i class="ldPic '+cls+'" style="background-image:url('+SHEET+');background-position:'+(i%5)*25+'% '+Math.floor(i/5)*25+'%"></i>';};
const CSS=`
.ldPic{display:block;background-size:500% 500%;border-radius:50%;aspect-ratio:1}
#ldSign{position:fixed;left:50%;top:calc(12px + env(safe-area-inset-top));transform:translateX(-50%);z-index:7;display:none;align-items:center;gap:12px;padding:8px 16px 8px 11px;border-radius:16px;background:rgba(28,40,58,.82);border:1px solid rgba(255,236,200,.32);color:#fff8ea;font:800 16px/1.2 Nunito,system-ui,sans-serif;pointer-events:none;box-shadow:0 6px 20px rgba(8,14,20,.28);white-space:nowrap}
#ldSign.on{display:flex}#ldArrow{width:42px;height:42px;border-radius:50%;background:rgba(255,226,170,.16);display:grid;place-items:center;flex:none}
#ldArrow b{display:block;width:0;height:0;border-left:8px solid transparent;border-right:8px solid transparent;border-bottom:17px solid #ffd79a;transform-origin:50% 55%}
#ldArrow .ldPic{width:42px}#ldSign small{display:block;font-weight:700;font-size:13px;color:#ffe6bb;margin-top:1px}
#ldStop{position:relative;pointer-events:auto;flex:none;width:32px;height:32px;margin:0 -5px 0 4px;padding:0;border-radius:50%;border:1px solid rgba(255,236,200,.42);background:rgba(255,246,226,.12);color:#fff8ea;font:800 15px/1 Nunito,system-ui,sans-serif;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}#ldStop::after{content:'';position:absolute;inset:-9px}#ldStop:hover,#ldStop:focus-visible{background:rgba(255,246,226,.28)}
#ldBag{position:fixed;left:50%;bottom:calc(82px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:8;display:none;gap:7px;padding:8px 12px 9px;border-radius:20px;background:linear-gradient(#8e2f27,#6d1f1b);border:2px solid #5a1815;box-shadow:inset 0 0 0 1px rgba(255,220,180,.28),0 8px 24px rgba(20,8,6,.36);touch-action:manipulation}
#ldBag.on{display:flex}
#ldBag button{position:relative;width:60px;height:60px;padding:0;border:0;border-radius:50%;background:radial-gradient(circle at 36% 30%,#d9574a,#a72a24 58%,#7d1a18);box-shadow:0 2px 5px rgba(20,6,4,.5),inset 0 1px 1px rgba(255,220,200,.45);cursor:pointer;display:grid;place-items:center;transition:transform .16s,box-shadow .16s;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
#ldBag .ldPic{width:46px;pointer-events:none}
#ldBag button.held{transform:translateY(-13px) scale(1.16);box-shadow:0 0 0 4px #ffe3a4,0 9px 16px rgba(20,6,4,.5)}
#ldBag button.gone{visibility:hidden}#ldBag button.back{animation:ldNo .45s}
#ldBag kbd{position:absolute;right:-3px;bottom:-3px;min-width:19px;height:19px;border-radius:7px;background:#fff6e2;color:#5a2018;font:800 12px/19px Nunito,system-ui,sans-serif;text-align:center;box-shadow:0 1px 2px rgba(0,0,0,.4)}
@keyframes ldNo{0%,100%{margin-left:0}20%,60%{margin-left:-7px}40%,80%{margin-left:7px}}
#ldGo{position:fixed;left:50%;bottom:calc(186px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:9;display:none;align-items:center;justify-content:center;gap:10px;min-height:58px;padding:0 26px;border-radius:30px;border:2px solid #fff3d2;background:linear-gradient(#ffd98f,#f2b34e);color:#3b2308;font:900 20px/1 Nunito,system-ui,sans-serif;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none;box-shadow:0 8px 24px rgba(20,12,4,.35)}
#ldGo.on{display:flex}#ldGo:active{filter:brightness(.94)}#ldGo kbd{font:800 14px/1 Nunito,system-ui,sans-serif;border:1px solid rgba(59,35,8,.45);border-radius:6px;padding:4px 7px;background:rgba(255,255,255,.35)}
#ldGo.low{bottom:calc(92px + env(safe-area-inset-bottom))}
body.touch :is(#ldGo,#ldBag) kbd{display:none}
body.touch #ldGo{left:auto;transform:none;right:calc(18px + env(safe-area-inset-right));bottom:calc(112px + env(safe-area-inset-bottom));width:104px;height:104px;min-height:0;border-radius:50%;padding:8px;font-size:17px;line-height:1.12;text-align:center;white-space:normal}
#ldCard{position:fixed;left:50%;top:calc(88px + env(safe-area-inset-top));transform:translateX(-50%);z-index:10;display:none;width:min(440px,calc(100vw - 36px));box-sizing:border-box;padding:16px 20px;border-radius:18px;background:#fffaf0;color:#33302f;border:1px solid #d9c9a8;box-shadow:0 14px 36px rgba(14,20,26,.35);font:600 16px/1.42 Nunito,system-ui,sans-serif}
#ldCard.on{display:block}#ldCard h3{margin:0 0 5px;font:900 21px/1.2 Nunito,system-ui,sans-serif;color:#8a2a22}#ldCard p{margin:0 0 6px}.ldGift{margin:8px 0 2px;padding:9px 12px;border-radius:11px;background:#f7e3c1;font-weight:800;color:#5a3110}
.ldRow{display:flex;gap:10px;margin-top:12px}.ldRow button,.ldLines button{flex:1;min-height:46px;border-radius:12px;border:1px solid #d5c09a;background:#fffdf7;color:#4b371f;font:800 16px/1.15 Nunito,system-ui,sans-serif;cursor:pointer;touch-action:manipulation;padding:6px 12px}.ldRow button.main{background:#a32f26;border-color:#84231c;color:#fff8ea}
#ldNote{position:fixed;left:50%;top:calc(82px + env(safe-area-inset-top));transform:translate(-50%,-6px);z-index:7;padding:7px 15px;border-radius:12px;background:rgba(255,250,238,.95);color:#4a2f1c;font:800 15px/1.25 Nunito,system-ui,sans-serif;opacity:0;pointer-events:none;transition:opacity .25s,transform .25s;box-shadow:0 5px 16px rgba(14,20,26,.26);max-width:calc(100vw - 40px);text-align:center}#ldNote.on{opacity:1;transform:translate(-50%,0)}
#ldPaper{position:fixed;inset:0;z-index:62;display:none;place-items:center;background:rgba(16,18,24,.46);padding:14px;box-sizing:border-box}#ldPaper.on{display:grid}
.ldSheet{position:relative;box-sizing:border-box;color:#2c2a3a;background:linear-gradient(100deg,rgba(120,90,40,.10),transparent 18% 82%,rgba(120,90,40,.12)),repeating-linear-gradient(#fbf3df 0 30px,#eadfc4 30px 31px);box-shadow:0 18px 44px rgba(10,10,16,.45),inset 0 0 40px rgba(150,110,50,.18);border-radius:3px 5px 4px 6px;font:500 20px/31px "Noteworthy","Bradley Hand","Segoe Print","Ink Free","Comic Sans MS",cursive,Nunito,sans-serif}
#ldPaper .ldSheet{width:min(560px,100%);max-height:100%;overflow:auto;padding:30px 34px 24px;transform:rotate(-.6deg)}
.ldSheet p{margin:0 0 9px}.ldSheet .ldTo{font-weight:700}.ldSheet .ldFrom{text-align:right;font-weight:700}
.ldSheet small{font:800 14px/1.3 Nunito,system-ui,sans-serif;color:#8a5a34;margin-left:8px;white-space:nowrap}
.ldSheet .ldStamp{display:flex;align-items:center;gap:12px;margin-top:6px}.ldStamp .ldPic{width:74px;flex:none}
#ldPaper .ldSays{margin:15px -10px 0;padding:11px 15px;border-radius:12px;background:#fffdf7;border:1px solid #dfcfab;font:700 16px/1.42 Nunito,system-ui,sans-serif;color:#3b332b}.ldSays b{color:#8a2a22}
#ldPaper .ldRow{margin:15px -10px 0;font-family:Nunito}.ldLines{display:grid;gap:8px;margin:8px 0 6px}.ldLines button{font:500 18px/1.35 "Noteworthy","Bradley Hand","Segoe Print","Ink Free",cursive,Nunito,sans-serif;text-align:left;min-height:50px;background:rgba(255,255,255,.55)}.ldLines button:hover,.ldLines button:focus-visible{background:#fff;border-color:#a32f26}
#ldVeil{position:fixed;inset:0;z-index:60;background:#0b1016;opacity:0;pointer-events:none;transition:opacity .8s}#ldVeil.on{opacity:1}
.ldPage .ldRounds{display:grid;gap:8px;margin:10px 0}.ldRound{display:flex;align-items:center;gap:10px;padding:8px 12px;border-radius:12px;background:#fff8ea;border:1px solid #e4d3ad;font-weight:800}.ldRound span:first-child{flex:1;min-width:0}.ldRound small{display:block;font-weight:600;color:#7a6243}.ldRound .ldPic{width:30px;opacity:.28;filter:grayscale(1)}.ldRound .ldPic.in{opacity:1;filter:none}.ldSeals{display:flex;gap:4px;flex:none}
.ldPage .ldDo{display:flex;flex-wrap:wrap;gap:10px;margin:12px 0}.ldPage .ldGiftRow{display:flex;align-items:center;gap:10px;margin:8px 0}.ldPage .ldGiftRow b{flex:1}
#ldPaper .ldSheet>.ldPic{float:right;margin:-4px -4px 6px 14px;width:62px;shape-outside:circle(50%)}.ldBook{align-items:center}.ldBook button{flex:none;min-width:54px}.ldBook button.main{flex:1}.ldBook b{flex:1;text-align:center;font:800 16px/1 Nunito,system-ui,sans-serif;color:#7a5a34;white-space:nowrap}
body.ld-film :is(#seHudRoot,#seNavPlate,#seGoal,#seWay,#seRidePace,#touch,#stickZone,#seJump,#seNorth,#ctx,#questTrack,#sgFocus,#toasts,#tameHud,#seQuickToggle,#seQuickPanel,#hud,#hint,#dock,#mini,#mkMiniPlate,#chatFeed,#statusCard,#stamWrap,#seMount,#seWhistle,#rushQuick,#storyMode,#lifeProgress){opacity:0!important;pointer-events:none!important}
body.ld-film #ldCard{top:auto;bottom:calc(5vh + env(safe-area-inset-bottom))}
body.ld-ride :is(#seGoal,#seWay,#questTrack,#sgFocus,#rushQuick){display:none!important}
body.ld-near #ctx{display:none!important}body.ld-bag:not(.touch) #ctx{bottom:176px}
body:is(.se-screen-open,.freecam,.posing,.summoning,.dialogue-open) :is(#ldSign,#ldBag,#ldGo,#ldCard,#ldNote){display:none!important}
@media(max-height:500px){body.touch.ld-bag #seRidePace{display:none!important}.ldPage{display:flex;flex-direction:column}.ldPage .ldDo{order:-1;margin-top:0}
#ldSign{padding:5px 12px 5px 7px;font-size:14px;gap:9px;top:calc(8px + env(safe-area-inset-top))}#ldArrow,#ldArrow .ldPic{width:36px;height:36px}#ldSign small{font-size:12px}#ldNote{top:calc(62px + env(safe-area-inset-top));font-size:14px}
#ldBag{gap:4px;padding:5px 8px 6px;bottom:calc(8px + env(safe-area-inset-bottom))}#ldBag button{width:46px;height:46px}#ldBag .ldPic{width:36px}#ldBag button.held{transform:translateY(-8px) scale(1.12)}
#ldCard{top:calc(62px + env(safe-area-inset-top));width:min(410px,calc(100vw - 40px));padding:11px 16px 12px;font-size:14.5px;line-height:1.34}body:not(.ld-ride) #ldCard{top:calc(8px + env(safe-area-inset-top))}#ldCard h3{font-size:18px;margin-bottom:3px}#ldCard p{margin-bottom:3px}#ldCard .ldRow{margin-top:9px}.ldGift{padding:7px 10px;margin-top:5px}.ldRow button{min-height:44px;font-size:15px}
#ldPaper .ldSheet{width:min(640px,100%);padding:16px 26px 14px;font-size:17px;line-height:26px;background-size:auto;background-image:linear-gradient(100deg,rgba(120,90,40,.10),transparent 18% 82%,rgba(120,90,40,.12)),linear-gradient(#fbf3df,#f6ecd4)}#ldPaper .ldSays{margin-top:8px;padding:8px 12px;font-size:14.5px}#ldPaper .ldRow{margin-top:9px}#ldPaper .ldSheet>.ldPic{width:48px;margin-top:-2px}.ldLines button{min-height:44px;font-size:16px}.ldStamp .ldPic{width:54px}}
@media(max-width:600px) and (min-height:501px){#ldSign{top:calc(128px + env(safe-area-inset-top))}#ldNote{top:calc(196px + env(safe-area-inset-top))}#ldCard{top:calc(196px + env(safe-area-inset-top))}#ldBag{gap:4px;padding:6px 8px 7px;bottom:calc(var(--ldBagUp,232px) + env(safe-area-inset-bottom))}#ldBag button{width:48px;height:48px}#ldBag .ldPic{width:37px}#ldPaper .ldSheet{padding:22px 22px 18px;font-size:18px}.ldRound .ldPic{width:24px}.ldPage>p:first-child::before{content:'';float:right;width:46px;height:30px}
html body.touch.ld-bag.se-hud #toasts{bottom:calc(var(--ldBagUp,232px) + 76px + env(safe-area-inset-bottom))!important}body.touch.ld-near :is(#seMount,#seJump),body.touch.ld-bag :is(#tSpr,#tTrick){visibility:hidden!important}.ldPage .ldDo button{flex:1;min-height:50px;font-size:17px}}
@media(prefers-reduced-motion:reduce){#ldBag button,#ldNote{transition:none}#ldBag button.back{animation:none}}
`;
export function styleOnce(d=document){if(d.getElementById('letterDayCss'))return;const s=d.createElement('style');s.id='letterDayCss';s.textContent=CSS;d.head.appendChild(s);}
/* One sheet of paper, for the hand or for the album. */
export const sheet=([to,from,text],pic='')=>'<div class="ldSheet">'+pic+'<p class="ldTo">'+(to?'Dear '+esc(to):'My dear')+',</p><p>'+esc(text)+'</p><p class="ldFrom">'+esc(from)+'</p></div>';
export function createLetterUI({onGo,onPick,onStop,stopLabel,goLabel,document:d=document}){
 styleOnce(d);
 const add=(tag,id,html='')=>{const e=d.createElement(tag);e.id=id;e.innerHTML=html;d.body.appendChild(e);return e;};
 const sign=add('div','ldSign','<span id="ldArrow"></span><span><span id="ldName"></span><small id="ldHow"></small></span><button id="ldStop" type="button">\u2715</button>'),bag=add('div','ldBag'),go=add('button','ldGo','<span></span><kbd>E</kbd>'),card=add('div','ldCard'),note=add('div','ldNote'),paper=add('div','ldPaper'),veil=add('div','ldVeil');
 go.type='button';for(const e of [sign,card,note])e.setAttribute('role','status');bag.setAttribute('role','group');bag.setAttribute('aria-label','Post bag');paper.setAttribute('role','dialog');
 const $=id=>d.getElementById(id),arrow=$('ldArrow'),name=$('ldName'),how=$('ldHow'),goText=go.firstChild,text=(e,v)=>{if(e.textContent!==v)e.textContent=v;};
 text(goText,goLabel);
 // The button answers the moment a thumb touches it: at a trot the box is soon behind.
 let pressed=0;const press=e=>{e.preventDefault();e.stopPropagation();const now=performance.now();if(now-pressed<250)return;pressed=now;onGo();go.blur();};go.addEventListener('pointerdown',press);go.addEventListener('click',press);
 const stop=$('ldStop');stop.title=stopLabel;stop.setAttribute('aria-label',stopLabel);stop.addEventListener('pointerdown',e=>e.stopPropagation());stop.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();stop.blur();onStop?.();});
 let leaf=null,cardTimer=0,noteTimer=0,shown='',face='';
 bag.addEventListener('pointerdown',e=>{const b=e.target.closest('button');e.stopPropagation();if(!b)return;e.preventDefault();onPick(+b.dataset.i);});bag.addEventListener('click',e=>{e.stopPropagation();const b=e.target.closest('button');if(b&&e.detail===0)onPick(+b.dataset.i);b?.blur();});
 const wire=(box,buttons,shut)=>{for(const b of box.querySelectorAll('button[data-i]'))b.onclick=e=>{e.stopPropagation();const pick=buttons[+b.dataset.i];b.blur();shut();pick.go?.();};};
 const rows=buttons=>buttons?.length?'<div class="ldRow">'+buttons.map((b,i)=>'<button type="button" data-i="'+i+'"'+(b.main?' class="main"':'')+'>'+esc(b.label)+'</button>').join('')+'</div>':'';
 const api={
  sign(o){sign.classList.toggle('on',!!o);d.body.classList.toggle('ld-ride',!!o);if(!o)return;text(name,o.name);text(how,o.how);const f=o.picture||'';if(f!==face||!arrow.firstChild){face=f;arrow.innerHTML=f?picture(f):'<b></b>';}if(!f)arrow.firstChild.style.transform='rotate('+Math.round(o.turn*-57.2958)+'deg)';},
  /* letters: [{key,label,gone}], held: its number */
  bag(o){bag.classList.toggle('on',!!o);d.body.classList.toggle('ld-bag',!!o);if(!o)return;const key=o.letters.map(l=>l.key+(l.gone?1:0)).join()+'|'+o.held;if(key===shown)return;const same=shown.split('|')[0]===key.split('|')[0];shown=key;
   if(!same)bag.innerHTML=o.letters.map((l,i)=>'<button type="button" data-i="'+i+'" aria-label="'+esc(l.label)+'"'+(l.gone?' class="gone" tabindex="-1"':'')+'>'+picture(l.key)+'<kbd>'+(i+1)+'</kbd></button>').join('');
   [...bag.children].forEach((b,i)=>{b.classList.toggle('held',i===o.held&&!o.letters[i].gone);b.setAttribute('aria-pressed',i===o.held);});},
  shake(i){const b=bag.children[i];if(!b)return;b.classList.remove('back');void b.offsetWidth;b.classList.add('back');setTimeout(()=>b.classList.remove('back'),500);},
  go(label,low=false){go.classList.toggle('on',!!label);go.classList.toggle('low',low);d.body.classList.toggle('ld-near',!!label);if(label)text(goText,label);},
  note(v,seconds=3.4){clearTimeout(noteTimer);text(note,v);note.classList.add('on');noteTimer=setTimeout(()=>note.classList.remove('on'),seconds*1000);},
  card(o){clearTimeout(cardTimer);if(!o){card.classList.remove('on');return;}
   card.innerHTML='<h3>'+esc(o.title)+'</h3>'+(o.lines||[]).map(l=>'<p>'+esc(l)+'</p>').join('')+(o.gift?'<div class="ldGift">'+esc(o.gift)+'</div>':'')+rows(o.buttons);card.classList.add('on');if(o.buttons)wire(card,o.buttons,()=>api.card(null));if(o.seconds)cardTimer=setTimeout(()=>api.card(null),o.seconds*1000);},
  get cardOpen(){return card.classList.contains('on');},
  /* a letter in the hand: {letter:[to,from,text], says:{who,text}, html, buttons} */
  paper(o){leaf=null;if(!o){paper.classList.remove('on');paper.innerHTML='';return;}
   const says=o.says?'<div class="ldSays"><b>'+esc(o.says.who)+':</b> '+esc(o.says.text)+'</div>':'',end=says+rows(o.buttons);paper.innerHTML=(o.html||sheet(o.letter)).replace(/<\/div>$/,end+'</div>');paper.classList.add('on');wire(paper,o.buttons,()=>api.paper(null));paper.querySelector('button.main')?.focus({preventScroll:true});},
  get paperOpen(){return paper.classList.contains('on');},
  /* the sentence for Grandpa Wren is picked, never typed */
  write({title,lines,from,pick}){paper.innerHTML='<div class="ldSheet"><p class="ldTo">'+esc(title)+'</p><div class="ldLines">'+lines.map((l,i)=>'<button type="button" data-i="'+i+'">'+esc(l)+'</button>').join('')+'</div><p class="ldFrom">'+esc(from)+'</p></div>';paper.classList.add('on');wire(paper,lines.map((_,i)=>({go:()=>pick(i)})),()=>api.paper(null));},
  /* the letters one after another, like the pages of a book */
  book(pages,label,at=0){let i=at;const n=pages.length,show=()=>{paper.innerHTML=pages[i].replace(/<\/div>$/,'<div class="ldRow ldBook"><button type="button" data-t="-1" aria-label="Back">\u2039</button><b>'+(i+1)+' / '+n+'</b><button type="button" data-t="1" aria-label="Next">\u203a</button><button type="button" class="main">'+esc(label)+'</button></div></div>');
    for(const b of paper.querySelectorAll('button[data-t]'))b.onclick=e=>{e.stopPropagation();turn(+b.dataset.t);};paper.querySelector('button.main').onclick=e=>{e.stopPropagation();api.paper(null);};},turn=k=>{i=(i+k+n)%n;show();};
   leaf=turn;show();paper.classList.add('on');},
  /* Escape puts the paper down, the arrows turn the page */
  key(code){if(!paper.classList.contains('on'))return false;if(code==='Escape'){const b=paper.querySelector('button.main');if(b)b.click();else api.paper(null);return true;}if(leaf&&(code==='ArrowLeft'||code==='ArrowRight')){leaf(code==='ArrowLeft'?-1:1);return true;}return false;},
  film(on){d.body.classList.toggle('ld-film',!!on);},
  veil(on){veil.classList.toggle('on',!!on);},
  dispose(){clearTimeout(cardTimer);clearTimeout(noteTimer);for(const e of [sign,bag,go,card,note,paper,veil])e.remove();d.body.classList.remove('ld-ride','ld-near','ld-bag','ld-film');}
 };
 return api;
}
export {esc};
