/* Horse close-up studio: one horse under the ranch's own sun, sky fill, contact
 * shading, bloom and tone curve, without loading the world. Renders only when
 * asked. Use it to judge coats, hair, eyes and tack; confirm in the ranch after. */
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {Sky} from 'three/addons/objects/Sky.js';
import {createWorldFinish} from '../../assets/world-rendering.js';
import {protectBloomInput} from '../../assets/render-safety.js';
import {createScreenAntialias} from '../../assets/screen-antialias.js';
import {registerStudioHorsePreviews,ranchRows} from './studio-roster.js';
import {createBreedLibrary} from '../../assets/breed-models.js?v=horse-surface-1';
import {initGameHero,tickGameHero,disposeMountedRig,finishNativeHorseGrooms} from '../../assets/game-hero-horse.js?v=horse-realism-20261020a-native-riding-locks-1';
import {configureNativeCustomization} from '../../assets/native-horse-customization.js?v=horse-surface-1';
import {createTackCollection} from '../../assets/tack-collection-models.js?v=horse-surface-1';
import {TACK_PIECES,TACK_COLLECTIONS} from '../../assets/tack-collection.mjs?v=native-tack-optional-20261007';
import {withBasicRidingTack} from '../../assets/basic-riding-tack.mjs?v=starter-tack-2';

const q=new URLSearchParams(location.search),W=+q.get('w')||1600,H=+q.get('h')||900;
const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
renderer.setPixelRatio(1);renderer.setSize(W,H);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;document.body.append(renderer.domElement);
const errors=[];renderer.debug.onShaderError=(gl,p,vs,fs)=>errors.push('shader '+[gl.getProgramInfoLog(p),gl.getShaderInfoLog(vs),gl.getShaderInfoLog(fs)].join('|').slice(0,1500));
window.addEventListener('error',e=>errors.push(e.message));window.addEventListener('unhandledrejection',e=>errors.push(String(e.reason?.stack||e.reason).slice(0,600)));
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(35,W/H,.05,900);
scene.fog=new THREE.FogExp2(0xc2dce9,.00165);
const elevOf=day=>-12+66*(.5-.5*Math.cos(day*Math.PI*2)),sunDir=new THREE.Vector3();
const sky=new Sky();sky.scale.setScalar(800);Object.entries({turbidity:2.3,rayleigh:3.5,mieCoefficient:.003,mieDirectionalG:.78}).forEach(([k,v])=>sky.material.uniforms[k].value=v);
sky.material.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace(/gl_FragColor\s*=\s*vec4\(\s*retColor/,'gl_FragColor = vec4( retColor * 0.30');};
const pmrem=new THREE.PMREMGenerator(renderer),env={};
{const es=new THREE.Scene();es.add(sky);const g=new THREE.Mesh(new THREE.SphereGeometry(400,12,8,0,Math.PI*2,Math.PI/2,Math.PI/2),new THREE.MeshBasicMaterial({color:0x30352c,side:THREE.BackSide}));g.position.y=-1;es.add(g);
 for(const [k,e]of [['day',30],['golden',7],['night',-14]]){sky.material.uniforms.sunPosition.value.setFromSphericalCoords(1,THREE.MathUtils.degToRad(90-e),THREE.MathUtils.degToRad(120));env[k]=pmrem.fromScene(es,.04).texture;}es.remove(sky);}
scene.add(sky);
const hemi=new THREE.HemisphereLight(0xe2e6dc,0x8c9160,1.62),sun=new THREE.DirectionalLight(0xfff0d2,2.65);scene.add(hemi,sun,sun.target);
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-4,right:4,top:4,bottom:-4,near:60,far:130});sun.shadow.bias=-.0002;sun.shadow.normalBias=.03;
const floor=new THREE.Mesh(new THREE.CircleGeometry(300,64),new THREE.MeshStandardMaterial({color:0x5c6f34,roughness:1}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
const composer=new EffectComposer(renderer);for(const rt of [composer.renderTarget1,composer.renderTarget2])rt.samples=2;
composer.addPass(new RenderPass(scene,camera));const finish=createWorldFinish({composer,camera}),bloom=new UnrealBloomPass(new THREE.Vector2(W,H),.045,.85,.72);protectBloomInput(bloom);composer.addPass(bloom);composer.addPass(new OutputPass());createScreenAntialias(composer);
const C={hi:new THREE.Color('#fff0d2'),lo:new THREE.Color('#ff9a4e'),moon:new THREE.Color('#b9cdf2'),hd:new THREE.Color(0xe2e6dc),hn:new THREE.Color(0x65789c),gd:new THREE.Color(0x8c9160),gn:new THREE.Color(0x39443e)},clamp=THREE.MathUtils.clamp;
function setDay(day,sunAz=null){
 const e=elevOf(day),dayF=clamp(e/14,0,1),night=clamp(-e/9,0,1),low=clamp(1-e/26,0,1),golden=clamp(1-Math.abs(e-7)/16,0,1);
 sunDir.setFromSphericalCoords(1,THREE.MathUtils.degToRad(90-e),sunAz==null?THREE.MathUtils.degToRad(35+day*310)-2.2:sunAz);
 sun.position.copy(sunDir).multiplyScalar(e>-3?95:-95);if(e>-3)sun.color.copy(C.hi).lerp(C.lo,low);else sun.color.copy(C.moon);
 sun.intensity=2.65*dayF+.88*night+.55*golden;hemi.intensity=THREE.MathUtils.lerp(.82,1.62,dayF);hemi.color.copy(C.hn).lerp(C.hd,dayF);hemi.groundColor.copy(C.gn).lerp(C.gd,dayF);
 scene.environment=env[e>14?'day':e>-3?'golden':'night'];sky.material.uniforms.sunPosition.value.copy(sunDir);floor.material.color.setHex(0x5c6f34);
}
const lib=createBreedLibrary({THREE,GLTFLoader,clone}),rows=registerStudioHorsePreviews(lib);let cur=null;
function drop(){if(!cur)return;disposeMountedRig(cur.rig);scene.remove(cur.mount);const g=new Set();cur.mount.traverse(o=>{if(o.isMesh)g.add(o.geometry);});for(const x of g)x.dispose();cur=null;}
async function load(key,{horse={},tack='basic',pieces=null,foal=false,speed=0,time=1,source=false}={}){
 await lib.manifestReady;drop();const asset=await lib.load(key),rig=lib.instantiate(asset),mount=new THREE.Group();
 rig.scene.traverse(o=>{if(o.isSkinnedMesh&&[13895,5092].includes(o.geometry.attributes.position.count))o.visible=source;});
 mount.add(rig.scene);mount.scale.setScalar(foal?.65:1);scene.add(mount);cur={key,rig,mount,horse};
 initGameHero(THREE,rig);const row=rows.get(key);
 cur.custom=configureNativeCustomization({THREE,rig,horse:{id:'studio',breed:key,...horse},defaults:row});
 if(tack){let p=pieces;if(typeof tack==='string'&&tack!=='basic'){p=Object.fromEntries(TACK_PIECES.filter(t=>t.collectionId===tack).map(t=>[t.slot,t]));}p=p||basic();cur.kit=createTackCollection({THREE,rig,mount,equippedDesigns:p});cur.kit.update(0,{bareback:false,wild:false,reinsMode:'resting'});}
 for(let t=0;t<time;t+=1/60){tickGameHero(rig,speed,1/60,0);finishNativeHorseGrooms();}cur.kit?.update(0,{bareback:false,wild:false,reinsMode:'resting'});
 return {key,name:rig.profile.name,withers:rig.profile.withersM,calls:null};
}
const basic=()=>{const p=withBasicRidingTack({},{});return p;};
const VIEW={side:[[4.6,1.5,.1],[0,1.15,.05],40],close:[[2.6,1.7,1.6],[0,1.45,.9],35],eye:[[1.05,1.98,1.62],[.08,1.86,1.28],24],iris:[[.46,1.90,1.44],[.066,1.832,1.137],11],head:[[1.5,1.95,2.2],[0,1.75,1.15],30],rear:[[3.2,1.7,-3],[0,1.1,-.5],36],mane:[[1.9,2.1,.9],[0,1.65,.65],30],leg:[[1.7,.7,1.5],[.1,.45,.45],30],barrel:[[2.0,1.35,-.4],[.2,1.25,-.35],28],tack:[[2.2,1.8,.4],[.1,1.35,-.05],32],front:[[.6,1.7,4.4],[0,1.25,.3],38],far:[[10,2.4,9],[0,1.1,0],40]};
function shot(view='side',{day=.42,az=null,scale=null,raw=false,k=null}={}){
 setDay(day,az);const s=scale??(cur?cur.mount.scale.x*(cur.rig.profile.withersM||1.64)/1.64:1);const [p,t,f]=Array.isArray(view)?view:VIEW[view];
 camera.fov=f;camera.updateProjectionMatrix();camera.position.set(...p).multiplyScalar(s);camera.lookAt(t[0]*s,t[1]*s,t[2]*s);camera.updateMatrixWorld();
 renderer.info.autoReset=false;renderer.info.reset();if(raw)renderer.render(scene,camera);else composer.render();
 return {calls:renderer.info.render.calls,tris:renderer.info.render.triangles,errors:errors.splice(0)};
}
window.__S={THREE,scene,camera,renderer,composer,finish,sun,hemi,floor,lib,rows,load,shot,setDay,VIEW,errors,TACK_COLLECTIONS,TACK_PIECES,get cur(){return cur;},tick(speed,dt,n=1){for(let i=0;i<n;i++){tickGameHero(cur.rig,speed,dt,0);finishNativeHorseGrooms();}cur.kit?.update(dt,{bareback:false,wild:false,reinsMode:'resting'});}};
Promise.all([lib.manifestReady,ranchRows().then(list=>{for(const row of list)if(!rows.has(row[0]))rows.set(row[0],row);})]).then(()=>{window.__ready=true;});
