/* Bo's open workshop: a cedar roof on four posts, a long bench with a vice, hides over a pole, thread on a board, baskets of wool, a
   saddle on its stand and the rail where the horse waits. Built from the pieces of the houses (assets/homes/parts.js, timber.js). */
import {inSteps} from '../in-steps.mjs?v=1';
import {BENCH} from './plan.mjs?v=1';
import {workshop} from '../valley-tales/smithy.js?v=light-1';
import {woolShape,woolMaterial} from './wool.js?v=1';
import {LEATHER,CLOTH,dyed} from '../own-tack.mjs?v=1';
/* under the roof brown turns red: these hides are yellower than their names */
const HIDE={chestnut:'#7a5230',tan:'#a87a48',oxblood:'#6a3a28'};
const hex=(list,id)=>list.find(r=>r.id===id).hex;
const level=W=>{const c=Math.cos(BENCH.turn),s=Math.sin(BENCH.turn),y=[[2.1,1.2],[-2.1,1.2],[2.1,-1.2],[-2.1,-1.2],[0,0]].map(([u,v])=>W.groundH(BENCH.x+u*c+v*s,BENCH.z-u*s+v*c));return Math.max(...y)+.02;};
/** a hide as it hangs over a pole: wide at the back, legs at the corners, a soft fold */
function hide(T,seed){const nx=14,ny=18,g=new T.PlaneGeometry(1,1,nx,ny),P=g.attributes.position;for(let i=0;i<P.count;i++){const u=P.getX(i)*2,v=.5-P.getY(i),edge=.80+.16*Math.cos(v*6.28+seed)+.13*Math.sin(v*11+seed*2)*Math.abs(u),far=v>.82?(v-.82)/.18:0,x=u*.34*edge*(1-.34*far*(1-Math.abs(u))),legs=.10*Math.pow(Math.abs(u),3)*(v>.5?1:0);
  P.setXYZ(i,x,-v*.98-legs,.035*Math.sin(u*4.2+seed)*Math.min(1,v*2.4)+.05*Math.cos(Math.min(1,v*5)*1.57));}g.computeVertexNormals();return g;}
function* shed({X,tb},y){
 const {T,Part,K,hash,PI}=X,b=new Part('Cottonwood | Bo’s workshop');b.at(BENCH.x,y,BENCH.z,BENCH.turn);
 const skin=id=>{const m=K.mats.leather.clone();m.name='Bench | hide '+id;m.map=null;m.color.set(dyed(HIDE[id]||hex(LEATHER,id),'cloth'));m.roughness=.62;m.side=T.DoubleSide;return m;},stuff=(name,c,rough=.9)=>new T.MeshStandardMaterial({name:'Bench | '+name,color:c,roughness:rough}),cloth=c=>{const m=K.mats.cloth.clone();m.name='Bench | cloth '+c;m.color.set(c);return m;};
 const wool=woolMaterial(T,'Bench | wool');
 /* floor of boards on two beams */
 for(const z of[-.95,.95])b.box(4.3,.12,.16,'dark',0,-.10,z,null,.01);for(let i=0;i<14;i++)b.box(.296,.05,2.46-.03*hash(i,2),i%3?'oak':'honey',-1.98+i*.3046,-.015+.004*hash(i,4),.01*(hash(i,5)-.5),[0,0,0],.008);yield;
 /* posts, braces, roof: higher in front, so that the light comes in */
 for(const x of[-2.0,2.0]){for(const [z,h]of[[-1.12,2.42],[1.12,2.42]]){b.box(.15,h+.3,.15,'honey',x,h/2-.15,z,null,.02);b.beam([x,1.86,z],[x*.74,2.36,z],.075,.075,'honey');}b.box(.13,.15,2.9,'honey',x,2.50,0,null,.015);}
 for(const z of[-1.12,1.12])b.box(4.7,.16,.13,'honey',0,2.50-.02,z,null,.015);yield;
 tb.gable(b,{len:4.9,half:1.72,rise:.92,y:2.56,kind:'cedar',trim:'moss',seed:7,thick:.07});yield;
 /* the back wall of upright boards, to the height of a hand; the left side half as high */
 X.planks(b,3.9,1.72,.045,'oak',0,.88,-1.14,{pitch:.178});b.box(4.0,.07,.12,'honey',0,1.77,-1.14,null,.012);X.planks(b,2.05,.92,.045,'oak',-2.0,.48,-.06,{pitch:.178,ry:PI/2});b.box(.11,.06,2.15,'honey',-2.0,.97,-.06,null,.012);yield;
 /* the bench: a thick top, four legs, a shelf below */
 const BX=-.35,BZ=-.66,H=.86;for(let i=0;i<4;i++)b.box(2.86,.075,.172,i%2?'cut':'oak',BX,H,BZ-.262+i*.175,null,.01);for(const x of[-1.28,1.28])for(const z of[-.25,.25])b.box(.11,H-.03,.11,'honey',BX+x,(H-.03)/2,BZ+z,null,.012);b.box(2.55,.11,.05,'honey',BX,H-.11,BZ+.29,null,.01);b.box(2.5,.04,.50,'oak',BX,.24,BZ,null,.008);
 /* the vice at its end: two jaws, a screw, a bar through its head */
 {const x=BX+1.12,z=BZ+.37;b.box(.20,.20,.05,'cut',x,H-.06,z,null,.012);b.box(.20,.20,.05,'cut',x,H-.06,z+.085,null,.012);b.cyl(.016,.016,.20,'iron',x,H-.10,z+.16,[PI/2,0,0],10);b.cyl(.010,.010,.24,'iron',x,H-.10,z+.255,[0,0,PI/2+.3],8);}yield;
 /* on it: a mat, a pad half sewn, scissors, mallet, awls in a block, a bowl of buckles */
 {const mat=stuff('cutting mat','#5c7a5a',.85),pad=cloth(hex(CLOTH,'cream')),red=cloth(hex(CLOTH,'barn'));b.box(.92,.008,.50,mat,BX-.28,H+.042,BZ+.02,[0,.03,0],.004);b.box(.62,.020,.40,pad,BX-.26,H+.056,BZ+.02,[0,.10,0],.010);for(const q of[-1,1]){b.box(.62,.024,.022,red,BX-.26+q*.019,H+.058,BZ+.02+q*.196,[0,.10,0],.006);b.box(.022,.024,.40,red,BX-.26+q*.303,H+.058,BZ+.02-q*.031,[0,.10,0],.006);}
  for(let i=0;i<3;i++)b.box(.60,.003,.005,'snow',BX-.26,H+.068,BZ-.08+i*.10,[0,.10,0],0);
  b.cyl(.045,.045,.13,'cut',BX+.50,H+.084,BZ-.10,[PI/2,0,.5],16);b.cyl(.014,.017,.27,'honey',BX+.60,H+.060,BZ+.07,[PI/2,0,.5],10);
  b.box(.24,.06,.09,'dark',BX+.86,H+.068,BZ-.20,null,.01);for(let i=0;i<5;i++){const x=BX+.77+i*.045;b.cyl(.012,.009,.085,i%2?'honey':'red_',x,H+.150,BZ-.20,[.06*(hash(i,1)-.5),0,.12*(hash(i,2)-.5)],8);b.cyl(.004,.004,.05,K.mats.steel,x,H+.10,BZ-.20,null,6);}
  for(const q of[-1,1]){b.beam([BX+.13,H+.052,BZ+.17],[BX+.13+.16,H+.052,BZ+.17+q*.030],.016,.005,K.mats.steel);b.put(new T.TorusGeometry(.022,.0055,6,14),'iron',BX+.10,H+.053,BZ+.17+q*.026,[PI/2,0,0],null);}
  b.cyl(.075,.050,.045,'terra',BX-.98,H+.060,BZ+.08,null,18);for(let i=0;i<9;i++)b.put(new T.TorusGeometry(.017,.0035,5,12),i%3?'brass':K.mats.steel,BX-.98+.045*Math.cos(i*2.4)*Math.sqrt(i/9),H+.086+.003*i,BZ+.08+.045*Math.sin(i*2.4)*Math.sqrt(i/9),[PI/2+.5*(hash(i,3)-.5),hash(i,4)*3,0],null);}yield;
 /* rolled leather on the shelf, and folded cloth */
 ['chestnut','tan','forest','navy','natural'].forEach((id,i)=>{const m=skin(id),x=BX-1.0+i*.175;b.cyl(.072,.072,.44,m,x,.335,BZ,[PI/2,0,0],18);for(const q of[-1,1])b.put(new T.TorusGeometry(.040,.006,5,16),'soot',x,.335,BZ+q*.221,null,null);});
 ['barn','snow','harbour','straw','pine'].forEach((id,i)=>b.box(.40-.02*hash(i,1),.052,.34,cloth(hex(CLOTH,id)),BX+.42,.288+i*.053,BZ+.01*(hash(i,2)-.5),[0,.08*(hash(i,3)-.5),0],.022));['teal','berry','cream'].forEach((id,i)=>b.box(.38,.056,.34,cloth(hex(CLOTH,id)),BX+.90,.290+i*.057,BZ,[0,.06*(hash(i,7)-.5),0],.024));yield;
 /* thread: a board of pegs with a cone of every colour */
 {const cols=['snow','straw','sun','orange','scarlet','berry','rose','lilac','violet','harbour','denim','sky','teal','mint','pine','olive','sand','cocoa'];b.box(1.50,.66,.03,'dark',BX-.55,1.34,-1.10,null,.008);cols.forEach((id,i)=>{const x=BX-1.20+(i%6)*.26,z=-1.045,y0=1.56-Math.floor(i/6)*.215,m=stuff('thread '+id,hex(CLOTH,id),.72);b.cyl(.005,.005,.15,'honey',x,y0,z,[.35,0,0],6);b.cyl(.026,.052,.125,m,x,y0+.012,z,[.35,0,0],16);b.cyl(.055,.055,.010,'cut',x,y0-.052,z-.022,[.35,0,0],16);});
  /* tools on the wall beside it */
  b.box(1.30,.05,.03,'honey',1.02,1.60,-1.105,null,.008);for(let i=0;i<5;i++){const x=.50+i*.25;b.cyl(.006,.006,.07,'iron',x,1.60,-1.07,[PI/2,0,0],6);if(i===0){b.cyl(.014,.014,.22,'honey',x,1.47,-1.075,null,8);b.put(new T.TorusGeometry(.055,.008,6,18,PI),K.mats.steel,x,1.37,-1.075,[PI,0,0],null);}else if(i===1){b.cyl(.013,.015,.24,'honey',x,1.43,-1.075,null,8);b.box(.10,.055,.05,'iron',x,1.56,-1.075,null,.01);}else if(i===2){b.put(new T.TorusGeometry(.085,.012,8,26),skin('tan'),x,1.505,-1.072,null,null);b.put(new T.TorusGeometry(.075,.010,8,26),skin('black'),x+.01,1.495,-1.055,null,null);}else if(i===3){for(const q of[-1,1])b.beam([x+q*.012,1.58,-1.075],[x-q*.035,1.30,-1.075],.016,.008,K.mats.steel);}else{b.put(new T.TorusGeometry(.055,.014,6,22,PI*1.55),'iron',x,1.515,-1.072,[0,0,PI*.72],null);}}}yield;
 /* hides over a pole under the roof, on the right */
 {b.log([.95,2.14,-.52],[1.94,2.14,-.52],.032,'honey');b.log([.95,2.14,.16],[1.94,2.14,.16],.032,'honey');[['chestnut',1.22,-.52],['forest',1.66,-.52],['natural',1.26,.16],['havana',1.68,.16]].forEach(([id,x,z],i)=>{const m=skin(id);b.put(hide(T,i*1.7),m,x,2.165,z-.012,[0,0,0],null,[.92,.86+.10*hash(i,6),1]);b.put(hide(T,i*1.7+3),m,x,2.165,z+.012,[0,PI,0],null,[.92,.40,1]);});}yield;
 /* baskets of wool at the front */
 {const FLEECE=[1,2,3].map(seed=>woolShape(T,{lumps:3,wisps:30,seed,hang:.3}));const basket=(x,z,r,h,n)=>{for(let j=0;j<7;j++)b.put(new T.TorusGeometry(r*(.80+.20*j/6),.020,6,26),'straw',x,.045+j*h/6.6,z,[PI/2,0,0],null);b.cyl(r*.99,r*.79,h*.94,'straw',x,h*.5,z,null,22,true);b.cyl(r*.78,r*.78,.02,'straw',x,.03,z,null,18);for(const q of[-1,1])b.put(new T.TorusGeometry(.055,.012,6,14,PI),'straw',x+q*r*1.0,h+.02,z,[0,PI/2,0],null);
   for(let i=0;i<n;i++){const a=i*2.39996,d=r*.80*Math.sqrt((i+.4)/n),k=.085+.035*hash(i,8);b.put(FLEECE[i%3],wool,x+Math.cos(a)*d,h+.040-.16*(d/r)**2+.03*hash(i,9),z+Math.sin(a)*d,[hash(i,1)*.9-.4,hash(i,2)*6,hash(i,3)*.9-.4],null,[k*13,k*13,k*13]);}};
  basket(1.58,.82,.27,.36,26);basket(1.02,1.0,.21,.28,18);basket(-1.60,-.30,.20,.30,16);}yield;
 /* balls of yarn in a low crate */
 {b.box(.50,.02,.34,'oak',-1.55,.03,.62,null,.005);for(const q of[-1,1]){b.box(.50,.16,.02,'oak',-1.55,.10,.62+q*.17,null,.005);b.box(.02,.16,.34,'oak',-1.55+q*.25,.10,.62,null,.005);}['teal','sun','berry','sky','pine','coral'].forEach((id,i)=>{const m=stuff('yarn '+id,hex(CLOTH,id),.95),x=-1.69+(i%3)*.145,z=.545+Math.floor(i/3)*.145;b.ball(.072,.072,.072,m,x,.135,z,[i,i*2,0],14);for(let j=0;j<5;j++)b.put(new T.TorusGeometry(.0705,.0042,5,24),m,x,.135,z,[j*.7+i,j*1.9,0],null);});}yield;
 /* the saddle stand */
 {const x=1.10,z=-.02;for(const q of[-1,1]){b.beam([x+q*.27,.80,z],[x+q*.34,0,z-.24],.055,.055,'honey');b.beam([x+q*.27,.80,z],[x+q*.34,0,z+.24],.055,.055,'honey');b.box(.05,.05,.40,'honey',x+q*.32,.22,z,null,.008);}b.box(.62,.05,.05,'honey',x,.22,z,null,.008);for(const q of[-1,1])b.box(.66,.032,.20,'cut',x,.845,z+q*.085,[q*.62,0,0],.012);b.box(.66,.04,.07,'cut',x,.905,z,null,.012);}yield;
 /* the rail where the horse waits, with a ring; a sign above */
 {for(const x of[-1.5,1.5]){b.box(.13,1.16,.13,'honey',x,.50,1.92,null,.02);b.box(.17,.04,.17,'honey',x,1.10,1.92,null,.012);}b.log([-1.62,.92,1.92],[1.62,.92,1.92],.052,'honey');b.put(new T.TorusGeometry(.045,.009,7,18),'iron',.55,.85,1.975,[0,.3,0],null);
  b.box(1.72,.36,.045,'dark',0,2.26,1.20,null,.012);X.words(b,'BO’S BENCH',1.60,.30,0,2.26,1.226,0,'#f4e3bf');for(const q of[-1,1])b.cyl(.005,.005,.10,'iron',q*.70,2.43,1.20,null,6);}
 X.lantern(b,-2.0,1.78,1.42,1.0,[0,.20]);
 b.solid(4.0,1.8,.14,0,0,-1.14);b.solid(.14,1.0,2.1,-2.0,0,-.06);b.solid(2.86,.9,.72,BX,0,BZ);for(const x of[-2,2])b.solid(.18,2.4,.18,x,0,1.12);b.solid(3.1,1.05,.14,0,0,1.92);b.solid(.66,.9,.5,1.10,0,-.02);b.solid(1.1,.4,.6,1.35,0,.9);b.solid(4.9,.5,3.4,0,2.9,0);
 return yield* b.finish();
}
export async function buildShed(G){
 const kit=await workshop(G),W=G.world,y=level(W),root=await inSteps(shed(kit,y));root.userData.floor=y;
 return {root,y,X:kit.X};
}
