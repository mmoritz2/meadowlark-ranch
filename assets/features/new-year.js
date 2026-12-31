/* Feature package 'new-year': on 31 December and 1 January the Almanac-Keeper sends quiet fire into every night of the valley, at the real midnight the
   last ten seconds are counted in the sky, and "My year" looks back on what somebody did here, with room for one wish. On all other days this small file
   only keeps the page and the wish. What is shown and when: assets/new-year/plan.mjs. Drawing: assets/new-year/fire.js. ?feast=newyear shows it on any day. */
import * as Y from '../new-year/plan.mjs?v=1';
import {createPage} from '../new-year/page.js?v=1';
export const id='new-year';
export function install(G){
 const S=G.save,W=G.world,P=G.horse?.player,T=G.THREE,search=typeof location==='undefined'?'':location.search;if(!P||!W||!T||!G.scene)return;
 const small=/[?&]small\b/.test(search)||!!G.phone||typeof matchMedia==='function'&&matchMedia('(pointer:coarse)').matches,runs=()=>Y.runs(search,new Date()),kept=()=>Y.clean(S.fresh()?.newYear);
 const wide=()=>innerWidth/Math.max(1,innerHeight),busy=()=>!!(G.input?.blocked?.()||document.body.classList.contains('se-screen-open')||G.dialogue?.active||G.wreathRoad?.feast?.ride?.on||G.valleyTales?.busy||G.rideDays?.state||G.showDay?.state||G.course?.get?.()||G.photoPause||G.riderCreator?.on);
 const calmEyes=()=>!!(S.fresh()?.a11y?.motion)||!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 let gentle=false,fire=null,sounds=null,making=null,show=null,done=false,on=false,slow=0,told=false,mid=null,fake=null,hemi=null,nights=0,ready=false,grown=true;
 const tint=new T.Color(),f=new T.Vector3(),eye=new T.Vector3(),aim=new T.Vector3(),q0=new T.Quaternion(),q1=new T.Quaternion(),M=new T.Matrix4(),UP=new T.Vector3(0,1,0),from=new T.Vector3();
 const load=()=>making||=Promise.all([import('../new-year/fire.js?v=1'),import('../new-year/sounds.mjs?v=1')]).then(async([m,s])=>{sounds=s.createSounds(G);const x=m.createFire({T,G,scene:G.scene,small});const a=x.pool[0].p,b=x.figures[0].p;
  line();try{a.visible=b.visible=true;x.root.visible=false;await G.programWarmup?.soon?.(x.root,8000);}catch(e){}a.visible=b.visible=false;x.root.visible=true;fire=x;hemi=G.scene.children.find(o=>o.isHemisphereLight)||null;return x;}).catch(e=>{console.error('new year',e);making=null;return null;});

 /* ---- where it goes up: in front of whoever watches, where no hill stands before it ---- */
 let place=null;const FAR=155;
 const DIRS=24,V0=new T.Vector3(),V1=new T.Vector3(),BACK=()=>wide()<.8?8.4:7;
 /** trees and rocks round about: how far away, how high */
 const tall=c=>c.plant||c.decor&&!c.height||c.r>7?0:c.height||(c.r<1.3?6.5:3.2);
 const tilt=()=>wide()<.8?.3:1.15;let over=false;
 /** how far behind somebody the eye can sit when the fire is at (sx,sz): not in a wall, not in leaves. A fence close behind is looked over from above (over) */
 function room(x,z,sx,sz){const want=BACK(),l=Math.hypot(want,tilt()),bx=(-sx*want-sz*tilt())/l,bz=(-sz*want+sx*tilt())/l;let d=want,fence=99;for(const w of W.walls||[]){const ax=w.x1-x,az=w.z1-z,cx=w.x2-w.x1,cz=w.z2-w.z1,n=bx*cz-bz*cx;if(Math.abs(n)<1e-6)continue;const u=(ax*cz-az*cx)/n,v=(ax*bz-az*bx)/n;if(u>0&&u<fence&&v>-.02&&v<1.02)fence=u;}
  for(const c of W.colliders){const h=tall(c);if(!h)continue;const dx=c.x-x,dz=c.z-z,u=dx*bx+dz*bz,off=Math.abs(dx*bz-dz*bx);if(Math.hypot(dx,dz)>c.r&&u>0&&u<d+c.r+1.8&&off<c.r+1.2)d=Math.min(d,u-c.r-1.8);}
  V0.set(x,W.groundH(x,z)+1.6,z);V1.set(x+bx*want,0,z+bz*want);V1.y=W.groundH(V1.x,V1.z)+1.2;try{d=Math.min(d,want*(W.solidWorld.cameraLimit(V0,V1,.25)??1));}catch(e){}
  over=false;if(fence-.8<d){if(fence-.8>=4.6)d=fence-.8;else if(d>=4.6){over=true;d=Math.max(d,Math.min(want,fence+1.2));}}return d;}
 const card=()=>!!document.getElementById('wrCard')?.classList.contains('on');
 function choose(){const x=P.pos.x,z=P.pos.z,y=W.groundH(x,z)+1.7,side0=tilt();G.camera.getWorldDirection(f);const a0=Math.atan2(f.x,f.z),near=W.colliders.filter(c=>tall(c)>2.4&&Math.abs(c.x-x)<48&&Math.abs(c.z-z)<48);let best=null;
  for(let i=0;i<DIRS;i++){const turn=Math.ceil(i/2)*.262,a=a0+(i%2?-1:1)*turn,sx=Math.sin(a),sz=Math.cos(a);let up=0;for(let d=18;d<=FAR+25;d+=9)up=Math.max(up,(W.terrainH(x+sx*d,z+sz*d)-y)/d);
   const back=room(x,z,sx,sz),low=over,b=Math.max(4.5,Math.min(BACK(),back)),ex=x-sx*b-sz*side0*b/BACK(),ez=z-sz*b+sx*side0*b/BACK();   // the place of the eye
   let hide=0;for(const c of near){const dx=c.x-ex,dz=c.z-ez,d=dx*sx+dz*sz;if(d<2)continue;const off=Math.abs(dx*sz-dz*sx),h=(W.terrainH(c.x,c.z)+tall(c)*1.45-y)/d,side=4.5+(c.r>1.3?c.r:0)+d*.62;if(h>.17&&off<side)hide+=Math.min(1,(h-.17)*3.2)*(1-off/side);}
   V0.set(ex,W.groundH(ex,ez)+1.5,ez);let house=0;for(const [b,k] of [[0,1],[.22,.6],[-.22,.6],[.46,.45],[-.46,.45]]){V1.set(ex+Math.sin(a+b)*62,y+25,ez+Math.cos(a+b)*62);try{house+=k*(1-(W.solidWorld.cameraLimit(V0,V1,.3)??1));}catch(e){}}
   const cost=turn*.30+Math.max(0,up-.07)*9+Math.min(3.2,hide*1.7)+house*1.6+(back<4.6?2.8:0)+(low?.55:0);if(!best||cost<best.cost)best={cost,sx,sz};}
  place={x:x+best.sx*FAR,z:z+best.sz*FAR,y,sx:best.sx,sz:best.sz,rx:-best.sz,rz:best.sx,cost:best.cost};}
 function send(item,soon,size=1,hang=0){if(!fire)return;const d=place?Math.hypot(place.x-P.pos.x,place.z-P.pos.z):0;if(!place||d<85||d>250)choose();const half=Math.tan(G.camera.fov*Math.PI/360)*wide()*FAR,fig=item.kind==='shape',slim=fig?Math.min(1,1.6*half/(Y.broad(item.what)*72*item.size*size)):Math.min(1,half/92),w=Math.max(12,Math.min(80,half-40*slim)),deep=((item.t*7.3)%1)*24,x=place.x+place.rx*item.x*w+place.sx*deep,z=place.z+place.rz*item.x*w+place.sz*deep,y=place.y+34+item.y*46;
  const gx=x+place.rx*7*(item.x<0?1:-1),gz=z+place.rz*7*(item.x<0?1:-1);fire.send(item,{x,y,z,fx:gx,fy:Math.min(place.y,W.terrainH(gx,gz)),fz:gz,rx:place.rx,rz:place.rz},soon,size*slim,hang);if(soon>1)sounds?.rise();}
 function begin(great=false){done=true;const y=Y.yearOf(new Date());place=null;show={t:0,i:0,list:Y.show(++nights+(P.pos.x|0),y,great),great};watch.off=0;clear();gentle=calmEyes();if(fire)fire.calm=gentle;if(!told&&!great){told=true;G.toast?.('Wick’s quiet fire goes up! Stand still for a moment and look at the sky.');}}
 /** rain and mist make room for the fire */
 const clear=()=>{const w=G.weather;if(w?.now&&((w.now.rain||0)>.04||(w.now.mist||0)>.3||(w.now.grey||0)>.4))w.hold('clear',Y.LENGTH+20);};
 const clock=()=>fake?fake.left:Y.toMidnight(new Date()),away=()=>!!(G.oldMine?.alone||G.photoPause||document.getElementById('load'));

 /* ---- the real midnight ---- */
 const line=()=>{let e=document.getElementById('nyLine');if(!e){const look=document.createElement('style');look.textContent='#nyLine{position:fixed;left:50%;top:calc(env(safe-area-inset-top) + 74px);transform:translateX(-50%);z-index:9;width:max-content;max-width:min(560px,calc(100vw - 32px));box-sizing:border-box;padding:10px 20px;border-radius:16px;background:rgba(16,22,44,.78);color:#fff3d4;font:700 19px/1.3 Georgia,"Iowan Old Style",serif;text-align:center;opacity:0;transition:opacity .7s;pointer-events:none}#nyLine.on{opacity:1}#nyLine.big{font-size:32px;padding:14px 30px}@media(max-width:700px){#nyLine{top:calc(env(safe-area-inset-top) + 190px)}#nyLine.big{font-size:25px}}@media(max-height:500px){#nyLine{top:calc(env(safe-area-inset-top) + 60px);font-size:17px}}body.ny-sky:not(.se-screen-open) :is(#seHudRoot,#seNavPlate,#seGoal,#seWay,#seRidePace,#touch,#stickZone,#seJump,#jumpBtn,#seNorth,#ctx,#questTrack,#sgFocus,#tameHud,#seQuickToggle,#seQuickPanel,#hud,#hint,#dock,#mini,#mkMiniPlate,#chatFeed,#statusCard,#stamWrap,#seMount,#seWhistle,#seEmote,#rushQuick,#storyMode,#lifeProgress,#leadBtn,#flyBtn,#rrChip,#rrBadge,#turnHint,#tsLine,#ftWay){opacity:0!important;transition:opacity .8s}html body.ny-sky.ny-sky.ny-sky:not(.se-screen-open) #toasts{opacity:0!important}';document.head.append(look);e=document.createElement('div');e.id='nyLine';e.setAttribute('role','status');document.body.append(e);}return e;};
 const say=(text,big=false)=>{const e=line();if(!text){e.classList.remove('on');return;}if(e.textContent!==text)e.textContent=text;e.classList.toggle('big',big);e.classList.add('on');};
 function midnight(dt){if(fake)fake.left-=dt;const left=clock();
  if(!mid){if(left===null||left>62||left<-1||away()||busy()&&left<20)return;load();clear();gentle=calmEyes();mid={said:11,over:0};show=null;}
  if(mid.over){mid.over-=dt;if(mid.over<=0){say('');mid=null;fake=null;}else if(mid.over<62)say('');return;}
  const day=G.time.dayT();if(!Y.dark(day)||day>.96||day<.10)G.time.setDay(!Y.dark(day)?Math.min(Y.EVENING,day+dt*Math.max(.02,(Y.EVENING-day)/Math.max(1.5,Math.min(9,(left||0)-14)))):Y.EVENING);   // the evening comes quickly
  if(left>10.6){say('The new year comes in '+Math.ceil(left)+' seconds');return;}
  const n=Math.ceil(left);if(n<mid.said&&n>=1){if(mid.said===11){fire?.clear();place=null;}mid.said=n;say('');send({kind:'shape',what:String(n),x:0,y:.55,size:.95,colour:n%2?0:2,t:0},.02,1,1.05);sounds?.count(n);}
  if(left<=0){const y=fake?Y.yearOf(new Date()):new Date().getFullYear();mid.over=70;sounds?.count(0);sounds?.bells();begin(true);show.t=1.4;say('Happy New Year '+y+'!',true);G.run('newYear',{midnight:true,year:y});}}

 /* ---- standing still: the horse below, the sky above ---- */
 const watch={k:0,still:0,off:0,back:7,want:7,up:0,over:false};
 function calm(dt){const s=(show&&show.t<Y.LENGTH||mid&&!mid.over&&clock()<12)&&!!place&&!busy()&&!away()&&!P.flying&&!G.onFoot?.sitting,orb=W.camOrbit?.dragging;if(orb||Math.abs(P.speed||0)>.5){watch.still=0;if(orb)watch.off=12;}else watch.still+=dt;watch.off=Math.max(0,watch.off-dt);
  const want=s&&!watch.off&&watch.still>1.6&&watch.want>4.5&&grown?1:0;if(want&&!watch.on){watch.on=true;watch.k=0;from.copy(G.camera.position).sub(P.pos);q0.copy(G.camera.quaternion);}
  if(watch.on){watch.k+=((want?1:0)-watch.k)*(1-Math.exp(-dt*(want?1.15:5)));if(!want&&watch.k<.02){watch.on=false;watch.k=0;G.followCam?.reset?.();}}
  document.body.classList.toggle('ny-sky',!!watch.on&&want===1&&watch.k>.3);}
 let check=0;function seat(){const x=P.pos.x,z=P.pos.z,y=Math.max(P.pos.y||0,W.groundH(x,z)),high=wide()<.8,d=watch.back,sx=place.sx,sz=place.sz;const q=tilt()*d/BACK();eye.set(x-sx*d+place.rx*q,0,z-sz*d+place.rz*q);watch.up+=((watch.over?1.05:0)-watch.up)*.05;eye.y=Math.max(W.groundH(eye.x,eye.z)+.75,y+1.25)+watch.up;aim.set(eye.x+sx*20,eye.y+20*(high?.22:.235),eye.z+sz*20);}
 G.on('camera',c=>{if(!place)return false;if(!show&&!mid)return false;if(check++%15===0){watch.want=room(P.pos.x,P.pos.z,place.sx,place.sz);watch.over=over;}if(!watch.on)watch.up=watch.over?1.05:0;if(!watch.on)watch.back=Math.max(4.5,Math.min(BACK(),watch.want));else watch.back+=(Math.max(4.5,Math.min(BACK(),watch.want))-watch.back)*Math.min(1,(c?.dt||.016)*2);seat();
  if(!watch.on||watch.k<=0)return false;const cam=G.camera,k=watch.k*watch.k*(3-2*watch.k);M.lookAt(eye,aim,UP);q1.setFromRotationMatrix(M);cam.position.copy(from).add(P.pos).lerp(eye,k);cam.quaternion.copy(q0).slerp(q1,k);return true;});

 /* ---- every frame ---- */
 G.on('lighting',dt=>{dt=Math.min(dt||0,.1);if(!(dt>0))return;if(!on&&!show&&!mid&&!fake)return;midnight(dt);
  if(show){show.t+=dt;while(show.i<show.list.length&&show.list[show.i].t-Y.RISE<=show.t){const e=show.list[show.i++];send(e,Math.max(.05,e.t-show.t));}if(show.t>Y.LENGTH&&!fire?.busy){show=null;place=null;}}
  calm(dt);if(!fire||!(fire.busy||fire.glow.k>.001))return;
  fire.tick(dt,G.camera,G.renderer.domElement.height,q=>{if(q.hang>1.6)sounds?.open(q.item.kind,q.size);});
  if(hemi&&fire.glow.k>.002){const g=fire.glow,q=gentle?.35:1.25;hemi.color.r+=g.r*q;hemi.color.g+=g.g*q;hemi.color.b+=g.b*q;}});   // the land breathes with the colours; the sky light is set anew every frame
 function look(){on=runs()||Y.runs(search,new Date(Date.now()+120e3));if(!on)return;const day=G.time.dayT();if(day>.2&&day<.88)done=false;if(!making&&(day>.80||day<.1||(clock()??1e9)<150))load();if(!done&&!show&&!mid&&fire&&Y.starts(day)&&!away()&&!card()&&runs()&&!((clock()??1e9)<80&&clock()>0))begin();}
 G.on('tick',dt=>{slow-=typeof dt==='number'?dt:dt?.dt||.016;if(slow>0||document.hidden||!ready)return;slow=.5;const st=S.fresh()?.story;grown=!(st?.era===2&&(st.idx||0)<2);look();});

 /* ---- my year ---- */
 const extra=s=>({ribbons:s?.ribbonTotal||0,tales:Object.keys(s?.tales?.done||{}).length});
 const page=createPage({G,Y,now:()=>{const s=S.fresh(),o=extra(s),h=Y.favourite(s);return {year:Y.yearOf(new Date()),runs:runs(),horse:h,facts:Y.look(s,o),wish:Y.progress(kept(),s,o),done:kept().done||0};}});
 function open(){settle();page.style();G.ui?.open?.('yearPanel');G.ui?.rerender?.('yearPanel');}
 G.ui?.panel?.({id:'yearPanel',title:'My year',render:()=>page.render()});
 G.ui?.action?.('year',a=>{const op=a?.[0];if(op==='panel')open();else if(op==='wish'){const w=Y.wish(a[1]);if(!w)return;S.sync(s=>{const r=Y.clean(s.newYear);r.wish=w.id;r.at=Math.floor(w.of(s,extra(s)));s.newYear=Y.clean(r);});G.sChime?.();G.ui?.rerender?.('yearPanel');}else if(op==='count'){if(!runs())return;G.hidePanels?.();let n=0;const go=()=>{if(mid)return;if(busy()&&++n<12){setTimeout(go,120);return;}if(busy()||away()){G.toast?.('First bring this to an end, then we count the new year in.');return;}load().then(()=>{fake={left:17};mid=null;});};setTimeout(go,60);/* the page needs a blink to close */}else if(op==='other'){S.sync(s=>{const r=Y.clean(s.newYear);delete r.wish;delete r.at;s.newYear=r;});G.ui?.rerender?.('yearPanel');}});
 /** a wish that has come true: the letter with the present, and the page is free for the next one */
 function settle(){let l=null;S.sync(s=>{const r=Y.clean(s.newYear),p=Y.progress(r,s,extra(s));if(!p?.done)return;r.done=Math.min(99,(r.done||0)+1);l=Y.granted(r.wish,r.done);delete r.wish;delete r.at;s.newYear=r;G.inbox?.push(s,l);});if(l){G.toast?.('Your wish came true! There is a letter from Wick in your inbox.');G.sChime?.();}return !!l;}
 function post(){if(!runs())return;const year=Y.yearOf(new Date()),s=S.fresh();if(!s||kept().y===year%100||(s.inbox||[]).some(q=>q.id==='year-'+year))return;S.sync(s2=>{const r=Y.clean(s2.newYear);r.y=year%100;s2.newYear=r;G.inbox?.push(s2,Y.evening(year));});G.toast?.('A letter from Wick is in your inbox.');}
 G.on('interval30',()=>{if(!ready)return;settle();post();});G.on('boot',()=>setTimeout(()=>{ready=true;post();},11000));
 (G.feasts||=[]).push({id:'newyear',title:'New Year',picture:'assets/feasts/new-year.webp?v=1',now:()=>({on:runs(),when:runs()?'Tonight, as soon as it is dark':'31 December and 1 January',text:'Quiet fire over the valley, every night anew. And your year at the ranch, written down, with room for a wish.',open:'year:panel',button:'My year',main:true})});
 G.newYear={Y,open,runs,kept,post,settle,look:()=>Y.look(S.fresh(),extra(S.fresh())),load,choose,begin:g=>load().then(()=>begin(g)),/** for a test: the new year comes in so many seconds */midnight(sec){fake={left:sec};mid=null;return load();},stop(){show=null;mid=null;fake=null;fire?.clear();place=null;say('');},get fire(){return fire;},get show(){return show;},get mid(){return mid;},get place(){return place;},watch,sounds:()=>sounds};
}
