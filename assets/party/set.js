/* The Lantern Meadow, built: a mast with strings of flags to eight posts, a paper lantern on every post, a tent with a cake for horses, a
   gramophone that plays, presents, and round about it things one can hide behind with a horse. Everything is told from the mast: +z is the
   side of the tent, -z the way in. Built from the pieces of the houses (assets/homes/parts.js). Metres. */
import {inSteps,nextPicture} from '../in-steps.mjs?v=1';
import {workshop} from '../valley-tales/smithy.js?v=light-1';
import {GROUND,COVER,COLOURS} from './plan.mjs?v=1';
import {N,POST,SPOT,TAU,post,spot} from './rules.mjs?v=1';
const PI=Math.PI,MAST=6.9,TOP=3.95,ARM=.62,GLOBE=2.52,GATE=17.9;
export const HORN={x:0,y:1.62,z:0};
const lerp=(a,b,t)=>a+(b-a)*t;
function grid(T,n,m,at){const P=[],U=[],I=[];for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){const [x,y,z,u,v]=at(i/n,j/m);P.push(x,y,z);U.push(u,v);}for(let j=0;j<m;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i,b=a+1,c=a+n+1,d=c+1;I.push(a,b,c,b,d,c);}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();return g;}
/** loose stalks, lying about a point */
function stalks(T,hash,w,d,n,seed,up=.03){const P=[],N_=[],U=[],I=[];for(let i=0;i<n;i++){const a=hash(i,seed)*TAU,r=Math.sqrt(hash(i,seed+1)),x=Math.cos(a)*r*w/2,z=Math.sin(a)*r*d/2,t=hash(i,seed+3)*TAU,l=.10+.14*hash(i,seed+4),s=.0042+.0026*hash(i,seed+5),y=.006+up*hash(i,seed+6)*(1.1-r),c=Math.cos(t),q=Math.sin(t),b=.014*hash(i,seed+7),v=hash(i,seed+8);
  for(let k=0;k<3;k++){const u=(k-1)*l,h=y+(k===1?b:0);P.push(x+c*u-q*s,h,z+q*u+c*s,x+c*u+q*s,h,z+q*u-c*s);N_.push(0,1,0,0,1,0);U.push(v,k*.3,v+.02,k*.3);}const o=i*6;I.push(o,o+2,o+1,o+1,o+2,o+3,o+2,o+4,o+3,o+3,o+4,o+5);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N_,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);return g;}
/** a point on the string from a to b that hangs through by `drop` */
const line=(a,b,drop,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t)-drop*4*t*(1-t),lerp(a[2],b[2],t)];
/** the sixteen strings of flags: from the mast to every post, and from post to post */
const STRINGS=(()=>{const l=[];for(let i=0;i<N;i++){const p=post(i),q=post(i+1);l.push({a:[0,MAST-.55,0],b:[p.x,TOP-.05,p.z],drop:.62});l.push({a:[p.x,TOP-.07,p.z],b:[q.x,TOP-.07,q.z],drop:.42});}for(const s of[-1,1])l.push({a:[0,TOP,-POST],b:[s*2.3,4.15,-GATE],drop:.5});return l;})();

function* ring(kit,ground){
 const {T,Part,K,hash}=kit.X,X=kit.X,b=new Part('Lantern Meadow | ring'),g0=ground(0,0);
 /* the mast: a peeled trunk in a ring of stones */
 b.at(0,g0,0);b.lathe([[.135,-.4],[.13,.3],[.105,3],[.082,MAST-.1],[.05,MAST],[0,MAST]],'honey',0,0,0,18);b.cyl(.15,.15,.05,K.mats.brass,0,MAST-.52,0,null,20);b.ball(.10,.10,.10,K.mats.brass,0,MAST+.07,0,null,18);b.solid(.34,3,.34,0,0,0);
 for(let i=0;i<9;i++){const a=i/9*TAU,r=.52+.05*hash(i,2);b.ball(.17+.05*hash(i,1),.13+.04*hash(i,3),.15+.04*hash(i,5),'darkstone',Math.sin(a)*r,.05,Math.cos(a)*r,[0,a*1.7,0],9);}yield;
 /* on top a big golden horseshoe, open to the sky */
 {const p=[];for(let i=0;i<=20;i++){const a=(i/20*1.56-.78)*PI;p.push(new T.Vector3(Math.sin(a)*.30*(1-.10*Math.abs(i/10-1)**3),-Math.cos(a)*.34,0));}const g=new T.TubeGeometry(new T.CatmullRomCurve3(p),34,.046,8,false);g.scale(1,1,.6);b.put(g,K.mats.brass,0,MAST+.50,0,null,null);}yield;
 /* eight posts with an arm that reaches outwards */
 for(let i=0;i<N;i++){const p=post(i),a=i*TAU/N,y=ground(p.x,p.z);b.at(p.x,y,p.z,a);b.cyl(.052,.07,TOP+.3,'honey',0,TOP/2-.15,0,null,12);b.ball(.085,.085,.085,X.paint('party ball','#f0e4c6'),0,TOP+.06,0,null,14);b.cyl(.085,.085,.035,K.mats.brass,0,TOP-.03,0,null,14);
  b.beam([0,2.98,0],[0,3.06,ARM+.06],.036,.044,'honey');b.beam([0,2.62,0],[0,3.03,ARM*.62],.028,.032,'honey');b.cyl(.005,.005,.22,'iron',0,2.93,ARM,null,6);b.solid(.2,2.4,.2,0,0,0);
  for(let k=0;k<4;k++){const q=k/4*TAU+i;b.ball(.10,.07,.09,'darkstone',Math.sin(q)*.14,.02,Math.cos(q)*.14,[0,q,0],8);}yield;}
 /* the way in: two posts, a board between them, high enough for a rider */
 {const y=ground(0,-GATE);b.at(0,y,-GATE);for(const q of[-1,1]){b.cyl(.075,.09,4.9,'honey',q*2.3,2.25,0,null,14);b.ball(.11,.11,.11,X.paint('party ball','#f0e4c6'),q*2.3,4.76,0,null,14);b.solid(.24,3,.24,q*2.3,0,0);b.beam([q*2.3,3.55,0],[q*1.35,4.08,0],.06,.07,'honey');}b.beam([-2.55,4.12,0],[2.55,4.12,0],.10,.12,'honey');b.box(3.5,.52,.055,'beam',0,4.52,0,null,.016);for(const q of[-1,1])b.box(3.6,.05,.075,K.mats.brass,0,4.52+q*.265,0,null,.01);for(const s of[-1,1])X.words(b,'The Lantern Meadow',3.1,.36,0,4.52,s*.031,s<0?PI:0,'#f4e3b4',700);}yield;
 /* the cords the flags hang on */
 b.at(0,0,0);for(const s of STRINGS){const o=[];for(let k=0;k<=8;k++){const p=line(s.a,s.b,s.drop,k/8),low=s.a[0]||s.a[2]?0:0;o.push([p[0],p[1]+lerp(s.a[0]||s.a[2]?ground(s.a[0],s.a[2]):g0,ground(s.b[0],s.b[2]),k/8)+low,p[2]]);}b.tube(o,.006,'straw',4);}yield;
 return yield* b.finish();
}
function* middle(kit,ground){
 const X=kit.X,{T,Part,K,hash}=X,b=new Part('Lantern Meadow | gramophone');const at=(r,a)=>[Math.sin(a)*r,Math.cos(a)*r];
 /* an old barrel with the gramophone on it */
 {const [x,z]=at(1.15,PI);b.at(x,ground(x,z),z,PI);if(!b.scan('wine_barrel_01',{h:.96}))b.cyl(.34,.34,.94,'oak',0,.47,0,null,22);b.box(.50,.05,.50,'beam',0,1.0,0,null,.014);b.box(.44,.17,.44,X.wood('gramophone box','#6d3f22'),0,1.105,0,null,.016);b.box(.48,.028,.48,X.wood('gramophone box','#6d3f22'),0,1.20,0,null,.010);b.cyl(.158,.158,.014,K.mats.steel,0,1.222,.02,null,32);b.solid(.66,1.3,.66,0,0,0);
  for(const q of[-1,1])for(const s of[-1,1])b.ball(.022,.022,.022,K.mats.brass,q*.215,1.025,s*.215,null,10);b.cyl(.010,.010,.16,K.mats.steel,.28,1.11,.05,[0,0,PI/2],8);b.cyl(.009,.009,.09,K.mats.steel,.355,1.07,.05,null,8);b.cyl(.016,.016,.06,'beam',.385,1.03,.05,[0,0,PI/2],10);yield;
  /* the horn: a bent pipe that opens like a flower, eight petals */
  b.tube([[-.10,1.235,-.15],[-.10,1.36,-.18],[-.06,1.48,-.20],[0,1.56,-.16],[0,1.60,-.06]],.020,K.mats.brass,10);b.tube([[-.10,1.30,-.15],[-.02,1.315,-.06],[.02,1.27,.02]],.009,K.mats.steel,8);b.cyl(.020,.016,.024,K.mats.steel,.02,1.255,.02,null,12);
  const H=grid(T,96,16,(i,j)=>{const a=i*TAU,r=.020+.335*j**2.3,pet=1+.075*j**3*Math.abs(Math.cos(a*4)),d=.60*j-.045*j**6*(1-Math.abs(Math.cos(a*4)));return[Math.cos(a)*r*pet,Math.sin(a)*r*pet,d,i*8,j];}),m=K.mats.brass.clone();m.name='Lantern Meadow | horn';m.side=T.DoubleSide;b.put(H,m,0,1.60,-.07,[-.34,0,0],null);}yield;
 /* hay to sit on, and apples for everybody */
 const bale=(x,y,z,ry,k=1)=>{b.put(soft(T,1.06*k,.46,.52,hash),'straw',x,y+.23,z,[0,ry,0],null);for(const q of[-1,1])b.put(new T.TorusGeometry(.35,.006,4,4),'red',x+Math.cos(ry)*q*.25*k,y+.23,z-Math.sin(ry)*q*.25*k,[0,ry+PI/2,0],null,[1.07,.95,1]);};
 for(const a of[.75,-.75,2.35,-2.35]){const [x,z]=at(2.35,a),y=ground(x,z);b.at(x,y,z,a);bale(0,0,0,0);b.solid(1.1,.46,.55,0,0,0);b.put(stalks(T,hash,2,1.3,160,20+a*9|0),'straw',0,.005,0,null,null);yield;}
 {const [x,z]=at(1.5,1.55);b.at(x,ground(x,z),z,.4);b.cyl(.33,.28,.52,'oak',0,.26,0,null,20);for(const y of[.10,.42])b.cyl(.337-.05*(1-y/.52),.332-.05*(1-y/.52),.035,'iron',0,y,0,null,20,true);for(let i=0;i<26;i++){const a=i*2.4,r=.255*Math.sqrt((i%19)/19);b.ball(.048,.045,.048,i%5?'apple':'pear',Math.cos(a)*r,.515+(i>18?.05:0),Math.sin(a)*r,[a,i,0],9);}b.solid(.66,.5,.66,0,0,0);}yield;
 return yield* b.finish();
}
/** a bale or a heap with soft edges that is not quite even */
function soft(T,w,h,d,hash){const g=new T.BoxGeometry(w,h,d,12,6,7),p=g.attributes.position,U=g.attributes.uv,n=g.attributes.normal;for(let i=0;i<p.count;i++){const x=p.getX(i)/w*2,y=p.getY(i)/h*2,z=p.getZ(i)/d*2,l=Math.max(Math.abs(x),Math.abs(y),Math.abs(z)),e=(Math.abs(x)>.9)+(Math.abs(y)>.9)+(Math.abs(z)>.9),k=e>2?.93:e>1?.965:1,w0=1+.016*Math.sin(p.getX(i)*23+p.getY(i)*17)+.014*Math.sin(p.getZ(i)*29+p.getY(i)*11);p.setXYZ(i,p.getX(i)*k*w0,p.getY(i)*k*w0,p.getZ(i)*k*w0);const a=Math.abs(n.getY(i))>.5?[x*w/2,z*d/2]:Math.abs(n.getX(i))>.5?[z*d/2,y*h/2]:[x*w/2,y*h/2];U.setXY(i,a[0]*1.3,a[1]*1.3);}g.computeVertexNormals();return g;}

/* ---- the things round about ---- */
function* rick(X,b){const {T,hash}=X;
 b.lathe([[2.02,-.15],[2.05,.42],[2.22,.92],[2.36,1.18],[2.28,1.45],[1.75,1.98],[.95,2.72],[.30,3.30],[0,3.45]],'thatch',0,0,0,40);b.cyl(.05,.06,.9,'honey',0,3.6,0,null,10);b.ball(.16,.10,.16,'ridge',0,3.42,0,null,12);yield;
 for(const y of[1.62,2.36]){const r=y<2?2.16:1.38;b.put(new T.TorusGeometry(r,.018,5,40),'straw',0,y,0,[PI/2,0,0],null);}b.put(stalks(T,hash,6.4,6.4,900,51,.05),'straw',0,.005,0,null,null);yield;
 /* a ladder and a fork, as if somebody had only gone for a drink */
 for(const q of[-1,1])b.beam([q*.20-.9,0,-2.72],[q*.17-.9,2.62,-1.32],.05,.035,'oak');for(let i=0;i<8;i++){const t=(i+.6)/8.4;b.beam([-1.10+.03*t,2.62*t,-2.72+1.4*t],[-.70-.03*t,2.62*t,-2.72+1.4*t],.03,.03,'oak');}
 b.beam([1.05,0,-2.55],[.95,1.5,-1.95],.032,.032,'honey');for(const q of[-1,0,1])b.beam([.945+q*.05,1.5,-1.95],[.925+q*.085,1.86,-1.80],.010,.010,'iron');b.beam([.865,1.515,-1.945],[1.025,1.515,-1.945],.012,.012,'iron');b.solid(4.1,3,3.0,0,0,0);b.solid(3.0,3,4.1,0,0,0);yield;}
function* bales(X,b){const {T,hash}=X;
 for(let r=0;r<5;r++){const n=r%2?4:5,w=1.08;for(let i=0;i<n-(r===4?2:0);i++){const x=(i-(n-1)/2+(r===4?1:0))*w+.03*(hash(i,r)-.5),z=.05*(hash(i,r+7)-.5);for(const s of r<4?[-.28,.28]:[0]){b.put(soft(T,1.05,.49,.54,hash),'straw',x,.25+r*.485,z+s,[0,.05*(hash(i,r+3)-.5),0],null);for(const q of[-1,1])b.put(new T.TorusGeometry(.366,.006,4,4),'red',x+q*.26,.25+r*.485,z+s,[0,PI/2,0],null,[1.06,.97,1]);}}yield;}
 b.put(stalks(T,hash,7,2.6,520,61,.04),'straw',0,.005,0,null,null);b.solid(5.3,2.45,1.15,0,0,0);yield;}
function* logs(X,b){const {hash}=X;const R=.235;for(let r=0;r<6;r++){const n=9-r;for(let i=0;i<n;i++){const z=(i-(n-1)/2)*R*1.96;b.log([-2.5+.12*(hash(i,r)-.5),R+r*R*1.70,z],[2.5+.12*(hash(i,r+5)-.5),R+r*R*1.70,z],R*(.94+.1*hash(i,r+9)),'honey');}yield;}for(const q of[-1,1])for(const s of[-1,1])b.beam([q*1.9,-.2,s*2.25],[q*1.9,1.35,s*2.02],.11,.11,'honey');b.solid(5.0,1.3,4.0,0,0,0);b.solid(5.0,2.3,2.2,0,0,0);yield;}
function* wagon(X,b,kit){const {T,K}=X;
 /* the little house on wheels of the people who bring the music: a round roof, a door, a window with a lamp behind it */
 const W=2.05,L=4.1,y=.82,H=1.72;for(const sx of[-1,1])for(const sz of[-1,1]){const r=sx<0?.44:.52,cx=sx*1.25,cz=sz*.98;b.put(new T.TorusGeometry(r,.045,8,34),'oak',cx,r+.02,cz,null,null);b.put(new T.TorusGeometry(r+.035,.014,5,34),'iron',cx,r+.02,cz,null,null,[1,1,2.6]);b.cyl(.085,.085,.16,'beam',cx,r+.02,cz,[PI/2,0,0],14);for(let k=0;k<10;k++){const a=k/10*TAU;b.beam([cx+Math.cos(a)*.07,r+.02+Math.sin(a)*.07,cz],[cx+Math.cos(a)*(r-.03),r+.02+Math.sin(a)*(r-.03),cz],.032,.036,X.paint('party spokes','#efe2c4'));}}yield;
 b.box(L,.12,W,'beam',0,y-.07,0,null,.02);X.planks(b,L,H,.045,kit.cloth.wood,0,y+H/2,W/2,{pitch:.17});X.planks(b,L,H,.045,kit.cloth.wood,0,y+H/2,-W/2,{pitch:.17});for(const q of[-1,1])X.planks(b,W,H,.045,kit.cloth.wood,q*L/2,y+H/2,0,{pitch:.17,ry:PI/2});yield;
 for(const q of[-1,1])for(const s of[-1,1])b.box(.09,H+.06,.09,'cream',q*L/2,y+H/2,s*W/2,null,.014);for(const s of[-1,1]){b.box(L+.12,.10,.075,'cream',0,y+H,s*(W/2+.01),null,.014);b.box(L+.06,.08,.07,'cream',0,y+.03,s*(W/2+.01),null,.012);}yield;
 /* the roof: an arch of boards covered with canvas */
 b.put(grid(T,2,22,(i,j)=>{const a=PI*j;return[(i-.5)*(L+.66),y+H+.02+Math.sin(a)*.60,Math.cos(a)*(W/2+.16),i*3,j*2.2];}),kit.roof,0,0,0,null,null);for(const q of[-1,1]){const s=new T.Shape();s.moveTo(-W/2,0);s.lineTo(W/2,0);s.absellipse(0,0,W/2,.56,0,PI,false);b.put(new T.ExtrudeGeometry(s,{depth:.05,bevelEnabled:false,curveSegments:18}),kit.cloth.wood,q*(L/2)-.025*0,y+H,0,[0,PI/2,0],'level');
  for(let k=0;k<13;k++){const a=(k+.5)/13*PI;b.ball(.055,.055,.02,'cream',q*(L/2+.34),y+H-.03+Math.sin(a)*.60,Math.cos(a)*(W/2+.15),[0,PI/2,0],10);}}b.cyl(.07,.07,.62,'iron',-1.1,y+H+.72,-.35,null,12);b.cyl(.13,.10,.07,'iron',-1.1,y+H+1.05,-.35,null,12);yield;
 /* towards the ring: window with shutters and flowers, and the door with its steps */
 const z=-W/2-.03;b.box(.86,.74,.03,'pane',-.75,y+1.02,z+.005,null,0);for(const q of[-1,1]){b.box(.06,.82,.05,'cream',-.75+q*.44,y+1.02,z-.01,null,.01);b.box(.92,.06,.05,'cream',-.75,y+1.02+q*.39,z-.01,null,.01);b.box(.36,.80,.03,kit.cloth.trim,-.75+q*.68,y+1.02,z-.01,null,.008);}b.box(.03,.74,.04,'cream',-.75,y+1.02,z-.01,null,0);b.box(.86,.03,.04,'cream',-.75,y+1.02,z-.01,null,0);b.box(1.0,.17,.20,'cream',-.75,y+.50,z-.11,null,.014);
 b.box(.80,1.50,.05,kit.cloth.trim,.95,y+.80,z-.005,null,.012);for(const q of[-1,1])b.box(.06,1.58,.07,'cream',.95+q*.43,y+.80,z-.01,null,.01);b.box(.94,.06,.07,'cream',.95,y+1.59,z-.01,null,.01);b.ball(.026,.026,.026,K.mats.brass,.66,y+.78,z-.06,null,10);for(let i=0;i<3;i++)b.box(.78,.045,.24,'oak',.95,y-.10-i*.25,z-.16-i*.24,null,.01);for(const q of[-1,1])b.beam([.95+q*.37,y-.06,z-.05],[.95+q*.37,.02,z-.80],.045,.10,'oak');
 X.lantern(b,.28,y+1.15,z-.16,.85,[0,-.16]);b.solid(L,2.9,W,0,.2,0);b.solid(.8,.5,.8,.95,0,z-.45);yield;}
/** the same leafy hedge that runs along the lanes (roadside-hedge.mjs); planted further below, when the lanes have theirs */
function* hedge(X,b){b.solid(5.2,2.4,1.1,0,0,0);yield;}
/** where so many hooves go round, and in through the gate, the earth shows through the grass */
function trodden(X,T,root){const {soft}=X,x0=GROUND.x,z0=GROUND.z,worn=(u,v)=>.42*Math.sin(u*1.3+v*.8)+.30*Math.sin(v*2.1-u*1.2)+.22*Math.sin(u*3.9+v*3.1)+.16*Math.sin(v*6.3-u*5.2),g=new T.Group();g.name='Lantern Meadow | trodden earth';g.position.set(-x0,0,-z0);
 g.add(X.ground({x0:x0-18,z0:z0-23,x1:x0+18,z1:z0+18,step:.6,up:.03,name:'party ring',map:'dry-ground/sandy_gravel_02_diff_1k.jpg',k:2.2,color:'#c9b48c',gain:1.35,own:.2,shape:(x,z)=>{const u=x-x0,v=z-z0,o=Math.hypot(u,v),w=worn(u,v),way=1-soft(.5,1.9,Math.abs(o-13.7)+w*.8),inn=v<-12?(1-soft(.5,1.8,Math.abs(u+.3*Math.sin(v*.9))+w*.7))*soft(-22.5,-18,v):0,mid=(1-soft(1.6,3.2,o+w*.6))*.8;return Math.max(way,inn,mid)*(.60+.16*w);}}));root.add(g);}
function plant(G,T,root){const art=G.worldPaths?.hedgeArt,c=COVER.find(c=>c.id==='hedge');if(!art?.plant)return false;const tx=Math.cos(c.turn),tz=-Math.sin(c.turn),leaves=new T.Group();leaves.name='Lantern Meadow | hedge';leaves.position.set(-GROUND.x,0,-GROUND.z);art.plant(Array.from({length:12},(_,i)=>{const s=-2.55+i*.465;return{x:GROUND.x+c.x+tx*s,z:GROUND.z+c.z+tz*s,tx,tz,nx:-tz,nz:tx,h:2.22+.16*Math.sin(i*2.1)+.08*Math.sin(i*5.3),d:1.28};}),leaves,'Lantern Meadow | hedge');root.add(leaves);return true;}
function* tent(X,b,kit){const {T,K,hash}=X,R=2.75,w=2.25,F=kit.awning,poles=10,open=.62;
 /* it stands with its open side towards the mast: that is the -z of its own frame turned round, so the door looks along +z here */
 for(let i=0;i<poles;i++){const a=(i+.5)/poles*TAU;b.cyl(.032,.036,w+.35,'honey',Math.sin(a)*R,w/2-.16,Math.cos(a)*R,null,10);}b.cyl(.045,.055,4.6,'honey',0,2.1,0,null,12);yield;
 const cloth=(a0,a1,n,f)=>grid(T,n,10,(i,j)=>{const a=lerp(a0,a1,i),rip=.030*Math.sin(a*26)*(.15+j),[r,y]=f(j,a);return[Math.sin(a)*(r+rip),y,Math.cos(a)*(r+rip),a*R/.52,y*.5];});
 b.put(cloth(open,TAU-open,130,j=>[R+.02+.05*j,w*(1-j)+.02]),F,0,0,0,null,null);yield;
 /* the two wings of the door, tied back */
 for(const q of[-1,1])b.put(grid(T,14,12,(i,j)=>{const a=q*(open-.02-i*.34*(1-Math.sin(PI*Math.min(1,j*1.25))*.78)),r=R+.05+.05*Math.sin(i*19)*(.4+j*.4);return[Math.sin(a)*r,w*(1-j)+.02,Math.cos(a)*r,i*1.4,j*1.1];}),F,0,0,0,null,null);
 b.put(grid(T,120,14,(i,j)=>{const a=i*TAU,k=Math.cos(a*poles/2+PI/2)**2,r=lerp(R+.10,.05,j),y=w+.02+1.62*j**1.16-.16*Math.sin(PI*j)-.03*k*(1-j);return[Math.sin(a)*r,y,Math.cos(a)*r,a*R/.52*(1-.0*j),j*3];}),F,0,0,0,null,null);yield;
 b.put(grid(T,240,3,(i,j)=>{const a=i*TAU,n=34,q=(i*n)%1,low=.19*(.60+.40*Math.sqrt(Math.max(0,1-(2*(i===1?0:q)-1)**2))),r=R+.115+.014*Math.sin(a*41)*j;return[Math.sin(a)*r,w+.03-low*j,Math.cos(a)*r,i*n*.5,j*.3];}),F,0,0,0,null,null);b.ball(.085,.085,.085,K.mats.brass,0,w+1.70,0,null,14);b.cyl(.010,.010,.55,'iron',0,w+2.0,0,null,6);yield;
 /* the table with the cake */
 const cream=X.M('cloth');b.cyl(.86,.86,.03,'oak',0,.80,.35,null,36);b.put(grid(T,110,6,(i,j)=>{const a=i*TAU,r=.885+.035*Math.sin(a*17)*j+.03*j;return[Math.sin(a)*r,.822-.50*j,.35+Math.cos(a)*r,a*1.6,j*.9];}),cream,0,0,0,null,null);{const g=new T.CircleGeometry(.885,60);g.rotateX(-PI/2);b.put(g,cream,0,.823,.35,null,'plan');}b.solid(1.7,.8,1.7,0,0,.35);yield;
 const ice=X.surface('cake icing','#f6ecd8',{rough:.55}),sponge=X.surface('carrot cake','#a8632c',{rough:.9}),green=X.surface('carrot leaf','#5f8f3a',{rough:.8}),car=X.surface('carrot','#e07a24',{rough:.5});
 b.cyl(.37,.37,.018,K.mats.steel,0,.842,.35,null,36);let y=.852;for(const [r,h]of[[.315,.155],[.225,.135],[.14,.115]]){b.lathe([[r*.985,0],[r,.012],[r,h-.02],[r*.965,h],[0,h+.004]],r>.3?sponge:sponge,0,y,.35,44);b.put(grid(T,96,4,(i,j)=>{const a=i*TAU,d=.030+.028*(.5+.5*Math.sin(a*9+r*40))*(.6+.4*Math.sin(a*4));return[Math.sin(a)*(r+.007),h+.003-d*j,Math.cos(a)*(r+.007),i,j];}),ice,0,y,.35,null,null);{const g=new T.CircleGeometry(r+.0075,48);g.rotateX(-PI/2);b.put(g,ice,0,y+h+.0055,.35,null,null);}
  const n=Math.round(r*42);for(let i=0;i<n;i++){const a=i/n*TAU;b.ball(.016,.014,.016,i%2?ice:'apple',Math.sin(a)*(r-.022),y+h+.014,.35+Math.cos(a)*(r-.022),null,9);}y+=h;yield;}
 for(const [x,z,t]of[[0,0,0],[.055,.03,.32],[-.05,.035,-.30]]){const g=new T.ConeGeometry(.022,.13,12);b.put(g,car,x,y+.055,.35+z,[PI+t*.3,0,t],null);for(let k=0;k<4;k++)b.put(new T.ConeGeometry(.006,.055,5),green,x+.010*Math.cos(k*1.6),y+.135,.35+z+.010*Math.sin(k*1.6),[.25*Math.sin(k*1.6),0,-.25*Math.cos(k*1.6)],null);}
 for(let i=0;i<5;i++){const a=1.1+i*1.02,x=Math.sin(a)*.62,z=.35+Math.cos(a)*.62;b.lathe([[0,.006],[.085,.008],[.115,.020],[.118,.024],[.085,.014],[0,.012]],K.mats.steel,x,.826,z,24);for(let k=0;k<4;k++)b.ball(.030,.016,.030,k%2?sponge:car,x+.045*Math.cos(k*1.57),.852,z+.045*Math.sin(k*1.57),null,9);}yield;
 for(const [x,z]of[[-.38,.02],[.40,.05]])b.lathe([[.052,0],[.072,.05],[.066,.13],[.044,.18],[.050,.215],[.045,.215],[.040,.18],[.06,.12],[0,.10]],X.surface('blue jug','#5f86a0',{rough:.28}),x,.826,.35+z-.2,24);
 b.put(stalks(T,hash,4.6,4.6,420,71),'straw',0,.005,0,null,null);X.lantern(b,0,1.72,.12,.95);b.cyl(.006,.006,.30,'iron',0,2.27,.12,null,6);
 {const {solid}=b;for(let i=0;i<9;i++){const a=open+(i+.5)/9*(TAU-2*open);b.solid(1.5,2.2,.16,Math.sin(a)*R,0,Math.cos(a)*R,a);}b.solid(.3,3,.3,0,0,0);}yield;}
const SHOW={rick,bales,logs,wagon,hedge,tent};

/** What changes: flags, lanterns, light on the ground, presents, the record. Colours are handed to it by name. */
function living(G,kit,ground,small){
 const X=kit.X,{T,K}=X,Q=G.boutique.kit,g=new T.Group();g.name='Lantern Meadow | what changes';const uTime={value:0},M=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),p=new T.Vector3(),s=new T.Vector3(1,1,1),c=new T.Color(),still=m=>{m.onBeforeRender=()=>{};m.frustumCulled=false;return m;};
 /* the flags: one little triangle many times, every one of them in its own wind */
 const flag=new T.BufferGeometry();{const w=.125,h=.34,P=[],U=[],I=[];for(let j=0;j<=4;j++)for(const k of[-1,1]){const t=j/4;P.push(k*w*(1-t*.98),-h*t,0);U.push(.5+k*.5*(1-t),1-t);}for(let j=0;j<4;j++){const a=j*2;I.push(a,a+2,a+1,a+1,a+2,a+3);}flag.setAttribute('position',new T.Float32BufferAttribute(P,3));flag.setAttribute('uv',new T.Float32BufferAttribute(U,2));flag.setIndex(I);flag.computeVertexNormals();}
 const list=[];for(const l of STRINGS){const L=Math.hypot(l.b[0]-l.a[0],l.b[1]-l.a[1],l.b[2]-l.a[2]),n=Math.round(L/(small?.52:.40)),ya=ground(l.a[0],l.a[2]),yb=ground(l.b[0],l.b[2]),turn=Math.atan2(l.b[0]-l.a[0],l.b[2]-l.a[2])-PI/2;for(let i=0;i<n;i++){const t=(i+.5)/n,o=line(l.a,l.b,l.drop,t);list.push([o[0],o[1]+lerp(ya,yb,t)-.004,o[2],turn,i]);}}
 const cloth=new T.MeshStandardMaterial({name:'Lantern Meadow | flags',color:'#ffffff',roughness:.86,side:T.DoubleSide});cloth.normalMap=K.mats.cloth.normalMap;cloth.normalScale=new T.Vector2(.25,.25);cloth.onBeforeCompile=sh=>{sh.uniforms.uTime=uTime;sh.vertexShader='uniform float uTime;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 #ifdef USE_INSTANCING
 float flagAt=instanceMatrix[3].x*1.7+instanceMatrix[3].z*2.3;float flagDown=-position.y/.34;
 transformed.z+=flagDown*flagDown*(.055*sin(uTime*2.1+flagAt)+.030*sin(uTime*4.7+flagAt*2.1+flagDown*2.0)+.035);
 #endif`);};cloth.customProgramCacheKey=()=>'party-flags-1';
 const flags=still(new T.InstancedMesh(flag,cloth,list.length));flags.name='Lantern Meadow | flags';flags.castShadow=!small;flags.receiveShadow=true;list.forEach((o,i)=>{e.set(0,o[3],0);M.compose(p.set(o[0],o[1],o[2]),q.setFromEuler(e),s.set(1,1,1));flags.setMatrixAt(i,M);flags.setColorAt(i,c.set('#ffffff'));});g.add(flags);
 /* the lanterns: paper on rings of wire; each has its own light and its own colour */
 const ball=new T.LatheGeometry(Array.from({length:33},(_,i)=>{const t=i/32,a=-PI/2+PI*(.07+.86*t),r=.265*Math.cos(a)*(1+.022*Math.cos(t*16*TAU/2));return new T.Vector2(Math.max(.05,r),Math.sin(a)*.235);}),30),lit=new T.InstancedBufferAttribute(new Float32Array(N),1);lit.setUsage(T.DynamicDrawUsage);ball.setAttribute('aLit',lit);const mark=new T.InstancedBufferAttribute(new Float32Array(N),1);mark.setUsage(T.DynamicDrawUsage);
 const glowing=(m,key,frag)=>{m.onBeforeCompile=sh=>{sh.vertexShader='attribute float aLit;varying float vLit;varying float vUp;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vLit=aLit;vUp=uv.y;');sh.fragmentShader='varying float vLit;varying float vUp;\n'+frag(sh.fragmentShader);};m.customProgramCacheKey=()=>key;return m;};
 const paper=glowing(new T.MeshStandardMaterial({name:'Lantern Meadow | paper',color:'#ffffff',roughness:.8,side:T.DoubleSide}),'party-paper-1',f=>f.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=mix(diffuseColor.rgb,vec3(1.0,.74,.36),.40)*vLit*(.40+.42*sin(vUp*3.1416));'));
 const globes=still(new T.InstancedMesh(ball,paper,N));globes.name='Lantern Meadow | lanterns';globes.castShadow=true;const caps=still(new T.InstancedMesh(new T.CylinderGeometry(.062,.062,.045,14),K.mats.brass,N*2));caps.name='Lantern Meadow | lantern caps';
 const spots=[...Array(N).keys()].map(i=>{const a=i*TAU/N,r=POST+ARM,x=Math.sin(a)*r,z=Math.cos(a)*r,o=spot(i);return{x,z,y:ground(Math.sin(a)*POST,Math.cos(a)*POST)+GLOBE,gx:o.x,gz:o.z,gy:ground(o.x,o.z)};});
 /* the glow of a lantern in the grass; and where one stands to have it in a game, a ring of light and a soft column that is seen from across */
 const pool=new T.PlaneGeometry(4.6,4.6);pool.rotateX(-PI/2);pool.setAttribute('aLit',lit);pool.setAttribute('aMark',mark);const circle=glowing(new T.MeshBasicMaterial({name:'Lantern Meadow | light in the grass',color:'#ffffff',transparent:true,depthWrite:false,fog:false,toneMapped:false}),'party-pool-1',f=>f.replace('#include <map_fragment>','#include <map_fragment>\n float poolR=length(vPool-.5)*2.0;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.0,.93,.70),.35);diffuseColor.a=vMark*smoothstep(1.0,.90,poolR)*smoothstep(.70,.86,poolR)*.95+(vMark*.16+vLit*.17)*pow(max(0.0,1.0-poolR),1.4);if(diffuseColor.a<.004)discard;'));
 {const was=circle.onBeforeCompile;circle.onBeforeCompile=sh=>{was(sh);sh.vertexShader='attribute float aMark;varying float vMark;varying vec2 vPool;\n'+sh.vertexShader.replace('vUp=uv.y;','vUp=uv.y;vPool=uv;vMark=aMark;');sh.fragmentShader='varying float vMark;varying vec2 vPool;\n'+sh.fragmentShader;};}
 const pools=still(new T.InstancedMesh(pool,circle,N));pools.name='Lantern Meadow | light in the grass';pools.renderOrder=6;
 const shaft=new T.CylinderGeometry(.50,.62,6.5,20,1,true);shaft.translate(0,3.25,0);shaft.setAttribute('aLit',mark);const beam=glowing(new T.MeshBasicMaterial({name:'Lantern Meadow | light column',color:'#ffffff',transparent:true,depthWrite:false,fog:false,toneMapped:false,side:T.DoubleSide,blending:T.AdditiveBlending}),'party-beam-1',f=>f.replace('#include <map_fragment>','#include <map_fragment>\n diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.0,.88,.60),.5);diffuseColor.a=vLit*.42*(1.0-vUp)*(1.0-vUp)*vFace*vFace*smoothstep(0.0,.10,vUp);if(diffuseColor.a<.003)discard;'));/* soft at its sides, as light is */{const was=beam.onBeforeCompile;beam.onBeforeCompile=sh=>{was(sh);sh.vertexShader='varying float vFace;\n'+sh.vertexShader.replace('vUp=uv.y;','vUp=uv.y;vFace=abs(normalize(normalMatrix*normal).z);');sh.fragmentShader='varying float vFace;\n'+sh.fragmentShader;};}const beams=still(new T.InstancedMesh(shaft,beam,N));beams.name='Lantern Meadow | light columns';beams.renderOrder=13;
 spots.forEach((o,i)=>{M.makeTranslation(o.x,o.y,o.z);globes.setMatrixAt(i,M);for(const k of[0,1]){M.makeTranslation(o.x,o.y+(k?.236:-.236),o.z);caps.setMatrixAt(i*2+k,M);}const d=1.2,nx=(ground(o.gx-d,o.gz)-ground(o.gx+d,o.gz))/(2*d),nz=(ground(o.gx,o.gz-d)-ground(o.gx,o.gz+d))/(2*d);q.setFromUnitVectors(p.set(0,1,0),new T.Vector3(nx,1,nz).normalize());M.compose(new T.Vector3(o.gx,o.gy+.06,o.gz),q,s.set(1,1,1));pools.setMatrixAt(i,M);M.makeTranslation(o.gx,o.gy,o.gz);beams.setMatrixAt(i,M);for(const m of[globes,pools,beams])m.setColorAt(i,c.set('#ffc45e'));});
 g.add(globes,caps,pools,beams);
 /* a ribbon that winds round the mast */
 const rib=new T.MeshStandardMaterial({name:'Lantern Meadow | ribbon',color:'#ffffff',roughness:.6,side:T.DoubleSide}),turns=7,y0=ground(0,0),wind=new T.Mesh(grid(T,150,1,(i,j)=>{const y=.5+i*(MAST-1.1),a=i*turns*TAU,r=lerp(.131,.088,y/MAST)+.004;return[Math.sin(a)*r,y0+y+(j-.5)*.20,Math.cos(a)*r,i*20,j];}),rib);wind.name='Lantern Meadow | ribbon';wind.receiveShadow=true;wind.onBeforeRender=()=>{};g.add(wind);
 /* the record on the gramophone */
 const disc=new T.Mesh(new T.CylinderGeometry(.148,.148,.006,40),new T.MeshStandardMaterial({name:'Lantern Meadow | record',color:'#17140f',roughness:.32}));{const label=new T.Mesh(new T.CylinderGeometry(.052,.052,.0068,28),rib);label.position.y=.0004;const dot=new T.Mesh(new T.BoxGeometry(.016,.0072,.045),K.mats.brass);dot.position.set(.030,.0006,0);disc.add(label,dot);}disc.position.set(0,ground(0,-1.15)+1.233,-1.17);disc.name='Lantern Meadow | record';for(const o of[disc,...disc.children])o.onBeforeRender=()=>{};g.add(disc);
 /* five presents */
 const PAPER=[['paperdots','#b5483c','#f6e8cd'],['paperstripe','#3f6d8e','#f2ead6'],['paperflake','#3f7a52','#f4ecd4'],['paperstripe','#c98a28','#fbf0d4'],['paperdots','#6d5292','#f1e5ee']],boxes=PAPER.map(([kind,a,b2],i)=>{const o=new T.Group(),w=.40-.045*(i%3),h=.30-.05*(i%2),an=.15+i*.52-1.05,r=1.35+.22*(i%2),x=Math.sin(an)*r,z=Math.cos(an)*r;o.name='Lantern Meadow | present '+(i+1);o.userData.make=()=>{o.userData.make=null;const box=new T.Mesh(new T.BoxGeometry(w,h,w*.86),Q.fabric(kind,a,b2));box.position.y=h/2;box.castShadow=box.receiveShadow=true;const sat=Q.satin(i%2?'#f3e2b8':'#e8d9b0'),l1=new T.Mesh(new T.BoxGeometry(w+.006,h+.006,.045),sat),l2=new T.Mesh(new T.BoxGeometry(.045,h+.006,w*.86+.006),sat);l1.position.y=l2.position.y=h/2;o.add(box,l1,l2);for(const k of[-1,1]){const t=new T.Mesh(new T.TorusGeometry(.055,.017,6,16),sat);t.scale.set(1,.72,1.3);t.position.set(k*.052,h+.045,0);t.rotation.z=k*.5;t.castShadow=true;o.add(t);}o.traverse(m=>{if(m.isMesh)m.onBeforeRender=()=>{};});};o.position.set(x,ground(x,z),z);o.rotation.y=an+.5*(i%3)-.4;g.add(o);return o;});
 let spin=0,turn=0;const want=new Float32Array(N),now=lit.array,asked=new Float32Array(N),shown=mark.array;
 return{g,disc,boxes,flags,uTime,ribbon:rib,globes,spots,
  /** lantern i wants so much light (0 to 1.6), in this colour; `here` = it is to be had, and the ring under it shines as well */
  light(i,k,col,here=0){want[i]=k;asked[i]=here;if(col){for(const m of[globes,pools,beams]){m.setColorAt(i,c.set(col));m.instanceColor.needsUpdate=true;}}},
  colour(C){list.forEach((o,i)=>flags.setColorAt(i,c.set(C.flags[o[4]%C.flags.length])));flags.instanceColor.needsUpdate=true;rib.color.set(C.cloth[0]);},
  play(on){spin=on?1:0;},/* each is wrapped in a picture of its own: painting five papers in one went with a quarter of a second */async presents(n){boxes.forEach((o,i)=>{o.visible=i<n;});for(const o of boxes.slice(0,n))if(o.userData.make){await nextPicture();o.userData.make?.();}},
  tick(dt){uTime.value+=dt;turn+=(spin*4.2-turn)*(1-Math.exp(-dt*(spin?2.5:5)));disc.rotation.y-=turn*dt;let ch=false;for(const [w,n]of[[want,now],[asked,shown]])for(let i=0;i<N;i++){const d=w[i]-n[i];if(Math.abs(d)>.002){n[i]+=d*(1-Math.exp(-dt*9));ch=true;}}if(ch)lit.needsUpdate=mark.needsUpdate=true;beams.visible=shown.some(v=>v>.01);pools.visible=beams.visible||now.some(v=>v>.01);}};
}
/** Builds everything, a little in every picture. Answers {root, parts, live, colour(id), night(k), y} */
export async function buildParty(G,{first='meadow'}={}){
 const work=await workshop(G),X=work.X,{T,K}=X,Q=G.boutique?.kit,W=G.world;if(!Q)throw new Error('the cloth is not there yet');const ground=(x,z)=>W.groundH(GROUND.x+x,GROUND.z+z),C0=COLOURS.find(c=>c.id===first)||COLOURS[0];
 /* the parts that take the colours of the party share four materials */
 const fabric=C=>Q.fabric('awning',...C.cloth),awning=fabric(C0).clone();awning.name='Lantern Meadow | canvas';awning.side=T.DoubleSide;const roof=awning.clone();roof.name='Lantern Meadow | wagon roof';roof.map=null;roof.color.set(C0.cloth[1]);
 const kit={X,tb:work.tb,awning,roof,cloth:{wood:X.paint('party wagon',C0.cloth[0]),trim:X.paint('party shutters',C0.flags[2])}};
 const root=new T.Group();root.name='Lantern Meadow';root.position.set(GROUND.x,0,GROUND.z);const solids=[];const add=async gen=>{const o=await inSteps(gen);solids.push(...(o.userData.solidParts||[]));delete o.userData.solidParts;root.add(o);return o;};
 await add(ring(kit,ground));await add(middle(kit,ground));
 for(const c of COVER){await add(function*(){const b=new X.Part('Lantern Meadow | '+c.id);b.at(c.x,Math.min(...[[1,1],[1,-1],[-1,1],[-1,-1]].map(([u,v])=>ground(c.x+u*1.6,c.z+v*1.6)))+.01,c.z,c.turn);yield* SHOW[c.id](X,b,kit);return yield* b.finish();}());}
 trodden(X,T,root);
 for(let i=0;i<40&&!plant(G,T,root);i++)await new Promise(f=>setTimeout(f,250));
 const live=living(G,kit,ground,!!G.small);live.colour(C0);root.add(live.g);root.userData.solidParts=solids;let worn=C0.id;
 return{root,live,solids,kit,
  colour(id){const C=COLOURS.find(c=>c.id===id)||COLOURS[0];if(worn===C.id)return;worn=C.id;const f=fabric(C);awning.map=f.map;awning.color.copy(f.color);roof.color.set(C.cloth[1]);kit.cloth.wood.color.set(C.cloth[0]);kit.cloth.trim.color.set(C.flags[2]);live.colour(C);},
  night(k){X.night(k);awning.emissive.set('#ffb070');awning.emissiveMap=awning.map;awning.emissiveIntensity=k*.10;}};
}
