// A gazania as it grows in a border: a low cushion of leaves, a hand high, full of open flowers. Leaves and flowers are cut
// from the photographed sheet of the scan (Poly Haven flower_gazania, CC0), whose own plants carry one flower or none.
// uv: on that sheet. A leaf runs from its foot to its tip; a flower is a square round its heart.
const LEAVES=[{foot:[.052,.560],tip:[.548,.372],half:.088},{foot:[.744,.634],tip:[.284,.598],half:.080},{foot:[.905,.104],tip:[.606,.252],half:.070},{foot:[.930,.572],tip:[.682,.532],half:.046},{foot:[.712,.762],tip:[.944,.700],half:.050}];
const FLOWERS=[{at:[.1805,.8215],half:.163},{at:[.5105,.8515],half:.123}];
const COLOURS=[[.84,.84,.84],[.86,1.24,.86],[.84,.40,.60],[.85,1.02,.80]];   // orange as photographed, yellow, brick red, amber
export const GAZANIA=Object.freeze({profile:'gazania-cushion-1',kinds:4,leaves:36,flowers:17,height:.27,width:.62});
export function gazaniaArrays(kind=0){
 let seed=9176+kind*7919;const q=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const P=[],N=[],U=[],C=[],I=[],put=(p,n,uv,c)=>{const l=Math.hypot(...n)||1;P.push(...p);N.push(...n.map(v=>v/l));U.push(...uv);C.push(...c);return P.length/3-1;};
 for(let i=0;i<GAZANIA.leaves;i++){
  const a=i*2.399963+q()*.5,ring=i/GAZANIA.leaves,L=LEAVES[(i+kind)%LEAVES.length],long=.17+.10*ring+q()*.05,rise=1.42-.62*ring+q()*.16,ca=Math.cos(a),sa=Math.sin(a);
  const du=L.tip[0]-L.foot[0],dv=L.tip[1]-L.foot[1],ul=Math.hypot(du,dv),wide=long*L.half/ul*1.45,shade=.95+.40*q(),base=P.length/3;
  let r=.015,y=.01,pitch=rise;
  for(let j=0;j<4;j++){
   const t=j/3;if(j){pitch-=.36+q()*.16;r+=Math.cos(pitch)*long/3;y+=Math.sin(pitch)*long/3;}
   for(const side of[-1,1]){
    const x=ca*r-sa*side*wide,z=sa*r+ca*side*wide,dark=.62+.38*t;
    put([x,Math.max(.012,y+.012*Math.abs(side)),z],[ca*.40-sa*side*.35,1,sa*.40+ca*side*.35],[L.foot[0]+du*t-dv/ul*side*L.half,L.foot[1]+dv*t+du/ul*side*L.half],[shade*1.12*dark,shade*1.30*dark,shade*.86*dark]);
   }
   if(j){const b=base+j*2;I.push(b-2,b-1,b,b-1,b+1,b);}
  }
 }
 for(let i=0;i<GAZANIA.flowers;i++){
  const a=i*2.399963+kind,d=.235*Math.sqrt((i+.4)/GAZANIA.flowers)+q()*.02,x=Math.cos(a)*d,z=Math.sin(a)*d,y=.165+.075*(1-(d/.26)**2)+q()*.045,F=FLOWERS[i%2],size=(i%2?.037:.046)*(1+q()*.16);
  const lean=.18+d*2.1+q()*.12,nx=Math.cos(a+q()*.8-.4)*Math.sin(lean),nz=Math.sin(a+q()*.8-.4)*Math.sin(lean),ny=Math.cos(lean),spin=q()*6.283,c=COLOURS[(kind+(q()<.16?1:0))%COLOURS.length];
  // the stalk, a narrow strip that ends under the flower
  const w=.0032,foot=[x*.35,.02,z*.35],sx=-Math.sin(a)*w,sz=Math.cos(a)*w,g=[1.0,1.25,.8],uv=[.965,.05];
  const s=[put([foot[0]-sx,foot[1],foot[2]-sz],[0,1,0],uv,g),put([foot[0]+sx,foot[1],foot[2]+sz],[0,1,0],uv,g),put([x-sx,y,z-sz],[0,1,0],uv,g),put([x+sx,y,z+sz],[0,1,0],uv,g)];I.push(s[0],s[1],s[2],s[1],s[3],s[2]);
  // the open flower, a shallow bowl
  const n=[nx,ny,nz],e=[Math.cos(spin),0,Math.sin(spin)],k=e[0]*n[0]+e[2]*n[2],u=[e[0]-n[0]*k,-n[1]*k,e[2]-n[2]*k],ul=Math.hypot(...u),A=u.map(v=>v/ul),B=[n[1]*A[2]-n[2]*A[1],n[2]*A[0]-n[0]*A[2],n[0]*A[1]-n[1]*A[0]],up=n.map((v,m)=>v*.42+(m===1?1:0)),heart=put([x,y+.002,z],up,F.at,c);
  for(let j=0;j<8;j++){const t=j/8*6.283185,r=j%2?1.414:1,cx=Math.cos(t)*r,cz=Math.sin(t)*r;put([0,1,2].map(m=>[x,y,z][m]+(A[m]*cx+B[m]*cz)*size+n[m]*size*.20*r),up.map((v,m)=>v-(A[m]*cx+B[m]*cz)*.16),[F.at[0]+cx*F.half,F.at[1]+cz*F.half],c);}
  for(let j=0;j<8;j++)I.push(heart,heart+1+(j+1)%8,heart+1+j);
 }
 return{positions:new Float32Array(P),normals:new Float32Array(N),uvs:new Float32Array(U),colors:new Float32Array(C),index:new Uint16Array(I)};
}
/** The four cushions with the scan's own material, in metres, standing on y = 0. */
export function gazaniaCushions(T,scan,anisotropy=4){
 const mat=scan.clone();mat.name='flower_gazania';mat.vertexColors=true;mat.roughness=1;mat.envMapIntensity=.62;mat.alphaTest=.38;mat.alphaToCoverage=true;mat.side=T.DoubleSide;
 for(const k of['map','normalMap','roughnessMap'])if(mat[k])mat[k].anisotropy=anisotropy;
 // A blossom is thin: seen from behind or below it still glows, and it is never lit from the wrong side.
 mat.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
  if(dot(normal,normalize(vNormal))<0.0)normal=-normal;`);};
 mat.customProgramCacheKey=()=>GAZANIA.profile;
 return Array.from({length:GAZANIA.kinds},(_,kind)=>{const a=gazaniaArrays(kind),geo=new T.BufferGeometry();for(const[n,v,s]of[['position',a.positions,3],['normal',a.normals,3],['uv',a.uvs,2],['color',a.colors,3]])geo.setAttribute(n,new T.BufferAttribute(v,s));geo.setIndex(new T.BufferAttribute(a.index,1));geo.computeBoundingBox();geo.computeBoundingSphere();return{geo,mat};});
}
