/* Feathered wings for the winged horses.
 *
 * Laid out like a bird's: humerus, forearm and hand; ten primaries on the hand, fourteen secondaries
 * on the forearm, tertials at the elbow, and over their roots the greater, median, lesser and marginal
 * coverts above and a lining below, with scapulars that carry the plumage on to the horse's shoulder.
 * Shut, the wing folds the way a swan's does: wrist forward at the shoulder, elbow back, primaries slid
 * under the secondaries and lying along the barrel to the croup, high enough to clear a rider's knee.
 *
 * Every feather is one instance of two small meshes, so a pair of wings is four draw calls. Both wings
 * share one set of instance matrices; the left pivot is mirrored. */
const D2R=Math.PI/180;
const clamp01=v=>v<0?0:v>1?1:v,smooth=(a,b,x)=>{const t=clamp01((x-a)/(b-a));return t*t*(3-2*t);};

/* Outline of a feather, leading vane (-1) narrower than the trailing one. t: 0 quill, 1 tip. */
const vane=(t,side,covert)=>{
 const body=covert?Math.pow(Math.sin(Math.PI*Math.min(1,.10+t*.90)),.55):Math.min(1,.20+t*3.6)*Math.pow(Math.max(0,1-Math.pow(t,covert?4:7)),.62);
 return body*(covert?.5:side<0?.34:.62);
};
function featherGeometry(THREE,seg,across,covert){
 const pos=[],uv=[],idx=[],n=across*2+1;
 for(let i=0;i<=seg;i++){
  // Spend the segments where the outline turns: at the tip.
  const t=covert?i/seg:Math.pow(i/seg,.72);
  for(let j=-across;j<=across;j++){
   const side=j<0?-1:1,w=Math.abs(j)/across*vane(t,side,covert);
   const cup=(covert?.055:.075)*(1-Math.pow(Math.abs(j)/across,2)),bend=-(covert?.10:.055)*t*t;
   pos.push(t,bend+cup*Math.min(1,t*4)*(.4+w),side*w);
   uv.push((covert?.75:.25)+side*w*.24/.62,.01+t*.98);
  }
 }
 for(let i=0;i<seg;i++)for(let j=0;j<n-1;j++){const a=i*n+j,b=a+n;idx.push(a,a+1,b,a+1,b+1,b);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g;
}
/* Colour in rgb (barbs, shaft, the soft downy base) and a matching tangent-space relief. The left half
   of the sheet is a flight feather, the right half a covert. */
function featherTextures(THREE){
 const W=512,H=512,make=()=>{const c=document.createElement('canvas');c.width=W;c.height=H;return c;};
 const color=make(),relief=make(),cc=color.getContext('2d'),rc=relief.getContext('2d'),A=cc.createImageData(W,H),B=rc.createImageData(W,H);
 const hash=(x,y)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s);};
 const noise=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v);return (hash(i,j)*(1-a)+hash(i+1,j)*a)*(1-b)+(hash(i,j+1)*(1-a)+hash(i+1,j+1)*a)*b;};
 const height=new Float32Array(W*H);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const half=x<W/2?0:1,u=(x%(W/2))/(W/2)-.5,t=1-(y+.5)/H,s=u/.24*.62,a=Math.abs(s);
  // Barbs leave the shaft at a slant and curve toward the tip.
  const along=t*(half?46:74)-Math.pow(a,1.15)*(half?26:34),barb=.5+.5*Math.sin(along*6.283+noise(along*.5,half*9)*2.2);
  const clump=noise(along*.33+3,s*2.4+half*7),down=half?Math.pow(1-t,2.2):Math.pow(1-t,7);
  const shaft=Math.exp(-Math.pow(a/(.020*(1.15-t*.8)),2));
  const gap=smooth(.80,.93,noise(along*.21+40+half*13,(s>0?1:9)))*smooth(.10,.45,a)*(1-shaft);
  let v=.90+.07*(clump-.5)*2-.045*(1-barb)*(1-down)-.16*down*noise(x*.09,y*.09)-.20*gap;
  v-=.10*(1-smooth(0,.35,t));v+=.05*smooth(.80,1,t);v=v*(1-shaft*.24)+shaft*.10;
  height[y*W+x]=(barb*.35+clump*.45)*(1-shaft)*(1-gap*.8)+shaft*1.5-gap*.5+down*noise(x*.16,y*.16)*.6;
  const k=(y*W+x)*4,g=Math.max(0,Math.min(1,v))*255;A.data[k]=g;A.data[k+1]=g*(1-.006*shaft);A.data[k+2]=g*(1-.03*shaft-.015*(1-t));A.data[k+3]=255;
 }
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const at=(i,j)=>height[Math.max(0,Math.min(H-1,j))*W+Math.max(0,Math.min(W-1,i))];
  let nx=(at(x-1,y)-at(x+1,y))*.85,ny=(at(x,y+1)-at(x,y-1))*.85;const l=Math.hypot(nx,ny,1),k=(y*W+x)*4;
  B.data[k]=(nx/l*.5+.5)*255;B.data[k+1]=(ny/l*.5+.5)*255;B.data[k+2]=(1/l*.5+.5)*255;B.data[k+3]=255;
 }
 cc.putImageData(A,0,0);rc.putImageData(B,0,0);
 const map=new THREE.CanvasTexture(color),normal=new THREE.CanvasTexture(relief);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=normal.anisotropy=8;return {map,normal};
}

/* ---- the plumage ------------------------------------------------------------------------------ */
const LEN=[.41,.54,.34];
/* fold and open are directions in the wing's own frame (x out, y up, z forward) for the three bones */
const FOLD_BONE=[[.15,.02,-.38],[.0,.105,.53],[.035,-.09,-.32]],OPEN_BONE=[[.86,.30,-.16],[.90,.10,.34],[.96,-.02,-.20]];
const TILT=OPEN_BONE.map(b=>Math.atan2(b[2],b[0]));
function plumage(){
 const rows=[];let k=0;
 const add=(kind,seg,t,o)=>{const jit=((k*2654435761)%997)/997-.5,jit2=((k++*1597334677)%991)/991-.5;const r={kind,seg,t,jit,jit2,chord:0,lift:0,roll:0,flex:0,under:0,shade:1,slot:0,late:0,...o};if(seg>=0)r.angle-=TILT[seg];rows.push(r);};
 // Flight feathers. angle: open, in degrees from straight back toward the wing tip, rising steadily
 // from the elbow to the outermost primary so the trailing edge has no notch in it.
 for(let i=0;i<10;i++){const u=i/9;add(0,2,.06+.94*u,{len:.80+.36*Math.sin(Math.PI*(.18+.62*u)),wid:.205-.035*u,angle:(21+59*Math.pow(u,1.12))*D2R,fold:[.020,-.34+.12*u,-1],lift:-.020-.0035*i,roll:.13,flex:1,slot:smooth(.45,1,u),late:.18*u,foldLift:-.030-.0028*i});}
 for(let i=0;i<14;i++){const u=i/13;add(0,1,.02+.96*u,{len:.60+.17*u,wid:.190,angle:(9+10*u)*D2R,fold:[.0,-.20-.14*u,-1],lift:-.008-.001*i,roll:.14,flex:.62,late:.06,foldLift:.004+.0016*i});}
 for(let i=0;i<6;i++){const u=i/5;add(0,0,.30+.70*u,{len:.44+.15*u,wid:.190,angle:(1+7*u)*D2R,fold:[-.01,-.10-.08*u,-1],lift:.004,roll:.12,flex:.4,foldLift:.022+.004*i});}
 // Upper coverts, each row shorter and higher, shingled over the roots behind it.
 const cover=(seg,n,t0,t1,len0,len1,wid,a0,a1,chord,lift,foldY,shade,flex)=>{for(let i=0;i<n;i++){const u=n>1?i/(n-1):0;add(1,seg,t0+(t1-t0)*u,{len:len0+(len1-len0)*u,wid,angle:(a0+(a1-a0)*u)*D2R,fold:[-.005,foldY[0]+(foldY[1]-foldY[0])*u,-1],chord,lift:lift+(i%2)*.0025,foldLift:lift*.9+.012+(i%2)*.0025,roll:.035,flex,shade});}};
 cover(2, 9,.02,.98,.42,.30,.150, 19,70,-.012,.006,[-.34,-.24],.97,.42);
 cover(1,14,.00,1.0,.36,.38,.150,  8,18,-.010,.008,[-.21,-.35],.97,.30);
 cover(0, 7,.20,1.0,.30,.34,.150,  0, 8,-.008,.012,[-.12,-.20],.97,.20);
 cover(2, 8,.00,.92,.26,.17,.112, 18,60, .020,.020,[-.32,-.24],.95,.26);
 cover(1,15,.00,1.0,.24,.25,.112,  8,17, .022,.022,[-.21,-.34],.95,.18);
 cover(0, 8,.12,1.0,.21,.23,.112,  0, 8, .020,.024,[-.12,-.20],.95,.12);
 cover(2, 8,.00,.86,.165,.11,.086, 18,54, .048,.029,[-.30,-.24],.93,.12);
 cover(1,17,.00,1.0,.160,.165,.086, 8,16, .050,.032,[-.21,-.33],.93,.10);
 cover(0, 9,.05,1.0,.150,.160,.086, 0, 8, .046,.034,[-.12,-.20],.93,.08);
 // Marginals turn over the leading edge, which gives the wing its rounded front.
 for(const [seg,n] of [[2,9],[1,17],[0,10]])for(let i=0;i<n;i++){const u=(i+.5)/n;for(const edge of [0,1])add(1,seg,u*(seg===2?.9:1),{len:.105-.015*edge,wid:.070,angle:(seg===2?30:8)*D2R,fold:[-.01,-.26,-1],chord:.074+.012*edge,lift:.030-.028*edge,foldLift:.040-.026*edge,wrap:.55+.85*edge,roll:.05,shade:.92-.03*edge,flex:.05});}
 // The lining underneath, longest first.
 for(const [seg,n,len,chord] of [[2,7,.24,.000],[1,12,.27,.000],[0,5,.24,.000],[2,6,.13,.050],[1,11,.15,.052]])for(let i=0;i<n;i++){const u=i/Math.max(1,n-1);add(1,seg,u,{len,wid:.125,angle:(seg===2?18+45*u:6)*D2R,fold:[-.02,-.28,-1],chord,lift:-.034+chord*.25,foldLift:-.050+chord*.2,under:1,roll:-.08,shade:.86,flex:.3});}
 // Alula: the little thumb on the wrist.
 for(let i=0;i<3;i++)add(1,2,.02+.05*i,{len:.24-.03*i,wid:.085,angle:(46+7*i)*D2R,fold:[-.01,-.20,-1],chord:.060,lift:.022+.004*i,foldLift:.046+.004*i,roll:.05,shade:.96,flex:.2});
 // Scapulars stay with the body and carry the plumage over the shoulder.
 for(let r=0;r<3;r++)for(let i=0;i<7;i++){const u=i/6;add(1,-1,u,{len:.27-.055*r,wid:.125-.018*r,at:[.012+.020*r+.010*u,.105-.040*r-.105*u*(1-.15*r),.085-.185*u-.030*r],fold:[-.02,-.10-.16*u,-1],openDir:[.42,.05-.05*u,-1],lift:.010+.012*r,foldLift:.010+.012*r,roll:.04,shade:.95-.02*r});}
 return rows;
}

export const WING_PALETTES={
 // shoulder coverts, secondaries, primaries, the tip, and the glow only magic plumage has
 griffin:{cov:'#9a6a30',sec:'#a97a3c',prim:'#6e4b26',tip:'#38261a',sheen:'#ffe0aa'},
 white:{cov:'#cdc8c2',sec:'#dad6d1',prim:'#d2cecb',tip:'#aca7a9',sheen:'#ffffff'},
 fire:{cov:'#4a140c',sec:'#9c3412',prim:'#b9591a',tip:'#dc9c40',glow:'#ff5a14',g:.055,sheen:'#ffb070'},
 aurora:{cov:'#1f4a45',sec:'#3f7f74',prim:'#6fae9d',tip:'#c4e6d6',glow:'#4fe0b0',g:.030,sheen:'#b8ffe4'},
 galaxy:{cov:'#14142c',sec:'#262350',prim:'#4a4384',tip:'#b0a6de',glow:'#7a6ae0',g:.030,sheen:'#a8a0ff'},
 shadow:{cov:'#0f0d14',sec:'#17141f',prim:'#211c2e',tip:'#40375a',glow:'#5a3ab0',g:.018,sheen:'#8f7cd0'},
 ice:{cov:'#8fa5b4',sec:'#b4c8d4',prim:'#cddce4',tip:'#eef6fa',glow:'#9fd8f0',g:.022,sheen:'#e8f8ff'},
 eclipse:{cov:'#0d0a09',sec:'#191210',prim:'#2a1c12',tip:'#b0762c',glow:'#e08a2a',g:.026,sheen:'#ffc070'},
 gloom:{cov:'#1b1822',sec:'#292434',prim:'#393249',tip:'#6c6188',glow:'#6a50b0',g:.014,sheen:'#a090d0'},
 moonlit:{cov:'#6e7682',sec:'#98a0ac',prim:'#b9c0ca',tip:'#e8ecf2',glow:'#c0d0f0',g:.012,sheen:'#eef4ff'},
};
export function createFeatheredWings(THREE){
 let shared=null;
 const rows=plumage(),nF=rows.filter(r=>r.kind===0).length,nC=rows.length-nF;
 const assets=()=>shared||(shared={flight:featherGeometry(THREE,8,2,false),covert:featherGeometry(THREE,5,1,true),...featherTextures(THREE)});
 const V=()=>new THREE.Vector3(),bone=[V(),V(),V()],nrm=[V(),V(),V()],tr=[V(),V(),V()],joint=[V(),V(),V(),V()],fb=FOLD_BONE.map(v=>new THREE.Vector3(...v).normalize()),ob=OPEN_BONE.map(v=>new THREE.Vector3(...v).normalize());
 const p=V(),d=V(),dO=V(),n=V(),w=V(),m=new THREE.Matrix4(),up=V(),out=V(),ax=V(),q=new THREE.Quaternion(),q2=new THREE.Quaternion();
 const Z=new THREE.Vector3(0,0,1),Y=new THREE.Vector3(0,1,0);
 for(const r of rows){r.f=new THREE.Vector3(...r.fold).normalize();if(r.openDir)r.o=new THREE.Vector3(...r.openDir).normalize();}

 function pose(pair,open,beat,t){
  const u=pair[0].userData,o=clamp01(open),ph=(beat||0)*Math.PI*2;
  const f=Math.sin(ph+.42*Math.sin(ph)),v=Math.cos(ph+.42*Math.sin(ph));   // +1 top of the stroke; v: speed
  const A=o*o,still=A<.004;
  // A shut wing is still: nothing to rebuild until it moves again.
  if(still&&u.posedOpen!==undefined&&Math.abs(u.posedOpen-o)<.0008)return;
  u.posedOpen=still?o:undefined;
  const lift=Math.max(0,v)*A;                       // the recovery stroke flexes the wing at elbow and wrist
  const k=smooth(0,1,o);
  const beatAt=[f*.50*A,f*.62*A+(-v)*.10*A,f*.60*A+(-v)*.30*A],flexUp=[0,lift*.12,lift*.34];
  for(let i=0;i<3;i++){
   const kk=clamp01(smooth(0,1,clamp01(o*1.12-.06*i))-flexUp[i]);
   bone[i].copy(fb[i]).lerp(ob[i],kk);
   // Half way open the straight blend would shorten the limb through the body; carry it outward.
   bone[i].x+=Math.sin(Math.PI*kk)*.25;bone[i].normalize();
   out.set(1,.10,0);up.set(-.10,1,-.10+.10*i);nrm[i].copy(out).lerp(up,kk);
   if(A>0){q.setFromAxisAngle(Z,beatAt[i]);q2.setFromAxisAngle(Y,v*.16*A);q.premultiply(q2);bone[i].applyQuaternion(q);nrm[i].applyQuaternion(q);}
   nrm[i].addScaledVector(bone[i],-nrm[i].dot(bone[i])).normalize();
   tr[i].crossVectors(nrm[i],bone[i]).normalize();
   joint[i+1].copy(joint[i]).addScaledVector(bone[i],LEN[i]);
  }
  const aF=u.inst[0].array,aC=u.inst[1].array;let iF=0,iC=0;
  for(const r of rows){
   const s=r.seg;let len=r.len*(1+r.jit*(r.kind?.34:.07)),kr=clamp01((k-r.late)/(1-r.late));
   if(s<0){
    p.set(r.at[0],r.at[1],r.at[2]);d.copy(r.f).lerp(r.o,kr).normalize();n.set(1,.35,0).lerp(up.set(.35,1,.05),kr*.85).normalize();
    p.x+=.05*kr;p.y+=.03*kr;p.addScaledVector(n,r.lift);
   }else{
    const b=bone[s],N=nrm[s],T=tr[s];
    p.copy(joint[s]).addScaledVector(b,(r.t+(r.kind?r.jit2*.035:0))*LEN[s]);
    p.addScaledVector(T,-(r.chord+(r.kind?r.jit*.016:0))*(.35+.65*kr));
    if(kr<1&&s===1)p.y+=r.chord*(1-kr)*.9;                          // shut: the shorter rows sit higher on the shoulder
    p.addScaledVector(N,r.foldLift+(r.lift-r.foldLift)*kr);
    dO.copy(T).multiplyScalar(Math.cos(r.angle)).addScaledVector(b,Math.sin(r.angle)).addScaledVector(N,(r.under?.05:-.03));
    if(r.slot&&A)dO.addScaledVector(N,(.10+.16*Math.max(0,-v))*r.slot*A);   // the outer fingers bend up under load
    d.copy(r.f).lerp(dO,kr);
    d.addScaledVector(N,(-v*.30*A)*r.flex+Math.sin(t*17+r.jit*41)*.012*Math.abs(v)*A*r.flex+r.jit*.03);
    d.y+=r.kind?r.jit2*.16:0;d.normalize();
    n.copy(N);if(r.wrap){n.addScaledVector(T,-r.wrap).normalize();}if(r.under)n.negate();
   }
   w.crossVectors(d,n).normalize();n.crossVectors(w,d);
   const roll=r.roll*(.55+.45*kr)+r.jit*.05;                         // each vane tucks one edge under its neighbour
   ax.copy(n);n.multiplyScalar(Math.cos(roll)).addScaledVector(w,Math.sin(roll));w.multiplyScalar(Math.cos(roll)).addScaledVector(ax,-Math.sin(roll));
   m.makeBasis(d.multiplyScalar(len),n.multiplyScalar(len),w.multiplyScalar(r.wid*(1-.18*(1-kr)*(r.kind===0?1:0))));m.setPosition(p);
   if(r.kind)m.toArray(aC,16*iC++);else m.toArray(aF,16*iF++);
  }
  u.inst[0].needsUpdate=u.inst[1].needsUpdate=true;
 }
 function material(kind){
  const a=assets(),mat=new THREE.MeshPhysicalMaterial({name:kind?'Feathers_coverts':'Feathers_flight',map:a.map,normalMap:a.normal,normalScale:new THREE.Vector2(.55,.55),side:THREE.DoubleSide,roughness:.62,metalness:0,sheen:.22,sheenRoughness:.5,emissive:0x000000});
  const u=mat.userData.feather={fwTip:{value:new THREE.Color('#fff')},fwTipOn:{value:kind?.35:1},fwGlow:{value:new THREE.Color(0)}};
  mat.onBeforeCompile=sh=>{
   Object.assign(sh.uniforms,u);
   sh.fragmentShader='uniform vec3 fwTip,fwGlow;uniform float fwTipOn;\n'+sh.fragmentShader
    .replace('#include <color_fragment>',`#include <color_fragment>
 float fwT=vMapUv.y;
 // The tint warms toward the tip of each feather, and the covered root stays in its neighbour's shade.
 vec3 fwBase=diffuseColor.rgb;
 float fwL=dot(texture2D(map,vMapUv).rgb,vec3(.333));
 diffuseColor.rgb=mix(fwBase,fwTip*fwL,smoothstep(.45,1.0,fwT)*fwTipOn)*mix(mix(.80,.62,fwTipOn),1.0,smoothstep(.02,.42,fwT));`)
    .replace('#include <opaque_fragment>',`
 // Thin vanes pass the sun through; the light comes from the scene's own sun, so there is none at night.
 #if NUM_DIR_LIGHTS > 0
  float fwBack=max(0.0,-dot(normal,directionalLights[0].direction));
  outgoingLight+=diffuseColor.rgb*directionalLights[0].color*(pow(fwBack,1.6)*.115*smoothstep(.12,.55,fwT));
 #endif
 outgoingLight+=fwGlow*smoothstep(.30,1.0,fwT);
#include <opaque_fragment>`);
  };
  mat.customProgramCacheKey=()=>'feathered-wing-1';return mat;
 }
 function build(){
  const a=assets(),mats=[material(0),material(1)],dyn=n=>{const b=new THREE.InstancedBufferAttribute(new Float32Array(n*16),16);b.setUsage(THREE.DynamicDrawUsage);return b;};
  const inst=[dyn(nF),dyn(nC)],colors=[new THREE.InstancedBufferAttribute(new Float32Array(nF*3),3),new THREE.InstancedBufferAttribute(new Float32Array(nC*3),3)];
  const make=sgn=>{
   const pivot=new THREE.Group();pivot.scale.set(sgn,1,1);
   for(const i of [0,1]){const mesh=new THREE.InstancedMesh(i?a.covert:a.flight,mats[i],i?nC:nF);mesh.instanceMatrix=inst[i];mesh.instanceColor=colors[i];mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=true;mesh.name=i?'WingCoverts':'WingFlightFeathers';pivot.add(mesh);}
   pivot.userData={sgn,kind:'feather',mats,inst,colors};return pivot;
  };
  const pair=[make(-1),make(1)];tint(pair[0],null);pose(pair,.03,0,0);return pair;
 }
 function tint(pivot,type,ramp){
  const u=pivot?.userData;if(u?.kind!=='feather')return;
  let P=WING_PALETTES[type||'white'];
  if(!P){const c=(ramp||['#444','#999','#eee']).map(v=>new THREE.Color(v)),mix=(a,b,t)=>'#'+a.clone().lerp(b,t).getHexString();P={cov:mix(c[0],c[1],.35),sec:mix(c[0],c[1],.75),prim:mix(c[1],c[2],.25),tip:mix(c[1],c[2],.75),glow:'#'+c[1].getHexString(),g:.016,sheen:'#'+c[2].getHexString()};}
  const cov=new THREE.Color(P.cov),sec=new THREE.Color(P.sec),prim=new THREE.Color(P.prim),c=new THREE.Color();let iF=0,iC=0;
  for(const r of rows){
   if(r.kind===0)c.copy(r.seg===2?prim:sec);else c.copy(cov).lerp(sec,r.len>.28?.65:r.len>.18?.35:.08);
   c.multiplyScalar(r.shade*(1+r.jit*.10));c.toArray(u.colors[r.kind].array,3*(r.kind?iC++:iF++));
  }
  u.colors[0].needsUpdate=u.colors[1].needsUpdate=true;
  u.mats.forEach((mat,i)=>{const f=mat.userData.feather;f.fwTip.value.set(i?P.sec:P.tip);f.fwGlow.value.set(P.glow||'#000').multiplyScalar(P.glow?P.g*(i?.35:1):0);mat.sheenColor.set(P.sheen||'#fff');});
 }
 function disposePair(pair){for(const pivot of pair||[]){pivot.removeFromParent();for(const o of pivot.children)o.dispose?.();}for(const mat of pair?.[0]?.userData.mats||[])mat.dispose();}
 return {build,pose,tint,disposePair,count:rows.length,dispose(){if(shared){shared.flight.dispose();shared.covert.dispose();shared.map.dispose();shared.normal.dispose();shared=null;}}};
}
