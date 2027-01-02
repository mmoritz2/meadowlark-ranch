/* A handful of morning mist between here and there. Travelling moves the horse at once, and the first picture of a new place
   takes the computer half a second: meadow, shadows and trees are set up again. The mist is moved by the browser itself, so it
   keeps drifting while the game is busy, and it opens as soon as the new place runs smoothly. */
export const CLOSE=190,LEAST=620,MOST=2600,SMOOTH=40,CALM=5;
/** May the mist open? now and since in ms; calm = pictures in a row that were quick enough. */
export const opens=(waited,calm)=>waited>=MOST||(waited>=LEAST&&calm>=CALM);
const CSS=`#travelMist{position:fixed;inset:0;z-index:62;opacity:0;pointer-events:none;visibility:hidden;overflow:hidden;contain:strict;background:radial-gradient(130% 95% at 50% 42%,#f6f2e8 0%,#e4e7e4 46%,#bcc8cd 100%);transition:opacity .55s ease-in-out,visibility 0s .56s}
#travelMist.on{opacity:1;visibility:visible;pointer-events:auto;transition:opacity .18s ease-out}
#travelMist.night{background:radial-gradient(130% 95% at 50% 42%,#51617c 0%,#33425c 48%,#18233a 100%)}
#travelMist i{position:absolute;left:-30%;width:160%;height:62%;border-radius:50%;will-change:transform;background:radial-gradient(closest-side,rgba(255,255,255,.62),rgba(255,255,255,0));animation:tmDrift 7s ease-in-out infinite alternate}
#travelMist i+i{top:44%;animation-duration:9s;animation-direction:alternate-reverse}#travelMist.night i{opacity:.16}
#travelMist div{position:absolute;left:0;right:0;top:41%;padding:0 24px;text-align:center;color:#3d4a45;transform:translateY(6px);opacity:0;transition:transform .5s cubic-bezier(.2,.7,.2,1),opacity .22s ease-out}
#travelMist.on div{transform:none;opacity:1}#travelMist.night div{color:#f0ead9}
#travelMist small{display:block;font:700 12px/1.3 Nunito,system-ui,sans-serif;letter-spacing:.2em;text-transform:uppercase;opacity:.72}
#travelMist b{display:block;margin-top:8px;font:italic 400 clamp(34px,6vw,60px)/1.1 "Stix",Georgia,serif;letter-spacing:-.01em}
#travelMist hr{width:74px;height:2px;margin:16px auto 0;border:0;border-radius:2px;background:#c39a4b}
@keyframes tmDrift{from{transform:translate3d(-7%,0,0)}to{transform:translate3d(7%,-3%,0)}}
@media (prefers-reduced-motion:reduce){#travelMist i{animation:none}#travelMist div{transform:none;transition:opacity .22s}}`;
export function createTravelMist({doc=document,now=()=>performance.now(),later=setTimeout,clear=()=>false}={}){
 let el=null,name=null,over=null,t0=-1,calm=0,last=0,timer=0,until=null;const count={shown:0,longest:0};
 function build(){const st=doc.createElement('style');st.textContent=CSS;doc.head.append(st);el=doc.createElement('div');el.id='travelMist';el.setAttribute('aria-hidden','true');el.innerHTML='<i></i><i></i><div><small>On the way to</small><b></b><hr></div>';doc.body.append(el);name=el.querySelector('b');over=el.querySelector('small');}
 function open(){if(t0<0)return;count.longest=Math.max(count.longest,now()-t0);t0=-1;until=null;clearTimeout(timer);el.classList.remove('on');}
 return {count,get on(){return t0>=0;},open,
  /** While the mist closes the last picture stands still, so nobody sees the jump. */
  get holds(){return t0>=0&&now()-t0<CLOSE;},
  /** Closed, and something has still to arrive: nobody sees a picture now, so the work in between may take longer. */
  get waits(){return t0>=0&&!!until&&now()-t0>=CLOSE;},
  /** `ready` keeps it closed until something has arrived, but never longer than `most`. While `clear()` says so (pictures made step
      by step, a headset, the start of the game) there is no mist; the answer tells whether there is. */
  cover(label,night=false,{small='On the way to',ready=null,most=MOST}={}){if(clear())return false;if(!el)build();name.textContent=label;over.textContent=small;until=ready;el.classList.toggle('night',!!night);void el.offsetWidth;el.classList.add('on');t0=now();calm=0;last=0;count.shown++;clearTimeout(timer);timer=later(open,most+400);return true;},
  /** once per picture of the game */
  drawn(){if(t0<0)return;const t=now();if(last)calm=t-last<SMOOTH?calm+1:0;last=t;if(until){if(!until())return;until=null;calm=0;}if(opens(t-t0,calm))open();}};
}
