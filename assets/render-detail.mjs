// How closely the camera is looking at one actor. world-render-batches.mjs keeps
// a record for every animated character in the scene; per-character work that is
// only visible (hair, cloth) can ask here how much of it is worth doing.
const records=new WeakMap();
export const setRenderDetail=(root,record)=>{records.set(root,record);};
export const clearRenderDetail=root=>{records.delete(root);};
export function renderDetail(object){
 for(let o=object;o;o=o.parent){const r=records.get(o);if(r)return r;}
 return null;
}
// True when a visual-only simulation should advance on this tick. The caller
// keeps its elapsed time while this is false, so motion stays continuous. Just
// off screen still counts for a little: a shadow may reach into the picture.
export function dueForDetail(object,tick,{near=20,middle=46,far=92}={}){
 const r=renderDetail(object);if(!r)return true;
 const d=r.distance,every=!r.shown?(d<near?3:24):d<near?1:d<middle?2:d<far?4:8;
 return every===1||(tick+r.phase)%every===0;
}
// Animation step for a horse the player is not riding: null to hold the pose this
// tick, otherwise the time that has passed since its last step.
export function animationStep(rig,dt){
 rig.detailTick=(rig.detailTick||0)+1;
 if(rig.detailTick>2&&!dueForDetail(rig.scene,rig.detailTick)){rig.heldStep=Math.min(.2,(rig.heldStep||0)+dt);return null;}
 const step=Math.min(.24,dt+(rig.heldStep||0));rig.heldStep=0;return Math.max(dt,step);
}
