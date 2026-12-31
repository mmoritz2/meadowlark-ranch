/* Refresh catalog thumbnails from the actual production Studio model pipeline. */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const QA=require('../qa-platform.cjs'),root=path.resolve(__dirname,'../..'),out=path.join(root,'assets/breed-thumbnails');
const catalog=JSON.parse(fs.readFileSync(path.join(root,'assets/models/artist-breeds/manifest.json')));
const prior=JSON.parse(fs.readFileSync(path.join(out,'index.json')));
const keys=process.env.HORSE_THUMB_KEYS?.split(',')||[...new Set([...Object.keys(catalog.breeds),...prior.filter(k=>k!=='artist-study'),'white-western','bay-western','bay-sporthorse-native'])];
const ELDER=process.env.BLACKDRAGON==='elder';   // the dragons of the build without the Black Dragon's body
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const injection=String.raw`
const nativeThumbnailRows=new Map(),nativeThumbnailFog=scene.fog;   // taken away for every picture, wanted again by the studio for the next horse
const nativeThumbnailReady=(async()=>{
 const data=await import('./assets/features/new-breeds.js?native-roster-thumbnails=1');
 const {registerFantasyTheme,registerFantasyAppearance}=await import('./assets/equine-fantasy.js?v=artist-breeds-1');
 for(const [key,theme] of Object.entries(data.THEMES))registerFantasyTheme(key,theme.cfg,theme.fx);
 for(const row of data.ROWS){
  const flags=row[7];nativeThumbnailRows.set(row[0],row);lib.alias(row[0],flags.body,row);
  if(flags.coat)registerFantasyAppearance(row[0],{theme:flags.coat,mane:flags.maneCol||row[6],...(flags.horn?{horn:true}:{})});
 }
 // The alicorn, the ashwing and the other magical roster horses the studio's own list leaves out.
 const {registerRosterPreviews}=await import('./assets/features/horse-roster.js?v=wild-bond-1-loon-lake-4');
 for(const row of registerRosterPreviews(lib))if(!nativeThumbnailRows.has(row[0]))nativeThumbnailRows.set(row[0],row);
 const {registerClubHorsePreviews}=await import('./assets/features/clubs-boards.js?thumbnails=1'),{registerMarketHorsePreviews}=await import('./assets/features/market-summon-keys-pets.js?thumbnails=1');
 for(const row of [...registerClubHorsePreviews(lib),...registerMarketHorsePreviews(lib)])if(!nativeThumbnailRows.has(row[0]))nativeThumbnailRows.set(row[0],row);
})();
window.nativeRosterThumbnail=async key=>{
 await nativeThumbnailReady;
 // A key the library does not know quietly becomes a bay: never save that as this horse's picture.
 if(key!=='bay'&&lib.resolve(key)==='bay')throw Error('Thumbnail horse unknown: '+key);
 scene.fog??=nativeThumbnailFog;await select(key);if(loading||selectedKey!==key||!horse)throw Error('Thumbnail model missing: '+key);
 const row=nativeThumbnailRows.get(key);
 if(row&&!instance.profile.akhalBody){   // the proud horses are dressed when they are made (akhal-looks.js)
  const {configureNativeCustomization}=await import('./assets/native-horse-customization.js?v=native-roster-1'),flags=row[7];
  configureNativeCustomization({THREE,rig:instance,defaults:row,horse:{id:'thumbnail-'+key,breed:key,colors:{body:row[5],mane:flags.maneCol||row[6]},mark:flags.mark||'none',markCol:flags.markCol,coat:flags.coat}});
 }
 // The big creator dragons: standing, a shadow as wide as their wings, and light through the wing skin from behind.
 const big=!!instance.profile.nativeDragon&&!instance.profile.dragonLook,cam=sun.shadow.camera;
 Object.assign(cam,big?{left:-11,right:11,top:11,bottom:-11,far:32}:{left:-4,right:4,top:4,bottom:-4,far:15});sun.position.set(-3,7,5).multiplyScalar(big?1.9:1);cam.updateProjectionMatrix();sun.shadow.needsUpdate=true;fill.intensity=big?2.6:1.15;floor.material.color.set(0xb4b8aa).multiplyScalar(big?.84:1);
 paused=true;controls.autoRotate=false;controls.resetMotion();motion?.set(instance.profile.dragonLook||big?'stand':'rest');motion?.update(instance.profile.dragonLook?.05:big?.8:0);   // as made, a dragon has wide open eyes; stern is how he stands

 accessories?.update(accessories.signature==='dragon-horse'?.1:0);   // a dragon's leather wings are laid out when a moment passes, not before
 if(big){draw();await new Promise(done=>setTimeout(done,1500));}   // the pattern of the scales comes as a picture of its own
 {const wings=[];horse.traverse(o=>{if(o.userData.flutter&&o.userData.ready)wings.push(o.userData.ready);});if(wings.length){await Promise.all(wings);accessories?.update(.1);}}   // the pattern of a butterfly's wings is a picture of its own
 ring.visible=false;scene.fog=null;renderer.setPixelRatio(1);renderer.setSize(640,480);
 camera.clearViewOffset();camera.aspect=640/480;camera.updateProjectionMatrix();headView=false;draw();
 // Every point that is drawn. A feather is one shape used many times, so each is measured where it stands.
 const point=new THREE.Vector3(),place=new THREE.Matrix4(),box=new THREE.Box3(),bounds=new THREE.Box3();
 const visit=use=>horse.traverse(mesh=>{if(!mesh.isMesh||!mesh.visible)return;const positions=mesh.geometry.attributes.position;
  if(mesh.isInstancedMesh){box.setFromBufferAttribute(positions);
   for(let i=0;i<mesh.count;i++){mesh.getMatrixAt(i,place);place.premultiply(mesh.matrixWorld);
    for(let c=0;c<8;c++)use(point.set(c&1?box.max.x:box.min.x,c&2?box.max.y:box.min.y,c&4?box.max.z:box.min.z).applyMatrix4(place));}
   return;}
  for(let i=0;i<positions.count;i++)use(mesh.getVertexPosition(i,point).applyMatrix4(mesh.matrixWorld));
 });
 horse.updateMatrixWorld(true);visit(p=>bounds.expandByPoint(p));bounds.getCenter(controls.target);
 const direction=new THREE.Vector3(-.84,.12,.55).normalize();
 const right=new THREE.Vector3().crossVectors(new THREE.Vector3(0,1,0),direction).normalize();
 const up=new THREE.Vector3().crossVectors(direction,right);
 const tanV=Math.tan(THREE.MathUtils.degToRad(camera.fov*.5));let distance=1.4;
 visit(p=>{p.sub(controls.target);const depth=p.dot(direction);distance=Math.max(distance,depth+Math.abs(p.dot(right))/(tanV*camera.aspect*.88),depth+Math.abs(p.dot(up))/(tanV*.86));});
 controls.minDistance=.1;controls.maxDistance=distance*2;camera.position.copy(controls.target).addScaledVector(direction,distance*1.025);camera.lookAt(controls.target);draw();
 const geometry=breedStudioInspect(),screen=new THREE.Box3();camera.updateMatrixWorld();visit(p=>screen.expandByPoint(p.project(camera)));
 geometry.projected={left:screen.min.x,right:screen.max.x,top:screen.max.y,bottom:screen.min.y};
 const state=JSON.parse(render_game_to_text());
 let picture=renderer.domElement;
 if(big){   // the ranch shows them in stronger colours than the studio's even light; the grey behind them stays as it is behind every horse
  picture=document.createElement('canvas');picture.width=640;picture.height=480;const pen=picture.getContext('2d');draw();pen.drawImage(renderer.domElement,0,0);const image=pen.getImageData(0,0,640,480),d=image.data,G=.86,S=1.75,back=[d[0],d[1],d[2]].map(v=>(v/255)/Math.pow(v/255,G));
  for(let i=0;i<d.length;i+=4){const c=[0,1,2].map(k=>Math.pow(d[i+k]/255,G)*back[k]),l=c[0]*.3+c[1]*.59+c[2]*.11,s=1+(S-1)*Math.min(1,Math.max(0,(.80-l)/.15));for(let k=0;k<3;k++)d[i+k]=255*Math.min(1,Math.max(0,l+(c[k]-l)*s));}
  pen.putImageData(image,0,0);
 }
 const blob=await new Promise(resolve=>picture.toBlob(resolve,'image/webp',.93));
 if(!blob||blob.type!=='image/webp')throw Error('WebP rendering unavailable');
 return{file:breedPortrait(key),geometry,state,bytes:Array.from(new Uint8Array(await blob.arrayBuffer()))};
};`;
(async()=>{
 const browser=await QA.chromium.launch({headless:true,args:QA.gpuArgs()});
 const page=await browser.newPage({viewport:{width:640,height:480},deviceScaleFactor:1}),errors=[],records=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 try{
  await page.route('**/assets/features/new-breeds.js?native-roster-thumbnails=1',route=>route.fulfill({contentType:'text/javascript',body:fs.readFileSync(path.join(root,'assets/features/new-breeds.js'),'utf8')+'\nexport {THEMES};\n'}));
  await page.route('**/breeds.html*',route=>{
   let html=fs.readFileSync(path.join(root,'breeds.html'),'utf8');
   html=html.replace('</head>','<style>main{display:block}aside,.caption,.controls,.hint,#status{display:none!important}#stage{width:640px;height:480px}</style></head>');
   html=html.replace('</script></body>',injection+'\n</script></body>');
   return route.fulfill({contentType:'text/html',body:html});
  });
  await page.goto(QA.BASE+'/breeds.html?horse=white-western'+(ELDER?'&blackdragon=elder':''),{timeout:120000});
  await page.waitForFunction(()=>window.nativeRosterThumbnail&&JSON.parse(render_game_to_text()).modelReady&&!JSON.parse(render_game_to_text()).loading,null,{timeout:120000});
  for(const key of keys){
   const r=await page.evaluate(key=>nativeRosterThumbnail(key),key),g=r.geometry,p=g.projected;
   assert(g.finite,key+' nonfinite');assert(g.bones>=677||/akhal|dragon-look|european-dragon|black-dragon/.test(JSON.stringify(r.state.asset)),key+' missing full native rig');
   assert(p.left>=-1.01&&p.right<=1.01&&p.top<=1.01&&p.bottom>=-1.01,key+' cropped '+JSON.stringify(p));
   const data=Buffer.from(r.bytes);fs.writeFileSync(path.join(out,(ELDER&&!r.file.startsWith('elder-')?'elder-':'')+r.file+'.webp'),data);   // the name under which the menus ask for it
   records.push({key,sha256:hash(data),bytes:data.length,bones:g.bones,vertices:g.vertices,projectedBounds:p,asset:r.state.asset});
   console.log(JSON.stringify({key,bones:g.bones,bytes:data.length}));
  }
  assert.equal(errors.length,0,errors.join('\n'));
  if(!process.env.HORSE_THUMB_KEYS)fs.writeFileSync(path.join(out,'index.json'),JSON.stringify([...new Set([...prior,...keys])],null,2)+'\n');
  fs.writeFileSync(path.join(root,'assets/models/native-roster',process.env.HORSE_THUMB_KEYS?'thumbnail-review-partial.json':'thumbnail-review.json'),JSON.stringify({render:'Actual production Breed Studio, native677 rig, source Western tack, rest pose',errors,records},null,2)+'\n');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
