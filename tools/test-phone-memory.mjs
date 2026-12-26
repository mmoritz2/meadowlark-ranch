// What keeps the ranch small on a phone: assets/small-memory.mjs (who counts as one), array-rest.mjs (the page's own copy of the
// shapes goes), drawn-once.mjs (surfaces drawn once, and renderers that are thrown away), and the working lists that must not
// live on in a function somebody keeps.  node --test --expose-gc tools/test-phone-memory.mjs  (without --expose-gc one test less)
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync,readdirSync} from 'node:fs';
import {smallMemory} from '../assets/small-memory.mjs';import {createArrayRest} from '../assets/array-rest.mjs';import {drawnOnce,ownsItsObjects} from '../assets/drawn-once.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('phones and tablets are told from computers',()=>{
 const is=(agent,touch=0,search='',screen={width:390,height:844})=>smallMemory({agent,touch,search,screen});
 const MAC='Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15',big={width:1600,height:1000};
 assert.equal(is(MAC,0,'',big),null);assert.equal(is('Mozilla/5.0 (Windows NT 10.0; Win64) Chrome/140',10,'',big),null,'a laptop with a touch screen is a computer');
 assert.equal(is('Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) Mobile/15E148',5).phone,true);
 assert.equal(is(MAC,5,'',{width:820,height:1180}).phone,false,'an iPad calls itself a Macintosh');
 assert.equal(is('Mozilla/5.0 (Linux; Android 15; Pixel 9) Chrome/140',5,'',{width:412,height:915}).phone,true);assert.equal(is('Mozilla/5.0 (Linux; Android 15) Chrome/140',5,'',{width:800,height:1280}).phone,false);
 assert.equal(is(MAC,0,'?qa&small',big).phone,true);assert.equal(is(MAC,0,'?small=tablet',big).phone,false);assert.equal(is('iPhone',5,'?small=0'),null);assert.equal(is(MAC,0,'?smaller=1',big),null);
 assert.ok(is('iPhone',5).halve<is(MAC,5,'',{width:820,height:1180}).halve,'a phone halves smaller pictures than a tablet');
});
function setup(){
 let t=0;const deleted=[],card=new Map(),gl={COPY_READ_BUFFER:1,bound:null,isContextLost:()=>false,bindBuffer(k,b){this.bound=b;},deleteBuffer:b=>deleted.push(b),getBufferSubData(k,from,into){into.set(card.get(this.bound));}},known=new Map();
 const renderer={info:{},getContext:()=>gl,properties:{get:o=>known.get(o)||known.set(o,{}).get(o)}},rest=createArrayRest({renderer,now:()=>t});
 const send=(attribute,name)=>{card.set(name,attribute.array.slice());const data={buffer:name,size:attribute.array.byteLength,version:attribute.version};renderer.info.bufferMade(attribute,data);return data;};
 return {rest,renderer,send,deleted,card,known,later(ms){t+=ms;rest.update();rest.update();}};
}
const shape=(n=3000,Kind=Float32Array)=>({array:Kind.from({length:n},(_,i)=>i*.5),version:1});
test('the numbers of a shape rest after a quiet while; whoever asks gets the very same',()=>{
 const s=setup(),a=shape(),was=a.array;s.send(a,'a');s.later(5000);assert.equal(s.rest.about(a),'waits');s.later(9000);assert.equal(s.rest.about(a),'rests');assert.ok(s.rest.state.restingMB>.01);
 assert.equal(a.array,was,'somebody still held it: the same one');assert.equal(s.rest.state.woken,0);assert.equal(s.rest.about(a),'waits');assert.equal(s.rest.state.restingMB,0);
});
test('gone from the page, they come back from the graphics card',{skip:!globalThis.gc&&'needs --expose-gc'},async()=>{
 const s=setup(),a=shape();s.send(a,'a');s.later(1);s.later(13000);for(let i=0;i<4;i++){await new Promise(r=>setTimeout(r));gc();}
 const back=a.array;assert.equal(s.rest.state.woken,1);assert.ok(back instanceof Float32Array&&back.length===3000&&back[7]===3.5&&back[2999]===1499.5);assert.equal(a.array,back);
});
test('small shapes, changing ones and new ones stay awake; a new array ends the rest',()=>{
 const s=setup(),small=shape(100),busy=shape();s.send(small,'s');const d=s.send(busy,'b');for(let i=0;i<8;i++){busy.version=++d.version;s.later(13000);}
 assert.equal(s.rest.about(small),'waits');assert.equal(s.rest.about(busy),'changes often');
 const a=shape();s.send(a,'a');s.later(1);s.later(13000);assert.equal(s.rest.about(a),'rests');const other=new Float32Array(9);a.array=other;assert.equal(a.array,other);assert.equal(s.rest.about(a),'waits');
});
test('thrown away while they rest: the buffer is kept until the numbers are read',()=>{
 const s=setup(),a=shape();s.send(a,'a');assert.equal(s.renderer.info.bufferGone(a),false,'awake: the renderer deletes it');assert.equal(s.rest.about(a),'thrown away');
 const b=shape();s.send(b,'b');s.later(1);s.later(13000);assert.equal(s.renderer.info.bufferGone(b),true);assert.deepEqual(s.deleted,[]);assert.ok(b.array.length);assert.deepEqual(s.deleted,['b']);
});
test('a picture made of numbers is let go once it is on the graphics card',()=>{
 const s=setup(),image={data:new Uint8Array(2<<20),width:1024,height:512},t={isTexture:true,version:1,image};s.known.set(t,{__version:1});s.rest.picture(t);assert.equal(image.data,null);assert.equal(s.rest.state.picturesMB,2);
 const later={isTexture:true,version:1,image:{data:new Uint8Array(2<<20)}};let told=0;later.onUpdate=()=>told++;const own=later.onUpdate;s.rest.picture(later);assert.ok(later.image.data);later.onUpdate(later);assert.equal(told,1);assert.equal(later.image.data,null);assert.equal(later.onUpdate,own);
 const little={isTexture:true,version:1,image:{data:new Uint8Array(99)}};s.known.set(little,{__version:1});s.rest.picture(little);assert.ok(little.image.data);s.rest.picture(null);
});
test('drawn once: only the picture stays (or only the depth); a renderer that ends gives everything back',()=>{
 const gone=[],gl={deleteFramebuffer:f=>gone.push('F'+f),deleteRenderbuffer:r=>gone.push('R'+r),deleteTexture:t=>gone.push('T'+t)},known=new Map(),renderer={getContext:()=>gl,properties:{get:o=>known.get(o)||{}}};
 const target={texture:{}};known.set(target,{__webglFramebuffer:1,__webglMultisampledFramebuffer:2,__webglDepthRenderbuffer:3,__webglColorRenderbuffer:[4]});known.set(target.texture,{__webglTexture:5});
 assert.equal(drawnOnce(renderer,target),target);assert.deepEqual(gone.splice(0).sort(),['F1','F2','R3','R4']);drawnOnce(renderer,target,{keep:'depth'});assert.ok(gone.includes('T5'));gone.length=0;drawnOnce(renderer,{texture:{}});assert.deepEqual(gone,[],'never drawn: nothing to do');
 let n=0,lost=false;const left=new Set(),mine={isContextLost:()=>lost};for(const k of ['Texture','Buffer','Renderbuffer']){mine['create'+k]=()=>{const o={k,n:++n};left.add(o);return o;};mine['delete'+k]=o=>{assert.equal(o.k,k);left.delete(o);};}
 const giveBack=ownsItsObjects({getContext:()=>mine}),t=mine.createTexture();mine.createBuffer();mine.createRenderbuffer();mine.deleteTexture(t);assert.equal(giveBack(),2);assert.equal(left.size,0);assert.equal(giveBack(),0);mine.createBuffer();lost=true;assert.equal(giveBack(),0);
});
test('the renderer tells of its buffers, and the page only lets go where memory is small',()=>{
 const three=read('assets/vendor/three/build/three.module.js'),page=read('ranch3d.html');assert.match(three,/info\.bufferMade/);assert.match(three,/info\.bufferGone/);
 assert.match(page,/const SMALL=smallMemory\(\);THREE\.ImageBitmapLoader\.late=!!SMALL;const arrayRest=SMALL\?createArrayRest\(\{renderer\}\):null;/);assert.match(page,/halve:SMALL\?\.halve\|\|0/);
 const stall=read('assets/features/stall-menu.js');assert.match(stall,/if\(!st\.on&&!SMALL\)await prepare\(\)/,'a computer makes the stall ahead, a phone when the menu opens');assert.match(stall,/stage\.dispose\(\);stage=null;const fresh=canvas\.cloneNode\(false\)/);
});
test('a finished building keeps no list of its numbers, a finished saddle no measures of the horse',()=>{
 for(const f of ['estate-grandstand.mjs','arrival-stable.mjs','estate-shelters.mjs','estate-outbuildings.mjs','estate-open-stalls.mjs','ranch-architecture.js'])assert.match(read('assets/'+f),/b\.p=b\.n=b\.u=b\.i=null;/,f);
 for(const f of ['willowmere-art.js','marsh-dressing.js','thunder-oak-art.js'])assert.match(read('assets/'+f),/batches\.clear\(\);/,f);
 const tack=read('assets/tack-collection-models.js'),inside=tack.slice(tack.indexOf('function* tailorSteps('),tack.indexOf('export function* tackCollectionSteps('));assert.ok(inside.length>1000);
 assert.doesNotMatch(inside,/onBeforeCompile\s*=|customProgramCacheKey\s*=/,'a function born inside tailorSteps holds every measure of that horse: make it outside');
});
