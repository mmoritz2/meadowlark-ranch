// Larkgate Valley: the land behind the gap in the hills past Willowmere.
// Pure arithmetic from one seed, so the page, its worker and every friend get the
// same ground. No three.js, no Math.random, and no import: a worker has no import map.
export const SEED=0x4c61726b,LAND_VERSION=1;
export const STEP=1.953125,TILE=64,TILE_SIZE=125,HOME=500;
// The old countryside ring is built in straight columns from the middle of the map.
// Between these two columns it is taken out, so the cut is one straight line on each side.
export const GATE=Object.freeze({columns:512,first:229,last:266,
 a:Object.freeze([500,289.0625]),b:Object.freeze([421.875,500]),
 axis:Object.freeze([.7648421872844885,.644217687237691]),outward:.871,homeward:4.012,
 // The part she can ride in: 0.56 to 0.84 radians round the middle, out to 1,250 m.
 rideA:Object.freeze([.8472551181734481,.5311861979208834]),rideB:Object.freeze([.6674876268279977,.7446431199708593]),
 homeRadius:455,rideRadius:1250,drawRadius:1600,centre:Object.freeze([500,421])});
const [CX,CZ]=GATE.axis,AL=Math.sqrt(GATE.a[0]**2+GATE.a[1]**2),BL=Math.sqrt(GATE.b[0]**2+GATE.b[1]**2);
const AX=GATE.a[0]/AL,AZ=GATE.a[1]/AL,BX=GATE.b[0]/BL,BZ=GATE.b[1]/BL;

const clamp=(v,a,b)=>v<a?a:v>b?b:v;
export const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);};
const mix=(a,b,t)=>a+(b-a)*t;
export function hash(ix,iz,salt=0){
 let h=(Math.imul(ix|0,374761393)+Math.imul(iz|0,668265263)+Math.imul((salt|0)+SEED|0,1274126177))|0;
 h=Math.imul(h^(h>>>15),0x85ebca6b);h=Math.imul(h^(h>>>13),0xc2b2ae35);
 return ((h^(h>>>16))>>>0)/4294967296;
}
export function noise(x,z,salt=0){
 const a=Math.floor(x),b=Math.floor(z),fx=x-a,fz=z-b;
 const u=fx*fx*fx*(fx*(fx*6-15)+10),v=fz*fz*fz*(fz*(fz*6-15)+10);
 const p=hash(a,b,salt),q=hash(a+1,b,salt),r=hash(a,b+1,salt),s=hash(a+1,b+1,salt);
 return p+(q-p)*u+(r-p)*v+(p-q-r+s)*u*v;
}
// A smooth line through [position, value] rows, with level ends.
function curve(rows){
 const n=rows.length,m=new Float64Array(n);
 for(let i=1;i<n-1;i++)m[i]=(rows[i+1][1]-rows[i-1][1])/(rows[i+1][0]-rows[i-1][0]);
 return u=>{
  if(u<=rows[0][0])return rows[0][1];if(u>=rows[n-1][0])return rows[n-1][1];
  let i=0;while(u>rows[i+1][0])i++;
  const h=rows[i+1][0]-rows[i][0],t=(u-rows[i][0])/h,t2=t*t,t3=t2*t;
  return (2*t3-3*t2+1)*rows[i][1]+(t3-2*t2+t)*h*m[i]+(3*t2-2*t3)*rows[i+1][1]+(t3-t2)*h*m[i+1];
 };
}
/* Along the valley: a rise that hides everything until its crest between the gate rocks,
   then the meadow falls open below her, then the ground climbs through the pines to a
   wooded ridge that stands in front of the far mountains. */
const floorAt=curve([[600,.4],[654,1.8],[700,4.8],[745,8.6],[785,10.4],[830,8.2],[885,4.4],[945,3],[1010,4.2],[1080,7.4],[1160,11],[1230,14],[1300,19],[1380,26.5],[1450,32],[1505,28],[1560,13],[1605,-4],[1700,-18]]);
const shoulderAt=curve([[654,1],[720,4],[785,6],[850,11],[930,14],[1040,12.5],[1160,10],[1250,10],[1400,7],[1520,2],[1580,0]]);
// The worn way out: metres to the side of the middle line.
const wayAt=curve([[455,-28.2],[478,-17],[506,-7],[535,-1],[570,4],[610,6],[660,2],[705,7],[745,3],[785,-2],[830,-13],[880,-30],[930,-24],[980,4],[1030,27],[1080,20],[1130,-8],[1180,-22],[1225,-6],[1270,2]]);
const waySlope=u=>(wayAt(u+1)-wayAt(u-1))*.5;
// The two headlands of the gate. Steep enough to look up at, still a hill a horse could climb.
export const KNOLLS=Object.freeze([Object.freeze({u:752,v:-57,r:55,h:13.2}),Object.freeze({u:788,v:60,r:55,h:14})]);
/** From Marsh Road round the back of Willowmere, where nothing stands in the way. */
export const HOME_WAY=Object.freeze([[237,251.5],[243,247.5],[251,245],[259,247.6],[266,250.6],[273,250.4],[282,252],[293,251.6],[302,247.6],[310,245.4],[315,249],[318.5,255.5],[325,259.6],[337,258.6],[350,258.4],[359.5,264],[366.2,271.5]].map(p=>Object.freeze(p)));
export const GLADE=Object.freeze({u:1222,v:-4,r:27});

export const along=(x,z)=>x*CX+z*CZ;
export const across=(x,z)=>z*CX-x*CZ;
export const place=(u,v)=>[u*CX-v*CZ,u*CZ+v*CX];
export const headingOf=(dx,dz)=>Math.atan2(dx,dz);
/* Metres inside the two straight borders of the gap; negative is outside. */
export function inset(x,z){return Math.min(AX*z-AZ*x,x*BZ-z*BX);}
export const atHome=(x,z)=>x>-HOME&&x<HOME&&z>-HOME&&z<HOME;
/** Is this point on the new land (a little more than what is seen, so it reaches under the old hills)? */
export function onLand(x,z,margin=0){return !atHome(x,z)&&x>0&&z>0&&inset(x,z)>-margin&&x*x+z*z<(GATE.drawRadius+margin)**2;}
/** Inside the gap as she meets it, home corner included. */
export function inGate(x,z){const r=x*x+z*z;return x>0&&z>0&&r>GATE.homeRadius**2&&r<GATE.drawRadius**2&&inset(x,z)>0;}
/** Metres to the middle of the worn way. */
export function wayDistance(x,z){
 const u=along(x,z);if(u>1290)return 1e3;
 if(u<456){
  if(x<238||z<240||x>373||z>276)return 1e3;
  let best=1e9;for(let i=1;i<HOME_WAY.length;i++){const a=HOME_WAY[i-1],b=HOME_WAY[i],dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz),0,1),d=(a[0]+dx*t-x)**2+(a[1]+dz*t-z)**2;if(d<best)best=d;}
  return Math.sqrt(best);
 }
 const s=waySlope(u);return Math.abs(across(x,z)-wayAt(u))/Math.sqrt(1+s*s);}
export function wayPoint(u){const [x,z]=place(u,wayAt(u)),s=waySlope(u),n=Math.sqrt(1+s*s);return {x,z,dx:(CX-CZ*s)/n,dz:(CZ+CX*s)/n};}

/** The part of the way that lies on home's own ground, for home's ground to show. */
export function homeWay(){const out=HOME_WAY.slice();for(let u=463;u<=668;u+=8){const p=wayPoint(u);out.push([p.x,p.z]);}return out;}

/** Adds up to 1 everywhere: flower meadow and pine wood. */
export function biomeWeights(x,z){
 const u=along(x,z),v=across(x,z),q=Math.abs(v)/(u*.1717);
 const edge=(noise(x*.017,z*.017,11)-.5)*78+(noise(x*.055,z*.055,12)-.5)*22;
 let wood=smooth(940,1008,u+edge+78*smooth(.42,.95,q));
 const du=u-GLADE.u,dv=v-GLADE.v,glade=1-smooth(GLADE.r*.72,GLADE.r*1.25,Math.sqrt(du*du+dv*dv)+(noise(x*.09,z*.09,13)-.5)*9);
 wood*=1-glade;
 return {meadow:1-wood,wood,glade};
}
/** Drifts of flowers, 0 to 1, and which colour leads there. */
export function bloomAt(x,z){
 const b=biomeWeights(x,z);if(b.meadow<.05)return {cover:0,kind:0};
 const u=along(x,z),long=noise(x*.021+3,z*.021-7,21),fine=noise(x*.075,z*.075,22),small=noise(x*.23,z*.23,23);
 const drift=smooth(.36,.60,long*.62+fine*.30+small*.08+.05*smooth(790,860,u));
 const open=smooth(640,820,u)*.72+.28,way=smooth(1.5,3.4,wayDistance(x,z));
 // Between the drifts a few flowers stand everywhere: nowhere in the meadow is only grass.
 return {cover:clamp(Math.max(drift*open,(.13+.17*fine)*open)*way*smooth(.15,.8,b.meadow),0,1),kind:noise(x*.013-41,z*.013+17,24)};
}

const LAND_WARP=17;
function relief(x,z,wood){
 const wx=x+(noise(x*.013,z*.013,1)-.5)*LAND_WARP*2,wz=z+(noise(x*.013,z*.013,2)-.5)*LAND_WARP*2;
 const swell=(noise(wx*.0088,wz*.0088,3)-.5)*8.4,roll=(noise(wx*.024,wz*.024,4)-.5)*3.1;
 const hump=(noise(x*.071,z*.071,5)-.5)*.72,tuft=(noise(x*.19,z*.19,6)-.5)*.17;
 return swell+roll*(1+.35*wood)+hump*(1+.9*wood)+tuft;
}
/** The two headlands. They stand closer to home's corner than the rest of the new shape may. */
export function headlands(x,z){
 const u=along(x,z);if(u<690||u>860)return 0;const v=across(x,z);let h=0;
 for(const k of KNOLLS){
  const du=u-k.u,dv=v-k.v,d=Math.sqrt(du*du*.62+dv*dv)+(noise(x*.045,z*.045,7)-.5)*5;if(d>=k.r)continue;
  const up=1-smooth(k.r*.05,k.r,d);h+=k.h*up+(noise(x*.09,z*.09,8)-.5)*1.3*up;
 }
 return h;
}
/** The valley's own shape, before it is joined to anything old. */
export function ownHeight(x,z){
 const u=along(x,z),v=across(x,z),q=Math.abs(v)/(u*.1717);
 const wood=smooth(920,1010,u),way=wayDistance(x,z);
 let h=floorAt(u)+shoulderAt(u)*smooth(.26,.74,q);
 // The far ridge rises and dips; from the air a level top would look built.
 if(u>1290)h+=((noise(x*.0085+4,z*.0085-9,9)-.42)*26+(noise(x*.021+2,z*.021+5,10)-.5)*9)*smooth(1300,1420,u)*(1-smooth(1470,1545,u));
 h+=relief(x,z,wood)*(.22+.78*smooth(3,34,way))*smooth(655,740,u)*(1-.35*smooth(1250,1400,u));
 // Hooves have worn the way a little into the ground, deeper where the wood keeps it wet.
 h-=(.13+.07*wood)*(1-smooth(.5,1.9,way));
 return h;
}
/** Metres over which the new shape grows out of the old one at the side borders. */
export const borderBand=u=>clamp(56+(u-700)*.09,56,128);

/* `old` holds what stands around the gap: `edge(x,z)` is home's own edge line,
   `hills(x,z)` the old countryside's shape, `rayA` and `rayB` the drawn height of the
   old ring along the two cuts as [distance from the middle, height] rows. */
function rayHeight(rows,r){
 if(r<=rows[0][0])return rows[0][1];
 for(let i=1;i<rows.length;i++)if(r<=rows[i][0]){const a=rows[i-1],b=rows[i];return a[1]+(b[1]-a[1])*(r-a[0])/(b[0]-a[0]);}
 return rows[rows.length-1][1];
}
export function createLand(old){
 const homeGap=(x,z)=>{const dx=Math.max(0,x-HOME),dz=Math.max(0,z-HOME);return Math.sqrt(dx*dx+dz*dz);};
 const correctionA=new Map(),correctionB=new Map();
 // Between two of its rows the old ring is a flat strip; its smooth shape is not.
 function correction(map,rows,dx,dz,r){
  const key=Math.floor(r/8),at=k=>{let c=map.get(k);if(c===undefined){const s=k*8;c=rayHeight(rows,s)-old.hills(dx*s,dz*s);map.set(k,c);}return c;};
  return mix(at(key),at(key+1),r/8-key);
 }
 function height(x,z){
  const d=homeGap(x,z);if(!d)return old.edge(x,z);
  const side=inset(x,z),band=borderBand(along(x,z));
  const own=smooth(0,band,side)*smooth(30,140,d);
  const head=side>0?headlands(x,z)*smooth(-6,84,side)*smooth(-4,78,d):0;
  if(own>=1)return ownHeight(x,z)+head;
  let before=old.hills(x,z);
  if(side<60&&d>0){
   const toA=AX*z-AZ*x,toB=x*BZ-z*BX,near=smooth(0,26,d);
   const wa=1-smooth(0,60,Math.abs(toA)),wb=1-smooth(0,60,Math.abs(toB));
   if(wa>0)before+=near*wa*correction(correctionA,old.rayA,AX,AZ,x*AX+z*AZ);
   if(wb>0)before+=near*wb*correction(correctionB,old.rayB,BX,BZ,x*BX+z*BZ);
  }
  // Past the cut it runs under the old hills, a little deeper with every metre.
  if(side<0){const r=Math.sqrt(x*x+z*z);before+=side*(.035+.00016*Math.max(0,r-650))-.004*smooth(0,2,-side);}
  return (own>0?mix(before,ownHeight(x,z),own):before)+head;
 }
 /** The old hills as they are drawn just outside the cut, for what stands there. */
 function outsideAt(x,z){
  const toA=AX*z-AZ*x,toB=x*BZ-z*BX;let h=old.hills(x,z);
  if(toA<0&&toA>-90)h+=correction(correctionA,old.rayA,AX,AZ,x*AX+z*AZ)*(1-smooth(40,90,-toA));
  if(toB<0&&toB>-90)h+=correction(correctionB,old.rayB,BX,BZ,x*BX+z*BZ)*(1-smooth(40,90,-toB));
  return h;
 }
 const cache=new Map();
 /** Height of one point of the lattice that home's own ground is built on. */
 function heightNode(i,j){
  const key=i*8192+j;let h=cache.get(key);
  if(h===undefined){if(cache.size>60000)cache.clear();h=Math.fround(height(i*STEP-HOME,j*STEP-HOME));cache.set(key,h);}
  return h;
 }
 /** The exact drawn surface: the same two triangles in every square as at home. */
 function heightAt(x,z,node=heightNode){
  const gx=(x+HOME)/STEP,gz=(z+HOME)/STEP,ix=Math.floor(gx),iz=Math.floor(gz),fx=gx-ix,fz=gz-iz;
  const b=node(ix,iz+1),d=node(ix+1,iz);
  if(fx+fz<=1){const a=node(ix,iz);return a+(d-a)*fx+(b-a)*fz;}
  const c=node(ix+1,iz+1);return c+(b-c)*(1-fx)+(d-c)*(1-fz);
 }
 return {height,heightNode,heightAt,outsideAt};
}

/* ---- what stands on it ---- */
/** Two groups of big rocks on the gate's shoulders, then the fall that closes the far pass. */
export const GATE_ROCKS=Object.freeze([
 // u, v, size (m), turn, kind, sink
 // The gate itself: two great stones and what fell from them, close enough to ride between.
 [768,-13.2,8.4,1.1,3,1.7],[777,-18.5,7.4,3.6,1,1.4],[760,-17,5.4,5.0,0,1.1],[771,-10.4,2.2,.3,2,.4],
 [788,11.8,9.0,4.3,1,1.9],[797,9.6,7.0,2.0,3,1.4],[778,17,7.4,.8,0,1.5],[781,9.4,2.4,5.7,2,.5],[803,5.6,2.0,2.8,0,.4],
 [742,-25,5.2,.6,0,1.1],[751,-28,8.6,2.4,1,1.9],[761,-26,6.0,4.1,2,1.3],[746,-33,10.6,5.2,3,2.6],[758,-35,12.2,1.3,2,3],[768,-31,7.6,3.3,1,1.7],[752,-47,9.4,.4,3,2.3],[764,-47,7.8,2.9,0,1.8],[736,-29,4.0,1.9,2,.9],[773,-28,3.8,5.5,0,.8],[739,-19,2.1,3.7,1,.5],[767,-18.5,1.7,.9,3,.4],[744,-45,6.2,4.6,1,1.5],
 [773,25,5.8,3.8,2,1.2],[783,28,9.2,.9,0,2.1],[792,26,5.0,5.6,1,1.1],[778,36,11.4,2.1,3,2.8],[790,37,9.8,4.4,1,2.4],[769,32,5.6,1.7,2,1.3],[785,49,8.6,.2,0,2],[797,45,6.6,3.1,3,1.5],[802,29,3.4,2.6,2,.7],[767,24,2.4,4.9,1,.5],[797,20,1.8,1.1,0,.4],
 [1262,-14,7.2,.8,1,1.5],[1259,-3,5.4,5.8,2,1.1],[1264,7,8,4.6,0,1.7],[1256,13,3.6,1.2,3,.8],[1254,-23,4.2,3.5,0,.9],[1268,20,6,5.9,2,1.3],
].map(([u,v,size,yaw,kind,sink])=>{const [x,z]=place(u,v);return Object.freeze({x,z,size,yaw,kind,sink,group:u>1200?'fall':'gate'});}));
const rockClear=(x,z,gap)=>{for(const r of GATE_ROCKS){const dx=x-r.x,dz=z-r.z,d=r.size*.6+gap;if(dx*dx+dz*dz<d*d)return false;}return true;};
const ridge=(x,z)=>smooth(1255,1330,along(x,z));

// Loners and small copses that lead the eye down the meadow, and dress the way to the gate.
// Old pines stand guard on both headlands and are seen from Willowmere on.
const GUARDS=[[746,-57,17.5],[756,-64,19],[766,-56,16.2],[739,-66,15],[759,-73,17],[772,-67,14.6],[750,-75,15.6],[733,-55,12.8],[777,58,16.8],[788,63,18.4],[797,57,15.2],[771,68,15.8],[783,74,17],[804,66,14],[766,56,12.6]];
const COPSES=[[486,-34,3,13],[498,31,4,15],[540,-47,4,15],[556,44,3,12],[596,-38,3,13],[612,47,5,17],[655,-58,5,18],[668,52,4,16],[704,-62,6,18],[712,63,5,17],[806,-70,5,17],[812,66,4,16],[846,48,1,1],[858,-78,6,20],[884,28,3,10],[897,78,5,18],[918,-66,4,15],[872,-4,1,1],[836,14,1,1]];
/** One tree: x, z, height, turn, kind. Kinds: 0 old pine, 1-3 firs, 4 spreading oak, 5 tall broadleaf, 6 round broadleaf. */
export function treesIn(tx,tz,onto=[]){
 const x0=tx*TILE_SIZE-HOME,z0=tz*TILE_SIZE-HOME,x1=x0+TILE_SIZE,z1=z0+TILE_SIZE,cell=6.25;
 for(let j=0;j<20;j++)for(let i=0;i<20;i++){
  const gi=tx*20+i,gj=tz*20+j,x=x0+(i+.12+.76*hash(gi,gj,31))*cell,z=z0+(j+.12+.76*hash(gi,gj,32))*cell;
  if(atHome(x,z)||inset(x,z)<0||x*x+z*z>1590**2)continue;
  const w=biomeWeights(x,z).wood;if(w<.06)continue;
  const pick=hash(gi,gj,33),way=wayDistance(x,z),thin=noise(x*.031,z*.031,34);
  const density=w*w*(.30+.66*smooth(.24,.62,thin))*(1+.35*ridge(x,z));
  if(pick>density||way<4.6+2.2*hash(gi,gj,35)||!rockClear(x,z,1.6))continue;
  const old=hash(gi,gj,36),margin=smooth(.25,.95,w),kindPick=hash(gi,gj,37);
  let kind,height;
  if(old<.60*margin){kind=0;height=12.5+7.5*hash(gi,gj,38);}
  else if(margin<.55&&old>.80){kind=kindPick<.6?5:6;height=6.5+3.5*hash(gi,gj,38);}
  else{kind=1+Math.floor(kindPick*3);height=3.2+(old<.9?5.2:2)*hash(gi,gj,38)*(.55+.45*margin);}
  onto.push({x,z,height,yaw:hash(gi,gj,39)*6.283185,kind,shade:hash(gi,gj,40)});
  // Beyond the border the wood thins out over the old hills instead of ending at a line.
  const side=inset(x,z),reach=96;
  if(side>1&&side<reach&&hash(gi,gj,57)<1.1*(1-side/reach)**1.35){
   const far=2*side,byA=AX*z-AZ*x<=x*BZ-z*BX,px=byA?x+AZ*far:x-BZ*far,pz=byA?z-AX*far:z+BX*far;
   if(!atHome(px,pz)&&px*px+pz*pz<1590**2)onto.push({x:px,z:pz,height:height*(1-.35*side/reach),yaw:hash(gi,gj,58)*6.283185,kind,shade:hash(gi,gj,59),spill:true});
  }
 }
 for(let g=0;g<GUARDS.length;g++){
  const [u,v,height]=GUARDS[g],[x,z]=place(u,v);if(x<x0||x>=x1||z<z0||z>=z1||!rockClear(x,z,.4))continue;
  onto.push({x,z,height,yaw:hash(g,1,49)*6.283185,kind:0,shade:.2+.5*hash(g,2,49)});
 }
 // Young pines and thorn have seeded themselves down the open slopes.
 for(let g=0;g<64;g++){
  const k=KNOLLS[g&1],a=hash(g,3,49)*6.283185,far=18+48*Math.sqrt(hash(g,4,49)),[x,z]=place(k.u+Math.cos(a)*far*1.15,k.v+Math.sin(a)*far);
  if(x<x0||x>=x1||z<z0||z>=z1||atHome(x,z)||inset(x,z)<2||wayDistance(x,z)<8.5||!rockClear(x,z,.6))continue;
  const thorn=hash(g,7,49)>.68;
  onto.push({x,z,height:thorn?2.6+2.6*hash(g,5,49):1.5+4.6*hash(g,5,49)**1.6,yaw:hash(g,6,49)*6.283185,kind:thorn?4+Math.floor(hash(g,8,49)*2.99):1+Math.floor(hash(g,8,49)*2.99),shade:hash(g,9,49)});
 }
 for(let c=0;c<COPSES.length;c++){
  const [u,v,n,r]=COPSES[c];
  for(let k=0;k<n;k++){
   const ring=n===1?0:r*Math.sqrt((k+.35)/n),turn=k*.381966+hash(c,1,41),a=turn-Math.floor(turn),s=(a<.5?1:-1)*(1-(((a*2)%1)*2-1)**2),t=((a*2+.5)%1)*2-1,co=(a+.25-Math.floor(a+.25)<.5?1:-1)*(1-t*t);
   const [x,z]=place(u+ring*co*.95+(hash(c,k,42)-.5)*3,v+ring*s+(hash(c,k,43)-.5)*3);
   if(x<x0||x>=x1||z<z0||z>=z1||wayDistance(x,z)<6||!rockClear(x,z,1.8))continue;
   const lone=n===1,p=hash(c,k,44),kind=lone?4:p<.34?4:p<.62?5:p<.84?6:1+Math.floor(hash(c,k,45)*3);
   onto.push({x,z,height:lone?10.4:kind>0&&kind<4?4+3.4*hash(c,k,46):6.6+3.6*hash(c,k,46),yaw:hash(c,k,47)*6.283185,kind,shade:hash(c,k,48),copse:c});
  }
 }
 return onto;
}
/** Mossy stones lying about, mostly in the wood: x, z, size, turn, kind. */
export function rocksIn(tx,tz,onto=[]){
 const x0=tx*TILE_SIZE-HOME,z0=tz*TILE_SIZE-HOME,cell=12.5;
 for(let j=0;j<10;j++)for(let i=0;i<10;i++){
  const gi=tx*10+i,gj=tz*10+j,x=x0+(i+hash(gi,gj,51))*cell,z=z0+(j+hash(gi,gj,52))*cell;
  if(atHome(x,z)||inset(x,z)<4||x*x+z*z>1330**2)continue;
  const w=biomeWeights(x,z).wood,p=hash(gi,gj,53);
  if(p>.05+.20*w||wayDistance(x,z)<3.6||!rockClear(x,z,1))continue;
  onto.push({x,z,size:.7+2.1*hash(gi,gj,54)**2+.5*w,yaw:hash(gi,gj,55)*6.283185,kind:Math.floor(hash(gi,gj,56)*4),sink:.16});
 }
 return onto;
}

/** Fallen trunks beside the way through the wood: x, z, length, turn. */
export function logsIn(tx,tz,onto=[]){
 const x0=tx*TILE_SIZE-HOME,z0=tz*TILE_SIZE-HOME,cell=25;
 for(let j=0;j<5;j++)for(let i=0;i<5;i++){
  const gi=tx*5+i,gj=tz*5+j,x=x0+(i+hash(gi,gj,81))*cell,z=z0+(j+hash(gi,gj,82))*cell,w=wayDistance(x,z);
  if(w<6||w>24||!inGate(x,z)||biomeWeights(x,z).wood<.7||hash(gi,gj,83)>.42)continue;
  onto.push({x,z,length:4+2.6*hash(gi,gj,84),yaw:hash(gi,gj,85)*6.283185});
 }
 return onto;
}

/* ---- where she may ride ---- */
const [RA,RB]=[GATE.rideA,GATE.rideB];
/** Metres outside the part she can ride in, and the way back in; null while she is inside. */
export function outside(x,z){
 const r=Math.sqrt(x*x+z*z);if(r<=GATE.homeRadius)return null;
 // To the plain circle of the ranch.
 let best=r-GATE.homeRadius,dx=-x/r,dz=-z/r;
 const toA=RA[0]*z-RA[1]*x,toB=x*RB[1]-z*RB[0],far=r-GATE.rideRadius;
 if(x>0&&z>0){
  let ox=0,oz=0;
  if(toA<0){ox+=RA[1]*toA;oz-=RA[0]*toA;}
  if(toB<0){ox-=RB[1]*toB;oz+=RB[0]*toB;}
  if(far>0){ox-=x/r*far;oz-=z/r*far;}
  const d=Math.sqrt(ox*ox+oz*oz);if(!d)return null;
  if(d<best){best=d;dx=ox/d;dz=oz/d;}
 }
 return {distance:best,dx,dz};
}
/** Eases her back over the line; `out` receives x and z. Never moves her more than half a metre at a time. */
export function resolveBorder(x,z,out={x:0,z:0}){
 const o=outside(x,z);out.x=x;out.z=z;out.held=false;if(!o)return out;
 const give=Math.min(o.distance,Math.min(.5,o.distance<.6?o.distance:.22+o.distance*.12));
 out.x+=o.dx*give;out.z+=o.dz*give;out.held=true;return out;
}
