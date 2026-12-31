/* Windfall Orchard: a stone farmhouse under thatch, a stable for eight with a hayloft, a drive up the hill between apple trees.
   The house looks along +z of its own frame; so does the stable. Every step is a slice of work (assets/in-steps.mjs). */
/** the stable: n stalls in a row along x, the middle of the row at (x,y,z), its doors looking along +z turned by ry */
export function* stable(X,{n,st,x,y,z,ry,name}){
 const {Part,wall,quoins,planks,sheet,halfDoor,lantern,turned,hash,soft,PI}=X;
 const L=n*st+.5,b=new Part(name),E=3.02,F=1.42,B=-2.15,R=2.75;b.at(x,y,z,ry);
  const zc=(F+B)/2,half=(F-B)/2+.62,brow=s=>Math.abs(s)<2.5?1.62*Math.cos(s/2.5*PI/2)**2:0;
  wall(b,{w:L,h:E,t:.40,z:B,ry:PI,holes:[]});for(const s of[-1,1])wall(b,{w:F-B,h:E,t:.40,x:s*(L/2-.2),z:zc,ry:s*PI/2});b.box(L+.12,.22,F-B+.55,'darkstone',0,-.07,zc,null,.03);yield;
  for(let i=0;i<=n;i++){const x=(i-n/2)*st;b.put(new X.T.BoxGeometry(.52,2.52,.46),'stone',x,1.26,F,null,'level');quoins(b,x+.27,F+.24,0,2.5,{a:.42,c:.26,d:.3,proud:.03});b.box(.66,.14,.58,'trim',x,2.55,F,null,.02);b.solid(.52,2.6,.46,x,0,F);}
  for(let i=0;i<n;i++){const x=(i-(n-1)/2)*st;b.box(st-.1,.30,.30,'beam',x,2.76,F);for(const q of[-1,1])b.beam([x+q*(st/2-.27),2.12,F],[x+q*(st/2-.72),2.62,F],.12,.14,'beam');halfDoor(b,{x,z:F-.02,w:st-.58,mat:'green',trim:'cream'});}
  yield;
  for(let i=1;i<n;i++){const x=(i-n/2)*st;planks(b,F-B-.5,1.55,.06,'oak',x,.80,zc,{lie:true,pitch:.2,ry:PI/2});b.box(.12,.10,F-B-.5,'beam',x,1.62,zc);b.solid(.1,1.6,F-B-.5,x,0,zc);}
  for(let i=0;i<n;i++){const x=(i-(n-1)/2)*st;b.box(st-.2,.10,F-B-.3,'straw',x,.05,zc,null,.03);for(let k=0;k<7;k++)b.ball(.34+.2*hash(k,i),.07,.28+.14*hash(k,i+3),'straw',x+(hash(k,i+7)-.5)*2.3,.10,zc+(hash(k,i+9)-.5)*2.6,[0,k,0],9);
   if(i%2)b.box(.9,.42,.36,'oak',x-.7,1.1,B+.42,null,.02);for(let k=0;k<6;k++)b.box(.028,.56,.028,'iron',x+.55+k*.12,1.62,B+.44,[.22,0,0],0);b.box(.74,.05,.05,'iron',x+.85,1.88,B+.50,null,0);b.ball(.34,.24,.13,'straw',x+.85,1.66,B+.36,null,9);}
  yield;
  /* above: clay between the timbers, the hayloft with its beam and hook in the middle */
  {const top=[];for(let i=0;i<=40;i++){const s=L/2-L*i/40;top.push([s,.34+brow(s)]);}wall(b,{w:L,h:.3,t:.22,mat:'plaster',y:2.88,z:F-.04,top,holes:[{x:0,y:.26,w:1.5,h:1.22}],solid:false});
   planks(b,1.5,1.22,.05,'green',0,3.75,F+.02,{pitch:.17});b.box(1.72,.12,.16,'beam',0,4.42,F+.06);for(const q of[-1,1]){b.box(.13,1.36,.16,'beam',q*.80,3.76,F+.06);b.box(.46,.045,.014,'iron',q*.46,3.45,F+.055,null,0);b.box(.46,.045,.014,'iron',q*.46,4.1,F+.055,null,0);}b.box(1.72,.11,.18,'beam',0,3.10,F+.06);
   b.beam([0,4.62,F-.4],[0,4.62,F+1.15],.15,.17,'beam');b.tube([[0,4.52,F+1.0],[0,4.1,F+1.0],[.0,3.72,F+1.0]],.016,'cloth');b.put(new X.T.TorusGeometry(.07,.016,6,14,4.6),'iron',0,3.64,F+1.0);}
  for(const s of[-1,1])turned(b,s*(L/2-.12),E-.02,zc,s*PI/2,()=>{const w=(F-B)/2,g=R*.80;wall(b,{w:w*2,h:0,t:.2,mat:'plaster',top:[[0,g]],holes:[],solid:false});b.box(w*2+.1,.22,.22,'beam',0,.05,.06);b.box(.15,g,.12,'beam',0,g/2,.09);for(const q of[-1,1]){b.beam([q*w,.1,.09],[0,g,.09],.18,.13,'beam');b.beam([q*.08,.7,.085],[q*.9,.16,.085],.11,.10,'beam');}});yield;
  sheet(b,{len:L+.7,half,rise:R,y:E-.34,z:zc,thick:.36,ns:96,nu:22,lift:(s,u)=>(u>0?brow(s)*soft(.06,.70,u):0)+.016*X.wave(s*1.7,u*5),edge:s=>.03*Math.sin(s*1.3),round:.07});yield;
  {const y=E-.34+R;sheet(b,{len:L+.8,half:.55,rise:.60,y:y-.545,z:zc,thick:.12,mat:'ridge',ns:90,nu:10,round:.22,edge:s=>.07*Math.abs(Math.sin(s*PI/1.18)),k:.8});b.box(.05,.85,.05,'iron',0,y+.42,zc,null,0);b.box(.92,.03,.03,'iron',0,y+.62,zc,null,0);for(const q of[-.46,.46])b.ball(.045,.045,.045,'brass',q,y+.62,zc,null,8);horse(b,0,y+.98,zc,X);}
  for(const i of[0,2,6,8].filter(i=>i<=n))lantern(b,(i-n/2)*st,2.02,F+.52,1.05,[0,.27]);
  for(const [i,k]of[[1,.9],[3.98,1],[5,.9]].filter(q=>q[0]<n)){b.lathe([[0,.02],[.13,.02],[.165,.30],[.15,.30],[.12,.05]],'iron',(i-n/2)*st+.02,0,F+.52,14);}
  b.solid(L,R*.7,2.2,0,E,zc);return yield* b.finish();}
export function* build(X,h){
 const {Part,wall,quoins,planks,sheet,door,halfDoor,lantern,chimney,fence,lowWall,ground,words,turned,H,hash,soft,PI}=X,groups=[],smoke=[];
 /* ================= the house ================= */
 {const b=new Part('Windfall Orchard | house'),y0=H(h.house.x,h.house.z)-.02,L=10.6,D=6.4,E=2.95,R=3.65,wz=D/2-.21;b.at(h.house.x,y0,h.house.z,h.house.turn);
  /* the thatch lifts like a brow over the two upper windows */
  const brow=s=>[-2.75,2.75].reduce((v,c)=>{const q=Math.abs(s-c);return v+(q<1.62?1.32*Math.cos(q/1.62*PI/2)**2:0);},0),lift=(s,u)=>u>0?brow(s)*soft(.10,.74,u):0;
  const top=[];for(let i=0;i<=48;i++){const s=L/2-L*i/48;top.push([s,E+brow(s)]);}
  wall(b,{w:L,h:E,t:.42,top,z:wz,holes:[{x:0,y:0,w:1.12,h:2.18},{x:-3.55,y:.95,w:1.15,h:1.2},{x:-1.85,y:.95,w:1.0,h:1.2},{x:1.95,y:.95,w:1.0,h:1.2},{x:3.65,y:.95,w:1.15,h:1.2},{x:-2.75,y:3.02,w:.95,h:.82},{x:2.75,y:3.02,w:.95,h:.82}]});yield;
  wall(b,{w:L,h:E,t:.42,z:-wz,ry:PI,holes:[{x:-3.4,y:1,w:1.1,h:1.1},{x:0,y:1,w:1.1,h:1.1},{x:3.1,y:1,w:1.1,h:1.1}]});
  for(const s of[-1,1])wall(b,{w:D-.8,h:E,t:.42,x:s*(L/2-.21),ry:s*PI/2,holes:s<0?[{x:.3,y:.95,w:1.1,h:1.2}]:[]});
  for(const s of[-1,1])for(const z of[-1,1])quoins(b,s*(L/2+.02),z*(D/2+.02),0,E-.04,{sx:s,sz:z});
  b.box(L+.16,.30,D+.16,'darkstone',0,.02,0,null,.03);yield;
  /* the gables: clay and dark oak above the stone */
  for(const s of[-1,1])turned(b,s*(L/2-.12),E,0,s*PI/2,()=>{const w=D/2-.06,g=R*.93;wall(b,{w:D-.12,h:0,t:.20,mat:'plaster',top:[[0,g]],holes:[{x:0,y:.42,w:.9,h:.95}],solid:false});
   b.box(D-.02,.24,.22,'beam',0,.06,.07);const at=y=>w*(1-y/g);b.box(at(1.62)*2,.17,.13,'beam',0,1.62,.09);b.box(.17,g-1.7,.13,'beam',0,1.7+(g-1.7)/2,.09);
   for(const q of[-1,1]){b.box(.16,1.45,.13,'beam',q*.62,.86,.09);b.box(.15,.86,.12,'beam',q*1.72,.60,.09);b.beam([q*(w-.05),.12,.09],[0,g-.02,.09],.20,.14,'beam');b.beam([q*2.42,.16,.085],[q*1.80,1.0,.085],.12,.10,'beam');b.beam([q*.10,1.75,.085],[q*.72,2.35,.085],.11,.10,'beam');}
   X.window(b,{x:0,y:.42,z:.12,w:.9,h:.95,t:.2,frame:'cream',sill:'beam',across:1,down:1});});yield;
  /* roof */
  sheet(b,{len:L+.75,half:D/2+.52,rise:R+.60,y:E-.10,thick:.40,ns:64,nu:26,lift:(s,u)=>lift(s,u)+.018*X.wave(s*2.1,u*6),edge:(s)=>.03*Math.sin(s*1.9),round:.06});yield;
  {const y=E-.10+R+.60;sheet(b,{len:L+.85,half:.62,rise:.56,y:y-.50,thick:.13,mat:'ridge',ns:44,nu:10,round:.22,edge:s=>.075*Math.abs(Math.sin(s*PI/1.18)),k:.8});for(const q of[-1,1])for(const v of[.24,.42])b.beam([-(L+.8)/2,y+.03-v*.98,q*(v+.05)],[(L+.8)/2,y+.03-v*.98,q*(v+.05)],.035,.03,'beam');}yield;
  const f={frame:'cream',shutter:'green',across:1,down:2};for(const [x,w]of[[-3.55,1.15],[3.65,1.15]])X.window(b,{x,y:.95,z:D/2,w,h:1.2,t:.42,...f,box:'beam',open:2.86});for(const x of[-1.85,1.95])X.window(b,{x,y:.95,z:D/2,w:1.0,h:1.2,t:.42,frame:'cream',box:'beam'});yield;
  for(const x of[-2.75,2.75])X.window(b,{x,y:3.02,z:D/2,w:.95,h:.82,t:.42,frame:'cream',down:1});for(const x of[-3.4,0,3.1])X.window(b,{x:-x,y:1,z:-D/2,ry:PI,w:1.1,h:1.1,t:.42,frame:'cream',down:1});X.window(b,{x:-L/2,y:.95,z:.3,ry:-PI/2,w:1.1,h:1.2,t:.42,frame:'cream',shutter:'green',open:2.86});yield;
  /* the door under its own little roof */
  door(b,{x:0,z:D/2,w:1.12,h:2.18,t:.42,mat:'green',glass:true});for(const q of[-1,1]){b.box(.17,2.36,.17,'beam',q*1.05,1.16,D/2+1.35);b.box(.30,.16,.30,'trim',q*1.05,.03,D/2+1.35);b.beam([q*1.05,1.72,D/2+1.35],[q*.55,2.3,D/2+1.35],.09,.09,'beam');b.box(.13,.16,1.5,'beam',q*1.05,2.40,D/2+.72);b.box(.07,.5,1.02,'beam',q*1.05,.72,D/2+.70);b.solid(.2,2.3,.2,q*1.05,0,D/2+1.35);}b.box(2.42,.18,.17,'beam',0,2.42,D/2+1.36);
  sheet(b,{len:1.95,half:1.42,rise:1.12,y:2.40,z:D/2+.78,thick:.22,ns:12,nu:14,ry:PI/2,round:.08});b.box(2.5,.10,1.6,'darkstone',0,-.02,D/2+.85,null,.03);lantern(b,.0,1.98,D/2+1.2,.9);yield;
  smoke.push(place(h.house,y0,chimney(b,L/2-.62,-.55,E+.6,E+R+1.75,{w:1.05,d:.86,pots:2})));b.put(new X.T.BoxGeometry(.75,E+1.4,1.5),'stone',L/2+.24,(E+1.4)/2-.05,-.55,null,'level');b.solid(.8,3,1.5,L/2+.24,0,-.55);
  /* a bench by the wall, a barrel for the rain, boots that dry */
  b.prop('bench',-2.7,0,D/2+.62,0,.95);b.scan('wine_barrel_01',{height:.95,x:L/2-.55,z:D/2+.45});b.solid(.6,.95,.6,L/2-.55,0,D/2+.45);b.scan('planter_box_01',{width:1.0,x:2.05,z:D/2+.62});b.scan('flower_gazania',{height:.45,x:1.85,y:.30,z:D/2+.62});b.scan('flower_gazania',{height:.42,x:2.25,y:.30,z:D/2+.62,ry:2});
   b.solid(L,R*.72,D*.55,0,E+.1,0);groups.push(yield* b.finish());}
 /* ================= the stable ================= */
 groups.push(yield* stable(X,row(h,H,'Windfall Orchard | stable')));
 /* ================= the yard ================= */
 {const b=new Part('Windfall Orchard | yard'),g=h.gate,p=h.pasture;
  lowWall(b,[[177.2,39.0],[187.6,38.2]],{h:.92});lowWall(b,[[192.4,38.2],[201.6,39.0]],{h:.92});yield;
  /* the gate at the top of the drive, with a thatched cap */
  {const y=H(g.x,g.z);b.at(g.x,y,g.z,g.turn);for(const q of[-1,1]){b.box(.62,1.02,.62,'stone',q*2.05,.50,0,null,0);b.box(.76,.12,.76,'trim',q*2.05,1.04,0,null,.03);b.box(.24,3.7,.24,'beam',q*2.05,2.91,0);b.beam([q*2.05,3.8,0],[q*1.25,4.6,0],.13,.15,'beam');for(const z of[-1,1])b.beam([q*2.05,4.15,0],[q*2.05,4.72,z*.72],.10,.11,'beam');b.box(.16,.17,1.75,'beam',q*2.05,4.76,0);b.solid(.62,4,.62,q*2.05,0,0);}
   b.box(4.9,.26,.22,'beam',0,4.66,0);b.box(2.9,.52,.07,'oak',0,4.16,.02,null,.02);for(const q of[-1.15,1.15])for(const z of[.0])b.box(.02,.20,.02,'iron',q,4.48,z,null,0);
   sheet(b,{len:5.4,half:1.28,rise:1.0,y:4.72,thick:.26,ns:26,nu:16,round:.09,edge:s=>.03*Math.sin(s*2.3)});sheet(b,{len:5.5,half:.42,rise:.40,y:5.37,thick:.10,mat:'ridge',ns:26,nu:8,round:.25,edge:s=>.05*Math.abs(Math.sin(s*3)),k:.8});
   words(b,'Windfall Orchard',2.7,.42,0,4.16,.06);words(b,'Windfall Orchard',2.7,.42,0,4.16,-.02,PI);lantern(b,-1.55,4.12,0,.9);lantern(b,1.55,4.12,0,.9);
   /* one half of the gate stands open */
   for(const q of[-1,1])turned(b,q*1.70,0,.05,q<0?-1.95:-(PI-1.95),()=>{for(const v of[.30,.62,.94,1.22])b.box(1.62,.09,.045,'cream',.84,v,0,null,.01);for(const v of[.06,.84,1.62])b.box(.10,1.16,.06,'cream',v,.74,0,null,.012);b.beam([.06,.32,.035],[1.6,1.2,.035],.08,.03,'cream');});}b.at();yield;
  /* where the horses graze */
  const m=(p.z1+p.z2)/2;fence(b,[[p.x1,m-1.9],[p.x1,p.z1],[p.x2,p.z1],[p.x2,p.z2],[p.x1,p.z2],[p.x1,m+1.9]]);yield;
  fence(b,[[177.0,39.2],[167.4,44.5],[166.8,48.2]]);fence(b,[[167.2,60.2],[168.0,66.6],[186.6,67.6]]);fence(b,[[190.0,67.6],[201.8,67.4]]);yield;
  /* things that stand about on a farm */
  const at=(x,z)=>[x,H(x,z),z],put=(t,x,z,ry,k)=>{const [a,y,c]=at(x,z);return b.prop(t,a,y,c,ry,k);};
  put('well',185.6,60.2,.4,1);put('beehive',180.6,64.4,.2,1);put('beehive',182.3,65.1,-.1,1);put('beehive',184.0,65.3,.1,1);put('trough',p.x1+1.6,m-6,PI/2,1);put('haybale',p.x2-2.2,m+7,.5,1);
  /* the cart with the apple harvest */
  {const [x,y,z]=at(197.6,43.4);b.at(x,y,z,.55);b.put(new X.T.BoxGeometry(1.25,.06,2.3),'oak',0,.80,0);for(const q of[-1,1]){for(const v of[1.0,1.22])b.box(.045,.15,2.3,'oak',q*.64,v,0);wheel(b,q*.80,.52,.1,X);b.beam([q*.30,.72,1.1],[q*.42,.42,3.0],.07,.08,'oak');}for(const z1 of[-1.12,1.12])b.box(1.28,.36,.05,'oak',0,1.08,z1);b.box(1.7,.09,.09,'iron',0,.52,.1);b.solid(1.7,1.3,2.4,0,0,0);
   for(let i=0;i<90;i++){const u=hash(i,1)-.5,v=hash(i,2)-.5;b.ball(.062,.056,.062,i%5===1?'pear':'apple',u*1.12,.90+.30*(1-Math.abs(u)*1.3)*(1-Math.abs(v)*1.2)*(.6+.4*hash(i,4)),v*2.1,[i,0,i*.7],7);}}yield;
  /* baskets and ladders under the trees */
  for(const [x,z,t]of[[181.5,71.6,.3],[201.0,71.0,2],[190.6,70.2,4]]){const [a,y,c]=at(x,z);b.at(a,y,c,t);b.lathe([[0,.02],[.20,.02],[.27,.30],[.25,.30],[.18,.05]],'ridge',0,0,0,16);for(let i=0;i<16;i++)b.ball(.055,.050,.055,i%4?'apple':'pear',(hash(i,8)-.5)*.34,.27+.05*hash(i,6),(hash(i,5)-.5)*.34,null,7);}
  {const [x,y,z]=at(184.6,71.4);b.at(x,y,z,.4);for(const q of[-1,1])b.beam([q*.26,0,0],[q*.17,3.1,1.15],.055,.05,'oak');for(let i=1;i<9;i++){const t=i/9;b.beam([-(.26-.09*t),3.1*t,1.15*t],[.26-.09*t,3.1*t,1.15*t],.035,.035,'oak');}}
  /* stacked logs against the stable's end wall and a mounting stone by the first door */
  {const [x,y,z]=at(201.2,60.6);b.at(x,y,z);b.box(.95,.24,.62,'trim',0,.10,0,null,.04);b.box(.95,.24,.32,'trim',0,.33,-.16,null,.04);}
  b.at();groups.push(yield* b.finish());}
 /* ================= gravel ================= */
 const d=(x,z,x0,z0,x1,z1)=>Math.hypot(Math.max(x0-x,0,x-x1),Math.max(z0-z,0,z-z1));
 const lawn=(x,z)=>Math.hypot((x-190.5)/8.2,(z-54)/6.6),worn=(x,z)=>.22*Math.sin(x*.9+z*.4)+.16*Math.sin(z*1.3-x*.5);
 const yard=ground({x0:174,z0:36,x1:210,z1:69,step:.75,name:'gravel yard',map:'dry-ground/sandy_gravel_02_diff_1k.jpg',k:2.4,color:'#d8c9ad',gain:1.5,own:.35,shape:(x,z)=>{const q=d(x,z,178.5,41,203.4,65)+worn(x,z)*1.1,r=lawn(x,z)+worn(x,z)*.12,e=1-soft(.5,2.2,q),door=1-soft(.5,1.5,d(x,z,175,52.4,180,55.6)+worn(x,z));return Math.max(e*soft(.88,1.08,r),door)*.94;}});yield;
 const drive=ground({x0:185,z0:4,x1:195,z1:42,step:.75,name:'gravel drive',map:'dry-ground/sandy_gravel_02_diff_1k.jpg',k:2.4,color:'#d8c9ad',gain:1.5,own:.35,shape:(x,z)=>(1-soft(1.3,2.5,Math.abs(x-190)+worn(x,z)))*.92*soft(4,9,z)*(1-soft(39.5,41.5,z))});
 return{groups,ground:[yard,drive],smoke,lamps:[[...place(h.house,H(h.house.x,h.house.z),[.0,2.2,5.1]),9],[h.barn.x-2.7,H(h.barn.x-2.7,h.barn.z0+11)+2.2,h.barn.z0+h.barn.step*(h.barn.n-1)/2,9],[...place(h.gate,H(h.gate.x,h.gate.z),[0,3.9,.9]),7]]};
}
/* a point of a building, told in the land's own places */
const place=(at,y0,[x,y,z])=>{const c=Math.cos(at.turn),s=Math.sin(at.turn);return[at.x+x*c+z*s,y0+y,at.z-x*s+z*c];};
function wheel(b,x,y,z,X){const {T,PI}=X;b.put(new T.TorusGeometry(.47,.035,6,26),'oak',x,y,z,[0,PI/2,0]);b.put(new T.TorusGeometry(.505,.014,5,26),'iron',x,y,z,[0,PI/2,0]);for(let i=0;i<10;i++){const a=i*PI/5;b.beam([x,y+Math.cos(a)*.06,z+Math.sin(a)*.06],[x,y+Math.cos(a)*.45,z+Math.sin(a)*.45],.035,.045,'oak');}b.cyl(.075,.085,.17,'oak',x,y,z,[0,0,PI/2],12);}
/* the iron horse on the roof turns its nose to the west */
function horse(b,x,y,z,{T}){const s=new T.Shape(),p=[[-.40,-.30],[-.34,-.30],[-.30,-.10],[-.16,-.02],[.06,-.04],[.20,-.12],[.34,-.02],[.40,-.05],[.30,-.20],[.20,-.18],[.30,.02],[.34,.16],[.44,.12],[.50,.17],[.42,.29],[.32,.36],[.30,.31],[.22,.26],[.12,.13],[-.10,.10],[-.28,.12],[-.36,.08],[-.46,-.08],[-.44,.02],[-.40,.10],[-.34,.08]];p.forEach((q,i)=>i?s.lineTo(...q):s.moveTo(...q));const g=new T.ExtrudeGeometry(s,{depth:.02,bevelEnabled:false});b.put(g,'iron',x,y,z);}
const row=(h,H,name)=>{const {x,z0,step,n}=h.barn,z=z0+step*(n-1)/2;return{n,st:step,x,z,y:H(x,z),ry:-Math.PI/2,name};};
