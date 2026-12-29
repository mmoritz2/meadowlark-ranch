// Freckles, face paint and plasters: the drawings, the shared pictures, the skin's shader and the way to other riders. node --test tools/test-rider-face.mjs
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import * as T from '../assets/vendor/three/build/three.module.js';
import {SHEET,FRECKLES,FACE_PAINT,drawPaint,drawFreckles} from '../assets/rider-face-paint.mjs?v=1';
import {createFaceLook,faceSheets,faceGLSL} from '../assets/rider-face-look.mjs?v=1';
import {RIDER_ACCESSORIES,accessoryFit} from '../assets/rider-accessories.js?v=quick-load-1';
const src=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
/** a sheet that writes down what is painted on it */
function paper(px=64){const log=[],grad=()=>({addColorStop(o,c){assert(o>=0&&o<=1);log.push(['stop',c]);}});let depth=0;
 const c=new Proxy({log,get depth(){return depth;},save(){depth++;},restore(){depth--;},createRadialGradient:grad,createLinearGradient:grad,getImageData:()=>({data:new Uint8ClampedArray(px*px*4).fill(200)}),putImageData(I){log.push(['put',[...I.data.slice(0,4)]]);}},
  {get:(o,k)=>k in o?o[k]:(...a)=>{for(const v of a)if(typeof v==='number')assert(Number.isFinite(v),String(k)+' '+a);log.push([k,...a]);},set(o,k,v){if(typeof v==='string'&&/Style$/.test(k))assert(!/NaN|undefined/.test(v),v);o[k]=v;log.push(['=',k,v]);return true;}});return c;}
globalThis.document={createElement:()=>{const c={width:0,height:0,getContext:()=>c.x||=paper(4)};return c;}};

test('six kinds of freckles and seventeen paints, each with its own name, and nothing comes first',()=>{
 for(const [list,n] of [[FRECKLES,6],[FACE_PAINT,17]]){assert.equal(list.length,n);assert.equal(list[0].id,'none');assert.equal(new Set(list.map(x=>x.id)).size,n);assert.equal(new Set(list.map(x=>x.label)).size,n);for(const x of list){assert(/^#[0-9a-f]{6}$/.test(x.col),x.id);assert(x.label.length<22,x.label);}}
 assert.equal(RIDER_ACCESSORIES.freckles,FRECKLES);assert.equal(RIDER_ACCESSORIES.paint,FACE_PAINT);
 const known=new Set(Object.values(RIDER_ACCESSORIES).flat().map(a=>a.id));assert(known.size>35);
 assert.deepEqual(accessoryFit({paint:'tiger',freckles:'nope'}),{eyewear:'none',earrings:'none',neckwear:'none',freckles:'none',paint:'tiger',legs:'none',feet:'none',hands:'none'});
});

test('every look is drawn, always the same way, and leaves the sheet as it was',()=>{
 for(const [list,draw] of [[FACE_PAINT,drawPaint],[FRECKLES,drawFreckles]])for(const {id} of list){const a=paper(),b=paper();assert.equal(draw(a,256,id),id!=='none',id);draw(b,256,id);assert.equal(JSON.stringify(a.log),JSON.stringify(b.log),id);assert.equal(a.depth,0,id);if(id!=='none')assert(a.log.length>8,id+' '+a.log.length);}
 assert.equal(drawPaint(paper(),256,'<script>'),false);assert.equal(drawFreckles(paper(),256,'constructor'),false);assert.equal(drawPaint(paper(),256,'constructor'),false);
});

test('riders with the same look share one picture, and the last one takes it along',()=>{
 const a=createFaceLook(T),b=createFaceLook(T);assert.equal(a.uniforms.uFaceOn.value,0);assert(a.uniforms.uFaceSheet.value.isTexture,'a bare face still has something to read');
 a.wear({paint:'tiger',skin:'#f0c3a2'});b.wear({paint:'tiger',skin:'#5c3a26'});assert.equal(faceSheets().length,1,'paint does not depend on the skin');assert.equal(a.uniforms.uFaceSheet.value,b.uniforms.uFaceSheet.value);assert.equal(a.uniforms.uFaceOn.value,1);
 let gone=0;a.uniforms.uFaceSheet.value.addEventListener('dispose',()=>gone++);a.wear({});assert.equal(gone,0);b.dispose();assert.equal(gone,1);assert.equal(faceSheets().length,0);
 a.wear({freckles:'many',skin:'#f0c3a2'});b.wear({freckles:'many',skin:'#f0c3a2'});assert.equal(faceSheets().length,1,'who has gone home wears nothing any more');assert.equal(b.uniforms.uFaceOn.value,0);
 a.wear({freckles:'many',skin:'#5c3a26'});assert.equal(faceSheets().length,1);a.wear({freckles:'many',paint:'plaster',skin:'#5c3a26'});assert.equal(a.uniforms.uFaceSolid.value,1);a.dispose();assert.equal(faceSheets().length,0);
});

test('freckles are always deeper than the skin they are on',()=>{
 for(const skin of ['#f3cdb0','#e3a37d','#8a5a3c','#3a2418']){let put=null;const old=document.createElement;document.createElement=()=>{const x=paper(4),p=x.putImageData;const c={width:0,height:0,getContext:()=>new Proxy(x,{get:(o,k)=>k==='putImageData'?I=>{put=[...I.data.slice(0,4)];}:o[k]})};return c;};
  const f=createFaceLook(T);f.wear({freckles:'many',skin});f.dispose();document.createElement=old;const n=parseInt(skin.slice(1),16),s=[n>>16&255,n>>8&255,n&255];assert(put&&put.slice(0,3).every((v,i)=>v<s[i]*.7),skin+' '+put);assert(put[3]>100&&put[3]<200);}
});

test('both riders read the picture on their skin, fitted by eyes and mouth, and a bare face costs one question',()=>{
 const g=faceGLSL({where:'vRainBind',zc:-.02,chin:1.615,lip:'rnLip'});assert(g.startsWith('if(uFaceOn>.5){'));assert(!/undefined|NaN/.test(g));assert(g.includes('*0.40000')&&SHEET.wide===225);
 const girl=src('assets/rider-rain-finish112.mjs'),boy=src('assets/rider-portrait99.mjs');assert(girl.includes("faceGLSL({where:'vRainBind'"));assert(boy.includes('faceGLSL({where:'));assert(boy.includes("'rider-portrait99-head-face1-'"));
 assert(src('assets/rider-rain109.mjs').includes("kind==='head'?'-face1':''"),'the painted head is another program than the old one');assert(src('assets/rider-model.js').includes("if(rig.kit.body==='m'){paintable(options.THREE,rig);"));
});

test('it is saved, checked, and sent to friends as known words only',()=>{
 const w=src('assets/features/tack-wardrobe.js'),shape=src('assets/ranch-shape.mjs'),wire=src('assets/safe-wire.mjs');
 assert(shape.includes("freckles:one('freckles'),paint:one('facePaint')"));assert(wire.includes("id('fk','riderWear');id('fp','riderWear')"));
 assert(w.includes("payload.fk=accessoryId('freckles',r.freckles)")&&w.includes("payload.fp=accessoryId('paint',r.paint)"));assert(w.includes('freckles:m.fk,paint:m.fp'));assert(w.includes('f.freckles,f.paint,'),'a new face alone is a new look');
});
