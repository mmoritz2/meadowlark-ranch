/* The weather: it is mostly fair, everything in it comes and goes slowly, and nobody is caught in a storm who asked for none. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from '../assets/vendor/three/build/three.module.js';
import {KINDS,NEXT,KEYS,WISH,createSky,follow,stay,gust} from '../assets/weather/sky-plan.mjs';
import {WIND,WORDS,bend,breezy} from '../assets/weather/wind.mjs';
import {createPastoralSky} from '../assets/pastoral-sky.js';
import {attachPastoralDaylightDisplay} from '../assets/pastoral-daylight-display.mjs';
import {DEVICE_KEYS} from '../assets/ranch-shape.mjs';
const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
const dice=(seed=7)=>()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
const sun=day=>-12+66*(.5-.5*Math.cos(day*Math.PI*2));
function hours(n,facts={},seed=7){const s=createSky(dice(seed)),kinds={},words={};let day=.3,step=0,seen=new Set();const last={...s.now};for(let i=0;i<n*36000;i++){day=(day+.1/480)%1;s.tick(.1,{sun:sun(day),morning:day<.5,...facts});kinds[s.kind]=(kinds[s.kind]||0)+1/(n*36000);const w=s.word();words[w]=(words[w]||0)+1/(n*36000);seen.add(s.kind);for(const k of KEYS){step=Math.max(step,Math.abs(s.now[k]-last[k]));last[k]=s.now[k];}}return {kinds,words,step,seen};}

test('every kind of sky knows what may follow, and leads somewhere',()=>{
 for(const k in KINDS){assert(NEXT[k],k);const {s,to}=NEXT[k];assert(s[0]>10&&s[1]>=s[0]);for(const [n,w]of to){assert(KINDS[n],k+' leads to '+n);assert(w>0);}for(const key in KINDS[k])assert(key in WISH,key);for(const v of Object.values(KINDS[k]))assert(v>=0&&v<=1);}
 const reach=new Set(['clear']);for(let i=0;i<9;i++)for(const k of [...reach])for(const [n]of NEXT[k].to)reach.add(n);assert.equal(reach.size,Object.keys(KINDS).length);
});
test('over eight hours of play it is mostly fair, and everything is seen',()=>{
 const {kinds,words,seen}=hours(8);assert(kinds.clear+kinds.breeze>.60&&kinds.clear+kinds.breeze<.85,'fair '+(kinds.clear+kinds.breeze));assert(words.rain>.07&&words.rain<.20,'rain '+words.rain);assert(kinds.storm<.06);assert.equal(seen.size,Object.keys(KINDS).length);
});
test('nothing jumps: no number moves more than a twentieth in a tenth of a second',()=>{for(const seed of [3,11,99])assert(hours(2,{},seed).step<.05);});
test('the wind lies down before a storm, and a storm ends in a rainbow or a clear sky',()=>{
 const s=createSky(dice(5));s.go('hush',14);for(let i=0;i<139;i++)s.tick(.1,{sun:30});assert(s.now.wind<.09,'still '+s.now.wind);assert(s.now.dark>.4);assert.equal(NEXT.hush.to[0][0],'storm');
 const walk=['storm'];while(walk.length<6)walk.push(follow(walk.at(-1),{sun:30},()=>.1));assert.deepEqual(walk.slice(0,3),['storm','easing','rainbow']);
});
test('no rainbow at night, mist only at the end of the night',()=>{
 for(let i=0;i<60;i++){const d=dice(i+1);assert.notEqual(follow('shower',{sun:-6},d),'rainbow');assert.notEqual(follow('clear',{sun:40,morning:true},d),'mist');}
 assert.equal(follow('shower',{sun:20},()=>.5),'rainbow');assert.equal(follow('clear',{sun:4,morning:true},()=>.9),'mist');
});
test('who wants no storms gets none, and who wants fair weather keeps it',()=>{
 const calm=hours(6,{calm:true});assert(!calm.kinds.storm);assert(!calm.kinds.hush);assert(calm.words.rain>.05);
 const fair=hours(3,{fair:true});assert.deepEqual([...fair.seen],['clear']);
 const s=createSky(dice());s.go('storm',80);s.tick(.1,{calm:true});assert.equal(s.kind,'shower');s.tick(.1,{fair:true});assert.equal(s.kind,'clear');
});
test('what the story asks for comes at once and stays, whatever the settings say',()=>{
 const s=createSky(dice());s.go('shower',900,{quick:7,held:true});for(let i=0;i<30;i++)s.tick(.1,{fair:true,calm:true});assert.equal(s.kind,'shower');assert(s.now.rain>.5*.8);assert.equal(s.word(),'rain');
});
test('the old three words still say what they said',()=>{const s=createSky(dice());for(const [k,w]of [['clear','clear'],['shower','rain'],['storm','rain'],['rainbow','rainbow'],['mist','clear'],['grey','clear']]){s.go(k,99);s.snap();assert.equal(s.word(),w,k);}});
test('a gust never blows harder than the wind, and it does come and go',()=>{let lo=9,hi=0;for(let t=0;t<200;t+=.1){const g=gust(t,1);lo=Math.min(lo,g);hi=Math.max(hi,g);}assert(hi<=1&&hi>.95&&lo<.66);assert.equal(gust(3,0),0);});
test('every plant that sways bends in the one wind, once',()=>{
 const says={'ranch3d.html':['transformed.z+=cos(uTime*1.2+wph)*transformed.y*0.16;'],'assets/meadow-cover.js':['float middleGrassWind='],'assets/features/world-flora.js':['transformed.z+=cos(uFT*0.93+ph)*transformed.y*'],'assets/reed-beds.js':['transformed.z+=cos(reedTime*.92+reedPhase)*position.y*position.y*.027;'],'assets/world-photoscans.js':['transformed.z+=sin(scanWind*1.1+scanPhase)*scanTip*.004;'],'assets/ranch-world-details.js':['transformed.z+=sin(yardWind*.8+phase*1.3)*anchor*.016;'],'assets/willow-art.js':['transformed.z+=sin(willowWind*.53+phase*.7)*willowFlex*.05;'],'assets/thunder-oak-art.js':['transformed.z+=cos(oakWind*.64+position.z*.76)*oakFlex*.043;'],'assets/village-planting.js':['transformed.z+=sin(cypressWind*.51+position.y)*crownBend*.035;'],'assets/roadside-hedge.mjs':['transformed.z+=sin(hedgeSway*1.35'],'assets/endless/flowers.mjs':['transformed.z+=cos(flowerTime*1.2+fWave)*.13*transformed.y;']};
 for(const [f,lines]of Object.entries(says)){const text=read(f);for(const l of lines){assert(text.includes(l),f+' still says '+l);const whole=l.endsWith(';')?l:l+(l.startsWith('float')?'sin(1.0);':l.endsWith('*')?'0.02;':'+1.0)*.01;'),sh={uniforms:{},vertexShader:'void main(){\n'+whole+'\n}'};bend(sh);assert(sh.vertexShader.includes('windBow('),f);assert(sh.vertexShader.includes(whole),'its own words stay');assert.equal(sh.uniforms.windBlow,WIND.blow);const once=sh.vertexShader;bend(sh);assert.equal(sh.vertexShader,once);}}
 const mat=new THREE.MeshStandardMaterial();mat.onBeforeCompile=sh=>{sh.vertexShader+='float middleGrassWind=1.0;';};breezy(mat);const sh={uniforms:{},vertexShader:''};mat.onBeforeCompile(sh);assert(sh.vertexShader.startsWith(WORDS.slice(0,20)));assert(mat.customProgramCacheKey().endsWith('|wind-1'));
 const still={uniforms:{},vertexShader:'void main(){}'};bend(still);assert.equal(still.vertexShader,'void main(){}');
});
test('the sky paints cloud, storm, far lightning and a rainbow opposite the sun',()=>{
 const m=createPastoralSky(THREE);for(const k of ['rain','dark','bow','flash'])assert(m.uniforms[k],k);assert.match(m.fragmentShader,/acos\(clamp\(dot\(d,-bowSun\)/);assert(!/`|\$\{/.test(m.fragmentShader));
});
test('the wish about the weather belongs to the device, and the old three-line weather is gone',()=>{
 assert(DEVICE_KEYS.includes('skyWish'));const h=read('ranch3d.html');assert.equal(h.split("G.run('sky',").length,2);assert(!h.includes("weather.mode='rain'"));assert(!/weather\.mode==='rain'\?/.test(h));
 const f=read('assets/features/weather.js');for(const w of ['No storms','Always fair'])assert(f.includes(w));assert(f.includes('a11y?.motion'),'no flashes for who asked for less movement');
});
test('the photographed day sky fits into the living sky, shows in fair weather and gives way to cloud and rain',()=>{
 const m=createPastoralSky(THREE),U=m.uniforms,was=m.fragmentShader,texture=new THREE.DataTexture(new Uint16Array(4),2048,1024,THREE.RGBAFormat,THREE.HalfFloatType);texture.colorSpace=THREE.LinearSRGBColorSpace;texture.flipY=true;
 const show=attachPastoralDaylightDisplay({THREE,material:m,texture,initialStrength:1});assert(m.fragmentShader!==was&&m.fragmentShader.includes('sky=mix(sky,photo,photoMix)'));U.sunPosition.value.set(.4,.8,-.3);
 const after=(rain,dark)=>{U.rain.value=rain;U.dark.value=dark;for(let i=0;i<120;i++){U.time.value+=.1;m.onBeforeRender();}return U.daylightPhotoWeight.value;};
 assert(after(0,0)>.99,'fair');assert(after(.5,.34)<.01,'grey');assert(after(1e-9,1e-9)>.99,'and it comes back, though the rain only ever dies away');assert(after(0,.72)<.01,'before the storm');
 // the islands put the valley away and keep the sky by its name: a renamed sky is a black one
 for(const f of ['assets/sky-isles/world.js','assets/features/world-atmosphere.js'])assert(read(f).includes(`name==='${m.name}'`),f);show.dispose();
});
