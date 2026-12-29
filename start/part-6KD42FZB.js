const __home=p=>new URL(p,document.baseURI).href;
function createSnowfall(T,{uTime,high=5200,box=[42,18,42]}){let g=new T.BufferGeometry,p=new Float32Array(high*3),v=new Float32Array(high*4),a=7,r=()=>(a=a*16807%2147483647)/2147483647;for(let i=0;i<high;i++)p[i*3]=r(),p[i*3+1]=r(),p[i*3+2]=r(),v[i*4]=r(),v[i*4+1]=r(),v[i*4+2]=r(),v[i*4+3]=r();g.setAttribute("position",new T.BufferAttribute(p,3)),g.setAttribute("v",new T.BufferAttribute(v,4)),g.boundingSphere=new T.Sphere(new T.Vector3,1e5);let uniforms={...T.UniformsUtils.clone(T.UniformsLib.fog),uTime,uEye:{value:new T.Vector3},uBox:{value:new T.Vector3(...box)},uPx:{value:900},uSky:{value:new T.Color(.6,.68,.8)},uAmount:{value:0},uL0:{value:new T.Vector4(0,-99,0,0)},uL1:{value:new T.Vector4(0,-99,0,0)}},m=new T.ShaderMaterial({name:"Wreath Road snowfall",transparent:!0,depthWrite:!1,fog:!0,uniforms,vertexShader:`attribute vec4 v; uniform vec3 uEye,uBox; uniform float uTime,uPx,uAmount; uniform vec4 uL0,uL1; varying float vA; varying float vWarm; varying float vSoft;
#include <fog_pars_vertex>
float near(vec4 l,vec3 p){vec3 d=l.xyz-p;return l.w/(1.+dot(d,d)*1.1);}
void main(){float fall=.62+.85*v.x;vec3 p=position*uBox;p.y-=uTime*fall;
 p.x+=uTime*(.34+.26*v.y)+.42*sin(uTime*(.5+v.z)+v.w*40.);p.z+=uTime*.16+.36*cos(uTime*(.42+v.y*.7)+v.x*50.);
 vec3 lo=uEye-uBox*vec3(.5,.42,.5);p=lo+mod(p-lo,uBox);
 vec4 mvPosition=viewMatrix*vec4(p,1.);float d=max(.05,-mvPosition.z);gl_Position=projectionMatrix*mvPosition;
 float size=(.021+.036*v.z*v.z)*uPx/d;vSoft=smoothstep(3.5,.9,d);
 vec3 e=abs(p-uEye)/uBox;float edge=1.-smoothstep(.36,.5,max(e.x,e.z));
 vA=uAmount*edge*smoothstep(.45,1.5,d)*min(1.,size/1.35)*mix(1.,.34,vSoft)*(.66+.34*v.y);gl_PointSize=clamp(size,1.35,26.);
 vWarm=near(uL0,p)+near(uL1,p);
#include <fog_vertex>
}`,fragmentShader:`uniform vec3 uSky; varying float vA; varying float vWarm; varying float vSoft;
#include <common>
#include <fog_pars_fragment>
void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.||vA<.004)discard;float a=mix(1.-smoothstep(.25,1.,r),(1.-r)*(1.-r)*.9,vSoft);
 vec3 c=uSky+vec3(1.,.52,.2)*vWarm;gl_FragColor=vec4(c,a*vA*.92);
#include <fog_fragment>
}`}),mesh=new T.Points(g,m);mesh.name="Wreath Road snowfall",mesh.frustumCulled=!1,mesh.renderOrder=8,mesh.visible=!1,mesh.raycast=()=>{},mesh.userData.collisionIgnore=!0;let amount=0;return{mesh,uniforms,tick(dt,{camera,want=1,sky,quality="high",height=900,lights=[]}){if(amount+=(want-amount)*(1-Math.exp(-dt*1.1)),want<=0&&amount<.02&&(amount=0),mesh.visible=amount>.015,!!mesh.visible){uniforms.uAmount.value=amount,uniforms.uEye.value.copy(camera.position),uniforms.uPx.value=height*.5/Math.tan(camera.fov*Math.PI/360),sky&&uniforms.uSky.value.copy(sky);for(let[u,l]of[[uniforms.uL0,lights[0]],[uniforms.uL1,lights[1]]])l&&l.w>0?u.value.copy(l):u.value.w=0;g.setDrawRange(0,Math.round(high*(quality==="low"?.35:quality==="medium"?.62:1)))}},dispose(){g.dispose(),m.dispose()}}}export{createSnowfall};
