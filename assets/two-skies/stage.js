/* The two meetings out in the valley: a horse of its own that nobody rides, the sky that goes along with it, the one line that is said,
   and the star. What each of them does is in plan.mjs; what is kept and given belongs to features/two-skies.js. */
import * as K from './plan.mjs?v=1';
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),mix=(a,b,k)=>a+(b-a)*k,soft=k=>k*k*(3-2*k),hyp=Math.hypot,TAU=Math.PI*2,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
/** the compass point of sunset and of sunrise, as the ranch's own sun has it */
const SUNSET=(35+.86*310)*Math.PI/180,SUNRISE=(35+.18*310)*Math.PI/180;
const KIND={mare:{key:K.MARE,name:'Eventide',when:K.DUSK,way:K.evening,sun:SUNSET,gone:'She has gone over the hill. She comes back every evening.'},stallion:{key:K.STALLION,name:'Daystar',when:K.DAWN,way:K.morning,sun:SUNRISE,gone:'He has run on alone. He comes back every morning.'}};
const CSS=`#tsLine{position:fixed;left:50%;top:calc(20px + env(safe-area-inset-top));transform:translateX(-50%);z-index:12;display:none;flex-direction:column;align-items:center;gap:7px;width:max-content;max-width:min(560px,calc(100vw - 32px));box-sizing:border-box;padding:10px 20px 11px;border-radius:18px;background:rgba(30,30,48,.84);border:1px solid rgba(232,222,255,.26);color:#fbf7ff;font:800 18px/1.25 Nunito,system-ui,sans-serif;text-align:center;text-wrap:balance;pointer-events:none}#tsLine.on{display:flex}#tsLine.stallion{background:rgba(66,46,24,.84);border-color:rgba(255,232,190,.34);color:#fffaf0}
#tsLine i{display:block;width:190px;height:5px;border-radius:9px;background:rgba(255,255,255,.18);overflow:hidden}#tsLine i b{display:block;height:100%;width:0;border-radius:9px;background:#cdbcff;transition:width .35s linear}#tsLine.stallion i b{background:#ffc860}
body:is(.se-ov-open,.se-screen-open,.se-frame-open,.dialogue-open,.freecam,.posing,.photo-studio,.sc-card,.sc-rest) #tsLine{display:none!important}
@media(max-height:500px){#tsLine{left:calc(50% + 47px);top:calc(8px + env(safe-area-inset-top));font-size:15.5px;padding:7px 16px 8px;max-width:min(376px,calc(100vw - 474px));gap:5px}#tsLine i{width:150px;height:4px}}
@media(max-width:600px){#tsLine{top:calc(188px + env(safe-area-inset-top));font-size:16px}}
@media(prefers-reduced-motion:reduce){#tsLine i b{transition:none}}`;
export function createStage({G,onTouch,onSeen,onGone}){
 const T=G.THREE,W=G.world,H=G.horse,P=H.player,A=G.anim,ground=W.groundH,day=()=>G.time.dayT(),V=new T.Vector3();
 let S=null,line=null,said='',until=0,clock=0,star=null;
 const tone=(f,sec,v,late=0,kind='sine')=>G.beep?.(f,f*1.002,sec,kind,v,late),LOW=[293.66,349.23,392,440,523.25,587.33,698.46,783.99],HIGH=[392,440,493.88,587.33,659.25,783.99,880,987.77];
 /* ---- the line ---- */
 function say(kind,key,part){if(!line){const s=document.createElement('style');s.textContent=CSS;document.head.appendChild(s);line=document.createElement('div');line.id='tsLine';line.setAttribute('role','status');line.innerHTML='<span></span><i aria-hidden="true"><b></b></i>';document.body.appendChild(line);}
  const text=key?K.SAY[kind][key]||'':'';if(text&&text!==said&&clock>until-1.6){said=text;until=clock+3.4;line.firstChild.textContent=text;line.className='on '+kind;}else if(text===said&&text)until=Math.max(until,clock+1.2);if(clock>until&&said){said='';line.className='';}
  if(part!==undefined)line.lastChild.firstChild.style.width=Math.round(part*100)+'%';}
 const hush=()=>{said='';until=0;if(line)line.className='';};
 /* ---- the star that comes down: painted once, one small plane that looks at the eye ---- */
 function makeStar(){const N=128,c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d'),q=g.createRadialGradient(64,64,0,64,64,62);q.addColorStop(0,'rgba(255,255,255,1)');q.addColorStop(.10,'rgba(236,232,255,.85)');q.addColorStop(.3,'rgba(190,180,255,.20)');q.addColorStop(1,'rgba(150,140,255,0)');g.fillStyle=q;g.fillRect(0,0,N,N);g.globalCompositeOperation='lighter';for(const [w,h] of [[60,2.2],[2.2,60]]){const r=g.createRadialGradient(0,0,0,0,0,1);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(1,'rgba(220,214,255,0)');g.save();g.translate(64,64);g.scale(w,h);g.fillStyle=r;g.beginPath();g.arc(0,0,1,0,TAU);g.fill();g.restore();}
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;const s=new T.Sprite(new T.SpriteMaterial({name:'Evening star',map:t,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false}));s.name='Evening star';s.raycast=()=>{};s.visible=false;G.scene.add(s);Promise.resolve(G.programWarmup?.soon?.(s,4000)).catch(()=>{});return s;}
 function browOf(e){const sc=e.parts.group.scale.y||1,head=e.rig?.bones?.find?.(b=>/head/i.test(b.name));if(head){head.getWorldPosition(V);V.x+=Math.sin(e.heading)*.20;V.z+=Math.cos(e.heading)*.20;V.y+=.03;return V;}return V.set(e.pos.x+Math.sin(e.heading)*1.1*sc,ground(e.pos.x,e.pos.z)+1.62*sc,e.pos.z+Math.cos(e.heading)*1.1*sc);}
 const from=new T.Vector3();
 function starTick(){const m=S?.m;if(S?.kind!=='mare'||!['star','come'].includes(m.step)||m.step==='come'&&m.t>1.6){if(star)star.visible=false;return;}
  star||=makeStar();const e=S.e,b=browOf(e),k=m.step==='star'?m.t/4.4:1;star.visible=true;
  if(!S.star){S.star=true;const a=SUNSET+.35;from.set(b.x+Math.sin(a)*90,b.y+46,b.z+Math.cos(a)*90);[587.33,880,1174.66].forEach((f,i)=>tone(f,1.6,.035,i*.22));}
  const f=soft(clamp((k-.32)/.68,0,1)),far=mix(4.6,.34,Math.pow(f,.6));star.position.lerpVectors(from,b,f);star.position.y+=Math.sin(f*Math.PI)*7;const tw=1+.10*Math.sin(clock*5);star.scale.setScalar(m.step==='star'?far*tw*clamp(k*9,0,1):mix(.34,1.5,m.t/1.6));star.material.opacity=m.step==='star'?1:1-m.t/1.6;
  if(m.step==='come'&&!S.rang){S.rang=true;[440,587.33,880].forEach((q,i)=>tone(q,1.8,.04,i*.10,'triangle'));}}
 /* ---- the horse ---- */
 const act=(e,k)=>{const m=e.rig?.heroMotion;if(m?.supportsAction?.(k))m.startAction(k);};
 function make(kind){const d=KIND[kind],row=G.tables.BREEDS3.find(b=>b[0]===d.key);if(!row)return null;const o=row[7]||{},h={id:kind==='mare'?-811:-812,name:d.name,breed:d.key,colors:{body:row[5],mane:row[6]},coat:o.coat||null,glow:!!o.glow,horn:false,wings:false,dragon:false,foal:false,bond:0,stats:{speed:9,stamina:9,jump:9,accel:9,agility:9}},p=d.way.at(0),e=H.standing.make(h),g=e.parts.group;
  Object.assign(e,{h,pos:new T.Vector3(p.x,0,p.z),heading:d.sun,v:0,graze:0,phase:0,fine:0});g.name=d.name+' of the '+(kind==='mare'?'evening':'morning');g.rotation.order='YXZ';g.visible=false;return e;}
 function pose(e,v,dt,t){const h=e.h,quiet=v<.15,g=e.parts.group;e.phase+=quiet?dt*1.2:v*dt/A.gaitFor(v).len*TAU;A.animateHorse(e.parts,e.phase,quiet?.05:A.gaitFor(v).amp,A.gaitFor(v),true,t,e.graze,dt);
  H.dressWithRig(e,e.parts,h.colors,{inTurn:true,breed:h.breed,coat:h.coat,seed:h.id});A.tickRig(e,quiet?0:v,dt,t,e.graze>.4?1:0);g.visible=!!e.rig&&!e.rigStandIn;
  const y=ground(e.pos.x,e.pos.z),q=.9,sx=Math.sin(e.heading)*q,sz=Math.cos(e.heading)*q,up=clamp(Math.atan2(ground(e.pos.x+sx,e.pos.z+sz)-ground(e.pos.x-sx,e.pos.z-sz),2*q),-.35,.35);
  g.position.set(e.pos.x,y,e.pos.z);g.rotation.y=e.heading;g.rotation.x+=(-up*.75-g.rotation.x)*Math.min(1,dt*5);}
 const face=(e,to,dt,k=2)=>{e.heading+=wrap(to-e.heading)*Math.min(1,dt*k);};
 /* ---- begin and end ---- */
 function put(kind){if(S)return S;const e=make(kind);if(!e)return null;S={kind,e,m:kind==='mare'?K.follow():K.race(),from:null,away:0,notes:0,puff:0,off:0};return S;}
 function drop(words){if(!S)return;H.standing.away(S.e);S=null;hush();if(star)star.visible=false;if(words)G.toast?.(words);}
 const clearSky=()=>{const k=G.weather?.kind;if(k&&k!=='clear')G.weather.go?.('clear',160);};
 function part(){const m=S.m;if(S.kind==='mare')return m.step==='stand'?0:m.step==='walk'?.78*m.s/K.evening.length:m.step==='last'?.78+.12*m.trust:m.step==='star'?.90+.10*clamp(m.t/4.4,0,1):1;return m.step==='mist'||m.step==='go'?0:m.step==='run'?.82*m.s/K.morning.length:m.step==='top'?.82+.18*clamp(m.t/6,0,1):1;}
 /** the evening waits while you ride up to her; from then on it goes as far as you have come */
 function sky(dt,d){const k=KIND[S.kind].when,t=day();if(S.from===null){if(d<95&&t>k.from&&t<k.to&&t+dt/480>k.rest-.006)G.time.setDay(t-dt/480*.94);return;}G.time.setDay(K.skyAt(k,S.from,S.part=Math.max(S.part||0,part())));}
 function tick(dt,busy){
  clock+=dt;if(!S){return;}if(busy){drop();return;}
  const e=S.e,m=S.m,k=KIND[S.kind],on=!!G.onFoot?.on,v=Math.abs(P.speed||0);let dx=P.pos.x-e.pos.x,dz=P.pos.z-e.pos.z,far=hyp(dx,dz),d=far,you=Math.atan2(dx,dz);let o,wx=0,wz=0;
  /* it comes to a place before you and a little to the side: seen past the ears of the horse you sit on */
  if(m.step==='come'||m.step==='touch'){const sn=Math.sin(P.heading),cs=Math.cos(P.heading),lat=-dx*cs+dz*sn;if(!S.side||m.step==='come'&&Math.abs(lat)>1.4)S.side=lat<0?-1:1;const a=on?1.4:2.1,b=on?.7:2.0;wx=P.pos.x+sn*a+cs*S.side*b;wz=P.pos.z+cs*a-sn*S.side*b;if(m.step==='come'&&d<K.FAR)d=hyp(wx-e.pos.x,wz-e.pos.z)+2.4;}
  if(m.step==='touch'){e.v=0;face(e,you,dt,2.4);m.t+=dt;if(!S.nuzzled&&m.t>.15){S.nuzzled=true;act(e,'nuzzle');G.petVoice?.('horse');[523.25,659.25,783.99,1046.5].forEach((f,i)=>tone(f,.9,.04,i*.13,'triangle'));}
   pose(e,0,dt,clock);sky(dt,d);if(m.t>2.6){const at={x:e.pos.x,z:e.pos.z,h:e.heading},kind=S.kind,share=kind==='mare'?m.trust:K.together(m);drop();onTouch(kind,at,share);}return;}
  if(S.kind==='mare')o=K.mare(m,{d,v},dt);else{const a=K.morning.along(P.pos.x,P.pos.z,Math.max(0,m.s-14),64);S.lead=m.s-a.s;o=K.stallion(m,{d,v,lead:hyp(P.pos.x-14,P.pos.z-148)<14&&m.s<30?m.s:S.lead},dt);}
  if(!S.seen&&d<44&&e.parts.group.visible){S.seen=true;onSeen(S.kind);clearSky();}
  if(S.from===null&&(m.step==='walk'||m.step==='go')){S.from=day();clearSky();}
  /* where she is: on her way, or on her own feet towards you */
  if(m.step==='come'){if(o.speed>.05){face(e,Math.atan2(wx-e.pos.x,wz-e.pos.z),dt,3);e.pos.x+=Math.sin(e.heading)*o.speed*dt;e.pos.z+=Math.cos(e.heading)*o.speed*dt;}else face(e,you,dt,2);S.off=1;}
  else{const p=k.way.at(m.s);if(S.off){const q=hyp(p.x-e.pos.x,p.z-e.pos.z);if(q<.4)S.off=0;else{o.speed=1.4;face(e,Math.atan2(p.x-e.pos.x,p.z-e.pos.z),dt,3);e.pos.x+=Math.sin(e.heading)*1.4*dt;e.pos.z+=Math.cos(e.heading)*1.4*dt;}}
   else{e.pos.x=p.x;e.pos.z=p.z;if(o.speed>.2)face(e,p.turn,dt,6);else if(o.look==='you')face(e,you,dt,1.6);else if(o.look!=='way')face(e,k.sun,dt,1.5);}}
  e.v+=(o.speed-e.v)*Math.min(1,dt*6);if(o.speed===0&&e.v<.25)e.v=0;
  const grazing=m.step==='stand'&&d>36||m.step==='mist'&&d>40;e.graze=clamp(e.graze+(grazing&&Math.sin(clock*.23)>.1?dt*.6:-dt*1.6),0,1);
  if(o.start){act(e,'rear');[392,523.25,659.25].forEach((f,i)=>tone(f,.5,.05,i*.12,'triangle'));}
  if(o.at!==undefined)act(e,'toss');if(m.step==='top'&&!S.reared&&m.t>1.2){S.reared=true;act(e,'rear');[392,493.88,587.33,783.99].forEach((f,i)=>tone(f,1.6,.045,i*.16,'triangle'));}
  if(S.kind==='mare'){const n=Math.floor(m.trust*8);if(n>S.notes)tone(LOW[Math.min(7,n-1)],1.3,.030);S.notes=Math.max(n,m.trust<.02?0:n);}
  else{if(o.by&&(S.hum=(S.hum||0)-dt)<=0){S.hum=1.15;tone(HIGH[S.notes++%8],.6,.030,0,'triangle');}
   if(e.v>6&&far<70&&(S.puff-=e.v*dt)<=0){S.puff=2.6;W.puffDust?.(e.pos.x-Math.sin(e.heading)*1.1,ground(e.pos.x,e.pos.z)+.1,e.pos.z-Math.cos(e.heading)*1.1,{size:1.5,opacity:.30});}}
  pose(e,e.v,dt,clock);
  const show=d<62&&e.parts.group.visible;say(S.kind,show?o.say:'',S.kind==='mare'?m.trust:clamp(m.with/9,0,1));sky(dt,d);starTick();
  const t=day(),begun=S.from!==null;if(begun?far>(S.kind==='mare'?95:130):far>300||t<k.when.from-.004||t>k.when.to){S.away+=dt;if(S.away>(begun?3:.5)){const kind=S.kind;drop(begun||S.seen?k.gone:'');if(begun)onGone?.(kind);}}else S.away=0;}
 return {put,drop,tick,say,clearSky,get on(){return S;},get begun(){return !!S&&S.from!==null;},KIND};}
