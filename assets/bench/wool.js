/* A handful of raw wool: soft uneven lumps covered with painted curls, and sheets of loose wisps through them, so that the edge is a
   cloud and no line. One picture for both: curls lying close together on its left half, wisps that fly apart on its right half.
   Hangs on the rails of the pasture (features/bench.js) and lies in the baskets at Bo's bench (bench/shed.js). */
const dice=seed=>{let n=seed*7919%2147483647||1;return()=>(n=n*16807%2147483647)/2147483647;};
let cloth=null;
export function woolMaterial(T,name='Raw wool'){
 if(!cloth){const H=256,c=document.createElement('canvas');c.width=H*2;c.height=H;const g=c.getContext('2d'),r=dice(5);g.lineCap='round';
  const curl=(x,y,dir,long,wide,turns,ink,line)=>{g.strokeStyle=ink;g.lineWidth=line;g.beginPath();const a=Math.cos(dir),b=Math.sin(dir),start=r()*6.3;for(let i=0;i<=22;i++){const f=i/22,w=start+f*turns*6.283,k=wide*(.5+.6*f),u=long*f+Math.cos(w)*k,v=Math.sin(w)*k;g[i?'lineTo':'moveTo'](x+a*u-b*v,y+b*u+a*v);}g.stroke();};
  g.fillStyle='#d9ceb4';g.fillRect(0,0,H,H);g.save();g.beginPath();g.rect(0,0,H,H);g.clip();
  for(let i=0;i<620;i++){const k=i/620,l=Math.round(200+55*Math.min(1,k*.80+r()*.28)),x=r()*H,y=r()*H,q=[r()*6.3,12+r()*16,2.2+r()*3.4,1+r()*1.5,`rgb(${l},${Math.round(l*.965)},${Math.round(l*.875)})`,1.6+r()*2.4];for(const dx of[-H,0,H])for(const dy of[-H,0,H])if(x+dx>-30&&x+dx<H+30&&y+dy>-30&&y+dy<H+30){const keep=q.slice();curl(x+dx,y+dy,...keep);}}g.restore();
  for(let i=0;i<420;i++){const t=r()*6.283,R=H*.30*Math.pow(r(),.8),l=Math.round(214+41*r());curl(H*1.5+Math.cos(t)*R,H*.5+Math.sin(t)*R,t+(r()-.5)*1.5,H*(.05+.11*r()),2+r()*4,.8+r()*1.6,`rgb(${l},${Math.round(l*.972)},${Math.round(l*.90)})`,1.3+r()*1.7);}
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;cloth={map};}
 const m=new T.MeshStandardMaterial({name,map:cloth.map,bumpMap:cloth.map,bumpScale:.9,color:'#fbf0da',roughness:1,alphaTest:.34,emissive:'#b9a888',emissiveIntensity:.10});return m;
}
export function woolShape(T,{lumps=4,wisps=60,seed=3,hang=1}={}){
 const r=dice(seed),P=[],N=[],U=[],X=[],heart=[[0,.020,0,.056,1.5,.82,1.05],[-.068,.008,.010,.043,1.25,.85,1.1],[.072,.006,-.008,.041,1.3,.8,1.1],[.012,-.042*hang,.044,.032,1.5,1.35,.75]].slice(0,lumps);
 const bump=(a,b,c)=>1+.10*Math.sin(a*93+b*41+seed)*Math.sin(b*77+c*52)+.07*Math.sin(c*121+a*63);
 for(const [x,y,z,R,sx,sy,sz]of heart){const g=new T.SphereGeometry(R,12,9),p=g.attributes.position,t=g.attributes.uv,at=P.length/3,u0=r();
  for(let i=0;i<p.count;i++){const a=p.getX(i),b=p.getY(i),c=p.getZ(i),k=bump(a,b,c);p.setXYZ(i,a*k*sx,b*k*sy,c*k*sz);}g.computeVertexNormals();const q=g.attributes.normal;
  // the curls lie on it as one looks at it from above and from the side: no seam may run into the right half of the picture
  for(let i=0;i<p.count;i++){P.push(x+p.getX(i),y+p.getY(i),z+p.getZ(i));N.push(q.getX(i),q.getY(i),q.getZ(i));U.push(.008+.484*Math.abs((t.getX(i)*2+u0*2)%2-1),.02+.96*t.getY(i));}for(const i of g.index.array)X.push(at+i);g.dispose();}
 // wisps stand all over the lumps like the leaves of a bush, each lit like the spot it grows from, from both sides alike
 const d=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),o=new T.Vector3(),v=new T.Vector3();
 for(let j=0;j<wisps;j++){const [x,y,z,R,sx,sy,sz]=heart[j%heart.length],i=Math.floor(j/heart.length),each=Math.ceil(wisps/heart.length),t=i*2.39996+j%heart.length+r()*.5,h=1-2*((i+.5)/each),s=Math.sqrt(1-h*h);d.set(Math.cos(t)*s,h,Math.sin(t)*s);o.set(x+d.x*R*sx*1.03,y+d.y*R*sy*1.03,z+d.z*R*sz*1.03);
  a.set(r()-.5,r()-.5,r()-.5).cross(d).normalize();b.crossVectors(d,a).normalize().lerp(d,j%3?.10+.24*r():.35+.40*r()).normalize();const w=.028+.016*r(),k=.026+.018*r(),at=P.length/3;
  for(const side of[0,1])for(const [p,q]of[[-1,-1],[1,-1],[1,1],[-1,1]]){v.copy(o).addScaledVector(a,p*w).addScaledVector(b,q*k);P.push(v.x,v.y-.004*hang*(q+1),v.z);N.push(d.x*.85,d.y*.85+.35,d.z*.85);U.push(.5+.5*(p*.47+.5),q*.47+.5);}
  X.push(at,at+1,at+2,at,at+2,at+3,at+4,at+6,at+5,at+4,at+7,at+6);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(X);g.normalizeNormals();g.computeBoundingSphere();return g;
}
