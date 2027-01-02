/* Feature package 'stall-menu' — the main menu is your horse's stall.

   Opening the menu puts you in the straw beside the horse you ride, seen through your own eyes. The big words on the
   left, and the things around you, are the sections of the game: the door is the ride, the saddle on its arm is Tack
   and Wardrobe, the trunk is the Shop. My Horses walks out into the barn aisle, where all of them look over their doors.

   Nothing is decided here. Every word presses the button the old menu pressed (assets/features/se-frame.js keeps
   the list, its counts and its search), every horse action is the one My Horses performs (se-horses.js), and the dialog
   itself, with its focus rules, still belongs to se-hud.js. This package draws the room, reads the save, and brings
   you back to the stall when a screen that was opened from it is closed.

   The room itself is assets/menu-stall/stage.mjs, a small 3D picture with its own renderer, fetched and made
   ready after the ranch has loaded. On Low, on a weak graphics chip, or when anything in it fails, a photograph of the
   same stall stands behind the same words. */
import {icon} from '../menu-stall/icons.mjs?v=stall-menu-3';
import {smallMemory} from '../small-memory.mjs?v=light-1';
import {photoFor} from '../menu-stall/photos.mjs?v=dragon-family-1';
import {createWelcome} from '../welcome-picture.mjs?v=1';
/* what the player last pressed, heard before any screen can keep the key to itself (the wardrobe and Horse Overview do) */
let ears=null;for(const k of['pointerdown','click','keydown'])addEventListener(k,e=>ears?.(e),true);
export const id='stall-menu';

/* the big words: what they press, and what they say when you point at the thing that stands for them */
const PLACES=[
 {id:'ride',t:'Ride',tag:'Out to the ranch'},
 {id:'horses',t:'My Horses',tiles:['horses'],tag:'Walk down the aisle'},
 {id:'shop',t:'Shop',tiles:['market'],tag:'Something new on the trunk'},
 {id:'tack',t:'Tack & Wardrobe',tiles:['character','style','tack'],tag:'Saddles, bridles and your own clothes'},
 {id:'journey',t:'Journey',tiles:['journey'],tag:'Your story so far'},
 {id:'map',t:'World Map',tiles:['map'],tag:'Where shall we go?'},
 {id:'club',t:'Friends & Club',tiles:['club','race','podium'],tag:'Ribbons you won together'},
 {id:'breeding',t:'Breeding',tiles:['foal'],tag:'A foal of your own'},
 {id:'pets',t:'Pets',tag:'Someone wants to play'},
 {id:'more',t:'More',tag:''},
];
/* these happen out on the ranch, or right where you are: there is no screen to come back from */
const NO_SCREEN=new Set(['whistle','emotes','chat','photo','extra','muteBtn','tacksummon']);

export function install(G){
 const $=x=>document.getElementById(x),menu=$('seMenu'),HUD=G.seHud,F=G.seFrame,H=G.seHorses;
 if(!menu||!HUD||!F?.menu||!H||$('stall'))return;
 const M=F.menu,esc=F.esc||(v=>String(v==null?'':v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'));
 const wait=ms=>new Promise(r=>setTimeout(r,ms)),url=p=>new URL('../menu-stall/'+p,import.meta.url).href;
 const motion=matchMedia('(prefers-reduced-motion:reduce)'),calm=()=>motion.matches;
 const S=()=>G.save.fresh()||{},num=n=>Number(n||0).toLocaleString('en-US');

 for(const [k,f] of[['stallCss','stall.css?v=stall-menu-3'],['stallThemeCss','theme.css?v=market-phone-1']])if(!$(k)){const l=document.createElement('link');l.id=k;l.rel='stylesheet';l.href=url(f);document.head.appendChild(l);}

 /* ---------------------------------------------------------------- the words ---------------- */
 const root=document.createElement('div');root.id='stall';root.dataset.view='stall';
 const heart=(n,big)=>Array.from({length:5},(_,i)=>icon('heart',i<n?'':'off')).join('');
 root.innerHTML='<div class="st-still" aria-hidden="true"></div><canvas class="st-view" aria-hidden="true"></canvas><div class="st-shade" aria-hidden="true"></div>'
  +'<div class="st-ui"><header class="st-word" aria-hidden="true"><b>Meadowlark</b><i><span>Ranch</span></i></header>'
  +'<div class="st-purse"><span title="Coins">'+icon('coin','')+'<b id="stCoins">0</b></span><span title="Gems">'+icon('gem','')+'<b id="stGems">0</b></span>'
  +'<button type="button" class="st-round" data-st-go="inbox" aria-label="Inbox">'+icon('mail')+'<em class="st-n" hidden></em></button><button type="button" class="st-round" data-st-go="settings" aria-label="Settings">'+icon('set')+'</button></div>'
  +'<nav class="st-menu st-at-stall" aria-label="Main menu"><button type="button" class="st-ride" data-st-go="ride">'+icon('shoe','i st-shoe')+'<span><strong>Ride</strong><em id="stRide"></em></span>'+icon('go')+'</button><ul>'
  +PLACES.slice(1).map(p=>'<li><button type="button" data-st-go="'+p.id+'">'+esc(p.t)+'<em class="st-n" hidden></em></button></li>').join('')+'</ul></nav>'
  +'<div class="st-who st-at-stall"><h2 class="st-name" id="stWho"></h2><p class="st-hearts" id="stHearts"></p><p id="stLine"></p><button type="button" class="st-swap" data-st-go="horses">'+icon('swap')+'<span>Change horse</span></button></div>'
  +'<div class="st-tag" aria-hidden="true"><span></span><small></small></div>'
  +'<section class="st-aisle st-at-aisle" aria-label="My Horses"><header><button type="button" class="st-round" data-st-back aria-label="Back to the stall">'+icon('back')+'</button><h1>My Horses</h1><button type="button" class="st-all" data-st-go="allhorses"></button></header>'
  +'<div class="st-card" aria-live="polite"><div class="st-face" hidden></div><div class="st-rare"><span class="st-stars"></span><span class="st-tier"></span></div><h2 class="st-name" id="stName"></h2><p class="st-breed"></p>'
  +'<div class="st-facts"><div><b id="stLevel"></b>Level</div><div><b class="st-hearts"></b><span id="stBond"></span></div><div><b id="stWhere"></b>Right now</div></div><p class="st-note" hidden></p>'
  +'<div class="st-acts"><button type="button" class="st-btn st-main" data-st-act="main"></button><button type="button" class="st-btn st-quiet" data-st-act="details"></button></div>'
  +'<div class="st-quick"><button type="button" data-st-act="fav" aria-pressed="false">'+icon('heart')+'<span>Favourite</span></button><button type="button" data-st-act="whistle" aria-pressed="false">'+icon('whistle')+'<span>Whistle</span></button><button type="button" data-st-act="along" aria-pressed="false">'+icon('lead')+'<span>Take along</span></button><button type="button" data-st-act="care">'+icon('brush')+'<span>Care</span></button></div></div>'
  +'<nav class="st-walk" aria-label="Your horses"><button type="button" class="st-step" data-st-step="-1" aria-label="Horse before">'+icon('back')+'</button><div class="st-names"></div><button type="button" class="st-step" data-st-step="1" aria-label="Next horse">'+icon('go')+'</button></nav>'
  +'<nav class="st-also" aria-label="More for your horses"><button type="button" data-st-go="breeding">'+icon('foal')+'<span>Breeding</span></button><button type="button" data-st-go="pets">'+icon('paw')+'<span>Pets</span></button><button type="button" data-st-go="breeds">'+icon('book')+'<span>Breed collection</span></button><button type="button" data-st-go="gethorse">'+icon('plus')+'<span>Get a new horse</span></button></nav></section></div>';
 menu.insertBefore(root,menu.firstChild);
 const ground=document.createElement('div');ground.id='stallGround';ground.setAttribute('aria-hidden','true');document.body.appendChild(ground);
 const q=s=>root.querySelector(s),qa=s=>[...root.querySelectorAll(s)];
 let canvas=q('.st-view');const still=q('.st-still'),tag=q('.st-tag'),sheet=menu.querySelector('.se-sheet'),closeX=menu.querySelector('.se-x');
 closeX.textContent='Back to the stall';closeX.setAttribute('aria-label','Back to the stall');

 const st={on:false,view:'stall',list:[],sel:0,opened:0,busy:false,want:null};
 const VIEWS=['stall','aisle','more'];
 function show(v){st.view=v;root.dataset.view=v;menu.dataset.stall=v;root.classList.remove('flying');sheet.inert=v!=='more';sheet.setAttribute('aria-hidden',String(v!=='more'));
  for(const e of qa('.st-at-stall'))e.inert=v!=='stall';q('.st-aisle').inert=v!=='aisle';q('.st-purse').inert=v==='more';}

 /* ---------------------------------------------------------------- what the save says ------- */
 const ridden=()=>G.horse.ridden?.()||null;
 function order(){const s=S(),me=ridden(),all=(s.horses||[]).filter(h=>h&&h.breed);return [...all.filter(h=>me&&h.id===me.id),...all.filter(h=>h.fav&&h.id!==me?.id),...all.filter(h=>!h.fav&&h.id!==me?.id)];}
 /* the live horse where there is one: the saved copy may be a moment older */
 const live=h=>(G.horse.myHorses||[]).find(x=>x.id===h.id)||h;
 function count(el,n){const t=n?String(n):'';if(el.textContent!==t)el.textContent=t;el.hidden=!t;}
 const add=list=>{let n=0,mark='';for(const k of list){const t=M.badge(k);if(!t)continue;const v=parseInt(t,10);if(Number.isFinite(v))n+=v;else mark=t;}return n?(n>99?'99+':n):mark;};
 const BIG=new Set(PLACES.flatMap(p=>p.tiles||[]).filter(k=>!['style','tack'].includes(k)));
 function badges(){for(const p of PLACES){const b=q('.st-menu [data-st-go="'+p.id+'"] .st-n');if(b)count(b,p.id==='more'?add(M.items.map(m=>m.k).filter(k=>!BIG.has(k)&&k!=='inbox')):p.tiles?add(p.tiles.filter(k=>BIG.has(k))):'');}
  count(q('.st-purse .st-n'),M.badge('inbox'));}
 const partOfDay=()=>{let t=.3;try{t=G.time.dayT();}catch(e){}return t<.22||t>=.86?'night':t<.46?'morning':t<.68?'afternoon':'evening';};
 function purse(){const s=S();$('stCoins').textContent=num(s.coins);$('stGems').textContent=num(s.gems);
  /* a rich rider on a narrow phone: the coins are worth more than the name of the game */
  const w=q('.st-word'),a=w.querySelector('b').getBoundingClientRect(),b=q('.st-purse').getBoundingClientRect();if(a.width&&b.width)w.style.visibility=a.right+8>b.left&&a.bottom>b.top&&a.top<b.bottom?'hidden':'';}
 function paintStall(){const h=ridden();purse();
  $('stRide').textContent=G.course?.get?.()?'Back to your course':G.onFoot?.on?'Back to your walk':'Into the '+partOfDay();
  const r=h&&H.row(h.id);q('.st-who').hidden=!r;if(r){fit($('stWho'),r.name,.92);$('stHearts').innerHTML=heart(r.hearts);$('stHearts').setAttribute('aria-label',r.bond+', '+r.hearts+' of 5 hearts');$('stLine').textContent=r.variant||r.breed;$('stLine').textContent+=', level '+r.level;const own=G.levelGifts?.titleOf(h);if(own)$('stLine').textContent=r.name+' '+own+' · '+$('stLine').textContent;}
  for(const p of PLACES){const b=q('.st-menu [data-st-go="'+p.id+'"]');if(b&&p.tiles)b.closest('li,nav').hidden=!p.tiles.some(k=>M.has(k));}
  badges();}
 /* long names get smaller letters, never an ellipsis */
 function fit(el,text,room=1){if(el.textContent!==text)el.textContent=text;el.style.fontSize='';const max=el.parentElement.clientWidth*room;if(!max)return;const w=el.scrollWidth;if(w>max)el.style.fontSize=(parseFloat(getComputedStyle(el).fontSize)*max/w*.98).toFixed(1)+'px';}
 function paintAisle(){st.list=order();if(st.sel>=st.list.length)st.sel=0;const h=st.list[st.sel],n=st.list.length;
  q('.st-all').innerHTML='<span>'+n+' '+(n===1?'horse':'horses')+'</span><u>See all</u>';q('.st-all').setAttribute('aria-label','See all '+n+' horses in a list');
  const names=q('.st-names');if(names.childElementCount!==n||[...names.children].some((b,i)=>b.dataset.id!==String(st.list[i].id)||b.textContent!==(st.list[i].name||'Horse')))names.innerHTML=st.list.map((x,i)=>'<button type="button" data-st-horse="'+i+'" data-id="'+esc(x.id)+'">'+esc(x.name||'Horse')+'</button>').join('');
  [...names.children].forEach((b,i)=>{b.classList.toggle('on',i===st.sel);if(i===st.sel)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current');});
  const on=names.children[st.sel];if(on)names.scrollTo({left:on.offsetLeft-names.clientWidth/2+on.offsetWidth/2,behavior:calm()?'auto':'smooth'});
  for(const b of qa('.st-step'))b.hidden=n<2;
  const card=q('.st-card');card.hidden=!h;if(!h)return;H.refresh();const r=H.row(h.id);if(!r)return;
  q('.st-stars').innerHTML=icon('star','').repeat(Math.max(1,Math.min(7,r.stars||1)));q('.st-tier').textContent=r.tier||'';fit($('stName'),r.name);
  q('.st-breed').textContent=[r.variant&&r.variant!==r.breed?r.variant:r.breed,r.state==='foal'?'foal':'',r.sex||''].filter(Boolean).join(', ');
  $('stLevel').textContent=r.level;const hs=q('.st-facts .st-hearts');hs.innerHTML=heart(r.hearts);hs.setAttribute('aria-label',r.hearts+' of 5 hearts');$('stBond').textContent=r.bond;$('stWhere').textContent=r.where;
  const note=q('.st-note');note.hidden=!(r.note||r.needsCare);note.textContent=r.note||(r.needsCare?r.name+' would love some care.':'');
  const main=q('[data-st-act="main"]'),det=q('[data-st-act="details"]');
  const short=r.name.length<=15;main.textContent=r.state==='foal'?(r.along?'Following you':'Take '+(short?r.name+' ':'')+'along'):r.state==='egg'?'Warm the egg':short?'Ride '+r.name:'Ride this horse';main.setAttribute('aria-pressed',r.state==='foal'?String(r.along):'false');if(r.state!=='foal')main.removeAttribute('aria-pressed');
  det.textContent=r.state==='foal'||r.state==='egg'?'Details':'Details & tack';
  const set=(k,has,on,label,why)=>{const b=q('.st-quick [data-st-act="'+k+'"]');b.hidden=!has;b.classList.toggle('on',!!on);b.setAttribute('aria-pressed',String(!!on));b.lastElementChild.textContent=label;b.title=why||'';};
  set('fav',!!r.can.fav,r.can.fav?.on,'Favourite','Keep '+r.name+' near the front');set('whistle',!!r.can.whistle,r.can.whistle?.on,'Whistle','The horse your whistle calls');
  set('along',r.state==='adult',r.along,r.along?'Coming along':'Take along',r.can.eq?'Walks along behind you on the trails':'Turns '+r.name+' out first, then walks along behind you');
  const care=q('.st-quick [data-st-act="care"]');care.hidden=r.state==='egg'||r.state==='foal';care.classList.toggle('needs',r.needsCare);
  /* without the living picture, the card shows the horse */
  const face=q('.st-face');face.hidden=!!(stage&&st.live);if(!face.hidden){const p=H.portrait(h.id);face.innerHTML='';const pic=r.picture();if(p){const i=new Image();i.alt='';i.src=p;face.appendChild(i);}else if(typeof pic==='string')face.innerHTML=/^\s*</.test(pic)?pic:'<img alt="" src="'+esc(pic)+'">';}}

 /* ---------------------------------------------------------------- the living picture -------- */
 let stage=null,making=null,broken=null;st.live=false;
 const gl=()=>{try{const g=G.renderer.getContext(),x=g.getExtension('WEBGL_debug_renderer_info');return String(g.getParameter(x?x.UNMASKED_RENDERER_WEBGL:g.RENDERER));}catch(e){return '';}};
 const weak=()=>{const n=gl();return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(n)||/Intel.*(HD Graphics [2-5]\d{2,3}\b|GMA)|Mali-[4T]|Adreno.*[345]\d\d\b|PowerVR|Apple A[789]\b/i.test(n)||(navigator.deviceMemory||8)<4;};
 /* a computer that is busy with other work gets the still picture for three minutes, and only the second time for good */
 let slow=0,rest=0;const resting=()=>performance.now()<rest;
 function tooSlow(ms=180000){if(slow++)return fail(null,'too slow on this computer');rest=performance.now()+ms;console.info('stall picture: this computer is busy, the still picture for a while');stage?.stop();alive(false);}
 const stillOnly=()=>broken||(st.force!=='live'&&(resting()||G.gfx?.get?.()==='low'||st.force==='still'||weak()));
 /* made ready a little at a time: a slice of work whenever the ranch has a moment to spare, or at once when you are waiting */
 /* and only while the picture of the ranch stands still: a slice can hold a frame for 30 to 100 ms, which nobody sees who stands and everybody who gallops */
 const seat={x:0,y:0,z:0,a:0,b:0,at:0,still:0},settled=()=>{const c=G.camera,p=c?.position,q=c?.quaternion,now=performance.now();if(!p||!q)return true;if(G.shadowClock?.moment){seat.still=0;return false;}   // the light is on its way to a sleeping stone: everybody looks
  if(now-seat.at>=200){const k=(now-seat.at)/1000,far=Math.hypot(p.x-seat.x,p.y-seat.y,p.z-seat.z)/k,turn=(Math.abs(q.x-seat.a)+Math.abs(q.y-seat.b))/k;Object.assign(seat,{x:p.x,y:p.y,z:p.z,a:q.x,b:q.y,at:now});if(far>.25||turn>.06)seat.still=0;else seat.still||=now;}
  return seat.still>0&&now-seat.still>=600;};
 const moment=async()=>{while(!st.on&&!document.hidden&&!settled())await wait(200);await idle();};
 /* what waits for an answer of the graphics card is asked at the start of a step of the ranch: then the card has done the last picture and not yet got the next */
 const asks=[];G.on?.('tick',()=>{asks.shift()?.();});
 const early=ask=>new Promise((r,no)=>{const go=()=>{try{ask();r();}catch(e){no(e);}};if(st.on||document.hidden||!G.on)go();else{asks.push(go);setTimeout(()=>{const i=asks.indexOf(go);if(i>=0){asks.splice(i,1);go();}},120);}});
 const idle=()=>new Promise(r=>st.on||document.hidden?setTimeout(r,0):'requestIdleCallback'in window?requestIdleCallback(()=>r(),{timeout:70}):setTimeout(r,30));
 let until=0;const spare=async()=>{if(performance.now()<until)return;await moment();until=performance.now()+(st.on?10:5);};
 function fail(e,why){broken=why||String(e&&e.message||e);console.warn('stall picture: '+broken+', the still one stays');try{stage?.dispose?.();}catch(x){}stage=null;alive(false);}
 /* A phone has no room for a stall nobody looks at (a quarter of a gigabyte): there it is made when the menu opens, the photograph
    stands in for it so long, and some time after the menu has closed everything goes back. */
 const SMALL=smallMemory();let leaves=0;
 function letGoLater(ms=st.on?0:trip?150000:45000){clearTimeout(leaves);if(!SMALL||st.on)return;leaves=setTimeout(()=>{if(st.on||!stage)return;if(making)return letGoLater();stage.dispose();stage=null;const fresh=canvas.cloneNode(false);canvas.replaceWith(fresh);canvas=fresh;},ms);}
 function alive(on){st.live=on;root.classList.toggle('live',on);if(st.on&&st.view==='aisle')paintAisle();}
 function prepare(){
  if(stage)return Promise.resolve(stage);if(making)return making;if(stillOnly())return Promise.resolve(null);
  const t0=performance.now(),times={};
  return making=(async()=>{const mod=await import('../menu-stall/stage.mjs?v=bench-1');times.load=performance.now()-t0;
   const s=await mod.createStage(canvas,{G,calm,soft:G.gfx?.get?.()!=='high'||matchMedia('(pointer:coarse)').matches,pause:spare,hurry:()=>st.on||document.hidden,early,tag,
    hover(id){hoverWord(id);},pick(id){thing(id);},step(d){walk(st.sel+d);},tooSlow(){tooSlow();},lost(){fail(null,'the graphics chip gave up');}});
   times.built=performance.now()-t0;performance.mark('stall built');await spare();const h=ridden();if(h)await s.setRidden(live(h));times.horse=performance.now()-t0;performance.mark('stall horse');await spare();
   await s.setPet(G.pets?.active?.()||null).catch(()=>{});await s.warmUp();times.ready=performance.now()-t0;performance.mark('stall ready');s.times=times;stage=s;return s;
  })().catch(e=>{fail(e);return null;}).finally(()=>{making=null;letGoLater();});
 }
 /* The photograph is of a horse of your own breed, in the shape of your screen (assets/menu-stall/photos.mjs) */
 const stillFor=()=>url(photoFor(ridden(),innerWidth,innerHeight));
 function paintStill(){const u='url("'+(st.view==='aisle'?url('img/still-aisle.webp'):stillFor())+'")';if(still.style.backgroundImage!==u)still.style.backgroundImage=u;}
 /* the picture is there before you ask for it, also after you have changed horses */
 let warm='';function warmStill(){const u=stillFor();if(u===warm)return;warm=u;const i=new Image();i.src=u;}
 async function wake(){
  if(!st.on)return;const s=await prepare();if(!s||!st.on||stillOnly()){if(stage&&stillOnly()){stage.stop();alive(false);}return;}
  const turn=st.opened;s.start();const h=ridden();
  s.setHerd(order().map(live));try{await s.setRidden(h?live(h):null);}catch(e){console.warn('stall horse',e);}if(!st.on||turn!==st.opened)return;
  s.setPet(G.pets?.active?.()||null).catch(()=>{});
  if(st.view==='aisle')s.toAisle(st.sel);else s.toStall();s.go();requestAnimationFrame(()=>{if(st.on&&turn===st.opened)alive(true);});
  setTimeout(()=>{if(st.on&&turn===st.opened&&st.view==='stall'&&!st.busy)s.fill();},1400);
  /* while she looks at her horse a copy of the picture is laid by: next time it stands behind the loading bar (assets/welcome-picture.mjs) */
  setTimeout(()=>{if(!st.on||turn!==st.opened||performance.now()<again)return;const h=ridden();if(h&&!h.egg)s.copyNext(view=>{again=performance.now()+20000;welcome.keep(h,view).catch(e=>console.info('welcome picture',e));});},2600);
 }
 let again=0;const welcome=createWelcome();

 /* ---------------------------------------------------------------- pointing ------------------ */
 function hoverWord(id){const words=id==='me'?[$('stWho').textContent,'Give a pat']:(p=>p?[p.t,p.id==='journey'?($('semGoal')?.textContent||p.tag):p.tag]:null)(PLACES.find(p=>p.id===id));
  for(const b of qa('.st-menu [data-st-go]'))b.classList.toggle('on',b.dataset.stGo===id);if(words){tag.children[0].textContent=words[0];tag.children[1].textContent=words[1]||'';}tag.classList.toggle('on',!!id&&st.view==='stall'&&!!words);}
 for(const b of qa('.st-menu [data-st-go]')){const k=b.dataset.stGo,on=()=>{if(st.view==='stall'&&stage&&st.live&&!stage.flying&&k!=='more')stage.setHover(k);},off=()=>{if(stage?.S.hover===k)stage.setHover(null);};
  b.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch')on();});b.addEventListener('pointerleave',off);b.addEventListener('focus',()=>{if(b.matches(':focus-visible'))on();});b.addEventListener('blur',off);}
 function thing(id){if(!id||st.busy)return;if(id==='me'){stage?.pat();return;}if(id.startsWith('horse:')){const i=st.list.findIndex(h=>String(h.id)===id.slice(6));if(i>=0&&i!==st.sel)walk(i);return;}go(id);}

 /* ---------------------------------------------------------------- going somewhere ------------ */
 async function lean(id){if(stage&&st.live&&st.view==='stall'&&!calm()){st.busy=true;root.classList.add('flying');try{await Promise.race([stage.approach(id),wait(900)]);}finally{st.busy=false;root.classList.remove('flying');}}return st.on;}
 async function go(id){
  if(st.busy)return;
  if(id==='ride')return ride();
  if(id==='more')return toMore();
  if(id==='horses'&&st.view==='stall')return toAisle();
  if(id==='allhorses'||id==='horses')return press('horses');
  if(id==='breeds')return press('collection');
  if(id==='inbox'||id==='settings')return press(id);
  if(id==='gethorse')return leave('gethorse',()=>G.ui.openShop('horses'));
  if(!await lean(id))return;
  if(id==='pets'){const s=S();return (s.petList||[]).length?leave('pets',()=>G.petPals?G.petPals.open():H.pets()):leave('pets',()=>G.ui.openShop('pets'));}
  const p=PLACES.find(x=>x.id===id),k=p?.tiles?.find(x=>M.has(x));if(k)press(k);
 }
 const press=k=>M.press(k);                                 // the old menu's own button: it calls leaving(k), closes the menu and opens the screen
 function leave(k,open){leaving(k);HUD.close(false);setTimeout(open,0);}
 async function ride(){if(stage&&st.live&&st.view==='stall'&&!calm()){st.busy=true;root.classList.add('flying');stage.approach('ride');await wait(300);st.busy=false;}if(st.on)HUD.close();}
 async function toAisle(i){const list=order();if(!list.length)return press('horses');st.list=list;st.sel=Math.max(0,i??0);
  if(stage&&st.live){st.busy=true;root.classList.add('flying');stage.setHerd(list.map(live));const w=stage.walkToAisle(st.sel);await Promise.race([w,wait(calm()?0:1250)]);st.busy=false;if(!st.on)return;}
  show('aisle');paintStill();paintAisle();q('[data-st-act="main"]').focus({preventScroll:true});}
 async function toStall(){if(st.busy)return;const from=st.view;if(from==='aisle'&&stage&&st.live){st.busy=true;root.classList.add('flying');const w=stage.walkToStall();await Promise.race([w,wait(calm()?0:850)]);st.busy=false;if(!st.on)return;}
  show('stall');paintStill();paintStall();const b=q('.st-menu [data-st-go="'+(from==='aisle'?'horses':'more')+'"]');b?.focus({preventScroll:true});if(stage?.S.hover)stage.setHover(null);}
 function toMore(){M.refresh();show('more');sheet.querySelector('.sem-body').scrollTop=0;stage?.setHover(null);closeX.focus({preventScroll:true});}
 function walk(i){const n=st.list.length;if(st.view!=='aisle'||n<2)return;i=((i%n)+n)%n;if(i===st.sel)return;st.sel=i;paintAisle();stage&&st.live&&stage.select(i);}
 /* one step back; false when there is nowhere to go back to, and the menu itself closes */
 function back(){if(st.busy)return true;if(st.view==='more'){const s=menu.querySelector('.sem-search');if(s&&s.value){s.value='';s.oninput?.();s.focus();return true;}toStall();return true;}if(st.view==='aisle'){toStall();return true;}return false;}

 function act(k){const h=st.list[st.sel];if(!h||st.busy)return;const r=H.row(h.id);if(!r)return;
  if(k==='main'){if(r.state==='foal')k='follow';else if(r.state==='egg')k='warm';else{if(r.state==='ridden'){HUD.close();return;}H.act(h.id,'ride');HUD.close();return;}}
  if(k==='details'||k==='care')return leave(k,()=>H.act(h.id,k));
  if(k==='along'){if(!r.can.eq&&!r.along){H.act(h.id,'out');}H.act(h.id,'follow');}
  else H.act(h.id,k);
  const id=h.id;setTimeout(()=>{if(!st.on)return;const i=order().findIndex(x=>x.id===id);const moved=i>=0&&i!==st.sel;if(moved&&k==='fav'){st.list=order();stage?.setHerd(st.list.map(live));st.sel=i;if(stage&&st.live){stage.S.sel=stage.S.v=i;stage.S.base=i-1;stage.toAisle(i);}}paintAisle();},60);}

 root.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!root.contains(b))return;
  if(b.dataset.stBack!=null)return back();if(b.dataset.stStep)return walk(st.sel+Number(b.dataset.stStep));if(b.dataset.stHorse)return walk(Number(b.dataset.stHorse));
  if(b.dataset.stAct)return act(b.dataset.stAct);if(b.dataset.stGo)go(b.dataset.stGo);});
 closeX.onclick=()=>{back()||HUD.close();};
 menu.addEventListener('keydown',e=>{if(!st.on||e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.key==='Escape'){if(back()){e.preventDefault();e.stopImmediatePropagation();}return;}
  if(e.target.matches?.('input'))return;
  const lr=e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0,ud=e.key==='ArrowUp'?-1:e.key==='ArrowDown'?1:0;
  /* in the aisle left and right walk from horse to horse, up and down go through the buttons in reading order */
  if(st.view==='aisle'&&lr){e.preventDefault();walk(st.sel+lr);return;}
  if(!lr&&!ud)return;
  const scope=st.view==='more'?[...sheet.querySelectorAll('button,input')]:qa(st.view==='stall'?'.st-menu button,.st-purse button,.st-swap':'.st-aisle button,.st-purse button'),list=scope.filter(b=>b.checkVisibility()&&!b.disabled&&!b.closest('[inert]'));
  if(st.view==='aisle'){const l=list.filter(b=>!b.closest('.st-names')||b.dataset.stHorse===String(st.sel)),i=l.indexOf(document.activeElement),q=l[i<0?0:(i+ud+l.length)%l.length];e.preventDefault();q?.focus({preventScroll:true});return;}
  const from=document.activeElement&&menu.contains(document.activeElement)&&document.activeElement!==menu?document.activeElement.getBoundingClientRect():null;e.preventDefault();if(!from){list[0]?.focus();return;}
  /* the nearest button in that direction, the way the eye would go */
  const cx=from.left+from.width/2,cy=from.top+from.height/2;let best=null,bd=1e9;for(const b of list){if(b===document.activeElement)continue;const r=b.getBoundingClientRect(),dx=lr?(lr>0?r.left-from.left:from.left-r.left):Math.abs(r.left-from.left),dy=ud?(r.top+r.height/2-cy)*ud:Math.abs(r.top+r.height/2-cy);const ahead=lr?(r.left+r.width/2-cx)*lr:dy;if(ahead<4)continue;const d=lr?ahead+dy*3:ahead+dx*.8;if(d<bd){bd=d;best=b;}}
  best?.focus();best?.scrollIntoView({block:'nearest'});},true);

 /* ---------------------------------------------------------------- there and back again ------- */
 /* A screen opened from the stall closes back to it. Which screens there are, and how each one closes, is the
    game's business: this only watches whether one is open, and what the player last pressed.
    Only a real screen hides the ranch. The sheet of phrases, a talk, and the Summoning Stall's own box do not count as one:
    they belong over the ranch, and the wall must never stand there with nothing else to look at. */
 let trip=null;
 const shown=e=>!!e&&e.style.display!==''&&e.style.display!=='none',has=c=>document.body.classList.contains(c);
 const screens=()=>['se-screen-open','se-market-open','se-ov-open','se-char-open'].some(has)||(G.ui?.panels||[]).some(k=>shown($(k)))||shown($('bigmapWrap'))||!!document.querySelector('dialog[open]');
 const talk=()=>{const d=$('dlg');return shown(d)&&(!trip||trip.said==null||trip.said!==d.innerHTML);},anyOpen=()=>screens()||talk();
 /* what is going on out there: an event, a summoning show, photo mode. When this changes, the ranch is what you want to see. */
 const scene=()=>[...['se-course','freecam','posing','summoning','tack-summoning'].filter(has),G.photoPause&&'pause',G.tackSummon?.ceremony?.active&&'tack',G.worldPkg?.vehicle?.()&&'vehicle',$('sqCine')?.classList.contains('show')&&'story',$('load')&&'load'].filter(Boolean).join();
 const elsewhere=()=>!!scene();
 /* building goes on out on the ranch, whichever way she came to it: from its own word, the shop's new arrivals or the Journey */
 const building=t=>t.k==='ranch'||shown($('buildPanel'));
 function leaving(k){
  if(!st.on)return;const p=G.horse.player,h=ridden();trip=NO_SCREEN.has(k)?null:{k,view:st.view,sel:st.list[st.sel]?.id,x:p?.pos.x,z:p?.pos.z,ridden:h&&h.id,t:performance.now(),seen:0,quiet:0,last:null,scene:scene(),said:shown($('dlg'))?$('dlg').innerHTML:null,course:!!G.course?.get?.()};
  if(k==='fitting'||k==='account')try{sessionStorage.setItem('mlrStall','1');}catch(e){}
  if(trip&&!building(trip))cover(true);}
 function cover(on){document.body.classList.toggle('stall-ground',on);G.stallCover=on?'screens':st.on?'menu':null;}
 function drop(){trip=null;if(!st.on)stage?.stop();requestAnimationFrame(()=>requestAnimationFrame(()=>{if(!trip&&!st.on)cover(false);}));G.stallCover=null;}
 const CLOSER=/^(\s*[×✕✖↩‹←x]\s*)$|\b(close|back|done|cancel|not now|leave|exit|ok|okay|later|got it|keep looking)\b/i;
 function heard(e){if(!trip||!trip.seen)return;
  if(e.type==='keydown'){trip.last=e.key==='Enter'||e.key===' '?trip.last:'close';if(e.key==='Escape')trip.last='close';return;}
  const b=e.target.closest?.('button,a,[role="button"],[data-act],[data-st],[data-fx]');
  if(!b){trip.last='close';return;}                         // a click beside a panel puts it away
  trip.last=b.matches('.x,.se-x,.fclose,[data-close],[data-se="close"]')||CLOSER.test((b.getAttribute('aria-label')||'')+' '+(b.title||'')+' '+(b.textContent||'').trim().slice(0,40))?'close':'act';}
 ears=heard;
 setInterval(()=>{if(st.on&&!menu.classList.contains('on')){closed();return;}if(!trip)return;const now=performance.now(),t=trip;
  if(scene()!==t.scene){drop();return;}                      // something has begun out there, whatever else is still open
  const full=screens();if(full||talk()){t.seen=t.seen||now;t.quiet=0;const wall=full&&!building(t);if(wall!==has('stall-ground'))cover(wall);return;}
  if(!t.seen){if(now-t.t>2500)drop();return;}
  t.quiet=t.quiet||now;if(now-t.quiet<110)return;
  const p=G.horse.player,still=(!p||Math.hypot(p.pos.x-t.x,p.pos.z-t.z)<3)&&!!G.course?.get?.()===t.course&&!G.dialogue?.active;
  if(!still||t.last!=='close'){drop();return;}               // the game put the screen away itself: it wants you out on the ranch
  trip=null;st.want={view:t.view==='more'?'more':t.view,sel:t.sel,k:t.k};HUD.open();if(!st.on)drop();},45);

 /* ---------------------------------------------------------------- open and closed ------------ */
 function opened(){const w=st.want;st.want=null;st.on=true;clearTimeout(leaves);st.opened++;st.busy=false;trip=null;G.phraseBar?.close?.();document.body.classList.remove('stall-ground');G.stallCover='menu';
  st.sel=0;st.list=order();if(w&&w.view==='aisle'){const i=st.list.findIndex(h=>h.id===w.sel);st.sel=Math.max(0,i);}
  M.refresh();show(w&&VIEWS.includes(w.view)?w.view:'stall');root.classList.toggle('back',!!w);paintStill();paintStall();if(st.view==='aisle')paintAisle();
  wake();
  const word=PLACES.find(p=>p.tiles?.includes(w?.k)||p.id===w?.k)?.id,b=st.view==='stall'?q('.st-menu [data-st-go="'+(word||'ride')+'"]'):st.view==='aisle'?q('[data-st-act="'+(w.k==='care'||w.k==='details'?w.k:'main')+'"]'):M.tile(w?.k)||closeX;b?.focus({preventScroll:true});}
 function closed(){st.on=false;st.busy=false;root.classList.remove('flying');hoverWord(null);if(stage)stage.stop(!!trip);alive(false);letGoLater();if(!trip)G.stallCover=null;}
 menu.addEventListener('menuopen',opened);menu.addEventListener('menuclose',closed);
 new MutationObserver(()=>{if(st.on)badges();}).observe($('seTiles'),{subtree:true,childList:true,characterData:true});
 let mq=0;addEventListener('resize',()=>{clearTimeout(mq);mq=setTimeout(()=>{if(st.on){paintStall();if(st.view==='aisle')paintAisle();}},120);});
 G.on?.('wallet',()=>{if(st.on)purse();});
 show('stall');menu.classList.add('st-menu-on');

 /* made ready quietly once the ranch is up and has settled */
 (async()=>{while($('load'))await wait(400);await wait(2600);
  try{if(sessionStorage.getItem('mlrStall')){sessionStorage.removeItem('mlrStall');if(!anyOpen())HUD.open();}}catch(e){}
  while(!st.on&&(document.hidden||elsewhere()||!G.horse.RIG?.()?.ready))await wait(700);
  warmStill();welcome.follow(ridden());G.on?.('interval30',()=>{if(!st.on)warmStill();welcome.follow(ridden());});addEventListener('pagehide',()=>welcome.follow(ridden()));{const i=new Image();i.src=url('img/still-aisle.webp');}
  if(!st.on&&!SMALL)await prepare();})();
 G.stallMenu={tooSlow,leaving,back,go,state:()=>({on:st.on,view:st.view,sel:st.list[st.sel]?.id??null,live:st.live,broken,resting:resting(),preparing:!!making,ready:!!stage,trip:trip&&{k:trip.k,seen:!!trip.seen,last:trip.last},times:stage?.times||null}),
  get stage(){return stage;},prepare,force(v){st.force=v;broken=null;if(st.on)wake();}};
}
