/* Rain as fine blurred streaks around the camera. The graphics card moves the
   drops, so a shower costs one draw call and no work on the processor, and it
   falls on hilltops too because it follows the camera instead of sea level. */
export function createRainStreaks({THREE,scene,count=3000}){
 const geo=new THREE.InstancedBufferGeometry();
 geo.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,0,0,1,0,0,1,1,0,-1,1,0]),3));
 geo.setIndex([0,1,2,0,2,3]);
 const seed=new Float32Array(count*4);for(let i=0;i<seed.length;i++)seed[i]=Math.random();
 geo.setAttribute('seed',new THREE.InstancedBufferAttribute(seed,4));geo.instanceCount=count;
 const uniforms={time:{value:0},drift:{value:new THREE.Vector2()},slant:{value:new THREE.Vector2(1.7,.9)},color:{value:new THREE.Color('#dfe9f0')},opacity:{value:.34}};
 const material=new THREE.ShaderMaterial({name:'Rain streaks',uniforms,transparent:true,depthWrite:false,side:THREE.DoubleSide,
  vertexShader:`
   uniform float time;uniform vec2 drift,slant;attribute vec4 seed;varying vec2 vAcross;varying float vFade;
   void main(){
    // A box of air that repeats around the camera, so no drop ever jumps.
    vec3 size=vec3(26.,15.,26.),wind=vec3(slant.x,-15.,slant.y)*mix(.85,1.15,seed.w);
    vec3 p=seed.xyz*size+vec3(drift.x,-15.*time,drift.y)*mix(.85,1.15,seed.w);
    p=mod(p-cameraPosition+size*.5,size)-size*.5+cameraPosition;
    vec3 fall=normalize(wind),view=p-cameraPosition;
    float far=length(view);
    vec3 side=normalize(cross(fall,view)+vec3(1e-5,0.,0.));
    // Never thinner than about a pixel: fainter instead, so far rain is a veil.
    float want=.0032,least=far*.0011,width=max(want,least);
    p+=side*position.x*width-fall*position.y*mix(.45,.8,seed.w);
    vAcross=vec2(position.x,position.y);
    vFade=want/width*smoothstep(1.4,5.,far)*(1.-smoothstep(9.5,13.,far))*mix(.5,1.,seed.w)*1.5;
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   }`,
  fragmentShader:`
   uniform vec3 color;uniform float opacity;varying vec2 vAcross;varying float vFade;
   void main(){
    float body=(1.-vAcross.x*vAcross.x)*smoothstep(0.,.35,vAcross.y)*smoothstep(1.,.65,vAcross.y);
    gl_FragColor=vec4(color,body*vFade*opacity);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`});
 const mesh=new THREE.Mesh(geo,material);mesh.name='Rain streaks';mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=6;scene.add(mesh);
 // The drops carry the sky's light: pale by day, dim after dark.
 // The wind only ever changes how fast they drift from where they are, so a gust bends the rain and never throws it about.
 let last=0;const lean=new THREE.Vector2(1.7,.9);
 return {mesh,update(t,light){const dt=Math.max(0,Math.min(.1,t-last));last=t;uniforms.time.value=t%600;uniforms.slant.value.lerp(lean,1-Math.exp(-dt*1.6));uniforms.drift.value.addScaledVector(uniforms.slant.value,dt);if(light!==undefined)uniforms.color.value.set('#dfe9f0').multiplyScalar(light);},
  /** amount 0..1: a few drops, a shower, a downpour. wind 0..1 */
  fall(amount,wind=.3){mesh.visible=amount>.012;if(!mesh.visible)return;geo.instanceCount=Math.round(count*Math.min(1,.10+.95*amount));uniforms.opacity.value=.22+.26*amount;lean.set(.94,.34).multiplyScalar(.6+6.4*wind);}};
}
