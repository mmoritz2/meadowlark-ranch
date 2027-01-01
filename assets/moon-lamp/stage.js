/* What is seen at the old lamp: the lamp itself, its flame and its light, the small moths that fly round it, and the large one that comes
   down out of the night. What each of them does is in plan.mjs; what is kept and given belongs to features/moon-lamp.js. */
import * as K from './plan.mjs?v=1';
import {smallMemory} from '../small-memory.mjs?v=light-1';
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),hyp=Math.hypot,PI=Math.PI,TAU=PI*2,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
/** how high the flame stands over the ground */
export const FLAME=2.36;
const CSS=`#mlLine{position:fixed;left:50%;top:calc(20px + env(safe-area-inset-top));transform:translateX(-50%);z-index:12;display:none;flex-direction:column;align-items:center;gap:7px;width:max-content;max-width:min(560px,calc(100vw - 32px));box-sizing:border-box;padding:10px 20px 11px;border-radius:18px;background:rgba(26,34,34,.86);border:1px solid rgba(214,238,196,.28);color:#f7fbef;font:800 18px/1.25 Nunito,system-ui,sans-serif;text-align:center;text-wrap:balance;pointer-events:none}#mlLine.on{display:flex}
#mlLine i{display:none;width:190px;height:5px;border-radius:9px;background:rgba(255,255,255,.18);overflow:hidden}#mlLine.near i{display:block}#mlLine i b{display:block;height:100%;width:0;border-radius:9px;background:#cfe8a8;transition:width .35s linear}
body:is(.se-ov-open,.se-screen-open,.se-frame-open,.dialogue-open,.freecam,.posing,.photo-studio,.sc-card,.sc-rest) #mlLine{display:none!important}
@media(max-height:500px){#mlLine{left:calc(50% + 47px);top:calc(8px + env(safe-area-inset-top));font-size:15.5px;padding:7px 16px 8px;max-width:min(376px,calc(100vw - 474px));gap:5px}#mlLine i{width:150px;height:4px}}
@media(max-width:600px){#mlLine{top:calc(188px + env(safe-area-inset-top));font-size:16px}}
@media(prefers-reduced-motion:reduce){#mlLine i b{transition:none}}
body.ml-lamp :is(#rushQuick,#seWay,#ftWay){display:none!important}`;

/* ---- the lamp ---- */
function moth(T){   // the smith's own moth on the roof of the lamp: one wing drawn, the other its mirror
 const s=new T.Shape();s.moveTo(0,.030);s.bezierCurveTo(.03,.075,.085,.105,.150,.108);s.bezierCurveTo(.140,.070,.112,.040,.066,.020);s.bezierCurveTo(.088,-.004,.084,-.040,.060,-.062);s.bezierCurveTo(.052,-.100,.058,-.130,.078,-.158);s.bezierCurveTo(.044,-.146,.030,-.108,.030,-.070);s.bezierCurveTo(.016,-.050,.006,-.030,0,-.026);
 return s;}
function forge(T,art,root){const {iron,stone,brass,glass}=art.kit.mats,PIECE='ml_lamp',six=(r,y,i)=>{const a=(i+.5)*PI/3;return [Math.cos(a)*r,y,Math.sin(a)*r];};
 art.extend(PIECE,b=>{
  b.cylinder(.27,.31,.17,stone,0,.085,0,null,8);b.cylinder(.19,.23,.08,stone,0,.205,0,null,8);
  b.lathe([[0,0],[.105,0],[.112,.025],[.100,.05],[.070,.075],[.062,.13],[.078,.17],[.082,.22],[.060,.29],[.047,.36],[.042,.60],[.050,.615],[.050,.64],[.038,.66],[.031,1.52],[.040,1.55],[.055,1.575],[.040,1.60],[.034,1.64],[.050,1.70],[.105,1.735],[.112,1.75],[0,1.75]],iron,0,.24,0);
  for(let i=0;i<8;i++){const a=i*PI/4;b.beam([Math.cos(a)*.040,.92,Math.sin(a)*.040],[Math.cos(a)*.0315,1.72,Math.sin(a)*.0315],.007,.007,iron);}
  /* two iron ferns under the lantern */
  for(const k of[-1,1]){b.tube([[k*.03,1.62,0],[k*.13,1.66,0],[k*.215,1.75,0],[k*.225,1.85,0],[k*.170,1.895,0],[k*.118,1.862,0],[k*.128,1.812,0],[k*.162,1.822,0]],.0085,iron);b.sphere(.015,.015,.015,iron,k*.160,1.824,0);for(let i=0;i<3;i++)b.sphere(.010,.024,.006,iron,k*(.115+i*.045),1.695+i*.042,0,[0,0,k*(-.95+i*.32)]);}
  /* the lantern: six panes, six ribs, a roof with a chimney */
  const y=1.99,h=.40,lo=.118,hi=.175;b.mesh(new T.CylinderGeometry(hi,lo,h,6,1,true).rotateY(PI/6),glass,0,y+h/2+.02,0);for(let i=0;i<6;i++){b.beam(six(lo+.006,y+.01,i),six(hi+.007,y+h+.03,i),.013,.013,iron);const p=six(hi+.005,y+h+.022,i),q=six(hi+.005,y+h+.022,(i+1)%6);b.beam(p,q,.017,.022,iron);b.beam(six(lo+.004,y+.02,i),six(lo+.004,y+.02,(i+1)%6),.015,.022,iron);}
  b.cylinder(lo+.004,lo-.012,.022,iron,0,y+.006,0,[0,PI/6,0],6);
  b.mesh(new T.CylinderGeometry(.062,.215,.125,6,1).rotateY(PI/6),iron,0,y+h+.095,0);b.cylinder(.050,.056,.055,iron,0,y+h+.180,0,null,12);b.lathe([[0,.07],[.030,.055],[.074,.012],[.078,0],[0,0]],iron,0,y+h+.206,0);
  /* the burner */
  b.lathe([[0,0],[.052,0],[.058,.02],[.050,.06],[.026,.085],[.024,.115],[.012,.118],[0,.118]],brass,0,y+.022,0);b.cylinder(.006,.006,.03,iron,0,y+.150,0,null,6);
  /* the smith's moth, turned a little into the wind */
  const wing=moth(T);for(const k of[-1,1]){const g=new T.ExtrudeGeometry(wing,{depth:.006,bevelEnabled:false,curveSegments:6});if(k<0){g.scale(-1,1,1);const p=g.attributes.position,u=g.attributes.uv,n=g.attributes.normal;for(const [a,w]of[[p,3],[n,3],[u,2]])for(let i=0;i<a.count;i+=3)for(let c=0;c<w;c++){const q=a.array[(i+1)*w+c];a.array[(i+1)*w+c]=a.array[(i+2)*w+c];a.array[(i+2)*w+c]=q;}}g.rotateY(-k*.38);b.mesh(g,iron,0,y+h+.475,0);}
  b.sphere(.012,.062,.012,iron,0,y+h+.462,0);b.cylinder(.006,.009,.17,iron,0,y+h+.345,0,null,8);
 });
 const g=art.create(PIECE);g.name='Old lamp | iron';root.add(g);return g;}

/* ---- the light in it ---- */
function flame(T){const m=new T.ShaderMaterial({name:'Old lamp | flame',transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,uniforms:{uTime:{value:0},uOn:{value:0}},
  vertexShader:'varying vec2 vP;uniform float uOn;void main(){vP=position.xy;vec3 c=(modelMatrix*vec4(0.,0.,0.,1.)).xyz,to=normalize(cameraPosition-c);vec3 s=normalize(vec3(to.z,0.,-to.x)+1e-4);vec3 p=c+to*.02+s*position.x*.075*(.6+.4*uOn)+vec3(0.,position.y*.115*uOn,0.);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
  fragmentShader:`varying vec2 vP;uniform float uTime,uOn;void main(){float y=vP.y*.5+.5,x=vP.x+.16*sin(uTime*7.+y*4.)*y*y;float w=.62*sqrt(clamp(y*3.4,0.,1.))*pow(1.-y,.62),a=smoothstep(w,w*.35,abs(x))*smoothstep(0.,.05,y);vec3 c=mix(vec3(1.,.46,.10),vec3(1.,.90,.62),smoothstep(w,0.,abs(x)));c=mix(vec3(.16,.30,.85),c,smoothstep(.02,.22,y));gl_FragColor=vec4(c*a*uOn*(2.0+.3*sin(uTime*13.)),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`});const o=new T.Mesh(new T.PlaneGeometry(2,2),m);o.name='Old lamp | flame';o.position.y=FLAME-.09;o.frustumCulled=false;o.renderOrder=4;return o;}
function halo(T){const N=128,c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d'),q=g.createRadialGradient(64,64,0,64,64,64);q.addColorStop(0,'rgba(255,226,166,.92)');q.addColorStop(.07,'rgba(255,212,140,.50)');q.addColorStop(.24,'rgba(255,190,104,.155)');q.addColorStop(.6,'rgba(255,170,80,.032)');q.addColorStop(1,'rgba(255,160,70,0)');g.fillStyle=q;g.fillRect(0,0,N,N);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;
 const o=new T.Sprite(new T.SpriteMaterial({name:'Old lamp | glow',map:t,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:0}));o.name='Old lamp | glow';o.position.y=FLAME;o.scale.setScalar(4.2);o.renderOrder=5;return o;}

/* ---- the small moths: one wing each of four kinds, painted once ---- */
function wings(T){const c=document.createElement('canvas');c.width=512;c.height=128;const g=c.getContext('2d'),kinds=[
  {fore:['#f2ead2','#cdb98e'],hind:['#f7f1de','#d8c8a0'],line:'#a58d60',eye:'#7a6038'},          // a cream one
  {fore:['#dcedc4','#a9cf9a'],hind:['#e4f2d0','#b4d8a4'],line:'#c98a92',eye:'#c9a13c',tail:1},   // a small luna
  {fore:['#f4d684','#e88aa4'],hind:['#f8e6a4','#f2b8b0'],line:'#d9647e',eye:'#fff0b8'},          // the rosy maple moth, yellow and pink
  {fore:['#b69a78','#6e573e'],hind:['#cfb48c','#8c6f4e'],line:'#4a3826',eye:'#e8d4a4'}];         // a brown one
 kinds.forEach((k,i)=>{g.save();g.translate(i*128,0);g.beginPath();g.rect(0,0,128,128);g.clip();
  const fill=(two,x0,y0,x1,y1)=>{const q=g.createLinearGradient(x0,y0,x1,y1);q.addColorStop(0,two[0]);q.addColorStop(1,two[1]);g.fillStyle=q;};
  const hind=()=>{g.beginPath();g.moveTo(3,62);g.bezierCurveTo(40,52,84,60,86,84);if(k.tail){g.bezierCurveTo(80,96,66,98,60,106);g.bezierCurveTo(58,114,64,120,70,126);g.bezierCurveTo(50,124,44,112,42,100);g.bezierCurveTo(24,98,8,84,3,70);}else{g.bezierCurveTo(86,112,50,120,30,110);g.bezierCurveTo(14,100,6,84,3,72);}g.closePath();};
  hind();fill(k.hind,4,64,80,110);g.fill();g.save();g.clip();g.strokeStyle=k.line;g.globalAlpha=.55;g.lineWidth=3;g.beginPath();g.arc(8,56,58,0,PI/2);g.stroke();g.restore();
  const fore=()=>{g.beginPath();g.moveTo(3,60);g.bezierCurveTo(18,34,66,8,122,10);g.bezierCurveTo(124,28,108,58,84,74);g.bezierCurveTo(54,80,20,74,3,66);g.closePath();};fore();fill(k.fore,8,60,118,16);g.fill();g.save();g.clip();g.strokeStyle=k.line;g.globalAlpha=.6;g.lineWidth=3;for(const r of[54,86]){g.beginPath();g.arc(2,64,r,-PI/2,PI/2);g.stroke();}g.globalAlpha=.9;g.lineWidth=4;g.beginPath();g.moveTo(3,60);g.bezierCurveTo(18,34,66,8,122,10);g.stroke();g.restore();
  for(const [x,y]of[[62,42],[50,82]]){g.fillStyle=k.eye;g.beginPath();g.ellipse(x,y,5.5,4.5,-.5,0,TAU);g.fill();g.fillStyle='rgba(40,28,20,.8)';g.beginPath();g.arc(x,y,2,0,TAU);g.fill();}
  g.restore();});
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;}
function swarm(T,few){const n=few?30:62,g=new T.InstancedBufferGeometry(),P=[],U=[],I=[];
 /* two wings and a furry body between them; x sideways, z to the nose */
 for(const k of[-1,1]){const at=P.length/3;P.push(0,0,1, k,0,1, k,0,-1, 0,0,-1);U.push(0,1, 1,1, 1,0, 0,0);I.push(...(k>0?[at,at+1,at+2,at,at+2,at+3]:[at,at+2,at+1,at,at+3,at+2]));}
 {const at=P.length/3;P.push(-.10,.05,.72, .10,.05,.72, .10,.05,-.62, -.10,.05,-.62);U.push(2,0, 2,0, 2,1, 2,1);I.push(at,at+2,at+1,at,at+3,at+2);}
 g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);g.instanceCount=n;const s=new Float32Array(n*4);for(let i=0;i<n;i++)s.set([(i+.5)/n,(i*.618034)%1,(i*.7548777+.31)%1,(i*.5698403+.77)%1],i*4);g.setAttribute('at',new T.InstancedBufferAttribute(s,4));
 const m=new T.ShaderMaterial({name:'Old lamp | moths',side:T.DoubleSide,transparent:false,uniforms:{uTime:{value:0},uMany:{value:0},uOn:{value:0},uSky:{value:new T.Color('#20283a')},map:{value:wings(T)}},
  vertexShader:`attribute vec4 at;uniform float uTime,uMany;varying vec2 vU;varying float vKind,vLit;
vec3 way(float t){float k=smoothstep(at.x*.86,at.x*.86+.13,uMany),turn=(at.y>.5?1.:-1.)*(.55+at.z*1.15);float a=at.y*6.2832*7.+t*turn+1.1*sin(t*(.7+at.w)+at.x*40.),r=mix(17.,.34+2.1*at.z*at.z+.30*sin(t*(1.7+at.y*1.4)+at.w*19.),k);
 return vec3(cos(a)*r,mix(-1.2+at.w*2.,(at.w-.42)*1.5+.34*sin(t*(1.3+at.z*1.8)+at.y*31.)+.12*sin(t*5.1+at.x*70.),k),sin(a)*r);}
void main(){float sz=.052+.050*at.w*at.w,t=uTime;vec3 c=way(t),f=way(t+.05)-c;f.y*=.5;f=normalize(f+vec3(1e-5));vec3 s=normalize(vec3(f.z,0.,-f.x)),u=cross(f,s);float beat=sin(t*(17.+at.z*13.)+at.x*50.)*.95+.28;
 vec3 p=position*sz;if(uv.x<1.5){float x=abs(p.x),k=sign(p.x);p.x=k*x*cos(beat);p.y=x*sin(beat);}else p*=.9;
 vec3 w=c+s*p.x+u*p.y+f*p.z;vU=uv;vKind=floor(at.z*3.999);float d=length(c);vLit=1./(1.+d*d*.62);float show=step(at.x*.86+.002,uMany);w*=show;gl_Position=show<.5?vec4(2.,2.,2.,1.):projectionMatrix*modelViewMatrix*vec4(w,1.);}`,
  fragmentShader:`uniform sampler2D map;uniform vec3 uSky;uniform float uOn;varying vec2 vU;varying float vKind,vLit;void main(){vec3 c;if(vU.x>1.5)c=mix(vec3(.78,.68,.50),vec3(.42,.32,.22),step(2.5,vKind))*(.8+.2*sin(vU.y*40.));else{vec4 q=texture2D(map,vec2((vKind+clamp(vU.x,.01,.985))/4.,vU.y));if(q.a<.5)discard;c=q.rgb/max(q.a,.5);}
 vec3 l=uSky+vec3(1.,.80,.52)*uOn*(1.55*vLit+.10);if(!gl_FrontFacing)l*=.82;gl_FragColor=vec4(c*l,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`});
 const o=new T.Mesh(g,m);o.name='Old lamp | moths';o.position.y=FLAME;o.frustumCulled=false;o.visible=false;return o;}

export function createStage({G,onTouch}){
 const T=G.THREE,W=G.world,H=G.horse,P=H.player,A=G.anim,few=smallMemory(),ground=W.groundH,V=new T.Vector3(),D=new T.Vector3(),own=o=>{o.onBeforeRender=()=>{};o.raycast=()=>{};return o;};
 const root=new T.Group();root.name='The old lamp';root.position.set(K.LAMP.x,ground(K.LAMP.x,K.LAMP.z),K.LAMP.z);root.rotation.y=K.LAMP.turn;G.scene.add(root);root.updateMatrixWorld(true);
 let fire=null,glow=null,small=null,light=null,clock=0,on=0,want=0,S=null,line=null,said='',until=0,built=null,solid=false,feet=0,still=false;
 const tone=(f,sec,v,late=0,kind='sine')=>G.beep?.(f,f*1.002,sec,kind,v,late),RISE=[261.63,329.63,392,440,523.25,659.25,783.99,880];
 function build(){return built||=(async()=>{const art=W.ranchBuilderArt;if(!art?.kit)throw Error('builder not ready');forge(T,art,root);fire=own(flame(T));glow=own(halo(T));small=own(swarm(T,few));fire.visible=glow.visible=false;root.add(fire,glow,small);
  light=G.lampLight?.lamp?.('#ffc987',0,20,1.45)||null;if(light){light.name='Old lamp | light';light.position.y=FLAME+.02;root.add(light);}
  root.updateMatrixWorld(true);W.colliders?.push({x:K.LAMP.x,z:K.LAMP.z,r:.34,height:2.9});solid=true;small.visible=fire.visible=glow.visible=true;root.visible=false;await G.programWarmup?.soon?.(root,6000,{files:true});small.visible=fire.visible=glow.visible=false;root.visible=true;return true;})().catch(e=>{built=null;root.clear();throw e;});}
 /* ---- the line ---- */
 function say(key,part){if(!line){const s=document.createElement('style');s.textContent=CSS;document.head.appendChild(s);line=document.createElement('div');line.id='mlLine';line.setAttribute('role','status');line.innerHTML='<span></span><i aria-hidden="true"><b></b></i>';document.body.appendChild(line);}
  const text=K.SAY[key]||'';if(text&&text!==said&&(clock>until-1.4||key==='loud')){said=text;until=clock+3;line.firstChild.textContent=text;line.classList.add('on');}else if(text&&text===said)until=Math.max(until,clock+1);if(clock>until&&said){said='';line.classList.remove('on');}
  line.classList.toggle('near',part>=0);if(part>=0)line.lastChild.firstChild.style.width=Math.round(part*100)+'%';}
 const hush=()=>{said='';until=0;line?.classList.remove('on','near');};
 /* ---- she ---- */
 const act=(e,k)=>{const m=e.rig?.heroMotion;if(m?.supportsAction?.(k))m.startAction(k);};
 function make(){const row=G.tables.BREEDS3.find(b=>b[0]===K.KEY);if(!row||!H.standing)return null;const h={id:-833,name:K.NAME,breed:K.KEY,sex:'f',colors:{body:row[5],mane:row[6]},coat:row[7]?.coat||null,glow:false,horn:false,wings:true,dragon:false,foal:false,bond:0,stats:{speed:9,stamina:9,jump:9,accel:9,agility:9}},e=H.standing.make(h),g=e.parts.group;
  Object.assign(e,{h,pos:new T.Vector3(K.LAMP.x,0,K.LAMP.z),heading:0,v:0,phase:0,air:0,path:null});g.name=K.NAME+' at the old lamp';g.rotation.order='YXZ';g.visible=false;return e;}
 function pose(e,v,dt,down){const g=e.parts.group,quiet=v<.12,G0=A.gaitFor(v);e.phase+=quiet?dt*1.2:v*dt/G0.len*TAU;if(e.rig){e.rig.nativeCanFly=true;e.rig.nativeFlying=e.air>.03;e.rig.nativeLanding=e.air>.03&&!!down;e.rig.nativeAltitude=e.air;}
  A.animateHorse(e.parts,e.phase,quiet?.05:G0.amp,G0,true,clock,0,dt);H.dressWithRig(e,e.parts,e.h.colors,{inTurn:true,breed:e.h.breed,coat:e.h.coat,wings:true,seed:e.h.id});A.tickRig(e,quiet?0:v,dt,clock,0);g.visible=!!e.rig&&!e.rigStandIn;}
 function fly(e,way,speed){const c=new T.CatmullRomCurve3(way.map(([x,y,z])=>new T.Vector3(x,ground(x,z)+y,z)),false,'centripetal');c.arcLengthDivisions=120;e.path={c,all:c.getLength(),s:0,wait:speed?0:.55};e.v=speed;if(speed){c.getPointAt(0,V);c.getTangentAt(0,D);e.pos.set(V.x,0,V.z);e.heading=Math.atan2(D.x,D.z);}else act(e,'look');}
 /** along her way; true at the moment her feet are on the ground */
 function air(e,dt,gone){const q=e.path,g=e.parts.group,left=q.all-q.s;q.wait-=dt;const go=q.wait>0?0:K.pace(q.s,gone?1e3:left);e.v+=(go-e.v)*Math.min(1,dt*2.2);q.s=Math.min(q.all,q.s+e.v*dt);q.c.getPointAt(q.s/q.all,V);q.c.getTangentAt(Math.min(.999,q.s/q.all),D);const floor=ground(V.x,V.z),was=e.heading;e.air=Math.max(0,V.y-floor);
  if(hyp(D.x,D.z)>.12)e.heading+=wrap(Math.atan2(D.x,D.z)-e.heading)*Math.min(1,dt*3.4);const bank=clamp(wrap(e.heading-was)/Math.max(dt,.001)*.40,-.46,.46),low=Math.min(1,e.air/3);e.pos.set(V.x,0,V.z);
  /* a moth does not glide: with every beat she sinks a little and is lifted again */
  g.position.set(V.x,floor+e.air+.13*low*Math.sin(clock*4.1),V.z);g.rotation.y=e.heading;g.rotation.x+=(clamp(-D.y*.5,-.30,.28)*low-g.rotation.x)*Math.min(1,dt*4);g.rotation.z+=(-bank*low-g.rotation.z)*Math.min(1,dt*3);pose(e,e.v,dt,!gone&&left<15);
  if(q.s<q.all-.02)return false;e.path=null;e.air=0;e.v=0;g.rotation.x=g.rotation.z=0;if(e.rig){e.rig.nativeFlying=e.rig.nativeLanding=false;e.rig.nativeAltitude=0;}return true;}
 /* green dust falls from her wings and shines in the light: a few points, only while she is there */
 function dust(){const n=few?40:90,g=new T.BufferGeometry(),s=new Float32Array(n*3);for(let i=0;i<n*3;i++)s[i]=(i*.7548777+.13*(i%3))%1;g.setAttribute('position',new T.BufferAttribute(s,3));const m=new T.ShaderMaterial({name:'Old lamp | dust',transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{uTime:{value:0},uAt:{value:new T.Vector3()},uOn:{value:0},uPx:{value:600}},
   vertexShader:'uniform float uTime,uOn,uPx;uniform vec3 uAt;varying float vA;void main(){float t=fract(position.y+uTime*(.10+.08*position.x)),a=position.z*6.2832*5.;vec3 p=uAt+vec3(cos(a+t)*(.3+1.7*position.x),1.9-t*1.9,sin(a+t)*(.3+1.7*position.x));vec4 v=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp(uPx*.016/max(.4,-v.z),1.,9.);vA=uOn*sin(t*3.1416)*(.45+.55*sin(uTime*5.+position.x*60.));}',
   fragmentShader:'varying float vA;void main(){vec2 q=gl_PointCoord-.5;float d=1.-smoothstep(.0,.25,dot(q,q));gl_FragColor=vec4(vec3(.66,1.,.52)*d*max(0.,vA)*.9,1.);}'});const o=own(new T.Points(g,m));o.name='Old lamp | dust';o.frustumCulled=false;o.renderOrder=6;G.scene.add(o);return o;}
 let green=null;
 /* ---- begin and end ---- */
 function lightUp(alone){want=1;S={m:K.begin(),e:null,alone:!!alone,notes:0,burn:0};[392,523.25,659.25].forEach((f,i)=>tone(f,1.2,.035,i*.16));return S;}
 function putOut(){want=0;hush();if(S?.e){H.standing.away(S.e);}S=null;if(green)green.visible=false;}
 function tick(dt,{busy=false,night=true}={}){
  clock+=dt;if(!solid)return;const far=hyp(P.pos.x-K.LAMP.x,P.pos.z-K.LAMP.z);root.visible=far<240;if(still!==(!!S&&!S.alone&&far<45)){still=!still;document.body.classList.toggle('ml-lamp',still);}if(S&&busy){putOut();}
  on+=((want?1:0)-on)*Math.min(1,dt*(want?1.7:1.1));const lit=on>.01,flick=.94+.04*Math.sin(clock*9.7)+.02*Math.sin(clock*23.1);fire.visible=glow.visible=lit;fire.material.uniforms.uTime.value=clock%600;fire.material.uniforms.uOn.value=on;glow.material.opacity=on*flick*.85;if(light)light.intensity=on*flick*7.5;
  const moths=S?S.m.step==='out'?0:S.alone?K.smooth(0,16,S.burn):S.m.moths:0,u=small.material.uniforms;u.uMany.value+=clamp(moths-u.uMany.value,-dt*.5,dt*.5);u.uTime.value=clock%3600;u.uOn.value=on;small.visible=u.uMany.value>.003&&far<70;
  if(!S)return;S.burn+=dt;
  if(S.alone){if(!night||far>90||S.burn>300)putOut();return;}
  const e=S.e,m=S.m,v=Math.abs(P.speed||0),x=e?e.pos.x:K.LAMP.x,z=e?e.pos.z:K.LAMP.z,dx=P.pos.x-x,dz=P.pos.z-z,d=hyp(dx,dz),you=Math.atan2(dx,dz);let down=false;
  if(m.step==='touch'){m.t+=dt;e.heading+=wrap(you-e.heading)*Math.min(1,dt*2.4);if(!S.nuzzled&&m.t>.15){S.nuzzled=true;act(e,'nuzzle');G.petVoice?.('horse');RISE.slice(3).forEach((f,i)=>tone(f,1.1,.036,i*.14,'triangle'));}stand(e,0,dt);if(m.t>2.8){const at={x:e.pos.x,z:e.pos.z,h:e.heading};H.standing.away(e);S={m:K.begin(),e:null,alone:true,notes:0,burn:20};S.m.moths=1;if(green)green.visible=false;hush();onTouch(at);}return;}
  if(e?.path){down=air(e,dt,m.step==='out');if(down&&m.step==='out'){putOut();return;}if(down){tone(196,.9,.03);W.puffDust?.(e.pos.x,ground(e.pos.x,e.pos.z)+.08,e.pos.z,{size:1.6,opacity:.22});}}
  const o=K.moment(m,{d,v,down,night},dt);
  if(o.fly==='in'){const n=S.e=make();if(!n){putOut();return;}fly(n,K.wayIn(P.pos),7);[523.25,493.88,440,392,329.63].forEach((f,i)=>tone(f,2.2,.026,i*.5));green||=dust();}
  if(o.fly==='round'){fly(e,K.wayRound(e.pos,e.heading,P.pos),0);tone(293.66,.6,.03);}
  if(o.fly==='out'&&e){fly(e,K.wayOut(e.pos,e.heading),0);}
  if(m.step==='out'&&!e){putOut();return;}
  if(e&&!e.path){const to=o.look==='you'?you:Math.atan2(K.LAMP.x-e.pos.x,K.LAMP.z-e.pos.z);let w=0;if(o.walk>.02){const a=2.1,b=G.onFoot?.on?.5:1.7,sn=Math.sin(P.heading),cs=Math.cos(P.heading),side=S.side||=(-dx*cs+dz*sn)<0?-1:1,tx=P.pos.x+sn*a*.8+cs*side*b,tz=P.pos.z+cs*a*.8-sn*side*b,q=hyp(tx-e.pos.x,tz-e.pos.z);if(q>.35&&d>1.7){w=o.walk;e.heading+=wrap(Math.atan2(tx-e.pos.x,tz-e.pos.z)-e.heading)*Math.min(1,dt*2.6);e.pos.x+=Math.sin(e.heading)*w*dt;e.pos.z+=Math.cos(e.heading)*w*dt;}else{m.step='touch';m.t=0;}}else e.heading+=wrap(to-e.heading)*Math.min(1,dt*(m.step==='shy'?.9:1.8));
   e.v+=(w-e.v)*Math.min(1,dt*5);stand(e,e.v<.06?0:e.v,dt);if(m.step==='shy'){const k=Math.floor(m.trust*7);if(k>S.notes)tone(RISE[Math.min(7,k)],1.4,.030);S.notes=k;if(!S.looked&&m.t>1.4){S.looked=true;act(e,'look');}}}
  if(green){const g=green.material.uniforms,s=!!e&&e.parts.group.visible;green.visible=s;g.uTime.value=clock%600;g.uOn.value+=((s?1:0)-g.uOn.value)*Math.min(1,dt);if(e)g.uAt.value.copy(e.parts.group.position);g.uPx.value=innerHeight;}
  if(S)say(o.say,['shy','come'].includes(m.step)?m.trust:-1);}
 function stand(e,v,dt){const g=e.parts.group;e.air=0;g.position.set(e.pos.x,ground(e.pos.x,e.pos.z),e.pos.z);g.rotation.y=e.heading;pose(e,v,dt,false);}
 return {root,build,lightUp,putOut,tick,get ready(){return solid;},get on(){return S;},get lit(){return want>0;},get small(){return small;}};}
