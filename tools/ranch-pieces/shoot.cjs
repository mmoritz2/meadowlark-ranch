// The pictures on the shelf of the build panel (assets/ranch-pieces.webp) and on the card of the garden beds (assets/yard/crops.webp):
// every piece as it stands in the game, in a small studio.
//   NODE_PATH=… QA_URL=http://127.0.0.1:8538 node tools/ranch-pieces/shoot.cjs OUTDIR [keys…]     then   python3 tools/ranch-pieces/sheet.py OUTDIR
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');const wait=ms=>new Promise(r=>setTimeout(r,ms));
const [,,OUT,...only]=process.argv,BASE=process.env.QA_URL||'http://127.0.0.1:8538';fs.mkdirSync(OUT,{recursive:true});
// turn (radians), how close (1 = the whole piece just fits), how high the camera stands (parts of its distance)
const HOW={yd_coop:[-.55,.74,.26],yd_pond:[.35,.80,.42],yd_fold:[-.5,.78,.28],yd_rocks:[-.5,.86,.24],yd_hutch:[-.5,.80,.26],yd_sty:[-.5,.78,.28],yd_bed:[.5,.86,.46]};
// who stands with a home: [model, scale, x, z, turn, what it does, at which moment]
const WITH={yd_coop:[['hen',1,.62,1.35,-.75,'idle',1.0],['sussex',1,-.75,1.55,.9,'eat',.55],['chick',.34,.15,1.62,.5,'idle',.2],['chick',.34,.36,1.86,-1.2,'idle',.9],['chick',.34,-.12,1.9,2.2,'idle',.5]],
 yd_pond:[['motherduck',1,-.15,.55,.75,'swim',.2],['duck',.42,.30,.30,.9,'idle',.2],['duck',.42,.42,.62,.7,'idle',.6],['redhead',1,1.15,1.25,-.6,'idle',.3]],yd_fold:[['lamb',1,.75,1.5,-.6,'idle',.2],['lamb',1,-.35,1.8,.7,'idle',.8]],yd_rocks:[['goat',1,1.3,1.35,-.8,'idle',.3]],
 yd_hutch:[['bunny',1,.5,1.0,-.5,'idle',.3],['bunny',1,-.25,1.15,.8,'idle',.9]],yd_sty:[['piglet',1,.6,1.35,-.6,'idle',.2],['piglet',1,-.45,1.55,.8,'idle',.7]]};
(async()=>{const b=await chromium.launch({headless:true,args:['--use-angle=metal','--ignore-gpu-blocklist','--mute-audio']});
 const p=await(await b.newContext({viewport:{width:1000,height:800}})).newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,200)));
 await p.goto(BASE+'/ranch3d.html?qa&season=sun&feast=off&adopt=bay&emoji=0&small',{waitUntil:'commit'});await p.waitForFunction(()=>!document.getElementById('load')&&window.__features?.livingYard,null,{timeout:400000,polling:300});await wait(4000);
 const keys=await p.evaluate(async()=>{const G=window.__features,T=G.THREE,R=G.renderer||G.world.renderer;G.time.setDay(.45);G.hidePanels();await G.livingYard.homes;await G.livingYard.load();
  const cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;},S=new T.Scene(),c=cv(512,512),x=c.getContext('2d'),g=x.createRadialGradient(236,190,20,256,256,390);g.addColorStop(0,'#eef1dd');g.addColorStop(.55,'#d3dcb8');g.addColorStop(1,'#a3b283');x.fillStyle=g;x.fillRect(0,0,512,512);const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;S.background=tx;
  const hemi=new T.HemisphereLight(0xfffbf2,0x9a9a6c,2.0),key=new T.DirectionalLight(0xfff2dc,3.1),rim=new T.DirectionalLight(0xdfe9ff,1.3),floor=new T.Mesh(new T.PlaneGeometry(60,60),new T.ShadowMaterial({opacity:.24,color:0x2a3216}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.bias=-.0004;key.shadow.normalBias=.014;S.add(hemi,key,key.target,rim,rim.target,floor);if(G.scene.environment){S.environment=G.scene.environment;S.environmentIntensity=.35;}
  const cam=new T.PerspectiveCamera(24,1.25,.05,200);window.__shelf={S,cam,key,rim,floor,R};return Object.keys(G.tables.DECOR_CAT);});
 console.log(keys.length+' pieces');fs.writeFileSync(path.join(OUT,'keys.json'),JSON.stringify(keys));
 async function shot(name,key,how,who,crop){const t=Date.now(),data=await p.evaluate(async([key,how,who,crop])=>{const G=window.__features,T=G.THREE,{S,cam,key:sun,rim,R}=window.__shelf,RS=G.ranchSys,wait=ms=>new Promise(r=>setTimeout(r,ms));
   for(const o of RS.decorObjs.filter(o=>/^qa/.test(o.d.id)))RS.liftDecor(o);const at=G.horse.player.pos,o=RS.spawnDecor({id:'qa'+Math.round(performance.now()),t:key,x:at.x+3,z:at.z+6,ry:0});if(!o)return null;
   for(let i=0;i<60;i++){advanceTime(16);if(i%6===0)await wait(60);if(i%30===20)G.ranchUse?.refresh?.();}
   const box=new T.Group(),g=o.g,par=g.parent,was=[g.position.clone(),g.quaternion.clone()],mine=[];let bed=null;
   if(crop){bed=G.livingYard.kit.beds.create(o);bed.set(crop,1);G.livingYard.kit.beds.tick(.05);await wait(500);G.livingYard.kit.beds.tick(.05);}
   const size=R.getSize(new T.Vector2()),ratio=R.getPixelRatio(),tone=R.toneMapping,ex=R.toneMappingExposure,tg=R.getRenderTarget(),au=R.shadowMap.autoUpdate;let out='';
   try{S.add(box);box.add(g);g.position.set(0,0,0);g.rotation.set(0,0,0);const deep=0;
    for(const [k,sc,x,z,ry,clip,time] of who||[]){const I=await G.petModels.realInstance(k);if(!I)continue;I.root.scale.setScalar(sc);const h=new T.Group();h.add(I.root);h.position.set(x,clip==='swim'?.02:0,z);h.rotation.y=ry;box.add(h);const c=I.has(clip)?clip:'idle';I.update(0,{w:{[c]:1},snap:true,restart:c});I.update(time,{w:{[c]:1},snap:true});mine.push([h,I]);}
    if(bed){for(const m of G.livingYard.kit.beds.meshes||[]){}}
    const [turn,near,up]=how;box.rotation.y=turn;box.updateMatrixWorld(true);const b=new T.Box3().setFromObject(g);for(const [h] of mine)b.expandByObject(h);const m=b.getCenter(new T.Vector3()),s=b.getSize(new T.Vector3()).length()/2,d=s/Math.sin(12*Math.PI/180)*near;cam.position.set(m.x+d*.10,m.y+d*up,m.z+d*Math.sqrt(1-up*up-.01));cam.lookAt(m);cam.updateProjectionMatrix();
    const q=Math.max(2,s*1.5),L=sun.shadow.camera;L.left=L.bottom=-q;L.right=L.top=q;L.near=.1;L.far=q*6;L.updateProjectionMatrix();sun.target.position.copy(m);sun.position.copy(m).add(new T.Vector3(2.6,4.2,2.6).multiplyScalar(q/2.2));rim.target.position.copy(m);rim.position.copy(m).add(new T.Vector3(-3,2.4,-2.5));
    for(let k=0;k<6;k++){box.traverse(n=>{if('cullState' in n)n.cullState=0;});R.setPixelRatio(1);R.setSize(1200,960,false);R.setRenderTarget(null);R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.1;R.shadowMap.autoUpdate=true;R.shadowMap.needsUpdate=true;R.clear();R.render(S,cam);R.render(S,cam);const a=document.createElement('canvas');a.width=1200;a.height=960;a.getContext('2d').drawImage(R.domElement,0,0);out=a.toDataURL('image/png');R.setRenderTarget(tg);R.toneMapping=tone;await wait(130);g.position.set(0,0,0);g.rotation.set(0,0,0);box.updateMatrixWorld(true);}}
   finally{for(const [h,I]of mine){h.removeFromParent();I.dispose();}(par||G.scene).add(g);g.position.copy(was[0]);g.quaternion.copy(was[1]);S.remove(box);R.toneMapping=tone;R.toneMappingExposure=ex;R.setRenderTarget(tg);R.setPixelRatio(ratio);R.setSize(size.x,size.y,false);R.shadowMap.autoUpdate=au;bed?.dispose();RS.liftDecor(o);}
   return out;},[key,how,who,crop]);if(data)fs.writeFileSync(path.join(OUT,name+'.png'),Buffer.from(data.split(',')[1],'base64'));console.log(name,data?'ok':'NOTHING',Date.now()-t+' ms');}
 for(const k of only.length?only.filter(k=>keys.includes(k)):keys)try{await shot(k,k,HOW[k]||[-.5,.84,.30],WITH[k],k==='yd_bed'?'carrot':null);}catch(e){console.log(k,'FAILED',e.message.slice(0,200));}
 if(!only.length||only.includes('crops'))for(const c of['carrot','lettuce','pumpkin'])await shot('crop-'+c,'yd_bed',[.45,.60,.50],null,c);
 console.log('page errors',errs);await b.close();})();
