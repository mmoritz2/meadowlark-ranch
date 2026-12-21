// River boulders share the valley's scanned rock, but water strips the ochre
// stain: the same photograph, washed to grey, with a darker damp foot.
export function riverStone(T,source){
 const ambient=Math.random;let id=.593;Math.random=()=>(id=(id+.6180339887)%1);
 try{
  const material=source.clone(),before=source.onBeforeCompile,key=source.customProgramCacheKey.bind(source);
  material.name='River washed limestone';
  material.onBeforeCompile=function(shader,renderer){
   before?.call(this,shader,renderer);
   shader.vertexShader='varying float riverStoneHeight;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n riverStoneHeight=position.y;');
   shader.fragmentShader='varying float riverStoneHeight;\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    {float grey=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722)),damp=1.0-smoothstep(-.10,.34,riverStoneHeight);
     diffuseColor.rgb=mix(vec3(grey)*vec3(1.02,1.0,.95),diffuseColor.rgb,.24)*mix(.95,.56,damp);
     roughnessFactor=mix(roughnessFactor,.38,damp*.8);}`);
  };
  material.customProgramCacheKey=()=>key()+'|river-stone-1';material.needsUpdate=true;return material;
 }finally{Math.random=ambient;}
}
