/* The bodies of the wild animals: rabbits, deer, sheep, coyotes, hens, mallards and bluebirds.
 *
 * The game keeps the records it always had (where each animal is, where it is going, when it bolts); this gives
 * each one a real body. The four-legged ones are grown from the game's own licensed pet models (see
 * models/pets/ATTRIBUTION.md): a brown rabbit from the hare, a doe and a spotted fawn from the fawn, a grown sheep
 * from the lamb, a coyote from the fox. The birds are modelled in wild-birds.mjs.
 *
 * Cheap where it does not show: one or two draw calls each, a body with a quarter and then a sixteenth of the
 * triangles as it gets small on screen, no shadow and few updates far off, nothing at all out of view, and out of
 * the scene altogether once it would be a handful of pixels. A record without a body yet shows nothing. */
import {patientFetch} from './patient-fetch.mjs?v=1';
import {createPetLibrary} from './pet-library.js?v=creatures-1';
import {GLTFLoader} from './vendor/three/examples/jsm/loaders/GLTFLoader.js';
import {clone} from './vendor/three/examples/jsm/utils/SkeletonUtils.js';
import {createWildBird} from './wild-birds.mjs?v=creatures-1';
import {bodySteps,bodyWork,boundAnimal} from './animal-lod.mjs?v=in-slices-1';
import {inSteps} from './in-steps.mjs?v=1';
import {whenNear} from './when-near.mjs?v=1';

const plain={sheen:null,sheenRoughness:null,sheenColor:null,clearcoat:null};   // a plainer, cheaper coat than a pet's
/* laid over the shipped manifest, never written to it */
export const WILD_VARIANTS={
 rabbit:{base:'bunny',tint:null,fit:{height:.31,groundOffset:0},materials:plain,skin:{coat:'cottontail',hair:.8}},
 doe:{base:'mossfawn',fit:{height:1.28,groundOffset:0},autorig:{template:'doe'},boneScale:{bip001_head_011:.60},materials:plain,skin:{coat:'doe'}},
 fawn:{base:'mossfawn',fit:{height:.78,groundOffset:0},boneScale:{bip001_head_011:.70},materials:plain},
 ewe:{base:'lamb',fit:{height:.92,groundOffset:0},autorig:{template:'quadruped',grow:{head:.96},headTilt:-22},materials:plain},
 coyote:{base:'fox',fit:{height:.80,groundOffset:0},autorig:{template:'fox',ear:1.28,earW:1.0,muzzle:.86,slim:.72,brush:.82,tailLen:1.34},materials:plain,skin:{coat:'coyote',eyes:{iris:'#b88a34',pupil:'round',size:.5}}},
};
/* which body each record gets (n = its place among its own kind), its gaits: metres covered by one full stride */
const KINDS={
 bunny:{pick:()=>['rabbit'],hop:true,gaits:{run:s=>Math.min(3.4,.3+s*.2),bound:s=>Math.min(3.4,.3+s*.2)},shade:[.13,.18]},
 deer:{pick:n=>[n%3===2?'fawn':'doe'],gaits:{walk:.58,run:2.8},look:.42,shade:[.26,.62]},
 sheep:{pick:()=>['ewe'],gaits:{walk:.61,run:1.83},look:.62,shade:[.30,.62]},
 coyote:{pick:()=>['coyote'],look:.3,shade:[.22,.50]},
 chicken:{bird:'hen',pick:n=>['red','white','barred'].slice(n%3),shade:[.13,.18]},
 duck:{bird:'mallard',pick:n=>[n%3===2?'hen':'drake'],shade:null},
 bluebird:{bird:'bluebird',pick:()=>['blue'],shade:[.05,.07],seen:1.9},
};
const MIDDLE=.022,FAR=.06;
let seed=0x51ab7e3;
/* the world's own dice must fall as they did before these animals had bodies */
function apart(run){const was=Math.random;Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};try{return run();}finally{Math.random=was;}}
const clamp=(v,a,b)=>v<a?a:v>b?b:v,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));

export function installWildAnimals({THREE:T,W,camera,getQuality=()=>'high',library=null,paved=null,warm=null,late=0}={}){
 if(!T||!W||!camera||!Array.isArray(W.critters))throw Error('Missing wild animal context');
 const counts={},entries=[],eyeAt=new T.Vector3(),frustum=new T.Frustum(),M=new T.Matrix4(),ball=new T.Sphere(),errors=[];let disposed=false,status='loading',clock=0;
 for(const c of W.critters){const K=KINDS[c.key];if(!K)continue;const n=counts[c.key]=(counts[c.key]||0)+1;
  const s=c.p.shadow;if(s){s.visible=false;if(K.shade)s.scale.set(K.shade[0],K.shade[1],1);}
  entries.push({c,K,form:K.pick(n-1)[0],index:n-1,anchor:null,body:null,meshes:[],level:-1,shown:false,cast:null,heading:c.heading,wait:0,phase:Math.random(),tilt:0,born:0});}
 function add(e,root,meshes,height,length,drive){
  const a=e.anchor=new T.Group();a.name='Wild '+e.c.key+' '+(e.index+1);a.add(root);a.scale.setScalar(1/e.c.p.group.scale.x);e.height=height;e.length=length;e.drive=drive;
  boundAnimal(T,root,meshes.map(m=>m.mesh),height,length);e.meshes=meshes;for(const m of meshes)m.mesh.castShadow=false;e.cast=false;
  a.visible=false;e.born=clock;e.c.p.group.add(a);   // hidden at first: its shader programs are ready before anyone sees it
  const go=()=>{e.ready=true;},w=warm?.(a);if(w?.then)w.then(go,go);else go();
 }
 function bird(e){
  const b=createWildBird(T,e.K.bird,e.form,e.index*1.7+1);b.mesh.geometry.computeBoundingBox();const z=b.mesh.geometry.boundingBox;
  add(e,b.root,[{mesh:b.mesh,steps:bodySteps(T,b.mesh.geometry,[MIDDLE,FAR])}],b.height,z.max.z-z.min.z,(dt,c)=>b.update(dt,{speed:c.speed,mode:c.mode,flying:!!c.fly}));
  e.body=b;
 }
 function beast(e,lib,asset){
  const I=lib.instantiate(asset),meshes=[],K=e.K,G=K.gaits,run=G&&G.bound?'bound':'run',walk=G&&G.bound?'run':'walk';I.model.traverse(o=>{if(o.isMesh)meshes.push({mesh:o,steps:bodySteps(T,o.geometry,[MIDDLE,FAR])});});
  /* the pieces of one animal share one set of bones */
  const first=meshes.find(m=>m.mesh.isSkinnedMesh)?.mesh.skeleton;for(const {mesh:o} of meshes){const s=o.skeleton;if(s&&s!==first&&s.bones.length===first.bones.length&&s.bones.every((b,i)=>b===first.bones[i]&&s.boneInverses[i].equals(first.boneInverses[i]))){s.dispose();o.skeleton=first;}}
  const size=e.form==='fawn'?.61:1;let down=0;
  I.update(0,{w:{idle:1},snap:true});
  add(e,I.root,meshes,I.dims.h,I.dims.len,(dt,c)=>{
   const v=Math.max(0,c.speed||0),turn=dt>0?wrap(c.heading-e.heading)/dt:0,move=clamp(Math.max(v/.45,Math.abs(turn)*.25),0,1),fast=K.hop?clamp((v-2.6)/1.6,0,1):clamp((v-2.2)/1.6,0,1);
   const w={idle:1-move,[walk]:move*(1-fast),[run]:move*fast},o={w,mps:v,turn,fade:K.hop?.08:.18};
   if(G){const L=g=>(typeof G[g]==='function'?G[g](v):G[g]*size);const l=L(walk)+(L(run)-L(walk))*fast;if(move>0)e.phase+=dt*clamp(Math.max(v,Math.abs(turn)*.25)/l,.0,3.6);else if(K.hop)e.phase=Math.ceil(e.phase-.02);o.phase=e.phase;o.phased=[walk,run];}
   I.update(dt,o);
   if(K.hop){const u=((e.phase%1)+1)%1;I.root.position.y+=move*(u>.16&&u<.86?Math.sin(Math.PI*(u-.16)/.7)*(.04+(.3+v*.2)*.07):0);}
   if(K.look){down+=((c.mode==='graze'&&v<.05?1:0)-down)*Math.min(1,dt*2.2);const chew=Math.sin(clock*1.3+e.index*2)*.05;if(down>.01)I.look(Math.sin(clock*.37+e.index*3)*.22*down,-(K.look+chew)*down);}
  });
  e.body=I;
 }
 /* the birds are here at once; the others one kind after another, when somebody comes their way (when-near.mjs) */
 const pause=()=>new Promise(r=>setTimeout(r,0));
 const ready=(async()=>{
  for(const e of entries)if(e.K.bird)try{apart(()=>bird(e));}catch(x){errors.push(e.c.key+': '+x.message);}
  let lib=library,made=null;
  const shop=()=>made||=(async()=>{if(lib)return lib;const manifestURL=new URL('./models/pets/manifest.json',import.meta.url),r=await patientFetch(manifestURL,{cache:'no-store'});if(!r.ok)throw Error('animal manifest HTTP '+r.status);
   const pets=Object.assign({},(await r.json()).pets,WILD_VARIANTS);
   for(const k in WILD_VARIANTS){const v=WILD_VARIANTS[k],own=v.skin?.eyes;if(!own)continue;let b=pets[v.base];while(b&&!b.skin?.eyes)b=pets[b.base];pets[k]={...v,skin:{...v.skin,eyes:{...b?.skin.eyes,...own}}};}   // where the eyes sit is the base model's
   return lib=apart(()=>createPetLibrary({THREE:T,GLTFLoader,clone,manifest:{pets},manifestURL,construct:apart}));})();
  const at=new T.Vector3(),eye=()=>camera.getWorldPosition(at);let turn=Promise.resolve();
  await Promise.all([...new Set(entries.filter(e=>!e.K.bird).map(e=>e.form))].map(async(form,i)=>{
   await whenNear(()=>entries.filter(e=>e.form===form&&!e.K.bird).map(e=>e.c),eye,{late:late&&late+i*6000});
   const before=turn;let done;turn=new Promise(ok=>{done=ok;});await before;   // one kind at a time
   try{if(disposed)return;await shop();const asset=await lib.load(form,{height:WILD_VARIANTS[form].fit.height}),skins=[];asset.scene.traverse(o=>{if(o.isMesh)skins.push(o.geometry);});for(const g of skins)await inSteps(bodyWork(T,g,[MIDDLE,FAR]),apart);if(disposed)return;for(const e of entries)if(e.form===form&&!e.K.bird){await pause();if(disposed)return;apart(()=>beast(e,lib,asset));}}
   catch(x){errors.push(form+': '+(x?.message||x));}finally{done();}
  }));
 })().catch(x=>errors.push(String(x?.message||x))).then(()=>{if(!disposed){status=errors.length?'partial':'ready';if(errors.length)console.warn('Wild animals: '+errors.join('; '));}return handle;});
 const handle={entries,ready,get status(){return status;},get errors(){return errors;},
  update(dt){
   if(disposed||!(dt>=0))return;clock+=dt;camera.getWorldPosition(eyeAt);
   M.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);frustum.setFromProjectionMatrix(M);
   const q=getQuality(),least=q==='low'?.0145:q==='medium'?.0105:.0080,near=q==='low'?.10:q==='medium'?.075:.055;   // how tall it is over how far away: .01 is about ten pixels
   apart(()=>{for(const e of entries){
    const a=e.anchor,c=e.c,g=c.p.group,s=c.p.shadow;if(!a)continue;
    const d=Math.max(.1,eyeAt.distanceTo(g.position)),size=e.height*(e.K.seen||1)/d,show=!!e.ready&&g.visible&&size>(e.shown?least*.94:least);
    if(show!==e.shown){e.shown=show;a.visible=show;if(show&&!a.parent)g.add(a);e.wait=1;}
    if(!show){if(s)s.visible=false;if(a.parent&&clock-e.born>30&&size<least*.8)a.removeFromParent();e.heading=c.heading;continue;}   // far off its bones are not even in the scene
    const big=Math.max(size,e.length*.8/d)*(e.K.bird?1.5:1),level=big>near?0:big>near*.36?1:2;if(level!==e.level){e.level=level;for(const m of e.meshes)m.mesh.geometry=m.steps[level];}
    const cast=size>near*(q==='low'?1:.7);if(cast!==e.cast){e.cast=cast;for(const m of e.meshes)m.mesh.castShadow=cast;}
    if(s)s.visible=!!e.K.shade&&!c.fly&&size>near*.5;
    ball.center.set(g.position.x,g.position.y+e.height*.5,g.position.z);ball.radius=e.length+1.5;e.wait+=dt;
    if(!frustum.intersectsSphere(ball)&&d>12)continue;
    if(e.wait<(level===0?0:level===1?.045:.12))continue;
    const step=Math.min(.25,e.wait);e.wait=0;e.drive(step,c);e.heading=c.heading;
    if(paved&&level<2)a.position.y=!c.fly&&!e.body.floats&&paved(g.position.x,g.position.z)?.055:0;   // the village cobbles are laid five centimetres over the ground
    if(!e.K.bird&&level<2&&W.groundH){const r=e.length*.35,x=Math.sin(c.heading)*r,z=Math.cos(c.heading)*r,t=clamp(Math.atan2(W.groundH(g.position.x-x,g.position.z-z)-W.groundH(g.position.x+x,g.position.z+z),2*r),-.5,.5);e.tilt+=(t-e.tilt)*Math.min(1,step*6);a.rotation.x=e.tilt;}
   }});
  },
  dispose(){if(disposed)return;disposed=true;for(const e of entries){e.body?.dispose();e.anchor?.removeFromParent();}}
 };
 return handle;
}
