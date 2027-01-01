/* Playing at the little fair. She stands where one stands at a stall, holds in her own hand what is thrown, fished or measured with, and the
   picture looks over her shoulder. Point, hold, let go: the same three things everywhere, with a mouse, a finger or the keys. What counts is
   in throw.mjs, ducks.mjs and pony.mjs; here is only what one sees and hears. A player's right hand side is called rx: in the frame of a stall
   that is the negative x (build.js). */
import * as K from './plan.mjs?v=1';
import {strength,drift,SHOE,RING,TABLE,BOTTLES,throwShoe,throwRing,best,rests} from './throw.mjs?v=1';
import {createDucks,HOOK} from './ducks.mjs?v=1';
import * as Y from './pony.mjs?v=1';
import {shoeShape,ringShape,bottleShape,duckShape,waterShape,DUCKS,SCALE,dialAngle} from './build.js?v=1';
import {skinAt} from '../hand-touch.mjs?v=lead-1';
import {createPad} from './ui.js?v=1';
import {createSounds} from './sounds.mjs?v=1';
const PI=Math.PI,cl=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,ease=t=>{t=cl(t,0,1);return t*t*(3-2*t);};
const VIEW={shoes:{eye:[.66,1.76,-2.15],look:[-.02,.56,6.4],fov:36},rings:{eye:[.50,1.66,-1.0],look:[-.06,.90,2.25],fov:37},ducks:{eye:[.50,2.02,-.46],look:[.06,.79,1.05],fov:46},pony:{eye:[.42,1.46,-2.15],look:[-.30,1.04,2.25],fov:45}};
const HINT={shoes:['Point at the iron stake, hold, and let go when the ring is filled up to the mark.','Hold the mouse button, a finger or the space bar. Arrow keys point.'],rings:['Point at a bottle. Hold, and let go: the three marks are the three rows.','The golden bottle counts most.'],ducks:['Lead the hook over a ring, wait until it hangs still, and hold to let it down.','Red counts one, blue two, gold three.'],pony:['','']};
const SAY={ringer:['A ringer!'],leaner:['It leans on the stake!'],close:['Close!'],short:['Too short'],long:['Too far'],table:['Beside it'],ground:['On the grass'],on:['Round the neck!']};

export function createGame({G,fair,kit,onDone}){
 const {X,Q}=kit,{T,K:B}=X,W=G.world,H=G.horse,P=H.player,F=G.onFoot,V=()=>new T.Vector3(),sound=createSounds(G),scene=G.scene;
 const own=(m,shadow=true,cull=true)=>{m.onBeforeRender=()=>{};m.raycast=()=>{};m.userData.collisionIgnore=true;m.castShadow=shadow;m.receiveShadow=true;m.frustumCulled=cull;return m;};
 const frames={},stock={};for(const id of K.IDS){const g=new T.Group(),m=fair.made[id];g.name='Fair | what moves at '+id;g.position.set(m.x,m.y,m.z);g.rotation.y=m.ry;scene.add(g);g.updateMatrixWorld(true);frames[id]=g;}
 const iron=B.mats.iron,steel=B.mats.steel,wood=new T.MeshStandardMaterial({name:'Fair | turned ash',color:'#d8ac6a',roughness:.48}),paint=c=>new T.MeshStandardMaterial({name:'Fair | paint '+c,color:c,roughness:.42});
 const put=(o,rx,y,z)=>o.position.set(-rx,y,z),world=(id,rx,y,z,o=V())=>o.set(-rx,y,z).applyMatrix4(frames[id].matrixWorld),turnTo=(id,rx,y,z,o)=>o.set(-rx,y,z).transformDirection(frames[id].matrixWorld);

 /* ---- what lies about ---- */
 {const g=shoeShape(T);stock.shoes=Array.from({length:K.STALLS.shoes.tries},(_,i)=>{const m=own(new T.Mesh(g,i%2?steel:iron));m.visible=false;frames.shoes.add(m);return m;});}
 {const g=ringShape(T);stock.rings=Array.from({length:K.STALLS.rings.tries},(_,i)=>{const m=own(new T.Mesh(g,i%2?paint('#b3392d'):wood));m.visible=false;frames.rings.add(m);return m;});
  const glass=(c,o=.80)=>new T.MeshPhysicalMaterial({name:'Fair | bottle glass',color:c,roughness:.07,metalness:0,transparent:true,opacity:o,clearcoat:1,clearcoatRoughness:.05,envMapIntensity:1.5}),G1=glass('#2c6a46'),G2=glass('#7a4a1e'),G3=glass('#2f5f86'),gold=new T.MeshPhysicalMaterial({name:'Fair | golden bottle',color:'#e0ac3a',roughness:.16,metalness:.9,clearcoat:.6}),cork=new T.MeshStandardMaterial({name:'Fair | cork',color:'#b98b58',roughness:.9}),shapes={};
  // While nobody plays, the bottles are a few joined pieces; each stands by itself only in a game.
  const play=stock.play=new T.Group(),rest=stock.rest=new T.Group(),joined=new Map(),join=(m,x,y,z)=>{const g=m.geometry.clone();g.translate(-x,y,z);if(!joined.has(m.material))joined.set(m.material,[]);joined.get(m.material).push(g);};play.visible=false;frames.rings.add(play,rest);
  for(const b of BOTTLES){const s=shapes[b.tall]||=bottleShape(T,b.tall),m=own(new T.Mesh(s,b.gold?gold:[G1,G2,G3][b.row]));put(m,b.x,TABLE.top,b.z);m.renderOrder=3;play.add(m);join(m,b.x,TABLE.top,b.z);const c=own(new T.Mesh(stock.cork||=new T.CylinderGeometry(.0115,.0105,.020,12),cork));put(c,b.x,TABLE.top+b.tall+.004,b.z);play.add(c);join(c,b.x,TABLE.top+b.tall+.004,b.z);}
  for(const [mat,list] of joined){const m=new T.Mesh(Q.merge(list),mat);m.name='Fair | bottles at rest';m.castShadow=m.receiveShadow=true;m.raycast=()=>{};m.userData.collisionIgnore=true;if(mat.transparent)m.renderOrder=3;rest.add(m);}}
 {const tip=own(new T.Mesh(new T.CylinderGeometry(.0035,.010,1,8),B.mats.oak)),line=own(new T.Mesh(new T.CylinderGeometry(.0016,.0016,1,5),new T.MeshStandardMaterial({name:'Fair | string',color:'#efe6d0',roughness:.9})),false),hook=own(new T.Mesh(new T.TorusGeometry(.015,.0028,7,18,PI*1.45),steel));hook.geometry.rotateZ(-PI*.95);for(const m of[tip,line,hook]){m.visible=false;frames.ducks.add(m);}stock.rod={tip,line,hook};
  {const n=128,c=document.createElement('canvas');c.width=c.height=n;const q=c.getContext('2d'),d=q.createImageData(n,n),h=(x,y)=>{const a=x/n*2*PI,b=y/n*2*PI;return Math.sin(a*2+Math.sin(b*3)*.8)+.7*Math.sin(b*4+Math.sin(a*3)*1.1)+.5*Math.sin(a*5+b*3)+.35*Math.sin(a*7-b*6);};for(let y=0;y<n;y++)for(let x=0;x<n;x++){const k=(y*n+x)*4;d.data[k]=128-34*(h(x+1,y)-h(x-1,y))*2.2;d.data[k+1]=128-34*(h(x,y+1)-h(x,y-1))*2.2;d.data[k+2]=236;d.data[k+3]=255;}q.putImageData(d,0,0);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;
   const w=own(new T.Mesh(waterShape(T),new T.MeshPhysicalMaterial({name:'Fair | trough water',color:'#3a6f74',roughness:.07,metalness:0,transparent:true,opacity:.62,normalMap:t,normalScale:new T.Vector2(.55,.55),envMapIntensity:.9,side:T.DoubleSide,depthWrite:false})),false);w.position.set(0,DUCKS.y,DUCKS.z);w.renderOrder=2;frames.ducks.add(w);stock.water=t;}
  const kinds=new Map();stock.ducks=createDucks().ducks.map(a=>{let f=kinds.get(a.k.col);if(!f)kinds.set(a.k.col,f={one:duckShape(T,Q,a.k),n:0});const g=new T.Object3D();g.flock=f;g.row=f.n++;return g;});
  for(const f of kinds.values()){const m=f.mesh=own(new T.InstancedMesh(f.one.geometry,f.one.material,f.n));m.name=f.one.name;m.boundingSphere=new T.Sphere(new T.Vector3(0,DUCKS.y,DUCKS.z),1.6);m.instanceMatrix.setUsage(T.DynamicDrawUsage);frames.ducks.add(m);}}
 {const n=own(new T.Mesh(new T.ShapeGeometry(new T.Shape([[-.012,-.10],[.012,-.10],[.005,SCALE.dial.r*.82],[0,SCALE.dial.r*.88],[-.005,SCALE.dial.r*.82]].map(p=>new T.Vector2(...p)))),paint('#a5281e')),false);n.material.side=T.DoubleSide;const D=SCALE.dial;n.position.set(D.x,D.y,D.z-.072);n.rotation.z=dialAngle(0);frames.pony.add(n);const c=own(new T.Mesh(new T.CylinderGeometry(.026,.026,.02,20),B.mats.brass));c.rotation.x=PI/2;c.position.set(D.x,D.y,D.z-.078);frames.pony.add(c);stock.needle=n;
  const t=document.createElement('canvas');t.width=512;t.height=32;const q=t.getContext('2d');q.fillStyle='#f0c52c';q.fillRect(0,0,512,32);q.fillStyle='#2a2013';for(let i=0;i<50;i++)q.fillRect(i*10.24,0,i%10?1.6:3.4,i%10?(i%5?9:14):32);const tex=new T.CanvasTexture(t);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=T.RepeatWrapping;tex.anisotropy=8;const m=new T.MeshStandardMaterial({name:'Fair | tape',map:tex,roughness:.55,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6});
  const strip=n=>{const g=new T.BufferGeometry(),I=[];g.setAttribute('position',new T.BufferAttribute(new Float32Array((n+1)*6),3));g.setAttribute('uv',new T.BufferAttribute(new Float32Array((n+1)*4),2));for(let i=0;i<n;i++)I.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);g.setIndex(I);const o=own(new T.Mesh(g,m),true,false);o.visible=false;frames.pony.add(o);return o;};stock.round=strip(40);stock.long=strip(18);}
 /** everything as it lies there when nobody plays: the ducks swim on */
 const idle=createDucks({sec:1e9});

 /* ---- one game ---- */
 let now=null,last=null,clock=0;const pad=createPad({onStop:()=>leave(),onSay:n=>said(n)});
 const cast=new T.Raycaster(),ndc=new T.Vector2(),ray=new T.Ray(),inv=new T.Matrix4(),hitAt=V(),plane=new T.Plane();
 /** where the pointer meets a level (y=…) or an upright (z=…) sheet of the stall: [rx,y,z] */
 function point(id,axis,at){ndc.set(pad.x,pad.y);cast.setFromCamera(ndc,G.camera);inv.copy(frames[id].matrixWorld).invert();ray.copy(cast.ray).applyMatrix4(inv);plane.normal.set(0,axis==='y'?1:0,axis==='z'?1:0);plane.constant=-at;return ray.intersectPlane(plane,hitAt)?[-hitAt.x,hitAt.y,hitAt.z]:null;}
 const screen=(id,rx,y,z)=>{const v=world(id,rx,y,z).project(G.camera);return[v.x*.5+.5,.5-v.y*.5];};
 function play(id){if(now||!K.STALLS[id])return false;const m=fair.made[id],inside=P.pos.x-m.x,inz=P.pos.z-m.z,c=Math.cos(m.ry),s=Math.sin(m.ry),lx=inside*c-inz*s,lz=inside*s+inz*c,at=(rx,z)=>{const v=world(id,rx,0,z);return{x:v.x,z:v.z};},way=lz>.35&&id!=='pony'?[at(lx<0?2.9:-2.9,-.5)]:[],side=id==='pony'?[-1.38,.16,-.56]:[0,0,0],p=at(side[0],side[1]),spot={stand:true,x:p.x,z:p.z,h:m.ry+side[2],floor:W.groundH(p.x,p.z),seat:.45,way};
  if(!F.sit(spot)){G.toast?.('Come a little nearer first.');return false;}const e=F.parked;if(e&&Math.hypot(e.x-p.x,e.z-p.z)<9&&fair.tie)F.lead?.({path:[{x:fair.tie[0],z:fair.tie[1]}],h:fair.tie[2]});
  now={id,spot,phase:'walk',t:0,k:0,hand:0,points:0,left:K.STALLS[id].tries||0,cam:null,throws:[],taken:Array(BOTTLES.length).fill(0),look:0};if(id==='ducks'){now.D=createDucks({sec:K.STALLS.ducks.sec});now.rod=0;}if(id==='pony'){now.n=(K.clean(G.save.fresh()?.fair).best.pony*7+(play.round=(play.round||0)+1))%16;now.three=Y.three(now.n);now.i=0;bring(0);}
  for(const o of stock.shoes)o.visible=false;for(const o of stock.rings)o.visible=false;pad.open(K.STALLS[id].name);pad.tries(now.left,K.STALLS[id].tries||0);pad.time(id==='ducks'?K.STALLS.ducks.sec:null);pad.sum(0);pad.hint(HINT[id][0]);pad.noDot();G.run('fair',{on:true,id});return true;}
 function leave(quiet){if(!now)return;const n=now;now=null;pad.card(null);pad.close();if(n.H){n.H.letGo();last=n.H;}if(F.sitting===n.spot)F.standUp(true);for(const q of ponies)away(q);ponies=[];stock.round.visible=stock.long.visible=false;stock.rod.tip.visible=stock.rod.line.visible=stock.rod.hook.visible=false;if(n.cam){G.camera.fov=n.cam.fov;G.camera.updateProjectionMatrix();}G.followCam?.reset?.();G.run('fair',{on:false,id:n.id});if(!quiet)G.sWood?.();}
 function finish(){const n=now;if(!n||n.phase==='over')return;n.phase='over';n.t=0;}

 /* ---- her hand ---- */
 const shoulder=V(),grip=V(),nrm=V(),fin=V(),pole=V(),tmp=V(),qa=new T.Quaternion(),basis=new T.Matrix4(),fq=new T.Quaternion();
 /** the right hand at [rx,y,z] of the stall, the palm looking along `palm`, the fingers along `to`; what it holds lies in it. `at` is
  * changed to where the hand really is: an arm is only so long */
 function hold(at,palm,to,{curl=.95,k=1,off=-.012,elbow=[.55,-.8,-.25],lean=0}={}){const R=F.rider,hands=G.hands?.hands?.(),n=now;if(!R||!hands)return;n.H=hands;const id=n.id;turnTo(id,1,0,0,tmp);if(lean){hands.turn('spine_01',tmp,-lean*.5);hands.turn('spine_03',tmp,-lean*.4);hands.turn('Head',tmp,-lean*.3);}
  world(id,...at,grip);turnTo(id,-palm[0],-palm[1],-palm[2],nrm);turnTo(id,...to,fin);turnTo(id,...elbow,pole).normalize();
  for(let i=0;i<2;i++){const far=hands.short('r',grip,nrm,fin)+.022;if(far>0)grip.addScaledVector(hands.at('upperarm_r',tmp).sub(grip).normalize(),far);}hands.reach('r',{p:grip,n:nrm,f:fin,k:k*ease(n.hand),curl,off,pole,spread:.02,grip:1});
  inv.copy(frames[id].matrixWorld).invert();tmp.copy(grip).applyMatrix4(inv);at[0]=-tmp.x;at[1]=tmp.y;at[2]=tmp.z;}
 function body(dt,fn){const R=F.rider,hands=G.hands?.hands?.();if(!R||!hands)return;hands.settle(dt,R.g);hands.fresh();now.hand=Math.min(1,now.hand+dt*3);fn();hands.done();R.settleHair?.();}
 /** what is held, in the frame of its stall: flat in the palm */
 function carry(mesh,at,palm,to,out=.045,up=.016){const p=[at[0]+to[0]*out+palm[0]*up,at[1]+to[1]*out+palm[1]*up,at[2]+to[2]*out+palm[2]*up];put(mesh,...p);const y=tmp.set(-palm[0],palm[1],palm[2]).normalize(),z=V().set(-to[0],to[1],to[2]);z.addScaledVector(y,-z.dot(y)).normalize();basis.makeBasis(V().crossVectors(y,z),y,z);mesh.quaternion.setFromRotationMatrix(basis);}

 /* ---- shoes and rings ---- */
 const ARM={shoes:{rest:[.24,.90,.20],back:[.30,.80,-.40]},rings:{rest:[.22,1.02,.26],back:[.30,.92,-.22]}};
 const quad=(a,b,c,t)=>a.map((v,i)=>mix(mix(v,b[i],t),mix(b[i],c[i],t),t));
 function toss(dt){const n=now,id=n.id,H2=id==='shoes'?SHOE:RING,A=ARM[id],list=stock[id],i=K.STALLS[id].tries-n.left,mesh=list[i];n.t+=dt;
  // where the hand points, with the little tremble of a hand that waits
  const far=id==='shoes'?point(id,'z',SHOE.stake):point(id,'z',TABLE.near+TABLE.gap);if(far){const x=cl(far[0],id==='shoes'?-1.5:-.62,id==='shoes'?1.5:.62),z=far[2];n.aim=Math.atan2(x-H2.hand[0],z-H2.hand[2]);n.aimAt=[x,far[1],z];}
  const yaw=(n.aim||0)+drift(clock)*(id==='shoes'?.75:1);
  let at=[...A.rest],s=0;
  if(n.phase==='ready'){if(mesh)mesh.visible=n.hand>.8;if(pad.down&&n.t>.25){n.phase='swing';n.t=0;sound.swish(.3);}}
  if(n.phase==='swing'){s=strength(n.t);at=quad(A.rest,[A.rest[0]+.03,A.rest[1]-.10,(A.rest[2]+A.back[2])/2],A.back,ease(s));if(!pad.down){if(n.t<.12){n.phase='ready';n.t=.2;}else{n.phase='go';n.s=s;n.yaw=yaw;n.from=at;n.t=0;sound.swish(.6+.4*s);}}}
  if(n.phase==='go'){const k=cl(n.t/.17,0,1);at=quad(n.from,[n.from[0]*.9,n.from[1]-.12,.02],H2.hand,k*k*(2-k));if(k>=1){n.fly=id==='shoes'?throwShoe({yaw:n.yaw,s:n.s}):throwRing({yaw:n.yaw,s:n.s,taken:n.taken});n.mesh=mesh;n.phase='fly';n.t=0;}}
  if(n.phase==='fly'||n.phase==='lies'){const k=ease(n.t/.5);at=quad(H2.hand,[H2.hand[0]-.06,H2.hand[1]+.30,H2.hand[2]+.16],A.rest,k);
   if(n.phase==='fly'){const f=n.fly;if(n.off&&!n.off.isOff){n.off.x+=f.x;n.off.y-=f.y;n.off.z-=f.z;n.off.isOff=true;}f.step(dt);if(f.hit)sound.hit(f.hit,id);lay(id,n.mesh,f);if(n.off&&n.t<.16)n.mesh.position.addScaledVector(n.off,1-n.t/.16);   // out of her hand, not out of the air beside it
   if(f.done){n.phase='lies';n.t=.5;n.points+=f.points;if(f.on>=0){n.taken[f.on]++;}pad.sum(n.points);n.left--;pad.tries(n.left,K.STALLS[id].tries);pad.say(SAY[f.what][0],f.points,1.5);if(f.points)sound.good(f.points);}}
   else if(n.t>(n.left?2.0:2.3)){if(n.left){n.phase='ready';n.t=0;n.look=0;pad.hint(n.left===K.STALLS[id].tries-1?HINT[id][1]:'');}else finish();}}
  const arm=[at[0]-.17,at[1]-1.36,at[2]],l=Math.hypot(...arm),to=arm.map(v=>v/l),palm=[0,-to[2],to[1]].map((v,j)=>j===1?Math.abs(to[2])*.8+.2:v*.0-to[1]*.0+(j===2?-to[1]*.6:0));body(dt,()=>hold(at,palm,to,{lean:n.phase==='go'||n.phase==='fly'?.10:.04}));
  if(mesh&&['ready','swing','go'].includes(n.phase)){carry(mesh,at,norm(palm),to,id==='shoes'?.055:.065);n.off=mesh.position.clone();}
  const a=n.aimAt;if(a&&n.phase!=='fly'&&n.phase!=='lies'){const d=Math.hypot(a[0]-H2.hand[0],a[2]-H2.hand[2]),[x,y]=screen(id,H2.hand[0]+Math.sin(yaw)*d,a[1],H2.hand[2]+Math.cos(yaw)*d);pad.dot(x,y,n.phase==='swing'?s:n.phase==='go'?n.s:0,marks[id]);}else pad.noDot();
  n.look+=((n.phase==='fly'&&id==='shoes'||n.phase==='lies'&&id==='shoes'&&n.t<1.5?1:0)-n.look)*(1-Math.exp(-dt*3.2));}
 const norm=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l);};
 const marks={shoes:[+best('shoes').s.toFixed(3)],rings:[0,4,8].map(i=>+(BOTTLES.filter(b=>b.row===i/4).reduce((n,b)=>n+best('rings',b.i).s,0)/4).toFixed(3))};
 function lay(id,m,f){put(m,f.x,f.y,f.z);if(id==='shoes'){const d=Math.max(0,1-Math.max(0,f.y-.012)/.12);m.position.y+=(rests(f.x,f.z)-.012)*(Math.abs(f.x)<.9&&Math.abs(f.z-6.4)<1.1?d:0);}if(id==='shoes')m.rotation.set(f.tilt*.5,-f.spin,0,'YXZ');else m.rotation.set(f.tilt+f.lean*Math.cos(f.spin),-f.spin,f.lean*Math.sin(f.spin),'YXZ');}

 /* ---- ducks ---- */
 const up=new T.Vector3(0,1,0);function stick(m,a,b){const d=tmp.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]),l=d.length();m.scale.set(1,l,1);m.position.set((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2);m.quaternion.setFromUnitVectors(up,d.normalize());}
 function swim(S,dt){const dz=DUCKS.z,dy=DUCKS.y;stock.water.offset.x=(stock.water.offset.x-dt*.36)%1;S.ducks.forEach((a,i)=>{const g=stock.ducks[i],bob=.004*Math.sin(clock*2.1+a.bob),held=S.held===a;g.visible=a.out<=0||held;if(held){put(g,S.hook.x,dy+S.hook.h-HOOK.ring-.004,dz+S.hook.z);g.rotation.set(S.hook.oz*2.4,g.rotation.y+dt*.8,S.hook.ox*2.4);}else{put(g,a.x,dy+bob,dz+a.z);g.rotation.set(.05*Math.sin(clock*1.7+a.bob),-a.way,.06*Math.sin(clock*2.3+a.bob*2));g.rotation.y=Math.atan2(-Math.sin(a.way),Math.cos(a.way));}
  g.updateMatrix();if(!g.visible)g.matrix.makeScale(0,0,0);const m=g.flock.mesh;m.setMatrixAt(g.row,g.matrix);m.instanceMatrix.needsUpdate=true;});}
 function fish(dt){const n=now,S=n.D,r=stock.rod;n.t+=dt;const on=n.phase==='fish';if(n.phase==='ready'){n.phase='fish';sound.good(1);}
  const at=point('ducks','y',DUCKS.y+HOOK.ring)||[0,0,DUCKS.z];if(on){S.step(dt,{x:at[0],z:at[2]-DUCKS.z},pad.down);if(S.hit==='catch')sound.hit('catch','ducks');if(S.hit==='basket'){const w=S.points-n.points;n.points=S.points;pad.sum(n.points);pad.say(['','One!','Two!','Three!'][w],0,.9);sound.good(w);sound.hit('splash','ducks');}pad.time(S.left);if(S.t>5)pad.hint(S.t<11?HINT.ducks[1]:'');if(S.done)finish();}
  const h=S.hook,low=(HOOK.up-h.h),hand=[.22+S.rod.x*.34,1.13-low*.42,.20+(S.rod.z)*.30],tip=[S.rod.x,DUCKS.y+h.h+HOOK.string,DUCKS.z+S.rod.z],hk=[h.x,DUCKS.y+h.h+.012,DUCKS.z+h.z],d=norm([tip[0]-hand[0],tip[1]-hand[1],tip[2]-hand[2]]);
  body(dt,()=>hold(hand,norm([-.55,-.15,.35]),d,{curl:1.35,off:-.030,lean:.16+.10*S.rod.z}));const e=norm([tip[0]-hand[0],tip[1]-hand[1],tip[2]-hand[2]]),butt=[hand[0]-e[0]*.14,hand[1]-e[1]*.14,hand[2]-e[2]*.14],m=p=>[-p[0],p[1],p[2]];r.tip.visible=r.line.visible=r.hook.visible=true;stick(r.tip,m(butt),m(tip));stick(r.line,m(hk),m(tip));r.hook.position.set(...m(hk));r.hook.rotation.y=clock*.3;pad.noDot();}

 /* ---- the pony ---- */
 let ponies=[];const away=q=>{try{H.standing.away(q.e);}catch(e){}};
 function bring(i){const n=now,p=n.three[i],row=G.tables.BREEDS3.find(b=>b[0]===p.breed);if(!row)return;Promise.resolve(H.breedModels?.get?.(p.breed)||H.worldLOD?.loadFull?.(p.breed)).catch(()=>{}).then(()=>{if(now!==n)return;const h={id:-841-i,name:p.name,breed:p.breed,sex:'f',colors:{body:row[5],mane:row[6]},coat:row[7]?.coat||null,foal:false,bond:0,stats:{speed:5,stamina:5,jump:5,accel:5,agility:5}},e=H.standing.make(h);e.parts.group.visible=false;e.parts.group.name='The pony on the scales';ponies.push({e,i,x:3.6+i*.4,to:i===0?0:3.6,v:0,phase:i,p,h});});}
 function trot(dt){const A=G.anim,m=fair.made.pony;for(const q of [...ponies]){const go=q.to-q.x,want=Math.abs(go)<.02?0:-Math.sign(go)*-1*Math.min(1.25,.18+Math.abs(go)*1.3);q.v+=(Math.abs(want)-q.v)*(1-Math.exp(-dt*4));if(Math.abs(go)<.02)q.v*=Math.exp(-dt*9);q.x+=Math.sign(go)*Math.min(Math.abs(go),q.v*dt);q.phase+=dt*(1.2+q.v*2);const e=q.e;A.animateHorse(e.parts,q.phase,q.v,A.gaitFor(q.v),true,clock,0,dt);H.dressWithRig(e,e.parts,q.h.colors,{inTurn:true,breed:q.h.breed,coat:q.h.coat,seed:q.h.id,bareback:true});A.tickRig(e,q.v,dt,clock,0);
   const g=e.parts.group,lift=SCALE.h*ease((SCALE.w/2+.55-Math.abs(q.x))/.5);world('pony',q.x,0,SCALE.z,tmp);const ground=W.groundH(tmp.x,tmp.z),base=m.y;g.visible=!!e.rig&&!e.rigStandIn&&q.x>-4.4;g.position.set(tmp.x,mix(ground,base+lift,lift>0?1:0),tmp.z);g.rotation.y=m.ry+PI/2;q.ready=g.visible;if(q.x<-4.3&&q.to<-4){away(q);ponies.splice(ponies.indexOf(q),1);}}}
 /** Her body, cut across: for every hand's breadth from the chest to the tail how far the skin stands out all round. */
 function sections(q){let mesh=null;q.e.parts.group.updateMatrixWorld(true);q.e.parts.group.traverse(o=>{if(o.isSkinnedMesh&&/body/i.test(o.name))mesh=o;});if(!mesh)return null;const P2=V(),back=new T.Matrix4().copy(q.e.parts.group.matrixWorld).invert(),pts=[],N=mesh.geometry.attributes.position.count;for(let i=0;i<N;i+=2){skinAt(T,mesh,i,P2);P2.applyMatrix4(back);pts.push([P2.x,P2.y,P2.z]);}
  let tall=0;for(const p of pts)if(Math.abs(p[2])<.12&&p[1]>tall)tall=p[1];let zf=-9,zb=9;for(const p of pts){if(p[1]>.52*tall&&p[1]<.74*tall&&Math.abs(p[0])<.30&&p[2]>zf)zf=p[2];if(p[1]>.58*tall&&p[1]<.84*tall&&p[2]<zb&&Math.abs(p[0])>.05)zb=p[2];}
  const zAt=u=>mix(zf,zb,u),mid=zAt(.5);let belly=9;for(const p of pts)if(Math.abs(p[2]-mid)<.04&&p[1]<belly)belly=p[1];const cy=mix(belly,tall,.48),n=40,S=[];for(let j=0;j<=20;j++){const u=.06+j*.040,z=zAt(u),r=new Float32Array(n).fill(.04),low=belly-.02;for(const p of pts){if(Math.abs(p[2]-z)>.030||p[1]<low)continue;const a=Math.atan2(p[0],p[1]-cy),k=((Math.round(a/(2*PI)*n)%n)+n)%n,d=Math.hypot(p[0],p[1]-cy);if(d>r[k]&&d<tall*.5)r[k]=d;}for(let w=0;w<2;w++){const c=Float32Array.from(r);for(let k=0;k<n;k++)r[k]=Math.max(c[k],(c[(k+1)%n]+c[(k+n-1)%n])/2);}S.push({u,z,r});}
  return{S,cy,zf,zb,tall,n,zAt};}
 /** the tape round the body at u: lies on the skin, a thumb wide */
 function wrap(q,u){const s=q.cut,S=s.S,f=cl((u-.06)/.040,0,S.length-1.001),i=Math.floor(f),k=f-i,A=S[i],C=S[i+1],g=stock.round.geometry,p=g.attributes.position,t=g.attributes.uv;for(let j=0;j<=s.n;j++){const a=j/s.n*2*PI,r=mix(A.r[j%s.n],C.r[j%s.n],k)+.017,x=Math.sin(a)*r,y=s.cy+Math.cos(a)*r,z=mix(A.z,C.z,k);for(const e of[0,1]){toFrame(q,x,y,z+(e-.5)*.044,j*2+e,p);t.setXY(j*2+e,j/4,e);}}p.needsUpdate=t.needsUpdate=true;g.computeVertexNormals();stock.round.visible=true;}
 function toFrame(q,x,y,z,i,p){tmp.set(x,y,z).applyMatrix4(q.e.parts.group.matrixWorld);inv.copy(frames.pony.matrixWorld).invert();tmp.applyMatrix4(inv);p.setXYZ(i,tmp.x,tmp.y,tmp.z);}
 /** ... and along the side that the player sees, from the point of the shoulder to v */
 function stretch(q,v){const s=q.cut,g=stock.long.geometry,p=g.attributes.position,t=g.attributes.uv,n=18,y=mix(s.cy,s.tall,.02);for(let j=0;j<=n;j++){const u=v*j/n,f=cl((u-.06)/.040,0,s.S.length-1.001),i=Math.floor(f),k=f-i,q1=Math.round(s.n*(SIDE>0?.25:.75)),out=m=>{let r=0;for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)r=Math.max(r,s.S[cl(m+a,0,s.S.length-1)].r[q1+b]);return r;},w=(mix(out(i),out(i+1),k)*(u<.06?.75+.25*u/.06:1)+.020)*SIDE;for(const e of[0,1]){toFrame(q,w,y+(e-.5)*.044,s.zAt(u),j*2+e,p);t.setXY(j*2+e,u*4,e);}}p.needsUpdate=t.needsUpdate=true;g.computeVertexNormals();stock.long.visible=true;}
 const SIDE=1;   // her nose points to the player's left: they see her left side
 function weigh(dt){const n=now,q=ponies.find(a=>a.i===n.i),p=n.three[n.i];n.t+=dt;if(!ponies.some(a=>a.i===n.i+1)&&q?.ready&&n.i+1<n.three.length&&!n['b'+(n.i+1)]){n['b'+(n.i+1)]=1;bring(n.i+1);}
  pad.noDot();
  if(n.phase==='ready'){if(q){q.to=0;if(q.ready&&Math.abs(q.x)<.02&&q.v<.05){n.phase='still';n.t=0;}}pad.hint(q?.ready?p.name+' comes onto the scales.':'Anselm fetches '+p.name+'.');}
  else if(n.phase==='still'){if(n.t>.7){q.cut=sections(q);if(!q.cut){finish();return;}n.phase='round';n.t=0;n.u=.5;pad.say('',0,0);pad.hint('Once round the chest: slide the tape right behind the elbow, then press.');}}
  else if(n.phase==='round'||n.phase==='long'){const at=point('pony','z',SCALE.z-.32),s=q.cut;let u=at?(at[0]-q.x-(-s.zf))/(s.zf-s.zb):.5;/* nose to the left: along the body goes to the right */u=cl(u,n.phase==='round'?.08:.05,n.phase==='round'?.80:1.1);n.u+=(u-n.u)*(1-Math.exp(-dt*12));if(n.phase==='round'){wrap(q,n.u);const r=Y.readRound(p,n.u);live(r);if(pad.down&&n.t>.5&&!n.was){n.round=r;n.at=n.u;n.phase='long';n.t=0;n.u=.1;n.was=true;sound.hit('tape','pony');pad.hint('And now the length: from the chest to the very back of the thigh, then press.');}}
   else{stretch(q,Math.min(n.u,1.02));const r=Y.readLong(p,n.u);live(r);if(pad.down&&n.t>.5&&!n.was&&n.u>.3){n.long=r;n.phase='say';n.t=0;n.was=true;sound.hit('tape','pony');const c=Y.card(n.round,n.long);pad.live?.('');pad.hint('');pad.card({title:'Round '+n.round+' cm, long '+n.long+' cm',words:'Find your two numbers on Anselm’s card. Does one lie between two lines? Then the weight lies between them, too.',table:c,number:Math.round(c.kg[0][0]/50)*50,button:'That is what '+p.name+' weighs'});}}n.was=pad.down;}
  else if(n.phase==='show'){const a=dialAngle(p.kg),k=n.t;stock.needle.rotation.z=a+(dialAngle(0)-a)*Math.exp(-k*2.0)*Math.cos(k*5.2);if(k>2.3&&!n.told){n.told=true;const e=Y.points(n.said,p.kg);n.points+=e;pad.sum(n.points);n.left--;pad.tries(n.left,3);if(e)sound.good(Math.min(3,e));pad.say(['Far off','Not quite','Not bad','Good!','Very good!','Spot on!'][e],e,2.2);const kg=Math.round(p.kg),why=Math.abs(n.at-Y.RIGHT)>Y.LOOSE+.02?(n.at>Y.RIGHT?' The tape lay too far back.':' The tape lay too far in front.'):Math.abs(n.long/p.long-1)>.04?' The long tape did not end at the back of the thigh.':'';pad.hint(p.name+' weighs '+kg+' kilos. You said '+n.said+'.'+why);}
   if(k>6.2||k>3.4&&pad.down){stock.round.visible=stock.long.visible=false;if(n.left>0){q.to=-4.6;n.i++;n.phase='ready';n.t=0;n.told=false;}else finish();}}
  if(n.phase!=='show'&&n.phase!=='over')stock.needle.rotation.z+=(dialAngle(0)-stock.needle.rotation.z)*(1-Math.exp(-dt*3));}
 const live=r=>{const w=r+' cm';if(now.live!==w){now.live=w;sound.hit('tick','pony');pad.say(w,0,.8);}};
 function said(v){const n=now;if(!n||n.phase!=='say')return;n.said=v;n.phase='show';n.t=0;n.told=false;pad.card(null);sound.hit('clink','pony');}

 /* ---- the picture ---- */
 const eye=V(),look=V(),mat=new T.Matrix4(),quat=new T.Quaternion();
 function camera(){const n=now,cam=G.camera;if(!n||n.phase==='walk'&&n.k<.35)return;const v=VIEW[n.id],tall=innerWidth/innerHeight;n.cam||={p:cam.position.clone(),q:cam.quaternion.clone(),fov:cam.fov,t:0};
  let e=v.eye,l=v.look,fov=v.fov;if(n.id==='shoes'&&n.look>.002){const f=n.fly,k=ease(n.look),z=Math.min(4.15,(f?.z||0)-1.5);e=[mix(e[0],.62,k),mix(e[1],1.16,k),mix(e[2],Math.max(z,e[2]),k)];l=[mix(l[0],0,k),mix(l[1],.16,k),mix(l[2],SHOE.stake,k)];fov=mix(fov,36,k);}
  if(tall<1.25)fov=2*Math.atan(Math.tan(fov*PI/360)*Math.min(1.9,1.35/tall))*180/PI;
  world(n.id,...e,eye);world(n.id,...l,look);eye.y+=Math.sin(clock*.6)*.004;mat.lookAt(eye,look,cam.up);quat.setFromRotationMatrix(mat);const k=ease(n.cam.t/1.0);cam.position.lerpVectors(n.cam.p,eye,k);cam.quaternion.slerpQuaternions(n.cam.q,quat,k);const fv=mix(n.cam.fov,fov,k);if(Math.abs(cam.fov-fv)>.01){cam.fov=fv;cam.updateProjectionMatrix();}cam.updateMatrixWorld();return true;}

 return{play,leave,camera,get on(){return !!now;},get state(){return now;},pad,stock,frames,sound,finish,ponies:()=>ponies,
  tick(dt,{near,night}){clock+=dt;const rings=now?.id==='rings';if(stock.play.visible!==rings){stock.play.visible=rings;stock.rest.visible=!rings;}if(last&&!now&&!last.settle(dt,F.rider?.g))last=null;sound.tick(dt,near,night);if(!now||now.id!=='ducks'){if(near<30||!stock.swum){stock.swum=true;idle.step(dt,{x:0,z:0},false);swim(idle,dt);}}
   const n=now;if(!n)return;n.k+=dt;if(n.cam)n.cam.t+=dt;pad.tick(dt);if(F.sitting!==n.spot){leave();return;}if(ponies.length)trot(dt);
   if(n.phase==='walk'){if(F.settled&&F.arrived!==false&&n.k>1.1||n.k>9){n.phase='ready';n.t=0;}if(n.D)swim(n.D,dt);return;}if(n.phase==='over'){if(n.D)swim(n.D,dt);if((n.t+=dt)>(n.id==='pony'?.3:.8)){const {id,points}=n;leave(true);onDone(id,points);}return;}
   if(n.id==='ducks'){fish(dt);if(now===n)swim(n.D,dt);}else if(n.id==='pony')weigh(dt);else toss(dt);}};
}
