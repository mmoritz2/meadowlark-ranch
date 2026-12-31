/* What the flying school draws in the air: rings of light with a wisp of cloud round them, the seeds that show the way,
 * columns of warm wind with leaves, seeds and circling birds in them, the soft spot below you, and the place to land.
 *
 * It should look like weather, not like a toy: the light of a ring is as thin as the halo round the sun, the cloud is
 * lit by the real sun of the game, and everything pales with the haze. At most eleven draw calls in all, and nothing
 * exists before a flight begins. All pictures are drawn here. */
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,MAX=16;
const OUT='\n #include <tonemapping_fragment>\n #include <colorspace_fragment>\n';
const LIT='uniform vec3 uSunDir,uSun,uSky,uGround,uHaze;uniform float uFog,uTime,uNight,uGold;';
const FOG='float hazeAt(float d){return 1.-exp(-uFog*uFog*d*d);}vec3 soft(vec3 c){return mix(vec3(dot(c,vec3(.30,.59,.11))),c,.38);}';

/* ---- small pictures --------------------------------------------------------------------------------------- */
function seeded(n){let r=n*7919+1;return()=>{r=r*48271%2147483647;return r/2147483647;};}
function puffTexture(THREE){ // a wisp of cloud: soft lumps, frayed at the rim. r: how much cloud
 const N=128,d=new Uint8Array(N*N*4),h=(x,y)=>{const v=Math.sin(x*127.1+y*311.7)*43758.5453;return v-Math.floor(v);},n2=(x,y)=>{const ix=Math.floor(x),iy=Math.floor(y),u=x-ix,v=y-iy,a=u*u*(3-2*u),b=v*v*(3-2*v);return mix(mix(h(ix,iy),h(ix+1,iy),a),mix(h(ix,iy+1),h(ix+1,iy+1),a),b);},fbm=(x,y)=>{let s=0,w=.5;for(let i=0;i<5;i++){s+=n2(x,y)*w;x=x*2.03+7.1;y=y*2.03+3.7;w*=.5;}return s;};
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=(i+.5)/N*2-1,y=(j+.5)/N*2-1,r=Math.hypot(x*.96,y*1.02),f=fbm(x*1.5+5,y*2.2+9),v=clamp((1-r)*1.25+(f-.5)*1.25-.20),e=clamp((1-Math.hypot(x,y))*2.2),k=(j*N+i)*4;d[k]=d[k+1]=d[k+2]=255*clamp(v*v*(3-2*v)*e);d[k+3]=255;}
 const t=new THREE.DataTexture(d,N,N);t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;
}
function driftTexture(THREE){ // four small things that a warm wind carries: a dandelion seed, a golden leaf, a green leaf, a bit of down
 const S=128,cv=document.createElement('canvas');cv.width=cv.height=S*2;const c=cv.getContext('2d'),R=seeded(5);
 c.save();c.translate(S/2,S/2);c.strokeStyle='rgba(255,252,240,.95)';c.lineWidth=2;c.beginPath();c.moveTo(0,2);c.lineTo(0,46);c.stroke();c.lineWidth=1.3;for(let i=0;i<34;i++){const a=-Math.PI/2+(R()-.5)*2.7,l=34+R()*14;c.globalAlpha=.55+R()*.4;c.beginPath();c.moveTo(0,2);c.quadraticCurveTo(Math.cos(a)*l*.5,Math.sin(a)*l*.6,Math.cos(a)*l,Math.sin(a)*l*.9);c.stroke();}c.globalAlpha=1;c.fillStyle='#8d7444';c.beginPath();c.ellipse(0,48,3,8,0,0,7);c.fill();c.restore();
 const leaf=(ox,oy,a,b,vein)=>{c.save();c.translate(ox+S/2,oy+S/2);c.rotate(.5);const g=c.createLinearGradient(-20,-50,24,50);g.addColorStop(0,a);g.addColorStop(1,b);c.fillStyle=g;c.beginPath();c.moveTo(0,-54);c.bezierCurveTo(34,-28,30,20,0,48);c.bezierCurveTo(-30,20,-34,-28,0,-54);c.fill();c.strokeStyle=vein;c.lineWidth=2;c.beginPath();c.moveTo(0,-50);c.lineTo(0,60);for(let i=-3;i<4;i++){c.moveTo(0,i*12+8);c.lineTo(18-Math.abs(i)*3,i*12-6);c.moveTo(0,i*12+8);c.lineTo(-18+Math.abs(i)*3,i*12-6);}c.globalAlpha=.6;c.stroke();c.restore();};
 leaf(S,0,'#e2b45a','#b8742c','#7c4c1d');leaf(0,S,'#9fae5c','#6d8038','#4d5a26');
 c.save();c.translate(S*1.5,S*1.5);c.rotate(-.6);for(let i=0;i<120;i++){const t=R(),s=R()<.5?-1:1,l=(1-Math.pow(Math.abs(t*2-1),2.4))*26+4;c.strokeStyle='rgba(255,255,252,'+(.25+R()*.4)+')';c.lineWidth=1.6;c.beginPath();c.moveTo(0,-46+t*84);c.quadraticCurveTo(s*l*.6,-50+t*84,s*l,-40+t*84+R()*8);c.stroke();}c.strokeStyle='#efe9db';c.lineWidth=2;c.beginPath();c.moveTo(0,-46);c.lineTo(0,54);c.stroke();c.restore();
 const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=2;return t;
}

/* ---- shaders ---------------------------------------------------------------------------------------------- */
const RINGV=`uniform vec4 uC[${MAX}],uR[${MAX}],uS[${MAX}];`; // centre + yaw, (r, flat, -, -), (alive, bright, gone 0..1, warm)
const CLOUD_V=LIT+RINGV+`attribute vec4 aP;attribute vec4 aQ;varying vec2 vU,vL;varying float vA,vD,vS,vG;
void main(){int i=int(aP.x+.5);vec4 c=uC[i],s=uS[i];float r=uR[i].x,gone=s.z,a=aP.y+uTime*.035*(aP.z>.5?1.:.55);
 float R=r+.14+aQ.x*.36+gone*(1.6+aQ.y*2.2)+sin(uTime*.5+aP.y*5.)*.05;vec3 side=vec3(cos(c.w),0.,-sin(c.w)),fwd=vec3(sin(c.w),0.,cos(c.w));
 vec3 p=c.xyz+(side*cos(a)+vec3(0.,1.,0.)*sin(a))*R+fwd*((aQ.y-.5)*.55+gone*aQ.z*1.6);
 vec4 v=viewMatrix*vec4(p,1.);float size=(.74+aQ.w*.62)*(1.+gone*.9)*mix(.82,1.12,clamp((r-2.5)/2.,0.,1.)),spin=aQ.z*6.283+uTime*.05*(aQ.x-.5);
 // lie along the ring, so the wisps read as one band
 vec4 q=viewMatrix*vec4((-side*sin(a)+vec3(0.,1.,0.)*cos(a)),0.);float along=atan(q.y,q.x)+(aQ.z-.5)*.22;vec2 k=position.xy*vec2(2.7,.86);float C=cos(along),S=sin(along);
 v.xy+=vec2(k.x*C-k.y*S,k.x*S+k.y*C)*size;vec3 L=(viewMatrix*vec4(uSunDir,0.)).xyz;vL=vec2(L.x*C+L.y*S,-L.x*S+L.y*C)/max(.35,length(L));vG=max(0.,-L.z);
 vU=position.xy+.5;vD=-v.z;vS=s.y;vA=s.x*(1.-gone)*(1.-gone)*smoothstep(1.,3.6,vD)*(.55+.45*aQ.y);if(s.x<.01)v.z=9.;gl_Position=projectionMatrix*v;}`;
const CLOUD_F=LIT+FOG+`uniform sampler2D uMap;varying vec2 vU,vL;varying float vA,vD,vS,vG;
void main(){float d=texture2D(uMap,vU).r;if(d*vA<.004)discard;float e=texture2D(uMap,vU+vL*.10).r;float lit=clamp(.52+(d-e)*1.3,0.,1.);
 vec3 sun=soft(uSun),c=mix(uSky*.95+uGround*.12,sun*.78+uSky*.62,lit)+sun*vG*.30*(1.-d);
 c=mix(c,c*vec3(1.08,.80,.46),uGold*.8);c+=vec3(1.,.93,.80)*(.05+.07*uNight)*vS*d;                                    // its own light on its own cloud
 c/=1.+max(max(c.r,max(c.g,c.b))-.75,0.)*.8;                                   // cloud, never a flame
 c=mix(c,uHaze,hazeAt(vD)*.45);float g=texture2D(uMap,fract(vU*vec2(1.9,1.3)+.23)).r,near=1.-smoothstep(5.,26.,vD);d*=mix(1.,.30+1.1*g,near*.75);gl_FragColor=vec4(c,clamp(d*vA,0.,1.)*mix(.40,.68,vS)*mix(1.,.72,near));`+OUT+'}';
const LINE_V=LIT+RINGV+`uniform vec2 uView;varying float vC,vA,vD,vT,vB,vW;
void main(){int i=int(position.z+.5);vec4 c=uC[i],s=uS[i];float r=uR[i].x+s.z*1.5,a=position.x;vec3 side=vec3(cos(c.w),0.,-sin(c.w)),out1=side*cos(a)+vec3(0.,1.,0.)*sin(a),tang=-side*sin(a)+vec3(0.,1.,0.)*cos(a);
 vec3 p=c.xyz+out1*r,to=cameraPosition-p;float d=length(to);vec3 w=normalize(cross(tang,to/d)+out1*.02);if(dot(w,out1)<0.)w=-w;
 float px=d*uView.x,wide=max(.58+.14*s.y,px*9.);p+=w*position.y*wide;vW=wide/max(px,1e-5);vC=position.y;vT=a;vD=d;vB=s.y;vA=s.x*(1.-s.z)*smoothstep(.6,2.6,d);
 vec4 v=viewMatrix*vec4(p,1.);if(s.x<.01)v.z=9.;gl_Position=projectionMatrix*v;}`;
const LINE_F=LIT+FOG+`varying float vC,vA,vD,vT,vB,vW;
float at(float c,float w){float q=(vC-c)/w;return exp(-q*q);}
void main(){float x=abs(vC),q=vC*max(4.6,min(vW*.16,13.)),core=exp(-q*q);
 float run=.72+.28*sin(vT*3.+uTime*.9)*sin(vT*5.-uTime*.6),glint=pow(.5+.5*sin(vT-uTime*.7),24.);
 // like the ring round the sun: a breath of red inside, a breath of blue outside, and the darker air within it
 vec3 tint=1.+(at(-.17,.12)*vec3(.10,-.10,-.26)+at(.05,.13)*vec3(.04,.05,-.10)+at(.26,.17)*vec3(-.20,-.03,.12))*(1.-.4*uNight);
 vec3 lamp=(soft(uSun)*.42+uSky*.70)*(1.-uNight)+vec3(.92,.88,.78)*(.42+.03*uNight);
 vec3 c=lamp*tint*(1.+.45*vB*core+glint*vB*.7);c=mix(c,mix(vec3(.90,.27,.01),vec3(1.,.56,.07),core)*(.86+.34*vB+glint*vB*.5)*(1.-.35*uNight),uGold);float o=(vC-.08);
 float far=smoothstep(6.,34.,vD),light=clamp(core*(.22+.36*vB+.16*vB*far)*run+exp(-o*o*mix(16.,9.,far))*(1.-x)*(.09+.17*vB+.18*vB*far)+glint*vB*.25*core,0.,1.);
 float dark=at(-.46,.25)*(1.-x)*(.40+.45*vB)*(1.-.7*uNight)*(1.-light)*(.12+.88*far),a=light+dark;
 c=(c*light+(uSky*.24+uGround*.08)*dark)/max(a,.0001);a=mix(a,min(1.,a*1.7+core*.25),uGold);
 a*=vA*(1.-hazeAt(vD)*.30)*(1.-.14*uNight);gl_FragColor=vec4(c,clamp(a,0.,1.));`+OUT+'}';
const DRIFT_V=LIT+`uniform vec2 uView;uniform vec3 uP[4];uniform float uWay;attribute vec4 aL;attribute vec4 aS;attribute vec4 aM;varying vec2 vU;varying float vA,vD,vF;
vec3 bez(float t){float u=1.-t;return uP[0]*u*u*u+uP[1]*3.*u*u*t+uP[2]*3.*u*t*t+uP[3]*t*t*t;}
void main(){vec3 p;float alpha,size=aM.y,turn;
 if(aM.z<.5){                                   // in a warm wind: up and round, close to the middle fast, at the rim slow
  float u=fract(aS.x+uTime*aS.y),q=aS.z,R=aL.w*(.14+.80*sqrt(q))*mix(1.,.78,u),a=aS.w*6.283+uTime*(1.15-.62*q)+u*2.4;
  p=aL.xyz+vec3(sin(a)*R,u*aM.w,cos(a)*R)+vec3(sin(uTime*1.3+aS.w*40.),0.,cos(uTime*1.1+aS.x*40.))*.22;alpha=smoothstep(0.,.05,u)*(1.-smoothstep(.80,1.,u));turn=aS.w*6.283+uTime*(aS.z-.5)*2.6;
 }else{                                          // on the way to the next ring
  float u=fract(aS.x+uTime*.13);p=bez(u);float a=aS.w*6.283+uTime*1.1+u*7.;p+=vec3(sin(a),cos(a*.8)*.8,cos(a))*(.18+.55*aS.z)*(1.-.55*u);alpha=uWay*smoothstep(0.,.14,u)*(1.-smoothstep(.90,1.,u));turn=sin(uTime*.9+aS.w*9.)*.5;
 }
 vec4 v=viewMatrix*vec4(p,1.);vD=-v.z;float px=vD*uView.x;size=max(size,px*mix(2.6,3.4,step(.5,aM.z)));float flip=aM.x<.5||aM.x>2.5?1.:.35+.65*abs(cos(uTime*1.9+aS.w*20.)),C=cos(turn),S=sin(turn);vec2 k=vec2(position.x*flip,position.y)*size;
 v.xy+=vec2(k.x*C-k.y*S,k.x*S+k.y*C);float kind=aM.x;vU=(position.xy+.5)*.5+vec2(mod(kind,2.)*.5,1.-.5*(floor(kind*.5)+1.));vA=alpha*smoothstep(1.2,3.4,vD)*(1.-smoothstep(150.,260.,vD));vF=kind;gl_Position=projectionMatrix*v;}`;
const DRIFT_F=LIT+FOG+`uniform sampler2D uMap;varying vec2 vU;varying float vA,vD,vF;
void main(){vec4 t=texture2D(uMap,vU);float a=t.a*vA;if(a<.02)discard;vec3 light=uSun*.85+uSky*.9+vec3(.20,.18,.14)*uNight;vec3 c=t.rgb*light*(vF<.5||vF>2.5?1.25:1.);c=mix(c,uHaze,hazeAt(vD)*.7);gl_FragColor=vec4(c,a);`+OUT+'}';
const BIRD_V=LIT+`attribute float w;attribute vec4 aL;attribute vec4 aS;varying vec3 vW;varying float vD,vK;
void main(){float t=uTime*.42/(.5+aS.y)+aS.x*6.283,R=aL.w*(.55+.6*aS.y),u=fract(aS.z+uTime*.012);vec3 p=position;float flap=smoothstep(.86,1.,sin(uTime*.7+aS.x*30.))*sin(uTime*7.+aS.x*9.),x=abs(p.x);p.y+=x*(.16+.42*flap);p.x*=1.-.10*abs(flap);
 float b=-.42;p.xy=mat2(cos(b),sin(b),-sin(b),cos(b))*p.xy;p*=1.12;float h=t+1.5708;p=vec3(p.x*cos(h)+p.z*sin(h),p.y,-p.x*sin(h)+p.z*cos(h));
 p+=aL.xyz+vec3(sin(t)*R,aS.w*(.52+.42*u),cos(t)*R);vW=p;vK=w;vec4 v=viewMatrix*vec4(p,1.);vD=-v.z;gl_Position=projectionMatrix*v;}`;
const BIRD_F=LIT+FOG+`varying vec3 vW;varying float vD,vK;
void main(){vec3 n=normalize(cross(dFdx(vW),dFdy(vW))),e=normalize(cameraPosition-vW);if(dot(n,e)<0.)n=-n;vec3 b=mix(vec3(.12,.085,.06),vec3(.34,.27,.20),smoothstep(.2,.8,fract(vK)*step(vK,1.5)));vec3 c=b*(uSun*max(dot(n,uSunDir),0.)+uSky*(.6+.4*n.y)+uGround*.3)+b*uSun*.35*max(-dot(n,uSunDir),0.);gl_FragColor=vec4(mix(c,uHaze,hazeAt(vD)),1.);`+OUT+'}';
const SPOT_V='varying vec2 vU;varying float vD;void main(){vU=uv;vec4 v=viewMatrix*vec4(position,1.);vD=-v.z;gl_Position=projectionMatrix*v;gl_Position.z-=.0006*gl_Position.w;}';
const SPOT_F='uniform vec3 uShape;uniform float uNight;varying vec2 vU;varying float vD;void main(){float r=length(vU);float dark=(1.-smoothstep(uShape.x*.35,uShape.x,r))*uShape.y,ring=smoothstep(.055,.0,abs(r-.80))*uShape.z;vec3 c=mix(vec3(.015,.02,.03),vec3(.95,.92,.80)*(1.-.55*uNight),ring/max(ring+dark,.001));gl_FragColor=vec4(c,clamp(dark+ring,0.,.85));'+OUT+'}';
const PLACE_V=LIT+'uniform vec2 uView;attribute float a;attribute vec3 aOut;varying float vC,vD,vT;void main(){float d=length(cameraPosition-position),px=d*uView.x,w=max(.62,px*6.);vec3 p=position+aOut*uv.y*w+vec3(0.,uv.y*uv.y*.1,0.);vC=uv.y;vT=a;vD=d;vec4 v=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_Position.z-=.0010*gl_Position.w;}';
const PLACE_F=LIT+FOG+`uniform float uOn;varying float vC,vD,vT;void main(){float x=abs(vC),core=exp(-x*x*34.),halo=exp(-x*x*4.5)*(1.-x);float run=.75+.25*sin(vT*4.-uTime*.8);vec3 lamp=(soft(uSun)*.45+uSky*.72)*(1.-uNight)+vec3(.98,.90,.74)*(.45+.25*uNight);gl_FragColor=vec4(lamp*mix(vec3(1.,.90,.76),vec3(1.,.98,.92),core)*(1.+core*.45),clamp((core*.9*run+halo*.30)*uOn,0.,1.)*(1.-hazeAt(vD)*.3));`+OUT+'}';
/* Where a warm wind leaves the ground the grass lies down in a slow whirl; on water it draws fine rings. */
const FOOT_V='attribute vec3 aF;varying vec3 vF;varying float vD;void main(){vF=aF;vec4 v=viewMatrix*vec4(position,1.);vD=-v.z;gl_Position=projectionMatrix*v;gl_Position.z-=.0005*gl_Position.w;}';
const FOOT_F=LIT+FOG+`varying vec3 vF;varying float vD;float h1(float n){return fract(sin(n*91.7)*4375.5);}float streak(float x,float n){x*=n;float i=floor(x),f=fract(x);return mix(h1(i),h1(mod(i+1.,n)),f*f*(3.-2.*f));}
void main(){float r=length(vF.xy),a=atan(vF.x,vF.y);if(r>1.)discard;float edge=smoothstep(1.,.72,r)*smoothstep(.04,.20,r),s;vec3 c;float al;
 if(vF.z<.5){float k=floor(r*7.),q=fract(r*7.),w=a/6.2832+.10*log(r+.08)+h1(k+3.)+uTime*.004*(1.2-r);s=streak(fract(w),52.)*(.35+.65*streak(fract(w*2.),23.))*smoothstep(0.,.3,q)*smoothstep(1.,.6,q);c=(soft(uSun)*.42+uSky*.45)*mix(vec3(.40,.45,.20),vec3(.80,.80,.52),s);al=edge*mix(.02,.30,s)*(1.-.4*uNight);}
 else{s=.5+.5*sin(r*26.-uTime*1.6);c=uSky*1.0+soft(uSun)*.35;al=edge*.12*s*s*s;}
 gl_FragColor=vec4(mix(c,uHaze,hazeAt(vD)),al);`+OUT+'}';

/* ---- everything together ---------------------------------------------------------------------------------- */
export function createAirArt(G,{calm=false,ground,surface,gold=false}={}){   // gold: over white clouds a white ring would be lost
 const THREE=G.THREE,scene=G.scene,group=new THREE.Group();group.name='Flying school';group.userData.sky=true;scene.add(group);   // `sky`: it is also shown above the clouds, where the valley is put away
 const trash=[],keep=o=>{trash.push(o);return o;},V3=THREE.Vector3;
 const U={uSunDir:{value:new V3(.4,.7,.5)},uSun:{value:new THREE.Color(.9,.85,.75)},uSky:{value:new THREE.Color(.35,.42,.52)},uGround:{value:new THREE.Color(.2,.2,.16)},uHaze:{value:new THREE.Color(.7,.8,.9)},uFog:{value:.00125},uTime:{value:0},uNight:{value:0},uGold:{value:gold?1:0},uView:{value:new THREE.Vector2(.001,0)}};
 const uC={value:Array.from({length:MAX},()=>new THREE.Vector4(0,-900,0,0))},uR={value:Array.from({length:MAX},()=>new THREE.Vector4(3,0,0,0))},uS={value:Array.from({length:MAX},()=>new THREE.Vector4())};
 const mat=(vertexShader,fragmentShader,extra={},more={})=>keep(new THREE.ShaderMaterial({vertexShader,fragmentShader,uniforms:{...U,...extra},transparent:true,depthWrite:false,side:THREE.DoubleSide,...more}));
 const mesh=(name,geometry,material,order)=>{keep(geometry);const m=new THREE.Mesh(geometry,material);m.name='Flying school | '+name;m.frustumCulled=false;m.castShadow=m.receiveShadow=false;m.renderOrder=order;m.visible=false;group.add(m);return m;};
 const quad=()=>{const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0]),3));g.setIndex([0,1,2,0,2,3]);return g;};
 const lights=()=>{const S=scene.children;return{sun:S.find(o=>o.isDirectionalLight),hemi:S.find(o=>o.isHemisphereLight)};};let L=lights();
 let probe=null,landY=0,clouds=null,lines=null,drift=null,birds=null,foot=null,spot=null,placeRing=null,pole=null,ribbon=null,rings=[],lifts=[],land=null,way=0,time=0,night=0,puff=null,bits=null;
 const state=[];                                                                     // per ring: alive, bright, gone

 function setRings(list){
  rings=list.slice(0,MAX);state.length=0;const R=seeded(11);
  for(let i=0;i<MAX;i++){const r=rings[i];uC.value[i].set(r?r.x:0,r?r.y:-900,r?r.z:0,r?r.yaw:0);uR.value[i].x=r?r.r:3;uS.value[i].set(0,0,0,0);state.push({on:r?1:0,bright:0,gone:0,alive:0});}
  if(clouds){group.remove(clouds);clouds.geometry.dispose();clouds=null;}if(lines){group.remove(lines);lines.geometry.dispose();lines=null;}
  if(!rings.length)return;puff=puff||keep(puffTexture(THREE));
  const P=[],Q=[];rings.forEach((r,i)=>{const n=Math.round(r.r*9)+8;for(let k=0;k<n;k++){P.push(i,(k+R()*.9)/n*Math.PI*2,R(),0);Q.push(R(),R(),R(),R());}});
  const g=quad();g.setAttribute('aP',new THREE.InstancedBufferAttribute(new Float32Array(P),4));g.setAttribute('aQ',new THREE.InstancedBufferAttribute(new Float32Array(Q),4));g.instanceCount=P.length/4;
  clouds=mesh('wisps of cloud',g,mat(CLOUD_V,CLOUD_F,{uC,uR,uS,uMap:{value:puff}}),21);
  const n=72,pos=[],idx=[];rings.forEach((r,i)=>{for(let k=0;k<=n;k++){const o=pos.length/3,a=k/n*Math.PI*2;pos.push(a,-1,i,a,1,i);if(k<n)idx.push(o,o+1,o+2,o+1,o+3,o+2);}});
  const l=new THREE.BufferGeometry();l.setAttribute('position',new THREE.BufferAttribute(new Float32Array(pos),3));l.setIndex(idx);lines=mesh('rings of light',l,mat(LINE_V,LINE_F,{uC,uR,uS}),22);clouds.visible=lines.visible=true;
 }
 function setDrift(list){
  lifts=list.slice(0,6);if(drift){group.remove(drift);drift.geometry.dispose();drift=null;}if(birds){group.remove(birds);birds.geometry.dispose();birds=null;}if(foot){group.remove(foot);foot.geometry.dispose();foot=null;}
  bits=bits||keep(driftTexture(THREE));const R=seeded(23),A=[],S=[],M=[];
  for(const l of lifts){const n=Math.round((calm?50:92)*clamp(l.r/8,.6,1.4)),h=l.h||40;for(let i=0;i<n;i++){const kind=[0,0,0,1,1,2,3][Math.floor(R()*7)];A.push(l.x,l.y,l.z,l.r);S.push(R(),(calm?.55:1)*(2.4+R()*2.2)/h,R(),R());M.push(kind,kind===0?.17+R()*.10:kind===3?.20:.15+R()*.12,0,h);}}
  for(let i=0;i<34;i++){A.push(0,0,0,0);S.push(i/34,0,R(),R());M.push(R()<.72?0:3,.12+R()*.07,1,0);}
  const g=quad();for(const [k,v] of [['aL',A],['aS',S],['aM',M]])g.setAttribute(k,new THREE.InstancedBufferAttribute(new Float32Array(v),4));g.instanceCount=A.length/4;
  drift=mesh('seeds and leaves on the wind',g,mat(DRIFT_V,DRIFT_F,{uMap:{value:bits},uP:{value:[new V3(),new V3(),new V3(),new V3()]},uWay:{value:0}}),23);drift.visible=true;
  if(!lifts.length)return;
  {const pos=[],aF=[],idx=[],n=36;for(const l of lifts){const R0=l.r*.82,o=pos.length/3,wet=surface(l.x,l.z)>ground(l.x,l.z)+.05?1:0;for(let j=0;j<=5;j++)for(let i=0;i<=n;i++){const q=j/5,A=i/n*Math.PI*2,x=l.x+Math.sin(A)*R0*q,z=l.z+Math.cos(A)*R0*q;pos.push(x,surface(x,z)+.10,z);aF.push(Math.sin(A)*q,Math.cos(A)*q,wet);if(j<5&&i<n){const a=o+j*(n+1)+i;idx.push(a,a+n+1,a+1,a+1,a+n+1,a+n+2);}}}
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(pos),3));g.setAttribute('aF',new THREE.BufferAttribute(new Float32Array(aF),3));g.setIndex(idx);foot=mesh('the grass lies in a circle',g,mat(FOOT_V,FOOT_F),18);foot.visible=true;}
  // A bird of our own that knows about warm winds: broad wings, fingers at the tips, a short fan of a tail.
  const p=[],w=[],t=(...v)=>{for(const q of v){p.push(q[0],q[1],q[2]);w.push(q[3]);}};
  t([0,.02,.34,0],[.07,0,.02,0],[-.07,0,.02,0]);t([.07,0,.02,0],[0,.03,-.30,0],[-.07,0,.02,0]);t([-.13,0,-.52,.6],[.13,0,-.52,.6],[0,.02,-.22,0]);
  for(const s of[-1,1]){t([s*.05,.01,.14,.1],[s*.42,.02,.19,.2],[s*.05,.01,-.16,.9]);t([s*.42,.02,.19,.2],[s*.42,.01,-.17,.9],[s*.05,.01,-.16,.9]);t([s*.42,.02,.19,.2],[s*.74,.03,.10,.2],[s*.42,.01,-.17,.9]);for(let i=0;i<3;i++)t([s*(.70-.10*i),.03,.11-.08*i,.3],[s*(.98-.09*i),.05,-.02-.10*i,.1],[s*(.62-.08*i),.02,.0-.08*i,.5]);}
  const b=new THREE.InstancedBufferGeometry();b.setAttribute('position',new THREE.BufferAttribute(new Float32Array(p),3));b.setAttribute('w',new THREE.BufferAttribute(new Float32Array(w),1));const BL=[],BS=[];for(const l of lifts)for(let i=0;i<4;i++){BL.push(l.x,l.y,l.z,l.r);BS.push((i+R()*.5)/4,R(),R(),l.h||40);}
  b.setAttribute('aL',new THREE.InstancedBufferAttribute(new Float32Array(BL),4));b.setAttribute('aS',new THREE.InstancedBufferAttribute(new Float32Array(BS),4));b.instanceCount=BL.length/4;
  birds=mesh('birds in the warm wind',b,mat(BIRD_V,BIRD_F,{},{transparent:false,depthWrite:true}),0);birds.visible=true;
 }
 function setLand(l){
  land=l;for(const m of[placeRing,pole,ribbon])if(m){group.remove(m);m.geometry.dispose();}placeRing=pole=ribbon=null;if(!l)return;landY=surface(l.x,l.z);
  const n=84,pos=[],uv=[],a=[],out=[],idx=[];for(let k=0;k<=n;k++){const q=k/n*Math.PI*2,x=l.x+Math.sin(q)*l.r,z=l.z+Math.cos(q)*l.r,y=surface(x,z)+.30,o=pos.length/3;for(const s of[-1,1]){pos.push(x,y,z);uv.push(0,s);a.push(q);out.push(Math.sin(q),0,Math.cos(q));}if(k<n)idx.push(o,o+1,o+2,o+1,o+3,o+2);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(pos),3));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(uv),2));g.setAttribute('a',new THREE.BufferAttribute(new Float32Array(a),1));g.setAttribute('aOut',new THREE.BufferAttribute(new Float32Array(out),3));g.setIndex(idx);
  placeRing=mesh('the place to land',g,mat(PLACE_V,PLACE_F,{uOn:{value:.45}}),20);placeRing.visible=true;
  // A pole with a linen ribbon at the rim shows the place from far away and which way the wind blows.
  const q=l.pole??2.4,px=l.x+Math.sin(q)*(l.r+1.4),pz=l.z+Math.cos(q)*(l.r+1.4),py=ground(px,pz);
  pole=mesh('ribbon pole',new THREE.CylinderGeometry(.035,.055,4.4,7).translate(px,py+2.1,pz),keep(new THREE.MeshStandardMaterial({color:0x8d7355,roughness:.95})),0);pole.visible=true;pole.castShadow=true;
  const r=new THREE.PlaneGeometry(1,1,14,1);r.setAttribute('color',new THREE.BufferAttribute(new Float32Array(r.attributes.position.count*3),3));for(let i=0;i<r.attributes.position.count;i++){const u=r.attributes.uv.getX(i),blue=Math.abs(u-.78)<.09;r.attributes.color.setXYZ(i,...(blue?[.30,.45,.62]:[.93,.90,.82]));}
  ribbon=mesh('linen ribbon',r,keep(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9,side:THREE.DoubleSide})),0);ribbon.visible=true;ribbon.userData.at=[px,py+4.15,pz];
 }
 function makeSpot(){const g=new THREE.BufferGeometry(),n=20,uv=[0,0],idx=[];for(const r of[.5,1])for(let i=0;i<n;i++){const a=i/n*Math.PI*2;uv.push(Math.sin(a)*r,Math.cos(a)*r);}
  for(let i=0;i<n;i++){const j=(i+1)%n;idx.push(0,1+i,1+j,1+i,1+n+i,1+j,1+j,1+n+i,1+n+j);}g.setAttribute('position',new THREE.BufferAttribute(new Float32Array((1+n*2)*3),3).setUsage(THREE.DynamicDrawUsage));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(uv),2));g.setIndex(idx);
  spot=mesh('the spot below you',g,mat(SPOT_V,SPOT_F,{uShape:{value:new V3(.6,.4,.4)}}),19);}
 function setSpot(on,x=0,z=0,height=0){
  if(!on){if(spot)spot.visible=false;return;}if(!spot)makeSpot();spot.visible=true;const p=spot.geometry.attributes.position,u=spot.geometry.attributes.uv,R=1.55+Math.min(1.5,height*.05);
  // The shape of the ground from nine probes, asked again only after a short way: asking the land is the dear part.
  const E=R+.7;if(!probe||Math.max(Math.abs(x-probe.x),Math.abs(z-probe.z))>.6||Math.abs(E-probe.E)>.3){probe={x,z,E,y:[]};for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)probe.y.push(surface(x+i*E,z+j*E));}
  const at=(X,Z)=>{const a=clamp((X-probe.x)/probe.E+1,0,2),b=clamp((Z-probe.z)/probe.E+1,0,2),i=Math.min(1,a|0),j=Math.min(1,b|0),y=probe.y,k=j*3+i;return mix(mix(y[k],y[k+1],a-i),mix(y[k+3],y[k+4],a-i),b-j);};
  for(let i=0;i<p.count;i++){const X=x+u.getX(i)*R,Z=z+u.getY(i)*R;p.setXYZ(i,X,at(X,Z)+.16,Z);}p.needsUpdate=true;
  const near=clamp(1-height/14);spot.material.uniforms.uShape.value.set(mix(.74,.46,near),mix(.20,.46,near),mix(.55,.30,near));
 }
 function light(){
  if(!L.sun||!L.hemi)L=lights();const k=.32;
  if(L.sun){U.uSunDir.value.copy(L.sun.position).sub(L.sun.target.position).normalize();U.uSun.value.copy(L.sun.color).multiplyScalar(L.sun.intensity*k);}
  if(L.hemi){U.uSky.value.copy(L.hemi.color).multiplyScalar(L.hemi.intensity*k);U.uGround.value.copy(L.hemi.groundColor).multiplyScalar(L.hemi.intensity*k);}
  if(scene.fog){U.uHaze.value.copy(scene.fog.color);U.uFog.value=scene.fog.density??.0012;}
  const day=U.uSun.value.r*.4+U.uSun.value.g*.4+U.uSun.value.b*.2+U.uSky.value.g*.6;night=clamp(1-day/.42);U.uNight.value=night;
 }
 const cam=G.camera,near=new V3();
 function update(dt,t,{run=null,player=null,moving=null,showWay=true}={}){
  time=t;U.uTime.value=calm?t*.5:t;const h=G.renderer?.domElement?.clientHeight||900;U.uView.value.set(2*Math.tan(cam.fov*Math.PI/360)/h,0);light();
  const next=run?.next?.()||null,after=run?.after?.()||null;
  rings.forEach((r,i)=>{const s=state[i],q=run?.rings?.[i],hit=!!q?.hit;let bright=q?(q===next?1:q===after?.34:q.past?.30:.12):1;
   if(moving&&i===0){uC.value[0].set(moving.x,moving.y,moving.z,moving.yaw);bright=moving.bright??1;}
   s.alive+=((hit?1:q&&q!==next&&q!==after&&!q.past?.42:q?.past?.62:1)-s.alive)*(1-Math.exp(-2.4*dt));s.bright+=(bright-s.bright)*(1-Math.exp(-3*dt));if(hit)s.gone=Math.min(1,s.gone+dt/(calm?.5:.95));uS.value[i].set(s.gone>=1?0:s.alive,s.bright+(hit?.6*(1-s.gone):0),calm?s.gone*.25:s.gone,0);if(calm&&hit)uS.value[i].x*=1-s.gone;});
  if(drift){const m=drift.material.uniforms,to=next?{x:next.x,y:next.y,z:next.z,yaw:next.yaw}:land?{x:land.x,y:landY+1,z:land.z,yaw:null}:null;let want=showWay&&to&&player?1:0;
   if(want){const d=Math.hypot(to.x-player.x,to.z-player.z);if(d<7)want=0;const P=m.uP.value,k=Math.min(d*.42,16);P[0].set(player.x+Math.sin(player.heading)*2.6,player.y+.7,player.z+Math.cos(player.heading)*2.6);P[1].set(player.x+Math.sin(player.heading)*(2.6+k),player.y+.8,player.z+Math.cos(player.heading)*(2.6+k));P[3].set(to.x,to.y,to.z);
    if(to.yaw!=null){const s=Math.sign((to.x-player.x)*Math.sin(to.yaw)+(to.z-player.z)*Math.cos(to.yaw))||1;P[2].set(to.x-Math.sin(to.yaw)*k*s,to.y,to.z-Math.cos(to.yaw)*k*s);}else P[2].set(mix(player.x,to.x,.7),mix(player.y,to.y,.5)+1,mix(player.z,to.z,.7));}
   way+=(want-way)*(1-Math.exp(-3*dt));m.uWay.value=way;drift.visible=way>.02||lifts.length>0;}
  if(placeRing)placeRing.material.uniforms.uOn.value+=((next?.42:1)-placeRing.material.uniforms.uOn.value)*(1-Math.exp(-2*dt));
  if(ribbon){const p=ribbon.geometry.attributes.position,u=ribbon.geometry.attributes.uv,[x,y,z]=ribbon.userData.at,tt=t*(calm?.6:1);for(let i=0;i<p.count;i++){const s=u.getX(i),v=u.getY(i)-.5,a=.7+Math.sin(tt*1.3-s*2.6)*.24*s,l=s*2.5;p.setXYZ(i,x+Math.sin(a)*l,y+v*.26-s*s*.55+Math.sin(tt*3.1-s*6)*.11*s,z+Math.cos(a)*l+Math.sin(tt*2.6-s*5)*.12*s);}p.needsUpdate=true;ribbon.geometry.computeVertexNormals();}
 }
 return{group,setRings,setLifts:setDrift,setLand,setSpot,update,
  stats(){let calls=0,tris=0;for(const m of group.children)if(m.visible){calls++;const g=m.geometry,n=(g.index?g.index.count:g.attributes.position.count)/3;tris+=n*(g.isInstancedBufferGeometry?g.instanceCount:1);}return{calls,triangles:Math.round(tris),night:+night.toFixed(2)};},
  dispose(){scene.remove(group);for(const m of group.children)m.geometry.dispose();for(const o of trash)o.dispose?.();trash.length=0;}};
}
