/* Wildflowers of the home meadows. Six kinds, each a small clump with real petals, stems and leaves:
   oxeye daisy, field poppy, cornflower, meadow buttercup, red clover, harebell. They grow in drifts:
   one slow noise says where flowers stand at all, a second one which kind has won the patch.
   Close to the camera a clump is the full plant, further off a light one of the same shape.
   Everything here is made in code; no pictures and no downloads. */
const TAU=Math.PI*2,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t);},mix=(a,b,t)=>a+(b-a)*t;
/** The same number for the same whole numbers, for ever. */
export const pick=(a,b,c=0)=>{let h=Math.imul(a|0,374761393)^Math.imul(b|0,668265263)^Math.imul(c|0,2147483647-c*7919);h=Math.imul(h^(h>>>13),1274126177);h=Math.imul(h^(h>>>16),1911520717);return ((h^(h>>>15))>>>0)/4294967296;};
const wave=(x,z,seed)=>{const i=Math.floor(x),j=Math.floor(z),u=x-i,v=z-j,a=u*u*(3-2*u),b=v*v*(3-2*v);return mix(mix(pick(i,j,seed),pick(i+1,j,seed),a),mix(pick(i,j+1,seed),pick(i+1,j+1,seed),a),b);};
export const KINDS=Object.freeze(['daisy','poppy','cornflower','buttercup','clover','harebell']);
/** What grows at a place: `cover` 0..1, and which kind. Drifts are 10 to 30 m wide with open pasture between them. */
export function driftAt(x,z){
 const n=wave(x/27+3.1,z/27-7.7,11)*.62+wave(x/11.5-5.2,z/11.5+2.4,12)*.38,cover=smooth(.51,.63,n);
 // The patches of the kinds are wider than the drifts and have ragged borders.
 const k=wave(x/46+9.3,z/46+1.8,13)*.78+wave(x/7.5,z/7.5,14)*.22;
 return {cover,kind:Math.min(KINDS.length-1,Math.floor(clamp((k-.22)/.56,0,.999)*KINDS.length))};
}
/** One clump. `rich`: the plant you look at from a stride away; otherwise the same flowers in few faces. */
export function createWildflowerGeometry(T,kind,rich=true){
 const type=typeof kind==='number'?kind:KINDS.indexOf(kind);if(!(type>=0&&type<KINDS.length))throw Error('Unknown wildflower');
 const P=[],N=[],C=[],M=[],I=[],V=T.Vector3,r=(a,b=0)=>pick(a+type*97,b,71),Y=new V(0,1,0);
 const push=(p,n,c,petal=0)=>{const l=Math.hypot(n.x,n.y,n.z)||1;P.push(p.x,p.y,p.z);N.push(n.x/l,n.y/l,n.z/l);C.push(...c);M.push(petal);return P.length/3-1;};
 const shade=(c,k)=>c.map(v=>v*k),blend=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
 const GREEN=[[.105,.215,.050],[.120,.205,.070],[.150,.230,.120],[.110,.240,.045],[.095,.205,.055],[.125,.230,.070]][type],DARK=shade(GREEN,.42);
 // A round stem of three sides that bends towards its head; returns the frame at its top.
 function stem(x,z,h,lean,dir,radius,rings){
  const at=t=>new V(x+Math.cos(dir)*lean*t*t,h*t,z+Math.sin(dir)*lean*t*t),rows=[];
  for(let i=0;i<=rings;i++){const t=i/rings,c=at(t),w=radius*(1-.35*t),col=blend(DARK,GREEN,Math.min(1,t*1.5));
   rows.push([0,1,2].slice(0,rich?3:2).map(k=>{const a=k*TAU/(rich?3:2)+dir+.5,d=new V(Math.cos(a),0,Math.sin(a));return push(c.clone().addScaledVector(d,w),rich?d.setY(.35):new V(0,1,0),col);}));}
  for(let i=0;i<rings;i++){const a=rows[i],b=rows[i+1],n=a.length;for(let k=0;k<(rich?n:1);k++){const l=(k+1)%n;I.push(a[k],b[k],a[l],a[l],b[k],b[l]);}}
  const top=at(1),up=new V(Math.cos(dir)*lean*2,h,Math.sin(dir)*lean*2).normalize();return {top,up};
 }
 // A leaf with a fold along the middle, bending over at its end.
 function leaf(o,dir,len,wid,rise,droop,tone=1,cuts=2){
  const d=new V(Math.cos(dir),0,Math.sin(dir)),s=new V(-d.z,0,d.x),mid=[],l=[],q=[],rows=rich?cuts+1:1;
  const p=t=>o.clone().addScaledVector(d,len*t).add(new V(0,len*(rise*t-droop*t*t),0));
  for(let i=0;i<=rows;i++){const t=i/(rows+1),w=wid*Math.sin(Math.PI*clamp(.10+t*.86))*(i===0?.5:1),c=p(t),col=shade(blend(DARK,GREEN,.35+.65*t),tone);
   mid.push(push(c,new V(d.x*-.2,1,d.z*-.2),shade(col,1.18)));l.push(push(c.clone().addScaledVector(s,w).add(new V(0,w*.45,0)),new V(-s.x*.5,1,-s.z*.5),col));q.push(push(c.clone().addScaledVector(s,-w).add(new V(0,w*.45,0)),new V(s.x*.5,1,s.z*.5),shade(col,.90)));}
  const tip=push(p(1),new V(d.x*.3,1,d.z*.3),shade(GREEN,tone*1.1));
  for(let i=0;i<rows;i++){I.push(mid[i],l[i],mid[i+1],l[i],l[i+1],mid[i+1],mid[i],mid[i+1],q[i],q[i],mid[i+1],q[i+1]);}
  I.push(mid[rows],l[rows],tip,mid[rows],tip,q[rows]);
 }
 // A place on the head of a flower: `a` round it, `d` out from the middle, `h` along the way it looks.
 const frame=(top,face)=>{const turn=new T.Quaternion().setFromUnitVectors(Y,face);return {at:(a,d,h)=>new V(Math.cos(a)*d,h,Math.sin(a)*d).applyQuaternion(turn).add(top),to:(a,d,h)=>new V(Math.cos(a)*d,h,Math.sin(a)*d).applyQuaternion(turn),face};};
 function petal(f,a,{from,len,wid,cup,curl=0,base,tip,point=.35,fold=.12,petalness=1}){
  if(!rich){const D=Math.hypot(from+len*.6,wid),da=Math.atan2(wid,from+len*.6),e=from+len,o=push(f.at(a,from,0),f.to(a,-cup*.5,1),shade(base,.95),petalness),l=push(f.at(a-da,D,cup*len*.6+curl*len*.36),f.to(a-.5,-cup*.5,1),blend(base,tip,.7),petalness),q=push(f.at(a+da,D,cup*len*.6+curl*len*.36),f.to(a+.5,-cup*.5,1),blend(base,tip,.6),petalness),u=push(f.at(a,e,(cup+curl)*len),f.to(a,-cup*.5,1),tip,petalness);I.push(o,u,l,o,q,u);return;}
  // Root, two shoulders, the middle of the end and its two corners: the surface is bent across as well as along.
  const rows=rich?[.0,.42,.80]:[.0,.62],L=[],R=[],mid=[];
  for(const t of rows){const d=from+len*t,h=cup*len*t+curl*len*t*t,w=wid*(t===0?.34:t<.5?.86:1),c=blend(base,tip,t),n=f.to(a,-cup*.55,1);
   mid.push(push(f.at(a,d,h-(t?fold*wid:0)),n,shade(c,.93),petalness));const da=Math.atan2(w,Math.max(d,.0008));const D=Math.hypot(d,w);L.push(push(f.at(a-da,D,h+(t?fold*wid*.6:0)),f.to(a-.9,-cup*.55+.25,1),c,petalness));R.push(push(f.at(a+da,D,h+(t?fold*wid*.6:0)),f.to(a+.9,-cup*.55+.25,1),shade(c,.96),petalness));}
  const e=from+len,he=cup*len+curl*len,w=wid*point,tipL=push(f.at(a-Math.atan2(w,e),Math.hypot(e,w),he),f.to(a-.6,-cup*.4,1),tip,petalness),tipR=push(f.at(a+Math.atan2(w,e),Math.hypot(e,w),he+(curl?0:.0006)),f.to(a+.6,-cup*.4,1),shade(tip,.97),petalness);
  for(let i=0;i<rows.length-1;i++)I.push(mid[i],mid[i+1],L[i],L[i],mid[i+1],L[i+1],mid[i],R[i],mid[i+1],R[i],R[i+1],mid[i+1]);
  const k=rows.length-1;I.push(mid[k],tipL,L[k],mid[k],tipR,tipL,mid[k],R[k],tipR);
 }
 // A low dome of rings, for the eye of a flower, a seed head or a clover ball.
 function dome(f,radius,low,high,cols,sides,rings,petalness=0,rough=0){
  const rows=[];for(let i=0;i<rings;i++){const t=i/rings,ang=t*Math.PI*.5,rr=radius*Math.cos(ang),h=low+(high-low)*Math.sin(ang);
   rows.push(Array.from({length:sides},(_,k)=>{const a=(k+(i%2)*.5)*TAU/sides,g=1+rough*(r(k,i*7+3)-.5);return push(f.at(a,rr*g,h),f.to(a,Math.cos(ang),Math.sin(ang)+.25),shade(blend(cols[0],cols[1],t),.86+.28*r(k,i)),petalness);}));}
  const top=push(f.at(0,0,high),f.face,cols[1],petalness);
  for(let i=0;i<rings-1;i++)for(let k=0;k<sides;k++){const l=(k+1)%sides,o=i%2;const a=rows[i][k],b=rows[i][l],c=rows[i+1][o?l:k],d=rows[i+1][o?(l+1)%sides:l];if(o){I.push(a,c,b,b,c,d);}else{I.push(a,c,b,b,c,d);}}
  const last=rows[rings-1];for(let k=0;k<sides;k++)I.push(last[k],top,last[(k+1)%sides]);
 }
 const tilt=(up,dir,amount)=>new V(up.x*.5+Math.cos(dir)*amount,1,up.z*.5+Math.sin(dir)*amount).normalize();
 const count=[7,5,6,7,6,6][type];
 for(let k=0;k<count;k++){
  const a=k*2.39996+r(k,1)*.7,spread=[.17,.19,.15,.17,.15,.13][type]*Math.sqrt((k+.35)/count),x=Math.cos(a)*spread,z=Math.sin(a)*spread;
  const tall=[.40,.46,.50,.42,.25,.33][type]*(.72+.42*r(k,2)),dir=a+(r(k,3)-.5)*1.2,lean=tall*(.10+.16*r(k,4));
  if(type===0){                                                    // oxeye daisy
   const s=stem(x,z,tall,lean,dir,.0030,rich?3:1),f=frame(s.top,tilt(s.up,dir+.6,.22+.30*r(k,5))),n=rich?15:7,size=.030+.007*r(k,6),off=r(k,7)*TAU;
   for(let p=0;p<n;p++)petal(f,off+p*TAU/n,{from:.0075,len:size*(.90+.16*r(k*20+p,8)),wid:rich?.0050:.0105,cup:.10-.30*r(k,9)+.10*(r(k*20+p,10)-.5),base:[.70,.73,.66],tip:[.86,.86,.83],point:.45,fold:.18});
   dome(f,.0095,.0004,.0062,[[.62,.33,.015],[.84,.55,.045]],rich?9:5,rich?3:1,0,.10);
  }else if(type===1){                                              // field poppy
   const s=stem(x,z,tall,lean,dir,.0028,rich?3:1),open=r(k,5)>.18,f=frame(s.top,tilt(s.up,dir,.10+.35*r(k,6))),off=r(k,7)*TAU;
   if(open||!rich){for(let p=0;p<4;p++){const out=p%2;petal(f,off+p*TAU/4,{from:.0022,len:(out?.036:.032)*(.94+.14*r(k*9+p,8)),wid:out?.030:.026,cup:(out?.62:.86)+.16*(r(k*9+p,9)-.5),curl:out?-.22:-.12,base:[.055,.006,.006],tip:[.74,.040,.022],point:.72,fold:-.10});}
    dome(f,.0056,.002,.013,[[.10,.14,.05],[.20,.24,.10]],rich?7:4,rich?2:1);
    if(rich)for(let p=0;p<9;p++){const q=p*TAU/9+off,o=push(f.at(q,.004,.004),f.face,[.02,.012,.02]),b=push(f.at(q-.10,.0125,.0125),f.face,[.03,.015,.03]),c=push(f.at(q+.10,.0125,.0125),f.face,[.03,.015,.03]);I.push(o,c,b);}
   }else{                                                          // a bud that hangs its head
    const d=new V(Math.cos(dir)*.7,-.75,Math.sin(dir)*.7).normalize(),g=frame(s.top.clone().addScaledVector(d,-.002),d);dome(g,.0082,.0,.021,[[.12,.20,.06],[.34,.10,.05]],6,3);
   }
  }else if(type===2){                                              // cornflower
   const s=stem(x,z,tall,lean,dir,.0026,rich?3:1),f=frame(s.top,tilt(s.up,dir+.4,.18+.28*r(k,5))),n=rich?9:6,off=r(k,7)*TAU;
   const cupf=frame(s.top.clone().addScaledVector(f.face,-.013),f.face);dome(cupf,.0072,0,.015,[[.10,.15,.055],[.13,.13,.075]],rich?6:4,rich?2:1);
   for(let p=0;p<n;p++){const q=off+p*TAU/n+.2*(r(k*20+p,8)-.5),len=.026*(.88+.24*r(k*20+p,9));
    // Every ray is a small trumpet that ends in teeth.
    if(rich)for(let t=-1;t<=1;t++)petal(f,q+t*.20,{from:.004,len:len*(t?.92:1.04),wid:.0046,cup:.34-.10*Math.abs(t),curl:-.10,base:[.085,.050,.34],tip:[.075,.135,.70],point:.18,fold:.10});
    else petal(f,q,{from:.004,len,wid:.0125,cup:.30,base:[.085,.060,.38],tip:[.075,.135,.70],point:.8,fold:.05});}
   if(rich)for(let p=0;p<9;p++){const q=p*2.4,d=.0015+.0007*p,o=f.at(q,d,.001),e=f.at(q,d*1.7,.013+.003*r(p,11));const w=f.to(q+1.57,.0010,0),b=push(o.clone().add(w),f.face,[.16,.06,.36]),c=push(o.clone().sub(w),f.face,[.16,.06,.36]),t=push(e,f.face,[.42,.16,.56]);I.push(b,c,t);}
   if(rich&&r(k,13)>.4)leaf(s.top.clone().multiplyScalar(.55).setX(mix(x,s.top.x,.3)).setZ(mix(z,s.top.z,.3)),dir+2.2,.085,.0042,.9,.35,1,1);
  }else if(type===3){                                              // meadow buttercup
   const s=stem(x,z,tall,lean,dir,.0021,rich?3:1),f=frame(s.top,tilt(s.up,dir,.12+.30*r(k,5))),off=r(k,7)*TAU;
   for(let p=0;p<5;p++)petal(f,off+p*TAU/5,{from:.0018,len:.0165*(.94+.12*r(k*9+p,8)),wid:.0098,cup:.62,curl:-.10,base:[.60,.40,.010],tip:[.86,.66,.020],point:.78,fold:-.10});
   dome(f,.0042,.001,.0062,[[.66,.50,.03],[.40,.44,.05]],rich?7:4,rich?2:1,0,.2);
   // A second, smaller one on a side branch.
   if(rich&&r(k,12)>.35){const b0=new V(mix(x,s.top.x,.40),tall*.62,mix(z,s.top.z,.40)),e=b0.clone().add(new V(Math.cos(dir+1.9)*.045,tall*.30,Math.sin(dir+1.9)*.045)),w=.0012,q=[push(b0.clone().add(new V(w,0,0)),new V(1,.4,0),GREEN),push(b0.clone().add(new V(-w,0,w)),new V(-1,.4,0),GREEN),push(e,new V(0,1,0),GREEN)];I.push(q[0],q[1],q[2]);
    const g=frame(e,tilt(new V(0,1,0),dir+1.9,.4));for(let p=0;p<5;p++)petal(g,p*TAU/5,{from:.0014,len:.0125,wid:.0074,cup:.85,curl:-.10,base:[.60,.40,.010],tip:[.86,.66,.020],point:.78,fold:-.10});}
  }else if(type===4){                                              // red clover
   const s=stem(x,z,tall,lean,dir,.0026,rich?2:1),f=frame(s.top,tilt(s.up,dir,.15)),n=rich?34:0;
   dome(f,rich?.0112:.0145,-.005,rich?.0165:.021,[[.40,.12,.24],[.56,.20,.38]],rich?7:6,rich?3:2,1,.16);
   // The head is a crowd of little florets, pale at the foot, that look out and up.
   for(let p=0;p<n;p++){const t=(p+.5)/n,ang=Math.asin(clamp(t*1.02-.04,-.1,1)),q=p*2.39996,o=f.at(q,.0102*Math.cos(ang),-.001+.0160*Math.sin(ang)),d=f.to(q,Math.cos(ang),Math.sin(ang)+.45).normalize(),w=f.to(q+1.57,.0022,0),len=.0062+.0016*r(p,15);
    const c0=[.62,.42,.48],c1=[.56,.13,.32],b=push(o.clone().add(w),d,c0,1),c=push(o.clone().sub(w),d,c0,1),u=push(o.clone().addScaledVector(d,len).addScaledVector(w,.55),d,c1,1),v=push(o.clone().addScaledVector(d,len*.92).addScaledVector(w,-.55),d,shade(c1,.86),1);I.push(b,c,u,c,v,u);}
   // Three leaflets together, each with a pale mark.
   for(let g=0;g<(rich?2:1);g++){const y=tall*(g?.86:.34+.2*r(k,16)),q=dir+2+g*2.6,o=new V(mix(x,s.top.x,g?.72:.15),y,mix(z,s.top.z,g?.72:.15)).add(new V(Math.cos(q)*.018,.006,Math.sin(q)*.018));for(let p=-1;p<=1;p++)leaf(o,q+p*1.25,.030,.0095,.35,.25,1.1,1);}
  }else{                                                           // harebell
   const s=stem(x,z,tall,lean*1.6,dir,.0016,rich?3:1),bells=rich?2:1;
   for(let b=0;b<bells;b++){const q=dir+(b?2.4:0),o=b?new V(mix(x,s.top.x,.55),tall*.80,mix(z,s.top.z,.55)).add(new V(Math.cos(q)*.022,.004,Math.sin(q)*.022)):s.top,d=new V(Math.cos(q)*.55,-.80,Math.sin(q)*.55).normalize(),f=frame(o,d),n=5,ring=[[.0022,0],[.0085,.007],[.0098,.017]],rows=[],sides=rich?10:5;
    for(const [rr,h] of ring)rows.push(Array.from({length:sides},(_,i)=>push(f.at(i*TAU/sides,rr,h),f.to(i*TAU/sides,1,-.2),blend([.20,.19,.56],[.33,.34,.80],h/.017),1)));
    for(let i=0;i<2;i++)for(let j=0;j<sides;j++){const l=(j+1)%sides;I.push(rows[i][j],rows[i][l],rows[i+1][j],rows[i][l],rows[i+1][l],rows[i+1][j]);}
    // The mouth of the bell opens in five points that turn outwards.
    for(let i=0;i<n;i++){const j=rich?i*2:i,l=(j+1)%sides,m=(j+(rich?2:1))%sides,t=push(f.at((j+(rich?1:.5))*TAU/sides,.0150,.0245),f.to((j+1)*TAU/sides,1,-.5),[.40,.42,.88],1);if(rich)I.push(rows[2][j],rows[2][l],t,rows[2][l],rows[2][m],t);else I.push(rows[2][j],rows[2][m],t);}}
  }
 }
 // Leaves at the foot, each kind its own.
 const [n,len,wid,rise,droop]=[[7,.115,.0125,.95,.70],[8,.140,.0100,.80,.45],[7,.170,.0052,1.35,.75],[6,.120,.0145,.85,.60],[4,.055,.0110,.70,.40],[7,.120,.0026,1.60,.60]][type];
 for(let k=0;k<(rich?n:2);k++){const a=k*2.39996+.9+r(k,21),d=.012+.075*r(k,22),o=new V(Math.cos(a)*d,0,Math.sin(a)*d);leaf(o,a+(r(k,23)-.5),len*(.72+.5*r(k,24)),wid*(rich?1:1.7),rise,droop,.86+.24*r(k,25));
  // The feathered leaves of poppy and buttercup.
  if(rich&&(type===1||type===3))for(const side of [-1,1])leaf(o.clone().add(new V(Math.cos(a)*len*.30,len*rise*.24,Math.sin(a)*len*.30)),a+side*.75,len*.46,wid*.62,rise*.8,droop,.86,1);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setAttribute('petal',new T.Float32BufferAttribute(M,1));g.setIndex(I);g.computeBoundingBox();g.computeBoundingSphere();
 g.userData.wildflower={kind:KINDS[type],rich,triangles:I.length/3,heads:count};return g;
}
/** Building these takes nothing from the shared stream of chance, so the rest of the ranch stays where it is. */
const quiet=(seed,build)=>{const old=Math.random;let s=seed|0;Math.random=()=>{s=(Math.imul(s,1664525)+1013904223)|0;return (s>>>0)/4294967296;};try{return build();}finally{Math.random=old;}};
/** The tall meadow grass (grass-families.mjs) with new flowering stalks: a stem that bends under its head, and an open head
    of slender spikelets that leave it by turns to both sides. As many faces as the two stalks it had, the leaves stay as they are. */
export function withGrassEars(T,grass){
 const STALKS=28,leaves=grass.index.count-STALKS*3,I=Array.from(grass.index.array.slice(0,leaves)),kept=Math.max(...I)+1,take=(k,n)=>Array.from(grass.attributes[k].array.slice(0,kept*n)),P=take('position',3),C=take('color',3),U=take('uv',2);
 const emit=(p,u,v,shade,dry)=>{P.push(...p);U.push(u,v);C.push(shade*(.90+dry*.12),shade*(1-dry*.04),shade*(.73-dry*.16));};
 for(let stem=0;stem<2;stem++){
  const a=stem?3.97:.81,dx=Math.cos(a),dz=Math.sin(a),rx=stem?-.038:.024,rz=stem?.032:-.021,height=stem?1.40:1.26,lean=stem?.20:.25,turn=a+1.1+stem*.7,sx=-Math.sin(turn),sz=Math.cos(turn),base=P.length/3;
  const along=t=>[rx+dx*lean*(.25*t+.75*t*t*t),height*(t-.075*t*t*t*t),rz+dz*lean*(.25*t+.75*t*t*t)];
  [0,.52,1].forEach((t,i)=>{const p=along(t),w=[.0038,.0029,.0018][i];for(const side of [-1,1])emit([p[0]+sx*w*side,p[1],p[2]+sz*w*side],(side+1)/2,t,.34+.52*t,.15+.35*t);});
  for(let i=0;i<2;i++){const k=base+i*2;I.push(k,k+1,k+2,k+1,k+3,k+2);}
  for(let g=0;g<10;g++){
   const t=.880+g*.0133,p=along(Math.min(1,t)),last=g===9,q=a+(g%2?1.35:-1.35)+g*.62,open=last?.10:.62-.045*g,len=(last?.052:.050-.0024*g)*(1+(g*7%5)*.05),ux=Math.cos(q)*open+dx*.35,uz=Math.sin(q)*open+dz*.35,uy=last?.75:.92-.02*g,n=Math.hypot(ux,uy,uz),w=last?.0032:.0040,at=P.length/3;
   emit(p,.5,t,.80,.55);emit([p[0]+ux/n*len*.42-Math.sin(q)*w,p[1]+uy/n*len*.42,p[2]+uz/n*len*.42+Math.cos(q)*w],1,t,.96,.80);emit([p[0]+ux/n*len,p[1]+uy/n*len-(last?.008:.003),p[2]+uz/n*len],.5,1,1.02,.92);I.push(at,at+1,at+2);
  }
 }
 return quiet(0x5eed4ea5,()=>{
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
  Object.assign(g.userData,grass.userData);g.userData.grassEars={profile:'grass-ears-1',faces:STALKS};return g;
 });
}
const CELL=6,WIDTH=14,HALF=CELL*WIDTH/2;
/** `allowed(x,z)` 0..1 says how gladly flowers grow at a place, `grassAt(x,z)` how tall the grass is there (1 = full), `seat(matrix)` may change a finished matrix (grazed chalk). */
export function createWildflowers({THREE:T,scene,allowed,heightAt,grassAt=()=>.6,seat=null,low=false}){
 const PER=low?10:24,NEAR=low?7:10;
 return quiet(0x3c9a11d7,()=>{
  const uniforms={wfTime:{value:0},wfRider:{value:new T.Vector2()}};
  const material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.72});material.name='Wildflowers';material.envMapIntensity=.6;
  material.onBeforeCompile=sh=>{
   Object.assign(sh.uniforms,uniforms);
   sh.vertexShader='uniform float wfTime;uniform vec2 wfRider;attribute float petal;varying float vPetal;\n'+sh.vertexShader.replace('#include <color_vertex>',`vColor=color;vPetal=petal;
#ifdef USE_INSTANCING_COLOR
 vColor=mix(vColor,vColor*instanceColor,petal);
#endif`).replace('#include <begin_vertex>',`#include <begin_vertex>
#ifdef USE_INSTANCING
 vec3 wfAt=instanceMatrix[3].xyz;float wfPhase=wfAt.x*.19+wfAt.z*.13,wfAway=distance(wfAt.xz,wfRider);
 transformed*=1.0-smoothstep(${(HALF*.72).toFixed(1)},${(HALF*.97).toFixed(1)},wfAway);
 vec2 wfWind=vec2(sin(wfTime*1.7+wfPhase)*.13+sin(wfTime*3.1+wfPhase*2.3+position.x*9.0)*.05,cos(wfTime*1.2+wfPhase+position.z*7.0)*.10);
 vec2 wfOut=wfAt.xz-wfRider;float wfPart=1.0-smoothstep(.35,1.25,wfAway);
 transformed.xz+=(wfWind+normalize(wfOut+vec2(.001))*wfPart*.75)*transformed.y;transformed.y*=1.0-wfPart*.34;
#endif`);
   // A petal is so thin that light comes through it: its back is lit like its front, and against the sun it glows.
   sh.fragmentShader='varying float vPetal;\n'+sh.fragmentShader.replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
 normal=normalize(vNormal);nonPerturbedNormal=normal;`).replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
 {float wfBack=saturate(-dot(normal,directionalLights[0].direction))*.55+pow(saturate(dot(normalize(vViewPosition),-directionalLights[0].direction)),4.0)*.35;
 reflectedLight.directDiffuse+=directionalLights[0].color*wfBack*material.diffuseColor*RECIPROCAL_PI*mix(.45,1.0,vPetal);}
#endif`);
  };
  material.customProgramCacheKey=()=>'wild-flowers-1';
  const make=(kind,rich)=>{const m=new T.InstancedMesh(createWildflowerGeometry(T,kind,rich),material,rich?(low?120:360):WIDTH*WIDTH*PER);m.name=`Wildflowers | ${KINDS[kind]}${rich?'':' | far'}`;m.setColorAt(0,new T.Color());m.count=0;m.frustumCulled=false;m.castShadow=false;m.receiveShadow=true;m.userData.fineGroundCover=true;m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.instanceColor.setUsage(T.DynamicDrawUsage);scene.add(m);return m;};
  const near=KINDS.map((_,k)=>make(k,true)),far=KINDS.map((_,k)=>make(k,false));
  const cells=Array.from({length:WIDTH*WIDTH},()=>({key:null,count:0,matrix:new Float32Array(PER*16),color:new Float32Array(PER*3),kind:new Uint8Array(PER)}));
  const m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),v=new T.Vector3(),s=new T.Vector3();
  let queue=[],cx=1e9,cz=1e9,changed=false,sx=1e9,sz=1e9;
  function sow(ci,cj,cell){
   cell.count=0;
   for(let k=0;k<PER;k++){
    const x=(ci+pick(ci,cj,k*5+1))*CELL,z=(cj+pick(ci,cj,k*5+2))*CELL,h=pick(ci,cj,k*5+3),d=driftAt(x,z);
    // In a drift they stand close; between two drifts only now and then one.
    const wish=.030+.90*d.cover;if(h>wish)continue;const may=allowed(x,z);if(h>wish*may)continue;
    const g=pick(ci,cj,k*5+4),kind=pick(ci+7,cj,k*5+5)<.16?Math.floor(pick(ci,cj+3,k)*KINDS.length):d.kind,size=.84+.40*g,tall=(.90+.22*pick(ci,cj+9,k))*(d.kind===4&&kind===4?1:.86+.62*clamp(grassAt(x,z)));
    e.set((h/wish-.5)*.12,g*TAU*3,(g-.5)*.12);q.setFromEuler(e);m.compose(v.set(x,heightAt(x,z)-.006,z),q,s.set(size,size*tall,size));seat?.(m);
    if(Math.abs(m.elements[5])<size*.45)continue;   // grazed to the ground
    m.toArray(cell.matrix,cell.count*16);
    const c=cell.count*3,tone=.90+.16*pick(ci+3,cj,k);cell.color[c]=tone*(.96+.08*g);cell.color[c+1]=tone;cell.color[c+2]=tone*(.94+.12*h);cell.kind[cell.count++]=kind;
   }
  }
  function show(px,pz){
   const count=new Uint16Array(KINDS.length*2);
   for(const cell of cells)for(let i=0;i<cell.count;i++){
    const o=i*16,kind=cell.kind[i],close=Math.hypot(cell.matrix[o+12]-px,cell.matrix[o+14]-pz)<NEAR&&count[kind]<near[kind].instanceMatrix.count,mesh=(close?near:far)[kind],n=count[kind+(close?0:KINDS.length)]++;
    mesh.instanceMatrix.array.set(cell.matrix.subarray(o,o+16),n*16);mesh.instanceColor.array.set(cell.color.subarray(i*3,i*3+3),n*3);
   }
   [...near,...far].forEach((mesh,i)=>{mesh.count=count[i];for(const [a,w] of [[mesh.instanceMatrix,16],[mesh.instanceColor,3]]){a.clearUpdateRanges();if(count[i]){a.addUpdateRange(0,count[i]*w);a.needsUpdate=true;}}});
   sx=px;sz=pz;changed=false;
  }
  /** `px,pz`: the rider. The grass parts for them, and the full plants stand round the camera (`ex,ez`), which is where they are looked at. */
  function tick(t,px,pz,ex=px,ez=pz){
   uniforms.wfTime.value=t;uniforms.wfRider.value.set(px,pz);
   const ni=Math.floor(px/CELL)-WIDTH/2,nj=Math.floor(pz/CELL)-WIDTH/2,leap=Math.abs(ni-cx)>4||Math.abs(nj-cz)>4;
   if(ni!==cx||nj!==cz){
    cx=ni;cz=nj;queue=[];
    for(let j=0;j<WIDTH;j++)for(let i=0;i<WIDTH;i++){const ci=ni+i,cj=nj+j,cell=cells[((ci%WIDTH)+WIDTH)%WIDTH+WIDTH*(((cj%WIDTH)+WIDTH)%WIDTH)],key=ci+','+cj;if(cell.key!==key)queue.push([ci,cj,cell,key,Math.hypot((ci+.5)*CELL-px,(cj+.5)*CELL-pz)]);}
    queue.sort((a,b)=>b[4]-a[4]);
   }
   const until=leap?Infinity:performance.now()+.35;
   while(queue.length){const [ci,cj,cell,key]=queue.pop();sow(ci,cj,cell);cell.key=key;changed=true;if(performance.now()>until)break;}
   if(changed&&(!queue.length||leap)||Math.hypot(ex-sx,ez-sz)>1.5)show(ex,ez);
  }
  return {profile:'wild-flowers-1',near,far,material,allowed,tick,
   /** Everything is sown again at the next tick; with `test(x,z)` only the cells whose middle it names. */
   invalidate:test=>{for(const c of cells)if(c.key&&(!test||(([i,j])=>test((+i+.5)*CELL,(+j+.5)*CELL))(c.key.split(','))))c.key=null;cx=cz=1e9;if(test){/* a small change is sown over a few frames */const p=uniforms.wfRider.value;cx=Math.floor(p.x/CELL)-WIDTH/2+1;cz=Math.floor(p.y/CELL)-WIDTH/2;}},
   count:()=>({near:near.map(n=>n.count),far:far.map(n=>n.count)}),setVR:on=>{for(const n of far)n.visible=!on;}};
 });
}
