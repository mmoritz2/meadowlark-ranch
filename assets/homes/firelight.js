/* Firelight Lodge: whole logs on a stone foot, a steep roof that carries a winter of snow, a hearth that never goes out. The gable of the
   house looks along +z of its frame over the yard; the stable stands with its back to the rock wall. */
function helpers(X){const {T,hash,PI}=X;
 /* ice along an eave from a to b */
 const icicles=(b,a,c,n,s=0)=>{for(let i=0;i<n;i++){const t=(i+hash(i,s+2)*.8)/n,q=hash(i,s+5),l=.07+.34*q*q*q;b.put(new T.ConeGeometry(.012+.030*q,l,5,1,true),'ice',a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t-l/2,a[2]+(c[2]-a[2])*t,[PI,0,0],null);}};
 return{icicles};}
/** the stable: n stalls in a row along x, the middle of the row at (x,y,z), its doors looking along +z turned by ry */
export function* stable(X,{n,st,x,y,z,ry,name}){
 const {T,Part,wall,planks,logs,sheet,halfDoor,lantern,hash,soft,wave,PI}=X,{icicles}=helpers(X);
 const L=n*st+.4,b=new Part(name),F=1.42,B=-2.15,zc=(F+B)/2,half=(F-B)/2+.85,E=2.95,R=2.55;b.at(x,y,z,ry);
  b.box(L+.3,.46,F-B+.55,'darkstone',0,-.19,zc,null,.03);for(let i=0;i<4;i++){logs(b,{w:L/4-.05,n:11,r:.165,x:(i-1.5)*L/4,z:B,ry:PI,over:.0});yield;}for(const s of[-1,1]){logs(b,{w:F-B,n:17,r:.165,x:s*(L/2-.12),z:zc,ry:s*PI/2,half:.5,over:.30,upto:y=>Math.max(0,Math.min((F-B)/2+.30,half*(1-(y+.34-E)/R)))});yield;}
  for(let i=0;i<=n;i++){const x=(i-n/2)*st;b.log([x,0,F],[x,2.72,F],.20,'honey');b.solid(.4,2.7,.4,x,0,F);for(const q of[-1,1])if(i+q>=0&&i+q<=n)b.log([x+q*.12,1.98,F],[x+q*.80,2.66,F],.085,'honey',null);}
  for(let i=0;i<4;i++)for(let j=0;j<3;j++)b.log([(i-2)*L/4-(i?0:.35),2.86+j*.31,F-(j?.10:0)],[(i-1)*L/4+(i===3?.35:0),2.86+j*.31,F-(j?.10:0)],j?.165:.185,'honey');for(let i=0;i<n;i++)halfDoor(b,{x:(i-(n-1)/2)*st,z:F-.02,w:st-.42,mat:'red_',trim:'cream'});yield;
  for(let i=1;i<n;i++){const x=(i-n/2)*st;planks(b,F-B-.5,1.55,.07,'honey',x,.80,zc,{lie:true,pitch:.2,ry:PI/2});b.solid(.1,1.6,F-B-.5,x,0,zc);}
  for(let i=0;i<n;i++){const x=(i-(n-1)/2)*st;b.box(st-.2,.10,F-B-.3,'straw',x,.06,zc,null,.03);for(let k=0;k<8;k++)b.ball(.36+.2*hash(k,i),.08,.30+.14*hash(k,i+3),'straw',x+(hash(k,i+7)-.5)*2.3,.11,zc+(hash(k,i+9)-.5)*2.6,[0,k,0],9);b.box(.9,.42,.36,'honey',x-.8,1.1,B+.42,null,.02);for(let k=0;k<6;k++)b.box(.028,.56,.028,'iron',x+.45+k*.12,1.62,B+.44,[.22,0,0],0);b.ball(.34,.24,.13,'straw',x+.75,1.66,B+.36,null,9);}yield;
  /* the roof, and a gable in the middle with the door to the hayloft */
  const brow=s=>Math.max(0,1-Math.abs(s)/2.35)*2.15,top=E+.02;sheet(b,{len:L+1.1,half,rise:R,y:top,z:zc,thick:.16,mat:'shingle',ns:60,nu:18,round:.015,droop:0,ends:0,k:1.1,lift:(s,u)=>u>0?brow(s)*soft(0,.62,u):0});
  sheet(b,{len:L+1.0,half:half-.02,rise:R+.05,y:top+.32,z:zc,thick:.33,mat:'snow',ns:110,nu:24,round:.09,droop:.09,ends:.45,k:.5,lift:(s,u)=>(u>0?brow(s)*soft(0,.62,u):0)+.05*wave(s*.8,u*3)+.028*wave(s*2.3+4,u*7),edge:(s,q)=>.08*wave(s*.9+q*3,q)});yield;
  wall(b,{w:4.5,h:.05,t:.12,mat:'shingle',y:E-.02,z:F+.02,top:[[2.25,.02],[0,2.02],[-2.25,.02]],holes:[{x:0,y:.12,w:1.3,h:1.12}],solid:false});planks(b,1.3,1.12,.05,'red_',0,E+.66,F+.05,{pitch:.17});for(const q of[-1,1]){b.box(.12,1.26,.16,'cream',q*.69,E+.66,F+.10);b.beam([q*2.35,E-.02,F+.62],[0,E+2.13,F+.62],.20,.08,'dark');}b.box(1.5,.12,.16,'cream',0,E+1.27,F+.10);b.box(1.5,.12,.18,'cream',0,E+.06,F+.10);b.log([0,E+1.60,F-.3],[0,E+1.60,F+1.15],.10,'honey');b.tube([[0,E+1.5,F+1.0],[0,E+.9,F+1.0]],.016,'cloth');
  for(const q of[-1,1])icicles(b,[q*2.6,E-.12,F+.80],[q*(L/2+.4),E-.12,F+.80],Math.round((L/2-2.2)*5.4),q+3);for(const i of[0,2,6,8].filter(i=>i<=n))lantern(b,(i-n/2)*st,2.0,F+.48,1.05,[0,.26]);{for(const [i,k]of[[1,1],[5,1]].filter(q=>q[0]<=n))b.lathe([[0,.02],[.13,.02],[.165,.30],[.15,.30],[.12,.05]],'iron',(i-n/2)*st,0,F+.50,14);}
  b.solid(L,R*.7,2,0,E,zc);return yield* b.finish();}
export function* build(X,h){
 const {T,Part,wall,planks,logs,sheet,door,halfDoor,lantern,chimney,fence,ground,words,turned,H,hash,soft,wave,PI}=X,groups=[],smoke=[],fires=[],r=.18,step=r*1.82;
 const put=(at,y0,[x,y,z])=>{const c=Math.cos(at.turn),s=Math.sin(at.turn);return[at.x+x*c+z*s,y0+y,at.z-x*s+z*c];};
 const {icicles}=helpers(X);
 const heap=(b,x,y,z,w,d,k)=>b.ball(w,k,d,'snow',x,y,z,[0,hash(x,z)*3,0],14);
 const stack=(b,x,y,z,ry,w,rows,L=.62)=>turned(b,x,y,z,ry,()=>{for(let j=0;j<rows;j++)for(let i=0,n=Math.floor(w/.19)-(j%2);i<n;i++)b.log([-w/2+.10+(i+(j%2)*.5)*.19,.10+j*.165,-L/2+.03*hash(i,j)],[-w/2+.10+(i+(j%2)*.5)*.19,.10+j*.165,L/2-.03*hash(j,i)],.088,'dark');b.solid(w,rows*.17,L,0,0,0);});
 /* ================= the lodge ================= */
 {const b=new Part('Firelight Lodge | house'),y0=Math.max(H(h.house.x+5,h.house.z+4),H(h.house.x+5,h.house.z-3))+.42,W=10.4,D=8.2,n=10,E=n*step,RISE=5.0,hw=W/2+1.25,zf=D/2;b.at(h.house.x,y0,h.house.z,h.house.turn);
  /* how far the gable reaches at a height above the eave */
  const y1=E+.18,reach=y=>Math.max(0,Math.min(W/2+.34,(y1+RISE-.33-y)/RISE*hw));
  b.put(new T.BoxGeometry(W+.42,2.4,D+.42),'darkstone',0,-1.24,0,null,'level');b.box(W+.60,.12,D+.60,'trim',0,-.03,0,null,.03);b.solid(W+.4,2.4,D+.4,0,-2.4,0);b.box(W-.3,.06,D-.3,'dark',0,.03,0);yield;
  const front=[{x:0,y:0,w:1.35,h:2.25},{x:-3.25,y:.85,w:1.7,h:1.45},{x:3.25,y:.85,w:1.7,h:1.45},{x:0,y:3.95,w:1.25,h:2.05},{x:-1.75,y:4.1,w:.95,h:1.3},{x:1.75,y:4.1,w:.95,h:1.3}],N=Math.floor((y1+RISE-.62)/step);
  logs(b,{w:W,n:N,r,z:zf,holes:front,upto:reach});yield;logs(b,{w:W,n:N,r,z:-zf,ry:PI,holes:[{x:-3,y:.95,w:1.2,h:1.2},{x:3,y:.95,w:1.2,h:1.2},{x:0,y:4.1,w:1.2,h:1.3}],upto:reach});yield;
  for(const s of[-1,1])wall(b,{w:W+.2,h:.05,t:.08,mat:'honey',y:E-.1,z:s*(zf-.06),top:[[W/2+.1,1.0],[0,y1-E+RISE-.18],[-W/2-.1,1.0]],holes:s>0?[{x:0,y:3.95-E+.1,w:1.25,h:2.05},{x:-1.75,y:4.1-E+.1,w:.95,h:1.3},{x:1.75,y:4.1-E+.1,w:.95,h:1.3}]:[{x:0,y:4.1-E+.1,w:1.2,h:1.3}],solid:false});
  for(const s of[-1,1]){logs(b,{w:D,n:12,r,x:s*W/2,ry:s*PI/2,half:.5,holes:s>0?[{x:2.2,y:.95,w:1.3,h:1.3}]:[{x:-1.9,y:.95,w:1.3,h:1.3},{x:1.9,y:.95,w:1.3,h:1.3}]});yield;}
  /* roof: split shingles, and the snow on them */
  const len=D+3.4,zr=.85;turned(b,0,0,0,PI/2,()=>{sheet(b,{len,half:hw,rise:RISE,y:y1,x:-zr,thick:.17,mat:'shingle',ns:10,nu:20,round:.015,droop:0,ends:0,k:1.1});
   sheet(b,{len:len-.10,half:hw-.02,rise:RISE+.06,y:y1+.36,x:-zr,thick:.36,mat:'snow',ns:44,nu:28,round:.09,droop:.10,ends:.45,k:.5,lift:(s,u)=>.055*wave(s*.8,u*3.1)+.03*wave(s*2.3+4,u*7),edge:(s,q)=>.09*wave(s*.9+q*3,q)});});yield;
  for(const q of[-1,1]){const z0=-len/2+zr,z1=len/2+zr;icicles(b,[q*(hw-.03),y1-.14,z0],[q*(hw-.03),y1-.14,z1],58,q);for(const z of[z0+.02,z1-.02]){b.beam([q*(hw+.02),y1-.13,z],[0,y1+RISE-.10,z],.26,.09,'dark');}
   for(let i=0;i<15;i++){const z=z0+.3+i*(len-.6)/14;b.beam([q*(hw-.05),y1-.16,z],[q*(W/2-.4),y1-.16+RISE*(hw-.05-W/2+.4)/hw,z],.10,.13,'dark');}
   for(const f of[.02,.52])b.log([q*W/2*(1-f),y1-.16+RISE*(hw-W/2*(1-f))/hw-.13,-len/2+zr+.25],[q*W/2*(1-f),y1-.16+RISE*(hw-W/2*(1-f))/hw-.13,len/2+zr-.12],.15,'honey');}b.log([0,y1+RISE-.42,-len/2+zr+.25],[0,y1+RISE-.42,len/2+zr-.12],.17,'honey');yield;
  /* the deck, with a balcony over it that hangs in a great frame of logs */
  const zd=zf+2.45;planks(b,W+.3,2.5,.09,'oak',0,.0,0,{pitch:9});{const m=Math.round((W+.3)/.2);for(let i=0;i<m;i++)b.box((W+.3)/m-.008,.07,2.55,'oak',-(W+.3)/2+(i+.5)*(W+.3)/m,-.02,zf+1.38,null,.01);}b.box(W+.3,.22,.12,'dark',0,-.16,zd+.14);b.solid(W+.3,.1,2.5,0,-.08,zf+1.35);
  for(const x of[-W/2-.05,-1.75,1.75,W/2+.05]){b.box(.62,2.0,.62,'darkstone',x,-1.05,zd,null,.04);b.log([x,-.05,zd],[x,Math.abs(x)>3?y1+RISE*(hw-Math.abs(x))/hw-.36:3.42,zd],.165,'honey');b.solid(.34,3.2,.34,x,0,zd);}
  b.log([-W/2-.45,3.52,zd],[W/2+.45,3.52,zd],.17,'honey');for(const q of[-1,1]){b.log([q*(W/2+.05),2.55,zd],[q*(W/2-.85),3.40,zd],.10,'honey',null);b.log([q*1.75,2.55,zd],[q*2.6,3.40,zd],.10,'honey',null);b.log([q*1.75,2.55,zd],[q*.95,3.40,zd],.10,'honey',null);b.log([q*1.75,3.6,zd+.02],[q*1.75,y1+RISE*(hw-1.75)/hw-.33,zd+.02],.14,'honey');}
  b.log([-2.95,6.55,zd+.02],[2.95,6.55,zd+.02],.14,'honey');b.log([0,6.6,zd+.02],[0,y1+RISE-.52,zd+.02],.13,'honey');for(const q of[-1,1])b.log([0,6.68,zd+.02],[q*1.15,7.55,zd+.02],.095,'honey',null);yield;
  {const m=26;for(let i=0;i<m;i++)b.box(5.4/m-.008,.06,2.3,'oak',-2.7+(i+.5)*5.4/m,3.74,zf+1.30,null,.01);for(const x of[-2.55,-.9,.9,2.55])b.log([x,3.60,zf-.2],[x,3.60,zd+.2],.10,'honey');
   const rail=(x0,z0,x1,z1,y,k)=>{b.log([x0,y+.98,z0],[x1,y+.98,z1],.075,'honey');b.log([x0,y+.14,z0],[x1,y+.14,z1],.055,'honey',null);const L=Math.hypot(x1-x0,z1-z0),c=Math.max(2,Math.round(L/.24));for(let i=1;i<c;i++)b.log([x0+(x1-x0)*i/c,y+.14,z0+(z1-z0)*i/c],[x0+(x1-x0)*i/c,y+.96,z0+(z1-z0)*i/c],.034,'honey',null);b.log([x0,y+1.06,z0],[x1,y+1.06,z1],.052,'snow',null);b.solid(Math.abs(x1-x0)||.12,1.05,Math.abs(z1-z0)||.12,(x0+x1)/2,y,(z0+z1)/2);};
   rail(-2.6,zd+.05,2.6,zd+.05,3.76);for(const q of[-1,1]){rail(q*2.6,zf+.25,q*2.6,zd+.05,3.76);b.log([q*2.6,3.5,zd+.05],[q*2.6,4.9,zd+.05],.09,'honey');rail(q*1.9,zd+.02,q*(W/2+.05),zd+.02,0);rail(q*(W/2+.05),zf+.3,q*(W/2+.05),zd,0);}}yield;
  /* steps down into the yard */
  for(let i=0;i<4;i++){b.box(3.0,.19,.42,'trim',0,-.17-i*.19,zd+.36+i*.36,null,.03);b.box(3.0,.8,.36,'darkstone',0,-.66-i*.19,zd+.36+i*.36,null,0);b.solid(3,.19,.42,0,-.26-i*.19,zd+.36+i*.36);}
  /* doors, windows: red */
  const f={frame:'cream',sill:'dark'};door(b,{x:0,z:zf+r*.8,w:1.35,h:2.25,t:.36,mat:'red_',frame:'dark',glass:true,step:false});door(b,{x:0,y:3.76,z:zf+r*.8,w:1.25,h:2.05,t:.36,mat:'red_',frame:'dark',glass:true,step:false});
  for(const q of[-1,1]){X.window(b,{x:q*3.25,y:.85,z:zf+r*.8,w:1.7,h:1.45,t:.36,...f,shutter:'red_',across:2,down:1,open:2.95,box:'dark'});X.window(b,{x:q*1.75,y:4.1,z:zf+r*.8,w:.95,h:1.3,t:.36,...f,down:2});}
  for(const x of[-3,0,3])X.window(b,{x:-x,y:x?.95:4.1,z:-zf-r*.8,ry:PI,w:1.2,h:x?1.2:1.3,t:.36,...f,down:1});X.window(b,{x:W/2+r*.8,y:.95,z:-2.2,ry:PI/2,w:1.3,h:1.3,t:.36,...f,shutter:'red_',down:1,open:2.95});for(const z of[-1.9,1.9])X.window(b,{x:-W/2-r*.8,y:.95,z,ry:-PI/2,w:1.3,h:1.3,t:.36,...f,shutter:'red_',down:1,open:2.95});yield;
  lantern(b,-1.05,1.95,zf+.52,1.05,[0,.26]);lantern(b,1.05,1.95,zf+.52,1.05,[0,.26]);lantern(b,-1.75,2.15,zd+.44,1.1,[0,.27]);lantern(b,1.75,2.15,zd+.44,1.1,[0,.27]);b.prop('bench',-3.3,.02,zf+.72,0,1);b.scan('wine_barrel_01',{height:.95,x:4.6,y:.02,z:zf+.62});stack(b,3.0,.02,zf+.62,0,1.7,5,.55);
  /* the hearth's chimney: field stone from the ground to over the ridge */
  {const x=W/2+.62,z=1.15;b.put(new T.BoxGeometry(1.25,E+2.6,2.3),'darkstone',x,(E+2.6)/2-2.0,z,null,'level');b.box(1.35,.14,2.4,'trim',x,E+.62,z,null,.03);b.solid(1.25,E+2,2.3,x,-1.6,z);smoke.push(put(h.house,y0,chimney(b,x-.12,z,E+.4,y1+RISE+1.15,{w:.98,d:1.35,mat:'darkstone',pots:2})));heap(b,x,E+.72,z+.92,.5,.24,.10);heap(b,x-.12,y1+RISE+1.23,z-.58,.42,.13,.09);}
  /* wood for the winter under the eave on the west side, and snow that slid off the roof */
  stack(b,-W/2-.62,-1.05,-.1,PI/2,2.1,9);stack(b,-W/2-.62,-1.05,2.9,PI/2,1.8,7);for(let i=0;i<9;i++){const x=-hw-.35+.3*hash(i,2),z=-3.6+i*.95;heap(b,x,H(h.house.x+x,h.house.z+z)-y0,z,.75,.75,.26+.12*hash(i,3));}for(let i=0;i<9;i++){const x=hw+.65+.3*hash(i,4),z=-3.6+i*.95;heap(b,x,H(h.house.x+x,h.house.z+z)-y0,z,.7,.75,.24+.12*hash(i,5));}
  b.solid(W,RISE*.55,D,0,E+.2,0);groups.push(yield* b.finish());}
 /* ================= the stable ================= */
 groups.push(yield* stable(X,row(h,H,'Firelight Lodge | stable')));
 /* ================= the yard ================= */
 {const b=new Part('Firelight Lodge | yard'),g=h.gate,p=h.pasture,at=(x,z)=>[x,H(x,z),z],prop=(t,x,z,ry,k=1)=>{const [a,y,c]=at(x,z);return b.prop(t,a,y,c,ry,k);};
  /* the gate: two trunks, one across, and the name on a board that hangs from chains */
  b.at(g.x,H(g.x,g.z),g.z,g.turn);for(const q of[-1,1]){b.log([q*2.35,-.5,0],[q*2.35,4.85,0],.24,'honey');b.log([q*2.35,-.5,.02],[q*1.5,4.45,0],.0001,'honey',null);b.log([q*2.35,3.45,0],[q*1.45,4.38,0],.10,'honey',null);b.solid(.5,4.70,.5,q*2.35,0,0);heap(b,q*2.35,4.88,0,.28,.28,.12);heap(b,q*2.5,.02,.1,.9,.8,.30);lantern(b,q*2.35,2.35,.54,1.15,[0,.27]);for(let i=0;i<4;i++){const a=i*PI/2+.7;b.ball(.24,.18,.22,'darkstone',q*2.35+Math.cos(a)*.36,.05,Math.sin(a)*.36,[i,a,0],9);}}
  b.log([-3.15,4.60,0],[3.15,4.60,0],.21,'honey');b.log([-3.05,4.77,0],[3.05,4.77,0],.17,'snow',null);b.box(3.0,.62,.08,'dark',0,3.90,0,null,.02);for(const q of[-1.2,1.2])b.box(.025,.26,.025,'iron',q,4.30,0,null,0);words(b,'Firelight Lodge',2.8,.52,0,3.90,.052,0,'#ffe2b0',600);words(b,'Firelight Lodge',2.8,.52,0,3.90,-.052,PI,'#ffe2b0',600);{const s=new T.TorusGeometry(.17,.038,6,20,PI*1.5);s.rotateZ(-PI*.25-PI/2+PI);b.put(s,'iron',0,4.60,.24);}b.at();yield;
  const o={mat:'honey',post:'honey',round:true,snow:true,gap:2.7,rails:[.42,.80,1.12],thick:.11,h:1.2};fence(b,[[g.x,g.z+2.6],[-280.4,-288.2],[-274.6,-286.2]],o);yield;fence(b,[[g.x,g.z-2.6],[-280.6,-309.4],[-276.4,-313.0]],o);yield;
  const m=(p.x1+p.x2)/2+3;fence(b,[[m-1.9,p.z1],[p.x1,p.z1],[p.x1,p.z2],[p.x2,p.z2],[p.x2,p.z1],[m+1.9,p.z1]],o);yield;
  /* a fire in the middle of the yard, with trunks to sit on */
  {const [x,y,z]=at(-267.5,-298.6);b.at(x,y,z);for(let i=0;i<13;i++){const a=i/13*PI*2;b.ball(.20+.05*hash(i,2),.16+.05*hash(i,3),.17,'darkstone',Math.cos(a)*.88,.07,Math.sin(a)*.88,[i,a,0],9);}b.cyl(.74,.74,.05,'soot',0,.03,0,null,20);for(let i=0;i<6;i++){const a=i/6*PI*2;b.log([Math.cos(a)*.62,.08,Math.sin(a)*.62],[-Math.cos(a+.3)*.10,.50,-Math.sin(a+.3)*.10],.07,'dark');}for(let i=0;i<9;i++)b.ball(.09,.05,.08,'flame',(hash(i,1)-.5)*.62,.09,(hash(i,2)-.5)*.62,[i,i,0],7);
   for(let i=0;i<3;i++){const a=.5+i*2.1,c=Math.cos(a),s=Math.sin(a);const lie=q=>H(x+c*2.1-q*s*.6,z+s*2.1+q*c*.6)-y+.15;b.log([c*2.1-s*.85,lie(1),s*2.1+c*.85],[c*2.1+s*.85,lie(-1),s*2.1-c*.85],.24,'honey');b.solid(1.7,.5,.5,c*2.1,0,s*2.1,-a+PI/2);}b.solid(1.7,.35,1.7,0,0,0);smoke.push([x,y+1.2,z]);
   const live=X.flames();if(live){const g=new T.Group();g.name='Homes | fire';g.position.set(x,y+.16,z);for(const [w,hi,d]of[[1.05,1.45,.03],[.78,1.02,.07],[.6,.72,-.09]]){const m=new T.Mesh(new T.PlaneGeometry(w,hi),live);m.position.y=hi/2;m.geometry.translate(0,0,d);m.renderOrder=12;m.frustumCulled=false;m.onBeforeRender=()=>{};g.add(m);}fires.push(g);}}b.at();
  prop('sled',-271.6,-309.2,.7,1.15);prop('trough',m+6.4,p.z1+1.1,0);prop('haybale',p.x2-2,p.z2-2.4,.5);prop('ice_lantern',-263.9,-309.0,0);prop('ice_lantern',-269.3,-309.0,0);yield;
  for(const [x,z,w]of[[-279.2,-290.0,1.1],[-279.4,-307.6,1.2],[-251.8,-284.4,1.2],[-275.2,-311.4,1.2],[-259.4,-313.6,1.0],[-276.2,-286.0,.9]]){const [a,y,c]=at(x,z);for(let i=0;i<4;i++)heap(b,a+(hash(i,x)-.5)*w*1.5,y-.03,c+(hash(i,z)-.5)*w*1.5,w*.8,w*.7,.22+.16*hash(i,w));}
  groups.push(yield* b.finish());}
 /* ================= trodden snow ================= */
 const d=(x,z,x0,z0,x1,z1)=>Math.hypot(Math.max(x0-x,0,x-x1),Math.max(z0-z,0,z-z1)),worn=(x,z)=>.30*Math.sin(x*.8+z*.5)+.22*Math.sin(z*1.3-x*.5);
 const snow=ground({x0:-296,z0:-318,x1:-252,z1:-276,step:.8,name:'trodden snow',map:'ground/snow_diff.webp',k:1.6,color:'#cdd6df',gain:1.35,own:.3,shape:(x,z)=>Math.max(1-soft(.6,3.2,d(x,z,-278.8,-309.8,-257.4,-287.2)+worn(x,z)*.9),(1-soft(1.2,2.7,Math.abs(z+299)+worn(x,z)))*(1-soft(285,294,-x)),(1-soft(1.6,3.2,Math.abs((x+266)*.77-(z+286)*.64)+worn(x,z)))*(1-soft(-281,-277,z))*soft(-292,-288,z))*.97});
 return{groups,ground:[snow,...fires],smoke,lamps:[[-267.5,H(-267.5,-298.6)+1.0,-298.6,12,1],[h.barn.x-2.7,H(h.barn.x,h.barn.z0)+2.2,h.barn.z0+h.barn.step*(h.barn.n-1)/2,9],[h.house.x,H(h.house.x,h.house.z)+2.9,h.house.z+6.2,9]]};
}
const row=(h,H,name)=>{const {x,z0,step,n}=h.barn,z=z0+step*(n-1)/2;return{n,st:step,x,z,y:H(x,z),ry:-Math.PI/2,name};};
