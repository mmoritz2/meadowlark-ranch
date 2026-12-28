/* Talks face to face (assets/talk-shot.mjs, assets/features/talk-view.js) and everybody else in the saddle (assets/world-riders.mjs). */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {room,distanceFor,chooseAngle,horseLines,manPoint,gap,gazeOf,stepBack,ANGLES,wrap} from '../assets/talk-shot.mjs';
import {glance,HAND} from '../assets/world-riders.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');

test('the free room is above a card in the middle and beside a card at the side',()=>{
 const low=room({left:300,right:1000,top:560},1280,800),side=room({left:760,right:1220,top:200},1280,800);
 assert.equal(low.side,false);assert.ok(low.y1<560&&low.w>1200);
 assert.equal(side.side,true);assert.ok(side.x1<760&&side.h>760);
});
test('the smaller the room, the further away the lens, and never closer than the picture needs',()=>{
 const big=distanceFor({w:1256,h:540},1280,800,52,.94,.8),small=distanceFor({w:366,h:250},390,844,52,.94,.8);
 assert.ok(small>big);
 const span=2*Math.tan(52*Math.PI/360)*big;assert.ok(span*540/800>=.94-1e-9);
});
test('nobody stands in the picture when there is a way round them',()=>{
 const who={x:0,z:0},me=horseLines(0,3,Math.PI),free=chooseAngle({who,toward:0,reach:2,bodies:me});
 const cam={x:Math.sin(free.angle)*2,z:Math.cos(free.angle)*2};
 for(const b of me)assert.ok(gap(who,cam,b.a,b.b)>b.r,'past the horse of the player');
 const wall=chooseAngle({who,toward:0,reach:2,bodies:me,clear:a=>Math.sin(a)>0?.3:1});assert.ok(wall.off<0,'to the side without the wall');
 const jump=chooseAngle({who,toward:0,reach:2,bodies:me,seen:a=>Math.sin(a)<0?0:1});assert.ok(jump.off>0,'and to the side without the jump');
 const behind=chooseAngle({who,toward:0,reach:2,bodies:[{...manPoint(Math.sin(free.angle),Math.cos(free.angle))}]});assert.notEqual(behind.angle,free.angle);
});
test('a horse is shown three quarters from the front',()=>{const b=chooseAngle({who:{x:0,z:0},toward:.4,reach:5,want:1.12});assert.equal(Math.abs(b.off),1.02);});
test('a horse on top of the speaker steps back until there is room, and only then',()=>{
 for(let k=0;k<40;k++){
  const h=k*.7,x=Math.sin(k*1.3)*1.1,z=Math.cos(k*2.1)*1.1,who={x:0,z:0},s=stepBack(who,horseLines(x,z,h));
  const dx=s?.x||0,dz=s?.z||0;assert.ok(Math.hypot(dx,dz)<3.2);
  for(const b of horseLines(x+dx,z+dz,h))assert.ok(gap(who,who,b.a,b.b)>=b.r+.36,'round '+k);
 }
 assert.equal(stepBack({x:0,z:0},horseLines(0,4,0)),null);
});
test('they look at you and a little toward the viewer, and quite to the viewer when the lens comes from far round',()=>{
 for(const off of ANGLES){const g=gazeOf(off),away=Math.abs(off-g);assert.ok(Math.sign(g)===Math.sign(off));assert.ok(away<.7||Math.abs(off)<1.1,'at '+off);assert.ok(Math.abs(g)<=Math.abs(off));}
 assert.ok(Math.abs(wrap(7)-(7-2*Math.PI))<1e-12);
});
test('riders turn their head to who comes by, not to who is behind them or far away',()=>{
 assert.ok(glance(3,3,0)>.5);assert.ok(glance(-3,3,0)<-.5);assert.equal(glance(0,-3,0),0);assert.equal(glance(30,30,0),0);assert.ok(Math.abs(glance(4,-.5,0))<=1.15);
 assert.ok(HAND.x>0&&HAND.z>0);
});
test('left is left: into the curve goes the head, the lean and the hand',()=>{
 const s=read('ranch3d.html');
 assert.match(s,/B\.neck\.rotation\.set\(-0\.105-lean\*0\.40,look\*0\.35,side\*0\.30\)/);
 assert.match(s,/B\.hips\.rotation\.set\(lean\*0\.50,0,-side\*0\.45\)/);
 assert.match(s,/_rdB\.x\+=R\._turn\*0\.024/);
});
test('everybody who rides past sits in the irons',()=>{
 const s=read('ranch3d.html');assert.equal((s.match(/WORLD_RIDERS\.pose\(/g)||[]).length,3);
 assert.match(s,/riderLegs\(R,F,U,Rt,reachPass\+1,st,onHorse\)/);
});
test('the talk owns the camera only while somebody speaks, and hides nobody who speaks',()=>{
 assert.match(read('assets/features/course-guide.js'),/G\.talkView\?\.on&&G\.dialogue\.speaker===q/);
 const i=read('assets/features/index.js');assert.match(i,/dialogueFocus,talkView,screenInput/);
 assert.ok(!/^import/m.test(read('assets/features/dialogue-focus.js')),'dialogue-focus.js is read as text by two old checks');
});
test('a friend in the plain first tack is not shown bareback',()=>{
 const s=read('ranch3d.html');assert.match(s,/\{\.\.\.STARTER_TACK,\.\.\.\(m\.tc/);
 for(const id of ['ranch_basic_saddle','ranch_basic_pad','ranch_basic_bridle'])assert.ok(s.includes("'"+id+"'")&&read('assets/basic-riding-tack.mjs').includes("'ranch_basic_'+slot"),id);
 assert.match(read('assets/features/boutique.js'),/if\(STARTER\.has\(id\)\)return STARTER\.get\(id\)/);
});
test('hearts and sparkles are painted, because an emoji on a canvas becomes a disc for real players',()=>{
 const s=read('assets/features/bond-personality-emotes.js');assert.match(s,/paint\(heartArt\)/);assert.match(s,/paint\(glintArt\)/);assert.ok(!/fillText/.test(s));
});
