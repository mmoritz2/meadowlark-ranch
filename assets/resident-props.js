/* Hats, scarves and a badge for the residents: original geometry, fitted to each head as measured
   from the mesh. Every piece is one mesh; colour and contact shade live in the vertices, so felt,
   straw and wool share three tiny weave textures between the whole Basin. */
export function createResidentProps(THREE){
 const weaves=new Map(),geometries=new Map();
 const TAU=Math.PI*2,npc=a=>Math.atan2(Math.sin(a),Math.cos(a)),smooth=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
 /* Height fields turned into tileable normal maps. */
 function weave(kind){
  if(weaves.has(kind))return weaves.get(kind);
  const n=128,h=new Float32Array(n*n),noise=(x,y)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s);};
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   let v;
   if(kind==='straw'){const u=x/8,w=y/8,over=(Math.floor(u)+Math.floor(w))&1,a=u%1,b=w%1;v=over?Math.sin(a*Math.PI)*.8+.2*Math.sin(b*TAU*2):Math.sin(b*Math.PI)*.8+.2*Math.sin(a*TAU*2);v+=noise(Math.floor(u),Math.floor(w))*.3;}
   else if(kind==='knit'){const u=(x/16)%1,w=(y/10)%1;v=Math.abs(Math.sin(u*Math.PI))*.9+.45*Math.cos((w+Math.abs(u-.5)*1.1)*TAU);}
   else v=noise(x,y)*.6+noise(x>>1,y>>1)*.5+noise(x>>3,y>>3)*.3;
   h[y*n+x]=v;
  }
  const data=new Uint8Array(n*n*4),k=kind==='felt'?.35:1.1;
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const a=h[y*n+(x+1)%n]-h[y*n+(x+n-1)%n],b=h[(y+1)%n*n+x]-h[(y+n-1)%n*n+x],l=Math.hypot(a*k,b*k,1),i=(y*n+x)*4;data[i]=127.5-127.5*a*k/l;data[i+1]=127.5-127.5*b*k/l;data[i+2]=127.5+127.5/l;data[i+3]=255;}
  const t=new THREE.DataTexture(data,n,n);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;weaves.set(kind,t);return t;
 }
 const materials=new Map();
 function material(kind){
  if(!materials.has(kind)){const m=new THREE.MeshStandardMaterial({name:'Resident prop | '+kind,vertexColors:true,roughness:kind==='metal'?.32:.93,metalness:kind==='metal'?.85:0,side:THREE.DoubleSide,envMapIntensity:kind==='metal'?1.1:.7});
   if(kind!=='metal'){m.normalMap=weave(kind);m.normalScale.set(.8,.8);}materials.set(kind,m);}
  return materials.get(kind);
 }
 /* A lofted surface: rings of points around the head, each with its own shade. */
 function loft(rings,segments,tile=[10,1]){
  const p=[],c=[],uv=[],index=[],columns=segments+1;
  rings.forEach((ring,r)=>{for(let s=0;s<=segments;s++){const a=s/segments*TAU,q=ring.at(a);p.push(...q);const k=typeof ring.shade==='function'?ring.shade(a):ring.shade??1;c.push(ring.color.r*k,ring.color.g*k,ring.color.b*k);uv.push(s/segments*tile[0],(ring.v??r*.35)*tile[1]);}});
  for(let r=0;r<rings.length-1;r++)if(!rings[r].cut)for(let s=0;s<segments;s++){const a=r*columns+s,b=a+1,d=a+columns,e=d+1;index.push(a,b,d,b,e,d);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(index);g.computeVertexNormals();
  const n=g.attributes.normal;for(let r=0;r<rings.length;r++){const a=r*columns,b=a+segments,v=new THREE.Vector3(n.getX(a)+n.getX(b),n.getY(a)+n.getY(b),n.getZ(a)+n.getZ(b)).normalize();n.setXYZ(a,v.x,v.y,v.z);n.setXYZ(b,v.x,v.y,v.z);}
  g.computeBoundingSphere();return g;
 }
 /* Everything below works in the avatar's rest pose: metres, y up, facing +z. */
 function headFit(hat){const rx=(hat.x1-hat.x0)/2+.006,z1=hat.z1+.006,rz=Math.max(rx*1.2,Math.min(rx*1.3,(z1-hat.z0)/2+.004));return {rx:Math.max(.083,Math.min(.106,rx)),rz:Math.max(.104,Math.min(.126,rz)),x:(hat.x0+hat.x1)/2*.4,z:z1-Math.max(.104,Math.min(.126,rz)),top:hat.top};}
 function brimmed(fit,main,band){
  const {rx,rz,x,z,top}=fit,base=top-.080,rings=[],E=(a,r,y,lift=0)=>[x+Math.sin(a)*(rx+r),y+lift,z+Math.cos(a)*(rz+r)];
  const col=new THREE.Color(main),trim=new THREE.Color(band),curl=a=>Math.pow(Math.abs(Math.sin(a)),2.2),dip=a=>Math.pow(Math.abs(Math.cos(a)),3);
  const brim=(t,under)=>a=>{const r=.086*t*(1-.10*curl(a)),y=base+.004-under*.0035+t*t*(curl(a)*.048-dip(a)*.016);return E(a,r,y);};
  for(const [t,s] of [[.0,.55],[.35,.62],[.72,.68],[1,.74]])rings.push({at:brim(t,1),color:col,shade:s,v:t*2});       // underside, shaded by the brim
  for(const [t,s] of [[1.012,.95],[.8,1.04],[.5,1],[.2,.86],[.02,.66]])rings.push({at:brim(t,0),color:col,shade:s,v:4-t*2});
  rings.push({at:a=>E(a,.003,base+.006),color:trim,shade:.8,v:4.1},{at:a=>E(a,.0035,base+.018),color:trim,shade:1.1,v:4.5},{at:a=>E(a,.003,base+.031),color:trim,shade:.9,v:4.9});
  /* Two thumb dents squeeze the front of the crown; the back stays rounder and a little lower. */
  const crown=(k,y,s,v)=>rings.push({at:a=>{const u=smooth(.2,1,y/.09),dent=Math.exp(-Math.pow((Math.abs(npc(a))-.72)/.34,2)),front=Math.max(0,Math.cos(a)),back=Math.max(0,-Math.cos(a));
    return [x+Math.sin(a)*rx*k*(1-.20*u*dent),base+.028+y+u*(.010*front-.006*back),z+Math.cos(a)*rz*k*(1-.10*u*dent-.03*u*back)];},color:col,shade:a=>s*(1-.10*smooth(.2,1,y/.09)*Math.exp(-Math.pow((Math.abs(npc(a))-.72)/.3,2))),v});
  crown(1.0,.001,.7,5);crown(.985,.014,.93,5.5);crown(.955,.036,1,6.2);crown(.915,.058,1.02,7);crown(.865,.076,1.05,7.6);crown(.77,.086,1.06,8);
  /* The top folds down into a centre crease. */
  for(const [k,y,s] of [[.6,.082,.97],[.4,.070,.84],[.2,.060,.72],[.02,.057,.68]])rings.push({at:a=>[x+Math.sin(a)*rx*k*.9,base+.028+y+.013*Math.pow(Math.abs(Math.sin(a)),2)*(k>.3?1:.4)+.009*Math.cos(a)*k,z+Math.cos(a)*rz*k],color:col,shade:s,v:9+(1-k)});
  return loft(rings,40,[22,1.6]);
 }
 function flatCap(fit,main,band){
  const {rx,rz,x,z,top}=fit,base=top-.058,col=new THREE.Color(main),trim=new THREE.Color(band),rings=[];
  const ring=(k,y,s,v,c=col,peak=0)=>rings.push({at:a=>{const f=Math.pow(Math.max(0,Math.cos(a)),3);return [x+Math.sin(a)*(rx-.001)*k,base+y+f*(.006-.028*(k>1?1:0)*0)-peak*f*.022+.006*(1-f)*(k>1?1:0),z-.004+Math.cos(a)*(rz-.002)*k+peak*f*.062];},color:c,shade:s,v});
  ring(.985,-.012,.5,0,trim);ring(1.02,-.012,.62,.3,trim,1);ring(1.03,-.006,.95,.6,trim,1);ring(1.03,.004,.9,1,trim,.4);ring(1.075,.018,.95,1.5);ring(1.08,.032,1.02,2);ring(1.0,.052,1.05,2.6);ring(.8,.068,1.05,3.2);ring(.5,.077,1.03,4);ring(.2,.080,1,4.6);ring(.02,.081,.9,5);
  return loft(rings,36,[14,1.4]);
 }
 function beanie(fit,main,band){
  const {rx,rz,x,z,top}=fit,base=top-.092,col=new THREE.Color(main),trim=new THREE.Color(band),rings=[],X=Math.min(rx,.094),Z=Math.min(rz,.112);
  const ring=(k,y,s,v,c=col)=>rings.push({at:a=>{const b=Math.max(0,-Math.cos(a)),fold=c===col?.0022*Math.sin(a*5+v*1.3)+.0016*Math.sin(a*9+v*2):0;return [x+Math.sin(a)*(X+fold)*k,base+y-.016*b+.006*Math.max(0,Math.cos(a)),z-.003+Math.cos(a)*(Z+fold)*k];},color:c,shade:s,v});
  ring(.99,.002,.5,0,trim);ring(1.03,.001,.72,.4,trim);ring(1.055,.010,1,1,trim);ring(1.05,.027,1.02,2,trim);ring(1.015,.033,.68,2.4,trim);ring(1.01,.036,.8,2.7);ring(1.015,.050,1,3.4);ring(.965,.070,1.03,4.3);ring(.84,.088,1.05,5.2);ring(.62,.101,1.03,6.1);ring(.34,.109,.98,7);ring(.02,.111,.9,7.8);
  return loft(rings,40,[16,1]);
 }
 /* A wool scarf wound twice and tucked: two loose coils that never line up. */
 function scarf(at,main){
  const col=new THREE.Color(main),rings=[],n=8,[x,y,z,rx,rz]=at;
  const coil=(grow,lift,r,seed,start)=>{for(let i=0;i<=n;i++){const t=i/n*TAU;rings.push({cut:i===n,at:a=>{const f=Math.max(0,Math.cos(a)),fat=r*(1+.20*Math.sin(a*2+seed)+.10*Math.sin(a*5+seed*2)+.05*Math.sin(a*11+seed)),crease=1+.13*Math.sin(t*3+a*2+seed),out=Math.cos(t)*fat*.72*crease,up=Math.sin(t)*fat*1.25*crease;
   return [x+Math.sin(a)*(rx+grow+out),y+lift+up-f*(.014+grow*.9)+.007*Math.sin(a+seed),z+Math.cos(a)*(rz+grow+out)];},color:col,shade:a=>(.58+.42*(.5+.5*Math.sin(t+.4)))*(1+.10*Math.sin(t*3+a*2+seed)),v:start+i*.7});}};
  coil(-.004,.012,.017,.4,0);coil(.011,-.010,.019,2.6,7);
  return loft(rings,44,[20,1]);
 }
 function star(){
  const s=new THREE.Shape();for(let i=0;i<10;i++){const a=i/10*TAU+Math.PI/2,r=i&1?.0125:.028;s[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r);}s.closePath();
  const g=new THREE.ExtrudeGeometry(s,{depth:.0025,bevelEnabled:true,bevelThickness:.0018,bevelSize:.0018,bevelSegments:1});const n=g.attributes.position.count,c=new Float32Array(n*3),k=new THREE.Color('#c9a95a');for(let i=0;i<n;i++)k.toArray(c,i*3);g.setAttribute('color',new THREE.BufferAttribute(c,3));return g;
 }
 const cached=(key,make)=>{if(!geometries.has(key))geometries.set(key,make());return geometries.get(key);};
 /* Hang a rest-pose object on a bone without disturbing its place. */
 function hang(mesh,bone,source,name){
  const m=new THREE.Matrix4().copy(source.world.get(bone.name)).invert();const g=new THREE.Group();g.name=name;m.decompose(g.position,g.quaternion,g.scale);mesh.castShadow=true;mesh.receiveShadow=true;g.add(mesh);bone.add(g);return g;
 }
 function dress(cast,source,bones){
  const worn=[],slug=cast.avatar;
  if(cast.hat){const [kind,a,b]=cast.hat,fit=headFit(source.hat),make=kind==='flat'?flatCap:kind==='knit'?beanie:brimmed;
   const g=cached([slug,...cast.hat].join('|'),()=>make(fit,a,b));worn.push([hang(new THREE.Mesh(g,material(kind==='flat'?'felt':kind)),bones.Head,source,'Resident hat'),4]);}
  if(cast.neck){const w=source.world.get('Neck').elements,x=w[12],y=w[13],z=w[14];const g=cached([slug,'scarf',...cast.neck].join('|'),()=>scarf([x,y+.012,z+.022,.071,.078],cast.neck[0]));worn.push([hang(new THREE.Mesh(g,material('knit')),bones.Neck,source,'Resident scarf'),4]);}
  if(cast.badge){
   const p=source.mesh.geometry.attributes.position,n=source.mesh.geometry.attributes.normal;let best=-1,z=-9;const x0=.088,y0=source.world.get('Neck').elements[13]-.165;
   for(let i=0;i<p.count;i++)if(Math.hypot(p.getX(i)-x0,p.getY(i)-y0)<.03&&p.getZ(i)>z){z=p.getZ(i);best=i;}
   if(best>=0){const m=new THREE.Mesh(cached('star',star),material('metal'));m.position.set(p.getX(best),p.getY(best),z+.004);m.lookAt(m.position.x+n.getX(best),m.position.y+n.getY(best),m.position.z+n.getZ(best));worn.push([hang(m,bones.Spine2,source,'Resident badge'),1]);}
  }
  return {setDetail(level){for(const [g,until] of worn)g.visible=level<until;},dispose(){for(const [g] of worn)g.removeFromParent();}};
 }
 return {dress,material,dispose(){for(const g of geometries.values())g.dispose();for(const m of materials.values())m.dispose();for(const t of weaves.values())t.dispose();}};
}
