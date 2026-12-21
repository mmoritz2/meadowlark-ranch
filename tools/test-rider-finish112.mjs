/* The rider's finish: baked files fit her mesh, every patch still finds its place in three.js's own shaders,
   and nothing in the game shows her hidden parts again. Run: node tools/test-rider-finish112.mjs */
import assert from 'node:assert/strict';import fs from 'node:fs';import {fileURLToPath,pathToFileURL} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url)),read=p=>fs.readFileSync(root+p),three=pathToFileURL(root+'assets/vendor/three/build/three.module.js').href;
const T=await import(three),F=await import('../assets/rider-rain-finish112.mjs');
const ab=p=>{const b=read(p);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);};
const glb=read('assets/models/rider/rain-f.glb'),jl=glb.readUInt32LE(12),j=JSON.parse(glb.subarray(20,20+jl)),scene=new T.Scene();
for(const m of j.meshes){const n=j.accessors[m.primitives[0].attributes.POSITION].count,g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3));const mesh=new T.Mesh(g);mesh.name=m.name;scene.add(mesh);}
const got=F.attachRainSurface(T,scene,[ab('assets/models/rider/rain-surface112.bin'),ab('assets/models/rider/rain-strands112.bin')]);
assert.equal(got.measuredMeshes,17,'Baked light matches every one of her meshes');assert.equal(got.strandMeshes,4);
const plain=new T.Scene();plain.add(new T.Mesh(new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(new Float32Array(9),3))));
assert.equal(F.attachRainSurface(T,plain,[null,null]).measuredMeshes,0);assert.equal(plain.children[0].geometry.attributes.rainSurface.array[0],255,'Without the files she is drawn unshaded, not black');
const lib=T.ShaderLib.physical,fresh=()=>({uniforms:{},vertexShader:lib.vertexShader,fragmentShader:lib.fragmentShader});
const u={value:0},state={helmetUniforms:{enabled:u,headInverse:u,objectInverse:u,center:u,shape:u,headWorldInverse:u}},colour={skin:u,skinOn:u},mat=()=>new T.MeshPhysicalMaterial();
const run={skin:s=>F.finishSkin(s,state,'head',''),body:s=>F.finishSkin(s,state,'body',''),eyes:s=>F.finishEyes(T,mat(),s,state,''),hair:s=>F.finishHair(s,state),brows:s=>F.finishBrows(s,colour),cloth:s=>F.finishCloth(s,{baked:true}),garment:s=>F.finishCloth(s,{}),leather:s=>F.finishLeather(s)};
const marks={skin:['RE_Direct_RainSkin','rnHelmetShade(rnHead','rnPore=(pores'],body:['RE_Direct_RainSkin','rnThin=vRainSurface.z'],eyes:['rnIris','clearcoatNormal=normal','glint'],hair:['RE_Direct_RainHair','rnFine=','rnOpenHair=mix'],brows:['if(cover<.02)discard'],cloth:['RE_Direct_RainCloth','rnCrease=rnFold(vRainBind)'],garment:['RE_Direct_RainCloth','rnCrease=rnFold(vRnCloth)'],leather:['rnHideCrease=ankle']};
for(const[name,patch]of Object.entries(run)){const s=fresh();patch(s);for(const m of marks[name])assert(s.fragmentShader.includes(m),name+' lost '+m);assert(!/undefined|NaN/.test(s.fragmentShader+s.vertexShader),name+' has an unfilled value');}
const page=read('ranch3d.html').toString();assert(!/rider\.g\.traverse\(o=>\{if\(o\.isMesh\)o\.visible=true/.test(page),'Attaching tack must not show the hidden body, old face and unworn clothes');
console.log('PASS rider finish: 17 baked meshes, 4 combed meshes, 8 material patches, no blanket show');
