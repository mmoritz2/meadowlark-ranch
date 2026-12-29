/* The ribbon along the bottom of the picture: the signs come from the right and are taken when they lie in the ring. It beats
   with the music, so one can ride to it without any sound. A finger anywhere on the lower half is a press; for a bend the
   side of the screen counts. */
import {handOf,LONG} from './marks.mjs?v=1';
const CSS=`
#sdLane{position:fixed;left:50%;bottom:calc(20px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:9;width:min(780px,calc(100vw - 24px));height:132px;display:none;pointer-events:none}
#sdLane.on{display:block}#sdLane canvas{width:100%;height:100%;display:block}
#sdPad{position:fixed;left:0;right:0;bottom:0;top:34%;z-index:8;display:none;touch-action:none;-webkit-tap-highlight-color:transparent;-webkit-touch-callout:none;user-select:none;-webkit-user-select:none}#sdPad.on{display:block}
body.sd-ride.sd-ride.sd-ride.sd-ride.sd-ride.sd-ride :is(#seRidePace,#seJump,#jumpBtn,#stickZone,#stick,#seEmote,#toasts,#seGoal,#questTrack,#sgFocus,#seWay,#rushQuick,#flyBtn,#breathBtn,#hint,#ctx,#tameHud,#seWhistle,#seCare,#leadBtn,#lifeProgress,#seMount,#mini,#seNorth,#seHudRoot,#hud,#touch,#turnHint){display:none!important}
body.sd-ride #rdSign .rdTo{display:none}
body:is(.se-ov-open,.se-screen-open,.se-frame-open,.dialogue-open,.freecam,.posing) :is(#sdLane,#sdPad){display:none!important}
@media(max-height:500px){#sdLane{height:92px;bottom:calc(6px + env(safe-area-inset-bottom))}}
@media(max-width:600px) and (min-height:501px){body.sd-ride #rdSign{top:calc(14px + env(safe-area-inset-top))}body.sd-ride #rdNote{top:calc(104px + env(safe-area-inset-top))}#sdLane{height:124px;bottom:calc(34px + env(safe-area-inset-bottom))}}
`;
const SHOE='M-13-13C-20 2-15 17-6 21L-3 14C-9 9-11-1-7-11C-4-16 4-16 7-11C11-1 9 9 3 14L6 21C15 17 20 2 13-13C7-25-7-25-13-13Z',ARROW='M-12 9C-12-5-3-11 6-10L5-17 18-7 7 4 6-3C0-4-5 1-5 9Z',ROUND='M9.5-11.5A15 15 0 1 0 15 1L9 .5A9 9 0 1 1 5.6-7L1.5-3H17V-18Z',BOW='M-13-9L0 5 13-9V1L0 15-13 1Z',RISE='M-13 9L0-5 13 9V-1L0-15-13-1Z';
const INK={tap:['#f6c667','#5a3510'],hold:['#8fce9b','#143b25'],turn:['#9fd2ea','#123a52'],circle:['#c6b4ee','#33235f'],bow:['#f3a9a0','#5a1a16'],rise:['#ffb469','#5b2607']};
export const WORD={tap:['Tap','Tap'],hold:['Hold','Hold'],bow:['Hold','Hold'],rise:['Hold','Hold'],turn:['Left','Right'],circle:['Hold left','Hold right']};
export const PRAISE={step:'In step!',good:'Lovely',near:'Nearly',miss:'',side:'The other way',early:'Hold on longer'};
export function createLane({onPress,onRelease,next}){
 const d=document,css=d.createElement('style');css.textContent=CSS;d.head.appendChild(css);const box=d.createElement('div');box.id='sdLane';box.setAttribute('aria-hidden','true');const cv=d.createElement('canvas');box.appendChild(cv);const pad=d.createElement('div');pad.id='sdPad';d.body.append(pad,box);
 const x=cv.getContext('2d'),P=Object.fromEntries(Object.entries({SHOE,ARROW,ROUND,BOW,RISE}).map(([k,v])=>[k,new Path2D(v)])),down=new Map(),pops=[];let on=false,W=0,H=0,R=1,word=null,wordT=0,glow=0;
 const touch=()=>d.body.classList.contains('touch');
 /* ---- pressing ---- */
 const press=(hand,id)=>{down.set(id,hand);onPress(hand);},lift=id=>{if(!down.has(id))return;down.delete(id);if(!down.size)onRelease();};
 pad.addEventListener('pointerdown',e=>{if(!on)return;e.preventDefault();e.stopPropagation();try{pad.setPointerCapture(e.pointerId);}catch(x){}const c=next();press(c&&handOf(c)!=='go'?(e.clientX<innerWidth/2?'left':'right'):'go','p'+e.pointerId);});
 for(const n of ['pointerup','pointercancel','lostpointercapture'])pad.addEventListener(n,e=>lift('p'+e.pointerId));pad.addEventListener('contextmenu',e=>e.preventDefault());
 const KEY={Space:'go',Enter:'go',ArrowDown:'go',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right'};
 const shut=()=>/se-(ov|screen|frame)-open|dialogue-open/.test(d.body.className);
 addEventListener('keydown',e=>{if(!on||shut()||e.ctrlKey||e.metaKey||e.altKey||!KEY[e.code])return;e.preventDefault();e.stopImmediatePropagation();if(!e.repeat&&!down.has(e.code))press(KEY[e.code],e.code);},true);
 addEventListener('keyup',e=>{if(on&&down.has(e.code)){e.preventDefault();e.stopImmediatePropagation();}lift(e.code);},true);addEventListener('blur',()=>{for(const k of [...down.keys()])lift(k);});
 function size(){const r=box.getBoundingClientRect(),q=Math.min(2,devicePixelRatio||1);if(r.width!==W||r.height!==H||q!==R){W=r.width;H=r.height;R=q;cv.width=Math.round(W*R);cv.height=Math.round(H*R);}}
 const pill=(a,b,y,h)=>{x.beginPath();x.moveTo(a,y-h);x.lineTo(b,y-h);x.arc(b,y,h,-Math.PI/2,Math.PI/2);x.lineTo(a,y+h);x.arc(a,y,h,Math.PI/2,-Math.PI/2);x.closePath();};
 function badge(c,cx,cy,s,a){const [bg,ink]=INK[c.kind];x.save();x.translate(cx,cy);x.scale(s,s);x.globalAlpha*=a;x.shadowColor='rgba(0,0,0,.4)';x.shadowBlur=8*R;x.shadowOffsetY=2*R;x.fillStyle=bg;x.beginPath();x.arc(0,0,25,0,7);x.fill();x.shadowColor='transparent';x.lineWidth=2.5;x.strokeStyle='rgba(255,252,240,.9)';x.stroke();x.fillStyle=ink;x.scale(.82,.82);if(c.kind==='turn'||c.kind==='circle'){if(c.side>0)x.scale(-1,1);x.fill(c.kind==='turn'?P.ARROW:P.ROUND);}else x.fill(c.kind==='bow'?P.BOW:c.kind==='rise'?P.RISE:P.SHOE,'evenodd');x.restore();}
 return {
  get on(){return on;},get down(){return down.size>0;},word:()=>word,
  show(v){on=!!v;box.classList.toggle('on',on);pad.classList.toggle('on',on);d.body.classList.toggle('sd-ride',on);if(!on){down.clear();pops.length=0;word=null;}},
  /** what the judge of the signs has said */
  heard(e){if(!e)return;if(e.type==='mark'){word=e.early?PRAISE.early:PRAISE[e.word];wordT=.85;if(e.mark>=.4){pops.push({t:0,c:e.cue,m:e.mark});glow=1;}}else if(e.type==='hold'){word=PRAISE[e.word];wordT=.6;pops.push({t:0,c:e.cue,m:e.mark});}else if(e.type==='side'){word=PRAISE.side;wordT=.8;}},
  /** t: seconds of the music; beats: seconds of the beats near now; list: signs; state(c): 'open', 'held', 'hit' or 'gone' */
  draw(t,dt,{list,beats,state,holding,run}){
   if(!on)return;size();if(!(W>20))return;const s=Math.min(1,H/124),aim=W*(W<500?.2:.17),y=H*.60,px=Math.max(105,W*.235),ahead=(W-aim)/px+.4;x.setTransform(R,0,0,R,0,0);x.clearRect(0,0,W,H);wordT-=dt;glow=Math.max(0,glow-dt*2.4);
   const h=30*s;x.save();pill(h+2,W-h-2,y,h+4*s);x.fillStyle='rgba(28,40,33,.80)';x.fill();x.lineWidth=1.5;x.strokeStyle='rgba(244,232,196,.38)';x.stroke();x.clip();
   for(const b of beats){const q=aim+(b.t-t)*px;if(q<4||q>W)continue;x.fillStyle=b.first?'rgba(255,236,190,.42)':'rgba(255,236,190,.17)';x.fillRect(q-1,y-(b.first?h*.72:h*.38),2,b.first?h*1.44:h*.76);}
   for(let i=list.length-1;i>=0;i--){const c=list[i],q=aim+(c.t-t)*px,e=aim+(c.end-t)*px;if(e<-40||c.t-t>ahead)continue;const st=state(c);if(LONG.has(c.kind)&&(st==='open'||st==='held')){const a=st==='held'?aim:q;if(e>a+4){pill(Math.max(a,h*.4),e,y,13*s);x.globalAlpha=st==='held'?1:.62;x.fillStyle=INK[c.kind][0];x.fill();x.globalAlpha=1;}}
    if(st==='open')badge(c,q,y,s,1);else if(st==='held')badge(c,aim,y,s*(1.12+.05*Math.sin(t*14)),1);else if(st==='gone')badge(c,q,y,s*.8,.28);}
   x.restore();
   /* the ring one rides for; it breathes with the beat */
   let pulse=0;for(const b of beats){const a=t-b.t;if(a>=0&&a<.24)pulse=Math.max(pulse,(1-a/.24)*(b.first?1:.55));}
   x.lineWidth=(4+2*pulse)*s;x.strokeStyle=holding?'#fff3c4':'#ffe2a0';x.shadowColor='rgba(255,206,110,.9)';x.shadowBlur=(4+16*Math.max(pulse*.7,glow))*R;x.beginPath();x.arc(aim,y,(31+3.5*pulse)*s,0,7);x.stroke();x.shadowBlur=0;
   for(const p of pops){p.t+=dt;const k=p.t/.45;if(k<1){x.globalAlpha=(1-k)*.9;x.lineWidth=5*(1-k)*s+.5;x.strokeStyle=INK[p.c.kind][0];x.beginPath();x.arc(aim,y,(32+30*k)*s,0,7);x.stroke();if(p.m>=.99)for(let i=0;i<9;i++){const a=i*.698+p.c.t;x.fillStyle='#ffe9b0';x.beginPath();x.arc(aim+Math.cos(a)*(30+42*k)*s,y+Math.sin(a)*(30+42*k)*s,3.2*(1-k)*s,0,7);x.fill();}x.globalAlpha=1;}}
   for(let i=pops.length-1;i>=0;i--)if(pops[i].t>.45)pops.splice(i,1);
   /* words: how the last one was, and what the next one wants */
   x.textAlign='center';x.textBaseline='alphabetic';const say=(w,cx,cy,f,a,c='#fffaf0')=>{x.globalAlpha=a;x.font='900 '+f+'px Nunito,system-ui,sans-serif';x.lineJoin='round';x.lineWidth=5;x.strokeStyle='rgba(24,34,26,.72)';x.strokeText(w,cx,cy);x.fillStyle=c;x.fillText(w,cx,cy);x.globalAlpha=1;};
   const top=y-h-13*s;if(word&&wordT>0)say(word,Math.max(aim,58),top,21*s+2,Math.min(1,wordT*4));
   const n=list.find(c=>state(c)==='open'&&c.t>t-.12);if(n&&n.t-t<ahead){const q=aim+(n.t-t)*px,w=WORD[n.kind][n.side<0?1:0];if(q>aim+W*(wordT>0?.16:.04))say(w,Math.min(W-52,q),top,17*s+1,.95,INK[n.kind][0]);}
   if(run>=6)say(run+' in step',W-62,H-3,14*s+1,.9,'#ffe2a0');
  }
 };
}
