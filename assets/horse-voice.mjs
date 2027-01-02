/* The voices of horses, donkeys and zebras, made from scratch: no recordings. A whinny is two sounds at once, a low voice from
 * the vocal folds and a high whistle from the larynx above it; both tremble in the middle and sink at the end. Each call is
 * worked out once as a row of numbers (a few thousandths of a second), then kept and played with a slightly different pitch. */
export const RATE=24000;
const TAU=Math.PI*2,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),ease=t=>{t=clamp(t);return t*t*(3-2*t);};
const dice=seed=>{let a=(seed*2654435761>>>0)||1;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};};
/** a smooth line through [[second,value],...] */
const line=pts=>t=>{if(t<=pts[0][0])return pts[0][1];for(let i=1;i<pts.length;i++)if(t<=pts[i][0]){const [a,u]=pts[i-1],[b,v]=pts[i];return u+(v-u)*ease((t-a)/(b-a));}return pts.at(-1)[1];};
/** the hollow of throat, mouth and nostrils: each row [Hz, width, loudness] lets one band of the sound through */
function hollow(rows){const f=rows.map(([hz,wide,loud])=>{const r=Math.exp(-Math.PI*wide/RATE),c=2*r*Math.cos(TAU*Math.min(hz,RATE*.46)/RATE);return {b:c,c:-r*r,g:loud*(1-r)*Math.sqrt(1-2*r*Math.cos(2*TAU*hz/RATE)+r*r),y1:0,y2:0};});
 return x=>{let out=0;for(const q of f){const y=q.g*x+q.b*q.y1+q.c*q.y2;q.y2=q.y1;q.y1=y;out+=y;}return out;};}
/** one call. sec = length; low/high(t) = pitch of the voice and of the whistle in Hz (0 = silent); loud/air/whistle(t) = how much of each;
 * shake(t) = [beats a second, how deep the loudness goes, how deep the pitch goes] */
function* call({sec,low,high=()=>0,loud,air,whistle=()=>0,shake=()=>[0,0,0],throat,rough=.02,seed=1,open=.62,drive=1.6,echo=.16}){
 const n=Math.ceil(sec*RATE),tail=Math.ceil(.42*RATE),out=new Float32Array(n+tail),r=dice(seed),voice=hollow(throat),breath=hollow(throat.map(([h,w,l],i)=>[h*1.06,w*1.9,l*(.55+.35*i)])),pipe=hollow([[1250,900,1],[2600,1100,.6]]);
 let p=0,w=0,beat=0,jitter=0,shimmer=1,drift=0,last=0,edge=0;
 for(let i=0;i<n;i++){if(i%1200===1199)yield;const t=i/RATE,[hz,deep,bend]=shake(t);beat+=hz/RATE;const s=Math.sin(beat*TAU),gate=1-deep*(.5-.5*Math.sin(beat*TAU+.5)),lift=1+bend*s;
  drift+=(r()-.5)*.004-drift*.0006;
  const f=low(t)*lift*(1+jitter+drift);p+=f/RATE;if(p>=1){p-=1;jitter=(r()-.5)*2*rough;shimmer=1+(r()-.5)*rough*7;}
  // the folds: open slowly, shut with a snap; the snap is what one hears
  const u=p<open*.66?.5-.5*Math.cos(Math.PI*p/(open*.66)):p<open?Math.cos(Math.PI*.5*(p-open*.66)/(open*.34)):0,snap=(u-last)*RATE/Math.max(60,f)*.16;last=u;
  const noise=r()*2-1,g=f>1?gate*loud(t):0;const bright=(snap-edge)*3.1+snap*.16;edge=snap;let y=voice((bright*shimmer+noise*(.03+.20*u)*.55)*g);
  y+=breath(noise)*air(t)*(.55+.45*gate)*(.6+.8*u);
  const hi=high(t);if(hi>1){w+=hi*lift*(1+drift*.5+(r()-.5)*.02)/RATE;const a=whistle(t)*gate;y+=pipe((Math.sin(w*TAU)+.30*Math.sin(w*2*TAU+.6)+.11*Math.sin(w*3*TAU)+noise*.16)*a*.62);}
  out[i]=Math.tanh(y*drive);}
 yield;   // a little of the valley answers
 const dry=echo?out.slice(0,n):null;if(echo)for(const [d,k]of [[.031,.5],[.067,.42],[.113,.34],[.181,.24],[.287,.15]]){const o=Math.round(d*RATE);let lp=0;const src=dry;for(let i=0;i<n&&i+o<out.length;i++){lp+=(src[i]-lp)*.34;out[i+o]+=lp*k*echo;}yield;}
 let top=.0001;for(const v of out)top=Math.max(top,Math.abs(v));for(let i=0;i<out.length;i++)out[i]*=.92/top*(i<RATE*.006?i/(RATE*.006):1)*(i>out.length-RATE*.03?(out.length-i)/(RATE*.03):1);return out;}

/** size = how long the throat is: 1 for a riding horse, 1.15 for a Shire, .8 for a pony, .6 for a foal */
const THROAT=(k,m=1)=>[[430/k,150*m,1],[1120/k,190*m,.95],[1880/k,250*m,.80],[2850/k,360*m,.52],[4100/k,520*m,.30]];
export const CALLS={
 whinny({size=1,seed=1}={}){const r=dice(seed+77),q=1/size**.8,D=1.75+.35*r(),top=1.42+.16*r(),peak=(1500+160*(r()-.5))*q,b=.26+.05*r(),c=D*.72;
  return call({sec:D,seed,throat:THROAT(size),
   low:line([[0,235*q],[b,345*q],[b+.25,330*q],[c,235*q],[D*.88,128*q],[D,92*q]]),
   high:line([[0,peak*.72],[b*.8,peak],[b+.30,peak*.97],[c,peak*.66],[D*.84,peak*.50],[D,peak*.44]]),
   loud:line([[0,0],[.05,.45],[b,1],[c,.85],[D*.86,.60],[D,0]]),whistle:line([[0,0],[.07,.30],[b,.58],[c*.8,.44],[c,.20],[D*.84,.03],[D,0]]),
   air:line([[0,.10],[.06,.05],[c,.05],[D*.80,.13],[D,.02]]),shake:t=>{const k=ease((t-b*.75)/.16);return [12.6-3.2*t/D+top*.4,.78*k,.085*k*(1-.35*t/D)];}});},
 /** low and friendly, through closed lips, when somebody it likes comes along */
 nicker({size=1,seed=1}={}){const r=dice(seed+5),q=1/size**.8,D=.85+.3*r();
  return call({sec:D,seed,rough:.05,drive:1.3,echo:.06,throat:[[300/size,120,1],[660/size,190,.85],[1250/size,300,.42],[2300/size,500,.18]],
   low:line([[0,96*q],[D*.3,118*q],[D,84*q]]),loud:line([[0,0],[.07,.9],[D*.5,1],[D,0]]),air:line([[0,.10],[D*.5,.06],[D,.03]]),shake:()=>[15.5+2*r()*0,.93,.03]});},
 /** air through fluttering nostrils */
 snort({size=1,seed=1}={}){const r=dice(seed+9),D=.62+.3*r();
  return call({sec:D,seed,echo:.08,drive:1.2,throat:[[560/size,420,.7],[1500/size,700,1],[3100/size,1200,.8],[5200,1800,.5]],low:()=>0,loud:()=>0,air:line([[0,0],[.018,1],[.10,.80],[D*.5,.42],[D,0]]),shake:t=>[31-9*t/D,.80*ease(t/.06),0]});},
 squeal({size=1,seed=1}={}){const r=dice(seed+3),q=1/size**.8,D=.55+.2*r();
  return call({sec:D,seed,rough:.03,throat:THROAT(size,1.3),low:line([[0,620*q],[.08,940*q],[D*.7,860*q],[D,540*q]]),loud:line([[0,0],[.03,1],[D*.75,.9],[D,0]]),air:()=>.08,shake:()=>[24,.18,.02]});},
 /** hee (air in, thin and high), haw (air out, rough and low), quicker each time and then out of breath */
 bray({size=1,seed=1}={}){const r=dice(seed+13),q=1/size**.5,cut=[];let t=0;const n=5;for(let i=0;i<n;i++){const k=i/(n-1),hee=.46-.16*k,haw=.52-.20*k;cut.push([t,hee,'hee',k]);t+=hee+.02;cut.push([t,haw,'haw',k]);t+=haw+.05;}const D=t;
  const at=x=>{for(let i=cut.length-1;i>=0;i--)if(x>=cut[i][0])return cut[i];return cut[0];},arch=(x,c)=>Math.sin(Math.PI*clamp((x-c[0])/c[1])),on=(x,c)=>x<c[0]+c[1]?Math.min(1,arch(x,c)*2.6):0;void r;
  return call({sec:D,seed,rough:.055,open:.5,drive:2.2,throat:[[520/size,140,1],[1050/size,180,1],[1750/size,260,.75],[2700/size,380,.5],[3900/size,600,.3]],
   low:x=>{const c=at(x);return c[2]==='hee'?(300+180*arch(x,c))*q:(165+95*arch(x,c)-25*c[3])*q;},high:x=>{const c=at(x);return c[2]==='hee'?(880+380*arch(x,c))*q:0;},
   whistle:x=>{const c=at(x);return c[2]==='hee'?on(x,c)*.26*(1-.6*c[3]):0;},loud:x=>{const c=at(x);return c[2]==='hee'?on(x,c)*.34:on(x,c)*(1.25-.6*c[3]);},air:x=>{const c=at(x);return on(x,c)*(c[2]==='hee'?.20:.07);},
   shake:x=>at(x)[2]==='haw'?[46,.34,.035]:[0,0,0]});},
 /** the bark of a zebra: kwa-ha, kwa-ha, ha */
 zebra({size=.9,seed=1}={}){const q=1/size**.8,cut=[[0,.15,1],[.19,.22,0],[.52,.14,1],[.70,.21,0],[1.00,.13,1],[1.16,.19,0],[1.42,.15,0],[1.62,.13,0]],D=1.80;
  const at=x=>{for(let i=cut.length-1;i>=0;i--)if(x>=cut[i][0])return cut[i];return cut[0];},arch=(x,c)=>Math.sin(Math.PI*clamp((x-c[0])/c[1])),on=(x,c)=>x<c[0]+c[1]?Math.min(1,arch(x,c)*2.2):0;
  return call({sec:D,seed,rough:.035,open:.52,drive:2,throat:THROAT(size,1.15),low:x=>{const c=at(x),k=clamp((x-c[0])/c[1]);return c[2]?(430+520*k)*q:(760-330*k)*q;},loud:x=>{const c=at(x);return on(x,c)*(c[2]?.45:1)*(1-.28*x/D);},air:x=>on(x,at(x))*(at(x)[2]?.16:.07),shake:()=>[38,.12,.02]});},
};
/** Which call a horse of this kind uses to say hello. */
export const helloOf=breed=>breed==='donkey'||breed==='poitou'||breed==='mule'?'bray':breed==='zebra'?'zebra':'whinny';
const BIG=new Set('shire clyde percheron suffolk belgian noriker boulonnais drumhorse ardennes breton comtois bigsunflower lanternjack americancream blackforest ancientdrake gloomdrake stormdrake emberdrake coaldrake thunderdrake'.split(' ')),
 SMALL=new Set('chestnut iceland welsh fjord haflinger highland exmoor caspian gotland poa chincoteague konik connemara dales camargue merens hucul newfoundland mongolian puddlejumper maybell wildstrawberry brambleberry gingerbread'.split(' '));
/** How deep a horse of this kind speaks: below 1 is deeper. */
export const pitchOf=(breed,little)=>(little?1.5:1)*(breed==='poitou'||breed==='mule'?.90:BIG.has(breed)?.86:SMALL.has(breed)?1.13:1);

/** Plays the calls. Each is made the first time it is wanted, a few milliseconds a picture; inSteps comes from in-steps.mjs. */
export function createHorseVoice({audio,inSteps,ear=()=>null,rnd=Math.random}){
 const made=new Map(),LOUD={whinny:.17,nicker:.15,snort:.075,squeal:.12,bray:.19,zebra:.15},KINDS={whinny:3,nicker:2,snort:2,squeal:1,bray:1,zebra:1};
 const ctx=()=>{const c=audio.ctx();return c&&c.state==='running'&&!audio.muted()&&audio.vol()>0?c:null;};
 const body=(kind,n)=>{const key=kind+n;let p=made.get(key);if(!p){p={buf:null,job:null};p.job=inSteps(CALLS[kind]({seed:n*7+3})).then(a=>{const c=audio.ctx();if(!c)throw Error('no sound yet');p.buf=c.createBuffer(1,a.length,RATE);p.buf.copyToChannel(a,0);return p.buf;}).catch(()=>{made.delete(key);return null;});made.set(key,p);}return p;};
 /** at = where the horse stands; nothing for the horse under you */
 function play(buf,{kind,pitch,vol,at,late}){const c=ctx();if(!c)return false;const src=c.createBufferSource(),g=c.createGain(),f=c.createBiquadFilter(),t=c.currentTime+late;let d=0,side=0;const e=at&&ear();
  if(e){const x=at.x-e.x,z=at.z-e.z;d=Math.hypot(x,z);side=d>1?(x*e.rx+z*e.rz)/d:0;}
  src.buffer=buf;src.playbackRate.value=pitch*(.965+.07*rnd());f.type='lowpass';f.frequency.value=Math.max(900,9500/(1+d/26));g.gain.value=LOUD[kind]*vol*audio.vol()/(1+(d/11)**1.35);src.connect(f);f.connect(g);
  if(side&&c.createStereoPanner){const p=c.createStereoPanner();p.pan.value=Math.max(-.8,Math.min(.8,side*.8));g.connect(p);p.connect(c.destination);}else g.connect(c.destination);src.start(t);return true;}
 return {
  say(kind,{breed='',little=false,vol=1,at=null,late=0}={}){if(kind==='hello')kind=helloOf(breed);if(!CALLS[kind]||!ctx())return false;const p=body(kind,Math.floor(rnd()*KINDS[kind])),o={kind,pitch:pitchOf(breed,little),vol,at,late};
   if(p.buf)return play(p.buf,o);const asked=performance.now();p.job.then(b=>{if(b&&performance.now()-asked<1600)play(b,o);});return true;},
  /** make the calls that will surely be wanted while nobody waits for them */
  async ahead(kinds=['whinny','nicker','snort']){for(const k of kinds)for(let n=0;n<KINDS[k];n++)if(audio.ctx())await body(k,n).job;},
  get ready(){return [...made].filter(([,p])=>p.buf).map(([k])=>k);}};
}
