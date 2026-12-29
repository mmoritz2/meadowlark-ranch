/* The little pictures of the horse's tricks on the page "Horse actions": the game's own horse, in the studio page breeds.html, caught in the middle of each.
   QA_URL=http://127.0.0.1:PORT node tools/rider-gestures/horse.cjs OUTDIR [breed], then python3 tools/rider-gestures/horse.py OUTDIR */
const fs=require('fs'),path=require('path'),ROOT=path.resolve(__dirname,'../..'),QA=require(ROOT+'/tools/qa-platform.cjs'),out=process.argv[2],breed=process.argv[3]||'bay';fs.mkdirSync(out,{recursive:true});
// name, how far into the trick (0..1), turn of the camera round the horse (0 = from the front, 1.57 = its left side)
const SHOTS=process.env.SHOTS?JSON.parse(process.env.SHOTS):[['nuzzle',.25,.75],['toss',.28,.95],['graze',.5,1.2],['rear',.42,1.2],['bow',.5,1.15],['kick',.38,1.35],['paw',.2,.95],['look',.2,.7],['come',.3,.7],['brush',0,1.25]];
const inj=String.raw`
window.__trick=async([id,k,turn])=>{const name=id.split('_')[0];
 const T=THREE;scene.fog=null;floor.visible=false;ring.visible=false;paused=true;controls.autoRotate=false;controls.resetMotion();headView=false;
 motion.cancelAction?.();motion.set('stand',{});for(let i=0;i<90;i++)simulate(1/60);
 if(name==='come'){motion.set('trot',{});for(let i=0;i<100+k*30;i++)simulate(1/60);}else if(name!=='brush'){const d=motion.actionDescriptor(name);motion.startAction(name);const s=(d?.durationS||motion.action?.durationS||4)*k;for(let i=0;i<Math.round(s*60);i++)simulate(1/60);}
 horse.updateMatrixWorld(true);const c=new T.Vector3(0,1.15,.1).applyMatrix4(horse.matrixWorld);renderer.setPixelRatio(1);renderer.setSize(1760,1320);camera.clearViewOffset?.();camera.fov=20;camera.aspect=4/3;
 const dir=new T.Vector3(Math.sin(turn),.07,Math.cos(turn)).normalize();camera.position.copy(c).addScaledVector(dir,13);camera.lookAt(c);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);   // wide enough for all of them; horse.py cuts each one out
 scene.traverse(o=>{if(o.isHemisphereLight)o.intensity=1.1;});scene.environmentIntensity=.8;sun.position.set(c.x+Math.sin(turn+.7)*5,c.y+4,c.z+Math.cos(turn+.7)*5);sun.target.position.copy(c);sun.target.updateMatrixWorld();
 await new Promise(r=>setTimeout(r,500));const take=q=>{scene.background=new T.Color(q);renderer.render(scene,camera);renderer.render(scene,camera);return renderer.domElement.toDataURL('image/png').split(',')[1];};
 return {black:take('#000000'),white:take('#ffffff'),action:motion.action?.type||motion.mode};
};`;
(async()=>{const b=await QA.chromium.launch({headless:true,args:QA.gpuArgs()}),p=await b.newPage({viewport:{width:1780,height:1340},deviceScaleFactor:1});p.on('pageerror',e=>console.error('PAGE',e.message.slice(0,300)));
 try{await p.route('**/breeds.html*',r=>r.fulfill({contentType:'text/html',body:fs.readFileSync(ROOT+'/breeds.html','utf8').replace('</script></body>',inj+'\n</script></body>')}));
 await p.goto(QA.BASE+'/breeds.html?horse='+breed,{timeout:120000});await p.waitForFunction(()=>window.__trick&&JSON.parse(render_game_to_text()).modelReady&&!JSON.parse(render_game_to_text()).loading,null,{timeout:120000});
 for(const s of SHOTS){const r=await p.evaluate(s=>__trick(s),s);for(const k of ['black','white'])fs.writeFileSync(path.join(out,s[0]+'-'+k+'.png'),Buffer.from(r[k],'base64'));console.log(s[0],r.action);}
 fs.writeFileSync(path.join(out,'names.json'),JSON.stringify(SHOTS.map(s=>s[0])));}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
