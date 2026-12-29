/* The soft background of a photograph. What stands as far away as the subject stays sharp, everything behind it (and what
   is very close to the lens) melts into round spots of light, as in a big camera. Only used while a picture is taken:
   three draws at half size and one at full size. It sits between the glow and the colours, where light is still light. */
const VERT='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.0,1.0);}';
const FAR=`uniform sampler2D tDepth;uniform mat4 inverseProjection;uniform float focus,near,strength;
 float away(vec2 uv){float d=texture2D(tDepth,uv).x;vec4 p=inverseProjection*vec4(uv*2.0-1.0,d*2.0-1.0,1.0);return -p.z/p.w;}
 /* 0: sharp, 1: as soft as it gets. Behind the subject it grows with the distance, in front of it more quickly. */
 float soft(float z){float o=z>focus?max(0.0,z-focus-near)/(z+focus*.35):-max(0.0,focus-near-z)/max(z,.05)*.55;return clamp(o*1.55,-1.0,1.0)*strength;}`;
export function createSoftBackground(T,{taps=48}={}){
 const target=(type=T.HalfFloatType)=>{const t=new T.WebGLRenderTarget(1,1,{type,format:T.RGBAFormat,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false});t.texture.name='Photo soft background';t.texture.generateMipmaps=false;return t;},A=target(),B=target(),F=target();
 const shared={tDiffuse:{value:null},tDepth:{value:null},tSoft:{value:null},inverseProjection:{value:new T.Matrix4()},focus:{value:4},near:{value:.6},strength:{value:0},texel:{value:new T.Vector2()},radius:{value:1}};
 const make=(name,fragmentShader)=>new T.ShaderMaterial({name:'Photo '+name,uniforms:shared,vertexShader:VERT,fragmentShader:'precision highp float;varying vec2 vUv;uniform sampler2D tDiffuse,tSoft;uniform vec2 texel;uniform float radius;'+FAR+fragmentShader,depthTest:false,depthWrite:false,toneMapped:false});
 /* half size: the colour, and in the last channel how soft it is there */
 const half=make('half size',`void main(){vec3 c=texture2D(tDiffuse,vUv).rgb;float s=soft(away(vUv));gl_FragColor=vec4(min(c,vec3(24.0)),s*.5+.5);}`);
 /* a round spot for every point: the taps lie on a sunflower. A sharp thing never bleeds into what lies behind it */
 const spot=make('round spots',`void main(){vec4 m=texture2D(tDiffuse,vUv);float own=m.a*2.0-1.0;vec3 sum=m.rgb;float w=1.0,front=max(0.0,-own);
   for(int i=1;i<${taps};i++){float r=sqrt(float(i)/float(${taps})),a=float(i)*2.39996323;vec2 o=vec2(cos(a),sin(a))*r;vec4 s=texture2D(tDiffuse,vUv+o*texel*radius);float q=s.a*2.0-1.0,k;
    if(q<0.0){k=smoothstep(r-.12,r+.02,-q);front=max(front,k*-q);}else k=smoothstep(r-.12,r+.02,min(q,max(own,0.0)+.02));
    k*=1.0+1.4*smoothstep(1.0,5.0,dot(s.rgb,vec3(.3,.6,.1)));sum+=s.rgb*k;w+=k;}
   gl_FragColor=vec4(sum/w,front);}`);
 const join=make('together',`void main(){vec4 c=texture2D(tDiffuse,vUv),b=texture2D(tSoft,vUv);float s=soft(away(vUv)),k=max(smoothstep(.02,.16,s),smoothstep(.02,.2,b.a));gl_FragColor=vec4(mix(c.rgb,b.rgb,k),c.a);}`);
 const copy=new T.ShaderMaterial({name:'Photo copy',uniforms:{tDiffuse:{value:null}},vertexShader:VERT,fragmentShader:'varying vec2 vUv;uniform sampler2D tDiffuse;void main(){gl_FragColor=texture2D(tDiffuse,vUv);}',depthTest:false,depthWrite:false,toneMapped:false});
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,0,1),geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute([-1,3,0,-1,-1,0,3,-1,0],3));geo.setAttribute('uv',new T.Float32BufferAttribute([0,2,0,0,2,0],2));const quad=new T.Mesh(geo,copy);quad.frustumCulled=false;scene.add(quad);
 let W=0,H=0;const draw=(r,m,to)=>{quad.material=m;r.setRenderTarget(to);r.render(scene,cam);};
 return {isPass:true,enabled:false,needsSwap:true,clear:false,renderToScreen:false,shared,
  /** amount 0 to 1; focus: metres to the subject; deep: how much round it stays sharp */
  set({amount=0,focus=4,deep=.8}={}){shared.strength.value=Math.max(0,Math.min(1,amount));shared.focus.value=Math.max(.2,focus);shared.near.value=deep;this.enabled=amount>.01;},
  camera:null,setSize(){},dispose(){for(const o of [A,B,F,half,spot,join,copy,geo])o.dispose();},
  render(renderer,write,read){
   const w=read.width,h=read.height;if(w!==W||h!==H){W=w;H=h;A.setSize(Math.max(1,w>>1),Math.max(1,h>>1));B.setSize(Math.max(1,w>>1),Math.max(1,h>>1));F.setSize(w,h);}
   const depth=this.depthOf?.()||read.depthTexture;shared.tDepth.value=depth;shared.inverseProjection.value.copy(this.camera.projectionMatrixInverse);shared.radius.value=1;const r=h*.030;shared.texel.value.set(r/w,r/h);
   const auto=renderer.autoClear;renderer.autoClear=false;
   shared.tDiffuse.value=read.texture;draw(renderer,half,A);shared.tDiffuse.value=A.texture;draw(renderer,spot,B);shared.tDiffuse.value=read.texture;shared.tSoft.value=B.texture;draw(renderer,join,F);
   copy.uniforms.tDiffuse.value=F.texture;draw(renderer,copy,this.renderToScreen?null:write);renderer.autoClear=auto;shared.tDepth.value=null;
  }};
}
