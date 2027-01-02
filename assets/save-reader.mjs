/* Reading the ranch. It is kept as one long text, and many parts of the game look into it all the time: may one ride into
   this land, is this house ours, what is the next task. Reading the whole text for every look cost a big ranch a fifth of
   every picture. So the text is read once after it changes; who asks gets an object of his own, as before, but each part of
   it is copied only when it is touched.
     fresh()  an own copy: do with it what you like.
     look()   the one all others see too: only for looking, never for changing. */
const put=(o,k,value)=>Object.defineProperty(o,k,{value,writable:true,enumerable:true,configurable:true});
export function copy(v){
 if(v===null||typeof v!=='object')return v;
 if(Array.isArray(v)){const o=new Array(v.length);for(let i=0;i<v.length;i++)o[i]=copy(v[i]);return o;}
 const o={};for(const k of Object.keys(v)){if(k==='__proto__')put(o,k,copy(v[k]));else o[k]=copy(v[k]);}return o;
}
function freeze(v){if(v!==null&&typeof v==='object'&&!Object.isFrozen(v)){Object.freeze(v);for(const k of Object.keys(v))freeze(v[k]);}return v;}
/** read() gives the text, ensure(save) fills in what an older ranch does not have yet, marks() a number that changes when ensure learns something new.
    Some of what ensure fills in depends on the day and the hour: after `keep` milliseconds the text is read again in any case. */
export function createSaveReader({read,ensure,marks=()=>0,now=()=>Date.now(),keep=1000,strict=false}){
 let text=null,whole=null,parts=null,at=-1e15,mark=NaN;const count={read:0,asked:0};
 function latest(){
  count.asked++;const t=read(),n=now(),m=marks();
  if(t===text&&m===mark&&n>=at&&n-at<keep)return whole;
  text=t;at=n;mark=m;whole=parts=null;count.read++;
  try{whole=ensure(JSON.parse(t))||null;}catch(e){whole=null;}
  if(whole&&typeof whole!=='object')whole=null;
  if(strict&&whole)freeze(whole);
  return whole;
 }
 function describe(from){
  const d={};
  for(const k of Object.keys(from)){const v=from[k];
   put(d,k,v===null||typeof v!=='object'?{value:v,writable:true,enumerable:true,configurable:true}:{get(){const own=copy(v);put(this,k,own);return own;},set(value){put(this,k,value);},enumerable:true,configurable:true});}
  return d;
 }
 return {
  look:latest,
  fresh(){const w=latest();return w?Object.defineProperties({},parts||=describe(w)):null;},
  /** Somebody has changed the text in a way read() cannot show yet. */
  forget(){at=-1e15;},
  count
 };
}
