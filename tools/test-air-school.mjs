/* The rules of the flying school in plain numbers. node --test tools/test-air-school.mjs */
import test from 'node:test';import assert from 'node:assert/strict';
import {AIR,GRADES,createAir,stepAir,liftAt,crossRing,createRun,score,flightFeathers,sanitizeAirSave,recordFlight,leashTurn,settleAt,airSpeed,feathersOf} from '../assets/air-school-rules.mjs';
const flyFor=(s,q,e={ground:0},dt=1/60,a=createAir(20,0))=>{for(let t=0;t<s-1e-9;t+=dt)stepAir(a,{kind:'fly',...q},{ground:0,...e},dt);return a;};
test('open wings sink slowly, a dive is faster, beats never lift more than 4.5 m/s',()=>{
 const glide=flyFor(3,{});assert.ok(glide.vy<-1&&glide.vy>-1.2,glide.vy);
 const dive=flyFor(3,{dive:true});assert.ok(dive.vy<-2.8&&dive.vy>=-AIR.DIVE);
 const a=createAir(10,0);let top=0;for(let i=0;i<300;i++){stepAir(a,{beat:true,kind:'fly'},{ground:0},1/60);top=Math.max(top,a.vy);}assert.ok(top<=AIR.CLIMB+1e-9&&top>3.4,top);});
test('a glider only rises on warm wind',()=>{const a=flyFor(2,{beat:true,kind:'glide'});assert.ok(a.vy<0);const b=flyFor(4,{kind:'glide'},{lift:5});assert.ok(b.vy>3&&b.vy<=6);});
test('warm wind is strong in the middle, gone at the rim, and never more than 6 m/s',()=>{
 const l=[{x:0,z:0,r:8,h:40,power:9,y:0}];assert.equal(liftAt(l,0,0,20),6);assert.equal(liftAt(l,8,0,20),0);assert.ok(liftAt(l,4,0,20)<6.8);assert.equal(liftAt(l,0,0,45),0);const five=[{...l[0],power:5}];assert.ok(Math.abs(liftAt(five,4,0,20)-3.75)<1e-9);});
test('slow pictures fly the same line',()=>{const h=dt=>{const a=createAir(5,0);for(let t=0;t<4-1e-9;t+=dt)stepAir(a,{beat:true,kind:'fly'},{ground:0},dt);return a.y;};const w=h(1/60);for(const dt of[1/30,1/20,1/8])assert.ok(Math.abs(h(dt)-w)<.3,h(dt)+' '+w);});
test('she never leaves the height the game allows, and never goes under the ground',()=>{assert.ok(flyFor(40,{beat:true}).y<=AIR.CEIL+.5);assert.equal(flyFor(60,{dive:true}).y,0);});
test('a hillside ahead lifts her by itself',()=>{const a=createAir(6,0);let y=0;for(let i=0;i<240;i++){const g=Math.min(14,i/60*4);stepAir(a,{kind:'fly'},{ground:g,ahead:Math.min(14,g+4)},1/60);y=a.y-g;assert.ok(y>=0);}assert.ok(y>.4,y);});
test('through a ring, past a ring, and a slow picture misses nothing',()=>{
 const r={x:0,y:10,z:0,r:3,yaw:0};assert.equal(crossRing(r,{x:1,y:10,z:-2},{x:1,y:10,z:3}).hit,true);assert.equal(crossRing(r,{x:6,y:10,z:-2},{x:6,y:10,z:3}).hit,false);assert.equal(crossRing(r,{x:0,y:10,z:1},{x:0,y:10,z:3}),null);
 assert.equal(crossRing(r,{x:0,y:10,z:3},{x:0,y:10,z:-3}).hit,true,'from the other side counts too');});
test('a missed ring never blocks and can still be caught later',()=>{
 const R=createRun({rings:[0,1,2].map(i=>({x:0,y:10,z:i*20,r:3,yaw:0}))});R.move({x:9,y:10,z:-1},{x:9,y:10,z:1});assert.equal(R.next().i,1);assert.equal(R.rings[0].past,true);
 R.move({x:0,y:10,z:19},{x:0,y:10,z:21});assert.equal(R.hits,1);assert.equal(R.next().i,2);R.move({x:0,y:10,z:1},{x:0,y:10,z:-1});assert.equal(R.hits,2);R.move({x:0,y:10,z:39},{x:0,y:10,z:41});assert.equal(R.next(),null);});
test('landing: one feather is always yours',()=>{
 assert.deepEqual([score({sink:9,off:50,r:8}).feathers,score({sink:1,off:50,r:8}).feathers,score({sink:1,off:3,r:8}).feathers,score({sink:3,off:3,r:8}).feathers,score({}).feathers],[1,2,3,2,3]);
 for(const l of[{},{sink:NaN,off:'x'},{sink:-4}])assert.ok(score(l).line.length>4);
 const good=score({sink:1,off:2,r:8});assert.equal(flightFeathers({rings:5,of:5,landing:good}),3);assert.equal(flightFeathers({rings:4,of:5,landing:good}),2);assert.equal(flightFeathers({rings:0,of:5,landing:score({sink:5,off:70,r:8})}),1);});
test('a whole beginner landing by gliding is soft',()=>{const a=createAir(9,0);a.time=5;for(let i=0;i<60*40&&a.y>.3;i++)stepAir(a,{kind:'fly'},{ground:0},1/60);assert.ok(-a.vy<AIR.SOFT);const b=createAir(9,0);b.time=5;for(let i=0;i<2400&&b.y>.3;i++)stepAir(b,{down:true,kind:'fly'},{ground:0},1/60);assert.ok(-b.vy<AIR.SOFT,'the Land button is always soft');});
test('the save: feathers never go down, each pays once, damaged saves are mended, unknown things stay',()=>{
 const s={};let r=recordFlight(s,{id:'meadow',grade:'easy',feathers:2,rings:5,of:5,soft:true});assert.equal(r.fresh,2);assert.equal(r.pay.c,80);assert.equal(r.ribbon,false);
 r=recordFlight(s,{id:'meadow',grade:'easy',feathers:1,rings:2,of:5});assert.equal(r.pay,null);assert.equal(feathersOf(s,'meadow','easy'),2);assert.equal(s.airSchool.best.meadow.rings,5);
 r=recordFlight(s,{id:'meadow',grade:'easy',feathers:3,rings:5,of:5,soft:true});assert.equal(r.fresh,1);assert.equal(r.ribbon,true);r=recordFlight(s,{id:'meadow',grade:'easy',feathers:3,rings:5,of:5,soft:true});assert.equal(r.pay,null);assert.equal(r.ribbon,false);
 assert.deepEqual(JSON.parse(JSON.stringify(s)),s);for(const bad of[null,7,'x',[],{best:3,taught:'a'},{best:{meadow:5,mill:{feathers:99,grades:{easy:-3,hard:7}}}}]){const c=sanitizeAirSave(bad);assert.equal(c.v,1);assert.equal(typeof c.best,'object');for(const b of Object.values(c.best))assert.ok(b.feathers<=3);}
 assert.equal(sanitizeAirSave({later:5}).later,5);for(const g of GRADES)assert.equal('g' in g.pay,false,'no gems');});
test('the leash turns her home, softly and only outside',()=>{const l={x:0,z:0,r:20};assert.equal(leashTurn(l,5,5,0),0);const t=leashTurn(l,0,30,0);assert.ok(Math.abs(t)>0&&Math.abs(t)<=1);assert.ok(Math.abs(leashTurn(l,0,30,Math.PI))<1e-6,'already on the way home');assert.equal(settleAt({x:0,z:0,r:8},0,0,false),0);assert.equal(settleAt({x:0,z:0,r:8},0,0),1);});
test('speeds stay between a slow flare and a dive',()=>{for(const q of[{},{beat:true},{dive:true},{back:true},{down:true},{height:0}])for(const pace of[.5,1,3]){const v=airSpeed({...q,pace});assert.ok(v>=4&&v<=14,v);}});
