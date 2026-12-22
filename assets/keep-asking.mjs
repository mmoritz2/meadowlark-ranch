/* A file that did not arrive is asked for again: soon at first, then with longer and longer pauses, and at once
   when the connection comes back or something else has just come through. A lost file is never written down as
   finished, so whatever was waiting for it fills in by itself, without a reload.

   const asker=createKeepAsking(), job=asker.ask(n=>loader.loadAsync(again(url,n)));
     job.here    a promise of the file; it never fails, it only takes as long as it takes
     job.state   'coming' (nothing has gone wrong yet), 'lost' (the last try failed, more follow) or 'here'
     job.try()   whether the try that is running succeeds; starts one now if the job was only waiting
   A few tries and then a plain failure: askAgain(). Nothing runs at import time; no scene and no page needed. */
export const PAUSES=Object.freeze([1,2,4,8,15,30]);      // seconds between one try and the next; the last repeats
export const PATIENCE=Object.freeze([30,60,120]);        // seconds a try may stay silent before the next is made beside it
/* the same file under an address nobody has a bad answer for */
export const again=(url,n)=>n>1?url+(url.includes('?')?'&':'?')+'again='+n:url;
/* asking without end must not keep a test or a tool from ending (askAgain ends by itself, so it uses a plain timer) */
const wait=(f,ms)=>{const t=setTimeout(f,ms);if(t&&t.unref)t.unref();return t;};
const nth=(list,n)=>list[Math.min(n,list.length)-1];

export function createKeepAsking({pauses=PAUSES,patience=PATIENCE,later=wait,cancel=t=>clearTimeout(t),page=globalThis.window}={}){
 const asleep=new Set(),wake=()=>{for(const go of[...asleep])go();};
 if(page&&page.addEventListener){page.addEventListener('online',wake);const doc=page.document;if(doc&&doc.addEventListener)doc.addEventListener('visibilitychange',()=>{if(!doc.hidden)wake();});}
 function ask(load){
  let arrive,timer=null,answers=[];const silent=new Set();const job={state:'coming',tries:0,error:null,value:undefined,here:new Promise(r=>{arrive=r;})};
  const tell=ok=>{const list=answers;answers=[];for(const f of list)f(ok);};
  const go=()=>{
   if(job.state==='here')return;
   asleep.delete(go);cancel(timer);const n=++job.tries;let open=true;
   const miss=e=>{if(!open||job.state==='here')return;open=false;cancel(slow);silent.delete(slow);if(n!==job.tries)return;
    job.state='lost';job.error=e;asleep.add(go);timer=later(go,nth(pauses,n)*1000);tell(false);};
   const got=v=>{open=false;for(const t of silent)cancel(t);silent.clear();if(job.state==='here')return;   // a slow try may still win after a later one was started
    cancel(timer);asleep.delete(go);job.state='here';job.value=v;job.error=null;arrive(v);tell(true);wake();};
   const slow=later(()=>miss(new Error('no answer')),nth(patience,n)*1000);silent.add(slow);
   let p;try{p=load(n);}catch(e){miss(e);return;}
   Promise.resolve(p).then(got,miss);
  };
  job.try=()=>{if(job.state==='here')return Promise.resolve(true);const p=new Promise(r=>answers.push(r));if(asleep.has(go))go();return p;};
  go();return job;
 }
 return{ask,wake,waiting:()=>asleep.size};
}
/* the same patience for something the game cannot stand and wait for: a few tries, then a real failure that the
   caller must not remember, so the next time it is wanted it is asked for again */
export async function askAgain(load,{tries=4,pauses=PAUSES,later=(f,ms)=>setTimeout(f,ms)}={}){
 for(let n=1;;n++)try{return await load(n);}catch(e){if(n>=tries)throw e;await new Promise(r=>later(r,nth(pauses,n)*1000));}
}
/* one shared answer per key, for as long as it is good: a failure is forgotten straight away */
export function shared(map,key,make){if(!map.has(key)){const p=Promise.resolve().then(make);map.set(key,p);p.catch(()=>{if(map.get(key)===p)map.delete(key);});}return map.get(key);}
