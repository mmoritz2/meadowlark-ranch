// Original painted pond turtle, about thirty centimetres long: a low domed
// carapace with raised scutes and a flared rim, plastron, striped neck and
// webbed feet. One merged vertex-coloured mesh per colouring, shared by all.
const TAU=Math.PI*2,mix=(a,b,t)=>a+(b-a)*t,clamp=v=>Math.max(0,Math.min(1,v));
const LIVE={shell:[.105,.115,.058],scute:[.060,.070,.036],rim:[.33,.12,.045],skin:[.085,.095,.052],stripe:[.55,.43,.10],belly:[.50,.40,.16],eye:[.012,.012,.012]};
const GOLD={shell:[.78,.46,.085],scute:[.50,.26,.045],rim:[.92,.66,.20],skin:[.44,.30,.10],stripe:[.95,.75,.30],belly:[.86,.66,.28],eye:[.02,.012,.006]};
export function buildPondTurtle(T,{golden=false}={}){
 const c=golden?GOLD:LIVE,P=[],C=[],I=[];
 const grid=(nu,nv,at)=>{const b=P.length/3;for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){const q=at(i/nu,j/nv);P.push(q[0],q[1],q[2]);C.push(...q[3]);}
  for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=b+i*(nv+1)+j;I.push(a,a+nv+1,a+1,a+1,a+nv+1,a+nv+2);}};
 // Carapace: u from crown to rim, v around. Five vertebral, eight costal fields.
 grid(12,40,(u,v)=>{const a=v*TAU,s=Math.sin(u*Math.PI*.5),x=Math.sin(a)*s,z=Math.cos(a)*s,rim=clamp((u-.84)/.16);
  const rows=Math.abs(x)<.36?Math.abs(((z+1)*2.5)%1-.5):Math.abs(((z+1.2)*2)%1-.5),side=Math.abs(Math.abs(x)-.36),seam=Math.min((.5-rows)*.55,side*1.5),groove=u<.84?clamp(1-seam/.045):clamp(1-Math.abs(((v*24)%1)-.5+.5)/.12);
  const lift=.083*Math.sqrt(Math.max(0,1-Math.pow(s,2.5)))+.006*(1-groove)*(1-rim);
  const tone=mix(1,1.55,clamp(seam*2.4))*(1-.25*rim);
  const col=u>.86?c.rim.map((k,i)=>mix(k,c.scute[i],groove)):c.shell.map((k,i)=>mix(k*tone,c.scute[i],groove));
  return[x*(.112+.012*rim),.046+lift+.004*rim,z*(.150+.014*rim),col];});
 grid(4,28,(u,v)=>{const a=-v*TAU,r=1-u;return[Math.sin(a)*r*.116,.046-.022*Math.sqrt(1-r*r*.96),Math.cos(a)*r*.155,c.belly];});
 const limb=(points,radii,color,stripes=0)=>grid(points.length-1,10,(u,v)=>{const k=Math.min(points.length-1,Math.round(u*(points.length-1))),p=points[k],q=points[Math.min(points.length-1,k+1)],o=points[Math.max(0,k-1)],a=-v*TAU;
  const d=[q[0]-o[0],q[1]-o[1],q[2]-o[2]],l=Math.hypot(...d)||1,h=Math.hypot(d[0],d[2])||1,sx=d[2]/h,sz=-d[0]/h,ux=-d[1]*d[0]/(l*h),uy=h/l,uz=-d[1]*d[2]/(l*h),[rw,rh]=radii[k];
  const w=Math.cos(a)*rw,t=Math.sin(a)*rh,line=stripes&&Math.abs(Math.sin(a*stripes))>.90?1:0;
  return[p[0]+sx*w+ux*t,p[1]+uy*t,p[2]+sz*w+uz*t,color.map((x,i)=>mix(x,c.stripe[i],line))];});
 limb([[0,.050,.120],[0,.054,.150],[0,.064,.176],[0,.072,.196],[0,.073,.214],[0,.069,.230],[0,.064,.239]],[[.026,.020],[.023,.019],[.020,.018],[.024,.020],[.023,.018],[.014,.011],[.001,.001]],c.skin,3);
 for(const s of[-1,1]){
  limb([[s*.074,.040,.092],[s*.110,.030,.112],[s*.136,.014,.128],[s*.158,.007,.142],[s*.170,.005,.150]],[[.022,.015],[.021,.013],[.020,.009],[.024,.004],[.002,.001]],c.skin,2);
  limb([[s*.070,.038,-.096],[s*.102,.026,-.124],[s*.120,.012,-.148],[s*.132,.006,-.168],[s*.136,.004,-.178]],[[.024,.016],[.022,.013],[.020,.008],[.025,.004],[.002,.001]],c.skin,2);
  limb([[s*.0165,.079,.206],[s*.0205,.080,.209],[s*.0235,.080,.211]],[[.0055,.0055],[.0050,.0050],[.0004,.0004]],c.eye);
 }
 limb([[0,.034,-.140],[0,.024,-.172],[0,.014,-.198],[0,.010,-.214]],[[.011,.009],[.007,.006],[.004,.003],[.0004,.0004]],c.skin);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals();
 // Weld the lighting across each closed ring's seam.
 const n=g.attributes.normal,seen=new Map();for(let i=0;i<n.count;i++){const k=P.slice(i*3,i*3+3).map(v=>Math.round(v*2e4)).join();const e=seen.get(k)||[0,0,0,[]];e[0]+=n.getX(i);e[1]+=n.getY(i);e[2]+=n.getZ(i);e[3].push(i);seen.set(k,e);}
 for(const e of seen.values()){const l=Math.hypot(e[0],e[1],e[2])||1;for(const i of e[3])n.setXYZ(i,e[0]/l,e[1]/l,e[2]/l);}
 g.computeBoundingSphere();return g;
}
const shared=new Map();
export function dressTurtle(T,group,golden,scale=1){
 const ambient=Math.random;let id=.271;Math.random=()=>(id=(id+.6180339887)%1);
 try{
  if(!shared.has(golden))shared.set(golden,{geometry:buildPondTurtle(T,{golden}),material:new T.MeshPhysicalMaterial({name:golden?'Golden turtle':'Painted turtle',vertexColors:true,roughness:golden?.34:.52,metalness:golden?.35:0,clearcoat:.45,clearcoatRoughness:.35})});
  const s=shared.get(golden),mesh=new T.Mesh(s.geometry,s.material);mesh.castShadow=true;mesh.receiveShadow=true;mesh.scale.setScalar(scale);mesh.name=golden?'Golden pond turtle':'Pond turtle';
  group.clear();group.add(mesh);return mesh;
 }finally{Math.random=ambient;}
}
