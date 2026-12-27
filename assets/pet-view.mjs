/* The living pet beside the Pets screen. While the screen is open the horse waits, the chosen pet comes to a clear spot in
   front of him, and the camera stands low in front of it and frames it in the space the screen leaves free. When it runs for
   the ball the camera steps back and keeps both in the picture. A finger or the mouse turns the view. */
const CSS=`
#petPanel.se-fr{background:linear-gradient(90deg,#36271c00 38%,#36271c80 100%)!important;backdrop-filter:none!important;cursor:grab;touch-action:none}
#petPanel.se-fr.turning{cursor:grabbing}
#petPanel.se-fr>*{width:min(560px,48vw)!important;margin-inline:auto 18px!important;cursor:auto;touch-action:auto}
#petPanel.se-fr>.mk-panel-body{touch-action:pan-y}
@media(max-width:760px) and (min-height:441px){
 #petPanel.se-fr{background:linear-gradient(180deg,#36271c00 45%,#36271c80 100%)!important;padding-top:calc(var(--sef-top) + 34vh)!important}
 #petPanel.se-fr>*{width:calc(100% - 16px)!important;margin-inline:auto!important}}
@media(max-height:440px){#petPanel.se-fr>.mk-panel-head{display:none!important}#petPanel.se-fr>.mk-panel-body{border-radius:14px 14px 0 0!important;padding-top:10px!important}}
.petHearts{position:fixed;inset:0;pointer-events:none;z-index:12;overflow:hidden}
.petHearts svg{position:absolute;width:26px;height:26px;margin:-13px;opacity:0;animation:petHeart 1.5s ease-out forwards;filter:drop-shadow(0 1px 2px #0005)}
@keyframes petHeart{0%{opacity:0;transform:translateY(10px) scale(.4)}18%{opacity:1;transform:translateY(-6px) scale(1.1)}100%{opacity:0;transform:translate(var(--dx),-95px) scale(.85)}}`;
const TURN=Math.PI/180;

export function createPetView({G,THREE,panel,petOf}){
 let ready=false,hearts=null;
 const S={on:false,snap:true,turn:0,fov:null,heading:null,spot:null,back:0,ball:null},eye=new THREE.Vector3(),at=new THREE.Vector3(),goal=new THREE.Vector3(),look=new THREE.Vector3(),v=new THREE.Vector3(),gap={l:.05,r:.5,t:.1,b:1};
 const shown=()=>{const p=panel();return !!p&&p.classList.contains('se-fr')&&p.style.display!=='none'&&p.style.display!=='';};
 function measure(){const W=innerWidth||1,H=innerHeight||1,p=panel(),body=p.querySelector(':scope>.mk-panel-body'),head=p.querySelector(':scope>.mk-panel-head,:scope>.ph'),bar=document.getElementById('seFrameTop')?.getBoundingClientRect().bottom||0;if(!body)return;
  const b=(head?.offsetHeight?head:body).getBoundingClientRect();gap.l=0;gap.t=bar/H;if(b.left<W*.3){gap.r=1;gap.b=Math.min(1,b.top/H);}else{gap.r=body.getBoundingClientRect().left/W;gap.b=1;}}
 /* a clear place for the pet, well in the open, with room in front of it for the camera: in front of the horse to one side
    or the other, else beside him, else behind him */
 function choose(){const p=G.horse.player,g=G.petModels?.ground;if(!p)return null;const h=p.heading,fx=Math.sin(h),fz=Math.cos(h),rx=-fz,rz=fx,hy=G.world.groundH(p.pos.x,p.pos.z);let best=null;
  for(const [a,b,k] of [[1.5,2.0,0],[-1.5,2.0,0],[2.1,1.1,.2],[-2.1,1.1,.2],[.9,2.9,.3],[-.9,2.9,.3],[2.5,0,.5],[-2.5,0,.5],[2.2,-1.4,.8],[-2.2,-1.4,.8]]){
   const x=p.pos.x+rx*a+fx*b,z=p.pos.z+rz*a+fz*b,n=Math.hypot(a,b),ox=(rx*a+fx*b)/n,oz=(rz*a+fz*b)/n;let s=k+Math.abs(G.world.groundH(x,z)-hy)*.8;
   if(g){if(!g.open(x,z,.55))s+=6;for(const d of [1,2,3])if(!g.open(x+ox*d,z+oz*d,.4))s+=2;}
   if(!best||s<best.s)best={s,x,z,ox,oz};}
  return best;}
 function begin(){const p=G.horse.player;S.on=true;document.body.classList.add('se-ov-open','pet-view');S.snap=true;S.turn=0;S.back=0;S.heading=p?.heading??null;S.fov=G.camera?.fov??null;S.measured=0;S.spot=choose();}
 function end(){S.on=false;S.ball=null;document.body.classList.remove('se-ov-open','pet-view');if(hearts)hearts.innerHTML='';if(G.camera&&S.fov){G.camera.fov=S.fov;G.camera.updateProjectionMatrix();}}
 G.on('tick',()=>{const open=shown();if(open!==S.on){open?begin():end();S.changed?.(open);}if(!S.on)return;const p=G.horse.player;if(!p)return;p.speed=0;if(S.heading!=null)p.heading=S.heading;});
 G.on('camera',c=>{
  if(!S.on||!shown())return false;const cam=G.camera,q=S.spot;if(!cam||!q)return false;if(S.measured--<=0){measure();S.measured=20;}
  const pet=petOf(),spec=pet?.parts?.spec,d0=pet?.parts?.real?.inst?.dims,h=d0?.h||(spec?.h||.4)*(spec?.grow||1),len=Math.max(h*.8,d0?.len||(spec?.len||.5)),dt=c.dt||.016,near=pet&&Math.hypot(pet.pos.x-q.x,pet.pos.z-q.z)<1.3;
  // what must fit: the pet with room to jump and stretch; and the ball, and the pet on its way, while they are out there
  const px=near?pet.pos.x:q.x,pz=near?pet.pos.z:q.z,ground=G.world.groundH(px,pz);goal.set(px,ground+h*.56,pz);let w=Math.max(len*1.25,h*1.25),hh=h*1.75;
  if(S.ball&&pet){const g2=G.world.groundH(pet.pos.x,pet.pos.z),k=.94;goal.set(q.x+(pet.pos.x-q.x)*k,ground+(g2-ground)*k+h*.6,q.z+(pet.pos.z-q.z)*k);w=Math.max(w*1.9,2);hh=Math.max(hh*1.5,1.2);}
  /* up behind the saddle: from his flank, with the horse's back and the rider in the picture */
  const up=pet?.st?.perch,H=G.horse.player.heading+2.05;let qx=q.ox,qz=q.oz;if(up){const g=pet.parts.group.position;goal.set(g.x,g.y+h*.35,g.z);w=1.7;hh=1.5;qx=Math.sin(H);qz=Math.cos(H);}
  const vf=32*TURN,tv=Math.tan(vf/2),th=tv*(cam.aspect||1.5),fw=Math.max(.2,gap.r-gap.l),fh=Math.max(.2,gap.b-gap.t),d=Math.max(1.15,w/(2*.84*fw*th)+len*.4,hh/(2*.84*fh*tv)+len*.4);
  if(S.snap)look.copy(goal);else look.lerp(goal,1-Math.exp(-(S.ball?Math.min(7.5,S.chase=(S.chase||2)+dt*9):(S.chase=2,4))*dt));
  const a=S.turn+.16,cs=Math.cos(a),sn=Math.sin(a),ox=qx*cs+qz*sn,oz=qz*cs-qx*sn;at.set(look.x+ox*d,look.y+d*.17,look.z+oz*d);at.y=Math.max(at.y,G.world.groundH(at.x,at.z)+.16);
  if(S.snap){eye.copy(at);S.snap=false;}else eye.lerp(at,1-Math.exp(-(S.ball?S.chase:4)*dt));
  cam.position.copy(eye);cam.lookAt(look);cam.rotateY(Math.atan(((gap.l+gap.r)/2-.5)*2*th));cam.rotateX(Math.atan(((gap.t+gap.b)/2-.5)*2*tv));
  if(Math.abs(cam.fov-32)>.05){cam.fov=32;cam.updateProjectionMatrix();}return true;});
 let from=null;
 const down=e=>{if(e.target!==panel()||!S.on)return;from={x:e.clientX,turn:S.turn};panel().classList.add('turning');try{e.target.setPointerCapture(e.pointerId);}catch{}};
 const move=e=>{if(from)S.turn=from.turn-(e.clientX-from.x)/Math.max(240,innerWidth*.35)*Math.PI;};
 const up=()=>{from=null;panel()?.classList.remove('turning');};
 function prepare(){if(ready)return;ready=true;const st=document.createElement('style');st.id='petViewCss';st.textContent=CSS;document.head.appendChild(st);hearts=document.createElement('div');hearts.className='petHearts';document.body.appendChild(hearts);
  addEventListener('pointerdown',down);addEventListener('pointermove',move);addEventListener('pointerup',up);addEventListener('pointercancel',up);addEventListener('resize',()=>{S.measured=0;});}
 /* a few hearts rise from the pet */
 function love(n=4){const c=petOf();if(!hearts||!c||!S.on)return;const h=c.parts.real?.inst?.dims?.h||.4;v.set(c.pos.x,G.world.groundH(c.pos.x,c.pos.z)+h*1.02,c.pos.z).project(G.camera);if(v.z>1)return;const x=(v.x*.5+.5)*innerWidth,y=(-v.y*.5+.5)*innerHeight;hearts.innerHTML='';
  for(let i=0;i<n;i++){const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('viewBox','0 0 24 24');s.innerHTML='<path fill="#e4566e" stroke="#fff" stroke-width="1.4" d="M12 20.5C5 15.6 2.6 12 2.6 8.4A5 5 0 0 1 12 6.2a5 5 0 0 1 9.4 2.2c0 3.6-2.4 7.2-9.4 12.1Z"/>';s.style.left=x+(i-(n-1)/2)*26+'px';s.style.top=y+(i%2)*14+'px';s.style.animationDelay=i*.13+'s';s.style.setProperty('--dx',((i-(n-1)/2)*14)+'px');hearts.appendChild(s);}}
 return{prepare,love,on:()=>S.on,spot:()=>S.spot,ball(p){S.ball=p||null;},change(fn){S.changed=fn;},out:()=>{const q=S.spot;if(!q)return null;const a=S.turn+.16;return[q.ox*Math.cos(a)+q.oz*Math.sin(a),q.oz*Math.cos(a)-q.ox*Math.sin(a)];},state:()=>({on:S.on,spot:S.spot,turn:S.turn,gap:{...gap}})};
}
