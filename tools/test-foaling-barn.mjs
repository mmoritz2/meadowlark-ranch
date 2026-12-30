// The page of the foaling barn: father and mother with their pictures, what the foal can grow into, honest chances.
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {BARN_CSS,page,parentCard,foalCard,coatChips,potionTile,trustCard} from '../assets/foaling-barn.mjs';
const js=readFileSync(new URL('../assets/features/breeding.js',import.meta.url),'utf8');
test('both parents can be chosen, and names are only ever text',()=>{
 const a=parentCard({side:'a',role:'♂ Stallion',label:'Stallion',name:'<b>x</b>',breed:'Bay',bond:80.4,thumb:'<img>',options:'<option value="1" selected>x</option>'});
 assert.match(a,/data-fxin="breed:pick:a"/);assert.match(a,/❤️ 80</);assert.ok(a.includes('&lt;b&gt;x&lt;/b&gt;'));assert.ok(!a.includes('<b>x</b>'));
 assert.ok(!parentCard({side:'b',role:'♀ Mare',name:'n',breed:'b',thumb:''}).includes('<select'));});
test('the foal card tells the chances and keeps the words the game looks for',()=>{
 const f=foalCard({title:'Purebred Quarter Horse',kids:[{name:'Celestial',pct:50,thumb:''},{name:'Unicorn',pct:50,thumb:''}],stats:[['Speed',5],['Jump',10]],lines:[['Purity','<span>Quarter Horse 100%</span>']]});
 assert.match(f,/id="breedPreview"/);assert.match(f,/Speed 5–6/);assert.match(f,/Jump 10–10/);assert.equal((f.match(/<em>50%<\/em>/g)||[]).length,2);
 assert.ok(!foalCard({title:'',kids:[{name:'Bay',pct:100,thumb:''}],stats:[],lines:[]}).includes('<em>'),'a sure thing needs no number');});
test('a coat colour from a save can never become markup',()=>{assert.ok(!coatChips([{label:'Bay',pct:60,body:'"><script>',mane:'#000'}]).includes('<script>'));});
test('a potion you do not have cannot be ticked',()=>{assert.match(potionTile({k:'mirror',label:'M',desc:'d',n:0}),/ disabled>/);assert.ok(!/disabled/.test(potionTile({k:'mirror',label:'M',desc:'d',n:2,on:true})));});
test('trust is shown against what is needed',()=>{assert.match(trustCard({name:'A',breed:'B',bond:10,need:40,thumb:''}),/width:25%/);assert.match(trustCard({name:'A',breed:'B',bond:90,need:40,thumb:''}),/ready/);});
test('the coins and gems keep their signs: no rule for a plain i',()=>{for(const m of BARN_CSS.matchAll(/([^{}]+)\{/g))assert.ok(!/(^|[\s>,])i(?![\w-])/.test(m[1].trim()),m[1]);assert.match(page('x'),/^<div class="fb">/);});
test('the odds of a pair are rolled once, not with every click',()=>{assert.match(js,/if\(odds\.key===key\)return odds\.list/);assert.match(js,/coatChips\(coatOdds\(a,b,[\w.]+\)\.slice\(0,3\)\)/);assert.match(js,/const key=a\.id\+'\|'\+b\.id\+'\|'\+pots\.join\(\)/,'other potions are another roll');});
