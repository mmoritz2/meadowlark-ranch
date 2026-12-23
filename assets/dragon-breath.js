/* What dragons breathe, and the light it throws.
 *
 * One pool of soft puffs, sparks and crystals for the whole world, drawn in one go. Fire is one living cone: it starts
 * narrow and nearly white between the teeth, turns yellow and orange as it widens, and goes out in brown smoke with a
 * few sparks. Ice is a cold mist full of glittering crystals. Water, starlight and shadow have ways of their own.
 *
 * The light is real for whatever asks for it (`firelit`): ground, grass, rider and the dragon's own chest add one warm
 * lamp in front of the jaws to their own colour. It is no lamp of the picture library, so its coming and going never
 * makes the game stop to rebuild its materials. */
const RAMP={                                                                   // hot, middle, cool, smoke; lamp: colour of the light; mist: how much it is cloud and not flame
 fire:  {a:[2.3,1.36,.30],b:[1.25,.36,.035],c:[.42,.045,.008],s:[.150,.128,.112],lamp:[1,.46,.14],power:3.4,mist:0,speed:9.4,spread:.085,life:.86,drag:1.35,rise:1.9,rate:118,grow:.72,sparks:26,kind:1},
 ice:   {a:[.92,1.05,1.12],b:[.56,.78,.92],c:[.40,.56,.70],s:[.52,.62,.70],lamp:[.50,.80,1],power:1.0,mist:1,speed:9.0,spread:.080,life:1.25,drag:1.75,rise:-.22,rate:84,grow:.74,sparks:120,kind:3},
 water: {a:[.80,1.02,1.0],b:[.30,.62,.62],c:[.16,.38,.42],s:[.40,.52,.54],lamp:[.35,.85,.80],power:.6,mist:1,speed:10.2,spread:.075,life:.95,drag:1.25,rise:-2.6,rate:92,grow:.60,sparks:70,kind:2},
 arcane:{a:[1.6,1.2,2.3],b:[.42,.18,1.15],c:[.10,.035,.36],s:[.060,.045,.10],lamp:[.62,.36,1],power:2.2,mist:0,speed:8.8,spread:.10,life:.95,drag:1.4,rise:.9,rate:104,grow:.70,sparks:40,kind:3},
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
const PUFF=0,SPARK=1,DROP=2,CRYSTAL=3,HAZE=4;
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
  vertexShader:`attribute vec4 iPlace,iWay,iLook;varying vec2 q;varying vec4 vLook;varying float vAge,vHigh;
void main(){q=position.xy;vLook=iLook;vAge=iWay.w;vec4 c=viewMatrix*vec4(iPlace.xyz,1.0);vec2 d=(viewMatrix*vec4(iWay.xyz,0.0)).xy;float sp=length(d);vec2 ax=sp>.02?d/sp:vec2(cos(iLook.y*6.28),sin(iLook.y*6.28)),ay=vec2(-ax.y,ax.x);
 float k=iLook.x,far=k<.5?1.0+min(.9,sp*.085)*(1.0-iWay.w):k<2.5?1.0+min(9.0,sp*(k<1.5?1.05:.85)):1.0;if(k>2.5&&k<3.5){float t=iLook.y*40.0+iWay.w*(4.0+iLook.w*7.0);ax=vec2(cos(t),sin(t));ay=vec2(-ax.y,ax.x);}
 vec2 off=(ax*position.x*far+ay*position.y)*iPlace.w;c.xy+=off;vHigh=k<.5?(iPlace.y+off.x*viewMatrix[1][0]+off.y*viewMatrix[1][1]-iLook.w)/(.10+iPlace.w*.55):1.0;gl_Position=projectionMatrix*c;}`,
  fragmentShader:`uniform sampler2D map;uniform float time,day;uniform vec3 A[${ELEMENTS.length}],B[${ELEMENTS.length}],C[${ELEMENTS.length}],S[${ELEMENTS.length}];uniform float mist[${ELEMENTS.length}];varying vec2 q;varying vec4 vLook;varying float vAge,vHigh;
void main(){int e=int(vLook.z+.5);vec3 a,b,c,s;float m;for(int i=0;i<${ELEMENTS.length};i++)if(i==e){a=A[i];b=B[i];c=C[i];s=S[i];m=mist[i];}
 float k=vLook.x,seed=vLook.y,r=length(q),age=vAge;vec4 o=vec4(0.0);
 if(k<.5||k>3.5){                                                            // a puff of flame or mist: its edge is eaten away by moving noise
  float n=texture2D(map,q*vec2(.17,.26)+vec2(seed*7.3-age*.42,seed*3.1)).r,n2=texture2D(map,q*vec2(.42,.60)+vec2(seed*2.7-age*.75-time*.10,seed*9.7)).g;
  float dens=smoothstep(1.0,mix(.25,.02,age),r+(n-.5)*mix(.75,1.5,age)+(n2-.5)*mix(.35,.85,age))*smoothstep(.0,1.0,vHigh);   // no hard line where a puff meets the ground
  if(k>3.5){o=vec4(b*.030*dens*(1.0-age),0.0);}                              // the glow in the air round the root
  else if(m<.5){
   float h=dens*(1.16-age*1.75)*(.62+.76*n2),out_=smoothstep(.40,.76,age);
   vec3 f=mix(c,b,smoothstep(.06,.42,h));f=mix(f,a,smoothstep(.58,1.05,h));f*=dens*(1.0-out_)*(1.0-out_)*mix(1.0,.34,smoothstep(.0,.40,age))*(.55+.9*n);
   float cover=dens*(.17+.03*out_)*(1.0-smoothstep(.55,1.0,age))*smoothstep(.02,.20,age);o=vec4(f+s*(.12+.88*day)*cover*(.7+.6*n),cover);
  }else{
   float cover=dens*mix(.42,.15,smoothstep(.0,.5,age))*(1.0-smoothstep(.45,1.0,age));vec3 f=mix(a,mix(b,c,smoothstep(.4,1.0,age)),smoothstep(.02,.30,age))*(.62+.62*n2);o=vec4(f*cover*(.20+.80*day)+f*cover*.12,cover);
  }
 }else if(k<1.5){                                                            // an ember: a bright grain with a short tail that cools
  float x=q.x*.5+.5,w=abs(q.y)/max(.06,x),body=(1.0-smoothstep(.15,1.0,w))*smoothstep(.0,.55,x)*(1.0-smoothstep(.90,1.0,x));float cool=smoothstep(.15,1.0,age),fl=.55+.75*fract(sin(seed*91.7+floor(time*17.0+seed*9.0))*437.5);
  o=vec4(mix(a,mix(b,c,cool),mix(.40,1.0,cool))*body*fl*(1.0-smoothstep(.72,1.0,age))*(.4+.8*x)*1.5,body*.85*(1.0-smoothstep(.72,1.0,age)));   // it covers what is behind it, or it would be white before a bright sky
 }else if(k<2.5){                                                            // a drop
  float body=1.0-smoothstep(.25,1.0,r),glint=smoothstep(.55,.0,length(q-vec2(.25,.3)));o=vec4((b*.35+a*glint*.8)*body*(.22+.78*day),body*.38)*(1.0-smoothstep(.75,1.0,age));
 }else{                                                                      // a crystal: six small rays that flash when a face catches the light
  float an=atan(q.y,q.x),star=max(0.0,1.0-r)*pow(abs(cos(an*3.0)),mix(3.0,14.0,vLook.w)),core=1.0-smoothstep(.0,.42,r),flash=pow(max(0.0,sin(time*(5.0+vLook.w*9.0)+seed*61.0)),10.0);
  o=vec4(a*(core*.55+star*star*1.2)*(.35+6.5*flash)*(.45+.55*day),core*.10)*(1.0-smoothstep(.65,1.0,age))*smoothstep(.0,.06,age);
 }
 if(o.a<.0015&&max(o.r,max(o.g,o.b))<.0015)discard;gl_FragColor=o;
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`});
 const mesh=new THREE.Mesh(g,material);mesh.name='DragonBreath';mesh.frustumCulled=false;mesh.renderOrder=6;mesh.visible=false;mesh.castShadow=mesh.receiveShadow=false;mesh.raycast=()=>{};scene?.add(mesh);
 let next=0,time=0,live=0,warm=0;const seen=new Map(),jets=[],R=(a=1,b=0)=>b+Math.random()*(a-b),d=new THREE.Vector3(),e1=new THREE.Vector3(),e2=new THREE.Vector3(),lamp=new THREE.Vector3(),at=new THREE.Vector3();
 function put(kind,row,elem,x,y,z,vx,vy,vz,t,big,spare,ground=-1e9){const i=next++%N,j=i*4;rows[i]=row;P[j]=x;P[j+1]=y;P[j+2]=z;P[j+3]=big;vel[i*3]=vx;vel[i*3+1]=vy;vel[i*3+2]=vz;V[j+3]=0;K[j]=kind;K[j+1]=Math.random();K[j+2]=ELEMENTS.indexOf(elem);K[j+3]=spare;life[i]=full[i]=t;floor[i]=ground;return i;}
 const base=new Float32Array(N);
 /** One moment of one dragon's breath: `who` is anything that stays the same for that dragon, origin and way are in the world. */
 function blow(who,origin,way,elem='fire',dt=.016){
  const row=RAMP[elem]?RAMP[elem]:(elem='fire',RAMP.fire);dt=Math.min(.1,Math.max(0,dt));if(!dt)return false;let s=seen.get(who);if(!s||time-s.time>.25){s={at:origin.clone(),time,acc:0,spark:0,since:0,go:new THREE.Vector3()};seen.set(who,s);}
  d.subVectors(origin,s.at).divideScalar(dt);if(d.length()>60)d.set(0,0,0);s.go.lerp(d,.35);s.from=s.from||new THREE.Vector3();s.from.copy(s.at);s.at.copy(origin);s.time=time;s.since+=dt;
  d.copy(way).normalize();e1.set(-d.z,0,d.x);if(e1.lengthSq()<1e-6)e1.set(1,0,0);e1.normalize();e2.crossVectors(d,e1);
  // It lives: the push swells and sinks, the cone sways a little, and it starts thin.
  const start=Math.min(1,s.since/.16),swell=.86+.14*Math.sin(time*9.1)+.10*Math.sin(time*23.7+1.3),sway=.045*Math.sin(time*6.3)+.030*Math.sin(time*14.9),lift=.035*Math.sin(time*7.7+2),ground=groundAt(origin.x+d.x*2.6,origin.z+d.z*2.6);
  s.acc+=row.rate*dt;const n=Math.min(30,Math.floor(s.acc));s.acc-=n;
  for(let k=0;k<n;k++){const u=(k+Math.random())/n,th=R(6.283),off=Math.sqrt(Math.random())*row.spread*(1+.5*Math.random()),a=Math.cos(th)*off+sway,b=Math.sin(th)*off+lift,sp=row.speed*swell*R(1.12,.84)*(.35+.65*start),t0=u*dt,x=s.from.x+(origin.x-s.from.x)*(1-u),y=s.from.y+(origin.y-s.from.y)*(1-u),z=s.from.z+(origin.z-s.from.z)*(1-u),vx=(d.x+e1.x*a+e2.x*b)*sp+s.go.x*.9,vy=(d.y+e1.y*a+e2.y*b)*sp+s.go.y*.9,vz=(d.z+e1.z*a+e2.z*b)*sp+s.go.z*.9;
   const i=put(PUFF,row,elem,x+vx*t0,y+vy*t0,z+vz*t0,vx,vy,vz,row.life*R(1.18,.78),1,Math.max(ground,-1e4),ground);life[i]-=t0;base[i]=R(1.2,.8);}
  s.spark+=row.sparks*dt*start;while(s.spark>1){s.spark--;const th=R(6.283),off=Math.sqrt(Math.random())*(row.kind===CRYSTAL?.20:.26),sp=row.speed*R(1.15,.35),a=Math.cos(th)*off,b=Math.sin(th)*off,along=row.kind===CRYSTAL?R(1.6,.1):R(.5,.0);
   put(row.kind,row,elem,origin.x+d.x*along,origin.y+d.y*along,origin.z+d.z*along,(d.x+e1.x*a+e2.x*b)*sp+s.go.x*.8,(d.y+e1.y*a+e2.y*b)*sp+R(.9,-.2)+s.go.y*.8,(d.z+e1.z*a+e2.z*b)*sp+s.go.z*.8,row.kind===CRYSTAL?R(2.2,.9):row.kind===DROP?R(1.0,.5):R(1.5,.5),row.kind===CRYSTAL?.012+.044*Math.pow(Math.random(),2.0):row.kind===DROP?R(.018,.007):.004+.009*Math.pow(Math.random(),1.8),Math.random(),ground);}
  jets.push({x:origin.x+d.x*.85,y:origin.y+d.y*.85,z:origin.z+d.z*.85,row,start});return true;
 }
 /** A few embers, crystals or drops that a dragon loses in flight or at a gallop. go: its own speed. */
 function shed(elem,x,y,z,go,dt=0){const row=RAMP[elem]||RAMP.fire;if(!RAMP[elem])elem='fire';const cold=row.kind===CRYSTAL,big=cold?.012+.026*Math.pow(Math.random(),2):.005+.013*Math.pow(Math.random(),2.2);put(row.kind===DROP?CRYSTAL:row.kind,row,elem,x,y,z,go.x*R(.55,.12)+R(.8,-.8),go.y*.4+R(cold?.3:1.1,-.4),go.z*R(.55,.12)+R(.8,-.8),cold?R(1.7,.7):R(1.25,.35),big,Math.random());}
 /** Once a picture, after all the breathing. day: 1 noon .. 0 night. */
 function tick(dt,camera,day=1){
  dt=Math.min(.1,Math.max(0,dt));time+=dt;material.uniforms.time.value=time%1000;material.uniforms.day.value=day;live=0;
  for(let o=0;o<N;o++){const i=(next+o)%N;if(life[i]<=0)continue;life[i]-=dt;if(life[i]<=0)continue;const j=i*4,q=i*3,row=rows[i],age=1-life[i]/full[i],kind=K[j],puff=kind===PUFF,drag=Math.exp(-dt*(puff?row.drag:kind===CRYSTAL?1.9:.9));
   const seed=K[j+1]*40,rough=puff?age*2.4:kind===CRYSTAL?1.5:2.2;vel[q]=vel[q]*drag+Math.sin(time*5.1+seed)*rough*dt;vel[q+2]=vel[q+2]*drag+Math.cos(time*4.3+seed*1.7)*rough*dt;vel[q+1]=vel[q+1]*drag+(puff?row.rise*(.3+age*1.5):kind===CRYSTAL?-.55:kind===DROP?-6.5:.35)*dt+Math.sin(time*6.7+seed*2.3)*rough*.6*dt;
   P[j]+=vel[q]*dt;P[j+1]+=vel[q+1]*dt;P[j+2]+=vel[q+2]*dt;
   if(puff){P[j+3]=base[i]*(.040+row.grow*Math.pow(age,.86));const low=floor[i]+P[j+3]*.42;if(P[j+1]<low){P[j+1]=low;if(vel[q+1]<0){const push=-vel[q+1]*.5;vel[q+1]=0;const h=Math.hypot(vel[q],vel[q+2])||1;vel[q]+=vel[q]/h*push*.4+R(.5,-.5);vel[q+2]+=vel[q+2]/h*push*.4+R(.5,-.5);}}}
   else if(P[j+1]<floor[i]+.01){P[j+1]=floor[i]+.01;vel[q]*=.4;vel[q+2]*=.4;vel[q+1]=Math.abs(vel[q+1])*.15;}
   const w=live*4;dP[w]=P[j];dP[w+1]=P[j+1];dP[w+2]=P[j+2];dP[w+3]=P[j+3];dV[w]=vel[q];dV[w+1]=vel[q+1];dV[w+2]=vel[q+2];dV[w+3]=age;dK[w]=kind;dK[w+1]=K[j+1];dK[w+2]=K[j+2];dK[w+3]=K[j+3];live++;}
  g.instanceCount=live;mesh.visible=live>0;if(live)bP.needsUpdate=bV.needsUpdate=bK.needsUpdate=true;
  // The lamp stands in the fire that is nearest to the eye; it flickers, and dies down softly.
  let want=0,best=1e9;if(camera){at.setFromMatrixPosition(camera.matrixWorld);for(const j of jets){const D=(j.x-at.x)**2+(j.y-at.y)**2+(j.z-at.z)**2;if(D<best){best=D;want=j.row.power*j.start;lamp.set(j.x,j.y,j.z);LAMP.dfColour.value=j.row.lamp;}}}
  jets.length=0;warm+=(want-warm)*(1-Math.exp(-dt*(want>warm?14:6)));if(warm<.004)warm=0;const flick=.86+.10*Math.sin(time*21.3)+.08*Math.sin(time*37.1+1);
  if(warm&&camera){d.copy(lamp).applyMatrix4(camera.matrixWorldInverse);const v=LAMP.dfPlace.value;v[0]=d.x;v[1]=d.y;v[2]=d.z;v[3]=warm*flick*(1.35-.75*day);}else LAMP.dfPlace.value[3]=0;
  if(seen.size>24)for(const [k,s] of seen)if(time-s.time>2)seen.delete(k);
 }
 return {mesh,blow,shed,tick,elements:ELEMENTS,get live(){return live;},get light(){return LAMP.dfPlace.value[3];},dispose(){mesh.removeFromParent();g.dispose();material.uniforms.map.value.dispose();material.dispose();}};
}
