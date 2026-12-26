import {createGroundField,GROUND_FIELD} from './ground-field.mjs?v=ground-field-3';
// Composes the final riding ground on top of terrain-realism.js: natural turf
// colour, tracks and waterlines drawn by the ground itself, woodland floor,
// gathered snow and arena footing. The four photographed layers live in two
// texture arrays, so all of this costs three samplers and frees five.
export const GROUND_REALISM='ground-realism-3';
export const GROUND_LAYERS=Object.freeze({trail:0,sand:1,pebbles:2,woodland:3,metres:Object.freeze([2.4,2.1,2.0,2.2])});
const Q=GROUND_FIELD,f=v=>Number.isInteger(v)?v+'.0':String(v);
const NOISE=`float wHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float wNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(wHash(i),wHash(i+vec2(1,0)),f.x),mix(wHash(i+vec2(0,1)),wHash(i+vec2(1,1)),f.x),f.y);}
`;

const HEADER=`
      uniform sampler2D groundField;
      uniform sampler2D groundWorld;
      uniform highp sampler2DArray groundLayers;
      uniform highp sampler2DArray groundRelief;
      uniform vec3 groundSnowPad;
      varying float groundRegion;
`;
export const LAYER_GLSL=`
      // Two turned copies of one scan, traded by slow noise: no visible repeat.
      // The scan's own height comes back too, so stones hold out of the grass.
      // Most ground lies wholly in one copy, and then only that copy is read.
      void groundLayer(vec2 q,float metres,float layer,float blend,float near,out vec3 tone,out vec2 slope,out float high){
        vec2 a=q/metres,b=mat2(.788,-.616,.616,.788)*q/(metres*1.31)+vec2(.37,.61);
        vec4 sum=vec4(0.0);slope=vec2(0.0);
        if(blend<.996)sum+=texture(groundLayers,vec3(a,layer))*(1.0-blend);
        if(blend>.004)sum+=texture(groundLayers,vec3(b,layer))*blend;
        tone=sum.rgb;high=sum.a;
        #ifndef CHEAP_GROUND
        if(near>.02){
          if(blend<.996){vec2 n=texture(groundRelief,vec3(a,layer)).rg;slope+=(vec2(n.r,1.0-n.g)*2.0-1.0)*(1.0-blend);}
          if(blend>.004){vec2 n=texture(groundRelief,vec3(b,layer)).rg;slope+=((vec2(n.r,1.0-n.g)*2.0-1.0)*mat2(.788,-.616,.616,.788))*blend;}
        }
        #endif
      }
`;
// Every slow field of the ground shader (field mottle, stands, two edge breakers)
// is wider than five metres, so one map of the world at a metre a texel holds
// them exactly. Drawn once by the same noise code the shader used per pixel.
const WORLD=`
      #ifndef OUTER_LANDSCAPE
        vec4 gWorld=texture2D(groundWorld,(p+500.0)/1000.0);
        // Which turned copy of the turf and snow photographs lies here: two reads at a
        // seam and one inside a patch, where four were blended on every pixel.
        float gPick=gWorld.b*3.2+gWorld.a*3.0,gStep=fract(gPick),gMix=smoothstep(.34,.66,min(gStep,1.0-gStep)*2.0);
        vec2 gSeedA=tHash2(vec2(floor(gPick+.5),17.0)),gSeedB=tHash2(vec2(floor(gPick),91.0));
      #endif
`;
const TURF=`
        float turnA=floor(gSeedA.x*4.0),turnB=floor(gSeedB.x*4.0);
        vec2 turfA=turfQuarterTurn(uv,turnA)+gSeedA*61.7,turfB=turfQuarterTurn(uv,turnB)+gSeedB*61.7;
        turf=vec3(0.0);
        if(gMix<.996)turf+=texture2D(map,turfA).rgb*(1.0-gMix);
        if(gMix>.004)turf+=texture2D(map,turfB).rgb*gMix;
`;
const FIELDS=`
      float gPathD=${f(Q.pathHigh)},gShoreD=${f(Q.shoreHigh)},gTread=0.0,gHollow=0.0,gFine=.5,gBare=0.0,gLitter=0.0,gRough=.95,gPool=0.0;
      vec2 gSlope=vec2(0.0);
      #ifndef OUTER_LANDSCAPE
        {
          vec4 gField=texture2D(groundField,(p+500.0)/1000.0);
          gPathD=gField.r*${f(Q.pathHigh-Q.pathLow)}+(${f(Q.pathLow)});
          gShoreD=gField.g*${f(Q.shoreHigh-Q.shoreLow)}+(${f(Q.shoreLow)});
          gTread=gField.b;gHollow=gField.a*2.0-1.0;
          // Fine crumble is only wanted at an edge: of a track, a bank or lying snow.
          if(upClose>.004&&(gPathD<3.8||gShoreD<4.7||gTread>.01||(p.x<30.0&&p.y<-66.0)))gFine=mix(.5,tNoise(p*1.9+3.7)*.6+tNoise(p*5.1+17.0)*.4,upClose);
          // Tracks and waterlines are drawn once, below, from true distances.
          wear=0.0;bank=0.0;wet=0.0;
        }
      #endif
`;
const FINAL=`
      #ifndef OUTER_LANDSCAPE
      {
        float gCold=clamp(max(max(snow,tundra*.8),frostFloor.z*frostDeposit),0.0,1.0);
        // Damp, lush growth follows the water and the hollows.
        surface*=mix(vec3(1.0),vec3(.76,.90,.70),(1.0-smoothstep(1.5,8.0,gShoreD+(edgeHi-.5)*1.3+(grain-.5)*.6))*(1.0-canyon*.7)*(1.0-gCold)*.65);
        // Open pasture, which is most of the picture, is finished here.
        if(gPathD<3.7||gShoreD<4.6||gTread>.02){
        float gTurn=smoothstep(.32,.68,tNoise(p*.23+vec2(9.1,3.3)));
        float gSward=smoothstep(.05,.24,dot(turf,vec3(.2126,.7152,.0722)));
        float gEdge=gPathD+(edgeHi-.5)*1.0+(grain-.5)*.65+(gFine-.5)*.75;
        float gNear=gShoreD+(edgeHi-.5)*1.3+(grain-.5)*.6+(gFine-.5)*.4;
        vec3 gSoil;vec2 gSoilSlope;float gSoilHigh;
        groundLayer(p,${f(GROUND_LAYERS.metres[0])},0.0,gTurn,upClose,gSoil,gSoilSlope,gSoilHigh);
        gSoil*=.90+.20*macro;
        // Hooves clear the middle of a track, scuff its verge, and leave a
        // broken strip of grass between the two walked lines.
        float gCore=1.0-smoothstep(-.60,.30,gEdge);
        float gScuff=(1.0-smoothstep(.1,2.2,gEdge))*smoothstep(.40,.74,gFine*.5+stand*.25+grain*.25)*.85;
        float gYard=smoothstep(.30,.86,gTread*1.05+(gFine-.5)*.65+(stand-.5)*.45);
        float gWant=max(max(gCore,gScuff),gYard);
        gWant=smoothstep(.24,.76,gWant+(gSoilHigh-gSward)*1.3*gWant*(1.0-gWant));
        if(gPathD<-1.18&&gPathD>-2.7){
          float gCrown=(1.0-smoothstep(-1.62,-1.18,gPathD))*smoothstep(-2.7,-2.2,gPathD)*smoothstep(.44,.66,tNoise(p*.34+vec2(5.0,71.0))*.55+gFine*.45);
          gWant*=1.0-gCrown*.72*(1.0-gCold)*(1.0-canyon);
        }
        if(gWant>.003){
          float gRut=(gPathD+1.02)/.34;gRut=exp(-gRut*gRut);
          vec3 gDirt=gSoil*(1.0-gRut*.13)*mix(1.0,.74,clamp(gHollow*.8+damp*.35,0.0,1.0));
          gDirt*=mix(.80,1.04,smoothstep(-1.9,-.2,-gEdge));
          gDirt*=mix(vec3(1.0),vec3(1.05,.84,.66),clamp(canyon,0.0,1.0)*.8)*mix(vec3(1.0),vec3(1.00,.66,.48),ochre*.9)
            *mix(vec3(1.0),vec3(.98,.80,.58),amber*.75)*mix(vec3(1.0),vec3(.60,.64,.56),marsh*.85);
          gDirt*=1.0-canopy*.20;
          if(gCold>.003){
            // Trodden snow packs a little greyer than the fresh snow beside it, most in the two walked lines. Its
            // tint is neutral: a cyan white over brown earth would come out green.
            float gPack=smoothstep(.34,.72,gCold*.62+gSoilHigh*.22+stand*.26);
            gDirt=mix(gDirt*vec3(.80,.80,.84),snowTex*mix(vec3(.905,.89,.93),vec3(.805,.79,.835),gRut*.8),gPack*.94);
          }
          // Rain stands in the ruts and hollows of bare ground.
          if(wetWeather>.004)gPool=wetWeather*gWant*(1.0-gCold)*(1.0-smoothstep(.04,.13,grade))*smoothstep(.45,.55,tNoise(p*.47+vec2(23.0,5.0))*.62+gFine*.16+gRut*.12+clamp(gHollow,0.0,1.0)*.20);
          surface=mix(surface,gDirt,gWant)*mix(vec3(1.0),vec3(.34,.35,.37),gPool);
          gSlope=gSoilSlope*(1.0-gCold*.6);gRough=.94;gBare=gWant;
        }
        // Waterline: silt under the surface, dark wet mud and washed stones,
        // then turf that sometimes reaches right down to the water.
        if(gNear<2.8){
          vec3 gStone;vec2 gStoneSlope;float gStoneHigh;
          groundLayer(p,${f(GROUND_LAYERS.metres[2])},2.0,1.0-gTurn,upClose,gStone,gStoneSlope,gStoneHigh);
          float gReach=mix(.12,2.2,smoothstep(.36,.68,tNoise(p*.105+vec2(3.1,47.0))));
          float gBeach=1.0-smoothstep(gReach-.55,gReach+.55,gNear);
          gBeach=smoothstep(.22,.78,gBeach+(gStoneHigh-gSward)*1.2*gBeach*(1.0-gBeach));
          float gShingle=smoothstep(.36,.62,tNoise(p*.19+vec2(61.0,8.0))*.6+gStoneHigh*.4);
          vec3 gShore=mix(gSoil*vec3(.62,.63,.58),gStone*vec3(1.02,1.0,.95),gShingle);
          float gSoak=1.0-smoothstep(.05,1.0,gNear);
          gShore*=mix(vec3(1.0),vec3(.50,.52,.50),gSoak)*mix(vec3(1.0),vec3(.52,.62,.50),1.0-smoothstep(-2.6,-.1,gShoreD));
          gShore=mix(gShore,snowTex*vec3(.87,.88,.92),gCold*(1.0-gSoak)*.8);
          surface=mix(surface,gShore,gBeach);
          gSlope=mix(gSlope,mix(gSoilSlope,gStoneSlope,gShingle),gBeach);
          gRough=mix(gRough,mix(.92,.42,gSoak),gBeach);gBare=max(gBare,gBeach);
        }
        soilWeight*=1.0-gBare;
        wear=gBare;
        }
      }
      #endif
`;
const NORMAL=`
      #if !defined(OUTER_LANDSCAPE)&&!defined(CHEAP_GROUND)
        if(gBare>.003&&upClose>.005){
          vec3 gFacing=normalize(wn+vec3(gSlope.x,0.0,gSlope.y)*.95*upClose*(1.0-gPool));
          normal=normalize(mix(normal,normalize(mat3(viewMatrix)*gFacing),gBare));
        }
      #endif
`;
const slow=(line,riding)=>[line,'      #ifdef OUTER_LANDSCAPE\n'+line+'\n      #else\n      '+riding+'\n      #endif'];
// Every edit must land exactly once; a partial patch would be worse than none.
export function patchGroundRealism(shader){
 if(shader.fragmentShader.includes('uniform sampler2D groundWorld'))return false;
 const meso='      if(pastureCover>.003)normal=normalize(normal-mat3(viewMatrix)*pastureGradient*pastureCover);';
 const edits=[
  ['      uniform float wetWeather,soilReady;','      uniform float wetWeather,soilReady;'+HEADER],
  ['      // Right-angle UV rotations keep footprint area',LAYER_GLSL+'      // Right-angle UV rotations keep footprint area'],
  ['      vec2 p = terrainPosition.xz;\n','      vec2 p = terrainPosition.xz;'+WORLD],
  [`        vec2 cell = floor(uv*.22), f=fract(uv*.22); f=f*f*(3.0-2.0*f);
        turf=vec3(0.0);
        for(int y=0;y<=1;y++)for(int x=0;x<=1;x++){
          vec2 corner=vec2(float(x),float(y));
          float w=(x==1?f.x:1.0-f.x)*(y==1?f.y:1.0-f.y);
          vec2 turfSeed=tHash2(cell+corner);
          float turfTurn=floor(turfSeed.x*4.0);
          turf += texture2D(map,turfQuarterTurn(uv,turfTurn)+turfSeed*61.7).rgb*w;
        }
`,TURF],
  slow('      float region = tNoise(p*0.0041+31.0);','float region=groundRegion;'),
  slow('      float macro  = tNoise(p*0.017)*0.62 + tNoise(p*0.047+11.0)*0.38;','float macro=gWorld.r;'),
  slow('      float stand  = tNoise(p*0.055+53.0)*0.62 + tNoise(p*0.185+7.0)*0.38;','float stand=gWorld.g;'),
  slow('      float edgeLo = tNoise(p*0.0165+71.0);','float edgeLo=gWorld.a;'),
  slow('      float edgeHi = tNoise(p*0.074+13.0);','float edgeHi=gWorld.b;'),
  // The old tints crushed blue to half and pushed green: with the daylight
  // multiplier on top, turf left the shader as neon. These bring the photo's
  // own mean to sunlit pasture, near sRGB 95,115,60, straw in the dry stands.
  ['vec3 tint = mix(vec3(.72,.85,.50), vec3(.87,.93,.64), dryness);','vec3 tint = mix(vec3(.84,1.06,1.20), vec3(1.20,1.14,1.36), dryness);'],
  ['tint*=mix(vec3(1.0),vec3(.88,.99,1.02),fieldGrazing);','tint*=mix(vec3(1.0),vec3(.95,.985,.99),fieldGrazing);'],
  ['      float wet  = max(1.0-smoothstep(1.0,3.4,riverDistance),(1.0-smoothstep(0.5,2.0,streamDistance))*streamLive);',
   '      float wet  = max(1.0-smoothstep(1.0,3.4,riverDistance),(1.0-smoothstep(0.5,2.0,streamDistance))*streamLive);'+FIELDS],
  ['      float amber  = 1.0-smoothstep(86.0,132.0,',`      #ifndef OUTER_LANDSCAPE
        // Snow gathers or it does not: thin even cover never looks like snow.
        {
          // The village snowfield lies over the low ground again, broken by
          // scoured crowns, thin under trees, and ragged where it melts out.
          float gWinter=1.0-smoothstep(54.0,122.0,length(p-vec2(-160.0,-210.0))+ecoA*.45);
          float gField=gWinter*(.70-.34*canopy+.30*gHollow)*(1.0-smoothstep(.34,.70,grade));
          snow=max(snow,gField);
          snow=smoothstep(.20,.60,snow+((stand-.5)*.62+(grain-.5)*.34+(gFine-.5)*.16)*4.0*snow*(1.0-snow));
          thawLitter*=1.0-snow;
        }
      #endif
      float amber  = 1.0-smoothstep(86.0,132.0,`],
  ['      float frostPowderAmount=mix(',`      #ifndef OUTER_LANDSCAPE
        frostDeposit=max(frostDeposit,1.0-smoothstep(groundSnowPad.z-2.5,groundSnowPad.z+3.0,distance(p,groundSnowPad.xy)+(edgeHi-.5)*4.0));
        // Broad windswept snowfields between the bare, resinous floors of the pines.
        if(frostFloor.z>.0)frostDeposit=max(frostDeposit,frostFloor.z*mix(.02,.46,smoothstep(.36,.60,tNoise(p*.052+vec2(7.0,29.0))*.72+stand*.28)));
        frostDeposit=smoothstep(.09,.38,frostDeposit+((stand-.5)*.55+(grain-.5)*.32+(gFine-.5)*.16)*(.30+2.4*frostDeposit*(1.0-frostDeposit)));
      #endif
      float frostPowderAmount=mix(`],
  // The woodland floor and the banks have their own photographs now.
  ['      if(canopy>0.003||bank>0.003||wear>0.004||thawLitter>0.003||frostFloor.z>0.003) earth=texture2D(terrainForest,earthUV).rgb;',
   `      #ifdef OUTER_LANDSCAPE
      if(canopy>0.003||bank>0.003||thawLitter>0.003) earth=texture2D(terrainForest,earthUV).rgb;
      #else
      if(thawLitter>0.003||frostFloor.z>0.003) earth=texture2D(terrainForest,earthUV).rgb;
      #endif`],
  [`          for(int y=0;y<=1;y++)for(int x=0;x<=1;x++){
            vec2 corner=vec2(float(x),float(y));
            float weight=`,`          #ifndef OUTER_LANDSCAPE
          vec2 snowA=normalize(gSeedA*2.0-1.0+.0001),snowB=normalize(gSeedB*2.0-1.0+.0001);
          vec2 snowUVA=mat2(snowA.x,-snowA.y,snowA.y,snowA.x)*snowUV+gSeedA*53.1,snowUVB=mat2(snowB.x,-snowB.y,snowB.y,snowB.x)*snowUV+gSeedB*53.1;
          if(gMix<.996)snowTex+=texture2D(terrainSnow,snowUVA).rgb*(1.0-gMix);
          if(gMix>.004)snowTex+=texture2D(terrainSnow,snowUVB).rgb*gMix;
          #else
          for(int y=0;y<=1;y++)for(int x=0;x<=1;x++){
            vec2 corner=vec2(float(x),float(y));
            float weight=`],
  [`              snowTex+=texture2D(terrainSnow,mat2(basis.x,-basis.y,basis.y,basis.x)*snowUV+seed*53.1).rgb*weight;
            #endif
          }
`,`              snowTex+=texture2D(terrainSnow,mat2(basis.x,-basis.y,basis.y,basis.x)*snowUV+seed*53.1).rgb*weight;
            #endif
          }
          #endif
`],
  ['      if(canopy>0.003) surface = mix(turf, earth*(0.78+0.26*stand), canopy*0.60);',
   `      #ifdef OUTER_LANDSCAPE
      if(canopy>0.003) surface = mix(turf, earth*(0.78+0.26*stand), canopy*0.60);
      #else
        if(canopy>.003){
          vec3 gFloor;vec2 gFloorSlope;float gFloorHigh;
          groundLayer(p,${f(GROUND_LAYERS.metres[3])},3.0,smoothstep(.32,.68,tNoise(p*.27+vec2(2.7,14.9))),upClose,gFloor,gFloorSlope,gFloorHigh);
          gLitter=smoothstep(.10,.72,canopy+(gFloorHigh-.5)*.5*canopy*(1.0-canopy)*4.0);
          surface=mix(turf,gFloor*(.80+.26*stand),gLitter*.92);
          gSlope=gFloorSlope;
        }
      #endif`],
  ['      soilWeight*=soilReady;',FINAL+'      soilWeight*=soilReady;'],
  ['        if(canopy>.1)groundARM=mix(groundARM,texture2D(litterARM,earthUV).rgb,canopy);','        if(canopy>.1)groundARM=mix(groundARM,vec3(.88,.93,0.0),canopy);'],
  ['        if(rocky>.1)groundARM=mix(groundARM,texture2D(stoneARM,rockUVy).rgb,rocky);','        if(rocky>.1)groundARM=mix(groundARM,vec3(.90,.84,0.0),rocky);'],
  ['vec3 groundARM=texture2D(meadowARM,uv).rgb;','vec3 groundARM=vec3(.93,.92,0.0);'],
  [`          for(int y=0;y<=1;y++)for(int x=0;x<=1;x++){
            vec2 corner=vec2(float(x),float(y));
            float w=(x==1?f.x:1.0-f.x)*(y==1?f.y:1.0-f.y);
            vec2 turfSeed=tHash2(cell+corner);
            float turfTurn=floor(turfSeed.x*4.0);
            vec3 sampledN=texture2D(meadowDetail,turfQuarterTurn(uv,turfTurn)+turfSeed*61.7).xyz*2.0-1.0;
            // On flat ground the retained frame is tangent=-X, bitangent=+Z.
            // Its sign matrix D=diag(-1,1) makes inverse UV rotation D*R^T*D=R.
            sampledN.xy=turfQuarterTurn(sampledN.xy,turfTurn);
            detailN+=sampledN*w;
          }
          if(canopy>.1)detailN=mix(detailN,texture2D(litterDetail,earthUV).xyz*2.0-1.0,canopy);
`,`          // On flat ground the retained frame is tangent=-X, bitangent=+Z.
          // Its sign matrix D=diag(-1,1) makes inverse UV rotation D*R^T*D=R.
          if(gMix<.996){vec3 n=texture2D(meadowDetail,turfA).xyz*2.0-1.0;detailN+=vec3(turfQuarterTurn(n.xy,turnA),n.z)*(1.0-gMix);}
          if(gMix>.004){vec3 n=texture2D(meadowDetail,turfB).xyz*2.0-1.0;detailN+=vec3(turfQuarterTurn(n.xy,turnB),n.z)*gMix;}
          // The photographed litter's slope is in world axes; this frame's tangent is -X.
          detailN=mix(detailN,vec3(-gSlope.x,gSlope.y,1.0),gLitter*(1.0-gBare));
`],
  [meso,meso+NORMAL],
  // Sunlit snow must stay below white or its grain and drifts burn away.
  ['vec3 earth=vec3(0.0), rock=vec3(0.0), sand=vec3(0.0), snowTex=vec3(0.0);','vec3 earth=vec3(0.0), rock=vec3(0.0), sand=vec3(0.0), snowTex=vec3(0.0);float gSnow=.70;'],
  ['snowTex=mix(vec3(.78),vec3(snowValue),.52);','snowTex=mix(vec3(.46),vec3(snowValue),.52);'],
  ['snowTex=mix(vec3(.78),vec3(snowValue),.68);','gSnow=snowValue;snowTex=vec3(clamp(.53+(snowValue-.70)*1.7,.05,.9));'],
  ['vec3 powderNormal=normalize(wn+vec3(-powderField.y,0.0,-powderField.z)*upClose);',`vec3 powderNormal=normalize(wn+vec3(-powderField.y,0.0,-powderField.z)*3.2*(.35+.65*upClose));
          if(upClose>.02){
            // The photographed crust as fine relief, from its own light and dark.
            vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),n0=normalize(mat3(viewMatrix)*wn),r1=cross(sy,n0),r2=cross(n0,sx);
            float det=dot(sx,r1);vec3 g=sign(det)*(dFdx(gSnow)*r1+dFdy(gSnow)*r2)*.034*upClose;
            powderNormal=normalize(powderNormal+(vec4(normalize(abs(det)*n0-g),0.0)*viewMatrix).xyz-wn);
          }`],
  ['        roughnessFactor=mix(roughnessFactor,.97,snow);\n','        roughnessFactor=mix(roughnessFactor,.97,snow);\n        roughnessFactor=mix(roughnessFactor,gRough,gBare*(1.0-rainWet*.6));\n        roughnessFactor=mix(roughnessFactor,.06,gPool);\n'],
 ];
 let fragment=shader.fragmentShader;const missing=[];
 for(const[anchor,replacement]of edits){if(fragment.split(anchor).length!==2){missing.push(anchor.trim().slice(0,70));continue;}fragment=fragment.replace(anchor,()=>replacement);}
 const lift='      terrainPosition = (modelMatrix * vec4(position,1.0)).xyz;';
 if(shader.vertexShader.split(lift).length!==2)missing.push('vertex position');
 if(missing.length){console.warn('Ground realism not installed; shader anchors moved: '+missing.join(' | '));return false;}
 // The widest field, 240 m across, is smooth enough to be worked out per corner.
 shader.vertexShader='varying float groundRegion;\n'+NOISE+shader.vertexShader.replace(lift,lift+'\n      groundRegion=wNoise(terrainPosition.xz*0.0041+31.0);');
 shader.fragmentShader=fragment;return true;
}

// The four slow fields of the shader, drawn once by the same noise code and kept
// as plain data, so a lost graphics context brings them back by itself.
export function bakeGroundWorld({THREE,renderer,size=1024}){
 const target=new THREE.WebGLRenderTarget(size,size,{depthBuffer:false,generateMipmaps:false}),before=renderer.getRenderTarget(),xr=renderer.xr.enabled,clear=renderer.autoClear;
 const material=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,vertexShader:'varying vec2 at;void main(){at=uv;gl_Position=vec4(position.xy,0.0,1.0);}',
  fragmentShader:'varying vec2 at;\n'+NOISE+`void main(){vec2 p=at*1000.0-500.0;gl_FragColor=vec4(
   wNoise(p*0.017)*0.62+wNoise(p*0.047+11.0)*0.38,
   wNoise(p*0.055+53.0)*0.62+wNoise(p*0.185+7.0)*0.38,
   wNoise(p*0.074+13.0),wNoise(p*0.0165+71.0));}`});
 const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),material),data=new Uint8Array(size*size*4);quad.frustumCulled=false;
 try{renderer.xr.enabled=false;renderer.autoClear=true;renderer.setRenderTarget(target);renderer.render(quad,new THREE.Camera());renderer.readRenderTargetPixels(target,0,0,size,size,data);}
 finally{renderer.setRenderTarget(before);renderer.xr.enabled=xr;renderer.autoClear=clear;target.dispose();material.dispose();quad.geometry.dispose();}
 const texture=new THREE.DataTexture(data,size,size,THREE.RGBAFormat,THREE.UnsignedByteType);
 texture.name='Ground slow fields';texture.colorSpace=THREE.NoColorSpace;texture.wrapS=texture.wrapT=THREE.ClampToEdgeWrapping;
 texture.minFilter=texture.magFilter=THREE.LinearFilter;texture.generateMipmaps=false;texture.needsUpdate=true;return texture;
}

async function pixels(url,width,height,toWidth=width,toHeight=height){
 const response=await fetch(url);if(!response.ok)throw Error(url+' '+response.status);
 const bitmap=await createImageBitmap(await response.blob(),{colorSpaceConversion:'none',premultiplyAlpha:'none'});
 if(bitmap.width!==width||bitmap.height!==height)throw Error('Unexpected ground layer size '+bitmap.width+'x'+bitmap.height);
 const read=(w,h)=>{const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  const context=canvas.getContext('2d',{willReadFrequently:true});context.drawImage(bitmap,0,0,w,h);return new Uint8Array(context.getImageData(0,0,w,h).data.buffer);};
 const out=[read(width,height)];if(toWidth!==width)out.push(read(toWidth,toHeight));bitmap.close();return out;
}

export function installGroundRealism({THREE,renderer,material,routes,courts=[],heights,segments,heightAt,waters,layer=1024}){
 // Texture ids come from Math.random; the seeded world must not notice them.
 const ambient=Math.random;let uuid=0;Math.random=()=>(uuid=(uuid+.6180339887)%1);
 try{
  const field=createGroundField({THREE,heights,segments,heightAt,waters});field.setRoutes([...routes,...courts]);
  // Until the photographs arrive, and if they never do, each layer is its own mean colour.
  const array=(size,srgb,means)=>{
   const t=new THREE.DataArrayTexture(new Uint8Array(means),1,1,4);t.format=THREE.RGBAFormat;t.type=THREE.UnsignedByteType;
   t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;
   t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());t.needsUpdate=true;t.userData.size=size;return t;
  };
  const layers=array(layer,true,[150,130,105,128,192,172,142,128,128,118,105,128,102,97,60,128]),relief=array(512,false,[128,128,128,255,128,128,128,255,128,128,128,255,128,128,128,255]),ready={value:0};
  const uniforms={groundField:{value:field.texture},groundWorld:{value:bakeGroundWorld({THREE,renderer})},groundLayers:{value:layers},groundRelief:{value:relief},groundReady:ready,groundSnowPad:{value:new THREE.Vector3(1e5,1e5,0)}};
  const state={profile:GROUND_REALISM,field,uniforms,installed:null,errors:[],ready:null,
   setSnowPad(x,z,r){uniforms.groundSnowPad.value.set(x,z,r);},
   // Where hooves and boots pass every day: round buildings, gates, troughs.
   treadAround(solids,busy=[]){field.setTread([...solids.filter(c=>c.r>1.6&&!c.landform&&!c.plant&&!c.decor).map(c=>({x:c.x,z:c.z,r:c.r+.2,spread:1.7,strength:.62})),...busy]);}};
  state.ready=Promise.all([pixels('./assets/textures/ground/ground_albedo.webp',1024,4096,layer,layer*4),pixels('./assets/textures/ground/ground_relief.webp',512,2048,1024,4096)]).then(([tones,[slope,full]])=>{
   const tone=tones.pop(),high=layer===512?slope:full;   // a phone with little memory takes the smaller layers
   // Each scan's height travels with its colour: one read tells both.
   for(let k=3;k<tone.length;k+=4)tone[k]=high[k-1];
   for(const [texture,data] of [[layers,tone],[relief,slope]]){const size=texture.userData.size;texture.dispose();texture.image={data,width:size,height:size,depth:4};texture.needsUpdate=true;}
   ready.value=1;
  }).catch(error=>{state.errors.push(String(error?.message||error));});
  // The separate bump sampler duplicated the scanned turf normal; its slot
  // now carries the distance field and the shader stays inside 16 samplers.
  material.bumpMap=null;
  const before=material.onBeforeCompile,key=material.customProgramCacheKey.bind(material);
  material.onBeforeCompile=function(shader,rendererNow){before.call(this,shader,rendererNow);state.installed=patchGroundRealism(shader);if(state.installed)Object.assign(shader.uniforms,uniforms);};
  material.customProgramCacheKey=()=>key()+'|'+GROUND_REALISM;
  const setPaths=material.userData.setPaths;
  Object.defineProperty(material.userData,'groundRealism',{value:state,enumerable:false,configurable:true});
  material.userData.setPaths=(lines,width=2.9,strength=1)=>{setPaths(lines,width,strength);field.setRoutes([...(lines||[]).map(l=>Array.isArray(l)?{pts:l,width}:{pts:l.pts,width:l.width??l.w??width}).filter(r=>r.pts?.length>1),...courts]);};
  material.needsUpdate=true;return state;
 }finally{Math.random=ambient;}
}

// Riding surface: dry sand over damp, prints and churn, a deeper track by the
// rail, and no brown wash. Same photographed layer the terrain already holds.
export function dressArenaFooting(material,uniforms){
 const before=material.onBeforeCompile,key=material.customProgramCacheKey.bind(material);
 material.onBeforeCompile=function(shader,renderer){
  before.call(this,shader,renderer);Object.assign(shader.uniforms,{groundLayers:uniforms.groundLayers,groundRelief:uniforms.groundRelief,groundReady:uniforms.groundReady});
  shader.fragmentShader='uniform highp sampler2DArray groundLayers;uniform highp sampler2DArray groundRelief;uniform float groundReady;\n'+LAYER_GLSL+shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
   vec2 footSlope=vec2(0.0);float footDamp=0.0;
   if(groundReady>.5){
    vec3 sandTone,looseTone;vec2 looseSlope;float sandHigh,looseHigh,footSight=1.0-smoothstep(18.0,75.0,length(vViewPosition));
    groundLayer(ap,${f(GROUND_LAYERS.metres[1])},1.0,smoothstep(.32,.68,arrivalNoise(ap*.31+vec2(4.0,17.0))),footSight,sandTone,footSlope,sandHigh);
    groundLayer(ap.yx*vec2(1.0,-1.0)+vec2(7.3,2.9),1.27,1.0,smoothstep(.32,.68,arrivalNoise(ap*.43+vec2(31.0,2.0))),footSight,looseTone,looseSlope,looseHigh);
    // Where horses work the footing is churned; elsewhere it lies raked.
    float rail=(ar-.875)/.055;rail=exp(-rail*rail);
    float worked=clamp(smoothstep(.40,.66,arrivalNoise(ap*.13+vec2(8.0,3.0)))*.75+rail,0.0,1.0);
    looseSlope=vec2(-looseSlope.y,looseSlope.x);
    sandTone=mix(sandTone,looseTone,worked*.55);footSlope+=looseSlope*worked*.75;
    float rakeNear=1.0-smoothstep(6.0,30.0,length(vViewPosition)),rakeLine=ap.x*.82+ap.y*.57+arrivalNoise(ap*.22)*1.6;
    float rakeKeep=(1.0-worked)*rakeNear;
    sandTone*=1.0+sin(rakeLine*52.0)*.030*rakeKeep;footSlope+=vec2(.82,.57)*cos(rakeLine*52.0)*.16*rakeKeep;
    footDamp=smoothstep(.50,.80,arrivalNoise(ap*.085+vec2(19.0,7.0))*.7+arrivalNoise(ap*.4)*.3)*.55+rail*.35;
    sandTone*=mix(vec3(1.0),vec3(.70,.67,.62),clamp(footDamp*(1.15-looseHigh*.5),0.0,1.0));
    sandTone*=vec3(.76,.725,.67)*(.93+.13*arrivalNoise(ap*.19+vec2(2.0,40.0)));
    diffuseColor.rgb=sandTone*mix(1.0,.90,smoothstep(.985,1.0,ar));
   }
   #include <roughnessmap_fragment>`);
  shader.fragmentShader=shader.fragmentShader.replace('#include <lights_physical_fragment>',`
   if(groundReady>.5){
    float footNear=1.0-smoothstep(18.0,75.0,length(vViewPosition));
    normal=normalize(mat3(viewMatrix)*normalize(vec3(footSlope.x*.85*footNear,1.0,footSlope.y*.85*footNear)));
    roughnessFactor=mix(.97,.80,footDamp);
   }
   #include <lights_physical_fragment>`);
 };
 material.customProgramCacheKey=()=>key()+'|'+GROUND_REALISM;material.needsUpdate=true;return material;
}
