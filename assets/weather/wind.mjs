/* One wind for everything that bends in it. Grass, reeds, bushes, leaves and manes read the same two numbers, so a gust
   goes through all of them together, and over a meadow it rolls like a wave over water.
   blow: how strong it is now, 0..1; clock: its own time, which runs faster in a strong wind and never jumps.
   wet: how much rain hangs in the leaves; wet leaves are darker and a little cooler. */
export const WIND={blow:{value:.22},clock:{value:0},wet:{value:0}};
export const HEADING=[.94,.34];                                        // where it blows to: east and a little south
export const WORDS=`uniform float windBlow,windClock;
float windLean(){return .74+1.5*windBlow;}
vec2 windBow(vec2 at){float a=dot(at,vec2(.94,.34)),b=dot(at,vec2(-.34,.94));
 float g=.5+.5*sin(a*.085-windClock*1.15+1.3*sin(b*.045+windClock*.21));g*=.6+.4*sin(a*.031-windClock*.53+b*.012);
 return vec2(.94,.34)*windBlow*windBlow*(.10+.50*g*g);}
vec2 windIn(mat4 m,vec2 w){vec2 a=m[0].xz,b=m[2].xz;return vec2(dot(a,w)/max(dot(a,a),1.0e-6),dot(b,w)/max(dot(b,b),1.0e-6))*length(m[1].xyz);}
`;
/* What each plant says about swaying, and what the wind adds right behind it. The plants keep their own words. */
const RULES=[
 [/float nearGrassWindZ=[^;]+;/,'vec2 nearGrassGust=windIn(instanceMatrix,windBow(instanceMatrix[3].xz));nearGrassWindX=nearGrassWindX*windLean()+nearGrassGust.x;nearGrassWindZ=nearGrassWindZ*windLean()+nearGrassGust.y;'],
 [/float middleGrassWind=[^;]+;/,'middleGrassWind=middleGrassWind*windLean()+windIn(instanceMatrix,windBow(middleGrassIP)).x;'],
 [/transformed\.z\+=cos\(uTime\*1\.2\+wph\)\*transformed\.y\*0?\.16;/,'transformed.xz+=windIn(instanceMatrix,windBow(ip.xz))*transformed.y*.75;'],
 [/transformed\.z\+=cos\(uFT\*0\.93\+ph\)\*transformed\.y\*([\d.]+);/,'transformed.xz+=windIn(instanceMatrix,windBow(ip.xz))*transformed.y*$1*5.5;'],
 [/transformed\.z\+=cos\(reedTime\*\.92\+reedPhase\)[^;]+;/,'transformed.xz+=windIn(instanceMatrix,windBow(reedSite))*position.y*position.y*.24;'],
 [/transformed\.z\+=sin\(scanWind\*1\.1\+scanPhase\)[^;]+;/,'transformed.xz+=windIn(instanceMatrix,windBow(instanceMatrix[3].xz))*scanTip*.055*(1.0+.35*sin(scanWind*3.1+scanPhase+position.y*1.7));'],
 [/transformed\.z\+=sin\(yardWind\*\.8\+phase\*1\.3\)[^;]+;/,'transformed.xz+=windIn(instanceMatrix,windBow(instanceMatrix[3].xz))*anchor*anchor*.10;'],
 [/transformed\.z\+=sin\(willowWind\*\.53\+phase\*\.7\)[^;]+;/,'transformed.xz+=windBow(position.xz+modelMatrix[3].xz)*willowFlex*.85;'],
 [/transformed\.z\+=cos\(oakWind\*\.64\+position\.z\*\.76\)[^;]+;/,'transformed.xz+=windBow(position.xz+modelMatrix[3].xz)*oakFlex*.55;'],
 [/transformed\.z\+=sin\(cypressWind\*\.51\+position\.y\)[^;]+;/,'transformed.xz+=windBow(position.xz)*crownBend*.55;'],
 [/transformed\.z\+=sin\(hedgeSway\*1\.35[^;]+;/,'transformed.xz+=windBow(hedgeAt.xz)*hedgeTip*.09;'],
 [/transformed\.z\+=cos\(flowerTime\*1\.2\+fWave\)[^;]+;/,'transformed.xz+=windIn(instanceMatrix,windBow(fRoot))*transformed.y*.7;'],
];
const TINT='#include <color_fragment>';
export function bend(sh){
 const v=sh.vertexShader;if(v.includes('windBlow'))return sh;
 for(const [say,add]of RULES)if(say.test(v)){sh.uniforms.windBlow=WIND.blow;sh.uniforms.windClock=WIND.clock;sh.vertexShader=WORDS+v.replace(say,m=>m+add.replace('$1',m.match(say)[1]||''));
  if(sh.fragmentShader?.includes(TINT)){sh.uniforms.windWet=WIND.wet;sh.fragmentShader='uniform float windWet;\n'+sh.fragmentShader.replace(TINT,TINT+'\ndiffuseColor.rgb*=mix(vec3(1.0),vec3(.68,.76,.72),windWet);');}
  break;}
 return sh;
}
/* The same for a whole material, after everything else has had its say. */
export function breezy(mat){
 const own=mat.onBeforeCompile,key=mat.customProgramCacheKey?.bind(mat);
 mat.onBeforeCompile=function(sh,renderer){own?.call(this,sh,renderer);bend(sh);};
 mat.customProgramCacheKey=()=>(key?.()||'')+'|wind-1';return mat;
}
