/* What a valley tale writes on the screen: the way sign at the top, one line at a time at the bottom of a scene,
   and the page of the tale when it has ended. The talks themselves are the game's own talk cards. */
import {UI} from './words.mjs?v=valley-tales-1';
export const esc=v=>String(v).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const HUD='#seHudRoot,#seNavPlate,#seMenuBtn,#seMarketLbl,#seGoal,#seWay,#seRidePace,#touch,#stickZone,#stickBase,#stickKnob,#seJump,#seNorth,#ctx,#questTrack,#sgFocus,#toasts,#tameHud,#seQuickToggle,#seQuickPanel,#hud,#hint,#dock,#mini,#mkMiniPlate,#chatFeed,#statusCard,#stamWrap,#seMount,#seWhistle,#seCare,#rushQuick,#storyMode,#lifeProgress,#leadBtn,#flyBtn,#wallet,#seWallet,#sysBtns,#topbar,#photoBtn,#chatBar';
const CSS=`
#vtSign{position:fixed;left:50%;top:calc(12px + env(safe-area-inset-top));transform:translateX(-50%);z-index:7;display:none;align-items:center;gap:12px;padding:8px 14px 8px 10px;border-radius:16px;background:rgba(36,44,34,.84);border:1px solid rgba(244,232,196,.34);color:#fff9ea;font:800 16px/1.2 Nunito,system-ui,sans-serif;box-shadow:0 6px 20px rgba(8,14,10,.28);white-space:nowrap;pointer-events:none}
#vtSign.on{display:flex}#vtArrow{width:40px;height:40px;border-radius:50%;background:rgba(255,232,180,.16);display:grid;place-items:center;flex:none}
#vtArrow b{display:block;width:0;height:0;border-left:8px solid transparent;border-right:8px solid transparent;border-bottom:17px solid #ffdc9c;transform-origin:50% 55%}#vtArrow.ring b{width:16px;height:16px;border:3px solid #ffdc9c;border-radius:50%;transform:none!important}
#vtSign small{display:block;font-weight:700;font-size:13px;color:#ffeac0;margin-top:1px;white-space:normal;max-width:min(340px,52vw)}
#vtStop{position:relative;pointer-events:auto;flex:none;width:32px;height:32px;margin:0 -3px 0 2px;padding:0;border-radius:50%;border:1px solid rgba(255,236,200,.42);background:rgba(255,246,226,.12);color:#fff8ea;font:800 15px/1 Nunito,system-ui,sans-serif;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}#vtStop::after{content:'';position:absolute;inset:-9px}#vtStop:hover,#vtStop:focus-visible{background:rgba(255,246,226,.28)}
#vtPane{position:fixed;inset:0;z-index:61;display:none;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent;background:linear-gradient(180deg,transparent 58%,rgba(8,10,14,.42))}#vtPane.on{display:block}
#vtLine{position:absolute;left:50%;bottom:calc(6.5vh + env(safe-area-inset-bottom));transform:translate(-50%,8px);width:max-content;max-width:min(760px,calc(100vw - 48px));text-align:center;color:#fffaf0;font-family:Nunito,system-ui,sans-serif;opacity:0;transition:opacity .4s,transform .4s;text-shadow:0 1px 2px rgba(0,0,0,.8),0 2px 18px rgba(0,0,0,.65);pointer-events:none}
#vtLine.on{opacity:1;transform:translate(-50%,0)}#vtLine small{display:block;font-size:15px;font-weight:800;color:#ffe2a6;margin-bottom:3px}#vtLine b{display:block;font-size:clamp(20px,2.5vw,30px);font-weight:650;line-height:1.3}#vtLine.tells b{font-style:italic;font-weight:550}
#vtOn{position:absolute;right:calc(20px + env(safe-area-inset-right));bottom:calc(18px + env(safe-area-inset-bottom));color:rgba(255,250,240,.78);font:800 14px/1 Nunito,system-ui,sans-serif;text-shadow:0 1px 3px rgba(0,0,0,.8);opacity:0;transition:opacity .5s}#vtOn.on{opacity:1}
#vtNote{position:fixed;left:50%;bottom:calc(158px + env(safe-area-inset-bottom));transform:translate(-50%,6px);z-index:7;width:max-content;max-width:min(560px,calc(100vw - 40px));padding:9px 18px 10px;border-radius:14px;background:rgba(255,250,238,.95);color:#3b2c1a;font:700 18px/1.3 Nunito,system-ui,sans-serif;text-align:center;opacity:0;pointer-events:none;transition:opacity .25s,transform .25s;box-shadow:0 6px 20px rgba(14,20,26,.28)}#vtNote.on{opacity:1;transform:translate(-50%,0)}#vtNote small{display:block;font-size:13px;font-weight:800;color:#8a5a2a}
#vtVeil{position:fixed;inset:0;z-index:60;background:#0b0f14;opacity:0;pointer-events:none}
#vtPage{position:fixed;inset:0;z-index:63;display:none;align-items:center;justify-content:center;background:rgba(14,14,18,.55);padding:16px;box-sizing:border-box}#vtPage.on{display:flex}
#vtPage figure{margin:0;box-sizing:border-box;width:min(820px,100%);max-height:100%;overflow:auto;background:#fbf4e4;color:#3b2c1a;padding:14px 14px 18px;border-radius:6px;box-shadow:0 16px 54px rgba(0,0,0,.5);font-family:Nunito,system-ui,sans-serif}
#vtPage img{display:block;width:100%;aspect-ratio:16/9;max-height:56vh;object-fit:cover;border-radius:3px;background:#d9cdb2}#vtPage figcaption{display:flex;flex-wrap:wrap;align-items:center;gap:8px 18px;padding:14px 6px 0}#vtPage figcaption div{flex:1 1 300px;font-size:clamp(17px,2vw,21px);font-weight:700;line-height:1.35}#vtPage small{display:block;font-size:14px;font-weight:800;color:#8a6a3a;margin-bottom:2px}
#vtPage .vtGift{display:inline-block;margin-top:8px;padding:5px 12px;border-radius:10px;background:#f1dfb8;font-size:15px;font-weight:800;color:#5a3f16}#vtPage button{min-height:52px;padding:0 26px;border:0;border-radius:26px;background:#3b4a34;color:#fff8e6;font:800 17px/1 Nunito,system-ui,sans-serif;cursor:pointer;touch-action:manipulation}
.vtTales{display:grid;gap:12px}.vtTale{display:flex;gap:14px;align-items:stretch;background:#fffaf0;border:1px solid #e2d3ae;border-radius:14px;overflow:hidden}.vtTale img{width:min(38%,250px);aspect-ratio:16/10;object-fit:cover;flex:none;background:#d9cdb2}.vtTale.shut img{filter:grayscale(1) brightness(.92) contrast(.8);opacity:.75}.vtTale>div{flex:1;min-width:0;padding:11px 14px 12px 0;display:flex;flex-direction:column;gap:4px;align-items:flex-start}.vtTale b{font-size:17px}.vtTale p{margin:0 0 6px;font-size:14px;line-height:1.38}.vtTale button{margin-top:auto}
body.vt-film :is(${HUD}){opacity:0!important;pointer-events:none!important}
body.vt-way :is(#seWay,#sgFocus){display:none!important}
body:is(.se-screen-open,.se-ov-open,.freecam,.posing,.summoning,.dialogue-open,.vt-film,.ld-ride,.wr-ride,.se-course) :is(#vtSign,#vtNote){display:none!important}
#dlg .vtChoices{display:flex;flex-wrap:wrap;gap:10px}#dlg .vtChoices button{flex:1 1 180px}
@media(max-height:500px){#vtNote{bottom:calc(74px + env(safe-area-inset-bottom));font-size:16px;max-width:calc(100vw - 420px);min-width:240px}#vtSign{padding:5px 10px 5px 7px;font-size:14px;gap:9px;top:calc(8px + env(safe-area-inset-top))}#vtArrow{width:34px;height:34px}#vtSign small{font-size:12px}#vtLine{bottom:calc(4vh + env(safe-area-inset-bottom));max-width:min(620px,calc(100vw - 190px))}#vtLine b{font-size:19px}#vtPage figure{width:min(640px,100%);padding:10px 10px 12px}#vtPage img{max-height:52vh}}
@media(max-width:600px) and (min-height:501px){#vtNote{bottom:auto;top:calc(196px + env(safe-area-inset-top));font-size:16px}#vtSign{top:calc(128px + env(safe-area-inset-top))}#vtLine{bottom:calc(9vh + env(safe-area-inset-bottom));width:calc(100vw - 40px)}.vtTale{flex-direction:column;gap:0}.vtTale img{width:100%;aspect-ratio:16/8}.vtTale>div{padding:11px 14px 14px}.vtTale button{width:100%;min-height:48px}}
@media(prefers-reduced-motion:reduce){#vtLine{transition:none}}
`;
export function styleOnce(d=document){if(d.getElementById('valleyTalesCss'))return;const s=d.createElement('style');s.id='valleyTalesCss';s.textContent=CSS;d.head.appendChild(s);}
export function createUI({names,onStop,document:d=document}){
 styleOnce(d);const add=(tag,id,html='',to=d.body)=>{const e=d.createElement(tag);e.id=id;e.innerHTML=html;to.appendChild(e);return e;},text=(e,v)=>{if(e.textContent!==v)e.textContent=v;};
 const sign=add('div','vtSign','<span id="vtArrow"><b></b></span><span><span></span><small></small></span><button id="vtStop" type="button">\u2715</button>'),arrow=sign.children[0],name=sign.children[1].children[0],how=sign.children[1].children[1],stop=sign.children[2];
 const veil=add('div','vtVeil'),pane=add('div','vtPane'),line=add('div','vtLine','<small></small><b></b>',pane),onward=add('div','vtOn','',pane),page=add('div','vtPage'),note=add('div','vtNote','<small></small><span></span>');
 sign.setAttribute('role','status');note.setAttribute('role','status');line.setAttribute('role','status');line.setAttribute('aria-live','polite');page.setAttribute('role','dialog');stop.title=UI.rest;stop.setAttribute('aria-label',UI.rest);
 stop.addEventListener('pointerdown',e=>e.stopPropagation());stop.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();stop.blur();onStop?.();});
 let noteT=0,tap=null,dark=0,goal=0,rate=2,closed=null;
 pane.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();tap?.();});pane.addEventListener('click',e=>e.stopPropagation());
 const api={
  sign(o){sign.classList.toggle('on',!!o);d.body.classList.toggle('vt-way',!!o);if(!o)return;text(name,o.name);text(how,o.how);arrow.classList.toggle('ring',!!o.here);if(!o.here)arrow.firstChild.style.transform='rotate('+Math.round(o.turn*-57.2958)+'deg)';},
  get signed(){return sign.classList.contains('on')?{name:name.textContent,how:how.textContent}:null;},
  film(on){d.body.classList.toggle('vt-film',!!on);pane.classList.toggle('on',!!on);if(!on)api.line(null);},
  line(who,words){if(who===null){line.classList.remove('on');onward.classList.remove('on');api.said=null;return;}api.said=[who,words];line.firstChild.textContent=names[who]||'';line.firstChild.hidden=!who;line.classList.toggle('tells',!who);line.lastChild.textContent=words;line.classList.add('on');onward.classList.remove('on');},said:null,
  more(on){if(on)text(onward,d.body.classList.contains('touch')?'\u25b8':'E \u25b8');onward.classList.toggle('on',!!on);},
  /** Said in passing, while you ride: nothing stops for it. */
  note(who,words,sec=4){text(note.firstChild,who);text(note.lastChild,words);note.classList.add('on');noteT=sec;api.noted=words;},noted:null,
  onTap(f){tap=f;},press(){tap?.();},
  veil(to,sec=.6){goal=to;rate=1/Math.max(.02,sec);},get dark(){return dark;},
  page(o,done){if(!o){page.classList.remove('on');page.innerHTML='';closed=null;return;}page.innerHTML='<figure><img alt="" src="'+esc(o.picture)+'"><figcaption><div><small>'+esc(o.title)+'</small>'+esc(o.line)+(o.gift?'<br><span class="vtGift">'+esc(o.gift)+'</span>':'')+'</div><button type="button">'+esc(UI.keep)+'</button></figcaption></figure>';page.classList.add('on');closed=()=>{api.page(null);done?.();};const b=page.querySelector('button');b.onclick=e=>{e.stopPropagation();closed?.();};b.focus({preventScroll:true});},
  get paged(){return page.classList.contains('on');},closePage(){const f=closed;f?.();return !!f;},
  update(dt){if(noteT>0&&(noteT-=dt)<=0)note.classList.remove('on');if(dark!==goal){dark=goal>dark?Math.min(goal,dark+dt*rate):Math.max(goal,dark-dt*rate);veil.style.opacity=(dark*dark*(3-2*dark)).toFixed(3);}},
  clear(){api.film(false);api.veil(0,.5);api.onTap(null);}
 };return api;
}
