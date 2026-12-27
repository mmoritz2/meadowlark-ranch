/* What lies on her flat hand for him: a carrot, half apples, a leaf of lettuce, orange pieces, pumpkin, a truffle, oats, hay
   or a handful of grass. Each is made here of two bites, small enough to look at closely; y up from the palm, x along her fingers. */
export const TREATS=['carrot','apple','lettuce','orange','pumpkin','truffle','oats','hay','grass'];
const h=(i,s=0)=>{const n=Math.sin(i*127.1+s*311.7)*43758.5453;return n-Math.floor(n);};
export function buildTreat(T,kind){
 const c=new T.Color(),d=new T.Color(),m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),one=new T.Vector3(1,1,1),bites=[];
 let P,N,C;const open=()=>{P=[];N=[];C=[];};
 /** paint(x,y,z in the piece's own shape, i) → colour */
 function add(g,paint,x=0,y=0,z=0,rx=0,ry=0,rz=0,s=1){const own=g.attributes.position.clone(),flat=g.index?g.toNonIndexed():g,idx=g.index?.array;m.compose(new T.Vector3(x,y,z),q.setFromEuler(e.set(rx,ry,rz)),one.clone().multiplyScalar(s));flat.applyMatrix4(m);const p=flat.attributes.position,n=flat.attributes.normal;
  for(let i=0;i<p.count;i++){P.push(p.getX(i),p.getY(i),p.getZ(i));N.push(n.getX(i),n.getY(i),n.getZ(i));const k=idx?idx[i]:i;if(typeof paint==='string')c.set(paint);else paint(own.getX(k),own.getY(k),own.getZ(k),k);C.push(c.r,c.g,c.b);}g.dispose();if(flat!==g)flat.dispose();}
 const mix=(a,b,k)=>c.set(a).lerp(d.set(b),Math.max(0,Math.min(1,k)));
 function shut(rough=.6,both=false){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.computeBoundingSphere();const o=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:rough,metalness:0,side:both?T.DoubleSide:T.FrontSide}));o.castShadow=true;o.name='Treat '+kind;bites.push(o);}
 /** a round fruit cut in half: skin outside, flesh inside (told how far out, 0..1, and which way round); it lies on its round side, tipped by `tip` */
 function half(r,skin,flesh,x,z,ry,tip=1.15){const rim=a=>{const k=Math.atan2(Math.sin(a),Math.cos(a));return r*(1-.13*Math.exp(-((Math.abs(k)-Math.PI/2)**2)*9));},deep=a=>Math.sqrt(Math.max(0,1-a*a)),R=9,A=36;
  // bowl of skin and disc of flesh, both on the same outline; the cut looks up (+y)
  for(const cut of [false,true]){const pos=[],ix=[];for(let i=0;i<=R;i++)for(let k=0;k<=A;k++){const u=i/R,a=k/A*Math.PI*2,o=rim(a),w=cut?u:Math.sin(u*Math.PI/2);pos.push(Math.cos(a)*o*w,cut?.0015*(u*u-1)*Math.min(1,(1-u)*6):-deep(w)*r*.86,Math.sin(a)*o*w);if(i<R&&k<A){const q=i*(A+1)+k,n=q+A+1;cut?ix.push(q,q+1,n,q+1,n+1,n):ix.push(q,n,q+1,q+1,n,n+1);}}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals();
   add(g,cut?(px,py,pz)=>{const a=Math.atan2(pz,px);flesh(Math.hypot(px,pz)/rim(a),a);}:skin,x,r*.80,z,(1.15-tip)*.9,ry,.22);}}
 /** a slice of something big: rind outside, flesh inside, lying on its side */
 function slice(len,x,z,ry,face,rind){const n=12,out=.046,parts=[[0,1],[1,2],[2,3],[3,0]];for(const [a,b]of parts){const pos=[],ix=[];for(let i=0;i<=n;i++){const u=i/n*2-1,k=Math.pow(Math.max(0,1-u*u),.55)*.96+.04,t=u*len,at=(r,y)=>pos.push(Math.sin(t)*r,.0115+y,Math.cos(t)*r-out+.008);
   const ring=[[out-.021*k,0],[out,-.0115*k],[out+.0035*k,0],[out,.0115*k]];at(...ring[a]);at(...ring[b]);if(i<n){const o=i*2;ix.push(o,o+1,o+2,o+2,o+1,o+3);}}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals();add(g,a===1||a===2?rind:face,x,.001,z,0,ry,0);}}
 const blade=(l,w,bend,twist)=>{const pos=[],ix=[],n=6;for(let i=0;i<=n;i++){const u=i/n,x=(u-.5)*l,y=bend*Math.sin(u*Math.PI),k=w*(1-.75*u*u)*.5,a=twist*u;pos.push(x,y-Math.sin(a)*k,-Math.cos(a)*k,x,y+Math.sin(a)*k,Math.cos(a)*k);if(i<n){const o=i*2;ix.push(o,o+1,o+2,o+2,o+1,o+3);}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals();return g;};
 if(kind==='carrot'){const L=.150,R=u=>.0165*Math.pow(1-u,.42)*(1-.12*Math.exp(-u*30))*(1+.018*Math.sin(u*47)+.012*Math.sin(u*113)),part=(a,b)=>{const v=[];if(a<=0)v.push(new T.Vector2(0,0));for(let i=0;i<=16;i++){const u=a+(b-a)*i/16;v.push(new T.Vector2(Math.max(1e-4,R(Math.min(u,.999))),u*L));}return new T.LatheGeometry(v,14);},cut=(u,face)=>{const g=new T.CircleGeometry(R(u),14);g.rotateX(-Math.PI/2*face);g.translate(0,u*L,0);return g;},skin=(x,y,z)=>{const r=Math.hypot(x,z)/Math.max(.001,R(Math.min(.999,y/L)));mix('#c9530a','#db701a',.5+.5*Math.sin(y*900+Math.atan2(z,x)*2));if(r<.9)mix('#d9801f','#e39a3a',1-r);};
  // the tip points at him: that is the first bite
  open();add(part(.46,1),skin,-.035,.0165,0,0,0,-Math.PI/2);add(cut(.46,-1),skin,-.035,.0165,0,0,0,-Math.PI/2);shut(.55);
  open();add(part(0,.46),skin,-.035,.0165,0,0,0,-Math.PI/2);add(cut(.46,1),skin,-.035,.0165,0,0,0,-Math.PI/2);for(let i=0;i<7;i++)add(new T.CylinderGeometry(.0009,.0018,.026+.012*h(i),5),i%2?'#6f9a35':'#8bb04a',-.046-.004*h(i,1),.0175+.004*Math.sin(i*2.1),.005*Math.cos(i*2.1),0,.35*Math.cos(i*2.1),Math.PI/2+.25*Math.sin(i*2.1));shut(.55);}
 else if(kind==='apple'){const skin=(x,y,z,i)=>{const a=Math.atan2(z,x);mix('#8f1016','#c4872c',.06+.62*Math.pow(.5+.5*Math.sin(a*2+.6),3)*(.7+.3*Math.sin(a*31)));},flesh=(r,a)=>{mix('#cdbb80','#d8c992',r);if(r>.965)c.set('#a3222a');
   const pip=Math.abs(Math.abs(Math.atan2(Math.sin(a*2),Math.cos(a*2)))-.0);if(r<.30&&r>.10&&pip<.95)c.set('#4a2a15');else if(r<.42&&r>.31)mix('#b9a468','#cdbb80',.35);};
  open();half(.029,skin,flesh,.052,.011,.5);shut(.42,true);open();half(.029,skin,flesh,.002,-.009,-.5);shut(.42,true);}
 else if(kind==='orange'){const skin=(x,y,z,i)=>mix('#c9590a','#dd7a14',h(i)),flesh=(r,a)=>{const k=Math.abs(Math.sin(a*4.5));mix('#d97a10','#e6992c',.4*r+.3*h(Math.round(a*20),Math.round(r*9)));if(k<.17+.10*(1-r)||r<.10)c.set('#e3bd78');if(r>.86)c.set('#ddc79a');if(r>.97)c.set('#cf640c');};
  open();half(.027,skin,flesh,.052,.011,.4);shut(.45,true);open();half(.027,skin,flesh,.004,-.009,-.4);shut(.45,true);}
 else if(kind==='pumpkin'){const face=(x,y,z,i)=>mix('#c96f12','#dd9130',i%2?.15+.2*h(i):.75+.25*h(i,3)),rind=(x,y,z,i)=>mix('#a84808','#c25f0e',h(i));
  open();slice(.78,.050,.012,.35,face,rind);shut(.55,true);open();slice(.80,.004,-.004,-.25,face,rind);shut(.55,true);}
 else if(kind==='lettuce'){const leaf=(x,ry,l,w)=>{const pos=[],ix=[],a=12,b=8;for(let i=0;i<=a;i++)for(let j=0;j<=b;j++){const u=i/a,v=j/b*2-1,k=w*Math.pow(Math.sin(Math.PI*Math.min(.97,.10+u*.86)),.6);pos.push((u-.5)*l,.006+.012*v*v+.010*Math.sin(u*2.6)+.0045*Math.sin(u*34+v*6)*Math.abs(v),v*k);if(i<a&&j<b){const o=i*(b+1)+j;ix.push(o,o+1,o+b+1,o+1,o+b+2,o+b+1);}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals();add(g,(px,py,pz)=>{mix('#a3bd66','#437a22',Math.abs(pz)/w*1.3+.25);if(Math.abs(pz)<.004)c.set('#c3cf97');},x,.008,0,0,ry,0);};
  open();leaf(.052,.25,.105,.040);shut(.7,true);open();leaf(.012,-.35,.100,.036);shut(.7,true);}
 else if(kind==='truffle'){const lump=(x,z,r,s)=>{const g=new T.SphereGeometry(r,22,16),p=g.attributes.position;for(let i=0;i<p.count;i++){const a=p.getX(i)/r,b=p.getY(i)/r,z=p.getZ(i)/r,k=1+.10*Math.sin(a*4+s)*Math.sin(b*5+s*2)+.05*Math.sin(z*11+s)+.03*Math.sin(a*23+b*19);p.setXYZ(i,p.getX(i)*k,p.getY(i)*k*.86,p.getZ(i)*k);}g.computeVertexNormals();add(g,(a,b,z)=>mix('#20160f','#4d3725',.5+.5*Math.sin(a*700+b*500+z*600)),x,r*.84,z);};
  open();lump(.052,.006,.020,1);shut(.92);open();lump(.006,-.006,.024,4);shut(.92);}
 else if(kind==='oats'){const heap=(cx,n,s)=>{for(let i=0;i<n;i++){const a=h(i,s)*6.283,r=Math.sqrt(h(i,s+1))*.026,g=new T.SphereGeometry(.0034,6,4);g.scale(1.7,.62,.8);add(g,h(i,s+4)>.5?'#dcc48e':'#c5a567',cx+Math.cos(a)*r,.0028+(1-(r/.026)**2)*.014*h(i,s+2),Math.sin(a)*r*.9,h(i,s+5)*.9-.45,h(i,s+3)*6.283,h(i,s+6)*.9-.45);}};
  open();heap(.046,90,1);shut(.8);open();heap(.008,110,9);shut(.8);}
 else{const green=kind==='grass',bunch=(cx,n,s)=>{for(let i=0;i<n;i++){const l=.085+.05*h(i,s),a=(h(i,s+1)-.5)*.75;add(blade(l,green?.0042:.0024,.010+.012*h(i,s+2),(h(i,s+3)-.5)*3),green?(h(i,s+4)>.5?'#5d8f32':'#7dab49'):(h(i,s+4)>.55?'#c9b26a':h(i,s+4)>.25?'#a99a55':'#8f9150'),cx+(h(i,s+5)-.5)*.022,.004+.020*h(i,s+6),(h(i,s+7)-.5)*.044,0,a,(h(i,s+8)-.5)*.35);}};
  open();bunch(.045,green?34:52,2);shut(.85,true);open();bunch(.022,green?30:46,31);shut(.85,true);}
 return bites;
}
