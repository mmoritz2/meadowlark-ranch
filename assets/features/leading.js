/* Feature package 'leading': on foot she takes her horse by the reins (R, or the button beside him) and he walks with her:
   as fast as she does, round every bend, back when she goes back. When they stand on grass for a while he takes a bite.
   ../lead-walk.mjs knows where he goes, ../lead-reins.mjs draws the reins; walking itself is on-foot.js. */
import {createFollow,LEAD} from '../lead-walk.mjs?v=1';
import {createLeadReins} from '../lead-reins.mjs?v=1';
export const id='leading';
const NEAR=2.7,WALKED=70,AGAIN=300;                 // metres from him; metres together until it counts; seconds until it counts again
export function install(G){
 const T=G.THREE,F=G.onFoot,P=G.horse?.player,W=G.world;if(!T||!F?.leash||!P||!G.hands?.hands)return;
 const horse=()=>G.horse.ridden?.(),name=()=>horse()?.name||'your horse',V=()=>new T.Vector3(),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),ez=k=>k*k*(3-2*k);
 const follow=createFollow(),up=new T.Vector3(0,1,0),ahead=V(),right=V(),p=V(),n=V(),f=V(),q=V(),s1=V(),fist={l:V(),r:V()},was={x:0,z:0},pole=V();
 let L=null,L0=1,reins=null,leaving=null,btn=null,shown='',offerT=0,told=false;const paidAt={};
 /** how big he is, by the height of the root of his neck (as in hands-on.mjs) */
 const size=e=>{const b=e.rig?.neckRoot||(e.rig&&(e.rig.neckRoot=e.rig.bones?.find?.(b=>/neck_01/.test(b.name))));return b?clamp((b.getWorldPosition(s1).y-W.groundH(e.x,e.z))/1.19,.6,1.35):e.sc||1;};
 const ready=()=>{const e=F.parked;return !!(F.on&&e&&e.rig&&!F.sitting&&!F.leading&&!F.calling&&!F.airborne&&['ground','wade'].includes(F.mode)&&!G.hands.now&&G.hands.can()&&!G.mastery?.isWild?.());};
 const beside=()=>{const e=F.parked;return ready()&&Math.hypot(P.pos.x-e.x,P.pos.z-e.z)<NEAR;};
 function start(){
  if(L)return true;if(G.hands.now){G.hands.end();}if(!beside())return false;const e=F.parked;e.rig.heroMotion?.cancelAction?.();
  const st=follow.begin(e,{x:P.pos.x,z:P.pos.z,heading:P.heading},L0=size(e));
  L={e,rig:e.rig,eye:0,glance:1.2,k:0,t:0,still:0,meal:4+Math.random()*5,side:st.side,own:follow.state};was.x=P.pos.x;was.z=P.pos.z;
  F.leash({step(h,dt){dt=Math.max(dt,1e-3);const vx=(P.pos.x-was.x)/dt,vz=(P.pos.z-was.z)/dt;was.x=P.pos.x;was.z=P.pos.z;const quick=Math.hypot(vx,vz)>9;
    const r=follow.step(dt,h,{x:P.pos.x,z:P.pos.z,heading:P.heading,vx:quick?0:vx,vz:quick?0:vz});r.free=L?.free;if(L&&L.side!==follow.state.side){L.side=follow.state.side;L.rel=null;L.k=Math.min(L.k,.35);}return r;},
   pace:(want,now)=>follow.pace(want,now),
   get side(){return L?L.side:st.side;},
   /** now and then she looks at him (how far her head turns to her left, radians) */
   look:()=>L?-L.side*L.eye:0,
   held(dt,pushed){if(L)L.free=follow.held(dt,pushed,Math.hypot(P.pos.x-L.e.x,P.pos.z-L.e.z));}});
  reins||=createLeadReins(T,G.scene);reins.colour(e.rig);e.rig.reinsHeld=true;
  try{G.beep?.(300,210,.09,'triangle',.05);}catch(err){}
  if(!told){told=true;G.toast('You lead '+name()+'. '+(document.body.classList.contains('touch')?'Steer with the stick, push it all the way to trot.':'Walk, hold Shift to trot, R lets go.'));}
  sync();return true;}
 function stop(){if(!L)return false;const l=L;L=null;F.leash(null);if(l.rig)l.rig.reinsHeld=false;reins?.show(false);const R=F.rider,H=R&&G.hands.hands();if(H&&l.k>0){H.letGo();leaving=H;}if(l.e.rig)l.e.rig.nativeReverse=false;const o=l.rig?.heroMotion?.own?.felt;if(o&&!G.hands.now){for(const k in o)o[k]=k==='on'?false:0;}l.e.grazeT=3;sync();return true;}
 const toggle=()=>L?stop():start();
 /* ---- her hands ---- */
 function hands(dt){
  const R=F.rider,H=G.hands.hands();if(!R||!H)return;H.settle(dt,R.g);H.fresh();L.k=clamp(L.k+dt*3.2,0,1);const K=ez(L.k),e=L.e;
  e.parts.group.updateMatrixWorld(true);const ring=reins.ringsOf(L.rig,L.side);
  const h=P.heading;ahead.set(Math.sin(h),0,Math.cos(h));right.set(-Math.cos(h),0,Math.sin(h));
  const s=L.side,a=s>0?'r':'l',b=s>0?'l':'r';                     // s: he is on her right (1) or on her left
  if(!ring){reins.show(false);H.done();return;}
  // the hand next to him: before her shoulder, a good hand below the ring, thumb up
  H.at('upperarm_'+a,s1);q.copy(s1).addScaledVector(ahead,.27).addScaledVector(right,.10*s).addScaledVector(up,-.26);
  const low=clamp(ring[0].y-.30,s1.y-.46,s1.y-.12);q.y+=(low-q.y)*.65;p.copy(ring[0]).sub(q);const d=p.length(),pull=clamp((d-.50)/.6,0,.34);q.addScaledVector(p,pull);
  // held in her own frame, so that nothing trails behind when she walks
  const hold=(k,to,quick)=>{const o=(L.rel??={})[k]??={x:0,y:0,z:0,n:0},dx=to.x-P.pos.x,dz=to.z-P.pos.z,x=dx*right.x+dz*right.z,z=dx*ahead.x+dz*ahead.z;const g=o.n?1-Math.exp(-dt*quick):1;o.n=1;o.x+=(x-o.x)*g;o.z+=(z-o.z)*g;o.y+=(to.y-o.y)*g;to.set(P.pos.x+right.x*o.x+ahead.x*o.z,o.y,P.pos.z+right.z*o.x+ahead.z*o.z);};
  hold(a,q,12);n.copy(right).multiplyScalar(s).addScaledVector(up,.12).addScaledVector(ahead,-.25).normalize();f.copy(ahead).addScaledVector(up,.22).addScaledVector(right,.25*s);
  pole.copy(up).multiplyScalar(-1).addScaledVector(right,.35*s).addScaledVector(ahead,-.25);H.reach(a,{p:q,n,f,k:K,curl:1.25,grip:1,spread:.02,soft:.03,pole});
  // the other one lower before her hip, with the rest of the reins
  H.at('upperarm_'+b,s1);q.copy(s1).addScaledVector(ahead,.23).addScaledVector(right,.045*s).addScaledVector(up,-.40);hold(b,q,12);
  n.copy(right).multiplyScalar(-s).addScaledVector(up,.30).addScaledVector(ahead,-.2).normalize();f.copy(ahead).addScaledVector(up,.05).addScaledVector(right,.35*s);
  pole.copy(up).multiplyScalar(-1).addScaledVector(right,-.35*s).addScaledVector(ahead,-.35);H.reach(b,{p:q,n,f,k:K,curl:1.25,grip:1,spread:.02,soft:.03,pole});
  H.done();R.settleHair?.();
  for(const k of ['l','r']){const m=H.made[k],B=H.bones['hand_'+k];fist[k].copy(m.f).multiplyScalar(m.long*.86).addScaledVector(m.palm,.020/B.getWorldScale(s1).x);B.localToWorld(fist[k]);}
  reins.show(true);reins.update(dt,fist[a],fist[b],ahead,right,s);
 }
 /* ---- he, while they stand ---- */
 function mind(dt){L.glance-=dt;if(L.glance<-1.7)L.glance=3.5+Math.random()*5;L.eye+=((L.glance<0?.62:.06)-L.eye)*(1-Math.exp(-dt*4));const e=L.e,o=L.rig.heroMotion?.own?.felt,sp=Math.abs(P.speed||0),act=!!L.rig.heroMotion?.action;
  if(sp>.15){L.still=0;if(act)L.rig.heroMotion.cancelAction?.();}else L.still+=dt;
  if(L.still>L.meal&&!act&&!follow.state.going){L.still=0;L.meal=9+Math.random()*9;const g=G.world.groundH(e.x,e.z);if(F.mode==='ground'&&(!W.pathAt||!W.pathAt(e.x,e.z))&&Number.isFinite(g))F.playHorseAction?.('graze');}
  // he listens to her: an ear and a little of his face towards her, his nose out when the reins ask him to come
  if(o&&!act){const ask=clamp((follow.state.z-LEAD.ahead*follow.state.size)/.5,-.4,1),w=1-Math.exp(-dt*3.5),to={yaw:L.side*(5+3*Math.min(1,L.still)),nod:-9*Math.max(0,ask),down:3+5*Math.max(0,ask),ears:8,tip:0,lids:0,lip:0};o.on=true;for(const k in to)o[k]+=(to[k]-o[k])*w;}else if(o)for(const k of ['yaw','nod','down','ears'])o[k]*=Math.exp(-dt*5);
 }
 function pay(){const h=horse(),now=performance.now()/1000;if(!h||follow.state.gone<WALKED||paidAt[h.id]&&now-paidAt[h.id]<AGAIN)return;paidAt[h.id]=now;follow.state.gone=0;let g=0;
  G.save.sync(d=>{const r=d.horses?.find(x=>x.id===h.id);if(!r)return;const b=r.bond||0;G.horse.addBond(d,r,3,'pet');g=r.bond-b;});
  const e=L.e;G.horse.burst?.(e.x+Math.sin(e.heading),W.groundH(e.x,e.z)+2*L0,e.z+Math.cos(e.heading),'heart');G.toast('💗 '+name()+' likes walking with you'+(g>0?' · +'+Math.round(g*10)/10+' bond':''));G.quest?.dailyEvt?.('pet',1);G.horse.flushBondToasts?.();}
 G.on('tick',(a,b)=>{const dt=Math.min(typeof a==='number'&&a<1?a:.016,.1);
  if(leaving){const R=F.rider||P.rider;if(!R?.g||!leaving.settle(dt,R.g))leaving=null;}
  if(L){L.t+=dt;if(!F.on||F.parked!==L.e||L.e.rig!==L.rig||F.sitting||F.leading||F.calling||F.airborne&&P.speed||!['ground','wade'].includes(F.mode)||G.hands.now||Math.hypot(P.pos.x-L.e.x,P.pos.z-L.e.z)>5.5)stop();else{mind(dt);hands(dt);pay();}}
  if((offerT-=dt)<0){offerT=.2;sync();}});
 /* ---- the button ---- */
 const CSS='#leadBtn{all:unset;box-sizing:border-box;cursor:pointer;position:fixed;left:50%;bottom:calc(26px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:7;display:none;align-items:center;gap:8px;min-height:44px;padding:0 17px;border-radius:23px;background:rgba(20,20,30,.66);border:1.5px solid rgba(255,255,255,.55);color:#fff;font:800 15px/1 Nunito,system-ui,sans-serif;touch-action:manipulation;-webkit-tap-highlight-color:transparent;white-space:nowrap}#leadBtn.on{display:flex}#leadBtn svg{width:22px;height:22px;flex:none}#leadBtn em{font:800 12px/20px Nunito,system-ui,sans-serif;min-width:20px;text-align:center;border-radius:6px;background:rgba(255,255,255,.2)}body.touch #leadBtn em{display:none}#leadBtn:focus-visible{outline:3px solid #ffe9a8;outline-offset:2px}body.hands-on #leadBtn,body.sitting #leadBtn,body.se-ov-open #leadBtn,body.se-screen-open #leadBtn,body.freecam #leadBtn,body.posing #leadBtn,body.pet-view #leadBtn,body.summoning #leadBtn{display:none!important}@media (max-width:760px) and (orientation:portrait){#leadBtn{bottom:calc(40px + env(safe-area-inset-bottom))}}';
 const ICON='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="17.5" cy="6" r="2.6"/><path d="M15.4 7.600C11 9.500 13.500 14 9 14.500S3.500 18 6 20c2 1.500 4.500-.5 3.500-3"/></svg>';
 function sync(){const on=L||beside()&&Math.abs(P.speed||0)<3,say=!on?'':L?'Let go':'Lead '+name();if(say===shown)return;shown=say;if(!on){btn?.classList.remove('on');return;}
  if(!btn){const st=document.createElement('style');st.id='leadCss';st.textContent=CSS;document.head.appendChild(st);btn=document.createElement('button');btn.id='leadBtn';btn.type='button';btn.addEventListener('click',e=>{e.stopPropagation();e.preventDefault();btn.blur();toggle();});document.body.appendChild(btn);}
  btn.innerHTML=ICON+'<span></span><em>R</em>';btn.querySelector('span').textContent=say;btn.setAttribute('aria-pressed',String(!!L));btn.classList.add('on');}
 G.on('escape',()=>L?stop():undefined);
 G.leading={start,stop,toggle,get on(){return !!L;},get state(){return L&&{...L,...follow.state};}};
}
