/* The sounds of the weather, made in code: rain that swells and thins out, wind that breathes, and thunder a long way off. */
export function createWeatherSound(G){
 let noise=null,rain=null,wind=null,last='';
 const ctx=()=>{try{const c=G.audio?.ctx?.();return c&&c.state==='running'?c:null;}catch(e){return null;}},loud=()=>G.audio?.muted?.()?0:Math.max(0,Math.min(1,G.audio?.vol?.()??.6));
 function hiss(c){if(noise?.c===c)return noise.b;const b=c.createBuffer(1,c.sampleRate*3,c.sampleRate),d=b.getChannelData(0);let s=48271,l=0;for(let i=0;i<d.length;i++){s=s*48271%2147483647;const w=s/1073741823.5-1;l=l*.25+w*.75;d[i]=l;}const n=Math.floor(c.sampleRate*.2);for(let i=0;i<n;i++){const k=i/n;d[i]=d[i]*k+d[d.length-n+i]*(1-k);}noise={c,b};return b;}
 /* A bed: noise through two gates. It is only there while it is heard. */
 function bed(c,rows){const n=c.createBufferSource(),out=c.createGain();n.buffer=hiss(c);n.loop=true;n.loopEnd=2.8;out.gain.value=0;const gates=rows.map(([type,f,q,v])=>{const b=c.createBiquadFilter(),g=c.createGain();b.type=type;b.frequency.value=f;b.Q.value=q;g.gain.value=v;n.connect(b).connect(g).connect(out);return b;});out.connect(c.destination);n.start(0,Math.random()*2);
  return {c,out,gates,set(v){out.gain.setTargetAtTime(v,c.currentTime,.25);},stop(){try{out.gain.setTargetAtTime(0,c.currentTime,.2);n.stop(c.currentTime+1.2);}catch(e){}}};}
 return {
  tick(now,{under=false}={}){
   const c=ctx(),v=loud();if(!c||v<=0){rain?.stop();wind?.stop();rain=wind=null;return;}
   const r=now.rain*.075*v*(under?.45:1),w=Math.max(0,now.wind-.30)*.085*v;
   if(r>.0008){if(!rain)rain=bed(c,[['highpass',2400,.3,.55],['bandpass',760,.5,.38]]);rain.set(r);rain.gates[0].frequency.setTargetAtTime(under?1300:2700-900*now.rain,c.currentTime,.4);}else if(rain){rain.stop();rain=null;}
   if(w>.0008){if(!wind)wind=bed(c,[['bandpass',330,.8,.9],['bandpass',980,1.1,.22]]);wind.set(w);wind.gates[0].frequency.setTargetAtTime(240+260*now.wind+90*Math.sin(now.t*.7),c.currentTime,.5);}else if(wind){wind.stop();wind=null;}
  },
  /* near 0..1. It rolls: several low swells over a long tail, softer the farther it is. */
  thunder(near=.4){const c=ctx(),v=loud();last='thunder';if(!c||v<=0)return;const t=c.currentTime,n=c.createBufferSource(),b=c.createBiquadFilter(),g=c.createGain(),s=4.6-1.4*near;n.buffer=hiss(c);n.loop=true;n.loopEnd=2.8;n.playbackRate.value=.42;b.type='lowpass';b.frequency.setValueAtTime(120+260*near,t);b.frequency.exponentialRampToValueAtTime(62,t+s);b.Q.value=.6;
   g.gain.setValueAtTime(.0001,t);const top=(.16+.26*near)*v;let at=.12;for(const [k,d]of [[.55,.16],[1,.34],[.5,.5],[.78,.42],[.34,.7],[.42,.55]]){g.gain.linearRampToValueAtTime(top*k,t+at);at+=d;}g.gain.exponentialRampToValueAtTime(.0002,t+Math.max(at+.8,s));
   n.connect(b).connect(g).connect(c.destination);n.start(t,Math.random()*2);n.stop(t+Math.max(at+.9,s+.1));},
  get beds(){return {rain:!!rain,wind:!!wind,last};},stop(){rain?.stop();wind?.stop();rain=wind=null;}};
}
