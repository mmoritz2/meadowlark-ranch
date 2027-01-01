/* Long and short hair of the new horses (drawn by tools/akhal/hair.py): its material, its swing, and how it hangs.
 * Locks are skinned to the neck like the skin, so a mane would point backwards when the head goes down to graze. Here
 * every lock of the mane is turned about its own root until it hangs down again. Metres, +Z forward, +Y up. */
import {applyHorseHairSurface} from './horse-hair-surface.js?v=hair-surface-1';
import {WIND} from './weather/wind.mjs?v=1';
import {atOnce,each} from './in-steps.mjs?v=1';

/** All numbers of an attribute as they are meant, quickly: the ones that are kept small in the file are shares of their greatest number. */
function numbers(q){
 const A=q.array,n=q.count*q.itemSize;if(!q.isInterleavedBufferAttribute){if(!q.normalized)return A;const f=1/{Uint8Array:255,Uint16Array:65535,Int8Array:127,Int16Array:32767}[A.constructor.name],out=new Float32Array(n);if(f){for(let i=0;i<n;i++)out[i]=A[i]*f;return out;}}
 const out=new Float32Array(n);for(let i=0,p=0;i<q.count;i++)for(let c=0;c<q.itemSize;c++)out[p++]=q.getComponent(i,c);return out;
}
/** Where each lock begins, for every point of it: locks follow each other in the file, each from its root to its end. The fourth number is
 * the side of the neck the whole lock belongs to (1 left, -1 right). A lock whose points crossed the middle under the throat was once
 * pushed to both sides at the same time, and bent at a right angle there. */
export const hairRoots=(THREE,geometry,skeleton)=>atOnce(rootSteps(THREE,geometry,skeleton));
function* rootSteps(THREE,geometry,skeleton){
 const p=geometry.attributes.position,n=p.count,out=new Float32Array(n*4),V=numbers(geometry.attributes.uv),X=numbers(p),locks=[];yield;
 for(let i=0,next=4096;i<n;){if(i>next){yield;next=i+4096;}const v0=V[i*2+1];let row=i;while(row<n&&Math.abs(V[row*2+1]-v0)<1e-4)row++;let x=0,y=0,z=0;for(let k=i;k<row;k++){x+=X[k*3];y+=X[k*3+1];z+=X[k*3+2];}
  const wide=row-i;x/=wide;y/=wide;z/=wide;let end=row,last=v0,lean=0;for(let v;end<n&&(v=V[end*2+1])>last-1e-4&&v>v0+1e-4;end++)last=v;
  for(let k=i;k<end;k++)lean+=X[k*3]-x;const side=lean<0?-1:1;for(let k=i*4;k<end*4;k+=4){out[k]=x;out[k+1]=y;out[k+2]=z;out[k+3]=side;}locks.push(i,wide,end);i=end;}
 yield* easeStrands(THREE,geometry,skeleton,locks);geometry.setAttribute('akRoot',new THREE.BufferAttribute(out,4));const hang=geometry.attributes._hang;let poll=0;for(let i=0;i<n;i++)if(hang.getY(i)<.5)poll=Math.max(poll,out[i*4+2]);geometry.userData.akPoll=poll;yield;geometry.userData.akLines=yield* hairLines(geometry);
}
/** Every point of a lock was given the four bones of the skin nearest to it. Along a long lock these change: from the poll over the neck to
 * the shoulder there are seven, and wherever the fifth took the place of the fourth the lock jumped, up to eight centimetres at a gallop, when
 * the neck goes far down and forward; it broke there at a sharp corner. So every lock of the mane keeps four bones for its whole length. The
 * share of any other goes to its neighbours along the neck, and the shares change by and by: not at the root, which stays in the skin, and
 * the more the farther from it. */
function* easeStrands(THREE,geometry,skeleton,locks){
 const a=geometry.attributes,S=a.skinIndex,W=a.skinWeight,hang=a._hang,n=hang.count;if(!S||!W||!skeleton||geometry.userData.akEased)return;geometry.userData.akEased=true;
 // Places along the neck: 0 the shoulders, 1 to 5 the neck, 6 the head, -1 anything else. Numbers of their own: the ones in the file stay as they are.
 const chain=skeleton.bones.map(b=>{const m=/neck_0?(\d)/.exec(b.name);return m?+m[1]:/head|jaw|ear|eye/i.test(b.name)?6:/spine_03/.test(b.name)?0:-1;});
 const J=new Uint16Array(n*4),G=new Uint16Array(n*4),R=64,K=24,all=new Float32Array(R*K),slot=new Int16Array(chain.length).fill(-1),total=new Float32Array(K);
 J.set(numbers(S));{const w=numbers(W);for(let i=0;i<n*4;i++)G[i]=w[i]*65535+.5;}yield;
 for(let o=0,next=4096;o<locks.length;o+=3){const i=locks[o];if(i>next){yield;next=i+4096;}const wide=locks[o+1],rows=Math.floor((locks[o+2]-i)/wide);
  if(hang.getY(i)<.5&&rows>4&&rows<=R){
   const met=[];all.fill(0,0,rows*K);total.fill(0);
   for(let r=0;r<rows;r++)for(let c=0;c<4;c++){const p=(i+r*wide)*4+c,w=G[p];if(!w)continue;const b=J[p];let k=slot[b];if(k<0){if(met.length>=K)continue;k=slot[b]=met.length;met.push(b);}all[r*K+k]+=w;total[k]+=r<8?w*8:w;}   // the first part lies on the crest and must stay with the skin
   // The bones of this lock in their order along the neck; the one that is missed least goes first.
   const line=met.map((b,k)=>k).sort((x,y)=>chain[met[x]]-chain[met[y]]),at=k=>chain[met[k]];
   while(line.length>4){let best=0,least=Infinity;for(let k=0;k<line.length;k++){const p=at(line[k]),down=k?p-at(line[k-1]):0,up=k<line.length-1?at(line[k+1])-p:0,cost=total[line[k]]*(down&&up?down*up*.5:(down||up||.01)*1.5);if(cost<least){least=cost;best=k;}}
    const b=line[best],lo=line[best-1],hi=line[best+1],f=lo===undefined?1:hi===undefined?0:at(hi)>at(lo)?(at(b)-at(lo))/(at(hi)-at(lo)):0;
    for(let r=0;r<rows;r++){const w=all[r*K+b];if(w){if(f<1)all[r*K+lo]+=w*(1-f);if(f>0)all[r*K+hi]+=w*f;}}if(f<1)total[lo]+=total[b]*(1-f);if(f>0)total[hi]+=total[b]*f;line.splice(best,1);}
   const m=line.length,share=[0,0,0,0];
   for(let r=2;r<rows;r++){const soft=Math.min(EASE,(r-6)*.4),reach=soft>.2?Math.ceil(soft*2.2):0;let sum=0;share.fill(0);
    for(let d=-reach;d<=reach;d++){const q=Math.min(rows-1,Math.max(0,r+d))*K,f=reach?Math.exp(-d*d/(2*soft*soft)):1;for(let c=0;c<m;c++){const w=all[q+line[c]]*f;share[c]+=w;sum+=w;}}
    if(sum)for(let v=i+r*wide;v<i+(r+1)*wide;v++)for(let c=0;c<4;c++){J[v*4+c]=c<m?met[line[c]]:0;G[v*4+c]=share[c]/sum*65535+.5;}}
   for(const b of met)slot[b]=-1;
  }}
 geometry.setAttribute('skinIndex',new THREE.BufferAttribute(J,4));geometry.setAttribute('skinWeight',new THREE.BufferAttribute(G,4,true));
}
const EASE=3;
/** Least squares y = a + b x + c x x. */
function arch(list){
 const m=[0,0,0,0,0],r=[0,0,0];for(const [x,y]of list){let q=1;for(let k=0;k<5;k++){m[k]+=q;if(k<3)r[k]+=q*y;q*=x;}}
 const a=[[m[0],m[1],m[2],r[0]],[m[1],m[2],m[3],r[1]],[m[2],m[3],m[4],r[2]]];
 for(let c=0;c<3;c++){let p=c;for(let k=c+1;k<3;k++)if(Math.abs(a[k][c])>Math.abs(a[p][c]))p=k;[a[c],a[p]]=[a[p],a[c]];if(Math.abs(a[c][c])<1e-9)return[0,0,0];for(let k=0;k<3;k++)if(k!==c){const f=a[k][c]/a[c][c];for(let q=c;q<4;q++)a[k][q]-=f*a[c][q];}}
 return a.map((l,i)=>l[3]/l[i]);
}
/** The line of the crest (height over z, from the roots of the mane) and the middle of the tail (z over height), with the height of the dock. */
function* hairLines(geometry){
 const p=geometry.attributes.position,h=geometry.attributes._hang,r=geometry.attributes.akRoot,crest=[],sum=new Map();let dock=0;
 yield* each(p.count,4096,(i0,i1)=>{for(let i=i0;i<i1;i++){const part=h.getY(i);if(part<.5)crest.push([r.getZ(i),r.getY(i)]);else if(part>1.5&&part<2.5){dock=Math.max(dock,r.getY(i));const k=Math.round(p.getY(i)/.05),q=sum.get(k)||[0,0,0];q[0]+=p.getY(i);q[1]+=p.getZ(i);q[2]++;sum.set(k,q);}}});
 const reach=[],uv=geometry.attributes.uv;let tips=0,rise=0,end=0;for(let i=0;i<uv.count;i++)if(h.getY(i)<.5)end=Math.max(end,uv.getY(i));yield* each(p.count,4096,(i0,i1)=>{for(let i=i0;i<i1;i++)if(h.getY(i)<.5&&Math.abs(uv.getY(i)-end)<.03){tips++;rise+=p.getY(i)-r.getY(i);reach.push(Math.hypot(p.getX(i)-r.getX(i),p.getY(i)-r.getY(i),p.getZ(i)-r.getZ(i)));}});reach.sort((a,b)=>a-b);
 return{long:reach[Math.floor(reach.length*.7)]||.5,up:rise/Math.max(1,tips)>0,crest:arch(crest),tail:arch([...sum.values()].filter(q=>q[2]>12).map(q=>[q[0]/q[2],q[1]/q[2]])),dock};
}
/** A living neck is not the same left and right: under the mane this one is up to four centimetres thicker on the right. For every
 * point of the mane: twice the middle of the neck at that place, so that a lock laid to the other side lies on the skin there, too.
 * Worked out once, when somebody wears such a cut for the first time. */
function findMiddle(THREE,mesh,skin){
 const g=mesh.geometry.userData.hairLevels?.[0]||mesh.geometry;if(g.attributes.akMiddle||!skin)return;const cell=.025,at=skin.geometry.attributes.position,L=new Map(),key=(y,z)=>y*4096+z,a=g.attributes.position,h=g.attributes._hang;
 for(let i=0;i<at.count;i++){const z=at.getZ(i),x=at.getX(i);if(z<.1||Math.abs(x)<.004)continue;const k=key(Math.round(at.getY(i)/cell),Math.round(z/cell)),q=L.get(k)||[0,0];if(x>0)q[0]=Math.max(q[0],x);else q[1]=Math.max(q[1],-x);L.set(k,q);}
 const seen=new Map(),mid=(y,z)=>{const k=key(y,z);let v=seen.get(k);if(v!==undefined)return v;let sum=0,n=0;for(let r=2;r<=6&&!n;r+=2)for(let b=-r;b<=r;b++)for(let c=-r;c<=r;c++){const q=L.get(key(y+b,z+c));if(!q||!q[0]||!q[1])continue;const w=1/(1+b*b+c*c);sum+=(q[0]-q[1])*w;n+=w;}seen.set(k,v=n?sum/n:0);return v;};
 const out=new Float32Array(a.count);for(let i=0;i<a.count;i++){if(h.getY(i)>=.5)continue;const y=a.getY(i)/cell,z=a.getZ(i)/cell,y0=Math.floor(y),z0=Math.floor(z),f=y-y0,q=z-z0;out[i]=(mid(y0,z0)*(1-q)+mid(y0,z0+1)*q)*(1-f)+(mid(y0+1,z0)*(1-q)+mid(y0+1,z0+1)*q)*f;}
 const attribute=new THREE.BufferAttribute(out,1);for(const c of g.userData.hairLevels||[g])c.setAttribute('akMiddle',attribute);
}
/** Does this lock hang on the other side of the neck in the cut he wears? The same as SWAPPED in the shader. */
export function swappedLock(mesh,i){const side=mesh.userData.akShape?.phBunch.w||0;if(!side||mesh.geometry.attributes._hang.getY(i)>=.5)return false;if(side<1.5)return true;const f=mesh.geometry.attributes.hairMass.getW(i)*43.7+7;return f-Math.floor(f)>.5;}
/** The cut of one point, as in the shader; the small swing of waves is left out. `root` changes sides with it. */
function shapePoint(mesh,i,out,root){
 const U=mesh.userData.akShape,g=mesh.geometry.attributes,part=g._hang.getY(i),mane=part<.5;if(!mane&&(part<1.5||part>=2.5))return;
 const ease=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x);},far=out.distanceTo(root),hem=(mane?U.phHemM:U.phHemT).x;
 if(mane&&U.phBunch.x>0){const c=mesh.geometry.userData.akPoll-(Math.floor((mesh.geometry.userData.akPoll-root.z)/U.phBunch.x)+.5)*U.phBunch.x,k=U.phBunch.y*ease(0,U.phBunch.z,far)*(1-.62*ease(U.phBunch.z,U.phBunch.z+.2,far)),l=U.phCrest;out.y+=(l.y+l.z*(c+root.z))*(c-root.z)*k;out.z+=(c-out.z)*k;}
 if(swappedLock(mesh,i)){const m=g.akMiddle?g.akMiddle.getX(i):0;out.x=m-out.x;root.x=m-root.x;}
 if(hem>0&&far>hem)out.sub(root).multiplyScalar(hem/far).add(root);
}
/** The cuts of mane and tail: see SHAPES. Only what differs from hair as it grew is written down. `to`: a mane shorter than so many metres grows until it can wear the cut. `bunch`, `pinch`: metres from band to band. */
const CUT={wave:[0,0,0,0],hem:[0,0,0,0]};
function layShape(u,mesh,shape){
 const m=shape?.mane||null,t=shape?.tail||null,l=mesh.geometry.userData.akLines,all={phWaveM:m?.wave||CUT.wave,phWaveT:t?.wave||CUT.wave,phHemM:m?.hem||CUT.hem,phHemT:t?.hem||CUT.hem,phBunch:[...(m?.bunch||[0,0,0]),m?.side||0],phPinch:t?.pinch||[0,0,1,1],phAxisZ:[...l.tail,t?.calm??1],phCrest:[...l.crest,l.dock]};
 for(const [k,v]of Object.entries(all))u[k].value.set(v[0]||0,v[1]||0,v[2]||0,v[3]||0);
 mesh.userData.akShape=m||t?u.shapes:null;
}
/** Fewer locks farther away: the most needed ones come first in the file. All levels share what is noted about the hair:
 * a horse may get his other coat while he is far off. */
export function* levelSteps(THREE,mesh){
 const g=mesh.geometry;yield* rootSteps(THREE,g,mesh.skeleton);
 g.userData.hairLevels=[g,...[mesh.userData.middle,mesh.userData.far].map(n=>{const c=new THREE.BufferGeometry();for(const [k,a]of Object.entries(g.attributes))c.setAttribute(k,a);c.setIndex(g.index);c.setDrawRange(0,n*3);c.boundingSphere=g.boundingSphere;c.boundingBox=g.boundingBox;c.userData=g.userData;return c;})];
}
/** How the mane hangs when the neck goes down: by which share of its length, more or less, a lock has turned downward (`bend`) and has slid
 * across the neck to its underside (`over`), how far it slides there near the withers and behind the ears, in metres (`low`,
 * `high`): beside the head and behind the cheek, never over the face; and how much less turns right behind the ears. Where the neck
 * grows out of the shoulders the skin swells when he grazes: `lift` is how many metres farther out the hair lies there then. */
export const HANG={long:{bend:.28,over:.42,low:.05,high:.25,ears:.0,draw:0,lift:.03},short:{bend:.36,over:.5,low:0,high:0,ears:.3,draw:.75,lift:.072}};
const hangOf=g=>HANG[g.userData.akShort?'short':'long'];
/** How much of its own length this point has in the cut he wears; the same as phCutOf below. */
function lockCut(mesh,i){const c=mesh.userData.akCut;if(!c)return 1;const g=mesh.geometry.attributes,part=g._hang.getY(i);if(part>=1.5)return part<2.5?c[1]:1;if(c[0]<=1)return c[0];const l=mesh.geometry.userData.akPoll,t=Math.min(1,Math.max(0,(g.akRoot.getZ(i)-l+.6)/.3));return 1+(c[0]-1)*(.3+.7*t*t*(3-2*t));}
/** The same way of hanging as in the shader below, for one point: where the strap of the rein finds the mane. Mesh space. */
export function hangingPoint(THREE,mesh,i,out,sway){
 const g=mesh.geometry.attributes,sk=mesh.skeleton,w=hangingPoint.w||(hangingPoint.w={m:new THREE.Matrix4(),s:new THREE.Matrix4(),b:new THREE.Vector4(),j:new THREE.Vector4(),o:new THREE.Vector3(),g:new THREE.Vector3(),a:new THREE.Vector3(),c:new THREE.Vector3(),g2:new THREE.Vector3()}),e=w.s.elements;
 e.fill(0);w.j.fromBufferAttribute(g.skinIndex,i);w.b.fromBufferAttribute(g.skinWeight,i);for(let k=0;k<4;k++){const f=w.b.getComponent(k);if(!f)continue;const n=w.j.getComponent(k);w.m.multiplyMatrices(sk.bones[n].matrixWorld,sk.boneInverses[n]);for(let q=0;q<16;q++)e[q]+=w.m.elements[q]*f;}
 w.s.premultiply(mesh.bindMatrixInverse).multiply(mesh.bindMatrix);out.fromBufferAttribute(g.position,i);w.a.fromBufferAttribute(g.akRoot,i);const cut=lockCut(mesh,i);if(cut!==1&&(g._hang.getY(i)<.5||g._hang.getY(i)>=1.5&&g._hang.getY(i)<2.5)){out.sub(w.a).multiplyScalar(cut);if(cut>1&&g._hang.getY(i)<.5)out.z*=(1+(cut-1)*.25)/cut;out.add(w.a);}if(mesh.userData.akShape)shapePoint(mesh,i,out,w.a);w.o.copy(out).sub(w.a);const side=g.akRoot.getW(i)*(swappedLock(mesh,i)?-1:1);out.applyMatrix4(w.s);if(g._hang.getY(i)>=.5)return out;
 const H=mesh.userData.akHang||hangOf(mesh.geometry),raw=g._hang.getX(i)/255,turn=v=>{const x=v.x,y=v.y,z=v.z;return v.set(e[0]*x+e[4]*y+e[8]*z,e[1]*x+e[5]*y+e[9]*z,e[2]*x+e[6]*y+e[10]*z);},ease=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x);};
 turn(w.o);turn(w.g.set(0,-1,0)).normalize();const poll=mesh.geometry.userData.akPoll,z=g.akRoot.getZ(i),all=Math.acos(Math.min(1,Math.max(-.85,-w.g.y))),t=1-Math.cos(all),up=ease(poll-.62,poll-.04,z);
 // turned about the root by more and more of the angle
 const crown=ease(poll-.16,poll-.05,z);const angle=all*ease(0,H.bend,Math.sqrt(raw/3))*(1-H.ears*crown*(1-ease(.15,.7,raw))),c=Math.cos(angle),q=Math.sin(angle);w.a.crossVectors(w.g,w.c.set(0,-1,0)).normalize();const dot=w.a.dot(w.o)*(1-c),n=w.c.crossVectors(w.a,w.o).multiplyScalar(q).addScaledVector(w.o,c).addScaledVector(w.a,dot).multiplyScalar(1-H.draw*crown*ease(.12,.62,t));
 n.x*=1+.55*t;n.x+=side*(.022+.048*ease(0,.45,raw))*Math.min(1,1.6*Math.sqrt(Math.min(t,1)*(2-Math.min(t,1))))+side*.03*ease(0,.2,t)*(1-ease(.35,.8,t))*ease(0,.03,w.o.length());
 turn(w.g2.set(0,0,1)).normalize();n.x+=side*.56*(1-ease(poll-.62,poll-.24,z))*Math.max(0,-((n.x-w.o.x)*w.g2.x+(n.y-w.o.y)*w.g2.y+(n.z-w.o.z)*w.g2.z));
 const back=ease(.12,.62,t)*ease(0,H.over,raw*Math.min(cut,1))*(H.low+(H.high-H.low)*up)*(1+.13*Math.sin(z*47));n.x+=w.g.x*back;n.z+=w.g.z*back;n.y*=1-.10*ease(.12,.62,t)*up;
 out.add(n.sub(w.o));{const l=mesh.userData.akPull,d=w.o.length();if(l&&l.w>0)out.x+=side*l.z*l.w*(1-ease(poll-.53,poll-.27,z))*ease(0,.035,d)*(1-.4*ease(.22,.5,d));}if(sway){const z2=ease(.56,.84,z),f=raw*raw*Math.min(cut,1.5)*.80*(.35+.65*z2),s=side;out.x+=f*(sway.x*.35+s*(Math.abs(sway.z)*.34+Math.abs(sway.y)*.18));out.y+=f*sway.y;out.z+=f*sway.z;}return out;
}
/** High over a fence her hands lie on the neck, and the mane that falls there goes under them: how far out (`x`) a hair lies that
 * hangs `r` metres from a hand, when hair under the hand lies at `flat`. The shader below does the same. */
export function underHand(x,flat,r){const t=Math.min(1,Math.max(0,(r-.05)/.10));return x>flat?x+(flat-x)*(1-t*t*(3-2*t)):x;}
const SWAPPED='(_hang.y<.5&&(phBunch.w>1.5?fract(hairMass.w*43.7+7.0)>.5:phBunch.w>.5))';
const SWAY=`
 {
  float phH=_hang.x/255.0,phR=_hang.y,phMade=phCutOf(_hang.y),phMine=.82+.36*(hairMass.w*.5+.5),akS0=akRoot.w;if(SWAPPED_HERE)akS0=-akS0;   // his side of the neck
  if(phR<.5){
   // Down as it was for the standing horse, where the neck has taken it, and by and by back to where down is.
   vec3 akG=normalize((skinMatrix*vec4(0.0,-1.0,0.0,0.0)).xyz),akO=(skinMatrix*vec4(phO,0.0)).xyz;float akAll=acos(clamp(-akG.y,-.85,1.0));
   float akLift=phEars.z*phEars.w*(1.0-smoothstep(phPoll-.53,phPoll-.27,akRoot.z))*smoothstep(0.0,.035,phLie.x)*(1.0-.4*smoothstep(.22,.5,phLie.x));transformed.x+=akS0*akLift;
   if(akAll>.02){
    float akT=1.0-cos(akAll),akLow=smoothstep(.12,.62,akT),akCrown=smoothstep(phPoll-.16,phPoll-.05,akRoot.z),akUp=smoothstep(phPoll-.62,phPoll-.04,akRoot.z);
    float akR=akAll*smoothstep(0.0,phHang.x,sqrt(phH/3.0))*(1.0-phEars.x*akCrown*(1.0-smoothstep(.15,.7,phH))),akC=cos(akR);vec3 akA=normalize(cross(akG,vec3(0.0,-1.0,0.0))+vec3(1.0e-6,0.0,0.0));
    vec3 akN=(akO*akC+cross(akA,akO)*sin(akR)+akA*dot(akA,akO)*(1.0-akC))*(1.0-phEars.y*akCrown*akLow);
    akN.x*=1.0+.55*akT;akN.x+=akS0*(.022+.048*smoothstep(0.0,.45,phH))*min(1.0,1.6*sqrt(min(akT,1.0)*(2.0-min(akT,1.0))))+akS0*.03*smoothstep(0.0,.2,akT)*(1.0-smoothstep(.35,.8,akT))*smoothstep(0.0,.03,length(akO));   // round the neck, not through it
    // near the withers a lock that turns down comes to lie over the shoulder, and he is broader there
    akN.x+=akS0*.56*(1.0-smoothstep(phPoll-.62,phPoll-.24,akRoot.z))*max(0.0,-dot(akN-akO,normalize((skinMatrix*vec4(0.0,0.0,1.0,0.0)).xyz)));
    // and across the neck to its underside: the mane hangs beside the head and behind the cheek, not over the face
    akN.xz+=akG.xz*(akLow*smoothstep(0.0,phHang.y,phH*min(phMade,1.0))*mix(phHang.z,phHang.w,akUp)*(1.0+.13*sin(akRoot.z*47.0)));akN.y*=1.0-.10*akLow*akUp;
    transformed+=akN-akO;
   }
  }
  // Long hair lags behind the horse and streams back when he runs; what lies on the neck slides along it, never into it.
  phH*=phH*(phR>2.5?.30:phR>1.5?.75*phAxisZ.w:1.0)*phMine*phLong*min(phMade,1.5);
  vec3 phD=phSway*phH;if(phR>.5&&phR<1.5)phD=vec3(phD.x*.6,min(phD.y,0.0)*.3,phD.z*.12);   // the forelock stays on the forehead
 if(phR<.5)phD*=.80*mix(.35,1.0,smoothstep(.56,.84,akRoot.z));   // near the withers, where her hands are, the mane lies quieter
 float phOut=akS0;if(phR<.5)phD.x=phD.x*.35+phOut*(abs(phD.z)*.34+abs(phD.y)*.18);
  phD+=vec3(.6,.25,1.0)*sin(phTime*(5.0+phMine)+transformed.y*8.0+hairMass.w*5.0)*phWind*.020*phH;
  transformed+=phD;
  if(phR<.5)for(int i=0;i<2;i++){vec4 akH=phHands[i];float akS=akH.x<0.0?-1.0:1.0,akX=transformed.x*akS,akI=akH.x*akS;if(akX>akI)transformed.x=akS*mix(akX,akI,akH.w*(1.0-smoothstep(.05,.15,distance(transformed.yz,akH.yz))));}
 }`.replace('SWAPPED_HERE',SWAPPED);
/* Cuts and curls: numbers of the one shader all horses share, so a new cut needs no new shader and no new model.
 * `phWaveM`, `phWaveT` (mane, tail): how far a lock swings (metres), 2 pi / length of a wave, how much of a corkscrew it is, how strongly
 * the single hairs are crimped. `phHemM`, `phHemT`: cut off at so many metres from the root, by a pattern (0 straight, 1 scallops,
 * 2 points, 3 longer to the withers), its size in metres, its depth. `phBunch`: the mane drawn together every x metres, how
 * tightly, how far below the root; w: 1 on the other side of the neck, 2 parted down the middle. `phPinch`: the tail tied every x metres from y below
 * the dock on, down to the share z; w: how full it is between. `phAxisZ`: middle of the tail (z = a + b y + c y*y) and how freely it swings. */
const SHAPES='uniform vec3 phTie;uniform vec4 phWaveM,phWaveT,phHemM,phHemT,phBunch,phPinch,phAxisZ;uniform vec4 phCrest;varying vec4 phLie;\n';
const PARS=SHAPES+'varying float phPart,phMid,phBand;uniform float phEven;attribute vec2 _hang;attribute float akBand;attribute vec4 akRoot;attribute float akMiddle;uniform vec3 phSway;uniform float phTime,phWind,phLong,phPoll;uniform vec4 phHands[2],phHang;uniform vec4 phEars;uniform vec3 phCut;\nfloat phCutOf(float r){return r>2.5?1.0-smoothstep(phCut.z-.012,phCut.z+.012,akRoot.y):r>1.5?phCut.y:r>.5?(phCut.x<.01?1.0:mix(1.0,min(phCut.x,1.35),.55)):phCut.x>1.0?1.0+(phCut.x-1.0)*mix(.30,1.0,smoothstep(phPoll-.60,phPoll-.30,akRoot.z)):phCut.x;}\n';
/** A lock that is cut shorter, or grown longer, ends sooner or later on its own line; the tail never drags over the ground. */
const LENGTH=`#include <begin_vertex>
 {float phK0=phCutOf(_hang.y);transformed=akRoot.xyz+(position-akRoot.xyz)*phK0;if(_hang.y<.5&&phK0>1.0)transformed.z=akRoot.z+(position.z-akRoot.z)*(1.0+(phK0-1.0)*.25);}if(_hang.y>1.5&&_hang.y<2.5&&phCut.y>1.0&&transformed.y<.30)transformed.y=.05+.25*exp((transformed.y-.30)/.25);
 if(_hang.y<.5&&phCut.x<.62&&phCut.x>.01){float phB=(1.0-smoothstep(.36,.62,phCut.x));transformed.x=mix(transformed.x,akRoot.x+(transformed.x-akRoot.x)*.35,phB);transformed.y+=phB*.105*smoothstep(0.0,1.0,sqrt(_hang.x/255.0));}   // a mane cut that short stands up
 vec3 phRt=akRoot.xyz;phLie=vec4(0.0);
 if(_hang.y<.5||_hang.y>1.5&&_hang.y<2.5){
  float phTied=1.0;bool phIsM=_hang.y<.5;vec3 phQ=transformed-phRt;float phL=length(phQ);
  if(phIsM&&phBunch.x>0.0){   // drawn together under a band, and loose again below it
   float phC=phPoll-(floor((phPoll-akRoot.z)/phBunch.x)+.5)*phBunch.x,phG=phBunch.y*smoothstep(0.0,phBunch.z,phL)*(1.0-.62*smoothstep(phBunch.z,phBunch.z+.20,phL));
   float phY=(phCrest.y+phCrest.z*(phC+akRoot.z))*(phC-akRoot.z);transformed.z=mix(transformed.z,phC,phG);transformed.y+=phY*phG;
  }
  if(!phIsM&&phPinch.x>0.0){   // tied again and again, full in between
   float phD0=phCrest.w-transformed.y-phPinch.y,phU=phD0/phPinch.x,phK=phD0<0.0?mix(1.0,phPinch.z,smoothstep(-.10,0.0,phD0)):mix(phPinch.z,phPinch.w,pow(max(sin(3.14159*fract(phU)),0.0),.62));
   float phZ=phAxisZ.x+transformed.y*(phAxisZ.y+transformed.y*phAxisZ.z);transformed.x*=phK;transformed.z=phZ+(transformed.z-phZ)*phK;phTied=2.0+max(phU,-1.0);
  }
  vec4 phW=phIsM?phWaveM:phWaveT;
  if(phW.x>0.0){
   float phA=phW.x*smoothstep(.03,.20,phL),phP=phL*phW.y+(phIsM?akRoot.z*7.0:akRoot.y*5.0+floor(hairMass.w*2.0)*1.6)+hairMass.w*(1.0-.4*phW.z)*1.5,phS=sin(phP),phCo=cos(phP),phO1=phIsM?akRoot.w:sign(hairMass.x+1.0e-5);
   transformed.z+=phA*phS;transformed.x+=phO1*phA*phW.z*(1.0+phCo);transformed.y+=phA*.55*phW.z*phS;phLie.z=phCo*min(phA*phW.y,1.4);
  }
  if(SWAPPED_HERE){transformed.x=akMiddle-transformed.x;phRt.x=akMiddle-phRt.x;}
  phLie.x=phL;phLie.y=position.z;phLie.w=phTied;
#ifdef PH_SHADOW
  {float phH1=phIsM?phHemM.x:phHemT.x;if(phH1>0.0&&phL>phH1)transformed=phRt+(transformed-phRt)*(phH1/phL);}
#endif
 }
 vec3 phO=transformed-phRt;`.replace('SWAPPED_HERE',SWAPPED);
/* Little things pinned into loose hair: every pin moves exactly as the one hair does that it sits on. All its corners carry that
 * hair's numbers and go through the same shader; `pinAt` is where a corner lies in the pin's own frame (metres; x along the horse, y up, z out
 * of the hair), `pinOut` the way out of the hair for the standing horse. */
const PINNED=`
 vec3 phOut3=normalize((skinMatrix*vec4(pinOut,0.0)).xyz),phUp3=_hang.y<.5?vec3(0.0,1.0,0.0):normalize((skinMatrix*vec4(0.0,1.0,0.0,0.0)).xyz);
 vec3 phAlong=normalize(cross(phUp3,phOut3));phUp3=cross(phOut3,phAlong);transformed+=phAlong*pinAt.x+phUp3*pinAt.y+phOut3*pinAt.z;
 vNormal=normalize(normalMatrix*(phAlong*normal.x+phUp3*normal.y+phOut3*normal.z));`;
function pinned(THREE,mesh,uniforms,list,look){
 const g=mesh.geometry.userData.hairLevels?.[0]||mesh.geometry,a=g.attributes,count=list.reduce((n,p)=>n+(p.geometry.index?p.geometry.index.count:p.geometry.attributes.position.count),0),copied=['position','akRoot','_hang','hairMass','akMiddle','skinIndex','skinWeight'].filter(k=>a[k]),out=new THREE.BufferGeometry(),size=k=>a[k].itemSize,to={};
 for(const k of copied)to[k]=k==='skinIndex'?new Uint16Array(count*4):new Float32Array(count*size(k));const at=new Float32Array(count*3),way=new Float32Array(count*3),nor=new Float32Array(count*3),col=new Float32Array(count*3);let n=0;
 for(const p of list){const q=p.geometry,P=q.attributes.position,N=q.attributes.normal,C=q.attributes.color,m=q.index?q.index.count:P.count;for(let j=0;j<m;j++,n++){const v=q.index?q.index.getX(j):j;for(const k of copied)for(let c=0;c<size(k);c++)to[k][n*size(k)+c]=a[k]['get'+'XYZW'[c]](p.i);
   for(let c=0;c<3;c++){at[n*3+c]=P.getComponent(v,c);nor[n*3+c]=N.getComponent(v,c);col[n*3+c]=C?C.getComponent(v,c):1;}way[n*3]=p.out.x;way[n*3+1]=p.out.y;way[n*3+2]=p.out.z;}}
 for(const k of copied)out.setAttribute(k,new THREE.BufferAttribute(to[k],size(k)));out.setAttribute('normal',new THREE.BufferAttribute(nor,3));out.setAttribute('color',new THREE.BufferAttribute(col,3));out.setAttribute('pinAt',new THREE.BufferAttribute(at,3));out.setAttribute('pinOut',new THREE.BufferAttribute(way,3));
 const m=new THREE.MeshStandardMaterial({name:'Hair pins',vertexColors:true,side:THREE.DoubleSide,roughness:look.rough??.5,metalness:look.metal??0,envMapIntensity:look.env??1});if(look.glow){m.emissive=new THREE.Color(look.glow);m.emissiveIntensity=look.light??.15;}
 m.onBeforeCompile=shader=>{Object.assign(shader.uniforms,uniforms);shader.vertexShader='attribute vec4 hairMass;attribute vec3 pinAt,pinOut;'+PARS+shader.vertexShader.replace('#include <begin_vertex>',LENGTH).replace('#include <skinning_vertex>','#include <skinning_vertex>'+SWAY+PINNED);};m.customProgramCacheKey=()=>'akhal-pins-4';
 const o=new THREE.SkinnedMesh(out,m);o.name='Hair pins';o.bindMode=mesh.bindMode;o.position.copy(mesh.position);o.quaternion.copy(mesh.quaternion);o.scale.copy(mesh.scale);o.matrixAutoUpdate=mesh.matrixAutoUpdate;o.matrix.copy(mesh.matrix);mesh.parent.add(o);o.updateMatrixWorld(true);o.bind(mesh.skeleton,mesh.bindMatrix);o.frustumCulled=false;o.castShadow=false;o.receiveShadow=true;o.userData.own=m;return o;
}
/** The shadow of the hair falls from where the hair hangs, not from where it lay on the standing horse; it is made by the first locks alone. */
function shade(THREE,mesh,uniforms){
 const m=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking}),fewer=mesh.geometry.userData.hairLevels?.at(-1).drawRange.count;m.name='ProudHair shadow';
 m.onBeforeCompile=shader=>{Object.assign(shader.uniforms,uniforms);shader.vertexShader='#define PH_SHADOW\nattribute vec4 hairMass;'+PARS+shader.vertexShader.replace('#include <begin_vertex>',LENGTH).replace('#include <skinning_vertex>',`#include <skinning_vertex>
 mat4 skinMatrix=bindMatrixInverse*(skinWeight.x*boneMatX+skinWeight.y*boneMatY+skinWeight.z*boneMatZ+skinWeight.w*boneMatW)*bindMatrix;`+SWAY);};m.customProgramCacheKey=()=>'akhal-hair-shadow-13';
 mesh.customDepthMaterial?.dispose();mesh.customDepthMaterial=m;let count=0;
 if(fewer){mesh.onBeforeShadow=(r,o,c,s,geometry)=>{count=geometry.drawRange.count;geometry.drawRange.count=Math.min(count,fewer);};mesh.onAfterShadow=(r,o,c,s,geometry)=>{geometry.drawRange.count=count;};}
}
function swing(THREE,inst,mesh,material,{sun=0,long=1,even=1,tail=[1,1,1],feather=[1,1,1],leg=null,core=null,bars=null,glow=0}){
 const H=hangOf(mesh.geometry),u={phSway:{value:new THREE.Vector3()},phTime:{value:0},phWind:{value:0},phLong:{value:long},phSun:{value:sun},phEven:{value:even},phTail:{value:new THREE.Vector3(...tail)},phFeather:{value:new THREE.Vector3(...feather)},phGlow:{value:glow},phLeg:{value:new THREE.Vector4(...leg||[0,0,0],leg?1:0)},phCore:{value:new THREE.Vector4(...core||[0,0,0],core?1:0)},phBars:{value:new THREE.Vector4(...bars||[0,0,0],bars?1:0)},phPoll:{value:mesh.geometry.userData.akPoll},phHang:{value:new THREE.Vector4(H.bend,H.over,H.low,H.high)},phEars:{value:new THREE.Vector4(H.ears,H.draw,H.lift,0)},phHands:{value:[new THREE.Vector4(),new THREE.Vector4()]},phCut:{value:new THREE.Vector3(1,1,9)},phFx:{value:new THREE.Vector4()},phFxA:{value:new THREE.Color()},phFxB:{value:new THREE.Color()}},shapes={},previous=material.onBeforeCompile,key=material.customProgramCacheKey();
 material.onBeforeCompile=function(shader,...rest){previous?.call(this,shader,...rest);Object.assign(shader.uniforms,u);shader.vertexShader=PARS+shader.vertexShader.replace('#include <begin_vertex>',LENGTH).replace('#include <skinning_vertex>','#include <skinning_vertex>'+SWAY);
  // Pale hair takes the colour of the sun as the coat does: warm in the evening.
  shader.vertexShader=shader.vertexShader.replace('hhMass=hairMass;','hhMass=hairMass;hhMass.w*=phEven;phPart=_hang.y;phMid=abs(akRoot.x);phBand=akBand;').replace('objectNormal=hairMass.xyz;','objectNormal=hairMass.xyz;if('+SWAPPED+')objectNormal.x=-objectNormal.x;');
  // The tail and the hair over the hooves may have a colour of their own; magic hair glows a little towards its points.
  shader.fragmentShader=SHAPES+'varying float phPart,phMid,phBand;uniform vec3 phTail,phFeather,phFxA,phFxB;uniform vec4 phLeg,phCore,phBars,phFx;uniform float phGlow,phTime,phPoll;vec3 phLit=vec3(0.0);float phTieHere=0.0;\nvec3 phHue(float h){return clamp(abs(fract(vec3(h)+vec3(0.0,2.0/3.0,1.0/3.0))*6.0-3.0)-1.0,0.0,1.0);}\n'+shader.fragmentShader.replace('#include <map_fragment>',`
 vec4 phW=phPart>1.5?phWaveT:phWaveM,phH=phPart>1.5?phHemT:phHemM;float phCr=0.0;
#ifdef USE_MAP
 {
  // Crimped hair: the single hairs bend inside their lock; near its edges they stay, so no lock borrows hair from its neighbour in the picture.
  vec2 phUv=vMapUv;if(phLie.w>.5&&phW.w>0.0){float phSt=fract(phUv.x*8.0),phP=phLie.x*140.0+hhMass.w*9.0;phCr=cos(phP)*smoothstep(.0,.12,phLie.x);phUv.x+=phW.w*.125*sin(phP)*smoothstep(0.0,.3,phSt)*smoothstep(1.0,.7,phSt)*smoothstep(.0,.12,phLie.x);}
  vec4 sampledDiffuseColor=texture2D(map,phUv,phW.w>0.0?-.6:0.0);diffuseColor*=sampledDiffuseColor;
  float phDeep=1.0;
#ifdef HH_PALE
  phDeep=1.0-.55*hhCalm;   // light runs through white hair: its waves are never as dark in the hollows
#endif
  diffuseColor.rgb*=1.0+phDeep*(.20*phLie.z+.17*phCr*min(phW.w*4.0,1.0));
 }
#endif
 diffuseColor.rgb*=phPart>2.5?phFeather:phPart>1.5?phTail:mix(vec3(1.0),phCore.rgb,phCore.a*(1.0-smoothstep(.0068,.0092,phMid)));   // a Fjord horse: dark down the middle of a pale mane
 if(phPart<.5&&phBars.a>.5)diffuseColor.rgb*=mix(mix(vec3(1.0),phBars.rgb,1.0-smoothstep(.62,.98,hhLay.x)*.75),vec3(1.0),smoothstep(.25,.75,phBand));   // a zebra: the stripes of its neck go on into its mane, and the points are dark
 phTieHere=phPart>1.5?(phPinch.x>0.0&&phLie.w>1.5&&phPart<2.5?abs(fract(phLie.w+.5)-.5)*phPinch.x:9.0):(phBunch.x>0.0&&phLie.w>.5?abs(phLie.x-phBunch.z):9.0);phTieHere=1.0-smoothstep(.0085,.0105,phTieHere);diffuseColor.rgb=mix(diffuseColor.rgb,phTie*(.86+.14*sin(vMapUv.y*900.0)),phTieHere);   // the ribbon round every bunch
 if(phPart>2.5)diffuseColor.rgb=mix(diffuseColor.rgb,phLeg.rgb*texture2D(map,vMapUv).g*2.5,phLeg.a*(1.0-smoothstep(.10,.72,hhLay.x)));   // on the leg it still has the colour of the leg
// Magic manes from the shop: the colour runs along every lock, the hairs keep their own light and dark.
 if(phFx.x>.5&&phPart<2.5&&(phFx.z>2.5||(phFx.z>1.5)==(phPart>1.5))){
  float phT=clamp(hhLay.x,0.0,1.0),phG=phFx.w,phS=clamp(texture2D(map,vMapUv).g*2.6,.25,1.5);vec3 phC=mix(phFxA,phFxB,pow(phT,1.5));
  if(phFx.y>2.5)phC=mix(vec3(dot(phHue(phT*.85+phTime*.05),vec3(.33))),phHue(phT*.85+phTime*.05),.86);
  else if(phFx.y>1.5){float phF=.72+.28*sin(phTime*9.0+phT*22.0)*sin(phTime*3.7+phT*9.0);phC*=phF;phG*=phF;}
  else phC+=.6*pow(max(0.0,sin(phT*60.0+phTime*2.3+hhMass.w*31.0)*sin(phT*37.0-phTime*1.1+hhMass.w*53.0)),12.0)*phS;
  diffuseColor.rgb=mix(diffuseColor.rgb,phC*phS*.50,.90);phLit=phC*phS*phG*(.05+.20*phT*phT);
 }`)
      .replace('#include <alphatest_fragment>',`if(phLie.w>.5&&phH.x>0.0){   // cut with scissors, a hair more here and there
  float phE=phH.x;float phT=clamp((phLie.y-phPoll+.62)/.62,0.0,1.0);if(phH.y>2.5)phE*=mix(1.35,.72,phT);else if(phH.y>1.5)phE-=phH.w*abs(fract(phLie.y/phH.z)*2.0-1.0);else if(phH.y>.5)phE-=phH.w*(1.0-abs(sin(3.14159*phLie.y/phH.z)));
  phE+=(texture2D(map,vMapUv*vec2(3.0,.7)).g-.35)*.020+hhMass.w*.006;diffuseColor.a*=clamp((phE-phLie.x)/.005,0.0,1.0);
 }
 if(phTieHere>.5)diffuseColor.a=max(diffuseColor.a,.6);
#include <alphatest_fragment>`)
   // Hair over the hooves lies open on the leg: it is not dark at its roots like a mane.
   .replace('hhShade=mix(.42,1.12,hhDepth)*mix(.74,1.14,smoothstep(0.0,.55,hhLay.x));','hhShade=mix(.42,1.12,hhDepth)*mix(.74,1.14,smoothstep(0.0,.55,hhLay.x));if(phPart>2.5)hhShade=mix(.90,1.14,hhDepth);')
   .replace('tbn=mat3(normalize(cross(hhDown,normal)),hhDown,normal);','normal=normalize(normal-hhDown*(.42*phLie.z+.30*phCr*min(phW.w*4.0,1.0)));tbn=mat3(normalize(cross(hhDown,normal)),hhDown,normal);')
   .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=diffuseColor.rgb*phGlow*(.12+.88*hhLay.x*hhLay.x)+phLit;');
  if(sun)shader.fragmentShader='uniform float phSun;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`#if NUM_DIR_LIGHTS>0
 {vec3 phC=directionalLights[0].color;phC/=max(max(phC.r,max(phC.g,phC.b)),1.0e-4);float phLow=1.0-phC.b;outgoingLight*=mix(vec3(1.0),phC/max(dot(phC,vec3(.2126,.7152,.0722)),.05),phSun)*(1.0+.20*phLow);}
 #endif
#include <opaque_fragment>`);};
 material.customProgramCacheKey=()=>key+'|akhal-hair-15'+(sun?'-sun':'');
 for(const k of ['phWaveM','phWaveT','phHemM','phHemT','phBunch','phPinch','phAxisZ','phCrest']){u[k]={value:new THREE.Vector4()};shapes[k]=u[k].value;}u.phTie={value:new THREE.Color('#e8a0b8')};Object.defineProperty(u,'shapes',{value:shapes});
 const place4=new THREE.Matrix4(),bone=inst.boneMap['DEF-neck_03'],p=new THREE.Vector3(),o=new THREE.Vector3(),turn=new THREE.Quaternion(),place=new THREE.Vector3(),size=new THREE.Vector3(),last=new THREE.Vector3(),root=new THREE.Vector3(),v=new THREE.Vector3(),speed=new THREE.Vector3(),s=new THREE.Vector3(),ds=new THREE.Vector3(),pull=new THREE.Vector3(),p2=new THREE.Vector3();let then=0,held=0,leap=0;
 const levels=mesh.geometry.userData.hairLevels,bi=mesh.skeleton.bones.indexOf(bone),high=bi<0?0:p.setFromMatrixPosition(place4.copy(mesh.skeleton.boneInverses[bi]).invert()).y;mesh.userData.akPull=u.phEars.value;
 mesh.onBeforeRender=()=>{
  const level=levels[Math.min(inst.akhalLevel||0,levels.length-1)];if(mesh.geometry!==level)mesh.geometry=level;
  const now=performance.now()/1000,dt=now-then;if(dt<.004)return;then=now;u.phTime.value=now%1000;if(now-held>1.5)for(const q of u.phHands.value)q.w=0;   // nobody holds the reins any more
  // Everything in the horse's own directions: how the middle of the neck moves on him, and how fast he goes.
  inst.scene.matrixWorld.decompose(place,turn,size);turn.invert();p.setFromMatrixPosition(bone.matrixWorld).sub(place).applyQuaternion(turn);{const d=Math.min(1,Math.max(0,(high-p.y/size.y-.16)/.40));u.phEars.value.w=high?d*d*(3-2*d):0;}const rise=(place.y-root.y)/dt;o.copy(place).sub(root).applyQuaternion(turn).divideScalar(dt);root.copy(place);
  if(dt>.12||o.length()>40){last.copy(p);v.set(0,0,0);return;}
  pull.copy(p).sub(last).divideScalar(dt);last.copy(p);const ax=(pull.x-v.x)/dt,ay=(pull.y-v.y)/dt,az=(pull.z-v.z)/dt;v.copy(pull);speed.lerp(o,1-Math.exp(-dt*5));
  const fast=Math.min(1,Math.max(0,speed.z)/14),k=72,c=6.5,step=Math.min(dt,.05),lim=a=>Math.max(-14,Math.min(14,a));
  // High over a fence nothing presses the hair down any more: the mane floats up from the neck and settles again after the landing.
  leap=Math.max(leap*Math.exp(-dt*2.6),Math.min(1,Math.max(0,(Math.abs(rise)-1.5)/1.5)));
  pull.set(-lim(ax)*.5,-lim(ay)*.8,-lim(az)*.8);pull.addScaledVector(s,-k).addScaledVector(ds,-c);pull.z-=k*(.20*fast+.05*leap);pull.y+=k*(.085*fast+.17*leap);
  // A strong wind takes the hair with it, whichever way he stands, and lets go between two gusts.
  {const blow=Math.max(0,WIND.blow.value-.26);if(blow>.01)pull.addScaledVector(p2.set(.94,.10,.34).applyQuaternion(turn),k*blow*(.13+.11*Math.sin(now*2.3)+.06*Math.sin(now*5.1+1)));}
  ds.addScaledVector(pull,step);s.addScaledVector(ds,step);if(s.length()>.26)s.setLength(.26);if(!Number.isFinite(s.x+s.y+s.z)){s.set(0,0,0);ds.set(0,0,0);}
  u.phSway.value.copy(s);u.phWind.value=Math.max(.22+.78*fast,WIND.blow.value);
 };
 shade(THREE,mesh,u);
 // One and the same object as long as he lives: every copy of the horse holds on to it, and what he has on stays on when his coat changes.
 const P=inst.proudHair||(inst.proudHair={worn:{mane:1,tail:1,fx:null,mask:3,shape:null},up:{mane:0,tail:0,legs:[]},
  /** `mane`, `tail`: length as a share of his own; `shape`: {mane,tail}, a cut each (see SHAPES) or null; `fx`: {a,b,glow,mode} or null; `mask`: 1 mane, 2 tail, 3 both. */
  wear(w){Object.assign(P.worn,w);P.lay();},
  /** Hair that is plaited up no longer hangs loose. */
  tuck(part,on){P.up[part]=Math.max(0,P.up[part]+(on?1:-1));P.lay();},
  /** Leg wraps lie over the long hair of the leg: what grows above `height` (metres over the ground, in the hair's own measure) is under them. */
  under(height){P.up.legs.push(height);P.lay();return()=>{P.up.legs.splice(P.up.legs.indexOf(height),1);P.lay();};},
  /** The hairs of the mane (0) or tail (2) as they hang on the standing horse in the cut he wears: [vertex, x, y, z, metres from the root]. */
  hairs(part){const g=P.mesh.geometry.attributes,out=[],q=new THREE.Vector3(),r=new THREE.Vector3(),hem=P.uniforms[part?'phHemT':'phHemM'].value.x||9;for(let i=0;i<g.position.count;i++){if(Math.abs(g._hang.getY(i)-part)>.4)continue;q.fromBufferAttribute(g.position,i);r.fromBufferAttribute(g.akRoot,i);const c=lockCut(P.mesh,i);if(c!==1){q.sub(r).multiplyScalar(c);if(c>1&&!part)q.z*=(1+(c-1)*.25)/c;q.add(r);}const l=q.distanceTo(r);if(l>hem*.75)continue;if(P.mesh.userData.akShape)shapePoint(P.mesh,i,q,r);out.push([i,q.x,q.y,q.z,l]);}return out;},
  /** `list`: [{i: the hair, out: way out of the hair, geometry}], `look`: {rough,metal,env,glow}. */
  pins(list,look={}){return pinned(THREE,P.mesh,P.uniforms,list,look);},
  lay(){const w=P.worn,f=w.fx,own=P.mesh.geometry.userData.akLines.long,to=w.shape?.mane?.to||0,most=P.mesh.geometry.userData.akLines.up?1.35:3.2,c=P.uniforms.phCut.value.set(P.up.mane?0:Math.min(most,Math.max(w.mane,to?Math.min(to/own,most):0)),P.up.tail?.14:w.tail,Math.min(9,...P.up.legs));P.mesh.userData.akCut=c.x===1&&c.y===1?null:[c.x,c.y];{const G=P.mesh.geometry,h=P.mesh.userData.akHang=G.userData.akShort&&own*c.x>.36?HANG.long:hangOf(G);P.uniforms.phHang.value.set(h.bend,h.over,h.low,h.high);P.uniforms.phEars.value.set(h.ears,h.draw,hangOf(G).lift,P.uniforms.phEars.value.w);}   // a short mane that has grown long also falls like a long one when he grazes
  if(w.shape?.mane?.side)findMiddle(THREE,P.mesh,inst.skin);layShape(P.uniforms,P.mesh,P.up.mane||P.up.tail?{mane:P.up.mane?null:w.shape?.mane,tail:P.up.tail?null:w.shape?.tail}:w.shape);if(w.shape?.tie)P.uniforms.phTie.value.set(w.shape.tie);P.uniforms.phFx.value.set(f?1:0,f?f.mode:0,w.mask,f?f.glow:0);if(f){P.uniforms.phFxA.value.set(f.a);P.uniforms.phFxB.value.set(f.b);}}});
 Object.assign(P,{mesh,uniforms:u,levels,hand(side,world){held=performance.now()/1000;const q=mesh.worldToLocal(p2.copy(world));u.phHands.value[side==='left'?0:1].set(q.x,q.y,q.z,1);}});P.lay();
}

/** Lays the finish `h` ({color,roughness,env,specularColor,sun,pale,even,long,tail,feather,leg,core,bars,glow}) on the hair; again when he gets
 * another coat. `tail` and `feather` are given as shares of `color`; `core`: the hair that grows in the very middle of the mane, a share too; `leg`: the coat that the hair over the hooves grows out of. `even`: how much the locks differ in tone; in deep black that would read
 * as tiles on a roof. */
export function dressHair(THREE,inst,mesh,h){
 const near=mesh.geometry.userData.hairLevels?.[0]||mesh.geometry;mesh.geometry=near;
 const old=mesh.material,m=new THREE.MeshPhysicalMaterial({name:'ProudHair',map:old.map,alphaTest:.18,alphaToCoverage:true,side:THREE.DoubleSide,roughness:h.roughness,metalness:0,specularIntensity:.62,envMapIntensity:h.env,anisotropy:.82});
 m.color.setRGB(...h.color);m.specularColor.setRGB(...h.specularColor);if(m.map)m.map.anisotropy=4;mesh.material=m;const i=inst.materials.indexOf(old);if(i>=0)inst.materials[i]=m;else inst.materials.push(m);old.dispose();
 inst.scene.updateMatrixWorld(true);applyHorseHairSurface({THREE,material:m,mesh,body:inst.skin,frame:inst.scene,eyes:[],pale:h.pale||null});
 const g=near.userData;swing(THREE,inst,mesh,m,h);
 // The levels share every attribute, also those that the hair shading has added.
 for(const c of g.hairLevels||[])if(c!==near)for(const [name,a]of Object.entries(near.attributes))c.setAttribute(name,a);
}
