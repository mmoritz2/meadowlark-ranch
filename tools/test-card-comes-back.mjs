// The browser may take the graphics card away for a moment (Safari does, when the Mac or iPad is busy) and give it
// back. The renderer then makes a new shadow maker, and every setting of the old one has to go over to it: without
// `compare` the shaders look for a depth picture that is never made, and nothing that stands in the light is drawn.
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../assets/vendor/three/build/three.module.js',import.meta.url),'utf8');
test('a new shadow maker gets every setting of the old one',()=>{
 const maker=source.slice(source.indexOf('function WebGLShadowMap('),source.indexOf('this.render = function ( lights, scene, camera )'));
 const settings=[...maker.matchAll(/^\tthis\.(\w+) = (?!function)/gm)].map(m=>m[1]);
 assert.ok(settings.includes('compare')&&settings.includes('type')&&settings.length>=5,settings.join());
 const from=source.indexOf('function onContextRestore('),back=source.slice(from,source.indexOf('function onContextCreationError(',from)),[before,after]=back.split('initGLContext();');
 for(const name of settings){
  const kept=before.match(new RegExp('const (\\w+) = shadowMap\\.'+name+';'))?.[1];assert.ok(kept,name+' is not remembered');
  assert.ok(after.includes('shadowMap.'+name+' = '+kept+';'),name+' does not come back');
 }
});
