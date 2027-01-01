/* Feature package 'bench': half of Bo's workbench in Cottonwood belongs to the rider. A saddle, a pad, a bridle or legwear, made just the
   way one wants it: the horse stands at the rail and wears every choice at once. It costs wool and coins. Wool hangs on the rails of the
   Home Pasture every morning; colours come from the herbs of Marta's kettle, each found once. What can be made: assets/own-tack.mjs;
   the place, the wool and the letter: bench/plan.mjs; the workshop: bench/shed.js; the screen: bench/page.js.
   Save: s.bench {wool, made, day, got, gift}, and the pieces themselves lie in s.tack like every other piece. */
import * as B from '../bench/plan.mjs?v=1';
import * as O from '../own-tack.mjs?v=1';
import {woolShape,woolMaterial} from '../bench/wool.js?v=1';
import {HERBS,picture} from '../kettle/plan.mjs?v=1';
import {equipTackPiece,unequipTackPiece} from '../tack-collection.mjs?v=tack-summon-20261007';
export const id='bench';
const CSS=`#bnChip{position:fixed;left:50%;bottom:calc(19vh + env(safe-area-inset-bottom));z-index:9;transform:translate(-50%,14px);display:flex;align-items:center;gap:12px;width:max-content;max-width:min(430px,calc(100vw - 32px));box-sizing:border-box;padding:7px 20px 7px 9px;border-radius:20px;background:#fffbf0;color:#33241a;box-shadow:0 8px 30px rgba(20,28,14,.3);font:700 17px/1.3 Nunito,system-ui,sans-serif;opacity:0;pointer-events:none;transition:opacity .22s,transform .22s}#bnChip.on{opacity:1;transform:translate(-50%,0)}#bnChip svg{flex:none;width:54px;height:54px}#bnChip b{display:block;font:700 19px/1.2 Georgia,serif}#bnChip span span{color:#6b573f}body:is(.se-ov-open,.se-screen-open,.se-frame-open,.dialogue-open,.bn-page,.kt-page,.kt-stir,.freecam) #bnChip{visibility:hidden}
@media(max-width:560px){#bnChip{bottom:calc(36vh + env(safe-area-inset-bottom))}}@media(max-height:500px){#bnChip{bottom:auto;top:calc(8px + env(safe-area-inset-top));left:calc(50% + 47px);max-width:min(376px,calc(100vw - 474px));transform:translate(-50%,-14px);font-size:15px;padding:4px 16px 4px 6px}#bnChip svg{width:42px;height:42px}#bnChip b{font-size:17px}}`;
const WOOL='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 18a4 4 0 0 1-2.800-6.800A4 4 0 0 1 8 6.200a4.600 4.600 0 0 1 8.300.3 4 4 0 0 1 3.500 5.600A3.900 3.900 0 0 1 17 18z" fill="#fffdf6" stroke="#8b7a5e" stroke-width="1.100"/><path d="M8.500 11.500c1-1.500 3-1 2.700.6M13 13.800c1.200-1.300 3-.5 2.500 1M12.500 9.200c.9-1.200 2.700-.7 2.500.7" fill="none" stroke="#b8a684" stroke-width="1.100" stroke-linecap="round"/></svg>';
export function install(G){
 const S=G.save,W=G.world,H=G.horse,P=H?.player,T=G.THREE,F=G.onFoot;if(!P||!W?.addThing||!T||!F?.sit)return;
 const hyp=Math.hypot,clamp=(v,a,b)=>v<a?a:v>b?b:v,ease=k=>k*k*(3-2*k),dist=()=>hyp(P.pos.x-B.BENCH.x,P.pos.z-B.BENCH.z),herbs=Object.fromEntries(HERBS.map(h=>[h.id,{name:h.name,many:h.many,picture:picture(h.key),at:h.at}]));
 {const c=document.createElement('style');c.id='benchChip';c.textContent=CSS;document.head.appendChild(c);}
 let rec=null,page=null,shed=null,coming=null,failed=0,work=null,letter=false,clock=0,wait=6,slow=0,wool=null,lean=0;
 const kept=()=>rec||=B.clean(S.fresh()?.bench),write=fn=>{let r=null;S.sync(s=>{r=fn(s);});rec=null;return r;};
 const busy=()=>!!(G.course?.get?.()||G.course?.drillActive?.()||G.raceTogether?.busy||G.rideDays?.state||G.showDay?.state||G.valleyTales?.busy||G.valleyTales?.filming||G.foalTale?.busy||G.tackSummon?.ceremony?.active||G.worldPkg?.vehicle?.()||G.roundup?.isActive?.()||G.oldMine?.mine?.on||G.twoSkies?.resting||G.keepsake?.view||G.photoStudio?.on||G.kettle?.cook||document.body.classList.contains('fr-play')||G.house?.on||P.flying);
 const fits=h=>!!h&&!h.foal&&!h.egg&&(()=>{const q=H.breedModels?.profile?.(h.breed);return !q||q.nativeKind==='horse'&&!q.nativeDragon;})();

 /* ---- the workshop: built when somebody comes near ---- */
 let bare=false;const sweep=()=>{const p=G.photoscans,was=p?.excludesGroundCover;if(!was)return;p.excludesGroundCover=(x,z)=>B.trodden(x,z)||was(x,z);bare=true;};
 const place=()=>shed?Promise.resolve(shed):coming||=import('../bench/shed.js?v=1').then(async m=>{const made=await m.buildShed(G),root=made.root;root.visible=false;G.scene.add(root);W.followCamera?.register?.(root);await Promise.resolve(G.programWarmup?.soon?.(root,6000,{files:true})).catch(()=>{});root.visible=true;shed=made;return made;}).catch(e=>{failed++;console.warn('bench',e);return null;}).finally(()=>{coming=null;});
 /* a saddle on the stand: the last one somebody made, or a plain one */
 let stood=null,cutting=false;const STAND={x:1.10,y:.925,z:-.02};
 const showing=()=>{const l=(S.fresh()?.tack||[]).filter(t=>O.read(t?.catalogId)?.slot==='saddle');return l.at(-1)?.catalogId||O.idOf({...O.FIRST.saddle,leather:3,edge:8,emblem:3});};
 function saddle(){if(!shed||cutting||work)return;const want=showing();if(stood?.id===want)return;cutting=true;const job=G.tackCollectionModels?.alone?.(want,m=>{cutting=false;if(!m||!shed)return;let y=1e9;const c=(m.box.min.z+m.box.max.z)/2,g=new T.Group();m.group.traverse(o=>{if(!o.isMesh)return;const p=o.geometry.attributes.position,ix=o.geometry.index;for(let i=0;i<ix.count;i++){const v=ix.getX(i);if(Math.abs(p.getX(v))<.05&&Math.abs(p.getZ(v)-c)<.12)y=Math.min(y,p.getY(v));}});if(!(y<1e8))y=m.box.max.y-.2;
   for(const o of[...m.group.children]){const k=new T.Mesh(o.geometry,o.material);k.castShadow=k.receiveShadow=true;k.position.set(0,-y,-c);k.onBeforeRender=()=>{};k.raycast=()=>{};g.add(k);}
   const s=Math.sin(B.BENCH.turn),q=Math.cos(B.BENCH.turn);g.position.set(B.BENCH.x+STAND.x*q+STAND.z*s,shed.y+STAND.y,B.BENCH.z-STAND.x*s+STAND.z*q);g.rotation.y=B.BENCH.turn+Math.PI/2;g.name='The saddle on Bo’s stand';g.userData.collisionIgnore=true;stood?.g.removeFromParent();stood={id:want,g};G.scene.add(g);});if(!job)cutting=false;}

 /* ---- wool on the rails ---- */
 const chip=document.createElement('div');chip.id='bnChip';chip.setAttribute('role','status');document.body.appendChild(chip);let chipT=0,told=0;
 function tell(title,text,sec=2.6){chip.innerHTML=WOOL+'<span><b></b><span></span></span>';chip.querySelector('b').textContent=title;chip.querySelector('span span').textContent=text;chip.classList.add('on');chipT=sec;}
 const M=new T.Matrix4(),q=new T.Quaternion(),v=new T.Vector3(),k3=new T.Vector3(),UP=new T.Vector3(0,1,0);
 function hang(){ // they are drawn together, and only those that still hang there
  if(!wool){wool=new T.InstancedMesh(woolShape(T,{wisps:110}),woolMaterial(T,'Wool on the rails'),B.TUFTS.length);wool.name='Wool on the pasture rails';wool.castShadow=true;wool.frustumCulled=false;wool.onBeforeRender=()=>{};wool.raycast=()=>{};wool.userData.collisionIgnore=true;G.scene.add(wool);}
  const on=B.hanging(kept());B.TUFTS.forEach(([x,z,way],i)=>{const s=on[i]?1:0;wool.setMatrixAt(i,M.compose(v.set(x,W.groundH(x,z)+.985,z),q.setFromAxisAngle(UP,(way?Math.PI/2:0)+(i%2?Math.PI:0)+.2*Math.sin(i*2.1)),k3.setScalar(s*(1.15+.35*((i*.618)%1)))));});wool.instanceMatrix.needsUpdate=true;wool.userData.on=on;}
 const flying=[];
 function pick(i){const r=write(s=>B.pluck(s,i));if(r?.full){if(clock>told){told=clock+25;tell('Your basket is full','Bo’s bench is waiting for you in Cottonwood.',4.5);}return;}if(!r?.ok)return;wool.userData.on[i]=false;flying.push({i,t:0});G.beep?.(520+i%5*50,780,.10,'sine',.05);G.run('wool',i);
  tell('Wool',r.left?r.wool+' in your basket':r.wool+' in your basket. That was the last one today.',r.left?2.6:4.5);}
 function rails(dt){const near=P.pos.x<-24&&P.pos.x>-196&&P.pos.z>-130&&P.pos.z<110;if(!near){if(wool)wool.visible=false;return;}if(!wool||wool.userData.day!==B.today()){rec=null;hang();wool.userData.day=B.today();}wool.visible=true;
  if(!busy()&&!work&&!(P.y>1.6)){const on=wool.userData.on;for(let i=0;i<on.length;i++)if(on[i]&&hyp(B.TUFTS[i][0]-P.pos.x,B.TUFTS[i][1]-P.pos.z)<B.REACH){pick(i);break;}}
  for(let n=flying.length-1;n>=0;n--){const f=flying[n],[x,z]=B.TUFTS[f.i],y=W.groundH(x,z)+.985;f.t+=dt/.42;const k=ease(Math.min(1,f.t));wool.setMatrixAt(f.i,M.compose(v.set(x+(P.pos.x-x)*k,y+(1.55-.985)*k+Math.sin(k*3.14)*.35,z+(P.pos.z-z)*k),q.setFromAxisAngle(UP,k*3),k3.setScalar(f.t>=1?0:1.05*(1-k*.75))));wool.instanceMatrix.needsUpdate=true;if(f.t>=1)flying.splice(n,1);}}

 /* ---- at the bench ---- */
 const known=()=>new Set(Object.keys(S.fresh()?.brew?.seen||{})),book=()=>page?Promise.resolve(page):import('../bench/page.js?v=1').then(m=>page||=m.createPage({act,herbs,grab})).catch(e=>{console.warn('bench page',e);return null;});
 const mine=(s,h)=>(s.tack||[]).filter(t=>O.read(t?.catalogId)).map(t=>{const w=(s.horses||[]).find(x=>x.gear?.[t.slot]===t.id);return {id:t.catalogId,name:t.name,slot:t.slot,lvl:t.lvl||1,here:!!w&&w.id===h.id,on:w&&w.id!==h.id?w.name:''};}).reverse();
 function data(){const s=S.fresh()||{},h=H.ridden?.()||{},w=work;return {c:w.c,group:w.group,shelf:w.shelf,sure:w.sure,keep:w.keep,known:known(),wool:B.clean(s.bench).wool,coins:s.coins||0,name:h.name||'Your horse',mine:mine(s,h),sack:B.SACK};}
 const show=keep=>{work.keep=keep;page.show(data());};
 let drafts=null;
 /** the horse wears what is on the table. Not at every twitch of the finger: when it has been still for a moment. */
 let late=0;const wear=()=>{late=.09;};
 function dress(){const w=work;G.bench.trying=w&&!w.shelf?{[w.c.slot]:O.ownTackPiece(O.idOf(w.c)),...(w.c.slot==='pad'&&!(w.spin>0)?{saddle:null}:{})}:null;G.tackCollectionModels?.refresh?.();}
 const after=()=>{G.horse?.refreshTack?.();G.money?.refreshWallet?.();G.horse?.attachTack?.();G.horse?.dressSaddle?.();G.tackCollectionModels?.refresh?.();};
 function open(slot){
  if(work)return true;if(busy()){G.toast?.('First bring this to an end, then we sit down at the bench.');return false;}
  const h=H.ridden?.();if(!fits(h)){G.toast?.('Bo needs a grown horse at the rail. Come back with one, then we begin.');return false;}
  const st=B.at([B.STAND.x,B.STAND.z]),r=B.at([B.RAIL.x,B.RAIL.z]),spot={stand:true,x:st.x,z:st.z,h:Math.atan2(r.x-st.x,r.z-st.z),floor:W.groundH(st.x,st.z),seat:.45,way:[]};
  // round the horse's place, not through the rail
  const me=local(P.pos);if(Math.abs(me.x)<2.3&&me.z<1.95)spot.way.push(B.at([2.5,1.6]),B.at([2.5,4.6]),B.at([-2.5,4.6]));else if(me.x>-.9)spot.way.push(B.at([-2.5,4.6]));
  if(!F.sit(spot)){G.toast?.('Come a little nearer to the bench first.');return false;}
  rec=null;if(write(s=>B.firstBasket(s)))G.toast?.('Bo gives you a first basket: '+B.FIRST+' wool.');
  drafts||={...O.FIRST};const at=slot&&O.SLOTS.includes(slot)?slot:'pad';work={spot,c:drafts[at],group:null,shelf:false,sure:null,t:0,yaw:0,pitch:.17,zoom:1,slot:at,from:null,wait:0,see:[0,0]};
  const e=F.parked;if(e){if(hyp(e.x-r.x,e.z-r.z)>16){const a=B.at([-7.5,3.6]);e.x=a.x;e.z=a.z;e.heading=B.BENCH.turn+Math.PI/2;}const le=local({x:e.x,z:e.z}),path=[];if(le.z<2.2)path.push(B.at([le.x<0?-3.4:3.4,3.7]));if(le.x>-1.6)path.push(B.at([-2.9,4.7]));path.push(B.at([-2.2,B.RAIL.z]),r);F.lead?.({path,h:B.BENCH.turn+B.RAIL.h});}
  G.hidePanels?.();document.getElementById('dlg')&&(document.getElementById('dlg').style.display='none');G.riding?.lock?.('bench',true);place();
  book().then(p=>{if(!p||!work){close();return;}show(false);wear();});return true;}
 const local=p=>{const dx=p.x-B.BENCH.x,dz=p.z-B.BENCH.z,c=Math.cos(B.BENCH.turn),s=Math.sin(B.BENCH.turn);return {x:dx*c-dz*s,z:dx*s+dz*c};};
 function close(){const w=work;if(!w)return;work=null;G.bench.trying=null;late=0;page?.close();G.riding?.lock?.('bench',false);F.lead?.(null);if(F.sitting===w.spot)F.standUp(true);G.tackCollectionModels?.refresh?.();G.followCam?.reset?.();G.run('bench',{on:false});}
 function grab(d){const w=work;if(!w)return;if(d.dx)w.yaw-=d.dx*.0085;if(d.dy)w.pitch=clamp(w.pitch+d.dy*.005,-.08,1.15);if(d.zoom)w.zoom=clamp(w.zoom*d.zoom,.55,1.5);}
 const LOOKS={saddle:0,pad:-.06,bridle:.62,shoes:.12};
 function act(op,val){const w=work;if(!w)return;const s=()=>S.fresh()||{},h=H.ridden?.();if(op!=='unpick')w.sure=null;
  if(op==='close')close();
  else if(op==='slot'){w.shelf=false;drafts[w.c.slot]=w.c;w.c=drafts[val];if(w.slot!==val){w.slot=val;w.yaw=LOOKS[val];w.pitch=val==='shoes'?.05:.17;w.zoom=1;}w.group=null;G.beep?.(700,900,.05,'triangle',.03);show(false);wear();}
  else if(op==='shelf'){w.shelf=true;w.slot=null;w.yaw=0;w.pitch=.12;w.zoom=1;show(false);wear();}
  else if(op==='group'){w.group=val;show(false);}
  else if(op==='set'){const [f,i]=val.split('.');w.c=drafts[w.c.slot]={...w.c,[f]:+i};if(f==='print'&&w.c.print&&w.c.second===w.c.cloth)w.c=drafts[w.c.slot]={...w.c,second:w.c.cloth?0:6};w.group=f;G.beep?.(640+(+i%6)*40,820,.05,'triangle',.03);show(true);wear();}
  else if(op==='dice'){w.c=drafts[w.c.slot]=O.dice(w.c.slot,known());G.beep?.(420,960,.12,'triangle',.04);show(true);wear();}
  else if(op==='make')make();
  else if(op==='wear'){const r=write(q=>equipTackPiece(q,val,h?.id));if(r?.ok){after();G.sChime?.();}show(true);wear();}
  else if(op==='off'){const r=write(q=>unequipTackPiece(q,val,h?.id));if(r?.ok)after();show(true);wear();}
  else if(op==='like'){const c=O.read(val);if(!c)return;drafts[c.slot]=w.c=c;w.shelf=false;w.slot=c.slot;w.yaw=LOOKS[c.slot];w.pitch=c.slot==='shoes'?.05:.17;w.group=null;show(false);wear();}
  else if(op==='unpick'){if(w.sure!==val){w.sure=val;show(true);return;}w.sure=null;const r=write(q=>O.unpick(q,val));if(r?.ok){G.horse?.refreshTack?.();G.beep?.(500,300,.14,'triangle',.05);G.toast?.(r.wool?'Unpicked. '+r.wool+' wool is back in your basket.':'Unpicked.');}show(true);}
  else if(op==='wool'){if((s().coins||0)>=B.SACK.c){const r=write(q=>B.buyWool(q));if(r?.ok){G.money?.refreshWallet?.();G.sChime?.();}show(true);}else{close();G.lookOnMap?.('Wool hangs on the rails of the Home Pasture',B.TUFTS.filter((_,i)=>B.hanging(kept())[i]).map(([x,z])=>({x,z,label:'Wool'})));}}
  else if(op==='herb'){const q=herbs[val];close();if(q)G.lookOnMap?.('Look for '+q.many,q.at.map(([x,z])=>({x,z,label:q.name,pic:q.picture})));}
  else if(op==='done'){w.shelf=true;show(false);}}
 function make(){const w=work,h=H.ridden?.(),r=write(s=>O.makeIt(s,w.c,known()));
  if(!r?.ok){G.toast?.({full:'The tack room holds '+O.MOST+' pieces of your own. Unpick one first.',wool:'A little more wool is needed.',coins:'A few more coins are needed.',colour:'This colour still has to be found.'}[r?.code]||'That did not work.');show(true);return;}
  write(s=>equipTackPiece(s,r.item.catalogId,h?.id));G.bench.trying=null;after();const e=F.parked;if(e){const y=W.groundH(e.x,e.z);H.burst?.(e.x,y+1.5,e.z,'star',18);}[392,523.25,659.25,783.99,1046.5].forEach((f,i)=>G.beep?.(f,f*1.002,1.1,'triangle',.04,i*.10));
  G.toast?.(r.piece.name+' is ready, and '+(h?.name||'your horse')+' is wearing it.');G.run('benchMade',{id:r.item.catalogId,slot:r.piece.slot});w.spin=1;saddle();show(true);wear();}

 /* the picture: round the horse at the rail. What is being made stands in the middle of the open half of the screen. */
 const AIM={saddle:[-.04,1.34,2.55],pad:[-.14,1.20,2.45],bridle:[1.16,1.62,1.75],shoes:[.02,.42,2.35],shelf:[.05,1.10,3.9]};
 const eye=new T.Vector3(),aim=new T.Vector3(),side=new T.Vector3(),quat=new T.Quaternion(),tilt=new T.Quaternion(),mat=new T.Matrix4(),soft={x:0,y:1.2,z:0,d:4,yaw:0,pitch:.17,sx:0,sy:0,on:false};
 G.on('camera',c=>{const w=work,cam=G.camera;if(!w||!page?.on)return;const e=F.parked;if(!e)return;const dt=Math.min(c?.dt||.016,.1),A=AIM[w.shelf?'shelf':w.c.slot],big=(e.parts?.group?.scale?.y||1.1)/1.1,hd=e.heading,fx=Math.sin(hd),fz=Math.cos(hd);
  const [cw,ch]=page.covers(),tall=ch>0,vis=cam.fov*Math.PI/360,free=tall?(1-ch):1,wide=innerWidth/innerHeight*(1-cw);let d=A[2]*w.zoom*Math.max(1,1.30/Math.max(.35,wide/free))*(tall?1.05/free*.62:1);
  const k=1-Math.exp(-dt*5),o=soft;if(!o.on){o.on=true;o.x=e.x+fx*A[0];o.z=e.z+fz*A[0];o.y=W.groundH(e.x,e.z)+A[1];o.d=d;o.yaw=w.yaw;o.pitch=w.pitch;o.sx=cw;o.sy=ch;}
  let sway=0;if(w.spin>0){w.spin=Math.max(0,w.spin-dt/4.2);if(!w.spin)wear();sway=.95*Math.sin(w.spin*2*Math.PI)*Math.min(1,w.spin*4);}   // finished: once to the one side and once to the other
  o.x+=(e.x+fx*A[0]*big-o.x)*k;o.z+=(e.z+fz*A[0]*big-o.z)*k;o.y+=(W.groundH(e.x,e.z)+A[1]*big-o.y)*k;o.d+=(d*Math.max(.8,big)-o.d)*k;o.yaw+=(w.yaw+sway-o.yaw)*(1-Math.exp(-dt*12));o.pitch+=(w.pitch-o.pitch)*(1-Math.exp(-dt*12));o.sx+=(cw-o.sx)*k;o.sy+=(ch-o.sy)*k;
  // yaw 0: from out of the workshop, straight at its side
  const a=B.BENCH.turn+o.yaw,cp=Math.cos(o.pitch);aim.set(o.x,o.y,o.z);eye.set(o.x+Math.sin(a)*cp*o.d,o.y+Math.sin(o.pitch)*o.d,o.z+Math.cos(a)*cp*o.d);eye.y=Math.max(eye.y,W.groundH(eye.x,eye.z)+.35);
  const back=W.followCamera?.resolve?.(aim,eye,side);if(typeof back==='number'&&back<1)eye.lerpVectors(aim,eye,Math.max(.42,back));
  mat.lookAt(eye,aim,UP);quat.setFromRotationMatrix(mat);const far=eye.distanceTo(aim),half=Math.tan(vis)*far;side.setFromMatrixColumn(mat,0);eye.addScaledVector(side,half*innerWidth/innerHeight*o.sx);side.setFromMatrixColumn(mat,1);eye.addScaledVector(side,-half*o.sy);
  // on a phone held upright the eye moves down for this: never into the grass. What it gains in height it looks down again.
  const low=W.groundH(eye.x,eye.z)+.62;if(eye.y<low){const up=low-eye.y;eye.y=low;quat.premultiply(tilt.setFromAxisAngle(side.setFromMatrixColumn(mat,0),-Math.atan2(up,far)));}
  w.from||={p:cam.position.clone(),q:cam.quaternion.clone()};const g=ease(clamp(w.t/1.1,0,1));cam.position.lerpVectors(w.from.p,eye,g);cam.quaternion.slerpQuaternions(w.from.q,quat,g);return true;});

 /* ---- the thing, the marks, the ways to it ---- */
 W.addThing({kind:'bench',id:'bench',...(p=>({x:p.x,z:p.z}))(B.at([0,2.5])),g:null,reach:4.6,first:()=>{const p=B.at([0,2.5]);return hyp(P.pos.x-p.x,P.pos.z-p.z)<2.6;},label:()=>shed&&!work&&!busy()?'Bo’s bench: make your own tack (E)':'',use:()=>open()});
 W.mapMarkers?.push({x:B.BENCH.x,z:B.BENCH.z,glyph:'🧵',label:'Bo’s bench'});
 W.miniMarkers?.push({x:B.BENCH.x,z:B.BENCH.z,col:'#e0b070',r:4});
 /** from anywhere: near by we sit down at once, from far away the mist brings horse and rider there first */
 function go(slot){if(work)return true;if(busy()){G.toast?.('First bring this to an end, then we go to the bench.');return false;}if(!fits(H.ridden?.())){G.toast?.('Bo needs a grown horse at the rail. Come back with one, then we begin.');return false;}G.hidePanels?.();if(dist()<30)return open(slot);
  if(F.on)F.mount?.();if(!W.travelTo?.(2))return false;const p=B.at([-3.2,5.6]);P.pos.set(p.x,0,p.z);P.heading=B.BENCH.turn+Math.PI*.62;P.speed=0;G.followCam?.reset?.();going={slot,t:0};place();return true;}
 let going=null;
 G.ui?.action?.('bench',args=>{const d=document.getElementById('dlg');if(d)d.style.display='none';if(args[0]==='go')go(args[1]);});
 const door=(style='')=>'<button data-fx="bench:go"'+(style?' style="'+style+'"':'')+'>🧵 Make your own</button>';
 G.on('dlg',def=>def?.id==='saddler'?'<button data-fx="bench:go" style="margin-right:6px">🧵 To the workbench</button>':undefined);
 function post(){const s=S.fresh();if(!s||letter)return;if((s.inbox||[]).some(l=>l.id===B.LETTER.id)||B.clean(s.bench).gift){letter=true;return;}if(s.story?.era===2&&(s.story.idx||0)<3)return;S.sync(s2=>{G.inbox?.push(s2,{id:B.LETTER.id,from:B.LETTER.from,title:B.LETTER.title,body:B.LETTER.body});});letter=true;G.toast?.('A letter from Bo is in your inbox.');}

 /* ---- every moment ---- */
 G.on('tick',dt0=>{const dt=Math.min(typeof dt0==='number'?dt0:dt0?.dt||.016,.1);if(!(dt>0)||document.getElementById('load'))return;clock+=dt;if(!bare)sweep();if(chipT>0&&(chipT-=dt)<=0)chip.classList.remove('on');
  rails(dt);const w=work;
  if(w){if(page?.on)w.t+=dt;if(late>0&&(late-=dt)<=0)dress();if(F.sitting!==w.spot){if((w.wait+=dt)>1.2)close();}else w.wait=0;}else soft.on=false;
  if(going){going.t+=dt;if(!G.travelMist?.on&&going.t>.4&&(shed||going.t>9)){const q=going;going=null;open(q.slot);}}
  if(wait>0){wait-=dt;return;}slow-=dt;if(slow>0)return;slow=.6;if(document.hidden||failed>3)return;const d=dist();if(d<170&&!shed&&H.RIG?.()?.ready)place();if(shed&&d<60)saddle();});
 G.on('interval30',()=>post());G.on('boot',()=>setTimeout(()=>{rec=null;post();},17500));G.on('rebuild',()=>{rec=null;if(wool)wool.userData.day='';});
 G.on('escape',()=>{if(work){close();return true;}});G.on('travelGate',()=>{if(work)close();return undefined;});
 S.ensure?.(s=>{if(s.bench!==undefined)s.bench=B.clean(s.bench);});
 G.quest?.addAch?.({id:'bench_first',icon:'🧵',label:'Made by hand',desc:'Make your first piece of tack at Bo’s bench',v:s=>B.clean(s.bench).made,goal:1,r:{g:3,c:200}});
 G.quest?.addAch?.({id:'bench_ten',icon:'🧵',label:'A name as a saddler',desc:'Make ten pieces of your own',v:s=>B.clean(s.bench).made,goal:10,r:{g:8,c:800,k:1}});
 G.bench={B,O,trying:null,open,close,go,act,door,place,hang,post,kept,reread(){rec=null;letter=false;},get work(){return work;},get shed(){return shed;},get page(){return page;},get wool(){return wool;},get stood(){return stood;},grab};
}
