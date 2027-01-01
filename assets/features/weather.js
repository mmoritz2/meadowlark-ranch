/* Weather. Clouds gather and part, the wind lies down before a storm, a shower thins out into a rainbow, and in the
   mountains all of it falls as snow. What comes after what is written in assets/weather/sky-plan.mjs; here the numbers
   are handed to everybody who needs them: the sky, the light, the ground, the plants, the coats and the ears. */
import {createSky,gust} from '../weather/sky-plan.mjs?v=1';
import {WIND} from '../weather/wind.mjs?v=1';
import {createSplashes} from '../weather/splashes.js?v=1';
import {createWeatherSound} from '../weather/sounds.mjs?v=1';
import {createBreath} from '../weather/breath.js?v=1';
import {createSnowfall} from '../wreath-road/snow.js?v=wreath-road-4';
export const id='weather';
export const WISHES=['Living','No storms','Always fair'];
const OLD={clear:'clear',rain:'shower',rainbow:'rainbow'};
const SAY={rain:'🌧️ A shower rolls in over Kestrel Basin…',snow:'❄️ Snow begins to fall.',hush:'🌬️ The wind lies down. A storm is coming up behind the hills.',mist:'🌫️ Mist lies in the hollows.',rainbow:'🌈 A rainbow over the valley!'};
export function install(G){
 const T=G.THREE,W=G.world,P=G.horse.player,air=window._weather,sky=createSky(),smallScreen=!!G.small?.life,cl=(v,a=0,b=1)=>v<a?a:v>b?b:v,smooth=(v,a,b)=>{const k=cl((v-a)/(b-a));return k*k*(3-2*k);};
 const sound=createWeatherSound(G),uT={value:0};let wish=0,facts={},said='',t=0,near=1,cold=0,dry=0;
 let splashes=null,snow=null,breath=null;
 const S=G.weather={sky,sound,facts:()=>facts,get kind(){return sky.kind;},get now(){return sky.now;},get cold(){return cold;},get wish(){return wish;},
  /** The story, a feast or the photo studio wants this sky, and wants it now. `kind`: an old word or one of KINDS; 'snow' is a shower in the cold. */
  hold(kind,sec=60){const k=kind==='snow'?'shower':OLD[kind]||kind;S.snowing=kind==='snow';if(sky.held&&sky.kind===k){sky.left=sec;return;}sky.go(k,sec,{quick:7,held:sec>20});if(k==='clear'&&sec<400)sky.held=false;},
  go(kind,sec){sky.go(kind,sec);},snap(){sky.snap();read(0,facts);air.wet=air.rain;return S;},
  choose(n){wish=cl(n|0,0,2);G.save.sync(s=>{if(wish)s.skyWish=wish;else delete s.skyWish;});},
  bolt(k=.5){strike(k);},get breath(){return breath;},get splashes(){return splashes;},get snow(){return snow;},snowing:false};

 /* ---- the sky's numbers, for the place the rider is in ---- */
 function read(dt,f){
  const n=sky.now,reg=G.atmos?.reg||{};
  const want=S.snowing&&sky.held?1:G.wreathRoad?.white?1:smooth(reg.snow||0,.12,.55);cold+=(want-cold)*(dt?1-Math.exp(-dt*.8):1);dry=reg.badland||0;
  const shut=smooth(n.cloud*.55+n.dark*.5,.24,.98);
  air.rain=n.rain*(1-cold)*(1-.6*dry);air.snow=n.rain*cold;air.grey=shut;air.dark=n.dark*n.dark*(1-.35*(f.night||0));air.mist=n.mist*(1-.7*dry);air.bow=n.bow*smooth(f.sun??30,.5,4)*(1-air.rain);
  WIND.wet.value=air.wet;WIND.blow.value=air.wind=cl(gust(t,n.wind)*(1+.25*dry));WIND.clock.value+=dt*(.55+1.1*n.wind);
  // The ground takes the rain up quickly and gives it back slowly.
  air.wet=cl(air.wet+dt*(air.rain>.05?air.rain*.10:-.013));
  air.timer=sky.left;air.mode=sky.held?(['shower','storm','easing'].includes(sky.kind)&&!S.snowing?'rain':sky.kind==='rainbow'?'rainbow':'clear'):air.rain>.10?'rain':air.bow>.30?'rainbow':'clear';
 }
 const winter=()=>{const w=G.wreathRoad;try{return !!(w?.white&&w.runs?.());}catch(e){return false;}};

 /* ---- far lightning, and the thunder that comes after it ---- */
 let wait=9,glow=0,second=0,roll=null;const calm=()=>!!G.save.fresh?.()?.a11y?.motion;
 function strike(k=.3+.45*Math.random()){const a=Math.random()*Math.PI*2;air.flash.set(Math.cos(a),.05+.10*Math.random(),Math.sin(a),0);if(!calm()){glow=.42+.45*k;second=Math.random()<.6?.24:0;}roll={left:1.6+4.6*(1-k),k};}
 function storm(dt){
  if(sky.now.bolt>.55){wait-=dt;if(wait<=0){wait=9+13*Math.random();strike();}}
  // One soft swell and at most one weaker one after it: never a flicker.
  if(second>0){second-=dt;if(second<=0)glow=Math.max(glow,.34);}
  glow*=Math.exp(-dt*4.2);if(glow<.004)glow=0;air.flash.w+=(glow-air.flash.w)*(1-Math.exp(-dt*22));if(!glow&&air.flash.w<.004)air.flash.w=0;
  if(roll){roll.left-=dt;if(roll.left<=0){sound.thunder(roll.k);startle(roll.k);roll=null;}}
 }
 /* A horse hears it too. He lifts his head and looks, if he is standing about; nobody bolts. */
 function startle(k){const still=Math.abs(P.speed||0)<.2&&!P.flying&&!G.input?.blocked?.()&&!document.body.classList.contains('posing');if(still&&k>.35&&!G.onFoot?.on)try{G.horse.horseEmote?.('look',{force:false});}catch(e){}}

 function say(){
  const word=sky.held?'':air.rain>.12?'rain':air.snow>.16&&!winter()?'snow':sky.kind==='hush'?'hush':sky.kind==='mist'&&sky.now.mist>.4?'mist':air.mode==='rainbow'?'rainbow':'';
  if(word===said)return;const before=said;said=word;if(!word||word==='rain'&&before==='snow'||word==='snow'&&before==='rain')return;
  if(G.input?.blocked?.()||/dialogue-open|photo-studio|posing/.test(document.body.className))return;G.toast(SAY[word]);
 }

 const riders=[];
 function company(){riders.length=0;const cam=G.camera.position,rig=G.horse.RIG?.();if(rig?.ready&&!G.onFoot?.on)riders.push({rig,speed:P.speed});if(G.onFoot?.on){const e=G.onFoot.parked;if(e?.rig)riders.push({rig:e.rig,speed:0});}
  for(const e of [...(G.horse.herd?.()||[]),...(W.visitors||[])]){if(riders.length>5)break;const p=e.pos||e.parts?.group?.position;if(e.rig&&e.rigReady!==false&&p&&Math.hypot(p.x-cam.x,p.z-cam.z)<16)riders.push({rig:e.rig,speed:e.speed||0});}return riders;}

 const FLAKES=smallScreen?3600:9500,FEWER={low:.35,medium:.62,high:1};
 let slow=0;const veil=new T.Color(),WHITE=new T.Color(1,1,1);
 G.on('sky',(dt,time,f)=>{
  t=time;facts={sun:f.sun,morning:f.morning,night:f.night,calm:wish===1,fair:wish===2};
  // In the photo studio time may stand still; the sky you ask for comes all the same.
  const d=G.photoPause&&sky.quick?Math.min(.1,G.frameDt||0):dt;if(d>0)sky.tick(d,facts);read(d,f);storm(dt);
 });
 G.on('tick',(dt,time)=>{
  const cam=G.camera,indoors=document.body.classList.contains('se-screen-open')||document.body.classList.contains('summoning'),day=cl(1-(facts.night||0)),light=.16+.84*day*(1-.3*air.dark);
  if(air.rain>.03&&!indoors){splashes||=createSplashes({THREE:T,scene:G.scene,groundAt:W.groundH,waterAt:(x,z)=>G.onFoot?.waterAt?.(x,z)?.depth||0,count:smallScreen?42:96});splashes.tick(dt,{camera:cam,amount:air.rain,light});}else splashes?.tick(dt,{camera:cam,amount:0});
  /* Snow country: a little always falls there, and a storm fills the air. In the winter feast the whole valley has its own. */
  const reg=G.atmos?.reg?.snow||0,flakes=indoors||winter()?0:cl(Math.max(smooth(reg,.05,.5)*.34,air.snow*1.7));
  if(flakes>.02||snow?.mesh.visible){if(!snow){snow=createSnowfall(T,{uTime:uT,high:FLAKES,box:[32,15,32]});G.scene.add(snow.mesh);}uT.value=(uT.value+dt)%3600;const fog=G.scene.fog?.color;if(fog){veil.copy(fog);const l=veil.r*.3+veil.g*.6+veil.b*.1;veil.lerp(WHITE,.22).multiplyScalar(l>.3?1.15:1.5);}snow.tick(dt,{camera:cam,want:flakes>.02?.5+.5*flakes:0,sky:veil,quality:'high',height:G.renderer?.domElement?.height||900});snow.mesh.geometry.setDrawRange(0,Math.round(FLAKES*(FEWER[G.gfx?.get?.()]??1)*(.10+.90*flakes)));}
  const chill=Math.max(cold,smooth(8-(facts.sun??30),0,9)*(facts.morning?.8:.35),air.mist*.7);
  if(chill>.05){breath||=createBreath({THREE:T,scene:G.scene,count:smallScreen?28:56});breath.tick(dt,{cold:chill,riders:company(),wind:air.wind,light:.30+.70*day});}else if(breath?.mesh.visible)breath.tick(dt,{cold:0});
  slow-=dt;if(slow<=0){slow=.25;say();sound.tick({rain:indoors?air.rain*.5:Math.max(air.rain,0),wind:indoors?0:air.wind,t:time},{under:indoors});}
 });

 /* ---- the settings page ---- */
 G.on('boot',s=>{wish=cl((s?.skyWish|0)||0,0,2);});
 const D=G.ui?.defs?.settingsPanel,inner=D?.render;
 if(typeof inner==='function')D.render=function(p,s){const h=inner.call(this,p,s);if(typeof h!=='string')return h;const i=h.indexOf('acct:autoq');if(i<0)return h;const j=h.indexOf('</div>',i);if(j<0)return h;
  return h.slice(0,j+6)+'<div class="setRow"><span class="lbl">Weather<span class="sub">Clouds, showers, snow in the mountains, a storm far away</span></span>'+WISHES.map((l,n)=>'<button data-fx="weather:'+n+'" class="'+(wish===n?'claimBtn':'')+'">'+(wish===n?'✅ ':'')+l+'</button>').join('')+'</div>'+h.slice(j+6);};
 G.ui?.action?.('weather',a=>{S.choose(+a[0]);G.ui.rerender('settingsPanel');});
 G.on('state',o=>{o.sky={kind:sky.kind,held:sky.held,left:Math.round(sky.left),rain:+air.rain.toFixed(2),snow:+air.snow.toFixed(2),grey:+air.grey.toFixed(2),wind:+air.wind.toFixed(2),wet:+air.wet.toFixed(2),mist:+air.mist.toFixed(2)};});
}
