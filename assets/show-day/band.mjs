/* The band of the show day. Every instrument is worked out here, sample by sample, when the show begins: a plucked string, a
   reed, a bell, a horn, a bass, soft strings and a little shaker. score() writes down who plays what and when; createBand()
   plays it a moment ahead of the clock, so that a slow picture never makes the music stumble. */
import {TUNES,BEATS,PER_STRIDE,bar,note,triad,hz} from './tunes.mjs?v=1';
export const RATE=32000;const TAU=Math.PI*2;
/** one note of an instrument at the pitch `key` as samples */
export function sound(name,key){
 const f=hz(key),sec={pluck:1.5,reed:1.1,bell:1.9,brass:.95,bass:.9,pad:2.6,shaker:.09,wood:.12}[name],n=Math.floor(sec*RATE),a=new Float32Array(n);let seed=1234567;const rnd=()=>((seed=(seed*16807)%2147483647)/2147483647)*2-1;
 if(name==='pluck'||name==='bass'){
  /* a string: a bit of noise that runs round and round and gets softer */
  const len=RATE/f,N=Math.floor(len),line=new Float32Array(N+2),frac=len-N,soft=name==='bass'?.5:.36,keep=name==='bass'?.9965:Math.pow(.001,1/(f*1.35));let low=0;for(let i=0;i<N+2;i++){low+=(rnd()-low)*(name==='bass'?.25:.62);line[i]=low;}
  let p=0,last=0;for(let i=0;i<n;i++){const q=(p+1)%(N+1),v=line[p]*(1-frac)+line[q]*frac,w=(v*(1-soft)+last*soft)*keep;last=v;a[i]=v;line[p]=w;p=q;}
  if(name==='bass')for(let i=0;i<n;i++)a[i]=a[i]*.7+Math.sin(TAU*f*i/RATE)*.55*Math.exp(-i/RATE*3.4);
 }else if(name==='reed'){const h=[1,.42,.5,.2,.24,.1,.1,.05];for(let i=0;i<n;i++){const t=i/RATE,vib=.0035*Math.sin(TAU*5.2*t)*Math.min(1,t*3);let v=0;for(let k=0;k<h.length;k++)if(f*(k+1)<RATE*.45)v+=h[k]*Math.sin(TAU*f*(k+1)*(t+vib/5.2/6))/(1+k*.12);a[i]=v*Math.min(1,t/.025)*Math.exp(-t*1.15);}}
 else if(name==='bell'){for(const [m,g,d] of [[1,1,2.2],[2,.34,3.4],[2.76,.22,5.2],[5.4,.09,9]])if(f*m<RATE*.45)for(let i=0;i<n;i++){const t=i/RATE;a[i]+=g*Math.sin(TAU*f*m*t)*Math.exp(-t*d);}}
 else if(name==='brass'){for(let i=0;i<n;i++){const t=i/RATE,open=Math.min(1,t/.07)*Math.exp(-t*1.5);let v=0;for(let k=1;k<10&&f*k<RATE*.45;k++)v+=Math.sin(TAU*f*k*t+.3*k)/k*Math.pow(Math.max(.02,open),k*.33);a[i]=v*Math.min(1,t/.03)*Math.exp(-t*.9);}}
 else if(name==='pad'){for(const cent of [-5,0,6]){const g=f*2**(cent/1200);for(let k=1;k<5;k++)for(let i=0;i<n;i++)a[i]+=Math.sin(TAU*g*k*i/RATE+cent+k)/(k*k);}for(let i=0;i<n;i++){const t=i/RATE;a[i]*=Math.min(1,t/.35);}}
 else if(name==='shaker'){let low=0;for(let i=0;i<n;i++){const v=rnd();low+=(v-low)*.45;a[i]=(v-low)*Math.min(1,i/90)*Math.exp(-i/RATE*62);}}
 else if(name==='wood'){for(let i=0;i<n;i++){const t=i/RATE;a[i]=(Math.sin(TAU*820*t)*.7+Math.sin(TAU*1310*t)*.35)*Math.exp(-t*58)+rnd()*.18*Math.exp(-t*240);}}
 /* no click at the end, and all of them equally loud */
 const out=Math.floor(RATE*(name==='shaker'||name==='wood'?.01:.12));let top=1e-6;for(let i=0;i<n;i++){if(n-i<out)a[i]*=(n-i)/out;top=Math.max(top,Math.abs(a[i]));}for(let i=0;i<n;i++)a[i]*=.9/top;return a;
}
const LOUD={pluck:.44,reed:.2,bell:.36,brass:.24};
export const PITCHES={pluck:[62,74,84],reed:[62,74,84],bell:[69,81],brass:[60,72,84],bass:[36,45],pad:[55,67],shaker:[60],wood:[60]};
/** level: from which ride on it is heard (0 always, 1 to 3 the better one rides) */
export function score(L,{lead=0}={}){
 const t=TUNES[L.test.tune],out=[],add=(at,inst,key,vol,len,level=0)=>out.push({t:at,inst,key,vol,len,level});let theme={walk:0,trot:0,canter:0};
 L.phrases.forEach((q,n)=>{const g=q.music,bars=q.beats/q.bar,sec=q.beat,last=n===L.phrases.length-1,from=theme[g];
  for(let b=0;b<bars;b++){
   /* the last two bars of a phrase lead home, wherever the tune is */
   const left=bars-b,i=(bars>3||!q.len)&&left<=2?8-left:from+b,B=bar(t,g,i),at=q.t0+b*q.bar*sec,C=triad(B.chord),up=Math.floor(i/8)%2===1&&g!=='walk'&&t.root<66?1:0,quiet=!q.len?.7:1;
   for(const [s,o,k,len] of B.voice){add(at+k*sec,t.voice,note(t,s,o),LOUD[t.voice]*quiet*(k===0?1.12:1),len*sec);if(up)add(at+k*sec,'bell',note(t,s,o+1),.10,len*sec,2);}
   const root=note(t,C[0])-24,fifth=note(t,C[2])-24,low=k=>k>50?k-12:k;
   add(at,'bass',low(root),.42*quiet,sec*1.6);if(g!=='canter')add(at+2*sec,'bass',low(fifth),.34*quiet,sec*1.6,1);
   if(g==='walk'){[0,1,2,1].forEach((c,k)=>{if(k)add(at+k*sec,'pluck',note(t,C[c])-(note(t,C[c])>70?12:0),.12*quiet,sec*1.5,1);});}
   else if(g==='trot'){for(const k of [1,3])for(const c of C){const y=note(t,c);add(at+k*sec,'pluck',y>72?y-12:y,.085,sec*.7,1);}}
   else for(const k of [1,2])for(const c of C.slice(1)){const y=note(t,c);add(at+k*sec,'pluck',y>72?y-12:y,.07,sec*.8,1);}
   for(const c of C){const y=note(t,c)-12;add(at,'pad',y<52?y+12:y,.055*quiet,q.bar*sec*1.05,q.len?3:0);}
   if(q.len)for(let k=0;k<q.bar;k++)add(at+k*sec,'shaker',60,k===0?.13:.07,sec,2);
   if(last&&left===1){for(const c of [...C,C[0]+7])add(at,'bell',note(t,c),.12,2,0);}
  }
  theme[g]+=bars;});
 return out.map(e=>({...e,t:e.t+lead})).sort((a,b)=>a.t-b.t);
}
/** the little knocks before the start: two bars of a walk */
export function countIn(L){const b=L.phrases[0].beat,g=L.phrases[0],per=PER_STRIDE[g.music]===3?3:1,step=b*per,out=[];for(let i=4;i>0;i--)out.push({t:-i*step*(per===3?1:1),inst:'wood',key:60,vol:.34,len:.1,level:0});return out;}
export function createBand({ctx,volume=()=>1,rich=true}){
 const buffers=new Map(),live=new Set(),master=ctx.createGain(),wet=rich?ctx.createGain():null;master.gain.value=0;master.connect(ctx.destination);
 if(wet){/* a little room around it */const d=ctx.createDelay(.5),f=ctx.createBiquadFilter(),back=ctx.createGain();d.delayTime.value=.135;f.type='lowpass';f.frequency.value=2600;back.gain.value=.34;wet.gain.value=.2;wet.connect(d);d.connect(f);f.connect(master);f.connect(back);back.connect(d);}
 let list=[],next=0,zero=0,on=false;
 const get=(inst,key)=>{const p=PITCHES[inst].reduce((a,b)=>Math.abs(b-key)<Math.abs(a-key)?b:a),id=inst+p;let b=buffers.get(id);if(!b){const s=sound(inst,p);b=ctx.createBuffer(1,s.length,RATE);b.getChannelData(0).set(s);buffers.set(id,b);}return [b,2**((key-p)/12)];};
 const quiet=(at=ctx.currentTime)=>{for(const s of live)try{s.stop(at);}catch(e){}live.clear();};
 return {
  /** works out all sounds of a test, one instrument after the other, so that nothing stands still */
  async prepare(events){const want=new Map(events.map(e=>{const p=PITCHES[e.inst].reduce((a,b)=>Math.abs(b-e.key)<Math.abs(a-e.key)?b:a);return [e.inst+p,[e.inst,p]];}));for(const [i,p] of want.values()){get(i,p);await new Promise(r=>setTimeout(r,0));}},
  start(events,now){quiet();list=events;zero=ctx.currentTime+.06-now;next=list.findIndex(e=>e.t>=now-.02);if(next<0)next=list.length;on=true;master.gain.cancelScheduledValues(ctx.currentTime);master.gain.setTargetAtTime(volume(),ctx.currentTime,.03);},
  /** seconds of the music that is heard right now, or null when there is no sound to go by */
  heard(){return on&&ctx.state==='running'&&volume()>0?ctx.currentTime-zero-Math.min(.25,ctx.outputLatency||ctx.baseLatency||0):null;},
  tick(level=3){if(!on)return;const t=ctx.currentTime;master.gain.setTargetAtTime(volume(),t,.05);while(next<list.length&&list[next].t+zero<t+.3){const e=list[next++],w=e.t+zero;if(w<t-.05||e.level>level)continue;const [b,r]=get(e.inst,e.key),s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=b;s.playbackRate.value=r;const at=Math.max(t,w),end=Math.min(at+b.duration/r,at+e.len+.22);g.gain.setValueAtTime(e.vol,at);if(end<at+b.duration/r-.02){g.gain.setValueAtTime(e.vol,Math.max(at,end-.16));g.gain.linearRampToValueAtTime(.0001,end);}s.connect(g);g.connect(master);if(wet&&e.inst!=='shaker'&&e.inst!=='bass')g.connect(wet);s.start(at);s.stop(end+.01);live.add(s);s.onended=()=>{live.delete(s);try{g.disconnect();}catch(e){}};}},
  stop(sec=.25){if(!on)return;on=false;const t=ctx.currentTime;master.gain.cancelScheduledValues(t);master.gain.setTargetAtTime(0,t,sec/3);quiet(t+sec*1.4);},
  get on(){return on;},get playing(){return live.size;},get zero(){return zero;}
 };
}
