/* A unicorn's horn: one tapered shaft of twisted ivory, like a narwhal's tusk. Two ridges wind up it,
 * their grooves hold old amber, and it leaves the forehead through a low collar of skin instead of
 * starting at a hard ring. One mesh, one draw call; the base sits at the origin and the tip up +y. */
export function createUnicornHorn(THREE,{length,radius,tint}={}){
 const rings=64,around=16,turns=5.2,pos=[],col=[],idx=[],c=new THREE.Color();
 const ivory=new THREE.Color('#e9dcc2'),amber=new THREE.Color('#8a6440'),tip=new THREE.Color('#f6efe2'),skin=new THREE.Color('#8f7f74');
 if(tint){const t=new THREE.Color(tint);ivory.lerp(t,.30);tip.lerp(t,.22);amber.lerp(t,.12);}
 for(let i=0;i<=rings;i++){
  const u=i/rings,t=Math.pow(u,.92),taper=Math.pow(1-t,.80)*.985+.015,twist=t*turns*Math.PI*2*(1+.18*t);
  const bend=.045*length*t*t,collar=Math.exp(-t*length/(radius*.55));
  for(let j=0;j<=around;j++){
   const a=j/around*Math.PI*2,s=Math.sin(a*1-twist),ridge=Math.pow(.5+.5*Math.sin((a-twist)*2),1.7);
   const r=radius*(taper*(.80+.25*ridge*(1-t*.35)+.035*s)+collar*.55);
   pos.push(Math.cos(a)*r,t*length-.012*length,Math.sin(a)*r-bend);
   c.copy(amber).lerp(ivory,.18+.82*Math.min(1,ridge*1.35)).lerp(tip,t*t*.75).lerp(skin,Math.min(1,collar*1.15));
   c.multiplyScalar(.93+.07*Math.sin(t*61+a*3));col.push(c.r,c.g,c.b);
  }
 }
 const n=around+1;for(let i=0;i<rings;i++)for(let j=0;j<around;j++){const a=i*n+j,b=a+n;idx.push(a,b,a+1,a+1,b,b+1);}
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geometry.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
 geometry.setIndex(idx);geometry.computeVertexNormals();
 // Close the seam: the first and last column are the same line of the horn.
 const N=geometry.attributes.normal,v=new THREE.Vector3(),w=new THREE.Vector3();
 for(let i=0;i<=rings;i++){const a=i*n,b=a+around;v.fromBufferAttribute(N,a).add(w.fromBufferAttribute(N,b)).normalize();N.setXYZ(a,v.x,v.y,v.z);N.setXYZ(b,v.x,v.y,v.z);}
 const material=new THREE.MeshPhysicalMaterial({name:'UnicornHorn',vertexColors:true,roughness:.34,metalness:0,clearcoat:.45,clearcoatRoughness:.22,envMapIntensity:.9});
 const mesh=new THREE.Mesh(geometry,material);mesh.castShadow=mesh.receiveShadow=true;
 return {mesh,geometry,material};
}
