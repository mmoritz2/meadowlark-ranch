/* ============================================================================================
   Gifts of the high levels — a present for the horse itself at level 35, 40, 45 and 50.
   ============================================================================================
   35  a running braid, woven from its own mane (a dragon has no mane: a woven collar with a bell)
   40  a title of its own, shown beside the name
   45  a way of standing of its own: one hind leg at rest, the way horses stand when they feel safe
   50  a golden name plate at its stall in the barn row

   Kept on the horse, in the one save:
     h.lvGift  {35:when, 40:…}   what has been given; each gift is given once and never taken back
     h.title   'speed'|…|'none'  the title worn (none: put away)
     h.stand   'plain'           only when the rider switched the new way of standing off
     h.collar  true              a dragon wears the woven collar
   The braid itself is the ordinary mane style 'braid' (mastery-style.js), open to this horse for good.
   A horse that stood above these levels before the gifts existed gets them once, with one letter for
   the whole stable. Nothing here touches the pace, the jump or any prize. */
import {restingLegPose,lowHeadPose,standLayer} from './horse-stand.mjs?v=repairs-1';
import {createNeckBraid} from '../native-braid.mjs?v=repairs-1';
export const id='level-gifts';
export const LEVELS=[35,40,45,50];
export const TITLES={speed:'the Swift',stamina:'the Steadfast',jump:'the High Jumper',accel:'the Quick',agility:'the Nimble'};
const STATS=Object.keys(TITLES);

/* ---- the rules, without a picture ------------------------------------------------------- */
export function dueGifts(h){return !h||h.egg?[]:LEVELS.filter(l=>(h.level||1)>=l&&!h.lvGift?.[l]);}
/* The title that fits: the strongest stat. When several are equally strong the horse itself decides,
   so a stable full of champions is not a stable full of the same title. */
export function fittingTitle(h){
 const v=k=>Number(h?.stats?.[k])||0,best=Math.max(...STATS.map(v)),same=STATS.filter(k=>v(k)===best);
 let n=0;for(const c of String(h?.id??''))n=(n*31+c.charCodeAt(0))>>>0;
 return same[n%same.length];
}
export function titleOf(h){return h?.lvGift?.[40]&&TITLES[h.title]||'';}
export const restsLeg=h=>!!h?.lvGift?.[45]&&h.stand!=='plain';
export const hasGoldPlate=h=>!!h?.lvGift?.[50];
/* Gives every horse what it has earned and says what was new. Running it again gives nothing. */
export function giveGifts(s,now=Date.now()){
 const news=[];
 for(const h of s?.horses||[]){
  const due=dueGifts(h);if(!due.length)continue;
  h.lvGift=h.lvGift||{};for(const l of due)h.lvGift[l]=now;
  if(due.includes(40)&&!h.title)h.title=fittingTitle(h);
  news.push({id:h.id,name:h.name,level:h.level,gifts:due});
 }
 return news;
}
/* One letter for everything found at once, however many horses there are. */
export function giftLetter(news,now=Date.now()){
 if(!news.length)return null;
 const list=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' and '+a.at(-1),what={35:'a running braid',40:'a title',45:'a new way of standing',50:'a golden name plate'};
 const names=news.map(n=>n.name),many=news.length>1;
 return {id:'lvgift-'+news[0].id+'-'+news[0].gifts.join('')+'-'+now.toString(36),from:'Grandpa Wren',
  title:many?'🎁 Gifts for '+(names.length>3?names.length+' horses':list(names)):'🎁 A gift for '+names[0],
  body:(many?'Horses that have learned so much deserve something of their own. '+news.slice(0,8).map(n=>n.name+': '+list(n.gifts.map(l=>what[l]))).join('. ')+(news.length>8?'. And '+(news.length-8)+' more.':'.')
   :names[0]+' is level '+news[0].level+' now, and a horse that has learned so much deserves something of its own: '+list(news[0].gifts.map(l=>what[l]))+'.')
   +' You find them under 🐎 My Horses, or in Care under 🎁 Level gifts.'};
}

/* ---- the game ---------------------------------------------------------------------------- */
export function install(G){
 const THREE=G.THREE,S=G.save,$=G.$,toast=G.toast,esc=v=>String(v??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const H=G.horse,RIG=()=>H.RIG?.(),live=()=>H.myHorses||[],ridden=()=>live()[H.rideIdx()];
 const COPY=['lvGift','title','stand','collar','hair'];
 const dragonBody=h=>{const p=H.breedModels?.profile?.(h?.breed);return !!h?.dragon||!!p?.nativeDragon;};
 // the live herd is a copy of the save: keep the few fields of this package in step
 function mirror(s=S.fresh()){for(const h of s?.horses||[]){const m=live().find(x=>x.id===h.id);if(m)for(const k of COPY){if(h[k]===undefined)delete m[k];else m[k]=h[k];}}}
 function settle({quiet=false}={}){
  const s=S.fresh();if(!s?.horses?.some(h=>dueGifts(h).length))return [];
  let news=[];
  S.sync(v=>{news=giveGifts(v);const letter=giftLetter(news);if(!letter)return;v.inbox=v.inbox||[];if(!v.inbox.some(x=>x.id===letter.id))v.inbox.push({t:Date.now(),r:null,open:null,claimed:false,...letter});});
  if(!news.length)return news;
  mirror();look();
  const say=()=>{toast(news.length===1?'🎁 '+news[0].name+' has a gift for reaching level '+news[0].gifts.at(-1)+'. Look under 🎁 Level gifts!':'🎁 '+news.length+' of your horses have gifts for their high levels. The letter is in your 📬 inbox.');try{G.sChime();}catch(e){}};
  if(quiet)setTimeout(()=>{if(G.ui.canAnnounce())say();},7000);else say();
  try{G.money.refreshWallet();}catch(e){}
  return news;
 }
 function change(id,fn){let ok=false;S.sync(s=>{const h=(s.horses||[]).find(x=>String(x.id)===String(id));if(h)ok=fn(h)!==false;});if(ok){mirror();look();G.ui.rerender('giftsPanel');}return ok;}

 /* ---- how it looks on the horses ---- */
 const stands=new WeakMap(),poses=new Map(),collars=new WeakMap();
 function poseFor(h,rig){
  const key=rig.key||h.breed;if(poses.has(key))return poses.get(key);
  const asset=H.breedModels?.get?.(key)||H.breedModels?.get?.(h.breed);if(!asset?.nativeRoot)return null;
  let pose=null;try{pose=restingLegPose({THREE,root:asset.nativeRoot,body:asset.skin})||lowHeadPose({THREE,root:asset.nativeRoot,headBone:asset.profile.nativeHeadBone});}catch(e){console.warn('way of standing',key,e);}
  poses.set(key,pose);return pose;
 }
 function stand(rig,h,dt){
  const motion=rig?.heroMotion;if(!motion||!rig.nativeRoot)return;
  let entry=stands.get(rig);const on=restsLeg(h);
  if(entry&&(!on||entry.motion!==motion)){entry.layer.release();stands.delete(rig);entry=null;}
  if(!on)return;
  if(!entry){const pose=poseFor(h,rig);if(!pose)return;const layer=standLayer({THREE,root:rig.nativeRoot,pose});if(!layer)return;stands.set(rig,entry={layer,motion});}
  const quiet=motion.mode==='stand'&&!motion.action&&!motion.blocksTravel&&!rig.nativeFlying&&!rig.nativeTurningInPlace;
  entry.layer.update(dt,quiet);
 }
 function collar(rig,h){
  const body=rig?.skin;if(!body)return;   // the ridden rig is one object for every horse: the body is what a collar belongs to
  const want=!!(h?.lvGift?.[35]&&h.collar&&dragonBody(h)&&rig.profile?.nativeDragon),had=collars.get(body);
  if(want===!!had)return;
  if(had){had.dispose?.();collars.delete(body);return;}
  let made=null;try{made=createNeckBraid({THREE,rig,headBone:rig.profile.nativeHeadBone});}catch(e){console.warn('woven collar',e);}
  collars.set(body,made||{});
 }
 const near=()=>{const out=[];const r=RIG(),h=ridden();if(r?.ready&&h)out.push([r,h]);for(const e of [...(H.herd?.()||[]),...(G.ranchSys?.barnHorses?.()||[])])if(e?.rig?.skin&&live()[e.idx])out.push([e.rig,live()[e.idx]]);return out;};
 function look(){for(const [rig,h] of near())collar(rig,h);titleLine();}

 /* ---- the title beside the name ---- */
 function titleLine(){
  const line=document.querySelector('#scInfo .mk-hud-name')||null,h=ridden(),text=titleOf(h);
  let el=$('lvTitle');if(!text){el?.remove();return;}
  if(!line)return;if(!el){el=document.createElement('div');el.id='lvTitle';line.after(el);}
  if(el.textContent!==text)el.textContent=text;
 }
 const css=document.createElement('style');css.textContent='#lvTitle{font:600 12.5px/1.25 inherit;font-style:italic;opacity:.92;margin:-1px 0 2px;letter-spacing:.01em}'
  +'#giftsPanel .lgRow{display:flex;gap:12px;align-items:flex-start;padding:10px 0;border-top:1px solid rgba(120,90,50,.18)}#giftsPanel .lgRow:first-of-type{border-top:0}'
  +'#giftsPanel .lgRow>i{font-style:normal;font-size:26px;line-height:1.1;width:34px;text-align:center;flex:none}#giftsPanel .lgRow b{display:block;font-size:15px}#giftsPanel .lgRow p{margin:2px 0 6px;font-size:13.5px;line-height:1.4}'
  +'#giftsPanel .lgRow.shut{opacity:.72}#giftsPanel .lgRow button{min-height:38px;margin:0 6px 6px 0}';document.head.appendChild(css);

 /* ---- the golden plate in the barn row ---- */
 let plates=null,plateKey='';
 function clearPlates(){if(!plates)return;plates.traverse(o=>{if(!o.isMesh)return;o.geometry.dispose();for(const m of [].concat(o.material)){m.map?.dispose();m.dispose();}});plates.removeFromParent();plates=null;}
 function goldPlate(name,title){
  const w=1024,h=256,cv=document.createElement('canvas');cv.width=w;cv.height=h;const c=cv.getContext('2d'),base=c.createLinearGradient(0,0,w,h);
  for(const [t,col] of [[0,'#e9c568'],[.3,'#fbe7a4'],[.5,'#d9ac45'],[.72,'#f6dc8d'],[1,'#c9993a']])base.addColorStop(t,col);c.fillStyle=base;c.fillRect(0,0,w,h);
  c.globalAlpha=.10;for(let i=0;i<150;i++){c.fillStyle=i%2?'#fff7da':'#7a5412';c.fillRect(0,(i*73)%h,w,1);}c.globalAlpha=1;
  c.strokeStyle='#8a5f18';c.lineWidth=7;c.strokeRect(24,24,w-48,h-48);c.strokeStyle='rgba(255,246,214,.75)';c.lineWidth=3;c.strokeRect(31,31,w-62,h-62);
  for(const [x,y] of [[50,50],[w-50,50],[50,h-50],[w-50,h-50]]){c.fillStyle='#8a5f18';c.beginPath();c.arc(x,y,10,0,7);c.fill();c.fillStyle='#fff0bd';c.beginPath();c.arc(x-2,y-3,5,0,7);c.fill();}
  const write=(text,y,size,weight)=>{let f=size;do{c.font=weight+' '+f+'px Georgia,"Times New Roman",serif';f-=4;}while(c.measureText(text).width>w-170&&f>30);c.textAlign='center';c.textBaseline='middle';c.fillStyle='rgba(255,248,220,.85)';c.fillText(text,w/2+1.5,y+3);c.fillStyle='#4a2f08';c.fillText(text,w/2,y);};
  write(name,title?104:128,118,'700');if(title)write(title,186,56,'italic 400');
  const map=new THREE.CanvasTexture(cv);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;
  const gold=new THREE.MeshStandardMaterial({color:'#c99a3c',roughness:.38,metalness:.72}),face=new THREE.MeshStandardMaterial({map,roughness:.42,metalness:.35});
  const g=new THREE.Mesh(new THREE.BoxGeometry(1.34,.335,.022),[gold,gold,gold,gold,face,gold]);g.name='Golden name plate';g.castShadow=true;g.receiveShadow=true;return g;
 }
 function barnPlates(){
  const R=G.ranchSys;if(!R?.barnHorses)return;const list=live(),here=R.barnHorses(),taken=here.length,spots=[];
  for(let k=0;k<here.length;k++)if(hasGoldPlate(list[here[k].idx]))spots.push([k,list[here[k].idx]]);
  // a champion that is out with you, or at grass, keeps the next free stall
  let free=taken;const ride=ridden();for(const h of [ride,...list.filter(h=>h!==ride)])if(h&&hasGoldPlate(h)&&!here.some(b=>list[b.idx]===h)&&free<R.BARN_ROW.n)spots.push([free++,h]);
  const barn=spots.length?R.buildBarnRow():null,key=spots.length?barn.g.uuid+JSON.stringify(spots.map(([k,h])=>[k,h.id,h.name,titleOf(h)])):'';
  if(key===plateKey)return;plateKey=key;clearPlates();if(!spots.length)return;
  plates=new THREE.Group();plates.name='Golden name plates';
  for(const [k,h] of spots){const z=R.BARN_ROW.z0+k*R.BARN_ROW.step,m=goldPlate(h.name,titleOf(h));m.position.set(-1.075,2.46+G.world.groundH(R.BARN_ROW.x,z)-G.world.groundH(R.BARN_ROW.x,R.BARN_ROW.z0),z);m.rotation.y=-Math.PI/2;plates.add(m);}
  barn.g.add(plates);
  // the wooden sign of the same horse steps aside for the golden one
  for(const o of barn.g.children)if(o.isSprite&&o.position.y<3)o.visible=!spots.some(([k])=>Math.abs(o.position.z-(R.BARN_ROW.z0+k*R.BARN_ROW.step))<.5);
 }

 /* ---- the page ---- */
 let shown=null;
 const panelHorse=s=>(s?.horses||[]).find(h=>h.id===shown)||s?.horses?.[H.rideIdx()];
 const act=(what,label,on)=>'<button data-fx="gift:'+what+'"'+(on?' class="claimBtn"':'')+'>'+label+'</button>';
 function page(p,s){
  const h=panelHorse(s);if(!h)return '<div class="ph">🎁 Level gifts</div><span>No horse yet.</span>';
  const lv=h.level||1,n=esc(h.name),dragon=dragonBody(h),got=l=>!!h.lvGift?.[l],row=(l,icon,title,text,buttons)=>'<div class="lgRow'+(got(l)?'':' shut')+'"><i>'+(got(l)?icon:'🔒')+'</i><div><b>Level '+l+' · '+title+'</b><p>'+text+'</p>'+(got(l)?buttons||'':'<p>'+n+' is level '+lv+' now.</p>')+'</div></div>';
  const braided=h.hair?.mane==='braid',rests=h.stand!=='plain';
  let x='<div class="ph">🎁 Level gifts · '+n+' <span class="chip">Lv '+lv+'</span><button data-fx="close:giftsPanel" style="margin-left:auto">✖</button></div>';
  x+=dragon?row(35,'🧶','A woven collar','A dragon has no mane to braid, so this braid goes round the neck, with a small golden bell.',act('collar',h.collar?'Take it off':'Put it on',!h.collar))
   :row(35,'🧶','A running braid','Three strands of '+n+'\'s own mane, woven along the neck.',act('braid',braided?'Let the mane fall loose':'Weave it now',!braided));
  x+=row(40,'🏷️','A title','People say it after the name: <b style="display:inline">'+n+(titleOf(h)?' '+titleOf(h):'')+'</b>.',STATS.map(k=>act('title:'+k,TITLES[k],h.title===k)).join('')+act('title:none','No title',!TITLES[h.title]));
  x+=row(45,'🐎','A way of standing',dragon?'Stand still for a moment, and '+n+' lowers the head and rests.':'Stand still for a moment, and '+n+' rests one hind leg, with only the tip of the hoof on the ground. Horses do this when they feel safe.',act('stand',rests?'Stand as before':'Rest like this again',!rests));
  x+=row(50,'🏅','A golden name plate','It hangs at '+n+'\'s own stall in the barn row, by the fence of your ranch.');
  return x;
 }
 G.ui.panel({id:'giftsPanel',title:'🎁 Level gifts',render:page});
 function open(horseId){shown=horseId??null;settle();G.ui.open('giftsPanel');}
 G.ui.action('gift',a=>{
  const what=a[0];if(what==='open'){open(a[1]===undefined?null:live().find(h=>String(h.id)===a[1])?.id);return;}
  const h=panelHorse(S.fresh());if(!h)return;
  if(what==='braid'&&h.lvGift?.[35]){const on=h.hair?.mane!=='braid';if(change(h.id,x=>{x.hair=x.hair||{mane:'natural',tail:'natural'};x.hair.mane=on?'braid':'natural';})){try{H.applyCoat();H.hairColour();}catch(e){}toast(on?'🧶 '+h.name+' wears a running braid.':'🧶 '+h.name+' shakes the mane loose.');}}
  if(what==='collar'&&h.lvGift?.[35])change(h.id,x=>{if(x.collar)delete x.collar;else x.collar=true;});
  if(what==='title'&&h.lvGift?.[40]&&(TITLES[a[1]]||a[1]==='none'))change(h.id,x=>{x.title=a[1];});
  if(what==='stand'&&h.lvGift?.[45])change(h.id,x=>{if(x.stand==='plain')delete x.stand;else x.stand='plain';});
 });
 // the Horses screen asks for one more line per horse
 G.on('horseLines',h=>{const n=LEVELS.filter(l=>h.lvGift?.[l]).length;return n?'<div class="shs-line">'+(titleOf(h)?'<b>'+esc(titleOf(h))+'</b> ':'')+'<button class="se-cream" data-lvgift="'+esc(h.id)+'">🎁 Level gifts</button></div>':'';});
 document.addEventListener('click',e=>{const b=e.target.closest?.('[data-lvgift]');if(!b)return;e.preventDefault();e.stopPropagation();const h=live().find(x=>String(x.id)===b.dataset.lvgift);G.hidePanels();open(h?.id);},true);
 G.ui.careSection((s,h)=>{const n=LEVELS.filter(l=>h.lvGift?.[l]).length,next=LEVELS.find(l=>!h.lvGift?.[l]);return '<div class="crow" style="gap:6px;flex-wrap:wrap"><span class="lbl" style="font-size:11px">Gifts</span><button data-fx="gift:open">🎁 Level gifts '+n+'/4</button>'+(next?'<span style="font-size:11px;color:#8c7a63">next at level '+next+'</span>':'')+'</div>';});
 G.ui.stableRow(h=>titleOf(h)?'<span class="badge" title="A title of its own">'+esc(titleOf(h))+'</span>':'');

 /* ---- when ---- */
 let slow=0;
 G.on('boot',()=>{settle({quiet:true});mirror();});
 G.on('interval30',()=>{settle();});
 G.on('rebuild',()=>{mirror();look();});
 G.on('attachTack',()=>look());
 G.on('tick',dt=>{
  for(const [rig,h] of near())stand(rig,h,dt);
  slow+=dt;if(slow<1.2)return;slow=0;
  if(live().some(h=>dueGifts(h).length))settle();
  look();barnPlates();
 });
 G.on('state',o=>{const h=ridden();o.levelGifts={given:LEVELS.filter(l=>h?.lvGift?.[l]),title:titleOf(h),braid:h?.hair?.mane==='braid',collar:!!h?.collar,resting:+(stands.get(RIG())?.layer.weight||0).toFixed(2),plates:plates?.children.length||0};});
 G.levelGifts={settle,open,titleOf,dueGifts,pose:()=>poses.get(RIG()?.key||ridden()?.breed)?.report||null};
}
