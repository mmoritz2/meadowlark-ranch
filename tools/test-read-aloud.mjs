// Read to me: what is read, in which order, with whose voice, and what happens when a device has none or does not answer.
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {plain,pieces,sentences,wordAt,sortVoices,castVoice,createReader,MODES} from '../assets/read-aloud.mjs';
/* a little paper page: [tag, …children] or a string */
function page([tag,...kids],up=null){const e={nodeType:1,tagName:tag.replace(/[.#].*$/,'').toUpperCase(),hidden:/#hidden/.test(tag),cls:(tag.match(/\.\w+/g)||[]).join(''),parentElement:up};
 e.matches=s=>/^(SVG|IMG|KBD|INPUT)$/.test(e.tagName)||e.hidden||/\.raBtn|\.x\b/.test(e.cls);e.childNodes=kids.map(k=>typeof k==='string'?{nodeType:3,data:k,parentElement:e}:page(k,e));return e;}
const talk=page(['div',['b','👴 Grandpa Wren'],['p','Fine day, kiddo. ',['b','Three'],' stones, and ',['small','not one'],' more! ✨'],['button','🐴 I will look'],['button.raBtn','Read to me'],['button','See you!']]);
test('paragraphs and answers, without the pictures and without the button that reads',()=>{
 assert.deepEqual(pieces(talk).map(p=>p.text.trim()),['Grandpa Wren','Fine day, kiddo. Three stones, and not one more!']);
 const l=pieces(talk,{buttons:true});assert.deepEqual(l.slice(2).map(p=>[p.text.trim(),p.button]),[['I will look',true],['See you!',true]]);
 for(const p of l)for(const q of p.parts)assert.equal(p.text.slice(q.from,q.from+q.len),plain(q.node.data),'every letter keeps its place');
});
test('a picture becomes blanks of the same length',()=>{for(const s of ['👩‍🌾 Ada','🗝️ 3 ✓ done','Bjørn’s – naïve café'])assert.equal(plain(s).length,s.length);assert.equal(plain('Bjørn’s café'),'Bjørn’s café');});
test('sentences: short enough to breathe, nothing lost, nothing read twice',()=>{
 const t='Mr. Otto waits. "Are you there?" he said; yes… '+'The path goes on and on, '.repeat(14)+'and ends. 123!';const l=sentences(t);
 assert.equal(t.slice(...l[0]),'Mr. Otto waits.');assert.equal(t.slice(...l[1]),'"Are you there?"');for(const [a,b] of l)assert(b-a<=172,b-a);for(let i=1;i<l.length;i++)assert(l[i][0]>=l[i-1][1]);
 assert.equal(l.map(([a,b])=>t.slice(a,b)).join(' ').replace(/\s+/g,' '),t.replace(/\s+/g,' ').trim());assert.deepEqual(sentences('… - !'),[]);
});
test('the word at a place',()=>{const t='Don’t stop, little-one.';assert.equal(t.slice(...wordAt(t,0)),'Don’t');assert.equal(t.slice(...wordAt(t,8)),'stop');assert.equal(t.slice(...wordAt(t,10)),'little-one');assert.equal(wordAt('   ',0),null);});
const V=(name,lang='en-US',more={})=>({name,lang,voiceURI:name,localService:true,...more}),mac=[V('Zarvox'),V('Albert'),V('Anna','de-DE'),V('Google US English','en-US',{localService:false}),V('Karen','en-AU'),V('Daniel','en-GB'),V('Samantha'),V('Ava (Premium)'),V('Tom (Enhanced)'),V('Moira','en-IE'),V('Aaron')];
test('only voices of the device itself, no funny ones, the best first',()=>{const v=sortVoices(mac);assert.equal(v.women[0].name,'Ava (Premium)');assert.equal(v.men[0].name,'Tom (Enhanced)');assert(!v.all.some(x=>/Zarvox|Albert|Anna|Google/.test(x.name)));});
test('everybody has a voice, always the same one, men and women and children apart',()=>{
 const v=sortVoices(mac),a=castVoice({id:'otto',name:'Farmer Otto',body:'m'},v),b=castVoice({id:'otto',name:'Farmer Otto',body:'m'},v);assert.deepEqual(a,b);assert(v.men.includes(a.voice));assert(v.women.includes(castVoice({id:'june',body:'f'},v).voice));
 assert.equal(castVoice(null,v).voice.name,'Ava (Premium)');assert(castVoice({id:'x',body:'f',child:true},v).pitch>castVoice({id:'x',body:'f'},v).pitch);
 const one=sortVoices([V('English United States')]);assert(castVoice({id:'otto',body:'m'},one).pitch<castVoice({id:'june',body:'f'},one).pitch,'with one voice alone the pitch tells them apart');assert.equal(castVoice(null,sortVoices([])),null);
});
/* a voice that speaks in steps, or not at all */
function device({voices=mac,mute=false,late=0}={}){const said=[],timers=[];let asked=0,current=null;const synth={getVoices:()=>++asked>late?voices:[],speak(u){said.push(u);current=u;if(mute)return;queueMicrotask(()=>{if(current!==u)return;u.onstart?.();u.onboundary?.({name:'word',charIndex:0});u.onend?.();});},cancel(){current=null;}};
 return {said,timers,synth,reader:createReader({synth:()=>synth,Words:()=>class{constructor(t){this.text=t;}},later:(f,ms)=>{const t={f,ms};timers.push(t);if(ms===150)queueMicrotask(f);return t;},clear:t=>{const i=timers.indexOf(t);if(i>=0)timers.splice(i,1);}})};}
test('a talk is read in order; the answers have your own voice; each word is told',async()=>{
 const D=device({late:3}),words=[],lit=[];let end='';const how=await D.reader.read(pieces(talk,{buttons:true}),{person:{id:'wren',name:'Grandpa Wren',body:'m'},me:{id:'rider',body:'f',child:true},volume:.6,onWord:(p,a,b,whole)=>{if(p)(whole?lit:words).push(p.text.slice(a,b));},onEnd:h=>end=h});
 assert.equal(how,'read');assert.equal(end,'read');assert.deepEqual(D.said.map(u=>u.text),['Grandpa Wren','Fine day, kiddo.','Three stones, and not one more!','I will look','See you!']);assert.deepEqual(lit,D.said.map(u=>u.text));assert.deepEqual(words,['Grandpa','Fine','Three','I','See']);
 assert(/Tom|Daniel|Aaron/.test(D.said[1].voice.name));assert(!/Tom|Daniel|Aaron/.test(D.said[3].voice.name));assert(D.said.every(u=>u.volume===.6));assert.equal(D.reader.reading,false);
});
test('stopping stops, and a second reading takes the place of the first',async()=>{
 const D=device({mute:true}),ends=[];const a=D.reader.read([{text:'One. Two.',parts:[]}],{onEnd:h=>ends.push(h)});await new Promise(r=>setImmediate(r));assert(D.reader.reading);const b=D.reader.read([{text:'Three.',parts:[]}],{onEnd:h=>ends.push(h)});await new Promise(r=>setImmediate(r));assert.equal(await a,'another');D.reader.stop();assert.equal(await b,'another');assert.deepEqual(ends,['another','stopped']);assert(!D.reader.reading);assert.deepEqual(D.said.map(u=>u.text),['One.','Three.']);
});
test('no voice, and a voice that never begins, are said plainly and hold nothing up',async()=>{
 const D=device({voices:[V('Google US English','en-US',{localService:false})]});assert.equal(await D.reader.read([{text:'Hi.',parts:[]}]),'no voice');assert.equal(D.said.length,0);
 const E=device({mute:true}),run=E.reader.read([{text:'Hi.',parts:[]}]);await new Promise(r=>setImmediate(r));const t=E.timers.find(t=>t.ms===7000);assert(t);t.f();assert.equal(await run,'silent');assert(!E.reader.reading);
});
test('the game: three choices, the tales wait, and nothing asks for a voice before somebody does',()=>{
 const at=f=>fs.readFileSync(new URL('../assets/'+f,import.meta.url),'utf8'),f=at('features/read-aloud.js'),a=at('features/account-economy.js');assert.deepEqual(MODES,['off','tap','all']);
 for(const m of MODES)assert(a.includes("['"+m+"','"),m);assert(/!G\.readAloud\?\.holds\(\)/.test(at('valley-tales/stage.js')));assert(/readAloud/.test(at('foal-tale-ui.mjs'))&&/readAloud/.test(at('foal-tale-director.mjs')));
 const head=f.slice(f.indexOf('export function install'));assert(!/getVoices|\.find\(\)/.test(head),'only the reader looks for voices, and only when it reads');assert(/localService!==false/.test(at('read-aloud.mjs')));
});
