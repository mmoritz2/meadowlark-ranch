/* The music box: six small tunes of our own, played on a comb of steel teeth that is made in code. A tune is a line of
   notes with bars between them; a note is a name and, if it is longer than one beat, ':' and its beats; '-' is a rest.
   The hands under it (`under`) are one chord for each bar. */
export const TUNES=[
 {id:'meadow',name:'Morning in the Meadow',beats:3,bpm:116,
  notes:'e5 g5 c6|b5 a5 g5|a5 f5 a5|g5:3|e5 g5 c6|d6 b5 g5|a5 b5 a5|c6:3|c6 d6 e6|d6 b5 g5|a5 c6 a5|g5:2 e5|f5 a5 d6|c6 b5 a5|b5 a5 b5|c6:3',
  under:'C G F C C G F C C G F C Dm Am G C'},
 {id:'greymare',name:'The Grey Mare Sleeps',beats:6,bpm:150,
  notes:'a5:2 c6 b5:2 a5|g5:2 e5 g5:3|a5:2 c6 d6:2 c6|b5:6|c6:2 e6 d6:2 c6|b5:2 g5 a5:3|f5:2 a5 g5:2 b5|a5:6|e6:2 d6 c6:2 d6|e6:2 c6 a5:3|f5:2 a5 c6:2 a5|b5:6|a5:2 c6 b5:2 a5|g5:2 e5 f5:3|e5:2 g5 b5:2 g5|a5:6',
  under:'Am C F G Am Em Dm Am C Am F G Am C Em Am'},
 {id:'hoofbeats',name:'Hoofbeats Home',beats:4,bpm:176,
  notes:'d5 g5 g5 b5|a5 g5 a5 b5|d5 g5 b5 d6|c6 b5 a5:2|b5 c6 d6 b5|g5 a5 b5 g5|a5 b5 a5 f#5|g5:3 -|d6 d6 b5 d6|c6 c6 a5 c6|b5 g5 a5 b5|a5 f#5 d5:2|d5 g5 g5 b5|c6 e6 d6 b5|a5 c6 b5 a5|g5:3 -',
  under:'G D G D G Em D G G C G D G C D G'},
 {id:'lanterns',name:'Lantern Waltz',beats:3,bpm:138,
  notes:'c5 f5 a5|c6:2 a5|bb5 g5 d6|c6:3|a5 c6 f6|e6 d6 c6|bb5 a5 g5|f5:3|d6 f6 d6|c6 a5 f5|g5 bb5 d6|c6:2 -|c5 f5 a5|d6 c6 a5|g5 a5 g5|f5:3',
  under:'F F Gm C F C Gm F Bb F Gm C F Bb C F'},
 {id:'snowroof',name:'Snow on the Roof',beats:4,bpm:92,
  notes:'f#5:2 a5:2|d6:3 c#6|b5:2 f#5:2|a5:4|g5:2 b5:2|a5 f#5 d5:2|e5:2 g5:2|f#5:4|a5:2 d6:2|e6:3 d6|b5:2 d6:2|a5:4|g5 b5 a5 g5|f#5:2 d5:2|e5 g5 f#5 e5|d5:4',
  under:'D D Bm D G D A D D A G D G D A D'},
 {id:'ribbons',name:'Ribbon Day',beats:4,bpm:192,
  notes:'g5 e5 c5 e5|g5 a5 g5:2|f5 d5 b4 d5|f5 g5 f5:2|e5 g5 c6 g5|a5 c6 a5:2|g5 f5 e5 d5|c5:2 c6 -|e6 d6 c6 a5|g5 a5 c6:2|d6 c6 a5 f5|g5:3 -|e5 g5 c6 e6|d6 b5 g5:2|a5 g5 f5 d5|c5:2 c6 -',
  under:'C C G G C F G C Am C F G C G G C'},
];
const STEP={c:0,d:2,e:4,f:5,g:7,a:9,b:11};
/** The number of a key: c4 = 60. */
export const keyOf=n=>{const m=/^([a-g])([#b]?)(\d)$/.exec(n);return m?STEP[m[1]]+(m[2]==='#'?1:m[2]==='b'?-1:0)+12*(+m[3]+1):null;};
const chord=c=>{const m=/^([A-G])([#b]?)(m?)$/.exec(c),r=48+STEP[m[1].toLowerCase()]+(m[2]==='#'?1:m[2]==='b'?-1:0);return [r,r+(m[3]?3:4),r+7];};
/** All notes of a tune in the order they sound: {at (beats), key, long, soft}. */
export function score(tune){
 const out=[],bars=tune.notes.split('|'),under=tune.under.split(' ');
 bars.forEach((bar,i)=>{let at=i*tune.beats;for(const w of bar.trim().split(/\s+/)){const [n,l]=w.split(':'),long=+l||1;if(n!=='-')out.push({at,key:keyOf(n),long,soft:0});at+=long;}
  const [r,t,f]=chord(under[i]),low=r<52?r+12:r,b=i*tune.beats,put=(d,key)=>out.push({at:b+d,key,long:2,soft:1});
  if(tune.beats===3){put(0,low);put(1,t+12);put(2,f+12);}else if(tune.beats===6){put(0,low);put(1,f);put(2,t+12);put(3,f+12);put(4,t+12);put(5,f);}else{put(0,low);put(1,f+(tune.bpm<120?0:12));put(2,t+12);put(3,f+12);}});
 return {notes:out.sort((a,b)=>a.at-b.at),beats:bars.length*tune.beats};
}
export function createMusicBox(G){
 let on=null;const scores=new Map(),of=t=>{let s=scores.get(t.id);if(!s)scores.set(t.id,s=score(t));return s;};
 const ctx=()=>{try{const c=G.audio?.ctx?.();return c&&c.state!=='closed'?c:null;}catch(e){return null;}};
 /* one tooth of the comb: a clear tone, its bright overtone, and the tick of the pin */
 function pluck(c,to,when,key,soft){
  const f=440*2**((key-69)/12),long=Math.max(.55,2.6-f/900);for(const [k,v,l]of[[1,.20,long],[2.003,.035,long*.5],[6.27,.030,.16]]){if(f*k>14000)continue;const o=c.createOscillator(),g=c.createGain();o.frequency.value=f*k;const p=v*(soft?.42:1);g.gain.setValueAtTime(0,when);g.gain.linearRampToValueAtTime(p,when+.004);g.gain.exponentialRampToValueAtTime(.0002,when+l);o.connect(g);g.connect(to);o.start(when);o.stop(when+l+.02);}
 }
 function open(){const c=ctx();if(!c)return null;const out=c.createGain(),wet=c.createGain(),d=c.createDelay(.5),back=c.createGain(),b=c.createBiquadFilter();out.gain.value=0;d.delayTime.value=.137;back.gain.value=.34;wet.gain.value=.30;b.type='lowpass';b.frequency.value=3600;out.connect(c.destination);out.connect(b);b.connect(d);d.connect(back);back.connect(d);d.connect(wet);wet.connect(c.destination);return {c,out,wet,all:[out,wet,d,back,b]};}
 function stop(){const s=on;on=null;if(!s?.w)return;try{s.w.out.gain.setTargetAtTime(0,s.w.c.currentTime,.12);setTimeout(()=>{for(const n of s.w.all)try{n.disconnect();}catch(e){}},1500);}catch(e){}}
 function play(tune,where){stop();const w=open();on={tune,where,w,from:w?w.c.currentTime+.15:0,i:0,round:0,t:0};return true;}
 return {TUNES,play,stop,
  next(where){const i=on&&on.where===where?TUNES.indexOf(on.tune)+1:0;if(i>=TUNES.length){stop();return null;}play(TUNES[i],where);return TUNES[i];},
  get playing(){return on&&{tune:on.tune,where:on.where,i:on.i,round:on.round};},
  /** near: how far away the box stands, in metres */
  tick(dt,near){if(!on)return;on.t+=dt;if(near>45){stop();return;}const w=on.w;if(!w)return;const c=w.c,S=of(on.tune),beat=60/on.tune.bpm,loud=G.audio?.muted?.()?0:Math.max(0,Math.min(1,G.audio?.vol?.()??.6));
   try{w.out.gain.setTargetAtTime(loud*.62/(1+near*near/36),c.currentTime,.08);
    for(let k=0;k<24;k++){const n=S.notes[on.i];if(!n){on.i=0;on.round++;on.from+=S.beats*beat+beat*2;break;}const when=on.from+n.at*beat;if(when>c.currentTime+.30)break;if(when<c.currentTime-1.2){on.from=c.currentTime+.1-n.at*beat;continue;}pluck(c,w.out,Math.max(when,c.currentTime+.002),n.key,n.soft);on.i++;}}catch(e){}}};
}
