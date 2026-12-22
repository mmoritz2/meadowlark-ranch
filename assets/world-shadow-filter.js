// Filter for the world's two-part sun shadow map. Every built-in material reads
// shadows through one shader chunk, so the change is made there once. Lights that
// do not carry the marker (studio, portrait and tack scenes) keep three's filter.
const MARK='WORLD_SUN_CASCADE',BASE=512,ROW=1024;
// The near map slides over the wide one in whole wide texels. Both steps travel to
// the shader in the light's bias, which is a constant here and so has room for them.
export const packShadowOffset=(x,y)=>(Math.round(x)+BASE)*ROW+Math.round(y)+BASE;
export const SHADOW_OFFSET_LIMIT=BASE-1;
export function installWorldShadowFilter(THREE,ratio){
  const chunks=THREE.ShaderChunk,source=chunks.shadowmap_pars_fragment,head='float getShadow( sampler2D shadowMap,';
  if(source.includes(MARK))return true;
  if(source.split(head).length!==2)throw Error('Shadow filter anchor changed');
  const end=source.lastIndexOf('#endif');
  chunks.shadowmap_pars_fragment=source.slice(0,end).replace(head,'float getShadowPlain( sampler2D shadowMap,')+`
	// ${MARK}
	// Left half: the wide map. Right half: the ground near the rider, ${ratio} times closer.
	// Four reads blended over one texel: all that anything far away can show.
	float worldSunEdge(sampler2D shadowMap,vec2 mapSize,vec2 uv,float depth){
		vec2 at=uv*mapSize-.5,f=fract(at),texel=1.0/mapSize;
		uv=(floor(at)+.5)*texel;
		return mix(mix(texture2DCompare(shadowMap,uv,depth),texture2DCompare(shadowMap,uv+vec2(texel.x,0.0),depth),f.x),
			mix(texture2DCompare(shadowMap,uv+vec2(0.0,texel.y),depth),texture2DCompare(shadowMap,uv+texel,depth),f.x),f.y);
	}
	float worldSunNear(sampler2D shadowMap,vec2 mapSize,float reach,vec2 near,float depth){
		vec2 uv=vec2(.5+near.x*.5,near.y);
		float metresAway=1.0/gl_FragCoord.w;
		if(metresAway>13.0)return worldSunEdge(shadowMap,mapSize,uv,depth);
		// Contact: three's 3x3 filter, about 4 cm wide here and free of grain.
		float contact=getShadowPlain(shadowMap,mapSize,0.0,1.0,vec4(uv,depth,1.0));
		if(mapSize.x<4000.0||metresAway>12.0)return contact;
		// High quality: the sun is a disc, so a shadow is crisp at a hoof and
		// soft under a canopy. Look for something standing well above this point.
		vec2 metre=vec2(.25,.5)/reach;   // metres to map units
		float gap=0.0,found=0.0;
		vec2 arm=vec2(.05,.02);
		const mat2 golden=mat2(-.7373688,.6754903,-.6754903,-.7373688);
		for(int i=0;i<6;i++){
			// Depth covers 379 m from front to back.
			float g=(depth-unpackRGBAToDepth(texture2D(shadowMap,uv+arm*metre)))*379.0;
			if(g>1.5){gap+=g;found+=1.0;}
			arm=golden*arm*1.33;
		}
		if(found<.5)return contact;
		float texel=reach*4.0/mapSize.x,width=min(gap/found*.014,.22);
		float share=smoothstep(1.5,3.0,width/texel)*(1.0-smoothstep(9.0,12.0,metresAway));
		if(share<=0.0)return contact;
		float angle=6.2831853*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),soft=0.0;
		vec2 turn=vec2(cos(angle),sin(angle));
		for(int i=0;i<12;i++){
			float r=width*sqrt((float(i)+.5)/12.0);
			// The wider the reach, the more a slope rises within it.
			soft+=texture2DCompare(shadowMap,uv+turn*r*metre,depth-r/379.0);
			turn=golden*turn;
		}
		return mix(contact,soft/12.0,share);
	}
	float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
		if(shadowRadius>=0.0)return getShadowPlain(shadowMap,shadowMapSize,shadowBias,shadowRadius,shadowCoord);
		vec3 p=shadowCoord.xyz/shadowCoord.w;
		vec2 fromCentre=p.xy-.5;
		float edge=length(fromCentre)*2.0;
		if(edge>=1.0||p.z>=1.0)return 1.0;
		float reach=-shadowRadius,column=floor(shadowBias/${ROW}.0);
		vec2 offset=vec2(column,shadowBias-column*${ROW}.0)-${BASE}.0;
		vec2 near=(fromCentre-offset/shadowMapSize.y)*${ratio.toFixed(1)};
		// The last tenth of the near map blends into the wide one.
		float wideShare=smoothstep(.43,.48,max(abs(near.x),abs(near.y)));
		float shade=0.0;
		if(wideShare<1.0)shade+=(1.0-wideShare)*worldSunNear(shadowMap,shadowMapSize,reach,near+.5,p.z-.000035);
		if(wideShare>0.0){
			// A wide texel is ${ratio} near ones, so it needs that much more clearance.
			float clearance=reach*4.0*${ratio.toFixed(1)}/shadowMapSize.x*2.2/379.0;
			shade+=wideShare*worldSunEdge(shadowMap,shadowMapSize,vec2(p.x*.5,p.y),p.z-clearance);
		}
		// Shadows thin out before the map ends instead of stopping at a line.
		return mix(shade,1.0,smoothstep(.84,1.0,edge));
	}
`+source.slice(end);
  return true;
}
