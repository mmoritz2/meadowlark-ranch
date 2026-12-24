/* The legs of a horse in the air. There is no ground up there to walk on, so they do what a horse's legs do whenever
 * nothing carries him: in a jump, swimming, held up in a sling, stretched out at the gallop.
 *
 * He gathers himself as he leaves the ground. Climbing is work: at every beat of the wings the hind legs push from hip
 * and stifle, and the forelegs come up folded at the knee, one leg after the other as at a slow canter. On the level the
 * legs go loosely, each in a rhythm of its own, and now and then one stretches or is drawn up. Gliding they come to
 * rest, forelegs softly folded, hind legs trailing, and swing a little with the body. In a turn the inner foreleg folds
 * and the outer one reaches. In a dive and in a trick all four are drawn in. He comes down with bent forelegs reaching
 * ahead and his hocks under him, which open as the ground comes near; take-off and landing are poses from his own jump.
 *
 * In between, every bone of a leg is given an angle: degrees forward of how it hangs when he stands, as seen from his
 * side. The upper bones go where they are told. Cannon, pastern and hoof hang on them like on a chain and follow late.
 * The little joints under his skin that keep elbow, knee and hock in shape follow as they do in his own clips. */
const D=Math.PI/180,TAU=Math.PI*2,clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,smooth=x=>{x=clamp(x);return x*x*(3-2*x);},wrap=x=>x-Math.round(x);
export const FLIGHT_LEGS=Object.freeze({
 // Seconds into the jump: both pairs drawn up at the take-off.
 tuck:[.72,.68],
 // Landing, front and hind, left and right: first drawn under him and reaching, then opened to take the ground.
 reach:[[.965,.915],[.935,.90]],stand:[[1.10,1.07],[1.07,1.04]],standM:[.85,.06],
 // Degrees on top while he reaches: the foreleg swings ahead, the hind leg comes under the belly.
 ahead:{upperarm:-17,lowerarm:-5,upperleg:-13,lowerleg:4},
 riseS:.42,fallS:.30,gatherS:[.24,.42,1.15],landM:3.2,
 // Radians, minus is nose up: on the way down, and the flare over the last metres, level again as he touches.
 pitch:{climb:-.20,dive:.13,flare:-.16,flareM:[3.4,1.3],levelM:[.45,.03]},
 // How each bone hangs in a standing horse, degrees forward of straight down. Front: shoulder blade, upper arm, forearm,
 // cannon, pastern, hoof. Hind: thigh, gaskin, cannon, pastern, hoof.
 plumb:[[31,-30,0,-9,32,53],[13,-30,5,25,45]],
 // What a joint can do, each against the bone above it.
 limits:[[[-12,28],[-40,32],[-5,62],[-108,4],[-84,16],[-14,6]],[[-30,42],[-50,14],[-12,62],[-88,12],[-12,6]]],
 // Poses in those degrees, added to the standing leg. rest: left and right are never the same.
 rest:[[[9,-6,52,-50,-106,-115],[3,1,17,-32,-66,-75]],[[-21,-47,-36,-68,-76],[-3,-35,-5,-48,-56]]],
 tight:[[[12,-6,56,-44,-118,-128],[1,-19,38,-62,-128,-138]],[[41,1,62,-20,-26],[31,-9,52,-36,-42]]],
 // Falling, the forelegs stay folded and the hind legs stream out behind, not side by side; the wind plays with them.
 dive:[[[11,-9,52,-42,-108,-118],[1,-20,30,-60,-118,-128]],[[-10,-42,-22,-52,-60],[-24,-54,-46,-76,-84]]],
 // Degrees the neck reaches ahead and down in a dive, and how the joints share it: the head gives a part back.
 neck:{dive:24,share:[['neck_01',.46],['neck_02',.36],['neck_03',.10],['head',-1.65]]},
 stretch:[[14,14,42,28,-4,-10],[-25,-41,-44,-58,-66]],
 draw:[[8,-9,50,-46,-108,-117],[20,-14,34,-36,-42]],
 inner:[[8,-10,48,-50,-112,-121],[4,-28,10,-46,-53]],outer:[[13,9,33,2,-38,-46],[-24,-48,-42,-68,-76]],
 hover:[[4,0,17,-32,-72,-81],[2,-23,2,-38,-45]],
 // One stroke, beginning with the wings at the top: when, and the pose there.
 stroke:[[[0,[12,10,42,6,-30,-38]],[.22,[2,1,13,-20,-62,-71]],[.46,[-4,-8,4,-50,-104,-113]],[.70,[8,-6,46,-52,-118,-128]],[.88,[13,6,52,-18,-78,-87]]],
  [[0,[30,8,40,-8,-15]],[.20,[10,-8,16,-10,-16]],[.44,[-21,-34,-30,-42,-49]],[.60,[-14,-46,-16,-76,-83]],[.80,[18,-30,32,-54,-61]]]],
 // left fore, right fore, left hind, right hind: how much later than the beat each one goes, and its own pace on the level.
 late:[.07,-.15,0,.13],paceHz:[.37,.31,.34,.29],
 // How far the right leg of a pair goes behind the left one on the level: never in step, never quite the same.
 apart:[.40,.46],
 // How quickly each bone follows (radians a second) and how much it swings on (1 not at all).
 follow:[[14,1],[14,1],[14,.95],[11,.62],[8.5,.42],[11,.5]],
});
/* The same for the newer body (akhal-motion.js), which has other joints and a jump of its own: front and hind legs are
 * drawn up one after the other there, and he comes down into his own way of standing. */
export const AKHAL_FLIGHT=Object.freeze({...FLIGHT_LEGS,
 joints:Object.freeze({clavicle:'scapula',upperarm:'humerus',lowerarm:'radius',hand:'metacarpus',fingers_01:'fore_pastern',fingers_02:'fore_hoof',upperleg:'femur',lowerleg:'tibia',foot:'metatarsus',toes_01:'hind_pastern',toes_02:'hind_hoof'}),
 helpers:Object.freeze({'DEF-shoulder_helper':1,'DEF-elbow_helper':2}),
 tucks:[[.39,.37],[.58,.55]],reach:[[.665,.635],[.86,.83]],stand:null,ahead:{upperarm:-5,upperleg:-6},
});
const FORE=['clavicle','upperarm','lowerarm','hand','fingers_01','fingers_02'],HIND=['upperleg','lowerleg','foot','toes_01','toes_02'];
const OWNER=[[[/^upperarm/,1],[/^(elbow|lowerarm)/,2],[/^(wrist|hand)/,3],[/^fingers_01/,4],[/^fingers_/,5],[/./,0]],[[/^(knee|lowerleg)/,1],[/^(ankle|foot)/,2],[/^toes_01/,3],[/^toes_/,4],[/./,0]]];
const LEGS=[['l',0],['r',0],['l',1],['r',1]],STEPS=48,NODES=9;
/* The stroke as a closed smooth curve, laid out once. */
const CYCLE=FLIGHT_LEGS.stroke.map(keys=>{const n=keys.length,m=keys[0][1].length,out=new Float32Array(STEPS*m),at=i=>keys[(i%n+n)%n][0]+Math.floor(i/n),v=(i,j)=>keys[(i%n+n)%n][1][j];
 for(let s=0;s<STEPS;s++){const t=s/STEPS;let i=n-1;while(i>0&&keys[i][0]>t)i--;const a=at(i),b=at(i+1),h=b-a,u=(t-a)/h;
  for(let j=0;j<m;j++){const p=v(i,j),q=v(i+1,j),P=(q-v(i-1,j))/(b-at(i-1))*h,Q=(v(i+2,j)-p)/(at(i+2)-a)*h,u2=u*u,u3=u2*u;out[s*m+j]=(2*u3-3*u2+1)*p+(u3-2*u2+u)*P+(-2*u3+3*u2)*q+(u3-u2)*Q;}}
 return out;});
/** beforePose goes ahead of the mixer and afterPose after it, like every other layer on the horse's own clips.
 * rest: [bone, position, quaternion, scale] of the standing horse, for one who is already moving. */
export function createNativeHorseFlight({THREE,root,clips,rest=null,look=FLIGHT_LEGS}={}){
 if(!THREE||!root||!clips?.jump||!clips.gallopLeft||!clips.gallopRight)return null;
 const bones=new Map(),still=new Map((rest||[]).map(r=>[r[0],r]));root.traverse(o=>{if(o.isBone)bones.set(o.name,o);});
 const named=(stem,side)=>{if(look.joints)return bones.get('DEF-'+look.joints[stem]+side.toUpperCase())||null;for(const [name,bone]of bones)if(new RegExp('^'+stem+'_'+side+'_\\d+$').test(name))return bone;return null;};
 // The standing horse in his own frame: x to his left, y up, z ahead.
 const frames=new Map(),frame=o=>{if(o===root)return new THREE.Matrix4();let m=frames.get(o);if(!m){const s=still.get(o);m=frame(o.parent).clone().multiply(s?new THREE.Matrix4().compose(s[1],s[2],s[3]):new THREE.Matrix4().compose(o.position,o.quaternion,o.scale));frames.set(o,m);}return m;};
 const turned=o=>new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().extractRotation(frame(o))),place=o=>new THREE.Vector3().setFromMatrixPosition(frame(o)),standing=o=>still.get(o)?.[2]||o.quaternion,seen=(o,x,y,z)=>new THREE.Vector3(x,y,z).applyQuaternion(turned(o).invert()).normalize();
 const sampler=(clip,inside)=>{const out=new Map();for(const track of clip.tracks){const dot=track.name.lastIndexOf('.'),name=track.name.slice(0,dot),kind=track.name.slice(dot+1),bone=bones.get(name);if(!bone||!inside.has(bone)||kind==='scale')continue;if(!out.has(bone))out.set(bone,{});out.get(bone)[kind]=track.createInterpolant();}return out;};
 const legs=[],q0=new THREE.Quaternion();
 for(const [index,[side,hind]]of LEGS.entries()){
  const chain=(hind?HIND:FORE).map(s=>named(s,side)),end=look.joints?null:named(hind?'toes_end':'fingers_end',side);if(chain.some(b=>!b)||!end&&!look.joints)return null;
  const inside=new Set();chain[0].traverse(o=>{if(o.isBone)inside.add(o);});
  const jump=sampler(clips.jump,inside),gallop=sampler(clips[side==='l'?'gallopLeft':'gallopRight'],inside),ahead=new Map();
  for(const [stem,degrees]of Object.entries(look.ahead)){if(/leg$/.test(stem)!==!!hind)continue;const bone=named(stem,side);if(!bone)return null;ahead.set(bone,new THREE.Quaternion().setFromAxisAngle(seen(bone,1,0,0),degrees*D));}
  // How the standing leg hangs, against the plumb line the poses are written for.
  const points=[...chain,end].map(b=>b&&place(b)),hang=chain.map((b,i)=>{if(!points[i+1])return look.plumb[hind][i];const d=points[i+1].clone().sub(points[i]);return Math.atan2(d.z,-d.y)/D;}),off=hang.map((v,i)=>{const d=look.plumb[hind][i]-v;return clamp(d,-14,14);});
  const joints=chain.map(b=>({axis:seen(b,1,0,0),stand:standing(b).clone(),back:standing(b).clone().invert()}));
  // How far each joint is bent at one moment of a clip, measured about the axis across the horse.
  const bend=(tracks,t)=>chain.map((b,i)=>{const f=tracks.get(b)?.quaternion;if(!f)return 0;q0.fromArray(f.evaluate(t)).premultiply(joints[i].back);const {axis}=joints[i];return -2*Math.atan2(q0.x*axis.x+q0.y*axis.y+q0.z*axis.z,q0.w)/D;}).map(v=>v>180?v-360:v<-180?v+360:v);
  const moments=[];for(const [tracks,length]of [[jump,1.3],[gallop,clips.gallopLeft.duration]])for(let i=0;i<20;i++){const t=length*i/20;moments.push([tracks,t,bend(tracks,t)]);}
  const rows=[];
  for(const [bone,track]of jump){if(!track.quaternion&&!track.position)continue;
   const main=chain.indexOf(bone),joint=main>=0?main:look.helpers?look.helpers[bone.name.slice(0,-1)]||0:OWNER[hind].find(([re])=>re.test(bone.name))[1],row={bone,jump:track,main,joint,ahead:ahead.get(bone)||null,q:new THREE.Quaternion(),p:new THREE.Vector3(),low:0,step:1,Q:null,P:null};
   // What the small joints do at each bend of the big one they belong to: nine places, from the horse's own clips.
   const list=moments.map(([tracks,t,b])=>[b[joint],tracks.get(bone),t]).filter(m=>m[1]),low=Math.min(...list.map(m=>m[0])),high=Math.max(...list.map(m=>m[0])),step=Math.max(1,(high-low)/(NODES-1));row.low=low;row.step=step;
   for(const [kind,size]of [['quaternion',4],['position',3]]){if(main>=0&&kind==='quaternion'||!track[kind])continue;const got=list.filter(m=>m[1][kind]).map(m=>[m[0],Float64Array.from(m[1][kind].evaluate(m[2]))]),out=new Float32Array(NODES*size),first=got[0][1];let moves=0;
    for(let n=0;n<NODES;n++){const x=low+n*step;let sum=0;for(const [b,v]of got){const w=Math.exp(-(((b-x)/(step*.8))**2))+1e-9,sign=size===4&&v[0]*first[0]+v[1]*first[1]+v[2]*first[2]+v[3]*first[3]<0?-1:1;sum+=w;for(let k=0;k<size;k++)out[n*size+k]+=w*sign*v[k];}
     let l=sum;if(size===4)l=Math.hypot(...out.subarray(n*4,n*4+4));for(let k=0;k<size;k++){out[n*size+k]/=l;moves=Math.max(moves,Math.abs(out[n*size+k]-out[k]));}}
    if(size===4)row.Q=out;else row.P=out;row.moves=moves;}
   rows.push(row);}
  if(rows.length<chain.length)return null;const n=chain.length;
  legs.push({hind,index:side==='l'?0:1,side:side==='l'?1:-1,rows,joints,off,out:new THREE.Vector3(0,0,1).applyQuaternion(turned(chain[0].parent).invert()).normalize(),n,
   goal:new Float64Array(n),at:new Float64Array(n),speed:new Float64Array(n),bent:new Float64Array(n),wide:0,phase:(index*.31+.1)%1,size:0,act:0,actT:0,actL:1,next:1.5+index*1.3,seed:index*2.399+1});
 }
 // Loin and croup give a little: they round when he gathers and follow the stroke of the wings.
 const loin=look.joints?bones.get('DEF-pelvis')||null:[...bones.values()].find(b=>/^hips_\d+$/.test(b.name))||null,back=look.joints?bones.get('DEF-spine_01')||null:null,backWas=new THREE.Quaternion(),loinAxis=loin?seen(loin,1,0,0):null,loinWas=new THREE.Quaternion();
 const crest=look.neck.share.map(([stem,k])=>{for(const [name,bone]of bones)if(look.joints?name==='DEF-'+stem:new RegExp('^'+stem+'_0*\\d+$').test(name))return {bone,k,axis:seen(bone,1,0,0),was:new THREE.Quaternion()};return null;}).filter(Boolean);
 const a=new THREE.Quaternion(),b=new THREE.Quaternion(),p=new THREE.Vector3(),q=new THREE.Vector3(),none=new THREE.Quaternion(),q4=new THREE.Quaternion();
 let applied=false,necked=false,weight=0,aloft=0,wanted=false,reach=0,open=0,hurry=0,time=0,high=null,rise=0,work=0,calm=0,bank=0,hover=0,tight=0,falls=0,fresh=true,round=0,luck=1234567;
 const rnd=()=>{luck=luck*48271%2147483647;return luck/2147483647;};
 function beforePose(){if(!applied)return;for(const leg of legs)for(const r of leg.rows){r.bone.quaternion.copy(r.q);r.bone.position.copy(r.p);}if(loin)loin.quaternion.copy(loinWas);if(back)back.quaternion.copy(backWas);if(necked)for(const c of crest)c.bone.quaternion.copy(c.was);applied=necked=false;}
 const toward=(goal,pose,w)=>{for(let i=0;i<goal.length;i++)goal[i]+=(pose[i]-goal[i])*w;};
 /** flying: he is off the ground; altitudeM: how high; landing: he is on his way down; speedMps over the land;
  * turn: 1 to his left, -1 to his right; wing: what his wings do (wing-motion.mjs); air: trick and dive (air-tricks.mjs). */
 function fly({flying=false,altitudeM=0,landing=false,speedMps=0,turn=0,wing=null,air=null}={},dt=0){
  dt=clamp(dt,0,.25);if(flying&&!wanted&&weight<.02){aloft=0;fresh=true;}wanted=!!flying;aloft+=dt;time+=dt;
  weight=wanted?Math.min(1,weight+dt/look.riseS):Math.max(0,weight-dt/look.fallS);if(weight<=0){high=null;rise=0;}
  const near=!wanted||landing?1-smooth(altitudeM/look.landM):0;reach+=(near-reach)*Math.min(1,dt*7);if(!wanted&&weight<=0)reach=0;
  const [from,to]=look.standM,firm=!wanted||landing?1-smooth((altitudeM-to)/(from-to)):0;open+=(firm-open)*Math.min(1,dt*9);if(!wanted&&weight<=0)open=0;
  if(weight<=0&&!wanted)return;
  // What he is doing: climbing, going along, gliding, turning, standing in the air.
  const soon=r=>1-Math.exp(-dt*r);if(high!==null&&dt>0)rise+=(clamp((altitudeM-high)/dt,-12,12)-rise)*soon(5);high=altitudeM;
  hurry+=(clamp(speedMps/9)-hurry)*soon(2);hover+=((1-clamp(speedMps/2.5))-hover)*soon(1.6);bank+=(clamp(turn,-1,1)-bank)*soon(3.2);
  const up=clamp((rise-.35)/2.2);work+=(up-work)*soon(up>work?3:1.7);
  const rests=clamp((wing?wing.glide:.35)+clamp(-rise/3)*.6)*(1-work);calm+=(rests-calm)*soon(rests>calm?.75:1.8);   // they swing out slowly when the wings stop

  tight+=((air?.active?air.legs:0)-tight)*soon(26);falls+=((air?.active&&!air.type?air.dive:0)-falls)*soon(air?.type?14:7);
  const beat=wing?.beat,push=wing?clamp(wing.amp*1.1):.7,beatHz=.6+.3*work;
  for(const [k,leg]of legs.entries()){
   // Climbing, every leg goes with the wings, one after the other. On the level each keeps its own time.
   const slow=Math.sin(time*.23+leg.seed*3.1),slower=Math.sin(time*.107+leg.seed*5.7),own=look.paceHz[k]*(1+.16*slow)*(1+.35*hover),pace=leg.index?own+clamp(wrap(legs[k-1].phase-look.apart[leg.hind]+.09*slow-leg.phase)*.7,-.17,.17):own;
   if(beat===undefined)leg.phase+=dt*(pace+(beatHz-pace)*work);
   else{const late=look.late[k]+.035*slower;leg.phase+=dt*(pace*(1-work)+work*(beatHz+clamp(wrap(beat-late-leg.phase)*3.2,-.5,.6)));}
   leg.phase-=Math.floor(leg.phase);
   const size=(.86+.14*slow)*push*work+(1-work)*((.52+.14*slow+.08*slower)*(1-calm)+(.15+.05*slow)*calm+.12*hover)*(1-.5*Math.abs(bank));leg.size+=(size-leg.size)*soon(2.6);
   // Now and then a leg stretches, or is drawn up.
   leg.next-=dt;if(leg.next<0&&!leg.act&&!landing&&work<.4&&tight<.05){leg.act=rnd()<.6?1:-1;leg.actT=0;leg.actL=1.5+1.3*rnd();leg.next=3.2+5.5*rnd();}
   let act=0;if(leg.act){leg.actT+=dt;const u=leg.actT/leg.actL;act=u>=1?0:smooth(u/.42)*(1-smooth((u-.55)/.45))*(1-work)*(1-tight)*.8;if(u>=1)leg.act=0;}
   const g=leg.goal,n=leg.n,h=leg.hind,f=leg.phase*STEPS,i=Math.floor(f)%STEPS,j=(i+1)%STEPS,u=f-Math.floor(f),C=CYCLE[h],still=look.rest[h][leg.index],other=look.rest[h][1-leg.index],swap=.5+.5*Math.sin(time*.19+h*2+.6),sway=Math.sin(time*TAU*.21+leg.seed)*2.4+Math.sin(time*TAU*.13+leg.seed*2)*1.6;
   // Turning, the inner legs fold and the outer ones reach, and go on moving there.
   const side=bank*leg.side,lean=Math.abs(bank)*(1-.45*work)*(h?.6:.9),bend=(side>0?look.inner:look.outer)[h];
   for(let m=0;m<n;m++){let hang=still[m]+(other[m]-still[m])*swap*.22;hang+=(bend[m]-hang)*lean;const go=C[i*n+m]*(1-u)+C[j*n+m]*u;g[m]=hang+(go-hang)*leg.size+sway*(.4+.6*m/n);}
   if(hover>.01)toward(g,look.hover[h],hover*.55*(1-work));
   if(leg.act&&act>0)toward(g,(leg.act>0?look.stretch:look.draw)[h],act);
   // Forelegs and hind legs are not drawn in at one stroke, nor left and right.
   const t=clamp(tight*1.12-(h?.07:0)-(leg.index?.05:0));if(t>0)toward(g,look.tight[h][leg.index],smooth(t));
   if(falls>.004){toward(g,look.dive[h][leg.index],falls*.92);const wind=falls*(6*Math.sin(time*2.1+leg.seed)+6.5*Math.sin(time*.93+leg.seed*2.3));for(let m=0;m<n;m++)g[m]+=wind*(.35+.65*m/n);}
   const wide=(side<0?2.5:-1)*Math.abs(bank)+1.2*slower*(1-tight)-1.5*tight;leg.wide+=(wide-leg.wide)*soon(4);
   // The chain: each bone is drawn to its place, the lower ones hang on the one above.
   if(fresh||dt>=.2){for(let m=0;m<n;m++){leg.at[m]=g[m];leg.speed[m]=0;}}
   else for(let parts=Math.max(1,Math.ceil(dt/.017)),s=0;s<parts;s++){const d=dt/parts;for(let m=0;m<n;m++){const [w0,z]=look.follow[h&&m>=2?m+1:m],w=w0*(1+.9*tight),goal=m>=(h?3:4)?leg.at[m-1]+g[m]-g[m-1]:g[m];leg.speed[m]+=(w*w*(goal-leg.at[m])-2*z*w*leg.speed[m])*d;leg.at[m]+=leg.speed[m]*d;}}
   let above=0;for(let m=0;m<n;m++){const [lo,hi]=look.limits[h][m],own=clamp(leg.at[m]-above,lo,hi);above+=own;const most=clamp(own+leg.off[m]-(m?leg.off[m-1]:0),lo-6,hi+6);leg.bent[m]=most;
    if(leg.at[m]>above+2||leg.at[m]<above-2){leg.at[m]=above;leg.speed[m]*=.5;}}
  }
  round+=((6.5*tight+(beat===undefined?0:(1.2+1.6*work)*push*Math.cos((beat-.18)*TAU))+1.5*work)-round)*soon(9);fresh=false;
 }
 function afterPose(){
  beforePose();const w=smooth(weight);if(w<1e-4)return;const [up,hold,over]=look.gatherS,gather=smooth(aloft/up)*(1-smooth((aloft-hold)/(over-hold)))*(1-tight),stretch=smooth(reach)*(1-tight),firm=smooth(open);
  if(loin){loinWas.copy(loin.quaternion);loin.quaternion.multiply(b.setFromAxisAngle(loinAxis,-round*D*w*(1-stretch)));if(back){backWas.copy(back.quaternion);back.quaternion.premultiply(b.invert());}}   // there the whole horse hangs on that bone: only his croup shall give
  if(falls>.004){necked=true;const down=look.neck.dive*falls*w*(1-stretch)*(1+.07*Math.sin(time*.93)+.04*Math.sin(time*2.1));for(const c of crest){c.was.copy(c.bone.quaternion);c.bone.quaternion.multiply(b.setFromAxisAngle(c.axis,down*c.k*D));}}
  for(const leg of legs){const h=leg.hind,tuck=look.tucks?look.tucks[h][leg.index]:look.tuck[h?1-leg.index:leg.index],from=look.reach[h][leg.index],down=look.stand?from+(look.stand[h][leg.index]-from)*firm:from,much=look.stand?w:w*(1-stretch*firm),swim=Math.max(gather,stretch)<.999;
   for(const r of leg.rows){const o=r.bone,t=r.jump;r.q.copy(o.quaternion);r.p.copy(o.position);
    let i=0,u=0;if(swim){const f=clamp((leg.bent[r.joint]-r.low)/r.step,0,NODES-1.001);i=f|0;u=f-i;}
    if(t.quaternion){
     if(!swim)a.identity();
     else if(r.main>=0){const j=leg.joints[r.main];a.copy(j.stand).multiply(b.setFromAxisAngle(j.axis,-leg.bent[r.main]*D));if(!r.main)a.premultiply(b.setFromAxisAngle(leg.out,leg.wide*leg.side*D));}
     else{const Q=r.Q,k=i*4,x=Q[k]+(Q[k+4]-Q[k])*u,y=Q[k+1]+(Q[k+5]-Q[k+1])*u,z=Q[k+2]+(Q[k+6]-Q[k+2])*u,c=Q[k+3]+(Q[k+7]-Q[k+3])*u,l=1/Math.sqrt(x*x+y*y+z*z+c*c);a.set(x*l,y*l,z*l,c*l);}
     if(gather>0)a.slerp(b.fromArray(t.quaternion.evaluate(tuck)),gather);
     if(stretch>0){b.fromArray(t.quaternion.evaluate(down));if(r.ahead&&firm<1)b.multiply(q4.copy(none).slerp(r.ahead,1-firm));a.slerp(b,stretch);}
     o.quaternion.slerp(a,much);}
    if(t.position){const P=r.P,k=i*3;if(swim)p.set(P[k]+(P[k+3]-P[k])*u,P[k+1]+(P[k+4]-P[k+1])*u,P[k+2]+(P[k+5]-P[k+2])*u);
     if(gather>0){q.fromArray(t.position.evaluate(tuck));if(swim)p.lerp(q,gather);else p.copy(q);}if(stretch>0)p.lerp(q.fromArray(t.position.evaluate(down)),stretch);o.position.lerp(p,much);}
   }
  }
  applied=true;
 }
 /** How far his body tips in the air. climb: 1 up, -1 down, 0 level. */
 function pitch(climb=0,altitudeM=0,landing=false){const p=look.pitch,on=landing?1-smooth((altitudeM-p.flareM[1])/(p.flareM[0]-p.flareM[1])):0,level=smooth((altitudeM-p.levelM[1])/(p.levelM[0]-p.levelM[1])),free=climb>0?p.climb*climb:-p.dive*climb;return (free+(p.flare-free)*on)*(landing?level:1);}
 return {beforePose,afterPose,fly,pitch,reset(){beforePose();weight=aloft=reach=open=falls=0;wanted=false;fresh=true;high=null;},get weight(){return weight;},get landing(){return smooth(weight)*smooth(reach);},
  get state(){return {weight,aloftS:aloft,reach,work,calm,tight,bank,legs:legs.map(l=>({phase:l.phase,size:l.size,bent:[...l.bent],act:l.act}))};}};
}
