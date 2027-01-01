/* Where something bought stands, what grows there makes room.

   The woods are strewn afresh on every visit and know nothing of what a player has built, so a trunk could
   stand in the middle of a lodge or a garden seat. This file knows where the bought things are: the pieces
   set down with Build, and the buildings on the land plots. Trees, dead trees, bushes, rocks, stumps, logs
   and cacti that would stand in or against one of them step aside, with the body a horse bumps into, and
   they come back when the piece is moved or taken away. Nothing is planted or thrown away here, so the
   order in which the world grows stays as it was.

   begin()   once the woods are complete, still behind the loading picture
   refresh() after a change: a piece put down, moved or removed, a building put up or taken down
   yields(c) this body belongs to something that will step aside, so it is no reason to refuse a piece
   covers()  a bought thing stands here: the small ferns and stones of the meadow ask this
   keep()    for what is placed while the world is made and cannot step aside later (the rock heaps):
             every building plot, and every piece in the save */
export const PLOT_HALF=6;
/* the 40 building plots, as assets/features/ranch.js lays them out (tools/test-make-room.mjs compares the two) */
export const BUILDING_PLOTS=[[-40,56],[-40,68],[-52,56],[-52,68],[-34,80],[-22,80],[-82,44],[-82,56],
 [76,42],[76,54],[76,66],[90,6],[31,36],[46,45],
 [230,-106],[230,-94],[230,-82],[230,-70],[242,-106],[242,-94],[242,-82],[242,-70],
 [176,0],[163,0],[150,-1],[204,0],[217,1],[206,13],[-318,192],[-318,205],[-318,218],[-384,231.5],[-370,231.5],[-384,187],
 [-257,-259],[-243.5,-256],[-246,-243.8],[-292,-264],[-306,-264],[-318,-262]];

/* The landmarks of features/world-vistas.js: where each is meant to stand and how much room it asks for. They step aside when a
   strewn tree is in the way, so the ring of nine stones stood somewhere else at every start, and no drawing could say where. Now the
   tree steps aside instead (tools/test-make-room.mjs compares the two lists). */
export const LANDMARK_SITES=Object.freeze([['larkspur',-172,-4,9],['watertower',308,-20,8],['thunderoak',4,-188,7],['windmill',330,-120,8],['wrenfell',-280,-90,9],['ninesisters',-40,330,16],['harrier',164,348,8]].map(Object.freeze));

/* Does a plant or stone at (x,z) have to make room for this thing? own is the radius of its body. A tree that
   was strewn at random also leaves space for its crown. A tree that stands in the same place on every visit only
   goes when its trunk is in the way: a bench put under it on purpose keeps its shade. Round a building there is room for
   the crown of either. */
export function inTheWay(thing,kind,x,z,own=0,strewn=false){
 if(thing.trees&&kind==='bush')return false;   // a glade: the grass and the flowers stay, a cactus as tall as a house does not
 const dx=Math.abs(x-thing.x),dz=Math.abs(z-thing.z),tree=kind==='tree';
 if(thing.half)return Math.max(dx,dz)<thing.half+(tree?2:0);
 const r=thing.r||.3,near=tree?Math.max(r+.5,own+r*.6)+(strewn?.3+Math.min(1.6,r*.5):0):kind==='rock'?r+Math.max(.5,own*.9+.1):r+.5;
 return dx<near&&dz<near&&Math.hypot(dx,dz)<near;
}
/* the bought things on a grid, so that asking is quick however much has been built */
export function groundPlan(things,cell=8){
 const grid=new Map();
 for(const t of things){const R=(t.half||t.r||.3)+4;
  for(let i=Math.floor((t.x-R)/cell);i<=Math.floor((t.x+R)/cell);i++)for(let j=Math.floor((t.z-R)/cell);j<=Math.floor((t.z+R)/cell);j++){const k=i*100003+j;if(!grid.has(k))grid.set(k,[]);grid.get(k).push(t);}}
 return{things,at(kind,x,z,own,strewn){const l=grid.size?grid.get(Math.floor(x/cell)*100003+Math.floor(z/cell)):null;return !!l&&l.some(t=>inTheWay(t,kind,x,z,own,strewn));}};
}
const fits=(r,def)=>def&&Number.isFinite(r.x+r.z);
export function thingsOf(pieces,buildings,catalogue){
 const out=[];for(const d of pieces)if(fits(d,catalogue[d.t]))out.push({x:d.x,z:d.z,r:Math.max(.2,catalogue[d.t].r||.3)});
 for(const [x,z]of buildings)out.push({x,z,half:PLOT_HALF});return out;
}

const GROWS=/^foliage_(scan_|stump|cactus)|^flora_(trunk|snag|oak|blossom|birch|pine|cold|willow|scrub|juni|sage|brack|succ|oco|tuft|reed|petal)$/,TRUNK=/^flora_(trunk|snag|oak|blossom|birch|pine|cold|willow)$/;
/* A grove tree is baked into one mesh with the others (mergeStatics): its corners are drawn together in one
   point under the ground, and set back where they were. */
export function foldGrove(g,away,y=g.y-1){
 for(const p of g.parts){const at=p.e.mesh?.geometry.attributes.position;if(!at||!!p.was===away)continue;
  if(away){p.was=at.array.slice(p.from*3,(p.from+p.count)*3);for(let i=p.from;i<p.from+p.count;i++)at.setXYZ(i,g.x,y,g.z);}else{at.array.set(p.was,p.from*3);p.was=null;}
  at.needsUpdate=true;}
}
/* glades: ground that is always kept free of trees and rocks, as {x,z,r,trees:true} */
export function createMakeRoom({G,rocks=[],groves=[],glades:asked=[],sites=LANDMARK_SITES}){
 const glades=[...asked,...sites.map(([,x,z,r])=>({x,z,r:r+.4,trees:true}))],lent=[];
 const W=G.world,T=G.THREE,catalogue=()=>G.tables.DECOR_CAT,zero=new T.Matrix4().makeScale(0,0,0),m=new T.Matrix4();
 const stats={begun:false,lost:0,trees:0,dead:0,floor:0,rocks:0,rows:0,cover:0,refreshes:0,ms:0};
 let plan=groundPlan([]),saved=null,owners=[],fields=[],stale=false,key='';
 const bodies=new WeakSet(),coverAway=new Map();

 /* before a landmark looks for its place: the bodies of strewn trees and loose rocks on it are lent away until begin() */
 if(sites.length){const loose=new Set([...rocks,...groves].map(o=>o.collider).filter(Boolean)),here=new Set((W.forestPoints||[]).map(q=>Math.round(q.x*4)+','+Math.round(q.z*4))),wood=c=>c.r<=1.3&&!c.decor&&!c.building&&!c.climb&&!c.landform&&!c.keep&&!c.precise&&[0,1,-1].some(i=>[0,1,-1].some(j=>here.has((Math.round(c.x*4)+i)+','+(Math.round(c.z*4)+j))));
  const list=W.colliders||[];let k=0;for(const c of list){if((loose.has(c)||wood(c))&&sites.some(([,x,z,need])=>Math.hypot(c.x-x,c.z-z)-c.r<need+.2))lent.push(c);else list[k++]=c;}list.length=k;stats.lent=lent.length;}

 /* ---- what stands where ---- */
 const live=()=>[...glades,...thingsOf(((G.ranchSys&&G.ranchSys.decorObjs)||[]).map(o=>o.d),Object.keys((G.ranch&&G.ranch.built)||{}).filter(id=>G.ranch.SLOTS[id]).map(id=>[G.ranch.SLOTS[id].x,G.ranch.SLOTS[id].z]),catalogue())];
 /* a cheap mark of all that stands there, looked at a few times a second: moving a piece has no hook of its own */
 const sign=()=>{let n=0;const l=(G.ranchSys&&G.ranchSys.decorObjs)||[];for(let i=0;i<l.length;i++){const d=l[i].d;n=(n*31+d.x*8191+d.z*127+(catalogue()[d.t]?.r||0))%1e9;}return l.length+':'+n+':'+Object.keys((G.ranch&&G.ranch.built)||{}).join();};
 function keep(x,z,r=0){
  if(!saved){const s=G.save.fresh()||{};saved=[...glades,...BUILDING_PLOTS.map(([x,z])=>({x,z,r:PLOT_HALF*1.2})),...(s.decor||[]).filter(d=>Number.isFinite(d.x+d.z)).map(d=>({x:d.x,z:d.z,r:(catalogue()[d.t]||{}).r||1}))];}
  return saved.some(t=>Math.hypot(t.x-x,t.z-z)<t.r+r);
 }

 /* ---- everything that can step aside, with the bodies that belong to it ---- */
 const own=(kind,x,z,extra)=>({kind,x,z,r:0,bodies:[],points:[],away:false,...extra});
 function gather(){
  const near=new Map(),cell=v=>Math.floor(v/4),put=(what,list)=>{for(const o of list){const k=cell(o.x)*100003+cell(o.z);if(!near.has(k))near.set(k,{c:[],p:[]});near.get(k)[what].push(o);}};
  put('c',W.colliders);put('p',W.forestPoints||[]);
  const at=(what,x,z,ok=()=>true)=>{const out=[];for(let i=cell(x-.2);i<=cell(x+.2);i++)for(let j=cell(z-.2);j<=cell(z+.2);j++)for(const o of near.get(i*100003+j)?.[what]||[])if(Math.hypot(o.x-x,o.z-z)<.15&&ok(o))out.push(o);return out;};
  const trunk=c=>!c.decor&&!c.building&&!c.climb&&!c.landform&&(c.r<=1.3||c.trunk);
  const S=G.photoscans||{},gone=t=>t.retiredFallsFlora||t.retiredCountrysideVista||t.retiredFerryLanding||t.hollowpeakCohort?.action==='retire',list=[];
  for(const t of S.allTrees||[]){if(t.authoredOrchard||gone(t))continue;   // an orchard tree is there to be picked
   list.push(own('tree',t.x,t.z,{t,what:'trees',strewn:!!(t.seedOwner||t.root),bodies:at('c',t.x,t.z,trunk),points:at('p',t.x,t.z)}));}
  for(const t of S.deadwood?.records||[])if(!gone(t))list.push(own('tree',t.x,t.z,{t,what:'dead',bodies:at('c',t.x,t.z,trunk)}));
  for(const t of S.forestFloor?.members||[])if(!gone(t)&&!t.hollowpeakContactRetired)list.push(own('rock',t.x,t.z,{t,what:'floor',bodies:t.collider&&W.colliders.includes(t.collider)?[t.collider]:[]}));
  for(const {mesh,x,z,collider}of rocks){if(!mesh.parent||!mesh.visible||collider&&!W.colliders.includes(collider)||W.solidWorld?.hasSurface?.(mesh))continue;list.push(own('rock',x,z,{mesh,what:'rocks',bodies:collider?[collider]:[]}));}
  for(const g of groves)if(W.colliders.includes(g.collider))list.push(own('tree',g.x,g.z,{grove:g,what:'trees',strewn:true,bodies:[g.collider],points:at('p',g.x,g.z)}));
  /* some strewn trees are cleared away while the world is made and leave their body behind: nothing to see there, but it would still stop a piece */
  const known=new Set(list.flatMap(o=>o.bodies));for(const t of S.allTrees||[])if(t.authoredOrchard||gone(t))for(const c of at('c',t.x,t.z))known.add(c);
  for(const c of W.colliders)if(!known.has(c)&&trunk(c)&&!c.trunk&&!c.precise){const points=at('p',c.x,c.z);if(points.length)list.push(own('tree',c.x,c.z,{t:{},lost:true,what:'trees',strewn:true,bodies:[c],points}));}
  for(const {x,z,collider:c}of G.floraPkg?.snagOwners||[])if(c&&!known.has(c)&&W.colliders.includes(c))list.push(own('tree',x,z,{t:{},lost:true,what:'dead',bodies:[c]}));   // the same for the dead trees
  for(const o of list){o.r=o.bodies.reduce((r,c)=>Math.max(r,c.r||0),0);for(const c of o.bodies)bodies.add(c);}
  owners=list;gatherFields(at,trunk);
 }
 /* plants and stumps drawn as rows of one mesh. The scans replace most of these; what is still shown is what is seen.
    On low and medium graphics only the first part of a row is drawn: the rest is listed too, or it would come up inside a house when the player picks high */
 function gatherFields(at,trunk){
  const have=new Set(fields.map(f=>f.mesh));
  G.scene.traverse(o=>{const n=o.isInstancedMesh&&(o.instanceMatrix.count||o.count);if(!n||!o.visible||have.has(o)||!(GROWS.test(o.name)||o.userData.treePoints))return;
   o.updateWorldMatrix(true,false);const f={mesh:o,kind:TRUNK.test(o.name)||o.userData.treePoints?'tree':/cactus/.test(o.name)?'cactus':'bush',strewn:!!o.userData.treePoints,x:new Float32Array(n),z:new Float32Array(n),away:new Map(),bodies:new Map()};
   for(let i=0;i<n;i++){o.getMatrixAt(i,m);if(Math.abs(m.determinant())<1e-9||i>=o.count&&!m.elements[12]&&!m.elements[14]){f.x[i]=NaN;continue;}m.premultiply(o.matrixWorld);f.x[i]=m.elements[12];f.z[i]=m.elements[14];
    if(at&&(f.kind==='tree'||f.kind==='cactus')){const l=at('c',f.x[i],f.z[i],trunk);if(l.length){f.bodies.set(i,l);for(const c of l)bodies.add(c);}}}
   fields.push(f);});
 }

 /* ---- stepping aside, and back ---- */
 /* Who goes and who comes is noted for each list and written into it once, at the end: looking every single trunk up in a
    list of thousands, a few hundred times, held the start up for a third of a second. The order stays as it would be. */
 const books=new Map(),book=list=>{let b=books.get(list);if(!b)books.set(list,b={in:new Set(list),changed:false});return b;};
 const take=(list,these)=>{const b=book(list);for(const o of these)if(b.in.delete(o))b.changed=true;},give=(list,these)=>{const b=book(list);for(const o of these)if(!b.in.has(o)){b.in.add(o);b.changed=true;}};
 const writeDown=()=>{for(const [list,b]of books)if(b.changed){let k=0;for(const o of b.in)list[k++]=o;list.length=k;}books.clear();};
 function refresh(){
  if(!stats.begun)return 0;
  const t0=performance.now(),before=plan;plan=groundPlan(live());key=sign();
  const changed={trees:0,dead:0,floor:0,rocks:0,rows:0},wood=new Set();let points=0;
  for(const o of owners){const away=plan.at(o.kind,o.x,o.z,o.r,o.strewn);if(away===o.away)continue;o.away=away;changed[o.what]++;
   (away?take:give)(W.colliders,o.bodies);if(o.points.length){(away?take:give)(W.forestPoints,o.points);points++;}
   if(o.mesh)o.mesh.visible=!away;else if(o.grove){foldGrove(o.grove,away);if(away)W.solidWorld.unregister(o.grove.root);else W.solidWorld.register(o.grove.root,{primitives:true});}else o.t.madeRoom=away;
   for(const {owner,part}of o.t?.hollowpeakSolidParts||[]){(away?take:give)(owner.userData.solidParts,[part]);wood.add(owner);}}
  writeDown();
  for(const root of wood){W.solidWorld.unregister(root);W.solidWorld.register(root);}
  for(const f of fields){let touched=false;
   for(let i=0;i<f.x.length;i++){if(f.x[i]!==f.x[i])continue;const away=plan.at(f.kind,f.x[i],f.z[i],.55,f.strewn),was=f.away.has(i);if(away===was)continue;
    if(away){f.mesh.getMatrixAt(i,m);f.away.set(i,m.clone());f.mesh.setMatrixAt(i,zero);}else{f.mesh.setMatrixAt(i,f.away.get(i));f.away.delete(i);}
    const l=f.bodies.get(i);if(l)(away?take:give)(W.colliders,l);touched=true;changed.rows++;}
   if(touched)f.mesh.instanceMatrix.needsUpdate=true;}
  writeDown();
  const cover=bushes(),S=G.photoscans||{};
  if(changed.trees||points){G.followCam?.invalidateTrees?.();G.scene.getObjectByName('Pasture terrain')?.material.userData.setTrees?.(W.forestPoints);}
  if(changed.trees)S.redrawTrees?.();if(changed.dead)S.deadwood?.update(true);if(changed.floor)S.forestFloor?.redraw?.();
  if(changed.rows)G.floraPkg?.dryPlantRendering?.refresh?.();
  /* the ferns and pebbles near the rider are planted again where something came or went */
  const was=new Set(before.things.map(mark)),is=new Set(plan.things.map(mark)),moved=[...before.things.filter(t=>!is.has(mark(t))),...plan.things.filter(t=>!was.has(mark(t)))].filter(t=>!t.trees);
  if(moved.length&&W.nearGroundCover?.replant){const spots=groundPlan(moved);W.nearGroundCover.replant((x,z)=>spots.at('bush',x,z)||moved.some(t=>Math.abs(t.x-x)<(t.half||t.r)+7&&Math.abs(t.z-z)<(t.half||t.r)+7));}
  for(const o of['trees','dead','floor','rocks'])stats[o]=owners.reduce((n,q)=>n+(q.what===o&&q.away?1:0),0);
  stats.rows=fields.reduce((n,f)=>n+f.away.size,0);stats.cover=[...coverAway.values()].reduce((n,l)=>n+l.length,0);stats.refreshes++;stats.ms=Math.round((performance.now()-t0)*10)/10;
  return changed.trees+changed.dead+changed.floor+changed.rocks+changed.rows+cover;
 }
 const mark=t=>t.x+','+t.z+','+(t.half||t.r);
 /* bushes: rows of the undergrowth's own list, which it draws near and far */
 function bushes(){
  const U=G.undergrowth;if(!U||!U.local)return 0;let n=0;
  for(const list of[U.records,...U.sources.flatMap(s=>s.distant?[s.fallback,s.distant]:[s.fallback])]){const away=coverAway.get(list)||[],out=[],still=[],back=[];
   for(const r of away)(plan.at('bush',r.x,r.z)?still:back).push(r);
   if(plan.things.length)for(const r of list)if(plan.at('bush',r.x,r.z))out.push(r);
   if(!out.length&&!back.length)continue;n+=out.length+back.length;
   if(out.length){const go=new Set(out);let k=0;for(const r of list)if(!go.has(r))list[k++]=r;list.length=k;}
   list.push(...back);coverAway.set(list,[...still,...out]);}
  if(n)U.local.instanceMatrix.needsUpdate=true;return n;   // the undergrowth chooses again what it draws
 }

 /* A tree that was cleared away while the world was made (beside a race track, on a road) is not there: neither is its body, nor
    the bare earth round its foot. Nobody runs into something that cannot be seen. */
 function forgetLost(){
  const seen=new Set(fields.flatMap(f=>[...f.bodies.values()].flat())),lost=owners.filter(o=>o.lost&&!o.bodies.some(c=>seen.has(c)));if(!lost.length)return;
  const c=new Set(lost.flatMap(o=>o.bodies)),p=new Set(lost.flatMap(o=>o.points)),drop=(list,these)=>{let k=0;for(const o of list)if(!these.has(o))list[k++]=o;list.length=k;};
  drop(W.colliders,c);if(W.forestPoints)drop(W.forestPoints,p);owners=owners.filter(o=>!lost.includes(o));stats.lost=lost.length;
  G.followCam?.invalidateTrees?.();G.scene.getObjectByName('Pasture terrain')?.material.userData.setTrees?.(W.forestPoints);
 }
 function begin(){if(stats.begun)return;stats.begun=true;W.colliders.push(...lent.splice(0));gather();forgetLost();refresh();}
 let wait=0;
 G.on('decorPlaced',refresh);G.on('decorRemoved',refresh);
 G.on('tick',dt=>{if(!stats.begun||(wait-=dt)>0)return;wait=.4;if(stale){stale=false;gatherFields(null,null);refresh();}else if(sign()!==key)refresh();});
 return{begin,refresh,keep,stats,yields:c=>bodies.has(c),covers:(x,z)=>plan.at('bush',x,z),grown(){stale=true;},plan:()=>plan,away:()=>owners.filter(o=>o.away),all:()=>owners};
}
