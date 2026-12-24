/* The camouflage horse could not be seen while she was ridden: her live coat was wrapped round a coat that was already
   camouflage, so every name stood twice in the program and the graphics card refused it. Here the program is put together
   as the game does it, and every name may be declared once only. */
import assert from 'node:assert/strict';
import * as THREE from '../assets/vendor/three/build/three.module.js';
import {createEquineFantasyCoat} from '../assets/equine-fantasy.js?v=artist-breeds-1';
import {liveCamo} from '../assets/features/new-breeds.js';
const skin=new THREE.MeshStandardMaterial({color:0x886644});let under=0;
skin.onBeforeCompile=()=>{under++;};skin.customProgramCacheKey=()=>'skin-7';
const coat=createEquineFantasyCoat(THREE,skin,'camo',false),seed=new THREE.Vector2(.3,.7);let U=null;
const live=liveCamo(coat,seed,u=>{U=u;});
const program=m=>{const s={uniforms:{},vertexShader:THREE.ShaderLib.standard.vertexShader,fragmentShader:THREE.ShaderLib.standard.fragmentShader};m.onBeforeCompile(s,null);return s;};
const plain=program(coat),worn=program(live);
for(const s of [plain,worn]){
 const names=[...s.fragmentShader.matchAll(/^\s*uniform\s+\w+\s+([^;]+);/gm)].flatMap(m=>m[1].split(',').map(n=>n.trim())),single=[...s.fragmentShader.matchAll(/uniform \w+ (uC0|uC1|uC2|uGlow|uTime|uNbSeed);/g)].map(m=>m[1]);
 assert.ok(names.includes('uC0'),'the coat is in the program');
 assert.equal(new Set(single).size,single.length,'a name stands twice: '+single);
 assert.equal(s.fragmentShader.split('vec3 _ramp').length,2,'the coat is painted once');
}
assert.equal(under,2,'the coat below is still asked');
assert.match(worn.fragmentShader,/^#define NB_SEED uNbSeed/);
assert.equal(worn.uniforms.uNbSeed.value,seed);assert.equal(U,worn.uniforms);
const before=plain.uniforms.uC0.value.getHex();U.uC0.value.setRGB(1,0,0);assert.equal(plain.uniforms.uC0.value.getHex(),before,'the picture coat keeps its own colours');
assert.notEqual(live.customProgramCacheKey(),coat.customProgramCacheKey());assert.match(live.customProgramCacheKey(),/skin-7/);
console.log('camouflage coat: every name once, painted once, colours of her own');
