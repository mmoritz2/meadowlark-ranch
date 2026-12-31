/* The mill pond of Amberwood as one sees it: the dug bed, water one can look into, wet earth at the edge, lilies, and the wheel that stirs it.
   The water is the river's own (assets/terrain-realism.js), so the sky, the mill and the red trees stand in it upside down. */
import {LEVEL,MILL,MIDDLE,WHEEL,LILIES,out,shore,dug} from './amber-pond.mjs?v=1';
import {lilyPadGeometry,lilyFlowerGeometry} from './pond-lilies.mjs?v=pond-lilies-2';
const soft=(a,b,v)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t);};
const HALF=16.5,[CX,CZ]=out(...MIDDLE),BOUNDS=Object.freeze({minX:CX-HALF,maxX:CX+HALF,minZ:CZ-HALF,maxZ:CZ+HALF});
/** before anything is set down at the mill */
export const digPond=W=>W.patchTerrain(BOUNDS,dug);
/** the footing of the mill as laid stone: blocks in courses round a core, wet and green where the water stands. y counts from the ground the mill stands on; the wall behind the house goes higher */
function footing(T,stone,w,d,low,top,back,water){
 let seed=41;const die=()=>(seed=(seed*16807)%2147483647)/2147483647,P=[],N=[],U=[],C=[],q=stone.userData.metres||1.4;
 for(const[ax,az,nx,nz,long,high]of[[-w/2,d/2,0,1,w,top],[w/2,d/2,1,0,d,top],[w/2,-d/2,0,-1,w,back],[-w/2,-d/2,-1,0,d,top],[w/2-.02,-d/2+.5,1,0,.5,back],[-w/2+.02,-d/2,-1,0,.5,back]]){
  const ux=nz,uz=-nx;let y=low,row=0;
  while(y<high-.02){let h=.21+.13*die();if(high-y-h<.16)h=high-y;let u=-.05;
   while(u<long+.04){let l=.34+.52*die();if(long+.05-u-l<.26)l=long+.05-u;const e=.035+.055*die(),b=.028,j=.011,tone=(.74+.34*die())*(1-.42*soft(water+.34,water-.02,y+h/2)),moss=soft(water+.75,water-.1,y+h/2)*(.25+.5*die())+(die()<.12?.25:0),du=die()*3,dv=die()*3,u0=u+j,u1=u+l-j,y0=y+j,y1=y+h-j;
    const at=(a,v,o)=>[ax+ux*a+nx*o,v,az+uz*a+nz*o],col=[tone*(1-.22*moss),tone*(1-.02*moss),tone*(1-.40*moss)];
    const quad=(k,n)=>{for(const i of[0,1,2,0,2,3]){const[a,v,o]=k[i];P.push(...at(a,v,o));N.push(...n);U.push((a+du)/q,(v+dv)/q);C.push(...col);}};
    const f=[[u0+b,y0+b,e],[u1-b,y0+b,e],[u1-b,y1-b,e],[u0+b,y1-b,e]],o=[[u0,y0,-.02],[u1,y0,-.02],[u1,y1,-.02],[u0,y1,-.02]],s=.62,c=.78;
    quad(f,[nx,0,nz]);quad([o[0],o[1],f[1],f[0]],[nx*c,-s,nz*c]);quad([f[3],f[2],o[2],o[3]],[nx*c,s,nz*c]);quad([o[0],f[0],f[3],o[3]],[nx*c-ux*s,0,nz*c-uz*s]);quad([f[1],o[1],o[2],f[2]],[nx*c+ux*s,0,nz*c+uz*s]);
    u+=l;}
   y+=h;row++;}}
 const g=new T.BufferGeometry();for(const[n,l,k]of[['position',P,3],['normal',N,3],['uv',U,2],['color',C,3]])g.setAttribute(n,new T.Float32BufferAttribute(l,k));g.computeBoundingSphere();
 const m=stone.clone();m.name='Amberwood | laid footing stone';m.vertexColors=true;m.userData={...stone.userData};const o=new T.Mesh(g,m);o.name='Amberwood | mill footing';o.castShadow=o.receiveShadow=true;o.userData.collisionIgnore=true;return o;
}
export function buildPond(G,{soil,floor=LEVEL+.6}={}){
 const T=G.THREE,W=G.world,group=new T.Group(),deep=(x,z)=>LEVEL-W.terrainH(x,z);group.name='Amberwood | mill pond';
 /* ---- water ---- */
 {const P=[],U=[],ix=[],at=new Map(),step=.75,n=Math.round(HALF*2/step);
  const point=(i,j)=>{const k=i*1000+j;let v=at.get(k);if(v===undefined){const x=BOUNDS.minX+i*step,z=BOUNDS.minZ+j*step;v=P.length/3;P.push(x,LEVEL,z);U.push(.5,deep(x,z));at.set(k,v);}return v;};
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){const x=BOUNDS.minX+i*step,z=BOUNDS.minZ+j*step;if(shore(x+step/2,z+step/2)>1.9)continue;const a=point(i,j),b=point(i,j+1),c=point(i+1,j+1),d=point(i+1,j);ix.push(a,b,c,a,c,d);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(ix);g.computeVertexNormals();g.computeBoundingSphere();
  const m=W.waterMaterial.clone(),w=out(WHEEL.x,WHEEL.z);m.name='Amberwood | mill pond water';m.map=null;m.color.set('#ffffff');
  m.onBeforeCompile=(sh,r)=>{W.waterMaterial.userData.plainShader(sh,r);const was=sh.fragmentShader;
   /* how far in from the edge is told by the depth at every point, and the wheel leaves white water behind */
   sh.fragmentShader=was.replace('if(waterShoreReady>.5)inShore=4.0-texture2D(waterShore,(waterWorld.xz+500.0)/1000.0).g*16.0;','inShore=waterBankUV.y*3.1;')
    .replace('diffuseColor.a=mix(diffuseColor.a,max(body,lap*.34),shoreKnown);',`diffuseColor.a=mix(diffuseColor.a,max(body,lap*.34),shoreKnown);
        vec2 wheelAt=waterWorld.xz-vec2(${w[0].toFixed(2)},${w[1].toFixed(2)});float stir=smoothstep(3.6,.5,length(wheelAt)+(waveField(waterWorld.xz*1.3-vec2(wt*.35,wt*.2)).x-.5)*2.2)*smoothstep(.42,.74,waveField(waterWorld.xz*3.4+vec2(wt*.8,-wt*.7)).x*.65+waveField(waterWorld.xz*8.0-vec2(wt*1.1,wt*.6)).x*.35);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.66,.72,.70),stir*.72);diffuseColor.a=max(diffuseColor.a,stir*.7);`);
   if(sh.fragmentShader===was)console.warn('Mill pond: the river water has changed');};
  m.customProgramCacheKey=()=>'amber-mill-pond-1';
  const o=new T.Mesh(g,m);o.name='Amberwood | mill pond water';o.receiveShadow=true;o.renderOrder=2;o.userData.collisionIgnore=true;o.onBeforeRender=()=>{};group.add(o);}
 /* ---- wet earth, on the land's own lattice ---- */
 if(soil){const P=[],U=[],C=[],A=[],ix=[],q=W.terrainStep,x0=Math.floor((BOUNDS.minX+500)/q)*q-500,z0=Math.floor((BOUNDS.minZ+500)/q)*q-500,n=Math.ceil(HALF*2/q)+2,k=3,col=new T.Color();
  /* three points to every step of the land, so that the edge of the earth is soft; its height is the land's */
  const N=n*k+1;for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=x0+i*q/k,z=z0+j*q/k,d=shore(x,z),wet=1-soft(.2,2.4,d);P.push(x,W.terrainH(x,z)+.014,z);U.push(x/3.1,z/3.1);col.set('#a1937a').multiplyScalar(.50+.50*(1-wet));C.push(col.r,col.g,col.b);
   A.push(1-soft(.9,2.9,d+.9*Math.sin(x*1.9+z*.7)*Math.sin(z*1.6-x*.5)));if(i<N-1&&j<N-1&&d<4.2){const a=j*N+i;ix.push(a,a+N,a+1,a+1,a+N,a+N+1);}}
  const g=new T.BufferGeometry();for(const[name,l,s]of[['position',P,3],['uv',U,2],['color',C,3],['marshFade',A,1]])g.setAttribute(name,new T.Float32BufferAttribute(l,s));g.setIndex(ix);g.computeVertexNormals();g.computeBoundingSphere();
  const o=new T.Mesh(g,soil);o.name='Amberwood | wet earth';o.receiveShadow=true;o.userData.collisionIgnore=true;o.onBeforeRender=()=>{};group.add(o);}
 /* ---- lilies ---- */
 {let r=7;const die=()=>(r=(r*16807)%2147483647)/2147483647,pads=[],flowers=[],m4=new T.Matrix4(),e=new T.Euler(),t=new T.Quaternion(),col=new T.Color();
  for(const[x,z,n,wide]of LILIES)for(let i=0;i<n;i++){const a=die()*6.283,d=wide*Math.sqrt(die()),[X,Z]=out(x+Math.cos(a)*d,z+Math.sin(a)*d),s=.15+.17*die();if(deep(X,Z)<.12||pads.some(p=>Math.hypot(p[0]-X,p[1]-Z)<(p[2]+s)*.86))continue;pads.push([X,Z,s,die()*6.283,.82+.34*die()]);if(i%4===1)flowers.push([X+s*.4,Z+s*.3,die()*6.283]);}
  const list=(g,m,rows,name,set)=>{const o=new T.InstancedMesh(g,m,rows.length);rows.forEach((p,i)=>set(o,p,i));o.computeBoundingSphere();o.name=name;o.receiveShadow=true;o.userData.collisionIgnore=true;o.onBeforeRender=()=>{};group.add(o);return o;};
  list(lilyPadGeometry(T,1),new T.MeshStandardMaterial({name:'Amberwood | lily pads',color:0x4f7038,vertexColors:true,roughness:.5,side:T.DoubleSide}),pads,'Amberwood | lily pads',(o,p,i)=>{o.setMatrixAt(i,m4.compose(new T.Vector3(p[0],LEVEL+.016,p[1]),t.setFromEuler(e.set(-Math.PI/2,0,p[3])),new T.Vector3(p[2],p[2],p[2])));o.setColorAt(i,col.setScalar(p[4]));});
  list(lilyFlowerGeometry(T,.10),new T.MeshStandardMaterial({name:'Amberwood | lily flowers',vertexColors:true,roughness:.6,side:T.DoubleSide}),flowers,'Amberwood | lily flowers',(o,p,i)=>o.setMatrixAt(i,m4.compose(new T.Vector3(p[0],LEVEL+.05,p[1]),t.setFromEuler(e.set(0,p[2],0)),new T.Vector3(1,1,1))));}
 if(W.ranchBuilderArt){const o=footing(T,W.ranchBuilderArt.materials.stone,7.74,5.74,LEVEL-floor-.75,1.1,1.81,LEVEL-floor);o.position.set(MILL.x,floor,MILL.z);o.rotation.y=MILL.yaw;group.add(o);}
 G.scene.add(group);
 /** how deep the water is at a place, for whoever swims, wades or drinks there */
 const waterAt=(x,z)=>{if(x<BOUNDS.minX||x>BOUNDS.maxX||z<BOUNDS.minZ||z>BOUNDS.maxZ||shore(x,z)>1.8)return null;const g=W.groundH(x,z),d=LEVEL-g;return d>.02&&g<W.terrainH(x,z)+.3?{depth:d,surface:LEVEL}:null;};
 return {group,level:LEVEL,shore,waterAt,update(){}};
}
