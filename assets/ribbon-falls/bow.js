/* The rainbow in the spray. It is not painted anywhere: it stands where a real one would stand, 42 degrees round the place exactly
   opposite the sun, and only where there are drops in the air. So it moves as you ride. When the moon shines it is a moonbow, nearly white. */
export function createBow(T){
 const u={sun:{value:new T.Vector3(0,1,0)},power:{value:0},pale:{value:0},time:{value:0}},m=new T.ShaderMaterial({name:'Ribbon Falls | rainbow',transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:u,
  vertexShader:'varying vec3 vP;varying vec2 vU;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader:`uniform vec3 sun;uniform float power,time,pale;varying vec3 vP;varying vec2 vU;
   vec3 hue(float a){return clamp(vec3(1.-abs(a-.86)*2.6,1.-abs(a-.50)*2.7,1.-abs(a-.16)*2.8),0.,1.);}
   void main(){float c=dot(normalize(vP-cameraPosition),-sun),deg=degrees(acos(clamp(c,-1.,1.)));float a=(deg-40.2)/2.3,b=(53.2-deg)/3.2;
    vec3 col=hue(a)*smoothstep(-.12,.15,a)*smoothstep(1.12,.85,a)+.16*hue(b)*smoothstep(-.1,.2,b)*smoothstep(1.1,.8,b);col+=vec3(.05)*smoothstep(41.,30.,deg);
    vec2 p=(vU-vec2(.5,.30))*vec2(2.,1.55);float d=exp(-dot(p,p)*2.1)*smoothstep(0.,.10,vU.y)*smoothstep(1.,.75,vU.y)*smoothstep(0.,.12,vU.x)*smoothstep(1.,.88,vU.x);
    d*=.82+.18*sin(time*.7+vP.x*.9)*sin(time*.43+vP.y*1.1);col=mix(col,vec3(.55,.62,.72)*max(col.r,max(col.g,col.b)),pale);gl_FragColor=vec4(col*power*d,1.);if(max(col.r,max(col.g,col.b))*power*d<.003)discard;}`});
 const mesh=new T.Mesh(new T.PlaneGeometry(13,10.5),m);mesh.name='Ribbon Falls | rainbow';mesh.position.set(.2,4.0,4.9);mesh.rotation.x=-.12;mesh.renderOrder=9;mesh.visible=false;mesh.raycast=()=>{};mesh.userData.collisionIgnore=true;let k=0,lamp=null;const off=new T.Vector3();
 return {mesh,u,tick(G,far,dt=.016){const s=lamp||=G.scene.children.find(o=>o.isDirectionalLight),w=G.weather?.now,up=s?u.sun.value.copy(s.position).sub(s.target?.position||off).normalize().y:0;
  // the lower the sun, the higher the bow; over 42 degrees it lies under the horizon, where only somebody on a rock sees it
  // by moonlight there is a bow as well, thin and nearly white: a moonbow
  const T_=G.time?.dayT?.()??.5,day=Math.max(0,Math.min(1,(T_-.225)/.04,(.845-T_)/.04));u.pale.value=.88*(1-day);
  const want=(.34+.66*day)*(far<70&&up>.04&&s?.visible!==false?Math.min(1,(s?.intensity??0)/2)*(1-Math.min(1,(w?.cloud??0)*1.1))*(1-(w?.rain??0)*.5):0);k+=(want-k)*(1-Math.exp(-1.8*dt));u.power.value=.42*k;u.time.value=performance.now()/1000;mesh.visible=k>.02;}};
}
