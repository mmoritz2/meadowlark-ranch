/* The dry river of Ochre Reach: one winding band of pale sand that lies on the land, soft at both banks, with the ripples the last water left behind.
   It used to be twenty-six flat boxes in a row, and their corners stood out like teeth. */
const smooth=(a,b,v)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t);};
const spin=(x,z)=>{const s=Math.sin(x*127.1+z*311.7)*43758.5453;return s-Math.floor(s);};
/** soft noise between 0 and 1 */
export function grain(x,z){const i=Math.floor(x),j=Math.floor(z),u=smooth(0,1,x-i),v=smooth(0,1,z-j);return (spin(i,j)*(1-u)+spin(i+1,j)*u)*(1-v)+(spin(i,j+1)*(1-u)+spin(i+1,j+1)*u)*v;}
/** the middle line, evenly spaced: rows of {x,z,nx,nz,s,half}; `points` are [x,z], `widths` one full width for each stretch between two of them */
export function washLine(points,widths,step=.8){
 const at=(k,c)=>points[Math.max(0,Math.min(points.length-1,k))][c],curve=(k,t,c)=>{const a=at(k-1,c),b=at(k,c),d=at(k+1,c),e=at(k+2,c);return .5*(2*b+(d-a)*t+(2*a-5*b+4*d-e)*t*t+(3*b-a-3*d+e)*t*t*t);};
 const rows=[];let s=0;
 for(let k=0;k<points.length-1;k++){const n=Math.max(2,Math.round(Math.hypot(at(k+1,0)-at(k,0),at(k+1,1)-at(k,1))/step));
  for(let i=0;i<n+(k===points.length-2?1:0);i++){const t=i/n,x=curve(k,t,0),z=curve(k,t,1),p=rows.at(-1);if(p)s+=Math.hypot(x-p.x,z-p.z);
   const w0=(widths[Math.max(0,k-1)]+widths[k])/2,w1=(widths[k]+widths[Math.min(widths.length-1,k+1)])/2;rows.push({x,z,s,half:(w0+(w1-w0)*smooth(0,1,t))/2});}}
 rows.forEach((r,i)=>{const a=rows[Math.max(0,i-1)],b=rows[Math.min(rows.length-1,i+1)],l=Math.hypot(b.x-a.x,b.z-a.z)||1;r.nx=-(b.z-a.z)/l;r.nz=(b.x-a.x)/l;});
 return rows;
}
const ACROSS=16;
/* the picture is the riding ring's, which repeats ten times within one: hence the small numbers in uv */
export function createDryWash({THREE,points,widths,ground,map=null,normalMap=null,lift=.035,sand='#d9bd90',damp='#b98a5e'}){
 const rows=washLine(points,widths),end=rows.at(-1).s,pos=[],uv=[],col=[],idx=[],A=new THREE.Color(sand),B=new THREE.Color(damp),c=new THREE.Color();
 rows.forEach((r,i)=>{for(let j=0;j<=ACROSS;j++){
  /* both banks wander by themselves; the last fifth of the way out the sand thins until the red dust shows through */
  const u=j/ACROSS*2-1,bank=1.08+.34*(grain(r.s*.17+(u<0?31:7),u<0?3.3:9.1)-.5)+.16*(grain(r.s*.9,u<0?1.2:5.4)-.5),d=u*r.half*bank*1.12,x=r.x+r.nx*d,z=r.z+r.nz*d;
  pos.push(x,ground(x,z)+lift,z);uv.push(x*.042,z*.042);
  const deep=1-smooth(.05,.72,Math.abs(u+.34*Math.sin(r.s*.11))),streak=grain(u*9+Math.sin(r.s*.11)*2,r.s*.23),patch=grain(x*.33,z*.33);
  c.copy(A).lerp(B,.10+.34*streak*(1-deep)+.22*patch).multiplyScalar(.86+.12*deep+.10*(streak-.5));
  const edge=1-smooth(.60+.22*grain(x*.8,z*.8),.99,Math.abs(u)),ends=smooth(0,7,r.s)*(1-smooth(end-7,end,r.s));
  col.push(c.r,c.g,c.b,edge*ends);
  if(i&&j){const q=i*(ACROSS+1)+j,p=q-ACROSS-1;idx.push(p-1,q-1,p,p,q-1,q);}
 }});
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('color',new THREE.Float32BufferAttribute(col,4));g.setIndex(idx);g.computeVertexNormals();
 /* the side that looks up must be the front */
 if(g.attributes.normal.getY((ACROSS+1)*8+8)<0){for(let i=0;i<idx.length;i+=3)[idx[i+1],idx[i+2]]=[idx[i+2],idx[i+1]];g.setIndex(idx);g.computeVertexNormals();}
 g.computeBoundingSphere();
 const m=new THREE.MeshStandardMaterial({map,normalMap,vertexColors:true,transparent:true,depthWrite:false,roughness:.97,metalness:0,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});if(normalMap)m.normalScale=new THREE.Vector2(.8,.8);
 const mesh=new THREE.Mesh(g,m);mesh.name='Ochre | dry wash';mesh.receiveShadow=true;mesh.castShadow=false;mesh.renderOrder=1;
 return mesh;
}
