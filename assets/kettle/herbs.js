/* Marta's herbs, leaf by leaf: every plant is put together from photographs of real leaves and petals (assets/textures/kettle/leaves.webp,
   made by tools/kettle/leaves.py from CC0 plants) on small bent cards, with stems, berries and ears of real shape. One material for all. */
import {WIND,HEADING} from '../weather/wind.mjs?v=1';
import {smallMemory} from '../small-memory.mjs?v=light-1';
import {HERBS,PLANTS,clumps,herb,open,isNight,REACH,GROW} from './plan.mjs?v=1';
const PIC='assets/textures/kettle/leaves.webp?v=1',C=1/4,E=.0035;
/* cells of the picture: [u, v from above, width, height], and where the leaf is held: [across, up] */
const cell=(x,y,w=1,h=1,hold=[.5,0])=>({u0:x*C+E,v0:1-(y+h)*C+E,u1:(x+w)*C-E,v1:1-y*C-E,hold});
const CELL={cloverA:cell(0,0,1,1,[.5,.5]),cloverB:cell(1,0,1,1,[.5,.5]),mintA:cell(2,0),mintB:cell(3,0),sageA:cell(0,1,.5),sageB:cell(.5,1,.5),rose:cell(1,1),round:cell(2,1,1,1,[.44,.36]),oval:cell(3,1,1,1,[.36,0]),
 gold:cell(0,2,1,1,[.5,.5]),pale:cell(1,2,1,1,[.5,.5]),fir:cell(2,2),firB:cell(2,3),shoot:cell(3,2),thymeA:cell(0,3,.5),thymeB:cell(.5,3,.5),floret:cell(1,3,.5,.5,[.5,.5]),bud:cell(3,3,.39,1,[.36,0])};
const px=(x,y,w,h)=>({u0:x/1024,v0:1-(y+h)/1024,u1:(x+w)/1024,v1:1-y/1024,hold:[.5,0]});
CELL.white=px(400,776,96,96);CELL.stem=px(270,908,24,108);CELL.twig=px(322,908,24,108);CELL.straw=px(398,908,36,108);
const PI=Math.PI,GOLD=2.399963;
/** the plants as plain numbers: {p,n,u,c,i}; T only for its vectors */
export function createPlants(T){
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),up=V(0,1,0),q=new T.Quaternion(),q2=new T.Quaternion(),a=V(),b=V(),c=V(),col=new T.Color();
 class Plant{
  constructor(seed){this.p=[];this.n=[];this.u=[];this.c=[];this.i=[];let k=seed;this.r=()=>(k=(k*16807)%2147483647)/2147483647;}
  put(p,n,u,v,hex,shade=1){this.p.push(p.x,p.y,p.z);this.n.push(n.x,n.y,n.z);this.u.push(u,v);col.set(hex);this.c.push(col.r*shade,col.g*shade,col.b*shade);return this.p.length/3-1;}
  /** a leaf held at `at`, going along `dir` (its upper side looks to `face`), long and wide; bend: how far it hangs over, cup: how much its edges rise */
  leaf(name,at,dir,face,long,wide,{bend=.5,cup=.12,hex='#ffffff',rows=4,cols=2,deep=1}={}){
   const k=CELL[name],d=dir.clone().normalize(),f=face.clone().addScaledVector(d,-face.dot(d)).normalize(),s=V().crossVectors(d,f),first=this.p.length/3;
   for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){const v=j/rows,w=i/cols,x=(w-k.hold[0])*wide,y=(v-k.hold[1])*long,t=y/long,h=-bend*t*Math.abs(t)*long*.5+cup*Math.abs(w-.5)*2*wide*.5;
    a.copy(at).addScaledVector(d,y*(1-.10*bend*Math.abs(t))).addScaledVector(s,x).addScaledVector(f,h);
    b.copy(f).addScaledVector(d,bend*t*.8).addScaledVector(s,-(w-.5)*cup*2.4).normalize().addScaledVector(up,.75).normalize();
    this.put(a,b,k.u0+(k.u1-k.u0)*w,k.v0+(k.v1-k.v0)*v,hex,deep*(.80+.20*Math.min(1,Math.max(0,v))));}
   for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const o=first+j*(cols+1)+i;this.i.push(o,o+1,o+cols+1,o+1,o+cols+2,o+cols+1);}return this;}
  /** a flower or a clover leaf, open towards `face`; turn: round its own middle */
  open(name,at,face,size,{turn=0,cup=.2,hex='#ffffff',n=2,deep=1}={}){const f=face.clone().normalize(),d=V(0,0,1);if(Math.abs(d.dot(f))>.9)d.set(1,0,0);d.addScaledVector(f,-d.dot(f)).normalize().applyAxisAngle(f,turn);const s=V().crossVectors(d,f),k=CELL[name],first=this.p.length/3;
   for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){const x=(i/n-.5)*size,y=(j/n-.5)*size,r=Math.hypot(x,y)/size*2;a.copy(at).addScaledVector(d,y).addScaledVector(s,x).addScaledVector(f,cup*r*r*size*.5);b.copy(f).addScaledVector(d,-y/size*cup*2).addScaledVector(s,-x/size*cup*2).normalize().addScaledVector(up,.6).normalize();this.put(a,b,k.u0+(k.u1-k.u0)*i/n,k.v0+(k.v1-k.v0)*j/n,hex,deep*(.86+.14*Math.min(1,r)));}
   for(let j=0;j<n;j++)for(let i=0;i<n;i++){const o=first+j*(n+1)+i;this.i.push(o,o+1,o+n+1,o+1,o+n+2,o+n+1);}return this;}
  /** a round stem through points */
  stem(points,r0,r1,{name='stem',hex='#ffffff',sides=5,steps=5}={}){const curve=new T.CatmullRomCurve3(points),k=CELL[name],first=this.p.length/3;let f=null;
   for(let j=0;j<=steps;j++){const t=j/steps,p=curve.getPointAt(t),d=curve.getTangentAt(t);if(!f){f=V(1,0,0);if(Math.abs(d.x)>.9)f.set(0,0,1);}f.addScaledVector(d,-f.dot(d)).normalize();const s=V().crossVectors(d,f),r=r0+(r1-r0)*t;
    for(let i=0;i<=sides;i++){const w=i/sides*2*PI;b.copy(f).multiplyScalar(Math.cos(w)).addScaledVector(s,Math.sin(w));a.copy(p).addScaledVector(b,r);b.addScaledVector(up,.55).normalize();this.put(a,b,k.u0+(k.u1-k.u0)*i/sides,k.v0+(k.v1-k.v0)*t,hex,.78+.22*t);}}
   for(let j=0;j<steps;j++)for(let i=0;i<sides;i++){const o=first+j*(sides+1)+i;this.i.push(o,o+sides+1,o+1,o+1,o+sides+1,o+sides+2);}return this;}
  /** a berry, a hip, a grain: round, longer along `dir` */
  berry(at,dir,r,long,hex,{sides=7,rows=5,tip=hex}={}){q.setFromUnitVectors(up,c.copy(dir).normalize());const k=CELL.white,u=(k.u0+k.u1)/2,v=(k.v0+k.v1)/2,first=this.p.length/3;for(let j=0;j<=rows;j++){const t=j/rows*PI;for(let i=0;i<=sides;i++){const w=i/sides*2*PI;b.set(Math.sin(t)*Math.cos(w),-Math.cos(t),Math.sin(t)*Math.sin(w));a.set(b.x*r,b.y*long,b.z*r).applyQuaternion(q).add(at);b.applyQuaternion(q);this.put(a,b,u,v,j===rows?tip:hex,.72+.28*j/rows);}}
   for(let j=0;j<rows;j++)for(let i=0;i<sides;i++){const o=first+j*(sides+1)+i;this.i.push(o,o+sides+1,o+1,o+1,o+sides+1,o+sides+2);}return this;}
  /** a ball of tiny real flowers */
  ball(at,r,n,size,hexes,flat=1){for(let i=0;i<n;i++){const y=1-(i+.5)/n*1.55,w=i*GOLD,s=Math.sqrt(Math.max(0,1-y*y)),d=V(Math.cos(w)*s,y*flat,Math.sin(w)*s);this.open('floret',V().copy(at).addScaledVector(d,r),d,size*(.85+.3*this.r()),{turn:w,cup:.5,n:1,hex:hexes[i%hexes.length],deep:.80+.20*Math.max(0,y)});}return this;}
  geometry(){const g=new T.BufferGeometry();for(const [k,s,l]of[['position',3,this.p],['normal',3,this.n],['uv',2,this.u],['color',3,this.c]])g.setAttribute(k,new T.Float32BufferAttribute(l,s));g.setIndex(this.i);g.computeBoundingSphere();g.computeBoundingBox();return g;}
 }
 const out=(w,y=0)=>V(Math.cos(w),y,Math.sin(w));
 const MAKE={
  clover(P){const r=P.r;for(let i=0;i<30;i++){const w=i*GOLD,d=.27*Math.sqrt((i+.5)/30),h=.10+.10*(1-d/.27)+.05*r(),at=out(w).multiplyScalar(d).setY(h);P.stem([out(w).multiplyScalar(d*.45),out(w).multiplyScalar(d*.8).setY(h*.6),at],.0032,.0022,{sides:3,steps:3});P.open(i%2?'cloverA':'cloverB',at,out(w,1.9+.8*r()),.096+.030*r(),{turn:w+r(),cup:.20,n:4});}
   for(let i=0;i<7;i++){const w=i*GOLD+.7,d=.05+.18*Math.sqrt(i/7),h=.23+.07*r(),at=out(w).multiplyScalar(d*1.15).setY(h);P.stem([out(w).multiplyScalar(d*.5),out(w).multiplyScalar(d).setY(h*.55),at],.0036,.0026,{sides:4,steps:4});P.ball(at,.023,34,.017,['#f3d3e2','#e79fc4','#fbeef4','#dd83b2']);}},
  mint(P){const r=P.r;for(let i=0;i<11;i++){const w=i*GOLD,d=.20*Math.sqrt((i+.3)/11),h=.34+.20*r(),lean=.10+.10*r(),top=out(w).multiplyScalar(d+lean).setY(h),foot=out(w).multiplyScalar(d),mid=out(w).multiplyScalar(d+lean*.35).setY(h*.5),curve=new T.CatmullRomCurve3([foot,mid,top]);P.stem([foot,mid,top],.0055,.0034,{hex:'#e8b8b0',sides:4,steps:5});
    for(let j=0;j<5;j++){const t=.24+j*.155,p=curve.getPointAt(t),long=.115*(1.12-.52*t);for(const s of[0,PI]){const g=w+j*PI/2+s+.3*(r()-.5);P.leaf(j%2?'mintB':'mintA',p,out(g,.55),out(g,2.2).negate().setY(1),long,long*.74,{bend:.85,cup:.16,rows:4});}}
    P.ball(V().copy(top).setY(h+.012),.024,30,.017,['#b89ad6','#a784cc','#cdb8e6']);if(i%2)P.ball(curve.getPointAt(.84),.018,14,.015,['#a784cc','#b89ad6'],.45);}},
  sage(P){const r=P.r;for(let i=0;i<15;i++){const w=i*GOLD,d=.13*Math.sqrt((i+.3)/15),h=.20+.15*r(),lean=.14+.12*r(),foot=out(w).multiplyScalar(d),top=out(w).multiplyScalar(d+lean).setY(h),mid=out(w).multiplyScalar(d+lean*.42).setY(h*.55),curve=new T.CatmullRomCurve3([foot,mid,top]);P.stem([foot,mid,top],.0055,.0035,{name:'straw',sides:4,steps:4});
    for(let j=0;j<6;j++){const p=curve.getPointAt(.22+j*.155),long=.125*(1.08-.07*j);for(const s of[0,PI]){const g=w+j*PI/2+s+.3*(r()-.5);P.leaf(j%2?'sageA':'sageB',p,out(g,.75),V(0,1,0),long,long*.44,{bend:.6,cup:.20,rows:3,hex:'#eef4ea'});}}
    if(i%2===0){const tip=V().copy(top).setY(h+.17).addScaledVector(out(w),.02);P.stem([top,tip],.003,.002,{hex:'#b7a6bd',sides:3,steps:2});for(let j=0;j<6;j++){const p=V().lerpVectors(top,tip,.18+j*.16);for(let m=0;m<5;m++){const g=m*1.257+j*.6;P.open('floret',V().copy(p).addScaledVector(out(g),.011),out(g,.35),.022*(1.1-j*.08),{turn:g,cup:.5,n:1,hex:m%2?'#8f7fc4':'#b0a3dc'});}}}}},
  hip(P){const r=P.r;for(let i=0;i<9;i++){const w=i*GOLD,h=.62+.30*r(),far=.24+.22*r(),foot=out(w).multiplyScalar(.05),curve=new T.CatmullRomCurve3([0,.2,.42,.62,.8,1].map(t=>out(w+.25*Math.sin(t*3+i)).multiplyScalar(.05+far*(.35*t+.75*t*t)).setY(h*Math.sin(Math.min(1,t*1.02)*PI*.5)*(1-.10*Math.max(0,t-.7)/.3))));P.stem(curve.points,.0075,.0026,{name:'twig',hex:'#e6c9ae',sides:5,steps:10});
    for(let j=0;j<12;j++){const t=.22+j*.066,p=curve.getPointAt(t),g=w+(j%2?1.15:-1.15)+.6*(r()-.5),long=.150*(.86+.3*r());P.leaf('rose',p,out(g,.45),V(0,1,0),long,long,{bend:.7,cup:.10,rows:4,hex:['#ffffff','#ffffff','#fff0c4','#ffd9a0','#ffffff'][Math.floor(r()*5)]});}
    for(let j=0;j<4;j++){const p=curve.getPointAt(.52+j*.15),g=w+(j-1.5)*1.25,o=V().copy(p).addScaledVector(out(g),.040).setY(p.y+.026-.012*j);P.stem([p,V().lerpVectors(p,o,.6).setY(p.y+.028),o],.0018,.0015,{name:'twig',hex:'#ffc090',sides:3,steps:3});const down=out(g,-.55);P.berry(V().copy(o).addScaledVector(down,.013),down,.0125,.0175,j%3?'#d0301c':'#b8221a',{tip:'#5a2012'});for(let m=0;m<5;m++){const e=out(m*1.257);e.addScaledVector(down,1.3);P.leaf('stem',V().copy(o).addScaledVector(down,.028),e,V(0,1,0),.013,.003,{rows:1,cols:1,hex:'#a07a44',bend:0,cup:0});}}}},
  kingcup(P){const r=P.r;for(let i=0;i<22;i++){const w=i*GOLD,d=.30*Math.sqrt((i+.4)/22),h=.10+.13*(1-d/.34)+.05*r(),at=out(w).multiplyScalar(d).setY(h);P.stem([out(w).multiplyScalar(d*.25),out(w).multiplyScalar(d*.7).setY(h*.7),at],.0046,.0034,{sides:4,steps:4});P.leaf('round',at,out(w+.4*(r()-.5),.35),V().copy(out(w)).multiplyScalar(.25).setY(1),.150+.045*r(),.150+.045*r(),{bend:.35,cup:.16,rows:4,cols:4});}
   for(let i=0;i<11;i++){const w=i*GOLD+.4,d=.05+.22*Math.sqrt(i/11),h=.27+.10*r(),at=out(w).multiplyScalar(d*1.1).setY(h),mid=out(w).multiplyScalar(d*.8).setY(h*.55);P.stem([out(w).multiplyScalar(d*.3),mid,at],.0050,.0032,{sides:4,steps:4});if(i%4===3)P.berry(V().copy(at).setY(h+.008),up,.012,.014,'#d9b21c',{tip:'#7c9a2c'});else P.open('gold',at,out(w,2.0+1.2*r()),.074+.018*r(),{turn:w,cup:.34,n:4});}},
  phlox(P,shut){const r=P.r;for(let i=0;i<11;i++){const w=i*GOLD,d=.17*Math.sqrt((i+.3)/11),h=.40+.18*r(),lean=.05+.09*r(),foot=out(w).multiplyScalar(d),top=out(w).multiplyScalar(d+lean).setY(h),mid=out(w).multiplyScalar(d+lean*.4).setY(h*.5),curve=new T.CatmullRomCurve3([foot,mid,top]);P.stem([foot,mid,top],.0050,.0034,{sides:4,steps:5});
    for(let j=0;j<6;j++){const t=.18+j*.13,p=curve.getPointAt(t),long=.110*(1.12-.5*t);for(const s of[0,PI]){const g=w+j*PI/2+s+.25*(r()-.5);P.leaf('oval',p,out(g,.6),V(0,1,0),long,long*.40,{bend:.75,cup:.14,rows:3});}}
    const n=7;for(let j=0;j<n;j++){const g=j*GOLD+w,e=.036*Math.sqrt((j+.2)/n),at=V().copy(top).addScaledVector(out(g),e*1.25).setY(h+.030-e*.35);P.stem([top,V().copy(at)],.0018,.0015,{sides:3,steps:1});if(shut)P.berry(V().copy(at).setY(at.y+.012),out(g,2),.0052,.017,'#b7a2d8',{sides:5,rows:4,tip:'#8f74c0'});else P.open('pale',V().copy(at).setY(at.y+.012),out(g,1.5-.12*j),.050+.010*r(),{turn:g,cup:.16,n:2});}}},
  juniper(P){const r=P.r;for(let k=0;k<4;k++){const h=.10+k*.17,n=[7,6,5,3][k],long=[.44,.40,.34,.30][k];for(let i=0;i<n;i++){const g=i/n*2*PI+k*.55+.25*r(),d=out(g,[.38,.62,1.05,2.6][k]),at=out(g).multiplyScalar(.02).setY(h),l=long*(.88+.24*r());P.leaf(i%2?'fir':'firB',at,d,V(0,1,0),l,l*.92,{bend:.35,cup:.05,rows:4});P.leaf(i%2?'firB':'fir',at,V().copy(d).setY(d.y+.28),out(g+PI/2,.2),l*.9,l*.70,{bend:.2,cup:0,rows:3});
     const e=d.clone().normalize();for(let j=0;j<4;j++){const p=V().copy(at).addScaledVector(e,l*(.42+.14*j)).addScaledVector(out(g+PI/2),(j%2?1:-1)*.030*(1+r())).add(V(0,.014,0));P.berry(p,up,.0098,.0096,j%3?'#39507e':'#5a74a4',{sides:6,rows:4,tip:'#a9b8d4'});}}}
   P.stem([V(0,0,0),V(.01,.3,0),V(0,.62,.01)],.017,.006,{name:'twig',sides:5,steps:4});},
  thyme(P){const r=P.r;for(let i=0;i<54;i++){const w=i*GOLD,d=.27*Math.sqrt((i+.3)/54),k=d/.27,at=out(w).multiplyScalar(d*.72).setY(.002),dir=out(w,3.4-2.6*k+.5*r()).normalize(),long=(.185-.075*k)+.045*r();P.leaf(i%2?'thymeA':'thymeB',at,dir,V().copy(out(w)).multiplyScalar(-.7).setY(1),long,long*.42,{bend:.12,cup:.05,rows:3,cols:2});if(i%4!==3)P.ball(V().copy(at).addScaledVector(dir,long*.99).add(V(0,-.002,0)),.0105,9,.0135,['#e6a6dc','#d58acd','#f0c6e8'],.9);}},
  barley(P){const r=P.r;for(let i=0;i<34;i++){const w=i*GOLD,d=.24*Math.sqrt((i+.3)/34),h=.80+.18*r(),lean=.05+.10*r(),foot=out(w).multiplyScalar(d),mid=out(w).multiplyScalar(d+lean*.25).setY(h*.55),top=out(w).multiplyScalar(d+lean).setY(h),end=out(w).multiplyScalar(d+lean+.050).setY(h+.075);P.stem([foot,mid,top],.0042,.0026,{name:'straw',hex:'#f2d68e',sides:3,steps:4});
    if(i%2===0)P.leaf('straw',mid,out(w+1.2,1.1),V(0,1,0),.24,.013,{bend:1.5,cup:0,rows:4,cols:1,hex:'#eacb7a'});
    const e=new T.CatmullRomCurve3([top,V().lerpVectors(top,end,.5).setY(h+.045),end]);for(let j=0;j<7;j++){const t=j/6.4,p=e.getPointAt(Math.min(1,t)),dd=e.getTangentAt(Math.min(1,t));for(const s of[-1,1]){const g=out(w+PI/2).multiplyScalar(s),o=V().copy(p).addScaledVector(g,.0058),dir=V().copy(dd).addScaledVector(g,.45).normalize();P.berry(o,dir,.0050,.0100,'#e2b65a',{sides:4,rows:2,tip:'#c4923c'});P.leaf('straw',V().copy(o).addScaledVector(dir,.007),V().copy(dir).addScaledVector(dd,1.6),V(0,1,0),.090,.0024,{rows:1,cols:1,bend:0,cup:0,hex:'#f6df9c'});}}}},
 };
 /* one small piece of each, as it is thrown into the kettle: it lies flat, its middle at nought */
 const O=V(),X=V(1,0,0),BIT={clover:P=>P.open('cloverA',O,up,.062,{cup:.25,n:3}),mint:P=>P.leaf('mintB',V(-.030,0,0),X,up,.062,.048,{bend:.3,cup:.2}),sage:P=>P.leaf('sageA',V(-.034,0,0),X,up,.070,.030,{bend:.35,cup:.25}),thyme:P=>P.leaf('thymeA',V(-.034,.002,0),X,up,.070,.030,{bend:.1,cup:0}).ball(V(.034,.004,0),.008,7,.011,['#e6a6dc','#d58acd']),
  barley:P=>{for(const [x,z,w]of[[0,0,.3],[.014,.010,1.6],[-.012,.012,2.7]])P.berry(V(x,.002,z),out(w,.1),.0052,.0105,'#e2b65a',{sides:6,rows:4,tip:'#c4923c'});},juniper:P=>{for(const [x,z]of[[0,0],[.022,.006],[-.010,.020]])P.berry(V(x,.003,z),up,.0095,.0092,'#4a6494',{tip:'#a9b8d4'});P.leaf('fir',V(-.036,-.002,0),X,up,.062,.050,{bend:0,cup:0,rows:2});},
  hip:P=>P.berry(O,V(1,.12,0),.0125,.0175,'#d0301c',{sides:9,rows:7,tip:'#5a2012'}),kingcup:P=>P.open('gold',O,up,.066,{cup:.4,n:4}),phlox:P=>P.open('pale',O,up,.048,{cup:.2,n:3}),honey:P=>P.berry(O,up,.020,.010,'#e09a1c',{sides:12,rows:6,tip:'#f6c451'})};
 return {names:Object.keys(MAKE),bit(id){const P=new Plant(7);(BIT[id]||BIT.clover)(P);return P.geometry();},make(id,shut=false){const P=new Plant({clover:11,mint:23,barley:37,sage:41,thyme:53,juniper:67,hip:71,kingcup:83,phlox:97}[id]);MAKE[id](P,shut);return P.geometry();}};
}
/** the one material; sway: the same wind as everywhere */
export function createLeafMaterial(T,map,{still=false}={}){
 const u={kWind:{value:new T.Vector2()},kTime:{value:0},kNight:{value:0}},m=new T.MeshStandardMaterial({name:'Kettle | leaves and petals',map,vertexColors:true,alphaTest:.42,side:T.DoubleSide,roughness:.70,envMapIntensity:.55});m.userData.u=u;
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);
  if(!still)s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform vec2 kWind;uniform float kTime;').replace('#include <begin_vertex>','#include <begin_vertex>\n#ifdef USE_INSTANCING\nfloat kw=max(0.,transformed.y);kw*=kw*1.5;vec3 ko=instanceMatrix[3].xyz;transformed.x+=kw*kWind.x*(.6+.4*sin(kTime*2.5+ko.x*7.+ko.z*5.));transformed.z+=kw*kWind.y*(.6+.4*sin(kTime*2.1+ko.x*5.+ko.z*9.));\n#endif');
  // a leaf is lit the same from both sides, and its pale petals keep a little light of their own at night
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float kNight;').replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n#ifdef DOUBLE_SIDED\nnormal*=faceDirection;\n#endif').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\nfloat kPale=smoothstep(.50,.74,min(diffuseColor.r,diffuseColor.b));totalEmissiveRadiance+=diffuseColor.rgb*vec3(.62,.60,1.)*kPale*kNight;');};
 m.customProgramCacheKey=()=>'kettle-leaves-1'+(still?'s':'');return m;}
let pic=null;
export const picture=T=>pic||=new Promise((ok,no)=>new T.TextureLoader().load(PIC,t=>{t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;t.name='Kettle | leaves';ok(t);},undefined,e=>{pic=null;no(e);}));

/* ---- the patches in the valley ---- */
export function createPatches({G,onPick}){
 const T=G.THREE,W=G.world,few=smallMemory(),FAR=few?52:78,root=new T.Group(),plants=createPlants(T),shapes=new Map(),list=PLANTS.map(p=>({p,h:herb(p.herb),at:clumps(p),grown:null,mesh:null,shut:null,on:false}));root.name='Kettle | herbs';root.userData.collisionIgnore=true;G.scene.add(root);
 let mat=null,busy=null,clock=0,failed=0;const o=new T.Object3D(),shape=(id,shut)=>{const k=id+(shut?'-shut':'');if(!shapes.has(k))shapes.set(k,plants.make(id,shut));return shapes.get(k);};
 const mesh=(e,shut)=>{const m=new T.InstancedMesh(shape(e.p.herb,shut),mat,e.at.length);m.name='Kettle | '+e.h.name+(shut?' asleep':'');m.receiveShadow=true;m.castShadow=!few;m.userData.collisionIgnore=true;m.raycast=()=>{};m.visible=false;root.add(m);return m;};
 function write(e){e.at.forEach((c,i)=>{const g=e.grown[i],k=c.size*(.16+.84*g*g*(3-2*g)),y=W.groundH(c.x,c.z);o.position.set(c.x,y-.012,c.z);o.rotation.set(0,c.turn,0);o.scale.set(k,k*(.4+.6*g),k);o.updateMatrix();e.mesh.setMatrixAt(i,o.matrix);e.shut?.setMatrixAt(i,o.matrix);});for(const m of[e.mesh,e.shut])if(m){m.instanceMatrix.needsUpdate=true;m.computeBoundingSphere();}}
 async function build(e){busy=e;try{mat||=createLeafMaterial(T,await picture(T));e.grown||=e.at.map(()=>1);e.mesh=mesh(e,false);if(e.h.night)e.shut=mesh(e,true);write(e);await G.programWarmup?.soon?.(e.mesh,4000,{files:true});e.ready=true;}catch(err){failed++;console.warn('herbs',err);}finally{busy=null;}}
 return {root,list,get mat(){return mat;},
  tick(dt,day){clock+=dt;const P=G.horse.player,x=P.pos.x,z=P.pos.z;let near=null,nd=9e9;for(const e of list){const d=Math.hypot(e.p.x-x,e.p.z-z);if(d<nd){nd=d;near=e;}const see=d<FAR;if(d<FAR+34&&!e.mesh&&!busy&&failed<4)build(e);if(e.ready){const op=open(e.h,day);e.mesh.visible=see&&op;if(e.shut)e.shut.visible=see&&!op;}
    if(e.grown){let ch=false;for(let i=0;i<e.grown.length;i++)if(e.grown[i]<1){const was=e.grown[i];e.wait[i]-=dt;if(e.wait[i]<=0)e.grown[i]=Math.min(1,was+dt/6);ch||=e.grown[i]!==was;}if(ch&&see)write(e);}}
   if(mat){const u=mat.userData.u,w=.10+.42*WIND.blow.value;u.kTime.value=clock;u.kWind.value.set(HEADING[0]*w,HEADING[1]*w);u.kNight.value+=((isNight(day)?.55:0)-u.kNight.value)*Math.min(1,dt*.8);}
   if(near?.ready&&nd<6&&(P.y||0)<1.2){const op=open(near.h,day);near.at.forEach((c,i)=>{if(near.grown[i]<1||Math.hypot(c.x-x,c.z-z)>REACH)return;if(!op){onPick(near.h,c,false);return;}if(onPick(near.h,c,true)!==false){near.grown[i]=0;(near.wait||=near.at.map(()=>0))[i]=GROW;write(near);}});}
   return nd;},
  /** everything has grown again (checks) */
  grow(){for(const e of list)if(e.grown){e.grown.fill(1);if(e.mesh)write(e);}}};
}
