/* Letter Day (assets/letter-day/): its days, its record, the way of every letter, the words. node --test tools/test-letter-day.mjs */
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import * as R from '../assets/letter-day/rules.mjs';
import * as W from '../assets/letter-day/words.mjs';
import {PICTURES,ORDER} from './letter-day-pictures.mjs';
const at=(y,m,d,h=12)=>new Date(y,m-1,d,h),fresh=()=>R.sanitizeLetters(null);
test('it runs from 7 to 21 February, every year, and by address on any day',()=>{
 for(const y of [2027,2028,2031]){assert.ok(!R.lettersOn(at(y,2,6,23)));assert.ok(R.lettersOn(at(y,2,7,0)));assert.ok(R.lettersOn(at(y,2,21,23)));assert.ok(!R.lettersOn(at(y,2,22,0)));assert.ok(!R.lettersOn(at(y,3,10)));}
 assert.equal(R.daysLeft(at(2027,2,7)),15);assert.equal(R.daysLeft(at(2027,2,21)),1);assert.equal(R.daysLeft(at(2027,5,1)),0);
 assert.ok(R.lettersRun('?feast=letters',at(2027,7,1)));assert.ok(!R.lettersRun('?feast=off',at(2027,2,14)));assert.ok(!R.lettersRun('?feast=on',at(2027,7,1)));assert.ok(!R.lettersRun('',at(2026,12,27)));
});
test('every letter can be brought, and only into its own box',()=>{
 const rec=fresh();let given=0;
 for(const q of R.ROUNDS){assert.equal(R.next(rec).round.id,q.id);
  const wrong=R.post(rec,q.id,0,1);assert.deepEqual(wrong,{ok:false,box:q.boxes[0],held:q.boxes[1]});assert.equal(R.posted(rec,q),0);
  assert.equal(R.post(rec,'nowhere',0,0),null);
  for(const i of R.bagOrder(q,3)){const o=R.post(rec,q.id,i,i,2027);assert.ok(o.ok);given++;assert.equal(R.post(rec,q.id,i,i,2027),null);}
  assert.equal(R.next(rec).step,'hand');assert.equal(R.post(rec,q.id,0,0),null);
  if(q.hand==='wren'){assert.equal(R.handOver(rec,2027),null);assert.equal(R.handOver(rec,2027,9),null);}
  const h=R.handOver(rec,2027,q.hand==='wren'?2:null);assert.equal(h.to,q.hand);assert.equal(h.gift,q.id==='home'?'bag':null);given++;}
 assert.equal(given,27);assert.equal(R.postedAll(rec),27);assert.equal(rec.wrote,2);assert.equal(R.next(rec).step,'bench');assert.deepEqual(R.layOnBench(rec,2027),{gift:'box',ribbon:false});assert.equal(R.next(rec).step,'done');assert.equal(R.layOnBench(rec,2027),null);
 R.startAgain(rec);assert.equal(R.postedAll(rec),0);assert.equal(rec.gifts.bag,2027);assert.equal(rec.gifts.box,2027);assert.equal(rec.wrote,2);assert.equal(rec.times,1);
});
test('a broken save becomes a whole one, and a finished road stays finished',()=>{
 for(const bad of [null,7,'x',[],{bag:5,done:'a',hand:null,wrote:99,gifts:[1],day:'gestern'},{bag:{home:-3,barley:1e9}}]){const r=R.sanitizeLetters(bad);assert.deepEqual(R.sanitizeLetters(r),r);assert.equal(R.next(r).step,'boxes');}
 const r=R.sanitizeLetters({done:{home:2027},bag:{home:1}});assert.equal(r.bag.home,31);assert.equal(R.next(r).step,'hand');
 assert.equal(R.sanitizeLetters({bag:{home:31}}).done.home,1);assert.equal(R.sanitizeLetters({hand:{home:2027}}).hand.home,undefined);
});
test('the bag is mixed, the same every time, and never begins with the first box',()=>{
 for(const q of R.ROUNDS)for(let s=1;s<60;s++){const o=R.bagOrder(q,s);assert.deepEqual([...o].sort(),q.boxes.map((_,i)=>i));assert.notEqual(o[0],0);assert.deepEqual(o,R.bagOrder(q,s));}
});
test('boxes are reached at a trot, from both sides, and not from far away',()=>{
 const boxes=[[3,0],[3,20]],open=()=>true;assert.equal(R.boxInReach({x:0,z:-7,heading:0},boxes,open),0);assert.equal(R.boxInReach({x:0,z:2,heading:0},boxes,open),0);assert.equal(R.boxInReach({x:0,z:9,heading:0},boxes,open),null);assert.equal(R.boxInReach({x:0,z:13,heading:0},boxes,open),1);
 assert.equal(R.boxInReach({x:0,z:2,heading:0},boxes,i=>i!==0),null);assert.equal(R.nextBox({x:0,z:0,heading:0},boxes,open),0);assert.equal(R.nextBox({x:0,z:0,heading:0},boxes,i=>i>0),1);assert.equal(R.nextBox({x:0,z:0},boxes,()=>false),null);
});
test('every picture has a letter, a name and a drawing, and nobody writes to themself',()=>{
 const all=R.ROUNDS.flatMap(q=>q.boxes);assert.equal(new Set(all).size,23);assert.deepEqual([...all].sort(),Object.keys(W.LETTERS).sort());assert.deepEqual(ORDER.slice(0,23),all);assert.equal(ORDER.length,25);
 for(const k of ORDER){assert.ok(PICTURES[k],k);assert.ok(W.PICTURE[k],k);}
 for(const l of [...Object.values(W.LETTERS),...Object.values(W.BY_HAND),W.BENCH]){assert.equal(l.length,3);assert.notEqual(l[0],l[1]);assert.ok(l[2].length>40&&l[2].length<260,l[2]);}
 for(const q of R.ROUNDS){assert.ok(W.WORDS.rounds[q.id]&&W.WORDS.roads[q.id]&&W.WORDS.done[q.id]&&W.WORDS.people[q.hand]);if(q.hand!=='wren'){assert.ok(W.BY_HAND[q.id]);assert.ok(W.WORDS.hands[q.hand]);}}
 assert.equal(W.WORDS.write.lines.length,R.CHOICES);assert.equal(W.WORDS.write.says.length,R.CHOICES);
});
test('the letter for the rider only says what is true',()=>{
 const none={horses:1,foals:0,wild:0,lights:0,jumps:0,shoes:0,built:0,pet:''},a=R.yourLines(W.FOR_YOU,none);assert.deepEqual(a.map(l=>l.who),['Kip','Pim','Old Ned']);
 const much={horses:12,foals:3,wild:2,lights:40,jumps:2400,shoes:7,built:30,pet:'Biscuit'},b=R.yourLines(W.FOR_YOU,much);assert.equal(b.length,6);assert.ok(b[0].text.includes('12 horses'));assert.ok(b.some(l=>l.text.startsWith('Biscuit')));assert.ok(!JSON.stringify(b).includes('undefined'));
});
test('the letterbox at home has another line every day and goes round',()=>{
 const n=W.NOTES.length,seen=new Set();let last=-1;for(let i=0;i<n*8;i++){const k=R.noteFor(R.dayOf(new Date(2027,1,8+i,12)),n);assert.ok(k>=0&&k<n);assert.ok(k!==last,'the same line on two days running');last=k;if(i<n*2)seen.add(k);}assert.equal(seen.size,n);
});
test('words: no lost parcels, no pressure, nothing that is gone for ever',()=>{
 const all=JSON.stringify(W.WORDS)+JSON.stringify(W.LETTERS)+JSON.stringify(W.NOTES);for(const bad of [/\bfor ever\b/i,/last chance/i,/miss out/i,/hurry/i,/—/,/\bbuy now\b/i])assert.ok(!bad.test(all),String(bad));
 for(const f of ['post-colour.webp','post-relief.webp','signs-colour.webp','signs-relief.webp'])assert.ok(fs.statSync(new URL('../assets/letter-day/'+f,import.meta.url)).size>1e5);
});

test('feast days: every feast has its card, its picture and a way in from the menu',async()=>{
 const fs=await import('node:fs'),read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
 const {installFeastsPage}=await import('../assets/feasts-page.mjs');
 const panels={},G={ui:{panel:p=>{panels[p.id]=p;},action(){},open(){},rerender(){}},feasts:[
  {id:'a',title:'A <b>',picture:'a.webp',now:()=>({on:false,when:'later',text:'t',open:'',note:'Begins again'})},
  {id:'b',title:'B',picture:'b.webp',now:()=>({on:true,when:'now',text:'t',open:'b:panel',button:'Open'})}]};
 globalThis.document={createElement:()=>({}),head:{append(){}}};
 try{installFeastsPage(G);const html=panels.feastPanel.render();
  assert(html.indexOf('b.webp')<html.indexOf('a.webp'),'the feast that is on comes first');
  assert(html.includes('A &lt;b&gt;'));assert(html.includes('Begins again'));assert(html.includes('data-fx="b:panel"'));assert.equal(typeof G.openFeasts,'function');
 }finally{delete globalThis.document;}
 for(const f of ['letter-day','wreath-road']){const src=read('assets/features/'+f+'.js'),pic=/picture:'(assets\/feasts\/[a-z-]+\.webp)/.exec(src);assert(pic,f+' brings a card');assert(fs.statSync(new URL('../'+pic[1],import.meta.url)).size<140000);}
 assert(read('assets/features/se-frame.js').includes("t:'Feast days'"));
});
