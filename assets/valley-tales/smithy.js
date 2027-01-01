/* Bjørn's field smithy in the snow at Hollowpeak: four trunks, a roof of split shingles, a stone hearth that is never cold and an anvil
   that looks towards Frostpine. And what is made in it one night: a great iron ear. */
import {inSteps} from '../in-steps.mjs?v=1';
import {plain,spark} from './props.js?v=valley-tales-1';
export const ANVIL={x:.62,z:.42,top:.835},SMITH={x:.62,z:-.28};
/** The workshop of the houses, for whatever a tale builds of wood and stone. One for all tales. */
let shop=null;
export const workshop=G=>shop||=Promise.all([import('../homes/parts.js?v=light-1'),import('../homes/timber.js?v=2'),G.world.ranchBuilderArt.ready]).then(([p,t])=>{const X=p.createParts({G});return {X,tb:t.createTimber(X)};}).catch(e=>{shop=null;throw e;});

/** how high its floor lies: nowhere does the snow come through the slabs */
const level=(W,[x,z,ry])=>{const c=Math.cos(ry),s=Math.sin(ry);return Math.max(...[[2.1,1.5],[-2.1,1.5],[2.1,-1.5],[-2.1,-1.5]].map(([u,v])=>W.groundH(x+u*c+v*s,z-u*s+v*c)))-.015;};
const shoe=(T,r=.062)=>{const pts=[];for(let i=0;i<=16;i++){const a=(i/16*1.56-.78)*Math.PI;pts.push(new T.Vector3(Math.sin(a)*r*(1-.10*Math.abs(i/8-1)**3),Math.cos(a)*r*1.12,0));}const g=new T.TubeGeometry(new T.CatmullRomCurve3(pts),22,.0095,5,false);g.scale(1,1,.55);return g;};
function* house({X,tb},[x,z,ry]){
 const {T,Part,K,hash,wave,soft,PI}=X,y=level(X.W,[x,z,ry]),b=new Part('Hollowpeak | the smithy');b.at(x,y,z,ry);
 const steel=K.mats.steel,leather=K.mats.leather,hot=new T.MeshStandardMaterial({name:'Valley tale | glowing coal',color:'#ffb066',emissive:'#ff5a14',emissiveIntensity:1.7,roughness:.9});
 /* slabs to stand on */
 for(let i=0;i<5;i++)for(let j=0;j<4;j++)b.box(.90-.05*hash(i,j),.34,.80-.05*hash(j,i),'darkstone',(i-2)*.90+.02*hash(i*3,j),-.165+.012*hash(i,j+4),(j-1.5)*.80,[0,.03*(hash(i,j+9)-.5),0],.03);yield;
 /* the frame */
 for(const q of[-1,1])for(const s of[-1,1]){b.log([q*2.05,-.4,s*1.45],[q*2.05,2.36,s*1.45],.115,'honey');b.log([q*2.05,1.72,s*1.45],[q*1.42,2.34,s*1.45],.06,'honey',null);}
 for(const s of[-1,1])b.log([-2.45,2.42,s*1.45],[2.45,2.42,s*1.45],.11,'honey');for(const q of[-1,1]){b.log([q*2.05,2.55,-1.75],[q*2.05,2.55,1.75],.095,'honey');b.log([q*2.05,2.6,0],[q*2.05,3.62,0],.085,'honey',null);for(const s of[-1,1])b.log([q*2.05,2.62,s*1.35],[q*2.05,3.50,s*.15],.075,'honey',null);}yield;
 const roof={len:5.1,half:2.16,rise:1.18,y:2.52};tb.gable(b,{...roof,kind:'cedar',trim:'barn',seed:5,cap:false,thick:.07});yield;
 X.sheet(b,{len:5.0,half:2.14,rise:1.22,y:2.79,thick:.26,mat:'snow',ns:44,nu:22,round:.10,droop:.09,ends:.4,k:.5,lift:(s,u)=>.05*wave(s*.9,u*3)+.025*wave(s*2.3+4,u*7)-.20*Math.exp(-(((s+1.25)/.55)**2)-(((u+.35)/.34)**2)),edge:(s,q)=>.07*wave(s*.9+q*3,q)-.02});yield;
 for(const q of[-1,1])for(let i=0;i<26;i++){const t=(i+hash(i,q+2)*.8)/26,h=hash(i,q+5),l=.05+.26*h*h*h;b.put(new T.ConeGeometry(.010+.024*h,l,5,1,true),'ice',-2.5+5*t,2.44-l/2,q*2.13,[PI,0,0],null);}
 X.planks(b,4.0,2.24,.05,'dark',0,1.14,-1.50,{pitch:.19});X.planks(b,2.7,1.02,.05,'dark',-2.07,.53,-.02,{pitch:.19,ry:PI/2});b.box(.09,.06,2.8,'honey',-2.07,1.07,-.02,null,.01);yield;
 /* the hearth, its hood and the chimney */
 const hx=-1.18,hz=-.80;for(let j=0;j<3;j++)for(let i=0;i<3;i++)b.box(.46,.262,1.16+.03*hash(i,j),'darkstone',hx-.45+i*.45+(j%2?.03:-.01),.13+j*.262,hz+.01*hash(j,i),null,.028);for(const q of[-1,1]){b.box(1.42,.10,.20,'trim',hx,.83,hz+q*.52,null,.025);b.box(.20,.10,.86,'trim',hx+q*.61,.83,hz,null,.025);}
 b.box(1.04,.03,.86,'soot',hx,.80,hz,null,0);for(let i=0;i<46;i++){const a=i*2.39996,r=Math.sqrt(i/46)*.40;b.put(new T.DodecahedronGeometry(.045+.03*hash(i,2),0),i%3===1&&r<.30?hot:'soot',hx+Math.cos(a)*r*1.1,.845+.05*(1-r*2)+.02*hash(i,3),hz+Math.sin(a)*r,[i,i*2,0]);}
 {const g=new T.CylinderGeometry(.30,.86,.72,4,1,true);b.put(g,K.mats.iron,hx,1.98,hz-.08,[0,PI/4,0]);const i=new T.CylinderGeometry(.285,.845,.72,4,1,true);i.scale(-1,1,1);const n=i.index;for(let k=0;k<n.count;k+=3){const a=n.getX(k);n.setX(k,n.getX(k+1));n.setX(k+1,a);}b.put(i,'soot',hx,1.98,hz-.08,[0,PI/4,0]);b.box(1.24,.05,.05,'iron',hx,1.63,hz+.53,null,0);for(const q of[-1,1])b.box(.05,.05,1.24,'iron',hx+q*.60,1.63,hz-.08,null,0);}
 const top=X.chimney(b,hx,hz-.08,2.30,4.42,{w:.60,d:.60,mat:'darkstone',pots:0,cap:'trim'});b.ball(.36,.09,.36,'snow',hx,4.50,hz-.08,null,12);yield;
 /* bellows beside it: two boards and a folded skin */
 {const s=new T.Shape();s.moveTo(-.44,-.03);s.quadraticCurveTo(-.10,-.07,.06,-.24);s.quadraticCurveTo(.34,-.30,.42,0);s.quadraticCurveTo(.34,.30,.06,.24);s.quadraticCurveTo(-.10,.07,-.44,.03);s.closePath();const e=(d,m,y,k=1)=>{const g=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false,curveSegments:10});g.rotateX(-PI/2);g.scale(k,1,k);b.put(g,m,-.10,y,-1.02,[0,0,.05]);};e(.035,'oak',.70);e(.035,'oak',.98);for(let i=0;i<5;i++)e(.045,leather,.742+i*.047,i%2?.97:.88);b.tube([[-.50,.84,-1.02],[-.62,.84,-1.0]],.028,'iron',8);for(const q of[-.10,.20])b.box(.07,.72,.07,'dark',q,.34,-1.02);b.box(.42,.035,.05,'oak',.50,1.03,-1.02,null,.01);}yield;
 /* the anvil on its block */
 {const {x:ax,z:az}=ANVIL;b.log([ax,-.05,az],[ax,.50,az],.27,'dark','cut');b.put(new T.TorusGeometry(.276,.012,5,24),'iron',ax,.40,az,[PI/2,0,0]);b.box(.42,.07,.27,'iron',ax,.535,az,null,.014);b.box(.24,.13,.17,'iron',ax,.63,az,null,.03);b.box(.46,.115,.15,'iron',ax-.01,.752,az,null,.014);b.box(.44,.024,.138,steel,ax-.02,.820,az,null,.006);b.cyl(.012,.060,.27,'iron',ax+.35,.772,az,[0,0,-PI/2+.07],14);b.box(.03,.008,.03,'soot',ax-.18,.834,az,null,0);}
 /* shoes on the wall, tongs, a tub to cool the iron, wood for the night */
 for(let i=0;i<11;i++)b.put(shoe(T,.060+.014*hash(i,4)),i%4?'iron':steel,.02+(i%6)*.24+(i>5?.12:0),1.72-(i>5?.26:0),-1.455,[0,0,PI+.16*(hash(i,8)-.5)],null);for(let i=0;i<2;i++)b.beam([.0,1.86-i*.26,-1.46],[1.5,1.86-i*.26,-1.46],.035,.03,'honey');
 for(let i=0;i<3;i++){const u=-.42+i*.13;b.beam([u,.86,-.28+i*.03],[u-.03,.02,-.02+i*.06],.012,.012,'iron');b.beam([u+.03,.86,-.28+i*.03],[u-.06,.02,-.02+i*.06],.012,.012,'iron');}
 b.cyl(.30,.25,.50,'dark',1.62,.25,.98,null,18);for(const v of[.10,.40])b.cyl(.262+v*.1,.258+v*.1,.032,'iron',1.62,v,.98,null,18,true);b.cyl(.272,.272,.01,'soot',1.62,.488,.98,null,18);b.cyl(.262,.262,.012,K.mats.water,1.62,.492,.98,null,18);
 for(let j=0;j<4;j++)for(let i=0;i<6-j%2;i++)b.log([1.10+(i+(j%2)*.5)*.165,.10+j*.145,-1.38],[1.10+(i+(j%2)*.5)*.165,.10+j*.145,-.86],.078,i%3?'dark':'honey');
 X.lantern(b,2.05,1.72,1.74,1.1,[0,.18]);
 b.solid(4.2,2.3,.14,0,0,-1.5);b.solid(.14,1.1,2.8,-2.07,0,0);b.solid(1.4,1.6,1.2,hx,0,hz);b.solid(.6,.9,.6,ANVIL.x,0,ANVIL.z);for(const q of[-1,1])b.solid(.26,2.4,.26,q*2.05,0,1.45);b.solid(.6,.5,.6,1.62,0,.98);b.solid(1.2,.7,.7,1.5,0,-1.1);b.solid(5,.5,3.2,0,2.7,0);
 const root=yield* b.finish();root.userData.top=top;root.userData.hot=hot;return root;
}
export async function buildSmithy(G,at){
 const kit=await workshop(G),{X}=kit,{T}=X,root=await inSteps(house(kit,at)),y=level(X.W,at);
 /* everything that moves stands in its own group, in the frame of the smithy */
 const live=new T.Group();live.name='Hollowpeak | what moves in the smithy';live.position.set(at[0],y,at[1]);live.rotation.y=at[2];const own=m=>{m.onBeforeRender=()=>{};m.raycast=()=>{};m.userData.collisionIgnore=true;return m;};
 const fire=new T.Group(),flame=X.flames();fire.position.set(-1.18,.86,-.80);if(flame)for(const [w,h,d]of[[.66,.74,.05],[.48,.56,.14],[.40,.44,-.10]]){const m=own(new T.Mesh(new T.PlaneGeometry(w,h),flame));m.position.y=h/2;m.geometry.translate(0,0,d);m.renderOrder=12;m.frustumCulled=false;fire.add(m);}live.add(fire);
 /* the hammer: the grip at its origin, the head .33 m up along +y */
 const hammer=new T.Group();hammer.name='The hammer';{const grip=new T.MeshStandardMaterial({name:'Valley tale | ash handle',color:'#a5793f',roughness:.62}),steel=new T.MeshStandardMaterial({name:'Valley tale | hammer steel',color:'#54585c',roughness:.42,metalness:.75}),a=new T.Mesh(new T.CylinderGeometry(.011,.015,.36,10),grip),c=new T.Mesh(new T.BoxGeometry(.048,.048,.085),steel),d=new T.Mesh(new T.CylinderGeometry(.027,.024,.045,14),steel);a.position.y=.15;c.position.y=.33;d.rotation.x=Math.PI/2;d.position.set(0,.33,.06);for(const m of[a,c,d])hammer.add(own(plain(m)));}live.add(hammer);
 const glow=new T.MeshStandardMaterial({name:'Valley tale | glowing iron',color:'#ffb27a',emissive:'#ff4d10',emissiveIntensity:2.2,roughness:.8}),iron=own(plain(new T.Mesh(shoe(T,.066),glow)));iron.rotation.set(-Math.PI/2,0,.5);iron.position.set(ANVIL.x,ANVIL.top+.006,ANVIL.z);iron.name='A glowing shoe';live.add(iron);
 const sparks=Array.from({length:16},(_,i)=>{const s=spark(T,i%3?'#ffb24a':'#fff0c0',.03);s.visible=false;s.onBeforeRender=()=>{};s.renderOrder=13;live.add(s);return {s,v:new T.Vector3(),left:0,i};});
 const lamp=G.lampLight?.lamp(0xffa866,0,9,1.6)||null;if(lamp){lamp.position.set(-.95,1.25,-.25);live.add(lamp);}
 const c=document.createElement('canvas');c.width=c.height=64;{const x=c.getContext('2d'),g=x.createRadialGradient(32,32,2,32,32,31);g.addColorStop(0,'rgba(255,255,255,.55)');g.addColorStop(.5,'rgba(255,255,255,.22)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);}const puff=new T.CanvasTexture(c),smoke=Array.from({length:10},(_,i)=>{const m=own(new T.Sprite(new T.SpriteMaterial({name:'Valley tale | smoke',map:puff,color:'#c9ccd2',transparent:true,opacity:0,depthWrite:false})));m.userData.tale=true;m.userData.q=i/10;live.add(m);return m;});
 let clock=0;
 return {root,live,hammer,iron,glow,lamp,y,/** the slabs are higher than the snow beside them */floor(x,z){const dx=x-at[0],dz=z-at[1],c=Math.cos(at[2]),s=Math.sin(at[2]);return Math.abs(dx*c-dz*s)<2.25&&Math.abs(dx*s+dz*c)<1.6?y+.008:null;},
  /** a burst where the hammer fell */
  strike(k=1){let n=0;for(const o of sparks){if(n++>7+7*k)break;const a=o.i*2.4+clock*7,u=.7+.9*((o.i*.618+clock)%1);o.left=.30+.28*((o.i*.37)%1);o.s.position.set(ANVIL.x,ANVIL.top+.02,ANVIL.z);o.v.set(Math.cos(a)*u,1.0+1.3*((o.i*.77)%1),Math.sin(a)*u+.4);o.s.visible=true;}},
  tick(dt,night){clock+=dt;const f=1+.14*Math.sin(clock*9.3)+.09*Math.sin(clock*23.7);fire.scale.set(1,f,1);root.userData.hot.emissiveIntensity=1.5+.35*Math.sin(clock*2.1)+.2*f;glow.emissiveIntensity=1.6+.3*Math.sin(clock*1.3);if(lamp)lamp.intensity=(1.6+6.4*night)*(.82+.18*f);
   for(const o of sparks)if(o.left>0){o.left-=dt;o.v.y-=6.5*dt;o.s.position.addScaledVector(o.v,dt);o.s.scale.setScalar(.035*Math.max(.1,o.left/.5));if(o.left<=0)o.s.visible=false;}
   for(const m of smoke){const q=m.userData.q=(m.userData.q+dt*.11)%1;m.position.set(-1.18+q*q*1.9+.12*Math.sin(q*9),4.55+q*3.6,-.88+q*q*.8);m.scale.setScalar(.34+q*1.9);m.material.rotation=q*1.4+m.userData.q;m.material.opacity=.20*Math.min(1,q*6)*(1-q)*(1-.45*night);m.material.color.setScalar(.80-.52*night);}}};
}
/** A great ear of brass, for somebody who stands under a bell. Its narrow end at the height of a head, its mouth open towards +z. */
export function buildEar({X}){
 const {T,Part,PI,K}=X,b=new Part('Frostpine | the great ear'),L=1.06,R=t=>.030+.055*t+.235*Math.pow(t,3.1),prof=[];for(let i=0;i<=26;i++)prof.push([R(i/26)+.006,i/26*L]);for(let i=26;i>=0;i--)prof.push([Math.max(.012,R(i/26)-.003),i/26*L+.001]);
 const copper=new T.MeshStandardMaterial({name:'Valley tale | beaten brass',color:'#bda865',roughness:.40,metalness:.66}),horn=new Part('The great ear');horn.at(0,0,0);horn.put(new T.LatheGeometry(prof.map(p=>new T.Vector2(...p)),36),copper,0,0,0,null,'plan');horn.put(new T.TorusGeometry(R(1)+.004,.013,8,40),'brass',0,L,0,[PI/2,0,0]);horn.lathe([[.008,-.005],[.050,-.05],[.058,-.045],[.018,.008]],'brass',0,0,0,20);for(const t of[.34,.66])horn.put(new T.TorusGeometry(R(t)+.009,.010,6,26),K.mats.iron,0,t*L,0,[PI/2,0,0]);for(let i=0;i<9;i++)horn.ball(.0075,.0075,.0075,'brass',0,.10+i*.105,-(R((.10+i*.105)/L)+.006),null,6);
 const run=p=>{let r;const w=p.finish();do r=w.next();while(!r.done);return r.value;},ear=run(horn);ear.name='The great ear';
 b.log([0,-.6,0],[0,1.26,0],.085,'honey');b.box(.07,.05,.34,'iron',0,1.27,.02,null,0);for(const q of[-1,1])b.beam([q*.02,1.27,.10],[q*.10,1.50,.16],.018,.018,'iron');const post=run(b);
 return {ear,post,length:L,/** how it lies on its post: a little upwards, over the hills */seat(o){o.rotation.set(PI/2-.16,0,0);o.position.set(0,1.44,-.34);return o;}};
}
/** The bell of Frostpine: a real one, with mouldings, a yoke of oak and a clapper. Its pivot is at the origin, it swings about z. */
export function buildBell({X}){
 const {T,Part,PI,K}=X,run=b=>{const w=b.finish();let r;do r=w.next();while(!r.done);return r.value;},bronze=new T.MeshStandardMaterial({name:'Valley tale | bell bronze',color:'#b08a4e',roughness:.36,metalness:.82}),b=new Part('Frostpine | the bell');b.at(0,0,0);
 const out=[[0,-.10],[.12,-.10],[.27,-.125],[.345,-.18],[.375,-.27],[.392,-.42],[.415,-.62],[.450,-.80],[.505,-.96],[.580,-1.09],[.665,-1.19],[.700,-1.235],[.692,-1.262]],inn=[[.640,-1.235],[.560,-1.11],[.470,-.95],[.405,-.78],[.365,-.55],[.335,-.28],[.27,-.17],[0,-.15]],fine=l=>new T.CatmullRomCurve3(l.map(q=>new T.Vector3(q[0],q[1],0))).getPoints(l.length*5).map(v=>new T.Vector2(Math.max(0,v.x),v.y));
 b.put(new T.LatheGeometry([...fine(out),...fine(inn)].reverse(),72),bronze,0,0,0,null,null);for(const [r,y,t]of[[.383,-.30,.010],[.386,-.335,.006],[.452,-.805,.009],[.470,-.855,.012],[.489,-.915,.007],[.655,-1.18,.010]])b.put(new T.TorusGeometry(r,t,8,72),bronze,0,y,0,[PI/2,0,0],null);
 for(const a of[0,PI/2])b.put(new T.TorusGeometry(.085,.024,8,20,PI),bronze,0,-.11,0,[0,a,0],null);b.box(.94,.19,.17,'oak',0,.065,0,null,.02);for(const q of[-1,1]){b.box(.035,.24,.19,'iron',q*.20,.065,0,null,.004);b.cyl(.026,.026,.26,'iron',q*.56,.045,0,[0,0,PI/2],12);}
 const bell=run(b),c=new Part('Frostpine | the clapper');c.at(0,0,0);c.cyl(.016,.016,.92,'iron',0,-.50,0,null,8);c.ball(.075,.095,.075,'iron',0,-1.06,0,null,16);c.cyl(.022,.016,.12,'iron',0,-1.20,0,null,8);const clapper=run(c),f=new Part('Frostpine | the beam of the bell');f.at(0,0,0);f.box(3.0,.20,.20,'oak',0,.52,0,null,.02);for(const q of[-1,1]){f.box(.045,.52,.10,'iron',q*.66,.24,0,null,.004);f.box(.10,.05,.13,'iron',q*.66,.045,0,null,.01);}
 const hang=new T.Group();hang.name='The bell of Frostpine';const swing=new T.Group();swing.add(bell,clapper);hang.add(run(f),swing);hang.traverse(m=>{m.onBeforeRender=()=>{};m.raycast=()=>{};});return {hang,swing,bell,clapper};
}
