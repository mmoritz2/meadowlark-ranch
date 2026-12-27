/* The letterboxes of Letter Day: a square oak post, an iron arm with a painted enamel sign, and under it a box of
   one of four kinds (an arched tin box, a little house, a milk churn, a hollow log). Snowdrops grow at the foot.
   Local +X points at the road, the road runs along Z, so a rider sees the sign from afar on both ways.
   Pictures: assets/letter-day/*.webp, baked by tools/bake-letter-day.py from CC0 scans and own drawings. */
import {Pile,randomOf} from '../wreath-road/art.js?v=christmas-fir-1';
const TAU=Math.PI*2,sin=Math.sin,cos=Math.cos;
/* left, top, width, height in post-colour.webp */
const TILE={wood:[0,0,.5,.5],tin:[.5,0,.5,.25],rust:[.5,.25,.5,.25],plank:[0,.5,.5,.5],bark:[.5,.5,.125,.5],zinc:[.625,.5,.125,.5],paper:[.75,.5,.125,.5],leather:[.875,.5,.125,.5]};
/* how rough the bare thing is, how rough its paint is, how much metal it is, whether the colour takes all of it (1) or only the paint (0) */
const S={wood:[.90,.62,0,0],tin:[.62,.34,.55,0],rust:[.86,.42,.35,0],plank:[.88,.88,0,1],bark:[.95,.95,0,1],zinc:[.44,.44,.85,1],iron:[.55,.55,.7,1],paper:[.86,.86,0,1],leaf:[.62,.62,0,1],dark:[1,1,0,1],leather:[.55,.55,0,1],wax:[.52,.52,0,1]};
export class Boxes extends Pile{
 at(p,n,u,v,tile,tint=[1,1,1],surf=S.plank){const t=TILE[tile],e=.006;u=e+Math.min(1,Math.max(0,u))*(1-2*e);v=e+Math.min(1,Math.max(0,v))*(1-2*e);return this.raw(p,n,t[0]+u*t[2],1-(t[1]+(1-v)*t[3]),tint,surf);}
 /* a board or a sheet with its own piece of the picture: at c, half sizes h, turned by a frame. du, dv: how much of the tile lies on a metre */
 board(c,h,tile,{tint=[1,1,1],surf=S.plank,turn=null,off=[0,0],scale=1,soft=.0}={}){
  const F=turn||(p=>p),faces=[[0,1,2],[1,2,0],[2,0,1]];
  for(const [a,b,d] of faces)for(const s of [-1,1]){const n=[0,0,0];n[a]=s;const q=[],long=h[b]>=h[d]?b:d,short=long===b?d:b;
   for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]]){const p=[0,0,0];p[a]=s*h[a];p[b]=i*h[b];p[d]=j*h[d];const w=F(p),m=F(n,true);const u=off[0]+(p[tile==='wood'||tile==='tin'||tile==='rust'?long:short]/scale)*.9+.5,v=off[1]+(p[tile==='wood'||tile==='tin'||tile==='rust'?short:long]/scale)*.9+.5;
    q.push(this.at([w[0]+c[0],w[1]+c[1],w[2]+c[2]],m,wrap(u),wrap(v),tile,tint,surf));}
   this.tri(q[0],q[1],q[2]);this.tri(q[0],q[2],q[3]);}
 }
}
const wrap=t=>{const m=((t%2)+2)%2;return m>1?2-m:m;};
/* turned about X, Y or Z */
const turnZ=a=>(p)=>[p[0]*cos(a)-p[1]*sin(a),p[0]*sin(a)+p[1]*cos(a),p[2]],turnX=a=>(p)=>[p[0],p[1]*cos(a)-p[2]*sin(a),p[1]*sin(a)+p[2]*cos(a)];
const shade=(c,k)=>[c[0]*k,c[1]*k,c[2]*k],lin=h=>[1,3,5].map(i=>{const v=parseInt(h.slice(i,i+2),16)/255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4);});
const OAK=[1.15,1.12,1.06],IRON=[.42,.40,.39];
export const SIGN={x:.40,y:1.93,r:.245,z:.012},MOUTH=[.40,1.33,0],HEIGHT=2.32;
/* the order of the pictures on the sheet of signs (tools/letter-day-pictures.mjs) */
export const ORDER=['acorn','fish','apple','heart','bell','wheat','pumpkin','bee','horseshoe','corn','carrot','mountain','fox','cactus','sun','soup','badge','mushroom','star','moon','hedgehog','owl','goose','bench','hoof'];
/* where the little red flag turns: beside the box, clear of the eaves. The last number is where its pin comes out of the box. */
export const FLAGS={tin:[.10,1.30,.108,.090],house:[.10,1.212,.168,.120],churn:[.09,1.30,.134,.095],log:[.10,1.212,.162,.095]};
export const flagOf=key=>FLAGS[KINDS[key][0]];
/* kind, colour, and for the tin ones which sheet */
export const KINDS={acorn:['log','#5b7a3a'],fish:['churn','#2f7f93'],apple:['house','#a8322a'],heart:['tin','#a02c2a'],bell:['tin','#c28a26','rust'],
 wheat:['house','#c79a3e'],pumpkin:['tin','#b9581c'],bee:['log','#c79a2a'],horseshoe:['churn','#7d2320'],corn:['tin','#4f7a3a','rust'],carrot:['house','#3f6f94'],
 mountain:['log','#53707f'],fox:['tin','#a9521f','rust'],cactus:['house','#3f8a86'],sun:['churn','#d9962a'],soup:['tin','#2f6590'],badge:['house','#d8cdb0'],
 mushroom:['house','#a03028'],star:['tin','#2c4d7c'],moon:['house','#33406b'],hedgehog:['log','#6b4a2c'],owl:['log','#523618'],goose:['churn','#3f77a8']};

/* ---- the post, its arm and the chains of the sign ---- */
function post(p,r,fine){
 const w=.052,y0=-.45,y1=HEIGHT,c=.012,lean=(r()-.5)*.014,off=[r(),r()];
 // a square post with its edges taken off
 const ring=[[w,w-c],[w-c,w],[-w+c,w],[-w,w-c],[-w,-w+c],[-w+c,-w],[w-c,-w],[w,-w+c]],rows=fine?6:2;
 for(let k=0;k<8;k++){const a=ring[k],b=ring[(k+1)%8],n=[(a[0]+b[0]),0,(a[1]+b[1])],l=Math.hypot(n[0],n[2]);n[0]/=l;n[2]/=l;const side=k*.13+off[0];
  p.grid(rows,1,(q,s)=>{const y=y0+(y1-y0)*q,x=s?b[0]:a[0],z=s?b[1]:a[1],k2=.62+.38*Math.min(1,Math.max(0,(y+.02)/.35));p.at([x+lean*y,y,z],n,wrap(side+s*(k%2?.03:.11)),wrap(off[1]+q*1.6),'plank',shade(OAK,k2),S.plank);});}
 // a small lead cap, pointed, so that no rain gets into the grain
 const top=[lean*y1,y1+.055,0],m=[];for(let k=0;k<4;k++){const a=Math.PI/4+k*Math.PI/2,b=a+Math.PI/2,R=.092,A=[lean*y1+cos(a)*R,y1-.004,sin(a)*R],B=[lean*y1+cos(b)*R,y1-.004,sin(b)*R],n=[cos(a+Math.PI/4)*.6,.8,sin(a+Math.PI/4)*.6];m.push(p.at(A,n,.1,.1,'zinc',[.62,.64,.68],S.zinc),p.at(B,n,.9,.1,'zinc',[.62,.64,.68],S.zinc),p.at(top,n,.5,.6,'zinc',[.7,.72,.76],S.zinc));p.tri(m[k*3],m[k*3+1],m[k*3+2]);}
 // the arm: a flat iron with a curl at its end and a brace below
 const ay=SIGN.y+SIGN.r+.075,ex=SIGN.x+.17,arm=[],N=fine?14:4;for(let i=0;i<=N;i++){const q=i/N;arm.push([.03+q*(ex-.03),ay+.012*sin(q*Math.PI),0]);}
 if(fine)for(let i=1;i<=12;i++){const a=i/12*TAU*.86,R=.034;arm.push([ex+sin(a)*R,ay+R*(1-cos(a)),0]);}
 p.tube(arm,fine?.0098:.012,fine?7:4,'zinc',{surf:S.iron,tint:IRON,along:2});
 if(fine){const br=[];for(let i=0;i<=12;i++){const q=i/12;br.push([.05+(SIGN.x-.17)*Math.pow(q,1.35),ay-.27+.265*Math.sin(q*Math.PI/2),0]);}p.tube(br,.0076,6,'zinc',{surf:S.iron,tint:shade(IRON,.9)});p.board([.058,ay-.13,0],[.006,.17,.022],'zinc',{surf:S.iron,tint:shade(IRON,.95)});
  for(const y of [ay-.01,ay-.25])p.ball([.066,y,0],.0095,7,5,'zinc',shade(IRON,1.2),S.iron,.8);}
 // two short chains
 for(const s of [-1,1]){const x=SIGN.x+s*.13,y=SIGN.y+Math.sqrt(SIGN.r**2-.13**2)-.012;if(!fine){p.tube([[x,ay,0],[x,y,0]],.004,3,'zinc',{surf:S.iron,tint:IRON,cap:false});continue;}
  const n=4,h=(ay-y)/n;for(let i=0;i<n;i++){const cy=ay-h*(i+.5),ring=[];for(let k=0;k<10;k++){const a=k/10*TAU,u=cos(a)*.0078,v=sin(a)*h*.66;ring.push(i%2?[x+u,cy+v,0]:[x,cy+v,u]);}p.tube(ring,.0023,5,'zinc',{surf:S.iron,tint:IRON,closed:true});}}
 return lean;
}
/* ---- snowdrops and grass ---- */
function flowers(p,r,fine){
 const n=fine?5+Math.floor(r()*4):3;for(let k=0;k<n;k++){const a=r()*TAU,R=.10+r()*.24,x=cos(a)*R,z=sin(a)*R,h=.13+r()*.09,dir=r()*TAU,G=[.10+r()*.05,.26+r()*.08,.07];
  for(let b=0;b<3;b++){const d=dir+b*2.1+r()*.5,l=h*(.7+r()*.45),pts=[];for(let i=0;i<=4;i++){const q=i/4;pts.push([x+cos(d)*(.008+q*q*l*.42),-.03+q*l*(1-.12*q),z+sin(d)*(.008+q*q*l*.42)]);}p.tube(pts,q=>.0048*(1-q*.82)+.0004,3,'paper',{tint:shade(G,.8+b*.18),surf:S.leaf,cap:false});}
  const top=[x+cos(dir)*.012,h,z+sin(dir)*.012],bow=[x+cos(dir)*.040,h+.006,z+sin(dir)*.040],end=[x+cos(dir)*.052,h-.016,z+sin(dir)*.052];p.tube([[x,-.03,z],[x+cos(dir)*.004,h*.6,z+sin(dir)*.004],top,bow,end],.0017,3,'paper',{tint:G,surf:S.leaf,cap:false});
  p.ball([end[0],end[1]-.004,end[2]],.0052,5,4,'paper',[.18,.36,.10],S.leaf,1.2);
  for(let b=0;b<3;b++){const d=b*TAU/3+dir;p.card([end[0]+cos(d)*.002,end[1]-.007,end[2]+sin(d)*.002],[cos(d)*.42,-1,sin(d)*.42],[cos(d),.35,sin(d)],.017,.031,'paper',{tint:[1.15,1.2,1.32],surf:S.paper,rows:2,cols:2,bend:-.10,cup:.35});}}
 if(fine)for(let k=0;k<26;k++){const a=r()*TAU,R=.05+r()*.2,x=cos(a)*R,z=sin(a)*R,l=.07+r()*.10,d=r()*TAU;p.tube([[x,-.03,z],[x+cos(d)*l*.12,l*.6,z+sin(d)*l*.12],[x+cos(d)*l*.4,l,z+sin(d)*l*.4]],q=>.0026*(1-q)+.0003,3,'paper',{tint:[.13+r()*.10,.21+r()*.09,.055],surf:S.leaf,cap:false});}
}
/* ---- the four boxes ---- the mouth looks at the road, the middle of the box is at y 1.32 */
const slot=(p,x,y,w,h=.011)=>p.board([x,y,0],[.0035,h,w],'zinc',{surf:S.dark,tint:[.012,.011,.010]});
function shelf(p,r,fine,x0=-.04,x1=.36,y=1.205,wide=.105){
 p.board([(x0+x1)/2,y,0],[(x1-x0)/2,.013,wide],'plank',{tint:shade(OAK,.95),off:[r(),r()],scale:1});
 // two brackets, sawn from one board
 for(const s of [-1,1])p.board([.135,y-.085,s*.046],[.118,.013,.010],'plank',{tint:shade(OAK,.82),turn:turnZ(.68),off:[r(),r()]});
 if(fine)for(const [x,z] of [[.0,.07],[.0,-.07],[.30,.07],[.30,-.07]])p.ball([x,y+.014,z],.006,6,4,'zinc',shade(IRON,1.1),S.iron,.5);
}
function tin(p,r,fine,col,sheet='tin'){
 shelf(p,r,fine);const y=1.218,W=.098,H=.115,x0=-.045,x1=.375,n=fine?20:9,off=[r()*.8,r()*.7],prof=[];
 // the outline: up one side, over the arch, down the other
 prof.push([-W,0,-1,0]);prof.push([-W,H*.5,-1,0]);for(let i=0;i<=n;i++){const a=Math.PI*(1-i/n);prof.push([cos(a)*W,H+sin(a)*W,cos(a),sin(a)]);}prof.push([W,H*.5,1,0]);prof.push([W,0,1,0]);
 let run=0;const s=prof.map((q,i)=>i?run+=Math.hypot(q[0]-prof[i-1][0],q[1]-prof[i-1][1]):0),rows=fine?10:1,dent=[r()*.3,r()*.8+.8];
 const body=(xa,xb,grow,k=1)=>p.grid(rows,prof.length-1,(q,_,i,j)=>{const o=prof[j],d=fine?.004*Math.exp(-((q-dent[0])**2*60+(s[j]/run*3-dent[1])**2*9)):0;p.at([xa+(xb-xa)*q,y+o[1]+o[3]*(grow-d),o[0]+o[2]*(grow-d)],[0,o[3],o[2]],wrap(off[0]+q*.55*(xb-xa)/.42),wrap(off[1]+s[j]/run*1.1),sheet,shade(col,k),S[sheet]);});
 body(x0,x1,0);
 if(fine){body(x1-.030,x1-.022,.0035,1.05);body(x0+.02,x0+.028,.0035,1.05);}
 // the ends: the back is flat, the door stands a little proud with a rim, a latch and a slot
 const end=(x,dir,grow,k)=>{const m=p.at([x,y+H*.75,0],[dir,0,0],.5,.5,sheet,shade(col,k),S[sheet]),ids=prof.map(o=>p.at([x,y+o[1]+o[3]*grow,o[0]+o[2]*grow],[dir,0,0],wrap(off[0]+.5+o[0]*1.4),wrap(off[1]+.4+o[1]*1.7),sheet,shade(col,k),S[sheet]));for(let i=0;i+1<ids.length;i++)p.tri(m,ids[i],ids[i+1]);p.tri(m,ids[ids.length-1],ids[0]);};
 end(x0,-1,0,.9);end(x1+.012,1,.006,1.06);p.grid(1,prof.length-1,(q,_,i,j)=>{const o=prof[j];p.at([x1-.004+q*.016,y+o[1]+o[3]*.006,o[0]+o[2]*.006],[0,o[3],o[2]],wrap(q*.05),wrap(s[j]/run),sheet,shade(col,1.1),S[sheet]);});
 slot(p,x1+.013,y+.115,.066);if(fine){p.tube([[x1+.014,y+.182,-.018],[x1+.034,y+.186,-.013],[x1+.034,y+.186,.013],[x1+.014,y+.182,.018]],.0036,6,'zinc',{surf:S.iron,tint:shade(IRON,1.5)});p.board([x1+.015,y+.020,0],[.003,.007,.075],'zinc',{surf:S.iron,tint:shade(IRON,1.3)});for(const z of [-.05,0,.05])p.ball([x1+.018,y+.020,z],.0035,6,4,'zinc',shade(IRON,1.6),S.iron,.8);}
}
function house(p,r,fine,col){
 shelf(p,r,fine,-.045,.365,1.205,.135);const y=1.218,W=.112,H=.165,x0=-.03,x1=.31,rise=.115,off=()=>[r(),r()],t=.010;
 for(const s of [-1,1])for(let i=0;i<3;i++)p.board([(x0+x1)/2,y+H*(i+.5)/3,s*(W-.002*(i%2))],[(x1-x0)/2,H/6-.0012,t],'wood',{tint:shade(col,.94+r()*.12),surf:S.wood,off:off(),scale:.8});
 // the two gables, boards standing upright and cut to the slope
 for(const [x,dir] of [[x0,-1],[x1,1]]){const n=6;for(let i=0;i<n;i++){const za=-W+i*2*W/n+.001,zb=-W+(i+1)*2*W/n-.001,ha=H+rise*(1-Math.abs(za)/W),hb=H+rise*(1-Math.abs(zb)/W),o=off(),k=.92+r()*.14,q=[];for(const [z,h] of [[za,0],[zb,0],[zb,hb],[za,ha]])q.push(p.at([x+dir*t,y+h,z],[dir,0,0],wrap(o[0]+h*1.1),wrap(o[1]+(z-za)*1.1),'wood',shade(col,k),S.wood));p.tri(q[0],q[1],q[2]);p.tri(q[0],q[2],q[3]);}}
 // shingles, row over row, none quite like the other
 const sl=Math.atan2(rise,W),len=Math.hypot(rise,W)+.045,rowsN=fine?5:2,cols=fine?8:3,xa=x0-.045,xb=x1+.055;
 for(const s of [-1,1])for(let i=0;i<rowsN;i++)for(let j=0;j<cols;j++){const w=(xb-xa)/cols,q=(i+.5)/rowsN,d=len*(1-q),x=xa+w*(j+.5)+(i%2?w*.18:-w*.18)*(j>0&&j<cols-1?1:0),cy=y+H+rise-Math.sin(sl)*d+.012+.004*i/rowsN,cz=s*Math.cos(sl)*d,k=.62+r()*.42;
  p.board([x,cy,cz],[w/2-.0012-r()*.0015,.0042,len/rowsN*.66],'plank',{tint:[k*1.05,k*1.08,k*1.12],turn:turnX(s*(sl-.055)),off:off(),scale:.7});}
 p.board([(xa+xb)/2,y+H+rise+.017,0],[(xb-xa)/2+.004,.005,.020],'zinc',{tint:[.55,.57,.6],surf:S.zinc});
 // a white frame round the slot, a little round window, a chimney with a tin hat
 const cream=lin('#efe6d0');slot(p,x1+t+.002,y+.100,.062);if(fine){for(const s of [-1,1])p.board([x1+t+.004,y+.100+s*.018,0],[.004,.005,.074],'wood',{tint:cream,surf:S.wood,off:off()});for(const s of [-1,1])p.board([x1+t+.004,y+.100,s*.070],[.004,.013,.005],'wood',{tint:cream,surf:S.wood,off:off()});
  const ring=[];for(let k=0;k<16;k++){const a=k/16*TAU;ring.push([x1+t+.004,y+.196+sin(a)*.022,cos(a)*.022]);}p.tube(ring,.0052,6,'wood',{tint:cream,surf:S.wood,closed:true});p.ball([x1+t-.002,y+.196,0],.021,10,6,'zinc',[.03,.035,.045],[.12,.12,.2,1],1);
  for(const s of [-1,1])p.board([x1+t+.003,y+.082,s*(W-.006)],[.005,.082,.007],'wood',{tint:cream,surf:S.wood,off:off()});
  p.tube([[x0+.07,y+H+.05,.052],[x0+.07,y+H+rise+.055,.052]],.017,10,'zinc',{surf:S.zinc,tint:[.6,.6,.62]});p.tube([[x0+.07,y+H+rise+.060,.052],[x0+.07,y+H+rise+.082,.052]],q=>.028*(1-q)+.001,10,'zinc',{surf:S.zinc,tint:[.7,.7,.72]});}
}
function churn(p,r,fine,col){
 shelf(p,r,fine,-.04,.33,1.205,.11);const y=1.218+.125,n=fine?26:10;
 // two cradles
 for(const x of [.03,.24])p.board([x,1.238,0],[.012,.028,.10],'plank',{tint:shade(OAK,.8),off:[r(),r()]});
 // the outline of a churn, from its foot to its neck, turned on its side
 const prof=[[-.052,.0],[-.052,.104],[-.047,.113],[-.040,.113],[-.036,.108],[.0,.1085],[.200,.1085],[.232,.103],[.262,.084],[.280,.074],[.312,.074],[.322,.081],[.330,.081]],off=r();
 const turn=(prof,tint,surf=S.zinc,band=null)=>{const N=prof.length;p.grid(N-1,n,(q,w,i)=>{const a=w*TAU,[x,R]=prof[i],A=prof[Math.max(0,i-1)],B=prof[Math.min(N-1,i+1)],dx=B[0]-A[0],dr=B[1]-A[1],l=Math.hypot(dx,dr)||1,nx=-dr/l,nr=dx/l,dent=fine?1-.02*Math.exp(-(((w-.62)*9)**2+((x-.12)*9)**2)):1;p.at([x,y+sin(a)*R*dent,cos(a)*R*dent],[nx,sin(a)*nr,cos(a)*nr],wrap(off+w*2),wrap(x*2.4+.3),'zinc',tint,surf);});};
 turn(prof,[1.18,1.16,1.12]);
 // the painted band, with paint that has gone here and there, and two iron hoops
 p.grid(1,n,(q,w)=>{const a=w*TAU,R=.1100;p.at([.055+q*.095,y+sin(a)*R,cos(a)*R],[0,sin(a),cos(a)],wrap(off+w*1.6),wrap(.1+q*.38),'rust',col,S.rust);});
 for(const x of [.046,.159])turn([[x-.005,.1085],[x-.004,.1128],[x+.004,.1128],[x+.005,.1085]],shade([1,1,1],.7));
 // the lid is the door
 turn([[.330,.086],[.352,.088],[.360,.082],[.364,.060],[.366,.0]],[1.02,1.02,1.02]);slot(p,.3672,y,.052);
 if(fine){const ring=[];for(let k=0;k<=12;k++){const a=k/12*Math.PI;ring.push([.366+sin(a)*.020,y+.048,cos(a)*.026]);}p.tube(ring,.0042,6,'zinc',{surf:S.iron,tint:shade(IRON,1.6)});
  for(const s of [-1,1]){const h=[];for(let k=0;k<=12;k++){const a=k/12*Math.PI;h.push([.205+cos(a)*.032,y+.045,s*(.094+sin(a)*.034)]);}p.tube(h,.0055,7,'zinc',{surf:S.zinc,tint:[.9,.9,.9]});}}
}
function log(p,r,fine,col){
 shelf(p,r,fine,-.04,.34,1.205,.105);const y=1.218+.112,n=fine?28:10,rows=fine?9:2,x0=-.05,x1=.34,R0=.112,seed=r()*9,bump=(w,q)=>1+.045*sin(w*TAU*2+seed)+.03*sin(w*TAU*5+seed*2+q*2)+.02*sin(w*TAU*9+q*5);
 // bark outside, pale wood at the rim, dark inside
 p.grid(rows,n,(q,w)=>{const a=w*TAU,R=R0*bump(w,q);p.at([x0+(x1-x0)*q+.006*sin(w*TAU*3+seed)*(q>.9||q<.1?1:0),y+sin(a)*R,cos(a)*R],[0,sin(a),cos(a)],wrap(w*2+.13),wrap(q*.62+.05),'bark',[1.2,1.14,1.05],S.bark);});
 const rim=lin('#c9a878');for(const [x,d] of [[x1,1],[x0,-1]]){p.grid(1,n,(q,w)=>{const a=w*TAU,R=q?.078:R0*bump(w,d>0?1:0)*.985;p.at([x+.006*sin(w*TAU*3+seed),y+sin(a)*R,cos(a)*R],[d,0,0],wrap(.5+cos(a)*R*3),wrap(.5+sin(a)*R*3),'paper',shade(rim,q?.55:.9),S.plank);});}
 p.grid(2,n,(q,w)=>{const a=w*TAU;p.at([x1-q*.045,y+sin(a)*.078,cos(a)*.078],[0,-sin(a),-cos(a)],w,.5,'paper',shade(rim,.30*(1-q)+.05),S.plank);});
 // a round wooden door set into it, painted, with a slot
 for(const [x,d] of [[x1-.012,1],[x0-.002,-1]]){const m=p.at([x,y,0],[d,0,0],.5,.5,'wood',col,S.wood),ids=[];for(let k=0;k<=n;k++){const a=k/n*TAU;ids.push(p.at([x,y+sin(a)*.079,cos(a)*.079],[d,0,0],wrap(.5+cos(a)*.14+seed),wrap(.5+sin(a)*.14),'wood',col,S.wood));}for(let k=0;k<n;k++)p.tri(m,ids[k],ids[k+1]);}
 slot(p,x1-.010,y+.008,.050);if(fine)p.ball([x1-.004,y-.038,0],.009,9,6,'zinc',[.75,.55,.25],S.iron,1);
 // two boards for a roof
 for(const s of [-1,1]){p.board([(x0+x1)/2+.008,y+.128,s*.066],[(x1-x0)/2+.038,.0075,.082],'plank',{tint:[.86,.88,.90],turn:turnX(s*.52),off:[r(),r()],scale:.8});}
 p.board([(x0+x1)/2+.008,y+.171,0],[(x1-x0)/2+.040,.005,.013],'plank',{tint:[.7,.72,.74],off:[r(),r()]});
 if(fine){for(const x of [.03,.25]){const h=[];for(let k=0;k<=20;k++){const a=k/20*TAU,w=((a/TAU)%1);h.push([x,y+sin(a)*R0*bump(w,(x-x0)/(x1-x0))*1.02,cos(a)*R0*bump(w,(x-x0)/(x1-x0))*1.02]);}p.tube(h,.0048,5,'zinc',{surf:S.iron,tint:IRON,cap:false});}
  // moss on the shady side
  for(let k=0;k<16;k++){const w=.30+r()*.30,q=.1+r()*.75,a=w*TAU,R=R0*bump(w,q);p.ball([x0+(x1-x0)*q,y+sin(a)*R,cos(a)*R],.010+r()*.012,6,4,'paper',[.13+r()*.08,.20+r()*.08,.03],S.bark,.7);}}
}
const MAKE={tin,house,churn,log};
export function buildBox(p,key,{fine=true,seed=1}={}){const r=randomOf(seed*911+key.length*37+key.charCodeAt(0)),[kind,hex,sheet]=KINDS[key];post(p,r,fine);MAKE[kind](p,r,fine,lin(hex),sheet);const f=FLAGS[kind];p.tube([[f[0],f[1],f[3]],[f[0],f[1],f[2]]],.0055,fine?7:4,'zinc',{surf:S.iron,tint:shade(IRON,1.3)});flowers(p,r,fine);return p;}
/* The enamel plate, slightly domed, both faces the right way round, with a rolled rim. cell: its place among the 25. */
export function buildSign(p,cell,{fine=true}={}){
 const n=fine?36:16,{x,y,r}=SIGN,cx=(cell%5+.5)/5,cy=1-(Math.floor(cell/5)+.5)/5,k=.0965;
 for(const s of [1,-1]){const rows=fine?4:2;p.grid(rows,n,(q,w)=>{const a=w*TAU,R=q*r;p.raw([x+cos(a)*R,y+sin(a)*R,s*(SIGN.z*(1-q*q)*.7+.0035)],unit([cos(a)*q*.10,sin(a)*q*.10,s]),cx+s*cos(a)*q*k,cy+sin(a)*q*k,[1,1,1],[.62,.20,.35,0]);});}
 const rim=[];for(let i=0;i<n;i++){const a=i/n*TAU;rim.push([x+cos(a)*r,y+sin(a)*r,0]);}const c0=p.count;p.tube(rim,.0052,fine?6:4,'paper',{closed:true,tint:[.10,.075,.06],surf:[.7,.7,.4,1]});for(let i=c0;i<p.count;i++){p.u[i*2]=cx;p.u[i*2+1]=cy+k*.93;}
 return p;
}
const unit=v=>{const l=Math.hypot(...v)||1;return v.map(c=>c/l);};
/* The little red flag: its pivot is the origin, lying flat along -X until there is post. */
export function buildFlag(p,{tint='#c4302a',grow=1}={}){const q=grow;p.board([-.055*q,0,0],[.062*q,.0055*q,.0022],'zinc',{surf:S.iron,tint:shade(IRON,1.4)});p.board([-.100*q,.030*q,0],[.030*q,.026*q,.0016],'tin',{surf:S.tin,tint:lin(tint),off:[.2,.1]});p.ball([0,0,.002],.009,8,5,'zinc',shade(IRON,1.8),S.iron,1);return p;}
/* A letter: a folded sheet with a flap and a seal of wax. Lies in the X-Y plane, 21 by 14 cm. */
export function buildLetter(p,{wax='#9b1f1f'}={}){
 const w=.105,h=.070,t=.0016,C=lin('#f3e8cf');p.board([0,0,0],[w,h,t],'paper',{tint:[1.10,1.16,1.30],surf:S.paper});
 for(const [a,b,c] of [[[-w,h],[w,h],[0,-.012]],[[-w,-h],[-w,h],[-.018,0]],[[w,h],[w,-h],[.018,0]]]){const n=[0,0,1],z=a===undefined?0:t+.0008+(c[0]===0?.0008:0),q=[a,b,c].map(v=>p.at([v[0],v[1],z],n,.5+v[0]*3,.5+v[1]*3,'paper',c[0]===0?[1.07,1.11,1.22]:[.98,1.01,1.09],S.paper));p.tri(q[0],q[1],q[2]);}
 const c=lin(wax),N=22,blob=[];for(let i=0;i<N;i++){const a=i/N*TAU;blob.push(1+.07*sin(a*3+1)+.04*sin(a*7));}
 // a drop of wax, pressed flat in the middle: height and slope over the way from its centre to its edge
 const tall=q=>q<.62?.0030:q<.80?.0030+.0022*sin((q-.62)/.18*Math.PI):.0030*Math.sqrt(Math.max(0,1-((q-.80)/.20)**2)),rows=10;
 p.grid(rows,N,(q,u,i,j)=>{const a=u*TAU,R=.0225*q*blob[j%N],e=.02,sl=Math.max(-1.6,Math.min(1.6,(tall(Math.min(1,q+e))-tall(Math.max(0,q-e)))/(2*e*.0225)));p.at([cos(a)*R,-.012+sin(a)*R,t+.0018+tall(q)],unit([-cos(a)*sl,-sin(a)*sl,1]),.3+cos(a)*q*.1,.5+sin(a)*q*.1,'paper',shade(c,1.15),S.wax);});
 return p;
}
/* Grandma's bench: thick old planks on two trestles, a low back, moss in the corners. One sits looking along +Z. Nobody ever painted it. */
export const SEAT=.455;
export function buildBench(p){
 const r=randomOf(77),off=()=>[r(),r()],W=.80;
 for(const s of [-1,1]){const x=s*.60;p.board([x,.215,.145],[.034,.235,.036],'plank',{tint:shade(OAK,.80),turn:turnX(-.10),off:off()});p.board([x,.41,-.185],[.034,.47,.036],'plank',{tint:shade(OAK,.80),turn:turnX(-.17),off:off()});p.board([x,.395,-.02],[.030,.035,.205],'plank',{tint:shade(OAK,.72),off:off()});p.board([x,.15,-.02],[.024,.026,.17],'plank',{tint:shade(OAK,.68),off:off()});
  for(const [y,z] of [[.395,.145],[.395,-.17]])p.ball([x+s*.035,y,z],.010,7,5,'zinc',shade(IRON,1.1),S.iron,.6);}
 for(let i=0;i<4;i++)p.board([(r()-.5)*.02,SEAT-.020-.004*(i===0||i===3?1:0),.165-i*.112],[W-r()*.02,.020,.052],'plank',{tint:shade([1.12,1.12,1.12],.88+r()*.2),off:off(),scale:1.1});
 for(let i=0;i<3;i++)p.board([(r()-.5)*.02,.585+i*.118,-.205-i*.020],[W-.01-r()*.02,.050,.015],'plank',{tint:shade([1.12,1.12,1.12],.86+r()*.2),turn:turnX(-.17),off:off(),scale:1.1});
 p.board([0,.215,-.02],[.60,.030,.022],'plank',{tint:shade(OAK,.70),off:off()});
 for(let k=0;k<26;k++){const s=r()<.5?-1:1;p.ball([s*(.52+r()*.2),r()<.6?SEAT-.004:.02+r()*.16,-.17+r()*.12],.010+r()*.014,6,4,'paper',[.12+r()*.07,.19+r()*.08,.03],S.bark,.5);}
 // snowdrops all round it, more than anywhere else
 for(let k=0;k<9;k++){const q=new Boxes();flowers(q,r,k%2===0);const a=(k/9)*TAU,cx=cos(a)*(.98+r()*.3),cz=-.05+sin(a)*(.62+r()*.2);const base=p.count;for(let i=0;i<q.count;i++)p.raw([q.p[i*3]+cx,q.p[i*3+1],q.p[i*3+2]+cz],[q.n[i*3],q.n[i*3+1],q.n[i*3+2]],q.u[i*2],q.u[i*2+1],[q.c[i*3],q.c[i*3+1],q.c[i*3+2]],[q.s[i*4],q.s[i*4+1],q.s[i*4+2],q.s[i*4+3]]);for(let i=0;i<q.i.length;i+=3)p.tri(base+q.i[i],base+q.i[i+1],base+q.i[i+2]);}
 return p;
}
/* ================= materials ================= */
let shared=null;
export function loadArt(T){
 if(shared)return shared;const at=f=>new URL('./'+f,import.meta.url).href+'?v=letters-1',get=(f,srgb)=>new T.TextureLoader().loadAsync(at(f)).then(t=>{if(srgb)t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t;});
 return shared=Promise.all([get('post-colour.webp',true),get('post-relief.webp'),get('signs-colour.webp',true),get('signs-relief.webp')]).then(([colour,relief,signs,signsRelief])=>({colour,relief,signs,signsRelief}));
}
/* The relief carries x and y; its blue says how much paint or enamel is left. */
export function createMaterials(T,maps){
 const make=(map,relief,name)=>{const m=new T.MeshStandardMaterial({map,normalMap:relief,vertexColors:true,side:T.DoubleSide,roughness:1,metalness:0});m.name=name;m.shadowSide=T.DoubleSide;
  m.onBeforeCompile=sh=>{sh.vertexShader='attribute vec4 surf; varying vec4 vSurf;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vSurf=surf;');
   const chunk=T.ShaderChunk.normal_fragment_maps,from='texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0';
   sh.fragmentShader='varying vec4 vSurf;\n'+sh.fragmentShader
    .replace('#include <color_fragment>','float ldPaint=texture2D(normalMap,vNormalMapUv).b;\n diffuseColor.rgb*=mix(vec3(1.),vColor,max(ldPaint,vSurf.w));')
    .replace('#include <normal_fragment_maps>',chunk.replace(from,'vec3(texture2D( normalMap, vNormalMapUv ).xy * 2.0 - 1.0,1.0)'))
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(vSurf.x,vSurf.y,ldPaint);').replace('#include <metalnessmap_fragment>','float metalnessFactor=vSurf.w>.5?vSurf.z:vSurf.z*(1.-ldPaint);');
   if(!chunk.includes(from))console.warn('letter day: the relief is read in another way now');};
  m.customProgramCacheKey=()=>'letter-day-1';return m;};
 const post=make(maps.colour,maps.relief,'Letter Day boxes'),signs=make(maps.signs,maps.signsRelief,'Letter Day signs');post.normalScale.set(.9,.9);
 return {post,signs,dispose(){post.dispose();signs.dispose();}};
}
