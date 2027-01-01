/* The name that is missing: Old Ned, who built one half of the river bridge, rides there behind you. */
import {plain} from './props.js?v=valley-tales-1';
import {createPillion} from './pillion.js?v=1';
import {BRIDGE as SAY} from './words.mjs?v=valley-tales-3';
const WHO='cw_ned',SIDE=1,SLOW=3.4,DIP={every:9};
let asked=false;
/* ---- letters cut with a chisel: straight strokes only, in a box one wide and one high ---- */
const CUT={W:[[0,0,.26,1],[.26,1,.5,.35],[.5,.35,.74,1],[.74,1,1,0]],I:[[.5,0,.5,1]],L:[[0,0,0,1],[0,1,.8,1]],N:[[0,1,0,0],[0,0,.85,1],[.85,1,.85,0]],E:[[0,0,0,1],[0,0,.75,0],[0,.5,.6,.48],[0,1,.78,1]],D:[[0,0,0,1],[0,0,.55,.12],[.55,.12,.82,.5],[.82,.5,.55,.9],[.55,.9,0,1]]};
const WIDE={W:1.15,I:.5,L:.9,N:1,E:.95,D:1};
function carving(T){
 const c=document.createElement('canvas');c.width=1024;c.height=128;const x=c.getContext('2d'),tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
 const line=(a,b,w,style,dx=0,dy=0)=>{x.strokeStyle=style;x.lineWidth=w;x.beginPath();x.moveTo(a[0]+dx,a[1]+dy);x.lineTo(b[0]+dx,b[1]+dy);x.stroke();};
 /** `fresh` 1 = pale new wood, 0 = sixty years of weather */
 function word(text,left,fresh){
  let at=left;const H=74,top=27;x.lineCap='butt';x.lineJoin='miter';
  for(let i=0;i<text.length;i++){const w=WIDE[text[i]]*58;let k=i*7+text.charCodeAt(i);const shake=()=>((k=(k*37+11)%97)/97-.5)*4.5;
   for(const [a,b,p,q]of CUT[text[i]]){const A=[at+a*w+shake(),top+b*H+shake()],B=[at+p*w+shake(),top+q*H+shake()],d=Math.hypot(B[0]-A[0],B[1]-A[1])||1,u=[(B[0]-A[0])/d*5,(B[1]-A[1])/d*5],a2=[A[0]-u[0],A[1]-u[1]],b2=[B[0]+u[0],B[1]+u[1]];
    line(a2,b2,15,fresh?'rgba(96,62,32,.95)':'rgba(24,17,11,.92)');line(a2,b2,8.5,fresh?'rgba(222,182,126,1)':'rgba(46,33,22,1)',1.6,1.8);line(a2,b2,2.2,fresh?'rgba(250,226,184,.95)':'rgba(120,98,74,.7)',5.6,6.2);}
   at+=w+34;}return at;}
 let shown=-1;return {tex,/** how many letters of the missing name are there: 0 to 3 */show(n){if(n===shown)return;shown=n;x.clearRect(0,0,1024,128);const next=word('WILL',70,0);if(n)word('NED'.slice(0,n),next+64,1);tex.needsUpdate=true;},get shown(){return shown;}};
}
export async function createBridge(G,S,store){
 const {T,W,P}=S,scene=G.scene,ground=W.groundH,group=new T.Group();group.name='Valley tale | the bridge';group.userData.collisionIgnore=true;
 /* The deck is where the ground is higher than the land under it. */
 let A=null,B=null;for(let z=95;z<145;z+=.05)if(ground(0,z)-W.terrainH(0,z)>.12){A??=z;B=z;}if(A===null)throw Error('There is no bridge');
 const MID=(A+B)/2,deck=z=>ground(0,z),carve=carving(T),pillion=createPillion(G);
 /* the bump: the two halves met a finger apart, and one board had to make up for it */
 const wood=W.mats?.plankBrownMat||new T.MeshStandardMaterial({color:'#7a5a3a',roughness:.95}),bump=plain(new T.Mesh(new T.BoxGeometry(4.36,.07,.30),wood));bump.name='The bump in the bridge';bump.position.set(0,deck(MID)-.012,MID);bump.rotation.z=.004;group.add(bump);
 /* the names, on the lower rail: the beam next to the post in the middle */
 const z0=MID,z1=MID+2.5,y0=deck(z0),y1=deck(Math.min(z1,B-.1)),beam=new T.Group();beam.position.set(SIDE*2.18,(y0+y1)/2+.50,(z0+z1)/2);beam.rotation.x=-Math.atan((y1-y0)/2.5);
 const face=plain(new T.Mesh(new T.PlaneGeometry(.94,.1175),new T.MeshStandardMaterial({name:'Valley tale | names in the rail',map:carve.tex,transparent:true,alphaTest:.02,roughness:.9,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4})),false);face.position.set(-SIDE*.0525,0,-.28);face.rotation.y=-SIDE*Math.PI/2;face.name='WILL and NED';beam.add(face);group.add(beam);
 group.updateMatrixWorld(true);const plate=new T.Vector3().setFromMatrixPosition(face.matrixWorld);
 /* a chisel, worn thin: its edge stands where the letter is being cut */
 const chisel=new T.Group();chisel.name='A chisel';{const steel=new T.MeshStandardMaterial({name:'Valley tale | chisel steel',color:'#8d9298',roughness:.38,metalness:.85}),grip=new T.MeshStandardMaterial({name:'Valley tale | chisel grip',color:'#7a4c28',roughness:.7}),a=new T.Mesh(new T.BoxGeometry(.014,.10,.005),steel),b=new T.Mesh(new T.CylinderGeometry(.011,.008,.085,12),grip),c=new T.Mesh(new T.CylinderGeometry(.0125,.0125,.010,12),steel);a.position.y=.05;b.position.y=.14;c.position.y=.183;chisel.add(plain(a),plain(b),plain(c));}chisel.rotation.set(.55,0,SIDE*.95);chisel.visible=false;group.add(chisel);
 let whole=false;Promise.resolve(G.programWarmup?.soon?.(group,6000,{files:true})).catch(()=>{}).then(()=>{whole=true;});const allHere=()=>S.until(()=>whole||S.run?.fast,6);scene.add(group);

 const step=()=>store.step('bridge'),ned=()=>S.person(WHO),end=()=>Math.abs(P.pos.z-A)<Math.abs(P.pos.z-B)?A-1:B+1;
 let told=0,said=0,fast=0,fasts=0,all=0,was=null,lastBump=0,jumped=0,high=0;
 const speak=(words,gap=3.8)=>{if(S.clock<said)return false;store.note(WHO,words);said=S.clock+gap;return true;};

 /* ---- up behind the rider, and down again ---- */
 async function getOn(S){
  if(P.onFoot){await S.talk(WHO,SAY.noHorse,['\u2026']);return;}
  if(step()==='ride'&&!asked)await S.talk(WHO,SAY.again,[SAY.hold]);asked=false;S.endTalk();const p=ned();if(!p)return;
  await S.veil(1,.35);if(store.following!=='bridge')store.follow('bridge');pillion.up(p);await S.wait(.2);await S.veil(0,.45);all=Math.hypot(P.pos.x,P.pos.z-A);told=0;said=S.clock+1;
 }
 function letDown(){const p=pillion.down();p?.release();}
 function show(){const s=step();carve.show(s==='done'?3:0);if((s==='ride'||s==='bump')&&asked&&!pillion.on&&!S.busy)S.play('bridge:up',getOn,{film:false});if(pillion.on&&(store.apart||!(s==='ride'||s==='bump'||s==='name')))letDown();}
 /* Whoever turns to another tale does not take him along: he goes home, and waits there. */
 const alone=()=>{if(pillion.on&&!S.busy&&store.following!=='bridge')letDown();};

 /* ---- under the rail ---- */
 async function nameScene(S){
  const p=ned();if(!p)return;await S.veil(1,.5);await allHere();if(pillion.on)pillion.down();carve.show(0);
  const X=SIDE*2.13,Z=plate.z,at=(x,y,z)=>[x,y,z],back=[-SIDE*.95,Z-4.4],me=[X-SIDE*.62,Z-.72];p.put(X-SIDE*1.5,Z-2.6,SIDE*Math.PI/2);p.seat(false,true);S.stand(back[0],back[1],.05,[-SIDE*1.0,A-4,0]);p.see([plate.x,plate.z]);
  S.sky.hold(.745,.05);S.cut(at(X-SIDE*.80,.74,Z-.55),at(X,.50,Z-.02),{fov:36,to:at(X-SIDE*.72,.70,Z-.40),sec:9});await S.wait(.3);await S.veil(0,.6);await S.wait(.4);await S.say(...SAY.rail);p.put(...me,SIDE*Math.PI/2);
  // he turns to the rider: seen from where the rider sits
  p.face(X-SIDE*1.7,Z-2.6);p.see([X-SIDE*1.5,Z-2.4]);S.cut(at(X-SIDE*1.75,1.62,Z-2.35),at(me[0]+SIDE*.10,1.30,me[1]),{fov:34,to:at(X-SIDE*1.62,1.58,Z-2.15),sec:12});await S.wait(.5);await S.say(...SAY.three[0]);await S.say(...SAY.three[1]);
  // down at the rail, and one letter after another
  p.see([plate.x,plate.z]);S.cut(at(X-SIDE*.98,.92,Z+.92),at(X-SIDE*.06,.56,Z-.02),{fov:36,to:at(X-SIDE*.82,.84,Z+.78),sec:13});p.put(X-SIDE*.60,Z-.36,SIDE*Math.PI/2);p.seat(true,true);await S.wait(.8);const tip=k=>[plate.x-SIDE*.012,plate.y+.02,plate.z+[-.045,.045,.125][k]],grip=new T.Vector3();
  const hold=k=>{const [x,y,z]=tip(k);chisel.position.set(x,y,z);grip.set(0,.145,0).applyEuler(chisel.rotation).add(chisel.position);p.e.reach=grip;};hold(0);p.e.reachK=0;let k=0;
  await S.until(dt=>{k=Math.min(1,k+dt/.7);p.e.reachK=S.ease(k);return k>=1||S.run?.fast;});chisel.visible=true;
  for(let n=1;n<=3;n++){hold(n-1);await S.wait(.25);for(let i=0;i<4;i++){S.beep(380+i*14,150,.05,'square',.035);chisel.position.x+=SIDE*.006;await S.wait(.12);chisel.position.x-=SIDE*.006;await S.wait(.12);}carve.show(n);await S.wait(.3);}
  chisel.visible=false;await S.until(dt=>{k=Math.max(0,k-dt/.6);p.e.reachK=S.ease(k);return k<=0||S.run?.fast;});p.e.reach=null;p.e.reachK=0;S.cut(at(X-SIDE*.62,.70,Z+.42),at(X,.50,Z-.03),{fov:38,to:at(X-SIDE*.70,.72,Z+.30),sec:7});await S.wait(2.2);p.seat(false,true);p.put(...me,SIDE*Math.PI/2);p.face(X-SIDE*1.7,Z-2.6);p.see('rider');await S.wait(.9);
  const no=await S.talk(WHO,SAY.straight,[SAY.yes,SAY.no]);await S.talk(WHO,no?SAY.suits:SAY.laugh,['\u2026']);S.endTalk();
  // over his shoulder down the river, and then from the water: the bridge and the two of them
  p.see([X+30,Z+4]);p.face(X+30,Z+4);S.sky.hold(.785,7);S.cut([X-SIDE*2.3,1.75,Z-1.9,deck(Z)],[X+SIDE*2,1.32,Z-.1,deck(Z)],{fov:40,to:[X-SIDE*2.6,1.80,Z-2.1,deck(Z)],sec:11});await S.wait(1);await S.say(...SAY.hello);await S.wait(.9);
  const wet=x=>W.riverLevel?.(x)??.4,far=[SIDE*8.6,1.15,MID+3.2,wet(8)];S.cut(far,[SIDE*.4,1.05,MID-1.4,deck(MID)],{fov:40,to:[SIDE*10.4,1.55,MID+3.9,wet(10)],sec:12});await S.wait(1.4);await S.say(...SAY.end);await S.wait(1);
  const won=store.finish('bridge','name');await S.veil(1,.9);p.release();show();S.film(false);await store.page('bridge',won);await S.veil(0,.8);
 }

 G.on('lighting',dt=>{if(pillion.on)pillion.sit(Math.min(dt||0,.05));});
 function tick(dt){
  alone();
  const z=P.pos.z,on=Math.abs(P.pos.x)<2.2&&z>A&&z<B,v=Math.abs(P.speed||0),s=step(),up=pillion.on;
  /* the bump is there for everybody, always */
  if(was!==null&&on&&(was<MID)!==(z<MID)&&Math.abs(z-was)<2&&S.clock>lastBump){lastBump=S.clock+.8;S.beep(118,58,.12,'square',.07);S.beep(74,40,.2,'triangle',.16,.015);
   if(s==='bump'&&up&&!S.busy){if(v>SLOW)speak(SAY.tooFast,2.5);else{const t0=store.advance('bridge','bump');if(t0)S.play('bridge:name',async S=>{await S.say(...SAY.bump);await S.veil(1,.4);S.film(true);await nameScene(S);},{film:false});}}}
  was=z;if(!up||S.busy)return;
  if(store.apart){letDown();return;}
  if(P.flying&&P.y>1){if(!high){high=1;speak(SAY.fly,3);}}else high=0;if(!P.flying&&P.y>.35){if(!jumped){jumped=1;said=0;speak(SAY.jump,3);}}else jumped=0;
  if(v>6.2&&S.clock>fast){if(speak(SAY.fast[fasts%SAY.fast.length],4)){fasts++;fast=S.clock+11;}}
  if(s==='ride'){const left=Math.hypot(P.pos.x,z-end()),q=1-left/Math.max(40,all);if(told<SAY.way.length&&q>[.02,.22,.44,.66,.86][told]&&speak(SAY.way[told],4.4))told++;if(left<5.5||on)store.advance('bridge','ride');}
 }
 show();
 return {id:'bridge',group,show,tick,nameScene,getOn,pillion,carve,A,B,MID,
  target(s){const p=ned();if((s==='ride'||s==='bump')&&!pillion.on)return p&&{x:p.x,z:p.z};if(s==='ride')return {x:0,z:end()};if(s==='bump')return {x:0,z:MID};if(s==='name')return {x:plate.x,z:plate.z};return null;},
  talk(id,s){if(id!==WHO||!(s==='ride'||s==='bump')||pillion.on)return false;S.play('bridge:up',getOn,{film:false});return true;},
  get state(){return {up:pillion.on,told,letters:carve.shown,mid:+MID.toFixed(2)};},
  dispose(){if(pillion.on)letDown();group.removeFromParent();}};
}
export async function ask(S){
 await S.talk(WHO,SAY.ask,[SAY.course,SAY.today]);await S.talk(WHO,SAY.built,[SAY.meet]);await S.talk(WHO,SAY.almost,[SAY.whose]);await S.talk(WHO,SAY.his,[SAY.holds]);await S.talk(WHO,SAY.years,[SAY.let]);await S.talk(WHO,SAY.far,[SAY.sit]);await S.talk(WHO,SAY.me,[SAY.hold]);asked=true;return true;
}
export const after=async()=>{};
