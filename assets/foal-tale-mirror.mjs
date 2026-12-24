/* Still water that shows who bends over it, and who stands behind. Only the rider and the little one are drawn a second
 * time, small, and only while somebody looks: the rest of the valley is not asked for twice. */
export function createTaleMirror(G,{x,z,y,wide=5.2,deep=4.2,heading=0,size=768,layer=6}={}){
 const T=G.THREE,R=G.renderer;if(!R?.setRenderTarget||!Number.isFinite(y))return null;
 const map=new T.WebGLRenderTarget(size,size,{type:T.HalfFloatType,samples:R.capabilities?.isWebGL2===false?0:4}),eye=new T.PerspectiveCamera(),matrix=new T.Matrix4(),seen=new Set(),lights=[];eye.layers.set(layer);
 const uniforms={map:{value:map.texture},matrix:{value:matrix},time:{value:0},stir:{value:0},show:{value:0},sky:{value:new T.Color('#c9d3dc')},deepCol:{value:new T.Color('#24404a')},mid:{value:new T.Vector2(x,z)},half:{value:new T.Vector2(wide/2,deep/2)},turn:{value:new T.Vector2(Math.sin(heading),Math.cos(heading))}};
 const mat=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,vertexShader:'uniform mat4 matrix;attribute float wet;varying float vWet;varying vec4 q;varying vec3 w;void main(){vWet=wet;w=(modelMatrix*vec4(position,1.)).xyz;q=matrix*vec4(w,1.);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
  fragmentShader:'varying float vWet;uniform sampler2D map;uniform float time,stir,show;uniform vec3 sky,deepCol;uniform vec2 mid,half_;varying vec4 q;varying vec3 w;uniform vec2 turn;vec4 see(vec2 p){return clamp(texture2D(map,p),0.,60.);}bool broken(vec4 c){return c.a>.4&&!(c.r+c.g+c.b>.004);}void main(){vec2 d=w.xz-mid;float l=length(d);vec2 u=q.xy/q.w;float ring=sin(l*13.-time*7.)*exp(-l*.55)*stir;vec2 soft=vec2(sin(w.x*3.1+time*.6),cos(w.z*2.7-time*.5))*.0016;u+=soft+(l>.001?d/l:vec2(0.))*ring*.045;vec4 c=see(u);/* a single dot without light: its neighbour knows better */if(broken(c))c=see(u+vec2(.0045,.0));if(broken(c))c=see(u-vec2(.0045,.0));if(broken(c))c=see(u+vec2(.0,.0045));if(broken(c))c=see(u-vec2(.0,.0045));vec3 v=normalize(cameraPosition-w);float f=.10+.90*pow(1.-clamp(v.y,0.,1.),2.2);vec2 e=vec2(d.x*turn.y-d.y*turn.x,d.x*turn.x+d.y*turn.y)/half_;float edge=(1.-smoothstep(.55,1.,abs(e.x)))*(1.-smoothstep(.55,1.,abs(e.y)));vec3 ground=mix(deepCol,sky,f*.8);vec3 col=mix(ground,c.rgb/max(c.a,.001),c.a*.86);gl_FragColor=vec4(col,edge*show*smoothstep(.0,.16,vWet)*mix(.55,.97,c.a));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'.replace(/half_/g,'halfSize')});
 uniforms.halfSize=uniforms.half;delete uniforms.half;
 const geo=new T.PlaneGeometry(wide,deep,26,22);geo.rotateX(-Math.PI/2);const o=new T.Mesh(geo,mat);o.name='still water';o.position.set(x,y+.012,z);o.rotation.y=heading;
 // towards the bank it grows thin, like water
 {const P=geo.attributes.position,s=Math.sin(heading),c=Math.cos(heading),wet=new Float32Array(P.count);for(let i=0;i<P.count;i++){const a=P.getX(i),b=P.getZ(i);wet[i]=y-(G.world?.groundH?.(x+c*a+s*b,z-s*a+c*b)??-9);}geo.setAttribute('wet',new T.BufferAttribute(wet,1));}
 o.renderOrder=6;o.frustumCulled=false;G.scene.add(o);
 const up=new T.Vector3(0,1,0),p=new T.Vector3(),q=new T.Vector3(),old=new T.Color();let show=0,want=1,stir=0,busy=false,again=0;const who=new Set();
 const mark=root=>{root?.traverse?.(c=>{if(!seen.has(c)){seen.add(c);c.layers.enable(layer);}});};
 return {mesh:o,/** Rings: 0 is as smooth as glass. */ stir(v){stir=Math.max(stir,v);},get stirred(){return stir;},show(v){want=v?1:0;},
  /** Who is seen in it. Called again when somebody new steps up. */
  of(...roots){for(const r of roots)if(r){who.add(r);mark(r);}if(!lights.length)G.scene.traverse(c=>{if(c.isLight&&!c.layers.isEnabled(layer)){c.layers.enable(layer);lights.push(c);}});},
  update(dt,t){show+=(want-show)*Math.min(1,dt*1.6);stir*=Math.exp(-dt*.75);uniforms.time.value=t;uniforms.stir.value=stir;uniforms.show.value=show;if(G.scene.fog?.color)uniforms.sky.value.copy(G.scene.fog.color);
   if(busy||show<.01)return;busy=true;
   // a helmet or a scarf that is put on later is seen as well
   if((again-=dt)<0){again=.6;for(const r of who)mark(r);}
   // the eye under the water, as far below as ours is above
   const C=G.camera;C.updateMatrixWorld();C.getWorldPosition(p);C.getWorldDirection(q);const to=q.add(p);eye.fov=C.fov;eye.aspect=C.aspect;eye.near=.05;eye.far=60;eye.position.set(p.x,2*y-p.y,p.z);up.set(0,-1,0).applyQuaternion(C.quaternion);up.set(0,1,0).applyQuaternion(C.quaternion);up.y*=-1;eye.up.set(-up.x,-up.y,-up.z);eye.lookAt(to.x,2*y-to.y,to.z);eye.updateProjectionMatrix();eye.updateMatrixWorld();
   matrix.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse);
   const was=R.getRenderTarget(),a=R.getClearAlpha(),bg=G.scene.background,sh=R.shadowMap.autoUpdate,tone=R.toneMapping,env=G.scene.fog;R.getClearColor(old);
   try{o.visible=false;G.scene.background=null;G.scene.fog=null;R.shadowMap.autoUpdate=false;R.toneMapping=T.NoToneMapping;R.setClearColor(0x000000,0);R.setRenderTarget(map);R.clear();R.render(G.scene,eye);}finally{R.setRenderTarget(was);R.setClearColor(old,a);G.scene.background=bg;G.scene.fog=env;R.shadowMap.autoUpdate=sh;R.toneMapping=tone;o.visible=true;busy=false;}},
  dispose(){for(const c of seen)c.layers.disable(layer);for(const l of lights)l.layers.disable(layer);seen.clear();lights.length=0;o.removeFromParent();geo.dispose();mat.dispose();map.dispose();}
 };
}
