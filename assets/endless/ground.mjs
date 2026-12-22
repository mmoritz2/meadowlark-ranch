/* The valley's ground is the old countryside's own material, so both sides of the join
   are lit, wetted and hazed alike. Where the land is truly new it lays more over it:
   photographed needles and moss under the pines, the worn way, and flower colour that
   is still seen where the flowers themselves are too small to draw. */
import {GATE} from './land.mjs?v=larkgate-1';
const LAYER=`
      void valleyLayer(vec2 q,float metres,float layer,float blend,float near,out vec3 tone,out vec2 slope,out float high){
        vec2 a=q/metres,b=mat2(.788,-.616,.616,.788)*q/(metres*1.31)+vec2(.37,.61);
        vec4 sum=vec4(0.0);slope=vec2(0.0);
        if(blend<.996)sum+=texture(groundLayers,vec3(a,layer))*(1.0-blend);
        if(blend>.004)sum+=texture(groundLayers,vec3(b,layer))*blend;
        tone=sum.rgb;high=sum.a;
        if(near>.02){
          if(blend<.996){vec2 n=texture(groundRelief,vec3(a,layer)).rg;slope+=(vec2(n.r,1.0-n.g)*2.0-1.0)*(1.0-blend);}
          if(blend>.004){vec2 n=texture(groundRelief,vec3(b,layer)).rg;slope+=((vec2(n.r,1.0-n.g)*2.0-1.0)*mat2(.788,-.616,.616,.788))*blend;}
        }
      }
`;
const g=v=>v.toFixed(5),[AX,AZ,BX,BZ]=[...GATE.a,...GATE.b].map((v,i)=>v/Math.hypot(...(i<2?GATE.a:GATE.b)));
// Metres inside the two straight cuts, as land.mjs counts them.
const BORDERS=`min(${g(AX)}*p.y-${g(AZ)}*p.x,${g(BZ)}*p.x-${g(BX)}*p.y)`;
const LAY=`
      vec2 valleySlope=vec2(0.0);float valleyBare=0.0;
      // Past the last blades that are drawn the meadow keeps its tussocks, hollows and dry heads.
      float vAway=distance(terrainPosition,cameraPosition);
      float vSwath=smoothstep(62.0,112.0,vAway)*smoothstep(0.0,24.0,max(p.x,p.y)-500.0)*smoothstep(0.0,64.0,${BORDERS})*(1.0-vValley.y);
      if(vSwath>.01){
        float vClump=tNoise(p*.23+vec2(11.0,2.0)),vTuft=(tNoise(p*.9+vec2(3.1,7.7))-.5)*1.1*(1.0-smoothstep(150.0,340.0,vAway))+(vClump-.5)*.9+(tNoise(p*.061+vec2(5.0,23.0))-.5)*.5;
        surface*=1.0+clamp(vTuft,-.55,.55)*.60*vSwath;
        surface*=mix(vec3(1.0),vec3(1.13,1.0,.74),smoothstep(.08,.42,vTuft+(vClump-.5)*.5)*.6*vSwath);
      }
      if(vValley.x>.004||vValley.z<.74){
        float vSight=distance(terrainPosition,cameraPosition),vNear=1.0-smoothstep(28.0,90.0,vSight);
        float vFine=tNoise(p*1.9+17.0),vTurn=smoothstep(.32,.68,tNoise(p*.27+vec2(2.7,14.9)));
        float vWood=vValley.y,vWay=vValley.z*6.0,vMead=vValley.x*(1.0-vWood);
        // Ungrazed valley grass: deep and fresh in the hollows, straw-tipped on the rises.
        surface*=mix(vec3(1.0),mix(vec3(.71,.77,.65),vec3(.90,.88,.68),vValley.w),vMead*.80);
        // Close to, the old outer ground smooths its turf picture away. The ranch does not, so it is laid
        // here as it lies there: whole, in two turned copies, with its relief and the shade between tufts.
        float vSod=(1.0-smoothstep(20.0,72.0,vSight))*vMead;
        if(vSod>.01){
          vec2 sA=p/1.4,sB=vec2(-p.y,p.x)/1.61+vec2(.31,.73);
          vec3 sod=mix(texture2D(map,sA).rgb,texture2D(map,sB).rgb,vTurn)/vec3(.1287,.1635,.0355);
          surface*=mix(vec3(1.0),clamp(sod,vec3(.16),vec3(2.6)),vSod*.86)*(1.0-vSod*.20*smoothstep(.35,.75,tNoise(p*1.15+vec2(31.0,7.0))));
          vec2 lA=texture2D(meadowDetail,sA).xy*2.0-1.0,lB=texture2D(meadowDetail,sB).xy*2.0-1.0;
          valleySlope=mix(lA,vec2(lB.y,-lB.x),vTurn)*vSod*.95;
        }
        float vFar=smoothstep(14.0,64.0,vSight);
        // Open flowers seen as flecks between the grass, never as a coat of paint.
        float vFleck=smoothstep(.46,.78,tNoise(p*3.7+vec2(5.0,11.0))*.6+vFine*.4);
        surface=mix(surface,vBloom.rgb*vBloom.rgb*.62,vBloom.a*vMead*vFar*(.07+.40*vFleck));
        if(groundReady>.5){
          vec3 vTone;vec2 vLean;float vHigh;
          if(vWood>.012){
            valleyLayer(p,2.2,3.0,vTurn,vNear,vTone,vLean,vHigh);
            float vEdge=vWood+(edgeHi-.5)*.62+(vFine-.5)*.30;
            float vLitter=smoothstep(.36,.80,vEdge+(vHigh-.5)*.34)*smoothstep(.02,.16,vWood);
            vec3 vNeedles=vTone*mix(vec3(.96,.76,.58),vec3(.78,.66,.54),stand)*(.70+.22*stand);
            float vMoss=smoothstep(.50,.72,tNoise(p*.16+vec2(9.0,3.0))*.62+tNoise(p*.61)*.38)*(1.0-smoothstep(.35,.7,grade));
            vNeedles=mix(vNeedles,vTone*vec3(.66,.94,.34),vMoss*.74);
            vNeedles*=mix(1.0,.58+.84*smoothstep(.18,.82,vHigh),vNear*.85);
            // Beyond the reach of real shadows the crowns still keep the floor dark.
            vNeedles*=mix(1.0,.58,smoothstep(55.0,130.0,vSight)*vWood);
            // Looked down on, a wood is all crowns: what shows between them is green undergrowth in shade.
            float vAbove=smoothstep(.10,.34,normalize(cameraPosition-terrainPosition).y)*smoothstep(38.0,95.0,vSight);
            vNeedles=mix(vNeedles,vec3(.030,.050,.017)*(.62+.76*(tNoise(p*.42+vec2(3.0,8.0))*.6+vFine*.4)),vAbove*.88);
            surface=mix(surface,vNeedles,vLitter*.95);
            valleySlope=mix(valleySlope,vLean,vLitter);valleyBare=vLitter;
          }
          if(vWay<4.6){
            valleyLayer(p,2.4,0.0,vTurn,vNear,vTone,vLean,vHigh);
            float vRim=vWay-1.22+(edgeHi-.5)*.95+(vFine-.5)*.75+(grain-.5)*.45;
            float vCore=1.0-smoothstep(-.55,.30,vRim);
            float vScuff=(1.0-smoothstep(.1,2.0,vRim))*smoothstep(.42,.74,vFine*.5+stand*.25+grain*.25)*.80;
            // A broken line of grass between the two walked lines.
            float vMane=(1.0-smoothstep(.10,.38,vWay+(vFine-.5)*.34))*smoothstep(.40,.62,edgeHi*.6+vFine*.4)*.72*(1.0-vWood*.6);
            float vSoil=clamp(max(vCore*(1.0-vMane),vScuff),0.0,1.0);
            vSoil=smoothstep(.12,.88,vSoil+(vHigh-.5)*.55*vSoil*(1.0-vSoil)*4.0);
            vec3 vEarth=vTone*(.90+.20*macro)*mix(vec3(1.0),vec3(.66,.60,.55),vWood);
            surface=mix(surface,vEarth,vSoil);
            valleySlope=mix(valleySlope,vLean,vSoil);valleyBare=max(valleyBare,vSoil);
          }
        }
        valleySlope*=vNear;
      }
      surface*=1.0-wetWeather*.10*valleyBare;
      diffuseColor.rgb*=surface;`;
/** A material's copy() writes everything in its userData out as text, whole pictures included: a tenth of a second. */
export function copyMaterial(base){const own=base.userData;base.userData={};try{const m=base.clone();m.userData={...own};return m;}finally{base.userData=own;}}
export const GROUND_KEY='|larkgate-ground-5';
export function createValleyGround({THREE:T,ring,ringHook,ringKey,uniforms}){
 const m=copyMaterial(ring);m.name='Larkgate Valley | ground';m.defines={...ring.defines};m.userData={larkgate:true};m.defaultAttributeValues={...ring.defaultAttributeValues};
 m.bumpMap=null;m.bumpScale=0;m.vertexColors=true;
 const state={missing:[]};
 m.onBeforeCompile=function(shader,renderer){
  ringHook.call(this,shader,renderer);
  for(const k of ['groundLayers','groundRelief','groundReady'])shader.uniforms[k]=uniforms[k];
  shader.vertexShader='attribute vec4 valley;attribute vec4 bloom;varying vec4 vValley;varying vec4 vBloom;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vValley=valley;vBloom=bloom;');
  let f=shader.fragmentShader;
  const put=(anchor,text)=>{if(f.split(anchor).length!==2){state.missing.push(anchor);return;}f=f.replace(anchor,()=>text);};
  put('      diffuseColor.rgb*=surface;',LAY);
  // The old map calls part of this country a desert, part a cold north. Where the land is new it is neither.
  put('vec4 outerRegion=regionalWeights(atan(p.y,p.x));','vec4 outerRegion=regionalWeights(atan(p.y,p.x));outerRegion.xy*=1.0-vValley.x;');
  // It also had groves planned here; their brown litter would lie under open grass.
  put('float outerGrove=outerGroveWeight(p);','float outerGrove=outerGroveWeight(p)*(1.0-vValley.x);');
  // The old relief is painted on, a hand's breadth high over eight metres. Real grass stands here, and a low
  // sun would draw that relief as bright and dark stripes along a whole hillside.
  put('#include <lights_physical_fragment>',` normal=normalize(mix(normal,normalize(mat3(viewMatrix)*wn),vValley.x*.86));
      normal=normalize(normal+mat3(viewMatrix)*vec3(valleySlope.x,0.0,valleySlope.y)*.80);
      roughnessFactor=mix(roughnessFactor,max(roughnessFactor,.90),valleyBare*(1.0-wetWeather));
      #include <lights_physical_fragment>`);
  const has=n=>new RegExp('uniform[^;]*\\b'+n+'\\b').test(f);
  f=(has('groundLayers')?'':'uniform highp sampler2DArray groundLayers;')+(has('groundRelief')?'':'uniform highp sampler2DArray groundRelief;')+(has('groundReady')?'':'uniform float groundReady;')+'\nvarying vec4 vValley;varying vec4 vBloom;\n'+f;
  // After every declaration it leans on, before the first function that could call it.
  f=f.replace('void main() {',()=>LAYER+'void main() {');
  shader.fragmentShader=f;
 };
 m.customProgramCacheKey=()=>ringKey()+GROUND_KEY;
 m.valleyState=state;return m;
}
