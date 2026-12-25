/* The wings of a foal who is still growing them. The bones, the way they fold and the way they beat are the grown
 * pegasus's (feathered-wings.js); here every feather is only cut to the age of its wearer: at first grey down with
 * the points of a few quills in it, then short first feathers with down left on the shoulder, then long ones, a
 * little too big for her. Either wing may do something else than the other. */
import {createFeatheredWings} from './feathered-wings.js?v=tale-akhal-1';
import {downPlumes,calmLight} from './tale-foal-wool.mjs?v=tale-akhal-1';
const mix=(a,b,t)=>a+(b-a)*t,clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
/* flight, big, small: how long the long feathers, the big coverts and the small ones are against a grown wing's;
   wide: the same for how broad; down: how much of the plumage is still down, from the shoulder outwards;
   loose: how untidily it lies. Colours run from the down to the feather tips. */
export const TALE_PLUMAGE=Object.freeze({
 down:Object.freeze({flight:.24,big:.50,small:1.35,wide:[.42,.60,.92],down:1,loose:1,fluff:'#857b76',cov:'#766c67',feather:'#887e79',tip:'#a59b95'}),
 first:Object.freeze({flight:.56,big:.72,small:1.15,wide:[.80,.95,1.12],down:.52,loose:.55,fluff:'#9b9591',cov:'#948e8a',feather:'#aca6a2',tip:'#cec9c5'}),
 long:Object.freeze({flight:.94,big:.95,small:1.02,wide:[.96,1,1.02],down:.20,loose:.25,fluff:'#b3b0ad',cov:'#b0adab',feather:'#c6c3c0',tip:'#e2dfdc'}),
});
const libraries=new WeakMap();
const library=THREE=>{let l=libraries.get(THREE);if(!l)libraries.set(THREE,l=createFeatheredWings(THREE));return l;};
/* What one feather keeps of its grown length and width. Worked out once for each age. */
const cuts=new Map();
function cut(name,rows){
 if(cuts.has(name))return cuts.get(name);const P=TALE_PLUMAGE[name],out=[rows.flight,rows.covert].map((list,kind)=>list.map((r,i)=>{
  const h=((i*7919+13)%997)/997,h2=((i*5171+7)%991)/991,big=kind?smooth(.55,.92,r.c):1,body=!!r.body;
  let long=!kind?P.flight*mix(1-.22*P.loose,1+.10*P.loose,h):body?mix(1,1.10,P.down):mix(P.small,P.big,big)*mix(1-.20*P.loose,1+.16*P.loose,h),wide=!kind?P.wide[0]:body?1.05:mix(P.wide[2],P.wide[1],big);
  // The down goes first from the hand, last from the shoulder.
  const downy=body||kind&&(1-r.span*.75-big*.35+h2*.22)<=P.down*1.35-.12+(P.down>=1?9:0)?1:0;
  // At the elbow the coverts stay long enough to close the wing, or it would fall into two halves.
  if(kind&&!body&&!r.under)long*=1+.75*P.down*big*(1-smooth(.95,1.75,r.s));else if(kind&&r.under)long*=mix(1,.7,P.down);
  // Pure down: every plume about as long as a finger, whatever feather will grow there one day.
  if(name==='down'&&kind){const to=(body?.150:mix(.150,.215,r.c)*(r.under?.8:1))*mix(.82,1.18,h);long=to/r.len;wide=to*mix(.50,.72,h2)/r.wid;}
  return {long,wide,downy,tilt:(h2-.5)*.85*P.loose*(kind?1:.2),lift:(h-.30)*.26*P.loose*(kind&&!r.under?1:.2)};
 }));cuts.set(name,out);return out;
}
/* skin(y,z): how far out the horse's side is there, in the measure of the wing, seen from its own shoulder. Shut, every
   feather is laid on it, one row over the other, so that the wing rests on her ribs as on a bird's. */
export function createTaleFoalWings({THREE,plumage='down',coat='#8f8b89',skin=null,tone=[1,1,1]}){
 const lib=library(THREE),P=TALE_PLUMAGE[plumage],rows=[lib.rows.flight,lib.rows.covert],C=cut(plumage,lib.rows),group=new THREE.Group();group.name='Tale foal wings';
 const down=plumage==='down'?downPlumes(THREE,lib.rows.covert.length):null,half=lib.rows.covert.filter(r=>!r.lod).length;
 // how high each one lies over the skin when the wing is shut
 const over=rows.map((list,kind)=>list.map(r=>down?(r.under?.004:r.body?.010:.012+.040*clamp((r.lift+.02)/.09)):r.under?.004:!kind?.030-.0007*(r.deep||0):r.body?.012:.030+.062*clamp((r.lift+.02)/.095)));
 const body=rows.map(list=>list.map(r=>r.body));
 let disposed=false;
 function make(){
  const pair=lib.build({shoulder:true,coat}),u=pair[0].userData;
  // Down has no shaft and no hard shade; the feather shader reads that from a number below nothing.
  const fixed=rows.map((list,kind)=>{const from=u.geos[0][kind].getAttribute('fwFixed'),a=from.array.slice();list.forEach((r,i)=>{const c=C[kind][i];a[i*4]*=c.long/c.wide;if(c.downy){a[i*4+1]=0;a[i*4+3]=-1;}else a[i*4+1]*=1-P.down*.7;});return new THREE.InstancedBufferAttribute(a,4);});
  for(const level of u.geos)level.forEach((g,kind)=>g.setAttribute('fwFixed',fixed[kind]));
  const dim=c=>{c.r*=tone[0];c.g*=tone[1];c.b*=tone[2];return c;},col=k=>dim(new THREE.Color(P[k])),fluff=col('fluff'),cov=col('cov'),feather=col('feather'),tip=col('tip'),mine=dim(new THREE.Color(coat)),c=new THREE.Color();
  rows.forEach((list,kind)=>{list.forEach((r,i)=>{const h=((i*3571+5)%983)/983-.5;
    if(C[kind][i].downy)c.copy(fluff).lerp(mine,r.body?.75:.45*(1-r.span)).multiplyScalar(1+h*.22);else c.copy(cov).lerp(feather,kind?Math.pow(r.c,1.6):1).multiplyScalar(1+h*(kind?.15:.07));
    c.toArray(u.colors[kind].array,i*3);});u.colors[kind].needsUpdate=true;});
  if(down)for(const m of u.mats)m.visible=false;
  for(const m of u.mats){const f=m.userData.feather;f.fwTip.value.copy(tip);f.fwTip2.value.copy(tip);f.fwPearl.value=.5;m.roughness=.92;m.sheen=mix(.12,.40,P.down);m.sheenColor.set('#d9d4d0');m.envMapIntensity=.7;calmLight(m);}
  // Her feathers are shorter than a grown wing's, so each may be cut from one sheet less.
  if(!down)for(let i=0;i<u.geos.length-1;i++)u.geos[i]=[u.geos[i][0],u.geos[Math.min(i+1,2)][1]];
  if(down){
   for(let i=0;i<u.geos.length;i++)u.geos[i]=[u.geos[i][0],down.geometry];
   for(const w of pair){const [flight,cover]=w.children;flight.visible=false;cover.geometry=down.geometry;cover.material=down.material;cover.customDepthMaterial=down.depth;cover.count=half;cover.onBeforeRender=()=>{u.seen=u.tick;};}
  }
  return {pair,u,seen:-1};
 }
 const both=make();let alone=null;
 for(const w of both.pair)group.add(w);
 function trim(set,open){
  const u=set.u,v=u.inst[1].version;if(v===set.seen)return;set.seen=v;const shut=skin?1-smooth(.02,.34,open):0;
  for(let kind=0;kind<2;kind++){const A=u.inst[kind].array,X=u.flex[kind].array,list=C[kind];
   for(let i=0;i<list.length;i++){const k=list[i],e=i*16,a=k.long,b=k.wide,r=a/b;
    // The feather is laid a little aside and a little up before it is cut, so that down lies like down.
    if(k.tilt||k.lift){const lx=A[e],ly=A[e+1],lz=A[e+2],L=Math.hypot(lx,ly,lz)||1,W=Math.hypot(A[e+8],A[e+9],A[e+10])||1,s=k.tilt*L/W,n=k.lift*L/W;A[e]+=A[e+8]*s+A[e+4]*n;A[e+1]+=A[e+9]*s+A[e+5]*n;A[e+2]+=A[e+10]*s+A[e+6]*n;}
    A[e]*=a;A[e+1]*=a;A[e+2]*=a;for(let q=4;q<11;q++)if(q!==7)A[e+q]*=b;X[i*3]*=r;X[i*3+1]*=r;
    // a small feather that the fold has drawn narrow would hang there like a thread
    if(kind){const l2=A[e]**2+A[e+1]**2+A[e+2]**2,w2=A[e+8]**2+A[e+9]**2+A[e+10]**2;if(w2<l2*.05){const z=smooth(.015,.05,w2/(l2||1));for(let q=0;q<11;q++)if(q!==3&&q!==7)A[e+q]*=z;if(!z)continue;}}
    if(shut>.001){
     const py=A[e+13],pz=A[e+14],dz=A[e+2],dy=skin.top?mix(A[e+1],Math.min(A[e+1],Math.max(-.06,skin.top(pz+dz)-py-.05)),shut):A[e+1],lie=over[kind][i],x0=skin(py,pz)+lie,L=Math.hypot(A[e],dy,dz)||1,x1=skin(py+dy,pz+dz)+lie+.012,nx=clamp(x1-x0,-.34*L,.30*L);
     A[e+1]=dy;A[e]=mix(A[e],nx,shut);A[e+12]=mix(A[e+12],x0,shut);if(!kind){X[i*3]*=1-.8*shut;}
     // and its face is turned square to its new way again
     let ux=A[e]/L,uy=dy/L,uz=dz/L;const u1=1/Math.hypot(ux,uy,uz);ux*=u1;uy*=u1;uz*=u1;let X4=A[e+4],Y4=A[e+5],Z4=A[e+6];const N4=Math.hypot(X4,Y4,Z4)||1,out=body[kind][i]?.92*shut:0;if(out){X4=mix(X4/N4,1,out)*N4;Y4*=1-out;Z4*=1-out;}   // the ones round her shoulder show their face too, not their edge
     const W4=Math.hypot(A[e+8],A[e+9],A[e+10])||1,q=X4*ux+Y4*uy+Z4*uz;X4-=q*ux;Y4-=q*uy;Z4-=q*uz;const k4=1/(Math.hypot(X4,Y4,Z4)||1);X4*=k4;Y4*=k4;Z4*=k4;
     A[e+4]=X4*N4;A[e+5]=Y4*N4;A[e+6]=Z4*N4;A[e+8]=(uy*Z4-uz*Y4)*W4;A[e+9]=(uz*X4-ux*Z4)*W4;A[e+10]=(ux*Y4-uy*X4)*W4;
    }}
  }
 }
 const poseOne=(set,open,beat,t,m)=>{lib.pose(set.pair,open,beat,t,m);trim(set,open);};
 return {group,plumage,get pairs(){return alone?[both,alone]:[both];},
  /* left and right: {open,beat,motion}. While they agree one set of feathers serves both sides. */
  pose(left,right,t){if(disposed)return;const same=!right||right===left||Math.abs(right.open-left.open)<.002&&Math.abs((right.motion?.show||0)-(left.motion?.show||0))<.002&&right.beat===left.beat;
   if(!same&&!alone){alone=make();alone.pair.forEach((w,i)=>{w.position.copy(both.pair[i].position);group.add(w);});}
   if(alone){both.pair[1].visible=same;alone.pair[0].visible=false;alone.pair[1].visible=!same;}
   // the first wing of a pair is the one at her right side
   const first=same?left:right;poseOne(both,first.open,first.beat,t,first.motion);if(!same)poseOne(alone,left.open,left.beat,t,left.motion);},
  get ready(){return lib.ready;},
  dispose(){if(disposed)return;disposed=true;lib.disposePair(both.pair);if(alone)lib.disposePair(alone.pair);down?.dispose();group.removeFromParent();}};
}
/** The grown wings as they are, only that either one may open alone. */
export function wrapGrownWings({THREE,fantasy}){
 const pair=fantasy?.pair;if(!pair)return null;const lib=library(THREE);let alone=null,gone=false;
 return {plumage:'grown',group:fantasy.wingMount,get pairs(){return alone?[pair,alone]:[pair];},get ready(){return lib.ready;},
  pose(left,right,t){if(gone)return;const same=!right||right===left||Math.abs(right.open-left.open)<.002&&Math.abs((right.motion?.show||0)-(left.motion?.show||0))<.002&&right.beat===left.beat;
   if(!same&&!alone){alone=lib.build({shoulder:true,coat:fantasy.appearance?.body||null});alone.forEach((w,i)=>{w.position.copy(pair[i].position);fantasy.wingMount.add(w);});fantasy.lay?.(alone,true);}
   if(alone){pair[1].visible=same;alone[0].visible=false;alone[1].visible=!same;}
   const first=same?left:right;lib.pose(pair,first.open,first.beat,t,first.motion);fantasy.lay?.();if(!same){lib.pose(alone,left.open,left.beat,t,left.motion);fantasy.lay?.(alone);}},
  dispose(){if(gone)return;gone=true;if(alone){lib.disposePair(alone);for(const w of alone)w.removeFromParent();}}};
}
