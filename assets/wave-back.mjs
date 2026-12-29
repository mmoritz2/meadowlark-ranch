/* The people of the valley have manners: whoever waves at them gets a wave back, a dance gets applause, and now and then somebody waves first when a rider
 * comes by. They move with the same gestures as the rider (rider-gestures.mjs); npc-characters.js plays what stands in entry.gest. */
const PARTS={Spine:'spine_01',Spine1:'spine_02',Spine2:'spine_03',Neck:'neck_01',Head:'Head'},FINGER=['thumb','index','middle','ring','pinky'];
for(const [S,s] of [['L','l'],['R','r']]){Object.assign(PARTS,{[S+'_Clavicle']:'clavicle_'+s,[S+'_UpperArm']:'upperarm_'+s,[S+'_Forearm']:'lowerarm_'+s,[S+'_Hand']:'hand_'+s});FINGER.forEach((f,i)=>['','1','2'].forEach((j,n)=>{PARTS[S+'_Finger'+i+j]=f+'_0'+(n+1)+'_'+s;}));}
/** One of the valley's people as the gestures want a body: their bones under the names the rider's bones have. */
export function residentHands(rig){
 if(!rig?.root)return null;if(rig.bones?.hand_l&&rig.body?.skeleton)return {bones:rig.bones,body:rig.body,root:rig.root,rain109:true};
 let body=null;rig.root.traverse(o=>{if(!body&&o.isSkinnedMesh&&o.skeleton?.bones.some(b=>b.name==='L_UpperArm'))body=o;});if(!body)return null;
 const bones={};for(const b of body.skeleton.bones)if(PARTS[b.name])bones[PARTS[b.name]]=b;
 return bones.hand_l&&bones.hand_r&&bones.Head?{bones,body,root:rig.root,alias:PARTS,rain109:true}:null;
}
/** what they answer */
export const ANSWER=Object.freeze({wave:'wave',salute:'wave',highfive:'wave',kiss:'heart',heart:'heart',hug:'wave',cheer:'cheer',yes:'clap',victory:'victory',thumbs:'thumbs',clap:'clap',dance:'clap',airguitar:'clap',guitar:'clap',backflip:'cheer',bow:'bow',laugh:'laugh',cry:'what',what:'what',selfie:'wave'});
const SITTING=new Set(['wave','clap','thumbs','laugh','victory','heart']),angle=a=>Math.atan2(Math.sin(a),Math.cos(a)),FAR=24,NEAR=16,AGAIN=300,PAUSE=11;
/** people(): the entries {def,g,sit,quiet,ride,gaze,gest}; seen(entry): is this person there as a figure; player: {pos,speed}; busy(): no time for hellos of their own */
export function createWaveBack({people,seen,player,busy=()=>false,random=Math.random}){
 const met=new Map();let clock=0,next=4,look=0;
 const free=e=>!e.gest&&!e.quiet&&!e.ride&&!e.gaze&&!(e.reachK>.01)&&!e.def?.rider,far=e=>Math.hypot(e.g.position.x-player.pos.x,e.g.position.z-player.pos.z);
 return {
  /** the rider has made gesture `type`: everybody near answers in their own time; gives back how many */
  answer(type){const a=ANSWER[type];if(!a)return 0;let n=0;for(const e of people()){const d=far(e);if(d>FAR||!free(e)||!seen(e))continue;e.gest={type:e.sit>.01&&!SITTING.has(a)?'wave':a,t:0,wait:.45+random()*.9+d*.02};met.set(e,clock);n++;}return n;},
  tick(dt){clock+=dt;if((look-=dt)>0)return;look=.4;if(clock<next||busy()||player.speed>9)return;let best=null,near=NEAR;
   for(const e of people()){const d=far(e);if(d>=near||d<3.2||!free(e)||clock-(met.get(e)??-AGAIN)<AGAIN)continue;const to=Math.atan2(player.pos.x-e.g.position.x,player.pos.z-e.g.position.z);if(Math.abs(angle(to-e.g.rotation.y))>1.5||!seen(e))continue;best=e;near=d;}
   if(best){best.gest={type:'wave',t:0,wait:.1};met.set(best,clock);next=clock+PAUSE;}}};
}
