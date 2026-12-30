/* The homes of the living yard, made with the ranch builder's own joinery (assets/ranch-builder-art.js): hen house, duck pond,
   lamb fold, goat rocks, rabbit hutch, pig ark and the garden bed. Doors look along +z. */
export const DOOR={coop:[0,.62,.34],pond:[-1.62,-.62,.10],fold:[0,-.30,.05],rocks:[.1,.2,0],hutch:[-.36,.05,.42],sty:[0,.15,.03]};   // where they go in: x, z and how high the floor is
/** the stones of the goat rocks: x, z, half width, top */
export const STONES=[[.72,.62,.62,.36],[-.42,.52,.66,.72],[.02,-.38,.72,1.16]];
export const POND={x:.12,z:.06,r:1.42,y:.055};
export function createHomes(art){
 const K=art.kit,T=K.T,{oak,aged,iron,steel,stone,soil,straw,leaf,roof,water,glass,cloth}=K.mats,M=K.material;
 const red=M('barn red boards','#b0503c',.90,0,'coated_pine',.74),cream=M('cream boards','#efe3c8',.88,0,'coated_pine',.74),sage=M('sage boards','#a9b697',.90,0,'coated_pine',.74),dark=M('inside of a house','#1c1713',1),tin=M('old corrugated tin','#a7a9a3',.52,.62),
  mud=M('wet mud','#93765a',.70,0,'scanned/forest_ground_04',1.2),rock=M('goat rock','#b4ab9c',.95,0,'scanned/rock_boulder_cracked',1.3),reed=M('reed','#7f8f4a',.9),cat=M('cattail','#5b3b22',.95),lily=M('lily pad','#4d7a42',.62),bloom=M('lily flower','#f6dfe6',.7),wire=M('hutch wire','#8d918f',.5,.75);
 for(const m of[reed,lily,bloom])m.side=T.DoubleSide;
 let k=1;const rnd=()=>(k=(k*16807)%2147483647)/2147483647,seed=n=>{k=n;};
 /** a stone that has lain outside: a ball pushed about by a slow noise, with a flatter top if it should be stood on */
 function boulder(rx,ry,rz,flat=0,n=3){const g=new T.IcosahedronGeometry(1,n),p=g.attributes.position,a=rnd()*9,b=rnd()*9;for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);const f=1+.13*Math.sin(x*2.7+a)*Math.cos(z*2.3+b)+.07*Math.sin(y*5.1+x*3.3+b)+.035*Math.sin(z*9+x*7+a);x*=f;y*=f;z*=f;if(flat&&y>flat)y=flat+(y-flat)*.16;p.setXYZ(i,x*rx,y*ry,z*rz);}g.computeVertexNormals();return g;}
 const ramp=(b,x,z0,z1,y,w)=>{b.box(w,.035,Math.hypot(z1-z0,y),oak,x,y/2+.02,(z0+z1)/2,[Math.atan2(y,z1-z0),0,0],.006);const n=Math.round((z1-z0)/.14);for(let i=1;i<n;i++){const t=i/n;b.box(w-.03,.022,.026,aged,x,y*(1-t)+.05,z0+(z1-z0)*t,[Math.atan2(y,z1-z0),0,0],.004);}};
 const shingles=(b,w,d,x,y,z,rx)=>{b.box(w,.07,d,roof,x,y,z,[rx,0,0],.008);};
 const litter=(b,n,x,z,rx,rz,y=.012)=>{for(let i=0;i<n;i++){const a=rnd()*6.283,r=Math.sqrt(rnd()),h=rnd()*3.14,l=.05+.07*rnd(),px=x+Math.cos(a)*r*rx,pz=z+Math.sin(a)*r*rz;b.beam([px-Math.cos(h)*l,y+rnd()*.012,pz-Math.sin(h)*l],[px+Math.cos(h)*l,y+.006+rnd()*.016,pz+Math.sin(h)*l],.006,.004,straw);}};

 art.extend('yd_coop',b=>{seed(11);const y=.36,w=1.62,d=1.06,h=.92,front=d/2-.06;
  for(const x of[-w/2+.07,w/2-.07])for(const z of[-d/2+.05,front-.01]){b.box(.10,y+h+.16,.10,aged,x,(y+h+.16)/2,z-(z>0?0:0));}
  b.box(w+.04,.06,d+.04,aged,0,y,0);b.box(w-.12,h-.05,d-.12,dark,0,y+h/2+.02,-.05);
  K.boards(b,w-.1,h,.045,red,0,y+h/2+.03,-d/2+.03,true);for(const s of[-1,1])for(let i=0;i<7;i++)b.box(.045,h,(d-.1)/7-.006,red,s*(w/2-.03),y+h/2+.03,-d/2+.05+(i+.5)*(d-.1)/7);
  /* the front: boards round an arched door and a small window */
  for(let i=0;i<10;i++){const x=-w/2+.1+(i+.5)*(w-.2)/10,door=Math.abs(x)<.2,win=x>.36&&x<.70;if(door)b.box((w-.2)/10-.006,h-.56,.045,red,x,y+.56+(h-.56)/2+.03,front);else if(win){b.box((w-.2)/10-.006,.34,.045,red,x,y+.20,front);b.box((w-.2)/10-.006,.22,.045,red,x,y+h-.08,front);}else b.box((w-.2)/10-.006,h,.045,red,x,y+h/2+.03,front);}
  b.torus(.19,.026,cream,0,y+.40,front+.03,null,Math.PI);for(const s of[-1,1])b.box(.045,.40,.04,cream,s*.19,y+.21,front+.03);b.box(.36,.34,.012,dark,0,y+.22,front-.03);
  for(const [x,v,l]of[[.53,0,.36],[.36,1,.36],[.70,1,.36]])v?b.box(.035,l,.05,cream,x,y+.545,front+.01):0;for(const q of[.37,.72])b.box(.38,.035,.05,cream,.53,y+q,front+.01);for(let i=0;i<6;i++)b.cylinder(.0035,.0035,.33,steel,.40+i*.053,y+.545,front,null,6);for(let i=0;i<5;i++)b.cylinder(.0035,.0035,.33,steel,.53,y+.42+i*.063,front,[0,0,Math.PI/2],6);
  /* the roof with its ridge, and the gables under it */
  for(const s of[-1,1])shingles(b,w+.30,.80,0,y+h+.25,s*.335,s*.62);b.box(w+.32,.05,.12,aged,0,y+h+.475,0);for(const s of[-1,1]){const g=new T.Shape();g.moveTo(-d/2,0);g.lineTo(d/2,0);g.lineTo(0,.40);g.closePath();b.mesh(new T.ExtrudeGeometry(g,{depth:.045,bevelEnabled:false}),red,s*(w/2-.03)+(s>0?-.02:-.025),y+h+.05,0,[0,Math.PI/2,0]);}
  /* the nest box at the side, with a lid one can lift */
  b.box(.36,.34,.70,red,-w/2-.17,y+.26,-.04);b.box(.44,.035,.80,cream,-w/2-.17,y+.455,-.04,[0,0,.22]);for(const z of[-.24,.16])b.box(.05,.05,.016,iron,-w/2-.02,y+.51,z);
  ramp(b,0,front+.04,front+.96,y-.01,.30);litter(b,120,.1,1.05,.9,.5);K.basin(b,.17,.07,.92,0,.86,steel);for(let i=0;i<40;i++){const a=rnd()*6.3,r=Math.sqrt(rnd())*.13;b.sphere(.010,.007,.010,straw,.92+Math.cos(a)*r,.075,.86+Math.sin(a)*r);}
 });

 art.extend('yd_pond',b=>{seed(23);const {x:cx,z:cz,r}=POND;
  b.cylinder(r+.12,r+.2,.05,mud,cx,.012,cz,null,48);const w=water.clone();w.name='Yard | pond water';w.color.set('#2b4640');w.opacity=.86;b.mesh(new T.CircleGeometry(r+.04,56),w,cx,POND.y,cz,[-Math.PI/2,0,0]);
  for(let i=0;i<25;i++){const a=i/25*6.283+rnd()*.1,q=r+.10+rnd()*.07,s=.13+.10*rnd();if(Math.abs(Math.atan2(Math.sin(a-.6),Math.cos(a-.6)))<.27)continue;b.mesh(boulder(s*1.15,s*.72,s,0,2),rock,cx+Math.cos(a)*q,.05,cz+Math.sin(a)*q,[0,rnd()*6,0]);}   // one flat place to walk in and out
  for(const [a0,n]of[[2.4,13],[4.35,10]])for(let i=0;i<n;i++){const a=a0+(rnd()-.5)*.62,q=r-.12+rnd()*.32,x=cx+Math.cos(a)*q,z=cz+Math.sin(a)*q,h=.65+.55*rnd(),lx=(rnd()-.5)*.22,lz=(rnd()-.5)*.22;b.tube([[x,.02,z],[x+lx*.3,h*.55,z+lz*.3],[x+lx,h,z+lz]],.0065,reed);if(i%3===0)b.mesh(new T.CapsuleGeometry(.021,.11,4,8),cat,x+lx,h+.02,z+lz,[lz*.5,0,-lx*.5],null,false);
   for(let j=0;j<2;j++){const g=new T.PlaneGeometry(.022,h*.9,1,5),p=g.attributes.position,bend=.16+.2*rnd();for(let v=0;v<p.count;v++){const t=p.getY(v)/(h*.9)+.5;p.setZ(v,bend*t*t);p.setX(v,p.getX(v)*(1-t*.75));}g.computeVertexNormals();b.mesh(g,reed,x+(rnd()-.5)*.08,h*.45,z+(rnd()-.5)*.08,[0,rnd()*6.28,0],null,false);}}
  for(const [x,z,s]of[[-.52,.62,.15],[-.72,.40,.12],[-.30,.80,.11],[.62,-.74,.14],[.84,-.52,.11]]){const g=new T.CircleGeometry(s,20,.35,5.6);b.mesh(g,lily,cx+x,POND.y+.008,cz+z,[-Math.PI/2,0,rnd()*6],null,false);}
  for(const [x,z]of[[-.52,.62],[.70,-.66]])for(let q=0;q<2;q++)for(let i=0;i<8;i++){const a=i/8*6.283+q*.39,l=.052-.014*q;b.sphere(.016,.007,l,bloom,cx+x+Math.sin(a)*l*.72,POND.y+.024+.014*q,cz+z+Math.cos(a)*l*.72,[-(.5+.45*q),a,0]);}
  /* the little house on the bank */
  const hx=-1.72,hz=-.86;b.box(.74,.05,.62,aged,hx,.07,hz);b.box(.60,.40,.46,dark,hx,.29,hz-.02);for(let i=0;i<5;i++)b.box(.036,.42,.094,sage,hx-.31,.30,hz-.19+i*.10);for(let i=0;i<5;i++)b.box(.036,.42,.094,sage,hx+.31,.30,hz-.19+i*.10);K.boards(b,.62,.42,.036,sage,hx,.30,hz-.25,true);for(const s of[-1,1])b.box(.17,.42,.036,sage,hx+s*.215,.30,hz+.23);b.box(.27,.12,.036,sage,hx,.45,hz+.23);for(const s of[-1,1])shingles(b,.84,.46,hx,.62,hz+s*.19,s*.66);b.box(.86,.035,.08,aged,hx,.755,hz);for(const s of[-1,1]){const g=new T.Shape();g.moveTo(-.25,0);g.lineTo(.25,0);g.lineTo(0,.215);g.closePath();b.mesh(new T.ExtrudeGeometry(g,{depth:.036,bevelEnabled:false}),sage,hx+s*.31-.018,.505,hz,[0,Math.PI/2,0]);}
 });

 art.extend('yd_fold',b=>{seed(37);const w=2.3,d=1.5;
  for(const x of[-w/2,w/2])for(const [z,h]of[[-d/2,1.18],[d/2,1.52]])b.box(.11,h+.06,.11,aged,x,(h-.02)/2,z);b.box(w+.1,.09,.09,aged,0,1.20,-d/2);b.box(w+.1,.09,.09,aged,0,1.54,d/2);
  K.boards(b,w,1.06,.04,cream,0,.58,-d/2+.02,true);for(const s of[-1,1])for(let i=0;i<9;i++){const z=-d/2+(i+.5)*d/9;b.box(.04,.98+.036*i,d/9-.006,cream,s*(w/2-.01),.53+.018*i,z);}
  shingles(b,w+.42,d+.55,0,1.47,.03,-.222);litter(b,330,0,-.05,w/2-.12,d/2-.06,.02);b.box(w-.16,.05,d-.12,straw,0,.006,-.04,null,.02);
  /* a hay rack on the back wall */
  for(let i=0;i<9;i++)b.beam([-.52+i*.13,.44,-d/2+.08],[-.52+i*.13,.86,-d/2+.34],.018,.018,oak);b.box(1.16,.03,.03,oak,0,.87,-d/2+.35);b.box(1.16,.03,.03,oak,0,.44,-d/2+.08);for(let i=0;i<70;i++){const x=-.5+rnd(),y=.52+rnd()*.36,z=-d/2+.10+(y-.44)*.45*rnd();b.beam([x-.09,y,z],[x+.09,y+(rnd()-.5)*.12,z+(rnd()-.5)*.07],.007,.005,straw);}
  /* two woven hurdles, set like open arms */
  for(const s of[-1,1]){const f=new K.Model('Hurdle');for(let i=0;i<4;i++)f.box(.045,.80,.045,aged,-.54+i*.36,.36,0);for(let r=0;r<7;r++)f.tube(Array.from({length:7},(_,i)=>[-.58+i*.193,.13+r*.09,((i+r)%2?1:-1)*.030]),.014,oak);b.add(f.finish(),s*(w/2+.42),0,d/2+.40,s*-.85);}
  K.basin(b,.22,.12,1.42,0,1.18,steel);b.cylinder(.19,.19,.012,water,1.42,.10,1.18);
 });

 art.extend('yd_rocks',b=>{seed(51);STONES.forEach(([x,z,r,top],i)=>{const flat=.72,ry=top/(flat+.02);b.mesh(boulder(r*1.08,ry,r,flat,4),rock,x,0,z,[0,i*1.9,0]);});
  for(const [x,z,s]of[[1.32,.2,.20],[-1.18,.05,.24],[-1.02,1.08,.15],[.42,1.35,.13],[1.0,-.72,.22],[-.86,-.94,.19]])b.mesh(boulder(s*1.2,s*.8,s,0,2),rock,x,.02,z,[0,rnd()*6,0]);
  for(let i=0;i<9;i++){const a=rnd()*6.28,r=1.05+rnd()*.35,x=Math.cos(a)*r,z=Math.sin(a)*r;for(let j=0;j<7;j++){const h=.16+.16*rnd(),dx=(rnd()-.5)*.2,dz=(rnd()-.5)*.2;b.tube([[x,0,z],[x+dx*.4,h*.6,z+dz*.4],[x+dx,h,z+dz]],.005,leaf);}}
 });

 art.extend('yd_hutch',b=>{seed(67);const w=1.44,d=.62,y=.40,h=.56;
  for(const x of[-w/2,w/2])for(const z of[-d/2,d/2])b.box(.06,y+h+(z>0?.12:0),.06,aged,x,(y+h+(z>0?.12:0))/2,z);for(const v of[y,y+h])b.box(w,.045,d,oak,0,v,0);K.boards(b,w-.06,h,.03,sage,0,y+h/2,-d/2+.01,true);for(const s of[-1,1])b.box(.03,h,d-.05,sage,s*(w/2-.01),y+h/2,0);b.box(.03,h,d-.05,sage,-.10,y+h/2,0);
  b.box(.58,h-.05,d-.1,dark,-.41,y+h/2,-.03);for(const s of[-1,1])b.box(.13,h-.03,.03,sage,-.41+s*.235,y+h/2,d/2-.02);b.box(.35,.2,.03,sage,-.41,y+h-.10,d/2-.02);b.torus(.17,.016,cream,-.41,y+.21,d/2,null,Math.PI);
  /* the wired side, its frame and a wisp of hay inside */
  for(const v of[y+.04,y+h-.04])b.box(.78,.04,.035,cream,.30,v,d/2);for(const x of[-.07,.67])b.box(.04,h,.035,cream,x,y+h/2,d/2);for(let i=0;i<15;i++)b.cylinder(.003,.003,h-.07,wire,-.03+i*.047,y+h/2,d/2,null,5);for(let i=0;i<9;i++)b.cylinder(.003,.003,.72,wire,.30,y+.07+i*.053,d/2,[0,0,Math.PI/2],5);
  for(let i=0;i<70;i++){const x=-.04+rnd()*.66,z=-d/2+.06+rnd()*(d-.16),q=rnd()*3;b.beam([x-.06*Math.cos(q),y+.03+rnd()*.05,z-.06*Math.sin(q)],[x+.06*Math.cos(q),y+.03+rnd()*.07,z+.06*Math.sin(q)],.006,.005,straw);}
  shingles(b,w+.24,d+.34,0,y+h+.13,.0,-.19);ramp(b,-.41,d/2,d/2+.78,y-.01,.24);litter(b,50,-.3,1.0,.5,.35);
  b.cylinder(.03,.03,.14,glass,.56,y+.30,d/2+.05);b.cylinder(.006,.006,.08,steel,.56,y+.20,d/2+.04,[.6,0,0],6);
 });

 art.extend('yd_sty',b=>{seed(83);const r=.84,l=1.36;
  /* the ark: one sheet of corrugated tin, bent into a half round */
  {const n=88,s=new T.Shape(),pt=(i,o)=>{const a=Math.PI*i/n,q=r+o+.014*Math.sin(i*1.43);return [Math.cos(a)*q,Math.sin(a)*q*1.02];};for(let i=0;i<=n;i++){const [x,y]=pt(i,.012);i?s.lineTo(x,y):s.moveTo(x,y);}for(let i=n;i>=0;i--){const [x,y]=pt(i,-.004);s.lineTo(x,y);}s.closePath();b.mesh(new T.ExtrudeGeometry(s,{depth:l,bevelEnabled:false,curveSegments:1}),tin,0,.02,-l/2-.12);}
  const wall=(z,door)=>{const n=11;for(let i=0;i<n;i++){const x=-r+.06+(i+.5)*(2*r-.12)/n,h=Math.sqrt(Math.max(0,(r-.03)**2-x*x)),low=door&&Math.abs(x)<.30?.56:0;if(h-low>.05)b.box((2*r-.12)/n-.006,h-low,.04,aged,x,low+(h-low)/2+.02,z);}};wall(-l/2-.02-.06,false);wall(l/2-.20,true);b.box(.66,.05,.055,oak,0,.575,l/2-.19);for(const s of[-1,1])b.box(.05,.57,.055,oak,s*.31,.30,l/2-.19);{const g=new T.CircleGeometry(r-.05,36,0,Math.PI);b.mesh(g,dark,0,.02,-l/2+.02);}b.box(1.40,.05,l-.2,straw,0,.012,-.1,null,.02);litter(b,190,0,.5,.7,.55,.02);
  /* where they lie on warm days */
  {const g=new T.CircleGeometry(1,40),p=g.attributes.position;for(let i=1;i<p.count;i++){const a=Math.atan2(p.getY(i),p.getX(i)),q=1+.10*Math.sin(a*3+1)+.06*Math.sin(a*5);p.setXY(i,p.getX(i)*q*.84,p.getY(i)*q*.56);}b.mesh(g,mud,1.02,.022,1.18,[-Math.PI/2,0,.4]);const w=water.clone();w.name='Yard | puddle';w.color.set('#2c2118');w.opacity=.80;b.mesh(new T.CircleGeometry(.36,28),w,1.06,.030,1.2,[-Math.PI/2,0,0],[1.3,.8,1]);}
  b.box(.78,.05,.26,oak,-.98,.05,1.02,[0,.3,0]);for(const s of[-1,1])b.box(.78,.16,.03,oak,-.98+s*.035,.11,1.02+s*.125,[s*.25,.3,0]);for(const s of[-1,1])b.box(.03,.17,.30,oak,-.98+s*.37,.11,1.02-s*.115,[0,.3,0]);
 });

 art.extend('yd_bed',b=>{seed(97);const w=2.05,d=1.12,h=.30;for(const s of[-1,1]){for(const v of[.08,.225]){b.box(w,.135,.055,oak,0,v,s*d/2);b.box(.055,.135,d,oak,s*w/2,v,0);}for(const q of[-1,1])b.box(.085,.37,.085,aged,s*(w/2-.03),.15,q*(d/2-.03));}
  const g=new T.PlaneGeometry(w-.08,d-.08,60,34);g.rotateX(-Math.PI/2);const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),e=Math.min(1,(w/2-.05-Math.abs(x))*9)*Math.min(1,(d/2-.05-Math.abs(z))*9);p.setY(i,h-.05+e*(.045*(.5+.5*Math.cos(z*Math.PI*2/.34))+.010*Math.sin(x*23+z*9)+.012*Math.sin(x*57)*Math.cos(z*49)));}g.computeVertexNormals();b.mesh(g,soil);b.box(w-.1,.2,d-.1,soil,0,.12,0,null,.01);
  /* a small slate on a stick */
  b.box(.028,.42,.028,oak,w/2-.12,.40,d/2-.09);const s=M('slate','#39423f',.85);b.box(.20,.13,.014,s,w/2-.12,.58,d/2-.07,[-.12,0,0],.004);b.box(.22,.15,.008,oak,w/2-.12,.58,d/2-.078,[-.12,0,0],.004);
 });
}
