/* node tools/foal-tale-play.mjs [from] [to] [-v] : plays the chapters in node and prints what was asked and said. */
import {taleGame,warmTale} from './foal-tale-game.mjs';import {createPilot} from './foal-tale-pilot.mjs';
const listeners={keydown:[],keyup:[],blur:[]};globalThis.addEventListener=(n,f)=>listeners[n]?.push(f);globalThis.removeEventListener=()=>{};
const a=process.argv.slice(2).filter(x=>!x.startsWith('-')).map(Number),from=a[0]||1,to=a[1]||12,loud=process.argv.includes('-v');
const f=await taleGame({save:{story:{idx:3,era:1}}}),m=await import('../assets/features/foal-tale.js');(await import('../assets/features/air-school.js')).install(f.G);m.install(f.G);await warmTale();
if(from>1){f.save={...f.save,foalTale:{v:1,opened:1,ch:from,step:'',scarf:from>4?'blue':null,book:Array.from({length:from-1},(_,i)=>i+1)}};}
const key=(n,code)=>listeners[n].forEach(g=>g({code}));let turning=0;const dir=()=>f.G.foalTale.qa.director();
const pilot=createPilot(f.G,dir,{press:on=>dir().hands.press(on),stroke:s=>{const c=s>0?'KeyD':'KeyA';key('keydown',c);key('keyup',c);},turn:v=>{if(v===turning)return;if(turning)key('keyup',turning>0?'KeyD':'KeyA');turning=v;if(v)key('keydown',v>0?'KeyD':'KeyA');},go(h,d){const e=Math.atan2(Math.sin(h-f.P.heading),Math.cos(h-f.P.heading));f.P.heading+=e*.35;f.keys.fwd=Math.abs(e)<1;f.keys.run=d>7;},stop(){f.keys.fwd=false;f.keys.up=f.keys.down=false;},fly(o){f.keys.fwd=false;f.keys.up=!!o.up;f.keys.down=!!o.down;f.keys.turn=o.turn;}});
await f.play(3);await f.G.foalTale.open();let done=false,why='';
for(let k=0;k<60*40&&!done;k++){const s=f.G.foalTale.state();if(s.ch>to||s.done){done=true;break;}const D=dir();if(D&&!D.run&&!D.ui.starting&&!D.ui.paged&&D.idle())await f.G.foalTale.go();await f.play(1,()=>{pilot.step(1/30);});if(D?.trouble){why=D.trouble;break;}if(pilot.stuck>150){why='stuck at '+pilot.hist.at(-1)+' '+JSON.stringify([f.P.pos.x,f.P.pos.z,f.P.y,f.P.flying,f.P.heading,f.G.airSchool.active(),dir()?.secret,f.keys]);break;}}
if(loud||why)for(const h of pilot.hist)console.log(h.join('  '));
console.log(done?'told':'NOT told',why,'at',f.G.foalTale.state().ch,f.G.foalTale.state().step,'time',f.time.toFixed(0),'s');process.exit(done?0:1);
