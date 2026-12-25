/* Leather wings for the horse-shaped dragons.
 *
 * Built like a bat's: a strong scaled arm (shoulder, elbow, wrist) that grows out of the shoulder muscle beside the
 * withers, a thumb claw where it bends, four long fingers and thick skin between them. Shut it folds into a Z and lies
 * on the animal's side like a cloak: the upper arm back along the ribs under the edge of the saddle pad, the forearm
 * forward and down to the wrist beside the chest, and from the wrist the fingers sweep back over ribs, flank and thigh
 * as a half-open fan, the lowest along the belly, the highest up to the croup, with broad soft panels between them.
 * The highest panel runs over elbow and forearm like a cloak over a sleeve and closes the bend, so that it reads as a wing and
 * not as a folded arm. With somebody in the saddle it lies outside her lower leg.
 *
 * All places are metres on the standing dragon (+x out from its left side, +y up, +z forward, 0 on the ground under
 * the saddle), so another horse body needs only other numbers in WING_SHUT, WING_POSES and WING_BODY;
 * tools/dragon-look/wing_fit.py measures them on its skin. A wing is one mesh; both wings share one geometry and the right one is mirrored. The shape
 * is worked out here on the processor, so the sun's shadow, the light through the skin and the picture always agree. */
const TAU=Math.PI*2,clamp01=v=>v<0?0:v>1?1:v,mix=(a,b,t)=>a+(b-a)*t,smooth=(a,b,x)=>{const t=clamp01((x-a)/(b-a));return t*t*(3-2*t);};
export const WING_KIND={hide:0,horn:1,plate:2,web:9,spike:4,shield:5};             // 9: the skin of a wing, in the dragon's second colour (the skin of crest and fan is 3)

/* The shut wing, seen from the side: [height, place along the body]. arm: shoulder, elbow, wrist; finger: where each goes
   from the wrist to its tip (first = front edge of the open wing, the lowest of the shut one); top: the upper edge of the
   last panel, on its way from the upper arm (at `from`: 0 the shoulder, 1 the elbow; the second number with a rider's calf
   before it) to the tip of the highest finger, and how far out it lies; dip: how far the upper arm sags. How far out all of it lies is told by `lie`: a skin
   stretched over everything it must leave room for, as smooth hills on a net of `step` metres (thousandths of a metre, row
   by row upward from `low`, in each row forward from `back`): fold = the bare animal in every gait, pad = saddle, pad and
   hanging stirrups as well, ride = the rider's leg too. */
export const WING_SHUT={
 fold:{"shoulder":[.19,1.56,.43],"arm":[[1.42,-.3],[1.105,.585]],"finger":[[[1.015,.4],[.958,.15],[.925,-.15],[.905,-.5],[.905,-.85],[.935,-1.40]],[[1.075,.38],[1.07,.1],[1.07,-.2],[1.075,-.6],[1.095,-1.0],[1.135,-1.64]],[[1.13,.38],[1.175,.1],[1.23,-.2],[1.29,-.6],[1.335,-1.0],[1.375,-1.70]],[[1.17,.4],[1.285,.12],[1.385,-.18],[1.495,-.55],[1.565,-.95],[1.612,-1.56]]],"dip":.02,"from":[.62,.62],"top":[[1.555,-.45,.325],[1.625,-.72,.297],[1.65,-1.02,.272]]},
 tack:{"shoulder":[.196,1.565,.455],"arm":[[1.315,-.16],[1.1,.59]],"finger":[[[1.015,.4],[.958,.15],[.925,-.15],[.905,-.5],[.905,-.85],[.935,-1.40]],[[1.075,.38],[1.07,.1],[1.07,-.2],[1.075,-.6],[1.095,-1.0],[1.135,-1.64]],[[1.13,.38],[1.175,.1],[1.23,-.2],[1.29,-.6],[1.335,-1.0],[1.375,-1.70]],[[1.17,.4],[1.285,.12],[1.385,-.18],[1.495,-.55],[1.565,-.95],[1.612,-1.56]]],"dip":.045,"from":[.62,.74],"top":[[1.505,-.32,.418],[1.612,-.64,.328],[1.65,-1.02,.272]]},
 lie:{low:.70,back:-1.62,step:.12,row:22,
  fold:[20,147,236,235,252,247,307,326,349,235,189,229,252,255,254,270,214,-4,204,307,211,41,194,305,294,312,329,336,374,362,338,367,363,356,349,348,347,352,353,405,361,357,373,319,279,276,286,297,309,326,339,359,385,355,353,349,348,344,347,346,359,332,376,362,365,379,243,281,282,294,304,320,334,362,387,380,389,366,359,355,353,359,363,427,388,370,371,338,254,274,278,287,298,311,329,345,362,377,402,375,360,366,360,359,368,403,409,382,366,362,245,273,274,284,292,308,320,349,361,369,372,363,373,387,364,356,361,372,377,405,344,405,242,271,271,280,288,302,315,343,377,356,369,355,365,370,352,349,349,354,360,345,356,309,250,266,270,275,285,295,310,323,346,358,359,341,345,339,342,337,337,337,335,342,328,331,253,271,267,276,281,292,301,317,325,324,327,339,334,339,331,331,329,330,332,319,330,326,65,275,263,267,276,280,295,292,308,344,343,305,319,301,322,316,318,308,306,332,321,96] ,
  pad:[21,153,244,238,252,250,298,330,365,231,258,260,215,218,196,421,274,153,158,319,217,38,201,317,304,321,334,342,369,362,346,378,366,367,376,367,386,338,377,383,395,353,393,292,291,288,297,307,317,332,344,362,385,360,368,367,359,369,354,392,366,368,358,380,353,413,254,293,294,305,315,329,342,363,384,380,384,376,392,378,406,360,397,399,408,362,390,291,264,286,289,299,309,322,338,353,368,381,388,398,379,408,376,472,383,410,398,389,362,381,258,284,286,295,305,318,332,353,371,403,404,403,452,428,462,447,416,382,388,395,352,390,251,283,282,292,300,314,327,350,367,433,418,425,456,425,509,420,421,389,388,348,373,292,264,276,282,287,297,308,322,341,363,397,390,472,499,476,369,395,378,397,343,370,329,384,246,284,277,288,294,305,319,330,354,366,446,374,385,374,428,376,375,331,372,325,355,318,56,269,279,276,288,295,306,320,337,330,250,444,435,416,209,330,315,430,269,382,318,102] ,
  ride:[21,151,242,237,252,248,301,340,353,234,265,289,176,-162,-364,-397,130,319,224,321,217,37,199,314,301,319,333,341,369,362,347,382,368,385,400,536,505,487,418,368,394,354,394,289,288,285,294,304,315,331,343,362,384,360,376,377,399,441,447,419,375,405,361,385,348,431,251,290,290,302,312,327,340,362,385,380,385,387,410,423,500,502,449,391,407,362,391,286,261,283,286,296,306,319,336,352,367,381,389,402,392,433,437,559,489,395,409,382,371,346,255,281,283,292,301,315,329,352,370,404,403,403,449,430,465,414,416,397,385,400,346,409,248,279,279,289,297,310,324,347,365,433,417,424,456,423,503,443,428,385,383,348,369,300,261,273,278,284,293,305,318,337,360,399,387,473,502,475,377,428,366,408,339,369,324,387,243,281,274,284,290,301,315,326,349,368,452,370,378,370,430,418,391,315,369,320,352,312,55,266,275,272,285,290,303,312,341,297,234,441,428,411,207,215,266,476,264,381,312,101] },
};
/* The spread wing, in the glide. at: shoulder, elbow, wrist; tips: where the fingers end; arch: how far each finger bends
   up out of its straight line and, in the plane of the wing, toward the finger behind it (parts of its length); deep: how
   thick the skin is; sag, scallop: its belly and hem; grow: how much stouter the bones are than in the shut wing, where
   they lie packed together (arm from shoulder to wrist, then the four fingers); bulge: how much more its muscles stand out
   in front than behind; drawn: where the fingers draw in to on the
   way up in flight, and how much of their length is left then. */
export const WING_POSES={
 open:{at:[[.165,1.500,.400],[.720,2.020,.340],[1.260,2.560,.820]],tips:[[4.760,2.140,-.300],[4.000,1.360,-1.620],[2.750,.980,-2.250],[1.420,.880,-2.050]],arch:[[.050,.022],[.100,.036],[.120,.044],[.130,.050]],deep:[.0090,.0050],sag:-.190,scallop:.245,
  grow:{arm:[[0,1.15],[.34,1.50],[.52,1.68],[.72,1.64],[.90,1.52],[1.02,1.46],[1.18,1.58],[1.36,1.66],[1.56,1.58],[1.76,1.44],[1.90,1.48],[2.12,1.72]],bulge:[[0,0],[.30,.10],[.52,.20],[.80,.05],[1.0,0],[1.26,.17],[1.55,.06],[1.8,0],[2.12,0]],finger:[1.90,1.52,1.45,1.42],claw:1.75},
  drawn:{dir:[[.20,-.16,-.967],[.10,-.20,-.975],[.13,-.21,-.969],[.30,-.19,-.935]],len:.88}},
 /* Drawn in for a trick, far in for a turn and half way for a dive: not the standing fold but a falcon's. The arm bends
    until the elbow stands high over the rider's knee and the wrist lies before the shoulder, below the cheek, its claw
    folded down; the fingers close like a fan and
    sweep back along the flanks, the front one lowest and outermost, the last one high beside the croup, a roof over the
    rider's legs. from: which part goes when while tuck runs 0..1 (upper arm, forearm, then the fingers): the fan shuts
    first and opens last, behind the arm. fold: how deep the skin hangs in between the closed fingers, for each part of their
    distance; small: the little folds on top. */
 tuck:{at:[[.165,1.500,.475],[.720,1.865,.365],[.815,1.540,.600]],tips:[[.640,.985,-1.560],[.570,1.250,-1.830],[.450,1.500,-1.830],[.440,1.750,-1.540]],arch:[[.034,.010],[.040,.014],[.046,.018],[.052,.022]],
  from:[[.20,1],[.12,.96],[.10,.94],[.06,.90],[.03,.86],[0,.82]],fold:.36,small:.085,scallop:.13,claw:{dir:[.10,-.94,.10],over:[.15,.10,.98],size:.95}},
};
/* Where the wing grows out of the body. root: a ring on the skin round the shoulder of the spread and of the shut wing,
   starting in front, a quarter on is the top; skin: the line on the ribs where the wing's skin is fastened, from behind the
   arm downward, free and with a rider's knee in the way. */
export const WING_BODY={
 root:{open:[[.276,1.505,.595],[.249,1.553,.589],[.212,1.597,.573],[.181,1.636,.547],[.156,1.665,.512],[.132,1.684,.473],[.114,1.69,.43],[.113,1.684,.391],[.13,1.665,.355],[.146,1.636,.324],[.155,1.597,.3],[.184,1.553,.285],[.234,1.505,.28],[.272,1.444,.285],[.293,1.387,.3],[.299,1.339,.324],[.298,1.301,.355],[.304,1.278,.391],[.321,1.27,.43],[.328,1.278,.473],[.325,1.301,.512],[.323,1.339,.547],[.314,1.387,.573],[.29,1.444,.589]],
  shut:[[.245,1.545,.605],[.207,1.584,.6],[.184,1.62,.585],[.164,1.651,.561],[.148,1.675,.53],[.131,1.69,.494],[.114,1.695,.455],[.111,1.69,.419],[.123,1.675,.385],[.144,1.651,.356],[.154,1.62,.334],[.164,1.584,.32],[.193,1.545,.315],[.228,1.511,.32],[.256,1.48,.334],[.276,1.453,.356],[.288,1.432,.385],[.294,1.419,.419],[.298,1.415,.455],[.303,1.419,.494],[.302,1.432,.53],[.29,1.453,.561],[.282,1.48,.585],[.272,1.511,.6]]},
 skin:{free:[[.235,1.500,.200],[.299,1.482,-.060],[.278,1.470,-.310],[.302,1.450,-.560],[.304,1.405,-.745],[.214,1.360,-.900]],ride:[[.440,1.570,.330],[.500,1.592,.140],[.490,1.600,-.080],[.430,1.575,-.310],[.303,1.475,-.600],[.214,1.360,-.900]]},
};
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],len=a=>Math.hypot(a[0],a[1],a[2]),unit=a=>{const l=len(a)||1;return [a[0]/l,a[1]/l,a[2]/l];},dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function bones(at,tips,face){const [s,e,w]=at,v=[sub(e,s),sub(w,e),...tips.map(t=>sub(t,w))];return {root:s,dir:v.map(unit),len:v.map(len),face:face?unit(face):unit(cross(unit(v[4]),unit(v[2])))};}
const SEG=33,FS=17;                                                          // samples of the arm's and the fingers' lines
const OPEN={...WING_POSES.open,...bones(WING_POSES.open.at,WING_POSES.open.tips)},TUCK={...WING_POSES.tuck,...bones(WING_POSES.tuck.at,WING_POSES.tuck.tips)};
function swing(a,b,t){let d=Math.max(-1,Math.min(1,dot(a,b)));if(d>.9995)return unit([mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)]);const h=Math.acos(d),k=1/Math.sin(h),u=Math.sin((1-t)*h)*k,v=Math.sin(t*h)*k;return [a[0]*u+b[0]*v,a[1]*u+b[1]*v,a[2]*u+b[2]*v];}
const rollZ=(v,a)=>{const c=Math.cos(a),s=Math.sin(a);return [v[0]*c-v[1]*s,v[0]*s+v[1]*c,v[2]];};
const yawY=(v,a)=>{const c=Math.cos(a),s=Math.sin(a);return [v[0]*c-v[2]*s,v[1],v[2]*c+v[0]*s];};
const pitchX=(v,a)=>{const c=Math.cos(a),s=Math.sin(a);return [v[0],v[1]*c-v[2]*s,v[1]*s+v[2]*c];};

/* How thick the arm is: at s (0 shoulder, 1 elbow, 2 wrist), in the plane of the wing and across it. */
const ARM=[[0,.136,.104],[.16,.140,.104],[.34,.122,.092],[.58,.096,.072],[.86,.074,.058],[1.0,.078,.062],[1.13,.100,.070],[1.38,.102,.068],[1.70,.080,.055],[1.90,.066,.048],[2.00,.070,.054],[2.07,.058,.046],[2.12,.034,.028]];
const ROOT=.34,ARMV=[.20,.80];                                               // where along the upper arm the shoulder has become an arm; its share of the scale picture
const OPEN_ARM=1.42;                                                         // metres from there to the knuckle on the spread wing
const short=s=>s>1.9?1.9+(s-1.9)*.62:s;                                      // the palm is a knuckle, not a sausage
const table=(T,x,c)=>{if(x<=T[0][0])return T[0][c];for(let i=1;i<T.length;i++)if(x<=T[i][0]){const a=T[i-1],b=T[i],u=(x-a[0])/(b[0]-a[0]);return mix(a[c],b[c],u*u*(3-2*u)*.5+u*.5);}return T[T.length-1][c];};
const DETAIL={near:{root:8,arm:26,around:18,finger:18,ring:8,across:13,along:19,spikes:true},middle:{root:5,arm:15,around:9,finger:10,ring:5,across:7,along:9,spikes:true},far:{root:3,arm:8,around:6,finger:5,ring:3,across:5,along:5,spikes:false}};

/* Over an empty stirrup or a boot the skin stands well clear of it, and the fingers sink into that room: how far, in finger thicknesses. */
const sunk=(k,f,v)=>f&&k!=='fold'?.62*smooth(.05,.15,v)*(1-smooth(.36,.60,v)):0;
const BONE=.955;                                                              // where on a finger the bone ends and its claw begins
const fingerR=(f,v)=>[.0400,.0290,.0260,.0240][f]*Math.pow(1-v*.985,f?.62:.80)+.0008;

/* Between the wrist and the ribs the fingers of the shut wing lie flat on a rider's foot. */
const fingerFlat=v=>mix(.55,1,smooth(.22,.50,v));

/* ---- the shut wing on the animal's side ---------------------------------------------------------- */
/** How far out it lies (T: one of WING_SHUT.lie) at a height and a place along the body. */
export function wingLies(T,y,z){
 const {low,back,step,row}=WING_SHUT.lie,rows=T.length/row,f=(y-low)/step,g=(z-back)/step,i=Math.floor(f),j=Math.floor(g),hill=t=>[(1-t)**3,3*t**3-6*t*t+4,-3*t**3+3*t*t+3*t+1,t**3],a=hill(f-i),b=hill(g-j);let s=0;
 for(let r=0;r<4;r++)for(let c=0;c<4;c++)s+=a[r]*b[c]*T[Math.max(0,Math.min(rows-1,i+r-1))*row+Math.max(0,Math.min(row-1,j+c-1))];return s/36000;
}
/* A smooth line through places seen from the side, as `n` points equally far apart. */
function along_(Q,n){
 const P=[],m=Q.length;for(let i=0;i<m-1;i++)for(let k=0;k<12;k++){const t=k/12,a=Q[Math.max(0,i-1)],b=Q[i],c=Q[i+1],d=Q[Math.min(m-1,i+2)];P.push(a.map((_,j)=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t*t*t)));}P.push(Q[m-1]);
 const s=[0];for(let i=1;i<P.length;i++)s.push(s[i-1]+Math.hypot(...P[i].map((v,j)=>v-P[i-1][j])));const out=[];for(let i=0,k=0;i<n;i++){const w=i/(n-1)*s[P.length-1];while(k<P.length-2&&s[k+1]<w)k++;const u=clamp01((w-s[k])/(s[k+1]-s[k]||1));out.push(P[k].map((v,j)=>mix(v,P[k+1][j],u)));}return out;
}
/* How far one panel of the shut wing stands out at u (0 its lower finger, 1 its upper one), v (from the wrist to the hem):
   soft folds that fan out from the wrist. */
function panelFold(Q,u,v){
 if(Q===4)return .012*Math.sin(Math.PI*u)*(.5+.5*Math.cos(TAU*(v*2.6+.1)));
 const p=u*([1.9,2.2,2.0,1.5][Q]+.25*Math.sin(v*4+Q))+[.35,.10,.55,.30][Q]+.10*Math.sin(v*6.3+Q*1.9);
 return [.021,.022,.020,.014][Q]*smooth(.06,.45,v)*(1-.35*smooth(.75,1,v))*Math.pow(.5+.5*Math.cos(TAU*p),1.25)*Math.min(1,2.2*Math.sin(Math.PI*u));
}
const TOP=17,ARM_FLAT=.56;                                                    // shut, the arm lies flat on what is under it
const onArm=(S,E,W,dir,L,s,k)=>s<=1?S[k]+dir[0][k]*L[0]*s:s<=2?E[k]+dir[1][k]*L[1]*(s-1):W[k]+dir[1][k]*L[1]*(s-2),ELBOW=.17;
/* What every part of the shut wing adds to straight bones, for the three states of the animal's back. */
const SHUT=Object.fromEntries(['fold','pad','ride'].map(k=>{
 const T=k==='fold'?WING_SHUT.fold:WING_SHUT.tack,hill=WING_SHUT.lie[k],X=(y,z)=>wingLies(hill,y,z),[e,w]=T.arm,S=T.shoulder,close=(y,z)=>wingLies(WING_SHUT.lie.fold,y,z),E=[X(...e)+.046,...e],W=[close(...w)+.040,...w],ways=T.finger.map((q,f)=>along_([w,...q],FS).map(([y,z],i)=>{const v=i/(FS-1);return [mix(W[0],X(y,z)+fingerR(f,v)*(.92-sunk(k,f,v))+(f?.004:.011),smooth(0,.12,v)),y,z];}));
 const p=bones([S,E,W],ways.map(q=>q[FS-1]),[1,-.06,.03]),lay=ways.map((Q,f)=>{const D=p.dir[f+2],l=p.len[f+2],b=unit(sub(p.face,D.map(v=>v*dot(p.face,D)))),g=cross(b,D);return Q.map((q,i)=>{const d=sub(q,W);return [dot(d,b),dot(d,g),dot(d,D)-i/(FS-1)*l];});});
 // The arm rests on the same hills; its first third belongs to the shoulder.
 const arm=new Float64Array(SEG*3),point=[];for(let i=0;i<SEG;i++){const s=-.10+2.22*i/(SEG-1),[x,y0,z]=[0,1,2].map(j=>(onArm(S,E,W,p.dir,p.len,s-ELBOW,j)+2*onArm(S,E,W,p.dir,p.len,s,j)+onArm(S,E,W,p.dir,p.len,s+ELBOW,j))*.25),dip=-T.dip*smooth(0,.32,s)*(1-smooth(.55,1,s)),y=y0+dip;arm[i*3]=(mix(X(y,z),close(y,z),smooth(1.55,1.95,s))+table(ARM,s,2)*ARM_FLAT+.006-x)*(k==='fold'?smooth(.20,.70,s):smooth(.02,.32,s));arm[i*3+1]=dip;point.push([x+arm[i*3],y,z]);}
 // The upper edge of the last panel leaves the upper arm at `from` (behind a rider's calf), is tucked against pad and croup, and ends at the highest fingertip: steps beside the straight line.
 const from=k==='ride'?T.from[1]:T.from[0],tip=ways[3][FS-1],f0=(from+.10)/2.22*(SEG-1),i0=Math.floor(f0),F=point[i0].map((v,j)=>mix(v,point[i0+1][j],f0-i0)),top=along_([[F[1],F[2],F[0]],...T.top,[tip[1],tip[2],tip[0]]],TOP).map(([y,z,x],i)=>{const t=i/(TOP-1);return [x-mix(F[0],tip[0],t),y-mix(F[1],tip[1],t),z-mix(F[2],tip[2],t)];});
 return [k,{...p,lay,arm,top,from,X,close}];}));
const BLEND={key:'',ride:0,leg:0};
/* The shut wing between the three states: `room` = a saddle is on or somebody rides, `leg` = there is a rider's leg. */
function rest(room,leg){
 const key=room.toFixed(4)+leg.toFixed(4);if(BLEND.key===key)return BLEND;const w=[1-room,room*(1-leg),room*leg],P=[SHUT.fold,SHUT.pad,SHUT.ride],sum=f=>w[0]*f(P[0])+w[1]*f(P[1])+w[2]*f(P[2]),v3=f=>[0,1,2].map(k=>sum(p=>f(p)[k]));
 return Object.assign(BLEND,{key,w,root:v3(p=>p.root),face:unit(v3(p=>p.face)),dir:[0,1,2,3,4,5].map(j=>unit(v3(p=>p.dir[j]))),len:[0,1,2,3,4,5].map(j=>sum(p=>p.len[j])),lay:[0,1,2,3].map(f=>Array.from({length:FS},(_,i)=>v3(p=>p.lay[f][i]))),arm:SHUT.fold.arm.map((_,i)=>sum(p=>p.arm[i])),top:Array.from({length:TOP},(_,i)=>v3(p=>p.top[i])),from:sum(p=>p.from)});
}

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
 if(d.spikes){tuck=1;                                                       // shut, all of them draw in under the skin that lies over elbow and forearm
  cone(0,1.0,[-.028,.018,-.008],[-.060,.044,-.080],[0,0,-.014],.018,.75,5,7,WING_KIND.horn,.18);                                             // the elbow's spur
  for(let i=0;i<13;i++){const s=1.07+i*.066,r=table(ARM,s,1),big=1.25+.75*Math.sin(Math.PI*(i+.5)/13);cone(0,s,[r*.80,r*.22,-.012],[r*.98+.012*big,r*.30+.010,.030*big],[0,0,.006],.0125*big,.62,3,6,WING_KIND.spike,.07*i);}
  tuck=0;
 }
 for(let f=0;f<4;f++){                                                        // the fingers, with their joints and bare tips
  // Three lengths of the scale picture one after the other, each beginning anew at a joint, so that the scales are as long at the tip as at the wrist.
  const last=d.finger-1,J=[0,Math.max(1,Math.round(.36*last)),Math.max(2,Math.round(.68*last)),last-1],CH=[[.26,.80],[.34,.86],[.44,.96]],V=r=>r<last-1?r/last:BONE;
  const ring_=(r,part)=>{const v=V(r),knot=(f?.0045:.0062)*(Math.exp(-(((v-J[1]/last)/.035)**2))+Math.exp(-(((v-J[2]/last)/.035)**2))),R=fingerR(f,v)+knot,[a,b]=CH[part],q=(r-J[part])/Math.max(1,J[part+1]-J[part]);for(let c=0;c<d.ring;c++){const th=c/d.ring*TAU;point(WING_KIND.hide,.24+.34*v,c/d.ring,.4+.11*f,Math.abs(c/d.ring*2-1),mix(a,b,q));solid(1+f,v,Math.cos(th)*R*.92,Math.sin(th)*R*1.12,0,Math.cos(th),Math.sin(th),0);}};
  for(let k=0;k<3;k++){const at=n;for(let r=J[k];r<=J[k+1];r++)ring_(r,k);if(n-at>d.ring)ring((n-at)/d.ring,d.ring,at);}
  // The claw: it sits on the bone like a thimble, thins out to a point and hooks down; dark toward its point.
  const at=n,C=d.finger>12?6:3,R0=fingerR(f,BONE)*1.12+.0022;for(let r=0;r<C;r++){const q=r/(C-1),v=mix(BONE-.012,1,q),R=r===C-1?0:R0*Math.pow(1-Math.pow(q,1.5),.9)*(r?1:.86),hook=-.030*q*q;for(let c=0;c<d.ring;c++){const th=c/d.ring*TAU;point(WING_KIND.horn,mix(.66,.12,q),c/d.ring,.4+.11*f);solid(1+f,v,Math.cos(th)*R*.90,Math.sin(th)*R*1.10+hook,0,Math.cos(th),Math.sin(th),.10);}}ring(C,d.ring,at);
 }
 /* The skin. Sheet 0..2 lie between neighbouring fingers, 3 between the last finger, the arm and the ribs, 4 in the
    bend in front of the elbow. Each has an upper and a lower face and a closed rim. */
 for(let q=0;q<5;q++){
  const R=q>2?d.along+4:d.along,C=q===3?Math.round(d.across*1.2):q===4?Math.max(3,d.across-1):d.across,top=n;
  const skin=(r,c)=>point(WING_KIND.web,r/(R-1),c/(C-1),.13+q*.19);
  for(let r=0;r<R;r++)for(let c=0;c<C;c++)skin(r,c);
  const low=n;for(let r=0;r<R;r++)for(let c=0;c<C;c++)skin(r,c);
  for(let r=0;r<R-1;r++)for(let c=0;c<C-1;c++){const a=top+r*C+c,b=low+r*C+c;idx.push(a,a+1,a+C,a+1,a+C+1,a+C,b,b+C,b+1,b+1,b+C,b+C+1);}
  const rim=n;for(let k=0;k<2;k++)for(let c=0;c<C;c++)skin(R-1,c);
  for(let c=0;c<C-1;c++)idx.push(rim+c,rim+c+1,rim+C+c,rim+c+1,rim+C+c+1,rim+C+c);
  sheets.push({q,R,C,top,low,rim});
 }
 // The muscles of the spread arm, worked out once: how much each point stands out, and how its face leans where the arm swells and falls.
 const flesh=(s,th)=>table(WING_POSES.open.grow.bulge,s,1)*Math.cos(th)+.055*smooth(1.02,1.22,s)*(1-smooth(1.45,1.72,s))*Math.cos(3*th+.6),stoutAt=(s,th)=>table(WING_POSES.open.grow.arm,s,1)+flesh(s,th);
 const MUSCLE=new Float32Array(bound.length),LEAN=new Float32Array(bound.length),GROWN=new Float64Array(bound.length),THIN=new Float64Array(bound.length);bound.forEach((b,i)=>{THIN[i]=fingerFlat(b[2]);if(b[1])return;const s=b[2];GROWN[i]=table(WING_POSES.open.grow.arm,s,1);const ra=table(ARM,s,1),rb=table(ARM,s,2),th=Math.atan2(b[4]/rb,b[3]/ra),R=q=>(table(ARM,q,1)+table(ARM,q,2))*.5*stoutAt(q,th);MUSCLE[i]=flesh(s,th);if(s>ROOT&&s<1.95&&!b[5]&&!b[8])LEAN[i]=(R(s+.05)-R(s-.05))/.1/.86;});
 const count=n,B=Float32Array.from(bound.flat()),NB=bound.length,line=new Float64Array(6*SEG*12),grid=new Float64Array(24*24*3),apart=new Float64Array(24*24),BELLY=new Float64Array(24),AR=d.around,ROWS=d.root;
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
 /* The panels of the shut wing: every point of them is lifted to the hills of the animal's side, in soft folds that fan out
    from the wrist, and hangs a little over the finger below. Worked out once for each state of the back. */
 let lain=null;const lay={key:'',list:null};
 function bake(){
  const P=new Float32Array(n*3),N=new Float32Array(n*3),fine=d.across>9?1:d.across>5?.6:0;
  lain=['fold','pad','ride'].map((k,j)=>{const {X,close,from}=SHUT[k],out=sheets.map(q=>new Float64Array(q.R*q.C*2));
   // How far a place is from the arm's lower edge, seen from the side: under the arm the panels lie flat.
   const free=(y,z)=>{let m=9;for(let i=14;i<SEG;i++)m=Math.min(m,Math.hypot(line[i*12+1]-y,line[i*12+2]-z)-table(ARM,-.10+2.22*i/(SEG-1),1)*.9);return m;};
   // Over the elbow and the back half of the forearm the skin lies outside the arm, like a cloak over a sleeve: how far a place that lies at x is lifted there.
   const drape=(x,y,z)=>{let m=0;for(let i=12;i<SEG;i++){const s=-.10+2.22*i/(SEG-1),w=smooth(from-.04,from+.26,s)*(1-smooth(1.46,1.74,s));if(w>0)m=Math.max(m,(line[i*12]+table(ARM,s,2)*ARM_FLAT+.017-x)*w*(1-smooth(.38,1.04,Math.hypot(line[i*12+1]-y,line[i*12+2]-z)/(table(ARM,s,1)*1.9))));}return m;};
   let foot=0;solve({open:0,ride:j?1:0,leg:j===2?1:0,probe(Q,r,c,u,v,g,i){
    // A panel hangs over the finger below it like a lip and tucks under the one above; the last one also against pad and croup.
    const C=sheets[Q].C,o=(r*C+c)*2,x=g[i],y=g[i+1],z=g[i+2];let l=0;if(!c){foot=y;if(Q&&Q<4&&C>3)l=-.9*fingerR(Q,v)*smooth(0,.07,v)*(1-smooth(.84,.96,v));}if(!c||c===C-1&&Q<4){out[Q][o]=l+drape(x+l,y,z);return;}
    const R=Q<4?fingerR(Q,v):0,clear=Q<4?smooth(-.005,.055,free(y,z)):1,front=Q&&Q<4?(R+.004)*(.93+1.12*fingerFlat(v)-sunk(k,Q,v))+.010+.006*smooth(0,.10,v)*(1-smooth(.22,.45,v)):0,down=y-foot+(R+.006)*1.15,over=front&&C>3?smooth(.03,.25,v)*(1-smooth(.84,.96,v))*smooth(-.085,.02,free(c===1?y-down:y,z)):0,dy=c===1?-over*down:0,rise=y-foot,deep=Math.max(clear*fine*panelFold(Q,u,v),over&&over*(c===1?front*.68:front*(1-smooth(1.6*R,5*R,rise))));
    const w=Q===4?smooth(0,.25,u)*smooth(0,.30,1-v)*smooth(0,.12,v):Math.max(smooth(0,.20,Math.min(u,1-u)),c===1?over:0);
    // In front of the elbow the skin runs on from the arm to the chest, so that nobody looks between arm and ribs.
    const rest_=Q===4?mix(X(y,z)+.022+deep,close(y,z)-.020,smooth(.385,.455,z)*smooth(.10,.50,u)):Math.max(X(y+dy,z),over?X(foot,z):0)+(C>9?.010:.028)+deep;l=(rest_-x)*w;out[Q][o]=l+drape(x+l,y+dy,z);out[Q][o+1]=dy;}},P,N);return out;});
 }
 function lifts(R0){
  if(lay.key!==R0.key){lay.key=R0.key;lay.list=sheets.map((_,q)=>lain[0][q].map((_,i)=>R0.w[0]*lain[0][q][i]+R0.w[1]*lain[1][q][i]+R0.w[2]*lain[2][q][i]));}return lay.list;
 }
 /* pose: open 0..1, ride 0..1 (a saddle is on or somebody rides), leg 0..1 (somebody rides), tuck 0..1 (drawn in while it
    flies), lift/fold: the beat, see `leatherWingPose`. */
 function solve(pose,P,N){
  if(!lain&&!pose.probe)bake();
  const o=clamp01(pose.open||0),ride=clamp01(pose.ride||0),a=pose.angles||ZERO,R0=rest(ride,clamp01(pose.leg??1)),A=OPEN;
  // The shoulder opens first, then the elbow, and the fingers spread last; closing runs the other way round.
  const os=smooth(0,.72,o),oe=smooth(.10,.86,o),oh=j=>smooth(.20+.04*j,1,o),drawn=pose.close||0,spread=smooth(.18,1,o);
  const dir=[],L=[];for(let j=0;j<6;j++){const t=j===0?os:j===1?oe:oh(j-2);let D=swing(R0.dir[j],A.dir[j],t),l=mix(R0.len[j],A.len[j],t);if(j>1&&drawn){const h=A.drawn;D=swing(D,unit(h.dir[j-2]),drawn*(.20+.04*(j-2)));l*=mix(1,h.len,drawn);}dir.push(D);L.push(l);}
  const face=unit(swing(R0.face,A.face,oe));
  dir[0]=rollZ(dir[0],a[0]);dir[1]=rollZ(dir[1],a[1]);const face0=rollZ(face,mix(a[0],a[1],.5)),face1=rollZ(face,mix(a[2],a[3],.4));for(let j=2;j<6;j++)dir[j]=rollZ(dir[j],mix(a[2],a[3],(j-2)/3));
  if(pose.reach)for(let j=0;j<6;j++)dir[j]=yawY(dir[j],pose.reach*(j===0?.45:j===1?.8:1));
  if(pose.pitch)for(let j=0;j<6;j++)dir[j]=pitchX(dir[j],pose.pitch*(j<2?.5:1));
  // A rider's knee lies right behind the joint: the open arm starts a hand further forward and leans away from it.
  const lead=ride*os;if(lead>0)dir[0]=unit([dir[0][0],dir[0][1],dir[0][2]+.20*lead]);
  // Drawn in while it flies: every part turns from where the beat has brought it, the fan first and the arm last.
  const K=TUCK,tk=clamp01(pose.tuck||0)*o,shutBy=j=>smooth(K.from[j][0],K.from[j][1],tk),shut=tk>0?(shutBy(2)+shutBy(5))*.5:0;
  if(tk>0){for(let j=0;j<6;j++){const t=shutBy(j);dir[j]=swing(dir[j],K.dir[j],t);L[j]=mix(L[j],K.len[j],t);}const f0=shutBy(1),f1=shut;for(let k=0;k<3;k++){face0[k]=mix(face0[k],K.face[k],f0);face1[k]=mix(face1[k],K.face[k],f1);}const u0=unit(face0),u1=unit(face1);for(let k=0;k<3;k++){face0[k]=u0[k];face1[k]=u1[k];}}
  const S=[0,1,2].map(k=>mix(R0.root[k],A.root[k]+(k===2?.075*ride:0),os)),E=[0,1,2].map(k=>S[k]+dir[0][k]*L[0]),W=[0,1,2].map(k=>E[k]+dir[1][k]*L[1]);
  for(let k=0;k<3;k++){info.wrist[k]=W[k];info.elbow[k]=E[k];info.tip[k]=W[k]+dir[2][k]*L[2];}
  // The arm's line, rounded at the elbow; shut it follows the hills of the animal's side.
  const spot=(s,k)=>onArm(S,E,W,dir,L,s,k),H=ELBOW,laid=1-smooth(0,.60,o),wide=mix(.82,1,os),flat=mix(ARM_FLAT,1,os);
  const frame=(k,T,F,p)=>{const b=unit(sub(F,T.map(v=>v*dot(F,T)))),f=cross(T,b);line.set(p,k);line.set(T,k+3);line.set(b,k+6);line.set(f,k+9);};
  for(let i=0;i<SEG;i++){const s=-.10+2.22*i/(SEG-1),p=[0,1,2].map(k=>(spot(s-H,k)+2*spot(s,k)+spot(s+H,k))*.25+laid*R0.arm[i*3+k]),i0=Math.max(0,i-1)*3,i1=Math.min(SEG-1,i+1)*3;const T=unit([0,1,2].map(k=>spot(s+.14,k)-spot(s-.14,k)+laid*2*(R0.arm[i1+k]-R0.arm[i0+k])));frame(i*12,T,s<1?face0:s<2?swing(face0,face1,s-1):face1,p);}
  // How far along the arm every place lies, so that its scales keep their size however far the arm is folded up (see `chartV`).
  reach[0]=0;for(let i=1;i<SEG;i++){const k=i*12,q=k-12;reach[i]=reach[i-1]+Math.hypot(line[k]-line[q],line[k+1]-line[q+1],line[k+2]-line[q+2]);}slip=1-smooth(.35,1,o);
  // The fingers: open, each a bow of its own; shut, each along its own way over ribs and quarters.
  const load=pose.load||0,flex=pose.droop||0,fold=1-spread,ups=[];
  for(let f=0;f<4;f++){const D=dir[f+2],l=L[f+2],b=unit(sub(face1,D.map(v=>v*dot(face1,D)))),g=cross(b,D),bo=mix(A.arch[f][0]*(1+.8*load),K.arch[f][0],shut),bi=mix(A.arch[f][1],K.arch[f][1],shut);ups.push(b,g);
   for(let i=0;i<FS;i++){const v=i/(FS-1),h=Math.sin(Math.PI*Math.pow(v,.85)),e=v*v,q=R0.lay[f][i],x=fold*q[0]+spread*l*(h*bo-e*(bo*.9+.17*flex)),y=fold*q[1]+spread*l*(h-e*.8)*bi,t=l*v+fold*q[2],p=[0,1,2].map(k=>W[k]+D[k]*t+b[k]*x+g[k]*y);line.set(p,((f+1)*SEG+i)*12);}
   for(let i=0;i<FS;i++){const k=((f+1)*SEG+i)*12,u=((f+1)*SEG+Math.min(FS-1,i+1))*12,w=((f+1)*SEG+Math.max(0,i-1))*12,T=unit([line[u]-line[w],line[u+1]-line[w+1],line[u+2]-line[w+2]]);frame(k,T,face1,[line[k],line[k+1],line[k+2]]);}
  }
  {// the thumb: at the shut wing's bend it points forward and hooks down; at the open one it reaches forward, bent in under the wing
   const k=(SEG-3)*12,T=[line[k+3],line[k+4],line[k+5]],F=[line[k+9],line[k+10],line[k+11]],shutT=unit([T[0]*.6+.10,T[1]*.6-.36,T[2]*.6+.40]),openT=unit([0,1,2].map(j=>F[j]*.74+T[j]*.40-face1[j]*.22)),D=swing(shutT,openT,oe),over0=oe>=1?face1:unit(swing([-.10,.95,.30],face1,oe)),ct=tk>0?shutBy(1):0,D1=ct?swing(D,unit(K.claw.dir),ct):D,over=ct?unit(swing(over0,unit(K.claw.over),ct)):over0,p=[0,1,2].map(j=>W[j]+T[j]*.030*fold+F[j]*.026*spread);
   for(let i=0;i<FS;i++)frame((5*SEG+i)*12,D1,over,p);}
  const stout=smooth(.50,1,o)*(1-.74*shut);                              // the arm grows stout only when it is past the rider's knee
  // The solid parts. Shut, the lowest finger is the strong rounded lower edge of the wing.
  for(let i=0;i<NB;i++){
   const j=i*10,v=B[j]*3,l=B[j+1],s=B[j+2],f=l===0?clamp01((s+.10)/2.22)*(SEG-1):clamp01(s)*(FS-1),c=Math.min(l===0?SEG-2:FS-2,Math.floor(f)),u=f-c,a_=(l*SEG+c)*12,x=B[j+3],y=B[j+4],z=B[j+5],nx=B[j+6],ny=B[j+7],nz=B[j+8],sunk=1-B[j+9]*.80*(1-os),end=clamp01((s-1.35)/.55),big=l===0?mix(1,GROWN[i]+MUSCLE[i],stout):l<5?mix(1,A.grow.finger[l-1]*(1-(l===1?.42:.16)*s),spread):mix(1,mix(A.grow.claw,K.claw.size,shut),smooth(.50,1,o)),lean=l===0&&LEAN[i]?LEAN[i]*stout*Math.hypot(nx,ny):0,slim=big*(l===0?mix(wide,1,end):l===1?1+.32*fold:l<5?1+.15*fold:1),low=big*(l===0?mix(flat,mix(.84,1,os),end):l<5&&l>1?mix(1,THIN[i],fold):l===1?1+.10*fold:1);let l2=0;
   for(let k=0;k<3;k++){const m=a_+k,w=m+12,q=line[m]+(line[w]-line[m])*u,T=line[m+3]+(line[w+3]-line[m+3])*u,U=line[m+6]+(line[w+6]-line[m+6])*u,F=line[m+9]+(line[w+9]-line[m+9])*u;P[v+k]=q+(F*x*slim+U*y*low)*sunk+T*z*sunk*big;const o_=F*nx+U*ny+T*(nz-lean);N[v+k]=o_;l2+=o_*o_;}
   l2=1/Math.sqrt(l2||1);N[v]*=l2;N[v+1]*=l2;N[v+2]*=l2;}
  shoulder(P,N,os);
  // The skin between them.
  const ALONG_ARM=.50,deep0=mix(.017,A.deep[0],spread),deep1=mix(.013,A.deep[1],spread),sag=A.sag*(pose.fill??1)*spread*(1-shut),scal=mix(mix(.15,A.scallop,spread),K.scallop,shut),lift=pose.probe?null:lifts(R0),a1=[0,0,0],a2=[0,0,0],a3=[0,0,0],a4=[0,0,0],fl=pose.flutter||0,ft=pose.time||0,gust=pose.wind||0,late=smooth(.30,1,o),toArm=smooth(0,.70,late),toRibs=smooth(.55,1,late),armpit=[0,0,0],rib=WING_BODY.skin.free.map((p,i)=>[0,1,2].map(j=>mix(p[j],WING_BODY.skin.ride[i][j],ride))),bay=.20,bend=.80;
  at(0,.40,armpit,0);{const drop=Math.min(.17,Math.max(0,rib[1][1]+.05-armpit[1]));rib[1][1]-=drop;rib[2][1]-=drop*.72;rib[3][1]-=drop*.30;for(let j=0;j<3;j++)rib[0][j]=mix(armpit[j],rib[1][j],.52);}       // when the arm goes down, the skin's edge beside the knee goes with it
  for(const {q:Q,R,C,top,low,rim} of sheets){
   if(shut>0&&Q<3)for(let c=0;c<C;c++)BELLY[c]=Math.pow(Math.sin(Math.PI*c/(C-1)),.8);
   for(let r=0;r<R;r++)for(let c=0;c<C;c++){
    const u=c/(C-1),v0=r/(R-1),mid=Math.sin(Math.PI*u),edge=Q===3?mix(1,.955,u<.5?1:0):.955;let v;
    if(Q<3){v=v0*(edge-scal*Math.pow(mid,.75));at(1+Q,v,a1,0);at(2+Q,v,a2,0);}
    else if(Q===3){
     const cut=mix(.06*Math.pow(mid,.8),bay*Math.pow(mid,bend),spread);v=v0*(1-cut);at(4,v*.955,a1,0);
     // Open it runs down the arm to the shoulder and on along the ribs, in front of a rider's knee.
     if(v<ALONG_ARM)at(0,mix(2,.40,v/ALONG_ARM),a2,0);else{at(0,.40,a2,0);const q=(v-ALONG_ARM)/(1-ALONG_ARM)*rib.length,i=Math.min(rib.length-1,Math.floor(q)),w=Math.min(1,q-i),p=i?rib[i-1]:a2,e=rib[i];for(let j=0;j<3;j++)a4[j]=mix(p[j],e[j],w);if(toRibs<1)at(0,.40,a2,0);for(let j=0;j<3;j++)a2[j]=mix(a2[j],a4[j],toRibs);a2[0]+=ride*.60*toRibs*(1-toRibs);}   // on its way from the arm to the ribs the hem swings round the rider's knee
     // Shut its edge leaves the arm, lies against pad and croup and ends at the highest fingertip. On its way it stays outside the rider's leg: first up to the arm, then in to the ribs.
     if(toArm<1){if(v<.40)at(0,mix(2,R0.from,v/.40),a3,0);else{const t=(v-.40)/.60,f=t*(TOP-1),i=Math.min(TOP-2,Math.floor(f)),w=f-i;at(0,R0.from,a3,0);at(4,.955,a4,0);for(let j=0;j<3;j++)a3[j]=mix(a3[j],a4[j],t)+laid*mix(R0.top[i][j],R0.top[i+1][j],w);}for(let j=0;j<3;j++)a2[j]=mix(a3[j],a2[j],toArm);}
    }else{v=v0;const s=mix(2.0,.20,v);at(0,s,a1,0);/* straight from shoulder to wrist */const h=mix(.95,.50,spread);for(let k=0;k<3;k++)a2[k]=mix(a1[k],mix(W[k],S[k],v),h*Math.sin(Math.PI*v));}
    const k=(r*C+c)*3;for(let j=0;j<3;j++)grid[k+j]=mix(a1[j],a2[j],u);
    if(Q===3&&toRibs>0)grid[k+1]+=toRibs*.62*u*u*(1-u)*smooth(.74,.96,v0);              // behind the saddle it comes down along the flank, not at right angles to it
    if(shut>0)apart[r*C+c]=Q<3?Math.sqrt((a2[0]-a1[0])**2+(a2[1]-a1[1])**2+(a2[2]-a1[2])**2):0;
    if(pose.probe)pose.probe(Q,r,c,u,v,grid,k);else if(laid>0){const q=lift[Q],i=(r*C+c)*2;grid[k]+=q[i]*laid;grid[k+1]+=q[i+1]*laid;}
   }
   for(let r=0;r<R;r++)for(let c=0;c<C;c++){
    const u=c/(C-1),v=r/(R-1),i=r*C+c,rr=Math.max(1,r)*C,A0=(rr+Math.max(0,c-1))*3,A1=(rr+Math.min(C-1,c+1))*3,B0=((Math.max(1,r)-1)*C+c)*3,B1=(Math.min(R-1,Math.max(1,r)+1)*C+c)*3,ax=grid[A1]-grid[A0],ay=grid[A1+1]-grid[A0+1],az=grid[A1+2]-grid[A0+2],bx=grid[B1]-grid[B0],by=grid[B1+1]-grid[B0+1],bz=grid[B1+2]-grid[B0+2];
    let x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx;const ln=(Math.sqrt(x*x+y*y+z*z)||1)*(Q===4?-1:1);x/=ln;y/=ln;z/=ln;if(!Number.isFinite(x)||Q<5&&x*face1[0]+y*face1[1]+z*face1[2]<-.2&&spread>.5){x=face1[0];y=face1[1];z=face1[2];}
    // Open, the air fills it from below. A soft hem runs along the free edge.
    const mid=Math.sin(Math.PI*u),near=Math.min(1,v*6),dp=mix(deep0,deep1,v),fill=mid*Math.sin(Math.PI*Math.min(1,.12+v*.80))*(Q===3?.80:Q===4?.25:1),loose=shut>0&&Q<3?shut*apart[i]*smooth(.02,.40,v)*(K.fold*BELLY[c]+K.small*mid*Math.cos(TAU*(u*[2.6,2.2,2.4][Q]+.35*v+Q*.3))):0,wave=fl&&Q<4?fl*(Math.sin(ft*9+u*5+Q*1.7-v*5)*v*v*mid*.030+Math.sin(ft*4.3+u*9-Q*2.1+v*3)*v*mid*.018)+(gust&&v>.5?gust*mid*(v-.5)*(v-.5)*4*(Math.sin(ft*19-v*8+u*4+Q*2.3)*.030+Math.sin(ft*12.7-v*5-u*6+Q)*.022):0):0,h=-sag*fill+wave+loose,hem=Q<4?mix(.0060,.0050,fold)*smooth(.88,.975,v)*Math.min(1,mid*4):0,foot=Q===3?smooth(.80,1,u)*late:0,root=foot?.020*foot*smooth(.80,1,u)*smooth(ALONG_ARM-.04,ALONG_ARM+.10,v)*(1-smooth(.84,.985,v)):0,th=((Q===4?.5:1)*dp*(.35+.65*near)*.5+hem)*(1-foot*.85*smooth(.90,1,v))+root,g=i*3,a=(top+i)*3,b=(low+i)*3,X=grid[g]+x*h,Y=grid[g+1]+y*h,Z=grid[g+2]+z*h;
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
 const chartV=v=>v<=ARMV[0]?v:mix(v,ARMV[0]+ARMV[1]*(far(short(ROOT+(v-ARMV[0])/ARMV[1]*(2.12-ROOT)))-far(ROOT))/Math.max(OPEN_ARM,far(short(2.12))-far(ROOT)),slip);
 return {count,armIndex,chartV,index:Uint16Array.from(idx),kind:Float32Array.from(kind),along:Float32Array.from(along),side:Float32Array.from(side),seed:Float32Array.from(seed),chart:Float32Array.from(chart),solve};
}
const ZERO=[0,0,0,0];

/* One moment of flight as numbers for solve(): beat 0..1 is one stroke, down first. A great slow beat: from the glide the
   arm rises until the wing stands almost upright over the rider, then comes down until its tips are below the belly; the
   hand follows the arm and the hind fingers follow the hand. near 0..1: how close the ground is; there the wing stays higher. */
const STROKE={up:[.42,.58,1.40,.92],down:[-.52,-.74,-.86,-.58],late:[0,.32,.72,.98]};
export function leatherWingPose(m,o={}){
 const open=clamp01(m.open||0),amp=(m.amp??.5)*open,ph=(m.beat||0)*TAU,glide=clamp01(m.glide??0),k=amp*(1-glide),near=clamp01(m.near||0),rest=open*(1-k)*Math.sin((m.time||0)*.9)*.035;
 const own=open*(1-clamp01(m.near||0))*clamp01(m.own||0);                                                          // own: seen through the rider's own eyes the wings are held lower and further back, so that sky is left between them
 const A=STROKE.up.map((u,i)=>{const d=mix(STROKE.down[i],u*.18,near);return -own*[.10,.10,.04,.04][i]+k*((u+d)*.5+(u-d)*.5*Math.cos(ph-STROKE.late[i]))+rest*(1+i*.5)+near*open*(1-k)*.12;}),down=Math.sin(ph-.45);
 o.open=open;o.ride=m.ride||0;o.leg=m.leg??1;o.close=k*clamp01(-Math.sin(ph-.35))*.95;o.load=k*clamp01(down);o.fill=mix(1,down>0?1+.55*down:1+1.25*down,k);o.droop=-k*Math.sin(ph-.55);o.reach=k*.20*(.5-.5*Math.cos(ph-.45))-own*.10;o.pitch=-k*.16*Math.sin(ph-.2)+(m.flare||0)*-.30*open;o.flutter=open*(.30+.70*k*clamp01(-down));o.time=m.time||0;o.angles=A;o.tuck=m.tuck||0;
 // The wings take the air again after a trick or a dive: it strikes them from below, the skin fills upward with a jerk and the fingers bend.
 const pull=clamp01(m.pull||0)*open;if(pull>0){o.load*=1-pull;o.fill=mix(o.fill,-1.25,pull);o.droop+=1.25*pull;}
 o.flutter+=open*(.45*(m.dive||0)+1.6*o.tuck*(1-o.tuck)+.5*pull);o.wind=open*(m.dive||0);      // wind: the free edges buzz in the fall, and the hands give to it
 if(o.wind)for(let i=0;i<4;i++)A[i]+=o.wind*(.030+.016*i)*Math.sin((m.time||0)*(2.7+.3*i)-i*.6);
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
  const uvs=new THREE.BufferAttribute(uv,2),arm=[];uvs.setUsage(THREE.DynamicDrawUsage);if(chart)for(let i=0;i<n;i++)if(shape.kind[i]===WING_KIND.hide&&shape.chart[i*2]>=0&&shape.seed[i]<.35)arm.push(i);
  g.setAttribute('position',p);g.setAttribute('normal',nn);g.setAttribute('uv',uvs);g.setAttribute('dhPart',new THREE.BufferAttribute(part,4));g.setIndex(new THREE.BufferAttribute(shape.index,1));
  g.boundingSphere=new THREE.Sphere(new THREE.Vector3(1.9,2.0,-.4),5.0);g.boundingBox=new THREE.Box3(new THREE.Vector3(-1,-2.4,-3.4),new THREE.Vector3(5.2,6.6,2.4));return {shape,g,p,n:nn,uv:uvs,arm,slid:-1};
 };
 for(const sgn of [1,-1]){const m=new THREE.Mesh(new THREE.BufferGeometry(),material);m.name=name+(sgn>0?'Left':'Right');m.scale.x=sgn;m.castShadow=m.receiveShadow=true;m.userData.sgn=sgn;m.userData.dragonWing=true;group.add(m);pair.push(m);}
 /* In a trick one wing goes a touch before the other: the later one shows what both were doing `lag` seconds ago. */
 let past=[],later=null,oldest=0;const laters=new Map();                                  // for each of the wing's shape lists a second copy, made once
 function behind(m){
  const c=current,lag=m.lag||0,mesh=pair[(m.late||1)>0?0:1];
  if(!(lag>.002)){if(past.length){past.length=0;for(const q of pair)q.geometry=c.g;}return;}
  if(later?.of!==c){later=laters.get(c);if(!later){const g=new THREE.BufferGeometry(),n=c.p.count*3,own=()=>{const a=new THREE.BufferAttribute(new Float32Array(n),3);a.setUsage(THREE.DynamicDrawUsage);return a;};for(const k of ['uv','dhPart'])g.setAttribute(k,c.g.attributes[k]);g.setAttribute('position',own());g.setAttribute('normal',own());g.setIndex(c.g.index);g.boundingSphere=c.g.boundingSphere;g.boundingBox=c.g.boundingBox;later={of:c,g,store:Array.from({length:8},()=>({t:0,p:new Float32Array(n),n:new Float32Array(n)}))};laters.set(c,later);}past.length=0;oldest=0;}
  if(!past.length||m.time-past.at(-1).t>.0085){const e=past.length<8?later.store[(oldest+past.length)%8]:(oldest=(oldest+1)%8,past.shift());e.t=m.time;e.p.set(c.p.array);e.n.set(c.n.array);past.push(e);}
  let i=past.length-1;const t=m.time-lag;while(i>0&&past[i].t>t)i--;const a=past[i],b=past[Math.min(past.length-1,i+1)],u=b.t>a.t?clamp01((t-a.t)/(b.t-a.t)):0,P=later.g.attributes.position,N=later.g.attributes.normal,x=P.array,y=N.array,ap=a.p,bp=b.p,an=a.n,bn=b.n;
  for(let k=0;k<x.length;k++){x[k]=ap[k]+(bp[k]-ap[k])*u;y[k]=an[k]+(bn[k]-an[k])*u;}P.needsUpdate=N.needsUpdate=true;if(mesh.geometry!==later.g){for(const q of pair)q.geometry=c.g;mesh.geometry=later.g;}
 }
 const pose={},last={},KEYS=['open','beat','amp','glide','flare','ride','leg','near','own','tuck'];let stale=true;
 function use(detail){if(detail===level&&current)return;level=detail;current=levels[detail]||(levels[detail]=make(detail));for(const m of pair)m.geometry=current.g;stale=true;}
 // The scales of the arm slide with it while it folds; nothing to do while it stays spread.
 function slide(){const c=current,s=clamp01(pose.open||0)*4+(pose.ride||0)*(1+.5*(pose.leg||0));if(!c.arm.length||Math.abs(s-c.slid)<1e-3)return;c.slid=s;const C=c.shape.chart,u=c.uv.array;for(const i of c.arm){const a=C[i*2],b=c.shape.chartV(C[i*2+1]);u[i*2]=chart[0]+chart[1]*a+chart[2]*b;u[i*2+1]=chart[3]+chart[4]*a+chart[5]*b;}c.uv.needsUpdate=true;}
 use('near');
 return {group,pair,pose,use,get level(){return level;},get info(){return pose.info;},
  /* m: open, beat, amp, glide, flare, ride (a saddle or a rider), leg (a rider), own (the rider's own eyes), time; in tricks and dives also tuck, pull, dive, and lag and late (which wing) */
  update(m){if(disposed)return false;let moved=stale;for(const k of KEYS)if(Math.abs((m[k]||0)-(last[k]??-9))>(k==='beat'&&!(m.open>.02)?2:.0015)){moved=true;break;}
   if(!moved&&!(m.open>.05))return false;for(const k of KEYS)last[k]=m[k]||0;leatherWingPose(m,pose);pose.info=current.shape.solve(pose,current.p.array,current.n.array);current.p.needsUpdate=current.n.needsUpdate=true;stale=false;slide();behind(m);return true;},
  get triangles(){return current.shape.index.length/3*2;},
  dispose(){if(disposed)return;disposed=true;group.removeFromParent();for(const l of laters.values())l.g.dispose();laters.clear();for(const l of Object.values(levels))l.g.dispose();}};
}
