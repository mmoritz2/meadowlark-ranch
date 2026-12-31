/* The Nest Towers: two round towers of hewn stone, broken long ago, and in each a nest of branches where gryphlings sleep. Every stone
   is laid by the numbers in plan.mjs, so what one sees and what one bumps into are the same. The stone itself is the rock of the islands. */
import {TOWERS,SPOTS,isle,wallTop,doorHalf} from './plan.mjs?v=sky-flights-1';
import {rockMaterial} from './rock.js?v=1';
const {sin,cos,abs,max,min,floor,PI,hypot,sqrt}=Math,TAU=PI*2,wrap=a=>Math.atan2(sin(a),cos(a)),soft=(a,b,x)=>{const k=max(0,min(1,(x-a)/(b-a)));return k*k*(3-2*k);};
export const die=s=>{let a=s;return()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};};

/** hewn stones, one after the other into one net. `at(s,t,u)` puts the corners -1..1 of a stone into the world */
export function mason(){const pos=[],nor=[],say=[],shift=[],ix=[];let n=0;
 const F=[[0,1,2],[1,2,0],[2,0,1]];
 function stone(at,R,cut,rough,tell){const base=n,j=[];for(let c=0;c<8;c++)j.push([(R()-.5)*rough,(R()-.5)*rough,(R()-.5)*rough]);const mid=at(0,0,0),own=[(R()-.5)*16,(R()-.5)*10,(R()-.5)*16];
  // three points at every corner, one for each face that meets there
  for(let c=0;c<8;c++){const s=[c&1?1:-1,c&2?1:-1,c&4?1:-1];for(let f=0;f<3;f++){const q=s.map((v,i)=>i===f?v:v*(1-cut[i])),p=at(...q);for(let i=0;i<3;i++)p[i]+=j[c][i];
    const o=at(...s.map((v,i)=>i===f?v*1.2:v*(1-cut[i]))),e=at(...s.map(v=>v*1.2)),b=at(...s);let nx=(o[0]-p[0])*1.6+(e[0]-b[0])*.25,ny=(o[1]-p[1])*1.6+(e[1]-b[1])*.25,nz=(o[2]-p[2])*1.6+(e[2]-b[2])*.25;const l=hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;
    pos.push(...p);nor.push(nx,ny,nz);say.push(...tell(p,ny));shift.push(...own);n++;}}
  const V=(c,f)=>base+c*3+f,tri=(a,b,c)=>{const A=[0,1,2].map(i=>pos[a*3+i]),B=[0,1,2].map(i=>pos[b*3+i]),C=[0,1,2].map(i=>pos[c*3+i]),u=B.map((v,i)=>v-A[i]),w=C.map((v,i)=>v-A[i]),x=u[1]*w[2]-u[2]*w[1],y=u[2]*w[0]-u[0]*w[2],z=u[0]*w[1]-u[1]*w[0],o=x*(A[0]+B[0]+C[0]-3*mid[0])+y*(A[1]+B[1]+C[1]-3*mid[1])+z*(A[2]+B[2]+C[2]-3*mid[2]);if(o<0)ix.push(a,c,b);else ix.push(a,b,c);},quad=(a,b,c,d)=>{tri(a,b,c);tri(a,c,d);};
  for(const [f,g,h]of F){const G=1<<g,H=1<<h,D=1<<f;for(const d of[0,D])quad(V(d,f),V(d|G,f),V(d|G|H,f),V(d|H,f));   // the six faces
   for(const x of[0,G])for(const y of[0,H])quad(V(x|y,g),V(x|y|D,g),V(x|y|D,h),V(x|y,h));}                       // the twelve edges
  for(let c=0;c<8;c++)tri(V(c,0),V(c,1),V(c,2));}
 return {stone,build(T){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('say',new T.BufferAttribute(new Uint8Array(say),4,true));g.setAttribute('shift',new T.Float32BufferAttribute(shift,3));g.setIndex(n>65535?new T.Uint32BufferAttribute(ix,1):new T.Uint16BufferAttribute(ix,1));g.computeBoundingSphere();return g;}};}

/* In steps, course by course: whoever flies toward a warm wind is riding while this is built. */
function* lay(t,y0,M,R){
 const {R:Ro,wall}=t,Ri=Ro-wall,round=(a0,a1,b0,b1,r0,r1)=>(s,v,u)=>{const a=(a0+a1)/2+(a1-a0)/2*s,y=(b0+b1)/2+(b1-b0)/2*v,r=(r0+r1)/2+(r1-r0)/2*u;return [t.x0+sin(a)*r,y0+y,t.z0+cos(a)*r];};
 const byte=v=>max(0,min(255,Math.round(v*255)));
 const tell=(p,ny)=>{const x=p[0]-t.x0,z=p[2]-t.z0,y=p[1]-y0,d=hypot(x,z),a=Math.atan2(x,z),inside=d<Ro-wall*.55,top=wallTop(t,a),deep=max(0,top-y);
  const sky=inside?.75*Math.exp(-deep*.22)+.10:.62+.20*soft(0,6,y)+.12*max(0,ny),hollow=inside?.70-.12*soft(1,7,deep):.72+.28*soft(-.4,1.2,y);
  return [byte(hollow),byte(sky),0,byte(.42*soft(1.6,-.2,y)+.33*soft(1.3,.1,deep)*soft(-.2,.8,ny+.4)+.16*soft(0,1,cos(a-2.7))*(inside?0:1))];};
 // course by course
 const BINS=96,held=new Float32Array(BINS).fill(-9),over=(a,b)=>{const L=[];for(let i=Math.round(a/TAU*BINS),e=Math.max(i+1,Math.round(b/TAU*BINS));i<e;i++)L.push((i%BINS+BINS)%BINS);return L;};   // no stone lies on air
 let y=-1.1,k=0;const cuts=(y0,y1)=>{const m=(y0+y1)/2,L=[];const h=m<t.spring?t.half:doorHalf(t,m,.36);if(m<t.spring+t.half+.36&&h>0)L.push([t.door-h/Ro,t.door+h/Ro]);
   for(const w of t.slits||[])if(m>w.y&&m<w.y+w.h)L.push([w.a-w.half/Ro,w.a+w.half/Ro]);return L;};
 while(y<t.high+1){const h=.44+.20*R(),foot=y<.35,out=foot?.26:0,C=cuts(y,y+h),free=[];let from=R()*.3;
  // the ring, cut open where the door and the slits are
  const E=C.map(([a,b])=>[wrap(a),b-a]).sort((a,b)=>a[0]-b[0]);if(!E.length)free.push([from,from+TAU]);else E.forEach(([a,w],i)=>{const nx=E[(i+1)%E.length][0]+(i===E.length-1?TAU:0);free.push([a+w,nx]);});
  for(const [a0,a1]of free){const n=max(1,Math.round((a1-a0)*Ro/(foot?1.35:1.12)));let a=a0;const W=Array.from({length:n},()=>.65+.7*R()),sum=W.reduce((p,q)=>p+q,0);for(const w of W){const b=a+(a1-a0)*w/sum,m=(a+b)/2,top=wallTop(t,m);if(y+h*.6<top&&(y<t.low-.6||over(a,b).filter(i=>held[i]>y-.08).length>=over(a,b).length*.62)&&!(y+h>top-.75&&R()<.22)&&!(y+h>top-1.6&&R()<.04)){const j=(R()-.5)*.09;for(const i of over(a,b))held[i]=y+h;
     M.stone(round(a,b,y,y+h,Ri-(foot?.05:0)-R()*.05,Ro+out+j),R,[.05/((b-a)*Ro/2+.01),.05/(h/2),.09],.035,tell);}a=b;}}
  y+=h;k++;yield;}
 // the arch over the door
 const r0=t.half,r1=t.half+.50,n=t.half>1.2?11:9;for(let i=0;i<n;i++){const p0=PI*i/n,p1=PI*(i+1)/n,at=(s,v,u)=>{const p=(p0+p1)/2+(p1-p0)/2*s*.985,r=(r0+r1)/2+(r1-r0)/2*v,q=(Ri-.07+Ro+.12)/2+(Ro+.12-Ri+.07)/2*u,x=cos(p)*r,a=t.door+x/Ro;return [t.x0+sin(a)*q,y0+t.spring+sin(p)*r,t.z0+cos(a)*q];};M.stone(at,R,[.10,.08,.06],.03,tell);}
 yield;
 // sills and lintels of the slits
 for(const w of t.slits||[])for(const [a,b,o]of[[w.y-.22,w.y+.02,.10],[w.y+w.h-.02,w.y+w.h+.30,.06]])if(b<wallTop(t,w.a)-.3)M.stone(round(w.a-(w.half+.26)/Ro,w.a+(w.half+.26)/Ro,a,b,Ri-.03,Ro+o),R,[.06,.16,.07],.02,tell);
}

export function* createTowers({G,feel,rock,haze}){
 const T=G.THREE,art=G.world.ranchBuilderArt.kit,I=isle('towers'),q=feel.list.find(o=>o.I===I),root=new T.Group();root.name='Sky islands | towers';
 const M=mason(),R=die(41),out=[],say=(d,w)=>[255*d,255*w,0,90],wood=new art.Model('Sky islands | beams'),pieces=[];
 for(const t0 of TOWERS){const y0=feel.top(q,t0.x,t0.z),t={...t0,x0:t0.x,z0:t0.z,slits:t0.id==='tall'?[{a:t0.gap+PI,y:5.2,h:1.7,half:.30},{a:t0.gap+2.2,y:7.4,h:1.7,half:.30},{a:t0.gap-2.1,y:3.0,h:1.6,half:.30},{a:t0.gap+PI+.35,y:10.6,h:1.6,half:.30}]:[{a:t0.gap+PI,y:3.4,h:1.4,half:.26}]};
  yield* lay(t,y0,M,R);out.push({t,y0});
  // what fell lies in the grass on the broken side
  for(let i=0,n=t0.id==='tall'?30:18;i<n;i++){const a=t0.gap+(R()-.5)*1.7,d=t0.R+.7+R()*R()*7.5,x=t0.x+sin(a)*d,z=t0.z+cos(a)*d;if(feel.rim(q,x,z)<1.2)continue;const g=feel.top(q,x,z),s=[.30+.32*R(),.20+.10*R(),.26+.20*R()],e=new T.Euler((R()-.5)*1.1,R()*6.283,(R()-.5)*1.1),v=new T.Vector3();
   M.stone((p,r,u)=>{v.set(p*s[0],r*s[1],u*s[2]).applyEuler(e);return [x+v.x,g+s[1]*.35+v.y,z+v.z];},R,[.12,.16,.13],.05,(p,ny)=>[255*(.62+.38*soft(0,.4,p[1]-g)),200,0,255*(.62*soft(.35,-.1,p[1]-g)+.35*max(0,ny))]);}
  // beams that once carried a floor, and still carry the nest
  const r=t0.R-t0.wall+.35,y=t0.nest-.42;for(const [i,o]of[-1.55,-.55,.5,1.5].entries()){const s=o*t0.R/4.6,l=sqrt(max(.1,r*r-s*s)),a=t0.gap+.3,c=cos(a),n=sin(a);wood.beam([t0.x+c*s-n*l,y0+y+.04*i,t0.z-n*s-c*l],[t0.x+c*s+n*l*(i===3?.86:1),y0+y-.03*i,t0.z-n*s+c*l*(i===3?.86:1)],.26,.30,art.mats.aged);}
  yield;
 }
 const stones=new T.Mesh(M.build(T),rockMaterial(T,{map:rock.map,normal:rock.normalMap,stone:0,haze,blocks:true}));stones.name='Sky islands | hewn stones';stones.castShadow=stones.receiveShadow=true;const beams=wood.finish();root.add(stones);if(beams?.isObject3D)root.add(beams);else root.add(wood.root);
 yield;

 /* the nests: branches laid round and round, thicker below, and dry grass in the hollow */
 const twig=new T.CylinderGeometry(.6,1,1,5,4,true);{const p=twig.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i);p.setX(i,p.getX(i)+1.3*(1-4*y*y));p.setZ(i,p.getZ(i)+.5*sin(y*5));}twig.computeVertexNormals();}
 const bark=art.mats.oak.clone();bark.name='Sky islands | branches';bark.map=bark.roughnessMap=bark.aoMap=null;bark.metalness=0;bark.envMapIntensity=.45;bark.color.set('#ffffff');bark.roughness=1;const stalk=art.mats.straw.clone();stalk.name='Sky islands | dry grass';stalk.color.set('#ffffff');
 const litter=art.mats.straw.clone();litter.name='Sky islands | litter';litter.color.set('#a08c60');litter.side=T.DoubleSide;litter.envMapIntensity=.5;
 const mx=new T.Matrix4(),qa=new T.Quaternion(),up=new T.Vector3(0,1,0),dir=new T.Vector3(),at=new T.Vector3(),sc=new T.Vector3(),col=new T.Color();
 const twigs=[],straws=[];for(const {t,y0}of out){const B=t.bowl,r=die(t.id==='tall'?77:78),n=t.id==='tall'?430:300;
  for(let i=0;i<n;i++){const h=(i/n)**.8,a=r()*TAU,w=B*(.70+.30*h)*(.93+.16*r()),y=-.30+.98*h+(r()-.5)*.14,lift=(r()-.35)*.34,inward=(r()-.38)*.55,l=.9+1.5*r();
   dir.set(cos(a)-sin(a)*inward,lift,-sin(a)-cos(a)*inward).normalize();at.set(t.x+sin(a)*w,y0+t.nest+y,t.z+cos(a)*w);const k=(.018+.030*(1-h)*r()+.010*r());twigs.push([mx.compose(at,qa.setFromUnitVectors(up,dir).multiply(new T.Quaternion().setFromAxisAngle(up,r()*TAU)),sc.set(k,l,k)).clone(),.20+.34*r(),r()]);}
  for(let i=0;i<70;i++){const a=r()*TAU,s=(r()*2-1)*B*.8,l=2*sqrt(max(.2,B*B*.9-s*s));dir.set(sin(a),(r()-.5)*.06,cos(a)).normalize();at.set(t.x+cos(a)*s,y0+t.nest-.36+.12*r(),t.z-sin(a)*s);const k=.022+.03*r();twigs.push([mx.compose(at,qa.setFromUnitVectors(up,dir),sc.set(k,l,k)).clone(),.18+.25*r(),r()]);}
  for(let i=0,m=t.id==='tall'?1100:760;i<m;i++){const a=r()*TAU,w=B*.90*sqrt(r()),b=r()*TAU,y=-.16+.50*(w/B)**3+.05*r();dir.set(cos(b),(r()-.4)*.5,sin(b)).normalize();at.set(t.x+sin(a)*w,y0+t.nest+y,t.z+cos(a)*w);const k=.0045+.005*r();straws.push([mx.compose(at,qa.setFromUnitVectors(up,dir),sc.set(k,.35+.45*r(),k)).clone(),.55+.40*r(),r()]);}
  // the floor of the nest, so that no daylight comes through
  const bowl=new T.Mesh(new T.LatheGeometry([[.001,-.20],[B*.45,-.17],[B*.75,-.02],[B*.90,.26]].map(p=>new T.Vector2(...p)),28),litter);{const p=bowl.geometry.attributes.position,u=bowl.geometry.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,p.getX(i)/.9+.1,p.getZ(i)/.9+.3);}bowl.position.set(t.x,y0+t.nest,t.z);bowl.receiveShadow=true;bowl.name='Sky islands | bowl of a nest';root.add(bowl);yield;}
 const many=(g,m,L,name,tint)=>{const o=new T.InstancedMesh(g,m,L.length);L.forEach(([x,b,c],i)=>{o.setMatrixAt(i,x);o.setColorAt(i,tint(b,c));});o.name=name;o.castShadow=true;o.receiveShadow=true;o.computeBoundingSphere();root.add(o);return o;};
 many(twig,bark,twigs,'Sky islands | branches',(b,c)=>col.setRGB(b*.80,b*(.60+.05*c),b*(.40+.10*c)));const fine=many(twig,stalk,straws,'Sky islands | dry grass',(b,c)=>col.setRGB(b*2.0,b*(1.60+.15*c),b*.86));fine.castShadow=false;
 /* who lives there: two in the tall tower, one in the small one. They sleep, and lift their heads when wings come near */
 let who=null,making=false,failed=0,chirp=6;const HOME=[['tall',-.7,.35,.6,'sleep'],['tall',.75,-.3,2.6,'wash'],['small',.05,.1,1.2,'sleep']];
 async function wake(few){if(making||who||failed>2)return;making=true;try{const {createCritter}=await import('../valley-tales/critter.js?v=yard-1'),L=[];
   for(const [id,u,w,h,does]of few?HOME.filter((_,i)=>i!==1):HOME){const {t,y0}=out.find(o=>o.t.id===id),c=await createCritter(G,'gryphling',{scale:1.9,seed:L.length*7.3});c.g.name='Sky islands | gryphling';c.g.userData.sky=true;c.floor=()=>y0+t.nest-.10;c.put(root.parent.position.x+t.x+u,root.parent.position.z+t.z+w,h);c.do(does);c.g.visible=false;G.scene.add(c.g);await G.programWarmup?.soon?.(c.g,4000,{files:true});c.g.visible=true;L.push({c,t,y:y0+t.nest,does,near:0,h});}
   who=L;}catch(e){failed++;console.warn('gryphlings',e);}finally{making=false;}}
 function rest(){if(!who)return;for(const o of who)o.c.dispose();who=null;}
 function tick(dt,eye,near,few){if(near<150)wake(few);else if(near>260)rest();if(!who)return;chirp-=dt;
  for(const o of who){const d=hypot(eye.x-o.c.x,eye.y-o.y,eye.z-o.c.z),close=d<(o.near>0?24:17);if(close&&o.near<=0){o.near=5;if(chirp<0){chirp=7;G.petVoice?.('gryphling');}}else if(!close)o.near=max(0,o.near-dt);
   if(d>170){o.c.g.visible=false;continue;}o.c.g.visible=true;if(o.near>0){o.c.do('watch');const a=Math.atan2(eye.x-o.c.x,eye.z-o.c.z);o.c.heading+=wrap(a-o.c.heading)*(1-Math.exp(-dt*1.6));}else o.c.do(o.does);o.c.tick(dt);}}
 return {root,towers:out,stones,fine,tick,rest,get who(){return who;}};}
