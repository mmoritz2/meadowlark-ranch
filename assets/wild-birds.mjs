/* Hens, mallards and bluebirds: small birds modelled in code, original to this game.
 *
 * Each bird is one mesh on a dozen bones, so it is one draw call: a body lofted along the curve of a real
 * bird's back and neck, folded wings and a tail laid over it, a bill, a comb, scaled legs with toes. The
 * plumage is painted into the vertices; one shared shader lays the feathers over it like roof tiles, puts
 * the green gloss on a drake's head and lets everything melt into plain colour before it could shimmer.
 *
 * createWildBird(THREE,kind,variant) -> {root,mesh,height,update(dt,state),dispose()}
 *   kind: 'hen' (red, white, barred), 'mallard' (drake, hen), 'bluebird'; +Z is forward, feet on y=0
 *   (a mallard floats: y=0 is the water line). state: {speed, mode, flying, turn, still} */
const TAU=Math.PI*2,clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,mix=(a,b,k)=>a+(b-a)*k,ss=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
const mix3=(a,b,k)=>[mix(a[0],b[0],k),mix(a[1],b[1],k),mix(a[2],b[2],k)];
const hash=n=>{const s=Math.sin(n*127.1+11.7)*43758.5453;return s-Math.floor(s);};
/* bones: name, parent, joint [x,y,z]; every bind rotation is the identity */
const BONES=['root','body','neck','head','legL','legR','footL','footR','foldL','foldR','wingL','wingR','tail'];
const B=Object.fromEntries(BONES.map((n,i)=>[n,i])),PARENT=[-1,0,1,2,0,0,4,5,1,1,1,1,1];

function sheet(){   // what every part is written into
 const s={p:[],c:[],f:[],uv:[],si:[],sw:[],ix:[]};
 s.v=(p,c,f,uv,w)=>{s.p.push(p[0],p[1],p[2]);s.c.push(c[0],c[1],c[2]);s.f.push(f[0],f[1],f[2],f[3]);s.uv.push(uv[0],uv[1]);const a=w.slice(0,2),t=a.reduce((n,x)=>n+x[1],0)||1;for(let k=0;k<4;k++){s.si.push(a[k]?a[k][0]:0);s.sw.push(a[k]?a[k][1]/t:0);}return s.p.length/3-1;};
 s.quad=(a,b,c,d)=>s.ix.push(a,b,c,a,c,d);
 /* a finished part is turned the right way out: the faces of a closed shape enclose a positive volume */
 s.done=0;s.close=()=>{const at=(i,k)=>s.p[3*s.ix[i]+k],c=[0,0,0],n=s.ix.length-s.done;for(let i=s.done;i<s.ix.length;i++)for(let k=0;k<3;k++)c[k]+=at(i,k)/n;let v=0;
  for(let i=s.done;i<s.ix.length;i+=3){const [a,b,d]=[0,1,2].map(j=>[0,1,2].map(k=>at(i+j,k)-c[k]));v+=a[0]*(b[1]*d[2]-b[2]*d[1])+a[1]*(b[2]*d[0]-b[0]*d[2])+a[2]*(b[0]*d[1]-b[1]*d[0]);}
  if(v<0)for(let i=s.done;i<s.ix.length;i+=3){const t=s.ix[i+1];s.ix[i+1]=s.ix[i+2];s.ix[i+2]=t;}s.done=s.ix.length;};
 return s;
}
const cr=(a,b,c,d,t)=>.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t);
/* rings [z,y,half width,up,down] smoothed into n of them, with the arc length along the middle */
function spline(rows,n){const out=[],m=rows.length-1;for(let i=0;i<n;i++){const u=i/(n-1)*m,k=Math.min(m-1,Math.floor(u)),t=u-k,q=[rows[Math.max(0,k-1)],rows[k],rows[k+1],rows[Math.min(m,k+2)]];out.push(rows[0].map((_,j)=>j<2?cr(q[0][j],q[1][j],q[2][j],q[3][j],t):Math.max(.0008,cr(q[0][j],q[1][j],q[2][j],q[3][j],t))));}
 let s=0;return out.map((r,i)=>{const a=out[Math.max(0,i-1)],b=out[Math.min(n-1,i+1)];let tz=b[0]-a[0],ty=b[1]-a[1];const l=Math.hypot(tz,ty)||1;if(i)s+=Math.hypot(r[0]-out[i-1][0],r[1]-out[i-1][1]);return {z:r[0],y:r[1],w:r[2],u:r[3],d:r[4],tz:tz/l,ty:ty/l,s,t:i/(n-1)};});}
/* the body: rings across the curve; paint(ring, angle, x,y,z) -> [colour, [feather, gloss, sheen, mottle]] */
function loft(s,rows,rings,sides,paint,weigh,tile){
 const R=spline(rows,rings),id=[];
 for(const r of R){const row=[];for(let j=0;j<=sides;j++){const a=j/sides*TAU,c=Math.cos(a),q=Math.sin(a),h=c>0?r.u:r.d,x=r.w*Math.sign(q)*Math.pow(Math.abs(q),.92),up=h*c,z=r.z-r.ty*up,y=r.y+r.tz*up,[col,fin]=paint(r,c,x,y,z);
   row.push(s.v([x,y,z],col,fin,[(a-Math.PI)*(r.w+(r.u+r.d)*.5)*.5/tile[0],r.s/tile[1]],weigh(r,y,z)));}id.push(row);}
 for(let i=0;i<R.length-1;i++)for(let j=0;j<sides;j++)s.quad(id[i][j],id[i][j+1],id[i+1][j+1],id[i+1][j]);
 for(const end of [0,R.length-1]){const r=R[end],[col,fin]=paint(r,0,0,r.y,r.z),c=s.v([0,r.y,r.z],col,fin,[0,r.s/tile[1]],weigh(r,r.y,r.z));for(let j=0;j<sides;j++)end?s.ix.push(c,id[end][j],id[end][j+1]):s.ix.push(c,id[end][j+1],id[end][j]);}
 s.close();return R;
}
/* a plate of feathers (a folded or an open wing, a tail feather, a comb): at(u,v) -> the middle surface and its
   thickness; both faces are drawn so it holds up from every side */
function plate(s,nu,nv,at,paint,w,tile=[1,1]){
 const face=side=>{const id=[];for(let i=0;i<=nu;i++){const row=[];for(let j=0;j<=nv;j++){const u=i/nu,v=j/nv,p=at(u,v,side),[c,f]=paint(u,v,side);row.push(s.v(p,c,f,[v*tile[0],(1-u)*tile[1]],w(u,v)));}id.push(row);}
  for(let i=0;i<nu;i++)for(let j=0;j<nv;j++)side>0?s.quad(id[i][j],id[i][j+1],id[i+1][j+1],id[i+1][j]):s.quad(id[i][j],id[i+1][j],id[i+1][j+1],id[i][j+1]);return id;};
 const a=face(1),b=face(-1),rim=(p,q)=>{for(let k=0;k<p.length-1;k++)s.quad(p[k],p[k+1],q[k+1],q[k]);};
 rim(a[nu],b[nu]);rim(b[0],a[0]);rim(b.map(r=>r[nv]),a.map(r=>r[nv]));rim(a.map(r=>r[0]),b.map(r=>r[0]));s.close();
}
function tube(s,pts,radii,sides,col,fin,w){
 const id=[];for(let i=0;i<pts.length;i++){const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)];let t=[b[0]-a[0],b[1]-a[1],b[2]-a[2]];const l=Math.hypot(...t)||1;t=t.map(v=>v/l);
  let n=Math.abs(t[1])>.8?[1,0,0]:[0,1,0],d=n[0]*t[0]+n[1]*t[1]+n[2]*t[2];n=n.map((v,k)=>v-t[k]*d);const ln=Math.hypot(...n);n=n.map(v=>v/ln);const m=[t[1]*n[2]-t[2]*n[1],t[2]*n[0]-t[0]*n[2],t[0]*n[1]-t[1]*n[0]],row=[],r=radii[i];
  for(let j=0;j<=sides;j++){const g=j/sides*TAU,c=Math.cos(g)*r,q=Math.sin(g)*r;row.push(s.v([0,1,2].map(k=>pts[i][k]+n[k]*c+m[k]*q),typeof col==='function'?col(i/(pts.length-1)):col,fin,[j/sides*3,i],w));}id.push(row);}
 for(let i=0;i<pts.length-1;i++)for(let j=0;j<sides;j++)s.quad(id[i][j],id[i][j+1],id[i+1][j+1],id[i+1][j]);s.close();
}
function ball(s,c,r,seg,rings,col,fin,w){const id=[];for(let i=0;i<=rings;i++){const row=[],a=i/rings*Math.PI;for(let j=0;j<=seg;j++){const b=j/seg*TAU,n=[Math.sin(a)*Math.cos(b),Math.cos(a),Math.sin(a)*Math.sin(b)];row.push(s.v(n.map((v,k)=>c[k]+v*(Array.isArray(r)?r[k]:r)),typeof col==='function'?col(n):col,fin,[0,0],w));}id.push(row);}
 for(let i=0;i<rings;i++)for(let j=0;j<seg;j++)s.quad(id[i][j],id[i][j+1],id[i+1][j+1],id[i+1][j]);s.close();}
/* an eye: a wet ball with an iris that looks out to the side and a little forward */
const eye=(s,x,y,z,r,iris,w)=>{for(const k of [-1,1])ball(s,[x*k,y,z],r,12,8,n=>{const d=n[0]*k*.93+n[2]*.36;return d>.86?[.004,.004,.004]:d>.45?iris:[.02,.016,.012];},[0,1,0,0],w);};

/* ------------------------------------------------------------------ the kinds ------------------ */
const KIND={
 hen:{
  height:.43,joints:{body:[0,.225,-.01],neck:[0,.285,.092],head:[0,.372,.128],legL:[.043,.185,-.004],legR:[-.043,.185,-.004],footL:[.043,.075,-.018],footR:[-.043,.075,-.018],foldL:[.08,.26,.06],foldR:[-.08,.26,.06],wingL:[.07,.27,.05],wingR:[-.07,.27,.05],tail:[0,.275,-.115]},
  coats:{
   red:{back:[.235,.062,.018],side:[.30,.092,.026],breast:[.27,.078,.022],hackle:[.44,.155,.036],tail:[.030,.028,.026],wing:[.215,.055,.017],mottle:.12},
   white:{back:[.66,.62,.54],side:[.70,.665,.585],breast:[.68,.64,.56],hackle:[.72,.665,.55],tail:[.62,.585,.52],wing:[.67,.63,.555],mottle:.05},
   barred:{back:[.185,.182,.180],side:[.215,.212,.206],breast:[.215,.21,.204],hackle:[.27,.264,.252],tail:[.12,.119,.12],wing:[.18,.177,.175],mottle:.9}},
  build(s,K){
   const body=[[-.158,.300,.010,.010,.010],[-.140,.290,.040,.032,.040],[-.108,.266,.069,.050,.068],[-.066,.246,.088,.061,.090],[-.020,.234,.097,.066,.100],[.026,.233,.096,.068,.099],[.066,.246,.086,.064,.090],[.096,.272,.066,.054,.071],[.113,.304,.048,.043,.052],[.120,.334,.036,.034,.040],[.124,.358,.0285,.029,.032],[.131,.379,.0250,.0265,.026],[.146,.391,.0238,.0225,.024],[.162,.390,.0185,.0180,.020],[.175,.386,.0100,.0105,.012]];
   loft(s,body,46,30,(r,c,x,y,z)=>{const nk=ss(.60,.72,r.t),hd=ss(.835,.875,r.t);let col=mix3(mix3(K.side,K.breast,ss(.45,.62,r.t)),K.back,ss(.1,.75,c));col=mix3(col,K.hackle,nk*(1-hd));col=mix3(col,mix3(K.back,K.tail,.55),ss(.14,.02,r.t)*.7);
     const face=hd*ss(-.15,.15,-Math.abs(c+.05)+.62)*ss(.875,.91,r.t);col=mix3(mix3(col,K.hackle,hd),[.42,.030,.022],face);const n=.9+.2*hash(Math.floor(z*400)+Math.floor(y*377)*7);return [col.map(v=>v*n),[mix(1,.55,nk)*(1-face),.12*face,0,K.mottle*(1-face)]];},
    r=>r.t>.86?[[B.head,1]]:r.t>.62?[[B.neck,ss(.60,.74,r.t)],[r.t>.76?B.head:B.body,r.t>.76?ss(.76,.87,r.t):1-ss(.60,.74,r.t)]]:[[B.body,1]],[.0165,.0205]);
   /* the thighs' feather trousers */
   for(const k of [-1,1])tube(s,[[.044*k,.205,.008],[.045*k,.165,.004],[.045*k,.128,-.006],[.044*k,.098,-.014]],[.047,.040,.026,.0125],12,t=>mix3(K.side,K.breast,t).map(v=>v*(1-.25*t)),[.8,0,0,K.mottle],[[k>0?B.legL:B.legR,1]]);
   for(const k of [-1,1]){const w=[[k>0?B.footL:B.footR,1]],shin=[.52,.335,.085],lg=[[k>0?B.legL:B.legR,1]];
    tube(s,[[.044*k,.112,-.012],[.043*k,.074,-.018]],[.0088,.0082],8,shin,[0,.2,0,0],lg);tube(s,[[.043*k,.077,-.018],[.043*k,.045,-.010],[.043*k,.014,-.004],[.043*k,.007,-.002]],[.0084,.0070,.0076,.0074],8,shin,[0,.2,0,0],w);
    for(const [ax,az,l] of [[-.42,.91,.050],[0,1,.060],[.44,.90,.050],[.12,-1,.024]])tube(s,[[.043*k,.0095,-.003],[(.043+ax*k*l*.5)*k*k*1+(k<0?-.086*0:0),.0098,-.003+az*l*.5],[.043*k+ax*k*l*.86,.0062,-.003+az*l*.86],[.043*k+ax*k*l,.0022,-.003+az*l]].map((p,i)=>i===1?[.043*k+ax*k*l*.5,p[1],p[2]]:p),[.0058,.0048,.0038,.0010],7,t=>t>.8?[.10,.075,.045]:shin,[0,.2,0,0],w);}
   /* folded wings: shoulder to tip, tucked against the flank and up toward the tail */
   for(const k of [-1,1])plate(s,12,8,(u,v,side)=>{const z=mix(.070,-.122,u),top=mix(.276,.296,u)-.018*Math.sin(u*Math.PI),deep=mix(.050,.012,Math.pow(u,1.7))+.050*Math.sin(Math.min(1,u*1.25)*Math.PI),y=top-deep*v,bulge=Math.sin(Math.min(1,.18+u*.9)*Math.PI);
     const x=mix(.066,.103,Math.sqrt(clamp(bulge)))*mix(.84,1.06,Math.sin(clamp(.2+v*.75)*Math.PI*.62))-.030*ss(.55,1,u);return [(x+(side>0?.0052*Math.sin(Math.PI*clamp(.08+v*.86))*(1-u*.6):-.012))*k,y,z];},(u,v)=>{const pr=ss(.42,.56,u);return [mix3(mix3(K.wing,K.back,(1-v)*.4),mix3(K.wing,K.tail,.45),pr*ss(.3,.8,v)).map(c=>c*(1-.12*v)),[mix(1,.75,pr),0,0,K.mottle]];},()=>[[k>0?B.foldL:B.foldR,1]],[3.2,7.5]);
   /* the tail: two shingled fans held up behind, a hen's tent */
   for(let i=0;i<9;i++){const a=(i-4)/4,len=.128-.030*a*a,wide=.017,tilt=.80-.26*a*a,side=a*.040;plate(s,7,3,(u,v,f)=>{const e=(v-.5)*2,w=wide*(.55+.6*Math.sin(clamp(u*.9+.12)*Math.PI*.85)),z=-.118-Math.cos(tilt)*len*u,y=.284+Math.sin(tilt)*len*u-.012*u*u;return [side*(.45+1.0*u)+e*w*(1-.55*Math.abs(a)),y-Math.abs(a)*e*Math.sign(a||1)*w*.9-Math.abs(a)*.014+f*.0012,z+(4-Math.abs(i-4))*.0010];},(u,v)=>[mix3(K.back,K.tail,ss(.10,.38,u)).map(c=>c*(.85+.3*Math.abs(v-.5)*2)),[.30,.10,.10*(K.mottle<.2&&K.tail[0]<.1?1:0),K.mottle]],()=>[[B.tail,1]],[1.2,4]);}
   /* comb, wattles, ear lobes, bill, eyes */
   const comb=[.50,.024,.018],top=u=>.0095+.0165*Math.sin(clamp(u*1.05)*Math.PI)*(.64+.36*Math.abs(Math.sin(u*Math.PI*5.0)));
   plate(s,30,3,(u,v,f)=>[f*mix(.0040,.0011,v),mix(.4085,.4045,Math.abs(u-.45))+v*top(u)-.004+(u<.2?-.010*(1-u/.2):0),mix(.112,.176,u)+(v*-.006)],(u,v)=>[comb.map(c=>c*(.72+.4*v)),[0,.32,0,0]],()=>[[B.head,1]]);
   for(const k of [-1,1]){ball(s,[.0085*k,.3625,.1685],[.0052,.0150,.0088],10,8,[.47,.022,.018],[0,.32,0,0],[[B.head,1]]);ball(s,[.0215*k,.3760,.1385],[.0028,.0078,.0062],8,6,[.55,.18,.14],[0,.2,0,0],[[B.head,1]]);}
   tube(s,[[0,.3890,.168],[0,.3895,.179],[0,.3868,.189],[0,.3815,.1965]],[.0102,.0080,.0048,.0008],10,t=>mix3([.36,.235,.075],[.50,.36,.15],t),[0,.45,0,0],[[B.head,1]]);tube(s,[[0,.3830,.168],[0,.3810,.180],[0,.3795,.1885]],[.0078,.0048,.0010],8,[.40,.27,.10],[0,.4,0,0],[[B.head,1]]);
   eye(s,.0212,.3948,.1535,.0050,[.58,.20,.030],[[B.head,1]]);
  }},
 mallard:{
  height:.26,floats:true,joints:{body:[0,.05,0],neck:[0,.085,.155],head:[0,.185,.196],legL:[.05,0,0],legR:[-.05,0,0],footL:[.05,0,0],footR:[-.05,0,0],foldL:[.08,.09,.09],foldR:[-.08,.09,.09],wingL:[.08,.1,.08],wingR:[-.08,.1,.08],tail:[0,.07,-.17]},
  coats:{
   drake:{male:1,back:[.155,.125,.098],side:[.43,.42,.395],breast:[.120,.040,.020],head:[.010,.075,.036],rump:[.012,.012,.013],tail:[.60,.585,.55],wing:[.205,.175,.145],bill:[.52,.44,.055],mottle:.10},
   hen:{male:0,back:[.105,.066,.036],side:[.235,.160,.092],breast:[.215,.135,.072],head:[.235,.168,.105],rump:[.150,.100,.058],tail:[.30,.225,.150],wing:[.130,.085,.050],bill:[.40,.185,.050],mottle:.95}},
  build(s,K){
   const body=[[-.232,.086,.010,.006,.008],[-.214,.080,.034,.016,.022],[-.170,.066,.068,.044,.052],[-.105,.054,.089,.067,.076],[-.030,.049,.099,.080,.086],[.045,.051,.098,.082,.086],[.108,.060,.083,.074,.079],[.150,.080,.061,.058,.066],[.173,.110,.041,.042,.051],[.182,.143,.0315,.0325,.038],[.188,.172,.0300,.0300,.033],[.198,.194,.0305,.0280,.0300],[.215,.203,.0285,.0250,.0265],[.234,.199,.0215,.0190,.0200],[.246,.192,.0140,.0120,.0130]];
   loft(s,body,48,30,(r,c,x,y,z)=>{const hd=ss(.735,.755,r.t),ring=K.male*ss(.700,.716,r.t)*(1-ss(.742,.756,r.t)),br=ss(.44,.54,r.t),rp=ss(.20,.10,r.t);
     let col=mix3(K.side,K.back,ss(.30,.72,c));col=mix3(col,K.breast,br);col=mix3(col,K.rump,rp*(K.male?1:.6));if(K.male)col=mix3(col,[.70,.685,.65],ss(.03,.0,r.t));col=mix3(col,K.head,hd);
     if(K.male)col=mix3(col,[.74,.72,.68],ring);else{const cap=hd*ss(.45,.8,c),line=hd*ss(.13,.03,Math.abs(c-.16));col=mix3(col,[.070,.045,.028],Math.max(cap,line)*.85);col=mix3(col,[.36,.275,.185],hd*ss(-.3,-.7,c)*.8);}
     const n=.92+.16*hash(Math.floor(z*500)+Math.floor(y*433)*5);return [col.map(v=>v*n),[mix(1,.22,hd),K.male*hd*.42,K.male*hd,K.mottle*(1-.75*hd)*(K.male?1-br*.5:1)]];},
    r=>r.t>.82?[[B.head,1]]:r.t>.60?[[B.neck,ss(.58,.72,r.t)],[r.t>.72?B.head:B.body,r.t>.72?ss(.72,.83,r.t):1-ss(.58,.72,r.t)]]:[[B.body,1]],[.0155,.020]);
   for(const k of [-1,1])plate(s,14,8,(u,v,side)=>{const z=mix(.098,-.205,u),top=mix(.108,.124,Math.sin(clamp(u*.9)*Math.PI))-.012*u,deep=.018+.056*Math.sin(clamp(.12+u*.86)*Math.PI),y=top-deep*v,b=Math.sin(clamp(.16+u*.80)*Math.PI);
     return [(mix(.034,.109,Math.sqrt(b))*mix(.72,1.03,ss(0,.85,v))+(side>0?.0056*Math.sin(Math.PI*clamp(.1+v*.84))*(1-u*.5):-.014))*k,y,z];},(u,v)=>{const spec=ss(.44,.49,u)*(1-ss(.66,.71,u))*ss(.56,.66,v),bar=(ss(.40,.44,u)*(1-ss(.71,.75,u))*ss(.50,.56,v))-spec,tip=ss(.72,.86,u);let c=mix3(K.wing,K.back,(1-v)*.6);c=mix3(c,[.045,.036,.030],tip*.8);c=mix3(c,[.70,.68,.64],clamp(bar)*.85);c=mix3(c,[.018,.035,.200],spec);return [c,[.9-.6*spec,.35*spec,spec*.8,K.mottle*(1-spec)]];},()=>[[k>0?B.foldL:B.foldR,1]],[3.4,10]);
   for(let i=0;i<7;i++){const a=(i-3)/3;plate(s,5,2,(u,v,f)=>{const e=(v-.5)*2,w=.013*Math.sin(clamp(.25+u*.72)*Math.PI);return [a*(.010+.026*u)+e*w,.084+.020*u-.010*Math.abs(a)*u+f*.0011+(3-Math.abs(i-3))*.0012,-.196-u*(.066-.014*Math.abs(a))];},(u,v)=>[mix3(K.tail,K.back,.35*(1-u)+(K.male?0:.25*(i%2))),[.3,0,0,K.mottle*.6]],()=>[[B.tail,1]],[1,3]);}
   if(K.male)for(const k of [-1,1])tube(s,[[.007*k,.088,-.186],[.009*k,.101,-.206],[.009*k,.112,-.206],[.007*k,.114,-.196]],[.0060,.0056,.0040,.0008],8,[.010,.011,.012],[0,.3,.4,0],[[B.tail,1]]);
   /* the bill: deep at the face, flat and round at the tip, with a dark nail */
   for(const [lift,up,dn] of [[.0012,1,.45],[-.0022,.25,.9]]){const rows=[[.238,.194,.0128,.0125,.0060],[.252,.1905,.0118,.0088,.0050],[.268,.1865,.0112,.0052,.0042],[.284,.1845,.0118,.0040,.0036],[.297,.1835,.0098,.0032,.0030],[.3025,.1828,.0030,.0014,.0014]].map(r=>[r[0]-(lift<0?.003:0),r[1]+lift,r[2]*(lift<0?.9:1),r[3]*up,r[4]*dn]);loft(s,rows,14,14,(r,c)=>[mix3(K.male?K.bill:mix3(K.bill,[.09,.06,.035],ss(.3,.9,c)*.7),[.035,.028,.020],ss(.93,.97,r.t)),[0,.42,0,0]],()=>[[B.head,1]],[1,1]);}
   eye(s,.0262,.2070,.2185,.0050,[.055,.026,.012],[[B.head,1]]);
  }},
 bluebird:{
  height:.122,joints:{body:[0,.058,-.002],neck:[0,.086,.026],head:[0,.102,.034],legL:[.011,.040,.002],legR:[-.011,.040,.002],footL:[.011,.022,-.003],footR:[-.011,.022,-.003],foldL:[.022,.076,.018],foldR:[-.022,.076,.018],wingL:[.019,.080,.014],wingR:[-.019,.080,.014],tail:[0,.048,-.040]},
  coats:{blue:{back:[.030,.105,.400],side:[.36,.120,.040],breast:[.43,.135,.045],belly:[.66,.63,.58],wing:[.032,.090,.330],tip:[.030,.034,.055],mottle:.05}},
  build(s,K){
   const body=[[-.050,.056,.0045,.0040,.0045],[-.040,.0605,.0135,.0110,.0130],[-.022,.0690,.0240,.0185,.0265],[-.002,.0780,.0290,.0225,.0318],[.014,.0885,.0276,.0225,.0288],[.0245,.1005,.0220,.0200,.0222],[.0300,.1115,.0190,.0185,.0190],[.0370,.1205,.0178,.0168,.0172],[.0470,.1235,.0150,.0136,.0146],[.0545,.1222,.0092,.0084,.0092],[.0575,.1215,.0040,.0036,.0040]];
   loft(s,body,34,24,(r,c,x,y,z)=>{const up=ss(-.02,.22,c-(r.t>.66?.02:0)),vent=ss(.36,.24,r.t);let col=mix3(mix3(K.breast,K.belly,Math.max(vent,ss(-.55,-.9,c)*ss(.55,.40,r.t))),K.back,up);col=mix3(col,K.back.map(v=>v*.55),ss(.80,.92,r.t)*ss(.5,.1,Math.abs(c-.15))*.6);const n=.93+.14*hash(Math.floor(z*1500)+Math.floor(y*1433)*5);return [col.map(v=>v*n),[.65,.05*up,0,.05]];},
    r=>r.t>.72?[[B.head,1]]:r.t>.50?[[B.neck,ss(.48,.64,r.t)],[r.t>.62?B.head:B.body,r.t>.62?ss(.62,.74,r.t):1-ss(.48,.62,r.t)]]:[[B.body,1]],[.0065,.0085]);
   for(const k of [-1,1])plate(s,11,6,(u,v,side)=>{const z=mix(.021,-.060,u),y=mix(.0995,.0625,Math.pow(u,.9))-(.006+.020*Math.sin(clamp(.14+u*.84)*Math.PI))*v+.002,b=Math.sin(clamp(.2+u*.74)*Math.PI);return [(mix(.010,.0315,Math.sqrt(b))*mix(.74,1.04,ss(0,.8,v))+(side>0?.0016:-.004))*k,y,z];},(u,v)=>[mix3(mix3(K.back,K.wing,ss(.1,.4,u)),K.tip,ss(.50,.85,u)*ss(.1,.7,v)*.85),[.8,.05,0,.05]],()=>[[k>0?B.foldL:B.foldR,1]],[2.6,8]);
   /* the open wing: arm, hand and nine fingers of primaries along one edge; small as a seed until it opens */
   for(const k of [-1,1])plate(s,16,6,(u,v,side)=>{const span=.122*u,finger=u>.42?.0062*Math.abs(Math.sin((u-.42)*Math.PI*9/.58)):.0018*Math.abs(Math.sin(u*Math.PI*14)),chord=(.044*(1-.10*u)-.030*Math.pow(clamp((u-.55)/.45),2.1))-finger*v,lead=.020+.012*Math.sin(u*Math.PI*.72)-.034*u*u;
     return [(.016+span)*k,.095+.012*Math.sin(u*Math.PI*.8)-.004*v*v+side*.0011*(1-.6*u)*(1-v*.6),lead-chord*v];},(u,v,side)=>[side>0?mix3(mix3(K.back,K.wing,v),K.tip,ss(.45,.95,v*.45+u*.6)*.8):mix3([.42,.40,.39],[.20,.205,.24],v),[.6,0,0,0]],()=>[[k>0?B.wingL:B.wingR,1]],[4,3]);
   for(let i=0;i<6;i++){const a=(i-2.5)/2.5;plate(s,5,2,(u,v,f)=>[a*(.0035+.0068*u)+(v-.5)*.0076*(.7+.5*u),.0590-.012*u+f*.0005+(2.5-Math.abs(i-2.5))*.0004,-.041-u*.049],u=>[mix3(K.back,K.tip,.35*u),[.2,.05,0,0]],()=>[[B.tail,1]],[1,2]);}
   for(const k of [-1,1]){const w=[[k>0?B.footL:B.footR,1]],c=[.030,.026,.024];tube(s,[[.011*k,.058,.002],[.011*k,.048,.000],[.011*k,.036,-.003]],[.0085,.0056,.0016],7,mix3(K.belly,K.breast,.3),[.4,0,0,0],[[k>0?B.legL:B.legR,1]]);tube(s,[[.011*k,.037,-.003],[.011*k,.018,.001]],[.0011,.0011],6,c,[0,.2,0,0],w);for(const [ax,az] of [[-.35,.94],[0,1],[.35,.94],[0,-1]])tube(s,[[.011*k,.0175,.001],[.011*k+ax*.009,.0162,.001+az*.009],[.011*k+ax*.014,.0148,.001+az*.014]],[.0011,.0010,.0003],5,c,[0,.2,0,0],w);}
   tube(s,[[0,.1215,.0545],[0,.1212,.0620],[0,.1198,.0690]],[.0040,.0025,.0003],8,[.022,.021,.022],[0,.4,0,0],[[B.head,1]]);eye(s,.0140,.1255,.0465,.0028,[.030,.016,.010],[[B.head,1]]);
   for(let i=1;i<s.p.length;i+=3)s.p[i]-=.0142;   // it sits low on its legs
  }}
};
/* ------------------------------------------------------------------ the shared plumage shader --- */
let material=null;
function plumage(T){
 if(material)return material;
 const m=material=new T.MeshStandardMaterial({name:'Wild birds | plumage',vertexColors:true,roughness:.86,envMapIntensity:.6});
 m.onBeforeCompile=sh=>{
  sh.vertexShader='attribute vec4 aFin;attribute vec2 aTile;varying vec4 vFin;varying vec2 vTile;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvFin=aFin;vTile=aTile;');
  sh.fragmentShader=`varying vec4 vFin;varying vec2 vTile;
float wbH(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
/* feathers like roof tiles: the ones nearer the head lie over the ones behind. x how far the tip is, y shade under the next, z hash */
vec3 wbFeather(vec2 q){float r0=floor(q.y)+1.0;for(int i=0;i<3;i++){float r=r0-float(i),cx=q.x+.5*mod(r,2.0),dx=fract(cx)-.5,tip=r-.62+1.7*dx*dx;if(q.y>tip||i==2){
  float r1=r+1.0,dx1=fract(q.x+.5*mod(r1,2.0))-.5,over=r1-.62+1.7*dx1*dx1-q.y;return vec3(clamp(q.y-tip,0.0,2.0),exp(-max(over,0.0)*7.0),wbH(vec2(floor(cx),r)));}}return vec3(1.0,0.0,.5);}
`+sh.fragmentShader
   .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
 float wbHt=0.0;{float px=max(fwidth(vTile.x),fwidth(vTile.y)),k=vFin.x*(1.0-smoothstep(.22,.75,px));vec3 f=wbFeather(vTile),c=diffuseColor.rgb;
  float edge=1.0-smoothstep(.02,.26,f.x),barb=sin((f.x*9.0+abs(fract(vTile.x)-.5)*26.0)*3.0)*.5+.5;
  c*=mix(1.0,(.88+.24*f.z)*(1.0-.30*f.y)*(1.0+.07*edge)*(.92+.16*barb),k);
  float dark=smoothstep(.07+.10*f.z,.24+.14*f.z,f.x)*(1.0-smoothstep(.62,.95,f.x)*.8);c*=mix(1.0,mix(1.38,.40+.22*f.z,dark),vFin.w*k);
  float nv=clamp(dot(normalize(vNormal),normalize(vViewPosition)),0.0,1.0);c=mix(c,c*vec3(.55,.85,3.2)+vec3(.012,.004,.035),vFin.z*smoothstep(.75,.25,nv));
  diffuseColor.rgb=c;roughnessFactor=mix(mix(.90,.30,smoothstep(.0,.5,vFin.y)),.05,smoothstep(.85,1.0,vFin.y));wbHt=(f.x*.5-f.y*.6)*k;}`)
   .replace('#include <clearcoat_normal_fragment_begin>',`{vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition),r1=cross(dy,normal),r2=cross(normal,dx);float det=dot(dx,r1);normal=normalize(abs(det)*normal-sign(det)*(dFdx(wbHt)*r1+dFdy(wbHt)*r2)*.0016);}
#include <clearcoat_normal_fragment_begin>`);};
 m.customProgramCacheKey=()=>'wild-bird-plumage-1';return m;
}
const shapes=new Map();
function shape(T,kind,variant){
 const key=kind+'|'+variant;if(shapes.has(key))return shapes.get(key);
 const D=KIND[kind],s=sheet();D.build(s,D.coats[variant]);const n=s.p.length/3,g=new T.BufferGeometry(),P=new Float32Array(s.p);
 g.setAttribute('position',new T.BufferAttribute(P,3));g.setIndex(n>65535?new T.BufferAttribute(new Uint32Array(s.ix),1):new T.BufferAttribute(new Uint16Array(s.ix),1));g.computeVertexNormals();
 /* one normal per place, where the skin closes on itself */
 const N=g.attributes.normal,at=new Map();for(let i=0;i<n;i++){const k=s.p.slice(3*i,3*i+3).map(v=>Math.round(v*4e4)).join();const a=at.get(k);a?a.push(i):at.set(k,[i]);}
 for(const a of at.values())if(a.length>1){let x=0,y=0,z=0;for(const i of a){x+=N.getX(i);y+=N.getY(i);z+=N.getZ(i);}const l=Math.hypot(x,y,z);if(l>.4)for(const i of a)if((N.getX(i)*x+N.getY(i)*y+N.getZ(i)*z)/l>.2)N.setXYZ(i,x/l,y/l,z/l);}
 const u8=(a,k)=>{const o=new Uint8Array(a.length);for(let i=0;i<a.length;i++)o[i]=Math.round(clamp(a[i])*255);return new T.BufferAttribute(o,k,true);};
 g.setAttribute('color',new T.BufferAttribute(new Float32Array(s.c),3));g.setAttribute('aFin',u8(s.f,4));g.setAttribute('aTile',new T.BufferAttribute(new Float32Array(s.uv),2));
 g.setAttribute('skinIndex',new T.BufferAttribute(new Uint8Array(s.si),4));g.setAttribute('skinWeight',new T.BufferAttribute(new Float32Array(s.sw),4));g.computeBoundingBox();g.computeBoundingSphere();
 const out={geometry:g,triangles:s.ix.length/3};shapes.set(key,out);return out;
}
export const WILD_BIRD_COATS=Object.fromEntries(Object.entries(KIND).map(([k,v])=>[k,Object.keys(v.coats)]));
export function createWildBird(T,kind,variant,seed=0){
 const D=KIND[kind],S=shape(T,kind,variant),mesh=new T.SkinnedMesh(S.geometry,plumage(T)),bones=BONES.map(n=>{const b=new T.Bone();b.name='wb_'+n;return b;}),J=BONES.map(n=>D.joints[n]||[0,0,0]);
 bones.forEach((b,i)=>{const p=PARENT[i];if(p<0)return;b.position.set(J[i][0]-J[p][0],J[i][1]-J[p][1],J[i][2]-J[p][2]);bones[p].add(b);});
 const root=new T.Group();root.name='Wild bird | '+kind+' '+variant;root.add(mesh);mesh.add(bones[0]);mesh.updateMatrixWorld(true);mesh.bind(new T.Skeleton(bones),new T.Matrix4());mesh.name=root.name;mesh.castShadow=true;mesh.receiveShadow=true;
 mesh.boundingSphere=new T.Sphere(new T.Vector3(0,D.height*.45,0),D.height*1.6);
 const base=bones.map(b=>b.position.clone()),X=B,q=n=>bones[X[n]];let t=seed*7.3,ph=seed,walk=0,peck=0,open=0,look=0,lookTo=0,lookT=0,nod=0,dip=0;
 const fold=()=>{for(const [a,b] of [['wingL','foldL'],['wingR','foldR']]){q(a).scale.setScalar(Math.max(.001,open));q(b).scale.setScalar(Math.max(.001,1-open));}};fold();
 /* a hen's walk keeps its head still while the body goes on under it, then thrusts it forward */
 function update(dt,o={}){
  t+=dt;const v=Math.max(0,o.speed||0),go=v>.04?1:0;walk+=(go-walk)*Math.min(1,dt*8);
  lookT-=dt;if(lookT<0){lookT=.5+hash(t*3.1+seed)*2.2;lookTo=(hash(t*5.7+seed)-.5)*(go?.5:1.5);nod=(hash(t*9.1+seed)-.4)*.25;}look+=(lookTo-look)*Math.min(1,dt*16);
  const eat=o.mode==='graze'&&!go?1:0;
  if(kind==='hen'){
   const stride=.19+.10*Math.min(1,v/2.5);ph+=v*dt/stride;const a=ph*TAU,run=ss(1.6,3.4,v);
   for(const [k,L,F] of [[0,'legL','footL'],[Math.PI,'legR','footR']]){const s0=Math.sin(a+k),lift=Math.max(0,Math.cos(a+k));q(L).rotation.x=walk*(-s0*(.46+.2*run)-lift*.25);q(F).rotation.x=walk*(lift*1.05+s0*.18);q(L).position.y=base[X[L]].y+walk*lift*.016;}
   peck+=(eat*(Math.sin(t*1.1+seed*5)>-.35?1:.15)-peck)*Math.min(1,dt*6);const tap=peck*Math.pow(Math.max(0,Math.sin(t*8.5+seed)),6);
   q('body').rotation.x=peck*.66+run*.12+Math.sin(t*2.1+seed)*.008;q('body').rotation.z=walk*Math.sin(a)*.055;q('body').position.y=base[1].y+walk*Math.abs(Math.cos(a))*.006;
   const saw=((ph*2)%1+1)%1,thrust=saw<.35?saw/.35:1-(saw-.35)/.65;q('neck').position.z=base[2].z+walk*(thrust-.5)*.022;
   q('neck').rotation.x=peck*(.92+tap*.16)+walk*.10-.02;q('head').rotation.x=-peck*.30+tap*.10+nod*(1-peck)*.8;q('head').rotation.y=look*(1-peck*.85);q('neck').rotation.y=look*.25*(1-peck);q('tail').rotation.x=-.05+Math.sin(t*1.7+seed)*.03+peck*.15;
  }else if(kind==='mallard'){
   dip+=((eat&&Math.sin(t*.55+seed*3)>.15?1:0)-dip)*Math.min(1,dt*3);
   const b=q('body');b.rotation.x=dip*.16+Math.sin(t*1.25+seed)*.018;b.rotation.z=Math.sin(t*.95+seed*2)*.024;b.rotation.y=Math.sin(t*3.4+seed)*.018*walk;b.position.y=base[1].y+Math.sin(t*1.4+seed)*.004;
   q('neck').rotation.x=dip*1.55+Math.sin(t*3.4+seed)*.03*walk;q('neck').rotation.y=look*.35*(1-dip);q('head').rotation.x=-dip*.25+nod*(1-dip)*.6;q('head').rotation.y=look*.8*(1-dip);q('tail').rotation.y=Math.sin(t*13)*.22*Math.max(0,Math.sin(t*.7+seed*4)-.72)*3.4;
  }else{
   const fly=o.flying?1:0;open+=(fly-open)*Math.min(1,dt*(fly?16:9));if(Math.abs(fly-open)<.02)open=fly;fold();
   const beat=t*TAU*7.5,burst=.55+.45*Math.sin(t*4.2+seed),flap=Math.sin(beat)*(.35+.75*Math.max(0,burst));for(const [n,k] of [['wingL',1],['wingR',-1]]){q(n).rotation.z=k*(.18+flap)*open;q(n).rotation.y=k*(-.16*Math.cos(beat))*open;q(n).rotation.x=-.10*open;}
   const hop=walk*(1-open)*Math.abs(Math.sin(t*9));q('body').rotation.x=open*.62-hop*.10+eat*(1-open)*.55*(Math.sin(t*5+seed)>.2?1:.2);q('body').position.y=base[1].y+hop*.018;q('head').rotation.x=-open*.55+nod*.6;q('head').rotation.y=look*(1-open);
   for(const n of ['legL','legR'])q(n).rotation.x=open*1.25-hop*.35;for(const n of ['footL','footR'])q(n).rotation.x=-open*1.9+hop*.6;q('tail').rotation.x=-open*.30+Math.max(0,Math.sin(t*2.3+seed)-.8)*1.6*(1-open);
  }
 }
 update(0);
 return {root,mesh,kind,variant,height:D.height,floats:!!D.floats,triangles:S.triangles,update,dispose(){mesh.skeleton.dispose();root.removeFromParent();}};
}
