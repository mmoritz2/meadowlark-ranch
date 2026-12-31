/* The house one can walk into: every ranch begins with a room that keeps its own rules, every piece finds a place, nothing stands in
   the fire or the doorway, little things stand on tops, and what is kept is clean. */
import test from 'node:test';import assert from 'node:assert/strict';import {existsSync,readFileSync} from 'node:fs';
import * as K from '../assets/house/plan.mjs';
const at=(i,x,z,t=0,y=0)=>({i,x,z,y,t});
test('every ranch has a first room, and everything in it stands where it may',()=>{
 assert.deepEqual(Object.keys(K.STARTS).sort(),['barleyfold','firelight','loon','meadowlark','sundown','windfall']);
 for(const [id,s]of Object.entries(K.STARTS)){const r=K.startRoom(id);assert.equal(r.p.length,s.p.length,id);assert.equal(r.w,s.w);assert.equal(r.f,s.f);assert(r.p.some(q=>K.pieceOf(q.i).bed),id+' has a bed');for(const q of r.p)assert.equal(K.wrong(K.pieceOf(q.i),q,r.p.filter(o=>o!==q)),'',id+' '+q.i);assert(K.comfort(r.p).hearts>=1);}
});
test('every piece has a name of its own, a price, a size, a drawer to lie in and a model or a drawing',()=>{
 assert.equal(new Set(K.PIECES.map(q=>q.id)).size,K.PIECES.length);assert.equal(new Set(K.PIECES.map(q=>q.name)).size,K.PIECES.length);const cats=K.CATS.map(c=>c[0]);const drawn=JSON.parse(readFileSync(new URL('../assets/models/house/contact.json',import.meta.url),'utf8')).at;
 for(const q of K.PIECES){assert(cats.includes(q.cat),q.id);assert(q.price>0&&q.price<=2000,q.id);assert(q.size.every(v=>v>0&&v<3.2),q.id);assert('frwct'.includes(q.place));
  if(q.model)assert(existsSync(new URL('../assets/models/house/'+q.id+'.glb',import.meta.url)),q.id);else if(q.rug!=='wool')assert(existsSync(new URL('../assets/textures/house/rug_'+q.rug+'.webp',import.meta.url)),q.id);if(q.place==='f'&&q.model)assert(drawn[q.id],'the dark under '+q.id);}
 for(const w of K.WALLS)if(w.paper)assert(existsSync(new URL('../assets/textures/house/paper_'+w.paper+'.webp',import.meta.url)));for(const f of K.FLOORS)for(const k of['diff','nor','rough'])assert(existsSync(new URL('../assets/textures/house/'+f.tex+'_'+k+'.webp',import.meta.url)),f.tex+k);
});
test('a new piece always finds a free place in a first room, and in an empty one',()=>{
 for(const rows of[[],...Object.keys(K.STARTS).map(id=>K.startRoom(id).p)])for(const q of K.PIECES){const r=K.freePlace(q,rows);assert(r,q.id);assert.equal(K.wrong(q,r,rows),'',q.id);assert.deepEqual(K.cleanRow(r),r,q.id);}
});
test('nothing stands in the fire, in the doorway, in a wall or in something else',()=>{
 const sofa=K.pieceOf('sofa');assert.match(K.wrong(sofa,at('sofa',0,-280),[]),/fire/);assert.match(K.wrong(sofa,at('sofa',-300,280),[]),/door/);assert.match(K.wrong(sofa,at('sofa',470,0),[]),/wall/);assert.match(K.wrong(sofa,at('sofa',150,20),[at('armchair',160,40)]),/already/);assert.equal(K.wrong(sofa,at('sofa',150,20),[at('rug_star',150,20)]),'');
 assert.equal(K.wrong(sofa,at('sofa',150,20),[at('armchair',150,110)]),'');
});
test('pictures hang on walls, not over a window, the door or each other',()=>{
 const f=K.pieceOf('frame_white');assert.match(K.wrong(f,at('frame_white',-300,-320,0,155),[]),/window/);assert.match(K.wrong(f,at('frame_white',-300,320,12,155),[]),/door/);assert.equal(K.wrong(f,at('frame_white',150,-320,0,170),[]),'');assert.match(K.wrong(f,at('frame_white',150,-320,0,170),[at('mirror_gold',160,-320,0,150)]),/hangs there/);assert.match(K.wrong(f,at('frame_white',150,-320,3,170),[]),/flat on a wall/);
 assert.equal(K.wrong(f,at('frame_white',0,-320,0,190),[]),'','over the shelf of the fire there is room');
});
test('little things stand on the highest top under them, and on the shelf over the fire',()=>{
 const rows=[at('table_round',200,0)];assert.equal(K.topsAt(2,0,rows)[0][0],86);assert.deepEqual(K.topsAt(3.2,0,rows),[]);assert.equal(K.topsAt(.4,-3,rows)[0][0],128);
 const turned=[at('table_blue',0,50,6)];assert.equal(K.topsAt(0,1.3,turned).length,1);assert.equal(K.topsAt(.9,.5,turned).length,0);
});
test('hearts grow with what stands there, and ten equal stools are no home',()=>{
 assert.equal(K.comfort([]).hearts,0);const stools=Array.from({length:10},(_,i)=>at('stool_round',i*30,0));assert(K.comfort(stools).points<=5);const all=K.comfort(K.PIECES.map(q=>at(q.id,0,0)));assert.equal(all.hearts,5);assert.equal(all.next,null);for(let i=1;i<K.MORNING.length;i++)assert(K.MORNING[i]>K.MORNING[i-1]);
});
test('what is kept is clean whatever stood there before',()=>{
 for(const v of[null,'x',7,[],{r:'x',shed:[1],walls:'a'}]){const c=K.clean(v);assert.deepEqual([c.r,c.walls,c.floors,c.slept],[{},[],[],0]);}
 const c=K.clean({r:{loon:{w:'nothing',f:'stone',p:[{i:'sofa',x:99999,z:'12',t:25},{i:'dragon'},null,{i:'lamp_oil',x:1,z:2,y:86,t:3,off:1}]},'BAD KEY':{}},shed:{sofa:3,dragon:2,rocker:0},walls:['sage','sage','x'],floors:['clay'],slept:31,seen:1,more:1});
 assert.deepEqual(c,{r:{loon:{w:'cream',f:'stone',p:[{i:'sofa',x:480,z:12,y:0,t:23},{i:'lamp_oil',x:1,z:2,y:86,t:3,off:1}]}},shed:{sofa:3},walls:['sage'],floors:['clay'],slept:31,seen:1});assert.deepEqual(K.clean(c),c);
 assert.equal(K.cleanRoom({p:Array.from({length:200},()=>at('stool_round',0,0))}).p.length,K.MOST);
});
test('the letter with the key comes until somebody has been inside, and only word for word',()=>{
 assert.equal(K.letterDue({}),K.LETTER);assert.equal(K.letterDue({rooms:{seen:1}}),null);assert.equal(K.houseLetter({...K.LETTER,r:{}}),K.LETTER);assert.equal(K.houseLetter({...K.LETTER,title:'x'}),null);assert.ok(K.LETTER.body.length<1200);
 assert.equal(K.bestHearts(null),0);const r={meadowlark:K.startRoom('meadowlark'),loon:K.startRoom('loon')};assert.equal(K.bestHearts({r}),Math.max(K.comfort(r.meadowlark.p).hearts,K.comfort(r.loon.p).hearts));
});
