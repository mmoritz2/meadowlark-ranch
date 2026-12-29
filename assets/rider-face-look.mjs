import {smallMemory} from './small-memory.mjs?v=hair-cuts-1';
import {SHEET,FRECKLES,FACE_PAINT,drawPaint,drawFreckles} from './rider-face-paint.mjs?v=1';
/* Freckles, face paint and plasters on a rider's face.
   What somebody chose is drawn once on a picture (rider-face-paint.mjs) that lies round the face like a mask: from side to side by the angle round
   the head, from chin to brow by the height. The skin's shader reads it there, so it follows every curve, takes the same light as the skin and
   costs one look-up. Riders with the same look share one picture; the last one to go takes it along. */
const pick=(list,id)=>list.some(x=>x.id===id)?id:'none',DEFAULT_SKIN='#d2996f';
const sheets=new Map();let blank=null;
const SIZE=smallMemory()?512:1024;   // a phone needs no more, and has less room
const mix=(hex,k)=>{const n=parseInt(hex.slice(1),16);return [n>>16&255,n>>8&255,n&255].map((v,i)=>Math.round(v*k[i]));};
function canvas(px){const c=document.createElement('canvas');c.width=c.height=px;return c;}
/** freckles are the skin's own colour, only deeper: on dark skin they are darker still, never lighter */
function freckled(ctx,px,id,skin){const c=canvas(px),x=c.getContext('2d',{willReadFrequently:true});drawFreckles(x,px,id);const I=x.getImageData(0,0,px,px),d=I.data,[r,g,b]=mix(skin,id==='spot'?[.34,.24,.20]:[.66,.47,.36]);
 for(let i=0;i<d.length;i+=4){d[i+3]=d[i]*(id==='spot'?.95:.80);d[i]=r;d[i+1]=g;d[i+2]=b;}x.putImageData(I,0,0);ctx.drawImage(c,0,0);}
/** the picture for a look; null when the face is bare */
function sheet(T,look,px=SIZE){
 const freckles=pick(FRECKLES,look?.freckles),paint=pick(FACE_PAINT,look?.paint);if(freckles==='none'&&paint==='none')return null;
 const skin=/^#[0-9a-f]{6}$/i.test(look.skin||'')?look.skin.toLowerCase():DEFAULT_SKIN,key=[freckles,paint,freckles==='none'?'':skin,px].join('|');
 let s=sheets.get(key);if(s){s.users++;return s;}
 const c=canvas(px),x=c.getContext('2d');if(paint!=='none')drawPaint(x,px,paint);
 if(freckles!=='none'){x.globalCompositeOperation='destination-over';freckled(x,px,freckles,skin);}      // under the paint, as on real skin
 const t=new T.CanvasTexture(c);t.name='rider face: '+key;t.premultiplyAlpha=true;t.colorSpace=T.NoColorSpace;t.wrapS=t.wrapT=T.ClampToEdgeWrapping;t.anisotropy=4;
 sheets.set(key,s={key,texture:t,users:1,solid:/plaster/.test(paint)?1:0});return s;
}
const leave=s=>{if(s&&!--s.users){sheets.delete(s.key);s.texture.dispose();}};
/** one rider's face: uniforms for the skin, wear(look) whenever the look changes */
export function createFaceLook(T){
 if(!blank){blank=new T.DataTexture(new Uint8Array(4),1,1);blank.needsUpdate=true;}
 const uniforms={uFaceSheet:{value:blank},uFaceOn:{value:0},uFaceSolid:{value:0}};let mine=null,gone=false;
 return {uniforms,get key(){return mine?.key||'';},
  wear(look){if(gone)return;const next=sheet(T,look);leave(mine);mine=next;uniforms.uFaceSheet.value=next?next.texture:blank;uniforms.uFaceOn.value=next?1:0;uniforms.uFaceSolid.value=next?.solid||0;},
  dispose(){gone=true;leave(mine);mine=null;uniforms.uFaceSheet.value=blank;uniforms.uFaceOn.value=0;}};
}
export const faceSheets=()=>[...sheets.values()].map(s=>({key:s.key,users:s.users}));
export const FACE_GLSL_HEAD=`uniform sampler2D uFaceSheet;uniform float uFaceOn,uFaceSolid;
float rnPaint=0.;
vec3 rnPaintLinear(vec3 c){return c*(c*(c*.305306011+.682171111)+.012522878);}
`;
/** where: a GLSL vec3 with the point on her face in her own bind pose. zc: middle of the skull, chin: height of the sheet's lower edge, k: her size against the girl's. lip: how much of a lip this is */
export const faceGLSL=({where,zc,chin,k=1,lip='0.'})=>`if(uFaceOn>.5){vec3 facePoint=${where};float faceAngle=atan(facePoint.x,facePoint.z-(${zc.toFixed(5)}));
 vec2 faceUV=vec2(.5+faceAngle*${(90/SHEET.wide).toFixed(5)},(facePoint.y-(${chin.toFixed(5)}))*${(1000/SHEET.tall/k).toFixed(5)});vec4 facePaint=texture2D(uFaceSheet,faceUV);
 facePaint*=step(abs(faceAngle),1.24)*step(abs(faceUV.y-.5),.5)*(1.-.8*(${lip}));rnPaint=facePaint.a;
 // paint is a thin layer: a little of the skin's own light and shade still shows through it
 vec3 faceColour=rnPaintLinear(facePaint.rgb/max(facePaint.a,.004));diffuseColor.rgb=mix(diffuseColor.rgb,faceColour,facePaint.a*mix(.93,1.,uFaceSolid));}
`;
