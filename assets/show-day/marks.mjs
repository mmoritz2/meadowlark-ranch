/* What is asked of the rider while the music plays, and how well it was done. Every sign lies on a beat. A tap is one press, a
   hold lasts through a long side, a bend and a circle want the right side, and at X one bows. Nobody is ever sent out of
   the ring: a missed sign is a missed sign. Pure rules; the show and its test share them. */
import {PER_STRIDE} from './tunes.mjs?v=1';
export const WINDOW={best:.075,good:.15,near:.27};           // seconds beside the beat, for a test with wide 1
export const WEIGHT={tap:1,turn:1.4,hold:2.4,circle:2.6,bow:2,rise:3},LONG=new Set(['hold','circle','bow','rise']);
export const HAND={tap:'go',hold:'go',bow:'go',rise:'go'};
export const handOf=c=>HAND[c.kind]||(c.side>0?'left':'right');
/** all signs of a laid out test, in the order they come: {kind,side,t,end,phrase} in seconds */
export function signs(L){
 const out=[],gap=.62*L.test.wide**.35/(L.quick**.5);
 L.phrases.forEach((q,n)=>{
  const list=[],put=(kind,beat,len=0,side=0)=>list.push({kind,side,beat,t:q.t0+beat*q.beat,end:q.t0+(beat+len)*q.beat,phrase:n});
  if(!q.len){if(q.cue)put(q.cue,2,4);}
  else{const every=L.test.taps[q.gait],whole=PER_STRIDE[q.music]===3?3:1,near=b=>Math.max(0,Math.round(b/whole)*whole);
   for(const b of q.bits){const a=L.beatOf(q,b.d0),e=Math.min(q.beats,L.beatOf(q,b.d0+b.len));
    if(b.cue==='turn')put('turn',near(a),0,Math.sign(b.turn));
    else if(b.cue==='circle')put('circle',near(a),Math.max(2,near(e)-near(a)-whole),Math.sign(b.turn));
    else if(b.cue==='hold')put('hold',near(a),Math.max(2,near(e)-near(a)-whole));
    else if(b.cue==='tap')for(let k=Math.ceil(a/every-.01)*every;k<e-.6&&k<q.beats-.5;k+=every)put('tap',k);}}
  out.push(...list);});
 out.sort((a,b)=>a.t-b.t);
 /* two signs never lie so close that nobody could follow; a tap gives way to the others */
 const keep=[];for(const c of out){if(c.t<.01)continue;const w=keep.at(-1);if(w&&c.t-Math.max(w.t,w.end)<gap-1e-6){if(c.kind==='tap')continue;if(w.kind==='tap'){keep.pop();const v=keep.at(-1);if(v&&c.t-Math.max(v.t,v.end)<gap*.6){if(LONG.has(v.kind))v.end=Math.max(v.t+.5,c.t-gap*.6);}}else if(LONG.has(w.kind))w.end=Math.max(w.t+.5,c.t-gap);else if(c.kind==='turn')continue;}keep.push(c);}
 return keep;
}
/** follows the signs; t is always the time of the music in seconds */
export function createJudge(list,{wide=1}={}){
 const S={sum:0,all:list.reduce((a,c)=>a+WEIGHT[c.kind],0),done:0,run:0,best:0,missed:0,wrong:0},W=WINDOW.near*wide,open=list.map(c=>({c,start:null,over:false,held:false}));let from=0,holding=null;
 const word=m=>m>=.99?'step':m>=.75?'good':m>=.4?'near':'miss';
 const early=(e,off)=>{const a=Math.abs(off)/wide;return a<=WINDOW.best?1:a<=WINDOW.good?.8:.5;};
 function close(o,m,extra={}){o.over=true;o.held=false;if(holding===o)holding=null;S.sum+=m*WEIGHT[o.c.kind];S.done+=WEIGHT[o.c.kind];if(m>=.4){S.run++;S.best=Math.max(S.best,S.run);}else{S.run=0;S.missed++;}o.mark=m;return {type:'mark',cue:o.c,mark:m,word:word(m),run:S.run,...extra};}
 return {
  press(hand,t){while(from<open.length&&open[from].over)from++;let other=null;
   for(let i=from;i<open.length;i++){const o=open[i];if(o.over||o.start!=null)continue;const off=t-o.c.t;if(off<-W)break;if(off>W)continue;
    if(handOf(o.c)!==hand){other=o;continue;}
    const m=early(o,off);if(LONG.has(o.c.kind)){o.start=m;o.held=true;holding=o;return {type:'hold',cue:o.c,mark:m,word:word(m),off};}return close(o,m,{off});}
   if(other&&handOf(other.c)!=='go'&&hand!=='go'){S.wrong++;return {type:'side',cue:other.c};}
   return null;},
  release(t){const o=holding;if(!o)return null;holding=null;o.held=false;const c=o.c,part=(t-c.t)/(c.end-c.t),slack=.32*wide;if(t>=c.end-slack)return close(o,o.start,{});return close(o,o.start*Math.max(0,Math.min(1,part))*.8,{early:true});},
  /** what time brings by itself: a hold that is over, a sign nobody took */
  tick(t){const ev=[];for(let i=from;i<open.length;i++){const o=open[i];if(o.over)continue;if(o.c.t-W>t)break;if(o.held){if(t>=o.c.end)ev.push(close(o,o.start,{}));}else if(o.start==null&&t>o.c.t+W)ev.push(close(o,0,{off:null}));}return ev;},
  get holding(){return holding?.c||null;},get state(){return {...S,part:S.done?S.sum/S.done:1,mark:S.all?S.sum/S.all:0,held:!!holding};},
  over:c=>open.find(o=>o.c===c)?.over,markOf:c=>open.find(o=>o.c===c)?.mark};
}
export const stars=m=>m>=.85?3:m>=.65?2:m>=.4?1:0;
/** how many voices of the band play: the better one rides, the fuller it sounds */
export const voices=s=>s.run>=14?3:s.run>=6?2:s.run>=2||!s.done?1:0;
