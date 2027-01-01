/* The place of the kettle: a ring of stones with a fire in it, my grandmother's copper kettle on three iron legs, a table with a board,
   herbs, bottles and the book. And the brew itself: a skin of light that turns with the spoon and takes on its colour.
   Pot, spoon, board, stones: scans by Poly Haven (CC0). What is cooked and kept: features/kettle.js; how it is stirred: plan.mjs. */
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {KETTLE,ROUNDS} from './plan.mjs?v=1';
import {smallMemory} from '../small-memory.mjs?v=light-1';
import {inSteps} from '../in-steps.mjs?v=1';
const POT={base:.565,wide:1.75,high:2.3},LEVEL=.738,ROUND=.250,PI=Math.PI,clamp=(v,a,b)=>v<a?a:v>b?b:v;
/** where the one who stirs stands, and where the picture is taken from: the kettle's own measures, +z is where they stand */
export const STAND=Object.freeze({x:.03,z:.60}),EYE=Object.freeze([-.78,1.72,-.98]),LOOK=Object.freeze([.06,1.02,.22]);
const BREW_HEAD=`uniform vec3 kA;uniform vec3 kB;uniform float kMix;uniform float kRot;uniform float kPhase;uniform float kPull;uniform float kTime;uniform float kGlow;uniform vec2 kSpoon;varying vec2 kP;
float kh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float kn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(kh(i),kh(i+vec2(1.,0.)),f.x),mix(kh(i+vec2(0.,1.)),kh(i+vec2(1.,1.)),f.x),f.y);}
float kc(vec2 p){return kn(p)*.55+kn(p*2.1+7.3)*.29+kn(p*4.3+3.1)*.16;}
vec2 kr(vec2 p,float a){float s=sin(a),c=cos(a);return vec2(c*p.x-s*p.y,s*p.x+c*p.y);}
/* two pictures of the swirl, each pulled out by the turning and then begun afresh while the other one shows */
float swirl(vec2 p,float o){float r=length(p),a=fract(kPhase+o);return kc(kr(p,-kRot-(a-.5)*kPull*(1.25-r))*3.2+o*17.);}
float field(vec2 p){float w=abs(fract(kPhase)*2.-1.);return mix(swirl(p,0.),swirl(p,.5),w);}
float hill(vec2 p){vec2 d=p-kSpoon;float r=length(p);return field(p)*.55+kn(p*9.+vec2(kTime*.9,-kTime*.7))*.10+.5*exp(-dot(d,d)*34.)-.35*exp(-r*r*7.)*min(1.,kPull*.28);}`;
export function createStage({G}){
 const T=G.THREE,W=G.world,few=smallMemory(),root=new T.Group();root.name='Marta’s kettle';root.position.set(KETTLE.x,W.groundH(KETTLE.x,KETTLE.z),KETTLE.z);root.rotation.y=KETTLE.turn;root.visible=false;G.scene.add(root);root.updateMatrixWorld(true);
 let ready=null,done=false,pot,spoon,brew,fire,steam,lamp,flat,bubbles,clock=0,near=99,solid=false;const M=new T.Matrix4(),q=new T.Quaternion(),v=new T.Vector3(),s=new T.Vector3(),back=new T.Vector3(0,0,-1);
 const u={kA:{value:new T.Color('#6f8f4a')},kB:{value:new T.Color('#e9e2b0')},kMix:{value:0},kRot:{value:0},kPhase:{value:0},kPull:{value:0},kTime:{value:0},kGlow:{value:0},kSpoon:{value:new T.Vector2(.5,0)}};
 const at=(p,out=new T.Vector3())=>out.set(p[0],p[1],p[2]).applyMatrix4(root.matrixWorld);
 const cooking={on:false,angle:0,tip:0,mix:0,glow:0,spin:0,drop:null,lit:0},grip=new T.Vector3(),mouth=new T.Vector3();

 function makeBrew(){const m=new T.MeshStandardMaterial({name:'Kettle | brew',color:'#ffffff',roughness:.16,metalness:0,envMapIntensity:.9});
  m.onBeforeCompile=c=>{Object.assign(c.uniforms,u);c.vertexShader=c.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 kP;').replace('#include <begin_vertex>','#include <begin_vertex>\nkP=position.xz;');
   c.fragmentShader=c.fragmentShader.replace('#include <common>','#include <common>\n'+BREW_HEAD)
    .replace('#include <color_fragment>','#include <color_fragment>\nfloat kF=field(kP),kR=length(kP);vec3 kSoup=mix(vec3(.105,.115,.050),vec3(.165,.180,.085),kF);vec3 kDone=mix(kA,kB,smoothstep(.40,.68,kF));diffuseColor.rgb=mix(kSoup,kDone,smoothstep(0.,1.,kMix));float kFoam=smoothstep(.86,1.,kR+.10*(kn(kP*13.+kRot)-.5))*smoothstep(.35,.62,kn(kr(kP,-kRot)*26.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.83,.70),kFoam*.55);diffuseColor.rgb*=.62+.38*smoothstep(1.02,.80,kR);')
    .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nfloat kE=.02;vec2 kG=vec2(hill(kP+vec2(kE,0.))-hill(kP-vec2(kE,0.)),hill(kP+vec2(0.,kE))-hill(kP-vec2(0.,kE)))/(2.*kE);normal=normalize(normal-(viewMatrix*vec4(kr(vec2(kG.x,kG.y),-'+KETTLE.turn.toFixed(4)+').x,0.,kr(vec2(kG.x,kG.y),-'+KETTLE.turn.toFixed(4)+').y,0.)).xyz*.16);')
    .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\nfloat kSpark=step(.985,kh(floor(kr(kP,-kRot)*34.)))*(.5+.5*sin(kTime*5.+kh(floor(kr(kP,-kRot)*34.)+3.)*40.));totalEmissiveRadiance+=mix(kA,kB,.6)*kGlow*(.03+.11*smoothstep(.45,.75,kF))+vec3(1.,.95,.8)*kSpark*kGlow*1.6;');};
  m.customProgramCacheKey=()=>'kettle-brew-1';const g=new T.CircleGeometry(1,few?28:48);g.rotateX(-PI/2);const o=new T.Mesh(g,m);o.name='Kettle | brew';o.scale.set(ROUND,1,ROUND);o.position.y=LEVEL;o.receiveShadow=true;return o;}
 /* the same tongues of flame as in the ranch's fire circle, low and wide under the pot */
 function makeFire(){const m=new T.ShaderMaterial({name:'Kettle | fire',transparent:true,depthWrite:false,premultipliedAlpha:true,side:T.DoubleSide,uniforms:{time:u.kTime},
  vertexShader:'varying vec2 vAt;varying float vSeed;void main(){vAt=uv;vSeed=position.z*90.+instanceMatrix[3].x*7.;vec4 c=modelMatrix*vec4(instanceMatrix[3].x,position.y*instanceMatrix[1].y+instanceMatrix[3].y,instanceMatrix[3].z,1.);vec3 to=cameraPosition-c.xyz;vec2 f=normalize(to.xz+vec2(1e-5,0.));c.xz+=vec2(f.y,-f.x)*position.x*instanceMatrix[0].x;gl_Position=projectionMatrix*viewMatrix*c;}',
  fragmentShader:`uniform float time;varying vec2 vAt;varying float vSeed;float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}float cloud(vec2 p){return n(p)*.55+n(p*2.1+7.3)*.29+n(p*4.3+3.1)*.16;}
   void main(){float v=vAt.y,x=(vAt.x-.5)*2.,t=time*1.35;x+=(cloud(vec2(v*1.7-t*.8,vSeed))-.5)*v*1.1;float g=cloud(vec2(x*2.6+vSeed*3.,v*2.-t*1.7)),r=1.18-v*1.25-abs(x)*(1.25+v*1.5)+(g-.5)*2.1*smoothstep(0.,.45,v+.08);float a=smoothstep(.02,.62,r)*smoothstep(0.,.10,v)*smoothstep(1.,.80,v)*smoothstep(1.,.75,abs(vAt.x-.5)*2.);vec3 c=mix(vec3(.75,.10,.01),vec3(1.,.40,.06),smoothstep(.05,.55,r));c=mix(c,vec3(1.,.78,.34),smoothstep(.55,1.15,r));gl_FragColor=vec4(c*a*1.5,a*.62);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`});const o=new T.InstancedMesh(new T.PlaneGeometry(1,1),m,4);[[0,0,.52,.50],[-.13,.07,.30,.36],[.14,.05,.32,.40],[.02,-.13,.34,.42]].forEach(([x,z,w,h],i)=>o.setMatrixAt(i,M.compose(v.set(x,.10+h/2,z),q.identity(),s.set(w,h,1))));o.frustumCulled=false;o.name='Kettle | fire';o.renderOrder=3;o.raycast=()=>{};return o;}
 /* steam: soft puffs that rise by themselves in the shader, nothing is moved from here */
 function makeSteam(){const n=few?7:11,g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));g.setIndex([0,1,2,0,2,3]);const a=new Float32Array(n*4);for(let i=0;i<n;i++){a[i*4]=i/n;a[i*4+1]=Math.sin(i*2.4)*.15;a[i*4+2]=Math.cos(i*2.4)*.15;a[i*4+3]=(i*.618)%1;}g.setAttribute('at',new T.InstancedBufferAttribute(a,4));g.instanceCount=n;
  const m=new T.ShaderMaterial({name:'Kettle | steam',transparent:true,depthWrite:false,uniforms:{time:u.kTime,color:{value:new T.Color('#eef2f4')},much:{value:.24},side:{value:new T.Vector2()}},vertexShader:`uniform float time;uniform vec2 side;attribute vec4 at;varying vec2 vP;varying float vA;varying float vS;void main(){float a=fract(time*.17+at.x);vP=position.xy;vS=at.w;vec4 w=modelMatrix*vec4(at.y*(1.+a*.4),a*1.15,at.z*(1.+a*.4),1.);w.xz+=side*a*a+vec2(sin(time*.9+at.w*20.),cos(time*.7+at.w*31.))*.07*a;vec4 p=viewMatrix*w;vA=smoothstep(0.,.18,a)*pow(1.-a,1.6)*smoothstep(.35,.95,-p.z);p.xy+=position.xy*mix(.10,.42,a);gl_Position=projectionMatrix*p;}`,
   fragmentShader:`uniform vec3 color;uniform float much;uniform float time;varying vec2 vP;varying float vA;varying float vS;float n(vec2 p){return .5+.25*(sin(p.x*3.1+vS*9.+time*.4)*cos(p.y*2.7-vS*7.)+sin(p.x*6.3-p.y*4.9+vS*17.)*.6);}void main(){float d=length(vP),a=smoothstep(1.,.05,d+.4*(n(vP*1.6)-.5))*vA*much;if(a<.003)discard;gl_FragColor=vec4(color,a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`});const o=new T.Mesh(g,m);o.name='Kettle | steam';o.position.y=LEVEL+.02;o.frustumCulled=false;o.renderOrder=7;o.raycast=()=>{};return o;}
 /* grey ash with the glow still in its cracks: painted once */
 function* embers(){const N=128,near=new Float32Array(N*N*3);
  {let k=41;const cell=Array.from({length:60},()=>[(k=k*16807%2147483647)%N,(k=k*16807%2147483647)%N,(k=k*16807%2147483647)%100/100]);for(let y=0;y<N;y++){for(let x=0;x<N;x++){let a=1e9,b=1e9,w=0;for(const p of cell){const dx=Math.min(Math.abs(p[0]-x),N-Math.abs(p[0]-x)),dy=Math.min(Math.abs(p[1]-y),N-Math.abs(p[1]-y)),e=dx*dx+dy*dy;if(e<a){b=a;a=e;w=p[2];}else if(e<b)b=e;}near.set([Math.sqrt(b)-Math.sqrt(a),w,Math.hypot(x-N/2,y-N/2)/(N/2)],(y*N+x)*3);}if(!(y&15))yield;}}
  const draw=f=>{const c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d'),d=g.createImageData(N,N);for(let i=0;i<N*N;i++){const r=f(near[i*3],near[i*3+1],near[i*3+2]);d.data.set([r[0],r[1],r[2],255],i*4);}g.putImageData(d,0,0);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;};
  const m=new T.MeshStandardMaterial({name:'Kettle | embers',roughness:1,envMapIntensity:.4,map:draw((e,w)=>{const v=38+w*56-Math.max(0,3-e)*9;return [v,v*.95,v*.90];}),emissive:'#ffffff',emissiveMap:draw((e,w,r)=>{const v=Math.max(0,1-e/2.6)*Math.max(0,1.05-r)*(.4+.6*w);return [255*Math.min(1,v*1.3),120*v,26*v];}),emissiveIntensity:1.1});m.userData.metres=.8;return m;}
 function furnish(art,herbs,leaves,ash){const K=art.kit,{oak,aged,iron,cloth,leather,glass}=K.mats,PIECE='kt_place';
  const liquid=(n,c)=>{const m=new T.MeshStandardMaterial({name:'Kettle | '+n,color:c,roughness:.12,emissive:c,emissiveIntensity:.18});return m;},paper=new T.MeshStandardMaterial({name:'Kettle | paper',color:'#efe3c4',roughness:.95}),amber=liquid('honey','#c97a12'),blue=liquid('blue potion','#5f7fc0'),rose=liquid('rose potion','#b8455a');
  art.extend(PIECE,b=>{for(let i=0;i<6;i++){const a=i*1.047+.3;b.beam([Math.cos(a)*.36,.10,Math.sin(a)*.36],[-Math.cos(a)*.05,.33,-Math.sin(a)*.05],.075,.07,aged);}b.cylinder(.36,.40,.05,ash,0,.09,0,null,24);
   /* three iron legs and the ring on which the kettle stands */
   for(let i=0;i<3;i++){const a=i*2.0944+.55;b.tube([[Math.cos(a)*.262,.60,Math.sin(a)*.262],[Math.cos(a)*.29,.42,Math.sin(a)*.29],[Math.cos(a)*.37,.04,Math.sin(a)*.37],[Math.cos(a)*.44,.02,Math.sin(a)*.44]],.012,iron);}b.torus(.262,.012,iron,0,.568,0,[PI/2,0,0]);
   /* the table */
   const X=1.12,Z=.16,H=.74;for(let i=0;i<4;i++)b.box(.96,.032,.142,i%2?oak:aged,X,H,Z-.222+i*.148,null,.006);for(const x of[-.42,.42])for(const z of[-.24,.24])b.box(.07,H-.02,.07,aged,X+x,(H-.02)/2,Z+z,null,.008);for(const z of[-.24,.24])b.box(.80,.07,.03,oak,X,H-.06,Z+z,null,.006);b.box(.80,.025,.46,oak,X,.20,Z,null,.006);
   const top=H+.016,bottle=(x,z,m,k=1)=>{b.lathe([[0,0],[.036*k,0],[.041*k,.008],[.041*k,.085*k],[.030*k,.112*k],[.014*k,.128*k],[.013*k,.158*k],[.018*k,.160*k],[.018*k,.170*k],[.010*k,.170*k],[.010*k,.125*k],[.037*k,.085*k],[.037*k,.010]],glass,x,top,z);b.lathe([[0,.006],[.034*k,.008],[.036*k,.070*k],[0,.070*k]],m,x,top,z);b.cylinder(.011*k,.010*k,.030*k,cloth,x,top+.178*k,z,null,10);};
   bottle(X+.33,Z-.16,blue);bottle(X+.24,Z-.20,rose,.92);bottle(X+.40,Z-.06,liquid('green potion','#5f9a4a'),.86);
   b.lathe([[0,0],[.052,0],[.058,.01],[.058,.095],[.050,.105],[.050,.118],[.045,.118],[.045,.10],[.052,.09],[.052,.012]],glass,X-.36,top,Z-.15);b.lathe([[0,.006],[.050,.010],[.050,.075],[0,.078]],amber,X-.36,top,Z-.15);b.cylinder(.056,.054,.018,cloth,X-.36,top+.124,Z-.15,null,18);
   /* the book lies open */
   b.box(.36,.012,.25,leather,X+.20,top+.006,Z+.09,[0,-.18,0],.004);for(const k of[-1,1])b.box(.165,.022,.232,paper,X+.20+k*.084*Math.cos(.18),top+.020,Z+.09+k*.084*Math.sin(.18),[0,-.18,k*-.05],.008);});
  const g=art.create(PIECE);g.name='Kettle | place';const board=new T.Vector3(1.12-.16,.756,.16+.06);
  /* what is just being cut lies on the board */
  const pile=new T.Group();pile.position.copy(board);for(const [id,x,z,r,k,tilt]of[['mint',-.10,.02,.4,.42,1.45],['thyme',.03,-.05,2.4,.55,.9],['clover',.10,.045,1.1,.38,.35]]){const m=new T.InstancedMesh(herbs.make(id),leaves,1);m.setMatrixAt(0,M.compose(v.set(x,.045,z),q.setFromEuler(new T.Euler(tilt,r,0,'YXZ')),s.setScalar(k)));m.name='Kettle | cut '+id;m.receiveShadow=true;m.raycast=()=>{};m.frustumCulled=false;pile.add(m);}
  return {g,pile,board};}
 const glb=url=>new Promise((ok,no)=>new GLTFLoader().load(url,ok,undefined,no));
 /** builds the whole place once; it is shown when it is ready */
 function load({herbs,leaves}){return ready||=(async()=>{const art=W.ranchBuilderArt;if(!art?.kit)throw Error('builder not ready');const [k,p]=await Promise.all([glb('assets/models/kettle/kettle.glb?v=1'),glb('assets/models/world/props/stone_fire_pit.glb')]);
  const part=n=>k.scene.getObjectByName(n);for(const n of['pot','spoon','board']){const o=part(n);o.traverse(x=>{if(x.isMesh){x.castShadow=x.receiveShadow=true;x.material.envMapIntensity=.8;for(const m of[x.material.map,x.material.normalMap])if(m)m.anisotropy=4;}});}
  const box=new T.Box3().setFromObject(p.scene),w=box.max.x-box.min.x,sc=1.12/w;p.scene.scale.multiplyScalar(sc);p.scene.position.y-=box.min.y*sc+.02;p.scene.traverse(x=>{if(x.isMesh){x.castShadow=x.receiveShadow=true;x.material.color.setRGB(.80,.72,.64);}});p.scene.name='Kettle | stones';
  pot=part('pot');pot.material.color.setRGB(1.42,1.10,.94);part('spoon').material.color.setRGB(2.3,2.0,1.7);pot.position.set(0,POT.base,0);pot.scale.set(POT.wide,POT.high,POT.wide);pot.rotation.y=.35;spoon=part('spoon');spoon.scale.setScalar(2.1);
  // a kettle wants a longer handle than a pan: only the handle is stretched
  spoon.traverse(o=>{if(!o.isMesh)return;const g=o.geometry=o.geometry.clone(),a=g.attributes.position,l=new Float32Array(a.count*3);for(let i=0;i<a.count;i++){const z=a.getZ(i);l[i*3]=a.getX(i);l[i*3+1]=a.getY(i);l[i*3+2]=z<-.03?-.03+(z+.03)*1.5:z;}g.setAttribute('position',new T.BufferAttribute(l,3));g.computeBoundingBox();g.computeBoundingSphere();});const F=furnish(art,herbs,leaves,await inSteps(embers())),plank=part('board');plank.position.copy(F.board).y-=.002;plank.rotation.y=.12;
  brew=makeBrew();fire=makeFire();steam=makeSteam();flat=new T.Group();flat.name='Kettle | what floats';
  {const g=new T.SphereGeometry(1,10,5,0,PI*2,0,PI/2);bubbles=new T.InstancedMesh(g,new T.MeshStandardMaterial({name:'Kettle | bubbles',color:'#ffffff',roughness:.06,transparent:true,opacity:.16,depthWrite:false,envMapIntensity:1.3}),few?8:14);bubbles.name='Kettle | bubbles';bubbles.frustumCulled=false;bubbles.raycast=()=>{};bubbles.userData.b=Array.from({length:bubbles.count},(_,i)=>({t:i*.13,x:0,z:0,r:0,l:.4}));for(let i=0;i<bubbles.count;i++)bubbles.setMatrixAt(i,M.makeScale(0,0,0));}
  root.add(p.scene,F.g,F.pile,plank,pot,spoon,brew,fire,steam,flat,bubbles);
  if(G.lampLight){lamp=G.lampLight.lamp('#ffa45e',0,7,1.8);lamp.name='Kettle fire light';lamp.position.set(0,.42,.05);root.add(lamp);}
  rest();root.updateMatrixWorld(true);await G.programWarmup?.soon?.(root,6000,{files:true});done=true;return true;})().catch(e=>{ready=null;throw e;});}
 function solids(){if(solid)return;solid=true;const c=[[0,0,.60],[1.12-.28,.16,.30],[1.12+.24,.16,.30]];for(const [x,z,r]of c){at([x,0,z],v);W.colliders?.push({x:v.x,z:v.z,r});}}
 /** the spoon: its bowl at `tip` in the brew, its handle leaning to the hand */
 function lay(tip,hand){v.copy(hand).sub(tip).normalize();spoon.quaternion.setFromUnitVectors(back,v);spoon.position.copy(tip).addScaledVector(v,.063);}
 function sink(){if(flat)for(const o of[...flat.children]){flat.remove(o);o.dispose?.();}cooking.drop=null;}
 /* what was thrown in: it falls, it swims round, and it melts into the brew */
 function swim(dt){const c=cooking;c.t+=dt;const left=1-clamp((u.kMix.value-.30)/.45,0,1),soft=left*left*(3-2*left);for(const p of c.drop){const t=c.t-p.at;if(t<0)continue;let y=0,k=p.k;if(t<.46){y=.62*(1-(t/.46)**2);}else if(!p.down){p.down=true;c.plop?.(p);}
   if(p.down){p.a+=c.spin*dt*(1.12-.62*p.r);p.turn-=c.spin*dt*.7;y=.004*Math.sin(clock*3+p.turn)-.012*(1-soft);k*=soft;}
   p.m.setMatrixAt(p.i,M.compose(v.set(Math.cos(p.a)*p.r*ROUND*.9,LEVEL+.006+y,Math.sin(p.a)*p.r*ROUND*.9),q.setFromEuler(E3.set(t<.46?t*9:.10*Math.sin(clock*2+p.a),p.turn,t<.46?t*6:.10*Math.cos(clock*2.3+p.a))),s.setScalar(k)));p.m.instanceMatrix.needsUpdate=true;}}
 const E3=new T.Euler(),tipAt=new T.Vector3(),handAt=new T.Vector3();
 function rest(){tipAt.set(.13,LEVEL-.075,-.12);handAt.set(.40,LEVEL+.34,-.20);lay(tipAt,handAt);}
 function pose(a){const x=Math.cos(a),z=Math.sin(a);tipAt.set(x*.115,LEVEL-.055,z*.115);handAt.set(.17+x*.05,LEVEL+.42,.42+z*.05);lay(tipAt,handAt);u.kSpoon.value.set(x*.50,z*.50);}
 return {root,u,at,cooking,load,get done(){return done;},get flat(){return flat;},LEVEL,ROUND,
  /** begins a brew: two colours, and what is thrown in: [geometry, …] one after the other; plop(i) when one lands */
  begin(two,shapes,mat,plop){Object.assign(cooking,{on:true,angle:PI*.5,mix:0,glow:0,spin:0,t:0,plop});sink();const kinds=[...new Set(shapes)];cooking.drop=[];for(const g of kinds){const n=shapes.filter(x=>x===g).length*4,m=new T.InstancedMesh(g,mat,n);m.name='Kettle | herbs in the brew';m.frustumCulled=false;m.raycast=()=>{};flat.add(m);const from=shapes.indexOf(g);for(let i=0;i<n;i++){const k=from*4+i,a=k*2.39996,r=.25+.62*((k*.618)%1);cooking.drop.push({m,i,a,r,at:.35+k*.17,turn:k*1.7,k:.85+.35*((k*.37)%1),down:false});m.setMatrixAt(i,M.makeScale(0,0,0));}}u.kA.value.set(two[0]);u.kB.value.set(two[1]);u.kMix.value=0;u.kGlow.value=0;u.kPull.value=0;},
  end(){cooking.on=false;if(spoon)rest();sink();},
  /** everything that was to be thrown in has landed */
  get filled(){return !!cooking.drop&&cooking.drop.every(p=>p.down);},
  /** where a finger on the screen touches the brew: the angle round its middle (as `cooking.angle`), or null right in the middle */
  touch(cam,x,y){const o=v.setFromMatrixPosition(cam.matrixWorld),d=s.set(x,y,.5).unproject(cam).sub(o),h=root.position.y+LEVEL,t=(h-o.y)/(d.y||-1e-6);if(!(t>0))return null;d.multiplyScalar(t).add(o);root.worldToLocal(d);return Math.hypot(d.x,d.z)<.03?null:Math.atan2(d.z,d.x);},
  /** the place on the handle that a hand holds, and which way the handle goes there; in the world */
  hand(p,dir){dir.set(0,0,-1).applyQuaternion(spoon.quaternion).applyQuaternion(root.quaternion);p.copy(spoon.position).applyMatrix4(root.matrixWorld).addScaledVector(dir,.485);return p;},
  tick(dt,x,z,night){near=Math.hypot(x-KETTLE.x,z-KETTLE.z);if(!done)return near;root.visible=near<95;if(!root.visible){if(lamp)lamp.intensity=0;return near;}solids();clock+=dt;const c=cooking;u.kTime.value=clock%3600;
   const spin=c.spin;u.kRot.value=(u.kRot.value+spin*dt*.62)%(PI*2);u.kPhase.value=(u.kPhase.value+dt*.42)%1;u.kPull.value+=(clamp(spin*1.7,-6.5,6.5)-u.kPull.value)*(1-Math.exp(-dt*1.6));u.kMix.value+=((c.on?c.mix:0)-u.kMix.value)*(1-Math.exp(-dt*2.2));u.kGlow.value+=(c.glow-u.kGlow.value)*(1-Math.exp(-dt*2));if(!c.on)c.spin*=Math.exp(-dt*.8);
   if(c.on)pose(c.angle);if(c.drop)swim(dt);
   const dark=night?1:0;c.lit+=(dark-c.lit)*Math.min(1,dt);if(lamp){lamp.intensity=(near<45?1:0)*(.35+4.4*c.lit)*(.86+.14*Math.sin(clock*11.3)*Math.sin(clock*7.1+1));lamp.position.y=.42+(c.on?.75*c.lit:0);lamp.position.z=c.on?-.35*c.lit:.05;}
   steam.visible=near<42;steam.material.uniforms.color.value.setScalar(1-.62*c.lit);steam.material.uniforms.much.value=c.on?.12:.22;
   bubbles.visible=near<14;if(bubbles.visible){let i=0;for(const b of bubbles.userData.b){b.t+=dt;if(b.t>b.l){b.t=-Math.random()*.7;b.l=.35+Math.random()*.7;const a=Math.random()*PI*2,r=Math.sqrt(Math.random())*ROUND*.88;b.x=Math.cos(a)*r;b.z=Math.sin(a)*r;b.r=.006+.013*Math.random();}const k=b.t<0?0:Math.sin(Math.min(1,b.t/b.l*1.15)*PI*.5)*(b.t/b.l>.96?0:1);const a=spin*dt*.55,ca=Math.cos(a),sa=Math.sin(a),nx=b.x*ca-b.z*sa;b.z=b.x*sa+b.z*ca;b.x=nx;bubbles.setMatrixAt(i++,M.compose(v.set(b.x,LEVEL-.001,b.z),q.identity(),s.set(b.r*k,b.r*.8*k,b.r*k)));}bubbles.instanceMatrix.needsUpdate=true;}
   return near;}};
}
export {ROUNDS,LEVEL,ROUND,clamp};
