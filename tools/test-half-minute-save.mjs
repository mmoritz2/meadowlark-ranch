/* The save that is written every half minute hands itself to every feature; what a feature writes meanwhile must be in it afterwards. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../ranch3d.html',import.meta.url),'utf8');
const cut=(a,b)=>{const i=html.indexOf(a);assert.ok(i>0,a);return html.slice(i,html.indexOf(b,i)+b.length);};
const make=()=>{const kept={r:JSON.stringify({coins:5,inbox:[]})},localStorage={getItem:k=>kept[k],setItem:(k,v)=>{kept[k]=v;}},hooks=[];
 const G={run:(n,...a)=>hooks.forEach(f=>f(...a))},env={localStorage,SAVE_KEY:'r',save:{},runEnsures:s=>s,G};
 const line=cut("  runEnsures(s); syncSave.open=s;","syncSave.open=null;}\n");
 const api=new Function(...Object.keys(env),cut('function syncSave(fn){','\n}\n')+'return {syncSave,tick(){try{const s=JSON.parse(localStorage.getItem(SAVE_KEY));'+line+'localStorage.setItem(SAVE_KEY,JSON.stringify(s));}catch(e){}}};')(...Object.values(env));
 return {...api,hooks,now:()=>JSON.parse(kept.r)};};
test('a letter posted while the half-minute save is open is still there afterwards, and so is what the save itself did',()=>{const g=make();
 g.hooks.push(s=>{s.coins+=1;},()=>g.syncSave(s=>{s.inbox.push({id:'page-1'});}),s=>{s.coins+=1;},()=>g.syncSave(s=>{s.coins+=10;}));g.tick();assert.deepEqual(g.now(),{coins:17,inbox:[{id:'page-1'}]});});
test('whoever reads the save meanwhile sees what was just written',()=>{const g=make();let seen=0;g.hooks.push(()=>g.syncSave(s=>{s.inbox.push(1);}),()=>{seen=g.now().inbox.length;});g.tick();assert.equal(seen,1);});
test('a feature that breaks does not leave the save open',()=>{const g=make();g.hooks.push(()=>{throw new Error('no');});g.tick();assert.ok(!g.syncSave.open);g.syncSave(s=>{s.coins=9;});assert.equal(g.now().coins,9);});
