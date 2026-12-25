// Hollowpeak Falls, the big one. Water is thrown over the lip column by column and falls as real water would: free
// through the air, hard onto the ledge, tumbling over the rock into the pool. The sheets, the spray and the mist all
// follow those paths. Nothing here changes the ground, the pool's level or anything a horse can stand on.
export const GRAND_FALLS_PROFILE='hollowpeak-grand-falls-1';
export const GRAND_FALLS_PLAN=Object.freeze({x:-151,width:8.2,startZ:-252.4,lipZ:-242.6,level:14.34,poolY:-.1,columns:44,rows:88,clipZ:-247.6});
const clamp=(v,a,b)=>v<a?a:v>b?b:v,smooth=(a,b,v)=>{v=clamp((v-a)/(b-a),0,1);return v*v*(3-2*v);};
export const fallsRandom=seed=>()=>{seed=(seed+0x6D2B79F5)|0;let t=Math.imul(seed^(seed>>>15),1|seed);t^=t+Math.imul(t^(t>>>7),61|t);return((t^(t>>>14))>>>0)/4294967296;};

/* One column of water: from the stream over the lip, through the air, along the rock, into the pool. */
export function traceColumn({heightAt,x,z,y,vx=0,vz=1.6,lipZ,poolY,g=9.8,dt=1/120,skin=.16}){
 const path=[];let t=0,vy=0,ledge=null,aer=0,flying=false;
 for(let i=0;i<2400;i++){
  path.push([x,y,z,t,aer]);
  if(y<=poolY+.02&&z>lipZ+1)break;
  const ground=heightAt(x,z)+skin;
  if(z<lipZ&&!flying){ // still in the stream: level water that dips toward the edge and runs faster
   const near=smooth(lipZ-3.4,lipZ,z);vz=1.6+near*1.5;x+=vx*dt*near;z+=vz*dt;
   const next=Math.max(heightAt(x,z)+.10,y-(.10+near*1.15)*dt*vz);y=Math.min(y,next);t+=dt;aer=near*.12;continue;
  }
  flying=true;vy-=g*dt;const speed=Math.hypot(vx,vy,vz),drag=.018*speed;vx-=vx*drag*dt;vy-=vy*drag*dt;vz-=vz*drag*dt;
  x+=vx*dt;y+=vy*dt;z+=vz*dt;t+=dt;aer=Math.min(1,aer+dt*1.5);
  const under=heightAt(x,z)+skin;
  if(y<under&&y>poolY){
   const e=.35,nx=-(heightAt(x+e,z)-heightAt(x-e,z))/(2*e),nz=-(heightAt(x,z+e)-heightAt(x,z-e))/(2*e),l=Math.hypot(nx,1,nz),a=nx/l,b=1/l,c=nz/l,hit=vx*a+vy*b+vz*c;
   if(hit<0){if(hit<-3.2&&!ledge)ledge=[x,under,z,-hit,t];const k=hit*1.12;vx-=k*a;vy-=k*b;vz-=k*c;const f=hit<-3.2?.62:1-1.7*dt;vx*=f;vy*=f;vz*=f;if(vz<.9)vz=.9;aer=1;}
   y=under;
  }
  if(t>16)break;
 }
 return {path,ledge,time:t};
}
// How much water goes where along the lip: one broad stream, a second beside it, threads at both ends, rock between.
const hill=(u,at,wide)=>{const t=Math.abs(u-at)/wide;return t>=1?0:(1-t*t)**2;};
export const fallsStrength=u=>clamp(.10+.95*hill(u,-.24,.50)+.74*hill(u,.52,.27)+.20*hill(u,.16,.16)+.26*hill(u,-.86,.12)+.24*hill(u,.90,.09),0,1);
const strength=fallsStrength;
export function planGrandFall(heightAt,plan=GRAND_FALLS_PLAN){
 const {columns:N,rows:M}=plan,rnd=fallsRandom(20261225),pos=new Float32Array((N+1)*(M+1)*3),flow=new Float32Array((N+1)*(M+1)*4),ledges=[],landings=[],power=new Float32Array((N+1)*(M+1));
 const bed=(x,z)=>(heightAt(x-1.1,z)+heightAt(x-.55,z)*2+heightAt(x,z)*3+heightAt(x+.55,z)*2+heightAt(x+1.1,z))/9;
 const wob=Array.from({length:N+1},()=>rnd()),soft=wob.map((v,i)=>(wob[Math.max(0,i-1)]+v*2+wob[Math.min(N,i+1)])/4);
 for(let i=0;i<=N;i++){
  const u=i/N*2-1,x=plan.x+u*plan.width/2,c=traceColumn({heightAt:bed,x,z:plan.startZ,y:plan.level,vx:u*.55+(soft[i]-.5)*.5,vz:1.6+(soft[i]-.5)*.7,lipZ:plan.lipZ+(soft[i]-.5)*.5+Math.abs(u)**3*.25,poolY:plan.poolY});
  if(c.ledge)ledges.push([...c.ledge,u]);const last=c.path.at(-1);landings.push([last[0],plan.poolY,last[2],6,last[3],u]);
  const lip=c.path.findIndex(p=>p[2]>=plan.lipZ),lipT=c.path[lip][3],P=c.path;
  for(let j=0;j<=M;j++){
   // a quarter of the rows for the stream, the rest evenly over the time of the fall
   const q=j/M,at=q<.2?q/.2*lip:lip+(q-.2)/.8*(P.length-1-lip),k=Math.min(P.length-2,Math.floor(at)),f=at-k,A=P[k],B=P[k+1],o=(j*(N+1)+i);
   for(let d=0;d<3;d++)pos[o*3+d]=A[d]+(B[d]-A[d])*f;
   flow[o*4]=u*plan.width/2;flow[o*4+1]=A[3]+(B[3]-A[3])*f-lipT;flow[o*4+2]=A[4]+(B[4]-A[4])*f;flow[o*4+3]=u;power[o]=strength(u);
  }
 }
 // neighbours of one sheet hold together
 const even=(list,size,from,to,passes)=>{const tmp=new Float32Array(list.length);for(let pass=0;pass<passes;pass++){tmp.set(list);for(let j=0;j<=M;j++)for(let i=0;i<=N;i++){const o=j*(N+1)+i,l=i?o-1:o,h=i<N?o+1:o;for(let d=from;d<to;d++)list[o*size+d]=(tmp[l*size+d]+2*tmp[o*size+d]+tmp[h*size+d])/4;}}};
 even(pos,3,1,3,24);even(flow,4,1,3,24);
 // where the rock would cut through, the whole sheet bows outward: softly, and never right at the lip
 const W=N+1,out=new Float32Array(W*(M+1));
 for(let o=0;o<out.length;o++){const x=pos[o*3],y=pos[o*3+1],z=pos[o*3+2];if(z<plan.lipZ||y<plan.poolY+.05)continue;let k=0;while(k<2.4&&heightAt(x,z+k)+.22>y)k+=.06;out[o]=k;}
 for(let pass=0;pass<2;pass++){
  for(let i=0;i<=N;i++){for(let j=1;j<=M;j++){const o=j*W+i,u=o-W;out[o]=Math.max(out[o],out[u]-.30*Math.abs(pos[u*3+1]-pos[o*3+1]));}for(let j=M-1;j>=0;j--){const o=j*W+i,u=o+W;out[o]=Math.max(out[o],out[u]-.55*Math.hypot(pos[u*3+1]-pos[o*3+1],pos[u*3+2]-pos[o*3+2]));}}
  for(let j=0;j<=M;j++){for(let i=1;i<=N;i++)out[j*W+i]=Math.max(out[j*W+i],out[j*W+i-1]-.12);for(let i=N-1;i>=0;i--)out[j*W+i]=Math.max(out[j*W+i],out[j*W+i+1]-.12);}
 }
 for(let o=0;o<out.length;o++)pos[o*3+2]+=out[o]*smooth(plan.lipZ-.2,plan.lipZ+1.6,pos[o*3+2]);
 for(let pass=0;pass<4;pass++){const was=pos.slice();for(let j=1;j<M;j++)for(let i=0;i<=N;i++){const o=j*W+i;for(let d=0;d<3;d++)pos[o*3+d]=(was[(o-W)*3+d]+2*was[o*3+d]+was[(o+W)*3+d])/4;}}
 for(let o=0;o<pos.length;o+=3){const x=pos[o],z=pos[o+2];if(z>plan.lipZ+1.6)continue;let h=-9;for(const a of [-.12,0,.12])for(const b of [-.24,-.12,0,.12,.24])h=Math.max(h,heightAt(x+a,z+b)-Math.max(0,b)*.2);h+=.05;if(pos[o+1]<h&&h<plan.level+.4)pos[o+1]=h;}
 const tear=new Float32Array(W*(M+1)),usual=plan.width/N;
 for(let j=0;j<=M;j++)for(let i=0;i<=N;i++){const o=j*W+i;let far=0;for(const k of [i-1,i+1])if(k>=0&&k<=N){const q=j*W+k;far=Math.max(far,Math.hypot(pos[o*3]-pos[q*3],pos[o*3+1]-pos[q*3+1],pos[o*3+2]-pos[q*3+2]));}tear[o]=smooth(2.7,5.2,far/usual)*smooth(.25,.7,flow[o*4+1]);}
 return {pos,flow,power,tear,ledges,landings,columns:N,rows:M};
}
/* Four kinds of noise that repeat without a seam: soft clouds, long threads, fine grain, bubbles. */
export function fallsNoise(T,size=256){
 const data=new Uint8Array(size*size*4),rnd=fallsRandom(7);
 const layer=(gx,gy)=>{const g=Float32Array.from({length:gx*gy},rnd);return (u,v)=>{const x=u*gx,y=v*gy,i=Math.floor(x),j=Math.floor(y);let a=x-i,b=y-j;a=a*a*(3-2*a);b=b*b*(3-2*b);const i0=i%gx,i1=(i+1)%gx,j0=j%gy*gx,j1=(j+1)%gy*gx;return (g[j0+i0]*(1-a)+g[j0+i1]*a)*(1-b)+(g[j1+i0]*(1-a)+g[j1+i1]*a)*b;};};
 const cloud=[layer(4,4),layer(9,9),layer(19,19),layer(41,41)],thread=[layer(23,3),layer(57,6),layer(121,11)],grain=[layer(47,47),layer(101,101)];
 const cells=Array.from({length:14*14},(_,i)=>[(i%14+rnd())/14,(Math.floor(i/14)+rnd())/14]);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=x/size,v=y/size,o=(y*size+x)*4;
  data[o]=255*(cloud[0](u,v)*.5+cloud[1](u,v)*.27+cloud[2](u,v)*.15+cloud[3](u,v)*.08);
  data[o+1]=255*(thread[0](u,v)*.45+thread[1](u,v)*.34+thread[2](u,v)*.21);
  data[o+2]=255*(grain[0](u,v)*.55+grain[1](u,v)*.45);
  let near=9,next=9;const cx=Math.floor(u*14),cy=Math.floor(v*14);
  for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const p=cells[((cy+j+14)%14)*14+(cx+i+14)%14];let dx=Math.abs(p[0]-u),dy=Math.abs(p[1]-v);dx=Math.min(dx,1-dx);dy=Math.min(dy,1-dy);const d=Math.hypot(dx,dy)*14;if(d<near){next=near;near=d;}else if(d<next)next=d;}
  data[o+3]=255*clamp((next-near)*1.6,0,1);
 }
 const t=new T.DataTexture(data,size,size,T.RGBAFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.colorSpace=T.NoColorSpace;t.name='Water | falling water noise';t.needsUpdate=true;return t;
}
function sheetMaterial(T,{time,noise,layer,night}){
 const pick=(...v)=>v[layer].toFixed(3),m=new T.MeshStandardMaterial({name:'Water | grand falls sheet '+layer,color:'#ffffff',roughness:.42,metalness:0,transparent:true,depthWrite:false,side:T.DoubleSide,envMapIntensity:.9});m.forceSinglePass=true;
 m.onBeforeCompile=sh=>{
  Object.assign(sh.uniforms,{fallTime:time,fallNight:night,fallNoiseMap:{value:noise}});
  sh.vertexShader=`attribute vec4 fallFlow;attribute float fallPower;attribute float fallTear;varying float vTear;uniform float fallTime;uniform sampler2D fallNoiseMap;varying vec4 vFall;varying float vPower;\n`+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   vFall=fallFlow;vPower=fallPower;vTear=fallTear;float down=fallFlow.y-fallTime;
   float body=texture2D(fallNoiseMap,vec2(fallFlow.x*.13+${pick(0,.37,.74)},down*.62)).r*.65+texture2D(fallNoiseMap,vec2(fallFlow.x*.41-${pick(0,.21,.42)},down*1.3)).r*.35;
   float loose=smoothstep(.05,.9,fallFlow.y);
   transformed+=objectNormal*(loose*(.35+.65*fallPower)*((body-.45)*${pick(.7,1.2,1.8)}+${pick(0,.14,.34)}));`);
  sh.fragmentShader=`uniform float fallTime;uniform float fallNight;uniform sampler2D fallNoiseMap;varying vec4 vFall;varying float vPower;varying float vTear;float fallBump;\n`+sh.fragmentShader
   .replace('#include <color_fragment>',`#include <color_fragment>
   float a=vFall.x,t=vFall.y,down=t-fallTime,edge=abs(vFall.w);
   float hit=smoothstep(.72,1.0,vFall.z);                 // it has struck the ledge
   float slow=texture2D(fallNoiseMap,vec2(a*.10+${pick(0,.31,.62)},down*.21)).r;
   float still=texture2D(fallNoiseMap,vec2(a*.17+${pick(.13,.44,.71)},t*.045)).r;   // where the rock behind parts the water
   float bend=(slow-.5)*.10+(still-.5)*.12*t;
   float thread=texture2D(fallNoiseMap,vec2((a+bend)*.21+${pick(0,.17,.34)},down*.17)).g;
   float hair=texture2D(fallNoiseMap,vec2((a+bend)*.62+${pick(0,.4,.8)},down*.29)).g;
   float fluff=texture2D(fallNoiseMap,vec2(a*.42+slow*.15,down*.55)).r;
   float grain=texture2D(fallNoiseMap,vec2(a*.62,down*.95)).b;
   float strands=mix(thread*.50+hair*.36+fluff*.14,thread*.24+hair*.20+fluff*.34+grain*.22,hit);
   // much water closes the gaps, little water leaves single threads
   float want=${pick(.70,.80,.90)}-vPower*${pick(.46,.42,.36)}-(slow-.5)*.42-(still-.5)*.46-hit*.05;
   float cover=smoothstep(want-.10,want+.16,strands);
   float dense=smoothstep(want,want+.40,strands);
   float side=1.0-smoothstep(.80,.995,edge+(thread-.5)*.22);
   float lipFoam=smoothstep(.60,.80,hair*.62+thread*.48+.18*smoothstep(-1.4,.1,t))*smoothstep(-2.4,-.1,t);
   float whiteness=clamp(max(smoothstep(-.05,.55,t+(thread-.5)*.7),lipFoam),0.0,1.0);
   vec3 glass=mix(vec3(.05,.15,.15),vec3(.12,.27,.255),slow);
   vec3 snow=mix(vec3(.36,.45,.47),vec3(.98,.985,.975),clamp(dense*.82+(hair-.5)*.75+(grain-.5)*.22+.12,0.0,1.0));
   diffuseColor.rgb=mix(glass,snow,whiteness);
   ${layer===0?`float film=.16+.40*vPower;float body0=mix(.82,max(cover*.95,film*(.55+.45*fluff)),smoothstep(-.05,.45,t+(thread-.5)*.3));diffuseColor.a=max(body0,lipFoam*.85);`
    :`diffuseColor.a=cover*${pick(0,.72,.50)}*smoothstep(.15,.9,t);`}
   diffuseColor.a*=side*smoothstep(-5.6,-2.9,t+(slow-.5)*1.6)*(1.0-vTear*.97);
   fallBump=strands*mix(.04,.20,whiteness);
   if(diffuseColor.a<.004)discard;`)
   .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
   roughnessFactor=mix(.07,.66,whiteness);`)
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   {vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);float hx=dFdx(fallBump),hy=dFdy(fallBump);vec3 r1=cross(py,normal),r2=cross(normal,px);float det=dot(px,r1);vec3 grad=sign(det)*(hx*r1+hy*r2)/max(abs(det),1e-9);grad*=1.0/(1.0+length(grad)*1.6);normal=normalize(normal-grad*(1.0-smoothstep(8.0,26.0,vViewPosition.z)*.7));}`)
   // Light goes through falling water and is scattered in it: the side away from the sun is never black, and the
   // blue of the sky is paler in it than on a painted wall.
   .replace('#include <opaque_fragment>',`{vec3 lit=outgoingLight*.70+diffuseColor.rgb*(reflectedLight.indirectDiffuse*.60+dot(reflectedLight.directDiffuse,vec3(.3333))*.35);float grey=dot(lit,vec3(.2126,.7152,.0722));lit=mix(lit,vec3(grey)*mix(vec3(.985,1.0,1.01),vec3(.74,.92,1.30),fallNight),.62);lit*=1.0-fallNight*.34;outgoingLight=mix(outgoingLight,lit,whiteness);}
   #include <opaque_fragment>`);
 };
 m.customProgramCacheKey=()=>'grand-falls-sheet-5-'+layer;return m;
}
function sheetGeometry(T,plan){
 const g=new T.BufferGeometry(),ix=[],W=plan.columns+1;g.setAttribute('position',new T.BufferAttribute(plan.pos.slice(),3));g.setAttribute('fallFlow',new T.BufferAttribute(plan.flow,4));g.setAttribute('fallPower',new T.BufferAttribute(plan.power,1));g.setAttribute('fallTear',new T.BufferAttribute(plan.tear,1));
 for(let j=0;j<plan.rows;j++)for(let i=0;i<plan.columns;i++){const a=j*W+i,b=a+W;ix.push(a,b,a+1,a+1,b,b+1);}
 g.setIndex(ix);g.computeVertexNormals();g.computeBoundingSphere();g.boundingSphere.radius+=1.5;return g;
}
function particles(T,{time,noise,plan,kind,count}){
 const geo=new T.PlaneGeometry(1,1),seed=new Float32Array(count*4),from=new Float32Array(count*4),rnd=fallsRandom(91+kind),ledges=plan.ledges.length?plan.ledges:plan.landings;
 for(let i=0;i<count;i++){
  const low=kind===2||rnd()<.52,list=low&&kind!==3?plan.landings:ledges,p=list[Math.floor(rnd()*list.length)];
  for(let k=0;k<4;k++)seed[i*4+k]=rnd();from[i*4]=p[0]+(rnd()-.5)*.5;from[i*4+1]=p[1]+.1;from[i*4+2]=p[2]+(rnd()-.4)*.5;from[i*4+3]=low?1:clamp(p[3]/9,.5,1.2);
 }
 geo.setAttribute('sprayFrom',new T.InstancedBufferAttribute(from,4));geo.setAttribute('spraySeed',new T.InstancedBufferAttribute(seed,4));
 const drops=kind===0,burst=kind===1,m=new T.MeshBasicMaterial({name:'Water | grand falls '+['drops','bursts','mist','ledge mist'][kind],color:0xffffff,transparent:true,opacity:[.75,.42,.17,.20][kind],depthWrite:false,side:T.DoubleSide});m.forceSinglePass=true;
 m.onBeforeCompile=sh=>{
  Object.assign(sh.uniforms,{fallTime:time,fallNoiseMap:{value:noise}});
  sh.vertexShader='attribute vec4 sprayFrom;attribute vec4 spraySeed;uniform float fallTime;varying vec2 sUV;varying float sFade;varying float sAge;varying float sSeed;\n'+sh.vertexShader.replace('#include <project_vertex>',`
   ${drops?`float life=.55+spraySeed.y*.75,phase=fract(fallTime/life+spraySeed.x),age=phase*life,turn=spraySeed.z*6.2831853,push=(.5+spraySeed.w*2.6)*sprayFrom.w;
    vec3 centre=sprayFrom.xyz+vec3(cos(turn)*push*age,(1.6+spraySeed.y*3.4)*sprayFrom.w*age-4.9*age*age,(sin(turn)*.7+.75)*push*age);vec2 size=vec2(.018+spraySeed.w*.035);sFade=smoothstep(0.0,.06,phase)*(1.0-smoothstep(.75,1.0,phase));`
   :burst?`float life=.7+spraySeed.y*.8,phase=fract(fallTime/life+spraySeed.x),age=phase*life,turn=spraySeed.z*6.2831853,push=.4+spraySeed.w*1.5;
    vec3 centre=sprayFrom.xyz+vec3(cos(turn)*push*age,(1.0+spraySeed.y*2.2)*sprayFrom.w*age-2.6*age*age,(sin(turn)*.6+.7)*push*age);vec2 size=vec2(.30+phase*1.5)*(.7+spraySeed.w*.9);sFade=smoothstep(0.0,.10,phase)*(1.0-phase)*(1.0-phase);`
   :`float life=${kind===2?'9.0+spraySeed.y*6.0':'4.0+spraySeed.y*3.0'},phase=fract(fallTime/life+spraySeed.x),turn=spraySeed.z*6.2831853;
    vec3 centre=sprayFrom.xyz+vec3(sin(turn+phase*2.0)*1.4+phase*(spraySeed.w-.35)*${kind===2?'5.0':'2.0'},.35+phase*(${kind===2?'1.6+spraySeed.w*3.6':'.8+spraySeed.w*1.8'}),${kind===2?'.4+phase*(2.0+spraySeed.y*4.5)':'.2+phase*1.6'});vec2 size=vec2(${kind===2?'2.4+phase*4.6':'1.1+phase*2.2'})*(.75+spraySeed.y*.5);sFade=sin(phase*3.14159265);`}
   sUV=position.xy*2.0;sAge=phase;sSeed=spraySeed.w;
   vec4 mvPosition=viewMatrix*vec4(centre,1.0);float turnBy=${drops?'0.0':'turn+phase*(spraySeed.y-.5)*1.4'};vec2 q=position.xy*size;q=vec2(q.x*cos(turnBy)-q.y*sin(turnBy),q.x*sin(turnBy)+q.y*cos(turnBy));
   ${drops?'q.y*=1.8;':''}mvPosition.xy+=q;sFade*=smoothstep(.6,${kind>1?'5.0':'2.0'},-mvPosition.z)*(1.0-smoothstep(130.0,190.0,-mvPosition.z));gl_Position=projectionMatrix*mvPosition;`);
  sh.fragmentShader='uniform float fallTime;uniform sampler2D fallNoiseMap;varying vec2 sUV;varying float sFade;varying float sAge;varying float sSeed;\n'+sh.fragmentShader.replace('#include <alphatest_fragment>',`
   float r=dot(sUV,sUV);if(r>1.0)discard;
   ${drops?'diffuseColor.a*=(1.0-smoothstep(.2,1.0,r))*sFade;':`float puff=texture2D(fallNoiseMap,sUV*${burst?'.30':'.16'}+vec2(sSeed*3.7,sSeed*1.9-sAge*.12)).r;float bits=texture2D(fallNoiseMap,sUV*.42+vec2(sSeed*5.1,-sAge*.3)).${burst?'b':'r'};
   diffuseColor.a*=pow(1.0-r,1.6)*smoothstep(.26,.74,puff*.72+bits*.36)*sFade;`}
   if(diffuseColor.a<.002)discard;
   #include <alphatest_fragment>`);
 };
 m.customProgramCacheKey=()=>'grand-falls-spray-1-'+kind;
 const mesh=new T.InstancedMesh(geo,m,count);mesh.name=m.name;mesh.renderOrder=kind<2?5:6;mesh.matrixAutoUpdate=false;mesh.boundingSphere=new T.Sphere(new T.Vector3(plan.landings[0][0]+3,6,plan.landings[0][2]),17);mesh.userData.noSolid=true;return mesh;
}
function poolFoam(T,{time,noise,plan}){
 const mid=plan.landings[plan.landings.length>>1],R=7.2,g=new T.CircleGeometry(R,72,0,Math.PI*2),L=plan.landings,front=new Float32Array(64);for(const p of L)front[Math.min(63,Math.floor((p[5]*.5+.5)*64))]=p[2];
 const m=new T.MeshStandardMaterial({name:'Water | grand falls pool foam',color:'#ffffff',roughness:.7,transparent:true,depthWrite:false,envMapIntensity:.8});
 m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,{fallTime:time,fallNoiseMap:{value:noise}});
  sh.vertexShader='varying vec2 pAt;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npAt=position.xy;');
  sh.fragmentShader='uniform float fallTime;uniform sampler2D fallNoiseMap;varying vec2 pAt;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   // out from the foot of the fall: two waves of the same foam, one fades while the other starts anew
   vec2 p=vec2(pAt.x,-pAt.y);float dx=max(0.0,abs(p.x)-3.1),far=length(vec2(dx,p.y*.92));vec2 out2=normalize(vec2(sign(p.x)*dx*.8+p.x*.12,max(p.y,.25)+.4));
   float c1=fract(fallTime*.22),c2=fract(c1+.5),w=abs(c1-.5)*2.0;
   vec2 warp=(texture2D(fallNoiseMap,p*.07+fallTime*.006).rb-.5)*1.5;p+=warp;
   vec4 n1=texture2D(fallNoiseMap,p*.105-out2*c1*.24),n2=texture2D(fallNoiseMap,p*.105-out2*c2*.24+.37);vec4 n=mix(n1,n2,w);
   vec4 k1=texture2D(fallNoiseMap,p*.29-out2*c1*.66),k2=texture2D(fallNoiseMap,p*.29-out2*c2*.66+.61);vec4 k=mix(k1,k2,w);
   float patches=smoothstep(.40,.66,n.r*.7+k.r*.3+.16*(1.0-smoothstep(.5,5.0,far)));
   float lace=max(1.0-smoothstep(.02,.24,n.a),(1.0-smoothstep(.02,.30,k.a))*.8);
   float boil=1.0-smoothstep(.0,2.3,far+(n.r-.5)*4.2+(k.r-.5)*2.0);float drift=1.0-smoothstep(1.2,6.4,far+(n.r-.5)*3.4);
   float white=clamp(boil+patches*(.35+.65*lace),0.0,1.0);
   float lump=n.r*.45+k.r*.35+k.b*.20;diffuseColor.rgb=mix(vec3(.46,.62,.62),vec3(.97,.98,.97),clamp(white*.45+smoothstep(.36,.66,lump)*.62,0.0,1.0));
   diffuseColor.a=clamp(max(boil*(.70+.30*k.b),(lace*.62+.16)*patches*drift),0.0,.95)*(1.0-smoothstep(5.4,7.0,length(pAt)));
   if(diffuseColor.a<.004)discard;`);};
 m.customProgramCacheKey=()=>'grand-falls-pool-2';
 const mesh=new T.Mesh(g,m);mesh.name=m.name;mesh.rotation.x=-Math.PI/2;mesh.position.set(mid[0],plan.poolY+.03,mid[2]);mesh.renderOrder=3;mesh.receiveShadow=true;return mesh;
}
/* Scanned rocks hold the stream at its edge, stand beside the fall and lie in the pool: [scan, part, x, z, size, turn,
   how deep it sits (a wall: the height of its foot), tilt, how wet]. A stone rests on the lowest ground under it. */
export const GRAND_FALLS_ROCKS=Object.freeze([
 // the lip: what keeps the water in
 ['moss',1,-146.2,-244.0,1.25,.4,.34,0,.55],['moss',0,-145.7,-247.0,1.4,1.9,.30,0,.35],['moss',4,-145.7,-250.0,1.2,2.7,.32,0,.25],['moss',3,-156.0,-244.4,1.15,.9,.34,0,.5],['moss',5,-156.4,-247.4,1.1,2.2,.36,0,.3],
 // rock walls on both sides
 ['cliff',0,-165.4,-237.4,.86,.10,3.2,0,.2],['cliff',0,-160.6,-241.6,.62,.30,7.4,0,.3],['cliff',0,-157.6,-239.6,.42,.45,3.2,0,.8],
 ['cliff',0,-138.6,-239.4,.80,.40,1.7,0,.2],['cliff',0,-141.6,-242.4,.62,-.30,5.9,0,.3],['cliff',0,-144.2,-239.6,.40,-.5,2.6,0,.8],
 // round the pool
 ['cliff',0,-140.0,-233.2,.46,-1.35,-.9,0,.45],['cliff',0,-162.6,-233.6,.44,1.0,-.6,0,.45],
 // where it comes down
 ['moss',1,-156.6,-236.2,1.35,1.1,.30,0,.9],['moss',4,-145.4,-236.4,1.35,2.4,.30,0,.9],['moss',3,-158.6,-234.6,1.0,.2,.25,0,.7],['moss',5,-143.4,-234.7,1.15,1.4,.25,0,.7],['moss',0,-153.9,-236.2,.80,2.9,-.25,0,1],['moss',2,-147.6,-236.3,.80,.7,-.15,0,1],['moss',3,-150.4,-236.6,.62,2.1,-.35,0,1],
 // in and round the pool
 ['moss',4,-160.4,-231.6,1.05,2.0,.15,0,.4],['moss',2,-161.2,-229.0,.85,.5,.1,0,.3],['moss',1,-141.6,-231.0,1.05,2.8,.15,0,.4],['moss',3,-140.6,-228.4,.75,1.7,.1,0,.3],['moss',2,-156.6,-226.2,.50,2.2,.1,0,.4],['moss',5,-145.6,-225.8,.55,.8,.1,0,.4],
]);
export function placeGrandFallRocks({THREE:T,pieces,heightAt,rocks=GRAND_FALLS_ROCKS}){
 const group=new T.Group();group.name='Rock | Hollowpeak grand falls';const byKind=new Map(),list=[];
 for(const [kind,part,...rest] of rocks){const key=kind+part;if(!byKind.has(key))byKind.set(key,[]);byKind.get(key).push(rest);}
 for(const [key,all] of byKind){
  const piece=pieces[key];if(!piece)continue;const mesh=new T.InstancedMesh(piece.geo,piece.mat,all.length),box=piece.geo.boundingBox,cx=(box.min.x+box.max.x)/2,cz=(box.min.z+box.max.z)/2,wall=key.startsWith('cliff');
  mesh.name='Rock | grand falls '+key;mesh.castShadow=mesh.receiveShadow=true;
  all.forEach(([x,z,size,turn,sit,tilt,wet],i)=>{
   let low=heightAt(x,z);const rx=(box.max.x-box.min.x)*size*.42,rz=(box.max.z-box.min.z)*size*.42,c=Math.cos(turn),n=Math.sin(turn);
   if(!wall)for(let k=0;k<12;k++){const a=k/12*Math.PI*2,u=Math.cos(a)*rx,v=Math.sin(a)*rz;low=Math.min(low,heightAt(x+u*c+v*n,z-u*n+v*c));}
   const y=wall?sit:low-sit*size,m=new T.Matrix4().compose(new T.Vector3(x,y-box.min.y*size,z),new T.Quaternion().setFromEuler(new T.Euler(tilt,turn,0,'YXZ')),new T.Vector3(size,size,size)).multiply(new T.Matrix4().makeTranslation(-cx,0,-cz));
   mesh.setMatrixAt(i,m);const dry=1-wet*.52,tone=wall?[1.08,1.18,1.28]:[.92,1,1.14];/* the scan is a brown cliff: here it stands in a grey mountain */mesh.setColorAt(i,new T.Color(...tone.map(v=>v*dry)));list.push({key,x,z,size,wall,matrix:m});
  });
  mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true;mesh.computeBoundingSphere();group.add(mesh);
 }
 return {group,list};
}
/* The old stream ended as a flat pane in the air. It now ends where the new water takes over, and where no ground is under it. */
export function trimOldStream(geometry,heightAt,plan=GRAND_FALLS_PLAN){
 const p=geometry.attributes.position,from=geometry.index.array,keep=[],bare=i=>p.getZ(i)>-255&&p.getY(i)-heightAt(p.getX(i),p.getZ(i))>1.15;
 for(let i=0;i<from.length;i+=3){const a=from[i],b=from[i+1],c=from[i+2];if(p.getZ(a)>plan.clipZ&&p.getZ(b)>plan.clipZ&&p.getZ(c)>plan.clipZ||bare(a)||bare(b)||bare(c))continue;keep.push(a,b,c);}
 const before=geometry.index;geometry.setIndex(keep);return {before,removed:(from.length-keep.length)/3,restore(){geometry.setIndex(before);}};
}
/* The pool's water ended like a pane of glass over a dry dip in front of it. The same water, now up to where the ground
   really rises out of it. Only what is seen: where a horse wades or swims is decided elsewhere, as before. */
export function fillPool({THREE:T,heightAt,level=GRAND_FALLS_PLAN.poolY,cell=.36,centre=[-150.5,-231],box=[-166,-239,-138,-220.9]}){
 const nx=Math.round((box[2]-box[0])/cell)+1,nz=Math.round((box[3]-box[1])/cell)+1,at=(i,j)=>j*nx+i,depth=new Float32Array(nx*nz),wet=new Uint8Array(nx*nz);
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const x=box[0]+i*cell,z=box[1]+j*cell;
  // the ground falls away again to the south west: no water runs out there
  depth[at(i,j)]=(level-heightAt(x,z))*(z>-224.4?smooth(-154.6,-152.4,x):1)*(1-smooth(-221.9,-221.1,z));}
 const queue=[at(Math.round((centre[0]-box[0])/cell),Math.round((centre[1]-box[1])/cell))];wet[queue[0]]=1;
 while(queue.length){const o=queue.pop(),i=o%nx,j=(o-i)/nx;for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const k=i+a,l=j+b;if(k<0||l<0||k>=nx||l>=nz)continue;const q=at(k,l);if(!wet[q]&&depth[q]>.004){wet[q]=1;queue.push(q);}}}
 const number=new Int32Array(nx*nz).fill(-1),p=[],uv=[],tint=[],deepness=[],ix=[],deep=new T.Color('#244f53'),shallow=new T.Color('#507778'),c=new T.Color();
 const corner=o=>{if(number[o]<0){const i=o%nx,j=(o-i)/nx,x=box[0]+i*cell,z=box[1]+j*cell,d=wet[o]?Math.max(0,depth[o]):0;number[o]=p.length/3;p.push(x,level,z);uv.push(x/6,z/6);c.copy(deep).lerp(shallow,1-smooth(.05,1.1,d));tint.push(c.r,c.g,c.b);deepness.push(d);}return number[o];};
 for(let j=0;j<nz-1;j++)for(let i=0;i<nx-1;i++){const o=[at(i,j),at(i+1,j),at(i,j+1),at(i+1,j+1)];if(!o.some(k=>wet[k]))continue;const [a,b,d,e]=o.map(corner);ix.push(a,d,b,b,d,e);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(tint,3));g.setAttribute('hydroWaterDepth',new T.Float32BufferAttribute(deepness,1));g.setIndex(ix);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();return g;
}
/* Ferns and small bushes between the stones, where the spray keeps the ground wet. */
export function plantGrandFalls({THREE:T,plants,heightAt,plan=GRAND_FALLS_PLAN,count=64}){
 const group=new T.Group(),rnd=fallsRandom(4471),spots=[];group.name='Plants | Hollowpeak grand falls';
 for(let i=0;i<900&&spots.length<count;i++){
  const a=rnd()*Math.PI*2,far=1+rnd()*rnd()*.36,x=plan.x+Math.cos(a)*11.4*far,z=-230.6+Math.sin(a)*6.4*far-(Math.abs(Math.cos(a))>.6?rnd()*3:0),h=heightAt(x,z);
  if(h<.12||h>9.5||z>-222.5)continue;const e=.35,slope=Math.hypot(heightAt(x+e,z)-heightAt(x-e,z),heightAt(x,z+e)-heightAt(x,z-e))/(2*e);
  if(slope>1.25||Math.abs(x-plan.x)<5.4&&z<-233||spots.some(p=>Math.hypot(p.x-x,p.z-z)<.55))continue;
  spots.push({x,z,y:h-.05-slope*.06,turn:rnd()*6.283,size:.65+rnd()*.7,kind:rnd()});
 }
 plants.forEach((piece,k)=>{const mine=spots.filter(p=>Math.floor(p.kind*plants.length)===k);if(!mine.length)return;const mesh=new T.InstancedMesh(piece.geo,piece.mat,mine.length),m=new T.Matrix4(),q=new T.Quaternion(),up=new T.Vector3(0,1,0);
  mine.forEach((p,i)=>{const s=p.size*(piece.size||1);mesh.setMatrixAt(i,m.compose(new T.Vector3(p.x,p.y,p.z),q.setFromAxisAngle(up,p.turn),new T.Vector3(s,s,s)));});mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();mesh.castShadow=true;mesh.receiveShadow=true;mesh.name='Plants | grand falls '+k;group.add(mesh);});
 return {group,spots};
}
export function createGrandFalls({THREE:T,heightAt,time,plan:options=GRAND_FALLS_PLAN}){
 const plan={...options,...planGrandFall(heightAt,options)},noise=fallsNoise(T),night={value:0},group=new T.Group();group.name='Water | Hollowpeak grand falls';
 const geometry=sheetGeometry(T,plan),sheets=[0,1,2].map(layer=>{const mesh=new T.Mesh(geometry,sheetMaterial(T,{time,noise,layer,night}));mesh.name='Water | grand falls sheet '+layer;mesh.renderOrder=2+layer*.1;mesh.receiveShadow=true;group.add(mesh);return mesh;});
 const foam=poolFoam(T,{time,noise,plan});group.add(foam);
 const spray=[[0,460],[1,230],[2,34],[3,26]].map(([kind,count])=>{const p=particles(T,{time,noise,plan,kind,count});group.add(p);return p;});
 return {group,plan,sheets,foam,spray,noise,night,mistMaterials:spray.map(p=>p.material),dispose(){group.removeFromParent();geometry.dispose();foam.geometry.dispose();noise.dispose();for(const o of [...sheets,foam,...spray])o.material.dispose();for(const s of spray)s.geometry.dispose();}};
}

/* The same stone with far fewer corners, for whoever stands further away: corners of one small box become one. The place of a
   corner belongs to the box alone, so the skin stays closed where two pieces of the picture meet; and no side turns inward. */
export function thinnedStone(T,geometry,cell){
 const P=geometry.attributes.position,N=geometry.attributes.normal,U=geometry.attributes.uv,from=geometry.index?.array,n=from?from.length:P.count,boxes=new Map(),corners=new Map(),to=new Int32Array(P.count).fill(-1),spot=[],nn=[],uv=[],sum=[];
 for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i),box=Math.round(x/cell)+','+Math.round(y/cell)+','+Math.round(z/cell);
  let b=boxes.get(box);if(b===undefined){b=sum.length;boxes.set(box,b);sum.push([0,0,0,0]);}const m=sum[b];m[0]+=x;m[1]+=y;m[2]+=z;m[3]++;
  const key=b+','+Math.floor(U.getX(i)*5)+','+Math.floor(U.getY(i)*5);let o=corners.get(key);if(o===undefined){o=spot.length;corners.set(key,o);spot.push(b);nn.push(0,0,0);uv.push(U.getX(i),U.getY(i));}
  nn[o*3]+=N.getX(i);nn[o*3+1]+=N.getY(i);nn[o*3+2]+=N.getZ(i);to[i]=o;}
 const at=(o,k)=>sum[spot[o]][k]/sum[spot[o]][3],ix=[],seen=new Set();
 for(let k=0;k<n;k+=3){const i=[0,1,2].map(j=>from?from[k+j]:k+j),[a,b,c]=i.map(j=>to[j]),q=[a,b,c].map(o=>spot[o]);if(q[0]===q[1]||q[1]===q[2]||q[0]===q[2])continue;
  const same=[...q].sort((x,y)=>x-y).join();if(seen.has(same))continue;seen.add(same);
  const e=[0,1,2].map(j=>at(b,j)-at(a,j)),f=[0,1,2].map(j=>at(c,j)-at(a,j)),face=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]];let out=0;for(const j of i)out+=N.getX(j)*face[0]+N.getY(j)*face[1]+N.getZ(j)*face[2];
  if(out<0)ix.push(a,c,b);else ix.push(a,b,c);}
 const p=[];for(let o=0;o<spot.length;o++){p.push(at(o,0),at(o,1),at(o,2));const l=Math.hypot(nn[o*3],nn[o*3+1],nn[o*3+2])||1;for(let j=0;j<3;j++)nn[o*3+j]/=l;}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(nn,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeBoundingBox();g.computeBoundingSphere();return g;
}
/* Where the stones stand on ground a horse can reach, they are solid. */
export function stoneColliders({THREE:T,rocks,pieces,heightAt,cell=1.1,clear=[]}){
 const out=[],v=new T.Vector3(),tops=new Map();
 for(const rock of rocks){const P=pieces[rock.key].geo.attributes.position;for(let i=0;i<P.count;i+=3){v.fromBufferAttribute(P,i).applyMatrix4(rock.matrix);const key=Math.round(v.x/cell)+','+Math.round(v.z/cell);if(!(tops.get(key)>=v.y))tops.set(key,v.y);}}
 for(const [key,top] of tops){const [x,z]=key.split(',').map(k=>k*cell),h=heightAt(x,z),e=.6,slope=Math.hypot(heightAt(x+e,z)-heightAt(x-e,z),heightAt(x,z+e)-heightAt(x,z-e))/(2*e);
  if(top-h<.5||slope>1.1||clear.some(c=>Math.hypot(c[0]-x,c[1]-z)<c[2]))continue;out.push({x,z,r:cell*.62,height:top-h,grandFalls:true});}
 return out;
}
/* Puts the big fall into the finished mountain. If anything is missing, the old fall simply stays. */
export async function installGrandFalls({G,clear=[[-177,-238,3.2]]}){
 const T=G.THREE,W=G.world,old=W.hollowpeakHydrology,scans=G.photoscans,source=old?.waterMeshes?.find(w=>w.id==='lower-source')?.mesh;
 if(!source||!scans?.mossPieces?.length||!scans.cliffPiece)return W.grandFalls={status:'kept-old-fall'};
 const heightAt=W.groundH,time=W.waterfallArt.time,pieces={cliff0:scans.cliffPiece};scans.mossPieces.forEach((p,i)=>{pieces['moss'+i]=p;});
 const falls=createGrandFalls({THREE:T,heightAt,time}),rocks=placeGrandFallRocks({THREE:T,pieces,heightAt}),root=new T.Group();root.name='Hollowpeak | grand falls';root.userData.collisionIgnore=true;
 root.add(falls.group,rocks.group);
 // the lighter stones
 const lite=new T.Group();lite.name='Rock | grand falls from afar';for(const mesh of rocks.group.children){const wall=/cliff/.test(mesh.name),far=new T.InstancedMesh(thinnedStone(T,mesh.geometry,wall?.55:.34),mesh.material,mesh.count);far.instanceMatrix=mesh.instanceMatrix;far.instanceColor=mesh.instanceColor;far.name=mesh.name+' | far';far.castShadow=far.receiveShadow=true;far.boundingSphere=mesh.boundingSphere;lite.add(far);}
 root.add(lite);
 try{await G.undergrowth?.ready;}catch{}
 const plants=(G.undergrowth?.templates||[]).filter(t=>/^fern/.test(t.id)).map(t=>{const mat=t.near.material.clone();mat.name='Plants | grand falls fern';mat.onBeforeCompile=()=>{};mat.customProgramCacheKey=()=>'grand-falls-fern-1';mat.alphaToCoverage=false;mat.transparent=false;mat.alphaTest=.35;mat.side=T.DoubleSide;return {geo:t.near.geometry,mat,size:.42};});
 const ferns=plants.length?plantGrandFalls({THREE:T,plants,heightAt}):{group:new T.Group(),spots:[]};root.add(ferns.group);
 old.fall.visible=old.effects.group.visible=old.foam.visible=false;const cut=trimOldStream(source.geometry,heightAt),pool=old.waterMeshes.find(w=>w.id==='plunge-pool')?.mesh;if(pool)pool.geometry=fillPool({THREE:T,heightAt});
 G.scene.add(root);
 // the air's own mist colour is followed by day; by night the spray still catches the moon instead of turning black
 const air=new T.MeshBasicMaterial(),moon=new T.Color().setRGB(.17,.23,.36);G.atmos?.registerMist?.(air);
 const solids=stoneColliders({THREE:T,rocks:rocks.list,pieces,heightAt,clear});W.colliders.push(...solids);
 const state=W.grandFalls={status:'ready',profile:GRAND_FALLS_PROFILE,root,falls,rocks,ferns,lite,cut,solids,triangles:{near:0,far:0}};
 for(const [key,g] of [['near',rocks.group],['far',lite]])for(const m of g.children)state.triangles[key]+=m.count*(m.geometry.index?m.geometry.index.count:m.geometry.attributes.position.count)/3;
 const all=falls.spray.map(s=>s.geometry.instanceCount??s.count);let left=0,near=null;
 state.update=()=>{
  const light=air.color.r*.21+air.color.g*.72+air.color.b*.07,night=1-smooth(.02,.40,light);falls.night.value=night;for(const m of falls.mistMaterials)m.color.copy(air.color).lerp(moon,night);
  const eye=G.camera.position,d=Math.hypot(eye.x-GRAND_FALLS_PLAN.x,eye.z-(-238)),tier=G.gfx.get(),reach=tier==='high'?85:tier==='low'?26:52;
  near=near?d<reach+6:d<reach;rocks.group.visible=near;lite.visible=!near;ferns.group.visible=d<(tier==='low'?70:130);
  for(const m of ferns.group.children)m.castShadow=tier==='high'&&d<45;
  falls.sheets[1].visible=tier!=='low'||d<40;falls.sheets[2].visible=tier==='high'?d<170:tier!=='low'&&d<60;falls.foam.visible=d<220;
  falls.spray.forEach((s,i)=>{s.visible=d<[70,110,210,190][i];const n=Math.round(all[i]*(tier==='low'?.45:tier==='high'?1:.75));if(s.isInstancedMesh)s.count=n;else s.geometry.instanceCount=n;});
 };
 state.update();G.on('tick',dt=>{left-=dt;if(left>0)return;left=.3;state.update();});
 return state;
}
