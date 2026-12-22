/* The real things in the stall that stand for the sections of the game. */
import * as THREE from 'three';
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {V,rng,board,rbox,tube,lathe,sheet,strap,Builder,tex} from './kit.mjs';
import {strawH,L} from './barn.mjs';
import {strawMaterial,strawField} from './straw.mjs';

const HALF=Math.PI/2;
/* ---- the saddle and bridle are the game's own Western tack, taken off the horse part by part --------- */
export function takeTack(actor){
 const out={saddle:[],bridle:[]};actor.mount.updateMatrixWorld(true);const inv=actor.mount.matrixWorld.clone().invert();
 actor.mount.traverse(m=>{if(!m.isSkinnedMesh)return;const mat=[].concat(m.material)[0];if(!/Saddle/.test(mat?.name||''))return;
  const g=m.geometry,n=g.attributes.position.count,ix=g.index.array,p=new Float32Array(n*3),v=V();for(let i=0;i<n;i++){m.getVertexPosition(i,v);v.applyMatrix4(m.matrixWorld).applyMatrix4(inv);v.toArray(p,i*3);}
  const par=new Int32Array(n).map((_,i)=>i),f=i=>{while(par[i]!==i)i=par[i]=par[par[i]];return i;},key=new Map();
  for(let i=0;i<n;i++){const k=Math.round(p[i*3]*2e3)+','+Math.round(p[i*3+1]*2e3)+','+Math.round(p[i*3+2]*2e3);if(key.has(k))par[f(i)]=f(key.get(k));else key.set(k,i);}
  for(let i=0;i<ix.length;i+=3){par[f(ix[i])]=f(ix[i+1]);par[f(ix[i+1])]=f(ix[i+2]);}
  const box=new Map();for(let i=0;i<n;i++){const r=f(i);let q=box.get(r);if(!q)box.set(r,q=new THREE.Box3());q.expandByPoint(v.fromArray(p,i*3));}
  const kind=new Map();for(const [r,b] of box){const lo=b.min,hi=b.max;kind.set(r,lo.z>.93?'bridle':hi.z<.42&&!(lo.x<-.2&&hi.x>.2&&lo.y<1.0)&&!(lo.y<1.1&&hi.x-lo.x<.26)?'saddle':null);}
  for(const what of['saddle','bridle']){const id=[];for(let i=0;i<ix.length;i+=3)if(kind.get(f(ix[i]))===what)id.push(ix[i],ix[i+1],ix[i+2]);if(!id.length)continue;
   const map=new Map(),pos=[],uv=[],jx=[];for(const i of id){let k=map.get(i);if(k===undefined){map.set(i,k=map.size);pos.push(p[i*3],p[i*3+1],p[i*3+2]);uv.push(g.attributes.uv.getX(i),g.attributes.uv.getY(i));}jx.push(k);}
   const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));q.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));q.setIndex(jx);q.computeVertexNormals();out[what].push({geometry:q,map:mat.map});}});
 return out;
}
function tackMesh(parts,center){const G=new THREE.Group();for(const {geometry,map} of parts){const g=geometry.clone();g.translate(-center.x,-center.y,-center.z);const m=new THREE.Mesh(g,new THREE.MeshPhysicalMaterial({map,roughness:.5,metalness:0,side:THREE.DoubleSide,color:0xd8c8ba,clearcoat:.12,clearcoatRoughness:.5}));m.castShadow=m.receiveShadow=true;G.add(m);}return G;}

/* ---- small recipes ------------------------------------------------------------------------------------ */
function rosette(b,{c,c2,r=.062,tails=.17}){
 const ring=(R0,R1,n,z,col,amp)=>b.add(sheet((u,v)=>{const a=u*Math.PI*2,k=n*a,rr=R0+(R1-R0)*v,w=(Math.abs(((k/Math.PI)%2)-1)*2-1)*amp*v;return V(Math.cos(a+.12*Math.sin(k)*v/n*3)*rr,Math.sin(a)*rr,z+w-v*.006);},n*10,5),'satin',{},col);
 ring(r*.42,r,22,.012,c,.007);ring(r*.36,r*.74,18,.021,c2,.006);ring(r*.3,r*.52,14,.028,c,.004);
 b.add(lathe([[0,.012],[r*.30,.010],[r*.36,.004],[r*.36,0]],{seg:32}),'gold',{p:[0,0,.027],r:[HALF,0,0]});
 const s=new THREE.Shape([[0,.013],[.004,.004],[.013,.004],[.006,-.002],[.009,-.012],[0,-.005],[-.009,-.012],[-.006,-.002],[-.013,.004],[-.004,.004]].map(p=>new THREE.Vector2(...p)));b.add(new THREE.ExtrudeGeometry(s,{depth:.002,bevelEnabled:true,bevelSize:.0008,bevelThickness:.0008,bevelSegments:1}),'brass',{p:[0,0,.039]});
 const tail=(x0,x1,col,z,l)=>b.add(sheet((u,v)=>{const w=r*.40,X=x0+(x1-x0)*v+(u-.5)*w;let y=-r*.5-l*v;if(v>.97)y+=Math.abs(u-.5)*-.03;return V(X,y,z+.007*Math.sin(v*7+x0*60)+.003*Math.cos(u*3));},8,20),'satin',{},col);
 tail(-r*.18,-r*.5,c,.008,tails);tail(r*.18,r*.5,c,.007,tails*.94);tail(0,0,c2,.012,tails*.8);
}
function hook(b,mat='brass'){b.add(rbox(.05,.09,.008,.003),mat);b.add(tube([[0,.012,0],[0,.012,.045],[0,.0,.075],[0,.022,.095],[0,.045,.098]],.0065,{seg:10}),mat);b.add(new THREE.SphereGeometry(.0105,14,10),mat,{p:[0,.05,.098]});for(const y of[-.03,.032])b.add(new THREE.SphereGeometry(.0045,8,6),'iron',{p:[0,y,.004],s:[1,1,.5]});}
function mapPrint(){const N=1024,c=document.createElement('canvas');c.width=N;c.height=N;const x=c.getContext('2d');x.fillStyle='#c9a86d';x.fillRect(0,0,N,N);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;
 const im=new Image();im.src=new URL('./img/map.webp',import.meta.url).href;im.onload=()=>{
  x.filter='brightness(.80) contrast(2.1) saturate(1.15) sepia(.52)';x.drawImage(im,0,0,N,N);x.filter='none';
  x.globalCompositeOperation='multiply';const g=x.createRadialGradient(N/2,N/2,N*.30,N/2,N/2,N*.74);g.addColorStop(0,'#fff3d6');g.addColorStop(.7,'#ecd3a0');g.addColorStop(1,'#a97c42');x.fillStyle=g;x.fillRect(0,0,N,N);
  for(let i=0;i<9;i++){const a=.07+.03*(i%3);x.fillStyle=`rgba(120,78,34,${a})`;x.beginPath();x.ellipse((i*397)%N,(i*271)%N,60+i*14,48+i*9,i,0,7);x.fill();}
  x.globalCompositeOperation='source-over';x.strokeStyle='#5b3a1c';x.lineWidth=7;x.strokeRect(34,34,N-68,N-68);x.lineWidth=2;x.strokeRect(46,46,N-92,N-92);
  x.setLineDash([16,13]);x.lineWidth=7;x.strokeStyle='#8c2a20';x.beginPath();x.moveTo(514,512);x.bezierCurveTo(430,440,390,380,350,296);x.stroke();x.beginPath();x.moveTo(514,512);x.bezierCurveTo(620,470,700,420,740,404);x.stroke();x.setLineDash([]);
  x.fillStyle='#8c2a20';for(const [a,b] of[[350,296],[740,404]]){x.beginPath();x.arc(a,b,11,0,7);x.fill();}
  x.save();x.translate(850,850);x.fillStyle='#5b3a1c';for(let i=0;i<8;i++){x.rotate(Math.PI/4);const l=i%2?46:82;x.beginPath();x.moveTo(0,-l);x.lineTo(11,-11);x.lineTo(0,0);x.fill();x.globalAlpha=.45;x.beginPath();x.moveTo(0,-l);x.lineTo(-11,-11);x.lineTo(0,0);x.fill();x.globalAlpha=1;}x.beginPath();x.lineWidth=3;x.strokeStyle='#5b3a1c';x.arc(0,0,58,0,7);x.stroke();x.restore();
  const say=()=>{x.fillStyle='#4a2d14';x.textAlign='center';x.font='600 56px Stix, Georgia, serif';x.fillText('Meadowlark Ranch',N/2,122);t.needsUpdate=true;};say();document.fonts?.load('600 56px Stix').then(()=>0,()=>0);t.needsUpdate=true;};return t;}
const nailAt=(b,x,y,z)=>{b.add(new THREE.SphereGeometry(.0085,12,8),'brass',{p:[x,y,z+.003],s:[1,1,.55]});};

export function buildThings({scene,M,actor,strawMat,blade}){
 const things={},r=rng(33);
 const make=(id,o,fn,pick)=>{const b=new Builder(M,id);fn(b);const g=b.build();g.position.set(...o.p);if(o.r)g.rotation.set(...o.r);scene.add(g);g.updateMatrixWorld(true);
  const m=new THREE.Mesh(new THREE.BoxGeometry(...pick.s),new THREE.MeshBasicMaterial());m.position.set(...pick.p);m.visible=false;m.name='pick-'+id;g.add(m);m.userData.id=id;things[id]={id,group:g,pick:m,at:V()};m.updateMatrixWorld(true);m.getWorldPosition(things[id].at);return things[id];};
 const Z=L.ZF+.016;
 /* World Map: the game's own map, printed on old paper and pinned to the boards */
 M.mapArt=new THREE.MeshStandardMaterial({map:mapPrint(),roughness:.82,side:THREE.DoubleSide,color:0xc6b8a2});
 make('map',{p:[-.33,1.60,Z],r:[0,0,.022]},b=>{const w=.52,h=.47;
  b.add(sheet((u,v)=>{const x=(u-.5)*w,y=(v-.5)*h,e=Math.pow(Math.abs(u-.5)*2,6)*.006,curl=Math.pow(1-v,5)*(.012+.022*Math.pow(u,3)),fold=.0035*Math.abs(((u*4)%1)-.5)+.003*Math.abs(((v*3)%1)-.5);const rag=(Math.sin(v*37)+Math.sin(v*91+2))*.0012*Math.pow(Math.abs(u-.5)*2,30)*Math.sign(u-.5);return V(x+rag,y+(Math.sin(u*43)+Math.sin(u*87))*.0012*Math.pow(Math.abs(v-.5)*2,30),.006+e+curl+fold);},52,44),'mapArt');
  for(const [x,y] of[[-.235,.21],[.235,.212],[-.232,-.205]])nailAt(b,x,y,.012);},{p:[0,0,.03],s:[.54,.5,.08]});
 /* Breeding: the foal in a wooden frame */
 M.photo=new THREE.MeshStandardMaterial({map:tex('menu-stall/img/foal.webp',{srgb:true,repeat:false,flipY:true}),roughness:.6});
 make('breeding',{p:[-.42,2.055,Z],r:[-.05,0,-.02]},b=>{const w=.25,h=.25,f=.032;for(const s of[-1,1]){b.add(board(w+f*2,f,.022,{r,pine:true,ch:.004}),'pine',{p:[0,s*(h/2+f/2),.013]},[.62,.46,.34]);b.add(board(h,f,.022,{r,pine:true,ch:.004}),'pine',{p:[s*(w/2+f/2),0,.013],r:[0,0,HALF]},[.62,.46,.34]);}
  b.add(new THREE.PlaneGeometry(w+.004,h+.004),'photo',{p:[0,0,.006]});b.add(new THREE.PlaneGeometry(w,h),'glass',{p:[0,0,.012]});},{p:[0,0,.02],s:[.33,.33,.07]});
 /* Friends and Club: show ribbons on a peg rail */
 make('club',{p:[.17,2.085,Z]},b=>{b.add(board(.62,.055,.026,{r,ch:.005}),'wood',{p:[0,.0,.017]},[1.0,.78,.62]);
  [[-.21,'#1f4f9c','#f3ecdf',.30],[-.02,'#a81f27','#f3ecdf',.10],[.19,'#c99216','#f6f0e4',-.08]].forEach(([x,c,c2,q],i)=>b.at({p:[x,-.045-(i===1?.02:0),.030],r:[0,0,q*.12]},()=>rosette(b,{c,c2,r:i===1?.074:.062,tails:i===1?.19:.16})));},{p:[0,-.1,.04],s:[.66,.36,.1]});
 /* Tack and Wardrobe: the saddle on its arm, the bridle on its hook */
 const parts=actor?takeTack(actor):null;
 const tack=make('tack',{p:[-.24,1.10,Z]},b=>{
  b.add(board(.13,.30,.03,{r,ch:.006}),'wood',{p:[0,-.06,.012]},[1.3,1.1,.95]);b.add(board(.56,.085,.085,{r,ch:.014}),'wood',{p:[0,0,.30],r:[0,HALF,0]},[1.35,1.15,1.0]);for(const s of[-1,1])b.add(board(.50,.10,.022,{r}),'wood',{p:[s*.075,.03,.31],r:[s*.62,HALF,0],order:'YXZ'},[1.35,1.15,1.0]);
  b.add(board(.34,.05,.04,{r}),'wood',{p:[0,-.12,.15],r:[-.72,HALF,0],order:'ZYX'},[1.2,1.0,.9]);
  b.at({p:[.57,.62,.0]},()=>hook(b));for(const [x,w,h2,z] of[[0,.055,.60,.085],[.012,.035,.50,.075]])b.add(strap([[.57+x-.012,.655,z],[.57+x-w,.48,z-.03],[.57+x-w*1.3,.655-h2*.7,z-.055],[.57+x-w*.5,.655-h2,z-.05],[.57+x+w*.6,.655-h2*.98,z-.05],[.57+x+w*1.3,.655-h2*.65,z-.055],[.57+x+w*.9,.48,z-.03],[.57+x+.012,.655,z]],.013,.0032,{n:64}),'leather',{},[.62,.42,.32]);},{p:[.02,.0,.30],s:[.68,.56,.55]});{const q=tack.pick.clone();q.geometry=new THREE.BoxGeometry(.24,.74,.12);q.position.set(.57,.34,.08);tack.group.add(q);q.updateMatrixWorld(true);tack.pick2=q;}
 if(parts&&parts.saddle.length){const s=tackMesh(parts.saddle,V(0,1.36,0));s.rotation.set(0,HALF*1.0+.42,0);s.position.set(.02,-.02,.33);s.scale.setScalar(.92);tack.group.add(s);tack.saddle=s;}
 if(parts&&parts.bridle.length){const s=tackMesh(parts.bridle,V(-.03,1.93,1.03));s.rotation.set(.42,-.30,.03,'YXZ');s.position.set(.57,.63,.10);tack.group.add(s);tack.bridle=s;}
 /* Shop: the feed trunk with a wrapped parcel on it */
 const paper='#b98a57',ty=strawH(.36,-1.7)-.05;
 make('shop',{p:[.36,ty,-1.70],r:[0,-.12,0]},b=>{const w=.74,h=.40,d=.40;
  for(const s of[-1,1])for(let i=0;i<3;i++)b.add(board(w,h/3-.002,.022,{r}),'wood',{p:[0,h/3*(i+.5),s*(d/2-.011)]},[1.15,1.35,1.18]);for(const s of[-1,1])for(let i=0;i<3;i++)b.add(board(d-.04,h/3-.002,.022,{r}),'wood',{p:[s*(w/2-.011),h/3*(i+.5),0],r:[0,HALF,0]},[1.15,1.35,1.18]);
  for(let i=0;i<3;i++)b.add(board(w+.03,(d+.03)/3-.001,.026,{r}),'wood',{p:[0,h+.013,((i+.5)/3-.5)*(d+.03)],r:[HALF,0,0]},[1.2,1.4,1.22]);
  for(const x of[-.25,.25]){b.add(rbox(.05,h,.006,.002),'leather',{p:[x,h/2,d/2+.003],uv:[2,2]},[.75,.6,.5]);b.add(rbox(.05,.006,d+.03,.002),'leather',{p:[x,h+.029,0],uv:[2,2]},[.75,.6,.5]);b.add(rbox(.062,.05,.008,.003),'brass',{p:[x,h*.78,d/2+.008]});b.add(rbox(.03,.026,.012,.003),'iron',{p:[x,h*.78,d/2+.008]});}
  for(const x of[-1,1])for(const y of[.03,h-.03])b.add(rbox(.06,.06,.008,.003),'brass',{p:[x*(w/2-.028),y,d/2+.002]});b.add(rbox(.07,.085,.01,.003),'brass',{p:[0,h-.05,d/2+.004]});b.add(lathe([[0,.012],[.011,.010],[.013,0]],{seg:20}),'brass',{p:[0,h-.055,d/2+.008],r:[HALF,0,0]});
  b.at({p:[.10,h+.028,.0],r:[0,.32,0]},()=>{b.add(rbox(.27,.15,.20,.006,2),'paper',{p:[0,.075,0]},paper);for(const [s,p] of[[[.274,.0035,.024],[0,.1505,0]],[[.024,.0035,.204],[0,.1512,0]],[[.274,.024,.0035],[0,.075,.1005]],[[.0035,.153,.024],[.136,.075,0]],[[.024,.153,.0035],[0,.075,.1008]]])b.add(rbox(...s,.001,1),'satin',{p},'#9c2a32');
   for(const s of[-1,1])b.add(sheet((u,v)=>{const a=u*Math.PI*2;return V(s*(.004+.052*(1-Math.cos(a))*.5+.004),.153+.026*Math.sin(a)*(1-.2*u)+.012*(1-Math.cos(a))*.5,(v-.5)*.024*(1+.3*Math.sin(a)));},26,3),'satin',{r:[0,s*.25,0]},'#a92f37');b.add(rbox(.022,.016,.022,.005),'satin',{p:[0,.158,0]},'#9c2a32');
   for(const s of[-1,1])b.add(sheet((u,v)=>V(s*(.008+.07*v),.154-.0*v+.012*Math.sin(v*4),.012+.05*v+(u-.5)*.022),3,12),'satin',{},'#a92f37');});},{p:[0,.28,0],s:[.8,.62,.5]});
 /* Journey: the leather journal on a bale of straw */
 const bale=new Builder(M,'bale');const bx=-.92,bz=-1.0,by=strawH(bx,bz)-.03;
 M.twine=new THREE.MeshStandardMaterial({color:0x8d3f2c,roughness:.9});
 bale.add(rbox(.90,.40,.44,.045,3),'bale',{p:[0,.20,0]},[.50,.44,.36]);for(const z of[-.12,.12])bale.add(tube([[-.455,.0,z],[-.458,.2,z],[-.44,.395,z],[0,.406,z],[.44,.395,z],[.458,.2,z],[.455,0,z]],.0028,{seg:5,n:60}),'twine');
 const bg=bale.build();bg.position.set(bx,by,bz);bg.rotation.y=.34;scene.add(bg);bg.updateMatrixWorld(true);
 {const w=.90,h=.40,d=.44,size=q=>({len:.05+q()*q()*.20,w:.0026+q()*.0024}),e=q=>q()-.5;
  bg.add(strawField(1900,(i,q)=>{const flat=q()<.75,rim=q()<.14;return rim?{p:V(e(q)*w,h*(.96+q()*.06),d/2*(.9+q()*.1)),yaw:q()*6.283,pitch:e(q)*1.1,roll:q()*6,k:.62,...size(q)}:{p:V(e(q)*w*.97,h+.002+q()*.006,e(q)*d*.97),yaw:flat?e(q)*1.1:q()*6.283,pitch:e(q)*.30,roll:q()*6,k:.84,...size(q)};},strawMat,blade,{seed:21}));
  bg.add(strawField(2300,(i,q)=>{const front=q()<.68,y=q()*h*.98,k=.42+.42*y/h+q()*.22;return front?{p:V(e(q)*w*.98,y,d/2+.001+q()*.006),yaw:e(q)*.35,pitch:e(q)*(q()<.75?.5:2.2),roll:q()*6,k,...size(q)}:{p:V((q()<.5?-1:1)*(w/2+.002),y,e(q)*d*.97),yaw:HALF+e(q)*.4,pitch:e(q)*1.4,roll:q()*6,k,...size(q)};},strawMaterial({packed:true}),blade,{seed:22}));things.bale=bg;}
 const top=by+.415;
 make('journey',{p:[bx+.15,top,bz+.02],r:[.02,.62,.0]},b=>{const w=.19,h=.25,d=.036;
  b.add(rbox(w-.012,d-.008,h-.014,.002),'paper',{p:[.002,d/2+.001,0]},'#e2d3b0');for(const y of[.0015,d+.0015])b.add(rbox(w,.0055,h,.0025,2),'leather',{p:[0,y+.001,0],uv:[2.4,2.4]},[1.0,.62,.46]);b.add(rbox(.012,d+.006,h,.005,3),'leather',{p:[-w/2+.001,d/2+.002,0],uv:[2.4,2.4]},[.95,.58,.42]);
  for(const s of[-1,1]){b.add(rbox(w-.022,.0012,.0016,.0005,1),'brass',{p:[0,d+.0062,s*(h/2-.012)]});b.add(rbox(.0016,.0012,h-.024,.0005,1),'brass',{p:[s*(w/2-.011),d+.0062,0]});}
  const S=[],Q=[];for(let i=0;i<=28;i++){const a=-.62+i/28*(Math.PI+1.24);S.push(new THREE.Vector2(Math.cos(a)*.036,Math.sin(a)*.040*(Math.sin(a)<0?1.45:1)));Q.push(new THREE.Vector2(Math.cos(a)*.0255,Math.sin(a)*.028*(Math.sin(a)<0?1.75:1)));}
  b.add(new THREE.ExtrudeGeometry(new THREE.Shape([...S,...Q.reverse()]),{depth:.0018,bevelEnabled:true,bevelSize:.0006,bevelThickness:.0006,bevelSegments:1}),'brass',{p:[0,d+.0055,-.004],r:[-HALF,0,0]});
  b.add(strap([[w/2-.03,d+.008,.02],[w/2+.002,d+.006,.02],[w/2+.006,d/2,.02],[w/2+.002,.0,.02]],.018,.003,{up:V(0,0,1)}),'leather',{},[.7,.42,.3]);b.add(rbox(.016,.005,.026,.002),'brass',{p:[w/2-.028,d+.011,.02]});
  b.add(sheet((u,v)=>V(-.02+(u-.5)*.009,d*.6-.0*v-.012*v*v,h/2-.004+.055*v),2,10),'satin',{},'#9c2a32');},{p:[0,.03,0],s:[.26,.12,.32]});
 return things;
}

/* a brass plate with the horse's name cut into it, screwed to the stall door */
export function doorPlate(M,name,x,z){
 const c=document.createElement('canvas');c.width=1024;c.height=256;const q=c.getContext('2d');q.fillStyle='#b78a48';q.fillRect(0,0,1024,256);{const g=q.createRadialGradient(512,128,90,512,128,560);g.addColorStop(0,'rgba(235,205,140,.55)');g.addColorStop(.6,'rgba(150,108,52,.25)');g.addColorStop(1,'rgba(52,32,12,.85)');q.fillStyle=g;q.fillRect(0,0,1024,256);}for(let i=0;i<900;i++){q.fillStyle=`rgba(${i%2?255:60},${i%2?230:40},${i%2?170:10},${.02+Math.random()*.05})`;q.fillRect(Math.random()*1024,Math.random()*256,60+Math.random()*300,1);}
 q.strokeStyle='#5d3f16';q.lineWidth=5;q.strokeRect(26,26,972,204);q.textAlign='center';q.textBaseline='middle';const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;
 const write=()=>{q.font='italic 500 150px Stix, Georgia, serif';let k=150;while(q.measureText(name).width>860&&k>60)q.font=`italic 500 ${k-=8}px Stix, Georgia, serif`;q.fillStyle='rgba(255,226,160,.8)';q.fillText(name,514,137);q.fillStyle='#3b2408';q.fillText(name,511,132);t.needsUpdate=true;};
 (document.fonts?document.fonts.load('italic 500 150px Stix'):Promise.resolve()).then(write,write);
 const G=new THREE.Group(),m=new THREE.Mesh(rbox(.42,.105,.006,.003),new THREE.MeshStandardMaterial({color:0x8f6a35,metalness:1,roughness:.38,envMapIntensity:1.5}));const f=new THREE.Mesh(new THREE.PlaneGeometry(.412,.098),new THREE.MeshStandardMaterial({map:t,metalness:.92,roughness:.33,envMapIntensity:1.7}));f.position.z=.0035;G.add(m,f);
 for(const s of[-1,1]){const b=new THREE.Mesh(new THREE.SphereGeometry(.006,10,8),M.iron);b.position.set(s*.192,0,.004);b.scale.z=.5;G.add(b);}
 G.position.set(x,.80,z);G.traverse(o=>{if(o.isMesh)o.receiveShadow=true;});G.name='plate-'+name;return G;
}
/* the pet in the straw: the game's own puppy model, sitting */
export async function buildPet({scene,at,strawH}){
 const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');const g=await new GLTFLoader().loadAsync(new URL('../models/pets/shiba.glb',import.meta.url).href);
 const o=g.scene;o.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(o),k=.50/(b.max.y-b.min.y);const G=new THREE.Group();G.add(o);o.scale.multiplyScalar(k);G.position.set(at.x,strawH(at.x,at.z)-b.min.y*k-.02,at.z);G.rotation.y=.25;G.name='pet';
 o.traverse(m=>{if(m.isMesh){m.castShadow=m.receiveShadow=true;m.frustumCulled=false;}});scene.add(G);
 const mix=new THREE.AnimationMixer(o),clip=g.animations.find(a=>/sit/.test(a.name))||g.animations[0];if(clip)mix.clipAction(clip).play();
 const p=new THREE.Mesh(new THREE.BoxGeometry(.34,.55,.40),new THREE.MeshBasicMaterial());p.position.set(at.x,G.position.y+.27,at.z);p.visible=false;scene.add(p);p.updateMatrixWorld(true);
 return {id:'pets',group:G,pick:p,at:V(at.x,G.position.y+.30,at.z),tick:dt=>mix.update(dt)};
}
