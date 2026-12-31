/* Loon Lake Shore: a lake house of lapped boards the colour of mist, with a deep porch that looks over the water, and a white stable for
   eight under split shingles. The house looks along +z of its own frame; so does the stable. Every step is a slice of work (assets/in-steps.mjs). */
import {createTimber} from './timber.js?v=2';
/** the stable: n stalls in a row along x, the middle of the row at (x,y,z), its doors looking along +z turned by ry */
export function* stable(X,{n,st,x,y,z,ry,name,paint=['white','navy'],vane=true}){
 const {T,Part,wall,planks,halfDoor,lantern,turned,hash,PI}=X,TB=createTimber(X),{mat,boards,clad,casing,gable,shingles,cupola}=TB,WHITE=mat('white'),NAVY=mat(paint[1]);
 const L=n*st+.5,b=new Part(name),E=3.12,F=1.42,B=-1.95,R=2.05,zc=(F+B)/2,half=(F-B)/2+.62;b.at(x,y,z,ry);
  b.put(new T.BoxGeometry(L+.1,.8,F-B+.2),'darkstone',0,-.32,zc,null,'level');yield;
  clad(b,{w:L,h:E,t:.18,z:B,ry:PI,color:paint[0],holes:Array.from({length:n},(_,i)=>({x:(i-(n-1)/2)*st,y:1.7,w:.9,h:.62})),seed:3});yield;
  for(let i=0;i<n;i++){const x=(i-(n-1)/2)*st;casing(b,{x:x,y:1.7,z:B-.10,ry:PI,w:.9,h:.62});X.window(b,{x,y:1.7,z:B-.09,ry:PI,w:.9,h:.62,t:.18,frame:WHITE,sill:null,down:0,across:2});}yield;
  for(const s of[-1,1]){clad(b,{w:F-B,h:E,t:.18,x:s*(L/2-.09),z:zc,ry:s*PI/2,color:paint[0],holes:[{x:-s*.25,y:1.25,w:1.0,h:1.05}],seed:5+s});casing(b,{x:s*(L/2+.02),y:1.25,z:zc+.25,ry:s*PI/2,w:1.0,h:1.05});X.window(b,{x:s*L/2,y:1.25,z:zc+.25,ry:s*PI/2,w:1.0,h:1.05,t:.18,frame:WHITE,sill:null,down:1,shutter:NAVY,open:2.98});b.box(.14,E,.14,WHITE,s*(L/2-.04),E/2,B+.02,null,.01);}
  for(let i=0;i<=n;i++){const x=(i-n/2)*st;b.box(.30,2.58,.30,WHITE,x,1.29,F,null,.018);b.box(.40,.24,.40,WHITE,x,.14,F,null,.02);b.box(.38,.10,.38,WHITE,x,2.50,F,null,.02);b.solid(.32,2.6,.32,x,0,F);}
  for(let i=0;i<n;i++){const x=(i-(n-1)/2)*st;for(const q of[-1,1])b.beam([x+q*(st/2-.16),2.02,F],[x+q*(st/2-.66),2.60,F],.10,.12,WHITE);halfDoor(b,{x,z:F-.02,w:st-.36,mat:NAVY,trim:WHITE});b.box(.72,.17,.03,'oak',x,2.76,F+.17,null,.01);}yield;
  b.box(L+.05,.30,.26,WHITE,0,2.76,F,null,.012);boards(b,{w:L,h:E-2.86,x:0,y:2.90,z:F+.08,color:paint[0],seed:9});b.box(L,E-2.8,.12,'cream',0,(E+2.86)/2,F,null,0);
  for(let i=1;i<n;i++){const x=(i-n/2)*st;planks(b,F-B-.35,1.55,.06,'honey',x,.80,zc,{lie:true,pitch:.2,ry:PI/2});b.box(.12,.10,F-B-.35,WHITE,x,1.62,zc);for(let k=0;k<9;k++)b.box(.022,.52,.022,'iron',x,1.92,B+.45+k*.32,null,0);b.box(.07,.06,F-B-.4,WHITE,x,2.20,zc,null,.008);b.solid(.1,1.6,F-B-.4,x,0,zc);}yield;
  for(let i=0;i<n;i++){const x=(i-(n-1)/2)*st;b.box(st-.2,.10,F-B-.3,'straw',x,.05,zc,null,.03);for(let k=0;k<7;k++)b.ball(.34+.2*hash(k,i),.07,.28+.14*hash(k,i+3),'straw',x+(hash(k,i+7)-.5)*2.3,.10,zc+(hash(k,i+9)-.5)*2.4,[0,k,0],9);
   if(i%2)b.box(.9,.42,.36,'oak',x-.7,1.1,B+.32,null,.02);for(let k=0;k<6;k++)b.box(.028,.56,.028,'iron',x+.55+k*.12,1.62,B+.36,[.22,0,0],0);b.box(.74,.05,.05,'iron',x+.85,1.88,B+.42,null,0);b.ball(.34,.24,.13,'straw',x+.85,1.66,B+.28,null,9);}yield;
  /* gables with shingles, a cross gable over the middle with the doors of the hayloft */
  for(const s of[-1,1]){const g=R*.93,w=(F-B)/2;wall(b,{w:w*2,h:0,t:.16,mat:'cream',x:s*(L/2-.09),y:E,z:zc,ry:s*PI/2,top:[[0,g]],holes:[],solid:false});turned(b,s*(L/2+.012),E,zc,s*PI/2,()=>{const k=Math.round(g/.17);for(let i=0;i<k;i++){const v=i*g/k,q=w*(1-v/g);if(q>.12)shingles(b,{len:q*2,run:.012,drop:g/k+.02,y:v+g/k,row:.4,pitch:.15,seed:i*3+s+50});}b.box(w*2+.05,.24,.06,WHITE,0,.0,.03,null,.008);if(R>1.8){b.put(new T.TorusGeometry(.25,.045,8,28),WHITE,0,.86,.055);b.cyl(.23,.23,.02,'soot',0,.86,.045,[PI/2,0,0],22);for(let i=0;i<4;i++)b.box(.40-.05*Math.abs(i-1.5),.018,.05,WHITE,0,.74+i*.08,.06,[.6,0,0],0);}});}yield;
  gable(b,{len:L+.6,half,rise:R+.36,y:E-.30,z:zc,seed:40});yield;
  {const w=4.2,g=1.55,hi=.62,y=E-.12,z=F-.02;wall(b,{w,h:hi,t:.16,mat:'cream',y,z,top:[[w/2,hi-.13],[0,hi+g-.13],[-w/2,hi-.13]],holes:[],solid:false});boards(b,{w,h:hi+g-.13,y,z:z+.081,color:paint[0],holes:[{x:0,y:.22,w:1.5,h:1.12}],wide:v=>v<hi-.13?w/2:w/2*(1-(v-hi+.13)/g),seed:17});for(const s of[-1,1])boards(b,{w:1.9,h:hi-.09,x:s*w/2,y,z:z-.95,ry:s*PI/2,color:paint[0],seed:19+s});
   for(const s of[-1,1])b.box(.13,hi,.13,WHITE,s*(w/2-.02),y+hi/2,z+.04,null,.01);turned(b,0,0,z-.525,PI/2,()=>gable(b,{len:2.24,half:w/2+.34,rise:g+.29,y:y+hi-.28,seed:44}));
   planks(b,1.5,1.12,.05,NAVY,0,y+.78,z+.10,{pitch:.19});casing(b,{x:0,y:y+.22,z:z+.085,w:1.5,h:1.12});b.box(.05,1.08,.03,WHITE,0,y+.78,z+.14,null,0);for(const q of[-1,1]){b.beam([q*.05,y+.31,z+.14],[q*.70,y+1.26,z+.14],.07,.025,WHITE);for(const v of[.46,1.12])b.box(.40,.045,.014,'iron',q*.50,y+v,z+.15,null,0);}
   b.beam([0,y+1.70,z-.3],[0,y+1.70,z+.62],.12,.14,WHITE);b.tube([[0,y+1.63,z+.54],[0,y+1.3,z+.54],[0,y+.98,z+.54]],.015,'cloth');b.put(new T.TorusGeometry(.07,.016,6,14,4.6),'iron',0,y+.90,z+.54);}yield;
  {const top=cupola(b,0,E+R-.05,zc-.45,{w:1.12,h:.86});if(vane)loon(b,top[0],top[1]-.08,top[2],X);}
  for(const i of(n>4?[1,3,5,7]:[0,2]).filter(i=>i<=n))lantern(b,(i-n/2)*st,1.98,F+.44,1.0,[0,.27]);
  for(const [i,k]of[[1,.9],[5,1],[6.02,.9]].filter(q=>q[0]<=n))b.lathe([[0,.02],[.13,.02],[.165,.30],[.15,.30],[.12,.05]],'iron',(i-n/2)*st+.02,0,F+.52,14);
  b.solid(L,R*.7,2.0,0,E,zc);return yield* b.finish();}
export function* build(X,h){
 const {T,Part,wall,planks,door,halfDoor,lantern,chimney,fence,ground,words,turned,H,hash,soft,PI}=X,TB=createTimber(X),{mat,boards,clad,casing,gable,shingles,cupola,post,rail,deck}=TB,groups=[],smoke=[];
 const WHITE=mat('white'),NAVY=mat('navy'),MIST=mat('mist');
 /* ================= the house ================= */
 {const b=new Part('Loon Lake Shore | house'),y0=H(h.house.x,h.house.z)+.34,L=9.6,D=6.0,E=2.95,R=2.95,PO=2.3;b.at(h.house.x,y0,h.house.z,h.house.turn);
  /* stone feet, a floor of boards that runs out onto the porch */
  b.put(new T.BoxGeometry(L-.1,.95,D-.1),'darkstone',0,-.50,0,null,'level');for(let i=0;i<5;i++)b.put(new T.BoxGeometry(.42,.95,.42),'darkstone',-L/2+.25+i*(L-.5)/4,-.52,D/2+PO-.2,null,'level');
  b.box(L+.1,.15,PO+.05,WHITE,0,-.10,D/2+PO/2,null,.01);deck(b,{w:L+.16,d:PO+.1,y:.012,z:D/2+PO/2+.02});yield;
  const wins=[-3.45,-1.75,1.75,3.45].map(x=>({x,y:.72,w:.98,h:1.42}));
  clad(b,{w:L,h:E,t:.2,z:D/2-.1,color:'mist',holes:[...wins,{x:0,y:0,w:1.12,h:2.16}]});yield;
  const back=[-3.2,-.9,2.6].map(x=>({x,y:.85,w:.98,h:1.25}));clad(b,{w:L,h:E,t:.2,z:-D/2+.1,ry:PI,color:'mist',holes:back,seed:4});yield;
  for(const s of[-1,1]){clad(b,{w:D-.02,h:E,t:.2,x:s*(L/2-.1),ry:s*PI/2,color:'mist',holes:[{x:-1.35,y:.85,w:.98,h:1.25},{x:1.35,y:.85,w:.98,h:1.25}],seed:7+s});
   const g=R-.10,w=D/2;wall(b,{w:D-.02,h:0,t:.2,mat:'cream',x:s*(L/2-.1),y:E,ry:s*PI/2,top:[[0,g]],holes:[{x:0,y:.62,w:.86,h:1.06}],solid:false});
   /* the gables wear shingles instead of boards */
   turned(b,s*(L/2+.012),E,0,s*PI/2,()=>{const n=Math.round(g/.17);for(let i=0;i<n;i++){const v=i*g/n,half=w*(1-v/g);if(half<.12)continue;const row=(a,e)=>{if(e-a>.06)shingles(b,{len:e-a,run:.012,drop:g/n+.02,x:(a+e)/2,y:v+g/n,z:0,row:.4,pitch:.15,seed:i*3+s});};v+.1>.62&&v+.06<1.70&&half>.5?(row(-half,-.45),row(.45,half)):row(-half,half);}
    b.box(D+.05,.24,.06,WHITE,0,.0,.03,null,.008);casing(b,{x:0,y:.62,z:0,w:.86,h:1.06});});yield;}
  for(const s of[-1,1])for(const z of[-1,1])b.box(.17,E,.17,WHITE,s*(L/2-.05),E/2,z*(D/2-.05),null,.01);
  /* the roof, with a wide window house in the middle of the lake side */
  gable(b,{len:L+.72,half:D/2+.46,rise:R+.42,y:E-.34,seed:2});yield;
  {const w=3.0,z=D/2-.42,g=1.34,y=E+.12,hi=1.28;wall(b,{w,h:hi,t:.16,mat:'cream',x:0,y,z,top:[[w/2,hi-.07],[0,hi+g-.07],[-w/2,hi-.07]],holes:[{x:-.62,y:.34,w:.92,h:1.12},{x:.62,y:.34,w:.92,h:1.12}],solid:false});
   boards(b,{w,h:hi+g-.07,x:0,y,z:z+.081,color:'mist',holes:[{x:0,y:.24,w:2.24,h:1.32}],wide:v=>v<hi-.07?w/2:w/2*(1-(v-hi+.07)/g),seed:11});
   for(const s of[-1,1])boards(b,{w:2.6,h:hi-.08,x:s*(w/2),y,z:z-1.25,ry:s*PI/2,color:'mist',seed:13+s});for(const s of[-1,1])b.box(.13,hi,.13,WHITE,s*(w/2-.02),y+hi/2,z+.04,null,.01);
   for(const x of[-.62,.62]){casing(b,{x,y:y+.34,z:z+.085,w:.92,h:1.12});X.window(b,{x,y:y+.34,z:z+.08,w:.92,h:1.12,t:.16,frame:WHITE,sill:null,down:1});}
   turned(b,0,0,z-1.1,PI/2,()=>gable(b,{len:3.3,half:w/2+.32,rise:g+.29,y:y+hi-.27,seed:20,x:-.15}));
   }
  yield;
  for(const o of wins){casing(b,{x:o.x,y:o.y,z:D/2+.02,w:o.w,h:o.h});X.window(b,{x:o.x,y:o.y,z:D/2,w:o.w,h:o.h,t:.2,frame:WHITE,sill:null,down:2,shutter:NAVY,open:2.98});}
  for(const o of back){casing(b,{x:-o.x,y:o.y,z:-D/2-.02,ry:PI,w:o.w,h:o.h});X.window(b,{x:-o.x,y:o.y,z:-D/2,ry:PI,w:o.w,h:o.h,t:.2,frame:WHITE,sill:null});}
  for(const s of[-1,1]){for(const q of[-1.35,1.35]){casing(b,{x:s*(L/2+.02),y:.85,z:-s*q,ry:s*PI/2,w:.98,h:1.25});X.window(b,{x:s*L/2,y:.85,z:-s*q,ry:s*PI/2,w:.98,h:1.25,t:.2,frame:WHITE,sill:null});}
   X.window(b,{x:s*(L/2),y:E+.62,z:0,ry:s*PI/2,w:.86,h:1.06,t:.2,frame:WHITE,sill:null});}yield;
  casing(b,{x:0,z:D/2+.02,w:1.12,h:2.16});door(b,{x:0,z:D/2,w:1.12,h:2.16,t:.2,mat:NAVY,frame:null,glass:true,step:false});
  /* the porch: turned posts, rails, a low roof of its own, two steps down to the grass */
  {const z=D/2+PO-.16,xs=[-L/2+.12,-2.55,-.98,.98,2.55,L/2-.12],top=2.52;for(const x of xs){post(b,x,.02,z,top-.02);for(const q of[-1,1])if(Math.abs(x+q*.4)<L/2)b.beam([x+q*.07,top-.42,z],[x+q*.44,top-.04,z],.045,.09,WHITE);b.solid(.2,2.5,.2,x,0,z);}
   b.box(L+.1,.22,.15,WHITE,0,top+.09,z,null,.01);for(const s of[-1,1])b.box(.13,.20,PO-.2,WHITE,s*(L/2-.12),top+.10,D/2+PO/2-.1,null,.01);
   shingles(b,{len:L+.62,run:PO+.30,drop:.52,x:0,y:top+.86,z:D/2-.02,seed:31});b.box(L+.58,.06,PO+.36,WHITE,0,top+.50,D/2+PO/2+.10,[Math.atan2(.52,PO+.30),0,0],0);b.box(L+.62,.15,.04,WHITE,0,top+.30,D/2+PO+.27,null,.008);
   for(const [a,e]of[[0,1],[1,2],[3,4],[4,5]])rail(b,xs[a]+.08,z,xs[e]-.08,z,0);for(const s of[-1,1])rail(b,s*(L/2-.12),D/2+.05,s*(L/2-.12),z-.1,0);
   for(let i=0;i<2;i++)b.box(1.86,.10,.34,'oak',0,-.14-i*.15,D/2+PO+.16+i*.30,null,.012);b.solid(1.9,.18,.7,0,-.32,D/2+PO+.3);b.solid(L,.34,PO,0,-.34,D/2+PO/2);}yield;
  lantern(b,-.0,2.03,D/2+1.25,.95);b.box(.014,.40,.014,'iron',0,2.66,D/2+1.25,null,0);
  /* a bench to look at the water from, a rain barrel, flowers by the steps */
  b.prop('bench',-3.4,.02,D/2+.55,0,.92);b.scan('planter_box_01',{width:.95,x:1.75,y:-.30,z:D/2+PO+.42});b.scan('planter_box_01',{width:.95,x:-1.75,y:-.30,z:D/2+PO+.42});for(const s of[-1,1])for(const q of[-.24,.05,.28])b.scan('flower_gazania',{height:.42+.06*q,x:s*1.75+q,y:-.02,z:D/2+PO+.42,ry:q*9});
  b.scan('wine_barrel_01',{height:.92,x:L/2+.45,y:-.34,z:-D/2+.7});b.solid(.6,.95,.6,L/2+.45,-.3,-D/2+.7);
  /* two oars and a life ring on the wall */
  for(const q of[0,1]){const x=-L/2-.05;b.beam([x-.05,-.25,-.35-q*.22],[x-.06,2.35,-.15-q*.22],.04,.04,'honey');b.box(.025,.62,.15,'honey',x-.05,.08,-.33-q*.22,[.08,0,0],.01);}
  b.put(new T.TorusGeometry(.27,.062,9,30),WHITE,L/2+.075,1.72,0,[0,PI/2,0]);for(let i=0;i<4;i++){const a=PI/4+i*PI/2;b.put(new T.TorusGeometry(.27,.066,9,5,.36),NAVY,L/2+.075,1.72,0,[0,PI/2,a-.18]);}
  smoke.push(place(h.house,y0,chimney(b,L/2-1.5,-1.0,E+.6,E+R+1.35,{w:.92,d:.78,pots:2,mat:'darkstone'})));
  b.solid(L,R*.8,D*.55,0,E+.1,0);groups.push(yield* b.finish());}
 /* ================= the stable ================= */
 groups.push(yield* stable(X,row(h,H,'Loon Lake Shore | stable')));
 /* ================= the yard ================= */
 {const b=new Part('Loon Lake Shore | yard'),g=h.gate,p=h.pasture,white={mat:WHITE,post:WHITE,rails:[.40,.76,1.12],h:1.2};
  /* the gate: two tall white posts, a carved board on chains, the ship's bell beside it */
  {const y=H(g.x,g.z);b.at(g.x,y,g.z,g.turn);for(const q of[-1,1]){b.box(.60,.80,.60,'darkstone',q*2.1,.36,0,null,0);b.box(.72,.10,.72,'trim',q*2.1,.79,0,null,.03);b.box(.26,4.3,.26,WHITE,q*2.1,2.9,0,null,.015);b.box(.36,.09,.36,WHITE,q*2.1,5.06,0,null,.02);b.ball(.13,.13,.13,WHITE,q*2.1,5.22,0,null,14);b.beam([q*2.0,4.0,0],[q*1.35,4.62,0],.10,.12,WHITE);b.solid(.6,4.6,.6,q*2.1,0,0);}
   b.box(4.5,.22,.18,WHITE,0,4.74,0,null,.015);b.box(2.9,.50,.07,NAVY,0,4.24,0,null,.02);for(const q of[-1.2,1.2])b.box(.02,.18,.02,'iron',q,4.56,0,null,0);words(b,h.name,2.7,.40,0,4.24,.04,0,'#f4efe2');words(b,h.name,2.7,.40,0,4.24,-.04,PI,'#f4efe2');
   lantern(b,-1.62,4.22,0,.85);lantern(b,1.62,4.22,0,.85);
   for(const q of[-1,1])turned(b,q*1.80,0,.05,q<0?-1.95:-(PI-1.95),()=>{for(const v of[.30,.60,.90,1.20])b.box(1.70,.09,.045,WHITE,.88,v,0,null,.01);for(const v of[.06,.88,1.70])b.box(.10,1.14,.06,WHITE,v,.73,0,null,.012);b.beam([.06,.30,.035],[1.68,1.18,.035],.08,.03,WHITE);});}b.at();yield;
  fence(b,h.fences,white);yield;for(const run of h.more){fence(b,run,white);yield;}
  for(const run of h.rails||[])fence(b,run,{mat:WHITE,post:WHITE,rails:[.46,.92],h:1.0,gap:2.4});yield;
  const at=(x,z)=>[x,H(x,z),z],put=(t,x,z,ry,k)=>{const [a,y,c]=at(x,z);return b.prop(t,a,y,c,ry,k);};
  for(const [t,x,z,ry,k]of h.props)put(t,x,z,ry,k);
  /* the old boat lies keel up on two trestles, half painted */
  {const [x,z,ry]=h.boat,[a,y,c]=at(x,z);b.at(a,y,c,ry);for(const q of[-1.05,1.05]){b.box(1.5,.09,.10,'oak',0,.62,q,null,.01);for(const s of[-1,1])for(const f of[-1,1])b.beam([s*.52,.6,q],[s*.70,-.05,q+f*.26],.06,.06,'oak');}hull(b,.66,X,NAVY,WHITE);b.solid(1.5,1.35,3.9,0,0,0);}
  /* the bell on its post calls the horses in for supper */
  {const [x,z,ry]=h.bell,[a,y,c]=at(x,z);b.at(a,y,c,ry);b.box(.16,2.5,.16,WHITE,0,1.2,0,null,.012);b.box(.24,.07,.24,WHITE,0,2.48,0,null,.012);b.beam([0,2.22,0],[.58,2.22,0],.08,.10,WHITE);b.beam([.05,1.85,0],[.42,2.18,0],.06,.06,WHITE);b.lathe([[.02,.27],[.075,.25],[.10,.17],[.115,.08],[.155,.0],[.145,.0],[.10,.08],[.085,.17],[.0,.24]],'brass',.50,1.86,0,22);b.ball(.03,.03,.03,'iron',.50,1.88,0,null,8);b.tube([[.50,1.86,0],[.51,1.6,.01],[.50,1.35,0]],.010,'cloth');b.solid(.2,2.4,.2,0,0,0);}
  {const [x,z]=h.step,[a,y,c]=at(x,z);b.at(a,y,c);b.box(.62,.24,.95,'trim',0,.10,0,null,.04);b.box(.32,.24,.95,'trim',.16,.33,0,null,.04);b.solid(.6,.4,.95,0,0,0);}
  b.at();groups.push(yield* b.finish());}
 /* ================= sand and gravel ================= */
 const d=(x,z,[x0,z0,x1,z1])=>Math.hypot(Math.max(x0-x,0,x-x1),Math.max(z0-z,0,z-z1)),worn=(x,z)=>.22*Math.sin(x*.9+z*.4)+.16*Math.sin(z*1.3-x*.5),floor=[];
 for(const {box,on}of h.ground){floor.push(ground({x0:box[0],z0:box[1],x1:box[2],z1:box[3],step:.75,name:'lake gravel',map:'dry-ground/sandy_gravel_02_diff_1k.jpg',k:2.4,color:'#ddd3bd',gain:1.5,own:.25,shape:(x,z)=>{let v=0;for(const r of on)v=Math.max(v,1-soft(.35,1.9,d(x,z,r)+worn(x,z)));return v*.93;}}));yield;}
 const zs=h.barn.z0+h.barn.step*(h.barn.n-1)/2;
 return{groups,ground:floor,smoke,lamps:[[...place(h.house,H(h.house.x,h.house.z)+.34,[0,2.1,4.35]),9],[h.barn.x-2.7,H(h.barn.x-2.7,zs)+2.2,zs,9],[...place(h.gate,H(h.gate.x,h.gate.z),[0,3.9,.9]),7]]};
}
/* a point of a building, told in the land's own places */
const place=(at,y0,[x,y,z])=>{const c=Math.cos(at.turn),s=Math.sin(at.turn);return[at.x+x*c+z*s,y0+y,at.z-x*s+z*c];};
/* a rowing boat upside down: ribs from bow to stern, planks between them; its rim lies at height y */
function hull(b,y,{T,PI},low,high){const P=[],I=[],U=[],n=18,m=14,L=3.7;for(let i=0;i<=n;i++){const t=i/n,z=(t-.5)*L,w=.62*Math.pow(Math.sin(PI*Math.min(1,.10+t*.86)),.62)*(t<.04?.3+t*17:1),deep=.50*(.82+.18*Math.sin(PI*t)),rim=.10*Math.pow(Math.abs(t-.5)*2,2);for(let j=0;j<=m;j++){const a=PI*j/m,c=Math.cos(a),s=Math.sin(a);P.push(w*Math.sign(c)*Math.pow(Math.abs(c),.72),y-rim+deep*Math.pow(s,.78),z);U.push(t*2,j/m*.9);}}
 for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=i*(m+1)+j;I.push(a,a+1,a+m+1,a+1,a+m+2,a+m+1);}
 const part=(from,to,mat)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));const K=[];for(let i=0;i<n;i++)for(let j=0;j<m;j++){if((j>=from&&j<to)||(m-1-j>=from&&m-1-j<to))K.push(...I.slice((i*m+j)*6,(i*m+j)*6+6));}g.setIndex(K);g.computeVertexNormals();b.put(g,mat,0,0,0,null,null);};part(0,2,high);part(2,m/2+1,low);
 /* the keel runs along the bottom from bow to stern, and both ends are closed */
 for(let i=1;i<n;i++){const p=(i*(m+1)+m/2)*3,q=((i+1)*(m+1)+m/2)*3;b.beam([0,P[p+1]+.02,P[p+2]],[0,P[q+1]+.02,P[q+2]],.045,.09,high);}
 for(const i of[0,n]){const g=new T.BufferGeometry(),V=[],K=[];for(let j=0;j<=m;j++)V.push(...P.slice((i*(m+1)+j)*3,(i*(m+1)+j)*3+3));for(let j=1;j<m;j++)i?K.push(0,j,j+1):K.push(0,j+1,j);g.setAttribute('position',new T.Float32BufferAttribute(V,3));g.setAttribute('uv',new T.Float32BufferAttribute(V.filter((_,k)=>k%3<2),2));g.setIndex(K);g.computeVertexNormals();b.put(g,high,0,0,0,null,null);}
for(const s of[-1,1])b.tube(Array.from({length:9},(_,i)=>{const t=.03+.94*i/8,k=Math.round(t*n)*(m+1)+(s>0?0:m);return[P[k*3]+s*.02,P[k*3+1],P[k*3+2]];}),.028,'honey');}
/* a loon of iron swims over the roof */
function loon(b,x,y,z,{T}){const s=new T.Shape(),p=[[-.52,.02],[-.40,-.06],[-.10,-.10],[.20,-.08],[.36,.02],[.38,.16],[.35,.28],[.40,.36],[.50,.37],[.70,.33],[.50,.42],[.42,.48],[.32,.47],[.25,.40],[.23,.26],[.20,.15],[.08,.13],[-.14,.14],[-.34,.10]];p.forEach((q,i)=>i?s.lineTo(...q):s.moveTo(...q));const g=new T.ExtrudeGeometry(s,{depth:.02,bevelEnabled:false});b.put(g,'iron',x,y+.12,z);b.box(.86,.022,.022,'iron',x,y-.10,z,null,0);for(const q of[-.43,.43])b.ball(.038,.038,.038,'brass',x+q,y-.10,z,null,8);}
const row=(h,H,name)=>{const {x,z0,step,n}=h.barn,z=z0+step*(n-1)/2;return{n,st:step,x,z,y:H(x,z),ry:-Math.PI/2,name};};
