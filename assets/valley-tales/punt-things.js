/* The old punt of Willowmere with its sixty-four patches, the four posts it ends up on, a rope, and Margaret, who is an eel. */
import {inSteps} from '../in-steps.mjs?v=1';
import {workshop} from './smithy.js?v=light-1';
import {plain} from './props.js?v=valley-tales-1';
/** Half a length, half a width, how deep it is. Bow towards +z, its bottom on the ground. */
export const HULL={end:2.42,wide:.76,deep:.47,ring:[0,.40,2.50]},FRAME={x:1.02,z:1.66,top:2.68,peg:2.02,bench:.45};
const wide=z=>{const q=Math.max(0,(Math.abs(z)-1.0)/1.42);return HULL.wide-.20*q*q;},keel=z=>{const q=Math.max(0,(Math.abs(z)-1.45)/.97);return .25*q*q*(1.4-.4*q);};

/** A rope, or anything else that is long and bends: `lay(t → [x,y,z])`. */
export function createCord(T,{material,n=26,k=7,thick=()=>.017,name='rope'}){
 const g=new T.BufferGeometry(),pos=new Float32Array((n+1)*(k+1)*3),nor=new Float32Array(pos.length),uv=new Float32Array((n+1)*(k+1)*2),ix=[];for(let i=0;i<=n;i++)for(let j=0;j<=k;j++){const q=i*(k+1)+j;uv[q*2]=j/k;uv[q*2+1]=i/n*40;if(i<n&&j<k)ix.push(q,q+1,q+k+1,q+1,q+k+2,q+k+1);}
 const A=new T.BufferAttribute(pos,3),B=new T.BufferAttribute(nor,3);A.setUsage(T.DynamicDrawUsage);B.setUsage(T.DynamicDrawUsage);g.setAttribute('position',A);g.setAttribute('normal',B);g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setIndex(ix);g.boundingSphere=new T.Sphere(new T.Vector3(),1);
 const mesh=plain(new T.Mesh(g,material));mesh.name=name;mesh.frustumCulled=false;const P=Array.from({length:n+1},()=>new T.Vector3()),d=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),up=new T.Vector3(0,1,0);
 return {mesh,lay(fn){for(let i=0;i<=n;i++)P[i].set(...fn(i/n));for(let i=0;i<=n;i++){d.copy(P[Math.min(n,i+1)]).sub(P[Math.max(0,i-1)]).normalize();a.crossVectors(Math.abs(d.y)>.96?b.set(1,0,0):up,d).normalize();b.crossVectors(d,a);const r=thick(i/n);for(let j=0;j<=k;j++){const w=j/k*Math.PI*2,c=Math.cos(w),s=Math.sin(w),q=(i*(k+1)+j)*3;for(const [m,v]of[[0,'x'],[1,'y'],[2,'z']]){const e=a[v]*c+b[v]*s;nor[q+m]=e;pos[q+m]=P[i][v]+e*r;}}}A.needsUpdate=B.needsUpdate=true;g.boundingSphere.center.copy(P[n>>1]);g.boundingSphere.radius=P[0].distanceTo(P[n])+1;}};
}
/** A board that follows a line: four corners at every station. */
function board(T,rows){
 const p=[],quad=(a,b,c,d)=>p.push(...a,...b,...c,...a,...c,...d);for(let i=0;i<rows.length-1;i++){const a=rows[i],b=rows[i+1];for(let j=0;j<4;j++){const k=(j+1)%4;quad(a[j],b[j],b[k],a[k]);}}const f=rows[0],l=rows.at(-1);quad(f[0],f[1],f[2],f[3]);quad(l[3],l[2],l[1],l[0]);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.computeVertexNormals();return g;
}
export async function buildPunt(G){
 const {X}=await workshop(G),{T,Part,hash}=X,Z=[-2.42,-2.2,-1.95,-1.7,-1.45,-1,0,1,1.45,1.7,1.95,2.2,2.42];
 const root=await inSteps((function*(){
  const b=new Part('Willowmere | the old punt');b.at(0,0,0);const t=.032,flare=.10,out=(z,y)=>wide(z)+flare*(y-keel(z));
  for(let i=0;i<7;i++){const u0=-1+i*2/7+.006,u1=-1+(i+1)*2/7-.006;b.put(board(T,Z.map(z=>{const w=wide(z),y=keel(z);return [[u0*w,y-t,z],[u1*w,y-t,z],[u1*w,y,z],[u0*w,y,z]];})),i%3===1?'dark':'oak',0,0,0,null,'wood');}yield;
  for(const s of[-1,1])for(let j=0;j<3;j++){const rows=Z.map(z=>{const k=keel(z),h=(HULL.deep-k)/3,y0=k+j*h-(j?.012:.03),y1=k+(j+1)*h,o=j*.004;const q=[[out(z,y0)+o,y0],[out(z,y1)+o,y1],[out(z,y1)+o-t,y1],[out(z,y0)+o-t,y0]].map(([x,y])=>[s*x,y,z]);return s>0?q:q.reverse();});b.put(board(T,rows),j===1?'dark':'oak',0,0,0,null,'wood');}
  for(const s of[-1,1]){b.put(board(T,Z.map(z=>{const w=out(z,HULL.deep),q=[[w+.034,.452],[w+.034,.498],[w-.05,.498],[w-.05,.452]].map(([x,y])=>[s*x,y,z]);return s>0?q:q.reverse();})),'beam',0,0,0,null,'wood');b.box(wide(2.42)*2+.06,HULL.deep-keel(2.42)+.05,.05,'beam',0,(HULL.deep+keel(2.42))/2+.005,s*2.42,null,.008);b.box(1.30,.05,.46,'oak',0,.465,s*2.16,null,.008);}yield;
  for(const z of[-1.5,-.75,0,.75,1.5]){b.box(wide(z)*2-.05,.045,.06,'beam',0,keel(z)+.022,z,null,.006);for(const s of[-1,1])b.box(.045,HULL.deep-.03,.06,'beam',s*(wide(z)-.02),HULL.deep/2,z,[0,0,-s*.10],.006);}for(const z of[-.95,.85])b.box(wide(z)*2+.03,.035,.25,'honey',0,.36,z,null,.006);yield;
  /* sixty-four patches: wood of every kind, tin, and somebody's blue door */
  const KIND=['cut','honey','dark','red_','blue','cream','iron','green','honey','cut','oak'];let n=0;
  for(let i=0;n<34;i++){const z=-2.1+4.2*hash(i,31),u=(hash(i,32)-.5)*1.72,w=wide(z),l=.17+.25*hash(i,33),h=.11+.13*hash(i,34);if(Math.abs(u*w)+l/2>w-.01)continue;const e=keel(z+.05)-keel(z-.05);b.box(l,.012,h,KIND[i%KIND.length],u*w,keel(z)-t-.008-.0035*(n%4),z,[-Math.atan2(e,.1)*1,(hash(i,35)-.5)*.5,0],.003);n++;}yield;
  for(const s of[-1,1])for(let i=0;i<9;i++){const z=-1.95+3.0*(i+.6*hash(i,s+41))/9,y=.15+.20*hash(i,s+44),l=.16+.22*hash(i,s+47);b.box(.012,.10+.10*hash(i,s+50),l,KIND[(i*3+(s>0?2:5))%KIND.length],s*(out(z,y)+.014),y,z,[(hash(i,s+53)-.5)*.3,0,-s*.10],.003);}
  for(let i=0;i<12;i++){const z=-1.8+3.6*(i+.5*hash(i,61))/12,u=(hash(i,62)-.5)*1.3;b.box(.16+.2*hash(i,63),.012,.11+.12*hash(i,64),KIND[(i*5+1)%KIND.length],u*wide(z),keel(z)+.008,z,[0,(hash(i,65)-.5)*.5,0],.003);}yield;
  for(const s of[-1,1])X.words(b,'THE CORK',.74,.155,s*(out(1.62,.30)+.022),.315,1.62,s*Math.PI/2,'#2b1c10',700);
  b.put(new T.TorusGeometry(.045,.011,7,18),'iron',HULL.ring[0],HULL.ring[1],HULL.ring[2]-.01,[0,Math.PI/2,0],null);b.cyl(.016,.016,.07,'iron',0,.45,2.47,null,8);
  return yield* b.finish();})());
 root.name='The Cork, a punt';return root;
}
/** Four posts for a roof. `y` is the height they are measured from. */
export async function buildPosts(G,[x,z,h]){
 const {X}=await workshop(G),{T,Part,K,H}=X,c=Math.cos(h),s=Math.sin(h),at=(u,v)=>[x+u*c+v*s,z-u*s+v*c],F=FRAME,y=Math.max(...[-1,1].flatMap(a=>[-1,1].map(e=>H(...at(a*F.x,e*F.z)))))+.01,root=new T.Group();root.name='Willowmere | four posts';
 const frame=await inSteps((function*(){
  const b=new Part('Willowmere | posts and beams');b.at(x,y,z,h);for(const a of[-1,1]){for(const e of[-1,1]){b.box(.135,F.top+.62,.135,'honey',a*F.x,(F.top-.62)/2,e*F.z,null,.012);b.beam([a*F.x,F.top-.55,e*F.z],[a*F.x,F.top+.02,e*(F.z-.52)],.07,.07,'honey');b.solid(.2,F.top,.2,a*F.x,0,e*F.z);}b.box(.13,.13,F.z*2+.62,'honey',a*F.x,F.top+.065,0,null,.012);}
  b.box(F.x*2+.46,.14,.14,'honey',0,F.top+.20,0,null,.012);for(const e of[-1,1])b.box(F.x*2+.40,.10,.11,'honey',0,F.top+.18,e*F.z,null,.01);yield;
  /* the wheel the rope runs over */
  for(const a of[-1,1])b.box(.02,.26,.10,'iron',a*.05,F.top+.06,0,null,.003);b.put(new T.TorusGeometry(.075,.022,8,22),'dark',0,F.top+.0,0,[0,Math.PI/2,0],null);b.cyl(.06,.06,.03,'iron',0,F.top,0,[0,0,Math.PI/2],16);return yield* b.finish();})());
 const pegs=[[1,1],[-1,1],[-1,-1],[1,-1]].map(([a,e],i)=>{const m=plain(new T.Mesh(new T.CylinderGeometry(.021,.026,.42,9),K.mats.oak)),q=at(a*(F.x-.14),e*(F.z-.13));m.position.set(q[0],y+F.peg,q[1]);m.rotation.set(0,h,Math.PI/2+(i===2?.16:0),'YXZ');m.visible=false;m.name='Peg';root.add(m);return m;});
 const home=await inSteps((function*(){
  /* a bench to sit out of the rain, and the thirteenth lamp */
  const b=new Part('Willowmere | a bench in the dry');b.at(x,y,z,h);for(let i=0;i<3;i++)b.box(.125,.04,2.26,'oak',-.56+i*.135,F.bench-.02,0,null,.008);for(const e of[-.92,.92]){b.box(.40,.05,.07,'dark',-.42,F.bench-.065,e,null,.006);for(const q of[-.56,-.28])b.box(.065,F.bench+.15,.065,'dark',q,(F.bench-.09)/2-.12,e,null,.006);b.box(.05,.52,.065,'dark',-.655,F.bench+.17,e,[0,0,.14],.006);}for(let i=0;i<2;i++)b.box(.03,.135,2.26,'oak',-.655-.021*i,F.bench+.20+i*.165,0,[0,0,.14],.008);
  b.solid(.5,.9,2.2,-.45,0,0);yield;X.lantern(b,F.x+.34,1.56,F.z,1,[.27,0]);return yield* b.finish();})());home.visible=false;root.add(frame,home);
 return {root,frame,home,pegs,y,at,lampAt:[...at(F.x+.34,F.z),1.72]};
}
