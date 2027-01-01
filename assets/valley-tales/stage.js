/* The stage of the valley tales: people who walk where a tale needs them, talks, a camera that cuts, the hour of the
   day. A scene is an async function that waits in game time, so it stands still when the game does. It can always be
   left: Escape runs it quickly to its end, and whatever it changes has then happened. */
import {createUI,esc} from './ui.js?v=valley-tales-3';
import {NAMES,readTime} from './words.mjs?v=valley-tales-3';
export class Left extends Error{}
const cl=(v,a=0,b=1)=>v<a?a:v>b?b:v,ease=k=>k*k*(3-2*k),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),mix=(a,b,k)=>a+(b-a)*k;
export function createStage(G,{onStop}={}){
 const T=G.THREE,W=G.world,P=G.horse.player,camera=G.camera,ui=createUI({names:NAMES,onStop}),V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
 const waits=new Set(),people=new Map(),hushed=new Map();let run=null,clock=0;
 /* ---- the jetty has boards; everywhere else people stand on the ground ---- */
 const J=G.waterPkg?.jetty||null,deck=J?{x:J.position.x,z:J.position.z,s:Math.sin(J.rotation.y),c:Math.cos(J.rotation.y),y:J.position.y,h:J.rotation.y}:null;
 const onDeck=(x,z,m=0)=>{if(!deck)return false;const dx=x-deck.x,dz=z-deck.z,out=dx*deck.s+dz*deck.c,side=dx*deck.c-dz*deck.s;return Math.abs(out)<2.5+m&&Math.abs(side)<.8+m;};
 /** along the jetty: 0 at the shore, 5 at its end; side is to the left hand of somebody walking out */
 const jetty=(out,side=0)=>deck?{x:deck.x+deck.s*(out-2.5)+deck.c*side,z:deck.z+deck.c*(out-2.5)-deck.s*side,y:deck.y,h:J.rotation.y}:null;
 /** floors that tales have laid somewhere: (x,z) → height, or null beside them */
 const floors=[],floor=(x,z)=>{for(const f of floors){const y=f(x,z);if(y!==null)return y;}return onDeck(x,z)?deck.y+.005:W.groundH(x,z);};

 /* ---- waiting ---- */
 const until=(check,max=Infinity)=>new Promise((res,rej)=>waits.add({check,max,res,rej,run}));
 const wait=s=>{let t=0;return until(dt=>(t+=dt)>=s||!!run?.fast);};
 function tickWaits(dt){for(const w of [...waits]){if(w.run&&w.run.dead){waits.delete(w);w.rej(new Left(w.run.dead));continue;}let v=false;w.max-=dt;try{v=w.check(dt);}catch(e){waits.delete(w);w.rej(e);continue;}if(v||w.max<=0){waits.delete(w);w.res(v);}}}

 /* ---- people ---- */
 function person(id){
  let p=people.get(id);if(p)return p;const e=W.npcList.find(n=>n.def?.id===id);if(!e)return null;
  const f=G.worldPkg?.townsfolk?.find(f=>f.e===e)||null,g=e.g,home={x:g.position.x,z:g.position.z,h:g.rotation.y};
  p={id,e,f,g,home,held:false,goal:null,look:null,sit:0,sitTo:0,
   get x(){return g.position.x;},get z(){return g.position.z;},
   hold(){if(!p.held){p.held=true;if(f){home.x=f.x;home.z=f.z;home.h=f.heading;}}},
   put(x,z,h=g.rotation.y){p.hold();p.goal=null;p.look=null;g.position.set(x,floor(x,z),z);g.rotation.y=h;p.sync();return p;},
   /** People who walk a round of their own are moved by their round: it has to know where they are now. */
   sync(){if(f){f.pause=1e9;f.x=g.position.x;f.z=g.position.z;f.heading=g.rotation.y;}},
   /** Whom they look at: another person, the rider, or a place. */
   see(at){e.gaze=at==='rider'?P.pos:typeof at==='string'?person(at)?.g.position||null:at&&{x:at[0],z:at[1]};return p;},
   /** Walks through the points one after another. Resolves when the last one is reached. */
   walk(points,{speed=1.15,turn=null}={}){p.hold();p.look=null;const go=p.goal={points:(Array.isArray(points[0])?points:[points]).map(q=>[...q]),speed,turn,i:0,done:false};return until(()=>{if(run?.fast&&!go.done)finish(p,go);return go.done||p.goal!==go;});},
   stop(){p.goal=null;},face(x,z=null){p.hold();p.look=z===null?x:Math.atan2(x-g.position.x,z-g.position.z);return p;},
   /** Down onto a pail (or up again); the body does the rest in npc-characters.js. */
   seat(on,now=false){p.sitTo=on?1:0;if(now)p.sit=p.sitTo;e.sit=p.sit;return p;},
   /** Back to where they belong, unseen or by their own way. */
   release(){p.goal=null;p.look=null;e.gaze=null;p.seat(false,true);if(p.held){p.held=false;g.position.set(home.x,W.groundH(home.x,home.z),home.z);g.rotation.y=home.h;if(f){f.x=home.x;f.z=home.z;f.heading=home.h;f.pause=0;}}}
  };people.set(id,p);return p;
 }
 function finish(p,go){const q=go.points.at(-1);p.g.position.set(q[0],floor(q[0],q[1]),q[1]);if(go.turn!==null)p.g.rotation.y=go.turn;go.done=true;p.sync();if(p.goal===go)p.goal=null;}
 function tickPeople(dt){
  for(const p of people.values()){
   if(p.sit!==p.sitTo){p.sit=p.sitTo>p.sit?Math.min(p.sitTo,p.sit+dt/1.3):Math.max(p.sitTo,p.sit-dt/1.1);}p.e.sit=ease(p.sit);
   if(!p.held)continue;const g=p.g;p.sync();
   const go=p.goal;if(go){const q=go.points[go.i],dx=q[0]-g.position.x,dz=q[1]-g.position.z,d=Math.hypot(dx,dz),last=go.i===go.points.length-1,h=Math.atan2(dx,dz);
     if(d<(last?.06:.35)){if(last){go.done=true;p.goal=null;if(go.turn!==null)p.look=go.turn;}else go.i++;}
     else{const off=wrap(h-g.rotation.y);g.rotation.y+=off*(1-Math.exp(-dt*6));const v=Math.min(go.speed*(last?cl(.35+d*1.2):1)*cl(1.25-Math.abs(off)*.7),d/Math.max(dt,1e-3)),x=g.position.x+dx/d*v*dt,z=g.position.z+dz/d*v*dt;g.position.set(x,mix(g.position.y,floor(x,z),1-Math.exp(-dt*14)),z);}}
   else if(p.look!==null){const off=wrap(p.look-g.rotation.y);g.rotation.y+=off*(1-Math.exp(-dt*4));}
  }
 }

 /* ---- the camera: it cuts, and then it drifts ---- */
 let shot=null,wide=0;const eye=V(),at=V(),e0=V(),a0=V(),was={fov:0};
 const point=q=>q.isVector3?q.clone():V(q[0],(q.length>3?q[3]:floor(q[0],q[2]))+q[1],q[2]);
 /** eye and at are [x, height over the ground, z]; to = where they have got to after `sec`. */
 function cut(from,look,{fov=42,to=null,toLook=null,sec=9,follow=null}={}){shot={e:point(from),a:point(look),e1:point(to||from),a1:point(toLook||look),fov,sec,t:0,follow};}
 G.on('camera',c=>{
  if(!run?.film||!shot||G.dialogue?.active)return false;const o=shot,k=ease(cl(o.t/o.sec));o.t+=Math.min(c?.dt||.016,.1);
  eye.lerpVectors(o.e,o.e1,k);at.lerpVectors(o.a,o.a1,k);if(o.follow){const f=o.follow();if(f)at.lerp(f,1);}
  const low=W.groundH(eye.x,eye.z)+.25;if(eye.y<low)eye.y=low;camera.position.copy(eye);camera.lookAt(at);const tall=camera.aspect<1?1.45:1,f=Math.min(78,o.fov*tall);if(Math.abs(camera.fov-f)>.02){camera.fov=f;camera.updateProjectionMatrix();}
  return true;
 });
 function release(){shot=null;if(was.fov&&camera.fov!==was.fov){camera.fov=was.fov;camera.updateProjectionMatrix();}W.followCamera?.reset?.();G.followCam?.reset?.();}

 /* ---- names over heads and houses rest while a scene is played ---- */
 function hush(on){
  if(on){G.scene.traverse(o=>{if(o.isSprite&&!o.userData.tale&&!hushed.has(o)&&!/glow|flame|light|star|sun|moon|smoke|spark|firefl/i.test(o.material?.name||'')){hushed.set(o,o.layers.mask);o.layers.set(30);}});}
  else{for(const [o,m] of hushed)o.layers.mask=m;hushed.clear();}
 }

 /* ---- the hour ---- */
 let held=null;const put=v=>(G.time.setDay||globalThis._setDay)?.(((v%1)+1)%1);
 const sky={get now(){return G.time.dayT?.()??.4;},hold(day,sec=0){const from=sky.now;let d=((day-from)%1+1)%1;if(d>.75)d-=1;held={from,to:from+d,sec:Math.max(.01,sec),t:sec?0:.01};if(!sec)put(day);},give(){held=null;}};

 /* ---- a scene ---- */
 function lock(on){try{G.riding?.releaseAll?.();G.riding?.lock?.('valley-tale',!!on);}catch(e){}if(on)P.speed=0;}
 function play(id,scene,{film=true}={}){
  if(run)return Promise.resolve(false);const me=run={id,film:false,dead:'',fast:false,said:0};lock(true);S.film(film);
  return Promise.resolve().then(()=>scene(S)).then(()=>true,e=>{if(!(e instanceof Left))console.error('valley tale '+id,e);return false;}).finally(()=>{if(run!==me)return;for(const p of people.values())p.e.gaze=null;S.film(false);ui.clear();endTalk();sky.give();run=null;lock(false);});
 }
 const dlg=document.getElementById('dlg');let card=null;
 function endTalk(){if(card){card=null;dlg.style.display='none';G.dialogue?.settle?.();}}
 const S={G,T,W,P,ui,V,until,wait,person,floor,floors,jetty,deck,sky,cut,play,put,cl,ease,mix,wrap,lock,
  get run(){return run;},get clock(){return clock;},get busy(){return !!run;},
  film(on){if(!run||run.film===!!on)return;run.film=!!on;if(on){was.fov=camera.fov;if(document.body.classList.contains('fpv')){run.fpv=true;G.course?.setFP?.(false);}hush(true);ui.film(true);ui.onTap(()=>{if(run)run.tap=true;});}else{ui.film(false);ui.onTap(null);hush(false);release();if(run.fpv){run.fpv=false;G.course?.setFP?.(true);}}},
  /** One line in a scene. It goes on when somebody taps, or by itself after there was time to read it aloud. */
  async say(who,words,{sec=null,hold=false}={}){endTalk();if(run.fast)return;run.tap=false;ui.line(who,words);const n=sec??readTime(words);let t=0;await until(dt=>{t+=dt;if(t>.7)ui.more(true);return run.fast||t>.25&&run.tap||t>=n&&!G.readAloud?.holds();});run.tap=false;if(!hold){ui.line(null);await wait(.22);}},
  async says(list){for(const [w,t] of list)await S.say(w,t);},
  async veil(to,sec=.6){if(run?.fast&&to===0)sec=.2;ui.veil(to,run?.fast?.05:sec);await until(()=>ui.dark===to);},
  /** A talk card. Resolves with the number of the answer; closing the card any other way leaves the tale where it was. */
  talk(id,words,answers=['\u2026']){
   if(run.fast)return Promise.resolve(0);const p=person(id),d=p.e.def,mine=card={};ui.line(null);G.dialogue?.setSpeaker?.(p.e);let pick=-1;
   dlg.innerHTML='<b>'+esc(NAMES[id]||d.name)+'</b>'+[].concat(words).map(w=>'<p>'+esc(w)+'</p>').join('')+'<div class="vtChoices">'+answers.map((a,i)=>'<button type="button" data-vt="'+i+'">'+esc(a)+'</button>').join('')+'</div>';
   dlg.style.display='block';for(const b of dlg.querySelectorAll('[data-vt]'))b.onclick=e=>{e.stopPropagation();pick=+b.dataset.vt;};
   G.dialogue?.settle?.();
   return until(()=>{if(run?.fast)return true;if(card!==mine)throw new Left('talk');if(dlg.style.display==='none'){card=null;throw new Left('closed');}return pick>=0;}).then(()=>run?.fast?0:Math.max(0,pick));
  },endTalk,
  /** The rider and the horse stand here now, and the grey filly of the story behind them (or where `filly` says). */
  stand(x,z,h,filly=null){P.pos.x=x;P.pos.z=z;P.heading=h;P.speed=0;if('y'in P&&!P.flying)P.y=0;const f=G.storyQuests?.filly;if(f&&!(f.bolt>0)){const q=filly||[x-Math.sin(h)*3.8+Math.cos(h)*1.1,z-Math.cos(h)*3.8-Math.sin(h)*1.1,h];f.x=q[0];f.z=q[1];f.heading=q[2]??h;}},
  beep(...a){G.beep?.(...a);},chime(){G.sChime?.();},
  clack(){G.beep?.(150,62,.13,'square',.10);G.beep?.(86,44,.22,'triangle',.20,.02);G.beep?.(1900,900,.03,'square',.03,.01);},creak(){for(let i=0;i<5;i++)G.beep?.(210+i*26,240+i*30,.12,'sawtooth',.012,i*.17);},
  tick(dt){clock+=dt;if(held){held.t=Math.min(held.sec,held.t+dt);put(mix(held.from,held.to,ease(held.t/held.sec)));}if(run){P.speed=0;if(run.film)run.said+=dt;}tickPeople(dt);tickWaits(dt);ui.update(dt);},
  key(code){if(ui.paged){if(['KeyE','Enter','Space','Escape'].includes(code))ui.closePage();return true;}if(!run?.film||G.dialogue?.active)return false;if(code==='Escape')run.fast=true;else if(['KeyE','Space','Enter','ArrowRight'].includes(code))ui.press();return true;},
  stop(why='stopped'){if(run)run.dead=why;}
 };
 return S;
}
