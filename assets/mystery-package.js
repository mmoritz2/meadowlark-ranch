/* The daily mystery package: a parcel somebody wrapped by hand. Paper with small golden horseshoes,
   folded over at two ends, a satin ribbon both ways round, a bow with four loops and two falling
   ends, and a tag on a string. Three draw calls, two small painted textures, about 5000 triangles. */
import {mergeGeometries} from './vendor/three/examples/jsm/utils/BufferGeometryUtils.js';
export const PACKAGE_SIZE=[.84,.60,.74];
export function createMysteryPackage(T,{size=PACKAGE_SIZE,paper='#8f1a28',ribbon='#e0ae4a'}={}){
 const [W,H,D]=size,V=(x,y,z)=>new T.Vector3(x,y,z),hash=n=>{const s=Math.sin(n*127.1)*43758.5453;return s-Math.floor(s);};
 const picture=(w,h,draw,colour=true)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;if(colour)t.colorSpace=T.SRGBColorSpace;return t;};
 // One tile of paper is 36 cm wide: horseshoes and dots in gold print, set like bricks.
 const TILE=.36;
 const shoe=(c,x,y,r,turn)=>{c.save();c.translate(x,y);c.rotate(turn);c.lineWidth=r*.42;c.lineCap='butt';c.beginPath();c.ellipse(0,0,r*.86,r,0,Math.PI*.68,Math.PI*2.32);c.stroke();c.fillStyle=paper;for(let i=0;i<6;i++){const a=Math.PI*(.86+i*.256);c.beginPath();c.arc(Math.cos(a)*r*.86,Math.sin(a)*r,r*.075,0,7);c.fill();}c.restore();};
 const print=(c,w,back,ink)=>{c.fillStyle=back;c.fillRect(0,0,w,w);for(let row=0;row<4;row++)for(let col=-1;col<4;col++){const x=(col+.5+(row%2)*.5)*w/3,y=(row+.5)*w/4,turn=(hash(row*7+((col+3)%3))-.5)*.5;c.strokeStyle=ink;shoe(c,x,y,w*.043,turn);c.fillStyle=ink;c.beginPath();c.arc(x+w/6,y,w*.0095,0,7);c.fill();}};
 const paperTex=picture(512,512,(c,w)=>{print(c,w,paper,'#d9a94e');
  for(let i=0;i<900;i++){c.globalAlpha=.05;c.strokeStyle=i%2?'#fff':'#000';c.beginPath();const x=hash(i)*w,y=hash(i+.3)*w,a=hash(i+.6)*7;c.moveTo(x,y);c.lineTo(x+Math.cos(a)*9,y+Math.sin(a)*9);c.stroke();}c.globalAlpha=1;});
 // Gold print shines, paper does not.
 const paperRough=picture(256,256,(c,w)=>print(c,w,'#c4c4c4','#5c5c5c'),false);
 // Ribbon: u runs across it. Woven edges, fine ribs, a soft light band.
 const ribbonTex=picture(128,128,(c,w,h)=>{const g=c.createLinearGradient(0,0,w,0);for(const [at,l]of[[0,.60],[.05,.98],[.09,.70],[.13,.90],[.5,1],[.87,.90],[.91,.70],[.95,.98],[1,.60]]){const v=Math.round(255*l);g.addColorStop(at,`rgb(${v},${v},${v})`);}c.fillStyle=g;c.fillRect(0,0,w,h);for(let y=0;y<h;y+=4){c.globalAlpha=.07;c.fillStyle='#3a2200';c.fillRect(0,y,w,1.6);}c.globalAlpha=1;});
 const tagTex=picture(256,160,(c,w,h)=>{c.fillStyle='#d8bd8d';c.fillRect(0,0,w,h);for(let i=0;i<700;i++){c.globalAlpha=.10;c.fillStyle=i%3?'#8a6a3c':'#fff4d8';c.fillRect(hash(i+.1)*w,hash(i+.2)*h,1+hash(i+.5)*5,1);}c.globalAlpha=1;
  c.strokeStyle='#6b3f22';c.lineWidth=2;c.strokeRect(9,9,w-18,h-18);c.lineCap='round';c.lineWidth=11;c.beginPath();c.ellipse(166,76,34,38,0,Math.PI*.68,Math.PI*2.32);c.stroke();c.lineWidth=4;for(const [x,y,l]of[[44,58,62],[44,82,50],[44,106,66]]){c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+l*.3,y-9,x+l*.6,y+9,x+l,y-2);c.stroke();}});
 const wrap=new T.MeshStandardMaterial({name:'Mystery package | printed paper',map:paperTex,roughnessMap:paperRough,roughness:1,metalness:0,side:T.DoubleSide,shadowSide:T.FrontSide,envMapIntensity:.7});
 const satin=new T.MeshStandardMaterial({name:'Mystery package | satin ribbon',map:ribbonTex,color:ribbon,roughness:.36,metalness:.18,side:T.DoubleSide,envMapIntensity:.85});
 const card=new T.MeshStandardMaterial({name:'Mystery package | tag',map:tagTex,roughness:.92,side:T.DoubleSide,envMapIntensity:.6});
 const parts={wrap:[],satin:[],card:[]},put=(kind,g)=>{if(g.index){const f=g.toNonIndexed();g.dispose();g=f;}for(const k of Object.keys(g.attributes))if(!['position','normal','uv'].includes(k))g.deleteAttribute(k);parts[kind].push(g);};

 // ---- the box: round edges, and paper that does not lie quite flat
 {const R=.024,n=16,g=new T.BoxGeometry(W,H,D,n,n,n),p=g.attributes.position,N=g.attributes.normal,uv=g.attributes.uv,q=V(),c=V();
  // three rows of points on each round edge, the rest spread over the flat part
  const rows=(x,h)=>{const i=Math.round((x/h+1)/2*n),k=Math.min(i,n-i),s=i<n/2?-1:1;return k<3?s*(h-R*[0,.42,1][k]):(i-n/2)/(n/2-2)*(h-R);};
  for(let i=0;i<p.count;i++){const nx=N.getX(i),ny=N.getY(i),nz=N.getZ(i);q.set(rows(p.getX(i),W/2),rows(p.getY(i),H/2),rows(p.getZ(i),D/2));
   uv.setXY(i,(nx?q.z*Math.sign(nx):q.x)/TILE,(ny?-q.z:q.y)/TILE);
   c.set(Math.max(-W/2+R,Math.min(W/2-R,q.x)),Math.max(-H/2+R,Math.min(H/2-R,q.y)),Math.max(-D/2+R,Math.min(D/2-R,q.z)));q.sub(c).normalize();N.setXYZ(i,q.x,q.y,q.z);
   // a little crumple, by place and along the round normal, so both sides of an edge move together
   const w=q.y<-.5?0:.0011*(Math.sin(c.x*31+c.y*17)+Math.sin(c.z*27-c.y*23+1.3)+Math.sin((c.x+c.z)*41+.6)*.6);
   p.setXYZ(i,c.x+q.x*(R+w),c.y+q.y*(R+w)+H/2,c.z+q.z*(R+w));}
  // light runs round the edges: normals summed over all points at one place
  const flat=N.clone();g.computeVertexNormals();const M=g.attributes.normal,sum=new Map(),key=i=>`${Math.round(p.getX(i)*2e3)},${Math.round(p.getY(i)*2e3)},${Math.round(p.getZ(i)*2e3)}`;
  for(let i=0;i<p.count;i++){const k=key(i),s=sum.get(k)||V();s.x+=M.getX(i);s.y+=M.getY(i);s.z+=M.getZ(i);sum.set(k,s);}
  for(let i=0;i<p.count;i++){q.copy(sum.get(key(i))).normalize();q.x+=flat.getX(i);q.y+=flat.getY(i);q.z+=flat.getZ(i);q.normalize();M.setXYZ(i,q.x,q.y,q.z);}put('wrap',g);
 }
 // ---- the folded ends: sides first, then the flap from above and the one from below over it
 for(const s of[-1,1]){const flap=(pts,off,shade)=>{const sh=new T.Shape(pts.map(a=>new T.Vector2(...a))),g=new T.ExtrudeGeometry(sh,{depth:.0018,bevelEnabled:true,bevelThickness:.0010,bevelSize:.0010,bevelSegments:1,curveSegments:1}),u=g.attributes.uv;for(let i=0;i<u.count;i++)i>=g.groups[1].start?u.setXY(i,.25,.875):u.setXY(i,u.getX(i)/TILE+shade,u.getY(i)/TILE+shade*.7);
   if(s<0)g.rotateY(Math.PI);g.translate(0,0,s*(D/2+off));put('wrap',g);};
  const w=W/2-.020,e=.022;
  flap([[-w,H-e],[w,H-e],[w-H*.40,H*.44],[-w+H*.40,H*.44]],.0016,.21);
  flap([[-w,e],[w,e],[w-H*.44,H*.56],[-w+H*.44,H*.56]],.0044,.47);
 }
 // ---- ribbon: a strip along a line; `side` is the direction across it, `wide` its width on the way
 function strip(points,side,{wide=()=>.10,dome=()=>.004,steps=40,closed=false,notch=0,across=6}={}){
  const line=new T.CatmullRomCurve3(points.map(a=>V(...a)),closed,'centripetal'),P=[],U=[],I=[],at=V(),tan=V(),up=V(),across3=V(),len=line.getLength();
  for(let i=0;i<=steps;i++){const t=i/steps;line.getPointAt(t,at);line.getTangentAt(t,tan);across3.copy(typeof side==='function'?side(t):side).addScaledVector(tan,-tan.dot(across3)).normalize();up.crossVectors(across3,tan).normalize();
   const w=wide(t)/2,d=dome(t);
   for(let j=0;j<=across;j++){const u=j/across*2-1,lift=d*(1-u*u),back=i===steps?notch*(1-Math.abs(u)):0;
    P.push(at.x+across3.x*u*w+up.x*lift-tan.x*back,at.y+across3.y*u*w+up.y*lift-tan.y*back,at.z+across3.z*u*w+up.z*lift-tan.z*back);U.push(j/across,t*len/.10);}}
  for(let i=0;i<steps;i++)for(let j=0;j<across;j++){const a=i*(across+1)+j,b=a+across+1;I.push(a,a+1,b,b,a+1,b+1);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();put('satin',g);
 }
 const around=(a,off)=>{const r=.03,x=a/2+off,y0=-.002,y1=H+off,out=[];const arc=(cx,cy,f)=>{for(let i=0;i<=4;i++){const t=f+i/4*Math.PI/2;out.push([cx+Math.cos(t)*r,cy+Math.sin(t)*r]);}};
  out.push([0,y0]);for(const k of[.25,.5,.75])out.push([(x-r)*k,y0]);arc(x-r,y0+r,-Math.PI/2);for(const k of[.25,.5,.75])out.push([x,y0+r+(y1-y0-2*r)*k]);arc(x-r,y1-r,0);for(const k of[.7,.35,0,-.35,-.7])out.push([(x-r)*k,y1]);arc(-x+r,y1-r,Math.PI/2);for(const k of[.75,.5,.25])out.push([-x,y0+r+(y1-y0-2*r)*k]);arc(-x+r,y0+r,Math.PI);for(const k of[.75,.5,.25])out.push([-(x-r)*k,y0]);return out;};
 strip(around(W,.0055).map(([x,y])=>[x,y,0]),V(0,0,1),{closed:true,steps:96,dome:()=>-.0035});
 strip(around(D,.0125).map(([z,y])=>[0,y,z]),V(-1,0,0),{closed:true,steps:96,dome:()=>-.0035});
 // ---- the bow
 const top=H+.017,gather=t=>.40+.60*Math.pow(Math.sin(Math.PI*Math.min(1,Math.max(0,t))),.55);
 const loop=(turn,reach,high,wide,lean)=>{const x=Math.cos(turn),z=Math.sin(turn),pts=[[0,.030],[.22,.55],[.58,.98],[.90,.86],[1,.50],[.86,.20],[.50,.09],[.18,.05],[0,.020]].map(([r,h])=>[x*r*reach-z*lean*r,top+h*high+.004,z*r*reach+x*lean*r]);
  strip(pts,V(-z,0,x),{wide:t=>wide*gather(t),dome:t=>.006+.020*(1-gather(t)),steps:36,across:8});};
 loop(.42,.320,.180,.128,.012);loop(.42+Math.PI,.320,.174,.128,-.012);
 loop(1.93,.235,.196,.112,.014);loop(1.93+Math.PI,.230,.190,.112,-.014);
 // two ends that lie over the lid, turn over the edge and fall with a wave
 const fall=(turn,edge,axis,drop,swing)=>{const x=Math.cos(turn),z=Math.sin(turn),reach=edge/Math.abs(axis==='x'?x:z),px=t=>x*reach*t,pz=t=>z*reach*t,o=.020,sx=axis==='x'?Math.sign(x)*o:0,sz=axis==='z'?Math.sign(z)*o:0;
  strip([[0,top+.022,0],[px(.30),top+.030,pz(.30)],[px(.60),top+.010,pz(.60)],[px(.86),top+.016,pz(.86)],[px(1)+sx*.6,H+.004,pz(1)+sz*.6],[px(1.02)+sx,H-.05,pz(1.02)+sz],[px(1.05)+sx*1.9,H-drop*.45,pz(1.05)+sz*1.9+(axis==='x'?swing:0)],[px(1.07)+sx*1.1+(axis==='z'?swing:0),H-drop*.78,pz(1.07)+sz*1.1],[px(1.10)+sx*1.8,H-drop,pz(1.10)+sz*1.8]],
   V(-z,0,x),{wide:t=>.088*(.45+.55*Math.min(1,t*5)),dome:t=>.004+.012*Math.max(0,1-t*6),steps:44,notch:.036});};
 fall(1.16,D/2,'z',.335,.020);fall(-.70,W/2,'x',.270,.018);
 // the knot: a band drawn tight over the middle, with folds
 {const pts=[];for(let i=0;i<12;i++){const a=i/12*Math.PI*2;pts.push([Math.cos(a)*.036*Math.cos(1.2),top+.030+Math.sin(a)*.031,Math.cos(a)*.036*Math.sin(1.2)]);}
  strip(pts,V(-Math.sin(1.2),0,Math.cos(1.2)),{closed:true,steps:28,wide:t=>.066+.010*Math.sin(t*Math.PI*6),dome:()=>.013,across:8});}
 // ---- the tag on its string
 {const g=new T.BoxGeometry(.17,.0022,.106,6,1,1),p=g.attributes.position,u=g.attributes.uv,n=g.attributes.normal;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);if(Math.abs(n.getY(i))<.5)u.setXY(i,.02,.02);else u.setXY(i,x/.17+.5,.5-z/.106);p.setY(i,p.getY(i)+.010*Math.pow(x/.085,2));}
  g.rotateY(.95);g.translate(-.215,top+.006,-.205);g.computeVertexNormals();put('card',g);
  const s=new T.TubeGeometry(new T.CatmullRomCurve3([V(-.01,top+.03,-.01),V(-.06,top+.045,-.05),V(-.12,top+.020,-.10),V(-.166,top+.018,-.136)]),14,.0032,5,false),q=s.attributes.uv;for(let i=0;i<q.count;i++)q.setXY(i,.02,.02);put('card',s);}
 const root=new T.Group();root.name='Mystery package';let triangles=0;
 for(const [k,m]of[['wrap',wrap],['satin',satin],['card',card]]){const g=mergeGeometries(parts[k],false);for(const p of parts[k])p.dispose();g.computeBoundingSphere();const mesh=new T.Mesh(g,m);mesh.name=m.name;mesh.castShadow=mesh.receiveShadow=true;root.add(mesh);triangles+=g.attributes.position.count/3;}
 root.userData.package={triangles,draws:3};
 // Opening: it ducks, hops, and bursts into scraps of paper and snippets of ribbon. The scraps use the
 // same two materials, so nothing new has to be compiled in the moment the child arrives.
 root.userData.open=()=>{
  const body=root.children.slice(),scraps=[];let age=0;
  for(const [m,count,wide,long]of[[wrap,54,.105,.090],[satin,40,.042,.200]]){
   const g=new T.BufferGeometry(),pos=new Float32Array(count*18),nor=new Float32Array(count*18),uv=new Float32Array(count*12),bits=[];
   for(let i=0;i<count;i++){const h=k=>hash(i*3.7+k+count),a=h(1)*Math.PI*2,out=.7+h(2)*2.6;uv.set([0,0,1,0,1,1,0,0,1,1,0,1].map((v,k)=>m===wrap?v*wide/TILE+h(k%2?3:4):v),i*12);
    bits.push({p:V((h(5)-.5)*W*.8,H*(.3+h(6)*.7),(h(7)-.5)*D*.8),v:V(Math.cos(a)*out,3.3+h(8)*3.4,Math.sin(a)*out),e:new T.Euler(h(9)*6,h(10)*6,h(11)*6),s:[(h(12)-.5)*14,(h(13)-.5)*9,(h(14)-.5)*14],live:1.75+h(15)*.85,w:wide*(.7+h(16)*.7),l:long*(.7+h(17)*.8)});}
   g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(nor,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));
   const mesh=new T.Mesh(g,m);mesh.name='Mystery package | scraps';mesh.frustumCulled=false;mesh.visible=false;root.add(mesh);scraps.push({mesh,bits,pos,nor});
  }
  const M=new T.Matrix4(),n=V(),q=V(),corner=[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]];
  return dt=>{age+=Math.min(dt,.05);
   const duck=Math.min(1,age/.16),hop=Math.max(0,Math.min(1,(age-.16)/.26)),gone=Math.max(0,Math.min(1,(age-.42)/.10)),t=age-.42;
   const y=1-.16*Math.sin(Math.PI*.5*duck)*(1-hop)+.13*Math.sin(Math.PI*hop),x=1+.07*duck*(1-hop)-.05*Math.sin(Math.PI*hop);
   for(const o of body){o.scale.set(x*(1+gone*.12),y*(1+gone*.12),x*(1+gone*.12));o.position.y=.20*Math.sin(Math.PI*.5*hop);o.visible=gone<1;}
   if(t>=0)for(const {mesh,bits,pos,nor}of scraps){mesh.visible=true;bits.forEach((b,i)=>{
     const drag=Math.exp(-dt*1.9);b.v.x*=drag;b.v.z*=drag;b.v.y=b.v.y*Math.exp(-dt*1.2)-6.2*dt;if(b.v.y<-1.15)b.v.y=-1.15;b.p.addScaledVector(b.v,dt);
     if(b.p.y<.03){b.p.y=.03;b.v.set(0,0,0);b.s=[0,0,0];}
     b.e.x+=b.s[0]*dt;b.e.y+=b.s[1]*dt;b.e.z+=b.s[2]*dt;M.makeRotationFromEuler(b.e);n.set(0,1,0).transformDirection(M);
     const k=Math.max(0,Math.min(1,(b.live-t)/.35))*Math.min(1,t/.06+.3);
     corner.forEach(([u,v],j)=>{q.set(u*b.w*.5*k,0,v*b.l*.5*k).applyMatrix4(M).add(b.p);pos.set([q.x,q.y,q.z],(i*6+j)*3);nor.set([n.x,n.y,n.z],(i*6+j)*3);});});
     mesh.geometry.attributes.position.needsUpdate=mesh.geometry.attributes.normal.needsUpdate=true;}
   return t<2.65;};
 };
 root.userData.dispose=()=>{root.traverse(o=>{if(o.isMesh)o.geometry.dispose();});for(const m of[wrap,satin,card])m.dispose();for(const t of[paperTex,paperRough,ribbonTex,tagTex])t.dispose();};
 return root;
}
/* Where it lies: the flattest free place within a few steps of the spot of the day. A parcel on a
   steep bank looks as if it slid away. `height` gives the ground, `free` says whether nothing stands there. */
export function flatPlace(x,z,height,free=()=>true,reach=14){
 let best=null;
 for(let ring=0;ring<=reach;ring+=2){const n=ring?Math.ceil(ring*2.2):1;
  for(let i=0;i<n;i++){const a=i/n*Math.PI*2+ring,px=x+Math.cos(a)*ring,pz=z+Math.sin(a)*ring;if(!free(px,pz))continue;
   const grade=Math.max(Math.hypot(height(px-.6,pz)-height(px+.6,pz),height(px,pz-.6)-height(px,pz+.6)),Math.hypot(height(px-.45,pz-.45)-height(px+.45,pz+.45),height(px-.45,pz+.45)-height(px+.45,pz-.45)))/1.2;
   if(grade<.07)return {x:px,z:pz,grade};if(!best||grade<best.grade-.01)best={x:px,z:pz,grade};}
 }
 return best||{x,z,grade:null};
}
