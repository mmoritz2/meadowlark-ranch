/* Feathered wings for the winged horses: big, layered, and proud when they are shut.
 *
 * Laid out like a bird's: humerus, forearm and hand; ten primaries on the hand, fourteen secondaries on the
 * forearm, tertials at the elbow, and over their roots the greater, median and lesser coverts, the marginals that
 * turn round the leading edge and a lining below. A sleeve of down over the shoulder muscle carries the plumage out of the horse's coat.
 *
 * Shut, the wing is held the way a swan holds his when he shows off, never laid flat: the arm dips behind the neck
 * and sweeps back along the barrel to a wrist beside the saddle, and from there the long feathers stand out behind
 * like an open hand, from well above the croup down to the belly line. With somebody in the saddle the same arm
 * rises over the thigh and arches down again to the wrist (`ride`).
 *
 * The arm is a smooth curve of 31 stations and every feather hangs on it by one number, s: 0 the shoulder, 1 the
 * elbow, 2 the wrist, 3 the fingertip. A pose is three bones; the feathers keep their own angles in the plane of
 * the wing, so opening is one rolling movement and not a cross-fade.
 *
 * Every feather is one instance of two small meshes, so a pair of wings is four draw calls. Both wings share one
 * set of instances; the left pivot is mirrored. */
const D2R=Math.PI/180,TAU=Math.PI*2;
const clamp01=v=>v<0?0:v>1?1:v,smooth=(a,b,x)=>{const t=clamp01((x-a)/(b-a));return t*t*(3-2*t);},mix=(a,b,t)=>a+(b-a)*t;
/* a gentle curve through [x,y] points */
const through=pts=>x=>{if(x<=pts[0][0])return pts[0][1];for(let i=1;i<pts.length;i++)if(x<=pts[i][0]){const a=pts[i-1],b=pts[i];return mix(a[1],b[1],smooth(0,1,(x-a[0])/(b[0]-a[0]))*.45+(x-a[0])/(b[0]-a[0])*.55);}return pts[pts.length-1][1];};

/* ---- one feather ------------------------------------------------------------------------------ */
/* Half width of the vane at t (0 quill, 1 tip). +1 is the narrow vane that cuts the air, -1 the broad one behind
   the shaft, which the next feather in covers. */
function vane(t,side,covert){
 if(covert){const a=smooth(-.34,.40,t),b=t>.50?Math.pow(Math.max(0,1-Math.pow((t-.50)/.50,2.5)),.50):1;return a*b*.52;}
 const a=.10+.90*smooth(.015,.20,t),from=side>0?.66:.76,b=t>from?Math.pow(Math.max(0,1-Math.pow((t-from)/(1-from),side>0?1.7:2.1)),.60):1;
 return a*b*(side>0?.36:.64);
}
function featherShape(THREE,seg,narrow,broad,covert){
 const pos=[],uv=[],idx=[],n=narrow+broad+1;
 for(let i=0;i<seg;i++){
  // Spend the rows where the outline turns, toward the tip.
  const u=i/seg,t=1-Math.pow(1-u,covert?2:2.1);
  for(let j=-broad;j<=narrow;j++){
   const side=j<0?-1:1,f=j<0?-j/broad:j/narrow,w=f*vane(t,side,covert);
   // Both vanes fall away from the shaft, the narrow one more steeply.
   pos.push(t,.03-(covert?.15:side>0?.26:.22)*Math.pow(w,1.4),side*w);
   uv.push((covert?.75:.25)-side*w*.24/.62,.006+t*.988);
  }
 }
 pos.push(1,.03,0);uv.push(covert?.75:.25,.994);                             // the tip is one point
 for(let i=0;i<seg;i++)for(let j=0;j<n-1;j++){const a=i*n+j,b=a+n;if(i===seg-1)idx.push(a,a+1,seg*n);else idx.push(a,a+1,b,a+1,b+1,b);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g;
}

/* ---- the arm ----------------------------------------------------------------------------------- */
/* In the wing's own frame: x out from the horse, y up, z forward. bone: where humerus, forearm and hand point;
   up: which way the upper face of the wing looks there. */
const POSES={
 open:{root:[-.02,.085,-.02],len:[.52,.74,.48],bone:[[.80,.44,-.12],[.93,.15,.32],[.97,-.03,-.20]],up:[[-.35,1,-.14],[-.10,1,-.12],[.05,1,-.08]]},
 fold:{root:[.02,-.02,.03],len:[.33,.47,.30],bone:[[.58,-.40,-.72],[.16,.03,-1],[.10,-.20,-.97]],up:[[1,.44,.42],[1,.16,.14],[1,.05,.14]]},
 ride:{root:[0,.035,.035],len:[.38,.48,.30],bone:[[.64,.52,-.57],[.24,-.03,-.97],[-.02,-.20,-.98]],up:[[.86,.16,.80],[1,.10,.26],[1,.12,.02]]},
 // Showing off: lifted off the flank and half open, the whole fan turned out.
 show:{root:[0,.04,.01],len:[.42,.58,.38],bone:[[.72,.30,-.62],[.60,.34,-.72],[.46,.16,-.87]],up:[[.55,.30,.78],[.72,.12,.66],[.84,.06,.50]]},
};
const NS=31,WAVE=[0,.34,.80];                         // stations; how far each bone trails the shoulder in a beat
function quatOf(b,up){                                  // x: along the bone, y: the upper face
 let [bx,by,bz]=b;let l=Math.hypot(bx,by,bz);bx/=l;by/=l;bz/=l;let [nx,ny,nz]=up;const k=nx*bx+ny*by+nz*bz;nx-=k*bx;ny-=k*by;nz-=k*bz;l=Math.hypot(nx,ny,nz);nx/=l;ny/=l;nz/=l;
 const zx=by*nz-bz*ny,zy=bz*nx-bx*nz,zz=bx*ny-by*nx,tr=bx+ny+zz;let q;
 if(tr>0){const s=Math.sqrt(tr+1)*2;q=[(nz-zy)/s,(zx-bz)/s,(by-nx)/s,s/4];}
 else if(bx>ny&&bx>zz){const s=Math.sqrt(1+bx-ny-zz)*2;q=[s/4,(nx+by)/s,(zx+bz)/s,(nz-zy)/s];}
 else if(ny>zz){const s=Math.sqrt(1+ny-bx-zz)*2;q=[(nx+by)/s,s/4,(zy+nz)/s,(zx-bz)/s];}
 else{const s=Math.sqrt(1+zz-bx-ny)*2;q=[(zx+bz)/s,(zy+nz)/s,s/4,(by-nx)/s];}
 return q;
}
const POSE=Object.fromEntries(Object.entries(POSES).map(([k,p])=>[k,{root:p.root,len:p.len,q:p.bone.map((b,i)=>quatOf(b,p.up[i]))}]));
function slerp(o,a,b,t){let d=a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3],s=1;if(d<0){d=-d;s=-1;}let u=1-t,v=t;if(d<.9995){const h=Math.acos(d),k=1/Math.sin(h);u=Math.sin(u*h)*k;v=Math.sin(v*h)*k;}v*=s;
 const x=a[0]*u+b[0]*v,y=a[1]*u+b[1]*v,z=a[2]*u+b[2]*v,w=a[3]*u+b[3]*v,l=1/Math.sqrt(x*x+y*y+z*z+w*w);o[0]=x*l;o[1]=y*l;o[2]=z*l;o[3]=w*l;return o;}
function mul(o,a,b){const ax=a[0],ay=a[1],az=a[2],aw=a[3],bx=b[0],by=b[1],bz=b[2],bw=b[3];o[0]=aw*bx+ax*bw+ay*bz-az*by;o[1]=aw*by-ax*bz+ay*bw+az*bx;o[2]=aw*bz+ax*by-ay*bx+az*bw;o[3]=aw*bw-ax*bx-ay*by-az*bz;return o;}
const turn=(o,x,y,z,a)=>{const s=Math.sin(a*.5);o[0]=x*s;o[1]=y*s;o[2]=z*s;o[3]=Math.cos(a*.5);return o;};
/* The three bones, bent into one smooth curve with a frame at every station: pos, bone and face directions. */
const STATION=9,H=.30;                                  // px py pz  bx by bz  nx ny nz
function arm(out,root,len,q){
 const J=arm.J||(arm.J=new Float64Array(12)),B=arm.B||(arm.B=new Float64Array(9)),r=arm.r||(arm.r=[0,0,0,1]);
 J[0]=root[0];J[1]=root[1];J[2]=root[2];
 for(let i=0;i<3;i++){const [x,y,z,w]=q[i];B[i*3]=1-2*(y*y+z*z);B[i*3+1]=2*(x*y+z*w);B[i*3+2]=2*(x*z-y*w);for(let k=0;k<3;k++)J[i*3+3+k]=J[i*3+k]+B[i*3+k]*len[i];}
 const at=(s,k)=>{const i=s<1?0:s<2?1:2;return J[i*3+k]+B[i*3+k]*len[i]*(s-i);};
 for(let n=0;n<NS;n++){
  const s=n*3/(NS-1),o=n*STATION;
  for(let k=0;k<3;k++)out[o+k]=(at(s-H,k)+2*at(s,k)+at(s+H,k))*.25;
  if(s<=.55)slerp(r,q[0],q[0],0);else if(s<1.45)slerp(r,q[0],q[1],smooth(.55,1.45,s));else if(s<1.55)slerp(r,q[1],q[1],0);else if(s<2.45)slerp(r,q[1],q[2],smooth(1.55,2.45,s));else slerp(r,q[2],q[2],0);
  const x=r[0],y=r[1],z=r[2],w=r[3];
  out[o+3]=1-2*(y*y+z*z);out[o+4]=2*(x*y+z*w);out[o+5]=2*(x*z-y*w);
  out[o+6]=2*(x*y-z*w);out[o+7]=1-2*(x*x+z*z);out[o+8]=2*(y*z+x*w);
 }
 return out;
}

/* ---- the plumage ------------------------------------------------------------------------------- */
function plumage(){
 const st={};for(const k of Object.keys(POSE))st[k]=arm(new Float32Array(NS*STATION),POSE[k].root,POSE[k].len,POSE[k].q);
 const frameAt=(k,s)=>{const f=Math.min(2.999,Math.max(0,s))/3*(NS-1),i=Math.floor(f),u=f-i,a=st[k];return [0,1,2,3,4,5].map(j=>mix(a[i*STATION+3+j],a[(i+1)*STATION+3+j],u));};
 // How steeply the arm itself runs there, seen from the side; and the angle in the wing at which a feather is seen to rise by `up`.
 const slope=(k,s)=>{const b=frameAt(k,s);return Math.atan2(b[1],Math.max(.15,-b[2]))/D2R;};
 const inPlane=(k,s,up)=>{const [bx,by,bz,nx,ny,nz]=frameAt(k,s),ty=nz*bx-nx*bz,tz=nx*by-ny*bx,c=Math.cos(up*D2R),q=Math.sin(up*D2R);let a=Math.atan2(-(ty*c+tz*q),by*c+bz*q);
  const y=ty*Math.cos(a)+by*Math.sin(a),z=tz*Math.cos(a)+bz*Math.sin(a);if(y*q-z*c<0)a+=Math.PI;return Math.atan2(Math.sin(a),Math.cos(a))/D2R;};
 // Where the long feathers point. Open: degrees out from straight back. Shut: degrees up from level.
 const OPEN=through([[0,0],[1,7],[2,20],[2.25,31],[2.6,52],[3,82]]);
 const FOLD=through([[0,6],[.6,14],[1,20],[1.6,38],[2,52],[2.12,49],[3,-21]]);
 const RIDE=through([[0,46],[.6,42],[1,35],[1.6,42],[2,52],[2.12,49],[2.7,11],[3,-9]]);
 const rows=[];let k=0;
 const add=(kind,s,o)=>{
  const j=((k*2654435761)%997)/997-.5,j2=((k++*1597334677)%991)/991-.5,c=o.c??1;
  const bo=frameAt('open',s),ef=slope('fold',s),er=slope('ride',s);
  // Close to the leading edge the small feathers follow the arm; farther back they turn with the long ones.
  const up=mix(ef+5,FOLD(s),c),upR=mix(er+5,RIDE(s),c),jit=kind?j*7:j*1.6;
  rows.push({kind,s,j,j2,c,chord:0,lift:0,len:.3,lenF:1,wid:.1,op:0,wrap:0,under:0,rho:.10,flex:0,load:0,sick:0,emarg:0,open:0,late:0,span:s/3,shade:1,lod:0,row:0,deep:0,body:0,v:0,th:0,fluff:0,
   aO:(OPEN(s)*(kind?mix(.55,1,c):1)-Math.atan2(bo[2],bo[0])/D2R+jit+(o.turn||0))*D2R,aF:(inPlane('fold',s,up)+jit)*D2R,aR:(inPlane('ride',s,upR)+jit)*D2R,up:up*D2R,lean:smooth(-.4,.9,FOLD(s)*D2R)*Math.min(1,c*1.5),...o});
 };
 // Flight feathers.
 const PLEN=[1.17,1.24,1.31,1.37,1.42,1.45,1.46,1.42,1.33,1.19];
 for(let i=0;i<10;i++){const u=i/9,out=smooth(.25,1,u);add(0,2.05+.92*Math.pow(u,.96),{len:PLEN[i],wid:.262-.052*u,chord:-.015,lift:-.012-.0042*i,op:-.02,rho:.18,flex:-.075,load:.10+.13*out,sick:.055+.075*out,emarg:smooth(.30,.62,u),open:.62,deep:i,late:.10*u,span:.62+.38*u,shade:1});}
 for(let i=0;i<14;i++){const u=i/13;add(0,1.02+.98*u,{len:.90+.24*u,lenF:mix(.56,.86,u),wid:.232,chord:-.015,lift:.004-.0012*i,op:-.03,rho:.18,flex:-.070,load:.06,sick:.035,open:.42,span:.34+.28*u,shade:.985});}
 for(let i=0;i<7;i++){const u=i/6;add(0,.36+.60*u,{len:.62+.25*u,lenF:mix(.50,.56,u),wid:.215,chord:-.01,lift:.020-.0022*i,op:-.03,rho:.18,flex:-.06,load:.03,sick:.03,open:.20,span:.12+.2*u,shade:.97});}
 // Coverts, row upon row, each shorter and nearer the leading edge. Shut, the wing turns a corner at the wrist;
 // the ones that stand on it are a little shorter, or they would stick out.
 let row=0;const cover=(n,s0,s1,o,len)=>{const at=row++;for(let i=0;i<n;i++){const u=(i+.5)/n,s=mix(s0,s1,u);add(1,s,{...o,len:len(s),lenF:(o.lenF||1)*(1-.17*o.c*Math.exp(-(((s-2)/.20)**2))),lod:i%2,lift:(o.lift||0),span:s/3,row:at});}};
 const tipward=(a,b,c)=>through([[0,a],[1.2,b],[2,b],[3,c]]);
 cover(34,.22,2.96,{wid:.178,chord:-.012,lift:.022,op:-.050,c:.96,rho:.13,flex:-.09,load:.03,shade:1,lenF:.95},through([[0,.40],[1.2,.47],[2,.56],[2.6,.60],[3,.46]]));
 cover(36,.17,2.95,{wid:.158,chord:.004,lift:.042,op:-.062,c:.88,rho:.125,flex:-.095,shade:1},through([[0,.33],[1.2,.385],[2,.47],[2.6,.49],[3,.36]]));
 cover(38,.12,2.94,{wid:.138,chord:.028,lift:.060,op:-.074,c:.76,rho:.12,flex:-.10,shade:1},through([[0,.27],[1.2,.32],[2,.40],[2.6,.40],[3,.27]]));
 cover(42,.08,2.92,{wid:.112,chord:.058,lift:.073,op:-.09,c:.60,rho:.11,flex:-.11,shade:.985},through([[0,.195],[1.2,.215],[2,.27],[2.6,.25],[3,.17]]));
 cover(46,.05,2.90,{wid:.090,chord:.088,lift:.069,op:-.06,c:.40,rho:.09,flex:-.12,shade:.97},tipward(.150,.155,.105));
 cover(50,.03,2.88,{wid:.078,chord:.110,lift:.050,op:.03,c:.22,rho:.07,flex:-.13,wrap:.30,shade:.955},tipward(.118,.118,.085));
 // The marginals turn over the leading edge, which gives the wing its rounded front.
 cover(50,.02,2.87,{wid:.072,chord:.126,lift:.021,op:.08,c:.08,wrap:.95,rho:.05,flex:-.13,shade:.98},tipward(.100,.098,.072));
 cover(44,.02,2.86,{wid:.074,chord:.128,lift:-.010,op:-.05,c:.05,wrap:2.1,rho:.05,flex:-.10,shade:1.0},tipward(.098,.095,.070));
 // The lining underneath, longest first.
 cover(26,.25,2.92,{wid:.165,chord:-.010,lift:-.030,op:.050,c:.92,under:1,rho:-.08,flex:.05,shade:1.12},tipward(.34,.40,.30));
 cover(30,.15,2.90,{wid:.120,chord:.040,lift:-.040,op:.035,c:.65,under:1,rho:-.07,flex:.06,shade:1.10},tipward(.21,.24,.15));
 cover(34,.08,2.88,{wid:.088,chord:.124,lift:-.022,op:-.25,c:.30,under:1,rho:-.05,flex:.06,shade:1.08},tipward(.14,.15,.10));
 // Alula: the little thumb on the wrist.
 for(let i=0;i<4;i++)add(1,2.02+.035*i,{len:.27-.030*i,wid:.082,chord:.090+.006*i,lift:.056+.006*i,c:.25,turn:16+5*i,rho:.05,flex:-.08,shade:.99});
 // The shoulder: rows of down round the muscle that carries the arm, from under the skin to well along the humerus.
 for(let v=0;v<SLEEVE.rows;v++)for(let i=0;i<SLEEVE.round;i++){
  const u=v/(SLEEVE.rows-1);
  add(1,.05,{body:1,v:u*.88,th:(i+(v%2)*.5)/SLEEVE.round*TAU,len:mix(.110,.145,u),wid:mix(.100,.080,u),lift:mix(-.018,-.004,smooth(0,.35,u)),c:0,rho:.02,flex:-.03,fluff:1-u,span:-1,shade:1,lod:(i+v)%2,row:-1});
 }
 // From far off half the small feathers will do, so those come first; and first among them the few big rows whose
 // shadow is the shadow of them all.
 const flight=rows.filter(r=>!r.kind),covert=rows.filter(r=>r.kind).map(r=>({...r,order:r.lod*2+(r.row>=0&&r.row<3||r.row===5||r.row===8?0:1)})).sort((a,b)=>a.order-b.order);
 return {flight,covert,half:covert.filter(r=>!r.lod).length,cast:covert.filter(r=>!r.order).length};
}

/* The muscle of the shoulder, in the wing's own frame: a ring on the horse's side that rises and closes round the arm.
   by, bz, ry, rz, back: the ring on the skin, which ends ahead of the saddle cloth; to: how far along the arm it reaches; n, l, fore: the ring there, across and
   along the wing, and how far it lies toward the leading edge. */
const SLEEVE={rows:8,round:13,by:-.015,bz:.066,ry:.135,rz:.135,back:.078,to:.52,n:.042,l:.080,fore:.022};

export const WING_PALETTES={
 // small feathers on the arm, secondaries, primaries, the tips; tip2 carries a second colour out along the hand;
 // pearl: how little of the ground's colour shows on the underside
 griffin:{cov:'#9a6a30',sec:'#a97a3c',prim:'#6e4b26',tip:'#38261a',sheen:'#ffe0aa'},
 white:{pearl:1,coat:'#d6d7dc',cov:'#9d9ba2',sec:'#c2bdb7',prim:'#cfcac4',tip:'#dedad4',sheen:'#ffffff'},
 fire:{coat:'#5a2412',cov:'#33100a',sec:'#7c220c',prim:'#a83a10',tip:'#e8862c',glow:'#ff5a14',g:.34,flow:[5,.55,.75],ember:1,sheen:'#ffb070'},
 aurora:{cov:'#173c40',sec:'#2f7c74',prim:'#4aa694',tip:'#a8f0cf',tip2:'#8f86e6',glow:'#3fe0a8',glow2:'#6a5cff',g:.11,flow:[4,.35,.65],sheen:'#b8ffe4'},
 galaxy:{cov:'#14142c',sec:'#262350',prim:'#4a4384',tip:'#b0a6de',tip2:'#7fa6e8',glow:'#7a6ae0',g:.07,flow:[3,.3,.5],sheen:'#a8a0ff'},
 shadow:{cov:'#0f0d14',sec:'#17141f',prim:'#211c2e',tip:'#4a3f6a',glow:'#5a3ab0',g:.035,flow:[3,.25,.5],sheen:'#8f7cd0'},
 ice:{pearl:.7,cov:'#7d95a6',sec:'#b4c8d4',prim:'#cddce4',tip:'#f2f9fc',glow:'#9fd8f0',g:.035,sheen:'#e8f8ff'},
 eclipse:{cov:'#0d0a09',sec:'#191210',prim:'#2a1c12',tip:'#b0762c',glow:'#e08a2a',g:.07,flow:[4,.3,.5],ember:1,sheen:'#ffc070'},
 gloom:{cov:'#1b1822',sec:'#292434',prim:'#393249',tip:'#6c6188',glow:'#6a50b0',g:.025,sheen:'#a090d0'},
 moonlit:{pearl:.8,cov:'#5f6875',sec:'#98a0ac',prim:'#b9c0ca',tip:'#eef1f6',glow:'#c0d0f0',g:.020,sheen:'#eef4ff'},
};

/* The plumage and the arm are the same for every THREE, so they are laid out once. */
let LAID=null;
export function createFeatheredWings(THREE){
 const {flight,covert,half,cast}=LAID||(LAID=plumage()),kinds=[flight,covert],live=new Set();
 let shared=null;
 const texel=(r,g,b)=>{const t=new THREE.DataTexture(new Uint8Array([r,g,b,255]),1,1);t.needsUpdate=true;return t;};
 function assets(){
  if(shared)return shared;
  // Within arm's reach; the usual view; across a field; far. A feather keeps its rounded outline and gives up its curve.
  const shape=[[18,3,8],[12,2,6],[8,2,4],[4,1,3]].map(([long,across,small])=>[featherShape(THREE,long,across,across,false),featherShape(THREE,small,Math.min(2,across),Math.min(2,across),true)]);
  // sickle, notch, seed and place along the wing never change, so every pair reads the same numbers
  const fixed=kinds.map(rows=>{const a=new Float32Array(rows.length*4);rows.forEach((r,i)=>a.set([-r.sick*r.len/r.wid,r.emarg,r.j+.5,r.span],i*4));return new THREE.InstancedBufferAttribute(a,4);});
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
 const Q=[[0,0,0,1],[0,0,0,1],[0,0,0,1]],q0=[0,0,0,1],q1=[0,0,0,1],LEN=[0,0,0],ROOT=[0,0,0],S=new Float32Array(NS*STATION),S0=arm(new Float32Array(NS*STATION),POSE.fold.root,POSE.fold.len,POSE.fold.q);
 const CALM={ride:0,run:0,show:0,amp:1,glide:0,flare:0,breath:0,bob:0,ruffle:0,wave:0,bank:0,speed:0,snug:0};
 const drop=[0,0,0],lifting=[0,0,0],P0=[0,0,0],P1=[0,0,0],P2=[0,0,0],RING=new Float64Array(16);
 /* Where the muscle ends, from the arm as it is now: centre, bone, face across and toward the leading edge. */
 function ring(){const f=SLEEVE.to*(NS-1)/3,a=f|0,w=f-a,p=a*STATION,q=p+STATION;for(let k=0;k<9;k++)RING[k]=S[p+k]*(1-w)+S[q+k]*w;
  const [,,,bx,by,bz,Nx,Ny,Nz]=RING;RING[9]=by*Nz-bz*Ny;RING[10]=bz*Nx-bx*Nz;RING[11]=bx*Ny-by*Nx;for(let k=0;k<3;k++)RING[k]+=RING[9+k]*SLEEVE.fore;}
 /* A point on it: v from the skin (0) to the arm (1), th round it from the top toward the head. g: the skin there. */
 function sleeve(o,v,th,g){
  const G=SLEEVE,c=Math.cos(th),s=Math.sin(th),e=smooth(0,1,Math.min(1,v)),x0=g[0],tx=RING[0]-x0,ty=RING[1]-G.by,tz=RING[2]-G.bz,h=.38*Math.hypot(tx,ty,tz);
  // the middle line leans toward the arm from the start, low over the skin, and arrives along the bone
  const a=1-v,h0=a*a*a,h1=3*a*a*v,h2=3*a*v*v,h3=v*v*v,cx=h0*x0+h1*(x0+tx*.20)+h2*(RING[0]-RING[3]*h)+h3*RING[0],cy=h0*G.by+h1*(G.by+ty*.34)+h2*(RING[1]-RING[4]*h)+h3*RING[1],cz=h0*G.bz+h1*(G.bz+tz*.34)+h2*(RING[2]-RING[5]*h)+h3*RING[2];
  // its direction there, and the ring square to it, turned as little as possible from up and forward
  let ax=mix(1,RING[3],e),ay=RING[4]*e,az=RING[5]*e;const l=1/Math.hypot(ax,ay,az);ax*=l;ay*=l;az*=l;const p=1/(1+Math.max(-.6,ax));
  const ex=-ay*p*(1+ax),ey=1-ay*ay*p,ez=-ay*az*p,fx=-az*p*(1+ax),fy=-az*ay*p,fz=1-az*az*p,ux=ex*c+fx*s,uy=ey*c+fy*s,uz=ez*c+fz*s;
  const dn=(ux*RING[6]+uy*RING[7]+uz*RING[8])/G.n,dl=(ux*RING[9]+uy*RING[10]+uz*RING[11])/G.l,q=1-(1-Math.min(1,v))**2,R=mix(1/Math.hypot(c/G.ry,s/(s>0?G.rz:G.back)),1/Math.sqrt(dn*dn+dl*dl+1e-6),q)*(1-RING[12]*Math.min(1,v*1.6)*Math.max(0,-.75*s-.65*c)),k=a*a*g[1];
  o[0]=cx+ux*R+k;o[1]=cy+uy*R;o[2]=cz+uz*R;
 }

 /* open: 0 shut, 1 spread. beat: 0..1, 0 at the top of the stroke, going down first. m: what else the wing is
    doing (see wing-motion.mjs); without it the wings simply open and beat. */
 function pose(pair,open,beat,time,m){
  const u=pair[0].userData,o=clamp01(open),k=smooth(0,1,o),t=time||0;
  const M=m||CALM,up=clamp01(M.ride),snug=clamp01(M.snug||0)*(1-k),amp=(m?M.amp:1)*o*o,ride=clamp01(M.ride)*(1-k),show=clamp01(M.show)*(1-k),run=clamp01(M.run)*(1-k)*(1-show),shut=1-k;
  // Out of sight a pair is brought up to date now and then; a shut wing that is truly still, not at all.
  const lod=u.lod;u.tick=(u.tick+1)|0;
  if(!m&&o<.004&&u.still===lod)return;u.still=!m&&o<.004?lod:-1;
  if(m&&u.tick-u.seen>4&&u.tick%8)return;
  // -- the arm: shut, shown, spread, each bone a little after the one before it
  for(let i=0;i<3;i++){
   const kk=smooth(0,1,clamp01(o*1.24-.12*i)),a=POSE.fold,b=POSE.ride,c=POSE.show,d=POSE.open,sh=smooth(0,1,clamp01(show*1.2-.1*i));
   slerp(q0,a.q[i],b.q[i],ride);slerp(q0,q0,c.q[i],sh);slerp(Q[i],q0,d.q[i],kk);
   LEN[i]=mix(mix(mix(a.len[i],b.len[i],ride),c.len[i],sh),d.len[i],kk);
   if(snug)LEN[i]*=1-.12*snug;                                  // between the walls of a stall
   if(!i)for(let n=0;n<3;n++)ROOT[n]=mix(mix(mix(a.root[n],b.root[n],ride),c.root[n],sh),d.root[n],kk);
   // Half way the elbow comes up and out, so the wing unrolls over the shoulder instead of through it.
   const arch=Math.sin(Math.PI*kk)*[.42,.50,.42][i]+Math.sin(Math.PI*sh)*.10;
   if(arch>.001)mul(Q[i],turn(q1,0,0,1,arch),Q[i]);
   // -- the beat: the shoulder leads, the wrist follows, the fingers come last
   const ph=beat*TAU-WAVE[i],f=ph-.22*Math.sin(ph),down=Math.sin(f)*amp;drop[i]=Math.max(0,down);lifting[i]=Math.max(0,-down);
   // (Over a rider's knee the shoulder works less and stays higher.)
   const swing=Math.cos(f)*amp*([.50,.64,.66][i]-(i?0:.21*up))+(i?0:.18*up*k)+[.10,.02,-.02][i]*M.glide*k+[.34,.30,.10][i]*M.flare*k+.10*amp;
   mul(Q[i],turn(q1,0,0,1,swing),Q[i]);
   const sweep=-(down*[.10,.13,.10][i]+M.flare*k*.16);if(sweep)mul(Q[i],turn(q1,0,1,0,sweep),Q[i]);
   // On the way up elbow and wrist give, which draws the wing in; the hand noses down when it pushes.
   const bend=lifting[i]*[.06,-.16,.60][i]+M.glide*k*[0,0,.10][i];if(bend)mul(Q[i],Q[i],turn(q1,0,1,0,bend));
   const pitch=down*[.05,.12,.24][i]-M.flare*k*.42;if(pitch)mul(Q[i],Q[i],turn(q1,1,0,0,pitch));
   // Standing: the wing rides on the breath, and at a gallop it draws in and gives with the stride.
   if(shut>.001){const lift=(M.breath*.022+M.bob*.030+M.ruffle*.05*Math.sin(t*9+i))*shut;mul(Q[i],turn(q1,0,0,1,lift),Q[i]);if(run)mul(Q[i],turn(q1,1,0,0,[-.015,0,-.015][i]*run),Q[i]);}
  }
  ROOT[1]+=M.breath*.007*shut+.035*up*k;
  arm(S,ROOT,LEN,Q);if(u.skin){ring();RING[12]=.55*up*(1-k);}                // it is drawn in on the side of the rider's knee
  // At a gallop the fan stays open; its tips stream back instead (sweep, below).
  const fan=1+(.045*M.breath+.05*M.bob)*shut-.05*run,mid=4*k*(1-k),kc=mix(.80,1,Math.max(k,show)),kl=mix(1.22,1,k),lodCount=lod>2?half:u.nC,wide=lod>2?1.55:1;
  // -- the feathers
  for(let kind=0;kind<2;kind++){
   const rows=kinds[kind],A=u.inst[kind].array,X=u.flex[kind].array,n=kind?lodCount:rows.length;
   for(let i=0;i<n;i++){
    const r=rows[i];let px,py,pz,dx,dy,dz,nx,ny,nz,len=r.len*(1+r.j*(kind?.16:.03)),wid=r.wid*(kind?wide:1),flex=r.flex,rho=r.rho+r.j2*(kind?.03:.015),sweep=0,twist=0;
    if(r.body){
     if(!u.skin){len=1e-5;px=py=pz=0;dx=1;dy=dz=0;nx=0;ny=1;nz=0;}
     else{
      // On the muscle: which way it runs outward and which way round, then outward with a lean toward the tail.
      const g=u.skin.get(i);sleeve(P0,r.v,r.th,g);sleeve(P1,r.v+.10,r.th,g);sleeve(P2,r.v,r.th+.12,g);
      const ax=P1[0]-P0[0],ay=P1[1]-P0[1],az=P1[2]-P0[2],cx=P2[0]-P0[0],cy=P2[1]-P0[1],cz=P2[2]-P0[2];
      nx=ay*cz-az*cy;ny=az*cx-ax*cz;nz=ax*cy-ay*cx;let l0=1/Math.hypot(nx,ny,nz);nx*=l0;ny*=l0;nz*=l0;
      l0=1/Math.hypot(ax,ay,az);const lean=mix(.80,.40,r.v),ty=-.42,tz=-.90,tn=ty*ny+tz*nz,op=.035+.03*r.j2+M.ruffle*.12;
      dx=ax*l0+(-tn*nx)*lean+nx*op;dy=ay*l0+(ty-tn*ny)*lean+ny*op;dz=az*l0+(tz-tn*nz)*lean+nz*op;
      px=P0[0]+nx*r.lift;py=P0[1]+ny*r.lift;pz=P0[2]+nz*r.lift;len*=1-.18*k*r.v;
     }
    }else{
     const f=r.s*(NS-1)/3,a=Math.min(NS-2,f|0),v=f-a,w=1-v,p=a*STATION,q=p+STATION;
     const bx=S[p+3]*w+S[q+3]*v,by=S[p+4]*w+S[q+4]*v,bz=S[p+5]*w+S[q+5]*v,Nx=S[p+6]*w+S[q+6]*v,Ny=S[p+7]*w+S[q+7]*v,Nz=S[p+8]*w+S[q+8]*v;
     const Tx=Ny*bz-Nz*by,Ty=Nz*bx-Nx*bz,Tz=Nx*by-Ny*bx;                        // toward the trailing edge
     const ko=r.late?smooth(0,1,clamp01((k-r.late)/(1-r.late))):k,kk=ko+(1-ko)*show*.42;
     let ang=mix(mix(r.aF,r.aR,ride),r.aO,kk)+(1-kk)*r.up*(1-fan)*(kind?.6:1)-(snug?snug*(.05+.34*smooth(.9,-.4,r.up))*(kind?r.c:1):0);
     // Fingers part on the way up and under the brake; shut, the top of the fan leans off the croup.
     let op=r.op+(1-kk)*(kind?r.under?-.05-.9*Math.min(0,r.op):.08*r.c+.03+.30*r.lean:.04+.30*r.lean)+lifting[2]*r.open*-.10+(up&&r.s<1?.13*up*kk*(1-r.s):0);
     if(M.ruffle){const wv=Math.max(0,1-Math.abs(r.s/3-M.wave)*3.2)*M.ruffle;op+=wv*(kind?.34:.05)*(.6+.4*Math.sin(t*31+r.j*40));ang+=wv*r.j2*(kind?.5:.16);}
     const ca=Math.cos(ang),sa=Math.sin(ang);
     dx=Tx*ca+bx*sa+Nx*op;dy=Ty*ca+by*sa+Ny*op;dz=Tz*ca+bz*sa+Nz*op;
     const ch=-(r.chord+(kind?r.j*.012:0))*kc,li=r.lift*kl*(r.under&&r.s<1.4?1-ride*(1-r.s/1.4):1)-(kind?r.under?(1-kk)*.052*smooth(0,.95,r.span)+mid*.022*smooth(.3,.6,r.c):-mid*.012:(1-kk)*(.022+.005*r.deep)+mid*.002*r.deep);
     px=S[p]*w+S[q]*v+Tx*ch+Nx*li;py=S[p+1]*w+S[q+1]*v+Ty*ch+Ny*li;pz=S[p+2]*w+S[q+2]*v+Tz*ch+Nz*li;
     if(r.under){nx=-Nx;ny=-Ny;nz=-Nz;}else{nx=Nx-Tx*r.wrap;ny=Ny-Ty*r.wrap;nz=Nz-Tz*r.wrap;}
     len*=mix(r.lenF,1,kk)*(1-(kind?.06:.13)*snug);if(up&&r.s<.55)len*=1-(r.under?.95:.46)*up*(1-r.s/.55);
     // Shut, nothing of the lining hangs out below the wrist.
     if(r.under){const v=1-(1-kk)*Math.max(.95*ride*smooth(.45,.95,r.s),.30*smooth(1.0,1.9,r.s));len*=v;wid*=.25+.75*v;}
     rho+=lifting[2]*r.open+M.flare*k*r.open*.35+(kind?0:(1-kk)*.12);
     // Shut, each long feather turns its face a little on the way to the tip and curves back into the fan: the high
     // ones down, the low ones up. Speed bends them farther.
     if(!kind){const high=smooth(-.45,.95,r.up)*2-1;sweep=(1-kk)*(1-.6*show)*((high>0?.11:.05)*high+.02*r.j2+run*(.07*Math.max(0,high)+.016*Math.sin(t*11+r.s*5)));twist=(1-kk)*(.42+.06*r.j);len*=1+r.j*.09*(1-kk);}
     flex+=r.load*(drop[2]*1.25-lifting[1]*.75+(M.glide*.62+M.flare*.5)*k)+(kind?0:Math.sin(t*(9+r.j*5)+r.j2*30)*.010*(M.speed*k+run*.8));
    }
    let l=1/Math.sqrt(dx*dx+dy*dy+dz*dz);dx*=l;dy*=l;dz*=l;
    let wx=dy*nz-dz*ny,wy=dz*nx-dx*nz,wz=dx*ny-dy*nx;l=1/Math.sqrt(wx*wx+wy*wy+wz*wz);wx*=l;wy*=l;wz*=l;
    nx=wy*dz-wz*dy;ny=wz*dx-wx*dz;nz=wx*dy-wy*dx;
    // The narrow vane rides over the feather outside it, the broad one tucks under the feather inside.
    const c=Math.cos(rho),s=Math.sin(rho),ox=wx,oy=wy,oz=wz;wx=wx*c+nx*s;wy=wy*c+ny*s;wz=wz*c+nz*s;nx=nx*c-ox*s;ny=ny*c-oy*s;nz=nz*c-oz*s;
    const e=i*16;A[e]=dx*len;A[e+1]=dy*len;A[e+2]=dz*len;A[e+4]=nx*wid;A[e+5]=ny*wid;A[e+6]=nz*wid;A[e+8]=wx*wid;A[e+9]=wy*wid;A[e+10]=wz*wid;A[e+12]=px;A[e+13]=py;A[e+14]=pz;A[e+15]=1;
    X[i*3]=flex*len/wid;X[i*3+1]=sweep*len/wid;X[i*3+2]=twist;
   }
   u.inst[kind].needsUpdate=true;u.flex[kind].needsUpdate=true;
  }
  for(const f of u.uniforms)f.fwTime.value=t;
 }
 // fwFlex: how far the feather bends off its plane, how far it curves in it, and how far it has turned by the tip.
 const BEND=`#include <begin_vertex>
 {float ft=position.x,fa=fwFlex.z*ft,fc=cos(fa),fs=sin(fa);transformed.z*=1.0-.30*fwFixed.y*smoothstep(.40,.60,ft);transformed.yz=vec2(fc*transformed.y-fs*transformed.z,fs*transformed.y+fc*transformed.z);transformed.y+=fwFlex.x*ft*ft;transformed.z+=(fwFixed.x+fwFlex.y)*ft*ft;}`;
 const HEAD='attribute vec3 fwFlex;attribute vec4 fwFixed;\n';
 function material(kind){
  const a=assets(),mat=new THREE.MeshPhysicalMaterial({name:kind?'Feathers_coverts':'Feathers_flight',map:a.map,normalMap:a.normal,normalScale:new THREE.Vector2(.8,.8),side:THREE.DoubleSide,roughness:.78,metalness:0,envMapIntensity:.85,sheen:.10,sheenRoughness:.5,emissive:0x000000});
  const col=()=>({value:new THREE.Color('#fff')}),u=mat.userData.feather={fwTip:col(),fwTip2:col(),fwGlow:{value:new THREE.Color(0)},fwGlow2:{value:new THREE.Color(0)},fwFlow:{value:new THREE.Vector4(0,0,0,0)},fwKind:{value:kind},fwPearl:{value:0},fwTime:{value:0}};
  mat.onBeforeCompile=sh=>{
   Object.assign(sh.uniforms,u);
   sh.vertexShader=HEAD+'varying vec3 vFw;\n'+sh.vertexShader
    .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
 {float fa=fwFlex.z*position.x,fc=cos(fa),fs=sin(fa);objectNormal.x-=fwFlex.z*(objectNormal.z*position.y-objectNormal.y*position.z);objectNormal.yz=vec2(fc*objectNormal.y-fs*objectNormal.z,fs*objectNormal.y+fc*objectNormal.z);
 objectNormal.x-=2.0*position.x*(fwFlex.x*objectNormal.y+(fwFixed.x+fwFlex.y)*objectNormal.z);}vFw=vec3(fwFixed.z,fwFixed.w,position.z);`)
    .replace('#include <begin_vertex>',BEND);
   sh.fragmentShader='uniform vec3 fwTip,fwTip2,fwGlow,fwGlow2;uniform vec4 fwFlow;uniform float fwKind,fwTime,fwPearl;varying vec3 vFw;\n'+sh.fragmentShader
    .replace('#include <color_fragment>',`#include <color_fragment>
 float fwT=vMapUv.y,fwA=abs(vFw.z),fwL=dot(texture2D(map,vMapUv).rgb,vec3(.333));
 float fwDown=step(vFw.y,-.5);                      // down has no shaft to speak of, and no hard shade
 vec3 fwEnd=mix(fwTip,fwTip2,smoothstep(.55,1.0,vFw.y));
 // The long feathers run to their own colour at the tip, the small ones only toward it.
 diffuseColor.rgb=mix(diffuseColor.rgb,fwEnd*fwL,mix(smoothstep(.30,1.0,fwT)*mix(.30,1.0,smoothstep(.12,.55,vFw.y)),smoothstep(.35,1.0,fwT)*.22,fwKind));
 // Barbs, fine enough to need no picture: they fade out before they could shimmer.
 float fwQ=fwT-mix(.165,.30,fwKind)*pow(fwA+1e-4,1.18),fwW=fwidth(fwQ),fwN=mix(330.0,150.0,fwKind);
 diffuseColor.rgb*=1.0-.09*(.5+.5*sin(fwQ*fwN*6.283+3.0*sin(fwQ*41.0+vFw.x*9.0)))*(1.0-smoothstep(.12,.34,fwW*fwN))*smoothstep(.012,.05,fwA);
 // The barbs lie together in locks of uneven tone, and that is what the eye finds from a few steps away.
 {float n=mix(44.0,22.0,fwKind),q=fwQ*n+vFw.x*40.0+(vFw.z>0.0?17.0:0.0),i=floor(q),f=fract(q);vec2 k=fract(sin(vec2(i,i+1.0)*12.9898)*43758.5453);
  float a=mix(k.x,k.y,f*f*(3.0-2.0*f));diffuseColor.rgb*=1.0+mix(.20,.19,fwKind)*(a-.60)*(1.0-smoothstep(.30,.95,fwW*n))*smoothstep(.01,.09,fwA);
  n*=3.1;q=fwQ*n+vFw.x*90.0+(vFw.z>0.0?9.0:0.0);i=floor(q);f=fract(q);k=fract(sin(vec2(i,i+1.0)*78.233)*43758.5453);a=mix(k.x,k.y,f*f*(3.0-2.0*f));
  diffuseColor.rgb*=1.0+mix(.19,.12,fwKind)*(1.0-fwDown)*(a-.55)*(1.0-smoothstep(.35,1.0,fwW*n))*smoothstep(.008,.05,fwA);}
 // Where a few barbs have let go of each other, in other places on every feather.
 float fwE=fwA/(vFw.z>0.0?.36:mix(.64,.52,fwKind));
 for(int i=0;i<3;i++){vec2 h=fract(sin(vec2(vFw.x*91.7+float(i)*17.3,vFw.x*57.1+float(i)*31.9))*vec2(4375.85,2917.31));
  float side=step(0.0,(h.x-.5)*vFw.z),o=clamp((fwE-.45-.4*h.y)/.4,0.0,1.0),g=mix(.0050,.0100,fwKind)*(.5+h.x)*o;
  // On the long ones the gap is open where it reaches the edge.
  if(fwKind<.5&&h.y>.34&&side*o>.45&&fwW<g*1.6&&abs(fwQ-mix(.34,.90,h.y*.6+h.x*.4))<g*1.7*(o-.40))discard;
  diffuseColor.rgb*=1.0-mix(.34,.24,fwKind)*(1.0-fwDown)*step(mix(.30,.42,fwKind),h.y)*side*o*(1.0-smoothstep(g*.5,g+fwW,abs(fwQ-mix(.34,.90,h.y*.6+h.x*.4))))*clamp(g/(fwW+1e-5),0.0,1.0);}
 // What the neighbours cover lies in their shade: the root, and the edge of the broad vane.
 float fwCover=smoothstep(.06,.50,-vFw.z)*(1.0-smoothstep(.50,.98,fwT)*.75);
 // (Seen from below nothing lies over the long feathers, so there it is only half as deep.)
 float fwLow=gl_FrontFacing?0.0:1.0-fwKind;
 diffuseColor.rgb*=mix(mix(mix(vec3(.58,.56,.57)+.26*fwLow,vec3(.66,.65,.67),fwKind),vec3(.84,.83,.84),fwDown),vec3(1.0),smoothstep(mix(.02,.18,fwKind),mix(.44,.94,fwKind),fwT))*mix(vec3(1.0),mix(vec3(.62,.60,.62),vec3(.86,.85,.86),max(fwKind,.7*fwLow)),fwCover);
 // Small feathers carry a paler hem, which is what draws the rows apart.
 diffuseColor.rgb*=1.0+fwKind*(1.0-fwDown)*(.16*smoothstep(.74,1.0,max(fwT,fwE*.96))-.05);
 // The shaft, warmer and a little darker than the vane it carries.
 float fwS=mix(.0125,.010,fwKind)*(1.2-1.05*fwT);
 diffuseColor.rgb*=1.0-vec3(.20,.24,.30)*exp(-pow(fwA/(fwS*2.0+1e-4),2.0))*(1.0-fwKind*.6)*(1.0-fwDown)*(1.0-smoothstep(.70,.96,fwT))*(1.0-smoothstep(fwS*3.0,fwS*9.0,fwidth(vFw.z)));`)
    .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
 // The sun that only grazes the underside would pick out single feathers there, so it comes in gently.
 #if NUM_DIR_LIGHTS > 0
  if(!gl_FrontFacing)reflectedLight.directDiffuse*=mix(.16,1.0,smoothstep(.12,.70,dot(normal,directionalLights[0].direction)));
 #endif
 // A pale wing is pearl grey underneath, whatever lies below: what the ground throws up loses most of its colour there.
 #if NUM_HEMI_LIGHTS > 0
  {float low=fwPearl*smoothstep(.45,-.35,dot(normal,hemisphereLights[0].direction));vec3 a=reflectedLight.indirectDiffuse;
   reflectedLight.indirectDiffuse=mix(a,dot(a,vec3(.30,.55,.15))*vec3(1.14,1.21,1.38),.92*low)+low*.24*hemisphereLights[0].skyColor*BRDF_Lambert(diffuseColor.rgb);}
 #endif`)
    .replace('#include <opaque_fragment>',`
 // Thin vanes pass the sun through; the light comes from the scene's own sun, so there is none at night.
 #if NUM_DIR_LIGHTS > 0
  float fwBack=max(0.0,-dot(normal,directionalLights[0].direction));
  outgoingLight+=diffuseColor.rgb*mix(directionalLights[0].color,vec3(dot(directionalLights[0].color,vec3(.3,.5,.2))),.35+.45*fwPearl)*(pow(fwBack,1.3)*mix(.24,.17,fwKind)*mix(.34,1.0,smoothstep(.10,.60,fwT))*(1.0-.55*exp(-pow(vFw.z/.03,2.0))));
 #endif
 // So does the daylight above: without it the underside would show only the colour of the ground.
 #if NUM_HEMI_LIGHTS > 0
  outgoingLight+=diffuseColor.rgb*(dot(hemisphereLights[0].skyColor,vec3(.38,.36,.26))*RECIPROCAL_PI*.85*smoothstep(-.35,.9,-dot(normal,hemisphereLights[0].direction)));
 #endif
 {float w=1.0-fwFlow.z*(.5+.5*sin(fwT*fwFlow.x+vFw.y*7.0+vFw.x*2.0-fwTime*fwFlow.y*6.283)),r=mix(smoothstep(.25,1.0,fwT),pow(fwT,5.0),fwFlow.w);
  outgoingLight+=mix(fwGlow,fwGlow2,smoothstep(.55,1.0,vFw.y))*(w*r*mix(1.0,.30,fwKind));}
#include <opaque_fragment>`);
  };
  mat.customProgramCacheKey=()=>'feathered-wing-10';live.add(mat);return mat;
 }
 /* The shadow bends as the feather does. */
 let depth=null;
 function shadowMaterial(){
  if(depth)return depth;depth=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,side:THREE.DoubleSide});
  depth.onBeforeCompile=sh=>{sh.vertexShader=HEAD+sh.vertexShader.replace('#include <begin_vertex>',BEND);};depth.customProgramCacheKey=()=>'feathered-wing-shadow-3';return depth;
 }
 /* skin(y,z): how far out the horse's side is there, in the wing's own frame; [x,nx,ny,nz]. */
 function build({skin,coat}={}){
  const a=assets(),mats=[material(0),material(1)],dyn=(n,w)=>{const b=new THREE.InstancedBufferAttribute(new Float32Array(n*w),w);b.setUsage(THREE.DynamicDrawUsage);return b;};
  const inst=kinds.map(r=>dyn(r.length,16)),flex=kinds.map(r=>dyn(r.length,3)),colors=kinds.map(r=>new THREE.InstancedBufferAttribute(new Float32Array(r.length*3),3));
  // Outlines and fixed numbers are shared; only the bend of each feather belongs to this pair.
  const geos=a.shape.map(level=>level.map((g,i)=>{const o=new THREE.BufferGeometry();for(const n of ['position','normal','uv'])o.setAttribute(n,g.attributes[n]);o.setIndex(g.index);o.setAttribute('fwFixed',a.fixed[i]);o.setAttribute('fwFlex',flex[i]);return o;}));
  // The shoulder starts on this horse's own side: how far out the skin is under each feather of the first ring.
  // (Sorting split the down in two runs; keep where each row went.) A wearer without a shoulder to show gets none.
  let on=null;if(skin){const middle=skin(SLEEVE.by,SLEEVE.bz)?.[0]??0;on=new Map();covert.forEach((r,i)=>{if(r.body)on.set(i,[middle,(skin(SLEEVE.by+SLEEVE.ry*Math.cos(r.th),SLEEVE.bz+(Math.sin(r.th)>0?SLEEVE.rz:SLEEVE.back)*Math.sin(r.th))?.[0]??middle)-middle]);});}
  const data={kind:'feather',mats,inst,flex,colors,geos,skin:on,coat:coat||null,uniforms:mats.map(x=>x.userData.feather),nC:covert.length,lod:1,tick:0,seen:0,still:-1};
  const eye=new THREE.Vector3(),here=new THREE.Vector3(),centre=new THREE.Vector3(.95,.25,-.65);
  const look=(renderer,scene,camera)=>{if(!camera?.isPerspectiveCamera||camera.isArrayCamera)return;data.seen=data.tick;
   const d=eye.setFromMatrixPosition(camera.matrixWorld).distanceTo(here.setFromMatrixPosition(pair[0].matrixWorld))*Math.tan(camera.fov*.00873)/.36,want=data.lod;                 // the game's own view, 8 m behind the horse, is 11
   const level=d<(want>0?5.5:6.5)?0:d<(want>1?15:18)?1:d<(want>2?34:40)?2:3;if(level!==want)data.next=level;};
  const make=sgn=>{
   const pivot=new THREE.Group();pivot.scale.set(sgn,1,1);
   for(const i of [0,1]){const mesh=new THREE.InstancedMesh(geos[1][i],mats[i],kinds[i].length);mesh.instanceMatrix=inst[i];mesh.instanceColor=colors[i];mesh.boundingSphere=new THREE.Sphere(centre,3.1);mesh.castShadow=mesh.receiveShadow=true;mesh.userData.actorPart=true;mesh.customDepthMaterial=shadowMaterial();mesh.name=i?'WingCoverts':'WingFlightFeathers';if(!i)mesh.onBeforeRender=look;
    // The small feathers lie within the shadow of the big rows, so only those are drawn into it.
    else{let all=0;mesh.onBeforeShadow=()=>{all=mesh.count;mesh.count=Math.min(all,cast);};mesh.onAfterShadow=()=>{mesh.count=all;};}
    pivot.add(mesh);}
   pivot.userData=sgn<0?Object.assign(data,{sgn}):{...data,sgn};return pivot;
  };
  const pair=[make(-1),make(1)];tint(pair[0],null);pose(pair,0,0,0);return pair;
 }
 /* Distance decides how much of the plumage is drawn; called before each pose, never in the middle of a frame. */
 function level(pair){const u=pair[0].userData;if(u.next===undefined||u.next===u.lod)return;u.lod=u.next;for(const p of pair)p.children.forEach((mesh,i)=>{mesh.geometry=u.geos[u.lod][i];mesh.count=i?(u.lod>2?half:u.nC):flight.length;});}
 function tint(pivot,type,ramp){
  const u=pivot?.userData;if(u?.kind!=='feather'||u.sgn>0)return;                 // the pair shares its colours: the left wing tints both
  let P=WING_PALETTES[type||'white'];
  if(!P){const c=(ramp||['#444','#999','#eee']).map(v=>new THREE.Color(v)),mx=(a,b,t)=>'#'+a.clone().lerp(b,t).getHexString();P={cov:mx(c[0],c[1],.35),sec:mx(c[0],c[1],.75),prim:mx(c[1],c[2],.25),tip:mx(c[1],c[2],.75),glow:'#'+c[1].getHexString(),g:.03,sheen:'#'+c[2].getHexString()};}
  const cov=new THREE.Color(P.cov),sec=new THREE.Color(P.sec),prim=new THREE.Color(P.prim),coat=new THREE.Color(P.coat||u.coat||P.cov),pale=new THREE.Color('#d3d6de'),c=new THREE.Color();
  kinds.forEach((rows,kind)=>{rows.forEach((r,i)=>{
   if(!kind)c.copy(sec).lerp(prim,smooth(.35,.75,r.span));
   else if(r.body)c.copy(cov).lerp(sec,.65).lerp(coat,smooth(.05,.80,r.fluff));
   else c.copy(cov).lerp(sec,Math.pow(r.c,2.1)).lerp(prim,.35*smooth(.6,1,r.span)*r.c);
   if(r.under&&P.pearl)c.lerp(pale,.55*P.pearl);
   c.multiplyScalar(r.shade*(1+r.j*(kind?.13:.05)));c.toArray(u.colors[kind].array,3*i);
  });u.colors[kind].needsUpdate=true;});
  u.mats.forEach((mat,i)=>{const f=mat.userData.feather,g=P.glow?P.g:0,w=P.flow||[0,0,0];f.fwTip.value.set(P.tip);f.fwTip2.value.set(P.tip2||P.tip);f.fwGlow.value.set(P.glow||'#000').multiplyScalar(g);f.fwGlow2.value.set(P.glow2||P.glow||'#000').multiplyScalar(g);f.fwFlow.value.set(w[0],w[1],w[2],P.ember?1:0);f.fwPearl.value=P.pearl||0;mat.sheenColor.set(P.sheen||'#fff');});
 }
 function disposePair(pair){const u=pair?.[0]?.userData;for(const pivot of pair||[]){pivot.removeFromParent();for(const o of pivot.children)o.dispose?.();}for(const level of u?.geos||[])for(const g of level)g.dispose();for(const mat of u?.mats||[]){live.delete(mat);mat.dispose();}}
 return {build,pose:(pair,open,beat,t,m)=>{level(pair);pose(pair,open,beat,t,m);},tint,disposePair,count:flight.length+covert.length,rows:{flight,covert},get ready(){return assets().ready||Promise.resolve();},
  dispose(){if(shared){for(const l of shared.shape)for(const g of l)g.dispose();shared.map.dispose();shared.normal.dispose();shared=null;}depth?.dispose();depth=null;}};
}
