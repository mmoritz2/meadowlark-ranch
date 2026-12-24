/* The movements of the Akhal-Teke body: all our own, made by tools/akhal/motion_make.py (models/akhal/ATTRIBUTION.md says
 * where each one comes from) and read here from one small file.
 *
 * A movement is stored as turns AWAY FROM the standing horse, so a horse with the same bones who carries himself another
 * way (akhal-proud.js) keeps his own carriage in every gait. The game's gait code gets ordinary clips; what is special is
 * that a clip is looked up here when it is played: each gait is mixed from a slow and a fast stride by the speed he really
 * goes, so that the hooves stand still on the ground; walking and turning on the spot flow into each other; and his eyes
 * blink and his ears play whatever he does. Metres, +Z forward, +Y up, left = +X. */
export const AKHAL_MOVES='./models/akhal/motion.bin',AKHAL_MOVES_BUILD='1';
let moves=null,coming=null;
export function readAkhalMoves(bytes){
 const n=new DataView(bytes).getUint32(0,true),head=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,4,n))),data=new Int16Array(bytes,4+n),clips={};
 for(const c of head.clips){const wide=c.rot.length*3+c.pos.length*3;clips[c.name]={...c,wide,data:data.subarray(c.at,c.at+wide*c.frames)};}
 return moves={bones:head.bones.map(b=>b.replace(/[.\s]/g,'')),lids:Object.entries(head.lids||{}).map(([k,v])=>[+k,v]),clips};
}
/** Reads the file once; safe to call again. Until it is there he stands. */
export function loadAkhalMoves(){return coming??=fetch((()=>{const u=new URL(AKHAL_MOVES,import.meta.url);u.searchParams.set('build',AKHAL_MOVES_BUILD);return u.href;})()).then(r=>{if(!r.ok)throw Error('Movements missing: '+r.status);return r.arrayBuffer();}).then(readAkhalMoves).catch(e=>{coming=null;throw e;});}

/** What the gait code asks for. Lengths are those of the faster stride; feet: the part of the stride at which each lands. */
const WALK={HL:0,FL:.25,HR:.5,FR:.75},TROT={FL:0,HR:0,FR:.5,HL:.5},CANTER={HR:0,HL:.2,FR:.225,FL:.42},GALLOP={HR:0,HL:.125,FR:.33,FL:.475},other=d=>({HL:d.HR,HR:d.HL,FL:d.FR,FR:d.FL});
const row=(clip,durationS,nominalSpeedMps,footOffsets)=>Object.freeze({clip,durationS,nominalSpeedMps,footOffsets});
export const AKHAL_GAITS=Object.freeze({walk:row('Akhal Walk',1.06,1.6,WALK),trot:row('Akhal Trot',.68,4.4,TROT),canterLeft:row('Akhal Canter',.5,7.8,CANTER),canterRight:row('Akhal Canter Right',.5,7.8,other(CANTER)),gallopLeft:row('Akhal Gallop',.43,15,GALLOP),gallopRight:row('Akhal Gallop Right',.43,15,other(GALLOP))});
export const AKHAL_ACTIONS=Object.freeze({nuzzle:['Nuzzle',3.2,'Nuzzle'],toss:['Toss',2.4,'Toss mane'],graze:['Graze',7.2,'Graze'],rear:['Rear',3.8,'Rear'],paw:['Paw',4.6,'Paw ground'],look:['Look',5.4,'Look around']});
const STAND=16,JUMP=1.1;
const PAIR={walk:['Walk slow','Walk'],trot:['Trot slow','Trot'],canterLeft:['Canter slow L','Canter L'],canterRight:['Canter slow R','Canter R'],gallopLeft:['Gallop slow L','Gallop L'],gallopRight:['Gallop slow R','Gallop R']};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),soft=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);};

/** Names of every clip, for the check that a horse has what his table of gaits asks for. */
export function akhalClipNames(){return ['Akhal Stand','Akhal Jump',...Object.values(AKHAL_GAITS).map(g=>g.clip)];}

/** The clips of one horse, reading `inst.bones` as he stands now. */
export function createAkhalMotion({THREE,bones,random=Math.random}){
 const n=Math.max(bones.length,87),rest=new Float32Array(n*7),Q=new Float32Array(n*4),P=new Float32Array(n*3),plain=b=>b.name.replace(/[.\s]/g,'');
 // His standing pose: what every movement starts from.
 const saved=bones.map(b=>[...b.quaternion.toArray(),...b.position.toArray()]),slot=new Int16Array(n).fill(-1),axes={};
 let awake=false,version=0;
 const s={walk:{slow:.5,fast:.5,left:0,right:0,back:0},trot:0,canter:0,gallop:0,lead:'left',bend:0,wish:0,yaw:0,heading:null,blink:0,shut:0,next:1.5+2*random(),since:0,ears:[{now:0,to:0,speed:0,wait:1+3*random()},{now:0,to:0,speed:0,wait:2+3*random()}]};
 function wake(){
  if(awake||!moves)return awake;awake=true;const at=new Map(bones.map((b,i)=>[plain(b),i]));
  moves.bones.forEach((name,i)=>{const k=at.get(name);if(k===undefined)return;slot[i]=k;rest.set(saved[k],i*7);});
  // Turns about the upright of the horse, written in the bones' own frames: for ears, and for a neck that looks into the bend.
  const turn=b=>{const own=new THREE.Quaternion().fromArray(saved[bones.indexOf(b)]);return b.parent?.isBone?turn(b.parent).multiply(own):own;};
  for(const [k,share]of [['DEF-neck_01',.22],['DEF-neck_02',.30],['DEF-neck_03',.22],['DEF-neck_04',.12],['DEF-head',.14],['DEF-ear_01L',0],['DEF-ear_01R',0]]){const b=bones[at.get(k)];if(!b)continue;const a=new THREE.Vector3(0,1,0).applyQuaternion(turn(b).invert());axes[k]=[moves.bones.indexOf(k),a.x,a.y,a.z,share];}
  return true;}

 /** adds a stored movement at the part `u` of its length to the sum, `w` strong */
 function add(name,u,w){
  const c=moves.clips[name];if(!c||w<=1e-4)return;const F=c.frames,x=(c.loop?((u%1)+1)%1*F:clamp(u,0,1)*(F-1)),i=Math.min(Math.floor(x),F-1),f=x-i,at=k=>(c.loop?((k%F)+F)%F:clamp(k,0,F-1))*c.wide,a=at(i-1),b=at(i),d=at(i+1),e=at(i+2),D=c.data;
  // A smooth line through four stored moments.
  const f2=f*f,f3=f2*f,ca=-.5*f3+f2-.5*f,cb=1.5*f3-2.5*f2+1,cd=-1.5*f3+2*f2+.5*f,ce=.5*f3-.5*f2,Z=1/32767;let k=0;
  const up=o=>{const x=D[o+k]*Z,y=D[o+k+1]*Z,z=D[o+k+2]*Z;return Math.sqrt(Math.max(0,1-x*x-y*y-z*z));};
  for(const bone of c.rot){const j=bone*4;for(let m=0;m<3;m++)Q[j+m]+=w*Z*(ca*D[a+k+m]+cb*D[b+k+m]+cd*D[d+k+m]+ce*D[e+k+m]);Q[j+3]+=w*(ca*up(a)+cb*up(b)+cd*up(d)+ce*up(e)-1);k+=3;}
  for(const bone of c.pos){const j=bone*3;for(let m=0;m<3;m++)P[j+m]+=w*1e-4*(ca*D[a+k+m]+cb*D[b+k+m]+cd*D[d+k+m]+ce*D[e+k+m]);k+=3;}
 }
 /** a further turn, degrees about one of `axes` */
 function twist(k,degrees){const a=axes[k];if(!a||Math.abs(degrees)<.01)return;const h=degrees*Math.PI/360,t=Math.sin(h),j=a[0]*4,x=a[1]*t,y=a[2]*t,z=a[3]*t,w=Math.cos(h),X=Q[j],Y=Q[j+1],Z=Q[j+2],W=Q[j+3];Q[j]=W*x+X*w+Y*z-Z*y;Q[j+1]=W*y-X*z+Y*w+Z*x;Q[j+2]=W*z+X*y-Y*x+Z*w;Q[j+3]=W*w-X*x-Y*y-Z*z;}
 const drowsy=u=>.30*soft(.42,.50,u)*(1-soft(.70,.76,u));
 const recipes={
  'Akhal Stand':[STAND,u=>add('Stand',u,1),drowsy],
  'Akhal Jump':[JUMP,u=>add(s.lead==='right'?'Jump R':'Jump L',u,1)],
  'Akhal Walk':[AKHAL_GAITS.walk.durationS,u=>{const w=s.walk;add('Walk slow',u,w.slow);add('Walk',u,w.fast);add('Turn left',u,w.left);add('Turn right',u,w.right);add('Back',u,w.back);},null,1]};
 for(const g of ['trot','canterLeft','canterRight','gallopLeft','gallopRight']){const family=g.replace(/Left|Right/,'');recipes[AKHAL_GAITS[g].clip]=[AKHAL_GAITS[g].durationS,u=>{const w=s[family];add(PAIR[g][0],u,1-w);add(PAIR[g][1],u,w);},null,family==='gallop'?.35:family==='canter'?.7:1];}
 for(const [clip,seconds]of Object.values(AKHAL_ACTIONS))recipes['Akhal '+clip]=[seconds,u=>add('Act '+clip.toLowerCase(),u,1)];

 // Bones that never move need no line in the clips. If the file is not there yet, all of them get one.
 const used=(()=>{if(!moves)return null;const turn=new Set(moves.lids.map(l=>l[0])),go=new Set();for(const c of Object.values(moves.clips)){for(const b of c.rot)turn.add(b);for(const b of c.pos)go.add(b);}const own=v=>new Set([...v].map(i=>moves.bones[i]));return {quaternion:own(turn),position:own(go)};})();
 function clip(name,[seconds,mix,lids,bend=0]){
  let last=-1,seen=-1;const q=new Float32Array(n*4),p=new Float32Array(n*3);
  function sample(t){
   if(t===last&&seen===version)return;last=t;seen=version;
   if(!wake()){saved.forEach((v,i)=>{q.set(v.slice(0,4),i*4);p.set(v.slice(4),i*3);});return;}
   Q.fill(0);P.fill(0);for(let i=0;i<n;i++)Q[i*4+3]=1;const u=t/seconds;mix(u);
   if(bend&&s.bend)for(const k in axes)if(axes[k][4])twist(k,s.bend*bend*axes[k][4]);
   if(bend)for(const [i,k]of [[0,'DEF-ear_01L'],[1,'DEF-ear_01R']])twist(k,s.ears[i].now*(i?-1:1));
   const shut=Math.max(s.blink,lids?lids(u):0);if(shut>.002)for(const [bone,v]of moves.lids){const j=bone*4;for(let m=0;m<3;m++)Q[j+m]+=(v[m]-Q[j+m])*shut;Q[j+3]+=(Math.sqrt(Math.max(0,1-v[0]*v[0]-v[1]*v[1]-v[2]*v[2]))-Q[j+3])*shut;}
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
  version++;dt=Math.min(dt,.1);
  s.since+=dt;if(s.since>s.next){s.since=0;s.shut=.001;s.next=random()<.18?.32:2+4.5*random();}
  if(s.shut>0){s.shut+=dt;const t=s.shut/.26;s.blink=t>=1?0:t<.36?soft(0,.36,t):1-soft(.44,1,t);if(t>=1)s.shut=0;}
  for(const e of s.ears){e.wait-=dt;if(e.wait<0){e.to=random()<.45?0:-10+42*random();e.wait=(e.to?.35:1)+2.6*random();}e.speed+=dt*(260*(e.to-e.now)-26*e.speed);e.now+=dt*e.speed;}
  s.bend+=(s.wish-s.bend)*(1-Math.exp(-dt/.30));
 }
 const L=c=>Math.abs(c.speed)*c.seconds;
 /** how fast the clip of a gait must run for the speed he has, and which strides are mixed. speed: metres per second at his own size */
 function pace({gait,lead,speed,turn=0,inPlace=false,reversing=false,dt=0,frame=null,lengthS}){
  if(!wake())return 1;const v=Math.max(0,speed),k=dt>0?1-Math.exp(-dt/.22):1;
  // How fast he turns, seen from his own place in the world.
  if(frame){const m=frame.matrixWorld.elements,h=Math.atan2(m[8],m[10]);if(s.heading!==null&&dt>1e-4){let d=h-s.heading;d-=Math.PI*2*Math.round(d/(Math.PI*2));const now=d/dt;if(Math.abs(now)<4)s.yaw+=(now-s.yaw)*(1-Math.exp(-dt/.12));}s.heading=h;}
  s.lead=lead==='right'?'right':'left';const C=moves.clips;
  if(gait==='stand'){s.wish=0;return 1;}
  if(gait==='walk'){
   const a=C['Walk slow'],b=C['Walk'],round=C['Turn left'].spin*C['Turn left'].seconds,to={slow:0,fast:0,left:0,right:0,back:0};let turns;
   if(reversing){to.back=1;turns=v/L(C.Back);s.wish=0;}
   else{
    const w=clamp((v*a.seconds-L(a))/((L(b)-L(a))-v*(b.seconds-a.seconds)),0,1),long=L(a)+(L(b)-L(a))*w,yaw=Math.abs(s.yaw)>.02?s.yaw:inPlace?turn*.35:0,near=1-soft(.35,.95,v);
    // Slow or turning on the spot: small steps, not a slow picture of long ones.
    turns=Math.max(v/long,near*Math.max(.55,Math.abs(yaw)/round));const go=Math.min(1,v/(long*turns)),left=1-go,d=clamp(yaw/(round*turns),-left,left);
    to.slow=go*(1-w);to.fast=go*w;to.left=(left+d)/2;to.right=(left-d)/2;s.wish=clamp(s.yaw*9,-11,11)*go;}
   for(const n in to)s.walk[n]+=(to[n]-s.walk[n])*k;return Math.min(2.6,turns)*lengthS;
  }
  const key=gait==='trot'?'trot':gait+(s.lead==='right'?'Right':'Left'),[a,b]=PAIR[key].map(n=>C[n]),family=gait;
  const w=clamp((v*a.seconds-L(a))/((L(b)-L(a))-v*(b.seconds-a.seconds)),0,1);s[family]+=(w-s[family])*k;s.wish=clamp(s.yaw*9,-11,11);
  return Math.min(3.8,v/(L(a)+(L(b)-L(a))*s[family]))*lengthS;
 }
 clips.own=Object.freeze({step,pace,state:s,actions:Object.freeze(Object.fromEntries(Object.entries(AKHAL_ACTIONS).map(([k,[clip,durationS,label]])=>[k,Object.freeze({clip:'Akhal '+clip,durationS,label})])))});
 return clips;
}
