/* The movements of the Akhal-Teke body, made by tools/akhal/motion_make.py (models/akhal/ATTRIBUTION.md says what is ours
 * and what was taken from the maker's own clips) and read here from one small file.
 *
 * A movement is stored as turns AWAY FROM the standing horse, so a horse with the same bones who carries himself another
 * way (akhal-proud.js) keeps his own carriage in every gait. The game's gait code gets ordinary clips; what is special is
 * that a clip is looked up here when it is played: each gait is mixed from a slow and a fast stride by the speed he really
 * goes, so that the hooves stand still on the ground; walking and turning on the spot flow into each other; and his eyes
 * blink and his ears play whatever he does. Metres, +Z forward, +Y up, left = +X. */
import {tellTouch} from './hoof-touch.mjs?v=snow-light-1';
export const AKHAL_MOVES='./models/akhal/motion.bin',AKHAL_MOVES_BUILD='4';
let moves=null,coming=null;
export function readAkhalMoves(bytes){
 const n=new DataView(bytes).getUint32(0,true),head=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,4,n))),data=new Int16Array(bytes,4+n),clips={};
 for(const c of head.clips){const wide=c.rot.length*3+c.pos.length*3;clips[c.name]={...c,wide,data:data.subarray(c.at,c.at+wide*c.frames)};}
 return moves={bones:head.bones.map(b=>b.replace(/[.\s]/g,'')),soles:head.soles||[],lids:Object.entries(head.lids||{}).map(([k,v])=>[+k,v]),clips};
}
/** Reads the file once; safe to call again. Until it is there he stands. */
export function loadAkhalMoves(){return coming??=fetch((()=>{const u=new URL(AKHAL_MOVES,import.meta.url);u.searchParams.set('build',AKHAL_MOVES_BUILD);return u.href;})()).then(r=>{if(!r.ok)throw Error('Movements missing: '+r.status);return r.arrayBuffer();}).then(readAkhalMoves).catch(e=>{coming=null;throw e;});}

/** What the gait code asks for. Lengths are those of the faster stride; feet: the part of the stride at which each lands. */
const WALK={HL:0,FL:.25,HR:.5,FR:.75},TROT={FL:0,HR:0,FR:.5,HL:.5},CANTER={HR:0,HL:.2,FR:.225,FL:.42},GALLOP={HR:0,HL:.125,FR:.33,FL:.475},other=d=>({HL:d.HR,HR:d.HL,FL:d.FR,FR:d.FL});
const row=(clip,durationS,nominalSpeedMps,footOffsets)=>Object.freeze({clip,durationS,nominalSpeedMps,footOffsets});
/** Where the next stride begins, for sixteen moments of the old one: found by tools/akhal/motion_over.mjs. */
export const OVER={"walk>trot":[.5,.56,.75,.94,.98,.98,.02,0,.02,.06,.25,.4,.46,.44,.46,.46],"trot>canterLeft":[.52,.54,.56,.54,.54,.6,.63,.65,.67,.71,.71,.73,.42,.46,.46,.4],"trot>canterRight":[.67,.67,.73,.71,.42,.44,.44,.52,.56,.65,.6,.6,.6,.63,.65,.69],"canterLeft>gallopLeft":[.98,.04,.21,.31,.35,.44,.46,.5,.56,.6,.65,.63,.63,.63,.6,.96],"canterRight>gallopRight":[.98,.04,.04,.29,.35,.44,.46,.5,.56,.6,.63,.63,.63,.63,.63,.96],"canterLeft>canterRight":[.67,.52,.56,.56,.56,.52,.52,.56,.56,.58,.56,.65,.77,.77,.73,.77],"canterRight>canterLeft":[.77,.48,.54,.52,.52,.46,.46,.52,.56,.58,.56,.58,.65,.69,.73,.79],"gallopLeft>gallopRight":[.38,.17,.42,.06,.42,.54,.56,.54,.44,.46,.54,.63,.67,.63,.56,.5],"gallopRight>gallopLeft":[.4,.19,.33,.06,.42,.5,.54,.54,.46,.48,.54,.54,.65,.65,.56,.31],"trot>walk":[.27,.27,.23,.56,.63,.71,.75,.75,.81,.79,.73,.33,.13,.21,.25,.25],"canterLeft>trot":[.06,.08,.08,.1,.17,.56,.6,.96,.96,.04,.17,.17,.52,.52,.1,0],"canterRight>trot":[.58,.88,.94,.94,.04,.1,.17,.38,.44,.5,.63,.67,.98,.98,.6,.54],"gallopLeft>canterLeft":[.02,.08,.15,.23,.27,.27,.29,.38,.46,.54,.63,.67,.71,.77,.83,.94],"gallopRight>canterRight":[.04,.08,.17,.56,.27,.29,.29,.4,.46,.54,.63,.67,.71,.77,.85,.96],"canterLeft>walk":[.75,.81,.94,.96,.98,.02,.19,.27,.42,.46,.52,.54,.69,.6,.6,.71],"canterRight>walk":[.25,.33,.4,.44,.48,.52,.69,.77,.9,.94,0,.04,.04,.08,.13,.15],"gallopLeft>trot":[.35,.38,.44,.46,.58,.6,.96,.98,.02,.17,.52,.58,.48,.02,.96,.98],"gallopRight>trot":[.88,.9,.94,.96,.19,.19,.44,.48,.52,.67,.02,.96,.96,.52,.48,.52]};
export const AKHAL_GAITS=Object.freeze({walk:row('Akhal Walk',1.06,1.6,WALK),trot:row('Akhal Trot',.68,4.4,TROT),canterLeft:row('Akhal Canter',.5,7.8,CANTER),canterRight:row('Akhal Canter Right',.5,7.8,other(CANTER)),gallopLeft:row('Akhal Gallop',.43,15,GALLOP),gallopRight:row('Akhal Gallop Right',.43,15,other(GALLOP))});
/** The ground under the faster strides, metres per second: for horses far away, which are moved without `pace`. */
export const AKHAL_STEPS=Object.freeze({walk:1.62,trot:4.4,canterLeft:7.8,canterRight:7.8,gallopLeft:15,gallopRight:15});
export const AKHAL_ACTIONS=Object.freeze({nuzzle:['Nuzzle',3.2,'Nuzzle'],toss:['Toss',2.4,'Head toss'],graze:['Graze',7.2,'Graze'],rear:['Rear',3.8,'Rear'],bow:['Bow',4.4,'Bow'],kick:['Kick',2.9,'Kick'],paw:['Paw',4.6,'Paw ground'],look:['Look',5.4,'Look around']});
const LIPS=['DEF-lip_upperC','DEF-lip_upperL','DEF-lip_upperR'];
const STAND=16,JUMP=1.1,EYE=.006,GRASS=.012,NOSTRILS=[['DEF-nostril_dilatorL',.013,.003,-.005],['DEF-nostril_dilatorR',-.013,.003,-.005],['DEF-nostril_liftL',.005,.008,-.004],['DEF-nostril_liftR',-.005,.008,-.004]];
/** The strides of each gait from slow to fast, and the one on a curve. */
const STRIDES={walk:['Walk small','Walk slow','Walk'],trot:['Trot slow','Trot middle','Trot']},ROUND={walk:'Walk round',trot:'Trot round'};
for(const [side,S]of [['Left','L'],['Right','R']])for(const [k,n]of [['canter','Canter'],['gallop','Gallop']]){STRIDES[k+side]=[`${n} slow ${S}`,`${n} middle ${S}`,`${n} ${S}`];ROUND[k+side]=`${n} round ${S}`;}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),soft=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);};

/** Names of every clip, for the check that a horse has what his table of gaits asks for. */
export function akhalClipNames(){return ['Akhal Stand','Akhal Jump',...Object.values(AKHAL_GAITS).map(g=>g.clip)];}

/** The clips of one horse, reading `inst.bones` as he stands now. `soles`: places round the edge of his own soles, by
 * hoof bone (else those of the file); `lidsMore`: degrees his upper lids stand higher, so that a blink still shuts them. */
export function createAkhalMotion({THREE,bones,root=null,random=Math.random,soles=null,lidsMore=0}){
 const n=Math.max(bones.length,87),rest=new Float32Array(n*7),Q=new Float32Array(n*4),P=new Float32Array(n*3),plain=b=>b.name.replace(/[.\s]/g,'');
 // His standing pose: what every movement starts from.
 const saved=bones.map(b=>[...b.quaternion.toArray(),...b.position.toArray()]),slot=new Int16Array(n).fill(-1),axes={},wings=[],dips=[],nods=[],lips=[],jaws=[];
 let awake=false,version=0,lids=[],balls=[];
 const s={walk:{go:1,x:2,step:0,left:0,right:0,back:0,round:0},trot:{x:2,round:0},canter:{x:2,round:0},gallop:{x:2,round:0},jump:.5,lead:'left',flare:0,breath:0,bend:0,wish:0,yaw:0,heading:null,blink:0,shut:0,next:1.5+2*random(),since:0,ears:[{now:0,to:0,speed:0,wait:1+3*random()},{now:0,to:0,speed:0,wait:2+3*random()}]};
 function wake(){
  if(awake||!moves)return awake;awake=true;const at=new Map(bones.map((b,i)=>[plain(b),i]));
  moves.bones.forEach((name,i)=>{const k=at.get(name);if(k===undefined)return;slot[i]=k;rest.set(saved[k],i*7);});
  // Turns about the upright of the horse, written in the bones' own frames: for ears, and for a neck that looks into the bend.
  const turn=b=>{const own=new THREE.Quaternion().fromArray(saved[bones.indexOf(b)]);return b.parent?.isBone?turn(b.parent).multiply(own):own;};
  for(const [k,share]of [['DEF-neck_01',.22],['DEF-neck_02',.30],['DEF-neck_03',.22],['DEF-neck_04',.12],['DEF-head',.14],['DEF-ear_01L',0],['DEF-ear_01R',0]]){const b=bones[at.get(k)];if(!b)continue;const a=new THREE.Vector3(0,1,0).applyQuaternion(turn(b).invert());axes[k]=[moves.bones.indexOf(k),a.x,a.y,a.z,share];}
  for(const k of ['DEF-neck_01','DEF-neck_02']){const b=bones[at.get(k)];if(!b)continue;const a=new THREE.Vector3(1,0,0).applyQuaternion(turn(b).invert());dips.push([moves.bones.indexOf(k),a.x,a.y,a.z]);}
  // For a hand that touches him: neck and head down or up (x), tipped to one side (z), and the upper lip he stretches out.
  for(const [k,share]of [['DEF-neck_01',.34],['DEF-neck_02',.28],['DEF-neck_03',.20],['DEF-neck_04',.18],['DEF-head',0]]){const b=bones[at.get(k)];if(!b)continue;const own=turn(b).invert(),j=moves.bones.indexOf(k),x=new THREE.Vector3(1,0,0).applyQuaternion(own),z=new THREE.Vector3(0,0,1).applyQuaternion(own);nods.push({share,x:[j,x.x,x.y,x.z],z:[j,z.x,z.y,z.z]});}
  for(const k of LIPS){const b=bones[at.get(k)];if(!b)continue;const a=new THREE.Vector3(0,.35,1).normalize();if(b.parent?.isBone)a.applyQuaternion(turn(b.parent).invert());lips.push([moves.bones.indexOf(k),a.x,a.y,a.z]);}
  {const b=bones[at.get('DEF-jaw')];if(b){const own=turn(b).invert(),j=moves.bones.indexOf('DEF-jaw'),x=new THREE.Vector3(1,0,0).applyQuaternion(own),z=new THREE.Vector3(0,.5,.87).applyQuaternion(own);jaws.push([j,x.x,x.y,x.z],[j,z.x,z.y,z.z]);}}   // his jaw: open, and to the side as he grinds
  // Nostrils: which way the wings go, metres, when they are wide open.
  // the big eyes of a foal go a little back when the lids shut over them, or they would come through
  const eye=['DEF-eyeL','DEF-eyeR'].map(k=>at.get(k));if(lidsMore&&eye.every(k=>k>=0)){const a=new THREE.Vector3().fromArray(saved[eye[0]],4),b=new THREE.Vector3().fromArray(saved[eye[1]],4),d=b.sub(a).normalize();balls=[[eye[0],1],[eye[1],-1]].map(([k,s])=>[moves.bones.indexOf(plain(bones[k])),d.x*EYE*s,d.y*EYE*s,d.z*EYE*s]).filter(e=>e[0]>=0);}
  for(const [k,x,y,z]of NOSTRILS){const b=bones[at.get(k)];if(!b)continue;const a=new THREE.Vector3(x,y,z);if(b.parent?.isBone)a.applyQuaternion(turn(b.parent).invert());wings.push([moves.bones.indexOf(k),a.x,a.y,a.z]);}
  lids=moves.lids.map(([bone,v])=>{const l=Math.hypot(...v);if(!lidsMore||!l||!moves.bones[bone].includes('upper'))return [bone,v];const more=Math.sin(Math.asin(Math.min(1,l))+lidsMore*Math.PI/360)/l;return [bone,v.map(x=>x*more)];});
  return true;}

 /** adds a stored movement at the part `u` of its length to the sum, `w` strong */
 function add(name,u,w){
  const c=moves.clips[name];if(!c||Math.abs(w)<=1e-4)return;const F=c.frames,x=(c.loop?((u%1)+1)%1*F:clamp(u,0,1)*(F-1)),i=Math.min(Math.floor(x),F-1),f=x-i,at=k=>(c.loop?((k%F)+F)%F:clamp(k,0,F-1))*c.wide,a=at(i-1),b=at(i),d=at(i+1),e=at(i+2),D=c.data;
  // A smooth line through four stored moments.
  const f2=f*f,f3=f2*f,ca=-.5*f3+f2-.5*f,cb=1.5*f3-2.5*f2+1,cd=-1.5*f3+2*f2+.5*f,ce=.5*f3-.5*f2,Z=1/32767;let k=0;
  const up=o=>{const x=D[o+k]*Z,y=D[o+k+1]*Z,z=D[o+k+2]*Z;return Math.sqrt(Math.max(0,1-x*x-y*y-z*z));};
  for(const bone of c.rot){const j=bone*4;for(let m=0;m<3;m++)Q[j+m]+=w*Z*(ca*D[a+k+m]+cb*D[b+k+m]+cd*D[d+k+m]+ce*D[e+k+m]);Q[j+3]+=w*(ca*up(a)+cb*up(b)+cd*up(d)+ce*up(e)-1);k+=3;}
  for(const bone of c.pos){const j=bone*3;for(let m=0;m<3;m++)P[j+m]+=w*1e-4*(ca*D[a+k+m]+cb*D[b+k+m]+cd*D[d+k+m]+ce*D[e+k+m]);k+=3;}
 }
 /** a further turn, degrees about one of `axes` */
 function twist(k,degrees){twine(axes[k],degrees);}
 function twine(a,degrees){if(!a||Math.abs(degrees)<.01)return;const h=degrees*Math.PI/360,t=Math.sin(h),j=a[0]*4,x=a[1]*t,y=a[2]*t,z=a[3]*t,w=Math.cos(h),X=Q[j],Y=Q[j+1],Z=Q[j+2],W=Q[j+3];Q[j]=W*x+X*w+Y*z-Z*y;Q[j+1]=W*y-X*z+Y*w+Z*x;Q[j+2]=W*z+X*y-Y*x+Z*w;Q[j+3]=W*w-X*x-Y*y-Z*z;}
 /** He grazes with his lips in the grass, however long his legs and his neck are: the neck goes less far down for a pony,
  * further for a tall one. `reach`: degrees more at the lowest moment, found once from his own bones. */
 let reach=null,low=null,dish=1,dishTo=1;const depth=()=>{const j=dips[0][0]*4;return 2*Math.asin(Math.min(1,Math.hypot(Q[j],Q[j+1],Q[j+2])));};
 function graze(u){
  add('Act graze',u,dish);if(!awake||!dips.length||!moves.clips['Act graze'])return;
  if(reach===null){measure();Q.fill(0);P.fill(0);for(let i=0;i<n;i++)Q[i*4+3]=1;add('Act graze',u,dish);}
  if(Math.abs(reach.by)>.2){const by=reach.by*Math.min(1.1,depth()/reach.deep);for(const a of dips)twine(a,by/dips.length);}}
 function measure(){
  const lips=bones.filter(b=>/lip/i.test(b.name)),chain=[];for(let b=lips[0];b?.isBone;b=b.parent)chain.push([b,moves.bones.indexOf(plain(b))]);reach={by:0,deep:1};if(!lips.length)return;
  const M=new THREE.Matrix4(),L=new THREE.Matrix4(),q=new THREE.Quaternion(),d=new THREE.Quaternion(),p=new THREE.Vector3(),one=new THREE.Vector3(1,1,1),frame=new THREE.Matrix4(),top=chain.at(-1)[0].parent;
  for(let o=top;o&&o!==root;o=o.parent){o.updateMatrix();frame.premultiply(o.matrix);}
  low=(t,by,much=1)=>{Q.fill(0);P.fill(0);for(let i=0;i<n;i++)Q[i*4+3]=1;add('Act graze',t,much);const deep=depth();for(const a of dips)twine(a,by*(much===1?1:deep/reach.deep)/dips.length);M.identity();
   for(const [b,i]of chain){const v=saved[bones.indexOf(b)];q.fromArray(v);p.fromArray(v,4);if(i>=0){d.set(Q[i*4],Q[i*4+1],Q[i*4+2],Q[i*4+3]).normalize();q.multiply(d);p.x+=P[i*3];p.y+=P[i*3+1];p.z+=P[i*3+2];}M.premultiply(L.compose(p,q,one));}
   const at=new THREE.Vector3().setFromMatrixPosition(M).applyMatrix4(frame);return [at.y,deep,at.z];};
  let t=.5,y=Infinity;for(let k=0;k<=24;k++){const l=low(k/24,0);if(l[0]<y)[y,t]=[l[0],k/24];}
  let a=0,b=4,ya=y,yb=low(t,b)[0];for(let k=0;k<5&&Math.abs(yb-GRASS)>.001&&Math.abs(yb-ya)>1e-6;k++){const c=clamp(b+(GRASS-yb)*(b-a)/(yb-ya),-30,30);a=b;ya=yb;b=c;yb=low(t,b)[0];}
  reach={by:b,deep:low(t,0)[1],from:y,to:yb,at:t};
 }
 /** What he eats next does not lie on the ground: his lips come down to `h` metres above his feet (water in a trough, hay
  * in a rack) and no further. → how far before the middle of his body they are then, in metres. null: grass again. */
 function dine(h){
  if(h==null){dishTo=1;return null;}if(!wake()||!dips.length||!moves.clips['Act graze'])return null;if(reach===null)measure();if(!low)return null;
  const size=root.getWorldScale(new THREE.Vector3()).y||1,y=h/size;let a=0,b=1;if(low(reach.at,reach.by)[0]<y)for(let k=0;k<12;k++){const m=(a+b)/2;if(low(reach.at,reach.by,m)[0]>y)a=m;else b=m;}
  dish=dishTo=b;return low(reach.at,reach.by,b)[2]*size;
 }
 const drowsy=u=>.30*soft(.42,.50,u)*(1-soft(.70,.76,u));
 const recipes={
  'Akhal Stand':[STAND,u=>add('Stand',u,1),drowsy],
  'Akhal Jump':[JUMP,u=>{const S=s.lead==='right'?'R':'L';add('Jump slow '+S,u,1-s.jump);add('Jump '+S,u,s.jump);}],
  'Akhal Walk':[AKHAL_GAITS.walk.durationS,u=>{const w=s.walk;stride('walk',u,w,w.go);add('Step',u,w.step);add('Turn left',u,w.left);add('Turn right',u,w.right);add('Back',u,w.back);},null,1]};
 /** the stride for his speed: between two that are stored, and as much of the curve as he goes */
 function stride(key,u,w,much=1){const S=STRIDES[key],i=Math.min(S.length-2,Math.floor(w.x)),f=w.x-i,last=S.at(-1);add(S[i],u,much*(1-f));add(S[i+1],u,much*f);if(Math.abs(w.round)>.01){add(ROUND[key],u,much*w.round);add(last,u,-much*w.round);}}
 for(const g of ['trot','canterLeft','canterRight','gallopLeft','gallopRight']){const family=g.replace(/Left|Right/,'');recipes[AKHAL_GAITS[g].clip]=[AKHAL_GAITS[g].durationS,u=>stride(g,u,s[family]),null,family==='gallop'?.35:family==='canter'?.7:1];}
 for(const [clip,seconds]of Object.values(AKHAL_ACTIONS))recipes['Akhal '+clip]=[seconds,u=>add('Act '+clip.toLowerCase(),u,1)];
 recipes['Akhal Graze'][1]=graze;

 /** What a hand on his coat does to him (hand-touch.mjs): degrees of neck `down`, head `nod` (face more upright or flatter), both
  * to his left (`yaw`) and tipped (`tip`), ears out to the sides, lids 0..1, the upper lip out in metres. On top of whatever he does. */
 const felt={on:false,down:0,nod:0,yaw:0,tip:0,ears:0,lids:0,lip:0,jaw:0,grind:0};
 function feel(){for(const a of nods){if(a.share){twine(a.x,felt.down*a.share);twine(a.z,felt.tip*a.share*.4);}else{twine(a.x,felt.nod);twine(a.z,felt.tip*.6);}}for(const k in axes)if(axes[k][4])twist(k,felt.yaw*axes[k][4]);
  if(axes['DEF-ear_01L'])twist('DEF-ear_01L',felt.ears);if(axes['DEF-ear_01R'])twist('DEF-ear_01R',-felt.ears);if(felt.lip)for(const [j,x,y,z]of lips){P[j*3]+=x*felt.lip;P[j*3+1]+=y*felt.lip;P[j*3+2]+=z*felt.lip;}if(jaws.length&&(felt.jaw||felt.grind)){twine(jaws[0],felt.jaw);twine(jaws[1],felt.grind);}}

 // Bones that never move need no line in the clips. If the file is not there yet, all of them get one.
 const used=(()=>{if(!moves)return null;const turn=new Set(moves.lids.map(l=>l[0])),go=new Set();for(const c of Object.values(moves.clips)){for(const b of c.rot)turn.add(b);for(const b of c.pos)go.add(b);}NOSTRILS.forEach(q=>go.add(moves.bones.indexOf(q[0])));LIPS.forEach(q=>go.add(moves.bones.indexOf(q)));if(lidsMore)for(const k of ['DEF-eyeL','DEF-eyeR'])go.add(moves.bones.indexOf(k));const own=v=>new Set([...v].map(i=>moves.bones[i]));return {quaternion:own(turn),position:own(go)};})();
 function clip(name,[seconds,mix,sleepy,bend=0]){
  let last=-1,seen=-1;const q=new Float32Array(n*4),p=new Float32Array(n*3);
  function sample(t){
   if(t===last&&seen===version)return;last=t;seen=version;
   if(!wake()){saved.forEach((v,i)=>{q.set(v.slice(0,4),i*4);p.set(v.slice(4),i*3);});return;}
   Q.fill(0);P.fill(0);for(let i=0;i<n;i++)Q[i*4+3]=1;const u=t/seconds;mix(u);
   if(bend&&s.bend)for(const k in axes)if(axes[k][4])twist(k,s.bend*bend*axes[k][4]);
   if(bend)for(const [i,k]of [[0,'DEF-ear_01L'],[1,'DEF-ear_01R']])twist(k,s.ears[i].now*(i?-1:1));
   if(s.flare>.01){const open=s.flare*(bend&&bend<1?.8+.2*Math.cos(u*Math.PI*2):1);for(const [bone,x,y,z]of wings){const j=bone*3;P[j]+=x*open;P[j+1]+=y*open;P[j+2]+=z*open;}}
   if(felt.on)feel();const shut=Math.max(s.blink,sleepy?sleepy(u):0,felt.on?felt.lids:0);if(shut>.002)for(const [bone,x,y,z]of balls){P[bone*3]+=x*shut;P[bone*3+1]+=y*shut;P[bone*3+2]+=z*shut;}
   if(shut>.002)for(const [bone,v]of lids){const j=bone*4;for(let m=0;m<3;m++)Q[j+m]+=(v[m]-Q[j+m])*shut;Q[j+3]+=(Math.sqrt(Math.max(0,1-v[0]*v[0]-v[1]*v[1]-v[2]*v[2]))-Q[j+3])*shut;}
   for(let i=0;i<n;i++){const j=i*4,o=slot[i];if(o<0)continue;let x=Q[j],y=Q[j+1],z=Q[j+2],w=Q[j+3];const l=1/Math.sqrt(x*x+y*y+z*z+w*w);x*=l;y*=l;z*=l;w*=l;const r=i*7,a=rest[r],b=rest[r+1],c=rest[r+2],d=rest[r+3],e=o*4;
    q[e]=d*x+a*w+b*z-c*y;q[e+1]=d*y-a*z+b*w+c*x;q[e+2]=d*z+a*y-b*x+c*w;q[e+3]=d*w-a*x-b*y-c*z;for(let m=0;m<3;m++)p[o*3+m]=rest[r+4+m]+P[i*3+m];}
  }
  const tracks=[];
  for(const [kind,size,from,off,Track]of [['quaternion',4,q,0,THREE.QuaternionKeyframeTrack],['position',3,p,4,THREE.VectorKeyframeTrack]])bones.forEach((b,i)=>{
   if(used&&!used[kind].has(plain(b)))return;const v=saved[i].slice(off,off+size),t=new Track(b.name+'.'+kind,[0,seconds],[...v,...v]);
   t.createInterpolant=result=>({settings:null,resultBuffer:result||new Float32Array(size),evaluate(time){sample(time);for(let m=0;m<size;m++)this.resultBuffer[m]=from[i*size+m];return this.resultBuffer;}});tracks.push(t);});
  return new THREE.AnimationClip(name,seconds,tracks);
 }
 const clips=Object.entries(recipes).map(([name,recipe])=>clip(name,recipe));

 /** his own clock: blinking, ears, the neck into the bend. Once per picture, before the clips are played. */
 function step(dt){
  version++;dt=Math.min(dt,.1);if(dish!==dishTo)dish=Math.abs(dishTo-dish)<.004?dishTo:dish+(dishTo-dish)*(1-Math.exp(-3*dt));
  s.since+=dt;if(s.since>s.next){s.since=0;s.shut=.001;s.next=random()<.18?.32:2+4.5*random();}
  if(s.shut>0){s.shut+=dt;const t=s.shut/.26;s.blink=t>=1?0:t<.36?soft(0,.36,t):1-soft(.44,1,t);if(t>=1)s.shut=0;}
  for(const e of s.ears){e.wait-=dt;if(e.wait<0){e.to=random()<.45?0:-10+42*random();e.wait=(e.to?.35:1)+2.6*random();}e.speed+=dt*(260*(e.to-e.now)-26*e.speed);e.now+=dt*e.speed;}
  s.bend+=(s.wish-s.bend)*(1-Math.exp(-dt/.30));s.flare+=(s.breath-s.flare)*(1-Math.exp(-dt/(s.breath>s.flare?.9:3)));
 }
 const L=c=>Math.abs(c.speed)*c.seconds;
 /** place of a speed between the stored strides (0 = the slowest), and the length of the stride there */
 function between(key,v){const c=STRIDES[key].map(n=>moves.clips[n]);let i=0;while(i<c.length-2&&v>c[i+1].speed)i++;const a=c[i],b=c[i+1];return i+clamp((v*a.seconds-L(a))/((L(b)-L(a))-v*(b.seconds-a.seconds)),0,1);}
 function long(key,x){const c=STRIDES[key].map(n=>moves.clips[n]),i=Math.min(c.length-2,Math.floor(x));return L(c[i])+(L(c[i+1])-L(c[i]))*(x-i);}
 /** how fast the clip of a gait must run for the speed he has, and which strides are mixed. speed: metres per second at his own size */
 function pace({gait,lead,speed,turn=0,inPlace=false,reversing=false,dt=0,frame=null,lengthS}){
  if(!wake())return 1;s.gait=gait;s.v=Math.max(0,speed);s.stood=gait==='stand'?(s.stood||0)+dt:0;const v=Math.max(0,speed),k=dt>0?1-Math.exp(-dt/.2):1;
  // How fast he turns, seen from his own place in the world.
  if(frame){const m=frame.matrixWorld.elements,h=Math.atan2(m[8],m[10]);if(s.heading!==null&&dt>1e-4){let d=h-s.heading;d-=Math.PI*2*Math.round(d/(Math.PI*2));const now=d/dt;if(Math.abs(now)<4)s.yaw+=(now-s.yaw)*(1-Math.exp(-dt/.1));}s.heading=h;}
  s.lead=lead==='right'?'right':'left';s.jump=clamp((v-4.5)/4.5,0,1);const C=moves.clips;
  // He breathes harder the faster he goes; only the gallop opens his nostrils wide.
  s.breath=gait==='gallop'?.6+.4*soft(9,14,v):gait==='canter'?.3:gait==='trot'?.1:0;
  if(gait==='stand'){s.wish=0;return 1;}
  if(gait==='walk'){
   const w=s.walk,spin=C['Turn left'].spin*C['Turn left'].seconds,to={go:0,step:0,left:0,right:0,back:0,round:0,x:w.x};let turns;
   if(reversing){to.back=1;turns=v/L(C.Back);s.wish=0;}
   else{
    to.x=between('walk',v);const l=long('walk',w.x),yaw=Math.abs(s.yaw)>.02?s.yaw:inPlace?turn*.35:0,near=1-soft(.35,.95,v);
    // Slow or turning on the spot: small steps, not a slow picture of long ones.
    turns=Math.max(v/l,near*Math.max(.62,Math.min(1.1,Math.abs(yaw)/spin)));to.go=Math.min(1,v/(l*turns));const left=1-to.go,d=clamp(yaw/(spin*turns),-left,left),R=C['Walk round'];
    to.left=Math.max(0,d);to.right=Math.max(0,-d);to.step=left-Math.abs(d);if(to.go>.05)to.round=clamp((yaw/turns-d*spin)/(R.spin*R.seconds*to.go),-1.7,1.7);s.wish=clamp(yaw*9,-11,11)*to.go;}
   for(const n in to)w[n]+=(to[n]-w[n])*k;return Math.min(2.6,turns)*lengthS;
  }
  const key=gait==='trot'?'trot':gait+(s.lead==='right'?'Right':'Left'),w=s[gait],R=C[ROUND[key]];
  w.x+=(between(key,v)-w.x)*k;const turns=clamp(v/long(key,w.x),.2,3.8);w.round+=(clamp(s.yaw/(turns*R.spin*R.seconds),-1.5,1.5)-w.round)*k;s.wish=clamp(s.yaw*9,-11,11);
  return turns*lengthS;
 }
 /** where the next gait begins, so that the hooves on the ground stay on the ground */
 function align(from,to,phase){const list=OVER[from+'>'+to];if(!list)return null;const p=((phase||0)%1+1)%1*16,i=Math.round(p)%16;return ((list[i]+(p-Math.round(p))/16)%1+1)%1;}
 // Between two gaits a hoof can come to lie under the ground. That leg then bends a little more; only the last centimetre
 // is left to the whole horse, so he does not hop.
 const hips=bones.find(b=>/pelvis$/.test(b.name)),named=Object.fromEntries(bones.map(b=>[b.name,b])),point=new THREE.Vector3(),frame=new THREE.Matrix4(),was=[NaN,NaN,NaN],base=new THREE.Vector3();let raise=0,rising=0;
 const LEGS=moves=>moves.soles.map(([bone,stored])=>{const n=moves.bones[bone],list=soles?.[n]||stored,e=n.slice(-1),fore=n.includes('fore'),chain=(fore?['radius','metacarpus','fore_pastern']:['tibia','metatarsus','hind_pastern']).map(b=>named['DEF-'+b+e]);return {hoof:bones[slot[bone]],list,ahead:fore?1:-1,chain,y:0,clear:0,soles:list.map(()=>new THREE.Vector4()),off:new THREE.Vector3(),stepping:0,from:new THREE.Vector3(),kept:chain.map(b=>b&&{bone:b,own:new THREE.Quaternion(),set:null})};});
 let legs=null;const A=new THREE.Vector3(),B=new THREE.Vector3(),C=new THREE.Vector3(),to=new THREE.Vector3(),mid=new THREE.Vector3(),u=new THREE.Vector3(),w=new THREE.Vector3(),turnQ=new THREE.Quaternion(),worldQ=new THREE.Quaternion(),hoofQ=new THREE.Quaternion(),rootQ=new THREE.Quaternion(),place=(o,b)=>o.setFromMatrixPosition(b.matrixWorld).applyMatrix4(frame);
 /** turns a bone so that what lay in direction u lies in direction w (both in the horse's frame) */
 function swing(b,from,dest){turnQ.setFromUnitVectors(u.copy(from).normalize(),w.copy(dest).normalize());b.getWorldQuaternion(worldQ).premultiply(hoofQ.copy(rootQ).invert()).premultiply(turnQ).premultiply(rootQ);b.parent.getWorldQuaternion(turnQ);b.quaternion.copy(turnQ.invert().multiply(worldQ));b.updateMatrixWorld(true);}
 function bend(leg,up,x=0,z=0){
  const [a,b,c]=leg.chain;if(!a||!b||!c)return;for(const k of leg.kept)k.own.copy(k.bone.quaternion);const keep=c.getWorldQuaternion(new THREE.Quaternion());
  place(A,a);place(B,b);place(C,c);const l=A.distanceTo(B),m=B.distanceTo(C);to.copy(C);to.y+=up;to.x+=x;to.z+=z;u.subVectors(to,A);let r=u.length();const most=(l+m)*.9995;if(r>most){to.copy(A).addScaledVector(u,most/r);r=most;}
  u.normalize();const along=(r*r+l*l-m*m)/(2*r),out=Math.sqrt(Math.max(0,l*l-along*along));
  // The knee goes ahead, the hock back.
  mid.subVectors(B,A);mid.addScaledVector(u,-mid.dot(u));mid.z+=leg.ahead*.02;mid.addScaledVector(u,-mid.dot(u)).normalize();if(mid.z*leg.ahead<0)mid.negate();mid.multiplyScalar(out).addScaledVector(u,along).add(A);
  const first=B.clone().sub(A);swing(a,first,mid.clone().sub(A));place(B,b);place(C,c);swing(b,C.clone().sub(B),to.clone().sub(B));
  c.parent.getWorldQuaternion(turnQ);c.quaternion.copy(turnQ.invert().multiply(keep));c.updateMatrixWorld(true);for(const k of leg.kept)k.set=k.bone.quaternion.clone();
 }
 /** air: how much he is up in the air, 0 to 1: nothing is stood on there. */
 function settle(root,dt,liftM=0,free=false,air=0){
  if(!awake||!hips)return;legs??=LEGS(moves);if(air>.35){liftM+=2;free=true;}if(hips.position.x===was[0]&&hips.position.y===was[1]&&hips.position.z===was[2]){hips.position.copy(base);hips.updateMatrixWorld(true);}was[0]=NaN;
  // A bone the mixer has not written again still holds our bend.
  for(const leg of legs)for(const k of leg.kept)if(k?.set){if(k.bone.quaternion.equals(k.set)){k.bone.quaternion.copy(k.own);k.bone.updateMatrixWorld(true);}k.set=null;}
  frame.copy(root.matrixWorld).invert();root.getWorldQuaternion(rootQ);let low=Infinity;for(const leg of legs){leg.y=Infinity;if(leg.hoof)for(const p of leg.list)leg.y=Math.min(leg.y,point.fromArray(p).applyMatrix4(leg.hoof.matrixWorld).applyMatrix4(frame).y);leg.y+=liftM+.008;low=Math.min(low,leg.y);}
  const need=low<0&&low>-.25?-low:0,whole=Math.min(need,.01);for(let left=Math.min(dt,.1);left>1e-6;left-=.004){const h=Math.min(left,.004);rising+=h*(3025*(whole-raise)-110*rising);raise+=h*rising;}
  if(raise>=5e-4){base.copy(hips.position);point.setFromMatrixPosition(hips.matrixWorld).applyMatrix4(frame);point.y+=raise;point.applyMatrix4(root.matrixWorld);point.applyMatrix4(new THREE.Matrix4().copy(hips.parent.matrixWorld).invert());hips.position.copy(point);was[0]=point.x;was[1]=point.y;was[2]=point.z;hips.updateMatrixWorld(true);}
  plant(root,dt,free,liftM);
 }
 /** A hoof on the ground stays where it stands until it lifts, whatever is mixed or turned above it; in the air it comes
  * back to its own path. A hoof that already swings but still touches is picked up. Standing still, a hoof that stands
  * wrong takes one small step. */
 const here=new THREE.Matrix4(),back=new THREE.Matrix4(),goes=new THREE.Vector3(),slip=new THREE.Vector3(),REACH=.2,TOUCH=.01;
 function plant(root,dt,free,liftM){
  root.updateMatrix();here.copy(root.matrix);for(let o=root.parent;o;o=o.parent){if(o.matrixAutoUpdate)o.updateMatrix();here.premultiply(o.matrix);}back.copy(here).invert();
  const e=here.elements,size=Math.hypot(e[0],e[1],e[2]),still=s.gait==='stand',busy=still&&legs.some(l=>l.stepping>0),calm=Math.exp(-dt/.09);let worst=null;
  for(const leg of legs){
   let up=Math.max(0,-leg.y-Math.max(0,raise)),touching=0;slip.set(0,0,0);
   leg.list.forEach((p,i)=>{const o=leg.soles[i];point.fromArray(p).applyMatrix4(leg.hoof.matrixWorld).applyMatrix4(frame);const y=point.y+liftM+up;point.applyMatrix4(here);const on=y<TOUCH;if(on&&o.w>0){slip.x+=point.x-o.x;slip.z+=point.z-o.z;touching++;}o.set(point.x,y,point.z,on?1:0);});
   if(touching)slip.multiplyScalar(1/touching);const speed=dt>0?slip.length()/dt:0,swings=!free&&touching>0&&speed>Math.max(.5,s.v*.3);
   tellTouch(leg,here,root,s.v,free,swings);
   if(free||speed>40){leg.stepping=0;leg.off.multiplyScalar(calm);}
   else if(leg.stepping>0){leg.stepping=Math.min(1,leg.stepping+dt/.42);const t=leg.stepping;leg.off.copy(leg.from).multiplyScalar(1-soft(.1,.9,t));up+=Math.sin(Math.PI*t)*Math.min(.05,leg.from.length()*.45);if(t>=1||!still)leg.stepping=0;}
   else if(touching&&!swings){leg.off.sub(slip);const l=leg.off.length();if(l>REACH)leg.off.multiplyScalar(REACH/l);if(still&&!busy&&l>.012&&(!worst||l>worst.off.length()))worst=leg;}
   else if(!touching)leg.off.multiplyScalar(calm);
   // Picked up a finger's breadth, softly, while it swings.
   leg.clear+=((swings||(leg.clear>.004&&leg.soles.some(o=>o.w>0)&&!still&&!touching)?.02:0)-leg.clear)*(1-Math.exp(-dt/(swings?.025:.07)));up+=leg.clear;
   if(up<.001&&leg.off.lengthSq()<1e-6)continue;
   goes.copy(leg.off).transformDirection(back).multiplyScalar(leg.off.length()/size);bend(leg,up,goes.x,goes.z);
  }
  if(worst&&s.stood>.25){worst.stepping=1e-4;worst.from.copy(worst.off);}
 }
 /** Turned out in the pasture (`ent.rest` = seconds he still stands there) he grazes, and walks on when his head is up. */
 let meal=1+3*random();
 function pasture(ent,motion,dt){
  if(!(ent.rest>0))return;if(motion.action){if(motion.action.type==='graze')ent.rest=Math.max(ent.rest,.4);meal=1.5+5*random();return;}
  if(motion.mode==='stand'&&!motion.transitioning&&(meal-=dt)<0)motion.startAction('graze');
 }
 /** How the lids lie when they are shut: [{bone,quaternion}], for a foal that sleeps (tale-foal-rig.mjs). */
 function closed(){if(!wake())return [];const q=new THREE.Quaternion(),d=new THREE.Quaternion();return lids.map(([bone,v])=>{const i=slot[bone];d.set(...v,Math.sqrt(Math.max(0,1-v[0]*v[0]-v[1]*v[1]-v[2]*v[2])));return {bone:bones[i],quaternion:q.fromArray(saved[i]).multiply(d).toArray()};}).concat(balls.map(([b,x,y,z])=>({bone:bones[slot[b]],back:[x,y,z]})));}
 clips.own=Object.freeze({felt,get reach(){return reach;},closed,step,pace,align,settle,pasture,dine,state:s,actions:Object.freeze(Object.fromEntries(Object.entries(AKHAL_ACTIONS).map(([k,[clip,durationS,label]])=>[k,Object.freeze({clip:'Akhal '+clip,durationS,label})])))});
 return clips;
}
