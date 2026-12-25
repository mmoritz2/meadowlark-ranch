// What people left beside the lanes: carts, barrels, firewood, a trough, cairns, an old post. Every piece is laid into a
// pile() (town-dress.mjs), so a whole stretch of lane stays one mesh on the lookouts' stone, timber, steel and water.
import {PLAIN,STONE,STEEL,WATER,stoneArrays,turned} from './landmark-dress.mjs?v=phone-memory-1';
import {plank,upright} from './town-dress.mjs?v=phone-memory-1';
const fract=v=>v-Math.floor(v),chance=(a,b=0)=>fract(Math.sin(a*127.1+b*311.7+5.3)*43758.5453),mix=(a,b,t)=>a+(b-a)*t;
const IRON='#4b4640',OAK=['#8b7a62','#9a886e','#7c6d58'],STAVE=['#8f7352','#9c8060','#836a4c'],PALE=['#b89a70','#a98c66','#c4a67c'];
const round=(r,k,n=8,rough=.12)=>Array.from({length:n},(_,i)=>{const a=-i/n*Math.PI*2,q=r*(1-rough/2+rough*chance(k,i));return[Math.cos(a)*q,Math.sin(a)*q];});
const square=w=>[[w/2,w/2],[w/2,-w/2],[-w/2,-w/2],[-w/2,w/2]];
const flat=corners=>{const P=[],N=[];for(let i=1;i<corners.length-1;i++)for(const q of[corners[0],corners[i],corners[i+1]]){P.push(...q);N.push(0,1,0);}return{position:P,normal:N};};
const stones=new Map(),stone=(k,n=3)=>{k=1+Math.floor(Math.abs(k))%17;const key=k*10+n;if(!stones.has(key))stones.set(key,stoneArrays(k,n));return stones.get(key);};

/** A place to build in: x, y and z are its own, turned by yaw (z runs along the lane) and, with tilt, lying on the slope. */
function place(T,p,{x,z,yaw,ground,tilt=0,reach=.7,y=null}){
 const q=new T.Quaternion().setFromEuler(new T.Euler(0,yaw,0)),X=[Math.cos(yaw),-Math.sin(yaw)],Z=[Math.sin(yaw),Math.cos(yaw)],g=(a,b)=>ground(x+X[0]*a+Z[0]*b,z+X[1]*a+Z[1]*b);
 const mid=(g(reach,0)+g(-reach,0)+g(0,reach)+g(0,-reach))/4,base=y===null?mid:y;
 if(tilt)q.multiply(new T.Quaternion().setFromEuler(new T.Euler(-Math.atan2(g(0,reach)-g(0,-reach),2*reach)*tilt,0,Math.atan2(g(reach,0)-g(-reach,0),2*reach)*tilt)));
 const v=new T.Vector3(),turnOf=e=>e?e.isQuaternion?e:new T.Quaternion().setFromEuler(new T.Euler(e[0]||0,e[1]||0,e[2]||0,e[3]||'XYZ')):new T.Quaternion();
 const make=(origin,own)=>({
  add(shape,{at=[0,0,0],turn=null,...rest}={}){v.set(...at).applyQuaternion(own);p.add(shape,{...rest,at:[origin.x+v.x,origin.y+v.y,origin.z+v.z],turn:own.clone().multiply(turnOf(turn))});},
  within(at,turn){v.set(...at).applyQuaternion(own);return make(origin.clone().add(v),own.clone().multiply(turnOf(turn)));}});
 return{...make(new T.Vector3(x,base,z),q),low:(a,b)=>g(a,b)-base};
}
const lathe=(T,line,n)=>{const g=turned(T,line,n),s={position:g.attributes.position.array,normal:g.attributes.normal.array};g.dispose();return s;};
const hoop=(T,r,h,thick=.012,n=20)=>lathe(T,[[r-.002,-h/2],[r+thick,-h/2],[r+thick,h/2],[r-.002,h/2]],n);

/** A barrel of staves, fat in the middle, with four iron hoops; closed with a lid or open with rain water in it. */
export function barrel(T,at,{k=1,high=.86,r=.30,open=false}={}){
 const n=15,rows=6,wide=t=>r*(.835+.165*Math.sin(Math.PI*mix(.06,.94,t))),step=Math.PI*2/n;
 for(let s=0;s<n;s++){const P=[],N=[],a=s*step+.008,b=(s+1)*step-.008;
  for(let i=0;i<rows;i++){const t=i/rows,u=(i+1)/rows,A=wide(t),B=wide(u),c=[[Math.cos(a)*A,t*high,Math.sin(a)*A],[Math.cos(a)*B,u*high,Math.sin(a)*B],[Math.cos(b)*B,u*high,Math.sin(b)*B],[Math.cos(b)*A,t*high,Math.sin(b)*A]],m=(a+b)/2,up=(A-B)/(high/rows),l=Math.hypot(1,up);for(const j of[0,1,2,0,2,3]){P.push(...c[j]);N.push(Math.cos(m)/l,up/l,Math.sin(m)/l);}}
  at.add({position:P,normal:N},{hex:STAVE[Math.floor(chance(k,s)*3)],shade:.86+chance(k+3,s)*.26});}
 for(const t of[.07,.25,.75,.93])at.add(hoop(T,wide(t)+.004,.042),{at:[0,t*high,0],hex:'#6b6f66',kind:STEEL,shade:.62+chance(k,t*50)*.2,round:true});
 const R=wide(1);at.add(lathe(T,[[R,0],[R-.026,0],[R-.03,-.12]],n),{at:[0,high,0],hex:STAVE[0],shade:.72,round:true});
 const disc=q=>Array.from({length:n},(_,i)=>{const a=-i/n*Math.PI*2;return[Math.cos(a)*q,0,Math.sin(a)*q];});
 if(open)at.add(flat(disc(R-.027)),{at:[0,high-.085,0],hex:'#22343a',kind:WATER});
 else{at.add(flat(disc(R-.027)),{at:[0,high-.035,0],hex:STAVE[1],shade:.95});at.add(plank(R*1.7,.024,.075),{at:[0,high-.022,0],turn:[0,chance(k,9)*3,0],hex:STAVE[2]});}
}
/** One split or round log along z with pale sawn ends. */
export function log(T,at,{k,at:pos,r=.085,long=1.1,turn=0}){
 const wedge=chance(k,1)>.45,o=wedge?[[0,-.62],[-.98,.05],[-.62,.62],[0,.86],[.62,.62],[.98,.05]].map(q=>[q[0]*r*(.92+.16*chance(k,q[0]*9)),q[1]*r]):round(r,k,8,.10),s=at.within(pos,[Math.PI/2,0,0]).within([0,-long/2,0],[0,wedge?turn:chance(k,2)*6,0]);
 s.add(upright(o,[[0,1],[long,.95]]),{hex:['#7b6a55','#87745b','#6d6050','#8f7d63'][Math.floor(chance(k,3)*4)],shade:.82+chance(k,4)*.3,round:!wedge});
 for(const e of[0,1]){const w=(e?.95:1)*.90,c=o.map(q=>[q[0]*w,0,q[1]*w]),y=e?long+.004:-.004;s.add(flat(e?c:c.map(q=>[q[0],0,-q[2]]).reverse()),{at:[0,y,0],turn:e?null:[Math.PI,0,0],hex:PALE[Math.floor(chance(k,5+e)*3)],kind:PLAIN,shade:.55+chance(k,7+e)*.3});}
}
export function woodpile(T,p,o){
 const k=Math.round(o.x*3+o.z),at=place(T,p,{...o,tilt:1});
 for(const z of[-.34,.34])at.add(upright(round(.05,k+z,7),[[0,1],[1.6,.9]]),{at:[-.8,.045,z],turn:[0,0,-Math.PI/2],hex:OAK[2],round:true,shade:.8});
 for(const x of[-1,1])for(const z of[-.36,.36])at.add(upright(round(.042,k+x*3+z,7),[[-.45,1.1],[1.08+chance(k,x+z)*.12,.86],[1.12+chance(k,x+z)*.12,.5]]),{at:[x*.80,0,z],turn:[0,0,-x*.05],hex:OAK[1],round:true});
 const rows=4+Math.floor(chance(k,1)*2.4);
 for(let j=0;j<rows;j++){const n=j%2?8:9,gone=j===rows-1?Math.floor(chance(k,2)*4)+1:0;for(let i=gone;i<n;i++){const q=k+j*31+i*7,r=.080+chance(q,8)*.013;log(T,at,{k:q,r,long:1.02+chance(q,9)*.16,at:[(i-(n-1)/2)*.166+(chance(q,10)-.5)*.012,.165+j*.142+(chance(q,11)-.5)*.012,(chance(q,12)-.5)*.09],turn:Math.floor(chance(q,13)*4)*Math.PI/2+.3});}}
}
export function barrels(T,p,o){
 const k=Math.round(o.x*3+o.z);
 for(const s of[0,1]){const d=(s*.70-.35),x=o.x+Math.sin(o.yaw)*d,z=o.z+Math.cos(o.yaw)*d,at=place(T,p,{...o,x,z,reach:.25});barrel(T,at.within([0,-.03,0],[(chance(k,s)-.5)*.07,chance(k,s+2)*6,(chance(k,s+4)-.5)*.07]),{k:k+s,high:.86-s*.07,r:.31-s*.015,open:s===1});}
}
export function wheel(T,at,{r=.60}={}){
 at.add(lathe(T,[[r-.115,-.036],[r-.02,-.036],[r-.02,.036],[r-.115,.036],[r-.115,-.036]],24),{hex:OAK[2],round:true,shade:.95});
 at.add(lathe(T,[[r-.021,-.034],[r,-.034],[r,.034],[r-.021,.034]],24),{hex:'#5e6461',kind:STEEL,round:true,shade:.72});
 at.add(lathe(T,[[0,-.15],[.062,-.15],[.10,-.06],[.105,.06],[.066,.17],[0,.17]],12),{hex:OAK[0],round:true});for(const y of[-.09,.10])at.add(hoop(T,.088,.022,.010,12),{at:[0,y,0],hex:'#5e6461',kind:STEEL,shade:.6,round:true});
 for(let i=0;i<12;i++){const a=i/12*Math.PI*2,L=r-.19;at.add(plank(L,.044,.05,.01),{at:[Math.cos(a)*(.09+L/2),0,Math.sin(a)*(.09+L/2)],turn:[0,-a,0],hex:OAK[i%2],shade:.92+chance(i,3)*.16});}
}
/** A two-wheeled farm cart left standing on its shafts, with something still in it. */
export function cart(T,p,o){
 const k=Math.round(o.x*3+o.z),R=.60,at=place(T,p,{...o,tilt:1,reach:.8}),bed=at.within([0,R,0],[Math.asin(.63/2.45),0,0]);
 for(const s of[-1,1])wheel(T,at.within([s*.70,R-.02,0],[0,0,-Math.PI/2*s]).within([0,0,0],[0,chance(k,s)*.5,0]),{r:R});
 bed.add(plank(1.38,.085,.085,.01),{hex:OAK[2],shade:.8});
 for(const s of[-1,1]){bed.add(plank(.075,.10,2.16,.01),{at:[s*.40,.092,0],hex:OAK[2],shade:.9});bed.add(upright(round(.046,k+s,8,.06),[[0,1],[1.0,.92],[1.75,.62]]),{at:[s*.40,.085,.72],turn:[Math.PI/2,0,-s*.045],hex:OAK[0],round:true});}
 for(const z of[-.95,-.3,.35,.98])bed.add(plank(1.06,.05,.07,.008),{at:[0,.165,z],hex:OAK[2],shade:.75});
 for(let i=0;i<6;i++)bed.add(plank(.170,.026,2.12,.005),{at:[(i-2.5)*.176,.203,0],hex:OAK[i%3],shade:.86+chance(k,i)*.26});
 for(const s of[-1,1]){for(const h of[0,1])bed.add(plank(.026,.165,2.14,.005),{at:[s*.545,.30+h*.18,0],hex:OAK[(h+1)%3],shade:.88+chance(k,h+s+20)*.24});for(const z of[-.92,-.05,.85])bed.add(plank(.045,.46,.06,.006),{at:[s*.582,.345,z],hex:OAK[2],shade:.8});
  bed.add(plank(.012,.035,.24,.003),{at:[s*.610,.42,.85],hex:IRON,kind:STEEL});}
 for(const[z,rows]of[[1.045,2],[-1.045,1]])for(let h=0;h<rows;h++)bed.add(plank(1.06,.165,.026,.005),{at:[0,.30+h*.18,z],hex:OAK[h],shade:.9+chance(k,h+z)*.2});
 if(o.load==='stones')for(let i=0;i<13;i++)bed.add(stone(k+i,2),{at:[(chance(k,i+40)-.5)*.72,.30+(i>8?.17:0),.75-(i%9)*.13],size:[.20+chance(k,i)*.16,.16+chance(k,i+9)*.09,.18+chance(k,i+5)*.14],turn:[0,chance(k,i+3)*6,0],hex:'#b08a66',kind:STONE});
 else for(let j=0;j<3;j++)for(let i=0;i<5-j;i++)log(T,bed,{k:k+j*9+i,r:.088,long:1.25+chance(k,i+j*5)*.25,at:[(i-(4-j)/2)*.18,.31+j*.15,.22+(chance(k,i+j*7)-.5)*.16],turn:chance(k,i)*6});
}
export function trough(T,p,o){
 const g=o.ground,far=[[-.9,-.3],[.9,-.3],[-.9,.3],[.9,.3]].map(([a,b])=>g(o.x+Math.cos(o.yaw)*a+Math.sin(o.yaw)*b,o.z-Math.sin(o.yaw)*a+Math.cos(o.yaw)*b)),y=Math.max(...far)-.02,at=place(T,p,{...o,y}),w=1.9,d=.62;
 const b=(L,H,D,X,Y,Z,s=1)=>at.add(plank(L,H,D,.008),{at:[X,Y,Z],hex:OAK[2],shade:s});
 for(const s of[-1,1]){b(w,.24,.05,0,.22,s*d/2);b(w,.24,.05,0,.47,s*d/2,1.08);for(const X of[-w*.36,w*.36])b(.09,.95,.05,X,.13,s*(d/2+.05),.8);b(.05,.48,d,s*(w/2-.03),.345,0,.95);b(.10,.55,d+.1,s*w*.33,-.17,0,.7);}b(w-.06,.06,d,0,.13,0,.6);
 at.add(flat([[-w/2+.05,0,-d/2+.02],[-w/2+.05,0,d/2-.02],[w/2-.05,0,d/2-.02],[w/2-.05,0,-d/2+.02]]),{at:[0,.505,0],hex:'#22343a',kind:WATER});
 at.add(upright(square(.15),[[-.6,1],[1.22,1],[1.27,.6]]),{at:[1.12,0,0],hex:OAK[0]});at.add(upright(round(.024,3,8,0),[[0,1],[.36,1]]),{at:[1.06,.98,0],turn:[0,0,Math.PI/2+.12],hex:'#5e6461',kind:STEEL,round:true});at.add(upright(round(.024,3,8,0),[[0,1],[.13,1.1]]),{at:[.715,.95,0],turn:[Math.PI,0,0],hex:'#5e6461',kind:STEEL,round:true});
}
/** Flat stones laid one on the other by people who came past, each a little smaller, wedged at the foot. */
export function cairn(T,p,o){
 const k=Math.round(o.x*3+o.z),at=place(T,p,{...o,reach:.35}),hex=o.country==='desert'?['#b58a62','#a87a54','#bf9870']:['#9b968b','#8b877e','#a8a297'];let y=-.10,x=0,z=0;
 for(let i=0;i<8;i++){const t=i/7,w=mix(.98,.24,t**.8)*(.92+chance(k,i)*.16),h=mix(.27,.13,t)*(.85+chance(k,i+20)*.35);at.add(stone(k+i*5),{at:[x,y+h/2,z],size:[w,h*1.22,w*(.74+chance(k,i+30)*.2)],turn:[(chance(k,i+4)-.5)*.10,chance(k,i+10)*6,(chance(k,i+6)-.5)*.10],hex:hex[i%3],kind:STONE,shade:.84+chance(k,i+50)*.3});y+=h*.93;x+=(chance(k,i+60)-.5)*.07;z+=(chance(k,i+70)-.5)*.07;}
 for(let i=0;i<7;i++){const a=i*.9+chance(k,i+80)*.6,r=.50+chance(k,i+81)*.16,s=.16+chance(k,i+82)*.18,X=Math.cos(a)*r,Z=Math.sin(a)*r;at.add(stone(k+i*3),{at:[X,at.low(X,Z)+s*.18,Z],size:[s*1.3,s*.8,s],turn:[0,a*2,0],hex:hex[(i+1)%3],kind:STONE});}
}
export function leanpost(T,p,o){
 const k=Math.round(o.x*3+o.z),at=place(T,p,{...o,reach:.3});
 at.add(upright(round(.085,k,9),[[-.4,1.05],[.6,1],[1.12,.94],[1.20,.55]]),{turn:[.24,0,.12],hex:'#8c7a62',round:true});
 for(const[s,l,h]of[[1,1.5,.10],[-1,.62,.04]]){const X=Math.sin(1.4)*l*.57*s,Z=Math.cos(1.4)*l*.57*s;at.add(upright(round(.05,k+l,6,.3),[[-l/2,.85],[0,1.05],[l/2,.9]]),{at:[X,at.low(X,Z)+h,Z],turn:[0,1.4-Math.PI/2+(s<0?.5:0),Math.PI/2-(s>0?.10:.02)],hex:'#97866c',round:true});}
 for(let i=0;i<3;i++)at.add(stone(k+i),{at:[Math.cos(i*2.1)*.17,.02,Math.sin(i*2.1)*.17],size:[.20,.14,.17],turn:[0,i*2,0],hex:'#98928a',kind:STONE});
}
export const LANE_THINGS=Object.freeze({woodpile,barrels,cart,trough,cairn,leanpost});
