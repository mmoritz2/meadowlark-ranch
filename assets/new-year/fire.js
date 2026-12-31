/* The quiet fire of the Almanac-Keeper. Every flower is one set of points and one draw; where each spark is, how it falls and when it goes out is worked
   out on the graphics card from the time since it opened, so the game only counts seconds. What goes up and when: plan.mjs. */
import {COLOURS,HANG,RISE,shape,lights} from './plan.mjs?v=1';
export const REACH=40,TALL=72;                                                // metres: how far a flower opens, how high a figure is
const SPARKS=230,TRAIL=8,FIGURE=420,TAIL=5,EXTRA=8;
const HEAD=`uniform float uAge,uHang,uR,uScale,uKind,uOn,uGo,uSeed;uniform vec3 uAt,uFrom,uRight,uA,uB;uniform vec2 uView;attribute vec3 aDir;attribute vec4 aSeed;varying vec3 vCol;varying float vA,vSoft;varying vec4 vLine;
float h(float n){return fract(sin(n*127.1+uSeed*3.7)*43758.5453);}
void out4(vec3 p,float size,float a,vec3 c){vec4 mv=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;float px=size*uScale/max(1.,-mv.z);vA=a*uOn*min(1.,px/1.8);gl_PointSize=clamp(px,1.8,420.);vCol=c;vLine=vec4(0.);}
/* a spark draws a line from where it is to where it was a moment ago: the point is as big as the line is long, and the fragment draws only the line */
void line4(vec3 p,vec3 was,float size,float a,vec3 c){out4(p,size,a,c);vec4 q=projectionMatrix*viewMatrix*vec4(was,1.);vec2 d=(gl_Position.xy/gl_Position.w-q.xy/q.w)*.5*uView;float l=length(d),w=gl_PointSize;if(l<1.||q.w<=0.)return;
 l=min(l,160.);d=normalize(d)*l;gl_Position.xy-=d/uView*gl_Position.w;gl_PointSize=min(l+w,420.);vLine=vec4(d*.5,w,gl_PointSize);}
void none(){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=0.;vA=0.;vCol=vec3(0.);vLine=vec4(0.);}
/* the way up: a small golden comet that sways a little */
void rise(float lag,float r){if(r>.16){none();return;}float t=clamp(1.+(uAge-lag*.42)/${RISE.toFixed(2)},0.,1.),e=1.-(1.-t)*(1.-t);vec3 p=mix(uFrom,uAt,e);p+=uRight*sin(t*9.+uSeed)*1.1*(1.-t);p+=vec3(h(r*91.)-.5,h(r*37.)-.5,h(r*53.)-.5)*lag*2.6;
 out4(p,1.15*(1.-.6*lag),smoothstep(0.,.12,t)*(1.-lag)*(1.-.55*t),mix(vec3(1.,.86,.55),vec3(1.,.5,.16),lag)*1.5);}
`;
const FLOWER=`uniform float uStep,uFlash;void main(){vSoft=0.;float lag=aSeed.y,r=aSeed.x,w=aSeed.w;
 if(w>.5){ /* the flash, and smoke that keeps its colour for a while */
  if(uAge<0.){none();return;}vSoft=1.;if(w<1.5){out4(uAt,uR*1.9,exp(-uAge*4.5)*.20*uFlash*smoothstep(0.,.10,uAge),mix(uA,vec3(1.,.95,.85),.25));return;}
  vec3 q=uAt+aDir*uR*(.30+.35*(1.-exp(-uAge)))+vec3(1.1,-.5,.3)*uAge;out4(q,uR*(.75+.16*uAge),.020*smoothstep(0.,.5,uAge)*(1.-smoothstep(uHang*.5,uHang*1.25,uAge)),mix(mix(uA,uB,.4),vec3(.42,.5,.72),clamp(uAge*.22,0.,.6)));return;}
 if(uAge<0.){rise(lag,r);return;}
 float k=1.7,g=3.6,tail=.34,sp=.92+.14*r,big=1.25;vec3 d=aDir;bool heart=uKind<.5&&r>.70;if(heart){sp=.40+.12*r;tail=.16;big=1.05;}
 if(uKind>.5&&uKind<1.5){k=1.05;g=7.5;tail=1.35;sp=.62+.42*r;big=1.0;}                                                       // willow
 else if(uKind>1.5&&uKind<2.5){float a=aSeed.z*6.28318,s=sin(uSeed*2.1)*.9;vec3 u=normalize(uRight+vec3(0.,s*.5,0.)),v=normalize(cross(u,vec3(cos(uSeed),.35,sin(uSeed))));bool in2=r>.68;d=u*cos(a)+v*sin(a);sp=in2?.52:1.02;tail=.20;}   // ring in a ring
 else if(uKind>2.5&&uKind<3.5){float arm=floor(aSeed.z*13.),a=arm*2.399+uSeed,y=.12+.86*h(arm+3.);d=normalize(vec3(cos(a)*sqrt(1.-y*y),y,sin(a)*sqrt(1.-y*y))+(vec3(h(r*71.),h(r*13.),h(r*29.))-.5)*.10);k=1.25;g=6.4;tail=.95;sp=.95+.12*r;big=1.5;}  // palm
 else if(uKind>3.5){k=1.5;g=2.6;tail=.14;sp=.40+.70*r;big=1.15;}                                                                       // glitter
 float a=uAge-lag*tail;if(a<0.){none();return;}
 float e=1.-exp(-k*a);vec3 p=uAt+d*uR*sp*e;p.y-=g*(a-e/k)/k*1.5;p.x+=a*a*.22;
 float b=max(0.,a-tail*uStep),eb=1.-exp(-k*b);vec3 was=uAt+d*uR*sp*eb;was.y-=g*(b-eb/k)/k*1.5;was.x+=b*b*.22;
 float x=uAge/uHang,life=1.-smoothstep(.50,.80+.24*r,x),t=(1.-lag);t*=uKind>.5&&uKind<1.5?t*.8+.2:t;
 float tw=.30+.70*smoothstep(0.,.28,uAge);if(uKind>3.5)tw=step(.42,h(r*311.+floor(uAge*13.+r*7.)))*1.9*smoothstep(.0,.35,uAge)+.12;else if(x>.55)tw=.55+.9*h(r*97.+floor(uAge*17.));
 vec3 c=heart||(uKind>1.5&&uKind<2.5&&r>.68)?uB:mix(uA,uB,smoothstep(.30,.75,x)*(uKind<.5?.35:1.));if(uKind>.5&&uKind<1.5)c=mix(vec3(1.,.52,.13),vec3(1.,.20,.03),lag*.6+x*.4);c=mix(vec3(1.,.95,.85),c,smoothstep(.0,.16,uAge));
 line4(p,was,big*(1.-.6*lag),life*t*tw,c*(uKind>.5&&uKind<1.5?1.25:1.6+1.1*exp(-uAge*2.)*smoothstep(0.,.3,uAge)));}`;
/* a figure: the sparks fly out to their places, stay there for a while and then come down */
const SHAPE=`uniform float uFat;void main(){vSoft=0.;float lag=aSeed.y,r=aSeed.x;if(uAge<0.){rise(lag,r*.5);return;}
 float a=max(0.,uAge-lag*.16),e=1.-exp(-4.6*a);e+=.05*sin(min(a*5.,3.14159))*(1.-e);vec2 q=aDir.xy*uR*e;
 if(uGo>.5){float s=sin(uAge*7.4)*.055*e;q=vec2(q.x*cos(s)-q.y*sin(s),q.x*sin(s)+q.y*cos(s));q.y+=abs(sin(uAge*3.7))*uR*.05;q.x+=(uAge-1.6)*uR*.13;q.x+=sin(uAge*7.4+aDir.y*3.)*max(0.,-aDir.y-.04)*uR*.34;}
 float f=max(0.,a-uHang*.62);vec3 p=uAt+uRight*q.x+vec3(0.,q.y-f*f*2.6*(.5+r),0.)+vec3(h(r*7.)-.5,0.,h(r*19.)-.5)*f*3.;
 float x=uAge/uHang,life=1.-smoothstep(.62,.80+.2*r,x),tw=.72+.56*h(r*97.+floor(uAge*11.+r*5.));vec3 c=mix(vec3(1.,.95,.85),mix(uA,uB,r*r),smoothstep(0.,.4,uAge));out4(p,max(1.7,uFat*-(viewMatrix*vec4(uAt,1.)).z/uScale)*(1.-.45*lag),life*(1.-lag)*tw*smoothstep(0.,.10,uAge),c*1.75);}`;
const FRAG=`varying vec3 vCol;varying float vA,vSoft;varying vec4 vLine;void main(){if(vA<.002)discard;vec2 q=gl_PointCoord-.5;float d;
 if(vLine.z>0.){vec2 v=vec2(q.x,-q.y)*vLine.w,h=vLine.xy;v-=h*clamp(dot(v,h)/dot(h,h),-1.,1.);d=dot(v,v)*4./(vLine.z*vLine.z);}else d=dot(q,q)*4.;if(d>1.)discard;float s=vSoft>.5?pow(1.-d,2.8):exp(-d*6.)+.14*(1.-d);vec3 c=vCol+(vCol.r+vCol.g+vCol.b)*.16*exp(-d*26.);gl_FragColor=vec4(c*s*vA,1.);}`;

export function createFire({T,G,scene,small=false}){
 const root=new T.Group();root.name='Quiet fire';scene.add(root);const S=new T.Color(),sparks=small?130:SPARKS,trail=small?6:TRAIL,U={uFlash:{value:1},uFat:{value:5.2},uScale:{value:800},uView:{value:new T.Vector2(1280,800)}},pool=[],figures=[];
 /* one flower for all: a ball of directions, each with its tail behind it */
 const flower=(()=>{const n=sparks*trail+EXTRA,g=new T.BufferGeometry(),d=new Float32Array(n*3),s=new Float32Array(n*4);let i=0;const put=(x,y,z,a,b,c,w)=>{d.set([x,y,z],i*3);s.set([a,b,c,w],i*4);i++;};
  for(let k=0;k<sparks;k++){const y=1-2*(k+.5)/sparks,a=k*2.39996,q=Math.sqrt(1-y*y),r=((k*7919+13)%sparks+.5)/sparks,z=(k+.5)/sparks;for(let j=0;j<trail;j++)put(Math.cos(a)*q,y,Math.sin(a)*q,r,j/trail,z,0);}
  put(0,0,0,0,0,0,1);for(let k=1;k<EXTRA;k++){const a=k*2.4;put(Math.cos(a)*.8,Math.sin(k*1.7)*.6,Math.sin(a)*.8,k/EXTRA,0,0,2);}
  g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('aDir',new T.BufferAttribute(d,3));g.setAttribute('aSeed',new T.BufferAttribute(s,4));return g;})();
 const material=v=>new T.ShaderMaterial({name:'Quiet fire',uniforms:{...U,uAge:{value:-9},uHang:{value:3},uStep:{value:1/trail},uR:{value:REACH},uKind:{value:0},uOn:{value:1},uGo:{value:0},uSeed:{value:0},uAt:{value:new T.Vector3()},uFrom:{value:new T.Vector3()},uRight:{value:new T.Vector3(1,0,0)},uA:{value:new T.Color()},uB:{value:new T.Color()}},vertexShader:HEAD+v,fragmentShader:FRAG,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,fog:false});
 const shell=(g,m,list)=>{const p=new T.Points(g,m);p.frustumCulled=false;p.renderOrder=6;p.visible=false;p.matrixAutoUpdate=false;root.add(p);const q={p,u:m.uniforms,g,busy:false,age:0,size:1,item:null};list.push(q);return q;};
 const count=small?8:13;for(let i=0;i<count;i++)shell(flower,material(FLOWER),pool);
 for(let i=0;i<3;i++){const n=(small?350:FIGURE)*TAIL,g=new T.BufferGeometry(),s=new Float32Array(n*4);for(let k=0;k<n;k++){const j=k%TAIL,b=(k-j)/TAIL;s.set([((b*7919+7)%(n/TAIL)+.5)/(n/TAIL),j/TAIL,0,0],k*4);}g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('aDir',new T.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('aSeed',new T.BufferAttribute(s,4));shell(g,material(SHAPE),figures);}
 const glow={r:0,g:0,b:0,k:0},free=l=>l.find(q=>!q.busy)||l.reduce((a,b)=>a.age>b.age?a:b);let seed=1;
 const api={root,pool,figures,glow,/** for eyes that want it calm: no flash */
  set calm(v){U.uFlash.value=v?0:1;},
  /** Sends one thing up. item: as in plan.show(); place: {x,y,z: where it opens, fx,fy,fz: where it starts, rx,rz: to the right for whoever watches}; soon: seconds until it opens */
  send(item,place,soon=RISE,size=1,hang=0){const fig=item.kind==='shape',q=free(fig?figures:pool),u=q.u,c=COLOURS[item.colour]||COLOURS[0];q.busy=true;q.item=item;q.age=-soon;q.size=item.size*size;q.hang=hang||HANG[item.kind];
   u.uHang.value=q.hang;u.uKind.value=['peony','willow','ring','palm','glitter'].indexOf(item.kind);u.uSeed.value=(seed=(seed*16807)%997);u.uR.value=(fig?TALL:REACH*(item.kind==='willow'?1.12:1))*q.size;u.uGo.value=item.what==='horse'?1:0;
   u.uA.value.set(c[0]);u.uB.value.set(c[1]);u.uAt.value.set(place.x,place.y,place.z);u.uFrom.value.set(place.fx,place.fy,place.fz);u.uRight.value.set(place.rx,0,place.rz);
   if(fig){const a=q.g.attributes.aDir,n=a.count/TAIL,l=lights(shape(item.what),n);for(let i=0;i<n;i++)for(let j=0;j<TAIL;j++)a.setXYZ(i*TAIL+j,l[i*2],l[i*2+1],0);a.needsUpdate=true;}
   u.uAge.value=q.age;q.p.visible=true;return q;},
  get busy(){return pool.some(q=>q.busy)||figures.some(q=>q.busy);},
  /** opened(q) is called in the moment a flower opens */
  tick(dt,camera,height,opened){U.uScale.value=height/(2*Math.tan(camera.fov*Math.PI/360));U.uView.value.set(height*camera.aspect,height);let r=0,g=0,b=0,k=0;
   for(const l of [pool,figures])for(const q of l){if(!q.busy)continue;const was=q.age;q.age+=dt;if(was<0&&q.age>=0)opened?.(q);if(q.age>q.hang*1.3){q.busy=false;q.p.visible=false;continue;}q.u.uAge.value=q.age;
    if(q.age>0){const w=(l===figures?.55*Math.exp(-q.age*.5):Math.exp(-q.age*1.5))*q.size;S.copy(q.u.uA.value).lerp(q.u.uB.value,Math.min(1,q.age*.5));r+=S.r*w;g+=S.g*w;b+=S.b*w;k+=w;}}
   const f=1-Math.exp(-dt*(r+g+b>glow.r+glow.g+glow.b?6:11));glow.r+=(r-glow.r)*f;glow.g+=(g-glow.g)*f;glow.b+=(b-glow.b)*f;glow.k+=(k-glow.k)*f;},
  clear(){for(const l of [pool,figures])for(const q of l){q.busy=false;q.p.visible=false;}glow.r=glow.g=glow.b=glow.k=0;},
  dispose(){scene.remove(root);flower.dispose();for(const q of pool)q.p.material.dispose();for(const q of figures){q.g.dispose();q.p.material.dispose();}}};
 return api;}
