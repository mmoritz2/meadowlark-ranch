/* Touching the horse: a hand down his neck, a scratch at the withers, forehead to forehead, and a hug. He answers with
   his neck, his ears, his lids and his lip (`felt` in akhal-motion.js); her hands are laid on by hand-touch.mjs after
   both have been posed for the picture. She stays as long as she likes; a step away ends it at once. */
import {spotsOf,skinAt,along,createHands} from './hand-touch.mjs?v=treat-1';
import {createFeel} from './hand-feel.mjs?v=1';
import {createLids} from './rider-lids.mjs?v=1';
import {createBrushing} from './hand-brush.mjs?v=treat-1';
import {createFeeding} from './hand-feed.mjs?v=1';
export const TOUCHES=[{id:'stroke',level:0,word:'Stroke'},{id:'brush',level:0,word:'Brush'},{id:'treat',level:0,word:'Treat'},{id:'scratch',level:1,word:'Scratch'},{id:'face',level:2,word:'Nuzzle'},{id:'hug',level:3,word:'Hug'}];
export const touchOf=id=>TOUCHES.find(t=>t.id===id);
const REST={down:0,nod:0,yaw:0,tip:0,ears:0,lids:0,lip:0,jaw:0,grind:0,chew:0};
const clamp=(v,a,b)=>v<a?a:v>b?b:v,ez=k=>{k=clamp(k,0,1);return k*k*(3-2*k);};
/** One stroke: down along him with the palm on, then back through the air. u in seconds → {at 0..1, off} */
export const STROKE=2.7;
const KNEEL=.19;                                 // so much too tall for him, and she goes down on one knee
export function strokeAt(t){const u=(t/STROKE)%1,on=.66;return u<on?{at:ez(u/on),off:0,on:true}:{at:1-ez((u-on)/(1-on)),off:.075*Math.sin(Math.PI*(u-on)/(1-on))**2,on:false};}
/** Which side of him she is on: 1 = his left. */
export const sideOf=(e,p)=>(p.x-e.x)*Math.cos(e.heading)-(p.z-e.z)*Math.sin(e.heading)>=0?1:-1;
/** The way round him to a place, never through him: points beside his shoulder and before his nose. Places in his own frame {x: to his left, z: ahead}. */
export function wayRound(from,to,size=1){
 const out=[],w=1.15*size,front=2.15*size,back=-1.75*size,near=p=>Math.abs(p.x)<.55*size&&p.z<1.5*size&&p.z>back;
 const a=from.x>=0?1:-1,b=to.x>.12?1:to.x<-.12?-1:0;
 if(near(from))out.push({x:a*w,z:clamp(from.z,-1.2*size,1.3*size)});
 if(b===0){if(from.z<1.5*size){out.push({x:a*w,z:Math.max(from.z,1.0*size)});out.push({x:a*.55*size,z:front});}}
 else if(b!==a&&from.z<front-.2){out.push({x:a*w,z:1.1*size},{x:0,z:front+.1},{x:b*w,z:1.2*size});}
 return out;
}
export function createTouch(G){
 const T=G.THREE,F=G.onFoot,W=G.world,P=G.horse.player,V=()=>new T.Vector3();
 let S=null,view=0,last=null;const hands=new WeakMap(),felts=new Set(),up=new T.Vector3(0,1,0);
 const feel=createFeel(T),p=V(),n=V(),f=V(),q=V(),m=V(),h1=V(),h2=V(),pole=V(),right=V(),ahead=V();
 const bodyOf=e=>{const b=e?.rig?.skin||null,o=b?.isSkinnedMesh?b:null;if(o&&spotsOf(o.geometry.attributes.position.count))return o;let r=null;e?.parts?.group?.traverse(x=>{if(!r&&x.isSkinnedMesh&&spotsOf(x.geometry.attributes.position.count))r=x;});return r;};
 const can=e=>!!(e&&e.rig?.heroMotion?.own?.felt&&bodyOf(e));
 const level=()=>G.horse.bondLevel?.(G.horse.ridden()||{})||0,name=()=>G.horse.ridden()?.name||'your horse',calm=()=>!(P.flying||(P.y||0)>.5||G.course?.get?.());
 const inHis=(e,x,z)=>({x:(x-e.x)*Math.cos(e.heading)-(z-e.z)*Math.sin(e.heading),z:(x-e.x)*Math.sin(e.heading)+(z-e.z)*Math.cos(e.heading)}),toWorld=(e,a)=>({x:e.x+a.x*Math.cos(e.heading)+a.z*Math.sin(e.heading),z:e.z-a.x*Math.sin(e.heading)+a.z*Math.cos(e.heading)});
 const spot=(i,a,b)=>skinAt(T,S.mesh,i,a,b),brush=createBrushing(G,{toWorld,inHis}),feed=createFeeding(G,{toWorld,inHis});
 /* Her hand settles by itself: the palm until it lies on him, each finger until its tip does. What it has learned in one
    picture it uses in the next. how: 'flat' the whole hand, 'tips' only the fingertips (she scratches). */
 const fp=V(),fq=V(),fd=V(),TIPS=['index','middle','ring','pinky'];
 const fit=s=>S.fit[s]||(S.fit[s]={off:0,tilt:0,t:0,bend:[0,0,0,0]});
 function settleHand(H,s,i,how,dt,palm=.022,tip=.009){
  if(S.k<.5||(S.n&1)===(s==='l'?0:1))return;                                            // one hand in each picture
  const o=fit(s);o.t+=dt*2;const calm=how==='tips'?.5:o.t<2?1:Math.max(.03,Math.exp((2-o.t)*1.6));   // it learns, and then it lies still
  const P=feel.follow(S.mesh,feel.patch(S.mesh,i)),step=1-Math.exp(-dt*20),tips=TIPS.map(f=>{const b=H.bones[f+'_04_leaf_'+s];return b?feel.gap(P,b.getWorldPosition(fp)):null;}),near=(g,to)=>{const d=g-to;return clamp(d,-.025,.025)*step*Math.max(calm,clamp((Math.abs(d)-.008)*30,0,.35));};   // only what is clearly off still moves
  if(how==='tips'){const m=Math.min(...tips.map(g=>g===null?9:g));if(m<8)o.off=clamp(o.off-near(m,.004),-.10,.10);return;}
  H.at('hand_'+s,fp).lerp(H.at('middle_01_'+s,fq),.7);const g=feel.gap(P,fp);if(g!==null)o.off=clamp(o.off-near(g,palm),-.05,.10);
  const all=tips.filter(g=>g!==null);if(all.length)o.tilt=clamp(o.tilt+near(all.reduce((x,y)=>x+y,0)/all.length,tip)*5,-.95,.35);
  tips.forEach((g,j)=>{if(g!==null)o.bend[j]=clamp(o.bend[j]+near(g,tip)*8,-.4,.6);});
  // fingers of one hand: none lies far from its neighbours
  for(let j=0;j<4;j++){const a=o.bend[Math.max(0,j-1)],b=o.bend[Math.min(3,j+1)],m=(a+b)/2;o.bend[j]=clamp(o.bend[j],m-.16,m+.16);}
 }
 const bends=s=>g=>S.fit[s]?S.fit[s].bend[g]:0;
 /** The first place along a line of his points that this hand can reach. */
 function firstNear(H,s,list,from,to,way){for(let u=from;u<to;u+=.05){way(u,fd);along(T,S.mesh,list,u,fp,fq);if(H.short(s,fp,fq,fd)<-.004)return u;}return to;}
 /** One hand on him by touch: at p, and by what it has felt so far. i: the point of him it lies at. */
 function lay(H,s,i,dt,a,how='flat'){const o=fit(s);if(o.tilt)a.n.addScaledVector(a.f,o.tilt).normalize();const far=H.reach(s,{...a,off:(a.off||0)+o.off,wave:a.wave||bends(s)});if(a.k>.96)settleHand(H,s,i,how,dt);return far;}

 /** Where she stands for a touch, and which way she looks: in his frame. */
 function place(id,side){
  const e=S.e,g=W.groundH(e.x,e.z),size=S.size;
  if(id==='brush')return {...brush.place(S),h:-side*Math.PI/2};
  if(id==='treat')return feed.place(S);
  if(id==='face'){spot(S.at.brow,p);const b=inHis(e,p.x,p.z),r=Math.hypot(b.z-S.root.z,p.y-g-S.root.y),y=clamp(S.brow-S.root.y,-r*.4,r*.95);return {x:0,z:S.root.z+Math.sqrt(Math.max(.01,r*r-y*y))+.20,h:Math.PI};}   // the last few inches she and he find together
  if(id==='hug'){along(T,S.mesh,S.at.neck[side],.80,p,n);const a=inHis(e,p.x,p.z);return {x:a.x+side*.27,z:a.z+.05,h:-side*(Math.PI/2-.16)};}
  if(id==='scratch'){spot(S.at.crest[1],p,n);const a=inHis(e,p.x,p.z);spot(S.at.shoulder[side],q);const b=inHis(e,q.x,q.z);return {x:Math.max(S.room,b.x*side+.27)*side,z:a.z+.02,h:-side*(Math.PI/2-.12)};}
  along(T,S.mesh,S.at.neck[side],.56,p,n);const a=inHis(e,p.x,p.z);return {x:Math.max(S.room,a.x*side+.33)*side,z:a.z-.04*size,h:-side*(Math.PI/2-.36)};
 }
 function begin(id='stroke'){
  if(S)return change(id);const h=G.horse.ridden();if(!h||!calm())return false;
  if(!F.on&&!F.dismount())return false;const e=F.parked;if(!can(e))return false;
  const body=bodyOf(e);e.parts.group.updateMatrixWorld(true);
  const root=V(),g=W.groundH(e.x,e.z),nb=e.rig.bones?.find?.(b=>/neck_01/.test(b.name))||body.skeleton.bones.find(b=>/neck_01/.test(b.name));nb.getWorldPosition(root);
  const r=inHis(e,root.x,root.z);
  S={id:null,e,h,mesh:body,at:spotsOf(body.geometry.attributes.position.count),side:sideOf(e,P.pos),t:0,k:0,felt:{...REST},want:{...REST},root:{y:root.y-g,z:r.z},size:clamp((root.y-g)/1.19,.6,1.35),brow:1.50,drop:0,lean:0,near:0,since:0,strokes:0,n:0,fit:{},slip:0,top:null};
  S.horn=!!(h.horn||e.parts.group.getObjectByName('NativeUnicornHorn'));                   // a unicorn: her forehead on his nose, the horn above her
  F.lead?.(null);e.grazeT=1e9;e.graze=0;last=null;
  // to a small horse she kneels down, as far as his height asks for
  spot(S.at.brow,p);const tall=p.y-g;along(T,S.mesh,S.at.neck[S.side],.5,p,n);const side=p.y-g,H=handsOf(),deep=H?H.kneel(W.groundH(P.pos.x,P.pos.z)):0,down=need=>need>KNEEL?deep:0;S.low={face:down(1.50-.88*tall),hug:down(1.36-side),stroke:down((1.26-side)*.9),scratch:down((1.26-side)*.8),brush:0,treat:0};
  spot(S.at.shoulder[S.side],p);S.room=Math.abs(inHis(e,p.x,p.z).x)+.13;                  // nearer she cannot stand: his shoulder is there
  return change(id);
 }
 function change(id){
  if(!S||!touchOf(id)||S.id===id)return false;if(touchOf(id).level>level()&&!S.free)return false;
  if(S.id==='brush')brush.leave();if(S.id==='treat')feed.leave();if(id==='brush')brush.enter(S);if(id==='treat')feed.enter(S);return go(id);
 }
 function go(id){
  S.H?.letGo();S.drop=S.low[id];S.brow=1.50-S.drop;
  const e=S.e,at=place(id,S.side),w=toWorld(e,at),me=inHis(e,P.pos.x,P.pos.z),way=wayRound(me,at,S.size).map(a=>toWorld(e,a)),one={stand:true,x:w.x,z:w.z,h:e.heading+at.h,floor:W.groundH(w.x,w.z),seat:.45,way};
  F.standUp(true);if(!F.sit(one)){end();return false;}
  S.id=id;S.spot=one;S.t=0;S.k=0;S.fit={};S.come=true;S.slip=0;S.top=null;S.lean=id==='face'?.14:.06;S.tuck=0;S.slide=0;S.hat=id==='face'||id==='hug';return true;
 }
 function end(){if(!S)return false;if(S.id==='brush')brush.leave();if(S.id==='treat')feed.leave();last={e:S.e,felt:S.felt,t:0,H:S.H};S.H?.letGo();if(F.sitting===S.spot)F.standUp(true);const e=S.e;S=null;if(e.grazeT>1e6)e.grazeT=4;return true;}
 function handsOf(){const R=F.rider;let H=hands.get(R);if(!H&&R?.g){H=createHands(T,R.g);if(H)hands.set(R,H);}return H||null;}
 /* what he does with it: towards a wish, softly */
 function answer(dt,e,now,want,speed=2.2){const o=e.rig?.heroMotion?.own?.felt;if(!o)return true;let far=0;const k=1-Math.exp(-dt*speed),quick=1-Math.exp(-dt*24);for(const i in REST){now[i]+=(want[i]-now[i])*(i==='jaw'||i==='grind'||i==='chew'?quick:k);if(i!=='chew')o[i]=i==='lip'?now.lip+now.chew:now[i];far=Math.max(far,Math.abs(now[i])*(i==='lip'||i==='chew'?200:i==='lids'?30:1));}o.on=far>.05;return !o.on;}

 /* Her helmet: she lifts it off with one hand and lets it down into the grass beside her; when she goes, it is back on. */
 let hat=null;const hv=V(),hq=new T.Quaternion(),hm=new T.Matrix4(),hn=V();
 const bare=(rig,off)=>{rig.u.uHelmet.value=off?0:1;const h=rig.rain109?.hair;if(h)h.apply(h.style,!off);else if(rig.look)rig.setHair(rig.look.split('|')[0],null,!off);};
 function hatOn(){if(!hat)return;const {rig,H}=hat,o=rig.helmet;hat=null;if(rig.disposed){o.removeFromParent();return;}if(!o.parent)return;H.bones.Head.add(o);o.position.set(0,0,0);o.quaternion.identity();o.scale.set(1,1,1);o.updateMatrix();const u=rig.rain109?.helmetUniforms;if(u)u.objectInverse.value.copy(o.matrix).invert();bare(rig,false);}
 function hatTick(dt,H,R){
  const rig=R.rig,want=!!S?.hat;if(!hat){if(!want||!rig?.helmet?.parent||!(rig.u?.uHelmet?.value>.5))return;hat={rig,H,t:0,off:false,down:false};}
  if(hat.rig!==rig||hat.off&&rig.helmet.parent===H.bones.Head){hat.off=false;hatOn();return;}
  if(!want&&!hat.back)hat.back=1e-3;const o=rig.helmet;
  if(hat.back){if(!hat.off){hatOn();return;}hat.back+=dt/.38;const k=ez(hat.back);if(!hat.from)hat.from=[o.position.clone(),o.quaternion.clone()];H.bones.Head.getWorldPosition(hv);H.bones.Head.getWorldQuaternion(hq);o.position.lerpVectors(hat.from[0],hv,k);o.position.y+=.25*Math.sin(Math.PI*k);o.quaternion.slerpQuaternions(hat.from[1],hq,k);if(hat.back>=1)hatOn();return;}
  hat.t+=dt;const t=hat.t,h=P.heading;if(t>1.75&&hat.down)return;
  // one hand: up to the shell, off over the back of her head, down at her side
  const up1=ez(t/.42),go=ez((t-.46)/.62),rx=-Math.cos(h),rz=Math.sin(h),fx=Math.sin(h),fz=Math.cos(h);H.at('Head',h1);
  p.set(h1.x+rx*.095,h1.y+.125,h1.z+rz*.095);n.set(rx,.25,rz).normalize();f.set(-rx*.12+fx*.25,1,-rz*.12+fz*.25).normalize();
  if(go>0){const a=Math.sin(Math.PI*go);p.x+=rx*(.17*a+.13*go)+fx*.10*a;p.z+=rz*(.17*a+.13*go)+fz*.10*a;p.y+=.16*a-.86*go;n.lerp(hn.set(rx*.9,.45,rz*.9),go).normalize();f.lerp(hn.set(fx*.8,-.6,fz*.8),go).normalize();}
  const k=t<1.10?up1:1-ez((t-1.10)/.45);if(k>0)H.reach('r',{p,n,f,k,curl:.30,off:.012,pole:elbowOut('r',1)});
  if(!hat.off&&t>.46){hat.off=true;G.scene.attach(o);H.bones.hand_r.updateWorldMatrix(true,false);hat.rel=new T.Matrix4().copy(H.bones.hand_r.matrixWorld).invert().multiply(o.matrixWorld);bare(rig,true);}
  if(hat.off&&t<=1.10){hm.multiplyMatrices(H.bones.hand_r.matrixWorld,hat.rel);hm.decompose(o.position,o.quaternion,hv);}
  else if(hat.off&&!hat.down){if(!hat.fall){hat.fall={v:S?.drop?1.1:-.2,side:S?.drop?1.15:.25,q:o.quaternion.clone(),t:0};hat.box=new T.Box3();{let most=0;const s=V();for(const c of o.children)if(c.visible&&c.geometry){c.geometry.boundingBox||c.geometry.computeBoundingBox();c.geometry.boundingBox.getSize(s);const size=s.x*s.y*s.z;if(size>most){most=size;hat.box.copy(c.geometry.boundingBox);}}}}   // the shell; the strap sinks into the grass
   const q=hat.fall,g=W.groundH(o.position.x,o.position.z),floor=g-hat.box.min.y*o.scale.y+.004;q.t+=dt;q.v-=9.8*dt;if(o.position.y>floor){const b=q.side>1?.8:0;o.position.x-=(Math.cos(h)*q.side+Math.sin(h)*b)*dt;o.position.z+=(Math.sin(h)*q.side-Math.cos(h)*b)*dt;}o.position.y=Math.max(floor,o.position.y+q.v*dt);o.quaternion.slerpQuaternions(q.q,hq.setFromAxisAngle(up,h+.7),ez(q.t/.26));if(o.position.y<=floor&&q.t>.26)hat.down=true;}
 }
 /* Her eyes: shut with bliss when she leans on him, and a blink now and then whenever one is near enough to see it. */
 const lids=new WeakMap();let blink=2,shut=0;
 function eyes(dt,R,want){const rig=R?.rig;if(!rig?.rain109)return;if(!want&&!shut&&G.camera.position.distanceToSquared(P.pos)>36)return;let L=lids.get(rig);if(L===undefined){try{L=createLids(T,rig);}catch(e){L=null;}lids.set(rig,L);}if(!L)return;
  shut+=(want-shut)*(1-Math.exp(-dt*(want>shut?3.2:7)));if(shut<.004)shut=0;blink-=dt;if(blink<-.24)blink=2+Math.random()*3.6;const b=blink<0?Math.sin(Math.PI*Math.min(1,-blink/.24)):0;L.close(Math.max(shut,b));}
 /* The last inches: she leans, and if that is not enough she shifts her feet. gap: how far away what should touch him still is. */
 function closeIn(dt,gap,side,rest,lo,hi){if(S.t<=0)return;S.lean=clamp(S.lean+gap*3.4*dt,lo,hi);S.slide-=dt;const step=clamp((S.lean-rest)*.55+(S.lean>=hi||S.lean<=lo?gap*.8:0),-.2,.2);if(S.slide<0&&(Math.abs(step)>.028||Math.abs(side)>.03)){S.slide=.45;const x=P.pos.x+ahead.x*step+right.x*side,z=P.pos.z+ahead.z*step+right.z*side;if(step>0&&S.id!=='face'&&inHis(S.e,x,z).x*S.side<S.room)return;F.slide({x,z,soft:Math.hypot(x-P.pos.x,z-P.pos.z)<.4});}}
 /** Near enough for this hand to reach a place: she comes closer until it does. */
 const comeTo=(dt,H,s,u,list,way)=>{way(u,fd);along(T,S.mesh,list,u,fp,fq);const g=H.short(s,fp,fq,fd)+.015;closeIn(dt,g>0?g:Math.min(0,g+.07),0,.07,.0,.20);};

 function tick(dt,t){
  const R0=F.rider||P.rider;eyes(dt,R0,S&&S.k>.5&&(S.id==='face'||S.id==='hug')?ez((S.t-.9)/1.2):0);if(!S&&hat){const H=hat.H;if(!F.on||F.rider?.rig!==hat.rig)hatOn();else hatTick(dt,H,F.rider);}
  if(last){last.t+=dt;if(last.H?.fading&&F.rider)last.H.settle(dt,F.rider.g);if(answer(dt,last.e,last.felt,REST,2.6)||last.t>6||F.parked!==last.e&&last.t>1)last=null;}
  brush.tick(dt);if(!S)return;
  const e=S.e;if(!F.sitting||F.sitting!==S.spot||F.parked!==e||!calm()){end();return;}
  if(!e.rig?.heroMotion?.own||S.mesh.parent==null){end();return;}
  const R=F.rider,H=handsOf();if(!H)return;H.settle(dt,R.g);H.fresh();S.H=H;
  S.n++;S.since+=dt;const here=F.settled&&F.arrived!==false;if(here){S.come=false;S.t+=dt;}S.k=clamp(S.k+dt*(here?S.drop?1.05:1.5:-3),0,1);
  e.graze=0;e.grazeT=1e9;e.parts.group.updateMatrixWorld(true);
  const side=S.side,hd=P.heading;ahead.set(Math.sin(hd),0,Math.cos(hd));right.set(-Math.cos(hd),0,Math.sin(hd));
  const headward=side>0?'l':'r',tailward=side>0?'r':'l',K=ez(S.k),w=S.want;Object.assign(w,REST);
  if(S.drop&&K)H.crouch(R.g,K,S.drop,ahead,right,W.groundH(P.pos.x,P.pos.z),S.id==='face');
  const eye=()=>{spot(S.at.cheek[side],q);return q;};
  if(S.id==='stroke'){
   const st=strokeAt(S.t);Object.assign(w,{down:9+1.2*Math.sin(S.t*2.33),nod:4,yaw:side*9,tip:side*3,ears:16,lids:clamp((S.t-1.5)*.2,0,.46)});
   pose(H,S.lean,.10*(1-st.at),eye(),K);comeTo(dt,H,headward,.16,S.at.neck[side],lineDir);
   if(!st.on||S.top===null||S.t<.8){const a=firstNear(H,headward,S.at.neck[side],.04,.62,lineDir);S.top=S.top===null?a:S.top+(a-S.top)*Math.min(1,dt*8);}
   const u=S.top+(.86-S.top)*st.at;along(T,S.mesh,S.at.neck[side],u,p,n);lineDir(u,f);H.reach(headward,{p,n,f,k:K,off:st.off+hair(st.at),curl:.10+(st.on?0:.25),pole:elbowOut(headward)});
   spot(S.at.shoulder[side],p,n);f.copy(ahead).multiplyScalar(.2).addScaledVector(up,.9);H.reach(tailward,{p,n,f,k:K,curl:.12,pole:elbowOut(tailward)});
  }else if(S.id==='scratch'){
   const go=ez((S.t-.8)/2.2),wig=Math.sin(S.t*9)*.5+Math.sin(S.t*6.1)*.5;Object.assign(w,{down:9+13*go,nod:-13*go+1.5*wig*go,yaw:side*7*go,tip:side*(9+2*Math.sin(S.t*1.7))*go,ears:20*go,lids:.5*go,lip:(.020+.010*wig)*go});
   pose(H,S.lean,0,eye(),K);const c=Math.sin(S.t*7.2),sh=.022*Math.sin(S.t*1.1);
   for(const [s,i,o]of [[tailward,1,1],[headward,3,-1]]){const line=feel.down(S.mesh,S.at.crest[i],side);if(S.fit[s]?.u===undefined)fit(s).u=.06;const near=firstNear(H,s,line,.06,.95,(u,o)=>o.copy(ahead).addScaledVector(up,.35+u));fit(s).u+=(near-fit(s).u)*Math.min(1,dt*5);along(T,S.mesh,line,fit(s).u,p,n);n.addScaledVector(up,.4*(1-fit(s).u));side>0?m.set(Math.cos(e.heading),0,-Math.sin(e.heading)):m.set(-Math.cos(e.heading),0,Math.sin(e.heading));n.addScaledVector(m,.55).normalize();f.copy(m).negate().addScaledVector(up,.35+fit(s).u);
    p.addScaledVector(m,.035*(1-fit(s).u));p.x+=Math.sin(e.heading)*(sh+.012*c*o);p.z+=Math.cos(e.heading)*(sh+.012*c*o);if(o<0)comeTo(dt,H,s,.10,line,(u,w)=>w.copy(ahead).addScaledVector(up,.35+u));lay(H,s,line[Math.round(fit(s).u*(line.length-1))],dt,{p,n,f,k:K,curl:.55,wave:g=>.22*Math.sin(S.t*14+g*.7+(o>0?0:2)),pole:elbowOut(s)},'tips');}
  }else if(S.id==='face'){
   // he lowers his brow to hers and tucks his chin so that his face stands along hers; she bows her head to him
   h2.copy(ahead).multiplyScalar(1).addScaledVector(up,-.30);H.at('Head',h1);q.copy(h1).addScaledVector(up,.07).addScaledVector(h2,2);pose(H,S.lean,0,q,K);
   spot(S.at.brow,p,n);spot(S.at.nose,m);const slope=Math.atan2(-(m.x-p.x)*ahead.x-(m.z-p.z)*ahead.z,p.y-m.y)/Math.PI*180;
   p.lerp(m,S.horn?.86:S.slip||0);m.set(0,.150,.084);H.bones.Head.localToWorld(m);const dy=p.y-m.y,gap=(p.x-m.x)*ahead.x+(p.z-m.z)*ahead.z,off=(p.x-m.x)*right.x+(p.z-m.z)*right.z,slow=S.t>0?1:.45;
   S.down=clamp((S.down||0)+dy*85*dt*slow,-8,52);if(S.down>=52||S.slip)S.slip=clamp((S.slip||0)+dy*5*dt*slow,0,.7);S.tuck=clamp(S.tuck+(slope-(S.horn?27:13))*1.3*dt*slow,0,34);
   Object.assign(w,{down:S.down,nod:S.tuck,ears:12,lids:ez((S.t-.8)/1.6)*.98});if(!(S.n&1))S.brow1=Math.abs(gap)<.12?feel.gap(feel.follow(S.mesh,feel.patch(S.mesh,S.at.brow,.30,.035)),m):null;closeIn(dt,(S.brow1??gap)-.006,off,.15,.02,.27);
   for(const s of ['l','r']){const g=s==='l'?-1:1;spot(S.at.jaw[g],p,n);f.copy(up).multiplyScalar(.9).addScaledVector(ahead,.5);lay(H,s,S.at.jaw[g],dt,{p,n,f,k:K*free(s),curl:.14,pole:elbowOut(s,.5)});}
  }else if(S.id==='hug'){
   // one arm over his neck, one round it from below, her cheek against him; he folds his neck round her
   const go=ez(S.t/2.2),all=level()>=4?1:0;Object.assign(w,{down:12,nod:8*go,yaw:side*(19+7*all)*go,tip:-side*5*go,ears:14,lids:ez((S.t-1)/2)*.95});
   H.at('Head',h1);const out=right.clone().multiplyScalar(-side);q.copy(h1).addScaledVector(up,.02).addScaledVector(ahead,.5).addScaledVector(out,1.5);pose(H,S.lean,0,q,K);
   H.turn('clavicle_'+tailward,ahead,(tailward==='r'?-1:1)*.30*K);
   H.at('Head',h1);h1.addScaledVector(up,.09);let best=9;for(let a=.35;a<=1;a+=.13){along(T,S.mesh,S.at.neck[side],a,q,m);const d=q.distanceTo(h1);if(d<best){best=d;p.copy(q);}}closeIn(dt,(p.x-h1.x)*ahead.x+(p.z-h1.z)*ahead.z-.088,0,.08,-.02,.24);
   spot(S.at.crest[5],p,n);n.set(0,.86,0).addScaledVector(out,0).addScaledVector(ahead,-.5).normalize();p.addScaledVector(ahead,.02);f.copy(ahead).addScaledVector(out,.25);lay(H,tailward,S.at.crest[5],dt,{p,n,f,k:K*free(tailward),off:.004,curl:.45,pole:pole.copy(up).addScaledVector(ahead,-.35).addScaledVector(out,-.35)});
   spot(S.at.under[-side],p,n);f.copy(ahead).addScaledVector(up,.75);lay(H,headward,S.at.under[-side],dt,{p,n,f,k:K*free(headward),curl:.30,pole:elbowOut(headward,.5)});
  }
  if(S.id==='brush'){
   const B=brush.work(dt,H,{ahead,right,K,pose:(h,lean,turn,look,k)=>{if(turn){H.turn('spine_02',up,turn*.45*k);H.turn('spine_03',up,turn*.55*k);}pose(h,lean,0,look,k);},elbow:elbowOut}),fore=ez((B.z+.1)/.7),itch=ez(1-Math.hypot(B.z-.42,B.y-1.46)/.22)*B.on;
   Object.assign(w,{down:7+3*fore+1.2*Math.sin(S.t*1.7),nod:3-8*itch,yaw:side*(4+7*fore),tip:side*(2+5*itch),ears:14,lids:clamp((S.t-1.5)*.15,0,.34)+.12*itch,lip:.022*itch});
   if(!S.come&&!B.way&&!B.hand&&brush.done(side)>.94){if(brush.done(-side)<.94){S.side=-side;const L=B.ways[S.side][0][0];B.z=L.z;B.y=L.y;B.hz=B.hy=undefined;B.last=null;brush.rest();go('brush');}else S.shone=true;}
  }
  if(S.id==='treat')feed.work(dt,H,{ahead,right,K,pose,elbow:elbowOut,spot},w);
  hatTick(dt,H,R);
  H.done();F.rider.settleHair?.();
  answer(dt,e,S.felt,w,S.id==='face'?3.2:2.0);
 }
 const free=s=>s==='r'&&hat&&!hat.back&&hat.t<1.5?ez((hat.t-1.1)/.4):1;   // the hand with the helmet has no time yet
 const hair=u=>0;
 function lineDir(u,o){along(T,S.mesh,S.at.neck[S.side],Math.min(1,u+.12),o,m);along(T,S.mesh,S.at.neck[S.side],Math.max(0,u-.12),h2,m);o.sub(h2).negate().addScaledVector(ahead,.55).normalize();return o;}
 const elbowOut=(s,out=.55)=>pole.set(0,-1,0).addScaledVector(right,(s==='r'?1:-1)*out).addScaledVector(ahead,-.25);
 /* her back, her neck and her eyes: a little towards him, and she looks where he looks out */
 function pose(H,lean,turn,look,k,nod=0){
  if(lean)for(const [b,s]of [['spine_01',.3],['spine_02',.35],['spine_03',.35]])H.turn(b,right,-lean*s*k*1);
  H.at('Head',h1);h1.addScaledVector(up,.07);m.copy(look).sub(h1);const flat=Math.hypot(m.x,m.z)||1,yaw=clamp(Math.atan2(Math.sin(Math.atan2(m.x,m.z)-P.heading),Math.cos(Math.atan2(m.x,m.z)-P.heading)),-1.1,1.1),pitch=clamp(Math.atan2(m.y,flat),-.6,.5)-nod;
  for(const [b,s]of [['neck_01',.35],['Head',.65]]){H.turn(b,up,yaw*s*k);const x=yaw*(b==='Head'?1:.35)*k;h2.copy(right).applyAxisAngle(up,x);H.turn(b,h2,pitch*s*k);}
 }
 const eyeV=V(),to=V(),mid=V();
 /** Round to his other side with her, softly: from 1 to -1. */
 function swing(s,dt){S.round??=s;S.pace=(S.pace||0)+((s-S.round)*2.9-3.4*(S.pace||0))*dt;return S.round+=S.pace*dt;}
 function camera(c){
  if(S&&F.rider?.g&&!F.rider.g.visible)F.rider.g.visible=true;                       // also who rides in first person sees the two of them now
  view+=((S?1:0)-view)*(1-Math.exp(-2.6*Math.min(c.dt||.016,.1)));if(view<.004||!S&&!mid.lengthSq())return false;
  const O=W.camOrbit;if(S){const e=S.e,g=W.groundH(e.x,e.z),face=S.id==='face',eat=S.id==='treat',s=S.side,size=S.size,rub=S.id==='brush',round=rub?swing(s,Math.min(c.dt||.016,.05)):S.round=s,yaw=O?O.yaw-(S.yaw??=O.yaw-.5*(S.from=s))+.5*(round-S.from):0,r=(face?1.95:eat?2.05:rub?(G.camera.aspect>1.9?2.55:G.camera.aspect<.8?3.5:2.95):2.15)*Math.sqrt(size)*(O?clamp(O.dist/6.2,.6,1.5):1),a=(face?s*1.32:eat?s*1.22:rub?round*1.88:s*.34)+yaw,pit=clamp(O?O.pitch-.14:.12,-.05,.8);
   if(rub){const z=brush.state.z*.8+.10;S.camZ=S.camZ===undefined?z:S.camZ+(z-S.camZ)*(1-Math.exp(-1.6*Math.min(c.dt||.016,.1)));}
   const c0=toWorld(e,{x:(face||eat?0:rub?round*.30:s*.26)*size,z:(face?1.42:eat?1.46:rub?S.camZ:.86)*size});to.set(c0.x,g+(rub?1.22:eat?1.20:1.36)*Math.sqrt(size),c0.z);const w=e.heading+a;eyeV.set(to.x+Math.sin(w)*r*Math.cos(pit),to.y+.10+r*Math.sin(pit),to.z+Math.cos(w)*r*Math.cos(pit));try{W.followCamera.resolve(to,eyeV,eyeV);}catch(err){}mid.copy(to);}
  const cam=G.camera,k=ez(view),d=to.distanceTo(cam.position),look=cam.getWorldDirection(V()).multiplyScalar(d).add(cam.position);cam.position.lerp(eyeV,k);look.lerp(to,k);cam.lookAt(look);if(!S&&view<.01)mid.set(0,0,0);return true;
 }
 return {begin,change,end,tick,camera,brush,feed,hands:handsOf,can:()=>can(F.parked),level,get now(){return S?.id||null;},get state(){return S;},get coming(){return !!S?.come;}};
}
