/* Grows the islands above the clouds: for each a meadow on top (a net of its own that ends exactly at the rim and turns over it), the
   rock that hangs beneath, near and from afar, the ground table hooves and grass stand on, and a coarse block of distances that
   keeps riders and camera out of the rock. Our own numbers, nothing downloaded.
     node tools/sky-isles/bake.mjs [OUTDIR] [only this one]                                                                     */
import {writeFileSync,mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {ISLES,SHAPES,POND,BROOK,BROOK_HALF,brookLevel} from '../../assets/sky-isles/plan.mjs';
const OUT=process.argv[2]||fileURLToPath(new URL('../../assets/models/sky-isles/',import.meta.url)),ONLY=process.argv[3];mkdirSync(OUT,{recursive:true});
const {hypot,abs,max,min,sin,cos,floor,PI,sqrt,pow,round,atan2,ceil,exp}=Math,clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,mix=(a,b,k)=>a+(b-a)*k,soft=(a,b,x)=>{const k=clamp((x-a)/(b-a));return k*k*(3-2*k);};
const t0=Date.now(),say=s=>console.log(((Date.now()-t0)/1000).toFixed(1)+' s',s);
/* ---- noise ---- */
const H=(i,j,k,s)=>{let n=Math.imul(i,374761393)+Math.imul(j,668265263)+Math.imul(k,2147483647)+Math.imul(s,1274126177)|0;n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296;};
function noise(x,y,z,s=0){const i=floor(x),j=floor(y),k=floor(z),u=x-i,v=y-j,w=z-k,a=u*u*(3-2*u),b=v*v*(3-2*v),c=w*w*(3-2*w);
 return mix(mix(mix(H(i,j,k,s),H(i+1,j,k,s),a),mix(H(i,j+1,k,s),H(i+1,j+1,k,s),a),b),mix(mix(H(i,j,k+1,s),H(i+1,j,k+1,s),a),mix(H(i,j+1,k+1,s),H(i+1,j+1,k+1,s),a),b),c)*2-1;}
const fbm=(x,y,z,s,o=3)=>{let v=0,a=.5,f=1;for(let i=0;i<o;i++){v+=a*noise(x*f+i*7.3,y*f-i*3.1,z*f+i*5.7,s+i);a*=.5;f*=2.03;}return v;};
const smin=(a,b,k)=>{const h=clamp(.5+.5*(b-a)/k);return mix(b,a,h)-k*h*(1-h);},smax=(a,b,k)=>-smin(-a,-b,k);
/** stone breaks along planes: the two nearest seeds of a jittered net; small where a crack runs */
function crack(x,y,z,s){const i=floor(x),j=floor(y),k=floor(z);let a=9,b=9,id=0;for(let c=-1;c<2;c++)for(let q=-1;q<2;q++)for(let p=-1;p<2;p++){const u=i+p,v=j+q,w=k+c,d=hypot(u+.15+.7*H(u,v,w,s)-x,v+.15+.7*H(u,v,w,s+1)-y,w+.15+.7*H(u,v,w,s+2)-z);if(d<a){b=a;a=d;id=H(u,v,w,s+3);}else if(d<b)b=d;}return [b-a,id];}
/* ---- one island ---------------------------------------------------------------------------------------------------------- */
const along=(P,x,z)=>{let best=1e9,t=0,run=0;for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],u=b[0]-a[0],v=b[1]-a[1],l=hypot(u,v),q=clamp(((x-a[0])*u+(z-a[1])*v)/(l*l)),d=hypot(x-a[0]-u*q,z-a[1]-v*q);if(d<best){best=d;t=run+l*q;}run+=l;}return [best,t,run];};
export function shape(I){
 const S=[...I.id].reduce((a,c)=>a*31+c.charCodeAt(0)|0,7)&1023,r=I.r,W=[1,2,3,5].map((k,i)=>[k,(.10-.018*i)*(.7+.6*H(k,1,1,S)),H(k,2,1,S)*2*PI]);
 const wet=I.id==='meadow';
 /** metres from the rim, more than nothing inside */
 function edge(x,z){const a=atan2(z,x);let R=r*.93;for(const [k,m,p]of W)R+=r*m*cos(k*a+p);let d=R-hypot(x,z)+4.4*fbm(x*.052,1,z*.052,S+11)+1.5*noise(x*.21,2,z*.21,S+12)+.55*noise(x*.62,3,z*.62,S+13);
  if(wet){const [q,t,l]=along(BROOK,x,z);d-=2.6*soft(3.4,.8,q)*soft(l-34,l-14,t);}return d;}
 /** where the water of the brook stands, by the way it has run */
 const brook=brookLevel;
 function top(x,z,e=edge(x,z)){
  let h=0;
  if(I.id==='meadow'){ // a wide bowl, a round hill in the north for the old tree, a low back to the east
   h=2.0+6.4*exp(-(((x+30)/24)**2+((z-26)/21)**2))+3.2*exp(-(((x-44)/20)**2+((z+30)/19)**2))+1.1*fbm(x*.026,5,z*.026,S+21,2)*2+.35*fbm(x*.10,6,z*.10,S+22,2)*2;
   const q=sqrt(((x-POND.x)/POND.rx)**2+((z-POND.z)/POND.rz)**2),[d,t]=along(BROOK,x,z);
   h=mix(h,POND.level+.42+.5*max(0,q-1),soft(2.0,1.12,q));h=min(h,mix(POND.level-POND.deep*(1-.75*q*q),99,soft(.98,1.16,q)));
   const b=brook(t),near=soft(9,2.4,d);h=mix(h,max(min(h,b+.55+.16*d),b+.30),near);h=min(h,mix(b-.42+.10*noise(x*.9,1,z*.9,S+5),b+.36,soft(BROOK_HALF*.55,BROOK_HALF*1.35,d))+max(0,d-BROOK_HALF*1.35)*3);
  }else if(I.id==='towers'){ // a rocky head
   h=1.2+7.6*exp(-(((x+4)/19)**2+((z+6)/17)**2))+2.6*exp(-(((x-24)/9)**2+((z-20)/10)**2))+1.5*fbm(x*.045,5,z*.045,S+21,2)*2+.35*fbm(x*.13,6,z*.13,S+22,2)*2;
   h=mix(h,8.1,soft(8.6,6.4,hypot(x+4,z+6)));h=mix(h,3.6,soft(7.0,5.0,hypot(x-24,z-20)));
  }else if(I.islet){ // a hump, a little to one side
   h=.8+3.4*exp(-(((x-r*.12)/(r*.44))**2+((z+r*.1)/(r*.36))**2))+1.2*fbm(x*.07,5,z*.07,S+21,2)*2+.4*fbm(x*.2,6,z*.2,S+22,2)*2;
  }else{ // a half round of slopes that look into the setting sun (west is -x)
   const c=hypot(x+16,z);h=.9+6.0*soft(12,44,c)*soft(-40,8,x)+.9*fbm(x*.036,5,z*.036,S+21,2)*2+.30*fbm(x*.12,6,z*.12,S+22,2)*2;h=mix(h,.95,soft(13,8.5,c));
  }
  const lip=soft(5.5,-.4,e);return I.base+h-1.25*lip*lip;}
 /* the roots of the island: where it hangs lower */
 const ROOTS=[];for(let i=0;i<9;i++){const a=i*2.39996+H(i,1,4,S)*1.1,q=i?r*(.16+.40*sqrt(i/9)):r*.05;ROOTS.push([cos(a)*q,sin(a)*q,I.deep*(i?.14+.34*H(i,2,4,S):.46),r*(i?.13+.14*H(i,3,4,S):.42)]);}
 const BEDS=[];{let y=-30,i=0;while(y<100){const t=.9+3.2*H(i,3,7,S+5)**1.7;BEDS.push({y,t,out:H(i,1,2,S+9)-.5});y+=t;i++;}}
 const bed=y=>{let lo=0,hi=BEDS.length-1;while(lo<hi){const m=lo+hi+1>>1;if(BEDS[m].y<=y)lo=m;else hi=m-1;}const b=BEDS[lo];return {i:lo,out:b.out,edge:min(y-b.y,b.y+b.t-y)};};
 function under(x,z,e){const k=clamp(e/(r*.80));let d=I.deep*.50*pow(k,.72);for(const [a,b,l,w]of ROOTS){const q=max(0,1-hypot(x-a+3*noise(x*.07,1,z*.07,S+31),z-b+3*noise(x*.07,2,z*.07,S+32))/w);d+=l*pow(q,1.25);}return 7*soft(0,2.5,e)+d*(1+.30*fbm(x*.06,4,z*.06,S+33));}
 function column(x,z){const e=edge(x,z),t=top(x,z,e),q=1.2,u=under(x,z,e),gx=(under(x+q,z,edge(x+q,z))-u)/q,gz=(under(x,z+q,edge(x,z+q))-u)/q;return {x,z,e,t,u,k:1/sqrt(1+min(9,gx*gx+gz*gz))};}
 function rock(c,y,fine=true){const {x,z,e,t}=c,dn=t-y;
  const tilt=y+.05*x-.035*z+1.1*noise(x*.05,y*.05,z*.05,S+41),b=bed(tilt),cell=floor((x+z*.6+2*noise(x*.1,y*.1,z*.1,S+42))/(3.5+4*H(b.i,1,1,S+43)));
  const push=(b.out*2.1+(H(cell,b.i,2,S+44)-.5)*1.7)*soft(-1,5,dn);
  // the wall: a little drawn in right under the turf, then out, then away inward
  let side=-(e-1.0-1.5*soft(2.6,.4,dn)*soft(-.4,.7,dn)-.10*max(0,dn-5)+push);
  let low=(t-c.u-y-push*.9)*c.k;                                    // more than nothing under the belly
  let v=smax(smax(side*.86,low,1.6),y-t+.42,.35);
  v+=1.9*fbm(x*.075,y*.10,z*.075,S+45,2)*soft(0,6,dn)+.85*fbm(x*.23,y*.30,z*.23,S+46,2)*soft(-.2,3,dn);
  if(fine){const [q,id]=crack(x*.24+.35*noise(x*.3,y*.3,z*.3,S+47),y*.20,z*.24,S+48);v+=(.34*soft(.16,.0,q)+(id-.5)*.75)*soft(.6,2.6,dn)*soft(3,.5,abs(v));v+=.16*soft(.16,0,b.edge)*soft(.8,2,dn);v+=.30*fbm(x*.62,y*.8,z*.62,S+49)*soft(-.2,1.2,dn)+.09*fbm(x*2,y*2.4,z*2,S+50,2);}
  return v;}
 return {edge,top,column,rock,brook,S};}
/* ---- nets ---------------------------------------------------------------------------------------------------------------- */
const E=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
function grid(F,LO,HI,h,fine){const [A,B,C]=LO.map((v,i)=>ceil((HI[i]-v)/h)+1),V=new Float32Array(A*B*C);for(let k=0;k<C;k++)for(let i=0;i<A;i++){const c=F.column(LO[0]+i*h,LO[2]+k*h);for(let j=0;j<B;j++)V[(k*B+j)*A+i]=c.e<-7?min(9,-c.e):F.rock(c,LO[1]+j*h,fine);}
 const at=(x,y,z)=>{const u=clamp((x-LO[0])/h,0,A-1.001),v=clamp((y-LO[1])/h,0,B-1.001),w=clamp((z-LO[2])/h,0,C-1.001),i=u|0,j=v|0,k=w|0,a=u-i,b=v-j,c=w-k,o=(k*B+j)*A+i,K=A*B;return mix(mix(mix(V[o],V[o+1],a),mix(V[o+A],V[o+A+1],a),b),mix(mix(V[o+K],V[o+K+1],a),mix(V[o+K+A],V[o+K+A+1],a),b),c);};return {A,B,C,V,h,at,LO};}
function nets({A,B,C,V,h,LO}){const at=(i,j,k)=>(k*B+j)*A+i,id=new Int32Array(A*B*C).fill(-1),P=[],I=[];
 for(let k=0;k<C-1;k++)for(let j=0;j<B-1;j++)for(let i=0;i<A-1;i++){const c=[];let m=0;for(let q=0;q<8;q++){const v=V[at(i+(q&1),j+(q>>1&1),k+(q>>2))];c.push(v);if(v<0)m|=1<<q;}if(!m||m===255)continue;let x=0,y=0,z=0,n=0;for(const [p,q]of E)if((c[p]<0)!==(c[q]<0)){const t=c[p]/(c[p]-c[q]);x+=mix(p&1,q&1,t);y+=mix(p>>1&1,q>>1&1,t);z+=mix(p>>2,q>>2,t);n++;}id[at(i,j,k)]=P.length/3;P.push(LO[0]+(i+x/n)*h,LO[1]+(j+y/n)*h,LO[2]+(k+z/n)*h);}
 const quad=(a,b,c,d,flip)=>{if(min(a,b,c,d)<0)return;const D=(p,q)=>hypot(P[p*3]-P[q*3],P[p*3+1]-P[q*3+1],P[p*3+2]-P[q*3+2]),t=D(a,c)<D(b,d)?[a,b,c,a,c,d]:[a,b,d,b,c,d];if(flip)for(let i=0;i<6;i+=3)[t[i],t[i+1]]=[t[i+1],t[i]];I.push(...t);};
 for(let k=1;k<C-1;k++)for(let j=1;j<B-1;j++)for(let i=1;i<A-1;i++){const s=V[at(i,j,k)]<0;
  if(s!==V[at(i+1,j,k)]<0)quad(id[at(i,j-1,k-1)],id[at(i,j,k-1)],id[at(i,j,k)],id[at(i,j-1,k)],!s);
  if(s!==V[at(i,j+1,k)]<0)quad(id[at(i-1,j,k-1)],id[at(i-1,j,k)],id[at(i,j,k)],id[at(i,j,k-1)],!s);
  if(s!==V[at(i,j,k+1)]<0)quad(id[at(i-1,j-1,k)],id[at(i,j-1,k)],id[at(i,j,k)],id[at(i-1,j,k)],!s);}
 return {P,I};}
/** crumbs that hang loose in the air, and the lid under the turf that nobody ever sees, are left out */
function keep(m,hidden,least){const {P,I}=m,n=P.length/3,up=new Int32Array(n).map((_,i)=>i),root=a=>{while(up[a]!==a)a=up[a]=up[up[a]];return a;};for(let i=0;i<I.length;i+=3){up[root(I[i])]=root(I[i+1]);up[root(I[i+1])]=root(I[i+2]);}const size=new Map();for(let i=0;i<n;i++)size.set(root(i),(size.get(root(i))||0)+1);
 const gone=new Uint8Array(n);for(let i=0;i<n;i++)gone[i]=hidden(P[i*3],P[i*3+1],P[i*3+2])?1:0;const to=new Int32Array(n).fill(-1),Q=[],J=[];for(let i=0;i<I.length;i+=3){const t=[I[i],I[i+1],I[i+2]];if(size.get(root(t[0]))<least||t.every(v=>gone[v]))continue;for(const v of t){if(to[v]<0){to[v]=Q.length/3;Q.push(P[v*3],P[v*3+1],P[v*3+2]);}J.push(to[v]);}}return {P:Q,I:J};}
const DIRS=[];for(let i=0;i<34;i++){const y=1-(i+.5)/34*2,r=sqrt(max(0,1-y*y)),a=i*2.39996;DIRS.push([cos(a)*r,y,sin(a)*r]);}
/** close: every point on to the fine field, which way it looks, how hollow it lies, how much of the sky and of the bright clouds it sees, wet, damp */
function finish(F,m,G,fine,wetAt){const {P}=m,n=P.length/3,N=new Float32Array(n*3),S=new Uint8Array(n*4),h=G.h,far=h*14;
 for(let i=0;i<n;i++){const o=i*3;let [x,y,z]=[P[o],P[o+1],P[o+2]];const e=fine?.22:h*.6,c=F.column(x,z),g=[F.rock(F.column(x+e,z),y,fine)-F.rock(F.column(x-e,z),y,fine),F.rock(c,y+e,fine)-F.rock(c,y-e,fine),F.rock(F.column(x,z+e),y,fine)-F.rock(F.column(x,z-e),y,fine)],l=hypot(...g)||1,f=F.rock(c,y,fine),mv=clamp(-f/max(.4,l/(2*e)),-h*.45,h*.45);for(let q=0;q<3;q++){N[o+q]=g[q]/l;P[o+q]+=g[q]/l*mv;}[x,y,z]=[P[o],P[o+1],P[o+2]];const nx=N[o],ny=N[o+1],nz=N[o+2];
  let a=0;for(const [t,w]of[[.8,.34],[1.8,.30],[3.6,.22],[7,.14]])a+=w*clamp(G.at(x+nx*t,y+ny*t,z+nz*t)/t*1.15);let sky=0,all=0;for(const d of DIRS){const w=max(0,d[0]*nx+d[1]*ny+d[2]*nz);if(w<.02)continue;const lit=.62+.38*d[1];all+=w*lit;let t=h,open=1;while(t<far){const v=G.at(x+nx*h*.4+d[0]*t,y+ny*h*.4+d[1]*t,z+nz*h*.4+d[2]*t);if(v<.05){open=0;break;}open=min(open,.25+v*3/t);t+=max(h*.8,v*.8);}sky+=w*lit*open;}
  const w=wetAt(x,y,z,ny,c);S[i*4]=round(clamp(.08+a)*255);S[i*4+1]=round(clamp(all?sky/all:0)*255);S[i*4+2]=round(clamp(w[0])*255);S[i*4+3]=round(clamp(w[1])*255);}
 return {...m,N,S};}
/* ---- the meadow: squares cut off exactly at the rim, and a strip of turf that turns over it ---- */
function turf(F,I,step){const r=ceil((I.r*1.35+4)/step),W=2*r+1,e=new Float32Array(W*W),P=[],X=[],own=new Map(),X0=-r*step;for(let k=0;k<W;k++)for(let i=0;i<W;i++)e[k*W+i]=F.edge(X0+i*step,X0+k*step)-.02;
 const point=(key,x,z)=>{let v=own.get(key);if(v===undefined){own.set(key,v=P.length/2);P.push(x,z);}return v;},corner=(i,k)=>point('c'+i+','+k,X0+i*step,X0+k*step);
 const cut=(i,k,j,l)=>{const a=e[k*W+i],b=e[l*W+j];let t=clamp(a/(a-b),.06,.94);const key=(i+k*W<j+l*W)?'e'+i+','+k+','+j+','+l:'e'+j+','+l+','+i+','+k;return point(key,X0+(i+(j-i)*t)*step,X0+(k+(l-k)*t)*step);};
 const used=new Map(),tri=(a,b,c)=>{X.push(a,b,c);for(const [p,q]of[[a,b],[b,c],[c,a]]){const back=q+','+p;if(used.has(back))used.delete(back);else used.set(p+','+q,[p,q]);}};
 for(let k=0;k<W-1;k++)for(let i=0;i<W-1;i++)for(const T of[[[i,k],[i,k+1],[i+1,k]],[[i+1,k],[i,k+1],[i+1,k+1]]]){const s=T.map(([a,b])=>e[b*W+a]>0),n=s.filter(Boolean).length;if(!n)continue;if(n===3){tri(...T.map(t=>corner(...t)));continue;}
  const o=n===1?s.indexOf(true):s.indexOf(false),a=T[o],b=T[(o+1)%3],c=T[(o+2)%3],ab=cut(...a,...b),ac=cut(...a,...c);if(n===1)tri(corner(...a),ab,ac);else{const B=corner(...b),C=corner(...c);tri(ab,B,C);tri(ab,C,ac);}}
 // the rim: loops of loose edges
 const next=new Map([...used.values()].map(([a,b])=>[a,b])),loops=[];while(next.size){const s=next.keys().next().value,L=[];let v=s;while(next.has(v)){L.push(v);const q=next.get(v);next.delete(v);v=q;}loops.push(L);}loops.sort((a,b)=>b.length-a.length);
 const n=P.length/2,pos=[],kind=[];for(let i=0;i<n;i++){const x=P[i*2],z=P[i*2+1],d=F.edge(x,z);pos.push(x,F.top(x,z,d),z);kind.push(0);}
 for(const L of loops)if(L.length>12){const m=L.length,ring=[];for(let q=1;q<4;q++){const row=[];for(let i=0;i<m;i++){const a=L[(i+m-1)%m],b=L[(i+1)%m],v=L[i];let nx=-(P[b*2+1]-P[a*2+1]),nz=P[b*2]-P[a*2];const l=hypot(nx,nz)||1;nx/=-l;nz/=-l;const x=P[v*2],z=P[v*2+1],hang=.75+.55*noise(x*.35,1,z*.35,F.S+71)+.35*noise(x*1.3,2,z*1.3,F.S+72),out=[0,.30,.34,-.10][q],dn=[0,.26,.78,1.45][q]*hang;row.push(pos.length/3);pos.push(x+nx*out,F.top(x,z)-dn,z+nz*out);kind.push(q/3);}ring.push(row);}
   let up=L;for(const row of ring){for(let i=0;i<m;i++){const a=up[i],b=up[(i+1)%m],c=row[i],d=row[(i+1)%m];X.push(b,a,c,b,c,d);}up=row;}}
 // which way is up
 const N=new Float32Array(pos.length);for(let i=0;i<X.length;i+=3){const [a,b,c]=[X[i]*3,X[i+1]*3,X[i+2]*3],ux=pos[b]-pos[a],uy=pos[b+1]-pos[a+1],uz=pos[b+2]-pos[a+2],vx=pos[c]-pos[a],vy=pos[c+1]-pos[a+1],vz=pos[c+2]-pos[a+2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;for(const q of[a,b,c]){N[q]+=nx;N[q+1]+=ny;N[q+2]+=nz;}}
 for(let i=0;i<N.length;i+=3){const l=hypot(N[i],N[i+1],N[i+2])||1;N[i]/=l;N[i+1]/=l;N[i+2]/=l;}
 return {P:pos,I:X,N,kind,loops:loops.filter(l=>l.length>12).map(L=>L.length)};}
/* ---- write ---- */
class File{constructor(){this.head={parts:[]};this.blobs=[];this.bytes=0;}put(a){const b=Buffer.from(a.buffer,a.byteOffset,a.byteLength),pad=(4-b.length%4)%4,o=this.bytes;this.blobs.push(b);if(pad)this.blobs.push(Buffer.alloc(pad));this.bytes+=b.length+pad;return o;}
 mesh(name,m,lo,span){const n=m.P.length/3,pos=new Uint16Array(n*3);for(let i=0;i<n*3;i++)pos[i]=clamp(round((m.P[i]-lo[i%3])/span*65535),0,65535);const q=new Int8Array(n*4);for(let i=0;i<n;i++)for(let j=0;j<3;j++)q[i*4+j]=round(m.N[i*3+j]*127);const wide=n>65535;this.head.parts.push({name,n,t:m.I.length/3,wide,pos:this.put(pos),nor:this.put(q),say:this.put(m.S),ix:this.put(wide?new Uint32Array(m.I):new Uint16Array(m.I))});}
 write(file){const text=Buffer.from(JSON.stringify(this.head)),pad=Buffer.alloc((4-(text.length+4)%4)%4,32),len=Buffer.alloc(4);len.writeUInt32LE(text.length+pad.length);writeFileSync(file,Buffer.concat([len,text,pad,...this.blobs]));say(file.split('/').pop()+' '+((this.bytes+text.length)/1e6).toFixed(2)+' MB');}}
const main=process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1];
if(main)for(const I of [...ISLES,...SHAPES]){if(ONLY&&I.id!==ONLY)continue;const F=shape(I),w=I.r*1.36+3;let low=1e9,high=-1e9;for(let z=-w;z<w;z+=4)for(let x=-w;x<w;x+=4){const c=F.column(x,z);if(c.e<0)continue;low=min(low,c.t-c.u);high=max(high,c.t);}say(I.id+' from '+low.toFixed(1)+' to '+high.toFixed(1));
 const LO=[-w,low-5,-w],HI=[w,high+2,w],hid=(x,y,z)=>{const e=F.edge(x,z);return e>2.4&&y>F.top(x,z,e)-1.6;};
 const wetAt=(x,y,z,ny,c)=>{if(I.id!=='meadow')return [0,.55*soft(9,0,c.t-y)*soft(-.4,.4,ny)];const [d,t,l]=along(BROOK,x,z),n=BROOK.at(-1),m=BROOK.at(-2),q=soft(5.5,1.6,d)*soft(l-34,l-22,t)*soft(26,3,c.t-y);return [q-.2*noise(x*.7,y*.7,z*.7,91),max(.62*soft(10,0,c.t-y)*soft(-.4,.4,ny),q)];};
 const near=grid(F,LO,HI,I.r>70?1.0:I.islet?.95:.8,true);say('grid '+[near.A,near.B,near.C].join('x'));const M=finish(F,keep(nets(near),hid,160),near,true,wetAt);say('near '+M.P.length/3+' points '+M.I.length/3+' triangles');
 const wide=grid(F,LO,HI,I.islet?3.4:2.7,false),D=finish(F,keep(nets(wide),hid,60),wide,false,wetAt);say('far '+D.I.length/3);
 const T=turf(F,I,1.6);say('turf '+T.P.length/3+' points '+T.I.length/3+' triangles, rims '+T.loops.join(' '));
 T.S=new Uint8Array(T.P.length/3*4);for(let i=0;i<T.P.length/3;i++){const x=T.P[i*3],z=T.P[i*3+2],e=F.edge(x,z);T.S[i*4]=round(T.kind[i]*255);T.S[i*4+1]=round(clamp(e/20)*255);const [d]=I.id==='meadow'?along(BROOK,x,z):[99];T.S[i*4+2]=round(clamp(d/12)*255);T.S[i*4+3]=0;}
 const file=new File(),lo=LO.map(v=>v-3),span=max(...HI.map((v,i)=>v-lo[i]))+3;file.head.id=I.id;file.head.lo=lo;file.head.span=span;file.mesh('near',M,lo,span);file.mesh('far',D,lo,span);file.mesh('turf',T,lo,span);
 // the ground table: every metre and a quarter; and how far the rim is
 {const step=1.25,n=ceil(2*w/step)+1,h=new Uint16Array(n*n),e=new Int8Array(n*n);for(let k=0;k<n;k++)for(let i=0;i<n;i++){const x=-w+i*step,z=-w+k*step,d=F.edge(x,z);h[k*n+i]=round((F.top(x,z,max(d,-1))-I.base+20)/60*65535);e[k*n+i]=clamp(round(d*4),-127,127);}file.head.ground={x:-w,z:-w,step,n,lift:I.base-20,span:60,h:file.put(h),e:file.put(e)};}
 // the block of distances for bodies and the camera, a quarter of a metre a step
 {const s=2.4,[A,B,C]=LO.map((v,i)=>ceil((HI[i]-v)/s)+1),v=new Int8Array(A*B*C);for(let k=0;k<C;k++)for(let j=0;j<B;j++)for(let i=0;i<A;i++)v[(k*B+j)*A+i]=clamp(round(near.at(LO[0]+i*s,LO[1]+j*s,LO[2]+k*s)*8),-127,127);file.head.block={lo:LO,step:s,n:[A,B,C],at:file.put(v)};}
 file.write(OUT+'/'+I.id+'.bin');}
