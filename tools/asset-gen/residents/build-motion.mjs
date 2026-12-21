/* Pack the Rocketbox motion-capture clips residents use (MIT) into one small file per body type.
   Every source clip starts and ends in the same planted pose, so idle clips join without a blend.
   Rotations are absolute (all avatars share one Biped); positions are offsets from the first frame,
   which the runtime adds to each person's own bones.   node build-motion.mjs CLIP_DIR OUT_DIR */
import fs from 'node:fs';
import path from 'node:path';
globalThis.window=globalThis;globalThis.self=globalThis;
globalThis.document={createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(v){}}),createElement:()=>({})};
console.warn=()=>{};
const THREE=await import('three'),{FBXLoader}=await import('three/addons/loaders/FBXLoader.js');
const [,,SRC,OUT]=process.argv;fs.mkdirSync(OUT,{recursive:true});
const PLAN={
 f:{idle:['f_idle_neutral_01','f_idle_look_around_01','f_idle_neutral_04','f_idle_breathe_02'],talk:['f_gestic_talk_neutral_01'],walk:['f_walk_stroll_01']},
 m:{idle:['m_idle_neutral_02','m_idle_look_around_01','m_idle_neutral_04'],talk:['m_gestic_talk_neutral_01'],walk:['m_walk_stroll_01']}};
const FPS=30,clean=n=>n.replace(/^Bip0\d_?/,'')||'Root';
function load(name){
 const b=fs.readFileSync(path.join(SRC,name+'.max.fbx')),root=new FBXLoader().parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),''),clip=root.animations[0];
 const frames=Math.round(clip.duration*FPS)+1,out={frames,tracks:new Map(),travel:0,leg:0};
 const len=n=>root.getObjectByName(n).position.length();out.leg=len('Bip01_L_Calf')+len('Bip01_L_Foot');
 const helper=clip.tracks.find(t=>/MotionExtractionHelper\.position/.test(t.name)),travel=helper&&helper.createInterpolant();
 for(const t of clip.tracks){
  const [node,prop]=t.name.split('.');if(!/^Bip0\d/.test(node)||/Footsteps|Nub/.test(node)||prop==='scale')continue;
  const it=t.createInterpolant(),n=t.getValueSize(),v=new Float64Array(frames*n);
  for(let f=0;f<frames;f++){const time=Math.min(f/FPS,clip.duration),r=it.evaluate(time);for(let c=0;c<n;c++)v[f*n+c]=r[c];if(clean(node)==='Root'&&prop==='position'&&travel)v[f*n+2]-=travel.evaluate(time)[2];}
  out.tracks.set(clean(node)+'.'+prop,{n,v});
 }
 if(helper)out.travel=helper.values[helper.values.length-1]-helper.values[2];
 return out;
}
/* Keep a key only where a straight blend between its neighbours would visibly miss it. */
function reduce(v,n,frames,tol){
 const keep=new Uint8Array(frames);keep[0]=keep[frames-1]=1;const stack=[[0,frames-1]];
 while(stack.length){const [a,b]=stack.pop();if(b-a<2)continue;let worst=0,at=-1;
  for(let f=a+1;f<b;f++){const k=(f-a)/(b-a);let e=0,l=0,d=0;
   if(n===4){let dot=0;for(let c=0;c<4;c++)dot+=v[a*4+c]*v[b*4+c];const s=dot<0?-1:1,q=[0,1,2,3].map(c=>v[a*4+c]*(1-k)+s*v[b*4+c]*k);l=Math.hypot(...q);for(let c=0;c<4;c++)d+=q[c]/l*v[f*4+c];e=2*Math.acos(Math.min(1,Math.abs(d)));}
   else e=Math.hypot(...[0,1,2].map(c=>v[a*3+c]*(1-k)+v[b*3+c]*k-v[f*3+c]));
   if(e>worst){worst=e;at=f;}}
  if(worst>tol){keep[at]=1;stack.push([a,at],[at,b]);}}
 return [...keep.keys()].filter(f=>keep[f]);
}
for(const [body,plan] of Object.entries(PLAN)){
 const chunks=[];let offset=0;const push=a=>{const b=Buffer.from(a.buffer,a.byteOffset,a.byteLength),o=offset;chunks.push(b);offset+=b.length;return o;};
 const header={version:1,fps:FPS,body,source:'Microsoft Rocketbox Avatar Library animations, Copyright (c) 2020 Microsoft, MIT License',leg:0,clips:{}};
 let ref=null;
 for(const [clip,names] of Object.entries(plan)){
  const parts=names.map(load);header.leg=+(parts[0].leg*.01).toFixed(5);ref??=new Map([...parts[0].tracks].map(([k,t])=>[k,[...t.v.slice(0,t.n)]]));
  const frames=parts.reduce((s,p)=>s+p.frames-1,1),tracks=[];
  for(const key of ref.keys()){
   const [bone,prop]=key.split('.'),n=prop==='position'?3:4,v=new Float64Array(frames*n);let at=0;
   for(const p of parts){const t=p.tracks.get(key);for(let f=0;f<p.frames;f++)for(let c=0;c<n;c++)v[(at+f)*n+c]=t?t.v[f*n+c]:ref.get(key)[c];at+=p.frames-1;}
   if(n===3){const r=ref.get(key);for(let f=0;f<frames;f++)for(let c=0;c<3;c++)v[f*3+c]=(v[f*3+c]-r[c]);}
   else for(let f=1;f<frames;f++){let d=0;for(let c=0;c<4;c++)d+=v[f*4+c]*v[f*4-4+c];if(d<0)for(let c=0;c<4;c++)v[f*4+c]*=-1;}
   const face=/Eye|Lip|Mouth|Jaw|Tongue|Cheek|Masseter|Caninus|Nose|brow/i.test(bone),leg=/Thigh|Calf|Foot|Toe|Root|Pelvis/.test(bone);
   let span=0;for(let c=0;c<n;c++){let lo=1e9,hi=-1e9;for(let f=0;f<frames;f++){lo=Math.min(lo,v[f*n+c]);hi=Math.max(hi,v[f*n+c]);}span=Math.max(span,hi-lo);}
   if(n===3&&span<(face?.05:.03)&&bone!=='Root')continue;
   const relative=n===4&&face;                                  // each face has its own rest angles
   if(relative&&span<.012)continue;
   if(relative){const q0=new THREE.Quaternion(...ref.get(key)).normalize().invert(),q=new THREE.Quaternion();for(let f=0;f<frames;f++){q.set(...v.slice(f*4,f*4+4)).premultiply(q0);v.set(q.toArray(),f*4);}}
   const keys=reduce(v,n,frames,n===3?(leg?.02:face?.035:.05):leg?.0014:face?.012:/Finger/.test(bone)?.012:.0035);
   const times=new Uint16Array(keys),values=new Int16Array(keys.length*n);
   const unit=n===3?.001:1/32767;keys.forEach((f,i)=>{for(let c=0;c<n;c++)values[i*n+c]=Math.max(-32767,Math.min(32767,Math.round(v[f*n+c]/unit)));});
   tracks.push([bone,prop==='position'?'p':relative?'d':'q',keys.length,push(times),push(values)]);
  }
  header.clips[clip]={frames,speed:+((parts[0].travel*.01)/((frames-1)/FPS)).toFixed(3),tracks};
 }
 let j=Buffer.from(JSON.stringify(header));j=Buffer.concat([j,Buffer.alloc((4-j.length%4)%4,32)]);const h=Buffer.alloc(8);h.write('RMOT',0);h.writeUInt32LE(j.length,4);
 const file=path.join(OUT,'motion-'+body+'.bin');fs.writeFileSync(file,Buffer.concat([h,j,...chunks]));
 console.log(body,Math.round(fs.statSync(file).size/1024)+' KB',Object.entries(header.clips).map(([k,c])=>k+' '+((c.frames-1)/FPS).toFixed(1)+'s '+c.tracks.length+' tracks '+c.tracks.reduce((s,t)=>s+t[2],0)+' keys '+c.speed+' m/s').join('; '));
}
