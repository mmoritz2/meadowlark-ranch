/* What drifts behind a horse as it rides: petals, leaves, seed heads, snow, fireflies, dust, moonlight
   and butterflies. One instanced mesh of small lit cards per trail, moved on the CPU, drawn in one call
   and only while something is in the air. Soft natural colours; no additive glare in daylight. */
export function createBoutiqueTrails({THREE:T,scene,kit:Q,groundH}){
 const N=220,m4=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),p3=new T.Vector3(),s3=new T.Vector3(),col=new T.Color();
 const dot=(()=>{let t=null;return()=>{if(t)return t;const c=Q.canvas(64),x=c.getContext('2d'),g=x.createRadialGradient(32,32,1,32,32,31);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.28,'rgba(255,255,255,.72)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return t=Q.texture(c,true,false);};})();
 const art=kind=>{const W=128,c=Q.canvas(W),x=c.getContext('2d');x.translate(64,64);
  if(kind==='petals'){const g=x.createLinearGradient(0,52,0,-52);g.addColorStop(0,'#fff3ec');g.addColorStop(1,'#ffffff');x.fillStyle=g;x.beginPath();x.moveTo(0,54);x.bezierCurveTo(-58,20,-46,-50,-8,-48);x.quadraticCurveTo(0,-38,8,-48);x.bezierCurveTo(46,-50,58,20,0,54);x.fill();x.strokeStyle='rgba(150,90,95,.25)';x.lineWidth=2;for(const a of[-18,0,18]){x.beginPath();x.moveTo(0,46);x.quadraticCurveTo(a,0,a*1.4,-34);x.stroke();}}
  else if(kind==='leaves'){x.fillStyle='#ffffff';x.beginPath();const R=[56,30,50,24,46,26,40];for(let i=0;i<=12;i++){const k=i<=6?i:12-i,a=-Math.PI/2+(i/12)*Math.PI*2,r=R[k];x.lineTo(Math.cos(a)*r*.95,Math.sin(a)*r+4);}x.closePath();x.fill();x.strokeStyle='rgba(70,40,20,.5)';x.lineWidth=3;x.beginPath();x.moveTo(0,60);x.lineTo(0,-46);for(const[a,b]of[[-34,-14],[34,-14],[-28,18],[28,18]]){x.moveTo(0,b+16);x.lineTo(a,b);}x.stroke();}
  else if(kind==='fluff'){x.strokeStyle='rgba(255,255,255,.95)';x.lineWidth=2.4;for(let i=0;i<17;i++){const a=-Math.PI/2+(i-8)*.15;x.beginPath();x.moveTo(0,6);x.lineTo(Math.cos(a)*50,6+Math.sin(a)*50);x.stroke();x.beginPath();x.arc(Math.cos(a)*50,6+Math.sin(a)*50,3,0,7);x.fillStyle='#fff';x.fill();}x.lineWidth=2;x.beginPath();x.moveTo(0,6);x.lineTo(0,46);x.stroke();x.fillStyle='#6a5234';x.beginPath();x.ellipse(0,52,4,9,0,0,7);x.fill();}
  else if(kind==='cloud'){let a=7;const r=()=>(a=(a*16807)%2147483647)/2147483647;for(let i=0;i<34;i++){const w=r()*6.283,d=Math.sqrt(r())*30,q=13+r()*15*(1-d/44),X=Math.cos(w)*d,Y=Math.sin(w)*d*.78+4,g=x.createRadialGradient(X-q*.2,Y-q*.35,q*.1,X,Y,q),v=Math.round(236+19*(1-(Y+26)/60));g.addColorStop(0,'rgba('+v+','+v+',255,.34)');g.addColorStop(1,'rgba('+(v-10)+','+(v-4)+',250,0)');x.fillStyle=g;x.beginPath();x.arc(X,Y,q,0,7);x.fill();}}
  else if(kind==='snow'){x.strokeStyle='#fff';x.lineCap='round';Q.flake(x,0,0,54,7);}
  else if(kind==='wing'){x.fillStyle='#ffffff';x.beginPath();x.moveTo(-60,10);x.bezierCurveTo(-46,-62,40,-66,58,-34);x.bezierCurveTo(62,-6,20,8,-60,14);x.fill();x.beginPath();x.moveTo(-60,14);x.bezierCurveTo(-20,10,34,14,34,38);x.bezierCurveTo(26,66,-30,54,-60,18);x.fill();x.strokeStyle='rgba(45,34,28,.85)';x.lineWidth=7;x.beginPath();x.moveTo(-58,4);x.bezierCurveTo(-46,-62,40,-66,58,-34);x.bezierCurveTo(60,-12,44,-2,30,2);x.stroke();x.fillStyle='rgba(45,34,28,.75)';for(const[a,b,r]of[[36,-34,7],[14,-24,5],[12,34,6]]){x.beginPath();x.arc(a,b,r,0,7);x.fill();}x.lineWidth=2;for(const a of[-40,-22,-4]){x.beginPath();x.moveTo(-56,8);x.lineTo(44,a);x.stroke();}}
  return Q.texture(c,true,false);};
 const lit=(map,o={})=>new T.MeshStandardMaterial({name:'Boutique | drifting '+(o.n||'cards'),map,alphaTest:.35,side:T.DoubleSide,roughness:.85,...(o.m||{})});
 const soft=()=>new T.MeshBasicMaterial({name:'Boutique | soft light motes',map:dot(),transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:true});
 const D={
  petals:{size:[.095,.155],life:[3.2,5.2],rate:40,fall:-.42,rise:1.25,spin:3.2,cols:['#d99aa2','#efd6cf','#c77f8a','#f3e6dc'],mat:()=>lit(art('petals'),{n:'petals'})},
  leaves:{size:[.13,.21],life:[3.0,4.8],rate:36,fall:-.75,rise:1.7,spin:4.5,cols:['#a8582a','#c98a34','#8a3f24','#b8722c','#7d6a2e'],mat:()=>lit(art('leaves'),{n:'leaves'})},
  fluff:{size:[.12,.19],life:[4.5,7],rate:24,fall:.10,rise:.75,spin:.8,upright:true,cols:['#f7f4ea','#efe9da'],mat:()=>lit(art('fluff'),{n:'seed heads',m:{alphaTest:.12}})},
  snow:{size:[.075,.14],life:[3.0,4.8],rate:44,fall:-.38,rise:1.3,spin:1.6,cols:['#ffffff','#e8f0f6'],mat:()=>lit(art('snow'),{n:'snowflakes',m:{emissive:'#93a6b4',emissiveIntensity:.18,alphaTest:.22}})},
  cloud:{size:[.75,1.45],life:[1.5,2.7],rate:42,fall:.12,rise:.46,spin:0,face:true,puff:true,cols:['#ffffff','#f4f7fc','#e9eff8'],mat:()=>lit(art('cloud'),{n:'cloud puffs',m:{alphaTest:0,transparent:true,depthWrite:false,opacity:.70,roughness:1,emissive:'#9fb0c4',emissiveIntensity:.22}})},
  fireflies:{size:[.17,.27],life:[3.6,6],rate:16,fall:.02,rise:.35,spin:0,face:true,blink:true,wander:.9,cols:['#ffd27a','#ffe3a0','#e9d27a'],mat:soft},
  gold:{size:[.05,.12],life:[1.8,3.2],rate:66,fall:-.30,rise:.9,spin:0,face:true,twinkle:true,cols:['#e9b95a','#ffdd9a','#c98f3a'],mat:soft},
  moon:{size:[.055,.14],life:[2.8,4.8],rate:44,fall:-.05,rise:.45,spin:0,face:true,twinkle:true,cols:['#cfdcf0','#eef3fb','#aebfdc'],mat:soft},
  butterflies:{size:[.17,.25],life:[8,13],rate:3,fall:0,rise:.4,spin:0,wings:true,wander:1.5,follow:.9,max:14,cols:['#d9a45c','#b7c4d8','#e6dcc0','#c98a8f'],mat:()=>lit(art('wing'),{n:'butterfly wings'})},
 };
 const built=new Map();let kind=null,acc=0,on=false;
 function build(k){if(built.has(k))return built.get(k);const d=D[k];let g;if(d.wings){g=new T.PlaneGeometry(1,1);g.translate(.47,0,0);}else g=new T.PlaneGeometry(1,1);const mesh=new T.InstancedMesh(g,d.mat(),d.wings?(d.max||9)*2:N);mesh.name='Boutique trail '+k;mesh.frustumCulled=false;mesh.visible=false;mesh.castShadow=false;mesh.receiveShadow=false;mesh.renderOrder=3;mesh.setColorAt(0,col.set('#fff'));
  const P=Array.from({length:d.max||N},()=>({t:0,life:0}));scene.add(mesh);const rec={d,mesh,P,next:0};built.set(k,rec);return rec;}
 const rnd=(a,b)=>a+Math.random()*(b-a);
 function emit(rec,o){const d=rec.d,k=rec.next=(rec.next+1)%rec.P.length,p=rec.P[k];if(d.max&&p.t<p.life)return;const back=rnd(.2,1.5),side=rnd(-.55,.55),sn=Math.sin(o.heading),cs=Math.cos(o.heading);
  p.t=0;p.life=rnd(...d.life);p.size=rnd(...d.size);p.x=o.x-sn*back+cs*side;p.z=o.z-cs*back-sn*side;p.y=o.y+(d.puff?rnd(.08,.70):rnd(.10,d.wings?2.0:1.35));p.vx=sn*o.speed*rnd(.10,.28)+cs*side*1.1;p.vz=cs*o.speed*rnd(.10,.28)-sn*side*1.1;p.vy=rnd(.5,1)*d.rise;p.ph=Math.random()*6.28;p.rx=rnd(-1,1);p.ry=rnd(-1,1);p.c=d.cols[(Math.random()*d.cols.length)|0];const c=col.set(p.c);if(d.wings){rec.mesh.setColorAt(k*2,c);rec.mesh.setColorAt(k*2+1,c);}else rec.mesh.setColorAt(k,c);rec.mesh.instanceColor.needsUpdate=true;}
 /* o: {x,y,z,heading,speed} of the ridden horse, the camera, and a calm flag for reduced motion */
 function tick(dt,time,o,camera,calm){
  if(!kind){if(on){for(const r of built.values())r.mesh.visible=false;on=false;}return;}
  const rec=build(kind),d=rec.d,sp=Math.abs(o.speed),moving=o.riding&&sp>(d.wings||d.blink?.6:2.2);
  if(moving&&dt>0){acc=Math.min(10,acc+dt*d.rate*(calm?.35:1)*(d.wings?1:Math.min(1.5,.45+sp/9)));while(acc>=1){acc--;emit(rec,o);}}
  let any=false;   // one that has faded is folded away once and then costs nothing until it is needed again
  const wind=.18+.12*Math.sin(time*.4);
  for(let i=0;i<rec.P.length;i++){const p=rec.P[i],live=p.t<p.life;if(!live&&p.gone)continue;p.gone=!live;if(live){any=true;p.t+=dt;const f=p.t/p.life,drag=Math.exp(-dt*1.6);p.vx=p.vx*drag+wind*dt*.7;p.vz=p.vz*drag+wind*dt*.35;p.vy+=(d.fall-p.vy)*Math.min(1,dt*1.5);
     if(d.wander){p.vx+=Math.sin(time*2.1+p.ph)*d.wander*dt*2.2;p.vz+=Math.cos(time*1.7+p.ph*1.7)*d.wander*dt*2.2;p.vy+=Math.sin(time*2.9+p.ph*2.3)*d.wander*dt*1.5;}
     if(d.follow&&o.riding){const dx=o.x-p.x,dz=o.z-p.z,q2=Math.hypot(dx,dz);if(q2>1.6){const k=d.follow*Math.min(4,q2)*dt*1.8;p.vx+=dx/q2*k*Math.max(1,sp*.6);p.vz+=dz/q2*k*Math.max(1,sp*.6);}}
     p.x+=(p.vx+(d.spin?Math.sin(time*2.4+p.ph)*.32:0))*dt;p.z+=(p.vz+(d.spin?Math.cos(time*2.0+p.ph)*.32:0))*dt;p.y+=p.vy*dt;const g=groundH(p.x,p.z)+.02;if(p.y<g){p.y=g;p.vx*=.8;p.vz*=.8;}
     let s=p.size*Math.min(1,f*9)*Math.min(1,(1-f)*4);if(d.blink)s*=.35+.65*Math.max(0,Math.sin(time*2.2+p.ph));if(d.twinkle)s*=.55+.45*Math.sin(time*9+p.ph*3);if(d.puff){const w=Math.hypot(p.x-camera.position.x,p.y-camera.position.y,p.z-camera.position.z);s*=(.45+.75*f)*Math.min(1,Math.max(0,(w-3)/3.5));}   p3.set(p.x,p.y,p.z);s3.setScalar(Math.max(.0001,s));
     if(d.wings){const flap=.25+1.05*Math.abs(Math.sin(time*(calm?5:11)+p.ph)),hd=Math.atan2(p.vx,p.vz);for(const w of[0,1]){e.set(-Math.PI/2+.35,hd,0,'YXZ');q.setFromEuler(e);const r=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),w?Math.PI+flap:-flap);q.multiply(r);m4.compose(p3,q,s3);rec.mesh.setMatrixAt(i*2+w,m4);}continue;}
     if(d.face)q.copy(camera.quaternion);else if(d.upright){e.set(.18*Math.sin(time+p.ph),p.ph+time*.25,.22*Math.sin(time*.8+p.ph));q.setFromEuler(e);}else{e.set(p.rx*d.spin*p.t+p.ph,p.ry*d.spin*p.t*.7,p.ph+p.t);q.setFromEuler(e);}m4.compose(p3,q,s3);
    }else m4.makeScale(0,0,0);
   if(d.wings){if(!live){rec.mesh.setMatrixAt(i*2,m4);rec.mesh.setMatrixAt(i*2+1,m4);}}else rec.mesh.setMatrixAt(i,m4);}
  for(const r of built.values())if(r!==rec)r.mesh.visible=false;rec.mesh.visible=any;on=any||on;if(any)rec.mesh.instanceMatrix.needsUpdate=true;
 }
 return{set(k){if(k&&!D[k])k=null;if(k!==kind&&built.has(kind))for(const p of built.get(kind).P)p.t=p.life=0;kind=k||null;acc=0;},kind:()=>kind,kinds:Object.keys(D),tick,live:()=>kind&&built.has(kind)?built.get(kind).P.filter(p=>p.t<p.life).length:0,mesh:()=>kind&&built.get(kind)?.mesh||null,build};
}
