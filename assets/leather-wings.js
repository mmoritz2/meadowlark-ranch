/* Leather wings for the horse-shaped dragons.
 *
 * Built like a bat's: a strong scaled arm (shoulder, elbow, wrist) that grows out of the shoulder muscle beside the
 * withers, a thumb claw where it bends, four long fingers and thick skin between them. Shut without a saddle it folds
 * into a Z: the upper arm back along the ribs, the forearm forward and down to the wrist at the shoulder, and from the
 * wrist the fingers close like an umbrella and lie back over ribs, flank and quarters. With a saddle there is no room
 * for the elbow behind the withers: the arm then comes down the shoulder in front of the pad, and the closed fingers
 * pass between the ribs and the rider's calf, so that her whole lower leg stays in front of them.
 *
 * All places are metres on the standing dragon (+x out from its left side, +y up, +z forward, 0 on the ground under
 * the saddle), so another horse body needs only other numbers in WING_POSES and WING_BODY; tools/dragon-look/wing_fit.py
 * measures them on its skin. A wing is one mesh; both wings share one geometry and the right one is mirrored. The shape
 * is worked out here on the processor, so the sun's shadow, the light through the skin and the picture always agree. */
const TAU=Math.PI*2,clamp01=v=>v<0?0:v>1?1:v,mix=(a,b,t)=>a+(b-a)*t,smooth=(a,b,x)=>{const t=clamp01((x-a)/(b-a));return t*t*(3-2*t);};
export const WING_KIND={hide:0,horn:1,plate:2,web:3,spike:4,shield:5,bone:8};

/* at: shoulder, elbow, wrist; face: which way the upper side of the wing looks.
   Shut: way = the line every finger follows from the wrist to its tip (first = front edge of the open wing, the lowest of
   the shut one); roll: how deep the skin's folds stand out; flat: where along the bundle a leg presses them flat, how wide
   and how much. Open: tips: where the fingers end; bow: how far each finger bends out of its straight line, along the face
   and, in the plane of the wing, toward the finger behind it; deep: how thick the skin is; sag, scallop: its belly and hem. */
export const WING_POSES={
 fold:{at:[[.190,1.560,.430],[.366,1.455,-.050],[.344,1.200,.560]],way:[[[.331,1.101,.349],[.305,1.036,.107],[.313,1.007,-.104],[.283,.98,-.345],[.348,.958,-.556],[.35,.937,-.767],[.273,.912,-1.009],[.21,.895,-1.22]],[[.332,1.147,.371],[.319,1.107,.156],[.351,1.086,-.033],[.315,1.066,-.248],[.325,1.046,-.437],[.375,1.026,-.626],[.341,1.0,-.841],[.26,.98,-1.03]],[[.334,1.186,.396],[.321,1.171,.209],[.365,1.161,.045],[.379,1.151,-.142],[.334,1.137,-.305],[.359,1.115,-.469],[.399,1.082,-.656],[.377,1.058,-.82]],[[.334,1.213,.422],[.318,1.224,.265],[.351,1.228,.127],[.392,1.23,-.03],[.393,1.228,-.167],[.355,1.217,-.305],[.373,1.193,-.462],[.404,1.171,-.6]]],face:[1,-.06,.02],roll:.044},
 ride:{at:[[.196,1.565,.470],[.330,1.390,.520],[.346,1.190,.600]],way:[[[.335,1.087,.384],[.297,1.021,.137],[.31,.998,-.079],[.279,.977,-.325],[.34,.957,-.541],[.351,.937,-.757],[.274,.912,-1.004],[.211,.895,-1.22]],[[.334,1.128,.407],[.312,1.082,.186],[.344,1.065,-.008],[.315,1.053,-.229],[.319,1.041,-.422],[.373,1.024,-.616],[.342,.999,-.837],[.26,.98,-1.03]],[[.335,1.166,.432],[.316,1.14,.239],[.349,1.128,.071],[.37,1.127,-.122],[.33,1.122,-.291],[.35,1.107,-.459],[.398,1.079,-.652],[.377,1.057,-.82]],[[.336,1.197,.458],[.321,1.192,.295],[.332,1.185,.153],[.383,1.189,-.01],[.389,1.197,-.153],[.354,1.196,-.295],[.368,1.181,-.458],[.403,1.164,-.6]]],face:[1,-.06,.03],roll:.044,flat:[.250,.125,.96]},
 open:{at:[[.165,1.490,.390],[.810,1.880,.345],[1.620,1.985,.610]],tips:[[3.060,1.640,-.060],[2.800,1.560,-.920],[2.120,1.580,-1.230],[1.330,1.640,-1.060]],face:[-.10,1,-.06],bow:[.150,.060],deep:[.0060,.0036],sag:-.085,scallop:.17},
};
/* Where the wing grows out of the body. root: a ring on the skin round the shoulder of the spread and of the shut wing,
   starting in front, a quarter on is the top; skin: the line on the ribs where the wing's skin is fastened, from behind the
   arm downward, free and with a rider's knee in the way. */
export const WING_BODY={
 root:{open:[[.184,1.505,.595],[.159,1.553,.589],[.144,1.597,.573],[.138,1.636,.547],[.123,1.665,.512],[.102,1.684,.473],[.087,1.69,.43],[.086,1.684,.391],[.1,1.665,.355],[.135,1.636,.324],[.164,1.597,.3],[.201,1.553,.285],[.231,1.505,.28],[.252,1.444,.285],[.261,1.387,.3],[.267,1.339,.324],[.272,1.301,.355],[.277,1.278,.391],[.274,1.27,.43],[.269,1.278,.473],[.261,1.301,.512],[.251,1.339,.547],[.233,1.387,.573],[.212,1.444,.589]],
  shut:[[.157,1.545,.605],[.144,1.584,.6],[.14,1.62,.585],[.136,1.651,.561],[.125,1.675,.53],[.105,1.69,.494],[.09,1.695,.455],[.084,1.69,.419],[.092,1.675,.385],[.111,1.651,.356],[.148,1.62,.334],[.178,1.584,.32],[.209,1.545,.315],[.231,1.511,.32],[.247,1.48,.334],[.259,1.453,.356],[.264,1.432,.385],[.269,1.419,.419],[.27,1.415,.455],[.258,1.419,.494],[.243,1.432,.53],[.223,1.453,.561],[.201,1.48,.585],[.178,1.511,.6]]},
 skin:{free:[[.255,1.500,.270],[.262,1.420,.215],[.272,1.340,.150],[.290,1.270,.070]],ride:[[.258,1.480,.330],[.264,1.430,.345],[.268,1.380,.366],[.270,1.330,.390]]},
};
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],len=a=>Math.hypot(a[0],a[1],a[2]),unit=a=>{const l=len(a)||1;return [a[0]/l,a[1]/l,a[2]/l];},dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function bones(p){const [s,e,w]=p.at,tips=p.tips||p.way.map(q=>q[q.length-1]),v=[sub(e,s),sub(w,e),...tips.map(t=>sub(t,w))],dir=v.map(unit),face=unit(p.face);return {...p,root:s,dir,len:v.map(len),face,lay:p.way&&p.way.map((q,f)=>lay([w,...q],dir[f+2],face))};}
/* A shut finger's way as steps beside its straight line: outward, up, along. */
function lay(Q,D,face){
 const n=Q.length,P=[];for(let i=0;i<n-1;i++)for(let k=0;k<10;k++){const t=k/10,a=Q[Math.max(0,i-1)],b=Q[i],c=Q[i+1],d=Q[Math.min(n-1,i+2)];P.push([0,1,2].map(j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t*t*t)));}P.push(Q[n-1]);
 const s=[0];for(let i=1;i<P.length;i++)s.push(s[i-1]+len(sub(P[i],P[i-1])));const whole=s[s.length-1],l=len(sub(Q[n-1],Q[0])),b=unit(sub(face,D.map(v=>v*dot(face,D)))),g=cross(b,D),out=[];
 for(let i=0,k=0;i<FS;i++){const v=i/(FS-1),w=v*whole;while(k<P.length-2&&s[k+1]<w)k++;const u=clamp01((w-s[k])/(s[k+1]-s[k]||1)),p=sub([0,1,2].map(j=>mix(P[k][j],P[k+1][j],u)),Q[0]);out.push([dot(p,b),dot(p,g),dot(p,D)-v*l]);}
 return out;
}
const SEG=33,FS=17;                                                          // samples of the arm's and the fingers' lines
const POSE=Object.fromEntries(Object.entries(WING_POSES).map(([k,p])=>[k,bones(p)]));
function swing(a,b,t){let d=Math.max(-1,Math.min(1,dot(a,b)));if(d>.9995)return unit([mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)]);const h=Math.acos(d),k=1/Math.sin(h),u=Math.sin((1-t)*h)*k,v=Math.sin(t*h)*k;return [a[0]*u+b[0]*v,a[1]*u+b[1]*v,a[2]*u+b[2]*v];}
const rollZ=(v,a)=>{const c=Math.cos(a),s=Math.sin(a);return [v[0]*c-v[1]*s,v[0]*s+v[1]*c,v[2]];};
const yawY=(v,a)=>{const c=Math.cos(a),s=Math.sin(a);return [v[0]*c-v[2]*s,v[1],v[2]*c+v[0]*s];};
const pitchX=(v,a)=>{const c=Math.cos(a),s=Math.sin(a);return [v[0],v[1]*c-v[2]*s,v[1]*s+v[2]*c];};

/* How thick the arm is: at s (0 shoulder, 1 elbow, 2 wrist), in the plane of the wing and across it. */
const ARM=[[0,.136,.104],[.16,.140,.104],[.34,.122,.092],[.58,.096,.072],[.86,.074,.058],[1.0,.078,.062],[1.13,.100,.070],[1.38,.102,.068],[1.70,.080,.055],[1.90,.066,.048],[2.00,.070,.054],[2.07,.058,.046],[2.12,.034,.028]];
const ROOT=.34,ARMV=[.20,.80];                                               // where along the upper arm the shoulder has become an arm; its share of the scale picture
const OPEN_ARM=1.30;                                                         // metres from there to the knuckle on the spread wing
const short=s=>s>1.9?1.9+(s-1.9)*.62:s;                                      // the palm is a knuckle, not a sausage
const table=(T,x,c)=>{if(x<=T[0][0])return T[0][c];for(let i=1;i<T.length;i++)if(x<=T[i][0]){const a=T[i-1],b=T[i],u=(x-a[0])/(b[0]-a[0]);return mix(a[c],b[c],u*u*(3-2*u)*.5+u*.5);}return T[T.length-1][c];};
const DETAIL={near:{root:8,arm:26,around:18,finger:12,ring:7,across:13,along:13,spikes:true},middle:{root:5,arm:15,around:9,finger:7,ring:5,across:7,along:7,spikes:true},far:{root:3,arm:8,around:6,finger:4,ring:3,across:3,along:4,spikes:false}};

/* The mesh of one (left) wing without a picture library: index, what every point is made of, and solve(pose). */
export function leatherWingShape(detail='near'){
 const d=DETAIL[detail]||DETAIL.near,idx=[],kind=[],along=[],side=[],seed=[],chart=[],bound=[],sheets=[];let n=0;
 const point=(k,t,s,z,u=-1,v=-1)=>{kind.push(k);along.push(t);side.push(s);seed.push(z);chart.push(u,v);return n++;};
 // A solid part: every point keeps its place in the frame of one spot on a line (0 the arm, 1..4 the fingers).
 let tuck=0;const solid=(line,s,a,b,c,na,nb,nc)=>bound.push([n-1,line,s,a,b,c,na,nb,nc,tuck]);
 const ring=(rows,cols,at,flip=false)=>{for(let r=0;r<rows-1;r++)for(let c=0;c<cols;c++){const e=(c+1)%cols,a=at+r*cols+c,b=at+r*cols+e,f=a+cols,g=b+cols;flip?idx.push(a,b,f,b,g,f):idx.push(a,f,b,b,f,g);}};
 {// the shoulder grows out of the skin of the body (see `solve`) and becomes the arm, with a muscle above and a second one below that slide past each other
  const at=n;for(let r=0;r<d.root;r++)for(let c=0;c<d.around;c++)point(WING_KIND.hide,0,c/d.around,.31,Math.abs(c/d.around*2-1),ARMV[0]*r/d.root);
  for(let r=0;r<d.arm;r++){const q=r/(d.arm-1),s=ROOT+(2.12-ROOT)*q,ra=table(ARM,s,1),rb=table(ARM,s,2);
   for(let c=0;c<d.around;c++){const th=c/d.around*TAU,ca=Math.cos(th),sa=Math.sin(th),m=1+.07*Math.cos(2*th+.7)*smooth(0,.3,s)*(1-smooth(1.6,2,s));point(WING_KIND.hide,s/2.12,c/d.around,.31,Math.abs(c/d.around*2-1),ARMV[0]+ARMV[1]*q);solid(0,short(s),ca*ra*m,sa*rb*m,0,ca/ra,sa/rb,0);}}
  ring(d.root+d.arm,d.around,at);const cap=point(WING_KIND.hide,1,0,.31,.5,1);solid(0,short(2.12),0,0,.010,0,0,1);const last=at+(d.root+d.arm-1)*d.around;for(let c=0;c<d.around;c++)idx.push(last+c,cap,last+(c+1)%d.around);
 }
 const armIndex=idx.length;
 {// the knuckle: where arm, thumb and fingers meet, round from every side
  const at=n,K=detail==='far'?3:7,M=detail==='far'?5:10;for(let r=0;r<K;r++)for(let c=0;c<M;c++){const p=(r/(K-1)-.5)*Math.PI*.98,h=c/M*TAU,x=Math.cos(p)*Math.cos(h),y=Math.cos(p)*Math.sin(h),z=Math.sin(p);point(WING_KIND.hide,.97,c/M,.31,Math.abs(c/M*2-1),.90+.07*r/(K-1));solid(0,short(2.0),x*.062,y*.052,z*.060,x,y,z);}
  ring(K,M,at);
 }
 const cone=(line,s,root,to,bend,r0,flat,rows,cols,k,z)=>{                     // a claw or a raised keel, in the frame there
  const at=n,T0=unit(sub(to,root)),L=len(sub(to,root)),A=unit(cross(T0,Math.abs(T0[1])<.9?[0,1,0]:[1,0,0])),B=cross(T0,A);
  for(let i=0;i<=rows;i++){const t=i/rows,c=[0,1,2].map(q=>root[q]+T0[q]*L*t+bend[q]*Math.sin(t*Math.PI*.5)*t),rr=i===rows?0:r0*Math.pow(1-Math.pow(t,1.35),.85)*(line===5?Math.sqrt(clamp01(.04+t*7)):1);   // the thumb's root is round, it can be seen when the wing is shut

   for(let j=0;j<cols;j++){const th=j/cols*TAU,o=[0,1,2].map(q=>A[q]*Math.cos(th)*rr*flat+B[q]*Math.sin(th)*rr),q=unit([0,1,2].map(q=>A[q]*Math.cos(th)/flat+B[q]*Math.sin(th)+T0[q]*r0/L));point(k,t,j/cols,z);solid(line,s,c[0]+o[0],c[1]+o[1],c[2]+o[2],...q);}}
  const e=at-d.root*d.around,c=cross(sub(bound[e+1].slice(3,6),bound[e].slice(3,6)),T0),out=sub(bound[e].slice(3,6),root);   // (the shoulder's points are not bound)
  ring(rows+1,cols,at,dot(c,out)<0);
 };
 // Frame: a = in the plane of the wing toward its front edge, b = the upper face, c = along the bone.
 cone(5,0,[0,0,-.030],[.004,-.004,.176],[0,-.050,-.006],.0310,.80,detail==='far'?3:9,detail==='far'?4:9,WING_KIND.horn,.62);   // the thumb
 if(d.spikes){
  cone(0,1.0,[-.028,.018,-.008],[-.060,.044,-.080],[0,0,-.014],.018,.75,5,7,WING_KIND.horn,.18);                                             // the elbow's spur
  for(let i=0;i<13;i++){tuck=i%4===0?.30:1;const s=1.07+i*.066,r=table(ARM,s,1),big=1.25+.75*Math.sin(Math.PI*(i+.5)/13);cone(0,s,[r*.80,r*.22,-.012],[r*.98+.012*big,r*.30+.010,.030*big],[0,0,.006],.0125*big,.62,3,6,WING_KIND.spike,.07*i);}
  for(let i=0;i<7;i++){tuck=i%2?1:.45;const s=.36+i*.080,r=table(ARM,s,2);cone(0,s,[.010,r*.86,-.016],[.010,r+.012,.030],[0,0,.006],.0125,.62,3,6,WING_KIND.spike,.09*i+.4);}
  tuck=0;
 }
 for(let f=0;f<4;f++){                                                        // the fingers, with their joints and bare tips
  const r0=[.0400,.0290,.0260,.0240][f],last=d.finger-1,ring_=(r,claw)=>{const v=r/last,knot=.0045*(Math.exp(-(((v-.36)/.035)**2))+Math.exp(-(((v-.68)/.035)**2))),R=r0*Math.pow(1-v*.985,f?.62:.80)+knot+.0008;for(let c=0;c<d.ring;c++){const th=c/d.ring*TAU;point(claw?WING_KIND.horn:WING_KIND.bone,claw?(r===last?1:.35):.10+.72*v,c/d.ring,.4+.11*f,-1,-1);solid(1+f,v,Math.cos(th)*R*.92,Math.sin(th)*R*1.12,0,Math.cos(th),Math.sin(th),0);}};
  let at=n;for(let r=0;r<last;r++)ring_(r,false);ring(last,d.ring,at);at=n;ring_(last-1,true);ring_(last,true);ring(2,d.ring,at);   // the claw has points of its own: what it is made of may not blend
 }
 /* The skin. Sheet 0..2 lie between neighbouring fingers, 3 between the last finger, the arm and the ribs, 4 in the
    bend in front of the elbow. Each has an upper and a lower face and a closed rim. */
 for(let q=0;q<5;q++){
  const R=q===4?Math.max(3,d.along-4):q===3?d.along+4:d.along,C=q===3?Math.round(d.across*1.2):q===4?Math.max(3,d.across-4):d.across,top=n;
  const skin=(r,c)=>point(WING_KIND.web,r/(R-1),c/(C-1),.13+q*.19);
  for(let r=0;r<R;r++)for(let c=0;c<C;c++)skin(r,c);
  const low=n;for(let r=0;r<R;r++)for(let c=0;c<C;c++)skin(r,c);
  for(let r=0;r<R-1;r++)for(let c=0;c<C-1;c++){const a=top+r*C+c,b=low+r*C+c;idx.push(a,a+1,a+C,a+1,a+C+1,a+C,b,b+C,b+1,b+1,b+C,b+C+1);}
  const rim=n;for(let k=0;k<2;k++)for(let c=0;c<C;c++)skin(R-1,c);
  for(let c=0;c<C-1;c++)idx.push(rim+c,rim+c+1,rim+C+c,rim+c+1,rim+C+c+1,rim+C+c);
  sheets.push({q,R,C,top,low,rim});
 }
 const count=n,B=Float32Array.from(bound.flat()),NB=bound.length,line=new Float64Array(6*SEG*12),grid=new Float64Array(24*24*3),AR=d.around,ROWS=d.root;
 const at=(l,s,o,c)=>{const f=l===0?clamp01((s+.10)/2.22)*(SEG-1):clamp01(s)*(FS-1),i=Math.min(l===0?SEG-2:FS-2,Math.floor(f)),u=f-i,k=(l*SEG+i)*12+c;for(let j=0;j<3;j++)o[j]=line[k+j]+(line[k+12+j]-line[k+j])*u;return o;};
 const info={wrist:[0,0,0],elbow:[0,0,0],tip:[0,0,0]},reach=new Float64Array(SEG);let slip=0;
 // The shoulder's ring on the skin for every column of the arm's mesh, spread and shut.
 const rim=['open','shut'].map(k=>{const R=WING_BODY.root[k],m=R.length;return Array.from({length:AR},(_,c)=>{const f=c/AR*m,i=Math.floor(f),u=f-i,a=R[i%m],b=R[(i+1)%m];return [0,1,2].map(j=>mix(a[j],b[j],u));});}),hub=rim.map(R=>[0,1,2].map(j=>R.reduce((n,p)=>n+p[j],0)/AR+(j===0?.050:0)));
 /* From that ring the skin runs on over the shoulder's muscle into the arm: every column leaves the body along the body's
    own surface and arrives along the arm, so there is no edge where the wing begins. */
 function shoulder(P,N,t){
  const first=ROWS*AR,H0=[0,1,2].map(j=>mix(hub[1][j],hub[0][j],t));
  for(let c=0;c<AR;c++){
   const R=[0,1,2].map(j=>mix(rim[1][c][j],rim[0][c][j],t)),a=(first+c)*3,b=(first+AR+c)*3,A=[P[a],P[a+1],P[a+2]],T=unit([P[b]-A[0],P[b+1]-A[1],P[b+2]-A[2]]),l=len(sub(A,R)),D=unit(sub(H0,R)),m0=l*1.15,m1=l*.95;
   for(let r=0;r<ROWS;r++){const u=r/ROWS,u2=u*u,u3=u2*u,h0=2*u3-3*u2+1,h1=u3-2*u2+u,h2=3*u2-2*u3,h3=u3-u2,k=(r*AR+c)*3;for(let j=0;j<3;j++)P[k+j]=R[j]*h0+D[j]*m0*h1+A[j]*h2+T[j]*m1*h3;}
  }
  for(let r=0;r<=ROWS;r++)for(let c=0;c<AR;c++){
   const k=(r*AR+c)*3,e=(r*AR+(c+1)%AR)*3,w=(r*AR+(c+AR-1)%AR)*3,f=((r+1)*AR+c)*3,g=(Math.max(0,r-1)*AR+c)*3,ax=P[e]-P[w],ay=P[e+1]-P[w+1],az=P[e+2]-P[w+2],bx=P[f]-P[g],by=P[f+1]-P[g+1],bz=P[f+2]-P[g+2];
   let x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx;const n=-1/(Math.sqrt(x*x+y*y+z*z)||1);x*=n;y*=n;z*=n;if(r===ROWS){x=mix(x,N[k],.5);y=mix(y,N[k+1],.5);z=mix(z,N[k+2],.5);}N[k]=x;N[k+1]=y;N[k+2]=z;}
 }
 /* pose: open 0..1, ride 0..1 (somebody in the saddle), lift/fold: the beat, see `leatherWingPose`. */
 function solve(pose,P,N){
  const o=clamp01(pose.open||0),ride=clamp01(pose.ride||0),a=pose.angles||ZERO,shut=(j,g)=>mix(POSE.fold[g][j],POSE.ride[g][j],ride),A=POSE.open;
  // The shoulder opens first, then the elbow, and the fingers spread last; closing runs the other way round.
  const os=smooth(0,.72,o),oe=smooth(.10,.86,o),oh=j=>smooth(.20+.04*j,1,o)*(1-(pose.close||0)*(.30+.05*j)),spread=smooth(.18,1,o);
  const dir=[],L=[];for(let j=0;j<6;j++){const t=j===0?os:j===1?oe:oh(j-2);dir.push(swing(swing(POSE.fold.dir[j],POSE.ride.dir[j],ride),A.dir[j],t));L.push(mix(shut(j,'len'),A.len[j],t));}
  const face=unit(swing(swing(POSE.fold.face,POSE.ride.face,ride),A.face,oe));
  dir[0]=rollZ(dir[0],a[0]);dir[1]=rollZ(dir[1],a[1]);const face0=rollZ(face,mix(a[0],a[1],.5)),face1=rollZ(face,a[2]);for(let j=2;j<6;j++)dir[j]=rollZ(dir[j],mix(a[2],a[3],(j-2)/3*0+.5));
  if(pose.reach)for(let j=0;j<6;j++)dir[j]=yawY(dir[j],pose.reach*(j===0?.45:j===1?.8:1));
  if(pose.pitch)for(let j=0;j<6;j++)dir[j]=pitchX(dir[j],pose.pitch*(j<2?.5:1));
  // A rider's knee lies right behind the joint: the open arm starts a hand further forward and leans away from it.
  const lead=ride*os;if(lead>0)dir[0]=unit([dir[0][0],dir[0][1],dir[0][2]+.20*lead]);
  const S=[0,1,2].map(k=>mix(mix(POSE.fold.root[k],POSE.ride.root[k],ride),A.root[k]+(k===2?.075*ride:0),os)),E=[0,1,2].map(k=>S[k]+dir[0][k]*L[0]),W=[0,1,2].map(k=>E[k]+dir[1][k]*L[1]);
  for(let k=0;k<3;k++){info.wrist[k]=W[k];info.elbow[k]=E[k];info.tip[k]=W[k]+dir[2][k]*L[2];}
  // The arm's line, rounded at the elbow; over a saddle's edge it bows out a little.
  const spot=(s,k)=>s<=1?S[k]+dir[0][k]*L[0]*s:s<=2?E[k]+dir[1][k]*L[1]*(s-1):W[k]+dir[1][k]*L[1]*(s-2),H=.17,thin=mix(.74,1,os);
  const frame=(k,T,F,p)=>{const b=unit(sub(F,T.map(v=>v*dot(F,T)))),f=cross(T,b);line.set(p,k);line.set(T,k+3);line.set(b,k+6);line.set(f,k+9);};
  for(let i=0;i<SEG;i++){const s=-.10+2.22*i/(SEG-1),p=[0,1,2].map(k=>(spot(s-H,k)+2*spot(s,k)+spot(s+H,k))*.25);const T=unit([0,1,2].map(k=>spot(s+.14,k)-spot(s-.14,k)));frame(i*12,T,s<1?face0:s<2?swing(face0,face1,s-1):face1,p);}
  // How far along the arm every place lies, so that its scales keep their size however far the arm is folded up (see `chartV`).
  reach[0]=0;for(let i=1;i<SEG;i++){const k=i*12,q=k-12;reach[i]=reach[i-1]+Math.hypot(line[k]-line[q],line[k+1]-line[q+1],line[k+2]-line[q+2]);}slip=1-smooth(.35,1,o);
  // The fingers: open, each a bow of its own; shut, each along its own way over ribs and quarters.
  const bo=A.bow[0]*(1+(pose.load||0)),bi=A.bow[1],fold=1-spread,la=POSE.fold.lay,lb=POSE.ride.lay,ups=[];
  for(let f=0;f<4;f++){const D=dir[f+2],l=L[f+2],b=unit(sub(face1,D.map(v=>v*dot(face1,D)))),g=cross(b,D);ups.push(b,g);
   for(let i=0;i<FS;i++){const v=i/(FS-1),h=Math.sin(Math.PI*Math.pow(v,.85)),e=v*v,q=la[f][i],w=lb[f][i],x=fold*mix(q[0],w[0],ride)+spread*(h*bo*l*.55-e*bo*l*.72*(1+(pose.droop||0))),y=fold*mix(q[1],w[1],ride)+spread*(h*bi*l*.6-e*bi*l*.5),t=l*v+fold*mix(q[2],w[2],ride),p=[0,1,2].map(k=>W[k]+D[k]*t+b[k]*x+g[k]*y);line.set(p,((f+1)*SEG+i)*12);}
   for(let i=0;i<FS;i++){const k=((f+1)*SEG+i)*12,u=((f+1)*SEG+Math.min(FS-1,i+1))*12,w=((f+1)*SEG+Math.max(0,i-1))*12,T=unit([line[u]-line[w],line[u+1]-line[w+1],line[u+2]-line[w+2]]);frame(k,T,face1,[line[k],line[k+1],line[k+2]]);}
  }
  {// the thumb: hooked down in front of the shut wing's bend; at the open one it reaches forward, bent in under the wing
   const k=(SEG-3)*12,T=[line[k+3],line[k+4],line[k+5]],F=[line[k+9],line[k+10],line[k+11]],b=ups[0],shutT=unit([0,1,2].map(j=>T[j]*.62-b[j]*.20-(j===1?.55:0))),openT=unit([0,1,2].map(j=>F[j]*.74+T[j]*.40-face1[j]*.22)),D=swing(shutT,openT,oe),p=[0,1,2].map(j=>W[j]+T[j]*.012*fold+b[j]*.006*fold+F[j]*.026*spread);
   for(let i=0;i<FS;i++)frame((5*SEG+i)*12,D,face1,p);}
  const press=v=>{const w=(v-POSE.ride.flat[0])/POSE.ride.flat[1];return 1-ride*fold*POSE.ride.flat[2]*Math.exp(-w*w*w*w);};
  // The solid parts. On the short arm of the shut wing most of the spines draw in, or they would stand like a comb.
  const tight0=.70*(1-clamp01((L[0]-.30)/.40)),tight1=.42*(1-clamp01((L[1]-.30)/.45));
  for(let i=0;i<NB;i++){
   const j=i*10,v=B[j]*3,l=B[j+1],s=B[j+2],f=l===0?clamp01((s+.10)/2.22)*(SEG-1):clamp01(s)*(FS-1),c=Math.min(l===0?SEG-2:FS-2,Math.floor(f)),u=f-c,a_=(l*SEG+c)*12,x=B[j+3],y=B[j+4],z=B[j+5],nx=B[j+6],ny=B[j+7],nz=B[j+8],sunk=1-B[j+9]*(s<1?tight0:tight1),slim=l===0?thin+(1-thin)*clamp01((s-1.35)/.45):1,low=l===0||l===5?slim:1-fold*(.30+.30*(1-press(s)));let l2=0;
   for(let k=0;k<3;k++){const m=a_+k,w=m+12,q=line[m]+(line[w]-line[m])*u,T=line[m+3]+(line[w+3]-line[m+3])*u,U=line[m+6]+(line[w+6]-line[m+6])*u,F=line[m+9]+(line[w+9]-line[m+9])*u;P[v+k]=q+(F*x*slim+U*y*low)*sunk+T*z*sunk;const o_=F*nx+U*ny+T*nz;N[v+k]=o_;l2+=o_*o_;}
   l2=1/Math.sqrt(l2||1);N[v]*=l2;N[v+1]*=l2;N[v+2]*=l2;}
  shoulder(P,N,os);
  // The skin between them.
  const deep0=mix(.017,A.deep[0],spread),deep1=mix(.013,A.deep[1],spread),sag=A.sag*(1+(pose.load||0)*.6)*spread,scal=mix(.15,A.scallop,spread),roll=mix(POSE.fold.roll,POSE.ride.roll,ride)*fold,a1=[0,0,0],a2=[0,0,0],a3=[0,0,0],fb=[0,0,0],fg=[0,0,0],fl=pose.flutter||0,ft=pose.time||0,late=smooth(.35,1,o),rib=WING_BODY.skin.free.map((p,i)=>[0,1,2].map(j=>mix(p[j],WING_BODY.skin.ride[i][j],ride))),bay=mix(.27,.36,ride),bend=mix(.80,.36,ride);
  for(const {q:Q,R,C,top,low,rim} of sheets){
   for(let r=0;r<R;r++)for(let c=0;c<C;c++){
    const u=c/(C-1),v0=r/(R-1),mid=Math.sin(Math.PI*u),edge=Q===3?mix(1,.955,u<.5?1:0):.955;let v;
    if(Q<3){v=v0*(edge-scal*Math.pow(mid,.75));at(1+Q,v,a1,0);at(2+Q,v,a2,0);}
    else if(Q===3){
     const cut=mix(.10*Math.pow(mid,.8),bay*Math.pow(mid,bend),spread);v=v0*(1-cut);at(4,v*.955,a1,0);
     // Open it runs down the arm to the shoulder and on along the ribs, in front of a rider's knee; shut it hangs from the forearm and lies as one more soft roll on top of the last finger.
     if(v<.72)at(0,mix(2,.40,v/.72),a2,0);else{at(0,.40,a2,0);const q=(v-.72)/.28*rib.length,i=Math.min(rib.length-1,Math.floor(q)),w=Math.min(1,q-i),p=i?rib[i-1]:a2,e=rib[i];for(let j=0;j<3;j++)a2[j]=mix(p[j],e[j],w);}
     if(late<1){at(4,v*.955,fb,6);at(4,v*.955,fg,9);at(0,mix(2,1.10,smooth(0,.32,v)),a3,0);const t=smooth(.05,.32,v),up=.052*Math.sin(Math.PI*Math.min(1,.10+v*.90));for(let j=0;j<3;j++)a2[j]=mix(mix(a3[j],a1[j]-fg[j]*up-fb[j]*.010*press(v),t),a2[j],late);}
    }else{v=v0;const s=mix(2.0,.20,v);at(0,s,a1,0);/* straight from shoulder to wrist */const h=mix(.30,.50,spread);for(let k=0;k<3;k++)a2[k]=mix(a1[k],mix(W[k],S[k],v),h*Math.sin(Math.PI*v));}
    const k=(r*C+c)*3;for(let j=0;j<3;j++)grid[k+j]=mix(a1[j],a2[j],u);
    // Shut: the skin that is left over stands out in one soft roll between two fingers and hangs a little over the lower one.
    if(Q<4&&roll>0){at(1+Q,v,fb,6);at(1+Q,v,fg,9);const env=smooth(.015,.16,v)*(1-.80*smooth(.62,1,v))*(1+.14*Math.sin(v*13+Q*2.1))*press(v),m2=Math.pow(mid,1.35),o_=roll*(Q===3?1.25:1)*env*m2,dn=roll*.42*env*m2*(1+.35*Math.sin(v*8+Q));for(let j=0;j<3;j++)grid[k+j]+=fb[j]*o_+fg[j]*dn;}
   }
   for(let r=0;r<R;r++)for(let c=0;c<C;c++){
    const u=c/(C-1),v=r/(R-1),i=r*C+c,rr=Math.max(1,r)*C,A0=(rr+Math.max(0,c-1))*3,A1=(rr+Math.min(C-1,c+1))*3,B0=((Math.max(1,r)-1)*C+c)*3,B1=(Math.min(R-1,Math.max(1,r)+1)*C+c)*3,ax=grid[A1]-grid[A0],ay=grid[A1+1]-grid[A0+1],az=grid[A1+2]-grid[A0+2],bx=grid[B1]-grid[B0],by=grid[B1+1]-grid[B0+1],bz=grid[B1+2]-grid[B0+2];
    let x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx;const ln=(Math.sqrt(x*x+y*y+z*z)||1)*(Q===4?-1:1);x/=ln;y/=ln;z/=ln;if(!Number.isFinite(x)||Q<5&&x*face1[0]+y*face1[1]+z*face1[2]<-.2&&spread>.5){x=face1[0];y=face1[1];z=face1[2];}
    // Open, the air fills it from below. A soft hem runs along the free edge.
    const mid=Math.sin(Math.PI*u),near=Math.min(1,v*6),dp=mix(deep0,deep1,v),fill=mid*Math.sin(Math.PI*Math.min(1,.12+v*.80))*(Q===3?1.35:Q===4?.35:1),wave=fl&&Q<4?fl*Math.sin(ft*17+u*5+Q*1.7-v*4)*v*v*mid*.022:0,h=-sag*fill+wave,hem=Q<4?mix(.0030,.0050,fold)*smooth(.86,.97,v)*Math.min(1,mid*4):0,root=Q===3&&late>0?late*.017*smooth(.80,1,u)*smooth(.70,.84,v):0,th=(Q===4?.5:1)*dp*(.35+.65*near)*.5+hem+root,g=i*3,a=(top+i)*3,b=(low+i)*3,X=grid[g]+x*h,Y=grid[g+1]+y*h,Z=grid[g+2]+z*h;
    const under=th*(1-2*Math.max(Math.min(1,mid*3.4),root>0?Math.min(1,root*90):0));                                 // both faces meet along a finger, or light would show through
    P[a]=X+x*th;P[a+1]=Y+y*th;P[a+2]=Z+z*th;P[b]=X+x*under;P[b+1]=Y+y*under;P[b+2]=Z+z*under;
   }
   // Normals from the finished sheet; the lower face looks the other way.
   for(let side=0;side<2;side++){const b=side?low:top,sg=(side?-1:1)*(Q===4?-1:1);for(let r=0;r<R;r++)for(let c=0;c<C;c++){const rr=Math.max(1,r),i=(b+rr*C+Math.max(0,c-1))*3,e=(b+rr*C+Math.min(C-1,c+1))*3,f=(b+(rr-1)*C+c)*3,h=(b+Math.min(R-1,rr+1)*C+c)*3,ex=P[e]-P[i],ey=P[e+1]-P[i+1],ez=P[e+2]-P[i+2],vx=P[h]-P[f],vy=P[h+1]-P[f+1],vz=P[h+2]-P[f+2],x=(ey*vz-ez*vy)*sg,y=(ez*vx-ex*vz)*sg,z=(ex*vy-ey*vx)*sg,l=1/(Math.sqrt(x*x+y*y+z*z)||1),m=(b+r*C+c)*3;N[m]=x*l;N[m+1]=y*l;N[m+2]=z*l;}}
   for(let c=0;c<C;c++){const a_=(top+(R-1)*C+c)*3,b=(low+(R-1)*C+c)*3,p=(top+(R-2)*C+c)*3,m=(rim+c)*3,w=(rim+C+c)*3,o_=unit([P[a_]-P[p],P[a_+1]-P[p+1],P[a_+2]-P[p+2]]);for(let j=0;j<3;j++){P[m+j]=P[a_+j];P[w+j]=P[b+j];N[m+j]=N[w+j]=o_[j];}}
  }
  return info;
 }
 const far=s=>{const f=clamp01((s+.10)/2.22)*(SEG-1),c=Math.min(SEG-2,Math.floor(f));return reach[c]+(reach[c+1]-reach[c])*(f-c);};
 /* Where on the arm's strip of the scale picture a place of the arm lies now (v: its place on the open arm). */
 const chartV=v=>v<=ARMV[0]?v:mix(v,ARMV[0]+ARMV[1]*(far(short(ROOT+(v-ARMV[0])/ARMV[1]*(2.12-ROOT)))-far(ROOT))/OPEN_ARM,slip);
 return {count,armIndex,chartV,index:Uint16Array.from(idx),kind:Float32Array.from(kind),along:Float32Array.from(along),side:Float32Array.from(side),seed:Float32Array.from(seed),chart:Float32Array.from(chart),solve};
}
const ZERO=[0,0,0,0];

/* One moment of flight as numbers for solve(): beat 0..1 is one stroke, down first. */
export function leatherWingPose(m,o={}){
 const open=clamp01(m.open||0),amp=(m.amp??.5)*open,ph=(m.beat||0)*TAU,glide=clamp01(m.glide??0),k=amp*(1-glide),hold=glide*.10,st=Math.cos(ph);
 // Down with everything spread and reaching forward, clear of the hind legs; up with the hand drawn in and trailing.
 const up=clamp01(-Math.sin(ph-.35))*k,A=[k*.52*st+hold*.6+.02*k,k*.62*Math.cos(ph-.38)+hold*.35+.04*k,k*.74*Math.cos(ph-.80)-hold*.4,k*.86*Math.cos(ph-1.05)-hold*.9];
 o.open=open;o.ride=m.ride||0;o.close=up*.95;o.load=k*clamp01(Math.sin(ph-.15))*1.1+glide*.25;o.droop=-k*1.6*Math.sin(ph-.35);o.reach=k*.24*(.5-.5*Math.cos(ph-.45));o.pitch=-k*.12*Math.sin(ph-.2)+(m.flare||0)*-.38*open;o.flutter=open*(.35+.65*(1-k));o.time=m.time||0;o.angles=A;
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
   part[i*4]=k;part[i*4+1]=Math.round(255*(hide?mix(1,.34,smooth(.12,.90,shape.along[i])):clamp01(shape.along[i])));part[i*4+2]=hide?0:Math.round(255*clamp01(shape.side[i]));part[i*4+3]=hide?255:Math.round(255*(shape.seed[i]%1));}
  const uvs=new THREE.BufferAttribute(uv,2),arm=[];uvs.setUsage(THREE.DynamicDrawUsage);if(chart)for(let i=0;i<n;i++)if(shape.kind[i]===WING_KIND.hide&&shape.chart[i*2]>=0)arm.push(i);
  g.setAttribute('position',p);g.setAttribute('normal',nn);g.setAttribute('uv',uvs);g.setAttribute('dhPart',new THREE.BufferAttribute(part,4));g.setIndex(new THREE.BufferAttribute(shape.index,1));
  g.boundingSphere=new THREE.Sphere(new THREE.Vector3(1.1,1.5,-.2),3.4);g.boundingBox=new THREE.Box3(new THREE.Vector3(-1,-1,-2.6),new THREE.Vector3(3.6,4.4,2));return {shape,g,p,n:nn,uv:uvs,arm,slid:-1};
 };
 for(const sgn of [1,-1]){const m=new THREE.Mesh(new THREE.BufferGeometry(),material);m.name=name+(sgn>0?'Left':'Right');m.scale.x=sgn;m.castShadow=m.receiveShadow=true;m.userData.sgn=sgn;m.userData.dragonWing=true;group.add(m);pair.push(m);}
 const pose={},last={};let stale=true;
 function use(detail){if(detail===level&&current)return;level=detail;current=levels[detail]||(levels[detail]=make(detail));for(const m of pair)m.geometry=current.g;stale=true;}
 // The scales of the arm slide with it while it folds; nothing to do while it stays spread.
 function slide(){const c=current,s=clamp01(pose.open||0)*4+(pose.ride||0);if(!c.arm.length||Math.abs(s-c.slid)<1e-3)return;c.slid=s;const C=c.shape.chart,u=c.uv.array;for(const i of c.arm){const a=C[i*2],b=c.shape.chartV(C[i*2+1]);u[i*2]=chart[0]+chart[1]*a+chart[2]*b;u[i*2+1]=chart[3]+chart[4]*a+chart[5]*b;}c.uv.needsUpdate=true;}
 use('near');
 return {group,pair,pose,use,get level(){return level;},get info(){return pose.info;},
  /* m: open, beat, amp, glide, flare, ride, time */
  update(m){if(disposed)return false;let moved=stale;for(const k of ['open','beat','amp','glide','flare','ride'])if(Math.abs((m[k]||0)-(last[k]??-9))>(k==='beat'&&!(m.open>.02)?2:.0015)){moved=true;break;}
   if(!moved&&!(m.open>.05))return false;for(const k of ['open','beat','amp','glide','flare','ride'])last[k]=m[k]||0;leatherWingPose(m,pose);pose.info=current.shape.solve(pose,current.p.array,current.n.array);current.p.needsUpdate=current.n.needsUpdate=true;stale=false;slide();return true;},
  get triangles(){return current.shape.index.length/3*2;},
  dispose(){if(disposed)return;disposed=true;group.removeFromParent();for(const l of Object.values(levels))l.g.dispose();}};
}
