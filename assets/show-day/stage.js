/* What stands in the ring on a show day: eight white flower boxes with their letters, and the people who look on. */
import {Goods,lin,shade,bakeGoods,loadParcels} from '../ride-days/parcels.js?v=mill-run-1';
import {randomOf} from '../wreath-road/art.js?v=christmas-fir-1';
export const BOARDS=[['C',2,16.4,Math.PI],['B',21.7,1,-Math.PI/2],['E',-17.7,1,Math.PI/2],['M',20.9,10.4,-2.2],['F',20.9,-8.6,-.95],['H',-16.9,10.4,2.2],['K',-16.9,-8.6,.95],['A',5.3,-15.6,-.35]];
export const COMPANY=[['june',3.6,17.3],['wren',-6.4,17.6],['almanac',-9.2,17.4],['nell',10.6,17.5],['rook',12.4,17.7]];
const WHITE=[.93,.91,.87],LEAF=lin('#3f6b2e'),BLOOM=['#e8526a','#f6c23c','#fff4e2','#b07ad6'].map(lin),MOULD=lin('#4a3423');
function flowerBox(g,seed){
 const rnd=randomOf(seed*31+5);for(const s of [-1,1])for(let k=0;k<3;k++)g.box([0,.06+k*.112,s*.19],[.46,.052,.018],'card',{tint:shade(WHITE,.96+.05*rnd()),uv:.9});for(const s of [-1,1])for(let k=0;k<3;k++)g.box([s*.45,.06+k*.112,0],[.018,.052,.18],'card',{tint:shade(WHITE,.9+.05*rnd()),uv:.6});for(const a of [-1,1])for(const b of [-1,1])g.box([a*.455,.175,b*.2],[.03,.175,.022],'card',{tint:WHITE,uv:.4});
 for(const s of [-1,1])g.box([0,.352,s*.19],[.5,.013,.036],'card',{tint:shade(WHITE,1.05),uv:.9});g.box([0,.29,0],[.44,.01,.17],'kraft',{tint:MOULD});
 for(let i=0;i<64;i++){const x=(rnd()-.5)*.86,z=(rnd()-.5)*.34,h=.11+rnd()*.15,a=rnd()*6.28;for(let k=0;k<4;k++){const b=a+k*1.6;g.card([x,.29,z],[Math.cos(b)*.6,1,Math.sin(b)*.6],[Math.cos(b),.3,Math.sin(b)],.042,h,'silk',{tint:shade(LEAF,1.1+rnd()*.9),rows:2,cols:1,bend:.5,cup:.3});}
  if(i%3!==2){const c=BLOOM[(seed+(i>>3))%4],y=.30+h*.98,n=6;for(let k=0;k<n;k++){const b=k/n*6.283+a;g.card([x,y,z],[Math.cos(b),.38,Math.sin(b)],[-Math.cos(b)*.3,1,-Math.sin(b)*.3],.046,.058,'silk',{tint:shade(c,1.0+.3*rnd()),rows:2,cols:2,bend:-.3,cup:.2});}g.ball([x,y+.010,z],.015,6,4,'silk',i%2?BLOOM[1]:lin('#8a5a1e'));}}
 /* the board with the letter stands behind the flowers */
 g.box([0,.66,-.235],[.27,.29,.014],'card',{tint:WHITE,uv:.9});for(const s of [-1,1]){g.box([s*.2,.2,-.235],[.022,.2,.012],'card',{tint:shade(WHITE,.9),uv:.4});g.box([0,.66+s*.285,-.23],[.29,.016,.022],'card',{tint:shade(WHITE,1.05),uv:.8});g.box([s*.275,.66,-.23],[.016,.29,.022],'card',{tint:shade(WHITE,1.05),uv:.8});}
}
export function createStage({G}){
 const T=G.THREE,W=G.world,root=new T.Group();root.name='Show day | the ring';root.visible=false;let built=null,on=false;
 function letters(){const c=document.createElement('canvas');c.width=1024;c.height=128;const x=c.getContext('2d');x.textAlign='center';x.textBaseline='middle';x.font='700 104px Georgia,"Times New Roman",serif';x.fillStyle='#22352b';BOARDS.forEach((b,i)=>x.fillText(b[0],64+i*128,70));const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return new T.MeshStandardMaterial({name:'Show day letters',map:t,transparent:true,roughness:.8,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});}
 const build=()=>built||=loadParcels(T).then(async mat=>{const ink=letters(),boxes=[0,1,2,3].map(i=>bakeGoods(T,g=>flowerBox(g,i+1)));
  BOARDS.forEach(([l,x,z,h],i)=>{const g=new T.Group(),m=new T.Mesh(boxes[i%4],mat),p=new T.PlaneGeometry(.46,.46),u=p.attributes.uv;for(let k=0;k<u.count;k++)u.setX(k,(i+u.getX(k))/8);const s=new T.Mesh(p,ink);s.position.set(0,.665,-.218);m.castShadow=m.receiveShadow=true;g.add(m,s);g.position.set(x,W.groundH(x,z),z);g.rotation.y=h;g.name='Show day letter '+l;root.add(g);});
  G.scene.add(root);await Promise.resolve(G.programWarmup?.soon?.(root,6000,{files:true})).catch(()=>{});}).catch(e=>{built=null;console.warn('show day, the ring',e);});
 /* Auntie June judges, and whoever lives close by comes to the rail. Afterwards everybody stands where they stood before. */
 const moved=new Map();
 function people(v){
  if(!v){for(const [e,o] of moved){e.g.position.copy(o.p);e.g.rotation.y=o.r;e.quiet=o.q;}moved.clear();return;}
  for(const [id,x,z] of COMPANY){const e=W.npcList?.find(n=>n.def?.id===id);if(!e||moved.has(e))continue;moved.set(e,{p:e.g.position.clone(),r:e.g.rotation.y,q:e.quiet});e.g.position.set(x,W.groundH(x,z),z);e.g.rotation.y=Math.atan2(2-x,1-z);e.quiet=true;}
 }
 /* the ring is cleared: practice fences, the quest board, the old letter posts and every name sign step aside */
 const gone=[],PLATE=new T.Vector3();
 function clear(v){
  if(!v){for(const [o,k,x] of gone){if(k==='mask')o.layers.mask=x;else o.visible=x;}gone.length=0;return;}
  const hide=(o,k)=>{if(o)gone.push([o,k,k==='mask'?o.layers.mask:o.visible]),k==='mask'?o.layers.mask=0:o.visible=false;};
  for(const j of G.course?.practiceJumps||[])if(j.g?.visible)hide(j.g);hide(W.things?.find(t=>t.id==='board')?.g);
  G.scene.traverse(o=>{if(o.isSprite&&o.layers.mask&&o.material?.name==='World | floating label'&&Math.hypot(o.getWorldPosition(PLATE).x-2,PLATE.z-1)<90)hide(o,'mask');else if(o.name==='Arena | letter post')hide(o);});
 }
 return {root,build,get cleared(){return gone.length;},judge:()=>W.npcList?.find(n=>n.def?.id==='june')?.g.position||null,get moved(){return moved.size;},
  show(v){if(on===!!v)return;on=!!v;people(on);clear(on);if(on)build().then(()=>{root.visible=on;});else root.visible=false;},tick(){}};
}
