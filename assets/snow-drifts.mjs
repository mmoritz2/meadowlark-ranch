// Wind-laid drifts: low asymmetric banks that follow the ground and thin out to
// nothing at the rim, so snow gathers on the field instead of lying on it as
// white discs. One conformed mesh, one draw; texture ids are kept off the seeded
// stream that places the rest of the world.
export function createSnowDrifts({THREE,rows,heightAt,map=null,around=18,rings=5}){
 const ambient=Math.random;let id=.137;Math.random=()=>(id=(id+.6180339887)%1);
 try{
  const P=[],C=[],U=[],I=[];
  for(const row of rows){
   const base=P.length/3,co=Math.cos(row.ry||0),si=Math.sin(row.ry||0),tone=row.tone??1;
   const add=(r,a)=>{
    const wobble=1+.16*Math.sin(a*2+row.x)+.11*Math.sin(a*3-row.z*1.7),lx=Math.cos(a)*r*row.sx*wobble,lz=Math.sin(a)*r*row.sz*wobble;
    // Steeper to leeward, a long tail upwind.
    const lee=lz/row.sz,crest=Math.max(0,1-r*r),lift=row.sy*crest*crest*(1+.42*lee*(1-r));
    const x=row.x+lx*co+lz*si,z=row.z-lx*si+lz*co;
    P.push(x,heightAt(x,z)+.015+lift,z);U.push(x/2.25,z/2.25);
    const cover=Math.min(1,Math.max(0,(1-r)*2.6));C.push(tone*1.72,tone*1.80,tone*1.92,cover*cover*(3-2*cover));};
   add(0,0);for(let k=1;k<=rings;k++)for(let j=0;j<around;j++)add(k/rings,j/around*Math.PI*2);
   for(let j=0;j<around;j++){const n=(j+1)%around;I.push(base,base+1+n,base+1+j);
    for(let k=0;k<rings-1;k++){const a=base+1+k*around+j,b=base+1+k*around+n,c=a+around,d=b+around;I.push(a,b,c,b,d,c);}}
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(P,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(C,4));geometry.setIndex(I);geometry.computeVertexNormals();geometry.computeBoundingSphere();
  const material=new THREE.MeshStandardMaterial({name:'Wind laid snow',map,vertexColors:true,transparent:true,depthWrite:false,roughness:.97,metalness:0,envMapIntensity:.5,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  const mesh=new THREE.Mesh(geometry,material);mesh.name='Wind laid snow drifts';mesh.receiveShadow=true;mesh.castShadow=false;mesh.renderOrder=-1;
  mesh.userData.collisionIgnore=true;return mesh;
 }finally{Math.random=ambient;}
}
