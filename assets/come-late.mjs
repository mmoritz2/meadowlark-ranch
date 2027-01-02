/* Who may come into the picture a moment late (renderer.patientFor). The first thing ever drawn with a new surface waits until the
 * graphics driver has finished it, and the whole game waits too: one to two seconds for a new horse on a computer that has never seen
 * it. So what is new is left out of the picture until it is ready, and everything else goes on. But never the ground, water or the
 * hills, which would leave a hole, and never a person or anything a person wears: people are always complete. */
const PERSON=/^(?:npc-character|rider-model|Rain|Resident)/i,LIMB=/^(?:head|neck|neck_\d+|spine\d*|spine_\d+|hips|pelvis|(?:left|right)?(?:upper|lower|fore)?(?:arm|hand|leg|foot|shoulder)(?:_[lr])?)$/i;
export const LARGE=40;
export function mayComeLate(object,geometry){
 const ball=geometry?.boundingSphere;if(ball?ball.radius*object.matrixWorld.getMaxScaleOnAxis()>LARGE:!object.isInstancedMesh&&!object.isSkinnedMesh)return false;
 for(let o=object;o;o=o.parent)if(PERSON.test(o.name)||o.isBone&&LIMB.test(o.name))return false;
 return true;
}
