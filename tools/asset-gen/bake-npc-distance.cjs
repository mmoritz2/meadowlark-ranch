// Render the residents (Microsoft Rocketbox bodies, MIT; original dyes, hats and scarves) as eight-view cards.
// Albedo and posed world normals keep distant residents responsive to live lighting.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),QA=require('../qa-platform.cjs');
const root=path.resolve(__dirname,'../..'),dest=path.join(root,'assets/models/npc-distance');fs.mkdirSync(dest,{recursive:true});
// BAKE_ONLY=fr_corin,fr_tilda bakes those alone and leaves everybody else's pictures as they are.
const only=(process.env.BAKE_ONLY||'').split(',').filter(Boolean),every=JSON.parse(fs.readFileSync(path.join(__dirname,'npc-distance-definitions.json'))),defs=only.length?every.filter(d=>only.includes(d.id)):every;
(async()=>{const browser=await QA.chromium.launch({headless:true,args:QA.gpuArgs(['--mute-audio'])});try{
 const page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/__npc_bake.html',r=>r.fulfill({contentType:'text/html',body:`<!doctype html><script type="importmap">{"imports":{"three":"/assets/vendor/three/build/three.module.js","three/addons/":"/assets/vendor/three/examples/jsm/"}}</script>`}));
 await page.goto(QA.BASE+'/__npc_bake.html');
 await page.evaluate(async()=>{
  const T=await import('three'),{GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js'),{clone}=await import('three/addons/utils/SkeletonUtils.js'),{createResidentLibrary}=await import('/assets/resident-library.js'),{createNPCCharacters,npcAppearance}=await import('/assets/npc-characters.js'),{createGroundSupport}=await import('/assets/rider-ground-support.js');
  const residents=createResidentLibrary({THREE:T,GLTFLoader,clone}),wardrobe={kit(){throw Error('Bake must not fall back to the wardrobe body');}},renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});renderer.setSize(64,128);renderer.setClearColor(0,0);renderer.toneMapping=T.NoToneMapping;
  /* Hair strands are cut out hard here: a soft strand edge would write its own half alpha over the solid hair behind it and leave see-through specks. */
  window.bakeNPC=async def=>{
   const scene=new T.Scene(),g=new T.Group(),entry={def,g};scene.add(g);const system=createNPCCharacters({THREE:T,riderLibrary:wardrobe,residents,limit:1});
   const step=dt=>system.update(dt,{entries:[entry],player:{x:0,z:5},ready:true});
   while(!system.get(def.id)){step(.05);await new Promise(r=>setTimeout(r,20));if(system.stats().failed.length)throw Error('NPC failed: '+def.id);}
   const rig=system.get(def.id);for(let i=0;i<30;i++)step(.05);
   const poses=def.folk?3:1,width=1.35,height=2.2,bottom=-.055,atlases=[false,true].map(()=>{const c=document.createElement('canvas');c.width=256;c.height=256*poses;return c;});
   const camera=new T.OrthographicCamera(-width/2,width/2,bottom+height,bottom,.1,30),materials=new Map(),groundSupport=createGroundSupport(T),footwear=[];
   rig.root.traverseVisible(m=>{if(m.isSkinnedMesh&&(m.userData.riderSurfaceRole==='footwear'||/Feet/.test(m.name))){groundSupport.prepare(m);footwear.push(m);}});
   rig.root.traverse(o=>{if(o.isMesh&&!materials.has(o.material)){const m=o.material;materials.set(m,{compile:m.onBeforeCompile,key:m.customProgramCacheKey,coverage:m.alphaToCoverage,blending:m.blending});m.alphaToCoverage=false;m.blending=T.NoBlending;}});
   let maxEdgeAlpha=0;
   for(let pose=0;pose<poses;pose++){
    if(pose){for(let i=0;i<35;i++){g.position.z+=.065;step(.05);}rig.action('walk').time=(pose===1?.12:.62)*rig.action('walk').getClip().duration;rig.mixer.update(0);}
    g.position.set(0,0,0);rig.root.position.y=0;g.updateMatrixWorld(true);let min=Infinity;
    for(const m of footwear)min=Math.min(min,groundSupport.minimum(m,m.matrixWorld));
    if(!Number.isFinite(min))throw Error('No finite resident footwear support: '+def.id+' pose '+pose);
    rig.root.position.y=.003-min;g.updateMatrixWorld(true);rig.updateHairMass?.();
    for(let channel=0;channel<2;channel++){
     const normal=channel===1;renderer.outputColorSpace=normal?T.LinearSRGBColorSpace:T.SRGBColorSpace;
     for(const[m,original]of materials){m.onBeforeCompile=(sh,r)=>{original.compile.call(m,sh,r);sh.fragmentShader=sh.fragmentShader.replace('uniform bool foliageMultisample;','const bool foliageMultisample=false;').replace('#include <opaque_fragment>',normal?'gl_FragColor=vec4(inverseTransformDirection(normal,viewMatrix)*.5+.5,1.0);':'gl_FragColor=vec4(diffuseColor.rgb,1.0);');};m.customProgramCacheKey=()=>original.key.call(m)+'-npc-bake-'+channel;m.needsUpdate=true;}
     const ctx=atlases[channel].getContext('2d');for(let view=0;view<8;view++){const a=view*Math.PI/4;camera.position.set(Math.sin(a)*10,0,Math.cos(a)*10);camera.lookAt(0,0,0);renderer.render(scene,camera);ctx.drawImage(renderer.domElement,view%4*64,(pose*2+Math.floor(view/4))*128);}
    }
   }
   for(const atlas of atlases){const ctx=atlas.getContext('2d');for(let row=0;row<poses*2;row++)for(let col=0;col<4;col++){const data=ctx.getImageData(col*64,row*128,64,128).data;for(let y=0;y<128;y++)for(let x=0;x<64;x++)if(x===0||x===63||y===0||y===127)maxEdgeAlpha=Math.max(maxEdgeAlpha,data[(y*64+x)*4+3]);}}
   for(const[m,o]of materials){m.onBeforeCompile=o.compile;m.customProgramCacheKey=o.key;m.alphaToCoverage=o.coverage;m.blending=o.blending;}
   const images=atlases.map(a=>a.toDataURL());system.dispose();return{id:def.id,appearance:npcAppearance(def),width,height,bottom,poses,views:8,tile:[64,128],maxEdgeAlpha,images};
  };
 });
 let entries=[];for(const def of defs){const {images,...meta}=await page.evaluate(def=>bakeNPC(def),def);meta.files={};for(let i=0;i<2;i++){const kind=i?'normals':'albedo',file=def.id+'-'+kind+'.png',bytes=Buffer.from(images[i].split(',')[1],'base64');fs.writeFileSync(path.join(dest,file),bytes);meta.files[kind]={file,bytes:bytes.length,sha256:crypto.createHash('sha256').update(bytes).digest('hex')};}entries.push(meta);console.log(def.id,meta.poses,meta.maxEdgeAlpha);if(meta.maxEdgeAlpha>0)throw Error('Atlas clipping '+def.id);}
 if(errors.length)throw Error(errors.join('\n'));
 if(only.length){const kept=JSON.parse(fs.readFileSync(path.join(dest,'manifest.json'))).entries.filter(e=>!only.includes(e.id)),all=new Map([...kept,...entries].map(e=>[e.id,e]));entries=every.map(d=>all.get(d.id)).filter(Boolean);}
 const sources=['assets/npc-characters.js','assets/resident-library.js','assets/resident-cast.js','assets/resident-props.js','tools/asset-gen/residents/residents.json','assets/models/residents/motion-f.bin','assets/models/residents/motion-m.bin'].map(file=>({file,sha256:crypto.createHash('sha256').update(fs.readFileSync(path.join(root,file))).digest('hex')}));
 fs.writeFileSync(path.join(dest,'manifest.json'),JSON.stringify({version:1,source:'Microsoft Rocketbox Avatar Library bodies, textures and motion (MIT, Copyright (c) 2020 Microsoft) with original Meadowlark dyes, hats, scarves and badge.',sources,entries},null,2)+'\n');console.log('Baked',entries.length,'residents');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
