// The far pictures of pines and firs: right size, right file, lit like the full tree, and still small.
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync,existsSync} from 'node:fs';import {createHash} from 'node:crypto';
import * as THREE from '../assets/vendor/three/build/three.module.js';import {treeImpostor} from '../assets/tree-impostors.js';
const dir=new URL('../assets/models/world/realism/',import.meta.url),catalog=JSON.parse(readFileSync(new URL('tree-impostors.json',dir),'utf8')),crowns=catalog.trees.filter(t=>t.normalProfile==='crown-light-v1');
const size=b=>{assert.equal(b.toString('latin1',0,4)+b.toString('latin1',8,12),'RIFFWEBP');assert.equal(b.toString('latin1',12,16),'VP8X');assert.ok(b[20]&16,'has alpha');return [1+b.readUIntLE(24,3),1+b.readUIntLE(27,3)];};
test('the pine and the three firs have new pictures that belong to their entry',()=>{
 assert.deepEqual(crowns.map(t=>t.id+t.variant).sort(),['fir_sapling_medium0','fir_sapling_medium1','fir_sapling_medium2','pine_tree_010']);let bytes=0;
 for(const t of crowns){const [w,h]=['views','normals'].map(k=>{const b=readFileSync(new URL(t[k].file,dir));assert.equal(b.length,t[k].bytes);assert.equal(createHash('sha256').update(b).digest('hex'),t[k].sha256);bytes+=b.length;return size(b);});
  assert.equal(w[0],h[0]*2);assert.equal(w[1],h[1]*2);assert.equal(w[0]%4,0);
  const texelX=t.width/(w[0]/4),texelY=t.height/(w[1]/2);assert.ok(Math.abs(Math.log(texelX/texelY))<.32,'no stretched picture '+t.id+t.variant);assert.ok(texelY<.022,'fine enough');}
 assert.ok(bytes<4.2e6,'small download '+bytes);
});
const material=profile=>{const t=new THREE.Texture(),m=treeImpostor({THREE,albedo:t,normals:t,width:4,height:9,bottom:0,normalProfile:profile}).mat,lib=THREE.ShaderLib.standard,sh={uniforms:{},vertexShader:lib.vertexShader,fragmentShader:lib.fragmentShader};m.onBeforeCompile(sh,{getContext:()=>({getContextAttributes:()=>({antialias:true})}),getRenderTarget:()=>null,capabilities:{maxSamples:4}});return {sh,key:m.customProgramCacheKey()};};
test('only these trees use the stored sky, and each kind has its own program',()=>{
 const crown=material('crown-light-v1'),plain=material(undefined),matched=material('view-facing-material-v1');
 for(const word of ['crownWay','crownOpen','crownSun','crownLamps'])assert.ok(crown.sh.fragmentShader.includes(word));
 for(const other of [plain,matched])assert.ok(!/crown(Way|Open|Sun)/.test(other.sh.fragmentShader));
 assert.equal(new Set([crown.key,plain.key,matched.key]).size,3);
 // the sky share is read before the light is added up, and used after it
 const f=crown.sh.fragmentShader;assert.ok(f.indexOf('float crownOpen')<f.indexOf('#include <lights_fragment_begin>'));assert.ok(f.indexOf('#include <lights_fragment_end>')<f.indexOf('crownBeam*('));
 assert.ok(!f.includes('treeN=mix(vec3(0.0,1.0,0.0),treeN,smoothstep(.2,.85,treeNormalSample.a));'),'the alpha is sky here, not cover');
});
test('the early download asks for the same catalogue as the forest',()=>{
 const at=s=>s.match(/tree-impostors\.json\?v=[\w-]+/)[0],read=f=>readFileSync(new URL('../assets/'+f,import.meta.url),'utf8');assert.equal(at(read('world-photoscans.js')),at(read('early-files.mjs')));
 assert.ok(existsSync(new URL('./asset-gen/bake-crown-views.cjs',import.meta.url))&&existsSync(new URL('./asset-gen/bake-crown-views.py',import.meta.url)));
});
