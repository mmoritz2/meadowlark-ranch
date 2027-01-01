/* The land through the year, as two numbers that the leaves and the grass read in their shaders: x how far autumn has come,
 * y how far spring has. Summer is 0,0. Winter is no number: its snow is put on while the game loads (wreath-road/winter.js).
 * The same uniform object goes to every material, so turning a leaf costs nothing. No page needed: tested with plain node. */
export const LAND={value:{x:0,y:0}};
export const CHOICES=['auto','bloom','sun','ember','frost'];
const ramp=(v,a,b)=>Math.max(0,Math.min(1,(v-a)/(b-a)));
/* By the calendar the leaves turn slowly through September and the blossom fades in May; a season somebody has chosen is always at its best. */
export function landOf(choice,season){
 if(choice!=='auto')return {snow:choice==='frost',x:choice==='ember'?1:0,y:choice==='bloom'?1:0};
 const {id,day=45,days=91}=season;
 return {snow:id==='frost',x:id==='ember'?.30+.70*ramp(day,1,32):0,y:id==='bloom'?Math.min(.45+.55*ramp(day,1,22),1-.75*ramp(day,days-30,days)):0};
}
/* In the vertex shader of a leaf: the tint of the whole crown, by where its tree stands, so that near and far trees agree. */
export const LEAF_VERTEX=`
    landBloom=0.0;
    if(landYear.x+landYear.y>0.002){
      vec2 landFoot=modelMatrix[3].xz;
      #ifdef USE_INSTANCING
        landFoot=(modelMatrix*instanceMatrix[3]).xz;
      #endif
      float landDice=fract(sin(dot(floor(landFoot*4.0),vec2(12.9898,78.233)))*43758.5453);
      vec3 landGold=landDice<0.36?vec3(1.0,.68,.17):landDice<0.62?vec3(1.0,.47,.13):landDice<0.78?vec3(.88,.28,.11):vec3(.94,.84,.33);
      seasonalTint=mix(seasonalTint,landGold,landYear.x*(0.74+0.26*fract(landDice*7.0)));
      seasonalTint=mix(seasonalTint,vec3(.90,1.0,.50),landYear.y*0.55);
      landBloom=landYear.y*smoothstep(.74,.76,landDice)*(landDice<0.88?1.0:-1.0);
    }`;
export const LEAF_FRAGMENT=`
    if(abs(landBloom)>0.002){
      vec3 landFlower=(landBloom>0.0?vec3(.90,.60,.70):vec3(.92,.90,.86))*(0.58+leafLuma*2.2);
      diffuseColor.rgb=mix(diffuseColor.rgb,min(landFlower,vec3(.95)),abs(landBloom)*leafMask*0.86);
    }`;
/* Grass: straw gold in autumn, fresh in spring. */
export const GRASS='mix(mix(vec3(1.0),vec3(1.30,1.02,.60),landYear.x),vec3(.96,1.08,.84),landYear.y)';
