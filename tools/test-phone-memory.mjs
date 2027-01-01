// What keeps the ranch small on a phone: assets/small-memory.mjs (who counts as one), array-rest.mjs (the page's own copy of the
// shapes goes), drawn-once.mjs (surfaces drawn once, and renderers that are thrown away), and the working lists that must not
// live on in a function somebody keeps.  node --test --expose-gc tools/test-phone-memory.mjs  (without --expose-gc one test less)
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync,readdirSync} from 'node:fs';
import {smallMemory} from '../assets/small-memory.mjs';import {createArrayRest} from '../assets/array-rest.mjs';import {drawnOnce,ownsItsObjects} from '../assets/drawn-once.mjs';
import {SLIM,slimKind,createSlimBuffers} from '../assets/slim-buffers.mjs';import {FOLDING,foldNumbers,createShapeFolds,numbersOf} from '../assets/folded-shapes.mjs';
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
 assert.match(page,/const SMALL=smallMemory\(\);G\.small=SMALL;G\.life=ranchLife\(\);THREE\.ImageBitmapLoader\.late=renderer\.shadowMap\.slight=!!SMALL;const arrayRest=SMALL\?createArrayRest\(\{renderer\}\):null,slimBuffers=SMALL\?createSlimBuffers\(\{renderer\}\):null,shapeFolds=SMALL\?createShapeFolds\(/);assert.match(page,/halve:SMALL\?\.halve\|\|0/);
 const stall=read('assets/features/stall-menu.js');assert.match(stall,/if\(!st\.on&&!SMALL\)await prepare\(\)/,'a computer makes the stall ahead, a phone when the menu opens');assert.match(stall,/stage\.dispose\(\);stage=null;const fresh=canvas\.cloneNode\(false\)/);
});
test('a finished building keeps no list of its numbers, a finished saddle no measures of the horse',()=>{
 for(const f of ['estate-grandstand.mjs','arrival-stable.mjs','estate-shelters.mjs','estate-outbuildings.mjs','estate-open-stalls.mjs','ranch-architecture.js'])assert.match(read('assets/'+f),/b\.p=b\.n=b\.u=b\.i=null;/,f);
 for(const f of ['willowmere-art.js','marsh-dressing.js','thunder-oak-art.js'])assert.match(read('assets/'+f),/batches\.clear\(\);/,f);
 const tack=read('assets/tack-collection-models.js'),inside=tack.slice(tack.indexOf('function* tailorSteps('),tack.indexOf('export function* tackCollectionSteps('));assert.ok(inside.length>1000);
 assert.doesNotMatch(inside,/onBeforeCompile\s*=|customProgramCacheKey\s*=/,'a function born inside tailorSteps holds every measure of that horse: make it outside');
});
const numbers=(Kind,n,f)=>Kind.from({length:n},(_,i)=>f(i)),wave=i=>Math.sin(i*1.7),attribute=(array,itemSize,more={})=>({array,itemSize,count:array.length/itemSize,usage:35044,version:1,isBufferAttribute:true,...more});
test('short ways of writing: nobody can see the difference, and what does not fit stays as it is',()=>{
 const directions=new Float32Array(1200);for(let i=0;i<1200;i+=3){const v=[wave(i),wave(i+1),wave(i+2)],l=Math.hypot(...v);v.forEach((x,k)=>directions[i+k]=x/l);}
 const there=(a,name,corners)=>{const k=slimKind(a,name,corners),short=new k.Kind(k.length(a.array.length)),back=new a.array.constructor(a.array.length);k.into(a.array,short);k.out(short,back);return {k,back,saved:1-short.byteLength/a.array.byteLength};};
 {const r=there(attribute(directions,3),'normal');assert.equal(r.k,SLIM.directions);assert.ok(r.saved>.66);for(let i=0;i<1200;i+=3){const a=directions.subarray(i,i+3),b=r.back.subarray(i,i+3),dot=(a[0]*b[0]+a[1]*b[1]+a[2]*b[2])/Math.hypot(...b);assert.ok(Math.acos(Math.min(1,dot))<.0025,'a seventh of a degree at most');}}
 for(const [name,size,kind] of [['uv',2,'places'],['skinWeight',4,'pulls'],['color',4,'pulls'],['color',3,'colours']]){const a=attribute(numbers(Float32Array,1200,i=>i/1199),size),r=there(a,name);assert.equal(r.k,SLIM[kind]);const most=Math.max(...r.back.map((v,i)=>Math.abs(v-a.array[i])));assert.ok(most<(kind==='colours'?.0006:.00001),name+' '+most);assert.equal(r.back[1199],1);assert.equal(r.back[0],0);}
 {const r=there(attribute(numbers(Uint32Array,1200,i=>i*54),1),'',true);assert.deepEqual([r.back[1199],r.back[7]],[1199*54,378]);}
 const plain=numbers(Float32Array,1200,i=>i/1199),no=(a,name,corners)=>assert.equal(slimKind(a,name,corners),null);
 no(attribute(plain,3),'position');no(attribute(numbers(Float32Array,1200,i=>i/1000),2),'uv');no(attribute(numbers(Float32Array,1200,i=>i/500),3),'color');no(attribute(numbers(Uint32Array,1200,i=>i*60),1),'',true);no(attribute(plain.slice(0,300),2),'uv');
 for(const more of [{usage:35048},{normalized:true},{isInstancedBufferAttribute:true},{countedInBytes:true}])no(attribute(plain,2,more),'uv');no(attribute(numbers(Float32Array,1200,()=>NaN),2),'uv');
 const renderer={info:{}},own=createSlimBuffers({renderer});assert.equal(renderer.info.slim,own);const a=attribute(plain,2),k=own.choose(a,'uv',false),sent=own.write(k,a.array);assert.ok(sent instanceof Uint16Array&&sent.length===1200&&sent[1199]===65535);assert.equal(own.write(k,a.array).buffer,sent.buffer,'the same room again');assert.equal(own.state.made,1);
});
test('numbers that rest in a short form on the graphics card come back long',{skip:!globalThis.gc&&'needs --expose-gc'},async()=>{
 const s=setup(),a={...attribute(numbers(Float32Array,3000,i=>i/2999),2)},was=[a.array[7],a.array[2999]],k=slimKind(a,'uv'),short=new Uint16Array(3000);k.into(a.array,short);const d=s.send(a,'a');s.card.set('a',short);d.slim=k;s.later(1);s.later(13000);assert.equal(s.rest.about(a),'rests');
 for(let i=0;i<4;i++){await new Promise(r=>setTimeout(r));gc();}const back=a.array;assert.equal(s.rest.state.woken,1);assert.ok(back instanceof Float32Array&&back.length===3000&&Math.abs(back[7]-was[0])<1e-5&&back[2999]===1);
});
function ranch(){
 let t=0;const scene={visible:true,children:[]},onCard=new Set(),folds=createShapeFolds({scene:()=>scene,onCard:a=>onCard.has(a),now:()=>t});
 const add=(more={},position=numbers(Float32Array,3000,i=>18*wave(i)))=>{const a=attribute(position,3),o={visible:true,children:[],geometry:{attributes:{position:a},index:null},...more};scene.children.push(o);return {a,o,was:Array.from(position)};};
 return {scene,folds,onCard,add,later(ms){t+=ms;for(let i=0;i<9;i++)folds.update();}};
}
const folded=a=>!!Object.getOwnPropertyDescriptor(a,'array').get;
test('shapes that are not drawn themselves are folded; whoever asks gets them, less than a third of a millimetre off',{skip:!globalThis.gc&&'needs --expose-gc'},async()=>{
 const r=ranch(),member=r.add({renderRecord:{entry:{baked:true}}}),hidden=r.add({visible:false}),seen=r.add(),card=r.add({visible:false});r.onCard.add(card.a);r.folds.now();
 assert.deepEqual([member,hidden,seen,card].map(x=>folded(x.a)),[true,true,false,false]);assert.equal(r.folds.state.folded,2);assert.ok(Math.abs(r.folds.state.savedMB-2*3000*2/1048576)<1e-9,'half of it');
 for(let i=0;i<4;i++){await new Promise(x=>setTimeout(x));gc();}
 const peek=numbersOf(member.a);assert.ok(folded(member.a),'only looked at: it stays folded');assert.equal(peek.length,3000);
 const back=member.a.array;assert.ok(back instanceof Float32Array&&back!==peek);let most=0;for(let i=0;i<3000;i++)most=Math.max(most,Math.abs(back[i]-member.was[i]),Math.abs(peek[i]-member.was[i]));assert.ok(most<=FOLDING_HALF,'off by '+most);assert.equal(member.a.array,back);assert.equal(r.folds.state.opened,1);
 r.folds.now(true);assert.ok(folded(seen.a),'after the first frame: whatever has not come into view');assert.ok(!folded(card.a));
});
const FOLDING_HALF=.00031;
test('folded again after a quiet while, never for ever; new numbers end it; what cannot be folded is asked once',()=>{
 const r=ranch(),x=r.add({visible:false}),wide=r.add({visible:false},numbers(Float32Array,3000,i=>900*wave(i))),bad=r.add({visible:false},numbers(Float32Array,3000,i=>i===5?NaN:1)),busy=r.add({visible:false});busy.a.usage=35048;
 r.folds.now();assert.deepEqual([x,wide,bad,busy].map(k=>folded(k.a)),[true,false,false,false]);assert.equal(r.folds.state.cannot,2);const held=x.a.array;assert.equal(held[7],Math.fround(x.was[7]),'nothing was cleared up yet: the very same numbers');assert.ok(!folded(x.a));
 r.later(10000);assert.ok(!folded(x.a));let rounds=0;for(let i=0;i<400;i++){r.later(21000);if(folded(x.a)){rounds++;x.a.array;}}assert.equal(rounds,FOLDING.most-1);assert.equal(r.folds.state.cannot,2);
 const y=r.add({visible:false});r.folds.now();const other=new Float32Array(9);y.a.array=other;assert.equal(y.a.array,other);assert.ok(!folded(y.a));assert.equal(r.folds.state.folded,0);
});
test('two shapes with the same numbers, places far outside a picture, one height for all',()=>{
 const r=ranch(),x=r.add({visible:false}),y=r.add({visible:false},x.a.array);r.folds.now();assert.ok(folded(x.a)&&folded(y.a));assert.equal(x.a.array,y.a.array);
 const flat=foldNumbers(attribute(numbers(Float32Array,3000,i=>i%3===1?4.5:i/200),3),'position');assert.equal(flat.step[1],0);assert.equal(flat.low[1],4.5);
 assert.ok(foldNumbers(attribute(numbers(Float32Array,3000,i=>i/400),2),'uv'));assert.equal(foldNumbers(attribute(numbers(Float32Array,3000,i=>i/40),2),'uv'),null);assert.equal(foldNumbers(attribute(numbers(Float32Array,3000,i=>i),4),'surf'),null);
});
