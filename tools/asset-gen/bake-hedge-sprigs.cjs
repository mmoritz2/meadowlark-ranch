// bake-hedge-sprigs.cjs OUTDIR [try | pick..] : leafy hedge shoots, taken from the branch tips of a scanned tree (Poly Haven tree_small_02, CC0).
// "try" photographs every candidate; otherwise four picks (way:turn) go into one 2 x 2 sheet: colour with cover, and the lie of the leaves with the sky they see.
// Whole leaves only: a leaf belongs to the shoot or it does not, so no shoot ends in a cut edge. Needs the game served at QA_PORT.
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process'),QA=require('../qa-platform.cjs');
const out=path.resolve(process.argv[2]),want=process.argv.slice(3);fs.mkdirSync(out,{recursive:true});
const page=`<!doctype html><script type="importmap">{"imports":{"three":"/assets/vendor/three/build/three.module.js","three/addons/":"/assets/vendor/three/examples/jsm/"}}</script><script type="module">
import * as T from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';import {SUMMER_LEAF_GLSL,isSummerLeafMaterial} from '/assets/summer-leaf-pigment.mjs?v=summer-leaf-pigment-1';import {createMatureLeafGeometry} from '/assets/mature-leaf-patches.mjs?v=mature-leaf-patches-1';
const renderer=new T.WebGLRenderer({antialias:false,alpha:true});renderer.setClearColor(0,0);renderer.outputColorSpace=T.LinearSRGBColorSpace;
const target=(w,h)=>new T.WebGLRenderTarget(w,h,{type:T.FloatType,minFilter:T.NearestFilter,magFilter:T.NearestFilter,generateMipmaps:false,depthBuffer:true});
const read=(t,w,h)=>{const a=new Float32Array(w*h*4);renderer.readRenderTargetPixels(t,0,0,w,h,a);const b=new Uint8Array(a.buffer);let s='';for(let i=0;i<b.length;i+=32768)s+=String.fromCharCode.apply(null,b.subarray(i,i+32768));return btoa(s);};
const asset=await new GLTFLoader().loadAsync('/assets/models/world/realism/tree_small_02.glb'),root=asset.scene;root.updateMatrixWorld(true);
// Every leaf and twig as a piece of its own.
const pieces=[];root.traverse(o=>{if(!o.isMesh||/trunk/.test(o.material.name))return;const g=(o.material.name==='tree_small_02_leaves'?createMatureLeafGeometry(T,o.geometry):o.geometry).clone().applyMatrix4(o.matrixWorld),p=g.attributes.position,ix=g.index?Array.from(g.index.array):[...Array(p.count).keys()];
 const at=new Map(),same=new Int32Array(p.count);for(let i=0;i<p.count;i++){const k=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*2e4)).join();if(!at.has(k))at.set(k,i);same[i]=at.get(k);}
 const up=new Int32Array(p.count).map((_,i)=>i),find=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i;};for(let i=0;i<ix.length;i+=3){const a=find(same[ix[i]]);up[find(same[ix[i+1]])]=a;up[find(same[ix[i+2]])]=a;}
 const by=new Map();for(let i=0;i<ix.length;i+=3){const a=find(same[ix[i]]);if(!by.has(a))by.set(a,[]);by.get(a).push(ix[i],ix[i+1],ix[i+2]);}
 for(const tri of by.values()){const b=new T.Box3(),v=new T.Vector3();for(const i of tri)b.expandByPoint(v.fromBufferAttribute(p,i));pieces.push({g,m:o.material,tri,c:b.getCenter(new T.Vector3()),r:b.getSize(new T.Vector3()).length()/2,leaf:/leaves/.test(o.material.name)});}});
const leaves=pieces.filter(q=>q.leaf),box=new T.Box3();for(const q of leaves)box.expandByPoint(q.c);const middle=box.getCenter(new T.Vector3());
window.about={pieces:pieces.length,leaves:leaves.length,box:[box.min.toArray(),box.max.toArray()],leaf:leaves.map(q=>q.r).sort((a,b)=>a-b).filter((_,i,a)=>i%Math.ceil(a.length/9)===0)};
const L=1.15,W=1.12;
window.shoot=(way,turn,size,skies=96)=>{
 // The shoot at the crown's rim in this direction: the farthest leaf inside a narrow cone, and what hangs below it.
 const y=.25+.72*((way*.618034)%1),a=way*2.399963,d=new T.Vector3(Math.cos(a)*Math.sqrt(1-y*y),y,Math.sin(a)*Math.sqrt(1-y*y));
 let tip=null,far=-1e9;for(const q of leaves){const v=q.c.clone().sub(middle),t=v.dot(d),off=v.addScaledVector(d,-t).length();if(off<.7&&t>far){far=t;tip=q;}}
 const base=tip.c.clone().addScaledVector(d,-L*.97),side=new T.Vector3(0,1,0).cross(d).normalize().applyAxisAngle(d,turn*Math.PI/3),front=side.clone().cross(d).normalize();
 const shape=t=>W*.5*Math.pow(Math.sin(Math.PI*Math.min(1,Math.max(0,.10+.86*t))),.45),mine=pieces.filter(q=>{const v=q.c.clone().sub(base),t=v.dot(d)/L;if(t<-.02||t>1.03)return false;const s=v.dot(side),f=v.dot(front);return Math.hypot(s,f*.9)<shape(t)*(q.leaf?1:.72)&&(q.leaf||q.r<.6);});
 const scene=new T.Scene(),by=new Map();for(const q of mine){const k=q.m;if(!by.has(k))by.set(k,{g:q.g,tri:[]});by.get(k).tri.push(...q.tri);}
 const meshes=[...by].map(([m,b])=>{const g=b.g.clone();g.setIndex(b.tri);const o=new T.Mesh(g,m);o.frustumCulled=false;scene.add(o);return [o,m];});
 const make=(body)=>meshes.map(([o,m])=>[o,new T.ShaderMaterial({side:T.DoubleSide,blending:T.NoBlending,uniforms:{map:{value:m.map},cut:{value:m.alphaTest||(isSummerLeafMaterial(m.name)?.5:0)},X:{value:side},Y:{value:d},Z:{value:front}},
  vertexShader:'varying vec2 vUv;varying vec3 vN,vP;void main(){vUv=uv;vN=normal;vP=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
  fragmentShader:(isSummerLeafMaterial(m.name)?SUMMER_LEAF_GLSL:'')+'uniform sampler2D map;uniform float cut;uniform vec3 X,Y,Z;varying vec2 vUv;varying vec3 vN,vP;void main(){vec4 t=texture2D(map,vUv);if(t.a<cut)discard;'+body(isSummerLeafMaterial(m.name))+'}'})]);
 const colour=make(leaf=>'vec3 c=t.rgb;'+(leaf?'c=summerLeafPigment(c);':'')+'gl_FragColor=vec4(c,1.);'),lie=make(()=>'vec3 n=normalize(vN)*(gl_FrontFacing?1.:-1.);if(dot(n,Z)<0.)n=-n;gl_FragColor=vec4(dot(n,X),dot(n,Y),dot(n,Z),1.);'),place=make(()=>'gl_FragColor=vec4(vP,1.);'),depth=make(()=>'gl_FragColor=vec4(gl_FragCoord.z);');
 const put=l=>{for(const [o,m]of l)o.material=m;},half=L/2,cam=new T.OrthographicCamera(-half,half,half,-half,.1,20),mid=base.clone().addScaledVector(d,half);
 const matrix=new T.Matrix4().makeBasis(side,d,front);cam.quaternion.setFromRotationMatrix(matrix);cam.position.copy(mid).addScaledVector(front,8);cam.updateMatrixWorld();
 const n=4,big=target(size*n,size*n),P=target(size*n,size*n),N=target(size*n,size*n),one=(l,t,c=cam)=>{put(l);renderer.setRenderTarget(t);renderer.clear();renderer.render(scene,c);};
 one(colour,big);one(place,P);one(lie,N);
 // How much of the sky each spot sees, through the shoot itself.
 const S=1024,shade=target(S,S),sum=[target(size*n,size*n),target(size*n,size*n)],full='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',quad=new T.Mesh(new T.PlaneGeometry(2,2)),flat=new T.Scene();quad.frustumCulled=false;flat.add(quad);const eye=new T.OrthographicCamera(-1,1,1,-1,0,1);
 const add=new T.ShaderMaterial({uniforms:{p:{value:P.texture},s:{value:shade.texture},o:{value:null},m:{value:new T.Matrix4()}},vertexShader:full,depthTest:false,depthWrite:false,blending:T.NoBlending,fragmentShader:'uniform sampler2D p,s,o;uniform mat4 m;varying vec2 vUv;void main(){vec4 q=texture2D(p,vUv);float b=texture2D(o,vUv).r;if(q.a<.5){gl_FragColor=vec4(0.);return;}vec3 u=(m*vec4(q.xyz,1.)).xyz*.5+.5;float z=texture2D(s,u.xy).r;gl_FragColor=vec4(b+(z<=0.||u.z<z+.004?1.:0.));}'});quad.material=add;
 for(const t of sum){renderer.setRenderTarget(t);renderer.clear();}
 const R=.95,lamp=new T.OrthographicCamera(-R,R,R,-R,0,2*R);let k=0;for(let i=0;i<skies;i++){const h=1-(i+.5)/skies*1.05,b=i*2.399963,r=Math.sqrt(1-h*h),v=side.clone().multiplyScalar(Math.cos(b)*r).addScaledVector(d,h).addScaledVector(front,Math.sin(b)*r);lamp.position.copy(mid).addScaledVector(v,R);lamp.up.copy(Math.abs(h)>.9?side:d);lamp.lookAt(mid);lamp.updateMatrixWorld();
  one(depth,shade,lamp);add.uniforms.m.value.multiplyMatrices(lamp.projectionMatrix,lamp.matrixWorldInverse);add.uniforms.o.value=sum[k].texture;k^=1;renderer.setRenderTarget(sum[k]);renderer.render(flat,eye);}
 const shrink=new T.ShaderMaterial({uniforms:{a:{value:null},g:{value:1}},vertexShader:full,depthTest:false,depthWrite:false,blending:T.NoBlending,fragmentShader:'uniform sampler2D a;uniform float g;void main(){ivec2 o=ivec2(gl_FragCoord.xy)*4;vec4 s=vec4(0.);for(int y=0;y<4;y++)for(int x=0;x<4;x++){vec4 t=texelFetch(a,o+ivec2(x,y),0);s+=t;}gl_FragColor=s/16.*g;}'});quad.material=shrink;
 const small=target(size,size),res={};for(const [name,t,g]of[['col',big,1],['lie',N,1],['sky',sum[k],1/skies]]){shrink.uniforms.a.value=t.texture;shrink.uniforms.g.value=g;renderer.setRenderTarget(small);renderer.render(flat,eye);res[name]=read(small,size,size);}
 for(const t of[big,P,N,shade,small,...sum])t.dispose();const e=renderer.getContext().getError();if(e)throw Error('GL '+e);res.count=mine.length;return res;
};window.ready=true;
</script>`;
(async()=>{const b=await QA.chromium.launch({headless:true,args:QA.gpuArgs()});try{const p=await b.newPage(),errors=[];p.on('pageerror',e=>errors.push(String(e)));p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await p.route('**/__hedge.html',r=>r.fulfill({contentType:'text/html',body:page}));await p.goto(QA.BASE+'/__hedge.html');await p.waitForFunction(()=>window.ready,null,{timeout:60000}).catch(e=>{throw Error(errors.join('\n')+e);});
  console.log(JSON.stringify(await p.evaluate(()=>window.about)));const trial=want[0]==='try',picks=trial?[...Array(+want[1]||24).keys()].map(i=>[i,0]):want.map(s=>s.split(':').map(Number)),size=trial?256:512;
  for(let i=0;i<picks.length;i++){const r=await p.evaluate(([w,t,s,k])=>window.shoot(w,t,s,k),[...picks[i],size,trial?24:96]);for(const k of['col','lie','sky'])fs.writeFileSync(path.join(out,i+'-'+k+'.f32'),Buffer.from(r[k],'base64'));console.log(picks[i].join(':'),r.count);}
  if(errors.length)throw Error(errors.slice(0,3).join('\n'));execFileSync('python3',['-I',path.join(__dirname,'bake-hedge-sprigs.py'),out,String(picks.length),String(size),trial?'try':'sheet',...picks.map(q=>q.join(':'))],{stdio:'inherit'});
 }finally{await b.close();}})().catch(e=>{console.error(e);process.exit(1);});
