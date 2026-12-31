/* Feathered wings for the winged horses, built and folded like a bird's.
 *
 * Laid out like a bird's: humerus, forearm and hand; ten primaries on the hand, fourteen secondaries on the
 * forearm, tertials at the elbow, and over their roots the greater, median and lesser coverts, the marginals that
 * turn round the leading edge and a lining below. Down round the shoulder muscle carries the plumage out of the
 * horse's coat.
 *
 * Shut, the arm is a Z: back from the withers to an elbow behind the saddle, forward and down again to the wrist
 * beside the chest, and from there the hand and all the long feathers sweep back past the tail. The rows show in
 * steps, tiny scales on the arm and then longer and longer coverts. With somebody in the saddle the same Z stands off
 * round the leg and hangs outside it like a cloak (`ride`).
 *
 * The arm is a smooth curve of 43 stations and every feather hangs on it by one number, s: 0 the shoulder, 1 the
 * elbow, 2 the wrist, 3 the fingertip. A pose is three bones, blended at their joints: the wing opens like a hinge at
 * shoulder, elbow and wrist. Shut, each long feather aims at its own place on the outline (REACH); open, it keeps its
 * angle in the plane of the wing.
 *
 * Every feather is one instance of two small meshes, so a pair of wings is four draw calls. Both wings share one
 * set of instances; the left pivot is mirrored. */
const D2R=Math.PI/180,TAU=Math.PI*2;
const clamp01=v=>v<0?0:v>1?1:v,smooth=(a,b,x)=>{const t=clamp01((x-a)/(b-a));return t*t*(3-2*t);},mix=(a,b,t)=>a+(b-a)*t;
/* a gentle curve through [x,y] points */
const through=pts=>x=>{if(x<=pts[0][0])return pts[0][1];for(let i=1;i<pts.length;i++)if(x<=pts[i][0]){const a=pts[i-1],b=pts[i];return mix(a[1],b[1],smooth(0,1,(x-a[0])/(b[0]-a[0]))*.45+(x-a[0])/(b[0]-a[0])*.55);}return pts[pts.length-1][1];};

/* ---- one feather ------------------------------------------------------------------------------ */
/* Half width of the vane at t (0 quill, 1 tip). +1 is the narrow vane that cuts the air, -1 the broad one behind
   the shaft, which the next feather in covers. Every feather can take two outlines and anything between them: slim,
   with one long taper into a point like the head of a lance, as the long ones show it in a shut wing; and full nearly
   to the end, which is round, as they lie side by side in an open one. */
function vane(t,side,covert,full){
 const taper=(from,p,q)=>t>from?Math.pow(Math.max(0,1-Math.pow((t-from)/(1-from),p)),q):1;
 if(covert)return smooth(-.34,.40,t)*(full?taper(.52,2.5,.60):taper(.42,2.1,.80))*.53;
 return (.10+.90*smooth(.015,.22,t))*(full?taper(.60,2.4,.60):side>0?taper(.36,1.9,.90):taper(.38,1.85,.90))*(side>0?.36:.64);
}
function featherShape(THREE,seg,narrow,broad,covert){
 const pos=[],uv=[],edge=[],idx=[],n=narrow+broad+1;                         // edge: 0 on the shaft, 1 on the outline; and how much of the full width the slim outline has there
 for(let i=0;i<seg;i++){
  // Spend the rows where the outline turns, toward the tip.
  const u=i/seg,t=1-Math.pow(1-u,covert?2:2.1);
  for(let j=-broad;j<=narrow;j++){
   const side=j<0?-1:1,f=j<0?-j/broad:j/narrow,w=f*vane(t,side,covert,1);
   // Both vanes fall away from the shaft, the narrow one more steeply.
   pos.push(t,.03-(covert?.15:side>0?.26:.22)*Math.pow(w,1.4),side*w);
   uv.push((covert?.75:.25)-side*w*.24/.62,.006+t*.988);edge.push(f,vane(t,side,covert,0)/vane(t,side,covert,1));
  }
 }
 pos.push(1,.03,0);uv.push(covert?.75:.25,.994);edge.push(.75,1);                             // the tip is one point
 for(let i=0;i<seg;i++)for(let j=0;j<n-1;j++){const a=i*n+j,b=a+n;if(i===seg-1)idx.push(a,a+1,seg*n);else idx.push(a,a+1,b,a+1,b+1,b);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('fwEdge',new THREE.Float32BufferAttribute(edge,2));g.setIndex(idx);g.computeVertexNormals();return g;
}

/* ---- the arm ----------------------------------------------------------------------------------- */
/* In the wing's own frame: x out from the horse, y up, z forward. at: shoulder, elbow, wrist and fingertip; up: which
   way the upper face of the wing looks at humerus, forearm and hand.
   Shut, the arm is a Z as in every bird: back along the saddle to the elbow, forward and down again to the wrist
   beside the chest, and back once more along the lower edge. */
const POSES={
 open:{at:[[0,.03,.04],[.61,.20,-.07],[1.355,.335,.17],[1.82,.31,.03]],up:[[-.30,1,-.10],[-.14,1,-.10],[.02,1,-.06]]},
 fold:{at:[[0.011,0.02,-0.02],[0.176,-0.057,-0.709],[0.212,-0.297,0.124],[0.284,-0.356,-0.274]],up:[[1,.90,.15],[1,.24,0],[1,.10,.22]]},
 // Somebody in the saddle: the elbow goes out in front of the knee, and the rest hangs outside the leg like a cloak.
 ride:{at:[[0,-.015,.075],[.298,-.138,-.224],[.294,-.360,.208],[.312,-.437,-.20]],up:[[.62,.76,.25],[1,.30,-.10],[1,-.28,-.10]]},
 // Drawn in while he flies, for a trick and half way for a dive, like a falcon's: the elbow out before the rider's knee, the
 // wrist forward beside the breast, and the hand laid back along the flank with every long feather streaming over the croup.
 air:{at:[[0,.03,.055],[.385,.045,-.10],[.440,-.045,.40],[.415,-.150,-.09]],up:[[.25,1,-.10],[1,.62,0],[1,.40,0]]},
};
for(const p of Object.values(POSES)){p.root=p.at[0];p.bone=[0,1,2].map(i=>p.at[i+1].map((v,k)=>v-p.at[i][k]));p.len=p.bone.map(b=>Math.hypot(...b));}
const NS=43,WAVE=[0,.34,.80];                         // stations; how far each bone trails the shoulder in a beat
/* With somebody in the saddle a raised wing would stand between her and everybody who looks on. So there it goes up and
   back, past her shoulder, and only then out: back, how far the arm leans back at the top (radians), open while it unfolds;
   keep, how much of that the feathers make good, so that they go on streaming straight back; low, how much lower the
   top of the stroke is; quick, how fast it is passed; settle, how flat the wings are brought in after the landing; lift, how high forearm and
   hand are carried over her knee, below and at the top of the stroke; clear, how much the feathers at the shoulder are
   raised over her thigh while the arm leans back, and tuck, how far they are drawn in then and on the way down. */
export const RIDDEN_STROKE={back:[.80,.90,.90],open:.55,keep:.80,low:[.14,.26,.22],quick:.42,settle:.45,lift:[.20,.08],clear:.16,tuck:.97};
function quatOf(b,up){                                  // x: along the bone, y: the upper face
 let [bx,by,bz]=b;let l=Math.hypot(bx,by,bz);bx/=l;by/=l;bz/=l;let [nx,ny,nz]=up;const k=nx*bx+ny*by+nz*bz;nx-=k*bx;ny-=k*by;nz-=k*bz;l=Math.hypot(nx,ny,nz);nx/=l;ny/=l;nz/=l;
 const zx=by*nz-bz*ny,zy=bz*nx-bx*nz,zz=bx*ny-by*nx,tr=bx+ny+zz;let q;
 if(tr>0){const s=Math.sqrt(tr+1)*2;q=[(nz-zy)/s,(zx-bz)/s,(by-nx)/s,s/4];}
 else if(bx>ny&&bx>zz){const s=Math.sqrt(1+bx-ny-zz)*2;q=[s/4,(nx+by)/s,(zx+bz)/s,(nz-zy)/s];}
 else if(ny>zz){const s=Math.sqrt(1+ny-bx-zz)*2;q=[(nx+by)/s,s/4,(zy+nz)/s,(zx-bz)/s];}
 else{const s=Math.sqrt(1+zz-bx-ny)*2;q=[(zx+bz)/s,(zy+nz)/s,s/4,(by-nx)/s];}
 return q;
}
function slerp(o,a,b,t){let d=a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3],s=1;if(d<0){d=-d;s=-1;}let u=1-t,v=t;if(d<.9995){const h=Math.acos(d),k=1/Math.sin(h);u=Math.sin(u*h)*k;v=Math.sin(v*h)*k;}v*=s;
 const x=a[0]*u+b[0]*v,y=a[1]*u+b[1]*v,z=a[2]*u+b[2]*v,w=a[3]*u+b[3]*v,l=1/Math.sqrt(x*x+y*y+z*z+w*w);o[0]=x*l;o[1]=y*l;o[2]=z*l;o[3]=w*l;return o;}
function mul(o,a,b){const ax=a[0],ay=a[1],az=a[2],aw=a[3],bx=b[0],by=b[1],bz=b[2],bw=b[3];o[0]=aw*bx+ax*bw+ay*bz-az*by;o[1]=aw*by-ax*bz+ay*bw+az*bx;o[2]=aw*bz+ax*by-ay*bx+az*bw;o[3]=aw*bw-ax*bx-ay*by-az*bz;return o;}
const turn=(o,x,y,z,a)=>{const s=Math.sin(a*.5);o[0]=x*s;o[1]=y*s;o[2]=z*s;o[3]=Math.cos(a*.5);return o;};
/* q: how each bone is turned; j: the same as joints, the shoulder and then elbow and wrist each against the bone before.
   Poses are blended joint by joint, so the wing opens at its hinges: the Z unfolds in its own plane. */
const POSE=Object.fromEntries(Object.entries(POSES).map(([k,p])=>{const q=p.bone.map((b,i)=>quatOf(b,p.up[i])),back=a=>[-a[0],-a[1],-a[2],a[3]];return [k,{root:p.root,len:p.len,q,j:[q[0],mul([],back(q[0]),q[1]),mul([],back(q[1]),q[2])]}];}));
/* The three bones, bent into one smooth curve with a frame at every station: pos, bone and face directions. */
const STATION=9;                                        // px py pz  bx by bz  nx ny nz
function arm(out,root,len,q,open=0){
 const H=.30+.18*open,c1=.25-.13*open,c2=.24*open,c0=.5-.22*open;             // spread, the bend at elbow and wrist is wider and rounder
 const J=arm.J||(arm.J=new Float64Array(12)),B=arm.B||(arm.B=new Float64Array(9)),r=arm.r||(arm.r=[0,0,0,1]);
 J[0]=root[0];J[1]=root[1];J[2]=root[2];
 for(let i=0;i<3;i++){const [x,y,z,w]=q[i];B[i*3]=1-2*(y*y+z*z);B[i*3+1]=2*(x*y+z*w);B[i*3+2]=2*(x*z-y*w);for(let k=0;k<3;k++)J[i*3+3+k]=J[i*3+k]+B[i*3+k]*len[i];}
 const at=(s,k)=>{const i=s<1?0:s<2?1:2;return J[i*3+k]+B[i*3+k]*len[i]*(s-i);};
 for(let n=0;n<NS;n++){
  const s=n*3/(NS-1),o=n*STATION;
  for(let k=0;k<3;k++)out[o+k]=(at(s-H,k)+at(s+H,k))*c1+(open?(at(s-H/2,k)+at(s+H/2,k))*c2:0)+at(s,k)*c0;
  if(s<=.55)slerp(r,q[0],q[0],0);else if(s<1.45)slerp(r,q[0],q[1],smooth(.55,1.45,s));else if(s<1.55)slerp(r,q[1],q[1],0);else if(s<2.45)slerp(r,q[1],q[2],smooth(1.55,2.45,s));else slerp(r,q[2],q[2],0);
  const x=r[0],y=r[1],z=r[2],w=r[3];
  out[o+3]=1-2*(y*y+z*z);out[o+4]=2*(x*y+z*w);out[o+5]=2*(x*z-y*w);
  out[o+6]=2*(x*y-z*w);out[o+7]=1-2*(x*x+z*z);out[o+8]=2*(y*z+x*w);
 }
 return out;
}

/* ---- the plumage ------------------------------------------------------------------------------- */
/* Shut, every long feather has a place to reach, given on the pegasus in metres (out, up, forward): ten tips on one
   sweeping line from above the croup round to the belly, and a second, shorter step of them in the middle. */
const METRES=([x,y,z])=>[(x-.168)/1.105,(y-1.488)/1.105,(z-.363)/1.105];
const REACH={
 fold:{tips:[[.10,1.49,-1.45],[.095,1.42,-1.57],[.09,1.345,-1.68],[.086,1.27,-1.775],[.084,1.19,-1.865],[.086,1.11,-1.78],[.092,1.03,-1.695],[.10,.95,-1.61],[.118,.867,-1.524]],
  mid:[[.335,1.32,-.98],[.38,1.02,-.70]],covert:[[0,-2],[.7,-2],[1,-3],[1.25,-4],[1.5,-6],[2,-8],[2.3,-7],[3,-6]]},
 ride:{tips:[[.10,1.48,-1.46],[.095,1.405,-1.59],[.09,1.325,-1.70],[.086,1.24,-1.785],[.084,1.155,-1.875],[.088,1.07,-1.79],[.096,.985,-1.705],[.106,.905,-1.62],[.125,.822,-1.534]],
  mid:[[.35,1.27,-1.12],[.42,.92,-.72]],covert:[[0,8],[.7,8],[1,6],[1.25,3],[1.5,-1],[2,-10],[2.3,-9],[3,-8]]},
};
const SHUT={chord:.78,lift:1.10,sink:.014,deep:.0035,lining:0,press:{fold:-.02,ride:.12}};   // how close to the bone everything lies in a shut wing; press: how firmly the big coverts lie on the long feathers
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{const l=Math.hypot(...a);return a.map(v=>v/l);};
/* How a long feather is bent in a shut wing: in toward the horse, and in its own plane back into the fan, the high ones
   down and the low ones up. up: how steeply it rises. */
const LAY=.045,HUG=[.135,.10],CLOSE=[.045,.020];
const shutBend=(r,up,ride)=>{const high=smooth(-.15,.55,up)*2-1;return [r.flex-mix(HUG[0],HUG[1],ride)*r.hug,(high>0?CLOSE[0]:CLOSE[1])*high+.02*r.j2];};
function plumage(){
 const st={};for(const k of Object.keys(POSE))st[k]=arm(new Float32Array(NS*STATION),POSE[k].root,POSE[k].len,POSE[k].q);
 const frameAt=(k,s)=>{const f=Math.min(2.999,Math.max(0,s))/3*(NS-1),i=Math.floor(f),u=f-i,a=st[k],[px,py,pz,bx,by,bz,nx,ny,nz]=[0,1,2,3,4,5,6,7,8].map(j=>mix(a[i*STATION+j],a[(i+1)*STATION+j],u));return {p:[px,py,pz],b:[bx,by,bz],n:[nx,ny,nz],t:[ny*bz-nz*by,nz*bx-nx*bz,nx*by-ny*bx]};};
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],tables=Object.fromEntries(Object.entries(REACH).map(([k,r])=>[k,{covert:through(r.covert),tips:r.tips.map(METRES),mid:r.mid.map(METRES)}]));
 // How steeply the arm itself runs there, seen from the side, going toward the tail; smoothly round both corners.
 const steep=Object.fromEntries(Object.entries(POSES).map(([k,p])=>[k,p.bone.map(b=>Math.atan2(b[2]>0?-b[1]:b[1],Math.abs(b[2]))/D2R)]));
 const slope=(k,s)=>{const [a,b,c]=steep[k];return mix(mix(a,b,smooth(.70,1.20,s)),c,smooth(1.62,2.20,s));};
 /* One feather in a shut wing: its angle in the plane of the wing there, how far it leaves that plane, how far it is
    drawn out along itself, and its length. */
 function shut(r,k){
  const f=frameAt(k,r.s),T=tables[k],ch=-r.chord*SHUT.chord*r.flat,li=r.lift*SHUT.lift*r.flat-(r.kind?r.under?SHUT.lining:0:SHUT.sink+SHUT.deep*r.deep),root=[0,1,2].map(n=>f.p[n]+f.t[n]*ch+f.n[n]*li);
  let d,slide=0,long=r.lenF??1,out=0;
  if(r.tip!==undefined||r.mid!==undefined){
   const list=r.mid!==undefined?T.mid:T.tips,at=r.mid!==undefined?r.mid:r.tip,i=Math.min(list.length-2,Math.floor(at)),to=list[i].map((v,n)=>mix(v,list[i+1][n],at-i));
   // It is bent when it lies there, so it aims beside its place by as much as the bend carries the tip.
   let far=0;const goal=[...to],grown=r.len*(1+r.j*.03)*(1+r.j*.05),own=grown*(r.s<2?1.9:1.12);for(let n=0;n<6;n++){d=goal.map((v,q)=>v-root[q]);far=Math.hypot(...d);d=d.map(v=>v/far);const full=Math.min(far*(r.reach??1),own),[over,curve]=shutBend(r,Math.atan2(d[1],Math.hypot(d[0],d[2])),k==='ride'?1:0),c=Math.cos(r.rho+(k==='ride'?.12:0)),q=Math.sin(r.rho+(k==='ride'?.12:0));
    const w=unit(cross(d,f.n)),up=cross(w,d);for(let q2=0;q2<3;q2++)goal[q2]=to[q2]-(full*over)*(up[q2]*c-w[q2]*q)-(full*curve-r.sick*r.len)*(w[q2]*c+up[q2]*q);}
   far*=r.reach??1;if(far>own){slide=far-own;long=own/grown;}else long=far/grown;
  }else{
   const up=(mix(slope(k,r.s),T.covert(r.s),r.c)+r.fan)*D2R,y=Math.sin(up),z=-Math.cos(up);d=[mix(-(y*f.n[1]+z*f.n[2])/Math.max(.35,f.n[0]),-.025,smooth(.35,.95,r.s)*(1-smooth(1.1,1.5,r.s))),y,z];d[0]=mix(d[0],-.02,Math.max(smooth(1.5,2.3,r.s)*smooth(.35,.9,r.c),smooth(1.95,2.4,r.s)));let l=Math.hypot(...d);d=d.map(v=>v/l);
   // Over the rider's knee the feathers of the upper arm lie along it, like the ones on the shoulder, and only turn back at the elbow.
   if(k==='ride'&&!r.under){const w=.86*smooth(1.12,.70,r.s);d=d.map((v,n)=>mix(v,f.b[n],w));l=Math.hypot(...d);d=d.map(v=>v/l);}out=r.op-(r.under?0:SHUT.press[k]*smooth(.70,.96,r.c)*smooth(.9,1.3,r.s));slide=(r.draw||0)*smooth(1.15,1.75,r.s);long*=(1+slide)*(1+1.3*r.grow)*(1-.92*r.gone);
   // Nobody sees the lining between wing and flank, and there is no room for it.
   if(k==='fold'&&(r.row===8||r.row===9)||r.row>10)long*=.03;
   if(r.row===10)long*=1-.94*smooth(1.6,2.0,r.s);
  }
  let t=dot(d,f.t);const b=dot(d,f.b);
  // Where a covert lies along the arm and not across it, its tip rests on the root of the next, as it does on a roof.
  if(r.kind){const l=Math.hypot(t,b),ca=Math.max(0,t/l),sa=Math.abs(b/l),rise=(r.under?-.03:mix(.075,.018*smooth(1.8,2.15,r.s),smooth(.5,.9,r.c)))*sa,wr=Math.min(1.25,r.wrap),h=Math.hypot(1,wr);out=out*mix(ca,1,smooth(.7,.9,r.c)*smooth(2.15,1.8,r.s))+rise/h;t-=rise*wr/h*l;}
  return {a:Math.atan2(b,t)+(r.kind?r.j*(6+4*r.ruff)*D2R:0),op:dot(d,f.n)/Math.hypot(t,b)+out,slide,long,up:Math.atan2(d[1],Math.hypot(d[0],d[2]))};
 }
 // Where the feathers point when the wing is open: degrees out from straight back.
 /* One feather of a wing drawn in for a trick or a dive. They slide over each other and all stream back: those of the arm
    lie on top, those of the hand spread a little below them, so that the wing stays a broad blade along his side. The
    small ones still lean out over the bone they grow on. */
 function drawn(r){
  const f=frameAt('air',r.s),out=r.s>=2?mix(-.03,-.10,r.s-2):r.s>=1?mix(.05,-.03,r.s-1):mix(r.kind?1.25:.62,.05,smooth(.1,1.05,r.s)),down=r.s<1?.04:r.s<2?mix(.04,-.11,r.s-1):mix(-.11,-.36,r.s-2),back=unit([out,down,-1]),w=r.kind?mix(.50,.97,smooth(.05,.95,r.c)):1,d=unit(back.map((v,n)=>mix(f.t[n],v,w))),t=dot(d,f.t),b=dot(d,f.b);
  return {a:Math.atan2(b,t)+r.j*(r.kind?7:2)*D2R,op:dot(d,f.n)/Math.max(.3,Math.hypot(t,b))+r.opO,long:r.lenO+(1-r.lenO)*.8};
 }
 const OPEN=through([[0,0],[1,4],[2,13],[2.25,24],[2.6,46],[3,75]]);
 const rows=[];let k=0;
 const add=(kind,s,o)=>{
  const j=((k*2654435761)%997)/997-.5,j2=((k++*1597334677)%991)/991-.5,c=o.c??1,bo=frameAt('open',s).b,jit=o.ahead?j*2:kind?j*7:j*1.6;
  const r={kind,s,j,j2,c,chord:0,lift:0,len:.3,wid:.1,op:0,wrap:0,under:0,rho:.10,flex:0,load:0,sick:0,emarg:0,open:0,late:0,span:s/3,shade:1,lod:0,row:0,deep:0,body:0,ruff:0,flat:1,grow:0,gone:0,wide:1,bare:1,hug:1,ahead:0,turn:0,slim:.14*smooth(.12,.55,s)*(1-smooth(.90,1.30,s)),v:0,th:0,fluff:0,full:kind?[0,.5]:[0,1],lenO:1,opO:o.op??0,low:0,curl:0,fan:0,
   aO:(OPEN(s)*(kind?mix(.55,1,c):1)-Math.atan2(bo[2],bo[0])/D2R+jit+(o.aim||0)+(kind?30*smooth(.75,.18,s)*smooth(1.1,.6,c):0))*D2R,...o};
  // In a shut wing the hand lies hidden under the coverts: past the wrist the small scales flatten and draw out into
  // coverts themselves, so that all of them fan from the wrist and the lower edge is one line.
  if(kind&&!r.body){const past=smooth(2.0,2.42,s),small=smooth(.88,.45,c),bend=smooth(.50,.85,s)*smooth(1.30,1.04,s);r.flat=1-.62*past*(r.under?.6:1)-.45*bend;r.grow=r.under||c<.3?0:Math.max(past,.9*bend)*small;r.gone=r.under||c>=.3?0:past;r.wide=(1+.30*r.grow+(r.row===7?.35:0))*(1-.8*r.gone)*(r.row>10?.05:1);
   // There they are slim and pointed like the long ones they lie on, and bend in to the flank with them.
   if(!r.under){r.curl=.13*past*r.len;r.fan=past*smooth(.7,.95,c)*mix(9,-1,clamp01(s-2));if(r.row<6)r.full=[mix(r.full[0],-.55,past),r.full[1]];}if(r.row===8||r.row===9)r.bare=.05;if(r.row===10)r.wide*=1-.95*smooth(1.6,2.0,s);
   // Next to the shoulder the smallest row of the lining is short, or its tips come out between the long ones as white dashes.
   if(r.row===10)r.lenO*=mix(.40,1,smooth(1.3,2.5,s));}
  if(!r.body){r.F=shut(r,'fold');r.R=shut(r,'ride');r.A=drawn(r);r.up=r.F.up;}rows.push(r);
 };
 // Flight feathers: ten on the hand, fourteen on the forearm, seven at the elbow. Shut, ten of them make the outline
 // and the others lie a step shorter between; the outer ones of the forearm make the step in the middle.
 const PLEN=[1.16,1.215,1.27,1.32,1.37,1.41,1.43,1.415,1.34,1.20],
  // Open, the wing is deepest at the body and narrows all the way to the tip: how long each is then.
  POPEN=[.83,.90,.98,1.07,1.17,1.27,1.35,1.38,1.33,1.20],PTIP=[3,3.5,4,4.5,5,5.5,6,6.5,7,8];
 for(let i=0;i<10;i++){const u=i/9,out=smooth(.25,1,u),behind=PTIP[i]%1;add(0,2.05+.92*Math.pow(u,.96),{tip:PTIP[i],reach:behind?.87:1,len:PLEN[i],wid:.240-.034*u,chord:-.015,lift:-.016-.0038*i,op:-.050+.030*smooth(0,.55,u),rho:.18,flex:-.075,load:.10+.13*out,sick:.050+.060*out,emarg:smooth(.30,.62,u),open:.40,deep:i,turn:.26+.24*out,full:[0,.85-.35*u],lenO:POPEN[i]/PLEN[i],late:.10*u,span:.62+.38*u,shade:1});}
 for(let i=0;i<14;i++){const u=i/13;add(0,1.02+.98*u,{...(i<6?{tip:i/2,reach:i%2?.87:1,hug:i?i<4?1.25:1:.75}:{mid:(i-6)/7,reach:[1,.92,1.04,.95,1.03,.90,1.02,.96][i-6]}),len:.78+.36*u,wid:.222,chord:-.015,lift:.004-.0012*i,op:-.03,rho:.18,flex:-.070,load:.06,sick:.035,open:.42,turn:.05,lenO:(.87-.05*u)*(1+.045*(((i*7)%5)/2-1))/(.78+.36*u),span:.34+.28*u,shade:.985});}
 for(let i=0;i<7;i++){const u=i/6;add(0,.36+.60*u,{hug:.12,lenF:mix(.42,.60,u),len:.56+.19*u,wid:.196,chord:-.01,lift:.020-.0022*i,op:-.03,rho:.18,flex:-.06,load:.03,sick:.03,open:.20,lenO:(.60+.27*Math.sin(Math.min(1,u*1.25)*1.571))/(.56+.19*u),span:.12+.2*u,shade:.97});}
 // Coverts, row upon row, each shorter and nearer the leading edge.
 // The small ones stand closer round the corners of elbow and wrist, where a shut wing turns; and every second one of
 // the big rows draws back a little when it is shut, so that the rest can be seen for what they are.
 const crowd=s=>1+1.3*Math.exp(-(((s-2.02)/.20)**2))+.5*Math.exp(-(((s-1)/.18)**2));
 let row=0;const cover=(n,s0,s1,o,len)=>{const at=row++,step=(s1-s0)/400,tight=o.under?0:smooth(.95,.55,o.c);let all=0;for(let q=0;q<400;q++)all+=mix(1,crowd(s0+(q+.5)*step),tight);
  let q=0,sum=0;for(let i=0;i<n;i++){const want=(i+.5)/n*all;while(q<400){const w=mix(1,crowd(s0+(q+.5)*step),tight);if(sum+w>want)break;sum+=w;q++;}const s=s0+(q+.5)*step,elbow=Math.exp(-(((s-1)/.22)**2)),thin=1-.75*smooth(2.35,2.95,s),body=mix(1.32,.74,smooth(.4,2.9,s));   // the hand runs out to a point
   add(1,s,{...o,chord:o.chord>0?o.chord*thin:o.chord,lift:o.lift*mix(thin,1,.35)*body-(o.sag||0)*smooth(1.35,2.35,s),wid:o.wid*mix(thin,1,.55),len:len(s)*(1+.30*(o.ruff||0)*(((i*7919)%101)/101-.5)),lenF:(o.lenF??1)*(1+.35*elbow*smooth(.5,.8,o.c))*(o.c>.7&&!o.under&&i%2?.74:1),lod:i%2,span:s/3,row:at});}};
 const tipward=(a,b,c)=>through([[0,a],[1.2,b],[2,b],[3,c]]);
 cover(28,.30,2.95,{draw:.24,wid:.176,chord:-.012,lift:.026,op:-.040,c:.96,emarg:.8,rho:.13,flex:-.09,load:.03,shade:1},through([[0,.40],[1.2,.50],[2,.62],[2.6,.64],[3,.48]]));
 cover(32,.27,2.94,{draw:.12,wid:.140,chord:.004,lift:.046,op:-.055,c:.90,emarg:.6,rho:.125,flex:-.095,shade:1},through([[0,.30],[1.2,.36],[2,.45],[2.6,.45],[3,.34]]));
 cover(39,.24,2.93,{draw:.04,wid:.104,chord:.021,lift:.063,op:-.070,c:.80,emarg:.3,rho:.12,flex:-.10,shade:1},through([[0,.205],[1.2,.240],[2,.30],[2.6,.29],[3,.21]]));
 cover(46,.21,2.92,{wid:.082,chord:.039,lift:.073,op:-.085,c:.62,rho:.11,flex:-.11,shade:.985},through([[0,.145],[1.2,.160],[2,.195],[2.6,.180],[3,.13]]));
 cover(50,.19,2.91,{wid:.068,chord:.058,lift:.073,op:-.06,c:.42,rho:.09,flex:-.12,shade:.97},tipward(.088,.102,.080));
 cover(56,.18,2.90,{wid:.059,chord:.076,lift:.061,op:.02,c:.24,rho:.07,flex:-.13,wrap:.35,shade:.955},tipward(.068,.076,.062));
 // The marginals turn over the leading edge, which gives the wing its rounded front.
 cover(64,.17,2.89,{wid:.066,chord:.091,lift:.036,op:.07,c:.10,wrap:.95,rho:.05,flex:-.13,ruff:1,shade:.98},tipward(.072,.076,.062));
 cover(58,.17,2.88,{wid:.088,chord:.093,lift:.002,op:-.04,c:.05,wrap:2.0,rho:.05,flex:-.10,ruff:1,shade:1.0},tipward(.092,.100,.072));
 // The lining underneath, longest first.
 cover(22,.32,2.92,{wid:.158,chord:.020,lift:-.032,sag:.050,ruff:.55,op:.045,opO:-.045,low:.020,c:.92,under:1,lenF:.75,rho:-.08,flex:.05,shade:1.06},tipward(.36,.43,.33));
 cover(27,.26,2.90,{wid:.120,chord:.062,lift:-.034,sag:.044,ruff:.5,op:.020,opO:-.010,low:.012,c:.65,under:1,lenF:.85,rho:-.07,flex:.06,shade:1.02},tipward(.225,.245,.17));
 cover(27,.20,2.88,{wid:.100,chord:.080,lift:-.018,sag:.030,op:-.20,opO:-.09,low:.024,c:.30,under:1,ruff:.6,rho:-.05,flex:.06,shade:1.0},tipward(.135,.145,.095));
 k+=20;                                        // (a row that once stood here; the chance in what follows stays as it was)
 // Alula: the little thumb on the wrist.
 for(let i=0;i<4;i++)add(1,2.03+.035*i,{len:.25-.032*i,wid:.046-.003*i,chord:.056+.007*i,lift:.045+.004*i,c:.25,aim:16+5*i,rho:.05,flex:-.08,shade:.99});
 // Past the fingertip small feathers go on along the first long one, above and below, so that the front edge is never
 // bare. (late: they are gone before the wing folds, or they would peep out along its lower edge like loose petals.)
 for(let i=0;i<10;i++){const u=(i>>1)/4,low=i%2;add(1,2.97,{ahead:.01+.47*u,len:.33-.10*u,wid:mix(.078,.044,u),chord:low?mix(.050,.044,u):mix(.036,.030,u),lift:low?-.006:.006,op:low?-.02:.02,c:1,under:low,lenF:.03,rho:low?-.10:.10,flex:0,row:12,late:.55,shade:.985});}
 // The shoulder: rows of down round the muscle that carries the arm.
 for(let v=0;v<SLEEVE.rows;v++)for(let i=0;i<SLEEVE.round;i++){
  const u=v/(SLEEVE.rows-1),h=Math.sin(v*12.9898+i*78.233)*43758.5453,a=h-Math.floor(h)-.5,b=h*7.13-Math.floor(h*7.13)-.5;
  add(1,.05,{body:1,v:u+(v?a*.13:0),th:(i+(v%2)*.5+b*.45)/SLEEVE.round*TAU,len:mix(.125,.110,u),wid:mix(.056,.046,u),lift:0,lenF:1,c:0,rho:.13,flex:-.05,fluff:1-u,span:-1+.42*u,shade:1,lod:(i+v)%2,row:-1});
 }
 // From far off half the small feathers will do, so those come first; and first among them the few big rows whose
 // shadow is the shadow of them all.
 const flight=rows.filter(r=>!r.kind),covert=rows.filter(r=>r.kind).map(r=>({...r,order:r.lod*2+(r.row>=0&&r.row<3||r.row===5||r.row===8?0:1)})).sort((a,b)=>a.order-b.order);
 return {flight,covert,half:covert.filter(r=>!r.lod).length,cast:covert.filter(r=>!r.order).length};
}

/* The muscle of the shoulder: a spindle round the root of the upper arm, which begins inside the horse and tapers into
   the plumage. from, to: where along the arm (a little of it lies before the joint); l, n: how thick it is there,
   along the wing and across it; fore: how far it lies toward the leading edge; blade: how broad it spreads over his
   shoulder blade when the wing is shut. */
const SLEEVE={rows:11,round:15,from:-.12,to:.50,blade:.088,l:.064,n:.044,fore:.016};

export const WING_PALETTES={
 // small feathers on the arm, secondaries, primaries, the tips; tip2 carries a second colour out along the hand;
 // pearl: how little of the ground's colour shows on the underside
 // shade: a white wing hands the light on from feather to feather as his coat does from hair to hair (the same numbers as
 // the coat's bounce in the breed's finish): its shade is soft and warm, not the plain blue of the sky
 griffin:{cov:'#9a6a30',sec:'#a97a3c',prim:'#6e4b26',tip:'#38261a',sheen:'#ffe0aa'},
 white:{pearl:1,shade:[1.40,1.31,1.21],coat:'#d3d2d1',cov:'#bcb9b6',sec:'#cbc7c2',prim:'#d0ccc7',tip:'#dedbd6',sheen:'#ffffff'},
 fire:{coat:'#5a2412',cov:'#33100a',sec:'#7c220c',prim:'#a83a10',tip:'#e8862c',glow:'#ff5a14',g:.34,flow:[5,.55,.75],ember:1,sheen:'#ffb070'},
 aurora:{cov:'#173c40',sec:'#2f7c74',prim:'#4aa694',tip:'#a8f0cf',tip2:'#8f86e6',glow:'#3fe0a8',glow2:'#6a5cff',g:.11,flow:[4,.35,.65],sheen:'#b8ffe4'},
 galaxy:{cov:'#14142c',sec:'#262350',prim:'#4a4384',tip:'#b0a6de',tip2:'#7fa6e8',glow:'#7a6ae0',g:.07,flow:[3,.3,.5],sheen:'#a8a0ff'},
 shadow:{cov:'#0f0d14',sec:'#17141f',prim:'#211c2e',tip:'#4a3f6a',glow:'#5a3ab0',g:.035,flow:[3,.25,.5],sheen:'#8f7cd0'},
 ice:{pearl:.7,cov:'#7d95a6',sec:'#b4c8d4',prim:'#cddce4',tip:'#f2f9fc',glow:'#9fd8f0',g:.035,sheen:'#e8f8ff'},
 eclipse:{cov:'#0d0a09',sec:'#191210',prim:'#2a1c12',tip:'#b0762c',glow:'#e08a2a',g:.07,flow:[4,.3,.5],ember:1,sheen:'#ffc070'},
 gloom:{cov:'#1b1822',sec:'#292434',prim:'#393249',tip:'#6c6188',glow:'#6a50b0',g:.025,sheen:'#a090d0'},
 /* Real birds. `lin` is the lining, `arm` the small feathers along the shoulder, `flight`/`covert` the drawing on the long and on
    the small feathers: [which, how many, how broad, how strong] in two inks (see fwBird in the shader). `wrist` is a patch of its own
    on the small feathers there: [from, to] along the wing. */
 owl:{cov:'#b98a52',arm:'#a87a48',sec:'#d3a765',prim:'#c99a5c',tip:'#b08a5e',lin:'#ece4d4',sheen:'#ffeccc',flight:[1,4.6,.20,.62],covert:[2,.86,.0105,.95],ink:'#57483c',ink2:'#f7f1e4'},
 kingfisher:{cov:'#13627c',arm:'#0d4a63',sec:'#1f8fb4',prim:'#164a66',tip:'#0f2230',lin:'#d68a3e',sheen:'#9ff0ff',flight:[3,0,.80,.55],covert:[2,.86,.0100,1],ink:'#0c3f55',ink2:'#86e6f2'},
 jay:{cov:'#a98068',arm:'#9c735c',sec:'#d9d6d2',prim:'#2a2624',tip:'#161413',lin:'#c7b3a4',sheen:'#ffe8da',flight:[5,.34,.10,1],covert:[4,5.2,.42,1],ink:'#17181d',ink2:'#3f86c8',wrist:[.30,.62]},
 goldfinch:{cov:'#1b1917',arm:'#3a2a20',sec:'#1a1816',prim:'#171514',tip:'#121010',lin:'#cdbf8e',sheen:'#ffe9a0',flight:[6,.56,.05,1],covert:[7,.42,.10,1],ink:'#f0bb1a',ink2:'#f6f1e4',wrist:[.18,1.2]},
 /* the mare of the high clouds: blue at the shoulder like the sky over her back, and drawn out to white; every long feather has a white hem */
 cirrus:{pearl:.75,cov:'#a3adb6',arm:'#8b98a4',sec:'#bcc6ce',prim:'#d0d7dc',tip:'#ffffff',lin:'#dbe6f0',sheen:'#eef6ff',flight:[3,0,.62,.80],covert:[3,0,.50,.70],ink:'#f3f7fb',ink2:'#f3f7fb'},
 swallow:{cov:'#1b2a52',arm:'#1a2546',sec:'#151c30',prim:'#11151f',tip:'#0c0e15',lin:'#e0ccaa',sheen:'#7f9cff',flight:[3,0,.86,.40],covert:[3,0,.62,.70],ink:'#2c437c',ink2:'#2c437c'},
 moonlit:{pearl:.8,cov:'#5f6875',sec:'#98a0ac',prim:'#b9c0ca',tip:'#eef1f6',glow:'#c0d0f0',g:.020,sheen:'#eef4ff'},
};

/* The plumage and the arm are the same for every THREE, so they are laid out once. */
let LAID=null;
export function createFeatheredWings(THREE){
 const {flight,covert,half,cast}=LAID||(LAID=plumage()),FIRST=flight[9],LEAD=new Float64Array(16),kinds=[flight,covert],live=new Set();
 let shared=null;
 const texel=(r,g,b)=>{const t=new THREE.DataTexture(new Uint8Array([r,g,b,255]),1,1);t.needsUpdate=true;return t;};
 function assets(){
  if(shared)return shared;
  // Within arm's reach; the usual view; across a field; far. A feather keeps its rounded outline and gives up its curve.
  const shape=[[18,3,8],[12,2,6],[8,2,4],[4,1,3]].map(([long,across,small])=>[featherShape(THREE,long,across,across,false),featherShape(THREE,small,Math.min(2,across),Math.min(2,across),true)]);
  // sickle, notch, seed and place along the wing never change, so every pair reads the same numbers
  const fixed=kinds.map(rows=>{const a=new Float32Array(rows.length*4);rows.forEach((r,i)=>a.set([-r.sick*r.len/r.wid,r.emarg,r.j+.5+(r.under?2:0),r.span],i*4));return new THREE.InstancedBufferAttribute(a,4);});
  shared={shape,fixed,map:texel(236,235,231),normal:texel(128,128,255),blank:true};
  // The painted sheets arrive on their own time; until then the feathers are plain.
  if(typeof createImageBitmap==='function'&&typeof fetch==='function'){
   const mine=shared,load=(name,srgb)=>fetch(new URL('./textures/'+name+'?v=proud-wings-1',import.meta.url)).then(r=>{if(!r.ok)throw Error('Feather sheet HTTP '+r.status);return r.blob();}).then(b=>createImageBitmap(b,{imageOrientation:'flipY',colorSpaceConversion:'none',premultiplyAlpha:'none'})).then(bmp=>{const t=new THREE.Texture(bmp);t.flipY=false;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.anisotropy=8;if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;return t;});
   mine.ready=Promise.all([load('feather-color.webp',true),load('feather-relief.webp',false)]).then(([map,normal])=>{
    if(shared!==mine){map.dispose();normal.dispose();return;}
    mine.map.dispose();mine.normal.dispose();Object.assign(mine,{map,normal,blank:false});for(const m of live){m.map=map;m.normalMap=normal;}
   }).catch(e=>console.warn('Feather sheets unavailable',e));
  }
  return shared;
 }
 const Q=[[0,0,0,1],[0,0,0,1],[0,0,0,1]],q0=[0,0,0,1],q1=[0,0,0,1],LEN=[0,0,0],ROOT=[0,0,0],S=new Float32Array(NS*STATION),R=[0,0,0,1];
 const CALM={ride:0,run:0,show:0,amp:1,glide:0,flare:0,breath:0,bob:0,ruffle:0,wave:0,bank:0,speed:0,snug:0,furl:0,early:0},FURL=[0,0,0];
 const drop=[0,0,0],lifting=[0,0,0],P0=[0,0,0,0,0,0,0],P1=[0,0,0,0,0,0,0];
 /* A point on the muscle of the shoulder, v along it and th round it from the leading edge over the upper face, and
    (in the last three) which way its skin looks there. wide: how much it spreads where it leaves the horse;
    bud: how far it is laid back, when it swells slowly out of the skin. */
 function sleeve(o,v,th,wide,bud){
  const G=SLEEVE,up=bud*Math.min(1,wide*1.6),s=mix(G.from,mix(G.to,.34,up),v),f=Math.max(0,s)*(NS-1)/3,a=f|0,w=f-a,p=a*STATION,q=p+STATION,at=j=>S[p+j]*(1-w)+S[q+j]*w,before=Math.min(0,s)*LEN[0];
  const bx=at(3),by=at(4),bz=at(5),Nx=at(6),Ny=at(7),Nz=at(8),Fx=by*Nz-bz*Ny,Fy=bz*Nx-bx*Nz,Fz=bx*Ny-by*Nx;           // F: toward the leading edge
  // Shut it lies along the horse and comes to a point under the skin; open it stands out from him, and there it is thickest.
  const nose=mix(smooth(-.25,.55,v),1.55-.55*smooth(.20,.95,v),wide),l=mix(G.l*nose,G.blade*(.12+.88*smooth(0,.30,v))*(1-mix(.36,.58,up)*smooth(.2,.9,v)),bud),n=mix(G.n*nose,.036*(.10+.90*smooth(0,.35,v)),bud),c=Math.cos(th),q2=Math.sin(th),y=l*c+G.fore,
   // Shut, its end rises over the first scales of the arm, so that one runs into the other without a cuff.
   z=n*q2+bud*mix(.062,.040,up)*smooth(.10,.75,v);
  // Its beginning lies under the skin all round, so that the first feathers come out of the coat and no edge stands off it.
  const deep=.040*(1-smooth(-.05,.30,v));
  o[0]=at(0)-deep+(bx+.45*Math.abs(bz))*before+Fx*y+Nx*z;o[1]=at(1)+by*before+Fy*y+Ny*z;o[2]=at(2)+bz*before+Fz*y+Nz*z;
  // Above and before the joint the horse grows narrow toward withers and neck, and the down goes in with her.
  const x0=o[0];o[0]-=(1-smooth(.10,.65,v))*(1.15*Math.max(0,o[1]-ROOT[1])+.55*Math.max(0,o[2]-ROOT[2]));o[6]=Math.max(smooth(.040,.058,x0-o[0]),smooth(-.050,-.066,o[0]));o[0]=Math.max(o[0],-.10);
  const u=c/l,x=q2/n,h=1/Math.hypot(u,x);o[3]=(Fx*u+Nx*x)*h;o[4]=(Fy*u+Ny*x)*h;o[5]=(Fz*u+Nz*x)*h;
 }

 /* open: 0 shut, 1 spread. beat: 0..1, 0 at the top of the stroke, going down first. m: what else the wing is
    doing (see wing-motion.mjs); without it the wings simply open and beat. */
 function pose(pair,open,beat,time,m){
  const u=pair[0].userData,o=clamp01(open),t=time||0;
  // Showing off, a horse lifts the shut wing off her side and lets it come a third of the way open.
  const M=m||CALM,show=clamp01(M.show)*(1-o),ajar=o+(1-o)*.32*show,k=smooth(0,1,ajar),up=clamp01(M.ride),snug=clamp01(M.snug||0)*(1-k),amp=(m?M.amp:1)*o*o,ride=clamp01(M.ride)*(1-k),run=clamp01(M.run)*(1-k)*(1-show),shut=1-k,room=M.room??1,furl=clamp01(M.furl||0)*k;
  // Out of sight a pair is brought up to date now and then; a shut wing that is truly still, not at all.
  const lod=u.lod,since=t-u.when,give=since>0&&since<.2?9*since:9;u.tick=(u.tick+1)|0;
  (u.last||(u.last=[]))[0]=open;u.last[1]=beat;u.last[2]=time;u.last[3]=m;
  if(!m&&o<.004&&u.still===lod)return;u.still=!m&&o<.004?lod:-1;
  if(m&&u.tick-u.seen>4&&u.tick%8){u.asleep=true;return;}
  u.asleep=false;
  u.when=t;
  // -- the arm. The shoulder lifts first, then the elbow opens, then the wrist.
  for(let i=0;i<3;i++){
   const kk=smooth(0,1,clamp01(ajar*1.24-.12*i)),a=POSE.fold,b=POSE.ride,d=POSE.open;
   slerp(q0,a.j[i],b.j[i],ride);slerp(R,q0,d.j[i],kk);
   LEN[i]=mix(mix(a.len[i],b.len[i],ride),d.len[i],kk);
   if(snug)LEN[i]*=1-.12*snug;                                  // between the walls of a stall
   if(i)mul(Q[i],Q[i-1],R);
   else{
    for(let n=0;n<3;n++)ROOT[n]=mix(mix(a.root[n],b.root[n],ride),d.root[n],kk);
    // Half way the shoulder carries the wing higher, so that it unfolds over the back and not through it.
    const arch=Math.sin(Math.PI*kk)*.42*(1-RIDDEN_STROKE.settle*up)+.16*show;mul(Q[0],turn(q1,0,0,1,arch),R);
   }
  }
  let lean=0,tuck=0;                                                       // how far the raised arm leans back past the rider
  for(let i=0;i<3;i++){
   // -- the beat: the shoulder leads, the wrist follows, the fingers come last
   const ph=beat*TAU-WAVE[i],f=ph-(.22-RIDDEN_STROKE.quick*up)*Math.sin(ph),down=Math.sin(f)*amp,high=Math.cos(f);drop[i]=Math.max(0,down);lifting[i]=Math.max(0,-down);
   // (Over a rider's knee the shoulder works less and stays higher.)
   const swing=high*amp*(mix([.50,.62,.62][i],[.50,mix(.60,.86,room),mix(.60,1.12,room)][i],smooth(.3,-1,high))-RIDDEN_STROKE.low[i]*up*smooth(-.2,.9,high))+(i?0:mix(RIDDEN_STROKE.lift[0],RIDDEN_STROKE.lift[1],smooth(-.1,.8,high))*up*k*(1-.75*M.glide))+[.10,.02,.10][i]*M.glide*k-[.10,.18,.02][i]*M.glide*up*k+[.34,.30,.10][i]*M.flare*k*(1-up)+.10*amp*(1-up);
   mul(Q[i],turn(q1,0,0,1,swing),Q[i]);
   const past=up*(RIDDEN_STROKE.back[i]*smooth(-.35,.75,high)*amp*k+RIDDEN_STROKE.open*Math.sin(Math.PI*o)*smooth(.25,.60,o)*(1-.8*amp));if(!i){lean=past;tuck=up*mix(.58,RIDDEN_STROKE.tuck,Math.max(smooth(0,.45,past),smooth(.02,.35,down),M.flare*k));}
   const sweep=past-(down*[.10,.13,.10][i]+M.flare*k*.16*(1-up));if(sweep)mul(Q[i],turn(q1,0,1,0,sweep),Q[i]);
   // On the way up elbow and wrist give, which draws the wing in; the hand noses down when it pushes.
   const bend=lifting[i]*[.06,-.16,.60][i]+M.glide*k*[0,0,.10][i];if(bend)mul(Q[i],Q[i],turn(q1,0,1,0,bend));
   const pitch=down*[.05,.12,.24][i]-M.flare*k*(i?.42:.42*(1-.7*up));if(pitch)mul(Q[i],Q[i],turn(q1,1,0,0,pitch));
   // Standing: the wing rides on the breath, and at a gallop it draws in and gives with the stride.
   if(shut>.001){const lift=(M.breath*.022+M.bob*.030+M.ruffle*.05*Math.sin(t*9+i))*shut;mul(Q[i],turn(q1,0,0,1,lift),Q[i]);if(run)mul(Q[i],turn(q1,1,0,0,[-.015,0,-.015][i]*run),Q[i]);}
  }
  ROOT[1]+=M.breath*.007*shut+.035*up*k;
  // Drawn in while he flies: elbow and wrist bend first and the shoulder follows, and it opens again the same way.
  if(furl>.001){const F=POSE.air;tuck=mix(tuck,up*.97,furl);lean*=1-furl;for(let i=0;i<3;i++){const w=FURL[i]=smooth(0,1,clamp01(furl*1.10-[.10,.04,0][i]*(1-furl)));slerp(Q[i],Q[i],F.q[i],w);LEN[i]=mix(LEN[i],F.len[i],w);}for(let n=0;n<3;n++)ROOT[n]=mix(ROOT[n],F.root[n],FURL[0]);}else FURL[0]=FURL[1]=FURL[2]=0;
  // The two wings share their feathers. The one that goes first is carried a little ahead of the other.
  // Half drawn in, as in a dive, both are held up a little, or the hands would droop.
  {const ahead=(M.early||0)*k,up=.95*furl*(1-furl);for(const p of pair){const g=p.userData.sgn,a=g*ahead;p.rotation.set(0,a*.55-g*(p.userData.lean||0)*shut,g*(up-a*.9));}}
  arm(S,ROOT,LEN,Q,k);
  // At a gallop the fan stays open; its tips stream back instead (sweep, below).
  const load=drop[2]*1.25-lifting[1]*.75+(M.glide*.62+M.flare*.5)*k;
  const fan=1+(.045*M.breath+.022*M.bob)*shut+.07*run,mid=4*k*(1-k),kc=mix(SHUT.chord,1,k),kl=mix(SHUT.lift,1,k),stout=k+(1-k)*.62*ride,lodCount=lod>2?half:u.nC,wide=lod>2?1.55:1;
  // Raised, the wing has room over the rider's knee for its lining too.
  const over=k*smooth(.05,.17,S[10*STATION+1]-S[1]);
  // -- the feathers
  for(let kind=0;kind<2;kind++){
   const rows=kinds[kind],A=u.inst[kind].array,X=u.flex[kind].array,n=kind?lodCount:rows.length;
   for(let i=0;i<n;i++){
    const r=rows[i];let px,py,pz,dx,dy,dz,nx,ny,nz,len=r.len*(1+r.j*(kind?.16:.03)),wid=r.wid*(kind?wide:1),flex=r.flex,rho=r.rho+r.j2*(kind?.03:.015),sweep=0,twist=0,slide=0,full=r.full[0];
    if(r.body){
     if(!u.shoulder){len=1e-5;px=py=pz=0;dx=1;dy=dz=0;nx=0;ny=1;nz=0;}
     else{
      sleeve(P0,r.v,r.th,stout,1-k);sleeve(P1,r.v+.12,r.th,stout,1-k);px=P0[0];py=P0[1];pz=P0[2];nx=P0[3];ny=P0[4];nz=P0[5];
      // Each lies with its root under the row before it and its tip over the one behind.
      const op=.007+.004*r.j2+M.ruffle*.03;px-=nx*.009;py-=ny*.009;pz-=nz*.009;dx=P1[0]-px+P1[3]*op;dy=P1[1]-py+P1[4]*op;dz=P1[2]-pz+P1[5]*op;
      // They all lie the way the arm runs, not spread round it like a ruff.
      const at=Math.max(0,Math.min(NS-1,Math.round(Math.max(0,r.v*.4)*(NS-1)/3)))*STATION+3,far=Math.hypot(dx,dy,dz),flow=.60*smooth(.05,.55,r.v);dx=mix(dx,S[at]*far+nx*op,flow);dy=mix(dy,S[at+1]*far+ny*op,flow);dz=mix(dz,S[at+2]*far+nz*op,flow);
      // Open, they turn little by little toward the rear edge, the way the first small feathers of the arm lie.
      if(k>.01){const bx=S[at],by=S[at+1],bz=S[at+2],Ux=S[at+3],Uy=S[at+4],Uz=S[at+5];let tx=bz*Uy-by*Uz,ty=bx*Uz-bz*Ux,tz=by*Ux-bx*Uy;const q=tx*nx+ty*ny+tz*nz;tx-=q*nx;ty-=q*ny;tz-=q*nz;const w=k*.50*smooth(.15,1,r.v)*Math.min(1,Math.hypot(tx,ty,tz)*1.2),h=far/Math.max(.2,Math.hypot(tx,ty,tz));dx=mix(dx,tx*h,w);dy=mix(dy,ty*h,w);dz=mix(dz,tz*h,w);}
      // What lies deep under the skin stays small, so that no tip comes out over the withers.
      const under=1-.997*P0[6];len*=(1-.35*r.v*up*(1-k))*(1+.22*k)*under;wid*=(1+.42*k)*under;
     }
    }else{
     const f=r.s*(NS-1)/3,a=Math.min(NS-2,f|0),v=f-a,w=1-v,p=a*STATION,q=p+STATION;
     const bx=S[p+3]*w+S[q+3]*v,by=S[p+4]*w+S[q+4]*v,bz=S[p+5]*w+S[q+5]*v,Nx=S[p+6]*w+S[q+6]*v,Ny=S[p+7]*w+S[q+7]*v,Nz=S[p+8]*w+S[q+8]*v;
     const Tx=Ny*bz-Nz*by,Ty=Nz*bx-Nx*bz,Tz=Nx*by-Ny*bx;                        // toward the trailing edge
     const kk=r.late?smooth(0,1,clamp01((k-r.late)/(1-r.late))):k;
     let ang=mix(mix(r.F.a,r.R.a,ride),r.aO,kk)+(1-kk)*r.up*(1-fan)*(kind?.6:1);
     if(lean)ang+=lean*RIDDEN_STROKE.keep*(r.under||kind?r.c??1:1);
     // Fingers part on the way up and under the brake.
     let op=mix(mix(r.F.op,r.R.op,ride),r.opO,kk)+lifting[2]*r.open*-.10+(up&&r.s<1?(.13*up*kk+RIDDEN_STROKE.clear*lean)*(1-r.s):0);
     if(M.ruffle){const wv=Math.max(0,1-Math.abs(r.s/3-M.wave)*3.2)*M.ruffle;op+=wv*(kind?.34:.05)*(.6+.4*Math.sin(t*31+r.j*40));ang+=wv*r.j2*(kind?.5:.16);}
     const drawn=furl>.001?(r.s<1?mix(FURL[0],FURL[1],r.s):r.s<2?mix(FURL[1],FURL[2],r.s-1):FURL[2]):0;if(drawn){ang=mix(ang,r.A.a,drawn);op=mix(op,r.A.op,drawn);}
     const ca=Math.cos(ang),sa=Math.sin(ang);
     dx=Tx*ca+bx*sa+Nx*op;dy=Ty*ca+by*sa+Ny*op;dz=Tz*ca+bz*sa+Nz*op;
     // Reaching out over the rider's knee the upper arm shows all round: strong at the shoulder, slim toward the elbow.
     const slim=mix(r.flat,1,kk)*(1-r.slim*ride)*(1-.62*(1-ride)*(1-kk)*(1-smooth(.24,.80,r.s))),ch=-(r.chord+(kind?r.j*.012:0)+(kind&&!r.under&&r.s<1?.030*ride*(1-kk)*smooth(.62,.90,r.c)*smooth(1,.75,r.s):0))*kc*slim;let li=r.lift*kl*slim-(1-kk)*(kind?r.under?mix(SHUT.lining,-.014,ride):0:SHUT.sink+SHUT.deep*r.deep)+(kind?r.under?-mid*.022*smooth(.3,.6,r.c)-kk*r.low:0:mid*(.012-.002*r.deep)+(r.s<.98?.034*ride*smooth(.15,.55,r.s):0))+(r.s<1.2?.058*(1-ride)*(1-k)*(kind?smooth(1.02,.40,r.s):smooth(1.2,.5,r.s)):0);if(r.under&&up&&r.s<.97)li*=1-up*(1-k)*smooth(.97,.70,r.s);
     px=S[p]*w+S[q]*v+Tx*ch+Nx*li;py=S[p+1]*w+S[q+1]*v+Ty*ch+Ny*li;pz=S[p+2]*w+S[q+2]*v+Tz*ch+Nz*li;
     if(r.under){nx=-Nx;ny=-Ny;nz=-Nz;}else{const wr=r.wrap>1?mix(1.25,r.wrap,kk):r.wrap;nx=Nx-Tx*wr;ny=Ny-Ty*wr;nz=Nz-Tz*wr;}
     len*=mix(mix(mix(r.F.long,r.R.long,ride),r.lenO,kk),r.A.long,drawn);full=mix(r.full[0],r.full[1],kk);wid*=mix(r.wide*(r.bare<1?mix(r.bare,1,ride):1),1,kk);if(up&&r.s<(r.row===8?1.34:.98)){
      // Over the rider's leg there is no room for the lining, and for the tertials only when the wing is open.
      const v=r.under?1-up*(1-over)*Math.max(smooth(.97,.66,r.s),r.row===8?.9*shut*smooth(1.34,1.16,r.s):0):kind?1-up*.46*Math.max(0,1-r.s/.62):1-Math.max(ride*mix(.62,.97,smooth(1,.75,r.s)),tuck*Math.max(0,1-Math.max(0,r.s-.30)/.56));len*=v;if(r.under||!kind)wid*=Math.max(.01,r.under?v:.35+.65*v);
     }
     // On a shut wing with nobody up the lining lies against the body: it draws in, or its tips come through the coat as white dots.
     if(kind&&r.under&&!r.ahead&&ride<1)len*=mix(smooth(0,.25,Math.max(k,show)),1,ride);
     // Those that run along the arm there end at the elbow, or they stand out behind it like spikes.
     if(kind&&ride&&r.s<1&&!r.under){const q=ride*(1-kk);len=mix(len,Math.min(len,.045+.31*(1-r.s)),q);wid*=1-.56*q*smooth(1,.7,r.s)*clamp01(r.wid*12-1);}
     // A long feather that reaches for the outline is drawn out from under the rows above it.
     slide+=mix(r.F.slide,r.R.slide,ride)*(1-kk)*(1-(kind?0:.10*snug));
     // Open, the long feathers lie flat on one another, a closed sheet; only toward the tip do they turn, outer edge down.
     flex-=r.under?r.flex*(1-kk):r.curl*(1-kk);
     if(!kind)rho+=(LAY-r.rho)*kk;
     // Open, the fingers turn their faces with the hand: outer edge up while it is level or raised, down when it hangs, so
     // that from beside the horse, too, one sees feathers and not needles.
     // (Not all at the same moment, or the whole hand would vanish for a blink when it passes level.)
     // They take a tenth of a second or two over it, as something does that the air holds.
     let face=0;if(!kind&&r.s>=1){face=(smooth(-.06,.34,Nx-.45*(r.span-.8))*2-1)*(1-drawn);face=u.face[i]+=Math.max(-give,Math.min(give,face-u.face[i]));}
     rho+=(kind?0:(1-kk)*.12*ride)-face*((lifting[2]+M.flare*k*.35)*r.open+4*kk*(1-kk)*.42*smooth(1.6,2.1,r.s));
     // Shut, each long feather turns its face a little on the way to the tip and curves back into the fan: the high
     // ones down, the low ones up. Speed bends them farther.
     if(!kind){const high=smooth(-.15,.55,r.up)*2-1;sweep=(1-kk)*((high>0?CLOSE[0]:CLOSE[1])*high+.02*r.j2+run*(.045*Math.max(0,high)+.010*Math.sin(t*11+r.s*5)));twist=(1-kk)*(mix(.44,.22,ride)+.06*r.j)+kk*r.turn*face;len*=1+r.j*.05*(1-kk);}
     flex+=r.load*load-(kind?0:(1-kk)*mix(HUG[0],HUG[1],ride)*r.hug)+(kind?0:Math.sin(t*(9+r.j*5)+r.j2*30)*.010*(M.speed*k+run*.8));
    }
    if(r.ahead){
     // These lie on the first long feather and follow it, bend and all, wherever it goes.
     const [ax,ay,az,ux,uy,uz,mx,my,mz,vx,vy,vz,L,E,B,G]=LEAD,q=r.ahead,side=r.under?-1:1,cg=Math.cos(G*q),sg=Math.sin(G*q);
     const Mx=mx*cg+vx*sg,My=my*cg+vy*sg,Mz=mz*cg+vz*sg,Vx=vx*cg-mx*sg,Vy=vy*cg-my*sg,Vz=vz*cg-mz*sg,e=E*q*q,b=B*q*q;
     px=ax+ux*L*q+mx*e+vx*b+Mx*r.lift+Vx*r.chord;py=ay+uy*L*q+my*e+vy*b+My*r.lift+Vy*r.chord;pz=az+uz*L*q+mz*e+vz*b+Mz*r.lift+Vz*r.chord;
     dx=ux*L+(mx*E+vx*B)*2*q+Mx*r.op*L;dy=uy*L+(my*E+vy*B)*2*q+My*r.op*L;dz=uz*L+(mz*E+vz*B)*2*q+Mz*r.op*L;nx=Mx*side;ny=My*side;nz=Mz*side;
     flex=E*len/(L*L)*side;sweep=B*len/(L*L)*side;twist=G*len/L;slide=0;rho=r.rho;
    }
    let l=1/Math.sqrt(dx*dx+dy*dy+dz*dz);dx*=l;dy*=l;dz*=l;if(slide){px+=dx*slide;py+=dy*slide;pz+=dz*slide;}
    let wx=dy*nz-dz*ny,wy=dz*nx-dx*nz,wz=dx*ny-dy*nx;l=1/Math.sqrt(wx*wx+wy*wy+wz*wz);wx*=l;wy*=l;wz*=l;
    nx=wy*dz-wz*dy;ny=wz*dx-wx*dz;nz=wx*dy-wy*dx;
    // The narrow vane rides over the feather outside it, the broad one tucks under the feather inside.
    const c=Math.cos(rho),s=Math.sin(rho),ox=wx,oy=wy,oz=wz;wx=wx*c+nx*s;wy=wy*c+ny*s;wz=wz*c+nz*s;nx=nx*c-ox*s;ny=ny*c-oy*s;nz=nz*c-oz*s;
    const e=i*16;A[e]=dx*len;A[e+1]=dy*len;A[e+2]=dz*len;A[e+4]=nx*wid;A[e+5]=ny*wid;A[e+6]=nz*wid;A[e+8]=wx*wid;A[e+9]=wy*wid;A[e+10]=wz*wid;A[e+12]=px;A[e+13]=py;A[e+14]=pz;A[e+15]=1;
    if(r===FIRST){LEAD[0]=px;LEAD[1]=py;LEAD[2]=pz;LEAD[3]=dx;LEAD[4]=dy;LEAD[5]=dz;LEAD[6]=nx;LEAD[7]=ny;LEAD[8]=nz;LEAD[9]=wx;LEAD[10]=wy;LEAD[11]=wz;LEAD[12]=len;LEAD[13]=flex*len;LEAD[14]=sweep*len-r.sick*r.len;LEAD[15]=twist;}
    X[i*4]=flex*len/wid;X[i*4+1]=sweep*len/wid;X[i*4+2]=twist;X[i*4+3]=full;
   }
   u.inst[kind].needsUpdate=true;u.flex[kind].needsUpdate=true;
  }
  for(const f of u.uniforms){f.fwTime.value=t;f.fwShut.value=shut;}
 }
 // fwFlex: how far the feather bends off its plane, how far it curves in it, how far it has turned by the tip, and
 // how full its outline is.
 const BEND=`#include <begin_vertex>
 {float ft=position.x,fa=fwFlex.z*ft,fc=cos(fa),fs=sin(fa),fw=mix(fwEdge.y,1.0,fwFlex.w);transformed.y=.03+(transformed.y-.03)*fw*sqrt(fw);transformed.z*=fw*(1.0-.30*fwFixed.y*smoothstep(mix(.40,.64,fwFlex.w),mix(.60,.84,fwFlex.w),ft));transformed.yz=vec2(fc*transformed.y-fs*transformed.z,fs*transformed.y+fc*transformed.z);transformed.y+=fwFlex.x*ft*ft;transformed.z+=(fwFixed.x+fwFlex.y)*ft*ft;}`;
 const HEAD='attribute vec4 fwFlex,fwFixed;attribute vec2 fwEdge;\n';
 function material(kind){
  const a=assets(),mat=new THREE.MeshPhysicalMaterial({name:kind?'Feathers_coverts':'Feathers_flight',map:a.map,normalMap:a.normal,normalScale:new THREE.Vector2(.8,.8),side:THREE.DoubleSide,roughness:.78,metalness:0,envMapIntensity:.85,sheen:.10,sheenRoughness:.5,emissive:0x000000});
  const col=()=>({value:new THREE.Color('#fff')}),u=mat.userData.feather={fwTip:col(),fwTip2:col(),fwGlow:{value:new THREE.Color(0)},fwGlow2:{value:new THREE.Color(0)},fwFlow:{value:new THREE.Vector4(0,0,0,0)},fwKind:{value:kind},fwPearl:{value:0},fwShade:{value:new THREE.Vector3()},fwBird:{value:new THREE.Vector4()},fwInk:col(),fwInk2:col(),fwWrist:{value:new THREE.Vector2(-9,9)},fwShut:{value:0},fwTime:{value:0}};
  mat.onBeforeCompile=sh=>{
   Object.assign(sh.uniforms,u);
   sh.vertexShader=HEAD+'varying vec4 vFw;varying float vFwLong;\n'+sh.vertexShader
    .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
 {float fa=fwFlex.z*position.x,fc=cos(fa),fs=sin(fa);objectNormal.x-=fwFlex.z*(objectNormal.z*position.y-objectNormal.y*position.z);objectNormal.yz=vec2(fc*objectNormal.y-fs*objectNormal.z,fs*objectNormal.y+fc*objectNormal.z);
 objectNormal.x-=2.0*position.x*(fwFlex.x*objectNormal.y+(fwFixed.x+fwFlex.y)*objectNormal.z);}vFw=vec4(fwFixed.z,fwFixed.w,position.z,fwEdge.x);vFwLong=length(instanceMatrix[0].xyz);`)
    .replace('#include <begin_vertex>',BEND);
   sh.fragmentShader='uniform vec3 fwTip,fwTip2,fwGlow,fwGlow2;uniform vec4 fwFlow;uniform vec4 fwBird;uniform vec3 fwInk,fwInk2;uniform vec2 fwWrist;uniform vec3 fwShade;uniform float fwKind,fwTime,fwPearl,fwShut;varying vec4 vFw;varying float vFwLong;\n'+sh.fragmentShader
    .replace('#include <color_fragment>',`#include <color_fragment>
 float fwT=vMapUv.y,fwA=abs(vFw.z),fwL=dot(texture2D(map,vMapUv).rgb,vec3(.333));
 float fwUnder=step(1.75,vFw.x);                    // the lining under the wing
 float fwDown=1.0-smoothstep(-.95,-.60,vFw.y);       // down has no shaft to speak of, and no hard shade; along the shoulder it turns into small feathers
 vec3 fwEnd=mix(fwTip,fwTip2,smoothstep(.55,1.0,vFw.y));
 // The long feathers run to their own colour at the tip, the small ones only toward it.
 diffuseColor.rgb=mix(diffuseColor.rgb,fwEnd*fwL,mix(smoothstep(.30,1.0,fwT)*mix(.30,1.0,smoothstep(.12,.55,vFw.y)),smoothstep(.35,1.0,fwT)*.22,fwKind));
 // The drawing of a real bird: bars, eyes, hems, bands. It follows the barbs, frays where they do, and is not on the lining.
 if(fwBird.x>.5&&fwUnder<.5){
  float e=fwA/(vFw.z>0.0?.36:mix(.64,.52,fwKind)),on=smoothstep(-.60,-.30,vFw.y)*smoothstep(fwWrist.x-.05,fwWrist.x+.05,vFw.y)*(1.0-smoothstep(fwWrist.y-.05,fwWrist.y+.05,vFw.y)),b=fwT+.17*fwA+.018*sin(fwA*61.0+vFw.x*19.0)+.010*sin(fwA*143.0+vFw.x*47.0),w=fwidth(fwT)+.004,k=0.0;vec3 ink=fwInk;
  if(fwBird.x<1.5){float x=fract(b*fwBird.y+vFw.x*.21),f=w*fwBird.y;k=smoothstep(.5-fwBird.z-f,.5-fwBird.z+.10+f,x)*(1.0-smoothstep(.5+fwBird.z-.10-f,.5+fwBird.z+f,x));k=mix(k,fwBird.z*1.7,smoothstep(.35,1.1,f))*smoothstep(.16,.34,fwT);}   // soft bars
  else if(fwBird.x<2.5){vec2 q=vec2(fwT-fwBird.y,vFw.z*.42);float z=min(fwBird.z/max(vFwLong,.01),.13),d=length(q)/z,s0=w/z;ink=mix(fwInk2,fwInk,smoothstep(.52-s0,.62+s0,d));k=1.0-smoothstep(1.0-s0,1.25+s0,d);}   // a pale eye in a dark ring, close to the tip
  else if(fwBird.x<3.5)k=smoothstep(fwBird.z,1.0,max(fwT,e*.97));   // a hem of another colour
  else if(fwBird.x<4.5){float x=fract(b*fwBird.y),f=w*fwBird.y;ink=mix(mix(vec3(.80,.90,.97),fwInk2,smoothstep(.02,.34,x)),fwInk,smoothstep(.52-f,.64+f,x)*(1.0-smoothstep(.93,1.0,x)));k=1.0;ink=mix(ink,fwInk2*.72,smoothstep(.45,1.3,f));}   // white, blue and black, again and again
  else if(fwBird.x<5.5){float o=smoothstep(.30,.42,vFw.y);k=mix(smoothstep(fwBird.y+.26,fwBird.y+.36,b),0.0,o);ink=mix(ink,vec3(.80),0.0);float edge=o*smoothstep(.45,.75,e)*step(0.0,vFw.z)*smoothstep(.2,.4,fwT);ink=mix(ink,vec3(.74,.73,.71),edge);k=max(k,edge*.85);}   // a white field that ends in black; the outer ones only have a pale edge
  else if(fwBird.x<6.5){float t=smoothstep(fwBird.y-fwBird.z,fwBird.y+fwBird.z,b),dot0=1.0-smoothstep(.040,.075,length(vec2(fwT-.955,vFw.z*.55)));k=1.0-t;ink=mix(fwInk,fwInk2,step(.5,fwT)*dot0);k=max(k*smoothstep(.02,.10,fwT),dot0);}   // a broad band at the root, a pale drop at the tip
  else k=smoothstep(fwBird.y,fwBird.y+fwBird.z,b);   // the outer half
  diffuseColor.rgb=mix(diffuseColor.rgb,ink*fwL,clamp(k,0.0,1.0)*fwBird.w*on);
 }
 // Barbs, fine enough to need no picture: they fade out before they could shimmer.
 float fwQ=fwT-mix(.165,.30,fwKind)*pow(fwA+1e-4,1.18),fwW=fwidth(fwQ),fwN=mix(330.0,150.0,fwKind);
 diffuseColor.rgb*=1.0-.09*(.5+.5*sin(fwQ*fwN*6.283+3.0*sin(fwQ*41.0+vFw.x*9.0)))*(1.0-smoothstep(.12,.34,fwW*fwN))*smoothstep(.012,.05,fwA);
 // The barbs lie together in locks of uneven tone, and that is what the eye finds from a few steps away.
 {float n=mix(44.0,22.0,fwKind),q=fwQ*n+vFw.x*40.0+(vFw.z>0.0?17.0:0.0),i=floor(q),f=fract(q);vec2 k=fract(sin(vec2(i,i+1.0)*12.9898)*43758.5453);
  float a=mix(k.x,k.y,f*f*(3.0-2.0*f));diffuseColor.rgb*=1.0+mix(.20,.19,fwKind)*(a-.60)*(1.0-smoothstep(.30,.95,fwW*n))*smoothstep(.01,.09,fwA);
  n*=3.1;q=fwQ*n+vFw.x*90.0+(vFw.z>0.0?9.0:0.0);i=floor(q);f=fract(q);k=fract(sin(vec2(i,i+1.0)*78.233)*43758.5453);a=mix(k.x,k.y,f*f*(3.0-2.0*f));
  diffuseColor.rgb*=1.0+mix(.19,.12,fwKind)*(1.0-fwDown)*(a-.55)*(1.0-smoothstep(.35,1.0,fwW*n))*smoothstep(.008,.05,fwA);}
 // The outline is not cut with scissors: the barbs end unevenly, in a fine saw that leans toward the tip, with a deeper
 // nick here and there. Far off it is as good as smooth, so there it is left out.
 {float n=mix(78.0,34.0,fwKind),q=fwQ*n+2.0*sin(fwQ*23.0+vFw.x*50.0)+vFw.x*31.0+(vFw.z>0.0?7.0:0.0),i=floor(q),h=fract(sin(i*12.9898+vFw.x*78.233)*43758.5453),near=1.0-smoothstep(.35,1.1,fwW*n);
  float bite=mix(.070,.022,fwKind)*(.12+h*h)*(1.0-fract(q))+step(.93,h)*mix(.20,.05,fwKind)*(1.0-fract(q));
  if(fwDown<.5&&fwT>.12&&vFw.w>1.0-bite*near)discard;}
 // Where a few barbs have let go of each other, in other places on every feather.
 float fwE=fwA/(vFw.z>0.0?.36:mix(.64,.52,fwKind));
 for(int i=0;i<3;i++){vec2 h=fract(sin(vec2(vFw.x*91.7+float(i)*17.3,vFw.x*57.1+float(i)*31.9))*vec2(4375.85,2917.31));
  float side=step(0.0,(h.x-.5)*vFw.z),o=clamp((fwE-.45-.4*h.y)/.4,0.0,1.0),g=mix(.0050,.0100,fwKind)*(.5+h.x)*o;
  // On the long ones the gap is open where it reaches the edge.
  if(fwKind<.5&&h.y>.34&&side*o>.45&&fwW<g*1.6&&abs(fwQ-mix(.34,.90,h.y*.6+h.x*.4))<g*1.7*(o-.40))discard;
  diffuseColor.rgb*=1.0-mix(.34,.24,fwKind)*(1.0-fwDown)*step(mix(.30,.42,fwKind),h.y)*side*o*(1.0-smoothstep(g*.5,g+fwW,abs(fwQ-mix(.34,.90,h.y*.6+h.x*.4))))*clamp(g/(fwW+1e-5),0.0,1.0);}
 // What the neighbours cover lies in their shade: the root, and the edge of the broad vane.
 float fwCover=smoothstep(.06,.50,-vFw.z)*(1.0-smoothstep(.50,.98,fwT)*.75);
 // (Seen from below nothing lies over their roots, so those are only half as dark there.)
 float fwLow=gl_FrontFacing?0.0:1.0-fwKind;
 diffuseColor.rgb*=mix(mix(mix(vec3(.58,.56,.57)+.33*fwLow,mix(vec3(.47,.46,.50),vec3(.80,.80,.82),gl_FrontFacing?fwUnder:1.0),fwKind),vec3(.84,.83,.84),fwDown),vec3(1.0),smoothstep(mix(.02+.16*fwShut,.34,fwKind),mix(.44+.24*fwShut,1.0,fwKind),fwT))*mix(vec3(1.0),mix(vec3(.55,.53,.555),vec3(.86,.85,.86),max(fwKind,.12*fwLow)),fwCover);
 // Small feathers carry a paler hem, which is what draws the rows apart.
 // Closed, only the narrow vane of a long feather shows, and the one above it lays its shade along the shaft.
 diffuseColor.rgb*=1.0-vec3(.47,.46,.41)*fwShut*(1.0-fwKind)*smoothstep(-.14,.0,vFw.z)*(1.0-smoothstep(.02,.27,vFw.z))*smoothstep(.20,.50,fwT)*(1.0-.5*smoothstep(.80,1.0,fwT));
 diffuseColor.rgb*=1.0+fwKind*(1.0-fwDown)*(.16*smoothstep(.74,1.0,max(fwT,fwE*.96))-.05);
 // The shaft, warmer and a little darker than the vane it carries.
 float fwS=mix(.0125,.010,fwKind)*(1.2-1.05*fwT);
 diffuseColor.rgb*=1.0-vec3(.20,.24,.30)*exp(-pow(fwA/(fwS*2.0+1e-4),2.0))*(1.0-fwKind*.6)*(1.0-fwDown)*(1.0-smoothstep(.70,.96,fwT))*(1.0-smoothstep(fwS*3.0,fwS*9.0,fwidth(vFw.z)));
 if(fwShade.x>0.0)diffuseColor.rgb=mix(diffuseColor.rgb,dot(diffuseColor.rgb,vec3(.2126,.7152,.0722))*vec3(1.020,.999,.955),.70);`)
    .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
 // The sun that only grazes the underside would pick out single feathers there, so it comes in gently.
 #if NUM_DIR_LIGHTS > 0
  // (On the lining as well as on the backs of the long feathers, or every scrap of it would shine between them.)
  if(!gl_FrontFacing||fwUnder>.5)reflectedLight.directDiffuse*=mix(.16,1.0,smoothstep(.12,.70,dot(normal,directionalLights[0].direction)));
 #endif
 // A pale wing is pearl grey underneath, whatever lies below: what the ground throws up loses most of its colour there.
 #if NUM_HEMI_LIGHTS > 0
  {float low=fwPearl*smoothstep(.45,-.35,dot(normal,hemisphereLights[0].direction));vec3 a=reflectedLight.indirectDiffuse;
   reflectedLight.indirectDiffuse=mix(a,dot(a,vec3(.30,.55,.15))*(fwShade.x>0.0?vec3(1.22):vec3(1.14,1.21,1.38)),.92*low)+low*.24*hemisphereLights[0].skyColor*BRDF_Lambert(diffuseColor.rgb);}
 #endif
 // The recipe of the coat and the mane beside it, so that wing and horse are one white in every light.
 if(fwShade.x>0.0){
  vec3 sky=reflectedLight.indirectDiffuse*fwShade/max(material.diffuseColor,vec3(.001));const vec3 lum=vec3(.2126,.7152,.0722);
  reflectedLight.indirectDiffuse=mix(sky,vec3(dot(sky,lum)),.62)*material.diffuseColor;
  reflectedLight.indirectSpecular=mix(reflectedLight.indirectSpecular,vec3(dot(reflectedLight.indirectSpecular,lum)),.75)*.7;
  #ifdef USE_SHEEN
   sheenSpecularIndirect=vec3(dot(sheenSpecularIndirect,lum));
  #endif
  #if NUM_DIR_LIGHTS > 0
   {vec3 sun=max(dot(normal,directionalLights[0].direction),0.0)*directionalLights[0].color*material.diffuseColor*RECIPROCAL_PI;reflectedLight.directDiffuse+=max(sun-reflectedLight.directDiffuse,vec3(0.0))*.26;}
  #endif
 }`)
    .replace('#include <opaque_fragment>',`
 // Thin vanes pass the sun through; the light comes from the scene's own sun, so there is none at night.
 #if NUM_DIR_LIGHTS > 0
  float fwBack=max(0.0,-dot(normal,directionalLights[0].direction));
  outgoingLight+=diffuseColor.rgb*mix(directionalLights[0].color,vec3(dot(directionalLights[0].color,vec3(.3,.5,.2))),.35+.45*fwPearl)*(pow(fwBack,1.3)*mix(.24,.22-.05*fwShut,fwKind)*mix(.34,1.0,smoothstep(.10,.60,fwT))*(1.0-.55*exp(-pow(vFw.z/.03,2.0))));
  // Down is loose: light goes round it, so that one standing edge on to the sun is not a dark flake.
  {float d=dot(normal,directionalLights[0].direction);outgoingLight+=diffuseColor.rgb*directionalLights[0].color*fwKind*(1.0-smoothstep(-.60,-.05,vFw.y))*.42*(max(0.0,(d+.75)/1.75)-max(0.0,d));}
 #endif
 // So does the daylight above: without it the underside would show only the colour of the ground.
 #if NUM_HEMI_LIGHTS > 0
  outgoingLight+=diffuseColor.rgb*(dot(hemisphereLights[0].skyColor,vec3(.38,.36,.26))*RECIPROCAL_PI*.85*smoothstep(-.35,.9,-dot(normal,hemisphereLights[0].direction)));
 #endif
 {float w=1.0-fwFlow.z*(.5+.5*sin(fwT*fwFlow.x+vFw.y*7.0+vFw.x*2.0-fwTime*fwFlow.y*6.283)),r=mix(smoothstep(.25,1.0,fwT),pow(fwT,5.0),fwFlow.w);
  outgoingLight+=mix(fwGlow,fwGlow2,smoothstep(.55,1.0,vFw.y))*(w*r*mix(1.0,.30,fwKind));}
#include <opaque_fragment>`);
  };
  mat.customProgramCacheKey=()=>'feathered-wing-30';live.add(mat);return mat;
 }
 /* The shadow bends as the feather does. */
 let depth=null;
 function shadowMaterial(){
  if(depth)return depth;depth=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,side:THREE.DoubleSide});
  depth.onBeforeCompile=sh=>{sh.vertexShader=HEAD+sh.vertexShader.replace('#include <begin_vertex>',BEND)
   // Two fingers farther from the light than it is: feathers lying on one another draw no blots, all else still falls in shade.
   .replace('#include <project_vertex>','#include <project_vertex>\n mvPosition.z-=.03;gl_Position=projectionMatrix*mvPosition;');};depth.customProgramCacheKey=()=>'feathered-wing-shadow-5';return depth;
 }
 /* shoulder: the wearer has one, so the wing grows out of it; coat: its colour, for the down there. */
 function build({shoulder,coat}={}){
  const a=assets(),mats=[material(0),material(1)],dyn=(n,w)=>{const b=new THREE.InstancedBufferAttribute(new Float32Array(n*w),w);b.setUsage(THREE.DynamicDrawUsage);return b;};
  const inst=kinds.map(r=>dyn(r.length,16)),flex=kinds.map(r=>dyn(r.length,4)),colors=kinds.map(r=>new THREE.InstancedBufferAttribute(new Float32Array(r.length*3),3));
  // Outlines and fixed numbers are shared; only the bend of each feather belongs to this pair.
  const geos=a.shape.map(level=>level.map((g,i)=>{const o=new THREE.BufferGeometry();for(const n of ['position','normal','uv','fwEdge'])o.setAttribute(n,g.attributes[n]);o.setIndex(g.index);o.setAttribute('fwFixed',a.fixed[i]);o.setAttribute('fwFlex',flex[i]);return o;}));
  // A wearer without a shoulder to show gets none of its down.
  const data={kind:'feather',mats,inst,flex,colors,geos,shoulder:!!shoulder,coat:coat||null,uniforms:mats.map(x=>x.userData.feather),nC:covert.length,lod:1,tick:0,seen:0,still:-1,when:-9,face:new Float32Array(flight.length),need:9,asleep:false,last:null};
  const eye=new THREE.Vector3(),here=new THREE.Vector3(),centre=new THREE.Vector3(.95,.25,-.65);
  /* How near this camera is: 0 within arm's reach, 3 far off. The game's own view, 8 m behind the horse, is 11. */
  const step=camera=>{const d=eye.setFromMatrixPosition(camera.matrixWorld).distanceTo(here.setFromMatrixPosition(pair[0].matrixWorld))*Math.tan(camera.fov*.00873)/.36,now=data.lod;
   return d<(now>0?5.5:6.5)?0:d<(now>1?15:18)?1:d<(now>2?34:40)?2:3;};
  const plain=camera=>camera?.isPerspectiveCamera&&!camera.isArrayCamera;
  const look=(renderer,scene,camera)=>{if(!plain(camera))return;data.seen=data.tick;data.need=Math.min(data.need,step(camera));};
  /* The engine asks each mesh for its view just before it reads what to draw (Object3D.renderView). So when the camera
     jumps close, the very same frame already shows the full plumage; only going coarser waits for the next pose. */
  const view=mesh=>({active:false,count:0,mesh,kind:'feather',dispose(){},select(frustum,camera){if(!plain(camera)||frustum&&!frustum.intersectsObject(mesh))return;
   const want=step(camera),late=want<data.lod&&data.lod>2;data.need=Math.min(data.need,want);if(want<data.lod)show(pair,want);
   if((late||data.asleep)&&data.last){data.seen=data.tick;pose(pair,...data.last);}}});
  const make=sgn=>{
   const pivot=new THREE.Group();pivot.scale.set(sgn,1,1);
   for(const i of [0,1]){const mesh=new THREE.InstancedMesh(geos[1][i],mats[i],kinds[i].length);mesh.instanceMatrix=inst[i];mesh.instanceColor=colors[i];mesh.boundingSphere=new THREE.Sphere(centre,3.1);mesh.castShadow=mesh.receiveShadow=true;mesh.userData.actorPart=true;mesh.customDepthMaterial=shadowMaterial();mesh.name=i?'WingCoverts':'WingFlightFeathers';mesh.renderView=view(mesh);if(!i)mesh.onBeforeRender=look;
    // The small feathers lie within the shadow of the big rows, so only those are drawn into it.
    else{let all=0;mesh.onBeforeShadow=()=>{all=mesh.count;mesh.count=Math.min(all,cast);};mesh.onAfterShadow=()=>{mesh.count=all;};}
    pivot.add(mesh);}
   pivot.userData=sgn<0?Object.assign(data,{sgn}):{...data,sgn};return pivot;
  };
  const pair=[make(-1),make(1)];tint(pair[0],null);pose(pair,0,0,0);return pair;
 }
 /* Distance decides how much of the plumage is drawn: the nearest camera since the last pose has its way. */
 function show(pair,lod){const u=pair[0].userData;u.lod=lod;for(const p of pair)p.children.forEach((mesh,i)=>{mesh.geometry=u.geos[lod][i];mesh.count=i?(lod>2?half:u.nC):flight.length;});}
 function level(pair){const u=pair[0].userData,want=u.need;u.need=9;if(want<9&&want!==u.lod)show(pair,want);}
 function tint(pivot,type,ramp){
  const u=pivot?.userData;if(u?.kind!=='feather'||u.sgn>0)return;                 // the pair shares its colours: the left wing tints both
  let P=WING_PALETTES[type||'white'];
  if(!P){const c=(ramp||['#444','#999','#eee']).map(v=>new THREE.Color(v)),mx=(a,b,t)=>'#'+a.clone().lerp(b,t).getHexString();P={cov:mx(c[0],c[1],.35),sec:mx(c[0],c[1],.75),prim:mx(c[1],c[2],.25),tip:mx(c[1],c[2],.75),glow:'#'+c[1].getHexString(),g:.03,sheen:'#'+c[2].getHexString()};}
  const cov=new THREE.Color(P.cov),sec=new THREE.Color(P.sec),prim=new THREE.Color(P.prim),coat=new THREE.Color(P.coat||u.coat||P.cov),pale=new THREE.Color(P.lin||'#d6d6d9'),arm=P.arm?new THREE.Color(P.arm):null,c=new THREE.Color();
  // White is never only white: scales, down and lining take the cast of the coat they grow out of, cool or warm.
  if(P.pearl&&u.coat){const h=new THREE.Color(u.coat),l=3/(h.r+h.g+h.b);for(const x of [cov,coat,pale]){x.r*=h.r*l;x.g*=h.g*l;x.b*=h.b*l;}}
  kinds.forEach((rows,kind)=>{rows.forEach((r,i)=>{
   if(!kind)c.copy(sec).lerp(prim,smooth(.35,.75,r.span));
   else if(r.body)c.copy(cov).lerp(coat,smooth(.10,.95,r.fluff+r.j2*.22)).multiplyScalar(.80);
   else c.copy(cov).lerp(sec,Math.pow(r.c,2.1)).lerp(prim,.35*smooth(.6,1,r.span)*r.c);
   // The first scales of the arm still have something of the coat.
   if(kind&&!r.body&&!r.under){const q=1-smooth(.10,1.15,r.s+r.j2*.30);c.lerp(coat,.55*q*(1-.8*r.c)).multiplyScalar(1+.20*q*(1-r.c));}
   if(P.pearl&&(r.under||r.row===7))c.lerp(pale,(r.under?.30+.52*r.c:.34)*P.pearl);
   // A real bird: the lining has its own colour, and the shoulder is a shade deeper.
   if(P.lin){if(r.under)c.lerp(pale,.90);else if(r.body)c.lerp(pale,.8*r.v*smooth(.2,-.6,Math.sin(r.th)));else if(kind&&arm)c.lerp(arm,.75*(1-smooth(.05,.55,r.c)));}
   // The down below the shoulder passes over into the lining.
   if(P.pearl&&r.body)c.lerp(pale,.7*r.v*smooth(.2,-.6,Math.sin(r.th))*P.pearl);
   c.multiplyScalar(r.shade*(1+r.j*(kind?.13:.05)));c.toArray(u.colors[kind].array,3*i);
  });u.colors[kind].needsUpdate=true;});
  u.mats.forEach((mat,i)=>{const f=mat.userData.feather,g=P.glow?P.g:0,w=P.flow||[0,0,0];f.fwTip.value.set(P.tip);f.fwTip2.value.set(P.tip2||P.tip);f.fwGlow.value.set(P.glow||'#000').multiplyScalar(g);f.fwGlow2.value.set(P.glow2||P.glow||'#000').multiplyScalar(g);f.fwFlow.value.set(w[0],w[1],w[2],P.ember?1:0);f.fwPearl.value=P.pearl||0;{const d=(i?P.covert:P.flight)||[0,0,0,0];f.fwBird.value.fromArray(d);f.fwInk.value.set(P.ink||'#000');f.fwInk2.value.set(P.ink2||'#fff');f.fwWrist.value.fromArray(i&&P.wrist||[-9,9]);}f.fwShade.value.fromArray(P.shade||[0,0,0]);mat.sheenColor.set(P.sheen||'#fff');mat.specularIntensity=P.lin?.22:1;});
 }
 function disposePair(pair){const u=pair?.[0]?.userData;for(const pivot of pair||[]){pivot.removeFromParent();for(const o of pivot.children)o.dispose?.();}for(const level of u?.geos||[])for(const g of level)g.dispose();for(const mat of u?.mats||[]){live.delete(mat);mat.dispose();}}
 return {build,pose:(pair,open,beat,t,m)=>{level(pair);pose(pair,open,beat,t,m);},tint,disposePair,count:flight.length+covert.length,rows:{flight,covert},get ready(){return assets().ready||Promise.resolve();},
  dispose(){if(shared){for(const l of shared.shape)for(const g of l)g.dispose();shared.map.dispose();shared.normal.dispose();shared=null;}depth?.dispose();depth=null;}};
}
