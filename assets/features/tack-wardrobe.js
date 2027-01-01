/* Feature package 'tack-wardrobe'. Owned by that package: edit only this file and the inline hot spots
   assigned to it (the tack data block, the Tack tab, riderSeat / driveRider / attachTack / riderMaterial).
   See index.js for the contract. Nothing runs at import time.

   What lives here: the rider creator (body, name, hairstyle, skin, starter clothes), the Outfit tab
   as a wardrobe (clothing unlocked with ✨ dust, live recolour without a rebuild, helmet off, boots,
   hairstyles as real meshes on the head bone), the Season Store (outfits and a Western tack set for
   🎟️ season tokens), the prestige set with a 👑 badge other riders see, Bo the Saddler with the two
   tack tutorial missions, the tack dailies and achievements, and the /pos fields that let club mates
   see all of it, plus the week's top Merit Stars milestone (a Legendary piece: the leaderboard
   exclusive). The tack economy itself (rarity patterns, names, 26 sets, upgrades, toolkits, merge
   and strip, market stall, English/Western saddles and headstalls) is inline in ranch3d.html
   because the boot pass pays tack rewards before any package installs. */
import {createPictureKeeper} from '../picture-press.mjs?v=hair-cuts-1';
import {paintPictures} from '../picture-painter.mjs?v=quick-colours-1';
import {ownsItsObjects} from '../drawn-once.mjs?v=phone-memory-1';
import {smallMemory} from '../small-memory.mjs?v=light-1';
import {buildHair} from '../rider-hair.js?v=character-polish-20261009';   // the old sculpt's hair, for the fallback rider only
import {RIDER_HAIR,RIDER_OUTFITS,RIDER_EYES,riderHairId} from '../rider-model.js?v=light-1';
import {isLockStyle,lockFile,moveHair} from '../rider-locks.mjs?v=1';
import {WIND,HEADING} from '../weather/wind.mjs?v=1';
import {outfitPalette} from '../rider-clothes.js?v=rider-level-1';
import {setClubJacket,lightJackets} from '../rider-club-jacket.js?v=1';
import {RIDER_ACCESSORIES,accessoryFit,accessoryId} from '../rider-accessories.js?v=brumby-1';
export const id='tack-wardrobe';
export function install(G){
 const {$,toast,THREE}=G;
 const DEF_SHIRT='#3d4a6e', DEF_PANTS='#cfc6ae';
 /* ---- wardrobe: every wearable colour, free or unlocked with dust ---------------------- */
 const WARDROBE=[
  {id:'shirt_tan',slot:'shirt',label:'Tan work shirt',col:'#c98c5a',cost:0},{id:'shirt_red',slot:'shirt',label:'Barn red shirt',col:'#b34a4a',cost:0},
  {id:'shirt_blue',slot:'shirt',label:'Creek blue shirt',col:'#4a7ab3',cost:0},{id:'shirt_green',slot:'shirt',label:'Meadow green shirt',col:'#5a9a5a',cost:0},
  {id:'shirt_plum',slot:'shirt',label:'Plum shirt',col:'#8a5ab3',cost:0},{id:'shirt_cream',slot:'shirt',label:'Cream show shirt',col:'#e8d9b8',cost:0},
  {id:'shirt_rose',slot:'shirt',label:'Rose show shirt',col:'#d9527a',cost:3},{id:'shirt_forest',slot:'shirt',label:'Forest hunt coat',col:'#2f5d3a',cost:3},
  {id:'shirt_sun',slot:'shirt',label:'Sunflower blouse',col:'#f2c14e',cost:4},{id:'shirt_night',slot:'shirt',label:'Midnight tailcoat',col:'#1b1f3a',cost:5},
  {id:'shirt_plaid',slot:'shirt',label:'Ranch-hand plaid',col:'#b5651d',cost:4},
  {id:'pants_brown',slot:'pants',label:'Brown breeches',col:'#4a4338',cost:0},{id:'pants_navy',slot:'pants',label:'Navy breeches',col:'#2e3a52',cost:0},
  {id:'pants_tan',slot:'pants',label:'Tan jeans',col:'#6b4a2e',cost:0},{id:'pants_char',slot:'pants',label:'Charcoal breeches',col:'#3a3a3a',cost:0},
  {id:'pants_white',slot:'pants',label:'White show breeches',col:'#f0ece0',cost:4},{id:'pants_chaps',slot:'pants',label:'Canyon chaps',col:'#5a3b22',cost:4},
  {id:'pants_sky',slot:'pants',label:'Sky breeches',col:'#7fa7d6',cost:5},
  {id:'helm_black',slot:'helmet',label:'Black velvet helmet',col:'#2e2e38',cost:0},{id:'helm_purple',slot:'helmet',label:'Plum helmet',col:'#7d3c98',cost:0},
  {id:'helm_rust',slot:'helmet',label:'Rust helmet',col:'#b3622f',cost:0},{id:'helm_white',slot:'helmet',label:'White helmet',col:'#e8e8e8',cost:0},
  {id:'helm_blue',slot:'helmet',label:'Lake blue helmet',col:'#2e86c1',cost:0},{id:'helm_none',slot:'helmet',label:'Bare head',col:'none',cost:0},
  {id:'helm_gold',slot:'helmet',label:'Gold helmet',col:'#d4af37',cost:6},{id:'helm_rose',slot:'helmet',label:'Rose helmet',col:'#e8a0c8',cost:3},
  {id:'skin_1',slot:'skin',label:'Fair',col:'#f0c8a8',cost:0},{id:'skin_2',slot:'skin',label:'Warm',col:'#e3a37d',cost:0},{id:'skin_3',slot:'skin',label:'Tan',col:'#c98a62',cost:0},
  {id:'skin_4',slot:'skin',label:'Brown',col:'#a06a48',cost:0},{id:'skin_5',slot:'skin',label:'Deep',col:'#6b4530',cost:0},
  {id:'hair_black',slot:'hair',label:'Black',col:'#1e140e',cost:0},{id:'hair_brown',slot:'hair',label:'Brown',col:'#4a2e1c',cost:0},{id:'hair_auburn',slot:'hair',label:'Auburn',col:'#8a4a25',cost:0},
  {id:'hair_blonde',slot:'hair',label:'Blonde',col:'#d9a85c',cost:0},{id:'hair_red',slot:'hair',label:'Red',col:'#b3402a',cost:0},{id:'hair_grey',slot:'hair',label:'Grey',col:'#c8c8d0',cost:0},
  {id:'hair_pink',slot:'hair',label:'Pink',col:'#e8a0c8',cost:0},{id:'hair_blue',slot:'hair',label:'Blue',col:'#6a8fd0',cost:0},
  {id:'hair_silver',slot:'hair',label:'Silver',col:'#dfe3ea',cost:5},{id:'hair_copper',slot:'hair',label:'Copper',col:'#c8642a',cost:3},{id:'hair_lilac',slot:'hair',label:'Lilac',col:'#b892d6',cost:4},
  {id:'boot_tan',slot:'boots',label:'Tan field boots',col:'#8a5a2b',cost:0},{id:'boot_black',slot:'boots',label:'Black dress boots',col:'#1a1a1a',cost:2},
  {id:'boot_red',slot:'boots',label:'Red cowgirl boots',col:'#a8322a',cost:4},{id:'boot_ox',slot:'boots',label:'Oxblood boots',col:'#5a1e1e',cost:3},{id:'boot_cream',slot:'boots',label:'Cream boots',col:'#e6dcc6',cost:3},
 ];
 for(const [id,label,col] of [['espresso','Espresso','#2b1d18'],['chestnut','Chestnut','#68422d'],['mocha','Mocha','#765a46'],
  ['ash','Ash brown','#817365'],['honey','Honey blonde','#bb9158'],['sand','Sandy blonde','#c4b18c'],['strawberry','Strawberry blonde','#c78a5e'],
  ['platinum','Platinum','#e5dcc5'],['saltpepper','Salt & pepper','#777572']])WARDROBE.push({id:'hair_natural_'+id,slot:'hair',label,col,cost:0});
 for(const [id,label,col] of [['porcelain','Cool fair','#efd5c1'],['peach','Peach','#e8b598'],['olive','Golden olive','#bd936d'],
  ['umber','Warm brown','#875336'],['ebony','Rich deep','#4d3027']])WARDROBE.push({id:'skin_natural_'+id,slot:'skin',label,col,cost:0});
 /* Everyday dyes are free; existing dust and seasonal rewards keep their ownership. */
 const EVERYDAY_COLOURS=[['ink','Ink','#202633'],['navy','Midnight navy','#3d4a6e'],['oat','Oat','#cfc6ae'],['saddle','Saddle brown','#3b2a14'],
  ['indigo','Washed indigo','#435f80'],['pine','Pine','#365447'],['teal','Sea glass','#659c99'],['rose','Dusty rose','#d48796'],
  ['clay','Terracotta','#b88064'],['sage','Soft sage','#a5b7a1'],['ochre','Golden ochre','#e2b857'],['canvas','Canvas','#bb9155'],
  ['ivory','Warm ivory','#eee5d3'],['lilac','Heather','#aa9cbc'],['rust','Cinnamon','#9e523d'],['sky','Morning blue','#95bad2']];
 for(const slot of ['shirt','pants','boots','helmet'])for(const [id,label,col] of EVERYDAY_COLOURS){
  if(!WARDROBE.some(it=>it.slot===slot&&it.col===col))WARDROBE.push({id:slot+'_everyday_'+id,slot,label,col,cost:0});
 }
 const SLOT_LBL={shirt:'👕 Shirt',pants:'👖 Pants',helmet:'⛑️ Helmet',boots:'👢 Boots',hair:'💇 Hair colour',skin:'🖐️ Skin'};
 const SLOTS=['shirt','pants','helmet','boots','hair','skin'];
 /* the rider's hairstyles (assets/rider-model.js): the pack's own, plus the drawn-back styles and curls built
    there for her head */
 const HAIRSTYLES=RIDER_HAIR.map(h=>({id:h.id,label:h.label,body:h.body}));
 /* Her grown styles (assets/rider-locks.mjs) are files of a megabyte each: their little pictures are made beforehand
    (tools/rider-hair/pictures.cjs), so the page of hairstyles loads only the one that is chosen. */
 const grown=(id,body)=>body!=='m'&&isLockStyle(id),hairPicture=id=>new URL('../textures/rider-hair/'+id+'.webp?v=1',import.meta.url).href;
 const air={x:0,z:0};
 G.on('lighting',dt=>{const b=WIND.blow.value*7;air.x=HEADING[0]*b;air.z=HEADING[1]*b;moveHair(dt,G.camera?.position,air);});
 const OUTFITS=RIDER_OUTFITS, EYES=RIDER_EYES;
 if(G.small)lightJackets();
 /** my club, or null while I ride for myself: the club jacket belongs to its members */
 const myClub=()=>{const i=G.clubs?.identity?.();return i?.code&&!i.canCreate?i:null;},CLUB_FIRST='The club jacket comes with a club. Make your own in the Clubhouse, or join a friend’s.';
 const known=G.net?.words;known?.add('riderHair',RIDER_HAIR.map(h=>h.id));known?.add('outfit',OUTFITS.map(o=>o.id));known?.add('eyes',EYES.map(e=>e.id));known?.add('riderWear',Object.values(RIDER_ACCESSORIES).flat().map(a=>a.id));   // looks other riders may see
 const displayOutfit=(o,body)=>body!=='m'&&o.id==='riding'?{...o,label:'Scarf and jeans',desc:'A scarf top, fitted jeans and lace-up shoes.'}:o;
 const BODIES=[['f','👧 Cowgirl'],['m','👦 Cowboy']];
 const RIDER_NAMES=['Wren','Juniper','Sage','Rowan','Hazel','Finch','Marlow','Tess','Cody','Ellis','Piper','Lark','Reed','Quinn','Bryn','Ash','Fern','Milo','Nell','Otis',
  'Rosa','Sam','Tally','Indie','Jesse','Kit','Lou','Mack','Nico','Opal','Pip','Remy','Sky','Toby','Una','Vale','Wyatt','Ziggy','Clem','Dune'].filter(n=>!G.net?.isPublicName||G.net.isPublicName(n));   // offer the ones other riders read the same way
 /* ---- season store: themed outfits per season, priced in 🎟️ tokens ------------------- */
 const SEASON_OUTFITS={
  bloom:[{id:'bloom_shirt',slot:'shirt',label:'Blossom blouse',col:'#f2a0c8',cost:30},{id:'bloom_pants',slot:'pants',label:'Petal breeches',col:'#7a4f6a',cost:35},{id:'bloom_helmet',slot:'helmet',label:'Blossom helmet',col:'#ffd6e8',cost:45},{id:'bloom_boots',slot:'boots',label:'Orchard boots',col:'#c9d6a3',cost:25}],
  sun:[{id:'sun_shirt',slot:'shirt',label:'Ranch-hand shirt',col:'#b5651d',cost:30},{id:'sun_pants',slot:'pants',label:'Long-sun chaps',col:'#5a3b22',cost:35},{id:'sun_helmet',slot:'helmet',label:'Straw-hat helmet',col:'#c9a066',cost:45},{id:'sun_boots',slot:'boots',label:'Coyote boots',col:'#a8322a',cost:25},
       {id:'sun_ranger',kind:'tack',label:'Ranger Western tack set · 4 Epic pieces',col:'#6b4a2e',cost:120,set:'Ranger'}],
  ember:[{id:'ember_shirt',slot:'shirt',label:'Ember scale jacket',col:'#8f2b1f',cost:30},{id:'ember_pants',slot:'pants',label:'Ash breeches',col:'#3a1a1a',cost:35},{id:'ember_helmet',slot:'helmet',label:'Dragon-crest helmet',col:'#2b0f0f',cost:45},{id:'ember_boots',slot:'boots',label:'Cinder boots',col:'#e07a3c',cost:25}],
  frost:[{id:'frost_shirt',slot:'shirt',label:'Hollowpeak parka',col:'#9fd8f2',cost:30},{id:'frost_pants',slot:'pants',label:'Snowline breeches',col:'#e8eef4',cost:35},{id:'frost_helmet',slot:'helmet',label:'Frost helmet',col:'#5b8fb8',cost:45},{id:'frost_boots',slot:'boots',label:'Loon-lake boots',col:'#2f4a5e',cost:25}],
 };
 const SEASON_ITEMS=[].concat(...Object.values(SEASON_OUTFITS));
 const PRESTIGE_SET={helmet:'#d4af37',shirt:'#2b1d3a',pants:'#1a1a1a',boots:'#3b2a14',badge:'👑'};
 const ALL_ITEMS=WARDROBE.concat(SEASON_ITEMS.filter(i=>i.slot));
 /* clothes another shelf sells (the season pass, seasons.js): shown here once they are owned, so they can always be put on again */
 const PASS_ITEMS=[], addClothes=list=>{for(const i of list)if(!ALL_ITEMS.some(o=>o.id===i.id)){ALL_ITEMS.push(i);PASS_ITEMS.push(i);}};
 const onShelf=(s,i)=>!i.cost||s.wardrobe.owned[i.id]||!(SEASON_ITEMS.includes(i)||PASS_ITEMS.includes(i));
 const itemById=id=>ALL_ITEMS.find(i=>i.id===id)||SEASON_ITEMS.find(i=>i.id===id);
 /* ---- save shape -------------------------------------------------------------------------- */
 G.save.ensure(s=>{
  if(s.parts==null)s.parts=0;
  s.tw=s.tw||{};
  s.wardrobe=s.wardrobe||{owned:{},worn:{}}; s.wardrobe.owned=s.wardrobe.owned||{};
  const r=s.rider=s.rider||{shirt:DEF_SHIRT,pants:DEF_PANTS,helmet:null,skin:null,hair:null};
  if(r.body==null)r.body='f'; if(r.boots===undefined)r.boots=null; if(r.made==null)r.made=false;
  r.hairStyle=riderHairId(r.hairStyle,r.body);   // 'loose' and 'quiff' were the old sculpt's names
  if(!r.outfit)r.outfit='riding'; if(!r.eyes)r.eyes='brown';
 });
 const isVIP=s=>G.money.isVIP(s);
 function prestigeOwned(s){return isVIP(s)||!!(s.achClaims&&(s.achClaims.saddler8||s.achClaims.legendset))||!!(s.wardrobe&&s.wardrobe.owned.prestige);}
 function allowed(s,it){return !it.cost||!!(s.wardrobe&&s.wardrobe.owned[it.id]);}
 function wearing(s,slot,val){const cur=s.rider[slot];return (cur==null&&val==null)||(String(cur||'').toLowerCase()===String(val||'').toLowerCase());}
 function fitOf(s){const r=s.rider||{},body=r.body||'f';return {shirt:r.shirt||DEF_SHIRT,pants:r.pants||DEF_PANTS,hair:r.hair||null,skin:r.skin||null,helmet:r.helmet||null,boots:r.boots||null,hairStyle:riderHairId(r.hairStyle,body),body,outfit:r.outfit||'riding',eyes:r.eyes||'brown',...accessoryFit(r)};}
 const lookKey=f=>[f.shirt,f.pants,f.hair,f.skin,f.helmet,f.boots,f.hairStyle,f.body,f.outfit,f.eyes,f.eyewear,f.earrings,f.neckwear,f.freckles,f.paint,f.legs,f.feet,f.hands].join('|');
 /* ---- the look, applied to a rider without rebuilding the herd ---------------------------- */
 function hairMeshes(R,fit){
  const head=R.sk&&R.sk.by&&R.sk.by.head; if(!head)return;
  if(R._twHair){head.remove(R._twHair);try{R._twHairKit&&R._twHairKit.dispose();}catch(e){}R._twHair=null;R._twHairKit=null;}
  /* real hairstyles on the head bone (assets/rider-hair.js): a cap and a fringe over a bare head,
     and whatever falls from it, long, curly, bobbed, tied up or braided */
  const OLD={long:'loose',waves:'loose',boxbraids:'loose',halfup:'loose',buns:'bun',lowbun:'bun',crownbraid:'bun',twinbraids:'pigtails',fishtail:'braid',sidebraid:'braid',curlypony:'ponytail',curls:'curly',coils:'curly',short:'quiff',beard:'crop'};   // the character's style names, in the old builder's words
  const kit=buildHair(THREE,OLD[fit.hairStyle]||fit.hairStyle||'loose',fit.hair||'#4a2e1c',{helmet:fit.helmet!=='none'});
  head.add(kit.group); R._twHair=kit.group; R._twHairKit=kit;
 }
 function bodyScale(R,fit){
  if(!R._twFitWrapped){const f=R._fit;R._fit=()=>{f();if(R._twBody==='m')R.fitG.scale.x*=1.08;};R._twFitWrapped=true;}
  const b=fit.body||'f'; if(R._twBody!==b){R._twBody=b;R._fit();}
 }
 function applyRiderLook(R,fit){
  if(!R)return false;
  /* the character dresses herself (assets/rider-model.js); another body is another rider, so say no and
     let the caller rebuild */
  if(R.setLook){if(R.rig&&R.rig.kit.body!==(fit.body==='m'?'m':'f'))return false;R.setLook(fit);R._twLook=lookKey(fit);return true;}
  const u=R.mesh&&R.mesh.material&&R.mesh.material.userData&&R.mesh.material.userData.u; if(!u)return false;
  const same=(a,b)=>String(a||'').toLowerCase()===b;
  u.uShirt.value.set(fit.shirt||DEF_SHIRT); u.uShirtW.value=fit.shirt&&!same(fit.shirt,DEF_SHIRT)?1:0;
  u.uPants.value.set(fit.pants||DEF_PANTS); u.uPantsW.value=fit.pants&&!same(fit.pants,DEF_PANTS)?1:0;
  u.uSkin.value.set(fit.skin||'#f0c8a8'); u.uSkinW.value=fit.skin?1:0;
  u.uHair.value.set(fit.hair||'#4a2e1c'); u.uHairW.value=fit.hair?1:0;
  const bare=fit.helmet==='none';
  u.uHelm.value.set(!bare&&fit.helmet?fit.helmet:'#2e2e38'); u.uHelmW.value=!bare&&fit.helmet&&!same(fit.helmet,'#2e2e38')?1:0;
  if(u.uBoot){u.uBoot.value.set(fit.boots||'#3b2a14');u.uBootW.value=fit.boots?1:0;u.uHelmHide.value=bare?1:0;}
  hairMeshes(R,fit); bodyScale(R,fit);
  R._twLook=lookKey(fit);
  return true;
 }
 let localFit=null, localLook='';
 function refreshLocal(s){s=s||G.save.fresh();if(!s)return;localFit=fitOf(s);localLook=lookKey(localFit);}
 function applyLocal(){refreshLocal();const R=G.horse.player.rider;if(!(R&&applyRiderLook(R,localFit)))G.horse.reloadHorses('rider');}
 /* ---- Outfit tab: the wardrobe ------------------------------------------------------------ */
 const sw=(fx,col,on,title,lock)=>'<button data-fx="'+fx+'" title="'+title+'" '+(on?'class="claimBtn"':'')+' style="width:26px;height:26px;border-radius:50%;padding:0;background:'+(col==='none'?'#fff':col)+';font-size:11px;line-height:24px;color:#fff;text-shadow:0 0 3px #000">'+(lock?'🔒':col==='none'?'🚫':(on?'✓':''))+'</button>';
 function slotRow(s,slot,onlyFree){
  const items=ALL_ITEMS.filter(i=>i.slot===slot&&(onlyFree?!i.cost:onShelf(s,i)));
  return '<div class="crow" style="flex-wrap:wrap"><span class="lbl">'+SLOT_LBL[slot]+'</span>'+items.map(i=>allowed(s,i)
   ?sw('wd:wear:'+slot+':'+i.col,i.col,wearing(s,slot,i.col),i.label)
   :sw('wd:unlock:'+i.id,i.col,false,i.label+' · '+i.cost+'✨ dust',true)).join('')+'</div>';
 }
 function hairRow(s){
  const body=s.rider.body||'f';
  const cur=riderHairId(s.rider.hairStyle,body);
  return '<div class="crow" style="flex-wrap:wrap"><span class="lbl">💇 Hairstyle</span>'+HAIRSTYLES.filter(h=>!h.body||h.body.includes(body)).map(h=>'<button data-fx="wd:hair:'+h.id+'" '+(cur===h.id?'class="claimBtn"':'')+' style="font-size:11px;padding:3px 8px">'+h.label+'</button>').join('')+'</div>';
 }
 function kitRow(s){
  const cur=s.rider.outfit||'riding', eye=s.rider.eyes||'brown';
  return '<div class="crow" style="flex-wrap:wrap"><span class="lbl">🧥 Outfit</span>'+OUTFITS.map(o=>'<button data-fx="wd:outfit:'+o.id+'" '+(cur===o.id?'class="claimBtn"':'')+' style="font-size:11px;padding:3px 8px">'+o.icon+' '+displayOutfit(o,s.rider.body).label+'</button>').join('')+'</div>'
   +'<div class="crow" style="flex-wrap:wrap"><span class="lbl">👁️ Eyes</span>'+EYES.map(e=>sw('wd:eyes:'+e.id,e.col,eye===e.id,e.label)).join('')+'</div>';
 }
 G.ui.shopTab({id:'outfit',label:'🧢 Outfit',render(s,h){
  const owned=Object.keys(s.wardrobe.owned).length, tok=(s.tokens&&s.tokens.n)||0, pres=prestigeOwned(s);
  let html='<div class="crow" style="flex-wrap:wrap;gap:6px"><span style="font-size:12px;color:#8c7a63">✨ <b>'+(s.dust||0)+'</b> dust · 🎟️ <b>'+tok+'</b> season tokens · '+owned+' unlocked</span><button data-fx="wd:creator" style="font-size:11px">🧑 Rider</button><button data-fx="wd:store" style="font-size:11px">🛍️ Season Store</button></div>'
   +'<span style="font-size:12px;color:#8c7a63">Dress your rider — picks apply instantly and your club mates see them. 🔒 pieces unlock with ✨ dust from loot doors.</span>'
   +kitRow(s)+hairRow(s)+SLOTS.map(sl=>slotRow(s,sl,false)).join('');
  const wornSet=['helmet','shirt','pants','boots'].every(k=>wearing(s,k,PRESTIGE_SET[k]));
  html+='<div class="evrow">👑 <b>Prestige set</b><span style="font-size:11px">'+(pres?'Gold helmet, midnight jacket, black breeches, saddle-brown boots — and a 👑 badge over your name.':'Reach it by raising a piece of tack to Lv 8, wearing a full Legendary set, or holding a Trail Pass membership.')+'</span>'
   +(pres?'<button data-fx="wd:set:prestige" '+(wornSet?'class="claimBtn"':'')+'>'+(wornSet?'Wearing ✓':'Wear the set')+'</button>':'<span style="font-size:11px;color:#b8a888">🔒</span>')+'</div>';
  return html;
 }});
 /* ---- rider creator ------------------------------------------------------------------------ */
 G.ui.panel({id:'riderPanel',title:'🧑 Your Rider',render(p,s){
  const r=s.rider, body=r.body||'f';
  return '<div class="ph"><b style="font-size:16px">🧑 Your rider</b><span style="font-size:11px;color:#8c7a63">'+(r.made?'change anything, any time':'welcome to Kestrel Basin — who is riding?')+'</span></div>'
   +'<div class="crow"><span class="lbl">Name</span><input data-fxin="wd:name" maxlength="14" value="'+String(s.playerName||'').replace(/"/g,'')+'" placeholder="Rider" style="flex:1;min-width:0"><button data-fx="wd:dice" title="Random name">🎲</button></div>'
   +'<div class="crow"><span class="lbl">Body</span>'+BODIES.map(b=>'<button data-fx="wd:body:'+b[0]+'" '+(body===b[0]?'class="claimBtn"':'')+'>'+b[1]+'</button>').join('')+'</div>'
   +hairRow(s)+['hair','skin','shirt','pants','boots','helmet'].map(sl=>slotRow(s,sl,true)).join('')
   +'<span style="font-size:11px;color:#8c7a63">More clothes and colours unlock later with ✨ dust — 🛍️ Shop → 🧢 Outfit.</span>'
   +'<button data-fx="wd:done" class="claimBtn">'+(r.made?'Done':'Saddle up! 🐴')+'</button>';
 }});
 /* Done (the old panel) and SAVE (the Character screen) finish the same way: a name if there is
 none, the rider marked made, and on the first time Grandma's old saddle on the horse. */
 /* While the ranch is still being built behind the Character screen all is kept at once, and she is greeted when she gets there. */
 let greeting=null;
 function finishCreator(v){let first=false;
  G.save.sync(s=>{s.playerName=v||s.playerName||RIDER_NAMES[Math.floor(Math.random()*RIDER_NAMES.length)];if(!s.rider.made)first=true;s.rider.made=true;
   if(!s.tw.starter){s.tw.starter=1;s.tack=s.tack||[];const g=G.horse.genGear('Common','saddle',{style:'english'});g.name='Grandma\'s Old Saddle';s.tack.push(g);const h=s.horses[G.horse.rideIdx()];if(h){h.gear=h.gear||{};if(!h.gear.saddle)h.gear.saddle=g.id;}}});
  const saved=G.save.fresh();
  if(!saved?.rider?.made){toast('Your rider could not be saved. Please try again.');return;}
  G.horse.refreshTack();G.horse.attachTack();G.horse.dressSaddle();if(!$('load')||G.horse.player.rider)applyLocal();else refreshLocal();G.hidePanels();
  const greet=()=>{G.sChime();
  toast(first?'🐴 Welcome, '+(G.net.myName())+'! Grandma\'s old saddle is on your horse — the Tack tab will show you more.':'Saved. 🧢');
  if(first)G.run('riderCreated',{name:saved.playerName});};
  if($('load'))greeting=greet;else greet();
 }
 /* ---- the Character screen ---------------------------------------------------------------
    The riding game this one is modelled on dresses its rider on one full screen: the rider
    standing in the middle on a deep blue backdrop, a few round tools beside her (zoom, a dice,
    the body switch, turn), and down the right a grid of choices under a strip of category
    icons, appearance and outfit, with SAVE at the foot. Ours was a column of colour dots in a
    cream card. This is that screen, drawn our own way: the rider in the middle is a real one
    (the same builder as the rider in the saddle, stood up by the on-foot package's pose), in
    her own little scene with its own renderer, turning under your finger, and every pick shows
    on her at once. Nothing is kept until SAVE; close it and she is as she was.
    The old creator panel is still there under it (G.ui.open('riderPanel')). */
 const CH={filter:'All',outfitThumbs:{},outfitJob:null,accessoryThumbs:{},accessoryJob:null,lookThumbs:{},kept:[],away:-1,said:'',open:false,draft:null,tab:'style',renderer:null,scene:null,cam:null,stage:null,R:null,spin:0.45,zoom:false,near:0,byHand:false,turn:0,raf:0,drag:null,thumbs:{},hairThumbs:{},hairJob:null,thumbJob:null,thumbTimer:0,thumbFailed:new Set(),thumbSerial:0,thumbKey:'',t0:0};
 const SVGI=p=>'<svg viewBox="0 0 24 24" width="100%" height="100%" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+p+'</svg>';
 const ICO={
  eyewear:'<circle cx="6.8" cy="12" r="4.4"/><circle cx="17.2" cy="12" r="4.4"/><path d="M11.2 11.5h1.6M2.4 10L1 7M21.6 10L23 7"/>',
  earrings:'<path d="M7 4v4M17 4v4"/><ellipse cx="7" cy="14" rx="4" ry="6"/><ellipse cx="17" cy="14" rx="4" ry="6"/>',
  freckles:'<path d="M5 5.5C6.8 4.2 9 3.5 12 3.5s5.2.7 7 2c.9 5.7.3 9.300-1.600 11.800C16 19.300 14.100 20.500 12 20.500s-4-1.200-5.400-3.200C4.700 14.800 4.100 11.200 5 5.500z"/><path d="M12 9.500v3.500l-1 .8"/><circle cx="7.900" cy="12.200" r=".7" fill="currentColor"/><circle cx="9.300" cy="14" r=".7" fill="currentColor"/><circle cx="7.900" cy="15" r=".5" fill="currentColor"/><circle cx="16.100" cy="12.200" r=".7" fill="currentColor"/><circle cx="14.700" cy="14" r=".7" fill="currentColor"/><circle cx="16.100" cy="15" r=".5" fill="currentColor"/>',
  paint:'<path d="M20.500 3.500c-4.500 2-8 5.200-10.300 9l2.300 2.300c3.800-2.300 7-5.800 8-11.300z"/><path d="M9.200 13.500c-2.300-.2-3.800 1.200-3.900 3.200 0 1.500-.8 2.500-2.300 2.900 2 1.300 5 1.300 6.800-.3 1.300-1.100 1.700-2.500 1.400-3.800"/>',
  neckwear:'<path d="M4 4c0 6 3 11 8 13 5-2 8-7 8-13"/><path d="M12 17l-3 3 3 3 3-3z"/>',
  style:'<path d="M7 20c-1.6-2.2-2.2-5-1.6-8C6.3 7 9 4.5 12.4 4.6c3.6.1 6.2 2.9 6.4 6.6.2 3.4-.8 6.4-2.4 8.8"/><path d="M8.2 11.5c1.8-.4 4.4-2.1 5.6-4.2.9 1.9 2.6 3.2 4.6 3.6"/><path d="M9.5 15.5c.8.7 1.6 1 2.5 1s1.7-.3 2.5-1"/>',
  hair:'<path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.4 0 2-1 1.6-2.1-.5-1.3.4-2.4 1.8-2.4H18a2.5 2.5 0 0 0 2.5-2.6C20.4 8 16.6 3.5 12 3.5z"/><circle cx="7.6" cy="11.4" r="1.2"/><circle cx="10.4" cy="7.6" r="1.2"/><circle cx="14.8" cy="7.9" r="1.2"/>',
  skin:'<path d="M8 20v-5.5L5.6 11.8a1.5 1.5 0 0 1 2.3-1.9L9 11.2V5.5a1.4 1.4 0 0 1 2.8 0V10V4.4a1.4 1.4 0 0 1 2.8 0V10V5.6a1.4 1.4 0 0 1 2.8 0v8.2c0 3-1.6 5-4 6.2"/>',
  helmet:'<path d="M4 15.5c0-5 3.6-9 8.3-9 4.4 0 7.7 3.4 7.7 8v1H4z"/><path d="M13 6.6v8.9M4 15.5h-.8M20 15.5c.6 0 1.3.4 1.3 1.1"/>',
  shirt:'<path d="M9 4l3 2.5L15 4l4.5 2-1.6 4.4-2.4-.9V20h-7V9.5l-2.4.9L4.5 6z"/><path d="M12 6.5v6"/>',
  pants:'<path d="M7 4h10l1 16h-4l-2-9.5L10 20H6z"/><path d="M7 7h10"/>',
  boots:'<path d="M8 3.5h5.5v9.5l5.4 2.6c1 .5 1.6 1.4 1.6 2.5V20H7.6c-.9 0-1.4-.6-1.3-1.5l.7-5.8z"/><path d="M7.4 16.5h13"/>',
  zoom:'<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5M10.5 8v5M8 10.5h5"/>',
  dice:'<rect x="4" y="4" width="16" height="16" rx="3.2"/><circle cx="8.6" cy="8.6" r="1.1" fill="currentColor"/><circle cx="15.4" cy="15.4" r="1.1" fill="currentColor"/><circle cx="12" cy="12" r="1.1" fill="currentColor"/><circle cx="15.4" cy="8.6" r="1.1" fill="currentColor"/><circle cx="8.6" cy="15.4" r="1.1" fill="currentColor"/>',
  body:'<circle cx="9" cy="9.5" r="4"/><path d="M9 13.5V21M6.2 18h5.6"/><circle cx="16.2" cy="12.6" r="3.6"/><path d="M18.8 10l2.6-2.6M18.2 7.4h3.2v3.2"/>',
  turn:'<path d="M19.4 12A7.4 7.4 0 1 1 17 6.6"/><path d="M17.8 3.6l-.6 3.4 3.4.4"/>',
  bare:'<circle cx="12" cy="10" r="5.4"/><path d="M6 21c.8-3.4 3.3-5.3 6-5.3s5.2 1.9 6 5.3"/><path d="M4 4l16 16"/>',
  eyes:'<path d="M2.8 12c2.3-3.9 5.5-5.9 9.2-5.9s6.9 2 9.2 5.9c-2.3 3.9-5.5 5.9-9.2 5.9S5.1 15.9 2.8 12z"/><circle cx="12" cy="12" r="3.1"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
  legs:'<path d="M7.200 3.500h9.600l1.700 17h-4.400L12 9.800 9.900 20.500H5.500z"/><path d="M7 6.300h10"/>',
  feet:'<path d="M8 3.500h5.500v9.500l5.400 2.600c1 .5 1.600 1.400 1.600 2.500V20H7.600c-.9 0-1.400-.6-1.300-1.500l.7-5.800z"/><path d="M8.300 7.200l5 1.700M13.300 7.200l-5 1.700M8.300 10.700l5 1.700M13.300 10.700l-5 1.700"/>',
  hands:'<path d="M7.500 20.500v-4.300L4.300 11.700c-.6-.9.700-2.100 1.700-1.200l2 1.900V5.200c0-1.500 2.100-1.500 2.100 0v4.600V3.900c0-1.500 2.200-1.500 2.200 0v5.900V4.700c0-1.500 2.200-1.500 2.200 0v5.600V6.800c0-1.400 2-1.400 2 0v7.400c0 1.300-.4 2.200-1 3v3.300z"/><path d="M7.500 18h8"/>',
  looks:'<path d="M12 8V6.900a2.100 2.100 0 1 0-2.100-2.100"/><path d="M12 8l8.700 6.500c1 .8.500 2.300-.8 2.300H4.100c-1.300 0-1.800-1.500-.8-2.300z"/>',
  outfit:'<path d="M8.5 3.8h7l1.2 3.4 3.3 1.3-1.7 5.2-2.3-.6V20H8V13.1l-2.3.6L4 8.5l3.3-1.3z"/><path d="M8.5 3.8c.7 1.7 1.9 2.6 3.5 2.6s2.8-.9 3.5-2.6M12 6.4V20M9.3 11h1.5M9.3 14h1.5"/>'
 };
 const CATS=[['style','Hair style','appearance'],['hair','Hair colour','appearance'],['eyes','Eyes','appearance'],['skin','Skin colour','appearance'],['freckles','Freckles','appearance'],
  ['outfit','Outfit','outfit'],['looks','My looks','outfit'],['helmet','Helmet','outfit'],['shirt','Top colour','outfit'],['legs','Trousers','outfit'],['pants','Trouser colour','outfit'],['feet','Boots','outfit'],['boots','Boot colour','outfit'],['hands','Gloves','outfit'],
  ['eyewear','Glasses','accessories'],['earrings','Earrings','accessories'],['neckwear','Neckwear','accessories'],['paint','Face paint','accessories']];
 if(!$('seCharCss')){
  const st=document.createElement('link'); st.id='seCharCss';
  st.rel='stylesheet';st.href=new URL('../menu-character.css?v=mix-1',import.meta.url).href;
  document.head.appendChild(st);
 }
 const chRoot=document.createElement('div'); chRoot.id='seChar'; chRoot.setAttribute('role','dialog'); chRoot.setAttribute('aria-label','Your rider');
 chRoot.innerHTML='<div class="ch-top"><button class="ch-circ" data-ch="back" title="Back">↩\uFE0E</button><div class="ch-title">🧑 Character</div><div class="ch-sp"></div>'
  +'<div class="ch-pill" title="Dust"><b>✨</b><span id="chDust">0</span></div><div class="ch-pill" title="Coins"><b>🪙</b><span id="chCoins">0</span></div>'
  +'<button class="ch-circ" data-ch="close" title="Close">✕</button></div>'
  +'<div class="ch-stage" id="chStage">'
  +'<div class="ch-tools"><button class="ch-tool" data-ch="zoom" title="Zoom">'+SVGI(ICO.zoom)+'</button><button class="ch-tool" data-ch="dice" title="Surprise me">'+SVGI(ICO.dice)+'</button>'
  +'<button class="ch-tool" data-ch="body" title="Switch body">'+SVGI(ICO.body)+'</button><button class="ch-tool" data-ch="turn" title="Turn">'+SVGI(ICO.turn)+'</button></div>'
  +'<a href="assets/models/rider/rain-LICENSE.txt" target="_blank" rel="noopener" style="position:absolute;left:12px;bottom:3px;font-size:10px;color:#ced4da">Character art credits</a><div class="ch-name"><span>Name</span><input id="chName" maxlength="14" placeholder="Rider"><button data-ch="rname" title="Random name">'+SVGI(ICO.dice)+'</button></div><div class="ch-note" id="chNote" role="status" hidden></div><div class="ch-note ch-bare" id="chBare" role="status" hidden>Helmet off while you choose</div></div>'
  +'<div class="ch-panel"><div class="ch-main"><nav class="ch-groups" id="chGroups" aria-label="Customize your rider"></nav><nav class="ch-strip" id="chStrip" aria-label="Appearance categories"></nav><div class="ch-head" id="chHead"></div><div class="ch-filters" id="chFilters" hidden></div><div class="ch-grid" id="chGrid"></div>'
  +'<div class="ch-foot"><button class="ch-btn ch-undo" data-ch="undo">Undo</button><button class="ch-btn ch-save" data-ch="save" id="chSave">Save</button></div></div>'
  +'</div>';
 document.body.appendChild(chRoot);
 /* Show one small, labelled set of categories at a time. The active category determines its group. */
 const CH_GROUPS=[['appearance','Appearance'],['outfit','Clothes'],['accessories','Accessories']], lastCategory={appearance:'style',outfit:'outfit',accessories:'eyewear'};
 $('chGroups').innerHTML=CH_GROUPS.map(([id,label])=>'<button type="button" class="ch-group" data-ch="group:'+id+'" aria-pressed="false">'+label+'</button>').join('');
 $('chStrip').innerHTML=CATS.map(c=>'<button type="button" class="ch-cat '+c[2]+'" data-ch="tab:'+c[0]+'" data-ch-group="'+c[2]+'" aria-pressed="false">'+SVGI(ICO[c[0]])+'<span>'+c[1]+'</span></button>').join('');

 /* ---- her little stage --------------------------------------------------------------- */
 function gradientTex(){
  const cv=document.createElement('canvas');cv.width=8;cv.height=256;const c=cv.getContext('2d');
  const g=c.createLinearGradient(0,0,0,256);g.addColorStop(0,'#2b1c10');g.addColorStop(0.55,'#7d5f41');g.addColorStop(0.8,'#a88a63');g.addColorStop(1,'#3f2a1a');
  c.fillStyle=g;c.fillRect(0,0,8,256);const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;return t;
 }
 /* Hair is chosen bare-headed and from close by: the helmet comes off on the stage only, and is back on for everything else. */
 const HAIR_TABS=new Set(['style','hair']),SKIN_TABS=new Set(['freckles','paint']),FACE_TABS=new Set(['style','hair','eyes','skin','helmet','eyewear','earrings','neckwear','freckles','paint','legs','pants','feet','boots','hands']);
 /* Trousers, boots and gloves are chosen from close by too: how high to look, and how much of the rider to show (metres). */
 const SPOTS={legs:[.60,1.24,.70],feet:[.31,.72,.52],hands:[1.30,.62,.62]};SPOTS.pants=SPOTS.legs;SPOTS.boots=SPOTS.feet;
 const turnFor=(from,to)=>{const legs=t=>t==='legs'||t==='pants';if(legs(from)!==legs(to)&&!CH.drag)CH.spin=legs(to)?-.70:.45;};
 const bareNow=()=>CH.zoom&&(HAIR_TABS.has(CH.tab)||SKIN_TABS.has(CH.tab))&&CH.draft?.helmet!=='none';
 const staged=()=>bareNow()?{...CH.draft,helmet:'none'}:CH.draft;
 /* Trousers, boots and gloves: some are the rider's from the start, the others are bought once with dust. Anything may be
    tried on first; what was not bought is taken off again when the look is saved or kept. */
 const GEAR_SLOTS=['legs','feet','hands'],GEAR=GEAR_SLOTS.flatMap(slot=>RIDER_ACCESSORIES[slot].filter(a=>a.cost).map(a=>slot+'_'+a.id));
 const GEAR_NOTE={legs:'They go with every top. Try any on, then pick any colour on the next shelf.',feet:'They go with every outfit. Try any on, then pick any colour on the next shelf.',hands:'They go with every outfit. Try any on.'};
 /* A kind of trousers is first put on in the colour of its picture; going back to a plain one brings the rider's own colour back. */
 function wornAs(slot,id){
  const o={[slot]:id};if(slot!=='legs')return o;
  const col=k=>RIDER_ACCESSORIES.legs.find(a=>a.id===k)?.col,was=CH.draft.pants,now=col(id);
  if(was!==col(CH.draft.legs))CH.ownPants=was;
  if(now)o.pants=now;else if(CH.ownPants)o.pants=CH.ownPants;
  return o;
 }
 const hasGear=(s,slot,id)=>!GEAR.includes(slot+'_'+id)||!!s?.wardrobe?.owned?.[slot+'_'+id];
 function ownGear(d){const s=G.save.fresh(),o={...d};for(const slot of GEAR_SLOTS)if(!hasGear(s,slot,o[slot]))o[slot]=hasGear(s,slot,s?.rider?.[slot])?accessoryId(slot,s?.rider?.[slot]):'none';return o;}
 function getGear(slot,id){
  const a=RIDER_ACCESSORIES[slot]?.find(a=>a.id===id);if(!a?.cost)return;let got=false;
  G.save.sync(s=>{const w=s.wardrobe||(s.wardrobe={owned:{}});w.owned||(w.owned={});if(w.owned[slot+'_'+id])return;if((s.dust||0)<a.cost){CH.said=a.label+' costs '+a.cost+' dust, and you have '+(s.dust||0)+'. You can still try it on.';return;}s.dust-=a.cost;w.owned[slot+'_'+id]=1;got=true;});
  if(got){CH.said=a.label+': yours to keep. Tap Save to wear it.';G.money?.refreshWallet?.();G.sGem?.();}
  comeNear();setDraft(wornAs(slot,id));
 }
 /* Gloves are shown on a hand that is held up, its back to the looker: the three bones of the left arm are turned from the
    rest pose (arm along x, palm down) into place, by `k` of the way. The next pose starts from where the arm was before. */
 const ARM=[['upperarm_l',[.42,-.80,.42],[.55,.52,.0]],['lowerarm_l',[.02,.93,.36],[0,-.36,.93]],['hand_l',[-.06,.99,.10],[0,-.10,.99]]];
 const armTo=new THREE.Matrix4(),armX=new THREE.Vector3(),armY=new THREE.Vector3(),armZ=new THREE.Vector3(),armQ=new THREE.Quaternion(),armP=new THREE.Quaternion(),armR=new THREE.Quaternion();
 function offerHand(rig,k){
  const sk=rig?.body?.skeleton;if(!rig?.bones?.hand_l||!sk||!(k>.004))return;
  const were=ARM.map(([n])=>[rig.bones[n],rig.bones[n].quaternion.clone()]);rig._offered=()=>{for(const [b,q] of were)b.quaternion.copy(q);rig._offered=null;};
  rig.root.updateWorldMatrix(true,true);rig.root.getWorldQuaternion(armR);
  for(const [name,along,back] of ARM){
   const b=rig.bones[name];armX.set(...along).normalize();armY.set(...back);armY.addScaledVector(armX,-armY.dot(armX)).normalize();armZ.crossVectors(armX,armY);armTo.makeBasis(armX,armY,armZ);
   const rest=armP.setFromRotationMatrix(new THREE.Matrix4().extractRotation(new THREE.Matrix4().copy(sk.boneInverses[sk.bones.indexOf(b)]).multiply(rig.body.bindMatrix).invert()));
   armQ.setFromRotationMatrix(armTo).multiply(rest).premultiply(armR);b.parent.getWorldQuaternion(armP).invert();b.quaternion.slerp(armQ.premultiply(armP),k);b.updateMatrixWorld(true);
  }
 }
 function lookOnStage(){if(CH.R)applyRiderLook(CH.R,staged());const n=$('chBare');if(n)n.hidden=!bareNow()||!$('chNote').hidden;}
 function comeNear(){if(!CH.byHand)CH.zoom=FACE_TABS.has(CH.tab);}
 const still=()=>!!G.save.fresh()?.a11y?.motion||matchMedia('(prefers-reduced-motion: reduce)').matches;
 function buildStage(){
  /* a fresh canvas every time: closing gives its GL context back, and a lost context cannot be had again */
  const stage=$('chStage'), canvas=document.createElement('canvas'); canvas.id='chCanvas'; stage.insertBefore(canvas,stage.firstChild);
  canvas.addEventListener('pointerdown',e=>{CH.drag={x:e.clientX,s:CH.spin};try{canvas.setPointerCapture(e.pointerId);}catch(err){}});
  canvas.addEventListener('pointermove',e=>{if(CH.drag)CH.spin=CH.drag.s+(e.clientX-CH.drag.x)*0.012;});
  const up=()=>{CH.drag=null;}; canvas.addEventListener('pointerup',up); canvas.addEventListener('pointercancel',up);
  const r=new THREE.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});
  r.debug.checkShaderErrors=location.search.includes('qa');   // as in the ranch: asking for the logs makes the page wait for the graphics card
  r.setPixelRatio(Math.min(2,window.devicePixelRatio||1)); r.outputColorSpace=THREE.SRGBColorSpace;
  r.toneMapping=THREE.ACESFilmicToneMapping; r.toneMappingExposure=1.05; r.shadowMap.enabled=true;r.shadowMap.type=THREE.VSMShadowMap;
  const sc=new THREE.Scene(); sc.background=gradientTex();
  sc.add(new THREE.HemisphereLight(0xe4ebff,0x4a3e7a,1.35));
  const key=new THREE.DirectionalLight(0xfff2e2,2.3);key.position.set(1.6,3.2,3.0);key.castShadow=true;key.shadow.mapSize.set(1024,1024);
  Object.assign(key.shadow.camera,{left:-1.2,right:1.2,top:2.2,bottom:-0.2,near:0.5,far:9});key.shadow.bias=-0.00015;key.shadow.normalBias=0.002;key.shadow.radius=4;key.shadow.blurSamples=8;sc.add(key);   // no acne on her clothes
  const rim=new THREE.DirectionalLight(0xa9b8ff,1.3);rim.position.set(-2,2.6,-2.6);sc.add(rim);
  // A soft frontal fill keeps eyes readable beneath helmets in the character editor.
  const portraitFill=new THREE.DirectionalLight(0xfff6ea,1.4);portraitFill.position.set(.8,1.8,2.2);sc.add(portraitFill);
  /* a pool of light on the floor, and her shadow in it */
  const fc=document.createElement('canvas');fc.width=fc.height=128;const f=fc.getContext('2d');const rg=f.createRadialGradient(64,64,4,64,64,64);
  rg.addColorStop(0,'rgba(255,224,160,0.50)');rg.addColorStop(0.7,'rgba(214,160,92,0.18)');rg.addColorStop(1,'rgba(150,100,50,0)');f.fillStyle=rg;f.fillRect(0,0,128,128);
  const floorTex=new THREE.CanvasTexture(fc);
  const floor=new THREE.Mesh(new THREE.CircleGeometry(1.25,48),new THREE.MeshBasicMaterial({map:floorTex,transparent:true,depthWrite:false}));floor.rotation.x=-Math.PI/2;sc.add(floor);
  const shadow=new THREE.Mesh(new THREE.CircleGeometry(1.2,48),new THREE.ShadowMaterial({opacity:0.35}));shadow.rotation.x=-Math.PI/2;shadow.position.y=0.002;shadow.receiveShadow=true;sc.add(shadow);
  const holder=new THREE.Group(); holder.scale.setScalar(0.91); sc.add(holder);
  const cam=new THREE.PerspectiveCamera(30,1,0.05,50);
  CH.renderer=r; thumbRendererState(r).giveBack=ownsItsObjects(r); paintPictures(r); CH.keeper=createPictureKeeper({renderer:r,halve:smallMemory()?.halve||0}); CH.scene=sc; CH.cam=cam; CH.stage=stage; CH.holder=holder; CH.disp=[floorTex,floor.geometry,floor.material,shadow.geometry,shadow.material,sc.background];
  sizeStage();
 }
 function sizeStage(){
  if(!CH.renderer)return; const st=CH.stage, w=Math.max(10,st.clientWidth), h=Math.max(10,st.clientHeight);
  CH.renderer.setSize(w,h,false); CH.cam.aspect=w/h; CH.cam.updateProjectionMatrix();
 }
 function stageRider(){
  if(CH.R){CH.holder.remove(CH.R.g);dropRider(CH.R);CH.R=null;}
  if(!G.horse.makeRider)return;
  const R=G.horse.makeRider(Object.assign({},staged())); CH.holder.add(R.g); CH.R=R;
  R.g.traverse(o=>{if(o.isMesh){o.castShadow=true;}});
  lookOnStage();
 }
 function dropRider(R){R._dead=true;try{if(R._dispose)R._dispose();if(R._twHairKit)R._twHairKit.dispose();if(!R.rig&&R.mesh&&R.mesh.material)R.mesh.material.dispose();}catch(e){}}
 /* stand her up: the character plays her idle; the old sculpt is stood by the on-foot package's pose */
 function standUp(R,dt,tt,look){
  if(R.locomote){CH.holder.scale.setScalar(R.walkScale||1);R.locomote(dt,{speed:0,look});return;}
  CH.holder.scale.setScalar(0.91);
  if(G.onFoot&&G.onFoot.pose)G.onFoot.pose(R,0,0,0,tt,look);
 }
 /* The first drawing used to stop everything for half a second: programs were linked and her pictures handed to the
    graphics card in one go. Now the programs are linked beside the game and the pictures follow one in a frame; until
    then the stage is shown without her. three.js's own compileAsync trips over a material that is changed meanwhile. */
 function warmStage(R){
  const r=CH.renderer,w=CH.warm={R,done:false,until:performance.now()+2500,programs:[],maps:[],asked:0};
  try{r.compile(CH.scene,CH.cam);w.programs=[...r.info.programs];}catch(e){w.done=true;return w;}
  const maps=new Set();CH.scene.traverse(o=>{if(o.visible)for(const m of [o.material].flat())if(m)for(const v of [...Object.values(m),...Object.values(m.uniforms||{}).map(u=>u?.value)])if(v?.isTexture&&v.image&&!v.isRenderTargetTexture)maps.add(v);});w.maps=[...maps];
  return w;
 }
 function stageWarm(R){
  const w=CH.warm?.R===R?CH.warm:CH.warm?.done?{done:true}:warmStage(R);
  if(w.done)return true;
  if(performance.now()<w.until){
   if(w.programs.some(p=>!p.isReady()))return false;
   // Each program is asked once before the first drawing needs all the answers in one frame.
   for(const end=performance.now()+8;w.asked<w.programs.length;){const p=w.programs[w.asked++];if(p.program)p.getUniforms();if(performance.now()>=end)return false;}
   const next=w.maps.pop();if(next){try{CH.renderer.initTexture(next);}catch(e){}return false;}
  }
  return w.done=true;
 }
 const portraitFocus=new THREE.Vector3(),nearAt=new THREE.Vector3(),farAt=new THREE.Vector3();
 function frame(t){
  if(!CH.open||!CH.renderer)return;
  CH.raf=requestAnimationFrame(frame);CH.keeper?.update('stage');
  const R=CH.R; if(!R||!R.sk){if(CH.R&&!CH.R._looked&&CH.R.mesh){lookOnStage();CH.R._looked=true;}R?.rig?.updateHairMass?.();CH.renderer.render(CH.scene,CH.cam);return;}
  if(R.rig)R.rig.hairStage=true;   // her hair moves with this stage, not with the valley
  const tt=(t||0)/1000, dt=CH.lastT?Math.min(0.1,tt-CH.lastT):0.016; CH.lastT=tt;
  /* she can arrive after the screen opened (her files still loading on a first launch): the busts want her */
  // Thumbnail scheduling belongs to renderChar; a frame never starts another category's work.
  R.rig?._offered?.();standUp(R,dt,tt,Math.sin(tt*0.45)*0.25);
  offerHand(R.rig,CH.offer=still()?+(CH.tab==='hands'):THREE.MathUtils.damp(CH.offer||0,CH.tab==='hands'?1:0,5,dt));
  // she holds still unless turned; a new hairstyle is shown once from all sides
  if(CH.drag)CH.turn=0;else if(CH.turn>0)CH.turn=Math.max(0,CH.turn-dt/2.8);
  CH.holder.rotation.y=CH.spin+(CH.turn>0?Math.PI*2*(1-CH.turn)*(1-CH.turn)*(1+2*CH.turn):0);
  CH.near+=((CH.zoom?1:0)-CH.near)*(still()?1:Math.min(1,dt*5));if(Math.abs(CH.near-(CH.zoom?1:0))<.002)CH.near=CH.zoom?1:0;
  const lift=(R.rig?.kit.proportionLift||0)*CH.holder.scale.y;
  CH.cam.position.set(0,1.00+lift*.5,4.1);farAt.set(0,.80+lift*.5,0);
  if(CH.near>0){
   const head=R.rig?.bones?.Head,spot=SPOTS[CH.tab];
   if(spot&&head){
    const k=CH.holder.scale.y,half=2*Math.tan(THREE.MathUtils.degToRad(CH.cam.fov)/2);
    if(CH.tab==='hands'){R.rig.bones.hand_l.getWorldPosition(portraitFocus);portraitFocus.lerp(head.getWorldPosition(farAt),.36);portraitFocus.y+=.02*k;farAt.set(0,.80+lift*.5,0);}else portraitFocus.set(0,spot[0]*k+lift*(spot[0]>.5?.5:0),0);
    nearAt.set(portraitFocus.x*.6,portraitFocus.y+spot[1]*.22,portraitFocus.z+Math.max(spot[1]/half,spot[2]/(half*CH.cam.aspect)));
   }else if(head){
    head.getWorldPosition(portraitFocus);
    const hair=HAIR_TABS.has(CH.tab),skin=SKIN_TABS.has(CH.tab);portraitFocus.y+=(hair?-.10:skin?.055:.035)*CH.holder.scale.y;
    // Keep the full helmet width inside narrow portrait panels.
    const distance=Math.max(hair?1.5:skin?.72:.98,(hair?.56:skin?.34:.48)/(2*Math.tan(THREE.MathUtils.degToRad(CH.cam.fov)/2)*CH.cam.aspect));
    nearAt.set(portraitFocus.x,portraitFocus.y+.025,portraitFocus.z+distance);
   }else{nearAt.set(0,1.40+lift,1.35);portraitFocus.set(0,1.36+lift,0);}
   CH.cam.position.lerp(nearAt,CH.near);farAt.lerp(portraitFocus,CH.near);
  }
  CH.cam.lookAt(farAt);
  R?.rig?.updateHairMass?.();CH.holder.visible=stageWarm(R);CH.renderer.render(CH.scene,CH.cam);
 }
 /* Thumbnail jobs share the stage renderer sequentially. Only the visible body/category
    owns a job; a cancelled job finishes its awaited load/compile before its successor starts. */
 const thumbRenderers=new WeakMap();
 function thumbRendererState(renderer){
  let state=thumbRenderers.get(renderer);
  if(!state){state={renderer,compiles:0,closing:false,disposed:false,disposables:[]};thumbRenderers.set(renderer,state);}
  return state;
 }
 function disposeRetiredThumbRenderer(state){
  if(!state.closing||state.compiles||state.disposed)return;
  state.disposed=true;
  for(const d of state.disposables)try{d.dispose();}catch(e){}
  state.disposables=[];
  try{state.renderer.dispose();}catch(e){}
  try{state.giveBack?.();state.renderer.forceContextLoss();}catch(e){}
 }
 function retireThumbRenderer(renderer,disposables){
  if(!renderer)return;
  const state=thumbRendererState(renderer);if(state.closing)return;state.closing=true;state.disposables.push(...disposables);
  disposeRetiredThumbRenderer(state);
 }
 /* My looks: eight places for a whole rider, hair to boots. They are kept in the save at once (s.looks), not only on Save. */
 const LOOKS=8;
 const slim=fit=>Object.fromEntries(Object.entries(fit).filter(([,v])=>v!=null));
 const lookId=look=>{let n=2166136261;for(const c of JSON.stringify(Object.entries(look).sort((a,b)=>a[0]<b[0]?-1:1)))n=Math.imul(n^c.charCodeAt(0),16777619)>>>0;return 'k'+n.toString(36);};
 const readKept=s=>CH.kept=(Array.isArray(s?.looks)?s.looks:[]).slice(0,LOOKS).map(l=>{const look=slim(fitOf({rider:l||{}}));return {id:lookId(look),look,body:look.body};});
 function keepLook(){
  const look=slim(fitOf({rider:ownGear(CH.draft)})),id=lookId(look);
  if(CH.kept.some(k=>k.id===id))CH.said='This look hangs here already.';
  else{let full=false;G.save.sync(s=>{const L=Array.isArray(s.looks)?s.looks:[];if(L.length>=LOOKS){full=true;return;}s.looks=[...L,look];});CH.said=full?'All eight places are taken. Take one away first.':'Kept! It hangs here whenever you want it.';}
  CH.away=-1;renderChar();
 }
 function dropLook(id){
  const i=CH.kept.findIndex(k=>k.id===id);if(i<0)return;
  G.save.sync(s=>{if(Array.isArray(s.looks))s.looks=s.looks.filter((l,j)=>j!==i);});CH.away=-1;CH.said='';renderChar();
 }
 function thumbCache(body,tab){
  if(tab==='looks')return CH.lookThumbs;
  if(tab==='style')return CH.hairThumbs[body]||(CH.hairThumbs[body]={});
  if(tab==='outfit')return CH.outfitThumbs[body]||(CH.outfitThumbs[body]={});
  const key=body+':'+tab;return CH.accessoryThumbs[key]||(CH.accessoryThumbs[key]={});
 }
 function thumbItems(body,tab,filter){
  if(tab==='style')return HAIRSTYLES.filter(h=>(!h.body||h.body.includes(body))&&!grown(h.id,body));
  if(tab==='outfit')return OUTFITS.filter(o=>filter==='All'||o.category===filter);
  if(tab==='looks')return CH.kept.filter(k=>k.body===body);
  return (RIDER_ACCESSORIES[tab]||[]).filter(a=>a.id!=='none'||SPOTS[tab]);
 }
 function thumbRequest(){
  if(!CH.open||!CH.renderer||!G.horse.riderLib||!CH.draft)return null;
  const tab=CH.tab,looks=tab==='looks',body=looks?CH.kept.find(k=>!CH.lookThumbs[k.id]&&!CH.thumbFailed.has(k.body+'|looks|'))?.body:CH.draft.body||'f',filter=tab==='outfit'?CH.filter:'';
  if(!body||tab!=='style'&&tab!=='outfit'&&!looks&&!RIDER_ACCESSORIES[tab])return null;
  const key=[body,tab,filter].join('|'),cache=thumbCache(body,tab);
  if(CH.thumbFailed.has(key)||thumbItems(body,tab,filter).every(i=>cache[i.id]))return null;
  return {body,tab,filter,key,renderer:CH.renderer};
 }
 function thumbCurrent(job){
  return CH.open&&CH.thumbJob===job&&!job.cancelled&&CH.renderer===job.renderer&&
   !job.rendererState.closing&&(job.tab==='looks'||(CH.draft.body||'f')===job.body)&&CH.tab===job.tab&&
   (job.tab!=='outfit'||CH.filter===job.filter);
 }
 function cancelThumbJob(){
  if(CH.thumbTimer){clearTimeout(CH.thumbTimer);CH.thumbTimer=0;}
  if(CH.thumbJob)CH.thumbJob.cancelled=true;
 }
 function syncThumbJob(){
  const request=thumbRequest(),job=CH.thumbJob;
  if(job){
   if(!request||job.key!==request.key||job.renderer!==request.renderer)cancelThumbJob();
   // Do not race shader polling or material disposal by starting another mannequin here.
   return;
  }
  if(!request){if(CH.thumbTimer){clearTimeout(CH.thumbTimer);CH.thumbTimer=0;}return;}
  if(CH.thumbTimer)return;
  // Let the completed grid and input event paint before the first expensive construction.
  CH.thumbTimer=setTimeout(()=>{CH.thumbTimer=0;const next=thumbRequest();if(next)runThumbJob(next);},32);
 }
 async function thumbTurn(job){
  await new Promise(resolve=>setTimeout(resolve,16));
  return thumbCurrent(job);
 }
 async function compileThumb(job,scene,camera,rt){
  if(!thumbCurrent(job))return false;
  if(typeof job.renderer.compileAsync==='function'){
   job.rendererState.compiles++;
   try{
    const renderer=job.renderer,target=renderer.getRenderTarget();let compiling;
    // Program output color space/tone mapping depend on the current target.
    // Bind only for the synchronous compile call, never while its promise is polling.
    try{renderer.setRenderTarget(rt);compiling=renderer.compileAsync(scene,camera);}
    finally{renderer.setRenderTarget(target);}
    await compiling;
   }finally{job.rendererState.compiles--;disposeRetiredThumbRenderer(job.rendererState);}
   if(!thumbCurrent(job))return false;
  }
  return thumbCurrent(job);
 }
 function paintThumb(job,id,url){
  if(!thumbCurrent(job))return;
  thumbCache(job.body,job.tab)[id]=url;
  const action=job.tab==='looks'?'look:'+id:job.tab==='style'?'style:'+id:job.tab==='outfit'?'outfit:'+id:'accessory:'+job.tab+':'+id;
  const card=$('chGrid').querySelector('[data-ch="'+action+'"]');
  if(card){let img=card.querySelector('img');if(img)img.src=url;else{img=document.createElement('img');img.alt='';img.src=url;const icon=card.querySelector('.ic');if(icon)icon.replaceWith(img);else card.prepend(img);}}
 }
 function readThumb(job,scene,camera,rt,buf){
  const renderer=job.renderer,target=renderer.getRenderTarget();if(renderer===CH.renderer)CH.keeper?.bring(scene);
  try{renderer.setRenderTarget(rt);renderer.render(scene,camera);renderer.readRenderTargetPixels(rt,0,0,rt.width,rt.height,buf);}
  finally{renderer.setRenderTarget(target);}
 }
 function thumbPixels(width,height,exposure=1){
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  const ctx=canvas.getContext('2d'),pixels=ctx.createImageData(width,height),buf=new Uint8Array(width*height*4),lut=new Uint8Array(256);
  for(let i=0;i<256;i++){const v=Math.min(1,i/255*exposure);lut[i]=Math.round(255*(v<=.0031308?12.92*v:1.055*Math.pow(v,1/2.4)-.055));}
  return {canvas,buf,url(quality){for(let y=0;y<height;y++)for(let x=0;x<width;x++){const a=((height-1-y)*width+x)*4,b=(y*width+x)*4;pixels.data[b]=lut[buf[a]];pixels.data[b+1]=lut[buf[a+1]];pixels.data[b+2]=lut[buf[a+2]];pixels.data[b+3]=255;}ctx.putImageData(pixels,0,0);return canvas.toDataURL('image/jpeg',quality);}};
 }
 async function runThumbJob(request){
  const job={...request,id:++CH.thumbSerial,cancelled:false,rendererState:thumbRendererState(request.renderer)};
  CH.thumbJob=job;
  const slot=job.tab==='style'?'hairJob':job.tab==='outfit'?'outfitJob':'accessoryJob';CH[slot]=job;
  let rig=null,rt=null;
  try{
   if(!await thumbTurn(job))return;
   const lib=G.horse.riderLib,kit=await lib.kit(job.body);
   if(!thumbCurrent(job))return;
   const cache=thumbCache(job.body,job.tab),items=thumbItems(job.body,job.tab,job.filter).filter(i=>!cache[i.id]);
   if(!items.length)return;
   const hair=job.tab==='style',kept=job.tab==='looks',outfit=kept||job.tab==='outfit',neck=job.tab==='neckwear',onSkin=SKIN_TABS.has(job.tab),spot=SPOTS[job.tab],nearHand=job.tab==='hands';
   const W=outfit?216:192,H=outfit?288:192,pixels=thumbPixels(W,H,hair?1.15:1);
   rt=new THREE.WebGLRenderTarget(W,H,{samples:4});
   const sc=new THREE.Scene();sc.background=new THREE.Color(hair?'#e9dcbc':'#ddd8c8');
   sc.add(new THREE.HemisphereLight(hair?0xe4ebff:0xfff7e9,hair?0x4a3e7a:0x626758,hair?1.35:2));
   const light=new THREE.DirectionalLight(0xfff2e2,hair?2.3:2.5);light.position.set(...(hair?[1.6,3.2,3]:[2,3,4]));sc.add(light);
   if(hair){const rim=new THREE.DirectionalLight(0xa9b8ff,1.3);rim.position.set(-2,2.6,-2.6);sc.add(rim);const fill=new THREE.DirectionalLight(0xfff6ea,2.4);fill.position.set(.8,1.8,2.2);sc.add(fill);}
   const cam=new THREE.PerspectiveCamera(30,W/H,.05,20),head=new THREE.Vector3();
   const neutral=hair?{body:job.body,helmet:'none',hair:'#765a46',skin:'#e3a37d',shirt:'#a19c95',pants:'#cfcac2',boots:'#8d8781',outfit:'riding',eyes:'brown',eyewear:'none',earrings:'none',neckwear:'none'}:
    outfit?{body:job.body,hairStyle:job.body==='f'?'ponytail':'short',hair:'#4a2e1c',skin:'#e3a37d',helmet:'none'}:
    {body:job.body,hairStyle:job.body==='f'?'bun':onSkin?'short':'lowbun',hair:onSkin?'#8a4a26':'#68422d',skin:onSkin?'#efc4a2':'#e3a37d',helmet:'none',outfit:'riding',shirt:'#3d4a6e',eyewear:'none',earrings:'none',neckwear:'none',freckles:'none',paint:'none',...(spot?{pants:'#d3c7b1',boots:'#5a3a26',outfit:'polo',legs:'none',feet:'none',hands:'none'}:{})};
   const look=item=>kept?item.look:hair?{...neutral,hairStyle:item.id}:outfit?{...neutral,...outfitPalette(item)}:{...neutral,[job.tab]:item.id,...(item.col&&job.tab==='legs'?{pants:item.col}:{})};
   // Connected outfits are already local factories. Keep native imported outfits supported.
   if(outfit&&!kit.connectedWardrobe&&typeof lib.outfitFor==='function'){
    await lib.outfitFor(kit,look(items[0]).outfit);if(!thumbCurrent(job))return;
   }
   if(!await thumbTurn(job))return;
   rig=lib.build(kit,look(items[0]));rig.hairStage=true;rig.hairNear=()=>false;sc.add(rig.root);rig.root.rotation.y=hair?1.8:outfit?.22:job.tab==='earrings'?.60:nearHand?.12:job.tab==='legs'?-1.02:spot?-.62:.16;
   const idle=rig.action('idle');if(idle)idle.setEffectiveWeight(1);rig.mixer.update(.05);
   if(outfit){cam.position.set(0,.97,3.9);cam.lookAt(0,.91,0);}
   else if(spot){const legs=job.tab==='legs',y=(legs?.735:.255)*(job.body==='m'?1.03:1);cam.position.set(0,y+.10,legs?1.30:1.42);cam.lookAt(0,y,0);}
   else if(!hair){cam.position.set(0,(neck?1.50:1.66)+kit.proportionLift,neck?1:.78);cam.lookAt(0,(neck?1.43:1.65)+kit.proportionLift,0);}
   for(const item of items){
    if(!await thumbTurn(job))return;
    if(outfit&&!kit.connectedWardrobe&&typeof lib.outfitFor==='function'){
     await lib.outfitFor(kit,look(item).outfit);if(!thumbCurrent(job))return;
    }
    rig.setLook(look(item));
    if(kept){await rig.hairReady?.();if(!thumbCurrent(job))return;}
    // Native imported outfit attachment can finish in a microtask, connected factories are synchronous.
    await Promise.resolve();if(!thumbCurrent(job))return;
    await Promise.resolve();if(!thumbCurrent(job))return;
    rig.root.updateWorldMatrix(true,true);rig.updateHairMass?.();
    if(hair){rig.bones.Head.getWorldPosition(head);head.y+=.04;cam.position.set(head.x+.07,head.y+.12,head.z+1);cam.lookAt(head.x,head.y-.035,head.z);}
    else if(onSkin){rig.bones.Head.getWorldPosition(head);cam.position.set(head.x+.012,head.y+.088,head.z+.60);cam.lookAt(head.x+.012,head.y+.078,head.z);}   // only the face
    else if(spot&&job.tab!=='feet'){offerHand(rig,1);if(nearHand){rig.bones.hand_l.getWorldPosition(head);const big=job.body==='m'?1.32:1;cam.position.set(head.x-.02,head.y+.10*big,head.z+.47*big);cam.lookAt(head.x+.004,head.y+.046*big,head.z);}}
    if(!await compileThumb(job,sc,cam,rt))return;
    // An input event queued during compilation gets a turn before the synchronous readback.
    if(!await thumbTurn(job))return;
    readThumb(job,sc,cam,rt,pixels.buf);
    paintThumb(job,item.id,pixels.url((hair||outfit)?.86:.9));
   }
  }catch(error){if(thumbCurrent(job)){CH.thumbFailed.add(job.key);console.warn('Character previews unavailable',error);}}
  finally{
   // No material is disposed or replaced while its compileAsync promise is polling it.
   try{if(rig)rig.dispose();}catch(error){console.warn('Character preview cleanup failed',error);}
   try{if(rt)rt.dispose();}catch(error){console.warn('Character preview target cleanup failed',error);}
   if(CH[slot]===job)CH[slot]=null;
   if(CH.thumbJob===job)CH.thumbJob=null;
   syncThumbJob();
  }
 }

 /* ---- the grid ---------------------------------------------------------------------- */
 function renderChar(){
  if(!CH.open)return;
  const s=G.save.fresh(); if(!s)return;
  const d=CH.draft, cat=CATS.find(c=>c[0]===CH.tab)||CATS[0];readKept(s);
  CH.thumbs=thumbCache(d.body||'f','style');CH.thumbKey=d.body||'f';
  syncThumbJob();
  lastCategory[cat[2]]=cat[0];
  chRoot.querySelectorAll('.ch-group').forEach(b=>{const on=b.dataset.ch==='group:'+cat[2];b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on));});
  chRoot.querySelectorAll('.ch-cat').forEach(b=>{const on=b.dataset.ch==='tab:'+CH.tab;b.hidden=b.dataset.chGroup!==cat[2];b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on));});
  $('chStrip').setAttribute('aria-label',(CH_GROUPS.find(g=>g[0]===cat[2])||CH_GROUPS[0])[1]+' categories');
  if(CH.shown!==CH.tab){   // the shelf that is open is never out of sight, and a bit of its neighbours shows
   CH.shown=CH.tab;const strip=$('chStrip'),on=strip.querySelector('.ch-cat.on'),a=strip.getBoundingClientRect(),b=on?.getBoundingClientRect();
   if(b?.width){if(b.left-44<a.left)strip.scrollLeft+=b.left-44-a.left;else if(b.right+44>a.right)strip.scrollLeft+=b.right+44-a.right;}
  }
  $('chHead').textContent=CH.tab==='outfit'?'Wardrobe · '+OUTFITS.length+' looks':CH.tab==='looks'?'My looks · '+CH.kept.length+' of '+LOOKS:cat[1];
  $('chFilters').hidden=CH.tab!=='outfit';
  $('chGrid').classList.toggle('ch-outfits',CH.tab==='outfit'||CH.tab==='looks');
  if(CH.tab==='outfit')$('chFilters').innerHTML=['All','Riding','Ranch','Everyday','Adventure'].map(c=>'<button class="ch-filter'+(CH.filter===c?' on':'')+'" data-ch="filter:'+c+'" aria-pressed="'+(CH.filter===c)+'">'+c+'</button>').join('');
  let h='';
  if(CH.tab==='style'){
   const cur=riderHairId(d.hairStyle,d.body);
   for(const hs of HAIRSTYLES.filter(x=>!x.body||x.body.includes(d.body||'f'))){
    const th=CH.thumbs[hs.id]||(grown(hs.id,d.body)?hairPicture(hs.id):'');
    h+='<button class="ch-card'+(cur===hs.id?' sel':'')+'" data-ch="style:'+hs.id+'" aria-pressed="'+(cur===hs.id)+'">'+(th?'<img alt="" src="'+th+'">':'<span class="ic">'+SVGI(ICO.style)+'</span>')+'<span class="lb">'+esc(hs.label)+'</span></button>';
   }
  }else if(CH.tab==='outfit'){
   const selected=displayOutfit(OUTFITS.find(o=>o.id===d.outfit)||OUTFITS[0],d.body),thumbs=CH.outfitThumbs[d.body||'f']||{};
   h+='<div class="ch-look-note"><strong>'+esc(selected.label)+'</strong>'+esc(selected.desc)+'<br>All '+(OUTFITS.length-1)+' looks are yours, and the jacket of your club. Choose a look, then make it your own with colours.</div>';
   for(const original of OUTFITS.filter(o=>CH.filter==='All'||o.category===CH.filter)){
    const o=displayOutfit(original,d.body);
    const on=(d.outfit||'riding')===o.id;
    h+='<button class="ch-card'+(on?' sel':'')+'" data-ch="outfit:'+o.id+'" aria-pressed="'+on+'" title="'+esc(o.desc)+'">'+(thumbs[o.id]?'<img alt="" src="'+thumbs[o.id]+'">':'<span class="ic" style="font-size:34px;justify-content:center">'+o.icon+'</span>')+'<span class="lb">'+esc(o.label)+(o.id==='club'&&!myClub()?' · for clubs':'')+'</span></button>';
   }
  }else if(CH.tab==='looks'){
   const now=lookId(slim(fitOf({rider:d}))),free=LOOKS-CH.kept.length;
   h+='<div class="ch-look-note" role="status">'+(CH.said||'Keep the whole rider as you see it now, from hair to boots, and change back with one tap.')+'</div>';
   for(const k of CH.kept){
    const o=displayOutfit(OUTFITS.find(o=>o.id===k.look.outfit)||OUTFITS[0],k.body),on=k.id===now,th=CH.lookThumbs[k.id];
    h+=CH.away===k.id?'<div class="ch-kept ch-asks"><b>Take this look away?</b><button class="ch-filter on" data-ch="drop:'+k.id+'">Take away</button><button class="ch-filter" data-ch="away:">Keep it</button></div>'
     :'<div class="ch-kept"><button class="ch-card'+(on?' sel':'')+'" data-ch="look:'+k.id+'" aria-pressed="'+on+'">'+(th?'<img alt="" src="'+th+'">':'<span class="ic">'+SVGI(ICO.outfit)+'</span>')+'<span class="lb">'+esc(o.label)+'</span></button><button class="ch-away" data-ch="away:'+k.id+'" aria-label="Take this look away" title="Take away">\u2715</button></div>';
   }
   if(free)h+='<button class="ch-card ch-keep" data-ch="keep"><span class="ic"><svg viewBox="0 0 24 24" width="100%" height="100%" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linecap="round"><path d="M12 6v12M6 12h12"/></svg></span><span class="lb">Keep this look</span></button>';
  }else if(RIDER_ACCESSORIES[CH.tab]){
   const thumbs=CH.accessoryThumbs[(d.body||'f')+':'+CH.tab]||{};
   h+='<div class="ch-look-note">'+(CH.tab==='paint'?'Painted on just for fun. It washes off whenever you like.':CH.tab==='freckles'?'They take the colour of your rider\u2019s own skin.':CH.said||SPOTS[CH.tab]?CH.said||GEAR_NOTE[CH.tab]:'Add the finishing touches. Each piece is free to mix with any outfit.')+'</div>';
   for(const a of RIDER_ACCESSORIES[CH.tab]){
    const on=(d[CH.tab]||'none')===a.id,mine=hasGear(s,CH.tab,a.id),buy=mine?'':'<button class="ch-get" data-ch="get:'+CH.tab+':'+a.id+'" aria-label="Get '+esc(a.label)+' for '+a.cost+' dust"><span>✨ '+a.cost+'</span></button>';
    h+=(buy?'<div class="ch-kept">':'')+'<button class="ch-card'+(on?' sel':'')+'" data-ch="accessory:'+CH.tab+':'+a.id+'" aria-pressed="'+on+'">'+(a.id==='none'&&!SPOTS[CH.tab]?'<span class="ic">'+SVGI(ICO.bare)+'</span>':thumbs[a.id]?'<img alt="" src="'+thumbs[a.id]+'">':'<span class="ic" style="color:'+(a.col||a.a||'#6d5134')+'">'+SVGI(ICO[CH.tab])+'</span>')+'<span class="lb">'+esc(a.label)+'</span></button>'+(buy?buy+'</div>':'');
   }
  }else if(CH.tab==='eyes'){
   for(const e of EYES)h+='<button class="ch-card'+((d.eyes||'brown')===e.id?' sel':'')+'" data-ch="eyes:'+e.id+'"><span class="sw" style="background:radial-gradient(circle,#111 0 22%,'+e.col+' 24% 62%,#f4f1ea 64%)"></span><span class="lb">'+esc(e.label)+'</span></button>';
  }else{
   if(['shirt','pants','boots'].includes(CH.tab))h+='<div class="ch-look-note">Make this look your own. Colours apply to the clothes you are wearing.</div>';
   const items=ALL_ITEMS.filter(i=>i.slot===CH.tab&&onShelf(s,i));
   for(const it of items){
    const on=String(d[CH.tab]||'').toLowerCase()===String(it.col).toLowerCase()||(d[CH.tab]==null&&CH.tab==='helmet'&&false);
    const locked=!allowed(s,it);
    const face=it.col==='none'?'<span class="ic">'+SVGI(ICO.bare)+'</span>':'<span class="sw" style="background:'+it.col+'"></span>';
    h+='<button class="ch-card'+(on?' sel':'')+'" data-ch="'+(locked?'unlock:'+it.id:'pick:'+CH.tab+':'+it.col)+'" title="'+esc(it.label)+'">'+face+'<span class="lb">'+esc(it.label)+'</span>'+(locked?'<span class="lock">✨ '+it.cost+'</span>':'')+'</button>';
   }
  }
  $('chGrid').innerHTML=h;
  $('chDust').textContent=String(s.dust||0); $('chCoins').textContent=String(s.coins|0);
  chRoot.querySelector('[data-ch="zoom"]').classList.toggle('on',CH.zoom);
  $('chSave').textContent=s.rider&&s.rider.made?'Save':'Saddle up!';
 }
 const esc=v=>String(v==null?'':v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
 function setDraft(patch){
  // An identical card selection keeps the current preview and progressive grid intact.
  // A same-outfit palette reset still applies whenever any requested colour differs.
  if(Object.keys(patch).every(k=>Object.prototype.hasOwnProperty.call(CH.draft,k)&&CH.draft[k]===patch[k]))return;
  Object.assign(CH.draft,patch);
  CH.draft.hairStyle=riderHairId(CH.draft.hairStyle,CH.draft.body);
  /* a character of the other body is another character: build her; otherwise just dress this one */
  if(CH.R){if(CH.R.rig&&CH.R.rig.kit.body!==(CH.draft.body==='m'?'m':'f')){stageRider();CH.thumbKey='';setTimeout(()=>{if(CH.open&&CH.tab==='style')renderChar();},400);}else lookOnStage();}
  renderChar();
 }
 const pickOne=list=>list[Math.floor(Math.random()*list.length)];
 function surprise(){
  const s=G.save.fresh(); if(!s)return;
  const pick=slot=>{const L=ALL_ITEMS.filter(i=>i.slot===slot&&allowed(s,i));return L.length?L[Math.floor(Math.random()*L.length)].col:null;};
  const styles=HAIRSTYLES.filter(x=>!x.body||x.body.includes(CH.draft.body||'f'));
  setDraft({hairStyle:styles[Math.floor(Math.random()*styles.length)].id,hair:pick('hair'),skin:pick('skin'),shirt:pick('shirt'),pants:pick('pants'),boots:pick('boots'),
   helmet:Math.random()<0.5?'none':pick('helmet'),eyes:EYES[Math.floor(Math.random()*EYES.length)].id,
   outfit:OUTFITS.filter(o=>o.id!=='club')[Math.floor(Math.random()*(OUTFITS.length-1))].id,
   ...Object.fromEntries(Object.entries(RIDER_ACCESSORIES).map(([slot,items])=>[slot,Math.random()<({paint:.75,freckles:.5,legs:.35,feet:.35,hands:.45}[slot]||0)?'none':pickOne(items.filter(a=>hasGear(s,slot,a.id))).id]))});
 }

 /* ---- open, close, save ------------------------------------------------------------- */
 function openChar(tab,options={}){
  const s=G.save.fresh(); if(!s)return;
  try{G.hidePanels();}catch(e){}
  CH.draft=fitOf(s); if(tab){turnFor(CH.tab,tab);CH.tab=tab;} CH.onBack=typeof options.onBack==='function'?options.onBack:null;
  CH.zoom=CH.byHand=false;CH.near=CH.turn=CH.offer=0;CH.shown='';
  CH.open=true; chRoot.classList.add('on'); document.body.classList.add('se-char-open');
  const load=$('load');if(load){load.classList.add('behind');$('chNote').textContent='Your ranch is being built';$('chNote').hidden=false;}else $('chNote').hidden=true;
  $('chName').value=String(s.playerName||'');
  if(!CH.renderer)buildStage(); else sizeStage();
  stageRider();
  CH.thumbFailed.clear();renderChar();
  cancelAnimationFrame(CH.raf); CH.raf=requestAnimationFrame(frame);
  /* the thumbnails want her skeleton; draw the grid again once it is in */
  setTimeout(()=>{if(CH.open&&CH.tab==='style')renderChar();},250);
 }
 function closeChar(){
  if(!CH.open)return;
  CH.open=false; CH.onBack=null; cancelThumbJob();
  chRoot.classList.remove('on'); document.body.classList.remove('se-char-open');$('load')?.classList.remove('behind');
  cancelAnimationFrame(CH.raf);
  if(CH.R){CH.holder.remove(CH.R.g);dropRider(CH.R);CH.R=null;}
  // compileAsync retains material-program references until its polling finishes.
  // Hide the old stage immediately, but return its context only after that promise settles.
  retireThumbRenderer(CH.renderer,CH.disp||[]);
  try{const cv=$('chCanvas');if(cv)cv.remove();}catch(e){}
  CH.renderer=null; CH.keeper=null; CH.scene=null; CH.disp=[]; CH.warm=null;
 }
 function saveChar(){
  const d=ownGear(CH.draft), name=String($('chName').value||'').trim().slice(0,14);
  G.save.sync(s=>{Object.assign(s.rider,{shirt:d.shirt,pants:d.pants,hair:d.hair,skin:d.skin,helmet:d.helmet,boots:d.boots,hairStyle:d.hairStyle,body:d.body,outfit:d.outfit||'riding',eyes:d.eyes||'brown',...accessoryFit(d)});if(name)s.playerName=name;});
  closeChar();
  finishCreator(name);
 }
 chRoot.addEventListener('click',e=>{
  const b=e.target.closest&&e.target.closest('[data-ch]'); if(!b)return;
  const [op,a1,a2]=b.dataset.ch.split(':');
  if(op==='back'){const back=CH.onBack;closeChar();if(back)setTimeout(back,0);}
  else if(op==='close')closeChar();
  else if(op==='save')saveChar();
  else if(op==='undo'){const s=G.save.fresh();if(s)setDraft(fitOf(s));}
  else if(op==='group'){if(lastCategory[a1]){turnFor(CH.tab,lastCategory[a1]);CH.said='';CH.tab=lastCategory[a1];comeNear();lookOnStage();renderChar();$('chGrid').scrollTop=0;}}
  else if(op==='tab'){turnFor(CH.tab,a1);CH.tab=a1;CH.away=-1;CH.said='';comeNear();lookOnStage();renderChar();$('chGrid').scrollTop=0;}
  else if(op==='style'){const other=CH.draft.hairStyle!==a1;comeNear();lookOnStage();setDraft({hairStyle:a1});if(other&&!still()&&!CH.turn)Promise.resolve(CH.R?.rig?.hairReady?.()).then(()=>{if(CH.open&&!CH.drag)CH.turn=1;},()=>{});}
  else if(op==='outfit'){const o=OUTFITS.find(o=>o.id===a1);if(o?.id==='club'&&!myClub())toast(CLUB_FIRST);else if(o)setDraft(outfitPalette(o));}
  else if(op==='filter'){CH.filter=a1;renderChar();}
  else if(op==='eyes'){comeNear();setDraft({eyes:a1});}
  else if(op==='accessory'&&RIDER_ACCESSORIES[a1]){comeNear();CH.said='';setDraft(wornAs(a1,accessoryId(a1,a2)));}
  else if(op==='get')getGear(a1,a2);
  else if(op==='pick'){comeNear();lookOnStage();setDraft({[a1]:b.dataset.ch.split(':').slice(2).join(':')});}
  else if(op==='unlock'){G.ui.dispatch('wd:unlock:'+a1);const it=itemById(a1),s=G.save.fresh();if(it&&s&&s.wardrobe.owned[it.id])setDraft({[it.slot]:it.col});else renderChar();}
  else if(op==='keep')keepLook();
  else if(op==='look'){const k=CH.kept.find(k=>k.id===a1);CH.away=-1;CH.said='';if(k)setDraft(fitOf({rider:k.look}));renderChar();}
  else if(op==='away'){CH.away=a1||-1;CH.said='';renderChar();}
  else if(op==='drop')dropLook(a1);
  else if(op==='zoom'){CH.zoom=!CH.zoom;CH.byHand=true;lookOnStage();renderChar();}
  else if(op==='dice')surprise();
  else if(op==='body')setDraft({body:CH.draft.body==='m'?'f':'m'});
  else if(op==='turn')CH.spin+=Math.PI/2;
  else if(op==='rname'){$('chName').value=RIDER_NAMES[Math.floor(Math.random()*RIDER_NAMES.length)];}
 });
 addEventListener('resize',()=>{if(CH.open)sizeStage();});
 G.on('escape',()=>{if(CH.open){closeChar();return true;}return false;});
 /* while it is up the horse holds still and the keys belong to the name field */
 window.addEventListener('keydown',e=>{
  if(!CH.open)return;
  if(e.code==='Tab')return; // Shared menu focus owns keyboard traversal.
  if(document.activeElement&&document.activeElement.id==='chName'){if(e.code==='Enter')saveChar();return;}
  if(e.code==='Escape'){closeChar();e.preventDefault();}
  e.stopImmediatePropagation();
 },true);
 G.on('tick',()=>{if(CH.open){const p=G.horse.player;if(p)p.speed=0;}});
 /* ---- Season Store ---------------------------------------------------------------------- */
 function seasonStoreHtml(s){
  const sn=G.time.seasonNow(), def=sn.def, items=SEASON_OUTFITS[def.id]||[], tok=(s.tokens&&s.tokens.n)||0;
  const days=Math.max(0,Math.ceil((sn.end-Date.now())/864e5));
  return '<div class="evrow">'+def.emoji+' <b>'+def.name+' · Season Store</b><span style="font-size:11px">'+def.desc+' Closes in '+days+' day'+(days===1?'':'s')+'; what you buy stays yours.</span><span style="flex:none">🎟️ <b>'+tok+'</b></span></div>'
   +items.map(it=>{const own=!!s.wardrobe.owned[it.id];
    return '<div class="evrow"><span style="flex:none;width:14px;height:14px;border-radius:50%;background:'+it.col+'"></span> <b>'+it.label+'</b><span style="font-size:11px">'+(it.kind==='tack'?'🤠 Western · Epic Ranger set: saddle, pad, bridle, shoes':SLOT_LBL[it.slot])+'</span>'
     +'<span style="flex:none">'+(own?'<span style="font-size:11px;color:#8c7a63">owned ✓</span>':'<button data-fx="wd:season:'+it.id+'" '+(tok>=it.cost?'':'disabled')+'>'+it.cost+' 🎟️</button>')+'</span></div>';}).join('')
   +'<span style="font-size:11px;color:#8c7a63">Season tokens come from the Trail Pass as the season goes on. Outfits you own are worn from 🛍️ Shop → 🧢 Outfit.</span>';
 }
 G.ui.lbTab({id:'store',label:'🛍️ Season Store',render(s){return seasonStoreHtml(s);}});
 function openStore(){G.hidePanels();G.ui.openLB();const b=$('lbPanel')&&$('lbPanel').querySelector('[data-lbtab="store"]');if(b)b.click();}
 /* ---- actions ------------------------------------------------------------------------------ */
 const rerenderOutfit=()=>{const sp=$('shopPanel');if(sp&&sp.style.display==='flex')G.ui.openShop('outfit');const rp=$('riderPanel');if(rp&&rp.style.display==='flex')G.ui.rerender('riderPanel');};
 G.ui.action('wd',(a,el)=>{
  const op=a[0]; let msg='',ok=false;
  if(op==='wear'){const slot=a[1],val=a.slice(2).join(':'),same=ALL_ITEMS.filter(i=>i.slot===slot&&i.col.toLowerCase()===val.toLowerCase()),s0=G.save.fresh(),it=same.find(i=>allowed(s0,i))||same[0];   // two shelves can sell the same colour: the one that is owned counts
   G.save.sync(s=>{if(it&&!allowed(s,it)){msg='That one is still locked — '+it.cost+'✨ dust.';return;}s.rider[slot]=val;ok=true;});
   if(ok){applyLocal();msg=it?it.label+' — looking sharp! 🧢':'Looking sharp! 🧢';}}
  else if(op==='unlock'){const it=itemById(a[1]);if(!it)return;
   G.save.sync(s=>{if(s.wardrobe.owned[it.id])return;if((s.dust||0)<it.cost){msg='Not enough dust — '+it.cost+'✨ needed, you have '+(s.dust||0)+'.';return;}s.dust-=it.cost;s.wardrobe.owned[it.id]=1;s.rider[it.slot]=it.col;ok=true;});
   if(ok){applyLocal();G.sChime();msg='✨ Unlocked the '+it.label+'!';}}
  else if(op==='set'&&a[1]==='prestige'){G.save.sync(s=>{if(!prestigeOwned(s)){msg='The prestige set is not yours yet.';return;}Object.assign(s.rider,{helmet:PRESTIGE_SET.helmet,shirt:PRESTIGE_SET.shirt,pants:PRESTIGE_SET.pants,boots:PRESTIGE_SET.boots});ok=true;});if(ok){applyLocal();G.sGem();msg='👑 Dressed to the nines.';}}
  else if(op==='hair'){const hs=HAIRSTYLES.find(h=>h.id===a[1]);if(!hs)return;G.save.sync(s=>{if(hs.body&&!hs.body.includes(s.rider.body||'f')){msg='That style does not suit this body.';return;}s.rider.hairStyle=hs.id;ok=true;});if(ok){applyLocal();msg='💇 '+hs.label+'.';}}
  else if(op==='body'){G.save.sync(s=>{s.rider.body=a[1]==='m'?'m':'f';s.rider.hairStyle=riderHairId(s.rider.hairStyle,s.rider.body);ok=true;});applyLocal();msg=a[1]==='m'?'👦 Cowboy.':'👧 Cowgirl.';}
  else if(op==='outfit'){const o=OUTFITS.find(x=>x.id===a[1]);if(!o)return;if(o.id==='club'&&!myClub()){toast(CLUB_FIRST);return;}G.save.sync(s=>{Object.assign(s.rider,outfitPalette(o));ok=true;});applyLocal();msg=o.icon+' '+o.label+'.';}
  else if(op==='eyes'){const e=EYES.find(x=>x.id===a[1]);if(!e)return;G.save.sync(s=>{s.rider.eyes=e.id;ok=true;});applyLocal();msg='👁️ '+e.label+' eyes.';}
  else if(op==='name'){const v=String(el&&el.value||'').trim().slice(0,14);G.save.sync(s=>{s.playerName=v||s.playerName;});return;}
  else if(op==='dice'){const nm=RIDER_NAMES[Math.floor(Math.random()*RIDER_NAMES.length)];G.save.sync(s=>{s.playerName=nm;});const inp=$('riderPanel')&&$('riderPanel').querySelector('[data-fxin="wd:name"]');if(inp)inp.value=nm;msg='🎲 '+nm+' it is.';toast(msg);return;}
  else if(op==='done'){const inp=$('riderPanel')&&$('riderPanel').querySelector('[data-fxin="wd:name"]');finishCreator(inp?String(inp.value||'').trim().slice(0,14):'');return;}
  else if(op==='creator'){openChar();return;}
  else if(op==='store'){openStore();return;}
  else if(op==='season'){const it=SEASON_ITEMS.find(i=>i.id===a[1]);if(!it)return;const sn=G.time.seasonNow();
   G.save.sync(s=>{if(s.wardrobe.owned[it.id]){msg='Already yours.';return;}if(!(SEASON_OUTFITS[sn.def.id]||[]).includes(it)){msg='That outfit is out of season.';return;}
    s.tokens=s.tokens||{key:'',n:0};if((s.tokens.n||0)<it.cost){msg='Not enough season tokens — '+it.cost+'🎟️ needed.';return;}s.tokens.n-=it.cost;s.wardrobe.owned[it.id]=1;
    if(it.kind==='tack'){s.tack=s.tack||[];for(const sl of G.tables.GEAR_SLOTS)s.tack.push(G.horse.genGear('Epic',sl,{set:it.set,style:'western'}));}else s.rider[it.slot]=it.col;ok=true;});
   if(ok){if(it.kind==='tack'){G.horse.refreshTack();}else applyLocal();G.money.refreshWallet();G.sGem();msg='🛍️ '+it.label+(it.kind==='tack'?' — four Epic pieces in your locker!':' — yours to keep.');const lp=$('lbPanel');if(lp&&lp.style.display==='flex')openStore();}}
  if(msg)toast(msg);
  if(ok){G.money.refreshWallet();rerenderOutfit();}
 });
 G.ui.careHeader((s,h)=>'<button data-fx="wd:creator" style="font-size:11px">🧑 Rider</button>');
 /* ---- what club mates see ---------------------------------------------------------------- */
 G.on('netPos',(payload,s,h)=>{const r=(s&&s.rider)||{};payload.rhs=r.hairStyle||'long';if(typeof payload.hs!=='object')payload.hs=payload.rhs;payload.bt=r.boots||null;payload.bo=r.body||'f';payload.of=r.outfit||'riding';payload.ey=r.eyes||'brown';payload.ew=accessoryId('eyewear',r.eyewear);payload.er=accessoryId('earrings',r.earrings);payload.nw=accessoryId('neckwear',r.neckwear);payload.fk=accessoryId('freckles',r.freckles);payload.fp=accessoryId('paint',r.paint);payload.lg=accessoryId('legs',r.legs);payload.fo=accessoryId('feet',r.feet);payload.gv=accessoryId('hands',r.hands);payload.bd=prestigeOwned(s)?1:0;payload.ss=G.horse.TACK()&&G.horse.TACK().saddle&&G.horse.TACK().saddle.userData.style==='western'?'western':'english';});
 G.on('remote',(m,r)=>{
  if(!r||!r.rider)return;
  const bo=m.bo==='m'?'m':'f';
  const fit={shirt:m.s||DEF_SHIRT,pants:m.p||DEF_PANTS,hair:m.hr||null,skin:m.sk||null,helmet:m.hm||null,boots:m.bt||null,hairStyle:riderHairId(String(m.rhs||(typeof m.hs==='string'?m.hs:'long')).slice(0,32),bo),body:bo,
   outfit:OUTFITS.some(o=>o.id===m.of)?m.of:'riding',eyes:EYES.some(e=>e.id===m.ey)?m.ey:'brown',...accessoryFit({eyewear:m.ew,earrings:m.er,neckwear:m.nw,freckles:m.fk,paint:m.fp,legs:m.lg,feet:m.fo,hands:m.gv})};
  const k=lookKey(fit);
  if(r.rider._twLook!==k&&!applyRiderLook(r.rider,fit)&&r.rider.setLook&&G.horse.makeRider){   // false until she is in; tries again next packet
   /* the character said no: another body is another rider, so build that one where this one sits */
   const old=r.rider,par=old.g.parent,nr=G.horse.makeRider(fit);
   if(par){nr.g.position.copy(old.g.position);nr.g.rotation.copy(old.g.rotation);nr.g.scale.copy(old.g.scale);par.remove(old.g);par.add(nr.g);}
   old._dead=true;try{old._dispose&&old._dispose();}catch(e){}
   r.rider=nr; applyRiderLook(nr,fit);
  }
  const badge=!!m.bd; if(badge!==!!r.badge){r.badge=badge;try{G.net.retag(r);}catch(e){}}
 });
 G.ui.profileSection((name,r)=>r&&r.badge?'<div style="font-size:12px"><span style="background:#d4af37;color:#3a2a10;border-radius:8px;padding:1px 8px;font-weight:800">👑 PRESTIGE</span></div>':'');
 G.on('wallet',s=>{G.ui.hud.stat('dustEl','✨ '+(s.dust||0));});
 G.on('state',o=>{const s=G.save.fresh()||{};const r=s.rider||{};const inv=s.tack||[];
  o.rider={shirt:r.shirt||null,pants:r.pants||null,helmet:r.helmet||null,skin:r.skin||null,hair:r.hair||null,boots:r.boots||null,hairStyle:r.hairStyle||null,body:r.body||null,outfit:r.outfit||null,eyes:r.eyes||null,...accessoryFit(r),made:!!r.made,name:s.playerName||null,dust:s.dust||0,tokens:(s.tokens&&s.tokens.n)||0,owned:Object.keys((s.wardrobe&&s.wardrobe.owned)||{}).length,prestige:prestigeOwned(s)};
  const T=G.horse.TACK();
  o.tack={n:inv.length,maxLvl:inv.reduce((m,t)=>Math.max(m,t.lvl||1),0),parts:s.parts||0,kits:{kit1:(s.items&&s.items.kit1)||0,kit2:(s.items&&s.items.kit2)||0,kit3:(s.items&&s.items.kit3)||0},saddleStyle:T&&T.saddle?T.saddle.userData.style||null:null,sets:Object.keys(G.tables.TACK_SETS).length};});
 /* ---- Bo the Saddler, the tack missions, dailies and achievements ------------------------ */
 G.quest.types.tacklvl=(m,val,prog)=>Math.max(prog,typeof val==='number'?val:0);   // snapshot: the highest level any piece has reached
 const M1={ch:'Bo’s Workbench',npc:'saddler',label:'Raise a piece of tack to Lv 2',text:'Bo here. Every upgrade adds +0.5 to the piece’s main stat, and +0.25 to its second stat if it has one. Open 🛍️ Shop → 🐎 Tack, buy a Toolkit I from me (or take the free weekly one), and press ⬆ on any piece. Bring it to Lv 2, then equip it to improve your horse’s effective stats. The tack room previews the gain before you pay.',type:'tacklvl',goal:2,reward:{c:200,xp:40},twKit:'kit1'};
 const M2={ch:'The Old Toolkit',npc:'saddler',label:'Raise a piece of tack to Lv 8',text:'You have the hands for it. Take one piece all the way to Lv 8 — Toolkit II from Lv 4, Toolkit III for the last step. Chests, my stall and stripped spares will get you the kits.',type:'tacklvl',goal:8,reward:{c:600,g:3,xp:120},twKit:'kit3'};
 G.quest.story.insertBefore(Math.min(4,G.quest.STORY.length),[M1],'tw-m1');
 G.quest.story.insertBefore(Math.min(14,G.quest.STORY.length),[M2],'tw-m2');
 G.world.addNPC({id:'saddler',name:'Bo the Saddler',icon:'🧰',x:56,z:-42,hat:'#5a3d22',shirt:'#8a6a45',idle:'Leather wants oil and a saddle wants a rider. Show me what you are sitting on and I will make it better.',role:{open:'tack',label:'🧰 Saddlery'}});
 G.world.mapMarkers.push({x:56,z:-42,glyph:'🧰',label:"Bo's Saddlery"});
 G.quest.addDaily({type:'tackup',icon:'🧰',label:'Upgrade or merge a piece of tack',goal:1,r:{c:120,g:2,p:15}});
 const maxLvl=s=>(s.tack||[]).reduce((m,t)=>Math.max(m,t.lvl||1),0);
 const legendFull=s=>{const inv=s.tack||[];return s.horses.some(h=>{const c={};for(const sl of G.tables.GEAR_SLOTS){const it=h.gear&&inv.find(t=>t.id===h.gear[sl]);const st=it&&G.horse.gearSet(it);if(st&&G.tables.TACK_SETS[st].rarity==='Legendary')c[st]=(c[st]||0)+1;}return Object.values(c).some(n=>n>=4);})?1:0;};
 /* leaderboard exclusive: the top rung of the weekly Merit Stars ladder is a Legendary piece */
 {const sp=G.tables.MILES&&G.tables.MILES.sp;if(sp&&!sp.tiers.some(t=>t[0]===800))sp.tiers.push([800,{g:12,k:2,gear:'Legendary'}]);}
 G.quest.addAch({id:'tack10',icon:'🐎',label:'Well stocked',desc:'Own 10 pieces of tack',v:s=>(s.tack||[]).length,goal:10,r:{k:1}});
 G.quest.addAch({id:'merge5',icon:'🔀',label:'Saddler\'s apprentice',desc:'Merge tack 5 times',v:s=>(s.stats&&s.stats.merges)||0,goal:5,r:{c:300}});
 G.quest.addAch({id:'saddler8',icon:'🧰',label:'Master Saddler',desc:'Raise a piece of tack to Lv 8 (unlocks the 👑 prestige set)',v:maxLvl,goal:8,r:{g:3}});
 G.quest.addAch({id:'legendset',icon:'✨',label:'Legend in leather',desc:'Wear all four pieces of one Legendary set (unlocks the 👑 prestige set)',v:legendFull,goal:1,r:{g:5}});
 G.quest.addAch({id:'season3',icon:'🛍️',label:'Dressed for the season',desc:'Buy 3 seasonal outfits',v:s=>Object.keys((s.wardrobe&&s.wardrobe.owned)||{}).filter(k=>SEASON_ITEMS.some(i=>i.id===k)).length,goal:3,r:{g:2}});
 /* ---- per frame: apply the look once the sculpt is in, pay mission kits, open the creator */
 let lastIdx=-1, acc=0, creatorChecked=false;
 const autoCreator=!(location.search.includes('qa=')&&!location.search.includes('qa=tack'));
 /* A new player does not wait for the whole ranch: as soon as the rider's files are in she can be dressed, in front of
    the loading picture, and the ranch goes on being built behind it (class "behind" in ranch-intro.css). */
 const riderWaits=()=>{const load=$('load');return !!load&&!load.classList.contains('load-failed')&&!!G.horse.riderLib?.ready?.('f')&&!!G.horse.makeRider;};
 const greetNewcomer=()=>{creatorChecked=true;const s=G.save.fresh();if(s&&autoCreator&&!(s.rider&&s.rider.made))openChar();};
 G.on('tick',(dt,t)=>{
  if(!creatorChecked&&riderWaits())greetNewcomer();
  if(!$('load')){
   if(greeting){const greet=greeting;greeting=null;greet();}
   if(CH.open&&!$('chNote').hidden&&!CH.noted){CH.noted=true;$('chNote').textContent='Your ranch is ready';setTimeout(()=>{$('chNote').hidden=true;},6000);}
  }
  const R=G.horse.player.rider;
  if(R&&R.mesh&&R._twLook!==localLook){if(!localFit)refreshLocal();
   /* the character says no to another body: rebuild her, once per look */
   if(localFit&&!applyRiderLook(R,localFit)&&R.setLook&&R._twReload!==localLook){R._twReload=localLook;G.horse.reloadHorses('rider');}}
  acc+=dt; if(acc<0.5)return; acc=0;
  setClubJacket(myClub()||{});   // a new crest or colour is on every jacket at once
  const idx=G.quest.storyIdx();
  if(idx!==lastIdx){lastIdx=idx;
   for(const m of [M1,M2]){const at=G.quest.STORY.indexOf(m);if(at>=0&&at<idx){let paid=false;G.save.sync(s=>{s.mig=s.mig||{};const tag='tw-kit-'+m.twKit+'-'+m.goal;if(s.mig[tag])return;s.mig[tag]=1;s.items=s.items||{};s.items[m.twKit]=(s.items[m.twKit]||0)+1;paid=true;});
    if(paid)toast('🧰 Bo tucks a Tack Toolkit '+({kit1:'I',kit2:'II',kit3:'III'})[m.twKit]+' into your saddlebag.');}}}
  if(!creatorChecked&&!$('load'))greetNewcomer();   // the Character screen, the first time
 });
 G.on('rebuild',()=>{refreshLocal();});
 G.on('boot',s=>{refreshLocal(s);const f=localFit;if(f&&grown(f.hairStyle,f.body))lockFile(THREE,f.hairStyle+(f.helmet==='none'?'':'-h')).catch(()=>{});});   // her own hair is under way before she is
 /* handles for QA */
 /** the jacket of my club over the trousers and boots I have on; false as long as I ride for myself */
 const wearClubJacket=()=>{if(!myClub())return false;G.save.sync(s=>{s.rider=s.rider||{};s.rider.outfit='club';s.rider.shirt=OUTFITS.find(o=>o.id==='club').palette[0];});setClubJacket(myClub());applyLocal();return true;};
 G.wardrobe={wearClubJacket,GEAR,applyLocal,addClothes,WARDROBE,OUTFITS,HAIRSTYLES,EYES,ACCESSORIES:RIDER_ACCESSORIES,SEASON_OUTFITS,PRESTIGE_SET,RIDER_NAMES,applyRiderLook,prestigeOwned,fitOf,missions:[M1,M2],openChar,closeChar,stageRig:()=>CH.R?.rig||null,charState:()=>({open:CH.open,tab:CH.tab,draft:CH.draft&&Object.assign({},CH.draft),rider:!!CH.R,thumbs:Object.keys(CH.thumbs).length,outfitThumbs:Object.keys(CH.outfitThumbs[CH.draft&&CH.draft.body||'f']||{}).length,thumbnailJob:CH.thumbJob&&{id:CH.thumbJob.id,body:CH.thumbJob.body,tab:CH.thumbJob.tab,filter:CH.thumbJob.filter,cancelled:CH.thumbJob.cancelled},thumbnailScheduled:!!CH.thumbTimer,pendingShaderCompiles:CH.renderer?thumbRendererState(CH.renderer).compiles:0})};
}
