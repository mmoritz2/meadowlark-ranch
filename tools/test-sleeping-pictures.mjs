// Scenery pictures on a phone: assets/sleeping-pictures.mjs (the element gives its file back once the picture lies on the graphics card),
// what the renderer does when one is wanted again, and the slighter shadow maps.  node --test tools/test-sleeping-pictures.mjs
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
globalThis.HTMLImageElement=class{constructor(src,w=1024,h=w){Object.assign(this,{_src:src,naturalWidth:w,naturalHeight:h,width:w,height:h,complete:true,isConnected:false});}
 get src(){return this._src;}get currentSrc(){return this._src;}set src(u){this._src=u;const small=u.startsWith('data:');this.complete=small;if(small)this.naturalWidth=this.naturalHeight=1;}
 arrive(w=1024){this.complete=true;this.naturalWidth=this.naturalHeight=w;this.onload?.();}};
const urls=[];URL.createObjectURL=f=>{urls.push(f);return 'blob:'+urls.length;};URL.revokeObjectURL=()=>{};
const {SCENERY,SLEEPING,sleepPicture,sleepState,createPictureSleep}=await import('../assets/sleeping-pictures.mjs');
const image=(src='https://x/assets/textures/scanned/rock.webp',w)=>new HTMLImageElement(src,w);
test('the element keeps its measures and its address, and fetches the file when it is wanted',()=>{
 let t=0;const now=()=>t,im=image(),was=im.src;assert.equal(sleepPicture(im,now),true);assert.match(im.src,/^data:/);assert.deepEqual([im.width,im.height,im.naturalWidth],[1024,1024,1]);assert.equal(im.asleep.from,was);assert.equal(sleepPicture(im,now),false,'it sleeps already');
 const note=im.asleep;note.wake();assert.equal(im.src,was);assert.equal(im.complete,false);assert.equal(im.asleep,note,'not here yet');note.wake();im.arrive();assert.equal(im.asleep,null);assert.equal(im.naturalWidth,1024);assert.equal(sleepState.asleep,0);
 sleepPicture(im,now);im.asleep.wake();im.onerror();assert.match(im.src,/^data:/);im.asleep.wake();assert.match(im.src,/^data:/,'not at once again');t+=SLEEPING.again;im.asleep.wake();assert.equal(im.src,was);im.arrive();
 let n=im.naps;while(sleepPicture(im,now)){im.asleep.wake();im.arrive();n++;}assert.equal(n,SLEEPING.naps,'who is woken again and again stays awake');
});
test('a picture out of a model file comes back from that file',()=>{
 const im=image('blob:gone');assert.equal(sleepPicture(im),false,'no file, no address: it must stay');im.file={size:9};assert.equal(sleepPicture(im),true);im.asleep.wake();assert.equal(im.src,'blob:1');assert.equal(urls[0],im.file);im.arrive();
});
test('what is shown on the page, still on its way, small or painted stays',()=>{
 const shown=image();shown.isConnected=true;const late=image();late.complete=false;for(const im of [shown,late,image(undefined,32),{width:1024},null])assert.equal(sleepPicture(im),false);
 for(const [url,yes] of [['https://x/y/assets/textures/scanned/a.webp',1],['capacitor://localhost/assets/models/world/undergrowth/fern-0-albedo.png',1],['https://x/assets/wreath-road/feast-colour.webp',1],['https://x/assets/textures/horse-hair/a.webp',0],['https://x/assets/textures/builder/brown_leather_diff.webp',0],['https://x/assets/models/akhal/breeds/bay.webp',0],['blob:https://x/assets',0]])assert.equal(SCENERY.test(url),!!yes,url);
});
function ranch(){
 const props=new Map(),get=o=>props.get(o)||props.set(o,{}).get(o),scene={children:[]},busy=new Set();let t=0;
 const texture=(im=image('blob:'+Math.random()),sent=true)=>{im.file||={size:1};const source={data:im,version:1},x={isTexture:true,isRenderTargetTexture:false,version:1,source};if(sent){get(x).__version=1;get(source).__version=1;}return x;};
 const add=(material,parent=scene,more={})=>{const o={children:[],material,...more};parent.children.push(o);return o;};
 return {scene,get,busy,texture,add,sleep:createPictureSleep({renderer:{properties:{get}},scene:()=>scene,busy:im=>busy.has(im),now:()=>t}),later(ms,times=9){t+=ms;for(let i=0;i<times;i++)this.sleep.update();}};
}
const asleep=x=>!!x.source.data.asleep;
test('scenery that lies on the graphics card sleeps; living things, their saddles and what they share with a house do not',()=>{
 const r=ranch(),house=r.texture(),skin=r.texture(),leather=r.texture(),unsent=r.texture(undefined,false),taken=r.texture(),list=r.texture();r.busy.add(taken.source.data);
 r.add({map:house,normalMap:leather,aoMap:unsent,roughnessMap:taken});const horse=r.add(null),bone=r.add(undefined,horse,{isBone:true});r.add({map:skin},horse,{isSkinnedMesh:true});r.add([{map:leather}],bone);
 const own={};r.get(own).uniforms={many:{value:[list,3]},none:null};r.add(own);
 r.sleep.now();assert.deepEqual([house,skin,leather,unsent,taken,list].map(asleep),[true,false,false,false,false,true]);
});
test('in the ride the scene is looked through in parts, now and then',()=>{
 const r=ranch();for(let i=0;i<SLEEPING.aFrame*2;i++)r.add(null);const x=r.texture();r.add({map:x});r.sleep.now();assert.ok(asleep(x));const y=r.texture();r.scene.children.unshift({children:[],material:{map:y}});r.later(1000);assert.ok(!asleep(y));
 r.later(SLEEPING.lookEvery,1);assert.ok(!asleep(y),'one part');r.later(1,4);assert.ok(asleep(y));
});
test('the renderer asks for it only when it has to send it, and never sends the empty one',()=>{
 const three=read('assets/vendor/three/build/three.module.js'),part=three.slice(three.indexOf('function setTexture2D( texture, slot )'));
 assert.match(part.slice(0,1400),/image === null[\s\S]*?image\.asleep && pixelsWanted\( texture \)[\s\S]*?image\.asleep\.wake\(\)[\s\S]*?image\.complete === false/);
 const press=read('assets/picture-press.mjs');assert.match(press,/if\(halve&&!state\.hold&&isFile\(old\)&&!old\.file&&SCENERY\.test/,'only where memory is small');
});
test('slighter shadow maps: only where memory is small, only without colour when their depth is compared',()=>{
 const three=read('assets/vendor/three/build/three.module.js');assert.match(three,/scope\.slight === true \? UnsignedShortType : UnsignedIntType/);assert.match(three,/scope\.slight !== true \|\| target\.depthOnly === true \|\| ! target\.depthTexture/);
 assert.match(three,/shadowMap\.slight = shadowMapSlight/);assert.match(read('ranch3d.html'),/THREE\.ImageBitmapLoader\.late=renderer\.shadowMap\.slight=!!SMALL;/);
 const far=/DEPTH=(\d+)/.exec(read('assets/world-shadows.js'))[1]*2+20;assert.ok(far/65535<.0075,'deeper maps would need more digits');
});
