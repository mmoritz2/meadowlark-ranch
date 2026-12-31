/* What there is to find above the clouds: nine long feathers of the mare Cirrus, the mare herself on the High Meadow, and her herd that goes
   round the islands. Where they lie and what is said: plan.mjs. What is remembered and given: features/sky-isles.js. */
import {FEATHERS,MARE,OFFSET,isle} from './plan.mjs?v=sky-flights-1';
import {createSkyHerd} from '../sky-herd.mjs?v=sky-flights-1';
const {sin,cos,PI,hypot,max,min}=Math,wrap=a=>Math.atan2(sin(a),cos(a));

/** one long feather, painted barb by barb: blue at the root like the sky over her back, white where the wind gets hold of it */
function painted(T){
 const w=192,h=768,c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d'),mid=w*.42,R=(i,k=1)=>{const v=sin(i*12.9898+k*78.233)*43758.5453;return v-Math.floor(v);};
 const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),css=a=>'rgb('+a.map(v=>Math.round(v)).join(',')+')',bow=x=>x<=0||x>=1?0:Math.pow(sin(PI*Math.pow(x,.80)),.52);
 for(const side of[-1,1])for(let i=0;i<620;i++){const u=.13+i/620*.83,full=(side<0?mid*.86:(w-mid)*.93)*bow((u-.10)/.905),torn=R(i>>4,side*3)>.93?.80:1,len=full*(.965+R(i,side)*.05)*torn,y0=h*(1-u),rise=len*.62;
  for(let q=0;q<9;q++){const a=q/9,b=(q+1.1)/9,at=u+a*.06,white=max(0,min(1,(at-.30)/.52+(a-.45)*.55+(R(i>>2,side*7)-.5)*.22));let col=mix([104,142,190],[240,246,252],white*white*(3-2*white));col=mix(col,[255,255,255],.12*R(i,7));
   g.strokeStyle=css(col);g.lineWidth=1.9;g.beginPath();g.moveTo(mid+side*len*a,y0-rise*(a*(1.25-.25*a)));g.lineTo(mid+side*len*b,y0-rise*(b*(1.25-.25*b)));g.stroke();}}
 for(let i=0;i<70;i++){const u=.09+R(i,2)*.07,l=6+R(i,4)*22,d=R(i,6)>.5?1:-1;g.strokeStyle='rgba(236,243,252,.9)';g.lineWidth=1.3;g.beginPath();g.moveTo(mid,h*(1-u));g.quadraticCurveTo(mid+d*l*.7,h*(1-u)-l*.2,mid+d*l,h*(1-u)+l*(R(i,8)-.3));g.stroke();}
 const q=g.createLinearGradient(0,h,0,0);q.addColorStop(0,'#eef3fa');q.addColorStop(.5,'#c9d8ea');q.addColorStop(1,'#ffffff');g.fillStyle=q;g.beginPath();g.moveTo(mid-4,h);g.lineTo(mid+4,h);g.lineTo(mid+.8,h*.05);g.lineTo(mid-.8,h*.05);g.fill();
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t;}
function plume(T){const n=20,len=1.15,wide=.30,at=[],uv=[],ix=[];
 for(let i=0;i<=n;i++){const u=i/n;for(let k=0;k<=4;k++){const v=k/4,s=v-.42;at.push(s*wide,(u-.5)*len,.16*Math.pow(u-.35,2)-.10*Math.abs(s)*Math.abs(s));uv.push(v,u);if(i<n&&k<4){const a=i*5+k;ix.push(a,a+1,a+5,a+1,a+6,a+5);}}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(at,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g;}
/** a thin light that stands over each of them, to be seen from the other islands */
function shafts(T,n){const g=new T.InstancedBufferGeometry(),p=new T.PlaneGeometry(1,1,1,12);g.setAttribute('position',p.attributes.position);g.setAttribute('uv',p.attributes.uv);g.setIndex(p.index);g.instanceCount=n;const at=new T.InstancedBufferAttribute(new Float32Array(n*4),4);g.setAttribute('at',at);
 const m=new T.ShaderMaterial({name:'Sky islands | light over a feather',transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,uniforms:{uTime:{value:0}},
  vertexShader:`attribute vec4 at;varying vec3 vK;uniform float uTime;
#include <common>
void main(){vec3 c=(modelMatrix*vec4(at.xyz,1.)).xyz,to=cameraPosition-c;float d=length(to),w=max(.62,d*.0075);vec3 side=normalize(vec3(to.z,0.,-to.x)+1e-4);vec3 p=c+side*position.x*w+vec3(0.,(position.y+.42)*17.,0.);
 vK=vec3(uv,at.w*(.55+.45*smoothstep(8.,60.,d))*(1.-smoothstep(420.,620.,d))*(.86+.14*sin(uTime*1.7+at.x)));gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
  fragmentShader:`varying vec3 vK;
#include <common>
void main(){float x=abs(vK.x-.5)*2.,a=pow(1.-x,2.2)*smoothstep(0.,.07,vK.y)*pow(1.-vK.y,1.6)*vK.z;gl_FragColor=vec4(vec3(.70,.86,1.)*a*.85,a);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`});
 const o=new T.Mesh(g,m);o.frustumCulled=false;o.renderOrder=6;o.name='Sky islands | lights over the feathers';o.raycast=()=>{};return {o,at,m};}

export function createNine({G,sky,feel,kept}){
 const T=G.THREE,H=G.horse,P=H.player,[X,,Z]=OFFSET,root=new T.Group();root.name='Sky islands | feathers';sky.root.add(root);
 const geo=plume(T),mat=new T.MeshStandardMaterial({name:'Sky islands | feather',map:painted(T),alphaTest:.42,side:T.DoubleSide,roughness:.80,metalness:0,emissive:'#8fb4e4',emissiveIntensity:.16});mat.emissiveMap=mat.map;
 const top=(I,x,z)=>{const q=feel.list.find(o=>o.I===I);return q?feel.top(q,x,z):0;};
 const list=FEATHERS.map((f,i)=>{const I=isle(f.isle),x=I.x+f.x,z=I.z+f.z,y=top(I,x,z)+(f.up||0)+1.25,m=new T.Mesh(geo,mat);m.name='Feather '+(i+1);m.position.set(x,y,z);m.castShadow=true;m.onBeforeRender=()=>{};m.raycast=()=>{};root.add(m);return {f,m,x,y,z,off:i*.7};});
 const light=shafts(T,list.length);root.add(light.o);
 function look(){const k=kept();sky.ring?.show(i=>!!k.feathers[FEATHERS[i].id],!sky.on);list.forEach((o,i)=>{o.m.visible=!k.feathers[o.f.id];light.at.setXYZW(i,o.x,o.y-1.1,o.z,o.m.visible?1:0);});light.at.needsUpdate=true;}look();
 /** the feather somebody has just reached, or null */
 const reach=(x,y,z,r)=>list.find(o=>o.m.visible&&hypot(o.x-x,o.y-y,o.z-z)<r)||null;

 /* ---- the mare ---- */
 let ent=null,asked=false,ready=false,clock=0,turnIn=0;const I=isle(MARE.isle),spot={x:X+I.x+MARE.x,z:Z+I.z+MARE.z,y:top(I,I.x+MARE.x,I.z+MARE.z)};
 const row=()=>G.tables.BREEDS3.find(b=>b[0]===MARE.key);
 function put(){const r=row();if(ent||!r||!H.standing)return;const o=r[7]||{},h={id:-822,name:'Cirrus',breed:MARE.key,sex:'f',colors:{body:r[5],mane:r[6]},coat:o.coat||null,glow:true,horn:false,wings:true,dragon:false,foal:false,bond:0,stats:{speed:9,stamina:9,jump:9,accel:9,agility:9}},e=H.standing.make(h),g=e.parts.group;
  Object.assign(e,{h,pos:new T.Vector3(spot.x,0,spot.z),heading:MARE.turn,phase:0});g.name='Cirrus on the High Meadow';g.userData.sky=true;g.rotation.order='YXZ';g.visible=false;ent=e;}
 function away(){if(!ent)return;H.standing.away(ent);ent=null;}
 function pose(dt){const e=ent,d=hypot(P.pos.x-e.pos.x,P.pos.z-e.pos.z),A=G.anim,to=d<16?Math.atan2(P.pos.x-e.pos.x,P.pos.z-e.pos.z):MARE.turn,w=wrap(to-e.heading),go=Math.abs(w)>.12&&d<16?1:0;turnIn+=(go-turnIn)*min(1,dt*3);e.heading+=w*min(1,dt*1.3)*turnIn;e.phase+=dt*1.2;
  A.animateHorse(e.parts,e.phase,.05,A.gaitFor(0),true,clock,0,dt);H.dressWithRig(e,e.parts,e.h.colors,{inTurn:true,breed:e.h.breed,coat:e.h.coat,wings:true,seed:e.h.id});A.tickRig(e,0,dt,clock,0);const g=e.parts.group;g.visible=!!e.rig&&!e.rigStandIn;g.position.set(e.pos.x,spot.y,e.pos.z);g.rotation.y=e.heading;
  if(d<14&&!e.saw){e.saw=true;const m=e.rig?.heroMotion;if(m?.supportsAction?.('look'))m.startAction('look');G.petVoice?.('horse');}if(d>40)e.saw=false;}

 /* ---- the herd: six far off, on their way round the islands. Whoever flies after them does not catch them ---- */
 const herd=createSkyHerd(G,{count:6,seed:11});let angle=2.2,wide=300,high=92,flies=false;
 const way=()=>({x:X+sin(angle)*wide,y:high+5*sin(angle*3),z:Z+cos(angle)*wide,heading:angle+PI/2,speed:12});
 function tick(dt,few){clock+=dt;light.m.uniforms.uTime.value=clock;for(const o of list)if(o.m.visible){o.m.rotation.set(.10*sin(clock*.9+o.off),o.f.turn+clock*.55,.22+.08*sin(clock*1.3+o.off));o.m.position.y=o.y+.12*sin(clock*1.1+o.off);}
  const d=hypot(P.pos.x-spot.x,P.pos.z-spot.z);if(!kept().mare){if(!asked&&d<330){asked=true;Promise.resolve(H.breedModels?.get?.(MARE.key)||H.worldLOD?.loadFull?.(MARE.key)).then(()=>{ready=true;}).catch(()=>{setTimeout(()=>{asked=false;},8000);});}if(ready&&d<260)put();}if(ent)pose(dt);
  if(!few){const l=herd.lead,near=flies?hypot(l.x-P.pos.x,l.y-sky.state.abs,l.z-P.pos.z):999,run=max(0,min(1,(130-near)/90));wide+=((300+run*160)-wide)*min(1,dt*.25);high+=((92+run*26)-high)*min(1,dt*.3);angle+=dt*(12+run*16)/wide;if(!flies){flies=true;herd.follow(way);const g=G.scene.getObjectByName('Sky herd');if(g)g.userData.sky=true;}herd.update(dt,clock);}}
 function rest(){away();flies=false;herd.follow(null);}
 return {root,list,look,reach,tick,rest,away,spot,herd,get ent(){return ent;}};
}
