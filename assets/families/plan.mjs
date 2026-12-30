/* Foals and families: who comes along with you, who may stay little, and which people of the valley would give one of your horses
   a good home. Only rules and words, no three.js and no game in here (tools/test-families.mjs). Nothing here is ever for money. */
export const DAY=864e5,GROWN=DAY;

/* ---- who comes along ---- */
/* companion: the first one, along: the others. One more than fit: the one that has come along longest goes home. */
export function together(s){const ids=[s?.companion,...(Array.isArray(s?.along)?s.along:[])].filter(v=>v!=null),here=new Set((s?.horses||[]).map(h=>h.id));return [...new Set(ids)].filter(id=>here.has(id));}
export function write(s,ids){s.companion=ids[0]??null;if(ids.length>1)s.along=ids.slice(1);else delete s.along;return ids;}
export function takeAlong(s,id,most=3){const now=together(s);if(now.includes(id))return write(s,now.filter(v=>v!==id));return write(s,[...now,id].slice(-Math.max(1,most)));}

/* ---- growing up, or not yet ---- */
export const growsUp=(h,now)=>!!h.foal&&!h.egg&&!h.little&&(now-(h.born||now)>GROWN||(h.level||1)>=3);
/* The switch. Taken back, there is one more day before anything happens (a foal of level 3 is ready at once, as always). */
export function stayLittle(h,on,now){if(!h.foal||h.egg)return false;if(on)h.little=true;else{delete h.little;h.born=now;}return true;}

/* ---- what somebody sees in a horse ---- */
/* look: {foal,height in metres at the withers,horn,wings,dragon,magic,stats} */
export function sees(h,look={}){const st=h.stats||{},top=k=>(st[k]||0)>=5;
 return {little:!!h.little,foal:!!h.foal,small:!h.foal&&(look.height||1.55)<1.42,heavy:!h.foal&&!!look.heavy,horn:!!h.horn,wings:!!h.wings&&!h.dragon,dragon:!!h.dragon,magic:!!(h.coat||h.glow||h.rainbow||h.horn)&&!h.dragon,fast:!h.foal&&(top('speed')||top('accel')),strong:!h.foal&&top('stamina'),kind:(h.bond||0)>=60,any:true};}

/* who: their id among the people of the valley. at: where the horse lives [x, z, which way it looks]. likes: what they are hoping
   for and why, the first one that fits is said. news: three letters. {n} is the name of the horse. ft: the place
   on the list of journeys it is near. */
export const FAMILIES=[
 {id:'lotte',at:[197,-74,0.4],ft:3,who:'bf_lotte',name:'Lotte',place:'Barleyfold',likes:[['little','I will never get too big for a little one. We can stay small together.'],['foal','I get up before Uncle Otto anyway. I would have a whole hour for {n} before breakfast.'],['small','Everybody here rides big horses. {n} is just my size.']],
  news:['{n} and I have a rule. One apple for {n}, one apple for me. We are both very good at it.','I read to {n} in the evening. The sad parts are for the hay. {n} only likes the ones with horses in them.','Uncle Otto says {n} has made me brave. I went into the dark barn on my own to say good night.']},
 {id:'hollis',at:[221,-117,-0.6],ft:3,who:'hollis',name:'Hollis',place:'Barleyfold',likes:[['heavy','The corn cart is heavy and the lane is long. {n} would not even notice it.'],['strong','I walk the fields from end to end, every day. I need company that does not get tired.'],['foal','My biggest field has been empty since spring. It wants long legs in it.']],
  news:['{n} found the sweet corn on the first day. I have moved the sweet corn.','We walked every field today. {n} knows the way home now, even when I am talking and do not look.','The whole lane waves at {n}. They never waved at me before.']},
 {id:'ada',at:[49,-28,2.6],ft:2,who:'ada',name:'Ada',place:'Cottonwood',likes:[['kind','{n} trusts people. That is worth more to me than any ribbon.'],['small','My garden is small, but it has the best shade in the village, and nobody lies in it.'],['any','Since the children moved to town it is too quiet here in the morning.']],
  news:['{n} stands under the blossom tree and lets the petals fall. By noon I have a pink horse.','I talk to {n} while I hang up the washing. One towel is missing. I ask no questions.','People stop at my fence now. They say they came to see me. They look at {n} the whole time.']},
 {id:'pim',at:[58,-73,0.5],ft:2,who:'cw_pim',name:'Pim',place:'Cottonwood',likes:[['heavy','Forty boxes of apples, every morning. {n} could carry the store away and hum.'],['fast','I bring the bread round. With {n} it would still be warm at the last door.'],['any','I go from door to door all day. It would be nicer for two.']],
  news:['We did the whole round in half the time. The other half we stood at the bakery.','{n} knows which doors have carrots behind them. I did not teach that.','People order one egg at a time now, so that {n} has to come more often.']},
 {id:'ned',at:[26,-61,1.2],ft:2,who:'cw_ned',name:'Old Ned',place:'Cottonwood',likes:[['little','Small things are never in a hurry with me. We could take the whole morning to the well and back.'],['heavy','I ploughed with horses like {n} when I was a boy. I still know how to scratch them.'],['any','I have a bench, a hat and all day. What is missing is somebody who listens.']],
  news:['I told {n} about the first bridge. {n} nodded. In the right places, too.','We walk to the well and back every morning. It used to take ten minutes. Now it takes an hour, and it is twice as nice.','{n} fell asleep with the chin on my hat. I did not move until supper.']},
 {id:'bea',at:[-213,129,0.8],ft:4,who:'bea',name:'Sheriff Bea',place:'Coyote Canyon',likes:[['fast','Out here help has to be quick. {n} is quick.'],['strong','The rounds go over the mesas and back. {n} has the heart for it.'],['any','A quiet canyon needs a calm horse on the lookout.']],
  news:['{n} has a badge now. It hangs on the stall, because {n} tried to eat it.','We found a lost lamb by the oasis. {n} heard it long before I did.','Quiet week. {n} and I watched the sun go down over the mesas. That counts as work.']},
 {id:'rosa',at:[-219,144,-2],ft:4,who:'rosa',name:'Rosa',place:'Coyote Canyon',likes:[['foal','I have one rule at my stall: whoever is hungry gets something. A foal would understand me.'],['small','The path to the pears is narrow. A big horse gets stuck, {n} would not.'],['any','I sit at my stall all day and tell stories to a cactus. {n} at least has ears.']],
  news:['{n} looks after the stall when I go for water. We have not lost a single orange. Well, four.','I told {n} the long story about the well. {n} stayed awake until the end. Nobody has ever done that.','I plaited red ribbons into the mane of {n}. Now half the canyon wants red ribbons.']},
 {id:'ilse',at:[-146,-208,1],ft:5,who:'ilse',name:'Ilse',place:'Hollowpeak',likes:[['magic','Some tracks up here I cannot explain. I think {n} could.'],['wings','I know every path up here. {n} knows the ones I cannot walk.'],['any','Two pairs of eyes see more in the snow. And a warm shoulder is worth a stove.']],
  news:['Fresh snow this morning, and one line of tracks through it. I followed them. It was {n}, of course.','{n} hears the snow slide long before I do. I walk where {n} wants to walk.','In the evening the peaks turn pink, and {n} looks at them as long as I do.']},
 {id:'tamsin',at:[-131,-213,-1.2],ft:6,who:'tamsin',name:'Tamsin',place:'Hollowpeak Falls',likes:[['wings','I count the eagles. I would so like to have somebody up there with them.'],['small','Goat paths need small, clever feet. I looked at the feet of {n} for a long time.'],['foal','I have counted every animal on this mountain. There has never been a foal.']],
  news:['Today I counted: nine eagles, two foxes, one {n}. The best one is written in red.','{n} stood in the spray of the falls and wore a rainbow. I have no picture. You have to believe me.','I am teaching {n} the paths. Today {n} taught me one.']},
 {id:'bjorn',at:[-168,-205,1.2],ft:5,who:'hp_bjorn',name:'Bjørn',place:'Hollowpeak',likes:[['dragon','My stove goes out every night. {n} never does.'],['heavy','Logs, snow, more logs. A strong friend would make it half as cold.'],['any','A cabin in the snow is a fine thing. A cabin in the snow with {n} in front of it is finer.']],
  news:['{n} moved the big log. The one I had walked round for six years.','It snowed for two days. {n} and I dug a path to the well and then one to nowhere, just for fun.','I knitted a blanket for {n}. It is too long on one side. {n} wears it like a king.']},
 {id:'tomas',at:[-162,-186,0.2],ft:5,who:'tomas',name:'Tomas',place:'Hollowpeak',likes:[['magic','The rarest moss grows where a horse like {n} has stood. That is an old saying, and I have old boots.'],['foal','I walk slowly and I stop at every mushroom. A foal would be the first to like that.'],['any','A basket on each side and somebody to talk to. More I do not need.']],
  news:['{n} found truffles. Then {n} ate the truffles. We are both still learning.','We go into the woods in the morning and come back when we are hungry. {n} is always hungry first.','There is a hollow under the pines where {n} likes to stand. I put a lantern there.']},
];
/** No tree and no rock is strewn where a horse of yours lives, nor between it and you when you come to see it (assets/make-room.mjs). */
export const FAMILY_GLADES=Object.freeze(FAMILIES.map(({at:[x,z,t]})=>Object.freeze({x:+(x+Math.sin(t)*2.5).toFixed(1),z:+(z+Math.cos(t)*2.5).toFixed(1),r:6,trees:true})));
/* When they have told their three stories: once a month a line, so that you know. */
export const LATER=['All is well here. {n} is round, shiny and a little bit proud.','{n} still lifts its head when somebody rides past. Come by some time.','Nothing new, and that is the best news. {n} says hello, with crumbs.','{n} has a favourite corner, a favourite brush and a favourite person. The person is me.'];
export const LITTLE_NEWS='{n} has grown up! From one morning to the next the legs fitted.';
const DUE=[1,4,10],MONTH=30;
export const family=id=>FAMILIES.find(f=>f.id===id)||null;
export const words=(t,name)=>String(t).split('{n}').join(name);
export const reason=(f,see)=>f.likes.find(([k])=>see[k])||null;
const hash=(...a)=>{let h=2166136261;for(const c of a.join('|'))h=Math.imul(h^c.charCodeAt(0),16777619);h^=h>>>15;h=Math.imul(h,2246822519);return ((h^h>>>13)>>>0)/4294967296;};

/* Three who would like to have it. Who has a reason of their own comes before who would take any horse; the same horse always hears the
   same three, and whoever has three of yours already lets others go first. open(f): can you go there yet. */
export function whoAsks(h,see,homes=[],open=()=>true){
 const full=id=>homes.filter(o=>o.fam===id).length>=3;
 return FAMILIES.filter(open).map(f=>{const r=reason(f,see);return r&&{f,why:words(r[1],h.name),own:r[0]!=='any',k:(full(f.id)?2:0)+(r[0]==='any'?1:0)+hash(h.id,f.id)*.9};}).filter(Boolean).sort((a,b)=>a.k-b.k).slice(0,3);}

/* May it go? Answers '' or why not. STEPS: how long the little story of the first foal is (features/breeding.js). */
export const STEPS=6;
export function mayGo(s,h,{riding=null,busy=null}={}){
 if(!h||h.egg)return 'An egg stays warm with you.';
 if(h.taleFoal)return h.name+' is family. '+h.name+' stays with you.';
 if(h.id===riding)return 'Get off first. You are riding '+h.name+'.';
 if(busy!=null&&busy===h.id)return h.name+' is in the middle of something. Finish that first.';
 if(s.breeding&&[s.breeding.a,s.breeding.b].includes(h.id))return h.name+' is waiting for a foal. Let it be born first.';
 if(h.foal&&s.foalq?.active===h.id&&(s.foalq.idx||0)<STEPS)return h.name+' is still learning the first steps with you (Journey, Foal).';
 if((s.horses||[]).filter(o=>!o.egg&&!o.foal&&o.id!==h.id).length<1)return h.name+' is the only horse you can ride.';
 return '';}
export function giveHome(s,id,fam,now){const i=(s.horses||[]).findIndex(h=>h.id===id);if(i<0||!family(fam))return null;const [h]=s.horses.splice(i,1);delete h.out;delete h.hitch;write(s,together(s));if(s.whistleHorse===id)delete s.whistleHorse;const o={h,fam,t:now,n:0};(s.homes||=[]).push(o);return o;}
export function comeHome(s,id){const i=(s.homes||[]).findIndex(o=>o.h.id===id);if(i<0)return null;const [o]=s.homes.splice(i,1);o.h.out=true;s.horses.push(o.h);if(!s.homes.length)delete s.homes;return o.h;}

/* The next letter of a home, or null. n counts the letters that have come. */
export function letterDue(o,now){const days=(now-o.t)/DAY,n=o.n||0,at=n<DUE.length?DUE[n]:DUE.at(-1)+(n-DUE.length+1)*MONTH;if(days<at)return null;
 const f=family(o.fam);if(!f)return null;return {n,title:f.name+' writes about '+o.h.name,from:f.name+', '+f.place,body:words(n<f.news.length?f.news[n]:LATER[(n-f.news.length)%LATER.length],o.h.name),r:n===0?{items:{carrot:3}}:n===2?{items:{apple:5},g:1}:null};}
/* All that has happened at the families since the last look: letters, and foals that have grown up there. Never more than one letter of a home at a time. */
export function news(s,now){const out=[];for(const o of s.homes||[]){
  if(growsUp(o.h,now)){o.h.foal=false;out.push({o,grown:true,title:o.h.name+' has grown up',from:family(o.fam)?family(o.fam).name+', '+family(o.fam).place:'',body:words(LITTLE_NEWS,o.h.name),r:null});}
  const l=letterDue(o,now);if(l){o.n=Math.min(999,l.n+1);out.push({o,...l});}}return out;}
/* Is this one of our letters, word for word? Answers the name of the horse in it, or null (ranch-letters.mjs asks, when a ranch comes back from a backup). */
export function letterName(l){const of=/^(.{1,20}) writes about (.{1,40})$/u.exec(l?.title||''),up=/^(.{1,40}) has grown up$/u.exec(l?.title||'');
 if(up)return l.body===words(LITTLE_NEWS,up[1])?up[1]:null;const f=of&&FAMILIES.find(f=>f.name===of[1]);
 return f&&l.from===f.name+', '+f.place&&[...f.news,...LATER].some(t=>words(t,of[2])===l.body)?of[2]:null;}
export const since=(t,now)=>{const d=Math.floor((now-t)/DAY);return d<1?'since today':d<2?'since yesterday':'for '+d+' days';};
/* Where the horses of one family eat, round one box with hay: in front of it, behind it, at its end. A fourth wanders about. */
export const ROUND=[[0,1],[0,-1],[-1,0]];
