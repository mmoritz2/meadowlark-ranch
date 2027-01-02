/* Feature package 'horse-voices': horses that sound like horses. Nobody recorded one; assets/horse-voice.mjs works the calls out.
   G.sNeigh() is the horse she rides; G.petVoice('horse') a soft hello close by. On its own account a horse blows through its nose
   after a gallop, nickers when she comes back to it on foot, and somewhere in the valley one calls now and then. */
import {createHorseVoice} from '../horse-voice.mjs?v=dragon-family-1';
import {inSteps} from '../in-steps.mjs?v=1';
export const id='horse-voices';
export function install(G){
 const H=G.horse,P=H?.player,W=G.world;if(!P||!G.audio)return;
 const side={x:0,z:0,rx:1,rz:0},ear=()=>{const c=G.camera,e=c.matrixWorld.elements;side.x=c.position.x;side.z=c.position.z;const l=Math.hypot(e[0],e[2])||1;side.rx=e[0]/l;side.rz=e[2]/l;return side;};
 const V=createHorseVoice({audio:G.audio,inSteps,ear}),mine=()=>H.ridden?.()||null,kind=o=>({breed:o?.breed||'',little:!!(o?.foal)});
 G.horseVoice=V;const spot=()=>P.onFoot?G.onFoot?.entity?.()||null:null,place=e=>{const p=e?.g?.position||e?.position||e;return p&&Number.isFinite(p.x)?{x:p.x,z:p.z}:null;};
 G.sNeigh=()=>V.say('hello',{...kind(mine()),at:place(G.onFoot?.parked&&spot())});
 const pets=G.petVoice;G.petVoice=(k,...a)=>k==='horse'?V.say('nicker',{vol:.9}):pets?.(k,...a);
 let warm=false,run=0,blow=0,rest=12,away=false,call=50+60*Math.random();
 G.on('tick',dt=>{
  if(!warm&&G.audio.ctx()?.state==='running'&&!document.getElementById('load')){warm=true;setTimeout(()=>V.ahead(),4000);}
  if(G.valleyTales?.hush)return;
  const v=Math.abs(P.speed||0);
  if(!P.onFoot&&!P.flying){
   if(v>6.5){run=Math.min(20,run+dt);blow=0;}else if(v<.6&&run>6){blow+=dt;if(blow>1.1){run=0;rest=14+16*Math.random();V.say('snort',kind(mine()));}}else if(v<.6)run=0;
   if(v<.2&&!G.input?.blocked?.()){rest-=dt;if(rest<0){rest=28+40*Math.random();V.say('snort',{...kind(mine()),vol:.6});}}
  }else if(P.onFoot){const at=place(spot());if(at){const d=Math.hypot(at.x-P.pos.x,at.z-P.pos.z);if(d>16)away=true;else if(away&&d<7.5){away=false;V.say('nicker',{...kind(mine()),at});}}}
  call-=dt;if(call<0){call=70+110*Math.random();const a=Math.random()*6.283,r=34+40*Math.random();V.say('whinny',{vol:.9,at:{x:P.pos.x+Math.sin(a)*r,z:P.pos.z+Math.cos(a)*r}});}
 });
}
