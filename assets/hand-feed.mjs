/* A treat from the flat hand. She stands before him and holds it out on her palm; he pricks his ears, stretches down to it,
   feels over her hand with his lips and takes it in two bites, and chews. Then she may give him another. hands-on.mjs calls
   this while it goes on; what lies on the hand is made in hand-treats.mjs. */
import {buildTreat} from './hand-treats.mjs?v=1';
import {createSteps} from './side-step.mjs?v=1';
const clamp=(v,a,b)=>v<a?a:v>b?b:v,ez=k=>{k=clamp(k,0,1);return k*k*(3-2*k);},lerp=(a,b,k)=>a+(b-a)*k;
/** One treat, in seconds: out of her pocket, on her hand; the bites count from the moment his lips are there. */
/** How far ahead of his brow his nose is while he takes something from a hand, degrees. */
const FACE=42;
export const TIMES={out:.95,feel:.55,bite:.95,chew:3.6,back:.7};
/** How his mouth goes while he chews: 0 shut … 1 open, and to the side as a horse grinds. */
export function chewAt(t){const u=t*1.55*Math.PI*2;return {open:Math.pow(.5-.5*Math.cos(u),1.4),side:Math.sin(u-.7)};}
/** Points on the skin of his lips and chin: those that go with the lip bones, thinned to about `most`. */
export function lipSkin(geometry,isLip,most=90){
 const j=geometry.attributes.skinIndex,w=geometry.attributes.skinWeight,all=[];if(!j||!w)return all;
 for(let i=0;i<j.count;i++){let k=0;if(isLip(j.getX(i)))k+=w.getX(i);if(isLip(j.getY(i)))k+=w.getY(i);if(isLip(j.getZ(i)))k+=w.getZ(i);if(isLip(j.getW(i)))k+=w.getW(i);if(k>.35)all.push(i);}
 const step=Math.max(1,all.length/most),out=[];for(let i=0;i<all.length;i+=step)out.push(all[Math.floor(i)]);return out;
}
export function createFeeding(G,{toWorld,inHis}){
 const T=G.THREE,W=G.world,F=G.onFoot,P=G.horse.player,V=()=>new T.Vector3(),L=V(),q=V(),m=V(),n=V(),f=V(),p=V(),down=new T.Vector3(0,-1,0),up=new T.Vector3(0,1,0),low=V(),v=V(),made=new Map(),skin=new WeakMap(),steps=createSteps((x,z)=>W.groundH(x,z)),spots=[V(),V()];let B=null;
 const lips=S=>S.lips||(S.lips=S.mesh.skeleton.bones.filter(b=>/lip/i.test(b.name)));
 /** between his lips, in the world */
 function mouth(S,o){const a=lips(S);o.set(0,0,0);if(!a.length)return o.copy(P.pos);for(const b of a)o.add(b.getWorldPosition(q));return o.multiplyScalar(1/a.length);}
 /** the lowest place of his mouth, in the world: her palm goes right under it */
 function under(S,o){const g=S.mesh.geometry;let a=skin.get(g);if(!a){const set=new Set();S.mesh.skeleton.bones.forEach((b,i)=>{if(/lip|chin/i.test(b.name))set.add(i);});skin.set(g,a=lipSkin(g,i=>set.has(i)));}
  o.copy(L);const q0=g.attributes.position;for(const i of a){v.fromBufferAttribute(q0,i);S.mesh.applyBoneTransform(i,v);v.applyMatrix4(S.mesh.matrixWorld);if(v.y<o.y)o.copy(v);}return o;}
 function treat(kind){let t=made.get(kind);if(!t){const g=new T.Group();g.name='A treat for him';for(const b of buildTreat(T,kind))g.add(b);g.visible=false;t={g,ready:false};made.set(kind,t);Promise.resolve(G.programWarmup?.soon?.(g,6000)).catch(()=>{}).then(()=>{t.ready=true;});}return t;}
 const api={
  get state(){return B;},treat,
  enter(S,kind){const g=W.groundH(S.e.x,S.e.z);mouth(S,L);under(S,low);const a=inHis(S.e,L.x,L.z);S.lipR=Math.hypot(a.z-S.root.z,L.y-g-S.root.y);S.lipY=low.y-g;
   B={S,kind:null,next:kind,t:0,phase:'wait',high:clamp(S.lipY*lerp(.98,.80,clamp((S.size-.6)/.32,0,1)),.58,1.32),lean:0,drop:0,px:P.pos.x,pz:P.pos.z,vx:0,vz:0,D:0,N:0,near:0,cue:null,eaten:0,push:0,jaw:0,u:0,up:0,lowest:low};steps.end();},
  leave(){if(!B)return;if(B.t0)B.t0.g.visible=false;for(const t of made.values()){t.g.visible=false;t.g.removeFromParent();}steps.end();B=null;},
  /** another one */
  give(kind){if(!B)return false;if(B.phase==='wait'||B.phase==='chew'&&B.t>1.2){B.next=kind;return true;}return false;},
  place(S){const y=clamp(B?B.high:1.1,.5,1.3)-S.root.y,r=S.lipR||.95*S.size,z=S.root.z+Math.sqrt(Math.max(.02,r*r-Math.min(r*r*.9,y*y)));return {x:-.15,z:z+.47+.27*clamp((S.lipY-1.30)/.25,0,1),h:Math.PI};},
  /** one picture; w: how he should hold himself */
  work(dt,H,{ahead,right,K,pose,elbow,spot},w){
   const S=B.S,here=!S.come&&S.k>.6;if(here)B.t+=dt;const g=W.groundH(S.e.x,S.e.z);mouth(S,L);under(S,low);n.set(L.x,low.y,L.z);if(!B.soft)B.soft=n.clone();else B.soft.lerp(n,1-Math.exp(-dt*14));
   if(B.phase==='wait'&&B.next&&here){if(B.t0)B.t0.g.visible=false;B.kind=B.next;B.next=null;B.t0=treat(B.kind);B.phase='offer';B.t=0;B.eaten=0;B.near=0;for(const b of B.t0.g.children){b.visible=true;b.scale.setScalar(1);b.position.set(0,0,0);}}
   const ph=B.phase,holding=ph==='offer'||ph==='eat';
   // where her palm is: by her pocket, then held out before him; once he is there, under his lips
   const hip=q.copy(P.pos).setY(W.groundH(P.pos.x,P.pos.z)+.93).addScaledVector(right,.21).addScaledVector(ahead,.05).clone(),lz=inHis(S.e,L.x,L.z).z,mid=toWorld(S.e,{x:0,z:lz+.05}),hold=m.set(mid.x,g+B.high-.02,mid.z).clone();
   const come=ph==='offer'?ez(1-Math.abs(low.y-(g+B.high))/.16):ph==='eat'?1:B.near;if(holding)B.near+=(come-B.near)*Math.min(1,dt*5);
   hold.lerp(q.copy(B.soft).addScaledVector(up,-.012-.0065*B.jaw).addScaledVector(ahead,-.062+.045*B.push),B.near);
   B.push+=((ph==='eat'&&B.eaten===1?1:0)-B.push)*(1-Math.exp(-dt*5));      // what is left on her palm comes under his lips too
   // out of her pocket and back again, from wherever the hand is just now
   if(holding){B.held=(B.held||V()).copy(hold);}else if(B.held)hold.copy(B.held);
   B.u=clamp(B.u+dt*(holding?1/TIMES.out:-1/TIMES.back),0,1);const out=ez(B.u);if(!B.u&&!holding){B.near=0;B.push=0;}
   p.copy(hip).lerp(hold,out);p.y+=.05*Math.sin(Math.PI*out);
   // he comes to it: down until his lips are over her hand, his nose a little forward
   const want=holding&&(ph==='eat'||B.t>.35);if(want){const e=low.y-(g+B.high);B.D=clamp(B.D+clamp(e*120,-38,38)*dt,-6,62);}else B.D+=(( ph==='chew'?10:4)-B.D)*(1-Math.exp(-dt*1.7));
   // his nose goes forward to it, not to his chest: how steep his face stands, 0 = upright, + = nose ahead
   const [brow,nose]=spots;spot(S.at.brow,brow);spot(S.at.nose,nose);nose.sub(brow);B.slope=Math.atan2(-(nose.x*ahead.x+nose.z*ahead.z),-nose.y)*180/Math.PI;
   if(want)B.N=clamp(B.N+clamp((B.slope-FACE)*2.4,-46,46)*dt,-62,8);else B.N+=(-.3*Math.max(0,B.D)-B.N)*(1-Math.exp(-dt*2.2));
   let lip=0,side=0,nod=0,jaw=0;
   if(ph==='offer'&&B.t>TIMES.out&&Math.abs(low.y-(g+B.high))<.045){B.phase='eat';B.t=0;B.cue='sniff';}
   else if(ph==='eat'){
    const feel=ez(B.t/.2);lip=(.010+.010*Math.sin(B.t*21))*feel;nod=1.2*Math.sin(B.t*12)*feel;jaw=(.9+.9*Math.sin(B.t*21+1))*feel;
    for(let i=0;i<2;i++){const o=B.t0.g.children[i],u=(B.t-TIMES.feel-i*TIMES.bite)/.26;if(u>-.9&&u<1.6)jaw=Math.max(jaw,4.6*Math.exp(-((u-.1)**2)*4));if(u<=0)continue;if(B.eaten===i){B.eaten=i+1;B.cue=i?'crunch':'first';}if(u>=1)o.visible=false;else{const k=ez(u);o.scale.setScalar(1-.55*k);o.position.set(.035*k,.030*k,0);}}
    if(B.t>TIMES.feel+2*TIMES.bite-.35){B.phase='chew';B.t=0;}
   }else if(ph==='chew'){const c=chewAt(B.t),fade=ez(B.t/.3)*ez((TIMES.chew-B.t)/.5);jaw=2.1*c.open*fade;side=3.4*c.side*fade;lip=.004*c.open*fade;nod=.7*c.open*fade;const was=B.beat||0;B.beat=Math.floor(B.t*1.55);if(B.beat!==was&&B.t<TIMES.chew-.4)B.cue='chew';if(B.t>TIMES.chew){B.phase='wait';B.t=0;B.fed=(B.fed||0)+1;}}
   B.jaw+=(jaw-B.jaw)*(1-Math.exp(-dt*30));      // her hand gives way when he opens his mouth
   Object.assign(w,{down:B.D,nod:B.N+nod,yaw:side*.12,tip:side*.2,grind:side,jaw,ears:ph==='chew'?6+6*Math.sin(B.t*.9):holding?17:12,lids:ph==='chew'?.22*ez(B.t/.8):ph==='eat'?.12:0,lip:0,chew:lip});
   // her body: she leans to him a little and looks at what he does
   const ivx=(P.pos.x-B.px)/Math.max(dt,.004),ivz=(P.pos.z-B.pz)/Math.max(dt,.004);B.px=P.pos.x;B.pz=P.pos.z;B.vx+=(ivx-B.vx)*Math.min(1,dt*10);B.vz+=(ivz-B.vz)*Math.min(1,dt*10);
   if(K>.02){if(!steps.started){H.at('foot_l',nose);H.at('foot_r',brow);steps.begin(nose,brow);nose.add(brow).multiplyScalar(.5).sub(P.pos);B.under=clamp(nose.x*ahead.x+nose.z*ahead.z,-.15,.08)-.02;}steps.tick(dt,{x:P.pos.x+ahead.x*B.under,z:P.pos.z+ahead.z*B.under,fx:ahead.x,fz:ahead.z,rx:right.x,rz:right.z,vx:B.vx,vz:B.vz});}
   const deep=clamp((1.0-B.high)*1.0,0,.20)*(holding?1:.35);B.drop+=(deep-B.drop)*(1-Math.exp(-dt*2.6));if(!holding){B.up+=(((B.high<.95?.16:.03)-B.lean)*2.4-B.up)*(1-Math.exp(-dt*7));B.lean+=B.up*dt;}else B.up=0;
   H.stand(F.rider.g,{drop:B.drop,back:B.lean*.24,tilt:B.lean*.55,ahead,right,feet:steps.feet,k:K,knee:.99,round:.012});S.lean=B.lean*.55;
   const look=q.copy(L).addScaledVector(ahead,.05).addScaledVector(up,holding?-.02:.14).clone();pose(H,S.lean,0,look,K);
   n.copy(down);f.copy(ahead).addScaledVector(right,-.10*out).addScaledVector(up,.02-.30*out);      // the hand quite flat, no finger up
   const arm=K;if(arm>.01&&B.u>0){H.reach('r',{p,n,f,k:arm*ez(B.u*2.4),off:-.012,curl:-.20+.55*(1-out),spread:.012,soft:.03,pole:elbow('r',.35)});
    if(here&&out>.6){const short=B.miss=H.short('r',p,n,f);if(holding)B.lean=clamp(B.lean+clamp(short+.035,-.08,.16)*3.2*dt,.05,.12+clamp((1.08-B.high)*2.0,0,.75));if(short>-.015||short<-.13){const me=inHis(S.e,P.pos.x,P.pos.z),to=toWorld(S.e,{x:me.x,z:Math.max(lz+.17,me.z-clamp(short+.05,-.1,.1))});F.slide({x:to.x,z:to.z,soft:.38});}}}
   // the treat lies on her palm
   if(B.t0){const o=B.t0.g,bone=H.bones.hand_r,h=H.made.r;if(o.parent!==bone){bone.add(o);const s=bone.getWorldScale(q).x;o.scale.setScalar(1/s);o.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(h.f,h.palm,V().crossVectors(h.f,h.palm)));o.position.copy(h.f).multiplyScalar(h.long*.80).addScaledVector(h.palm,.017/s);}o.visible=B.t0.ready&&holding&&out>.22;}
   return B;
  }};
 return api;
}
