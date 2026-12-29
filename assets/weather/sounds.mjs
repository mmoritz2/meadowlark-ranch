/* The sounds of the weather, made in code: rain that swells and thins out, wind that breathes, and thunder a long way off. */
export function createWeatherSound(G){
 let noise=null,rain=null,wind=null,last='';
 const ctx=()=>{try{const c=G.audio?.ctx?.();return c&&c.state==='running'?c:null;}catch(e){return null;}},loud=()=>G.audio?.muted?.()?0:Math.max(0,Math.min(1,G.audio?.vol?.()??.6));
 /* Three seconds of noise that joins on to itself. `drops`: a warmer noise with some hundreds of single drops in it, each a tiny ringing tick. */
 function hiss(c,drops=false){
  const k=drops?'d':'n';if(noise?.c!==c)noise={c};if(noise[k])return noise[k];
  const R=c.sampleRate,b=c.createBuffer(1,R*3,R),d=b.getChannelData(0);let s=48271,l=0,p0=0,p1=0,p2=0;const dice=()=>(s=s*48271%2147483647)/2147483647;
  for(let i=0;i<d.length;i++){const w=dice()*2-1;if(!drops){l=l*.25+w*.75;d[i]=l;continue;}p0=.99765*p0+w*.0990460;p1=.963*p1+w*.2965164;p2=.57*p2+w*1.0526913;d[i]=(p0+p1+p2+w*.1848)*.16;}
  if(drops)for(let n=0;n<900;n++){const at=Math.floor(dice()*(d.length-R*.03)),f=700+2600*dice()*dice(),len=R*(.004+.012*dice()),v=.10+.62*dice()**4;for(let i=0;i<len;i++)d[at+i]+=v*Math.sin(i/R*f*6.2832*(1+.25*i/len))*Math.exp(-4.5*i/len)*Math.min(1,i/12);}
  const n=Math.floor(R*.2);for(let i=0;i<n;i++){const m=i/n;d[i]=d[i]*m+d[d.length-n+i]*(1-m);}return noise[k]=b;}
 /* A bed: noise through two gates. It is only there while it is heard. */
 function bed(c,rows,drops){const n=c.createBufferSource(),out=c.createGain();n.buffer=hiss(c,drops);n.loop=true;n.loopEnd=2.8;out.gain.value=0;const gates=rows.map(([type,f,q,v])=>{const b=c.createBiquadFilter(),g=c.createGain();b.type=type;b.frequency.value=f;b.Q.value=q;g.gain.value=v;n.connect(b).connect(g).connect(out);return b;});out.connect(c.destination);n.start(0,Math.random()*2);
  return {c,out,gates,set(v){out.gain.setTargetAtTime(v,c.currentTime,.25);},stop(){try{out.gain.setTargetAtTime(0,c.currentTime,.2);n.stop(c.currentTime+1.2);}catch(e){}}};}
 return {
  tick(now,{under=false}={}){
   const c=ctx(),v=loud();if(!c||v<=0){rain?.stop();wind?.stop();rain=wind=null;return;}
   const r=(.25*Math.sqrt(now.rain)+.75*now.rain)*(now.rain>.01?1:0)*.22*v*(under?.45:1),w=Math.max(0,now.wind-.30)*.38*v;
   if(r>.0008){if(!rain)rain=bed(c,[['lowpass',5200,.2,.62],['bandpass',1500,.4,.55]],true);rain.set(r);rain.gates[0].frequency.setTargetAtTime(under?900:4200+2200*now.rain,c.currentTime,.4);rain.gates[1].frequency.setTargetAtTime(under?600:1500,c.currentTime,.4);}else if(rain){rain.stop();rain=null;}
   if(w>.0008){if(!wind)wind=bed(c,[['bandpass',330,.8,.9],['bandpass',720,1.4,.16]]);wind.set(w);wind.gates[0].frequency.setTargetAtTime(240+260*now.wind+90*Math.sin(now.t*.7),c.currentTime,.5);}else if(wind){wind.stop();wind=null;}
  },
  /* near 0..1. It rolls: several low swells over a long tail, softer the farther it is. */
  thunder(near=.4){const c=ctx(),v=loud();last='thunder';if(!c||v<=0)return;const t=c.currentTime,n=c.createBufferSource(),b=c.createBiquadFilter(),g=c.createGain(),s=6.2-1.2*near;n.buffer=hiss(c);n.loop=true;n.loopEnd=2.8;n.playbackRate.value=.42;b.type='lowpass';b.frequency.setValueAtTime(190+430*near,t);b.frequency.exponentialRampToValueAtTime(95,t+s);b.Q.value=.6;
   g.gain.setValueAtTime(.0001,t);const top=(.24+.42*near)*v;let at=.12;for(const [k,d]of [[.55,.16],[1,.34],[.5,.5],[.78,.42],[.40,.7],[.55,.55],[.28,.8],[.32,.6]]){g.gain.linearRampToValueAtTime(top*k,t+at);at+=d;}g.gain.exponentialRampToValueAtTime(.0002,t+Math.max(at+1.6,s));
   n.connect(b).connect(g).connect(c.destination);n.start(t,Math.random()*2);n.stop(t+Math.max(at+1.7,s+.1));},
  get beds(){return {rain:!!rain,wind:!!wind,last};},stop(){rain?.stop();wind?.stop();rain=wind=null;}};
}
