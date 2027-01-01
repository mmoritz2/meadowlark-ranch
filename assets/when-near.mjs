/* What lives far from the gate does not have to be there when the ranch opens. whenNear(places,eye) is settled as soon as the
 * loading picture is gone and somebody comes within `reach` metres of one of the places; the work that follows is done in small
 * slices (in-steps.mjs), long before anybody could see the thing. After `late` ms it is settled in any case, so that a quiet ranch
 * gets its animals too; on a phone never (late: 0), there the memory is worth more. Without a page (the small tests) at once. */
export function whenNear(places,eye,{reach=190,late=0,every=500,page=globalThis.document,later=setTimeout,clock=()=>performance.now()}={}){
 if(!page?.getElementById)return Promise.resolve('at once');
 return new Promise(ok=>{let open=0;(function look(){
  if(!page.getElementById('load')){
   const now=clock();open||=now;const e=eye();
   if(places().some(p=>Math.hypot(p.x-e.x,p.z-e.z)<reach))return ok('near');
   if(late&&now-open>late)return ok('late');
  }
  later(look,every);
 })();});
}
