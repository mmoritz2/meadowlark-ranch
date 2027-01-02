/* The ranch party: where it is given, what it looks like, which games there are and what is kept of it. No picture in here.
   Save: s.party = {n: parties given, c: colours, e: evening or day, g: guests, won: {game: times}, day, did: [games of that day],
   hide: best seconds}. Nothing costs anything and nothing runs out. */
const f=Object.freeze;
export const GROUND=f({x:150,z:120,name:'The Lantern Meadow'}),GLADES=f([f({x:150,z:120,r:18.5}),f({x:150,z:120,r:29,trees:true})]);
export const COLOURS=f([
 f({id:'meadow',name:'Meadow',cloth:f(['#3d7350','#f2e8cf']),flags:f(['#3d7350','#f2e8cf','#d9a441','#a8c27a'])}),
 f({id:'berry',name:'Berry',cloth:f(['#9c3346','#f4e6d6']),flags:f(['#9c3346','#f4e6d6','#d77f8a','#4f6f4a'])}),
 f({id:'brook',name:'Brook',cloth:f(['#3b6a91','#f0ead8']),flags:f(['#3b6a91','#f0ead8','#86b3c4','#d9a441'])}),
 f({id:'honey',name:'Honey',cloth:f(['#c98a28','#f6ecd2']),flags:f(['#c98a28','#f6ecd2','#b5552f','#6f8f63'])}),
 f({id:'violet',name:'Violet',cloth:f(['#6d5292','#efe6ea']),flags:f(['#6d5292','#efe6ea','#b795cf','#e0b04e'])})
]);
/** the eight who can be asked: the riders of the other ranches (assets/race-riders.mjs) */
export const GUESTS=f(['Willowbrook','Copper Creek','Thistledown','Ash Hollow','Redgate','Silverbirch','Fernmere','Hollypark']),MOST=5;
export const GAMES=f([
 f({id:'lanterns',name:'Lantern, please!',how:'Ride round while the music plays. When it stops, hurry to a lantern that shines. There is always one too few!'}),
 f({id:'statues',name:'Musical statues',how:'Ride while the music plays. When it stops, stand as still as a statue. First once round the ring wins.'}),
 f({id:'says',name:'Do as I say',how:'Do what the leader says, but only if the leader’s name comes first. “Maren says: bow!” Then you bow.'}),
 f({id:'seek',name:'Hide and seek',how:'Count to ten. Then look for the five of them: behind the hay, the tent, the trees. Listen for the horses!'})
]);
export const IDS=f(GAMES.map(g=>g.id));
/** what stands round the ring, all of it big enough for a horse to hide behind: x, z, turn, and where a horse stands behind it */
export const COVER=f([
 f({id:'rick',x:-22.5,z:8.5,turn:0,r:2.7}),f({id:'bales',x:-10.5,z:-23,turn:.43,r:2.9}),f({id:'wagon',x:22.5,z:10.5,turn:-1.15,r:2.6}),
 f({id:'logs',x:-21.5,z:-11.5,turn:1.05,r:2.8}),f({id:'hedge',x:20.5,z:-13.5,turn:-.98,r:2.7}),f({id:'tent',x:0,z:23.5,turn:Math.PI,r:3.1})
]);
/** what lies in the five presents of a day */
export const GIFTS=f({coins:f([40,60,80,100]),all:f({c:150,g:1})});
const one=(v,list,d)=>list.includes(v)?v:d,int=(v,m)=>Math.max(0,Math.min(m,Math.floor(+v||0)));
export function clean(s){
 s=s&&typeof s==='object'?s:{};const won={};for(const k of IDS){const n=int(s.won?.[k],999);if(n)won[k]=n;}
 const g=[...new Set(Array.isArray(s.g)?s.g:[])].filter(n=>GUESTS.includes(n)).slice(0,MOST);
 return {n:int(s.n,999),c:one(s.c,COLOURS.map(c=>c.id),'meadow'),e:s.e?1:0,g,won,day:typeof s.day==='string'?s.day.slice(0,24):'',did:[...new Set(Array.isArray(s.did)?s.did:[])].filter(k=>IDS.includes(k)||k==='photo'),hide:int(s.hide,999)};
}
export const colours=id=>COLOURS.find(c=>c.id===id)||COLOURS[0];
/** a game is over. The first time a day each game (and the picture at the end) unwraps a present. Returns {rec,pay:{c,g}|null} */
export function played(s,game,{won=false,day='',seconds=0}={}){
 const r=clean(s);if(r.day!==day){r.day=day;r.did=[];}let pay=null;
 if(won&&IDS.includes(game))r.won[game]=Math.min(999,(r.won[game]||0)+1);if(game==='seek'&&won&&seconds>0)r.hide=r.hide?Math.min(r.hide,Math.ceil(seconds)):Math.ceil(seconds);
 if(!r.did.includes(game)){const n=r.did.length;r.did.push(game);pay=n>=4?{...GIFTS.all}:{c:GIFTS.coins[n],g:0};}
 return {rec:r,pay};
}
/** Written once, until somebody has given a party. */
export const LETTER=f({id:'party-open',from:'Maren',title:'Shall we meet on the Lantern Meadow?',body:'Somebody has put up a mast with flags on the meadow south-east of Cottonwood, just before the river, and hung a lantern on every post. It is on your map. All eight of us from the other ranches would love to come! Ride to the mast and ask us: in the afternoon or in the evening, with the flags in your colour. There is music, a cake for the horses, and we play Lantern, please, Musical statues, Do as I say, and Hide and seek. Five presents lie by the mast every day. Hazel already knows where to hide.'});
export const letterDue=r=>r?.n?null:LETTER;
/** is this that letter, word for word? (assets/ranch-letters.mjs) */
export const partyLetter=l=>l?.id===LETTER.id&&l.from===LETTER.from&&l.title===LETTER.title&&l.body===LETTER.body?LETTER:null;
/** how many presents still lie by the mast today */
export const presents=(s,day)=>5-(s.day===day?s.did.length:0);
