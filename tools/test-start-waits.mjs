// What the player waits for before the loading picture goes. This test fails when somebody makes the start wait for
// something new: then either let the new thing come in behind the picture, or change the list here on purpose.
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {createQuietStart,QUIET_START} from '../assets/quiet-start.mjs';
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8'),page=read('ranch3d.html');
const between=(s,a,b)=>{const i=s.indexOf(a);assert.ok(i>=0,'still there: '+a);return s.slice(i+a.length,s.indexOf(b,i+a.length));};
const game=between(page,'<script id="gameModule" type="text/plain">','</script>');

test('the picture goes when the ranch, its shared batches, the sky and the horse are there, and for nothing else',()=>{
 assert.equal(between(game,' const loadingReady=',';\n'),"hollowpeakStartupReady&&(!ld||G.world.daylightSky!==undefined&&worldRenderBatches.state.cycle>=8&&worldRenderBatches.state.building===0||performance.now()>loadingBatchDeadline)&&(!USE_GEN_HORSE||(RIG.ready&&!RIG.loadingBreed&&RIG.attachedTo===player.mesh))");
 assert.ok(game.includes('loadingBatchDeadline=performance.now()+6000;loadingBatchLimit=loadingBatchDeadline+14000;'),'six seconds for the shared batches, twenty with the draws in between');
 assert.equal((game.match(/hollowpeakStartupReady=true/g)||[]).length,1);
});
test('while it builds the world the game code itself stops for two files only (and for the account, which is no request on the static site)',()=>{
 const stops=game.split('\n').filter(l=>/^(?:(?:const|let|var)\s[^=]*=\s*)?await\b/.test(l)).map(l=>l.match(/await\s+([\w.$]+)/)[1]);
 assert.deepEqual(stops,['refreshAccount','prepareHollowpeakRuntime','loadCascadeFoamTexture']);
 assert.match(read('assets/commerce-client.js'),/refreshAccount\(\) \{\s*if \(isStaticStore\)/);
});
test('the mountain waits for its trees and its shore, not for more',()=>{
 assert.match(read('assets/hollowpeak-runtime.mjs'),/await Promise\.all\(\[W\.hollowpeakShoreReady,G\.photoscans\?\.hollowpeakCohortReady,G\.photoscans\?\.countrysideVistaReady,G\.photoscans\?\.mediumCanopyReady\]\)/);
});
test('trees, yard and undergrowth do not wait for the horse, and tree files are asked for together',()=>{
 for(const f of ['assets/world-photoscans.js','assets/ranch-world-details.js','assets/undergrowth.js']){const s=read(f);assert.ok(!/await\s+(?:G\.horse|H)\.arrivalReady/.test(s),f);assert.match(s,/state\.ready=\(async\(\)=>\{(?:\s|\/\/[^\n]*\n)*await null;/,f+' lets every package take its place first');}
 const s=read('assets/world-photoscans.js'),trees=between(s,'await null;','for(const install of');for(const id of ['rock_moss_set_01','tree_small_02','fir_sapling_medium','pine_tree_01','island_tree_01','jacaranda_tree','upright_broadleaf_01'])assert.ok(trees.includes("'"+id+"'"),id);
});
test('the bake of the far runaway horses never holds the picture',()=>{assert.match(game,/isCovered:\(\)=>!!document\.getElementById\('load'\)&&!hollowpeakStartupReady/);});

const clock=()=>{const programs=[];let t=1000;const renderer={info:{programs},shadowMap:{autoUpdate:true,needsUpdate:true},upcoming:{only:false}};return {programs,renderer,quiet:createQuietStart({renderer,now:()=>t}),go:ms=>t+=ms};};
test('hidden game steps: four a second while the ranch is built, all of them afterwards, none left out in the ride',()=>{
 const c=clock();assert.equal(c.quiet.resting(true,false),false);c.quiet.stepped(true);assert.equal(c.quiet.resting(true,false),true);assert.equal(c.quiet.resting(false,false),false);assert.equal(c.quiet.resting(true,true),false);
 c.go(QUIET_START.stepEvery);assert.equal(c.quiet.resting(true,false),false);assert.ok(QUIET_START.stepEvery<=250,'the clocks of the game allow a quarter of a second per step');
});
test('hidden frames only start programs until the driver has finished them, but do not wait for ever',()=>{
 const c=clock(),p={isReady:()=>p.done,done:false};assert.equal(c.quiet.blind(false,true,99),false,'never in the ride');
 assert.equal(c.quiet.blind(true,false,0),true,'nobody sees a frame of a ranch that is not complete');c.programs.push(p);assert.equal(c.quiet.blind(true,true,0),true);c.go(QUIET_START.patience-1);assert.equal(c.quiet.blind(true,true,0),true);c.go(2);assert.equal(c.quiet.blind(true,true,0),false,'the picture goes also when a driver never answers');
 const d=clock();d.quiet.blind(true,false,0);assert.equal(d.quiet.blind(true,true,3),true,'things that were not asked for yet');d.programs.push({isReady:()=>true});assert.equal(d.quiet.blind(true,true,0),false);
});
test('the picture goes after the second real frame, never after a blind one',()=>{
 const c=clock();c.quiet.nextDraw(true);assert.equal(c.quiet.drawnEnough(true),false);assert.equal(c.quiet.nextDraw(false),1000,'the next real frame comes at once');assert.equal(c.quiet.drawnEnough(false),false);c.quiet.nextDraw(false);assert.equal(c.quiet.drawnEnough(false),true);
 const blind=c.quiet.blind(true,false,0);assert.equal(c.quiet.nextDraw(blind)-1000,QUIET_START.idleEvery);c.quiet.blind(true,false,2);assert.equal(c.quiet.nextDraw(true)-1000,QUIET_START.blindEvery);
});
test('a blind frame draws nothing of the ranch and leaves shadows and renderer as they were, also when drawing fails',()=>{
 const c=clock(),now=()=>[c.renderer.shadowMap.autoUpdate,c.renderer.shadowMap.needsUpdate,c.renderer.upcoming.only],before=now();c.quiet.drawBlind(()=>assert.deepEqual(now(),[false,false,true]));assert.deepEqual(now(),before);
 assert.throws(()=>c.quiet.drawBlind(()=>{throw Error('x');}));assert.deepEqual(now(),before);
 const three=read('assets/vendor/three/build/three.module.js');assert.match(three,/_lightsOnly = _this\.upcoming !== null && _this\.upcoming\.scene === scene && _this\.upcoming\.only === true;/);assert.match(three,/pushLight\( object \);[\s\S]{0,160}\} else if \( _lightsOnly === true \) \{/);
 assert.match(three,/if \( _this\.upcoming !== null && _this\.upcoming\.only === true && _this\.upcoming\.scene !== scene \) \{[\s\S]{0,420}startProgram\( item\.material/);
});
test('shared batches: one whole walk per hidden step, within its time',()=>{
 const c=clock(),b={state:{cycle:0,building:0},calls:0,update(o){assert.equal(o.covered,true);this.calls++;c.go(10);if(this.calls%3===0)this.state.cycle++;}};c.quiet.walkOnce(b);assert.deepEqual([b.calls,b.state.cycle],[3,1]);
 b.update=()=>{b.calls++;c.go(10);};b.calls=0;c.quiet.walkOnce(b);assert.equal(b.calls,QUIET_START.wholeWalk/10);
});

test('trees, tracks and grazing draw the ground mask once while the picture hides them, and at once in the ride',()=>{
 const text=read('assets/terrain-realism.js'),body=text.slice(text.indexOf('  let maskDue=false;'),text.indexOf('  function redrawMask() {'));
 assert.equal(text.match(/\bredrawMask\(\)/g).length,4,'declared, first drawing, in the ride, when first shown');assert.match(text,/material\.onBeforeRender = \(\) => \{ if\(maskDue\)redrawMask\(\); \};/);
 const run=new Function('globalThis','let drawn=0;'+body+';function redrawMask(){maskDue=false;drawn++;}return {maskChanged,show(){if(maskDue)redrawMask();},drawn:()=>drawn};');
 let up=true;const m=run({document:{getElementById:id=>id==='load'&&up?{id}:null}});for(let i=0;i<7;i++)m.maskChanged();assert.equal(m.drawn(),0);m.show();m.show();assert.equal(m.drawn(),1);up=false;m.maskChanged();assert.equal(m.drawn(),2);
 const none=run({});none.maskChanged();assert.equal(none.drawn(),1);
});
test('the grass around the rider is planted once for the whole start, and at every step in the ride',()=>{
 // Chalk, ferry, pasture and fields each have the grass planted again as they arrive; four of five plantings were never seen.
 const line=game.split('\n').filter(l=>/^\s*tick:\(t,px,pz\)=>\{/.test(l));assert.equal(line.length,1);
 const run=new Function('let hollowpeakStartupReady=false,grassStarted=0,grassSpent=0;const calls=[],meadowDistance={tick:()=>calls.push("middle")},nearU={uTime:{},uPlayer:{value:{set(){}}}},wildflowers={tick:(t,x,z)=>calls.push("flowers "+x+" "+z)},camera={position:{x:1,z:2}},update=(x,z)=>calls.push("near "+x+" "+z);const cover={'+line[0]+'};return {cover,calls,finished(){hollowpeakStartupReady=true;}};')();
 for(let i=0;i<4;i++)run.cover.tick(0,5,6);assert.deepEqual(run.calls,[],'nothing while the ranch is built');run.finished();run.cover.tick(1,5,6);assert.deepEqual(run.calls,['middle','near 5 6','flowers 5 6']);run.cover.tick(2,7,6);assert.equal(run.calls.length,6);
 // Leaving a planting out is only right because each of them first says that the old one is no longer good.
 for(const f of ['assets/chalk-cover-refresh.mjs','assets/ferry-bank-approach.mjs','assets/pastoral-cover-refresh.mjs']){const s=read(f);assert.equal((s.match(/\?\.tick\?\.\(0,p(?:layer)?\.x,p(?:layer)?\.z\)/g)||[]).length,1,f);assert.match(s,/(cover|W\.nearGroundCover)\?\.invalidate\?\.\(\);\1\?\.tick\?\.\(0/,f);}
});
