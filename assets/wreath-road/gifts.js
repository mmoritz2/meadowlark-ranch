/* The three gifts of the feast, worn by the player's own horse: a wreath round the neck, a
   lantern behind the saddle that really shines, a brass bell at the stall door. Every horse
   is measured on its own body, so a heavy horse gets a wider wreath than a light one. */
import * as Art from './art.js?v=christmas-fir-1';
import {createGlow} from './glow.js?v=wreath-road-4';
import {jointNamed} from '../horse-joints.mjs?v=akhal-4';
const TAU=Math.PI*2,cl=(v,a=0,b=1)=>v<a?a:v>b?b:v;
export function createGifts({G,lamp,shared}){
 const T=G.THREE,H=G.horse,P=H.player;let rec=null,shine=null,mats=null,cold=null,worn=null,bell=null,loading=null,clock=0;
 const has=g=>!!rec?.gifts?.[g]&&rec.wear?.[g]!==false;
 async function ready(){if(mats)return;loading||=Art.loadArt(T).then(maps=>{mats=Art.createFeastMaterials(T,maps);cold=mats.make({swing:false,instanced:false,lamps:true});cold.userData.lit={value:new T.Vector4(0,0,99,0)};mats.plain.userData.lit.value.set(1,.4,99,0);shine=createGlow(T,{max:2,uTime:mats.uTime});shine.mesh.name='Wreath Road saddle lantern shine';shine.mesh.visible=false;G.scene.add(shine.mesh);});return loading;}
 /* the body as it stands now, in the horse's own frame */
 function measure(rig){
  const root=rig.scene,skin=rig.skin,bones=skin.skeleton.bones;root.updateWorldMatrix(true,true);skin.skeleton.update();const inv=root.matrixWorld.clone().invert(),toRoot=inv.clone().multiply(skin.matrixWorld),n=skin.geometry.attributes.position.count,pts=new Float32Array(n*3),p=new T.Vector3();
  for(let i=0;i<n;i++){skin.getVertexPosition(i,p).applyMatrix4(toRoot);pts[i*3]=p.x;pts[i*3+1]=p.y;pts[i*3+2]=p.z;}
  const bone=name=>jointNamed(bones,name),at=b=>b.getWorldPosition(new T.Vector3()).applyMatrix4(inv),scale=root.getWorldScale(new T.Vector3()).y;
  // the bone that carries a place on the skin
  const carrier=c=>{const W=skin.geometry.attributes.skinWeight,I=skin.geometry.attributes.skinIndex,sum=new Map();for(let i=0;i<n;i++){const d=(pts[i*3]-c.x)**2+(pts[i*3+1]-c.y)**2+(pts[i*3+2]-c.z)**2;if(d>.05/(scale*scale))continue;for(let k=0;k<4;k++){const w=W.getComponent(i,k);if(w>0){const b=I.getComponent(i,k);sum.set(b,(sum.get(b)||0)+w);}}}let best=null,bw=0;for(const [b,w] of sum)if(w>bw){bw=w;best=b;}return best===null?null:bones[best];};
  return {root,pts,n,bone,at,scale,inv,carrier};
 }
 /* How far the body reaches in every direction inside one slice of it. */
 function outline(m,c,side,up,dir,half,limit,N=48){
  const r=new Float32Array(N);for(let i=0;i<m.n;i++){const x=m.pts[i*3]-c.x,y=m.pts[i*3+1]-c.y,z=m.pts[i*3+2]-c.z,d=x*dir.x+y*dir.y+z*dir.z;if(Math.abs(d)>half)continue;const a=x*side.x+y*side.y+z*side.z,b=x*up.x+y*up.y+z*up.z,q=Math.hypot(a,b);if(q>limit)continue;const k=((Math.round(Math.atan2(b,a)/TAU*N)%N)+N)%N;if(q>r[k])r[k]=q;}
  if(!r.some(v=>v>0))return null;for(let pass=0;pass<N&&r.some(v=>v===0);pass++)for(let k=0;k<N;k++)if(!r[k]){const a=r[(k+N-1)%N],b=r[(k+1)%N];if(a||b)r[k]=a&&b?(a+b)/2:a||b;}
  for(let pass=0;pass<3;pass++){const q=r.slice();for(let k=0;k<N;k++)r[k]=Math.max(q[k]*.985,(q[(k+N-1)%N]+q[k]*2+q[(k+1)%N])/4);}
  return a=>{const f=((a/TAU)%1+1)%1*N,i=Math.floor(f),t=f-i;return r[i%N]*(1-t)+r[(i+1)%N]*t;};
 }
 const attach=(m,bone,mesh)=>{m.root.add(mesh);mesh.updateWorldMatrix(true,false);bone.attach(mesh);return mesh;};
 function neckSlice(m){
  const b1=m.bone('neck_01_014'),b3=m.bone('neck_03_016');if(!b1||!b3)return null;const k=1/m.scale,a=m.at(b1),z=m.at(b3),rise=Math.atan2(z.y-a.y,z.z-a.z),side=new T.Vector3(1,0,0);
  // A loose wreath does not stand square to the neck: it rests low on the crest and hangs down
  // at the chest. A proud horse carries its neck upright, and there the wreath leans the most.
  const lean=cl(rise-.38,.40,.72),c=a.clone().lerp(z,cl(.50-(rise-.8)*.35,.30,.52)),dir=new T.Vector3(0,Math.sin(lean),Math.cos(lean)),up=new T.Vector3(0,Math.cos(lean),-Math.sin(lean));
  const reach=outline(m,c,side,up,dir,.045*k,.50*k);if(!reach)return null;
  const low=c.clone().addScaledVector(up,reach(Math.PI/2)*.4);return {k,side,up,c,reach,turn:new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(side,up,new T.Vector3().crossVectors(side,up))),bone:m.carrier(low)||b1};
 }
 function neckWreath(m){
  const s=neckSlice(m);if(!s)return null;const {k,c,reach}=s;let R=0;for(let i=0;i<24;i++)R+=reach(i/24*TAU)/24;
  const tube=.047,ring=R/k+tube*.55,pile=new Art.Pile();Art.buildWreath(pile,{fine:true,seed:11,centre:[0,0,0],R:ring,tube,hang:false,snow:false,fir:Math.min(1.25,ring/.27)});
  for(let i=0;i<pile.count;i++){const x=pile.p[i*3],y=pile.p[i*3+1],w=Math.atan2(y,x),d=Math.hypot(x,y)-ring,q=(reach(w)/k+tube*.55+d)+.045*Math.max(0,-Math.sin(w))**2;pile.p[i*3]=Math.cos(w)*q;pile.p[i*3+1]=Math.sin(w)*q;}
  const mesh=new T.Mesh(pile.geometry(T),cold);mesh.name='Wreath Road neck wreath';mesh.castShadow=true;mesh.receiveShadow=true;mesh.position.copy(c);mesh.quaternion.copy(s.turn);mesh.scale.setScalar(k);return attach(m,s.bone,mesh);
 }
 // the lantern itself hangs free, on a chain that may be shorter by "less"
 function freeLantern(size,less){
  const lp=new Art.Pile();Art.buildLantern(lp,{fine:true,snow:false});const link=[];for(let i=0;i<=6;i++)link.push([0,-.005-less-i/6*(.175-less),0]);lp.tube(link,.0022,5,'iron',{surf:Art.SURF.iron,tint:[.6,.58,.56]});
  const swing=new T.Group();swing.scale.setScalar(size);const lm=new T.Mesh(lp.geometry(T),mats.plain);lm.castShadow=false;lm.name='Wreath Road saddle lantern body';lm.position.y=less;swing.add(lm);
  const pp=new Art.Pile();Art.buildPanes(pp);const pg=pp.geometry(T);const pane=new T.InstancedMesh(pg,mats.glass,1);pane.setMatrixAt(0,new T.Matrix4());pg.setAttribute('lit',new T.InstancedBufferAttribute(new Float32Array([1,.4,99,0]),4));pane.frustumCulled=false;pane.renderOrder=4;pane.raycast=()=>{};pane.userData.fineGroundCover=true;pane.position.y=less;swing.add(pane);
  return swing;
 }
 /* A horse with wings has no room behind the saddle: it carries the lantern before its chest,
    on a collar that lies where the wreath lies. */
 function breastLantern(m,wreath){
  const s=neckSlice(m);if(!s)return null;const {k,c,up,reach}=s,r0=reach(-Math.PI/2)/k+.012,low=c.clone().addScaledVector(up,-r0*k),g=new T.Group();g.name='Wreath Road breast lantern';g.position.copy(low);g.scale.setScalar(k);
  const pile=new Art.Pile(),N=48;for(const f of [1,-1])pile.grid(N,2,(q,w,i)=>{const a=(i%N)/N*TAU,r=reach(a)/k+.010+(f>0?.004:-.004),x=Math.cos(a),y=Math.sin(a);pile.at([x*r,y*r,(w-.5)*.034],[x*f,y*f,0],((i%8)<4?(i%4)/4:1-(i%4)/4),w,'strap',[.62,.44,.30],Art.SURF.strap);},f<0);
  const band=new T.Mesh(pile.geometry(T),cold);band.name='Wreath Road breast collar';band.castShadow=true;band.position.copy(c).sub(low).divideScalar(k);band.quaternion.copy(s.turn);g.add(band);
  let front=low.z;for(let i=0;i<m.n;i++){const y=m.pts[i*3+1];if(Math.abs(m.pts[i*3])<.12*k&&y>low.y-.46*k&&y<low.y+.03*k)front=Math.max(front,m.pts[i*3+2]);}
  const out=Math.max((front-low.z)/k,wreath?.10:0)+.105,arm=[],iron=new Art.Pile();for(let i=0;i<=12;i++){const q=i/12;arm.push([0,.040*Math.sin(q*Math.PI*.8)-.004,.004+q*(out-.004)]);}
  iron.tube(arm,.0062,8,'iron',{surf:Art.SURF.brass,tint:[.72,.52,.28]});iron.box([0,0,.008],[.024,.030,.006],'iron',{surf:Art.SURF.brass,tint:[.72,.52,.28]});const hold=new T.Mesh(iron.geometry(T),cold);hold.castShadow=true;hold.name='Wreath Road breast hook';g.add(hold);
  const swing=freeLantern(1,.125);swing.position.set(...arm[12]);g.add(swing);attach(m,s.bone,g);
  return {g,swing,ahead:true,drop:.24,a:0,va:0,b:0,vb:0,last:null,speed:0};
 }
 function saddleLantern(m,rig){
  const k=1/m.scale,seatO=rig.nativeSeatFollower||rig.nativeContacts?.seatFollower,pelvis=m.bone('pelvis_08'),seat=seatO?.getWorldPosition?seatO.getWorldPosition(new T.Vector3()).applyMatrix4(m.inv):null,croup=pelvis?m.at(pelvis):null;if(!seat&&!croup)return null;
  let z0=seat?seat.z-.44*k:croup.z+.12*k;
  // how far back the saddle and its pad really reach. A rig's own contact points also hold the bit, so only what lies behind the seat counts
  if(seat){let back=seat.z-.15*k;const v=new T.Vector3(),tack=[];rig.scene.traverse(o=>{if(o.isMesh&&/^Collection (saddle|pad)$/.test(o.parent?.name||''))tack.push(o);});if(!tack.length&&rig.nativeContacts?.tack?.isMesh)tack.push(rig.nativeContacts.tack);
   for(const o of tack){const q=o.geometry?.attributes?.position;if(!q)continue;const toRoot=m.inv.clone().multiply(o.matrixWorld),step=Math.max(1,q.count/900|0);for(let i=0;i<q.count;i+=step){if(o.isSkinnedMesh)o.getVertexPosition(i,v);else v.fromBufferAttribute(q,i);v.applyMatrix4(toRoot);if(v.y>seat.y-.34*k)back=Math.min(back,v.z);}}
   if(back>seat.z-.75*k&&back<seat.z-.2*k)z0=back-.045*k;}
  if(croup)z0=Math.max(z0,croup.z-.02*k);
  let top=-1e9,mid=0;for(let i=0;i<m.n;i++)if(Math.abs(m.pts[i*3+2]-z0)<.05*k&&Math.abs(m.pts[i*3])<.08*k)top=Math.max(top,m.pts[i*3+1]);if(top<0)return null;mid=top-.30*k;
  const c=new T.Vector3(0,mid,z0),side=new T.Vector3(1,0,0),up=new T.Vector3(0,1,0),dir=new T.Vector3(0,0,1),reach=outline(m,c,side,up,dir,.05*k,.52*k,40);if(!reach)return null;
  const g=new T.Group();g.name='Wreath Road saddle lantern';g.position.copy(c);g.scale.setScalar(k);
  // a leather strap lies over the loins and ends in a ring on either side
  const pile=new Art.Pile(),from=-.02,to=Math.PI+.02,N=34,path=[];for(let i=0;i<=N;i++){const a=from+(to-from)*i/N,r=reach(a)/k+.011;path.push([Math.cos(a)*r,Math.sin(a)*r,0,a]);}
  for(const s of [1,-1])pile.grid(N,3,(q,w,i)=>{const p=path[i],nx=Math.cos(p[3]),ny=Math.sin(p[3]);pile.at([p[0]+nx*(s>0?.004:-.004),p[1]+ny*(s>0?.004:-.004),(w-.5)*.036],[nx*s,ny*s,0],((i%8)<4?(i%4)/4:1-(i%4)/4),w,'strap',[.62,.44,.30],Art.SURF.strap);},s<0);
  let wide=0;const A=path[1];for(let i=0;i<m.n;i++){const x=m.pts[i*3]/k,y=(m.pts[i*3+1]-mid)/k,z=(m.pts[i*3+2]-z0)/k;if(Math.abs(z)<.16&&y<A[1]+.10&&y>A[1]-.56&&x>wide&&x<.75)wide=x;}
  const out=Math.max(A[0]+.06,wide+.135),hook=[out,A[1]+.045,0],arm=[];for(let i=0;i<=14;i++){const q=i/14;arm.push([A[0]-.004+(out-A[0])*q,A[1]+.050*Math.sin(q*Math.PI*.80)+.022*q,0]);}
  pile.tube(arm,.0062,8,'iron',{surf:Art.SURF.brass,tint:[.72,.52,.28]});pile.box([A[0]+.006,A[1],0],[.007,.034,.022],'iron',{surf:Art.SURF.brass,tint:[.72,.52,.28]});for(const s of [-1,1])pile.ball([A[0]+.014,A[1]+s*.022,0],.006,7,5,'iron',[.9,.7,.4],Art.SURF.brass);hook[1]=arm[14][1];
  const B=path[N-1];{const ringPts=[];for(let i=0;i<18;i++){const a=i/18*TAU;ringPts.push([B[0]-.012,B[1]-.018+Math.sin(a)*.018,Math.cos(a)*.018]);}pile.tube(ringPts,.0035,6,'iron',{surf:Art.SURF.brass,tint:[.86,.62,.30],closed:true});}
  const strap=new T.Mesh(pile.geometry(T),cold);strap.castShadow=true;strap.name='Wreath Road saddle strap';g.add(strap);
  const swing=freeLantern(1.12,0);swing.position.set(...hook);
  g.add(swing);const loin=c.clone();loin.y=top;const b=m.carrier(loin)||pelvis;if(!b)return null;attach(m,b,g);
  return {g,swing,drop:.40,a:0,va:0,b:0,vb:0,last:null,speed:0};
 }
 function clear(){if(!worn)return;for(const o of [worn.neck,worn.lantern?.g])if(o){o.traverse(m=>m.geometry?.dispose?.());o.removeFromParent();}if(worn.lantern){shine.mesh.visible=false;lamp().intensity=0;}worn=null;}
 const key=rig=>rig?.ready!==false&&rig?.skin&&rig.scene?rig.skin.uuid+'|'+rig.skin.geometry.uuid+'|'+has('wreath')+has('lantern')+winged:null;
 let winged=false,looked=0;   // wings arrive a moment after their horse
 let tried=0;
 // the biggest dragons are built another way: there is no neck here that a wreath would fit
 const built=rig=>rig.profile?.nativeKind==='horse'||!!jointNamed(rig.skin.skeleton.bones,'neck_01_014');
 function dress(){
  const rig=H.RIG?.();if(clock>looked){looked=clock+.7;winged=!!rig?.scene?.getObjectByName('NativeFantasyWings');}const k=key(rig);if(!k||!mats)return;if(worn?.key===k)return;if(worn)clear();if(clock<tried)return;tried=clock+.8;
  if(!has('wreath')&&!has('lantern')){worn={key:k};return;}
  if(rig.loadingBreed||!built(rig)){return;}
  try{const m=measure(rig);worn={key:k,rig,neck:has('wreath')?neckWreath(m):null,lantern:has('lantern')?(winged?breastLantern(m,has('wreath')):saddleLantern(m,rig)):null};}catch(e){console.error('wreath road gifts',e);worn={key:k};}
 }
 const q=new T.Quaternion(),q2=new T.Quaternion(),e=new T.Euler(0,0,0,'YXZ'),wp=new T.Vector3();
 function swing(dt){
  const L=worn?.lantern;if(!L)return;const sp=Math.abs(P.speed||0),acc=(sp-L.speed)/Math.max(dt,.008);L.speed=sp;
  // a small pendulum: it lags when the horse sets off and dances a little in every gait
  const beat=clock*(sp>6?13:sp>2.6?11:sp>.4?6.2:1.1),amp=sp>6?5.2:sp>2.6?3.4:sp>.4?1.5:.22;
  L.va+=(-26*L.a-2.6*L.va+cl(acc,-9,9)*.55+Math.sin(beat)*amp)*dt;L.a=cl(L.a+L.va*dt,-.62,L.ahead?.03:.62);if(L.ahead&&L.a>=.03&&L.va>0)L.va*=-.3;L.vb+=(-26*(L.b-.03)-3*L.vb+Math.sin(beat*.5+1)*amp*.55)*dt;L.b=cl(L.b+L.vb*dt,L.ahead?-.2:-.02,L.ahead?.2:.34);
  const par=L.swing.parent;par.getWorldQuaternion(q).invert();e.set(L.a,P.heading||0,L.b);q2.setFromEuler(e);L.swing.quaternion.copy(q.multiply(q2));
  L.swing.getWorldPosition(wp);wp.y-=L.drop;const l=lamp(),out=L.ahead?.42:.30,hs=Math.sin(P.heading||0)*out,hc=Math.cos(P.heading||0)*out;   // the light stands well off the body, so neither the wreath nor a white flank beside it burns out
  l.position.set(wp.x+(L.ahead?hs:hc),wp.y,wp.z+(L.ahead?hc:-hs));
  const day=G.time?.dayT?.()??.5,el=-12+66*(.5-.5*Math.cos(day*TAU)),dark=1-cl((el-1)/15);mats.uDark.value=.2+.8*dark;l.intensity=(.35+6.4*dark)*(L.ahead?.72:.80)*(1+.04*Math.sin(clock*9)+.03*Math.sin(clock*23));shine.uDark.value=.12+.88*dark;shine.begin();shine.add(wp.x,wp.y,wp.z,.86,.9,.4);shine.end();
 }
 /* ---- the bell ---- */
 let ring=0,things=null,moved=0;
 function hangBell(){
  if(bell||!mats)return;const site=bellSite();if(!site)return;const pile=new Art.Pile(),b=Art.SURF.brass,t=[.92,.56,.17];
  const g=new T.Group();g.name='Wreath Road stall bell';g.position.set(site.x,site.y,site.z);g.rotation.y=site.rot||0;
  const arm=[];for(let i=0;i<=16;i++){const w=i/16;arm.push([w*.20,.06*Math.sin(w*Math.PI*.8),0]);}pile.tube(arm,.008,8,'iron',{surf:Art.SURF.iron,tint:[.6,.58,.56]});pile.box([.006,.0,0],[.007,.075,.026],'iron',{surf:Art.SURF.iron,tint:[.6,.58,.56]});
  const fixed=new T.Mesh(pile.geometry(T),cold);fixed.castShadow=true;g.add(fixed);
  const bp=new Art.Pile(),prof=[[.012,-.030],[.030,-.034],[.040,-.050],[.046,-.085],[.056,-.118],[.074,-.140],[.078,-.146],[.070,-.146],[.050,-.116],[.040,-.085],[.034,-.055],[.0,-.046]];
  bp.grid(prof.length-1,22,(v,u,i)=>{const a=u*TAU,p=prof[i],n=prof[Math.min(prof.length-1,i+1)],o=prof[Math.max(0,i-1)],dx=n[0]-o[0],dy=n[1]-o[1],l=Math.hypot(dx,dy)||1;bp.at([Math.cos(a)*p[0],p[1],Math.sin(a)*p[0]],[Math.cos(a)*-dy/l,dx/l,Math.sin(a)*-dy/l],u,v,'plain',t,b);},true);
  const loop=[];for(let i=0;i<14;i++){const a=i/14*TAU;loop.push([Math.cos(a)*.014,-.016+Math.sin(a)*.015,0]);}bp.tube(loop,.0042,6,'plain',{surf:b,tint:t,closed:true});bp.tube([[0,-.06,0],[0,-.135,0]],.003,5,'iron',{surf:Art.SURF.iron,tint:[.5,.48,.46]});bp.ball([0,-.142,0],.013,9,7,'iron',[.5,.48,.46],Art.SURF.iron);
  const cord=[];for(let i=0;i<=8;i++)cord.push([Math.sin(i*.8)*.002,-.15-i*.026,0]);bp.tube(cord,.0045,5,'rope',{surf:Art.SURF.rope,along:4});bp.ball([0,-.368,0],.012,8,6,'rope',[1,.95,.9],Art.SURF.rope);
  const swing=new T.Group();swing.position.set(.185,.045,0);const bm=new T.Mesh(bp.geometry(T),cold);bm.castShadow=true;swing.add(bm);g.add(swing);
  const bow=new Art.Pile();Art.buildBow(bow,[.02,-.10,0],.018,()=>.5,.62,[1]);const bw=new T.Mesh(bow.geometry(T),cold);bw.rotation.y=Math.PI/2;bw.castShadow=true;g.add(bw);
  G.scene.add(g);bell={g,swing,site};
  things=G.world.addThing({kind:'wreath-bell',id:'wreathBell',x:site.x,z:site.z,g:null,reach:2.6,label:()=>'Ring the little bell (E)',use:()=>{ring=1;for(const [f,d,v] of [[2093,0,.07],[3136,0,.035],[4186,.01,.018],[2093,.42,.045],[3136,.42,.02]])G.beep?.(f,f*.998,1.1,'sine',v,d);}});
 }
 // on the front post of the first stall, where the row meets the yard; it moves when the ranch does
 function bellSite(){const B=G.ranchSys?.BARN_ROW;if(!B)return null;const k=B.n-1,z=B.z0+k*B.step;return {x:B.x+B.face*(B.post||1.57),z:z+B.step/2,y:G.world.groundH(B.x,z)+1.98,rot:B.face>0?0:Math.PI,key:B.x+'|'+B.z0+'|'+B.n};}
 function takeBell(){if(!bell)return;bell.g.traverse(m=>m.geometry?.dispose?.());bell.g.removeFromParent();bell=null;const i=G.world.things.indexOf(things);if(i>=0)G.world.things.splice(i,1);}
 return {
  async refresh(r){rec=r||rec;if(!rec)return;if(!['wreath','lantern','bell'].some(has)){clear();takeBell();return;}await ready();if(has('bell'))hangBell();else takeBell();},
  tick(dt){clock+=dt;if(!mats)return;const own=!shared?.();if(own)mats.uTime.value=clock%3600;else mats.uTime.value=shared().mats.uTime.value;dress();const rig=worn?.rig;
   if(worn?.lantern){swing(dt);}
   if(bell&&clock>moved){moved=clock+3;if(bellSite()?.key!==bell.site.key){takeBell();hangBell();}}
   if(bell&&(ring>.002||bell.swing.rotation.x)){ring*=Math.exp(-dt*1.5);bell.swing.rotation.x=ring>.002?Math.sin(clock*9)*.42*ring:0;}},
  fits(){const r=H.RIG?.();return !r?.skin?.skeleton||r.loadingBreed||built(r);},lampTaken:()=>!!worn?.lantern,get worn(){return worn;},measure:()=>measure(H.RIG()),get bell(){return bell;},remeasure(){clear();},
  dispose(){clear();takeBell();shine?.mesh.removeFromParent();shine?.dispose();mats?.dispose();cold?.dispose();}};
}
