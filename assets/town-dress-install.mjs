// Puts the towns' walls, rails, corrals and sanded arenas (town-dress.mjs) where the plain boxes stand. The boxes keep every
// contact: they only leave the picture (layer mask 0, as world-fence-render-batch.mjs did). All pieces are made before any is swapped.
import {LANE_THINGS} from './lane-things.mjs?v=phone-memory-1';
import {readFence,paddockFence,corral,arenaFloor,arenaSand,wallRuns,wallStretch,laneWall,wallPier,joinGeometries,copeInto,pierCap,gateArch,pile,wallMaterial,loadTowns,looseInto,TOWN_DRESS} from './town-dress.mjs?v=phone-memory-1';
import {dressArenaFooting} from './ground-realism.mjs?v=snow-light-1';
const CHUNK=24.4;
export async function installTowns(G,{records=[],wallGroup=null,gates=[],arenas=[],sanctuaries=[],anisotropy=4,load}={}){
 const T=G.THREE,W=G.world,scene=G.scene||W.scene,state={status:'waiting',profile:TOWN_DRESS.profile,meshes:[],triangles:0,errors:[],dispose};
 let timber=null,home=null,realism=null,masonry=null;scene.traverse(o=>{for(const m of Array.isArray(o.material)?o.material:[o.material]){if(!m)continue;if(m.name==='Landmark | stone, timber and steel')timber=timber||m;if(m.userData?.groundRealism)realism=m.userData.groundRealism;}if(o.name==='Meadowlark | groomed riding footing')home=o.material;});
 if(!timber)throw Error('The lookouts have no stone and timber to lend');
 const art=await loadTowns(T,{anisotropy:Math.min(8,anisotropy||4),load}),made=[],hide=[],dead=[],keepRandom=Math.random;let seed=20261225;
 // Three.js draws random numbers for every new object; the world's own stream must not notice.
 Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const put=(geometry,material,name,parent,at=null)=>{const m=new T.Mesh(geometry,material);m.name=name;m.castShadow=m.receiveShadow=true;m.userData.collisionIgnore=true;m.userData.townDress=true;if(at)m.position.copy(at);m.updateMatrix();made.push([m,parent]);state.triangles+=(geometry.index?geometry.index.count:geometry.attributes.position.count)/3;return m;};
 const part=(what,f)=>{const n=made.length,h=hide.length;try{f();}catch(error){made.length=n;hide.length=h;state.errors.push(what+': '+error.message);console.warn('town dress: '+what,error);}};
 try{
  masonry=wallMaterial(T,{map:art.wall,normalMap:art.wallLie});dead.push(masonry);
  if(wallGroup&&records.length)part('Barleyfold wall',()=>{
   const ground=W.groundH,material=masonry;
   for(const[i,r]of wallRuns(records).entries()){const n=Math.max(1,Math.round(r.length/CHUNK)),piers=[];if(r.freeA)piers.push([r.a,-1]);if(r.freeB)piers.push([r.b,1]);
    for(let k=0;k<n;k++){
     const q=wallStretch(T,r,{from:r.length*k/n,to:r.length*(k+1)/n,ground}),list=[q.geometry],p=pile(T);copeInto(T,p,q.cope);
     for(const[at,s]of piers)if(s<0?k===0:k===n-1){const x=at[0]-r.dir[0]*s*.40,z=at[1]-r.dir[1]*s*.40;list.push(wallPier(T,{x,z,dir:r.dir,ground}));pierCap(T,p,{x,z,dir:r.dir,y:ground(x,z)+2.62});}
     put(joinGeometries(T,list),material,`Barleyfold | dry-stone wall ${i}.${k}`,scene);put(p.geometry(),timber,`Barleyfold | cope stones ${i}.${k}`,scene);
    }}
   const p=pile(T);for(const g of gates){const a=gateArch(T,p,{x:g.x,z:g.z,dir:g.dir,ground});if(g.sign){g.sign.position.y=a.signY;g.signY=a.signY;}}
   if(p.pieces)put(p.geometry(),timber,'Barleyfold | gate arches',scene);
   for(const r of records)hide.push(r.body,r.cap);
  });
  for(const a of arenas)part('arena '+a.id,()=>{
   const g=a.root,ground=(x,z)=>W.groundH(g.position.x+x,g.position.z+z)-g.position.y,p=paddockFence(T,readFence(T,a.sources),{ground});
   put(p.geometry(),timber,'Town arena | white rails | '+a.id,g);for(const m of a.sources)hide.push(m);
   if(home&&realism){const m=arenaSand(T,home,{x:g.position.x,z:g.position.z,A:a.A-.12,B:a.B-.12,name:a.id,tint:a.id==='coyote'?'#cfa273':'#c6ae88',dress:q=>{W.arrivalArt.enhanceArenaMaterial(q);dressArenaFooting(q,realism.uniforms);}}),f=put(arenaFloor(T,{A:a.A-.12,B:a.B-.12,ground}),m,'Town arena | groomed riding footing | '+a.id,g);f.castShadow=false;f.renderOrder=1;dead.push(m);}
  });
  for(const s of sanctuaries)if(s.fence)part('sanctuary '+s.id,()=>{
   const g=s.fence.root,ground=(x,z)=>W.groundH(g.position.x+x,g.position.z+z)-g.position.y,p=corral(T,readFence(T,s.fence.sources),{ground,troughAt:s.fence.troughAt,cribAt:s.fence.cribAt});
   put(p.geometry(),timber,'Sanctuary | larch corral | '+s.id,g);for(const m of[...s.fence.sources,...s.fence.plain])hide.push(m);
   const hay=W.ranchBuilderArt?.create?.('haybale');if(hay){const[x,z]=s.fence.cribAt;hay.position.set(x,ground(x,z),z);hay.scale.multiplyScalar(.92);hay.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;o.userData.collisionIgnore=true;}});made.push([hay,g]);}
  });
  const Q=G.quartersPkg;for(const[i,l]of(Q?.loose||[]).entries())if(l.mesh)part('Ochre Reach '+l.kind,()=>{
   const x=l.mesh.boundingSphere.center.x,z=l.mesh.boundingSphere.center.z,p=pile(T),mid=new T.Vector3(x,0,z);looseInto(T,p,l.kind,l.items.map(o=>({...o,x:o.x-x,z:o.z-z})));
   const m=put(p.geometry(),timber,`Ochre Reach | ${l.kind==='stone'?'red sandstone rubble':'washed-up driftwood'} ${i}`,scene,mid);m.castShadow=l.kind!=='stone'||l.mesh.castShadow;Q.fade?.(m,x,z,l.far+l.mesh.boundingSphere.radius);hide.push(l.mesh);
  });
  let clay=0;scene.traverse(o=>{for(const m of Array.isArray(o.material)?o.material:[o.material])if(m&&/sunbaked adobe/.test(m.name)&&m.map!==art.adobe){m.map=art.adobe;m.normalMap=art.adobeLie;clay++;}});state.clay=clay;
 }finally{Math.random=keepRandom;}
 for(const[m,parent]of made)parent.add(m);
 state.hidden=hide.filter(Boolean).map(m=>[m,m.layers.mask]);for(const[m]of state.hidden)m.layers.mask=0;
 state.meshes=made.map(q=>q[0]);state.art=art;state.masonry=masonry;state.timber=timber;state.status='ready';
 function dispose(){for(const m of state.meshes){m.removeFromParent();if(m.userData.townDress)m.geometry.dispose();}for(const[m,l]of state.hidden||[])m.layers.mask=l;for(const m of dead)m.dispose();state.status='disposed';}
 return state;
}

/** The low walls beside the lanes and what people left there: same places, same jumps, the farm wall's stone. They come after the roadside is finished, one
 * stretch at a time with the game running in between, and take over from the old ones all at once. */
export async function installLaneWalls(G,town,{pause=()=>new Promise(done=>setTimeout(done,24))}={}){
 const roads=G.worldPaths,lane=roads?.fieldWallArt,T=G.THREE,scene=G.scene||G.world.scene;if(!lane?.mesh||!town?.masonry)return null;
 const runs=[],cells=new Map(),state={status:'waiting',runs:0,things:0,meshes:[],longest:0},cellAt=(x,z)=>{const key=Math.round(x/90)+','+Math.round(z/90);if(!cells.has(key))cells.set(key,{walls:[],p:pile(T)});return cells.get(key);};
 for(const u of lane.units)if(u.visible){const r=runs.find(r=>{const l=r[r.length-1];return Math.hypot(l.x-u.x,l.z-u.z)<1.6;});if(r)r.push(u);else runs.push([u]);}
 const slice=f=>{const t=performance.now(),keep=Math.random;let seed=20261226;Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};try{return f();}finally{Math.random=keep;state.longest=Math.max(state.longest,performance.now()-t);}};
 for(const r of runs){await pause();slice(()=>{
  const a=r[0],b=r[r.length-1],e=a.halfLength,way=(p,q,u)=>p===q?1:Math.sign((q.x-p.x)*u.tx+(q.z-p.z)*u.tz)||1,s=way(a,r[1]||a,a),t=way(r[r.length-2]||b,b,b);
  const w=laneWall(T,[[a.x-a.tx*e*s,a.z-a.tz*e*s],...r.map(u=>[u.x,u.z]),[b.x+b.tx*e*t,b.z+b.tz*e*t]],{ground:G.world.groundH}),c=cellAt(a.x,a.z);
  c.walls.push(w.geometry);copeInto(T,c.p,w.cope);});}
 // Carts, barrels, firewood… wherever the course left the old plain pieces standing.
 const plain=roads.renderedBatches||{},m4=new T.Matrix4(),gone=[],rowsOf=t=>['box','cyl','stone'].flatMap(k=>Array.from({length:t.to[k]-t.from[k]},(_,i)=>[plain[k],t.from[k]+i]));
 for(const t of roads.traceSpots||[]){const make=LANE_THINGS[t.kind],rows=rowsOf(t);if(!make||!rows.every(([b,i])=>{if(!b)return false;b.getMatrixAt(i,m4);return Math.abs(m4.determinant())>1e-9;}))continue;
  await pause();slice(()=>make(T,cellAt(t.x,t.z).p,{...t,ground:G.world.groundH}));gone.push(...rows);state.things++;}
 let i=0;for(const c of cells.values()){await pause();slice(()=>{for(const[g,m,n]of[[c.walls.length&&joinGeometries(T,c.walls),town.masonry,'dry-stone wall'],[c.p.geometry(),town.timber,'cope stones and lane things']]){if(!g)continue;const o=new T.Mesh(g,m);o.name=`Lane | ${n} ${i}`;o.castShadow=o.receiveShadow=true;o.userData.collisionIgnore=o.userData.townDress=true;state.meshes.push(o);}i++;});}
 for(const m of state.meshes)scene.add(m);lane.mesh.layers.mask=0;m4.makeScale(0,0,0);for(const[b,i]of gone)b.setMatrixAt(i,m4);for(const b of new Set(gone.map(q=>q[0])))b.instanceMatrix.needsUpdate=true;if(gone.length)roads.stoneRenderView?.refresh?.();state.runs=runs.length;state.status='ready';return state;
}
