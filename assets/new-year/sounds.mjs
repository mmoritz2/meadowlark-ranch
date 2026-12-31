/* The sounds of the quiet fire, made in code: a long breath on the way up, a soft puff that arrives a moment after the light, and small bells for the sparks. No bang. */
export function createSounds(G){
 let noise=null,seed=41,last=0;const rnd=()=>(seed=seed*48271%2147483647)/2147483647,ctx=()=>{try{const c=G.audio?.ctx?.();return c&&c.state==='running'?c:null;}catch(e){return null;}},loud=()=>G.audio?.muted?.()?0:Math.max(0,Math.min(1,G.audio?.vol?.()??.6));
 function hiss(c){if(noise?.c===c)return noise.b;const b=c.createBuffer(1,c.sampleRate*2,c.sampleRate),d=b.getChannelData(0);let l=0;for(let i=0;i<d.length;i++){l=l*.86+(rnd()*2-1)*.14;d[i]=l*3;}noise={c,b};return b;}
 function breath(c,t,len,f0,f1,q,v,type='bandpass'){const n=c.createBufferSource(),b=c.createBiquadFilter(),g=c.createGain();n.buffer=hiss(c);n.playbackRate.value=.8+.4*rnd();b.type=type;b.Q.value=q;b.frequency.setValueAtTime(f0,t);b.frequency.exponentialRampToValueAtTime(f1,t+len);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0002,v),t+len*(type==='lowpass'?.06:.55));g.gain.exponentialRampToValueAtTime(.0001,t+len);n.connect(b).connect(g).connect(c.destination);n.start(t,rnd());n.stop(t+len+.05);}
 function bell(c,t,f,v){const o=c.createOscillator(),g=c.createGain();o.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0002,v),t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+.55+.5*rnd());o.connect(g).connect(c.destination);o.start(t);o.stop(t+1.15);}
 const SCALE=[1046.5,1174.7,1318.5,1568,1760,2093,2349.3,2637];
 return {
  rise(){const c=ctx(),l=loud();if(!c||l<.004)return;breath(c,c.currentTime,1.7,420,1500+500*rnd(),5,l*.020);},
  /** late: seconds that the sound needs from over there */
  open(kind,size=1,late=.42){const c=ctx(),l=loud();if(!c||l<.004)return;const t=c.currentTime+late;if(t-last>.09){last=t;breath(c,t,.75,520*(.8+.4*rnd()),70,.6,l*.075*size,'lowpass');}
   const n=kind==='shape'?7:kind==='glitter'?9:kind==='willow'?5:3;for(let i=0;i<n;i++)bell(c,t+.10+rnd()*(kind==='willow'||kind==='glitter'?1.9:.8),SCALE[Math.floor(rnd()*SCALE.length)]*(kind==='willow'?.5:1),l*.0085*(.5+rnd()*.7));},
  /** one number of the countdown; the last one is higher */
  count(n){const c=ctx(),l=loud();if(!c||l<.004)return;const t=c.currentTime;bell(c,t,n?659.3:1318.5,l*.05);bell(c,t,n?1318.5:1976,l*.02);},
  bells(){const c=ctx(),l=loud();if(!c||l<.004)return;const t=c.currentTime;[523.3,659.3,784,1046.5,784,1046.5,1318.5,1568].forEach((f,i)=>{bell(c,t+i*.16,f,l*.045);bell(c,t+i*.16,f*2,l*.014);});}};
}
