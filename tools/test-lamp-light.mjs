// No light may join or leave the ranch while somebody plays: every shader in the game is
// written for an exact number of lights, and one more means a picture frozen for seconds.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const THREE=await import('../assets/vendor/three/build/three.module.js');
const {createLampLight,skipDarkPointLights,LIGHT_PLACES}=await import('../assets/lamp-light.mjs');
const chunk=THREE.ShaderChunk.lights_fragment_begin;

function ranch(options){
 THREE.ShaderChunk.lights_fragment_begin=chunk;
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera();scene.add(new THREE.HemisphereLight(),new THREE.DirectionalLight());
 const L=createLampLight({THREE,scene,camera,...options});
 // What the renderer counts: every light it can see from the top of the scene.
 const seen=()=>{let point=0,other=0;scene.traverseVisible(o=>{if(o.isPointLight)point++;else if(o.isLight)other++;assert.ok(!o.isLight||!o.castShadow);});return point+'+'+other;};
 const at=(x,z=0)=>{camera.position.set(x,2,z);camera.updateMatrixWorld();};
 const lit=()=>L.state.places.map(p=>p.light).filter(l=>l.intensity>0);
 const put=(x,...a)=>{const g=new THREE.Group(),l=L.lamp(...a);g.position.set(x,0,0);l.position.set(0,1,0);g.add(l);scene.add(g);return l;};
 at(0);return {scene,camera,L,seen,at,lit,put};
}

test('the number of lights is the same by day, at dusk, at night, near and far',()=>{
 const R=ranch(),first=R.seen();assert.equal(first,LIGHT_PLACES+'+2');
 const lamp=R.put(200,'#ffc779',0,8,2),fire=R.put(-20,0xffa040,.9,7),door=R.put(40,0xffd27a,0,9),horse=new THREE.Group(),glow=R.L.lamp(0xc8b0ff,0,10,1.6);R.scene.add(horse);
 for(let i=0;i<2000;i++){
  const night=Math.max(0,Math.sin(i/90));lamp.intensity=night*4;glow.intensity=night*1.6;door.intensity=i%300<40?(40-i%300)*.5:0;
  if(i%130===0)horse.add(glow);if(i%130===90)horse.remove(glow);if(i===700)fire.parent.visible=false;if(i===900)fire.parent.visible=true;if(i===1200)door.parent.removeFromParent();
  const x=300*Math.sin(i/200);horse.position.set(x,0,0);R.at(x,6);R.L.update(1/60);assert.equal(R.seen(),first,'frame '+i);
 }
});
test('a lamp shines from its own spot, in its own colour, at once',()=>{
 const R=ranch(),lamp=R.put(200,'#ffc779',0,8,2);R.L.update(.016);assert.equal(R.lit().length,0);
 lamp.intensity=.04;R.L.update(.016);const [l]=R.lit();assert.equal(l.intensity,.04);
 lamp.intensity=4;R.L.update(.016);assert.equal(l.intensity,4);assert.deepEqual(l.position.toArray(),[200,1,0]);assert.equal(l.color.getHexString(),new THREE.Color('#ffc779').getHexString());assert.equal(l.distance,8);assert.equal(l.decay,2);
 lamp.parent.position.x=210;R.L.update(.016);assert.equal(l.position.x,210,'it goes along with what carries it');
 lamp.parent.visible=false;R.L.update(.016);assert.equal(R.lit().length,0);lamp.intensity=0;lamp.parent.visible=true;R.L.update(.016);assert.equal(R.lit().length,0);
});
test('with more lamps than places the nearest shine, and none jumps in or out',()=>{
 const R=ranch({places:2}),a=R.put(0,0xffffff,1,8),b=R.put(50,0xffffff,1,8),c=R.put(100,0xffffff,1,8),of=l=>l.place?l.place.light.intensity:0;let last=null;
 for(let i=0;i<=1200;i++){
  R.at(i<600?i/6:100-(i-600)/6);R.L.update(1/60);assert.ok(R.lit().length<=2);
  const now=[a,b,c].map(of);if(last)for(let k=0;k<3;k++)assert.ok(Math.abs(now[k]-last[k])<.06,'lamp '+k+' jumped at step '+i);last=now;
  if(i===0)assert.deepEqual([of(a)>0,of(b)>0],[true,true]);if(i===599)assert.deepEqual([of(a),of(b)>.9,of(c)>.9],[0,true,true]);
 }
 assert.ok(of(a)>.9&&of(c)===0);
});
test('a lamp out of reach costs a surface nothing but the question',()=>{
 const out=skipDarkPointLights(chunk);assert.equal(out.split('if ( directLight.visible ) RE_Direct(').length,2);
 assert.ok(out.indexOf('if ( directLight.visible )')<out.indexOf('NUM_SPOT_LIGHTS'),'only lamps are skipped, never the sun');
 assert.equal(out.replace('if ( directLight.visible ) ',''),chunk);assert.throws(()=>skipDarkPointLights('void main(){}'));
});
test('nothing else in the ranch makes a light',()=>{
 // Pages and pictures with a scene of their own; the page of the game makes its sky light and its sun, once.
 const own=new Set(['assets/lamp-light.mjs','assets/tack-studio.js','assets/features/tack-wardrobe.js','assets/features/se-horses.js','assets/world-horse-lod.mjs','assets/menu-stall/stage.mjs']);
 const files=['ranch3d.html'],walk=dir=>{for(const e of fs.readdirSync(path.join(root,dir),{withFileTypes:true})){if(e.name==='vendor')continue;const f=dir+'/'+e.name;if(e.isDirectory())walk(f);else if(/\.m?js$/.test(e.name))files.push(f);}};walk('assets');
 const found=[];for(const f of files)if(!own.has(f))for(const m of read(f).matchAll(/new\s+[\w.]*\b(PointLight|SpotLight|DirectionalLight|HemisphereLight|AmbientLight|RectAreaLight|LightProbe)\b/g))found.push(f+' '+m[1]);
 assert.deepEqual(found.sort(),['ranch3d.html DirectionalLight','ranch3d.html HemisphereLight']);
 const game=read('ranch3d.html');assert.equal(game.match(/G\.lampLight\.update\(dt\);/g)?.length,1,'the places are filled once a frame');
 assert.ok(game.indexOf('G.lampLight.update(dt);')<game.indexOf('else{bloomPass.enabled=useBloom;if(drawsBlind)quietStart.drawBlind(()=>composer.render());else composer.render();}'),'before the picture is drawn');assert.ok(game.includes('else{bloomPass.enabled=useBloom;if(drawsBlind)'));
});
test('the lamps of the stall menu stay in the stall',()=>{
 // The stall has its own renderer and its own scene; its lights are made once, there, and never given to the ranch.
 const s=read('assets/menu-stall/stage.mjs');assert.match(s,/const renderer=new THREE\.WebGLRenderer\(/);assert.match(s,/const scene=new THREE\.Scene\(\)/);
 for(const l of s.split('\n'))if(/new THREE\.\w+Light\(/.test(l))assert.match(l,/(^|[^.\w])scene\.add\(/,'a light goes into the scene of the stall');
 for(const f of fs.readdirSync(path.join(root,'assets/menu-stall')).filter(n=>/\.m?js$/.test(n)).map(n=>'assets/menu-stall/'+n).concat('assets/features/stall-menu.js'))assert.doesNotMatch(read(f),/\bG\.(scene|world\.scene)\b/,f+' does not reach into the ranch');
});
test('no model brings a light along',()=>{
 const bad=[];(function walk(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const f=path.join(dir,e.name);if(e.isDirectory())walk(f);else if(/\.gl(b|tf)$/.test(e.name)){
  const fd=fs.openSync(f,'r'),head=Buffer.alloc(20);fs.readSync(fd,head,0,20,0);let json;if(head.toString('latin1',0,4)==='glTF'){json=Buffer.alloc(head.readUInt32LE(12));fs.readSync(fd,json,0,json.length,20);}else json=fs.readFileSync(f);fs.closeSync(fd);
  if(json.includes('KHR_lights_punctual'))bad.push(path.relative(root,f));}}})(path.join(root,'assets'));
 assert.deepEqual(bad,[]);
});
