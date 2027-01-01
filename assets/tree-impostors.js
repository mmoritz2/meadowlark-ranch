import {LAND,LEAF_VERTEX,LEAF_FRAGMENT} from './land-year.mjs?v=1';
import {LEAF_THROUGH_GLSL} from './leaf-through.mjs?v=leaf-through-1';
import {patchSeeThrough} from './see-through.mjs?v=see-through-2';
// Alpha-to-coverage consumes fragment alpha to select MSAA samples. It must
// not also lower the resolved opacity of this opaque world: the browser treats
// the final canvas as premultiplied, making unpremultiplied leaf edges glow white.
// Replace covered samples' RGB normally while preserving the background alpha.
// Use with opaque cutout foliage over the world/sky, including reflection targets.
export function enableOpaqueFoliageCoverage(THREE,material) {
  material.alphaToCoverage=true;
  material.blending=THREE.CustomBlending;
  material.blendEquation=THREE.AddEquation;
  material.blendSrc=THREE.OneFactor;
  material.blendDst=THREE.ZeroFactor;
  material.blendEquationAlpha=THREE.AddEquation;
  material.blendSrcAlpha=THREE.ZeroFactor;
  material.blendDstAlpha=THREE.OneFactor;
}

// Three r164's opaque fragment resets alpha to one, even when the material
// enables alpha-to-coverage. Preserve coverage only on a multisampled target;
// single-sample targets keep the original hard cutout and opaque alpha.
export function patchFoliageCoverage(shader,renderer) {
  const canvasSamples=!!renderer.getContext().getContextAttributes()?.antialias;
  shader.uniforms.foliageMultisample={get value(){
    const target=renderer.getRenderTarget();
    return target?target.samples>0&&renderer.capabilities.maxSamples>0:canvasSamples;
  }};
  shader.fragmentShader='uniform bool foliageMultisample;\n'+shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace('#include <alphatest_fragment>',`
    #ifdef USE_ALPHATEST
      if(foliageMultisample){
        float edgeWidth=max(fwidth(diffuseColor.a),.0001);
        diffuseColor.a=smoothstep(alphaTest-edgeWidth*.5,alphaTest+edgeWidth*.5,diffuseColor.a);
        if(diffuseColor.a<=0.0)discard;
      }else if(diffuseColor.a<alphaTest)discard;
    #endif`);
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    float foliageCoverageAlpha=diffuseColor.a;
    #include <opaque_fragment>
    gl_FragColor.a=foliageMultisample?foliageCoverageAlpha:1.0;`);
}

// Tint the leaf pigment rather than multiplying orange into green albedo.
// The atlas includes bark, so its green-leaf mask leaves woody pixels untouched.
// The same palette is used on full geometry and distant views to avoid LOD colour pops.
export function patchSeasonalFoliage(shader,atlas=false,daylight=null) {
  const turns=!!daylight;if(turns)shader.uniforms.landYear=LAND;   // summer leaves go with the year, needles do not
  shader.vertexShader=(turns?'uniform vec2 landYear;varying float landBloom;\n':'')+'varying vec3 seasonalTint;\n'+shader.vertexShader;
  shader.vertexShader=shader.vertexShader.replace('#include <color_vertex>',`#include <color_vertex>
    seasonalTint=vec3(1.0);
    #ifdef USE_INSTANCING_COLOR
      seasonalTint=instanceColor;
    #endif${turns?LEAF_VERTEX:''}`);
  shader.fragmentShader=(turns?'varying float landBloom;\n':'')+'varying vec3 seasonalTint;\n'+shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
    vec3 originalLeaf=diffuseColor.rgb;
    #include <color_fragment>
    float season=clamp(1.0-min(seasonalTint.r,min(seasonalTint.g,seasonalTint.b)),0.0,1.0);
    float pigmentLuma=max(dot(seasonalTint,vec3(.2126,.7152,.0722)),.08);
    vec3 pigment=clamp(seasonalTint/pigmentLuma,vec3(0.0),vec3(3.2));
    float leafLuma=dot(originalLeaf,vec3(.2126,.7152,.0722));
    float leafMask=${atlas ? `smoothstep(.88,1.12,originalLeaf.g/max(originalLeaf.r,.0001))*
      smoothstep(1.05,1.32,originalLeaf.g/max(originalLeaf.b,.0001))` : '1.0'};
    vec3 baseLeaf=mix(diffuseColor.rgb,originalLeaf,season);
    diffuseColor.rgb=mix(baseLeaf,leafLuma*pigment*1.25,season*leafMask);${turns?LEAF_FRAGMENT:''}`);
  if(daylight){
    // One existing daylight uniform, shared with the turf. The compact home
    // support ends before the northern cold floor; dry foothills stay exact.
    shader.uniforms.pastureLeafDay=daylight;
    shader.vertexShader='varying float pastureLeafRegion;\n'+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <color_vertex>',`#include <color_vertex>
      vec4 pastureLeafSite=modelMatrix[3];
      #ifdef USE_INSTANCING
        pastureLeafSite=modelMatrix*instanceMatrix[3];
      #endif
      vec2 pastureLeafXZ=pastureLeafSite.xz;
      vec2 pastureLeafDry=pastureLeafXZ-vec2(-220.0,130.0);
      pastureLeafRegion=(1.0-smoothstep(4900.0,11025.0,dot(pastureLeafXZ,pastureLeafXZ)))
        *smoothstep(36100.0,44100.0,dot(pastureLeafDry,pastureLeafDry));`);
    shader.fragmentShader='uniform float pastureLeafDay;varying float pastureLeafRegion;\n'+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('diffuseColor.rgb=mix(baseLeaf,leafLuma*pigment*1.25,season*leafMask);',`diffuseColor.rgb=mix(baseLeaf,leafLuma*pigment*1.25,season*leafMask);
      // Keep bark atlas texels and seasonal pigment; change summer albedo only.
      float pastureLeafColour=clamp(pastureLeafDay,0.0,1.0)*pastureLeafRegion*leafMask
        *(1.0-smoothstep(0.0,.03,season));
      if(pastureLeafColour>0.0)diffuseColor.rgb*=mix(vec3(1.0),vec3(1.04,1.42,1.12),pastureLeafColour);`);
  }
}

// Matching albedo/normal views of each source scan. The normal is rotated with
// the tree, so a distant crown keeps its volume as the sun and camera move.
export function treeImpostor({THREE,albedo,normals,width,height,bottom,normalProfile,pasturePaletteDay=null,daylightLeaf=false}) {
  const matchedNormals=normalProfile==='view-facing-material-v1',crownLeaf=normalProfile==='crown-leaf-v1',crownLight=crownLeaf||normalProfile==='crown-light-v1';
  const geo=new THREE.PlaneGeometry(width,height);geo.translate(0,bottom+height*.5,0);
  const mat=new THREE.MeshStandardMaterial({map:albedo,alphaTest:.22,side:THREE.DoubleSide,roughness:1,envMapIntensity:.48});
  enableOpaqueFoliageCoverage(THREE,mat);
  const vertex=sh=>{
    sh.vertexShader='varying vec2 treeHeading;\n'+sh.vertexShader;
    sh.vertexShader=sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 toEye=cameraPosition-instanceMatrix[3].xyz;
        float eyeAngle=atan(toEye.x,toEye.z);
        float treeAngle=atan(instanceMatrix[2].x,instanceMatrix[2].z);
        float localAngle=eyeAngle-treeAngle;
        float frame=mod(floor((localAngle+6.2831853+.3926991)/.7853982),8.0);
        transformed.x=position.x*cos(localAngle);
        transformed.z=-position.x*sin(localAngle);
        vMapUv=(uv+vec2(mod(frame,4.0),1.0-floor(frame/4.0)))/vec2(4.0,2.0);
        treeHeading=vec2(sin(treeAngle),cos(treeAngle));
      #endif`);
  };
  mat.onBeforeCompile=(sh,renderer)=>{
    vertex(sh);patchSeasonalFoliage(sh,true,daylightLeaf?pasturePaletteDay:null);sh.uniforms.treeNormals={value:normals};
    sh.fragmentShader=(crownLeaf?LEAF_THROUGH_GLSL:'')+'uniform sampler2D treeNormals;varying vec2 treeHeading;\n'+sh.fragmentShader;
    sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      vec4 treeNormalSample=texture2D(treeNormals,vMapUv);
      vec3 treeN=treeNormalSample.xyz*2.0-1.0;
      // Filtered atlas normals can cancel to zero at leaf edges. Normalizing
      // that vector produced NaNs which bloom spread into large black tiles.
      float treeLength2=dot(treeN,treeN);
      treeN=treeLength2>1e-6?treeN*inversesqrt(treeLength2):vec3(0.0,1.0,0.0);
      // Partly covered atlas texels include unreliable edge normals. Reduce
      // their lighting contrast without filtering the crown's colour or shape.
      ${crownLight?'':'treeN=mix(vec3(0.0,1.0,0.0),treeN,smoothstep(.2,.85,treeNormalSample.a));'}
      // A little canopy averaging softens the lighting of individual leaf cards.
      ${crownLight?'// The direction of the open sky already averages the needles.':matchedNormals?'// Matched material normal already includes the near-leaf canopy blend.':'treeN=mix(treeN,vec3(treeN.x,.8,treeN.z),.30);'}
      float canopyLength2=dot(treeN,treeN);
      treeN=canopyLength2>1e-6?treeN*inversesqrt(canopyLength2):vec3(0.0,1.0,0.0);
      treeN=vec3(treeN.x*treeHeading.y+treeN.z*treeHeading.x,treeN.y,-treeN.x*treeHeading.x+treeN.z*treeHeading.y);
      normal=normalize(mat3(viewMatrix)*treeN);
      ${crownLight?'vec3 crownWay=normal;float crownOpen=treeNormalSample.a;':''}${crownLeaf?'float crownLeafy=leafMask;':''}
      // Baked upward leaf directions can face behind the eye. Bring their view
      // component into the visible hemisphere continuously; flipping the entire
      // normal would abruptly swap sky/ground lighting as the camera passed it.
      vec3 treeViewDir=normalize(vViewPosition);
      normal=normalize(normal+treeViewDir*max(.08-dot(normal,treeViewDir),0.0));`);
    sh.fragmentShader=sh.fragmentShader.replace('#include <lights_physical_fragment>',`#include <lights_physical_fragment>
      // A whole distant crown averages small waxy leaf glints. A solid surface's
      // full grazing reflection washed out every shaded leaf in the atlas.
      material.specularColor=vec3(.012);
      material.specularF90=.12;`);
    // Each spot of the picture knows how much of the sky it sees, and where: deep inside the crown neither sun nor sky arrive.
    if(crownLight)sh.fragmentShader=sh.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
      #if NUM_DIR_LIGHTS > 0
        // Needles stand every way, so the crown takes the sun from any side, and a little always shines through.
        // The numbers are measured against the full tree standing on the same spot, at noon and in the evening.
        vec3 crownBeam=directionalLights[0].color*BRDF_Lambert(material.diffuseColor);
        float crownFacing=max(dot(crownWay,directionalLights[0].direction),0.0);
        float crownSun=smoothstep(-.12,.72,dot(crownWay,directionalLights[0].direction)-(1.0-crownOpen));
        vec3 crownLamps=max(reflectedLight.directDiffuse-crownBeam*max(dot(normal,directionalLights[0].direction),0.0),vec3(0.0));
        ${crownLeaf?`// Seen against the sun a leaf shows the light that comes through it (leaf-through.mjs), seen with the sun the light it throws back.
        float crownAgainst=.5-.5*dot(normalize(vViewPosition),directionalLights[0].direction);
        crownSun=smoothstep(-.02,.82,dot(crownWay,directionalLights[0].direction)-(1.0-crownOpen));
        // Measured again beside the full trees behind the ranch, at four times of the day: half the glow and less of its yellow.
        vec3 crownGlow=leafThrough(material.diffuseColor);crownGlow=mix(vec3(dot(crownGlow,vec3(.3333))),crownGlow,.5);
        vec3 crownThrough=.45*mix(vec3(.35),crownGlow,crownLeafy);
        reflectedLight.directDiffuse=crownLamps*crownOpen+crownBeam*(crownSun+.40*crownOpen)*mix(vec3(mix(crownFacing,.5,.6)*.66),crownThrough,crownAgainst);`
        :'reflectedLight.directDiffuse=crownLamps*crownOpen+crownBeam*(mix(crownFacing,.5,.6)*crownSun*.8+.2*crownOpen);'}
        reflectedLight.directSpecular*=crownSun;
      #endif
      reflectedLight.indirectDiffuse*=${crownLeaf?`(.25+.75*crownOpen)*1.32*mix(vec3(1.5),leafSky(material.diffuseColor),crownLeafy)`:"(.10+.90*crownOpen)*1.1"};reflectedLight.indirectSpecular*=crownOpen;${crownLeaf?`
      // Thousands of small glints lie over a whole crown and take some of its colour away.
      const vec3 crownGrey=vec3(.2126,.7152,.0722);
      reflectedLight.directDiffuse=mix(vec3(dot(reflectedLight.directDiffuse,crownGrey)),reflectedLight.directDiffuse,.77);
      reflectedLight.indirectDiffuse=mix(vec3(dot(reflectedLight.indirectDiffuse,crownGrey)),reflectedLight.indirectDiffuse,.77);`:''}`);
    sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>',`
      #if NUM_DIR_LIGHTS > 0
        float backlit=pow(max(dot(normalize(vViewPosition),-directionalLights[0].direction),0.0),4.0);
        outgoingLight+=diffuseColor.rgb*directionalLights[0].color*backlit*.04;
      #endif
      #include <opaque_fragment>`);
    patchSeeThrough(sh,{corners:0,grain:[108,60]});
    patchFoliageCoverage(sh,renderer);
  };
  mat.customProgramCacheKey=()=> 'scan-tree-canopy-lighting-v7-see-through-1-'+(crownLeaf?'crown-leaf-2':crownLight?'crown-1':matchedNormals)+'-living-day-leaf-2-'+!!(daylightLeaf&&pasturePaletteDay);
  const depth=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:albedo,alphaTest:.22,side:THREE.DoubleSide});
  depth.onBeforeCompile=vertex;depth.customProgramCacheKey=()=> 'scan-tree-normal-depth-v2';mat.userData.scanDepth=depth;
  return {geo,mat};
}
