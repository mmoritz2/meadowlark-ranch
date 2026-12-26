// Packed pictures (assets/picture-press.mjs): which are packed, who gets the packed one, and what the page lets go of.
// How they look is measured on a real graphics card: node tools/picture-press-check.cjs PAGE astc|bc7 pictures…
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
globalThis.HTMLImageElement=class{constructor(src='',w=1024,h=w){Object.assign(this,{_src:src,complete:true,naturalWidth:w,naturalHeight:h,width:w,height:h});}
 get src(){return this._src;}get currentSrc(){return this._src;}
 set src(u){this._src=u;const f=files.get(u);queueMicrotask(()=>{if(!f)this.onerror?.();else{this.naturalWidth=this.width=f.w;this.naturalHeight=this.height=f.h;this.onload?.();}});}};
globalThis.Image=globalThis.HTMLImageElement;globalThis.ImageBitmap=class{constructor(w=1024,h=w){this.width=w;this.height=h;this.closed=0;}close(){this.closed++;this.width=this.height=0;}};
const files=new Map(),given=[],asked=[];let number=0;
URL.createObjectURL=f=>{const u='blob:'+ ++number;files.set(u,f);given.push(u);return u;};URL.revokeObjectURL=u=>{files.delete(u);};
globalThis.fetch=async u=>{asked.push(u);return {ok:!/lost/.test(u),status:404,blob:async()=>({w:512,h:512,from:u})};};
const browser=ua=>Object.defineProperty(globalThis,'navigator',{value:{userAgent:ua},configurable:true,writable:true});
browser('Mozilla/5.0 (Macintosh) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140 Safari/537.36');
const P=await import('../assets/picture-press.mjs');
browser('Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148');
const SAFARI=await import('../assets/picture-press.mjs?safari');
const settle=async()=>{for(let i=0;i<40;i++)await Promise.resolve();await new Promise(r=>setTimeout(r));};
const texture=(image,more={})=>({isTexture:true,isRenderTargetTexture:false,format:1023,type:1009,mapping:300,flipY:true,premultiplyAlpha:false,unpackAlignment:4,generateMipmaps:true,minFilter:1008,colorSpace:'srgb',version:1,userData:{},source:{data:image,version:1},get image(){return this.source.data;},...more});
function setup(M=P,{ready=true,none=false,halve=0}={}){
 const jobs=[],exchanged=[],deleted=[];let lost=false,resets=0,rests=0;
 const gl={isContextLost:()=>lost,deleteTexture:t=>deleted.push(t)},info={unpackedPictures:new Map()};
 const renderer={info,capabilities:{maxTextureSize:4096},getContext:()=>gl,resetState(){resets++;},exchangeTexture(t,entry,packed){if(entry.packed||!entry.usedTimes)return false;entry.packed=true;entry.texture=packed;exchanged.push([t,packed]);return true;}};
 const make=()=>none?null:{state:{kind:'astc',failed:false,saved:0},ready:()=>ready,rest(){rests++;},begin(raw,size){const j={raw,size,done:0,dropped:0,blocks:size.width*size.height/16};jobs.push(j);return {blocks:j.blocks,step(most){j.done+=most;return j.done>=j.blocks?'packed '+raw:null;},drop(){j.dropped++;}};}};
 const keeper=M.createPictureKeeper({renderer,make,halve}),arrive=(t,entry={texture:'raw'+ ++number,usedTimes:1,packed:false})=>{renderer.info.pictureArrived(t,entry);return entry;};
 return {keeper,renderer,info,jobs,exchanged,deleted,arrive,lose(v){lost=v;},get resets(){return resets;},get rests(){return rests;}};
}
test('which pictures are packed: files and unpacked files of whole blocks, nothing the page paints or changes itself',()=>{
 const size=(image,more)=>P.pressSize(texture(image,more));
 assert.deepEqual(size(new ImageBitmap(2048,1024)),{width:2048,height:1024});assert.deepEqual(size(new HTMLImageElement('https://x/a.webp',512)),{width:512,height:512});
 for(const im of [{width:1024,height:1024,data:new Uint8Array(4)},{width:1024,height:1024,getContext(){}},null,new ImageBitmap(1022,1024),new ImageBitmap(64),new ImageBitmap(8192,1024)])assert.equal(size(im),null);
 for(const path of ['models/npc-distance/cw_ned-albedo.png','models/world/undergrowth/fern-1-normals.png'])assert.equal(size(new HTMLImageElement('https://x/assets/'+path)),null,'lines and directions side by side: sixteen colours cannot follow');
 assert.equal(size(new ImageBitmap(1024),{userData:{whole:true}}),null);assert.equal(size(new ImageBitmap(1024),{type:1015}),null);
 assert.deepEqual([[4,4],[1024,672],[2,4],[6,8]].map(a=>P.pressable(...a)),[true,true,false,false]);
});
test('the table of the small numbers: every value has a level close by, all levels are used, and every group of digits has bits of its own',()=>{
 const t=P.astcTable(),row=n=>t.subarray(n*1024,n*1024+1024);assert.equal(t.length,2048);
 for(const [r,levels,groups] of [[0,192,243],[1,160,125]]){const a=row(r),codes=new Set(),packs=new Set();
  for(let v=0;v<256;v++){assert.ok(Math.abs(a[v*4+1]-v)<=1,'row '+r+' value '+v+' became '+a[v*4+1]);codes.add(a[v*4]);}
  assert.equal(codes.size,levels);assert.deepEqual([a[1],a[255*4+1]],[0,255],'black stays black and white white');for(let k=0;k<groups;k++)packs.add(a[k*4+2]);assert.equal(packs.size,groups);}
});
test('a model\'s picture is packed behind the loading picture, everybody who wears it gets the packed one, and the pixels go',async()=>{
 const s=setup(),b=new ImageBitmap(2048),t=texture(b);b.file={w:2048,h:2048};const e=s.arrive(t);assert.equal(s.keeper.state.left,1);
 s.keeper.update(true);assert.deepEqual([e.packed,s.exchanged.length,s.keeper.state.left,s.keeper.state.packed,s.resets],[true,1,0,1,1]);assert.deepEqual(s.jobs[0].size,{width:2048,height:2048,levels:12,srgb:true});
 await settle();assert.ok(t.image instanceof HTMLImageElement);assert.equal(t.image.naturalWidth,2048);assert.equal(t.image.file,b.file);assert.equal(b.closed,1);assert.equal(t.source.version,1,'nobody is asked to upload it again');assert.equal(files.size,0,'no address is left behind');assert.equal(s.keeper.state.freed,2048*2048*4);
});
test('a ride packs a small piece in each frame',()=>{
 const s=setup(),t=texture(new ImageBitmap(1024));s.arrive(t);let n=0;while(!s.exchanged.length&&n<50){s.keeper.update(false);n++;}
 assert.equal(n,Math.ceil(65536/P.PRESSING.ride));assert.equal(s.keeper.state.left,0);for(let i=0;i<=P.PRESSING.restAfter;i++)s.keeper.update(false);assert.equal(s.rests,1,'the working space goes back');
});
test('changed, thrown away or already packed meanwhile: left alone',()=>{
 const s=setup(),a=texture(new ImageBitmap(1024)),b=texture(new ImageBitmap(1024)),c=texture(new ImageBitmap(1024));s.arrive(a);a.source.version=2;const eb=s.arrive(b);eb.usedTimes=0;const ec=s.arrive(c);s.keeper.update(false);assert.equal(s.jobs.length,1,'only the third');
 ec.texture='another';s.keeper.update(false);assert.deepEqual([s.exchanged.length,s.jobs[0].dropped,s.keeper.state.late],[0,1,3]);
});
test('the first surface that wore a picture may be gone: the packed one is for those who wear it still',()=>{
 const s=setup(),first=texture(new ImageBitmap(1024)),e=s.arrive(first,{texture:'raw',usedTimes:2,packed:false});first.version=0;e.usedTimes=1;s.keeper.update(true);assert.equal(e.packed,true);
});
test('the graphics card is taken away and comes back: a new packer, larger pieces until everything is packed again',()=>{
 const s=setup();s.arrive(texture(new ImageBitmap(1024)));s.lose(true);s.keeper.update(false);assert.equal(s.keeper.state.left,0);s.lose(false);const e=s.arrive(texture(new ImageBitmap(1024)));s.keeper.update(false);s.keeper.update(false);assert.equal(e.packed,true);assert.ok(s.jobs[0].done>=P.PRESSING.back);
 s.keeper.update(false);s.arrive(texture(new ImageBitmap(1024)));s.keeper.update(false);assert.equal(s.jobs[1].done,P.PRESSING.ride,'then small ones as before');
});
test('a graphics card that cannot read packed pictures keeps the whole ones; the page still lets its pixels go',async()=>{
 const s=setup(P,{none:true}),b=new ImageBitmap(1024),t=texture(b);b.file={w:1024,h:1024};s.arrive(t);s.keeper.update(true);await settle();assert.deepEqual([s.keeper.state.left,s.keeper.state.kind,b.closed],[0,'none',1]);
});
test('Safari keeps the pixels of a drawn <img> as long as it lives: the same element gets the same file under a fresh address',async()=>{
 const s=setup(SAFARI),im=new HTMLImageElement('https://x/assets/crown.webp',512),t=texture(im);asked.length=0;s.arrive(t);s.keeper.update(true);await settle();
 assert.equal(t.image,im,'others may hold it as well');assert.match(im.src,/^blob:/);assert.deepEqual(asked,['https://x/assets/crown.webp']);assert.equal(im.file.from,'https://x/assets/crown.webp');assert.equal(files.size,0);
 s.arrive(t,{texture:'after the graphics card came back',usedTimes:1,packed:false});s.keeper.update(true);await settle();assert.equal(asked.length,1,'the second time from the file it has');
 const fern=new HTMLImageElement('https://x/assets/models/world/undergrowth/fern-1-normals.png',512),f=texture(fern);s.arrive(f);await settle();assert.match(fern.src,/^blob:/);assert.equal(SAFARI.pressSize(f),null,'its address is gone, but it still stays whole');
 const gone=new HTMLImageElement('https://x/lost.webp',512),g=texture(gone);s.arrive(g);s.keeper.update(true);await settle();assert.equal(gone.src,'https://x/lost.webp','not to be had again: it stays as it is');
 const c=setup(P),own=new HTMLImageElement('https://x/b.webp',512);asked.length=0;c.arrive(texture(own));c.keeper.update(true);await settle();assert.deepEqual([own.src,asked.length],['https://x/b.webp',0],'other browsers clear up by themselves');
});
test('Safari: a picture whose pixels came from the worker was never unpacked itself, so it stays as it is',async()=>{
 const s=setup(SAFARI),im=new HTMLImageElement('https://x/assets/coat.webp',1024),t=texture(im);asked.length=0;t.source.data={bytes:new Uint8Array(4),width:512,height:512,halved:true};s.arrive(t);t.source.data=im;s.keeper.update(true);await settle();
 assert.deepEqual([s.keeper.state.packed,im.src,asked.length,t.image===im],[1,'https://x/assets/coat.webp',0,true]);
});
test('model pictures nobody has used after a while are let go too, those on the graphics card are not touched twice',async()=>{
 const s=setup(),b=new ImageBitmap(1024),t=texture(b),young=new ImageBitmap(1024),y=texture(young),seen=texture(new ImageBitmap(1024));b.file=young.file={w:1024,h:1024};
 s.info.unpackedPictures.set(t.source,performance.now()-P.PRESSING.unusedAfter-1);s.info.unpackedPictures.set(y.source,performance.now());s.info.unpackedPictures.set(seen.source,0);s.arrive(seen);assert.equal(s.info.unpackedPictures.size,2);
 for(let i=0;i<P.PRESSING.unusedLook;i++)s.keeper.update(true);assert.equal(b.closed,0,'not while the ranch is loading');for(let i=0;i<P.PRESSING.unusedLook;i++)s.keeper.update(false);await settle();
 assert.deepEqual([b.closed,young.closed,s.keeper.state.unused,s.info.unpackedPictures.size],[1,0,1,1]);assert.ok(t.image instanceof HTMLImageElement);
});
test('the renderer, the loaders and the page are joined up',()=>{
 const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8'),three=read('assets/vendor/three/build/three.module.js'),gltf=read('assets/vendor/three/examples/jsm/loaders/GLTFLoader.js'),page=read('ranch3d.html');
 for(const part of ['info.pictureArrived( texture,','this.exchangeTexture = function','info.unpackedPictures = ImageBitmapLoader.unpacked','imageBitmap.file = blob'])assert.ok(three.includes(part),part);
 for(const part of ['ImageBitmapLoader.unpacked.set( texture.source','texture.image.file = file','binary.body = binary.content = null','isSafari || WEBKIT || ImageBitmapLoader.late'])assert.ok(gltf.includes(part),part);
 assert.match(page,/if\(!loadingCovered\)pictureKeeper\.update\(!!ld\);/);assert.match(page,/pictureKeeper\.state\.left/);assert.match(page,/THREE\.ImageBitmapLoader\.late=renderer\.shadowMap\.slight=!!SMALL/);for(const f of ['assets/features/tack-wardrobe.js','assets/menu-stall/stage.mjs'])assert.match(read(f),/keeper\??\.update\('stage'\)/);
});
test('where memory is small: big pictures lose their largest size, and signs the page painted once are packed and their canvas goes',()=>{
 globalThis.HTMLCanvasElement=class{constructor(w=512,h=128){this.width=w;this.height=h;}};
 const sign=(more={})=>texture(new HTMLCanvasElement(),{generateMipmaps:false,minFilter:1006,userData:{paintedOnce:true},...more});
 assert.equal(P.pressSize(sign()),null,'never on a computer');assert.deepEqual(P.pressSize(sign(),4096,true),{width:512,height:128});assert.equal(P.pressSize(sign({userData:{}}),4096,true),null,'whatever is painted again stays as it is');
 const s=setup(P,{halve:1024*1024}),a=sign(),big=texture(new ImageBitmap(1024)),small=texture(new ImageBitmap(512));for(const t of [a,big,small])s.arrive(t);for(let i=0;i<9;i++)s.keeper.update(true);
 assert.deepEqual(s.jobs.map(j=>[j.size.width,j.size.levels,j.size.without||0]),[[512,1,0],[1024,11,1],[512,10,0]]);assert.equal(s.exchanged.length,3);assert.deepEqual([a.image.width,a.image.height],[0,0]);
 const c=setup(),b=sign();c.arrive(b);c.keeper.update(true);assert.equal(c.jobs.length,0);assert.equal(b.image.width,512);
});
test('where memory is small, a new little scene brings its pictures a few at a time, each few packed before the next',()=>{
 const s=setup(P,{halve:1024}),known=new Map(),log=[];s.renderer.properties={get:o=>known.get(o)||known.set(o,{}).get(o)};s.renderer.initTexture=t=>{log.push(s.exchanged.length);s.renderer.properties.get(t).__version=t.version;s.arrive(t);};
 const ts=Array.from({length:6},(_,i)=>texture(new HTMLImageElement('https://x/'+i,2048))),late=texture(new HTMLImageElement('https://x/late',2048));late.image.complete=false;
 const scene={traverseVisible(f){f({});f({material:{map:ts[0],normalMap:ts[1]}});f({material:[{map:ts[2],extra:late},{map:ts[3]}]});f({material:{map:ts[4],aoMap:ts[5],again:ts[0]}});}};
 assert.equal(s.keeper.bring(scene),6);assert.equal(s.exchanged.length,6);assert.equal(log.length,6);assert.ok(log[2]>=2,'the first two are packed before the third goes up');assert.equal(s.keeper.bring(scene),0,'nothing new');
 const big=setup(P);assert.equal(big.keeper.bring(scene),0,'a computer does not need it');
});
test('where memory is small the colours of far bushes and people are packed too, their directions never',()=>{
 const fern=k=>texture(new HTMLImageElement('https://x/assets/models/world/undergrowth/fern-1-'+k+'.png',1024,512));
 assert.equal(P.pressSize(fern('albedo')),null);assert.deepEqual(P.pressSize(fern('albedo'),4096,true),{width:1024,height:512});assert.equal(P.pressSize(fern('normals'),4096,true),null);assert.equal(P.staysWhole(fern('albedo')),true,'they are not made smaller');
});
test('where memory is small a scenery picture gives its file back once it is packed',()=>{
 const s=setup(P,{halve:1<<20}),im=new HTMLImageElement('https://x/assets/textures/scanned/rock.webp',1024),t=texture(im);s.arrive(t);assert.equal(s.keeper.state.left,1);for(let i=0;i<3;i++)s.keeper.update(true);assert.equal(s.exchanged.length,1);assert.ok(im.asleep);assert.equal(im.width,1024);
 const big=setup(P),own=new HTMLImageElement('https://x/assets/textures/scanned/rock.webp',1024);big.arrive(texture(own));for(let i=0;i<3;i++)big.keeper.update(true);assert.ok(!own.asleep,'a computer keeps it');
});
