/* What is on the glass during a flight: a small line with the rings, one way out, two big buttons for thumbs, an arrow
 * when the next ring is behind you, and the card after the landing. Few words, large enough to read while flying. */
import {ribbonColour,featherSvg} from './feathers.mjs?v=air-school-1';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function createHud(G,{flights,onStop,onAgain,onNext,onDone,name=()=>'',hint=()=>''}){
 const style=document.createElement('style');style.textContent=`
 .air-chip,.air-card,.air-say{font-family:inherit;box-sizing:border-box;color:#26382f}
 .air-chip{position:fixed;left:50%;top:calc(16px + env(safe-area-inset-top));transform:translateX(-50%);z-index:8;display:flex;align-items:center;gap:14px;padding:9px 10px 9px 18px;border-radius:16px;background:#fffbf0f0;box-shadow:0 5px 22px #1f33422e;max-width:calc(100vw - 32px)}
 .air-chip[hidden],.air-say[hidden],.air-card[hidden],.air-hold[hidden],.air-arrow[hidden]{display:none!important}
 .air-chip b{display:block;font-size:17px;line-height:1.2}.air-chip span{display:block;font-size:14px;color:#566a5e;font-weight:650;white-space:nowrap}
 .air-dots{display:flex;gap:5px}.air-dots i{width:11px;height:11px;border-radius:50%;box-sizing:border-box;border:2px solid #b9b08f;transition:background .3s,border-color .3s}.air-dots i.on{background:#e6b14b;border-color:#c98f2d}.air-dots i.now{border-color:#3f6b86;box-shadow:0 0 0 3px #3f6b8626}.air-dots i.past{border-style:dotted}
 .air-stop,.air-card button{min-height:44px;padding:9px 16px;border-radius:12px;border:1px solid #c5bc9b;background:#fffdf6;color:#2b4a3c;font:750 15px/1.2 inherit;font-family:inherit;cursor:pointer;white-space:nowrap}.air-stop.lone{position:fixed;left:50%;transform:translateX(-50%);top:calc(16px + env(safe-area-inset-top));z-index:8}
 .air-stop:focus-visible,.air-card button:focus-visible,.air-hold:focus-visible{outline:3px solid #d49f3f;outline-offset:3px}
 .air-say{position:fixed;left:50%;top:calc(88px + env(safe-area-inset-top));transform:translateX(-50%);z-index:8;padding:9px 18px;border-radius:14px;background:#24483ad9;color:#fffbea;font-size:18px;font-weight:750;line-height:1.35;text-align:center;max-width:min(560px,calc(100vw - 48px))}
 .air-hold{position:fixed;z-index:9;border-radius:50%;border:2px solid #ffffffc9;background:#fffaf0d9;color:#274a3d;font:800 18px/1.1 inherit;font-family:inherit;box-shadow:0 4px 16px #1b2f4033;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;cursor:pointer;padding:0}
 .air-hold svg{display:block;margin:0 auto 3px;width:34px;height:34px}.air-hold.on{background:#f3d891;transform:scale(.96)}
 #airWings{width:124px;height:124px;right:calc(18px + env(safe-area-inset-right));bottom:calc(26px + env(safe-area-inset-bottom))}
 #airDown{width:90px;height:90px;right:calc(156px + env(safe-area-inset-right));bottom:calc(20px + env(safe-area-inset-bottom));font-size:16px}
 .air-arrow{position:fixed;z-index:8;width:58px;height:58px;margin:-29px 0 0 -29px;left:0;top:0;pointer-events:none;filter:drop-shadow(0 2px 5px #1b2f4066)}
 .air-card{position:fixed;left:50%;bottom:calc(5vh + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:12;width:min(540px,calc(100vw - 32px));max-height:calc(100vh - 32px);overflow:auto;padding:20px 24px 22px;border-radius:22px;background:#fffbf0f7;box-shadow:0 12px 48px #1f334244;text-align:center}
 .air-card h2{margin:0 0 4px;font-size:27px;line-height:1.2;letter-spacing:-.01em}.air-card p{margin:6px 0;font-size:17px;line-height:1.45;color:#4b6155}.air-feathers{display:flex;justify-content:center;gap:12px;margin:10px 0 4px}.air-feathers svg{width:54px;height:66px}
 .air-ribbon{display:inline-flex;align-items:center;gap:8px;margin:6px 0 2px;padding:7px 14px;border-radius:12px;background:#f2ead0;font-size:16px;font-weight:800}.air-ribbon i{width:17px;height:25px;box-sizing:border-box;border:1.5px solid #9c8350;border-radius:3px 3px 9px 9px}
 .air-buttons{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:14px}.air-card .first{background:#275b43;border-color:#275b43;color:#fffced}
 body.air-school #tJump,body.air-school #tGal,body.air-school #tTrick,body.air-school #touch,body.air-school #seJump,body.air-school #jumpBtn,body.air-school #galBtn,body.air-school #flyBtn,body.air-school #breathBtn,body.air-school #seEmote,body.air-school #seWhistle,body.air-school #photoBtn,body.air-school #seMount,body.air-school #seGoal,body.air-school #questTrack,body.air-school #seWay,body.air-school #hint,body.air-school #ctx,body.air-card-open #seRidePace,body.air-school #rushQuick,body.air-school #tameHud{display:none!important}
 body.se-screen-open .air-chip,body.se-screen-open .air-say,body.se-screen-open .air-hold,body.se-screen-open .air-arrow,body.se-screen-open .air-card,body.se-screen-open .air-stop.lone,body.freecam .air-chip,body.freecam .air-say,body.freecam .air-hold,body.freecam .air-arrow,body.freecam .air-card,body.posing .air-chip,body.posing .air-say,body.posing .air-hold,body.posing .air-arrow{display:none!important}
 @media(max-height:500px){.air-chip{top:calc(8px + env(safe-area-inset-top));padding:6px 7px 6px 14px}.air-chip b{font-size:15px}.air-chip span{font-size:13px}.air-say{top:calc(66px + env(safe-area-inset-top));font-size:16px;padding:7px 14px}.air-card{bottom:calc(8px + env(safe-area-inset-bottom));padding:12px 18px 14px}.air-card h2{font-size:22px}.air-card p{font-size:15px;margin:3px 0}.air-feathers{margin:4px 0}.air-feathers svg{width:40px;height:50px}.air-buttons{margin-top:8px}#airWings{width:108px;height:108px}#airDown{width:80px;height:80px;right:calc(138px + env(safe-area-inset-right))}}
 @media(max-width:560px){.air-chip{gap:9px;padding-left:13px}.air-dots{display:none}.air-stop{padding:9px 12px}}
 `;document.head.appendChild(style);
 const make=(tag,cls,html='')=>{const e=document.createElement(tag);e.className=cls;e.innerHTML=html;e.hidden=true;document.body.appendChild(e);return e;};
 const chip=make('section','air-chip','<div class="air-text"><b></b><span></span></div><div class="air-dots" aria-hidden="true"></div>'),stopB=document.createElement('button');stopB.type='button';stopB.className='air-stop';stopB.textContent='Stop flying';chip.appendChild(stopB);chip.setAttribute('aria-label','Flying school');
 const say=make('div','air-say');say.setAttribute('role','status');say.setAttribute('aria-live','polite');
 const wingArt='<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M5 27C6 14 17 6 36 5c-2 4-4 6-7 8 2 0 3 0 5-1-2 4-5 6-8 7l4 0c-3 4-7 5-11 5l3 1c-4 3-11 4-17 2Z" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><path d="M10 25c3-6 8-10 15-12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',downArt='<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 6v25M9 21l11 11 11-11" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
 const wings=make('button','air-hold',wingArt+'Wings'),downB=make('button','air-hold',downArt+'Down');wings.id='airWings';downB.id='airDown';wings.type=downB.type='button';
 const arrow=make('div','air-arrow','<svg viewBox="0 0 60 60" width="58" height="58" aria-hidden="true"><circle cx="30" cy="30" r="24" fill="#fffbf0e8"/><path d="M19 36 30 20l11 16-11-5Z" fill="#c98f2d" stroke="#8a5f17" stroke-width="1.5" stroke-linejoin="round"/></svg>'),spin=arrow.firstChild;
 const card=make('section','air-card');card.setAttribute('role','dialog');card.setAttribute('aria-label','After the flight');
 const press=()=>flights().press;let tut=null,f=null,quiet=false,sayT=0,last='',V=null;
 for(const [b,key] of [[wings,'beat'],[downB,'down']]){
  const set=on=>{press()[key]=on;b.classList.toggle('on',on);};
  b.addEventListener('pointerdown',e=>{e.preventDefault();try{b.setPointerCapture(e.pointerId);}catch(_){ }set(true);});for(const n of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(n,()=>set(false));
  b.addEventListener('contextmenu',e=>e.preventDefault());b.addEventListener('keydown',e=>{if(['Space','Enter'].includes(e.code)){e.preventDefault();e.stopPropagation();set(true);}});b.addEventListener('keyup',e=>{if(['Space','Enter'].includes(e.code))set(false);});b.addEventListener('blur',()=>set(false));
 }
 const guard=e=>{if(e.target.closest('button')&&['Space','Enter'].includes(e.code))e.stopPropagation();};chip.addEventListener('keydown',guard);card.addEventListener('keydown',guard);
 stopB.onclick=()=>onStop();
 const thumbs=()=>document.body.classList.contains('touch')||matchMedia('(pointer:coarse)').matches;
 card.addEventListener('click',e=>{const a=e.target.closest('[data-air]')?.dataset.air;if(a==='again')onAgain();else if(a==='next')onNext();else if(a==='done')onDone();});
 const title=chip.querySelector('b'),line=chip.querySelector('span'),dots=chip.querySelector('.air-dots');
 function tell(text,seconds=4.2){if(quiet||!text)return;say.textContent=thumbs()?text:text.replace(/\b(Hold|Tap) Wings\b/g,'$1 Space');say.hidden=false;sayT=seconds;}
 return{
  begin(flight){f=flight;if(tut===null)tut=globalThis._flyTut||0;globalThis._flyTut=1;document.body.classList.remove('air-card-open');quiet=!!f.spec.quiet;last='';sayT=0;say.hidden=card.hidden=arrow.hidden=true;document.body.classList.add('air-school');
   if(quiet){chip.hidden=true;stopB.classList.add('lone');document.body.appendChild(stopB);}else{stopB.classList.remove('lone');chip.appendChild(stopB);chip.hidden=false;}
   wings.hidden=downB.hidden=!thumbs();downB.hidden=true;title.textContent=name(f);dots.innerHTML=f.herd?'':f.run.rings.map(()=>'<i></i>').join('');
   if(!quiet)tell('Hold Wings to take off.',99);},
  phase(p,flight){if(!f)return;if(p==='air'){say.hidden=true;sayT=0;downB.hidden=!thumbs();if(!f.told){f.told=1;tell(hint(f),6);}else if(flight.downOn)tell('Coming down. Tap Wings to stay up.',3);}
   if(p==='down'){wings.hidden=downB.hidden=arrow.hidden=say.hidden=true;press().beat=press().down=false;}},
  say:tell,
  update(dt,flight,v){V=v;if(sayT>0&&sayT<90){sayT-=dt;if(sayT<=0)say.hidden=true;}
   if(!quiet){const text=v.phase==='ready'?hint(flight,true):v.phase==='down'?'':flight.herd?(v.ring>=v.rings?'Land where the ribbon flies':v.inPlace?'In your place, '+v.ring+' of '+v.rings:'Fly to the ring beside her'):v.next?'Ring '+(v.next.i+1)+' of '+v.rings:v.ring===v.rings?'Every ring! Now land':'Now land';
    if(text!==last){last=text;line.textContent=text;}
    if(!flight.herd)flight.run.rings.forEach((r,i)=>{const c=r.hit?'on':r===v.next?'now':r.past?'past':'';if(dots.children[i]&&dots.children[i].className!==c)dots.children[i].className=c;});}
   // The arrow shows only when the way on is not in the picture.
   const to=v.phase!=='air'||quiet&&!flight.spec.arrow?null:v.next||flight.land&&{x:flight.land.x,z:flight.land.z,y:flights().surface(flight.land.x,flight.land.z)+1};
   if(!to){arrow.hidden=true;return;}
   const c=G.camera,q=this.v||(this.v=new G.THREE.Vector3());q.set(to.x,to.y,to.z).applyMatrix4(c.matrixWorldInverse);const behind=q.z>-.5;const px=q.x,py=q.y;q.applyMatrix4(c.projectionMatrix);const inside=!behind&&Math.abs(q.x)<.86&&Math.abs(q.y)<.84;
   if(inside){arrow.hidden=true;return;}
   const w=innerWidth,h=innerHeight;let a=behind?Math.atan2(px,Math.min(-.2,py)*.35):Math.atan2(q.x*w,q.y*h);const X=Math.sin(a),Y=Math.cos(a),k=Math.min((w/2-70)/Math.max(.001,Math.abs(X)),(h/2-(h<500?84:120))/Math.max(.001,Math.abs(Y)));
   arrow.hidden=false;arrow.style.transform='translate('+(w/2+X*k).toFixed(0)+'px,'+(h/2-Y*k).toFixed(0)+'px)';spin.style.transform='rotate('+(a*180/Math.PI).toFixed(0)+'deg)';},
  result(flight,extra={}){const s=flight.result,x={...extra,...flight.paid};chip.hidden=true;
   card.innerHTML='<h2>'+esc(s.feathers===3?'What a flight!':s.feathers===2?'Lovely flying.':'Safe and sound.')+'</h2><div class="air-feathers" role="img" aria-label="'+s.feathers+' of 3 feathers">'+[0,1,2].map(i=>featherSvg(i<s.feathers)).join('')+'</div><p>'+esc(s.line)+'</p><p>'+(flight.herd?'In your place '+s.rings+' of '+s.of+' beats':s.rings===s.of?'All '+s.of+' rings':s.rings+' of '+s.of+' rings')+(x.coins?' &middot; +'+x.coins+' coins':'')+'</p>'+(x.ribbon?'<div class="air-ribbon"><i style="background:'+ribbonColour(x.ribbon)+'"></i>A '+esc(x.ribbon)+' ribbon for this flight</div>':'')+(x.gift?'<div class="air-ribbon">'+esc(x.gift)+'</div>':'')+'<div class="air-buttons"><button type="button" class="first" data-air="again">Again</button>'+(x.next?'<button type="button" data-air="next">Next: '+esc(x.next)+'</button>':'')+'<button type="button" data-air="done">Done</button></div>';
   card.hidden=false;document.body.classList.add('air-card-open');},
  end(){f=null;if(tut!==null){globalThis._flyTut=tut;tut=null;}document.body.classList.remove('air-school','air-card-open');for(const e of[chip,say,wings,downB,arrow,card])e.hidden=true;if(stopB.classList.contains('lone')){stopB.classList.remove('lone');chip.appendChild(stopB);}press().beat=press().down=false;wings.classList.remove('on');downB.classList.remove('on');},
  get card(){return!card.hidden;}
 };
}
