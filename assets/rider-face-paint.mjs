/* What a rider may wear on the skin of the face: freckles, face paint, a plaster. Every look is drawn here by strokes on a small
   sheet that is laid round the face like a mask; rider-face-look.mjs lays it on. Our own drawings, nothing from elsewhere.

   The sheet: millimetres on her skin. x = 0 is the middle of the face, + is her left; y = 0 lies under the chin, the tip of the nose
   at 77, the eyes at 113 (x 44 left and right), the brows at 133, the hair begins at 185. */
export const SHEET={wide:225,tall:220};
export const FRECKLES=[{id:'none',label:'No freckles',col:'#b8b1a5'},{id:'few',label:'A few freckles',col:'#b9855c'},{id:'many',label:'Many freckles',col:'#a5693f'},{id:'nose',label:'On the nose',col:'#b9855c'},{id:'all',label:'All over',col:'#935a34'},{id:'spot',label:'Beauty spot',col:'#5b3a28'}];
export const FACE_PAINT=[
 {id:'none',label:'No face paint',col:'#b8b1a5'},{id:'butterfly',label:'Butterfly',col:'#5a76d6'},{id:'tiger',label:'Tiger',col:'#e08a2e'},{id:'kitten',label:'Kitten',col:'#e9a7b4'},{id:'dragon',label:'Dragon scales',col:'#2f8f77'},
 {id:'unicorn',label:'Unicorn',col:'#c9a2e6'},{id:'blaze',label:'Horse blaze',col:'#f2ece0'},{id:'rainbow',label:'Rainbow',col:'#e0605a'},{id:'stars',label:'Golden stars',col:'#e2b545'},{id:'hearts',label:'Little hearts',col:'#d6476a'},
 {id:'flowers',label:'Daisy chain',col:'#f1d65a'},{id:'horseshoe',label:'Lucky horseshoe',col:'#c99a3c'},{id:'snow',label:'Snowflakes',col:'#bfe0f2'},{id:'team',label:'Team stripes',col:'#2f6b4f'},{id:'mud',label:'Mud splashes',col:'#6b4a2f'},
 {id:'plaster',label:'Plaster on the nose',col:'#e2b48c'},{id:'starplaster',label:'Star plaster',col:'#6aa7d8'},
];
const T=Math.PI*2;
/** a small number generator of our own: the same freckles on the same face, always */
function dice(seed){let a=seed>>>0;return ()=>{a=a+0x6d2b79f5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};}
/* ---- the brushes ---- */
function kit(c){
 const K={c,
  /** a brush stroke: thin where it begins, full where it ends (bend in mm to the side) */
  stroke(x0,y0,x1,y1,w,bend=0,col=null){if(col)c.fillStyle=col;const dx=x1-x0,dy=y1-y0,l=Math.hypot(dx,dy)||1,nx=-dy/l,ny=dx/l,n=18,L=[],R=[];
   for(let i=0;i<=n;i++){const t=i/n,b=Math.sin(t*Math.PI)*bend,x=x0+dx*t+nx*b,y=y0+dy*t+ny*b,r=w/2*Math.pow(Math.sin(Math.min(1,t*.62+.02)*Math.PI*.80),1.25)*(t>.86?Math.sqrt(Math.max(0,1-Math.pow((t-.86)/.14,2))):1);L.push([x+nx*r,y+ny*r]);R.push([x-nx*r,y-ny*r]);}
   c.beginPath();c.moveTo(...L[0]);for(const p of L)c.lineTo(...p);for(const p of R.reverse())c.lineTo(...p);c.closePath();c.fill();},
  dot(x,y,r,col){if(col)c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,T);c.fill();},
  line(points,w,col){c.strokeStyle=col;c.lineWidth=w;c.lineCap=c.lineJoin='round';c.beginPath();c.moveTo(...points[0]);for(let i=1;i<points.length;i++){const p=points[i-1],q=points[i],m=[(p[0]+q[0])/2,(p[1]+q[1])/2];c.quadraticCurveTo(...p,...m);}c.lineTo(...points.at(-1));c.stroke();},
  shape(points,col){c.fillStyle=col;c.beginPath();const n=points.length,mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];c.moveTo(...mid(points[n-1],points[0]));for(let i=0;i<n;i++)c.quadraticCurveTo(...points[i],...mid(points[i],points[(i+1)%n]));c.closePath();c.fill();},
  star(x,y,r,turn,col,points=5,inner=.42){c.fillStyle=col;c.beginPath();for(let i=0;i<points*2;i++){const a=turn+i*Math.PI/points+Math.PI/2,q=i%2?r*inner:r;c.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q);}c.closePath();c.lineJoin='round';c.lineWidth=r*.16;c.strokeStyle=col;c.stroke();c.fill();},
  heart(x,y,r,turn,col){c.save();c.translate(x,y);c.rotate(turn);c.scale(r,r);c.fillStyle=col;c.beginPath();c.moveTo(0,-1);c.bezierCurveTo(-1.55,.10,-1.02,1.10,-.42,.98);c.bezierCurveTo(-.14,.94,0,.72,0,.55);c.bezierCurveTo(0,.72,.14,.94,.42,.98);c.bezierCurveTo(1.02,1.10,1.55,.10,0,-1);c.fill();c.restore();},
  daisy(x,y,r,turn,col='#fdfaf2',eye='#e9b52e',n=8){for(let i=0;i<n;i++){const a=turn+i*T/n;c.save();c.translate(x,y);c.rotate(a);c.fillStyle='rgba(120,120,135,.35)';c.beginPath();c.ellipse(r*.60,-r*.03,r*.42,r*.21,0,0,T);c.fill();c.fillStyle=col;c.beginPath();c.ellipse(r*.60,0,r*.40,r*.185,0,0,T);c.fill();c.restore();}K.dot(x,y,r*.27,eye);K.dot(x-r*.06,y+r*.08,r*.10,'rgba(255,240,170,.8)');},
  leaf(x,y,l,turn,col){c.save();c.translate(x,y);c.rotate(turn);c.fillStyle=col;c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(l*.5,l*.34,l,0);c.quadraticCurveTo(l*.5,-l*.34,0,0);c.fill();c.restore();},
  /** the same on both sides of the face */
  both(draw){for(const s of[1,-1]){c.save();c.scale(s,1);draw(s);c.restore();}},
  /** nothing on the eyeballs' rims and the lips stays without paint */
 };return K;
}
const fade=(c,x,y,r0,r1,...stops)=>{const g=c.createRadialGradient(x,y,r0,x,y,r1);stops.forEach(([at,col])=>g.addColorStop(at,col));return g;};
const along=(c,x0,y0,x1,y1,...stops)=>{const g=c.createLinearGradient(x0,y0,x1,y1);stops.forEach(([at,col])=>g.addColorStop(at,col));return g;};
/* ---- the looks ---- */
const LOOKS={
 butterfly(c,K){K.both(()=>{
   const up=[[6,112],[8,126],[20,146],[42,164],[66,170],[82,160],[84,140],[78,122],[62,112],[34,104],[14,104]],low=[[8,102],[22,98],[44,98],[64,100],[72,88],[66,68],[50,58],[34,64],[20,82]];
   K.shape(up,along(c,8,110,80,165,[0,'#8fd3ee'],[.45,'#4f7fd8'],[1,'#5b3aa8']));K.shape(low,along(c,10,100,60,60,[0,'#a7e0ee'],[.5,'#6a6fd6'],[1,'#8a3f9e']));
   c.globalAlpha=.55;K.shape([[16,114],[24,132],[44,148],[62,152],[66,140],[58,126],[40,112]],'#bfeaf5');K.shape([[18,94],[36,92],[52,90],[50,76],[40,72],[28,80]],'#d9c4f2');c.globalAlpha=1;
   const ink='#1d1a33';for(const [a,b,w,d] of [[[7,110],[80,166],3.2,10],[[84,162],[80,122],3.4,-5],[[78,122],[10,103],2.6,-6],[[10,101],[66,102],1.6,-3],[[70,100],[52,58],3.2,-7],[[50,58],[8,101],2.8,-6]])K.stroke(...a,...b,w,d,ink);
   for(const [a,b,w,d] of [[[12,112],[56,160],1.5,7],[[14,111],[74,148],1.5,8],[[16,109],[74,132],1.3,4],[[13,100],[60,84],1.3,4],[[13,99],[48,68],1.3,3]])K.stroke(...a,...b,w,d,ink);
   for(const [x,y,r] of [[76,158,1.7],[80,150,1.5],[80,141,1.3],[77,133,1.1],[69,164,1.5],[61,165,1.2],[66,92,1.4],[66,84,1.3],[63,76,1.2],[58,69,1.0]])K.dot(x,y,r,'#fbfaf4');});
  K.shape([[0,132],[2.6,122],[2.2,104],[0,92],[-2.2,104],[-2.6,122]],'#1d1a33');K.dot(0,133,2.7,'#1d1a33');K.both(()=>K.line([[1,134],[5,146],[12,152]],1.0,'#1d1a33'));K.both(()=>K.dot(12.4,152.4,1.5,'#1d1a33'));},
 tiger(c,K){
  c.fillStyle=fade(c,0,112,16,108,[0,'rgba(240,158,58,.96)'],[.62,'rgba(231,132,38,.95)'],[.86,'rgba(222,112,28,.75)'],[1,'rgba(214,100,24,0)']);c.fillRect(-112,0,225,220);
  K.both(()=>{K.shape([[24,126],[28,140],[46,146],[62,140],[62,132],[46,132]],'rgba(255,250,240,.96)');K.shape([[4,66],[16,74],[34,70],[40,52],[30,32],[14,18],[0,14],[-3,40]],'rgba(255,251,243,.97)');});
  const ink='#1c140f';K.shape([[-9,84],[0,86],[9,84],[7,76],[0,70],[-7,76]],'#2a1a18');K.stroke(0,72,0,58,1.8,0,ink);
  K.both(()=>{for(const [x0,y0,x1,y1,w,d] of [[12,176,6,150,5.5,2],[24,178,14,152,5,3],[40,174,26,156,4.4,3],[88,150,58,150,5.6,4],[92,134,68,136,5.4,3],[94,116,70,118,5.2,-2],[92,98,58,94,6,-4],[86,80,52,82,5.6,-4],[76,60,48,68,5,-4],[62,42,40,54,4.4,-3],[70,166,46,158,4.8,4]])K.stroke(x0,y0,x1,y1,w,d,ink);
   for(const [x,y] of [[18,62],[24,57],[18,53],[27,64],[12,56]])K.dot(x,y,.95,ink);});
  K.stroke(0,182,0,146,5.2,0,ink);},
 kitten(c,K){
  K.shape([[-9,83],[-5,87],[0,86],[5,87],[9,83],[5,76],[0,71],[-5,76]],'#e88a9e');K.dot(-3,82.5,1.3,'rgba(255,235,238,.8)');K.stroke(0,71,0,58,1.5,0,'#3a2a2c');
  K.both(()=>{K.shape([[1,68],[14,70],[24,62],[22,54],[10,54],[2,58]],'rgba(255,252,247,.92)');for(const [y0,y1,x1,d] of [[66,76,78,-3],[62,63,80,1],[58,50,74,3]])K.stroke(x1,y1,24,y0,2.2,d,'#3a2a2c');for(const [x,y] of [[10,63],[15,60],[12,57.5]])K.dot(x,y,.85,'#3a2a2c');
   K.shape([[34,142],[42,172],[64,150],[54,142]],'rgba(255,252,247,.92)');K.shape([[41,146],[45,163],[57,150],[50,146]],'#efa9b6');K.stroke(32,141,43,174,2.2,-2,'#3a2a2c');K.stroke(67,148,43,174,2.2,3,'#3a2a2c');
   K.stroke(62,112,82,122,2.8,-3,'#3a2a2c');});},
 dragon(c,K){K.both(()=>{const R=6.2;for(let row=0;row<14;row++)for(let k=0;k<11;k++){const x=30+k*R*1.72+(row%2)*R*.86,y=58+row*R*1.18,d=Math.hypot((x-76)/36,(y-124)/70);const edge=1.05-d;if(edge<=0||x>104)continue;const near=Math.hypot((x-44)/25,(y-113)/15);if(near<1)continue;
     const s=Math.min(1,edge*2.3),r=R*(.40+.60*s),t=(y-58)/100;c.globalAlpha=Math.min(1,.35+s);
     c.fillStyle='#0f3a36';c.beginPath();c.arc(x,y,r*1.02,0,T);c.fill();c.fillStyle=fade(c,x-r*.2,y+r*.3,r*.05,r*1.05,[0,t>.55?'#f0cf6a':'#8be0b4'],[.45,t>.55?'#c98a2c':'#2f9f7f'],[1,t>.55?'#7a3f1c':'#14594f']);c.beginPath();c.arc(x,y,r*.88,0,T);c.fill();c.fillStyle='rgba(255,255,240,.55)';c.beginPath();c.ellipse(x-r*.25,y+r*.42,r*.26,r*.13,.5,0,T);c.fill();}
    c.globalAlpha=1;K.stroke(22,126,78,146,3.0,5,'#d9a53c');K.stroke(60,108,86,104,2.4,-3,'#d9a53c');});
  for(const [y,r] of [[150,4.4],[160,3.6],[168.5,2.9],[175.5,2.2]]){K.shape([[0,y+r*1.5],[r,y],[0,y-r*1.4],[-r,y]],'#7a3f1c');K.shape([[0,y+r*1.15],[r*.7,y],[0,y-r],[-r*.7,y]],'#f0cf6a');}},
 unicorn(c,K){
  const horn=[[-7.5,148],[0,151],[7.5,148],[3,176],[0,192],[-3,176]];K.shape(horn,along(c,-8,150,8,150,[0,'#e8bd55'],[.45,'#fff3c4'],[1,'#c8902e']));for(let i=0;i<5;i++){const y=153+i*7,w=6.6-i*1.25;K.stroke(-w,y,w,y+3.6,1.5,-1,'#a36f22');}
  K.both(()=>{K.stroke(8,150,62,152,6,9,'#c79be8');K.stroke(9,146,74,140,5.4,9,'#f3a9c8');K.stroke(11,142,82,126,4.6,9,'#9fd4ee');K.daisy(12,150,7.6,.2,'#f7b7d0','#f2d264',6);K.daisy(25,157,5.6,.7,'#d6b6f2','#f2d264',6);K.leaf(33,158,8,.1,'#7cc2a0');K.star(72,150,3.4,.2,'#f6e2a0');K.star(82,138,2.6,.5,'#f6e2a0');
   for(const [x,y,r] of [[62,84,1.5],[66,90,1.1],[57,79,1.1],[69,97,.9],[52,76,.8]])K.dot(x,y,r,'#fdf3ff');K.star(60,91,2.8,.1,'#e9b8dc');});},
 blaze(c,K){const w=[[182,15],[172,17],[160,14],[148,9.5],[136,7],[122,5.6],[108,5.4],[96,7],[86,10],[78,11.5],[70,9]],d=dice(7),L=w.map(([y,r])=>[r+d()*1.4-.7,y]),R=w.map(([y,r])=>[-r+d()*1.4-.7,y]).reverse();
  c.shadowColor='rgba(250,245,234,.85)';c.shadowBlur=9;K.shape([...L,...R],'rgba(250,245,235,.95)');c.shadowBlur=0;
  for(let i=0;i<420;i++){const s=d()<.5?-1:1,k=d()*(w.length-1),j=Math.floor(k),f=k-j,y=w[j][0]*(1-f)+w[j+1][0]*f,r=w[j][1]*(1-f)+w[j+1][1]*f;K.stroke(s*(r-2.2),y+2.4,s*(r+.5+d()*1.1),y-2-d()*2.4,.42,0,'rgba(250,245,235,.8)');}},
 rainbow(c,K){const cols=['#d9484a','#ec8a3a','#f2ce4c','#58ae62','#4a8fd6','#8a5cc0'];c.lineCap='butt';cols.forEach((col,i)=>{c.strokeStyle=col;c.lineWidth=3.05;c.beginPath();c.arc(50,72,23-i*2.9,-.08,Math.PI+.08);c.stroke();});
  for(const [x,y] of [[34,70],[66,70]])for(const [dx,dy,r] of [[-6,0,4.2],[0,2.6,5.2],[6,.2,4.2],[0,-1.6,4.6]])K.dot(x+dx,y+dy,r,'#fbfcff');for(const [x,y] of [[34,68.6],[66,68.6]])K.stroke(x-8,y-2,x+8,y-2,1.6,-1,'rgba(150,175,210,.55)');
  K.star(-46,82,7,.12,'#f2ce4c');K.star(-60,92,3.6,.5,'#ec8a3a');K.star(-58,72,2.8,.2,'#58ae62');K.dot(-37,91,1.3,'#4a8fd6');K.dot(-35,73,1.1,'#d9484a');},
 stars(c,K){const gold=(x,y,r,t)=>{K.star(x,y,r*1.12,t,'#8c5d17');K.star(x,y,r,t,along(c,x-r,y+r,x+r,y-r,[0,'#ffeeb0'],[.45,'#e6b443'],[1,'#b67d22']));};
  for(const [x,y,r,t] of [[72,134,6.4,.2],[80,118,5.2,.5],[76,102,4.4,.1],[66,90,3.7,.4],[54,82,3.0,.2],[44,78,2.4,.5],[62,148,4.6,.4],[50,157,3.4,.1],[39,162,2.5,.3]])gold(x,y,r,t);for(const [x,y,r] of [[74,125,1],[80,109,.9],[71,96,.9],[60,86,.8],[69,142,.9],[56,153,.8],[84,126,.7],[45,160,.7]])K.dot(x,y,r,'#fff0bd');gold(-56,86,3.8,.3);gold(-64,94,2.6,.1);},
 hearts(c,K){const h=(x,y,r,t,col)=>{K.heart(x,y,r,t,col);c.save();c.translate(x,y);c.rotate(t);K.dot(-r*.42,r*.52,r*.17,'rgba(255,240,244,.85)');c.restore();};
  h(48,80,7.4,.16,'#cf3a5e');h(62,88,4.8,-.18,'#ea7f9c');h(60,72,3.4,.3,'#f4b1c2');h(38,90,2.6,-.1,'#ea7f9c');h(70,96,2.6,.2,'#cf3a5e');h(-50,82,5.6,-.16,'#ea7f9c');h(-61,90,3.4,.2,'#cf3a5e');h(-60,75,2.4,-.2,'#f4b1c2');},
 flowers(c,K){K.line([[-74,132],[-60,150],[-40,161],[-18,165],[0,163],[18,165],[40,161],[60,150],[74,132]],1.5,'#4f8a4a');K.both(s=>{for(const [x,y,a] of [[10,165,.8],[24,164,-.9],[36,162,.5],[50,156,-1.2],[62,148,.1],[70,138,-1.4]])K.leaf(x,y,6.4,a,'#6aa85c');});
  K.daisy(0,164,9,.2);K.both(()=>{K.daisy(20,166,6.6,.5);K.daisy(43,160,7.6,.1);K.daisy(63,147,6,.4);K.daisy(74,131,4.6,.2);K.dot(31,165.5,1.6,'#d86a86');K.dot(54,155,1.5,'#d86a86');K.dot(70,140,1.3,'#d86a86');});K.daisy(55,82,5.2,.3);K.leaf(60,79,5,-.6,'#6aa85c');K.dot(47,85,1.1,'#d86a86');},
 horseshoe(c,K){const shoe=(x,y,r,t)=>{c.save();c.translate(x,y);c.rotate(t);const path=()=>{c.beginPath();c.arc(0,0,r,Math.PI*-.34+0,Math.PI*1.34);};c.lineCap='round';c.strokeStyle='#5d3d12';c.lineWidth=r*.62;path();c.stroke();c.strokeStyle=along(c,-r,r,r,-r,[0,'#ffe9a8'],[.4,'#d9a53c'],[1,'#94641d']);c.lineWidth=r*.46;path();c.stroke();for(let i=0;i<7;i++){const a=Math.PI*(-.24+i*1.48/6);K.dot(Math.cos(a)*r,Math.sin(a)*r,r*.075,'#4a2f0d');}c.restore();};
  c.save();c.translate(0,0);shoe(52,80,10.5,Math.PI+.18);c.restore();K.star(67,96,3.2,.2,'#f0cf6a');K.star(38,68,2.4,.4,'#f0cf6a');for(const a of [.2,1.77,3.34,4.91])K.heart(-50+Math.cos(a)*4.6,83+Math.sin(a)*4.6,3.5,a-Math.PI/2,'#3f9a58');K.stroke(-44,68,-50,83,1.6,1.5,'#2f7a45');},
 snow(c,K){const flake=(x,y,r,t,col='#f3fbff')=>{for(let i=0;i<6;i++){const a=t+i*T/6,dx=Math.cos(a),dy=Math.sin(a);K.line([[x,y],[x+dx*r,y+dy*r]],r*.13,col);for(const k of [.48,.74])for(const s of [1,-1]){const b=a+s*.95,l=r*(k<.6?.30:.20);K.line([[x+dx*r*k,y+dy*r*k],[x+dx*r*k+Math.cos(b)*l,y+dy*r*k+Math.sin(b)*l]],r*.10,col);}}K.dot(x,y,r*.13,col);};
  c.fillStyle=fade(c,70,118,4,42,[0,'rgba(150,205,236,.62)'],[1,'rgba(150,205,236,0)']);c.fillRect(20,60,92,110);c.fillStyle=fade(c,-70,118,4,42,[0,'rgba(150,205,236,.62)'],[1,'rgba(150,205,236,0)']);c.fillRect(-112,60,92,110);
  K.both(()=>{flake(70,136,10,.2);flake(78,112,7,.5);flake(66,92,8.2,.05);flake(50,79,5,.4);flake(52,157,6,.3);for(const [x,y,r] of [[82,124,1.2],[60,146,1.1],[73,101,1],[57,86,.9],[43,74,.9],[62,162,1],[42,161,.9],[84,98,.8]])K.dot(x,y,r,'#ffffff');});},
 team(c,K){K.both(()=>{for(const [y,col] of [[86,'#f3ead2'],[78.5,'#2f6b4f'],[71,'#d9a53c']])K.stroke(30,y-1,72,y+7,6.2,-1.5,col);});},
 mud(c,K){const d=dice(41),blob=(x,y,r,k,col)=>{const n=20,pts=[];let q=1;for(let i=0;i<n;i++){q=q*.55+(.72+d()*.56)*.45;const a=i*T/n;pts.push([x+Math.cos(a)*r*k*q,y+Math.sin(a)*r*k*q]);}K.shape(pts,col);},
   mud=(x,y,r)=>{blob(x,y,r,1.16,'rgba(112,80,52,.45)');blob(x,y,r,1,'rgba(88,60,38,.88)');if(r>1.4){blob(x+r*.08,y+r*.12,r,.62,'rgba(122,88,58,.70)');blob(x-r*.25,y-r*.30,r,.30,'rgba(58,38,24,.55)');}},
   splash=(x,y,r,n,far)=>{mud(x,y,r);for(let i=0;i<n;i++){const a=d()*T,q=r*1.2+Math.pow(d(),1.6)*far,s=.22+Math.pow(d(),3)*r*.34*(1-q/(far+r*2));c.save();c.translate(x+Math.cos(a)*q,y+Math.sin(a)*q);c.rotate(a);c.fillStyle='rgba(88,60,38,'+(.65+d()*.3)+')';c.beginPath();c.ellipse(0,0,s*(1.2+d()*1.1),s,0,0,T);c.fill();c.restore();}};
  splash(52,80,6.6,70,30);splash(66,92,3.2,18,12);splash(-58,90,5.4,55,26);splash(-44,74,2.6,16,12);splash(26,160,5.0,50,26);splash(-18,148,2.0,14,12);splash(5,86,2.2,10,9);
  for(const [x0,y0,x1,y1,w] of [[36,97,64,74,3.4],[40,93,66,69,2.2],[34,92,58,71,1.6]])K.stroke(x0,y0,x1,y1,w,2,'rgba(112,80,52,.42)');},
 plaster(c,K){strip(c,K,0,99,42,14.5,.10,'#cf8f6c','#96583a');},
 starplaster(c,K){strip(c,K,52,82,36,14,.42,'#6aa7d8','#4c86b8',true);},
};
function strip(c,K,x,y,w,h,turn,col,dark,stars=false){c.save();c.translate(x,y);c.rotate(turn);const box=(g,r)=>{c.beginPath();c.roundRect(-w/2-g,-h/2-g,w+2*g,h+2*g,r);};
 c.fillStyle='rgba(60,30,20,.30)';c.save();c.translate(.6,-1.0);box(.3,h/2);c.fill();c.restore();c.fillStyle=col;box(0,h/2-.6);c.fill();
 c.strokeStyle='rgba(255,255,255,.22)';c.lineWidth=.7;box(-.7,h/2-1.2);c.stroke();
 if(stars)for(const [sx,sy,r] of [[-13,2.4,2.3],[-10.6,-3.2,1.5],[13,-2.2,2.3],[10.8,3.4,1.5]])K.star(sx,sy,r,.2+sx,'#fdf6d8');
 c.fillStyle=stars?'#8cc0e8':'#f1d3b8';c.beginPath();c.roundRect(-6.6,-h/2+1.3,13.2,h-2.6,1.8);c.fill();c.strokeStyle=dark;c.globalAlpha=.55;c.lineWidth=.45;c.stroke();c.globalAlpha=1;
 for(const s of [-1,1])for(let i=0;i<3;i++)for(let k=0;k<3;k++)if(!stars||k===1)K.dot(s*(9.2+i*2.7),(k-1)*3.4,.42,dark);
 c.restore();}
/** draws a look on a 2d context whose canvas is px × px; false when there is nothing to draw */
export function drawPaint(c,px,id){const look=Object.hasOwn(LOOKS,id)?LOOKS[id]:null;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,px,px);if(!look)return false;const s=px/SHEET.wide;c.setTransform(s,0,0,-px/SHEET.tall,px/2,px);look(c,kit(c));c.setTransform(1,0,0,1,0,0);return true;}
/** freckles: white on black, how strongly the skin is freckled */
export function drawFreckles(c,px,id){c.setTransform(1,0,0,1,0,0);c.fillStyle='#000';c.fillRect(0,0,px,px);if(!FRECKLES.some(f=>f.id===id)||id==='none')return false;c.setTransform(px/SHEET.wide,0,0,-px/SHEET.tall,px/2,px);
 const spot=(x,y,r,a)=>{const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(255,255,255,${a})`);g.addColorStop(.62,`rgba(255,255,255,${a*.86})`);g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);};
 if(id==='spot'){spot(31,57,1.9,1);spot(31,57,1.5,1);c.setTransform(1,0,0,1,0,0);return true;}
 const d=dice(id==='few'?5:id==='nose'?9:17),n={few:85,nose:75,many:300,all:560}[id];
 for(let i=0,made=0;made<n&&i<n*40;i++){const x=(d()*2-1)*(id==='all'?92:78),y=48+d()*(id==='all'?128:74),cheek=Math.exp(-(((Math.abs(x)-40)/20)**2+((y-88)/12)**2)),nose=Math.exp(-((x/13)**2+((y-94)/14)**2)),brow=Math.exp(-((x/46)**2+((y-158)/15)**2)),far=Math.exp(-((x/85)**2+((y-90)/60)**2));
  const p=id==='nose'?nose*1.1:id==='all'?Math.max(cheek,nose,brow*.6,far*.45):Math.max(cheek*.95,nose,id==='many'?brow*.22:0);if(d()>p)continue;if(Math.hypot((Math.abs(x)-44)/20,(y-113)/11)<1||Math.hypot(x/27,(y-46)/12)<1)continue;made++;
  spot(x+d()-.5,y,.55+Math.pow(d(),2.2)*1.15,.30+d()*.62);}
 c.setTransform(1,0,0,1,0,0);return true;}
