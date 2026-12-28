/* The things that stand on the mill run: sacks on ropes, a turning gate, a little mill, a barrel between two ramps, buckets
   on a beam, a crooked alley of flour sacks, bales to hop. Local y 0 is the ground, z runs the way one rides, x to the left.
   Sizes are metres and come from mill-run.mjs, so what one sees is what one touches. Pictures: parcels-*.webp. */
import {Goods,lin,shade,bakeGoods} from './parcels.js?v=mill-run-1';
import {randomOf} from '../wreath-road/art.js?v=christmas-fir-1';
import * as R from './mill-run.mjs?v=1';
const TAU=Math.PI*2,sin=Math.sin,cos=Math.cos,clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),unit=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l);},wrap=t=>{const m=((t%2)+2)%2;return m>1?2-m:m;};
const S0=[0,0,0,0],OLD=[.66,.62,.58],NEW=[1.06,1.0,.92],IRON=[.16,.15,.15],RED=lin('#a8322a'),CREAM=lin('#efe3c8'),TEAL=lin('#2f6670'),ROPE=[.95,.92,.86];
class Mill extends Goods{
 /** a beam from a to b, w wide and h high, edges a little round; the grain runs along it */
 beam(a,b,w,h,{tint=OLD,off=0,roll=0,ends=true,tile='plank'}={}){
  const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],L=Math.hypot(...d),t=unit(d);let u=Math.abs(t[1])>.92?[0,0,1]:[0,1,0];let s=unit([t[1]*u[2]-t[2]*u[1],t[2]*u[0]-t[0]*u[2],t[0]*u[1]-t[1]*u[0]]);u=[s[1]*t[2]-s[2]*t[1],s[2]*t[0]-s[0]*t[2],s[0]*t[1]-s[1]*t[0]];
  if(roll){const c=cos(roll),e=sin(roll),s2=s.map((v,i)=>v*c+u[i]*e);u=u.map((v,i)=>v*c-s[i]*e);s=s2;}
  const r=Math.min(w,h)*.10,X=w/2,Y=h/2,P=[];for(const [x,y,q] of [[X-r,Y-r,0],[-X+r,Y-r,1],[-X+r,-Y+r,2],[X-r,-Y+r,3]])for(let i=0;i<=2;i++){const k=(q+i/2)*Math.PI/2;P.push([x+cos(k)*r,y+sin(k)*r,cos(k),sin(k)]);}P.push(P[0]);
  let l=0;const W=[0];for(let i=1;i<P.length;i++){l+=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]);W.push(l);}
  const n=Math.max(1,Math.round(L/1.1)),at=(p,q)=>[0,1,2].map(i=>a[i]+d[i]*q+s[i]*p[0]+u[i]*p[1]);
  this.grid(n,P.length-1,(q,_,__,k)=>{const p=P[k];return this.at(at(p,q),[0,1,2].map(i=>s[i]*p[2]+u[i]*p[3]),wrap(off+W[k]/.42),wrap(off*1.7+q*L/1.15),tile,shade(tint,.90+.12*sin(off*9+q*7)));});
  if(ends)for(const [q,g] of [[0,-1],[1,1]]){const m=this.at(at([0,0],q),t.map(v=>v*g),.5,.5,tile,shade(tint,.8)),ring=P.map(p=>this.at(at(p,q),t.map(v=>v*g),.5+p[0]/.42,.5+p[1]/.42,tile,shade(tint,.72)));for(let i=0;i<ring.length-1;i++)this.tri(m,ring[i],ring[i+1]);}
 }
 bolt(p,n,r=.022){n=unit(n);this.ballAt(p,n,r,.55);}
 ballAt([x,y,z],n,r,flat=1,tile='card',tint=IRON){this.grid(4,10,(q,w)=>{const e=q*Math.PI/2,a=w*TAU,u=Math.abs(n[1])>.9?[1,0,0]:[0,1,0],s=unit([n[1]*u[2]-n[2]*u[1],n[2]*u[0]-n[0]*u[2],n[0]*u[1]-n[1]*u[0]]),v=[n[1]*s[2]-n[2]*s[1],n[2]*s[0]-n[0]*s[2],n[0]*s[1]-n[1]*s[0]],c=cos(e)*flat,k=sin(e),d=[0,1,2].map(i=>n[i]*c+(s[i]*cos(a)+v[i]*sin(a))*k);return this.at([x+d[0]*r,y+d[1]*r,z+d[2]*r],unit(d),w,q,tile,tint);});}
 rope(P,r,{tint=ROPE,sides=7}={}){this.cord(P,r,{closed:false,sides,tint});}
 /** a full sack: standing, hung or tied by its neck, or (lie) a closed one on its side. The cloth is gathered at the neck,
     bulges below and creases; c is the middle of its underside */
 sack([cx,cy,cz],{r=.31,h=.88,seed=1,turn=0,lie=false,print=true,full=0,tint=[1,1,1],fine=1}={}){
  const rnd=randomOf(seed*77),ph=Array.from({length:9},()=>rnd()*TAU),c=cos(turn),s=sin(turn),per=Math.max(3,Math.round(h/.15)),NA=8*Math.max(3,Math.round(5*fine)),NH=per*Math.max(2,Math.round(4*fine)),lean=(rnd()-.5)*.10;
  const prof=q=>{if(lie)return Math.pow(Math.max(0,1-Math.abs(q*2-1)**3.4),.46);const a=clamp(q/.13,0,1),b=clamp((1-q)/.46,0,1);return (.62+.38*Math.sqrt(a*(2-a)))*(.165+.835*Math.pow(b*b*(3-2*b),.80))*(1+.10*sin(clamp(q*1.7,0,1)*Math.PI)*(1+full));};
  const pos=(q,w)=>{const a=w*TAU,k=prof(q),up=clamp((q-.30)/.6,0,1);
   /* pleats: deep where the cloth is drawn together, gone at the belly */
   const pleat=(lie?.03*(1-k):.17*up*up*(.35+.65*k))*(Math.abs(sin(a*4.5+ph[0]+.5*sin(a*2+ph[1])))-.6),dent=.030*sin(a*2+ph[2]+q*3)+.026*sin(a*3+ph[3]-q*7)*(1-up*.5)+.018*sin(a*5+ph[4]+q*11)+.012*sin(q*24+a*2+ph[5])*(1-up);
   const R1=r*k*(1+pleat+dent*(lie?.8:1)+(q<.2&&!lie?.05*cos(4*a+ph[6])*(1-q*5):0));let x=cos(a)*R1+lean*q*q*h,z=sin(a)*R1,y=q*h;
   if(!lie&&q<.16)y+=.02*(1-q/.16)*(1-Math.min(1,k));
   if(lie){const l=(q-.5)*h;y=r*.60+x*.62-.05*r*cos(q*TAU);if(y<0)y*=.12;z*=-1.12;x=l;}
   return [cx+x*c+z*s,cy+y,cz-x*s+z*c];};
  const norm=(q,w)=>{const e=.01,A=pos(q,w+e),B=pos(q,w-e),C=pos(Math.min(1,q+e),w),D=pos(Math.max(0,q-e),w),u=[A[0]-B[0],A[1]-B[1],A[2]-B[2]],v=[C[0]-D[0],C[1]-D[1],C[2]-D[2]];let n=[v[1]*u[2]-v[2]*u[1],v[2]*u[0]-v[0]*u[2],v[0]*u[1]-v[1]*u[0]];return Math.hypot(...n)>1e-9?unit(n):[0,1,0];};
  const crease=(q,w)=>{const a=w*TAU,up=clamp((q-.30)/.6,0,1);return 1-.42*up*(1-Math.abs(sin(a*4.5+ph[0]+.5*sin(a*2+ph[1]))))-.05*(1+sin(a*3+ph[3]-q*7));};
  this.grid(NH,NA,(q,w)=>{const dark=lie?.86+.14*prof(q):.74+.26*Math.min(1,q*7);return this.at(pos(q,w),norm(clamp(q,.02,.98),w),wrap(w*8+seed%2),wrap(q*per+(seed>>1)%2),'burlap',shade(tint,dark*(lie?1:crease(q,w))));});
  if(lie){for(const q of [.055,.945])this.cord(Array.from({length:14},(_,i)=>{const p=pos(q,i/14);return p;}),.007,{tint:ROPE});return;}
  this.grid(2,NA,(q,w)=>{const p=pos(0,w),o=pos(0,w+.5);return this.at([0,1,2].map(i=>(p[i]+o[i])/2+(p[i]-o[i])/2*q),[0,-1,0],wrap(w*8),q,'burlap',shade(tint,.55));});
  const T=pos(1,0),O=pos(1,.5),nx=(T[0]+O[0])/2,nz=(T[2]+O[2])/2,y=cy+h,n=r*.165;for(let k=0;k<3;k++)this.cord(Array.from({length:16},(_,i)=>{const a=i/16*TAU;return [nx+cos(a)*(n+.007),y-.016+k*.013,nz+sin(a)*(n+.007)];}),.0078,{tint:ROPE});
  this.grid(5,Math.max(24,NA),(q,w)=>{const a=w*TAU,f=1+(.30*sin(a*7+ph[2])+.16*sin(a*11+ph[4]))*q,k=(n+q*r*.30)*f;return this.at([nx+cos(a)*k,y+.008+q*r*(.40+.10*sin(a*3+ph[7]))-q*q*.06,nz+sin(a)*k],unit([cos(a),.35,sin(a)]),wrap(w*8),wrap(q),'burlap',shade(tint,.62+.42*q));});
  if(print){const a0=.75-.01,K=.115;this.grid(9,9,(q,w)=>{const p=.15+q*.38,a=a0+(w-.5)*K,P=pos(p,a),m=norm(p,a);return this.at(P.map((v,i)=>v+m[i]*.0035),m,1-w,q,'print',shade(tint,crease(p,a)));});}
 }
 /** a bale of straw with two strings and loose stalks */
 bale([cx,cy,cz],[hx,hy,hz],{turn=0,seed=1}={}){const r=randomOf(seed*131),c=cos(turn),s=sin(turn);const H=[hx,hy,hz],R0=.05,ph=[r()*9,r()*9,r()*9],tone=.92+.2*r();
  /* every side is laid out in patches of straw, each turned another way, so that none of them is stretched */
  const skin=p=>{const k=p.map((v,i)=>clamp(v,-H[i]+R0,H[i]-R0)),n=unit([p[0]-k[0],p[1]-k[1],p[2]-k[2]]),d=.010*(sin(p[0]*23+ph[0])+sin(p[1]*29+ph[1]+p[0]*9)+sin(p[2]*26+ph[2]))-.012*Math.max(0,1-Math.abs(Math.abs(p[0])-hx*.42)/.05);return [k.map((v,i)=>v+n[i]*(R0+d)),n];};
  for(let a=0;a<3;a++)for(const g of [-1,1]){const b=a===0?2:0,e=a===1?2:1,nb=Math.max(2,Math.round(2*H[b]/.145)),ne=Math.max(1,Math.round(2*H[e]/.42));
   for(let i=0;i<nb;i++)for(let j=0;j<ne;j++){const fu=r()<.5,fv=r()<.5,t=shade([1.12,1.06,.94],tone*(.84+.26*r()));this.grid(4,2,(q,w)=>{const p=[0,0,0];p[a]=g*H[a];p[b]=(-1+2*(i+w)/nb)*H[b];p[e]=(-1+2*(j+q)/ne)*H[e];const [P,n]=skin(p);return this.at([cx+P[0]*c+P[2]*s,cy+hy+P[1],cz-P[0]*s+P[2]*c],[n[0]*c+n[2]*s,n[1],-n[0]*s+n[2]*c],fu?1-w:w,fv?1-q:q,'straw',shade(t,.72+.28*clamp((P[1]+hy)/.12,0,1)));});}}
  const P=(x,y,z)=>[cx+x*c+z*s,cy+hy+y,cz-x*s+z*c];for(const x of [-hx*.42,hx*.42]){const e=.004;this.cord([P(x,hy+e,-hz*.6),P(x,hy+e,hz*.6),P(x,hy*.7,hz+e),P(x,-hy*.7,hz+e),P(x,-hy-e,hz*.6),P(x,-hy-e,-hz*.6),P(x,-hy*.7,-hz-e),P(x,hy*.7,-hz-e)],.006,{tint:lin('#7f8f4a')});}
  for(let i=0;i<70;i++){const f=r()*4|0,a=r()*TAU,l=.05+r()*.13,x=(r()*2-1)*hx,y=(r()*2-1)*hy,z=(r()*2-1)*hz,e=.006,p=f===0?[x,hy+e,z]:f===1?[x,y,hz+e]:f===2?[x,y,-hz-e]:[Math.sign(x)*(hx+e),y,z],up=f===0?[cos(a)*l,.012+r()*.05,sin(a)*l]:f===3?[Math.sign(x)*.02,cos(a)*l,sin(a)*l]:[cos(a)*l,sin(a)*l,(f===1?1:-1)*(.01+r()*.04)];this.tube([P(...p),P(p[0]+up[0]*.5,p[1]+up[1]*.5+.006,p[2]+up[2]*.5),P(p[0]+up[0],p[1]+up[1]-.01,p[2]+up[2])],q=>.0032*(1-q*.6),3,'straw',{tint:shade([1.1,1.02,.84],.75+r()*.5),surf:S0,cap:false});}}
 /** a pennant line */
 flags(P,n,{seed=1}={}){this.rope(P,.007);const cols=[RED,CREAM,TEAL,lin('#d9a441')],N=P.length-1;for(let i=0;i<n;i++){const q=(i+.5)/n*N,k=Math.min(N-1,q|0),f=q-k,p=P[k].map((v,j)=>v+(P[k+1][j]-v)*f),d=unit([P[k+1][0]-P[k][0],0,P[k+1][2]-P[k][2]]),w=.085,bend=.03*sin(i*2.3+seed);this.grid(5,2,(v,u)=>{const t=(u-.5)*2*w*(1-v);return this.at([p[0]+d[0]*t+d[2]*bend*v*v*2,p[1]-.005-v*.21,p[2]+d[2]*t-d[0]*bend*v*v*2],unit([d[2],.15,-d[0]]),wrap(u),wrap(v),'silk',cols[(i+seed)%4]);});}}
}
const arc=(a,b,sag,n=8)=>Array.from({length:n+1},(_,i)=>{const q=i/n;return [a[0]+(b[0]-a[0])*q,a[1]+(b[1]-a[1])*q-sag*4*q*(1-q),a[2]+(b[2]-a[2])*q];});
const foot=(g,x,z,o)=>{/* a post stands in a heap of earth and stones */for(let i=0;i<5;i++){const a=i/5*TAU+o;g.soft([x+cos(a)*.15,.02,z+sin(a)*.15],[.07,.045,.06],.035,'kraft',{tint:shade([.52,.50,.50],.8+.3*((i*7+o*3)%1)),n:3,turn:a,per:.3});}};
export const MAKE={
 frame(g){const Y=R.SACK.beam,x=2.78;for(const s of [-1,1]){g.beam([s*x,-.25,0],[s*(x-.06),Y+.12,0],.17,.17,{off:s*.3+.4});g.beam([s*(x+.62),-.2,.0],[s*(x-.02),2.3,0],.11,.11,{off:s*.2+.9,tint:shade(OLD,.92)});g.beam([s*(x-.05),3.35,0],[s*(x-.85),Y-.04,0],.11,.12,{off:s*.5});foot(g,s*x,0,s+2);for(const y of [3.35,2.2])g.bolt([s*(x-.05),y,.088],[0,0,1]);}
  g.beam([-x-.38,Y,0],[x+.38,Y,0],.18,.20,{off:.15});for(const s of [-1,1]){const X=s*R.SACK.at;for(let k=0;k<4;k++)g.cord(Array.from({length:18},(_,i)=>{const a=i/18*TAU,c=cos(a),e=sin(a);return [X-.036+k*.024,Y+Math.sign(e)*Math.abs(e)**.45*.115,Math.sign(c)*Math.abs(c)**.45*.105];}),.013,{tint:ROPE});}
  g.flags(arc([-x+.1,Y-.12,.12],[x-.1,Y-.12,.12],.30,16),15,{seed:2});},
 /* where the ride begins and where it ends: two posts, a painted board, flags, an ear of wheat on each side */
 gate(g){const x=2.82,Y=3.35;for(const s of [-1,1]){g.beam([s*x,-.25,0],[s*x,Y,0],.15,.15,{off:s*.3+.5});g.ballAt([s*x,Y,0],[0,1,0],.10,1,'silk',lin('#d9a441'));foot(g,s*x,0,s+3);for(let k=0;k<26;k++){const a=k*2.4,r=.05+.06*((k*7)%5)/5,y=1.2+(k%3)*.05;g.tube([[s*x+cos(a)*r*.8,y-.35,-.13+sin(a)*r*.5],[s*x+cos(a)*r*.5,y,-.13+sin(a)*r*.4],[s*x+cos(a)*r*2.0,y+.52+(k%4)*.04,-.13+sin(a)*r*1.5]],q=>q>.8?.013:.0045,4,'straw',{tint:shade([1.1,1,.75],.8+.05*(k%5)),surf:S0,cap:false});}g.band([s*x,1.16,-.05],[.10,.05,.13],.07,'z',{tint:RED});g.bow([s*x,1.16,-.20],.30,RED,{face:-1});}
  g.beam([-x-.25,Y-.32,0],[x+.25,Y-.32,0],.11,.13,{off:.25});g.beam([-1.15,Y-.02,-.02],[1.15,Y-.02,-.02],.05,.46,{off:.6,tint:shade(TEAL,1.5)});for(const y of [-.24,.20])g.beam([-1.18,Y+y,-.05],[1.18,Y+y,-.05],.03,.04,{tint:CREAM,off:y});
  /* a little mill painted on the board */for(let i=0;i<4;i++){const a=i*Math.PI/2+.5;g.beam([0,Y+.03,-.062],[cos(a)*.18,Y+.03+sin(a)*.18,-.062],.012,.05,{tint:CREAM,tile:'card'});}for(const s of [-1,1])for(let k=0;k<5;k++){const X=s*(.42+k*.12);g.ballAt([X,Y-.02+.02*k,-.05],[0,0,-1],.036,.3,'silk',lin('#d9a441'));}
  g.flags(arc([-x,Y-.42,-.02],[x,Y-.42,-.02],.24,16),16,{seed:3});},
 /* hangs from 0,0,0 downwards */
 hung(g){const L=R.SACK.beam-R.SACK.y-R.SACK.tall-.02;g.rope([[0,-.10,0],[.004,-L*.33,0],[-.003,-L*.66,.003],[0,-L-.02,0]],.017,{sides:9});g.cord(Array.from({length:12},(_,i)=>{const a=i/12*TAU;return [cos(a)*.04,-L+.02+sin(a)*.045,0];}),.014,{tint:ROPE});g.sack([0,-L-.90,0],{r:R.SACK.r,h:.88,seed:3,full:.5});},
 post(g){g.turned([0,-.2,0],[[.13,0],[.13,.5],[.105,.55],[.105,1.12],[.135,1.15],[.135,1.42],[.10,1.46],[.10,1.58],[.12,1.61],[.10,1.70],[0,1.73]],'plank',{tint:q=>q>.62&&q<.8?shade(TEAL,1.6):OLD,times:1,seg:26,up:2});for(let i=0;i<4;i++){const a=i/4*TAU+.4;g.beam([cos(a)*.95,.05,sin(a)*.95],[0,.05,0],.13,.11,{off:i*.27});g.beam([cos(a)*.72,.08,sin(a)*.72],[cos(a)*.09,.62,sin(a)*.09],.07,.07,{off:i*.31});g.bolt([cos(a)*.80,.108,sin(a)*.80],[0,1,0]);}},
 /* turns about y */
 arms(g){const L=R.ARM.long,r=R.ARM.r,y=R.ARM.y;g.turned([0,y-.16,0],[[.10,0],[.155,.02],[.155,.30],[.10,.32]],'plank',{tint:shade(OLD,.9),times:1,seg:24});for(const [a,b] of [[y-.13,0],[y+.13,1]])g.cord(Array.from({length:26},(_,i)=>{const t=i/26*TAU;return [cos(t)*.160,a,sin(t)*.160];}),.011,{tile:'card',tint:IRON});
  for(const s of [-1,1]){const n=9;for(let i=0;i<n;i++){const a=.16+i/n*(L-.22),b=.16+(i+1)/n*(L-.22),c=i%2?CREAM:RED;g.grid(5,18,(q,w)=>{const t=w*TAU,e=q*(b-a)+a,k=r*(1+.10*sin(q*Math.PI)-.03*(q<.01||q>.99?1:0))+.004*sin(t*3+i);return g.at([s*e,y+sin(t)*k,cos(t)*k],unit([0,sin(t),cos(t)]),wrap(w*3),wrap(e*4),'burlap',shade([c[0]*2.0,c[1]*2.2,c[2]*2.6],.95));});if(i)g.cord(Array.from({length:16},(_,k)=>{const t=k/16*TAU;return [s*a,y+sin(t)*(r+.002),cos(t)*(r+.002)];}),.006,{tint:ROPE});}
   g.ballAt([s*(L-.055),y,0],[s,0,0],r*1.08,1,'silk',shade(RED,1.1));g.rope([[s*.10,y+.44,0],[s*L*.28,y+.29,0],[s*L*.55,y+r,0]],.009);}
  g.beam([0,y+.1,0],[0,y+.52,0],.05,.05);g.ballAt([0,y+.52,0],[0,1,0],.055,1,'silk',lin('#d9a441'));},
 /* the body of the little mill; its sails turn in front of it, at z 0 */
 mill(g){const X=R.SAIL.x,H=3.0,w0=.92,w1=.70,z0=1.20;/* stones below */const rnd=randomOf(9);for(let k=0;k<3;k++)for(let s=0;s<4;s++)for(let i=0;i<5;i++){const e=(i-2+(k%2)*.5)*.39;if(Math.abs(e)>.98)continue;const p=s%2?[e,(s<2?1:-1)*.93]:[(s<2?1:-1)*.93,e];g.soft([X+p[0],.09+k*.17,z0+p[1]],[s%2?.19:.12,.082,s%2?.12:.19],.035,'kraft',{tint:shade([.95,.90,.98],.55+rnd()*.35),seed:k*31+s*7+i,n:2,per:.5});}
  const at=(y,sx,sz)=>{const w=w0+(w1-w0)*(y-.5)/(H-.5);return [X+sx*w,y,z0+sz*w];};
  for(let s=0;s<4;s++){const a=s*TAU/4,c=Math.round(cos(a)),e=Math.round(sin(a)),n=11;for(let i=0;i<n;i++){const y0=.5+i*(H-.5)/n,y1=y0+(H-.5)/n+.05,o=(s*3+i)*.173,t=shade(i===0?OLD:[.80,.75,.69],.84+.28*((i*5+s*3)%7)/7);const p=(y,k,out)=>{const w=w0+(w1-w0)*(y-.5)/(H-.5)+out;return [X+c*w-e*k*(w),y,z0+e*w+c*k*(w)];};
    g.grid(1,3,(q,v)=>g.at(p(q?y1:y0,v*2-1,q?.012:.038),unit([c,.08,e]),wrap(o+q*.55),wrap(o*1.3+v*1.6),'plank',shade(t,q?.86:1)));g.grid(1,3,(q,v)=>g.at(p(y0,v*2-1,q?.038:.0),[0,-1,0],wrap(o+q*.08),wrap(v*1.6),'plank',shade(t,.5)));}
   g.beam(at(.45,c||1,e||-1).map((v,i)=>i===1?.45:v),[...at(H,c||1,e||-1)],.10,.10,{off:s*.2,tint:shade(CREAM,.8)});}
  for(const [a,b] of [[1,1],[1,-1],[-1,1],[-1,-1]])g.beam(at(.46,a,b),at(H,a,b),.10,.10,{off:a*.2+b*.1+.5,tint:shade(CREAM,.82)});
  /* the cap with its shingles, turned towards the track */
  const e=.98,rf=.80;for(const s of [-1,1])for(let k=0;k<6;k++){const u0=k/6,u1=(k+1.35)/6;for(let i=0;i<8;i++){const za=z0-e+i*(2*e)/8+(k%2)*.06,zb=za+2*e/8-.012,p=(u,z,l)=>[X+s*(.04+u*.92),H+rf-u*(rf+.03)+l,z],t=shade([.62,.50,.44],.72+.5*(((i*13+k*7)%11)/11));g.grid(1,1,(q,v)=>g.at(p(q?u0:Math.min(1.12,u1),v?zb:za,q?.018:.042),unit([s*.66,.75,0]),wrap(i*.23+v*.24+k*.11),wrap(k*.19+q*.24),'plank',t));g.grid(1,1,(q,v)=>g.at(p(Math.min(1.12,u1),v?zb:za,q?.042:.014),unit([s*.75,-.66,0]),wrap(i*.23+v*.24),q*.05,'plank',shade(t,.5)));}}
  g.beam([X,H+rf+.045,z0-e-.02],[X,H+rf+.045,z0+e+.05],.11,.08,{off:.4,tint:[.55,.46,.42]});for(const f of [-1,1])g.grid(6,1,(q,v)=>{const w=(1-q)*.86;return g.at([X+(v*2-1)*w,H-.02+q*rf,z0+f*(e-.10)],[0,0,f],wrap(v*w*2.2+.2),wrap(q*1.1),'plank',shade([.80,.75,.69],.95));});
  /* a door towards the track, a window above it, a lantern hook, sacks at its foot */
  const D=(y,k,o)=>{const w=w0+(w1-w0)*(y-.5)/(H-.5)+o;return [X-w,y,z0+k];};for(let i=0;i<4;i++){const k=-.27+i*.18;g.grid(3,1,(q,v)=>g.at(D(.55+q*1.45,k+v*.172-.086+.0,.052),unit([-1,.08,0]),wrap(i*.4+v*.4),wrap(q*1.3),'plank',shade(TEAL,1.7*(.88+.08*i))));}
  for(const y of [.78,1.72])g.beam(D(y,-.36,.066),D(y,.36,.066),.02,.075,{tint:IRON,tile:'card'});for(const k of [-.40,.40])g.beam(D(.5,k,.05),D(2.05,k,.05),.05,.08,{tint:shade(CREAM,.85)});g.beam(D(2.05,-.46,.06),D(2.05,.46,.06),.07,.10,{tint:shade(CREAM,.85)});
  g.grid(1,1,(q,v)=>g.at(D(2.30+q*.40,-.17+v*.34,.045),[-1,.08,0],v,q,'card',[.05,.07,.09]));for(const k of [-.19,0,.19])g.beam(D(2.27,k,.055),D(2.73,k,.055),.035,.035,{tint:CREAM});for(const y of [2.28,2.50,2.72])g.beam(D(y,-.2,.055),D(y,.2,.055),.035,.035,{tint:CREAM});
  /* the axle comes out in front */g.tube([[X,R.SAIL.y,z0-.75],[X,R.SAIL.y,.02]],.085,14,'plank',{tint:shade(OLD,.8),surf:S0,around:1});},
 sacks3(g){const X=R.SAIL.x;g.sack([X-1.02,.0,.52],{r:.25,h:.62,seed:8,turn:2.6});g.sack([X-.98,.0,1.95],{r:.27,h:.66,seed:9,turn:2.2});g.sack([X-.62,.0,.22],{r:.24,h:.58,seed:12,turn:.6,print:false});},
 /* four sails; they turn about z, the axle is 0,0,0 */
 sails(g){const L=R.SAIL.long,W=R.SAIL.wide;g.turned([0,0,0],[[0,-.16]],'plank',{seg:3});for(let i=0;i<4;i++){const a=i*TAU/4,c=cos(a),s=sin(a),P=(r,t,z)=>[c*r-s*t,s*r+c*t,z];g.beam(P(-.10,0,-.03),P(L,0,-.03),.075,.085,{off:i*.3,tint:shade(CREAM,.85)});
   for(let k=0;k<9;k++){const r=.62+k*(L-.70)/8;g.beam(P(r,-.03,-.055),P(r,W*1.72,-.105),.030,.028,{off:k*.2,tint:shade(CREAM,.75),ends:false});}for(const t of [W*.86,W*1.70])g.beam(P(.62,t,-.055-t*.09),P(L-.08,t,-.055-t*.09),.028,.026,{off:t,tint:shade(CREAM,.75),ends:false});
   /* the cloth, laced to the lattice and full of wind */const col=i%2?CREAM:shade(RED,1.15);g.grid(18,6,(q,v)=>{const r=.66+q*(L-.78),t=.02+v*W*1.66,b=.045*sin(v*Math.PI)*(.55+.45*Math.abs(sin(q*Math.PI*8)));return g.at(P(r,t,-.085-t*.09-b),unit([-s*.12,c*.12,-1]),wrap(v*1.3),wrap(q*6),'burlap',shade([col[0]*1.95,col[1]*2.15,col[2]*2.5],.88+.14*Math.abs(sin(q*Math.PI*8))));});}
  g.ballAt([0,0,-.02],[0,0,-1],.17,1.1,'silk',lin('#d9a441'));g.cord(Array.from({length:22},(_,k)=>{const t=k/22*TAU;return [cos(t)*.165,sin(t)*.165,-.02];}),.02,{tile:'card',tint:IRON});},
 ramps(g){const E=R.BARREL.flat+R.BARREL.v**2/2/R.BARREL.brake+.35,n=22,w=.24;for(const z of [-w,w]){for(let i=0;i<n;i++){const a=-E+i*2*E/n,b=a+2*E/n,ya=R.rise(a)+.02,yb=R.rise(b)+.02;g.beam([a-.008,ya,z],[b+.008,yb,z],.085,.075,{off:.2+z,ends:i===0||i===n-1,tint:NEW});}
   for(const s of [-1,1])for(const x of [3.35,4.05,4.45]){const y=R.rise(x);if(y>.05)g.beam([s*x,-.1,z],[s*x,y,z],.09,.09,{off:x*.3+z});}}
  for(const s of [-1,1]){for(const x of [3.35,4.05,4.45])g.beam([s*x,R.rise(x)-.05,-w-.12],[s*x,R.rise(x)-.05,w+.12],.07,.07,{off:x});const X=s*(E+.05);g.beam([X,R.rise(E)-.05,-.42],[X,R.rise(E)-.05+.62,-.42],.10,.10);g.beam([X,R.rise(E)-.05,.42],[X,R.rise(E)-.05+.62,.42],.10,.10);g.beam([X,R.rise(E)+.36,-.52],[X,R.rise(E)+.36,.52],.09,.16,{tint:shade(RED,1.5)});}
  for(let x=-2.6;x<=2.61;x+=1.3)g.beam([x,-.012,-.42],[x,-.012,.42],.12,.06,{off:x});},
 /* rolls about z, lies along z?  its axle runs along z */
 barrel(g){const r=R.BARREL.r,h=R.BARREL.half,k=q=>r*(.83+.17*(1-(q*2-1)**2)),N=22;for(let i=0;i<N;i++){const a0=i/N*TAU,a1=(i+1)/N*TAU-.018,t=shade([1.0,.86,.72],.62+.30*(((i*7)%5)/5));g.grid(8,2,(q,v)=>{const a=a0+(a1-a0)*v;return g.at([cos(a)*k(q),sin(a)*k(q),(q-.5)*2*h],unit([cos(a),sin(a),(q-.5)*.5]),wrap(i*.37+v*.24),wrap(q*.9+i*.21),'plank',shade(t,v===1?1:.97));});}
  for(const q of [.05,.24,.76,.95])g.grid(1,36,(u,w)=>{const a=w*TAU,Q=q+(u-.5)*.055,e=k(clamp(Q,0,1))+.006;return g.at([cos(a)*e,sin(a)*e,(Q-.5)*2*h],[cos(a),sin(a),0],w,u,'card',[.20,.19,.19]);});
  for(const s of [-1,1]){for(let i=0;i<6;i++){const x0=-1+i/3,x1=x0+1/3-.012,R1=k(0)-.018;g.grid(3,2,(q,v)=>{const x=x0+(x1-x0)*v,H=Math.sqrt(Math.max(0,1-x*x))*(q*2-1);return g.at([x*R1,H*R1,s*(h-.035)],[0,0,s],wrap(i*.35+v*.3),wrap(H*.5+.5),'plank',shade([1,.86,.72],.72+.05*(i%3)));});}g.ballAt([0,0,s*(h-.032)],[0,0,s],.032,.5,'wax',[.5,.5,.5]);}},
 beam3(g){const Y=R.SPLASH.y+.62,x=2.78;for(const s of [-1,1]){g.beam([s*x,-.25,0],[s*x,Y+.1,0],.17,.17,{off:s*.4+.3});g.beam([s*(x+.55),-.2,0],[s*(x+.02),2.0,0],.10,.10,{off:s*.3});g.beam([s*x,3.25,0],[s*(x-.7),Y-.03,0],.10,.11,{off:s*.6});foot(g,s*x,0,s+1);
   /* rain barrels at both feet */const X=s*(x+.02),z=-.62;g.turned([X,0,z],[[.24,0],[.28,.14],[.30,.36],[.28,.60],[.245,.74],[.225,.74],[.225,.66],[0,.66]],'plank',{tint:q=>q>.9?[.10,.16,.17]:shade([1,.86,.72],.8),times:2,seg:26});for(const [y,q] of [[.12,.282],[.58,.287]])g.cord(Array.from({length:26},(_,i)=>{const a=i/26*TAU;return [X+cos(a)*q,y,z+sin(a)*q];}),.011,{tile:'card',tint:IRON});}
  g.beam([-x-.32,Y,0],[x+.32,Y,0],.17,.19,{off:.7});for(const X of [-1.5,0,1.5])for(const s of [-1,1]){g.beam([X+s*.25,Y,0],[X+s*.25,R.SPLASH.y,0],.035,.05,{tint:IRON,tile:'card'});}g.flags(arc([-x+.1,Y-.14,-.11],[x-.1,Y-.14,-.11],.16,16),17,{seed:1});},
 /* hangs on its pin at 0,0,0; it tips about x, backwards or forwards */
 bucket(g){const N=14;for(let i=0;i<N;i++){const a0=i/N*TAU,a1=(i+1)/N*TAU-.02,t=shade([1,.86,.72],.7+.3*(((i*5)%4)/4));for(const [R0,R1,o] of [[.175,.215,1],[.155,.195,-1]])g.grid(3,2,(q,v)=>{const a=a0+(a1-a0)*v,r=R0+(R1-R0)*q;return g.at([cos(a)*r,-.25+q*.42,sin(a)*r],[cos(a)*o,0,sin(a)*o],wrap(i*.4+v*.3),wrap(q*.7),'plank',shade(t,o>0?1:.6));});}
  g.grid(1,28,(u,w)=>{const a=w*TAU,r=.195+u*.02;return g.at([cos(a)*r,.17,sin(a)*r],[0,1,0],w,u,'plank',NEW);});g.grid(3,24,(u,w)=>{const a=w*TAU;return g.at([cos(a)*u*.176,-.245,sin(a)*u*.176],[0,-1,0],wrap(cos(a)*u),wrap(sin(a)*u),'plank',OLD);});g.grid(3,24,(u,w)=>{const a=w*TAU;return g.at([cos(a)*u*.18,.10,sin(a)*u*.18],[0,1,0],wrap(cos(a)*u),wrap(sin(a)*u),'card',[.10,.17,.18]);});
  for(const [y,r] of [[-.14,.190],[.08,.211]])g.cord(Array.from({length:26},(_,i)=>{const a=i/26*TAU;return [cos(a)*r,y,sin(a)*r];}),.010,{tile:'card',tint:IRON});for(const s of [-1,1])g.bolt([s*.215,0,0],[s,0,0],.030);},
 bales(g){[[-.0,0,.10,0],[-1.02,0,-.05,1],[1.03,0,.04,2],[-2.04,0,.08,3],[2.05,0,-.04,4]].forEach(([x,y,t,s])=>g.bale([x,-.01,0],[.50,R.HOP.h/2,R.HOP.half],{turn:t*.5,seed:s+1}));},
 stack(g){const x=(R.SAIL_BALES[0]+R.SAIL_BALES[1])/2;g.bale([x,-.01,0],[.52,.23,.26],{turn:1.52,seed:11});g.bale([x-.52,-.01,.05],[.50,.23,.26],{turn:1.6,seed:12});g.bale([x-.22,.44,.02],[.50,.22,.25],{turn:1.45,seed:13});g.bale([x-.28,.87,-.02],[.46,.21,.24],{turn:.1,seed:14});},
};
/** the crooked alley: sacks stacked on both sides of the line, some standing, some lying on the others */
function makeAlley(T,bend){return bakeGoods(T,g=>{const rnd=randomOf(bend>0?41:43),L=R.ALLEY.long;for(const s of [-1,1]){let n=s>0?0:50;const at=(z,o)=>[R.line({bend},z)+s*(R.ALLEY.half+o),z],way=z=>Math.atan2(R.line({bend},z+.1)-R.line({bend},z-.1),.2)+Math.PI/2;
  /* a row lying along the way, a shorter one on top of it, and here and there one that stands */
  for(let z=.45,i=0;z<L-.2;z+=.90,i++,n++){const [x]=at(z,.27),stand=(i+(s>0?0:2))%4===1;
   if(stand)g.sack([x,-.02,z],{r:.30,h:.95,seed:n+20,turn:s>0?1.9+rnd()*.4:-1.2+rnd()*.4,print:true,fine:.7,tint:shade([1,1,1],.92+rnd()*.14)});
   else g.sack([x+(rnd()-.5)*.05,-.03,z],{r:.31,h:.98,seed:n+20,turn:way(z)+(rnd()-.5)*.16,lie:true,fine:.62,tint:shade([1,1,1],.82+rnd()*.2)});
   if(!stand&&(i+(s>0?0:2))%4!==0&&z<L-1.2){const [X]=at(z+.40,.31);g.sack([X,.30,z+.34],{r:.29,h:.92,seed:n+60,turn:way(z+.4)+(rnd()-.5)*.24,lie:true,fine:.62,tint:shade([1,1,1],.94+rnd()*.16)});}}}},Mill);}
const kept=new Map();
export const thing=(T,k)=>{if(!kept.has(k))kept.set(k,bakeGoods(T,MAKE[k],Mill));return kept.get(k);};
export const alleyGeometry=(T,bend)=>{const k='alley'+(bend>0?1:-1);if(!kept.has(k))kept.set(k,makeAlley(T,bend));return kept.get(k);};
/** the rope along the track: posts and what hangs between them. P: [[x,y,z,yaw],…] on one side */
export function ropeGeometry(T,sides){return bakeGoods(T,g=>{for(const P of sides){P.forEach(([x,y,z],i)=>{g.turned([x,y-.2,z],[[.052,0],[.048,.2],[.043,1.12],[.056,1.14],[.056,1.20],[0,1.25]],'plank',{tint:i%2?OLD:shade(OLD,1.12),times:1,seg:9,up:1.6});if(i){const a=P[i-1],b=P[i];for(const [h,s] of [[.93,.10]])g.rope(arc([a[0],a[1]+h,a[2]],[b[0],b[1]+h,b[2]],s,6),.013,{sides:5});}});}},Mill);}
/** the pole with the ribbon one may take back */
export const poleGeometry=T=>{if(!kept.has('pole'))kept.set('pole',bakeGoods(T,g=>{g.beam([0,-.2,0],[0,2.55,0],.09,.09,{off:.3});g.beam([0,2.42,0],[.62,2.42,0],.06,.07,{off:.7});g.beam([0,2.08,0],[.34,2.40,0],.045,.045,{off:.1});g.ballAt([0,2.55,0],[0,1,0],.07,1,'silk',lin('#d9a441'));foot(g,0,0,.5);},Mill));return kept.get('pole');};
/** all of it beforehand, a piece a frame: together they would hold the picture up for a tenth of a second */
export async function makeAhead(T){for(const f of [...Object.keys(MAKE).map(k=>()=>thing(T,k)),()=>alleyGeometry(T,1),()=>alleyGeometry(T,-1),()=>poleGeometry(T)]){f();await new Promise(r=>setTimeout(r,16));}}
