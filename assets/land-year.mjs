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
/* Gold, orange, red and yellow crowns; pink and white blossom. Plain numbers, because the falling leaves ask for them too. */
const TONES=[[.80,.43,.045],[.76,.25,.030],[.58,.125,.012],[.70,.50,.045]],PETALS=[[.99,.58,.53],[.99,.93,.72]],vec=a=>'vec3('+a.map(v=>v.toFixed(3)).join()+')';
const GOLD=TONES.map(vec),PETAL=PETALS.map(vec);
const mod=(v,n)=>v-n*Math.floor(v/n),fract=v=>v-Math.floor(v);
/** What the crown of the tree at this place looks like: the same sum as in the shader below. `bloom`: does it flower in spring? */
export function crownAt(x,z){
 const a=mod(Math.floor(Math.fround(x)*4),128),b=mod(Math.floor(Math.fround(z)*4),128),dice=fract(a*.75487767+b*.56984029+a*b*.0173);
 return {dice,leaf:TONES[dice<.38?0:dice<.62?1:dice<.78?2:3],bloom:dice>.73,petal:PETALS[dice<.88?0:1]};
}
/* In the vertex shader of a leaf: the colour of the whole crown, by where its tree stands, so that near and far trees agree. */
export const LEAF_PARS='varying vec3 landGold;varying float landTurn;varying float landBloom;varying float landFresh;\n';
export const LEAF_VERTEX=`
    landBloom=0.0;landTurn=0.0;landFresh=0.0;landGold=vec3(0.0);
    if(landYear.x+landYear.y>0.002){
      vec2 landFoot=modelMatrix[3].xz;
      #ifdef USE_INSTANCING
        landFoot=(modelMatrix*instanceMatrix[3]).xz;
      #endif
      vec2 landP=mod(floor(landFoot*4.0),vec2(128.0));float landDice=fract(landP.x*.75487767+landP.y*.56984029+landP.x*landP.y*.0173),landMore=fract(landDice*7.0);
      landGold=landDice<0.38?${GOLD[0]}:landDice<0.62?${GOLD[1]}:landDice<0.78?${GOLD[2]}:${GOLD[3]};
      landTurn=landYear.x*(0.80+0.20*landMore);
      landFresh=landYear.y*(0.45+0.40*landMore);
      landBloom=landYear.y*smoothstep(.72,.74,landDice)*(landDice<0.88?1.0:-1.0);
    }`;
/* A green leaf is dark, a yellow one is not: the veins and the shade of the photographed leaf stay, its colour and its depth go.
 * Young leaves in spring are light and a little yellow; a part of the trees carries flowers instead. */
export const LEAF_FRAGMENT=`
    if(landTurn>0.002){
      float landLight=clamp(0.18+leafLuma*6.6,0.18,1.05);
      vec3 landLeaf=mix(landGold,landGold.yyz*vec3(1.05,.98,1.0),smoothstep(.09,.02,leafLuma)*.22)*landLight;
      diffuseColor.rgb=mix(diffuseColor.rgb,landLeaf,landTurn*leafMask);
    }
    if(landFresh>0.002){
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.27,.47,.055)*(0.20+leafLuma*5.5),landFresh*leafMask);
      vec3 landFlower=(landBloom>0.0?${PETAL[0]}:${PETAL[1]})*(0.70+leafLuma*2.4);
      diffuseColor.rgb=mix(diffuseColor.rgb,min(landFlower,vec3(.95)),abs(landBloom)*leafMask*0.90);
    }`;
/* Grass: straw gold in autumn, fresh in spring. */
export const GRASS='mix(mix(vec3(1.0),vec3(1.62,1.06,.62),landYear.x),vec3(.96,1.08,.84),landYear.y)';
