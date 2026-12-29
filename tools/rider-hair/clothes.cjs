/* Reads the outside of everything the girl can wear on her upper body, in her bind pose: QA_URL=… node tools/rider-hair/clothes.cjs OUT.json */
const fs=require('fs'),{chromium}=require('playwright'),{gpuArgs}=require('../qa-platform.cjs');
(async()=>{const b=await chromium.launch({args:[...gpuArgs(),'--mute-audio']}),p=await b.newPage({viewport:{width:300,height:300}});p.on('pageerror',e=>console.log('PAGE',e.message));
 await p.goto((process.env.QA_URL||'http://127.0.0.1:8538')+'/tools/rider-hair/look.html');await p.waitForFunction(()=>document.title==='ready',null,{timeout:90000});
 const r=await p.evaluate(async()=>{const {RIDER_OUTFITS}=await import('../../assets/rider-model.js?v=riding-boots-1');const T=lab.THREE,rig=lab.rig,back=rig.body.bindMatrix.clone().invert(),out={},v=new T.Vector3();
  for(const o of RIDER_OUTFITS.filter(o=>!o.body||o.body.includes('f'))){await new Promise(res=>{lab.fit.outfit=o.id;lab.rig.setLook(lab.fit);setTimeout(res,700);});const set=new Set(),names=[];
   rig.root.traverse(m=>{if(!m.isSkinnedMesh||!m.visible||/hair|locks|eye|head|helmet|boot/i.test(m.name))return;for(let q=m.parent;q;q=q.parent)if(!q.visible)return;names.push(m.name);const a=m.geometry.attributes.position,k=back.clone().multiply(m.bindMatrix),ix=m.geometry.index,n=ix?ix.count:a.count,A=new T.Vector3(),B=new T.Vector3(),C=new T.Vector3();
    for(let i=0;i<n;i+=3){const g=j=>ix?ix.getX(i+j):i+j;A.fromBufferAttribute(a,g(0)).applyMatrix4(k);if(A.y<1.0||A.y>1.75||Math.abs(A.x)>.30)continue;B.fromBufferAttribute(a,g(1)).applyMatrix4(k);C.fromBufferAttribute(a,g(2)).applyMatrix4(k);const s=Math.min(8,Math.ceil(Math.max(A.distanceTo(B),B.distanceTo(C),C.distanceTo(A))/.008));for(let x=0;x<=s;x++)for(let y=0;y<=s-x;y++){v.copy(A).multiplyScalar(1-(x+y)/s).addScaledVector(B,x/s).addScaledVector(C,y/s);set.add([v.x,v.y,v.z].map(c=>Math.round(c*250)).join());}}});
   out[o.id]={names,pts:[...set]};}
  return out;});
 for(const k in r)console.log(k,r[k].pts.length,r[k].names.join(' ').slice(0,160));
 fs.writeFileSync(process.argv[2],JSON.stringify(Object.fromEntries(Object.entries(r).map(([k,o])=>[k,o.pts.flatMap(s=>s.split(',').map(Number))]))));await b.close();})().catch(e=>{console.error(e);process.exit(1);});
