/* Names that travel are made of the game's own words. Typed ones are read by nobody but the one who typed them. */
import assert from 'node:assert/strict';
import {publicName,isPublicName,suggestName,suggestClubName,buildClubName,buildRiderName,NAME_MAX} from '../assets/safe-names.mjs';
import {FIRST_WORDS,SECOND_WORDS,SINGLE_WORDS,CLUB_WORDS,RANCH_WORDS,HOME_RANCH} from '../assets/name-words.mjs';
import {MOTTOS,mottoText,mottoNumber} from '../assets/phrases.mjs';
import {tidySocialSave} from '../assets/safe-save.mjs';
import {RIDERS,CLUBS,MOTTOS_TYPED} from './fixtures/safe-chat/names.mjs';
import {ATTEMPTS} from './fixtures/safe-chat/attempts.mjs';
assert.equal(RIDERS.length,133);assert.equal(CLUBS.length,25);assert.equal(MOTTOS_TYPED.length,16);

const words=new Set([...FIRST_WORDS,...SECOND_WORDS,...SINGLE_WORDS]),ends={club:new Set(CLUB_WORDS),ranch:new Set(RANCH_WORDS)};
/* Written apart from the code it checks: every word of a name must be on the lists, and nothing else may be there. */
function made(n,kind){
 if(kind==='ranch'&&n===HOME_RANCH||kind==='rider'&&n==='Rider')return true;
 const w=n.split(' ');if(ends[kind]&&!ends[kind].has(w.pop()))return false;
 return w.length>=1&&w.length<=2&&w.every(x=>words.has(x))&&n.length<=NAME_MAX[kind];
}
const KINDS=['rider','horse','club','ranch'];
let passed=0;
for(const [list,own] of [[RIDERS,'rider'],[CLUBS,'club'],[MOTTOS_TYPED,'club'],[ATTEMPTS,'rider']])for(const x of list){
 for(const kind of KINDS){const n=publicName(x,kind);assert.ok(made(n,kind),kind+': '+x+' -> '+n);assert.equal(publicName(n,kind),n,'The same name again');}
 if(isPublicName(x,own))passed++;
}
assert.equal(passed,0,'Not one of them passes as it was typed');
/* Small changes do not help either. */
const odd=n=>[n+'!','x'+n,n.toUpperCase(),[...n].join(' '),[...n].join('.'),n+n,n.split('').reverse().join(''),n.replace(/i/g,'1').replace(/o/g,'0'),n+' Luna','Luna '+n,n+'\u200b','\u202e'+n];
let tried=0;for(const x of [...RIDERS,...CLUBS,...ATTEMPTS])for(const y of odd(x))for(const kind of KINDS){tried++;const n=publicName(y,kind);assert.ok(made(n,kind),kind+': '+y+' -> '+n);}
for(const y of [null,undefined,0,NaN,{},[],['Luna'],{toString(){throw Error('no');}},'\ud800','x'.repeat(1e5),'__proto__','constructor'])for(const kind of KINDS)assert.ok(made(publicName(y,kind),kind));

/* The words themselves: short, plain, no digits, and no two of them say the same after folding. */
for(const w of [...words,...CLUB_WORDS,...RANCH_WORDS])assert.match(w,/^[A-Z][a-z]{2,11}$/,w);
/* Every name that can be put together is short enough and stays exactly as it is. */
let pairs=0;for(const a of ['',...FIRST_WORDS])for(const b of ['',...SECOND_WORDS]){const n=buildRiderName(a,b);if(n){pairs++;assert.ok(isPublicName(n)&&made(n,'rider'),n);}
 for(const e of CLUB_WORDS){const c=buildClubName(a,b,e);if(c)assert.ok(isPublicName(c,'club')&&made(c,'club')&&c.length<=24,c);else assert.ok(!a&&!b||a===b||[a,b,e].filter(Boolean).join(' ').length>24,'No club name from '+[a,b,e]);}}
assert.ok(pairs>5000,'Plenty to choose from: '+pairs);
assert.equal(buildRiderName('Call','Me'),'');assert.equal(buildClubName('Mean','People','Club'),'');assert.equal(buildClubName('Starry','Comet','Girls'),'');assert.equal(buildClubName('','',CLUB_WORDS[0]),'');
let k=0;const dice=()=>(k=(k*16807+12345)%2147483647)/2147483647;for(let i=0;i<2000;i++){assert.ok(isPublicName(suggestName(dice)));assert.ok(isPublicName(suggestClubName(dice),'club'));}

/* Friendly for the children who have such a name already, and the same on every computer. */
for(const [raw,kind,want] of [['Luna','rider','Luna'],['Luna22','rider','Luna'],['Storm','horse','Storm'],['Clover Club','club','Clover Club'],['','rider','Rider'],['Meadowlark Ranch','ranch',HOME_RANCH],['','ranch',HOME_RANCH]])assert.equal(publicName(raw,kind),want);
assert.equal(publicName('Emma Jansen'),publicName('Emma Jansen'));

/* Mottos: a number, or nothing. */
assert.ok(MOTTOS.length>=10);for(const [n,t] of MOTTOS){assert.equal(mottoText(n),t);assert.equal(mottoNumber(t),n);assert.ok(t.length<=40);}
for(const x of [...MOTTOS_TYPED,...RIDERS,...ATTEMPTS,0,-1,999,1.5,'1',null,{}]){assert.equal(mottoNumber(x),0);assert.equal(mottoText(x),'');}

/* What a save still holds of others: their typed club names and mottos go, her own stay on her own screen. */
for(const x of [...CLUBS,...MOTTOS_TYPED]){
 const s=tidySocialSave({playerName:'Emma',ridingClub:'mr-other',clubMeta:{name:x,motto:x,founder:x,founderId:'p9',roles:{[x]:'officer'}},clubRecords:{'mr-other':{meta:{name:x,motto:x,founder:x,founderId:'p9'},members:{p9:{n:x}}},'mr-mine':{meta:{name:x,motto:x,founder:'Emma',founderId:'p1'}},'meadowlark-commons':{meta:{name:x,motto:x}}},clubMembership:{outgoing:{},contacts:{q:{meta:{motto:x}}}},
  clubActivities:{clubs:{'mr-other':{rides:{r:{title:x,notes:x,meetingPoint:x,host:x}}}}},horses:[{name:'Star',src:'club',lineage:{damName:x+"'s horse"}}]},'p1',p=>p==='Loon Lake');
 assert.deepEqual([s.clubRecords['mr-mine'].meta.name,s.clubRecords['mr-mine'].meta.motto],[x,x]);
 delete s.clubRecords['mr-mine'];assert.ok(!JSON.stringify(s).includes(x),'Still kept from somebody else: '+x);
 assert.ok(!('meadowlark-commons'in s.clubRecords)&&!('clubMembership'in s));
}
console.log('Safe names passed: '+RIDERS.length+' rider names, '+CLUBS.length+' club names and '+MOTTOS_TYPED.length+' mottos that used to pass, none passes; '+tried+' variations; '+pairs+' names to choose from.');
