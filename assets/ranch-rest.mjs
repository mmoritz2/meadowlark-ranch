/* What the quieter pieces do: one sleeps in the bed till morning (or till evening), the horse is taken to the trough to
   drink and to the hay to eat, a pet lies down in its basket, there is cocoa at the cart, and the wardrobe, the tack
   hooks and the feed bin open the screens that belong to them. The table is RESTS in ranch-things.mjs. */
import {RESTS} from './ranch-things.mjs?v=ranch-alive-1';
const TAU=Math.PI*2;
/** When one gets up: in the morning after a night, in the evening after a rest by day. */
export const wakeAt=d=>d>.70||d<.24?.255:.80;
/** Where the horse stands to reach a piece: before the long side he is nearer to, with his nose to it. */
export function placeAt(piece,who,far){
 const c=Math.cos(piece.ry),s=Math.sin(piece.ry),dx=who.x-piece.x,dz=who.z-piece.z,x=dx*c-dz*s,z=dx*s+dz*c,side=z<0?-1:1,w=(a,b)=>({x:piece.x+a*c+b*s,z:piece.z-a*s+b*c}),path=[];
 if(Math.abs(x)>.8||Math.abs(z)<far+.6)path.push(w(Math.abs(z)<far?Math.sign(x||1)*Math.max(1.9,Math.abs(x)):0,side*(far+1.5)));
 if(path.length&&Math.abs(z)<far)path.push(w(0,side*(far+1.5)));
 path.push(w(0,side*far));return {path,h:piece.ry+(side>0?Math.PI:0),side};
}
export function createRests(G,{sitOn,water}){
 const T=G.THREE,F=G.onFoot,P=G.horse.player,V=()=>new T.Vector3();
 let now=null,veil=null,cup=null,noise=null;
 const name=()=>G.horse.ridden?.()?.name||'your horse',bay=o=>({x:o.g.position.x,y:o.g.position.y,z:o.g.position.z,ry:o.g.rotation.y}),calm=()=>!(P.flying||(P.y||0)>.5||G.course?.get?.());
 function air(f,to,s,v,at=0){try{const c=G.audio?.ctx?.();if(!c||c.state==='closed'||G.audio.muted())return;if(!noise||noise.c!==c){const b=c.createBuffer(1,c.sampleRate,c.sampleRate),d=b.getChannelData(0);let l=0;for(let i=0;i<d.length;i++){l=l*.3+(Math.random()*2-1)*.7;d[i]=l;}noise={c,b};}
  const t=c.currentTime+at,n=c.createBufferSource(),b=c.createBiquadFilter(),g=c.createGain();n.buffer=noise.b;n.loop=true;b.type='bandpass';b.Q.value=.9;b.frequency.setValueAtTime(f,t);b.frequency.exponentialRampToValueAtTime(to,t+s);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v*G.audio.vol(),t+s*.3);g.gain.linearRampToValueAtTime(0,t+s);n.connect(b);b.connect(g);g.connect(c.destination);n.start(t);n.stop(t+s+.03);}catch(e){}}

 /* ---- the bed ---- */
 function sleep(o){
  if(!calm())return G.toast('🛏️ Not just now.');if(!sitOn(o))return;
  now={kind:'sleep',o,t:0,to:wakeAt(G.time.dayT()),done:false};
 }
 function dark(){if(!veil){veil=document.createElement('div');veil.id='sleepVeil';veil.setAttribute('aria-hidden','true');veil.style.cssText='position:fixed;inset:0;background:#05070d;opacity:0;pointer-events:none;z-index:60;';document.body.appendChild(veil);}return veil;}
 function sleepTick(dt){
  const N=now;N.t+=dt;if(!F.sitting&&N.t<1.2&&!N.done){now=null;if(veil)veil.style.opacity=0;return;}
  if(!N.done&&F.seated<.98&&N.t<9)return;N.s=(N.s||0)+dt;
  const k=N.s<1.3?N.s/1.3:N.s<2.3?1:Math.max(0,1-(N.s-2.3)/1.6);dark().style.opacity=k*k*(3-2*k);
  if(N.s>=1.6&&!N.done){N.done=true;G.time.setDay(N.to);try{G.beep(N.to<.5?660:440,N.to<.5?880:330,.5,'sine',.035);G.beep(N.to<.5?880:554,N.to<.5?1175:440,.7,'sine',.03,.35);}catch(e){}}
  if(N.s>2.4&&!N.up){N.up=true;F.standUp();G.toast(N.to<.5?'🌅 Good morning!':'🌇 That was a good rest. It is evening.');}
  if(N.s>=3.9){now=null;veil.style.opacity=0;}
 }

 /* ---- the horse at the trough and at the hay ---- */
 function feed(o,R){
  const h=G.horse.ridden?.();if(!h||!calm())return G.toast('🐴 Not just now.');if(!F.on&&!F.dismount())return;const e=F.parked;if(!e)return;
  const b=bay(o);if(Math.hypot(e.x-b.x,e.z-b.z)>30)return G.toast('🐴 '+name()+' is too far away. Whistle first.');
  const own=e.rig?.heroMotion?.own,z=own?.dine?.(R.lip),far=z?z+R.at:R.far,to=placeAt(b,e,far);if(!z)own?.dine?.(null);
  /* she goes to his shoulder, on the side she is on already, and strokes his neck while he drinks */
  const p=to.path.at(-1),fx=Math.sin(to.h),fz=Math.cos(to.h),rx=Math.cos(to.h),rz=-Math.sin(to.h),in1=(x,z)=>({x:p.x+rx*x+fx*z,z:p.z+rz*x+fz*z}),mx=(P.pos.x-p.x)*rx+(P.pos.z-p.z)*rz,mz=(P.pos.x-p.x)*fx+(P.pos.z-p.z)*fz,side=mx<0?-1:1,size=e.rig?.scene?.parent?.scale?.y||1,cam={ahead:.95,y:1.0,up:.62,r:3.5,a:R.view??.5},out=1.25,at=in1(side*.72,.30),way=[];
  if(Math.abs(mx)<1.1)way.push(in1(side*out,mz));if(Math.abs(mz-.3)>.8||Math.abs(mx)<1.1)way.push(in1(side*out,.30));
  const N={kind:'feed',o,R,e,own:z?own:null,t:0,at:null,next:0,side,fx,fz,rx,rz,x:p.x,z:p.z,size,cam},spot={stand:true,...at,h:to.h-side*(Math.PI/2-.42),floor:G.world.groundH(at.x,at.z),seat:.45,way,arm:()=>N.eats||(!N.own&&N.at!=null)?{dir:armDir,elbow:armElbow}:null};
  if(!F.sit(spot))return;N.spot=spot;now=N;F.lead({path:to.path,h:to.h,lift:0,done:()=>{if(now?.e===e)now.at=now.t;}});
 }
 const acting=e=>e.rig?.heroMotion?.state?.action?.type==='graze';
 function feedTick(dt){
  const N=now,e=N.e;N.t+=dt;if(F.parked!==e||N.t>26||F.sitting!==N.spot){end();return;}
  {const u=Math.sin(N.t*2.1),hx=N.x+N.fx*(.60+.10*u)+N.rx*N.side*.13-P.pos.x,hz=N.z+N.fz*(.60+.10*u)+N.rz*N.side*.13-P.pos.z;armDir.set(hx,(1.42+.05*u)*Math.max(.8,Math.min(1.1,N.size))-1.36,hz).normalize();armElbow.set(armDir.x*.6,-.75,armDir.z*.6).normalize();}
 if(N.at==null)return;const s=N.t-N.at;
  if(N.own&&!N.eats&&s>.35){N.eats=F.playHorseAction('graze')?s:null;if(N.eats==null&&s>3)N.own=null;}
  const from=N.eats||0,D=N.own?7.4:6;if(!N.own)e.graze=s<D?Math.min(1,s/.7):0;
  if((!N.own||N.eats)&&s>from+1.6&&s<from+D-1.7&&s>N.next){N.next=s+(N.R.horse==='drink'?.62:.48);if(N.R.horse==='drink'){air(520,240,.20,.05);air(1500,700,.10,.02,.08);}else{air(2300,1500,.14,.05);air(900,700,.12,.03,.12);}}
  if((N.own?N.eats&&s>N.eats+1&&!acting(e):s>=D)){const k=N.R.horse;end();G.ui.careAct(k==='drink'?'water':'hay');}
 }

 /* The camera goes to his other side while he drinks: his head in the water, her hand on his neck. It swings round him
    there and back, never through him. */
 let view=0,stage=null;const eye=V(),to=V(),q=V(),look=V();
 function camera(c){
  const on=!!now?.cam&&(now.kind==='feed'?now.at!=null:now.has&&now.s<8)&&!document.body.classList.contains('fpv');if(on)stage=now;view+=((on?1:0)-view)*(1-Math.exp(-(on?2.2:2.8)*Math.min(c?.dt||.016,.1)));if(!stage||view<.004){if(!on)stage=null;return false;}
  const s=stage,W=G.world,O=W.camOrbit,y=W.groundH(s.x,s.z),k=view*view*(3-2*view),v=s.cam,r=v.r*(O?Math.max(.65,Math.min(1.5,O.dist/6.2)):1),a=(O?O.yaw:0)*s.side+v.a,cam=G.camera;
  to.set(s.x+s.fx*v.ahead,y+v.y,s.z+s.fz*v.ahead);const X=-s.side*Math.cos(a),Z=Math.sin(a),ex=s.rx*X+s.fx*Z,ez=s.rz*X+s.fz*Z;
  q.copy(cam.position).sub(to);const a0=Math.atan2(q.x,q.z),r0=Math.hypot(q.x,q.z),y0=q.y;let da=Math.atan2(ex,ez)-a0;da=Math.atan2(Math.sin(da),Math.cos(da));const an=a0+da*k,rr=r0+(r-r0)*k+1.2*Math.sin(Math.PI*k)*Math.min(1,Math.abs(da)/2);
  cam.getWorldDirection(look).multiplyScalar(r0).add(cam.position);eye.set(to.x+Math.sin(an)*rr,to.y+y0+(v.up-y0)*k,to.z+Math.cos(an)*rr);try{W.followCamera.resolve(to,eye,eye);}catch(err){}
  cam.position.copy(eye);look.lerp(to,k);cam.lookAt(look);return true;
 }
 function end(){if(now?.kind==='feed'){const e=now.e,m=e?.rig?.heroMotion;if(e){e.graze=0;if(acting(e))m.cancelAction?.();m?.own?.dine?.(null);}F.free?.();if(F.sitting===now.spot)F.standUp(true);}now=null;}

 /* ---- the pets' beds ---- */
 const beds=new Map();                                                 // pet key -> the bed it lies in
 function petFor(o){const b=bay(o);let best=null;for(const c of G.pets.comps()){if(!c?.st||c.parts?.real?.state!=='ready'||c.st.perch||c.airborne||c.st.air!=='ground')continue;const inBed=beds.get(c.key),d=Math.hypot(c.pos.x-b.x,c.pos.z-b.z)+(inBed&&inBed!==o?20:0);if(d<34&&(!best||d<best.d))best={c,d};}return best?.c||null;}
 const petName=c=>{try{return G.pets.cfg(c.key).name;}catch(e){return 'Your pet';}},lies=o=>[...beds].find(([,b])=>b===o)?.[0];
 function bedDown(o,R){
  const k=lies(o);if(k){beds.delete(k);const c=G.pets.comps().find(c=>c.key===k);if(c)G.petModels.stop(c);return;}
  const c=petFor(o);if(!c)return G.toast('🐾 No pet is with you just now.');const b=bay(o),big=c.parts.real.inst.dims;
  if(big.w>.62||big.h>1.0)return G.toast('🐾 '+petName(c)+' is far too big for this bed!');
  const y=R.y+b.y-G.world.groundH(b.x,b.z),into={x:b.x,z:b.z,far:30,bed:true,into:true,up:y,...(R.door?{face:b.ry}:{})},d=R.door||0;beds.set(c.key,o);
  /* a house is entered by its door */
  const door=d?{x:b.x+Math.sin(b.ry)*d,z:b.z+Math.cos(b.ry)*d,far:30,bed:true,hold:true}:null;G.petModels.perform(c,'run',door||{...into,hold:true});pend.set(c.key,{c,o,into,door,out:b.ry,move:R.pet,t:0});
 }
 const pend=new Map();
 /* While one sits somewhere, the pets that are out come and sit down beside the feet. */
 const by=new Map();let sat=null;
 const free=c=>!!c?.st&&!c.st.act&&!c.st.perch&&!c.airborne&&c.st.air==='ground'&&c.parts?.real?.state==='ready';
 function company(dt){
  const s=F.sitting,seat=s&&!s.stand&&s.piece?s:null;
  if(seat!==sat||!seat){if(sat)for(const [c,q]of by)if(c.st?.act===q.act||c.st?.act?.by===sat)G.petModels.stop(c);by.clear();sat=seat;}
  if(!seat||!F.settled||F.seated<.98||now)return;const h=P.heading,fx=Math.sin(h),fz=Math.cos(h),rx=Math.cos(h),rz=-Math.sin(h);
  for(const c of G.pets.comps()){
   let q=by.get(c);if(!q){if(!free(c)||by.size>2||Math.hypot(c.pos.x-P.pos.x,c.pos.z-P.pos.z)>14)continue;const d=c.parts.real.inst.dims,mine=(c.pos.x-P.pos.x)*rx+(c.pos.z-P.pos.z)*rz<0?-1:1,side=[...by.values()].some(o=>o.side===mine)?-mine:mine;
    const w=.62+d.w*.6,go=by.size>1?1.5:.55+d.len*.15;q={side:by.size>1?0:side,x:P.pos.x+rx*side*(by.size>1?.5:w)+fx*go,z:P.pos.z+rz*side*(by.size>1?.5:w)+fz*go,t:0,sits:false};by.set(c,q);G.petModels.perform(c,'run',{x:q.x,z:q.z,far:16,hold:true,by:seat});q.act=c.st.act;continue;}
   q.t+=dt;if(q.sits||c.st.act!==q.act)continue;
   if(Math.hypot(c.pos.x-q.x,c.pos.z-q.z)<.26||q.t>4){q.sits=true;const kind=G.petModels.SPECIES[c.key]?.kind;G.petModels.perform(c,kind==='bird'?'nest':kind==='bunny'?'lie':'sit',{x:c.pos.x,z:c.pos.z,far:16,keep:true,by:seat,face:h-q.side*.3});q.act=c.st.act;}
  }
 }
 function petsTick(dt){
  for(const [k,p]of pend){p.t+=dt;const A=p.c.st?.act;if(!A||!A.bed||beds.get(k)!==p.o){pend.delete(k);if(!A)beds.delete(k);continue;}
   if(p.door){if(Math.hypot(p.c.pos.x-p.door.x,p.c.pos.z-p.door.z)<.35||p.t>6){p.door=null;p.t=0;G.petModels.perform(p.c,'run',{...p.into,hold:true});}continue;}
   if(Math.hypot(p.c.pos.x-p.into.x,p.c.pos.z-p.into.z)<.10||p.t>8){pend.delete(k);const m=G.petModels.SPECIES[k]?.kind==='bird'?'nest':p.move;G.petModels.perform(p.c,m,{...p.into,keep:true});air(700,380,.25,.03);}}
  for(const [k,o]of beds)if(!pend.has(k)){const c=G.pets.comps().find(c=>c.key===k);if(!c?.st?.act?.bed)beds.delete(k);}
 }

 /* ---- a cup from the cart ---- */
 const CUPS={cocoa:{word:'a hot cocoa',emoji:'☕',body:'#8e2f2d',inside:'#4a2a1a',done:'That warms you right through.'},lemonade:{word:'a lemonade',emoji:'🍋',body:'#e9e4d2',inside:'#e8cf5a',done:'Fresh and sour and sweet!'}};
 function buildCup(kind){
  if(cup?.kind===kind)return cup;cup?.g.removeFromParent();const C=CUPS[kind],g=new T.Group(),m=new T.MeshStandardMaterial({name:'Cup | '+kind,color:C.body,roughness:.34}),i=new T.MeshStandardMaterial({name:'Cup | drink',color:C.inside,roughness:.2});g.name='Cup in her hand';
  const wall=new T.Mesh(new T.LatheGeometry([[0,0],[.034,0],[.040,.008],[.041,.09],[.037,.09],[.036,.012],[0,.012]].map(p=>new T.Vector2(...p)),28),m),top=new T.Mesh(new T.CircleGeometry(.036,24),i),ear=new T.Mesh(new T.TorusGeometry(.024,.0055,8,18,Math.PI),m);
  top.rotation.x=-Math.PI/2;top.position.y=.078;ear.position.set(.040,.046,0);ear.rotation.z=-Math.PI/2;for(const x of [wall,top,ear]){x.castShadow=true;g.add(x);}
  if(kind==='cocoa'){const s=new T.Sprite(new T.SpriteMaterial({name:'Cup | steam',map:puff(),transparent:true,opacity:.0,depthWrite:false}));s.name='steam';s.scale.setScalar(.12);s.position.y=.16;g.add(s);}
  g.visible=false;G.scene.add(g);cup={kind,g};return cup;
 }
 let puffMap=null;const puff=()=>{if(puffMap)return puffMap;const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),r=x.createRadialGradient(32,32,2,32,32,31);r.addColorStop(0,'rgba(255,255,255,.75)');r.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=r;x.fillRect(0,0,64,64);puffMap=new T.CanvasTexture(c);puffMap.colorSpace=T.SRGBColorSpace;return puffMap;};
 const armDir=V(),armElbow=V(),hand=V(),side=V();
 function drink(o,R){
  if(!calm())return G.toast('☕ Not just now.');if(!F.on&&!F.dismount())return;const b=bay(o),c=Math.cos(b.ry),s=Math.sin(b.ry),x=b.x+R.front*s,z=b.z+R.front*c;
  const N={kind:'cup',o,t:0,what:R.cup,k:0,side:1,fx:-s,fz:-c,rx:-c,rz:s,x,z,cam:{ahead:.12,y:1.36,up:.14,r:1.55,a:-.16}},spot={stand:true,x,z,h:b.ry+Math.PI,floor:G.world.groundH(x,z),seat:.45,arm:()=>N.has?{dir:armDir,elbow:armElbow}:null};N.spot=spot;
  buildCup(R.cup);G.programWarmup?.soon?.(cup.g,4000,{files:true});if(F.sit(spot))now=N;
 }
 function cupTick(dt,t){
  const N=now;N.t+=dt;if(F.sitting!==N.spot){cup.g.visible=false;now=null;return;}if(!F.settled)return;N.s=(N.s||0)+dt;
  if(N.s>.5&&!N.has){N.has=true;air(1500,900,.35,.03);if(N.spot.h!==undefined)N.turned=true;}
  const h=P.heading,sip=[1.9,4.1,6.3].some(a=>N.s>a&&N.s<a+1.15);N.k+=((sip?1:0)-N.k)*Math.min(1,dt*5);if(sip&&!N.was)air(2400,3400,.32,.022);N.was=sip;
  const fx=Math.sin(h),fz=Math.cos(h),rx=-Math.cos(h),rz=Math.sin(h),k=N.k;                             // her front and her right
  armElbow.set(fx*(.22+.20*k)+rx*.16,-1,fz*(.22+.20*k)+rz*.16).normalize();armDir.set(fx*(.95-.55*k)-rx*(.28+.12*k),.18+.86*k,fz*(.95-.55*k)-rz*(.28+.12*k)).normalize();
  const M=F.rider;cup.g.visible=N.has&&!!M?.boneAt?.('hand_r',hand);if(cup.g.visible){side.copy(armDir);cup.g.position.copy(hand).addScaledVector(side,.085);cup.g.position.y-=.035;cup.g.position.x+=fx*.02;cup.g.position.z+=fz*.02;cup.g.rotation.set(0,h+1.9,0);cup.g.rotateOnWorldAxis(side.set(rx,0,rz),-.55*k);
   const st=cup.g.getObjectByName('steam');if(st){const u=(t*.45)%1;st.position.y=.10+u*.14;st.scale.setScalar(.07+u*.10);st.material.opacity=.34*Math.sin(Math.PI*u);}}
  if(N.s>8.2){cup.g.visible=false;now=null;F.standUp(true);G.toast(CUPS[N.what].emoji+' '+CUPS[N.what].done);}
 }

 const OPEN={clothes:{label:'👕 Change clothes (E)',go:()=>G.wardrobe?.openChar?.()},tack:{label:'🐎 Look at your tack (E)',go:()=>G.ui.openShop('tack')},feed:{label:()=>'🥕 Feed '+name()+' (E)',go:()=>G.ui.openCare()}};
 function thing(o){
  const R=RESTS[o.d.t],busy=()=>!!now&&now.o!==o||G.ranchUse?.wash?.busy;
  const base={kind:'rest',id:'rest-'+o.d.id,reach:R.horse?3.4:R.pet?1.9:2.3};
  if(R.sleep)return {...base,label:()=>busy()||now?'':F.sitting?'🪑 Get up (E)':wakeAt(G.time.dayT())<.5?'🛏️ Sleep till morning (E)':'🛏️ Rest till evening (E)',use:()=>now?0:F.sitting?F.standUp():sleep(o),tick:(dt,k)=>{if(F.sitting?.piece===o){k.x=P.pos.x;k.z=P.pos.z;}}};
  if(R.horse)return {...base,label:()=>busy()||F.sitting?'':now?'':R.horse==='drink'?'💧 Let '+name()+' drink (E)':'🌾 Give '+name()+' some hay (E)',use:()=>now?0:feed(o,R)};
  if(R.pet)return {...base,label:()=>{if(busy()||F.sitting)return '';const k=lies(o);if(k)return '🐾 Wake '+petName({key:k})+' (E)';const c=petFor(o);return c?'🐾 '+petName(c)+' may lie down here (E)':'';},use:()=>bedDown(o,R)};
  if(R.cup)return {...base,label:()=>busy()||now||F.sitting?'':CUPS[R.cup].emoji+' Have '+CUPS[R.cup].word+' (E)',use:()=>now?0:drink(o,R)};
  const S=OPEN[R.opens];return {...base,label:()=>busy()||F.sitting?'':typeof S.label==='function'?S.label():S.label,use:()=>S.go()};
 }
 return {thing,beds,camera,
  tick(dt,t){if(pend.size||beds.size)petsTick(dt);if(sat||F.sitting)company(dt);if(!now)return;if(now.kind==='sleep')sleepTick(dt);else if(now.kind==='feed')feedTick(dt);else if(now.kind==='cup')cupTick(dt,t);},
  gone(d){if(now?.o.d===d){if(now.kind==='cup')cup.g.visible=false;if(veil)veil.style.opacity=0;end();F.standUp(true);}for(const [k,o]of beds)if(o.d===d){beds.delete(k);pend.delete(k);const c=G.pets.comps().find(c=>c.key===k);if(c)G.petModels.stop(c);}},
  get busy(){return !!now;},get now(){return now;}};
}
