/* The black bowl, painted: the glaze as one sees it from above, the outline of a piece, and the gold in the cracks. The page at the bench
   and the bowl in the world wear the same picture. Everything is drawn round 0|0 with the rim at R, y downwards. */
import {SHAPES,GOLD} from './plan.mjs?v=1';
const TAU=Math.PI*2,dice=n=>{const s=Math.sin(n*91.7+17.3)*43758.5453;return s-Math.floor(s);};
/** the outline of a piece as a path */
export function trace(c,id,R){const l=SHAPES[id];c.beginPath();l.forEach(([x,y],i)=>i?c.lineTo(x*R,-y*R):c.moveTo(x*R,-y*R));c.closePath();}
/** the whole bowl without a crack. light: false leaves out the shine of a window, for a bowl that stands in real light */
export function glaze(size,{light=true}={}){
 const e=document.createElement('canvas');e.width=e.height=size;const c=e.getContext('2d'),R=size/2;c.translate(R,R);
 const g=c.createRadialGradient(0,0,0,0,0,R);for(const [k,v]of[[0,'#1c4a43'],[.16,'#163a36'],[.30,'#0e1f22'],[.52,'#0b0e13'],[.80,'#0d0c0e'],[.915,'#26150e'],[.965,'#5a2f17'],[1,'#7a4522']])g.addColorStop(k,v);c.fillStyle=g;c.beginPath();c.arc(0,0,R,0,TAU);c.fill();
 c.save();c.beginPath();c.arc(0,0,R,0,TAU);c.clip();
 /* hare's fur: where the glaze ran down inside, hundreds of fine streaks, rust at the rim and blue further in */
 for(let i=0;i<900;i++){const a=i*2.399963,h=dice(i),k=dice(i+.5),from=.985-.05*h,to=from-.10-.42*k*k,x=Math.cos(a),y=Math.sin(a),q=c.createLinearGradient(x*from*R,y*from*R,x*to*R,y*to*R);q.addColorStop(0,'rgba(150,84,38,.50)');q.addColorStop(.35,h>.55?'rgba(70,96,140,.30)':'rgba(116,72,42,.26)');q.addColorStop(1,'rgba(40,70,110,0)');c.strokeStyle=q;c.lineWidth=R*(.0016+.0052*dice(i+.25));c.beginPath();c.moveTo(x*from*R,y*from*R);c.lineTo(x*to*R+y*R*.006*(h-.5),y*to*R-x*R*.006*(h-.5));c.stroke();}
 /* drops of oil: small silver-blue spots in the dark */
 for(let i=0;i<210;i++){const a=dice(i+300)*TAU,r=(.30+.46*Math.sqrt(dice(i+700)))*R,s=R*(.003+.011*dice(i+900)**2),q=c.createRadialGradient(Math.cos(a)*r,Math.sin(a)*r,0,Math.cos(a)*r,Math.sin(a)*r,s*2);q.addColorStop(0,'rgba(120,150,190,.42)');q.addColorStop(.5,'rgba(70,96,140,.24)');q.addColorStop(1,'rgba(40,60,100,0)');c.fillStyle=q;c.fillRect(Math.cos(a)*r-s*2,Math.sin(a)*r-s*2,s*4,s*4);}
 /* the pool of green glass at the bottom, with its net of cracks no deeper than a hair */
 c.strokeStyle='rgba(150,214,190,.16)';c.lineWidth=Math.max(.6,R*.0022);for(let i=0;i<46;i++){let a=dice(i+40)*TAU,r=dice(i+80)*.24*R,x=Math.cos(a)*r,y=Math.sin(a)*r;c.beginPath();c.moveTo(x,y);for(let k=0;k<4;k++){a+=(dice(i*7+k)-.5)*1.7;x+=Math.cos(a)*R*.035;y+=Math.sin(a)*R*.035;c.lineTo(x,y);}c.stroke();}
 /* the potter's fingers went round */
 for(let i=0;i<9;i++){const r=(.24+i*.085)*R;c.lineWidth=R*.012;c.strokeStyle='rgba(255,255,255,'+(.012+.014*dice(i+5))+')';c.beginPath();c.arc(0,0,r,0,TAU);c.stroke();c.strokeStyle='rgba(0,0,0,.16)';c.beginPath();c.arc(0,0,r+R*.014,0,TAU);c.stroke();}
 if(light){/* a deep bowl: the near wall lies in shade, the far one takes the light of a window */
  const s=c.createLinearGradient(-R*.6,-R*.8,R*.6,R*.8);s.addColorStop(0,'rgba(0,0,0,.42)');s.addColorStop(.42,'rgba(0,0,0,0)');s.addColorStop(1,'rgba(180,200,230,.10)');c.fillStyle=s;c.fillRect(-R,-R,R*2,R*2);
  c.filter='blur('+(R*.018).toFixed(1)+'px)';c.strokeStyle='rgba(236,244,255,.55)';c.lineCap='round';c.lineWidth=R*.055;c.beginPath();c.arc(0,0,R*.74,.26,.98);c.stroke();c.lineWidth=R*.022;c.strokeStyle='rgba(236,244,255,.34)';c.beginPath();c.arc(0,0,R*.62,.38,.80);c.stroke();c.strokeStyle='rgba(214,230,255,.16)';c.lineWidth=R*.035;c.beginPath();c.arc(0,0,R*.80,3.5,4.5);c.stroke();c.filter='none';}
 c.restore();return e;}
/** gold in some of the cracks. which(i) says whether bit i is filled */
export function gold(c,R,which=()=>true,wide=1){
 const bits=GOLD.filter((g,i)=>which(i));if(!bits.length)return;const w=i=>R*(.017+.013*dice(i+11))*wide,run=(dx,dy,k,style)=>{c.strokeStyle=style;for(const [i,g]of bits.entries()){c.lineWidth=w(Math.round((g.x+2)*97+(g.y+2)*31))*k;c.beginPath();c.moveTo(g.a[0]*R+dx,-g.a[1]*R+dy);c.lineTo(g.b[0]*R+dx,-g.b[1]*R+dy);c.stroke();}};
 c.save();c.lineCap='round';c.lineJoin='round';run(R*.004,R*.007,1.25,'rgba(0,0,0,.45)');run(0,0,1.12,'#8a5514');run(0,0,.86,'#d99a35');run(-R*.0022,-R*.0034,.40,'#ffe9a8');c.restore();}
/** open cracks: a dark line, and a thin edge of bare clay */
export function open(c,R,which=()=>true){c.save();c.lineCap='round';for(const [k,s]of[[.018,'rgba(168,140,112,.55)'],[.010,'#050404']]){c.strokeStyle=s;c.lineWidth=R*k;for(const [i,g]of GOLD.entries())if(which(i)){c.beginPath();c.moveTo(g.a[0]*R,-g.a[1]*R);c.lineTo(g.b[0]*R,-g.b[1]*R);c.stroke();}}c.restore();}
