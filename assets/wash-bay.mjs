/* Washing a horse in the wash bay: he is led in, she takes the hose, then the sponge, then the hose again, and he
   shakes himself. E goes on to the next step, and it goes on by itself too; a step away ends it at any time. */
const SIDE=1.24,NEAR=.70,HX=-.20,BACK=-.42,WINGED={side:1.34,near:.86,back:.46,mid:.52,sweep:.30};                                     // where she stands with the hose and with the sponge, his middle (all in the bay's own x), and how far behind his middle she is
export const STEPS=[{id:'water',s:5.2},{id:'soap',s:6.4},{id:'rinse',s:5.6},{id:'shake',s:1.9}];
/** The way into the bay from where he is; he goes in at the end he is nearer to. bay {x,z,ry}, who {x,z} */
export function wayIn(bay,who){
 const c=Math.cos(bay.ry),s=Math.sin(bay.ry),dx=who.x-bay.x,dz=who.z-bay.z,x=dx*c-dz*s,z=dx*s+dz*c,dir=z<0?1:-1,w=(a,b)=>({x:bay.x+a*c+b*s,z:bay.z-a*s+b*c}),path=[];
 if(Math.abs(z)<2.9&&Math.abs(x-HX)>.7){const side=x>HX?1:-1;path.push(w(side>0?Math.max(2.6,x):Math.min(-2.8,x),-dir*3.0));}
 if(Math.hypot(x-HX,z+dir*3.1)>.9||Math.abs(x-HX)>.5)path.push(w(HX,-dir*3.1));
 path.push(w(HX,0));return {path,dir,h:bay.ry+(dir>0?0:Math.PI),at:w};
}
export function createWash(G,{water}){
 const {THREE:T,scene}=G,F=G.onFoot,W=G.world,N=G.small?320:760,v=new T.Vector3(),q=new T.Vector3(),hand=new T.Vector3(),dirV=new T.Vector3(),aim=new T.Vector3(),clamp=(x,a,b)=>x<a?a:x>b?b:x,ez=k=>k*k*(3-2*k);
 let S=null,props=null,noise=null,sound=null,view=0,last=null;

 /* ---- drops, lather and bubbles: one cloud of points ---- */
 function build(){
  if(props)return props;const g=new T.Group();g.name='Wash bay | water';
  const geo=new T.BufferGeometry(),pos=new Float32Array(N*3),look=new Float32Array(N*3),vel=new Float32Array(N*3);geo.setAttribute('vel',new T.BufferAttribute(vel,3).setUsage(T.DynamicDrawUsage));geo.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage));geo.setAttribute('look',new T.BufferAttribute(look,3).setUsage(T.DynamicDrawUsage));
  const mat=new T.ShaderMaterial({name:'Wash bay | drops',transparent:true,depthWrite:false,uniforms:{tall:{value:new T.Vector2(1200,800)},light:{value:1}},
   // a drop in flight is a streak along its way across the picture
   vertexShader:`attribute vec3 look,vel;uniform vec2 tall;varying vec3 vL;varying vec3 vWay;void main(){vL=look;vec4 m=modelViewMatrix*vec4(position,1.0);gl_Position=projectionMatrix*m;float w=max(1.6,look.x*projectionMatrix[1][1]*tall.y*.5/max(.2,-m.z)),l=w;vWay=vec3(1.0,0.0,1.0);
    if(look.z<.5){vec4 n=projectionMatrix*(modelViewMatrix*vec4(position+vel*(look.x<.0125?.034:.016),1.0));vec2 s=(n.xy/n.w-gl_Position.xy/gl_Position.w)*tall*.5;float k=length(s);l=min(w+k,110.0);if(k>.01)vWay=vec3(s/k,w/l);}
    gl_PointSize=min(l,140.0);if(look.y<=0.0)gl_Position=vec4(2.0,2.0,2.0,1.0);}`,
   fragmentShader:`uniform float light;varying vec3 vL;varying vec3 vWay;void main(){vec2 p=gl_PointCoord*2.0-1.0;vec2 e=vec2(p.x,-p.y);e=vec2(dot(e,vWay.xy),(e.x*vWay.y-e.y*vWay.x)/vWay.z);float r=dot(e,e);if(r>1.0)discard;float a;vec3 c;
    if(vL.z>2.5){a=(1.0-r)*(1.0-r);c=vec3(.86,.92,.97);}
    else if(vL.z>1.5){float rim=smoothstep(.45,.95,r)*(1.0-smoothstep(.95,1.0,r)),gl=smoothstep(.10,.0,dot(p-vec2(-.35,-.4),p-vec2(-.35,-.4)));a=rim*.55+gl*.9;c=mix(vec3(.75,.88,1.0),vec3(1.0,.78,.92),.5+.5*sin(p.x*3.0+p.y*2.0+vL.x*90.0))+gl*.6;}
    else if(vL.z>.5){a=(1.0-r*r)*.92;c=vec3(.90,.93,.96)*(.80-.22*p.y);}
    else{a=(1.0-r)*.36;c=vec3(.76,.86,.95)*(1.0+.45*smoothstep(.4,.0,r));}
    gl_FragColor=vec4(c*light,a*vL.y);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`});
  const drops=new T.Points(geo,mat);drops.frustumCulled=false;drops.renderOrder=6;g.add(drops);
  const K=W.ranchBuilderArt.kit.mats,rubber=new T.MeshStandardMaterial({name:'Wash bay | hose',color:'#2f5a4c',roughness:.52}),SEG=34,RAD=6,hg=new T.BufferGeometry(),hp=new Float32Array((SEG+1)*RAD*3),hn=new Float32Array(hp.length),ix=[];
  for(let i=0;i<SEG;i++)for(let j=0;j<RAD;j++){const a=i*RAD+j,b=i*RAD+(j+1)%RAD;ix.push(a,b,a+RAD,b,b+RAD,a+RAD);}hg.setAttribute('position',new T.BufferAttribute(hp,3).setUsage(T.DynamicDrawUsage));hg.setAttribute('normal',new T.BufferAttribute(hn,3).setUsage(T.DynamicDrawUsage));hg.setIndex(ix);
  const hose=new T.Mesh(hg,rubber);hose.frustumCulled=false;hose.castShadow=true;g.add(hose);
  const nozzle=new T.Group(),n1=new T.Mesh(new T.CylinderGeometry(.013,.021,.15,12),K.brass),n2=new T.Mesh(new T.CylinderGeometry(.023,.019,.03,12),K.brass);n1.rotation.x=n2.rotation.x=Math.PI/2;n1.position.z=.06;n2.position.z=.14;nozzle.add(n1,n2);g.add(nozzle);
  const sponge=new T.Mesh(new T.BoxGeometry(.13,.065,.17,3,2,3),new T.MeshStandardMaterial({name:'Wash bay | sponge',color:'#d9b45c',roughness:.97}));sponge.castShadow=nozzle.children[0].castShadow=true;g.add(sponge);
  const wetFloor=new T.Mesh(new T.PlaneGeometry(2.7,2.9),new T.MeshStandardMaterial({name:'Wash bay | wet floor',color:'#0d1112',roughness:.07,metalness:0,transparent:true,opacity:0,depthWrite:false,envMapIntensity:1.5}));wetFloor.rotation.x=-Math.PI/2;g.add(wetFloor);
  g.visible=false;scene.add(g);props={g,drops,hose,nozzle,sponge,wetFloor,pos,look,vel,SEG,RAD,p:Array.from({length:N},()=>({life:0})),next:0,rate:0};
  try{G.programWarmup?.soon?.(g,8000,{files:true});}catch(e){}
  return props;
 }
 function drop(kind,x,y,z,vx,vy,vz,life,size,a=1){const P=props,d=P.p[P.next];P.next=(P.next+1)%N;d.kind=kind;d.x=x;d.y=y;d.z=z;d.vx=vx;d.vy=vy;d.vz=vz;d.life=d.max=life;d.size=size;d.a=a;}
 const R=(a=1)=>(Math.random()*2-1)*a;
 function fly(dt,floor){
  const P=props;for(let i=0;i<N;i++){const d=P.p[i],k=i*3;if(d.life>0){d.life-=dt;
    if(d.kind>2.5){d.vx*=1-dt*2.5;d.vz*=1-dt*2.5;d.vy*=1-dt*2.5;d.size+=dt*.35;}
    else if(d.kind<1.5){d.vy-=9.8*dt*(d.kind>.5?.22:1);if(d.kind>.5){d.vx*=1-dt*2;d.vz*=1-dt*2;}}else{d.vx+=R(.8)*dt;d.vz+=R(.8)*dt;d.vy+=(.28-d.vy)*dt;}
    d.x+=d.vx*dt;d.y+=d.vy*dt;d.z+=d.vz*dt;
    if(d.jet&&d.life<=0&&Math.random()<.42){const s=.6+Math.random()*1.2;d.jet=false;d.kind=0;d.vx=d.ox*s+R(1.1);d.vy=.4+Math.random()*1.5;d.vz=d.oz*s+R(1.1);d.life=d.max=.24+Math.random()*.26;d.size=.006+Math.random()*.010;d.a=1.4;}
    if(d.y<floor&&d.kind<1.5){d.life=0;}}
   P.pos[k]=d.x||0;P.pos[k+1]=d.y||0;P.pos[k+2]=d.z||0;P.look[k]=d.size||0;P.look[k+1]=d.life>0?d.a*Math.min(1,d.life/d.max*2.2):0;P.look[k+2]=d.kind||0;P.vel[k]=d.vx||0;P.vel[k+1]=d.vy||0;P.vel[k+2]=d.vz||0;}
  P.drops.geometry.attributes.vel.needsUpdate=P.drops.geometry.attributes.position.needsUpdate=P.drops.geometry.attributes.look.needsUpdate=true;
 }
 function drawHose(pts){ // a tube along a smooth line through the points
  const {hose,SEG,RAD}=props,curve=new T.CatmullRomCurve3(pts,false,'centripetal'),at=hose.geometry.attributes.position,no=hose.geometry.attributes.normal,t=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
  for(let i=0;i<=SEG;i++){curve.getPoint(i/SEG,c);curve.getTangent(i/SEG,t);a.set(0,1,0);if(Math.abs(t.y)>.94)a.set(1,0,0);a.cross(t).normalize();b.crossVectors(t,a);for(let j=0;j<RAD;j++){const w=j/RAD*Math.PI*2,x=a.x*Math.cos(w)+b.x*Math.sin(w),y=a.y*Math.cos(w)+b.y*Math.sin(w),z=a.z*Math.cos(w)+b.z*Math.sin(w),k=i*RAD+j;at.setXYZ(k,c.x+x*.0125,c.y+y*.0125,c.z+z*.0125);no.setXYZ(k,x,y,z);}}
  at.needsUpdate=no.needsUpdate=true;
 }
 /* the rush of the water, made in code */
 function rush(on,rub=0){
  try{const c=G.audio?.ctx?.();if(!c||c.state==='closed')return;const loud=G.audio.muted()?0:G.audio.vol();
   if(!sound){if(!on&&!rub)return;if(!noise||noise.c!==c){const b=c.createBuffer(1,c.sampleRate*2,c.sampleRate),d=b.getChannelData(0);let l=0;for(let i=0;i<d.length;i++){l=l*.25+(Math.random()*2-1)*.75;d[i]=l;}noise={c,b};}
    const n=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();n.buffer=noise.b;n.loop=true;f.type='bandpass';f.frequency.value=2600;f.Q.value=.5;g.gain.value=0;n.connect(f);f.connect(g);g.connect(c.destination);n.start();sound={c,n,f,g};}
   sound.f.frequency.setTargetAtTime(on?2600:1500,c.currentTime,.1);sound.g.gain.setTargetAtTime(loud*(on?.075:rub*.05),c.currentTime,.12);
  }catch(e){}
 }
 function hush(){if(!sound)return;const s=sound;sound=null;try{s.g.gain.setTargetAtTime(0,s.c.currentTime,.15);setTimeout(()=>{try{s.n.stop();s.n.disconnect();s.g.disconnect();}catch(e){}},900);}catch(e){}}

 const name=()=>G.horse.ridden()?.name||'your horse';
 const local=(bay,x,y,z,out)=>{const c=Math.cos(bay.ry),s=Math.sin(bay.ry);return out.set(bay.x+x*c+z*s,bay.y+y,bay.z-x*s+z*c);};
 function start(o){
  if(S)return next();const h=G.horse.ridden(),p=G.horse.player;if(!h)return false;
  if(p.flying||(p.y||0)>.5||G.course?.get?.()){G.toast('🚿 Not just now.');return false;}
  if(!F.on&&!F.dismount())return false;const e=F.parked;if(!e)return false;
  const bay={x:o.g.position.x,y:o.g.position.y,z:o.g.position.z,ry:o.g.rotation.y};
  if(Math.hypot(e.x-bay.x,e.z-bay.z)>30){G.toast('🐴 '+name()+' is too far away. Whistle, or bring '+name()+' here first.');return false;}
  build();last=null;const in_=wayIn(bay,e),lift=bay.y+.063-W.groundH(bay.x,bay.z);
  S={o,bay,dir:in_.dir,e,h,step:-1,t:0,there:false,here:false,w:water.of(h.id),rub:0,hit:new T.Vector3(),floorA:0};S.w.hold=true;S.wings=!!(h.wings||h.dragon);S.back=S.wings?WINGED.back:BACK;S.side=S.wings?WINGED.side:SIDE;S.big=h.dragon?1.22:h.wings?1.08:1;   // folded wings lie along his flank: there she stands at his shoulder, in front of them
  F.standUp(true);
  const at=in_.at(S.side,in_.dir*S.back),me=p.pos,c=Math.cos(bay.ry),s=Math.sin(bay.ry),lx=(me.x-bay.x)*c-(me.z-bay.z)*s,lz=(me.x-bay.x)*s+(me.z-bay.z)*c,way=[];
  if(lx<.4)way.push(in_.at(Math.max(1.9,lx),lz<0?Math.min(lz,-1.9):Math.max(lz,1.9)),in_.at(1.9,lz<0?-1.6:1.6));       // not through the wall, and not through him
  const spot={stand:true,x:at.x,z:at.z,h:bay.ry-Math.PI/2,floor:bay.y+.06,seat:.45,way,arm};S.spot=spot;
  if(!F.sit(spot)){S=null;return false;}
  F.lead({path:in_.path,h:in_.h,lift,done:()=>{if(S)S.there=true;}});
  coil(false);props.g.visible=true;return true;
 }
 /* the hose on the hook is the one in her hand */
 function coil(on){S.o.g.traverse(m=>{if(m.isMesh&&/wash garden hose/.test(m.material?.name||''))m.visible=on;});}
 function arm(){return S&&S.step>=0&&S.step<3?{dir:aim,both:S.step!==1}:null;}
 function next(){if(!S||S.step<0||S.t<1.4)return false;return go(S.step+1);}
 function go(i){
  S.step=i;S.t=0;if(i<STEPS.length)undress();const near=STEPS[i]?.id==='soap';F.slide?.(local(S.bay,near?S.wings?WINGED.near:NEAR:S.side,0,S.dir*(near&&!S.wings?BACK+.22:S.back),new T.Vector3()));
  if(STEPS[i]?.id==='shake'){rush(false);try{F.playHorseAction('toss');}catch(e){}S.w.clean=true;S.w.foam=0;}
  if(i>=STEPS.length)return stop(true);
  return true;
 }
 /* no horse is washed with a saddle or a rug on: they are off while it lasts */
 function undress(){const rig=S.e.rig;S.off||=[];if(rig)rig.unsaddled=true;for(const [name,on]of G.mastery?.LOOKS?.get(rig)?.on||[])if(/^acc(?!mane|tail)/.test(name))for(const m of on.made?.handles||[])if(m.visible){m.visible=false;S.off.push(m);}}
 function stop(done){
  if(!S)return false;const s=S;coil(true);if(s.e.rig)s.e.rig.unsaddled=false;for(const o of s.off||[])o.visible=true;S=null;s.w.hold=false;s.w.run=0;if(!done)s.w.foam*=.6;s.w.fade=true;last={s,t:0};hush();F.standUp(true);F.free?.();
  if(done){try{G.ui.careAct('groom');}catch(e){}}
  return true;
 }
 function tick(dt,t){
  if(last){last.t+=dt;props.nozzle.visible=props.sponge.visible=props.hose.visible=false;const w=last.s.w;w.foam=Math.max(0,w.foam-dt*.4);props.wetFloor.material.opacity=G.ranchSys.decorObjs.includes(last.s.o)?Math.max(0,props.wetFloor.material.opacity-dt*.02):0;fly(dt,last.s.bay.y+.05);if(!S&&last.t>30&&props.wetFloor.material.opacity<=0){props.g.visible=false;last=null;}}
  if(!S)return;
  const {bay,dir,e,w}=S,P=props;S.t+=dt;if(!F.sitting||F.sitting!==S.spot||F.parked!==e){stop(false);return;}
  if(S.step<0){if(S.there&&F.arrived!==false&&S.t>.5&&F.settled)go(0);}
  else if(S.t>STEPS[S.step].s){go(S.step+1);if(!S)return;}
  const id=S.step>=0?STEPS[S.step].id:'lead',wetting=id==='water'||id==='rinse';
  // where the water or the sponge is just now: over his neck, his back, his side and his legs
  const sweep=Math.sin(S.t*1.25-1.2),yy=id==='soap'?1.22+.24*Math.sin(S.t*5.2):1.17+.25*Math.sin(S.t*2.6),side=dir,ch=Math.cos(e.heading),sh=Math.sin(e.heading),lift=bay.y-W.groundH(e.x,e.z);
  const hz=S.wings?WINGED.mid+WINGED.sweep*(id==='soap'?Math.sin(S.t*.9):sweep)+(id==='soap'?.08*Math.cos(S.t*5.2):0):id==='soap'?.12+.42*Math.sin(S.t*.9)+.10*Math.cos(S.t*5.2):.10+.62*sweep,hx=side*.30;S.hit.set(e.x+hx*ch+hz*sh,W.groundH(e.x,e.z)+lift+yy,e.z-hx*sh+hz*ch);
  const M=F.rider;if(M?.boneAt){M.boneAt('upperarm_r',v);dirV.copy(S.hit).sub(v);aim.lerp(dirV.normalize(),Math.min(1,dt*9));M.boneAt('hand_r',hand);}
  const out=v.set(side*ch,0,-side*sh);                                 // away from him, to her
  P.nozzle.visible=id!=='soap'&&id!=='shake';P.sponge.visible=id==='soap';P.hose.visible=id!=='shake';
  dirV.copy(S.hit).sub(hand);const far=dirV.length()||1;dirV.divideScalar(far);
  P.nozzle.position.copy(hand).addScaledVector(dirV,.07);P.nozzle.lookAt(S.hit);P.sponge.position.copy(hand).addScaledVector(aim,.10);P.sponge.lookAt(S.hit);
  local(bay,0,.072,0,P.wetFloor.position);P.wetFloor.rotation.z=bay.ry;P.wetFloor.material.opacity=clamp(P.wetFloor.material.opacity+dt*(wetting?.12:-.01),0,.46);
  if(P.hose.visible){const end=id==='soap'||S.step<0?local(bay,1.15,.09,dir*.75,new T.Vector3()):hand.clone().addScaledVector(dirV,.0),pts=[[-1.155,1.0,.62],[-1.12,.42,.74],[-.98,.085,1.12],[-.25,.075,1.36],[.55,.078,1.22],[1.18,.082,.82]].map(a=>local(bay,...a,new T.Vector3()));
   if(id!=='soap'&&S.step>=0)pts.push(local(bay,1.52,.45,dir*.30,new T.Vector3()));pts.push(end);drawHose(pts);}
  w.run+=((wetting?1:0)-w.run)*Math.min(1,dt*3);
  if(wetting){w.line=2;w.wet=Math.min(1,w.wet+dt/3.6);if(id==='rinse')w.foam=Math.max(0,w.foam-dt/4.4);
   P.rate+=dt*N*.95;const tf=clamp(far/6.5,.06,.4);while(P.rate>1){P.rate--;const nx=P.nozzle.position.x+dirV.x*.09,ny=P.nozzle.position.y+dirV.y*.09,nz=P.nozzle.position.z+dirV.z*.09,sx=R(.09),sy=R(.09),sz=R(.09);
     drop(0,nx,ny,nz,(S.hit.x+sx-nx)/tf,(S.hit.y+sy-ny)/tf+4.9*tf,(S.hit.z+sz-nz)/tf,tf,.008+Math.random()*.010,.95);const d=P.p[(P.next+N-1)%N];d.jet=true;d.ox=out.x;d.oz=out.z;
     if(Math.random()<.035)drop(3,S.hit.x+out.x*.08,S.hit.y,S.hit.z+out.z*.08,out.x*.7+R(.5),.25+R(.3),out.z*.7+R(.5),.55,.12,.13);
     if(Math.random()<.16){const a=R(.62),b=R(.20);drop(id==='rinse'&&Math.random()<w.foam?1:0,e.x+b*ch+a*sh,W.groundH(e.x,e.z)+lift+.80+Math.random()*.1,e.z-b*sh+a*ch,0,-.2,0,.42,.010,.95);}}}
  if(id==='soap'){w.foam=Math.min(1,w.foam+dt/4.6);w.wet=Math.max(w.wet,.9);P.rate+=dt*26;while(P.rate>1){P.rate--;const s=.4+Math.random()*.5;
    if(Math.random()<.6)drop(1,S.hit.x+R(.07),S.hit.y+R(.07),S.hit.z+R(.07),out.x*s+R(.3),.2+Math.random()*.5,out.z*s+R(.3),.7+Math.random()*.5,.022+Math.random()*.035,.95);
    else drop(2,S.hit.x+R(.2),S.hit.y+.1+R(.2),S.hit.z+R(.2),out.x*.4+R(.25),.25+Math.random()*.3,out.z*.4+R(.25),2.2+Math.random()*1.6,.028+Math.random()*.055,.9);}}
  if(id==='shake'&&S.t<1.3){P.rate+=dt*N*.5;while(P.rate>1){P.rate--;const a=.95+Math.random()*.4,u=Math.random()*6.28,s=1.2+Math.random()*1.8;drop(0,e.x+a*sh+R(.12),W.groundH(e.x,e.z)+lift+1.62+R(.2),e.z+a*ch+R(.12),Math.cos(u)*s,.5+Math.random()*1.8,Math.sin(u)*s,.5+Math.random()*.3,.008+Math.random()*.010,.95);}}
  if(S.step>=0)rush(wetting,id==='soap'?Math.max(0,Math.sin(S.t*10.4)):0);
  fly(dt,bay.y+.05);
 }
 function light(k){if(props)props.drops.material.uniforms.light.value=k;}
 const eye=new T.Vector3(),to=new T.Vector3();
 function camera(c){
  view+=((S&&!document.body.classList.contains('fpv')?1:0)-view)*(1-Math.exp(-2.4*Math.min(c.dt||.016,.1)));if(view<.004||!S&&!last)return false;
  const s=S||last.s,O=W.camOrbit,yaw=(O?O.yaw:0),r=3.9*s.big*(O?clamp(O.dist/6.2,.65,1.12):1),round=s.wings?.02:.40,a=(s.dir>0?round:Math.PI-round)+yaw,up=1.02+r*Math.sin(clamp(O?O.pitch-.10:.17,.03,.9));
  local(s.bay,.16+Math.sin(a)*r,up,Math.cos(a)*r,eye);local(s.bay,.16,.98*s.big+(s.h.dragon?.12:0),s.dir*.22,to);try{W.followCamera.resolve(to,eye,eye);}catch(e){}
  const cam=G.camera,k=ez(clamp(view,0,1));if(props){const h=G.renderer?.getDrawingBufferSize?.(q2);if(h)props.drops.material.uniforms.tall.value.copy(h);}
  q.copy(cam.position);const look=cam.getWorldDirection(new T.Vector3()).multiplyScalar(to.distanceTo(q)).add(q);cam.position.lerp(eye,k);look.lerp(to,k);cam.lookAt(look);return true;
 }
 const q2=new T.Vector2();
 return {start,next,stop,tick,camera,light,prepare:build,get busy(){return !!S;},get bay(){return S?.o||null;},get step(){return S&&S.step>=0?STEPS[S.step].id:S?'lead':null;},get state(){return S;},
  label(){if(!S)return '';if(S.step<0)return '🐴 '+name()+' is coming…';const id=STEPS[S.step].id;return id==='water'?'🧽 Soap (E)':id==='soap'?'🚿 Rinse (E)':id==='rinse'?'✨ Finish (E)':'';}};
}
