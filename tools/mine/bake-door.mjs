/* The outside of the old mine: the knoll of rock with its way in, and the round stone that shuts it. The shapes are distance fields
   (our own numbers, nothing downloaded), turned into meshes by surface nets; the file is read by assets/shadow-clock/stones.js.
   One looks at it along +z: the way in lies at z=0, the hill behind it.
     node tools/mine/bake-door.mjs [OUTFILE]                                                                                       */
import {writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const OUT=process.argv[2]||fileURLToPath(new URL('../../assets/models/mine/door.bin',import.meta.url));
const {hypot,abs,max,min,sin,cos,floor,PI,atan2,sqrt,pow}=Math,clamp=(x,a,b)=>x<a?a:x>b?b:x,mix=(a,b,k)=>a+(b-a)*k,soft=(a,b,x)=>{const k=clamp((x-a)/(b-a),0,1);return k*k*(3-2*k);};
/* ---- noise ---- */
const H=(i,j,k,s)=>{let n=Math.imul(i,374761393)+Math.imul(j,668265263)+Math.imul(k,2147483647)+Math.imul(s,1274126177)|0;n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296;};
function noise(x,y,z,s=0){const i=floor(x),j=floor(y),k=floor(z),u=x-i,v=y-j,w=z-k,a=u*u*(3-2*u),b=v*v*(3-2*v),c=w*w*(3-2*w);
 return mix(mix(mix(H(i,j,k,s),H(i+1,j,k,s),a),mix(H(i,j+1,k,s),H(i+1,j+1,k,s),a),b),mix(mix(H(i,j,k+1,s),H(i+1,j,k+1,s),a),mix(H(i,j+1,k+1,s),H(i+1,j+1,k+1,s),a),b),c)*2-1;}
const fbm=(x,y,z,s,o=4)=>{let v=0,a=.5,f=1;for(let i=0;i<o;i++){v+=a*noise(x*f+i*7.3,y*f-i*3.1,z*f+i*5.7,s+i);a*=.5;f*=2.03;}return v;};
const smin=(a,b,k)=>{const h=clamp(.5+.5*(b-a)/k,0,1);return mix(b,a,h)-k*h*(1-h);},smax=(a,b,k)=>-smin(-a,-b,k);
const box=(x,y,z,a,b,c,r)=>{const p=abs(x)-a+r,q=abs(y)-b+r,t=abs(z)-c+r;return hypot(max(p,0),max(q,0),max(t,0))+min(max(p,q,t),0)-r;};
const groove=(d,w,deep)=>-deep*(1-soft(0,w,abs(d)));
/* ---- the knoll ---- */
function knoll(x,y,z){
 const X=x-.6,Z=z-6.4,Y=max(0,y+.4),n=fbm(x*.23,y*.30,z*.23,5),top=8.0+1.4*n;
 const foot=1+.20*soft(3.4,-1.2,y)+.10*noise(x*.13,2,z*.13,9),lean=.9*(y/8);let v=-(1-pow(pow(abs(X-lean)/(9.0*foot+1.3*noise(z*.2,y*.2,3,7)),2.2)+pow(Y/top,1.75)+pow(abs(Z)/(6.9*foot),2.2),1/2.0))*5.0;
 const hump=-(1-sqrt(((x-5.4)/5.6)**2+((y-1.2)/8.9)**2+((z-8.6)/5.0)**2))*4.6;v=smin(v,hump,1.4);
 // beds of stone, one on the other, each a little farther out or in
 const bed=y*1.02+.5*noise(x*.16,0,z*.16,13)+x*.045,row=floor(bed),t=bed-row,out=(H(row,3,1,17)-.5)*.40-(H(row,3,1,17)>.62?.10:0);v+=-out*soft(0,.16,t)*soft(1,.84,t)+.16*(1-soft(0,.13,min(t,1-t)))*(.4+.6*noise(x*.5,row,z*.5,19)**2);
 const q=(x*.72+z*.2)*.42+row*.37+.35*noise(x*.3,row*1.7,z*.3,21),jt=q-floor(q);v+=.14*(1-soft(0,.055,min(jt,1-jt)))*soft(.2,.5,H(floor(q),row,2,23));
 v+=.34*n+.13*fbm(x*.9,y*1.0,z*.9,29)+.035*fbm(x*3.2,y*3.6,z*3.2,31);
 // the face was dressed by hand where the round stone rolls
 const calm=soft(7.4,6.0,x)*soft(-3.4,-2.5,x)*soft(5.2,4.3,y);v=smax(v,-(z-.02-.06*fbm(x*1.6,y*1.6,2,37))-mix(2.6,0,calm),.35);
 // the way in
 const arch=box(x,y-1.2,z-1,1.72,2.55,3.4,.5);v=smax(v,-arch-.05*fbm(x*1.4,y*1.4,z*1.4,41),.16);
 // a kerb in front, in which the stone runs
 const kerb=box(x-2.0,y+.12,z+1.02,4.6,.30,.18,.08)+.03*fbm(x*2,y*2,z*2,43);v=min(v,kerb);
 return v;}
/* ---- the round stone: five hollows round a sixth ---- */
function round(x,y,z){const r=hypot(x,y),a=atan2(x,y),edge=2.02+.022*sin(a*5+1)+.03*noise(cos(a)*2.4,sin(a)*2.4,3,51),calm=soft(1.95,1.72,r);
 let v=smax(r-edge,abs(z)-.25-.03*(1-soft(1.2,1.9,r)),.06)+(.030*fbm(x*1.5,y*1.5,z*1.5,53)+.011*fbm(x*6,y*6,z*6,55,2))*mix(1,.45,calm);
 if(z<0){v-=groove(r-1.62,.050,.034)+groove(r-.62,.042,.030);for(let i=0;i<5;i++){const b=i/5*2*PI,h=hypot(x-sin(b)*1.13,y-cos(b)*1.13);v=smax(v,-max(h-.27,z+.19),.025);v-=groove(h-.35,.028,.018);}v=smax(v,-max(r-.22,z+.10),.025);}
 return v;}
/* ---- a mesh out of a field ---- */
function nets(f,lo,hi,h){
 const N=lo.map((v,i)=>Math.ceil((hi[i]-v)/h)+1),[A,B,C]=N,at=(i,j,k)=>(k*B+j)*A+i,V=new Float32Array(A*B*C);
 for(let k=0;k<C;k++)for(let j=0;j<B;j++)for(let i=0;i<A;i++)V[at(i,j,k)]=f(lo[0]+i*h,lo[1]+j*h,lo[2]+k*h);
 const id=new Int32Array(A*B*C).fill(-1),P=[],I=[];
 const E=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
 for(let k=0;k<C-1;k++)for(let j=0;j<B-1;j++)for(let i=0;i<A-1;i++){
  const c=[];let m=0;for(let q=0;q<8;q++){const v=V[at(i+(q&1),j+(q>>1&1),k+(q>>2))];c.push(v);if(v<0)m|=1<<q;}if(!m||m===255)continue;
  let x=0,y=0,z=0,n=0;for(const [p,q]of E)if((c[p]<0)!==(c[q]<0)){const t=c[p]/(c[p]-c[q]);x+=mix(p&1,q&1,t);y+=mix(p>>1&1,q>>1&1,t);z+=mix(p>>2,q>>2,t);n++;}
  id[at(i,j,k)]=P.length/3;P.push(lo[0]+(i+x/n)*h,lo[1]+(j+y/n)*h,lo[2]+(k+z/n)*h);}
 const quad=(a,b,c,d,flip)=>{if(min(a,b,c,d)<0)return;const D=(p,q)=>hypot(P[p*3]-P[q*3],P[p*3+1]-P[q*3+1],P[p*3+2]-P[q*3+2]);const t=D(a,c)<D(b,d)?[a,b,c,a,c,d]:[a,b,d,b,c,d];if(flip)for(let i=0;i<6;i+=3)[t[i],t[i+1]]=[t[i+1],t[i]];I.push(...t);};
 for(let k=1;k<C-1;k++)for(let j=1;j<B-1;j++)for(let i=1;i<A-1;i++){const s=V[at(i,j,k)]<0;
  if(s!==V[at(i+1,j,k)]<0)quad(id[at(i,j-1,k-1)],id[at(i,j,k-1)],id[at(i,j,k)],id[at(i,j-1,k)],!s);
  if(s!==V[at(i,j+1,k)]<0)quad(id[at(i-1,j,k-1)],id[at(i-1,j,k)],id[at(i,j,k)],id[at(i,j,k-1)],!s);
  if(s!==V[at(i,j,k+1)]<0)quad(id[at(i-1,j-1,k)],id[at(i,j-1,k)],id[at(i,j,k)],id[at(i-1,j,k)],!s);}
 return {P,I};}
function finish(f,m,h){
 const {P,I}=m,n=P.length/3,Q=new Float32Array(n*3),O=new Float32Array(n),e=.006;
 const grad=(x,y,z,e)=>{const g=[f(x+e,y,z)-f(x-e,y,z),f(x,y+e,z)-f(x,y-e,z),f(x,y,z+e)-f(x,y,z-e)],l=hypot(...g)||1;return[g[0]/l,g[1]/l,g[2]/l,l/(2*e)];};
 for(let i=0;i<n;i++){let p=[P[i*3],P[i*3+1],P[i*3+2]];for(let s=0;s<2;s++){const g=grad(...p,.01),d=clamp(f(...p)/max(.4,g[3]),-h*.45,h*.45);p=p.map((v,j)=>v-g[j]*d);}
  P[i*3]=p[0];P[i*3+1]=p[1];P[i*3+2]=p[2];const g=grad(...p,e);Q.set(g.slice(0,3),i*3);
  let o=0,w=1,all=0;for(const t of[.02,.05,.1,.19,.34]){const v=f(p[0]+g[0]*t,p[1]+g[1]*t,p[2]+g[2]*t);o+=w*clamp(v/t,0,1);all+=w;w*=.8;}O[i]=clamp(o/all*1.08,0,1);}
 return {P,Q,O,I};}
/* ---- write: small whole numbers, one after the other ---- */
const parts=[],FAR={};
function add(name,f,lo,hi,h){const t=Date.now(),m=finish(f,nets(f,lo,hi,h),h);
 // what lies under the ground nobody sees
 const deep=-1.6,keep=[],map=new Int32Array(m.P.length/3).fill(-1);let n=0;for(let i=0;i<m.I.length;i+=3){const q=m.I.slice(i,i+3);if(q.every(v=>m.P[v*3+1]<deep))continue;for(const v of q){if(map[v]<0)map[v]=n++;keep.push(map[v]);}}
 const pick=(a,w)=>{const o=new Float32Array(n*w);map.forEach((to,from)=>{if(to>=0)for(let j=0;j<w;j++)o[to*w+j]=a[from*w+j];});return o;};m.P=pick(m.P,3);m.Q=pick(m.Q,3);m.O=pick(m.O,1);m.I=keep;
 parts.push({name,lo,hi,...m});console.log(name,m.P.length/3,'points',m.I.length/3,'triangles',Date.now()-t+' ms');}
const N3=(x,y,z,q)=>{const l=hypot(x,y,z);return[x/l,y/l,z/l,q];};
add('knoll',FAR.knoll=knoll,[-11.5,-2.2,-3.6],[13,10.5,15],.20);
add('knoll-far',FAR.knoll,[-11.6,-2.3,-3.7],[13.1,10.6,15.1],.62);
add('door',round,[-2.3,-2.3,-.6],[2.3,2.3,.6],.048);
add('door-far',round,[-2.4,-2.4,-.7],[2.4,2.4,.7],.16);
const head=[],blobs=[];let at=0;const put=(arr)=>{const b=Buffer.from(arr.buffer,arr.byteOffset,arr.byteLength),pad=(4-b.length%4)%4,from=at;blobs.push(b,Buffer.alloc(pad));at+=b.length+pad;return from;};
for(const p of parts){const n=p.P.length/3,pos=new Uint16Array(n*3),nor=new Int8Array(n*4),lo=[0,1,2].map(j=>{let m=1e9;for(let i=0;i<n;i++)m=min(m,p.P[i*3+j]);return m;}),hi=[0,1,2].map(j=>{let m=-1e9;for(let i=0;i<n;i++)m=max(m,p.P[i*3+j]);return m;});
 for(let i=0;i<n;i++){for(let j=0;j<3;j++){pos[i*3+j]=Math.round((p.P[i*3+j]-lo[j])/(hi[j]-lo[j])*65535);nor[i*4+j]=Math.round(p.Q[i*3+j]*127);}nor[i*4+3]=Math.round(p.O[i]*127);}
 // the indices as steps from the one before: packs much smaller on the way
 const wide=n>65535,ix=wide?new Uint32Array(p.I):new Uint16Array(p.I);head.push({name:p.name,n,t:p.I.length/3,lo:lo.map(v=>+v.toFixed(4)),hi:hi.map(v=>+v.toFixed(4)),pos:put(pos),nor:put(nor),ix:put(ix),wide});}
const text=Buffer.from(JSON.stringify({made:'tools/mine/bake-door.mjs',parts:head})),pad=(4-(text.length+4)%4)%4,size=Buffer.alloc(4);size.writeUInt32LE(text.length+pad);
writeFileSync(OUT,Buffer.concat([size,text,Buffer.alloc(pad,32),...blobs]));console.log(OUT,(at/1024).toFixed(0)+' kB');
