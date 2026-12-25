// The far pictures of all trees: right size, right file, lit like the full tree, and still small.
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync,existsSync} from 'node:fs';import {createHash} from 'node:crypto';
import * as THREE from '../assets/vendor/three/build/three.module.js';import {treeImpostor} from '../assets/tree-impostors.js';import {LEAF_THROUGH,LEAF_THROUGH_GLSL,patchLeafThrough} from '../assets/leaf-through.mjs';
const dir=new URL('../assets/models/world/realism/',import.meta.url),catalog=JSON.parse(readFileSync(new URL('tree-impostors.json',dir),'utf8')),crowns=catalog.trees;
const size=b=>{assert.equal(b.toString('latin1',0,4)+b.toString('latin1',8,12),'RIFFWEBP');assert.equal(b.toString('latin1',12,16),'VP8X');assert.ok(b[20]&16,'has alpha');return [1+b.readUIntLE(24,3),1+b.readUIntLE(27,3)];};
test('every tree has pictures that belong to its entry',()=>{
 const kind=p=>crowns.filter(t=>t.normalProfile===p).map(t=>t.id+t.variant).sort();
 assert.deepEqual(kind('crown-light-v1'),['fir_sapling_medium0','fir_sapling_medium1','fir_sapling_medium2','pine_tree_010']);
 assert.deepEqual(kind('crown-leaf-v1'),['island_tree_01-1','jacaranda_tree-1','orchard_apple-1','tree_small_02-1','tree_small_02_mature_leaves-1','upright_broadleaf_01-1']);assert.equal(crowns.length,10);let bytes=0;
 for(const t of crowns){const [w,h]=['views','normals'].map(k=>{const b=readFileSync(new URL(t[k].file,dir));assert.equal(b.length,t[k].bytes);assert.equal(createHash('sha256').update(b).digest('hex'),t[k].sha256);bytes+=b.length;return size(b);});
  assert.equal(w[0],h[0]*2);assert.equal(w[1],h[1]*2);assert.equal(w[0]%4,0);
  const texelX=t.width/(w[0]/4),texelY=t.height/(w[1]/2);assert.ok(Math.abs(Math.log(texelX/texelY))<.32,'no stretched picture '+t.id+t.variant);assert.ok(texelY/(t.height/10)<.022,'fine enough');}
 assert.ok(bytes<11.5e6,'small download '+bytes);
});
const material=profile=>{const t=new THREE.Texture(),m=treeImpostor({THREE,albedo:t,normals:t,width:4,height:9,bottom:0,normalProfile:profile}).mat,lib=THREE.ShaderLib.standard,sh={uniforms:{},vertexShader:lib.vertexShader,fragmentShader:lib.fragmentShader};m.onBeforeCompile(sh,{getContext:()=>({getContextAttributes:()=>({antialias:true})}),getRenderTarget:()=>null,capabilities:{maxSamples:4}});return {sh,key:m.customProgramCacheKey()};};
test('only these trees use the stored sky, and each kind has its own program',()=>{
 const crown=material('crown-light-v1'),leaf=material('crown-leaf-v1'),plain=material(undefined),matched=material('view-facing-material-v1');
 for(const word of ['crownWay','crownOpen','crownSun','crownLamps'])for(const one of [crown,leaf])assert.ok(one.sh.fragmentShader.includes(word));
 assert.ok(leaf.sh.fragmentShader.includes('leafThrough(material.diffuseColor)')&&!crown.sh.fragmentShader.includes('leafThrough'));
 for(const other of [plain,matched])assert.ok(!/crown(Way|Open|Sun)/.test(other.sh.fragmentShader));
 assert.equal(new Set([crown.key,leaf.key,plain.key,matched.key]).size,4);
 // the sky share is read before the light is added up, and used after it
 const f=crown.sh.fragmentShader;assert.ok(f.indexOf('float crownOpen')<f.indexOf('#include <lights_fragment_begin>'));assert.ok(f.indexOf('#include <lights_fragment_end>')<f.indexOf('crownBeam*('));
 assert.ok(!f.includes('treeN=mix(vec3(0.0,1.0,0.0),treeN,smoothstep(.2,.85,treeNormalSample.a));'),'the alpha is sky here, not cover');
});
test('the early download asks for the same catalogue as the forest',()=>{
 const at=s=>s.match(/tree-impostors\.json\?v=[\w-]+/)[0],read=f=>readFileSync(new URL('../assets/'+f,import.meta.url),'utf8');assert.equal(at(read('world-photoscans.js')),at(read('early-files.mjs')));
 assert.ok(existsSync(new URL('./asset-gen/bake-crown-views.cjs',import.meta.url))&&existsSync(new URL('./asset-gen/bake-crown-views.py',import.meta.url)));
});
// The same sums as in the shader, so that snow, autumn and summer can be told apart without a picture card.
const step=(a,b,v)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t);};
const kind=([r,g,b])=>{const hi=Math.max(r,g,b,1e-4);return [step(.12,.40,1-Math.min(r,g,b)/hi),step(.06,.30,1-Math.max(r,b)/hi)];};
test('green leaves glow, autumn keeps its colour, snow does not glow',()=>{
 for(const part of ['smoothstep(.12,.40,1.0-min(min(c.r,c.g),c.b)/hi)','smoothstep(.06,.30,1.0-max(c.r,c.b)/hi)'])assert.ok(LEAF_THROUGH_GLSL.includes(part));
 const [green,living]=kind([.05,.10,.025]);assert.ok(green>.99&&living>.95);const [red,redLiving]=kind([.42,.05,.04]);assert.ok(red>.99&&redLiving===0);
 const [snow]=kind([.74,.78,.80]);assert.ok(snow<.02,'snow '+snow);assert.ok(LEAF_THROUGH.tint[1]>LEAF_THROUGH.tint[2]*2);
 const lib=THREE.ShaderLib.standard,sh={fragmentShader:lib.fragmentShader};assert.equal(patchLeafThrough(THREE,sh),true);assert.equal(sh.fragmentShader.split('leafThrough(material.diffuseColor)').length,2);
 assert.ok(sh.fragmentShader.indexOf('vec3 leafThrough(vec3 c)')<sh.fragmentShader.indexOf('void RE_Direct_Physical'));
 const strange={fragmentShader:'void main(){}'};assert.equal(patchLeafThrough(THREE,strange),false);assert.equal(strange.fragmentShader,'void main(){}');
});
