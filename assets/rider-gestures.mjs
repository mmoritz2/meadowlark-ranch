/* What the rider says with her hands: waves, a salute, a kiss blown to a friend, a hug round the horse's neck.
 *
 * A gesture is a few poses in time. A pose tells for each arm where the wrist goes, which way the elbow points, how the hand is held and what
 * the fingers do, and how head and back turn. The arms are reached out with two bones and an elbow, so the hand really arrives at the mouth, the
 * brow or the other hand, for the girl and the boy alike, sitting on any horse or standing on the ground. Everything is laid over the pose the rider has
 * anyway: an arm that is not named keeps the reins.
 *
 * Directions are [out, up, forward]: out is away from the body on the side of that arm, so both arms are written the same way.
 *   at   where the wrist goes, from `from`: 'arm' (the shoulder; 1 = the whole arm), 'head' or 'body' (metres from the skull's joint / the breastbone)
 *   to   where the elbow points          f  where the fingers point          b  where the back of the hand looks          hand  a row of FINGERS
 * head and back: [down, to the left, over to the left] in radians. up: the shoulders lifted (0..1).
 */
const smooth=k=>k*k*(3-2*k),clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),wave=(t,hz,at=0)=>Math.sin((t*hz+at)*Math.PI*2);

/** How far each finger is bent: index, middle, ring, little (knuckle, middle joint, tip), the thumb (across the palm, under it, its two joints), and how far they are spread. */
export const FINGERS=Object.freeze({
 easy:{i:[.22,.34,.20],m:[.28,.42,.24],r:[.34,.50,.28],p:[.38,.54,.30],t:[.10,.05,.15,.15],s:.02},
 open:{i:[.02,.10,.06],m:[.00,.08,.05],r:[.02,.10,.06],p:[.04,.14,.08],t:[-.18,.00,.02,.05],s:.13},
 flat:{i:[.00,.05,.03],m:[.00,.04,.03],r:[.00,.05,.03],p:[.02,.07,.04],t:[.30,.10,.10,.10],s:.00},
 soft:{i:[.18,.22,.12],m:[.22,.26,.14],r:[.26,.30,.16],p:[.30,.34,.18],t:[.12,.10,.12,.12],s:.04},
 fist:{i:[1.32,1.62,.95],m:[1.38,1.66,.95],r:[1.40,1.64,.95],p:[1.40,1.60,.92],t:[.62,.62,.55,.55],s:-.03},
 point:{i:[.02,.06,.04],m:[1.36,1.62,.92],r:[1.40,1.62,.92],p:[1.40,1.58,.90],t:[.60,.60,.55,.50],s:.00},
 thumb:{i:[1.32,1.62,.95],m:[1.38,1.66,.95],r:[1.40,1.64,.95],p:[1.40,1.60,.92],t:[-.42,-.12,-.06,-.08],s:-.03},
 two:{i:[.00,.05,.04],m:[.00,.05,.04],r:[1.36,1.60,.92],p:[1.38,1.58,.90],t:[.66,.66,.55,.50],s:.24},
 cup:{i:[.55,.62,.34],m:[.58,.66,.36],r:[.62,.70,.38],p:[.66,.72,.40],t:[.25,.30,.25,.25],s:.03},
 arch:{i:[.46,.52,.34],m:[.44,.50,.32],r:[.46,.52,.34],p:[.50,.56,.36],t:[.05,.35,.12,.10],s:.00},
 hold:{i:[.62,.82,.40],m:[.70,.88,.42],r:[.76,.92,.44],p:[.80,.94,.44],t:[.36,.42,.30,.30],s:.00},
});

const MOVED=/^(spine_0[123]|neck_01|Head|clavicle_[lr]|upperarm_[lr]|lowerarm_[lr]|hand_[lr]|(index|middle|ring|pinky|thumb)_0[123]_[lr])$/;
/** dur: seconds; free: a hand for the reins is left, so it may be done while riding on; still: only standing; keys: [part of the time, pose]; live(pose, t, k): what goes on moving while it is held. */
export const GESTURES=Object.freeze({
 wave:{dur:3.0,free:true,keys:[[.20,{r:{at:[.56,.40,.22],to:[.7,-.7,-.2],f:[.10,1,.06],b:[0,.05,-1],hand:'open'},head:[-.04,-.16,.05],back:[0,-.06,-.03]}],[.82]],
  live:(p,t)=>{const s=wave(t,1.75);p.r.at[0]+=s*.10;p.r.f[0]+=s*.55;p.head[2]+=s*.02;}},
 point:{dur:2.4,free:true,keys:[[.22,{r:{at:[.16,.10,.96],to:[.6,-.8,0],f:[.05,.10,1],b:[.35,1,0],hand:'point'},head:[-.03,-.10,0],back:[.06,.10,0]}],[.78]]},
 laugh:{dur:3.0,free:true,keys:[[.16,{r:{from:'head',at:[.03,-.055,.150],to:[.7,-.9,.1],f:[-.72,.60,-.05],b:[.15,.2,1],hand:'soft'},head:[.16,.10,.06],back:[.10,0,0],up:.35}],[.42,{r:{from:'head',at:[.05,-.075,.158],to:[.7,-.9,.1],f:[-.72,.60,-.05],b:[.15,.2,1],hand:'soft'},head:[-.24,.06,-.05],back:[-.12,0,.03],up:.45}],[.84]],
  live:(p,t)=>{const s=Math.max(0,wave(t,4.6));p.back[0]+=s*.045;p.head[0]+=s*.05;p.up=(p.up||0)+s*.3;}},
 cry:{dur:3.4,keys:[[.20,{r:{from:'head',at:[.070,.018,.128],to:[.55,-1,.15],f:[-.42,.86,-.12],b:[.35,.1,1],hand:'fist'},l:{from:'head',at:[.070,.018,.128],to:[.55,-1,.15],f:[-.42,.86,-.12],b:[.35,.1,1],hand:'fist'},head:[.34,0,0],back:[.22,0,0],up:.25}],[.84]],
  live:(p,t)=>{const s=Math.max(0,wave(t,2.3)),m=wave(t,1.3)*.010;p.up=(p.up||0)+s*.5;p.head[0]+=s*.05;p.r.at[1]+=m;p.l.at[1]-=m;}},
 bow:{dur:3.0,keys:[[.36,{r:{from:'body',at:[-.03,-.13,.205],to:[1,-.35,.2],f:[-1,.10,-.02],b:[0,.25,1],hand:'flat'},l:{at:[.34,-.88,-.30],to:[.25,-.3,-1],f:[.30,-.88,-.35],b:[.6,.4,-.5],hand:'soft'},head:[.42,0,0],back:[.72,0,0]}],[.66]]},
 dismiss:{dur:2.2,free:true,keys:[[.20,{r:{at:[-.02,.12,.42],to:[.8,-.7,.1],f:[-.35,.75,.2],b:[.1,.2,1],hand:'soft'},head:[-.10,.42,.06],back:[0,.05,0]}],[.40,{r:{at:[.44,.02,.62],to:[.8,-.7,-.1],f:[.80,.05,.55],b:[.1,1,.1],hand:'open'},head:[-.14,.50,.08],back:[0,.05,0]}],[.72]]},
 what:{dur:2.6,keys:[[.24,{r:{at:[.44,-.20,.40],to:[.35,-1,-.45],f:[.80,.14,.50],b:[.05,-1,.1],hand:'open'},l:{at:[.44,-.20,.40],to:[.35,-1,-.45],f:[.80,.14,.50],b:[.05,-1,.1],hand:'open'},head:[-.02,.10,.20],back:[-.04,0,0],up:1}],[.74]]},
 dance:{dur:5.0,keys:[[.10,{r:{at:[.34,.34,.34],to:[.9,-.6,-.1],f:[-.05,.95,.25],b:[1,0,.1],hand:'fist'},l:{at:[.34,.34,.34],to:[.9,-.6,-.1],f:[-.05,.95,.25],b:[1,0,.1],hand:'fist'},head:[0,0,0],back:[0,0,0],up:.1}],[.92]],
  live:(p,t)=>{const a=wave(t,1.05),b=wave(t,2.1);p.r.at[1]+=a*.24;p.l.at[1]-=a*.24;p.r.at[0]+=b*.05;p.l.at[0]+=b*.05;p.back[2]+=a*.13;p.back[1]+=a*.12;p.head[2]-=a*.12;p.head[0]+=b*.05;}},
 thumbs:{dur:2.4,free:true,keys:[[.24,{r:{at:[.10,-.06,.74],to:[.75,-.8,0],f:[-.42,.02,.90],b:[1,.05,.42],hand:'thumb'},head:[.03,-.10,.08],back:[.03,.04,0]}],[.76]],
  live:(p,t)=>{p.head[0]+=Math.max(0,wave(t,.8))*.05;}},
 cheer:{dur:3.0,keys:[[.16,{r:{at:[.30,.86,.10],to:[.9,.1,.2],f:[-.05,1,.02],b:[1,0,0],hand:'fist'},l:{at:[.30,.86,.10],to:[.9,.1,.2],f:[-.05,1,.02],b:[1,0,0],hand:'fist'},head:[-.24,0,0],back:[-.10,0,0],up:.6}],[.84]],
  live:(p,t)=>{const s=wave(t,1.9);p.r.at[1]+=s*.09;p.l.at[1]+=s*.09;p.back[0]+=s*.02;}},
 selfie:{dur:3.6,prop:'phone',keys:[[.20,{l:{at:[.34,.42,.72],to:[.7,-.8,0],f:[-.30,.92,.10],b:[.12,-.05,1],hand:'hold'},r:{from:'head',at:[.150,-.050,.100],to:[.5,-1,.1],f:[.10,1,.10],b:[.1,.1,-1],hand:'two'},head:[-.10,.30,.14],back:[-.03,.14,.05]}],[.84]]},
 come:{dur:2.8,free:true,keys:[[.18,{r:{at:[.14,-.04,.72],to:[.6,-1,0],f:[0,.12,1],b:[0,-1,.12],hand:'flat'},head:[.05,-.06,.05],back:[.05,.05,0]}],[.84]],
  live:(p,t)=>{const s=.5-.5*Math.cos(t*Math.PI*2*1.35);p.r.bend=s*.95;p.r.f[1]+=s*.55;p.r.at[2]-=s*.07;}},
 airguitar:{dur:4.2,keys:[[.12,{l:{from:'body',at:[.400,.005,.165],to:[.3,-1,.0],f:[-.30,.62,.50],b:[.86,-.10,.30],hand:'cup'},r:{from:'body',at:[.150,-.115,.205],to:[1,.0,-.3],f:[-.86,-.42,.02],b:[.02,.12,1],hand:'soft'},head:[.16,.24,.04],back:[-.10,-.05,-.05]}],[.90]],
  live:(p,t)=>{const s=wave(t,2.8);p.r.at[1]+=s*.055;p.r.f[1]+=s*.4;p.head[0]+=Math.max(0,wave(t,1.4))*.16;p.l.at[0]+=wave(t,.7)*.05;p.l.at[1]+=wave(t,.7)*.02;}},
 guitar:{dur:6.0,still:true,prop:'guitar',keys:[[.10,{l:{from:'body',at:[.400,.005,.165],to:[.3,-1,.0],f:[-.30,.62,.50],b:[.86,-.10,.30],hand:'cup'},r:{from:'body',at:[.150,-.115,.205],to:[1,.0,-.3],f:[-.86,-.42,.02],b:[.02,.12,1],hand:'soft'},head:[.20,.20,.05],back:[0,0,0]}],[.93]],
  live:(p,t)=>{const s=wave(t,1.55);p.r.at[1]+=s*.045;p.r.f[1]+=s*.35;p.head[2]+=wave(t,.39)*.05;p.back[2]+=wave(t,.39)*.03;}},
 brush:{dur:3.2,still:true,keys:[[.16,{r:{at:[.18,-.62,.62],to:[.8,.3,-.3],f:[0,-.45,.85],b:[.35,.85,.3],hand:'cup'},head:[.32,-.14,0],back:[.34,-.10,-.10]}],[.86]],
  live:(p,t)=>{const s=wave(t,1.1);p.r.at[2]+=s*.17;p.r.at[1]-=s*.05;p.back[0]+=s*.04;}},
 backflip:{dur:1.7,ground:true,keys:[[.16,{r:{at:[.18,-.60,-.40],to:[.5,.2,-1],f:[.1,-.9,-.4],b:[.8,.2,-.4],hand:'fist'},l:{at:[.18,-.60,-.40],to:[.5,.2,-1],f:[.1,-.9,-.4],b:[.8,.2,-.4],hand:'fist'},head:[.05,0,0],back:[.35,0,0]}],[.40,{r:{at:[.16,-.40,.62],to:[.9,-.4,0],f:[-.3,-.6,.6],b:[.7,.4,.3],hand:'fist'},l:{at:[.16,-.40,.62],to:[.9,-.4,0],f:[-.3,-.6,.6],b:[.7,.4,.3],hand:'fist'},head:[-.35,0,0],back:[.45,0,0]}],[.66],[.84,{r:{at:[.62,.30,.20],to:[.4,-1,0],f:[.7,.6,.1],b:[0,.5,-.8],hand:'open'},l:{at:[.62,.30,.20],to:[.4,-1,0],f:[.7,.6,.1],b:[0,.5,-.8],hand:'open'},head:[-.10,0,0],back:[.10,0,0]}],[.92]]},
 /* played by the game: an arm goes up when a race is won */
 yes:{dur:2.0,free:true,own:true,keys:[[.22,{r:{at:[.20,.86,.16],to:[.9,-.1,.2],f:[-.05,1,.02],b:[1,0,0],hand:'fist'},head:[-.12,-.05,0],back:[-.06,0,0],up:.3}],[.36,{r:{at:[.26,.50,.30],to:[.9,-.6,.1],f:[-.05,1,.10],b:[1,0,0],hand:'fist'},head:[.02,-.05,0],back:[.02,0,0],up:.1}],[.52,{r:{at:[.20,.90,.14],to:[.9,-.1,.2],f:[-.05,1,.02],b:[1,0,0],hand:'fist'},head:[-.16,-.05,0],back:[-.08,0,0],up:.4}],[.76]]},
 // ---- twelve new ones -----------------------------------------------------------------------------------------------------------
 salute:{dur:3.0,free:true,keys:[[.30,{r:{at:[.13,-.96,-.10],to:[.5,0,-1],f:[.05,-1,-.05],b:[1,.05,-.1],hand:'flat'},head:[.40,0,0],back:[.05,0,0]}],[.64]]},
 hug:{dur:3.8,keys:[[.12,{r:{at:[.74,-.05,.52],to:[.4,-1,-.2],f:[.55,.05,.8],b:[.5,.2,-.6],hand:'soft'},l:{at:[.74,-.05,.52],to:[.4,-1,-.2],f:[.55,.05,.8],b:[.5,.2,-.6],hand:'soft'},head:[-.04,0,0],back:[.10,0,0]}],[.36,{r:{at:[-.20,-.24,.66],to:[1,.05,.2],f:[-.92,-.10,.18],b:[.10,.25,.95],hand:'soft'},l:{at:[-.16,-.12,.66],to:[1,.05,.2],f:[-.92,.02,.18],b:[.10,.25,.95],hand:'soft'},head:[.10,.46,-.16],back:[.16,0,0],up:.3}],[.82]],
  live:(p,t)=>{const s=wave(t,.45);p.back[2]+=s*.05;p.head[2]+=s*.03;}},
 /* from the saddle the arms go round the horse's neck */
 hugseat:{dur:4.4,of:'hug',keys:[[.28,{r:{at:[.13,.96,.56],to:[1,-.15,-.1],f:[-.50,.72,.55],b:[.84,.05,.60],hand:'soft'},l:{at:[.13,.96,.56],to:[1,-.15,-.1],f:[-.50,.72,.55],b:[.84,.05,.60],hand:'soft'},head:[-.50,.62,.25],back:[1.30,0,0],up:.25}],[.74]],
  live:(p,t)=>{const s=wave(t,.5);p.r.at[1]+=s*.03;p.l.at[1]-=s*.03;}},
 kiss:{dur:3.0,free:true,keys:[[.22,{r:{from:'head',at:[.045,-.118,.120],to:[.6,-1,.1],f:[-.34,.94,.06],b:[.25,-.12,1],hand:'flat'},head:[.08,0,.03],back:[0,0,0]}],[.40],[.60,{r:{at:[.12,.02,.80],to:[.5,-1,0],f:[.10,.18,1],b:[0,-1,.18],hand:'flat'},head:[-.10,-.06,-.06],back:[.10,.04,0]}],[.82]]},
 heart:{dur:3.6,keys:[[.24,{r:{from:'head',at:[.112,.352,.020],to:[1,.30,.05],f:[-.86,-.42,.02],b:[-.42,.86,0],hand:'arch'},l:{from:'head',at:[.112,.352,.020],to:[1,.30,.05],f:[-.86,-.42,.02],b:[-.42,.86,0],hand:'arch'},head:[-.05,0,.09],back:[-.03,0,.04],up:.7}],[.82]],
  live:(p,t)=>{const s=wave(t,.55);p.back[2]+=s*.06;p.head[2]+=s*.05;}},
 clap:{dur:3.0,keys:[[.16,{r:{at:[-.20,.02,.66],to:[.8,-.9,0],f:[-.10,.72,.62],b:[1,.05,.1],hand:'flat'},l:{at:[-.20,.02,.66],to:[.8,-.9,0],f:[-.10,.72,.62],b:[1,.05,.1],hand:'flat'},head:[-.03,0,.04],back:[0,0,0]}],[.86]],
  live:(p,t)=>{const s=.5+.5*wave(t,2.9),o=s*.30;p.r.at[0]+=o;p.l.at[0]+=o;p.r.f[0]+=o*.6;p.l.f[0]+=o*.6;}},
 shh:{dur:2.6,free:true,keys:[[.24,{r:{from:'head',at:[.030,-.150,.150],to:[.55,-1,.1],f:[-.16,1,-.06],b:[1,.1,.42],hand:'point'},head:[.05,-.06,.03],back:[.05,0,0]}],[.80]]},
 stretch:{dur:4.2,keys:[[.24,{r:{at:[.34,.88,-.04],to:[.9,.2,-.2],f:[.18,1,-.10],b:[.2,-.1,-1],hand:'fist'},l:{at:[.34,.88,-.04],to:[.9,.2,-.2],f:[.18,1,-.10],b:[.2,-.1,-1],hand:'fist'},head:[-.30,0,0],back:[-.20,0,0],up:.8}],[.52],[.68,{r:{from:'head',at:[.05,-.080,.150],to:[.7,-.9,.1],f:[-.72,.60,-.05],b:[.15,.2,1],hand:'flat'},head:[.06,0,.06],back:[.03,0,0]}],[.86]],
  live:(p,t)=>{const s=wave(t,.6);p.back[2]+=s*.05;}},
 facepalm:{dur:3.0,free:true,keys:[[.22,{r:{from:'head',at:[.075,-.040,.132],to:[.5,-1,.1],f:[-.46,.86,-.02],b:[.30,.05,1],hand:'flat'},head:[.34,-.05,0],back:[.10,0,0]}],[.82]],
  live:(p,t)=>{p.head[1]+=wave(t,.95)*.10;}},
 victory:{dur:2.6,free:true,keys:[[.22,{r:{at:[.36,.36,.42],to:[.7,-.9,0],f:[.10,1,.08],b:[.05,.1,-1],hand:'two'},head:[-.04,-.10,-.10],back:[0,-.04,0]}],[.80]],
  live:(p,t)=>{p.r.at[1]+=wave(t,1.1)*.02;}},
 highfive:{dur:2.2,free:true,keys:[[.26,{r:{at:[.34,.56,.34],to:[.8,-.7,-.1],f:[.05,1,-.10],b:[0,.05,-1],hand:'open'},head:[-.10,-.12,0],back:[-.05,-.12,0]}],[.40],[.50,{r:{at:[.20,.44,.80],to:[.7,-.8,0],f:[0,.92,.36],b:[0,.36,-.92],hand:'open'},head:[-.06,-.06,0],back:[.10,.12,0]}],[.70]]},
 look:{dur:4.0,free:true,keys:[[.20,{r:{from:'head',at:[.122,.128,.092],to:[.9,-.6,.1],f:[-.93,.06,.30],b:[.10,.96,.20],hand:'flat'},head:[.02,.34,0],back:[.06,.10,0]}],[.42,{r:{from:'head',at:[.122,.128,.092],to:[.9,-.6,.1],f:[-.93,.06,.30],b:[.10,.96,.20],hand:'flat'},head:[.02,.34,0],back:[.06,.10,0]}],[.62,{r:{from:'head',at:[.122,.128,.092],to:[.9,-.6,.1],f:[-.93,.06,.30],b:[.10,.96,.20],hand:'flat'},head:[.02,-.40,0],back:[.06,-.12,0]}],[.84]]},
 think:{dur:3.6,free:true,keys:[[.22,{r:{from:'head',at:[.055,-.165,.125],to:[.4,-1,.35],f:[-.32,.90,.10],b:[.55,-.05,.8],hand:'point',bend:0},head:[-.10,.22,.09],back:[0,0,0]}],[.84]],
  live:(p,t)=>{p.head[1]+=wave(t,.28)*.08;}},
});

/* ------------------------------------------------------------------ poses in between ------- */
const V3=()=>[0,0,0],armPose=()=>({w:0,from:'arm',at:V3(),to:V3(),f:V3(),b:V3(),hand:null,hand2:null,mix:0,bend:0,has:false});
const pose=()=>({r:armPose(),l:armPose(),head:V3(),back:V3(),up:0});
const mix3=(o,a,b,k)=>{for(let i=0;i<3;i++)o[i]=a[i]+(b[i]-a[i])*k;};
/** The pose of a gesture at t seconds into its time: into `out`. A key without a pose holds the one before; before the first and after the last the rider's own pose shows. */
export function gesturePose(id,t,out=pose()){
 const g=GESTURES[id];if(!g)return null;const p=clamp(t/g.dur);
 let a=null,b=null,ka=0,kb=1,last=null;
 for(const [at,q] of g.keys){const here=q||last;if(at<=p){a=here;ka=at;}else if(!b){b=here;kb=at;}last=here;}
 const k=smooth(clamp((p-ka)/Math.max(1e-4,kb-ka))),none={head:[0,0,0],back:[0,0,0]},A=a||none,B=b||none;
 mix3(out.head,A.head||none.head,B.head||none.head,k);mix3(out.back,A.back||none.back,B.back||none.back,k);out.up=(A.up||0)+((B.up||0)-(A.up||0))*k;
 for(const s of ['r','l']){
  const o=out[s],x=A[s],y=B[s];o.bend=0;o.has=!!(x||y);if(!o.has){o.w=0;continue;}
  const X=x||y,Y=y||x;o.w=(x?1:0)+((y?1:0)-(x?1:0))*k;o.from=X.from||'arm';o.from2=Y.from||'arm';o.mix=k;
  mix3(o.at,X.at,Y.at,o.from===o.from2?k:0);if(o.from!==o.from2){o.at2=o.at2||V3();mix3(o.at2,Y.at,Y.at,0);}
  mix3(o.to,X.to,Y.to,k);mix3(o.f,X.f,Y.f,k);mix3(o.b,X.b,Y.b,k);o.hand=X.hand;o.hand2=Y.hand;
 }
 if(g.live&&(out.r.has||out.l.has)){for(const s of ['r','l'])if(!out[s].has){out[s].at.fill(0);out[s].f.fill(0);}
  const k=Math.max(out.r.w,out.l.w),h=[...out.head],b=[...out.back],u=out.up;g.live(out,t,k);   // what goes on moving comes and goes with the arms
  mix3(out.head,h,[...out.head],k);mix3(out.back,b,[...out.back],k);out.up=u+(out.up-u)*k;}
 return out;
}

/* ------------------------------------------------------------------ on the bones ------- */
export function createGestures(THREE){
 const v=()=>new THREE.Vector3(),q=()=>new THREE.Quaternion(),rests=new WeakMap(),P=pose();
 const ORDER=['spine_01','spine_02','spine_03','neck_01','Head','clavicle_l','clavicle_r'],FING=['index','middle','ring','pinky'],KEY=['i','m','r','p'];
 const S=v(),H=v(),D=v(),N=v(),E=v(),U=v(),F=v(),T=v(),pa=v(),x=v(),y=v(),z=v(),T2=v(),Qr=q(),body=q(),skull=q(),Qa=q(),Qb=q(),Qc=q(),w=q(),m1=new THREE.Matrix4(),m2=new THREE.Matrix4(),eul=new THREE.Euler(0,0,0,'YXZ');
 /** the name of a bone as this file knows it; `rig.alias` translates the names of another family of bodies */
 const named=(rig,b)=>rig.alias?.[b.name]||b.name;
 /** the bones as the body was made, in its own space: rotation and place of each */
 function restOf(rig){
  let r=rests.get(rig.body);if(r)return r;r={};const sk=rig.body.skeleton,m=new THREE.Matrix4(),s=v();
  sk.bones.forEach((b,i)=>{const o=r[named(rig,b)]={q:q(),p:v()};m.copy(sk.boneInverses[i]).multiply(rig.body.bindMatrix).invert().decompose(o.p,o.q,s);});
  for(const side of ['l','r']){
   const sg=side==='l'?1:-1,at=n=>r[n+'_'+side].p,dir=(a,b)=>at(b).clone().sub(at(a)).normalize(),basis=(along,second)=>{const a=along.clone(),b=second.clone().addScaledVector(a,-second.dot(a)).normalize();return q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(a,b,v().crossVectors(a,b)));};
   // the arms are made stretched out sideways, palms down, or hanging a little: an elbow bends forwards, and the back of the hand looks up and away
   const arm=dir('upperarm','lowerarm'),low=Math.abs(arm.y)>.2,flex=low?v().crossVectors(arm,v().set(0,0,1)):v().set(0,-sg,0),palm=dir('hand','middle_01'),back=low?v().crossVectors(v().set(0,0,1),palm).multiplyScalar(sg).normalize():v().set(0,1,0);
   r['back_'+side]=back;r['out_'+side]=low?palm.clone().setZ(0).normalize():v().set(sg,0,0);r['foreback_'+side]=low?v().crossVectors(v().set(0,0,1),dir('lowerarm','hand')).multiplyScalar(sg).normalize():back;
   r['arm_'+side]={u:basis(dir('upperarm','lowerarm'),flex).invert(),f:basis(dir('lowerarm','hand'),flex).invert(),h:basis(palm,back).invert()};
  }
  rests.set(rig.body,r);return r;
 }
 const setWorld=(b,want,k)=>{b.parent.getWorldQuaternion(w).invert();w.multiply(want);if(k>=1)b.quaternion.copy(w);else b.quaternion.slerp(w,k);b.updateWorldMatrix(false,false);};
 const frame=(Q,along,second)=>{x.copy(along).normalize();y.copy(second).addScaledVector(x,-second.dot(x));if(y.lengthSq()<1e-6)y.set(x.y,-x.x,0);y.normalize();z.crossVectors(x,y);return Q.setFromRotationMatrix(m1.makeBasis(x,y,z));};
 const turn=(b,frameQ,d,l,o)=>{   // down, to the left, over to the left, in the body's own directions
  eul.set(d,l,-o);b.getWorldQuaternion(Qb);Qc.copy(frameQ).multiply(Qa.setFromEuler(eul)).multiply(w.copy(frameQ).invert()).multiply(Qb);b.parent.getWorldQuaternion(w).invert();b.quaternion.copy(w.multiply(Qc));b.updateWorldMatrix(false,false);};
 const bent=(rig,r,name,side,curl,spread,k,axis)=>{const b=rig.bones[name],rest=r[name],up=b&&r[named(rig,b.parent)];if(!rest||!up)return;
  Qa.setFromAxisAngle(axis,curl);if(spread)Qa.premultiply(Qb.setFromAxisAngle(r['back_'+side],spread));w.copy(up.q).invert().multiply(Qa).multiply(rest.q);b.quaternion.slerp(w,k);};
 const fz=v(),fy=v(),row=[0,0,0];
 function hand(rig,r,side,a,k){
  const A=FINGERS[a.hand]||FINGERS.easy,B=FINGERS[a.hand2]||A,sg=side==='l'?1:-1,n=(p,q2)=>p+(q2-p)*a.mix;fz.set(0,0,-sg);
  FING.forEach((f,i)=>{const c=KEY[i];for(let j=0;j<3;j++)row[j]=n(A[c][j],B[c][j])+(a.bend?a.bend*[1.0,1.1,.6][j]:0);
   const sp=n(A.s,B.s)*(1-i*.72)*-sg;   // index forwards, little finger back
   for(let j=0;j<3;j++)bent(rig,r,f+'_0'+(j+1)+'_'+side,side,row[j],j?0:sp,k,fz);});
  const t=[0,1,2,3].map(i=>n(A.t[i],B.t[i]));
  bent(rig,r,'thumb_01_'+side,side,t[0],0,k,fy.copy(r['back_'+side]).multiplyScalar(sg));
  // under the palm: about the line of the hand, then its two joints bend towards the fingers
  {const b=rig.bones['thumb_01_'+side];if(b){Qa.setFromAxisAngle(pa.set(-1,0,0),0);const up=r[named(rig,b.parent)];w.copy(up.q).invert().multiply(Qb.setFromAxisAngle(fy.copy(r['out_'+side]).multiplyScalar(sg),t[1])).multiply(up.q);b.quaternion.premultiply(Qa.identity().slerp(w,k));}}
  bent(rig,r,'thumb_02_'+side,side,t[2],0,k,fy.copy(r['back_'+side]).multiplyScalar(sg));bent(rig,r,'thumb_03_'+side,side,t[3],0,k,fy);
 }
 /** The pose as it was before the gesture: a clip that stands still does not write a bone again, and the turned head would turn on and on. */
 function undo(rig){const l=rig?._gestured;if(!l)return;for(const [b,o] of l)b.quaternion.copy(o);rig._gestured=null;}
 /** Puts gesture `id`, `t` seconds in, over the pose the rider has. `lift`: how much of it (0..1). Gives back how far each hand is away from the reins. */
 function apply(rig,id,t,{lift=1,seat=0}={}){
  if(!rig?.bones?.hand_l||!rig.body?.skeleton||!gesturePose(id,t,P))return null;
  const r=restOf(rig),B=rig.bones,k=lift;rig._gestured=Object.values(B).filter(b=>b?.isBone&&MOVED.test(named(rig,b))).map(b=>[b,b.quaternion.clone()]);rig.ungesture=()=>undo(rig);rig.root.updateWorldMatrix(true,true);rig.root.getWorldQuaternion(Qr);
  const frameOf=(name,Q)=>{B[name].getWorldQuaternion(Q);return Q.multiply(w.copy(r[name].q).invert());};
  for(const n of ['spine_01','spine_02','spine_03'])if(B[n]&&r[n]){frameOf(n,body);turn(B[n],body,P.back[0]*k/3,P.back[1]*k/3,P.back[2]*k/3);}
  frameOf('spine_03',body);
  for(const [n,part] of [['neck_01',.4],['Head',.6]])turn(B[n],body,P.head[0]*k*part,P.head[1]*k*part,P.head[2]*k*part);
  frameOf('Head',skull);
  for(const side of ['r','l']){
   const a=P[side],sg=side==='l'?1:-1,ka=a.w*k,cl=B['clavicle_'+side];
   const lifted=(P.up*.16+(a.has?clamp(a.at[1])*(a.from==='arm'?.26:0)+(a.from==='head'?.05:0):0)*a.w)*k;if(cl&&lifted>.001)turn(cl,body,0,0,-sg*lifted);
   if(!a.has||ka<.002)continue;
   const up=B['upperarm_'+side],lo=B['lowerarm_'+side],ha=B['hand_'+side],base=r['arm_'+side];
   up.getWorldPosition(S);lo.getWorldPosition(E);ha.getWorldPosition(H);const L1=S.distanceTo(E),L2=E.distanceTo(H),reach=L1+L2,scale=reach/(r['upperarm_'+side].p.distanceTo(r['lowerarm_'+side].p)+r['lowerarm_'+side].p.distanceTo(r['hand_'+side].p));
   const place=(from,at,o)=>{o.set(at[0]*sg,at[1],at[2]);if(from==='head'){if(!rig.rain109)o.y+=.036*clamp(at[1]/.12);   // his brow sits higher above the joint of his head
    B.Head.getWorldPosition(T2);return o.multiplyScalar(scale).applyQuaternion(skull).add(T2);}if(from==='body'){B.spine_03.getWorldPosition(T2);return o.multiplyScalar(scale).applyQuaternion(body).add(T2);}return o.multiplyScalar(reach).applyQuaternion(body).add(S);};
   place(a.from,a.at,T);if(a.from==='head')T.addScaledVector(N.set(a.f[0]*sg,a.f[1],a.f[2]).normalize().applyQuaternion(skull),-(r['hand_'+side].p.distanceTo(r['middle_01_'+side].p)-.078)*1.5*scale);if(a.from!==a.from2){place(a.from2,a.at2,N);T.lerp(N,a.mix);}
   D.copy(T).sub(S);let d=D.length();D.divideScalar(d||1);d=clamp(d,Math.abs(L1-L2)+.02,reach*.992);
   N.set(a.to[0]*sg,a.to[1],a.to[2]).applyQuaternion(body);N.addScaledVector(D,-N.dot(D)).normalize();
   const along=(L1*L1-L2*L2+d*d)/(2*d),off=Math.sqrt(Math.max(0,L1*L1-along*along));
   E.copy(S).addScaledVector(D,along).addScaledVector(N,off);H.copy(S).addScaledVector(D,d);U.copy(E).sub(S);F.copy(H).sub(E);
   pa.crossVectors(N,D);const hinge=T2.copy(pa);
   setWorld(up,Qa.copy(frame(Qb,U,hinge)).multiply(base.u).multiply(r['upperarm_'+side].q),ka);
   // the hand first, on paper: how far the forearm has to turn with it
   const fr=a.from==='head'&&a.from2==='head'?skull:body;
   T.set(a.f[0]*sg,a.f[1],a.f[2]).applyQuaternion(fr).normalize();N.set(a.b[0]*sg,a.b[1],a.b[2]).applyQuaternion(fr);
   const wantHand=Qc.copy(frame(Qb,T,N)).multiply(base.h);
   const plain=frame(Qb,F,hinge).multiply(base.f);   // the forearm without a twist of its own
   D.copy(r['foreback_'+side]).applyQuaternion(plain);N.copy(r['back_'+side]).applyQuaternion(wantHand);x.copy(F).normalize();D.addScaledVector(x,-D.dot(x)).normalize();N.addScaledVector(x,-N.dot(x));
   let twist=0;if(N.lengthSq()>.02){N.normalize();twist=Math.atan2(z.crossVectors(D,N).dot(x),D.dot(N));}
   const handQ=Qa.copy(wantHand).multiply(r['hand_'+side].q).clone();
   plain.premultiply(w.setFromAxisAngle(x,twist*.72)).multiply(r['lowerarm_'+side].q);setWorld(lo,Qa.copy(plain),ka);setWorld(ha,handQ,ka);
   hand(rig,r,side,a,ka);
  }
  rig.root.updateMatrixWorld(true);
  return {r:P.r.w*k,l:P.l.w*k};
 }
 return {apply,undo,restOf,pose:P};
}
