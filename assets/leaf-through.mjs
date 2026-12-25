// A leaf is thin: sunlight that falls on its far side comes through, warmer and greener than what it throws back.
// The shadow of the crown counts for that light too, so only leaves that the sun really reaches begin to glow.
// The colour of the spot decides: living green warms the light, autumn leaves and blossom keep their own colour,
// and white snow on a leaf lets next to nothing through. The far pictures use the same words (tree-impostors.js).
export const LEAF_THROUGH=Object.freeze({share:1.8,tint:Object.freeze([1.35,1.4,.5]),sky:Object.freeze([1.95,2.05,1.05]),shine:.4});
const glsl=n=>Number.isInteger(n)?n+'.0':String(n),vec=a=>'vec3('+a.map(glsl).join(',')+')';
export const LEAF_THROUGH_GLSL=`
vec2 leafKind(vec3 c){ // x: how colourful (snow 0), y: how green
  float hi=max(max(c.r,c.g),max(c.b,1e-4));
  return vec2(smoothstep(.12,.40,1.0-min(min(c.r,c.g),c.b)/hi),smoothstep(.06,.30,1.0-max(c.r,c.b)/hi));
}
vec3 leafThrough(vec3 c){vec2 k=leafKind(c);return mix(vec3(.15),mix(vec3(1.0),${vec(LEAF_THROUGH.tint)},k.y),k.x);}
vec3 leafSky(vec3 c){vec2 k=leafKind(c);return mix(vec3(1.0),mix(vec3(1.7),${vec(LEAF_THROUGH.sky)},k.y),k.x);}
`;
export function patchLeafThrough(THREE,shader){
  const bounce='reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );',chunk=THREE.ShaderChunk.lights_physical_pars_fragment,source=shader?.fragmentShader;
  if(typeof source!=='string'||chunk.split(bounce).length!==2||!source.includes('#include <lights_physical_pars_fragment>')||!source.includes('#include <lights_fragment_end>'))return false;
  shader.fragmentShader=source.replace('#include <lights_physical_pars_fragment>',()=>LEAF_THROUGH_GLSL+chunk.replace(bounce,()=>bounce+`
        reflectedLight.directDiffuse += saturate(.12-dot(geometryNormal,directLight.direction))*directLight.color*${glsl(LEAF_THROUGH.share)}*BRDF_Lambert(material.diffuseColor*leafThrough(material.diffuseColor));`))
    .replace('#include <lights_fragment_end>',()=>`#include <lights_fragment_end>
        // Inside a crown the sky arrives by way of other leaves and takes their colour along.
        reflectedLight.indirectDiffuse*=leafSky(material.diffuseColor);
        // Its many small leaves mirror each other more than the open blue.
        reflectedLight.indirectSpecular*=${glsl(LEAF_THROUGH.shine)};`);
  return true;
}
