/* Leather wings for the horse-shaped dragons.
 *
 * Built like a bat's: a strong scaled arm (shoulder, elbow, wrist), a thumb claw where it bends, four long fingers
 * and thick skin between them. Shut, the arm is a Z that lies along the horse: back beside the saddle to the elbow,
 * forward and down to the wrist beside the chest, and from there the fingers sweep back to the tail like a closed
 * fan, a hand thick. With somebody in the saddle the same Z passes outside the leg and comes back in to the flank.
 *
 * All places are metres on the standing dragon (+x out from its left side, +y up, +z forward, 0 on the ground under
 * the saddle), so another horse body needs only other numbers in WING_POSES. A wing is one mesh; both wings share one
 * geometry and the right one is mirrored. The shape is worked out here on the processor, so the sun's shadow, the
 * light through the skin and the picture always agree. */
const TAU=Math.PI*2,clamp01=v=>v<0?0:v>1?1:v,mix=(a,b,t)=>a+(b-a)*t,smooth=(a,b,x)=>{const t=clamp01((x-a)/(b-a));return t*t*(3-2*t);};
export const WING_KIND={hide:0,horn:1,plate:2,web:3,spike:4,shield:5};

/* at: shoulder, elbow, wrist; fingers: where each of the four tips lies (first = front edge of the open wing);
   face: which way the upper side of the wing looks; bow: how far each finger bends out of its straight line, along
   the face and, in the plane of the wing, toward the finger behind it. */
export const WING_POSES={
 fold:{at:[[.150,1.500,.365],[.372,1.600,-.425],[.372,1.150,.560]],tips:[[.340,.900,-1.250],[.345,1.055,-1.365],[.345,1.225,-1.350],[.340,1.385,-1.190]],face:[1,.16,.02],bow:[.052,.014],deep:[.060,.030],sag:.026,scallop:.10},
 ride:{at:[[.150,1.490,.445],[.495,1.290,.500],[.556,.950,.690]],tips:[[.345,.830,-1.190],[.345,.965,-1.310],[.340,1.115,-1.305],[.330,1.260,-1.170]],face:[1,.10,.03],bow:[.055,.012],deep:[.060,.030],sag:.026,scallop:.10},
 open:{at:[[.165,1.490,.375],[.830,1.800,.335],[1.640,1.905,.610]],tips:[[3.120,1.800,-.060],[2.860,1.760,-.900],[2.180,1.760,-1.190],[1.400,1.780,-1.010]],face:[-.10,1,-.06],bow:[.085,.060],deep:[.0050,.0032],sag:-.050,scallop:.17},
};
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],len=a=>Math.hypot(a[0],a[1],a[2]),unit=a=>{const l=len(a)||1;return [a[0]/l,a[1]/l,a[2]/l];},dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function bones(p){const [s,e,w]=p.at,v=[sub(e,s),sub(w,e),...p.tips.map(t=>sub(t,w))];return {root:s,dir:v.map(unit),len:v.map(len),face:unit(p.face),bow:p.bow,deep:p.deep,sag:p.sag,scallop:p.scallop};}
const POSE=Object.fromEntries(Object.entries(WING_POSES).map(([k,p])=>[k,bones(p)]));
function swing(a,b,t){let d=Math.max(-1,Math.min(1,dot(a,b)));if(d>.9995)return unit([mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)]);const h=Math.acos(d),k=1/Math.sin(h),u=Math.sin((1-t)*h)*k,v=Math.sin(t*h)*k;return [a[0]*u+b[0]*v,a[1]*u+b[1]*v,a[2]*u+b[2]*v];}
const rollZ=(v,a)=>{const c=Math.cos(a),s=Math.sin(a);return [v[0]*c-v[1]*s,v[0]*s+v[1]*c,v[2]];};
const pitchX=(v,a)=>{const c=Math.cos(a),s=Math.sin(a);return [v[0],v[1]*c-v[2]*s,v[1]*s+v[2]*c];};

/* How thick the arm is: at s (0 shoulder, 1 elbow, 2 wrist), in the plane of the wing and across it. */
const ARM=[[-.10,.120,.044],[0,.138,.070],[.24,.132,.086],[.58,.096,.068],[.86,.074,.057],[1.0,.080,.062],[1.13,.104,.070],[1.38,.106,.068],[1.70,.080,.055],[1.90,.066,.048],[2.00,.074,.055],[2.07,.060,.047],[2.12,.034,.028]];
const short=s=>s>1.9?1.9+(s-1.9)*.62:s;                                      // the palm is a knuckle, not a sausage
const table=(T,x,c)=>{if(x<=T[0][0])return T[0][c];for(let i=1;i<T.length;i++)if(x<=T[i][0]){const a=T[i-1],b=T[i],u=(x-a[0])/(b[0]-a[0]);return mix(a[c],b[c],u*u*(3-2*u)*.5+u*.5);}return T[T.length-1][c];};
const DETAIL={near:{arm:30,around:14,finger:12,ring:7,across:11,along:12,spikes:true},middle:{arm:18,around:9,finger:7,ring:5,across:6,along:7,spikes:true},far:{arm:9,around:6,finger:4,ring:3,across:3,along:4,spikes:false}};
const SEG=33,FS=17;                                                          // samples of the arm's and the fingers' lines

/* The mesh of one (left) wing without a picture library: index, what every point is made of, and solve(pose). */
export function leatherWingShape(detail='near'){
 const d=DETAIL[detail]||DETAIL.near,idx=[],kind=[],along=[],side=[],seed=[],chart=[],bound=[],sheets=[];let n=0;
 const point=(k,t,s,z,u=-1,v=-1)=>{kind.push(k);along.push(t);side.push(s);seed.push(z);chart.push(u,v);return n++;};
 // A solid part: every point keeps its place in the frame of one spot on a line (0 the arm, 1..4 the fingers).
 const solid=(line,s,a,b,c,na,nb,nc)=>bound.push([n-1,line,s,a,b,c,na,nb,nc]);
 const ring=(rows,cols,at,flip=false)=>{for(let r=0;r<rows-1;r++)for(let c=0;c<cols;c++){const e=(c+1)%cols,a=at+r*cols+c,b=at+r*cols+e,f=a+cols,g=b+cols;flip?idx.push(a,b,f,b,g,f):idx.push(a,f,b,b,f,g);}};
 {// the arm, with a muscle above and a second one below that slide past each other
  const at=n;for(let r=0;r<d.arm;r++){const s=-.10+2.22*r/(d.arm-1),ra=table(ARM,s,1),rb=table(ARM,s,2);
   for(let c=0;c<d.around;c++){const th=c/d.around*TAU,ca=Math.cos(th),sa=Math.sin(th),m=1+.07*Math.cos(2*th+.7)*smooth(0,.3,s)*(1-smooth(1.6,2,s));point(WING_KIND.hide,s/2.12,c/d.around,.31,Math.abs(c/d.around*2-1),clamp01((s+.10)/2.22));solid(0,short(s),ca*ra*m,sa*rb*m,0,ca/ra,sa/rb,0);}}
  ring(d.arm,d.around,at);const cap=point(WING_KIND.hide,1,0,.31,.5,1);solid(0,short(2.12),0,0,.010,0,0,1);const last=at+(d.arm-1)*d.around;for(let c=0;c<d.around;c++)idx.push(last+c,cap,last+(c+1)%d.around);
 }
 const cone=(line,s,root,to,bend,r0,flat,rows,cols,k,z)=>{                     // a claw or a raised keel, in the frame there
  const at=n,T0=unit(sub(to,root)),L=len(sub(to,root)),A=unit(cross(T0,Math.abs(T0[1])<.9?[0,1,0]:[1,0,0])),B=cross(T0,A);
  for(let i=0;i<=rows;i++){const t=i/rows,c=[0,1,2].map(q=>root[q]+T0[q]*L*t+bend[q]*Math.sin(t*Math.PI*.5)*t),rr=i===rows?0:r0*Math.pow(1-Math.pow(t,1.35),.85);
   for(let j=0;j<cols;j++){const th=j/cols*TAU,o=[0,1,2].map(q=>A[q]*Math.cos(th)*rr*flat+B[q]*Math.sin(th)*rr),q=unit([0,1,2].map(q=>A[q]*Math.cos(th)/flat+B[q]*Math.sin(th)+T0[q]*r0/L));point(k,t,j/cols,z);solid(line,s,c[0]+o[0],c[1]+o[1],c[2]+o[2],...q);}}
  const c=cross(sub([bound[at+1][3],bound[at+1][4],bound[at+1][5]],[bound[at][3],bound[at][4],bound[at][5]]),T0),out=[bound[at][3]-root[0],bound[at][4]-root[1],bound[at][5]-root[2]];ring(rows+1,cols,at,dot(c,out)<0);
 };
 // Frame: a = in the plane of the wing toward its front edge, b = the upper face, c = along the bone.
 cone(0,1.985,[.026,.014,0],[.214,.060,.078],[-.012,-.048,.086],.0380,.80,detail==='far'?3:9,detail==='far'?4:9,WING_KIND.horn,.62);   // the thumb
 if(d.spikes){
  cone(0,1.0,[-.028,.018,-.008],[-.085,.052,-.115],[0,0,-.02],.020,.75,5,7,WING_KIND.horn,.18);                                             // the elbow's spur
  for(let i=0;i<13;i++){const s=1.07+i*.066,r=table(ARM,s,1),big=1.25+.75*Math.sin(Math.PI*(i+.5)/13);cone(0,s,[r*.80,r*.22,-.012],[r*.98+.012*big,r*.30+.010,.030*big],[0,0,.006],.0125*big,.62,3,6,WING_KIND.spike,.07*i);}
  for(let i=0;i<7;i++){const s=.30+i*.088,r=table(ARM,s,2);cone(0,s,[.010,r*.86,-.016],[.010,r+.012,.030],[0,0,.006],.0125,.62,3,6,WING_KIND.spike,.09*i+.4);}
 }
 for(let f=0;f<4;f++){                                                        // the fingers, with their joints and bare tips
  const r0=[.0460,.0300,.0265,.0240][f],last=d.finger-1,ring_=(r,claw)=>{const v=r/last,knot=.0045*(Math.exp(-(((v-.36)/.035)**2))+Math.exp(-(((v-.68)/.035)**2))),R=r0*Math.pow(1-v*.985,f?.62:.80)+knot+.0008;for(let c=0;c<d.ring;c++){const th=c/d.ring*TAU;point(claw?WING_KIND.horn:WING_KIND.spike,claw?(r===last?1:.35):.10+.72*v,c/d.ring,.4+.11*f,-1,-1);solid(1+f,v,Math.cos(th)*R*.92,Math.sin(th)*R*1.12,0,Math.cos(th),Math.sin(th),0);}};
  let at=n;for(let r=0;r<last;r++)ring_(r,false);ring(last,d.ring,at);at=n;ring_(last-1,true);ring_(last,true);ring(2,d.ring,at);   // the claw has points of its own: what it is made of may not blend
 }
 /* The skin. Sheet 0..2 lie between neighbouring fingers, 3 between the last finger and the arm, 4 in the bend in
    front of the elbow. Each has an upper and a lower face and a closed rim. */
 for(let q=0;q<5;q++){
  const R=q===4?Math.max(3,d.along-4):d.along,C=q===3?Math.round(d.across*1.2):q===4?Math.max(3,d.across-4):d.across,top=n;
  for(let r=0;r<R;r++)for(let c=0;c<C;c++)point(WING_KIND.web,r/(R-1),c/(C-1),.13+q*.19);
  const low=n;for(let r=0;r<R;r++)for(let c=0;c<C;c++)point(WING_KIND.web,r/(R-1),c/(C-1),.13+q*.19);
  for(let r=0;r<R-1;r++)for(let c=0;c<C-1;c++){const a=top+r*C+c,b=low+r*C+c;idx.push(a,a+1,a+C,a+1,a+C+1,a+C,b,b+C,b+1,b+1,b+C,b+C+1);}
  const rim=n;for(let c=0;c<C;c++)point(WING_KIND.web,1,c/(C-1),.13+q*.19);for(let c=0;c<C;c++)point(WING_KIND.web,1,c/(C-1),.13+q*.19);
  for(let c=0;c<C-1;c++)idx.push(rim+c,rim+c+1,rim+C+c,rim+c+1,rim+C+c+1,rim+C+c);
  sheets.push({q,R,C,top,low,rim});
 }
 const count=n,B=Float32Array.from(bound.flat()),NB=bound.length,line=new Float64Array(5*SEG*12),grid=new Float64Array(24*24*3);
 const at=(l,s,o,c)=>{const f=l===0?clamp01((s+.10)/2.22)*(SEG-1):clamp01(s)*(FS-1),i=Math.min(l===0?SEG-2:FS-2,Math.floor(f)),u=f-i,k=(l*SEG+i)*12+c;for(let j=0;j<3;j++)o[j]=line[k+j]+(line[k+12+j]-line[k+j])*u;return o;};
 const info={wrist:[0,0,0],elbow:[0,0,0],tip:[0,0,0]};
 /* pose: open 0..1, ride 0..1 (somebody in the saddle), lift/fold: the beat, see `leatherWingPose`. */
 function solve(pose,P,N){
  const o=clamp01(pose.open||0),ride=clamp01(pose.ride||0),a=pose.angles||ZERO,shut=(j,g)=>mix(POSE.fold[g][j],POSE.ride[g][j],ride),A=POSE.open;
  // The shoulder opens first, then the elbow, and the fingers spread last; closing runs the other way round.
  const os=smooth(0,.72,o),oe=smooth(.10,.86,o),oh=j=>smooth(.20+.04*j,1,o)*(1-(pose.close||0)*(.30+.05*j)),spread=smooth(.18,1,o);
  const dir=[],L=[];for(let j=0;j<6;j++){const t=j===0?os:j===1?oe:oh(j-2);dir.push(swing(swing(POSE.fold.dir[j],POSE.ride.dir[j],ride),A.dir[j],t));L.push(mix(shut(j,'len'),A.len[j],t));}
  const face=unit(swing(swing(POSE.fold.face,POSE.ride.face,ride),A.face,oe));
  dir[0]=rollZ(dir[0],a[0]);dir[1]=rollZ(dir[1],a[1]);const face0=rollZ(face,mix(a[0],a[1],.5)),face1=rollZ(face,a[2]);for(let j=2;j<6;j++)dir[j]=rollZ(dir[j],mix(a[2],a[3],(j-2)/3*0+.5));
  if(pose.pitch)for(let j=0;j<6;j++)dir[j]=pitchX(dir[j],pose.pitch*(j<2?.5:1));
  // A rider's knee lies right behind the joint: the open arm starts a hand further forward and leans away from it.
  const lead=ride*os;if(lead>0)dir[0]=unit([dir[0][0],dir[0][1],dir[0][2]+.20*lead]);
  const S=[0,1,2].map(k=>mix(mix(POSE.fold.root[k],POSE.ride.root[k],ride),A.root[k]+(k===2?.075*ride:0),os)),E=[0,1,2].map(k=>S[k]+dir[0][k]*L[0]),W=[0,1,2].map(k=>E[k]+dir[1][k]*L[1]);
  for(let k=0;k<3;k++){info.wrist[k]=W[k];info.elbow[k]=E[k];info.tip[k]=W[k]+dir[2][k]*L[2];}
  // The arm's line, rounded at the elbow; over a saddle's edge it bows out a little.
  const spot=(s,k)=>s<=1?S[k]+dir[0][k]*L[0]*s:s<=2?E[k]+dir[1][k]*L[1]*(s-1):W[k]+dir[1][k]*L[1]*(s-2),H=.17,out=(1-os)*(1-ride)*.055;
  const frame=(k,T,F,p)=>{const b=unit(sub(F,T.map(v=>v*dot(F,T)))),f=cross(T,b);line.set(p,k);line.set(T,k+3);line.set(b,k+6);line.set(f,k+9);};
  for(let i=0;i<SEG;i++){const s=-.10+2.22*i/(SEG-1),p=[0,1,2].map(k=>(spot(s-H,k)+2*spot(s,k)+spot(s+H,k))*.25);p[0]+=out*Math.sin(Math.PI*clamp01(s/.95));const T=unit([0,1,2].map(k=>spot(s+.14,k)-spot(s-.14,k)));frame(i*12,T,s<1?face0:s<2?swing(face0,face1,s-1):face1,p);}
  const bo=mix(mix(POSE.fold.bow[0],POSE.ride.bow[0],ride),A.bow[0]*(1+(pose.load||0)),spread),bi=mix(POSE.fold.bow[1],A.bow[1],spread);
  for(let f=0;f<4;f++){const D=dir[f+2],l=L[f+2],b=unit(sub(face1,D.map(v=>v*dot(face1,D)))),g=cross(b,D);
   for(let i=0;i<FS;i++){const v=i/(FS-1),h=Math.sin(Math.PI*Math.pow(v,.85)),e=v*v,p=[0,1,2].map(k=>W[k]+D[k]*l*v+b[k]*(h*bo*l*.55-spread*e*bo*l*.9*(1+(pose.droop||0)))+g[k]*(h*bi*l*.6-spread*e*bi*l*.5));const w=(f+1)*SEG+i;line.set(p,w*12);}
   for(let i=0;i<FS;i++){const k=((f+1)*SEG+i)*12,u=((f+1)*SEG+Math.min(FS-1,i+1))*12,w=((f+1)*SEG+Math.max(0,i-1))*12,T=unit([line[u]-line[w],line[u+1]-line[w+1],line[u+2]-line[w+2]]);frame(k,T,face1,[line[k],line[k+1],line[k+2]]);}
  }
  // The solid parts.
  for(let i=0;i<NB;i++){
   const j=i*9,v=B[j]*3,l=B[j+1],s=B[j+2],f=l===0?clamp01((s+.10)/2.22)*(SEG-1):clamp01(s)*(FS-1),c=Math.min(l===0?SEG-2:FS-2,Math.floor(f)),u=f-c,a_=(l*SEG+c)*12,x=B[j+3],y=B[j+4],z=B[j+5],nx=B[j+6],ny=B[j+7],nz=B[j+8];let l2=0;
   for(let k=0;k<3;k++){const m=a_+k,w=m+12,q=line[m]+(line[w]-line[m])*u,T=line[m+3]+(line[w+3]-line[m+3])*u,U=line[m+6]+(line[w+6]-line[m+6])*u,F=line[m+9]+(line[w+9]-line[m+9])*u;P[v+k]=q+F*x+U*y+T*z;const o_=F*nx+U*ny+T*nz;N[v+k]=o_;l2+=o_*o_;}
   l2=1/Math.sqrt(l2||1);N[v]*=l2;N[v+1]*=l2;N[v+2]*=l2;}
  // The skin between them.
  const deep0=mix(mix(POSE.fold.deep[0],POSE.ride.deep[0],ride),A.deep[0],spread),deep1=mix(mix(POSE.fold.deep[1],POSE.ride.deep[1],ride),A.deep[1],spread),sag=mix(POSE.fold.sag,A.sag*(1+(pose.load||0)*.6),spread),scal=mix(POSE.fold.scallop,A.scallop,spread),reach=2-mix(1.0,1.90,smooth(.25,1,o)),a1=[0,0,0],a2=[0,0,0],fl=pose.flutter||0,ft=pose.time||0;
  for(const {q:Q,R,C,top,low,rim} of sheets){
   for(let r=0;r<R;r++)for(let c=0;c<C;c++){
    const u=c/(C-1),v0=r/(R-1),mid=Math.sin(Math.PI*u),edge=Q===3?mix(1,.955,u<.5?1:0):.955;let v;
    if(Q<3){v=v0*(edge-scal*Math.pow(mid,.75));at(1+Q,v,a1,0);at(2+Q,v,a2,0);}
    else if(Q===3){const cut=mix(.10,.30,spread);v=v0*(1-cut*Math.pow(mid,.8));at(4,v*.955,a1,0);at(0,mix(2.0,reach,v),a2,0);}
    else{v=v0;const s=mix(2.0,.12,v);at(0,s,a1,0);/* straight from shoulder to wrist */const h=mix(.16,.50,spread);for(let k=0;k<3;k++)a2[k]=mix(a1[k],mix(W[k],S[k],v),h*Math.sin(Math.PI*v));}
    const k=(r*C+c)*3;for(let j=0;j<3;j++)grid[k+j]=mix(a1[j],a2[j],u);
   }
   for(let r=0;r<R;r++)for(let c=0;c<C;c++){
    const u=c/(C-1),v=r/(R-1),i=r*C+c,rr=Math.max(1,r)*C,A0=(rr+Math.max(0,c-1))*3,A1=(rr+Math.min(C-1,c+1))*3,B0=((Math.max(1,r)-1)*C+c)*3,B1=(Math.min(R-1,Math.max(1,r)+1)*C+c)*3,ax=grid[A1]-grid[A0],ay=grid[A1+1]-grid[A0+1],az=grid[A1+2]-grid[A0+2],bx=grid[B1]-grid[B0],by=grid[B1+1]-grid[B0+1],bz=grid[B1+2]-grid[B0+2];
    let x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx;const ln=(Math.sqrt(x*x+y*y+z*z)||1)*(Q===4?-1:1);x/=ln;y/=ln;z/=ln;if(!Number.isFinite(x)||x*face1[0]+y*face1[1]+z*face1[2]<-.2&&spread>.5){x=face1[0];y=face1[1];z=face1[2];}
    // Shut: the skin hangs in between the fingers in folds. Open: the air fills it from below.
    const mid=Math.sin(Math.PI*u),fold=1-spread,near=Math.min(1,v*6),dp=mix(deep0,deep1,v),pl=fold>0?fold*Math.sin(u*Math.PI*(Q===3?4:3))*Math.sin(Math.PI*Math.min(1,v*1.25))*.008:0,fill=mid*Math.sin(Math.PI*Math.min(1,.12+v*.80))*(Q===3?1.5:Q===4?.35:1),wave=fl?fl*Math.sin(ft*17+u*5+Q*1.7-v*4)*v*v*mid*.022:0,sink=fold*(.5*dp*near-.010*(1-v)-.002),h=-sag*fill+pl+wave-sink,th=(Q===4?.5:1)*dp*(.35+.65*near)*.5*(fold>0?mix(1,.72+.28*Math.abs(Math.sin(u*Math.PI*3)),fold):1),g=i*3,a=(top+i)*3,b=(low+i)*3,X=grid[g]+x*h,Y=grid[g+1]+y*h,Z=grid[g+2]+z*h;
    const under=th*(1-2*Math.min(1,mid*3.4));                                 // both faces meet along a finger, or light would show through
    P[a]=X+x*th;P[a+1]=Y+y*th;P[a+2]=Z+z*th;P[b]=X+x*under;P[b+1]=Y+y*under;P[b+2]=Z+z*under;
   }
   // Normals from the finished sheet; the lower face looks the other way.
   for(let side=0;side<2;side++){const b=side?low:top,sg=(side?-1:1)*(Q===4?-1:1);for(let r=0;r<R;r++)for(let c=0;c<C;c++){const rr=Math.max(1,r),i=(b+rr*C+Math.max(0,c-1))*3,e=(b+rr*C+Math.min(C-1,c+1))*3,f=(b+(rr-1)*C+c)*3,h=(b+Math.min(R-1,rr+1)*C+c)*3,ex=P[e]-P[i],ey=P[e+1]-P[i+1],ez=P[e+2]-P[i+2],vx=P[h]-P[f],vy=P[h+1]-P[f+1],vz=P[h+2]-P[f+2],x=(ey*vz-ez*vy)*sg,y=(ez*vx-ex*vz)*sg,z=(ex*vy-ey*vx)*sg,l=1/(Math.sqrt(x*x+y*y+z*z)||1),m=(b+r*C+c)*3;N[m]=x*l;N[m+1]=y*l;N[m+2]=z*l;}}
   for(let c=0;c<C;c++){const a_=(top+(R-1)*C+c)*3,b=(low+(R-1)*C+c)*3,p=(top+(R-2)*C+c)*3,m=(rim+c)*3,w=(rim+C+c)*3,o_=unit([P[a_]-P[p],P[a_+1]-P[p+1],P[a_+2]-P[p+2]]);for(let j=0;j<3;j++){P[m+j]=P[a_+j];P[w+j]=P[b+j];N[m+j]=N[w+j]=o_[j];}}
  }
  return info;
 }
 return {count,index:Uint16Array.from(idx),kind:Float32Array.from(kind),along:Float32Array.from(along),side:Float32Array.from(side),seed:Float32Array.from(seed),chart:Float32Array.from(chart),solve};
}
const ZERO=[0,0,0,0];

/* One moment of flight as numbers for solve(): beat 0..1 is one stroke, down first. */
export function leatherWingPose(m,o={}){
 const open=clamp01(m.open||0),amp=(m.amp??.5)*open,ph=(m.beat||0)*TAU,glide=clamp01(m.glide??0),k=amp*(1-glide),hold=glide*.10,st=Math.cos(ph);
 // Down with everything spread; up with the hand drawn in and trailing.
 const up=clamp01(-Math.sin(ph-.35))*k,A=[k*.62*st+hold*.6-.04*open,k*.80*Math.cos(ph-.38)+hold*.35,k*1.02*Math.cos(ph-.80)-hold*.4,k*1.18*Math.cos(ph-1.05)-hold*.9];
 o.open=open;o.ride=m.ride||0;o.close=up*.95;o.load=k*clamp01(Math.sin(ph-.15))*1.1+glide*.25;o.droop=-k*1.6*Math.sin(ph-.35);o.pitch=-k*.12*Math.sin(ph-.2)+(m.flare||0)*-.38*open;o.flutter=open*(.35+.65*(1-k));o.time=m.time||0;o.angles=A;
 return o;
}

/* ---- in the game ------------------------------------------------------------------------------- */
/* A pair of wings as two meshes over one geometry. `chart` is the arm's place on the scale picture (see
   tools/dragon-look/build.py). The wings are worked out again only when they moved, and more simply far away. */
export function buildLeatherWings(THREE,{material,chart,name='DragonWings'}={}){
 const group=new THREE.Group();group.name=name;const levels={},pair=[];let level='near',current=null,disposed=false;
 const make=detail=>{
  const shape=leatherWingShape(detail),g=new THREE.BufferGeometry(),n=shape.count,uv=new Float32Array(n*2),part=new Uint8Array(n*4),p=new THREE.BufferAttribute(new Float32Array(n*3),3),nn=new THREE.BufferAttribute(new Float32Array(n*3),3);p.setUsage(THREE.DynamicDrawUsage);nn.setUsage(THREE.DynamicDrawUsage);
  for(let i=0;i<n;i++){const a=shape.chart[i*2],b=shape.chart[i*2+1],k=shape.kind[i],hide=k===WING_KIND.hide;
   if(hide&&a>=0&&chart){uv[i*2]=chart[0]+chart[1]*a+chart[2]*b;uv[i*2+1]=chart[3]+chart[4]*a+chart[5]*b;}
   part[i*4]=k;part[i*4+1]=Math.round(255*(hide?clamp01(.62-.55*shape.along[i]):clamp01(shape.along[i])));part[i*4+2]=hide?0:Math.round(255*clamp01(shape.side[i]));part[i*4+3]=hide?255:Math.round(255*(shape.seed[i]%1));}
  g.setAttribute('position',p);g.setAttribute('normal',nn);g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.setAttribute('dhPart',new THREE.BufferAttribute(part,4));g.setIndex(new THREE.BufferAttribute(shape.index,1));
  g.boundingSphere=new THREE.Sphere(new THREE.Vector3(1.1,1.5,-.2),3.4);g.boundingBox=new THREE.Box3(new THREE.Vector3(-1,-1,-2.6),new THREE.Vector3(3.6,4.4,2));return {shape,g,p,n:nn};
 };
 for(const sgn of [1,-1]){const m=new THREE.Mesh(new THREE.BufferGeometry(),material);m.name=name+(sgn>0?'Left':'Right');m.scale.x=sgn;m.castShadow=m.receiveShadow=true;m.userData.sgn=sgn;m.userData.dragonWing=true;group.add(m);pair.push(m);}
 const pose={},last={};let stale=true;
 function use(detail){if(detail===level&&current)return;level=detail;current=levels[detail]||(levels[detail]=make(detail));for(const m of pair)m.geometry=current.g;stale=true;}
 use('near');
 return {group,pair,pose,use,get level(){return level;},get info(){return pose.info;},
  /* m: open, beat, amp, glide, flare, ride, time */
  update(m){if(disposed)return false;let moved=stale;for(const k of ['open','beat','amp','glide','flare','ride'])if(Math.abs((m[k]||0)-(last[k]??-9))>(k==='beat'&&!(m.open>.02)?2:.0015)){moved=true;break;}
   if(!moved&&!(m.open>.05))return false;for(const k of ['open','beat','amp','glide','flare','ride'])last[k]=m[k]||0;leatherWingPose(m,pose);pose.info=current.shape.solve(pose,current.p.array,current.n.array);current.p.needsUpdate=current.n.needsUpdate=true;stale=false;return true;},
  get triangles(){return current.shape.index.length/3*2;},
  dispose(){if(disposed)return;disposed=true;group.removeFromParent();for(const l of Object.values(levels))l.g.dispose();}};
}
