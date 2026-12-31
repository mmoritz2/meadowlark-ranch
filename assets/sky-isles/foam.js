/* What the clouds do when somebody flies into them: soft heaps of white that roll away behind the hooves and the wing tips, and wisps that
   come toward the rider. One draw call; the light is the light of the sea of clouds. */
const VERT=`attribute vec4 iAt,iSay;attribute vec2 iGo;uniform float uTime;varying vec2 vUv;varying float vA,vSeed,vUp;
 void main(){float age=(uTime-iAt.w)/iSay.z;vUv=position.xy;vSeed=iSay.y;vA=0.;vUp=0.;gl_Position=vec4(2.,2.,2.,1.);if(age<0.||age>=1.)return;
  float grow=iSay.x*(.42+.58*sqrt(age)),turn=(iSay.y-.5)*(1.6+age*1.2)+iSay.y*6.283;float gone=1.-exp(-age*2.6);vec3 at=iAt.xyz+vec3(iGo.x*gone,iSay.w*iSay.z*age*(1.-.45*age),iGo.y*gone);
  vec2 q=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*position.xy;vec4 v=viewMatrix*vec4(at,1.);vUp=q.y;float d=-v.z;v.xy+=q*grow;gl_Position=projectionMatrix*v;
  vA=smoothstep(0.,.10,age)*pow(1.-age,1.5)*smoothstep(4.5,11.5,d);}`;
const FRAG=`uniform sampler2D uB;uniform vec3 uSun,uSky,uShade,uHaze;varying vec2 vUv;varying float vA,vSeed,vUp;
 void main(){float r=length(vUv);if(r>=1.||vA<.004)discard;vec2 s=vec2(vSeed*7.3,vSeed*3.1);float a=texture2D(uB,vUv*.085+s).b,b=texture2D(uB,vUv*.21+s.yx).b,n=a*.62+b*.38;
  float body=smoothstep(.0,.62,(1.-r)*1.25+(n-.52)*1.5-.18);float k=body*vA*.62;if(k<.004)discard;
  float lit=smoothstep(-.9,.9,vUp+(n-.5)*1.4);vec3 c=mix(uShade,uSky,.24)*mix(.66,1.06,lit)+uSun*mix(.24,.95,lit);
  gl_FragColor=vec4(mix(c,uHaze,.10),k);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`;
export function createFoam(T,{clouds,small=false,random=Math.random}){
 const N=small?60:170,g=new T.InstancedBufferGeometry(),q=new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]);g.setAttribute('position',new T.BufferAttribute(q,3));g.setIndex([0,1,2,0,2,3]);
 const at=new T.InstancedBufferAttribute(new Float32Array(N*4).fill(-1e4),4),say=new T.InstancedBufferAttribute(new Float32Array(N*4).fill(1),4);at.setUsage(T.DynamicDrawUsage);say.setUsage(T.DynamicDrawUsage);g.setAttribute('iAt',at);g.setAttribute('iSay',say);const go=new T.InstancedBufferAttribute(new Float32Array(N*2),2);go.setUsage(T.DynamicDrawUsage);g.setAttribute('iGo',go);g.instanceCount=N;g.boundingSphere=new T.Sphere(new T.Vector3(),1e6);
 const u=clouds.u,time={value:0},m=new T.ShaderMaterial({name:'Sky islands | cloud spray',uniforms:{uB:u.uB,uSun:u.uSun,uSky:u.uSky,uShade:u.uShade,uHaze:u.uHaze,uTime:time},vertexShader:VERT,fragmentShader:FRAG,transparent:true,depthWrite:false,fog:false}),mesh=new T.Mesh(g,m);mesh.name=m.name;mesh.frustumCulled=false;mesh.renderOrder=3;mesh.visible=false;
 let next=0,owed=0,wisps=0,last=-1e9,clock=0;const put=(x,y,z,size,life,rise,gx=0,gz=0,late=0)=>{const i=next;next=(next+1)%N;at.setXYZW(i,x,y,z,clock+late);say.setXYZW(i,size,random(),life,rise);last=clock+late+life;go.setXY(i,gx,gz);at.needsUpdate=say.needsUpdate=go.needsUpdate=true;};
 return {mesh,get count(){return clock<last?1:0;},
  /** `y` metres over the clouds; `on` while flying with nothing but clouds below */
  tick(dt,{on,x,y,z,heading,speed}){clock+=dt;time.value=clock;const k=on&&speed>2?Math.max(0,Math.min(1,(17-y)/8)):0;
   if(k>0){const s=Math.sin(heading),c=Math.cos(heading),v=Math.min(1.3,speed/9);owed+=dt*(small?16:44)*k*v;
    while(owed>=1){owed--;const n=random(),tip=n>.62,side=tip?(random()<.5?-1:1)*(2.6+random()*1.1):(random()-.5)*2.2,back=tip?.6+random()*1.2:-1.7+random()*3.1;put(x-s*back+c*side,y-(tip?.1:.15)-random()*(tip?.5:1.1),z-c*back-s*side,(tip?.8:1.15)+random()*1.2,1.4+random()*1.4,.35+random()*.55,s*speed*(.35+.35*random()),c*speed*(.35+.35*random()));}
    wisps+=dt*(small?1.6:3.4)*k*v;while(wisps>=1){wisps--;const far=20+random()*14,side=(random()<.5?-1:1)*(1.8+random()*9);put(x+s*far+c*side,y-1.6-random()*2.6,z+c*far-s*side,2.6+random()*3.2,3.2+random(),.12);}}
   else owed=wisps=0;mesh.visible=clock<last;},
  dispose(){g.dispose();m.dispose();}};
}
