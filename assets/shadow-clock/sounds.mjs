/* The sounds of the Shadow Clock, made in code: old bronze, stone on stone, and a high glimmer while the light lies on the slab. */
export const TONE={dew:392,bees:440,short:523.25,grass:587.33,gold:783.99};
export function createSounds(G){
 let air=null,noise=null;const ctx=()=>{try{const c=G.audio?.ctx?.();return c&&c.state==='running'?c:null;}catch(e){return null;}},loud=()=>G.audio?.muted?.()?0:Math.max(0,Math.min(1,G.audio?.vol?.()??.6));
 /** a small old bell: the partials of bronze, the high ones gone first */
 function bell(f=523,v=1,after=0){const c=ctx(),l=loud()*v;if(!c||l<=.002)return;const t=c.currentTime+after,out=c.createGain();out.gain.value=l*.16;out.connect(c.destination);
  for(const [k,a,s]of[[.5,.34,4.6],[1,1,3.6],[1.183,.42,2.6],[1.506,.30,2.0],[2,.44,1.7],[2.66,.20,.9],[3.01,.13,.6],[4.17,.08,.32]]){const o=c.createOscillator(),g=c.createGain();o.frequency.value=f*k*(1+(k>1?.0012:0));g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(a,t+.004);g.gain.exponentialRampToValueAtTime(.0004,t+s);o.connect(g).connect(out);o.start(t);o.stop(t+s+.05);}}
 function hiss(c){if(noise?.c===c)return noise.b;const b=c.createBuffer(1,c.sampleRate*2,c.sampleRate),d=b.getChannelData(0);let s=9301,l=0;for(let i=0;i<d.length;i++){s=s*48271%2147483647;l=l*.86+(s/2147483647*2-1)*.14;d[i]=l*3;}noise={c,b};return b;}
 /** heavy stone that has not moved for a very long time */
 function grind(sec=2.6){const c=ctx(),l=loud();if(!c||l<=.002)return;const t=c.currentTime,n=c.createBufferSource(),b=c.createBiquadFilter(),g=c.createGain();n.buffer=hiss(c);n.loop=true;n.playbackRate.value=.55;b.type='bandpass';b.frequency.setValueAtTime(150,t);b.frequency.linearRampToValueAtTime(260,t+sec*.6);b.frequency.linearRampToValueAtTime(120,t+sec);b.Q.value=.8;
  g.gain.setValueAtTime(0,t);let at=0,s=77;while(at<sec-.2){s=s*48271%2147483647;const k=s/2147483647;at+=.05+.13*k;g.gain.linearRampToValueAtTime(l*(.20+.46*k)*Math.sin(Math.min(1,at/sec)*Math.PI)**.6,t+Math.min(at,sec-.15));}g.gain.linearRampToValueAtTime(0,t+sec);n.connect(b).connect(g).connect(c.destination);n.start(t);n.stop(t+sec+.05);}
 /** the light sings a little; k = how near it is */
 function shine(k){const c=ctx(),v=loud()*k;if(!c||v<=.01){if(air){try{air.g.gain.setTargetAtTime(0,air.c.currentTime,.3);for(const o of air.o)o.stop(air.c.currentTime+1.6);}catch(e){}air=null;}return;}
  if(!air||air.c!==c){const g=c.createGain();g.gain.value=0;g.connect(c.destination);air={c,g,o:[1174.7,1568,1760].map((f,i)=>{const o=c.createOscillator(),a=c.createGain(),w=c.createOscillator(),d=c.createGain();o.frequency.value=f;w.frequency.value=.13+.09*i;d.gain.value=.4;a.gain.value=.5;w.connect(d).connect(a.gain);o.connect(a).connect(g);o.start();w.start();return o;})};}
  air.g.gain.setTargetAtTime(v*.012,c.currentTime,.4);}
 return {bell,grind,shine,get shining(){return !!air;},stop(){shine(0);}};}
