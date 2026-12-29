/* The club jacket: body in the colour of the club, sleeves in a colour of your own, striped cuffs, the crest on the chest and the crest with the club's
   name on the back. Everybody you meet rides in your club, so one crest serves every jacket in sight: the colour is one shared number and the crest one
   shared picture, and both change on all jackets at once.   Cut and zip: rider-outdoor-finish.js. Who we are: setClubJacket (features/tack-wardrobe.js). */
import {outdoorFinish} from './rider-outdoor-finish.js?v=rider-level-1';
import {trimGarment} from './rider-fit.js?v=tailored-coats69-20261010';
import {CREST_PATHS} from './club-crests.mjs?v=1';
import {RUNNER} from './rider-road/runner.mjs?v=1';
const LOOK={color:'#497657',crest:'horse',name:''},shared={};let small=false;
const cream='#f3ead6',deep=(T,c,k)=>'#'+new T.Color(c).multiplyScalar(k).getHexString();
function sheet(T){if(shared.color)return shared;shared.T=T;shared.color={value:new T.Color(LOOK.color)};
 for(const [k,w,h]of[['chest',256,256],['back',small?512:1024,small?512:1024]]){const c=document.createElement('canvas');c.width=w;c.height=h;const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;shared[k]={c,t};}paint();return shared;}
/** the six signs in thread; the horse is the one that gallops on the weathervanes */
const SOLID=new Set(['horse','star','mountain']),signs={};
const signOf=k=>signs[k]||(signs[k]=k==='horse'?new Path2D('M'+RUNNER.map(([u,v])=>(u*36+28).toFixed(2)+' '+(28+(.30-v)*36).toFixed(2)).join('L')+'Z'):new Path2D(k==='horseshoe'?'M16.5 10C8 30 15 46 28 46S48 30 39.5 10':CREST_PATHS[k]||CREST_PATHS.star));
const NAILS=[[14.6,17],[12.7,26],[14.6,35],[41.4,17],[43.3,26],[41.4,35]];
/** the crest as an embroidered badge: a shield with a stitched edge and its sign in thread */
function badge(x,cx,cy,s,T){const shield=new Path2D('M8 7C16 9 23 7 28 3c5 4 12 6 20 4v22c0 11-9 18-20 24C17 47 8 40 8 29z');x.save();x.translate(cx-28*s,cy-28*s);x.scale(s,s);x.lineJoin=x.lineCap='round';
 x.fillStyle=cream;x.strokeStyle=cream;x.lineWidth=5;x.fill(shield);x.stroke(shield);x.fillStyle=deep(T,LOOK.color,.52);x.fill(shield);x.strokeStyle='rgba(70,48,24,.55)';x.lineWidth=.7;x.setLineDash([1.7,1.2]);x.save();x.translate(28,28);x.scale(1.075,1.075);x.translate(-28,-28);x.stroke(shield);x.restore();x.setLineDash([]);
 x.translate(28,27);const s0=LOOK.crest==='horse'?1:.66;x.scale(s0,s0);x.translate(-28,-28);const sign=signOf(LOOK.crest),solid=SOLID.has(LOOK.crest),draw=(col,wide)=>{x.strokeStyle=x.fillStyle=col;x.lineWidth=LOOK.crest==='horseshoe'?8.5:wide;if(solid)x.fill(sign);x.stroke(sign);};
 x.save();x.translate(.5,.9);draw('rgba(0,0,0,.35)',LOOK.crest==='horse'?.8:3.6);x.restore();draw(cream,LOOK.crest==='horse'?.5:3);if(LOOK.crest==='horseshoe'){x.fillStyle=deep(T,LOOK.color,.45);for(const [u,v]of NAILS){x.beginPath();x.arc(u,v,1.35,0,7);x.fill();}}x.restore();}
/** thread lies over it all in fine slanted lines */
function thread(x,w,h){x.save();x.globalCompositeOperation='source-atop';x.strokeStyle='rgba(30,18,8,.10)';x.lineWidth=w/420;for(let i=-h;i<w;i+=w/105){x.beginPath();x.moveTo(i,0);x.lineTo(i+h*.45,h);x.stroke();}x.restore();}
/** the name in a bow under the crest, letter by letter: higher up the jacket folds at the root of the neck as soon as she sits, and letters would be squeezed */
function bow(x,text,cx,low,r,size,wide){x.save();x.font='800 '+size+'px Nunito,"Trebuchet MS",sans-serif';x.textAlign='center';x.textBaseline='middle';const w=[...text].map(c=>x.measureText(c).width+size*.05),sum=w.reduce((a,b)=>a+b,0),k=Math.min(1,wide/sum);let a=-sum*k/r/2;x.translate(cx,low-r);x.lineJoin='round';
 [...text].forEach((c,i)=>{const half=w[i]*k/r/2;a+=half;x.save();x.rotate(-a);x.translate(0,r);x.scale(k,k);x.lineWidth=size*.16;x.strokeStyle=deep(shared.T,LOOK.color,.45);x.strokeText(c,0,0);x.fillStyle=cream;x.fillText(c,0,0);x.restore();a+=half;});x.restore();}
function paint(){if(!shared.color)return;const T=shared.T;{const c=shared.color.value.set(LOOK.color),grey=.2126*c.r+.7152*c.g+.0722*c.b;for(const k of['r','g','b'])c[k]=(c[k]+(grey-c[k])*.22)*.74;}   // wool, not paint: the daylight brightens it to the colour of the Clubhouse
 {const {c,t}=shared.chest,x=c.getContext('2d');x.clearRect(0,0,256,256);badge(x,128,130,4.05,T);thread(x,256,256);t.needsUpdate=true;}
 {const {c,t}=shared.back,n=c.width,x=c.getContext('2d');x.clearRect(0,0,n,n);badge(x,n/2,n*(LOOK.name?.31:.40),n*(LOOK.name?.0092:.0115),T);if(LOOK.name)bow(x,LOOK.name.slice(0,24),n/2,n*.72,n*.95,n*.125,n*.94);thread(x,n,n);t.needsUpdate=true;}}
/** {color,crest,name} of the club; without one the jacket is green with a horse */
export function setClubJacket(o={}){const next={color:/^#[0-9a-f]{6}$/i.test(o.color||'')?o.color:'#497657',crest:CREST_PATHS[o.crest]?o.crest:'horse',name:String(o.name||'')};if(next.color===LOOK.color&&next.crest===LOOK.crest&&next.name===LOOK.name)return false;Object.assign(LOOK,next);paint();return true;}
export const clubJacketLook=()=>({...LOOK});
export const clubJacketSheets=T=>sheet(T);
export const lightJackets=()=>{small=true;};

export function clubJacketFinish(T,kit,garment,data,{color=cream,trim,recipe}={}){
 const S=sheet(T),patches=[],arm=kit.body==='f'?.166:.196;let edge=null;
 const made=outdoorFinish(T,kit,garment,data,{color,trim:color,thread:'#8c8371',recipe,extra({parent,push,front,hemY,cuffX,ribWidth,hemWidth}){edge={hemY,cuffX,ribWidth,hemWidth};
  /* a patch is cut out of the jacket itself and lies a thread above it: it bends with every fold and nothing can come through */
  const patch=(name,x0,y0,size,side,tex)=>{const h=size/2,g=trimGarment(T,parent,[(x,y,z)=>side*(z-front.z*.35),x=>h-Math.abs(x-x0),(x,y)=>h-Math.abs(y-y0)]),p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv;if(!p.count)return;
   for(let i=0;i<p.count;i++){uv.setXY(i,.5+side*(p.getX(i)-x0)/size,.5+(p.getY(i)-y0)/size);p.setXYZ(i,p.getX(i)+n.getX(i)*.0013,p.getY(i)+n.getY(i)*.0013,p.getZ(i)+n.getZ(i)*.0013);}g.computeBoundingSphere();
   const m=new T.MeshStandardMaterial({map:tex.t,alphaTest:.45,alphaToCoverage:true,roughness:.72,metalness:0,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});m.name=name;patches.push(m);push(name,g,m);};
  patch('Club_Crest_Chest',kit.body==='f'?.074:.082,front.y-.098,.052,1,S.chest);patch('Club_Crest_Back',0,front.y-.167,kit.body==='f'?.215:.250,-1,S.back);}});
 /* which cloth is where: the body and the collar are the club's, the sleeves are yours, the ribs carry two stripes */
 const dye=(m,rib)=>{const was=m.onBeforeCompile,key=m.customProgramCacheKey();m.onBeforeCompile=sh=>{was(sh);sh.uniforms.clubColor=S.color;sh.uniforms.clubEdge={value:new T.Vector4(edge.hemY,edge.cuffX,edge.ribWidth,edge.hemWidth)};sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 clubColor;uniform vec4 clubEdge;').replace('#include <map_fragment>',`#include <map_fragment>
 float clubSleeve=smoothstep(${(arm-.0007).toFixed(4)},${(arm+.0007).toFixed(4)},abs(vClothDetail.x));
 ${rib?`float clubAt=abs(vClothDetail.x)>.30?(clubEdge.y-abs(vClothDetail.x))/clubEdge.z:(vClothDetail.y-clubEdge.x)/clubEdge.w,clubSoft=max(fwidth(clubAt),.01);
 float clubStripe=smoothstep(.22-clubSoft,.22,clubAt)*(1.-smoothstep(.38,.38+clubSoft,clubAt))+smoothstep(.58-clubSoft,.58,clubAt)*(1.-smoothstep(.74,.74+clubSoft,clubAt));
 diffuseColor.rgb=mix(clubColor*.62,diffuseColor.rgb,clubStripe);`:`diffuseColor.rgb=mix(clubColor,diffuseColor.rgb,clubSleeve);
 float clubSeam=1.-smoothstep(.0006,.0022,abs(abs(vClothDetail.x)-${arm.toFixed(4)}));diffuseColor.rgb*=1.-.34*clubSeam;`}`);};m.customProgramCacheKey=()=>key+'-club-'+(rib?'rib':'body')+kit.body;return m;};
 dye(made.material,false);for(const p of made.pieces){if(p.name==='Technical_Stand_Collar')dye(p.material,false);else if(p.name==='Technical_Ribbed_Edges')dye(p.material,true);else if(/^Outdoor_Zipped_Pocket|^Technical_Topstitch/.test(p.name)){const m=p.material;m.onBeforeCompile=sh=>{sh.uniforms.clubColor=S.color;sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 clubColor;').replace('#include <map_fragment>','#include <map_fragment>\n diffuseColor.rgb=clubColor*.58;');};m.customProgramCacheKey=()=>'club-sewing';}}
 made.evidence={...made.evidence,style:'club jacket',crest:patches.length};return made;
}
