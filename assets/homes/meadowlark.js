/* Meadowlark Ranch, where everybody begins: the hall barn with its hayloft at the head of the arena, a row of six stalls that looks
   into the yard, the farmhouse behind the north fence, and the little houses for tack, foals and summoning.
   Field stone below, oat-coloured boards above, meadow green doors, cedar on every roof, and a lark of iron over the barn.
   The walls are there from the first picture (atOnce, while the ranch still loads); flowers, benches and barrels wait for their
   scans (garden). Places: MEADOW in assets/homes/plan.mjs. */
import {createParts} from './parts.js?v=light-1';
import {createTimber} from './timber.js?v=2';
import {stable} from './loon.js?v=2';
import {MEADOW} from './plan.mjs?v=3';
import {atOnce} from '../in-steps.mjs?v=1';
export const PAINT={walls:'oat',doors:'moss',house:'sage'};
export function createMeadowlark({G,name=()=>'Meadowlark Ranch'}){
 const X=createParts({G}),TB=createTimber(X),{T,Part,wall,planks,door,lantern,chimney,words,turned,H,hash,PI,TAU}=X,{mat,boards,casing,gable,shingles,cupola,post,rail,deck}=TB,clad=(b,o)=>TB.clad(b,{solid:false,...o});
 const WHITE=mat('white'),GREEN=mat(PAINT.doors);
 /* a low wall of field stone with a slab on it, along the foot of a wall; gaps {x,w} are doors */
 function foot(b,{w,x=0,z=0,ry=0,h=.95,t=.30,gaps=[],down=.5}){turned(b,x,0,z,ry,()=>{let from=-w/2;const run=(a,e)=>{if(e-a<.05)return;b.put(new T.BoxGeometry(e-a,h+down,t),'stone',(a+e)/2,(h-down)/2,-t/2+.07,null,'level');const n=Math.max(1,Math.round((e-a)/.74));for(let i=0;i<n;i++)b.box((e-a)/n-.012,.085,t*.62,'trim',a+(i+.5)*(e-a)/n,h+.035,.02+.012*(hash(i,w)-.5),null,.018);};for(const g of [...gaps].sort((p,q)=>p.x-q.x)){run(from,g.x-g.w/2);from=g.x+g.w/2;}run(from,w/2);});}
 const X_=(b,x,y,z,w,h,{wide=.10,cross=true,bar=false}={})=>{for(const q of[-1,1])b.box(wide,h,.032,WHITE,x+q*(w/2-wide/2),y+h/2,z,null,.007);for(const v of[wide/2,h-wide/2,...(bar?[h*.5]:[])])b.box(w,wide,.034,WHITE,x,y+v,z,null,.007);if(cross)for(const q of[-1,1])b.beam([x+q*(w/2-wide),y+wide,z],[x-q*(w/2-wide),y+(bar?h*.5:h)-wide,z],wide*.92,.026,WHITE);};

 /* ================= the hall barn: its gable looks into the arena ================= */
 function* hall(){
  const {x,z,turn}=MEADOW.hall,W=8.0,F=3.55,B=-3.60,E=3.65,R=3.75,zc=(F+B)/2,D=F-B,b=new Part('Meadowlark | hall barn'),low=.98,top=E-low;b.at(x,H(x,z),z,turn);
  /* the front: a door for hay wagons, a window on either side, the loft door over it */
  const dw=2.7,dh=2.78,loft={x:0,y:top+1.04,w:1.42,h:1.40},wins=[-2.86,2.86].map(q=>({x:q,y:.34,w:1.04,h:1.18})),peak=v=>v<top?W/2:W/2*(1-(v-top)/R);
  foot(b,{w:W+.04,z:F,gaps:[{x:0,w:dw+.24}],h:low});
  clad(b,{w:W,h:top,t:.18,y:low,z:F-.09,color:PAINT.walls,holes:[...wins,{x:0,y:0,w:dw,h:dh-low},loft],top:[[W/2,top],[0,top+R],[-W/2,top]],wide:peak,tall:top+R,seed:1});yield;
  foot(b,{w:W+.04,z:B,ry:PI,h:low});const rear=[-2.3,0,2.3].map(q=>({x:q,y:.34,w:1.04,h:1.18}));
  clad(b,{w:W,h:top,t:.18,y:low,z:B+.09,ry:PI,color:PAINT.walls,holes:[...rear,{...loft,w:1.1,h:1.2}],top:[[W/2,top],[0,top+R],[-W/2,top]],wide:peak,tall:top+R,seed:2});yield;
  for(const s of[-1,1]){const side=[-2.2,0,2.2].map(q=>({x:q,y:.34,w:1.04,h:1.18}));foot(b,{w:D+.04,x:s*W/2,z:zc,ry:s*PI/2,h:low});clad(b,{w:D-.02,h:top,t:.18,x:s*(W/2-.09),y:low,z:zc,ry:s*PI/2,color:PAINT.walls,holes:side,seed:4+s});
   for(const o of side){casing(b,{x:s*(W/2+.02),y:low+o.y,z:zc-s*o.x,ry:s*PI/2,w:o.w,h:o.h});X.window(b,{x:s*W/2,y:low+o.y,z:zc-s*o.x,ry:s*PI/2,w:o.w,h:o.h,t:.18,frame:WHITE,sill:null,down:2,across:2});}
   for(const e of[F,B])b.box(.19,top,.19,WHITE,s*(W/2-.06),low+top/2+.04,e-Math.sign(e)*.06,null,.012);yield;}
  for(const o of wins){casing(b,{x:o.x,y:low+o.y,z:F+.02,w:o.w,h:o.h});X.window(b,{x:o.x,y:low+o.y,z:F,w:o.w,h:o.h,t:.18,frame:WHITE,sill:null,down:2,across:2});}
  for(const o of rear){casing(b,{x:-o.x,y:low+o.y,z:B-.02,ry:PI,w:o.w,h:o.h});X.window(b,{x:-o.x,y:low+o.y,z:B,ry:PI,w:o.w,h:o.h,t:.18,frame:WHITE,sill:null,down:2,across:2});}
  casing(b,{x:0,y:low+loft.y,z:B-.02,ry:PI,w:1.1,h:1.2});X.window(b,{x:0,y:low+loft.y,z:B,ry:PI,w:1.1,h:1.2,t:.18,frame:WHITE,sill:null,down:2,across:2});yield;
  /* two leaves that slide on an iron rail */
  b.box(dw,dh,.03,'soot',0,dh/2,F-.12,null,0);for(const q of[-1,1])b.box(.17,dh+.05,.24,WHITE,q*(dw/2+.06),dh/2,F-.03,null,.01);b.box(dw+.34,.20,.26,WHITE,0,dh+.07,F-.03,null,.01);
  for(const q of[-1,1]){const w=dw/2-.02,cx=q*(dw/4+.005);planks(b,w,dh-.05,.05,GREEN,cx,dh/2,F+.075,{pitch:.17});X_(b,cx,.03,F+.115,w,dh-.06,{wide:.125,bar:true});for(const k of[-.3,.3]){b.box(.06,.34,.02,'iron',cx+k,dh+.06,F+.12,null,0);b.cyl(.065,.065,.03,'iron',cx+k,dh+.22,F+.12,[PI/2,0,0],12);}b.box(.035,.30,.05,'iron',q*.10,1.22,F+.15,null,0);}
  b.box(dw*1.5,.045,.03,'iron',0,dh+.19,F+.09,null,0);b.box(dw+.5,.10,.8,'trim',0,-.03,F+.2,null,.03);yield;
  /* the loft door with its beam and rope, a round light under the peak */
  {const y=low+loft.y;planks(b,loft.w,loft.h,.05,GREEN,0,y+loft.h/2,F-.03,{pitch:.18});casing(b,{x:0,y,z:F+.02,w:loft.w,h:loft.h});for(const q of[-1,1])X_(b,q*loft.w/4,y,F+.01,loft.w/2,loft.h,{wide:.085});
   b.beam([0,E+R-.66,F-.5],[0,E+R-.66,F+.92],.15,.18,WHITE);b.put(new T.TorusGeometry(.10,.022,8,18),'iron',0,E+R-.84,F+.78,[0,PI/2,0]);b.tube([[.0,E+R-.94,F+.78],[.02,E+R-1.3,F+.79],[-.01,E+R-1.72,F+.78]],.017,'cloth');b.put(new T.TorusGeometry(.075,.017,6,14,4.6),'iron',-.01,E+R-1.80,F+.78);}
  /* the roof over the front: four posts on stone feet */
  {const zf=F+1.42,xs=[-W/2+.14,-1.62,1.62,W/2-.14],h=2.92;for(const q of xs){b.put(new T.BoxGeometry(.46,.92,.46),'stone',q,.20,zf,null,'level');b.box(.54,.08,.54,'trim',q,.69,zf,null,.02);b.box(.20,h-.72,.20,WHITE,q,.72+(h-.72)/2,zf,null,.014);for(const s of[-1,1])if(Math.abs(q+s*.5)<W/2)b.beam([q+s*.09,h-.52,zf],[q+s*.56,h-.05,zf],.085,.11,WHITE);b.beam([q,h+.06,zf],[q,h+.06,F],.11,.14,WHITE);b.solid(.48,2.9,.48,q,0,zf);}
   b.box(W+.06,.24,.20,WHITE,0,h+.06,zf,null,.012);const run=1.42+.46,drop=.62;shingles(b,{len:W+.72,run,drop,y:h+.88,z:F-.02,seed:33});b.box(W+.68,.07,Math.hypot(run,drop)-.02,'oak',0,h+.50,F+run/2-.03,[Math.atan2(drop,run),0,0],0);b.box(W+.74,.17,.045,WHITE,0,h+.24,F+run-.01,null,.008);for(const s of[-1,1])b.box(.05,.19,Math.hypot(run,drop)+.02,WHITE,s*(W/2+.37),h+.545,F+run/2-.01,[Math.atan2(drop,run),0,0],.008);}yield;
  /* the big roof runs from the arena to the fence */
  turned(b,0,0,zc,PI/2,()=>gable(b,{len:D+1.0,half:W/2+.50,rise:R+.47,y:E-.34,seed:40,x:-.10}));yield;
  /* under the front roof: the name of the ranch, lanterns, saddle racks on the wall */
  {const Y=low+top+.52,said=String(name()||'Meadowlark Ranch').slice(0,28);b.box(3.5,.50,.06,GREEN,0,Y,F+.06,null,.018);for(const v of[-.25,.25])b.box(3.56,.045,.085,WHITE,0,Y+v,F+.06,null,.006);for(const q of[-1,1])b.box(.045,.52,.085,WHITE,q*1.76,Y,F+.06,null,.006);words(b,said,3.2,.40,0,Y,F+.096,0,'#f6efdc');}
  for(const q of[-1,1])lantern(b,q*1.78,2.02,F+.36,1.05,[0,.30]);
  {const t=cupola(b,0,E+R-.02,zc+.2,{w:1.34,h:1.02});lark(b,t[0],t[1]-.05,t[2]);}yield;
  b.solid(W,E,D,0,0,zc);b.solid(W*.55,R*.62,D,0,E,zc);return yield* b.finish();}
 /* a meadowlark of iron, singing over the roof */
 function lark(b,x,y,z){const s=new T.Shape(),p=[[-.62,-.06],[-.36,-.02],[-.20,.02],[-.02,.12],[.10,.26],[.17,.42],[.19,.52],[.24,.59],[.34,.61],[.52,.70],[.40,.58],[.50,.54],[.36,.50],[.33,.38],[.31,.20],[.22,.02],[.08,-.10],[-.12,-.14],[-.30,-.13],[-.62,-.16]];p.forEach((q,i)=>i?s.lineTo(q[0]*1.15,q[1]*1.15):s.moveTo(q[0]*1.15,q[1]*1.15));const g=new T.ExtrudeGeometry(s,{depth:.026,bevelEnabled:false});g.translate(0,0,-.013);b.put(g,'brass',x-.02,y+.36,z);for(const q of[-.02,.12])b.box(.014,.24,.014,'brass',x+q,y+.12,z,null,0);b.box(.95,.024,.024,'iron',x,y,z,null,0);b.ball(.042,.042,.042,'brass',x-.48,y,z,null,8);b.put(new T.ConeGeometry(.055,.15,4),'brass',x+.53,y,z,[0,0,-PI/2]);}

 /* ================= six stalls; the horses look into the yard ================= */
 function* row(){const {x,z0,step,n,face}=MEADOW.barn,z=z0+step*(n-1)/2;return yield* stable(X,{n,st:step,x,y:H(x,z),z,ry:face*PI/2,name:'Meadowlark | stable row',paint:[PAINT.walls,PAINT.doors],vane:false});}

 /* ================= the farmhouse ================= */
 function* house(){
  const {x,z,turn}=MEADOW.house,y0=H(x,z)+.36,L=9.8,D=5.4,E=5.0,R=2.55,FW=4.5,wx=-2.75,ww=4.1,wr=ww/2*R/(D/2),PO=1.8,b=new Part('Meadowlark | farmhouse'),C=PAINT.house;b.at(x,y0,z,turn);
  b.put(new T.BoxGeometry(L+.06,1.1,D+.06),'stone',0,-.55,0,null,'level');b.put(new T.BoxGeometry(ww+.06,1.1,FW),'stone',wx,-.55,FW/2+.03,null,'level');yield;
  const right=wx+ww/2,front=[{x:.35,y:0,w:1.12,h:2.18},{x:2.05,y:.70,w:1.0,h:1.46},{x:3.75,y:.70,w:1.0,h:1.46},{x:.35,y:3.18,w:.94,h:1.24},{x:2.05,y:3.18,w:.94,h:1.24},{x:3.75,y:3.18,w:.94,h:1.24}],rear=[-3.6,-1.2,1.2,3.6].flatMap(q=>[{x:q,y:.85,w:1,h:1.26},{x:q,y:3.18,w:.94,h:1.24}]);
  /* the long wall: only the part beside the wing is seen */
  clad(b,{w:L/2-right,h:E,t:.2,x:(L/2+right)/2,z:D/2-.1,color:C,holes:front.map(o=>({...o,x:o.x-(L/2+right)/2})),seed:1});yield;clad(b,{w:L,h:E,t:.2,z:-D/2+.1,ry:PI,color:C,holes:rear,seed:4});yield;
  for(const s of[-1,1]){const side=s>0?[{x:-1.5,y:.85,w:1,h:1.26},{x:-1.5,y:3.18,w:.94,h:1.24}]:[-1.4,1.4].flatMap(q=>[{x:q,y:.85,w:1,h:1.26},{x:q,y:3.18,w:.94,h:1.24}]),g=R-.08,w=D/2;clad(b,{w:D-.02,h:E,t:.2,x:s*(L/2-.1),ry:s*PI/2,color:C,holes:side,seed:7+s});
   wall(b,{w:D-.02,h:0,t:.2,mat:'cream',x:s*(L/2-.1),y:E,ry:s*PI/2,top:[[0,g]],holes:[],solid:false});scallops(b,s*(L/2+.012),E,0,s*PI/2,w,g,s);
   for(const o of side)pane(b,s*L/2,o,-s*o.x,s*PI/2);yield;}
  /* the wing with its bay and its own gable */
  {const bay={x:0,y:.55,w:2.5,h:1.72},up=[-.72,.72].map(q=>({x:q,y:3.18,w:.98,h:1.30}));clad(b,{w:ww,h:E,t:.2,x:wx,z:FW-.1,color:C,holes:[bay,...up],seed:11});
   for(const s of[-1,1])clad(b,{w:FW-D/2+.1,h:E,t:.2,x:wx+s*(ww/2-.1),z:(FW+D/2)/2-.05,ry:s*PI/2,color:C,holes:[{x:0,y:3.18,w:.72,h:1.24}],seed:13+s});
   for(const s of[-1,1])pane(b,wx+s*ww/2,{y:3.18,w:.72,h:1.24},(FW+D/2)/2-.05,s*PI/2);
   wall(b,{w:ww,h:0,t:.2,mat:'cream',x:wx,y:E,z:FW-.1,top:[[0,wr]],holes:[],solid:false});scallops(b,wx,E,FW+.012,0,ww/2,wr,9);yield;
   for(const o of up){casing(b,{x:wx+o.x,y:o.y,z:FW+.02,w:o.w,h:o.h});X.window(b,{x:wx+o.x,y:o.y,z:FW,w:o.w,h:o.h,t:.2,frame:WHITE,sill:null,down:1});}
   turned(b,wx,0,FW,0,()=>bayWindow(b));yield;}
  for(const q of[-L/2+.05,L/2-.05])for(const zz of[-D/2+.05,D/2-.05])if(!(q<0&&zz>0))b.box(.18,E,.18,WHITE,q,E/2,zz,null,.01);for(const s of[-1,1])b.box(.18,E,.18,WHITE,wx+s*(ww/2-.05),E/2,FW-.05,null,.01);b.box(.18,E,.18,WHITE,-L/2+.05,E/2,D/2,null,.01);
  b.box(L/2-right+.06,.20,.10,WHITE,(L/2+right)/2,E-.02,D/2+.03,null,.01);b.box(L+.12,.20,.10,WHITE,0,E-.02,-D/2-.03,null,.01);for(const s of[-1,1])b.box(.10,.20,FW-D/2,WHITE,wx+s*(ww/2+.03),E-.02,(FW+D/2)/2,null,.01);yield;
  gable(b,{len:L+.86,half:D/2+.46,rise:R+.40,y:E-.30,seed:2});yield;
  /* the roof of the wing goes back into the big one */
  turned(b,wx,0,(FW+.40)/2,PI/2,()=>gable(b,{len:FW+.42,half:ww/2+.42,rise:wr+.36,y:E-.28,seed:21}));yield;
  for(const o of front.slice(1))pane2(b,o,D/2);casing(b,{x:.35,z:D/2+.02,w:1.12,h:2.18});door(b,{x:.35,z:D/2,w:1.12,h:2.18,t:.2,mat:mat('butter'),frame:null,glass:true,step:false});yield;
  for(const o of rear){casing(b,{x:-o.x,y:o.y,z:-D/2-.02,ry:PI,w:o.w,h:o.h});X.window(b,{x:-o.x,y:o.y,z:-D/2,ry:PI,w:o.w,h:o.h,t:.2,frame:WHITE,sill:null});}yield;
  /* the porch beside the wing */
  {const x0=right+.02,x1=L/2-.02,cx=(x0+x1)/2,w=x1-x0,z1=D/2+PO,top=2.56,xs=[x0+.12,x0+1.02,x0+2.42,x0+3.95,x1-.12];deck(b,{w:w+.04,d:PO+.06,x:cx,y:.012,z:D/2+PO/2+.02});b.box(w,.15,PO,WHITE,cx,-.10,D/2+PO/2,null,.01);for(const q of xs)b.put(new T.BoxGeometry(.36,1.0,.36),'stone',q,-.62,z1-.22,null,'level');
   for(let i=0;i<Math.round(w/.17);i++)b.box(.05,.40,.03,WHITE,x0+(i+.5)*w/Math.round(w/.17),-.36,z1-.10,null,0);
   for(const q of xs){post(b,q,.02,z1-.16,top-.02);for(const s of[-1,1])if(q+s*.4>x0&&q+s*.4<x1)b.beam([q+s*.07,top-.42,z1-.16],[q+s*.44,top-.04,z1-.16],.045,.09,WHITE);b.solid(.2,2.5,.2,q,0,z1-.16);}
   b.box(w+.02,.22,.15,WHITE,cx,top+.09,z1-.16,null,.01);b.box(.13,.20,PO-.2,WHITE,x1-.12,top+.10,D/2+PO/2-.1,null,.01);
   shingles(b,{len:w+.14,run:PO+.28,drop:.50,x:cx+.06,y:top+.84,z:D/2-.02,seed:31});b.box(w+.12,.06,PO+.34,WHITE,cx+.06,top+.49,D/2+PO/2+.09,[Math.atan2(.50,PO+.28),0,0],0);b.box(w+.14,.15,.04,WHITE,cx+.06,top+.30,D/2+PO+.25,null,.008);b.box(.05,.17,PO+.34,WHITE,x1+.12,top+.53,D/2+PO/2+.09,[Math.atan2(.50,PO+.28),0,0],.006);
   rail(b,xs[0]+.08,z1-.16,xs[1]-.08,z1-.16,0);rail(b,xs[2]+.08,z1-.16,xs[3]-.08,z1-.16,0);rail(b,xs[3]+.08,z1-.16,xs[4]-.08,z1-.16,0);rail(b,x1-.12,D/2+.05,x1-.12,z1-.26,0);
   const sx=(xs[1]+xs[2])/2;for(let i=0;i<2;i++)b.box(1.30,.10,.34,'oak',sx,-.13-i*.15,z1+.16+i*.30,null,.012);b.solid(1.4,.18,.7,sx,-.34,z1+.3);b.solid(w,.38,PO,cx,-.38,D/2+PO/2);
   lantern(b,.35,2.06,D/2+1.0,.95);b.box(.014,.40,.014,'iron',.35,2.69,D/2+1.0,null,0);
   /* a swing for two */
   {const q=3.1,zz=D/2+.92,y=.55;b.box(1.34,.035,.50,'oak',q,y,zz,null,.008);for(let i=0;i<9;i++)b.box(.035,.50,.03,WHITE,q-.6+i*.15,y+.28,zz-.24,[-.14,0,0],0);b.box(1.34,.07,.04,WHITE,q,y+.55,zz-.28,null,.008);for(const s of[-1,1])for(const f of[-.2,.2])b.tube([[q+s*.64,y,zz+f],[q+s*.64,1.5,zz+f*.6],[q+s*.64,2.62,zz+f*.3]],.010,'iron',5);}}yield;
  /* a chimney of field stone climbs the east wall */
  {const cx=L/2+.36;b.put(new T.BoxGeometry(.74,3.5,1.62),'stone',cx,1.05,.55,null,'level');b.put(new T.BoxGeometry(.72,.7,1.62),'stone',cx,2.85,.55,null,'level');for(const s of[-1,1])b.beam([cx,2.75,.55+s*.66],[cx,3.35,.55+s*.40],.74,.30,'trim');const up=chimney(b,cx-.02,.55,2.9,E+R+1.05,{w:.70,d:.92,pots:2,mat:'stone'});b.solid(.8,E+R,1.62,cx,-.3,.55);house.smoke=[place(MEADOW.house,y0,up)];}yield;
  b.solid(L,E,D,0,0,0);b.solid(ww,E,FW-D/2,wx,0,(FW+D/2)/2);b.solid(2.5,2.3,.62,wx,0,FW+.31);b.solid(L,R*.8,D*.55,0,E+.1,0);return yield* b.finish();}
 const pane=(b,x,o,z,ry)=>{casing(b,{x:x+Math.sin(ry)*.02,y:o.y,z:z+Math.cos(ry)*.02,ry,w:o.w,h:o.h});X.window(b,{x,y:o.y,z,ry,w:o.w,h:o.h,t:.2,frame:WHITE,sill:null});},
  pane2=(b,o,z)=>{casing(b,{x:o.x,y:o.y,z:z+.02,w:o.w,h:o.h});X.window(b,{x:o.x,y:o.y,z,w:o.w,h:o.h,t:.2,frame:WHITE,sill:null,down:o.y>1?1:2,shutter:GREEN,open:2.98});};
 /* the gables wear rows of split shingles, white under the peak a sunburst of boards */
 function scallops(b,x,y,z,ry,half,g,seed){turned(b,x,y,z,ry,()=>{const n=Math.round(g/.17);for(let i=0;i<n;i++){const v=i*g/n,q=half*(1-v/g);if(q>.12)shingles(b,{len:q*2,run:.012,drop:g/n+.02,y:v+g/n,row:.4,pitch:.15,seed:i*3+seed*7+60});}b.box(half*2+.05,.24,.06,WHITE,0,0,.03,null,.008);
  const r=half*.42,k=g*.42,o=g-k;b.box(r*2+.05,.09,.07,WHITE,0,o,.05,null,.008);for(let i=0;i<7;i++){const a=PI*(i+.5)/7,l=Math.min(r/Math.max(.02,Math.abs(Math.cos(a))+Math.sin(a)*r/k),2);b.beam([Math.cos(a)*.10,o+.04+Math.sin(a)*.10,.052],[Math.cos(a)*(l-.03),o+.04+Math.sin(a)*(l-.03),.052],.05,.026,WHITE);}b.ball(.12,.12,.03,WHITE,0,o+.05,.05,null,14);});}
 /* three windows that stand out from the wall under a little roof */
 function bayWindow(b){const w=2.5,out=.62,s=.55,y=.55,h=1.72;b.put(new T.BoxGeometry(w-.05,y+.9,out*.72),'stone',0,(y-.9)/2,out*.36,null,'level');b.box(w+.16,.09,out+.12,'trim',0,y-.02,out/2,null,.02);
  /* the slanting sides look half forward, half aside */
  const lean=Math.atan2(out,s);for(const [x,z,ry,l,n]of[[0,out,0,w-s*2,2],[w/2-s/2,out/2,lean,Math.hypot(s,out),1],[-w/2+s/2,out/2,-lean,Math.hypot(s,out),1]])turned(b,x,y+.04,z,ry,()=>{b.put(new T.PlaneGeometry(l-.06,h-.1),'pane',0,h/2,-.04);for(const q of[-1,1])b.box(.10,h,.12,WHITE,q*(l/2-.04),h/2,0,null,.01);for(const v of[.05,h-.05])b.box(l,.10,.12,WHITE,0,v,0,null,.01);for(let k=1;k<=n;k++)b.box(.045,h-.1,.06,WHITE,-l/2+k*l/(n+1),h/2,-.01,null,0);for(const v of[.36,.68])b.box(l-.1,.034,.05,WHITE,0,h*v,-.01,null,0);});
  b.box(w+.10,.16,out+.04,WHITE,0,y+h+.12,out/2,null,.012);const R=out+.24,d=.46,Y=y+h+.62,xe=w/2+.22-s,L=Math.hypot(s,R),near=s*s/L,far=R*R/L;shingles(b,{len:xe*2,run:R,drop:d,y:Y,z:-.01,seed:71,row:.16});
  for(const q of[-1,1])turned(b,q*xe,Y,-.01,q*Math.atan2(R,s),()=>shingles(b,{len:L,run:s*R/L,drop:d,x:q*(near-far)/2,row:.16,seed:73+q,cutL:t=>(q>0?far:near)*(1-t),cutR:t=>(q>0?near:far)*(1-t)}));
  b.box(xe*2+.02,.05,R-.02,WHITE,0,Y-d-.03,R/2-.02,null,0);}

 /* ================= the little houses ================= */
 /** what is seen of a service building w by d with walls h high; its door stands open for whoever hangs one in */
 function cabin({width:w,depth:d,wallHeight:h,animatedDoorOpening:o={}},stall=false){const dw=o.width??1,dh=o.height??1.9,dx=o.x??0,b=new Part('Meadowlark | little house'),low=.42,R=Math.min(1.75,d*.52),F=d/2-.03;
  const gaps=[{x:dx,w:dw+.16}],side=Math.max(0,w/2-dw/2-.16),ow=Math.min(.86,side-.34),front=ow>.42?[-1,1].map(q=>({x:q*(w/2+dw/2)/2+q*.03,y:.62,w:ow,h:Math.min(1.12,h-1.45)})):[];
  foot(b,{w:w+.02,z:F,gaps,h:low,t:.24});foot(b,{w:w+.02,z:-F,ry:PI,h:low,t:.24});for(const s of[-1,1])foot(b,{w:d,x:s*(w/2-.03),ry:s*PI/2,h:low,t:.24});
  clad(b,{w:w-.06,h,t:.14,z:F-.07,color:PAINT.walls,holes:[...front,{x:dx,y:0,w:dw,h:dh}],seed:w*3|0});
  const back=[{x:0,y:.85,w:.95,h:.95}];clad(b,{w:w-.06,h,t:.14,z:-F+.07,ry:PI,color:PAINT.walls,holes:back,seed:5});pane(b,0,back[0],-F,PI);
  for(const s of[-1,1]){const q={x:0,y:.85,w:Math.min(1,d*.34),h:.98};clad(b,{w:d-.08,h,t:.14,x:s*(w/2-.10),ry:s*PI/2,color:PAINT.walls,holes:[q],seed:7+s});pane(b,s*(w/2-.03),q,0,s*PI/2);
   wall(b,{w:d-.08,h:0,t:.14,mat:'cream',x:s*(w/2-.10),y:h,ry:s*PI/2,top:[[0,R-.05]],holes:[],solid:false});turned(b,s*(w/2-.02),h,0,s*PI/2,()=>{const g=R-.05,n=Math.round(g/.17),half=d/2-.04;for(let i=0;i<n;i++){const v=i*g/n,q=half*(1-v/g);if(q>.12)shingles(b,{len:q*2,run:.012,drop:g/n+.02,y:v+g/n,row:.4,pitch:.16,seed:i*3+s+80});}b.box(d+.02,.18,.05,WHITE,0,0,.03,null,.008);});
   for(const e of[-1,1])b.box(.13,h,.13,WHITE,s*(w/2-.07),h/2,e*(F-.04),null,.01);}
  gable(b,{len:w+.62,half:d/2+.36,rise:R+.26,y:h-.22,seed:(w*7|0)+(d*3|0)});
  for(const q of front){casing(b,{x:q.x,y:q.y,z:F+.012,w:q.w,h:q.h,wide:.09});X.window(b,{x:q.x,y:q.y,z:F,w:q.w,h:q.h,t:.14,frame:WHITE,sill:null,down:1});}
  casing(b,{x:dx,z:F+.012,w:dw,h:dh,wide:.10,proud:.05});b.box(dw+.5,.10,.46,'trim',dx,-.01,F+.24,null,.03);b.box(w-.3,.04,d-.3,'oak',0,.01,0,null,0);b.box(w-.34,h-.1,.02,'soot',0,h/2,-F+.20,null,0);
  lantern(b,dx+(dw/2+.30),Math.min(h-.55,dh-.10),F+.24,.72,[0,.20]);
  if(stall){X.halfDoor(b,{x:dx,z:F-.06,w:dw-.04,h:1.12,mat:GREEN,trim:WHITE});b.box(w-.5,.10,d-.6,'straw',0,.07,0,null,.03);for(let k=0;k<6;k++)b.ball(.30,.08,.24,'straw',(hash(k,2)-.5)*(w-1),.12,(hash(k,4)-.5)*(d-1),[0,k,0],8);}
  if(o.height>2.3){const t=.46;b.beam([dx-dw/2-.1,dh+.12,F+.05],[dx-dw/2-.1,dh+.12,F+.05+t],.08,.10,WHITE);b.beam([dx+dw/2+.1,dh+.12,F+.05],[dx+dw/2+.1,dh+.12,F+.05+t],.08,.10,WHITE);}
  return atOnce(b.finish());}

 /* ================= what waits for its scans: flower boxes, a bench, barrels ================= */
 function* garden(){const b=new Part('Meadowlark | garden'),art=G.world.arrivalArt;
  /* boxes full of flowers, as they stand round the arena */
  const box=(at,y0,x,y,z,width,o={})=>{const g=art.buildPlanter({width,depth:.42,height:.36,seed:Math.round(x*10+z*3+40),...o});if(y===null){const [X,,Z]=place(at,0,[x,0,z]);y=H(X,Z)-y0-.02;}g.updateMatrixWorld(true);for(const m of g.children)b.put(m.geometry,m.material,x,y,z,null,null);};
  {const o=MEADOW.house,y0=H(o.x,o.z)+.36;b.at(o.x,y0,o.z,o.turn);box(o,y0,2.72,null,4.92,1.25);box(o,y0,4.18,null,4.92,1.25,{palette:'lavender'});yield;box(o,y0,-2.75,null,5.42,2.3,{height:.42});yield;for(const q of[-.72,.72])box(o,y0,-2.75+q,2.93,4.66,.98,{depth:.24,height:.17,palette:q>0?'meadow':'ivory'});yield;b.scan('wine_barrel_01',{height:.92,x:-5.35,y:-.36,z:-1.9});b.solid(.6,.95,.6,-5.35,-.36,-1.9);}
  {const o=MEADOW.hall,y=H(o.x,o.z);b.at(o.x,y,o.z,o.turn);b.prop('bench',-2.75,.02,4.05,0,.92);for(const q of[-1,1]){box(o,y,q*2.05,null,5.36,1.2,{palette:q>0?'ivory':'lavender'});box(o,y,q*2.86,1.04,3.72,1.06,{depth:.26,height:.18});yield;}b.scan('wine_barrel_01',{height:.9,x:3.35,y:.0,z:4.15});b.scan('wine_barrel_01',{height:.9,x:2.62,y:.0,z:4.10,ry:1});}
  b.at();return yield* b.finish();}
 /* while something of ours is built the dice of the land lie still */
 const quietly=fn=>{const dice=Math.random;let n=77;Math.random=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/2**32);try{return fn();}finally{Math.random=dice;}},make=work=>quietly(()=>atOnce(work()));
 /** from now on every service house without a look of its own wears the boards of Meadowlark; walls to bump into, doorway and label stay as they were made */
 function dress(architecture){const made=architecture.buildOutbuilding,plain=architecture.estateOutbuildings?.originalBuild||made;
  architecture.buildOutbuilding=function(o={}){if((o.look||'estate')!=='estate'||o.exterior==='village')return made.call(this,o);const root=plain.call(this,o),data=root.userData.architecture;
   for(const c of root.children.slice()){c.geometry?.dispose();root.remove(c);}root.add(...quietly(()=>cabin(data,o.stall)).children.slice());root.userData.meadowlark=true;data.suggestedLabelY=data.wallHeight+Math.min(1.75,data.depth*.52)+.55;return root;};}
  const full=[],keep=g=>{for(const q of g.userData.solidParts||[]){const m=q.matrix;full.push([m[12],m[14],Math.atan2(-m[2],m[0]),(q.max[0]-q.min[0])/2,(q.max[2]-q.min[2])/2]);}return g;},
  /* hall and house as a whole too: the room between the walls is not free either */
  whole=g=>{const from=full.length;keep(g);let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const [x,z,ry,w,h]of full.slice(from)){const C=Math.abs(Math.cos(ry)),S=Math.abs(Math.sin(ry)),u=w*C+h*S,v=w*S+h*C;a=Math.min(a,x-u);c=Math.max(c,x+u);b=Math.min(b,z-v);d=Math.max(d,z+v);}full.push([(a+c)/2,(b+d)/2,0,(c-a)/2,(d-b)/2]);return g;};
 /** full: the walls as rectangles on the ground (features/homes.js, blocks) · lamps: [x,y,z,strength] */
 return{X,mat,PAINT,full,hall:()=>whole(make(hall)),row:()=>keep(make(row)),house:()=>whole(make(house)),garden,cabin,dress,smoke:()=>house.smoke||[],
  lamps:()=>{const at=(p,y0,q)=>[...place(p,y0,q),q[3]],h=MEADOW.hall,o=MEADOW.house;return[at(h,H(h.x,h.z),[0,2.1,4.7,9]),at(o,H(o.x,o.z)+.36,[1.2,2.0,4.1,8])];}};
}
const place=(at,y0,[x,y,z])=>{const c=Math.cos(at.turn),s=Math.sin(at.turn);return[at.x+x*c+z*s,y0+y,at.z-x*s+z*c];};
