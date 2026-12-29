/* The weather as a story: what comes after what, for how long, and how strong everything is meanwhile. No three.js and no
   game in here. Every value walks slowly to where it is wanted, so clouds gather and part, and nothing ever jumps. */
export const WISH={cloud:0,dark:0,rain:0,wind:.22,mist:0,bolt:0,bow:0};
export const KINDS={
 clear:  {cloud:0,wind:.22},
 breeze: {cloud:.30,wind:.74},
 grey:   {cloud:.80,dark:.34,wind:.38},
 hush:   {cloud:.96,dark:.72,wind:.04},                    // the wind lies down before a storm
 shower: {cloud:.88,dark:.40,rain:.55,wind:.48},
 storm:  {cloud:1,dark:.88,rain:1,wind:.95,bolt:1},
 easing: {cloud:.84,dark:.40,rain:.34,wind:.40},
 mist:   {cloud:.36,dark:.06,wind:.04,mist:1},
 rainbow:{cloud:.34,wind:.26,bow:1},
};
/* What may follow, how likely, and how long it stays (seconds). A game day has 480. */
export const NEXT={
 clear:  {s:[120,230],to:[['breeze',5],['grey',4],['mist',2]]},
 breeze: {s:[55,110], to:[['clear',5],['grey',4]]},
 grey:   {s:[34,64],  to:[['shower',5],['clear',2.4],['hush',2.6]]},
 hush:   {s:[14,20],  to:[['storm',1]]},
 storm:  {s:[48,80],  to:[['easing',1]]},
 easing: {s:[16,26],  to:[['rainbow',1]]},
 shower: {s:[42,76],  to:[['rainbow',1]]},
 mist:   {s:[60,110], to:[['clear',1]]},
 rainbow:{s:[34,46],  to:[['clear',4],['breeze',2]]},
};
/* How fast a value follows, in seconds for about two thirds of the way: going up, going down. */
const PACE={cloud:[17,22],dark:[13,17],rain:[7,9],wind:[6,9],mist:[19,15],bolt:[4,3],bow:[5,6]};
export const KEYS=Object.keys(WISH);
export const kindOf=k=>KINDS[k]?k:'clear';

/* sun: height over the horizon in degrees, morning: before noon, calm: no storms wanted, fair: no weather wanted at all */
export function follow(kind,{sun=30,morning=false,calm=false,fair=false}={},dice=Math.random){
 if(fair)return 'clear';
 const rows=NEXT[kindOf(kind)].to.map(([k,w])=>{
  if(k==='mist')w*=morning&&sun<16?5:sun<-2?.8:0;            // mist belongs to the end of the night
  if(k==='rainbow'&&!(sun>2)){k='clear';}                      // no bow without a sun behind you
  if(k==='hush'&&calm)k='shower';
  return [k,w];
 });
 let sum=0;for(const r of rows)sum+=r[1];if(!(sum>0))return 'clear';
 let at=dice()*sum;for(const [k,w]of rows){at-=w;if(at<0)return k;}
 return rows.at(-1)[0];
}
export const stay=(kind,dice=Math.random)=>{const [a,b]=NEXT[kindOf(kind)].s;return a+(b-a)*dice();};

export function createSky(dice=Math.random){
 const now={...WISH},S={kind:'clear',left:70+80*dice(),now,held:false,quick:0,came:0};
 S.go=(kind,sec=stay(kind,dice),{quick=0,held=false}={})=>{S.kind=kindOf(kind);S.left=sec;S.quick=quick;S.held=held;S.came=0;return S;};
 /* where: how the place answers. {cold:0..1} turns rain into snow, {dry:0..1} keeps showers thin, {still:0..1} calms the wind. */
 S.tick=(dt,facts={})=>{
  dt=Math.max(0,Math.min(dt,1));S.came+=dt;S.left-=dt;
  if(S.left<=0){const next=follow(S.kind,facts,dice);S.go(next);S.turned=true;}else S.turned=false;
  if(facts.fair&&!S.held&&S.kind!=='clear')S.go('clear');
  if(facts.calm&&!S.held&&(S.kind==='storm'||S.kind==='hush'))S.go('shower');
  const want={...WISH,...KINDS[S.kind]};
  for(const k of KEYS){const up=want[k]>now[k],pace=PACE[k][up?0:1]/(S.quick||1);now[k]+=(want[k]-now[k])*(1-Math.exp(-dt/pace));if(Math.abs(want[k]-now[k])<.0015)now[k]=want[k];}
  return S;
 };
 /* The old word for it, which the rest of the game asks for. */
 S.word=()=>now.rain>.10?'rain':now.bow>.30&&now.rain<.10?'rainbow':'clear';
 S.snap=()=>{Object.assign(now,WISH,KINDS[S.kind]);return S;};
 return S;
}
/* A gust comes and goes: one number that three slow waves make, 0..1 times the wind. */
export const gust=(t,wind)=>wind*(.62+.38*Math.max(0,Math.sin(t*.31)+.55*Math.sin(t*.83+1.7)+.3*Math.sin(t*1.9+.4))/1.85);
