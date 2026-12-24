/* Her scarf, for as long as she lives: the grown horse in the stable wears it too, whenever she is ridden. */
import {createTaleScarf,TALE_SCARVES} from './tale-foal-scarf.mjs?v=akhal-live-1';
import {jointNamed} from './horse-joints.mjs?v=akhal-4';
export function createTaleWear(G){
 const P=G.horse.player;let on=null,key='';
 const drop=()=>{on?.dispose();on=null;};
 const manes=R=>{const l=[];R.scene?.traverse?.(o=>{if(o.isMesh&&!o.isInstancedMesh&&o!==R.skin&&o.visible&&/mane|groom|hair|forelock/i.test(o.name+' '+(o.material?.name||'')))l.push(o);});return l;};
 return {
  update(dt){
   const R=G.horse.RIG?.(),h=G.horse.ridden?.(),mesh=P.mesh,id=h?.taleFoal&&h.scarf||'',fits=!!(id&&R?.ready&&R.skin?.skeleton&&R.attachedTo===mesh),now=fits?id+R.skin.uuid:'';
   if(now!==key){drop();key=now;if(fits){mesh.updateMatrixWorld(true);const s=mesh.getWorldScale(new G.THREE.Vector3()).y||1,back=jointNamed(R.skin.skeleton.bones,'spine_04_012'),p=new G.THREE.Vector3(),tall=back?back.getWorldPosition(p).y-mesh.getWorldPosition(new G.THREE.Vector3()).y:1.6;
    try{on=createTaleScarf({THREE:G.THREE,inst:{skin:R.skin,bones:R.skin.skeleton.bones,scene:R.scene},frame:mesh,over:manes(R),withers:Math.max(1.2,Math.min(1.9,tall))/s,color:TALE_SCARVES.find(c=>c.id===id)?.col});}catch(e){console.warn('tale scarf',e);}}}
   on?.swing(dt,P.speed||0);
  },
  get on(){return !!on;},dispose(){drop();key='';}
 };
}
