// A horse is over the rails when they are under him, whenever the rider asked for the jump (assets/jump-reach.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import {secondsToRails,jumpRate,jumpRateAt} from '../assets/jump-reach.mjs';
import {sampleNativeJumpLift} from '../assets/native-horse-motion.js';

// off the ground at .24 s, down at .86 s, a thrown body in between: the Akhal-Teke's jump
const RECORD={durationS:1.1,flightStartS:.24,flightEndS:.86,actorLiftM:Array.from({length:32},(_,i)=>{const u=i/31;return [.24+.62*u,4*u*(1-u)];})};
const TOP=.55;
/** height, as a share of the highest, when he crosses a fence `ask` seconds after he was asked; and when he is down */
function ride(ask,fps=60){const rate=jumpRate(RECORD,ask);let place=0,age=0,over=null,down=null;while(age<3&&down===null){const step=1/fps*jumpRateAt(RECORD,place,rate);if(over===null&&age+1/fps>=ask){const t=place+step*(ask-age)*fps;over=sampleNativeJumpLift(RECORD,t);}place+=step;age+=1/fps;if(place>=RECORD.flightEndS)down=age;}return {over,down};}

test('every well-timed jump is high over the middle of the fence',()=>{
 for(let ask=.58;ask<=.96;ask+=.02)assert(ride(ask).over>.95,`perfect at ${ask.toFixed(2)} s: ${ride(ask).over}`);
 for(let ask=.42;ask<=1.12;ask+=.02)assert(ride(ask).over>.55,`good at ${ask.toFixed(2)} s: ${ride(ask).over}`);
 assert(ride(.96,30).over>.9,'at thirty pictures a second too');
});
test('he is down in time for the second part of a double',()=>{for(let ask=.42;ask<=1.12;ask+=.02)assert(ride(ask).down<1.35,`${ask}: ${ride(ask).down}`);});
test('without a fence the jump is the stored one',()=>{
 for(const none of [null,undefined,0,NaN])assert.equal(jumpRate(RECORD,none),1);
 assert.equal(jumpRate(null,.8),1);assert.equal(jumpRate({},.8),1);
 for(const t of [0,.3,.7,1])assert.equal(jumpRateAt(RECORD,t,1),1);
 assert.equal(jumpRateAt(RECORD,.9,.6),1,'he lands and rides on at his own speed');
 assert.equal(jumpRate(RECORD,TOP),1);
});
test('only the fence he rides at counts',()=>{
 const at=(x,z,heading,speed=7,more={})=>({pos:{x,z},heading,speed,...more}),fence={x:0,z:0,rotY:0,kind:'fence'},near=(a,b)=>assert(Math.abs(a-b)<1e-9,`${a} ${b}`);
 near(secondsToRails([fence],at(0,-5,0)),5/7);
 near(secondsToRails([fence],at(0,5,Math.PI)),5/7);                       // the practice fences may be taken from behind
 near(secondsToRails([{x:3,z:4,rotY:Math.PI/2}],at(-1,4,Math.PI/2)),4/7);
 near(secondsToRails([fence],at(-1,-5,Math.atan2(1,5))),Math.hypot(1,5)/7); // at a slant
 assert.equal(secondsToRails([fence],at(0,.5,0)),null,'already behind him');
 assert.equal(secondsToRails([fence],at(3,-5,0)),null,'beside the wing');
 assert.equal(secondsToRails([fence],at(0,-12,0)),null,'still far');
 assert.equal(secondsToRails([{...fence,kind:'gate'}],at(0,-5,0)),null,'gateways are ridden through');
 assert.equal(secondsToRails([fence],at(0,-5,0,0)),null);
 assert.equal(secondsToRails([fence],at(0,-5,0,7,{flying:true})),null);
 assert.equal(secondsToRails([],at(0,-5,0)),null);assert.equal(secondsToRails(undefined,at(0,-5,0)),null);
 near(secondsToRails([{x:0,z:9,rotY:0},fence],at(0,-1.4,0)),.2);
});
test('the arrow over the fence is gone before the rider jumps through its place',async()=>{
 const {arrowSize}=await import('../assets/way-arrow.mjs');
 assert.equal(arrowSize(20),1);assert.equal(arrowSize(9),1);assert.equal(arrowSize(4.5),0);assert.equal(arrowSize(0),0);
 for(let d=4.5;d<9;d+=.25)assert(arrowSize(d+.25)>=arrowSize(d));
});
