/* The things of the ride days: nine parcels, the board behind the saddle that carries them, the hen that travels in the
   crate. Local y 0 is the underside of a parcel, z points forward. Sizes are metres.
   Pictures: assets/ride-days/parcels-*.webp, baked by tools/bake-ride-days.py from two CC0 scans and own drawings. */
import {Pile,outward,randomOf} from '../wreath-road/art.js?v=christmas-fir-1';
const TAU=Math.PI*2,sin=Math.sin,cos=Math.cos,clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
/* left, top, width, height in parcels-colour.webp */
const TILE={kraft:[0,0,.5,.5],wicker:[.5,0,.5,.5],plank:[0,.5,.25,.5],twine:[.25,.5,.0625,.25],straw:[.3125,.5,.0625,.25],wax:[.375,.5,.125,.25],stripe:[.5,.5,.25,.25],
 check:[.75,.5,.125,.125],card:[.875,.5,.125,.125],silk:[.75,.625,.125,.125],feather:[.875,.625,.125,.125],quilt:[.25,.75,.25,.25]};
for(let i=0;i<8;i++)TILE['label'+i]=[.5+(i%2)*.125,.75+(i>>1)*.0625,.125,.0625];TILE.burlap=[.75,.75,.1875,.25];TILE.print=[.9375,.75,.0625,.125];
const wrap=t=>{const m=((t%2)+2)%2;return m>1?2-m:m;},ONE=[1,1,1],mix=(a,b,k)=>a+(b-a)*k,unit=a=>{const l=Math.hypot(...a)||1;return [a[0]/l,a[1]/l,a[2]/l];};
export const lin=h=>[1,3,5].map(i=>{const v=parseInt(h.slice(i,i+2),16)/255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4);}),shade=(c,k)=>[c[0]*k,c[1]*k,c[2]*k];
const TWINE=[.92,.90,.86];
export class Goods extends Pile{
 at(p,n,u,v,tile,tint=ONE){const t=TILE[tile],e=.012;u=e+clamp(u,0,1)*(1-2*e);v=e+clamp(v,0,1)*(1-2*e);return this.raw(p,n,t[0]+u*t[2],1-(t[1]+(1-v)*t[3]),tint,[0,0,0,0]);}
 /** a box with round edges; `soft` lets its sides bulge, `dent` creases it a little.  per: metres that one tile covers */
 soft([cx,cy,cz],[hx,hy,hz],r,tile,{tint=ONE,per=.42,soft=0,dent=0,turn=0,seed=1,n=5,off=[0,0]}={}){
  const h=[hx,hy,hz],c=cos(turn),s=sin(turn),rnd=randomOf(seed*991),ph=[rnd()*9,rnd()*9,rnd()*9];
  for(let a=0;a<3;a++)for(const g of [-1,1]){const b=(a+1)%3,d=(a+2)%3,u0=a===1?0:b===1?d:b,v0=u0===b?d:b;
   /* rows close to the edges where it is round, one in the middle where it is flat */
   const cut=k=>{const l=[];for(let i=0;i<=n;i++){const q=i/n;l.push(-h[k]+r*(1-cos(q*Math.PI/2)));}if(soft||dent)for(let i=1;i<4;i++)l.push(-h[k]+r+(2*h[k]-2*r)*i/4);for(let i=n;i>=0;i--){const q=i/n;l.push(h[k]-r*(1-cos(q*Math.PI/2)));}return l;},U=cut(u0),W=cut(v0);
   this.grid(U.length-1,W.length-1,(_,__,i,j)=>{const p=[0,0,0];p[u0]=U[i];p[v0]=W[j];p[a]=g*h[a];
    const core=[0,1,2].map(k=>clamp(p[k],-h[k]+r,h[k]-r));let m=unit([p[0]-core[0],p[1]-core[1],p[2]-core[2]]);let q=[core[0]+m[0]*r,core[1]+m[1]*r,core[2]+m[2]*r];
    if(soft||dent){const fu=1-(p[u0]/h[u0])**2,fv=1-(p[v0]/h[v0])**2,k=soft*Math.max(0,fu*fv)+dent*(sin(q[0]*31+ph[0])*sin(q[1]*27+ph[1])*sin(q[2]*29+ph[2]));q=[q[0]+m[0]*k,q[1]+m[1]*k,q[2]+m[2]*k];if(soft)m=unit([m[0]+(u0===0?1:v0===0?1:0)*p[0]/h[0]*soft*3,m[1]+(a===1?0:p[1]/h[1])*soft*3,m[2]+(a===2?0:p[2]/h[2])*soft*3]);}
    const P=[cx+q[0]*c+q[2]*s,cy+q[1],cz-q[0]*s+q[2]*c],N=[m[0]*c+m[2]*s,m[1],-m[0]*s+m[2]*c];
    this.at(P,N,wrap(off[0]+.5+p[u0]/per+a*.37),wrap(off[1]+.5+p[v0]/per+g*.21),tile,tint);});}
 }
 /** a turned thing: profile [[radius,height],...] ; tiles run round it `times` */
 turned([cx,cy,cz],prof,tile,{tint=ONE,times=2,seg=28,up=1,frill=0}={}){
  const N=prof.length;let long=0;const L=[0];for(let i=1;i<N;i++){long+=Math.hypot(prof[i][0]-prof[i-1][0],prof[i][1]-prof[i-1][1]);L.push(long);}
  this.grid(N-1,seg,(_,w,i)=>{const a=w*TAU,q=prof[i],A=prof[Math.max(0,i-1)],B=prof[Math.min(N-1,i+1)],n=unit([B[1]-A[1],-(B[0]-A[0]),0]),k=1+(frill?frill*sin(a*14)*(frill>.08?1-i/(N-1):i/(N-1)):0),t=typeof tint==='function'?tint(i/(N-1)):tint;
   this.at([cx+cos(a)*q[0]*k,cy+q[1],cz+sin(a)*q[0]*k],unit([cos(a)*n[0],n[1],sin(a)*n[0]]),wrap(w*times*2),wrap(L[i]/long*up),tile,t);});}
 /** twine or ribbon laid round a box, once each way */
 cord(pts,r,{tile='twine',tint=TWINE,closed=true,sides=6}={}){this.tube(pts,r,sides,tile,{tint,surf:[0,0,0,0],closed,along:pts.length*.5,around:.5,cap:!closed});}
 /** a flat band round a box in the plane x or z */
 band([cx,cy,cz],[hx,hy,hz],w,axis,{tint,lift=.003,tile='silk'}){const L=lift,X=axis==='x'?hz+L:hx+L,Y=hy+L,r=.012,P=[];const cr=[[X-r,Y-r,0],[-X+r,Y-r,1],[-X+r,-Y+r,2],[X-r,-Y+r,3]];for(const [x,y,q] of cr)for(let i=0;i<=3;i++){const a=(q+i/3)*Math.PI/2;P.push([x+cos(a)*r,y+sin(a)*r,cos(a),sin(a)]);}P.push(P[0]);
  let l=0;const S=[0];for(let i=1;i<P.length;i++){l+=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]);S.push(l);}
  this.grid(P.length-1,1,(_,c,i)=>{const [a,b,na,nb]=P[i],s=(c-.5)*w;this.at(axis==='x'?[cx+s,cy+b,cz+a]:[cx+a,cy+b,cz+s],axis==='x'?[0,nb,na]:[na,nb,0],c,wrap(S[i]*5),tile,tint);});}
 bow([x,y,z],s,tint,{face=1,tile='silk'}={}){for(const e of [-1,1]){this.grid(10,2,(q,c)=>{const a=q*TAU,R=.5-.5*cos(a),w=(c-.5)*(.10+.30*R)*s;return this.at([x+e*(R*.52)*s,y+sin(a)*.17*s*R+w*.9,z+face*(.02+.05*R)*s],unit([-e*sin(a)*.3,.15*sin(a),face]),c,wrap(q*2),tile,tint);});
   this.grid(5,1,(q,c)=>{const l=q*.62*s;return this.at([x+e*(.05*s+l*.55)+(c-.5)*.13*s,y-l*.75,z+face*(.015+.03*sin(q*5))*s],unit([0,.2,face]),c,wrap(q),tile,shade(tint,.92));});}
  this.soft([x,y,z+face*.03*s],[.075*s,.07*s,.05*s],.03*s,tile,{tint:shade(tint,.95),n:2});}
 label([x,y,z],w,k,dir=[0,0,1],{tilt=0,bend=0}={}){const n=unit(dir),up=Math.abs(n[1])>.8?[0,0,-1]:[0,1,0],s=unit([up[1]*n[2]-up[2]*n[1],up[2]*n[0]-up[0]*n[2],up[0]*n[1]-up[1]*n[0]]),t=[n[1]*s[2]-n[2]*s[1],n[2]*s[0]-n[0]*s[2],n[0]*s[1]-n[1]*s[0]],c=cos(tilt),e=sin(tilt),h=w*.5;
  this.grid(1,bend?6:1,(q,r)=>{const a=(r-.5)*w,b=(q-.5)*h,u=a*c-b*e,v=a*e+b*c,d=bend?-(bend-Math.sqrt(Math.max(0,bend*bend-u*u))):0;return this.at([x+s[0]*u+t[0]*v+n[0]*d,y+s[1]*u+t[1]*v+n[1]*d,z+s[2]*u+t[2]*v+n[2]*d],bend?unit([n[0]+s[0]*u/bend,n[1]+s[1]*u/bend,n[2]+s[2]*u/bend]):n,r,q,'label'+k%8);});}
}
/* twine twice round a box and a knot on its front */
const tie=(g,c,h,r=.0042)=>{const [cx,cy,cz]=c,[x,y,z]=h,e=r*.7,R=.014,loop=(X,Y,put)=>{const P=[];for(const [a,b,q] of [[X-R,Y-R,0],[-X+R,Y-R,1],[-X+R,-Y+R,2],[X-R,-Y+R,3]])for(let i=0;i<=3;i++){const t=(q+i/3)*Math.PI/2;P.push(put(a+cos(t)*(R+e),b+sin(t)*(R+e)));}return P;};
 g.cord(loop(z,y,(a,b)=>[cx+.012,cy+b,cz+a]),r);g.cord(loop(x,y,(a,b)=>[cx+a,cy+b,cz-.008]),r);g.soft([cx+.012,cy+y+r,cz-.008],[.011,.008,.011],.007,'twine',{tint:TWINE,n:2});
 for(const s of [-1,1]){const P=[];for(let i=0;i<=9;i++){const q=i/9*TAU;P.push([cx+.012+s*(.026-.026*cos(q)),cy+y+r+.010+.012*sin(q/2),cz-.008+.014*sin(q)]);}g.cord(P,r*.8,{closed:false,sides:5});g.cord([[cx+.012,cy+y+r+.006,cz-.008],[cx+.012+s*.02,cy+y+r+.005,cz+.014],[cx+.012+s*.034,cy+y+r+.002,cz+.036]],r*.75,{closed:false,sides:5});}};
const kraft=(g,c,h,k,{seed=1,turn=0,tint=ONE}={})=>{g.soft(c,h,.013,'kraft',{soft:.005,dent:.0016,seed,tint,turn});};
/* ---- the nine ---- each is laid on its own underside; the numbers fit PARCELS in tall-post.mjs */
export const MAKE={
 cheese(g){const R=.200,H=.165;g.turned([0,0,0],[[0,.001],[R*.7,.001],[R-.022,.003],[R-.006,.012],[R,.03],[R+.004,H/2],[R,H-.03],[R-.006,H-.012],[R-.022,H-.003],[R*.7,H-.001],[0,H]],'wax',{times:3,seg:40,tint:q=>q>.55&&q<.6?[.9,.9,.9]:ONE});
  g.turned([0,H,0],[[.112,0],[.105,.0018],[0,.0022]],'card',{tint:lin('#ecd9a4'),times:1,seg:32});g.label([0,H+.003,0],.13,3,[0,1,0],{tilt:.2});for(const y of [.052,.112])g.cord(Array.from({length:40},(_,i)=>{const a=i/40*TAU;return [cos(a)*(R+.006),y,sin(a)*(R+.006)];}),.0035);},
 books(g){const L=[['#7d2320',.190,.048,.140,.04],['#2f4a5a',.176,.040,.134,-.07],['#4f6a3a',.184,.054,.128,.10],['#8a6a2e',.160,.036,.120,-.02]];let y=0;for(const [col,x,h,z,t] of L){const c=lin(col),hh=h/2,s=sin(t),k=cos(t),P=([a,b,d])=>[a*k+d*s,y+hh+b,-a*s+d*k];
   for(const e of [-1,1])g.soft(P([0,e*(hh-.003),0]),[x,.003,z],.0028,'silk',{tint:shade(c,1.15),n:2,turn:t,per:.2});g.soft(P([-x+.004,0,0]),[.006,hh,z],.005,'silk',{tint:c,n:3,turn:t,per:.2});
   g.soft(P([.004,0,0]),[x-.012,hh-.006,z-.007],.002,'straw',{tint:[1.15,1.35,2.4],n:1,turn:t,per:.10});y+=h;}
  tie(g,[0,y/2,0],[.176,y/2,.132]);g.label([-.085,y+.004,.02],.10,1,[0,1,0],{tilt:-.12});},
 crate(g){const x=.198,z=.168,H=.262,w=.011;for(const a of [-1,1])for(const b of [-1,1])g.soft([a*(x-.014),H/2,b*(z-.014)],[.014,H/2,.014],.003,'plank',{n:1,per:.5,off:[a*.2,b*.3]});
  const rows=[.026,.103,.180,.243];rows.forEach((y,i)=>{const h=i===3?.018:.024;for(const b of [-1,1]){g.soft([0,y,b*(z+w*.4)],[x+.006,h,w/2],.003,'plank',{n:1,per:.55,off:[i*.23,b*.4]});g.soft([b*(x+w*.4),y,0],[w/2,h,z+.004],.003,'plank',{n:1,per:.55,off:[i*.31+.1,b*.2]});}});
  g.soft([0,.010,0],[x-.004,.008,z-.004],.003,'plank',{n:1});for(const s of [-.128,-.043,.043,.128])g.soft([s,H-.004,0],[.030,.006,z],.003,'plank',{n:1,off:[s*3,.4]});
  const r=randomOf(17);g.soft([0,.045,0],[x-.02,.034,z-.02],.02,'straw',{tint:[.72,.70,.66],dent:.006,n:3,per:.12});
  for(let i=0;i<110;i++){const a=r()*TAU,o=r()<.35,px=(r()*2-1)*(x-(o?-.012:.03)),pz=(r()*2-1)*(z-(o?-.010:.03)),y=.05+r()*.06,l=.05+r()*.07,e=(r()-.5)*.9;g.tube([[px,y,pz],[px+cos(a)*l*.5,y+.012+e*l*.3,pz+sin(a)*l*.5],[px+cos(a)*l,y+e*l*.5-.012,pz+sin(a)*l]],q=>.0021*(1-q*.6),3,'straw',{tint:shade(ONE,.75+r()*.5),surf:[0,0,0,0],cap:false});}
  g.label([.05,.180,z+w+.004],.088,0,[0,0,1],{tilt:.05});},
 quilt(g){const x=.188,z=.150;[[.034,.0,.0],[.100,.006,.012],[.164,-.004,-.006]].forEach(([y,a,b],i)=>g.soft([a,y,b],[x-i*.004,.034,z],.030,'quilt',{soft:.004,dent:.003,n:6,per:.44,seed:3+i,off:[i*.25,i*.12]}));
  g.band([0,.099,0],[x,.100,z],.030,'x',{tint:lin('#c9a35a'),lift:.004});g.bow([0,.140,z+.008],.17,lin('#c9a35a'));g.label([.095,.203,.02],.10,2,[0,1,0],{tilt:.1});},
 hat(g){const R=.176,H=.145;g.turned([0,0,0],[[0,.001],[R-.004,.001],[R,.005],[R,H]],'stripe',{times:2,seg:44});g.turned([0,0,0],[[R+.001,H-.036],[R+.007,H-.036],[R+.008,H+.030],[R+.004,H+.037],[R*.6,H+.041],[0,H+.043]],'card',{tint:lin('#3f6b7b'),times:3,seg:44});
  g.cord(Array.from({length:44},(_,i)=>{const a=i/44*TAU;return [cos(a)*(R+.0085),H-.032,sin(a)*(R+.0085)];}),.003,{tile:'silk',tint:lin('#c08a3a')});g.band([0,(H+.044)/2,0],[R+.004,(H+.044)/2,R+.006],.026,'x',{tint:lin('#efe3c4'),lift:.003});g.bow([0,H*.55,R+.012],.18,lin('#efe3c4'));g.label([.07,H+.047,-.01],.10,4,[0,1,0],{tilt:-.3});},
 teapot(g){const R=.118;g.turned([0,0,0],[[0,.002],[.07,.002],[.098,.022],[R,.075],[R-.006,.120],[.082,.160],[.050,.176],[.040,.186],[.052,.202],[.060,.214],[.040,.222],[0,.222]],'kraft',{times:1,seg:26,up:1.4,frill:.045});
  /* the paper cannot hide what it is */
  g.tube([[.085,.060,0],[.135,.085,0],[.158,.130,0],[.186,.158,0]],q=>.034-.018*q,12,'kraft',{tint:[.96,.96,.96],surf:[0,0,0,0],around:.4,shape:(q,w)=>1+.09*sin(w*TAU*3+q*7)});
  g.tube([[-.095,.150,0],[-.160,.160,0],[-.180,.105,0],[-.145,.055,0],[-.098,.045,0]],.017,9,'kraft',{tint:[.94,.94,.94],surf:[0,0,0,0],around:.3,shape:(q,w)=>1+.12*sin(w*TAU*2+q*9)});
  for(const [y,r] of [[.186,.043],[.078,R+.004]])g.cord(Array.from({length:30},(_,i)=>{const a=i/30*TAU;return [cos(a)*r,y,sin(a)*r];}),.0036);g.cord([[.02,.186,.04],[.05,.17,.075],[.06,.12,.108]],.003,{closed:false});g.label([.055,.112,.110],.085,5,[.35,.18,1],{tilt:.1,bend:.14});},
 cake(g){const h=[.165,.072,.165],c=lin('#f3ddd8'),k=lin('#a8455c');g.soft([0,.072,0],h,.004,'card',{tint:shade(c,1.12),n:2,per:.2});g.soft([0,.150,0],[.169,.018,.169],.004,'card',{tint:shade(c,1.18),n:2,per:.2});g.band([0,.084,0],[.169,.084,.169],.024,'x',{tint:k});g.band([0,.084,0],[.169,.084,.169],.024,'z',{tint:k});g.bow([0,.090,.174],.19,k);g.label([.085,.171,.085],.10,6,[0,1,0],{tilt:.05});},
 jam(g){const x=.150,z=.112,H=.105;for(let i=0;i<5;i++)g.soft([0,.010+i*.021,0],[x-.010+i*.0022,.0125,z-.010+i*.0022],.012,'wicker',{per:.26,n:3,off:[0,i*.09]});g.cord(Array.from({length:44},(_,i)=>{const a=i/44*TAU,e=.24,c=cos(a),s=sin(a);return [Math.sign(c)*Math.abs(c)**e*x,H,Math.sign(s)*Math.abs(s)**e*z];}),.0085,{tile:'wicker',tint:[1.05,1,.95],sides:8});
  for(const [i,px,pz] of [[0,-.092,-.052],[1,0,-.054],[2,.092,-.050],[3,-.090,.054],[4,.002,.052],[5,.093,.054]]){const c=lin(['#7c1426','#5b1a4a','#b3541a','#7c1426','#a8701a','#5b1a4a'][i]);g.turned([px,.03,pz],[[.036,0],[.039,.01],[.039,.085],[.031,.099],[.031,.11]],'wax',{tint:shade(c,2.2),times:1,seg:16});g.turned([px,.03,pz],[[.045,.090],[.0345,.103],[.0335,.114],[.028,.120],[0,.121]],'check',{times:1,seg:22,frill:.10,tint:i%2?[.75,.95,1.3]:ONE});g.cord(Array.from({length:14},(_,k)=>{const a=k/14*TAU;return [px+cos(a)*.0355,.03+.1015,pz+sin(a)*.0355];}),.002,{sides:4});}
  g.label([0,.06,z+.004],.10,7,[0,0,1],{tilt:-.04});},
 letterbox(g){kraft(g,[0,.074,0],[.134,.074,.102],0,{seed:5});tie(g,[0,.074,0],[.138,.077,.106]);g.label([.062,.080,.1105],.085,4,[0,0,1],{tilt:.06});},
};
/** the hen that travels in the crate: her neck and head only; +z is where she looks */
function hen(g){const F=ONE;g.tube([[0,-.085,-.018],[0,-.045,-.012],[0,-.010,0],[0,.018,.008]],q=>.040-.016*q,12,'feather',{tint:F,surf:[0,0,0,0],around:1,along:1.2});g.turned([0,.012,.012],[[0,-.024],[.018,-.018],[.0255,0],[.022,.016],[.012,.025],[0,.028]],'feather',{seg:14,times:1});
 const red=lin('#c22a24');for(const [z,y,r] of [[.022,.040,.008],[.012,.046,.0105],[0,.045,.010],[-.012,.038,.0085]])g.soft([0,y,z],[.0035,r,r*.85],.003,'card',{tint:red,n:2});for(const s of [-1,1]){g.soft([s*.006,-.012,.036],[.0035,.012,.006],.003,'card',{tint:shade(red,.9),n:2});g.ball([s*.0225,.018,.022],.0052,9,7,'card',[.012,.010,.010],[0,0,0,0]);g.ball([s*.0255,.0195,.0245],.0014,5,4,'card',[1.2,1.2,1.2],[0,0,0,0]);}
 g.tube([[0,.013,.030],[0,.010,.044],[0,.004,.056]],q=>.0105*(1-q)+.0012,7,'wax',{tint:[1.6,3.2,1.4],surf:[0,0,0,0]});}
/** the board behind the saddle, on two leather cushions that lie on the horse. deep(x,z): how far below the top of the board
    the back is there; two straps run forward to the saddle */
function rack(g,deep){const x=.205,z=.180,hide=[.37,.27,.20];for(const s of [-.15,-.05,.05,.15])g.soft([s,-.011,0],[.045,.010,z],.004,'plank',{n:2,per:.6,off:[s*2,.3]});for(const b of [-1,1])g.soft([0,-.028,b*.125],[x,.008,.020],.004,'plank',{n:2,per:.6,off:[.2,b*.3]});
 for(const a of [-1,1])g.soft([a*(x-.002),.004,0],[.005,.016,z],.004,'plank',{n:2,per:.6});
 for(const a of [-1,1]){
  /* the cushion: round at its edges, its underside is the shape of the back */
  const nx=9,nz=13,Z=.168,top=-.034,puff=(u,v)=>Math.sqrt(Math.max(0,1-Math.abs(u*2-1)**2.6)*Math.max(0,1-Math.abs(v*2-1)**4));
  const at=(u,v,s)=>{const px=a*mix(.022,.178,u),pz=mix(-Z,Z,v),d=-clamp(deep(px,pz),.045,.165)-.006,m=(top+d)/2,e=puff(u,v);return [px,s?mix(m,d,.55+.45*e):mix(m,top,.35+.65*e),pz];};
  for(const s of [0,1])g.grid(nz,nx,(q,c)=>g.at(at(c,q,s),[0,s?-1:1,0],wrap(c*.9),wrap(q*1.6),'kraft',shade(hide,s?.8:1.1)));
  const rim=[];for(let i=0;i<nx;i++)rim.push([i/nx,0]);for(let j=0;j<nz;j++)rim.push([1,j/nz]);for(let i=nx;i>0;i--)rim.push([i/nx,1]);for(let j=nz;j>=0;j--)rim.push([0,j/nz]);
  g.grid(1,rim.length-1,(q,_,s,k)=>{const [u,v]=rim[k];return g.at(at(u,v,s),unit([a*(u*2-1),0,v*2-1]),wrap(k*.12),q,'kraft',shade(hide,s?.75:1));});
  g.cord([...Array(7)].map((_,k)=>{const f=k/6,pz=mix(Z+.004,Z+.085,f),px=a*.115;return [px,mix(-.030,-deep(px,Math.min(.24,pz))+.010,Math.min(1,f*1.25)),pz];}),.0065,{tile:'kraft',tint:shade(hide,1.2),closed:false,sides:6});
 }}
export const bakeGoods=(T,f,Kind=Goods,...a)=>{const g=new Kind();f(g,...a);outward(g);const b=new T.BufferGeometry(),s=(n,v,k)=>b.setAttribute(n,new T.Float32BufferAttribute(v,k));s('position',g.p,3);s('normal',g.n,3);s('uv',g.u,2);s('color',g.c,3);b.setIndex(g.i);b.computeBoundingSphere();b.computeBoundingBox();return b;};
let art=null;
export function loadParcels(T){
 if(art)return art;const at=f=>new URL('./'+f,import.meta.url).href+'?v=2',get=(f,srgb)=>new T.TextureLoader().loadAsync(at(f)).then(t=>{if(srgb)t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t;});
 return art=Promise.all([get('parcels-colour.webp',true),get('parcels-relief.webp')]).then(([map,relief])=>{
  const m=new T.MeshStandardMaterial({map,normalMap:relief,vertexColors:true,side:T.DoubleSide,roughness:1,metalness:0});m.name='Ride days parcels';m.shadowSide=T.DoubleSide;m.normalScale.set(.8,.8);
  m.onBeforeCompile=sh=>{const chunk=T.ShaderChunk.normal_fragment_maps,from='texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0';if(!chunk.includes(from))console.warn('ride days: the relief is read in another way now');
   sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_maps>',chunk.replace(from,'vec3(texture2D( normalMap, vNormalMapUv ).xy * 2.0 - 1.0,1.0)')).replace('#include <roughnessmap_fragment>','float roughnessFactor=texture2D(normalMap,vNormalMapUv).b;');};
  m.customProgramCacheKey=()=>'ride-days-1';return m;}).catch(e=>{art=null;throw e;});
}
const kept=new Map(),geo=(T,k,f,...a)=>{if(!kept.has(k))kept.set(k,bakeGoods(T,f,Goods,...a));return kept.get(k);};
export const parcelGeometry=(T,id)=>geo(T,id,MAKE[id]);
export const henGeometry=T=>geo(T,'hen',hen);
export const rackGeometry=(T,feet)=>bakeGoods(T,rack,Goods,feet);
