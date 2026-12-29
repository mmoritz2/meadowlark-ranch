/* Where the drops land: small crowns of water on the ground round the camera, and rings on the lake and the river.
   One draw. Each one lives a third of a second; only a new one asks where the ground is. */
export function createSplashes({THREE:T,scene,groundAt,waterAt,count=90}){
 const geo=new T.InstancedBufferGeometry();
 geo.setAttribute('position',new T.BufferAttribute(new Float32Array([-1,0,-1,1,0,-1,1,0,1,-1,0,1]),3));geo.setIndex([0,2,1,0,3,2]);
 const at=new Float32Array(count*4),how=new Float32Array(count*2),life=new Float32Array(count).fill(-1),A=new T.InstancedBufferAttribute(at,4),B=new T.InstancedBufferAttribute(how,2);
 A.setUsage(T.DynamicDrawUsage);B.setUsage(T.DynamicDrawUsage);geo.setAttribute('at',A);geo.setAttribute('how',B);geo.instanceCount=0;
 const u={now:{value:0},color:{value:new T.Color('#e6eef4')},opacity:{value:.5}};
 const mat=new T.ShaderMaterial({name:'Rain splashes',uniforms:u,transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:`uniform float now;attribute vec4 at;attribute vec2 how;varying vec2 vP;varying float vAge;varying float vWet;varying float vFar;
   void main(){vP=position.xz;vAge=clamp((now-at.w)/how.y,0.,1.);vWet=how.x;
    float r=(vWet>.5?mix(.02,.17,sqrt(vAge)):mix(.022,.052,sqrt(vAge)));
    vec3 p=at.xyz+vec3(position.x*r,0.,position.z*r);vFar=1.-smoothstep(7.,11.,distance(at.xyz,cameraPosition));
    // On the ground the crown stands up a little, facing you; on the water it lies flat.
    if(vWet<.5){vec3 side=normalize(cross(vec3(0.,1.,0.),cameraPosition-at.xyz)+vec3(1e-5,0.,0.));p=at.xyz+side*position.x*r+vec3(0.,(position.z*.5+.5)*r*1.25*(1.-vAge*.4),0.);}
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
  fragmentShader:`uniform vec3 color;uniform float opacity;varying vec2 vP;varying float vAge;varying float vWet;varying float vFar;
   void main(){float a;
    if(vWet>.5){float d=length(vP);a=smoothstep(.70,.86,d)*smoothstep(1.,.90,d)*(1.-vAge)*.75;}
    else{float x=vP.x,y=vP.y*.5+.5;a=smoothstep(.30,.0,abs(y-.05-.10*x*x))*smoothstep(.95,.35,abs(x))*(1.-vAge)*(1.-vAge)*.7;
     // five beads thrown out of it, up and down again
     for(int k=0;k<5;k++){float s=float(k)-2.,up=.92-.17*s*s;vec2 at2=vec2(s*.42*vAge+s*.05,.06+up*3.4*vAge*(1.-vAge));a+=smoothstep(.13,.03,length(vec2(x,y)-at2))*(1.-vAge*.7)*.85;}}
    if(a*vFar<.01)discard;gl_FragColor=vec4(color,a*vFar*opacity);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`});
 const mesh=new T.Mesh(geo,mat);mesh.name='Rain splashes';mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=6;mesh.raycast=()=>{};scene.add(mesh);
 let clock=0,owed=0,next=0;const view=new T.Vector3();
 return {mesh,count,tick(dt,{camera,amount,light=1,dice=Math.random}){
  const on=amount>.03;if(mesh.visible!==on)mesh.visible=on;if(!on){owed=0;geo.instanceCount=0;return 0;}
  clock+=dt;u.now.value=clock;u.color.value.set('#e6eef4').multiplyScalar(light);geo.instanceCount=count;
  owed=Math.min(8,owed+dt*count*2.6*amount);camera.getWorldDirection(view);const flat=Math.hypot(view.x,view.z)||1,fx=view.x/flat,fz=view.z/flat;let made=0;
  while(owed>=1){owed--;made++;const i=next;next=(next+1)%count;const far=1.2+9*Math.sqrt(dice()),side=(dice()*2-1)*(.7+far*.55),x=camera.position.x+fx*far-fz*side,z=camera.position.z+fz*far+fx*side,g=groundAt(x,z),w=waterAt?.(x,z)||0;
   at[i*4]=x;at[i*4+1]=g+(w>.03?w+.012:.012);at[i*4+2]=z;at[i*4+3]=clock;how[i*2]=w>.03?1:0;how[i*2+1]=w>.03?.62:.26+.12*dice();life[i]=clock;}
  if(made){A.needsUpdate=true;B.needsUpdate=true;}return made;
 },dispose(){mesh.removeFromParent();geo.dispose();mat.dispose();}};
}
