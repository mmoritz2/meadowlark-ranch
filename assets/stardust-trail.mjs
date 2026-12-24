// The stardust a magic horse leaves behind it at speed and in the air.
// Soft glowing grains and a few twinkling stars, one draw call for all of them. A grain gets its
// place, its drift, its life and its colour once, at its birth; the graphics card does the rest.
const COLOURS={
 galaxy:['#7f5cff','#e07bff','#6fb0ff'],
 fire:['#ff7a22','#ffc04a','#ff4a26'],
 ice:['#7fd0ff','#cfeeff','#8fa8ff'],
 aurora:['#3fe8b4','#7df0dc','#a58cff'],
 shadow:['#8a63ff','#5f6cff','#c79bff'],
 eclipse:['#ffa838','#ffd68a','#ff7a2a'],
 moonlit:['#b9ccff','#f2f5ff','#8fa9ee'],
 tide:['#36cfd6','#a4fbee','#3f8fe8'],
 glimmer:['#ffc83c','#fff0ac','#ff9f3c'],
 thorn:['#8fe03c','#dcff86','#4cb84a'],
 gloom:['#8a5ae0','#b99cff','#5a48c8'],
 petal:['#ff8fc4','#ffd3e6','#ff6fa0'],
 solar:['#ffa22e','#ffe89a','#ff6a2a'],
 opal:['#d9c4ff','#b8f2ea','#ffcfe4'],
 firefly:['#d8f25a','#ffe27a','#9fd860'],
 dawn:['#ffb27a','#ffd9a8','#ff8fa8'],
 camo:['#a9c06a','#e4e2a8','#7fa04c'],
};
const PLAIN=['#dfe8ff','#ffffff','#bccdf5'];
const VERTEX=`
attribute vec4 birth;   // place, time of birth
attribute vec4 drift;   // speed, length of life
attribute vec4 grain;   // colour, lot
uniform float clock;
varying vec2 vAt;
varying vec3 vTint;
varying float vStar,vLight;
void main(){
 vAt=position.xy;vTint=grain.rgb;
 float lot=grain.w,age=clock-birth.w,k=drift.w>0.?age/drift.w:1.;
 if(k<0.||k>=1.){vStar=0.;vLight=0.;gl_Position=vec4(2.,2.,2.,1.);return;}
 // The air soon slows a grain down; then it sways and sinks.
 vec3 at=birth.xyz+drift.xyz*(1.-exp(-1.7*age))/1.7;
 at+=.06*age*vec3(sin(age*2.3+lot*40.),.7*sin(age*1.7+lot*71.),cos(age*2.1+lot*53.));
 at.y-=.09*age*age;
 vec4 seen=viewMatrix*vec4(at,1.);
 float far=max(.01,-seen.z);
 vStar=step(.915,fract(lot*7.31));
 float size=mix(mix(.030,.085,pow(fract(lot*13.7),2.)),mix(.20,.34,fract(lot*23.9)),vStar);
 size*=smoothstep(0.,.10,k)*(1.-.55*k*k);
 // Never a big blob in front of the eye, never thinner than a dot of the screen far away.
 size=clamp(size,far*.0024,far*mix(.022,.055,vStar));
 float turn=lot*6.283+age*(fract(lot*5.3)-.5)*1.6;
 seen.xy+=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*position.xy*size;
 float twinkle=.5+.5*sin(clock*(6.+7.*fract(lot*3.1))+lot*60.);
 vLight=smoothstep(0.,.08,k)*(1.-smoothstep(.5,1.,k))*mix(.45,1.,twinkle*twinkle)*smoothstep(.45,1.7,far);
 gl_Position=projectionMatrix*seen;
}`;
const FRAGMENT=`
varying vec2 vAt;
varying vec3 vTint;
varying float vStar,vLight;
void main(){
 float r=length(vAt),rim=1.-smoothstep(.55,1.,r);
 float halo=exp(-r*r*mix(7.,26.,vStar))*rim,heart=exp(-r*r*mix(60.,320.,vStar));
 vec2 a=abs(vAt);
 float rays=(exp(-a.x*27.)*exp(-a.y*4.2)+exp(-a.y*27.)*exp(-a.x*4.2))*rim*vStar;
 // Premultiplied: the glow is added, and still keeps its colour in front of a bright sky.
 vec3 light=vTint*(halo*.75+rays*1.1)+mix(vTint,vec3(1.),.72)*(heart*1.5+rays*rays*.7);
 float cover=clamp(halo*.45+heart*.6+rays*.55,0.,1.);
 gl_FragColor=vec4(light,cover)*vLight;
 if(gl_FragColor.a<.003)discard;
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;

export function createStardust({THREE,count=280,random=Math.random}){
 const geometry=new THREE.InstancedBufferGeometry();
 geometry.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));
 geometry.setIndex([0,1,2,0,2,3]);
 const attribute=name=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(count*4),4);a.setUsage(THREE.DynamicDrawUsage);geometry.setAttribute(name,a);return a;};
 const birth=attribute('birth'),drift=attribute('drift'),grain=attribute('grain');
 geometry.instanceCount=count;
 const material=new THREE.ShaderMaterial({name:'Stardust',uniforms:{clock:{value:0}},vertexShader:VERTEX,fragmentShader:FRAGMENT,transparent:true,depthWrite:false,
  blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor});
 const object=new THREE.Mesh(geometry,material);
 object.name='Stardust trail';object.frustumCulled=false;object.visible=false;object.matrixAutoUpdate=false;object.renderOrder=3;
 object.raycast=()=>{};
 const palettes=new Map(),last={x:0,y:0,z:0,known:false};
 let next=0,due=0,until=-1;
 // look: the name of a magic coat, or the colour a rider chose for the trail
 function palette(look){
  const key=String(look);let list=palettes.get(key);
  if(!list){
   const chosen=key[0]==='#';
   list=(COLOURS[key]||(chosen?[key,key,key]:PLAIN)).map(c=>new THREE.Color(c));
   if(chosen){list[1].lerp(new THREE.Color('#ffffff'),.45);list[2].offsetHSL(-.03,0,-.08);}
   palettes.set(key,list);
  }
  return list;
 }
 // active: the horse is fast enough or flies. x, y, z: its feet. heading: where it looks.
 function update(dt,{active=false,look='#ffe28a',x=0,y=0,z=0,heading=0}={}){
  const clock=material.uniforms.clock;
  clock.value+=dt;
  if(active){
   const list=palette(look),sin=Math.sin(heading),cos=Math.cos(heading);
   let bx=0,by=0,bz=0;
   if(last.known){bx=last.x-x;by=last.y-y;bz=last.z-z;if(bx*bx+by*by+bz*bz>36)bx=by=bz=0;}   // after a jump to another place nothing in between
   const step=Math.max(dt,.001);
   due=Math.min(due+dt*125,24);
   while(due>=1){
    due--;
    const i=next;next=(next+1)%count;
    const way=random(),back=1+random()*1.35,side=(random()-.5)*.62,life=.9+random()*1.5;
    // Spread along the way of this frame, so that a slow frame leaves no heaps.
    birth.setXYZW(i,x+bx*way-sin*back+cos*side,y+by*way+.55+random()*.9,z+bz*way-cos*back-sin*side,clock.value-dt*way);
    drift.setXYZW(i,-bx/step*.10+(random()-.5)*.9,-by/step*.10+.15+random()*.75,-bz/step*.10+(random()-.5)*.9,life);
    const c=list[random()<.55?0:random()<.6?1:2];
    grain.setXYZW(i,c.r,c.g,c.b,random());
    until=Math.max(until,clock.value+life);
   }
   birth.needsUpdate=drift.needsUpdate=grain.needsUpdate=true;
   last.x=x;last.y=y;last.z=z;
  }else due=0;
  last.known=active;
  object.visible=clock.value<until;
  if(!object.visible&&!active&&clock.value>600){clock.value=0;until=-1;drift.array.fill(0);drift.needsUpdate=true;}   // a small clock stays an exact clock
 }
 return {object,update,dispose(){object.removeFromParent();geometry.dispose();material.dispose();}};
}
