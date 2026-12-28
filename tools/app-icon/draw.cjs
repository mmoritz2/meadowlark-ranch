/* The game's icon from the game's own horse (studio page breeds.html).
   QA_URL=http://127.0.0.1:PORT node tools/app-icon/draw.cjs OUTDIR tools/app-icon/shots.json, then
   python3 tools/app-icon/finish.py OUTDIR tools/app-icon/shots.json   (a = the icon, am1 = the round one of the website, b c d = other choices)
   shot: {name,key,gait,t,cam:[x,y,z] offsets from the head, look:[..], fov, rim, fill, sky:[top,mid,low], glow:[u,v,r,strength]} */
const fs=require('fs'),path=require('path'),ROOT=path.resolve(__dirname,'../..');
const QA=require(ROOT+'/tools/qa-platform.cjs'),out=process.argv[2],shots=JSON.parse(fs.readFileSync(process.argv[3]));fs.mkdirSync(out,{recursive:true});
const inj=String.raw`
window.__shot=async s=>{
 await select(s.key);const T=THREE,P=1024;
 const c=document.createElement('canvas');c.width=c.height=1024;const g=c.getContext('2d'),l=g.createLinearGradient(0,0,0,1024);s.sky.forEach((k,i)=>l.addColorStop(i/(s.sky.length-1),k));g.fillStyle=l;g.fillRect(0,0,1024,1024);
 if(s.glow){const [u,v,r,col]=s.glow,q=g.createRadialGradient(u*1024,v*1024,0,u*1024,v*1024,r*1024);q.addColorStop(0,col);q.addColorStop(.35,col+'99');q.addColorStop(1,col+'00');g.fillStyle=q;g.fillRect(0,0,1024,1024);}
 for(const [u,v,r,a] of []){const q=g.createRadialGradient(u*1024,v*1024,0,u*1024,v*1024,r*1024);q.addColorStop(0,'rgba(255,240,200,'+a+')');q.addColorStop(.8,'rgba(255,225,170,'+a*.8+')');q.addColorStop(1,'rgba(255,220,160,0)');g.fillStyle=q;g.fillRect(0,0,1024,1024);}
 const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;scene.background=tx;scene.fog=null;floor.visible=false;ring.visible=false;
 paused=true;controls.autoRotate=false;controls.resetMotion();headView=false;motion.set(s.gait||'stand',{});
 for(let i=0;i<Math.round(s.t*60);i++)simulate(1/60);
 horse.updateMatrixWorld(true);let head=null;horse.traverse(o=>{if(o.isBone&&/head/i.test(o.name)&&!head)head=o;});const h=new T.Vector3(),v=new T.Vector3();{let m=null,n=0;horse.traverse(o=>{if(o.isSkinnedMesh&&o.geometry.attributes.position.count>n&&!/hair|mane|feather|wing/i.test(o.name+o.material?.name)){m=o;n=o.geometry.attributes.position.count;}});
  const pts=[];for(let i=0;i<n;i+=3){m.getVertexPosition(i,v).applyMatrix4(m.matrixWorld);pts.push([v.x,v.y,v.z]);}const top=pts.reduce((a,b)=>b[1]>a[1]?b:a),nose=pts.reduce((a,b)=>b[2]>a[2]?b:a);window.__marks=[m.name,top,nose];h.set((top[0]+nose[0])/2,(top[1]+nose[1])/2,(top[2]+nose[2])/2);}
 scene.traverse(o=>{if(o.isHemisphereLight){o.intensity=s.hemi??1;if(s.hemiSky)o.color.set(s.hemiSky);if(s.hemiGround)o.groundColor.set(s.hemiGround);}});scene.environmentIntensity=s.env??.7;
 const put=(L,a)=>{L.position.set(h.x+a[0],h.y+a[1],h.z+a[2]);L.target.position.copy(h);scene.add(L.target);L.target.updateMatrixWorld();L.color.set(a[4]);L.intensity=a[3];};
 put(sun,s.key1);put(fill,s.fill);if(!window.__rim){window.__rim=new T.DirectionalLight();scene.add(window.__rim);}put(window.__rim,s.rim);Object.assign(sun.shadow.camera,{left:-1.6,right:1.6,top:1.6,bottom:-1.6,near:.1,far:20});sun.shadow.camera.updateProjectionMatrix();
 await new Promise(r=>setTimeout(r,900));if(s.blink)await new Promise(r=>setTimeout(r,s.blink*1000));
 renderer.toneMappingExposure=s.exposure??1.05;renderer.setPixelRatio(2);renderer.setSize(P,P);camera.clearViewOffset();camera.fov=s.fov;camera.aspect=1;camera.updateProjectionMatrix();
 camera.position.set(h.x+s.cam[0],h.y+s.cam[1],h.z+s.cam[2]);camera.lookAt(h.x+s.look[0],h.y+s.look[1],h.z+s.look[2]);camera.updateMatrixWorld();
 const hm=instance.proudHair?.mesh,hu=instance.proudHair?.uniforms,keep=hm?.onBeforeRender;if(s.sway&&hm)hm.onBeforeRender=()=>{hu.phSway.value.set(...s.sway);hu.phWind.value=s.wind||0;for(const q of hu.phHands.value)q.w=0;};const take=b=>{scene.background=new T.Color(b);renderer.render(scene,camera);renderer.render(scene,camera);return renderer.domElement.toDataURL('image/png').split(',')[1];};const black=take('#000000'),white=take('#ffffff');const tell=[hu?.phSway.value.toArray(),hu?.phWind.value,hu?.phEars.value.toArray(),hu?.phHands.value.map(q=>q.toArray())];if(hm)hm.onBeforeRender=keep;return {head:[tell,__marks,h.toArray()],black,white};
};`;
(async()=>{const b=await QA.chromium.launch({headless:true,args:QA.gpuArgs()}),p=await b.newPage({viewport:{width:1100,height:1100},deviceScaleFactor:1});p.on('pageerror',e=>console.error('PAGE',e.message.slice(0,300)));
 try{await p.route('**/breeds.html*',r=>r.fulfill({contentType:'text/html',body:fs.readFileSync(ROOT+'/breeds.html','utf8').replace('</script></body>',inj+'\n</script></body>')}));
 await p.goto(QA.BASE+'/breeds.html?horse='+shots[0].key,{timeout:120000});await p.waitForFunction(()=>window.__shot&&JSON.parse(render_game_to_text()).modelReady&&!JSON.parse(render_game_to_text()).loading,null,{timeout:120000});
 for(const s of shots){const r=await p.evaluate(s=>__shot(s),s);for(const k of ['black','white'])fs.writeFileSync(path.join(out,s.name+'-'+k+'.png'),Buffer.from(r[k],'base64'));console.log(s.name,JSON.stringify(r.head));}
 }finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
