/* Tack somebody has made at Bo's bench. The whole design lives in the piece's id, one letter for every choice:
 *   own_pad_0c4k2m3a1  =  slot, then shape, leather, cloth, second colour, edge, metal, print, stitching, trim, emblem, name
 * So a piece of one's own is kept, worn, drawn and seen by others exactly like every other piece, and no free word can hide
 * in it: what it is called comes out of its colours and its shape. Pure rules, no drawing. */
const freeze=v=>{if(v&&typeof v==='object'){Object.values(v).forEach(freeze);Object.freeze(v);}return v;};
export const SLOTS=freeze(['saddle','pad','bridle','shoes']);
/** from: the herb that gives this colour (kettle/plan.mjs); without it the colour is there from the start */
export const LEATHER=freeze([
 {id:'havana',name:'Havana',hex:'#4d3324'},{id:'chestnut',name:'Chestnut',hex:'#70412b'},{id:'tan',name:'Saddle Tan',hex:'#a06c42'},{id:'natural',name:'Honey',hex:'#c09662'},
 {id:'black',name:'Black',hex:'#26242a'},{id:'white',name:'Ivory',hex:'#ddd3c0'},{id:'grey',name:'Slate',hex:'#62666c'},{id:'rose',name:'Dusty Rose',hex:'#b57c84',from:'clover'},
 {id:'forest',name:'Forest',hex:'#37503c',from:'mint'},{id:'ochre',name:'Ochre',hex:'#b28237',from:'barley'},{id:'sage',name:'Sage',hex:'#7d8b6a',from:'sage'},{id:'plum',name:'Plum',hex:'#5a3b58',from:'thyme'},
 {id:'navy',name:'Navy',hex:'#2f4262',from:'juniper'},{id:'oxblood',name:'Oxblood',hex:'#6b2b2f',from:'hip'},{id:'copper',name:'Copper',hex:'#a95c33',from:'kingcup'},{id:'midnight',name:'Midnight',hex:'#33305a',from:'phlox'}]);
export const CLOTH=freeze([
 {id:'snow',name:'Snow',hex:'#ece8de'},{id:'cream',name:'Cream',hex:'#dccdaa'},{id:'sand',name:'Sand',hex:'#b89c72'},{id:'cocoa',name:'Cocoa',hex:'#6b4c39'},{id:'coal',name:'Coal',hex:'#2f2f34'},{id:'pewter',name:'Pewter',hex:'#8b9095'},
 {id:'barn',name:'Barn Red',hex:'#96332f'},{id:'sky',name:'Sky',hex:'#8fb6d2'},{id:'pine',name:'Pine',hex:'#2f5743'},{id:'harbour',name:'Harbour',hex:'#2c4a74'},
 {id:'rose',name:'Clover Pink',hex:'#dd9aae',from:'clover'},{id:'berry',name:'Raspberry',hex:'#b0345f',from:'clover'},{id:'mint',name:'Mint',hex:'#a5d3bb',from:'mint'},{id:'teal',name:'Lagoon',hex:'#2b8783',from:'mint'},
 {id:'straw',name:'Straw',hex:'#e0c273',from:'barley'},{id:'honey',name:'Honeycomb',hex:'#c8922f',from:'barley'},{id:'sage',name:'Desert Sage',hex:'#98a885',from:'sage'},{id:'olive',name:'Olive',hex:'#6b7142',from:'sage'},
 {id:'lilac',name:'Lilac',hex:'#c0a5d8',from:'thyme'},{id:'heather',name:'Heather',hex:'#8d5f97',from:'thyme'},{id:'ice',name:'Ice',hex:'#bddbe6',from:'juniper'},{id:'denim',name:'Juniper Blue',hex:'#4c739e',from:'juniper'},
 {id:'scarlet',name:'Rose Hip',hex:'#c8372f',from:'hip'},{id:'coral',name:'Coral',hex:'#ea8a73',from:'hip'},{id:'sun',name:'Marigold',hex:'#f0b32c',from:'kingcup'},{id:'orange',name:'Pumpkin',hex:'#d9722b',from:'kingcup'},
 {id:'violet',name:'Night Violet',hex:'#5f439c',from:'phlox'},{id:'midnight',name:'Midnight',hex:'#27285a',from:'phlox'}]);
export const METAL=freeze([{id:'brass',name:'Brass',hex:'#c9a75c'},{id:'silver',name:'Silver',hex:'#ccd1d4'},{id:'copper',name:'Copper',hex:'#c4835a'},{id:'iron',name:'Black iron',hex:'#55575c'},{id:'rose',name:'Rose gold',hex:'#dba893'},{id:'gold',name:'Gold',hex:'#e2bd55'}]);
export const PRINT=freeze([{id:'none',name:'Plain',word:''},{id:'stripe',name:'Stripes',word:'Striped'},{id:'plaid',name:'Plaid',word:'Plaid'},{id:'check',name:'Checks',word:'Checked'},{id:'dots',name:'Dots',word:'Dotted'},{id:'stars',name:'Stars',word:'Starry'},{id:'hearts',name:'Hearts',word:'Hearts'},{id:'daisies',name:'Daisies',word:'Daisy'},{id:'blanket',name:'Blanket bands',word:'Blanket'},{id:'shoes',name:'Horseshoes',word:'Lucky'}]);
export const STITCH=freeze([{id:'quilt',name:'Diamonds'},{id:'chevron',name:'Chevrons'},{id:'lattice',name:'Squares'},{id:'herringbone',name:'Herringbone'},{id:'scroll',name:'Scrolls'}]);
export const TRIM=freeze([{id:'piping',name:'Piping'},{id:'double',name:'Double piping'},{id:'braid',name:'Braided'},{id:'scallop',name:'Scalloped'},{id:'studded',name:'Studs'}]);
export const EMBLEM=freeze(['none','star','rose','leaf','feather','crescent','snowflake','flame','wave','bolt','wheat','compass','shell','moth','maple','lavender','thistle','crystal','pearl','laurel','vine'].map(id=>({id,name:{none:'None',crescent:'Moon',bolt:'Lightning',wheat:'Wheat',moth:'Butterfly',maple:'Maple leaf'}[id]||id[0].toUpperCase()+id.slice(1)})));
export const SHAPE=freeze({
 saddle:[{id:'trail',name:'Trail Saddle'},{id:'roper',name:'High Saddle'},{id:'endurance',name:'Light Saddle'},{id:'show',name:'Show Saddle'},{id:'barrel',name:'Round Saddle'}],
 pad:[{id:'square',name:'Square Pad'},{id:'round',name:'Round Pad'},{id:'swallowtail',name:'Swallowtail Pad'},{id:'scallop',name:'Scalloped Pad'},{id:'shield',name:'Shield Pad'}],
 bridle:[{id:'classic',name:'Trail Bridle'},{id:'browband',name:'Browband Bridle'},{id:'crescent',name:'Crescent Bridle'},{id:'plaited',name:'Braided Bridle'},{id:'crown',name:'Crown Bridle'}],
 shoes:[{id:'wraps',name:'Wraps'},{id:'boots',name:'Boots'},{id:'guards',name:'Hoof Guards'},{id:'ribbon',name:'Ribbon Wraps'},{id:'plated',name:'Plated Boots'}]});
/** the choices in the order of the letters */
export const FIELDS=freeze(['shape','leather','cloth','second','edge','metal','print','stitch','trim','emblem','name']);
export const LIST=freeze({leather:LEATHER,cloth:CLOTH,second:CLOTH,edge:CLOTH,metal:METAL,print:PRINT,stitch:STITCH,trim:TRIM,emblem:EMBLEM,name:[{id:'no',name:'No name'},{id:'yes',name:'With the name'}]});
export const listOf=(slot,field)=>field==='shape'?SHAPE[slot]:LIST[field];
const ofHide=c=>c.slot==='shoes'&&(c.shape===1||c.shape===4);
/** which choices say anything about this piece: a bridle has no cloth, and a plain pad no second colour */
export function asks(c){
 if(c.slot==='saddle')return ['shape','leather','edge','metal','stitch','trim','emblem'];
 if(c.slot==='bridle')return ['shape','leather','edge','metal','stitch','emblem'];
 if(c.slot==='pad')return ['shape','cloth','print',...(c.print?['second']:[]),'edge','stitch','trim','metal','emblem','name'];
 return ofHide(c)?['shape','leather','edge','metal','stitch','emblem']:['shape','cloth','print',...(c.print?['second']:[]),'edge','leather','metal','emblem'];
}
const ID=new RegExp('^own_('+SLOTS.join('|')+')_([0-9a-z]{'+FIELDS.length+'})$');
/** the same look always has the same id: what does not show is not kept */
export function tidy(c){const o={slot:c.slot},shows=new Set(asks(c));for(const f of FIELDS){const n=listOf(c.slot,f).length,v=c[f]|0;o[f]=shows.has(f)?Math.max(0,Math.min(n-1,v)):0;}return o;}
export const idOf=c=>{const o=tidy(c);return 'own_'+o.slot+'_'+FIELDS.map(f=>o[f].toString(36)).join('');};
export function read(id){const m=typeof id==='string'&&ID.exec(id);if(!m)return null;const o={slot:m[1]};for(let i=0;i<FIELDS.length;i++){const v=parseInt(m[2][i],36);if(v>=listOf(o.slot,FIELDS[i]).length)return null;o[FIELDS[i]]=v;}return idOf(o)===id?o:null;}
/** what it is called: colour, print, shape */
export function nameOf(c){const main=c.slot==='saddle'||c.slot==='bridle'||ofHide(c)?LEATHER[c.leather]:CLOTH[c.cloth],print=c.print?PRINT[c.print].word:'';return [main.name,print,SHAPE[c.slot][c.shape].name].filter(Boolean).join(' ');}
const STAT={saddle:'stamina',pad:'jump',bridle:'agility',shoes:'accel'},LABEL={saddle:'Saddle',pad:'Saddle pad',bridle:'Bridle',shoes:'Legwear'};
/** wool and coins. Every print takes one tuft more, for the second colour. */
export const COST=freeze({saddle:{wool:4,c:320},pad:{wool:6,c:160},bridle:{wool:2,c:240},shoes:{wool:5,c:140}});
export const costOf=c=>({wool:COST[c.slot].wool+(c.print?1:0),c:COST[c.slot].c});
const made=new Map(),KEEP=400;
/** the piece behind an id, in the same form as the pieces of the collections (tack-collection.mjs) */
export function ownTackPiece(id){
 if(made.has(id))return made.get(id);const c=read(id);if(!c)return null;const pick=f=>listOf(c.slot,f)[c[f]],hide=pick('leather'),cloth=pick('cloth'),edge=pick('edge'),stat=STAT[c.slot];
 // an entry of the catalogue, not of the saved game ('rarity' in quotes: the search of test-safe-chat-import for saved pieces passes it by)
 const piece=freeze({id,catalogId:id,own:true,name:nameOf(c),theme:'own',collectionId:'own',collectionName:'Made by you',slot:c.slot,slotLabel:LABEL[c.slot],priceCoins:null,currency:'own','rarity':'Common',bonus:{[stat]:1},primary:stat,style:c.slot==='saddle'||c.slot==='bridle'?'western':null,
  description:'Made at Bo’s bench. There is no other like it.',
  design:{own:true,leather:hide.hex,cloth:c.slot==='saddle'?edge.hex:c.slot==='bridle'||ofHide(c)?hide.hex:cloth.hex,second:pick('second').hex,print:pick('print').id,accent:edge.hex,metal:pick('metal').hex,lining:'#e8dfcd',pattern:pick('stitch').id,profile:pick('shape').id,trim:pick('trim').id,ornament:pick('emblem').id,named:!!c.name,variant:0}});
 if(made.size>=KEEP)made.delete(made.keys().next().value);made.set(id,piece);return piece;
}
/** In the sun everything on a horse comes out paler than its swatch, and red and brown turn towards pink. So that the horse wears the colour
    somebody picked, the dye is deeper: kind 'cloth', 'edge' or 'leather'. */
const DYE={cloth:.76,edge:.65,leather:.37},bent=new Map();
export function dyed(hex,kind){const key=kind+hex;if(bent.has(key))return bent.get(key);
 const l=[1,3,5].map(i=>{const v=parseInt(hex.slice(i,i+2),16)/255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;}),red=l[0]>0?Math.max(0,l[0]-Math.max(l[1],l[2]))/l[0]:0,k=DYE[kind];
 const grey=l[0]*.2126+l[1]*.7152+l[2]*.0722,rich=v=>Math.max(0,grey+(v-grey)*1.14);
 const out='#'+[rich(l[0])*k,rich(l[1])*k*(1-.10*red),rich(l[2])*k*(1-.42*red)].map(v=>Math.min(1,v)).map(v=>Math.round(255*(v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055)).toString(16).padStart(2,'0')).join('');bent.set(key,out);return out;}
/** may this be used yet? known: the herbs that have been found */
export const open=(row,known)=>!row.from||!!known?.has?.(row.from);
export const lockedIn=(c,known)=>asks(c).filter(f=>!open(listOf(c.slot,f)[c[f]],known));
/** something pretty to begin with, and the dice: colours that go together, only from those that are there */
const MATCH=[['havana','cream','barn','brass'],['black','coal','snow','silver'],['tan','sand','harbour','copper'],['chestnut','pine','cream','brass'],['white','sky','snow','silver'],['grey','pewter','sky','silver'],['natural','barn','cream','gold'],
 ['rose','rose','berry','rose'],['forest','mint','teal','silver'],['ochre','honey','straw','gold'],['sage','sage','cream','copper'],['plum','lilac','heather','silver'],['navy','denim','ice','silver'],['oxblood','scarlet','cream','gold'],['copper','orange','sun','brass'],['midnight','midnight','lilac','gold'],['black','violet','lilac','silver'],['white','ice','denim','rose'],['havana','teal','coral','copper'],['navy','midnight','sun','gold']];
const at=(list,id)=>Math.max(0,list.findIndex(r=>r.id===id));
export function dice(slot,known,rnd=Math.random){
 const free=MATCH.filter(m=>open(LEATHER[at(LEATHER,m[0])],known)&&open(CLOTH[at(CLOTH,m[1])],known)&&open(CLOTH[at(CLOTH,m[2])],known)),m=free[Math.floor(rnd()*free.length)],n=l=>Math.floor(rnd()*l.length);
 return tidy({slot,shape:n(SHAPE[slot]),leather:at(LEATHER,m[0]),cloth:at(CLOTH,m[1]),second:at(CLOTH,m[2]),edge:at(CLOTH,m[2]),metal:at(METAL,m[3]),print:rnd()<.35?0:1+Math.floor(rnd()*(PRINT.length-1)),stitch:n(STITCH),trim:n(TRIM),emblem:n(EMBLEM),name:rnd()<.5?1:0});
}
export const FIRST=freeze({saddle:tidy({slot:'saddle',leather:2,edge:3,metal:0,trim:0,emblem:1}),pad:tidy({slot:'pad',cloth:1,print:2,second:6,edge:6,metal:0,emblem:1,name:1}),bridle:tidy({slot:'bridle',leather:2,edge:3,metal:0,emblem:1}),shoes:tidy({slot:'shoes',cloth:1,edge:6,leather:2,metal:0,emblem:1})});
/** Making it: takes the wool and the coins and lays the piece into the tack room. Making the same again only says so. */
export function makeIt(save,c,known){
 const id=idOf(c),piece=ownTackPiece(id);if(!piece||!save||typeof save!=='object')return {ok:false,code:'unknown'};if(lockedIn(tidy(c),known).length)return {ok:false,code:'colour'};
 const list=Array.isArray(save.tack)?save.tack:save.tack=[],there=list.find(t=>t?.catalogId===id);if(there)return {ok:true,changed:false,code:'have',item:there,piece};
 if(list.filter(t=>read(t?.catalogId)).length>=MOST)return {ok:false,code:'full'};
 const want=costOf(read(id)),b=save.bench||={wool:0};if((b.wool||0)<want.wool)return {ok:false,code:'wool',needed:want.wool-(b.wool||0)};if((save.coins||0)<want.c)return {ok:false,code:'coins',needed:want.c-(save.coins||0)};
 b.wool-=want.wool;save.coins-=want.c;b.made=Math.min(999,(b.made||0)+1);
 const item={id:'made_'+id.slice(4),catalogId:id,collectionId:'own',slot:piece.slot,name:piece.name,rarity:piece.rarity,bonus:{...piece.bonus},primary:piece.primary,secondary:null,lvl:1,merged:0,set:null,style:piece.style};
 list.push(item);return {ok:true,changed:true,code:'made',item,piece};
}
/** so many pieces of one's own in the tack room, and so many tufts in the basket */
export const MOST=60,BASKET=99;
/** unpicking a piece that nobody wears gives half of its wool back */
export function unpick(save,id){const list=save?.tack||[],i=list.findIndex(t=>t?.catalogId===id&&read(id));if(i<0)return {ok:false,code:'unknown'};if((save.horses||[]).some(h=>h?.gear?.[list[i].slot]===list[i].id))return {ok:false,code:'worn'};const back=Math.floor(costOf(read(id)).wool/2);list.splice(i,1);const b=save.bench||={wool:0};b.wool=Math.min(BASKET,(b.wool||0)+back);return {ok:true,wool:back};}
