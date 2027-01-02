/* What may stand where in a ranch that is not the child's own.

   Anybody can write a save, and whatever stands in it may be drawn: a coat the game does not know is printed as it
   stands, and "home", "come" and "photo" are ids of ours as well as words of a message. So it is not enough that the
   game knows a word. EVERY PLACE of the save has a rule here, and takes nothing else:

     one(kind)     one id, exactly as it stands in the table that belongs to this place (KINDS below)
     set(kind)     several of them, each once, in the order of the alphabet
     list(rule)    rows in the order they stand in; where the game writes one row a week or an event, only the first of them
     form(...)     ids that the game itself joins or numbers, at the few places where it writes them
     num(max)      a number with an upper limit and at most three digits that say something: 54321 comes in as 54300
     name(kind)    a name from the game's own lists (safe-names.mjs)
     no(which)     an id made up on the spot (a saddle, a lantern): replaced by a number of our own, the same one everywhere
     gone          the game writes it, and we leave it out on purpose
     proof(rule)   the same, but in her own ranch the game compares it letter by letter: the rule says how it looks there

   Her own ranch is not cut to these rules, it comes back whole. There they only tell which of its texts are the game's
   own (placesOf below, used by safe-import.mjs).

   A place without a rule is left out, and tools/test-safe-chat-import.mjs fails when the game writes one. So: a new
   place in the save gets a line in RANCH or HORSE, a new table gets a line in KINDS.
   Pure: no page, no storage. Runs in node. */
import {publicName} from './safe-names.mjs?v=safe-chat-2';
import {TACK_PIECES} from './tack-collection.mjs?v=bench-1';
import {ownTackPiece} from './own-tack.mjs?v=1';
import {JOURNEY_CHAPTERS,journeyGearId} from './features/rider-journey-rules.mjs?v=rider-journey-1';
import {BOUTIQUE,wearSlot} from './boutique-catalog.mjs?v=fair-1';
import {TALE,SCARVES,COATS,FEARS} from './foal-tale-rules.mjs?v=foal-tale-1';
import {IDS as LAND_IDS} from './keepsake/plan.mjs?v=1';
import {ISLES as SKY_ISLES,FEATHERS as SKY_FEATHERS} from './sky-isles/plan.mjs?v=sky-flights-1';
import {HERBS,HERB_IDS} from './kettle/plan.mjs?v=1';
import {TUFTS} from './bench/plan.mjs?v=1';
import {GUESTS as PARTY_GUESTS,COLOURS as PARTY_COLOURS,IDS as PARTY_GAMES} from './party/plan.mjs?v=1';
import {WISHES} from './new-year/plan.mjs?v=1';
import {TALE_IDS,STEPS} from './valley-tales/rules.mjs?v=valley-tales-3';
import {THINGS} from './hobs-round/houses.mjs?v=1';
import {CHESTS,RESTS} from './hobs-round/rules.mjs?v=1';
import {FAMILIES as YARD,CROPS} from './yard/plan.mjs?v=1';
import {FAMILIES} from './families/plan.mjs?v=1';
import {PIECES as ROOM_PIECES,WALLS as ROOM_WALLS,FLOORS as ROOM_FLOORS} from './house/plan.mjs?v=1';
import {ALBUMS as PHOTO_ALBUMS,TASKS as PHOTO_TASKS} from './photo-studio/albums.mjs?v=1';

const PHOTOS=PHOTO_TASKS.map(t=>t.id),ALBUM_PRIZES=PHOTO_ALBUMS.flatMap(a=>[a.id+'_half',a.id+'_all']);
const isMap=v=>!!v&&typeof v==='object'&&!Array.isArray(v),keys=o=>Object.keys(o||{}),ids=(l,k='id')=>(l||[]).map(x=>x[k]),flat=o=>Object.values(o||{}).flat();
const DAY_MS=864e5,FIRST=Date.UTC(2024,0,1);

/* ------------------------------------------------------------------ the tables, read from the running game ---------- */
const pairs=(o,id=x=>x[0])=>Object.entries(o||{}).flatMap(([k,l])=>l.map(x=>k+':'+id(x)));
export const KINDS={
 breed:G=>ids(G.tables.BREEDS3,0),
 coat:G=>[...G.tables.BREEDS3.map(b=>b[7]?.coat).filter(Boolean),...keys(G.tables.FANTASY_COAT)],
 ability:G=>G.tables.BREEDS3.map(b=>b[7]?.ability).filter(Boolean),
 variant:G=>[...pairs(G.horse.roster.COATS3),...[...G.tables.WILD_BREEDS,...flat(G.hunts.WILD_SEASON)].filter(w=>w.variant).map(w=>w.breed+':'+w.variant)],      // "bay:grulla"
 coatLabel:G=>G.breeding.COAT_LABELS,
 wildCoat:G=>ids(Object.values(G.breeding.WILD_COATS),'label'),
 mark:G=>keys(G.tables.MARKS),mark2:G=>keys(G.tables.MARKS2),
 mane:G=>ids(G.tables.HAIR_STYLES.mane),tail:G=>ids(G.tables.HAIR_STYLES.tail),
 trait:G=>keys(G.horse.roster.TRAITS3),
 classTrait:G=>keys(G.breeding.CLASS_TRAITS).filter(k=>G.breeding.CLASS_TRAITS[k].cls!=='prestige'),prestigeTrait:G=>keys(G.breeding.CLASS_TRAITS).filter(k=>G.breeding.CLASS_TRAITS[k].cls==='prestige'),
 pers:G=>G.tables.PERS_KEYS,stat:G=>G.tables.STAT_KEYS,
 worn:G=>G.mastery.ACC.map(a=>a.slot+':'+a.id),accessory:G=>[...ids(G.mastery.ACC),...ids(G.mastery.CUTS)],                                       // "mask:flymask-blue"
 fantasy:G=>flat(G.mastery.FANTASY_ACC).map(a=>a.fx+':'+a.id),
 slot:G=>G.tables.GEAR_SLOTS,noun:G=>Object.entries(G.tables.GEAR_NOUN),rarity:G=>G.tables.RARITIES,tackSet:G=>keys(G.tables.TACK_SETS),
 tackStyle:G=>G.tables.TACK_STYLES,statAdj:G=>Object.entries(G.tables.STAT_ADJ),statOf:G=>Object.entries(G.tables.STAT_OF),
 catalog:()=>TACK_PIECES.filter(p=>!p.premiumProduct).map(p=>[p.id,p.name]),collection:()=>[...ids(TACK_PIECES,'collectionId'),'own'],
 chapter:()=>JOURNEY_CHAPTERS.map(c=>[c.id,c.reward.gear.name]),journeyGear:()=>JOURNEY_CHAPTERS.map(c=>journeyGearId(c.id)),
 taleStep:()=>TALE.flatMap(c=>c.steps),
 shelf:()=>ids(BOUTIQUE.filter(i=>!['horse','decor','building'].includes(i.kind))),shelfWorn:()=>BOUTIQUE.filter(wearSlot).map(i=>wearSlot(i)+':'+i.id),                 // the New arrivals: "trail:petals"
 item:G=>[...keys(G.tables.FOODS3),...keys(G.tables.FEED_BAGS),...keys(G.breeding.POTIONS).map(k=>'pot_'+k),...HERB_IDS,'kit1','kit2','kit3'],
 potion:G=>keys(G.breeding.POTIONS),
 decor:G=>[...keys(G.tables.DECOR_CAT),...flat(G.seasons.STORE).filter(x=>x.kind==='decor').map(x=>x.id),...G.account.PRESTIGE_SHOP.filter(x=>x.decor).map(x=>x.decor)],
 building:G=>keys(G.ranch.BUILDINGS),plot:G=>keys(G.ranch.SLOTS),ranch:G=>ids(G.ranch.RANCHES),
 pet:G=>ids(G.tables.PETS3,'key'),
 event:G=>G.tables.EVENTS3.map(e=>[e.id,e.name]),diff:G=>ids(G.course.DIFFS,'k'),rideRank:G=>G.events.RACE_RANKS.map((r,i)=>String(i)),prizeTier:G=>[...ids(G.events.LB_PRIZES,'label'),...G.events.LB_OLD_TIERS],bundle:G=>ids(G.events.BUNDLES3),
 deed:G=>[...new Set([...ids(G.quest.DAILYQ,'type'),...ids(G.storyQuests.SIDEQ,'type'),...ids(G.quest.STORY,'type'),...ids(flat(G.seasons.CHALLENGES),'type'),...ids(G.breeding.FOAL_STORY,'type'),
  ...ids(G.tables.BOARDS,'k').filter(k=>k.startsWith('life_')).map(k=>k.slice(5))])],
 mission:G=>G.quest.STORY.map(m=>m.ch+'|'+m.label),missionLabel:G=>ids(G.quest.STORY,'label'),
 daily:G=>ids(G.quest.DAILYQ,'type'),achievement:G=>ids(G.quest.ACHS),npc:G=>ids(G.quest.NPC_DEFS),sideQuest:G=>ids(G.storyQuests.SIDEQ),starterCoat:G=>ids(G.storyQuests.STARTER_COATS,0),
 collection5:G=>[...keys(G.tables.COLL_SETS),'vistas','bottles'],chest:G=>ids(G.tables.CHESTS),region:G=>ids(G.tables.REGIONS).filter(Boolean),fishSpot:G=>ids(G.tables.FISH_SPOTS),trader:G=>ids(G.tables.TRADERS),
 emote:G=>keys(G.horse.RIDER_EMOTES),nameColour:G=>ids(G.riderRoad.NAME_COLOURS),roadDeed:G=>keys(G.riderRoad.DEEDS),
 season:G=>Array.from({length:G.time.seasonNow().row.n+1},(_,i)=>'S'+i),seasonId:G=>ids(G.tables.SEASONS),
 challenge:G=>ids(flat(G.seasons.CHALLENGES)),storeItem:G=>ids(flat(G.seasons.STORE)),seasonTack:G=>[...ids(G.tables.SEASONS),...ids(G.account.PRESTIGE_SHOP).map(k=>'prestige-'+k)],
 wear:G=>[...ids(G.wardrobe.WARDROBE),...G.wardrobe.GEAR,...ids(flat(G.wardrobe.SEASON_OUTFITS)),...flat(G.seasons.STORE).filter(x=>x.kind==='outfit').map(x=>'sn:'+x.id),'prestige'],
 outfit:G=>ids(G.wardrobe.OUTFITS),hairStyle:G=>ids(G.wardrobe.HAIRSTYLES),eyes:G=>ids(G.wardrobe.EYES),
 eyewear:G=>ids(G.wardrobe.ACCESSORIES.eyewear),earrings:G=>ids(G.wardrobe.ACCESSORIES.earrings),neckwear:G=>ids(G.wardrobe.ACCESSORIES.neckwear),freckles:G=>ids(G.wardrobe.ACCESSORIES.freckles),facePaint:G=>ids(G.wardrobe.ACCESSORIES.paint),riderLegs:G=>ids(G.wardrobe.ACCESSORIES.legs),riderFeet:G=>ids(G.wardrobe.ACCESSORIES.feet),riderHands:G=>ids(G.wardrobe.ACCESSORIES.hands),
 perk:G=>ids(G.account.PRESTIGE_SHOP),perkTint:G=>ids(G.account.PRESTIGE_SHOP.filter(x=>x.kind==='tint'),'val'),title:G=>G.account.TITLES,code:G=>keys(G.account.GIFT_CODES),build:G=>ids(G.account.NEWS,'v'),
 call:G=>[...ids(G.tables.SUMMON_TIERS),...ids(G.market.BANNERS),'pets'],door:G=>[...ids(G.market.KEY_DOORS),'starter'],loot:G=>keys(G.market.LOOT),
 hunt:G=>G.hunts.HUNTS.map(h=>h.def.id),house:G=>ids(G.houses.HOUSES),
 bottle:G=>ids(G.worldPkg.BOTTLES),sanctuary:G=>ids(G.worldPkg.SANCTUARIES),herd:G=>ids(G.worldPkg.HERD_KINDS),vista:G=>ids(G.vistas.LAND),expedition:G=>ids(G.social.EXPEDITIONS),
 contest:G=>[...ids(G.clubs.PHOTO_CONTESTS,'name'),'Weekly theme'],photoPrize:G=>ids(G.clubs.PHOTO_PRIZES),
 milestone:G=>Object.entries(G.tables.MILES).flatMap(([k,m])=>m.tiers.map((t,i)=>k+'_'+i)),
};
/* A table that is not there gives an empty kind, and its places stay empty: never an error, never everything. */
/* The designs of the shops, and every piece somebody can make at Bo's bench: those are on no list, the id says what it is. */
class Catalog extends Map{has(id){return super.has(id)||!!ownTackPiece(id);}get(id){return super.get(id)??ownTackPiece(id)?.name;}}
export const kindsOf=G=>Object.fromEntries(Object.entries(KINDS).map(([k,f])=>{let l=[];try{l=f(G)||[];}catch(e){}return [k,k==='catalog'?new Catalog(l):Array.isArray(l[0])?new Map(l):new Set(l)];}));

/* ------------------------------------------------------------------ the rules: (value, c, the thing it stands in, its key) ---------- */
const digit=f=>Object.assign(f,{number:true});                                                                               // a place that never holds a text
const three=v=>Math.abs(v)<1?Math.round(v*1000)/1000:Number(v.toPrecision(3));
const num=max=>digit(v=>typeof v==='number'&&Number.isFinite(v)?Math.min(max,Math.max(0,three(v))):undefined);
const int=max=>digit(v=>typeof v==='number'&&Number.isFinite(v)?Math.min(max,Math.max(0,Math.floor(three(v)))):undefined);
const at=max=>digit(v=>typeof v==='number'&&Number.isFinite(v)?Math.round(Math.min(max,Math.max(-max,v))*1000)/1000:undefined);  // a place on the map or a turn, as exact as the game writes it, never drawn
const number=digit(v=>v===null?null:Number.isInteger(v)&&v>0&&v<1e5?v:undefined);                                                 // the number of a horse: a key, never drawn
const yes=digit(v=>v===true||v===false||v===1||v===0?v:undefined);
export const time=digit(v=>typeof v==='number'&&v>=FIRST?Math.floor(Math.min(v,Date.now())/6e4)*6e4:undefined);
const until=digit(v=>typeof v==='number'&&v>=FIRST?Math.floor(Math.min(v,Date.now()+60*DAY_MS)/6e4)*6e4:undefined);
const text=(v,ok)=>v===''||typeof v==='string'&&v.length<120&&ok(v)?v:undefined;
const year=y=>+y>=2024&&+y<=new Date().getFullYear()+1;
const winter=digit(v=>v===0||v===1||Number.isInteger(v)&&year(v)?v:undefined);                                                      // the year of a feast, or that there was one
const mask=bits=>digit(v=>Number.isInteger(v)&&v>=0&&v<2**bits?v:undefined);                                                      // which posts are lit, one bit each: drawn as lights and dots, never as a number
/* What was taken, one bit each. A telephone number fits into thirty bits, so only how many comes along: the first ones, as many as it were. */
const taken=bits=>digit(v=>{const m=mask(bits)(v);return m===undefined?m:2**[...m.toString(2)].filter(b=>b==='1').length-1;});
const date=v=>{const n=+v,t=new Date(Math.floor(n/1e4),Math.floor(n/100)%100-1,n%100);return Number.isInteger(n)&&year(t.getFullYear())&&t.getFullYear()*1e4+(t.getMonth()+1)*100+t.getDate()===n?v:undefined;};      // 20261223, a mark of a day, never drawn
const day=v=>text(v,v=>{const t=new Date(v);return !isNaN(t)&&t.toDateString()===v&&year(t.getFullYear());});                 // "Wed Dec 23 2026"
const week=v=>text(v,v=>{let m=/^(\d{4})-(\d{1,2})$/.exec(v);if(m)return year(m[1])&&+m[2]<54&&String(+m[2])===m[2];m=/^(\d{4})-\d\d-\d\d$/.exec(v);return !!m&&year(m[1])&&!isNaN(new Date(v))&&new Date(v).toISOString().slice(0,10)===v;});
const month=v=>text(v,v=>{const m=/^(\d{4})-(\d{1,2})$/.exec(v);return !!m&&year(m[1])&&+m[2]<=12&&String(+m[2])===m[2];});
const hex=v=>v===null||typeof v==='string'&&/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v)?v:undefined;
const one=kind=>Object.assign((v,c)=>v===null||typeof v==='string'&&(Array.isArray(kind)?kind.includes(v):c.k[kind].has(v))?v:undefined,{kinds:Array.isArray(kind)?[]:[kind]});
const name=kind=>v=>typeof v==='string'&&v.trim()?publicName(v,kind):undefined;
const no=which=>Object.assign((v,c)=>v===null?null:c.no[which].get(v),{renumbers:true});
const horse=digit((v,c)=>v===null||c.horses.has(v)?v:undefined);                                                                    // one of the horses of this ranch
const index=max=>v=>/^\d{1,2}$/.test(v)&&+v<max&&String(+v)===v?v:undefined;
const gone=Object.assign(()=>undefined,{gone:true});
const proof=mine=>Object.assign(()=>undefined,{gone:true,mine});
const always=f=>Object.assign(()=>f(),{gone:true});
const either=(...rules)=>Object.assign((...a)=>{for(const r of rules){const x=r(...a);if(x!==undefined)return x;}},{of:rules,any:rules});
const form=(re,...parts)=>Object.assign((v,c)=>{const m=typeof v==='string'&&v.length<120?re.exec(v):null;return m&&parts.every((p,i)=>m[i+1]===undefined||m[i+1]!==''&&p(m[i+1],c)!==undefined)?v:undefined;},{of:parts});
const digits=max=>v=>+v<=max&&String(+v)===v?v:undefined;
const obj=places=>Object.assign((v,c)=>{
 if(!isMap(v))return v===null?null:undefined;
 const o={};for(const k of Object.keys(places))if(Object.hasOwn(v,k)){const p=c.path;c.path=p+'.'+k;const x=places[k](v[k],c,v,k);if(x!==undefined)o[k]=x;c.path=p;}
 for(const k of Object.keys(v))if(!Object.hasOwn(places,k))c.left.add(c.path+'.'+k);
 return o;
},{places});
/* Of no use without these: a last round without its event, a piece of decoration without its kind. */
const need=(must,rule)=>Object.assign((...a)=>{const o=rule(...a);return o&&must.every(k=>o[k]!=null)?o:o===null?null:undefined;},{of:[rule],whole:rule});
const map=(key,value,most=2000)=>Object.assign((v,c)=>{
 if(!isMap(v))return undefined;
 const o={};for(const k of Object.keys(v).sort().slice(0,most)){const to=key(k,c,v);if(to==null)continue;const x=value(v[k],c,v,k);if(x!==undefined)o[to]=x;}
 return o;
},{of:[key,value],key,value});
/* A few places by name, and beside them others whose names the game puts together. */
const both=(places,key,value)=>{const a=obj(places),b=map(key,value);return Object.assign((v,c)=>isMap(v)?{...a(Object.fromEntries(Object.entries(v).filter(([k])=>Object.hasOwn(places,k))),c),...b(Object.fromEntries(Object.entries(v).filter(([k])=>!Object.hasOwn(places,k))),c)}:undefined,{places,of:[a,b],any:[a,b]});};
/* by: what the game writes only once in this list, a row for each week or each event. */
const list=(rule,most=2000,by)=>Object.assign((v,c)=>Array.isArray(v)?v.slice(0,most).map(x=>rule(x,c,v)).filter((x,i,all)=>x!=null&&(!by||all.findIndex(y=>y&&[].concat(by).every(k=>y[k]===x[k]))===i)):undefined,{of:[rule],row:rule});
const set=(rule,most=200)=>Object.assign((v,c)=>Array.isArray(v)?[...new Set(v.slice(0,2000).map(x=>rule(x,c,v)).filter(x=>x!=null))].sort((a,b)=>typeof a==='number'?a-b:a<b?-1:1).slice(0,most):undefined,{of:[rule],row:rule});
const count=num(999000),tally=kind=>map(one(kind),count),marks=kind=>map(one(kind),either(yes,time));

/* How a course lies on the ground. A best time counts only for the very same course, so a letter less and the record is gone. */
const COURSE=proof(v=>typeof v==='string'&&v.length<=600&&/^\w{1,24}:-?\d{1,4}\.\d,-?\d{1,4}\.\d(\|\w{1,24}:-?\d{1,4}\.\d,-?\d{1,4}\.\d)*$/.test(v)?v:undefined);
const ROUTE=proof(v=>{try{const plain=x=>x===null||typeof x!=='object'?typeof x!=='string'||/^[\w-]{0,40}$/.test(x):Object.keys(x).every(plain)&&Object.values(x).every(plain),o=JSON.parse(v);return plain(o)&&JSON.stringify(o)===v?v:undefined;}catch(e){}});

/* ------------------------------------------------------------------ a horse ---------- */
const MONEY=num(99900000),STATS=map(one('stat'),num(20)),pct=num(100);
const gene=k=>v=>Array.isArray(v)&&v.length===2&&v.every(a=>a===k||a===(k==='E'||k==='A'?k.toLowerCase():'n'))?v:undefined;      // E or e, A or a, and of the others the letter or "n"
const look=(c,kind,id)=>c.k[kind].get?.(id),nameOf=(kind,id)=>(v,c,o)=>look(c,kind,o[id]);                                                                         // not what the save says, but what our table says
const variant=(v,c,o)=>v===null||typeof v==='string'&&c.k.variant.has(o.breed+':'+v)?v:undefined;                             // a named coat of this breed, not of another one
const worn=kind=>map((k,c)=>[...c.k[kind].keys()].some(x=>x.startsWith(k+':'))?k:undefined,(v,c,o,k)=>typeof v==='string'&&c.k[kind].has(k+':'+v)?v:undefined);                                              // a mask on the head, not on the legs
/* A row of prizes is "S12". A season of the year is "frost-2026"; before there were real seasons the row stood there too. */
const turn=form(/^([a-z]+)-(\d{4})$/,one('seasonId'),v=>year(v)?v:undefined),SEASON=either(one('season'),turn);
const WILD=obj({since:time,breed:one('breed'),coat:one('wildCoat'),bred:yes});
const SOURCE=one(['shop','market','summon','season','weekly','club','photo','breed','story','exclusive','wild','door','leaderboard','bundle','bounty','rescue','loyal','native-models','pass','qa','tale']);
export const HORSE=obj({
 id:number,name:name('horse'),breed:one('breed'),colors:obj({body:hex,mane:hex,page:form(/^[0-6]{3}$/)}),lands:map(one(LAND_IDS),int(210)),coat:one('coat'),ability:one('ability'),
 horn:yes,rainbow:yes,wings:yes,dragon:yes,glow:yes,foal:yes,out:yes,painted:yes,bareback:yes,mutant:yes,egg:yes,newCoat:yes,variantFound:yes,fav:yes,stray:yes,rescueClover:yes,noName:yes,taleFoal:yes,little:yes,scarf:one(SCARVES),
 stats:map(one('stat'),num(10)),sxp:map(one('stat'),num(99900)),level:int(50),xp:num(99900),bond:pct,bondDay:obj({date:day,n:num(1000)}),needs:obj({hunger:pct,thirst:pct,clean:pct,happy:pct}),
 born:time,hatched:either(yes,time),eggLaid:time,eggWarm:int(99),eggWarmAt:time,stars:int(6),src:SOURCE,pers:one('pers'),sex:one(['m','f']),
 traits:set(one('trait'),5),trait:need(['id'],obj({id:one('classTrait'),lvl:int(3)})),prestige:need(['id'],obj({id:one('prestigeTrait'),lvl:int(3)})),traitHow:one(['fresh','levelled','mutated','inherited']),
 variant,
 coatLabel:one('coatLabel'),coatHow:one(['mirror','wild','mutation','genes']),recipeHit:one('breed'),
 mark:one('mark'),markCol:hex,mark2:one('mark2'),maneAppearance:obj({source:one(['natural','dyed']),color:hex}),tailCol:hex,studCol:hex,hairCol:obj({ribbon:hex}),trail:hex,tack:hex,
 hair:obj({mane:one('mane'),tail:one('tail')}),
 acc:worn('worn'),accGear:map(one(['pad','bridle']),either(v=>v===''?v:undefined,no('tack'))),fx:worn('fantasy'),   // accGear: the piece a pad or bridle from the shop was put over
 gear:map(one('slot'),no('tack')),saddleStyle:one(['english','western']),
 blood:map(one('breed'),pct),genes:obj(Object.fromEntries(['E','A','Cr','D','G','Rn','To','Lp','Z','Fl'].map(k=>[k,gene(k)]))),
 lineage:obj({sire:number,dam:number,gen:int(99),sireName:name('horse'),damName:name('horse'),sireBreed:one('breed'),damBreed:one('breed'),purity:pct,cls:one(['pure','cross'])}),
 wild:either(one('breed'),WILD),seasonKey:SEASON,hitch:no('decor'),stallAcc:num(999),stamAcc:num(999),
 lvGift:map(one(['35','40','45','50']),time),title:one(['speed','stamina','jump','accel','agility','none']),stand:one(['plain']),collar:yes,        // the gifts of the high levels (features/level-gifts.js)
 exclusive:gone,wildEncounter:gone,spots:gone,dapples:gone,patches:gone,rx:gone,ry:gone,tx:gone,ty:gone,rest:gone,phase:gone,dir:gone,moving:gone,
});

/* ------------------------------------------------------------------ a piece of tack ---------- */
export const TACK=obj({id:no('tack'),slot:one('slot'),rarity:one('rarity'),name:gone,bonus:STATS,lvl:int(8),set:one('tackSet'),primary:one('stat'),secondary:one('stat'),style:one(['english','western']),merged:int(99),
 catalogId:one('catalog'),collectionId:one('collection'),journeyChapter:one('chapter'),bundle:one('bundle'),
 inventoryId:gone,excl:gone,paidAccountId:gone,paidEntitlementId:gone,paidProduct:gone,accountId:gone,entitlementId:gone,price:gone});
const OLDEST='Grandma\'s Old Saddle';
/* The name of a piece is never taken over: it is put together again from the piece itself, as genGear does it. */
function piece(v,c){
 const o=TACK(v,c);if(!o||!o.id||!o.slot||v.catalogId&&!o.catalogId)return undefined;                                          // paid designs belong to an account and are not handed on
 const said=typeof v.name==='string'?v.name.slice(0,80).split(/[ -]/):[];if(!o.set&&!o.catalogId&&c.k.tackSet.has(said[0]))o.set=said[0];
 const first=o.primary||keys(o.bonus).sort((a,b)=>o.bonus[b]-o.bonus[a])[0],word=o.set||said.find(w=>c.k.tackStyle.has(w))||'Trail',tail=look(c,'statOf',o.secondary);
 o.name=look(c,'catalog',o.catalogId)||look(c,'chapter',o.journeyChapter)||(v.name===OLDEST?OLDEST:[look(c,'statAdj',first),word,look(c,'noun',o.slot)].filter(Boolean).join(' ')+(tail?' of '+tail:''));
 return o;
}
piece.whole=TACK;

/* ------------------------------------------------------------------ the ranch ---------- */
const EARNED=proof(map(one(['daily','umbrella','forage','tack','gems']),count));                                                // where the merit stars came from: these names are drawn
const WEEK=obj({week,sp:count,photos:count,events:count,days:int(7),lastDay:day,place:int(99),claimed:yes}),SOLD=obj({day,sold:set(int(20))}),RUN=obj({plays:count,bestScore:num(99900),score:num(99900),bestTime:num(3600),time:num(3600),medal:one(['none','bronze','silver','gold']),
 bestCombo:int(32),penned:int(9),splits:gone,layout:COURSE,lastRunId:gone});
const nil=v=>v===null?null:undefined,EVENTS=map(one('event'),num(9990)),steps=max=>map(index(max),either(yes,time));
/* Counters the game keeps in s.stats, one name each. */
const COUNTED=['earned','dist','jumps','carrots','built','shoesFound','grown','foals','skyHigh','summons','slides','helped','wildPhotos','chests','tackBought','tackUps','merges','strips','tack','rounded','trails','side','named','cases','builderQ','drills',
 'balloons','ferry','tamedWild','released','stallXp','expeditions','tours','parties','partied','privParties','spectated','synced','coopTames','clubChests','clubChamp','clubBreeds','posts','petcalls','doors','combos','draws','hatched','recipes','wildFoals',
 'pairings','foalPlays','xc','gauntlet','buildings','ranchSpend','landSpend','decorGems','decorSpend','shoots','arenas','awards','strays','tackSummons','homes'];
const ROADS=['home','barley','pines','peak','falls'],GIFTS=['wreath','lantern','bell'],POST=['home','barley','peak','pines'],RUSHES=['rush-pasture','rush-river','rush-trail'],FLIGHTS=['meadow','reed','mill','river','mare','canyon','falls','herd','skymeadow','skyfoam','skystones','skytowers','skyevening','skyherd'];
export const DEVICE_KEYS=['muted','sfxVol','quality','qualityLocked','gfxStart','lookGrade','skyWish','keymap','a11y','south','landLook'];
/* What belongs to one day, one week or one row waits on a shelf under its date (kept-dates.mjs), and is there what it is on its place. */
/* off: a lamp that is put out; tack: the saddle that hangs on a rack */
const PIECE={id:no('decor'),t:one('decor'),x:at(2000),z:at(2000),ry:at(1000),off:yes,tack:either(one(['none','basic']),one(TACK_PIECES.filter(p=>p.slot==='saddle').map(p=>p.id)),Object.assign(v=>ownTackPiece(v)?.slot==='saddle'?v:undefined,{kinds:[]}))},BOARD=marks('event');
const DQ=obj({date:day,prog:map(one('daily'),num(9990)),claimed:map(one('daily'),yes),roll:set(one('daily'),12),umbrella:yes,paid:int(99),umbPaid:yes}),SHOES=obj({date:day,got:set(int(40))}),GEMX=obj({d:day,n:int(9)});
const BOUNTY=set(form(/^(.+)#(\d)$/,day,digits(9))),WEEKLY=obj({week,rib:EVENTS,claimed:steps(20),times:EVENTS,gold:BOARD}),LADWK=obj({week,times:EVENTS,gold:BOARD,score:EVENTS}),ROUNDUP=obj({week,delivered:int(9)}),BRW=obj({wk:week,n:num(999),awards:gone});
const KEPT=both({dq:map(day,DQ,8),shoes:map(day,SHOES,8),bounty:map(day,obj({key:day,done:BOUNTY}),8),'mk.gemx':map(day,GEMX,14),photoComp:map(day,yes,14),turtleDate:map(day,yes,14),pkgDate:map(day,yes,14),
 weekly:map(week,WEEKLY,8),'lad.wk':map(week,LADWK,8),'lad.rib':map(week,obj({week,wkTotal:count}),8),roundup:map(week,ROUNDUP,8),'tw.kitWeek':map(week,yes,14),sp:map(week,obj({week,pts:count,why:gone,src:EARNED,got:set(form(/^(sp_\d)$/,one('milestone')))}),8),
 keyWeek:map(week,yes,14),brw:map(week,BRW,8),cal:map(month,obj({m:month,i:int(31),day,c:taken(31)}),14)},either(form(/^doors\.(.+)$/,one('door')),form(/^side\.done\.(.+)$/,one('sideQuest'))),map(week,yes,6));
const HOUSE=obj({id:one('house'),key:one('season'),pts:count,seen:count,posts:map(one('house'),day)}),BOOK=obj({key:SEASON,sid:one('seasonId'),idx:int(20),prog:num(999),claimed:steps(20),unlocked:yes,met:yes});
const FOUND=map(one('hunt'),set(int(30))),CHALLENGE=map(one('challenge'),num(999)),CPAID=map(either(one('challenge'),form(/^week:(.+)$/,week)),yes);
const RIDER={shirt:hex,pants:hex,helmet:either(hex,one(['none'])),skin:hex,hair:hex,boots:either(hex,one(['none'])),body:one(['f','m']),hairStyle:one('hairStyle'),outfit:one('outfit'),eyes:one('eyes'),eyewear:one('eyewear'),earrings:one('earrings'),neckwear:one('neckwear'),freckles:one('freckles'),paint:one('facePaint'),legs:one('riderLegs'),feet:one('riderFeet'),hands:one('riderHands')};
export const RANCH=obj({
 v:int(9),ranchName:name('ranch'),founded:time,started:yes,lastSeen:time,lastDaily:day,seenBuild:one('build'),nextId:number,
 coins:MONEY,gems:MONEY,keys:count,dust:count,btok:count,parts:count,tickets:count,items:tally('item'),tokens:obj({key:one('season'),n:count}),
 horses:list(HORSE,999),ridingHorseId:horse,companion:horse,along:list(horse,2),homes:list(need(['h','fam'],obj({h:HORSE,fam:one(FAMILIES.map(f=>f.id)),t:time,n:int(999)})),99),whistleHorse:horse,tack:list(piece,3000),
 decor:list(need(['id','t','x','z'],obj(PIECE)),2000),decorShed:list(need(['id','t','x','z'],obj({...PIECE,tight:yes})),2000),ranches:obj({owned:set(one('ranch')),home:one('ranch')}),land:obj({owned:set(one('plot')),b:map(one('plot'),need(['t'],obj({t:one('building'),at:time})))}),
 rider:obj({...RIDER,made:yes}),looks:list(obj(RIDER),8),   // looks: what is kept on the Character screen under "My looks"
 wardrobe:obj({owned:map(one('wear'),yes),worn:gone}),accInv:marks('accessory'),boutique:obj({own:marks('shelf'),wear:worn('shelfWorn'),before:obj({outfit:one('outfit'),shirt:hex,pants:hex,helmet:either(hex,one(['none'])),boots:either(hex,one(['none']))})}),emotes:marks('emote'),petList:set(one('pet')),activePet:one('pet'),petMates:set(one('pet'),2),petPals:map(one('pet'),obj({x:num(9990),d:day,t:int(9),p:int(99)})),
 prestige:obj({lvl:int(10),pts:count,owned:map(one('perk'),yes),tints:map(one('perkTint'),yes),title:either(one('title'),one(['']))}),codes:marks('code'),
 /* the story and the days */
 story:obj({idx:int(999),prog:num(9990),v:int(9),era:int(9),name:either(nil,name('horse')),clues:set(one('npc')),rbase:count,tries:obj({k:one('mission'),n:int(999)}),help:obj({k:one('mission'),kind:one(['time','easy','told'])}),told:set(one('missionLabel'),30)}),named:yes,keysGiven:yes,starterCoat:obj({id:one('starterCoat'),chosen:yes}),met:marks('npc'),
 side:obj({active:map(one('sideQuest'),obj({p:num(9990),at:time})),done:map(one('sideQuest'),either(yes,week)),n:count}),builderBonus:count,unlocked:marks('region'),
 flags:map(either(one(['seen-world','seen-hunts','seen-x','larkgate','bredOnce','bottles-all','sp-welcome']),form(/^q-seen-(.+)$/,one('region')),form(/^x2-(.+)$/,day),form(/^clubpw-(.+)$/,week),form(/^(?:sq-)?encore-(.+)-(S\d{1,3}|[a-z]+-\d{4})$/,one('breed'),SEASON)),either(yes,time)),
 mig:map(either(one(['routes-r2','routes-r3','sq-init','sq-prologue','sq-builder','sq-ribbons','sq-search1','sq-search2','tw-m1','tw-m2','breeding-tutorial']),form(/^tw-kit-kit[123]-(\d{1,3})$/,digits(100))),yes),
 stats:obj(Object.fromEntries(COUNTED.map(k=>[k,num(99900000)]))),life:map(either(one(['since','help','fishSold','breedToken']),one('deed')),digit((v,c,o,k)=>k==='since'?time(v):num(99900000)(v))),
 streakN:int(999),streakLast:day,cal:obj({m:month,i:int(31),claimed:steps(32),day}),dq:DQ,
 giftDays:map(either(one(['gift','streak','ticket','tix']),form(/^post-(.+)$/,one('house'))),set(date,60)),streaks:map(date,int(999),62),kept:KEPT,seasonSeen:SEASON,

 welcome:obj({day:int(9),last:day,claimed:steps(10),vet:yes}),achClaims:marks('achievement'),board:obj({pending:num(99900),last:time,lifetime:MONEY}),earn:obj({d:day,t:MONEY,hist:list(obj({d:day,t:MONEY}),7,'d')}),
 wk:WEEK,wkLast:WEEK,wks:map(week,obj({...WEEK.places,open:yes}),48),wkOwed:list(WEEK,30,'week'),wkPaid:map(week,obj({c:count,g:count,k:count}),40),sp:obj({week,pts:count,why:gone,src:EARNED}),keyWeek:week,doors:map(one('door'),either(week,time)),market:SOLD,tw:obj({starter:yes,kitWeek:week,market:SOLD}),
 perks:map(one(['xp','sxp']),yes),mastery:tally('breed'),masteryLv:map(one('breed'),int(10)),stallLast:time,dirtSeen:num(9990),
 pass:obj({pts:count,key:one('season'),sid:one('seasonId'),sk:SEASON,claims:steps(40),gold:steps(40),prev:obj({key:one('season'),pts:count,tier:int(40)})}),passRows:map(one('season'),obj({pts:count,sid:one('seasonId'),sk:SEASON,c:taken(30),g:taken(30),due:yes}),99),seasonLog:list(obj({key:one('season'),pts:count,tier:int(40)}),8,'key'),seasonTack:marks('seasonTack'),
 sn:obj({key:one('season'),wk:week,wkSid:one('seasonId'),weeks:int(99),prog:CHALLENGE,paid:CPAID,store:marks('storeItem'),rows:map(one('season'),int(99),40),wks:map(week,obj({s:one('seasonId'),g:CHALLENGE,d:CPAID}),60)}),
 hunt:obj({seed:either(week,form(/^(S\d{1,3})\|(.+)$/,one('season'),week)),got:FOUND,done:marks('hunt'),sets:int(999),weeks:map(week,obj({g:FOUND,d:marks('hunt')}),60)}),bounty:obj({key:day,done:BOUNTY,home:count,kept:count}),
 house:HOUSE,houseRows:map(one('season'),HOUSE,40),seasonQ:BOOK,books:map(one('seasonId'),BOOK),booksClosed:map(SEASON,yes),
 /* breeding */
 breeding:obj({a:horse,b:horse,since:time,ms:num(9e7),pot:set(one('potion')),mirror:one(['a','b']),mode:one(['c','t','g']),cost:num(99900),names:list(name('horse'),2)}),foalq:obj({idx:int(20),prog:num(999),active:horse,started:time,done:time}),
 coatsFound:tally('coatLabel'),brw:BRW,
 roster:obj({coatsSeen:map(form(/^([^:/]+):([^:/]+)\/([^:/]+)\/(\d{1,2})-(\d{1,2})$/,one('breed'),either(one('mark'),one(['breed'])),one('mark2'),digits(24),digits(8)),yes,9000),variantsFound:tally('breed'),
  exclusives:map(form(/^([^:]+):(.+)$/,one('breed'),either(SEASON,week,one(['once']))),time),seasonPity:int(99),calls:count}),
 mk:obj({pity:map(one('call'),int(99)),draws:tally('call'),seen:tally('breed'),petPity:int(99),dustSeen:count,dustSpent:count,dustEarned:count,doors:count,combos:count,lastDoor:obj({id:one('door'),kind:one('loot'),got:gone}),gemx:GEMX}),
 tackSummon:obj({count,lastCatalogId:one('catalog')}),goldTack:yes,
 /* events */
 trophies:marks('event'),ribbons:EVENTS,ribbonTotal:count,ribbonGold:marks('event'),ribbonsBy:map(form(/^([^:]+):([^:]+)$/,one('event'),one('diff')),count),evDiff:int(2),
 bestTimes:EVENTS,bestAcc:EVENTS,bestScore:EVENTS,showBest:EVENTS,showPerfect:marks('event'),magnif:count,magnifEv:marks('event'),
 racing:obj({pts:count,races:count,wins:count,pvp:count,claimed:map(one('rideRank'),yes)}),raceWish:obj({week,got:map(one('event'),int(6))}),tix:obj({date:day,n:int(99)}),weekly:WEEKLY,lbPaid:map(week,set(one('event')),20),
 lbLast:obj({week,prizes:list(need(['ev'],obj({week,t:num(3600),ev:one('event'),name:nameOf('event','ev'),place:int(999),tier:one('prizeTier'),excl:num(1),g:count,k:count})),40,['week','ev']),claimed:yes}),lbClaims:map(either(one('milestone'),form(/^wr_([\d-]+)_(.+)$/,week,one('event'))),either(yes,time)),
 bundles:marks('bundle'),wkRanks:obj({week,ranks:map(one('event'),int(999))}),wkRanksLast:obj({week,ranks:map(one('event'),int(999))}),
 ev2:obj({xcBest:EVENTS,handling:EVENTS,gaunt:map(SEASON,num(3600)),clean:count}),
 lad:obj({rib:obj({total:count,byEv:EVENTS,week,wkTotal:count}),wk:LADWK,tiers:steps(20),titles:set(SEASON),champion:need(['season'],obj({season:SEASON,place:int(99),t:num(3600),score:num(99900),at:time})),races:count,wins:count,podiums:count,danced:either(yes,time)}),
 lastRun:need(['ev','t'],obj({ev:one('event'),name:nameOf('event','ev'),t:num(3600),rib:int(9),gold:yes,place:int(99),field:int(99),acc:num(1),pay:num(99900),at:time})),
 ranchRush:obj({version:int(9),records:map(one(RUSHES),RUN)}),roundupBest:map(one(['beginner','full']),RUN),roundAt:time,roundup:ROUNDUP,
 rescueRides:obj({version:int(9),completions:count,bestTime:num(3600),adopted:yes,adoptedHorseId:horse,lastRunId:gone}),cottonwoodPost:obj({version:int(9),completions:count,bestTime:num(3600),closedBefore:time,receipts:gone}),
 riderJourney:obj({version:int(9),claimed:map(one('chapter'),obj({at:time,gearId:one('journeyGear')})),lastClaimId:one('chapter')}),
 /* the world */
 bottles:set(one('bottle')),toyUnicorn:either(yes,time),sets:map(one('collection5'),set(int(20))),setsDone:marks('collection5'),chests:marks('chest'),shoes:SHOES,turtleDate:day,pkgDate:day,vistas:marks('vista'),
 treasure:obj({found:map(form(/^(?:rock\d|river\d|lake)$/),time),climbed:map(form(/^(-?\d{1,3}),(-?\d{1,3})$/,digits(999),digits(999)),yes,300),swimM:num(99900000),hinted:yes}),fish:obj({n:count,bottles:count,spots:tally('fishSpot')}),traders:tally('trader'),
 sanctuary:map(one('sanctuary'),list(need(['breed','body','mane','name'],obj({breed:one('breed'),variant,body:hex,mane:hex,name:name('horse'),from:one(['wild']),at:time,wildEncounter:gone})),400)),wildSeen:tally('herd'),expDone:tally('expedition'),
 photoWins:count,photoHist:list(need(['theme'],obj({week,place:int(99),theme:one('contest'),score:num(9990)})),8,'week'),photoClaims:marks('photoPrize'),photoFrame:yes,photoComp:day,ranchLikes:count,clubHorseVoucher:int(99),
 wreathRoad:obj({v:int(9),lit:map(one(ROADS),mask(14)),done:map(one(ROADS),winter),gifts:map(one(GIFTS),winter),wear:map(one(GIFTS),yes),herd:obj({year:winter,times:int(99)}),told:winter}),        // the winter feast (wreath-road/rules.mjs)
 letterDay:obj({v:int(9),bag:map(one(POST),mask(6)),done:map(one(POST),winter),hand:map(one(POST),winter),gifts:map(one(['bag','box']),winter),wear:map(one(['bag','box']),yes),wrote:either(int(3),v=>v===-1?-1:undefined),bench:winter,times:int(99),told:winter,miss:int(99),ribbon:winter,day:either(day,one(['']))}),        // the kind post (letter-day/rules.mjs)
 airSchool:obj({v:int(9),best:map(one(FLIGHTS),obj({feathers:int(3),rings:int(99),rings_of:int(99),soft:yes,grades:map(one(['easy','middle','hard']),int(3))})),taught:map(one(['glide','lift','land']),yes)}),        // the flying school (air-school-rules.mjs)
 foalTale:obj({v:int(9),opened:either(yes,time),ch:int(TALE.length+1),step:either(one(['']),one('taleStep')),body:int(4),scarf:one(SCARVES),fear:one(FEARS),coat:one(COATS),name:name('horse'),horseId:horse,notches:int(4),at:obj({x:at(460),z:at(460)}),book:set(int(TALE.length)),done:either(yes,time),waits:int(99)}),        // the foal who learns to fly (foal-tale-rules.mjs)
 tales:obj({v:int(9),at:map(one(TALE_IDS),one(STEPS)),done:map(one(TALE_IDS),day),follow:one(TALE_IDS)}),        // the tales of the valley (valley-tales/rules.mjs)
 rideDays:obj({stamps:int(99900),opened:int(99900),calm:obj({rounds:int(99900),most:int(9),fast:int(9990)}),windy:obj({rounds:int(99900),most:int(9),fast:int(9990)}),slow:obj({rounds:int(99900),most:int(9),fast:int(9990)}),quick:obj({rounds:int(99900),most:int(9),fast:int(9990)}),shy:obj({rounds:int(99900),most:int(9),fast:int(9990)}),wild:obj({rounds:int(99900),most:int(9),fast:int(9990)}),dusk:obj({rounds:int(99900),most:int(9),fast:int(9990)}),night:obj({rounds:int(99900),most:int(9),fast:int(9990)})}),        // the ride days (ride-days/rules.mjs)
 photoBook:obj({n:int(99900),done:map(one(PHOTOS),yes),paid:map(one(ALBUM_PRIZES),yes)}),        // the photo albums: what was found, never a picture (photo-studio/keep.mjs)
 shadow:obj({found:map(one(['west','tower','ring','arch','snow']),one(['west','tower','ring','arch','snow','home'])),ask:map(one(['west','tower','ring','arch','snow']),yes),seen:yes,whole:yes}),        // the Shadow Clock: which slab woke and what it showed (shadow-clock/rules.mjs)
 road:obj({p:int(99900),got:set(int(60)),name:one('nameColour'),day,by:map(one('roadDeed'),int(999)),st:obj({b:horse,g:horse})}),   // the rider's level (rider-road/rules.mjs)
 hob:obj({n:int(8),seen:yes,held:yes,help:yes}),        // Hob's old maps: how many are found (old-maps/plan.mjs)
 yard:obj({fed:map(one(Object.keys(YARD)),day),days:map(one(Object.keys(YARD)),int(999)),beds:map(no('decor'),need(['c','at'],obj({c:one(Object.keys(CROPS)),at:time,w:either(digit(v=>v===0?0:undefined),time)})))}),        // the animals' homes and what grows in which bed (yard/plan.mjs)
 hobRound:obj({f:map(one(THINGS.map(t=>t.id)),yes),c:map(one(CHESTS.map(c=>c.id)),yes),p:map(one(RESTS.map(r=>r.id)),yes),all:yes}),        // Hob's round: small things found, chests opened, places rested at (hobs-round/rules.mjs)
 keepsake:obj({seen:map(one(LAND_IDS),yes),mine:yes}),        // the lands somebody has been in, and whether the white horse came along (keepsake/plan.mjs)
 brew:obj({seen:map(one(HERBS.map(h=>h.id)),yes),made:map(one('potion'),int(999)),want:one('potion')}),        // Marta's kettle: herbs known, pages cooked, the page somebody is picking for (kettle/plan.mjs)
 bench:obj({wool:int(99),made:int(999),day,got:list(int(TUFTS.length-1),TUFTS.length),gift:yes}),        // Bo's workbench: wool in the basket, pieces made, what was picked from the rails today (bench/plan.mjs)
 newYear:obj({y:int(99),wish:one(WISHES.map(w=>w.id)),at:num(99900000),done:int(99)}),        // the year Wick has written for, the wish and where it began (new-year/plan.mjs)
 skyIsles:obj({up:int(999),seen:map(one(SKY_ISLES.map(i=>i.id)),yes),feathers:map(one(SKY_FEATHERS.map(f=>f.id)),yes),mare:yes}),        // the islands above the clouds: how often, which ones, which feathers (sky-isles/plan.mjs)
 moonLamp:obj({seen:yes,lit:yes,mare:yes}),        // the old lamp on the meadow: read, lit, and whether she came (moon-lamp/plan.mjs)
 guests:obj({m:map(one(['1','2','3','4','5','6','7','8','9','10','11','12']),obj({d:int(10),l:day,got:yes})),w:month}), // the guests of the inn: horseshoes, the day of the last one, who stayed (guests/plan.mjs)
 party:obj({n:int(999),c:one(PARTY_COLOURS.map(c=>c.id)),e:yes,g:list(one([...PARTY_GUESTS]),5),won:map(one([...PARTY_GAMES]),int(999)),day,did:list(one([...PARTY_GAMES,'photo']),5),hide:int(999)}), // parties on the Lantern Meadow: who was asked last, games won, the presents of a day (party/plan.mjs)
 fair:obj({v:int(1),best:obj({shoes:int(15),rings:int(24),ducks:int(60),pony:int(15)}),prize:int(1)}),        // the little fair: the best round at each stall and the hat (fair/plan.mjs)
 goldBowl:obj({read:yes,lake:yes,hill:yes,keep:yes,arch:yes,snow:yes,mill:yes,whole:yes,mare:yes}),        // the black bowl: the note, its six pieces, mended, and whether Goldseam came (gold-bowl/plan.mjs)
 skies:obj({mare:yes,stallion:yes,dusk:yes,dawn:yes,met:yes}),        // the mare of the evening and the stallion of the morning (two-skies/plan.mjs)
 cave:obj({seen:yes,ask:yes,been:yes,sung:yes,pony:yes,star:yes,night:yes}),        // the old mine: what was found, sung and brought home (mine/song.mjs)
 showDay:obj({first:obj({rides:int(99900),best:int(1000)}),open:obj({rides:int(99900),best:int(1000)}),grand:obj({rides:int(99900),best:int(1000)}),week,top:obj({first:int(1000),open:int(1000),grand:int(1000)})}),        // the rides to music (show-day/keep.mjs)
 rooms:obj({r:map(one('ranch'),obj({w:one(ROOM_WALLS.map(q=>q.id)),f:one(ROOM_FLOORS.map(q=>q.id)),p:list(need(['i'],obj({i:one(ROOM_PIECES.map(q=>q.id)),x:at(480),z:at(320),y:int(280),t:int(23),p:horse,off:yes})),70)})),shed:map(one(ROOM_PIECES.map(q=>q.id)),int(99)),walls:set(one(ROOM_WALLS.map(q=>q.id))),floors:set(one(ROOM_FLOORS.map(q=>q.id))),slept:int(999),seen:yes}),        // the house from inside, for each ranch: walls, floor, what stands where and what was put away (house/plan.mjs)
 vip:obj({until,bought:either(yes,time,count)}),
 /* how the game is set on this device stays as it is here (safe-import.mjs) */
 ...Object.fromEntries(DEVICE_KEYS.map(k=>[k,gone])),stake:yes,wildMode:yes,
 /* what older games wrote and the start still wants to see */
 questDate:day,totalRaces:count,wildTrust:num(100),wild:always(()=>null),projects:always(()=>({})),quests:always(()=>[]),
 /* proofs of single rides, prints of a course, marks of what was read: of no use to somebody else */
 receipts:gone,runSaved:proof(obj({layout:ROUTE})),lastTraining:gone,roundupRewards:gone,ribbonAwards:gone,wildTaming:gone,rushGhost:proof(obj({records:map(one(RUSHES),obj({layout:COURSE}))})),paidTackArchive:gone,paidHorseArchive:proof(list(obj({horse:HORSE}))),gradeLog:gone,newsRead:gone,
});

/* A strange ranch, place by place. k: the tables (kindsOf). left: the places the save has and we do not know. */
function context(from,kinds){
 const k={...Object.fromEntries(keys(KINDS).map(n=>[n,new Set()])),...kinds},of=key=>(Array.isArray(from[key])?from[key]:[]).filter(isMap);
 return {k,of,left:new Set(),path:'',horses:new Set(of('horses').map(h=>number(h.id)).filter(Boolean)),no:{
  tack:new Map(of('tack').map((t,i)=>[t.id,k.journeyGear.has(t.id)?t.id:'t'+(i+1)])),decor:new Map([...of('decor'),...of('decorShed')].map((d,i)=>[d.id,'d'+(i+1)]))}};
}
export function shapeRanch(from,kinds){
 const c=context(from,kinds),{k,of}=c;
 const o=RANCH({...from,horses:of('horses').filter(h=>typeof h.name==='string')},c),seen=new Set();
 const away=(o.homes||[]).map(x=>x.h);
 [...o.horses,...away].forEach((h,i)=>{
  h.name=h.name||publicName('horse '+i,'horse');h.breed=h.breed||[...k.breed][0]||'bay-sporthorse';h.colors={...h.colors,body:h.colors?.body||'#765035',mane:h.colors?.mane||'#221b16'};   // the game paints with these while it starts
 });
 let next=Math.max(0,...[...o.horses,...away].flatMap(h=>[h.id||0,h.lineage?.sire||0,h.lineage?.dam||0]))+1;
 for(const h of [...o.horses,...away]){if(!h.id||seen.has(h.id))h.id=next++;seen.add(h.id);}
 o.nextId=Math.max(o.nextId||0,next);
 if(o.breeding&&(!o.breeding.a||!o.breeding.b))o.breeding=null;
 if(o.foalq&&!o.foalq.active)o.foalq=null;
 for(const key of ['coins','gems'])o[key]=o[key]||0;
 return {ranch:o,left:[...c.left]};
}

/* The same rules, only asked and not applied: what may stand at a place of her own ranch (safe-import.mjs). "at" is the
   list of rules of one place, because a place may take one thing or another: the day of a week, or that there was one. */
const open=r=>!r?[]:r.any?r.any.flatMap(open):r.whole?open(r.whole):r.mine?[gone,...open(r.mine)]:[r];
export function placesOf(from,kinds){
 const c=context(from,kinds),named=(r,k)=>!!r.places&&Object.hasOwn(r.places,k),keyed=(r,k,o)=>!!r.key&&r.key(k,c,o)===k,ruled=at=>at.length>0&&!at.some(r=>r.gone);
 return {ranch:open(RANCH),
  under:(at,o,k)=>ruled(at)&&!at.some(r=>Array.isArray(o)?r.row:r.places||r.key)?[()=>undefined]                            // a list where a word belongs: what stands in it is no better than the word
   :at.flatMap(r=>Array.isArray(o)?open(r.row):named(r,k)?open(r.places[k]):keyed(r,k,o)||r.key?.renumbers?open(r.value):[]),                             // pieces get new numbers on the way, what stands beside a number keeps its rule
  takes:(at,v,o,k)=>at.some(r=>r(v,c,o,k)===v),                                                                              // exactly this text is one the game writes here
  takesKey:(at,k,o)=>at.some(r=>named(r,k)||keyed(r,k,o)),
  numbers:at=>at.length>0&&at.every(r=>r.number),                                                                            // a text has no business here
  ruled,listed:at=>at.some(r=>r.key)||ruled(at)&&!at.some(r=>r.places)};                                                     // the game writes a text of its own here, or a name for what stands here
}
