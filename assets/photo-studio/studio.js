/* The photo studio. The valley holds its breath, one finger leads the camera round the horse, two fingers bring it closer.
   A tray holds everything else: who, which pose, the hour, the lens, a look, a frame and stickers. The picture is drawn
   anew for the photograph, larger and finer than the one on the screen. */
import {createOrbit,LIMIT} from './orbit.mjs?v=1';
import {createMoment} from './moment.js?v=1';
import {createSoftBackground} from './soft.js?v=1';
import {createDepthTap,createDepthReader,createReport} from './report.js?v=1';
import {createPlaces} from './places.js?v=living-sky-1';
import {STICKERS,drawSticker,hit} from './stickers.mjs?v=1';
import {finds,TASKS} from './albums.mjs?v=1';
import {CSS,icon} from './look.js?v=living-sky-1';
import {asFile,canShare,handOver} from './hand.js?v=1';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),esc=v=>String(v??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
export const SHAPES=[{id:'wide',name:'Wide',r:16/9},{id:'photo',name:'Postcard',r:4/3},{id:'square',name:'Square',r:1},{id:'tall',name:'Tall',r:4/5},{id:'phone',name:'Phone',r:9/16}];
const LOOKS=[['none','As it is','linear-gradient(135deg,#7fb2e0,#7cb05a)'],['warm','Golden','linear-gradient(135deg,#ffd690,#d58b3c)'],['sepia','Old paper','linear-gradient(135deg,#e6d2a8,#8a6a42)'],['noir','Ink','linear-gradient(135deg,#e8e8e8,#2a2a2a)'],['dream','Meadow','linear-gradient(135deg,#f6c6dc,#a9d8b0)'],['frost','Frost','linear-gradient(135deg,#dceefb,#7fa6cf)']];
const TABS=[['who','Who'],['pose','Pose'],['light','Light'],['lens','Lens'],['look','Look'],['frame','Frame'],['stick','Stickers']];
/* the shop's own frames are drawn onto a black and onto a white picture: what differs is the window in them */
function matte(compose,w,h){const c=(v)=>{const k=document.createElement('canvas');k.width=w;k.height=h;const x=k.getContext('2d');x.fillStyle=v;x.fillRect(0,0,w,h);const o=compose(k),d=o.getContext('2d',{willReadFrequently:true}).getImageData(0,0,w,h);return d;},b=c('#000'),q=c('#fff'),out=new ImageData(w,h),B=b.data,Q=q.data,O=out.data;
 for(let i=0;i<B.length;i+=4){const a=255-Math.max(0,((Q[i]-B[i])+(Q[i+1]-B[i+1])+(Q[i+2]-B[i+2]))/3);O[i+3]=a;if(a>0)for(let k=0;k<3;k++)O[i+k]=Math.min(255,B[i+k]*255/a);}
 const k=document.createElement('canvas');k.width=w;k.height=h;k.getContext('2d').putImageData(out,0,0);return k;}
function edge(kind,w,h){const k=document.createElement('canvas');k.width=w;k.height=h;const x=k.getContext('2d'),m=Math.min(w,h)*.045;x.fillStyle='#fffdf8';if(kind==='white'){x.fillRect(0,0,w,m);x.fillRect(0,h-m,w,m);x.fillRect(0,0,m,h);x.fillRect(w-m,0,m,h);}
 else{const r=Math.min(w,h)*.07;x.fillRect(0,0,w,h);x.globalCompositeOperation='destination-out';x.beginPath();x.roundRect(m,m,w-m*2,h-m*2,r);x.fill();}return k;}
export function createStudio({G,kept,onPicture,onAlbum}){
 const T=G.THREE,P=G.horse.player,W=G.world,cam=G.camera,body=document.body,moment=createMoment({G}),tap=createDepthTap(),soft=createSoftBackground(T,{taps:G.small?28:48}),reader=createDepthReader(T,G.renderer,tap),places=createPlaces({G}),aside=new Map(),report=createReport({G,reader,places,aside});
 soft.camera=cam;soft.depthOf=()=>tap.texture;let on=false,orbit=null,S=null,who=null,last=null,hidden=[],busy=false,shot=null,crop={x:0,y:0,w:1,h:1},drawn='',dirty=true,hintT=0;const v=new T.Vector3(),box=new T.Box3();
 /* ---- the screen ---- */
 const root=document.createElement('div');root.id='psRoot';root.setAttribute('role','dialog');root.setAttribute('aria-label','Photo studio');
 root.innerHTML='<div id="psCrop"><canvas></canvas><i></i><i></i><i></i><i></i></div><div id="psPad"></div><button type="button" class="psRound" id="psBin" aria-label="Take the sticker off">'+icon('bin')+'</button><div id="psHint" role="status"></div><button type="button" class="psRound" id="psClose" aria-label="Back to the ride">'+icon('close')+'</button><button type="button" id="psAlbum" aria-label="Photo albums">'+icon('album')+'<span></span></button>'
  +'<div id="psSide"><button type="button" class="psRound" id="psHold"></button><button type="button" id="psShoot" aria-label="Take the picture"></button><button type="button" class="psRound" id="psCreep" aria-label="A moment later: keep it pressed" title="A moment later: keep it pressed">'+icon('creep')+'</button></div>'
  +'<div id="psTray"><div id="psBody"></div><div id="psTabs" role="tablist">'+TABS.map(([k,n])=>'<button type="button" role="tab" data-tab="'+k+'">'+icon(k)+'<span>'+n+'</span></button>').join('')+'</div></div><div id="psFlash"></div><div id="psShot"></div>';
 {const st=document.createElement('style');st.id='photoStudioCss';st.textContent=CSS;document.head.append(st);}body.append(root);
 const q=s=>root.querySelector(s),pad=q('#psPad'),cropEl=q('#psCrop'),over=q('#psCrop canvas'),tray=q('#psTray'),inside=q('#psBody'),shotEl=q('#psShot'),bin=q('#psBin'),hint=q('#psHint'),hold=q('#psHold');
 const say=(t,sec=4)=>{hint.textContent=t;hint.classList.add('on');hintT=sec;},touch=()=>body.classList.contains('touch');
 /* ---- who can be looked at ---- */
 function centre(g,up=.9){if(!g)return null;let y0=Infinity,y1=-Infinity,x=0,z=0,n=0;const seen=new Set(),pts=[];g.traverseVisible(o=>{if(!o.isSkinnedMesh)return;for(const b of o.skeleton.bones){if(seen.has(b))continue;seen.add(b);v.setFromMatrixPosition(b.matrixWorld);y0=Math.min(y0,v.y);y1=Math.max(y1,v.y);x+=v.x;z+=v.z;n++;pts.push(v.x,v.y,v.z);}});if(!n){g.getWorldPosition(v);return [v.x,v.y+up,v.z,1.4,[v.x,v.y+up,v.z]];}return [x/n,(y0+y1)/2,z/n,y1-y0,pts];}
 /** from which to which distance the subject reaches, seen from the lens */
 function reach(){const e=cam.position,f=cam.getWorldDirection(v),p=last?.[4];if(!who||!p?.length)return [orbit.now.dist,.8];let a=Infinity,b=0;for(let i=0;i<p.length;i+=3){const d=(p[i]-e.x)*f.x+(p[i+1]-e.y)*f.y+(p[i+2]-e.z)*f.z;a=Math.min(a,d);b=Math.max(b,d);}a=Math.max(.2,a);return [(a+b)/2,Math.max(.2,(b-a)/2+.16)];}
 const nearBy=(g,r=22)=>{if(!g||!g.visible)return false;g.getWorldPosition(v);return Math.hypot(v.x-P.pos.x,v.z-P.pos.z)<r;};
 function people(){const foot=!!G.onFoot?.on,l=[],h=G.horse.ridden(),pair=G.onFoot?.entity?.()?.parts?.group;
  l.push({id:'horse',name:h?.name||'Your horse',g:foot?pair:P.mesh,far:4.2});if(foot&&pair)l.push({id:'both',name:'You two',g:pair,g2:G.onFoot.walker?.(),far:5.2});l.push({id:'me',name:'You',g:foot?G.onFoot.walker?.():P.rider?.g,far:2.6});
  for(const c of G.petComps?.()||[])l.push({id:'pet:'+c.key,name:c.name||(G.pets?.PETS3||[]).find(p=>(p.key||p.id)===c.key)?.name||'Your pet',g:c.parts?.group,far:1.9});
  const f=(G.horse.herd?.()||[]).filter(e=>nearBy(e.parts?.group)).sort((a,b)=>Math.hypot(a.pos.x-P.pos.x,a.pos.z-P.pos.z)-Math.hypot(b.pos.x-P.pos.x,b.pos.z-P.pos.z)).slice(0,3);for(const e of f)l.push({id:'h:'+e.idx,name:G.horse.myHorses[e.idx]?.name||'A horse',g:e.parts.group,far:4.2});
  const y=G.storyQuests?.foal?.();if(y&&nearBy(y.parts?.group))l.push({id:'foal',name:y.name||'The foal',g:y.parts.group,far:3});
  for(const n of (W.npcList||[]).filter(n=>n.g&&nearBy(n.g,18)).slice(0,4))l.push({id:'p:'+n.def.id,name:n.def.name||'A friend',g:n.g,far:2.6});
  return l.filter(o=>o.g&&(o.g.visible||o.g===P.rider?.g));}
 const at=o=>{const a=centre(o.g);if(!a||!o.g2)return a;const b=centre(o.g2);return b?[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,Math.max(a[3],b[3]),[...a[4],...b[4]]]:a;};
 function choose(id,go=true){const o=people().find(p=>p.id===id);if(!o)return false;const c=at(o);if(!c)return false;who=o;last=c;if(go){orbit.aim([c[0],c[1],c[2]],{dist:Math.max(1.6,o.far*clamp(c[3]/1.7,.35,2.4)*(o.far>4?clamp(1.2*crop.h/crop.w,1,1.700):1)*42/S.lens),pitch:clamp(orbit.want.pitch,.02,.35)});}return true;}
 /* ---- open and close ---- */
 function open(){
  if(on)return true;on=true;S={tab:'who',shut:false,shape:innerWidth>innerHeight?'wide':'tall',look:'none',frame:'',soft:0,lens:clamp(cam.fov,LIMIT.lens[0],LIMIT.lens[1]),tilt:0,day:null,sky:null,stickers:[],pick:-1,alone:false};
  body.classList.add('photo-studio','posing');G.riding?.releaseAll?.();G.riding?.lock?.('photo',true);moment.open();
  /* the camera stays where it is: it only learns what it looks at */
  cam.updateMatrixWorld();const f=cam.getWorldDirection(new T.Vector3());who=people()[0]||null;last=who&&at(who)||[P.pos.x,W.groundH(P.pos.x,P.pos.z)+1.2,P.pos.z,1.8];const p=new T.Vector3(last[0],last[1],last[2]).sub(cam.position),t=Math.max(1.2,p.dot(f)),a=cam.position.clone().addScaledVector(f,t);
  const near=Math.hypot(a.x-last[0],a.z-last[2])<6;orbit=createOrbit({ground:W.groundH,at:near?a.toArray():last.slice(0,3),yaw:Math.atan2(-f.x,-f.z),pitch:Math.asin(clamp(-f.y,-1,1)),dist:t,lens:cam.fov});if(!near)orbit.jump();
  const list=G.composer.passes;if(!list.includes(tap))list.splice(1,0,tap);if(!list.includes(soft)){const i=list.findIndex(p=>p.isOutputPass||p.constructor?.name==='OutputPass'||p.material?.name==='OutputShader');list.splice(i>0?i:list.length-2,0,soft);}soft.set({amount:0});
  G.scene.traverse(o=>{if(o.isSprite&&o.layers.mask&&o.material?.name==='World | floating label'){hidden.push([o,o.layers.mask]);o.layers.mask=0;}});
  root.classList.add('on');shot=null;shotEl.classList.remove('on');shotEl.innerHTML='';drawn='';dirty=true;count();paint();say(touch()?'One finger turns the camera, two fingers bring it closer':'Drag to turn the camera, use the wheel to come closer',5);return true;
 }
 function close(){
  if(!on)return;on=false;root.classList.remove('on');q('#psFlash').classList.remove('on');body.classList.remove('photo-studio','posing');if(P.riderEmote?.hold!=null)G.horse.endGesture?.();for(const [o,m] of hidden)o.layers.mask=m;hidden=[];stepAside(false);moment.close();G.riding?.lock?.('photo',false);G.riding?.releaseAll?.();G.clubs?.applyFilter?.('none');soft.set({amount:0});const list=G.composer.passes;for(const p of [tap,soft]){const i=list.indexOf(p);if(i>=0)list.splice(i,1);}
  if(S.sky!=null)G.time.setSky(S.sky0||'clear',90);if(S.day!=null)G.time.setDay(S.day);cam.clearViewOffset();cam.fov=52;cam.updateProjectionMatrix();drop();G.followCam?.reset?.();body.dispatchEvent(new Event('photo-studio-closed'));
 }
 /** everybody else goes out of the picture, and comes back afterwards; whoever the camera looks at may stay */
 let sideT=0;function stepAside(go){
  const stay=who?.g&&!['horse','me','both'].includes(who.id)?who.g:null,out=new Set(go?report.others().filter(g=>g!==stay):[]);
  for(const [g,l] of aside)if(!out.has(g)){for(const [o,m] of l)if(!o.layers.mask)o.layers.mask=m;aside.delete(g);}
  for(const g of out){let l=aside.get(g);if(!l)aside.set(g,l=new Map());g.traverse(o=>{if(o.layers.mask){l.set(o,o.layers.mask);o.layers.mask=0;}});}
 }
 function drop(){shot=null;shotEl.classList.remove('on');shotEl.innerHTML='';}
 /* ---- the tray ---- */
 const chip=(op,name,o={})=>'<button type="button" class="psChip'+(o.cls?' '+o.cls:'')+'" data-op="'+esc(op)+'"'+(o.on!=null?' aria-pressed="'+!!o.on+'"':'')+(o.off?' disabled':'')+(o.label?' aria-label="'+esc(o.label)+'"':'')+'>'+(o.pre||'')+(name?'<span>'+esc(name)+'</span>':'')+'</button>';
 const slide=(k,name,min,max,v,show,track='')=>'<label class="psSlide"><span>'+name+'</span><input type="range" data-k="'+k+'" min="'+min+'" max="'+max+'" step="any" value="'+v+'" aria-label="'+name+'"'+(track?' style="--track:'+track+'"':'')+'><b data-v="'+k+'">'+show+'</b></label>',row=h=>'<div class="psRow">'+h+'</div>';
 const clock=d=>{const m=Math.round(d*1440)%1440;return String(m/60|0).padStart(2,'0')+':'+String(m%60).padStart(2,'0');},pc=x=>Math.round(x*100)+' %';
 const SKY='linear-gradient(90deg,#26345e 0%,#26345e 15%,#e0a06a 22%,#8fc2ec 32%,#8fc2ec 66%,#f0a860 80%,#5a4a80 86%,#26345e 92%)';
 const frames=()=>[['','None'],['white','White edge'],['round','Round corners'],...((G.boutique?.items||[]).filter(i=>i.kind==='frame'&&(G.save.fresh()?.boutique?.own||{})[i.id]).map(i=>[i.id,i.name]))];
 /* the rider's own gestures, held still at their best moment */
 const HOLD={wave:.44,kiss:.34,highfive:.44,cheer:.42,laugh:.44,dismiss:.44,look:.34,dance:.30,backflip:.46,salute:.46,stretch:.46};
 function riderRow(){
  const H=G.horse,s=G.save.fresh(),e=P.riderEmote,mine=e?.hold!=null?e:null;if(!H.RIDER_EMOTES||P.flying||G.mastery?.isWild?.())return '';
  const list=Object.entries(H.RIDER_EMOTES).filter(([k,E])=>k!=='brush'&&H.emoteOwned(s,k)&&!(k==='backflip'&&!G.onFoot?.on));
  return row(chip('gest:','Hands down',{on:!mine})+list.map(([k,E])=>chip('gest:'+k,E.label.replace(/^[^\p{L}]+/u,''),{on:mine?.type===k})).join(''))+(mine?slide('gest','The gesture',.02,.98,mine.hold,'',''):'');
 }
 function paint(){
  if(!on)return;tray.classList.toggle('shut',S.shut);for(const b of tray.querySelectorAll('[data-tab]'))b.setAttribute('aria-selected',String(!S.shut&&b.dataset.tab===S.tab));let h='';const t=S.tab,held=moment.held,pose=moment.pose;
  if(t==='who')h=row(chip('alone','Nobody else',{on:S.alone,pre:icon('alone',22)})+people().map(o=>chip('who:'+o.id,o.name,{on:who?.id===o.id})).join(''));
  else if(t==='pose'){const list=moment.poses();h=row(chip('eyes','Look at me',{on:moment.eyes,pre:icon('eye',22)})+chip('foot',G.onFoot?.on?'Back in the saddle':'Get off',{pre:icon('foot',22),off:P.flying||!!pose})+list.map(p=>chip('pose:'+p.id,p.name,{on:pose?.type===p.id})).join(''))+(pose?.phase==='set'?slide('seek','The moment',0,1,pose.at,'',''):list.length?'':'<div class="psSay">'+(P.flying?'In the air your horse only flies. Land for the other poses.':'This one stands and looks grand.')+'</div>')+riderRow();}
  else if(t==='light')h=slide('day','Hour',0,.999,G.time.dayT(),clock(G.time.dayT()),SKY)+row([['clear','Clear','light'],['grey','Clouds','cloud'],['rain','Rain','rain'],['storm','Storm','storm'],['mist','Mist','mist'],['snow','Snow','flake'],['rainbow','Rainbow','bow']].map(([k,n,i])=>chip('sky:'+k,n,{on:S.sky?S.sky===k:G.time.skyNow()===k,pre:icon(i,22)})).join('')+(S.day!=null||S.sky!=null?chip('now','As it was'):''));
  else if(t==='lens')h='<div class="psThree">'+slide('zoom','Lens',0,1,toZoom(S.lens),mm(S.lens))+slide('soft','Background',0,1,S.soft,S.soft>.02?'soft':'sharp')+slide('tilt','Tilt',-1,1,S.tilt,Math.round(S.tilt*20)+'°')+'</div>';
  else if(t==='look')h=row(LOOKS.map(([k,n,c])=>chip('look:'+k,n,{on:S.look===k,pre:'<i class="sw" style="background:'+c+'"></i>'})).join(''));
  else if(t==='frame')h=row(SHAPES.map(s=>chip('shape:'+s.id,s.name,{on:S.shape===s.id,pre:'<i style="display:block;border:2px solid currentColor;border-radius:3px;height:'+(s.r>1?18/s.r*1.200:22)+'px;width:'+(s.r>1?22:22*s.r)+'px"></i>'})).join(''))+row(frames().map(([k,n])=>chip('frame:'+k,n,{on:S.frame===k})).join('')+(frames().length<4?'<span class="psSay" style="white-space:nowrap">More frames hang in the Market.</span>':''));
  else h=row(STICKERS.map(s=>chip('stick:'+s.id,'',{cls:'pic',label:s.name,pre:'<canvas data-st="'+s.id+'" width="'+Math.round(88*(s.wide?1.500:1))+'" height="88"'+(s.wide?' style="width:66px"':'')+'></canvas>'})).join(''))+(S.stickers.length?'':'<div class="psSay">Tap one. Then move it with a finger, and turn it with two.</div>');
  inside.innerHTML=h;for(const c of inside.querySelectorAll('canvas[data-st]')){const s=STICKERS.find(s=>s.id===c.dataset.st);drawSticker(c.getContext('2d'),s.id,c.width/2,c.height/2,c.width/((s.wide||1)*1.300));}
  hold.innerHTML=icon(held?'play':'hold');hold.setAttribute('aria-label',held?'Let time run':'Hold still');hold.title=held?'Let time run':'Hold still';q('#psCreep').style.visibility=held?'':'hidden';
 }
 const toZoom=l=>(Math.log(80)-Math.log(l))/(Math.log(80)-Math.log(14)),fromZoom=z=>Math.exp(Math.log(80)-z*(Math.log(80)-Math.log(14))),mm=l=>Math.round(12/Math.tan(l*Math.PI/360))+' mm';
 const value=(k,t)=>{const e=inside.querySelector('[data-v="'+k+'"]');if(e&&e.textContent!==t)e.textContent=t;};
 function sky(k){if(S.sky==null){S.sky0=G.weather?.kind||G.time.skyNow();}S.sky=k;G.time.setSky(k,1e6);}
 inside.addEventListener('input',e=>{const k=e.target.dataset.k,x=+e.target.value;if(!k)return;if(k==='seek')moment.seek(x);else if(k==='gest'){if(P.riderEmote?.hold!=null)P.riderEmote.hold=x;}else if(k==='day'){if(S.day==null)S.day=G.time.dayT();G.time.setDay(x);value(k,clock(x));}else if(k==='zoom'){S.lens=fromZoom(x);orbit.zoom(S.lens);value(k,mm(S.lens));}else if(k==='soft'){S.soft=x;value(k,x>.02?'soft':'sharp');}else if(k==='tilt'){S.tilt=Math.abs(x)<.06?0:x;orbit.tilt(-S.tilt*.35);value(k,Math.round(S.tilt*20)+'°');}});
 inside.addEventListener('change',e=>{if(e.target.dataset.k==='day')paint();});
 inside.addEventListener('click',e=>{const b=e.target.closest('[data-op]');if(!b)return;const i=b.dataset.op.indexOf(':'),op=i<0?b.dataset.op:b.dataset.op.slice(0,i),a=i<0?'':b.dataset.op.slice(i+1);
  if(op==='who'){choose(a);sideT=0;}else if(op==='alone'){S.alone=!S.alone;sideT=0;}else if(op==='eyes')moment.look(!moment.eyes);
  else if(op==='pose'){const no=moment.ask(a);if(no)say(no);else say('…',1);}
  else if(op==='gest'){if(!a)G.horse.endGesture?.();else G.horse.riderEmote?.(a,{hold:HOLD[a]??.5,quiet:true});}
  else if(op==='foot')stepDown();else if(op==='sky')sky(a);else if(op==='now'){if(S.sky!=null)G.time.setSky(S.sky0||'clear',90);if(S.day!=null)G.time.setDay(S.day);S.sky=S.day=null;}
  else if(op==='look'){S.look=a;G.clubs?.applyFilter?.(a);}else if(op==='shape'){S.shape=a;dirty=true;}else if(op==='frame'){S.frame=a;dirty=true;}
  else if(op==='stick'){if(S.stickers.length>=12){say('Twelve stickers fit on one picture.');return;}S.stickers.push({id:a,x:.5+(Math.random()-.5)*.24,y:.34+(Math.random()-.5)*.16,size:.17,turn:(Math.random()-.5)*.3});S.pick=S.stickers.length-1;dirty=true;}
  const rows=()=>[...inside.querySelectorAll('.psRow')],were=rows().map(r=>r.scrollLeft);paint();rows().forEach((r,i)=>{const left=were[i]||0;r.scrollLeft=left;const on=r.querySelector('[aria-pressed=true]');if(on)r.scrollLeft=Math.max(Math.min(left,on.offsetLeft-r.offsetLeft-8),on.offsetLeft-r.offsetLeft+on.offsetWidth-r.clientWidth+8,0);});});
 q('#psTabs').addEventListener('click',e=>{const b=e.target.closest('[data-tab]');if(!b)return;if(S.tab===b.dataset.tab)S.shut=!S.shut;else{S.tab=b.dataset.tab;S.shut=false;}if(S.tab!=='stick')S.pick=-1;dirty=true;paint();});
 function stepDown(){if(!G.onFoot)return;G.horse.endGesture?.();moment.hold(false);if(!G.onFoot.toggle?.()){}S.step=2.6;say(G.onFoot.on?'…':'…',1);}
 hold.addEventListener('click',()=>{moment.hold(!moment.held);paint();});{const c=q('#psCreep'),off=()=>{if(moment.held)moment.creep(false);};c.addEventListener('pointerdown',e=>{e.preventDefault();try{c.setPointerCapture(e.pointerId);}catch(_){}moment.creep(true);});for(const n of ['pointerup','pointercancel','lostpointercapture'])c.addEventListener(n,off);c.addEventListener('keydown',e=>{if(e.code==='Space'||e.code==='Enter'){e.preventDefault();moment.creep(true);}});c.addEventListener('keyup',off);}
 q('#psClose').addEventListener('click',close);q('#psAlbum').addEventListener('click',()=>{close();onAlbum?.();});q('#psShoot').addEventListener('click',()=>take());
 bin.addEventListener('click',()=>{S.stickers.splice(S.pick,1);S.pick=-1;dirty=true;paint();});
 const count=()=>{q('#psAlbum span').textContent=Object.keys(kept().done).length+' of '+TASKS.length;};
 /* ---- fingers, mouse and keys ---- */
 const fingers=new Map();let grab=null,moved=0,downAt=0;const spot=e=>({x:(e.clientX-crop.x)/crop.w,y:(e.clientY-crop.y)/crop.h}),units=()=>S.stickers.map(s=>({...s,x:s.x*crop.w,y:s.y*crop.h,size:s.size*crop.h}));
 pad.addEventListener('contextmenu',e=>e.preventDefault());
 pad.addEventListener('pointerdown',e=>{if(!on||shot)return;e.preventDefault();try{pad.setPointerCapture(e.pointerId);}catch(_){}fingers.set(e.pointerId,{x:e.clientX,y:e.clientY,b:e.button||e.shiftKey?1:0});if(innerHeight<=500&&!S.shut&&S.tab!=='stick'){S.shut=true;paint();}if(fingers.size===1){moved=0;downAt=performance.now();const p=spot(e),i=hit(units(),p.x*crop.w,p.y*crop.h);grab=i>=0?{i}:null;if(i!==S.pick){S.pick=i;dirty=true;}}});
 pad.addEventListener('pointermove',e=>{const f=fingers.get(e.pointerId);if(!f||!on)return;const dx=e.clientX-f.x,dy=e.clientY-f.y;if(!dx&&!dy)return;moved+=Math.hypot(dx,dy);const l=[...fingers.values()];
  if(l.length===1){if(grab){const s=S.stickers[grab.i];if(s){s.x=clamp(s.x+dx/crop.w,0,1);s.y=clamp(s.y+dy/crop.h,0,1);dirty=true;}}else if(f.b)orbit.slide(dx,dy,innerHeight);else orbit.swing(dx,dy,innerHeight);}
  else{const o=l.find(k=>k!==f),a=Math.hypot(f.x-o.x,f.y-o.y),b=Math.hypot(e.clientX-o.x,e.clientY-o.y);if(grab){const s=S.stickers[grab.i];if(s&&a>4){s.size=clamp(s.size*b/a,.05,.7);s.turn+=Math.atan2(e.clientY-o.y,e.clientX-o.x)-Math.atan2(f.y-o.y,f.x-o.x);dirty=true;}}else{if(a>4)orbit.pinch(b/a);orbit.slide(dx/2,dy/2,innerHeight);}}
  f.x=e.clientX;f.y=e.clientY;});
 const up=e=>{const f=fingers.get(e.pointerId);if(!f)return;fingers.delete(e.pointerId);if(!fingers.size){if(moved<8&&!grab&&performance.now()-downAt<320&&e.type==='pointerup')pick(e.clientX,e.clientY);grab=null;}};for(const n of ['pointerup','pointercancel','lostpointercapture'])pad.addEventListener(n,up);
 pad.addEventListener('wheel',e=>{e.preventDefault();if(shot)return;const k=Math.exp(-clamp(e.deltaY*(e.deltaMode?18:1),-160,160)*.0016),s=S.stickers[S.pick];if(s){if(e.shiftKey)s.turn+=(k-1)*2;else s.size=clamp(s.size*k,.05,.7);dirty=true;}else orbit.pinch(k);},{passive:false});
 /** a tap on somebody: the camera turns to them */
 function pick(x,y){let best=null,d=110;for(const o of people()){const c=at(o);if(!c)continue;v.set(c[0],c[1],c[2]).project(cam);if(v.z>1)continue;const e=Math.hypot((v.x*.5+.5)*innerWidth-x,(-v.y*.5+.5)*innerHeight-y);if(e<d&&!(o.id==='both')){d=e;best=o;}}if(best&&best.id!==who?.id){choose(best.id);paint();}}
 const down=new Set();
 addEventListener('keydown',e=>{if(!on)return;const field=e.target?.closest?.('#psRoot input'),btn=e.target?.closest?.('#psRoot button'),c=e.code;if(c==='Tab'||field&&/^Arrow|Home|End|Page/.test(c)||e.metaKey||e.ctrlKey){e.stopImmediatePropagation();return;}
  if(btn&&(c==='Enter'||c==='Space')){e.stopImmediatePropagation();return;}e.stopImmediatePropagation();e.preventDefault();if(c==='Escape'){if(shot)drop();else close();return;}if(shot)return;if((c==='Space'||c==='Enter')&&!e.repeat)take();else if(c==='KeyH'&&!e.repeat){moment.hold(!moment.held);paint();}else down.add(c);},true);
 addEventListener('keyup',e=>{if(!on)return;down.delete(e.code);e.stopImmediatePropagation();},true);addEventListener('blur',()=>{down.clear();if(on&&moment.held)moment.creep(false);});
 function walk(dt){if(!down.size||shot)return;const k=n=>down.has(n)?1:0,s=(k('ShiftLeft')||k('ShiftRight')?5:1.800)*dt*clamp(orbit.want.dist/4,.4,3);orbit.walk((k('KeyW')-k('KeyS'))*s,(k('KeyD')-k('KeyA'))*s,(k('KeyE')-k('KeyQ'))*s);const t=(k('ArrowLeft')-k('ArrowRight')),u=(k('ArrowUp')-k('ArrowDown'));if(t||u)orbit.swing(t*dt*innerHeight*.5,u*dt*innerHeight*.35,innerHeight);if(k('Equal')||k('NumpadAdd'))orbit.pinch(1+dt);if(k('Minus')||k('NumpadSubtract'))orbit.pinch(1-dt);}
 /* ---- where the picture lies on the screen ---- */
 function lay(){const w=innerWidth,h=innerHeight,up=w<=700&&h>500,r=SHAPES.find(s=>s.id===S.shape).r,foot=S.shut||h<=620?h>500?74:60:202,area=up?{y:70,h:h-70-(tray.offsetHeight||150)-122}:{y:0,h:h-foot};let cw=w,ch=cw/r;if(ch>area.h){ch=area.h;cw=ch*r;}
  const c={x:(w-cw)/2,y:area.y+(area.h-ch)/2,w:cw,h:ch};if(Math.abs(c.x-crop.x)+Math.abs(c.y-crop.y)+Math.abs(c.w-crop.w)+Math.abs(c.h-crop.h)>.5){crop=c;dirty=true;cropEl.style.cssText='left:'+c.x+'px;top:'+c.y+'px;width:'+c.w+'px;height:'+c.h+'px';}}
 const aim=(x,y,w,h)=>{const W0=innerWidth,H0=innerHeight;cam.aspect=W0/H0;cam.setViewOffset(W0,H0,x,y,w,h);};
 let mats=new Map();const frame=(w,h)=>{if(!S.frame)return null;const key=S.frame+':'+w+'x'+h;if(mats.has(key))return mats.get(key);const i=(G.boutique?.items||[]).find(i=>i.id===S.frame);let m=null;try{m=i?matte(c=>G.boutique.frames.compose(c,i.make,{ranch:G.save.fresh()?.ranchName||'Meadowlark Ranch',date:new Date().toLocaleDateString(undefined,{day:'numeric',month:'long',year:'numeric'})}),w,h):edge(S.frame,w,h);}catch(e){console.warn('frame',e);}if(mats.size>2)mats=new Map();mats.set(key,m);return m;};
 function decorate(x,w,h,final){const f=frame(w,h);if(f)x.drawImage(f,0,0,w,h);S.stickers.forEach((s,i)=>{drawSticker(x,s.id,s.x*w,s.y*h,s.size*h,s.turn);});if(!final&&S.stickers[S.pick]){const s=S.stickers[S.pick],k=(STICKERS.find(q=>q.id===s.id)?.wide||1)*s.size*h*.56,m=s.size*h*.56;x.save();x.translate(s.x*w,s.y*h);x.rotate(s.turn);x.setLineDash([8,7]);x.lineWidth=2.500;x.strokeStyle='rgba(255,250,236,.95)';x.shadowColor='rgba(0,0,0,.6)';x.shadowBlur=4;x.strokeRect(-k,-m,k*2,m*2);x.restore();}}
 function overlay(){if(!dirty)return;dirty=false;const r=Math.min(2,devicePixelRatio||1),w=Math.max(1,Math.round(crop.w*r)),h=Math.max(1,Math.round(crop.h*r));over.width=w;over.height=h;decorate(over.getContext('2d'),w,h,false);const s=S.stickers[S.pick];bin.classList.toggle('on',!!s);if(s){bin.style.left=clamp(crop.x+s.x*crop.w+s.size*crop.h*.7+20,40,innerWidth-40)+'px';bin.style.top=clamp(crop.y+s.y*crop.h-s.size*crop.h*.6-10,40,innerHeight-190)+'px';}}
 /* ---- every frame ---- */
 let posed='',look=0;
 function tick(dt){if(!on)return;moment.tick(dt,cam);if(S.step>0&&(S.step-=dt)<=0){moment.hold(true);choose(G.onFoot?.on?'both':'horse');paint();}const p=moment.pose,k=(p?p.type+p.phase:'')+moment.held;if(k!==posed){posed=k;paint();}if(hintT>0&&(hintT-=dt)<=0)hint.classList.remove('on');}
 function camera(dt){
  if(!on)return false;walk(dt);if((sideT-=dt)<=0){sideT=.4;if(S.alone||aside.size)stepAside(S.alone);}look-=dt;const c=who&&(!moment.held||look<0)&&at(who);if(c){look=.3;if(last&&!moment.held)orbit.carry(c[0]-last[0],0,c[2]-last[2]);last=c;}
  lay();const o=orbit.step(dt);cam.position.set(...o.eye);cam.up.set(0,1,0);cam.lookAt(...o.at);if(o.roll)cam.rotateZ(o.roll);if(Math.abs(cam.fov-o.lens)>.001)cam.fov=o.lens;cam.zoom=1;aim(innerWidth/2-crop.x-crop.w/2,innerHeight/2-crop.y-crop.h/2,innerWidth,innerHeight);
  if(S.soft>.01){const [focus,deep]=reach();soft.set({amount:S.soft,focus,deep});}else soft.set({amount:0});overlay();return true;
 }
 /* ---- the photograph ---- */
 async function take(){
  if(!on||busy||shot)return null;busy=true;const R=G.renderer,C=G.composer,size=R.getSize(new T.Vector2()),ratio=R.getPixelRatio();try{
   const F=q('#psFlash');F.classList.remove('on');void F.offsetWidth;F.classList.add('on');try{G.beep?.(2100,900,.035,'square',.03);G.beep?.(1300,600,.05,'square',.026,.06);}catch(_){}
   G.photo?.ahead?.();const long=G.small?1920:2560,k=long/Math.max(crop.w,crop.h),w=Math.round(crop.w*k),h=Math.round(crop.h*k);
   R.setPixelRatio(1);C.setPixelRatio(1);R.setSize(w,h,false);C.setSize(w,h);aim(innerWidth/2-crop.w/2,innerHeight/2-crop.h/2,crop.w,crop.h);cam.updateMatrixWorld(true);reader.arm();C.render();
   const out=document.createElement('canvas');out.width=w;out.height=h;const x=out.getContext('2d');x.drawImage(R.domElement,0,0,w,h);const facts=report.read({camera:cam,shape:S.shape==='phone'?'tall':S.shape,look:S.look,frame:S.frame,soft:S.soft});decorate(x,w,h,true);
   R.setPixelRatio(ratio);C.setPixelRatio(ratio);R.setSize(size.x,size.y,false);C.setSize(size.x,size.y);aim(innerWidth/2-crop.x-crop.w/2,innerHeight/2-crop.y-crop.h/2,innerWidth,innerHeight);C.render();
   const got=finds(facts,kept().done),smaller=long=>{const c=document.createElement('canvas'),m=Math.min(1,long/Math.max(w,h)),y=(c.width=Math.round(w*m),c.height=Math.round(h*m),c.getContext('2d'));y.imageSmoothingQuality='high';y.drawImage(out,0,0,c.width,c.height);return c;},little=smaller(640),middle=smaller(1440);
   /* a browser writes the files when it finds the time, and a game leaves it little: nobody waits for that */
   const blob=c=>new Promise((r,no)=>c.toBlob(b=>b?r(b):no(Error('no file')),'image/jpeg',.92)),files=Promise.all([blob(out),blob(little),blob(middle)]).then(([big,small,pic])=>({big,small,pic}));const paid=await onPicture?.({facts,got:got.map(t=>t.id),files,little,w,h,shape:S.shape})||{};
   const s=shot={view:middle,big:null,file:null,got,paid,facts,w,h};s.ready=files.then(f=>{s.big=f.big;s.file=asFile(f.big);return s;});s.ready.catch(e=>console.error('photo file',e));if(on)print();return s;
  }catch(e){console.error('photo',e);G.toast('That picture did not work out. Please try once more.');return null;}finally{if(R.getPixelRatio()!==ratio||R.getSize(new T.Vector2()).x!==size.x){R.setPixelRatio(ratio);C.setPixelRatio(ratio);R.setSize(size.x,size.y,false);C.setSize(size.x,size.y);}busy=false;}
 }
 function print(){const s=shot,p=s.paid,share=canShare(asFile(new Blob(['x'])));
  shotEl.innerHTML='<div class="psPrint" role="dialog" aria-label="Your picture"><div class="psView"></div><div><h2>'+(s.got.length>1?s.got.length+' pictures for your albums!':s.got.length?'One for your album!':'A lovely picture')+'</h2>'+(s.got.length?'<ul class="psFound">'+s.got.map(t=>'<li><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg><span>'+esc(t.name)+'</span><b>+60</b></li>').join('')+'</ul>':'<p>It is in your album, under All pictures.</p>')+(p.full||[]).map(a=>'<p><b>'+esc(a.name)+': '+(a.half?'half full':'the whole album is full')+'!</b> +'+(a.half?4:10)+' gems</p>').join('')
   +'<div class="psDo"><button type="button" class="first" data-do="next">Next picture</button><button type="button" data-do="save">'+(share?'Save or share':'Save it')+'</button><button type="button" data-do="album">Albums</button></div></div></div>';s.view.setAttribute('role','img');s.view.setAttribute('aria-label','The picture you have just taken');shotEl.querySelector('.psView').replaceWith(s.view);shotEl.classList.add('on');setTimeout(()=>shotEl.querySelector('.first')?.focus({preventScroll:true}),30);}
 async function save(){const s=shot;if(!s)return;try{if(!s.file)await s.ready;}catch(e){G.toast('That picture could not be saved. Please take it once more.');return;}if(await handOver(s.file)==='saved')G.toast('The picture is in your downloads.');}
 shotEl.addEventListener('click',e=>{const b=e.target.closest('[data-do]');if(!b)return;const k=b.dataset.do;if(k==='save')save();else if(k==='next'){drop();count();paint();}else{close();onAlbum?.();}});
 addEventListener('resize',()=>{if(on){dirty=true;cam.aspect=innerWidth/innerHeight;}});
 return {open,close,tick,camera,take,choose,paint,get on(){return on;},get orbit(){return orbit;},get state(){return on?{...S,who:who?.id||null,crop:{...crop},held:moment.held,pose:moment.pose,shot:!!shot,found:shot?.got.map(t=>t.id)||[]}:null;},set(o){Object.assign(S,o);if(o.lens)orbit.zoom(o.lens);if(o.look)G.clubs?.applyFilter?.(o.look);dirty=true;paint();},moment,report:()=>{reader.arm();G.composer.render();return report.read({camera:cam,shape:S.shape,look:S.look,frame:S.frame,soft:S.soft});},people,get shot(){return shot;},root};
}
