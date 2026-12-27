/* The row at the bottom while she stands with her horse: one round picture for each touch, and how well the two know each
   other; while she brushes, how far he shines already. And the small ✋ that starts it, for whoever has no keyboard. */
const CSS=`
#handsBar{position:fixed;left:50%;bottom:calc(20px + env(safe-area-inset-bottom));transform:translate(-50%,18px);z-index:8;display:flex;flex-direction:column;align-items:center;gap:8px;opacity:0;pointer-events:none;transition:opacity .22s,transform .22s;font-family:Nunito,system-ui,sans-serif}
#handsBar.on{opacity:1;pointer-events:auto;transform:translate(-50%,0)}
#handsBar .hb-who{display:flex;align-items:center;gap:9px;padding:4px 14px;border-radius:14px;background:rgba(20,20,30,.62);color:#fff;font-weight:800;font-size:14px;line-height:1.2;white-space:nowrap}
#handsBar .hb-who i{display:flex;gap:2px}
#handsBar .hb-who svg{width:14px;height:14px;fill:rgba(255,255,255,.28)}
#handsBar .hb-who svg.f{fill:#ff7d92}
#handsBar .hb-row{display:flex;gap:12px;align-items:flex-start}
#handsBar button{all:unset;box-sizing:border-box;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:5px;width:78px;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
#handsBar button b{position:relative;display:block;width:66px;height:66px;border-radius:50%;box-sizing:border-box;border:3px solid rgba(255,255,255,.85);background:#5b4a3a center/cover no-repeat;box-shadow:0 3px 12px rgba(0,0,0,.38);transition:transform .14s,border-color .14s}
#handsBar button:hover b{transform:scale(1.05)}
#handsBar button:focus-visible b{outline:3px solid #ffe9a8;outline-offset:2px}
#handsBar button.now b{border-color:#f2c14e;transform:scale(1.09)}
#handsBar button.lock b{filter:grayscale(.9) brightness(.62)}
#handsBar button span{font-size:12.5px;font-weight:800;color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.8),0 0 8px rgba(0,0,0,.45);text-align:center;line-height:1.15;white-space:nowrap}
#handsBar button em{position:absolute;right:-5px;top:-5px;min-width:20px;height:20px;padding:0 5px;box-sizing:border-box;border-radius:10px;background:rgba(20,20,30,.86);color:#fff;font:800 12px/20px Nunito,system-ui,sans-serif;text-align:center}
body.touch #handsBar button em.key{display:none}
#handsBar button.now.part b{border-color:transparent;background-clip:padding-box}
#handsBar button.part b:before{content:'';position:absolute;inset:-4px;border-radius:50%;background:conic-gradient(#f2c14e calc(var(--part)*1%),rgba(255,255,255,.42) 0);-webkit-mask:radial-gradient(closest-side,transparent calc(100% - 5px),#000 calc(100% - 4.4px));mask:radial-gradient(closest-side,transparent calc(100% - 5px),#000 calc(100% - 4.4px))}
#handsBar .hb-food{display:none;gap:8px;padding:5px 8px;border-radius:18px;background:rgba(20,20,30,.62)}
#handsBar .hb-food.on{display:flex}
#handsBar .hb-food button{width:auto;min-width:52px;height:46px;flex-direction:row;justify-content:center;gap:5px;padding:0 9px;border-radius:14px;background:rgba(255,255,255,.14);font-size:21px;line-height:1;color:#fff}
#handsBar .hb-food button span{font-size:26px;line-height:1}
#handsBar .hb-food button u{font:800 13px/1 Nunito,system-ui,sans-serif;text-decoration:none}
#handsBar .hb-food button.now{background:rgba(242,193,78,.42)}
#handsBar .hb-food button.none{opacity:.42}
#handsBar .hb-food button:focus-visible{outline:3px solid #ffe9a8;outline-offset:1px}
#handsBtn{all:unset;box-sizing:border-box;cursor:pointer;position:fixed;left:50%;bottom:calc(136px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:7;display:none;align-items:center;gap:8px;min-height:46px;padding:0 18px 0 5px;border-radius:24px;background:rgba(20,20,30,.66);border:1.5px solid rgba(255,255,255,.55);color:#fff;font:800 15px/1 Nunito,system-ui,sans-serif;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
#handsBtn.on{display:flex}
#handsBtn b{width:36px;height:36px;border-radius:50%;background:#5b4a3a center/cover no-repeat}
body.hands-on .se-act:not(#photoBtn),body.hands-on #touch>:not(#photoBtn),body.hands-on #wrCard,body.hands-on #wrSign,body.hands-on #seWay{display:none!important}
body.se-ov-open :is(#handsBar,#handsBtn),body.se-screen-open :is(#handsBar,#handsBtn),body.freecam :is(#handsBar,#handsBtn),body.posing :is(#handsBar,#handsBtn),body.pet-view :is(#handsBar,#handsBtn),body.summoning :is(#handsBar,#handsBtn){display:none!important}
@media (max-height:480px){#handsBar{bottom:calc(8px + env(safe-area-inset-bottom));gap:5px}#handsBar button{width:66px;gap:3px}#handsBar button b{width:52px;height:52px}#handsBar button span{font-size:11.5px}#handsBar .hb-row{gap:8px}#handsBtn{bottom:calc(112px + env(safe-area-inset-bottom))}body.hands-on.se-hud:not(.se-course):not(.se-ov-open) #toasts{top:calc(8px + env(safe-area-inset-top))!important;bottom:auto!important}}
@media (max-width:460px){#handsBar button{width:59px}#handsBar button b{width:51px;height:51px}#handsBar .hb-row{gap:4px}#handsBar button span{font-size:11.5px}}
@media (max-width:384px){#handsBar button{width:53px}#handsBar button b{width:47px;height:47px}#handsBar .hb-row{gap:3px}#handsBar button span{font-size:11px}}`;
const HEART='<svg viewBox="0 0 24 24" class="%"><path d="M12 21C5 15.4 2 12 2 8.2 2 5.300 4.300 3 7.200 3 9.100 3 10.900 4 12 5.600 13.100 4 14.900 3 16.800 3 19.700 3 22 5.300 22 8.200 22 12 19 15.400 12 21z"/></svg>';
export function createHandsBar({touches,pic,level,name,friend,choose,start,locked,give}){
 let bar=null,btn=null,shown='',near=false,told='',part=-1,fed='';const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 function make(){if(bar)return;const st=document.createElement('style');st.id='handsCss';st.textContent=CSS;document.head.appendChild(st);bar=document.createElement('div');bar.id='handsBar';bar.setAttribute('role','toolbar');bar.setAttribute('aria-label','Touch your horse');document.body.appendChild(bar);
  bar.addEventListener('click',e=>{const bite=e.target.closest('button[data-f]');if(bite){e.stopPropagation();bite.blur();give(bite.dataset.f);return;}const b=e.target.closest('button[data-t]');if(!b)return;e.stopPropagation();const t=touches.find(q=>q.id===b.dataset.t);if(t.level>level())locked(t);else choose(t.id);b.blur();});}
 function makeBtn(){if(btn)return;make();btn=document.createElement('button');btn.id='handsBtn';btn.addEventListener('click',e=>{e.stopPropagation();btn.blur();start();});document.body.appendChild(btn);}
 return {
  /** now: the touch going on, or null */
  show(now){const lv=now?level():0,key=now?now+'|'+lv+'|'+name():'';if(key===shown)return;shown=key;document.body.classList.toggle('hands-on',!!now);if(!now){bar?.classList.remove('on');return;}make();
   bar.innerHTML='<div class="hb-who"><span>'+esc(name())+' · '+esc(friend(lv))+'</span><i>'+[1,2,3,4,5].map(i=>HEART.replace('%',i<=lv?'f':'')).join('')+'</i></div><div class="hb-food"></div><div class="hb-row">'+touches.map((t,i)=>{const lock=t.level>lv;return '<button data-t="'+t.id+'" class="'+(t.id===now?'now ':'')+(lock?'lock':'')+'" aria-pressed="'+(t.id===now)+'" aria-label="'+esc(t.word+(lock?', at friendship '+t.level:''))+'"><b style="background-image:url('+pic(t.id)+')">'+(lock?'<em>♥ '+t.level+'</em>':'<em class="key">'+(i+1)+'</em>')+'</b><span>'+esc(t.word)+'</span></button>';}).join('')+'</div>';
   bar.classList.add('on');told='';part=-1;fed='';},
  /** what she can hold out to him: [{k,label,icon,n}] (n: how many she has, null: as many as she likes); now: which one he gets */
  foods(list,now){if(!bar)return;const w=bar.querySelector('.hb-food'),key=list.map(f=>f.k).join();
   if(key!==fed){fed=key;w.classList.toggle('on',list.length>0);w.innerHTML=list.map(f=>'<button data-f="'+esc(f.k)+'" title="'+esc(f.label)+'"><span>'+f.icon+'</span>'+(f.n===null?'':'<u></u>')+'</button>').join('');}
   // the row stays as it is while she feeds him, so that no tap goes astray: only the numbers change
   list.forEach((f,i)=>{const b=w.children[i],u=b.querySelector('u'),n=String(f.n),none=f.n===0;if(u&&u.textContent!==n)u.textContent=n;b.classList.toggle('now',f.k===now);b.classList.toggle('none',none);const say=none?f.label+': none left':'Give '+f.label+(f.n===null?'':', you have '+n);if(b.getAttribute('aria-label')!==say)b.setAttribute('aria-label',say);});},
  /** words in place of the friendship (null: the friendship again), and how much of it is done, 0..1 (null: no ring) */
  tell(text,much){if(!shown)return;const say=text||'',p=much===null?-1:Math.round(much*100);if(say!==told){told=say;const w=bar.querySelector('.hb-who');w.firstChild.textContent=say||name()+' · '+friend(level());w.lastChild.style.display=say?'none':'';}
   if(p!==part){part=p;const b=bar.querySelector('button.now');b?.classList.toggle('part',p>=0);b?.style.setProperty('--part',Math.max(0,p));}},
  /** the ✋ while she stands near him with nothing to do */
  offer(on){if(on===near)return;near=on;if(!on){btn?.classList.remove('on');return;}makeBtn();btn.innerHTML='<b style="background-image:url('+pic('stroke')+')"></b><span>Stroke '+esc(name())+'</span>';btn.classList.add('on');},
 };
}
