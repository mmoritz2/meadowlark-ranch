/* A palm on a coat, fingernails in a mane, a horse breathing out: made from noise, no recordings. */
export function createHandSounds(G){
 let noise=null;const ready=()=>{const a=G.audio,c=a?.ctx?.();return c&&c.state==='running'&&!a.muted()&&a.vol()>0?c:null;};
 function puff(at,len,{from,to,q=1,vol,type='bandpass',rise=.3}){const c=ready();if(!c)return;if(!noise||noise.sampleRate!==c.sampleRate){noise=c.createBuffer(1,c.sampleRate*2,c.sampleRate);const d=noise.getChannelData(0);let b=0;for(let i=0;i<d.length;i++){const w=Math.random()*2-1;b=.86*b+.14*w;d[i]=w*.5+b*1.6;}}
  const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain(),t=c.currentTime+at,v=vol*G.audio.vol();s.buffer=noise;s.loop=true;f.type=type;f.Q.value=q;f.frequency.setValueAtTime(from,t);f.frequency.linearRampToValueAtTime(to,t+len);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+len*rise);g.gain.linearRampToValueAtTime(.0001,t+len);s.connect(f).connect(g).connect(c.destination);s.start(t,Math.random());s.stop(t+len+.03);}
 return {
  stroke(){puff(0,1.45,{from:1500,to:900,q:.8,vol:.030});},
  /** bristles over a coat; much: 0..1, how fast */
  brush(much){puff(0,.24,{from:3100+500*much,to:2300,q:.55,vol:.010+.020*much,rise:.35});puff(.01,.20,{from:900,to:700,q:.7,vol:.008*much,rise:.4});},
  scratch(){for(let i=0;i<4;i++)puff(i*.11+Math.random()*.02,.085,{from:2600,to:1900,q:1.2,vol:.030,rise:.2});},
  /** he lets his breath go through his nose */
  sigh(deep=1){puff(0,.95*deep,{from:620,to:300,q:.7,vol:.085,type:'lowpass',rise:.22});puff(.03,.6*deep,{from:1500,to:900,q:.9,vol:.014});},
 /** a bite off something crisp (hard 1) or soft (0), and one turn of his jaws */
  crunch(hard=1){puff(0,.05,{from:2900,to:1500,q:.9,vol:.05*(.35+.65*hard),rise:.1});for(let i=0;i<3;i++)puff(.05+i*.045+Math.random()*.02,.05,{from:2300-300*i,to:1100,q:1.1,vol:.034*(.4+.6*hard),rise:.12});},
  chew(hard=1){puff(0,.13,{from:1100+500*hard,to:600,q:1.1,vol:.017+.010*hard,rise:.3});puff(.15,.10,{from:700,to:420,q:.9,vol:.014,rise:.3});},
  sniff(){puff(0,.16,{from:900,to:1500,q:.8,vol:.030,rise:.6});puff(.20,.24,{from:1300,to:600,q:.7,vol:.036,rise:.25});},
  cloth(){puff(0,.4,{from:1100,to:700,q:.6,vol:.025});}};
}
