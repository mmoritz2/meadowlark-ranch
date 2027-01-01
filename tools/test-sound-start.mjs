/* The sound is started beside the game: a computer whose sound system is stuck holds nobody up. */
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {createSoundStart,soundDevices} from '../assets/sound-start.mjs';
const page=fs.readFileSync(new URL('../ranch3d.html',import.meta.url),'utf8');
test('nothing is made before the sound system has answered, and then once',async()=>{
 let made=0,answer,t=0;const sound=createSoundStart({make:()=>({n:++made}),devices:()=>new Promise(r=>answer=r),now:()=>t});
 const first=sound.start();await null;await null;t=9000;
 assert.equal(sound.get(),null);assert.equal(sound.ctx,null);assert.equal(made,0);assert.ok(sound.late(8000));assert.ok(!sound.late(9500));
 t=20000;answer([]);assert.deepEqual(await first,{n:1});
 assert.equal(sound.get().n,1);assert.equal(sound.ctx.n,1);assert.equal(sound.start(),first);assert.equal(made,1);assert.equal(sound.state.tookMs,20000);assert.ok(!sound.late(0));
});
test('a refusal of the list is an answer as well',async()=>{
 const sound=createSoundStart({make:()=>'sound',devices:()=>{throw Error('no');}});assert.equal(await sound.start(),'sound');
 const other=createSoundStart({make:()=>'sound',devices:()=>Promise.reject(Error('no'))});assert.equal(await other.start(),'sound');
});
test('the first one who wants to play something asks, if nobody has yet',async()=>{
 const sound=createSoundStart({make:()=>'sound',devices:async()=>[]});assert.equal(sound.get(),null);await new Promise(r=>setTimeout(r,0));assert.equal(sound.get(),'sound');
});
test('without a list of devices the sound is made at once, and tried again after a mishap',()=>{
 let n=0;const sound=createSoundStart({make(){if(!n++)throw Error('not yet');return 'sound';}});
 sound.start();assert.equal(sound.ctx,null);assert.match(sound.state.error,/not yet/);assert.equal(sound.get(),'sound');assert.equal(sound.state.error,null);
});
test('phones and tablets start their sound the old way',()=>{
 const media={enumerateDevices:()=>Promise.resolve(['a'])};
 assert.equal(soundDevices({maxTouchPoints:5,mediaDevices:media},()=>({matches:false})),null);
 assert.equal(typeof soundDevices({maxTouchPoints:5,mediaDevices:media},()=>({matches:true})),'function','a laptop with a touch screen is a computer');
 assert.equal(typeof soundDevices({maxTouchPoints:0,mediaDevices:media},()=>({matches:true})),'function');
 assert.equal(soundDevices({maxTouchPoints:0},()=>({matches:true})),null);
});
test('nobody in the page starts the sound in any other way',()=>{
 assert.equal(page.split('new (window.AudioContext||window.webkitAudioContext)()').length-1,1);
 assert.match(page,/const SOUND=createSoundStart\(\{make:/);assert.match(page,/G\.audio=\{start:SOUND,ctx:\(\)=>SOUND\.ctx,/);
});
