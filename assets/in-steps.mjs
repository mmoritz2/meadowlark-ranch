/* Long work in small slices: a horse that comes near has tens of thousands of points in its mane, and whoever works them all
 * out between two pictures makes the ranch stand still. Such work is written as a generator that yields now and then.
 * atOnce(work) does it in one go; inSteps(work) a few milliseconds a picture, and only one slice in each picture, however many
 * horses are being made. While the game is still loading nobody is riding: then nothing is held back. One address only (?v=1). */
export const SLICE=5;
export const atOnce=work=>{let r;do r=work.next();while(!r.done);return r.value;};
/** Calls fn(from,to) for all of 0..n, `step` at a time, with a yield after each. */
export function* each(n,step,fn){for(let a=0;a<n;a+=step){fn(a,Math.min(n,a+step));yield;}}
const picture=()=>new Promise(ok=>{let over=false;const go=()=>{if(over)return;over=true;clearTimeout(late);ok();},late=setTimeout(go,120),frame=globalThis.requestAnimationFrame;if(frame)frame(()=>setTimeout(go,0));else setTimeout(go,0);});
let line=Promise.resolve();
/** The next free picture: everybody who asks gets one of their own, in turn. */
export const nextPicture=()=>line=line.then(picture);
const loading=()=>!!globalThis.document?.getElementById?.('load');
/** `around(fn)` is called for every slice, for whoever must do something before and after (the world's dice, for one). */
export async function inSteps(work,around=fn=>fn(),ms=SLICE){
 if(!loading())await nextPicture();
 for(;;){let r;const all=loading();around(()=>{const end=performance.now()+ms;do r=work.next();while(!r.done&&(all||performance.now()<end));});if(r.done)return r.value;await nextPicture();}
}
