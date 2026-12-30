/* Pets that learn: friendship in ten steps, a trick at every step, and the screen where you play with them.

   Friendship (s.petPals[key] = {x: points, d: day, t: treats given that day, p: points from playing that day}) only ever grows,
   and nothing you buy moves it: riding together, a few treats a day, asking for tricks and throwing the ball do.
   The poses are in assets/pet-moves.mjs, the camera in assets/pet-view.mjs, the pet itself in features/pet-models.js. */
import {STEPS,stepOf,ladder} from '../pet-moves.mjs?v=pet-pals-1';
import {createPetView} from '../pet-view.mjs?v=pet-pals-1';
export const id='pet-tricks';
const TREATS=4,TREAT=8,ASK=2,BALL=6,PLAY_MAX=40,RIDE_M=50,FIND_M=1500;
const BOND=['Just met','Curious','Friendly','Playful','Trusting','Good friends','Close friends','Best friends','Inseparable','Family'];
const PICS='1';   // the number in the addresses of the trick pictures (assets/pets/tricks)

export function install(G){
 const {THREE,ui,pets,petModels:PM}=G;if(!PM?.perform||!pets?.guest)return;
 const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])),fresh=()=>G.save.fresh()||{};
 const nameOf=k=>{try{return pets.cfg(k).name;}catch{return 'Pet';}},spec=k=>PM.SPECIES[k]||{},own=k=>(fresh().petList||[]).includes(k);
 const tall=k=>(spec(k).h||.4)*(spec(k).grow||1),LIGHT=new Set(['cat','fennec','piglet','raccoon','bunny','snowhare','owl','duck','chick','cinderchick']),SMALL=k=>LIGHT.has(k),tricks=k=>ladder(k,spec(k).kind||'quad',SMALL(k));
 G.save.ensure(s=>{if(!s.petPals||typeof s.petPals!=='object'||Array.isArray(s.petPals))s.petPals={};});
 const today=()=>G.time.dateKey(),row=(s,k)=>{const a=s.petPals||(s.petPals={}),q=a[k]||(a[k]={x:0,d:'',t:0,p:0});if(q.d!==today()){q.d=today();q.t=0;q.p=0;}return q;};
 const pal=k=>{const q=(fresh().petPals||{})[k]||{x:0,d:'',t:0,p:0},same=q.d===today();return{x:+q.x||0,t:same?+q.t||0:0,p:same?+q.p||0:0,step:stepOf(+q.x||0)};};

 /* ---- friendship ---------------------------------------------------------------------- */
 function learnt(k,from,to){const L=tricks(k);for(let n=from+1;n<=to;n++){const t=L[n-1];if(!t)continue;G.toast('🐾 '+nameOf(k)+' has learnt something new: '+t.name+'!');}
  G.sGem?.();view.love(6);if(ui_.open)setTimeout(draw,0);if(ui_.open&&ui_.key===k)setTimeout(()=>{if(ui_.open&&ui_.key===k)show(L[to-1],true);},900);}
 function give(k,n,fn){let from=1,to=1;G.save.sync(s=>{const q=row(s,k);from=stepOf(q.x);if(fn)n=fn(q);q.x=Math.min(9990,Math.round(q.x+n));to=stepOf(q.x);});if(to>from)learnt(k,from,to);return n;}
 const play=(k,n)=>give(k,0,q=>{const a=Math.max(0,Math.min(n,PLAY_MAX-q.p));q.p+=a;return a;});
 function treat(k){if(pal(k).t>=TREATS)return false;const c=here(k);give(k,0,q=>{q.t++;return TREAT;});if(c&&!fetching())show({move:'happy'},true);view.love(5);G.sChime?.();return true;}

 /* riding together, and what a pet with a treasure nose finds on the way. Counted as you go, written down now and then */
 const last=new THREE.Vector3();let far=0,saved=0,nose=0,lastAt=0;
 function flush(){const n=Math.floor(far/RIDE_M);if(!n)return;far-=n*RIDE_M;for(const k of pets.out())if(own(k))give(k,n);}
 G.on('tick',(a,b)=>{const p=G.horse.player;if(!p||G.renderer.xr?.isPresenting)return;const d=Math.hypot(p.pos.x-last.x,p.pos.z-last.z);last.copy(p.pos);if(!(d>0)||d>3||!pets.comp())return;far+=d;nose+=d;
  const now=performance.now();if(far>RIDE_M*4&&now-saved>20000){saved=now;flush();}
  if(nose>FIND_M){const c=pets.comps().find(c=>own(c.key)&&!c.airborne&&!c.st?.perch&&pal(c.key).step>=10);if(!c){nose=0;return;}if(Math.abs(p.speed)>12)return;nose=0;const n=20+Math.round(Math.random()*5)*5;if(Math.abs(p.speed)<2)PM.perform(c,'dig');G.money.addCoins(n);G.sCoin?.();G.toast('🐾 '+nameOf(c.key)+' has sniffed out '+n+' coins!');}});
 G.on('interval30',()=>setTimeout(flush,0));

 /* ---- their voices: small synthetic calls, no recordings ---------------------------------- */
 const FAM={dog:'dog',corgi:'dog',fox:'yip',fennec:'yip',glimmerfox:'yip',cat:'cat',gryphling:'screech',piglet:'pig',goat:'bleat',lamb:'bleat',raccoon:'trill',owl:'owl',duck:'duck',redhead:'duck',motherduck:'duck',goose:'goose',swan:'swan',hen:'hen',sussex:'hen',chick:'chick',cinderchick:'chick',emberling:'growl',wyvern:'growl',mossfawn:'fawn'};
 function voice(k){const b=G.beep,f=FAM[k],hi=.5/Math.max(.3,f==='hen'||f==='goose'||f==='swan'||k==='redhead'||k==='motherduck'?.5:tall(k));if(!b)return;
  if(f==='dog')for(const d of [0,.42]){b(420*hi,170*hi,.13,'sawtooth',.05,d);b(260*hi,120*hi,.12,'square',.03,d+.01);}
  else if(f==='yip')for(const d of [0,.2,.44])b(760*hi,1150*hi,.09,'triangle',.07,d);
  else if(f==='cat'){b(560,840,.16,'triangle',.07);b(840,470,.34,'triangle',.06,.15);}
  else if(f==='screech'){b(1500,900,.28,'sawtooth',.03);b(1250,700,.32,'triangle',.05,.3);}
  else if(f==='pig')for(const d of [0,.16,.32])b(190,300,.09,'sawtooth',.05,d);
  else if(f==='bleat')for(let i=0;i<9;i++)b(k==='lamb'?620:500,(k==='lamb'?620:500)*(i%2?.9:1.05),.055,'sawtooth',.045*(1-i*.06),i*.055);
  else if(f==='trill')for(let i=0;i<7;i++)b(720+i%2*150,860-i%2*120,.05,'triangle',.06,i*.06);
  else if(f==='owl'){b(400,360,.3,'sine',.09);b(410,350,.5,'sine',.1,.42);}
  else if(f==='duck')for(const d of [0,.19,.38])b(430,290,.12,'sawtooth',.05,d);
  else if(f==='goose')for(const d of [0,.42,1.05]){b(270,340,.09,'sawtooth',.045,d);b(455,320,.19,'sawtooth',.05,d+.09);}
  else if(f==='swan')for(const [d,q]of [[0,1],[.38,1.09],[.80,.96]])b(505*q,455*q,.27,'triangle',.05,d);
  else if(f==='chick')for(const d of [0,.13,.26,.45])b(2500,3300,.06,'sine',.05,d);
  else if(f==='growl'){b(150,75,.55,'sawtooth',.07);b(230,95,.5,'square',.03,.05);}
  else if(f==='hen')for(const [d,h]of [[0,1],[.17,1],[.36,1.5]])b(430*h,300*h,.08*h,'triangle',.07,d);
  else if(f==='fawn'){b(1050,820,.18,'sine',.07);b(980,760,.22,'sine',.06,.24);}
  else b(130,70,.1,'square',.09);}

 G.petVoice=voice;

 /* ---- the pet on the screen ----------------------------------------------------------------- */
 const ui_={open:false,key:null,riding:null,note:''},panel=()=>document.getElementById('petPanel');
 const here=k=>pets.comps().find(c=>c.key===k)||null,chosen=()=>ui_.key&&here(ui_.key),view=createPetView({G,THREE,panel,petOf:chosen});
 const busy=c=>!!(c&&c.st&&c.st.act&&!c.st.act.hold);
 function stay(){const c=chosen(),q=view.spot();if(!c||!c.st||!q||!view.on()||c.st.perch||fetching())return;c.st.faceK=.5;PM.perform(c,'stay',{hold:true,x:q.x,z:q.z,far:60});}
 function show(t,quiet){const c=chosen(),q=view.spot();if(!c||!q||c.st?.perch||fetching())return false;if(t.move==='speak')voice(c.key);
  return PM.perform(c,t.move,{x:q.x,z:q.z,far:60,done:()=>setTimeout(()=>{if(!c.st?.act)stay();},0)});}
 view.change(on=>{ui_.open=on;ui_.note='';if(on){flush();stay();}else{endBall();for(const c of pets.comps())if(c.st){c.st.faceK=null;if(!c.st.perch)PM.stop(c);}pets.guest(null);}});

 /* the ball: thrown past the pet from where you stand, fetched, and laid down at your feet */
 let ball=null,B=null;const mouth=new THREE.Vector3(),vv=new THREE.Vector3(),fetching=()=>!!B;
 function makeBall(){const g=new THREE.SphereGeometry(1,28,20),n=g.attributes.position.count,col=new Float32Array(n*3),a=new THREE.Color('#c2412f'),b=new THREE.Color('#f3e6c8');for(let i=0;i<n;i++){const y=g.attributes.position.getY(i),c=Math.abs(y)<.24?b:a;col.set([c.r,c.g,c.b],i*3);}g.setAttribute('color',new THREE.BufferAttribute(col,3));
  const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.72,metalness:0}));m.name='Pet ball';m.castShadow=true;m.visible=false;m.rotation.z=.4;return m;}
 function endBall(){if(!B)return;B=null;view.ball(null);if(ball)ball.visible=false;}
 function throwBall(){const c=chosen(),q=view.spot(),o=view.out(),g=PM.ground;if(!c||!q||!o||B||c.st.perch||c.airborne)return false;const h=c.parts.real?.inst?.dims?.h||.4;let best=null;
  // across the picture and a little away from the camera, wherever the grass is free
  for(const a of [1.85,-1.85,2.2,-2.2,1.5,-1.5,2.6,-2.6,Math.PI])for(const d of [4.6,3.8,2.8]){const x=q.x+(o[0]*Math.cos(a)+o[1]*Math.sin(a))*d,z=q.z+(o[1]*Math.cos(a)-o[0]*Math.sin(a))*d,H=Math.atan2(x-q.x,z-q.z);let s=d-Math.abs(Math.abs(a)-1.85)*.8;if(!g.open(x,z,.4))s-=9;for(let k=1;k<d;k+=.6)if(!g.free(H,q.x,q.z,k,.25)){s-=5;break;}s-=Math.abs(g.y(x,z)-g.y(q.x,q.z));const p=G.horse.player.pos;if(Math.hypot(x-p.x,z-p.z)<1.6)s-=5;if(!best||s>best.s)best={s,x,z};}
  if(!best||best.s<-3){ui_.note='There is no room to throw the ball here.';draw();return false;}
  if(!ball){ball=makeBall();G.scene.add(ball);}const r=Math.max(.022,Math.min(.05,h*.075));ball.scale.setScalar(r);ball.visible=true;
  B={c,t:0,r,step:'fly',from:new THREE.Vector3(q.x+o[0]*.55-o[1]*.2,g.y(q.x,q.z)+h+.35,q.z+o[1]*.55+o[0]*.2),to:new THREE.Vector3(best.x,g.y(best.x,best.z)+r,best.z)};view.ball(B.to);PM.perform(c,'watch',{hold:true,x:q.x,z:q.z,far:60});G.beep?.(500,900,.16,'sine',.05);return true;}
 G.on('tick',(dt0)=>{if(!B)return;const dt=Math.min(.05,typeof dt0==='number'?dt0:dt0?.dt||.016),c=B.c,g=PM.ground,q=view.spot();if(!view.on()||!c.st||!pets.comps().includes(c)||!q){endBall();return;}B.t+=dt;
  if(B.step==='fly'){const k=Math.min(1,B.t/.95),b=k>.72?Math.abs(Math.sin((k-.72)/.28*Math.PI))*.16:0,u=Math.min(1,k/.72);ball.position.lerpVectors(B.from,B.to,k<.72?u*.86:.86+.14*(k-.72)/.28);ball.position.y=k<.72?B.from.y+(B.to.y-B.from.y)*u+Math.sin(u*Math.PI)*.75*(1-.0*u):g.y(ball.position.x,ball.position.z)+B.r+b;ball.rotation.x+=dt*11;
   if(B.t>.45&&!B.ran){B.ran=true;const dx=B.to.x-q.x,dz=B.to.z-q.z,n=Math.hypot(dx,dz)||1,s=(c.parts.real?.inst?.dims?.len||.5)*.42;PM.perform(c,'run',{hold:true,x:B.to.x-dx/n*s,z:B.to.z-dz/n*s,far:60});}
   if(k>=1){B.step='out';B.t=0;}}
  else if(B.step==='out'){const A=c.st.act,d=A?Math.hypot(c.pos.x-A.x,c.pos.z-A.z):0;if(d<.22&&c.st.spd<.5||B.t>5){B.step='pick';B.t=0;PM.perform(c,'pick',{x:c.pos.x,z:c.pos.z,far:60});}}
  else if(B.step==='pick'){if(B.t>.42){B.held=true;}if(B.t>.8){B.step='back';B.t=0;PM.perform(c,'run',{hold:true,x:q.x,z:q.z,far:60});}}
  else if(B.step==='back'){if(Math.hypot(c.pos.x-q.x,c.pos.z-q.z)<.25&&c.st.spd<.5||B.t>6){B.step='drop';B.t=0;PM.perform(c,'pick',{x:q.x,z:q.z,far:60});}}
  else if(B.step==='drop'){if(B.t>.45&&B.held){B.held=false;B.vy=0;}if(B.t>1){const k=c.key;endBall();play(k,BALL);PM.perform(c,'happy',{x:q.x,z:q.z,far:60,done:()=>setTimeout(()=>{if(!c.st?.act)stay();},0)});view.love(3);draw();return;}}
  if(B&&!B.held&&B.step==='drop'){const y=g.y(ball.position.x,ball.position.z)+B.r;B.vy-=9*dt;ball.position.y=Math.max(y,ball.position.y+B.vy*dt);}});
 G.on('camera',()=>{if(!B||!B.held)return;B.c.parts.group.updateMatrixWorld(true);if(PM.mouth(B.c,mouth)){const H=B.c.heading;ball.position.set(mouth.x+Math.sin(H)*B.r*.15,mouth.y-B.r*.75,mouth.z+Math.cos(H)*B.r*.15);ball.rotation.x=0;}});   // after the pet has moved, so that the ball never trails behind it

 /* a small pet hops up behind the saddle and rides along until it is asked down */
 const seatFree=()=>{const h=G.horse.ridden(),b=h&&G.tables.BREEDS3.find(b=>b[0]===h.breed);if(G.onFoot?.on)return 'Get on your horse first.';if(b&&b[7]&&b[7].wings||G.horse.RIG?.()?.wings)return 'There is no room between the wings.';if(h?.acc?.bags==='bedroll')return 'The bedroll is in the way.';return '';};
 function rideAlong(k){const c=here(k);if(!c)return;if(c.st?.perch){PM.perch(c,false);ui_.note='';setTimeout(stay,60);return;}const why=seatFree();if(why){ui_.note=why;return;}for(const o of pets.comps())if(o.st?.perch)PM.perch(o,false);endBall();if(PM.perch(c,true)){ui_.note=nameOf(k)+' rides behind the saddle now. Close the screen and off you go!';G.sJump?.();if(!pets.out().includes(k)){pets.guest(null);pets.join(k);}}}

 /* ---- the screen ----------------------------------------------------------------------------- */
 const CSS=`
#petPanel.se-fr .mk-panel-head{display:none!important}
#petPanel .ptRow{display:flex;gap:8px;overflow-x:auto;padding:3px 3px 8px;scrollbar-width:none}#petPanel .ptRow::-webkit-scrollbar{display:none}
#petPanel .ptRow button{flex:0 0 60px!important;width:60px;height:60px;min-height:60px!important;padding:5px!important;margin:0!important;border-radius:50%!important;position:relative;background:#fffdf7!important;border:0!important;box-shadow:0 1px 4px rgba(60,40,15,.25)!important}
#petPanel .ptRow button.on{box-shadow:0 0 0 3px #5e9c3f,0 2px 6px rgba(60,40,15,.25)!important}#petPanel .ptRow svg{width:100%;height:100%;display:block}
#petPanel .ptRow i{position:absolute;right:-1px;bottom:-1px;width:18px;height:18px;border-radius:50%;background:#5e9c3f;border:2px solid #fff;box-sizing:border-box}
#petPanel .ptHead{display:flex;align-items:baseline;gap:10px;margin:4px 0 6px}#petPanel .ptHead b{font:700 25px/1.1 var(--sef-serif,Georgia,serif);color:#432e1e}#petPanel .ptHead span{font-size:14px;color:#7b5f3c;font-weight:700}
#petPanel .ptBar{display:flex;gap:4px}#petPanel .ptBar u{flex:1;height:11px;border-radius:6px;background:#e4dac4;overflow:hidden;text-decoration:none;position:relative}#petPanel .ptBar u::after{content:"";position:absolute;inset:0;width:var(--w,0%);background:linear-gradient(#f08a9a,#dd4f69);border-radius:6px}
#petPanel .ptSay{font-size:13.5px;line-height:1.4;color:#5d4630;margin:7px 0 10px;min-height:19px}
#petPanel .ptDo{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:12px}#petPanel .ptDo button{min-height:48px!important;margin:0!important;padding:6px 8px!important;font-weight:800!important;line-height:1.15!important}#petPanel .ptDo button small{display:block;font-weight:600;font-size:11.5px;opacity:.8}
#petPanel .ptDo button.main{background:#dfc27f!important;border-color:#c9a75c!important}#petPanel .ptDo button:disabled{opacity:.55!important}
#petPanel .ptGrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(98px,1fr));gap:9px}
#petPanel .ptGrid button{display:flex!important;flex-direction:column;align-items:stretch;padding:0!important;margin:0!important;border:0!important;border-radius:13px!important;overflow:hidden;background:#fffdf7!important;box-shadow:0 1px 4px rgba(60,40,15,.22)!important;text-align:left;position:relative;opacity:1!important}
#petPanel .ptGrid img{display:block;width:100%;height:auto;aspect-ratio:1;object-fit:cover;background:#b9d3a2}#petPanel .ptGrid b{font-size:12.5px;line-height:1.2;padding:6px 8px 8px;color:#432e1e}
#petPanel .ptGrid .lock img{filter:grayscale(.85) brightness(1.06) contrast(.72);opacity:.6}#petPanel .ptGrid .lock b{color:#8c7a63}#petPanel .ptGrid em{position:absolute;left:6px;top:6px;font:800 11px/1 "Nun",Nunito,system-ui,sans-serif;background:#432e1ed9;color:#fff;border-radius:8px;padding:4px 7px}
@media(max-height:440px){#petPanel .ptRow button{flex-basis:46px!important;width:46px;height:46px;min-height:46px!important}#petPanel .ptHead{margin:0 0 4px}#petPanel .ptHead b{font-size:21px}#petPanel .ptSay{margin:5px 0 7px}#petPanel .ptDo{margin-bottom:9px}}
html body.pet-view.pet-view.pet-view #toasts{left:16px!important;right:auto!important;transform:none!important;align-items:flex-start!important;max-width:44vw!important}@media(max-width:760px) and (min-height:441px){html body.pet-view.pet-view.pet-view #toasts{top:calc(var(--sef-top,56px) + 10px)!important;bottom:auto!important;max-width:86vw}}
#petPanel .ptGrid button.on{box-shadow:0 0 0 3px #5e9c3f,0 2px 6px rgba(60,40,15,.25)!important}`;
 const face=k=>{try{const v=String(G.petArt?.svg(k,50)||'');if(/^\s*<svg[\s>]/i.test(v))return v;}catch{}return '';};
 function render(){view.prepare();if(!document.getElementById('petTricksCss')){const st=document.createElement('style');st.id='petTricksCss';st.textContent=CSS;document.head.appendChild(st);}
  const s=fresh(),L=s.petList||[],out=pets.out(),top=t=>'<div class="ph">🐾 '+t+'<button data-fx="close:petPanel" style="margin-left:auto">✖</button></div>';
  if(!L.length)return top('Pets')+'<div class="ptHead"><b>No pets yet</b></div><div class="ptSay">A pet follows you wherever you ride, and learns ten tricks as you become friends. You can take three along at once.</div><div class="ptDo"><button class="main" data-fx="pet:market">See the pets</button></div>';
  if(!ui_.key||!L.includes(ui_.key))ui_.key=out.find(k=>L.includes(k))||L[0];
  const k=ui_.key,q=pal(k),T=tricks(k),is=out.includes(k),nm=nameOf(k),next=T[q.step],need=q.step<10?Math.max(1,Math.ceil(STEPS[q.step]-q.x)):0,up=!!here(k)?.st?.perch;
  let h=top('Pets')+'<div class="ptRow">'+[...L].sort((a,b)=>(out.includes(b)?1:0)-(out.includes(a)?1:0)).map(p=>'<button data-fx="pet:pick:'+esc(p)+'" class="'+(p===k?'on':'')+'" title="'+esc(nameOf(p))+'" aria-label="'+esc(nameOf(p))+'">'+face(p)+(out.includes(p)?'<i></i>':'')+'</button>').join('')+'</div>';
  h+='<div class="ptHead"><b>'+esc(nm)+'</b><span>'+BOND[q.step-1]+'</span></div><div class="ptBar">';
  for(let i=1;i<=10;i++){const a=STEPS[i-1],b=i<10?STEPS[i]:a+1,w=q.step>i||q.step===10?100:q.step===i?Math.round((q.x-a)/(b-a)*100):0;h+='<u style="--w:'+w+'%"></u>';}
  h+='</div><div class="ptSay">'+esc(ui_.note||(next?need+' more to learn “'+next.name+'”. Ride together, play and give treats.':nm+' knows every trick and sniffs out coins on your rides.'))+'</div>';
  h+='<div class="ptDo"><button class="'+(is?'':'main')+'" data-fx="pet:out">'+(is?'Stay home':'Come along')+'<small>'+(is?'following you':out.length+' of '+pets.room()+' with you')+'</small></button>'
   +'<button data-fx="pet:treat"'+(q.t>=TREATS?' disabled':'')+'>Give a treat<small>'+(q.t>=TREATS?'full for today':(TREATS-q.t)+' left today')+'</small></button>'
   +'<button data-fx="pet:do:fetch"'+(q.step<7||up?' disabled':'')+'>Throw ball<small>'+(q.step<7?'from step 7':'fetch!')+'</small></button></div><div class="ptGrid">';
  T.forEach((t,i)=>{const lock=q.step<i+1;h+='<button data-fx="pet:do:'+t.id+'" class="'+(lock?'lock':'')+(t.move==='ride'&&up?' on':'')+'"'+(lock?' disabled':'')+' title="'+esc(t.name)+'"><img loading="lazy" decoding="async" alt="" src="assets/pets/tricks/'+k+'-'+t.id+'.webp?v='+PICS+'">'+(lock?'<em>Step '+(i+1)+'</em>':'')+'<b>'+esc(t.move==='ride'&&up?'Hop down':t.name)+'</b></button>';});
  return h+'</div>';}
 function draw(){const p=panel(),body=()=>p?.querySelector('.mk-panel-body'),r=()=>p?.querySelector('.ptRow'),y=body()?.scrollTop||0,x=r()?.scrollLeft||0,had=new Map([...p?.querySelectorAll('.ptGrid img')||[]].map(i=>[i.getAttribute('src'),i]));if(!p||p.style.display==='none')return;ui.rerender('petPanel');
  p.querySelectorAll('.ptGrid img').forEach(i=>{const o=had.get(i.getAttribute('src'));if(o)i.replaceWith(o);});requestAnimationFrame(()=>{const b=body(),q=r();if(b)b.scrollTop=y;if(q)q.scrollLeft=x;});}
 /* a pet that is not along comes over from the ranch while the screen is open */
 function call(){const k=ui_.key;pets.guest(k&&own(k)&&!pets.out().includes(k)?k:null);let n=0;const wait=()=>{if(!ui_.open||ui_.key!==k)return;const c=here(k);if(c?.st&&c.parts.real?.state==='ready')stay();else if(n++<60)setTimeout(wait,150);};setTimeout(wait,60);}
 ui.panel({id:'petPanel',title:'🐾 Pets',render});
 ui.action('pet',a=>{const k=ui_.key,op=a[0];
  if(op==='market'){ui.openShop('pets');return;}
  if(op==='open'){open(a[1]);return;}
  if(op==='pick'){if(a[1]===k||!own(a[1]))return;endBall();const c=here(k);if(c?.st&&!c.st.perch)PM.stop(c);ui_.key=a[1];ui_.note='';call();}
  else if(!k)return;
  else if(op==='out'){ui_.note='';const c=here(k);if(c?.st?.perch)PM.perch(c,false);const was=pets.out().includes(k);if(was){pets.setActive(k);call();}else{pets.guest(null);pets.setActive(k);call();}}
  else if(op==='treat'){ui_.note='';if(!here(k)?.st?.perch||true)treat(k);}
  else if(op==='do'){const T=tricks(k),i=T.findIndex(t=>t.id===a[1]),t=T[i],c=here(k);if(!t||pal(k).step<i+1)return;ui_.note='';
   if(t.move==='ride')rideAlong(k);
   else if(c?.st?.perch){ui_.note=nameOf(k)+' has to hop down first.';}
   else if(t.move==='fetch'){if(!throwBall())return;}
   else if(!busy(c)&&!fetching()&&show(t))play(k,ASK);}
  draw();});
 function open(k){if(k&&own(k))ui_.key=k;else if(!own(ui_.key))ui_.key=null;ui_.note='';ui.open('petPanel');call();}
 G.petPals={open,pal,give,play,treat,tricks,flush,throwBall,rideAlong,small:SMALL,view,state:()=>({...ui_,ball:B&&B.step}),STEPS};
}
