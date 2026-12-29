/* The little pictures of the rider's gestures on the page "Horse actions": one sheet for the girl, one for the boy.
 *   NODE_PATH=… QA_URL=http://127.0.0.1:PORT node tools/rider-gestures/shoot.cjs OUTDIR [f|m]
 * writes OUTDIR/f.png and m.png (COLS across, cells W×H, in the order of ORDER); tools/rider-gestures/README.md says how they become webp. Dev tool only. */
const {chromium}=require('playwright'),{gpuArgs}=require('../qa-platform.cjs'),fs=require('fs'),path=require('path');
const COLS=7,W=220,H=250;
const ORDER=['wave','salute','thumbs','clap','cheer','victory','highfive','heart','kiss','hug','selfie','dance','airguitar','guitar','backflip','bow','point','look','come','what','think','shh','laugh','cry','facepalm','dismiss','stretch'];
/* how far into the gesture, from which side (radians, + = the rider's left); full: from the boots up; the frame is fitted round head, hands and chest */
const OWN={wave:{at:.44,angle:.22},salute:{at:.46,angle:-.55,full:.55},thumbs:{angle:-.35},clap:{angle:.45},cheer:{at:.42,angle:.2},victory:{angle:.05},highfive:{at:.44,angle:.1},heart:{angle:.02},kiss:{at:.30,angle:-.25},hug:{angle:.35},selfie:{angle:-.35},
 dance:{at:.30,angle:.25,full:1},airguitar:{at:.40,angle:.16},guitar:{at:.40,angle:.16},backflip:{at:.46,angle:1.25,full:1},bow:{angle:-.75},point:{angle:-.75},look:{at:.34,angle:-.30},come:{at:.52,angle:-.6},what:{angle:.05},think:{angle:.25},
 shh:{angle:-.22},laugh:{at:.44,angle:.35},cry:{angle:.05},facepalm:{angle:-.15},dismiss:{at:.44,angle:-.2},stretch:{at:.46,angle:.2}};
(async()=>{
 const [out,only]=process.argv.slice(2);if(!out)throw Error('OUTDIR is missing');fs.mkdirSync(out,{recursive:true});
 const b=await chromium.launch({args:gpuArgs()});
 for(const body of only?[only]:['f','m']){
  const p=await b.newPage({viewport:{width:W,height:H}});p.on('pageerror',e=>console.log('ERR',e.message));
  await p.goto((process.env.QA_URL||'http://127.0.0.1:8538')+'/tools/rider-hair/look.html?body='+body);await p.waitForFunction(()=>document.title==='ready',null,{timeout:90000});
  const url=await p.evaluate(async([body,ORDER,OWN,COLS,W,H])=>{
   const T=lab.THREE,m=await import('/assets/rider-gesture-play.js?v=1'),play=m.createGesturePlayer(T);
   await lab.wear(body==='f'?'ponytail':'textured',{outfit:'polo',shirt:body==='f'?'#8d3b46':'#2f5d78',pants:'#e6dcc6',boots:'#2f2018',hair:body==='f'?'#6b4630':'#3a2a1e'});
   const sc=new T.Scene();sc.background=new T.Color('#e9ddc0');sc.add(new T.HemisphereLight(0xeaf0ff,0x9a8a68,1.5));const D=(c,n,x,y,z)=>{const l=new T.DirectionalLight(c,n);l.position.set(x,y,z);sc.add(l);return l;};D(0xfff0dc,2.4,1.6,3.0,3);D(0xb4c2ff,1.0,-2,2.6,-2.6);D(0xfff6ea,1.4,-1.2,1.6,2.4);sc.add(lab.R.g);
   const cam=new T.PerspectiveCamera(24,W/H,.05,40),c=document.createElement('canvas'),S=2;c.width=W*COLS;c.height=H*Math.ceil(ORDER.length/COLS);const x=c.getContext('2d');x.imageSmoothingQuality='high';lab.renderer.setSize(W*S,H*S);
   const h=new T.Vector3();
   const q=new T.Vector3(),rt=new T.Vector3(),up=new T.Vector3(),fw=new T.Vector3(),mid=new T.Vector3(),tan=Math.tan(12*Math.PI/180);
   ORDER.forEach((id,i)=>{const o={at:.5,angle:.3,...OWN[id]};lab.rig.ungesture?.();play.clear(lab.R);lab.stand(40);
    for(let n=0;n<20;n++){lab.rig.ungesture?.();lab.stand(1);play.pose(lab.R,{type:id,t:0,hold:o.at});}
    lab.R.g.updateMatrixWorld(true);const B=lab.rig.bones;fw.set(Math.sin(o.angle),.10,Math.cos(o.angle)).normalize();rt.set(Math.cos(o.angle),0,-Math.sin(o.angle));up.crossVectors(fw,rt);
    let x0=9,x1=-9,y0=9,y1=-9;const see=(v,m)=>{const a=v.dot(rt),b=v.dot(up);x0=Math.min(x0,a-m);x1=Math.max(x1,a+m);y0=Math.min(y0,b-m);y1=Math.max(y1,b+m);};
    B.Head.getWorldPosition(h);see(h.clone().add(q.set(0,.10,0).applyQuaternion(B.Head.getWorldQuaternion(new T.Quaternion()))),.14);
    const moves=s=>o.full||m.GESTURES[id].keys.some(k=>k[1]?.[s]);if(id==='guitar'||id==='airguitar')see(q.set(.36,-.02,.2).add(B.spine_03.getWorldPosition(new T.Vector3())),.05);
    for(const s of ['l','r'])if(moves(s)){for(const n of ['middle_03_','index_03_','hand_'])if(B[n+s])see(B[n+s].getWorldPosition(q),.05);see(B['lowerarm_'+s].getWorldPosition(q),.05);}
    see(B.spine_02.getWorldPosition(q),.10);for(const s of ['l','r'])see(B['upperarm_'+s].getWorldPosition(q),.05);if(o.full)for(const s of ['l','r']){const f=B['foot_'+s].getWorldPosition(q);if(o.full===1)see(f,.10);else see(f.lerp(h,1-o.full),.05);}
    const need=Math.max((x1-x0)/2/(W/H),(y1-y0)/2)*1.03,dist=need/tan;mid.copy(rt).multiplyScalar((x0+x1)/2).addScaledVector(up,(y0+y1)/2+(need-(y1-y0)/2)*.0).addScaledVector(fw,h.dot(fw));
    cam.position.copy(mid).addScaledVector(fw,dist);cam.up.copy(up);cam.lookAt(mid);cam.updateProjectionMatrix();
    lab.renderer.render(sc,cam);x.drawImage(lab.renderer.domElement,(i%COLS)*W,Math.floor(i/COLS)*H,W,H);});
   return c.toDataURL('image/png');},[body,ORDER,OWN,COLS,W,H]);
  fs.writeFileSync(path.join(out,body+'.png'),Buffer.from(url.split(',')[1],'base64'));await p.close();console.log(body,'done');
 }
 await b.close();
})().catch(e=>{console.error(e);process.exit(1);});
module.exports={ORDER,COLS};
