/* The old lamp on the meadow between the barley and the red woods. By day it is a lamp nobody lights any more. After dark somebody may
   light it and wait: first the small moths come, one after the other, and then, if it is quiet, a very large one comes down out of the
   night. She lands in the light, she is shy, and she comes to whoever stands still. No clock runs out and nothing can be lost: whoever was
   too loud sees her go up for a round and land again. Pure numbers and words, runs in node. What is seen: stage.js. */
const clamp=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,k)=>a+(b-a)*k,TAU=Math.PI*2;
export const smooth=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x);};
export const LAMP=Object.freeze({x:324,z:-166,turn:.6});
export const KEY='lunamoth',NAME='Moonsail';
/** the hours in which it is dark enough: from the end of the evening until the first grey */
export const NIGHT=Object.freeze({from:.905,to:.105,rest:.918});
export const isNight=t=>t>=NIGHT.from||t<NIGHT.to;
export const LAMP_GLADES=Object.freeze([Object.freeze({x:LAMP.x,z:LAMP.z,r:15,trees:true})]);
/** the tall grass is trodden down round the lamp, so that one sees hooves: all of it near by, less and less towards the edge */
export const trodden=(x,z)=>{const a=x-LAMP.x,b=z-LAMP.z,r=Math.hypot(a,b);if(r>8.4)return false;const w=r+.7*Math.sin(Math.atan2(a,b)*3+1.2)+.4*Math.sin(Math.atan2(a,b)*7),h=Math.sin(x*12.9898+z*78.233)*43758.5453;return w<5.4||(h-Math.floor(h))>(w-5.4)/2.4;};
/** how fast is loud, how near is too near, how far is gone */
export const LOUD=3.3,CALM=1.9,CLOSE=3.1,WELL=15,FAR=62;
const GATHER=15;
export const SAY=Object.freeze({
 lit:'It still burns!',moths:'Here they come, one after the other.',quiet:'Now be very quiet.',loud:'Too loud! They all flew up.',see:'Something big is coming down.',
 shy:'She does not know you yet. Stand quite still.',slow:'She heard you. Slowly now.',close:'A step back. Let her come to you.',far:'She is waiting in the light.',trust:'She is looking at you.',up:'Up she goes. Wait, she will come back.',come:'Do not move now.',
});
/** a new evening at the lamp */
export const begin=()=>({step:'gather',t:0,trust:0,gone:0,moths:0});
/** One moment. at: d metres between you and her (or the lamp, while she is not there), v how fast you are, down: she has just touched the
 * ground. Gives: moths 0..1, say, fly 'in' | 'round' | 'out' at the moment it begins, walk: how fast she comes to you, look: 'you' | 'lamp'. */
export function moment(m,{d,v,down=false,night=true},dt){
 const o={say:'',fly:'',walk:0,look:'lamp'};m.t+=dt;const loud=v>LOUD&&d<26;
 if(m.step==='out')return o;
 m.gone=d>FAR?m.gone+dt:0;if(m.gone>4||!night){o.fly=m.step==='gather'?'':'out';m.step='out';m.t=0;m.moths=0;return o;}
 if(m.step==='gather'){if(loud){m.t=Math.max(3,m.t-dt*4);o.say='loud';m.shy=1.6;}else if(m.shy>0){m.shy-=dt;o.say='loud';}else o.say=m.t<3.4?'lit':m.t<9.5?'moths':'quiet';
  m.moths=smooth(0,GATHER,m.t);if(m.t>GATHER&&v<LOUD){m.step='in';m.t=0;o.fly='in';}return o;}
 m.moths=Math.min(1,m.moths+dt*.2);
 if(m.step==='in'||m.step==='round'){o.say=m.step==='in'?m.t<7?'see':'':m.t<4?'up':'';if(down){m.step='shy';m.t=0;}return o;}
 if(m.step==='shy'){o.look=d<20?'you':'lamp';
  if(loud){m.step='round';m.t=0;m.trust=Math.max(0,m.trust-.30);o.fly='round';o.say='up';return o;}
  if(d<CLOSE&&m.trust<1){m.trust=Math.max(0,m.trust-dt*.05);o.say='close';return o;}
  if(d>WELL){o.say='far';return o;}
  if(v>CALM){o.say='slow';return o;}
  m.trust=Math.min(1,m.trust+dt*(v<.35?1/7.5:1/16));o.say=m.trust>.55?'trust':'shy';
  if(m.trust>=1&&v<.6){m.step='come';m.t=0;}return o;}
 if(m.step==='come'){o.look='you';if(loud){m.step='round';m.t=0;m.trust=.6;o.fly='round';o.say='up';return o;}
  o.say='come';if(d>WELL){m.step='shy';m.trust=.8;return o;}if(v>.8)return o;if(d<2.75){m.step='touch';m.t=0;}else o.walk=Math.min(1.35,.45+(d-2.4)*.7);return o;}
 return o;}

/* ---- her ways through the air: [x, metres over the ground, z] ---- */
/** where she lands: in the light, beside the lamp as you see it from where you stand */
export function landing(you){const a=Math.atan2(LAMP.x-you.x,LAMP.z-you.z),r=4.4,b=a+(1.12);return {x:LAMP.x+Math.sin(b)*r,z:LAMP.z+Math.cos(b)*r,turn:b-1.45};}
/** out of the dark beyond the lamp, one and a quarter wide turns round the light, each lower than the one before, and down */
export function wayIn(you){const a=Math.atan2(LAMP.x-you.x,LAMP.z-you.z),l=landing(you),b=Math.atan2(l.x-LAMP.x,l.z-LAMP.z),out=[],n=13,from=b-TAU*1.25;
 out.push([LAMP.x+Math.sin(from-.22)*74,30,LAMP.z+Math.cos(from-.22)*74]);
 for(let i=0;i<=n;i++){const u=i/n,w=from+(b-from)*u,r=mix(52,8.6,Math.pow(u,.62)),y=mix(25,3.6,Math.pow(u,.85));if(u<.93)out.push([LAMP.x+Math.sin(w)*r,y,LAMP.z+Math.cos(w)*r]);}
 out.push([l.x-Math.sin(l.turn)*3.2,1.35,l.z-Math.cos(l.turn)*3.2],[l.x,0,l.z]);return out;}
/** too loud: up in one soft beat, a low round, and down in the same place or a better one */
export function wayRound(from,turn,you){const l=landing(you),fx=Math.sin(turn),fz=Math.cos(turn),out=[[from.x,0,from.z],[from.x+fx*3.4,1.9,from.z+fz*3.4]],b=Math.atan2(l.x-LAMP.x,l.z-LAMP.z),s=Math.atan2(from.x+fx*3.4-LAMP.x,from.z+fz*3.4-LAMP.z);let sweep=((b-s)%TAU+TAU)%TAU;if(sweep<4)sweep+=TAU;const n=9;
 for(let i=1;i<n;i++){const u=i/n,w=s+sweep*u,r=mix(9,15,Math.sin(Math.PI*Math.min(1,u*1.12)));out.push([LAMP.x+Math.sin(w)*r,mix(2.4,7.5,Math.sin(Math.PI*Math.min(1,u*1.05)))+1,LAMP.z+Math.cos(w)*r]);}
 out.push([l.x-Math.sin(l.turn)*3.2,1.35,l.z-Math.cos(l.turn)*3.2],[l.x,0,l.z]);return out;}
/** and away, over the trees */
export function wayOut(from,turn){const out=[[from.x,0,from.z]];for(const [s,y,w]of[[4,2.2,0],[12,6,.15],[26,13,.35],[50,23,.6],[90,36,.8]])out.push([from.x+Math.sin(turn+w)*s,y,from.z+Math.cos(turn+w)*s]);return out;}
/** how fast she flies with `left` metres to go: a moth has time */
export const pace=(s,left)=>Math.min(3.2+s*.55,9.5,1.5+left*.62);

/* ---- what is kept ---- */
/** seen: you know what is scratched into the glass; lit: it has burnt; mare: she lives with you */
export function clean(v){const o={};for(const k of ['seen','lit','mare'])if(v?.[k])o[k]=1;return o;}
export const LETTER=Object.freeze({id:'lamp-moths',from:'Hesper',title:'The lamp nobody lights',body:'On the meadow between our barley and the red woods stands an old lamp. When my grandmother was small, they lit it on dark nights, and in the morning there was green dust on the grass, as fine as flour. Nobody has lit it since. I would go myself, but the mares need me at night. Will you? Wait until it is really dark. And when it burns, be quiet for a while. I have made a mark on your map.'});
export const letterDue=(s,k=clean(s?.moonLamp))=>{const n=(s?.horses||[]).filter(h=>!h.foal&&!h.egg).length;return !k.mare&&n>=4?LETTER:null;};
/** is it this one, word for word? (assets/ranch-letters.mjs) */
export const lampLetter=l=>l?.id===LETTER.id&&l.from===LETTER.from&&l.title===LETTER.title&&l.body===LETTER.body?LETTER:null;
export const GIFT=Object.freeze({c:400,g:4});
