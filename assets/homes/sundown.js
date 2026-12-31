/* Sundown Hacienda: whitewashed clay under clay tiles, an arcade in front of the house, a stable with eight round arches, a fountain in
   the middle of the court and a wall round it all. The house looks along +z of its own frame; so does the stable. */
function helpers(X){const {T,turned,tiles,hash,PI}=X;
 /* one slope with the boards and the rafter ends that carry it */
 const slope=(b,{len,run,drop,x=0,y,z,ry=0,seed=1,ends=.62})=>turned(b,x,y,z,ry,()=>{const L=Math.hypot(run,drop),a=Math.atan2(drop,run);b.box(len-.06,.055,L-.03,'beam',0,-drop/2-.075,run/2-.01,[a,0,0],0);tiles(b,{len,run,drop,seed});
   if(ends){const n=Math.round(len/ends);for(let i=0;i<=n;i++){const q=-len/2+.14+i*(len-.28)/n;b.box(.085,.12,.75,'beam',q,-drop+.375*Math.sin(a)-.155,run-.375*Math.cos(a)-.06,[a,0,0],.01);}}});
 /* round beams that look out of the wall */
 const vigas=(b,x0,x1,y,z,n,r=.095)=>{for(let i=0;i<n;i++){const x=x0+(x1-x0)*i/(n-1);b.log([x,y,z-.2],[x,y-.015,z+.42+.08*hash(i,y)],r,'beam');}};
 const agave=(b,x,y,z,k=1,s=0)=>{for(let i=0;i<22;i++){const t=i/22,a=i*2.39996+s,L=(.34+.40*t)*k,up=1.25-1.02*t,w=.052*k*(.8+.4*t),P=[],I=[],n=5;for(let j=0;j<=n;j++){const q=j/n,r=L*q,wd=w*(q<.35?.55+q*1.3:1-((q-.35)/.65)**1.7)+.001,lift=Math.sin(up)*r-.10*k*q*q*t*1.4,out=Math.cos(up)*r+.03*k,c=Math.cos(a),e=Math.sin(a);for(const [v,d]of[[-1,.35],[0,-.35],[1,.35]])P.push(out*c-v*wd*e,lift+d*wd,out*e+v*wd*c);}
   for(let j=0;j<n;j++)for(let v=0;v<2;v++){const p=j*3+v;I.push(p,p+3,p+1,p+1,p+3,p+4,p+1,p+3,p,p+4,p+3,p+1);}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);const flat=g.toNonIndexed();flat.computeVertexNormals();b.put(flat,'agave',x,y,z);}};
 const pot=(b,x,y,z,k=1,mat='terra')=>{b.lathe([[0,.01],[.20*k,.01],[.30*k,.28*k],[.31*k,.42*k],[.27*k,.52*k],[.32*k,.56*k],[.32*k,.60*k],[.27*k,.60*k],[.25*k,.50*k],[0,.50*k]],mat,x,y,z,22);b.cyl(.245*k,.245*k,.02,'soil',x,y+.52*k,z,null,16);b.solid(.55*k,.6*k,.55*k,x,y,z);};
 return{slope,vigas,agave,pot};}
/** the stable: n stalls in a row along x, the middle of the row at (x,y,z), its doors looking along +z turned by ry */
export function* stable(X,{n,st,x,y,z,ry,name}){
 const {T,Part,wall,ridgeTiles,halfDoor,lantern,hash,soft,PI}=X,{slope,vigas,agave,pot}=helpers(X);
 const L=n*st+.6,b=new Part(name),E=3.35,F=1.42,B=-2.15,zc=(F+B)/2,half=(F-B)/2,R=1.0;b.at(x,y,z,ry);
  const mid=[];for(let i=0;i<=36;i++){const s=3.1-6.2*i/36,a=Math.abs(s);mid.push([s,E+(a<.95?1.95+.22*Math.sqrt(Math.max(0,1-(s/.95)**2)):a<2.05?1.95-.95*Math.sin((a-.95)/1.1*PI/2)**1.6:1.0*(1-soft(2.05,3.1,a)))]);}
  wall(b,{w:L,h:E,t:.46,mat:'pale',z:F,edge:.03,top:[[L/2,E],...mid,[-L/2,E]],holes:[...Array.from({length:n},(_,i)=>({x:(i-(n-1)/2)*st,y:0,w:st-.60,h:2.85,arch:.92})),{x:0,y:E+.52,w:.80,h:1.05,arch:.40}]});yield;
  wall(b,{w:L,h:E,t:.4,mat:'pale',z:B,ry:PI,holes:[],edge:.03});for(const s of[-1,1])wall(b,{w:F-B,h:E,t:.4,mat:'pale',x:s*(L/2-.2),z:zc,ry:s*PI/2,edge:.03,top:[[half,E],[0,E+R-.1],[-half,E]]});b.box(L+.12,.20,F-B+.55,'terra',0,-.07,zc,null,.03);yield;
  for(let i=0;i<=n;i++){const x=(i-n/2)*st;b.box(.72,.62,.58,'terra',x,.27,F,null,.03);b.box(.68,.10,.56,'trim',x,1.90,F,null,.02);}for(let i=0;i<n;i++)halfDoor(b,{x:(i-(n-1)/2)*st,z:F-.02,w:st-.62,mat:'blue',trim:'cream'});yield;
  for(let i=1;i<n;i++){const x=(i-n/2)*st;b.put(new T.BoxGeometry(.18,1.55,F-B-.6),'pale',x,.78,zc-.1,null,'level');b.box(.24,.08,F-B-.6,'terra',x,1.58,zc-.1,null,.02);b.solid(.2,1.6,F-B-.6,x,0,zc);}
  for(let i=0;i<n;i++){const x=(i-(n-1)/2)*st;b.box(st-.2,.10,F-B-.3,'straw',x,.05,zc,null,.03);for(let k=0;k<7;k++)b.ball(.34+.2*hash(k,i),.07,.28+.14*hash(k,i+3),'straw',x+(hash(k,i+7)-.5)*2.3,.10,zc+(hash(k,i+9)-.5)*2.6,[0,k,0],9);b.put(new T.BoxGeometry(.9,.75,.42),'adobe',x-.8,.38,B+.42,null,'level');b.box(.94,.07,.46,'terra',x-.8,.78,B+.42,null,.02);b.ball(.30,.20,.13,'straw',x+.7,1.6,B+.36,null,9);for(let k=0;k<6;k++)b.box(.028,.56,.028,'iron',x+.4+k*.12,1.62,B+.44,[.22,0,0],0);}yield;
  {const run=half+.55,drop=R*run/half;for(const s of[-1,1]){const w=L/2-3.0+.2;slope(b,{len:w,run,drop,x:s*(3.0+w/2),y:E+R+.12,z:zc,seed:11+s});}yield;slope(b,{len:6.0,run:half-.24,drop:R*(half-.24)/half,x:0,y:E+R+.12,z:zc,seed:15,ends:0});slope(b,{len:L+.4,run,drop,y:E+R+.12,z:zc,ry:PI,seed:17});yield;ridgeTiles(b,[-L/2-.2,E+R+.14,zc],[L/2+.2,E+R+.14,zc],.14,9);for(const s of[-1,1])for(const q of[-1,1])ridgeTiles(b,[s*(L/2+.16),E+R+.10,zc],[s*(L/2+.16),E+.12-drop+R,zc+q*run],.10,6);}
  for(let i=0;i<mid.length-1;i++){const [a,c]=[mid[i],mid[i+1]];b.box(Math.hypot(c[0]-a[0],c[1]-a[1])+.05,.08,.60,'terra',(a[0]+c[0])/2,(a[1]+c[1])/2+.03,F,[0,0,Math.atan2(a[1]-c[1],a[0]-c[0])],.01);}
  /* the bell in the middle, with its rope */
  b.beam([-.42,E+1.36,F],[.42,E+1.36,F],.09,.09,'beam');b.lathe([[0,.36],[.06,.36],[.115,.30],[.135,.16],[.175,.05],[.215,.0],[.20,-.01],[.15,.05],[.0,.28]],'brass',0,E+.93,F,24);b.ball(.04,.05,.04,'iron',0,E+.94,F,null,8);b.tube([[0,E+.9,F+.02],[.05,E+.2,F+.30],[.06,2.95,F+.32]],.012,'cloth');
  if(n>4){vigas(b,-L/2+.6,-3.6,E-.28,F+.18,7,.08);vigas(b,3.6,L/2-.6,E-.28,F+.18,7,.08);}for(const i of n>4?[1,3,5,7]:[0,2])lantern(b,(i-n/2)*st,2.05,F+.50,1.05,[0,.25]);for(const i of n>4?[0,2,6,8]:[1]){pot(b,(i-n/2)*st,0,F+.62,.72);agave(b,(i-n/2)*st,.39,F+.62,.72,i);}
  return yield* b.finish();}
export function* build(X,h){
 const {T,Part,wall,planks,tiles,ridgeTiles,door,halfDoor,lantern,chimney,fence,lowWall,ground,words,turned,H,hash,soft,PI}=X,groups=[],smoke=[];
 const put=(b,at,y0,[x,y,z])=>{const c=Math.cos(at.turn),s=Math.sin(at.turn);return[at.x+x*c+z*s,y0+y,at.z-x*s+z*c];};
 const {slope,vigas,agave,pot}=helpers(X);
 const ristra=(b,x,y,z,n=34)=>{b.box(.012,.10,.012,'iron',x,y+.05,z,null,0);for(let i=0;i<n;i++){const a=i*2.4,q=i/n,r=.075*(1-.45*q);b.put(new T.ConeGeometry(.021,.115,6),'apple',x+Math.cos(a)*r,y-.05-q*.72,z+Math.sin(a)*r*.7+.02,[PI-.35*Math.sin(a),0,.45*Math.cos(a)]);}};
 /* ================= the house ================= */
 {const b=new Part('Sundown Hacienda | house'),y0=H(h.house.x,h.house.z)+.02,L=14.4,E=3.55,B=-4.2,F=1.8,zc=(B+F)/2,half=(F-B)/2,R=1.45;b.at(h.house.x,y0,h.house.z,h.house.turn);
  wall(b,{w:L,h:E,t:.46,mat:'pale',z:F-.23,edge:.03,holes:[{x:0,y:0,w:1.3,h:2.35,arch:.42},{x:-4.6,y:.95,w:1.2,h:1.35},{x:-2.35,y:.95,w:1.0,h:1.35},{x:2.35,y:.95,w:1.0,h:1.35},{x:4.6,y:.95,w:1.2,h:1.35}]});yield;
  wall(b,{w:L,h:E,t:.46,mat:'pale',z:B+.23,ry:PI,edge:.03,holes:[{x:-4,y:1.1,w:1,h:1.1},{x:0,y:1.1,w:1,h:1.1},{x:4,y:1.1,w:1,h:1.1}]});
  for(const s of[-1,1])wall(b,{w:half*2-.1,h:E,t:.46,mat:'pale',x:s*(L/2-.23),z:zc,ry:s*PI/2,edge:.03,top:[[half-.05,E],[0,E+R-.12],[-half+.05,E]],holes:s>0?[{x:0,y:1.1,w:1.1,h:1.2}]:[]});yield;
  for(const [w,d,x,z]of[[L+.07,.10,0,F-.02],[L+.07,.10,0,B+.02],[.10,half*2+.05,L/2-.02,zc]])b.box(w,.62,d,'terra',x,.27,z,null,.02);
  /* the arcade: six pillars, five round arches, its own row of tiles */
  const A=F+2.75,aw=2.35,ap=2.74;wall(b,{w:L,h:3.05,t:.46,mat:'pale',z:A,edge:.03,holes:[-2,-1,0,1,2].map(i=>({x:i*ap,y:0,w:aw,h:2.62,arch:1.02}))});for(let i=0;i<=5;i++){const x=(i-2.5)*ap,e=i===0||i===5;b.box(ap-aw+.10+(e?.0:0),.44,.60,'terra',x,.18,A,null,.03);b.box(ap-aw+.08,.10,.56,'trim',x,1.60,A,null,.02);}yield;
  for(const s of[-1,1])wall(b,{w:A-F-.2,h:3.0,t:.40,mat:'pale',x:s*(L/2-.21),z:(A+F)/2,ry:s*PI/2,edge:.03,holes:[{x:0,y:0,w:1.5,h:2.45,arch:.7}]});
  b.box(L+.5,.16,A-F+.75,'terra',0,-.03,(A+F)/2+.12,null,.03);b.box(L-.4,.05,A-F,'beam',0,3.02,(A+F)/2,null,0);for(let i=0;i<13;i++)b.log([-6.6+i*1.1,2.90,F-.1],[-6.6+i*1.1,2.88,A-.1],.085,'beam',null);yield;
  slope(b,{len:L+.34,run:A-F+.72,drop:.66,y:3.86,z:F-.02,seed:3});yield;
  slope(b,{len:L+.5,run:half+.5,drop:R*(half+.5)/half,y:E+R+.10,z:zc,seed:5});yield;slope(b,{len:L+.5,run:half+.5,drop:R*(half+.5)/half,y:E+R+.10,z:zc,ry:PI,seed:7});yield;
  ridgeTiles(b,[-L/2-.27,E+R+.12,zc],[L/2+.27,E+R+.12,zc],.14);for(const q of[-1,1])ridgeTiles(b,[L/2+.22,E+R+.08,zc],[L/2+.22,E-.13,zc+q*(half+.45)],.10,5);yield;
  /* doors and windows, blue like the evening */
  door(b,{x:0,z:F-.0,w:1.3,h:2.35,t:.46,mat:'blue',arch:.42});for(const [x,w]of[[-4.6,1.2],[-2.35,1],[2.35,1],[4.6,1.2]]){X.window(b,{x,y:.95,z:F,w,h:1.35,t:.46,frame:'blue',sill:'terra',down:2,shutter:w>1.1?'blue':null,open:2.8});}
  for(const x of[-4,0,4])X.window(b,{x:-x,y:1.1,z:B,ry:PI,w:1,h:1.1,t:.46,frame:'blue',sill:'terra',down:1});X.window(b,{x:L/2,y:1.1,z:zc,ry:PI/2,w:1.1,h:1.2,t:.46,frame:'blue',sill:'terra',shutter:'blue',down:1,open:2.8});yield;
  ristra(b,-.98,2.25,F+.10);ristra(b,.98,2.25,F+.10);ristra(b,1.16,2.12,F+.10,26);for(const i of[-1,0,1])lantern(b,i*ap,2.12,(A+F)/2,1.05);for(const i of[-1,0,1])b.box(.012,.55,.012,'iron',i*ap,2.72,(A+F)/2,null,0);
  b.prop('bench',-3.5,.05,F+.55,0,1);for(const [x,k]of[[1.55,1],[-1.55,1],[5.9,1.15],[-6.1,1.1]]){pot(b,x,.05,F+.6,k);agave(b,x,.05+.54*k,F+.6,k*.95,x);}
  /* the block at the corner: two floors, a flat roof with a soft edge, a balcony over the court */
  {const w=5.6,x=-L/2-w/2+.25,d=6.6,z=zc+.35,U=5.75;const f=z+d/2-.25;wall(b,{w,h:U,t:.5,mat:'adobe',x,z:f,edge:.07,top:[[w/2,U],[w/2-.7,U+.16],[0,U+.05],[-w/2+.7,U+.18],[-w/2,U+.02]],holes:[{x:-.1,y:.95,w:1.2,h:1.35},{x:0,y:3.0,w:1.15,h:2.1,arch:.35}]});wall(b,{w,h:U,t:.5,mat:'adobe',x,z:z-d/2+.25,ry:PI,edge:.07,holes:[{x:0,y:3.2,w:1,h:1.1}]});
   for(const s of[-1,1])wall(b,{w:d-.12,h:U,t:.5,mat:'adobe',x:x+s*(w/2-.25),z,ry:s*PI/2,edge:.07,top:[[d/2-.06,U],[0,U+.12],[-d/2+.06,U]],holes:s<0?[{x:0,y:1.1,w:1.1,h:1.2},{x:0,y:3.3,w:1,h:1.1}]:[]});yield;
   b.box(w-.8,.10,d-.8,'terra',x,U-.42,z);vigas(b,x-w/2+.55,x+w/2-.55,U-.62,f+.2,6);X.window(b,{x:x-.1,y:.95,z:f+.25,w:1.2,h:1.35,t:.5,frame:'blue',sill:'terra',shutter:'blue',open:2.8});door(b,{x,y:3.0,z:f+.25,w:1.15,h:2.1,t:.5,mat:'blue',arch:.35,step:false});
   X.window(b,{x,y:3.2,z:z-d/2,ry:PI,w:1,h:1.1,t:.5,frame:'blue',sill:'terra',down:1});for(const [y,q]of[[1.1,1.1],[3.3,1]])X.window(b,{x:x-w/2,y,z,ry:-PI/2,w:q,h:y>2?1.1:1.2,t:.5,frame:'blue',sill:'terra',down:1});
   planks(b,3.4,1.25,.07,'beam',x,2.93,f+.88,{lie:false,pitch:.2});b.box(3.5,.10,1.30,'beam',x,2.90,f+.88);for(const q of[-1.45,-.5,.5,1.45])b.log([x+q,2.78,f-.1],[x+q,2.76,f+1.62],.09,'beam');
   for(const q of[-1.68,1.68]){b.box(.10,1.05,.10,'beam',x+q,3.46,f+1.44);b.box(.07,.07,1.2,'beam',x+q,3.92,f+.88);b.box(.06,.06,1.2,'beam',x+q,3.12,f+.88);for(let i=1;i<7;i++)b.box(.035,.80,.035,'beam',x+q,3.52,f+.30+i*.165,null,0);}b.box(3.46,.08,.09,'beam',x,3.93,f+1.44);b.box(3.4,.06,.06,'beam',x,3.12,f+1.44);for(let i=1;i<20;i++)b.box(.035,.80,.035,'beam',x-1.68+i*.168,3.52,f+1.44,null,0);
   for(const q of[-1.2,1.2]){pot(b,x+q,2.96,f+1.12,.62);agave(b,x+q,3.29,f+1.12,.6,q);}b.solid(w,.3,1.4,x,2.8,f+.9);}yield;
  /* a round clay chimney on the kitchen side */
  smoke.push(put(b,h.house,y0,chimney(b,L/2-1.6,zc-.6,E+.5,E+R+.95,{w:.85,d:.85,mat:'pale',pots:1,cap:'terra'})));b.solid(L,R*.7,half*1.2,0,E,zc);
  /* beside the house: a roof of poles, a table under it, and the bread oven */
  {const x0=L/2+1.1,x1=L/2+5.1,z0=-3.2,z1=1.4;for(const x of[x0,x1])for(const z of[z0,z1]){b.log([x,-.2,z],[x,2.55,z],.11,'honey');b.solid(.24,2.5,.24,x,0,z);}for(const z of[z0,z1])b.log([x0-.4,2.62,z],[x1+.4,2.62,z],.11,'honey');for(let i=0;i<4;i++)b.log([x0+i*(x1-x0)/3,2.80,z0-.5],[x0+i*(x1-x0)/3,2.80,z1+.5],.085,'honey');for(let i=0;i<34;i++)b.log([x0-.6+.08*hash(i,1),2.92,z0-.4+i*.165],[x1+.6-.08*hash(i,2),2.92,z0-.4+i*.165],.042,'honey',null);
   b.prop('table',(x0+x1)/2,0,-1,PI/2,1);b.prop('chair',(x0+x1)/2-1.15,0,-1.1,PI/2,1);b.prop('chair',(x0+x1)/2+1.15,0,-.8,-PI/2,1);lantern(b,(x0+x1)/2,2.18,-1,.9);
   const ox=x1-.2,oz=3.6;b.lathe([[0,.0],[.95,0],[1.0,.10],[.98,.62],[.92,.70],[0,.70]],'adobe',ox,0,oz,26);{const g=new T.SphereGeometry(.80,26,14,0,PI*2,0,PI/2);b.put(g,'adobe',ox,.68,oz,null,'plan',[1,1.16,1]);}b.put(new T.CircleGeometry(.27,18),'soot',ox-.50,1.02,oz+.60,[-.12,-.70,0]);b.put(new T.TorusGeometry(.29,.055,8,20),'adobe',ox-.485,1.02,oz+.585,[-.12,-.70,0]);b.cyl(.09,.10,.16,'soot',ox+.05,1.62,oz-.05,null,10);b.solid(1.8,1.5,1.8,ox,0,oz);smoke.push(put(b,h.house,y0,[ox,1.75,oz]));for(let i=0;i<14;i++)b.log([ox+1.25,.09+(i/5|0)*.16,oz-.5+(i%5)*.2],[ox+2.05,.09+(i/5|0)*.16,oz-.5+(i%5)*.2],.075,'dark');}
  groups.push(yield* b.finish());}
 /* ================= the stable ================= */
 groups.push(yield* stable(X,row(h,H,'Sundown Hacienda | stable')));
 /* ================= the court ================= */
 {const b=new Part('Sundown Hacienda | court'),g=h.gate,p=h.pasture,at=(x,z)=>[x,H(x,z),z];
  /* a thick arch to ride through, with the name over it */
  {b.at(g.x,H(g.x,g.z),g.z,g.turn);const top=[];for(let i=0;i<=30;i++){const s=3.1-6.2*i/30,a=Math.abs(s);top.push([s,a<1.5?4.45+.42*Math.cos(a/1.5*PI/2):a<2.5?4.45-.75*soft(1.5,2.5,a):3.70]);}
   wall(b,{w:6.2,h:3.7,t:.86,mat:'pale',top,edge:.06,holes:[{x:0,y:0,w:3.5,h:3.35,arch:1.45}]});for(let i=0;i<top.length-1;i++){const [a,c]=[top[i],top[i+1]];b.box(Math.hypot(c[0]-a[0],c[1]-a[1])+.05,.09,1.02,'terra',(a[0]+c[0])/2,(a[1]+c[1])/2+.03,0,[0,0,Math.atan2(a[1]-c[1],a[0]-c[0])],.01);}
   for(const q of[-1,1]){b.box(1.46,.66,1.0,'terra',q*2.43,.28,0,null,.03);b.box(1.42,.10,.96,'trim',q*2.43,1.92,0,null,.02);lantern(b,q*2.42,2.35,.72,1.1,[0,.27]);lantern(b,q*2.42,2.35,-.72,1.1,[0,-.27]);pot(b,q*3.5,0,.75,1.1);agave(b,q*3.5,.6,.75,1.15,q);}
   for(const s of[1,-1]){b.box(3.0,.56,.06,'blue',0,3.86,s*.45,null,.02);words(b,'Sundown Hacienda',2.8,.46,0,3.86,s*.488,s>0?0:PI,'#fff3dc',600);}
   for(const q of[-1,1])turned(b,q*1.72,0,-.30,q<0?PI/2+.25:PI/2-.25,()=>{const n=8;for(let i=0;i<n;i++)b.box(.195,2.0-.0*i,.05,'blue',.12+i*.2,1.06,0,null,.008);for(const v of[.3,1.75])b.box(1.6,.12,.04,'blue',.82,v,.045,null,.01);for(let i=0;i<5;i++)for(const v of[.3,1.75])b.ball(.022,.022,.02,'iron',.2+i*.31,v,.07,null,6);});}b.at();yield;
  /* the wall round the court */
  const w={mat:'pale',h:1.25,t:.42,round:true};lowWall(b,[[g.x-3.0,g.z],[-364.8,225.5],[-366.2,224.1],[-366.2,213.4]],w);lowWall(b,[[-366.2,208.6],[-366.2,196.4]],w);yield;lowWall(b,[[g.x+3.0,g.z],[-335.6,225.2],[-334.9,224.0],[-334.9,221.6]],w);yield;
  const m=(p.z1+p.z2)/2+2;fence(b,[[p.x2,m-2],[p.x2,p.z1],[p.x1,p.z1],[p.x1,p.z2],[p.x2,p.z2],[p.x2,m+2]],{mat:'honey',post:'honey',round:true,gap:2.8,rails:[.45,.95],thick:.10,h:1.05});yield;
  /* the fountain */
  {const [x,y,z]=at(-349,209.5);b.at(x,y,z);b.lathe([[0,.02],[2.02,.02],[2.06,.10],[1.98,.16],[1.94,.46],[2.02,.50],[2.02,.60],[1.62,.60],[1.60,.52],[1.66,.46],[1.66,.14],[0,.14]],'trim',0,0,0,40);for(let i=0;i<40;i++){const a=i/40*PI*2;b.box(.235,.20,.02,i%2?'blue':'cream',Math.sin(a)*1.965,.31,Math.cos(a)*1.965,[0,a,PI*.0],0);}
   b.lathe([[0,.1],[.34,.1],[.36,.24],[.22,.34],[.16,.60],[.20,.84],[.15,.92],[.30,1.0],[.86,1.20],[.92,1.28],[.86,1.28],[.30,1.12],[.14,1.12],[.10,1.30],[.13,1.46],[.09,1.52],[.18,1.58],[.42,1.70],[.44,1.75],[.40,1.75],[.12,1.64],[0,1.64]],'trim',0,0,0,36);b.ball(.10,.13,.10,'trim',0,1.84,0);
   b.cyl(1.64,1.64,.02,'water',0,.47,0,null,40);b.cyl(.84,.84,.02,'water',0,1.245,0,null,30);b.cyl(.39,.39,.02,'water',0,1.735,0,null,22);
   for(const [r,y1,y2,n]of[[.43,1.74,1.25,10],[.90,1.27,.48,14]])for(let i=0;i<n;i++){const a=i/n*PI*2+r;b.tube([[Math.sin(a)*(r-.03),y1,Math.cos(a)*(r-.03)],[Math.sin(a)*(r+.07),y1-.03,Math.cos(a)*(r+.07)],[Math.sin(a)*(r+.17),(y1+y2)/2,Math.cos(a)*(r+.17)],[Math.sin(a)*(r+.21),y2,Math.cos(a)*(r+.21)]],.018,'ice',5);}
   b.solid(3.8,.62,3.8,0,0,0);b.solid(.8,1.9,.8,0,0,0);}
  for(const [x,z,k]of[[-352.6,206,1.2],[-345.4,206,1.2],[-352.6,213,1.2],[-345.4,213,1.2]]){const [a,y,c]=at(x,z);b.at();pot(b,a,y,c,k);agave(b,a,y+.63*k,c,k,x);}
  /* agaves in the ground by the wall, hay in the field */
  b.at();for(const [x,z,k]of[[-363.4,222.6,1.9],[-361.0,223.6,1.4],[-338.2,223.0,1.8],[-364.4,199.2,1.7],[-354.4,223.7,1.3],[-341.8,228.4,1.7],[-353.4,228.8,1.9]]){const [a,y,c]=at(x,z);agave(b,a,y-.03,c,k,z);}
  {const q=(t,x,z,ry)=>{const [a,y,c]=at(x,z);b.prop(t,a,y,c,ry,1);};q('trough',p.x2-1.4,m-6,PI/2);q('haybale',p.x1+3,p.z1+4,.6);q('barrel',-342.9,193.4,0);q('haybale',-337.6,223.2,.2);}
  groups.push(yield* b.finish());}
 /* ================= the ground ================= */
 const d=(x,z,x0,z0,x1,z1)=>Math.hypot(Math.max(x0-x,0,x-x1),Math.max(z0-z,0,z-z1)),worn=(x,z)=>.24*Math.sin(x*.9+z*.4)+.18*Math.sin(z*1.3-x*.5),ring=(x,z)=>Math.hypot(x+349,z-209.5);
 const earth=ground({x0:-368,z0:184,x1:-329,z1:240,step:.85,name:'red court',map:'dry-ground/sandy_gravel_02_diff_1k.jpg',k:2.4,color:'#d9a784',gain:1.5,own:.25,shape:(x,z)=>Math.max(1-soft(.45,2.1,d(x,z,-364.8,186,-333,223.6)+worn(x,z)),(1-soft(1.3,2.6,Math.abs(x+347)+worn(x,z)))*(1-soft(231,238,z))*soft(220,223,z))*.95});yield;
 const paving=ground({x0:-355.6,z0:192.6,x1:-342.4,z1:216,step:.5,up:.05,order:2,name:'paved court',map:'village-paving/patterned_cobblestone_diff.webp',nor:'village-paving/patterned_cobblestone_nor_gl.webp',k:2.2,color:'#ecd0ae',gain:2.5,own:.2,shape:(x,z)=>Math.max(1-soft(5.2,5.8,ring(x,z)+worn(x,z)*.3),(1-soft(1.2,1.6,Math.abs(x+350.6)+worn(x,z)*.3))*(z<206?1:0))});
 return{groups,ground:[earth,paving],smoke,lamps:[[h.house.x,H(h.house.x,h.house.z)+2.2,h.house.z+5.2,9],[h.barn.x-2.7,H(h.barn.x,h.barn.z0)+2.2,h.barn.z0+h.barn.step*(h.barn.n-1)/2,9],[h.gate.x,H(h.gate.x,h.gate.z)+2.7,h.gate.z-1.4,7]]};
}
const row=(h,H,name)=>{const {x,z0,step,n}=h.barn,z=z0+step*(n-1)/2;return{n,st:step,x,z,y:H(x,z),ry:-Math.PI/2,name};};
