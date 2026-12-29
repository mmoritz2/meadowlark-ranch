/* Four pieces for the ranch that no shop has: the running-horse weathervane, the flag in the colour of your name, and your own horse in bronze and in gold.
   They are made with the ranch builder's joinery (assets/ranch-builder-art.js) and come out of a parcel of the rider's road (rules.mjs). */
import {RUNNER} from './runner.mjs?v=1';
import {WIND,HEADING} from '../weather/wind.mjs?v=1';
export const PIECES={
 rr_vane:{label:'Running-horse weathervane',emoji:'🧭',cat:'yard',r:.45,pts:20,blurb:'A copper horse that always runs into the wind.'},
 rr_flag:{label:'Your own flag',emoji:'🚩',cat:'yard',r:.45,pts:30,blurb:'A tall mast, and a flag in the colour of your name.'},
 rr_bronze:{label:'Your horse in bronze',emoji:'🐴',cat:'yard',r:1.35,pts:60,blurb:'Your own horse on a stone plinth, with its name on a plate.'},
 rr_gold:{label:'Your horse in gold',emoji:'🏆',cat:'yard',r:1.35,pts:120,blurb:'The last present of the road: your horse in gold.'},
};
const STATUES={rr_bronze:'b',rr_gold:'g'},PLINTH=.86,TAU=Math.PI*2;
export function createPieces({G,colour,model}){
 const art=G.world.ranchBuilderArt,K=art.kit,T=K.T,{iron,brass,paint:white}=K.mats,stone=K.material('dressed limestone','#a59e8c',.90,0,'scanned/rock_boulder_cracked',.9);stone.map=null;stone.normalScale.set(.30,.30);
 const copper=K.material('weathered copper','#b98a5c',.40,.72),gilt=K.material('gilt letters','#cf9c4c',.36,.90);
 /** the horse as an outline, `w` metres long */
 function runner(w){const s=new T.Shape();RUNNER.forEach(([x,y],i)=>i?s.lineTo(x*w,y*w):s.moveTo(x*w,y*w));return s;}
 const plate=(shape,d)=>new T.ExtrudeGeometry(shape,{depth:d,bevelEnabled:true,bevelSize:.004,bevelThickness:.005,bevelSegments:1,steps:1,curveSegments:2});
 const footing=(b,w=.5)=>{b.box(w,.16,w,stone,0,.03,0,null,.02);b.box(w*.72,.10,w*.72,stone,0,.15,0,null,.02);};

 /* ---- the weathervane ---- */
 art.extend('rr_vane',b=>{footing(b,.56);b.box(.13,2.5,.13,white,0,1.4,0,null,.014);b.box(.19,.05,.19,iron,0,2.66,0,null,.01);b.cylinder(.017,.022,.95,iron,0,3.12,0);b.sphere(.055,.055,.055,copper,0,2.95,0);
  for(const [a,l]of[[0,'S'],[1,'E'],[2,'N'],[3,'W']]){const q=a*Math.PI/2,x=Math.sin(q),z=Math.cos(q);b.beam([0,2.95,0],[x*.33,2.95,z*.33],.014,.014,iron);b.mesh(letter(l,.12),gilt,x*.41,2.95,z*.41,[0,0,0],null,false);}
  const top=new K.Model('Vane');top.cylinder(.026,.026,.10,brass,0,0,0);top.beam([0,.055,-.62],[0,.055,.62],.016,.022,copper);
  const tip=new T.Shape();tip.moveTo(.80,0);tip.lineTo(.60,.085);tip.lineTo(.635,0);tip.lineTo(.60,-.085);tip.closePath();top.mesh(plate(tip,.010),copper,0,.055,0,[0,-Math.PI/2,0],null,false);
  const end=new T.Shape();end.moveTo(-.52,0);end.lineTo(-.64,.12);end.lineTo(-.82,.12);end.lineTo(-.72,0);end.lineTo(-.82,-.12);end.lineTo(-.64,-.12);end.closePath();top.mesh(plate(end,.010),copper,0,.055,0,[0,-Math.PI/2,0],null,false);
  top.mesh(plate(runner(1.16),.022),gilt,.011,.065,0,[0,-Math.PI/2,0],null,false);
  const root=top.finish();root.name='Rider road | vane';root.userData.keep=true;b.add(root,0,3.60,0);});
 function letter(l,h){const s=[],bar=(x0,y0,x1,y1,w=.17)=>{const dx=x1-x0,dy=y1-y0,n=Math.hypot(dx,dy),nx=-dy/n*w/2,ny=dx/n*w/2,q=new T.Shape();q.moveTo(x0+nx,y0+ny);q.lineTo(x1+nx,y1+ny);q.lineTo(x1-nx,y1-ny);q.lineTo(x0-nx,y0-ny);q.closePath();s.push(q);};
  if(l==='N'){bar(-.3,-.5,-.3,.5);bar(.3,-.5,.3,.5);bar(-.3,.46,.3,-.46);}else if(l==='E'){bar(-.28,-.5,-.28,.5);bar(-.3,.42,.32,.42);bar(-.3,0,.2,0);bar(-.3,-.42,.32,-.42);}else if(l==='W'){bar(-.46,.5,-.22,-.46);bar(-.22,-.46,0,.24);bar(0,.24,.22,-.46);bar(.22,-.46,.46,.5);}else{bar(-.3,.42,.32,.42);bar(-.28,.42,-.28,.02);bar(-.3,.02,.3,.02);bar(.28,.02,.28,-.42);bar(-.32,-.42,.3,-.42);}
  const g=new T.ExtrudeGeometry(s,{depth:.1,bevelEnabled:false});g.translate(0,0,-.05);g.scale(h,h,h);return g;}

 /* ---- the flag ---- */
 const NX=22,NY=10,FW=1.95,FH=1.22,canvas=document.createElement('canvas');canvas.width=512;canvas.height=320;const flagTex=new T.CanvasTexture(canvas);flagTex.colorSpace=T.SRGBColorSpace;flagTex.anisotropy=4;
 const cloth=new T.MeshStandardMaterial({name:'Rider road | flag linen',map:flagTex,roughness:.92,metalness:0,side:T.DoubleSide,normalMap:K.mats.cloth.normalMap,normalScale:new T.Vector2(.18,.18)});cloth.userData.shared=true;
 function paint(){const c=colour(),x=canvas.getContext('2d'),deep='#2e4637';x.fillStyle=c.ink;x.fillRect(0,0,512,320);x.fillStyle=deep;x.fillRect(0,0,512,26);x.fillRect(0,294,512,26);x.fillStyle=c.edge||'#c79a45';x.fillRect(0,30,512,7);x.fillRect(0,283,512,7);
  x.fillStyle=deep;x.beginPath();RUNNER.forEach(([a,b],i)=>{const px=256-a*318,py=246-b*318;i?x.lineTo(px,py):x.moveTo(px,py);});x.closePath();x.fill();flagTex.needsUpdate=true;}
 paint();
 art.extend('rr_flag',b=>{footing(b,.62);b.cylinder(.034,.052,5.9,white,0,3.05,0);b.cylinder(.060,.060,.05,brass,0,.26,0);b.sphere(.075,.075,.075,gilt,0,6.06,0);b.cylinder(.012,.012,.16,iron,0,5.93,.05,[Math.PI/2,0,0],8);b.tube([[.045,5.9,.03],[.075,3.4,.05],[.055,1.15,.04]],.005,K.mats.cloth);b.box(.03,.14,.03,iron,.055,1.15,.03);
  const g=new T.Group();g.name='Rider road | flag';g.userData.keep=true;const m=new T.Mesh(new T.PlaneGeometry(FW,FH,NX,NY),cloth);m.geometry.translate(FW/2+.045,0,0);m.name='Rider road | flag cloth';m.castShadow=m.receiveShadow=true;g.add(m);b.add(g,0,5.20,0);});
 /** the cloth: held at the mast, rolling out to the free end; in still air it hangs a little */
 function wave(mesh,blow,clock){let g=mesh.geometry;if(!g.userData.own){g=mesh.geometry=g.clone();g.userData={own:true};g.userData.rest=g.attributes.position.array.slice();mesh.frustumCulled=false;}
  const p=g.attributes.position,r=g.userData.rest,lift=Math.min(1,.30+blow*1.15),amp=.105+.15*blow;for(let i=0;i<p.count;i++){const u=Math.max(0,(r[i*3]-.045)/FW),v=r[i*3+1]/FH,a=clock*3.1-u*7.2+v*.9,s=Math.sqrt(u),hang=(1-lift)*u*u*FW*.62;p.setXYZ(i,.045+u*FW*(1-.10*(1-lift)-.03*u*Math.abs(Math.sin(a))),r[i*3+1]-hang-.03*u*Math.sin(clock*1.3),amp*s*(Math.sin(a)+.38*Math.sin(a*1.9+1.1+v*2.2)));}
  p.needsUpdate=true;g.computeVertexNormals();}

 /* ---- the statue ---- */
 const skins={rr_bronze:new T.MeshStandardMaterial({name:'Rider road | cast bronze',color:'#a87a4c',vertexColors:true,metalness:.80,roughness:.43,side:T.DoubleSide}),rr_gold:new T.MeshStandardMaterial({name:'Rider road | gold',color:'#f3c45c',vertexColors:true,metalness:.94,roughness:.30,side:T.DoubleSide})};for(const k in skins)skins[k].userData.shared=true;
 const casts={rr_bronze:null,rr_gold:null},signs={};
 function sign(kind){if(signs[kind])return signs[kind];const c=document.createElement('canvas');c.width=512;c.height=128;const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;const m=new T.MeshStandardMaterial({name:'Rider road | name plate',map:t,metalness:.45,roughness:.42});m.userData.shared=true;return signs[kind]={c,t,m,text:null};}
 function write(kind,text){const s=sign(kind);if(s.text===text)return;s.text=text;const x=s.c.getContext('2d'),g=x.createLinearGradient(0,0,512,128),gold=kind==='rr_gold';for(const [a,b]of gold?[[0,'#f0cf7a'],[.5,'#fff0b8'],[1,'#d8a840']]:[[0,'#a9824f'],[.5,'#c9a36c'],[1,'#8d6a3d']])g.addColorStop(a,b);x.fillStyle=g;x.fillRect(0,0,512,128);x.strokeStyle='#3a2612';x.lineWidth=4;x.strokeRect(9,9,494,110);
  let f=70;do{f-=2;x.font='700 '+f+'px "Iowan Old Style",Palatino,Georgia,serif';}while(x.measureText(text).width>440&&f>24);x.textAlign='center';x.fillStyle='#2f1d0c';x.fillText(text,256,64+f*.34);s.t.needsUpdate=true;}
 for(const kind of Object.keys(STATUES))art.extend(kind,b=>{const w=kind==='rr_gold'?1.16:1.06,L=2.25;b.box(w+.44,.16,L+.44,stone,0,.04,0,null,.03);b.box(w+.20,.12,L+.20,stone,0,.17,0,null,.03);
  for(const [y,h]of[[.355,.25],[.605,.25]])for(const s of[-1,1]){b.box(w/2-.004,h-.008,L,stone,s*w/4,y,0,null,.018);}b.box(w+.14,.12,L+.14,stone,0,.79,0,null,.03);
  b.mesh(new T.PlaneGeometry(.62,.155),sign(kind).m,0,.50,L/2+.018,null,null,false);b.box(.66,.19,.018,kind==='rr_gold'?gilt:copper,0,.50,L/2,null,.004);for(const x of[-.30,.30])b.bolt(x,.50,L/2+.020,.008);
  const g=new T.Group();g.name='Rider road | horse';g.userData.keep=true;if(casts[kind])g.add(casts[kind].mesh());b.add(g,0,PLINTH-.01,0);});
 /** `cast`: {geometry} of the horse as it stood when it was modelled; the pieces that stand already get it too */
 function setCast(kind,parts,name){write(kind,name);const old=casts[kind];casts[kind]={parts,mesh(){const g=new T.Group();for(const p of parts){const m=new T.Mesh(p.geometry,p.hair?hairSkin(kind,p.hair):skins[kind]);m.name='Rider road | cast '+(p.hair?'mane':'body');m.castShadow=m.receiveShadow=true;g.add(m);}return g;}};
  art.templates.delete(kind);for(const root of roots(kind))root.traverse(o=>{if(o.name!=='Rider road | horse')return;o.clear();o.add(casts[kind].mesh());G.programWarmup?.soon?.(o,6000,{files:true});});if(old)for(const p of old.parts)p.geometry.dispose();}
 const hairs=new Map();function hairSkin(kind,map){const k=kind+map.uuid;if(hairs.has(k))return hairs.get(k);const m=skins[kind].clone();m.name+=' mane';m.map=map;m.alphaTest=.30;m.alphaToCoverage=true;m.color.multiplyScalar(1.5);m.userData.shared=true;hairs.set(k,m);return m;}
 const roots=kind=>{const l=[];for(const o of G.ranchSys?.decorObjs||[])if(o.d.t===kind)l.push(o.g);return l;};

 /* ---- every moment ---- */
 let look=0,vanes=[],flags=[],yaw=null,seconds=0,want={};const at=new T.Vector3();
 function tick(dt){seconds+=dt;look-=dt;if(look<0){look=1.5;vanes=[];flags=[];want={};const eye=G.camera.position;for(const o of G.ranchSys?.decorObjs||[]){const t=o.d.t;if(!(t in PIECES))continue;const d=Math.hypot(o.d.x-eye.x,o.d.z-eye.z);if(STATUES[t]){if(!casts[t]&&d<190)want[t]=true;continue;}if(d>120)continue;o.g.traverse(q=>{if(q.name==='Rider road | vane')vanes.push([q,o.g]);else if(q.name==='Rider road | flag')flags.push([q,o.g]);});}
   for(const t in want)model(t);}
  if(!vanes.length&&!flags.length)return;const blow=WIND.blow.value,clock=WIND.clock.value,to=Math.atan2(HEADING[0],HEADING[1])+.16*Math.sin(seconds*.37)*(.4+blow)+.07*Math.sin(seconds*1.31+1)*blow;yaw=yaw===null?to:yaw+(to-yaw)*Math.min(1,dt*1.6);
  for(const [q,root]of vanes)q.rotation.y=yaw+Math.PI-root.rotation.y;                      // it looks to where the wind comes from
  for(const [q,root]of flags){q.rotation.y=yaw-Math.PI/2-root.rotation.y;const m=q.children[0];if(m)wave(m,blow,clock+seconds*.35);}}
 return {tick,setCast,write,paint,casts,statues:STATUES,roots,plinth:PLINTH};
}
