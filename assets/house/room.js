/* The shell of a room: four walls with real openings, boards or tiles under foot, beams overhead, windows with curtains and the
   land outside, a door, and a chimney with a fire. It is built once; another wall or floor only changes the paint and the pictures.
   What throws shadows is a second, unseen shell, so that a wall may be left out of the picture and the sun still comes in only
   where a window is. Told in the room's own places: the middle of the floor is 0, 0, 0. */
import {OFFSET,ROOM,OPEN,HEARTH,wallOf,floorOf} from './plan.mjs?v=1';
import {createLight} from './light.js?v=1';
import {createParts} from '../homes/parts.js?v=light-1';
const W=ROOM.w/2,D=ROOM.d/2,H=ROOM.h,THICK=ROOM.wall,LOW=.86;
const FRAMES={back:[0,-D,0,ROOM.w],front:[0,D,Math.PI,ROOM.w],left:[-W,0,Math.PI/2,ROOM.d],right:[W,0,-Math.PI/2,ROOM.d]},SIGN={back:1,front:-1,left:-1,right:1};
const CURTAIN={cream:'#d9c7a2',sage:'#8b9a7a',sprig:'#c69a8c',swallow:'#f0ebdf',butter:'#f2ead6',night:'#b9a06b',shiplap:'#6f8aa0',logs:'#8e5145',clay:'#f0e2c6',dusty:'#efe6d8'};
export function* buildRoom({G,view}){
 const X=createParts({G}),{T,Part,PI}=X,light=createLight({T,at:OFFSET}),{lit}=light,root=new T.Group(),loader=new T.TextureLoader();root.name='House | room';
 const quiet=()=>{},own=o=>{o.traverse(m=>{if(m.isMesh){m.onBeforeRender=quiet;m.receiveShadow=true;}});return o;};
 /* ---- pictures: each knows how many metres it covers ---- */
 const pics=new Map(),mean=new Map();
 function pic(name,{k=1,srgb=false,turn=0,dir='house/'}={}){const id=dir+name+'|'+k+'|'+turn;let t=pics.get(id);if(!t){t=loader.load(new URL('../textures/'+dir+name+'.webp?v=1',import.meta.url).href,x=>{if(srgb)average(dir+name,x.image);});t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(1/k,1/k);t.rotation=turn;t.anisotropy=8;if(srgb)t.colorSpace=T.SRGBColorSpace;pics.set(id,t);}return t;}
 const waiting=[];function average(id,img){if(mean.has(id))return;const c=document.createElement('canvas');c.width=c.height=8;const q=c.getContext('2d',{willReadFrequently:true});q.drawImage(img,0,0,8,8);const d=q.getImageData(0,0,8,8).data,s=[0,0,0],l=v=>Math.pow(v/255,2.2);for(let i=0;i<256;i+=4)for(let j=0;j<3;j++)s[j]+=l(d[i+j])/64;mean.set(id,s);for(const f of waiting)f();}
 /** colour a picture so that on the whole it is `color` */
 function dyed(m,id,color){const s=mean.get(id);m.color.set(color);if(s)m.color.setRGB(...['r','g','b'].map((c,i)=>Math.min(9,m.color[c]/Math.max(.02,(s[i]+s[0]*.25+s[1]*.25+s[2]*.25)/1.75))));}
 /* ---- the paints ---- */
 const std=(name,o)=>lit(new T.MeshStandardMaterial({name:'House | '+name,...o})),scale=(m,v)=>{m.normalScale=new T.Vector2(v,v);return m;};
 const wallM=std('wall',{roughness:.94}),lowM=std('panelling',{roughness:.55}),floorM=std('floor',{roughness:1}),ceilM=std('ceiling',{color:'#efe9dc',roughness:.96}),paintM=std('trim',{color:'#e9e3d6',roughness:.42}),beamM=lit(X.wood('house beam','#94806a',11.5,.62)),doorM=std('door',{color:'#e6dfd0',roughness:.40}),
  brassM=std('brass',{color:'#b8923f',roughness:.32,metalness:1}),ironM=std('iron',{color:'#2a2826',roughness:.62,metalness:.7}),sootM=std('soot',{color:'#17130f',roughness:1}),stoneM=lit(X.surface('chimney stone','#e6dac4',{map:'towns/drystone_diff.webp',nor:'towns/drystone_nor.webp',k:1.75,gain:2.4,own:.45,bump:1.1})),slabM=lit(X.surface('hearth slab','#b9aea0',{map:'landmarks/limestone_diff.webp',k:1.3,gain:2.7,own:.3,deep:.8})),
  clothM=lit(new T.MeshStandardMaterial({name:'House | curtain',roughness:.96,side:T.DoubleSide}),{thin:.62}),barkM=lit(X.wood('fire wood','#4b3524',9.5,.9)),emberM=new T.MeshStandardMaterial({name:'House | embers',color:'#1a0d07',emissive:'#ff5a1c',emissiveIntensity:2.4,roughness:1});
 for(const m of[beamM,barkM])m.userData.wood=true;scale(wallM,.5);scale(floorM,.7);clothM.normalMap=pic('linen_nor',{k:.32});scale(clothM,.5);wallM.userData.k=lowM.userData.k=floorM.userData.k=1;
 lowM.map=pic('white_planks_clean_diff',{k:.9,srgb:true});lowM.normalMap=pic('white_planks_clean_nor',{k:.9});scale(lowM,1.1);
 ceilM.map=pic('painted_plaster_wall_diff',{k:2.4,srgb:true,dir:'village/'});ceilM.normalMap=pic('painted_plaster_wall_nor_gl',{k:2.4,dir:'village/'});scale(ceilM,.35);

 /* ---- walls ---- */
 const flat=(w,h,t,holes)=>{const s=new T.Shape();s.moveTo(-w/2,0);s.lineTo(w/2,0);s.lineTo(w/2,h);s.lineTo(-w/2,h);s.closePath();for(const o of holes){const p=new T.Path(),l=o.x-o.w/2,r=o.x+o.w/2,f=Math.max(o.y,.0005),u=o.y+o.h;p.moveTo(l,f);p.lineTo(l,u);p.lineTo(r,u);p.lineTo(r,f);p.closePath();s.holes.push(p);}
  const g=new T.ExtrudeGeometry(s,{depth:t,bevelEnabled:false});g.translate(0,0,-t);const P=g.attributes.position,N=g.attributes.normal,U=g.attributes.uv;for(let i=0;i<P.count;i++){const nx=Math.abs(N.getX(i)),ny=Math.abs(N.getY(i));if(nx>.5)U.setXY(i,P.getZ(i),P.getY(i));else if(ny>.5)U.setXY(i,P.getX(i),P.getZ(i));else U.setXY(i,P.getX(i),P.getY(i));}return g;};
 const sides={},glass=[],windows=[],shade=new Part('shade');
 for(const side of Object.keys(FRAMES)){
  const [fx,fz,ry,len]=FRAMES[side],q=SIGN[side],b=new Part('wall '+side),holes=OPEN[side].map(o=>({...o,x:o.at*q})),door=holes.find(o=>o.kind==='door');b.root.name='House | '+side;
  X.turned(b,fx,0,fz,ry,()=>{
   b.put(flat(len+(side==='back'||side==='front'?THICK*2:0),H,THICK,holes),wallM,0,0,0,null,null);
   /* panelling up to the sills, its rail and the board along the floor */
   const run=(y,h,d,mat,cut)=>{let from=-len/2;const put=(a,e)=>{if(e-a<.03)return;const g=new T.BoxGeometry(e-a,h,d);if(mat===lowM){const U=g.attributes.uv,P=g.attributes.position;for(let i=0;i<P.count;i++)U.setXY(i,P.getX(i)+(a+e)/2,P.getY(i)+y);b.put(g,mat,(a+e)/2,y+h/2,d/2,null,null);}else b.box(e-a,h,d,mat,(a+e)/2,y+h/2,d/2,null,.006);};
    for(const o of cut.sort((p,r)=>p.x-r.x)){put(from,o.x-o.w/2);from=o.x+o.w/2;}put(from,len/2);};
   const gap=door?[{x:door.x,w:door.w+.20}]:[],fire=side==='back'?[{x:HEARTH.x,w:HEARTH.w}]:[];
   b.low=[];run(.0,LOW,.016,lowM,[...gap,...fire]);run(.0,.13,.030,paintM,[...gap,...fire]);run(LOW,.050,.040,paintM,[...gap,...fire]);run(H-.075,.075,.055,paintM,fire);run(H-.115,.04,.028,paintM,fire);
   for(const o of holes)o.kind==='door'?doorway(b,o):window_(b,o,side);
  });
  sides[side]=b;X.turned(shade,fx,0,fz,ry,()=>shade.put(flat(len+THICK*2,H+.1,THICK,holes),sootM,0,0,0,null,null));yield;
 }
 function casing(b,o,sill){const c=.085,p=.024;for(const s of[-1,1])b.box(c,o.h+(sill?.0:.02),p,paintM,o.x+s*(o.w/2+c/2),o.y+o.h/2,p/2,null,.006);b.box(o.w+c*2+.05,.105,p+.010,paintM,o.x,o.y+o.h+.0525,p/2+.005,null,.006);b.box(o.w+c*2+.10,.026,p+.040,paintM,o.x,o.y+o.h+.118,p/2+.020,null,.006);}
 function window_(b,o,side){
  casing(b,o,true);b.box(o.w+.30,.034,.16,paintM,o.x,o.y-.017,.045,null,.012);b.box(o.w+.18,.07,.022,paintM,o.x,o.y-.069,.030,null,.006);
  const z=-.15,f=.052,cx=o.x,cy=o.y+o.h/2;for(const s of[-1,1])b.box(f,o.h,.05,paintM,cx+s*(o.w/2-f/2),cy,z,null,.006);for(const s of[-1,1])b.box(o.w,f,.05,paintM,cx,cy+s*(o.h/2-f/2),z,null,.006);
  b.box(o.w-f*2,.045,.055,paintM,cx,cy+.05,z+.004,null,.006);for(let i=1;i<3;i++)b.box(.020,o.h-f*2,.034,paintM,cx-o.w/2+f+i*(o.w-f*2)/3,cy,z,null,.004);for(const y of[cy+.05+(o.h/2-f-.05)/2,cy+.05-(o.h/2-f+.05)/2])b.box(o.w-f*2,.018,.034,paintM,cx,y,z,null,.004);
  b.put(new T.TorusGeometry(.012,.004,5,10),brassM,cx,cy+.086,z+.034);
  const pane=new T.PlaneGeometry(o.w,o.h);pane.translate(cx,cy,z-.012);(b.panes||=[]).push(pane);
  /* rod, rings and two curtains drawn aside */
  const y=o.y+o.h+.20,half=o.w/2+.27;b.put(new T.CylinderGeometry(.0115,.0115,half*2,10),ironM,cx,y,.180,[0,0,PI/2]);for(const s of[-1,1]){b.ball(.022,.022,.022,ironM,cx+s*(half+.01),y,.180,null,10);b.box(.016,.016,.18,ironM,cx+s*(half-.07),y-.012,.09,null,0);b.box(.03,.09,.010,ironM,cx+s*(half-.07),y-.012,.006,null,0);curtain(b,cx+s*(o.w/2+.075),y-.028,s,hashOf(side,o.at,s));}}
 function hashOf(a,b,c){return X.hash(a.length*7+b*13,c+3);}
 function curtain(b,x,top,s,seed){const nx=80,ny=12,w0=.36,foot=.74,P=[],U=[],I=[];for(let j=0;j<=ny;j++){const v=j/ny,y=top-(top-foot)*v,tie=1-.10*Math.sin(PI*Math.min(1,v*1.1));for(let i=0;i<=nx;i++){const u=i/nx-.5,ph=u*PI*2*5+seed*6,q=Math.sin(ph),fold=(.030-.006*v)*q*(1.25-.25*q*q)+.011*Math.sin(ph*.47+v*2+seed*9)+.006*v*Math.sin(ph*2.1+seed*4);P.push(x+u*w0*tie+s*.018*v,y,.184+fold*(.72+.45*v));U.push(u*.62,y);}}
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i;I.push(a,a+nx+1,a+1,a+1,a+nx+1,a+nx+2);}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();b.put(g,clothM,0,0,0,null,null);
  for(let k=0;k<6;k++)b.put(new T.TorusGeometry(.019,.0028,5,12),ironM,x+(k/5-.5)*w0*.94,top+.024,.180,[0,PI/2,0]);}
 function doorway(b,o){casing(b,o,false);const z=-.115,w=o.w,h=o.h,x=o.x;b.box(w,.02,THICK,slabM,x,.008,-THICK/2,null,.004);b.box(w-.006,h-.012,.046,doorM,x,h/2+.004,z,null,.004);
  const st=.115,cols=[-1,1],rows=[[.17,.58],[.84,.74],[1.67,.30]];for(const c of cols)for(const [y,k]of rows){const pw=(w-st*3)/2,px=x+c*(pw/2+st/2);for(const s of[-1,1]){b.box(pw+.03,.018,.016,doorM,px,y+(s<0?0:k),z+.028,null,.005);b.box(.018,k,.016,doorM,px+s*(pw/2+.006),y+k/2,z+.028,null,.005);}b.box(pw-.07,k-.07,.014,doorM,px,y+k/2,z+.026,null,.006);}
  b.box(.055,.20,.010,brassM,x+w/2-.075,1.03,z+.026,null,.003);b.put(new T.CylinderGeometry(.009,.009,.045,8),brassM,x+w/2-.075,1.06,z+.048,[PI/2,0,0]);b.ball(.029,.029,.024,brassM,x+w/2-.075,1.06,z+.078,null,14);for(const y of[.28,1.05,1.84])b.box(.016,.10,.02,brassM,x-w/2+.010,y,z+.026,null,0);}

 /* ---- floor, ceiling and beams ---- */
 {const b=sides.floor=new Part('floor');b.root.name='House | floor';const g=new T.PlaneGeometry(ROOM.w+.02,ROOM.d+.02);g.rotateX(-PI/2);const P=g.attributes.position,U=g.attributes.uv;for(let i=0;i<P.count;i++)U.setXY(i,P.getX(i),-P.getZ(i));b.put(g,floorM,0,0,0,null,null);}
 {const b=sides.top=new Part('ceiling');b.root.name='House | ceiling';const g=new T.PlaneGeometry(ROOM.w+.02,ROOM.d+.02);g.rotateX(PI/2);const P=g.attributes.position,U=g.attributes.uv;for(let i=0;i<P.count;i++)U.setXY(i,P.getX(i),P.getZ(i));b.put(g,ceilM,0,H,0,null,null);for(const x of[-3.55,-1.42,1.42,3.55])b.box(.17,.17,ROOM.d,beamM,x,H-.082,0,null,.014);b.box(ROOM.w,.10,.13,beamM,0,H-.05,1.1,null,.012);shade.box(ROOM.w+THICK*2+.3,.16,ROOM.d+THICK*2+.3,sootM,0,H+.09,0,null,0);}
 yield;
 /* ---- the chimney ---- */
 {const b=sides.hearth=new Part('hearth'),z0=-D,w=HEARTH.w,d=HEARTH.deep,o=HEARTH.open,h=HEARTH.high;b.root.name='House | hearth';
  X.wall(b,{w,h:H,t:d,mat:stoneM,holes:[{x:0,y:0,w:o,h,arch:.15}],x:HEARTH.x,y:0,z:z0+d/2});
  b.box(o+.02,h+.1,.03,sootM,HEARTH.x,h/2,z0+.035,null,0);b.box(w+.02,.055,d+HEARTH.apron,slabM,HEARTH.x,.0275,z0+(d+HEARTH.apron)/2,null,.014);
  for(let i=0;i<9;i++){const a=PI*(i+.5)/9,rx=o/2+.075,ry=.15+.075;b.box(.155,.17,.075,slabM,HEARTH.x+Math.cos(a)*rx,h-.15+Math.sin(a)*ry,z0+d+.012,[0,0,a-PI/2+(Math.cos(a)*.32)],.014);}
  b.box(w+.16,.115,HEARTH.lip,beamM,HEARTH.x,HEARTH.shelf-.0575,z0+HEARTH.lip/2,null,.016);for(const s of[-1,1])b.box(.13,.20,.11,beamM,HEARTH.x+s*(w/2-.16),HEARTH.shelf-.21,z0+d+.05,null,.014);
  /* grate, logs and embers */
  const fz=z0+d*.50,fy=.055;for(const s of[-1,1]){b.box(.024,.024,d*.78,ironM,HEARTH.x+s*.25,fy+.085,fz+.02,null,.004);b.box(.03,.24,.03,ironM,HEARTH.x+s*.25,fy+.12,fz+.20,null,.004);b.ball(.026,.026,.026,brassM,HEARTH.x+s*.25,fy+.265,fz+.20,null,12);b.box(.024,.09,.024,ironM,HEARTH.x+s*.25,fy+.045,fz-.13,null,0);}
  for(let i=0;i<5;i++)b.box(.56,.016,.016,ironM,HEARTH.x,fy+.10,fz-.14+i*.075,null,0);
  for(const [x,y,z,l,r,ry,rz]of[[-.02,.165,-.09,.58,.052,.08,.02],[.03,.160,.05,.54,.047,-.10,-.03],[-.05,.245,-.02,.50,.043,.30,.05],[.09,.305,-.03,.40,.034,-.42,.10]]){const g=new T.CylinderGeometry(r*.92,r,l,11,4);const P=g.attributes.position;for(let i=0;i<P.count;i++){const k=1+.10*Math.sin(P.getY(i)*31+i);P.setX(i,P.getX(i)*k);P.setZ(i,P.getZ(i)*k);}g.computeVertexNormals();b.put(g,barkM,HEARTH.x+x,fy+y,fz+z,[0,ry,PI/2+rz],'wood');}
  for(let i=0;i<26;i++){const x=(X.hash(i,1)-.5)*.50,z=(X.hash(i,2)-.5)*.26,s=.018+.026*X.hash(i,3);b.put(new T.DodecahedronGeometry(s,0),i%3?emberM:sootM,HEARTH.x+x,fy+.02+.09*X.hash(i,5)*(1-Math.abs(x)*2),fz+z,[i,i*2,i*3],null);}
  shade.box(w,H,d,sootM,HEARTH.x,H/2,z0+d/2,null,0);}
 yield;
 const parts=root.userData.parts={};for(const [k,b]of Object.entries(sides)){for(const _ of b.finish())yield;const g=b.root;own(g);g.traverse(m=>{if(m.isMesh)m.castShadow=m.material===paintM||m.material===clothM||k==='hearth';});
  if(b.panes){for(const p of b.panes){const m=new T.Mesh(p,view.material);m.name='House | window pane';m.onBeforeRender=quiet;const [fx,fz,ry]=FRAMES[k];m.position.set(fx,0,fz);m.rotation.y=ry;g.add(m);glass.push(m);}}
  parts[k]=g;root.add(g);yield;}
 for(const _ of shade.finish())yield;own(shade.root);shade.root.name='House | shade';const dark=new T.MeshBasicMaterial({name:'House | shade only',colorWrite:false,depthWrite:false,side:T.DoubleSide});shade.root.traverse(m=>{if(m.isMesh){m.material=dark;m.castShadow=true;m.receiveShadow=false;m.renderOrder=-5;}});root.add(shade.root);
 /* the windows for the light: middle, and the way they look into the room */
 for(const side of Object.keys(FRAMES)){const n=side==='back'?[0,0,1]:side==='front'?[0,0,-1]:side==='left'?[1,0,0]:[-1,0,0];for(const o of OPEN[side])if(o.kind==='window'){const p=side==='back'?[o.at,-D]:side==='front'?[o.at,D]:side==='left'?[-W,o.at]:[W,o.at];windows.push({side,x:p[0],y:o.y+o.h/2,z:p[1],n,area:o.w*o.h*.72,w:o.w,h:o.h});}}
 windows.sort((a,b)=>(a.side==='front')-(b.side==='front'));windows.slice(0,6).forEach((o,i)=>{light.U.hsWin.value[i].set(o.x,o.y,o.z,o.area);light.U.hsWinN.value[i].set(...o.n);});
 /* ---- the fire ---- */
 const fire=new T.Group();fire.name='House | fire';fire.position.set(HEARTH.x,.055+.16,-D+HEARTH.deep*.5);const flame=X.flames();if(flame)for(const [w,h,z,x]of[[.50,.52,.02,0],[.36,.42,.10,.05],[.30,.34,-.08,-.07]]){const m=new T.Mesh(new T.PlaneGeometry(w,h),flame);m.position.set(x,h/2-.04,z);m.renderOrder=12;m.onBeforeRender=quiet;m.castShadow=false;fire.add(m);}root.add(fire);

 /* ---- another wall, another floor ---- */
 const style={w:null,f:null};
 function paper(){const s=wallOf(style.w);for(const k of['map','normalMap'])wallM[k]=null;wallM.color.set('#ffffff');wallM.roughness=.94;
  if(s.kind==='paper'){wallM.map=pic('paper_'+s.paper,{k:.72,srgb:true});wallM.normalMap=pic('linen_nor',{k:.30});scale(wallM,.16);wallM.color.setScalar(1);}
  else if(s.kind==='boards'){wallM.map=pic('white_planks_clean_diff',{k:1.5,srgb:true,turn:PI/2});wallM.normalMap=pic('white_planks_clean_nor',{k:1.5,turn:PI/2});scale(wallM,1.2);dyed(wallM,'house/white_planks_clean_diff',s.color);wallM.roughness=.6;}
  else if(s.kind==='logs'){wallM.map=pic('wood_plank_wall_diff',{k:2.0,srgb:true});wallM.normalMap=pic('wood_plank_wall_nor',{k:2.0});scale(wallM,1.5);dyed(wallM,'house/wood_plank_wall_diff',s.color);wallM.roughness=.72;}
  else{wallM.map=pic('painted_plaster_wall_diff',{k:2.4,srgb:true,dir:'village/'});wallM.normalMap=pic('painted_plaster_wall_nor_gl',{k:2.4,dir:'village/'});scale(wallM,.45);dyed(wallM,'village/painted_plaster_wall_diff',s.color);}
  const low=s.low||null;lowM.visible=!!low;if(low)dyed(lowM,'house/white_planks_clean_diff',low);const trim=low||(s.kind==='logs'?'#9c8263':s.kind==='boards'?'#f1ede4':'#efe2c8');paintM.color.set(trim);doorM.color.set(s.kind==='logs'?'#8f7556':low||'#f1ede2');dyed(ceilM,'village/painted_plaster_wall_diff',s.id==='night'?'#e4e2da':'#efe9dc');clothM.color.set(CURTAIN[s.id]||'#efe6d2');wallM.needsUpdate=true;}
 waiting.push(()=>{if(style.w)paper();if(style.f)boards();});
 function boards(){const f=floorOf(style.f);floorM.map=pic(f.tex+'_diff',{k:f.size,srgb:true});floorM.normalMap=pic(f.tex+'_nor',{k:f.size});floorM.roughnessMap=pic(f.tex+'_rough',{k:f.size});floorM.roughness=1;dyed(floorM,'house/'+f.tex+'_diff',f.color);floorM.needsUpdate=true;}
 function setStyle(w,f){if(w&&w!==style.w){style.w=w;paper();}if(f&&f!==style.f){style.f=f;boards();}}
 return {root,X,light,lit,parts,windows,fire,ember:emberM,setStyle,style,pic,own,loaded:()=>Promise.all([...pics.values()].map(t=>t.image?1:new Promise(r=>{let n=0;const q=()=>t.image||n++>160?r():setTimeout(q,50);q();}))),std,scale,quiet};
}
