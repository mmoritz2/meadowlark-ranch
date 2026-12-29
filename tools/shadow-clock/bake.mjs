/* Carves the stones of the Shadow Clock: two tall stones with an eye, the flat slab that sleeps in the grass, and the
   old clock table at home. Every shape is a distance field (our own numbers, nothing downloaded), turned into a mesh by
   surface nets, with the hollows darkened once and for all.
     node tools/shadow-clock/bake.mjs [OUTFILE]                                                                       */
import {writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {EYE,EYE_R,TILT,HOLLOWS} from '../../assets/shadow-clock/rules.mjs';
const OUT=process.argv[2]||fileURLToPath(new URL('../../assets/models/shadow-clock/stones.bin',import.meta.url));
const {hypot,abs,max,min,sin,cos,floor,PI,atan2,sqrt}=Math,clamp=(x,a,b)=>x<a?a:x>b?b:x,mix=(a,b,k)=>a+(b-a)*k,soft=(a,b,x)=>{const k=clamp((x-a)/(b-a),0,1);return k*k*(3-2*k);};
/* ---- noise ---- */
const H=(i,j,k,s)=>{let n=Math.imul(i,374761393)+Math.imul(j,668265263)+Math.imul(k,2147483647)+Math.imul(s,1274126177)|0;n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296;};
function noise(x,y,z,s=0){const i=floor(x),j=floor(y),k=floor(z),u=x-i,v=y-j,w=z-k,a=u*u*(3-2*u),b=v*v*(3-2*v),c=w*w*(3-2*w);
 return mix(mix(mix(H(i,j,k,s),H(i+1,j,k,s),a),mix(H(i,j+1,k,s),H(i+1,j+1,k,s),a),b),mix(mix(H(i,j,k+1,s),H(i+1,j,k+1,s),a),mix(H(i,j+1,k+1,s),H(i+1,j+1,k+1,s),a),b),c)*2-1;}
const fbm=(x,y,z,s,o=4)=>{let v=0,a=.5,f=1;for(let i=0;i<o;i++){v+=a*noise(x*f+i*7.3,y*f-i*3.1,z*f+i*5.7,s+i);a*=.5;f*=2.03;}return v;};
const smin=(a,b,k)=>{const h=clamp(.5+.5*(b-a)/k,0,1);return mix(b,a,h)-k*h*(1-h);},smax=(a,b,k)=>-smin(-a,-b,k);
const box=(x,y,z,a,b,c,r)=>{const p=abs(x)-a+r,q=abs(y)-b+r,t=abs(z)-c+r;return hypot(max(p,0),max(q,0),max(t,0))+min(max(p,q,t),0)-r;};
const groove=(d,w,deep)=>-deep*(1-soft(0,w,abs(d)));   // how far a carved line pushes the surface in (used with minus)
/* ---- the tall stone ---- the eye looks along +z, towards the evening sun ---- */
function tall({seed,w,d,top,cuts,lean}){
 const ST=sin(TILT),CT=cos(TILT);
 return (x,y,z)=>{
  const X=x-lean*(y-1),k=clamp(y/top,-.2,1.1),hw=w*(1.02-.16*k*k+.05*sin(k*5+seed)),hd=d*(1.16-.34*k);
  let v=box(X,y-(top-.7)/2,z,hw,(top+.7)/2,hd,.10);
  for(const [nx,ny,nz,q]of cuts)v=smax(v,nx*X+ny*(y-top)+nz*z-q,.05);
  const face=soft(.5,1.05,hypot(x,y-EYE));                                   // round the eye the stone was dressed smooth
  v+=(.075*fbm(x*.95,y*.75,z*.95,seed)+.032*fbm(x*2.8,y*2.1,z*2.8,seed+9))*mix(.22,1,face);
  const crack=abs(fbm(x*1.3,y*.55,z*1.3,seed+21,3));v+=.045*(1-soft(0,.030,crack))*face;
  v+=.012*sin(y*13+4*noise(x*1.1,y*.9,z*1.1,seed+3))*mix(.1,1,face)*(.5+.5*noise(x*.7,y*.8,z*.7,seed+5));
  v+=.012*fbm(x*8,y*8,z*8,seed+31,2);
  // the eye, bored on a slant
  const ex=x,ey=(y-EYE)*CT-z*ST,r=hypot(ex,ey);v=smax(v,EYE_R+.012*noise(x*6,y*6,z*6,seed+2)-r,.045);
  // (the rings and rays round the eye are cut by the surface, assets/shadow-clock/stones.js) five small cups under them
  for(let i=0;i<5;i++){const cy=EYE-1.24-i*.27,q=hypot(x-.02*sin(i*2.4),y-cy);if(q<.15)v+=.050*(1-soft(.03,.13,q));}
  return v;};}
/* ---- the slab ---- */
function slab(x,y,z){const r=hypot(x,z),a=atan2(x,z),edge=1.24+.05*sin(a*3+1)+.035*sin(a*5+.4)+.05*noise(cos(a)*2.1,sin(a)*2.1,3,5);
 let v=smax(r-edge,abs(y+.07)-.15,.05);const calm=soft(.98,1.16,r);v+=(.030*fbm(x*2.2,y*2.2,z*2.2,61)+.012*fbm(x*8,y*8,z*8,63,2))*mix(.10,1,calm);
 v-=groove(r-1.10,.036,.030);const c=x*.82+z*.57-.34+.07*noise(x*2.3,0,z*2.3,66);v+=.026*(1-soft(0,.016,abs(c)))*soft(-.4,.2,x*-.57+z*.82+.3);return v;}
/* ---- the clock table ---- top of the disc at y=.86, the pin in the middle ---- */
function table(x,y,z){const r=hypot(x,z),a=atan2(x,z);
 const n=11,row=floor((y+.02)/.235),u=((a/(2*PI)*n+(row&1)*.5)%1+1)%1,jx=min(u,1-u)*2*PI/n*1.18,jy=abs((((y+.02)/.235)%1+1)%1-.5)*.235,joint=min(jx,.1175-jy);
 let drum=smax(r-1.18-.02*noise(row*3.1,floor(a*n/6.283+(row&1)*.5+40),1,71),abs(y-.23)-.43,.03)+.030*(1-soft(0,.032,joint))+.030*fbm(x*2.4,y*2.4,z*2.4,72)+.012*fbm(x*8,y*8,z*8,73,2);
 const chip=max(0,noise(cos(a)*3.2,y*2,sin(a)*3.2,75)-.45)*.16,edge=1.50+.012*sin(a*7);let disc=smax(r-edge+chip,abs(y-.75)-.11,.035);disc+=(.020*fbm(x*2.1,y*2.1,z*2.1,76)+.010*fbm(x*8,y*8,z*8,77,2))*mix(.35,1,soft(1.38,1.5,r));
 if(y>.7){disc-=groove(r-1.42,.026,.024)+groove(r-.86,.024,.022);const m=48,s=((a/(2*PI)*m)%1+1)%1,off=(s-.5)*2*PI/m*r;if(r>1.36&&r<1.42)disc-=groove(off,.018,.016);
  for(const [hx,hz,R,deep]of HOLLOWS){const q=hypot(x-hx,z-hz);disc=smax(disc,-smax(q-R,.86-deep-y,.012),.018);if(q>R&&q<R+.08)disc-=groove(q-R-.045,.018,.014);}}
 let v=smin(drum,disc,.03);
 const yy=y-.8,pw=mix(.115,.062,clamp(yy/1.3,0,1)),pin=smax(box(x,yy-.55,z,pw,.75,pw*.8,.02),yy+abs(x)*.7+abs(z)*.5-1.30,.02)+.010*fbm(x*5,y*4,z*5,81)-0;
 const eye=smax(pin,.032-hypot(x,yy-1.08),.012);const foot=smax(hypot(x,z)-.24,abs(y-.88)-.07,.03)+.008*fbm(x*6,y*6,z*6,83);
 return smin(v,smin(eye,foot,.03),.02);}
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
 const deep=name==='slab'?-.12:-.40,keep=[],map=new Int32Array(m.P.length/3).fill(-1);let n=0;for(let i=0;i<m.I.length;i+=3){const q=m.I.slice(i,i+3);if(q.every(v=>m.P[v*3+1]<deep))continue;for(const v of q){if(map[v]<0)map[v]=n++;keep.push(map[v]);}}
 const pick=(a,w)=>{const o=new Float32Array(n*w);map.forEach((to,from)=>{if(to>=0)for(let j=0;j<w;j++)o[to*w+j]=a[from*w+j];});return o;};m.P=pick(m.P,3);m.Q=pick(m.Q,3);m.O=pick(m.O,1);m.I=keep;
 parts.push({name,lo,hi,...m});console.log(name,m.P.length/3,'points',m.I.length/3,'triangles',Date.now()-t+' ms');}
const N3=(x,y,z,q)=>{const l=hypot(x,y,z);return[x/l,y/l,z/l,q];};
add('tall-a',FAR['tall-a']=tall({seed:11,w:.92,d:.31,top:5.62,lean:.018,cuts:[N3(.62,.78,.05,.50),N3(-.80,.60,-.1,.80),N3(.95,.0,.62,.98),N3(-.9,.05,-.7,.98),N3(.1,.75,.9,.36)]}),[-1.35,-.45,-.75],[1.35,5.95,.75],.045);
add('tall-b',FAR['tall-b']=tall({seed:47,w:1.02,d:.33,top:5.40,lean:-.022,cuts:[N3(-.45,.89,.0,.36),N3(.92,.40,.1,.94),N3(-.95,.0,.55,1.02),N3(.8,.0,-.75,.94),N3(.0,.8,-.8,.40)]}),[-1.45,-.45,-.78],[1.45,5.85,.78],.045);
add('slab',slab,[-1.42,-.30,-1.42],[1.42,.16,1.42],.036);
add('table',table,[-1.62,-.28,-1.62],[1.62,2.20,1.62],.036);
// the same things from far away
add('tall-a-far',FAR['tall-a'],[-1.5,-.5,-.9],[1.5,6.0,.9],.15);add('tall-b-far',FAR['tall-b'],[-1.5,-.5,-.9],[1.5,6.0,.9],.15);add('table-far',table,[-1.7,-.3,-1.7],[1.7,2.3,1.7],.11);
const head=[],blobs=[];let at=0;const put=(arr)=>{const b=Buffer.from(arr.buffer,arr.byteOffset,arr.byteLength),pad=(4-b.length%4)%4,from=at;blobs.push(b,Buffer.alloc(pad));at+=b.length+pad;return from;};
for(const p of parts){const n=p.P.length/3,pos=new Uint16Array(n*3),nor=new Int8Array(n*4),lo=[0,1,2].map(j=>{let m=1e9;for(let i=0;i<n;i++)m=min(m,p.P[i*3+j]);return m;}),hi=[0,1,2].map(j=>{let m=-1e9;for(let i=0;i<n;i++)m=max(m,p.P[i*3+j]);return m;});
 for(let i=0;i<n;i++){for(let j=0;j<3;j++){pos[i*3+j]=Math.round((p.P[i*3+j]-lo[j])/(hi[j]-lo[j])*65535);nor[i*4+j]=Math.round(p.Q[i*3+j]*127);}nor[i*4+3]=Math.round(p.O[i]*127);}
 // the indices as steps from the one before: packs much smaller on the way
 const wide=n>65535,ix=wide?new Uint32Array(p.I):new Uint16Array(p.I);head.push({name:p.name,n,t:p.I.length/3,lo:lo.map(v=>+v.toFixed(4)),hi:hi.map(v=>+v.toFixed(4)),pos:put(pos),nor:put(nor),ix:put(ix),wide});}
const text=Buffer.from(JSON.stringify({made:'tools/shadow-clock/bake.mjs',parts:head})),pad=(4-(text.length+4)%4)%4,size=Buffer.alloc(4);size.writeUInt32LE(text.length+pad);
writeFileSync(OUT,Buffer.concat([size,text,Buffer.alloc(pad,32),...blobs]));console.log(OUT,(at/1024).toFixed(0)+' kB');
