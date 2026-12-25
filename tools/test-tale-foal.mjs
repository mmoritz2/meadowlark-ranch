/* The little one, body and movement, all three steps she grows through. Run: node tools/test-tale-foal.mjs [steps]
 * Real bodies, bones and clips, without a browser (tools/foal-look/stage.mjs). How she looks is for eyes to judge. */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {library,horse,THREE,game,ROOT} from './foal-look/stage.mjs';
const {loadTaleBody,dressTaleFoal}=await game('tale-foal-body.mjs'),{createFoalFigure}=await game('tale-foal-figure.mjs'),{createAct,ACTS}=await game('tale-foal-acts.mjs'),{createTaleFoal,FOAL_STEPS}=await game('tale-foal.mjs');
const steps=(process.argv[2]||'1,2,3').split(',').map(Number),W=[0,.96,1.12,1.38,1.68],FEET=['FL','FR','HL','HR'],D=180/Math.PI;
// -- files: small enough, and just the ones the list names
{const dir=path.join(ROOT,'assets/models/akhal/breeds'),rows=JSON.parse(fs.readFileSync(path.join(ROOT,'assets/models/akhal/foal-wool.json'),'utf8')),names=['foal','foal-2','foal-3'];let size=0;assert.deepEqual(Object.keys(rows).sort(),names,'wool for all three');
 for(const n of names){for(const end of ['.bin','.webp','-wool.bin'])size+=fs.statSync(path.join(dir,n+end)).size;const f=path.join(ROOT,'assets',rows[n].file);assert.equal(crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex'),rows[n].sha256,n+': the wool that was made');assert.equal(fs.statSync(f).size,rows[n].byteLength);}
 assert(size<8*1024*1024,'at most 8 MB: '+size);console.log('files',(size/1048576).toFixed(2)+' MB');}
assert.deepEqual(FOAL_STEPS.map(s=>s.withers),W.slice(1),'four heights');
for(const step of steps){
 const w=W[step];await loadTaleBody(library,step);const inst=await horse('tale-foal-'+step);inst.scene.updateMatrixWorld(true);
 const dress=dressTaleFoal({THREE,inst,step}),fig=createFoalFigure({THREE,inst,withers:w,wings:dress.wings}),rig=fig.rig,say={};
 const M=o=>({x:0,y:0,z:0,heading:0,...o});fig.place(0,0,0,0);for(let i=0;i<60;i++)fig.update(1/30,M());
 // -- height at the withers: the highest of her back over the shoulder joint
 const top=()=>{fig.group.updateMatrixWorld(true);inst.skin.skeleton.update();const p=new THREE.Vector3(),z0=rig.at('spine_04_012').z+.03*w;let y=0;for(let i=0;i<inst.skin.geometry.attributes.position.count;i++){inst.skin.getVertexPosition(i,p).applyMatrix4(inst.skin.matrixWorld);if(Math.abs(p.x)<.05*w&&Math.abs(p.z-z0)<.09*w)y=Math.max(y,p.y);}return y;};
 say.withers=+top().toFixed(3);assert(Math.abs(say.withers/w-1)<.02,'withers of step '+step+': '+say.withers+' for '+w);
 for(const f of FEET)assert(Math.abs(rig.toeOf(f).y)<.012*w,f+' stands on the ground '+rig.toeOf(f).y);
 // -- shut, the wings lie on her ribs: not through them, not off them
 {const pos=[],p=new THREE.Vector3(),q=new THREE.Vector3(),m=new THREE.Matrix4();for(let i=0;i<inst.skin.geometry.attributes.position.count;i++){inst.skin.getVertexPosition(i,p).applyMatrix4(inst.skin.matrixWorld);if(p.y>.35*w)pos.push(p.x,p.y,p.z);}
  let under=0,n=0,sum=0;for(const wing of dress.wings.pairs[0].pair){const mesh=wing.children[1];for(let k=0;k<mesh.count;k+=2){mesh.getMatrixAt(k,m);m.premultiply(mesh.matrixWorld);for(const t of [0,.5,1]){q.set(t,0,0).applyMatrix4(m);let best=1e9,bx=0;for(let i=0;i<pos.length;i+=3){if(pos[i]*q.x<0)continue;const e=(pos[i+1]-q.y)**2+(pos[i+2]-q.z)**2;if(e<best){best=e;bx=Math.abs(pos[i]);}}const h=Math.abs(q.x)-bx;n++;sum+=h;if(h<-.006*w)under++;}}}
  say.wingUnder=+(under/n).toFixed(4);say.wingOver=+(sum/n).toFixed(3);assert(under/n<.02,'shut wings go through the ribs: '+under/n);assert(sum/n<.09*w,'shut wings stand off: '+sum/n);}
 // -- one wing held over somebody: that one opens, at that side, and the other stays shut on her ribs
 for(const side of [1,-1]){for(let i=0;i<90;i++)fig.update(1/30,{x:0,y:0,z:0,heading:0,cover:{side,weight:1}});fig.group.updateMatrixWorld(true);const m=new THREE.Matrix4(),q=new THREE.Vector3(),far={1:0,'-1':0};
  for(const set of dress.wings.pairs)for(const wing of set.pair){if(!wing.visible)continue;for(const mesh of wing.children){if(!mesh.visible||!mesh.count)continue;for(let k=0;k<mesh.count;k+=3){mesh.getMatrixAt(k,m);m.premultiply(mesh.matrixWorld);q.set(1,0,0).applyMatrix4(m);const s=q.x>0?1:-1;far[s]=Math.max(far[s],Math.abs(q.x)/w);}}}
  assert(far[side]>far[-side]*1.5,'the wrong wing opens over somebody: '+JSON.stringify(far));assert(far[-side]>.10,'the other wing is gone');say['over'+(side>0?'L':'R')]=far[1].toFixed(2)+' '+far[-1].toFixed(2);}
 for(let i=0;i<90;i++)fig.update(1/30,{x:0,y:0,z:0,heading:0});
 // -- no joint inside out, no hoof or nose in the ground, no twitch, the throat stays open
 const bend=(a,b)=>{const q=a.T.clone().invert().multiply(b.T);return 2*Math.atan2(q.x,q.w>=0?q.w:-q.w)*(q.w>=0?1:1);};
 const wrong=(f,out)=>{const c=rig.legs[f].chain,front=f[0]==='F',k=bend(c[1],c[2]);(range[front?'knee':'hock']||=[9,-9]).splice(0,2,Math.min(range[front?'knee':'hock'][0],k),Math.max(range[front?'knee':'hock'][1],k));const lo=front?-.22:-2.90,hi=front?2.95:.42;/* the hind leg folded under her */if(k<lo||k>hi)out.push(f+' '+k.toFixed(2));};
 const range={};let worst={body:0,head:0,step:0};const bad=[];
 for(const name of Object.keys(ACTS)){const A=ACTS[name],dt=1/60;fig.place(0,0,0,0);
  if(A.from){const b=createAct(A.from,{side:1});let o;for(let i=0;i<200;i++)o=b.step(1/30);for(let i=0;i<60;i++)fig.update(1/30,M({act:o}));fig.change(.3);}else for(let i=0;i<20;i++)fig.update(1/30,M());
  const act=createAct(name,{side:step%2?1:-1}),T=A.held?A.into+1.5+A.out:A.s;let z=0,tr=0,was=null;
  for(let t=0;t<T;t+=dt){if(A.held&&t>A.into+1.5)act.release();const o=act.step(dt);z+=(o.travel-tr)*w;tr=o.travel;fig.update(dt,M({z,y:o.rise*w,act:o}));
   const l=rig.lowest(),b=(l.body+o.rise*w)/w,h=(l.head+o.rise*w)/w,p=rig.at('head_019').clone();p.y+=o.rise*w;
   if(b<worst.body){worst.body=b;worst.bodyIn=name+' '+l.bodyPart+' '+t.toFixed(2);}if(h<worst.head){worst.head=h;worst.headIn=name;}
   if(was){const v=p.distanceTo(was)/w;if(v>worst.step){worst.step=v;worst.stepIn=name;}}was=p;
   for(const f of FEET){const out=[];wrong(f,out);if(out.length)bad.push(name+' '+t.toFixed(2)+' '+out[0]);}}
 }
 say.acts={n:Object.keys(ACTS).length,bodyUnder:+worst.body.toFixed(3)+' '+worst.bodyIn,headUnder:+worst.head.toFixed(3)+' '+worst.headIn,headStep:+worst.step.toFixed(3)+' '+worst.stepIn,wrong:bad.length,range:Object.fromEntries(Object.entries(range).map(([k,v])=>[k,v.map(x=>+x.toFixed(2))]))};console.log(JSON.stringify(say.acts));
 if(bad.length){const by={};for(const b of bad)(by[b.split(' ')[0]]||=[]).push(b);console.log(Object.values(by).map(l=>l.length+'x '+l[0]+' .. '+l.at(-1)).join(' | '));};
 assert.equal(bad.length,0,'a leg bends the wrong way');assert(worst.body>(/^tumble/.test(worst.bodyIn)?-.11:-.075),'in the ground: '+worst.body+' '+worst.bodyIn);assert(worst.head>-.11,'head in the ground '+worst.head+' '+worst.headIn);assert(worst.step<.14,'the head jumps '+worst.step+' '+worst.stepIn);
 // -- all paces: a hoof that stands, stands
 let slide=0,deep=0,slideIn='',deepIn='';for(const speed of [1.1,1.6,2.8,4.6,7.2]){let z=0;const was={},v=speed*Math.sqrt(w/.96);fig.place(0,0,0,0);for(let i=0;i<300;i++){z+=v/60;fig.update(1/60,M({z,speed:v}));if(i<90)continue;for(const f of FEET){const p=fig.frame.localToWorld(rig.toeOf(f).clone()),stood=!fig.steps.feet[f].swing;if(p.y<deep){deep=p.y;deepIn=speed+' '+f+(stood?' standing':' swinging');}if(stood&&was[f]?.stood){const m=Math.hypot(p.x-was[f].x,p.z-was[f].z)*60;if(m>slide){slide=m;slideIn=speed+' '+f;}}p.stood=stood;was[f]=p;}}}
 say.slide=slide.toFixed(3)+' m/s '+slideIn;say.deep=deep.toFixed(4)+' '+deepIn;
 console.log('step',step,JSON.stringify(say));
 assert(slide<.6,'hooves slide: '+slide);assert(deep>-.03*w,'hooves under the ground '+deep);
 dress.dispose();
}
// -- and when she goes, all of her goes
{const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(50,1.6,.1,500);camera.position.set(0,30,-200);camera.updateMatrixWorld();
 const G={THREE,scene,camera,world:{groundH:()=>0,colliders:[],npcList:[]},horse:{breedModels:library,player:{pos:new THREE.Vector3(50,0,50),onFoot:true}}};
 const a=createTaleFoal(G,{step:1,x:0,z:0,heading:0,scarf:'red'});for(let i=0;i<500&&!a.ready;i++)await new Promise(r=>setTimeout(r,20));assert(a.ready,'she comes');for(let i=0;i<30;i++)a.update(1/30,i/30);
 const things=new Map();scene.traverse(o=>{for(const x of [o.geometry,...[].concat(o.material||[])])if(x&&!things.has(x)){things.set(x,false);x.addEventListener('dispose',()=>things.set(x,true));}});const n=scene.children.length;assert(n>0);a.dispose();a.dispose();
 // the library keeps one body for all foals of this age; that one stays
 const shared=new Set();(await horse('tale-foal-1')).scene.traverse(o=>{if(o.geometry){shared.add(o.geometry);for(const g of o.geometry.userData.akhalLevels||[])shared.add(g);}});const kept=[...things].filter(([x,gone])=>!gone&&!shared.has(x)).map(([x])=>x.type+' '+(x.name||'')+' '+(x.attributes?.position?.count||''));console.log('pieces',things.size,'still held',kept.length,kept.slice(0,6).join(', '));assert.equal(scene.children.length,0,'nothing left standing');assert.equal(kept.length,0,'everything is given back');}
console.log('tale foal ok');process.exit(0);
