/* What grows on the head of the crowned horses instead of a unicorn's horn: antlers with moss and small flowers, a horn of red
 * coral, a horn of amber with a fern in it, two slim moon horns with a star between them, and the short golden antlers of a kirin.
 * Everything is measured in shares of the height at the withers. +y is up, +z ahead, +x the horse's left. One merged mesh for each
 * material; `front` crowns stand on the forehead like a horn, the others come in a left and a right half beside the poll. */
export const CROWNS=Object.freeze(['antlers','coral','amber','moon','kirin']);
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),ease=t=>t*t*(3-2*t),TAU=Math.PI*2;
const noise=n=>{const s=Math.sin(n*127.1+31.7)*43758.5453;return s-Math.floor(s);};

/** collects triangles with a colour each, and hands them over as one geometry */
function bag(T){
 const P=[],N=[],C=[],S=[],I=[],a=new T.Vector3(),b=new T.Vector3(),c=new T.Color();
 let shift=0;const put=(p,n,color,hang=0)=>{P.push(p.x+shift,p.y,p.z);N.push(n.x,n.y,n.z);C.push(color.r,color.g,color.b);S.push(hang);return P.length/3-1;};
 return {put,I,set shift(v){shift=v;},
  /** a tapering branch through `points`; `skin(t,angle,color)` paints it and returns how much thicker it is there */
  branch(points,r0,r1,{sides=8,steps=18,skin=null,round=1,hang=0,power=1}={}){
   const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),up=new T.Vector3(),side=new T.Vector3(),n=new T.Vector3(),at=new T.Vector3(),dir=new T.Vector3(),rows=[];
   curve.getTangent(0,dir);side.set(1,0,0).addScaledVector(dir,-dir.x);if(side.lengthSq()<.05)side.set(0,0,1).addScaledVector(dir,-dir.z);side.normalize();
   for(let i=0;i<=steps;i++){const t=i/steps;curve.getPoint(t,at);curve.getTangent(t,dir);side.addScaledVector(dir,-side.dot(dir)).normalize();up.crossVectors(dir,side);
    const end=round?Math.sqrt(Math.max(0,1-Math.pow(clamp((t-(1-.5/steps*3))/(.5/steps*3)),2))):1,r=(r0+(r1-r0)*Math.pow(t,power))*Math.max(.04,end),row=[];
    for(let k=0;k<sides;k++){const th=k/sides*TAU,cs=Math.cos(th),sn=Math.sin(th);n.set(0,0,0).addScaledVector(side,cs).addScaledVector(up,sn);c.setRGB(1,1,1);const thick=skin?skin(t,th,c,at):1;a.copy(at).addScaledVector(n,r*(thick??1));row.push(put(a,n,c,hang*t*t));}rows.push(row);}
   for(let i=0;i<steps;i++)for(let k=0;k<sides;k++){const q=(k+1)%sides,A=rows[i][k],B=rows[i][q],D=rows[i+1][k],E=rows[i+1][q];I.push(A,B,D,B,E,D);}
   a.copy(at).addScaledVector(dir,r1*.35);const tip=put(a,dir,c,hang);for(let k=0;k<sides;k++)I.push(rows[steps][k],rows[steps][(k+1)%sides],tip);
   return {at:(t,o=new T.Vector3())=>curve.getPoint(t,o),dir:(t,o=new T.Vector3())=>curve.getTangent(t,o)};},
  /** a flat little leaf or petal from p along d, `wide` across, bent by `droop` */
  leaf(p,d,long,wide,colorA,colorB,{droop=0,face=null,hang=0,tipWide=.25}={}){
   const s=new T.Vector3().crossVectors(d,face||new T.Vector3(.31,.92,.24)).normalize(),n=new T.Vector3().crossVectors(s,d).normalize(),rows=[];
   for(let i=0;i<=3;i++){const t=i/3,w=wide*(i===0?.35:i===1?1:i===2?.86:tipWide);a.copy(p).addScaledVector(d,long*t);a.y-=droop*t*t*long;c.copy(colorA).lerp(colorB,t);rows.push([-1,1].map(q=>put(b.copy(a).addScaledVector(s,q*w*.5),n,c,hang*t)));}
   for(let i=0;i<3;i++){const [A,B]=rows[i],[D,E]=rows[i+1];I.push(A,B,D,B,E,D);}},
  ball(p,r,color,{n=8,flat=1,shade=.25}={}){const first=P.length/3,m=Math.max(4,Math.round(n*.6));for(let j=0;j<=m;j++)for(let k=0;k<=n;k++){const u=j/m*Math.PI,v=k/n*TAU;b.set(Math.sin(u)*Math.cos(v),Math.cos(u),Math.sin(u)*Math.sin(v));a.copy(b).multiplyScalar(r);a.y*=flat;a.add(p);c.copy(color).multiplyScalar(1-shade*(.5-.5*b.y));put(a,b,c);}
   for(let j=0;j<m;j++)for(let k=0;k<n;k++){const A=first+j*(n+1)+k,B=A+n+1;I.push(A,A+1,B,A+1,B+1,B);}},
  get size(){return I.length/3;},
  done(name,hangs=false){const g=new T.BufferGeometry();g.name=name;g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));if(hangs)g.setAttribute('crownHang',new T.Float32BufferAttribute(S,1));g.setIndex(I);if(!hangs)g.computeVertexNormals();g.computeBoundingSphere();return g;}};
}
/** things that hang move a little in the air */
function sways(material,clock){material.onBeforeCompile=sh=>{sh.uniforms.crownTime=clock;sh.vertexShader='attribute float crownHang;uniform float crownTime;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 transformed.x+=crownHang*(sin(crownTime*1.9+position.y*21.0+position.x*9.0)*.55+sin(crownTime*3.7+position.z*17.0)*.2);transformed.z+=crownHang*cos(crownTime*1.6+position.x*23.0)*.5;`);};material.customProgramCacheKey=()=>'horse-crown-sway-1';return material;}

const BUILD={
 /* ---- a stag's antlers, grown from old oak ---- */
 antlers(T,w,{seed=3,spread}={}){
  const wood=bag(T),green=bag(T),dark=new T.Color('#4a3826'),mid=new T.Color('#8a6f4d'),pale=new T.Color('#d9c6a0'),moss=new T.Color('#4f6b2b'),bright=new T.Color('#9db95a'),grey=new T.Color('#a9bda0'),white=new T.Color('#fbf8ee'),heart=new T.Color('#e9c34d'),v=(x,y,z)=>[x*w,y*w,z*w];
  const bark=(len,tip=.72)=>(t,th,c,p)=>{const groove=Math.sin(th*3+t*len*9+Math.sin(t*17)*.6),fine=Math.sin(th*7+t*len*31);c.copy(dark).lerp(mid,clamp(.52+.34*groove+.14*fine)).lerp(pale,ease(clamp((t-tip)/(1-tip)))*.9);const top=clamp(Math.sin(th)*-.2+.45+noise(Math.floor(p.y/w*60)+seed)*.5-t*1.3);c.lerp(moss,top*.55);return 1+.10*groove+.035*fine;};
  for(const sgn of [1,-1]){
   wood.shift=green.shift=sgn*spread*w;const k=(x,y,z)=>v(x*sgn,y,z),own=(a,b)=>1+(noise(seed*7+a*3.1+(sgn>0?0:b??5))-.5)*.16;
   const beam=wood.branch([k(0,-.012,0),k(.030,.060,-.030),k(.078*own(1),.148,-.058),k(.122*own(2),.236,-.046),k(.138*own(3),.318,-.006),k(.122*own(4),.386*own(5),.046)],.0158*w,.0056*w,{sides:10,steps:34,skin:bark(4)});
   const spots=[];const tine=(from,to,r,bend=.5)=>{const p=beam.at(from),d=beam.dir(from),e=[p.x+to[0]*sgn*w,p.y+to[1]*w,p.z+to[2]*w],m=[p.x+(to[0]*sgn*.5+d.x*.02)*w,p.y+to[1]*w*bend*.72,p.z+to[2]*w*(.5+.18*(1-bend))];const b=wood.branch([[p.x-d.x*.004*w,p.y-d.y*.004*w,p.z],m,e],r*w,.0022*w,{sides:8,steps:14,skin:bark(2,.55)});spots.push([b,.45],[b,.18]);return b;};
   tine(.09,[.022,.082*own(6),.118],.0092,.35);tine(.25,[.050,.072*own(7),.088],.0078,.45);tine(.50,[.074,.088*own(8),.052],.0078,.55);tine(.74,[.046,.106*own(9),-.030],.0070,.6);tine(.86,[-.030,.088,.030],.0058,.6);
   /* a burr where it leaves the skin */
   const foot=beam.at(.03);for(let i=0;i<11;i++){const a=i/11*TAU;wood.ball(new T.Vector3(foot.x+Math.cos(a)*.0165*w,foot.y+(i%2)*.003*w,foot.z+Math.sin(a)*.0165*w),.0052*w,mid,{n:5});}
   /* moss lies on top of the wood in cushions, and hangs from it in threads */
   const p=new T.Vector3(),d=new T.Vector3();
   for(let i=0;i<92;i++){const t=.04+.80*noise(i*1.7+seed+sgn*9),q=noise(i*3.3+sgn*4);beam.at(t,p);const r=(.0158+(.0056-.0158)*t)*w,a=(noise(i*5.1+sgn)-.5)*2.4;p.x+=Math.sin(a)*r*.8;p.y+=Math.cos(a)*r*.75;
    for(let b=0;b<5;b++){const h=noise(i*11+b*2.3),g=noise(i*7+b*5.9)*TAU;d.set(Math.cos(g)*.8,.75+h*.5,Math.sin(g)*.8).normalize();green.leaf(p,d,(.0110+.0120*q)*w,.0058*w,moss,bright.clone().lerp(moss,h*.6),{droop:.5});}}
   for(let i=0;i<15;i++){const onTine=i%3===0&&spots[i%spots.length],t=.16+.66*noise(i*2.9+sgn*3+seed);if(onTine)onTine[0].at(onTine[1],p);else beam.at(t,p);const long=(.045+.075*noise(i*4.7+sgn))*w;
    for(let b=0;b<3;b++){d.set((noise(i+b*3)-.5)*.24,-1,(noise(i*2+b)-.5)*.24).normalize();green.leaf(new T.Vector3(p.x+(b-1)*.004*w,p.y-.004*w,p.z+(noise(i*3+b)-.5)*.008*w),d,long*(1-.22*b),.0052*w,moss.clone().lerp(grey,.25),grey.clone().lerp(bright,.35),{hang:long*.34,tipWide:.12,face:new T.Vector3(noise(i+b)-.5,.1,1)});}}
   /* small white flowers, as if the spring had landed on them */
   for(let i=0;i<9;i++){const [b,t]=i<4?[beam,.24+.16*i]:spots[(i*2+1)%spots.length];b.at(clamp(t+.06*noise(i+sgn),.05,.95),p);p.y+=.009*w;const turn=noise(i*9+sgn)*TAU,size=(.0105+.0045*noise(i*6+sgn))*w,n=new T.Vector3((noise(i*3)-.5)*.9,1,.55).normalize(),e1=new T.Vector3(1,0,0).addScaledVector(n,-n.x).normalize(),e2=new T.Vector3().crossVectors(n,e1);
    for(let b2=0;b2<5;b2++){const a=turn+b2/5*TAU;d.set(0,0,0).addScaledVector(e1,Math.cos(a)).addScaledVector(e2,Math.sin(a)).addScaledVector(n,.22).normalize();green.leaf(p,d,size,size*.72,white.clone().multiplyScalar(.93),white,{droop:.1,face:n,tipWide:.55});}green.ball(new T.Vector3().copy(p).addScaledVector(n,size*.16),size*.19,heart,{n:6});}
  }
  const clock={value:0};
  return {front:false,clock,parts:[[wood.done('Crown | antler wood'),new T.MeshStandardMaterial({name:'Crown | antler wood',vertexColors:true,roughness:.82,metalness:0,envMapIntensity:.7})],
   [green.done('Crown | moss and flowers',true),sways(new T.MeshStandardMaterial({name:'Crown | moss and flowers',vertexColors:true,roughness:.95,side:T.DoubleSide,envMapIntensity:.5}),clock)]]};},
 /* ---- a branch of red coral, white where it still grows ---- */
 coral(T,w){
  const b=bag(T),red=new T.Color('#c23a34'),rose=new T.Color('#ee7c68'),tip=new T.Color('#ffe9dc'),pearl=new T.Color('#f6efe6');
  const grain=(grow)=>(t,th,c,p)=>{const q=noise(Math.floor(th*2.4)+Math.floor(t*26)*7.3);c.copy(red).lerp(rose,clamp(.18+.5*q*.6+.35*t)).lerp(tip,ease(clamp((t-(1-grow))/grow)));return 1+.16*(q-.5)+.05*Math.sin(t*40+th*2);};
  const shoot=(from,dir,len,r,level,seed)=>{const side=noise(seed*3.1)-.5,lift=noise(seed*5.7)-.5,mid=from.clone().addScaledVector(dir,len*.52).add(new T.Vector3(side*len*.16,lift*len*.05,lift*len*.16)),end=from.clone().addScaledVector(dir,len).add(new T.Vector3(side*len*.02,0,-lift*len*.08));
   const s=b.branch([from.toArray(),mid.toArray(),end.toArray()],r,r*(level?.62:.46),{sides:[8,7,6,5][level],steps:[22,11,7,5][level],skin:grain(level?.34:.16)});if(level>2)return;
   const n=level===0?7:level===1?3:2;for(let i=0;i<n;i++){const t=level===0?.20+.70*i/(n-1):.42+.46*i/(n-1||1),q=seed*2.7+i*1.9,a=(i%2?1:-1)*(level===0?.66-.26*t:.50)*(.8+.4*noise(q)),d=s.dir(t).lerp(dir,.35);d.applyAxisAngle(new T.Vector3(0,0,1),a).applyAxisAngle(new T.Vector3(1,0,0),(noise(q+2)-.5)*.62);d.y+=.22;d.normalize();shoot(s.at(t),d,len*(level===0?.47*(1-.62*t)+.05:.42)*(.84+.32*noise(q+4)),r*(level===0?.56:.66),level+1,q+level*13);}};
  shoot(new T.Vector3(0,-.014*w,0),new T.Vector3(0,1,0),.262*w,.0146*w,0,2.3);
  for(let i=0;i<9;i++){const a=i/9*TAU,r=(i%3===1?.0078:.0056)*w;b.ball(new T.Vector3(Math.cos(a)*.0205*w,.004*w+(i%2)*.0025*w,Math.sin(a)*.0205*w),r,pearl,{n:8,shade:.10});}
  return {front:true,parts:[[b.done('Crown | coral'),new T.MeshPhysicalMaterial({name:'Crown | coral',vertexColors:true,roughness:.42,metalness:0,clearcoat:.5,clearcoatRoughness:.25,envMapIntensity:.9})]]};},
 /* ---- amber: a horn one can look into ---- */
 amber(T,w){
  const shell=bag(T),inside=bag(T),honey=new T.Color('#c9620a'),light=new T.Color('#f7a52a'),deep=new T.Color('#6e2c06'),fern=new T.Color('#1f240c'),old=new T.Color('#3a2a0c'),L=.236*w,R=.0205*w;
  const line=[[0,-.012*w,0],[0,L*.34,-.003*w],[0,L*.70,-.012*w],[0,L,-.026*w]];
  shell.branch(line,R,R*.10,{sides:20,steps:44,power:1.25,skin:(t,th,c)=>{const wave=Math.sin(th*2-t*13),soft=Math.sin(th*5+t*21)*.3;c.copy(honey).lerp(light,clamp(.30+.34*wave+.2*soft+.45*t)).lerp(deep,.55*Math.pow(1-t,5));return 1+.075*wave*(1-.5*t)+.025*soft+.5*Math.exp(-t*26);}});
  const stem=inside.branch([[0,.004*w,.004*w],[.002*w,L*.28,.002*w],[-.0015*w,L*.56,-.007*w],[.001*w,L*.74,-.013*w]],.0011*w,.0005*w,{sides:5,steps:16,skin:(t,th,c)=>{c.copy(fern);return 1;}}),p=new T.Vector3(),d=new T.Vector3();
  for(let i=0;i<30;i++){const t=.10+.86*i/30,s=i%2?1:-1;stem.at(t,p);d.set(s,.62,0).normalize();const width=Math.max(.15,1-Math.abs(t-.34)*1.15);inside.leaf(p,d,.0155*w*width*(1-.35*t),.0044*w,fern,old,{droop:.15,face:new T.Vector3(0,0,1)});}
  for(let i=0;i<13;i++){const t=.08+.80*noise(i*3.7),a=noise(i*5.3)*TAU,r=R*.52*(1-t)*noise(i*2.1);inside.ball(new T.Vector3(Math.cos(a)*r,L*t,Math.sin(a)*r-.012*w*t*t),(.0008+.0013*noise(i*9.1))*w,light,{n:6});}
  const glass=new T.MeshPhysicalMaterial({name:'Crown | amber',vertexColors:true,transparent:true,opacity:.80,roughness:.07,metalness:0,clearcoat:1,clearcoatRoughness:.04,emissive:'#c85a04',emissiveIntensity:.22,envMapIntensity:1.5});
  return {front:true,glow:[glass,.20,.42],parts:[[inside.done('Crown | fern in amber'),new T.MeshStandardMaterial({name:'Crown | fern in amber',vertexColors:true,roughness:.8,side:T.DoubleSide,emissive:'#5a3408',emissiveIntensity:.35})],[shell.done('Crown | amber'),glass,2]]};},
 /* ---- two slim horns that make a young moon, and the star that waits between them ---- */
 moon(T,w,{spread}){
  const b=bag(T),s=bag(T),pearl=new T.Color('#eef1fa'),blue=new T.Color('#8fa4d8'),shade=new T.Color('#4b5688');
  for(const sgn of [1,-1]){b.shift=sgn*spread*w;const k=(x,y,z)=>[x*sgn*w,y*w,z*w];
   b.branch([k(0,-.012,0),k(.034,.030,-.006),k(.078,.088,-.006),k(.099,.160,.004),k(.090,.232,.020),k(.052,.292,.038)],.0142*w,.0012*w,{sides:14,steps:46,power:1.15,skin:(t,th,c)=>{const ring=Math.pow(.5+.5*Math.sin(t*92),3)*(1-t);c.copy(blue).lerp(pearl,clamp(.28+1.1*t+.16*Math.sin(th))).lerp(shade,.55*Math.pow(1-t,7));return 1+.05*ring;}});}
  /* four long points and four short ones */
  const hub=s.put(new T.Vector3(0,0,.0042*w),new T.Vector3(0,0,1),new T.Color('#ffffff')),back=s.put(new T.Vector3(0,0,-.0042*w),new T.Vector3(0,0,-1),new T.Color('#ffffff')),rim=[];
  for(let i=0;i<16;i++){const a=i/16*TAU+Math.PI/2,r=i%4===0?.030:i%2===0?.0135:.0052;rim.push(s.put(new T.Vector3(Math.cos(a)*r*w,Math.sin(a)*r*w*(i%8===0?1.25:1),0),new T.Vector3(Math.cos(a),Math.sin(a),.3).normalize(),new T.Color(i%2?'#dfe8ff':'#ffffff')));}
  for(let i=0;i<16;i++){const q=(i+1)%16;s.I.push(hub,rim[i],rim[q],back,rim[q],rim[i]);}
  const horn=new T.MeshPhysicalMaterial({name:'Crown | moon horns',vertexColors:true,roughness:.24,metalness:.06,clearcoat:.9,clearcoatRoughness:.12,iridescence:.35,iridescenceIOR:1.4,emissive:'#9db4ff',emissiveIntensity:.10,envMapIntensity:1.1}),star=new T.MeshStandardMaterial({name:'Crown | the small star',vertexColors:true,emissive:'#cfe0ff',emissiveIntensity:2.2,roughness:.3});
  return {front:false,glow:[horn,.10,.55],star:[0,.262*w,.030*w],parts:[[b.done('Crown | moon horns'),horn],[s.done('Crown | the small star'),star]]};},
 /* ---- kirin: short golden antlers that sweep back like clouds ---- */
 kirin(T,w,{spread}){
  const b=bag(T),gold=new T.Color('#d9ab4a'),warm=new T.Color('#8a5a1e'),light=new T.Color('#ffe9b0'),jade=new T.Color('#3f9e7e'),skin=(t,th,c)=>{const g=Math.sin(th*3+t*20);c.copy(warm).lerp(gold,clamp(.55+.45*g)).lerp(light,ease(t)*.7);return 1+.07*g;};
  for(const sgn of [1,-1]){b.shift=sgn*spread*w;const k=(x,y,z)=>[x*sgn*w,y*w,z*w],beam=b.branch([k(0,-.012,0),k(.018,.052,-.030),k(.040,.096,-.088),k(.062,.140,-.146),k(.070,.196,-.178),k(.060,.236,-.172)],.0138*w,.0036*w,{sides:10,steps:32,skin});
   const fork=(t,to,r)=>{const p=beam.at(t),e=[p.x+to[0]*sgn*w,p.y+to[1]*w,p.z+to[2]*w];b.branch([p.toArray(),[p.x+to[0]*sgn*w*.35,p.y+to[1]*w*.62,p.z+to[2]*w*.35],e],r*w,.0026*w,{sides:8,steps:12,skin});};
   fork(.26,[.016,.070,.040],.0080);fork(.55,[.030,.058,.014],.0072);fork(.74,[.026,.034,-.048],.0056);
   b.ball(new T.Vector3(sgn*.001*w,.006*w,0),.0162*w,gold,{n:12,flat:.42});}
  return {front:false,jewel:[.0105*w,jade],parts:[[b.done('Crown | kirin gold'),new T.MeshPhysicalMaterial({name:'Crown | kirin gold',vertexColors:true,roughness:.30,metalness:.62,clearcoat:.4,clearcoatRoughness:.2,envMapIntensity:1.25})]]};}};

/** → {group, geometry[], materials[], front, tick(dt,night)}; `half` of the two-sided ones is already on its side: `spread` metres
 *  from the middle line is where the left one stands. */
export function createCrown(THREE,kind,{withers=1.6,spread=.030}={}){
 const made=BUILD[kind]?.(THREE,withers,{spread});if(!made)return null;
 const group=new THREE.Group(),geometry=[],materials=[];group.name='NativeCrown';let star=null,time=0;
 for(const [g,m,order] of made.parts){
  const mesh=new THREE.Mesh(g,m);mesh.name=g.name;mesh.castShadow=!m.transparent&&g.name!=='Crown | the small star';mesh.receiveShadow=true;if(order)mesh.renderOrder=order;if(g.name==='Crown | the small star'){mesh.position.set(...made.star);star=mesh;}group.add(mesh);geometry.push(g);materials.push(m);}
 if(made.jewel){const [r,c]=made.jewel,g=new THREE.SphereGeometry(r,18,12);g.scale(1,1.25,.62);const m=new THREE.MeshPhysicalMaterial({name:'Crown | jade',color:c,roughness:.16,clearcoat:1,clearcoatRoughness:.06,emissive:c,emissiveIntensity:.18,envMapIntensity:1.3}),mesh=new THREE.Mesh(g,m);mesh.name='Crown | jade';mesh.userData.jewel=true;geometry.push(g);materials.push(m);group.add(mesh);}
 return {group,geometry,materials,front:made.front,kind,
  tick(dt,night=0){time+=dt;if(made.clock)made.clock.value=time;if(made.glow){const [m,day,dark]=made.glow;m.emissiveIntensity=day+(dark-day)*night+.03*Math.sin(time*1.3);}if(star){star.rotation.y=Math.sin(time*.7)*.5;star.position.y=made.star[1]+Math.sin(time*1.1)*.006*withers;star.material.emissiveIntensity=1.4+1.5*night+.35*Math.sin(time*2.3);}}};
}
