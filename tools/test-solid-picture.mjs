/* The picture on the screen has no holes: whatever the world's materials leave in alpha (marks for the contact shade),
   the last two steps write a solid picture. On phones, trees and people against the sky once turned as white as the page. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('the film look writes a solid picture',()=>{
 const s=read('assets/features/look-grade.js'),out=[...s.matchAll(/gl_FragColor=vec4\((.*)\);/g)].map(m=>m[1]);
 assert.equal(out.length,1);assert.match(out[0],/,1\.0$/);
});
test('so does the edge smoother, for when the film look is off',()=>{
 const s=read('assets/screen-antialias.js'),fxaa=read('assets/vendor/three/examples/jsm/shaders/FXAAShader.js');
 assert.match(s,/gl_FragColor\.a=1\.0;\}/);
 const shader=fxaa.slice(fxaa.indexOf('fragmentShader'),fxaa.lastIndexOf('`')),end=shader.slice(shader.lastIndexOf('void main()'));
 assert.equal((end.match(/gl_FragColor/g)||[]).length,1);assert.match(shader,/\}\s*$/);
});
test('both come after everything else',()=>{
 const s=read('ranch3d.html'),a=s.indexOf('composer.addPass(new OutputPass())'),b=s.indexOf('createScreenAntialias(composer);',a);
 assert.ok(a>0&&b>a);assert.ok(!/composer\.(addPass|insertPass)/.test(s.slice(b)));
});
