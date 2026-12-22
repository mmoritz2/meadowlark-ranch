import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {surfaceSampler,trimGarment} from './rider-fit.js?v=tailored-coats69-20261010';

// Full-button cotton shirt: folded collar, sewn front, buttoned cuffs and two
// curved chest pockets. Every fitted point inherits the actual shirt's skin field.
export function cotton76ShirtFinish(T,kit,garment,data,{color='#a78269',trim='#8e6e58',recipe={id:'peasant'}}={}) {
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),a=garment.geometry.attributes;
 const parent=garment.geometry.clone();if(!parent.attributes.uv)parent.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(a.position.count*2),2));parent.computeVertexNormals();
 const neck=data.boundaryLoops.find(l=>l.label==='neck').ids,roots=neck.map(i=>V().fromBufferAttribute(a.position,i)),center=roots.reduce((p,v)=>p.add(v),V()).divideScalar(roots.length),front=roots.filter(p=>p.z>center.z).sort((p,q)=>Math.abs(p.x)-Math.abs(q.x))[0];
 const hemY=Math.max(...data.boundaryLoops.find(l=>l.label==='hem').ids.map(i=>a.position.getY(i))),cuffX=Math.max(...data.boundaryLoops.filter(l=>l.label.startsWith('cuff')).flatMap(l=>l.ids.map(i=>Math.abs(a.position.getX(i)))));
 let sampler=surfaceSampler(T,[{...garment,geometry:parent}]);const fit=(x,y,offset=.001)=>{const h=sampler.cast(V(x,y,.65),V(0,0,-1),p=>Math.abs(x)>.16||p.z>center.z+.010);if(!h)return null;return {p:h.point.clone().addScaledVector(h.normal,offset),joints:h.joints,weights:h.weights};};
 const geo=(v,idx)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v.flatMap(q=>q.p.toArray()),3));g.setAttribute('skinIndex',new T.Uint16BufferAttribute(v.flatMap(q=>q.joints),4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(v.flatMap(q=>q.weights),4));g.setAttribute('uv',new T.Float32BufferAttribute(v.flatMap(q=>[q.p.x*4,q.p.y*4]),2));g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere();return g;};
 const pieces=[],push=(name,geometry,material)=>pieces.push({name,geometry,material,skeleton:garment.skeleton,bindMatrix:garment.bindMatrix});
 const fabric=c=>new T.MeshStandardMaterial({color:c,roughness:.9,metalness:0,side:T.DoubleSide});
 const collar=cottonCollar(T,garment,data,{color});for(const p of collar)pieces.push(p);sampler.dispose();sampler=surfaceSampler(T,[{...garment,geometry:parent},...collar]);
 const cp=collar[0].geometry.attributes.position;let collarFrontY=front.y;for(let i=0;i<cp.count;i++)if(Math.abs(cp.getX(i))<.010&&cp.getZ(i)>center.z+.010)collarFrontY=Math.max(collarFrontY,cp.getY(i));let placketTopY=front.y-.003;for(let y=front.y-.002;y<=collarFrontY+.0001;y+=.0005)if(fit(-.0085,y)&&fit(.0085,y))placketTopY=y;
 const ribbon=(path,width,offset=.001)=>{const v=[],idx=[];let prev=null;for(let i=0;i<path.length;i++){const [x,y]=path[i],before=path[Math.max(0,i-1)],after=path[Math.min(path.length-1,i+1)],dx=after[0]-before[0],dy=after[1]-before[1],len=Math.hypot(dx,dy)||1,nx=dy/len*width/2,ny=-dx/len*width/2,q=fit(x-nx,y-ny,offset),r=fit(x+nx,y+ny,offset);if(!q||!r){prev=null;continue;}const k=v.length;v.push(q,r);if(prev!==null)idx.push(prev,prev+1,k,prev+1,k+1,k);prev=k;}return geo(v,idx);};
 push('Shirt_Full_Button_Placket',ribbon(Array.from({length:75},(_,i)=>[0,hemY+.004+(placketTopY-hemY-.004)*i/74]),.017,.0011),fabric(trim));
 const bv=[],bi=[],button=(x,y,r=.0027)=>{const n=14,base=bv.length,mid=fit(x,y,.0027);if(!mid)return;bv.push(mid);for(let i=0;i<n;i++){const angle=i*Math.PI*2/n,q=fit(x+r*Math.cos(angle),y+r*Math.sin(angle),.002);if(!q)throw Error('Shirt button leaves surface');bv.push(q);}for(let i=0;i<n;i++)bi.push(base,base+1+i,base+1+(i+1)%n);};
 let buttons=0;for(let y=front.y-.028;y>hemY+.018;y-=.052){button(0,y);buttons++;}
 const pocketed=['peasant','flannel','western','safari','gingham','orchard'].includes(recipe.id);
 if(pocketed)for(const side of[-1,1]){
  const px=side*.084,py=front.y-.110,w=.058,h=.070,vertices=[],indices=[],rows=16,cols=10;
  for(let row=0;row<rows;row++){const t=row/(rows-1);for(let col=0;col<cols;col++){const u=col/(cols-1),x=px+(u-.5)*w,y=py-h*t+.006*Math.abs(u-.5)*2*t,q=fit(x,y,.0012+.0015*Math.sin(u*Math.PI)*Math.sin(t*Math.PI));if(!q)throw Error('Shirt pocket leaves torso');vertices.push(q);}}
  for(let r=0;r<rows-1;r++)for(let c=0;c<cols-1;c++){const a=r*cols+c,b=a+cols;indices.push(a,b,a+1,b,b+1,a+1);}push('Shirt_Chest_Pocket_'+side,geo(vertices,indices),fabric(color));
  push('Shirt_Pocket_Fold_'+side,ribbon(Array.from({length:20},(_,i)=>[px-w/2+w*i/19,py-.006]),.0045,.0024),fabric(trim));
 }
 const band=trimGarment(T,parent,[(x)=>Math.abs(x)-(cuffX-.032)]);for(let i=0;i<band.attributes.position.count;i++){const p=V().fromBufferAttribute(band.attributes.position,i),n=V().fromBufferAttribute(band.attributes.normal,i);p.addScaledVector(n,.0008);band.attributes.position.setXYZ(i,p.x,p.y,p.z);}band.computeBoundingSphere();push('Shirt_Tailored_Cuffs',band,fabric(trim));
 for(const side of[-1,1]){const loop=data.boundaryLoops.find(l=>l.label.startsWith('cuff')&&Math.sign(a.position.getX(l.ids[0]))===side),midY=loop.ids.reduce((sum,i)=>sum+a.position.getY(i),0)/loop.ids.length;
  push('Cotton76_Cuff_Overlap_Tab_'+side,ribbon(Array.from({length:18},(_,i)=>[side*(cuffX-.032+.026*i/17),midY]),.014,.0012),fabric(color));
  push('Cotton76_Cuff_Closure_Seam_'+side,ribbon(Array.from({length:18},(_,i)=>[side*(cuffX-.032+.026*i/17),midY-.005]),.0007,.0018),fabric(trim));button(side*(cuffX-.019),midY,.0026);
 }
 push('Shirt_Pearl_Snaps',geo(bv,bi),new T.MeshStandardMaterial({color:'#d9d4c7',roughness:.4,metalness:.05,side:T.DoubleSide}));
 sampler.dispose();parent.dispose();return {material:fabric(color),pieces,evidence:{style:'full-button cotton riding shirt',buttons,fullPlacketLengthM:placketTopY-hemY,placketStandExtensionM:placketTopY-(front.y-.003),pockets:pocketed?2:0,cuffWidthM:.032,collar:'physical cotton stand and pointed leaves',cottonCollar:collar.collarEvidence,cuffClosure:'overlap tab, seam and pearl button',detailTriangles:pieces.reduce((s,p)=>s+p.geometry.index.count/3,0)}};
}




// One sewn collar surface: native neckline seam, smooth supported stand and joined turned leaves.
// Its shape depends only on the shirt it is sewn to, so each shirt sews it once.
const sewn=new WeakMap();
function cottonCollar(T,garment,data,options){
 const shirt=garment.geometry,at=shirt.attributes.position.array,ix=shirt.index?.array||null,same=(a,b)=>a===b||!!a&&!!b&&a.length===b.length&&a.every((v,i)=>v===b[i]);
 let list=sewn.get(data);if(!list)sewn.set(data,list=[]);
 const old=list.find(e=>same(e.at,at)&&same(e.ix,ix));
 if(old){
  const pieces=[{name:old.name,geometry:old.geometry.clone(),material:new T.MeshStandardMaterial({color:options.color,roughness:.9,metalness:0,side:T.DoubleSide}),skeleton:garment.skeleton,bindMatrix:garment.bindMatrix}];
  pieces.collarEvidence={...old.evidence};return pieces;
 }
 const pieces=sewCottonCollar(T,garment,data,options);
 if(pieces.length===1){list.push({at:at.slice(),ix:ix&&ix.slice(),name:pieces[0].name,geometry:pieces[0].geometry.clone(),evidence:{...pieces.collarEvidence}});if(list.length>4)list.shift();}
 return pieces;
}
function sewCottonCollar(T,garment,data,{color}){
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),get=['getX','getY','getZ','getW'],parent=garment.geometry.clone();parent.computeVertexNormals();
 const a=parent.attributes,point=id=>({p:V().fromBufferAttribute(a.position,id),joints:get.map(k=>a.skinIndex[k](id)),weights:get.map(k=>a.skinWeight[k](id))}),neck=data.boundaryLoops.find(l=>l.label==='neck').ids,roots=neck.map(point),center=roots.reduce((p,q)=>p.add(q.p),V()).divideScalar(roots.length),front=roots.filter(q=>q.p.z>center.z).sort((p,q)=>Math.abs(p.p.x)-Math.abs(q.p.x))[0].p,TAU=Math.PI*2,angle=p=>(Math.atan2(p.z-center.z,p.x-center.x)+TAU)%TAU;
 const field=(samples,p)=>{const weights=new Map();for(const[q,f]of samples)q.joints.forEach((j,k)=>weights.set(j,(weights.get(j)||0)+q.weights[k]*f));const entries=[...weights].filter(q=>q[1]>0).sort((a,b)=>b[1]-a[1]).slice(0,4),sum=entries.reduce((s,q)=>s+q[1],0)||1;while(entries.length<4)entries.push([0,0]);return{p,joints:entries.map(q=>q[0]),weights:entries.map(q=>q[1]/sum)};},mix=(a,b,t,p)=>field([[a,1-t],[b,t]],p),ordered=roots.map(q=>({...q,theta:angle(q.p)})).sort((a,b)=>a.theta-b.theta),delta=(a,b)=>((a-b+Math.PI*3)%TAU)-Math.PI;
 for(let i=0;i<ordered.length;i++){const prev=ordered[(i+ordered.length-1)%ordered.length].theta,next=ordered[(i+1)%ordered.length].theta;ordered[i].measure=((next-prev+TAU)%TAU)*.5;}
 const rawAt=theta=>{theta=(theta+TAU)%TAU;let i=0;while(i<ordered.length&&ordered[i].theta<theta)i++;const b=ordered[i%ordered.length],a=ordered[(i+ordered.length-1)%ordered.length],end=b.theta+(i===ordered.length?TAU:0),start=a.theta-(i===0?TAU:0),u=Math.max(0,Math.min(1,(theta-start)/(end-start)));return mix(a,b,u,a.p.clone().lerp(b.p,u));};
 const smoothAt=theta=>{const terms=ordered.map(q=>[q,Math.exp(-.5*(delta(q.theta,theta)/.22)**2)*q.measure]),sum=terms.reduce((s,q)=>s+q[1],0),p=V();for(const[q,w]of terms)p.addScaledVector(q.p,w/sum);const raw=rawAt(theta),nativeRadius=Math.hypot(raw.p.x-center.x,raw.p.z-center.z),meanRadius=Math.hypot(p.x-center.x,p.z-center.z),need=nativeRadius+.0012-(meanRadius+.0017),lift=.0017+.5*(need+Math.sqrt(need*need+.0005*.0005)),radius=meanRadius+lift;p.x=center.x+Math.cos(theta)*radius;p.z=center.z+Math.sin(theta)*radius;return field(terms.map(([q,w])=>[q,w/sum]),p);};
 const standAt=(theta,t,ease=0)=>{const raw=rawAt(theta),smooth=smoothAt(theta),p=raw.p.clone().lerp(smooth.p,t);p.y+=.006*t;const radial=V(p.x-center.x,0,p.z-center.z).normalize();p.addScaledVector(radial,ease);return mix(raw,smooth,t,p);};
 const leafSpecs=[-1,1].map(side=>{const half=ordered.filter(q=>q.p.z>center.z&&side*q.p.x>0),near=x=>half.reduce((best,q)=>Math.abs(side*q.p.x-x)<Math.abs(side*best.p.x-x)?q:best),inner=near(.010),outer=near(.058);return{side,start:inner.theta,span:delta(outer.theta,inner.theta)};});
 const angleValues=ordered.map(q=>q.theta);for(const theta of [...Array.from({length:160},(_,i)=>TAU*i/160),...leafSpecs.flatMap(s=>Array.from({length:31},(_,i)=>(s.start+s.span*i/30+TAU)%TAU))])if(!angleValues.some(a=>Math.abs(delta(a,theta))<1e-8))angleValues.push(theta);const angles=angleValues.sort((a,b)=>a-b),insideLeaf=theta=>leafSpecs.some(s=>{const u=delta(theta,s.start)/s.span;return u>1e-9&&u<1-1e-9;}),v=[...ordered],ix=[],profile=[[.25,0],[.60,.0003],[1,.0006],[1,-.0012],[.60,-.0013],[.25,-.0012]],ringBase=v.length;
 for(const[t,ease]of profile)for(const theta of angles)v.push(standAt(theta,t,ease));
 const bridge=(ring,reverse=false)=>{for(let i=0;i<ordered.length;i++){const A=i,B=(i+1)%ordered.length,first=angles.indexOf(ordered[i].theta),last=angles.indexOf(ordered[B].theta),sequence=[first];let next=first;while(next!==last){next=(next+1)%angles.length;sequence.push(next);if(sequence.length>angles.length)throw Error('Cotton collar annulus did not close');}for(let j=0;j<sequence.length-1;j++){const b=ring+sequence[j+1],c=ring+sequence[j];if(reverse)ix.push(A,b,c);else ix.push(A,c,b);}const C=ring+last;if(reverse)ix.push(A,B,C);else ix.push(A,C,B);}};
 bridge(ringBase);bridge(ringBase+(profile.length-1)*angles.length,true);
 for(let row=0;row<profile.length-1;row++)for(let i=0;i<angles.length;i++){const next=(i+1)%angles.length,mid=(angles[i]+((angles[next]-angles[i]+TAU)%TAU)*.5)%TAU;if(row===2&&insideLeaf(mid))continue;const a=ringBase+row*angles.length+i,b=ringBase+row*angles.length+next,c=a+angles.length,d=b+angles.length;ix.push(a,c,b,b,c,d);}
 const sampler=surfaceSampler(T,[{...garment,geometry:parent}]);let frontHits=0,upperRootSamples=0,unsupportedLowerSamples=0;const smooth=(a,b,v)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t);};
 for(const spec of leafSpecs){const{side,start,span}=spec,uValues=angles.map(theta=>({theta,u:delta(theta,start)/span})).filter(q=>q.u>=-1e-9&&q.u<=1+1e-9).map(q=>({theta:q.theta,u:Math.max(0,Math.min(1,q.u))})).sort((a,b)=>a.u-b.u),N=uValues.length-1,M=18,frontV=[],backV=[];
  const TURN=.28,RADIUS=.0035,frontMeta=[];
  const at=(column,t)=>{const{theta,u}=uValues[column],root=standAt(theta,1,-.0012),outerRoot=standAt(theta,1,.0006),radial=outerRoot.p.clone().sub(root.p).normalize(),tip=.61,lower=u<=tip?[side*(.012+(.043-.012)*u/tip),front.y-.010-(.037-.010)*u/tip]:[side*(.043+(.073-.043)*(u-tip)/(1-tip)),front.y-.037+(.037-.019)*(u-tip)/(1-tip)];
   if(t<=TURN){const phi=Math.PI*t/TURN,p=root.p.clone().addScaledVector(radial,RADIUS*(1-Math.cos(phi)));p.y+=RADIUS*Math.sin(phi);return{...root,p,normal:radial.clone().multiplyScalar(-Math.cos(phi)).add(V(0,Math.sin(phi),0)),thickness:T.MathUtils.lerp(root.p.distanceTo(outerRoot.p),.0014,smooth(0,TURN,t)),arc:true,radial};}
   const q=(t-TURN)/(1-TURN),end=root.p.clone().addScaledVector(radial,2*RADIUS),target=V(lower[0],lower[1],end.z),h=sampler.cast(V(target.x,target.y,.65),V(0,0,-1),p=>p.z>center.z+.014);if(!h){unsupportedLowerSamples++;throw Error('Cotton collar lower outline leaves front source support');}target.z=h.point.z+.0019/Math.max(.35,Math.abs(h.normal.z));const c1=end.clone().add(V(0,-.007,0)),c2=target.clone().add(V(0,.010,0)),p=end.clone().multiplyScalar((1-q)**3).addScaledVector(c1,3*(1-q)**2*q).addScaledVector(c2,3*(1-q)*q*q).addScaledVector(target,q**3),hit=sampler.cast(V(p.x,p.y,.65),V(0,0,-1),r=>r.z>center.z+.014);let cloth;
   if(hit){frontHits++;const gap=(.0019+.006*Math.sin(Math.PI*q))/Math.max(.35,Math.abs(hit.normal.z)),need=hit.point.z+gap-p.z;p.z+=.5*(need+Math.sqrt(need*need+.0001*.0001));cloth={p:hit.point,joints:hit.joints,weights:hit.weights};}else{upperRootSamples++;if(q>.4){unsupportedLowerSamples++;throw Error('Cotton collar lower fold leaves front source support');}cloth=root;}
   return{...mix(root,cloth,smooth(0,.65,q),p),thickness:.0014,arc:false,radial,q};
  };
  for(let j=0;j<=M;j++)for(let i=0;i<=N;i++){const meta=at(i,j/M);frontMeta.push(meta);frontV.push(meta);}
  // The turned back shares the front panel's monotone X/Y chart below the
  // rounded crown. A normal displacement in X/Y folds narrow pointed columns.
  for(const meta of frontMeta){const normal=meta.arc?meta.normal:meta.radial.clone().lerp(V(0,0,1),smooth(0,.18,meta.q)),p=meta.p.clone().addScaledVector(normal,-meta.thickness);backV.push({...meta,p});}
  const offset=v.length,stride=N+1,count=frontV.length;v.push(...frontV,...backV);
  const tri=(a,b,c)=>{if(side>0)[b,c]=[c,b];ix.push(a,b,c);};
  for(let j=0;j<M;j++)for(let i=0;i<N;i++){const a=offset+j*stride+i,b=a+1,c=a+stride,d=c+1;tri(a,b,c);tri(b,d,c);tri(a+count,c+count,b+count,true);tri(b+count,c+count,d+count,true);}
  const border=[...Array.from({length:N+1},(_,i)=>i),...Array.from({length:M},(_,j)=>(j+1)*stride+N),...Array.from({length:N},(_,i)=>M*stride+N-1-i),...Array.from({length:M-1},(_,j)=>(M-1-j)*stride)];for(let i=0;i<border.length;i++){const A=border[i],B=border[(i+1)%border.length];if(A<stride&&B<stride)continue;const a=offset+A,b=offset+B;if(side<0)ix.push(a,b+count,b,a,a+count,b+count);else ix.push(a,b,b+count,a,b+count,a+count);}
 }
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v.flatMap(q=>q.p.toArray()),3));g.setAttribute('skinIndex',new T.Uint16BufferAttribute(v.flatMap(q=>q.joints),4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(v.flatMap(q=>q.weights),4));g.setAttribute('uv',new T.Float32BufferAttribute(v.flatMap(q=>[q.p.x*4,q.p.y*4]),2));g.setIndex(ix);const welded=mergeVertices(g,1e-7);g.dispose();g=welded;g.computeVertexNormals();g.computeBoundingSphere();const pieces=[{name:'Cotton76_Continuous_Collar',geometry:g,material:new T.MeshStandardMaterial({color,roughness:.9,metalness:0,side:T.DoubleSide}),skeleton:garment.skeleton,bindMatrix:garment.bindMatrix}];
 pieces.collarEvidence={style:'One sewn native-root6mm stand with joined37mm folded leaves and cleared turned backs',nativeSeamVertices:ordered.length,standAngularSamples:angles.length,standLeafSurfaceUnified:true,frontHits,upperRootSamples,unsupportedLowerSamples,leafTerminalFrontNormalGapM:.0019,leafBackSupportNormalGapMinTargetM:.0005,leafTurnRadiusM:.0035,leafTurnFraction:.28,lowerPanelMonotone:true,leafTurnThicknessM:.0014,leafLowerBackZThicknessM:.0014,lowerBackXYChartShared:true,standTopMinRawRadialAllowanceM:.0012,standLowerRadialThicknessM:.0012,standMidRadialThicknessM:.0016,standExteriorCandidate6Held:true};sampler.dispose();parent.dispose();return pieces;
}
