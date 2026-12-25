import {installHollowpeakShore,waitForHollowpeakShoreImages} from '../hollowpeak-shore.mjs?v=hollowpeak-shore-2';
import {installStandingStones,waitForStandingStoneTextures,STANDING_STONES_PROFILE} from '../standing-stones.mjs?v=standing-stones-1';
import {installLandmarkStonework,waitForLandmarkStoneTextures,LANDMARK_STONEWORK_PROFILE} from '../landmark-stonework.mjs?v=landmark-stonework-1-keep-climbing-vines-1';
import {createCoyoteBootPlanning} from '../coyote-boot-planning.mjs?v=coyote-macroform-5-connected-landforms-1';
import {DRESS,surfaceOf,layPiece,stoneKit,angleIron,girder,windSail,tankWall,turned,cutSheet,paintedName,wearStone,masonryRanges,breakJoints,mortarSkins,dressMaterial} from '../landmark-dress.mjs?v=landmark-dress-1';import {recordSolidPart} from '../solid-collisions.js?v=solid-world-1';
import {createChalkDown} from '../chalk-down.js?v=chalk-grazing-1-chalk-scour-1';
import {configureChalkGrazing} from '../chalk-grazing.mjs?v=chalk-grazing-1';
/* Feature package 'world-vistas' — distance, and the things that draw the eye.

   Kestrel Basin's horizon was trees and haze. assets/world-art.js already lays three soft
   rings of hills out at 725, 920 and 1300 metres, but they are deliberately smooth and
   deliberately anonymous: nothing on that skyline is a shape you could name, point at or
   steer by. This package puts six named massifs in front of and above those rings, on six
   different bearings, and eight places inside the basin tall enough to be seen from a long
   way off and worth the ride once you get there.

   Two rules shaped every line of it. Everything distant must be free: the massifs are one
   merged mesh apiece, built once, never touched again, no shadows, no per-frame work.
   Everything near must be one draw call too — a water tower assembled out of ninety little
   meshes is ninety draw calls and ninety more in the shadow pass — so every landmark goes
   through an accumulator that welds it into a single buffer with vertex colours before it
   ever reaches the scene. Fifteen meshes and one rotating windmill fan is the whole cost of
   this file.

   Compass, since the source is inconsistent about it: the minimap draws +z downward and puts
   N at the top, so -z is north, +x is east. Bearings here are atan2(dx,dz) like the rest of
   the codebase, which makes 0 south and PI north.

   Owned by this package: this file only. Nothing runs at import time. */
import {dressLandscape} from '../landscape-surface.js?v=regional-relief-1';
import {dressMassifCliffSurface} from '../massif-cliff-surface.mjs?v=massif-cliff-2';
import {regionalProfileAt} from '../regional-landscape.mjs?v=regional-relief-1';
import {hornRelief} from '../horn-relief.mjs?v=northern-skyline-1';
export const id='world-vistas';
export function install(G){
 /* ?novistas boots the world without any of this, so a before-and-after pair can be shot from
    one identical build in one session instead of from two checkouts a reviewer has to take on
    trust. Nothing else reads it and it costs one string compare at install. */
 if(location.search.indexOf('novistas')>=0)return;
 const {THREE,scene,$,toast}=G;
 const W=G.world,T=G.tables,H=G.horse,S=G.save,M=G.money,Q=G.quest,UI=G.ui;
 const player=H.player,groundH=W.groundH;
 const hyp=(ax,az,bx,bz)=>Math.hypot(ax-bx,az-bz);
 const clamp=(v,a,b)=>v<a?a:v>b?b:v;
 const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);};
 const COMPASS=['S','SE','E','NE','N','NW','W','SW'];
 const compass=b=>COMPASS[Math.round((((b%(Math.PI*2))+Math.PI*2)%(Math.PI*2))/(Math.PI/4))%8];
 const P={};G.vistas=P;                                   // this package's live state, for QA

 /* Deterministic value noise. The skyline has to be the same shape on every boot: a mountain
    that moves between sessions is not a landmark, and a rider who has learned to steer by the
    Wolf Tooth would be very badly served by one that wandered. */
 function hash2(x,z){let h=Math.imul(x|0,374761393)^Math.imul(z|0,668265263);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295;}
 function noise2(x,z){const ix=Math.floor(x),iz=Math.floor(z),fx=x-ix,fz=z-iz;
  const u=fx*fx*(3-2*fx),v=fz*fz*(3-2*fz);
  const a=hash2(ix,iz),b=hash2(ix+1,iz),c=hash2(ix,iz+1),d=hash2(ix+1,iz+1);
  return (a+(b-a)*u)*(1-v)+(c+(d-c)*u)*v;}
 const fbm=(x,z)=>noise2(x,z)*0.55+noise2(x*2.13+17,z*2.13-8)*0.28+noise2(x*4.31-5,z*4.31+31)*0.17;
 const ridged=(x,z)=>1-Math.abs(fbm(x,z)*2-1);            // creases rather than blobs: spurs and gullies

 /* ============================================================================
    0. the accumulator — how a landmark becomes one draw call
    ============================================================================ */
 /* Every piece of every landmark is a unit box, cylinder, cone, sphere or torus pushed
    through here with a transform and a colour, and comes out the other end as one
    non-indexed buffer with a colour attribute. The unit geometries are converted to
    non-indexed once and cached: the ruined keep alone asks for eight hundred blocks, and
    cloning a geometry eight hundred times to throw it away is the shape of waste
    ranch3d.html:8066 is a monument to. */
 const UNIT_BOX=new THREE.BoxGeometry(1,1,1);
 const UNIT_SPH=new THREE.SphereGeometry(0.5,10,7);
 const _cyl={},_cone={},_tor={},_ni=new WeakMap();
 const unitCyl=s=>_cyl[s]||(_cyl[s]=new THREE.CylinderGeometry(0.5,0.5,1,s));
 const unitCone=s=>_cone[s]||(_cone[s]=new THREE.ConeGeometry(0.5,1,s));
 const unitTor=(tube,seg)=>{const k=tube.toFixed(4)+'|'+seg;return _tor[k]||(_tor[k]=new THREE.TorusGeometry(1,tube,6,seg));};
 const nonIdx=g=>{if(!g.index)return g;let c=_ni.get(g);if(!c){c=g.toNonIndexed();_ni.set(g,c);}return c;};
 /* One material behind every landmark. Sharing it saves no draw call — different geometry is
    a different call whatever the material — but it saves the shader compile and the state
    change, and the whole set can be retuned from this line. */
 const LM=new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.92,metalness:0.02});
 LM.envMapIntensity=0.58;

 function Acc(seed,ox,oy,oz,dress){                       // dress: the photographed surfaces and shapes; without it, plain colours and blocks
  const pos=[],nor=[],col=[],laid={uv:[],kind:[]},solidOwner={userData:{}},stonePieces=[],standingPieces=[],ivyPieces=[];
  const c=new THREE.Color(),v=new THREE.Vector3();
  const m=new THREE.Matrix4(),nm=new THREE.Matrix3(),q=new THREE.Quaternion(),e=new THREE.Euler();
  const tr=new THREE.Vector3(),sc=new THREE.Vector3(),UP=new THREE.Vector3(0,1,0),dir=new THREE.Vector3();
  let n=(seed||1)>>>0;
  const rnd=()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};
  const rr=(a,b)=>a+rnd()*(b-a);
  function putQ(geo,hex,px,py,pz,sx,sy,sz,quat,shade,keep){
   tr.set(px,py,pz);sc.set(sx,sy,sz);m.compose(tr,quat,sc);nm.getNormalMatrix(m);
   recordSolidPart(THREE,solidOwner,geo,LM,m);
   const g=keep?nonIdx(geo):(geo.index?geo.toNonIndexed():geo);
   const p=g.attributes.position,gn=g.attributes.normal;
   c.set(hex);const s=(shade==null?1:shade)*(0.95+rnd()*0.10);   // every piece a shade apart, or it reads as plastic
   if(seed===8821&&['#8d8a80','#6e6b62','#a9a69a'].includes(hex))stonePieces.push({start:pos.length/3,count:p.count,type:geo.type,size:[sx,sy,sz],matrix:m.toArray()});
   if(seed===8821&&hex==='#44603c'&&geo.type==='SphereGeometry')ivyPieces.push({start:pos.length/3,count:p.count,type:geo.type,size:[sx,sy,sz],matrix:m.toArray(),solidIndex:solidOwner.userData.solidParts.length-1});
   if(seed===2299&&geo.type==='BoxGeometry'&&['#8d8a80','#6e6b62','#a9a69a'].includes(hex))standingPieces.push({start:pos.length/3,count:p.count,type:geo.type,size:[sx,sy,sz],matrix:m.toArray()});
   for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i).applyMatrix4(m);pos.push(v.x,v.y,v.z);
    v.fromBufferAttribute(gn,i).applyMatrix3(nm).normalize();nor.push(v.x,v.y,v.z);
    col.push(c.r*s,c.g*s,c.b*s);
   }
   if(dress){if(!geo.boundingBox)geo.computeBoundingBox();const b=geo.boundingBox;dress.lay(laid,hex,{position:p.array,normal:gn.array,count:p.count,scale:[sx,sy,sz],min:b.min.toArray(),max:b.max.toArray(),round:/Cylinder|Cone|Turned/.test(geo.type),at:laid.kind.length/3+seed});}
   if(!keep&&g!==geo)g.dispose();
   return A;
  }
  const put=(geo,hex,px,py,pz,sx,sy,sz,rx,ry,rz,shade)=>{e.set(rx||0,ry||0,rz||0);q.setFromEuler(e);return putQ(geo,hex,px,py,pz,sx,sy,sz,q,shade,true);};
  const A={
   rnd,rr,
   box:(w,h,d,hex,x,y,z,rx,ry,rz,shade)=>put(UNIT_BOX,hex,x,y,z,w,h,d,rx,ry,rz,shade),
   sph:(sx,sy,sz,hex,x,y,z,rx,ry,rz,shade)=>put(UNIT_SPH,hex,x,y,z,sx*2,sy*2,sz*2,rx,ry,rz,shade),
   cone:(r,h,seg,hex,x,y,z,rx,ry,rz,shade)=>put(unitCone(seg),hex,x,y,z,r*2,h,r*2,rx,ry,rz,shade),
   tor:(R,r,seg,hex,x,y,z,rx,ry,rz,shade)=>put(unitTor(r/R,seg),hex,x,y,z,R,R,R,rx,ry,rz,shade),
   cyl(r1,r2,h,seg,hex,x,y,z,rx,ry,rz,shade){
    if(Math.abs(r1-r2)<1e-5)return put(unitCyl(seg),hex,x,y,z,r1*2,h,r1*2,rx,ry,rz,shade);
    const g=new THREE.CylinderGeometry(r1,r2,1,seg);e.set(rx||0,ry||0,rz||0);q.setFromEuler(e);
    putQ(g,hex,x,y,z,1,h,1,q,shade,false);g.dispose();return A;
   },
   /* A member between two points: legs, braces, rafters, roots, branches. It is a function
      because a lattice tower is nothing but forty of these, and spelling each one out as a
      midpoint plus two euler angles is exactly how a windmill ends up bent. */
   strut(ax,ay,az,bx,by,bz,r1,r2,hex,seg,shade){
    dir.set(bx-ax,by-ay,bz-az);const len=dir.length();if(len<1e-4)return A;
    q.setFromUnitVectors(UP,dir.divideScalar(len));
    const mx=(ax+bx)/2,my=(ay+by)/2,mz=(az+bz)/2,r2b=r2==null?r1:r2;
    if(Math.abs(r1-r2b)<1e-5)return putQ(unitCyl(seg||6),hex,mx,my,mz,r1*2,len,r1*2,q,shade,true);
    const g=new THREE.CylinderGeometry(r2b,r1,1,seg||6);putQ(g,hex,mx,my,mz,1,len,1,q,shade,false);g.dispose();return A;
   },
   /* Dressed landmarks only: a gathered stone, a finished shape at its true size, a rolled bar between two points. */
   stone:(w,h,d,hex,x,y,z,rx,ry,rz,shade)=>put(dress.stones[Math.floor(rnd()*dress.stones.length)],hex,x,y,z,w,h,d,rx,ry,rz,shade),
   shape:(geo,hex,x,y,z,rx,ry,rz,shade,k=1)=>put(geo,hex,x,y,z,k,k,k,rx,ry,rz,shade),
   bar(geo,ax,ay,az,bx,by,bz,w,hex,turn,shade){
    dir.set(bx-ax,by-ay,bz-az);const len=dir.length();q.setFromUnitVectors(UP,dir.divideScalar(len));
    if(turn)q.multiply(dress.turn(turn));return putQ(geo,hex,(ax+bx)/2,(ay+by)/2,(az+bz)/2,w,len,w,q,shade,true);
   },
   /* The same words in a turned frame: at(x,y,z,yaw) gives box, bar and the rest with x along the piece and z in front of it. */
   at(cx,cy,cz,yaw){
    const co=Math.cos(yaw),si=Math.sin(yaw),X=(x,z)=>cx+co*x+si*z,Z=(x,z)=>cz-si*x+co*z;
    return{box:(w,h,d,hex,x,y,z,rx,ry,rz,shade)=>A.box(w,h,d,hex,X(x,z),cy+y,Z(x,z),rx,yaw+(ry||0),rz,shade),
     stone:(w,h,d,hex,x,y,z,rx,ry,rz,shade)=>A.stone(w,h,d,hex,X(x,z),cy+y,Z(x,z),rx,yaw+(ry||0),rz,shade),
     strut:(a,b,c0,d,e0,f,r1,r2,hex,seg,shade)=>A.strut(X(a,c0),cy+b,Z(a,c0),X(d,f),cy+e0,Z(d,f),r1,r2,hex,seg,shade)};
   },
   /* A triangle list already in the landmark's local frame, flat-shaded off the face normal,
      for the two things the primitives cannot say: the worn ground and the chalk figure.
      Winding decides which side you see, so both callers below derive it rather than guess. */
   tris(a,hex,shade){
    c.set(hex);const s=(shade==null?1:shade);
    for(let i=0;i<a.length;i+=9){
     const ux=a[i+3]-a[i],uy=a[i+4]-a[i+1],uz=a[i+5]-a[i+2];
     const wx=a[i+6]-a[i],wy=a[i+7]-a[i+1],wz=a[i+8]-a[i+2];
     let nx=uy*wz-uz*wy,ny=uz*wx-ux*wz,nz=ux*wy-uy*wx;
     const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;
     for(let k=0;k<3;k++){pos.push(a[i+k*3],a[i+k*3+1],a[i+k*3+2]);nor.push(nx,ny,nz);col.push(c.r*s,c.g*s,c.b*s);}
    }
    return A;
   },
   /* The same, with a normal and a colour for every corner instead of one per face: for a surface
      that has to read as ground rather than as folded card. */
   trisV(a,ns,cs){
    for(let i=0;i<a.length;i++){pos.push(a[i]);nor.push(ns[i]);col.push(cs[i]);}
    return A;
   },
   /* Ground worn bare by hooves. It has to follow groundH: over ten metres of even this
      gentle terrain a flat disc sinks at one edge and floats at the other. The rim is
      jittered because a perfect circle of dirt reads as a decal rather than as a place
      people stand. (a,t) has a negative Jacobian, hence the winding below.) */
   patch(cx,cz,r,hex,rim,lift,segs,rings){
    if(dress)return A;                                    // the pasture itself is worn there now, see worn()
    segs=segs||20;rings=rings||3;lift=lift==null?0.08:lift;
    const base=new THREE.Color(hex),edge=new THREE.Color(rim||hex),cc=new THREE.Color();
    const at=(a,t)=>{const jr=r*(0.80+noise2(Math.cos(a)*3.1+cx*0.05,Math.sin(a)*3.1+cz*0.05)*0.40)*t;
     const x=cx+Math.cos(a)*jr,z=cz+Math.sin(a)*jr;
     return [x,groundH(ox+x,oz+z)-oy+lift,z];};
    for(let j=0;j<rings;j++)for(let i=0;i<segs;i++){
     const a0=i/segs*Math.PI*2,a1=(i+1)/segs*Math.PI*2,t0=j/rings,t1=(j+1)/rings;
     const p00=at(a0,t0),p10=at(a1,t0),p01=at(a0,t1),p11=at(a1,t1);
     cc.copy(base).lerp(edge,t1);const hx='#'+cc.getHexString();
     A.tris([p00[0],p00[1],p00[2],p11[0],p11[1],p11[2],p01[0],p01[1],p01[2]],hx,1);
     if(j)A.tris([p00[0],p00[1],p00[2],p10[0],p10[1],p10[2],p11[0],p11[1],p11[2]],hx,1);
    }
    return A;
   },
   /* Bare ground where people and horses stand: painted into the pasture itself by world-paths, along lines in metres from the middle. */
   worn(pts,width){if(dress)dress.worn.push({pts:pts.map(p=>[ox+p[0],oz+p[1]]),width});return A;},
   dressed:!!dress?.shapes,
   verts:()=>pos.length/3,
   mesh(){
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
    if(dress&&laid.kind.length===pos.length/3){g.setAttribute('uv',new THREE.Float32BufferAttribute(laid.uv,2));g.setAttribute('surfaceKind',new THREE.Float32BufferAttribute(laid.kind,1));}
    g.computeBoundingSphere();
    const me=new THREE.Mesh(g,LM);if(seed===8821)me.userData.landmarkStoneworkSource={profile:LANDMARK_STONEWORK_PROFILE,pieces:stonePieces,ivyPieces};if(seed===2299)me.userData.standingStoneSource={profile:STANDING_STONES_PROFILE,pieces:standingPieces};me.userData.solidParts=solidOwner.userData.solidParts||[];me.castShadow=true;me.receiveShadow=true;return me;
   },
  };
  return A;
 }

 /* Somewhere with room. Every site below came off a scored sweep of the basin, but trees are
    sown at random and one can still be standing exactly where a monolith wants to go, so each
    site asks for its clearance and shuffles if it has to. Deliberately not world.js's
    findClear: this package should not break when that one is refactored, and this one also
    keeps off the worn paths and off Sparrow Creek, whose bed runs perched above the meadow in
    the north and which fooled the first pass at siting all of this. */
 const canyonBootPlanning=createCoyoteBootPlanning(W);
 const bootLandforms=new Set(canyonBootPlanning.barriers);
 const placementColliders=()=>canyonBootPlanning.collidersForPlanning(W.colliders);
 function clearAt(cx,cz,need,maxR){
  const legal=(x,z)=>W.pathDist(x,z)>need*0.5+6&&Math.abs(z-W.riverZ(x))>need+14&&(z>172||Math.abs(x-W.streamX(z))>need+14);
  const room=(x,z)=>{let m=1e9;for(const c of placementColliders()){const q=hyp(x,z,c.x,c.z)-c.r;if(q<m)m=q;}return m;};
  /* Take the roomiest point rather than the first legal one, with a small penalty for
     wandering. First-fit put a nine-stone circle down with the nearest oak sixteen metres off
     when there was a forty-metre clearing twenty metres away, and a landmark that cannot be
     seen for trees is not a landmark.

     But the roomiest point is only worth having if it is the SAME point tomorrow. room() is
     measured against trees that are sown afresh on every boot, so taking the argmax of a
     continuous score over the whole sweep re-runs a photo-finish every session and a different
     candidate wins: the Nine Sisters were landing up to seventy-seven metres apart between one
     load and the next and dragging their map marker with them, the Chalk Mare's whole scarp was
     sliding forty metres, and a stone circle that is not where you left it is not a place — it
     is a rumour. So the sweep runs outwards from the nominal point and STOPS at the first
     candidate that actually has the clearance the site asked for. A site that wants forty
     metres of elbow room should say clear:40 and get it; what it must not do is re-decide.
     The roomiest-wins scan is still there as the fallback for a site whose clearance simply
     cannot be met anywhere in range, which is the only case where moving is better than
     standing in a tree. */
  let best=null,bestScore=-1e9;
  for(let r=0;r<=(maxR||48);r+=6)for(let k=0;k<(r?16:1);k++){
   const a=k/16*Math.PI*2+r*0.37,x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r;
   if(!legal(x,z))continue;
   const rm=room(x,z);
   if(rm>=need)return [x,z];
   const sc=Math.min(rm,need*2.4)-r*0.22;
   if(sc>bestScore){bestScore=sc;best=[x,z];}
  }
  return best||[cx,cz];
 }

 /* ============================================================================
    1. the far skyline — six named massifs beyond the basin
    ============================================================================ */
 /* Where they can go is decided for us. The rideable basin stops at 455 m, and a two-hundred
    metre peak parked at 550 would be a wall in the face of anybody who rode out to the fence,
    so nothing here starts nearer than about 620. That also puts every foot past the corner of
    the 1000 m terrain plate and out onto the horizon disc at y=-8, and they are hemmed in at
    y=-26 so whatever ground is under them buries the join. */
 const SKY_BASE=-18;
 const rockMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:0,side:THREE.DoubleSide});
 rockMat.envMapIntensity=0.5;
 dressLandscape({THREE,material:rockMat,wooded:true,regional:true,fogScale:.78,fogCap:.96,bumpStrength:.12,anisotropy:Math.min(8,G.renderer.capabilities.getMaxAnisotropy())});
 dressMassifCliffSurface({material:rockMat,source:W.fallsLandscape?.rock?.material});

 /* A massif is a patch of heightfield laid along a bearing: u runs along the range, v across
    it, and the summits are named points on that ridgeline rather than wherever the noise
    happened to pile up. Placing the peaks by hand is the entire point — a skyline you can
    steer by needs the sharp one to be in the same place as the word "north". */
 function massif(cfg){
  const nu=cfg.nu||160,nv=cfg.nv||48,b=cfg.bearing,dist=cfg.dist,span=cfg.span,depth=cfg.depth;
  const ax=Math.cos(b),az=-Math.sin(b);                   // along the range
  const ox=Math.sin(b),oz=Math.cos(b);                    // outward, away from the basin
  const rock=new THREE.Color(cfg.rock),high=new THREE.Color(cfg.high||cfg.rock);
  const foot=new THREE.Color(cfg.foot||cfg.rock),snow=new THREE.Color(cfg.snow||'#e7eef2');
  const dryFoot=new THREE.Color('#65553f'),dryRock=new THREE.Color('#958166'),dryHigh=new THREE.Color('#b1a084');
  const northRock=new THREE.Color('#737f82');
  const crest=cfg.crest||0.5,back=cfg.backfall==null?0.55:cfg.backfall,sd=cfg.seed||1;
  const tall=cfg.id==='horn'?132:cfg.summits.reduce((m,s)=>Math.max(m,s.h),1);
  /* The tallest summit that reaches this far along, so the saddles between them fall out of
     the arithmetic instead of being placed by hand. A summit with a flat set is clipped short
     of its own apex, which is what makes a mesa a mesa rather than a cone. */
  const ridge=u=>{let h=cfg.swell||0;
   for(const s of cfg.summits){const d=(u-s.u)/s.w,g=Math.exp(-Math.pow(Math.abs(d),s.shape||2.3)*(s.k||1.2));
    h=Math.max(h,s.h*clamp(s.flat?g/s.flat:g,0,1));}
   // Lower, tighter Horn shoulders share the core's crag field. Other
   // named ranges retain their original single envelope.
   let shoulder=cfg.swell||0;
   if(cfg.shoulders)for(const s of cfg.shoulders){const d=(u-s.u)/s.w,g=Math.exp(-Math.pow(Math.abs(d),s.shape||2.3)*(s.k||1.2));
    shoulder=Math.max(shoulder,s.h*clamp(s.flat?g/s.flat:g,0,1));}
   // Break the skyline at several scales; the broad summit positions remain
   // recognisable, but no peak is a single smooth Gaussian cone.
   const crags=.91+.11*noise2(u*.021+sd,sd*.7)+.045*noise2(u*.064-sd,sd*2.1);
   return cfg.shoulders?[h*crags,shoulder*crags]:h*crags;};
  const quintic=t=>{t=clamp(t,0,1);return t*t*t*(t*(t*6-15)+10);};
  const pos=[],col=[],idx=[],snowAmt=[],c=new THREE.Color(),warm=new THREE.Color();
  for(let j=0;j<=nv;j++){
   const t=j/nv,v=(t-0.5)*depth;
   for(let i=0;i<=nu;i++){
    const u=(i/nu-0.5)*span,envelope=ridge(u);
    let hr=envelope;
    if(cfg.shoulders){
     // Leave the named summit core and two edge strips exact. Smooth
     // shoulders expose lower saddles without opening the buried joins.
     const m=quintic((span*.5-Math.abs(u)-2*span/nu)/64)*quintic((t-2/nv)/.15)
       *quintic(((1-t)-2/nv)/.15)*quintic((Math.abs(u)-56)/48);
     hr=envelope[0]+m*(envelope[1]-envelope[0]);
    }
    /* The crest wanders across the band instead of running parallel to it, so the range has a
       front and a back rather than a centre line drawn with a compass. */
    const lc=clamp(crest+Math.sin(u*0.0042+sd)*0.09+Math.sin(u*0.011-sd)*0.04,0.18,0.82);
    const front=clamp(t/lc,0,1);
    // A footslope, an exposed shoulder, then a broken upper ridge. Variation
    // along u staggers the cliff so it does not become one horizontal wall.
    const ledge=.46+noise2(u*.012+sd,sd)*.15;
    const rise=cfg.lowland?Math.pow(Math.sin(front*Math.PI*.5),1.7)
      :.26*Math.pow(front,.85)+.59*smooth(ledge-.16,ledge+.20,front)+.15*smooth(.74,1,front);
    const prof=t<=lc?rise:1-back*Math.pow((t-lc)/(1-lc),1.5);
    const g1=ridged((u+sd*137)*0.0105,(v+sd*91)*0.0105); // spurs and gullies down the flanks
    const g3=ridged((u+sd*211)*0.030,(v+sd*77)*0.030);   // and the teeth along the crest itself
    const g2=fbm((u+sd*57)*0.042,(v-sd*33)*0.042);       // the small break-up on top of both
    const r=dist+v+(g1-0.5)*depth*0.26;                  // the range advances and retreats
    const wx=ox*r+ax*u,wz=oz*r+az*u;
    const region=regionalProfileAt(wx,wz);
    // Branching gullies and broken shelves interrupt the former smooth,
    // uniformly draped slopes. The named summit locations remain fixed.
    const warp=noise2(u*.008+sd,v*.009)*11;
    const gullies=noise2(u*.036+warp,v*.015+sd);
    const shelves=noise2(u*.075-sd,v*.064+warp);
    const flank=Math.sin(Math.PI*clamp(t/lc,0,1));
    let y=SKY_BASE+hr*Math.max(0,prof)*(.69+g1*.32+g3*.10)
      +(g2-.5)*hr*(cfg.lowland?.018:.07)+(gullies-.5)*hr*(cfg.lowland?.045:.16)*flank+(shelves-.5)*hr*(cfg.lowland?.012:.035)*Math.max(0,prof);
    if(cfg.id==='horn') {
     // Original unequal crest chains replace the full former Horn silhouette.
     // Reuse the existing crag field only for restrained surface articulation.
     y=SKY_BASE+hornRelief(u,t)*(.955+g1*.035+g3*.01);
    }
    y=SKY_BASE+(y-SKY_BASE)*region.massifScale;
    if(t<0.055)y=SKY_BASE-8;                             // the inner hem, buried under the far ground
    pos.push(wx,y,wz);
    const up=clamp((y-SKY_BASE)/tall,0,1);
    /* Rock stays dark. The first pass lightened the upper slopes most of the way to a pale
       blue-grey and every peak came out the colour of the sky it was standing against — a
       distant mountain is dark, and it is the fog that lifts it, not the paint. */
    c.copy(foot).lerp(rock,smooth(0.04,0.38,up));c.lerp(high,smooth(0.34,1.0,up)*0.50);
    warm.copy(dryFoot).lerp(dryRock,smooth(.04,.38,up)).lerp(dryHigh,smooth(.34,1,up)*.5);
    c.lerp(warm,region.dry).lerp(northRock,region.north*.27);
    c.multiplyScalar(.73+g1*.17+g3*.10+gullies*.15);
    col.push(c.r,c.g,c.b);
    snowAmt.push(cfg.snowAt==null?0:region.north*smooth(cfg.snowAt,cfg.snowAt+(cfg.snowBand||36),y));
   }
  }
  const row=nu+1;
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const p=j*row+i;idx.push(p,p+1,p+row,p+1,p+row+1,p+row);}
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  geo.setIndex(idx);geo.computeVertexNormals();geo.computeBoundingSphere();
  /* Snow lies on shoulders and ledges and slides off cliffs, and a distant peak is mostly
     cliff. Without this rule the height test alone dips the whole summit in white and the
     Kestrel Horn comes out a scoop of ice cream — which is exactly what the first pass got.
     The same normal darkens steep rock, and that shading is where a silhouette gets its
     ridges from at a kilometre. */
  {const na=geo.getAttribute('normal'),ca=geo.getAttribute('color');
   for(let i=0;i<na.count;i++){
    const ny=Math.abs(na.getY(i));
    c.fromBufferAttribute(ca,i).multiplyScalar(0.74+0.34*ny);
    if(snowAmt[i]>0)c.lerp(snow,clamp(snowAmt[i]*smooth(0.42,0.80,ny),0,1));
    ca.setXYZ(i,c.r,c.g,c.b);
   }}
  const me=new THREE.Mesh(geo,rockMat);
  me.name='vista:'+cfg.id;me.castShadow=false;me.receiveShadow=false;
  me.matrixAutoUpdate=false;me.updateMatrix();            // it will never move; stop three asking every frame
  scene.add(me);
  // Guide heights describe the emitted relief after the regional envelope.
  let reliefHeight=0;for(let i=1;i<pos.length;i+=3)reliefHeight=Math.max(reliefHeight,pos[i]-SKY_BASE);
  return {id:cfg.id,label:cfg.label,bearing:b,dist,height:Math.round(reliefHeight),mesh:me,tris:nu*nv*2};
 }

 /* Six named silhouettes retain their navigation bearings. The lower Horn
    opens the northern meadow view with an uneven crest and two offset spurs;
    its exposed tip stays below the permanent snowline. */
 const MASSIFS=[
  {id:'horn',label:'⛰️ The Kestrel Horn',bearing:2.98,dist:920,span:940,depth:510,seed:11,nu:168,nv:56,
   rock:'#66675f',high:'#98988a',foot:'#424c43',snow:'#e2e8e7',snowAt:153,snowBand:50,
   summits:[{u:0,h:184,w:248,k:1.35},{u:-265,h:134,w:240,k:1.2},{u:288,h:144,w:215,k:1.3}],
   shoulders:[{u:0,h:184,w:190,k:1.35},{u:-265,h:105,w:180,k:1.2},{u:288,h:112,w:175,k:1.3}]},
  {lowland:true,id:'sisters',label:'⛰️ The Sisters’ Wall',bearing:-1.52,dist:810,span:1020,depth:380,seed:29,nu:176,nv:48,
   rock:'#526447',high:'#74805a',foot:'#354931',
   summits:[{u:-335,h:118,w:240},{u:-40,h:142,w:270,k:1.0},{u:292,h:105,w:250}]},
  {lowland:true,id:'ambersgate',label:'⛰️ Ambersgate',bearing:1.66,dist:850,span:820,depth:420,seed:47,nu:160,nv:48,
   rock:'#687354',high:'#929071',foot:'#49533a',backfall:0.35,
   summits:[{u:-235,h:106,w:270},{u:155,h:128,w:290}]},
  {lowland:true,id:'longgrey',label:'⛰️ The Long Grey',bearing:0.10,dist:1120,span:1120,depth:460,seed:71,nu:176,nv:48,
   rock:'#666d70',high:'#939a98',foot:'#454e4f',snow:'#e2e8e8',snowAt:210,snowBand:45,
   summits:[{u:-390,h:104,w:270},{u:0,h:135,w:310},{u:405,h:98,w:270}]},
  {id:'wolftooth',label:'⛰️ The Wolf Tooth',bearing:2.30,dist:1180,span:670,depth:360,seed:97,nu:128,nv:48,
   rock:'#656762',high:'#91938b',foot:'#414c46',snow:'#e4eae7',snowAt:200,snowBand:65,
   summits:[{u:0,h:166,w:164,k:1.4},{u:-184,h:123,w:173},{u:187,h:108,w:154}]},
  {lowland:true,id:'barrowback',label:'⛰️ Barrowback Down',bearing:-0.89,dist:840,span:920,depth:300,seed:131,nu:168,nv:48,
   rock:'#3e5238',high:'#5b6c45',foot:'#2c3a2a',backfall:0.45,
   summits:[{u:-265,h:98,w:215},{u:125,h:126,w:245},{u:385,h:90,w:185}]},
 ].map(cfg=>{try{return massif(cfg);}catch(e){console.error('massif '+cfg.id,e);return null;}}).filter(Boolean);
 P.MASSIFS=MASSIFS;
 P.skylineTris=MASSIFS.reduce((a,m)=>a+m.tris,0);
 const bearingOf=id=>{const m=MASSIFS.find(q=>q.id===id);return m?m.bearing:0;};

 /* ============================================================================
    2. the landmarks — eight places tall enough to see, and worth arriving at
    ============================================================================ */
 const LAND=[];
 /* What they are made of: photographed limestone, weathered planks and painted steel, all through the one material. The
    pictures come in the background; until then every surface has the even colour it always had. The keep, the Nine Sisters
    and the oak have their own artists and only leave their pale ground plates behind here. */
 const anisotropy=Math.min(8,G.renderer?.capabilities?.getMaxAnisotropy?.()||4);
 const WORN=P.wornGround=[],turns=new Map();
 const plainDress={worn:WORN,lay(out,hex,piece){for(let i=0;i<piece.count;i++){out.uv.push(0,0);out.kind.push(0);}}};
 const dress=P.dress=Object.assign(dressMaterial(THREE,LM,{anisotropy}),{worn:WORN,shapes:true,profile:DRESS.profile,stones:stoneKit(THREE),angle:angleIron(THREE),girder:girder(THREE),
  turn(a){if(!turns.has(a))turns.set(a,new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),a));return turns.get(a);},
  lay:(out,hex,piece)=>layPiece(out,{...piece,kind:surfaceOf(hex)})});
 P.dressReady=Promise.resolve().then(()=>W.ranchBuilderArt?.ready).catch(()=>null).then(()=>dress.load({wood:W.ranchBuilderArt?.materials?.aged})).catch(error=>{P.dressError=String(error?.message||error);console.warn('Landmarks keep their plain colours',error);return null;});
 /* Build one: find clear ground, run the builder into an accumulator, weld it, stand it on
    the terrain, hang a sign on it, put it on both maps, and make arriving count.
    Deliberately NOT registered with followCamera: the whole landmark is one merged mesh, so
    its bounding box is a solid slab the size of the water tower and the chase camera would
    shove itself out of a volume that is nine tenths air. */
 function landmark(def){
  const at=def.fixed?[def.x,def.z]:clearAt(def.x,def.z,def.clear||6,def.maxR||54);   // fixed: the caller already sited it on fixed ground (fixedSite)
  const x=at[0],z=at[1],y=groundH(x,z);
  const A=Acc(def.seed||1,x,y,z,def.ownArt?plainDress:dress);
  try{def.build(A,{x,z,y});}catch(e){console.error('landmark '+def.id,e);}
  const me=A.mesh();me.name='vista:'+def.id;
  const g=new THREE.Group();g.add(me);g.position.set(x,y,z);scene.add(g);
  for(const sign of A.signs||[])if(sign)g.add(sign);
  if(def.label){const sp=G.nameSprite(def.label);sp.position.set(0,def.labelY||7,0);sp.scale.set(def.labelW||5.0,(def.labelW||5.0)/4.2,1);g.add(sp);}
  for(const c of def.colliders||[])W.colliders.push({x:x+c[0],z:z+c[1],r:c[2],precise:!!me.userData.solidParts?.length});
  const L={id:def.id,name:def.name,glyph:def.glyph,x,y,z,g,mesh:me,reach:def.reach||14,
   blurb:def.blurb,arrive:def.arrive,tall:def.tall||0,verts:A.verts()};
  LAND.push(L);
  /* Arriving is the reward. Ride within reach and it logs itself — a landmark you have to
     hunt for a button at is a chore — and E reads the marker whenever you want it again. */
  W.addThing({kind:'vista',id:def.id,g:null,x,z,reach:L.reach,
   label:()=>(seen(def.id)?'📖 Read the marker at '+def.name+' (E)':'🧭 '+def.name+' (E)'),
   use:()=>{if(!seen(def.id))visit(L);card(L);},
   tick(dt,t,d){if(d<L.reach){if(!L.hit){L.hit=true;visit(L);}}else if(d>L.reach*1.6)L.hit=false;}});
  W.mapMarkers.push({x,z,glyph:def.glyph,label:def.mapLabel||null,labelDz:def.labelDz||0,kind:'vista',id:def.id});
  W.miniMarkers.push({x,z,col:def.mini||'#f2e3b8',r:3});
  return L;
 }
 S.ensure(s=>{s.vistas=s.vistas||{};});
 const seen=id=>{const s=S.fresh()||{};return !!(s.vistas&&s.vistas[id]);};
 function card(L){
  const d=$('dlg');if(!d)return;
  d.innerHTML='<b>'+L.glyph+' '+L.name+'</b><p style="font-style:italic">'+L.blurb+'</p>'+
   (L.arrive?'<div style="font-size:12px;color:#8c7a63">'+L.arrive+'</div>':'')+
   '<button id="dlgBtn">Back to the saddle 🐴</button>';
  d.style.display='block';const b=$('dlgBtn');if(b)b.onclick=()=>{d.style.display='none';};
 }
 /* Logged on arrival with a toast rather than a dialogue: a card that opens itself in the
    middle of a canter is an interruption, and the marker is still there to read. */
 function visit(L){
  if(seen(L.id))return;
  let n=0,all=false;
  S.sync(s=>{s.vistas=s.vistas||{};s.vistas[L.id]=Date.now();n=Object.keys(s.vistas).length;
   M.payReward(s,{c:140,p:14});
   if(n>=LAND.length&&!(s.setsDone&&s.setsDone.vistas)){s.setsDone=s.setsDone||{};s.setsDone.vistas=true;M.payReward(s,{g:4,k:1});all=true;}});
  M.refreshWallet();G.sChime();G.xp.addXp3D(22);G.xp.passAdd(14);
  toast(L.glyph+' '+L.name+' — '+n+'/'+LAND.length+' landmarks. +140🪙 · press E to read the marker'+(all?' — and that is every one of them! +4💎 +1🗝️':''));
  if(all)G.sGem();
 }

 /* ---- palettes, so the whole set looks quarried out of one valley ---- */
 const STONE='#8d8a80',STONE_D='#6e6b62',STONE_L='#a9a69a',MOSS='#6f7a52';
 const TIMBER='#7a5c3c',TIMBER_D='#57422c',IRON='#7c817d',IRON_D='#5e6461',GALV='#c2c7c2',WATER='#22343a',PAINTED='#efe9d6',CONCRETE='#9a958c';
 const DIRT='#8a7a5e',DIRT_RIM='#7d8a5a',CHALK='#efebdc';

 /* A rough stone. A squashed sphere is a pebble and a box is a brick; two overlapping boxes at
    a slight angle read as quarried rock from any distance anybody will see one from. */
 function rock(A,x,y,z,w,h,d,hex,rot){
  const r=rot==null?A.rr(0,Math.PI):rot;
  if(A.dressed)return A.stone(w*1.06,h*1.12,d*1.06,hex,x,y,z,A.rr(-0.06,0.06),r,A.rr(-0.06,0.06),A.rr(0.92,1.06));
  A.box(w,h,d,hex,x,y,z,A.rr(-0.06,0.06),r,A.rr(-0.06,0.06),0.97);
  A.box(w*0.78,h*0.86,d*1.08,hex,x+A.rr(-0.08,0.08)*w,y+h*0.10,z,0,r+A.rr(-0.5,0.5),0,1.04);
  return A;
 }
 /* A cairn: as people really pile one, ring on ring of flat stones round a rubble heart, leaning in, and one good stone on top. */
 function cairn(A,x,z,h,base,at){
  const g=(a,b)=>groundH(at.x+x+a,at.z+z+b)-at.y,foot=g(0,0),R=[],big=Math.min(1,.5+base*.29);
  let y=0;while(y<h*.93){const lift=h*A.rr(.058,.086)*(1-.25*y/h);R.push([y,lift]);y+=lift;}                     // courses of uneven height
  A.cone(base*.80,h*.90,14,STONE_D,x,foot+h*.44,z,0,0,0,.42);
  const lean=[A.rr(-.06,.06)*base,A.rr(-.06,.06)*base];
  for(let j=0;j<R.length;j++){
   const t=R[j][0]/h,r=base*(1-.80*t**.88+.05*Math.sin(t*9+base*5)),lift=R[j][1],n=Math.max(3,Math.round(Math.PI*2*r/((.60-t*.16)*big)));
   for(let i=0;i<n;i++){
    const a=(i+(j%2)*.5+A.rr(-.2,.2))/n*Math.PI*2,rr=r*A.rr(.93,1.05),px=Math.cos(a)*rr+lean[0]*t,pz=Math.sin(a)*rr+lean[1]*t,w=(.66-t*.17)*big*A.rr(.78,1.3);
    A.stone(w,lift*A.rr(.95,1.55),(.58-t*.12)*big*A.rr(.85,1.2),i%7===2?STONE_D:i%5===1?STONE_L:STONE,x+px,(j?foot:g(px,pz))+R[j][0]+lift*.42+A.rr(-.03,.03),z+pz,Math.sin(a)*-.16+A.rr(-.09,.09),Math.PI/2-a+A.rr(-.35,.35),Math.cos(a)*.16+A.rr(-.09,.09),A.rr(.80,1.14));
   }
  }
  A.stone(base*.46,h*.075,base*.40,STONE,x+lean[0],foot+h*.955,z+lean[1],.05,A.rr(0,2),-.07);A.stone(base*.27,h*.10,base*.22,STONE_L,x+lean[0]*1.1,foot+h*1.01,z+lean[1],.10,A.rr(0,2),.16);
  for(let i=0;i<9;i++){const a=A.rr(0,6.3),r=base*A.rr(1.12,1.75),k=A.rr(.18,.42);A.stone(k*1.3,k*.7,k,i%3?STONE:MOSS,x+Math.cos(a)*r,g(Math.cos(a)*r,Math.sin(a)*r)+k*.16,z+Math.sin(a)*r,A.rr(-.2,.2),A.rr(0,3),A.rr(-.2,.2));}
 }
 /* Loose stones in the grass, sunk by their own weight; some have grown green. */
 function scatter(A,at,n,r0,r1,big){for(let k=0;k<n;k++){const a=A.rr(0,6.3),r=A.rr(r0,r1),x=Math.cos(a)*r,z=Math.sin(a)*r,w=A.rr(big*.35,big);A.stone(w*1.25,w*.72,w,k%3===1?MOSS:k%3?STONE:STONE_D,x,groundH(at.x+x,at.z+z)-at.y+w*.17,z,A.rr(-.15,.15),A.rr(0,3),A.rr(-.15,.15));}}
 /* A plank bench on two stone feet, looking along +z of its own frame. */
 function bench(A,at,x,z,yaw,len){
  const y=groundH(at.x+x,at.z+z)-at.y,B=A.at(x,y,z,yaw),e=len/2-.42;
  for(const s of[-1,1]){B.stone(.42,.30,.62,STONE_D,s*e,.09,0,0,.08*s,0);B.stone(.38,.26,.55,STONE,s*e,.31,.01,0,-.05*s,0);
   B.box(.085,.92,.085,TIMBER_D,s*e,.80,-.285,-.17,0,0,1.0);B.box(.09,.09,.60,TIMBER_D,s*e,.455,-.01,0,0,0,.95);}
  for(let i=0;i<3;i++)B.box(len,.048,.172,TIMBER,(i-1)*.012,.522,-.185+i*.185,0,(i-1)*.0025,0,.94+i*.07);
  for(let i=0;i<2;i++)B.box(len-.04,.165,.040,TIMBER,(i?.015:-.01),.86+i*.21,-.245-(i*.036),-.17,0,(i?.004:-.003),1.04-i*.08);
  for(const s of[-1,1])for(let i=0;i<2;i++)B.box(.03,.03,.012,IRON_D,s*e,.86+i*.21,-.219-(i*.036),-.17,0,0,.8);
 }
 /* A drinking trough of planks in a frame, iron straps round it, full to a hand below the rim. */
 function trough(A,x,y,z,yaw,len,h,d){
  const B=A.at(x,y,z,yaw),n=Math.max(2,Math.round(h/.2)),t=.055;
  for(const s of[-1,1]){for(let i=0;i<n;i++)B.box(len,h/n-.006,t,TIMBER,A.rr(-.012,.012),.10+h/n*(i+.5),s*(d/2-t/2),0,0,0,A.rr(.9,1.1));
   for(let i=0;i<n;i++)B.box(d-t*2,h/n-.006,t,TIMBER_D,s*(len/2-.10),.10+h/n*(i+.5),0,0,Math.PI/2,0,A.rr(.95,1.1));
   for(const k of[-.40,0,.40]){B.box(.09,h+.10,.08,TIMBER_D,k*len*1.06,h/2+.05,s*(d/2+.035),0,0,0,1);B.box(.045,h*.95,.012,IRON_D,k*len*1.06+.09,h/2+.10,s*(d/2+.006),0,0,0,.8);}
   B.box(len+.10,.05,.13,TIMBER_D,0,h+.115,s*(d/2-.02),0,0,0,1.1);}
  B.box(len-.2,.03,d-t*2,WATER,0,h-.055,0,0,0,0,1);
  for(const s of[-1,1])B.stone(.42,.20,d*.92,STONE_D,s*len*.32,.05,0,0,A.rr(-.1,.1),0);
 }
 /* A branch that forks twice. The dead oak and the bluff pine are the same routine with
    different arguments, which is the only reason it is a routine. */
 function bough(A,x,y,z,dx,dy,dz,r,hex,depth){
  const bx=x+dx,by=y+dy,bz=z+dz;
  A.strut(x,y,z,bx,by,bz,r,r*0.55,hex,5);
  if(depth>0)for(let k=0;k<2;k++){
   const s=0.60+A.rr(0,0.22),a=A.rr(-1.0,1.0);
   bough(A,bx,by,bz,(dx*Math.cos(a)-dz*Math.sin(a))*s,dy*s*0.72+A.rr(0,0.5),(dx*Math.sin(a)+dz*Math.cos(a))*s,r*0.55,hex,depth-1);
  }
  return [bx,by,bz];
 }

 /* ---- 2a. Larkspur Head: the roof of the basin, and the only thing that names the skyline ---- */
 /* A sweep of groundH puts the highest honest ground in Kestrel Basin here — eleven metres,
    six and a half above its own surroundings, a hundred and seventy west of the ranch gate and
    gentle enough to canter up. A cairn to mark it, a finger-post that tells you what the climb
    bought, and a horseshoe of drystone to get out of the wind in. */
 landmark({
  id:'larkspur',name:'Larkspur Head',glyph:'⛰️',mapLabel:'⛰️ Larkspur Head',labelDz:-15,
  x:-172,z:-4,clear:9,seed:1207,label:'⛰️ Larkspur Head',labelY:6.4,tall:11,reach:16,mini:'#e8d7a8',
  colliders:[[0,0,2.0],[-8,-2.5,4.0]],
  blurb:'The highest honest ground in Kestrel Basin, and no sort of hill at all by the standards of anything on the skyline — but it is the one you can ride up. On a clear morning the whole valley lies under you: the ranch weathervane, the pale bend of the river, the Cottonwood roofs, and the Kestrel Horn standing over the lot of it. Somebody has been adding a stone to the cairn for a very long time.',
  arrive:'The finger-post names five things and swears the Kestrel Horn is forty miles off.',
  build(A,at){
   A.patch(0,0,13,DIRT,DIRT_RIM,0.07,22,3);
   cairn(A,0,0,4.4,1.75,at);
   /* The finger-post beside it stands with all the others in world-paths: true boards, true bearings. */
   P.headPost={x:at.x+4.6,z:at.z+1.8,horn:bearingOf('horn'),sisters:bearingOf('sisters'),ambersgate:bearingOf('ambersgate')};
   /* The shelter: a horseshoe of drystone open toward the ranch, so it breaks the westerly and
      you can still see the thing you came up here to look at. */
   const open=Math.atan2(-at.x,-at.z),cx=-8,cz=-2.5,gate=a=>Math.abs(((a-open+Math.PI*3)%(Math.PI*2))-Math.PI)>2.35;
   for(let j=0;j<6;j++){
    const n=j===5?34:28+j%2,h=.19;
    for(let k=0;k<n;k++){
     const a=(k+(j%2)*.5+A.rr(-.12,.12))/n*Math.PI*2;if(gate(a))continue;
     const rr=3.5+Math.sin(k*2.1)*.05,sx=cx+Math.cos(a)*rr,sz=cz+Math.sin(a)*rr,gy=groundH(at.x+sx,at.z+sz)-at.y;
     if(j===5)A.stone(.17,.34,.56,k%4?STONE:STONE_L,sx,gy+h*5+.13,sz,A.rr(-.06,.06),Math.PI/2-a+A.rr(-.1,.1),A.rr(-.22,.10),A.rr(.9,1.1));   // the coping, on edge
     else A.stone(.80*A.rr(.8,1.1),h*A.rr(1.1,1.35),(.66-j*.035)*A.rr(.92,1.08),k%5===1?MOSS:k%3?STONE:STONE_D,sx,gy+h*(j+.42),sz,A.rr(-.05,.05),Math.PI/2-a+A.rr(-.07,.07),A.rr(-.05,.05),A.rr(.84,1.1));
    }
   }
   {const y=groundH(at.x+cx,at.z+cz)-at.y;A.stone(.8,.42,.7,STONE_D,cx-.5,y+.12,cz,0,.4,0);A.stone(.7,.42,.75,STONE,cx+.6,y+.12,cz+.1,0,1.2,0);A.stone(2.3,.20,1.05,STONE_L,cx,y+.42,cz,.01,.3,.015);}   // the table stone inside it
   scatter(A,at,16,4.5,12,.62);
   const o=[Math.sin(open),Math.cos(open)];
   A.worn([[2.4,0],[1.7,1.7],[0,2.4],[-1.7,1.7],[-2.4,0],[-1.7,-1.7],[0,-2.4],[1.7,-1.7],[2.4,0]],1.3);A.worn([[1.6,1.6],[4.4,3.2]],1.1);A.worn([[cx,cz],[cx+o[0]*4.5,cz+o[1]*4.5],[-1,3]],1.2);
  }});

 /* ---- 2b. the Chalk Mare, on a bluff that had to be built to hold her ---- */
 const SCARP={x:-76,z:172,len:112,depth:76,h:14,crest:0.50};
 /* Keep the down and viewing stone on deterministic ground clear of roads, race routes,
    arenas and build plots. The hill's heightfield becomes ridable ground. Planting and
    streamed replacements respect its clearance zones instead of moving the landmark. */
 function routeSegs(){
  const out=[],R=T.RACE_ROUTES||{};
  const add=pl=>{for(let i=0;i<pl.length;i++){const a=pl[i],b=pl[(i+1)%pl.length];if(a&&b)out.push([a[0],a[1],b[0],b[1]]);}
   if(pl.length>1&&pl[0]&&pl[1]){const a=pl[0],b=pl[1],L=hyp(a[0],a[1],b[0],b[1])||1;out.push([a[0]-(b[0]-a[0])/L*14,a[1]-(b[1]-a[1])/L*14,a[0],a[1]]);}};
  for(const k in R)if(Array.isArray(R[k]))add(R[k]);
  try{const GS=G.events2&&G.events2.GAUNTLET_SEASONS;if(GS)for(const k in GS){const d=GS[k];if(d&&Array.isArray(d.pts)&&!R[d.route])add(d.pts);}}catch(e){}
  return out;
 }
 const segDist=(x,z,s)=>{const dx=s[2]-s[0],dz=s[3]-s[1],l2=dx*dx+dz*dz||1e-6;let t=((x-s[0])*dx+(z-s[1])*dz)/l2;t=t<0?0:t>1?1:t;return hyp(x,z,s[0]+dx*t,s[1]+dz*t);};
 function fixedFree(x,z,pad,segs){
  if(W.pathDist(x,z)<pad+4)return false;
  if(Math.abs(z-W.riverZ(x))<pad+12)return false;
  if(z<=172&&Math.abs(x-W.streamX(z))<pad+12)return false;
  if(hyp(x,z,20,16)<pad+10||W.loonLake?.containsWater(x,z,pad+5.5))return false;
  for(const sg of segs)if(segDist(x,z,sg)<pad+6)return false;
  for(const rg of T.REGIONS){const v=rg.venue;if(!v)continue;const home=rg.id==='ranch',A=(home?30:20)+pad+6,B=(home?25:15)+pad+6;if(((x-v.x)/A)**2+((z-v.z)/B)**2<1||(!home&&Math.abs(x-v.x)<8+pad&&z>v.z&&z<v.z+27+pad))return false;}
  for(const c of placementColliders())if(c&&(c.landform||bootLandforms.has(c))&&hyp(x,z,c.x,c.z)<c.r+pad)return false;
  /* the ranches a player can own or build on: every 12 m plot, every pasture and every barn row */
  const RG=G.ranch||{};
  for(const k in (RG.SLOTS||{})){const q=RG.SLOTS[k];if(Math.abs(x-q.x)<8+pad&&Math.abs(z-q.z)<8+pad)return false;}
  for(const r of (RG.RANCHES||[])){const a=r.past,b=r.barn;if(a&&x>a.x1-2-pad&&x<a.x2+2+pad&&z>a.z1-2-pad&&z<a.z2+2+pad)return false;
   if(b&&Math.abs(x-b.x)<5+pad&&z>b.z0-5-pad&&z<b.z0+b.step*b.n+5+pad)return false;}
  return true;
 }
 function fixedSite(cx,cz,maxR,fits){
  for(let r=0;r<=maxR;r+=6)for(let k=0;k<(r?16:1);k++){const a=k/16*Math.PI*2+r*0.37,x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r;if(fits(x,z))return [+x.toFixed(2),+z.toFixed(2)];}
  return null;
 }
 P.clearZones=P.clearZones||[];
 {
  const segs=routeSegs();
  const frame=(cx,cz)=>{const f=Math.atan2(cx,cz);return {f,ax:Math.cos(f),az:-Math.sin(f),ox:Math.sin(f),oz:Math.cos(f)};};
  const scarpFits=(cx,cz)=>{const F=frame(cx,cz);
   for(let u=-56;u<=56;u+=8)for(let t=0;t<=1.001;t+=0.1){const v=(t-0.5)*SCARP.depth;if(!fixedFree(cx+F.ox*v+F.ax*u,cz+F.oz*v+F.az*u,2,segs))return false;}
   const sx=cx-F.ox*95,sz=cz-F.oz*95;for(let k=0;k<9;k++){const a=k/8*Math.PI*2,rr=k?7:0;if(!fixedFree(sx+Math.cos(a)*rr,sz+Math.sin(a)*rr,2,segs))return false;}
   return true;};
  const at=fixedSite(SCARP.x,SCARP.z,44,scarpFits);
  SCARP.sited=!!at; if(at){SCARP.x=at[0];SCARP.z=at[1];}
  const face=Math.atan2(SCARP.x,SCARP.z);                 // outward: away from the middle of the basin
  const ax=Math.cos(face),az=-Math.sin(face),ox=Math.sin(face),oz=Math.cos(face);
  const y0=groundH(SCARP.x,SCARP.z);
  // Share the live pasture material, including rain, worn tracks and quality settings.
  // Interpolate its vertex colour from the same two triangles used by terrainH.
  const pasture=scene.getObjectByName('Pasture terrain'),color= pasture.geometry.attributes.color;
  const n=pasture.geometry.parameters.widthSegments,step=1000/n;
  const groundColorAt=(x,z,out,rise=0)=>{
   const gx=(x+500)/step,gz=(z+500)/step,ix=Math.max(0,Math.min(n-1,Math.floor(gx))),iz=Math.max(0,Math.min(n-1,Math.floor(gz)));
   const fx=gx-ix,fz=gz-iz,a=iz*(n+1)+ix,b=a+n+1,c=b+1,d=a+1;
   const ids=fx+fz<=1?[a,d,b]:[c,b,d],weights=fx+fz<=1?[1-fx-fz,fx,fz]:[fx+fz-1,1-fx,1-fz];
   out.setRGB(...[0,1,2].map(k=>ids.reduce((sum,id,j)=>sum+color.array[id*3+k]*weights[j],0)));
   const turf=THREE.MathUtils.smoothstep(rise,.12,1.7),lum=Math.max(out.r,out.g,out.b);
   out.r+=(lum*.94-out.r)*turf;out.g+=(lum*.98-out.g)*turf;out.b+=(lum*.89-out.b)*turf;return out;
  };
  const down=createChalkDown({THREE,site:SCARP,baseHeight:W.terrainH,groundMaterial:pasture.material,groundColorAt});
  scene.add(down.root);W.groundSurfaces.push(down.heightAt);P.chalkDown=down;window.__chalkCut=down.isChalk;window.__chalkReliefAt=down.reliefAt;
  P.SCARP=SCARP;configureChalkGrazing(SCARP);
  /* The viewing stone, sixty metres off the toe of the scarp. That distance is the whole point
     of it: from the foot she is a white smear, and from here she is a horse. Its patch was checked with the mound's
     footprint, so it stands exactly there (fixed) instead of shuffling round whatever tree grew on it. */
  const vx=+(SCARP.x-ox*95).toFixed(2),vz=+(SCARP.z-oz*95).toFixed(2);
  /* What course-clear takes off the mound and the stone's patch: a tree whose foot is buried under a metre of chalk down
     otherwise pokes its crown out of the slope. Raised ground only, from the same profile the mesh is built from. */
  P.clearZones.push(down.planningContains);
  // Keep a widening sightline from the viewing stone to the figure clear of trees.
  P.clearZones.push((x,z)=>{const dx=x-SCARP.x,dz=z-SCARP.z,u=dx*ax+dz*az,v=dx*ox+dz*oz;return v>-100&&v<-12&&Math.abs(u)<9+(v+100)*.20;});
  P.clearZones.push((x,z)=>hyp(x,z,vx,vz)<7.5);
  landmark({
   id:'chalkmare',name:'The Chalk Mare',glyph:'🐎',mapLabel:'🐎 The Chalk Mare',labelDz:16,
   x:vx,z:vz,fixed:!!SCARP.sited,clear:5,maxR:18,seed:812,label:'🐎 The Chalk Mare',labelY:3.6,labelW:4.4,tall:19,reach:17,mini:'#f4f0e0',
   colliders:[[0,0,1.2]],
   blurb:'Twenty-three metres of galloping mare scoured into the chalk of Whitehorse Scarp, and nobody at the ranch will tell you who cut her. Grandpa Wren says the grass has to be pared back every spring or she closes over in a season; that somebody always does it; and that in seventy years he has never once seen who.',
   arrive:'Follow the down to see the chalk cutting up close, or look back from the viewing stone.',
   build(A,a2){
    A.patch(0,0,7,DIRT,DIRT_RIM,0.07,16,2);
    A.stone(1.7,1.62,.86,STONE_L,0,.62,0,.10,face,.04);
    A.stone(.9,.5,.7,STONE_D,ax*1.05,.14,az*1.05,0,face+.4,0);A.stone(.7,.36,.6,MOSS,-ax*1.0,.10,-az*1.0,.1,face-.3,0);
    {const w=.88,h=.40,B=A.at(0,0,0,face+Math.PI);                  // a cast plate on the side where you stand
     B.box(w,h,.03,IRON_D,0,.84,.452,-.10,0,0,.62);for(const sx of[-1,1])for(const sy of[-1,1])B.box(.028,.028,.014,GALV,sx*(w/2-.035),.84+sy*(h/2-.035),.471+sy*.018*-1,-.10,0,0,.9);
     const plate=paintedName(THREE,{text:'THE CHALK MARE',width:.74,height:.15,ink:'#d9cda6',font:'600 96px Georgia,serif',wear:.12,anisotropy});
     if(plate){const g=new THREE.Group();g.rotation.y=face+Math.PI;plate.position.set(0,.845,.472);plate.rotation.x=-.10;g.add(plate);(A.signs||=[]).push(g);}}
    bench(A,a2,-ox*3.1,-oz*3.1,face,2.4);                 // a bench, because the only thing to do here is look
    scatter(A,a2,9,2.6,7,.46);
    A.worn([[-ox*2.2-ax*1.2,-oz*2.2-az*1.2],[-ox*2.2+ax*1.2,-oz*2.2+az*1.2]],1.3);A.worn([[-ox*1.6,-oz*1.6],[ox*1.7+ax*.9,oz*1.7+az*.9]],.9);
   }});
 }

 /* ---- 2c. Kestrel Water Tower: the tallest thing anybody out here ever built ---- */
 landmark({
  id:'watertower',name:'Kestrel Water Tower',glyph:'🗼',mapLabel:'🗼 Water Tower',labelDz:-15,
  x:308,z:-20,clear:8,seed:3301,label:'🗼 Kestrel Water Tower',labelY:9.2,tall:26,reach:16,mini:'#cfd8e0',
  colliders:[[4,4,0.9],[-4,4,0.9],[4,-4,0.9],[-4,-4,0.9],[4.6,2.6,2.3]],
  blurb:'Twenty-six metres of riveted steel on four splayed legs, in the middle of nowhere in particular, filled by a windpump that gave up years ago. The valley uses it as a landmark and for nothing else: from Larkspur Head it is the only vertical line east of the river, and every set of directions anybody gives you out here begins "make for the tower".',
  arrive:'The trough under it still fills. Somebody keeps it that way.',
  build(A,at){
   A.patch(0,0,9.5,'#9a8c72',DIRT_RIM,0.06,20,3);
   /* Four girder legs up to the shell itself, ties and struts between them, a riser down the middle, a riveted drum with a
      dished bottom, a walk with a railing round it and a lead roof: the way they were built from Kansas to the coast. */
   const TOP=15.4,R=4.05,FOOT=4*Math.SQRT2,HEAD=4.24,DECK=TOP+.95,lean=y=>FOOT+(HEAD-FOOT)*(y-.35)/(DECK-.35);
   const leg=(f,y,out=0)=>{const a=f*Math.PI/2+Math.PI/4,r=lean(y)+out;return[Math.cos(a)*r,y,Math.sin(a)*r];};
   for(let f=0;f<4;f++){
    const a=f*Math.PI/2+Math.PI/4,p=leg(f,.35),q1=leg(f,DECK+.5),g=groundH(at.x+p[0],at.z+p[2])-at.y;
    A.box(1.25,1.0,1.25,CONCRETE,p[0],g-.20,p[2],0,-a);A.box(.62,.05,.62,IRON_D,p[0],Math.max(.33,g+.32),p[2],0,-a);
    A.bar(dress.girder,...p,...q1,.34,IRON,0);
    for(let j=0;j<4;j++){const y=[.55,5.2,10.3,TOP-.3][j],c=leg(f,y);A.box(.40,.62,.40,IRON_D,...c,0,-a,0,.92);}
   }
   for(let j=0;j<3;j++){const y0=[.55,5.2,10.3][j],y1=[5.2,10.3,TOP-.3][j];
    for(let f=0;f<4;f++){
     A.bar(dress.angle,...leg(f,y0),...leg(f+1,y1),.075,IRON_D,0,.95);A.bar(dress.angle,...leg(f+1,y0,.05),...leg(f,y1,.05),.075,IRON_D,0,.95);
     if(j<2)A.bar(dress.girder,...leg(f,y1),...leg(f+1,y1),.20,IRON,0);
     const m=[0,1,2].map(i=>(leg(f,(y0+y1)/2)[i]+leg(f+1,(y0+y1)/2)[i])/2);A.box(.30,.30,.045,IRON_D,...m,0,-(f+1)*Math.PI/2+Math.PI/2,Math.PI/4,.9);
    }}
   A.shape(turned(THREE,[[R,0],[R,6.9]],64),'#aab3ac',0,TOP,0,0,0,0,1);
   for(const y of[0,6.9])A.shape(turned(THREE,[[R,-.10],[R+.09,-.10],[R+.09,.10],[R,.10]],64),IRON,0,TOP+y,0);
   A.shape(turned(THREE,Array.from({length:9},(_,i)=>{const a=(i/8-1)*Math.PI/2;return[Math.max(.0,Math.cos(a)*R),Math.sin(a)*1.75];}),48,true),IRON,0,TOP,0,0,0,0,.94);
   A.shape(turned(THREE,[[4.05,-.02],[4.46,-.10],[4.46,0],[0,2.05]],48),'#8b3f33',0,TOP+6.98,0);
   for(let k=0;k<16;k++){const a=k/16*Math.PI*2;A.strut(Math.cos(a)*4.44,TOP+7.0,Math.sin(a)*4.44,Math.cos(a)*.3,TOP+8.91,Math.sin(a)*.3,.026,.026,'#8b3f33',4,.82);}
   A.shape(turned(THREE,[[.42,0],[.42,.42],[.60,.46],[.60,.52],[0,.86]],20),IRON_D,0,TOP+8.72,0);                       // the vent on the crown
   A.cyl(.03,.03,1.5,6,IRON_D,0,TOP+10.2,0);for(const a of[0,Math.PI/2])A.box(.9,.028,.028,IRON_D,0,TOP+10.1,0,0,a+.3,0);
   A.shape(cutSheet(THREE,[[-.78,-.05],[-.35,.02],[-.30,.40],[-.12,.62],[.0,.22],[.20,.20],[.36,.28],[.50,.20],[.44,.10],[.22,-.06],[-.10,-.14],[-.52,-.13]],.03),'#a4763a',0,TOP+10.98,0,0,.5,0,1.1);   // a kestrel on the vane
   /* The walk round it, on brackets, with a railing; the ladder goes up the outside of one leg and through the hatch. */
   A.shape(turned(THREE,[[R,-.05],[4.98,-.05],[4.98,0],[R,0]],64),'#6b6f66',0,DECK,0);
   A.shape(turned(THREE,[[4.98,-.14],[5.03,-.14],[5.03,.10],[4.98,.10]],64),IRON,0,DECK,0);
   for(const y of[.56,1.08])A.tor(4.98,.026,64,IRON,0,DECK+y,0,Math.PI/2,0,0,.95);
   for(let k=0;k<24;k++){const a=(k+.5)/24*Math.PI*2,c=Math.cos(a),d=Math.sin(a);A.cyl(.024,.024,1.08,6,IRON,c*4.98,DECK+.54,d*4.98);if(k%2)A.bar(dress.angle,c*4.94,DECK-.06,d*4.94,c*(R+.02),DECK-.85,d*(R+.02),.06,IRON_D,0);}
   {const a=Math.PI/4,tx=-Math.sin(a)*.21,tz=Math.cos(a)*.21,lo=leg(0,.4,.46),hi=leg(0,DECK+1.15,.46);
    for(const s of[-1,1])A.strut(lo[0]+tx*s,lo[1],lo[2]+tz*s,hi[0]+tx*s,hi[1],hi[2]+tz*s,.024,.024,IRON,6);
    for(let k=1;k<54;k++){const t=k/54,p=lo.map((v,i)=>v+(hi[i]-v)*t);A.strut(p[0]+tx,p[1],p[2]+tz,p[0]-tx,p[1],p[2]-tz,.014,.014,IRON_D,4);}
    for(const y of[3,6,9,12,15])for(const s of[-1,1]){const p=leg(0,y,.46),i=leg(0,y,.1);A.strut(p[0]+tx*s,y,p[2]+tz*s,i[0]+tx*s*.5,y,i[2]+tz*s*.5,.016,.016,IRON_D,4);}}
   /* The riser, wide as a barrel, and the small pipe that still fills the trough. */
   A.shape(turned(THREE,[[.55,0],[.55,TOP-1.6]],24),'#8f9894',0,0,0,0,0,0,.96);
   A.shape(turned(THREE,[[.95,-.4],[.95,.22],[.60,.30]],24),CONCRETE,0,0,0);for(const y of[.34,5.2,10.3])A.shape(turned(THREE,[[.56,-.05],[.66,-.05],[.66,.05],[.56,.05]],24),IRON_D,0,y,0);
   const ty=groundH(at.x+4.6,at.z+2.6)-at.y,TX=2.98,TZ=2.72;
   A.strut(.3,ty+1.12,.27,TX,ty+1.12,TZ,.05,.05,IRON_D,8);A.strut(TX,ty+1.16,TZ,TX+.28,ty+.86,TZ+.02,.055,.055,IRON_D,8);A.strut(TX-.3,-.2,TZ-.27,TX-.3,ty+1.12,TZ-.27,.035,.035,IRON_D,6);
   A.tor(.10,.016,14,'#8b3f33',TX-.55,ty+1.34,TZ-.50,Math.PI/2,0,0);A.strut(TX-.55,ty+1.12,TZ-.5,TX-.55,ty+1.34,TZ-.5,.014,.014,IRON_D,5);   // the tap
   trough(A,4.6,ty,2.6,.2,3.6,.56,1.15);
   for(const pz of[1.0,4.2]){const y=groundH(at.x+6.9,at.z+pz)-at.y;A.cyl(.075,.085,1.5,9,TIMBER_D,6.9,y+.55,pz);}
   {const y=groundH(at.x+6.9,at.z+2.6)-at.y;A.cyl(.055,.06,3.5,9,TIMBER,6.9,y+1.16,2.6,Math.PI/2,0,0);for(const pz of[1.0,4.2])A.tor(.085,.012,10,IRON_D,6.9,y+1.16,pz,.2,0,0);}
   for(const yaw of[-1.32,-1.32+Math.PI]){const name=paintedName(THREE,{text:'KESTREL',width:6.6,height:1.75,radius:R+.012,ink:'#7d2f27',font:'700 236px Georgia,serif',wear:.42,anisotropy});if(name){const g=new THREE.Group();name.position.y=TOP+4.0;g.rotation.y=yaw;g.add(name);(A.signs||=[]).push(g);}}
   scatter(A,at,7,6.5,10,.34);
   A.worn([[2.4,1.2],[4.9,.9],[7.6,1.6],[7.9,3.6],[5.2,4.5],[2.6,3.9]],1.5);A.worn([[.6,-1.6],[2.4,1.2]],.8);
  }});

 /* ---- 2d. the Thunder Oak ---- */
 const THUNDER=landmark({
  id:'thunderoak',ownArt:true,name:'The Thunder Oak',glyph:'⚡',mapLabel:'⚡ The Thunder Oak',labelDz:15,
  x:4,z:-188,clear:7,seed:6607,label:'⚡ The Thunder Oak',labelY:6.6,tall:17,reach:15,mini:'#9a7a5a',
  colliders:[[0,0,2.5],[3.4,2.2,1.0]],
  blurb:'It was the biggest oak between the ranch and the pines until the storm in the spring of the flood, and it is still the biggest thing standing on this stretch of meadow. The lightning went straight down the heart of it and opened the bole like a log split for the fire. Both halves are alive at the tips; one bough on the south side leafs out every year as though nothing had happened. People have been tying things to it ever since.',
  arrive:'Somebody has left a ribbon. There are a very great many ribbons.',
  build(A,at){
   A.worn([[3.4,-2.2],[4.2,.4],[3.3,3.6],[.6,4.4],[-2.8,3.4]],1.2);
   A.patch(0,0,13,'#4d4033','#77804e',0.07,24,3);        // the burn, still bare after all this time
   /* The split. Both halves start a metre apart on the root plate and lean away hard: the
      first pass had them almost touching all the way up and the tree read as one trunk, which
      throws away the only thing about it worth riding out to see. The charcoal runs up the
      inside faces, which is the way the lightning went. */
   const LEAN=[1.30,1.05,0.78,0.50];
   for(const side of [-1,1]){
    let x=side*0.95,y=1.05,z=0,r=1.28;
    for(let k=0;k<4;k++){
     const nx=x+side*LEAN[k],ny=y+3.5-k*0.55,nz=z+(k===1?0.6*side:k===2?-0.45*side:0);
     A.strut(x,y,z,nx,ny,nz,r,r*0.66,'#5c4a38',9);
     A.strut(x-side*(r*0.62),y,z,nx-side*(r*0.62),ny,nz,r*0.46,r*0.30,k<2?'#241d18':'#3a2e23',6);
     x=nx;y=ny;z=nz;r*=0.66;
    }
    for(let b=0;b<4;b++){
     const a=side*(0.6+b*0.5)+A.rr(-0.3,0.3);
     bough(A,x,y-A.rr(0,1.2),z,Math.sin(a)*A.rr(2.2,4.0),A.rr(1.2,3.0),Math.cos(a)*A.rr(2.2,4.0),r*0.8,'#57462f',2);
    }
   }
   for(let k=0;k<9;k++){const a=k/9*Math.PI*2+0.3;       // roots, so it grows rather than stands planted
    A.strut(Math.sin(a)*0.7,1.15,Math.cos(a)*0.7,Math.sin(a)*A.rr(2.4,3.8),0.05,Math.cos(a)*A.rr(2.4,3.8),0.38,0.14,'#5c4a38',6);}
   A.cyl(2.4,3.1,1.3,14,'#584634',0,0.5,0,0,0,0,0.94);   // the root plate the two halves stand on
   /* The one bough that still leafs, and the stub of the one that does not. Fourteen small
      canopies spread along its length: a pile of them at the tip reads as a bunch of grapes,
      which is what the first pass got, and a full crown would cost as much as a real tree. */
   const tip=bough(A,1.6,6.4,0.7,3.6,2.6,2.4,0.38,'#57462f',1);
   for(let k=0;k<14;k++){const t=0.25+A.rr(0,0.85);
    A.sph(A.rr(0.55,1.15),A.rr(0.40,0.72),A.rr(0.55,1.15),k%3?'#4f6d39':'#5f8043',
     1.6+(tip[0]-1.6)*t+A.rr(-1.3,1.3),6.4+(tip[1]-6.4)*t+A.rr(-0.5,1.0),0.7+(tip[2]-0.7)*t+A.rr(-1.3,1.3));}
   /* The shrine at the foot: a boulder, three posts, and the ribbons. */
   rock(A,3.4,0.62,2.2,1.9,1.25,1.5,STONE,0.7);
   for(let k=0;k<3;k++){const px=2.0+k*1.4,pz=4.4-k*0.5;
    A.cyl(0.08,0.10,1.9,6,TIMBER_D,px,0.95,pz);
    for(let r2=0;r2<4;r2++)A.box(0.06,A.rr(0.5,1.0),0.02,['#b8433a','#3a6a9a','#d8b24a','#6a9a5a'][r2],px+A.rr(-0.1,0.1),1.55-r2*0.12,pz+A.rr(-0.12,0.12),0,A.rr(0,3),A.rr(-0.25,0.25),1.15);}
   for(let k=0;k<5;k++){const a=A.rr(0,6.3),r2=A.rr(4,9),sx=Math.cos(a)*r2,sz=Math.sin(a)*r2;
    rock(A,sx,groundH(at.x+sx,at.z+sz)-at.y+0.16,sz,A.rr(0.5,1.1),A.rr(0.3,0.5),A.rr(0.5,1.0),STONE_D);}
  }});

 // Preserve the landmark's view into its split; late forest passes respect this gap.
 P.clearZones.push((x,z)=>Math.hypot(x-THUNDER.x,z-THUNDER.z)<6.8);

 /* ---- 2e. the Whistling Windmill ---- */
 const MILL=landmark({
  id:'windmill',name:'The Whistling Windmill',glyph:'🌀',mapLabel:'🌀 The Windmill',labelDz:-15,
  x:330,z:-120,clear:8,seed:4409,label:'🌀 The Whistling Windmill',labelY:8.4,tall:21,reach:16,mini:'#d8cfa8',
  colliders:[[1.9,1.9,0.8],[-1.9,1.9,0.8],[1.9,-1.9,0.8],[-1.9,-1.9,0.8],[5.2,0,3.6]],
  blurb:'A steel windpump on a lattice tower, hauling water out of the ground for a stock tank nobody has driven cattle to in years. The head bearing has a flat spot in it, and every third turn it lets out a note like somebody blowing across a bottle. That is how you find the place in fog, and why nobody who has camped here twice camps here again.',
  arrive:'The tank is full and clean. Your horse has opinions about that.',
  build(A,at){
   A.patch(0,0,8,'#8a7a5e',DIRT_RIM,0.06,18,3);
   const TOP=14.6,FOOT=1.9*Math.SQRT2,HEAD=.44*Math.SQRT2,leg=(f,y)=>{const a=f*Math.PI/2+Math.PI/4,r=FOOT+(HEAD-FOOT)*(y-.2)/(TOP-.2);return[Math.cos(a)*r,y,Math.sin(a)*r];};
   const inward=f=>[Math.PI/2,Math.PI,-Math.PI/2,0][f%4];
   for(let f=0;f<4;f++){
    const p=leg(f,.2),g=groundH(at.x+p[0],at.z+p[2])-at.y;A.box(.62,.9,.62,CONCRETE,p[0],g-.27,p[2],0,.1*f);
    A.bar(dress.angle,...p,...leg(f,TOP+.35),.13,GALV,inward(f),.92);
   }
   const Y=[.5,3.2,5.8,8.2,10.4,12.4,14.2];
   for(let j=0;j<6;j++)for(let f=0;f<4;f++){
    A.bar(dress.angle,...leg(f,Y[j]),...leg(f+1,Y[j+1]),.042,GALV,0,.80);A.bar(dress.angle,...leg(f+1,Y[j]),...leg(f,Y[j+1]),.042,GALV,0,.80);
    A.bar(dress.angle,...leg(f,Y[j+1]),...leg(f+1,Y[j+1]),.065,GALV,0,.86);
   }
   for(let i=0;i<7;i++)if(i!==3)A.box(1.72,.045,.225,TIMBER,A.rr(-.03,.03),TOP-.86,(i-3)*.24,0,0,0,A.rr(.85,1.1));for(const s of[-1,1])A.box(.09,.09,1.7,TIMBER_D,s*.70,TOP-.93,0);   // the platform a man stood on to grease it
   for(const s of[-1,1])A.strut(leg(1,.6)[0]+.18+s*.17,.6,leg(1,.6)[2]+.10,leg(1,TOP-.8)[0]+.18+s*.17,TOP-.8,leg(1,TOP-.8)[2]+.10,.014,.014,GALV,5);
   for(let k=0;k<44;k++){const y=.75+k*.30,p=leg(1,y);A.strut(p[0]+.01,y,p[2]+.10,p[0]+.35,y,p[2]+.10,.010,.010,GALV,4);}
   A.shape(turned(THREE,[[.30,-.55],[.30,-.10],[.36,0],[.36,.12],[.22,.18]],20),IRON_D,0,TOP+.45,0);                       // the turntable
   A.shape(turned(THREE,[[0,-.46],[.30,-.42],[.36,-.30],[.36,.30],[.30,.42],[0,.46]],18),IRON,0,TOP+.92,.10,Math.PI/2,0,0,1.0);       // the gearbox the whistle lives in
   A.shape(turned(THREE,[[.30,0],[.33,.05],[.24,.28],[0,.38]],18,true),IRON,0,TOP+1.18,.02);
   A.cyl(.075,.075,.95,10,IRON_D,0,TOP+.9,.92,Math.PI/2,0,0);
   A.bar(dress.angle,0,TOP+1.02,-.25,0,TOP+1.10,-3.3,.085,GALV,0);A.strut(0,TOP+1.5,.1,0,TOP+1.62,-2.7,.016,.016,GALV,5);   // the tail boom and its stay
   A.shape(cutSheet(THREE,[[2.15,-.16],[2.75,-.62],[4.35,-.92],[4.10,0],[4.35,.92],[2.75,.62],[2.15,.16]],.022),'#8b3f33',0,TOP+1.14,0,0,Math.PI/2,0,1.0);
   for(const y of[-.42,.42])A.box(.05,.045,1.5,GALV,0,TOP+1.14+y,-3.45);
   for(const side of[-1,1]){const name=paintedName(THREE,{text:'KESTREL',width:1.36,height:.42,ink:'#efe6cf',font:'700 208px Georgia,serif',wear:.42,anisotropy});if(name){name.position.set(side*.016,TOP+1.14,-3.36);name.rotation.y=side*Math.PI/2;(A.signs||=[]).push(name);}}
   A.cyl(.022,.022,TOP-.6,6,GALV,0,TOP/2+.5,.0);         // the pump rod
   {const g=groundH(at.x,at.z)-at.y;A.box(1.1,.5,1.1,CONCRETE,0,g-.10,0);A.shape(turned(THREE,[[.17,0],[.17,.05],[.11,.09],[.11,.72],[.15,.76],[.15,.86],[.05,.92]],16),IRON_D,0,g+.15,0);
    A.strut(.05,g+.74,0,1.62,g+1.52,0,.034,.034,GALV,8);A.strut(1.60,g+1.52,0,2.36,g+1.50,0,.034,.034,GALV,8);A.strut(2.35,g+1.53,0,2.44,g+1.30,0,.036,.036,GALV,8);A.strut(1.60,g-.1,0,1.60,g+1.52,0,.026,.026,IRON_D,6);}
   /* The stock tank: rolled sheets, a round rim, and water to a hand below it. */
   const gy=groundH(at.x+5.2,at.z)-at.y;
   A.shape(tankWall(THREE,{radius:3.3,height:1.14,wave:.20,deep:.020,thick:.055,segments:56}),GALV,5.2,gy-.06,0,0,0,0,.94);
   A.shape(turned(THREE,[[3.27,0],[0,0]],48),WATER,5.2,gy+.98,0);
   for(let k=0;k<4;k++){const a=k*Math.PI/2+.5;A.box(.10,1.10,.02,GALV,5.2+Math.cos(a)*3.335,gy+.50,Math.sin(a)*3.335,0,Math.PI/2-a,0,.8);}
   scatter(A,{x:at.x,z:at.z,y:at.y},8,3.2,9.5,.30);
   {const ring=[];for(let k=0;k<=14;k++){const a=k/14*Math.PI*2;ring.push([5.2+Math.cos(a)*4.7,Math.sin(a)*4.7]);}A.worn(ring,1.7);A.worn([[0,-1.2],[0,1.6],[1.4,3.4]],1.0);}
  }});
 /* The fan turns, so it is the one piece that cannot be welded into the rest of the mill.
    Eighteen blades and two rims on a hub, built once at install, driven by a single rotation
    write per frame — and only when somebody is inside four hundred metres to see it turn. */
 const FAN=(()=>{
  const A=Acc(90210,MILL.x,MILL.y,MILL.z,dress),sail=windSail(THREE);
  A.shape(turned(THREE,[[0,-.20],[.16,-.20],[.20,-.10],[.20,.14],[.10,.22],[0,.24]],16),IRON,0,0,0,Math.PI/2,0,0);
  for(const [r,w] of[[2.36,.020],[1.16,.018]])A.tor(r,w,40,GALV,0,0,-.02,0,0,0,.82);
  for(let k=0;k<18;k++)A.shape(sail,GALV,0,0,0,0,0,k/18*Math.PI*2,.90+(k%5)*.035);
  for(let k=0;k<6;k++){const a=(k+.5)/6*Math.PI*2,c=Math.cos(a),d=Math.sin(a);for(const z of[-.16,.14])A.strut(c*.14,d*.14,z,c*2.36,d*2.36,-.02,.014,.014,GALV,5,.8);}
  const me=A.mesh();me.receiveShadow=false;
  me.position.set(MILL.x,MILL.y+15.5,MILL.z+1.42);
  scene.add(me);return me;
 })();
 P.FAN=FAN;
 {
  let spin=0;
  G.on('tick',dt=>{
   if(hyp(player.pos.x,player.pos.z,MILL.x,MILL.z)>400)return;   // one hypot is this landmark's whole per-frame cost
   spin+=dt*1.15;FAN.rotation.z=spin;
   dress.uniforms.dressTime.value+=dt;                   // and the water in both troughs, which lie on the same side of the basin
  });
 }

 /* ---- 2f. Wrenfell Keep ---- */
 /* A round tower whose height varies round the circle, so it is built and ruined in the same
    loop: a course of blocks is laid only where the wall still stands that high. The doorway is
    an angular window everything skips, which means you can ride in through it — the collider
    ring has the same gap in it. */
 landmark({
  id:'wrenfell',ownArt:true,name:'Wrenfell Keep',glyph:'🏰',mapLabel:'🏰 Wrenfell Keep',labelDz:-15,
  x:-280,z:-90,clear:9,seed:8821,label:'🏰 Wrenfell Keep',labelY:9.0,tall:22,reach:17,mini:'#b8b0a0',
  blurb:'Nobody in Cottonwood can tell you who the Wrenfells were, only that the tower was here before the ranch, the village, the bridge and the road, and that the stone is not from this valley. Twenty-two metres on the north side, five on the south where it came down, and a doorway you can ride a horse through without ducking. Whatever it was built to watch for is not coming.',
  arrive:'The stair climbs seven steps and then goes nowhere at all.',
  build(A,at){
   const R=5.2,TH=1.15,DOOR=Math.PI*0.5,N=30;
   const inDoor=a=>Math.abs(((a-DOOR+Math.PI*3)%(Math.PI*2))-Math.PI)>Math.PI-0.30;
   /* Tall on one bearing and fallen away round to the other. A plain cosine gave a perfectly
      even rake all the way round and the tower read as a spiral staircase; the two noise
      octaves break the top into courses that end where they happen to end, which is what a
      ruin looks like. */
   const hAt=a=>Math.max(2.4,3.8+8.4*(1+Math.cos(a-Math.PI*1.45))
    +ridged(Math.cos(a)*9+11,Math.sin(a)*9)*5.6+ridged(Math.cos(a)*23+5,Math.sin(a)*23)*2.4-2.8);
   for(let k=0;k<N;k++){
    const a=k/N*Math.PI*2,top=hAt(a),dr=inDoor(a);
    /* Merlons on the stretch that is still nearly full height — three teeth left of a parapet
       is the difference between a broken tower and a chimney. Seated on the last course the
       wall actually reaches rather than at top+0.9, which left them hanging in the air. */
    if(top>17.5&&k%2===0){const last=0.30+(Math.floor(top/0.85)-1)*0.85;
     A.box(1.26,1.5,TH*0.9,STONE_L,Math.cos(a)*R,last+1.12,Math.sin(a)*R,0,Math.PI/2-a,0,1.03);}
    for(let c2=0;c2<Math.floor(top/0.85);c2++){
     const y=0.30+c2*0.85;
     if(dr&&y<3.7)continue;                               // the doorway
     if(Math.abs(((a-DOOR-1.9+Math.PI*3)%(Math.PI*2))-Math.PI)>Math.PI-0.09&&y>7.5&&y<9.6)continue;   // a window slit
     const jr=R+A.rr(-0.06,0.06);
     A.box(1.36,0.80,TH,c2%2?STONE:STONE_D,Math.cos(a)*jr,y,Math.sin(a)*jr,A.rr(-0.02,0.02),Math.PI/2-a,A.rr(-0.02,0.02),c2%3?1:0.93);
    }
    if(dr){                                               // the arch over it
     A.box(1.40,0.42,TH*1.1,STONE_L,Math.cos(a)*R,3.80,Math.sin(a)*R,0,Math.PI/2-a,0,1.05);
     A.box(1.40,0.36,TH*1.05,STONE_D,Math.cos(a)*R,4.22,Math.sin(a)*R,0,Math.PI/2-a,0,0.96);
    }
   }
   A.cyl(R+0.5,R+0.9,0.55,26,STONE_D,0,0.18,0,0,0,0,0.92);
   for(let k=0;k<9;k++){const a=Math.PI*1.2+k*0.30,r2=R-TH-0.55;   // the stair, up the inside of the wall
    A.box(1.5,0.22,0.95,STONE_L,Math.cos(a)*r2,0.85+k*0.62,Math.sin(a)*r2,0,Math.PI/2-a,0,1.02);}
   A.strut(-3.2,5.8,1.0,2.6,4.4,-2.0,0.20,0.20,TIMBER_D,6);        // a floor beam, fallen
   for(let k=0;k<26;k++){                                // rubble, piled where the wall is lowest
    const a=A.rr(Math.PI*0.1,Math.PI*1.05),r2=R+A.rr(1.2,9.5),sx=Math.cos(a)*r2,sz=Math.sin(a)*r2;
    rock(A,sx,groundH(at.x+sx,at.z+sz)-at.y+A.rr(0.16,0.34),sz,A.rr(0.6,1.4),A.rr(0.35,0.75),A.rr(0.5,1.2),k%3?STONE:STONE_D);
   }
   for(const [a,len] of [[Math.PI*1.7,9],[Math.PI*0.05,7]]){       // two stubs of an outer wall, going nowhere
    for(let k=0;k<len;k++){const r2=R+2.5+k*1.25,sx=Math.cos(a)*r2,sz=Math.sin(a)*r2,hh=Math.max(0.5,2.3-k*0.22);
     A.box(1.3,hh,0.85,k%2?STONE:STONE_D,sx,groundH(at.x+sx,at.z+sz)-at.y+hh/2,sz,0,-a,0);}
   }
   for(let k=0;k<10;k++){const a=A.rr(Math.PI*1.15,Math.PI*1.85);  // ivy, on the side still standing
    A.sph(A.rr(0.5,1.1),A.rr(0.4,0.9),A.rr(0.3,0.6),'#44603c',Math.cos(a)*(R+0.3),A.rr(1,7),Math.sin(a)*(R+0.3),0,0,0,0.9);}
   for(let k=0;k<14;k++){const a=k/14*Math.PI*2;
    if(Math.abs(((a-DOOR+Math.PI*3)%(Math.PI*2))-Math.PI)>Math.PI-0.36)continue;
    W.colliders.push({x:at.x+Math.cos(a)*R,z:at.z+Math.sin(a)*R,r:1.5});}
  }});

 /* ---- 2g. the Nine Sisters ---- */
 landmark({
  id:'ninesisters',ownArt:true,name:'The Nine Sisters',glyph:'🗿',mapLabel:'🗿 The Nine Sisters',labelDz:15,
  x:-40,z:330,clear:16,seed:2299,label:'🗿 The Nine Sisters',labelY:7.6,tall:9,reach:21,mini:'#c8c2b4',
  blurb:'Nine stones in a ring on the open ground south of the river, and a tenth standing off on its own that the ring points at. It is the same rock as Wrenfell Keep and nobody knows where either of them came from. Ilse will tell you, at length and for free, that the King Stone lines up with midsummer sunrise. Grandpa Wren says it lines up with the pub at Barleyfold.',
  arrive:'Count them. Everybody counts them. Everybody gets nine.',
  build(A,at){
   const R=12.5;
   A.patch(0,0,17,'#7d8a52','#7d8a5a',0.05,26,3);
   A.worn?.([[0,10.4],[7.4,7.4],[10.4,0],[7.4,-7.4],[0,-10.4],[-7.4,-7.4],[-10.4,0],[-7.4,7.4],[0,10.4]],.8);A.worn?.([[-1.5,0],[1.5,0]],1.6);
   for(let k=0;k<9;k++){
    const a=k/9*Math.PI*2+0.22,sx=Math.cos(a)*R,sz=Math.sin(a)*R;
    const gy=groundH(at.x+sx,at.z+sz)-at.y,hh=3.7+((k*2)%5)*0.62,tilt=A.rr(-0.055,0.055);
    A.box(1.55,hh,0.92,k%2?STONE:STONE_L,sx,gy+hh/2,sz,tilt,Math.PI/2-a+A.rr(-0.2,0.2),tilt*0.7,0.98);
    A.box(1.22,hh*0.34,0.80,STONE_D,sx,gy+hh*0.90,sz,tilt,Math.PI/2-a+A.rr(-0.3,0.3),tilt,1.04);
    A.sph(0.6,0.16,0.5,MOSS,sx,gy+0.12,sz,0,Math.PI/2-a,0,0.95);
    W.colliders.push({x:at.x+sx,z:at.z+sz,r:1.1});
   }
   const ka=0.22+Math.PI*0.5,kx=Math.cos(ka)*24,kz=Math.sin(ka)*24,kgy=groundH(at.x+kx,at.z+kz)-at.y;
   A.box(2.0,8.2,1.15,STONE,kx,kgy+4.1,kz,0.07,Math.PI/2-ka,0.04,1.02);       // the King Stone, leaning
   A.box(1.6,1.5,1.0,STONE_D,kx+0.3,kgy+7.6,kz,0.07,Math.PI/2-ka+0.3,0.04,0.94);
   W.colliders.push({x:at.x+kx,z:at.z+kz,r:1.5});
   const fa=0.22+Math.PI*1.33,fx=Math.cos(fa)*(R+1.5),fz=Math.sin(fa)*(R+1.5);   // one sister down, where she fell
   A.box(4.6,0.85,1.3,STONE_L,fx,groundH(at.x+fx,at.z+fz)-at.y+0.45,fz,0.04,Math.PI/2-fa+1.3,0.03,1.0);
   for(let k=0;k<12;k++){const a=A.rr(0,6.3),r2=A.rr(2,16),sx=Math.cos(a)*r2,sz=Math.sin(a)*r2;
    A.sph(A.rr(0.2,0.5),A.rr(0.1,0.25),A.rr(0.2,0.5),k%2?MOSS:STONE_D,sx,groundH(at.x+sx,at.z+sz)-at.y+0.1,sz);}
  }});

 /* ---- 2h. Harrier Knowe: the second viewpoint, and the far one ---- */
 landmark({
  id:'harrier',name:'Harrier Knowe',glyph:'🪶',mapLabel:'🪶 Harrier Knowe',labelDz:15,
  x:164,z:348,clear:8,seed:7717,label:'🪶 Harrier Knowe',labelY:5.8,tall:12,reach:16,mini:'#e0d0a8',
  blurb:'Three hundred and eighty metres from the ranch gate and a long way from anything else, which is the point of it. Whoever put the bench here set it facing back up the valley instead of out at the quarters, and they were right: from this seat the ranch, the bridge, the water tower and the Chalk Mare are all in one view, and a hen harrier quarters the grass below on most evenings.',
  arrive:'There is a name carved into the bench, worn down past reading.',
  build(A,at){
   A.patch(0,0,10,DIRT,DIRT_RIM,0.06,20,3);
   const look=Math.atan2(-at.x,-at.z);                    // the bench faces back down the valley
   const lx=Math.sin(look),lz=Math.cos(look),tx=Math.cos(look),tz=-Math.sin(look);
   /* The bench. Longer than it wants to be on paper: at two and a half metres it vanished
      under the pine from thirty metres off, and this is the one thing here you arrive at. */
   bench(A,at,0,0,look,3.2);
   /* The pine: a scanned one, planted with all the other trees by world-photoscans. Off to one side and a little behind
      the seat, not in front of it: a viewpoint whose own tree blocks the view is a joke at the rider's expense. */
   const px=tx*5.4-lx*1.2,pz=tz*5.4-lz*1.2;
   W.colliders.push({x:at.x+px,z:at.z+pz,r:.8});
   P.lookoutTrees=[{x:at.x+px,z:at.z+pz,height:12.5,yaw:look+.8,kind:'pine',authoredLookout:true}];
   cairn(A,-tx*4.2-lx*0.6,-tz*4.2-lz*0.6,2.3,1.05,at);
   /* A rail along the lip, so the edge reads as an edge. */
   const post=k=>[lx*3.4+tx*(k-2)*1.5,lz*3.4+tz*(k-2)*1.5],top=(k,y)=>{const p=post(k);return[p[0],groundH(at.x+p[0],at.z+p[1])-at.y+y,p[1]];};
   for(let k=0;k<5;k++){const p=top(k,.42);A.cyl(.078,.092,1.62,9,TIMBER_D,p[0],p[1],p[2],A.rr(-.03,.03),A.rr(0,3),A.rr(-.03,.03));}
   for(let k=0;k<4;k++)for(const y of[.60,1.0]){const a=top(k,y+A.rr(-.02,.02)),b=top(k+1,y+A.rr(-.02,.02)),o=.06*(k%2?1:-1);A.strut(a[0]-tx*.12+lx*o,a[1],a[2]-tz*.12+lz*o,b[0]+tx*.12+lx*o,b[1],b[2]+tz*.12+lz*o,.058,.046,TIMBER,8);}
   scatter(A,at,8,4.5,9,.42);
   A.worn([[lx*1.1-tx*1.5,lz*1.1-tz*1.5],[lx*1.1+tx*1.5,lz*1.1+tz*1.5]],1.4);A.worn([[lx*1.1-tx*1.5,lz*1.1-tz*1.5],[-tx*2.9-lx*1.6,-tz*2.9-lz*1.6],[-tx*2-lx*5,-tz*2-lz*5]],1.0);
  }});

 /* ============================================================================
    3. the log — what a rider has stood on, and what the finger-post promised
    ============================================================================ */
 P.LAND=LAND;
 P.landmarkStoneworkReady=Promise.resolve().then(()=>Promise.all([W.countrysideFieldsReady,G.photoscans?.countrysideVistaReady,W.ranchBuilderArt?.ready,W.courseTurf?.ready,G.worldPkg?.barleyfoldWallArtReady])).then(async()=>{
  await waitForLandmarkStoneTextures(W.fallsLandscape.rock.material);
  const keep=LAND.find(l=>l.id==='wrenfell');P.landmarkStonework=installLandmarkStonework(G,keep);return P.landmarkStonework;
 }).catch(error=>{P.landmarkStoneworkError=error.message;console.warn('Wrenfell keeps original render',error);return null;});
 P.standingStonesReady=Promise.resolve().then(()=>P.landmarkStoneworkReady).then(async()=>{await waitForStandingStoneTextures(W.fallsLandscape.rock.material);const sisters=LAND.find(l=>l.id==='ninesisters');P.standingStones=installStandingStones(G,sisters);return P.standingStones;}).catch(error=>{P.standingStonesError=error.message;console.warn('Nine Sisters keep original render',error);return null;});
 W.hollowpeakShoreReady=P.hollowpeakShoreReady=Promise.resolve().then(()=>Promise.all([P.standingStonesReady,G.quartersPkg?.millPondArtReady,W.countrysideFieldsReady])).then(async()=>{await waitForHollowpeakShoreImages(W.fallsLandscape.rock.material);W.hollowpeakShore=installHollowpeakShore(G);return W.hollowpeakShore;}).catch(error=>{W.hollowpeakShoreError=error.message;console.warn('Hollowpeak keeps original shore',error);return null;});
 P.lightStoneReady=Promise.all([P.landmarkStoneworkReady,P.standingStonesReady,P.dressReady]).then(([keep,sisters,ready])=>{
  if(!ready)return null;                                 // they stay in the grey marble
  const wall=keep?.meshes.find(m=>m.geometry.index&&m.geometry.attributes.uv),ring=sisters?.meshes.find(m=>m.geometry.index&&m.geometry.attributes.uv);
  if(wall){breakJoints(wall.geometry,masonryRanges(keep.oldMesh.userData.landmarkStoneworkSource.pieces,wall.geometry.attributes.position.count));wearStone(THREE,wall,LM,{dark:.19,light:.36});const joints=new THREE.Mesh(mortarSkins(THREE,keep.oldMesh.userData.landmarkStoneworkSource.pieces),LM);joints.name='Wrenfell | mortar behind the courses';joints.receiveShadow=true;wall.parent.add(joints);P.keepMortar=joints;}
  if(ring)wearStone(THREE,ring,LM,{dark:.20,light:.34});
  return {wall,ring};
 }).catch(error=>{P.lightStoneError=String(error?.message||error);console.warn('The keep stays in grey marble',error);return null;});
 P.landVerts=LAND.reduce((a,l)=>a+l.verts,0);
 Q.addAch({id:'vistas',icon:'🧭',label:'Every horizon',desc:'Visit all '+LAND.length+' of the basin’s landmarks',
  v:s=>Object.keys(s.vistas||{}).length,goal:LAND.length,r:{c:700,g:3,k:1}});
 Q.addAch({id:'vistahigh',icon:'⛰️',label:'Roof of the basin',desc:'Stand on Larkspur Head and Harrier Knowe',
  v:s=>((s.vistas||{}).larkspur?1:0)+((s.vistas||{}).harrier?1:0),goal:2,r:{c:300,g:1}});

 /* Its own tab rather than a row in world.js's Collection: registering an existing tab id
    overrides it, and quietly eating another package's panel is this codebase's recurring bug,
    not a tidy-up. */
 UI.questTab({id:'vistalog',label:'🧭 Horizons',render(s){
  const been=s.vistas||{},px=player.pos.x,pz=player.pos.z;
  let html='<span style="font-size:12px;color:#8c7a63">'+LAND.length+' things in Kestrel Basin you can see from a long way off. Ride to one and it logs itself — +140🪙 and +14 pass points each, and rather more once you have stood at every one.</span>';
  for(const L of LAND){
   const d=Math.round(hyp(px,pz,L.x,L.z)),b=Math.atan2(L.x-px,L.z-pz),got=!!been[L.id];
   html+='<div class="qrow'+(got?' claimed':'')+'"><span class="qico">'+L.glyph+'</span><span class="qmain"><b>'+L.name+'</b>'+
    '<span style="font-size:11px;color:#8c7a63;font-weight:600">'+(got?L.blurb.slice(0,104)+'…':'Not yet visited — '+d+' m to the '+compass(b))+'</span>'+
    '<span class="qbar"><span class="qfill" style="width:'+(got?100:0)+'%"></span></span></span>'+
    '<span style="font-size:11px;color:#8c7a63">'+(got?'✅':d+' m')+'</span></div>';
  }
  /* And the skyline, which you will never reach. Half the pleasure of it is that. */
  html+='<div class="qrow"><span class="qico">⛰️</span><span class="qmain"><b>Beyond the basin</b><span style="font-size:11px;color:#8c7a63;font-weight:600">'+
   MASSIFS.map(m=>m.label.slice(2)+' — '+compass(m.bearing)+', '+(Math.round(m.dist/100)/10)+' km out, '+Math.round(m.height)+' m high').join('<br>')+
   '</span></span></div>';
  return html;
 }});

 /* What QA asks this package, and what the commit message quotes. */
 P.stats=()=>({massifs:MASSIFS.length,skylineTris:P.skylineTris,landmarks:LAND.length,
  landmarkVerts:P.landVerts,addedDraws:MASSIFS.length+LAND.length+2,
  sites:LAND.map(l=>({id:l.id,x:Math.round(l.x),z:Math.round(l.z),h:Math.round(l.y*10)/10,reach:l.reach}))});
 G.on('state',o=>{o.vistas={landmarks:LAND.length,visited:Object.keys((S.fresh()||{}).vistas||{}).length,massifs:MASSIFS.length};});
}
