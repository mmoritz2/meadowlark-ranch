// An iPhone, an iPad and most Android devices share one small memory between the page and the graphics card, and close whatever
// takes too much of it. There the ranch keeps big pictures at half their size (a small screen cannot show more) and lets the
// numbers of its shapes lie on the graphics card only (array-rest.mjs). `?small` tries it on a computer, `?small=0` holds it back.
// `light`: 0 the whole ranch, 1 a lighter one, 2 the lightest (`?light=1`). A phone that closed the ranch while somebody was
// looking at it starts the next time one step lighter (phoneLife below), so nobody is thrown out again and again.
const KEY='mlrPhone',WHOLE=0,LIGHTEST=2;
/* A computer has one step more: 0 is the whole ranch, 1 to 3 are the three of a tablet, drawn with fewer pixels. It goes there by itself when
   it has little memory (Chrome tells), when the page was closed by the system, or when somebody gave up after waiting this long. */
const DESK='mlrDesk',DESK_STEPS=3,PATIENCE=90000,QUICK=45000,RELOADED=12000,DESK_RATIO=[1.5,1.25,1];
/* What each step costs and leaves out. halve: scenery pictures lose their largest sizes until they have fewer pixels than this.
   cell: one of the four squares of the sun's shadow map. ratio: at most so many drawn pixels for one of the page. */
export const LIGHT=Object.freeze([
 Object.freeze({halve:0,cell:1536,ratio:2,outerSun:2048,trees:1,ground:1024,sky:1}),
 Object.freeze({halve:360000,cell:1024,ratio:1.5,outerSun:1024,trees:.45,ground:512,sky:2}),
 Object.freeze({halve:160000,cell:768,ratio:1.25,outerSun:1024,trees:0,ground:512,sky:2})]);
/* Screens of the iPhones that have 6 GB or more. The others (up to the 14, the small ones, the SE) begin one step lighter. */
const ROOMY=new Set([393,402,420,430,440]);
const read=(store,key)=>{try{const v=JSON.parse(store?.getItem(key)||'{}');return v&&typeof v==='object'?v:{};}catch{return {};}};
const write=(store,key,v)=>{try{store?.setItem(key,JSON.stringify(v));}catch{}};
/* The note says every few seconds that the ranch is open and in view. Whoever leaves it in the ordinary way takes that back. If it
   still says so at the next start, the phone closed the ranch: for certain when that was less than a minute ago (the browser opens
   a closed page again at once), else perhaps, because swiping a browser away looks the same; two such times count as one. */
const BEAT=5000,AT_ONCE=60000;
export function phoneLife({store=globalThis.localStorage,page=globalThis,search=globalThis.location?.search||'',side=0,agent='',memory=globalThis.navigator?.deviceMemory,now=Date.now,every=(f,ms)=>setInterval(f,ms)?.unref?.(),computer=false}={}){
 const key=computer?DESK:KEY,most=computer?DESK_STEPS:LIGHTEST,step=n=>Math.max(WHOLE,Math.min(most,Math.round(+n)||0));
 const asked=(computer?/[?&]light=([0123])\b/:/[?&]light=([012])\b/).exec(search),before=read(store,key),began=now(),left=before.open===1,sure=left&&began-(before.beat||0)<(computer?RELOADED:AT_ONCE);
 /* Whoever quits a browser on a computer leaves the same trace as a page that was closed, so there a ranch that had opened never counts as a perhaps. */
 const waited=computer&&!before.riding&&(before.gave===1||left&&before.seen>=PATIENCE),fell=sure||waited||left&&before.doubt===1&&!(computer&&before.riding),gave=waited;
 const first=computer?(memory>0&&memory<=4?1:0):/iPhone|iPod/.test(agent)?(ROOMY.has(side)?0:1):/Android/.test(agent)&&memory>0&&memory<=4?1:0;
 const kept=before.light==null?first:step(before.light),light=asked?+asked[1]:fell?step(kept+1):kept;
 const note={light,falls:(+before.falls||0)+(fell?1:0),open:0,beat:0,since:0,riding:0,doubt:left&&!fell&&!(computer&&before.riding)?1:0,...(computer?{good:fell?0:+before.good||0,climbed:before.climbed?1:0}:{})};
 if(fell)note.last={light:kept,riding:before.riding?1:0,seconds:Math.max(0,Math.round(((before.beat||0)-(before.since||0))/1000)),lost:0,...(gave?{gave:1}:{})};else if(before.last)note.last=before.last;
 let seen0=0,was=began;const save=()=>write(store,key,note),life={light,fell,gave,first,computer,get falls(){return note.falls;},get last(){return note.last||null;},get next(){return note.light;},
  /** The player picks a step (Settings); it counts from the next start on. */
  choose(n){note.light=step(n);if(computer)note.climbed=1;if(!asked)save();return note.light;},
  /** The loading picture is gone. */
  riding(){note.riding=1;delete note.gave;
   // Three quick starts in a row, and a computer that was only busy that day gets one step back, once.
   if(computer&&note.light>first&&!note.climbed&&seen0+now()-was<QUICK&&++note.good>=3){note.light=step(note.light-1);note.climbed=1;note.good=0;}
   if(!asked)save();},
  /** The graphics card gave up while the ranch was in view: the next start is lighter. */
  tooMuch(){if(asked)return light;if(computer&&!before.shaken){note.shaken=1;save();return light;}   /* a computer also loses its card for a moment when it wakes up: twice counts */
   note.light=step(light+1);note.falls++;note.last={light,riding:note.riding,seconds:Math.round((now()-began)/1000),lost:1};save();return note.light;}};
 if(asked)return life;
 const seen=()=>page.document?.visibilityState!=='hidden',open=on=>{const t=now();if(note.open)seen0+=Math.min(60000,t-was);was=t;note.open=on?1:0;note.since||=began;note.beat=t;if(computer)note.seen=seen0;save();};
 open(seen());every(()=>{if(note.open)open(true);},BEAT);
 page.addEventListener?.('pagehide',()=>{open(false);if(computer&&!note.riding&&seen0>=PATIENCE){note.gave=1;save();}});page.addEventListener?.('pageshow',()=>open(seen()));page.document?.addEventListener?.('visibilitychange',()=>open(seen()));
 return life;
}
let life=null;
/** How this device gets on with the ranch; null on a page that is not the ranch and on no device known to be small. */
export const ranchLife=()=>life;
export function smallMemory({agent=globalThis.navigator?.userAgent||'',touch=globalThis.navigator?.maxTouchPoints||0,search=globalThis.location?.search||'',screen=globalThis.screen,page=globalThis.document}={}){
 const asked=/[?&]small(?:=(\w*))?(?:&|$)/.exec(search);if(asked&&/^(0|no|off)$/.test(asked[1]||''))return null;
 // An iPad calls itself a Macintosh; no Macintosh has a touch screen.
 if(!asked&&!/iPhone|iPad|iPod|Android/.test(agent)&&!(/Macintosh/.test(agent)&&touch>1)){
  if(!page?.getElementById?.('load')&&!life)return null;          // only the ranch itself is heavy
  life??=phoneLife({agent,search,computer:true});if(!life.computer||!life.light)return null;
  const n=life.light-1;return {phone:false,computer:true,halve:2048*2048,light:n,...LIGHT_OF(n),ratio:DESK_RATIO[n],life};
 }
 const side=Math.min(screen?.width||0,screen?.height||0),phone=asked?asked[1]!=='tablet':/iPhone|iPod/.test(agent)||side>0&&side<=500;
 // Pictures with at least so many pixels lose their largest size.
 life??=phoneLife({side,agent,search});
 return {phone,halve:phone?1024*1024:2048*2048,light:life.light,...LIGHT_OF(life.light),life};
}
const LIGHT_OF=n=>{const {halve,...rest}=LIGHT[n];return {...rest,scenery:halve};};
/* Safari's engine clears up when enough has been asked for since the last time, and building the ranch leaves 600 MB behind that
   nobody needs: they stayed for half a minute, just while the first pictures fill the graphics card. Asking for big blocks brings
   the clearing up forward. Nobody writes into them, so they take no memory; held for a moment they make it a thorough one. */
const WEBKIT=/AppleWebKit/.test(globalThis.navigator?.userAgent||'')&&!/Chrome|Chromium|Edg\/|Android/.test(globalThis.navigator?.userAgent||'');
export async function clearUp({block=256<<20,webkit=WEBKIT,wait=ms=>new Promise(ok=>setTimeout(ok,ms))}={}){
 if(!webkit)return 0;let held=[],had=0;const ask=n=>{try{while(n-->0){held.push(new ArrayBuffer(block));had++;}}catch{/* no room for it: then it clears up anyway */}};
 ask(8);await wait(150);ask(4);await wait(150);held=[];ask(1);held=[];return had;
}
