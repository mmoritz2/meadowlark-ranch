// Big pictures go to the graphics card a strip a frame, into a texture the renderer only gets when it is complete.
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {createPictureStrips,plainPicture,PICTURE_STRIPS} from '../assets/picture-strips.mjs';
function setup({fail=false}={}){
 const log=[],frames=[],get=new WeakMap(),state={skip:0};let n=0;
 const gl=new Proxy({createTexture:()=>({id:++n}),deleteTexture:t=>log.push(['delete',t.id]),texStorage2D:(...a)=>log.push(['room',a[1],a[2],a[3],a[4]]),generateMipmap:()=>log.push(['smaller']),pixelStorei:(k,v)=>{if(k==='UNPACK_SKIP_ROWS')state.skip=v;},isContextLost:()=>false,
  texSubImage2D(...a){if(fail)throw Error('closed');assert.equal(a[3],state.skip,'the row in the picture is the row in the texture');log.push(['strip',a[3],a[5]]);}},{get:(o,k)=>o[k]??String(k)});
 const renderer={getContext:()=>gl,state:{bindTexture(){},unbindTexture(){}},initTexture(t){if(t.source.filled){log.push(['taken',t.source.filled.id,t.source.data.name]);t.source.filled=null;}else log.push(['ordinary']);}};
 const strips=createPictureStrips({renderer,frame:f=>frames.push(f)}),step=()=>{const f=frames.shift();if(f)f();return !!f;};
 const texture=(more={})=>({isTexture:true,format:1023,type:1009,colorSpace:'srgb',generateMipmaps:true,minFilter:1008,mipmaps:[],source:{data:{name:'own'}},...more});
 return {log,strips,step,state,texture,gl};
}
test('a coat of 2048 x 2048 takes eight strips, one a frame, and is handed over whole',async()=>{
 const s=setup(),t=s.texture();let there=null;s.strips.fill(t,{name:'unpacked',width:2048,height:2048}).then(v=>{there=v;});
 for(let i=1;i<=8;i++){s.step();assert.equal(s.log.filter(l=>l[0]==='strip').length,i);assert.equal(s.log.some(l=>l[0]==='taken'),false,'nobody gets half a picture');}
 s.step();await null;await null;assert.equal(there,true);assert.deepEqual(s.log[0],['room',12,'SRGB8_ALPHA8',2048,2048]);assert.deepEqual(s.log.slice(-2),[['smaller'],['taken',1,'unpacked']]);
 assert.equal(t.source.data.name,'own','the texture keeps its own picture');assert.equal(t.source.filled,undefined);assert.equal(s.state.skip,0,'the setting is put back');assert.equal(s.step(),false,'no frame is asked for without work');
 assert.ok(PICTURE_STRIPS.bytes<=2<<20);
});
test('odd sizes, no smaller ones, plain numbers instead of colours',async()=>{
 const s=setup();s.strips.fill(s.texture({colorSpace:'',generateMipmaps:false,minFilter:1006}),{width:1000,height:1111});while(s.step());
 assert.deepEqual(s.log[0],['room',1,'RGBA8',1000,1111]);const rows=s.log.filter(l=>l[0]==='strip');assert.equal(rows.reduce((n,l)=>n+l[2],0),1111);assert.equal(s.log.some(l=>l[0]==='smaller'),false);
});
test('drawn or changed meanwhile: the strips are thrown away and the next one gets its turn',async()=>{
 const s=setup();let wanted=true,first=null,second=null;s.strips.fill(s.texture(),{width:2048,height:2048},()=>wanted).then(v=>{first=v;});s.strips.fill(s.texture(),{width:512,height:512}).then(v=>{second=v;});
 s.step();s.step();wanted=false;while(s.step());await null;await null;assert.deepEqual([first,second],[false,true]);assert.ok(s.log.some(l=>l[0]==='delete'&&l[1]===1));assert.equal(s.log.filter(l=>l[0]==='taken').length,1);assert.equal(s.strips.state.left,0);
});
test('a picture that was closed holds nobody up',async()=>{
 const was=console.warn;console.warn=()=>{};try{const s=setup({fail:true});let v=null;s.strips.fill(s.texture(),{width:1024,height:1024}).then(x=>{v=x;});while(s.step());await null;await null;assert.equal(v,false);}finally{console.warn=was;}
});
test('only plain pictures take this way',()=>{
 const s=setup();assert.equal(plainPicture(s.texture()),true);for(const more of [{isDataTexture:true},{isCubeTexture:true},{isRenderTargetTexture:true},{isVideoTexture:true},{format:1028},{type:1016},{internalFormat:'RGBA16F'},{premultiplyAlpha:true},{mipmaps:[{}]},{colorSpace:'display-p3'}])assert.equal(plainPicture(s.texture(more)),false,JSON.stringify(more));
});
test('the renderer takes the finished texture over, and everything else goes the ordinary way',()=>{
 const three=readFileSync(new URL('../assets/vendor/three/build/three.module.js',import.meta.url),'utf8');
 assert.match(three,/texture: filled \|\| _gl\.createTexture\(\)/);assert.match(three,/textureProperties\.__filled !== true \) \{\s*if \( useTexStorage \)/);assert.match(three,/textureProperties\.__filled = false;\s*sourceProperties\.__version = source\.version;/);
});
