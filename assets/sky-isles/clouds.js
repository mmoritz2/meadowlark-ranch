/* The sea of clouds under the islands. What drifts is one picture of round cloud heads (tools/sky-isles/clouds.py). A net of land-sized
   waves carries it; over that lies a second, thinner net, lifted a few metres, and from there every ray walks a few steps into the cloud
   until it is full: so the heads have soft edges one can see through, as real ones have. Every point asks the picture whether a higher
   head stands between it and the sun, so a low sun draws long blue shadows over the clouds; the islands throw theirs as well. Close to
   the eye the cloud thins out: nobody ever looks at its surface as at a wall. Two draw calls. */
export const TILE=640,HIGH=46,LIFT=10;
export const BILLOW=new URL('../textures/sky-isles/billow.webp?v=1',import.meta.url).href;
/* uUp: the whole sea comes up to meet whoever goes down to it */
const FIELD=`uniform sampler2D uB;uniform vec2 uDrift;uniform float uFlat,uUp;
 const mat2 TURN=mat2(.8,.6,-.6,.8);
 vec2 at1(vec2 p){return (p+uDrift)/${TILE}.;}vec2 at2(vec2 p){return TURN*(p+uDrift*1.6)/${(TILE*3.1).toFixed(1)}+.37;}
 float highL(vec2 p,float l){return (textureLod(uB,at1(p),l).b*.80+textureLod(uB,at2(p),max(0.,l-1.6)).b*.62-.98)*${HIGH}.*uFlat+uUp;}`;
const LIGHT=`uniform vec3 uSunDir,uSun,uSky,uShade,uHaze;uniform float uFar,uGlow;uniform vec4 uIsle[3];varying vec3 vP;varying float vD;
 vec3 lightAt(vec3 q,vec3 V,float thick,float near,float far){vec2 p=q.xz;vec3 a=texture2D(uB,at1(p)).rgb,b=texture2D(uB,at2(p)).rgb;
  // on a steep side the picture, laid on from above, would be drawn out into stripes: there it is taken softer, and the small heads lean over
  float steep=smoothstep(.35,.95,length(a.rg*2.-1.));a=mix(a,texture2D(uB,at1(p),2.6).rgb,steep*.8);vec3 s=texture2D(uB,at1(p+q.y*vec2(.9,-.6))*3.7+.21,steep).rgb;
  vec2 l1=a.rg*2.-1.,l2=(b.rg*2.-1.)*TURN,l3=s.rg*2.-1.;vec3 N=normalize(vec3(l1.x*.80+l2.x*.42+l3.x*.34*near,1.05-.34*uFlat+1.0*far,l1.y*.80+l2.y*.42+l3.y*.34*near));
  float h=highL(p,1.+2.4*steep),wide=highL(p,5.2),hollow=clamp(.52+(h-wide)/24.,0.,1.);
  // is there a higher head between here and the sun? or one of the islands?
  float flat_=max(length(uSunDir.xz),.05),rise=max(uSunDir.y,.03)/flat_,sh=0.;vec2 go=uSunDir.xz/flat_;
  sh=max(sh,(highL(p+go*14.,2.+steep)-h-rise*14.)/9.*(1.-.6*steep));sh=max(sh,(highL(p+go*36.,3.)-h-rise*36.)/14.);sh=max(sh,(highL(p+go*90.,4.)-h-rise*90.)/22.);sh=1.-clamp(sh,0.,1.);sh=mix(sh,1.,far*.6);
  for(int i=0;i<3;i++){vec2 c=p+go*(uIsle[i].w-h)/rise-uIsle[i].xy;sh*=1.-.72*smoothstep(uIsle[i].z*1.12,uIsle[i].z*.74,length(c))*step(.02,uSunDir.y);}
  float ndl=dot(N,uSunDir),lit=smoothstep(-.42,1.05,ndl)*mix(.20,1.,sh)*smoothstep(-.08,.06,uSunDir.y);
  float ahead=clamp(dot(-V,uSunDir)*.5+.5,0.,1.),seam=pow(ahead,9.)*(1.-.75*thick)*uGlow;           // light that comes through a thin edge
  vec3 c=mix(uShade,uSky,.18+.22*clamp(N.y,0.,1.))*mix(.60,1.04,hollow);c+=uSun*lit*mix(.66,1.,hollow);c+=uSun*seam*(1.6*sh+.3);
  return c;}
 vec3 away(vec3 c){float k=1.-exp(-vD*uFar*vD*uFar*3.2);return mix(c,uHaze,k);}`;
const OUT=`
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`;
function net(T,n,first,fine,edge,grow,reach){const rings=[0],P=[],I=[];for(let r=first;r<reach;){rings.push(r);r+=r<540?fine:(r-540)*grow+fine*1.3;}rings.push(reach);
 for(const r of rings)for(let i=0;i<n;i++){const a=(i+(P.length/3/n%2)*.5)/n*Math.PI*2;P.push(Math.cos(a)*r,0,Math.sin(a)*r);}
 for(let k=0;k<rings.length-1;k++)for(let i=0;i<n;i++){const j=(i+1)%n,a=k*n+i,b=k*n+j,c=a+n,d=b+n;I.push(a,b,c,b,d,c);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);g.boundingSphere=new T.Sphere(new T.Vector3(),reach*1.1);return g;}
export function createCloudSea(T,{map,small=false,reach=9000,isles=[]}){
 const u={uB:{value:map},uDrift:{value:new T.Vector2()},uSunDir:{value:new T.Vector3(.4,.7,.3).normalize()},uSun:{value:new T.Color(1,.96,.9)},uSky:{value:new T.Color(.42,.6,.86)},uShade:{value:new T.Color(.5,.62,.8)},uHaze:{value:new T.Color(.75,.85,.94)},uFar:{value:1/2300},uGlow:{value:.5},uFlat:{value:1},uUp:{value:0},uTime:{value:0},
  uIsle:{value:[0,1,2].map(i=>isles[i]?new T.Vector4(isles[i].x,isles[i].z,isles[i].r,isles[i].base-8):new T.Vector4(0,0,.001,0))}};
 const VERT=lift=>FIELD+`varying vec3 vP;varying float vD;void main(){vec3 p=position;float r=length(p.xz),far=smoothstep(700.,5200.,r);p.y=highL(p.xz,${small?'3.6':'3.0'})*(1.-far*.75)${lift?`+${LIFT}.*(1.-smoothstep(500.,1300.,r))`:`-1.5*(1.-smoothstep(500.,1300.,r))`};vP=p;vec4 v=viewMatrix*modelMatrix*vec4(p,1.);vD=length(v.xyz);gl_Position=projectionMatrix*v;}`;
 const common={uniforms:u,transparent:true,fog:false};u.uEye={value:new T.Vector3()};
 const deep=new T.ShaderMaterial({...common,name:'Sky islands | clouds',depthWrite:true,vertexShader:VERT(false),fragmentShader:FIELD+LIGHT+`uniform vec3 uEye;void main(){vec3 V=normalize(uEye-vP);float near=1.-smoothstep(40.,420.,vD),far=smoothstep(500.,4200.,vD);vec3 c=away(lightAt(vP,V,1.,near,far));gl_FragColor=vec4(c,smoothstep(8.,60.,vD)*(1.-smoothstep(3200.,8600.,vD)));`+OUT});
 const steps=small?6:10,soft=new T.ShaderMaterial({...common,name:'Sky islands | cloud edges',depthWrite:false,vertexShader:VERT(true),fragmentShader:FIELD+LIGHT+`uniform vec3 uEye;
  void main(){vec3 d=normalize(vP-uEye);if(d.y<-.5)discard;   // soft edges are for looking across; from above they would only smear the sides of the heads
   float lod=clamp(log2(vD/240.),0.,5.),near=1.-smoothstep(60.,520.,vD),SOFT=4.6+vD*.007,s=0.,T=1.;vec3 hit=vec3(0.);float full=0.;
   for(int i=0;i<${steps};i++){vec3 q=vP+d*s;float h=highL(q.xz,lod);
    ${small?'':'vec2 o=q.y*vec2(.9,-.6);h+=((textureLod(uB,at1(q.xz+o)*5.3+.13,lod+1.).b-.5)*9.+(textureLod(uB,at1(q.zx+o)*13.7+.51,lod+1.).b-.5)*3.6)*near;'}
    float gap=q.y-h,dens=smoothstep(SOFT,-SOFT*.7,gap),step_=max(1.3+vD*.004,gap*.5)*(1.+float(i)*.10),a=1.-exp(-dens*step_*.17);hit+=q*T*a;full+=T*a;T*=1.-a;s+=step_;if(T<.03)break;}
   if(full<.012)discard;hit/=full;float far=smoothstep(500.,4200.,vD);vec3 c=away(lightAt(hit,-d,full,near,far));
   gl_FragColor=vec4(c,full*smoothstep(.50,.20,-d.y)*smoothstep(6.,52.,vD)*(1.-smoothstep(700.,1250.,length(vP.xz))));`+OUT});
 const sea=new T.Group(),a=new T.Mesh(net(T,small?220:420,small?13:8,small?12:6,0,.13,reach),deep),b=new T.Mesh(net(T,small?150:260,small?18:11,small?17:10,0,.16,1260),soft);
 a.name='Sky islands | clouds';b.name='Sky islands | cloud edges';a.renderOrder=-2;b.renderOrder=-1;a.frustumCulled=b.frustumCulled=false;sea.add(a,b);sea.name='Sky islands | sea of clouds';
 return {sea,u,deep:a,soft:b};}
