/* One home with the animals that live there: they walk about, nibble, rest, play, swim, climb, go in at night and in the rain,
   step aside for a horse and come running for grain. What they decide stands in plan.mjs; their bodies are the pets' (valley-tales/critter.js). */
import {createCritter} from '../valley-tales/critter.js?v=yard-1';
import {FAMILIES,next,around} from './plan.mjs?v=1';
import {DOOR,STONES,POND} from './homes.js?v=1';
const KIND={hen:'bird',chick:'bird',duck:'bird',redhead:'bird',motherduck:'bird',sussex:'bird',bunny:'bunny'},PLAY={fold:'jump',hutch:'twirl',sty:'jump',coop:'flap',pond:'flap',rocks:'jump'},SIZE={coop:.95,pond:0,fold:1.25,rocks:1.35,hutch:.85,sty:1.0};
/** `o` is the placed piece {d,g}; `rnd` gives numbers from 0 to 1. */
export function createFamily({G,o,family,few=false,rnd=Math.random}){
 const f=FAMILIES[family],W=G.world,P=G.horse.player,list=[],g=o.g.position;let alive=true,inside=true,grain=null,greet=0;const door=DOOR[family],size=SIZE[family];
 const c=()=>Math.cos(o.g.rotation.y),s=()=>Math.sin(o.g.rotation.y);
 const out=(x,z)=>[g.x+x*c()+z*s(),g.z+z*c()-x*s()],home=(x,z)=>{const dx=x-g.x,dz=z-g.z;return [dx*c()-dz*s(),dz*c()+dx*s()];};
 const wants=f.who.flatMap(w=>Array.from({length:few?w.small:w.n},(_,i)=>({w,i})));
 /* ---- where its feet are ---- */
 const inPond=(x,z)=>family==='pond'&&Math.hypot(x-POND.x,z-POND.z)<POND.r-.06;
 const stone=(x,z)=>{let y=0;if(family==='rocks')for(const [sx,sz,r,top]of STONES)if(Math.hypot((x-sx)/1.08,z-sz)<r*.80)y=Math.max(y,top);return y;};
 function floorOf(b){return (wx,wz)=>{const [x,z]=home(wx,wz),land=W.terrainH?W.terrainH(wx,wz):W.groundH(wx,wz);let y=land;
  if(inPond(x,z)){b.c.afloat=true;const deep=Math.min(1,(POND.r-Math.hypot(x-POND.x,z-POND.z))/.35);y=g.y+POND.y-b.deep*deep+.008*Math.sin(b.clock*2.3+b.i);if(deep<.5)b.c.afloat=false;}else{b.c.afloat=false;const q=stone(x,z);if(q)y=g.y+q;else if(Math.hypot(x-door[0],z-door[1])<.35)y=Math.max(land,g.y+door[2]*Math.max(0,1-Math.max(0,z-door[1])/.9));}
  if(b.hop){b.hop.t+=b.dt/.40;const k=Math.min(1,b.hop.t);if(k>=1){b.hop=null;b.low=y;return y;}return b.hop.y0+(y-b.hop.y0)*k+.20*Math.sin(Math.PI*k);}
  if(Math.abs(y-b.low)>.16&&family==='rocks')b.hop={t:0,y0:b.low};b.low=b.hop?b.hop.y0:y;return b.low;};}
 /* ---- one after the other they are made, and come out of the door ---- */
 let making=null,limit=wants.length;const most=()=>Math.min(limit,wants.length);
 /* somebody nearer needs the place: the last one goes, but never before the player's eyes */
 function fewer(){const b=list.at(-1),d=Math.hypot(b.c.x-P.pos.x,b.c.z-P.pos.z);if(!b.inn&&d<16)return;list.pop();b.c.dispose();G.scene.remove(b.c.g);}
 async function more(){if(making||list.length>=most())return;const {w,i}=wants[list.length];making=createCritter(G,w.key,{scale:w.scale,seed:rnd()*20,kind:KIND[w.key]||'quad'}).then(async C=>{if(!alive)return C.dispose();C.g.visible=false;G.scene.add(C.g);
   /* its surfaces are made ready out of sight; whoever stands before the rider at once makes the picture wait for them */
   await G.programWarmup?.soon?.(C.g,5000,{files:true});if(!alive){C.dispose();G.scene.remove(C.g);return;}
   const b={c:C,w,i:list.length,pace:w.pace*(.9+.2*rnd()),deep:C.I.dims.h*w.scale*(w.key==='duck'?.22:.27),clock:rnd()*9,dt:0,low:0,hop:null,task:null,left:rnd()*2,shy:0,inn:true};C.floor=floorOf(b);C.g.name='Yard | '+w.key;C.g.visible=false;
   if(!inside){let x=0,z=0;for(let n=0;n<20;n++){const a=rnd()*6.283,d=size+.4+rnd()*(f.room-size-.6);x=Math.cos(a)*d;z=Math.sin(a)*d;if(fine(x,z)&&!inPond(x,z)&&!stone(x,z))break;}b.inn=false;C.put(...out(x,z),rnd()*6.28);C.g.visible=true;}
   b.low=C.g.position.y;list.push(b);}).catch(e=>{console.warn('yard',w.key,e);wants.splice(list.length,1);}).finally(()=>{making=null;});}
 function fine(x,z){const [wx,wz]=out(x,z);if(G.onFoot?.waterAt?.(wx,wz)?.depth>.05)return false;for(const q of W.colliders||[])if(!(q.x===g.x&&q.z===g.z)&&Math.hypot(q.x-wx,q.z-wz)<(q.r||.3)+.25)return false;return true;}
 const path=(b,x,z)=>{const [ax,az]=home(b.c.x,b.c.z);return (size?around(ax,az,x,z,size):[[x,z]]).map(p=>out(p[0],p[1]));};
 function act(b,name,sec){b.task=name;b.left=sec;const bird=KIND[b.w.key]==='bird',bun=b.w.key==='bunny';b.c.do(name==='nibble'?(bun?'sniff':'nibble'):name==='rest'?(bird||bun?'nap':'sleep'):name==='wash'&&bird?'wash':'');if(name==='look')b.c.see((rnd()-.5)*1.3,-.05-.1*rnd());else b.c.see(0,0);}
 function walk(b,x,z,then,sec,pace=b.pace){b.task='walk';b.left=40;b.c.see(0,0);b.c.go(path(b,x,z),pace,()=>act(b,then,sec));}
 function decide(b){const lead=b.w.after!==undefined?list.find(q=>q.w===f.who[b.w.after]&&!q.inn)||null:null,[x,z]=home(b.c.x,b.c.z);let o=next(f,{x,z},rnd(),rnd(),null);
  if(lead&&rnd()<.72){const [lx,lz]=home(lead.c.x,lead.c.z);o=next(f,{x,z},rnd(),rnd(),{x:lx,z:lz});}
  if(b.up&&o.do!=='climb'){b.up=false;const way=[...STONES].reverse().map(p=>out(p[0],p[1])),end=out(1.5,1.7);b.task='walk';b.left=30;b.c.go([...way.slice(1),end],b.pace,()=>act(b,'look',1));return;}
  if(o.do==='climb'){if(b.up)return act(b,'look',o.sec);b.up=true;const [ax,az]=[1.5,1.6];b.task='walk';b.left=40;b.c.see(0,0);b.c.go([...path(b,ax,az),...STONES.map(p=>out(p[0],p[1]))],b.pace,()=>act(b,'look',o.sec));return;}
  if(o.do==='swim'){walk(b,POND.x+o.x,POND.z+o.z,rnd()<.25?'wash':'look',o.sec);return;}
  if(o.do==='walk'){if(!fine(o.x,o.z)||(size&&Math.hypot(o.x,o.z)<size+.1))return act(b,'look',1.2);return walk(b,o.x,o.z,inPond(o.x,o.z)?'look':o.then,o.sec);}
  if(o.do==='play'){b.task='play';b.left=1.9;b.c.stop().do('').show(PLAY[family],rnd()<.5?-1:1);return;}
  if(o.do==='rest'&&inPond(x,z))return act(b,'look',3);act(b,o.do,o.sec);}
 /* ---- grain ---- */
 function feed(x,z){const [lx,lz]=home(x,z);grain={x:lx,z:lz,t:9};list.forEach((b,i)=>{if(b.inn)return;const a=i*2.4+rnd(),d=.22+.14*i;b.up=false;walk(b,lx+Math.cos(a)*d,lz+Math.sin(a)*d,'nibble',6+rnd()*2.5,Math.max(1.25,b.pace*2.2));});}
 function goIn(b){b.task='in';b.left=60;b.up=false;b.c.see(0,0);const fx=door[0],fz=door[1]+.75;b.c.go([...path(b,fx,fz),out(door[0],door[1])],b.pace*1.5,()=>{b.inn=true;b.c.g.visible=false;b.task=null;});}
 function comeOut(b,i){b.inn=false;b.task='wait';b.left=.4+i*1.3;b.c.put(...out(door[0],door[1]),o.g.rotation.y);b.low=b.c.g.position.y=g.y+door[2];b.c.g.visible=true;}
 return {o,family,list,get wants(){return wants.length;},get full(){return list.length>=most();},set limit(n){limit=n;if(!making&&list.length>most())fewer();},get limit(){return limit;},get inside(){return inside;},more,feed,get eating(){return !!grain;},
  get out(){return list.filter(b=>!b.inn).length;},
  tick(dt,{night,friends}){
   if(night!==inside){inside=night;}if(grain){grain.t-=dt;if(grain.t<=0)grain=null;}
   const px=P.pos.x,pz=P.pos.z,horse=!P.onFoot,fast=Math.abs(P.speed||0),reach=horse?1.9:.8,near=Math.hypot(px-g.x,pz-g.z);greet=Math.max(0,greet-dt);
   list.forEach((b,i)=>{b.dt=dt;b.clock+=dt;b.left-=dt;b.shy=Math.max(0,b.shy-dt);if(inside){if(!b.inn&&b.task!=='in')goIn(b);else if(b.task==='in'&&b.left<0){b.inn=true;b.c.stop().g.visible=false;b.task=null;}}else if(b.inn&&near>1.5)comeOut(b,i);
    if(b.inn)return;const dx=b.c.x-px,dz=b.c.z-pz,d=Math.hypot(dx,dz);
    if(d<reach&&!b.shy&&!b.up&&(horse||fast>.5||d<.45)){b.shy=.9;const a=d>.05?Math.atan2(dx,dz):rnd()*6.28,k=reach+.9,[x,z]=home(px+Math.sin(a+.35)*k,pz+Math.cos(a+.35)*k);walk(b,x,z,'look',1.5,1.7);}
    else if(!inside&&friends&&!grain&&!greet&&near<f.room+4&&d>2.2&&d<9&&fast<1.2&&b.task!=='walk'){greet=7+6*rnd();const k=(horse?2.1:1.15)/d,[x,z]=home(px+dx*k,pz+dz*k);if(fine(x,z)&&(!size||Math.hypot(x,z)>size))walk(b,x,z,'look',4,b.pace*1.7);}
    else if(b.left<=0&&b.task!=='in'&&!b.c.showing)decide(b);
    if(b.task==='look'&&near<8){const a=Math.atan2(px-b.c.x,pz-b.c.z)-b.c.heading,w=Math.atan2(Math.sin(a),Math.cos(a));if(friends&&Math.abs(w)<1.5)b.c.see(w*.8,-.22);}
    b.c.tick(dt);});
  },
  voice(){return f.who[0].key;},
  dispose(){alive=false;for(const b of list){b.c.dispose();G.scene.remove(b.c.g);}list.length=0;}};
}
