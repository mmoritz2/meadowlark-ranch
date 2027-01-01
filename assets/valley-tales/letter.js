/* The letter June never sent: Auntie June, Old Rook, thirty years, and two buckets on the jetty of Loon Lake. */
import * as Art from './props.js?v=valley-tales-1';
import {LETTER as SAY} from './words.mjs?v=valley-tales-3';
const HERS=[9,-9],SEAT={rook:[2.55,-.36],june:[2.55,.40]},PATH=[[10.4,-6.2],[11.6,3.2],[12.4,11.5],[14.1,17.2]];
/* The evening is their hour: from seven until it is quite dark. */
const EVENING=d=>d>.70&&d<.90;
export async function createLetter(G,S,store){
 const {T,W,P}=S,scene=G.scene,group=new T.Group();group.name='Valley tale | the jetty';group.userData.collisionIgnore=true;
 if(!S.deck)throw Error('There is no jetty');
 const tin=Art.tinMaterial(T),h=S.deck.h,level=W.loonLake?.level??-.1,sit=id=>{const s=S.jetty(...SEAT[id]);return s;};
 const pails=Object.keys(SEAT).map(id=>{const s=sit(id),m=Art.pail(T,tin);m.position.set(s.x,s.y,s.z);m.rotation.y=h+(id==='june'?.7:-.4);group.add(m);return m;});
 const seat=sit('rook'),rod=Art.rod(T,tin),R=new T.Group(),by=S.jetty(3.02,-.64);R.position.set(by.x,S.deck.y+.012-Art.ROD.butt[1],by.z);R.rotation.y=h;const iron=Art.rodRest(T,Art.tinMaterial(T));iron.position.set(0,Art.ROD.butt[1]-.012,Art.ROD.rest[2]);R.add(iron);R.add(rod);
 // from the tip down to the water, a little farther out
 const tip=Art.ROD.tip,drop=[tip[0]+.1,level-R.position.y,tip[2]+1.15],line=Art.floatAndLine(T,tin,tip,drop);R.add(line);group.add(R);
 const boat=Art.paperBoat(T,tin);boat.scale.setScalar(1.5);group.add(boat);
 /* A scene lifts its curtain when everything in it can be drawn. */
 let whole=false;Promise.resolve(G.programWarmup?.soon?.(group,6000,{files:true})).catch(()=>{}).then(()=>{whole=true;});const allHere=()=>S.until(()=>whole||S.run?.fast,6);scene.add(group);
 const step=()=>store.step('letter'),june=()=>S.person('june'),rook=()=>S.person('rook');
 const foot=id=>{const [o,s]=SEAT[id];return S.jetty(o+.0,s);};
 function sitDown(id,now=true){const p=S.person(id),s=foot(id);p.put(s.x,s.z,h);p.seat(true,now);return p;}
 let place='',lineT=0,fast=0,lost=0,said=0,walking=null,where=0,float=0;

 /* ---- who is where between the scenes ---- */
 const away=(x,z)=>Math.hypot(P.pos.x-x,P.pos.z-z)>42;
 function places(force=false){
  if(S.busy||walking)return;const s=step(),j=june(),r=rook();if(!j||!r)return;
  const want=s==='rook'||s==='tell'||s==='walk'?'rook':s==='done'&&EVENING(S.sky.now)?'both':'';if(want===place)return;
  // nobody jumps from one spot to another while somebody is looking
  if(!force&&!(away(18,17)&&away(...HERS)))return;
  place=want;offer(s==='rook'&&want!==''&&!store.apart);if(want){sitDown('rook');}else r.release();if(want==='both')sitDown('june');else j.release();
 }
 /* The jetty is for feet, so you speak to him from the shore. */
 const shore=S.jetty(-.4),hail={kind:'tale-rook',first:true,x:shore.x,z:shore.z,reach:4.4,label:()=>S.busy?'':SAY.hail,use:()=>{if(!S.busy)S.play('letter:rook',atJetty,{film:false});}};
 function offer(on){const i=W.things.indexOf(hail);if(on&&i<0)W.things.push(hail);else if(!on&&i>=0)W.things.splice(i,1);}
 function show(){const s=step();offer(s==='rook'&&place!==''&&!store.apart);group.visible=s!=='';R.visible=place!==''||S.busy;boat.visible=s==='done';places();}

 /* ---- the talks ---- */
 async function atJetty(S){
  await S.talk('rook',SAY.bucket,[SAY.cross]);await S.talk('rook',SAY.tinker,[SAY.whyNever]);await S.talk('rook',SAY.shame,[SAY.two]);await S.talk('rook',SAY.seat,[SAY.bye]);S.endTalk();store.advance('letter','rook');
 }
 async function toJune(S){
  const a=await S.talk('june',SAY.back,[SAY.notCross,SAY.kept]);
  if(!a)await S.talk('june',SAY.plaited,[SAY.kept]);await S.talk('june',SAY.aBucket,['\u2026']);await S.talk('june',SAY.come,[SAY.yes]);S.endTalk();if(store.advance('letter','tell'))startWalk();
 }
 /* ---- she walks beside the horse ---- */
 function startWalk(){const j=june();if(!j||walking)return;j.hold();j.e.quiet=true;walking={i:0,told:0,len:0,all:0};let a=[j.x,j.z];for(const q of PATH){walking.all+=Math.hypot(q[0]-a[0],q[1]-a[1]);a=q;}where=0;fast=lost=0;said=S.clock+1.2;}
 const LINES=SAY.way;
 function tickWalk(dt){
  const j=june(),w=walking;if(!j||S.busy)return;const d=Math.hypot(P.pos.x-j.x,P.pos.z-j.z),v=Math.abs(P.speed||0),q=PATH[w.i];
  if(!q){walking=null;j.e.quiet=false;S.play('letter:jetty',jettyScene);return;}
  if(d>9){j.stop();if(d<40&&d>13&&S.clock>lost){lost=S.clock+14;store.note('june',SAY.lost[0]);}w.go=null;j.face(P.pos.x,P.pos.z);return;}
  if(v>2.9&&d<9){if(!w.stood){w.stood=true;j.stop();w.go=null;j.face(P.pos.x,P.pos.z);if(S.clock>fast){store.note('june',SAY.fast[w.fasts=((w.fasts??-1)+1)%SAY.fast.length]);fast=S.clock+4;said=S.clock+4;}}return;}
  if(w.stood){w.wait=(w.wait||0)+dt;if(w.wait<1.2)return;w.stood=false;w.wait=0;}
  // she waits when you stand still behind her, and goes on when you do
  if(d>5.5){j.stop();w.go=null;j.face(P.pos.x,P.pos.z);return;}
  if(!w.go||w.go!==j.goal){j.walk([q],{speed:1.32}).catch(()=>{});w.go=j.goal;}
  const left=Math.hypot(q[0]-j.x,q[1]-j.z);if(left<.4){w.i++;w.go=null;return;}
  let rest=left,a=q;for(let i=w.i+1;i<PATH.length;i++){rest+=Math.hypot(PATH[i][0]-a[0],PATH[i][1]-a[1]);a=PATH[i];}where=1-rest/w.all;
  if(w.told<LINES.length&&where>[.02,.24,.42,.60,.82][w.told]&&S.clock>said){store.note('june',LINES[w.told++]);said=S.clock+3.6;}
 }
 async function jettyScene(S){
  const j=june(),r=rook(),J=(o,s=0)=>S.jetty(o,s),at=(o,s,y)=>{const q=J(o,s);return [q.x,y,q.z,S.deck.y];};
  const lake=[J(9,-.6).x,J(9,-.6).z];await S.veil(1,.55);await allHere();S.sky.hold(.785,.05);r.see(lake);j.see('rook');sitDown('rook');place='both';R.visible=true;boat.visible=false;const a=J(-1.5,.35),b=J(.7,.38);j.seat(false,true);j.put(a.x,a.z,h);const side=J(-3.6,-1.5);S.stand(side.x,side.z,h+.35);
  // from behind her, along the boards, with the lake in front of them
  S.cut(at(-3.1,1.5,1.95),at(3.2,.1,.75),{fov:42,to:at(-2.4,1.3,1.8),sec:8});await S.wait(.3);await S.veil(0,.7);await S.wait(.7);const come=j.walk([[b.x,b.z]],{speed:.85});await come;await S.wait(.5);
  S.cut(at(5.2,-1.0,1.02),at(1.9,.1,1.10),{fov:36,to:at(4.9,-.9,1.02),sec:10});await S.wait(.8);await S.say(...SAY.meet[0]);
  S.cut(at(2.9,1.7,1.45),at(.75,.36,1.50),{fov:30,to:at(2.75,1.6,1.45),sec:9});await S.wait(.4);await S.say(...SAY.meet[1]);
  S.cut(at(4.55,.30,1.02),at(2.6,-.30,1.03),{fov:32,to:at(4.4,.24,1.02),sec:9});await S.say(...SAY.meet[2]);
  S.cut(at(5.2,-1.0,1.02),at(2.1,.1,1.00),{fov:36,to:at(4.8,-.85,1.0),sec:12});
  const s=foot('june');await j.walk([[s.x,s.z]],{speed:.8,turn:h});j.g.rotation.y=h;j.seat(true);await S.wait(.9);r.see('june');await S.wait(1.6);j.see([J(5.4,1.5).x,J(5.4,1.5).z]);r.see(lake);
  // the letter goes out on the water after all
  S.cut(at(3.7,2.35,.22),at(5.0,1.42,-.42),{fov:38,to:at(4.0,2.7,.24),toLook:at(6.2,1.9,-.40),sec:11});boat.visible=true;float=0;sail=true;await S.wait(3.2);
  await S.say(...SAY.boat[0]);r.see('june');S.cut(at(5.1,.3,1.0),at(2.4,.02,1.05),{fov:34,to:at(4.8,.22,1.0),sec:10});await S.wait(.5);j.see('rook');await S.say(...SAY.boat[1]);await S.wait(.6);r.see(lake);j.see(lake);
  // two backs, the lake, and the last light
  S.cut(at(-1.9,.3,1.55),at(5.5,.0,.75),{fov:36,to:at(-2.9,.35,1.75),sec:14});S.sky.hold(.815,9);await S.wait(1.6);await S.say(...SAY.end);await S.wait(1.6);
  const won=store.finish('letter','walk');await S.veil(1,1);show();S.film(false);place='both';
  await store.page('letter',won);await S.veil(0,.8);
 }
 let sail=false;const B0=S.jetty(4.7,1.3),B1=S.jetty(7.4,2.6);
 function tick(dt){
  const s=step();lineT-=dt;if(lineT<=0){lineT=.5;places();if(!S.busy)R.visible=place!=='';}
  if(sail&&float<1)float=Math.min(1,float+dt/16);if(s==='done'&&!sail){sail=true;float=1;}
  if(boat.visible){const q=1-(1-float)**2,t=S.clock;boat.position.set(S.mix(B0.x,B1.x,q)+Math.sin(t*.21)*.10,level+.012+Math.sin(t*1.25)*.012,S.mix(B0.z,B1.z,q)+Math.cos(t*.17)*.10);boat.rotation.set(Math.sin(t*1.1)*.05,h+.6+Math.sin(t*.13)*.5+q*.8,Math.sin(t*.9+1)*.06);}
  line.rotation.z=Math.sin(S.clock*.7)*.006;
  if(s==='walk'&&!walking&&!S.busy){const j=june();if(j&&Math.hypot(P.pos.x-j.x,P.pos.z-j.z)<5)startWalk();}
  if(walking)tickWalk(dt);
 }
 show();places(true);
 return {id:'letter',group,show,tick,atJetty,toJune,jettyScene,startWalk,
  target(s){const r=rook(),j=june();if(s==='rook')return r&&{x:r.x,z:r.z};if(s==='tell')return j&&{x:j.x,z:j.z};if(s==='walk'){const j2=june(),d=j2?Math.hypot(P.pos.x-j2.x,P.pos.z-j2.z):0,e=S.jetty(0);return j2&&d>9?{x:j2.x,z:j2.z}:{x:e.x,z:e.z};}return null;},
  talk(id,s){if(id==='rook'&&s==='rook'){S.play('letter:rook',atJetty,{film:false});return true;}if(id==='june'&&s==='tell'){S.play('letter:june',toJune,{film:false});return true;}if(id==='june'&&s==='walk')return true;return false;},
  get state(){return {place,walking:walking&&{i:walking.i,told:walking.told,where:+where.toFixed(2),stood:!!walking.stood},boat:boat.visible,float};},
  dispose(){group.removeFromParent();}};
}
export async function ask(S){
 await S.talk('june',SAY.ask,[SAY.who]);await S.talk('june',SAY.rook,[SAY.whyNot]);await S.talk('june',SAY.drop,[SAY.take]);await S.talk('june',SAY.no,[SAY.will]);return true;
}
export const after=async()=>{};
