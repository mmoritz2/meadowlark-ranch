/* Feature package 'kettle': Marta's copper kettle beside the foaling barn. Nine herbs grow in the valley and are picked in passing; the
   kitchen book says what is cooked from them; and then one stands at the fire and stirs, round and round, until it takes on its colour.
   Rules and words: assets/kettle/plan.mjs, what the potions do: assets/kettle/potions.mjs, plants: herbs.js, the place: stage.js, the book:
   page.js. Herbs are taken out of the basket only when the brew is ready: whoever goes away in the middle has lost nothing.
   Save: s.brew (herbs known, pages cooked, the page one is looking for), s.items.herb_… */
import * as K from '../kettle/plan.mjs?v=1';
import {POTIONS} from '../kettle/potions.mjs?v=crowns-1';
import {createSounds} from '../kettle/sounds.mjs?v=1';
export const id='kettle';
const CSS=`
#ktPick{position:fixed;left:50%;bottom:calc(19vh + env(safe-area-inset-bottom));z-index:9;transform:translate(-50%,14px);display:flex;align-items:center;gap:12px;width:max-content;max-width:min(430px,calc(100vw - 32px));box-sizing:border-box;padding:7px 20px 7px 9px;border-radius:20px;background:#fffbf0;color:#33241a;box-shadow:0 8px 30px rgba(20,28,14,.3);font:700 17px/1.3 Nunito,system-ui,sans-serif;opacity:0;pointer-events:none;transition:opacity .22s,transform .22s}#ktPick.on{opacity:1;transform:translate(-50%,0)}#ktPick i{flex:none;width:58px;height:58px}#ktPick b{display:block;font:700 19px/1.2 Georgia,serif}#ktPick span span{color:#6b573f}
#ktStir{position:fixed;inset:0;z-index:12;display:none;touch-action:none;cursor:grab;font-family:Nunito,system-ui,sans-serif;user-select:none;-webkit-user-select:none}#ktStir.on{display:block}#ktStir.held{cursor:grabbing}
#ktStir .ktBar{position:absolute;left:50%;bottom:calc(26px + env(safe-area-inset-bottom));transform:translateX(-50%);width:min(560px,calc(100vw - 28px));box-sizing:border-box;padding:14px 16px 15px 22px;border-radius:22px;background:#fffbf0;color:#33241a;box-shadow:0 12px 44px rgba(20,18,10,.36);display:grid;grid-template-columns:1fr auto auto;gap:4px 10px;align-items:center;cursor:default}
#ktStir b{font:700 21px/1.2 Georgia,serif;min-height:1.2em}#ktStir .ktLine{height:10px;border-radius:6px;background:#e6d9b8;overflow:hidden;margin-top:6px}#ktStir .ktLine u{display:block;height:100%;width:0;border-radius:6px;background:linear-gradient(90deg,var(--a,#7fae3c),var(--b,#f0c65a))}
#ktStir button{min-height:50px;padding:8px 20px;border-radius:15px;border:1px solid #c5ab78;background:#fffaf0;color:#3a2a18;font:800 17px/1.2 Nunito,system-ui,sans-serif;cursor:pointer;touch-action:none}#ktStir .ktGo{border-color:#9a4d1c;background:#a9541d;color:#fff8ea}#ktStir .ktGo.down{background:#863f12}#ktStir button:focus-visible{outline:3px solid #d8902c;outline-offset:2px}
html body.kt-stir.kt-stir.kt-stir.kt-stir #toasts{top:calc(12px + env(safe-area-inset-top))!important;bottom:auto!important;left:calc(14px + env(safe-area-inset-left))!important;right:auto!important;transform:none!important;align-items:flex-start!important;width:min(300px,42vw)!important}body.kt-stir :is(#mini,#mkMiniPlate,#seNorth,#stamWrap,#weatherChip,#seHudRoot,#ctx,#rushQuick,#seRidePace,#seJump,#jumpBtn,#stickZone,#seEmote,#hint,#leadBtn,#flyBtn,#rrChip,#rrBadge,#questTrack,#sgFocus,#seGoal,#seWay,#turnHint,#tsLine,#ktPick){visibility:hidden!important;pointer-events:none!important}body:is(.se-ov-open,.se-screen-open,.se-frame-open,.dialogue-open,.freecam,.posing,.photo-studio,.kt-page,.kp-page) #ktPick{display:none}
@media(max-width:560px){#ktPick{bottom:calc(36vh + env(safe-area-inset-bottom))}}@media(max-height:500px){#ktPick{bottom:auto;top:calc(8px + env(safe-area-inset-top));left:calc(50% + 47px);max-width:min(376px,calc(100vw - 474px));transform:translate(-50%,-14px);font-size:15px;padding:4px 16px 4px 6px}#ktPick i{width:44px;height:44px}#ktPick b{font-size:17px}#ktStir .ktBar{bottom:calc(8px + env(safe-area-inset-bottom));padding:9px 11px 10px 16px;border-radius:18px;width:min(520px,calc(100vw - 28px))}#ktStir b{font-size:18px}#ktStir button{min-height:46px;font-size:16px;padding:6px 16px}}
@media(max-width:420px){#ktStir .ktBar{padding:12px}#ktStir b{font-size:18px}#ktStir button{padding:8px 13px;font-size:16px}}`;
export function install(G){
 const S=G.save,W=G.world,H=G.horse,P=H?.player,T=G.THREE,F=G.onFoot;if(!P||!W?.addThing||!T||!F?.sit)return;
 const hyp=Math.hypot,PI=Math.PI,clamp=(v,a,b)=>v<a?a:v>b?b:v,ease=k=>k*k*(3-2*k),sound=createSounds(G),night=()=>K.isNight(G.time?.dayT?.()??.5),dist=()=>hyp(P.pos.x-K.KETTLE.x,P.pos.z-K.KETTLE.z);
 let rec=null,herbs=null,patches=null,stage=null,still=null,page=null,card=null,where=null,coming=null,placing=null,failed=0,wait=5,letter=false,cook=null,last=null,told={},clock=0;
 const kept=()=>rec||=K.clean(S.fresh()?.brew),write=fn=>{let r=null;S.sync(s=>{const b=K.clean(s.brew);b.seen||={};b.made||={};s.items||={};if(fn(b,s)===false)return;s.brew=K.clean(b);r=s.brew;});if(r)rec=K.clean(r);return r;};
 const busy=()=>!!(G.course?.get?.()||G.course?.drillActive?.()||G.raceTogether?.busy||G.rideDays?.state||G.showDay?.state||G.valleyTales?.busy||G.valleyTales?.filming||G.foalTale?.busy||G.tackSummon?.ceremony?.active||G.worldPkg?.vehicle?.()||G.roundup?.isActive?.()||G.oldMine?.mine?.on||G.twoSkies?.stage?.on||G.twoSkies?.resting||G.keepsake?.view||G.photoStudio?.on);
 {const c=document.createElement('style');c.id='kettleStyle';c.textContent=CSS;document.head.appendChild(c);}

 /* ---- the plants, the place, the book: each is fetched when it is wanted ---- */
 const plants=()=>herbs?Promise.resolve(herbs):coming||=import('../kettle/herbs.js?v=light-1').then(h=>{herbs=h;patches=h.createPatches({G,onPick});return h;}).catch(e=>{failed++;console.warn('herbs',e);return null;}).finally(()=>{coming=null;});
 const place=()=>stage?.done?Promise.resolve(stage):placing||=Promise.all([plants(),import('../kettle/stage.js?v=light-1')]).then(async([h,m])=>{if(!h)return null;where=m;still||=h.createLeafMaterial(T,await h.picture(T),{still:true});stage||=m.createStage({G});bits||=h.createPlants(T);await stage.load({herbs:bits,leaves:still});return stage;}).catch(e=>{failed++;console.warn('kettle',e);return null;}).finally(()=>{placing=null;});
 const book=()=>page?Promise.resolve(page):Promise.all([import('../kettle/page.js?v=crowns-1'),import('../shadow-clock/card.js?v=old-mine-1')]).then(([p,c])=>{card||=c.createCard({G,onAct});return page||=p.createPage({act});}).catch(e=>{console.warn('kettle book',e);return null;});
 let bits=null;
 // no grass grows through the fire and under the table, and the barley at the edge of the fields can be seen
 const cs=Math.cos(K.KETTLE.turn),sn=Math.sin(K.KETTLE.turn);let bare=false;
 const corn=K.PLANTS.filter(p=>p.herb==='barley').flatMap(p=>K.clumps(p));
 const trodden=(x,z)=>{if(x>180&&x<226&&z<-86&&z>-138)return corn.some(c=>(c.x-x)**2+(c.z-z)**2<.42);const a=x-K.KETTLE.x,b=z-K.KETTLE.z;if(a*a+b*b>9)return false;const u=a*cs-b*sn,w=a*sn+b*cs;return u*u+w*w<1.05||Math.abs(u-1.15)<.72&&Math.abs(w-.15)<.62||(u-.03)**2+(w-.6)**2<.2;};
 const sweep=()=>{const p=G.photoscans,was=p?.excludesGroundCover;if(!was)return;p.excludesGroundCover=(x,z)=>trodden(x,z)||was(x,z);bare=true;};

 /* ---- picking ---- */
 const chip=document.createElement('div');chip.id='ktPick';chip.setAttribute('role','status');document.body.appendChild(chip);let chipT=0;
 function tell(key,title,text,sec=2.6){chip.innerHTML='<i style="'+K.picture(key)+'"></i><span><b></b><span></span></span>';chip.querySelector('b').textContent=title;chip.querySelector('span span').textContent=text;chip.classList.add('on');chipT=sec;}
 const names=l=>l.length<2?l.join(''):l.slice(0,-1).join(', ')+' and '+l.at(-1);
 function onPick(h,c,open){if(cook||busy()||page?.on)return false;
  if(!open){if(!(told.sleep>clock)){told.sleep=clock+25;tell(h.key,h.name+' is asleep','It opens after sunset. Come back at night.',4);}return false;}
  let n=0,first=false,full=false;write((b,s)=>{const has=K.count(s.items,h);if(has>=K.MOST){full=true;return false;}n=s.items[h.key]=has+1;first=!b.seen[h.id];b.seen[h.id]=1;});
  if(full){if(!(told.full>clock)){told.full=clock+25;tell(h.key,'Your basket is full','More than '+K.MOST+' '+h.many+' do not fit in.',4);}return false;}
  if(!n)return false;G.beep?.(660+n%5*44,990,.09,'triangle',.045);G.quest?.dailyEvt?.('forage',1);G.run('herb',h.id);
  const want=kept().want,items=S.fresh()?.items;if(first){const l=K.PAGES.filter(p=>p.from[h.id]).map(p=>POTIONS[p.id].label);tell(h.key,'You found '+h.many+'!','For '+names(l)+'.',6);[523.25,659.25,783.99].forEach((f,i)=>G.beep?.(f,f*1.002,.9,'triangle',.035,i*.12));marks();}
  else if(want&&K.canCook(items,want)&&told.want!==want){told.want=want;tell('pot_'+want,'You have it all','Marta’s kettle is waiting for '+POTIONS[want].label+'.',6);}
  else if(!(chipT>3.2))tell(h.key,h.name,n===1?'One in your basket':n+' in your basket');
  return true;}

 /* ---- the book ---- */
 const data=()=>{const s=S.fresh()||{};return {items:s.items||{},brew:K.clean(s.brew)};};
 function open(at){if(cook)return false;if(busy()){G.toast?.('First bring this to an end, then we cook.');return false;}rec=null;book().then(p=>{if(!p||cook)return;G.hidePanels?.();card?.hide?.();G.riding?.lock?.('kettle',true);const b=kept(),d=data();p.show(d,at||(b.want&&b.want)||(p.on?p.at:!Object.keys(b.made||{}).length?'early':p.at));});place();return true;}
 function close(){G.riding?.lock?.('kettle',false);page?.close();}
 function act(op,k){if(op==='close')close();else if(op==='turned')G.beep?.(1500,900,.05,'triangle',.02);else if(op==='cook')begin(k);
  else if(op==='map'){write(b=>{b.want=k;});told.want=null;marks();close();const l=K.needs(k).filter(h=>K.count(S.fresh()?.items,h)<h.n);G.lookOnMap?.('Look for '+names(l.map(h=>h.many)),l.flatMap(h=>h.at.map(([x,z])=>({x,z,label:h.name,pic:K.picture(h.key)}))));}
  else if(op==='barn'){close();G.ui?.dispatch?.('breed:tab:breed');G.ui?.open?.('breedPanel');}}
 function onAct(op){if(op==='again')open();}
 G.ui?.action?.('kettle',args=>{const d=document.getElementById('dlg');if(d&&args[0]==='open'){d.style.display='none';open(args[1]);}});

 /* ---- cooking ---- */
 const pane=document.createElement('section');pane.id='ktStir';pane.setAttribute('role','dialog');pane.setAttribute('aria-label','Stirring the kettle');pane.innerHTML='<div class="ktBar"><div><b role="status"></b><div class="ktLine"><u></u></div></div><button type="button" class="ktGo">Stir</button><button type="button" class="ktStop">Stop</button></div>';document.body.appendChild(pane);
 const say=pane.querySelector('b'),line=pane.querySelector('u'),bar=pane.querySelector('.ktBar'),go=pane.querySelector('.ktGo');
 const CALM=.44;let finger=null,press=false;
 const hang=(el,e)=>{try{el.setPointerCapture(e.pointerId);}catch{}};   // the finger may be gone again already
 pane.addEventListener('pointerdown',e=>{e.stopPropagation();if(!cook||e.target.closest('.ktBar'))return;finger={id:e.pointerId,x:e.clientX,y:e.clientY};pane.classList.add('held');hang(pane,e);});
 pane.addEventListener('pointermove',e=>{e.stopPropagation();if(finger&&e.pointerId===finger.id){finger.x=e.clientX;finger.y=e.clientY;}});
 for(const n of['pointerup','pointercancel','lostpointercapture'])pane.addEventListener(n,e=>{if(finger&&e.pointerId===finger.id){finger=null;pane.classList.remove('held');}});
 for(const n of['wheel','touchstart','touchmove','click'])pane.addEventListener(n,e=>e.stopPropagation(),{passive:true});
 const hold=on=>{press=on;go.classList.toggle('down',on);};go.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();hang(go,e);hold(true);});for(const n of['pointerup','pointercancel','lostpointercapture'])go.addEventListener(n,()=>hold(false));
 pane.querySelector('.ktStop').addEventListener('click',()=>leave());
 // while one stirs, no key reaches the horse: E and the space bar stir, Escape stops
 addEventListener('keydown',e=>{if(!cook||document.body.classList.contains('sc-card'))return;if(e.code==='Tab'){const l=[go,pane.querySelector('.ktStop')],i=l.indexOf(document.activeElement);e.preventDefault();l[(i+1)%2].focus();}else if(e.code==='Escape'){e.preventDefault();leave();}else if(['KeyE','Space','Enter'].includes(e.code)){if(document.activeElement===pane.querySelector('.ktStop')&&e.code!=='KeyE'){if(!e.repeat)leave();}else hold(true);e.preventDefault();}e.stopPropagation();},true);
 addEventListener('keyup',e=>{if(['KeyE','Space','Enter'].includes(e.code))hold(false);},true);addEventListener('blur',()=>{hold(false);finger=null;});
 const at=(x,z)=>{const v=stage.at([x,0,z]);return {x:v.x,z:v.z};};
 function begin(k){if(cook||!K.canCook(S.fresh()?.items,k))return false;if(dist()>16){close();write(b=>{b.want=k;});marks();G.toast?.('You have everything for '+POTIONS[k].label+'. Come to the kettle beside Marta’s barn, then we cook it.');return false;}
  place().then(ok=>{if(!ok||cook||busy())return;const p=at(where.STAND.x,where.STAND.z),h=Math.atan2(K.KETTLE.x-p.x,K.KETTLE.z-p.z),y=W.groundH(p.x,p.z);close();
   // round the fire, not through it
   const me=stage.root.worldToLocal(new T.Vector3(P.pos.x,0,P.pos.z)),way=me.z<.35?[at(me.x>=0&&me.x<1.9?2.1:me.x<0?-1.15:me.x,.1),at(me.x>=0?1.5:-1.0,1.05)]:[];
   const spot={stand:true,x:p.x,z:p.z,h,floor:y,seat:.45,way};if(!F.sit(spot)){G.toast?.('Come a little nearer to the kettle first.');return;}
   cook={id:k,spot,S:K.fresh(),t:0,k:0,hand:0,phase:'walk',far:0,from:null,talk:0};const e=F.parked;if(e&&hyp(e.x-K.KETTLE.x,e.z-K.KETTLE.z)<22){const a=at(-.35,3.7),b=at(-.9,5.3);F.lead?.({path:[b,a],h:Math.atan2(K.KETTLE.x-a.x,K.KETTLE.z-a.z)});}
   const two=K.page(k).two;pane.style.setProperty('--a',two[0]);pane.style.setProperty('--b',two[1]);say.textContent='';line.style.width='0';pane.classList.add('on');document.body.classList.add('kt-stir');G.run('kettleCook',{on:true,id:k});});return true;}
 function start(){const c=cook;c.phase='stir';c.t=0;const shapes=[];for(const h of K.needs(c.id))for(let i=0;i<h.n;i++)shapes.push(shape(h.id));stage.begin(K.page(c.id).two,shapes,still,()=>sound.plop());go.focus({preventScroll:true});}
 const shaped=new Map(),shape=k=>{if(!shaped.has(k))shaped.set(k,bits.bit(k));return shaped.get(k);};
 function leave(){if(!cook)return;const c=cook;cook=null;hold(false);finger=null;pane.classList.remove('on','held');document.body.classList.remove('kt-stir');if(c.H){c.H.letGo();last={H:c.H};}stage.end();if(F.sitting===c.spot)F.standUp(true);G.followCam?.reset?.();G.run('kettleCook',{on:false,id:c.id});}
 /** it is ready: now, and only now, the herbs are gone and the bottles are there */
 function ready(){const c=cook;c.phase='done';c.t=0;c.n=K.bottles(c.S);let ok=false,first=false;write((b,s)=>{if(!K.take(s.items,c.id))return false;const p='pot_'+c.id;s.items[p]=(s.items[p]||0)+c.n;first=!b.made[c.id];b.made[c.id]=Math.min(999,(b.made[c.id]||0)+1);if(b.want===c.id)delete b.want;ok=true;});c.ok=ok;c.first=first;marks();if(!ok){leave();return;}
  const v=stage.at([0,where.LEVEL,0]);H.burst?.(v.x,v.y+.25,v.z,'star',16);[523.25,659.25,783.99,1046.5,1318.5].forEach((f,i)=>G.beep?.(f,f*1.002,1.3,'triangle',.036,i*.13));G.run('kettle',{id:c.id,n:c.n,first});}
 function serve(){const c=cook,q=POTIONS[c.id],more=K.canCook(S.fresh()?.items,c.id);leave();card.show({pic:'<i style="display:block;width:84%;height:84%;margin:auto;'+K.picture('pot_'+c.id)+'"></i>',title:(c.n===2?'Two bottles of ':'A bottle of ')+q.label,lines:[q.desc+'.',c.n===2?'So calmly stirred that it filled two! They stand in the foaling barn now.':'It stands in the foaling barn now. Stir calmly all the way and it fills two.'],buttons:[['again',more?'Cook another':'Back to the book'],['on','Done']]});}
 const DN=new T.Vector3(),grip=new T.Vector3(),dir=new T.Vector3(),ahead=new T.Vector3(),right=new T.Vector3(),fing=new T.Vector3(),pole=new T.Vector3(),away=new T.Vector3();
 /** the right hand round the handle, the head bent over the brew */
 function pose(dt){const c=cook,R=F.rider,hands=G.hands?.hands?.();if(!R||!hands)return;c.H=hands;hands.settle(dt,R.g);hands.fresh();c.hand=clamp(c.hand+dt*2.6,0,1);const k=ease(c.hand),h=P.heading;ahead.set(Math.sin(h),0,Math.cos(h));right.set(-Math.cos(h),0,Math.sin(h));
  hands.turn('spine_01',right,-.16*k);hands.turn('spine_03',right,-.13*k);hands.turn('neck_01',right,-.08*k);hands.turn('Head',right,-.12*k);stage.hand(grip,dir);
  away.copy(right).multiplyScalar(.86).addScaledVector(ahead,-.5);away.addScaledVector(dir,-away.dot(dir)).normalize();fing.crossVectors(dir,away);if(fing.dot(ahead)<0)fing.negate();DN.copy(grip).addScaledVector(away,.011);pole.set(0,-1,0).addScaledVector(right,.62).addScaledVector(ahead,-.35);
  hands.reach('r',{p:DN,n:away,f:fing,k,curl:1.35,off:-.030,pole,spread:.012,grip:1});hands.done();R.settleHair?.();}
 let turnV=0;
 function stirring(dt){const c=cook,A=stage.cooking;let da=0;
  if(finger){const a=stage.touch(G.camera,finger.x/innerWidth*2-1,1-finger.y/innerHeight*2);if(a!==null){const d=Math.atan2(Math.sin(a-A.angle),Math.cos(a-A.angle));da=clamp(d*(1-Math.exp(-dt*9)),-1.35*2*PI*dt,1.35*2*PI*dt);}turnV=0;}
  else{turnV+=((press?CALM*2*PI:0)-turnV)*(1-Math.exp(-dt*4));da=turnV*dt;}
  A.angle+=da;A.spin+=((dt>0?da/dt:0)-A.spin)*(1-Math.exp(-dt*5));if(stage.filled)K.stir(c.S,da,dt);const n=c.S.turn/K.ROUNDS;A.mix=n;A.glow=ease(clamp((n-.62)/.38,0,1));
  if((c.talk-=dt)<0){c.talk=.3;const w=K.words(c.S,c.t)||(c.t<1?POTIONS[c.id].label:'');if(w&&say.textContent!==w)say.textContent=w;line.style.width=(n*100).toFixed(1)+'%';}
  if(c.S.done)ready();}
 /* from the other side of the fire: the brew before it, the one who stirs behind it, and the horse that looks on */
 const eye=new T.Vector3(),aim=new T.Vector3(),quat=new T.Quaternion(),mat=new T.Matrix4();
 G.on('camera',()=>{const c=cook,cam=G.camera;if(!c||!stage?.done)return;const tall=innerWidth/innerHeight<.8,e=where.EYE,l=where.LOOK,z=tall?1.42:innerHeight<500?1.10:1.16;aim.set(l[0],l[1],l[2]);eye.set(l[0]+(e[0]-l[0])*z,l[1]+(e[1]-l[1])*z,l[2]+(e[2]-l[2])*z);if(!tall){aim.y-=.05;}eye.y+=Math.sin(clock*.5)*.008;stage.root.localToWorld(eye);stage.root.localToWorld(aim);
  c.from||={p:cam.position.clone(),q:cam.quaternion.clone()};const k=ease(clamp(c.k/1.1,0,1));mat.lookAt(eye,aim,cam.up);quat.setFromRotationMatrix(mat);cam.position.lerpVectors(c.from.p,eye,k);cam.quaternion.slerpQuaternions(c.from.q,quat,k);return true;});

 /* ---- the thing, the marks, the letter ---- */
 W.addThing({kind:'kettle',id:'kettle',x:K.KETTLE.x,z:K.KETTLE.z,g:null,reach:4.4,first:()=>dist()<2.5,label:()=>stage?.done&&!cook&&!busy()&&!page?.on&&!card?.on?'Marta’s kettle: open the kitchen book (E)':'',use:()=>open()});
 const shown=new Set();let kettleOn=false;function marks(){const b=kept(),items=S.fresh()?.items||{};shown.clear();for(const h of K.HERBS)if(b.seen?.[h.id]||b.want&&K.page(b.want).from[h.id])shown.add(h.id);wanted.clear();if(b.want)for(const h of K.needs(b.want))if(K.count(items,h)<h.n)wanted.add(h.id);}
 const wanted=new Set();for(const p of K.PLANTS){const h=K.herb(p.herb);W.mapMarkers?.push({x:p.x,z:p.z,glyph:'🌿',label:h.name,kind:'forage',item:h.key,hidden:()=>!shown.has(h.id)});W.miniMarkers?.push({x:p.x,z:p.z,col:'#8fcf5a',r:3.6,hidden:()=>!wanted.has(h.id)});}
 W.mapMarkers?.push({x:K.KETTLE.x,z:K.KETTLE.z,glyph:'🧪',label:'Marta’s kettle'});
 function post(){const s=S.fresh();if(!s)return;if(letter||(s.inbox||[]).some(q=>q.id===K.LETTER.id)){letter=true;return;}if(Object.keys(kept().made||{}).length||s.story?.era===2&&(s.story.idx||0)<3)return;S.sync(s2=>{G.inbox?.push(s2,{id:K.LETTER.id,from:K.LETTER.from,title:K.LETTER.title,body:K.LETTER.body});});letter=true;G.toast?.('A letter from Marta is in your inbox.');}

 /* ---- every moment ---- */
 G.on('tick',dt0=>{const dt=Math.min(typeof dt0==='number'?dt0:dt0?.dt||.016,.1);if(!(dt>0)||document.getElementById('load'))return;clock+=dt;if(!bare)sweep();if(chipT>0&&(chipT-=dt)<=0)chip.classList.remove('on');
  const d=dist(),day=G.time?.dayT?.()??.5;if(wait>0)wait-=dt;else if(failed<4){if(!herbs)plants();else if(!stage?.done&&d<120)place();}
  patches?.tick(dt,day);if(stage?.done)stage.tick(dt,P.pos.x,P.pos.z,night());
  if(last&&!cook&&(!F.rider?.g||!last.H.settle(dt,F.rider.g)))last=null;
  const c=cook;if(c){c.t+=dt;c.k+=dt;if(F.sitting!==c.spot||busy()&&c.phase!=='done'){leave();}
   else if(c.phase==='walk'){if(F.settled&&F.arrived!==false&&c.k>1.2)start();else if(c.t>9)start();}
   else{pose(dt);if(c.phase==='stir')stirring(dt);else{const A=stage.cooking;A.spin*=Math.exp(-dt*1.2);A.angle+=A.spin*dt;if(c.t>2.3)serve();}}}
  sound.tick(dt,stage?.done?clamp(1-(d-2)/16,0,1)*(cook?1:.55):0,cook?stage.cooking.spin/(2*PI):0,cook?.35+.65*stage.cooking.mix:.4);});
 G.on('interval30',()=>post());G.on('boot',()=>setTimeout(()=>{rec=null;marks();post();},15500));G.on('rebuild',()=>{rec=null;marks();});
 G.on('escape',()=>{if(cook){leave();return true;}if(page?.on){close();return true;}if(card?.mine){card.hide();return true;}});G.on('travelGate',()=>{if(cook)leave();close();return undefined;});
 S.ensure?.(s=>{if(s.brew!==undefined)s.brew=K.clean(s.brew);});
 G.quest?.addAch?.({id:'kettle_herbs',icon:'🌿',label:'Marta’s herbs',desc:'Find all nine herbs of the valley',v:s=>Object.keys(K.clean(s.brew).seen||{}).length,goal:K.HERBS.length,r:{g:6,c:500}});
 G.quest?.addAch?.({id:'kettle_pages',icon:'🧪',label:'The whole kitchen book',desc:'Cook every page of Marta’s book once',v:s=>Object.keys(K.clean(s.brew).made||{}).length,goal:K.PAGES.length,r:{g:12,c:1200,k:1}});
 G.kettle={K,POTIONS,open,close,begin,leave,plants,place,book,post,marks,kept,tell,reread(){rec=null;letter=false;marks();},
  /** the way to the book from the foaling barn and from Marta herself */
  barnButton:(style='')=>'<button data-fx="kettle:open"'+(style?' style="'+style+'"':'')+'>🧪 Marta’s kitchen book</button>',
  get stage(){return stage;},get patches(){return patches;},get page(){return page;},get card(){return card;},get cook(){return cook;},hold,sound};
}
