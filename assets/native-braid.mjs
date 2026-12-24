/* Two woven things, made for the body they lie on.

   createCrestBraid   a running braid: three strands of the horse's own mane along the crest, from the
                      poll to the withers, with a small tie and a tuft at the end.
   createNeckBraid    the same weave as a collar with a golden bell, for a body that has no mane (a dragon).

   Each is one mesh, skinned to the same bones as the skin under it, so it bends with every nod and
   never slides on the coat. The path is measured on the real skin of that body. */
import {jointNamed} from './horse-joints.mjs?v=akhal-4';
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
let streaks=null;
function hairLines(THREE){
 if(streaks)return streaks;
 const w=16,h=64,data=new Uint8Array(w*h*4);let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
 for(let x=0;x<w;x++){const line=.62+.38*rnd();for(let y=0;y<h;y++){const v=Math.round(255*Math.min(1,line*(.90+.10*rnd()))),i=(y*w+x)*4;data[i]=data[i+1]=data[i+2]=v;data[i+3]=255;}}
 streaks=new THREE.DataTexture(data,w,h);streaks.wrapS=streaks.wrapT=THREE.RepeatWrapping;streaks.magFilter=THREE.LinearFilter;streaks.minFilter=THREE.LinearMipmapLinearFilter;streaks.generateMipmaps=true;streaks.colorSpace=THREE.SRGBColorSpace;streaks.needsUpdate=true;
 return streaks;
}
function bodyFrame(THREE,rig){
 const skin=rig?.skin,skel=skin?.skeleton,scene=rig?.scene;if(!THREE||!skin?.isSkinnedMesh||!skel||!scene||!skin.parent)return null;
 scene.updateWorldMatrix(true,true);skel.update();const inverse=scene.matrixWorld.clone().invert();
 return {skin,skel,scene,inverse,toActor:inverse.clone().multiply(skin.matrixWorld),g:skin.geometry.attributes,at:b=>b.getWorldPosition(new THREE.Vector3()).applyMatrix4(inverse),bone:n=>jointNamed(skel.bones,n)};
}
function influences(g,i){const all=[];for(let c=0;c<4;c++){const w=g.skinWeight.getComponent(i,c);if(w>0)all.push([g.skinIndex.getComponent(i,c),w]);}return all;}
/* path: [{p,i,up}] on the skin, in the actor's own frame; i is the vertex whose bones carry that spot */
function weave({THREE,frame:B,path,closed=false,size,hair,tie,bell=null,name}){
 const {skin,skel,scene,g}=B,curve=new THREE.CatmullRomCurve3(path.map(t=>t.p),closed),length=curve.getLength(),last=path.length-(closed?0:1);
 const mix=u=>{const x=Math.min(u,.99999)*last,k=Math.floor(x);return [path[k%path.length],path[(k+1)%path.length],x-k];};
 const weightsAt=u=>{const [a,b,f]=mix(u),all=new Map();for(const [t,part] of [[a,1-f],[b,f]])for(const [j,w] of influences(g,t.i))all.set(j,(all.get(j)||0)+w*part);
  const list=[...all].sort((x,y)=>y[1]-x[1]).slice(0,4),sum=list.reduce((s,x)=>s+x[1],0);while(list.length<4)list.push([0,0]);return list.map(([j,w])=>[j,w/sum]);};
 // by path share, so the weights and the place on the curve always belong together
 const point=u=>curve.getPoint(Math.min(u,1)),frame=u=>{const t=curve.getTangent(Math.min(u,1)).normalize(),[a,b,f]=mix(u),up=a.up.clone().lerp(b.up,f);up.addScaledVector(t,-up.dot(t)).normalize();return{o:point(u),t,up,side:new THREE.Vector3().crossVectors(up,t).normalize()};};
 const pos=[],norm=[],uv=[],col=[],si=[],sw=[],index=[],tint=new THREE.Color(hair),tieTint=new THREE.Color(tie),m=new THREE.Matrix4(),one=new THREE.Matrix4();
 // a point in the picture -> the same point before the bones move it
 const push=(actor,normal,w,u,v,c)=>{
  m.elements.fill(0);for(const [j,k] of w){if(!k)continue;one.multiplyMatrices(skel.bones[j].matrixWorld,skel.boneInverses[j]);for(let e=0;e<16;e++)m.elements[e]+=one.elements[e]*k;}
  const back=new THREE.Matrix4().copy(skin.matrixWorld).multiply(skin.bindMatrixInverse).multiply(m).multiply(skin.bindMatrix).invert(),q=actor.clone().applyMatrix4(scene.matrixWorld).applyMatrix4(back),n=normal.clone().transformDirection(scene.matrixWorld).transformDirection(back);
  pos.push(q.x,q.y,q.z);norm.push(n.x,n.y,n.z);uv.push(u,v);col.push(c.r,c.g,c.b);si.push(...w.map(x=>x[0]));sw.push(...w.map(x=>x[1]));
 };
 const quads=(start,rows,ring)=>{for(let r=0;r<rows;r++)for(let q=0;q<ring;q++){const A=start+r*(ring+1)+q,C=A+ring+1;index.push(A,A+1,C,C,A+1,C+1);}};
 const periods=Math.max(9,Math.round(length/(.082*size))),wide=.0175*size,deep=.0085*size,lift=.011*size,ring=6,rows=Math.min(420,periods*14);
 const ends=u=>closed?1:Math.min(smooth(u/.05),smooth((1-u)/.10));
 const center=(k,u)=>{const f=frame(u),th=u*periods*Math.PI*2+k*Math.PI*2/3,s=.55+.45*ends(u);return f.o.addScaledVector(f.side,Math.sin(th)*wide*s).addScaledVector(f.up,Math.sin(2*th)*deep*s+lift);};
 for(let k=0;k<3;k++){
  const start=pos.length/3,shade=tint.clone().multiplyScalar([1,.88,1.1][k]);
  for(let r=0;r<=rows;r++){
   const u=r/rows,f=frame(u),c=center(k,u),e=.3/rows,d=(closed?center(k,(u+e)%1).sub(center(k,(u-e+1)%1)):center(k,Math.min(1,u+e)).sub(center(k,Math.max(0,u-e)))).normalize();
   const n1=new THREE.Vector3().crossVectors(d,f.up).normalize(),n2=new THREE.Vector3().crossVectors(n1,d).normalize(),fat=.0118*size*(.45+.55*ends(u)),w=weightsAt(u);
   for(let q=0;q<=ring;q++){const an=q/ring*Math.PI*2,n=n1.clone().multiplyScalar(Math.cos(an)*1.12).addScaledVector(n2,Math.sin(an)*.88);push(c.clone().addScaledVector(n,fat),n.normalize(),w,q/ring,u*periods*1.5,shade);}
  }
  quads(start,rows,ring);
 }
 // three turns of thread round the end (or, on a collar, round the front)
 const tieAt=closed?0:.975;{const f=frame(tieAt),start=pos.length/3,w=weightsAt(tieAt),o=f.o.clone().addScaledVector(f.up,lift),r0=.0150*size,h=.026*size;
  for(let r=0;r<=6;r++)for(let q=0;q<=10;q++){const an=q/10*Math.PI*2,n=f.side.clone().multiplyScalar(Math.cos(an)*(closed?1.45:1.1)).addScaledVector(f.up,Math.sin(an)*(closed?1.2:1));push(o.clone().addScaledVector(f.t,(r/6-.5)*h).addScaledVector(n,r0*(1+.10*Math.sin(r/6*Math.PI*6))),n.normalize(),w,q/10,r/6*.2,tieTint);}
  quads(start,6,10);}
 if(!closed){const f=frame(1),start=pos.length/3,w=weightsAt(1);
  for(let r=0;r<=5;r++)for(let q=0;q<=6;q++){const x=r/5,an=q/6*Math.PI*2,fat=size*(.009+.010*Math.sin(x*Math.PI*.8))*(1-x*x*.96),n=f.side.clone().multiplyScalar(Math.cos(an)).addScaledVector(f.up,Math.sin(an)*.6);
   push(f.o.clone().addScaledVector(f.up,(.011-.012*x)*size).addScaledVector(f.t,x*.055*size).addScaledVector(n,fat),n.normalize(),w,q/6*2,x,tint);}
  quads(start,5,6);}
 if(bell){const f=frame(0),start=pos.length/3,w=weightsAt(0),r0=.026*size,o=f.o.clone().addScaledVector(f.up,lift+r0*.9).addScaledVector(new THREE.Vector3(0,-1,0),r0*.9),c=new THREE.Color(bell);
  for(let r=0;r<=8;r++)for(let q=0;q<=12;q++){const a=r/8*Math.PI,b=q/12*Math.PI*2,n=new THREE.Vector3(Math.sin(a)*Math.cos(b),Math.cos(a),Math.sin(a)*Math.sin(b));push(o.clone().addScaledVector(n,r0*(r===5?1.12:1)),n,w,q/12,r/8*.1,c);}
  quads(start,8,12);}
 const geometry=new THREE.BufferGeometry();
 for(const [key,values,n] of [['position',pos,3],['normal',norm,3],['uv',uv,2],['color',col,3],['skinWeight',sw,4]])geometry.setAttribute(key,new THREE.Float32BufferAttribute(values,n));
 geometry.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(si,4));geometry.setIndex(index);
 const material=new THREE.MeshStandardMaterial({vertexColors:true,map:hairLines(THREE),roughness:.62,metalness:0,side:THREE.DoubleSide}),mesh=new THREE.SkinnedMesh(geometry,material);
 mesh.name=name;mesh.userData.style=true;mesh.castShadow=true;mesh.receiveShadow=true;mesh.frustumCulled=false;
 mesh.position.copy(skin.position);mesh.quaternion.copy(skin.quaternion);mesh.scale.copy(skin.scale);mesh.bindMode=skin.bindMode;mesh.bind(skel,skin.bindMatrix);skin.parent.add(mesh);
 return {group:mesh,handles:[mesh],periods,length,dispose(){mesh.removeFromParent();geometry.dispose();material.dispose();}};
}
export function createCrestBraid({THREE,rig,hair='#4a3a2c',tie='#f2ece0'}={}){
 const B=bodyFrame(THREE,rig);if(!B)return null;
 const poll=B.bone('head_019'),withers=B.bone('spine_04_012');if(!poll||!withers||!B.bone('neck_03_016'))return null;
 const {skin,toActor,g}=B,a=B.at(poll),b=B.at(withers),neck=a.distanceTo(b),p=new THREE.Vector3();
 // the crest: the highest skin on the middle line, slice by slice along the horse
 const zFrom=a.z+.02*neck,zTo=b.z+.05*neck,slices=Array.from({length:20},()=>null),step=(zTo-zFrom)/slices.length;
 for(let i=0;i<g.position.count;i++){
  skin.getVertexPosition(i,p);p.applyMatrix4(toActor);if(Math.abs(p.x-(a.x+b.x)/2)>.06*neck)continue;
  const k=Math.floor((p.z-zFrom)/step);if(k<0||k>=slices.length)continue;if(!slices[k]||p.y>slices[k].p.y)slices[k]={i,p:p.clone(),up:new THREE.Vector3(0,1,0)};
 }
 // a slice that found only the throat is no part of the crest
 const top=slices.filter((t,k)=>t&&![slices[k-1],slices[k+1]].some(o=>o&&o.p.y-t.p.y>.09*neck));if(top.length<10)return null;
 for(let n=0;n<3;n++)for(let k=1;k<top.length-1;k++)for(const e of ['x','y'])top[k].p[e]=(top[k-1].p[e]+2*top[k].p[e]+top[k+1].p[e])/4;
 let length=0;for(let k=1;k<top.length;k++)length+=top[k].p.distanceTo(top[k-1].p);
 return weave({THREE,frame:B,path:top,size:length/.85,hair,tie,name:'Running braid'});
}
/* The mane that is woven into the braid no longer hangs down the neck: its locks are left out of the
   picture, the forelock and the tail stay. Gives back the way to let it down again. */
export function tuckMane({THREE,rig}={}){
 const own=rig?.proudHair;if(own){own.tuck('mane',true);return()=>own.tuck('mane',false);}
 const count=rig?.profile?.hairVertexCount;let mesh=null;
 if(count)rig.scene?.traverse(o=>{if(o.isSkinnedMesh&&o!==rig.skin&&o.geometry?.attributes.position.count===count)mesh=o;});
 const full=mesh?.geometry,ix=full?.index?.array;if(!ix)return()=>{};
 const {skinIndex:si,skinWeight:sw}=full.attributes,neck=mesh.skeleton.bones.map(b=>/neck/.test(b.name)),lock=Int32Array.from({length:count},(_,i)=>i),on=new Float32Array(count),size=new Float32Array(count);
 const find=i=>{while(lock[i]!==i)i=lock[i]=lock[lock[i]];return i;};
 for(let i=0;i<ix.length;i+=3){lock[find(ix[i+1])]=find(ix[i]);lock[find(ix[i+2])]=find(ix[i]);}
 for(let i=0;i<count;i++){const k=find(i);size[k]++;for(let c=0;c<4;c++)if(neck[si.getComponent(i,c)])on[k]+=sw.getComponent(i,c);}
 const kept=[];for(let i=0;i<ix.length;i+=3){const k=find(ix[i]);if(on[k]<size[k]*.1)kept.push(ix[i],ix[i+1],ix[i+2]);}
 const g=new THREE.BufferGeometry();g.name=full.name;g.userData=full.userData;g.boundingBox=full.boundingBox;g.boundingSphere=full.boundingSphere;
 for(const k in full.attributes)g.setAttribute(k,full.attributes[k]);g.setIndex(kept);mesh.geometry=g;
 return()=>{
  if(mesh.geometry===g){for(const k in g.attributes)if(!full.attributes[k])full.setAttribute(k,g.attributes[k]);mesh.geometry=full;}
  for(const k in g.attributes)g.deleteAttribute(k);g.dispose();   // the hair itself belongs to the full mane
 };
}
export function createNeckBraid({THREE,rig,hair='#8a5a2c',tie='#7a3a26',bell='#e8b93c',headBone,share=.72}={}){
 const B=bodyFrame(THREE,rig);if(!B)return null;
 const clean=headBone&&THREE.PropertyBinding.sanitizeNodeName(headBone);let bone=B.skel.bones.find(b=>b.name===headBone||b.name===clean);if(!bone)return null;
 // the neck: the bones above the head, up to the one the wings and forelegs hang from
 const chain=[bone];while(bone.parent?.isBone&&chain.length<14&&bone.parent.children.filter(c=>c.isBone).length<3||chain.length<3&&bone.parent?.isBone){bone=bone.parent;chain.push(bone);}
 if(chain.length<3)return null;
 const spots=chain.map(B.at),lengths=[0];for(let k=1;k<spots.length;k++)lengths.push(lengths[k-1]+spots[k].distanceTo(spots[k-1]));
 const want=lengths.at(-1)*share;let k=1;while(k<spots.length-1&&lengths[k]<want)k++;
 const f=(want-lengths[k-1])/Math.max(1e-6,lengths[k]-lengths[k-1]),o=spots[k-1].clone().lerp(spots[k],f),axis=spots[k].clone().sub(spots[k-1]).normalize();
 const {skin,toActor,g}=B,p=new THREE.Vector3(),side=new THREE.Vector3(1,0,0).addScaledVector(axis,-axis.x).normalize(),up=new THREE.Vector3().crossVectors(axis,side).normalize();if(up.y>0)up.negate();
 const N=24,reach=lengths.at(-1)*.5,near=[];
 const set=new Set();for(const b of [chain[k-1],chain[k],chain[Math.min(chain.length-1,k+1)],chain[Math.max(0,k-2)]]){const j=B.skel.bones.indexOf(b);if(j>=0)set.add(j);}
 for(let i=0;i<g.position.count;i++){let w=0;for(const [j,x] of influences(g,i))if(set.has(j))w+=x;if(w<.4)continue;
  skin.getVertexPosition(i,p);p.applyMatrix4(toActor).sub(o);const d=p.dot(axis);p.addScaledVector(axis,-d);const r=p.length();if(r<1e-4||r>reach)continue;near.push({i,d,r,a:Math.atan2(p.dot(side),p.dot(up))});}
 if(near.length<24)return null;
 const middle=[...near].sort((a,b)=>a.r-b.r)[Math.floor(near.length/2)].r,ring=[];
 for(let n=0;n<N;n++){const a=n/N*Math.PI*2,gap=x=>Math.abs(Math.atan2(Math.sin(x.a-a),Math.cos(x.a-a)));let best=null;
  // the outermost skin in this direction, close to the plane of the collar; spikes on the crest are left out
  for(const x of near){const off=gap(x);if(off>.24||Math.abs(x.d)>middle*.3||x.r>middle*1.75)continue;if(!best||x.r>best.r)best=x;}
  if(!best)for(const x of near){const cost=gap(x)*middle+Math.abs(x.d);if(!best||cost<best.cost)best={...x,cost};}
  ring.push({a,i:best.i,r:best.r});}
 for(let n=0;n<2;n++){const old=ring.map(x=>x.r);ring.forEach((x,j)=>{x.r=Math.max(old[j]*.98,(old[(j+N-1)%N]+2*old[j]+old[(j+1)%N])/4);});}
 const path=ring.map(x=>{const out=up.clone().multiplyScalar(Math.cos(x.a)).addScaledVector(side,Math.sin(x.a));return {i:x.i,up:out,p:o.clone().addScaledVector(out,x.r*1.02)};});
 return weave({THREE,frame:B,path,closed:true,size:Math.max(.55,Math.min(3.2,middle/.20)),hair,tie,bell,name:'Woven collar'});
}
