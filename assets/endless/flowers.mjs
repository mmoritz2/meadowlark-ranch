/* The flower meadow. Close to her every bloom is a small shape of its own on a stem;
   further off a drift is a few upright sprays, and beyond that the ground holds the
   colour (ground.mjs). All three read the same drifts from land.mjs. */
import {hash,bloomAt,onLand,inset,biomeWeights} from './land.mjs?v=larkgate-1';
import {BLOOMS,bloomKind} from './tile.mjs?v=larkgate-1';
import {veil} from './opening.mjs?v=larkgate-1';
import {bend} from '../weather/wind.mjs?v=1';
const quiet=(seed,build)=>{const r=Math.random;let s=seed|0;Math.random=()=>{s=(Math.imul(s,1664525)+1013904223)|0;return (s>>>0)/4294967296;};try{return build();}finally{Math.random=r;}};
// One handful of open flowers: seven blooms of uneven height, some leaves at the foot.
function handful(T){
 const P=[],N=[],C=[],M=[],I=[],n=T.Vector3,push=(p,normal,c,mask)=>{P.push(p.x,p.y,p.z);N.push(normal.x,normal.y,normal.z);C.push(...c);M.push(mask);return P.length/3-1;};
 const stem=[.17,.28,.07],leaf=[.15,.30,.07],eye=[.78,.52,.08];
 for(let k=0;k<7;k++){
  const a=k*2.39996+.4,r=.09+.27*Math.sqrt(k/6),x=Math.cos(a)*r,z=Math.sin(a)*r,h=.26+.30*hash(k,3,71),lean=.05+.07*hash(k,4,71),tx=x+Math.cos(a)*lean,tz=z+Math.sin(a)*lean,side=new n(-Math.sin(a+.6),0,Math.cos(a+.6)).multiplyScalar(.0065);
  const top=new n(tx,h,tz),up=new n(Math.cos(a)*.3,.95,Math.sin(a)*.3);
  const b=[push(new n(x,0,z).sub(side),up,stem,0),push(new n(x,0,z).add(side),up,stem,0),push(top.clone().add(side),up,stem,0),push(top.clone().sub(side),up,stem,0)];I.push(b[0],b[1],b[2],b[0],b[2],b[3]);
  // Six petals round a raised eye, the whole face turned a little to the light.
  const tilt=new T.Quaternion().setFromUnitVectors(new n(0,1,0),new n(Math.cos(a*1.7)*.42,1,Math.sin(a*1.7)*.42).normalize()),face=new n(0,1,0).applyQuaternion(tilt),size=.046+.020*hash(k,5,71);
  const at=(x,y,z)=>new n(x,y,z).applyQuaternion(tilt).add(top);
  for(let p=0;p<6;p++){
   const q=p*1.0472,w=.42,o=push(at(0,0,0),face,[.72,.72,.72],1),l=push(at(Math.cos(q-w)*size*.96,size*.20,Math.sin(q-w)*size*.96),face,[.95,.95,.95],1),e=push(at(Math.cos(q)*size*1.10,size*.27,Math.sin(q)*size*1.10),face,[1,1,1],1),g=push(at(Math.cos(q+w)*size*.96,size*.20,Math.sin(q+w)*size*.96),face,[.86,.86,.86],1);
   I.push(o,e,l,o,g,e);
  }
  const c=push(at(0,size*.36,0),face,eye,0),ring=[0,1,2,3].map(p=>push(at(Math.cos(p*1.571)*size*.27,size*.12,Math.sin(p*1.571)*size*.27),face,[.55,.33,.05],0));for(let p=0;p<4;p++)I.push(c,ring[(p+1)%4],ring[p]);
 }
 for(let k=0;k<6;k++){
  const a=k*1.05+.2,l=.15+.08*hash(k,6,71),w=.022,d=new n(Math.cos(a),0,Math.sin(a)),s=new n(-d.z,0,d.x).multiplyScalar(w),o=d.clone().multiplyScalar(.05+.10*hash(k,7,71)),up=new n(d.x*.4,.9,d.z*.4);
  const b=[push(o.clone(),up,leaf,0),push(o.clone().addScaledVector(d,l*.5).add(s).setY(l*.75),up,leaf,0),push(o.clone().addScaledVector(d,l*.5).sub(s).setY(l*.75),up,leaf,0),push(o.clone().addScaledVector(d,l).setY(l*1.05),up,[.22,.40,.10],0)];I.push(b[0],b[1],b[2],b[1],b[3],b[2]);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setAttribute('petal',new T.Float32BufferAttribute(M,1));g.setIndex(I);g.computeBoundingSphere();return g;
}
// A far spray: two crossed sheets of painted blooms. Red in the picture is petal, green is stem.
function spray(T){
 const c=document.createElement('canvas');c.width=256;c.height=128;const x=c.getContext('2d');x.clearRect(0,0,256,128);
 for(let i=0;i<70;i++){const a=8+240*hash(i,1,72),h=26+82*hash(i,2,72)*(1-.35*Math.abs(a/128-1));x.strokeStyle='rgba(0,150,0,1)';x.lineWidth=1.6;x.beginPath();x.moveTo(a,128);x.lineTo(a+6*(hash(i,3,72)-.5),128-h);x.stroke();}
 for(let i=0;i<70;i++){const a=8+240*hash(i,1,72)+6*(hash(i,3,72)-.5),h=26+82*hash(i,2,72)*(1-.35*Math.abs(a/128-1)),r=3.4+2.6*hash(i,4,72),l=170+85*hash(i,5,72);x.fillStyle=`rgb(${l|0},0,0)`;x.beginPath();x.ellipse(a,128-h,r,r*.72,0,0,7);x.fill();}
 const t=new T.CanvasTexture(c);t.colorSpace=T.NoColorSpace;t.anisotropy=4;t.generateMipmaps=true;return t;
}
function crossed(T,w,h,part=1){const g=new T.BufferGeometry(),P=[],U=[],N=[],I=[];for(const r of [0,1.571]){const c=Math.cos(r)*w/2,s=Math.sin(r)*w/2,b=P.length/3;P.push(-c,0,-s,c,0,s,c,h,s,-c,h,-s);const from=r?1-part:0;U.push(from,0,from+part,0,from+part,1,from,1);for(let k=0;k<4;k++)N.push(0,1,0);I.push(b,b+1,b+2,b,b+2,b+3);}g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);g.computeBoundingSphere();return g;}

/* A window of square cells round her. A cell always holds the same flowers; new cells
   are sown a few at a time, nearest first, where the shader has them at size nothing. */
class Field{
 constructor({THREE:T,parent,geometry,material,cell,width,per,name,uniforms,place}){
  Object.assign(this,{cell,width,per,place,uniforms,cx:1e9,cz:1e9,queue:[],slots:new Array(width*width),waited:0});
  this.mesh=new T.InstancedMesh(geometry,material,width*width*per);this.mesh.name=name;this.mesh.frustumCulled=false;this.mesh.castShadow=false;this.mesh.receiveShadow=true;this.mesh.userData.fineGroundCover=true;
  this.mesh.setColorAt(0,new T.Color());this.mesh.instanceMatrix.array.fill(0);this.mesh.count=0;parent.add(this.mesh);
  this.rows=Array.from({length:width*width},()=>({count:0,matrix:new Float32Array(per*16),color:new Float32Array(per*3)}));
 }
 clear(){this.cx=this.cz=1e9;this.slots.fill(undefined);for(const r of this.rows)r.count=0;}
 send(){
  let n=0;const m=this.mesh.instanceMatrix,c=this.mesh.instanceColor;for(const r of this.rows){if(!r.count)continue;m.array.set(r.matrix.subarray(0,r.count*16),n*16);c.array.set(r.color.subarray(0,r.count*3),n*3);n+=r.count;}
  this.mesh.count=n;for(const [a,w] of [[m,16],[c,3]]){a.clearUpdateRanges();if(n)a.addUpdateRange(0,n*w);a.needsUpdate=true;}this.waited=0;
 }
 update(x,z,ms,among){
  const W=this.width,nx=Math.floor(x/this.cell),nz=Math.floor(z/this.cell);
  if(nx!==this.cx||nz!==this.cz){
   const jump=!(Math.abs(nx-this.cx)<=W/3&&Math.abs(nz-this.cz)<=W/3);this.cx=nx;this.cz=nz;this.queue.length=0;
   for(let j=-W/2;j<W/2;j++)for(let i=-W/2;i<W/2;i++){const ix=nx+i,iz=nz+j,slot=((ix%W+W)%W)+((iz%W+W)%W)*W,key=ix+','+iz;if(this.slots[slot]!==key)this.queue.push([ix,iz,slot,key,Math.hypot((ix+.5)*this.cell-x,(iz+.5)*this.cell-z)]);}
   // Only when she is suddenly set down among them are they all sown at once.
   if(jump&&among)ms=Infinity;else this.queue.sort((a,b)=>b[4]-a[4]);
  }
  if(!this.queue.length)return;
  const until=performance.now()+ms;
  do{const [ix,iz,slot,key]=this.queue.pop(),r=this.rows[slot];this.slots[slot]=key;r.count=0;this.place(ix,iz,r,this.per,this.cell);}while(this.queue.length&&performance.now()<until);
  if(!this.queue.length||++this.waited>=8)this.send();
 }
}
export function createFlowers({THREE:T,parent,groundAt,shown}){
 return quiet(0x51ab3e11,()=>{
  const uniforms={flowerTime:{value:0},flowerRider:{value:new T.Vector2()}},m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),v=new T.Vector3(),s=new T.Vector3();
  const shape=(mat,inner,outer,sway,start=0)=>{
   mat.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,uniforms);
    sh.vertexShader='uniform float flowerTime;uniform vec2 flowerRider;attribute float petal;varying float vPetal;varying float vDrift;varying vec3 vBloomColor;\n'+sh.vertexShader.replace('#include <color_vertex>',`
     vColor=vec3(1.0);vPetal=petal;vBloomColor=vec3(1.0);
     #ifdef USE_COLOR
      vColor=color;
     #endif
     #ifdef USE_INSTANCING_COLOR
      vBloomColor=instanceColor;vColor=mix(vColor,vColor*instanceColor,petal);
     #endif`).replace('#include <begin_vertex>',`#include <begin_vertex>
     vec2 fRoot=instanceMatrix[3].xz,fAway=fRoot-flowerRider;float fFar=length(fAway);vDrift=smoothstep(34.0,105.0,fFar);
     transformed*=(1.0-smoothstep(${inner.toFixed(1)},${outer.toFixed(1)},fFar))*${start?`smoothstep(${start.toFixed(1)},${(start*1.6).toFixed(1)},fFar)`:'1.0'};
     float fWave=fRoot.x*.19+fRoot.y*.13;
     transformed.x+=(sin(flowerTime*1.7+fWave)*${sway}+sin(flowerTime*3.1+fWave*2.3)*.06)*transformed.y;transformed.z+=cos(flowerTime*1.2+fWave)*.13*transformed.y;
     float fPart=1.0-smoothstep(.35,1.35,fFar);transformed.xz+=normalize(fAway+vec2(.001))*fPart*transformed.y*.7;transformed.y*=1.0-fPart*.3;`);
    // A flower's light is the meadow's light: neither side of a petal or a spray turns dark.
    sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;');
    if(mat.map)sh.fragmentShader='varying float vPetal;varying float vDrift;varying vec3 vBloomColor;\n'+sh.fragmentShader.replace('#include <map_fragment>',`vec4 fInk=texture2D(map,vMapUv,-1.1);diffuseColor.a*=fInk.a;
     float fPetal=smoothstep(.30,.60,fInk.r);diffuseColor.rgb=mix(vec3(.13,.22,.055),vBloomColor*(.55+.5*fInk.r),fPetal*(1.0-.62*vDrift));`).replace('#include <color_fragment>','');
    veil(sh,shown);bend(sh);
   };
   mat.customProgramCacheKey=()=>'larkgate-flowers-5-'+inner+'-'+start+'-'+!!mat.map;return mat;
  };
  const near=shape(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.82}),34,50,.15);near.name='Larkgate Valley | flowers';near.envMapIntensity=.6;
  const far=shape(new T.MeshStandardMaterial({map:spray(T),alphaTest:.42,side:T.DoubleSide,roughness:.95}),62,108,.05,24);far.name='Larkgate Valley | far flowers';far.envMapIntensity=.6;
  const wide=crossed(T,1.35,.50,.54);wide.setAttribute('petal',new T.Float32BufferAttribute(new Float32Array(8).fill(1),1));
  const color=(out,o,kind,h)=>{const c=BLOOMS[bloomKind(kind)],g=.86+.22*h;for(let k=0;k<3;k++)out[o+k]=Math.min(1,c[k]*g)**1.7;};
  const tilt=new T.Quaternion(),slope=new T.Vector3(),up=new T.Vector3(0,1,0),level=new T.Quaternion();
  const plant=(salt,thresholdOf,sizeOf,follow)=>(ix,iz,r,per,cell)=>{
   // They stand to the hill they grow on, and so are lit like it: on its dark side a white drift is not a lamp.
   const cx=(ix+.5)*cell,cz=(iz+.5)*cell,d=cell*.4;slope.set((groundAt(cx-d,cz)-groundAt(cx+d,cz))/(2*d),1,(groundAt(cx,cz-d)-groundAt(cx,cz+d))/(2*d)).normalize();
   tilt.setFromUnitVectors(up,slope);if(follow<1)tilt.slerp(level,1-follow);
   for(let k=0;k<per;k++){
    const h1=hash(ix*71+k*7,iz*37+k*3,salt),h2=hash(ix*17+k*11,iz*59+k*5,salt+1),h3=hash(ix*5+k,iz*7+k*13,salt+2),x=(ix+h1)*cell,z=(iz+h2)*cell;
    // Inside the old border stand the houses of Willowmere: none there.
    if(!onLand(x,z,0)&&!(x>300&&z>200&&x*x+z*z>456*456&&inset(x,z)>0))continue;const b=bloomAt(x,z);if(h3>thresholdOf(b.cover))continue;
    const h4=hash(k*29+iz,ix*3+k*17,salt+3),size=sizeOf(h4)*(.72+.4*b.cover);e.set((h1-.5)*.14,h4*6.283,(h2-.5)*.14);q.setFromEuler(e).premultiply(tilt);v.set(x,groundAt(x,z)-.03,z);s.set(size,size*(.85+.35*h1),size);m.compose(v,q,s);m.toArray(r.matrix,r.count*16);
    // Most of a drift is one colour; its neighbours stray into it.
    const stray=h4>.80?(h4-.9)*2.4:(h1-.5)*.07;color(r.color,r.count*3,b.kind+stray,h2);r.count++;
   }
  };
  const fields=[
   new Field({THREE:T,parent,geometry:handful(T),material:near,cell:8,width:14,per:74,name:'Larkgate Valley | flowers',uniforms,place:plant(81,c=>c*.98,h=>.82+.55*h,.5)}),
   new Field({THREE:T,parent,geometry:wide,material:far,cell:24,width:10,per:230,name:'Larkgate Valley | far flowers',uniforms,place:plant(91,c=>c*.95,h=>.8+.5*h,1)}),
  ];
  return {fields,uniforms,materials:[near,far],clear(){for(const f of fields)f.clear();},update(time,x,z,ms=.6,among=true){uniforms.flowerTime.value=time;uniforms.flowerRider.value.set(x,z);for(const f of fields)f.update(x,z,ms,among);}};
 });
}
export {biomeWeights};
