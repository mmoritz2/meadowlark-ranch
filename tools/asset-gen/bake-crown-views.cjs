// bake-crown-views.cjs OUTDIR [key..] : eight views of a scanned tree for the far trees.
// Two pictures per tree: colour, and light = the way the open sky lies (rgb) with how much of the sky a spot sees (alpha).
// Leafy trees are put together exactly as in the game: summer pigment, crown shade, grown leaves, apples.
// Source scans CC0 (Poly Haven). Needs the game served at QA_PORT. bake-crown-views.py writes the finished pictures.
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process'),QA=require('../qa-platform.cjs');
const out=path.resolve(process.argv[2]),want=process.argv.slice(3);fs.mkdirSync(out,{recursive:true});
const JOBS={pine:{id:'pine_tree_01',variant:0,cell:[512,1024]},fir0:{id:'fir_sapling_medium',variant:0,cell:[384,640]},fir1:{id:'fir_sapling_medium',variant:1,cell:[384,640]},fir2:{id:'fir_sapling_medium',variant:2,cell:[384,512]},
 small:{id:'tree_small_02',variant:-1,cell:[768,576]},mature:{id:'tree_small_02_mature_leaves',variant:-1,cell:[768,576]},jacaranda:{id:'jacaranda_tree',variant:-1,cell:[768,576]},
 upright:{id:'upright_broadleaf_01',variant:-1,cell:[576,896]},island:{id:'island_tree_01',variant:-1,cell:[768,672]},apple:{id:'orchard_apple',variant:-1,cell:[768,672]}};
const page=`<!doctype html><script type="importmap">{"imports":{"three":"/assets/vendor/three/build/three.module.js","three/addons/":"/assets/vendor/three/examples/jsm/"}}</script><script type="module">
import * as T from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';import {applyPineSprayCutout} from '/assets/pine-spray-surfaces.mjs?v=pine-spray-surfaces-1';
import {createForageArt} from '/assets/forage-art.js?v=leafy-orchard-1';import {createOrchardFruit} from '/assets/orchard-art.js?v=leafy-orchard-1';import {prepareCanopyShade} from '/assets/canopy-shading.js?v=canopy-depth-1';
import {SUMMER_LEAF_GLSL,isSummerLeafMaterial} from '/assets/summer-leaf-pigment.mjs?v=summer-leaf-pigment-1';import {applyIslandLeafSurfaces} from '/assets/island-leaf-surfaces.mjs?v=island-leaf-surfaces-1';import {MATURE_LEAF_ALIAS,createMatureLeafGeometry} from '/assets/mature-leaf-patches.mjs?v=mature-leaf-patches-1';
const renderer=new T.WebGLRenderer({antialias:false,alpha:true});renderer.setClearColor(0,0);renderer.outputColorSpace=T.LinearSRGBColorSpace;renderer.autoClear=true;
const target=(w,h,o={})=>new T.WebGLRenderTarget(w,h,{type:T.FloatType,minFilter:T.NearestFilter,magFilter:T.NearestFilter,generateMipmaps:false,depthBuffer:true,...o});
const quad=new T.Mesh(new T.PlaneGeometry(2,2)),flat=new T.Scene();quad.frustumCulled=false;flat.add(quad);const eye=new T.OrthographicCamera(-1,1,1,-1,0,1);
const full='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const draw=(m,t)=>{quad.material=m;renderer.setRenderTarget(t);renderer.render(flat,eye);};
const read=(t,w,h)=>{const a=new Float32Array(w*h*4);renderer.readRenderTargetPixels(t,0,0,w,h,a);const b=new Uint8Array(a.buffer);let s='';for(let i=0;i<b.length;i+=32768)s+=String.fromCharCode.apply(null,b.subarray(i,i+32768));return btoa(s);};
const shrink=new T.ShaderMaterial({uniforms:{a:{value:null},n:{value:4},size:{value:new T.Vector2()}},vertexShader:full,depthTest:false,depthWrite:false,blending:T.NoBlending,
 fragmentShader:'uniform sampler2D a;uniform int n;varying vec2 vUv;void main(){ivec2 o=ivec2(gl_FragCoord.xy)*n;vec4 s=vec4(0.);for(int y=0;y<n;y++)for(int x=0;x<n;x++){vec4 t=texelFetch(a,o+ivec2(x,y),0);s+=vec4(t.rgb*t.a,t.a);}gl_FragColor=s/float(n*n);}'});
window.bake=async({id,variant,cell},frame,directions=220)=>{
 const source=id==='orchard_apple'?'island_tree_01':id===MATURE_LEAF_ALIAS?'tree_small_02':id;
 const asset=await new GLTFLoader().loadAsync('/assets/models/world/realism/'+source+'.glb');let root=asset.scene;if(variant>=0){root=asset.scene.children[variant];root.removeFromParent();root.position.set(0,0,0);}
 const scene=new T.Scene();scene.add(root);root.updateMatrixWorld(true);
 if(variant<0){root.traverse(o=>{if(!o.isMesh)return;if(id===MATURE_LEAF_ALIAS&&o.material.name==='tree_small_02_leaves')o.geometry=createMatureLeafGeometry(T,o.geometry);if(o.material.name==='island_tree_01_leaves')applyIslandLeafSurfaces(T,o.geometry);});
  prepareCanopyShade(T,root);
  if(id==='orchard_apple'){let branch;root.traverse(o=>{if(o.isMesh&&o.material.name.endsWith('_branches'))branch=o;});const g=branch.geometry.clone().applyMatrix4(branch.matrixWorld),tall=new T.Box3().setFromObject(root).getSize(new T.Vector3()).y;root.add(createOrchardFruit({THREE:T,branchGeometry:g,sourceHeight:tall,forageArt:createForageArt({THREE:T})}).root);}
  root.updateMatrixWorld(true);}const meshes=[];root.traverse(o=>{if(o.isMesh)meshes.push([o,o.material]);});
 const box=new T.Box3().setFromObject(root),middle=box.getCenter(new T.Vector3()),R=box.getSize(new T.Vector3()).length()/2*1.02;
 const make=(fragment,extra={})=>meshes.map(([o,m])=>{const twig=/twig/.test(m.name),tint=id==='pine_tree_01'&&twig?new T.Color().setRGB(1.7,2.1,1.5):m.color.clone();
  const s=new T.ShaderMaterial({side:T.DoubleSide,blending:T.NoBlending,vertexColors:!!m.vertexColors,defines:{...(o.geometry.attributes.canopyShade?{SHADED:1}:{}),...(isSummerLeafMaterial(m.name)?{SUMMER:1}:{})},uniforms:{albedo:{value:m.map},cutoff:{value:isSummerLeafMaterial(m.name)?.22:m.alphaTest||0},hasMap:{value:!!m.map},tint:{value:tint},...extra},
   vertexShader:'attribute float canopyShade;varying float vS;varying vec3 vC;varying vec2 vUv;varying vec3 vN,vP;void main(){vS=1.;vC=vec3(1.);\\n#ifdef SHADED\\nvS=canopyShade;\\n#endif\\n#if defined(USE_COLOR)||defined(USE_COLOR_ALPHA)\\nvC=color.rgb;\\n#endif\\nvUv=uv;vN=normalize(mat3(modelMatrix)*normal);vec4 p=modelMatrix*vec4(position,1.);vP=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
   fragmentShader:(isSummerLeafMaterial(m.name)?SUMMER_LEAF_GLSL:'')+'uniform sampler2D albedo;uniform float cutoff;uniform bool hasMap;uniform vec3 tint;varying float vS;varying vec3 vC;varying vec2 vUv;varying vec3 vN,vP;void main(){vec4 t=hasMap?texture2D(albedo,vUv):vec4(1.);if(t.a<cutoff)discard;'+fragment+'}'});
  if(m.name==='pine_tree_01_twig')applyPineSprayCutout(s);return [o,s];});
 const colour=make('vec3 c=t.rgb*tint;\\n#ifdef SUMMER\\nc=summerLeafPigment(c);\\n#endif\\ngl_FragColor=vec4(c*vC*vS,1.);'),place=make('gl_FragColor=vec4(vP,1.);'),lean=make('vec3 n=normalize(vN);if(n.y<0.)n=-n;gl_FragColor=vec4(n,1.);'),depth=make('gl_FragColor=vec4(gl_FragCoord.z,0.,0.,1.);');
 const put=list=>{for(const [o,m] of list)o.material=m;};
 const [w,h]=cell,lw=w/2,lh=h/2,n=4;const big=target(w*n,h*n),small=target(w,h,{depthBuffer:false}),P=target(lw*n,lh*n),N=target(lw*n,lh*n),light=[target(lw*n,lh*n,{depthBuffer:false}),target(lw*n,lh*n,{depthBuffer:false})],low=target(lw,lh,{depthBuffer:false});
 const D=2048,shadow=target(D,D);shadow.texture.format=T.RGBAFormat;
 const sum=new T.ShaderMaterial({uniforms:{p:{value:P.texture},s:{value:shadow.texture},m:{value:new T.Matrix4()},d:{value:new T.Vector4()}},vertexShader:full,depthTest:false,depthWrite:false,transparent:true,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendSrcAlpha:T.OneFactor,blendDstAlpha:T.OneFactor,
  fragmentShader:'uniform sampler2D p,s;uniform mat4 m;uniform vec4 d;void main(){vec4 q=texelFetch(p,ivec2(gl_FragCoord.xy),0);if(q.a<.5)discard;vec3 u=(m*vec4(q.xyz,1.)).xyz*.5+.5;float open=0.;for(int y=0;y<2;y++)for(int x=0;x<2;x++){float z=texture2D(s,u.xy+(vec2(x,y)-.5)/'+D+'.).r;open+=(z<=0.||u.z-.0022<=z)?.25:0.;}gl_FragColor=vec4(d.xyz*open,open)*d.w;}'});
 const join=new T.ShaderMaterial({uniforms:{l:{value:light[0].texture},n:{value:N.texture},total:{value:1}},vertexShader:full,depthTest:false,depthWrite:false,blending:T.NoBlending,
  fragmentShader:'uniform sampler2D l,n;uniform float total;uniform int part;void main(){ivec2 o=ivec2(gl_FragCoord.xy);vec4 a=texelFetch(l,o,0),b=texelFetch(n,o,0);if(b.a<.5){gl_FragColor=vec4(0.);return;}float open=a.a/total;vec3 way=length(a.xyz)>1e-4?normalize(a.xyz):vec3(0.,1.,0.);vec3 r=normalize(way*.58+b.xyz*.42);gl_FragColor=part==0?vec4(r,1.):vec4(open,0.,0.,1.);}'});
 join.uniforms.part={value:0};
 const ways=[];let total=0;for(let i=0;i<directions;i++){const y=1-(i+.5)/directions*1.06,a=i*2.399963229728653,r=Math.sqrt(Math.max(0,1-y*y)),k=1;ways.push([Math.cos(a)*r,y,Math.sin(a)*r,k]);total+=k;}
 const lamp=new T.OrthographicCamera(-R,R,R,-R,0,2*R),cam=new T.OrthographicCamera(-frame.width/2,frame.width/2,frame.bottom+frame.height,frame.bottom,.1,100),views=[];
 for(let v=0;v<8;v++){const a=v*Math.PI/4;cam.position.set(Math.sin(a)*30,0,Math.cos(a)*30);cam.lookAt(0,0,0);cam.updateMatrixWorld();
  const one=(list,t)=>{put(list);renderer.setRenderTarget(t);renderer.setClearColor(0,0);renderer.clear();renderer.render(scene,cam);};
  one(colour,big);shrink.uniforms.a.value=big.texture;shrink.uniforms.n.value=n;draw(shrink,small);const col=read(small,w,h);one(place,P);one(lean,N);
  renderer.setRenderTarget(light[0]);renderer.clear();
  for(const [x,y,z,k] of ways){lamp.position.copy(middle).add(new T.Vector3(x,y,z).multiplyScalar(R));lamp.up.set(Math.abs(y)>.9?1:0,Math.abs(y)>.9?0:1,0);lamp.lookAt(middle);lamp.updateMatrixWorld();put(depth);renderer.setRenderTarget(shadow);renderer.clear();renderer.render(scene,lamp);
   sum.uniforms.m.value.multiplyMatrices(lamp.projectionMatrix,lamp.matrixWorldInverse);sum.uniforms.d.value.set(x,y,z,k);renderer.autoClear=false;draw(sum,light[0]);renderer.autoClear=true;}
  join.uniforms.total.value=total;const parts=[];for(const part of [0,1]){join.uniforms.part.value=part;draw(join,light[1]);shrink.uniforms.a.value=light[1].texture;draw(shrink,low);parts.push(read(low,lw,lh));}
  views.push({col,way:parts[0],open:parts[1]});}
 const error=renderer.getContext().getError();if(error)throw Error('GL '+error);return views;
};window.ready=true;
</script>`;
(async()=>{const catalog=JSON.parse(fs.readFileSync(path.join(__dirname,'../../assets/models/world/realism/tree-impostors.json'),'utf8'));
 const b=await QA.chromium.launch({headless:true,args:QA.gpuArgs()});try{const p=await b.newPage(),errors=[];p.on('pageerror',e=>errors.push(String(e)));p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await p.route('**/__crown.html',r=>r.fulfill({contentType:'text/html',body:page}));await p.goto(QA.BASE+'/__crown.html');await p.waitForFunction(()=>window.ready,null,{timeout:30000});
  for(const key of want.length?want:Object.keys(JOBS)){const job=JOBS[key],frame=catalog.trees.find(t=>t.id===job.id&&t.variant===job.variant),t=Date.now();
   const views=await p.evaluate(([j,f])=>window.bake(j,f),[job,frame]).catch(e=>{throw Error(errors.slice(0,3).join("\n").slice(0,1500)+"\n"+e);});if(errors.length)throw Error(errors.join('\n'));
   views.forEach((v,i)=>{for(const k of ['col','way','open'])fs.writeFileSync(path.join(out,key+'-'+i+'-'+k+'.f32'),Buffer.from(v[k],'base64'));});
   execFileSync('python3',['-I',path.join(__dirname,'bake-crown-views.py'),out,key,job.id+(job.variant<0?'':'_'+job.variant),...job.cell.map(String)],{stdio:'inherit'});console.log(key,((Date.now()-t)/1000).toFixed(1)+' s');}
 }finally{await b.close();}})().catch(e=>{console.error(e);process.exit(1);});
