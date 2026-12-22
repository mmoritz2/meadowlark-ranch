// Filter for the world's two-part sun shadow map. Every built-in material reads
// shadows through one shader chunk, so the change is made there once.
//
// The map is a depth texture that the graphics chip compares and blends by itself:
// one read answers for four texels, so nine-texel edges take four reads where
// three.js takes sixteen, and the shader carries far less code. The speed matters
// more than it sounds, because every lit pixel on the screen runs this.
// Lights without the marker (a negative radius) get the same edge, plainly placed;
// renderers with another shadow type (the wardrobe's soft studio) are not touched.
const MARK='WORLD_SUN_PARTS',BASE=512,ROW=1024;
// The near map slides over the wide one in whole wide texels. Both steps travel to
// the shader in the light's bias, which is a constant here and so has room for them.
export const packShadowOffset=(x,y)=>(Math.round(x)+BASE)*ROW+Math.round(y)+BASE;
export const SHADOW_OFFSET_LIMIT=BASE-1;
export function installWorldShadowFilter(THREE,renderer,ratio){
  const chunks=THREE.ShaderChunk,source=chunks.shadowmap_pars_fragment;
  if(renderer.shadowMap)renderer.shadowMap.compare=true;
  if(source.includes(MARK))return true;
  const sampler='uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];';
  if(source.split(sampler).length!==2)throw Error('Shadow filter anchor changed');
  const end=source.lastIndexOf('#endif');
  chunks.shadowmap_pars_fragment=source.slice(0,end).replace(sampler,`#ifdef SHADOWMAP_TYPE_PCF_SOFT
			uniform highp sampler2DShadow directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#else
			${sampler}
		#endif`)+`
#if defined(SHADOWMAP_TYPE_PCF_SOFT) && NUM_DIR_LIGHT_SHADOWS > 0
	// ${MARK}
	#define sunTap(at) textureLod(shadowMap,at,0.0)
	// A smooth edge three texels wide.
	float sunEdge(highp sampler2DShadow shadowMap,vec2 mapSize,vec3 at){
		vec2 texel=1.0/mapSize,uv=at.xy*mapSize,base=floor(uv+.5),f=uv+.5-base;
		base=(base-.5)*texel;
		vec2 w0=3.0-2.0*f,w1=1.0+2.0*f,o0=((2.0-f)/w0-1.0)*texel,o1=(f/w1+1.0)*texel;
		return (w0.x*w0.y*sunTap(vec3(base+o0,at.z))+w1.x*w0.y*sunTap(vec3(base+vec2(o1.x,o0.y),at.z))
			+w0.x*w1.y*sunTap(vec3(base+vec2(o0.x,o1.y),at.z))+w1.x*w1.y*sunTap(vec3(base+o1,at.z)))*.0625;
	}
	float getShadow(highp sampler2DShadow shadowMap,vec2 mapSize,float shadowBias,float shadowRadius,vec4 shadowCoord){
		vec3 at=shadowCoord.xyz/shadowCoord.w;
		float fade=0.0,metresAway=99.0;
		if(shadowRadius>=0.0){
			at.z+=shadowBias;
			if(at.x<0.0||at.y<0.0||at.x>1.0||at.y>1.0||at.z>1.0)return 1.0;
		}else{
			vec2 fromCentre=at.xy-.5;
			float edge=dot(fromCentre,fromCentre)*4.0;
			if(edge>=1.0||at.z>=1.0)return 1.0;
			// Shadows thin out before the map ends instead of stopping at a line.
			fade=smoothstep(.70,1.0,edge);
			float column=floor(shadowBias/${ROW}.0);
			vec2 near=(fromCentre-(vec2(column,shadowBias-column*${ROW}.0)-${BASE}.0)/mapSize.y)*${ratio.toFixed(1)};
			// Left half: the wide map. Right half: the ground near the rider, ${ratio} times
			// closer. A fine dither carries one into the other, so only one is ever read.
			float grain=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
			if(max(abs(near.x),abs(near.y))<.43+.05*grain){
				at=vec3(.75+near.x*.5,near.y+.5,at.z-.000035);
				metresAway=1.0/gl_FragCoord.w;
			}else{
				// A wide texel is ${ratio} near ones, so it needs that much more clearance.
				at=vec3(at.x*.5,at.y,at.z+shadowRadius*${(4*ratio*2.2/379).toFixed(8)}/mapSize.x);
			}
		}
		float shade=sunEdge(shadowMap,mapSize,at);
		if(metresAway<12.0&&mapSize.x>4000.0){
			// High quality, close to the camera: the sun is a disc, so a shadow is crisp
			// at a hoof and soft under a canopy. Where something stands at least two
			// metres above this point, a ring of reads widens the edge from a finger to
			// a hand. The ring is fixed and each read blends its texels, so there is no
			// grain and nothing crawls. Written out without loops or inner tests: those
			// cost 1.6 ms of a frame more than the reads they saved.
			vec4 one=vec4(1.0,1.0,-1.0,-1.0)/mapSize.xyxy,far=one*3.0;
			float z=at.z-${(2/379).toFixed(8)},lift=at.z-${(.1/379).toFixed(8)}; // the wider the reach, the more a slope rises within it
			float high=.25*(sunTap(vec3(at.xy+far.xy,z))+sunTap(vec3(at.xy+far.zw,z))+sunTap(vec3(at.xy+far.xw,z))+sunTap(vec3(at.xy+far.zy,z)));
			float ring=sunTap(vec3(at.x+far.x,at.y+one.y,lift))+sunTap(vec3(at.x+far.x,at.y+one.w,lift))
				+sunTap(vec3(at.x+far.z,at.y+one.y,lift))+sunTap(vec3(at.x+far.z,at.y+one.w,lift))
				+sunTap(vec3(at.x+one.x,at.y+far.y,lift))+sunTap(vec3(at.x+one.x,at.y+far.w,lift))
				+sunTap(vec3(at.x+one.z,at.y+far.y,lift))+sunTap(vec3(at.x+one.z,at.y+far.w,lift));
			shade=mix(shade,.3*shade+.0875*ring,min(1.0,2.0-2.0*high)*(1.0-smoothstep(9.0,12.0,metresAway)));
		}
		return mix(shade,1.0,fade);
	}
#endif
`+source.slice(end);
  return true;
}
