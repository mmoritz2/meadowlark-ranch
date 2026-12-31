/* Feature package 'boutique' — New arrivals: 122 things to buy with coins and gems earned in play.
   The list is assets/boutique-catalog.mjs (shared data, no code). This file only connects each kind of
   item to the system that already owns that part of the game:
     decor     -> G.tables.DECOR_CAT + the Build panel's own placing, moving and refunds
     building  -> G.ranch.BUILDINGS on the land plots
     horse     -> G.mastery.ACC (owned in s.accInv, worn per horse in h.acc, seen by club mates)
     outfit    -> s.rider, through the wardrobe
     gear, collar, trail, frame, jumps -> s.boutique, drawn by the modules imported below
   Nothing here is random, timed or sold for real money, and nothing changes how fast a horse is.
   G.boutique = {items, cats, item, owned, worn, price, buy, use, off, place, row, wear}. */
import {BASIC_RIDING_TACK} from '../basic-riding-tack.mjs?v=starter-tack-2';
import {BOUTIQUE,GIFT_WEAR,BOUTIQUE_CATS,boutiqueItem,inBoutiqueCat,wearSlot} from '../boutique-catalog.mjs?v=sky-flights-1';
import {createBoutiqueKit} from '../boutique-kit.js?v=outfits-1';
import {registerBoutiqueDecor} from '../boutique-decor.js?v=ranch-alive-1';
import {createBoutiqueWear} from '../boutique-wear.js?v=sky-flights-1';
import {createBoutiqueTrails} from '../boutique-trails.js?v=sky-flights-1';
import {createBoutiqueFrames} from '../boutique-frames.js?v=boutique-1';
import {createKeepAsking,again} from '../keep-asking.mjs?v=kept-1';

export const id='boutique';
const RAR={Common:['#9a8770','#5c4c3a'],Uncommon:['#5fa86b','#2e6b39'],Rare:['#4a8fd4','#215a92'],Epic:['#9a6ae0','#5f3aa0'],Legendary:['#e0a93c','#8a6110']};
export function install(G){
 const THREE=G.THREE,W=G.world,S=G.save,M=G.money,T=G.tables,U=G.ui,art=W.ranchBuilderArt;
 const kit=createBoutiqueKit({THREE,anisotropy:8}),decor=registerBoutiqueDecor({art,kit});
 const scene=G.scene||W.scene,player=G.horse.player;
 const trails=createBoutiqueTrails({THREE,scene,kit,groundH:W.groundH}),frames=createBoutiqueFrames({kit}),wear=createBoutiqueWear({THREE,kit,G});
 const TACKY=slot=>slot==='pad'||slot==='bridle',gearOf=(h,slot)=>(h.gear&&h.gear[slot])||'';
 const byKind=k=>[...BOUTIQUE,...GIFT_WEAR].filter(i=>i.kind===k),toast=m=>G.toast(m);
 const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 S.ensure(s=>{const b=s.boutique=s.boutique||{};b.own=b.own||{};b.wear=b.wear||{};s.accInv=s.accInv||{};});

 /* ---- hand each kind to the system that runs it ---- */
 const ICON={lights:'🏮',garden:'🌷',pets:'🐾',holiday:'🎄',buildings:'🏡'};
 const money=i=>i.gems?{price:i.coins,gems:i.gems,pts:Math.round(i.coins/10)}:{price:i.coins},built=new Set();   // built: my buildings that are standing
 for(const i of byKind('decor'))T.DECOR_CAT[i.id]={label:i.name,emoji:ICON[i.cat]||'🪵',cat:i.cat==='garden'?'garden':i.cat==='pets'?'stable':'yard',...money(i),r:i.r,...(i.flat?{flat:true}:{}),boutique:true,blurb:i.desc,mk(){}};
 if(G.ranch&&G.ranch.BUILDINGS)for(const i of byKind('building'))G.ranch.BUILDINGS[i.id]={label:i.name,emoji:ICON.buildings,price:i.coins,pts:i.pts,r:0,precise:true,blurb:i.desc,boutique:true,mk:()=>{const m=art.create(i.id);if(m)built.add(m);return m;}};
 const HS=G.mastery&&G.mastery.HS;
 if(HS){
  for(const i of byKind('horse'))G.mastery.ACC.push({id:i.id,slot:i.slot,lbl:i.name,desc:i.desc,c:i.coins,col:i.col,col2:i.col2,boutique:true,...(i.up?{up:true}:{}),...(i.loose?{loose:true}:{}),...(i.wide?{wide:true}:{}),...(i.gift?{gift:i.gift}:{})});
  /* what other riders may see goes through the gate by id (safe-wire.mjs), so the gate has to know these ids too */
  const words=G.net&&G.net.words;if(words){words.add('horseWear',byKind('horse').map(i=>i.id));words.add('tack',byKind('horse').filter(i=>TACKY(i.slot)&&i.design).map(i=>i.id));}
  const accessory=HS.accessory,decor=HS.decor,hands=(rig,mount)=>({hairMeshes:()=>HS.hairMeshes(rig,mount),prepare:HS.prepareGeometry});
  HS.accessory=(def,rig,mount)=>{if(!def||!def.boutique){if(def&&rig?.profile?.akhalBody)try{const own=wear.house(def,rig,mount,hands(rig,mount));if(own)return own;}catch(e){console.warn('horse wear',def.slot,e);}return accessory(def,rig,mount);}if(TACKY(def.slot))return null;   // drawn by the game's own tack
   try{return wear.horse(boutiqueItem(def.id),rig,mount,hands(rig,mount));}
   catch(e){console.warn('boutique horse wear',def.id,e);return null;}};
  // plaits, bands, bows and knots of the grooming table, on the proud body
  HS.decor=(rig,mount,part,kind,col,hairCol)=>{if(rig?.profile?.akhalBody)try{const own=wear.hairdo(part,kind,col,rig,mount,hands(rig,mount));if(own!==undefined)return own;}catch(e){console.warn('horse hairdo',part,kind,e);}return decor(rig,mount,part,kind,col,hairCol);};
 }

 /* a pad or bridle from this shelf is worn over whatever the saddle room put on. It remembers which piece
    that was: pick a different one there and the new one shows, so nothing a player equips is ever hidden */
 const tackOn=(h,slot)=>!!(h&&h.acc&&h.acc[slot]&&((h.accGear&&h.accGear[slot])||'')===gearOf(h,slot)),pieces=new Map(),retack=()=>{if(G.tackCollectionModels)G.tackCollectionModels.refresh();};
 function dressTack(h,out){for(const slot of['pad','bridle']){if(!tackOn(h,slot))continue;const i=boutiqueItem(h.acc[slot]);if(!i||!i.design)continue;out[slot]=piece(i.id);}return out;}
 /* the pad or bridle behind an id, as the game's own tack is drawn: for the ridden horse, and for another rider's */
 const STARTER=new Map(Object.values(BASIC_RIDING_TACK).map(p=>[p.id,p]));   // a friend in the plain first tack is dressed by name, too
 function piece(id){if(STARTER.has(id))return STARTER.get(id);const i=boutiqueItem(id);if(!i||i.kind!=='horse'||!TACKY(i.slot)||!i.design)return null;let p=pieces.get(i.id);if(!p){p=Object.freeze({id:i.id,slot:i.slot,name:i.name,visualOnly:true,design:i.design});pieces.set(i.id,p);}return p;}

 /* ---- owning and using ---- */
 const fresh=()=>S.fresh()||{},rideIdx=()=>G.horse.rideIdx();
 /* everything has a coin price; a few also have one in gems, and the player picks. pay is 'gems' or nothing.
    On the shelf the coin button leads and the gem one stays quiet, so nobody is steered to the gems */
 const inGems=(i,pay)=>pay==='gems'&&i.gems>0,priceTxt=(i,pay)=>inGems(i,pay)?i.gems+' 💎':i.coins.toLocaleString('en-US')+' 🪙';
 const inShed=(i,s)=>i.kind==='decor'?(s.decorShed||[]).filter(d=>d.t===i.id).length:0;   // resting in the shed (ranch-shed.js): hers, and free to set down again
 const count=(i,s)=>i.kind==='decor'?(s.decor||[]).filter(d=>d.t===i.id).length:i.kind==='building'?Object.values((s.land&&s.land.b)||{}).filter(b=>b.t===i.id).length:0;
 function owned(id,s=fresh()){const i=boutiqueItem(id);if(!i)return false;if(i.kind==='decor'||i.kind==='building')return count(i,s)+inShed(i,s)>0;if(i.kind==='horse')return !!(s.accInv&&s.accInv[id]);return !!(s.boutique&&s.boutique.own[id]);}
 const outfitOn=(i,s)=>{const r=s.rider||{};return Object.keys(i.look).every(k=>String(r[k]||'').toLowerCase()===String(i.look[k]).toLowerCase());};
 function worn(id,s=fresh()){const i=boutiqueItem(id);if(!i)return false;if(i.kind==='horse'){const h=(s.horses||[])[rideIdx()];return !!(h&&h.acc&&h.acc[i.slot]===id)&&(!TACKY(i.slot)||tackOn(h,i.slot));}if(i.kind==='outfit')return outfitOn(i,s);const k=wearSlot(i);return !!(k&&s.boutique&&s.boutique.wear[k]===id);}
 function buy(id,quiet,pay){const i=boutiqueItem(id);if(!i)return false;if(i.gift){if(!quiet)toast(i.name+': '+forWhat(i));return false;}if(i.kind==='decor'||i.kind==='building')return place(id,pay);if(i.kind==='horse'){const ok=G.mastery.buyAcc(id);if(ok&&TACKY(i.slot))use(id,true);return ok;}
  let ok=false,msg='';S.sync(s=>{s.boutique=s.boutique||{own:{},wear:{}};if(s.boutique.own[id]){msg='You already have the '+i.name+'.';return;}if(inGems(i,pay)){if((s.gems||0)<i.gems){msg='You have '+(s.gems||0)+' of the '+i.gems+' 💎 for this.';return;}s.gems-=i.gems;}else{if((s.coins||0)<i.coins){msg='You have '+(s.coins||0).toLocaleString('en-US')+' of the '+i.coins.toLocaleString('en-US')+' 🪙 for this.';return;}s.coins-=i.coins;}s.boutique.own[id]=Date.now();ok=true;});
  if(ok){M.refreshWallet();G.sCoin();use(id,true);msg=i.name+' is yours.';}if(!quiet||!ok)toast(msg);return ok;}
 const forWhat=i=>'A gift '+i.gift;   // on the shelf, but never for money
 const cap=t=>t[0].toUpperCase()+t.slice(1),notFor=i=>i.kind==='horse'?G.mastery.unfit(G.horse.ridden(),i.slot,i):'';   // a dragon wears only what its body can carry: none is sold or put on that would not be seen
 function use(id,quiet){const i=boutiqueItem(id);if(!i||!owned(id))return false;if(notFor(i)){toast(i.name+': '+notFor(i)+'. Ride a horse to put it on.');return false;}if(i.kind==='horse'){const ok=G.mastery.wearAcc(i.slot,id);if(ok&&TACKY(i.slot)){let g='';S.sync(s=>{const h=s.horses[rideIdx()];g=gearOf(h,i.slot);h.accGear={...h.accGear,[i.slot]:g};});const live=G.horse.ridden();if(live)live.accGear={...live.accGear,[i.slot]:g};retack();}return ok;}
  if(i.kind==='outfit'){S.sync(s=>{s.rider=s.rider||{};if(!BOUTIQUE.some(o=>o.kind==='outfit'&&outfitOn(o,s)))s.boutique.before={outfit:s.rider.outfit||'riding',shirt:s.rider.shirt||null,pants:s.rider.pants||null,boots:s.rider.boots||null,helmet:s.rider.helmet||null};Object.assign(s.rider,i.look);});dress();}
  else{const k=wearSlot(i);if(!k)return false;S.sync(s=>{s.boutique.wear[k]=id;});apply();}
  if(!quiet){G.sChime&&G.sChime();toast(i.name+' on.');}return true;}
 function off(id){const i=boutiqueItem(id);if(!i)return false;if(i.kind==='horse'){const ok=G.mastery.wearAcc(i.slot,'off');if(TACKY(i.slot))retack();return ok;}if(i.kind==='outfit'){S.sync(s=>{Object.assign(s.rider,s.boutique.before||{outfit:'riding',shirt:null,pants:null,boots:null,helmet:null});});dress();return true;}const k=wearSlot(i);S.sync(s=>{if(s.boutique&&s.boutique.wear[k]===id)delete s.boutique.wear[k];});apply();return true;}
 function dress(){if(G.wardrobe)G.wardrobe.applyLocal();gearKey='';}   // through the wardrobe, which otherwise puts its remembered look straight back
 /* Some pieces are scanned models that are fetched the first time they are wanted. Nothing is paid for a piece that
    cannot be shown: a lost file is asked for again on the press, and if it still does not come the player is told so
    (the ranch builder's own Place button and placeAt() keep to the same rule). */
 const sorry=i=>toast('The '+i.name+' could not be fetched just now, so nothing was paid. Check the internet and try again in a little while.');
 const shelfOpen=()=>{const p=document.getElementById('shopPanel');return !!p&&p.getClientRects().length>0;};
 function begin(id,pay){G.ranchSys.startPlace(id,inGems(boutiqueItem(id),pay)?'gems':'');return G.ranchSys.build.type===id;}
 function place(id,pay){const i=boutiqueItem(id);if(!i)return false;if(i.kind==='building'){G.hidePanels&&G.hidePanels();U.openBuild();toast('Pick one of your plots under Land, then choose '+i.name+'.');return true;}
  /* it may come ten seconds later: by then the shelf can be closed and a race on, and nothing should open by itself */
  if(art.status(id)==='lost'){toast('Asking for the '+i.name+' again.');art.fetch(id).then(ok=>{if(!ok)sorry(i);else if(!G.ranchSys.build.type&&!G.course.get()&&shelfOpen())begin(id,pay);else toast('The '+i.name+' is here now. You can place it from New arrivals.');});return false;}
  const ok=begin(id,pay);if(ok&&art.status(id)!=='ready')art.fetch(id).then(here=>{const b=G.ranchSys.build;if(here||b.type!==id||b.moving)return;G.ranchSys.endBuild();sorry(i);});return ok;}
 /* a model that arrives after its piece was put down: the thing you bump into and the light on the grass change with it */
 art.onFill((g,type,ghost)=>{if(ghost)return;const o=((G.ranchSys&&G.ranchSys.decorObjs)||[]).find(o=>o.g===g);
  if(o&&!(T.DECOR_CAT[type]||{}).flat&&W.solidWorld){const n=W.solidWorld.register(g,{primitives:true});if(o.coll)o.coll.precise=n>0;}
  if(built.has(g)&&g.parent&&W.solidWorld)W.solidWorld.register(g.parent,{primitives:true});
  if(boutiqueItem(type))decor.drape(g,W.groundH);});

 /* ---- arena fences ---- */
 const fenceSets=new Map();
 function skinFence(g,type){for(const o of[...g.children])if(o.userData.bqFence)o.removeFromParent();for(const o of g.children)if(o.userData.bqHid){o.visible=true;delete o.userData.bqHid;}if(!type)return;for(const o of g.children)if(!o.isSprite&&o.visible){o.visible=false;o.userData.bqHid=true;}const f=art.create(type);if(f){const own=new THREE.Group();own.userData.bqFence=type;own.name='Arena fence '+type;own.add(f);g.add(own);}}   // its own holder: the piece inside is refilled, label and all, when the scanned models arrive
 function applyFences(type){const list=(G.course&&G.course.practiceJumps)||[];for(const j of list)if(j.g&&fenceSets.get(j.g)!==type){fenceSets.set(j.g,type);skinFence(j.g,type);}}
 G.on('courseStart',c=>{const type=(fresh().boutique||{wear:{}}).wear.jumps;if(!type||!c||c.race||c.dressage)return;for(const j of c.jumps||[])if(j.g&&!j.ring)skinFence(j.g,type);});

 /* ---- putting everything that is on, on ---- */
 let on={},gearKey='';
 function apply(){on={...((fresh().boutique||{}).wear||{})};trails.set(boutiqueItem(on.trail)?.make||null);applyFences(on.jumps||null);gearKey='';slow=1;}
 G.photoFrame=src=>{const i=boutiqueItem(on.frame);if(!i)return src;const s=fresh(),d=new Date();const out=frames.compose(src,i.make,{ranch:s.ranchName||'Meadowlark Ranch',date:d.toLocaleDateString(undefined,{day:'numeric',month:'long',year:'numeric'})});showPrint(out,i);return out;};
 let printT=0;
 function showPrint(cv,i){const now=performance.now();if(now-printT<1500)return;printT=now;let el=document.getElementById('bqPrint');if(!el){el=document.createElement('div');el.id='bqPrint';el.setAttribute('aria-hidden','true');el.style.cssText='position:fixed;left:50%;bottom:max(18px,env(safe-area-inset-bottom));z-index:60;pointer-events:none;transform:translate(-50%,12px);opacity:0;transition:opacity .3s,transform .3s;filter:drop-shadow(0 8px 18px rgba(20,12,6,.45))';document.body.appendChild(el);}
  const c=document.createElement('canvas');c.width=Math.min(640,cv.width);c.height=Math.round(c.width*cv.height/cv.width);c.getContext('2d').drawImage(cv,0,0,c.width,c.height);c.style.cssText='display:block;width:min(38vw,320px);height:auto;border-radius:3px';el.replaceChildren(c);const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;if(calm)el.style.transition='none';requestAnimationFrame(()=>{el.style.opacity='1';el.style.transform='translate(-50%,0)';});clearTimeout(showPrint.t);showPrint.t=setTimeout(()=>{el.style.opacity='0';el.style.transform=calm?'translate(-50%,0)':'translate(-50%,12px)';},3400);void i;}
 const calmQ=matchMedia('(prefers-reduced-motion: reduce)');let slow=0,laps=0;
 const pos={x:0,y:0,z:0,heading:0,speed:0,riding:true},smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
 G.on('tick',(dt,t)=>{
  pos.x=player.pos.x;pos.z=player.pos.z;pos.y=W.groundH(pos.x,pos.z)+(player.y||0);pos.heading=player.heading;pos.speed=player.speed;pos.riding=!player.onFoot;
  trails.tick(dt,t,pos,G.camera||G.cam&&G.cam.camera,calmQ.matches);
  slow+=dt;if(slow>.4){slow=0;const d=G.time.dayT(),elev=-12+66*(.5-.5*Math.cos(d*Math.PI*2));decor.setNight(1-smooth(-4,14,elev));if(++laps%5===0)layLight();
   const R=player.rider;try{gearKey=wear.rider(R,on,gearKey);}catch(e){if(!wear.warned){wear.warned=1;console.warn('boutique rider gear',e);}}
   try{wear.pets(G.pets&&G.pets.comps?G.pets.comps():[],on.collar);}catch(e){if(!wear.warnedPet){wear.warnedPet=1;console.warn('boutique collar',e);}}}
  if(!calmQ.matches)animate(dt,t);
 });
 /* lamplight follows the ground under each piece, and under a piece that was just moved */
 function layLight(){for(const o of(G.ranchSys&&G.ranchSys.decorObjs)||[])if(o.g&&(boutiqueItem(o.d.t)||decor.finished.has(o.d.t)))decor.drape(o.g,W.groundH);for(const m of built){if(m.parent&&m.parent.parent)decor.drape(m,W.groundH);else if(m.parent)built.delete(m);}}
 /* sails, water and flames that are standing near enough to see */
 let sails=[],sailT=0;
 function animate(dt,t){sailT-=dt;if(sailT<0){sailT=2;sails=[];for(const m of built)if(m.parent&&m.parent.parent)m.traverse(o=>{if(o.name==='Boutique | turning sails')sails.push(o);});}for(const o of sails)o.rotation.z+=dt*.55;decor.materials.flame.uniforms.time.value=t;wear.tick(dt,t);}

 /* ---- the shop shelf ---- */
 /* a picture that is lost on the way: a tied parcel stands in its place, and the picture slips in when it comes */
 const PARCEL='url("data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#e9dfc9"/><path d="M14 26h36v24a3 3 0 0 1-3 3H17a3 3 0 0 1-3-3z" fill="#cbb48c"/><path d="M11 19h42v8H11z" fill="#d9c49d"/><path d="M29 19h6v34h-6z" fill="#8a3a3a"/><path d="M32 19c-3-8-13-9-13-4 0 4 8 4 13 4zm0 0c3-8 13-9 13-4 0 4-8 4-13 4z" fill="none" stroke="#8a3a3a" stroke-width="3"/></svg>')+'")';
 const asker=createKeepAsking(),pics=new Map(),picOf=i=>pics.get(i.pic)?.value||i.pic;
 document.addEventListener('error',e=>{const im=e.target,pic=im&&im.dataset&&im.dataset.bqPic;if(!pic)return;im.style.visibility='hidden';const box=im.parentElement;if(box)box.style.setProperty('background',PARCEL+' center/cover','important');
  if(pics.has(pic))return;const job=asker.ask(n=>n===1?Promise.reject(new Error('the shelf did not get it')):new Promise((yes,no)=>{const t=new Image(),src=again(pic,n);t.onload=()=>yes(src);t.onerror=()=>no(new Error('did not arrive'));t.src=src;}));pics.set(pic,job);
  job.here.then(src=>{for(const q of document.querySelectorAll('img[data-bq-pic="'+pic+'"]')){q.style.visibility='';q.src=src;if(q.parentElement)q.parentElement.style.removeProperty('background');}});},true);
 let cat='all';
 function row(i,s){const have=owned(i.id,s),w=worn(i.id,s),n=count(i,s),shed=inShed(i,s),rar=RAR[i.rarity],coinsDo=(s.coins||0)>=i.coins,can=coinsDo||(!!i.gems&&(s.gems||0)>=i.gems),place1=i.kind==='decor'||i.kind==='building';
  const verb=place1?(i.kind==='building'?'Build':'Place'):'Buy',b=(op,txt,cls='',label='',pay='')=>'<button type="button" style="min-height:44px'+(pay?';background:transparent!important;color:#28443a!important;border:1px solid #b9c7b0!important;box-shadow:none!important':'')+'" class="'+cls+'" data-fx="bq:'+op+':'+i.id+(pay&&':'+pay)+'"'+(label?' aria-label="'+esc(label)+'"':'')+'>'+txt+'</button>';
  const act=i.gift&&!have?'<span class="sub" style="font-size:12px">'+esc(forWhat(i))+'</span>':notFor(i)&&!w?'<span class="sub" style="font-size:12px">'+cap(notFor(i))+'. '+(have?'Ride a horse to put it on.':'Ride a horse to buy it · '+priceTxt(i))+'</span>':have&&!place1?(w?b('off','Take off','',(i.kind==='trail'||i.kind==='frame'||i.kind==='jumps'?'Turn off ':'Take off ')+i.name):b('use',{outfit:'Wear',gear:'Wear',horse:'Put on',collar:'Put on'}[i.kind]||'Use','claimBtn','Use '+i.name)):shed?b('place','Set down · free','claimBtn','Set down '+i.name+' from the shed, free'):b(place1?'place':'buy',(place1?verb+' · ':'')+priceTxt(i),coinsDo?'claimBtn':'',verb+' '+i.name+' for '+i.coins+' coins')+(i.gems?b(place1?'place':'buy','or '+priceTxt(i,'gems'),'',verb+' '+i.name+' for '+i.gems+' gems','gems'):'');
  return '<div class="evrow s2-row'+(have?' done':'')+(!have&&!can&&!i.gift?' s2-cant':'')+'" data-s2="1" data-s2rar="'+i.rarity+'" data-bq="'+i.id+'" style="--rar:'+rar[0]+';--rar-ink:'+rar[1]+'"><span class="mk-thumb" style="aspect-ratio:1"><img class="mk-thumb-img" data-bq-pic="'+i.pic+'" src="'+picOf(i)+'" alt="" loading="lazy" decoding="async" width="128" height="128"></span><div class="s2-copy"><div class="s2-title"><b>'+esc(i.name)+'</b><span class="s2-rar">'+i.rarity+'</span></div><div class="s2-meta">'+esc(i.desc)+(n||shed?(n?' · '+n+' on your ranch':'')+(shed?' · '+shed+' in the shed':''):w?' · On now':have?' · Yours':'')+'</div></div><div class="s2-trail"><div class="s2-trail-row">'+act+'</div></div></div>';}
 function render(s){const list=BOUTIQUE.filter(i=>inBoutiqueCat(i,cat)),mine=BOUTIQUE.filter(i=>owned(i.id,s)).length;
  return '<section class="bq-root" aria-label="New arrivals" style="grid-column:1/-1"><p class="sub" style="font-size:12.5px;margin:0 0 6px">'+BOUTIQUE.filter(i=>!i.gift).length+' new things, and every one can be bought with coins you earn by playing. Everything stays on sale, holiday pieces too. You have '+mine+'.</p><div class="crow bq-cats" role="group" aria-label="Shelves" style="gap:6px;flex-wrap:wrap">'+BOUTIQUE_CATS.map(([k,l])=>'<button type="button" class="tabbtn'+(cat===k?' on':'')+'" aria-pressed="'+(cat===k)+'" style="min-height:44px" data-fx="bq:cat:'+k+'">'+l+'</button>').join('')+'</div></section>'+list.map(i=>row(i,s)).join('');}   // the rows stand in the panel itself, where the market lays them out as picture cards
 U.shopTab({id:'boutique',label:'🎁 New arrivals',pos:1,render});
 /* draw the shelf again after a press: the same place in the list, and the keyboard still on the same row */
 function redraw(id){const p=document.getElementById('shopPanel');if(!p||p.style.display==='none')return;const y=p.scrollTop;U.openShop('boutique');p.scrollTop=id?y:0;const b=p.querySelector(id?'[data-bq="'+id+'"] button':'.bq-cats .on');if(b)b.focus({preventScroll:true});}
 U.action('bq',a=>{const op=a[0],id=a[1],pay=a[2];if(op==='cat'){cat=BOUTIQUE_CATS.some(c=>c[0]===id)?id:'all';}
  else if(op==='place'){const i=boutiqueItem(id);if(i)G.askGems(inGems(i,pay)&&!inShed(i,fresh())?i.gems:0,'The '+i.name,()=>place(id,pay));return;}
  else if(op==='buy'){const i=boutiqueItem(id);if(!i)return;const go=()=>{if(buy(id,false,pay))redraw(id);};if(inGems(i,pay))G.askGems(i.gems,'The '+i.name,go);   // the same calm question as everywhere gems are spent
   else if(i.coins>=1500)U.confirm({title:'Buy '+i.name+'?',body:'This uses '+priceTxt(i)+' of what you have earned.',yes:'Buy',onYes:go});else go();return;}
  else if(op==='use')use(id);else if(op==='off')off(id);
  redraw(op==='cat'?null:id);});
 G.on('boot',()=>{apply();retack();});G.on('state',o=>{o.boutique={own:Object.keys((fresh().boutique||{own:{}}).own),wear:{...on},trail:trails.live()};});
 G.on('attachTack',()=>{gearKey='';});G.on('rebuild',()=>{gearKey='';});
 G.boutique={wearKit:()=>wear,dress:dressTack,piece,items:BOUTIQUE,cats:BOUTIQUE_CATS,item:boutiqueItem,owned,worn,buy,use,off,place,row,apply,render,open:c=>{if(c)cat=c;U.openShop('boutique');},wear,trails,frames,kit,decor};
}
