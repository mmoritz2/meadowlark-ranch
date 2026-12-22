/* A riding horse's neck rises from the withers in one clean line and is highest at the
 * poll. The source sculpt climbs too early and then runs level, and several breed shapes add
 * to it, which reads as a hump on top of the neck. This eases the top of the neck down to a
 * gentle arch. It is one smooth displacement of space, so the body, mane, reins and bridle all
 * move together; bones, skin weights, topology, UVs, the withers and the head stay as authored.
 * Everything is measured from the body in rest pose, so no breed needs its own numbers. */
export const NECK_TOPLINE_VERSION='neck-topline-3';
/* Arch above the straight line from withers to poll, as a share of that line's length.
 * Baroque and draught breeds keep a prouder, still hump-free, crest. */
const ARCH={default:.018,fjord:.034,shire:.034,clyde:.034,percheron:.034,vanner:.036,lipiz:.036,black:.040,morgan:.030,haflinger:.024,akhal:.008,thoro:.010,marwari:.014};
const BINS=160,clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),smooth=x=>{x=clamp(x,0,1);return x*x*x*(x*(6*x-15)+10);};
/* The real top edge: the highest point where any triangle edge crosses each slice. Loose
 * vertices alone miss slices that have none near the midline, which prints a dent. */
function profile(position,index){
 let y0=Infinity,y1=-Infinity,z0=Infinity,z1=-Infinity;
 for(let i=0;i<position.count;i++){const y=position.getY(i),z=position.getZ(i);if(y<y0)y0=y;if(y>y1)y1=y;if(z<z0)z0=z;if(z>z1)z1=z;}
 const H=y1-y0,step=(z1-z0)/BINS,top=new Float64Array(BINS+1).fill(-Infinity);
 for(let t=0;t<index.count;t+=3)for(let e=0;e<3;e++){
  const a=index.getX(t+e),b=index.getX(t+(e+1)%3),za=position.getZ(a),zb=position.getZ(b),ya=position.getY(a),yb=position.getY(b);if(za===zb)continue;
  const lo=Math.ceil((Math.min(za,zb)-z0)/step),hi=Math.floor((Math.max(za,zb)-z0)/step);
  for(let k=lo;k<=hi;k++){const y=ya+(yb-ya)*((z0+k*step-za)/(zb-za));if(y>top[k])top[k]=y;}
 }
 for(let k=1;k<=BINS;k++)if(top[k]===-Infinity)top[k]=top[k-1];if(top[0]===-Infinity)top[0]=top[1];
 const soft=top.map((v,k)=>{let s=0,w=0;for(let j=-4;j<=4;j++){const g=Math.exp(-j*j/6),t=top[clamp(k+j,0,BINS)];s+=g*t;w+=g;}return s/w;});
 const at=(a,z)=>{const u=clamp((z-z0)/step,0,BINS),k=Math.min(BINS-1,Math.floor(u));return a[k]+(a[k+1]-a[k])*(u-k);};
 return {H,z0,z1,top:z=>at(soft,z)};
}
/** Build the displacement field for one shaped body, or null when there is nothing to ease. */
export function neckToplineField(position,index,breed='default'){
 const p=profile(position,index),L=p.z1-p.z0,withers=p.z0+L*.535,poll=p.z0+L*.838,yw=p.top(withers),yp=p.top(poll),span=poll-withers,rise=yp-yw;
 if(!(rise>p.H*.05))return null;
 const chord=Math.hypot(span,rise),arch=(ARCH[breed]??ARCH.default)*chord*chord/span,soft=chord*.012;
 const drop=z=>{const u=(z-withers)/span;if(u<=0||u>=1)return 0;
  /* Fullest in the upper third, with the slight hollow riding horses have before the withers. */
  const line=yw+rise*u+arch*(Math.sin(Math.PI*Math.pow(u,1.9))-.55*Math.sin(Math.PI*Math.pow(1-u,2.4))),over=p.top(z)-line;
  /* A rounded corner, not a hard clip, where the eased line leaves the authored one. */
  return .5*(over+Math.sqrt(over*over+soft*soft))*smooth(u/.22)*smooth((1-u)/.12);};
 const N=128,table=new Float64Array(N+1);for(let i=0;i<=N;i++)table[i]=drop(withers+span*i/N);
 for(let pass=0;pass<24;pass++){const t=table.slice();for(let i=1;i<N;i++)table[i]=(t[i-1]+2*t[i]+t[i+1])/4;}
 const max=Math.max(...table);if(max<p.H*.004)return null;
 const amount=z=>{const u=(z-withers)/span*N;if(u<=0||u>=N)return 0;const k=Math.floor(u);return table[k]+(table[k+1]-table[k])*(u-k);};
 const depth=clamp(max*4.8,p.H*.24,p.H*.33); // fades out towards the underline; bigger changes spread further
 const shift=(y,z)=>{const a=amount(z);return a?-a*smooth((y-(p.top(z)-depth))/depth):0;};
 return {shift,max,height:p.H,withers,poll,top:p.top};
}
function displace(THREE,geometry,field){
 const P=geometry.attributes.position,M=geometry.attributes.normal,e=field.height*.0015,out=new Float32Array(P.count*3),nor=M&&new Float32Array(P.count*3);let moved=0;
 for(let i=0;i<P.count;i++){
  const x=P.getX(i),y=P.getY(i),z=P.getZ(i),d=field.shift(y,z);out[i*3]=x;out[i*3+1]=y+d;out[i*3+2]=z;if(d)moved++;
  if(M){let a=M.getX(i),b=M.getY(i),c=M.getZ(i);
   if(z>field.withers&&z<field.poll){const fy=(field.shift(y+e,z)-field.shift(y-e,z))/(2*e),fz=(field.shift(y,z+e)-field.shift(y,z-e))/(2*e),k=Math.max(.25,1+fy);c-=b*fz/k;b/=k;const l=Math.hypot(a,b,c)||1;a/=l;b/=l;c/=l;}
   nor[i*3]=a;nor[i*3+1]=b;nor[i*3+2]=c;}
 }
 if(!moved)return 0;
 geometry.setAttribute('position',new THREE.BufferAttribute(out,3));if(M)geometry.setAttribute('normal',new THREE.BufferAttribute(nor,3));
 geometry.computeBoundingBox();geometry.computeBoundingSphere();return moved;
}
/** Ease every skinned part of one prepared horse. Runs once per breed, before it is instanced. */
export function easeNativeNeck({THREE,gltf,spec}={}){
 if(spec?.nativeKind!=='horse')return null;
 const parts=[];gltf.scene.traverse(o=>{if(o.isSkinnedMesh)parts.push(o);});
 const body=parts.find(o=>o.geometry.attributes.position.count===spec.bodyVertexCount);if(!body||body.geometry.userData.neckTopline)return null;
 const id=spec.nativeVariant?.id||spec.id,field=neckToplineField(body.geometry.attributes.position,body.geometry.index,id);if(!field)return null;
 const done=new Map();let moved=0;
 for(const mesh of parts){let g=done.get(mesh.geometry);if(!g){const source=mesh.geometry;g=source.clone();moved+=displace(THREE,g,field);g.userData={...g.userData,neckTopline:NECK_TOPLINE_VERSION};done.set(source,g);}mesh.geometry=g;}
 return {version:NECK_TOPLINE_VERSION,breed:id,maxDrop:field.max/field.height,moved};
}
