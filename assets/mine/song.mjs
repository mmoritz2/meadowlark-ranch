/* The song of the cave: five stones, five tones, one right order, the order of the day. Nothing in here draws or plays; it only
   knows what has been sung, what comes next, how much help is due, and what the save may hold. */
export const ORDER=Object.freeze(['dew','bees','short','grass','gold']);
/** what a stone can do to the song: 'on' it was right, 'last' it was the last one, 'again' that one sings already, 'off' the song breaks */
export function createSong(done=false){
 let sung=done?5:0,wrong=0;
 return {
  touch(id){if(!ORDER.includes(id))return null;if(sung>=5)return 'free';if(ORDER.indexOf(id)<sung)return 'again';if(ORDER[sung]===id){sung++;return sung===5?'last':'on';}
   // a first note that is not the first of the day costs nothing: it is only somebody trying the stones
   const first=sung===0;sung=0;wrong+=first?.5:1;return first?'try':'off';},
  get sung(){return sung;},get whole(){return sung>=5;},get wrong(){return wrong;},get next(){return ORDER[sung]||null;},
  /** 0 none, 1 a word about the wall, 2 the right stone glimmers by itself */
  get help(){return sung>=5?0:wrong>=3?2:wrong>=1.5?1:0;},
  rest(){if(sung<5)sung=0;}};
}
/* ---- what is remembered ---- */
/** what a new friend and the sixth hour are worth */
export const GIFT=Object.freeze({c:2000,g:20}),PONY='cavelight',NIGHT=Object.freeze({id:'stars',day:.975,name:'The Hour of Stars',words:'The one hour that never throws a shadow.'});
/** seen: the round door was found; ask: a circle on the map was asked for; been: inside once; sung: the cave is awake; pony: the shy one came along;
    star: the sixth hour was found; night: it is home in the clock */
export function clean(r){const o={};if(!r||typeof r!=='object')return o;for(const k of ['seen','ask','been','sung','pony','star','night'])if(r[k])o[k]=1;if(!o.sung){delete o.pony;delete o.star;}if(!o.star)delete o.night;return o;}
/** the door opens when the clock goes again, and never shuts any more */
export const opens=(mine,clock)=>!!(clock?.whole||mine?.been||mine?.sung);
/** what the page says about the sixth hollow */
export function sixth(mine,clock){mine=clean(mine);
 if(mine.night)return {k:'home',title:NIGHT.name,words:NIGHT.words};
 if(mine.star)return {k:'carry',title:'You have the sixth hour',words:'Bring it home, to the dark hollow in the round stone table.'};
 if(mine.sung)return {k:'isle',title:'The sixth hour is awake',words:'It hangs over the island in the glowing lake, under the hill.'};
 if(mine.been)return {k:'in',title:'Something sleeps under the hill',words:'Five stones stand round a lake down there, and each of them has a voice. The horses on the wall know in which order.'};
 if(clock?.whole)return {k:'open',title:'A sixth hollow, and no shadow ever falls on it',words:'“Where does no shadow ever fall? Where there is never any sun. Look for my own face in the side of a hill, high in the north.”'};
 return {k:'shut',title:'A sixth hollow, dark as a well',words:'No shadow ever reaches it, at any hour of the day.'};}
