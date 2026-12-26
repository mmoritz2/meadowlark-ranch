/* A new player dresses the rider while the ranch is still being built behind the Character screen. */
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
import {AHEAD_FILES,RIDER_FILES} from '../assets/early-files.mjs';
import {createQuietStart,QUIET_START} from '../assets/quiet-start.mjs';
import {createProgramWarmup} from '../assets/program-warmup.mjs';
const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
test('the rider\'s files are asked for before all others',()=>{
 assert.deepEqual(AHEAD_FILES.slice(0,RIDER_FILES.length),RIDER_FILES);
 assert.ok(RIDER_FILES.some(f=>/rain-f\.glb/.test(f))&&RIDER_FILES.every(f=>/models\/rider\//.test(f)),'only what she herself is made of');
 assert.equal(new Set(AHEAD_FILES).size,AHEAD_FILES.length,'nothing twice');
});
test('a mishap brings the loading picture with its message back in front of the Character screen',()=>{
 const els={};for(const id of ['load','loadpct','loadTitle','loadHelp','loadRetry']){const c=new Set();els[id]={classList:{add:x=>c.add(x),remove:x=>c.delete(x),contains:x=>c.has(x)},addEventListener(){},focus(){},set textContent(v){this.t=v;},get textContent(){return this.t;},querySelector:()=>null,querySelectorAll:()=>[]};}
 const window={addEventListener(){}},context={window,document:{getElementById:id=>els[id]||null,addEventListener(){},querySelector:()=>null,querySelectorAll:()=>[],hidden:false},performance,setTimeout:()=>0,setInterval:()=>0,clearInterval(){},clearTimeout(){},requestAnimationFrame(){},localStorage:{getItem:()=>null,setItem(){}},location:{search:'',href:'https://x/',protocol:'https:'},navigator:{userAgent:'x'},console,URL,URLSearchParams,Math:Object.create(Math)};
 vm.createContext(context);vm.runInContext(read('assets/game-loading.js'),context);
 els.load.classList.add('behind');window.GameLoading.fail('The mountain could not finish');
 assert.ok(els.load.classList.contains('load-failed'));assert.ok(!els.load.classList.contains('behind'));
 assert.match(read('assets/ranch-intro.css'),/#load\.behind\{visibility:hidden;pointer-events:none\}/);
});
test('while somebody dresses her rider one hidden step walks the ranch only for a moment',()=>{
 let now=0;const quiet=createQuietStart({renderer:{info:{programs:[]}},now:()=>now}),walk=short=>{let n=0;const batches={state:{cycle:1,building:0},update(){n++;now+=24;}};quiet.walkOnce(batches,short);return n;};
 assert.equal(walk(true),Math.ceil(QUIET_START.shortWalk/24));assert.equal(walk(false),Math.ceil(QUIET_START.wholeWalk/24));
});
test('finished programs can be asked for between two steps',()=>{
 let asked=0;const programs=[{isReady:()=>true,getUniforms(){asked++;}},{isReady:()=>false,getUniforms(){asked+=100;}}],warm=createProgramWarmup({renderer:{info:{programs},properties:{get:()=>({})}},scene:{traverse(){}}});
 warm.ask(20);warm.ask(20);assert.equal(asked,1);assert.equal(warm.state.unasked,1);
});
test('the ranch goes on being built: the Character screen covers it only when the loading picture has gone',()=>{
 const page=read('ranch3d.html');assert.match(page,/const characterCovered=!ld&&/);assert.match(page,/const dressing=\(\)=>!!\$\('load'\)\?\.classList\.contains\('behind'\)/);
 const wardrobe=read('assets/features/tack-wardrobe.js');assert.match(wardrobe,/if\(\$\('load'\)\)greeting=greet;else greet\(\);/);
});
