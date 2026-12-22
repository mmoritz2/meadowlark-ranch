/* The little one's body at each step: which files she is made of, and how the finished horse is undressed (she wears
 * no saddle) and given her wings. The shapes are drawn by tools/foal-look; skeleton and clips are the good horses'. */
import {nativeLookProfile} from './native-horse-look.mjs?v=pegasus-1';
import {createTaleFoalWings} from './tale-foal-wings.mjs?v=tale-foal-1';
export const TALE_STEPS=Object.freeze([
 Object.freeze({step:1,key:'tale-foal-1',look:'foal-1',withers:.96,wing:.45,plumage:'down',coat:'#726e6e'}),
 Object.freeze({step:2,key:'tale-foal-2',look:'foal-2',withers:1.12,wing:.54,plumage:'first',coat:'#9b9795'}),
 Object.freeze({step:3,key:'tale-foal-3',look:'foal-3',withers:1.38,wing:.92,plumage:'long',coat:'#b4b1af'}),
]);
const catalogs=new WeakMap();
/** Tell the horse library about the foal. Nothing big is fetched here, only the list of her files. */
export function registerTaleFoals(library){
 if(!catalogs.has(library))catalogs.set(library,(async()=>{
  await library.manifestReady;const r=await fetch(new URL('./models/tale-foal/manifest.json?v=tale-foal-1',import.meta.url));if(!r.ok)throw Error('Foal list HTTP '+r.status);const looks=await r.json(),breeds=library.manifest.breeds,base=breeds.pegasus;
  if(!base?.nativeLook)throw Error('The foal needs the pegasus body');
  for(const s of TALE_STEPS){if(!looks.breeds[s.look]||breeds[s.key])continue;
   const row=nativeLookProfile(base,{breeds:looks.breeds,strands:base.nativeLook.strands,neutral:base.nativeLook.neutral},s.look);
   breeds[s.key]={...row,id:s.key,name:'The little one',label:'The little one',family:'Tale',withersM:s.withers,nativeRosterAppearance:{wings:false},nativeRosterColors:null,nativeRosterAlias:false};}
  return looks;
 })().catch(e=>{catalogs.delete(library);throw e;}));
 return catalogs.get(library);
}
const boneOf=(inst,name)=>inst.bones.find(b=>b.name===name);
/** Undress her, soften her coat and put on her wings. */
export function dressTaleFoal({THREE,inst,step}){
 const S=TALE_STEPS[step-1],scene=inst.scene,hidden=[];
 scene.traverse(o=>{if(o.isSkinnedMesh&&[13895,5092].includes(o.geometry.attributes.position.count)){o.visible=false;hidden.push(o);}});
 const wool=inst.skin.material;if('sheen'in wool){wool.sheen=.65;wool.sheenRoughness=.78;wool.sheenColor.set('#cfc8c2');wool.roughness=.95;}
 scene.updateWorldMatrix(true,true);
 const local=S.withers/Math.abs(scene.scale.y||1),spine=boneOf(inst,'spine_04_012'),at=scene.worldToLocal(spine.getWorldPosition(new THREE.Vector3())),mount=new THREE.Group();mount.name='Tale foal wing mount';
 mount.position.set(0,local*.915,at.z+local*.035);
 const scale=local/1.52*S.wing;mount.scale.setScalar(scale);
 // How broad she is there, measured on her own skin.
 const p=new THREE.Vector3(),q=inst.skin.geometry.attributes.position,into=scene.matrixWorld.clone().invert().multiply(inst.skin.matrixWorld);let half=0;inst.skin.skeleton.update();
 for(let i=0;i<q.count;i++){inst.skin.getVertexPosition(i,p).applyMatrix4(into);if(p.x>half&&Math.abs(p.y-mount.position.y)<.05&&Math.abs(p.z-mount.position.z)<.09)half=p.x;}
 const wings=createTaleFoalWings({THREE,plumage:S.plumage,coat:S.coat});mount.add(wings.group);
 for(const set of wings.pairs)for(const w of set.pair)w.position.x=w.userData.sgn*(half-local*.012)/scale;
 scene.add(mount);scene.updateWorldMatrix(true,true);spine.attach(mount);
 return {wings,mount,half,hidden,step:S,socket:(half-local*.012)/scale};
}
