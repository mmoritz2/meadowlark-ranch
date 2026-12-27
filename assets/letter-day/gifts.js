/* What stays when Letter Day is over: Ada's red post bag for the saddle (worn like any other bag, so it fits every
   horse and other riders can see it), and a letterbox of one's own by the ranch gate. Every day of the year there is
   one kind line in it, and an apple. Nothing waits for a day that was missed, and nothing is lost by it. */
import * as R from './rules.mjs?v=letters-1';
import * as Art from './art.js?v=letters-1';
import {WORDS,NOTES} from './words.mjs?v=letters-1';
import {surveyRoom} from '../wreath-road/site.js?v=quick-load-1';
export const BAG='bq_bags_post';
/* by the north gate of the ranch, looking across at the lane */
const GATE={x:4.95,z:-22.7,rot:Math.PI};
export function createLetterGifts({G,shared}){
 const T=G.THREE,W=G.world,S=G.save;let rec=null,box=null,loading=null,clock=0,up=0,paper=null,looked=0;
 const has=g=>!!rec?.gifts?.[g]&&rec.wear?.[g]!==false,today=()=>R.dayOf(new Date());
 /* The bag hangs on the saddle from the first ride on. Whoever takes it off finds it in the wardrobe. */
 function lendBag(){
  const s=S.fresh();if(!s||s.accInv?.[BAG])return false;S.sync(q=>{(q.accInv||={})[BAG]=true;});
  const h=G.horse.ridden?.(),def=G.mastery?.ACC?.find(a=>a.id===BAG);if(h&&def&&!h.acc?.bags&&G.mastery.accAvailable(S.fresh(),h,def).ok)G.mastery.wearAcc('bags',BAG);return true;}
 async function hang(){
  if(box||loading)return loading;
  loading=(async()=>{const maps=await Art.loadArt(T),mats=shared?.()?.mats||Art.createMaterials(T,maps),own=mats!==shared?.()?.mats,room=surveyRoom(G);
   let at=GATE;if(!(room(GATE.x,GATE.z,{own:1.2})>.3))search:for(let r=.8;r<=9;r+=.8)for(let k=0;k<12;k++){const x=GATE.x+Math.cos(k*Math.PI/6)*r,z=GATE.z+Math.sin(k*Math.PI/6)*r;if(room(x,z,{own:1.2})>.3){at={x,z,rot:GATE.rot};break search;}}
   const g=new T.Group(),y=W.groundH(at.x,at.z),put=(pile,m)=>{const o=new T.Mesh(pile.geometry(T),m);o.castShadow=o.receiveShadow=true;o.raycast=()=>{};g.add(o);return o;};g.name='Letterbox at home';g.position.set(at.x,y,at.z);g.rotation.y=at.rot;g.userData.collisionIgnore=true;
   const p=new Art.Boxes(),s=new Art.Boxes(),f=new Art.Boxes();Art.buildBox(p,'apple',{seed:3});Art.buildSign(s,Art.ORDER.indexOf('hoof'));Art.buildFlag(f,{tint:'#f4b325',grow:1.55});put(p,mats.post);put(s,mats.signs);const flag=put(f,mats.post);flag.position.set(...Art.flagOf('apple'));
   for(const o of g.children){o.userData.collisionIgnore=true;o.userData.fineGroundCover=true;}
   if(G.programWarmup?.soon){g.visible=false;G.scene.add(g);await G.programWarmup.soon(g,6000,{files:true});g.visible=true;}else G.scene.add(g);
   const thing=W.addThing({kind:'letterbox',id:'letterbox',x:at.x,z:at.z,g:null,reach:3.4,label:()=>WORDS.homeBox.label,use:open});
   box={g,flag,thing,at,mats:own?mats:null};up=waits()?1:0;turn();if(!has('box'))take();})().catch(e=>console.error('letterbox',e)).finally(()=>{loading=null;});
  return loading;
 }
 const waits=()=>rec?.day!==today(),turn=()=>{box.flag.rotation.z=-Math.PI/2*up;};
 function take(){if(!box)return;const i=W.things.indexOf(box.thing);if(i>=0)W.things.splice(i,1);box.g.traverse(o=>o.geometry?.dispose?.());box.g.removeFromParent();box.mats?.dispose();box=null;}
 /* The flag is up: one line, one apple. */
 async function open(){
  if(!waits()){G.toast?.(WORDS.homeBox.empty);return false;}
  const day=today(),n=NOTES[R.noteFor(day,NOTES.length)];S.sync(s=>{const r=R.sanitizeLetters(s.letterDay);if(r.day===day)return;r.day=day;s.letterDay=r;rec=r;s.items=s.items||{};s.items.apple=(s.items.apple||0)+1;});
  G.sChime?.();const U=await import('./ui.js?v=letters-1');paper?.dispose();paper=U.createLetterUI({onGo(){},onPick(){},stopLabel:'',goLabel:''});G.riding?.releaseAll?.();
  paper.paper({html:'<div class="ldSheet"><p>'+U.esc(n[1])+'</p><p class="ldFrom">'+U.esc(n[0])+'</p></div>',says:{who:WORDS.giftNames.box,text:WORDS.homeBox.treat},buttons:[{label:WORDS.close,main:true,go:()=>{setTimeout(()=>{paper?.dispose();paper=null;},0);}}]});return true;
 }
 return {
  lendBag,open,get box(){return box;},get paper(){return paper;},waits,
  async refresh(r){rec=r||rec;if(!rec)return;if(has('box'))await hang();else take();},
  tick(dt){clock+=dt;if(!box)return;const want=waits()?1:0;if(up!==want){up=want>up?Math.min(1,up+dt*2.4):Math.max(0,up-dt*2.4);turn();}
   // the ranch grows: when something was built where the letterbox stands, it moves over
   if(clock>looked){looked=clock+4;if((W.colliders||[]).some(c=>Math.hypot(c.x-box.at.x,c.z-box.at.z)<c.r+.25)){take();hang();}}},
  dispose(){take();paper?.dispose();}};
}
