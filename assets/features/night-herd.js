/* Feature package 'night-herd': three horses with an owl's wings. By day there is nothing at Wrenfell Keep but a few long feathers.
   In the dark they come in over the broken wall without a sound, and before the sun is up they are gone again; only one that has begun
   to trust somebody stays a little longer. Hours, places and ways: assets/night-herd/plan.mjs. The befriending itself is the one of all
   wild horses (features/world.js); while a horse is in the air, m.fly moves it. */
import * as N from '../night-herd/plan.mjs?v=1';
export const id='night-herd';
export function install(G){
 const W=G.world,P=G.horse?.player,H=G.horse,T=G.THREE;if(!P||!W||!T)return;const HERD=N.HERD;
 let slow=0,ready=null,due=[],plumes=null,called=0;const V=new T.Vector3(),D=new T.Vector3();
 const herd=()=>G.worldPkg?.herds?.find(h=>h.def.id===HERD.id)||null,land=(x,z)=>W.groundH(x,z),dist=(x,z)=>Math.hypot(P.pos.x-x,P.pos.z-z);

 /* ---- in the air ---- */
 function fly(m,way,{gone=false,speed=0,done=null}={}){
  const base=way.map(([x,y,z])=>new T.Vector3(x,0,z)),curve=new T.CatmullRomCurve3(way.map(([x,y,z],i)=>new T.Vector3(x,land(x,z)+y,base[i].z)),false,'centripetal');curve.arcLengthDivisions=90;
  const all=curve.getLength(),g=m.parts.group;let s=0,v=speed,yaw=m.heading,wait=.9;g.rotation.order='YXZ';if(m.thing)m.thing.first=null;
  m.fly=(dt,t)=>{
   const up=way[0][1]<1;if(up&&s<.05)wait-=dt;const go=up&&wait>.55?0:N.pace(s,gone?1e3:all-s);v+=(go-v)*Math.min(1,dt*2.4);s=Math.min(all,s+v*dt);
   curve.getPointAt(s/all,V);curve.getTangentAt(Math.min(.999,s/all),D);const floor=land(V.x,V.z),air=Math.max(0,V.y-floor),was=yaw,flat=Math.hypot(D.x,D.z);
   if(flat>.12){const want=Math.atan2(D.x,D.z);yaw+=Math.atan2(Math.sin(want-yaw),Math.cos(want-yaw))*Math.min(1,dt*3.2);}
   const bank=T.MathUtils.clamp(Math.atan2(Math.sin(yaw-was),Math.cos(yaw-was))/Math.max(dt,.001)*.42,-.5,.5),low=Math.min(1,air/3);
   m.pos.x=m.tx=V.x;m.pos.z=m.tz=V.z;m.heading=yaw;m.flee=0;
   g.position.set(V.x,floor+air,V.z);g.rotation.y=yaw;g.rotation.x+=(T.MathUtils.clamp(-D.y*.55,-.34,.30)*low-g.rotation.x)*Math.min(1,dt*4);g.rotation.z+=(-bank*low-g.rotation.z)*Math.min(1,dt*3);
   if(m.tag)m.tag.visible=false;pose(m,v,dt,t,air,!gone&&all-s<16);
   if(s>=all-.02){m.fly=null;if(gone){G.worldPkg.sendAway(m);return;}g.rotation.x=g.rotation.z=0;m.rest=3+Math.random()*3;m.set=true;if(m.tag)m.tag.visible=true;if(m.rig){m.rig.nativeFlying=false;m.rig.nativeLanding=false;m.rig.nativeAltitude=0;}done?.();}
  };
 }
 function pose(m,v,dt,t,air,down){const A=G.anim,look={body:m.wb.body,mane:m.wb.mane};if(!A)return;
  if(m.rig){m.rig.nativeCanFly=true;m.rig.nativeFlying=air>.03;m.rig.nativeLanding=air>.03&&down;m.rig.nativeAltitude=air;}
  H.worldLOD?.supportsBreed?.(m.wb.breed)?H.worldLOD.update(m,m.parts,look,{breed:m.wb.breed,interacting:true},v,dt,t,0):(H.dressWithRig(m,m.parts,look,{breed:m.wb.breed}),A.tickRig(m,v,dt,t,0));}

 /* ---- they come ---- */
 const free=()=>!G.course?.get?.()&&!G.course?.drillActive?.()&&!G.photoStudio?.on&&!G.oldMine?.mine?.on&&!G.shadowClock?.moment&&!G.valleyTales?.hush;
 /** the model, its coat and its wings are fetched while she is still on her way there */
 function prepare(){ready??=Promise.resolve(H.worldLOD?.loadFull?.('barnowl')).catch(()=>null).then(()=>true);}
 function come(){const w=G.worldPkg;if(!w?.addHerd||!w.addMember)return;w.addHerd({...HERD,n:0});due=[0,1,2].map(i=>({i,t:.2+i*2.8}));called=1;}
 function arrive(i){const w=G.worldPkg,h=herd();if(!h)return;const m=w.addMember(HERD.id,i);if(!m)return;
  let to=null;for(let k=0;k<8&&!to;k++){const at=w.herdSpot(HERD,m,h.members);if(dist(at[0],at[1])>7||k===7)to={x:at[0],z:at[1]};}
  const way=N.wayIn(P.pos,to,i);m.pos.x=way[0][0];m.pos.z=way[0][2];m.heading=Math.atan2(way[1][0]-way[0][0],way[1][2]-way[0][2]);m.parts.group.visible=false;m.phase=0;fly(m,way,{speed:13});}
 /* ---- and they go ---- */
 function leave(t){const h=herd();if(!h)return;if(!h.members.length&&!due.length){G.worldPkg.dropHerd(HERD.id);called=0;return;}
  if(dist(HERD.x,HERD.z)>HERD.sight+60&&!h.members.some(N.bound)){due=[];G.worldPkg.dropHerd(HERD.id);called=0;return;}
  let k=0;for(const m of h.members)if(!m.fly&&N.mayLeave(m,t)){fly(m,N.wayOut(m.pos,m.heading,P.pos,k++),{gone:true});break;}}
 /* Somebody was too loud: not a gallop, one soft jump into the air. It trusts her a little less for it. */
 G.on('wildSpooked',m=>{if(m?.herd?.id!==HERD.id||m.fly||m.taming)return;const w=G.worldPkg,h=herd();let to=null,far=-1;for(let k=0;k<6;k++){const at=w.herdSpot(HERD,m,h.members),d=dist(at[0],at[1])+Math.min(12,Math.hypot(at[0]-m.pos.x,at[1]-m.pos.z));if(d>far){far=d;to={x:at[0],z:at[1]};}}
  m.trust=Math.max(0,m.trust-26);m.follow=false;fly(m,N.hop(m.pos,to),{done:()=>{m.rest=4;}});});

 /* ---- by day: long feathers nobody can explain ---- */
 /** one long wing feather, painted barb by barb: gold and white, with brown bars and a grey dusting toward the tip */
 function painted(){
  const w=192,h=768,c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d'),mid=w*.40,R=(i,k=1)=>{const v=Math.sin(i*12.9898+k*78.233)*43758.5453;return v-Math.floor(v);};
  const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),css=a=>'rgb('+a.map(v=>Math.round(v)).join(',')+')',bow=x=>x<=0||x>=1?0:Math.pow(Math.sin(Math.PI*Math.pow(x,.80)),.52);
  for(const side of[-1,1])for(let i=0;i<620;i++){
   const u=.13+i/620*.83,full=(side<0?mid*.86:(w-mid)*.93)*bow((u-.10)/.905),torn=R(i>>4,side*3)>.93?.80:1,len=full*(.965+R(i,side)*.05)*torn,y0=h*(1-u),rise=len*.62;
   for(let q=0;q<9;q++){const a=q/9,b=(q+1.1)/9,at=u+a*.05,bar=Math.pow(.5+.5*Math.cos((at-.30)/.165*Math.PI*2),7)*(at>.24?1:0)*(side<0?1:.9-a*.25),dust=Math.max(0,(at-.72)*2.4)*(R(i*3+q,5)>.55?.5:.1);
    let col=side<0?mix([226,176,104],[205,146,72],a*.8+R(i,9)*.2):mix([233,196,138],[252,247,236],Math.min(1,a*1.7+R(i,9)*.15));col=mix(col,[92,62,40],bar*.86);col=mix(col,[150,144,138],dust);col=mix(col,[255,250,240],.10*R(i,7));
    g.strokeStyle=css(col);g.lineWidth=1.9;g.beginPath();g.moveTo(mid+side*len*a,y0-rise*(a*(1.25-.25*a)));g.lineTo(mid+side*len*b,y0-rise*(b*(1.25-.25*b)));g.stroke();}}
  for(let i=0;i<70;i++){const u=.09+R(i,2)*.07,l=6+R(i,4)*22,d=R(i,6)>.5?1:-1;g.strokeStyle='rgba(248,240,224,.9)';g.lineWidth=1.3;g.beginPath();g.moveTo(mid,h*(1-u));g.quadraticCurveTo(mid+d*l*.7,h*(1-u)-l*.2,mid+d*l,h*(1-u)+l*(R(i,8)-.3));g.stroke();}
  const q=g.createLinearGradient(0,h,0,0);q.addColorStop(0,'#f4e8cf');q.addColorStop(.5,'#e6d3ad');q.addColorStop(1,'#b98f56');g.fillStyle=q;g.beginPath();g.moveTo(mid-4,h);g.lineTo(mid+4,h);g.lineTo(mid+.8,h*.05);g.lineTo(mid-.8,h*.05);g.fill();
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t;}
 function plume(mat,seed){
  const n=18,len=.86+seed*.05,wide=len*.25,at=[],uv=[],ix=[];
  for(let i=0;i<=n;i++){const u=i/n;for(let k=0;k<=4;k++){const v=k/4,s=v-.40;at.push(s*wide+Math.sin(u*1.7)*.05,.014+.11*Math.pow(u-.45,2)+.10*Math.abs(s)*Math.abs(s)*(1-u*.4)*(s<0?1.6:1),(u-.5)*len);uv.push(v,u);if(i<n&&k<4){const a=i*5+k;ix.push(a,a+5,a+1,a+1,a+5,a+6);}}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(at,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();const mesh=new T.Mesh(g,mat);mesh.name='Long feather '+(seed+1);mesh.castShadow=mesh.receiveShadow=true;return mesh;}
 function lay(){plumes=new T.Group();plumes.name='Feathers at Wrenfell Keep';const mat=new T.MeshStandardMaterial({name:'Night feather',map:painted(),color:'#dcd6ca',alphaTest:.45,side:T.DoubleSide,roughness:.86,metalness:0});
  N.FEATHERS.forEach((f,i)=>{const m=plume(mat,i);m.position.set(f.x,land(f.x,f.z)+f.up+.012,f.z);m.rotation.y=f.turn;plumes.add(m);});
  G.scene.add(plumes);Promise.resolve(G.programWarmup?.soon?.(plumes,6000,{files:true})).catch(()=>{});}
 for(const [i,f] of N.FEATHERS.entries())W.addThing?.({kind:'nightfeather',id:'feather_'+i,x:f.x,z:f.z,g:null,reach:2.6,label:()=>plumes&&!herd()?'Look at the long feather (E)':'',use:()=>{if(!plumes)return;
  G.toast?.(['An owl’s feather, white and gold with brown bars. But it is as long as your arm.','So soft that it makes no sound when you wave it. No owl is that big.','It is still warm. Whoever lost it comes at night.'][i]);}});

 /* ---- every moment ---- */
 G.on('lighting',dt=>{dt=Math.min(dt||0,.1);if(!(dt>0))return;
  for(let i=due.length;i--;){const q=due[i];q.t-=dt;if(q.t<=0){due.splice(i,1);arrive(q.i);}}
  slow-=dt;if(slow>0)return;slow=.4;if(document.hidden||document.getElementById('load'))return;
  const d=dist(N.KEEP.x,N.KEEP.z),t=G.time?.dayT?.();if(d<90&&!plumes)lay();if(plumes)plumes.visible=d<140;if(t===undefined)return;
  if(!called){if(N.comes(t)&&d<230)prepare();if(ready&&N.comes(t)&&d<74&&free())come();}
  else if(!N.stays(t)){due=[];leave(t);}
  else{const h=herd();if(h&&!h.members.length&&!due.length&&d>HERD.sight)called=2;}});
 G.quest?.addAch?.({id:'nightwings',icon:'🦉',label:'Not a sound',desc:'Make friends with one of the horses that come to Wrenfell Keep at night',v:s=>s.wildSeen?.owls||0,goal:1,r:{g:8,c:800}});
 G.nightHerd={get herd(){return herd();},get due(){return due.length;},get called(){return called;},come,leave,plan:N};
}
