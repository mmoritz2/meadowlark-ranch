/* The guest stable of the Blossom Inn, across the square: a shingle roof that is open to the front, so that everybody can see who is there.
   Over each of the two places hangs a painted board with the name of the guest, and under it ten hooks; on the hooks hang the horseshoes.
   Between the places the guest book lies on its desk. Built from the pieces of the houses (assets/homes/parts.js, timber.js). Looked at
   from the north: z goes away from the square, and what lies to the left has a positive x. Metres. */
import {inSteps} from '../in-steps.mjs?v=1';
import {workshop} from '../valley-tales/smithy.js?v=light-1';
import {PLACE,SPOTS,SHOES,BOOK} from './plan.mjs?v=1';
const FRONT=-1.10,BEAM=2.96,HOOK=.265,R=.084,BOX={x:1.55,y:1.56,z:.49,w:2.3};
/** the hooks over place i: x, seen in the frame of the stable */
const hook=(i,n)=>SPOTS[i].x+((SHOES-1)/2-n)*HOOK;
const shoeShape=T=>{const pts=[];for(let i=0;i<=18;i++){const a=(i/18*1.56-.78)*Math.PI;pts.push(new T.Vector3(Math.sin(a)*R*(1-.10*Math.abs(i/9-1)**3),Math.cos(a)*R*1.12,0));}const g=new T.TubeGeometry(new T.CatmullRomCurve3(pts),26,.0135,6,false);g.scale(1,1,.55);g.translate(0,-R*1.12,0);return g;};
/** loose straw: some hundred stalks, each bent a little, thinner towards the edge */
function straw(T,hash,w,d,n,seed){const P=[],N=[],U=[],I=[];for(let i=0;i<n;i++){const a=hash(i,seed)*6.283,r=Math.sqrt(hash(i,seed+1))*(.82+.18*hash(i,seed+2)),x=Math.cos(a)*r*w/2,z=Math.sin(a)*r*d/2,t=hash(i,seed+3)*6.283,l=.10+.13*hash(i,seed+4),s=.0042+.0026*hash(i,seed+5),y=.006+.030*hash(i,seed+6)*(1.1-r),c=Math.cos(t),q=Math.sin(t),b=.012*hash(i,seed+7),v=hash(i,seed+8);
  for(let k=0;k<3;k++){const u=(k-1)*l,h=y+(k===1?b:0);P.push(x+c*u-q*s,h,z+q*u+c*s,x+c*u+q*s,h,z+q*u-c*s);N.push(0,1,0,0,1,0);U.push(v,k*.3,v+.02,k*.3);}const o=i*6;I.push(o,o+2,o+1,o+1,o+2,o+3,o+2,o+4,o+3,o+3,o+4,o+5);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);return g;}
function* house({X,tb},y,Q){
 const {T,Part,K,hash,PI}=X,b=new Part('Cottonwood | guest stable');b.at(PLACE.x,y,PLACE.z,0);
 /* three posts at the back, a stone under each; from every post two arms reach forward and carry the front beam */
 for(const x of[-3.1,0,3.1]){b.box(.34,.20,.34,'darkstone',x,.05,.42,null,.03);b.box(.17,2.62,.17,'honey',x,1.42,.42,null,.02);b.beam([x,1.72,.36],[x,2.86,FRONT+.18],.10,.12,'honey');b.beam([x,2.60,.70],[x,BEAM+.02,FRONT-.02],.10,.13,'honey');b.solid(.3,2.6,.3,x,0,.42);}yield;
 b.box(6.72,.17,.13,'honey',0,BEAM-.02,FRONT,null,.018);b.box(6.5,.13,.13,'honey',0,2.66,.42,null,.015);
 for(const x of[-2.35,-1.55,-.78,.78,1.55,2.35])b.beam([x,2.60,.70],[x,BEAM+.05,FRONT-.06],.055,.08,'oak');yield;
 /* the roof falls to the back: boards, then split shingles, an edge board all round */
 {const run=2.02,drop=.50,a=Math.atan2(drop,run),L=Math.hypot(run,drop),M=X.M('cream');b.box(6.96,.035,L,X.M('oak'),0,BEAM+.155-drop/2,FRONT-.20+run/2,[a,0,0],0);tb.shingles(b,{len:7.0,run,drop,x:0,y:BEAM+.20,z:FRONT-.20,ry:0,kind:'slate',seed:11});
  for(const q of[-1,1])b.box(.05,.19,L+.05,M,q*3.51,BEAM+.155-drop/2,FRONT-.20+run/2,[a,0,0],.008);b.box(7.06,.15,.05,M,0,BEAM+.165,FRONT-.235,null,.010);}yield;
 /* the back wall to the height of a horse's chest, with a rail; flowers on top of it */
 X.planks(b,6.05,1.22,.045,tb.mat('leaf'),0,.66,.50,{pitch:.172});b.box(6.16,.075,.16,'honey',0,1.30,.49,null,.014);b.box(6.05,.11,.05,'honey',0,.16,.455,null,.010);b.solid(6.1,1.3,.14,0,0,.50);yield;
 for(const q of[-1,1]){b.box(BOX.w,.21,.24,'honey',q*BOX.x,BOX.y-.10,BOX.z,null,.012);b.box(BOX.w-.05,.02,.19,'soil',q*BOX.x,BOX.y,BOX.z,null,0);}yield;
 /* for each guest a rack of hay, a bucket and straw under the hooves */
 for(const i of[0,1]){const q=i?-1:1,x=q*2.66;for(let k=0;k<6;k++)b.cyl(.008,.008,.56,'iron',x-.25+k*.10,1.02,.30,[.42,0,0],6);for(const v of[.78,1.26])b.cyl(.010,.010,.60,'iron',x,v,.30+(v-1.02)*.44,[0,0,PI/2],6);b.put(new T.SphereGeometry(1,18,10),'straw',x,1.03,.395,[.42,0,0],null,[.27,.235,.085]);b.put(straw(T,hash,.60,.50,420,30+i),'straw',x,1.03,.325,[-1.15,0,0],null);
  b.put(straw(T,hash,3.2,1.7,900,40+i*9),'straw',SPOTS[i].x,0,SPOTS[i].z+.10,null,null);yield;
  b.cyl(.15,.115,.27,'iron',q*3.02,.135,-.02,null,20);b.put(new T.TorusGeometry(.15,.009,6,26),K.mats.steel,q*3.02,.27,-.02,[PI/2,0,0],null);b.cyl(.140,.140,.008,K.mats.water||'snow',q*3.02,.225,-.02,null,20);yield;}
 /* ten hooks over each place */
 for(const i of[0,1])for(let n=0;n<SHOES;n++)b.put(new T.TorusGeometry(.022,.0055,5,10,PI*1.25),'iron',hook(i,n),BEAM-.115,FRONT-.068,[0,PI/2,PI*.90],null);yield;
 /* the boards: what is on them is painted below, when somebody comes */
 for(const i of[0,1]){const x=SPOTS[i].x;b.box(2.34,.56,.05,'beam',x,BEAM+.52,FRONT-.17,null,.014);for(const q of[-1,1])b.box(.05,.34,.05,'iron',x+q*.86,BEAM+.18,FRONT-.17,null,.006);}yield;
 /* the desk with the book */
 {const z=BOOK.z-PLACE.z;b.box(.40,.09,.40,'darkstone',0,.02,z,null,.02);b.box(.12,.96,.12,'honey',0,.50,z,null,.016);for(const q of[-1,1])b.beam([q*.15,.10,z],[0,.40,z],.05,.06,'honey');
  X.turned(b,0,1.04,z,0,()=>{const t=-.42;b.box(.74,.045,.54,'oak',0,0,0,[t,0,0],.012);b.box(.74,.05,.035,'oak',0,-.100,-.255,[t,0,0],.010);b.box(.60,.016,.42,'red',0,.035,-.005,[t,0,0],.006);
   for(const q of[-1,1]){const g=new T.PlaneGeometry(.275,.385,10,1),p=g.attributes.position;for(let k=0;k<p.count;k++){const u=(p.getX(k)+.1375)/.275,e=q>0?u:1-u;p.setZ(k,.030*Math.sin(Math.min(1,e*1.15)*PI)*(1-.35*e)+.004);}g.computeVertexNormals();b.put(g,'snow',q*.138,.044,-.007,[-PI/2+t,0,0],null);
    for(let k=0;k<9;k++)b.box(.20-.05*hash(k,q+4),.0012,.0045,'soot',q*.142,.078+(.15-k*.034)*Math.sin(t),-.038-(.15-k*.034)*Math.cos(t),[t,0,0],0);}
   b.box(.022,.003,.48,'red_',.02,.078,-.03,[t,0,0],0);});b.solid(.4,1.1,.4,0,0,z);}yield;
 for(const q of[-1,1])X.lantern(b,q*.34,BEAM-.62,FRONT-.02,.95);for(const q of[-1,1])b.cyl(.006,.006,.20,'iron',q*.34,BEAM-.13,FRONT-.02,null,6);
 return yield* b.finish();
}
/** the painted face of a board: two lines, a border, two small horseshoes */
function face(T,i){
 const c=document.createElement('canvas');c.width=1024;c.height=236;const q=c.getContext('2d'),t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;
 const m=new T.Mesh(new T.PlaneGeometry(2.24,.516),new T.MeshStandardMaterial({name:'Guest stable | board',map:t,roughness:.82}));m.name='Guest stable | the board of place '+(i+1);m.rotation.y=Math.PI;m.position.set(SPOTS[i].x,BEAM+.52,FRONT-.198);m.receiveShadow=true;m.onBeforeRender=()=>{};let was='';
 return {m,write(big,small){const key=big+'|'+small;if(key===was)return;was=key;q.fillStyle='#e6d8b2';q.fillRect(0,0,1024,236);for(let k=0;k<70;k++){q.fillStyle='rgba(120,92,48,'+(.02+.03*((k*37)%7)/7)+')';q.fillRect(0,(k*53)%236,1024,1+(k%3));}
  q.strokeStyle='#2c4f43';q.lineWidth=9;q.strokeRect(15,15,994,206);q.lineWidth=3;q.strokeRect(29,29,966,178);q.textAlign='center';q.textBaseline='middle';
  let s=112;do{q.font='700 '+s+'px Georgia, serif';s-=4;}while(q.measureText(big).width>690);q.fillStyle='#2c4f43';q.fillText(big,512,small?96:120);if(small){q.font='italic 600 46px Georgia, serif';q.fillStyle='#6b4a24';q.fillText(small,512,176);}
  for(const x of[96,928]){q.strokeStyle='#8a6a34';q.lineWidth=15;q.lineCap='round';q.beginPath();q.ellipse(x,118,27,33,0,Math.PI*.72,Math.PI*2.28);q.stroke();}t.needsUpdate=true;}};
}
export async function buildStable(G){
 const kit=await workshop(G),{T,K,W}=kit.X,y=Math.max(...[[3,.4],[-3,.4],[3,-1],[-3,-1],[0,0]].map(([u,v])=>W.groundH(PLACE.x+u,PLACE.z+v)))+.005;
 const root=await inSteps(house(kit,y)),live=new T.Group();live.name='Guest stable | what changes';live.position.set(PLACE.x,y,PLACE.z);
 const geo=shoeShape(T),mat=K.mats.steel.clone();mat.name='Guest stable | horseshoes';mat.color.set('#ffffff');mat.roughness=.42;const grey=new T.Color('#9aa0a6'),gold=new T.Color('#e0a63a');
 const places=SPOTS.map((s,i)=>{const f=face(T,i),m=new T.InstancedMesh(geo,mat,SHOES);m.name='Guest stable | horseshoes '+(i+1);m.frustumCulled=false;m.castShadow=true;m.count=0;m.visible=false;m.onBeforeRender=()=>{};for(let n=0;n<SHOES;n++)m.setColorAt(n,n===SHOES-1?gold:grey);live.add(f.m,m);return {m,f,n:0,swing:0,t:i*2};});
 const M=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),p=new T.Vector3(),one=new T.Vector3(1,1,1);
 const hang=(a,i)=>{for(let n=0;n<a.n;n++){const last=n===a.n-1?a.swing:0,w=.030*Math.sin(a.t*1.7+n*1.9)+last*Math.sin(a.t*7.5)*.9;e.set(w,.10*Math.sin(n*5.1),.035*Math.sin(n*3.7)+last*.3*Math.sin(a.t*5.1));q.setFromEuler(e);p.set(hook(i,n),BEAM-.128,FRONT-.088);M.compose(p,q,one);a.m.setMatrixAt(n,M);}a.m.instanceMatrix.needsUpdate=true;};
 let planted=false;
 return {root,live,y,places,
/** the flowers of the beds on the square, as soon as the village has them: the same plants, so nothing more has to be fetched */
  plant(){if(planted)return true;const o=G.scene.getObjectByName('Cottonwood | living square flowers');if(!o?.isInstancedMesh)return false;planted=true;const N=8,at=new T.Object3D(),m=new T.InstancedMesh(o.geometry,o.material,N*2);m.name='Guest stable | flowers';
   for(let k=0;k<N*2;k++){at.position.set((k<N?1:-1)*BOX.x+((k%N+.5)/N-.5)*(BOX.w-.10),BOX.y-.03,BOX.z+Math.sin(k*2.399)*.02);at.scale.set(.66,.58+.05*(k%3),.58);at.rotation.y=k%2*Math.PI;at.updateMatrix();m.setMatrixAt(k,at.matrix);}m.instanceMatrix.needsUpdate=true;m.computeBoundingSphere();m.castShadow=m.receiveShadow=true;live.add(m);return true;},
  /** what hangs over place i: the board and so many shoes; a fresh one swings for a while */
  set(i,{big,small,n,fresh}){const a=places[i];a.f.write(big,small);if(a.n!==n||fresh){a.n=n;a.m.count=n;a.m.visible=n>0;if(fresh)a.swing=.8;hang(a,i);}},
  tick(dt){for(const [i,a]of places.entries()){if(!a.n)continue;a.t+=dt;a.swing*=Math.exp(-dt*.75);if(a.swing<.01)a.swing=0;hang(a,i);}}};
}
