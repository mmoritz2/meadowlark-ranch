/* Leaves that fall in autumn, petals in spring. Every one belongs to a real crown near the rider: it lets go somewhere in it, sways
 * down, lies on the ground for a moment and is gone. One draw call; the graphics card does all the flying, the page only says four
 * times in three seconds which trees are near. Nothing of this exists in summer and winter. */
import {crownAt} from './land-year.mjs?v=1';
import {WIND,HEADING} from './weather/wind.mjs?v=1';
export const REACH=46;
/** The crowns that let go: the nearest ones that have something to let go of. */
export function nearCrowns(trees,x,z,most,{spring=false,reach=REACH}={}){
 const near=[];for(const t of trees){if(!/broadleaf/.test(t.source?.key||'')||t.retiredFallsFlora||t.retiredCountrysideVista||t.madeRoom)continue;const d=(t.x-x)**2+(t.z-z)**2;if(d<reach*reach&&(!spring||crownAt(t.x,t.z).bloom))near.push([d,t]);}
 return near.sort((a,b)=>a[0]-b[0]).slice(0,most).map(r=>r[1]);
}
/* A leaf 1 long, bent along its middle and a little curled. */
function leaf(T){
 const p=[],rows=[[0,0],[.2,.24],[.5,.33],[.8,.17],[1,0]],idx=[];for(const [v,w] of rows)for(const s of[-1,0,1])p.push(s*w,.16*Math.abs(s)*w*2+.10*Math.sin(v*Math.PI),v-.5);
 for(let r=0;r<4;r++)for(let c=0;c<2;c++){const a=r*3+c;idx.push(a,a+3,a+1,a+1,a+3,a+4);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(idx);g.computeVertexNormals();return g;
}
export function createFallingLeaves(T,{slots=6,each=40}={}){
 const from=leaf(T),g=new T.InstancedBufferGeometry();g.index=from.index;g.setAttribute('position',from.attributes.position);g.setAttribute('normal',from.attributes.normal);
 const n=slots*each,roll=new Float32Array(n*4),slot=new Float32Array(n);let a=11;const r=()=>(a=a*16807%2147483647)/2147483647;for(let i=0;i<n;i++){slot[i]=i%slots;for(let k=0;k<4;k++)roll[i*4+k]=r();}
 g.setAttribute('leafRoll',new T.InstancedBufferAttribute(roll,4));g.setAttribute('leafSlot',new T.InstancedBufferAttribute(slot,1));g.instanceCount=n;g.boundingSphere=new T.Sphere(new T.Vector3(),1e5);
 const list=f=>Array.from({length:slots},f),uniforms={leafTree:{value:list(()=>new T.Vector4(0,-99,0,0))},leafSlope:{value:list(()=>new T.Vector3())},leafTone:{value:list(()=>new T.Color())},leafTime:{value:0},leafSize:{value:new T.Vector2(.155,0)},windBlow:WIND.blow};
 const m=new T.MeshStandardMaterial({name:'Falling leaves',roughness:.82,side:T.DoubleSide,envMapIntensity:.6});
 m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,uniforms);
  sh.vertexShader=`attribute vec4 leafRoll;attribute float leafSlot;uniform vec4 leafTree[${slots}];uniform vec3 leafSlope[${slots}];uniform vec3 leafTone[${slots}];uniform float leafTime,windBlow;uniform vec2 leafSize;varying vec3 leafColour;
mat3 leafTurn(vec3 q){vec3 s=sin(q),c=cos(q);return mat3(c.y,0.0,-s.y,0.0,1.0,0.0,s.y,0.0,c.y)*mat3(1.0,0.0,0.0,0.0,c.x,s.x,0.0,-s.x,c.x)*mat3(c.z,s.z,0.0,-s.z,c.z,0.0,0.0,0.0,1.0);}
`+sh.vertexShader.replace('#include <beginnormal_vertex>',`
 int leafK=int(leafSlot+0.5);vec4 leafOf=leafTree[leafK];
 float leafRun=leafTime/(8.0+5.0*leafRoll.x)+leafRoll.y*17.0,leafN=mod(floor(leafRun),211.0),leafU=fract(leafRun);
 float leafA=fract(leafRoll.z+leafN*.754877),leafB=fract(leafRoll.w+leafN*.569840),leafC=fract(leafRoll.x*3.0+leafN*.32471);
 float leafHigh=leafOf.w*(0.30+0.48*leafB),leafDown=min(leafU/0.70,1.0),leafAir=1.0-smoothstep(0.90,1.0,leafDown);
 float leafY=leafHigh*(1.0-leafDown);
 vec2 leafXZ=leafOf.w*0.34*sqrt(leafA)*vec2(cos(leafC*6.2832),sin(leafC*6.2832))+vec2(${HEADING.join()})*(leafHigh-leafY)*(0.10+0.85*windBlow);
 leafXZ+=vec2(sin(leafY*1.7+leafA*9.0),cos(leafY*1.4+leafB*9.0))*(0.34+0.20*leafC)*(0.35+0.65*leafAir);
 mat3 leafM=leafTurn(vec3(leafAir*(0.9*sin(leafY*2.1+leafA*20.0)),leafB*6.2832+leafY*0.8,leafAir*(1.1*sin(leafY*1.7+leafC*20.0))));
 float leafShow=smoothstep(0.0,0.04,leafU)*(1.0-smoothstep(0.90,1.0,leafU))*leafSlope[leafK].z*(0.75+0.5*leafRoll.w);
 leafColour=leafTone[leafK]*(0.72+0.5*leafC);
 vec3 objectNormal=leafM*normal;
 #ifdef USE_TANGENT
  vec3 objectTangent=tangent.xyz;
 #endif`).replace('#include <begin_vertex>',`
 vec3 transformed=leafM*(position*vec3(mix(1.0,1.5,leafSize.y),1.0,1.0))*leafSize.x*leafShow;
 transformed+=vec3(leafOf.x+leafXZ.x,leafOf.y+leafY+dot(leafXZ,leafSlope[leafK].xy)+0.03,leafOf.z+leafXZ.y);`);
  sh.fragmentShader='varying vec3 leafColour;\n'+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n diffuseColor.rgb=leafColour;');};
 m.customProgramCacheKey=()=>'falling-leaves-1-'+slots;
 const mesh=new T.Mesh(g,m);mesh.name='Falling leaves';mesh.frustumCulled=false;mesh.visible=false;mesh.raycast=()=>{};mesh.onBeforeRender=()=>{};mesh.userData.collisionIgnore=true;mesh.userData.fineGroundCover=true;
 const held=list(()=>({tree:null,to:0}));let clock=0;
 return {mesh,uniforms,held,
  /** Which trees are near? A crown that is left behind stops first, then its leaves go to another one. */
  choose(trees,x,z,ground,spring){
   const want=nearCrowns(trees,x,z,slots,{spring});for(const h of held)h.to=want.includes(h.tree)?1:0;
   const open=want.filter(t=>!held.some(h=>h.tree===t));
   held.forEach((h,i)=>{if(h.to||uniforms.leafSlope.value[i].z>.02)return;const t=open.shift();h.tree=t||null;if(!t)return;h.to=1;
    const y=ground(t.x,t.z),s=uniforms.leafSlope.value[i],c=crownAt(t.x,t.z);uniforms.leafTree.value[i].set(t.x,y,t.z,t.height||7);s.set((ground(t.x+1.5,t.z)-ground(t.x-1.5,t.z))/3,(ground(t.x,t.z+1.5)-ground(t.x,t.z-1.5))/3,0);
    uniforms.leafTone.value[i].setRGB(...(spring?c.petal:c.leaf));});},
  tick(dt,{amount,spring}){
   clock=(clock+dt*(.8+.7*WIND.blow.value))%36000;uniforms.leafTime.value=clock;uniforms.leafSize.value.set(spring?.062:.155,spring?1:0);let any=false;
   held.forEach((h,i)=>{const s=uniforms.leafSlope.value[i],to=h.to*amount;s.z+=(to-s.z)*Math.min(1,dt*1.6);if(s.z>.01)any=true;});mesh.visible=any;},
  dispose(){from.dispose();g.dispose();m.dispose();mesh.removeFromParent();}};
}
