/* Barleyfold Homestead: the big red barn of the valley, ten stalls under a roof with a knee, a silo full of grain beside it, and a
   butter-coloured farmhouse with a porch round the corner. The house looks along +z of its own frame; so does the barn.
   Every step is a slice of work (assets/in-steps.mjs). */
import {createTimber} from './timber.js?v=2';
/** the barn: n stalls in a row along x, the middle of the row at (x,y,z), its doors looking along +z turned by ry */
export function* stable(X,{n,st,x,y,z,ry,name}){
 const {T,Part,wall,planks,halfDoor,lantern,turned,hash,PI}=X,TB=createTimber(X),{mat,upright,casing,gable,cupola}=TB,WHITE=mat('white'),RED=mat('barn');
 /* the outline of a roof with a knee: half its width, how high, where it bends */
 const knee=(half,R,at=.58,up=.46)=>({at,rise:up,high:q=>{const a=Math.abs(q);return a<half*at?R-(R-R*up)*a/(half*at):R*up*(1-(a-half*at)/(half*(1-at)));},wide:v=>v<R*up?half*(1-(1-at)*v/(R*up)):half*at*(1-(v-R*up)/(R*(1-up))),top:[[half*at,R*up],[0,R],[-half*at,R*up]]});
 const L=n*st+.6,b=new Part(name),E=3.0,F=1.45,B=-2.35,R=3.7,zc=(F+B)/2,half=(F-B)/2,K=knee(half,R);b.at(x,y,z,ry);
  b.put(new T.BoxGeometry(L+.12,.95,F-B+.2),'stone',0,-.38,zc,null,'level');yield;
  const back=Array.from({length:n},(_,i)=>({x:(i-(n-1)/2)*st,y:1.65,w:.92,h:.72}));wall(b,{w:L,h:E,t:.16,mat:'oak',z:B,ry:PI,holes:back});upright(b,{w:L,h:E,z:B-.082,ry:PI,color:'barn',holes:back,seed:3});yield;
  for(const o of back){casing(b,{x:-o.x,y:o.y,z:B-.085,ry:PI,w:o.w,h:o.h});X.window(b,{x:-o.x,y:o.y,z:B-.08,ry:PI,w:o.w,h:o.h,t:.16,frame:WHITE,sill:null,down:1});}yield;
  /* the two ends rise into the knee of the roof, each with a white-crossed door for the hay */
  for(const s of[-1,1]){const hole=[{x:0,y:3.5,w:1.5,h:1.5}],small=[{x:0,y:0,w:1.7,h:2.35}];wall(b,{w:F-B,h:E,t:.16,mat:'oak',x:s*(L/2-.08),z:zc,ry:s*PI/2,top:[[half,E],...K.top.map(([q,v])=>[q,v+E]),[-half,E]],holes:[...small,...hole]});
   turned(b,s*(L/2+.002),0,zc,s*PI/2,()=>{upright(b,{w:F-B,h:E+R,color:'barn',holes:[...small,...hole],high:q=>E+K.high(q),seed:7+s});b.box(F-B+.04,.17,.05,WHITE,0,E+.02,.03,null,.008);
    for(const [y,w,hh]of[[3.5,1.5,1.5],[0,1.7,2.35]]){planks(b,w,hh,.05,RED,0,y+hh/2,-.02,{pitch:.21});casing(b,{x:0,y,z:.004,w,h:hh,sill:false});for(const q of[-1,1])b.beam([q*(w/2-.10),y+.10,.02],[-q*(w/2-.10),y+hh-.10,.02],.095,.03,WHITE);for(const v of[.07,hh-.07])b.box(w,.11,.03,WHITE,0,y+v,.02,null,.006);for(const q of[-1,1])b.box(.11,hh,.03,WHITE,q*(w/2-.055),y+hh/2,.02,null,.006);}
    b.beam([0,E+R-.50,-.3],[0,E+R-.50,.95],.15,.17,WHITE);b.tube([[0,E+R-.6,.84],[0,E+1.9,.84],[0,E+1.5,.84]],.016,'cloth');b.put(new T.TorusGeometry(.075,.017,6,14,4.6),'iron',0,E+1.42,.84);
    for(const q of[-1,1])b.box(.18,E,.09,WHITE,q*(half-.07),E/2,.02,null,.008);});yield;}
  /* ten stalls to the west */
  for(let i=0;i<=n;i++){const x=(i-n/2)*st;b.box(.32,2.6,.30,WHITE,x,1.30,F,null,.018);b.put(new T.BoxGeometry(.46,.42,.44),'stone',x,.18,F,null,'level');b.solid(.34,2.6,.32,x,0,F);}
  for(let i=0;i<n;i++){const x=(i-(n-1)/2)*st;halfDoor(b,{x,z:F-.02,w:st-.40,mat:RED,trim:WHITE});for(const q of[-1,1])b.beam([x+q*(st/2-.16),2.0,F],[x+q*(st/2-.68),2.55,F],.10,.12,WHITE);}yield;
  b.box(L+.04,.26,.24,WHITE,0,2.70,F,null,.012);b.box(L,E-2.75,.12,'oak',0,(E+2.8)/2,F-.02,null,0);upright(b,{w:L,h:E-2.80,y:2.82,z:F+.045,color:'barn',seed:9});yield;
  for(let i=1;i<n;i++){const x=(i-n/2)*st;planks(b,F-B-.35,1.6,.06,'oak',x,.82,zc,{lie:true,pitch:.2,ry:PI/2});b.box(.12,.10,F-B-.35,'beam',x,1.67,zc);b.box(.12,.12,F-B-.35,'beam',x,2.72,zc);b.solid(.1,1.6,F-B-.5,x,0,zc);}yield;
  for(let i=0;i<n;i++){const x=(i-(n-1)/2)*st;b.box(st-.2,.10,F-B-.3,'straw',x,.05,zc,null,.03);for(let k=0;k<7;k++)b.ball(.34+.2*hash(k,i),.07,.28+.14*hash(k,i+3),'straw',x+(hash(k,i+7)-.5)*2.3,.10,zc+(hash(k,i+9)-.5)*2.8,[0,k,0],9);
   if(i%2)b.box(.9,.42,.36,'oak',x-.7,1.1,B+.32,null,.02);for(let k=0;k<6;k++)b.box(.028,.56,.028,'iron',x+.55+k*.12,1.62,B+.36,[.22,0,0],0);b.box(.74,.05,.05,'iron',x+.85,1.88,B+.42,null,0);b.ball(.34,.24,.13,'straw',x+.85,1.66,B+.28,null,9);}yield;
  gable(b,{len:L+.7,half:half+.46,rise:R+.50,y:E-.30,z:zc,kind:'slate',bend:{at:K.at,rise:K.rise+.03},seed:40});yield;
  for(const s of n>4?[-1,1]:[0]){const t=cupola(b,s*L*.27,E+R+.05,zc,{w:1.2,h:.98,kind:'slate'});if(s>0||n<5)rooster(b,t[0],t[1]-.06,t[2],X);yield;}
  for(const i of n>4?[1,3,5,7,9]:[0,2])lantern(b,(i-n/2)*st,1.98,F+.45,1.0,[0,.28]);
  for(const [i,k]of[[1,1],[4,1],[7.02,1]].filter(q=>q[0]<=n))b.lathe([[0,.02],[.13,.02],[.165,.30],[.15,.30],[.12,.05]],'iron',(i-n/2)*st+.02,0,F+.55,14);
  b.solid(L,R*.8,2.4,0,E,zc);return yield* b.finish();}
export function* build(X,h){
 const {T,Part,wall,planks,door,halfDoor,lantern,chimney,fence,ground,words,turned,H,hash,soft,PI,TAU}=X,TB=createTimber(X),{mat,boards,upright,clad,casing,gable,shingles,cupola,post,rail,deck}=TB,groups=[],smoke=[];
 const WHITE=mat('white'),RED=mat('barn'),LEAF=mat('leaf');
 /* ================= the barn ================= */
 groups.push(yield* stable(X,row(h,H,'Barleyfold | barn')));
 /* ================= the silo ================= */
 if(h.silo){const [x,z,r,tall]=h.silo,y=H(x,z),b=new Part('Barleyfold | silo');b.at(x,y,z,.3);b.cyl(r+.10,r+.16,.9,'stone',0,.1,0,null,28);
  /* staves of wood under hoops of iron */
  const n=34;for(let i=0;i<n;i++){const a=i*TAU/n;b.box(TAU*r/n-.004,tall,.06,'oak',Math.sin(a)*r,.5+tall/2,Math.cos(a)*r,[0,a,0],0);}b.cyl(r-.03,r-.03,tall,'soot',0,.5+tall/2,0,null,24,true);yield;
  for(let i=0;i<9;i++){const v=.75+i*(tall-.5)/8;b.put(new T.TorusGeometry(r+.035,.018,5,40),'iron',0,v,0,[PI/2,0,0]);b.box(.09,.07,.07,'iron',Math.sin(i*2.4)*(r+.05),v,Math.cos(i*2.4)*(r+.05),[0,i*2.4,0],0);}
  const top=.5+tall,hi=1.55,R=r+.30;for(let i=0;i<10;i++)turned(b,0,top+hi,0,i*TAU/10,()=>{const w=2*R*Math.tan(PI/10);shingles(b,{len:w,run:R,drop:hi,kind:'slate',row:.17,pitch:.15,seed:i+60,cutL:t=>w/2*(1-t),cutR:t=>w/2*(1-t)});});b.put(new T.ConeGeometry(R-.02,hi-.06,20,1,true),'soot',0,top+hi/2-.06,0);b.cyl(R-.05,R-.05,.10,WHITE,0,top-.01,0,null,30);b.lathe([[0,0],[.13,0],[.10,.10],[.04,.16],[.06,.24],[0,.34]],WHITE,0,top+hi-.05,0,16);yield;
  /* the ladder in its cage, and the chute that fills the sacks */
  for(const q of[-1,1])b.box(.045,tall+.5,.045,'iron',q*.21,.35+tall/2,r+.16,null,0);for(let i=0;i<Math.floor(tall/.32);i++)b.box(.42,.028,.028,'iron',0,.6+i*.32,r+.16,null,0);
  turned(b,0,0,0,1.5,()=>{b.beam([0,1.95,r-.1],[0,1.15,r+.62],.30,.22,'iron');b.box(.42,.34,.10,WHITE,0,2.05,r+.03,null,.01);});b.solid(r*1.9,tall,r*1.9,0,0,0);groups.push(yield* b.finish());}
 /* ================= the farmhouse ================= */
 {const b=new Part('Barleyfold | house'),y0=H(h.house.x,h.house.z)+.30,L=10.2,D=6.4,E=5.15,R=2.7,PO=2.0;b.at(h.house.x,y0,h.house.z,h.house.turn);
  b.put(new T.BoxGeometry(L+.04,1.0,D+.04),'stone',0,-.52,0,null,'level');b.box(L+.1,.14,PO+.05,WHITE,0,-.09,D/2+PO/2,null,.01);deck(b,{w:L+.14,d:PO+.08,y:.012,z:D/2+PO/2+.02});yield;
  const low=[-3.7,-2.0,2.0,3.7].map(x=>({x,y:.70,w:1.0,h:1.46})),up=[-3.7,-1.85,0,1.85,3.7].map(x=>({x,y:3.30,w:.94,h:1.24})),front=[...low,...up,{x:0,y:0,w:1.14,h:2.18}],rear=[-3.4,0,3.4].flatMap(x=>[{x,y:.85,w:1,h:1.26},{x,y:3.3,w:.94,h:1.24}]);
  clad(b,{w:L,h:E,t:.2,z:D/2-.1,color:'butter',holes:front});yield;clad(b,{w:L,h:E,t:.2,z:-D/2+.1,ry:PI,color:'butter',holes:rear,seed:4});yield;
  for(const s of[-1,1]){const side=[-1.5,1.5].flatMap(x=>[{x,y:.85,w:1,h:1.26},{x,y:3.3,w:.94,h:1.24}]),g=R-.08,w=D/2;clad(b,{w:D-.02,h:E,t:.2,x:s*(L/2-.1),ry:s*PI/2,color:'butter',holes:side,seed:7+s});
   wall(b,{w:D-.02,h:0,t:.2,mat:'cream',x:s*(L/2-.1),y:E,ry:s*PI/2,top:[[0,g]],holes:[],solid:false});boards(b,{w:D-.02,h:g,x:s*(L/2+.001),y:E,ry:s*PI/2,color:'butter',wide:v=>w*(1-v/g),holes:[{x:0,y:.55,w:.74,h:.92}],seed:17+s});
   for(const o of side){casing(b,{x:s*(L/2+.02),y:o.y,z:-s*o.x,ry:s*PI/2,w:o.w,h:o.h});X.window(b,{x:s*L/2,y:o.y,z:-s*o.x,ry:s*PI/2,w:o.w,h:o.h,t:.2,frame:WHITE,sill:null});}
   casing(b,{x:s*(L/2+.02),y:E+.55,z:0,ry:s*PI/2,w:.74,h:.92});turned(b,s*(L/2+.015),E+.55,0,s*PI/2,()=>{for(let i=0;i<8;i++)b.box(.72,.02,.09,WHITE,0,.07+i*.112,0,[.6,0,0],0);b.box(.74,.92,.02,'soot',0,.46,-.012,null,0);});yield;}
  for(const s of[-1,1])for(const z of[-1,1])b.box(.18,E,.18,WHITE,s*(L/2-.05),E/2,z*(D/2-.05),null,.01);b.box(L+.12,.20,.10,WHITE,0,E-.02,D/2+.03,null,.01);b.box(L+.12,.20,.10,WHITE,0,E-.02,-D/2-.03,null,.01);
  gable(b,{len:L+.84,half:D/2+.48,rise:R+.40,y:E-.28,seed:2});yield;
  for(const o of[...low,...up]){casing(b,{x:o.x,y:o.y,z:D/2+.02,w:o.w,h:o.h});X.window(b,{x:o.x,y:o.y,z:D/2,w:o.w,h:o.h,t:.2,frame:WHITE,sill:null,down:o.y>1?1:2,shutter:o.x?LEAF:null,open:2.98});}yield;
  for(const o of rear){casing(b,{x:-o.x,y:o.y,z:-D/2-.02,ry:PI,w:o.w,h:o.h});X.window(b,{x:-o.x,y:o.y,z:-D/2,ry:PI,w:o.w,h:o.h,t:.2,frame:WHITE,sill:null});}
  casing(b,{x:0,z:D/2+.02,w:1.14,h:2.18});door(b,{x:0,z:D/2,w:1.14,h:2.18,t:.2,mat:LEAF,frame:null,glass:true,step:false});yield;
  {const z=D/2+PO-.16,xs=[-L/2+.12,-2.85,-1.0,1.0,2.85,L/2-.12],top=2.58;for(const x of xs){post(b,x,.02,z,top-.02);for(const q of[-1,1])if(Math.abs(x+q*.4)<L/2)b.beam([x+q*.07,top-.42,z],[x+q*.44,top-.04,z],.045,.09,WHITE);b.solid(.2,2.5,.2,x,0,z);}
   b.box(L+.1,.22,.15,WHITE,0,top+.09,z,null,.01);for(const s of[-1,1])b.box(.13,.20,PO-.2,WHITE,s*(L/2-.12),top+.10,D/2+PO/2-.1,null,.01);
   shingles(b,{len:L+.62,run:PO+.28,drop:.50,x:0,y:top+.84,z:D/2-.02,seed:31});b.box(L+.58,.06,PO+.34,WHITE,0,top+.49,D/2+PO/2+.09,[Math.atan2(.50,PO+.28),0,0],0);b.box(L+.62,.15,.04,WHITE,0,top+.30,D/2+PO+.25,null,.008);
   for(const [a,e]of[[0,1],[1,2],[3,4],[4,5]])rail(b,xs[a]+.08,z,xs[e]-.08,z,0);for(const s of[-1,1])rail(b,s*(L/2-.12),D/2+.05,s*(L/2-.12),z-.1,0);
   for(let i=0;i<2;i++)b.box(1.86,.10,.34,'oak',0,-.13-i*.14,D/2+PO+.16+i*.30,null,.012);b.solid(1.9,.18,.7,0,-.30,D/2+PO+.3);b.solid(L,.34,PO,0,-.34,D/2+PO/2);}yield;
  lantern(b,0,2.05,D/2+1.1,.95);b.box(.014,.40,.014,'iron',0,2.68,D/2+1.1,null,0);b.prop('bench',-3.3,.02,D/2+.52,0,.92);
  /* a swing for two hangs from the porch beam */
  {const x=3.1,z=D/2+.95,y=.55;b.box(1.34,.035,.50,'oak',x,y,z,null,.008);for(let i=0;i<9;i++)b.box(.035,.50,.03,WHITE,x-.6+i*.15,y+.28,z-.24,[-.14,0,0],0);b.box(1.34,.07,.04,WHITE,x,y+.55,z-.28,null,.008);for(const q of[-1,1])for(const f of[-.2,.2])b.tube([[x+q*.64,y,z+f],[x+q*.64,1.5,z+f*.6],[x+q*.64,2.62,z+f*.3]],.010,'iron',5);}
  for(const s of[-1,1]){b.scan('planter_box_01',{width:.95,x:s*1.85,y:-.28,z:D/2+PO+.42});for(const q of[-.24,.05,.28])b.scan('flower_gazania',{height:.42+.06*q,x:s*1.85+q,y:.0,z:D/2+PO+.42,ry:q*9+s});}
  for(const [q,k,e]of[[.62,.21,.15],[.98,.15,.11],[1.24,.18,.13]])b.ball(k,e,k,'terra',q+.28,.02+e,D/2+PO-.42,null,14);
  smoke.push(place(h.house,y0,chimney(b,L/2-1.6,-.9,E+.5,E+R+1.25,{w:.95,d:.80,pots:2,mat:'stone'})));smoke.push(place(h.house,y0,chimney(b,-L/2+1.6,-.9,E+.5,E+R+1.25,{w:.95,d:.80,pots:2,mat:'stone'})));
  b.solid(L,R*.8,D*.55,0,E+.1,0);groups.push(yield* b.finish());}
 /* ================= the yard ================= */
 {const b=new Part('Barleyfold | yard'),g=h.gate,p=h.pasture,white={mat:WHITE,post:WHITE,rails:[.40,.76,1.12],h:1.2};
  {const y=H(g.x,g.z);b.at(g.x,y,g.z,g.turn);for(const q of[-1,1]){b.box(.66,1.15,.66,'stone',q*2.15,.50,0,null,0);b.box(.80,.12,.80,'trim',q*2.15,1.12,0,null,.03);b.box(.28,3.6,.28,WHITE,q*2.15,2.96,0,null,.015);b.beam([q*2.05,4.0,0],[q*1.4,4.66,0],.11,.13,WHITE);b.solid(.66,4.7,.66,q*2.15,0,0);}
   b.box(5.3,.26,.24,WHITE,0,4.80,0,null,.015);for(const q of[-1,1])b.lathe([[0,0],[.12,0],[.09,.10],[.05,.15],[.08,.22],[0,.34]],WHITE,q*2.15,4.92,0,14);b.box(3.1,.52,.07,RED,0,4.27,0,null,.02);for(const v of[4.03,4.51])b.box(3.14,.045,.09,WHITE,0,v,0,null,.008);for(const q of[-1.25,1.25])b.box(.02,.16,.02,'iron',q,4.60,0,null,0);words(b,h.name,2.85,.42,0,4.27,.045,0,'#f8efd9');words(b,h.name,2.85,.42,0,4.27,-.045,PI,'#f8efd9');
   /* a sheaf of barley on the beam */
   for(let i=0;i<26;i++){const a=(i/25-.5)*1.5,l=.44+.10*hash(i,3);b.beam([a*.06,4.95,0],[Math.sin(a)*l,4.95+Math.cos(a)*l,(hash(i,5)-.5)*.10],.012,.012,'straw');b.ball(.021,.062,.021,'straw',Math.sin(a)*(l+.05),4.95+Math.cos(a)*(l+.05),(hash(i,5)-.5)*.11,[0,0,-a],6);}b.put(new T.TorusGeometry(.055,.016,6,14),'red',0,5.05,0,[PI/2,0,0]);
   lantern(b,-1.72,4.25,0,.85);lantern(b,1.72,4.25,0,.85);
   for(const q of[-1,1])turned(b,q*1.80,0,.05,q<0?-1.95:-(PI-1.95),()=>{for(const v of[.30,.60,.90,1.20])b.box(1.70,.09,.045,WHITE,.88,v,0,null,.01);for(const v of[.06,.88,1.70])b.box(.10,1.14,.06,WHITE,v,.73,0,null,.012);b.beam([.06,.30,.035],[1.68,1.18,.035],.08,.03,WHITE);});}b.at();yield;
  fence(b,h.fences,white);yield;for(const run of h.more){fence(b,run,white);yield;}
  const at=(x,z)=>[x,H(x,z),z];for(const [t,x,z,ry,k]of h.props){const [a,y,c]=at(x,z);b.prop(t,a,y,c,ry,k);}
  /* sacks of grain by the silo, some of them open */
  for(const [i,[x,z,ry,open]]of h.sacks.entries()){const [a,y,c]=at(x,z);b.at(a,y,c,ry);sack(b,X,mat('jute'),i,open);if(open)b.ball(.185,.07,.15,'straw',0,.50,0,null,14);else b.put(new T.TorusGeometry(.062,.012,6,14),'cloth',0,.645,0,[PI/2,0,0]);b.solid(.45,.65,.45,0,0,0);}
  {const [x,z]=h.step,[a,y,c]=at(x,z);b.at(a,y,c);b.box(.62,.24,.95,'trim',0,.10,0,null,.04);b.box(.32,.24,.95,'trim',.16,.33,0,null,.04);b.solid(.6,.4,.95,0,0,0);}
  b.at();groups.push(yield* b.finish());}
 /* ================= gravel ================= */
 const d=(x,z,[x0,z0,x1,z1])=>Math.hypot(Math.max(x0-x,0,x-x1),Math.max(z0-z,0,z-z1)),worn=(x,z)=>.22*Math.sin(x*.9+z*.4)+.16*Math.sin(z*1.3-x*.5),floor=[];
 for(const {box,on}of h.ground){floor.push(ground({x0:box[0],z0:box[1],x1:box[2],z1:box[3],step:.75,name:'farm gravel',map:'dry-ground/sandy_gravel_02_diff_1k.jpg',k:2.4,color:'#d8c5a2',gain:1.5,own:.35,shape:(x,z)=>{let v=0;for(const r of on)v=Math.max(v,1-soft(.35,1.9,d(x,z,r)+worn(x,z)));return v*.93;}}));yield;}
 const zs=h.barn.z0+h.barn.step*(h.barn.n-1)/2;
 return{groups,ground:floor,smoke,lamps:[[...place(h.house,H(h.house.x,h.house.z)+.30,[0,2.1,4.4]),9],[h.barn.x-2.8,H(h.barn.x-2.8,zs)+2.2,zs,9],[...place(h.gate,H(h.gate.x,h.gate.z),[0,3.9,.9]),7]]};
}
/* a point of a building, told in the land's own places */
const place=(at,y0,[x,y,z])=>{const c=Math.cos(at.turn),s=Math.sin(at.turn);return[at.x+x*c+z*s,y0+y,at.z-x*s+z*c];};
/* a sack stands a little crooked, full below and tied (or rolled open) at the top */
function sack(b,{T,hash},m,i,open){const g=new T.LatheGeometry((open?[[0,.02],[.20,0],[.265,.05],[.285,.17],[.275,.32],[.25,.44],[.225,.52],[.25,.55],[.245,.58],[.21,.57],[.20,.50],[0,.46]]:[[0,.02],[.20,0],[.265,.05],[.29,.17],[.275,.32],[.22,.46],[.13,.57],[.058,.64],[.07,.68],[.125,.75],[.115,.77],[.03,.70]]).map(p=>new T.Vector2(...p)),26),p=g.attributes.position;
 for(let k=0;k<p.count;k++){const x=p.getX(k),y=p.getY(k),z=p.getZ(k),a=Math.atan2(x,z),t=y/.75,f=1+.05*Math.sin(3*a+i*2+t*3)+(open?.02:.03+.16*Math.max(0,t-.55))*Math.sin(9*a+i)+.03*Math.sin(5*a-t*9);p.setXYZ(k,x*f+.05*t*t*Math.sin(i*2.1),y-.02*Math.cos(2*a)*t,z*f*.80+.04*t*t*Math.cos(i*1.7));}
 g.computeVertexNormals();b.put(g,m,0,0,0,null,null);}
/* the rooster on the roof */
function rooster(b,x,y,z,{T}){const s=new T.Shape(),p=[[-.06,-.30],[.02,-.30],[.03,-.12],[.16,-.04],[.24,.10],[.26,.24],[.33,.22],[.30,.28],[.35,.30],[.28,.34],[.29,.42],[.23,.38],[.20,.45],[.16,.38],[.12,.40],[.12,.30],[.08,.18],[-.06,.12],[-.16,.20],[-.22,.36],[-.36,.44],[-.48,.36],[-.52,.20],[-.44,.26],[-.38,.24],[-.42,.10],[-.34,.14],[-.28,.02],[-.16,-.08],[-.06,-.13]];p.forEach((q,i)=>i?s.lineTo(...q):s.moveTo(...q));const g=new T.ExtrudeGeometry(s,{depth:.02,bevelEnabled:false});b.put(g,'iron',x,y+.34,z);b.box(.92,.022,.022,'iron',x,y+.02,z,null,0);for(const q of[-.46,.46])b.ball(.04,.04,.04,'brass',x+q,y+.02,z,null,8);}
const row=(h,H,name)=>{const {x,z0,step,n}=h.barn,z=z0+step*(n-1)/2;return{n,st:step,x,z,y:H(x,z),ry:-Math.PI/2,name};};
