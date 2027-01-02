import {createMiddlePastureRenderView} from './middle-pasture-render-view.mjs?v=fast-cover-1';
import {hollowpeakThawFloorAt,respondHollowpeakThawMatrix,respondHollowpeakThawColor} from './hollowpeak-thaw-floor.mjs?v=hollowpeak-thaw-floor-1';
import {ranchTurfHeightAt,ranchTurfReachAt} from './ranch-grounds.mjs?v=ranch-actors-2';
import {respondChalkGrassMatrix} from './chalk-grazing.mjs?v=chalk-grazing-1';
import {respondPastoralGrassMatrix,respondPastoralGrassColor} from './pastoral-cover.mjs?v=pastoral-cover-1-commons-landscape-1-grove-field-1-countryside-fields-1-regional-cover-2-connected-landforms-1-final-environment-1';
import {createLushMeadowGeometry} from './lush-meadow-geometry.mjs?v=grass-ribbon-5-fine-pasture-1';
import {northPastureAt} from './north-pasture.mjs?v=north-pasture-2';
import {installPastureLighting} from './pasture-lighting.mjs?v=grass-volume-1';
import {coyoteCoverDryWeight} from './biome-weights.mjs?v=dry-foothills-1';
import {meadowGrazingAt,meadowSwardGrazingAt} from './pastoral-fields.mjs?v=hollowpeak-cascades-1-commons-landscape-1-connected-landforms-1';
import {biomeWeights} from './endless/land.mjs?v=larkgate-1';
import {fieldSwardAt,FIELD_SWARD_HEIGHT_BOOST} from './field-sward-bands.mjs?v=field-sward-bands-4';
import {ochreCoverAt,shortenOchreTuft,tintOchreTuft} from './ochre-dry-cover.mjs?v=ochre-short-dry-cover-2';

// Middle-distance grass uses six/ten/twelve upright blades within the retained
// 12/18/24-triangle tiers; the public blade count still selects that tier.
function createMiddleCoverGeometry(THREE,bladeCount) {
 return createLushMeadowGeometry(THREE,{leafCount:bladeCount,segments:2,profile:'middle'});
}

// The original factory options retain their triangle tiers. Nearby pasture
// now uses twelve slender leaves at forty triangles; middle tufts combine
// straight and bent leaves to retain coverage within their smaller tiers.
export function createGrassTuftGeometry(THREE,{bladeCount=8,segments=3,profile='legacy'}={}) {
  if(profile==='middle-natural-v1'&&segments===2&&[4,6,8].includes(bladeCount))return createMiddleCoverGeometry(THREE,bladeCount);
  if(profile==='near-folded-v1'&&bladeCount===8&&segments===3)return createLushMeadowGeometry(THREE,{leafCount:8,segments:3,profile:'near'});
  const P=[],N=[],C=[],U=[],I=[];
  const foldedNear=profile==='near-folded-v1'&&bladeCount===8&&segments===3;
  const structured=foldedNear||profile==='middle-natural-v1';
  for(let blade=0;blade<bladeCount;blade++) {
    const a=blade*2.39996,spread=structured?.014+(blade%5)*.017:.018+(blade%5)*.029;
    const ca=Math.cos(a),sa=Math.sin(a),ox=ca*spread,oz=sa*spread;
    const tall=structured?blade===1||blade===5:blade%3!==1;
    const h=structured?[.34,.63,.29,.47,.38,.71,.26,.51][blade%8]:(tall?.56+(blade%4)*.080:.29+(blade%3)*.045);
    const bend=structured?[.23,.18,.29,.26,.25,.21,.27,.30][blade%8]:(tall?.14+(blade%3)*.055:.26+(blade%3)*.05);
    const width=structured?(tall?.014+(blade%3)*.002:.022+(blade%3)*.0024):.011+(blade%4)*.0023;
    const base=P.length/3,twist=(blade%2?1:-1)*(.25+(blade%3)*.12);
    // The lower leaves bend beyond a real shoulder then fall to the tip.
    // Reusing each tuft's old vertices avoids broad straight V-shaped blades.
    const profileHeight=t=>{const r=1-t;return h*(3*r*r*t*(tall?.60:.56)+3*r*t*t*(tall?1.0:.79)+t*t*t*(tall?.83:.38));};
    if(foldedNear) {
      // Reuse seven vertices for a tapered outline and one physical crease.
      // The two coincident crease vertices carry independent facet normals.
      const t=.62,lean=bend*t*t;
      const heading=a+twist*t,sideX=-Math.sin(heading),sideZ=Math.cos(heading);
      const half=width*(.52+.78*Math.sin(Math.PI*t*.88))*Math.pow(1-t,.72);
      const tangent=new THREE.Vector3(ca*2*bend*t,(profileHeight(t+.001)-profileHeight(t-.001))/.002,sa*2*bend*t).normalize();
      const ridge=new THREE.Vector3(sideX,0,sideZ).cross(tangent).normalize().multiplyScalar(half*.34);
      const cx=ox+ca*lean,cy=profileHeight(t),cz=oz+sa*lean,rootHalf=width*.52;
      const leftHalf=half*(.90+(blade%3)*.035),rightHalf=half*(.99-(blade%3)*.035);
      const points=[
        [ox+Math.sin(a)*rootHalf,0,oz-Math.cos(a)*rootHalf],
        [ox-Math.sin(a)*rootHalf,0,oz+Math.cos(a)*rootHalf],
        [cx+ridge.x,cy+ridge.y,cz+ridge.z],
        [cx+ridge.x,cy+ridge.y,cz+ridge.z],
        [cx-sideX*leftHalf,cy,cz-sideZ*leftHalf],
        [cx+sideX*rightHalf,cy,cz+sideZ*rightHalf],
        [ox+ca*bend,profileHeight(1),oz+sa*bend]
      ];
      for(let j=0;j<7;j++) {
        P.push(...points[j]);N.push(0,0,0);
        // Root-to-tip shading follows physical leaf coordinates, including the
        // duplicated crease, so the root mass is dark and the blade stays lit.
        const leafT=j<2?0:j===6?1:t,side=j===6?0:j===0||j===4?-1:1;
        const shade=.27+.67*Math.pow(Math.sin(leafT*Math.PI*.5),.72),dry=blade%11===0;
        C.push(shade*(dry?.96:.90),shade*(dry?.94:1),shade*(dry?.61:.73));U.push((side+1)/2,leafT);
      }
      for(const k of [0,1,2,0,2,4,1,5,3,4,2,6,3,5,6])I.push(base+k);
      continue;
    }
    for(let j=0;j<=segments;j++) {
      const t=structured&&segments===2&&j===1?.60:j/segments,tip=j===segments,lean=bend*t*t,drop=(tall?.12:.28)*t*t*t;
      const heading=a+twist*t,sideX=-Math.sin(heading),sideZ=Math.cos(heading);
      const half=width*(.52+.78*Math.sin(Math.PI*t*.88))*Math.pow(1-t,.72);
      const tangent=new THREE.Vector3(ca*2*bend*t,h*(1-3*(structured?(tall?.21:.40):(tall?.12:.28))*t*t),sa*2*bend*t).normalize();
      const normal=new THREE.Vector3(sideX,0,sideZ).cross(tangent).normalize();
      if(normal.y<0)normal.negate();normal.lerp(new THREE.Vector3(0,1,0),.68).normalize();
      for(const side of tip?[0]:[-1,1]) {
        P.push(ox+ca*lean+sideX*half*side,structured?profileHeight(t):h*(t-drop),oz+sa*lean+sideZ*half*side);
        N.push(normal.x,normal.y,normal.z);
        const shade=structured?.27+.67*Math.pow(Math.sin(t*Math.PI*.5),.72):.57+.43*Math.sin(t*Math.PI*.5),dry=blade%11===0;
        C.push(shade*(dry?1.02:.90),shade*(dry?.96:1),shade*(dry?.57:.73));U.push((side+1)/2,t);
      }
      if(j<segments-1){const k=base+j*2;I.push(k,k+1,k+2,k+1,k+3,k+2);}
      else if(j===segments-1){const k=base+j*2;I.push(k,k+1,k+2);}
    }
  }
  if(foldedNear) {
    // Area-weighted normals derive from the actual Float32 mesh triangles.
    // Do not substitute an upward lighting normal for the modeled fold.
    for(let i=0;i<I.length;i+=3) {
      const a=I[i]*3,b=I[i+1]*3,c=I[i+2]*3;
      const ux=Math.fround(P[b])-Math.fround(P[a]),uy=Math.fround(P[b+1])-Math.fround(P[a+1]),uz=Math.fround(P[b+2])-Math.fround(P[a+2]);
      const vx=Math.fround(P[c])-Math.fround(P[a]),vy=Math.fround(P[c+1])-Math.fround(P[a+1]),vz=Math.fround(P[c+2])-Math.fround(P[a+2]);
      const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
      for(const k of [a,b,c]){N[k]+=nx;N[k+1]+=ny;N[k+2]+=nz;}
    }
    for(let i=0;i<N.length;i+=3) {
      const length=Math.hypot(N[i],N[i+1],N[i+2]);N[i]/=length;N[i+1]/=length;N[i+2]/=length;
    }
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));
  g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));
  g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);if(profile==='middle-natural-v1')g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();return g;
}

// Smooth world-space patches cross cell and LOD boundaries without stripes or
// resampling when the rider returns. Height and ripeness use separate fields.
function fieldPatch(x,z){
  const ix=Math.floor(x),iz=Math.floor(z),fx=x-ix,fz=z-iz;
  const hash=(a,b)=>{let h=Math.imul(a,374761393)^Math.imul(b,668265263);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296;};
  const u=fx*fx*(3-2*fx),v=fz*fz*(3-2*fz);
  const a=hash(ix,iz),b=hash(ix+1,iz),c=hash(ix,iz+1),d=hash(ix+1,iz+1);
  return (a+(b-a)*u)*(1-v)+(c+(d-c)*u)*v;
}
// Growth and colour ask the same maps about the same blade: each keeps its last answer.
const last=f=>{let x=NaN,z=NaN,v;return (a,b)=>{if(a!==x||b!==z){v=f(a,b);x=a;z=b;}return v;};};
// Past home's edge lies only Larkgate Valley: fresh, half ripe, and darker under its pines.
const away=(x,z)=>x>500||z>500,woodAt=last((x,z)=>away(x,z)?biomeWeights(x,z).wood:0);
const grazingAt=last((x,z)=>away(x,z)?.62:meadowGrazingAt(x,z)),bandAt=last(fieldSwardAt),aridAt=last((x,z)=>away(x,z)?0:coyoteCoverDryWeight(x,z)),pastureAt=last(northPastureAt);
export function meadowGrowthAt(x,z){
  const stand=.65*fieldPatch(x/11+3.4,z/11-8.2)+.35*fieldPatch(x/29-5.1,z/29+2.7);
  const grazed=meadowSwardGrazingAt(x,z);
  const band=bandAt(x,z).cover;
  return ((.42+stand*.95)*(1-grazed)+(.23+stand*.33)*grazed)*(1-aridAt(x,z)*.38)*(1+FIELD_SWARD_HEIGHT_BOOST*band)*(1+pastureAt(x,z).uncut*.20);
}

// One palette for the near leaves, distant sward and old seed layer. Separate
// green and golden stands give fields variation without random colour speckles.
export function meadowBladeColor(color,x,z,variation=.5){
  const patch=fieldPatch(x/18+8.7,z/18-3.1);
  const dry=Math.max(0,Math.min(1,(fieldPatch(x/24-7.4,z/24+6.8)-.42)*3.5))*(1-grazingAt(x,z)*.85);
  const arid=aridAt(x,z);
  // Living blades sit just above the turf's own albedo (near sRGB 95,115,60);
  // the old near-black saturated greens only worked under a neon multiplier.
  const h=.226+patch*.024-dry*.072-arid*.100,s=.43+variation*.07-dry*.05-arid*.09,l=.262+variation*.050+dry*.070+arid*.075;
  const band=bandAt(x,z);
  let hh=h,ss=s,ll=l;
  const wood=woodAt(x,z);if(wood>0){ll*=1-.30*wood;hh+=.022*wood;}
  if(band.cover>0){
    // Preserve the original margin arithmetic and floating-point operation order.
    const ripe=band.seed/band.cover,w=band.cover;
    hh=h+(.208-ripe*.082-h)*w;
    ss=s+(.45+variation*.045-ripe*.025-s)*w;
    ll=l+(.315+ripe*.045+variation*.030-l)*w;
  }
  const pasture=pastureAt(x,z);
  // Most recycled grass rows are outside this authored field. No per-row
  // closure or temporary HSL object is allocated on their unchanged path.
  if(pasture.cut===0&&pasture.uncut===0)return color.setHSL(hh,ss,ll);
  const cut=pasture.cut,uncut=pasture.uncut;
  hh+=(.241-hh)*cut;ss+=(.45-ss)*cut;ll+=(.262+variation*.030-ll)*cut;
  hh+=(.207-hh)*uncut;ss+=(.46-ss)*uncut;ll+=(.300+variation*.035-ll)*uncut;
  return color.setHSL(hh,ss,ll);
}

// Rounded modelled flowers retain the existing mesh; the prototype uses 646 triangles.
export {createMeadowLupinGeometry as createLupinGeometry} from './meadow-flowers.mjs?v=lupin-rounded-1';

// A bounded ring carries pasture silhouettes into the middle distance. Slots
// only rebuild when a 12 m cell enters the ring; no extra work per grass blade
// on normal frames. Positions are keyed by world cell, so riding back is stable.
export function createMeadowDistance({THREE,scene,canGrow,heightAt,managedAt,low=false,getQuality=()=>low?'low':'high',terrainHeightAt=null,pointRowView=false}){
  const CELL=12,W=18,K=low?48:120;
  const hash=(x,z)=>{let h=Math.imul(x|0,374761393)^Math.imul(z|0,668265263);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296;};
  const geometries={low:createGrassTuftGeometry(THREE,{bladeCount:4,segments:2,profile:'middle-natural-v1'}),medium:createGrassTuftGeometry(THREE,{bladeCount:6,segments:2,profile:'middle-natural-v1'}),high:createGrassTuftGeometry(THREE,{bladeCount:8,segments:2,profile:'middle-natural-v1'})};
  const geo=geometries[getQuality()]||geometries.high;
  const mat=new THREE.MeshStandardMaterial({name:'Middle distance meadow',vertexColors:true,side:THREE.DoubleSide,roughness:1,envMapIntensity:.7});
  const uniforms={fieldTime:{value:0},fieldRider:{value:new THREE.Vector2()}};
  mat.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,uniforms);
    sh.vertexShader=sh.vertexShader.replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
      #ifdef USE_INSTANCING
        float middleNormalDistance=distance(instanceMatrix[3].xz,fieldRider);
        float middleNormalFade=smoothstep(15.0,29.0,middleNormalDistance)*(1.0-smoothstep(78.0,102.0,middleNormalDistance));
        // Inverse transpose of (sqrt(fade),fade,sqrt(fade)), up to a
        // common scalar. No division, including at the fully retired endpoint.
        objectNormal.xz*=max(sqrt(middleNormalFade),.0001);
        vec2 middleGrassIP=instanceMatrix[3].xz;
        float middleGrassSwayScale=abs(instanceMatrix[1].y)*inversesqrt(max(dot(instanceMatrix[0].xz,instanceMatrix[0].xz),.000001));
        float middleGrassWind=sin(fieldTime*1.2+middleGrassIP.x*.3+middleGrassIP.y*.16)*.15*middleGrassSwayScale;
        objectNormal.y-=middleGrassWind*objectNormal.x;
      #endif`);
    sh.vertexShader='uniform float fieldTime; uniform vec2 fieldRider;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec2 ip=instanceMatrix[3].xz;float distanceToRider=distance(ip,fieldRider);
        float grow=smoothstep(15.0,29.0,distanceToRider)*(1.0-smoothstep(78.0,102.0,distanceToRider));
        // Height retires smoothly; square-root reach makes projected cover
        // linear in grow instead of disappearing quadratically at both LODs.
        transformed.xz*=sqrt(grow);transformed.y*=grow;
        transformed.x+=middleGrassWind*transformed.y;
      #endif`);
  };
  mat.customProgramCacheKey=()=> 'middle-meadow-cover-3';
  installPastureLighting(mat,{daylight:scene.getObjectByName('Pasture terrain')?.material?.userData?.pasturePaletteDay??null});
  const mesh=new THREE.InstancedMesh(geo,mat,W*W*K);mesh.name='Middle distance pasture';
  mesh.frustumCulled=false;mesh.castShadow=false;mesh.receiveShadow=true;scene.add(mesh);
  const slots=new Array(W*W),matrix=new THREE.Matrix4(),pos=new THREE.Vector3(),scale=new THREE.Vector3(),q=new THREE.Quaternion(),up=new THREE.Vector3(0,1,0),color=new THREE.Color();
  let cx=Infinity,cz=Infinity,geometryKey=getQuality(),renderView=null,queue=[],waited=0,sown=[],patient=false;
  // A slot keeps the rows of the cell it last held, at that cell's own place and
  // out of sight, until its new cell is sown; its key always says which it is.
  function sow(ix,iz,slot){
    slots[slot]=ix+','+iz;
    for(let k=0;k<K;k++){
      const a=hash(ix*137+k*11,iz*73+k*31),b=hash(ix*59+k*23,iz*151+k*7),c=hash(ix+k*19,iz-k*17);
      const px=(ix+a)*CELL,pz=(iz+b)*CELL,id=slot*K+k;
      pos.set(px,0,pz);q.setFromAxisAngle(up,c*Math.PI);
      const ochreCover=ochreCoverAt(px,pz,c);
      if(canGrow(px,pz)&&(!ochreCover||ochreCover.keep)){const trim=1-.67*managedAt(px,pz),growth=meadowGrowthAt(px,pz),spread=(2.1+c*.6)*(.55+.45*growth)*ranchTurfReachAt(px,pz);pos.y=heightAt(px,pz)-.03;scale.set(spread,trim*growth*(.9+b*.2)*ranchTurfHeightAt(px,pz),spread);}
      else scale.setScalar(0);
      matrix.compose(pos,q,scale);respondChalkGrassMatrix(matrix.elements,0,mesh.geometry,heightAt);respondPastoralGrassMatrix(matrix.elements,0,mesh.geometry,heightAt);
      const thawFloor=terrainHeightAt&&px<=0&&pz<=-50?hollowpeakThawFloorAt(px,pz,terrainHeightAt):null;respondHollowpeakThawMatrix(matrix.elements,0,mesh.geometry,heightAt,thawFloor);shortenOchreTuft(matrix.elements,0,mesh.geometry,ochreCover);
      const rows=mesh.instanceMatrix.array,e=matrix.elements;for(let i=0,o=id*16;i<16;i++)rows[o+i]=e[i];
      meadowBladeColor(color,px,pz,c);respondPastoralGrassColor(color,px,pz);tintOchreTuft(color,ochreCover);respondHollowpeakThawColor(color,thawFloor);mesh.setColorAt(id,color);
    }
  }
  function send(all){
    if(!all&&!renderView?.mesh)for(const slot of sown){mesh.instanceMatrix.addUpdateRange(slot*K*16,K*16);mesh.instanceColor.addUpdateRange(slot*K*3,K*3);}
    else{mesh.instanceMatrix.clearUpdateRanges?.();mesh.instanceColor.clearUpdateRanges?.();}
    mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;sown.length=0;waited=0;
    if(pointRowView){if(!renderView)renderView=createMiddlePastureRenderView({THREE,legacy:mesh,geometries,enabled:true});renderView.refresh({x0:cx*CELL,z0:cz*CELL,x1:(cx+1)*CELL,z1:(cz+1)*CELL,reach:102.2});}
  }
  return {mesh,get renderView(){return renderView;},get waiting(){return queue.length;},invalidate(){cx=cz=Infinity;slots.fill(undefined);},
  replant(test){for(let dz=-W/2;dz<W/2;dz++)for(let dx=-W/2;dx<W/2;dx++){const ix=cx+dx,iz=cz+dz,slot=((ix%W+W)%W)+((iz%W+W)%W)*W;if(slots[slot]===ix+','+iz&&test((ix+.5)*CELL,(iz+.5)*CELL)){slots[slot]=undefined;queue.push([ix,iz,slot,Math.hypot(dx+.5,dz+.5)*CELL]);}}},
  tick(time,x,z){
    const nextGeometryKey=getQuality();mesh.geometry=geometries[nextGeometryKey]||geometries.high;
    // Another quality: the old rows stay in sight while all are sown anew, a few a frame. (At once it was a half-second halt, and just on the slow machines the lower quality is for.)
    if(nextGeometryKey!==geometryKey){geometryKey=nextGeometryKey;slots.fill(undefined);if(cx!==Infinity){patient=true;queue.length=0;for(let dz=-W/2;dz<W/2;dz++)for(let dx=-W/2;dx<W/2;dx++){const ix=cx+dx,iz=cz+dz;queue.push([ix,iz,((ix%W+W)%W)+((iz%W+W)%W)*W,Math.hypot((ix+.5)*CELL-x,(iz+.5)*CELL-z)]);}queue.sort((a,b)=>b[3]-a[3]);}}
    uniforms.fieldTime.value=time;uniforms.fieldRider.value.set(x,z);
    const nx=Math.floor(x/CELL),nz=Math.floor(z/CELL);
    if(nx!==cx||nz!==cz){
      const jump=!(Math.abs(nx-cx)<=3&&Math.abs(nz-cz)<=3);cx=nx;cz=nz;queue.length=0;
      for(let dz=-W/2;dz<W/2;dz++)for(let dx=-W/2;dx<W/2;dx++){
        const ix=cx+dx,iz=cz+dz,slot=((ix%W+W)%W)+((iz%W+W)%W)*W;
        if(slots[slot]===ix+','+iz)continue;
        if(jump)sow(ix,iz,slot);else queue.push([ix,iz,slot,Math.hypot((ix+.5)*CELL-x,(iz+.5)*CELL-z)]);
      }
      if(jump){patient=false;send(true);return;}
      queue.sort((a,b)=>b[3]-a[3]);
    }
    if(!queue.length)return;
    // A new row is sown a few cells a frame, the nearest first, and shown when it
    // is complete or after six frames, whichever comes first.
    const until=globalThis.performance.now()+1.4;
    for(let n=0;n<3&&queue.length;n++){const [ix,iz,slot]=queue.pop();sow(ix,iz,slot);sown.push(slot);if(globalThis.performance.now()>=until)break;}
    if(!queue.length){send(patient);patient=false;}else if(!patient&&++waited>=6)send(false);
  }};
}
