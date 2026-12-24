/* The last book of the story opens when the one before it is finished, never on a date. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
const src=read('assets/features/story-quests.js');
const part=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);assert.ok(i>=0&&j>i,a);return src.slice(i,j);};
const code=part(' /* ---------- the later books of the story','/* Achievements follow')+'return {STORY_BOOKS,nextBook,bookOpens};';
function world(){
 const STORY=[{ch:'The Silver Kestrel',label:'Tell Grandpa Wren',goal:1}];let at=0;const hooks={};
 const Q={story:{append(l){for(const m of l)STORY.push(m);}}},G={on:(n,f)=>{hooks[n]=f;}};
 const B=new Function('STORY','Q','G','idx','chapterOf',code)(STORY,Q,G,()=>at,m=>m.ch||m.book);
 return {STORY,hooks,...B,go:n=>{at=n;}};
}
const w=world(),[b3,b4]=w.STORY_BOOKS,first=b=>w.STORY.indexOf(b.missions[0]);
assert.equal(b3.title,'The Runaway Summer');assert.equal(b4.title,'Frost on the Falls');
assert.equal(first(b3),1);assert.equal(first(b4),1+b3.missions.length,'book four stands right behind book three');
assert.equal(w.STORY.length,1+b3.missions.length+b4.missions.length);
assert.equal(w.nextBook(),b3);
w.go(first(b3));assert.equal(w.nextBook(),b4);assert.equal(w.bookOpens(b4),'opens as soon as The Runaway Summer is finished');
w.go(first(b4)-1);assert.equal(w.nextBook(),b4,'one mission before the end it is still ahead');
/* A save that was waiting for the date stands exactly behind the last mission of book three. */
w.go(first(b4));assert.equal(w.nextBook(),null);assert.equal(w.STORY[first(b4)].ch,'Frost on the Falls');
w.go(w.STORY.length);assert.equal(w.nextBook(),null);assert.match(w.hooks.storyEpilogue(),/every page of this story/);
for(const f of ['assets/features/story-quests.js','assets/features/se-journey.js','ranch3d.html'])assert.doesNotMatch(read(f),/releaseAt|arrives with (the|every) (new )?season|book of the story arrives/,f+' promises no date');
for(const m of b4.missions)assert.ok(m.goal>0&&m.reward&&m.text&&m.npc);
console.log('story books passed');
