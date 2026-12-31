/* The furniture of a room: scans of real pieces (Poly Haven, CC0), fetched one by one when a room needs them, the rugs, and the soft
   dark under and behind everything, which was worked out beforehand from the shape of each piece (contact.webp). */
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {OFFSET,ROOM,pieceOf,angle} from './plan.mjs?v=1';
import {photoFor} from '../menu-stall/photos.mjs?v=goldseam-1';
const DIR=new URL('../models/house/',import.meta.url).href,VER='?v=1';
export function createPieces({G,room}){
 const T=G.THREE,{lit,pic,quiet}=room,loader=new GLTFLoader(),models=new Map(),root=new T.Group();root.name='House | furniture';room.root.add(root);
 /* ---- the scans ---- */
 /* glass and flames come without their clear parts: glass is made here, and a flame only adds its light */
 const pane=(name,color,opacity)=>lit(new T.MeshStandardMaterial({name:'House | '+name,color,roughness:.07,metalness:0,transparent:true,opacity,depthWrite:false})),GLASS={thin:pane('glass','#e4ecea',.10),cooker:pane('oven glass','#0c0c0d',.72)};
 function model(id){let p=models.get(id);if(!p){p=loader.loadAsync(DIR+id+'.glb'+VER).then(g=>{const o=g.scene;o.traverse(m=>{if(m.isMesh){m.castShadow=m.receiveShadow=true;for(const k of Array.isArray(m.material)?m.material:[m.material]){m.userData.kind||=k.name;if(/_glass$/.test(k.name)){m.material=GLASS[id]||GLASS.thin;m.castShadow=false;m.renderOrder=4;continue;}if(/_flame$/.test(k.name)){m.material=new T.MeshBasicMaterial({name:'House | flame',map:k.map,color:'#ffd9a0',blending:T.AdditiveBlending,transparent:true,depthWrite:false,side:T.DoubleSide,fog:false});m.castShadow=false;m.renderOrder=3;continue;}if(/_fringe$/.test(k.name))k.transparent=false;lit(k);k.color.setRGB(k.color.r*1.05,k.color.g*1.13,k.color.b*1.2);k.name='House | '+id;if(k.map)k.map.anisotropy=8;if(k.transparent)m.castShadow=false;}}});return o;});p.catch(()=>models.delete(id));models.set(id,p);}return p;}
 /* ---- rugs ---- */
 const rugs=new Map();function rug(q){let r=rugs.get(q.id);if(r)return r;const [w,,d]=q.size,wool=q.rug==='wool';let shape;
  if(q.round){shape=new T.Shape();shape.absellipse(0,0,w/2,d/2,0,Math.PI*2);}
  else if(wool){shape=new T.Shape();const n=90;for(let i=0;i<=n;i++){const a=i/n*Math.PI*2,c=Math.cos(a),s=Math.sin(a),k=Math.pow(Math.pow(Math.abs(c),3.4)+Math.pow(Math.abs(s),3.4),-1/3.4)*(1-.05*Math.cos(a*2+.4)+.035*Math.sin(a*5)+.02*Math.sin(a*11+1)+.012*Math.sin(a*29));shape[i?'lineTo':'moveTo'](c*k*w/2*.94,s*k*d/2*.94);}}
  else{shape=new T.Shape();const r=.02,x=w/2,y=d/2;shape.moveTo(-x+r,-y);shape.lineTo(x-r,-y);shape.quadraticCurveTo(x,-y,x,-y+r);shape.lineTo(x,y-r);shape.quadraticCurveTo(x,y,x-r,y);shape.lineTo(-x+r,y);shape.quadraticCurveTo(-x,y,-x,y-r);shape.lineTo(-x,-y+r);shape.quadraticCurveTo(-x,-y,-x+r,-y);}
  const hi=wool?.030:.008,g=new T.ExtrudeGeometry(shape,{depth:hi*.4,bevelEnabled:true,bevelThickness:hi*.6,bevelSize:wool?.03:.006,bevelSegments:wool?4:2,curveSegments:48});g.rotateX(-Math.PI/2);const P=g.attributes.position,U=g.attributes.uv,N=g.attributes.normal;
  for(let i=0;i<P.count;i++){const x=P.getX(i),z=P.getZ(i);if(wool)U.setXY(i,x/.42,z/.42);else U.setXY(i,x/w+.5,.5-z/d);}
  const m=lit(new T.MeshStandardMaterial({name:'House | rug '+q.id,roughness:1}));if(wool){m.map=pic('fleece_diff',{k:1,srgb:true});m.normalMap=pic('fleece_nor',{k:1});m.normalScale=new T.Vector2(1.6,1.6);m.color.set('#fff6e6');}else{m.map=pic('rug_'+q.rug,{k:1,srgb:true});m.normalMap=pic('knit_nor',{k:.075});m.normalScale=new T.Vector2(.55,.55);}
  const o=new T.Mesh(g,m);o.name='House | '+q.id;o.castShadow=false;o.receiveShadow=true;r=new T.Group();r.add(o);rugs.set(q.id,r);return r;}
 /* ---- the pictures in the frames: a photograph of one of the horses that live here ---- */
 const photos=new Map();function picture(o){const l=[];o.g.traverse(m=>{if(m.isMesh&&/_(canvas|artwork)$/.test(m.userData.kind||''))l.push(m);});if(!l.length)return;const horses=G.save.fresh()?.horses||[],h=horses.find(q=>q.id===o.r.p)||G.horse.ridden?.()||horses[0],src='assets/menu-stall/'+photoFor(h,1280,800);
  for(const m of l){const g=m.geometry=m.geometry.clone();g.computeBoundingBox();const b=g.boundingBox,P=g.attributes.position,U=new Float32Array(P.count*2),w=b.max.x-b.min.x,h2=b.max.y-b.min.y,asp=w/h2,A=16/9,v=asp<1?.92:.74,u=Math.min(.98,v*asp/A),cx=.995-u/2,cy=.99-v/2;for(let i=0;i<P.count;i++){U[i*2]=cx+((P.getX(i)-b.min.x)/w-.5)*u;U[i*2+1]=cy+((P.getY(i)-b.min.y)/h2-.5)*v;}g.setAttribute('uv',new T.BufferAttribute(U,2));
   let t=photos.get(src);if(!t){t=new T.TextureLoader().load(src,()=>onChange());t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;photos.set(src,t);}if(!m.userData.own){m.userData.own=true;m.material=lit(new T.MeshStandardMaterial({name:'House | photograph',roughness:.62}));}m.material.map=t;m.material.needsUpdate=true;}}
 /* ---- where the light does not come: one drawing for all ---- */
 let atlas=null;const dark=new T.MeshBasicMaterial({name:'House | contact',color:0,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,fog:false,opacity:.92}),under=new T.Mesh(new T.BufferGeometry(),dark);under.name='House | contact';under.renderOrder=2;under.frustumCulled=false;under.onBeforeRender=quiet;under.visible=false;root.add(under);
 const ready=Promise.all([fetch(DIR+'contact.json'+VER).then(r=>r.json()),new T.TextureLoader().loadAsync(DIR+'contact.webp'+VER)]).then(([j,t])=>{t.generateMipmaps=false;t.minFilter=T.LinearFilter;dark.alphaMap=t;dark.needsUpdate=true;atlas=j;shades();}).catch(e=>console.warn('house, contact',e));
 function shades(){if(!atlas)return;const P=[],U=[],I=[];for(const o of all){const q=o.q,a=atlas.at[q.id];if(!a||o.held)continue;const [px,py,pw,ph,x0,z0,x1,z1]=a,t=angle(o.r.t),c=Math.cos(t),s=Math.sin(t),n=P.length/3,X=o.r.x/100,Y=o.r.y/100,Z=o.r.z/100;
   for(const [x,z,u,v]of[[x0,z0,px,py],[x1,z0,px+pw,py],[x1,z1,px+pw,py+ph],[x0,z1,px,py+ph]]){if(q.place==='w'){const f=.004;P.push(X+x*c+f*s,Y-z,Z-x*s+f*c);}else P.push(X+x*c+z*s,Y+(Y>0?.0025:.0135),Z-x*s+z*c);U.push(u/atlas.w,1-v/atlas.h);}
   if(q.place==='w')I.push(n,n+2,n+1,n,n+3,n+2);else I.push(n,n+2,n+1,n,n+3,n+2);}
  const g=under.geometry;g.dispose();under.geometry=new T.BufferGeometry();under.geometry.setAttribute('position',new T.Float32BufferAttribute(P,3));under.geometry.setAttribute('uv',new T.Float32BufferAttribute(U,2));under.geometry.setIndex(I);under.visible=I.length>0;}
 /* ---- what stands in the room ---- */
 const all=[];
 function pose(o){const {r,q}=o;o.g.position.set(r.x/100,r.y/100+(q.place==='c'?ROOM.h-.002:0)+(q.place==='r'?.0:0),r.z/100);o.g.rotation.set(0,angle(r.t),0);if(q.place==='w'){const t=angle(r.t);o.g.position.x+=Math.sin(t)*.003;o.g.position.z+=Math.cos(t)*.003;}}
 function put(r){const q=pieceOf(r.i);if(!q)return null;const o={r,q,g:new T.Group(),held:false,ready:null};o.g.name='House piece | '+q.id;o.g.userData.house=o;pose(o);root.add(o.g);all.push(o);
  if(q.model)o.ready=model(q.id).then(m=>{if(o.gone)return;const c=m.clone();c.traverse(k=>{if(k.isMesh)k.onBeforeRender=quiet;if(/_flame$/.test(k.userData.kind||''))o.flame=k;});o.g.add(c);if(q.pic)picture(o);onChange();}).catch(e=>console.warn('house piece '+q.id,e));else{const c=rug(q).clone();c.traverse(k=>{if(k.isMesh)k.onBeforeRender=quiet;});c.position.y=.0012*(all.filter(a=>a.q.place==='r').length%5);o.g.add(c);o.ready=Promise.resolve();}
  shades();return o;}
 function take(o){const i=all.indexOf(o);if(i<0)return;all.splice(i,1);o.gone=true;o.g.removeFromParent();shades();}
 function clear(){while(all.length)take(all[all.length-1]);}
 let onChange=()=>{};
 return {root,all,picture,put,take,clear,pose,shades,model,under,ready,set onChange(f){onChange=f;},loaded:()=>Promise.all([ready,...all.map(o=>o.ready)])};
}
