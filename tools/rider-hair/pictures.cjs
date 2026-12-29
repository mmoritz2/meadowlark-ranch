/* The little pictures of her grown hairstyles for the Character screen (assets/textures/rider-hair/ID.webp):
   QA_URL=http://127.0.0.1:PORT node tools/rider-hair/pictures.cjs OUTDIR   writes ID.png, 768 pixels; tools/rider-hair/pictures.py makes them small. */
const fs=require('fs'),path=require('path'),{chromium}=require('playwright'),{gpuArgs}=require('../qa-platform.cjs');
(async()=>{const out=process.argv[2],b=await chromium.launch({args:[...gpuArgs(),'--mute-audio']}),p=await b.newPage({viewport:{width:500,height:500}});fs.mkdirSync(out,{recursive:true});p.on('pageerror',e=>console.log('PAGE',e.message));
 await p.goto((process.env.QA_URL||'http://127.0.0.1:8538')+'/tools/rider-hair/look.html');await p.waitForFunction(()=>document.title==='ready',null,{timeout:90000});
 const ids=await p.evaluate(async()=>(await import('../../assets/rider-locks.mjs?v=1')).LOCK_STYLES.map(s=>s.id));
 for(const id of [...ids,...(process.env.ALSO||'').split(',').filter(Boolean)])fs.writeFileSync(path.join(out,id+'.png'),Buffer.from((await p.evaluate(i=>lab.portrait(i),id)).split(',')[1],'base64'));
 console.log(ids.join(' '));await b.close();})().catch(e=>{console.error(e);process.exit(1);});
