/* The old horse pump of the Ochre Reach: a post with two long arms, and whoever walks round it lifts water. It is from the time before
   the wind wheel, and it still works. Beside it, in the end, stands a sign. */
import {inSteps} from '../in-steps.mjs?v=1';
import {workshop} from './smithy.js?v=light-1';
import {plain} from './props.js?v=valley-tales-1';
/** Where a horse walks (metres from the post), how far ahead of its middle the arm lies, and how high. */
export const WALK={ring:3.7,lead:.257,high:1.10,arm:4.5};
const TURNS=3;   // strokes of the pump in one round
export async function buildPump(G,{pump:[x,z],well:[wx,wz,wa],tank:[tx,tz],sign:[sx,sz,sa]}){
 const kit=await workshop(G),{X}=kit,{T,Part,K,hash,wave,soft,PI,H}=X,y=H(x,z),leather=K.mats.leather,root=new T.Group(),grey=X.wood('weathered grey','#a08a70',9.5,.7);root.name='Ochre Reach | the horse pump';
 const away=Math.hypot(wx-x,wz-z),dir=Math.atan2(wx-x,wz-z);
 function* still(){
  /* the ring of stones round the foot of the post, and planks over the rod that runs to the well */
  const b=new Part('Ochre Reach | the foot of the pump');b.at(x,y,z);
  for(let j=0;j<2;j++)for(let i=0;i<15;i++){const a=(i+j*.5)/15*PI*2;b.box(.36+.03*hash(i,j),.20,.26,'stone',Math.sin(a)*(.80-.05*j),.08+j*.19,Math.cos(a)*(.80-.05*j),[0,a+.04*(hash(i,j+3)-.5),0],.035);}b.cyl(.66,.66,.05,'dark',0,.30,0,null,26);b.cyl(.30,.34,.16,'iron',0,.40,0,null,24);for(let i=0;i<8;i++){const a=i/8*PI*2;b.cyl(.026,.026,.05,'iron',Math.sin(a)*.27,.49,Math.cos(a)*.27,null,8);}yield;
  b.at(x,y,z,dir);const n=Math.floor((away-1.7)/.21);for(let i=0;i<n;i++){const u=1.02+i*.21;b.box(.66+.05*hash(i,1),.05,.195,grey,.02*(hash(i,2)-.5),.022+.006*hash(i,3),u,[0,.03*(hash(i,4)-.5),0],.006);}yield;
  /* the well: a low wall, a lid of boards, and the pump on it */
  b.at(wx,H(wx,wz),wz,wa);for(let j=0;j<3;j++)for(let i=0;i<12;i++){const a=(i+j*.5)/12*PI*2;b.box(.35+.02*hash(i,j),.19,.24,'stone',Math.sin(a)*.62,.07+j*.185,Math.cos(a)*.62,[0,a+.05*(hash(i,j+5)-.5),0],.035);}for(let i=0;i<7;i++){const u=-.60+i*.20,l=2*Math.sqrt(Math.max(.05,.70*.70-u*u));b.box(.19,.045,l,grey,u,.565,0,null,.006);}
  b.box(.27,1.18,.27,'oak',0,1.17,-.10,null,.02);for(const v of[.72,1.20,1.66])b.box(.295,.035,.295,'iron',0,v,-.10,null,.004);b.cyl(.052,.052,.40,'iron',0,1.44,.20,[PI/2,0,0],16);b.put(new T.TorusGeometry(.05,.016,8,16,PI/2),'iron',0,1.39,.40,[0,PI/2,0],null);for(const q of[-1,1])b.box(.035,.34,.10,'iron',q*.10,1.90,-.10,null,.004);yield;
  /* the flume: half a trunk, hollowed out, on two forked legs */
  const X0=wx+Math.sin(wa)*.38,Z0=wz+Math.cos(wa)*.38,len=Math.hypot(tx-X0,tz-Z0)-.10,fa=Math.atan2(tx-X0,tz-Z0);b.at(X0,H(wx,wz),Z0,fa);const g=new T.CylinderGeometry(.115,.10,len,16,1,true,-PI/2,PI);g.rotateX(PI/2);b.put(g,grey,0,1.205,len/2,[.035,0,0],null);const inn=new T.CylinderGeometry(.088,.075,len,14,1,true,-PI/2,PI);inn.rotateX(PI/2);{const q=inn.index;for(let k=0;k<q.count;k+=3){const a=q.getX(k);q.setX(k,q.getX(k+1));q.setX(k+1,a);}for(let k=0;k<inn.attributes.normal.count;k++)inn.attributes.normal.setXYZ(k,-inn.attributes.normal.getX(k),-inn.attributes.normal.getY(k),-inn.attributes.normal.getZ(k));}b.put(inn,'dark',0,1.21,len/2,[.035,0,0],null);
  for(const q of[-1,1])b.box(.024,.022,len,grey,q*.10,1.205,len/2,[.035,0,0],.004);for(const v of[.42,len-.62])for(const q of[-1,1])b.beam([q*.24,-.15,v],[-q*.07,1.16,v],.055,.055,'dark');
  b.solid(1.3,.62,1.3,0,0,-.38);b.solid(.3,1.9,.3,0,0,-.48);yield;
  const r=yield* b.finish();root.add(r);r.userData.flume={x0:X0,z0:Z0,len,fa};
  /* the sign */
  const s=new Part('Ochre Reach | the sign');s.at(sx,H(sx,sz),sz,sa);for(const q of[-1,1])s.log([q*.62,-.4,-.05],[q*.62,1.66,-.05],.05,'dark');s.box(1.62,.34,.045,'oak',0,1.36,0,[0,0,.012],.008);s.box(1.62,.32,.045,'oak',0,1.00,0,[0,0,-.01],.008);X.words(s,'NOT FOR SALE',1.44,.27,0,1.36,.026,0,'#3c2013',700);X.words(s,'Ask the wind',1.10,.24,0,1.00,.026,0,'#3c2013',600);s.solid(1.4,1.6,.12,0,0,0);const sign=yield* s.finish();sign.visible=false;root.add(sign);root.userData.sign=sign;
 }
 await inSteps(still());const rotor=new T.Group(),arms=await inSteps((function*(){
  const b=new Part('Ochre Reach | post and arms'),h=WALK.high;b.at(0,0,0);b.cyl(.15,.175,1.72,'oak',0,1.28,0,null,8);for(const v of[.56,.94,1.28,2.02])b.cyl(.185,.185,.05,'iron',0,v,0,null,20);b.ball(.16,.09,.16,'iron',0,2.13,0,null,16);
  for(const q of[-1,1]){b.box(.135,.155,WALK.arm-.1,'oak',0,h,q*(WALK.arm+.1)/2,null,.022);b.beam([0,2.02,q*.15],[0,h+.08,q*2.75],.026,.026,'iron');b.box(.155,.175,.07,'iron',0,h,q*2.75,null,.004);b.box(.155,.175,.05,'iron',0,h,q*(WALK.arm-.06),null,.004);
   const P=[];for(let i=0;i<=14;i++)P.push(new T.Vector2(i===0||i===14?.07:.122+.014*Math.sin(i/14*PI),(i/14-.5)*1.16));b.put(new T.LatheGeometry(P,18),leather,0,h,q*WALK.ring,[PI/2,0,0],null);for(const v of[-.45,-.15,.15,.45])b.put(new T.TorusGeometry(.134,.010,6,20),'dark',0,h,q*WALK.ring+v,null,null);yield;}
  return yield* b.finish();})());
 const beam=await inSteps((function*(){const b=new Part('Ochre Reach | the lever');b.at(0,0,0);b.box(.075,.10,1.50,'oak',0,0,-.10,null,.012);for(const v of[-.74,0,.56])b.box(.09,.115,.05,'iron',0,0,v,null,.004);return yield* b.finish();})());
 rotor.name='Ochre Reach | the turning post';rotor.add(arms);rotor.position.set(x,y,z);root.add(rotor);
 /* what goes up and down */
 const F=root.children[0].userData.flume,fy=H(wx,wz),rocker=new T.Group(),iron=K.mats.iron,bar=(w,h,d,m)=>plain(new T.Mesh(new T.BoxGeometry(w,h,d),m)),lever=new T.Group(),rod=bar(.026,1.0,.026,iron),far=bar(.03,1.5,.03,iron);rocker.position.set(wx-Math.sin(wa)*.10,fy+2.0,wz-Math.cos(wa)*.10);rocker.rotation.y=wa;lever.add(beam);rocker.add(lever,rod,far);rod.position.z=.0;far.position.z=-.74;root.add(rocker);
 const wet=new T.MeshStandardMaterial({name:'Valley tale | running water',color:'#8fbfcb',roughness:.22,metalness:0,transparent:true,opacity:.56,depthWrite:false,side:T.DoubleSide}),flow=new T.Group(),spout=new T.Mesh(new T.CylinderGeometry(.034,.045,.17,10,1,true),wet),run=new T.Mesh(new T.PlaneGeometry(.13,F.len-.04,1,1).rotateX(-PI/2),wet),fall=new T.Mesh(new T.CylinderGeometry(.045,.028,1,10,1,true),wet),rings=[0,1].map(()=>new T.Mesh(new T.RingGeometry(.80,1,28).rotateX(-PI/2),new T.MeshBasicMaterial({name:'Valley tale | rings on the water',color:'#e4f6fa',transparent:true,opacity:0,depthWrite:false})));
 spout.position.set(wx+Math.sin(wa)*.43,fy+1.30,wz+Math.cos(wa)*.43);run.position.set(F.x0+Math.sin(F.fa)*F.len/2,fy+1.165,F.z0+Math.cos(F.fa)*F.len/2);run.rotation.set(.035,F.fa,0,'YXZ');const end=[F.x0+Math.sin(F.fa)*(F.len+.05),F.z0+Math.cos(F.fa)*(F.len+.05)],top=fy+1.13,low=H(tx,tz)+.73;fall.position.set(end[0],(top+low)/2,end[1]);fall.scale.y=top-low;rings.forEach(r=>r.position.set(end[0]+Math.sin(F.fa)*.02,low+.012,end[1]+Math.cos(F.fa)*.02));flow.add(spout,run,fall,...rings);flow.visible=false;root.add(flow);
 for(const o of[rocker,rotor,flow])o.traverse(m=>{m.onBeforeRender=()=>{};m.raycast=()=>{};m.userData.collisionIgnore=true;});for(const m of[spout,run,fall,...rings]){m.renderOrder=6;m.castShadow=false;}
 /* ground that hooves have trodden for eleven years */
 const worn=X.ground({x0:x-6,z0:z-6,x1:x+6,z1:z+6,step:.5,name:'the round of the pump',map:'dry-ground/sandy_gravel_02_diff_1k.jpg',k:2.2,color:'#8f6248',gain:1.2,own:.3,shape:(a,c)=>{const r=Math.hypot(a-x,c-z)+.16*wave(a*1.3,c*1.1);return soft(2.5,3.15,r)*(1-soft(4.25,5.1,r))*.85;}});root.add(worn);
 let turn=0,wetness=0,clock=0;
 return {root,rotor,sign:root.userData.sign,y,flow,get turn(){return turn;},
  /** the arm of the horse points at this angle (Math.atan2(x,z)) */
  set(a){turn=a;rotor.rotation.y=a;},
  /** v: how fast it is walked round, metres a second */
  tick(dt,v){clock+=dt;const k=turn*TURNS,up=Math.sin(k);rocker.rotation.x=0;lever.rotation.x=up*.20;rod.position.y=-.42-up*.02;far.position.y=-.75+up*.148;far.position.z=-.74;
   wetness+=((v>.25?1:0)-wetness)*(1-Math.exp(-dt*(v>.25?1.1:.75)));flow.visible=wetness>.03;if(!flow.visible)return;const puls=.72+.28*Math.max(0,Math.sin(k+.6));spout.scale.set(wetness*puls,1,wetness*puls);run.scale.x=.5+.5*wetness;fall.scale.x=fall.scale.z=wetness*(.75+.25*puls);wet.opacity=.56*Math.min(1,wetness*1.6);rings.forEach((r,i)=>{const q=(clock*.9+i*.5)%1;r.scale.setScalar(.05+.34*q);r.material.opacity=.55*wetness*(1-q);});},
  get wet(){return wetness;}};
}
