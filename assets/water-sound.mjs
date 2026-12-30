/* What the water sounds like, made in code. A waterfall is three noises on top of each other: a deep one that carries far, a broad one,
   and a bright hiss that only somebody close hears. The river murmurs on its banks. Everything comes from the side where the water is. */
export function createWaterSound(G,{falls=[],river=null}={}){
 const list=falls.map(f=>({...f,bed:null,v:0})),stream=river?{river:true,bed:null,v:0}:null;let noise=null,wait=0,t=0;
 const ctx=()=>{try{const c=G.audio?.ctx?.();return c&&c.state==='running'?c:null;}catch(e){return null;}},loud=()=>G.audio?.muted?.()?0:Math.max(0,Math.min(1,G.audio?.vol?.()??.6));
 /* Four seconds of noise joined end to end: deep, broad and bright mixed, with hundreds of small bubbles in the second one. */
 function hiss(c,kind){
  if(noise?.c!==c)noise={c};if(noise[kind])return noise[kind];const R=c.sampleRate,L=Math.floor(R*4),b=c.createBuffer(1,L,R),d=b.getChannelData(0);let s=kind==='fall'?90121:33391,p0=0,p1=0,p2=0,low=0;const dice=()=>(s=s*48271%2147483647)/2147483647;
  for(let i=0;i<L;i++){const w=dice()*2-1;p0=.99765*p0+w*.0990460;p1=.963*p1+w*.2965164;p2=.57*p2+w*1.0526913;low=low*.996+w*.004;d[i]=kind==='fall'?(p0+p1+p2)*.15+low*3.2:(p0+p1+p2)*.05;}
  if(kind==='river')for(let n=0;n<620;n++){const at=Math.floor(dice()*(L-R*.12)),f=260+900*dice()*dice(),len=Math.floor(R*(.02+.07*dice())),v=.05+.30*dice()**3,up=.3+1.1*dice();let a=0;for(let i=0;i<len;i++){const k=i/len;a+=f*(1+up*k*k)/R*6.2832;d[at+i]+=v*Math.sin(a)*Math.sin(Math.PI*k)**2;}}
  const n=Math.floor(R*.25);for(let i=0;i<n;i++){const m=i/n;d[i]=d[i]*m+d[L-n+i]*(1-m);}return noise[kind]=b;}
 function bed(c,kind,rows){const n=c.createBufferSource(),out=c.createGain(),side=c.createStereoPanner?.()||null,gates=rows.map(([type,f,q])=>{const b=c.createBiquadFilter(),g=c.createGain();b.type=type;b.frequency.value=f;b.Q.value=q;g.gain.value=0;n.connect(b).connect(g).connect(out);return {b,g};});n.buffer=hiss(c,kind);n.loop=true;n.loopEnd=3.75;out.gain.value=0;if(side)out.connect(side).connect(c.destination);else out.connect(c.destination);n.start(0,Math.random()*3);
  return {c,out,side,gates,set(v,ways,pan){const at=c.currentTime;out.gain.setTargetAtTime(v,at,.22);gates.forEach((g,i)=>g.g.gain.setTargetAtTime(ways[i],at,.25));side?.pan.setTargetAtTime(pan,at,.18);},stop(){try{out.gain.setTargetAtTime(0,c.currentTime,.25);n.stop(c.currentTime+1.6);}catch(e){}}};}
 function hush(){for(const w of[...list,stream])if(w?.bed){w.bed.stop();w.bed=null;w.v=0;}}
 /** how loud a waterfall is at this distance, and how much of its hiss is left there */
 const near=(d,size)=>({all:Math.max(0,1/(1+(d/(7*size))**1.55)-.018),hiss:Math.exp(-d/(20*size)),deep:.55+.45*Math.exp(-d/60)});
 return {
  tick(dt){
   t+=dt;wait-=dt;if(wait>0)return;wait=.12;const c=ctx(),v=loud();if(!c||v<=0||document.hidden){hush();return;}
   const cam=G.camera,e=cam.matrixWorld.elements,x=cam.position.x,y=cam.position.y,z=cam.position.z,side=(px,pz)=>{const dx=px-x,dz=pz-z,l=Math.hypot(dx,dz);return l<.5?0:(dx*e[0]+dz*e[2])/l*Math.min(1,l/6)*.75;};
   for(const f of list){const d=Math.hypot(f.x-x,(f.y-y)*.8,f.z-z),k=near(d,f.size),inside=f.inside?.()?1:0,g=k.all*f.loud*v;if(g<.0022){if(f.bed){f.bed.stop();f.bed=null;f.v=0;}continue;}
    f.bed||=bed(c,'fall',[['lowpass',210,.3],['bandpass',620,.45],['highpass',2300,.3]]);const breath=1+.07*Math.sin(t*1.3+f.x)+.05*Math.sin(t*2.9);f.v=g;f.bed.set(g*breath,[1.0*k.deep*(1+.5*inside),.80,(inside?.20:.62)*k.hiss],side(f.x,f.z));f.bed.gates[1].b.frequency.setTargetAtTime(inside?380:560+160*k.hiss,c.currentTime,.4);}
   if(stream){const rz=river.z(x),d=Math.hypot(rz-z,(river.level(x)-y)*.8),reach=x>river.from&&x<river.to?1:0,g=Math.max(0,1/(1+(d/8)**2)-.06)*.17*v*reach;stream.v=g;if(g<.0015){if(stream.bed){stream.bed.stop();stream.bed=null;}}else{stream.bed||=bed(c,'river',[['bandpass',430,.5],['bandpass',1300,.7]]);stream.bed.set(g*(1+.15*Math.sin(t*.8)),[1,.55+.2*Math.sin(t*.37)],side(x,rz)*.6);}}
  },
  hush,near,get now(){return {falls:list.map(f=>+f.v.toFixed(4)),river:+(stream?.v||0).toFixed(4),beds:list.filter(f=>f.bed).length+(stream?.bed?1:0)};}};
}
