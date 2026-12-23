/* The smallest animals: butterflies and the trout that leaps in the river. Original shapes, one draw call per wing
 * and one per fish, coloured in their vertices. */
const mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k),clamp=v=>v<0?0:v>1?1:v;
/* a wing's outline from the shoulder round and back, [across, along] in tenths of a wing; +along is forward */
const FORE=[[0,.6],[2.2,2.6],[4.8,4.6],[7.2,5.6],[8.4,5.2],[8.5,4.0],[7.9,2.3],[7.4,.9],[6.6,-.3],[3.4,-.6],[0,-.4]];
const HIND=[[0,0],[3.6,-.2],[6.2,-.6],[7.0,-2.0],[6.7,-3.8],[5.4,-5.4],[3.9,-5.9],[2.6,-5.0],[1.2,-3.4],[0,-1.6]];
const KINDS=[
 {ground:[.78,.24,.030],edge:[.022,.014,.012],spot:[.80,.74,.62],body:[.03,.022,.018]},   // monarch
 {ground:[.80,.62,.10],edge:[.030,.024,.020],spot:[.18,.26,.55],body:[.05,.04,.02]},       // swallowtail
 {ground:[.16,.30,.72],edge:[.045,.040,.050],spot:[.72,.74,.78],body:[.06,.07,.10]},       // common blue
 {ground:[.74,.73,.66],edge:[.060,.058,.055],spot:[.10,.10,.10],body:[.06,.06,.055]},      // cabbage white
];
const wings=new Map();let wingMaterial=null;
/* one right wing (the left is this one mirrored), lying flat, hinged along z at x=0, with half the body on it */
export function butterflyWing(T,kind){
 const K=KINDS[kind%KINDS.length],known=wings.get(K);if(!wingMaterial)wingMaterial=new T.MeshStandardMaterial({name:'Butterfly wing',vertexColors:true,side:T.DoubleSide,roughness:.72,envMapIntensity:.7});
 if(known)return {geometry:known,material:wingMaterial};
 const p=[],c=[],ix=[],unit=.0088;
 for(const [outline,lift,root] of [[FORE,.0016,[1.2,.6]],[HIND,0,[1.0,-.9]]]){
  const rings=[0,.34,.62,.80,.90,1],n=outline.length,first=p.length/3;
  for(const r of rings)for(let i=0;i<n;i++){const o=outline[i],x=root[0]+(o[0]-root[0])*r,z=root[1]+(o[1]-root[1])*r,out=clamp((o[0]-2)/3);p.push(Math.max(.0,x)*unit,lift+.0016*Math.sin(r*3),z*unit);
   const vein=i%2?.82:1.06,rim=clamp((r-.70)/.14)*out,dots=r===.90&&i%2?out:0;c.push(...mix(mix(K.ground.map(v=>v*vein*(.62+.38*clamp(r*2))),K.edge,rim),K.spot,dots));}
  for(let r=0;r<rings.length-1;r++)for(let i=0;i<n-1;i++){const a=first+r*n+i,b=a+1,d=a+n,e=d+1;ix.push(a,b,e,a,e,d);}
 }
 /* the body: a slim spindle, thorax and abdomen */
 {const rows=[[3.4,.12],[2.9,.62],[1.9,.78],[.8,.86],[-.4,.60],[-2.0,.66],[-4.2,.44],[-5.2,.08]],first=p.length/3,m=5;for(const [z,w] of rows)for(let j=0;j<=m;j++){const a=j/m*Math.PI;p.push(Math.sin(a)*w*unit,Math.cos(a)*w*unit,z*unit);c.push(...K.body);}for(let r=0;r<rows.length-1;r++)for(let j=0;j<m;j++){const a=first+r*(m+1)+j,b=a+1,d=a+m+1;ix.push(a,d,d+1,a,d+1,b);}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(ix);g.computeVertexNormals();g.computeBoundingSphere();wings.set(K,g);
 return {geometry:g,material:wingMaterial};
}
/* a rainbow trout, nose along +x, about 38 cm */
export function troutBody(T){
 const p=[],c=[],ix=[],rows=[[.19,.002,.002,0],[.178,.012,.010,0],[.150,.024,.018,0],[.110,.034,.024,0],[.050,.041,.027,.001],[-.020,.038,.024,.001],[-.080,.028,.016,.001],[-.125,.017,.008,0],[-.150,.014,.005,0]],m=12;
 const back=[.085,.095,.045],side=[.46,.45,.40],rose=[.50,.16,.14],belly=[.66,.64,.58];
 for(let r=0;r<rows.length;r++){const [x,h,w,y]=rows[r];for(let j=0;j<=m;j++){const a=j/m*Math.PI*2,u=Math.cos(a);p.push(x,y+u*h,Math.sin(a)*w);
  let k=mix(mix(belly,side,clamp((u+.75)*1.8)),back,clamp((u-.25)*2.2));k=mix(k,rose,Math.max(0,1-Math.abs(u-.05)*4.5)*.75);if(u>.1&&(r*7+j*5)%3===0)k=k.map(v=>v*.45);c.push(...k);}}
 for(let r=0;r<rows.length-1;r++)for(let j=0;j<m;j++){const a=r*(m+1)+j,b=a+1,d=a+m+1;ix.push(a,b,d+1,a,d+1,d);}
 /* fins: tail, back, belly and the two at the breast */
 const fin=(pts,col)=>{const f=p.length/3;for(const q of pts){p.push(...q);c.push(...col);}for(let i=1;i<pts.length-1;i++)ix.push(f,f+i,f+i+1,f,f+i+1,f+i);};
 fin([[-.146,0,0],[-.160,.016,0],[-.205,.052,0],[-.190,.018,0],[-.186,0,0],[-.190,-.018,0],[-.205,-.052,0],[-.160,-.016,0]],[.20,.19,.12]);
 fin([[.030,.040,0],[.010,.070,0],[-.028,.056,0],[-.030,.036,0]],[.17,.17,.10]);fin([[-.070,-.028,0],[-.085,-.052,0],[-.104,-.044,0],[-.100,-.022,0]],[.42,.20,.12]);
 for(const s of [-1,1])fin([[.095,-.018,.018*s],[.070,-.036,.050*s],[.052,-.034,.044*s],[.072,-.020,.020*s]],[.44,.24,.14]);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(ix);g.computeVertexNormals();
 return {geometry:g,material:new T.MeshStandardMaterial({name:'River trout',vertexColors:true,side:T.DoubleSide,roughness:.24,metalness:.12,envMapIntensity:1.1})};
}
