/* What one hears under the hill, made in code: a wide dark room that answers, drops that fall into the lake, and five stones that
   sing like the rim of a glass, in the very tones of the Shadow Clock. */
import {TONE} from '../shadow-clock/sounds.mjs?v=1';
export {TONE};
export function createSounds(G){
 let room=null,next=1.5,seed=4711;const rnd=()=>(seed=seed*48271%2147483647)/2147483647;
 const ctx=()=>{try{const c=G.audio?.ctx?.();return c&&c.state==='running'?c:null;}catch(e){return null;}},loud=()=>G.audio?.muted?.()?0:Math.max(0,Math.min(1,G.audio?.vol?.()??.6));
 /** the room: everything goes out once as it is and once through two and a half seconds of stone */
 function hall(){const c=ctx();if(!c)return null;if(room?.c===c)return room;
  const n=Math.round(c.sampleRate*2.5),b=c.createBuffer(2,n,c.sampleRate);for(let k=0;k<2;k++){const d=b.getChannelData(k);let l=0;for(let i=0;i<n;i++){const t=i/n,cut=.62*(1-t)**2+.05;l+=(rnd()*2-1-l)*cut;d[i]=l*(1-t)**3.2*(i<c.sampleRate*.018?0:1);}}
  const conv=c.createConvolver(),wet=c.createGain(),input=c.createGain();conv.buffer=b;wet.gain.value=.85;input.connect(c.destination);input.connect(conv).connect(wet).connect(c.destination);
  // the breath of the hill: very low, very quiet
  const m=c.createBufferSource(),q=c.createBuffer(1,c.sampleRate*4,c.sampleRate),e=q.getChannelData(0);let l=0;for(let i=0;i<e.length;i++){l=l*.995+(rnd()*2-1)*.005;e[i]=l*9;}const fade=c.sampleRate/4;for(let i=0;i<fade;i++){const k=i/fade;e[i]=e[i]*k+e[e.length-fade+i|0]*(1-k);}
  m.buffer=q;m.loop=true;m.loopEnd=4-.25;const f=c.createBiquadFilter(),g=c.createGain();f.type='lowpass';f.frequency.value=210;g.gain.value=0;m.connect(f).connect(g).connect(c.destination);m.start();return room={c,input,hum:g,m};}
 /** a drop: a tiny falling-up whistle, and the room */
 function drip(v=1,size=rnd()){const r=hall(),l=loud()*v;if(!r||l<.004)return;const c=r.c,t=c.currentTime,f=620+1500*size;
  const o=c.createOscillator(),g=c.createGain();o.frequency.setValueAtTime(f*.72,t);o.frequency.exponentialRampToValueAtTime(f*1.5,t+.055);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(l*.13,t+.004);g.gain.exponentialRampToValueAtTime(.0002,t+.13);o.connect(g).connect(r.input);o.start(t);o.stop(t+.16);}
 /** a stone that sings; sad: it falls silent again */
 function sing(id,v=1,long=5){const r=hall(),l=loud()*v,f=TONE[id];if(!r||!f||l<.004)return;const c=r.c,t=c.currentTime;
  for(const [k,a,s,wob]of[[1,1,long,.6],[2.005,.30,long*.7,.9],[3.01,.10,long*.45,1.3],[4.98,.045,long*.25,0],[.5,.22,long*.9,.3]]){const o=c.createOscillator(),g=c.createGain();o.frequency.value=f*k;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(l*.135*a,t+.09);g.gain.exponentialRampToValueAtTime(.0002,t+s);
   if(wob){const w=c.createOscillator(),d=c.createGain();w.frequency.value=3.4+wob;d.gain.value=f*k*.0022;w.connect(d).connect(o.frequency);w.start(t);w.stop(t+s);}o.connect(g).connect(r.input);o.start(t);o.stop(t+s+.05);}}
 /** the wrong stone: its tone slides away downwards */
 function sigh(id){const r=hall(),l=loud(),f=TONE[id]||400;if(!r||l<.004)return;const c=r.c,t=c.currentTime,o=c.createOscillator(),g=c.createGain();o.type='triangle';o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*.70,t+1.1);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(l*.115,t+.05);g.gain.exponentialRampToValueAtTime(.0002,t+1.3);o.connect(g).connect(r.input);o.start(t);o.stop(t+1.35);}
 /** all five together, one after the other and then as one */
 function chord(){const all=Object.keys(TONE);all.forEach((k,i)=>setTimeout(()=>sing(k,.8,7),i*230));setTimeout(()=>all.forEach(k=>sing(k,.55,8)),1500);}
 return {drip,sing,sigh,chord,
  /** in: 0 outside … 1 in the great cave */
  tick(dt,inside,water){const r=inside>0?hall():room;if(!r)return;r.hum.gain.setTargetAtTime(loud()*.085*inside,r.c.currentTime,.6);if(!(inside>0))return;next-=dt;if(next<0){next=.5+rnd()*rnd()*(water>.5?3.2:6.5);drip(.25+.75*rnd()*(.35+.65*water));}},
  hush(){if(room)try{room.hum.gain.setTargetAtTime(0,room.c.currentTime,.12);}catch(e){}}};}
