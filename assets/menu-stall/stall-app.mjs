import * as THREE from 'three';
import {V,rng,createMaterials,texturesReady,tex} from './kit.mjs';
import {buildBarn,buildView,strawH,L,SUN} from './barn.mjs';
import {bladeGeometry,strawMaterial,strawField} from './straw.mjs';
import {createPost} from './post.mjs';
import {createStable,SAMPLE,readSave} from './horses.mjs';
import {buildThings} from './props.mjs';

const canvas=document.getElementById('view'),qa=new URLSearchParams(location.search).has('qa');
const renderer=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'});
renderer.setPixelRatio(1);renderer.toneMapping=THREE.NoToneMapping;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.setClearColor(0x000000,1);renderer.info.autoReset=false;
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(46,16/9,.05,60);
const {M,T}=createMaterials();
const barn=buildBarn(M);scene.add(barn);
const view=buildView(tex);scene.add(view);

/* ---- light: low morning sun through the barn, soft sky from the door, a warm room ---------------- */
const sun=new THREE.DirectionalLight(0xffc98a,11);sun.position.set(0,1,-1.2).addScaledVector(SUN,-11);sun.target.position.set(0,1,-1.2);scene.add(sun,sun.target);
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);{const c=sun.shadow.camera;c.left=-5.2;c.right=5.2;c.top=3.4;c.bottom=-2.4;c.near=.5;c.far=22;sun.shadow.bias=-.0006;sun.shadow.normalBias=.012;sun.shadow.radius=3;}
const spot=(c,i,p,t,angle,pen,shadow)=>{const s=new THREE.SpotLight(c,i,0,angle,pen,2);s.position.copy(p);s.target.position.copy(t);scene.add(s,s.target);if(shadow){s.castShadow=true;s.shadow.mapSize.set(shadow,shadow);s.shadow.bias=-.0008;s.shadow.normalBias=.02;s.shadow.radius=7;s.shadow.camera.near=.3;s.shadow.camera.far=14;}return s;};
const door=spot(0xd6e4ff,9,V(-1.19,1.55,-2.25),V(-.35,.75,.6),1.35,1,0);        // the sky in the doorway
const key=spot(0xffe4c4,34,V(-1.6,2.55,2.2),V(.4,1.1,-1.2),.95,1,1024);
const glow=spot(0xffc27a,0,V(0,2,0),V(0,1,-2),.42,1,0);
const lamp=new THREE.PointLight(0xff9c4a,5,9,2);lamp.position.set(2.7,2.5,-3.7);scene.add(lamp);
const aisle=new THREE.PointLight(0xffd9a8,9,9,2);aisle.position.set(-.2,2.2,-4.1);scene.add(aisle);
/* reflections: a dark timber room with one bright door and a high window, blurred by three.js itself */
function roomEnvironment(){const s=new THREE.Scene(),box=(c,w,h,d,p,k=1)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(k),side:THREE.DoubleSide}));m.position.set(...p);s.add(m);};
 box(0x4a3522,9,5,9,[0,1.2,0],.42);box(0x8a6a38,8,.1,8,[0,-1.2,0],.8);box(0x2a1f15,8,.1,8,[0,3.2,0],.6);box(0xfff0d8,1.3,2.5,.1,[-1.4,.7,-4.2],16);box(0xe8f0ff,1.6,1.1,.1,[-2.2,2.0,4.1],9);box(0xffb469,.35,.35,.35,[2.7,1.6,-3.6],9);
 const g=new THREE.PMREMGenerator(renderer),t=g.fromScene(s,.03,.1,20).texture;g.dispose();return t;}
scene.environment=roomEnvironment();

const post=createPost(renderer);
const S={ready:false,time:0,mx:0,my:0,cx:0,cy:0,fade:1,focus:1.7,lens:4.5,exposure:1.25,shade:1,dust:1.1};
window.__stall={THREE,scene,camera,renderer,M,T,barn,view,post,S,L,SUN,lights:{sun,door,key,glow,lamp,aisle}};
const stable=await createStable();window.__stall.stable=stable;
const me=await stable.add(SAMPLE[0]);me.mount.position.set(1.06,.12,-.42);me.mount.rotation.y=Math.atan2(-.9,.42);me.look.bow=.42;scene.add(me.mount);window.__stall.me=me;

/* ---- straw --------------------------------------------------------------------------------------- */
{const n=46,geo=new THREE.PlaneGeometry(L.XR-L.XL,L.ZR-L.ZF,n*2,n*2);geo.rotateX(-Math.PI/2);geo.translate((L.XR+L.XL)/2,0,(L.ZR+L.ZF)/2);const p=geo.attributes.position,uv=geo.attributes.uv;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);p.setY(i,strawH(x,z)-.012);uv.setXY(i,x*.8,z*.8);}geo.computeVertexNormals();
 const bed=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:0x8a6530,roughness:1}));bed.receiveShadow=true;bed.name='bed';scene.add(bed);
 const g=bladeGeometry(),mat=strawMaterial();const near=strawField(30000,(i,r)=>{const x=L.XL+.03+r()*(L.XR-L.XL-.06),z=L.ZF+.02+Math.pow(r(),.9)*(L.ZR-L.ZF-1.2);const pit=(r()-.5)*.7*(r()<.25?1.5:.55);return {p:V(x,strawH(x,z)+r()*.02+Math.abs(pit)*.03,z),yaw:r()*6.283,pitch:pit,roll:r()*6,len:.10+r()*r()*.30,w:.0034+r()*.0036};},mat,g,{cast:true});scene.add(near);
 const aisleS=strawField(5200,(i,r)=>{const x=-5+r()*15,edge=r()<.6,z=edge?(r()<.5?L.ZF-.05-r()*r()*.6:L.ZB+.05+r()*r()*.6):L.ZB+r()*3.2;return {p:V(x,.012+r()*.012,z),yaw:r()*6.283,pitch:(r()-.5)*.12,roll:r()*6,len:.07+r()*r()*.26,w:.003+r()*.003};},mat,g,{seed:9});scene.add(aisleS);window.__stall.straw=[near,aisleS,bed];
 window.__stall.things=buildThings({scene,M,actor:me,strawMat:mat,blade:g});}
await texturesReady();
post.bakeSun(scene,SUN,V(-.4,1.4,-2.6),[8,3.6],26);

const HOME={p:V(-.5,1.58,1.8),t:V(-.5,.98,-2.4),fov:46,focus:1.75};
const pose={p:HOME.p.clone(),t:HOME.t.clone(),fov:HOME.fov};
function resize(){const w=innerWidth,h=innerHeight,k=Math.min(devicePixelRatio||1,1.5);renderer.setSize(w*k,h*k,false);post.resize(Math.round(w*k),Math.round(h*k));camera.aspect=w/h;}
addEventListener('resize',resize);resize();
addEventListener('pointermove',e=>{S.mx=e.clientX/innerWidth*2-1;S.my=e.clientY/innerHeight*2-1;});
const right=V(),up=V(0,1,0),fwd=V();
let last=performance.now();
function frame(now){const dt=Math.min(.05,(now-last)/1000);last=now;step(dt);requestAnimationFrame(frame);}
function step(dt){S.time+=dt;S.cx+=(S.mx-S.cx)*(1-Math.exp(-dt*4));S.cy+=(S.my-S.cy)*(1-Math.exp(-dt*4));
 fwd.copy(pose.t).sub(pose.p).normalize();right.crossVectors(fwd,up).normalize();const br=Math.sin(S.time*1.25)*.004;
 camera.position.copy(pose.p).addScaledVector(right,S.cx*.07).addScaledVector(up,-S.cy*.035+br);camera.up.copy(up);camera.lookAt(pose.t.clone().addScaledVector(right,S.cx*.30).addScaledVector(up,-S.cy*.14));camera.fov=pose.fov;camera.near=.05;camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
 stable.update(dt,S.time,a=>camera.position);
 renderer.info.reset();post.render(scene,camera,{time:S.time,focus:S.focus,lens:S.lens,exposure:S.exposure,dust:S.dust,fade:S.fade,shade:S.shade});}
window.__stall.step=step;window.__stall.pose=pose;
requestAnimationFrame(t=>{last=t;frame(t);window.__stall.ready=true;});
