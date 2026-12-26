/* What the feast shows on the screen: one small sign at the top while riding, one big button
   under the right thumb, and a card that never stops the ride. */
const esc=v=>String(v).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
export function createFeastUI({onHang,onStop,stopLabel='Stop for tonight',document:d=document}){
 const css=d.createElement('style');css.id='wreathRoadCss';css.textContent=`
#wrSign{position:fixed;left:50%;top:calc(12px + env(safe-area-inset-top));transform:translateX(-50%);z-index:7;display:none;align-items:center;gap:12px;padding:9px 18px 9px 12px;border-radius:16px;background:rgba(24,38,45,.80);border:1px solid rgba(255,226,170,.30);color:#fff6e2;font:800 16px/1.2 Nunito,system-ui,sans-serif;pointer-events:none;box-shadow:0 6px 20px rgba(8,14,20,.28);white-space:nowrap}
#wrSign.on{display:flex}#wrArrow{width:38px;height:38px;border-radius:50%;background:rgba(255,206,120,.16);display:grid;place-items:center;flex:none}
#wrArrow i{display:block;width:0;height:0;border-left:8px solid transparent;border-right:8px solid transparent;border-bottom:17px solid #ffd58c;transform-origin:50% 55%}
#wrSign small{display:block;font-weight:700;font-size:13px;color:#ffe0a6;margin-top:1px}
#wrStop{position:relative;pointer-events:auto;flex:none;width:32px;height:32px;margin:0 -6px 0 4px;padding:0;border-radius:50%;border:1px solid rgba(255,226,170,.42);background:rgba(255,246,226,.12);color:#fff6e2;font:800 15px/1 Nunito,system-ui,sans-serif;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}#wrStop::after{content:'';position:absolute;inset:-9px}#wrStop:hover,#wrStop:focus-visible{background:rgba(255,246,226,.28)}
#wrDots{display:flex;gap:5px;margin-top:5px}#wrDots i{width:8px;height:8px;border-radius:50%;background:rgba(255,240,210,.22)}#wrDots i.lit{background:#ffc766;box-shadow:0 0 7px #ffb23f}
#wrHang{position:fixed;left:50%;bottom:calc(104px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:9;display:none;align-items:center;justify-content:center;gap:10px;min-height:58px;padding:0 26px;border-radius:30px;border:2px solid #fff3d2;background:linear-gradient(#ffd98f,#f2b34e);color:#3b2308;font:900 20px/1 Nunito,system-ui,sans-serif;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none;box-shadow:0 8px 24px rgba(20,12,4,.35)}
#wrHang.on{display:flex}#wrHang:active{filter:brightness(.94)}#wrHang kbd{font:800 14px/1 Nunito,system-ui,sans-serif;border:1px solid rgba(59,35,8,.45);border-radius:6px;padding:4px 7px;background:rgba(255,255,255,.35)}
body.touch #wrHang kbd{display:none}
body.touch #wrHang{left:auto;transform:none;right:calc(18px + env(safe-area-inset-right));bottom:calc(112px + env(safe-area-inset-bottom));width:104px;height:104px;min-height:0;border-radius:50%;padding:8px;font-size:17px;line-height:1.12;text-align:center;white-space:normal}
#wrCard{position:fixed;left:50%;top:calc(86px + env(safe-area-inset-top));transform:translateX(-50%);z-index:8;display:none;width:min(430px,calc(100vw - 36px));box-sizing:border-box;padding:16px 20px 16px;border-radius:18px;background:#fff8e8;color:#40301f;border:1px solid #e6cf9d;box-shadow:0 14px 36px rgba(14,20,26,.35);font:600 16px/1.42 Nunito,system-ui,sans-serif}
#wrCard.on{display:block}#wrCard h3{margin:0 0 5px;font:900 21px/1.2 Nunito,system-ui,sans-serif;color:#7a3416}#wrCard p{margin:0 0 6px}#wrCard .wrGift{margin:8px 0 2px;padding:9px 12px;border-radius:11px;background:#f6e6bf;font-weight:800;color:#5a3a10}
#wrCard .wrRow{display:flex;gap:10px;margin-top:12px}#wrCard button{flex:1;min-height:46px;border-radius:12px;border:1px solid #d8bd82;background:#fffdf6;color:#4b371f;font:800 16px/1.1 Nunito,system-ui,sans-serif;cursor:pointer;touch-action:manipulation}#wrCard button.main{background:#a63f22;border-color:#8d3218;color:#fff8e8}
#wrVeil{position:fixed;inset:0;z-index:60;background:#0b1016;opacity:0;pointer-events:none;transition:opacity .8s}#wrVeil.on{opacity:1}
#wrFilm{position:fixed;inset:0;z-index:7;display:none;pointer-events:none}#wrFilm.on{display:block}#wrFilm::before,#wrFilm::after{content:'';position:absolute;left:0;right:0;height:8.5vh;background:#0b1016}#wrFilm::before{top:0}#wrFilm::after{bottom:0}
#wrFilm b{position:absolute;left:0;right:0;bottom:calc(8.5vh + 18px);text-align:center;font:800 23px/1.35 Nunito,system-ui,sans-serif;color:#fff4da;text-shadow:0 2px 10px rgba(0,0,0,.75);padding:0 24px;transition:opacity .6s}
#wrSkip{position:absolute;right:calc(18px + env(safe-area-inset-right));top:calc(8.5vh + 12px);min-height:44px;padding:0 18px;border-radius:22px;border:1px solid rgba(255,244,218,.5);background:rgba(16,24,30,.55);color:#fff4da;font:800 15px/1 Nunito,system-ui,sans-serif;pointer-events:auto;cursor:pointer}
body.wr-film :is(#seHudRoot,#seNavPlate,#seGoal,#seWay,#seRidePace,#touch,#stickZone,#seJump,#seNorth,#ctx,#questTrack,#sgFocus,#toasts,#tameHud,#seQuickToggle,#seQuickPanel,#hud,#hint,#dock,#mini,#mkMiniPlate,#chatFeed,#statusCard,#stamWrap,#seMount,#seWhistle,#rushQuick,#storyMode,#lifeProgress){opacity:0!important;pointer-events:none!important}
body.wr-ride :is(#seGoal,#seWay,#questTrack,#sgFocus,#rushQuick){display:none!important}
body.wr-reach #ctx{display:none!important}
body:is(.se-screen-open,.freecam,.posing,.summoning,.dialogue-open,.wr-film) :is(#wrSign,#wrHang,#wrCard){display:none!important}
@media(max-height:500px){.wrPage{display:flex;flex-direction:column}.wrPage .wrDo{order:-1}.wrPage p{margin:4px 0}#wrSign{padding:6px 14px 6px 8px;font-size:14px;gap:9px;top:calc(8px + env(safe-area-inset-top))}#wrArrow{width:32px;height:32px}#wrSign small{font-size:12px}
#wrCard{top:calc(62px + env(safe-area-inset-top));width:min(400px,calc(100vw - 40px));padding:11px 16px 12px;font-size:14.5px;line-height:1.34}body:not(.wr-ride) #wrCard{top:calc(8px + env(safe-area-inset-top))}#wrCard h3{font-size:18px;margin-bottom:3px}#wrCard .wrRow{margin-top:9px}#wrCard .wrGift{padding:7px 10px;margin-top:5px}#wrCard p{margin-bottom:3px}#wrCard button{min-height:44px;font-size:15px}#wrFilm b{font-size:18px;bottom:calc(8.5vh + 10px)}}
@media(max-width:600px) and (min-height:501px){#wrSign{top:calc(128px + env(safe-area-inset-top))}#wrCard{top:calc(196px + env(safe-area-inset-top))}}
/* On a small phone the first card is only a title and two buttons, so the stick and the menu stay free. */
@media(max-height:400px) and (max-width:760px){body:not(.wr-ride) #wrCard{left:auto!important;right:calc(12px + env(safe-area-inset-right));transform:none!important;width:300px}body:not(.wr-ride) #wrCard.wrFirst p+p{display:none}}
@media(max-width:600px) and (min-height:501px) and (max-height:640px){#wrCard{padding:11px 16px 12px;font-size:14.5px;line-height:1.34}#wrCard.wrFirst p+p{display:none}#wrCard h3{font-size:18px;margin-bottom:3px}}
`;d.head.appendChild(css);
 const add=(tag,id,html='')=>{const e=d.createElement(tag);e.id=id;e.innerHTML=html;d.body.appendChild(e);return e;};
 const sign=add('div','wrSign','<span id="wrArrow"><i></i></span><span><span id="wrName"></span><small id="wrHow"></small><span id="wrDots"></span></span><button id="wrStop" type="button">\u2715</button>'),hang=add('button','wrHang','<span>Hang the wreath</span><kbd>E</kbd>'),card=add('div','wrCard'),veil=add('div','wrVeil'),film=add('div','wrFilm','<b></b><button id="wrSkip" type="button">Skip</button>');
 hang.type='button';sign.setAttribute('role','status');card.setAttribute('role','status');
 const $=id=>d.getElementById(id),needle=$('wrArrow').firstChild,name=$('wrName'),how=$('wrHow'),dots=$('wrDots'),line=film.querySelector('b');
 const text=(e,v)=>{if(e.textContent!==v)e.textContent=v;};
 // The button answers the moment a thumb touches it: at a trot the post is soon behind.
 let pressed=0;const press=e=>{e.preventDefault();e.stopPropagation();const now=performance.now();if(now-pressed<250)return;pressed=now;onHang();hang.blur();};
 hang.addEventListener('pointerdown',press);hang.addEventListener('click',press);
 // A road can be left at any moment: the lights stay, and the other goals come back.
 const stop=$('wrStop');stop.title=stopLabel;stop.setAttribute('aria-label',stopLabel);stop.addEventListener('pointerdown',e=>e.stopPropagation());stop.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();stop.blur();onStop?.();});
 let cardTimer=0,shownDots='';
 const api={
  sign(o){sign.classList.toggle('on',!!o);d.body.classList.toggle('wr-ride',!!o);if(!o)return;text(name,o.name);text(how,o.how);needle.style.transform='rotate('+Math.round(o.turn*-57.2958)+'deg)';$('wrArrow').style.display=o.turn==null?'none':'';
   const key=o.lit.map(v=>v?1:0).join('');if(key!==shownDots){shownDots=key;dots.innerHTML=o.lit.map(v=>'<i'+(v?' class="lit"':'')+'></i>').join('');}},
  reach(on){hang.classList.toggle('on',!!on);d.body.classList.toggle('wr-reach',!!on);},
  card(o){clearTimeout(cardTimer);if(!o){card.classList.remove('on');return;}
   card.classList.toggle('wrFirst',!!o.first);card.innerHTML='<h3>'+esc(o.title)+'</h3>'+(o.lines||[]).map(l=>'<p>'+esc(l)+'</p>').join('')+(o.gift?'<div class="wrGift">'+esc(o.gift)+'</div>':'')+(o.buttons?.length?'<div class="wrRow">'+o.buttons.map((b,i)=>'<button type="button" data-i="'+i+'"'+(b.main?' class="main"':'')+'>'+esc(b.label)+'</button>').join('')+'</div>':'');
   card.classList.add('on');for(const b of card.querySelectorAll('button'))b.onclick=e=>{e.stopPropagation();const pick=o.buttons[+b.dataset.i];api.card(null);b.blur();pick.go?.();};
   if(o.seconds)cardTimer=setTimeout(()=>api.card(null),o.seconds*1000);},
  get cardOpen(){return card.classList.contains('on');},
  veil(on){veil.classList.toggle('on',!!on);},
  film(on,onSkip){film.classList.toggle('on',!!on);d.body.classList.toggle('wr-film',!!on);if(on)$('wrSkip').onclick=e=>{e.stopPropagation();onSkip?.();};},
  line(v){line.style.opacity=v?1:0;if(v)text(line,v);},
  dispose(){for(const e of [css,sign,hang,card,veil,film])e.remove();d.body.classList.remove('wr-ride','wr-reach','wr-film');}
 };
 return api;
}
