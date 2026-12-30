/* A low box of boards (low enough for a head that eats from the ground) with loose hay in it and a bucket of water beside it: where a horse lives, there is something to eat, in the snow
   and in the desert too. Built with the ranch builder's joinery (assets/ranch-builder-art.js). The long side looks along +z. */
export const HAY='fam_hay',HALF=[.70,.33];
export function createHay(art){
 const K=art.kit,T=K.T,{oak,aged,iron,steel,straw}=K.mats;let k=29;const rnd=()=>(k=(k*16807)%2147483647)/2147483647;
 art.extend(HAY,b=>{k=29;const [w,d]=HALF;
  for(const x of[-w,w])for(const z of[-d,d])b.box(.075,.25,.075,aged,x,.115,z,[0,0,0],.008);
  for(const s of[-1,1]){b.box(2*w-.02,.165,.030,oak,0,.115,s*(d+.018),[0,0,(rnd()-.5)*.008],.006);b.box(.030,.165,2*d-.02,oak,s*(w+.018),.115,0,[(rnd()-.5)*.012,0,0],.006);
   for(const x of[-w,w])for(const y of[.08,.15])b.cylinder(.009,.009,.012,iron,x,y,s*(d+.04),[Math.PI/2,0,0],8);}
  b.box(2*w-.04,.03,2*d-.04,aged,0,.045,0);
  /* the heap, eaten into on one side, and its loose stalks */
  const top=(x,z)=>.105+.155*Math.max(0,1-(x+.12)**2/(w*w*.95)-z*z/(d*d*1.1))+.018*Math.sin(x*17+z*9)+.014*Math.sin(z*23-x*7);
  {const g=new T.PlaneGeometry(2*w-.05,2*d-.05,44,22);g.rotateX(-Math.PI/2);const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,top(p.getX(i),p.getZ(i))+(rnd()-.5)*.012);g.computeVertexNormals();b.mesh(g,straw,0,0,0);}
  for(let i=0;i<430;i++){const x=(rnd()-.5)*2*(w-.05),z=(rnd()-.5)*2*(d-.02),q=rnd()*6.283,l=.05+.09*rnd(),y=top(x,z)+.004,up=(rnd()-.35)*.07;b.beam([x-Math.cos(q)*l,y,z-Math.sin(q)*l],[x+Math.cos(q)*l,y+up,z+Math.sin(q)*l],.0055,.0045,straw);}
  for(let i=0;i<16;i++){const x=(rnd()-.5)*2*(w-.1),s=rnd()<.5?-1:1,l=.10+.08*rnd();b.tube([[x,.185,s*(d-.05)],[x+.02,.208,s*(d+.03)],[x+.05*(rnd()-.5),.208-l,s*(d+.055)]],.0028,straw);}
  for(let i=0;i<150;i++){const a=rnd()*6.283,r=.8+Math.sqrt(rnd())*.45,x=Math.cos(a)*r*1.12,z=Math.sin(a)*r*.86+.12,q=rnd()*3.14,l=.04+.07*rnd();b.beam([x-Math.cos(q)*l,.012,z-Math.sin(q)*l],[x+Math.cos(q)*l,.018+rnd()*.012,z+Math.sin(q)*l],.0055,.004,straw);}
  /* the bucket */
  K.basin(b,.165,.27,w+.38,0,.10,steel);b.torus(.163,.0085,steel,w+.38,.268,.10,[Math.PI/2,0,0]);b.tube([[w+.22,.25,.10],[w+.20,.17,.15],[w+.28,.12,.27],[w+.42,.12,.285],[w+.54,.18,.17],[w+.54,.25,.10]],.0045,iron);
 });
}
