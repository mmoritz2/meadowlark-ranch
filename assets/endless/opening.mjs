/* When the old hills behind Willowmere make room for the valley, and how it is shown.
   The rule is plain numbers, so it can be tried without the game. */
export const OPEN_AT=520,SHUT_AT=580,FORGET_AT=640;
/** Corners of everything that changes: the mouth, and the far end of the valley. */
const CORNERS=[[500,289],[422,500],[1385,800],[1031,1223]],MIDDLE=[760,640],TURN=Math.PI*2;
const wrap=a=>a-TURN*Math.round(a/TURN);
/** Is any of it in the picture? (px,pz) the eye, (lx,lz) where it looks, half its half angle of view. */
export function gapInView(px,pz,lx,lz,half){
 if(Math.hypot(lx,lz)<.2)return true;
 const mid=Math.atan2(MIDDLE[0]-px,MIDDLE[1]-pz),at=wrap(mid-Math.atan2(lx,lz));let lo=0,hi=0;
 for(const [x,z] of CORNERS){const a=wrap(Math.atan2(x-px,z-pz)-mid);if(a<lo)lo=a;if(a>hi)hi=a;}
 if(hi-lo>Math.PI)return true;
 for(const k of [-TURN,0,TURN])if(at+k+lo<half+.08&&at+k+hi>-half-.08)return true;
 return false;
}
/* open: is it open now. ready: is the land made. warm: are its surfaces ready to draw. d: metres to the
   mouth, 0 outside home. r: metres from the middle of the ranch. cut: the picture has just jumped
   elsewhere. seen: gapInView. Answers null, or what to do and over how many seconds.
   Once the land is made nothing may hold her at the old border, whatever she looks at. */
export function decide({open,ready,warm,d,r,cut,seen}){
 if(!ready)return null;
 if(!open){
  if(d>=OPEN_AT||!warm&&!cut&&!(r>432&&d<260))return null;
  return {open:true,seconds:cut||!seen?0:d>330?6:2.5};
 }
 if(d>SHUT_AT&&(cut||!seen))return {open:false,seconds:0};
 return d>FORGET_AT?{open:false,seconds:6}:null;
}
/* One view turns into the other: every point of the picture shows the old hills until its turn
   comes and the valley from then on, never both and never neither. */
const POINT='fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))';
/** Surfaces in which it found no place: those change all at once. Empty unless a shader was rewritten. */
export const unveiled=[];
export function veil(shader,shown,leaving=false){
 if(shader.fragmentShader.split('void main() {').length!==2){unveiled.push(shader.shaderName||shader.shaderType||'a surface');return false;}
 shader.uniforms.larkgateShown=shown;
 shader.fragmentShader='uniform float larkgateShown;\n'+shader.fragmentShader.replace('void main() {',()=>`void main() {\n if(${leaving?`${POINT}<larkgateShown`:`larkgateShown<1.0&&${POINT}>=larkgateShown`})discard;`);return true;
}
/** The same surface for the seconds in between. */
export function veiled(copy,base,shown,leaving){
 const m=copy(base);m.name=base.name+(leaving?' | leaving':' | coming');m.defines={...base.defines};m.defaultAttributeValues={...base.defaultAttributeValues};
 m.onBeforeCompile=(shader,renderer)=>{base.onBeforeCompile(shader,renderer);veil(shader,shown,leaving);};
 m.customProgramCacheKey=()=>base.customProgramCacheKey()+(leaving?'|larkgate-leaving-1':'|larkgate-coming-1');return m;
}
