/* What dragons breathe, and the light it throws.
 *
 * One pool of flames, wisps, embers and splinters of ice for the whole world, drawn in one go. It starts deep in the
 * throat and fills the mouth before it leaves it. Fire is one living cone of tongues with clear edges: nearly white
 * between the teeth, yellow, orange and dark red as it widens, darker gaps between the tongues, brown smoke and a few
 * tiny embers at the end. Ice is a cold mist in wisps with small broken splinters that catch the light. Water, starlight
 * and shadow have ways of their own.
 *
 * The light is real for whatever asks for it (`firelit`): ground, grass, rider and the dragon's own chest add one warm
 * lamp in front of the jaws to their own colour. It is no lamp of the picture library, so its coming and going never
 * makes the game stop to rebuild its materials. */
const RAMP={                                                                   // hot, middle, cool, smoke; lamp: colour of the light; mist: how much it is cloud and not flame
 fire:  {a:[2.5,1.50,.38],b:[1.22,.33,.030],c:[.36,.036,.006],s:[.120,.108,.098],lamp:[1,.46,.14],power:3.4,mist:0,speed:9.4,spread:.080,life:.84,drag:1.35,rise:1.9,rate:150,grow:.62,sparks:34,kind:1},
 ice:   {a:[.92,1.05,1.12],b:[.56,.78,.92],c:[.40,.56,.70],s:[.52,.62,.70],lamp:[.50,.80,1],power:1.0,mist:1,speed:9.0,spread:.080,life:1.25,drag:1.75,rise:-.22,rate:104,grow:.66,sparks:110,kind:3},
 water: {a:[.80,1.02,1.0],b:[.30,.62,.62],c:[.16,.38,.42],s:[.40,.52,.54],lamp:[.35,.85,.80],power:.6,mist:1,speed:10.2,spread:.075,life:.95,drag:1.25,rise:-2.6,rate:92,grow:.60,sparks:70,kind:2},
 arcane:{a:[1.6,1.2,2.3],b:[.42,.18,1.15],c:[.10,.035,.36],s:[.060,.045,.10],lamp:[.62,.36,1],power:2.2,mist:0,speed:8.8,spread:.10,life:.95,drag:1.4,rise:.9,rate:104,grow:.70,sparks:40,kind:3},
 coal:  {a:[2.4,1.05,.24],b:[.92,.165,.014],c:[.20,.016,.004],s:[.040,.034,.032],lamp:[1,.30,.10],power:3.2,mist:0,speed:9.0,spread:.085,life:.92,drag:1.35,rise:1.7,rate:150,grow:.66,sparks:60,kind:1},
 gold:  {a:[2.4,1.85,.72],b:[1.10,.62,.11],c:[.42,.19,.030],s:[.16,.14,.10],lamp:[1,.74,.30],power:3.0,mist:0,speed:8.8,spread:.085,life:.90,drag:1.4,rise:1.4,rate:130,grow:.64,sparks:95,kind:1},
 storm: {a:[.25,.26,.38],b:[.115,.115,.175],c:[.060,.060,.095],s:[.08,.08,.11],lamp:[.62,.60,1],power:2.4,mist:1,speed:9.4,spread:.095,life:1.10,drag:1.5,rise:.2,rate:110,grow:.80,sparks:26,kind:4},
 petal: {a:[1.04,.66,.74],b:[.84,.34,.44],c:[.60,.30,.38],s:[.60,.46,.50],lamp:[1,.62,.72],power:.7,mist:1,speed:8.6,spread:.085,life:1.0,drag:1.7,rise:.3,rate:46,grow:.50,sparks:150,kind:5},
 star:  {a:[1.5,1.6,1.9],b:[.38,.46,.72],c:[.20,.26,.46],s:[.34,.38,.50],lamp:[.72,.82,1],power:1.5,mist:1,speed:8.4,spread:.090,life:1.20,drag:1.6,rise:.4,rate:76,grow:.62,sparks:135,kind:6},
 shadow:{a:[1.0,.68,1.6],b:[.24,.09,.60],c:[.04,.015,.10],s:[.018,.014,.026],lamp:[.42,.24,.9],power:1.4,mist:0,speed:8.0,spread:.115,life:1.05,drag:1.4,rise:.8,rate:104,grow:.78,sparks:16,kind:1},
};
const ELEMENTS=Object.keys(RAMP);
/* One lamp for all: place as the camera sees it and strength, colour. Plain numbers, so any material can share them. */
const LAMP={dfPlace:{value:[0,0,-1,0]},dfColour:{value:[1,.5,.2]}};
export const FIRE_PARS='uniform vec4 dfPlace;uniform vec3 dfColour;\n';
/* In a standard material just before its colour is handed on. `n`: the name of its normal. */
export const fireTerm=(gain=1,wrap=.35)=>`if(dfPlace.w>.001){vec3 dfTo=dfPlace.xyz+vViewPosition;float dfD=dot(dfTo,dfTo);outgoingLight+=diffuseColor.rgb*dfColour*dfPlace.w*${gain.toFixed(2)}*(${wrap.toFixed(2)}+${(1-wrap).toFixed(2)}*max(0.0,dot(normal,dfTo)/sqrt(dfD+.0001)))/(.55+dfD);}\n`;
export const fireUniforms=LAMP;
const done=new WeakSet();
/** Lets materials of the library's standard kind take the light. Call it before they are drawn for the first time. */
export function firelit(materials,gain=1,wrap=.35){
 for(const m of [materials].flat()){
  if(!m||done.has(m)||!m.isMeshStandardMaterial||m.userData.firelit)continue;   // some take the light by themselves
  done.add(m);const old=m.onBeforeCompile,own=Object.prototype.hasOwnProperty.call(m,'customProgramCacheKey')?m.customProgramCacheKey:null,text=String(old);
  m.onBeforeCompile=function(shader,renderer){old.call(this,shader,renderer);if(!shader.fragmentShader.includes('#include <opaque_fragment>'))return;Object.assign(shader.uniforms,LAMP);shader.fragmentShader=FIRE_PARS+shader.fragmentShader.replace('#include <opaque_fragment>',fireTerm(gain,wrap)+'#include <opaque_fragment>');};
  m.customProgramCacheKey=function(){return (own?own.call(this):text)+'|dragonfire'+gain+','+wrap;};
 }
}
const PUFF=0,DROP=2,CRYSTAL=3,BOLT=4,PETAL=5,STAR=6;                                                 // 1: an ember
function noisePicture(THREE,size=128){                                         // soft tileable noise, two kinds in two channels
 const data=new Uint8Array(size*size*4),grid=[4,8,16,32].map(n=>Float32Array.from({length:n*n*2},()=>Math.random())),s=t=>t*t*(3-2*t);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++)for(let c=0;c<2;c++){let v=0,w=0;grid.forEach((g,o)=>{const n=4<<o,u=x/size*n,q=y/size*n,i=Math.floor(u),j=Math.floor(q),a=s(u-i),b=s(q-j),at=(i,j)=>g[((j%n)*n+(i%n))*2+c],k=Math.pow(.56,o);v+=k*((at(i,j)*(1-a)+at(i+1,j)*a)*(1-b)+(at(i,j+1)*(1-a)+at(i+1,j+1)*a)*b);w+=k;});data[(y*size+x)*4+c]=Math.max(0,Math.min(255,((v/w-.5)*1.7+.5)*255));}
 for(let i=0;i<data.length;i+=4){data[i+2]=0;data[i+3]=255;}
 const t=new THREE.DataTexture(data,size,size,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;t.name='Dragon breath noise';return t;
}
export function createDragonBreath(THREE,{scene,groundAt=()=>-1e9,size=520}={}){
 const N=size,P=new Float32Array(N*4),V=new Float32Array(N*4),K=new Float32Array(N*4),vel=new Float32Array(N*3),life=new Float32Array(N),full=new Float32Array(N),floor=new Float32Array(N).fill(-1e9),rows=new Array(N).fill(RAMP.fire);
 const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);const attr=(name,a)=>{const b=new THREE.InstancedBufferAttribute(a,4);b.setUsage(THREE.DynamicDrawUsage);g.setAttribute(name,b);return b;};
 // Drawn from the oldest to the newest, so that the hot root lies over its own smoke.
 const dP=new Float32Array(N*4),dV=new Float32Array(N*4),dK=new Float32Array(N*4),bP=attr('iPlace',dP),bV=attr('iWay',dV),bK=attr('iLook',dK);g.instanceCount=0;
 const ramp=k=>ELEMENTS.map(e=>new THREE.Vector3(...RAMP[e][k])),material=new THREE.ShaderMaterial({name:'DragonBreath',transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendEquation:THREE.AddEquation,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,
  uniforms:{map:{value:noisePicture(THREE)},time:{value:0},day:{value:1},A:{value:ramp('a')},B:{value:ramp('b')},C:{value:ramp('c')},S:{value:ramp('s')},mist:{value:ELEMENTS.map(e=>RAMP[e].mist)}},
  vertexShader:`attribute vec4 iPlace,iWay,iLook;varying vec2 q;varying vec4 vLook;varying float vAge,vHigh,vGain;
void main(){q=position.xy;vLook=iLook;vAge=iWay.w;vec4 c=viewMatrix*vec4(iPlace.xyz,1.0);vec2 d=(viewMatrix*vec4(iWay.xyz,0.0)).xy;float sp=length(d);vec2 ax=sp>.02?d/sp:vec2(cos(iLook.y*6.28),sin(iLook.y*6.28)),ay=vec2(-ax.y,ax.x);
 float k=iLook.x,far=k<.5?1.0+min(1.3,sp*.14)*(1.0-iWay.w):k<1.5?1.0+min(2.2,sp*.24):k<2.5?1.0+min(9.0,sp*.85):k>3.5&&k<4.5?5.2:1.0;if(k>2.5&&k<3.5||k>4.5&&k<5.5){float t=iLook.y*40.0+iWay.w*(4.0+iLook.w*7.0);ax=vec2(cos(t),sin(t));ay=vec2(-ax.y,ax.x);}
 // Embers and splinters are a few millimetres small. Far away they stay one dot wide and grow fainter instead.
 float size=iPlace.w,least=k>.5?-c.z*.0010:0.0;vGain=size<least?size/least:1.0;size=max(size,least);
 if(k>4.5&&k<5.5)far=.34+.66*abs(cos(iLook.y*31.0+iWay.w*(7.0+iLook.w*9.0)));if(k>5.5){ax=vec2(1.0,0.0);ay=vec2(0.0,1.0);}
 vec2 off=(ax*(position.x+(k>3.5&&k<4.5?1.0:0.0))*far+ay*position.y)*size;c.xy+=off;vHigh=k<.5?(iPlace.y+off.x*viewMatrix[1][0]+off.y*viewMatrix[1][1]-iLook.w)/(.10+iPlace.w*.55):1.0;gl_Position=projectionMatrix*c;}`,
  fragmentShader:`const int STORM=${ELEMENTS.indexOf('storm')};uniform sampler2D map;uniform float time,day;uniform vec3 A[${ELEMENTS.length}],B[${ELEMENTS.length}],C[${ELEMENTS.length}],S[${ELEMENTS.length}];uniform float mist[${ELEMENTS.length}];varying vec2 q;varying vec4 vLook;varying float vAge,vHigh,vGain;
void main(){int e=int(vLook.z+.5);vec3 a,b,c,s;float m;for(int i=0;i<${ELEMENTS.length};i++)if(i==e){a=A[i];b=B[i];c=C[i];s=S[i];m=mist[i];}
 float k=vLook.x,seed=vLook.y,r=length(q),age=vAge;vec4 o=vec4(0.0);
 if(k<.5){                                                                   // a tongue of flame or a wisp of mist, cut out by moving noise that is drawn out along its way
  float n=texture2D(map,vec2(q.x*.15-age*.50+seed*7.3,q.y*.33+seed*3.1)).r,n2=texture2D(map,vec2(q.x*.33-age*1.05-time*.11+seed*2.7,q.y*.78+seed*9.7)).g,n3=texture2D(map,vec2(q.x*.80-age*1.9-time*.17+seed*5.1,q.y*1.7+seed*1.3)).r;
  float body=1.0-length(vec2(q.x,q.y*(1.05+.45*q.x))),low=smoothstep(.0,1.0,vHigh),young=1.0-smoothstep(.0,.16,age);
  float d=min(body+((n-.5)*1.25+(n2-.5)*.80+(n3-.5)*.34)*mix(1.0,.45,young)-.10-.34*age,(1.0-r)*5.0)*low;
  if(m<.5){
   // Every tongue is drawn-out streaks that add their light: where many lie over each other it is nearly white, where few
   // are left it is deep orange, and the old ones tear open between the streaks.
   float st=texture2D(map,vec2(q.x*.09-age*.85-time*.10+seed*4.7,q.y*.70+seed*6.1)).g,rid=pow(1.0-abs(2.0*(st*.70+n3*.30)-1.0),3.4);
   float dd=d-.55*smoothstep(.20,.80,age)*(1.0-rid),edge=smoothstep(.0,.06,dd),heat=clamp(1.12-1.45*age,0.0,1.0),gone=1.0-smoothstep(.42,.80,age),h=clamp(d*1.6,0.0,1.0);
   vec3 deep=vec3(b.r*.50,b.g*.26,b.b*.2),f=mix(mix(c,deep,smoothstep(.0,.5,heat)),b*vec3(1.5,1.05,.6),rid*smoothstep(.0,.5,h*heat+.25*heat))+a*vec3(1.0,.82,.5)*pow(heat,3.2)*(.06+.90*rid)*h;
   float smoke=smoothstep(.0,.40,d)*smoothstep(.45,.65,age)*(1.0-smoothstep(.70,1.0,age))*.10,al=edge*gone*mix(.42,.60,heat);
   o=vec4(f*al*.95+s*(.10+.90*day)*smoke,max(al,smoke));
  }else{
   float cover=smoothstep(.0,.40,d)*mix(.58,.17,smoothstep(.0,.55,age))*(1.0-smoothstep(.45,1.0,age));vec3 f=mix(a,mix(b,c,smoothstep(.35,1.0,age)),smoothstep(.03,.34,age))*(.42+.62*n2+.42*n3);f*=mix(vec3(.60,.86,1.16),vec3(1.0),day);o=vec4(f*cover*(.32+.68*day),cover);
   if(e==STORM){float lit=pow(.5+.5*sin(time*5.0+floor(seed*5.0)*2.1),5.0);o.rgb+=vec3(.55,.52,1.05)*lit*cover*(1.0-smoothstep(.25,.75,age))*(.5+.9*n2);}
  }
 }else if(k<1.5){                                                            // an ember: a glowing grain with a short fading trace
  float x=q.x-.42,grain=exp(-(x*x*11.0+q.y*q.y*6.0)),trace=smoothstep(-1.0,.42,q.x)*step(q.x,.42)*exp(-q.y*q.y*16.0)*.42,body=max(grain,trace)*(1.0-smoothstep(.8,1.0,r)),cool=smoothstep(.10,.80,age),fl=.55+.75*fract(sin(seed*91.7+floor(time*17.0+seed*9.0))*437.5),fade=(1.0-smoothstep(.70,1.0,age))*vGain;
  o=vec4(mix(b*2.0,mix(a*2.2,b*1.8,cool),grain)*body*fl,body*.60)*fade;
 }else if(k<2.5){                                                            // a drop
  float body=1.0-smoothstep(.25,1.0,r),glint=smoothstep(.55,.0,length(q-vec2(.25,.3)));o=vec4((b*.35+a*glint*.8)*body*(.22+.78*day),body*.38)*(1.0-smoothstep(.75,1.0,age))*vGain;
 }else if(k>3.5&&k<4.5){                                                     // lightning inside the cloud: a broken line that is there and gone
  float u=q.x*.5+.5,j=0.0,f=3.0,am=.50;for(int i=0;i<4;i++){float s0=u*f,c0=floor(s0),w0=fract(s0);j+=am*mix(fract(sin((c0+seed*57.0)*12.9898)*43758.5)-.5,fract(sin((c0+1.0+seed*57.0)*12.9898)*43758.5)-.5,w0);f*=2.3;am*=.58;}
  j*=smoothstep(.0,.18,u)*smoothstep(1.3,.75,u)*1.55;float dd=abs(q.y-j),core=exp(-dd*dd*2600.0),halo=exp(-dd*9.0)*.16,ends=smoothstep(.0,.10,u)*smoothstep(1.0,.55,u),on=smoothstep(.0,.16,age)*(1.0-smoothstep(.45,1.0,age));   /* it swells and dies down, it never flickers: fast flashes can make people ill */
  o=vec4((vec3(3.2,3.1,3.8)*core+vec3(.55,.45,1.25)*halo)*ends*on,core*.5*ends*on);
 }else if(k>4.5&&k<5.5){                                                     // a petal: broad at its tip, a little notch in it, pale at its foot
  float y=q.y*.5+.5,half_=.80*pow(clamp(y,0.0,1.0),.55)*sqrt(max(0.0,1.0-pow(max(0.0,(y-.55)/.43),2.0))),notch=.10*(1.0-smoothstep(.0,.16,abs(q.x))),body=(1.0-smoothstep(half_-.12,half_,abs(q.x)))*step(.02,y)*(1.0-smoothstep(.95-notch,1.0-notch,y));
  vec3 f=mix(vec3(1.0,.90,.80),mix(b,a,fract(seed*7.0))*vec3(1.0,.86,.92),smoothstep(.02,.42,y))*(.80+.20*cos(q.x*9.0));o=vec4(f*body*(.20+.72*day),body)*(1.0-smoothstep(.72,1.0,age))*vGain;
 }else if(k>5.5){                                                            // a little star with four rays, that twinkles
  float tw=.30+.70*pow(.5+.5*sin(time*(3.0+vLook.w*7.0)+seed*61.0),3.0),ray=exp(-abs(q.x)*3.2)*exp(-abs(q.y)*26.0)+exp(-abs(q.y)*3.2)*exp(-abs(q.x)*26.0),grain=exp(-r*r*55.0);
  o=vec4(a*(ray*.9+grain*1.9)*tw*(1.0-smoothstep(.75,1.0,r)),grain*.45*tw)*(1.0-smoothstep(.60,1.0,age))*smoothstep(.0,.05,age)*vGain*(.95+.45*(1.0-day));
 }else{                                                                      // a splinter of ice: a broken flat piece that flashes when a face catches the light
  float d=0.0;for(int i=0;i<4;i++){float h=fract(sin(seed*71.3+float(i)*12.7)*437.5),t=float(i)*1.5708+h*1.1;d=max(d,dot(q,vec2(cos(t),sin(t)))*(1.05+1.5*fract(h*7.3)));}
  float body=1.0-smoothstep(.70,.95,d),face=.35+.65*step(.0,q.x*cos(seed*50.0)+q.y*sin(seed*50.0)+seed*.3-.15),flash=pow(max(0.0,sin(time*(4.0+vLook.w*8.0)+seed*61.0)),16.0);
  o=vec4(a*(body*face*(.40+6.0*flash)+exp(-r*r*7.0)*flash*.45)*(.35+.65*day),body*(.22+.5*flash))*(1.0-smoothstep(.65,1.0,age))*smoothstep(.0,.06,age)*vGain;
 }
 if(o.a<.0015&&max(o.r,max(o.g,o.b))<.0015)discard;gl_FragColor=o;
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`});
 const mesh=new THREE.Mesh(g,material);mesh.name='DragonBreath';mesh.frustumCulled=false;mesh.renderOrder=6;mesh.visible=false;mesh.castShadow=mesh.receiveShadow=false;mesh.raycast=()=>{};scene?.add(mesh);
 let next=0,time=0,live=0,warm=0;const seen=new Map(),jets=[],R=(a=1,b=0)=>b+Math.random()*(a-b),d=new THREE.Vector3(),e1=new THREE.Vector3(),e2=new THREE.Vector3(),lamp=new THREE.Vector3(),at=new THREE.Vector3();
 function put(go,kind,row,elem,x,y,z,vx,vy,vz,t,big,spare,ground=-1e9){const i=next++%N,j=i*4;rows[i]=row;carry[i*3]=go.x;carry[i*3+1]=go.y;carry[i*3+2]=go.z;P[j]=x;P[j+1]=y;P[j+2]=z;P[j+3]=big;vel[i*3]=vx;vel[i*3+1]=vy;vel[i*3+2]=vz;V[j+3]=0;K[j]=kind;K[j+1]=Math.random();K[j+2]=ELEMENTS.indexOf(elem);K[j+3]=spare;life[i]=full[i]=t;floor[i]=ground;return i;}
 const base=new Float32Array(N),carry=new Float32Array(N*3);   // carry: the dragon's own way, which the breath keeps for a while, so a fast flier does not fly into it
 /** One moment of one dragon's breath: `who` is anything that stays the same for that dragon, origin and way are in the world. */
 function blow(who,origin,way,elem='fire',dt=.016){
  const row=RAMP[elem]?RAMP[elem]:(elem='fire',RAMP.fire);dt=Math.min(.1,Math.max(0,dt));if(!dt)return false;let s=seen.get(who);if(!s||time-s.time>.25){s={at:origin.clone(),time,acc:0,spark:0,since:0,go:new THREE.Vector3()};seen.set(who,s);}
  d.subVectors(origin,s.at).divideScalar(dt);if(d.length()>60)d.set(0,0,0);s.go.lerp(d,.35);s.from=s.from||new THREE.Vector3();s.from.copy(s.at);s.at.copy(origin);s.time=time;s.since+=dt;
  d.copy(way).normalize();e1.set(-d.z,0,d.x);if(e1.lengthSq()<1e-6)e1.set(1,0,0);e1.normalize();e2.crossVectors(d,e1);
  // It lives: the push swells and sinks, the cone sways a little, and it starts thin.
  const start=Math.min(1,s.since/.16),swell=.86+.14*Math.sin(time*9.1)+.10*Math.sin(time*23.7+1.3),sway=.045*Math.sin(time*6.3)+.030*Math.sin(time*14.9),lift=.035*Math.sin(time*7.7+2),ground=groundAt(origin.x+d.x*2.6,origin.z+d.z*2.6);
  s.acc+=row.rate*dt;const n=Math.min(30,Math.floor(s.acc));s.acc-=n;
  for(let k=0;k<n;k++){const u=(k+Math.random())/n,th=R(6.283),off=Math.sqrt(Math.random())*row.spread*(1+.5*Math.random()),a=Math.cos(th)*off+sway,b=Math.sin(th)*off+lift,sp=row.speed*swell*R(1.12,.84)*(.35+.65*start),t0=u*dt,x=s.from.x+(origin.x-s.from.x)*(1-u),y=s.from.y+(origin.y-s.from.y)*(1-u),z=s.from.z+(origin.z-s.from.z)*(1-u),vx=(d.x+e1.x*a+e2.x*b)*sp,vy=(d.y+e1.y*a+e2.y*b)*sp,vz=(d.z+e1.z*a+e2.z*b)*sp;
   const i=put(s.go,PUFF,row,elem,x+(vx+s.go.x)*t0,y+(vy+s.go.y)*t0,z+(vz+s.go.z)*t0,vx,vy,vz,row.life*R(1.18,.78),1,Math.max(ground,-1e4),ground);life[i]-=t0;base[i]=R(1.2,.8);}
  s.spark+=row.sparks*dt*start;while(s.spark>1){s.spark--;const th=R(6.283),off=Math.sqrt(Math.random())*(row.kind===CRYSTAL?.20:.26),sp=row.speed*R(1.15,.35),a=Math.cos(th)*off,b=Math.sin(th)*off,along=row.kind===CRYSTAL?R(1.8,.3):R(1.2,.25);
   put(s.go,row.kind,row,elem,origin.x+d.x*along,origin.y+d.y*along,origin.z+d.z*along,(d.x+e1.x*a+e2.x*b)*sp,(d.y+e1.y*a+e2.y*b)*sp+R(.9,-.2),(d.z+e1.z*a+e2.z*b)*sp,row.kind===CRYSTAL?R(2.2,.9):row.kind===DROP?R(1.0,.5):row.kind===BOLT?R(.52,.30):row.kind===PETAL?R(3.4,1.6):row.kind===STAR?R(2.4,1.0):R(1.5,.5),row.kind===CRYSTAL?.0038+.0125*Math.pow(Math.random(),2.6):row.kind===DROP?R(.018,.007):row.kind===BOLT?R(.36,.17):row.kind===PETAL?R(.056,.030):row.kind===STAR?.024+.060*Math.pow(Math.random(),2.4):.0024+.0046*Math.pow(Math.random(),2.2),Math.random(),ground);}
  jets.push({x:origin.x+d.x,y:origin.y+d.y,z:origin.z+d.z,row,start});return true;
 }
 /** Once a picture, after all the breathing. day: 1 noon .. 0 night. */
 function tick(dt,camera,day=1){
  dt=Math.min(.1,Math.max(0,dt));time+=dt;material.uniforms.time.value=time%1000;material.uniforms.day.value=day;live=0;
  for(let o=0;o<N;o++){const i=(next+o)%N;if(life[i]<=0)continue;life[i]-=dt;if(life[i]<=0)continue;const j=i*4,q=i*3,row=rows[i],age=1-life[i]/full[i],kind=K[j],puff=kind===PUFF,light_=kind===CRYSTAL||kind===PETAL||kind===STAR,drag=Math.exp(-dt*(puff?row.drag:kind===PETAL?2.3:light_?1.9:.9));
   const seed=K[j+1]*40,rough=puff?age*2.4:kind===PETAL?3.4:light_?1.5:kind===BOLT?.4:2.2;vel[q]=vel[q]*drag+Math.sin(time*5.1+seed)*rough*dt;vel[q+2]=vel[q+2]*drag+Math.cos(time*4.3+seed*1.7)*rough*dt;vel[q+1]=vel[q+1]*drag+(puff?row.rise*(.3+age*1.5):kind===CRYSTAL?-.55:kind===PETAL?-1.1:kind===STAR?.10:kind===BOLT?0:kind===DROP?-6.5:.35)*dt+Math.sin(time*6.7+seed*2.3)*rough*.6*dt;
   const keep=Math.exp(-dt*(puff?.35+2.6*age*age:.9));carry[q]*=keep;carry[q+1]*=keep;carry[q+2]*=keep;P[j]+=(vel[q]+carry[q])*dt;P[j+1]+=(vel[q+1]+carry[q+1])*dt;P[j+2]+=(vel[q+2]+carry[q+2])*dt;
   if(puff){P[j+3]=base[i]*(.034+row.grow*Math.pow(age,.86));const low=floor[i]+P[j+3]*.42;if(P[j+1]<low){P[j+1]=low;carry[q+1]=Math.max(0,carry[q+1]);if(vel[q+1]<0){const push=-vel[q+1]*.5;vel[q+1]=0;const h=Math.hypot(vel[q],vel[q+2])||1;vel[q]+=vel[q]/h*push*.4+R(.5,-.5);vel[q+2]+=vel[q+2]/h*push*.4+R(.5,-.5);}}}
   else if(P[j+1]<floor[i]+.01){P[j+1]=floor[i]+.01;vel[q]*=.4;vel[q+2]*=.4;vel[q+1]=Math.abs(vel[q+1])*.15;}
   const w=live*4;dP[w]=P[j];dP[w+1]=P[j+1];dP[w+2]=P[j+2];dP[w+3]=P[j+3];dV[w]=vel[q];dV[w+1]=vel[q+1];dV[w+2]=vel[q+2];dV[w+3]=age;dK[w]=kind;dK[w+1]=K[j+1];dK[w+2]=K[j+2];dK[w+3]=K[j+3];live++;}
  g.instanceCount=live;mesh.visible=live>0;if(live)bP.needsUpdate=bV.needsUpdate=bK.needsUpdate=true;
  // The lamp stands in the fire that is nearest to the eye; it flickers, and dies down softly.
  let want=0,best=1e9;if(camera){at.setFromMatrixPosition(camera.matrixWorld);for(const j of jets){const D=(j.x-at.x)**2+(j.y-at.y)**2+(j.z-at.z)**2;if(D<best){best=D;want=j.row.power*j.start;lamp.set(j.x,j.y,j.z);LAMP.dfColour.value=j.row.lamp;}}}
  jets.length=0;warm+=(want-warm)*(1-Math.exp(-dt*(want>warm?14:6)));if(warm<.004)warm=0;const flick=.86+.10*Math.sin(time*21.3)+.08*Math.sin(time*37.1+1);
  if(warm&&camera){d.copy(lamp).applyMatrix4(camera.matrixWorldInverse);const v=LAMP.dfPlace.value;v[0]=d.x;v[1]=d.y;v[2]=d.z;v[3]=warm*flick*(1.35-.75*day);}else LAMP.dfPlace.value[3]=0;
  if(seen.size>24)for(const [k,s] of seen)if(time-s.time>2)seen.delete(k);
 }
 return {mesh,blow,tick,elements:ELEMENTS,get live(){return live;},get light(){return LAMP.dfPlace.value[3];},dispose(){mesh.removeFromParent();g.dispose();material.uniforms.map.value.dispose();material.dispose();}};
}
