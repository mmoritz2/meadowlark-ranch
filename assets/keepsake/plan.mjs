/* The horse that is white as an empty page. Wherever somebody goes with it, a little of the land stays on it: first in the mane, then
   on the legs, at last on the whole coat. Here is only what can be reckoned and said: which land a place belongs to, what stays and
   when, what is kept. No three.js, no game in here (tools/test-keepsake.mjs). How it looks: assets/own-magic-coats.js, `keepsake`. */
export const KEY='keepsake';
/** The lands in the order of the paint: 1 snow, 2 red rock, 3 water, 4 autumn wood, 5 flowers, 6 night. 0 is the empty page. */
export const LANDS=Object.freeze([
 {id:'snow',name:'Snow',where:'Frostpine, and the top of Hollowpeak',mane:'It shakes its mane, and the frost stays in it.',legs:'There is blue ice on its legs, and it does not melt.',coat:'Snow lies on its back now, in the middle of summer too.'},
 {id:'rock',name:'Red rock',where:'Coyote Canyon and Ochre Reach',mane:'The dust of the canyon has coloured its mane.',legs:'Its legs are as red as the ground they walked on.',coat:'It has a stripe for every layer of the canyon wall.'},
 {id:'water',name:'Water',where:'Along the river, and round Loon Lake',mane:'Its mane falls like water now, white at the ends.',legs:'The foam has climbed up its legs and stayed there.',coat:'Light runs over its sides, like on the bottom of a clear river.'},
 {id:'wood',name:'Autumn wood',where:'Amberwood',mane:'Its mane has turned, like the leaves.',legs:'It walks on birches. Look at its legs!',coat:'The leaves of Amberwood have come down on it, and not one falls off.'},
 {id:'flowers',name:'Flowers',where:'Your own big pasture, and the Long Meadow',mane:'Its mane is pink like clover. It must have been the meadow.',legs:'Grass is growing up its legs.',coat:'The whole meadow is on its sides, poppies and all.'},
 {id:'night',name:'Night',where:'Anywhere, when the stars are out',mane:'There is a little light in its mane, and it is not the moon.',legs:'Its legs are dark as the sky, with stars down to the hooves.',coat:'It carries the whole night sky, and it is not heavy at all.'}
].map(Object.freeze));
export const IDS=Object.freeze(LANDS.map(l=>l.id));
/** What takes a colour first, and after how many seconds in that land. `at`: its place in the three figures of colors.page. */
export const PARTS=Object.freeze([{id:'mane',name:'Mane',at:0,after:45},{id:'legs',name:'Legs',at:2,after:120},{id:'coat',name:'Coat',at:1,after:210}].map(Object.freeze));
export const FULL=PARTS.at(-1).after;
const whole=v=>Number.isFinite(+v)?Math.max(0,Math.min(FULL,Math.round(+v))):0;

/* ---- what is kept ---- the horse: lands {snow:120}, colors.page '105'; the ranch: keepsake {seen:{snow:1},mine:1} ---- */
export const cleanPage=v=>/^[0-6]{3}$/.test(v||'')?v:'000';
export const cleanLands=v=>Object.fromEntries(IDS.map(id=>[id,whole(v?.[id])]).filter(([,n])=>n>0));
export function clean(k){const o={};if(k&&typeof k==='object'){const seen=Object.fromEntries(IDS.filter(id=>k.seen?.[id]).map(id=>[id,1]));if(Object.keys(seen).length)o.seen=seen;if(k.mine)o.mine=1;}return o;}
/** may this part look like that land? (land 0, the empty page, always) */
export const may=(lands,part,land)=>!land||whole(lands?.[IDS[land-1]])>=PARTS.find(p=>p.id===part).after;
export const landOn=(page,part)=>+cleanPage(page)[PARTS.find(p=>p.id===part).at];
export function put(page,part,land){const a=[...cleanPage(page)];a[PARTS.find(p=>p.id===part).at]=String(land);return a.join('');}
/** Only what it really remembers may be shown; everything else is white again. */
export const honest=(page,lands)=>PARTS.reduce((v,p)=>may(lands,p.id,landOn(v,p.id))?v:put(v,p.id,0),cleanPage(page));
export const parts=lands=>LANDS.reduce((n,l,i)=>n+PARTS.filter(p=>may(lands,p.id,i+1)).length,0);
/** So many seconds more in a land. Answers what the horse remembers now and which parts are new: they show at once where it was still
 *  white, and wait on the page where somebody has chosen something. */
export function add(lands,page,land,sec){
 const had=cleanLands(lands),now={...had,[land]:whole((+had[land]||0)+sec)},n=IDS.indexOf(land)+1;let look=honest(page,now);const fresh=[];
 for(const p of PARTS)if((had[land]||0)<p.after&&now[land]>=p.after){fresh.push(p.id);if(!landOn(look,p.id))look=put(look,p.id,n);}
 return {lands:now,page:look,fresh};
}

/* ---- where ---- */
const near=(x,z,a,b,r)=>Math.hypot(x-a,z-b)<r;
export const isNight=t=>t>.893||t<.107;
/** The lands of a place. At night it is the night as well, so nobody waits for the morning. `white`: snow lies here, `river`: metres to
 *  the middle of the river, `lake`: metres to the shore of the lake (less than nothing: in it). */
export function landsAt(x,z,{white=false,river=999,lake=999,day=.5}={}){
 const o=[];
 if(white)o.push('snow');
 else if(near(x,z,-220,130,118)&&river>22||near(x,z,-330,300,120))o.push('rock');
 else if(near(x,z,300,-300,126))o.push('wood');
 else if(river<20||lake<11||near(x,z,342,66,34)||near(x,z,-150,-242,24))o.push('water');
 else if(x>-112&&x<-31&&z>-47&&z<27||near(x,z,24,348,52))o.push('flowers');
 if(isNight(day))o.push('night');
 return o;
}
/** Below this speed (metres a second) nobody is going anywhere. */
export const SLOW=1.2;

/* ---- the meeting ---- under the post where the ways part, below Clover Hill ---- */
export const POST=Object.freeze({x:-81,z:-121}),SPOT=Object.freeze({x:-78.2,z:-119.3});
export const FACING=Math.atan2(POST.x-SPOT.x,POST.z-SPOT.z);
export const PAGE_GLADES=Object.freeze([Object.freeze({x:-79,z:-119.6,r:6,trees:true})]);
export const NEED=3;
/** Whoever has been in three of the lands is somebody it would like to go with. */
export const ready=k=>!k.mine&&Object.keys(k.seen||{}).length>=NEED;
const FOUND={snow:'snow on your boots',rock:'red dust on your sleeves',water:'river water in your stirrups',wood:'a yellow leaf in your horse’s tail',flowers:'a poppy stuck in the bridle',night:'a little starlight in your hair'};
/** what it finds on you: the lands you have really been in, three of them */
export function finds(seen){const l=IDS.filter(id=>seen?.[id]).slice(0,3).map(id=>FOUND[id]);return l.length>1?l.slice(0,-1).join(', ')+' and '+l.at(-1):l[0]||'';}
export const LETTER=Object.freeze({id:'page-1',from:'Nell of the Loon Lake hives',title:'Somebody is reading the signpost',body:'A white horse stands under the signpost below Clover Hill. It looks at the arms, one after the other, as if it could read them. I said good morning. It sniffed at my sleeve, but I only smelled of honey, and it looked at the signpost again. I think it wants to know what is out there. You have been in so many places. Go and let it sniff at you!'});
export const pageLetter=l=>l?.id===LETTER.id&&l.from===LETTER.from&&l.title===LETTER.title&&l.body===LETTER.body?LETTER:null;
export const GIFT=Object.freeze({c:500,g:5});
