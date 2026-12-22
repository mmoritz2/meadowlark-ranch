// Pond ice drawn from world position: dark clear panes, white healed cracks at
// two scales, trapped bubbles and wind-blown snow that thickens to the rim.
export function dressPondIce(material,{x,z,radius=10}){
 const before=material.onBeforeCompile,key=material.customProgramCacheKey.bind(material);
 material.onBeforeCompile=function(shader,renderer){
  before.call(this,shader,renderer);
  shader.vertexShader='varying vec3 iceWorld;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n iceWorld=(modelMatrix*vec4(transformed,1.0)).xyz;');
  shader.fragmentShader=`varying vec3 iceWorld;float iceSnow=0.0,iceCrack=0.0;
   vec2 iceHash(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
   float iceNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(iceHash(i).x,iceHash(i+vec2(1,0)).x,f.x),mix(iceHash(i+vec2(0,1)).x,iceHash(i+vec2(1,1)).x,f.x),f.y);}
   float iceEdge(vec2 p){vec2 i=floor(p),f=fract(p),best=vec2(0);float near=8.0,edge=8.0;
    for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++){vec2 g=vec2(float(a),float(b)),r=g+iceHash(i+g)-f;float d=dot(r,r);if(d<near){near=d;best=r;}}
    for(int a=-2;a<=2;a++)for(int b=-2;b<=2;b++){vec2 g=vec2(float(a),float(b)),r=g+iceHash(i+g)-f,v=r-best;if(dot(v,v)>.0001)edge=min(edge,dot(.5*(best+r),normalize(v)));}return edge;}
  `+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   {vec2 q=iceWorld.xz,warp=vec2(iceNoise(q*.7),iceNoise(q*.7+31.0))*.9;
    float cloud=iceNoise(q*.33+5.0)*.65+iceNoise(q*1.7)*.35,fine=iceNoise(q*9.0);
    float big=iceEdge((q+warp)*.23),small=iceEdge((q+warp*.6)*.71+17.0);
    iceCrack=max((1.0-smoothstep(.002,.014+.012*fine,big)),(1.0-smoothstep(.0,.018,small))*.55*smoothstep(.40,.62,cloud));
    float halo=(1.0-smoothstep(.0,.075,big))*.30,bubbles=smoothstep(.80,.92,iceNoise(q*14.0))*smoothstep(.52,.70,iceNoise(q*1.1+9.0))*.35;
    vec3 pane=mix(vec3(.040,.092,.108),vec3(.165,.268,.300),cloud);
    pane=mix(pane,vec3(.62,.73,.77),clamp(iceCrack*.75+halo+bubbles,0.0,.85));
    float rim=length(q-vec2(${x.toFixed(4)},${z.toFixed(4)}))/${radius.toFixed(3)};
    iceSnow=smoothstep(.50,.66,iceNoise(vec2(q.x*.34+q.y*.10,q.y*.16-q.x*.05)+3.0)*.72+fine*.10+smoothstep(.52,1.0,rim)*.62);
    diffuseColor.rgb=mix(pane,vec3(.735,.780,.840)*(.94+.08*fine),iceSnow*.94);}`)
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=mix(mix(.10,.55,iceCrack),.96,iceSnow);')
   .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\n metalnessFactor=0.0;');
 };
 material.customProgramCacheKey=()=>key()+'|pond-ice-1';material.color.set(0xffffff);material.transparent=false;material.opacity=1;material.envMapIntensity=1;material.needsUpdate=true;return material;
}
