/* Feature package 'course-clear' — a clear track to ride on every event course.

   The owner rode the events and said it plainly: you cannot see where you are going, and there is
   stuff in the way. Both were true. The race and cross-country routes were drawn as straight lines
   between gates across a world planted afterwards, so the River Run started in a birch thicket with
   a stump in front of the camera, knee-high grass hid the ground and the next gate, seventy solid
   things (trees, posts, props, runs of Barleyfold's stone wall, the corner of a building) stood on
   or beside the riding line, and two desert mesas sat across the Coyote Derby.

   So every course gets a track, the way a real one is kept:
     - its riding line is mown: grass, flowers, scrub, reeds and pebbles go from a strip either side
       of it, and the streamed grass never grows back there (ranch3d.html asks window.__onCourse);
     - anything with a trunk or a body (trees, bushes, stumps, boulders, posts, props) is cleared
       from a wider strip, its collider with it, so nothing stands in the way or in front of the
       camera;
     - where a wall crosses a route, a gap is opened in it;
     - where a mesa or a building sits across a route (too big to clear), the route bends round it:
       a gate that stood inside one is moved out, and a leg that ran through one is given a turn.
   Jump, dressage and show arenas get the same clearing inside and round the ring. Everything is
   done once, when the game starts, after every package has laid out its routes.

   Owned by this package: this file, and the two window.__onCourse checks in ranch3d.html's grass
   and clutter placement. Nothing runs at import time. */
export const id='course-clear';
export function install(G){
 const THREE=G.THREE, T=G.tables, W=G.world;
 if(!THREE||!T||!W||!G.scene)return;
 const LOW=3.4, TALL=6.2, WALL=3.5, BIG=3.5;       // mown strip, cleared strip, a collider this small is cleared, bigger ones are routed round
 const stats={segments:0,instancesHidden:0,collidersCleared:0,objectsHidden:0,rerouted:[],arenas:0,startupComplete:false};
 let resolveStartup,rejectStartup;const ready=new Promise((resolve,reject)=>{resolveStartup=resolve;rejectStartup=reject;});

 /* ---------------------------------------------------------------- where the courses are ---- */
 let SEG=[], ARENA=[], grid=new Map();
 const CELL=24, key=(i,j)=>i*100003+j;
 function build(){
  SEG=[]; ARENA=[]; grid=new Map();
  for(const k in (T.RACE_ROUTES||{})){const pl=T.RACE_ROUTES[k];if(!Array.isArray(pl))continue;
   for(let i=0;i<pl.length-1;i++){const a=pl[i],b=pl[i+1];if(!a||!b)continue;SEG.push({ax:a[0],az:a[1],bx:b[0],bz:b[1],route:k});}
   /* a loop (cross country, the gauntlet) is ridden back to its start: course-engine sets its last fence on that leg. A plain
      race finishes at its last gate and nobody rides its closing leg, however short, so that leg is neither mown nor cleared
      (it used to be whenever it was under 80 m, which took trees and colliders off ground no course crosses) */
   {const a=pl[pl.length-1],b=pl[0],xcUse=(T.EVENTS3||[]).some(ev=>ev&&ev.route===k&&(ev.xc&&!ev.plan||ev.gauntlet||ev.kind==='gauntlet'));if(a&&b&&pl.length>2&&xcUse)SEG.push({ax:a[0],az:a[1],bx:b[0],bz:b[1],route:k,closing:true});}
   /* the start box: the riders line up a few lengths back from the first gate and the camera sits behind them, so the
      track is mown back through there too */
   if(pl.length>1&&pl[0]&&pl[1]){const a=pl[0],b=pl[1],dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz)||1;SEG.push({ax:a[0]-dx/L*14,az:a[1]-dz/L*14,bx:a[0],bz:a[1],route:k,runIn:true});}}
  /* tracks that somebody of the valley rides every day (W.riddenTracks): mown and cleared like a course, but no event goes there */
  for(const pl of W.riddenTracks||[])for(let i=0;i<pl.length-1;i++)SEG.push({ax:pl[i][0],az:pl[i][1],bx:pl[i+1][0],bz:pl[i+1][1],route:'ridden'});
  const seen=new Set();
  for(const ev of (T.EVENTS3||[])){if(!ev||ev.race||ev.xc||ev.gauntlet)continue;const at=ev.at||[2,1],k=Math.round(at[0])+','+Math.round(at[1]);if(seen.has(k))continue;seen.add(k);ARENA.push({x:at[0],z:at[1],A:21,B:16.5,town:!!ev.at&&Math.hypot(at[0]-2,at[1]-1)>30});}
  for(const s of SEG){const pad=TALL+2;const i0=Math.floor((Math.min(s.ax,s.bx)-pad)/CELL),i1=Math.floor((Math.max(s.ax,s.bx)+pad)/CELL),j0=Math.floor((Math.min(s.az,s.bz)-pad)/CELL),j1=Math.floor((Math.max(s.az,s.bz)+pad)/CELL);
   for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const q=key(i,j);let a=grid.get(q);if(!a)grid.set(q,a=[]);a.push(s);}}
  stats.segments=SEG.length; stats.arenas=ARENA.length;
 }
 function segDist(s,x,z){const dx=s.bx-s.ax,dz=s.bz-s.az,l2=dx*dx+dz*dz||1e-6;let t=((x-s.ax)*dx+(z-s.az)*dz)/l2;t=t<0?0:t>1?1:t;return Math.hypot(s.ax+dx*t-x,s.az+dz*t-z);}
 /* distance from a point to the nearest course: a riding line, or the inside of an arena ring */
 function courseDist(x,z){
  let best=1e9; const a=grid.get(key(Math.floor(x/CELL),Math.floor(z/CELL)));
  if(a)for(const s of a){const d=segDist(s,x,z);if(d<best)best=d;}
  for(const r of ARENA){const u=(x-r.x)/r.A,v=(z-r.z)/r.B,e=Math.hypot(u,v);if(e<1)return 0;const d=(e-1)*Math.min(r.A,r.B);if(d<best)best=d;}
  return best;
 }
 build();
 window.__onCourse=(x,z,w)=>courseDist(x,z)<w;

 /* ---------------------------------------------------------------- what stands on a course ----
    A collider on a riding line is cleared only when what stands there can be named: a tree or bush
    (an instanced plant with a trunk, or a mesh called pine, birch, stump, boulder...), a run of wall,
    or a rock that carries no treasure. Anything else there (a barn, a fence, a house, a stand) keeps
    its collider, and the route is bent round it instead. */
 const VEG=/pine|tree|birch|oak|willow|stump|log|bush|shrub|hedge|boulder|geology|rock|stone|scrub|juniper|cactus|palm|reed|flora|copse|trunk|canopy|foliage|leaf/i;
 const KEEP_NAME=/course|guide|chevron|marker|gate|jump|fence|rail|arena|stand|sign|horse|rider|bridle|saddle|npc|folk|house|barn|cottage|stable|build|bridge|treasure|shoe|glint|door|shop|store|inn|lodge|cabin|farm|mill|well|tent/i;
 const nameChain=o=>{let s='';for(let e=o;e&&e!==G.scene;e=e.parent)s+=(e.name||'')+'|';return s;};
 const onCharacter=o=>{for(let e=o;e&&e!==G.scene;e=e.parent){if(e.isBone||e.isSkinnedMesh)return true;if(/rider|hair|horse|mane|tail|pet|foal/i.test(e.name||''))return true;}return false;};
 const _m=new THREE.Matrix4(), _p=new THREE.Vector3(), _z=new THREE.Matrix4().makeScale(0,0,0);
 // Soft cover can be mown but cannot identify the solid owner of a collider.
 // Its render radius changes with leaf art and scaling, never physical ownership.
 const SOLID_PLANT=/pine|tree|birch|oak|willow|stump|log|bush|shrub|hedge|boulder|geology|rock|stone|scrub|juniper|cactus|palm|copse|trunk|canopy|foliage|leaf/i;
 const SEED_WOOD_SPECIES=new Set(['oak','birch','blossom','pine','snowpine']);
 const SOFT_COVER=/grass|flower|lupin|turf|reed|bulrush|fern|petal|tuft|brack|flora_(?:sage|scrub|mush|moss)/i;
 const fineCover=o=>{for(let e=o;e&&e!==G.scene;e=e.parent)if(e.userData?.fineGroundCover)return true;return false;};
 const instances=[];   // [{o,i,x,z,R,canOwnCollider}] for everything instanced, gathered once
 const PLOT=4,rooted=new Map();   // those that can own a collider, by where they stand: a collider asks its own corner of the valley, not every plant there is
 const plantsAt=(x,z,r,least)=>{
  if(!rooted.size)for(const it of instances)if(it.canOwnCollider){const q=key(Math.floor(it.x/PLOT),Math.floor(it.z/PLOT)),a=rooted.get(q);if(a)a.push(it);else rooted.set(q,[it]);}
  const far=Math.max(0.9,r+0.4),out=[],i1=Math.floor((x+far)/PLOT),j1=Math.floor((z+far)/PLOT);
  for(let i=Math.floor((x-far)/PLOT);i<=i1;i++)for(let j=Math.floor((z-far)/PLOT);j<=j1;j++){const a=rooted.get(key(i,j));if(a)for(const it of a)if(it.R>=least&&Math.hypot(it.x-x,it.z-z)<far)out.push(it);}
  return out;
 };
 function gatherInstances(){
  instances.length=0; G.scene.updateMatrixWorld(true);
  G.scene.traverse(o=>{
   if(!o.isInstancedMesh||!o.count||!o.geometry||!o.visible)return;
   // Arena and pasture rails: once batched, a 25 m board counted as a plant with a
   // 12 m canopy and was cleared, leaving posts without rails round every paddock.
   if(o.userData.fixedPaintedBoards)return;
   const nm=nameChain(o); if(/course|guide|chevron|marker|rain|firefl|mist|mote|drop|shoe|glint|cloud|bird|lil/i.test(nm)||onCharacter(o))return;
   if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();
   const gr=(o.geometry.boundingSphere&&o.geometry.boundingSphere.radius)||0.5, ws=o.matrixWorld.getMaxScaleOnAxis()||1;
   // Original seed wood is intentionally unnamed; its explicit species/layer
   // metadata identifies the solid owner without using decorative leaf radius.
   const seedWood=o.userData.treeLayer==='wood'&&Array.isArray(o.userData.treePoints)&&SEED_WOOD_SPECIES.has(o.userData.treeSpecies);
   const canOwnCollider=(seedWood||SOLID_PLANT.test(nm))&&!SOFT_COVER.test(nm)&&!fineCover(o);
   for(let i=0;i<o.count;i++){
    o.getMatrixAt(i,_m); const e=_m.elements,sx=Math.hypot(e[0],e[1],e[2]),sc=Math.max(_m.determinant()<0?-sx:sx,Math.hypot(e[4],e[5],e[6]),Math.hypot(e[8],e[9],e[10])); if(sc<1e-4)continue;
    _p.set(e[12],e[13],e[14]).applyMatrix4(o.matrixWorld); instances.push({o,i,x:_p.x,z:_p.z,R:gr*sc*ws,canOwnCollider});
   }
  });
 }
 const dirty=new Set();
 const hideInst=it=>{it.o.setMatrixAt(it.i,_z);dirty.add(it.o);it.R=-1;stats.instancesHidden++;};
 const lineDist=(x,z)=>{let best=1e9;const a=grid.get(key(Math.floor(x/CELL),Math.floor(z/CELL)));if(a)for(const sg of a){const d=segDist(sg,x,z);if(d<best)best=d;}return best;};
 /* inside a town arena's ring (with a metre to spare, and the collider's own radius): a jump course is laid
    all round it, so a cactus or a tree standing in there is in the way wherever the fences go */
 const inTownArena=(x,z,r)=>ARENA.some(a=>a.town&&((x-a.x)/(a.A+1+r))**2+((z-a.z)/(a.B+1+r))**2<1);
 /* the way in, under the sign on the ring's north side: a tree there would shut the gate, even one that leans on a post */
 const inApproach=(x,z,r)=>ARENA.some(a=>a.town&&Math.abs(x-a.x)<4.2+r&&z<a.z-10&&z>a.z-28);
 let treasureSpots=[]; try{treasureSpots=(G.treasures&&G.treasures.spots&&G.treasures.spots())||[];}catch(e){}
 const box=new THREE.Box3(), ctr=new THREE.Vector3(), size=new THREE.Vector3();
 /* The ranch as one list, in the order a walk through the scene meets it: how deep a thing hangs, where it stands, what it
    is called, and where its own parts end (so that a hidden thing is passed over with all that belongs to it). Written
    once for each clearing: nothing moves while it is going on. Four questions are asked of it for every collider, and a walk
    through the whole scene for each of them took a second of every start. */
 let standing=null;
 const OUT_ALL=1,OUT_INST=2,OUT_SOFT=4,BODY=8;   // why a walk does not go on into a thing; whether it has a body of its own to ask about
 function theList(){
  if(standing)return standing;standing=[];
  const write=(o,depth,nm)=>{
   if(depth>5)return;const M=o.matrixWorld.elements;
   const e={o,depth,x:M[12],z:M[14],nm,end:0,is:(o.isSprite||o.isLight||o.isCamera||o.isBone?OUT_ALL:0)|(o.isInstancedMesh?OUT_INST:0)|(o.isInstancedMesh||o.isSkinnedMesh||fineCover(o)||SOFT_COVER.test(nm)?OUT_SOFT:0)|(depth>0&&(o.isMesh||o.isGroup)?BODY:0)};
   standing.push(e);if(o.children)for(const ch of o.children)write(ch,depth+1,(ch.name||'')+'|'+nm);e.end=standing.length;
  };
  write(G.scene,0,'');return standing;
 }
 /* goes through all that stands within `reach` of a spot; `not`: what it does not go into; `see` ends the walk with true */
 function among(x,z,reach,deep,not,see){
  const L=theList();
  for(let i=0;i<L.length;){const e=L[i];if(e.depth>deep||e.is&not||!e.o.visible){i=e.end;continue;}
   if(e.is&BODY){const dx=e.x-x,dz=e.z-z;if(dx<reach&&dx>-reach&&dz<reach&&dz>-reach&&Math.hypot(dx,dz)<reach&&see(e))return true;}
   i++;}
  return false;
 }
 function objectsNear(x,z,rad){
  const out=[];
  among(x,z,rad+14,4,OUT_ALL|OUT_SOFT,({o,nm})=>{
   box.setFromObject(o); if(!box.isEmpty()){box.getCenter(ctr);box.getSize(size);
    if(Math.hypot(ctr.x-x,ctr.z-z)<Math.max(0.9,rad)&&size.y>0.3&&Math.max(size.x,size.z)<Math.max(9,rad*5))out.push({o,w:Math.max(size.x,size.z),h:size.y,nm});}
  });
  return out;
 }
 /* is something built (a barn, a stall, a stand, a fence, a house...) standing on this spot? */
 function builtNear(x,z,r){
  return among(x,z,r+14,5,OUT_ALL|OUT_INST,({o})=>{
   if(!o.name||!KEEP_NAME.test(o.name)||/fence|rail|sign|gate|jump/i.test(o.name))return false;
   box.setFromObject(o);if(box.isEmpty())return false;box.getCenter(ctr);box.getSize(size);
   const hx=size.x/2+r+0.6, hz=size.z/2+r+0.6; return Math.abs(ctr.x-x)<hx&&Math.abs(ctr.z-z)<hz;
  });
 }
 /* a run of wall is a segment and the cap laid on it: both go, or neither */
 function wallPieces(x,z){
  const out=[];
  among(x,z,0.6,4,OUT_INST,({o,nm})=>{if(!o.isMesh||KEEP_NAME.test(nm))return;box.setFromObject(o);box.getSize(size);const w=Math.max(size.x,size.z);if(w>3&&w<8)out.push({o,nm});});
  return out;
 }
 /* is a piece of something bigger standing on this spot, too big for objectsNear to list: a landmark's merged mesh (the
    Chalk Mare's viewing stone and its bench), a merged prop? The ground, water, roads and the course's own markings do
    not count. */
 const FLAT_NAME=/terrain|ground|water|road|river|grass|sky|path|track|surface|mist|cloud|course|guide|chevron/i;
 function solidOver(x,z){
  return among(x,z,40,5,OUT_ALL,({o,nm})=>{
   if(!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||FLAT_NAME.test(nm))return false;
   box.setFromObject(o);if(box.isEmpty())return false;box.getSize(size);
   return Math.max(size.x,size.z)<60&&size.y>0.4&&x>box.min.x&&x<box.max.x&&z>box.min.z&&z<box.max.z;
  });
 }
 const blockers=[];   // what stays and is ridden round
 /* Ground another package has asked to be kept clear of trees (world-vistas' Chalk Mare mound and its viewing stone, which
    are sited on fixed ground and so may stand where a random tree grew): a tree there is taken, trunk and collider, the
    same way as on a riding line. Only tree-sized colliders (the scatter's r 0.8) go; anything bigger stays. */
 const zones=()=>((G.vistas&&G.vistas.clearZones)||[]);
 const inZone=(x,z)=>{for(const f of zones()){try{if(f(x,z))return true;}catch(e){}}return false;};
 function clearColliders(){
  for(let i=W.colliders.length-1;i>=0;i--){
   const c=W.colliders[i]; if(!c||c.keep||c.landform||c.r>=40)continue;   // landform: a mesa or the falls' rock face, never cleared (reroute rides round those)
   if(c.r<=1.0&&(inZone(c.x,c.z)||inApproach(c.x,c.z,c.r))){const pl=plantsAt(c.x,c.z,c.r,0.9);if(pl.length){pl.forEach(hideInst);W.colliders.splice(i,1);stats.collidersCleared++;stats.zoneCleared=(stats.zoneCleared||0)+1;continue;}}   // only with its tree: a visible bush keeps its body
   let d=lineDist(c.x,c.z);
   /* a desert cactus from ranch3d.html's own planting says so on its collider; its model loads later, so it is taken
      here by the tag, and the model is laid without it when it arrives (or hidden now if it already has) */
   if(c.plant&&(d<c.r+2.4||inTownArena(c.x,c.z,c.r))){plantsAt(c.x,c.z,c.r,0.45).forEach(hideInst);W.colliders.splice(i,1);stats.collidersCleared++;if(d>=c.r+2.4)stats.arenaCleared=(stats.arenaCleared||0)+1;continue;}
   /* off the lines, a town arena's ring: only what grows or lies there (a plant, a tree or bush, a cactus, a loose
      rock) goes; anything built, or anything in a ring that is somebody's, stays */
   if(d>=c.r+2.4){
    if(c.r>=BIG||!inTownArena(c.x,c.z,c.r)||builtNear(c.x,c.z,c.r))continue;
    const took=()=>{W.colliders.splice(i,1);stats.collidersCleared++;stats.arenaCleared=(stats.arenaCleared||0)+1;};
    const plants=plantsAt(c.x,c.z,c.r,0.9);
    if(plants.length){plants.forEach(hideInst);took();continue;}
    if(c.climb&&treasureSpots.some(t=>Math.hypot(t.x-c.x,t.z-c.z)<c.r+1))continue;
    const objs=objectsNear(c.x,c.z,c.r), keep=objs.some(k=>KEEP_NAME.test(k.nm)), veg=objs.filter(k=>VEG.test(k.nm)&&!KEEP_NAME.test(k.nm));
    const nameless=c.r<1.7&&!keep&&(objs.length||!solidOver(c.x,c.z));   // a sapling, a cactus, a stone: smaller than anything built
    if((veg.length&&!keep)||nameless||(c.climb&&!keep)){for(const k of (nameless||c.climb?objs:veg))if(k.o.visible){k.o.visible=false;stats.objectsHidden++;}
     if(c.climb&&W.climbables){for(let j=W.climbables.length-1;j>=0;j--){const cl=W.climbables[j];if(cl&&Math.hypot(cl.x-c.x,cl.z-c.z)<0.5)W.climbables.splice(j,1);}}
     took();continue;}
    continue;
   }
   if(c.r>=BIG){continue;}
   /* anything built standing here keeps its collider, whatever grows round it */
   if(builtNear(c.x,c.z,c.r)){if(d<c.r+0.9){blockers.push(c);(stats.blockers=stats.blockers||[]).push({x:+c.x.toFixed(1),z:+c.z.toFixed(1),r:+c.r.toFixed(2),names:['(built)']});}continue;}
   /* a plant with a trunk, instanced (grass and flowers round a collider do not make it a plant) */
   const plants=plantsAt(c.x,c.z,c.r,0.9);
   if(plants.length){plants.forEach(hideInst);W.colliders.splice(i,1);stats.collidersCleared++;continue;}
   /* a rock: cleared unless a golden horseshoe sits on it (then it is ridden round) */
   if(c.climb){
    if(treasureSpots.some(t=>Math.hypot(t.x-c.x,t.z-c.z)<c.r+1)){if(d<c.r+0.8)blockers.push(c);continue;}
    const objs=objectsNear(c.x,c.z,c.r); const rock=objs.filter(k=>!KEEP_NAME.test(k.nm));
    rock.forEach(k=>{k.o.visible=false;stats.objectsHidden++;});
    if(W.climbables){for(let j=W.climbables.length-1;j>=0;j--){const cl=W.climbables[j];if(cl&&Math.hypot(cl.x-c.x,cl.z-c.z)<0.5)W.climbables.splice(j,1);}}
    W.colliders.splice(i,1); stats.collidersCleared++; continue;
   }
   /* a named plant or a run of wall, as a plain mesh */
   const objs=objectsNear(c.x,c.z,c.r);
   const veg=objs.filter(k=>VEG.test(k.nm)&&!KEEP_NAME.test(k.nm));
   const wall=Math.abs(c.r-3)<0.15?wallPieces(c.x,c.z):[];
   if(veg.length||wall.length){for(const k of veg.concat(wall)){k.o.visible=false;stats.objectsHidden++;}W.colliders.splice(i,1);stats.collidersCleared++;continue;}
   /* something small and nameless (a tree, a post, a prop: none of the game's buildings is this small) is cleared too;
      only something built is left standing. This keeps the routes the same on every load: the small things are
      planted at random, the buildings are not, and only the buildings bend a route. */
   /* ...unless nothing listed stands there but a piece of something bigger does: a landmark's merged stone and bench.
      Taking that collider alone left the stone standing and let a horse ride through it, so it stays and is ridden
      round. (Instanced props, a cart or a woodpile, go: the mowing below takes their pieces off the track.) */
   if(c.r<1.7&&!objs.some(k=>KEEP_NAME.test(k.nm))&&(objs.length||!solidOver(c.x,c.z))){for(const k of objs){k.o.visible=false;stats.objectsHidden++;}W.colliders.splice(i,1);stats.collidersCleared++;continue;}
   /* something built: it stays, and the line goes round it if it is actually in the way */
   if(d<c.r+0.9){blockers.push(c);(stats.blockers=stats.blockers||[]).push({x:+c.x.toFixed(1),z:+c.z.toFixed(1),r:+c.r.toFixed(2),names:objs.map(k=>k.nm.slice(0,60)).slice(0,4)});}
  }
 }

 /* ---------------------------------------------------------------- routes round what stays ---- */
 /* Only the great fixed landforms (the canyon's mesas, seeded and tagged landform where they are placed) bend a route.
    Buildings are placed by a search for clear ground that depends on what happened to be planted nearby, so a building can stand a metre or two differently from one load to the next; a
    route bent round one would differ between players, and so would every time on its leaderboard. A building beside a
    line stays a thing to ride round. */
 /* water a horse would have to swim: the river's channel and Loon Lake (the same depth horse-roster swims at) */
 const wet=(x,z)=>{if(W.loonLake?W.loonLake.containsWater(x,z,.5):Math.hypot(x-20,z-16)<5)return true;try{if(Math.abs(z-W.riverZ(x))<9){const th=W.terrainH(x,z);return W.groundH(x,z)<=th+0.3&&W.riverLevel(x)-th>0.25;}}catch(e){}return false;};
 function reroute(){
  const big=W.colliders.filter(c=>c&&c.landform);
  for(const k in T.RACE_ROUTES){
   const pl=T.RACE_ROUTES[k]; if(!Array.isArray(pl)||pl.length<2)continue;
   let changed=false;
   const loop=pl.length>2&&(T.EVENTS3||[]).some(ev=>ev&&ev.route===k&&(ev.xc&&!ev.plan||ev.gauntlet||ev.kind==='gauntlet'));
   /* a gate standing inside something is moved out to clear ground (not into the river) */
   for(const p of pl){for(const c of big){const dd=Math.hypot(p[0]-c.x,p[1]-c.z),need=c.r+(c.r>=BIG?5:2.5);if(dd<need){const ux=dd>0.01?(p[0]-c.x)/dd:1,uz=dd>0.01?(p[1]-c.z)/dd:0,nx=+(c.x+ux*need).toFixed(1),nz=+(c.z+uz*need).toFixed(1);if(wet(nx,nz))continue;p[0]=nx;p[1]=nz;changed=true;}}}
   /* a leg that runs through something gets a turn beside it; the leg into the new turn is checked again
      (it can clip a neighbouring mesa), and a loop's closing leg, where cross country sets its last fence,
      is checked too */
   for(let i=0;i<(loop?pl.length:pl.length-1)&&pl.length<40;i++){
    const a=pl[i],b=pl[(i+1)%pl.length];
    for(const c of big){
     const sg={ax:a[0],az:a[1],bx:b[0],bz:b[1]}, dd=segDist(sg,c.x,c.z), clr=c.r>=BIG?2.5:0.9;
     if(dd>=c.r+clr)continue;
     const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz)||1,nx=-dz/L,nz=dx/L;
     const tt=((c.x-a[0])*dx+(c.z-a[1])*dz)/(L*L); if(tt<=0.02||tt>=0.98)continue;
     const px=a[0]+dx*tt,pz=a[1]+dz*tt, side=((c.x-px)*nx+(c.z-pz)*nz)>0?-1:1, off=c.r+(c.r>=BIG?6.5:3);
     const q=[+(c.x+nx*side*off).toFixed(1),+(c.z+nz*side*off).toFixed(1)];
     if(Math.hypot(q[0]-a[0],q[1]-a[1])<2||Math.hypot(q[0]-b[0],q[1]-b[1])<2)continue;
     if(big.some(o=>o!==c&&Math.hypot(q[0]-o.x,q[1]-o.z)<o.r+2)||wet(q[0],q[1]))continue;   // no clear, dry side: leave it rather than make it worse
     pl.splice(i+1,0,q); changed=true; i--; break;
    }
   }
   if(changed&&!stats.rerouted.includes(k))stats.rerouted.push(k);
  }
 }

 /* ---------------------------------------------------------------- the mown strip -------------- */
 function mow(){
  const zs=zones().length;
  for(const it of instances){
   if(it.R<0)continue;
   const d=courseDist(it.x,it.z);
   if(d<(it.R>=0.9?TALL+Math.min(it.R,4)*0.5:LOW))hideInst(it);
   else if(zs&&it.R>=0.9&&inZone(it.x,it.z))hideInst(it);
  }
  for(const o of dirty)o.instanceMatrix.needsUpdate=true; dirty.clear();
  instances.length=0; rooted.clear(); standing=null;   // asked anew for the next clearing
 }
 function clear(routes){
  const boulderContact=G.photoscans?.snowpeakBoulderContact;
  boulderContact?.beforeCourseClear?.();
  try{
  const t0=performance.now(),submission=W.grassSubmission||W.nearGroundCover?.submission;
  submission?.restoreAll();
  // Detailed field walls keep legacy proxies for this pass's established clearing rules.
  const fieldWalls=G.worldPaths?.fieldWallArt;fieldWalls?.beforeCourseClear?.();
  rooted.clear(); standing=null;
  try{gatherInstances();}catch(e){console.error('course-clear gather',e);}
  try{clearColliders();}catch(e){console.error('course-clear colliders',e);}
  /* routes are only bent at install: by boot other packages have measured them (events2-ladder sets each race's time allowed
     from its length), and a route that changed after that would advertise the wrong clock */
  try{if(routes&&W.colliders.some(c=>c&&c.landform)){reroute();build();}}catch(e){console.error('course-clear reroute',e);}
  try{mow();}catch(e){console.error('course-clear mow',e);}
  fieldWalls?.afterCourseClear?.();
  submission?.captureAll();W.nearGroundCover?.invalidate?.();W.courseTurf?.invalidate?.();
  stats.ms=Math.round(performance.now()-t0);
  }finally{try{boulderContact?.afterCourseClear?.();}finally{G.photoscans?.treeCardRendering?.refresh();G.floraPkg?.dryPlantRendering?.refresh();G.worldPkg?.fixedFenceRendering?.refresh();G.worldPaths?.stoneRenderView?.refresh();G.world.nearGroundCover?.meadowDistance?.renderView?.refresh();G.world.nearGroundCover?.groundStoneRenderView?.refresh();}}
 }
 clear(true);
 /* routes added late, and anything planted after install, get the same treatment when the game boots */
 let routesKey=JSON.stringify(Object.keys(T.RACE_ROUTES||{}));
 G.on('boot',()=>setTimeout(()=>{
  try{const k=JSON.stringify(Object.keys(T.RACE_ROUTES||{}));if(k!==routesKey){routesKey=k;build();}blockers.length=0;clear(false);stats.startupComplete=true;resolveStartup(stats);}
  catch(error){stats.startupError=String(error?.message||error);rejectStartup(error);console.error('course-clear startup',error);}
 },400));

 G.on('state',o=>{o.courseClear={segments:stats.segments,arenas:stats.arenas,instancesHidden:stats.instancesHidden,collidersCleared:stats.collidersCleared,arenaCleared:stats.arenaCleared||0,objectsHidden:stats.objectsHidden,rerouted:stats.rerouted.slice(),ms:stats.ms,blockers:stats.blockers||[],zoneCleared:stats.zoneCleared||0};});
 G.courseClear={courseDist,stats,ready,rebuild:()=>{build();clear();}};
}
