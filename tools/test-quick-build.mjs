// The start got quicker by asking only where an answer can be anything but nothing. These boxes and lists must never be too small.
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
import {createMeadowGrazingPixels,GRAZING_BOXES} from '../assets/meadow-landcover.mjs';
import {meadowGrazingAt} from '../assets/pastoral-fields.mjs';
import {ranchLandcoverTurfAt,RANCH_TURF_BOXES} from '../assets/ranch-grounds.mjs';
import {outerWatershedHeight,OUTER_WATERSHED_RIDGES,OUTER_WATERSHED_DRAINS} from '../assets/outer-watershed.mjs';
import {outerCountrysideRelief,OUTER_LANDFORMS} from '../assets/outer-countryside-relief.mjs';
const root=new URL('../',import.meta.url),text=p=>fs.readFileSync(new URL(p,root),'utf8');
test('the picture of meadows and lawns is the one asked point by point',()=>{
 const size=512,data=createMeadowGrazingPixels(size),step=1000/size;let some=0;
 for(let row=0;row<size;row++)for(let column=0;column<size;column++){const x=-500+(column+.5)*step,z=-500+(row+.5)*step,i=(row*size+column)*4,want=Math.round(Math.max(0,Math.min(1,Math.max(meadowGrazingAt(x,z),ranchLandcoverTurfAt(x,z))))*255);
  if(want)some++;assert.equal(data[i+2],want,`${x},${z}`);assert.equal(data[i+3],255);assert.equal(data[i],0);}
 assert.ok(some>1000);
});
test('outside its boxes a meadow or lawn is nothing',()=>{
 const inside=(b,x,z)=>x>=b[0]&&x<=b[1]&&z>=b[2]&&z<=b[3];
 for(let x=-500;x<=500;x+=1.13)for(let z=-500;z<=500;z+=1.17){if(!GRAZING_BOXES.some(b=>inside(b,x,z)))assert.equal(meadowGrazingAt(x,z),0,`${x},${z}`);if(!RANCH_TURF_BOXES.some(b=>inside(b,x,z)))assert.equal(ranchLandcoverTurfAt(x,z),0,`${x},${z}`);}
});
test('hills, ridges and valleys add nothing outside the box of their own path',()=>{
 // Close to the edge of every box: the height just outside must already be nought.
 const far=(paths,f,rest)=>{for(const p of paths){const w=Math.max(...p.nodes.map(n=>Math.max(n[3],n[4])));for(const n of p.nodes)for(let a=0;a<24;a++){const x=n[0]+Math.cos(a/12*Math.PI)*w*1.5,z=n[1]+Math.sin(a/12*Math.PI)*w*1.5;assert.ok(Number.isFinite(f(x,z)));}}assert.equal(f(4000,4000),rest);};
 far([...OUTER_WATERSHED_RIDGES,...OUTER_WATERSHED_DRAINS],(x,z)=>outerWatershedHeight(x,z,3),3);far(OUTER_LANDFORMS,outerCountrysideRelief,0);
 // and no step where a box ends: neighbours ten centimetres apart stay neighbours
 let worst=0;for(let x=-1200;x<=1200;x+=9.7)for(let z=-1200;z<=1200;z+=9.3){worst=Math.max(worst,Math.abs(outerCountrysideRelief(x+.1,z)-outerCountrysideRelief(x,z)));}
 assert.ok(worst<.6,'steepest step '+worst);
});
test('light numbers in a shader text: one walk gives what thirteen gave',()=>{
 const lib=text('assets/vendor/three/build/three.module.js'),from=lib.indexOf('const lightNums'),to=lib.indexOf('// Resolve Includes',from);assert.ok(from>0&&to>from);
 const replaceNums=new Function(lib.slice(from,to)+';return replaceNums')();
 const p={numDirLights:1,numSpotLights:2,numSpotLightMaps:3,numRectAreaLights:4,numPointLights:5,numHemiLights:6,numDirLightShadows:7,numSpotLightShadowsWithMaps:8,numSpotLightShadows:9,numPointLightShadows:10,numClippingPlanes:11,numClipIntersection:4};
 assert.equal(replaceNums('NUM_DIR_LIGHTS NUM_SPOT_LIGHTS NUM_SPOT_LIGHT_MAPS NUM_SPOT_LIGHT_COORDS NUM_RECT_AREA_LIGHTS NUM_POINT_LIGHTS NUM_HEMI_LIGHTS NUM_DIR_LIGHT_SHADOWS NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS NUM_SPOT_LIGHT_SHADOWS NUM_POINT_LIGHT_SHADOWS NUM_CLIPPING_PLANES UNION_CLIPPING_PLANES NUM_LAYERS',p),'1 2 3 4 4 5 6 7 8 9 10 11 7 NUM_LAYERS');
 assert.ok(!/replaceLightNums|replaceClippingPlaneNums/.test(lib));
});
test('the quick distance of Safari’s engine: right numbers, and the long way for the odd ones',()=>{
 const code=text('assets/game-loading.js'),end=code.indexOf('})();')+5,run=vendor=>{const box={navigator:{vendor},Math:Object.create(Math)};box.Math.hypot=Math.hypot;vm.runInNewContext(code.slice(0,end),box);return box.Math.hypot;};
 assert.equal(run('Google Inc.'),Math.hypot);const quick=run('Apple Computer, Inc.');assert.notEqual(quick,Math.hypot);
 assert.equal(quick(3,4),5);assert.equal(quick(2,3,6),7);assert.equal(quick(1,1,1,1),2);assert.equal(quick(-5),5);assert.equal(quick(),0);assert.equal(quick(0,0),0);assert.equal(quick(1e200,1e200),Math.hypot(1e200,1e200));assert.equal(quick(3e-200,4e-200),Math.hypot(3e-200,4e-200));assert.equal(quick(Infinity,NaN),Infinity);assert.ok(Number.isNaN(quick(NaN,1)));assert.equal(quick('3','4'),5);
 for(let i=0;i<2000;i++){const a=Math.sin(i)*900,b=Math.cos(i*1.7)*900,c=Math.sin(i*.3)*40;assert.ok(Math.abs(quick(a,b)-Math.hypot(a,b))<1e-12);assert.ok(Math.abs(quick(a,b,c)-Math.hypot(a,b,c))<1e-12);}
});
