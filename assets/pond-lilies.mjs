// Original water lilies: a notched, faintly cupped pad with ribs and a paler rim,
// and a two-ring blossom. Each function allocates exactly one geometry, as the
// flat discs and bead they replace did, so the seeded world stays in step.
const TAU=Math.PI*2;
export function lilyPadGeometry(T,radius=1,segments=26){
 const P=[0,0,0],C=[.86,1,.62],U=[.5,.5],N=[0,0,1],I=[],gap=.26,rings=[.34,.80,1];
 rings.forEach((q,k)=>{for(let j=0;j<=segments;j++){const t=j/segments,a=gap/2+t*(TAU-gap),edge=q*(1+(k===2?.035*Math.sin(a*5)+.02*Math.sin(a*9+1):0)),rib=k===1&&j%2?.88:1,rim=k===2;
  P.push(Math.cos(a)*radius*edge,Math.sin(a)*radius*edge,radius*(rim?.055+.022*Math.sin(a*3):k===1?.008:0));N.push(0,0,1);U.push(.5+Math.cos(a)*q*.5,.5+Math.sin(a)*q*.5);
  C.push((rim?1.18:.92)*rib,(rim?.96:1)*rib,(rim?.62:.72)*rib);}});
 const n=segments+1;for(let j=0;j<segments;j++){I.push(0,1+j,2+j);for(let k=0;k<2;k++){const a=1+k*n+j,b=a+n;I.push(a,b,a+1,a+1,b,b+1);}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals();g.computeBoundingSphere();
 // The lake finds its pads by shape to seat them on the water, so say what this stands for.
 if(radius<.5){g.type='CircleGeometry';g.parameters={radius,segments,thetaStart:gap/2,thetaLength:TAU-gap};}
 return g;
}
export function lilyFlowerGeometry(T,size=.085){
 const P=[],C=[],I=[];
 const petals=(count,reach,lift,turn,tip)=>{for(let k=0;k<count;k++){const a=turn+k/count*TAU,ca=Math.cos(a),sa=Math.sin(a),b=P.length/3,w=reach*.30;
  for(const [r,y,s,c] of [[.10,0,.35,.72],[.58,lift*.42,1,.95],[1,lift,.06,tip]])for(const e of [-1,1]){P.push(ca*reach*r-sa*w*s*e,y-(s>.9?reach*.05:0),sa*reach*r+ca*w*s*e);C.push(1.02*c+.1,c*.90,c*.98);}
  I.push(b,b+2,b+1,b+1,b+2,b+3,b+2,b+4,b+3,b+3,b+4,b+5);}};
 petals(8,size,size*.55,0,1.05);petals(7,size*.76,size*.92,.3,1.08);
 const c=P.length/3;P.push(0,size*.42,0);C.push(1.35,.95,.18);for(let k=0;k<=7;k++){const a=k/7*TAU;P.push(Math.cos(a)*size*.24,size*.18,Math.sin(a)*size*.24);C.push(1.15,.66,.10);if(k)I.push(c,c+1+k,c+k);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals();g.computeBoundingSphere();g.type='SphereGeometry';g.parameters={radius:.055};return g;
}
