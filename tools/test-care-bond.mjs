/* What the ranch promises for care is what care gives: the number in the text is the number used. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {HOMES,HOME_RANCHES,OLD_HOMES,MEADOW} from '../assets/homes/plan.mjs';
const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
const core=read('ranch3d.html'),land=read('assets/features/ranch.js');
const part=(src,a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);assert.ok(i>=0&&j>i,a);return src.slice(i,j);};
const line=(src,re)=>{const m=src.match(re);assert.ok(m,String(re));return m[0];};
const G={ranch:null};
const C=new Function('G',line(core,/^const RANCH_PERKS=.*$/m)+'\nlet _ranchLvlCache=1;\n'+part(core,'const PERS={','const PERS_KEYS')+part(core,'const CARE_BOND=','/* ---- the ranch as a business')
 +line(core,/^function bondGain\(.*$/m)+'\nreturn {RANCH_PERKS,PERS,bondGain,CARE_BOND,level:n=>{_ranchLvlCache=n;}};')(G);
const L=new Function('HOMES','HOME_RANCHES','OLD_HOMES','MEADOW','S','R','DC','PARTY','G','ranchStars',part(land,' const RANCHES=[',' const CATS=[')+line(land,/^ const mine=.*$/m)+'\n'+line(land,/^ function setsDone\(.*$/m)
 +' function homeId(s){return s.ranches.home;}\n'+line(land,/^ function ranchOf\(.*$/m)+'\n'+line(land,/^ function buildingsOf\(.*$/m)+'\n'
 +part(land," const C={stars:1",' const API={')+'return {RANCHES,BUILDINGS,DECOR_SETS,refreshCaches,careBond:kind=>C.care[kind]||0};')(HOMES,HOME_RANCHES,OLD_HOMES,MEADOW,{fresh:()=>null},{refreshLevel(){}},{},0,{},()=>1);
const horse=pers=>({pers,bond:80});
const said=t=>+String(t).match(/\+(\d+) bond/)[1];
const KINDS=[['feed',2],['groom',3],['pet',2],['water',1]];
/* the ranch levels */
for(const [lvl,want] of [[1,0],[2,1],[3,1],[4,1],[5,2],[6,2]]){
 C.level(lvl);assert.equal(C.CARE_BOND(lvl),want);
 for(const [k,base] of KINDS)for(const p of Object.keys(C.PERS)){C.level(1);const plain=C.bondGain(horse(p),base,k);C.level(lvl);assert.equal(C.bondGain(horse(p),base,k),plain+want,p+' '+k+' at level '+lvl);}
 for(const k of ['ride','ribbon'])assert.equal(C.bondGain(horse('relaxed'),1,k),1,'riding is not care');
 assert.equal(C.bondGain(horse('relaxed'),0,'feed'),0,'nothing in, nothing out');
}
assert.equal(said(C.RANCH_PERKS[2]),C.CARE_BOND(2));assert.equal(said(C.RANCH_PERKS[5]),C.CARE_BOND(5));
/* the farm, the well and the winter set */
const save=o=>Object.assign({ranches:{home:'meadowlark'},land:{b:{}},decor:[]},o);
const now=(o,kind)=>{C.level(1);G.ranch=null;const plain=C.bondGain(horse('relaxed'),1,kind);L.refreshCaches(save(o));G.ranch={careBond:L.careBond};return C.bondGain(horse('relaxed'),1,kind)-plain;};
const farm=L.RANCHES.find(r=>r.id==='barleyfold');
assert.equal(now({ranches:{home:'barleyfold'}},'feed'),said(farm.perkText));assert.equal(now({ranches:{home:'barleyfold'}},'groom'),0);assert.equal(now({},'feed'),0);
assert.equal(now({land:{b:{l1:{t:'well'}}}},'water'),said(L.BUILDINGS.well.blurb));assert.equal(now({land:{b:{l1:{t:'well'},l2:{t:'well'}}}},'water'),1,'two wells help like one');assert.equal(now({land:{b:{l1:{t:'well'}}}},'pet'),0);
const winter=L.DECOR_SETS.winter;
assert.equal(now({decor:winter.pieces.map(t=>({t}))},'groom'),said(winter.text));assert.equal(now({decor:winter.pieces.slice(1).map(t=>({t}))},'groom'),0);assert.equal(now({decorShed:winter.pieces.map(t=>({t}))},'groom'),said(winter.text),'a set resting in the shed still counts');
/* all of it together reaches the horse */
L.refreshCaches(save({ranches:{home:'barleyfold'},land:{b:{b1:{t:'well'}}},decor:winter.pieces.map(t=>({t}))}));G.ranch={careBond:L.careBond};C.level(5);
assert.equal(C.bondGain({bond:80},1,'water'),1+2+1);assert.equal(C.bondGain({bond:80},3,'groom'),3+2+1);assert.equal(C.bondGain({bond:80},2,'pet'),2+2);
/* a drink out in the valley is a drink: every place that offers one goes the same way, and says the number it gave */
{const bond=read('assets/features/bond-personality-emotes.js'),own=line(bond,/^ function addBond\([^]*?\n }/m)+'\n'+line(bond,/^ function drink\([^]*?\n }/m);
 let save={horses:[{id:1,name:'Bramble',bond:40},{id:2,name:'Ash',bond:98}]},idx=0;const said=[],events=[];
 const G2={save:{sync:f=>f(save)},quest:{dailyEvt:k=>events.push(k)},horse:{rideIdx:()=>idx,myHorses:[],bondGain:C.bondGain}};
 const drink=new Function('G','toast','bondLevel','BOND_NAMES','BOND_UNLOCKS','levelToasts','flushToasts',own+'\nreturn drink;')(G2,t=>said.push(t),()=>1,[],[],[],()=>{});
 G.ranch=null;C.level(1);assert.equal(drink('% drinks.'),1);C.level(2);drink('% drinks.');C.level(5);assert.equal(drink('% drinks.'),3);assert.equal(save.horses[0].bond,40+1+2+3);
 idx=1;assert.equal(drink('% drinks.'),2);assert.equal(drink('% drinks.'),0);assert.deepEqual(said,['Bramble drinks. +1 bond','Bramble drinks. +2 bond','Bramble drinks. +3 bond','Ash drinks. +2 bond','Ash drinks.']);assert.equal(events.length,5);idx=9;drink('%');assert.equal(said.length,5);
 const places=['ranch3d.html','assets/features/world.js','assets/features/world-paths.js','assets/features/world-quarters.js'].map(f=>(read(f).match(/\b(?:H|G\.horse)\.drink\(/g)||[]).length);assert.deepEqual(places,[1,1,2,1]);
 assert.equal((read('assets/features/world-quarters.js').match(/^  trough\('/gm)||[]).length,4,'the mill pond, the mere, the fishing hole and the tank');}
/* and nobody promises anything about hunger */
for(const f of ['ranch3d.html',...fs.readdirSync(new URL('../assets/features/',import.meta.url)).filter(f=>/\.m?js$/.test(f)).map(f=>'assets/features/'+f)])
 assert.doesNotMatch(read(f),/\+\d+ (thirst|hunger)|frets less|needs\.thirst=Math|(hungry|thirsty|hunger|thirst)[^'"`\n]{0,30}(slower|less|sooner)|slower hunger|eats like a horse/i,f);
console.log('care bond passed');
