import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {inflateSync} from 'node:zlib';
globalThis.HTMLImageElement=class{constructor(url,w=2048,h=w){this.src=this.currentSrc=url;this.complete=true;this.naturalWidth=this.width=w;this.naturalHeight=this.height=h;}};
const {createPicturesAhead,texturesOf,SAMPLE,PICTURES_AHEAD}=await import('../assets/pictures-ahead.mjs');
// `file` answers at once with the address as its bytes, or when the test says so (late), or not at all (lost).
function setup({bytes=[...SAMPLE[1],...SAMPLE[0]],late=false}={}){
 let t=0;const props=new WeakMap(),uploads=[],asked=[],get=o=>{let p=props.get(o);if(!p)props.set(o,p={});return p;};
 const gl=new Proxy({readPixels:(...a)=>a.at(-1).set(bytes)},{get:(o,k)=>o[k]??(/^[A-Z_0-9]+$/.test(String(k))?String(k):()=>({}))});
 const renderer={capabilities:{maxTextureSize:4096},properties:{get},getContext:()=>gl,state:{bindTexture(){},bindFramebuffer(){},unbindTexture(){}},initTexture(x){uploads.push([x,x.image,x.flipY]);get(x).__version=x.version;get(x.source).__version=x.source.version;}};
 const worker={postMessage:m=>asked.push(m),terminate(){this.over=true;}},files=[],file=url=>({then(ok,no){files.push(url);if(/lost/.test(url))no(Error('404'));else if(late&&!url.startsWith('data:'))held.push(()=>ok(url));else ok(url);}}),held=[],a=createPicturesAhead({renderer,worker,file,now:()=>t});
 const answer=(m,more={})=>{const picture={width:2048,closed:0,close(){this.closed++;}};worker.onmessage({data:{id:m.id,picture,...more}});return picture;};
 const texture=(url,size)=>{const source={data:new HTMLImageElement(url,size),version:1};return {isTexture:true,isRenderTargetTexture:false,version:1,flipY:true,source,get image(){return this.source.data;}};};
 const scene={visible:true,parent:null},wear=(...ts)=>{const material={map:ts[0]},object={visible:true,parent:scene};get(material).uniforms={extra:{value:ts.slice(1)}};return {material,object};};
 return {a,renderer,worker,files,held,asked,uploads,answer,texture,wear,get,go:ms=>t+=ms};
}
test('the sample picture really holds the bytes the browser is asked to give back',()=>{
 const s=readFileSync(new URL('../assets/pictures-ahead.mjs',import.meta.url),'utf8').match(/base64,([^']+)'/)[1],png=Buffer.from(s,'base64');let at=8,data=null;while(at<png.length){const n=png.readUInt32BE(at),k=png.toString('latin1',at+4,at+8);if(k==='IDAT')data=png.subarray(at+8,at+8+n);at+=12+n;}
 assert.deepEqual([...inflateSync(data)],[0,...SAMPLE[0],0,...SAMPLE[1]]);
});
test('a texture is uploaded from the worker, keeps its own picture, and every handed-over picture is let go',()=>{
 const s=setup(),t=s.texture('https://x/a.webp'),u=s.texture('https://x/b.webp');assert.equal(s.asked.length,1,'only the sample first');s.a.add([s.wear(t,u)]);s.a.update(true);assert.equal(s.asked.length,1);assert.equal(s.a.state.left,3);
 assert.equal(s.answer(s.asked[0]).closed,1);assert.equal(s.a.state.trusted,true);assert.equal(s.asked.length,3);assert.deepEqual(s.asked[1],{id:2,file:'https://x/a.webp',flip:true},'the bytes, not an address');
 const own=t.image,p=s.answer(s.asked[1]);assert.equal(s.uploads[0][0],t);assert.equal(s.uploads[0][1],p);assert.equal(s.uploads[0][2],true,'the settings three.js knows the upload by stay the same');assert.equal(t.image,own);assert.equal(p.closed,1);assert.equal(s.a.state.left,1);
 s.answer(s.asked[2]);assert.equal(s.a.state.left,0);s.a.add([s.wear(t,u)]);s.a.update(true);assert.equal(s.asked.length,3,'never twice');
});
test('a browser that changes the bytes is left alone',()=>{
 const s=setup({bytes:[...SAMPLE[0],...SAMPLE[1]]});s.a.add([s.wear(s.texture('https://x/a.webp'))]);s.a.update(true);s.answer(s.asked[0]);assert.deepEqual([s.a.state.on,s.a.state.left,s.uploads.length,s.asked.length,s.worker.over],[false,0,0,1,true]);
 const n=createPicturesAhead({renderer:s.renderer,worker:null});n.add([s.wear(s.texture('https://x/a.webp'))]);n.update(true);assert.deepEqual([n.state.on,n.state.left],[false,0]);
});
test('small, hidden, missing and already drawn pictures are left to the first draw',()=>{
 const s=setup();s.answer(s.asked[0]);const small=s.texture('https://x/s.webp',64),drawn=s.texture('https://x/d.webp'),late=s.texture('https://x/l.webp'),far=s.wear(s.texture('https://x/h.webp'));s.get(drawn).__version=1;late.version=0;far.object.visible=false;
 s.a.add([s.wear(small,drawn,late),far]);s.a.update(true);assert.equal(s.asked.length,1);assert.equal(s.a.state.left,0,'the start does not wait for them');
 late.version=1;far.object.visible=true;s.a.update(true);assert.deepEqual(s.asked.slice(1).map(m=>m.file),['https://x/l.webp','https://x/h.webp']);
});
test('the worker has no way to ask for a file by itself, and the page asks with the ordinary rules',()=>{
 const s=readFileSync(new URL('../assets/pictures-ahead.mjs',import.meta.url),'utf8'),worker=s.slice(s.indexOf('function unpack()'),s.indexOf('function startWorker()'));assert.ok(worker.length>100);assert.ok(!/fetch|url|XMLHttp|importScripts/i.test(worker));assert.match(s,/const askFile=async url=>\{const r=await fetch\(url\);/);
});
test('lost files: each is left to its first draw, and after six the helper stops',()=>{
 const s=setup();s.answer(s.asked[0]);const t=s.texture('https://x/lost0'),u=s.texture('https://x/a.webp');s.a.add([s.wear(t,u)]);s.a.update(true);assert.deepEqual([s.a.state.failed,s.a.state.on,s.a.state.left],[1,true,1]);s.answer(s.asked[1]);assert.equal(s.uploads[0][0],u);assert.equal(s.a.state.left,0);
 s.a.add([s.wear(...Array.from({length:9},(_,i)=>s.texture('https://x/lost'+i)))]);s.a.update(true);assert.deepEqual([s.a.state.on,s.a.state.left,s.worker.over],[false,0,true]);
});
test('files that arrive after the helper has stopped go nowhere',()=>{
 const s=setup({late:true});s.answer(s.asked[0]);s.a.add([s.wear(s.texture('https://x/a.webp'),s.texture('https://x/b.webp'))]);s.a.update(true);assert.equal(s.held.length,2);assert.equal(s.asked.length,1);s.held[0]();assert.equal(s.asked.length,2);s.worker.onerror();s.held[1]();assert.deepEqual([s.asked.length,s.a.state.on,s.a.state.left],[2,false,0]);
});
test('a texture that was changed meanwhile is not overwritten',()=>{
 const s=setup();s.answer(s.asked[0]);const t=s.texture('https://x/a.webp');s.a.add([s.wear(t)]);s.a.update(true);t.version=2;const p=s.answer(s.asked[1]);assert.deepEqual([s.uploads.length,s.a.state.late,p.closed],[0,1,1]);
});
test('at most four unpacked pictures at once behind the curtain (eight files on their way), one now and then in the ride',()=>{
 const s=setup();s.answer(s.asked[0]);const ts=Array.from({length:9},(_,i)=>s.texture('https://x/'+i));s.a.add([s.wear(...ts)]);s.a.update(true);assert.equal(s.asked.length-1,PICTURES_AHEAD.atOnce);assert.equal(s.files.length-1,PICTURES_AHEAD.filesAtOnce);s.answer(s.asked[1]);assert.equal(s.asked.length-1,PICTURES_AHEAD.atOnce+1);assert.equal(s.files.length-1,9);
 for(let i=1;i<=4;i++)s.a.update(false);for(let i=2;i<s.asked.length;i++)s.answer(s.asked[i]);assert.equal(s.uploads.length,9);assert.equal(s.a.state.left,0);s.a.add([s.wear(...Array.from({length:5},(_,i)=>s.texture('https://x/ride'+i)))]);const n=s.asked.length;s.go(PICTURES_AHEAD.rideEvery+1);s.a.update(false);s.a.update(false);assert.equal(s.asked.length-n,1);s.answer(s.asked.at(-1));s.a.update(false);assert.equal(s.asked.length-n,1);s.go(PICTURES_AHEAD.rideEvery+1);s.a.update(false);assert.equal(s.asked.length-n,2);
});
test('all textures of a surface are found: its own, lists, and those of its compiled program',()=>{
 const t=n=>({isTexture:true,n});assert.deepEqual([...texturesOf({map:t(1),list:[t(2),3],color:{}},{a:{value:t(4)},b:{value:[t(5)]},c:{value:null},d:null})].map(x=>x.n),[1,2,4,5]);
});
test('who sends a picture: this helper from the first moment until it had its turn, afterwards and otherwise the page (program-warmup.mjs)',()=>{
 const s=setup({late:true}),t=s.texture('https://x/a.webp'),small=s.texture('https://x/s.webp',64),lost=s.texture('https://x/lost.webp'),gone=s.texture('https://x/g.webp'),takes=s.a.takes;
 assert.deepEqual([t,small,lost,{isTexture:true,version:1,image:{width:4}}].map(takes),[true,false,true,false]);
 s.answer(s.asked[0]);const left=s.wear(gone);left.object.parent=null;s.a.add([s.wear(t,small,lost),left]);s.a.update(true);assert.equal(takes(lost),false,'it could not be had');assert.equal(takes(gone),false,'nobody wears it any more');assert.equal(takes(t),true,'on its way');
 s.held[0]();s.answer(s.asked[1]);assert.equal(takes(t),false);t.version=2;assert.equal(takes(t),false,'a new version of it is sent by the page');
 const off=setup({bytes:[...SAMPLE[0],...SAMPLE[1]]});off.answer(off.asked[0]);assert.equal(off.a.takes(off.texture('https://x/a.webp')),false);
});
test('a coat asked for in the ride goes up in strips before the horse puts it on; behind the loading picture nobody waits',async()=>{
 const s=setup();s.answer(s.asked[0]);assert.equal(s.a.state.strips,true);
 const fills=[],strips={state:{left:0},strip(){},fill(texture,picture,still){return new Promise(kept=>fills.push({texture,picture,still,kept}));}};
 const props=s.renderer.properties,worker={postMessage:m=>worker.asked.push(m),asked:[],terminate(){}},a=createPicturesAhead({renderer:s.renderer,worker,now:()=>0,file:url=>({then(ok){ok(url);}}),strips});
 worker.onmessage({data:{id:worker.asked[0].id,picture:{close(){}}}});assert.equal(a.state.trusted,true);
 const plain=url=>Object.assign(s.texture(url),{format:1023,type:1009,mipmaps:[]}),early=plain('https://x/early.webp');assert.equal(await a.soon(early),early,'covered: at once');
 a.update(false);assert.equal(worker.asked.at(-1).file,'https://x/early.webp','it follows in the first quiet frame of the ride');
 const t=plain('https://x/coat.webp');let on=false;a.soon(t).then(()=>{on=true;});assert.equal(worker.asked.at(-1).file,'https://x/coat.webp');assert.equal(a.takes(t),true,'nobody else sends it meanwhile');
 let closed=0;worker.onmessage({data:{id:worker.asked.at(-1).id,picture:{close(){closed++;}}}});await null;assert.equal(on,false,'not before the last strip');assert.equal(fills.length,1);assert.equal(fills[0].still(),true);
 fills[0].kept(true);await new Promise(r=>setImmediate(r));assert.equal(on,true);assert.equal(closed,1);assert.equal(a.takes(t),false);assert.ok(props);
});
test('Safari: where only solid pixels come back exactly, only files without any clearness go this way',async()=>{
 const {solidFile}=await import('../assets/pictures-ahead.mjs'),webp=(kind,at=0,bits=0)=>{const b=new Uint8Array(32);b.set([...'RIFF'].map(c=>c.charCodeAt(0)),0);b.set([...('WEBP'+kind)].map(c=>c.charCodeAt(0)),8);if(at)b[at]=bits;return b;};
 assert.deepEqual([solidFile(webp('VP8 ')),solidFile(webp('VP8X')),solidFile(webp('VP8X',20,0x10)),solidFile(webp('VP8L')),solidFile(webp('VP8L',24,0x10)),solidFile(new Uint8Array([0xFF,0xD8,0xFF])),solidFile(new Uint8Array(32)),solidFile(new Uint8Array(3))],[true,true,false,true,false,true,false,false]);
 const s=setup({bytes:[0,0,255,255,13,13,16,77,199,99,49,128,0,255,85,3]});s.answer(s.asked[0]);assert.deepEqual([s.a.state.trusted,s.a.state.solidOnly,s.a.state.on],[true,true,true]);
 const files={'https://x/coat.webp':webp('VP8 '),'https://x/leaf.webp':webp('VP8X',20,0x10)},worker={asked:[],postMessage:m=>worker.asked.push(m),terminate(){}};
 const a=createPicturesAhead({renderer:s.renderer,worker,now:()=>0,file:url=>({then(ok){ok(files[url]?new Blob([files[url]]):url);}})});worker.onmessage({data:{id:worker.asked[0].id,picture:{close(){}}}});
 const coat=s.texture('https://x/coat.webp'),leaf=s.texture('https://x/leaf.webp');a.add([s.wear(coat,leaf)]);a.update(true);await new Promise(r=>setTimeout(r,20));
 assert.equal(worker.asked.length,2,'the leaf stays with its first drawing');assert.deepEqual([a.takes(coat),a.takes(leaf),a.state.clear,a.state.failed],[true,false,1,0]);
});
