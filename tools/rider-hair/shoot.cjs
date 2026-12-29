/* Pictures of the girl's hairstyles: QA_URL=http://127.0.0.1:PORT node tools/rider-hair/shoot.cjs OUTDIR [style …]
   Each style: front, half, side, back | the same with a helmet | at a gallop. env ROWS=open,helmet,gallop  HAIR=#hex  OUTFIT=polo */
const fs=require('fs'),path=require('path'),{chromium}=require('playwright'),{gpuArgs}=require('../qa-platform.cjs');
(async()=>{const [out,...want]=process.argv.slice(2),b=await chromium.launch({args:[...gpuArgs(),'--mute-audio']}),p=await b.newPage({viewport:{width:+process.env.W||460,height:+process.env.H||560}});fs.mkdirSync(out,{recursive:true});
 p.on('pageerror',e=>console.log('PAGE',e.message));p.on('console',m=>{if(m.type()==='error'||m.type()==='warning')console.log(m.type(),m.text().slice(0,300));});
 await p.goto((process.env.QA_URL||'http://127.0.0.1:8538')+'/tools/rider-hair/look.html?dist='+(process.env.DIST||1.75)+'&drop='+(process.env.DROP||.01));await p.waitForFunction(()=>document.title==='ready',null,{timeout:90000});
 const rows=(process.env.ROWS||'open').split(','),hair=process.env.HAIR||null,outfit=process.env.OUTFIT||'polo';
 for(const s of want)for(const row of rows){
  const r=await p.evaluate(async([s,row,hair,outfit])=>{const on=await lab.wear(s,{helmet:row==='helmet'?'#2e2e38':'none',hair,outfit});lab.R.g.rotation.y=0;if(row==='gallop')lab.gallop();else lab.stand();const m=lab.rig.rain109.hair.locks.stats;return{on,ms:m.ms,pics:[0,.75,1.57,2.5,Math.PI].map(a=>lab.shot(a))};},[s,row,hair,outfit]);
  r.pics.forEach((d,i)=>fs.writeFileSync(path.join(out,`${s}-${row}-${i}.jpg`),Buffer.from(d.split(',')[1],'base64')));console.log(s,row,'on:',r.on,'ms',r.ms.toFixed(2));}
 await b.close();})().catch(e=>{console.error(e);process.exit(1);});
