/* What makes a foal soft: short wool in thin layers over her whole body, longer tufts where it hangs out, and the
 * down of her first wings. All of it is drawn here from numbers, no picture is loaded for it; where it grows and what
 * colour it has comes from one small file for each step (tools/akhal/foal_wool.py). */
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
const random=seed=>()=>(seed=(seed*48271)%2147483647)/2147483647;
const files=new Map();
/** row: what the list of her files says about the wool. */
export function loadTaleWool(row){
 if(!row)return Promise.resolve(null);if(files.has(row.file))return files.get(row.file);
 const url=new URL(row.file,import.meta.url);url.searchParams.set('build',row.sha256);
 const p=fetch(url).then(r=>{if(!r.ok)throw Error('Foal wool HTTP '+r.status);return r.arrayBuffer();}).then(b=>{if(b.byteLength!==row.byteLength)throw Error('Foal wool is not whole');const n=row.vertexCount*4,t=row.triangles*6,k=row.tufts;return {row,points:new Uint8Array(b,0,n),index:new Uint16Array(b,n,row.triangles*3),at:new Uint16Array(b,n+t,k),how:new Uint8Array(b,n+t+k*2,k*2)};});
 files.set(row.file,p);p.catch(()=>files.delete(row.file));return p;
}
/** Grey wool takes the blue of the whole sky when she stands in the shade, and she would look like a blue horse. The light that
 * comes from all round is made calmer and a little fuller on her, as it is inside real down; the sun and the dusk stay as they are. */
export function calmLight(material,fill=1.72,calm=.74){
 if(!material||material.userData.taleCalm)return material;material.userData.taleCalm=true;const before=material.onBeforeCompile,key=material.customProgramCacheKey();
 material.onBeforeCompile=function(sh,r){before?.call(this,sh,r);sh.fragmentShader=sh.fragmentShader.replace('#include <aomap_fragment>',`{float taleL=dot(reflectedLight.indirectDiffuse,vec3(.30,.55,.15));reflectedLight.indirectDiffuse=mix(reflectedLight.indirectDiffuse,vec3(1.06,1.0,.945)*taleL,${calm.toFixed(2)})*${fill.toFixed(2)};}
#include <aomap_fragment>`);};
 material.customProgramCacheKey=()=>`${key}|tale-calm-3|${fill}|${calm}`;material.needsUpdate=true;return material;
}
/* ---- two small pictures, painted once ----------------------------------------------------------- */
const pictures=new WeakMap();
function paint(THREE){
 if(pictures.has(THREE))return pictures.get(THREE);
 const make=(px,w,h,wrap)=>{const t=new THREE.DataTexture(px,w,h);t.wrapS=t.wrapT=wrap?THREE.RepeatWrapping:THREE.ClampToEdgeWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t;};
 // wool from above: how high the hairs stand (r), their own shade (g), and two slow waves (b,a) that bend them
 const n=256,tall=new Float32Array(n*n),shade=new Float32Array(n*n).fill(.5),rnd=random(20261222),px=new Uint8Array(n*n*4);
 const wave=(seed,k)=>{const r=random(seed),g=Array.from({length:k*k},r);return (x,y)=>{const u=x/n*k,v=y/n*k,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,s=a*a*(3-2*a),t=b*b*(3-2*b),at=(p,q)=>g[((q%k+k)%k)*k+(p%k+k)%k];return mix(mix(at(i,j),at(i+1,j),s),mix(at(i,j+1),at(i+1,j+1),s),t);};};
 const lock=wave(77,22);
 for(let k=0;k<5200;k++){const x=rnd()*n,y=rnd()*n,r=1.5+rnd()*1.5,h=(.42+.58*rnd())*(.62+.55*lock(x,y)),s=rnd();for(let j=Math.floor(y-r);j<=y+r;j++)for(let i=Math.floor(x-r);i<=x+r;i++){const d=Math.hypot(i-x,j-y)/r;if(d>1)continue;const v=h*(1-d*d*.85),q=((j%n+n)%n)*n+(i%n+n)%n;if(v>tall[q]){tall[q]=v;shade[q]=s;}}}
 const w1=wave(5,16),w2=wave(9,16),w3=wave(3,7),w4=wave(4,7);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const q=y*n+x,i=q*4;px[i]=clamp(tall[q])*255;px[i+1]=shade[q]*255;px[i+2]=(w1(x,y)*.65+w3(x,y)*.35)*255;px[i+3]=(w2(x,y)*.65+w4(x,y)*.35)*255;}
 // four plumes of down side by side, root at the bottom: many fine bent hairs, thick below and loose at the end
 const W=512,H=256,cover=new Float32Array(W*H),light=new Float32Array(W*H).fill(.75),qx=new Uint8Array(W*H*4),r2=random(4711);
 for(let k=0;k<4;k++){const cx=(k+.5)*W/4,half=W/8-5,strands=[110,96,84,70][k];
  for(let s=0;s<strands;s++){const a=(s+.5)/strands*2-1+(r2()-.5)*.1,end=(.60+.38*Math.sqrt(Math.max(0,1-a*a*.72)))*(.72+.28*r2()),spread=a*(.80+.2*r2()),curl=(r2()-.5)*.26,phase=r2()*6.3,turns=1.5+r2()*2.5,tone=.62+.38*r2(),thick=1.5+r2()*.9;
   for(let t=0;t<=end;t+=.0022){const u=t/end,x=cx+half*(spread*Math.pow(t,.62)*1.02+curl*u*u+.045*u*Math.sin(phase+turns*t*6.3)),y=t*(H-3)+1,wide=thick*(1-.62*u*u),o=1-smooth(.80,1,u)*.55;
    for(let j=Math.floor(y-wide);j<=y+wide;j++)for(let i=Math.floor(x-wide);i<=x+wide;i++){if(j<0||j>=H||i<k*W/4+1||i>=(k+1)*W/4-1)continue;const d=Math.hypot(i-x,j-y)/wide;if(d>=1)continue;const q=j*W+i,c=(1-d*d*.6)*o;if(c>cover[q]-.04){cover[q]=Math.max(cover[q],c);light[q]=mix(light[q],tone*(1-.25*d*d),.8);}}}}
  // closed near the root, so that nothing shows through between the hairs
  for(let y=0;y<H*.52;y++){const t=y/H,w=half*.80*Math.pow(t+.02,.55)*(1-smooth(.36,.52,t)*.55);for(let x=Math.ceil(cx-w);x<=cx+w;x++){const q=y*W+x;cover[q]=Math.max(cover[q],.62*(1-smooth(.75,1,Math.abs(x-cx)/w))*(1-smooth(.40,.52,t)));}}
 }
 for(let q=0;q<W*H;q++){qx[q*4]=qx[q*4+1]=qx[q*4+2]=clamp(light[q])*255;qx[q*4+3]=clamp(cover[q])*255;}
 const out={wool:make(px,n,n,true),plume:make(qx,W,H,false)};out.plume.anisotropy=8;pictures.set(THREE,out);return out;
}
/* ---- one plume: a small bent leaf, root at x 0, tip at x 1, as the feathers of the wings are laid ---- */
function leaf(THREE,long=4){
 const pos=[],nor=[],uv=[],idx=[],across=[-1,-.36,.36,1];
 for(let i=0;i<=long;i++){const t=i/long;for(const w of across){pos.push(t,.05+.10*Math.sin(t*2.6)-.16*w*w-.10*t*t,w*.5);const n=[-.18*Math.cos(t*2.6),1,w*.62],l=Math.hypot(...n);nor.push(n[0]/l,n[1]/l,n[2]/l);uv.push((w+1)/2,t);}}
 for(let i=0;i<long;i++)for(let j=0;j<3;j++){const a=i*4+j,b=a+4;idx.push(a,a+1,b,a+1,b+1,b);}
 return {pos,nor,uv,idx};
}
const PLUME_SHADE=`
 // darker where they are covered, pale and thin at the ends: this is what looks soft
 diffuseColor.rgb*=mix(.66,1.16,smoothstep(.10,.95,vTwAlong));`;
function plumeMaterial(THREE,{vertexColors=false,name,fill}){
 const m=new THREE.MeshPhysicalMaterial({name,map:paint(THREE).plume,alphaTest:.34,side:THREE.DoubleSide,roughness:1,metalness:0,specularIntensity:.12,envMapIntensity:.62,sheen:.55,sheenRoughness:.85,sheenColor:new THREE.Color('#d8cfc8'),vertexColors});
 m.onBeforeCompile=sh=>{sh.vertexShader='attribute float twSeed;varying float vTwAlong;\n'+sh.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n vTwAlong=uv.y;vMapUv=vec2((uv.x*.98+.01+floor(fract(twSeed)*3.999))*.25,uv.y*.985+.008);');
  sh.fragmentShader='varying float vTwAlong;\n'+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>'+PLUME_SHADE)
   // both sides of a plume are lit like the coat it lies on: thin hair has no back
   .replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n if(!gl_FrontFacing)normal=normalize(mix(-normal,normal,.72));');};
 m.customProgramCacheKey=()=>'tale-plume-3';return calmLight(m,fill);
}
/** The pictures of wool and down, before anybody wears them: it takes a moment, and only the first time. */
export const paintWool=THREE=>{paint(THREE);};
/** Down in place of the small feathers of a wing (assets/feathered-wings.js lays them, this draws them). */
export function downPlumes(THREE,seeds){
 const L=leaf(THREE,4),g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(L.pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(L.nor,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(L.uv,2));g.setIndex(L.idx);g.setAttribute('twSeed',new THREE.InstancedBufferAttribute(Float32Array.from({length:seeds},(_,i)=>(i*.6180339)%1),1));
 const material=plumeMaterial(THREE,{name:'Tale wing down'}),depth=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,side:THREE.DoubleSide});depth.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n mvPosition.z-=.03;gl_Position=projectionMatrix*mvPosition;');};depth.customProgramCacheKey=()=>'tale-plume-shadow-1';
 return {geometry:g,material,depth,dispose(){g.dispose();material.dispose();depth.dispose();}};
}
/* Hairs shade each other: this much brighter, and the wool is as light as the skin she shows from far away. */
const LIFT=1.25;
/** Wool and tufts for one horse. withers: her height in the game, in metres. */
export function growTaleWool({THREE,inst,wool,withers,tone=[1,1,1]}){
 if(!wool)return null;const {row,points,index,at,how}=wool,skin=inst.skin,src=skin.geometry,P=src.attributes.position;if(P.count!==row.vertexCount)throw Error('The wool belongs to another skin');
 // The mesh keeps its own measure; how many metres is one of its units?
 const a=new THREE.Vector3(),b=new THREE.Vector3(),u=new THREE.Vector3(),v=new THREE.Vector3();skin.skeleton.update();let far=0;for(let i=0,j=Math.floor(P.count/2);i<400;i++){const p=(i*37)%P.count,q=(j+i*53)%P.count;u.fromBufferAttribute(P,p);v.fromBufferAttribute(P,q);const raw=u.distanceTo(v);skin.getVertexPosition(p,a).applyMatrix4(skin.matrixWorld);skin.getVertexPosition(q,b).applyMatrix4(skin.matrixWorld);if(raw>1e-6)far+=a.distanceTo(b)/raw/400;}
 const metre=1/far,group=[],pic=paint(THREE);
 // --- the layers
 const g=new THREE.InstancedBufferGeometry();for(const k of ['position','normal','skinIndex','skinWeight'])g.setAttribute(k,src.attributes[k]);g.setAttribute('taleWool',new THREE.BufferAttribute(points,4,true));g.setIndex(new THREE.BufferAttribute(index,1));g.boundingSphere=src.boundingSphere||(src.computeBoundingSphere(),src.boundingSphere);g.boundingBox=src.boundingBox;g.instanceCount=8;
 const uni={twLong:{value:row.length*metre},twCount:{value:8},twGrain:{value:1/(.102*withers/.96*metre)},twTone:{value:new THREE.Color().setRGB(...tone).multiplyScalar(LIFT)},twPic:{value:pic.wool},twOver:{value:.0018*withers/1.60*metre}};
 const m=new THREE.MeshPhysicalMaterial({name:'Tale wool',roughness:1,metalness:0,specularIntensity:.10,envMapIntensity:.62,sheen:.34,sheenRoughness:.80,sheenColor:new THREE.Color('#a8a4a2')});
 m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,uni);
  sh.vertexShader='attribute vec4 taleWool;uniform float twLong,twCount,twOver;varying vec3 vTwAt,vTwN;varying vec4 vTwCol;varying float vTwH;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 {float h=1.0-float(gl_InstanceID)/twCount,L=taleWool.x*twLong;h=mix(.20,1.0,h);vec3 comb=vec3(0.0,-.55,-1.0);comb-=normal*dot(comb,normal);
  transformed+=(normal*h*(1.0-.22*h)+comb*(.62*h*h))*L;
  // its net of triangles is wider than that of her skin: it starts a little above, or the skin would look through on every bend
  transformed+=normal*twOver*smoothstep(.03,.16,taleWool.x);vTwH=1.0-float(gl_InstanceID)/twCount;vTwAt=position;vTwN=normal;vTwCol=vec4(taleWool.yzw,taleWool.x);}`);
  sh.fragmentShader='uniform sampler2D twPic;uniform float twGrain,twCount;uniform vec3 twTone;varying vec3 vTwAt,vTwN;varying vec4 vTwCol;varying float vTwH;\n'+sh.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
 if(vTwCol.a<.035)discard;
 // seen from above every tuft is long and thin, along the way the hair grows
 vec3 twA=abs(vTwN);vec2 twQ=twA.x>=twA.y&&twA.x>=twA.z?vec2(dot(vTwAt.zy,vec2(-.876,-.482))*.50,dot(vTwAt.zy,vec2(.482,-.876))*1.18):twA.y>=twA.z?vec2(vTwAt.z*.50+.31,vTwAt.x*1.18):vec2(vTwAt.y*.50+.57,vTwAt.x*1.18);twQ*=twGrain;
 vec4 twSlow=texture2D(twPic,twQ*.31+.13);twQ+=(twSlow.ba-.5)*(.030+.050*vTwH);                 // every tuft leans its own way, more so at its ends
 // short hair, as on her face, is finer hair
 float twShort=1.0-smoothstep(.34,.62,vTwCol.a);vec4 twHair=mix(texture2D(twPic,twQ),texture2D(twPic,twQ*1.9+.37),twShort);float twTall=twHair.r*(.70+.62*twSlow.b);
 // the lowest layer is closed, so that few layers do not leave islands of bare skin
 if(twTall<(vTwH*twCount-1.0)/max(1.0,twCount-1.0)*.86)discard;float twDeep=smoothstep(2.0,8.0,twCount);
 diffuseColor.rgb=pow(vTwCol.rgb,vec3(2.2))*twTone*mix(mix(.92,.62,twDeep),mix(1.02,1.16,twDeep),smoothstep(.05,1.0,vTwH))*(1.0+mix(.10,.24,twDeep)*(1.0-.55*twShort)*(twHair.g-.5))*(.93+.14*twSlow.a);`);};
 m.customProgramCacheKey=()=>'tale-wool-6';calmLight(m,2.0,.92);
 const mesh=new THREE.SkinnedMesh(g,m);mesh.name='Tale wool';mesh.bind(skin.skeleton,skin.bindMatrix);mesh.bindMode=skin.bindMode;mesh.frustumCulled=skin.frustumCulled;mesh.castShadow=false;mesh.receiveShadow=true;mesh.position.copy(skin.position);mesh.quaternion.copy(skin.quaternion);mesh.scale.copy(skin.scale);mesh.matrixAutoUpdate=skin.matrixAutoUpdate;mesh.matrix.copy(skin.matrix);if(skin.boundingSphere)mesh.boundingSphere=skin.boundingSphere;(skin.parent||inst.scene).add(mesh);group.push(mesh);
 // --- the tufts, every one a plume that moves with the skin it grows on
 const L=leaf(THREE,3),N=at.length,V=L.pos.length/3,pos=new Float32Array(N*V*3),nor=new Float32Array(N*V*3),uv=new Float32Array(N*V*2),col=new Float32Array(N*V*3),seed=new Float32Array(N*V),si=new Uint16Array(N*V*4),sw=new Float32Array(N*V*4),idx=new Uint32Array(N*L.idx.length),n=new THREE.Vector3(),d=new THREE.Vector3(),w=new THREE.Vector3(),up=new THREE.Vector3(),c=new THREE.Color(),rnd=random(99),NOR=src.attributes.normal,SI=src.attributes.skinIndex,SW=src.attributes.skinWeight;
 for(let k=0;k<N;k++){const i=at[k],long=how[k*2]/255*row.tuft*metre,kind=how[k*2+1];n.fromBufferAttribute(NOR,i).normalize();u.fromBufferAttribute(P,i);
  // it lies the way the coat lies: back and down, over a hoof only down; the down at the wing runs back into it
  d.set((rnd()-.5)*.5,kind===2?-1:kind===1?-.30+(rnd()-.5)*.55:-.62+(rnd()-.5)*.4,kind===2?-.12:-1).addScaledVector(n,-d.dot(n)).normalize().addScaledVector(n,kind===1?.16:kind===2?.30:.24+.18*rnd()).normalize();w.crossVectors(d,n).normalize();up.crossVectors(w,d).normalize();
  const wide=long*(kind===1?.78:kind===2?.42:.55)*(.8+.4*rnd()),s=rnd(),shade=(.94+.12*rnd());c.setRGB(points[i*4+1]/255,points[i*4+2]/255,points[i*4+3]/255,THREE.SRGBColorSpace).multiplyScalar(shade);c.r*=tone[0]*LIFT;c.g*=tone[1]*LIFT;c.b*=tone[2]*LIFT;
  for(let q=0;q<V;q++){const o=k*V+q,x=L.pos[q*3]*long,y=L.pos[q*3+1]*wide-.0015*metre,z=L.pos[q*3+2]*wide;pos[o*3]=u.x+d.x*x+up.x*y+w.x*z;pos[o*3+1]=u.y+d.y*x+up.y*y+w.y*z;pos[o*3+2]=u.z+d.z*x+up.z*y+w.z*z;
   // lit like the skin below it, with only a little of its own roundness
   const X=L.nor[q*3],Y=L.nor[q*3+1],Z=L.nor[q*3+2];v.copy(n).multiplyScalar(1.4).addScaledVector(d,X*.5).addScaledVector(up,Y*.5).addScaledVector(w,Z*.45).normalize().toArray(nor,o*3);uv[o*2]=L.uv[q*2];uv[o*2+1]=L.uv[q*2+1];c.toArray(col,o*3);seed[o]=s;for(let e=0;e<4;e++){si[o*4+e]=SI.getComponent(i,e);sw[o*4+e]=SW.getComponent(i,e);}}
  for(let q=0;q<L.idx.length;q++)idx[k*L.idx.length+q]=L.idx[q]+k*V;}
 const tg=new THREE.BufferGeometry();for(const [name,array,size]of [['position',pos,3],['normal',nor,3],['uv',uv,2],['color',col,3],['twSeed',seed,1],['skinIndex',si,4],['skinWeight',sw,4]])tg.setAttribute(name,new THREE.BufferAttribute(array,size));tg.setIndex(new THREE.BufferAttribute(idx,1));tg.boundingSphere=g.boundingSphere;tg.boundingBox=g.boundingBox;
 const tm=plumeMaterial(THREE,{vertexColors:true,name:'Tale tufts',fill:2.0}),tufts=new THREE.SkinnedMesh(tg,tm);tufts.name='Tale tufts';tufts.bind(skin.skeleton,skin.bindMatrix);tufts.bindMode=skin.bindMode;tufts.frustumCulled=skin.frustumCulled;tufts.castShadow=false;tufts.receiveShadow=true;tufts.position.copy(skin.position);tufts.quaternion.copy(skin.quaternion);tufts.scale.copy(skin.scale);tufts.matrixAutoUpdate=skin.matrixAutoUpdate;tufts.matrix.copy(skin.matrix);(skin.parent||inst.scene).add(tufts);group.push(tufts);
 const many=withers<1?[8,6,4,2]:[6,4,3,2];let layers=many[0];const full=uni.twLong.value;
 return {mesh,tufts,metre,get layers(){return layers;},
  /** d: how far away she is for the eye, in metres at the usual field of view */
  distance(d){const want=d<4.5?many[0]:d<7?many[1]:d<11?many[2]:d<19?many[3]:0;layers=want;mesh.visible=want>0;if(want){g.instanceCount=want;uni.twCount.value=want;uni.twLong.value=full*(1-smooth(13,19,d));}tufts.visible=d<30;},
  dispose(){for(const o of group)o.removeFromParent();
   // the skin's own points belong to every horse of this shape: they are let go, not thrown away
   for(const k of ['position','normal','skinIndex','skinWeight'])g.deleteAttribute(k);g.dispose();tg.dispose();m.dispose();tm.dispose();}};
}
