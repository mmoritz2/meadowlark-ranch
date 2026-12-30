/* The sounds of the kettle, made in code: the fire crackles, the brew bubbles, the spoon goes round along the copper, a leaf falls in. */
export function createSounds(G){
 let bed=null,noise=null,seed=77;const rnd=()=>(seed=seed*48271%2147483647)/2147483647,ctx=()=>{try{const c=G.audio?.ctx?.();return c&&c.state==='running'?c:null;}catch(e){return null;}},loud=()=>G.audio?.muted?.()?0:Math.max(0,Math.min(1,G.audio?.vol?.()??.6));
 function hiss(c){if(noise?.c===c)return noise.b;const b=c.createBuffer(1,c.sampleRate*2,c.sampleRate),d=b.getChannelData(0);let l=0;for(let i=0;i<d.length;i++){l=l*.90+(rnd()*2-1)*.10;d[i]=l*3.4;}noise={c,b};return b;}
 /** one bubble that breaks: a tone that runs up and is gone */
 function bubble(v=1,low=1){const c=ctx(),l=loud()*v;if(!c||l<.004)return;const t=c.currentTime,o=c.createOscillator(),g=c.createGain(),f=(190+260*rnd())*low,s=.05+.06*rnd();o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*1.9,t+s);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(l*.055,t+.008);g.gain.exponentialRampToValueAtTime(.0004,t+s+.03);o.connect(g).connect(c.destination);o.start(t);o.stop(t+s+.05);}
 /** a leaf or a berry falls into it */
 function plop(){const c=ctx(),l=loud();if(!c||l<.004)return;const t=c.currentTime,o=c.createOscillator(),g=c.createGain(),f=330+240*rnd();o.frequency.setValueAtTime(f*1.6,t);o.frequency.exponentialRampToValueAtTime(f*.62,t+.045);o.frequency.exponentialRampToValueAtTime(f*1.5,t+.14);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(l*.11,t+.006);g.gain.exponentialRampToValueAtTime(.0004,t+.17);o.connect(g).connect(c.destination);o.start(t);o.stop(t+.19);}
 function snap(v){const c=ctx(),l=loud()*v;if(!c||l<.004)return;const t=c.currentTime,n=c.createBufferSource(),b=c.createBiquadFilter(),g=c.createGain();n.buffer=hiss(c);n.playbackRate.value=1.6+rnd();b.type='bandpass';b.frequency.value=1500+2600*rnd();b.Q.value=1.4;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(l*(.08+.22*rnd()),t+.002);g.gain.exponentialRampToValueAtTime(.0004,t+.03+.05*rnd());n.connect(b).connect(g).connect(c.destination);n.start(t,rnd()*1.5);n.stop(t+.1);}
 function stop(){if(!bed)return;try{const t=bed.c.currentTime;bed.fire.gain.setTargetAtTime(0,t,.2);bed.spoon.gain.setTargetAtTime(0,t,.1);for(const n of bed.n)n.stop(t+1);}catch(e){}bed=null;}
 let crack=0,blub=0;
 return {bubble,plop,snap,stop,get on(){return !!bed;},
  /** every moment: near 0..1 how close one is, turn: rounds a second of the spoon (0 = it rests), boil 0..1 */
  tick(dt,near,turn=0,boil=.4){const c=ctx(),l=loud()*near;if(!c||l<.01){stop();return;}
   if(!bed||bed.c!==c){const make=(type,f,q,rate)=>{const n=c.createBufferSource(),b=c.createBiquadFilter(),g=c.createGain();n.buffer=hiss(c);n.loop=true;n.playbackRate.value=rate;b.type=type;b.frequency.value=f;b.Q.value=q;g.gain.value=0;n.connect(b).connect(g).connect(c.destination);n.start();return {n,g,b};};const a=make('lowpass',420,.4,.8),s=make('bandpass',900,.9,1);bed={c,fire:a.g,spoon:s.g,band:s.b,n:[a.n,s.n]};}
   const t=c.currentTime,w=Math.min(1,Math.abs(turn)/.6);bed.fire.gain.setTargetAtTime(l*.05,t,.3);bed.spoon.gain.setTargetAtTime(l*.05*w,t,.09);bed.band.frequency.setTargetAtTime(520+620*w,t,.15);
   if((crack-=dt)<0){crack=.07+.6*rnd()*rnd();snap(near*.55);}if((blub-=dt)<0){blub=(.09+.5*rnd())/(.35+boil);bubble(near*(.4+.6*boil),.75+.4*boil);}}};
}
