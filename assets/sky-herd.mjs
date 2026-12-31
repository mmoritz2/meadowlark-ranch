/* The herd in the sky: seven winged horses that pass over the valley, a great white mare ahead of them.
 *
 * Seen from far below. One shape for all bodies and one for all wings, two draw calls together; the wings beat and the
 * legs swing in the vertex shader, every horse in her own rhythm: a few heavy strokes, then a long glide. Long neck,
 * long legs, long tail, so that nobody takes them for birds. Nearer than 45 m a real horse can take a place
 * (`nearBody`). Nothing is made before they are first asked to fly. Everything here is our own drawing. */
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,ease=t=>{t=clamp(t);return t*t*(3-2*t);},wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
/* Where each one flies: behind the lead, to the right (+) or left (-), above. The first is the white mare. The place
 * at her right side stays free. */
export const HERD_PLACES=Object.freeze([[0,0,0],[-5.4,-5.6,.5],[-9.6,6.2,-.8],[-11.4,-10.6,1.3],[-15.6,.6,.9],[-17,10.8,.2],[-20.5,-6,-1.1]].map(Object.freeze));
export const FREE_PLACE=Object.freeze([-3.2,5.4,-.2]);
const COATS=['#f3f1ec','#c9ccd1','#8c8f96','#e3d3b4','#6f6a68','#b78f66','#ded9d2'],HAIR=['#ffffff','#8d9097','#45474d','#f4ecdd','#26262b','#e9dcc3','#9a8f84'];

/* Round shapes from few triangles: every corner looks the way its neighbours of the same part look together. */
function softNormals(P,K){
 const n=P.length/3,sum=new Map(),key=i=>K[i]+'|'+[0,1,2].map(k=>Math.round(P[i*3+k]*500)).join(','),N=new Float32Array(P.length);
 for(let i=0;i<n;i+=3){const [a,b,c]=[i,i+1,i+2].map(q=>[P[q*3],P[q*3+1],P[q*3+2]]),u=[0,1,2].map(k=>b[k]-a[k]),v=[0,1,2].map(k=>c[k]-a[k]),f=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
  for(let q=i;q<i+3;q++){const k=key(q),m=sum.get(k)||[0,0,0];for(let j=0;j<3;j++)m[j]+=f[j];sum.set(k,m);}}
 for(let i=0;i<n;i++){const m=sum.get(key(i)),l=Math.hypot(...m)||1;for(let j=0;j<3;j++)N[i*3+j]=m[j]/l;}return N;
}

/* ---- the shapes: +z ahead, y up, metres; the withers at 0 ------------------------------------------------- */
export function buildHerdBody(){
 const P=[],K=[],T=[];const tri=(a,b,c)=>{P.push(...a.p,...b.p,...c.p);K.push(a.k,b.k,c.k);T.push(a.t,b.t,c.t);};
 // rings: [x,y,z, half width, half height, tilt]; k: 0 body, 1..4 legs, 5 tail, 6 neck and head; t: how far out, or hair 2
 function loft(rows,n,kind,end=true){
  const ring=rows.map(([x,y,z,w,h,tilt=0,t=0])=>Array.from({length:n},(_,i)=>{const a=i/n*Math.PI*2+Math.PI/n,v=Math.cos(a)*h;return{p:[x+Math.sin(a)*w,y+v*Math.cos(tilt),z-v*Math.sin(tilt)],k:kind,t};}));
  for(let r=0;r<ring.length-1;r++)for(let i=0;i<n;i++){const j=(i+1)%n,a=ring[r][i],b=ring[r][j],c=ring[r+1][i],d=ring[r+1][j];tri(a,c,b);tri(b,c,d);}
  if(end)for(const [r,flip] of [[0,false],[ring.length-1,true]]){const c={p:rows[r].slice(0,3),k:kind,t:rows[r][6]||0};for(let i=0;i<n;i++){const a=ring[r][i],b=ring[r][(i+1)%n];flip?tri(c,b,a):tri(c,a,b);}}
 }
 loft([[0,-0.37,-1.19,0.08,0.13],[0,-0.385,-1.08,0.24,0.315],[0,-0.375,-0.82,0.33,0.425],[0,-0.2825,-0.48,0.285,0.3175],[0,-0.3825,-0.12,0.315,0.3525],[0,-0.4425,0.2,0.305,0.4325],[0,-0.39,0.46,0.25,0.47,.25],[0,-0.26,0.67,0.15,0.34,.5]],12,0);
 // The neck rises with a little arch, deep where it leaves the chest, slim behind the jaw, open at the throat.
 loft([[0,-.24,.44,.18,.40,.62],[0,.08,.70,.138,.31,.86],[0,.39,.90,.106,.235,1.02],[0,.66,1.05,.088,.185,.95],[0,.83,1.19,.083,.155,.58],[0,.87,1.33,.086,.14,.2]],9,6,false);
 loft([[0,.86,1.26,.070,.12,.1],[0,.84,1.41,.106,.155,-.22],[0,.70,1.57,.086,.118,-.58],[0,.54,1.71,.062,.084,-.72],[0,.44,1.80,.058,.068,-.70],[0,.39,1.845,.036,.040,-.6]],9,6);
 for(const s of[-1,1]){const e=(x,y,z)=>({p:[s*x,y,z],k:6,t:0});tri(e(.025,.98,1.30),e(.09,.96,1.28),e(.068,1.17,1.32));tri(e(.09,.96,1.28),e(.03,.98,1.21),e(.068,1.17,1.32));tri(e(.03,.98,1.21),e(.025,.98,1.30),e(.068,1.17,1.32));}
 // The mane: a soft, thick crest that falls to one side.
 {const m=[[0,.06,.24],[0,.27,.46],[0,.51,.69],[0,.77,.90],[0,.95,1.11],[0,1.0,1.33]].map(([x,y,z],i)=>[{p:[.01,y+.07,z-.03],k:6,t:2},{p:[.165-.012*i,y-.31+.03*i,z+.02],k:6,t:2},{p:[-.07,y-.05,z-.17],k:6,t:2.2}]);for(let i=0;i<5;i++)for(let j=0;j<3;j++){const a=m[i][j],b=m[i][(j+1)%3],c=m[i+1][j],d=m[i+1][(j+1)%3];tri(a,b,c);tri(b,d,c);}}
 // The legs of a horse in the air: the front ones folded and reaching, the hind ones trailing. Feathered hooves.
 for(const s of[-1,1]){
  const w=s*.15;
  loft([[w,-.42,.38,.155,.34,.2,0],[w,-.76,.50,.118,.20,.25,.2],[w,-.95,.69,.080,.100,.4,.4],[w*.95,-1.12,.88,.064,.074,1,.6],[w*.95,-1.40,.75,.044,.052,-.3,.8],[w*.95,-1.60,.62,.090,.098,-.4,.95],[w*.95,-1.74,.57,.074,.074,-.4,1]],5,s<0?1:2);
  loft([[w,-.42,-.80,.19,.38,.15,0],[w,-.78,-.79,.160,.27,-.15,.2],[w,-.98,-.99,.095,.135,-.7,.4],[w,-1.04,-1.22,.060,.074,-1,.6],[w,-1.34,-1.44,.044,.052,-.6,.8],[w,-1.54,-1.60,.090,.098,-.6,.95],[w,-1.66,-1.71,.074,.070,-.7,1]],5,s<0?3:4);
 }
 loft([[0,-.19,-1.02,.085,.10,1.1,2],[0,-.11,-1.34,.12,.125,1.35,2.3],[0,-.22,-1.78,.15,.15,1.2,2.6],[0,-.50,-2.24,.115,.12,1.0,2.9],[0,-.80,-2.62,.03,.03,1.0,3]],6,5);
 return{position:new Float32Array(P),normal:softNormals(P,K),kind:new Float32Array(K),along:new Float32Array(T),triangles:P.length/9};
}
/* Two wings, spread. side: which wing; along: 0 at the shoulder .. 1 at the tip; back: 0 front edge .. 1 the feather ends. */
export function buildHerdWings(){
 const P=[],S=[],A=[],B=[];
 // front edge from the shoulder over the wrist to the tip, and how long the feathers are behind each point
 const row=[[.05,-.10,.36,.80],[.55,.12,.50,1.02],[1.05,.17,.62,1.10],[1.55,.16,.66,1.12],[2.05,.12,.60,1.14],[2.50,.07,.46,.98]];
 for(const s of[-1,1]){
  const at=(q,b,lift=0)=>({p:[s*q[0],q[1]-.05*b+lift,q[2]-q[3]*b],a:q[0]/3.9,b}),tri=(a,b,c)=>{const f=s>0?[a,c,b]:[a,b,c];for(const v of f){P.push(...v.p);S.push(s);A.push(v.a);B.push(v.b);}};
  for(let i=0;i<row.length-1;i++){const a=row[i],b=row[i+1];for(const [u,v] of [[0,.4],[.4,1]]){tri(at(a,u),at(a,v),at(b,u));tri(at(b,u),at(a,v),at(b,v));}
   const m=[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,(a[3]+b[3])/2];tri(at(a,1),at(m,1.11),at(b,1));}   // the ends of the feathers, not a straight cut
  // The hand: seven long feathers with air between them, spread like fingers.
  for(let i=0;i<7;i++){const f=i/6,a0=mix(.10,1.30,f),L=mix(1.62,1.24,f),bx=mix(2.34,2.10,f),bz=mix(.46,-.30,f),dx=Math.cos(a0),dz=-Math.sin(a0),w=mix(.125,.17,f),nx=-dz*w,nz=dx*w,y=.06+.02*(6-i)/6,v=(x,yy,z,b)=>({p:[s*x,yy,z],a:x/3.9,b});
   const r0=v(bx-nx,y,bz-nz,.3+f*.5),r1=v(bx+nx,y,bz+nz,.3+f*.5),m0=v(bx+dx*L*.72-nx,y+.03,bz+dz*L*.72-nz,.7),m1=v(bx+dx*L*.72+nx*.8,y+.03,bz+dz*L*.72+nz*.8,.7),e=v(bx+dx*L,y+.08,bz+dz*L,1);tri(r0,r1,m0);tri(r1,m1,m0);tri(m0,m1,e);}
 }
 return{position:new Float32Array(P),side:new Float32Array(S),along:new Float32Array(A),back:new Float32Array(B),triangles:P.length/9};
}

const LIGHT=`uniform vec3 uSunDir,uSun,uSky,uGround,uHaze;uniform float uFog;
vec3 herdLight(vec3 base,vec3 n,vec3 view,float thin,float depth){float s=dot(n,uSunDir);vec3 c=base*(uSun*max(s,0.)+mix(uGround,uSky,n.y*.5+.5));
 c+=base*uSun*max(-s,0.)*thin*vec3(1.,.92,.80);              // light that comes through the feathers
 c+=uSun*.22*pow(1.-abs(dot(n,view)),3.)*max(dot(view,-uSunDir)*.5+.5,0.);
 return mix(c,uHaze,1.-exp(-uFog*uFog*depth*depth));}`;
const COMMON=`attribute vec4 iA;attribute vec4 iB;uniform float uTime;varying vec3 vN,vW;varying float vD,vK,vT;
vec3 turnIn(vec3 p){float b=iB.y;p.xy=mat2(cos(b),sin(b),-sin(b),cos(b))*p.xy;float q=iB.x;p.yz=mat2(cos(q),sin(q),-sin(q),cos(q))*p.yz;float h=iA.w;return vec3(p.x*cos(h)+p.z*sin(h),p.y,-p.x*sin(h)+p.z*cos(h));}`;
const BODY_V=COMMON+`attribute float kind;attribute float along;attribute vec3 iBody,iHair;varying vec3 vC,vP;
void main(){vec3 p=position;vP=position;float beat=iB.z,amp=iB.w;p.y+=sin(beat*6.2832+2.4)*.13*amp;
 if(kind>.5&&kind<4.5){float s=sin(uTime*1.7+kind*1.9+iA.x)*.10*along;p.z+=s;p.y+=abs(s)*.4;}
 if(kind>4.5&&kind<5.5){float u=max(along-2.,0.);p.x+=sin(uTime*2.1-u*3.+iA.z)*.16*u;p.y+=sin(uTime*1.6-u*2.6)*.10*u;}
 if(kind>5.5){float u=clamp((p.y+.2)*.9,0.,1.);p.y+=sin(beat*6.2832+.9)*.07*amp*u;p.z+=cos(uTime*.7+iA.x)*.03*u;}
 vK=kind;vT=along;vC=along>1.5?iHair:iBody;if(kind>.5&&kind<4.5)vC=mix(iBody,iBody*.72,along);
 vec3 w=turnIn(p)+iA.xyz;vW=w;vN=turnIn(normal);vec4 m=viewMatrix*vec4(w,1.);vD=-m.z;gl_Position=projectionMatrix*m;}`;
const BODY_F=LIGHT+`varying vec3 vN,vW,vC,vP;varying float vD,vK,vT;
void main(){vec3 v=normalize(cameraPosition-vW),f=normalize(cross(dFdx(vW),dFdy(vW)));if(dot(f,v)<0.)f=-f;vec3 n=normalize(vN);if(dot(n,v)<-.25)n=-n;n=normalize(mix(f,n,vT>1.5?.75:.96));
 vec3 c=vC;float hair=step(1.5,vT);
 if(hair<.5&&vK>5.5)c*=mix(1.,.52,smoothstep(1.60,1.80,vP.z));                       // a soft dark nose
 if(hair<.5&&vK<.5)c*=mix(.80,1.,smoothstep(-.80,-.45,vP.y));
 if(vK>.5&&vK<4.5)c=mix(c,vec3(.10,.09,.085),smoothstep(.975,.995,vT));                 // hooves
 if(hair>.5){float g=vK>5.5?(vP.z+vP.y*.8)*58.:vP.x*95.+sin(vP.z*3.)*2.;float w=1.-smoothstep(.5,2.4,fwidth(g));c*=.90+w*(.06*sin(g)+.05*sin(g*2.7+1.));}                               // strands
 gl_FragColor=vec4(herdLight(c,n,v,hair*.35,vD),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
/* The beat: the arm comes down first, the hand follows; on the way up the wing folds a little and the feathers open. */
const WING_V=COMMON+`attribute float side;attribute float along;attribute float back;attribute vec3 iBody;varying vec3 vC,vS;
void main(){vec3 p=position;float beat=iB.z*6.2832,amp=iB.w,u=along,x=abs(p.x);
 float arm=(.16+.55*amp*sin(beat)-.05*amp),hand=.62*amp*sin(beat-1.05)+.10;
 float inner=min(x,1.95),outer=max(x-1.95,0.),fold=amp*max(cos(beat),0.)*.42;
 float a2=arm+hand;vec2 q=vec2(cos(arm),sin(arm))*inner+vec2(cos(a2),sin(a2))*outer*(1.-fold*.25);
 float y=p.y*cos(arm);p.x=side*(q.x+.02);p.y=q.y+y+sin(beat*1.+2.4)*0.+sin(iB.z*6.2832+2.4)*.13*amp;
 p.y+=back*back*(.10*(1.-amp)+.22*amp*cos(beat+.5))*(.4+u);                   // the feathers give way to the air
 p.z-=fold*outer*.55+.05*u;
 vK=back;vT=u;vC=iBody;vec3 w=turnIn(p)+iA.xyz;vW=w;float an=mix(arm,a2,smoothstep(1.55,2.4,x));vN=turnIn(normalize(vec3(-side*sin(an),cos(an),(back-.35)*.42)));vS=turnIn(vec3(side*cos(an),sin(an),0.));vec4 m=viewMatrix*vec4(w,1.);vD=-m.z;gl_Position=projectionMatrix*m;}`;
const WING_F=LIGHT+`varying vec3 vN,vW,vC,vS;varying float vD,vK,vT;
void main(){vec3 v=normalize(cameraPosition-vW),n=normalize(vN);if(dot(n,v)<0.)n=-n;
 // three rows of feathers, each lying on the next; the lines fade away before they could flicker
 float r=vK<.26?0.:vK<.52?1.:2.,q=(vK-(r<.5?0.:r<1.5?.26:.52))/(r<.5?.26:r<1.5?.26:.48),k=vT*(r<.5?46.:r<1.5?36.:27.)+r*.5,a=abs(fract(k)-.5)*2.,seen=1.-smoothstep(.25,.9,fwidth(k)),tip=smoothstep(.62,1.,vT);
 float edge=smoothstep(.55,1.,a)*.09*seen+smoothstep(.70,1.,q+.16*a)*.13*step(r,1.5);vec3 base=vC*(1.-edge)*mix(1.,.82,tip*vK);n=normalize(n+(fract(k)-.5)*.14*seen*vS);
 gl_FragColor=vec4(herdLight(base,n,v,.46*smoothstep(.15,.8,vK),vD),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;

/* ---- the herd --------------------------------------------------------------------------------------------- */
export function createSkyHerd(G,{count=7,seed=3,nearBody=null,places=HERD_PLACES,freeAt=FREE_PLACE}={}){
 const THREE=G.THREE,N=Math.max(1,Math.min(places.length,count|0));
 let r=(Math.abs(seed)|0)*7919+1;const rnd=()=>{r=r*48271%2147483647;return r/2147483647;};
 const birds=Array.from({length:N},(_,i)=>({i,x:0,y:0,z:0,h:0,pitch:0,bank:0,beat:rnd(),amp:.7,work:.5,strokes:2+Math.floor(rnd()*3),rest:rnd()*3,hz:.50+rnd()*.12,w1:rnd()*6.28,w2:rnd()*6.28,ready:false,near:null,scale:1}));
 let made=null,shown=true,path=null,follow=null,dip=null,time=0,speed=8,asked=false,disposed=false;
 const trail=[];                                   // where the lead has been: the others fly the same way a little later
 const lead={x:0,y:0,z:0,heading:0,vy:0,turn:0},free={x:0,y:0,z:0,heading:0};
 const tmp=THREE?{c:null}:null;
 function make(){
  if(made||!THREE)return;asked=true;
  const inst=(n,s)=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(N*s),s);a.setUsage(THREE.DynamicDrawUsage);return a;},iA=inst(N,4),iB=inst(N,4),col=list=>{const a=new Float32Array(N*3),c=new THREE.Color();for(let i=0;i<N;i++){c.set(list[i%list.length]);c.toArray(a,i*3);}return new THREE.InstancedBufferAttribute(a,3);};
  const iBody=col(COATS),iHair=col(HAIR),uniforms={uTime:{value:0},uSunDir:{value:new THREE.Vector3(.4,.7,.5).normalize()},uSun:{value:new THREE.Color(1.6,1.45,1.2)},uSky:{value:new THREE.Color(.55,.62,.75)},uGround:{value:new THREE.Color(.28,.28,.22)},uHaze:{value:new THREE.Color(.7,.8,.9)},uFog:{value:.00125}};
  const geo=(d,extra)=>{const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(d.position,3));for(const [k,v] of Object.entries(extra))g.setAttribute(k,new THREE.BufferAttribute(v,1));g.setAttribute('iA',iA);g.setAttribute('iB',iB);g.setAttribute('iBody',iBody);g.setAttribute('iHair',iHair);g.instanceCount=N;if(d.normal)g.setAttribute('normal',new THREE.BufferAttribute(d.normal,3));return g;};
  const b=buildHerdBody(),w=buildHerdWings(),mat=(v,f,side)=>new THREE.ShaderMaterial({vertexShader:v,fragmentShader:f,uniforms,side,toneMapped:true});
  const body=new THREE.Mesh(geo(b,{kind:b.kind,along:b.along}),mat(BODY_V,BODY_F,THREE.DoubleSide)),wing=new THREE.Mesh(geo(w,{side:w.side,along:w.along,back:w.back}),mat(WING_V,WING_F,THREE.DoubleSide));
  body.name='Sky herd | bodies';wing.name='Sky herd | wings';const group=new THREE.Group();group.name='Sky herd';group.userData.sky=true;
  for(const m of[body,wing]){m.frustumCulled=false;m.castShadow=m.receiveShadow=false;group.add(m);}
  G.scene.add(group);made={group,body,wing,iA,iB,uniforms,triangles:(b.triangles+w.triangles)*N,lights:null};
 }
 function light(){
  if(!made)return;const u=made.uniforms,S=G.scene,L=made.lights||(made.lights={sun:S.children.find(o=>o.isDirectionalLight),hemi:S.children.find(o=>o.isHemisphereLight)}),k=.32;
  if(L.sun){u.uSunDir.value.copy(L.sun.position).sub(L.sun.target.position).normalize();u.uSun.value.copy(L.sun.color).multiplyScalar(L.sun.intensity*k);}
  if(L.hemi){u.uSky.value.copy(L.hemi.color).multiplyScalar(L.hemi.intensity*k*1.15);u.uGround.value.copy(L.hemi.groundColor).multiplyScalar(L.hemi.intensity*k);}
  if(S.fog){u.uHaze.value.copy(S.fog.color);u.uFog.value=S.fog.density??.0012;}
 }
 // -- the way of the lead -------------------------------------------------------------------------------------
 function spline(points){ // even speed along a soft curve
  const p=points.map(q=>[q.x,q.y,q.z]),at=(i,t)=>{const g=j=>p[Math.max(0,Math.min(p.length-1,j))],a=g(i-1),b=g(i),c=g(i+1),d=g(i+2);return[0,1,2].map(k=>.5*(2*b[k]+(c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(3*b[k]-a[k]-3*c[k]+d[k])*t*t*t));};
  const table=[{s:0,v:at(0,0)}];for(let i=0;i<p.length-1;i++)for(let j=1;j<=24;j++){const v=at(i,j/24),b=table.at(-1);table.push({s:b.s+Math.hypot(v[0]-b.v[0],v[1]-b.v[1],v[2]-b.v[2]),v});}
  const length=table.at(-1).s;return{length,at(s){s=clamp(s,0,length);let lo=0,hi=table.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(table[m].s<=s)lo=m;else hi=m;}const a=table[lo],b=table[hi],t=(s-a.s)/Math.max(1e-6,b.s-a.s);return{x:mix(a.v[0],b.v[0],t),y:mix(a.v[1],b.v[1],t),z:mix(a.v[2],b.v[2],t)};}};
 }
 function end(way){const p=path;path=null;p?.resolve(way);}
 function setLead(x,y,z,dt,heading=null){
  const dx=x-lead.x,dz=z-lead.z,d=Math.hypot(dx,dz),was=lead.heading;
  if(heading!=null)lead.heading=heading;else if(d>1e-4)lead.heading=Math.atan2(dx,dz);
  if(dt>0){speed=mix(speed,clamp(d/dt,0,40),1-Math.exp(-3*dt));lead.vy=mix(lead.vy,clamp((y-lead.y)/dt,-12,12),1-Math.exp(-3*dt));lead.turn=mix(lead.turn,clamp(wrap(lead.heading-was)/dt,-2,2),1-Math.exp(-3*dt));}
  lead.x=x;lead.y=y;lead.z=z;
 }
 const last=()=>trail[trail.length-1];
 function lay(){const b=last();if(!b||Math.hypot(lead.x-b.x,lead.z-b.z)>.8)trail.push({x:lead.x,y:lead.y,z:lead.z,h:lead.heading});if(trail.length>90)trail.shift();}
 function behind(d){ // the place d metres back on the way of the lead
  let x=lead.x,y=lead.y,z=lead.z,h=lead.heading;
  for(let i=trail.length-1;i>=0&&d>0;i--){const q=trail[i],l=Math.hypot(q.x-x,q.z-z);if(l>=d){const t=d/l;return{x:mix(x,q.x,t),y:mix(y,q.y,t),z:mix(z,q.z,t),h:h+wrap(q.h-h)*t};}d-=l;x=q.x;y=q.y;z=q.z;h=q.h;}
  return{x:x-Math.sin(h)*d,y,z:z-Math.cos(h)*d,h};
 }
 function place(slot,sway=0,w1=0,w2=0){ // slot: behind, right, up
  const b=behind(-slot[0]),right=slot[1]+Math.sin(time*.31+w1)*.9*sway,up=slot[2]+Math.sin(time*.43+w2)*.55*sway;
  return{x:b.x-Math.cos(b.h)*right,y:b.y+up,z:b.z+Math.sin(b.h)*right,h:b.h};
 }
 function start(){make();trail.length=0;for(const b of birds)b.ready=false;show(true);}
 function stop(b){if(b.near){b.near.body?.show?.(false);b.near=null;}}
 function show(on){shown=!!on;if(made)made.group.visible=shown&&!!(path||follow);if(!shown)for(const b of birds)stop(b);}

 const herd={
  pass({from,via=[],to,seconds=26}={}){
   end('cancelled');follow=null;if(disposed||!from||!to)return Promise.resolve('cancelled');
   const line=spline([from,...via,to]);start();const a=line.at(0),b=line.at(.5);lead.x=a.x;lead.y=a.y;lead.z=a.z;lead.heading=Math.atan2(b.x-a.x,b.z-a.z);speed=line.length/seconds;
   return new Promise(resolve=>{path={resolve,line,t:0,seconds:Math.max(.1,seconds),at:t=>line.at(t/Math.max(.1,seconds)*line.length)};if(made)made.group.visible=shown;});
  },
  circle({x=0,z=0,r=40,y=50,seconds=30,from=0}={}){
   end('cancelled');follow=null;if(disposed)return Promise.resolve('cancelled');
   start();const w=6.5/Math.max(8,r)*1.35,at=t=>({x:x+Math.sin(from+w*t)*r,y:typeof y==='function'?y(t):y,z:z+Math.cos(from+w*t)*r}),a=at(0);lead.x=a.x;lead.y=a.y;lead.z=a.z;lead.heading=from+Math.PI/2;speed=w*r;
   return new Promise(resolve=>{path={resolve,t:0,seconds,at};if(made)made.group.visible=shown;});
  },
  follow(fn){end('cancelled');if(typeof fn!=='function'){follow=null;if(made)made.group.visible=false;return;}start();follow=fn;const p=fn(0);lead.x=p.x;lead.y=p.y;lead.z=p.z;lead.heading=p.heading||0;speed=p.speed||8;if(made)made.group.visible=shown;},
  /* Only the white mare comes down to this point and goes up to the others again. */
  dipLead(point,seconds=9){dip?.resolve('cancelled');dip=null;if(!point||!(path||follow))return Promise.resolve('cancelled');return new Promise(resolve=>{dip={point:{...point},seconds:Math.max(2,seconds),t:0,resolve};});},
  get lead(){return{x:birds[0].x,y:birds[0].y,z:birds[0].z,heading:birds[0].h};},
  get freePlace(){return{...free};},
  get flying(){return!!(path||follow);},get speed(){return speed;},
  member:i=>{const b=birds[i];return b?{x:b.x,y:b.y,z:b.z,heading:b.h,pitch:b.pitch,bank:b.bank,beat:b.beat,amp:b.amp}:null;},
  show,
  update(dt,t){
   dt=clamp(Number(dt)||0,0,.25);if(disposed||!(path||follow))return;time+=dt;
   if(path){path.t+=dt;const p=path.at(Math.min(path.t,path.seconds));setLead(p.x,p.y,p.z,dt);if(path.t>=path.seconds){const p2=path;path=null;if(made)made.group.visible=false;for(const b of birds)stop(b);dip?.resolve('cancelled');dip=null;p2.resolve('done');return;}}
   else{const p=follow(time);if(p)setLead(p.x,p.y,p.z,dt,p.heading);}
   lay();
   const f=place(freeAt);free.x=f.x;free.y=f.y;free.z=f.z;free.heading=f.h;
   let down=0;if(dip){dip.t+=dt;const u=dip.t/dip.seconds;down=ease(u/.42)*(1-ease((u-.58)/.42));if(u>=1){const d=dip;dip=null;d.resolve('done');}}
   const cam=G.camera?.position,near=[];
   for(const b of birds){
    const s=places[b.i],p=place(s,b.i?1:.25,b.w1,b.w2);
    if(b.i===0&&dip&&down>0){p.x=mix(p.x,dip.point.x,down);p.y=mix(p.y,dip.point.y,down);p.z=mix(p.z,dip.point.z,down);}
    if(!b.ready){Object.assign(b,{x:p.x,y:p.y,z:p.z,h:p.h,ready:true});}
    const ox=b.x,oy=b.y,oz=b.z,k=1-Math.exp(-(b.i?2.6:9)*dt);b.x=mix(b.x,p.x,k);b.y=mix(b.y,p.y,k);b.z=mix(b.z,p.z,k);
    const vx=dt>0?(b.x-ox)/dt:0,vz=dt>0?(b.z-oz)/dt:0,vy=dt>0?(b.y-oy)/dt:0,go=Math.hypot(vx,vz),want=go>.8?Math.atan2(vx,vz):p.h,dh=clamp(wrap(want-b.h)*3,-1.6,1.6);b.h+=dh*dt;
    b.bank=mix(b.bank,clamp(dh*.62,-.62,.62),1-Math.exp(-2.4*dt));b.pitch=mix(b.pitch,clamp(-Math.atan2(vy,Math.max(4,go))*.8,-.5,.45),1-Math.exp(-2.4*dt));
    // A few heavy strokes and a long glide; climbing is worked for, sinking is all glide.
    const climb=vy>.8,sink=vy<-1.1;if(climb)b.strokes=Math.max(b.strokes,1);if(sink)b.strokes=0;
    if(b.strokes>0||b.beat>.03&&b.beat<.97&&b.amp>.15){b.beat+=dt*b.hz*(climb?1.35:1);if(b.beat>=1){b.beat%=1;b.strokes--;if(b.strokes<=0)b.rest=2.2+rnd()*3.4;}}
    else{b.rest-=dt;if(b.rest<=0&&!sink)b.strokes=2+Math.floor(rnd()*4);}
    b.amp=mix(b.amp,b.strokes>0?(climb?1:.8):0,1-Math.exp(-(b.strokes>0?3:1.6)*dt));
    if(nearBody&&cam){const d=Math.hypot(b.x-cam.x,b.y-cam.y,b.z-cam.z);if(d<(b.near?52:45))near.push([d,b]);else stop(b);}
   }
   if(nearBody){near.sort((a,b)=>a[0]-b[0]);let used=0;near.forEach(([,b])=>{if(used>=3){stop(b);return;}
    if(!b.near){const body=b.body||(b.body=nearBody(b.i)||null);if(body)b.near={body};}if(b.near)used++;   // once made she is kept and comes back
    const q=b.near?.body;if(q&&q.ready!==false){if(!b.near.on){b.near.on=true;q.show?.(true);}const s={x:b.x,y:b.y,z:b.z,heading:b.h,pitch:b.pitch,bank:b.bank,speed,vy:lead.vy,beating:b.strokes>0};if(q.setFlight)q.setFlight(s,dt,t);else{q.pos?.set?.(b.x,b.y,b.z);q.heading=b.h;}}});}
   if(!made)return;
   const A=made.iA.array,B=made.iB.array;
   for(const b of birds){const i=b.i*4,gone=b.near?.on;A[i]=b.x;A[i+1]=gone?-900:b.y;A[i+2]=b.z;A[i+3]=b.h;B[i]=b.pitch;B[i+1]=-b.bank;B[i+2]=b.beat;B[i+3]=b.amp;}
   made.iA.needsUpdate=made.iB.needsUpdate=true;made.uniforms.uTime.value=time;light();
  },
  snapshot:()=>({made:asked,flying:!!(path||follow),shown,count:N,drawCalls:made&&made.group.visible?2:0,triangles:made?made.triangles:0,lead:{x:+lead.x.toFixed(1),y:+lead.y.toFixed(1),z:+lead.z.toFixed(1)},dip:!!dip,near:birds.filter(b=>b.near?.on).length}),
  dispose(){if(disposed)return;disposed=true;end('cancelled');dip?.resolve('cancelled');dip=null;follow=null;for(const b of birds){b.body?.dispose?.();b.near=b.body=null;}if(made){G.scene.remove(made.group);for(const m of[made.body,made.wing]){m.geometry.dispose();m.material.dispose();}made=null;}}
 };
 return herd;
}
