/* The way through the ring for a ride to music. A test is a list of phrases; every phrase has one gait and a line made of
   straight bits and round bits. A phrase lasts a whole number of bars, so that the hooves, the way and the tune agree: what
   the music counts is the horse's own stride (a small horse steps quicker than a big one). No three.js and no game here. */
import {BEATS,PER_STRIDE} from './tunes.mjs?v=1';
/** own speeds (m/s) and the strides that belong to them (m, s) of a horse of common size, from its walk, trot and canter */
export const STEP={walk:{v:1.42,s:1.12},trot:{v:3.0,s:.745},canter:{v:4.75,s:.595}};
/** the ring: X in the middle, C where the judge stands, A where one rides in */
export const X=[2,1],RING={x:[-19.5,22.5],z:[-16.5,16.5]};
const go=(m,cue)=>({go:m,cue}),left=(deg,r,cue)=>({turn:deg,r,cue}),right=(deg,r,cue)=>({turn:-deg,r,cue});
/** from the middle line round to the long side on the left (B) or the right (E); and from there back to the middle line */
const out=(side,{corner='',short='tap'}={})=>{const t=side==='B'?left:right;return [t(90,6,'turn'),go(5,short),t(90,6,corner)];},home=(side,{corner='',short='tap'}={})=>{const t=side==='B'?left:right;return [t(90,6,corner),go(5,short),t(90,6,'turn')];};
const half=(side,long,o)=>[...out(side,o),...long,...home(side,o)],BEND=12/(4*Math.sin(50*Math.PI/180));
/* Three tests. slow: how many beats lie between two taps. */
export const TESTS=[
 {id:'first',name:'First Dance',tune:'larkgate',taps:{walk:4,trot:4,canter:6},wide:1.5,pay:220,phrases:[
  {gait:'walk',way:[go(17,'tap')],say:'Walk in'},{gait:'halt',bars:3,cue:'bow',say:'Bow to the judge'},
  {gait:'trot',way:[go(6),...half('B',[go(12,'hold')])],say:'Trot to the left'},
  {gait:'trot',way:[go(12,'tap'),...half('E',[go(6),right(180,6.3,'circle'),right(180,6.3,'tap'),go(6)])],say:'A circle to the right'},
  {gait:'walk',way:[go(6,'tap')],say:'Softer now'},{gait:'halt',bars:3,cue:'bow',say:'Your last bow'}]},
 {id:'open',name:'Spring Ribbon',tune:'barley',taps:{walk:2,trot:2,canter:6},wide:1.15,pay:420,phrases:[
  {gait:'trot',way:[go(17,'tap')],say:'Trot in'},{gait:'halt',bars:3,cue:'bow',say:'Bow to the judge'},
  {gait:'trot',way:[go(6),...half('B',[go(6),left(180,6.3,'circle'),left(180,6.3,'tap'),go(6)])],say:'A circle to the left'},
  {gait:'canter',way:[go(12,'hold'),...half('E',[go(12,'hold')])],say:'Canter'},
  {gait:'canter',way:[go(12,'tap'),...out('B'),go(6),left(360,7,'circle'),go(6)],say:'Round and round'},
  {gait:'trot',way:[...home('B'),go(6,'tap')],say:'Back to a trot'},{gait:'halt',bars:3,cue:'bow',say:'Your last bow'}]},
 {id:'grand',name:'The Grand Evening',tune:'coyote',sky:.8,taps:{walk:2,trot:2,canter:3},wide:1,pay:700,phrases:[
  {gait:'canter',way:[go(17,'tap')],say:'Canter in'},{gait:'halt',bars:3,cue:'bow',say:'Bow to the judge'},
  {gait:'trot',way:[go(6),...half('E',[go(12,'hold')],{corner:'tap'})],say:'Long steps'},
  {gait:'trot',way:[left(50,BEND,'turn'),right(100,BEND,'turn'),left(50,BEND,'turn'),...half('B',[go(12,'tap')])],say:'The snake'},
  {gait:'canter',way:[go(12,'hold'),...half('E',[go(6),right(360,5.5,'circle'),right(360,5.5,'circle'),go(6)])],say:'Two small circles'},
  {gait:'canter',way:[go(12,'tap'),...out('B',{corner:'tap'}),go(12,'hold')],say:'The other hand'},
  {gait:'trot',way:[...home('B',{corner:'tap'}),go(6,'tap')],say:'Up the middle'},{gait:'halt',bars:3,cue:'rise',say:'Rise!'},{gait:'halt',bars:1,cue:'',say:'Stand'}]},
];
const RAMP=.75;
/** o.size: 1 for a horse of common size; o.slow: the slow setting */
export function lay(test,{size=1,slow=false}={}){
 const own=Math.max(.6,Math.min(1.35,size)),quick=Math.pow(own,-.5)*(slow?.82:1),out=[];let x=X[0],z=X[1]-17,h=0,t=0,d=0;
 for(const p of test.phrases){
  const gait=p.gait==='halt'?'walk':p.gait,per=PER_STRIDE[gait],beat=STEP[gait].s/quick/per,q={gait:p.gait,say:p.say,t0:t,d0:d,beat,bar:BEATS[gait],music:gait,bits:[],cue:p.cue||'',len:0};
  if(p.gait==='halt'){q.beats=p.bars*q.bar;}
  else{for(const b of p.way){const bit={d0:q.len,x,z,h,cue:b.cue||''};if(b.go){bit.len=b.go;x+=Math.sin(h)*b.go;z+=Math.cos(h)*b.go;}
    else{const a=b.turn*Math.PI/180;bit.len=Math.abs(a)*b.r;bit.k=Math.sign(a)/b.r;bit.turn=b.turn;const cx=x+Math.cos(h)/bit.k,cz=z-Math.sin(h)/bit.k;h+=a;x=cx-Math.cos(h)/bit.k;z=cz+Math.sin(h)/bit.k;}
    q.len+=bit.len;q.bits.push(bit);}
   const stride=STEP[gait].v*STEP[gait].s*own,bars=q.len/(stride*q.bar/per);q.beats=Math.max(1,Math.round(bars))*q.bar;}
  q.time=q.beats*beat;out.push(q);t+=q.time;d+=q.len;
 }
 /* one gait flows into the next: at the seams the speed lies between the two */
 const plain=q=>q.len/q.time;out.forEach((q,i)=>{if(!q.len){q.v=q.va=q.vb=0;return;}const a=i?out[i-1]:null,b=out[i+1],r=q.r=Math.min(RAMP,q.time/3);q.va=!a?plain(q):a.len?(plain(a)+plain(q))/2:0;q.vb=b?.len?(plain(b)+plain(q))/2:0;q.v=(q.len-(q.va+q.vb)*r/2)/(q.time-r);});
 return {test,phrases:out,time:t,length:d,quick,own,end:{x,z,h},
  phraseAt(s){let i=0;while(i<out.length-1&&s>=out[i+1].t0)i++;return i;},
  /** metres of the way after s seconds, and how fast */
  far(s){const q=out[this.phraseAt(s)],u=Math.max(0,Math.min(q.time,s-q.t0));if(!q.len)return {d:q.d0,v:0,q,u};const r=q.r,T=q.time;let m,v;
   if(u<r){v=q.va+(q.v-q.va)*u/r;m=(q.va+v)/2*u;}else if(u<=T-r){v=q.v;m=(q.va+q.v)/2*r+q.v*(u-r);}else{const w=u-(T-r);v=q.v+(q.vb-q.v)*w/r;m=(q.va+q.v)/2*r+q.v*(T-2*r)+(q.v+v)/2*w;}return {d:q.d0+m,v,q,u};},
  place(m){let q=out[0];for(const o of out)if(o.len&&m>=o.d0-1e-9)q=o;let e=Math.max(0,Math.min(q.len,m-q.d0)),b=q.bits[0];for(const o of q.bits)if(e>=o.d0-1e-9)b=o;e-=b.d0;if(!b.k)return {x:b.x+Math.sin(b.h)*e,z:b.z+Math.cos(b.h)*e,h:b.h,k:0};const a=b.h+e*b.k;return {x:b.x+(Math.cos(b.h)-Math.cos(a))/b.k,z:b.z+(Math.sin(a)-Math.sin(b.h))/b.k,h:a,k:b.k};},
  at(s){const f=this.far(s),p=this.place(f.d),q=f.q;return {...p,v:f.v,gait:q.gait,q,beat:f.u/q.beat,phase:f.u/q.beat/PER_STRIDE[q.music]};},
  /** the beat of a phrase in which the horse comes to a place of the line */
  beatOf(q,m){let a=0,b=q.time;for(let i=0;i<30;i++){const c=(a+b)/2;if(this.far(q.t0+c).d-q.d0<m)a=c;else b=c;}return a/q.beat;}};
}
