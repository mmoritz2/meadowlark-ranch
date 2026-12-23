/* The sounds of the tale, made in code: the call of three notes, her breath, down, straw, reeds, rain on a wing, wind
 * in feathers. Quiet when the game is muted, and nothing at all while it is hushed. */
export function createTaleSound(G){
 let hushed=0,noise=null,bed=null,bedKind='',heard=[];const log=n=>{heard.push(n);if(heard.length>60)heard.shift();};
 const ctx=()=>{try{const c=G.audio?.ctx?.();return c&&c.state!=='closed'?c:null;}catch(e){return null;}},loud=()=>G.audio?.muted?.()?0:Math.max(0,Math.min(1,G.audio?.vol?.()??.6)),quiet=()=>hushed>0||loud()<=0;
 function hiss(c){if(noise&&noise.c===c)return noise.b;const b=c.createBuffer(1,c.sampleRate*2,c.sampleRate),d=b.getChannelData(0);let s=48271,l=0;for(let i=0;i<d.length;i++){s=s*48271%2147483647;const w=s/1073741823.5-1;l=l*.35+w*.65;d[i]=l;}noise={c,b};return b;}
 /* Breath, wind, grass: noise through one gate. */
 function air({at=0,s=.6,f=900,to=null,q=.8,v=.1,type='bandpass',up=.3}){const c=ctx();if(!c||quiet())return;const t=c.currentTime+at,n=c.createBufferSource(),b=c.createBiquadFilter(),g=c.createGain();n.buffer=hiss(c);n.loop=true;n.playbackRate.value=1;b.type=type;b.Q.value=q;b.frequency.setValueAtTime(f,t);if(to)b.frequency.exponentialRampToValueAtTime(to,t+s);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v*loud(),t+s*up);g.gain.exponentialRampToValueAtTime(.0001,t+s);n.connect(b).connect(g).connect(c.destination);n.start(t,(at*7919)%1.7);n.stop(t+s+.05);}
 /* One note from a horse's throat: a reed with breath in it, a little unsteady. */
 function note({at=0,s=.5,f=300,to=null,v=.12,breath=.4,far=0,rough=0}){const c=ctx();if(!c||quiet())return;const t=c.currentTime+at,o=c.createOscillator(),o2=c.createOscillator(),g=c.createGain(),b=c.createBiquadFilter(),w=c.createOscillator(),wg=c.createGain();o.type='triangle';o2.type='sawtooth';const e=to||f*1.03;for(const x of [o,o2]){x.frequency.setValueAtTime(f*.94,t);x.frequency.linearRampToValueAtTime(e,t+s*.35);x.frequency.linearRampToValueAtTime(e*.95,t+s);}o2.detune.value=7;w.frequency.value=6.2+rough*9;wg.gain.value=f*(.012+rough*.05);w.connect(wg);wg.connect(o.frequency);wg.connect(o2.frequency);b.type='lowpass';b.frequency.value=far?1100:2300;b.Q.value=1.1;const m=c.createGain();m.gain.value=.22+rough*.3;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v*loud(),t+.07);g.gain.setValueAtTime(v*loud()*.9,t+s*.6);g.gain.exponentialRampToValueAtTime(.0001,t+s);o.connect(b);o2.connect(m).connect(b);b.connect(g).connect(c.destination);if(far){const d=c.createDelay(1),dg=c.createGain();d.delayTime.value=.34;dg.gain.value=.34;g.connect(d).connect(dg).connect(c.destination);const d2=c.createDelay(1.5),dg2=c.createGain();d2.delayTime.value=.81;dg2.gain.value=.18;g.connect(d2).connect(dg2).connect(c.destination);}for(const x of [o,o2,w]){x.start(t);x.stop(t+s+.06);}if(breath)air({at,s:s*1.15,f:f*4.5,q:1.4,v:v*breath,up:.2});}
 const S={
  /** Low, low, high. */
  call({who='foal',far=0,at=0}={}){log(who+' calls');const k=who==='foal'?1:who==='herd'?.72:.62,v=far?.055:.13;[[0,300,.42],[.5,300,.42],[1.02,452,.8]].forEach(([d,f,s])=>note({at:at+d,f:f*k*1.35,s,v,far,breath:.5}));},
  one(){log('one note');note({f:470,to:560,s:.34,v:.12,rough:1,breath:.9});},
  none(){log('no note');air({s:.9,f:1500,to:900,q:1,v:.05,up:.35});},
  breathOut(){log('breath');air({s:1.3,f:700,to:420,q:.7,v:.07,up:.25});},
  breathIn(v=.028){air({s:1.1,f:950,to:1500,q:1.2,v,up:.7});},
  reeds(v=.09){log('reeds');air({s:.35,f:3200,to:2100,q:.9,v});air({at:.09,s:.3,f:4200,q:1.2,v:v*.6});},
  grass(v=.05){air({s:.5,f:2600,to:1700,q:.8,v});},
  straw(v=.14){log('straw');for(let i=0;i<4;i++)air({at:i*.05,s:.28,f:2100+i*600,to:1500,q:1,v:v*(1-i*.18)});air({s:.32,f:180,to:90,q:.9,v:v*1.3,up:.08});},
  splash(big=1){log('splash');air({s:.7*big+.2,f:1500,to:380,q:.6,v:.20*big,up:.06});air({at:.05,s:1.3*big,f:3400,to:1500,q:.6,v:.07*big,up:.15});air({s:.4,f:160,to:70,q:.8,v:.22*big,up:.05});},
  drop(at=0,f=1100){note({at,s:.12,f,to:f*1.5,v:.03,breath:0});},
  down(){air({s:.42,f:1800,to:2600,q:.7,v:.032,up:.45});},
  cut(){log('knife');for(let i=0;i<3;i++)air({at:i*.16,s:.13,f:2500,to:1400,q:2.2,v:.09,up:.2});},
  cloth(v=.16){log('sheet');air({s:.16,f:900,to:380,q:.7,v,up:.08});air({at:.12,s:.35,f:1300,to:500,q:.7,v:v*.5});},
  birds(){log('heron');for(let i=0;i<7;i++)air({at:i*.17,s:.15,f:620,to:260,q:.9,v:.17*(1-i*.11),up:.15});note({at:.25,s:.3,f:210,to:180,v:.09,rough:1});},
  wings(v=.12){air({s:.55,f:260,to:120,q:.8,v,up:.25});},
  /** The first sound of wind in feathers: a soft, deep hum. */
  feathers(s=3,v=.12){log('wind in feathers');air({s,f:170,to:230,q:3.2,v,up:.4});air({s,f:620,to:800,q:1.2,v:v*.4,up:.5});},
  gust(s=3.4,v=.10){log('gust');air({s,f:320,to:620,q:.6,v,up:.55});},
  tick(at=0){note({at,s:.05,f:900,v:.02,breath:0});},
  chime(){log('page');[523,659,784].forEach((f,i)=>note({at:i*.13,s:.7,f,to:f,v:.035,breath:.05}));},
  knock(){air({s:.1,f:240,to:120,q:1.4,v:.2,up:.05});},
  sneeze(){log('sneeze');air({s:.18,f:900,to:1600,q:.8,v:.06,up:.8});air({at:.2,s:.22,f:2600,to:700,q:.6,v:.18,up:.06});},
  hoof(v=.08){air({s:.07,f:210,to:110,q:1.6,v,up:.05});},
  /** A sound that lies under a scene: rain, rain on a wing, night, wind. */
  bed(kind='',v=1){if(kind===bedKind&&(bed||!kind))return;bedKind=kind;const c=ctx();if(bed){const b=bed;bed=null;try{b.g.gain.cancelScheduledValues(b.c.currentTime);b.g.gain.setTargetAtTime(0,b.c.currentTime,.35);setTimeout(()=>{try{b.n.stop();b.n.disconnect();}catch(e){}},1600);}catch(e){}}if(!kind||!c||quiet())return;const [f,q,l,type]={rain:[2600,.35,.045,'bandpass'],roof:[900,.5,.05,'bandpass'],wing:[420,.8,.075,'bandpass'],wind:[380,.7,.05,'bandpass'],hill:[520,.6,.075,'bandpass']}[kind]||[600,.6,.03,'bandpass'];const n=c.createBufferSource(),b=c.createBiquadFilter(),g=c.createGain();n.buffer=hiss(c);n.loop=true;b.type=type;b.frequency.value=f;b.Q.value=q;g.gain.value=0;g.gain.setTargetAtTime(l*v*loud(),c.currentTime,.8);n.connect(b).connect(g).connect(c.destination);n.start();bed={c,n,g};},
  /** Everything of ours falls silent. */
  hush(s=2){log('hush');hushed=Math.max(hushed,s);S.bed('');},
  get hushed(){return hushed>0;},get heard(){return heard;},forget(){heard=[];},
  update(dt){if(hushed>0)hushed=Math.max(0,hushed-dt);},
  dispose(){S.bed('');}
 };
 return S;
}
