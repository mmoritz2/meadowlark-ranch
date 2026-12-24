/* What the tale writes into the save stays on this computer: the name you gave her, the fear you told her, how far you
 * are. And the tidying of old saves leaves all of it as it is. node tools/test-foal-tale-safe.mjs */
import assert from 'node:assert/strict';import fs from 'node:fs';
import {createSafeWire,createWords} from '../assets/safe-wire.mjs';import {tidySocialSave} from '../assets/safe-save.mjs';import {isPublicName} from '../assets/safe-names.mjs';
import {adoptTale,sanitizeTale,COATS,FEARS} from '../assets/foal-tale-rules.mjs';
const NAME='Zottelchen',grant=(s,breed,o)=>{const h={id:s.nextId++,breed,name:o.name,colors:o.colors,wings:true,src:o.src,...(o.extra||{})};s.horses.push(h);return h;};
const save={nextId:8,gems:3,horses:[{id:1,name:'Bramble'}],foalTale:sanitizeTale({ch:12,step:'name',scarf:'red',fear:FEARS[1],coat:COATS[0],book:[1,2,3]}),friends:{},clubMessages:{}};
adoptTale(save,grant,{coat:'moon',name:NAME});save.foalTale=sanitizeTale({...save.foalTale,name:NAME});const horse=save.horses.at(-1),before=JSON.stringify({t:save.foalTale,h:horse});assert.equal(horse.name,NAME);assert.ok(horse.taleFoal&&horse.scarf==='red');
const words=createWords();words.add('breed',['pegasus','bay']);words.add('coat',['moon']);words.add('mark',['blaze','star']);let clock=1e12;const gate=(id,name)=>createSafeWire({id:()=>id,name:()=>name,words,blocked:()=>false,now:()=>clock+=2000}),out=gate('p1','Bella'),into=gate('p2','Luna');
const R='srf1/mr-test/',kinds=[...new Set([...fs.readFileSync(new URL('../assets/safe-wire.mjs',import.meta.url),'utf8').matchAll(/case '([a-z0-9]+)'/g)].map(m=>m[1]))];assert.ok(kinds.length>8,'the kinds of messages are read from the gate itself');
const secret=[NAME,save.foalTale.fear,'foalTale','taleFoal','"scarf"','"src"'].filter(Boolean);let sent=0;
/* Even if some part of the game one day put the whole horse or the whole tale into a message: none of it gets through. */
for(const k of kinds)for(const tail of ['','/p1','/3','/a/p1','/frame/s1'])for(const load of [{foalTale:save.foalTale,...horse},{horse,foal:save.foalTale,t:NAME,nm:NAME,name:NAME,hn:NAME},{state:{horses:[horse],tale:save.foalTale},kind:'frame',sid:'s1',seq:1},{x:1,z:2,y:0,h:0,sp:1,hn:NAME,b:'pegasus',ct:'moon',c:horse.colors,wg:true,mark:horse.mark,scarf:horse.scarf,taleFoal:true,src:'tale',foalTale:save.foalTale,at:1,wk:'2026-12-21'}]){
 const o=out.outgoing(R+k+tail,JSON.parse(JSON.stringify(load))),back=o&&into.incoming(o.topic,JSON.parse(JSON.stringify(o.data)));for(const m of [o?.data,back])if(m){sent++;const s=JSON.stringify(m);for(const w of secret)assert.ok(!s.includes(w),k+tail+' carries '+w+': '+s.slice(0,200));if(m.hn)assert.ok(isPublicName(m.hn,'horse'),m.hn);}}
assert.ok(sent>20,'messages went through: '+sent);
const look=out.outgoing(R+'pos',{x:1,z:2,y:0,h:0,sp:1,hn:NAME,b:'pegasus',c:horse.colors,wg:true}).data;assert.equal(look.b,'pegasus');assert.equal(look.wg,true);assert.equal(look.c.body,horse.colors.body,'friends see a winged horse in her own colour');
tidySocialSave(save,'p1');assert.equal(JSON.stringify({t:save.foalTale,h:save.horses.at(-1)}),before,'the tidying of old saves leaves her name, her scarf and the tale alone');
console.log('foal tale safe ok, '+kinds.length+' kinds of messages, '+sent+' looked through');
