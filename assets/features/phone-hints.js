/* A phone held upright shows a narrow strip of the world. Said once, in passing: turned sideways one sees much more.
   The card stands in nobody's way, goes by itself, and is gone at once when the phone is turned. It comes twice at the
   most, never over a screen or a question, and never on a computer. */
const KEY='mlrTurn',TIMES=2,SHOWN=9000,WAIT=6000;
export function install(G){
 if(!G.small||G.small.computer||typeof document==='undefined')return;
 const upright=()=>innerHeight>innerWidth*1.2,count=()=>{try{return +localStorage.getItem(KEY)||0;}catch{return TIMES;}},note=n=>{try{localStorage.setItem(KEY,String(n));}catch{}};
 if(count()>=TIMES)return;
 let card=null,free=0,done=false;
 const busy=()=>{const b=document.body.classList;if(document.getElementById('load')||b.contains('se-screen-open')||b.contains('se-ov-open')||b.contains('nohud'))return true;if(['#stall','#seChar.on','#dlg'].some(s=>{const e=document.querySelector(s);return e&&e.checkVisibility?.();}))return true;return !!G.seFrame?.framed?.();};
 function show(){card=document.createElement('div');card.id='turnHint';card.setAttribute('role','status');
  card.innerHTML='<svg viewBox="0 0 64 64" width="46" height="46" aria-hidden="true"><g fill="none" stroke="#fff6e2" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><g class="ph"><rect x="21" y="9" width="22" height="42" rx="5"/><path d="M29 45h6"/></g><path d="M8 40a26 26 0 0 0 11 15M8 40l-3 7M8 40l7 3" opacity=".75"/></g></svg><span><b>Turn your phone sideways</b>You see much more of the world.</span>';
  const style=document.createElement('style');style.textContent='#turnHint{position:fixed;z-index:13;left:50%;top:calc(264px + env(safe-area-inset-top));transform:translateX(-50%);display:flex;gap:12px;align-items:center;width:max-content;max-width:calc(100vw - 40px);padding:10px 18px 10px 12px;border-radius:16px;background:#3b2a1ce8;color:#fff6e2;font:500 14px/1.35 Nunito,system-ui,sans-serif;box-shadow:0 6px 22px rgba(0,0,0,.35);animation:turnIn .4s both}#turnHint b{display:block;font-size:16px;font-weight:800}#turnHint svg{flex:none}#turnHint .ph{transform-origin:32px 30px;animation:turnPh 2.4s ease-in-out infinite}@keyframes turnPh{0%,22%{transform:none}52%,82%{transform:rotate(-90deg)}100%{transform:none}}@keyframes turnIn{from{opacity:0;transform:translate(-50%,-12px)}}@media(prefers-reduced-motion:reduce){#turnHint,#turnHint .ph{animation:none}}';
  card.append(style);card.onclick=hide;document.body.append(card);note(count()+1);setTimeout(hide,SHOWN);}
 function hide(){card?.remove();card=null;done=true;}
 const watch=setInterval(()=>{if(done||!upright()){if(card)hide();if(done||count()>=TIMES)clearInterval(watch);return;}if(card){if(busy())hide();return;}free=busy()?0:free+500;if(free>=WAIT)show();},500);
}
