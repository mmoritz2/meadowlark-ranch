/* The lights of the evening game: fireflies over the whole meadow, a swarm round whoever carries the light, and paper lanterns
   round the ring. The swarm is one set of points that remembers where its middle has been: at a gallop it streams behind like the
   tail of a comet, and when somebody takes it, it flows across by itself. */
export const TRAIL=18,EACH=.045,SWARM=150,FIELD=340;
const HEAD=`uniform float uTime,uScale,uOn;attribute vec4 aSeed;varying vec3 vCol;varying float vA;
vec3 warm(float k){return mix(vec3(.58,1.,.12),vec3(1.,.66,.13),k);}
float blink(float k,float sp){float b=sin(uTime*sp+k*40.);return .22+.78*smoothstep(-.1,.9,b);}
void put(vec3 p,float size,float a,vec3 c){vec4 mv=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;float px=size*uScale/max(.3,-mv.z);vA=a*min(1.,px/1.6)*smoothstep(150.,70.,-mv.z)*smoothstep(1.1,3.2,-mv.z);gl_PointSize=clamp(px,1.6,38.);vCol=c;}
`;
const FRAG=`varying vec3 vCol;varying float vA;void main(){vec2 q=gl_PointCoord-.5;float d=dot(q,q)*4.;if(d>1.)discard;float core=exp(-d*34.),halo=pow(1.-d,3.)*.30;gl_FragColor=vec4((vCol*halo*1.25+mix(vCol,vec3(1.,.93,.62),.45)*core*2.2)*vA,1.);}`;
export function createLights({T,G,scene,ground,cx,cz,ring,lights=1,small=false}){
 const root=new T.Group();root.name='Firefly evening';root.visible=false;scene.add(root);const U={uTime:{value:0},uScale:{value:500}},made=[];
 const points=(n,vertex,extra,seed)=>{const g=new T.BufferGeometry(),s=new Float32Array(n*4);for(let i=0;i<n*4;i++)s[i]=Math.random();g.setAttribute('position',new T.Float32BufferAttribute(seed?seed(n,s):new Float32Array(n*3),3));g.setAttribute('aSeed',new T.BufferAttribute(s,4));
  const m=new T.ShaderMaterial({name:'Fireflies',uniforms:{...U,uOn:{value:0},...extra},vertexShader:HEAD+vertex,fragmentShader:FRAG,transparent:true,depthWrite:false,blending:T.AdditiveBlending});const p=new T.Points(g,m);p.frustumCulled=false;p.renderOrder=6;root.add(p);made.push(p);return p;};
 /* over the meadow: each has its own small walk and its own clock */
 const field=points(small?170:FIELD,`void main(){float a=aSeed.x*6.2832,s=.25+aSeed.y*.5;vec3 p=position;p.x+=sin(uTime*s+a)*1.7+sin(uTime*s*.37+a*3.)*2.4;p.z+=cos(uTime*s*.83+a*2.)*1.7+cos(uTime*s*.31+a)*2.4;p.y+=sin(uTime*s*1.3+a*5.)*.35;put(p,.12+.07*aSeed.z,uOn*blink(aSeed.w,1.1+aSeed.z*1.6),warm(aSeed.z));}`,{},
  (n,s)=>{const p=new Float32Array(n*3);for(let i=0;i<n;i++){const a=s[i*4]*6.2832*7.13,r=Math.sqrt(s[i*4+1])*(ring+16),x=cx+Math.sin(a)*r,z=cz+Math.cos(a)*r;p[i*3]=x;p[i*3+1]=ground(x,z)+.35+Math.pow(s[i*4+2],1.7)*3.2;p[i*3+2]=z;}return p;});
 /* the light itself */
 const swarm=k=>{const trail=Array.from({length:TRAIL},()=>new T.Vector3(cx,ground(cx,cz)+1.4,cz)),head=trail[0].clone();
  const p=points(small?90:SWARM,`uniform vec3 uTrail[${TRAIL}];uniform float uHere,uTurn;void main(){
   float lag=pow(aSeed.x,2.4)*float(${TRAIL-1}),i=floor(lag),f=lag-i;vec3 at=mix(uTrail[int(i)],uTrail[int(min(i+1.,float(${TRAIL-1})))],f);
   float a=aSeed.y*6.2832+uTime*(1.1+aSeed.z*1.7)*(aSeed.w>.5?1.:-1.),r=.55+aSeed.z*1.15,c=cos(uTurn),s=sin(uTurn);vec3 o=vec3(cos(a)*r*.78,(aSeed.w-.5)*1.9+sin(uTime*1.9+aSeed.x*30.)*.22,sin(a)*r*1.35);o*=mix(1.,.62,lag/float(${TRAIL}));
   put(at+vec3(o.x*c+o.z*s,o.y,o.z*c-o.x*s),(.13+.11*aSeed.w)*(1.-.45*lag/float(${TRAIL})),uOn*uHere*(.45+.55*blink(aSeed.z,3.2)),warm(.45+.55*aSeed.w));}`,{uTrail:{value:trail},uHere:{value:0},uTurn:{value:0}});
  const lamp=G.lampLight?.lamp?.(0xffcf7a,0,13,1.6)||null;if(lamp){lamp.name='Firefly | the light';scene.add(lamp);}
  return {p,trail,head,lamp,left:0,from:null,go:1,here:0};};
 const swarms=Array.from({length:lights},(_,k)=>swarm(k));
 /* lanterns on sticks, two draws for all of them */
 const count=16,stick=new T.InstancedMesh(new T.CylinderGeometry(.028,.042,2.3,7).translate(0,1.15,0),new T.MeshStandardMaterial({color:'#5a4431',roughness:.92}),count),
  paper=new T.InstancedMesh(new T.LatheGeometry([[.055,0],[.15,.05],[.205,.14],[.222,.25],[.205,.36],[.15,.45],[.055,.50]].map(q=>new T.Vector2(...q)),20),new T.MeshStandardMaterial({name:'Paper lantern',color:'#e9b46a',emissive:'#ff9a3c',emissiveIntensity:0,roughness:.8,side:T.DoubleSide}),count);
 stick.name='Lantern sticks';paper.name='Paper lanterns';{const M=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(),V=new T.Vector3(),S1=new T.Vector3(1,1,1);for(let i=0;i<count;i++){const a=(i+.5)/count*Math.PI*2,x=cx+Math.sin(a)*(ring+2.2),z=cz+Math.cos(a)*(ring+2.2),y=ground(x,z);Q.setFromEuler(E.set(.05*Math.sin(i*2.1),0,.05*Math.cos(i*1.3)));stick.setMatrixAt(i,M.compose(V.set(x,y-.08,z),Q,S1));paper.setMatrixAt(i,M.compose(V.set(x+Math.sin(i*1.3)*-.1,y+2.1,z+.05),Q,S1));}}
 for(const m of[stick,paper]){m.castShadow=m===stick;m.receiveShadow=true;m.frustumCulled=false;root.add(m);}
 const at=new T.Vector3();let on=0,want=0;
 const api={root,swarms,
  show(v){want=v?1:0;root.visible=root.visible||!!v;for(const s of swarms)s.here=0;},
  /** the light k goes from where it is over to somebody else */
  jump(k){const s=swarms[k];s.from=s.head.clone();s.go=0;},
  /** `who(k)` gives {x,y,z,turn} of the horse that carries light k */
  tick(dt,who,camera,height){
   on+=(want-on)*(1-Math.exp(-dt*2.2));if(!want&&on<.01){root.visible=false;for(const s of swarms)if(s.lamp)s.lamp.intensity=0;return;}
   U.uTime.value+=dt;U.uScale.value=height/(2*Math.tan(camera.fov*Math.PI/360));for(const p of made)p.material.uniforms.uOn.value=on;paper.material.emissiveIntensity=on*2.3;
   swarms.forEach((s,k)=>{const w=who(k),u=s.p.material.uniforms;s.here+=((w?1:0)-s.here)*(1-Math.exp(-dt*3));u.uHere.value=s.here;if(!w){if(s.lamp)s.lamp.intensity=0;return;}
    at.set(w.x,w.y+1.35,w.z);if(s.go<1){s.go=Math.min(1,s.go+dt/.55);const e=s.go*s.go*(3-2*s.go);at.lerpVectors(s.from,at,e);at.y+=Math.sin(e*Math.PI)*1.5;}
    if(s.here<.05)for(const q of s.trail)q.copy(at);s.head.copy(at);s.left-=dt;if(s.left<=0){s.left=EACH;const last=s.trail.pop();s.trail.unshift(last);}s.trail[0].copy(at);u.uTurn.value=w.turn||0;
    /* before and above the horse: nearer it would burn the rider's face white */
    if(s.lamp){const h=w.turn||0;s.lamp.position.set(at.x+Math.sin(h)*1.75+Math.cos(h)*.7,at.y+.95,at.z+Math.cos(h)*1.75-Math.sin(h)*.7);s.lamp.intensity=on*s.here*(6+.5*Math.sin(U.uTime.value*7.3));}});
  },
  dispose(){scene.remove(root);for(const p of made){p.geometry.dispose();p.material.dispose();}for(const m of[stick,paper]){m.geometry.dispose();m.material.dispose();m.dispose();}for(const s of swarms)if(s.lamp){scene.remove(s.lamp);s.lamp.dispose?.();}}
 };return api;
}
