/* Chapters one to eight. Each step is told as a small script: what is seen, what is said, what the hands do, and what
 * she does. Nothing here can go wrong for good: whoever is too fast waits a breath, whoever cannot do it is helped. */
import {PLACES as P,STALL,inStall,onLine,along} from './foal-tale-places.mjs?v=foal-tale-1';
import {WORDS as W,NAMES} from './foal-tale-words.mjs?v=foal-tale-1';
import {view,from,headOf,pair,meAt,herAt,shoulder,face,run} from './foal-tale-shots.mjs?v=foal-tale-1';
import {SCARVES} from './foal-tale-rules.mjs?v=foal-tale-1';
const TURN=STALL.turn,LIGHT={dusk:.79,dawn:.165,morning:.205,day:.40,gold:.735,night:.93};
const at=(C,p,up=0)=>({x:p.x,y:C.ground(p.x,p.z)+up,z:p.z}),toward=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
/* She is put in her place and shown, whole and ready. */
async function bring(C,step,p,{act=null,scarf=C.tale.scarf}={}){const f=C.foal;if(f.step!==step){f.show(false);await C.ready(f,step);}f.setScarf(scarf);C.put(f,p.x,p.z,p.heading??0);f.show(true);if(!f.ready)await C.ready(f);f.cancel();if(act)f.act(act);return f;}
/** The herd comes over: out of the sun, across the lake, away over the pasture. */
export function herdOver(C,{high=62,seconds=30,dip=null,dipAfter=9}={}){
 const H=C.herd,base=C.ground(33,20);H.show(true);const p=H.pass({from:{x:210,y:base+high+40,z:-34},via:[{x:110,y:base+high+10,z:2},{x:40,y:base+high,z:24},{x:-40,y:base+high+6,z:20}],to:{x:-210,y:base+high+36,z:-50},seconds});p.catch?.(()=>{});
 if(dip)C.wait(dipAfter).then(()=>H.dipLead(dip,9)).catch(()=>{});return p;
}
const lead=(C,o={})=>C.api.life.lead(true,o);
export const SCENES_A={
 // ---------------------------------------------------------------- 1
 reeds:{near:8.5,range:46,at:()=>P.wait,
  async enter(C,step){
   const i=['rook','print','feather','reeds','found','dawn'].indexOf(step);C.sky.hold(LIGHT.dusk,.2);C.person('rook',P.rook.x,P.rook.z,toward(P.rook,P.wait));
   await C.dark(async()=>{const p=i<2?P.wait:i<3?P.bank[0]:{x:32.95,z:26.35};C.me.place(p.x,p.z,i<2?toward(P.wait,P.rook):toward(p,P.reeds));const f=await bring(C,1,P.reeds,{act:'hide'});f.mood({fear:.9,joy:0,tired:.5});C.props.reeds(32.78,25.32,.1);C.props.hoofprint(P.print.x,P.print.z,.6);if(i>=4)C.props.get('reeds').userData.part(.85);
    C.cam.to(i<2?pair(C,meAt(C),()=>at(C,P.rook),{back:3.6,up:1.45,look:1.35,fov:40,side:-1}):shoulder(C,f,{back:1.5,up:1.6}),0);});
  },
  steps:{
   async rook(C){C.sound.grass();await C.wait(.8);await C.tell(W.reeds.shh,W.reeds.wind);},
   async print(C){
    C.say('');await C.walk(29.75,25.0);C.me.face(P.print.x,P.print.z);C.cam.to(view(()=>({x:29.2,y:C.ground(29.2,26.4)+1.25,z:26.45}),()=>at(C,P.print,.15),40),1.6);
    await C.tap('kneel');C.hands.set({kneel:1});C.cam.to(view(()=>({x:P.print.x-.42,y:C.ground(P.print.x,P.print.z)+.55,z:P.print.z+.62}),()=>at(C,P.print,.0),36,.012),1.5);C.say(W.reeds.print);await C.wait(3.2);
   },
   async feather(C){
    // it hangs on a stalk; then it rides on her breath from reed to reed
    const f=C.props.feather('small'),b=P.bank,hang={x:b[0].x+.42,z:b[0].z+.05};f.userData.follow=null;f.position.set(hang.x,C.ground(hang.x,hang.z)+.92,hang.z);f.rotation.set(.5,.7,.3);
    if(C.me.x<29||C.distance({x:b[0].x,z:b[0].z},C.me)>1.6)await C.walk(29.9,25.2);C.me.face(hang.x,hang.z);C.hands.set({});
    C.cam.to(view(()=>from({x:C.me.x,y:C.me.y,z:C.me.z},C.me.heading,-.55,.55,1.55),()=>({x:f.position.x,y:f.position.y,z:f.position.z}),38,.015),1.5);
    await C.tap('pick');C.hands.want('reach');await C.wait(.55);C.props.carry(f,C.hands.palm,C.V(0,.012,0));C.sound.down();C.say(W.reeds.blow);
    for(let i=1;i<b.length;i++){
     C.hands.want('reach');await C.hold('breathe',{s:1.35,back:.4,mode:'breathe',keep:true,each:(p,dt,h)=>{if(h&&Math.floor(C.t*2)!==Math.floor((C.t-dt)*2))C.sound.breathIn();}});C.api.ui.ask(null);await C.until(()=>!C.hands.hold,2.5);C.hands.listen(false);C.sound.breathOut();C.props.breath('me');C.hands.want('reach',0);
     const a={x:f.position.x,y:f.position.y,z:f.position.z},to=b[i],y=C.ground(to.x,to.z)+(i===b.length-1?1.15:.95);C.props.drop(f);
     await C.tween(2.5,(k,t)=>{f.position.set(C.mix(a.x,to.x+.35,k)+Math.sin(t*9)*.06,C.mix(a.y,y,k)+Math.sin(t*Math.PI)*.38+Math.sin(t*13)*.03,C.mix(a.z,to.z-.15,k)+Math.cos(t*7)*.05);f.rotation.set(.4+Math.sin(t*8)*.5,t*5,Math.sin(t*6)*.6);});
     if(i<b.length-1){C.hush();await C.walk(to.x-.1,to.z+.35,{speed:1.1});C.me.face(f.position.x,f.position.z);C.hands.want('reach');await C.wait(.45);C.props.carry(f,C.hands.palm,C.V(0,.012,0));}
    }
   },
   async reeds(C){
    const f=C.foal,r=C.props.get('reeds')||C.props.reeds(32.78,25.32,.1);C.hush();const s={x:32.95,z:26.35};if(C.distance(s,C.me)>.5)await C.walk(s.x,s.z,{speed:1});C.me.face(f.pos.x,f.pos.z);C.hands.set({kneel:.0});
    C.cam.to(view(()=>({x:s.x+.16,y:C.ground(s.x,s.z)+1.32,z:s.z+.35}),()=>({x:32.7,y:C.ground(32.7,24.9)+.62,z:24.7}),44,.012),1.5);
    let shiver=0;C.hands.want('pull');await C.strokes('part',{need:7,mode:'sweep',each:(p,dt)=>{shiver=Math.max(0,shiver-dt);r.userData.part(p*.9,shiver*.5,C.t);if(Math.floor(p*7)>(C.partAt||0)){C.partAt=Math.floor(p*7);C.sound.reeds(.05);}},fast:()=>{shiver=1;C.sound.reeds(.16);f.mood({fear:1});C.say(W.reeds.slow);}});C.partAt=0;C.hands.want('pull',0);
   },
   async found(C){
    const f=C.foal;C.cam.to(view(()=>{const h=headOf(C,f);return {x:h.x+.30,y:h.y+.34,z:h.z+1.15};},()=>headOf(C,f),34,.01),2.4);f.look(C.head(),.6);f.mood({fear:.7});await C.wait(1.4);f.act('peek');C.sound.breathOut();await C.wait(1.6);C.say(W.reeds.hello);await C.wait(3.4);
    // all of her, as small as she can make herself
    C.cam.to(view(()=>({x:f.pos.x+1.15,y:f.pos.y+.92,z:f.pos.z+1.75}),()=>({x:f.pos.x,y:f.pos.y+.32,z:f.pos.z}),38),2.6);await C.wait(4.2);
   },
   async dawn(C){
    const f=C.foal;C.hush();await C.tap('stay');
    await C.dark(async()=>{C.person('rook',P.sunrise.x-.75,P.sunrise.z+.75,1.35);C.me.place(P.sunrise.x,P.sunrise.z,1.45);C.hands.set({sit:1},true);C.put(f,P.reeds.x,P.reeds.z,1.2);f.act('lie');f.mood({fear:.5,tired:.3});C.cam.to(view(()=>({x:29.5,y:C.ground(29.5,25.9)+1.05,z:25.75}),()=>({x:39,y:C.ground(33,25)+1.9,z:24.6}),50),0);});
    await C.morning(LIGHT.dawn,8);
    herdOver(C,{high:50,seconds:34,dip:{x:38,y:C.ground(33,20)+24,z:17},dipAfter:9});
    const M=C.herd,look=()=>M.lead;C.cam.to(view(()=>({x:29.9,y:C.ground(29.9,26.0)+.85,z:26.2}),()=>{const l=look();return {x:C.mix(39,l.x,.55),y:C.mix(C.ground(33,24)+3,l.y,.62),z:C.mix(24.6,l.z,.55)};},56),3.4);
    await C.wait(6.5);C.sound.call({who:'mother',far:1});await C.wait(3.2);C.sound.call({who:'mother',far:1});
    // she looks up; one finger's width; then she folds them again
    f.look(look(),1);C.cam.to(view(()=>({x:f.pos.x-1.55,y:f.pos.y+.62,z:f.pos.z+1.25}),()=>{const h=headOf(C,f);return {x:h.x,y:h.y+.12,z:h.z};},38),2.2);await C.wait(1.6);const p=C.act('callNoSound');f.wings({open:.14});await p;await C.wait(1.4);f.wings({open:0});await C.wait(.6);f.look(null);f.wings(null);f.act('hide');f.mood({fear:.8});await C.wait(1.6);
    C.cam.to(pair(C,meAt(C),()=>at(C,{x:P.sunrise.x-.75,z:P.sunrise.z+.75}),{back:3.1,up:1.0,look:.75,side:1,fov:40}),2.2);await C.wait(1.2);await C.tell(W.reeds.down,W.reeds.leave,W.reeds.never);await C.wait(.6);
   }
  }},
};
/* She has grown in the night, and stands beside the door post. */
function outside(C){const f=C.foal;C.stall(true);C.me.place(P.post.x,P.post.z,P.post.heading);C.put(f,P.stand.x,P.stand.z,P.stand.heading+1.1);f.show(true);f.cancel();f.mood({fear:.05,joy:.4,tired:0});f.look(C.head(),1);const w=inStall(-2.1,3.3);C.person('wren',w.x,w.z,P.post.heading-.9);}
function a0(C,f){const v=C.V();f.anchors.back.getWorldPosition(v);if(!f.ready)v.set(f.pos.x,f.pos.y+.8,f.pos.z);C.props.puff('down',v,{n:26,v:[0,.5,0],spread:.9,r:.25});}
/* The hat flies off, falls in the straw, and waits there to be put on again. */
function tumbleHat(C,hat){const o=hat.clone(true),p=C.V(),q=new C.THREE.Quaternion(),s=C.V();hat.updateWorldMatrix(true,true);hat.matrixWorld.decompose(p,q,s);o.position.copy(p);o.quaternion.copy(q);o.scale.copy(s);o.visible=true;C.G.scene.add(o);hat.visible=false;const x0=p.x,y0=p.y,z0=p.z,to=inStall(-.75,.75),g=C.ground(to.x,to.z)+.16;C.tween(.85,(k,t)=>{o.position.set(C.mix(x0,to.x,t),C.mix(y0,g,t)+1.5*t*(1-t),C.mix(z0,to.z,t));o.rotation.set(t*5,t*3,0);}).catch(()=>{o.removeFromParent();hat.visible=true;});const back=()=>{o.removeFromParent();hat.visible=true;};C.hats=back;return {back};}
const pathLength=w=>{let l=0;for(let i=1;i<w.length;i++)l+=Math.hypot(w[i].x-w[i-1].x,w[i].z-w[i-1].z);return l;};
/* The door post, seen close, with her beside it. */
function notchView(C,high,sec=0){const p=C.props.post();C.cam.to(view(()=>({...inStall(-.15,3.75),y:Math.max(.9,high)+.28}),()=>({x:p.x,y:high,z:p.z}),38,.012),sec);}
export async function cutNotch(C,i,high){
 const n=C.props.notches(i+1),cut=n?.userData.cuts[i];if(cut)cut.visible=false;notchView(C,high,1.2);C.hush();let k=0;C.hands.want('handUp');
 await C.hold('cut',{s:2.6,back:0,each:(p,dt,h)=>{if(cut){cut.visible=p>.05;cut.scale.set(Math.max(.05,p),1,1);}if(h&&(k-=dt)<0){k=.62;C.sound.cut();C.props.puff('grit',{x:n.position.x,y:n.position.y+high,z:n.position.z},{n:3,v:[0,-.2,0],spread:.16,r:.02,size:.5});}}});
 if(cut)cut.scale.set(1,1,1);C.hands.want('handUp',0);C.foal.look(C.V(n.position.x,n.position.y+high,n.position.z),1);await C.wait(1.8);
}
export {bring,LIGHT,at,toward,lead,notchView,SCARVES,NAMES,run,face};
