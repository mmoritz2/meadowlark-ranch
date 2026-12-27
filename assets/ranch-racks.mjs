/* A rack that holds your own saddle: the very one your horse wears, or any other saddle you own. E hangs up the next
   one; after the last the rack is empty again. The choice stands in the piece itself: `tack` = 'basic', a saddle of the
   tack collection, or 'none'. The leather is cut in tack-collection-models.js (pieceAlone), between the pictures. */
export const RACKS={bq_saddle_rack:{y:1.082,ry:Math.PI/2,first:'basic'},stand:{y:1.052,ry:0,first:'basic'}};
const SEE=34;
/** What could hang there: the everyday saddle and every saddle that is owned. */
export const saddlesOf=(save,pieces,owned)=>['basic',...pieces.filter(p=>p.slot==='saddle'&&owned(save,p.id)).map(p=>p.id)];
/** What hangs there next. An empty rack begins with what the horse wears. */
export function nextSaddle(list,now,worn='basic'){if(now==='none')return list.includes(worn)?worn:list[0];const from=list.includes(worn)?worn:list[0],order=[from,...list.filter(x=>x!==from)],i=order.indexOf(now);return i<0||i+1>=order.length?'none':order[i+1];}
export function createRacks(G,{pieces,find,owned}){
 const T=G.THREE,made=new Map(),up=new Map();let busy=null;
 const now=o=>o.d.tack||RACKS[o.d.t].first,name=id=>id==='basic'?'Everyday saddle':find(id)?.name||'Saddle';
 function choose(o,id){const R=RACKS[o.d.t];if(id===R.first)delete o.d.tack;else o.d.tack=id;G.save.sync(s=>{const d=(s.decor||[]).find(d=>d.id===o.d.id);if(d){if(id===R.first)delete d.tack;else d.tack=id;}});show(o);}
 function next(o){const s=G.save.fresh(),h=G.horse.ridden?.(),worn=(h&&G.tackCollectionModels.pieces(h).saddle)?.id;const id=nextSaddle(saddlesOf(s,pieces,owned),now(o),worn||'basic');choose(o,id);try{G.beep(id==='none'?260:420,id==='none'?200:300,.10,'triangle',.05);}catch(e){}return id;}
 /* the underside of the saddle where it lies on the back: that comes to rest on the bar */
 function rest(m){let y=1e9;const c=(m.box.min.z+m.box.max.z)/2;m.group.traverse(o=>{if(!o.isMesh)return;const p=o.geometry.attributes.position,ix=o.geometry.index;for(let i=0;i<ix.count;i++){const v=ix.getX(i);if(Math.abs(p.getX(v))<.05&&Math.abs(p.getZ(v)-c)<.12)y=Math.min(y,p.getY(v));}});return {y:y<1e8?y:m.box.max.y-.2,z:c};}
 function show(o){
  const id=now(o),R=RACKS[o.d.t],was=up.get(o);if(was?.id===id)return;
  if(id!=='none'&&!made.has(id)){if(!busy){busy=id;const job=G.tackCollectionModels.alone(id,m=>{busy=null;if(m){m.at=rest(m);made.set(id,m);}});if(!job)busy=null;}return;}   // asked again until the leather is cut
  if(was){was.g.removeFromParent();up.delete(o);}
  if(id==='none'){up.set(o,{id,g:new T.Group()});return;}
  const m=made.get(id),g=new T.Group();g.name='Saddle on the rack';for(const x of m.group.children){const c=new T.Mesh(x.geometry,x.material);c.castShadow=c.receiveShadow=true;c.userData.rackSaddle=true;c.position.set(0,-m.at.y,-m.at.z);g.add(c);}
  g.position.y=R.y;g.rotation.y=R.ry;g.visible=false;o.g.add(g);up.set(o,{id,g});
  Promise.resolve(G.programWarmup?.soon?.(g,6000,{files:true})).catch(()=>{}).then(()=>{g.visible=true;});
 }
 return {has:t=>!!RACKS[t],now,name,next,show,made,up,
  label:o=>now(o)==='none'?'🏇 Hang up a saddle (E)':'🏇 '+name(now(o))+' · next (E)',
  near(o,d){if(d<SEE)show(o);},drop(o){const w=up.get(o);if(w){w.g.removeFromParent();up.delete(o);}}};
}
