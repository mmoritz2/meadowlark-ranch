/* Grows the rock of the old mine round assets/mine/plan.mjs: walls, roof and floor out of a distance field (our own numbers,
   nothing downloaded), cut into squares, with all standing light worked out once and for all, how the light of each of the five
   singing stones falls, and what a rider and a camera must know: the floor, how far the next wall is, and the room in the air.
     node tools/mine/bake.mjs [OUTFILE] [metres between points, .5]                                                            */
import {writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {WAYS,ROOMS,LAKE,SHAFT,PILLARS,SINGERS,LIGHTS,onWay,inRoom,floorAt} from '../../assets/mine/plan.mjs';
const OUT=process.argv[2]||fileURLToPath(new URL('../../assets/models/mine/rock.bin',import.meta.url)),STEP=+(process.argv[3]||.5);
const {hypot,abs,max,min,sin,cos,floor,PI,sqrt,pow,round}=Math,clamp=(x,a,b)=>x<a?a:x>b?b:x,mix=(a,b,k)=>a+(b-a)*k,soft=(a,b,x)=>{const k=clamp((x-a)/(b-a),0,1);return k*k*(3-2*k);};
const H=(i,j,k,s)=>{let n=Math.imul(i,374761393)+Math.imul(j,668265263)+Math.imul(k,2147483647)+Math.imul(s,1274126177)|0;n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296;};
function noise(x,y,z,s=0){const i=floor(x),j=floor(y),k=floor(z),u=x-i,v=y-j,w=z-k,a=u*u*(3-2*u),b=v*v*(3-2*v),c=w*w*(3-2*w);
 return mix(mix(mix(H(i,j,k,s),H(i+1,j,k,s),a),mix(H(i,j+1,k,s),H(i+1,j+1,k,s),a),b),mix(mix(H(i,j,k+1,s),H(i+1,j,k+1,s),a),mix(H(i,j+1,k+1,s),H(i+1,j+1,k+1,s),a),b),c)*2-1;}
const fbm=(x,y,z,s,o=3)=>{let v=0,a=.5,f=1;for(let i=0;i<o;i++){v+=a*noise(x*f+i*7.3,y*f-i*3.1,z*f+i*5.7,s+i);a*=.5;f*=2.03;}return v;};
const smax=(a,b,k)=>{const h=clamp(.5+.5*(a-b)/k,0,1);return mix(b,a,h)+k*h*(1-h);},smin=(a,b,k)=>-smax(-a,-b,k);
/* ---- the field: how much air there is round a point (below zero: rock) ---- everything that depends only on (x,z) is worked out once a column ---- */
function column(x,z){
 const w={};for(const k in WAYS)w[k]=onWay(WAYS[k],x,z);const r={};for(const k in ROOMS)r[k]=inRoom(ROOMS[k],x,z);
 const start=z<-6.2?(-6.2-z)*1.6:0,fy=floorAt(x,z)+.07*fbm(x*.9,3,z*.9,41)+.025*fbm(x*3.1,3,z*3.1,43,2),post=PILLARS.map(([a,b,q])=>[hypot(x-a,z-b)+.35*fbm(x*.5,2,z*.5,47),q]),sh=hypot(x-SHAFT.x,z-SHAFT.z),mine=soft(1.25,.8,w.adit.d/w.adit.r)*soft(44,30,z);
 return {w,r,fy,post,sh,start,mine,x,z};}
function air(c,y,fine){
 const {x,z,w,r,fy}=c;let v=-60;
 for(const k in w){const q=w[k],s=min(q.r,q.h),p=k==='adit'?mix(4.6,2.6,soft(30,44,z)):2.5,u=abs(q.d/q.r),t=max(0,(y-q.y)/q.h);v=smax(v,s*(1-pow(pow(u,p)+pow(t,p),1/p)),.7);}
 for(const k in r){const R=ROOMS[k],t=max(0,(y-R.y)/R.h);v=smax(v,min(R.rx,R.rz,R.h)*(1-pow(pow(r[k],2.5)+pow(t,2.2),1/2.35)),1.1);}
 const rough=mix(1,.34,c.mine);                                                              // men cut the first way, water the others
 v+=rough*(.95*fbm(x*.17,y*.21,z*.17,11)+.50*fbm(x*.52,y*.58,z*.52,15)+.16*sin(y*3.1+2.6*noise(x*.22,y*.2,z*.22,19))*(.5+.5*noise(x*.3,y*.4,z*.3,23)));
 v=smax(v,min(SHAFT.r-c.sh+.35*fbm(x*.6,y*.35,z*.6,29),SHAFT.top-y,y-6),.6);
 for(const [d,q]of c.post){const t=clamp((y-fy)/13,0,1);v=smin(v,d-q-1.5*pow(abs(t*2-1),3)-.22*fbm(x*.9,y*.5,z*.9,31),.8);}
 v-=c.start;const low=y-fy;v=smin(v,low,.55);                                                // where wall and floor meet lies rubble, not a corner
 if(fine)v+=.10*fbm(x*1.7,y*1.9,z*1.7,53)*soft(.25,1.0,low)+.035*fbm(x*4.6,y*5,z*4.6,57,2);
 return v;}
/* ---- the grid ---- */
const LO=[-23,-8,-8.5],HI=[83,23,170],h=STEP,[A,B,C]=LO.map((v,i)=>Math.ceil((HI[i]-v)/h)+1),at=(i,j,k)=>(k*B+j)*A+i,V=new Float32Array(A*B*C),t0=Date.now(),say=s=>console.log(((Date.now()-t0)/1000).toFixed(1)+' s',s);
for(let k=0;k<C;k++)for(let i=0;i<A;i++){const x=LO[0]+i*h,z=LO[2]+k*h,c=column(x,z);for(let j=0;j<B;j++){const y=LO[1]+j*h;V[at(i,j,k)]=y<c.fy-1.5||i===0||k===0||j===0||i===A-1||j===B-1||k===C-1?-2:air(c,y);}}
say('grid '+[A,B,C].join('x'));
/** the field between the points of the grid */
function field(x,y,z){const u=clamp((x-LO[0])/h,0,A-1.001),v=clamp((y-LO[1])/h,0,B-1.001),w=clamp((z-LO[2])/h,0,C-1.001),i=u|0,j=v|0,k=w|0,a=u-i,b=v-j,c=w-k,o=at(i,j,k),K=A*B;
 return mix(mix(mix(V[o],V[o+1],a),mix(V[o+A],V[o+A+1],a),b),mix(mix(V[o+K],V[o+K+1],a),mix(V[o+K+A],V[o+K+A+1],a),b),c);}
/* only the air that can be reached from the door is the mine: bubbles in the rock are closed */
{const inside=new Uint8Array(V.length),q=[at(round(-LO[0]/h),round((1.5-LO[1])/h),round((2-LO[2])/h))];inside[q[0]]=1;while(q.length){const o=q.pop();for(const d of[1,-1,A,-A,A*B,-A*B]){const n=o+d;if(n>=0&&n<V.length&&!inside[n]&&V[n]>0){inside[n]=1;q.push(n);}}}let shut=0;for(let o=0;o<V.length;o++)if(V[o]>0&&!inside[o]){V[o]=-.2;shut++;}say('closed bubbles '+shut);}
/* ---- the skin of the rock (surface nets), looking into the air ---- */
const id=new Int32Array(V.length).fill(-1),P=[],I=[],E=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
for(let k=0;k<C-1;k++)for(let j=0;j<B-1;j++)for(let i=0;i<A-1;i++){const c=[];let m=0;for(let q=0;q<8;q++){const v=V[at(i+(q&1),j+(q>>1&1),k+(q>>2))];c.push(v);if(v<0)m|=1<<q;}if(!m||m===255)continue;
 let x=0,y=0,z=0,n=0;for(const [p,q]of E)if((c[p]<0)!==(c[q]<0)){const t=c[p]/(c[p]-c[q]);x+=mix(p&1,q&1,t);y+=mix(p>>1&1,q>>1&1,t);z+=mix(p>>2,q>>2,t);n++;}
 id[at(i,j,k)]=P.length/3;P.push(LO[0]+(i+x/n)*h,LO[1]+(j+y/n)*h,LO[2]+(k+z/n)*h);}
const quad=(a,b,c,d,flip)=>{if(min(a,b,c,d)<0)return;const D=(p,q)=>hypot(P[p*3]-P[q*3],P[p*3+1]-P[q*3+1],P[p*3+2]-P[q*3+2]),t=D(a,c)<D(b,d)?[a,b,c,a,c,d]:[a,b,d,b,c,d];if(flip)for(let i=0;i<6;i+=3)[t[i],t[i+1]]=[t[i+1],t[i]];I.push(...t);};
for(let k=1;k<C-1;k++)for(let j=1;j<B-1;j++)for(let i=1;i<A-1;i++){const o=at(i,j,k),v=V[o]<0;
 if(v!==V[o+1]<0)quad(id[at(i,j-1,k-1)],id[at(i,j,k-1)],id[at(i,j,k)],id[at(i,j-1,k)],!v);
 if(v!==V[o+A]<0)quad(id[at(i-1,j,k-1)],id[at(i-1,j,k)],id[at(i,j,k)],id[at(i,j,k-1)],!v);
 if(v!==V[o+A*B]<0)quad(id[at(i-1,j-1,k)],id[at(i,j-1,k)],id[at(i,j,k)],id[at(i-1,j,k)],!v);}
const n=P.length/3;say('points '+n+', triangles '+I.length/3);
/* ---- every point once more, close: on to the fine field, and which way it looks ---- */
const N=new Float32Array(n*3);let wide=0;
for(let i=0;i<n;i++){const o=i*3;let [x,y,z]=[P[o],P[o+1],P[o+2]];const e=.16,col=[[0,0],[e,0],[-e,0],[0,e],[0,-e]].map(([a,b])=>column(x+a,z+b)),f=air(col[0],y,true),g=[air(col[1],y,true)-air(col[2],y,true),air(col[0],y+e,true)-air(col[0],y-e,true),air(col[3],y,true)-air(col[4],y,true)],l=hypot(...g)||1;
 const move=clamp(-f/max(.35,l/(2*e)),-h*.45,h*.45);wide=max(wide,abs(move));for(let q=0;q<3;q++){N[o+q]=g[q]/l;P[o+q]+=g[q]/l*move;}}
say('fine');
/* ---- light ---- */
const seen=(x,y,z,X,Y,Z)=>{const dx=X-x,dy=Y-y,dz=Z-z,l=hypot(dx,dy,dz);let t=.35,open=1;while(t<l-.3){const f=field(x+dx*t/l,y+dy*t/l,z+dz*t/l);if(f<.02)return 0;open=min(open,f*5/t+.15);t+=max(.22,f*.8);}return min(1,open);};
const lamps=LIGHTS.slice(1).map(([x,y,z,r,g,b,s])=>({x,y:floorAt(x,z)+y,z,c:[r,g,b],s})),sings=SINGERS.map(s=>({x:s.x,y:floorAt(s.x,s.z)+1.9,z:s.z,c:s.color,s:34})),sky=Array.from({length:7},(_,i)=>({x:SHAFT.x+(i?1.2*cos(i*1.047):0),y:15.5,z:SHAFT.z+(i?1.2*sin(i*1.047):0)}));
function lit(L,x,y,z,nx,ny,nz){const dx=L.x-x,dy=L.y-y,dz=L.z-z,d2=dx*dx+dy*dy+dz*dz,d=sqrt(d2);if(d>34)return 0;const c=(dx*nx+dy*ny+dz*nz)/d,w=max(0,(c+.25)/1.25);if(w<=0)return 0;return L.s*w/(d2+1.3)*soft(34,20,d)*seen(x+nx*.18,y+ny*.18,z+nz*.18,L.x,L.y,L.z);}
const AO=new Float32Array(n),RGB=new Float32Array(n*3),W5=new Float32Array(n*5),DAY=new Float32Array(n),door={x:LIGHTS[0][0],y:LIGHTS[0][1],z:LIGHTS[0][2],s:LIGHTS[0][6]};
for(let i=0;i<n;i++){const o=i*3,x=P[o],y=P[o+1],z=P[o+2],nx=N[o],ny=N[o+1],nz=N[o+2];let a=0;for(const [t,w]of[[.4,.30],[.9,.28],[1.8,.24],[3.4,.18]])a+=w*clamp(field(x+nx*t,y+ny*t,z+nz*t)/t,0,1);AO[i]=clamp(.12+.95*a,0,1);
 for(const L of lamps){const v=lit(L,x,y,z,nx,ny,nz);if(v)for(let q=0;q<3;q++)RGB[o+q]+=v*L.c[q];}
 sings.forEach((L,k)=>{W5[i*5+k]=lit(L,x,y,z,nx,ny,nz);});DAY[i]=lit(door,x,y,z,nx,ny,nz);
 // the day from the roof: a column of light on the island, and what the island throws back
 let v=0;for(const s of sky){const dx=s.x-x,dy=s.y-y,dz=s.z-z,d=hypot(dx,dy,dz),up=dy/d;if(up<.72)continue;const c=(dx*nx+dy*ny+dz*nz)/d;if(c>0)v+=c*soft(.90,.985,up)*seen(x+nx*.2,y+ny*.2,z+nz*.2,s.x,s.y,s.z)/7;}
 if(y>9&&hypot(x-SHAFT.x,z-SHAFT.z)<SHAFT.r+1.4)v+=.55*soft(9,18,y);const bx=SHAFT.x-x,by=-4.6-y,bz=SHAFT.z-z,bd=hypot(bx,by,bz),back=max(0,((bx*nx+by*ny+bz*nz)/bd+.2)/1.2)*9/(bd*bd+8)*(bd<30?seen(x+nx*.2,y+ny*.2,z+nz*.2,SHAFT.x,-4.4,SHAFT.z):0);
 DAY[i]+=v*2.1+back*.55;
 // nowhere is it black: a little light has gone round every corner; the roof of the cave has its own faint stars
 const cave=soft(1.5,.7,inRoom(ROOMS.cave,x,z)),hall=soft(1.5,.8,inRoom(ROOMS.hall,x,z));for(let q=0;q<3;q++)RGB[o+q]+=[.052,.062,.074][q]*(1+.7*cave+.9*hall)+(ny<-.2?cave*[.010,.040,.052][q]:0);}
say('light');
/* one step of light from wall to wall: every point takes a little from the points round about */
{const near=new Map(),key=(x,y,z)=>(floor(x/3)+60)*1e6+(floor(y/3)+60)*1e3+floor(z/3)+60;for(let i=0;i<n;i++){const k=key(P[i*3],P[i*3+1],P[i*3+2]);let c=near.get(k);if(!c)near.set(k,c=[0,0,0,0,0,0,0,0,0,0]);for(let q=0;q<3;q++)c[q]+=RGB[i*3+q];for(let q=0;q<5;q++)c[3+q]+=W5[i*5+q];c[8]+=DAY[i];c[9]++;}
 const add=new Float32Array(n*9);for(let i=0;i<n;i++){const s=new Float64Array(9);let w=0;for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(let c=-1;c<=1;c++){const m=near.get(key(P[i*3]+N[i*3]*3+a*3,P[i*3+1]+N[i*3+1]*3+b*3,P[i*3+2]+N[i*3+2]*3+c*3));if(m){for(let q=0;q<9;q++)s[q]+=m[q];w+=m[9];}}if(w)for(let q=0;q<9;q++)add[i*9+q]=s[q]/w*.34;}
 for(let i=0;i<n;i++){for(let q=0;q<3;q++)RGB[i*3+q]+=add[i*9+q];for(let q=0;q<5;q++)W5[i*5+q]+=add[i*9+3+q];DAY[i]+=add[i*9+8];}}
/* ---- what lies on the ground: how wet it is, how worn by hooves and feet, how much of it is floor ---- */
function ground(x,y,z){const l=hypot((x-LAKE.x)/LAKE.rx,(z-LAKE.z)/LAKE.rz),d=onWay(WAYS.drips,x,z),a=onWay(WAYS.adit,x,z),c=onWay(WAYS.crystals,x,z),fy=floorAt(x,z),low=soft(1.1,.25,y-fy);
 const wet=max(soft(1.28,1.0,l)*soft(1.6,.1,y-LAKE.level),.75*soft(1.5,.7,d.d/d.r)*soft(-.15,.25,fbm(x*.35,y*.2,z*.35,81)));
 const long=w=>w.reduce((s,p,i)=>i?s+hypot(p[0]-w[i-1][0],p[1]-w[i-1][1]):0,0),ends=(q,w)=>soft(-1,9,q.t)*soft(-1,9,long(w)-q.t),path=max(soft(1.7,.5,a.d),.8*soft(1.6,.5,c.d+.5*noise(x*.4,0,z*.4,83))*ends(c,WAYS.crystals),.7*soft(1.5,.4,d.d+.5*noise(x*.4,0,z*.4,85))*ends(d,WAYS.drips))*low*(1-soft(1.2,1.0,l));return [clamp(wet,0,1),clamp(path,0,1),low];}
/* ---- into squares of 22 metres ---- */
const SQ=22,parts=new Map();for(let i=0;i<I.length;i+=3){const a=I[i]*3,k=floor((P[a]-LO[0])/SQ)+','+floor((P[a+2]-LO[2])/SQ);if(!parts.has(k))parts.set(k,[]);parts.get(k).push(I[i],I[i+1],I[i+2]);}
const SCALE=65535/200,head={scale:SCALE,low:[-30,-20,-20],light:5,parts:[]},out=[];let bytes=0;const put=a=>{const b=Buffer.from(a.buffer,a.byteOffset,a.byteLength),pad=(4-b.length%4)%4,o=bytes;out.push(b);if(pad)out.push(Buffer.alloc(pad));bytes+=b.length+pad;return o;};
const root=(v,m)=>round(sqrt(clamp(v/m,0,1))*255);let bright=0;for(const v of RGB)bright=max(bright,v);
for(const [k,t]of parts){const ids=[...new Set(t)],to=new Map(ids.map((v,i)=>[v,i])),m=ids.length;if(m>65535)throw Error('too many points in '+k);const p=new Uint16Array(m*3),nn=new Int8Array(m*4),l=new Uint8Array(m*4),w=new Uint8Array(m*4),mm=new Uint8Array(m*4),ix=new Uint16Array(t.map(v=>to.get(v)));
 ids.forEach((v,i)=>{for(let q=0;q<3;q++){p[i*3+q]=round((P[v*3+q]-head.low[q])*SCALE);nn[i*4+q]=round(N[v*3+q]*127);l[i*4+q]=root(RGB[v*3+q],5);w[i*4+q]=root(W5[v*5+q],5);}nn[i*4+3]=round(AO[v]*127);w[i*4+3]=root(W5[v*5+3],5);l[i*4+3]=root(DAY[v],5);mm[i*4]=root(W5[v*5+4],5);const g=ground(P[v*3],P[v*3+1],P[v*3+2]);mm[i*4+1]=round(g[0]*255);mm[i*4+2]=round(g[1]*255);mm[i*4+3]=round(g[2]*255);});
 head.parts.push({points:m,index:ix.length,p:put(p),n:put(nn),l:put(l),w:put(w),m:put(mm),i:put(ix)});}
let side=null;
/* ---- for riding: floor and distance to the next wall every half metre; for the camera: the air every metre ---- */
{const s=.5,nx=round((HI[0]-LO[0])/s)+1,nz=round((HI[2]-LO[2])/s)+1,f=new Int16Array(nx*nz),d=new Float32Array(nx*nz).fill(9);
 for(let k=0;k<nz;k++)for(let i=0;i<nx;i++){const x=LO[0]+i*s,z=LO[2]+k*s;f[k*nx+i]=round(column(x,z).fy*1000);let v=9;for(const y of[.9,1.6,2.4])v=min(v,field(x,f[k*nx+i]/1000+y,z));d[k*nx+i]=v>0?1:0;}
 // true distances on the ground: how far is it to the next place that is shut
 const R=9,dist=new Uint8Array(nx*nz);for(let k=0;k<nz;k++)for(let i=0;i<nx;i++){const o=k*nx+i,open=d[o];let best=R*2;for(let a=-R;a<=R;a++)for(let b=-R;b<=R;b++){const q=i+a,w=k+b,l=hypot(a,b);if(l>=best||q<0||w<0||q>=nx||w>=nz)continue;if((d[w*nx+q]>0)!==open>0)best=l;}dist[o]=clamp(128+round((open?best-.5:-(best-.5))*s*24),0,255);}
 head.ground={x:LO[0],z:LO[2],step:s,nx,nz,floor:put(f),wall:put(dist)};side=(x,z)=>(dist[round((z-LO[2])/s)*nx+round((x-LO[0])/s)]-128)/24;}
{const s=1,nx=round((HI[0]-LO[0])/s)+1,ny=round((HI[1]-LO[1])/s)+1,nz=round((HI[2]-LO[2])/s)+1,a=new Int8Array(nx*ny*nz);for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)a[(k*ny+j)*nx+i]=clamp(round(field(LO[0]+i*s,LO[1]+j*s,LO[2]+k*s)*20),-127,127);head.air={x:LO[0],y:LO[1],z:LO[2],step:s,nx,ny,nz,at:put(a)};}
/* ---- how light falls on a horse: every two metres, chest high ---- */
{const s=2,nx=round((HI[0]-LO[0])/s)+1,nz=round((HI[2]-LO[2])/s)+1,a=new Uint8Array(nx*nz*12);let most=0;for(let k=0;k<nz;k++)for(let i=0;i<nx;i++){const x=LO[0]+i*s,z=LO[2]+k*s,y=floorAt(x,z)+1.4,o=(k*nx+i)*12;if(field(x,y,z)<.1)continue;
  const c=[.030,.046,.066],dir=[0,0,0],shine=(L,g)=>{const dx=L.x-x,dy=L.y-y,dz=L.z-z,d2=dx*dx+dy*dy+dz*dz,d=sqrt(d2);return d>34?0:L.s/(d2+1.6)*soft(34,20,d)*seen(x,y,z,L.x,L.y,L.z);};
  for(const L of lamps){const v=shine(L);if(!v)continue;const d=hypot(L.x-x,L.y-y,L.z-z);for(let q=0;q<3;q++)c[q]+=v*L.c[q];dir[0]+=v*(L.x-x)/d;dir[1]+=v*(L.y-y)/d;dir[2]+=v*(L.z-z)/d;}
  let v=shine(door);{let u=0;for(const q of sky){const d=hypot(q.x-x,q.y-y,q.z-z);u+=soft(.88,.985,(q.y-y)/d)*seen(x,y,z,q.x,q.y,q.z)/7;}const d=hypot(SHAFT.x-x,-4.4-y,SHAFT.z-z);v+=u*2.4+(d<30?3.2/(d*d+8)*seen(x,y,z,SHAFT.x,-3.9,SHAFT.z):0);}
  const l=hypot(...dir)||1;for(let q=0;q<3;q++){a[o+q]=root(c[q],5);a[o+3+q]=round(clamp(dir[q]/l,-1,1)*127+128);most=max(most,c[q]);}a[o+6]=root(v,5);sings.forEach((L,q)=>{a[o+7+q]=root(shine(L),5);});}
 head.horse={x:LO[0],z:LO[2],step:s,nx,nz,row:12,at:put(a)};say('light for horses, brightest '+most.toFixed(2));}
/* ---- what hangs from the roof and stands under it, with the light that falls on it ---- */
{const hang=[],stand=[];let s=7;const dice=()=>{s=(Math.imul(s,1664525)+1013904223)|0;return(s>>>0)/4294967296;},back=(x,y,z)=>{const d=hypot(SHAFT.x-x,-4.4-y,SHAFT.z-z);return d<34?5/(d*d+8)*seen(x,y,z,SHAFT.x,-3.9,SHAFT.z):0;},shine=(x,y,z)=>{const c=[0,0,0];for(const L of lamps){const dx=L.x-x,dy=L.y-y,dz=L.z-z,d2=dx*dx+dy*dy+dz*dz;if(d2>700)continue;const v=L.s*.62/(d2+1.6)*seen(x,y,z,L.x,L.y,L.z);for(let q=0;q<3;q++)c[q]+=v*L.c[q];}return [...c,back(x,y,z)].map((v,q)=>+(v+(q>2?0:[.09,.105,.125][q]+(y>2?[.02,.075,.095][q]*soft(1.4,.8,inRoom(ROOMS.cave,x,z)):0))).toFixed(3));},sing=(x,y,z)=>sings.map(L=>{const d2=(L.x-x)**2+(L.y-y)**2+(L.z-z)**2;return+(L.s*.62/(d2+1.6)*seen(x,y,z,L.x,L.y,L.z)).toFixed(3);});
 for(let t=0;t<9000&&hang.length<420;t++){const x=mix(-20,80,dice()),z=mix(24,166,dice()),c=column(x,z);if(field(x,c.fy+2,z)<.5||hypot(x-SHAFT.x,z-SHAFT.z)<4.5)continue;let y=c.fy+2;while(y<22&&field(x,y,z)>.02)y+=.12;const tall=y-c.fy;if(tall<4.4)continue;const near=hang.some(q=>hypot(q[0]-x,q[2]-z)<.5);if(near)continue;const len=min((tall-3.6)*.62,.5+2.9*dice()**2.2*(tall>9?1.5:1));if(len<.4)continue;hang.push([+x.toFixed(2),+(y+.06).toFixed(2),+z.toFixed(2),+len.toFixed(2),+(dice()*6.283).toFixed(2),floor(dice()*3),shine(x,y-.6,z),sing(x,y-.6,z)]);
  // under a long one the drops have built another, if nobody rides there
  if(len>1.1&&dice()<.8){const o=side(x,z);if(o<1.0&&!(hypot((x-LAKE.x)/LAKE.rx,(z-LAKE.z)/LAKE.rz)<1.05))stand.push([+x.toFixed(2),+(c.fy-.08).toFixed(2),+z.toFixed(2),+(.35+.55*dice()*len).toFixed(2),+(dice()*6.283).toFixed(2),floor(dice()*2),shine(x,c.fy+.6,z),sing(x,c.fy+.6,z)]);}}
 for(let t=0;t<9000&&stand.length<150;t++){const x=mix(-20,80,dice()),z=mix(34,166,dice()),c=column(x,z),o=side(x,z);if(o<-.1||o>.75||hypot((x-LAKE.x)/LAKE.rx,(z-LAKE.z)/LAKE.rz)<1.05)continue;stand.push([+x.toFixed(2),+(c.fy-.10).toFixed(2),+z.toFixed(2),+(.35+1.1*dice()**2).toFixed(2),+(dice()*6.283).toFixed(2),floor(dice()*2),shine(x,c.fy+.6,z),sing(x,c.fy+.6,z)]);}
 head.hang=hang;head.stand=stand;
 // where the crystals grow: exactly on the rock
 const toWall=(x,y,z)=>{let p=[x,y,z],nn=[0,1,0];for(let i=0;i<80;i++){const e=.12,g=[field(p[0]+e,p[1],p[2])-field(p[0]-e,p[1],p[2]),field(p[0],p[1]+e,p[2])-field(p[0],p[1]-e,p[2]),field(p[0],p[1],p[2]+e)-field(p[0],p[1],p[2]-e)],l=hypot(...g)||1,f=field(...p);nn=g.map(v=>v/l);if(abs(f)<.015)break;p=p.map((v,q)=>v-nn[q]*clamp(f*.6,-.5,.5));}return [...p.map(v=>+v.toFixed(3)),...nn.map(v=>+v.toFixed(3)),abs(field(...p))];};
 head.big=LIGHTS.slice(6).map(([x,h_,z])=>toWall(x,floorAt(x,z)+h_-.25,z).slice(0,6));head.tiny=[];
 for(let t=0;t<4000&&head.tiny.length<92;t++){const x=14+dice()*62,z=48+dice()*76,q=onWay(WAYS.crystals,x,z);if(q.d>q.r*1.05)continue;const c=column(x,z),y=c.fy+.2+dice()*dice()*5;if(field(x,y,z)<.1)continue;const w=toWall(x,y,z);if(w[6]>.03||w[4]>.92||w[1]>c.fy+6.5||hypot(w[0]-28,w[2]-75.6)<9)continue;head.tiny.push(w.slice(0,6));}}
const text=Buffer.from(JSON.stringify(head)),pad=Buffer.alloc((4-(text.length+8)%4)%4,32),top=Buffer.alloc(8);top.write('MINE',0);top.writeUInt32LE(text.length+pad.length,4);
import('node:fs').then(f=>{f.mkdirSync(OUT.replace(/[^/]*$/,''),{recursive:true});writeFileSync(OUT,Buffer.concat([top,text,pad,...out]));say('written '+((bytes+text.length)/1e6).toFixed(2)+' MB, brightest '+bright.toFixed(2)+', '+head.parts.length+' squares, hang '+head.hang.length+' stand '+head.stand.length+', moved at most '+wide.toFixed(2));});
