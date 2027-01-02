/* A party while it goes on: five riders of the other ranches come in through the gate, and then one plays what one likes, as often as one
   likes. rules.mjs knows the games, set.js built the meadow, ui.js writes on the screen, race-riders.js lends the people, and the
   gramophone plays the tunes of the show day. Places are counted from the mast. */
import * as R from './rules.mjs?v=1';
import {GROUND,COVER,GAMES,GUESTS,colours} from './plan.mjs?v=1';
import {WORDS,SAY} from './words.mjs?v=1';
import {createPartyUI} from './ui.js?v=1';
import {createUI} from '../ride-days/ui.js?v=steady-now-1';
import {score,createBand} from '../show-day/band.mjs?v=1';
const {clamp,wrap,at,angle,TAU}=R,PI=Math.PI,OUT=PI+PI/8,ease=(dt,k)=>1-Math.exp(-dt*k),GATE=17.9,BEAT=.31,NAMES=Object.fromEntries(GAMES.map(g=>[g.id,g.name]));
/** the sky: the gold of a late afternoon, or the blue hour with all lanterns burning */
export const SKY=[[.60,.70],[.852,.864]];
const GLOW='#ffc45e',MINE='#ffe08a',STILL='#ff7a55',GO='#9fdc7a';
/** where you wait for them: on the tent side, with the mast, the music and the gate before you */
const HOME={...at(.24,8.4),h:PI+.16};
export function createPlay({G,set,onGame,onEnd,due=()=>[],keep,random=Math.random}){
 const T=G.THREE,W=G.world,H=G.horse,P=H.player,{x:CX,z:CZ}=GROUND,ground=(x,z)=>W.groundH(CX+x,CZ+z),ui=createPartyUI({act}),words=createUI({G,onStop:()=>{},onCard:()=>{}}),one=l=>l[Math.floor(random()*l.length)%l.length];
 let S=null,clock=0,band=null,tune=null,cold=0;
 const tone=(f,sec,v,late=0,kind='triangle')=>G.beep?.(f,f*1.002,sec,kind,v,late),chime=up=>(up?[523.25,659.25,783.99,1046.5]:[587.33,493.88]).forEach((f,i)=>tone(f,.45,.05,i*.08));
 const star=(r,n=10,kind='star')=>{try{H.burst?.(CX+r.x,ground(r.x,r.z)+2.2,CZ+r.z,kind,n);}catch(e){}};

 /* ---- the gramophone ---- one tune, eight bars after eight bars, and it goes on where it stood still */
 const LEAF={test:{tune:'barley'},phrases:Array.from({length:12},(_,i)=>({music:i%4===3?'canter':'trot',beats:i%4===3?24:32,bar:i%4===3?3:4,beat:i%4===3?BEAT*.92:BEAT,t0:0,len:1}))};{let t=0;for(const q of LEAF.phrases){q.t0=t;t+=q.beats*q.beat;}LEAF.long=t;}
 const loud=()=>G.audio?.muted?.()?0:(G.audio?.vol?.()??.6)*.85;
 const music={at:0,on:false,
  async ready(){try{const c=G.audio?.ctx?.();if(!c)return;if(c.state==='suspended')c.resume?.();band||=createBand({ctx:c,volume:loud,rich:!G.small});tune||=score(LEAF);await band.prepare(tune);}catch(e){console.warn('the gramophone',e);band=null;}},
  play(){if(music.on)return;music.on=true;set.live.play(true);try{band?.start(tune,music.at);}catch(e){}},
  stop(sec=.07){if(!music.on)return;music.on=false;set.live.play(false);try{band?.stop(sec);if(sec<.2)tone(180,.10,.03,0,'sawtooth');}catch(e){}},
  tick(dt){if(!music.on)return;music.at+=dt;if(music.at>LEAF.long-.4){music.at=0;try{band?.start(tune,0);}catch(e){}}band?.tick?.(3);}};

 /* ---- who is there ---- */
 const put=(r,dt)=>{const y=ground(r.x,r.z);r.g.move(CX+r.x,y,CZ+r.z,r.h,r.turns&&r.v<.3?.45:r.v,dt,clock);(r.head||={}).x=CX+r.x;r.head.y=y+3.0;r.head.z=CZ+r.z;};
 const say=(r,l,sec=2.6)=>{if(!r||r.me||!l)return;words.say(r.head||={x:CX+r.x,y:ground(r.x,r.z)+3,z:CZ+r.z},r.name,l,sec);},line=(r,k)=>{const l=WORDS[r.ranch]?.[k];return Array.isArray(l)?one(l):l;};
 function drive(r,dt,w){
  const still=w.v<.05&&w.face!==undefined,want=still?wrap(w.face-r.h):wrap(Math.atan2(w.x-r.x,w.z-r.z)-r.h),t=w.turn*dt/(1+r.v*.045);r.turns=still&&Math.abs(want)>.12;if(w.v>.05||still)r.h=wrap(r.h+clamp(want,-t*(still?.55:1),t*(still?.55:1)));
  r.v+=(w.v-r.v)*ease(dt,w.hard?4.2:1.8);if(r.v<.05)r.v=0;r.x+=Math.sin(r.h)*r.v*dt;r.z+=Math.cos(r.h)*r.v*dt;
 }
 /** nobody rides through anybody, and you are not pushed */
 function room(l){for(let i=0;i<l.length;i++)for(let k=i+1;k<l.length;k++){const a=l[i],b=l[k];let dx=b.x-a.x,dz=b.z-a.z;const d=Math.hypot(dx,dz)||.01;if(d>=1.7)continue;const p=(1.7-d)*.5;dx/=d;dz/=d;if(!a.me){a.x-=dx*p*(b.me?2:1);a.z-=dz*p*(b.me?2:1);}if(!b.me){b.x+=dx*p*(a.me?2:1);b.z+=dz*p*(a.me?2:1);}}for(const r of l)if(!r.me)R.aside(r);}
 const you=m=>{m.x=P.pos.x-CX;m.z=P.pos.z-CZ;m.h=P.heading;m.v=Math.abs(P.speed);return m;},back=()=>{if(!S.C)return;for(const r of S.C.S.riders){const a=S.all[r.i];a.x=r.x;a.z=r.z;a.h=r.h;a.v=r.v;a.head=r.head;a.want=null;}};
 function seat(p){P.pos.set(CX+p.x,0,CZ+p.z);P.heading=p.h;P.speed=0;P.y=0;P.vy=0;P.stam=1;P.boostT=0;G.riding?.releaseAll?.();G.followCam?.reset?.();Object.assign(S.all[0],p,{v:0});}
 const place=(r,p)=>{r.x=p.x;r.z=p.z;r.h=p.h;r.v=0;r.turns=false;},lock=v=>G.riding?.lock?.('party',v);
 const rest=i=>{const a=i*TAU/6+.12,p=at(a,7.2+.5*(i%2));return {...p,h:wrap(a+PI)};};

 /* ---- the party begins ---- */
 function begin({guests,evening=false,colour='meadow'}){
  if(S)drop(true);if(!G.raceRiders?.lend)return 'The others are not here today.';
  const ask=[...new Set(guests||[])].filter(n=>GUESTS.includes(n)).slice(0,5),more=GUESTS.filter(n=>!ask.includes(n));while(ask.length<5)ask.push(more.splice(Math.floor(random()*more.length),1)[0]);
  const got=ask.map((n,i)=>G.raceRiders.lend(n,5+i)).filter(Boolean);if(got.length<3){for(const g of got)g.free();return 'The others are not here today.';}
  const before={t:G.time?.dayT?.()??.5};set.colour(colours(colour).id);
  const now=S={phase:'wait',t:0,wait:0,evening,before,got,game:null,C:null,top:8,ready:false,idle:0,next:6,said:0,film:null,played:0,
   all:[{name:'You',me:true,i:0,...HOME,v:0},...got.map((g,i)=>({name:g.who.name,ranch:g.nm,temper:g.who.temper,g,i:i+1,x:(i%2?1.1:-1.1),z:-GATE-10-i*4.6,h:0,v:0,go:1.2+i*1.5,stage:0}))]};
  seat({...HOME});sky(0);G.weather?.go?.('clear',600);G.weather?.snap?.();lock(true);ui.on(true);for(let i=0;i<R.N;i++)set.live.light(i,evening?.9:0,GLOW);music.ready();
  G.travelMist?.cover?.(GROUND.name,evening,{small:'A party on',ready:()=>S!==now||now.ready,most:19000});return '';
 }
 function sky(f){const [a,b]=SKY[S.evening?1:0];S.sky=f;G.time?.setDay?.(a+(b-a)*Math.min(1,f));}
 function wait(dt){
  S.wait+=dt;for(const r of S.all)if(r.g)put(r,dt);if(!S.ready){/* who is not dressed after a while rides in later */const n=S.got.filter(g=>g.dress()).length;S.ready=S.wait>.4&&(n===S.got.length||n>2&&S.wait>9);if(!S.ready&&S.wait>18){const t=S.before.t;drop();G.time?.setDay?.(t);G.toast?.('The others lost their way. Please try again.');return;}if(S.ready)S.wait=0;return;}
  if(G.travelMist?.on)return;S.phase='come';S.t=0;lock(false);music.play();ui.bar({icon:'note',now:'Your guests are coming'});ui.word('Here they come!',2.2);
 }
 /** through the gate, past the posts on one side or the other, and to a place in the ring */
 function come(dt){
  S.t+=dt;let there=true;for(const r of S.all){if(r.me){you(r);continue;}if(S.t<r.go||!r.g.dress()){there=false;put(r,dt);continue;}
   const s=rest(r.i),side=s.x<0?-1:1,w=[{x:0,z:-GATE-1},{x:side*3.6,z:-12.4},s][r.stage],d=Math.hypot(w.x-r.x,w.z-r.z);if(r.stage<2){there=false;if(d<2.2)r.stage++;if(r.stage===1&&!r.hi){r.hi=1;if(r.i%2)say(r,line(r,'hi'),2.8);}drive(r,dt,{x:w.x,z:w.z,v:4,turn:2.6});}
   else{if(d>1.1)there=false;drive(r,dt,d>1.1?{x:s.x,z:s.z,v:clamp(d*1.1,.6,3.6),turn:2.8}:{x:s.x,z:s.z,v:0,turn:1.8,face:s.h});}}
  room(S.all);for(const r of S.all)if(r.g)put(r,dt);if(there||S.t>26){S.phase='free';S.idle=0;menu(true);}
 }
 /* ---- between the games ---- */
 const act_=(r,k)=>{const m=r.g?.rig?.heroMotion;if(!m||r.v>.06)return;if(m.supportsAction?.(k))m.startAction(k);};
 function free(dt){
  S.idle+=dt;const m=you(S.all[0]);for(const r of S.all){if(r.me)continue;const s=rest(r.i),d=Math.hypot(s.x-r.x,s.z-r.z);r.turns=false;const w=d>1.2?inward(r,s):{x:r.x,z:r.z,v:0,turn:1.7,face:Math.hypot(m.x-r.x,m.z-r.z)<9?r.h+clamp(wrap(Math.atan2(m.x-r.x,m.z-r.z)-r.h),-.5,.5)*(Math.abs(wrap(r.h-s.h))<.6?1:0)||s.h:s.h};drive(r,dt,w);}
  room(S.all);for(const r of S.all)if(r.g)put(r,dt);
  if((S.next-=dt)<0){S.next=4+random()*5;const r=S.all[1+Math.floor(random()*(S.all.length-1))];act_(r,one(['toss','graze','paw','look','graze','nuzzle']));if(clock-S.said>11&&Math.hypot(m.x-r.x,m.z-r.z)<16&&!ui.carded){S.said=clock;say(r,line(r,S.played?'play':'hi'),2.6);}}
  if(Math.hypot(m.x,m.z)>62&&S.idle>1)bye(true);
 }
 /** from outside the posts to the middle: between two of them, and never straight through the mast */
 function inward(r,s){const a=angle(r),b=angle(s),ra=Math.hypot(r.x,r.z),d=wrap(b-a);if(ra>R.POST-1.6){const gap=(Math.floor(b/(TAU/R.N))+.5)*TAU/R.N,g=wrap(gap-a),q=Math.abs(g)>.14?at(a+Math.sign(g)*Math.min(.4,Math.abs(g)),Math.max(ra,R.WAY)):at(gap,7.6);return {x:q.x,z:q.z,v:3.4,turn:2.8};}if(Math.abs(d)>.6){const q=at(a+Math.sign(d)*.55,7.5);return {x:q.x,z:q.z,v:2.2,turn:2.6};}return {x:s.x,z:s.z,v:clamp(Math.hypot(s.x-r.x,s.z-r.z),.5,2.4),turn:2.6};}
 const strip=()=>ui.bar({icon:'note',now:'Your party',buttons:[['menu','Games'],['bye','Say goodbye',1]]});
 function menu(first=false){if(!S||S.phase!=='free')return false;strip();lock(true);const done=due();ui.card({title:first&&!S.played?'What shall we play first?':'What shall we play?',lines:[first&&!S.played?'Everybody is here. Play as often as you like; nobody has to go home.':''].filter(Boolean),games:[...GAMES.map(g=>({id:g.id,name:g.name,gift:!done.includes(g.id)})),{id:'photo',name:'A picture of us all',gift:!done.includes('photo')}],buttons:[['ride','Ride about first'],['bye','Say goodbye']]});return true;}
 function act(op){
  if(!S)return;const [what,k]=op.split(':');
  if(what==='menu')menu();else if(what==='ride'){ui.card(null);lock(false);strip();}else if(what==='bye')bye();else if(what==='game'){ui.card(null);if(k==='photo')photo();else start(k);}
  else if(what==='again'){ui.card(null);start(k,S.mode);}else if(what==='turn'){ui.card(null);start('seek',k);}else if(what==='quit')quit();else if(what==='halt'){if(S.C?.halt?.())halted();}else if(what==='move')answer(k);
 }

 /* ---- a game begins ---- */
 const START={
  lanterns(){const o=random()*TAU;S.all.forEach((r,i)=>{const a=o+i*TAU/S.all.length,p=at(a,R.WAY);lay(r,{...p,h:a+PI/2});});return R.createLanterns({riders:cast(),random});},
  statues(){const o=OUT;S.all.forEach((r,i)=>{const a=o-Math.floor(i/3)*.24,p=at(a,R.WAY+((i%3)-1)*1.9);lay(r,{...p,h:a+PI/2});});return R.createStatues({riders:cast(),random});},
  says(){const a=OUT,l=at(a,3.9),leader=1+Math.floor(random()*(S.all.length-1)),places=[-1,1,-2,2];let n=0;S.all.forEach((r,i)=>{if(i===leader){lay(r,{...l,h:a});return;}const k=r.me?0:places[n++],b=a+k*.47,x=l.x+Math.sin(b)*5.6,z=l.z+Math.cos(b)*5.6;lay(r,{x,z,h:Math.atan2(l.x-x,l.z-z)});});return R.createSays({riders:cast(),leader,random});},
  seek(mode){const a=OUT,seeker=1+Math.floor(random()*(S.all.length-1));S.all.forEach((r,i)=>{if(mode==='hide')lay(r,i===seeker?{...at(a+.5,4.4),h:a+.5+PI}:r.me?{...at(a,8.6),h:a}:rest(r.i));else if(r.me)lay(r,{...at(a,5.2),h:a});});const C=R.createSeek({riders:cast(),covers:COVER,mode,seeker,random});C.begin();if(mode!=='hide')for(const r of C.S.riders)if(!r.me){const h=R.hole(COVER[r.hole]);place(r,h);r.g.hide();}return C;}
 };
 const lay=(r,p)=>r.me?seat(p):place(r,p),cast=()=>S.all.map(r=>({...r,head:r.head}));
 const HOW={lanterns:['Ride round while the music plays','When it stops, hurry to a lantern that shines!'],statues:['Ride while the music plays','When it stops, stand still like a statue!'],says:['Do it only if the name comes first','“Maren says: bow!” – then you bow'],seek:['Count, and then look for them','Listen for the horses!'],hide:['Hide behind something big','Keep it between you and whoever looks for you']};
 function start(id,mode='seek'){
  if(!S||!['free','play'].includes(S.phase)||!START[id])return false;if(P.flying)return false;words.hush?.();lock(true);S.phase='set';S.game=id;S.mode=id==='seek'?mode:'';music.stop(.4);G.hidePanels?.();
  ui.veil(()=>{if(!S||S.phase!=='set')return;S.C=START[id](mode);S.phase='play';S.t=0;S.lead=3.1;S.count=4;S.still=0;S.edge=0;S.asked=0;S.won=null;for(const r of S.C.S.riders)if(r.g&&!(id==='seek'&&mode==='seek'))put(r,.016);dim();ui.play(true,id==='says');const h=HOW[id==='seek'&&mode==='hide'?'hide':id];
   if(id==='seek'&&mode==='seek')ui.eyes('1','Eyes closed!');else ui.word(NAMES[id],3,h[0]+'. '+h[1]);if(id==='says')ui.keys(R.MOVES.map(m=>({id:m.id,name:({bow:'Bow',paw:'Paw',toss:'Toss head',rear:'Go up'})[m.id]})));show();});
  return true;
 }
 const dim=()=>{for(let i=0;i<R.N;i++)set.live.light(i,S.evening?.9:0,GLOW);};
 /** the count before the music, or straight into the counting of hide and seek */
 function lead(dt){S.lead-=dt;const k=Math.ceil(S.lead);if(k<S.count&&k>0&&k<4){S.count=k;tone(523.25,.16,.05);}if(S.lead<=0){lock(S.game==='says');if(S.game!=='seek')S.C.begin();if(S.game!=='says')music.play();ui.word(S.game==='says'?'Here we go!':'Ride!',1.1);chime(true);if(S.game==='statues')for(let i=0;i<R.N;i++)set.live.light(i,.8,GO);}}
 const others=()=>S.C.S.riders.filter(r=>r.g);
 function play(dt){
  const C=S.C,s=C.S;S.t+=dt;if(S.game!=='says')you(C.mine());else{const m=C.mine();m.v=0;}
  if(S.game!=='seek'&&S.lead>0){lead(dt);for(const r of others())put(r,dt);show();return;}
  if(S.won){S.won.t-=dt;for(const r of others()){drive(r,dt,{x:r.x+Math.sin(r.h)*4,z:r.z+Math.cos(r.h)*4,v:Math.max(0,r.v-dt*7),turn:1});}room(s.riders);for(const r of others())put(r,dt);if(S.won.t<=0)finish();return;}
  const slow=S.game==='seek'&&S.mode==='seek'&&s.phase==='count';
  if(S.game!=='says'){for(const r of others())if(!slow)drive(r,dt,easy(C.think(r,dt,S.top)));room(s.riders);}
  TELL[S.game](C.step(dt),dt);if(!S||!S.C)return;for(const r of others())if(!(slow))put(r,dt);show();
 }
 /** the others ride a little slower than they could: it is a party and not a race */
 const easy=w=>({...w,v:w.v*(S.game==='seek'?1:.93)});

 const TELL={
  lanterns(list,dt){const C=S.C,s=C.S,m=C.mine();
   if(s.phase==='ride'&&!m.out&&m.v<.6){if((S.still+=dt)>2.4&&S.asked<2){S.still=-4;S.asked++;words.note('Keep riding while the music plays',{sec:2.4});}}else if(S.still>0)S.still=0;
   ui.halt(m.out&&!s.over?C.mayHalt():null);
   for(const e of list){if(e.kind==='halt')halted();
    else if(e.kind==='take'){set.live.light(e.post,e.rider.me?1.5:.5,e.rider.me?MINE:GLOW,e.rider.me?1:0);if(e.rider.me){ui.word('You have a lantern!',1.5);chime(true);star(m,8);}}
    else if(e.kind==='out'){if(e.rider.me){ui.word('No lantern left',2.4,'Ride to the middle. You say when the music stops next!');chime(false);}else say(e.rider,line(e.rider,'out'),2.6);}
    else if(e.kind==='round'){dim();music.play();ui.word('Ride!',1);}
    else if(e.kind==='won'){ui.halt(null);won(e.rider);}}},
  statues(list,dt){const C=S.C,s=C.S,m=C.mine();
   for(const e of list){if(e.kind==='halt'){music.stop();for(let i=0;i<R.N;i++)set.live.light(i,1.1,STILL);ui.word('Statue!',1.3);tone(196,.18,.06,0,'square');}
    else if(e.kind==='go'){music.play();for(let i=0;i<R.N;i++)set.live.light(i,.8,GO);ui.word('Ride!',.9);}
    else if(e.kind==='moved'){if(e.rider.me){ui.word('You moved!',1.7,'Wait a moment, then ride on');chime(false);}else if(Math.hypot(e.rider.x-m.x,e.rider.z-m.z)<17)say(e.rider,line(e.rider,'oops'),2.2);}
    else if(e.kind==='won')won(e.rider);}},
  says(list){const C=S.C,s=C.S,L=s.leader;ui.time(s.phase==='call'?1-s.t/s.long:0);
   for(const e of list){if(e.kind==='call'){const t=e.call.says?SAY.says(L.name,e.call.move):SAY.move[e.call.move];if(innerHeight<=innerWidth)say(L,t,s.long+1);/* on a tall screen the big words are enough */ui.word(t,s.long*.9);ui.open(true);tone(e.call.says?659:494,.12,.045);}
    else if(e.kind==='did'){if(!e.rider.me)act_(e.rider,e.move);else if(e.right)tone(880,.10,.03);}
    else if(e.kind==='told'){ui.told(e.right);const did=C.mine().done;if(e.right){chime(true);ui.word(e.call.says?'Right!':'Right! '+L.name+' did not say so',1.3);}else{chime(false);ui.word(e.call.says?(did?'That was something else':'Too slow'):'But '+L.name+' did not say so!',1.5);}}
    else if(e.kind==='won'){ui.keys(null);won(e.riders[0],e.riders);}}},
  seek(list){const C=S.C,s=C.S,hide=S.mode==='hide',m=C.mine();
   if(s.phase==='count'){const n=Math.min(R.SEEK.count,Math.floor(s.t)+1);if(hide){if(n!==S.count){S.count=n;say(C.who,SAY.count[n-1]+(n<9?' …':'!'),1.2);tone(440,.06,.02);if(n===1){lock(false);ui.word('Hide!',1.6,'Behind something big');}}}else{ui.eyes(String(n),n<9?'Eyes closed! You hear hooves …':'Here we go!');if(n!==S.count){S.count=n;tone(440+n*8,.08,.035);for(let i=0;i<3;i++)G.beep?.(120+random()*50,70,.05,'triangle',.018*(1-n/12),.12+i*.17);}}}
   for(const e of list){if(e.kind==='go'){if(hide){say(C.who,SAY.coming,3);ui.word('Stay hidden!',1.6);}else{ui.eyes(null);lock(false);for(const r of others())put(r,.016);ui.word('Find them!',1.8,'They are behind the big things round the ring');}}
    else if(e.kind==='found'){star(e.rider,7);if(e.rider.me){ui.word('Found you!',1.8);chime(false);}else{say(e.rider,line(e.rider,'found'),2.5);if(!hide){chime(true);ui.word(e.rider.name+'!',1.1);}}}
    else if(e.kind==='hint'){const c=e.cover;words.say({x:CX+c.x,y:ground(c.x,c.z)+4.1,z:CZ+c.z},'Who was that?','Pfff!',3.2);G.petVoice?.('horse');}
    else if(e.kind==='won')won(hide?(e.won?m:C.who):m,null,hide&&!e.won);}
   if(hide&&s.phase==='seek'&&m.seen>.05&&!s.over&&clock-S.said>3){S.said=clock;ui.word('Careful!',.8);}}
 };
 function halted(){music.stop();const C=S.C;for(let i=0;i<R.N;i++)set.live.light(i,C.S.lit.includes(i)?1.3:0,GLOW,C.S.lit.includes(i)?1:0);ui.halt(null);ui.word(C.mine().out?'The music stops!':'Find a lantern!',1.3);tone(988,.25,.05);}
 function answer(k){const C=S?.C;if(S?.game!=='says'||S.phase!=='play'||!C)return false;const e=C.answer(k);if(!e)return false;ui.did(k);TELL.says([e]);const m=H.RIG?.()?.heroMotion;const kind=m?.supportsAction&&!m.supportsAction(k)?'toss':k;if(!m?.state?.action)try{H.horseEmote?.(kind,{force:true});}catch(x){}return true;}
 function won(r,all=null,lost=false){const C=S.C,m=C.mine(),me=!lost&&(all?all.includes(m):r===m);S.won={t:2.7,me,r,all};music.stop(.5);dim();if(me){star(m,24);star(m,10,'heart');chime(true);}else chime(!lost);if(!(S.game==='seek'))ui.word(me?'You won!':all&&all.length>1?all.map(q=>q.name).join(' and ')+' won':r.name+' won',2.4);else ui.word(S.mode==='hide'?(me?'Nobody found you!':'Found you!'):'You found them all!',2.4);if(!me&&r?.g)say(r,line(r,'won'),2.8);}

 /* ---- and is over ---- */
 const nth=n=>n+(['th','st','nd','rd'][n%100>10&&n%100<14?0:n%10]||'th');
 function finish(){
  const C=S.C,s=C.S,g=S.game,w=S.won,n=C.place(),sec=g==='seek'?s.t:0,mode=S.mode;back();S.phase='free';S.idle=0;S.played++;const was=S.C;S.C=null;ui.play(false);ui.keys(null);ui.halt(null);ui.eyes(null);ui.bar(null);ui.hush();words.hush?.();dim();lock(true);music.play();
  const paid=onGame?.(g,{won:w.me,place:n,seconds:mode==='hide'?0:sec})||{},title=g==='seek'?(mode==='hide'?(w.me?'Nobody found you!':'They found you'):'You found everybody!'):w.me?'You won!':nth(n)+' place',L=was.S.leader;
  const lines=g==='lanterns'?[w.me?'The last lantern was yours.':w.r.name+' got the last lantern.']:g==='statues'?[w.me?'First once round the ring, and as still as stone in between.':w.r.name+' was the first once round the ring.']:g==='says'?[C_('right',was)+' of '+R.SAYS.calls+' right'+(w.me&&w.all.length>1?', together with '+w.all.filter(q=>!q.me).map(q=>q.name).join(' and '):w.me?'. Nobody listened better':'. '+w.all.map(q=>q.name).join(' and ')+' had '+w.all[0].right)+'.']:mode==='hide'?[w.me?C_who(was)+' looked behind everything and gave up.':C_who(was)+' found you. '+(n>1?'Next time move round to the other side.':'')]:['In '+Math.ceil(sec)+' seconds.'+(paid.best?' That is your best time!':'')];
  const list=g==='lanterns'||g==='statues'?order(was):null;
  ui.card({title,lines,list,gift:paid.gift||'',buttons:[...(g==='seek'?[mode==='hide'?['turn:seek','Now I look for you']:['turn:hide','Now I hide']]:[]),['again:'+g,'Once more'],['menu','Another game'],['ride','Ride about']].filter(Boolean)});if(paid.burst)for(const k of ['star','heart'])star({x:0,z:-1},14,k);
  if(paid.left!==undefined)set.live.presents(paid.left);
 }
 const C_=(k,c)=>c.mine()[k],C_who=c=>c.who.name;
 const order=c=>{const l=[...c.S.riders];l.sort((a,b)=>S.game==='lanterns'?((b.out||99)-(a.out||99)):(b===c.S.winner)-(a===c.S.winner)||b.way-a.way);return l.slice(0,3).map((r,i)=>({p:i+1+'.',n:r.me?'You':r.name,me:r.me}));};
 function quit(){if(!S||S.phase!=='play')return;back();S.phase='free';S.C=null;S.idle=0;ui.play(false);ui.keys(null);ui.halt(null);ui.eyes(null);ui.hush();dim();lock(false);for(const r of S.all)if(r.g)put(r,.016);music.play();strip();}

 /* ---- the picture ---- everybody in a row before the mast, one, two, three */
 const eye=new T.Vector3(),aim=new T.Vector3();
 function photo(){
  if(!S||S.phase!=='free')return false;S.phase='set';lock(true);ui.veil(()=>{if(!S)return;const a=OUT,c=at(a,5.6),sx=Math.cos(a),sz=-Math.sin(a),ks=[0,-1,1,-2,2,-3];S.all.forEach((r,i)=>{const k=ks[i]+.5,w=1.86,o=-(Math.abs(k)*.28);lay(r,{x:c.x+sx*k*w+Math.sin(a)*o,z:c.z+sz*k*w+Math.cos(a)*o,h:a-clamp(k*.10,-.3,.3)});});
   S.phase='film';S.t=0;S.count=4;S.film={a};ui.film(true);});return true;
 }
 function film(dt){S.t+=dt;you(S.all[0]);for(const r of S.all)if(r.g){r.v=0;put(r,dt);}const k=3-Math.floor((S.t-.9)/.85);if(S.t>.9&&k!==S.count&&k>0){S.count=k;ui.word(String(k),.7);tone(660,.1,.04);}if(S.t>1.1&&!S.look){S.look=1;for(const r of S.all)if(r.g&&r.i%2)act_(r,'look');}if(k<=0&&!S.shot){S.shot=true;ui.hush();setTimeout(shoot,60);}}
 function camera(){
  if(S?.film&&S.phase==='film'){const f=S.film,a=f.a,tall=innerHeight>innerWidth,d=tall?23:14.6,c=at(a+.05,d),y=ground(c.x,c.z);if(!f.home)f.home={fov:G.camera.fov};eye.set(CX+c.x,y+1.75,CZ+c.z);const m=at(a,3);aim.set(CX+m.x,ground(m.x,m.z)+(tall?2.6:2.15),CZ+m.z);G.camera.position.copy(eye);G.camera.lookAt(aim);const v=tall?40:42;if(G.camera.fov!==v){G.camera.fov=v;G.camera.updateProjectionMatrix();}return true;}
  if(S?.phase==='play'&&S.game==='says'&&G.followCam){const f=G.followCam.state;f.yaw=.30;f.pitch=.02;f.zoom=1.12;}
  return undefined;
 }
 async function shoot(){
  const s=S;if(!s||s.phase!=='film')return;let row=null,url='';try{G.beep?.(2100,900,.035,'square',.03);G.beep?.(1300,600,.05,'square',.026,.06);camera();G.camera.updateMatrixWorld(true);G.drawView?G.drawView(G.camera):G.composer.render();const C=G.renderer.domElement,cut=(w,q)=>{const h=Math.round(w*C.height/C.width),c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(C,0,0,w,h);return new Promise(r=>c.toBlob(r,'image/jpeg',q));};
   const [pic,small]=await Promise.all([cut(Math.min(1440,C.width),.92),cut(640,.86)]);url=URL.createObjectURL(small);row={id:'p'+Date.now().toString(36)+'pt',t:Date.now(),tasks:[],w:C.width,h:C.height,shape:C.width>C.height?'wide':'tall',small,pic};}catch(e){console.warn('party picture',e);}
  if(S!==s)return;const kept=row?await Promise.resolve(keep?.(row)).catch(()=>false):false;if(S!==s)return;const paid=row?onGame?.('photo',{won:false,place:1,seconds:0})||{}:{};
  await ui.veil(()=>{if(S!==s)return;const h=s.film?.home;s.film=null;s.shot=false;s.look=0;s.phase='free';s.idle=0;s.played++;ui.film(false);if(h){G.camera.fov=h.fov;G.camera.updateProjectionMatrix();}G.followCam?.reset?.();
   ui.card({title:row?'All of us!':'That picture did not work out',pic:url,lines:[row?(kept?'The picture is in your album, under All pictures.':'What a lovely picture.'):'Please try once more.'],gift:paid.gift||'',buttons:[['game:photo','Once more'],['menu','Another game'],['ride','Ride about']]});if(paid.left!==undefined)set.live.presents(paid.left);});
  setTimeout(()=>{try{URL.revokeObjectURL(url);}catch(e){}},60000);
 }

 /* ---- good night ---- */
 function bye(far=false){
  if(!S||S.phase==='bye')return;if(S.C)back();S.C=null;ui.card(null);ui.play(false);ui.keys(null);ui.halt(null);ui.eyes(null);ui.bar(null);lock(false);if(far){const t=S.before.t;drop();G.time?.setDay?.(t);G.toast?.('The party is over. Everybody went home happy.');return;}
  S.phase='bye';S.t=0;S.film=null;ui.film(false);for(const r of S.all){r.stage=0;r.go=.2+(r.i-1)*1.3;}ui.word('Goodbye!',2);
 }
 function leave(dt){S.t+=dt;you(S.all[0]);let gone=true;for(const r of S.all){if(r.me)continue;if(S.t>=r.go&&!r.said){r.said=1;if(r.i%2)say(r,line(r,'bye'),2.6);}const side=r.x<0?-1:1,w=[{x:side*3.4,z:-8.6},{x:side*2.6,z:-13.6},{x:0,z:-GATE-1},{x:side*2,z:-GATE-26}][r.stage]||{x:0,z:-60},d=Math.hypot(w.x-r.x,w.z-r.z);if(r.stage<3)gone=false;if(d<2.2)r.stage++;
   if(S.t<r.go)drive(r,dt,{x:r.x,z:r.z,v:0,turn:1.6,face:Math.atan2(-r.x,-GATE-r.z)});else{const ra=Math.hypot(r.x,r.z),back_=r.stage===0&&r.z>2;const a=angle(r);const q=back_?at(a+(a>0?1:-1)*.5,Math.max(ra,7)):w;drive(r,dt,{x:q.x,z:q.z,v:r.stage>1?5:3.4,turn:2.6});}}
  room(S.all);for(const r of S.all)if(r.g)put(r,dt);if(gone&&S.t>6||S.t>24){const n=S.played;home();onEnd?.({games:n});}}
 function home(){const t=S.before.t;G.travelMist?.cover?.('Good night, everybody',false,{small:'What a party'});drop();G.time?.setDay?.(t);}
 function drop(on=false){if(!S)return;const s=S;S=null;music.stop(.5);for(const g of s.got)g.free();if(s.film?.home){G.camera.fov=s.film.home.fov;G.camera.updateProjectionMatrix();}ui.film(false);ui.on(false);words.hush?.();lock(false);for(let i=0;i<R.N;i++)set.live.light(i,0,GLOW);if(!on)G.followCam?.reset?.();}

 /* ---- what stands at the top ---- */
 const X=['quit','✕'];
 function show(){const C=S.C;if(!C)return;const s=C.S,g=S.game;
  if(g==='lanterns')ui.bar({icon:g,now:s.phase==='ride'?'Ride!':s.phase==='grab'?'To a lantern!':'Well ridden!',stop:s.phase==='grab',list:s.riders.map(r=>({n:r.me?'You':r.name,v:r.out?'':r.post>=0?'✓':'',me:r.me,lit:r.post>=0&&!r.out,out:!!r.out})),buttons:[X]});
  else if(g==='statues')ui.bar({icon:g,now:s.phase==='still'?'Stand still!':'Ride!',stop:s.phase==='still',list:s.riders.map(r=>({n:r.me?'You':r.name,v:Math.round(clamp(r.way/TAU,0,1)*100)+'',me:r.me,bad:r.caught>0})),buttons:[X]});
  else if(g==='says')ui.bar({icon:g,now:Math.min(s.n||1,R.SAYS.calls)+' of '+R.SAYS.calls,list:s.riders.filter(r=>!r.leads).map(r=>({n:r.me?'You':r.name,v:String(r.right),me:r.me})),buttons:[X]});
  else ui.bar({icon:g,now:s.phase==='count'?(S.mode==='hide'?'Hide! '+Math.max(0,Math.ceil(R.SEEK.count-s.t)):'Counting …'):S.mode==='hide'?'Stay hidden':Math.floor(s.t)+' s',stop:S.mode==='hide'&&C.mine().seen>.05,list:s.riders.filter(r=>S.mode==='hide'?!r.seeks:!r.me).map(r=>({n:r.me?'You':r.name,v:r.found?'✓':'?',me:r.me,lit:!!r.found&&S.mode!=='hide',bad:!!r.found&&S.mode==='hide'})),buttons:[X]});}
 const ROUND={wait,come,free,play,film,bye:leave};
 function tick(dt){
  ui.tick(dt);words.tick(dt);music.tick(dt);if(!S||!(dt>0))return;dt=Math.min(.1,dt);clock+=dt;if(P.flying&&S.phase!=='wait'){drop();return;}
  if((cold-=dt)<=0){cold=1;if(S.phase!=='wait')sky(Math.min(1,(S.sky||0)+1/600));}
  if(G.input?.blocked?.()&&['play','come'].includes(S.phase)&&S.game!=='says'&&!document.body.classList.contains('pt-card')&&S.lead<=0){for(const r of (S.C?.S.riders||S.all))if(r.g){r.v*=1-ease(dt,3);put(r,dt);}return;}
  (ROUND[S.phase]||(()=>{for(const r of S.all)if(r.g&&S.phase==='set')put(r,dt);}))(dt);
 }
 /** what the games do with your own horse: round the ring by itself when nobody steers, slower than a race, and stopped when it must be */
 function ride(r,dt){
  if(!S)return;if(S.phase==='wait'||S.phase==='film'||S.phase==='set'){r.target=0;r.noJump=true;return;}const x=P.pos.x-CX,z=P.pos.z-CZ,o=Math.hypot(x,z),cap=(v,g)=>{if(r.target>v){r.target=v;r.gait=g;}};r.drain*=.3;
  if(r.fwd&&r.target>4)S.top=clamp(r.target,6.5,9);if(S.phase!=='play')return;const C=S.C,m=C.mine(),s=C.S;r.noJump=true;if(S.lead>0&&S.game!=='seek'||S.game==='says'){r.target=0;return;}if(S.won){cap(2,'walk');return;}
  const ring=(v)=>{if(!r.fwd||P.speed<.5||Math.abs(P.turnSm||0)>.06||o<7||o>21)return;const a=Math.atan2(x,z),q=at(a+.36,R.WAY),h=Math.atan2(q.x-x,q.z-z),d=wrap(h-P.heading);if(Math.abs(d)<1.5)P.heading=wrap(P.heading+clamp(d,-v*dt,v*dt));};
  if(S.game==='lanterns'){if(m.out)cap(3,'trot');else if(s.phase==='ride'){cap(4.7,'trot');ring(1.3);}else if(s.phase==='grab')cap(7.5,'canterLeft');else cap(2.4,'walk');}
  else if(S.game==='statues'){if(m.caught>0)r.target=0;else cap(5.6,'trot');if(s.phase==='still'&&!r.fwd)P.speed*=1-ease(dt,3);if(m.caught>0)P.speed*=1-ease(dt,5);ring(1.3);}
  else cap(7.5,'canterLeft');
  if(o>33){const out=(x*Math.sin(P.heading)+z*Math.cos(P.heading))/o;if(out>0)r.target=Math.min(r.target,Math.max(0,(38-o)*.9));if(S.edge<clock){S.edge=clock+6;words.note('Stay near the ring',{sec:2.2});}}
 }
 function key(e){if(!S)return false;if(S.phase==='play'&&S.game==='says'&&/^(Digit|Numpad)[1-4]$/.test(e.code)){if(!e.repeat)answer(R.MOVES[+e.code.slice(-1)-1].id);return true;}if(S.phase==='play'&&S.game==='lanterns'&&S.C.mine().out&&['Space','Enter','KeyE'].includes(e.code)){if(!e.repeat&&S.C.halt())halted();return true;}return false;}
 const escape=()=>{if(!S)return false;if(ui.carded){act('ride');return true;}if(S.phase==='play'){quit();return true;}return false;};
 return {begin,start,act,menu,photo,bye,quit,drop,tick,camera,ride,key,escape,ui,words,music,get S(){return S;},get on(){return !!S;},get alone(){return S&&{x:CX+4,z:CZ-GATE-9};},get band(){return band;},
  get state(){return S&&{phase:S.phase,game:S.game,mode:S.mode,evening:S.evening,ready:S.ready,round:S.C?.S.phase||null,lit:S.C?.S.lit||null,riders:(S.C?.S.riders||S.all).map(r=>({name:r.name,me:!!r.me,x:CX+r.x,z:CZ+r.z,h:r.h,v:r.v,out:r.out||0,post:r.post??-1,way:r.way||0,found:r.found||0,right:r.right||0}))};}};
}
