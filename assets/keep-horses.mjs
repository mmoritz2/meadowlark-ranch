/* What is standing in the world and still looks the same stays standing.

   The ranch used to be emptied and built again after every purchase, feeding, open door, prize and new horse:
   twenty horses made, dressed and saddled in one frame, for a carrot. Now the ranch asks here first. A horse is
   made again only when something about it that can be seen has changed.

   "Changed" is decided the careful way round: everything that is saved about a horse counts, except the fields
   listed below. A field nobody thought of therefore still makes that one horse again, never the other way about. */

/* Fields that no code that draws a horse ever reads. They move all the time while playing (a carrot, a walk, a
   night in the stall) or are filled in on the first save. tools/test-keep-horses.mjs looks through the drawing
   modules for them, so a field cannot stay on this list once something begins to show it. */
export const UNSEEN=Object.freeze(['stats','sxp','xp','level','bond','bondDay','stallAcc','stamAcc','fav','born',
 'pers','trait','traits','blood','lineage','sex','eggWarm','eggWarmAt']);
/* Fields that show, but are looked after in the horse that is already there:
   name    the plate over it is written anew (ranch3d.html, plateFor)
   gear    the fitted tack follows the horse's gear every frame, and shows its last saddle until the new one is ready
   bareback the same
   needs   only the ridden horse shows dirt, and the 'coat' event paints it
   out, hitch   where it stands: that is what the plan below is about */
export const FOLLOWED=Object.freeze(['name','gear','bareback','needs','out','hitch']);
const SKIP=new Set([...UNSEEN,...FOLLOWED]);

/* One text for everything about this horse that can be seen. A field that is missing and a field that is null
   are the same thing (a save gains nulls the first time it is written). The order of the fields does not matter. */
export function horseLook(horse){
 const text=v=>{
  if(v===null||typeof v!=='object')return JSON.stringify(v)??'null';
  if(Array.isArray(v))return '['+v.map(text).join()+']';
  return '{'+Object.keys(v).filter(k=>v[k]!=null&&typeof v[k]!=='function').sort().map(k=>JSON.stringify(k)+':'+text(v[k])).join()+'}';
 };
 const seen={};for(const k of Object.keys(horse||{}))if(!SKIP.has(k))seen[k]=horse[k];
 return text(seen);
}
/* A standing horse carries `of` (whose it is) and `look` (what it looked like when it was made). */
export const marked=(ent,horse,look=horseLook(horse))=>{ent.of=horse.id;ent.look=look;return ent;};
export const stillLooks=(ent,horse)=>!!ent&&horse?.id!=null&&ent.of===horse.id&&ent.look===horseLook(horse);

/* Who stands where, and in which body: the field (with the horse taken along) and the row of stalls.
     horses, ride      the stable and the place in it of the ridden horse
     companion, along  ids of the horses taken along: the first one (or null), and the others
     pasture, stalls   how many fit
     field, row        the horses standing there now
     all               true: keep none of them
   Each place in the answer has `ent`, the standing horse that stays, or null when one has to be made;
   `came` when it only changes over from the other place. `gone` are the ones to take away. */
export function planHorses({horses,ride,companion=null,along:mates=[],pasture,stalls,field=[],row=[],all=false}){
 const wantField=[],wantRow=[];let n=0;
 for(let i=0;i<horses.length;i++){
  if(i===ride)continue;
  const h=horses[i],along=(companion!=null&&h.id===companion||mates.includes(h.id))&&!h.egg;
  if(!along&&!h.out&&!h.hitch&&wantRow.length<stalls)wantRow.push({i,slot:wantRow.length});
  if(!along&&(!h.out||n>=pasture))continue;
  wantField.push({i,along});if(!along)n++;
 }
 const taken=new Set();
 const find=(list,i)=>all?null:list.find(e=>!taken.has(e)&&stillLooks(e,horses[i]))||null;
 const fill=(want,own)=>{for(const w of want)if((w.ent=find(own,w.i)))taken.add(w.ent);};
 fill(wantField,field);fill(wantRow,row);
 for(const [want,other] of [[wantField,row],[wantRow,field]])for(const w of want)if(!w.ent&&(w.ent=find(other,w.i))){taken.add(w.ent);w.came=true;}
 return {field:wantField,row:wantRow,gone:[...field,...row].filter(e=>!taken.has(e))};
}
