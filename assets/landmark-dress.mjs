// What the lookouts of Kestrel Basin are made of. One material and one draw call a landmark, as before, but every piece
// knows whether it is stone, timber, steel or water and wears a photographed surface at its true size.
// limestone: Poly Haven rock_boulder_dry, steel: rusty_metal_sheet, timber: weathered_brown_planks (all CC0).
export const DRESS=Object.freeze({profile:'landmark-dress-1',files:Object.freeze({stone:'./textures/landmarks/limestone_diff.webp',stoneLie:'./textures/landmarks/limestone_nor.webp',steel:'./textures/landmarks/steel_diff.webp',steelLie:'./textures/landmarks/steel_nor.webp'})});
export const PLAIN=0,STONE=1,WOOD=2,STEEL=3,WATER=4,PLATE=5;
const HUNDRED=new Map(Object.entries({'#8d8a80':STONE,'#6e6b62':STONE,'#a9a69a':STONE,'#6f7a52':STONE,'#9a958c':STONE,'#7a5c3c':WOOD,'#57422c':WOOD,'#efe9d6':WOOD,
 '#7c817d':STEEL,'#5e6461':STEEL,'#6b6f66':STEEL,'#c2c7c2':STEEL,'#8b3f33':STEEL,'#b8563f':STEEL,'#a4763a':STEEL,'#aab3ac':PLATE,'#8f9894':PLATE,'#22343a':WATER}));
export const surfaceOf=hex=>HUNDRED.get(hex)||PLAIN;
const SCALE={[PLAIN]:1,[STONE]:1/1.8,[WOOD]:1/1.8,[STEEL]:1/1.6,[WATER]:1,[PLATE]:1};
const fract=v=>v-Math.floor(v),chance=(a,b=0)=>fract(Math.sin(a*127.1+b*311.7+9.7)*43758.5453),BOARDS=13;

/** Lays one piece on its surface, triangle by triangle, in metres. position and normal: the bare shape; scale: how large it
 * is built; at: which piece it is. Appends one kind and one place in the photograph for every corner. */
export function layPiece(out,{kind,position,normal,count,scale,min,max,round=false,at=0}){
 const size=scale.map((s,i)=>s*(max[i]-min[i])),mid=scale.map((s,i)=>s*(max[i]+min[i])/2),s=SCALE[kind],shift=kind===PLATE||kind===WATER?0:chance(at,3)*7,board=Math.floor(chance(at,5)*BOARDS)+.5;
 for(let i=0;i<count;i+=3){
  const P=[0,1,2].map(j=>[0,1,2].map(k=>position[(i+j)*3+k]*scale[k]-mid[k])),face=[0,1,2].map(k=>normal[i*3+k]+normal[i*3+3+k]+normal[i*3+6+k]),l=Math.hypot(...face)||1,lie=face.map(v=>Math.abs(v)/l);
  let uv,wide;
  if(round&&lie[1]<.72){
   const r=Math.max(size[0],size[2])/2,turn=P.map(p=>Math.atan2(p[2],p[0]));for(const j of[1,2]){if(turn[j]-turn[0]>Math.PI)turn[j]-=Math.PI*2;if(turn[j]-turn[0]<-Math.PI)turn[j]+=Math.PI*2;}
   if(kind===PLATE)uv=P.map((p,j)=>[turn[j]*r,p[1]+size[1]/2]);
   // Round a post one board runs down the front and, mirrored, down the back: no seam.
   else if(kind===WOOD)uv=P.map((p,j)=>[p[1]*s+shift,(board+(Math.abs(((turn[j]/Math.PI+3)%2)-1)-.5)*.86)/BOARDS]);
   else uv=P.map((p,j)=>[p[1]*s+shift,turn[j]*r*s+shift*.37]);
  }else{
   const flat=lie[0]>lie[1]&&lie[0]>lie[2]?0:lie[1]>=lie[2]?1:2,rest=[0,1,2].filter(k=>k!==flat),long=size[rest[0]]>=size[rest[1]]?rest[0]:rest[1],cross=rest[0]===long?rest[1]:rest[0];wide=size[cross];
   if(kind===PLATE)uv=P.map(p=>[p[rest[0]],p[rest[1]]]);
   // One plank is cut from one board of the photograph (thirteen lie side by side in it), never across the gaps.
   else if(kind===WOOD&&wide<.34)uv=P.map(p=>[p[long]*s+shift,(board+p[cross]/Math.max(wide,.02)*.86)/BOARDS]);
   else uv=P.map(p=>[p[long]*s+shift,p[cross]*s+shift*.37]);
  }
  for(const q of uv){out.uv.push(q[0],q[1]);out.kind.push(kind);}
 }
 return out;
}
/** A quarried or gathered stone in a unit box: worn corners, a broken face here and there, no two of the set alike. */
export function stoneArrays(k,n=2){
 const P=[],side=(axis,sign)=>{const B=(axis+1)%3,C=(axis+2)%3,at=(i,j)=>{const q=[0,0,0];q[axis]=sign;q[B]=i/n*2-1;q[C]=j/n*2-1;return q;};
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){const a=at(i,j),b=at(i+1,j),c=at(i+1,j+1),d=at(i,j+1);if(sign>0)P.push(a,b,c,a,c,d);else P.push(a,c,b,a,d,c);}};
 for(let a=0;a<3;a++)for(const s of[-1,1])side(a,s);
 const cuts=[0,1,2].map(i=>{const v=[chance(k,i*3+1)-.5,chance(k,i*3+2)-.35,chance(k,i*3+3)-.5],l=Math.hypot(...v)||1;return{v:v.map(x=>x/l),d:.98+chance(k,i+40)*.24};});
 const shape=q=>{
  const e=7,l=(Math.abs(q[0])**e+Math.abs(q[1])**e+Math.abs(q[2])**e)**(1/e);let r=q.map(v=>v/l);
  const w=1+.10*Math.sin(q[0]*2.9+k*1.7+q[1]*1.3)*Math.cos(q[2]*2.3-k)+.055*Math.sin(q[1]*4.7+q[2]*3.1+k*2.9);r=r.map(v=>v*w*.955);
  for(const c of cuts){const over=r[0]*c.v[0]+r[1]*c.v[1]+r[2]*c.v[2]-c.d;if(over>0)r=r.map((v,i)=>v-c.v[i]*over);}
  return r.map(v=>Math.max(-.54,Math.min(.54,v/2)));
 };
 const V=P.map(shape),key=q=>q.map(v=>v.toFixed(4)).join(),sum=new Map(),faces=[];
 for(let i=0;i<V.length;i+=3){const[a,b,c]=[V[i],V[i+1],V[i+2]],u=b.map((v,j)=>v-a[j]),w=c.map((v,j)=>v-a[j]),f=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];faces.push(f);for(let j=0;j<3;j++){const m=sum.get(key(V[i+j]))||[0,0,0];sum.set(key(V[i+j]),m.map((v,x)=>v+f[x]));}}
 const N=V.map((q,i)=>{const f=faces[Math.floor(i/3)],fl=Math.hypot(...f)||1,m=sum.get(key(q)),ml=Math.hypot(...m)||1,o=f.map((v,x)=>v/fl*.45+m[x]/ml*.55),l=Math.hypot(...o)||1;return o.map(v=>v/l);});
 return{position:new Float32Array(V.flat()),normal:new Float32Array(N.flat())};
}
const built=(T,type,P,N)=>{const g=new T.BufferGeometry();g.type=type;g.setAttribute('position',new T.BufferAttribute(P instanceof Float32Array?P:new Float32Array(P),3));g.setAttribute('normal',new T.BufferAttribute(N instanceof Float32Array?N:new Float32Array(N),3));return g;};
export function stoneKit(T,{kinds=9,n=2}={}){return Array.from({length:kinds},(_,k)=>{const a=stoneArrays(k+1,n);return built(T,'DressedStone',a.position,a.normal);});}
function facets(quads){const P=[],N=[];for(const[a,b,c,d]of quads){const u=b.map((v,i)=>v-a[i]),w=d.map((v,i)=>v-a[i]),f=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],l=Math.hypot(...f)||1;for(const q of[a,b,c,a,c,d]){P.push(...q);N.push(f[0]/l,f[1]/l,f[2]/l);}}return[P,N];}
/** A rolled bar one metre long along y with the given outline (counter-clockwise from above), without ends. */
export function rolledBar(T,outline,type='RolledBar'){return built(T,type,...facets(outline.map((a,i)=>{const b=outline[(i+1)%outline.length];return[[a[0],-.5,a[1]],[a[0],.5,a[1]],[b[0],.5,b[1]],[b[0],-.5,b[1]]];})));}
export const angleIron=(T,t=.13)=>rolledBar(T,[[-.5,-.5],[-.5,.5],[-.5+t,.5],[-.5+t,-.5+t],[.5,-.5+t],[.5,-.5]],'AngleIron');
export const girder=(T,t=.12,w=.10)=>rolledBar(T,[[-.5,-.5],[-.5,-.5+t],[-w,-.5+t],[-w,.5-t],[-.5,.5-t],[-.5,.5],[.5,.5],[.5,.5-t],[w,.5-t],[w,-.5+t],[.5,-.5+t],[.5,-.5]],'Girder');
/** A shape turned on a lathe: line = [radius,height] from the outside bottom upwards. smooth: a bowl; otherwise every edge stays sharp. */
export function turned(T,line,segments=48,smooth=false){
 const P=[],N=[],n=line.length,edge=line.slice(1).map((b,i)=>{const a=line[i],x=b[1]-a[1],y=a[0]-b[0],l=Math.hypot(x,y)||1;return[x/l,y/l];}),at=(i,j)=>{if(!smooth)return edge[i];const a=edge[Math.max(0,j-1)],b=edge[Math.min(n-2,j)],x=a[0]+b[0],y=a[1]+b[1],l=Math.hypot(x,y)||1;return[x/l,y/l];};
 for(let s=0;s<segments;s++)for(let i=0;i<n-1;i++){
  const put=(j,k)=>{const a=(s+k)/segments*Math.PI*2,m=at(i,j);P.push(Math.cos(a)*line[j][0],line[j][1],Math.sin(a)*line[j][0]);N.push(Math.cos(a)*m[0],m[1],Math.sin(a)*m[0]);};
  if(line[i+1][0]>1e-6){put(i,0);put(i+1,0);put(i+1,1);}
  if(line[i][0]>1e-6){put(i,0);put(i+1,1);put(i,1);}
 }
 return built(T,'Turned',P,N);
}
/** A sail of a wind pump, along y from the hub outwards: narrow inside, broad outside, bent across like a spoon and set at a slant. */
export function windSail(T,{from=.62,to=2.62,inner=.20,outer=.62,belly=.085,slant=.46}={}){
 const q=[],at=(i,j,back)=>{const t=j/3,y=from+(to-from)*t,w=inner+(outer-inner)*t,c=i/4-.5,x=c*w,z=belly*(1-4*c*c)*(w/outer)+(back?-.006:.006),s=slant*(1.1-.35*t);return[x*Math.cos(s)-z*Math.sin(s),y,x*Math.sin(s)+z*Math.cos(s)];};
 for(let i=0;i<4;i++)for(let j=0;j<3;j++){q.push([at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1)]);q.push([at(i,j,1),at(i,j+1,1),at(i+1,j+1,1),at(i+1,j,1)]);}
 return built(T,'WindSail',...facets(q));
}
/** The wall of a round tank, open above: outside, rolled rim, inside. wave: rolled sheets, metres from crest to crest. */
export function tankWall(T,{radius,height,thick=.05,segments=48,wave=0,deep=.012}){
 const line=[],steps=wave?Math.round(height/wave*6):1;for(let i=0;i<=steps;i++){const t=i/steps;line.push([radius+(wave?Math.sin(t*height/wave*Math.PI*2)*deep:0),t*height]);}
 line.push([radius+thick*.7,height+thick*.4],[radius+thick*.3,height+thick],[radius-thick*.7,height+thick*.8],[radius-thick,height*.55]);
 return turned(T,line,segments,true);
}
/** A flat sheet cut to an outline (x along, y up), thin along z. */
export function cutSheet(T,outline,thick=.02){const g=new T.ExtrudeGeometry(new T.Shape(outline.map(p=>new T.Vector2(p[0],p[1]))),{depth:thick,bevelEnabled:false});g.translate(0,0,-thick/2);const n=g.index?g.toNonIndexed():g;return built(T,'CutSheet',n.attributes.position.array.slice(),n.attributes.normal.array.slice());}
/** Lettering painted on a wall, worn by the weather: on a drum (radius) or flat. Local z looks at the reader. */
export function paintedName(T,{text,width,height,radius=0,ink='#8b3f33',font='700 188px Georgia,serif',wear=.35,anisotropy=4}){
 const c=document.createElement('canvas');c.width=1024;c.height=Math.max(64,Math.round(1024*height/width/4)*4);const g=c.getContext('2d');if(!g)return null;
 g.fillStyle=ink;g.textAlign='center';g.textBaseline='middle';g.font=font;g.fillText(text,512,c.height/2,1000);
 g.globalCompositeOperation='destination-out';for(let i=0;i<2600;i++){const x=chance(i,1)*1024,y=chance(i,2)*c.height,r=.6+chance(i,3)**6*9;g.globalAlpha=wear*(.4+chance(i,4)*.6);g.beginPath();g.ellipse(x,y,r*.7,r*(1+chance(i,5)*2.4),0,0,7);g.fill();}
 const map=new T.CanvasTexture(c);map.userData.paintedOnce=true;map.colorSpace=T.SRGBColorSpace;map.anisotropy=anisotropy;
 const geo=new T.PlaneGeometry(width,height,radius?28:1,1);
 if(radius){const p=geo.attributes.position,n=geo.attributes.normal;for(let i=0;i<p.count;i++){const a=p.getX(i)/radius;p.setXYZ(i,Math.sin(a)*radius,p.getY(i),Math.cos(a)*radius);n.setXYZ(i,Math.sin(a),0,Math.cos(a));}geo.computeBoundingSphere();}
 const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({name:'Landmark | painted board name',map,transparent:true,depthWrite:false,roughness:.8,metalness:0,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
 mesh.name='landmark lettering | '+text;mesh.receiveShadow=true;mesh.renderOrder=1;return mesh;
}
/** Lets finished masonry (its picture laid out over `metres`, one light or dark tone a stone) wear the limestone. */
export function wearStone(T,mesh,material,{metres=6.8013715744,from=.78,to=1.03,dark=.13,light=.40,warm=[1.05,1,.90]}={}){
 const g=mesh.geometry,uv=g.attributes.uv,c=g.attributes.color,n=g.attributes.position.count,k=metres*SCALE[STONE];
 for(let i=0;i<n;i++){uv.setXY(i,uv.getX(i)*k,uv.getY(i)*k);const t=Math.max(0,Math.min(1,(c.getX(i)-from)/(to-from))),v=dark+(light-dark)*t;c.setXYZ(i,v*warm[0],v*warm[1],v*warm[2]);}
 uv.needsUpdate=c.needsUpdate=true;g.setAttribute('surfaceKind',new T.BufferAttribute(new Float32Array(n).fill(STONE),1));mesh.userData.formerMaterial=mesh.material;mesh.material=material;return mesh;
}
const radial=r=>r.type==='BoxGeometry'&&Math.abs(r.size[0]-1.36)<1e-6&&Math.abs(r.size[1]-.8)<1e-6&&Math.abs(r.size[2]-1.15)<1e-6;
/** Where each of the keep's stones lies in its finished masonry (landmark-stonework: a round one has 48 triangles, a square one 64). */
export function masonryRanges(pieces,total){let start=0;const out=pieces.map(r=>{const count=r.type!=='BoxGeometry'?r.count:radial(r)?144:192,q={...r,start,count};start+=count;return q;});return start===total?out:[];}
/** Breaks the joints of a round tower: in every other course the upright joints move on by about half a stone, never beside a gap. */
export function breakJoints(geometry,ranges,half=Math.PI/30){
 const p=geometry.attributes.position,n=geometry.attributes.normal,key=(k,y)=>k+'|'+y,stones=ranges.filter(radial).map(r=>({r,k:Math.round(Math.atan2(r.matrix[14],r.matrix[12])/(half*2)),y:Math.round((r.matrix[13]-.3)/.85)})),count=Math.round(Math.PI/half),wrap=k=>((k%count)+count)%count,here=new Set(stones.map(s=>key(wrap(s.k),s.y)));let moved=0;
 const joint=(k,y)=>here.has(key(wrap(k),y))&&here.has(key(wrap(k+1),y))?half*((y%2?.95:0)+(chance(wrap(k),y+7)-.5)*.5):0;
 for(const s of stones){
  const a=s.k*half*2,lo=joint(s.k-1,s.y),hi=joint(s.k,s.y);if(!lo&&!hi)continue;moved++;
  for(let i=s.r.start;i<s.r.start+s.r.count;i++){
   let t=Math.atan2(p.getZ(i),p.getX(i))-a;t-=Math.round(t/(Math.PI*2))*Math.PI*2;const w=Math.max(0,Math.min(1,(t/(half*.975)+1)/2)),d=lo+(hi-lo)*w,c=Math.cos(d),e=Math.sin(d),x=p.getX(i),z=p.getZ(i),nx=n.getX(i),nz=n.getZ(i);
   p.setX(i,x*c-z*e);p.setZ(i,x*e+z*c);n.setX(i,nx*c-nz*e);n.setZ(i,nx*e+nz*c);
  }
 }
 p.needsUpdate=n.needsUpdate=true;geometry.computeBoundingSphere();return moved;
}
/** Mortar behind the round courses of a tower: two thin skins a hand inside the faces, so that no daylight falls through the joints. */
export function mortarSkins(T,pieces,half=Math.PI/30,inset=.05){
 const P=[],N=[],U=[],C=[],far=pieces.filter(radial).map(r=>Math.hypot(r.matrix[12],r.matrix[14])),near=Math.min(...far),wide=Math.max(...far);   // behind the stone that lies deepest
 for(const r of pieces){const d=r.size[2],m=r.matrix;if(!radial(r))continue;
  const a=Math.atan2(m[14],m[12]),y0=m[13]-.44,y1=m[13]+.44;
  for(const[rad,s]of[[near+d/2-inset,1],[wide-d/2+inset,-1]]){const q=[[a-half,y0],[a-half,y1],[a+half,y1],[a+half,y0]].map(([t,y])=>[Math.cos(t)*rad,y,Math.sin(t)*rad]);
   for(const i of s>0?[0,1,2,0,2,3]:[0,2,1,0,3,2]){P.push(...q[i]);N.push(Math.cos(a)*s,0,Math.sin(a)*s);U.push((i>1?a+half:a-half)*rad/1.8,q[i][1]/1.8);C.push(.075,.068,.058);}}}
 const g=built(T,'Mortar',P,N);g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setAttribute('surfaceKind',new T.BufferAttribute(new Float32Array(P.length/3).fill(STONE),1));return g;
}
const READ_NORMAL=/vec3 mapN = texture2D\( normalMap, vNormalMapUv \)\.xyz \* 2\.0 - 1\.0;/;
const HEAD=`uniform sampler2D dressWood,dressWoodLie,dressSteel,dressSteelLie;uniform float dressTime;varying float vDress;varying vec3 vDressAt;
 vec3 dressLie=vec3(.5,.5,1.0);float dressRust=0.0,dressRough=.92,dressMetal=0.0;
 float dressHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 float dressCloud(vec2 p);
 vec2 dressRipple(vec2 w){                                     // a breath of wind on still water: soft, uneven, gone in the distance
  float near=max(length(dFdx(w)),length(dFdy(w))),t=dressTime;vec2 e=vec2(.05,0.),s=vec2(0.);
  for(int i=0;i<2;i++){float k=i==0?2.6:6.7,a=(i==0?.020:.012)*(1.0-smoothstep(.10,.45,near*k));vec2 q=w*k+vec2(t*.32,-t*.21)*(i==0?1.0:-1.7);
   s+=a*vec2(dressCloud(q+e.xy)-dressCloud(q-e.xy),dressCloud(q+e.yx)-dressCloud(q-e.yx))/.1;}
  return s;}
 float dressCloud(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(dressHash(i),dressHash(i+vec2(1.,0.)),f.x),mix(dressHash(i+vec2(0.,1.)),dressHash(i+vec2(1.)),f.x),f.y);}
`;
const SURFACE=`
 int dressKind=int(vDress+.5);vec2 dressUv=vMapUv,dressX=dFdx(dressUv),dressY=dFdy(dressUv);vec3 dressInk=vColor;float dressLight=dot(vColor,vec3(.2126,.7152,.0722));
 if(dressKind==1){
  vec3 t=textureGrad(map,dressUv,dressX,dressY).rgb;dressLie=textureGrad(normalMap,dressUv,dressX,dressY).rgb;
  // Moss and rain marks: green where water stays, dark where it runs.
  float cloud=dressCloud(vDressAt.xz*1.7+vDressAt.y*.9)*.6+dressCloud(vDressAt.zx*5.3+vDressAt.y*3.1)*.4,moss=smoothstep(.50,.74,cloud+.22*inverseTransformDirection(normalize(vNormal),viewMatrix).y)*(1.0-smoothstep(.51,.62,(vColor.r-vColor.b)/max(vColor.r,.001)));   // none on red desert stone
  dressInk=t*mix(vec3(dressLight),vColor,.75)*3.0;dressInk=mix(dressInk,t*vec3(.42,.58,.20),moss*.55);dressRough=.95;
 }else if(dressKind==2){
  vec3 t=textureGrad(dressWood,dressUv,dressX,dressY).rgb;dressLie=textureGrad(dressWoodLie,dressUv,dressX,dressY).rgb;float l=dot(t,vec3(.2126,.7152,.0722));
  float paint=smoothstep(.45,.6,dressLight),fresh=smoothstep(.80,.90,dressLight)*.90;   // a painted board shows its grain, and bare wood where the paint has gone (hardly any where it is fresh and white)
  dressInk=mix(t*mix(vec3(1.0),vColor/max(dressLight,.001),.35)*(1.05+dressLight*3.2),vColor*(.66+l*2.6),paint*max(fresh,smoothstep(.045,.085,l)));dressRough=.88;
 }else if(dressKind==3||dressKind==5){
  vec2 at=dressKind==5?dressUv*.5:dressUv,ax=dressKind==5?dressX*.5:dressX,ay=dressKind==5?dressY*.5:dressY;
  vec3 t=textureGrad(dressSteel,at,ax,ay).rgb;dressLie=textureGrad(dressSteelLie,at,ax,ay).rgb;
  dressRust=smoothstep(.035,.20,t.r-t.b)*.85;float run=dressCloud(vec2(vDressAt.x*3.1+vDressAt.z*2.7,vDressAt.y*.35));dressRust*=.35+.75*run;
  if(dressKind==5){
   // Plates two metres by one and a half, lapped and riveted; rust runs down from the seams.
   vec2 plate=vec2(2.12,2.3),cell=vec2(dressUv.x+mod(floor(dressUv.y/plate.y),2.0)*1.06,dressUv.y),f=mod(cell,plate),edge=min(f,plate-f);
   float gap=.055,pitch=.105,size=.016,near=max(length(dressX),length(dressY));
   vec2 r=edge.x<edge.y?vec2(edge.x-gap,mod(cell.y,pitch)-pitch*.5):vec2(mod(cell.x,pitch)-pitch*.5,edge.y-gap);
   float d=length(r),dome=1.0-smoothstep(size*.55,size,d),seen=1.0-smoothstep(.006,.022,near),lap=1.0-smoothstep(.0,.012+near,min(edge.x,edge.y));
   if(d<size&&seen>0.0)dressLie.xy=mix(dressLie.xy,clamp(.5+r/size*.42,0.,1.),dome>0.0?seen*.9:0.0);
   dressRust=max(dressRust,lap*.55*run);dressRust=max(dressRust,smoothstep(.55,.0,f.y>plate.y*.5?plate.y-f.y:9.0)*.55*smoothstep(.45,.8,dressCloud(vec2(dressUv.x*9.0,floor(dressUv.y/plate.y)*7.0))));
   dressInk*=1.0-lap*.35;
  }
  dressInk=mix(dressInk*(.72+.95*dot(t,vec3(.2126,.7152,.0722))/.36),mix(vec3(.17,.066,.024),t*vec3(1.05,.70,.42),.6),dressRust);dressRough=mix(.52,.93,dressRust);dressMetal=mix(.28,.0,dressRust);
 }else if(dressKind==4){dressRough=.06;}
 diffuseColor.rgb*=dressInk;
`;
/** Puts the surfaces on the shared material. Until the pictures are there it looks as it always did. */
export function dressMaterial(T,material,{anisotropy=4}={}){
 const dot=(r,g,b,srgb)=>{const t=new T.DataTexture(new Uint8Array([r,g,b,255]),1,1);t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.needsUpdate=true;return t;};
 const uniforms={dressWood:{value:dot(104,92,82,1)},dressWoodLie:{value:dot(128,128,255)},dressSteel:{value:dot(162,162,162,1)},dressSteelLie:{value:dot(128,128,255)},dressTime:{value:0}};
 material.map=dot(156,156,156,1);material.normalMap=dot(128,128,255);material.normalScale=new T.Vector2(1,1);material.name='Landmark | stone, timber and steel';
 material.onBeforeCompile=sh=>{
  Object.assign(sh.uniforms,uniforms);const chunk=T.ShaderChunk.normal_fragment_maps;if(!READ_NORMAL.test(chunk))throw Error('The normal step of three.js has changed');
  sh.vertexShader='attribute float surfaceKind;varying float vDress;varying vec3 vDressAt;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vDress=surfaceKind;vDressAt=(modelMatrix*vec4(position,1.0)).xyz;');
  sh.fragmentShader=HEAD+sh.fragmentShader.replace('#include <map_fragment>','').replace('#include <color_fragment>',SURFACE)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=dressRough;').replace('#include <metalnessmap_fragment>','float metalnessFactor=dressMetal;')
   .replace('#include <normal_fragment_maps>',chunk.replace(READ_NORMAL,`vec3 mapN=dressLie*2.0-1.0;
    if(dressKind==4){mapN=vec3(dressRipple(vDressAt.xz),1.0);}`));
 };
 material.customProgramCacheKey=()=>DRESS.profile+'-fresh-dry';material.needsUpdate=true;
 const dress={status:'plain',uniforms,ready:null};
 dress.load=async({load=u=>new T.TextureLoader().loadAsync(u),wood=null}={})=>{
  const names=Object.keys(DRESS.files),made=await Promise.all(names.map(n=>load(new URL(DRESS.files[n],import.meta.url).href))),of=Object.fromEntries(names.map((n,i)=>[n,made[i]]));
  for(const n of names){const t=of[n];t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=anisotropy;t.colorSpace=/Lie/.test(n)?T.NoColorSpace:T.SRGBColorSpace;t.needsUpdate=true;}
  material.map=of.stone;material.normalMap=of.stoneLie;uniforms.dressSteel.value=of.steel;uniforms.dressSteelLie.value=of.steelLie;
  if(wood?.map&&wood.normalMap){uniforms.dressWood.value=wood.map;uniforms.dressWoodLie.value=wood.normalMap;}
  dress.textures=of;dress.status='ready';return dress;
 };
 return dress;
}
